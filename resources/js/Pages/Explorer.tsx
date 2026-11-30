import 'leaflet/dist/leaflet.css';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import SpotCard, { CulinarySpot, getCategoryFallbackImage } from '@/Components/SpotCard';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Fix default Leaflet marker icon paths in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Cached price-pill markers so Leaflet never allocates duplicate DivIcon objects
const pricePinCache = new Map<number, L.DivIcon>();
const createPricePin = (price: number) => {
    const bucket = Math.round(price / 1000);
    let cached = pricePinCache.get(bucket);
    if (!cached) {
        cached = L.divIcon({
            className: '',
            html: `<div class="map-pin"><span class="dot"></span>Rp ${bucket}rb</div>`,
            iconSize: undefined,
            iconAnchor: [34, 14],
        });
        pricePinCache.set(bucket, cached);
    }
    return cached;
};

// Client-side Haversine distance in meters (< 0.2ms for 290 spots)
function computeDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371000;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Deterministic daily PRNG so "Rekomendasi Hari Ini" feels freshly randomized each day
function createDailySeededRng(seedStr: string) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
        h ^= seedStr.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return () => {
        h += 0x6d2b79f5;
        let t = Math.imul(h ^ (h >>> 15), 1 | h);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

interface Category {
    id: number;
    name: string;
}

interface TagData {
    id: number;
    name: string;
    slug: string;
}

interface CulinarySpotDB {
    id: number;
    name: string;
    description: string;
    address?: string;
    latitude: string | number;
    longitude: string | number;
    price: string | number;
    is_promoted: boolean;
    average_rating: number;
    review_count: number;
    category?: Category | null;
    tags?: TagData[];
    media?: { id: number; original_url: string }[];
    gallery_urls?: string[];
    menu_count?: number;
    menu_items?: { name: string; price: number }[];
    social_links?: { whatsapp?: string } | null;
}

interface PaginatedData {
    data: CulinarySpotDB[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

const CURATED_SPOTS = /(Lekker Paimo|Lumpia Gang Lombok|Mie Kopyok Pak Dhuwur|Nasi Gandul Pak Memet|Soto Bangkong|Toko Oen Semarang)/i;

function resolveSpotImageUrl(name: string, media?: { original_url: string }[], galleryUrls?: string[], categoryOrTags?: string): string {
    if (media && media.length > 0 && media[0].original_url) return media[0].original_url;
    if (galleryUrls && galleryUrls.length > 0 && galleryUrls[0]) return galleryUrls[0];
    if (CURATED_SPOTS.test(name)) {
        const folderName = name.toUpperCase().replace(/\s+/g, '_');
        return `/images/merchants/${folderName}/unnamed.webp`;
    }
    return getCategoryFallbackImage(categoryOrTags, name);
}

const PROVINCES = [
    { name: 'Semua', label: 'Semua Provinsi Jawa', coords: [-7.35, 110.0] as [number, number], zoom: 7 },
    { name: 'Banten', label: 'Banten', coords: [-6.25, 106.2] as [number, number], zoom: 9 },
    { name: 'DKI Jakarta', label: 'DKI Jakarta', coords: [-6.20, 106.82] as [number, number], zoom: 11 },
    { name: 'Jawa Barat', label: 'Jawa Barat', coords: [-6.90, 107.60] as [number, number], zoom: 9 },
    { name: 'Jawa Tengah', label: 'Jawa Tengah', coords: [-7.20, 110.15] as [number, number], zoom: 9 },
    { name: 'DI Yogyakarta', label: 'DI Yogyakarta', coords: [-7.85, 110.40] as [number, number], zoom: 10 },
    { name: 'Jawa Timur', label: 'Jawa Timur', coords: [-7.60, 112.50] as [number, number], zoom: 9 },
];

const CITY_REGIONS: { label: string; province: string; coords?: [number, number]; zoom?: number }[] = [
    { label: 'Semua Kota', province: 'Semua' },
    { label: 'Kota & Kab. Tangerang', province: 'Banten', coords: [-6.1587, 106.6341], zoom: 12 },
    { label: 'Tangerang Selatan', province: 'Banten', coords: [-6.2729, 106.6786], zoom: 12 },
    { label: 'Kota & Kab. Serang', province: 'Banten', coords: [-6.1107, 106.1468], zoom: 12 },
    { label: 'Kota Cilegon', province: 'Banten', coords: [-6.0137, 106.0490], zoom: 12 },
    { label: 'Pandeglang & Lebak', province: 'Banten', coords: [-6.3835, 106.1483], zoom: 12 },
    { label: 'Jakarta Pusat', province: 'DKI Jakarta', coords: [-6.1897, 106.8356], zoom: 12 },
    { label: 'Jakarta Selatan', province: 'DKI Jakarta', coords: [-6.2600, 106.8155], zoom: 12 },
    { label: 'Jakarta Barat', province: 'DKI Jakarta', coords: [-6.1465, 106.8160], zoom: 12 },
    { label: 'Jakarta Timur & Utara', province: 'DKI Jakarta', coords: [-6.1880, 106.8563], zoom: 12 },
    { label: 'Kota Bandung', province: 'Jawa Barat', coords: [-6.9218, 107.6152], zoom: 12 },
    { label: 'Kab. Bandung & Cimahi', province: 'Jawa Barat', coords: [-6.9846, 107.5299], zoom: 12 },
    { label: 'Kota & Kab. Bogor', province: 'Jawa Barat', coords: [-6.6189, 106.8264], zoom: 12 },
    { label: 'Kota & Kab. Bekasi', province: 'Jawa Barat', coords: [-6.2294, 107.0358], zoom: 12 },
    { label: 'Kota Depok', province: 'Jawa Barat', coords: [-6.3763, 106.8329], zoom: 12 },
    { label: 'Kota & Kab. Sukabumi', province: 'Jawa Barat', coords: [-6.9207, 106.9229], zoom: 12 },
    { label: 'Kab. Cianjur', province: 'Jawa Barat', coords: [-6.8123, 107.1073], zoom: 12 },
    { label: 'Kab. Purwakarta, Subang & Karawang', province: 'Jawa Barat', coords: [-6.4652, 107.4497], zoom: 12 },
    { label: 'Kota & Kab. Cirebon', province: 'Jawa Barat', coords: [-6.7199, 108.5555], zoom: 12 },
    { label: 'Kab. Indramayu, Majalengka & Kuningan', province: 'Jawa Barat', coords: [-6.7146, 108.3679], zoom: 12 },
    { label: 'Kota & Kab. Tasikmalaya', province: 'Jawa Barat', coords: [-7.3352, 108.2047], zoom: 12 },
    { label: 'Kab. Garut', province: 'Jawa Barat', coords: [-7.2160, 107.9013], zoom: 12 },
    { label: 'Kab. Ciamis, Banjar & Pangandaran', province: 'Jawa Barat', coords: [-7.4849, 108.5106], zoom: 12 },
    { label: 'Kota Semarang', province: 'Jawa Tengah', coords: [-6.9851, 110.4240], zoom: 12 },
    { label: 'Kab. Semarang & Salatiga', province: 'Jawa Tengah', coords: [-7.2843, 110.4456], zoom: 12 },
    { label: 'Kab. Kendal & Batang', province: 'Jawa Tengah', coords: [-6.9658, 109.9950], zoom: 12 },
    { label: 'Kota & Kab. Pekalongan', province: 'Jawa Tengah', coords: [-6.9025, 109.6720], zoom: 12 },
    { label: 'Kota & Kab. Tegal & Brebes', province: 'Jawa Tengah', coords: [-6.8789, 109.0969], zoom: 12 },
    { label: 'Kab. Pemalang', province: 'Jawa Tengah', coords: [-6.8969, 109.4111], zoom: 12 },
    { label: 'Kab. Demak & Grobogan', province: 'Jawa Tengah', coords: [-6.9714, 110.7507], zoom: 12 },
    { label: 'Kab. Kudus', province: 'Jawa Tengah', coords: [-6.8160, 110.8383], zoom: 12 },
    { label: 'Kab. Jepara', province: 'Jawa Tengah', coords: [-6.5871, 110.6641], zoom: 12 },
    { label: 'Kab. Pati & Rembang', province: 'Jawa Tengah', coords: [-6.7344, 111.2443], zoom: 12 },
    { label: 'Kab. Blora', province: 'Jawa Tengah', coords: [-7.0063, 111.4531], zoom: 12 },
    { label: 'Kota Surakarta (Solo)', province: 'Jawa Tengah', coords: [-7.5748, 110.8256], zoom: 12 },
    { label: 'Kab. Boyolali & Klaten', province: 'Jawa Tengah', coords: [-7.6303, 110.6005], zoom: 12 },
    { label: 'Kab. Sukoharjo, Karanganyar & Wonogiri', province: 'Jawa Tengah', coords: [-7.7541, 110.9342], zoom: 12 },
    { label: 'Kab. Sragen', province: 'Jawa Tengah', coords: [-7.4289, 111.0443], zoom: 12 },
    { label: 'Kota & Kab. Magelang, Temanggung & Wonosobo', province: 'Jawa Tengah', coords: [-7.4237, 110.0771], zoom: 12 },
    { label: 'Kab. Purworejo, Kebumen & Cilacap', province: 'Jawa Tengah', coords: [-7.7136, 109.9079], zoom: 12 },
    { label: 'Kab. Banyumas, Purbalingga & Banjarnegara', province: 'Jawa Tengah', coords: [-7.4313, 109.2478], zoom: 12 },
    { label: 'Kota Yogyakarta', province: 'DI Yogyakarta', coords: [-7.7956, 110.3695], zoom: 13 },
    { label: 'Kab. Sleman', province: 'DI Yogyakarta', coords: [-7.7126, 110.3553], zoom: 12 },
    { label: 'Kab. Bantul', province: 'DI Yogyakarta', coords: [-7.8938, 110.3556], zoom: 12 },
    { label: 'Kab. Kulon Progo', province: 'DI Yogyakarta', coords: [-7.8286, 110.1580], zoom: 12 },
    { label: 'Kab. Gunungkidul', province: 'DI Yogyakarta', coords: [-7.9605, 110.6033], zoom: 12 },
    { label: 'Kota Surabaya', province: 'Jawa Timur', coords: [-7.2575, 112.7521], zoom: 12 },
    { label: 'Kab. Sidoarjo & Gresik', province: 'Jawa Timur', coords: [-7.2763, 112.6798], zoom: 12 },
    { label: 'Kota & Kab. Malang & Batu', province: 'Jawa Timur', coords: [-7.9530, 112.6118], zoom: 12 },
    { label: 'Kota & Kab. Pasuruan & Probolinggo', province: 'Jawa Timur', coords: [-7.7103, 113.0733], zoom: 12 },
    { label: 'Kota & Kab. Mojokerto & Jombang', province: 'Jawa Timur', coords: [-7.5677, 112.3873], zoom: 12 },
    { label: 'Kota & Kab. Kediri & Nganjuk', province: 'Jawa Timur', coords: [-7.7344, 111.9649], zoom: 12 },
    { label: 'Kota & Kab. Blitar & Tulungagung', province: 'Jawa Timur', coords: [-8.0715, 112.0128], zoom: 12 },
    { label: 'Kab. Trenggalek & Pacitan', province: 'Jawa Timur', coords: [-8.1480, 111.3363], zoom: 12 },
    { label: 'Kota & Kab. Madiun, Magetan & Ngawi', province: 'Jawa Timur', coords: [-7.5669, 111.4464], zoom: 12 },
    { label: 'Kab. Ponorogo', province: 'Jawa Timur', coords: [-7.8892, 111.4747], zoom: 12 },
    { label: 'Kab. Bojonegoro, Tuban & Lamongan', province: 'Jawa Timur', coords: [-7.1008, 112.0780], zoom: 12 },
    { label: 'Kab. Jember, Lumajang & Bondowoso', province: 'Jawa Timur', coords: [-8.1142, 113.6320], zoom: 12 },
    { label: 'Kab. Banyuwangi & Situbondo', province: 'Jawa Timur', coords: [-8.1848, 114.2251], zoom: 12 },
    { label: 'Pulau Madura', province: 'Jawa Timur', coords: [-7.0854, 113.2222], zoom: 12 },
];

function mapSpotToCard(spot: CulinarySpotDB): CulinarySpot {
    return {
        id: spot.id,
        name: spot.name,
        description: spot.description,
        imageUrl: resolveSpotImageUrl(spot.name, spot.media, spot.gallery_urls, spot.category?.name),
        galleryUrls: spot.gallery_urls || [],
        imageAlt: spot.name,
        rating: spot.average_rating || 4.8,
        location: spot.address || (spot.description ? spot.description.substring(0, 36) + '...' : 'Pulau Jawa'),
        tags: [spot.category?.name || 'Kuliner Jawa', ...(spot.tags?.map((t) => t.name) || [])],
        priceLevel: `Rp ${Math.round(Number(spot.price) / 1000)}rb`,
        rawPrice: Number(spot.price),
        menuCount: spot.menu_count ?? spot.menu_items?.length ?? 0,
        whatsapp: spot.social_links?.whatsapp,
        isVerified: spot.is_promoted,
    };
}

interface VisibleMapPin {
    spot: CulinarySpotDB;
    lat: number;
    lng: number;
}

/**
 * Keep the original Rp XXrb price pills clean and readable across every zoom level:
 * - When zoomed out (zoom < 15), hide overlapping lower-priority pills so dense cities
 *   never pile pills on top of each other.
 * - As the user zooms in, previously hidden pills automatically appear as pixel space opens up.
 * - At street zoom (zoom >= 15), fan out spots sitting on nearly identical coordinates so every
 *   warung remains clickable without overlapping.
 */
function declutterSpotsForZoom(spots: CulinarySpotDB[], zoom: number): VisibleMapPin[] {
    const scale = 256 * Math.pow(2, zoom);
    const minW = 74;
    const minH = 32;

    const prioritized = [...spots].sort((a, b) => {
        if (Boolean(b.is_promoted) !== Boolean(a.is_promoted)) return b.is_promoted ? 1 : -1;
        const ratingDiff = (Number(b.average_rating) || 0) - (Number(a.average_rating) || 0);
        if (ratingDiff !== 0) return ratingDiff;
        return a.id - b.id;
    });

    const placed: { x: number; y: number }[] = [];
    const buckets = new Map<string, { x: number; y: number }[]>();
    const result: VisibleMapPin[] = [];

    const hasCollision = (px: number, py: number) => {
        const cx = Math.floor(px / minW);
        const cy = Math.floor(py / minH);
        for (let dx = -1; dx <= 1; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                const cell = buckets.get(`${cx + dx},${cy + dy}`);
                if (!cell) continue;
                for (const p of cell) {
                    if (Math.abs(px - p.x) < minW && Math.abs(py - p.y) < minH) {
                        return true;
                    }
                }
            }
        }
        return false;
    };

    const recordPlacement = (px: number, py: number) => {
        const item = { x: px, y: py };
        placed.push(item);
        const key = `${Math.floor(px / minW)},${Math.floor(py / minH)}`;
        const arr = buckets.get(key);
        if (arr) arr.push(item);
        else buckets.set(key, [item]);
    };

    for (const spot of prioritized) {
        const lat = Number(spot.latitude);
        const lng = Number(spot.longitude);
        if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

        const sinLat = Math.sin((lat * Math.PI) / 180);
        const pxX = ((lng + 180) / 360) * scale;
        const pxY = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;

        if (!hasCollision(pxX, pxY)) {
            recordPlacement(pxX, pxY);
            result.push({ spot, lat, lng });
            continue;
        }

        // At street level (zoom >= 15), fan out nearby stalls so none stay hidden
        if (zoom >= 15) {
            let placedLatLng: { lat: number; lng: number } | null = null;
            for (let ring = 1; ring <= 2 && !placedLatLng; ring++) {
                for (let step = 0; step < 8; step++) {
                    const angle = (Math.PI / 4) * step;
                    const candX = pxX + Math.cos(angle) * (minW * 0.72 * ring);
                    const candY = pxY + Math.sin(angle) * (minH * 1.15 * ring);
                    if (!hasCollision(candX, candY)) {
                        recordPlacement(candX, candY);
                        const candLng = (candX / scale) * 360 - 180;
                        const mercY = 0.5 - candY / scale;
                        const candLat = (90 - (360 * Math.atan(Math.exp(-mercY * 2 * Math.PI))) / Math.PI);
                        placedLatLng = { lat: candLat, lng: candLng };
                        break;
                    }
                }
            }
            if (placedLatLng) {
                result.push({ spot, lat: placedLatLng.lat, lng: placedLatLng.lng });
            }
        }
    }

    return result;
}

/**
 * Ensures scroll-wheel, touchpad two-finger scroll/pinch, and touch-pinch handlers
 * stay actively enabled on Leaflet regardless of initial mount mode.
 */
function MapZoomSync() {
    const map = useMap();
    useEffect(() => {
        map.scrollWheelZoom?.enable();
        map.touchZoom?.enable();
        map.doubleClickZoom?.enable();
    }, [map]);
    return null;
}

// Memoized Leaflet Marker layer keeping original clean Rp pills without stacking overlap
const SpotMapMarkers = React.memo(function SpotMapMarkers({
    spots,
    targetMapRef,
}: {
    spots: CulinarySpotDB[];
    targetMapRef: React.RefObject<L.Map | null>;
}) {
    const map = useMap();
    const [zoom, setZoom] = useState<number>(() => map.getZoom());

    useMapEvents({
        zoomend: () => {
            setZoom(map.getZoom());
        },
    });

    const visiblePins = useMemo(() => declutterSpotsForZoom(spots, zoom), [spots, zoom]);

    return (
        <>
            {visiblePins.map(({ spot, lat, lng }) => (
                <Marker
                    key={spot.id}
                    position={[lat, lng]}
                    icon={createPricePin(Number(spot.price))}
                    eventHandlers={{
                        click: () => {
                            targetMapRef.current?.flyTo([lat, lng], Math.max(map.getZoom(), 15));
                        },
                    }}
                >
                    <Popup minWidth={220} maxWidth={260} className="custom-spot-popup">
                        <div className="w-57.5 overflow-hidden rounded-2xl bg-surface">
                            <div className="relative h-28 w-full overflow-hidden bg-ink-200">
                                <img
                                    src={resolveSpotImageUrl(spot.name, spot.media, spot.gallery_urls, spot.category?.name)}
                                    alt={spot.name}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = getCategoryFallbackImage(spot.category?.name, spot.name);
                                    }}
                                />
                                <div className="absolute top-2 left-2 flex items-center gap-1 bg-surface/90 px-2 py-0.5 rounded-md text-[11px] font-bold text-ink-900 border border-ink-300">
                                    <span className="material-symbols-outlined text-[13px] text-amber-500 fill-icon">star</span>
                                    <span className="font-extrabold text-[11px] text-ink-900">{spot.average_rating || 4.8}</span>
                                </div>
                            </div>
                            <div className="p-3">
                                <h4 className="font-display font-bold text-sm text-ink-900 leading-snug line-clamp-2 mb-1">
                                    {spot.name}
                                </h4>
                                <p className="text-[11.5px] text-ink-600 font-medium line-clamp-1 mb-2">
                                    {spot.address || 'Pulau Jawa'}
                                </p>
                                {spot.description && (
                                    <p className="text-[10.5px] text-ink-700 leading-snug line-clamp-2 italic mb-2">
                                        &ldquo;{spot.description}&rdquo;
                                    </p>
                                )}
                                <div className="flex items-center justify-between pt-2 border-t border-ink-300 gap-2">
                                    <span className="text-sm font-extrabold text-primary tabular-nums">
                                        Rp {Math.round(Number(spot.price) / 1000)}rb
                                    </span>
                                    <Link
                                        href={`/spot/${spot.id}`}
                                        prefetch
                                        className="spot-popup-btn inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold"
                                        style={{ color: '#ffffff', backgroundColor: 'var(--color-primary)' }}
                                    >
                                        <span style={{ color: '#ffffff' }}>Lihat Detail</span>
                                        <span className="material-symbols-outlined text-[14px]" style={{ color: '#ffffff' }}>arrow_forward</span>
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </Popup>
                </Marker>
            ))}
        </>
    );
});

/**
 * Clean Editorial Section Header (Numberless across all devices)
 */
function EditorialSectionHeader({
    title,
    italicAccent,
    subtitle,
    countText,
}: {
    title: string;
    italicAccent?: string;
    subtitle?: string;
    countText?: string;
}) {
    return (
        <div className="flex flex-col gap-1.5 mb-6">
            <div className="flex items-center gap-3.5">
                <div className="flex items-baseline gap-2 shrink-0">
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-ink-900 tracking-tight">
                        {title}{' '}
                        {italicAccent && <em className="serif-accent text-2xl sm:text-3xl text-primary font-normal">{italicAccent}</em>}
                    </h2>
                </div>
                <div className="hidden sm:block flex-1 h-px bg-ink-300/80 mx-2" />
                {countText && (
                    <span className="ml-auto text-xs font-bold text-ink-500 tabular-nums shrink-0">{countText}</span>
                )}
            </div>
            {subtitle && <p className="text-xs sm:text-sm text-ink-500">{subtitle}</p>}
        </div>
    );
}

const SESSION_BATCH_SIZE = 12;

export default function Explorer() {
    const { spots, filters, auth, categories: serverCategories } = usePage<{
        spots: PaginatedData;
        filters: { search?: string; category?: string; tags?: string; min_rating?: string };
        auth: { user?: { id: number; name: string; role: string }; favorite_spots?: number[] };
        categories: Category[];
        availableTags: TagData[];
    }>().props;

    const spotsData = spots.data || [];
    const favoriteSet = useMemo(() => new Set(auth.favorite_spots || []), [auth.favorite_spots]);

    const initialParams = useMemo(() => {
        if (typeof window === 'undefined') return { prov: 'Semua', cat: 'Semua Kategori' };
        const sp = new URLSearchParams(window.location.search);
        const provParam = sp.get('province');
        const catParam = sp.get('category') || filters?.category;
        const validProv = PROVINCES.some((p) => p.name === provParam) ? (provParam as string) : 'Semua';
        return {
            prov: validProv,
            cat: catParam || 'Semua Kategori',
        };
    }, [filters?.category]);

    // Search & Filters
    const [searchInput, setSearchInput] = useState(filters?.search || '');
    const [activeProvince, setActiveProvince] = useState(initialParams.prov);
    const [activeCity, setActiveCity] = useState('Semua Kota');
    const [activeCategory, setActiveCategory] = useState(initialParams.cat);
    const [maxPrice, setMaxPrice] = useState<number>(300000);
    const [minRating, setMinRating] = useState<number>(0);
    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

    // Hero Promoted Slider State (Paid / Featured Spots)
    const promotedSlides = useMemo(() => {
        const promoOnly = spotsData.filter((s) => s.is_promoted);
        return (promoOnly.length > 0 ? promoOnly : spotsData).slice(0, 6);
    }, [spotsData]);

    const [slideIdx, setSlideIdx] = useState(0);
    const [isSliderHovered, setIsSliderHovered] = useState(false);

    useEffect(() => {
        if (promotedSlides.length <= 1 || isSliderHovered) return;
        const timer = window.setInterval(() => {
            setSlideIdx((prev) => (prev + 1) % promotedSlides.length);
        }, 6500);
        return () => window.clearInterval(timer);
    }, [promotedSlides.length, isSliderHovered]);

    // GPS Location for "Rekomendasi Hari Ini" & "Dekat Saya" map centering
    const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>({ lat: -6.9822, lng: 110.4091 });
    const [hasLiveGps, setHasLiveGps] = useState(false);

    useEffect(() => {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                setHasLiveGps(true);
            },
            () => {
                // Default Central Java / Semarang anchor when GPS permission is declined
            },
            { maximumAge: 300000, timeout: 6000 }
        );
    }, []);

    // "Rekomendasi Hari Ini" — Prioritizes closest 24 spots, then shuffles deterministically by date
    const dailyRecommendations = useMemo(() => {
        if (spotsData.length === 0) return [];
        const withDistance = spotsData.map((spot) => ({
            spot,
            dist: computeDistanceMeters(
                userCoords.lat,
                userCoords.lng,
                Number(spot.latitude),
                Number(spot.longitude)
            ),
        }));
        withDistance.sort((a, b) => a.dist - b.dist);

        const nearbyPool = withDistance.slice(0, Math.min(24, withDistance.length)).map((item) => item.spot);
        const todayKey = new Date().toISOString().slice(0, 10);
        const rng = createDailySeededRng(`javafood-${todayKey}`);

        const shuffled = [...nearbyPool];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled.slice(0, 12).map(mapSpotToCard);
    }, [spotsData, userCoords.lat, userCoords.lng]);

    const [dailyVisibleCount, setDailyVisibleCount] = useState(4);

    // Thematic Grouping ("Berdasarkan Hidangan" vs "Berdasarkan Provinsi")
    const [groupingMode, setGroupingMode] = useState<'category' | 'province'>('category');
    const [selectedClusterTab, setSelectedClusterTab] = useState<string>('');
    const [clusterVisibleCount, setClusterVisibleCount] = useState(8);

    const clusterTabs = useMemo(() => {
        if (groupingMode === 'category') {
            return serverCategories.map((c) => c.name);
        }
        return PROVINCES.filter((p) => p.name !== 'Semua').map((p) => p.name);
    }, [groupingMode, serverCategories]);

    const effectiveClusterTab = selectedClusterTab && clusterTabs.includes(selectedClusterTab)
        ? selectedClusterTab
        : clusterTabs[0] || '';

    const clusteredSpots = useMemo(() => {
        if (!effectiveClusterTab) return [];
        if (groupingMode === 'category') {
            return spotsData
                .filter((s) => s.category?.name === effectiveClusterTab)
                .map(mapSpotToCard);
        }
        const citiesInProv = CITY_REGIONS
            .filter((c) => c.province === effectiveClusterTab)
            .map((c) => c.label.toLowerCase());

        return spotsData
            .filter((spot) =>
                spot.tags?.some((t) => {
                    const tLower = t.name.toLowerCase();
                    return citiesInProv.some((c) => c === tLower || c.includes(tLower) || tLower.includes(c));
                })
            )
            .map(mapSpotToCard);
    }, [spotsData, groupingMode, effectiveClusterTab]);

    // Main Filtered Dataset (Applies to Directory & Bottom Map)
    const filteredSpotsDB = useMemo(() => {
        const citiesInProv =
            activeProvince !== 'Semua'
                ? CITY_REGIONS.filter((c) => c.province === activeProvince).map((c) => c.label.toLowerCase())
                : [];
        const activeLower = activeCity !== 'Semua Kota' ? activeCity.toLowerCase() : '';
        const cityParts = activeLower
            ? activeLower
                  .split(/[&,/]+/)
                  .map((part) => part.trim().replace(/^(kota|kab\.|kabupaten)\s+/i, ''))
                  .filter((trimmed) => trimmed.length > 2)
            : [];
        const localQuery = searchInput.trim().toLowerCase();

        return spotsData.filter((spot) => {
            if (localQuery) {
                const hay = `${spot.name} ${spot.address || ''} ${spot.description || ''} ${spot.category?.name || ''}`.toLowerCase();
                if (!hay.includes(localQuery)) return false;
            }

            if (activeCategory !== 'Semua Kategori' && spot.category?.name !== activeCategory) return false;

            if (activeProvince !== 'Semua') {
                const matchesProv = spot.tags?.some((t) => {
                    const tLower = t.name.toLowerCase();
                    return citiesInProv.some((c) => c === tLower || c.includes(tLower) || tLower.includes(c));
                });
                if (!matchesProv) return false;
            }

            if (activeLower) {
                const hasCityTag = spot.tags?.some((t) => {
                    const tLower = t.name.toLowerCase();
                    return tLower === activeLower || activeLower.includes(tLower) || tLower.includes(activeLower);
                });
                const addrLower = spot.address ? spot.address.toLowerCase() : '';
                const inAddress =
                    Boolean(addrLower) &&
                    (addrLower.includes(activeLower) || cityParts.some((part) => addrLower.includes(part)));
                if (!hasCityTag && !inAddress) return false;
            }

            if (Number(spot.price) > maxPrice) return false;
            if ((spot.average_rating || 0) < minRating) return false;
            return true;
        });
    }, [spotsData, searchInput, activeCategory, activeProvince, activeCity, maxPrice, minRating]);

    const mappedDirectorySpots = useMemo(() => filteredSpotsDB.map(mapSpotToCard), [filteredSpotsDB]);

    // Session-based "Lihat Lebih Banyak" (+12 per click so DOM stays snappy & lightweight!)
    const [directoryVisibleCount, setDirectoryVisibleCount] = useState(SESSION_BATCH_SIZE);

    useEffect(() => {
        setDirectoryVisibleCount(SESSION_BATCH_SIZE);
    }, [searchInput, activeCategory, activeProvince, activeCity, maxPrice, minRating]);

    const hasActiveFilter =
        Boolean(searchInput.trim()) ||
        Boolean(filters?.search) ||
        activeProvince !== 'Semua' ||
        activeCity !== 'Semua Kota' ||
        activeCategory !== 'Semua Kategori' ||
        maxPrice < 300000 ||
        minRating > 0;

    const extraFilterBadgeCount = [
        activeCity !== 'Semua Kota',
        maxPrice < 300000,
        minRating > 0,
    ].filter(Boolean).length;

    const resetAllFilters = () => {
        setActiveProvince('Semua');
        setActiveCity('Semua Kota');
        setActiveCategory('Semua Kategori');
        setMaxPrice(300000);
        setMinRating(0);
        setSearchInput('');
        if (filters?.search || filters?.category) {
            router.get('/jelajah', {}, { preserveState: true, preserveScroll: true, replace: true });
        }
    };

    const toggleFavorite = useCallback(
        (e: React.MouseEvent, id: number) => {
            e.preventDefault();
            e.stopPropagation();
            if (!auth.user) {
                router.get('/login');
                return;
            }
            router.post(`/favorites/${id}`, {}, { preserveScroll: true, preserveState: true });
        },
        [auth.user]
    );

    // ============================================================
    // DEDICATED BOTTOM MAP (Compact by default + 1-Click Fullscreen!)
    // ============================================================
    const mapSectionRef = useRef<HTMLElement | null>(null);
    const leafletMapRef = useRef<L.Map | null>(null);
    const [shouldMountMap, setShouldMountMap] = useState(false);
    const [isMapFullscreen, setIsMapFullscreen] = useState(false);

    // Lazy-mount Leaflet map only when user scrolls near the bottom map section (keeps top load 0-jank!)
    useEffect(() => {
        const el = mapSectionRef.current;
        if (!el || shouldMountMap) return;
        if (typeof IntersectionObserver === 'undefined') {
            setShouldMountMap(true);
            return;
        }
        const obs = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setShouldMountMap(true);
                    obs.disconnect();
                }
            },
            { rootMargin: '420px 0px' }
        );
        obs.observe(el);
        return () => obs.disconnect();
    }, [shouldMountMap]);

    // Sync Leaflet canvas size & Escape key when toggling Fullscreen Map
    useEffect(() => {
        const raf = requestAnimationFrame(() => {
            setTimeout(() => {
                leafletMapRef.current?.invalidateSize({ animate: false });
            }, 60);
        });

        if (!isMapFullscreen) {
            document.body.style.overflow = '';
            return () => cancelAnimationFrame(raf);
        }

        document.body.style.overflow = 'hidden';
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsMapFullscreen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            cancelAnimationFrame(raf);
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [isMapFullscreen]);

    const handleSelectProvince = (provName: string) => {
        setActiveProvince(provName);
        setActiveCity('Semua Kota');
        const provConfig = PROVINCES.find((p) => p.name === provName);
        if (provConfig?.coords) {
            leafletMapRef.current?.flyTo(provConfig.coords, provConfig.zoom);
        }
    };

    const handleSelectCity = (cityLabel: string) => {
        setActiveCity(cityLabel);
        const found = CITY_REGIONS.find((c) => c.label === cityLabel);
        if (found?.coords) {
            leafletMapRef.current?.flyTo(found.coords, found.zoom || 12);
        }
    };

    const jumpToBottomMap = () => {
        setShouldMountMap(true);
        mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const openFullscreenMap = () => {
        setShouldMountMap(true);
        setIsMapFullscreen(true);
    };

    const visibleCities =
        activeProvince === 'Semua'
            ? CITY_REGIONS
            : CITY_REGIONS.filter((c) => c.province === activeProvince || c.label === 'Semua Kota');

    const mapCenter: [number, number] = useMemo(() => {
        if (activeProvince !== 'Semua') {
            const found = PROVINCES.find((p) => p.name === activeProvince);
            if (found) return found.coords;
        }
        return [userCoords.lat, userCoords.lng];
    }, [activeProvince, userCoords.lat, userCoords.lng]);

    const activeSlide = promotedSlides[slideIdx] || null;

    return (
        <>
            <Head title="Telusuri Kuliner & Peta Jawa - JAVAFood" />

            <div className="w-full bg-surface text-ink-900">
                {/* ============================================================
                    1. TOP HERO CAROUSEL: MITRA UNGGULAN & PROMOSI BERBAYAR
                    (Yummy Reference Style: Wide Banner + Left/Right Arrows + Pill Dots)
                    ============================================================ */}
                {activeSlide && (
                    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-4">
                        <div
                            onMouseEnter={() => setIsSliderHovered(true)}
                            onMouseLeave={() => setIsSliderHovered(false)}
                            className="relative w-full h-[clamp(210px,34svh,350px)] rounded-3xl overflow-hidden bg-ink-900 shadow-lg border border-ink-300/70 group"
                        >
                            <img
                                key={activeSlide.id}
                                src={resolveSpotImageUrl(
                                    activeSlide.name,
                                    activeSlide.media,
                                    activeSlide.gallery_urls,
                                    activeSlide.category?.name
                                )}
                                alt={activeSlide.name}
                                decoding="async"
                                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = getCategoryFallbackImage(activeSlide.category?.name, activeSlide.name);
                                }}
                            />

                            {/* Warm Readable Dark Gradient Overlay */}
                            <div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    background:
                                        'linear-gradient(180deg, rgba(20,12,6,0.12) 0%, rgba(20,12,6,0.35) 52%, rgba(20,12,6,0.88) 100%)',
                                }}
                            />

                            {/* Top Promoted Sponsor Badge */}
                            <div className="absolute top-4 left-4 sm:top-5 sm:left-6 flex items-center gap-2">
                                <span className="badge-shine inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-300 text-amber-950 text-[11px] font-extrabold uppercase tracking-wider shadow-md">
                                    <span className="material-symbols-outlined text-[14px] fill-icon">workspace_premium</span>
                                    <span>Unggulan &amp; Mitra Promosi</span>
                                </span>
                                {activeSlide.category?.name && (
                                    <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-black/50 text-white text-xs font-bold backdrop-blur-xs">
                                        {activeSlide.category.name}
                                    </span>
                                )}
                            </div>

                            {/* Left & Right Circular Arrow Controls */}
                            {promotedSlides.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        aria-label="Slide sebelumnya"
                                        onClick={() =>
                                            setSlideIdx((prev) => (prev - 1 + promotedSlides.length) % promotedSlides.length)
                                        }
                                        className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/92 hover:bg-white text-primary shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer z-10"
                                    >
                                        <span className="material-symbols-outlined text-[22px]">chevron_left</span>
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Slide berikutnya"
                                        onClick={() => setSlideIdx((prev) => (prev + 1) % promotedSlides.length)}
                                        className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/92 hover:bg-white text-primary shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer z-10"
                                    >
                                        <span className="material-symbols-outlined text-[22px]">chevron_right</span>
                                    </button>
                                </>
                            )}

                            {/* Bottom Content Bar & Active Pill Dots */}
                            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                                <div className="max-w-2xl">
                                    <Link href={`/spot/${activeSlide.id}`} prefetch className="group/title block">
                                        <h1 className="font-display text-xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight group-hover/title:text-amber-200 transition-colors">
                                            {activeSlide.name}
                                        </h1>
                                    </Link>
                                    <p className="text-xs sm:text-sm text-white/85 mt-1.5 line-clamp-1 font-medium">
                                        {activeSlide.address || 'Pulau Jawa'} · Mulai{' '}
                                        <strong className="text-amber-300 font-extrabold">
                                            Rp {Number(activeSlide.price).toLocaleString('id-ID')}
                                        </strong>
                                    </p>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                    <Link
                                        href={`/spot/${activeSlide.id}`}
                                        prefetch
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary hover:bg-primary-400 text-white text-xs font-extrabold shadow-md transition-colors"
                                    >
                                        <span>Kunjungi Tempat</span>
                                        <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                                    </Link>

                                    {/* Yummy-style White Dot + Active Orange Pill Indicator */}
                                    {promotedSlides.length > 1 && (
                                        <div className="flex items-center gap-1.5">
                                            {promotedSlides.map((s, idx) => (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    aria-label={`Slide ${idx + 1}`}
                                                    onClick={() => setSlideIdx(idx)}
                                                    className={`h-2 rounded-full transition-all cursor-pointer ${
                                                        idx === slideIdx ? 'w-6 bg-amber-400' : 'w-2 bg-white/65 hover:bg-white'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* ============================================================
                    2. STICKY ROUNDED PILL FILTER BAR (La Liste Reference Style)
                    ============================================================ */}
                <div className="sticky top-16 z-30 bg-surface/95 backdrop-blur-xs border-b border-ink-200/80 py-3">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-wrap items-center gap-2.5">
                        {/* Rounded Pill Search Input */}
                        <div className="relative flex-1 min-w-55 flex items-center">
                            <span className="material-symbols-outlined absolute left-4 text-ink-400 text-[19px] pointer-events-none">
                                search
                            </span>
                            <input
                                type="text"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Filter nama warung, masakan, atau kota..."
                                className="w-full pl-11 pr-9 py-2.5 rounded-full bg-background-light/65 border border-ink-300 focus:border-primary focus:bg-white text-xs sm:text-sm font-medium text-ink-900 outline-none transition-colors"
                            />
                            {searchInput && (
                                <button
                                    type="button"
                                    onClick={() => setSearchInput('')}
                                    className="absolute right-3.5 text-ink-400 hover:text-ink-800 text-base cursor-pointer"
                                    aria-label="Bersihkan pencarian"
                                >
                                    &times;
                                </button>
                            )}
                        </div>

                        {/* Rounded Pill Province Select */}
                        <div className="relative">
                            <select
                                aria-label="Pilih Provinsi"
                                value={activeProvince}
                                onChange={(e) => handleSelectProvince(e.target.value)}
                                className="appearance-none pl-4 pr-9 py-2.5 rounded-full bg-surface border border-ink-300 hover:border-ink-400 text-xs sm:text-sm font-semibold text-ink-800 outline-none cursor-pointer"
                            >
                                {PROVINCES.map((p) => (
                                    <option key={p.name} value={p.name}>
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                            <span className="material-symbols-outlined text-[17px] text-ink-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                                expand_more
                            </span>
                        </div>

                        {/* Rounded Pill Category Select */}
                        <div className="relative">
                            <select
                                aria-label="Pilih Kategori Hidangan"
                                value={activeCategory}
                                onChange={(e) => setActiveCategory(e.target.value)}
                                className="appearance-none pl-4 pr-9 py-2.5 rounded-full bg-surface border border-ink-300 hover:border-ink-400 text-xs sm:text-sm font-semibold text-ink-800 outline-none cursor-pointer max-w-52.5"
                            >
                                <option value="Semua Kategori">Semua Hidangan</option>
                                {serverCategories.map((c) => (
                                    <option key={c.id} value={c.name}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            <span className="material-symbols-outlined text-[17px] text-ink-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                                expand_more
                            </span>
                        </div>

                        {/* Advanced Filter Modal Trigger (City, Max Price, Rating) */}
                        <button
                            type="button"
                            onClick={() => setIsFilterModalOpen(true)}
                            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                                extraFilterBadgeCount > 0
                                    ? 'bg-primary text-white border-primary'
                                    : 'bg-surface border-ink-300 text-ink-800 hover:border-primary/50'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[17px]">tune</span>
                            <span>Filter Lanjut</span>
                            {extraFilterBadgeCount > 0 && (
                                <span className="w-4 h-4 rounded-full bg-white text-primary text-[10px] font-extrabold flex items-center justify-center">
                                    {extraFilterBadgeCount}
                                </span>
                            )}
                        </button>

                        {/* Quick Jump to Bottom Map Section */}
                        <button
                            type="button"
                            onClick={jumpToBottomMap}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-ink-900 hover:bg-primary text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                        >
                            <span className="material-symbols-outlined text-[17px]">map</span>
                            <span className="hidden sm:inline">Lihat Peta</span>
                        </button>

                        {auth.user?.role === 'admin' && (
                            <Link
                                href="/spot/submit"
                                prefetch
                                className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-full bg-pastel-sage text-pastel-sage-ink text-xs font-extrabold"
                            >
                                <span className="material-symbols-outlined text-[16px]">add_location_alt</span>
                                <span className="hidden lg:inline">Tambah Spot</span>
                            </Link>
                        )}
                    </div>
                </div>

                {/* ============================================================
                    3. MAIN CURATED CONTENT GRIDS (Grouped & Session-Loaded!)
                    ============================================================ */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-14">
                    {!hasActiveFilter ? (
                        <>
                            {/* REKOMENDASI HARI INI (Tanpa Nomor Seksi, Acak Harian Prioritas Sekitar Lokasi) */}
                            {dailyRecommendations.length > 0 && (
                                <section id="rekomendasi-hari-ini" className="scroll-mt-28">
                                    <EditorialSectionHeader
                                        title="Rekomendasi"
                                        italicAccent="Hari Ini"
                                        subtitle={
                                            hasLiveGps
                                                ? 'Pilihan acak harian yang diprioritaskan dari tempat makan terdekat di sekitar lokasi Anda saat ini.'
                                                : 'Pilihan acak segar hari ini dari warung-warung terkurasi di sekitar pusat Jawa (izinkan akses lokasi untuk akurasi terdekat).'
                                        }
                                        countText={`${dailyRecommendations.length} rekomendasi`}
                                    />

                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                                        {dailyRecommendations.slice(0, dailyVisibleCount).map((spot) => (
                                            <SpotCard
                                                key={`daily-${spot.id}`}
                                                spot={spot}
                                                isFavorite={favoriteSet.has(spot.id)}
                                                onToggleFavorite={toggleFavorite}
                                            />
                                        ))}
                                    </div>

                                    {dailyVisibleCount < dailyRecommendations.length && (
                                        <div className="mt-7 flex justify-center">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDailyVisibleCount((prev) =>
                                                        Math.min(dailyRecommendations.length, prev + 4)
                                                    )
                                                }
                                                className="px-7 py-2.5 rounded-full border border-primary/55 bg-surface hover:bg-primary hover:text-white text-primary text-xs sm:text-sm font-extrabold transition-all shadow-2xs cursor-pointer"
                                            >
                                                Lihat Lebih Banyak
                                            </button>
                                        </div>
                                    )}
                                </section>
                            )}

                            {/* KLASTER CITA RASA & WILAYAH */}
                            <section id="klaster-kuliner" className="scroll-mt-28">
                                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                                    <div>
                                        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-ink-900 tracking-tight">
                                            Kelompok <em className="serif-accent text-2xl sm:text-3xl text-primary font-normal">Kurasi</em>
                                        </h2>
                                    </div>

                                    {/* Grouping Dimension Switcher */}
                                    <div className="inline-flex p-1 rounded-full bg-background-light border border-ink-300/80">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setGroupingMode('category');
                                                setSelectedClusterTab('');
                                                setClusterVisibleCount(8);
                                            }}
                                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                                groupingMode === 'category'
                                                    ? 'bg-ink-900 text-white shadow-xs'
                                                    : 'text-ink-600 hover:text-ink-900'
                                            }`}
                                        >
                                            Per Hidangan
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setGroupingMode('province');
                                                setSelectedClusterTab('');
                                                setClusterVisibleCount(8);
                                            }}
                                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                                groupingMode === 'province'
                                                    ? 'bg-ink-900 text-white shadow-xs'
                                                    : 'text-ink-600 hover:text-ink-900'
                                            }`}
                                        >
                                            Per Provinsi
                                        </button>
                                    </div>
                                </div>

                                {/* Wrapped Group Selector Pills (Zero horizontal edge clipping across screens) */}
                                <div className="flex flex-wrap items-center gap-2 pb-6">
                                    {clusterTabs.map((tabName) => {
                                        const isActive = tabName === effectiveClusterTab;
                                        return (
                                            <button
                                                key={tabName}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedClusterTab(tabName);
                                                    setClusterVisibleCount(8);
                                                }}
                                                className={`flex-none px-4 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                                                    isActive
                                                        ? 'bg-primary text-white border-primary shadow-xs'
                                                        : 'bg-surface border-ink-300 text-ink-700 hover:border-primary/50'
                                                }`}
                                            >
                                                {tabName}
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                                    {clusteredSpots.slice(0, clusterVisibleCount).map((spot) => (
                                        <SpotCard
                                            key={`cluster-${spot.id}`}
                                            spot={spot}
                                            isFavorite={favoriteSet.has(spot.id)}
                                            onToggleFavorite={toggleFavorite}
                                        />
                                    ))}
                                </div>

                                {clusterVisibleCount < clusteredSpots.length && (
                                    <div className="mt-7 flex justify-center">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setClusterVisibleCount((prev) =>
                                                    Math.min(clusteredSpots.length, prev + 8)
                                                )
                                            }
                                            className="px-7 py-2.5 rounded-full border border-primary/55 bg-surface hover:bg-primary hover:text-white text-primary text-xs sm:text-sm font-extrabold transition-all shadow-2xs cursor-pointer"
                                        >
                                            Lihat Lebih Banyak di {effectiveClusterTab} ({clusteredSpots.length - clusterVisibleCount} lagi)
                                        </button>
                                    </div>
                                )}
                            </section>
                        </>
                    ) : (
                        /* Active Filter Banner */
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-background-light/70 border border-ink-300">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-extrabold uppercase tracking-wider text-ink-600">Filter Aktif:</span>
                                {searchInput.trim() && (
                                    <span className="px-3 py-1 rounded-full bg-surface border border-ink-300 font-bold text-ink-900">
                                        &ldquo;{searchInput.trim()}&rdquo;
                                    </span>
                                )}
                                {activeProvince !== 'Semua' && (
                                    <span className="px-3 py-1 rounded-full bg-surface border border-ink-300 font-bold text-ink-900">
                                        {activeProvince}
                                    </span>
                                )}
                                {activeCity !== 'Semua Kota' && (
                                    <span className="px-3 py-1 rounded-full bg-surface border border-ink-300 font-bold text-ink-900">
                                        {activeCity}
                                    </span>
                                )}
                                {activeCategory !== 'Semua Kategori' && (
                                    <span className="px-3 py-1 rounded-full bg-surface border border-ink-300 font-bold text-ink-900">
                                        {activeCategory}
                                    </span>
                                )}
                                {maxPrice < 300000 && (
                                    <span className="px-3 py-1 rounded-full bg-surface border border-ink-300 font-bold text-ink-900">
                                        &le; Rp {Math.round(maxPrice / 1000)}rb
                                    </span>
                                )}
                                {minRating > 0 && (
                                    <span className="px-3 py-1 rounded-full bg-surface border border-ink-300 font-bold text-ink-900">
                                        &ge; ★ {minRating.toFixed(1)}
                                    </span>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={resetAllFilters}
                                className="text-xs font-extrabold text-red-600 hover:underline cursor-pointer"
                            >
                                Reset Semua Filter
                            </button>
                        </div>
                    )}

                    {/* DIREKTORI KULINER + SESSION "LIHAT LEBIH BANYAK" */}
                    <section id="direktori-lengkap" className="scroll-mt-28">
                        <EditorialSectionHeader
                            title={hasActiveFilter ? 'Hasil' : 'Direktori'}
                            italicAccent={hasActiveFilter ? 'Telusuri' : 'Kuliner Jawa'}
                            subtitle="Dimuat bertahap per sesi agar penjelajahan tetap ringan, cepat, dan nyaman di semua perangkat."
                            countText={`${mappedDirectorySpots.length} tempat ditemukan`}
                        />

                        {mappedDirectorySpots.length > 0 ? (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                                    {mappedDirectorySpots.slice(0, directoryVisibleCount).map((spot) => (
                                        <SpotCard
                                            key={spot.id}
                                            spot={spot}
                                            isFavorite={favoriteSet.has(spot.id)}
                                            onToggleFavorite={toggleFavorite}
                                        />
                                    ))}
                                </div>

                                {directoryVisibleCount < mappedDirectorySpots.length && (
                                    <div className="mt-9 flex flex-col items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setDirectoryVisibleCount((prev) =>
                                                    Math.min(mappedDirectorySpots.length, prev + SESSION_BATCH_SIZE)
                                                )
                                            }
                                            className="px-8 py-3 rounded-full border-2 border-primary/60 bg-surface hover:bg-primary hover:text-white text-primary text-xs sm:text-sm font-extrabold transition-all shadow-xs cursor-pointer"
                                        >
                                            Lihat Lebih Banyak
                                        </button>
                                        <span className="text-[11px] text-ink-500 font-medium tabular-nums">
                                            Menampilkan {Math.min(directoryVisibleCount, mappedDirectorySpots.length)} dari{' '}
                                            {mappedDirectorySpots.length} tempat kuliner
                                        </span>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="py-16 px-6 rounded-3xl bg-background-light/60 border border-ink-300 text-center">
                                <span className="material-symbols-outlined text-5xl text-ink-400 mb-2">search_off</span>
                                <p className="font-display font-bold text-base text-ink-900">
                                    Tidak ada tempat kuliner yang cocok dengan filter ini
                                </p>
                                <p className="text-xs sm:text-sm text-ink-500 mt-1">
                                    Coba longgarkan batas harga, wilayah, atau kata kunci pencarian.
                                </p>
                                <button
                                    type="button"
                                    onClick={resetAllFilters}
                                    className="mt-4 px-5 py-2.5 rounded-full bg-primary text-white text-xs font-bold cursor-pointer"
                                >
                                    Reset Semua Filter
                                </button>
                            </div>
                        )}
                    </section>

                    {/* ============================================================
                        4. DEDICATED COMPACT BOTTOM MAP SECTION + 1-CLICK FULLSCREEN
                        ("petanya taruh bawah, tempat tersendiri, kecil aja dulu,
                         nanti kalo mau full satu layar bisa diatur")
                        ============================================================ */}
                    <section id="peta-kuliner" ref={mapSectionRef} className="scroll-mt-36 pt-2">
                        <div className="rounded-[28px] bg-background-light/70 border border-ink-300 p-4 sm:p-6 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl bg-primary/12 text-primary flex items-center justify-center shrink-0">
                                        <span className="material-symbols-outlined text-[22px]">map</span>
                                    </div>
                                    <div>
                                        <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink-900 leading-tight">
                                            Peta Interaktif <em className="serif-accent text-2xl text-primary font-normal">Pulau Jawa</em>
                                        </h2>
                                        <p className="text-xs text-ink-600">
                                            Menampilkan <strong className="text-ink-900">{filteredSpotsDB.length}</strong> titik lokasi aktif — klik pin harga untuk melihat ringkasan warung, serta gunakan scroll / cubit touchpad untuk zoom.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => leafletMapRef.current?.flyTo([userCoords.lat, userCoords.lng], 13)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface border border-ink-300 hover:border-primary text-xs font-bold text-ink-800 transition-colors cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-[16px] text-primary">my_location</span>
                                        <span>Dekat Saya</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={openFullscreenMap}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-ink-900 hover:bg-primary text-white text-xs font-extrabold transition-colors shadow-xs cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">open_in_full</span>
                                        <span>Perbesar Satu Layar</span>
                                    </button>
                                </div>
                            </div>

                            {/* Map Container: Isolated Compact Box by Default, or Fullscreen Fixed Overlay when Expanded! */}
                            <div
                                className={
                                    isMapFullscreen
                                        ? 'fixed inset-0 z-60 isolate bg-surface flex flex-col'
                                        : 'relative isolate z-0 h-[clamp(300px,44svh,400px)] w-full rounded-2xl overflow-hidden border border-ink-300 bg-ink-100'
                                }
                            >
                                {/* Floating Top Controls when in Fullscreen Mode */}
                                {isMapFullscreen && (
                                    <div className="relative z-20 bg-surface/95 backdrop-blur-xs border-b border-ink-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                                        <div className="flex items-center gap-2.5 flex-wrap flex-1 min-w-0">
                                            <button
                                                type="button"
                                                onClick={() => setIsMapFullscreen(false)}
                                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-ink-900 hover:bg-primary text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0"
                                            >
                                                <span className="material-symbols-outlined text-[16px]">close_fullscreen</span>
                                                <span>Kecilkan Peta</span>
                                            </button>

                                            <input
                                                type="text"
                                                value={searchInput}
                                                onChange={(e) => setSearchInput(e.target.value)}
                                                placeholder="Cari titik kuliner di peta..."
                                                className="px-4 py-2 rounded-full bg-background-light border border-ink-300 text-xs font-medium text-ink-900 outline-none focus:border-primary w-48 sm:w-64"
                                            />

                                            <select
                                                aria-label="Filter Provinsi di Peta"
                                                value={activeProvince}
                                                onChange={(e) => handleSelectProvince(e.target.value)}
                                                className="px-3.5 py-2 rounded-full bg-surface border border-ink-300 text-xs font-bold text-ink-800 outline-none cursor-pointer"
                                            >
                                                {PROVINCES.map((p) => (
                                                    <option key={p.name} value={p.name}>
                                                        {p.label}
                                                    </option>
                                                ))}
                                            </select>

                                            <select
                                                aria-label="Filter Kategori di Peta"
                                                value={activeCategory}
                                                onChange={(e) => setActiveCategory(e.target.value)}
                                                className="px-3.5 py-2 rounded-full bg-surface border border-ink-300 text-xs font-bold text-ink-800 outline-none cursor-pointer max-w-45"
                                            >
                                                <option value="Semua Kategori">Semua Hidangan</option>
                                                {serverCategories.map((c) => (
                                                    <option key={c.id} value={c.name}>
                                                        {c.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="hidden md:inline text-xs font-bold text-ink-600 tabular-nums">
                                                {filteredSpotsDB.length} lokasi tampil
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => leafletMapRef.current?.flyTo([userCoords.lat, userCoords.lng], 14)}
                                                className="w-9 h-9 rounded-full bg-background-light border border-ink-300 flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
                                                title="Lokasi Saya"
                                            >
                                                <span className="material-symbols-outlined text-[18px]">my_location</span>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Corner Expand Pill inside Compact Mode (trapped safely inside isolate z-0) */}
                                {!isMapFullscreen && (
                                    <button
                                        type="button"
                                        onClick={openFullscreenMap}
                                        className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface/95 hover:bg-ink-900 text-ink-900 hover:text-white border border-ink-300 text-xs font-extrabold shadow-md transition-colors cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-[15px]">fullscreen</span>
                                        <span>Layar Penuh</span>
                                    </button>
                                )}

                                <div className="relative z-0 flex-1 w-full h-full">
                                    {shouldMountMap ? (
                                        <MapContainer
                                            ref={leafletMapRef}
                                            center={mapCenter}
                                            zoom={activeProvince !== 'Semua' ? 9 : 11}
                                            scrollWheelZoom={true}
                                            touchZoom={true}
                                            doubleClickZoom={true}
                                            wheelPxPerZoomLevel={90}
                                            wheelDebounceTime={40}
                                            zoomSnap={1}
                                            zoomDelta={1}
                                            preferCanvas
                                            style={{ height: '100%', width: '100%' }}
                                        >
                                            <MapZoomSync />
                                            <TileLayer
                                                url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
                                                attribution="&copy; Google Maps"
                                            />
                                            <SpotMapMarkers spots={filteredSpotsDB} targetMapRef={leafletMapRef} />
                                        </MapContainer>
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-ink-500">
                                            Memuat peta kuliner Pulau Jawa...
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            {/* ============================================================
                ADVANCED FILTER MODAL (Kabupaten/Kota, Max Price, Min Rating)
                ============================================================ */}
            {isFilterModalOpen && (
                <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
                    <div
                        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
                        onClick={() => setIsFilterModalOpen(false)}
                    />
                    <div className="relative z-10 w-full md:max-w-lg max-h-[86vh] bg-surface rounded-t-[28px] md:rounded-3xl border border-ink-300 shadow-2xl flex flex-col overflow-hidden animate-slideDown">
                        <div className="px-6 py-4 border-b border-ink-200 flex items-center justify-between">
                            <div>
                                <h3 className="font-display font-extrabold text-base text-ink-900">Filter Lanjutan</h3>
                                <p className="text-xs text-ink-500">{filteredSpotsDB.length} tempat kuliner sesuai</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={resetAllFilters}
                                    className="text-xs font-bold text-red-600 hover:underline px-2 py-1 cursor-pointer"
                                >
                                    Reset
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsFilterModalOpen(false)}
                                    className="w-8 h-8 rounded-full bg-ink-100 text-ink-700 flex items-center justify-center hover:bg-ink-200 cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[18px]">close</span>
                                </button>
                            </div>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-5">
                            {/* Kabupaten / Kota */}
                            <div>
                                <label className="font-display text-xs font-extrabold uppercase tracking-wider text-ink-600 block mb-2">
                                    Kabupaten / Kota ({visibleCities.length - 1} Wilayah)
                                </label>
                                <div className="max-h-40 overflow-y-auto p-2.5 bg-background-light/70 rounded-2xl border border-ink-300 flex flex-wrap gap-1.5">
                                    {visibleCities.map((city) => (
                                        <button
                                            key={city.label}
                                            type="button"
                                            onClick={() => handleSelectCity(city.label)}
                                            className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                                                activeCity === city.label
                                                    ? 'bg-primary text-white border-primary'
                                                    : 'bg-surface border-ink-300 text-ink-700 hover:border-primary/40'
                                            }`}
                                        >
                                            {city.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Max Price */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="font-display text-xs font-extrabold uppercase tracking-wider text-ink-600">
                                        Batas Harga Maksimal
                                    </label>
                                    <span className="text-xs font-extrabold text-primary tabular-nums">
                                        Rp {maxPrice.toLocaleString('id-ID')}
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="10000"
                                    max="300000"
                                    step="5000"
                                    value={maxPrice}
                                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                                    className="w-full accent-primary cursor-pointer h-2 bg-ink-200 rounded-lg"
                                />
                            </div>

                            {/* Min Rating */}
                            <div>
                                <label className="font-display text-xs font-extrabold uppercase tracking-wider text-ink-600 block mb-2">
                                    Rating Minimal
                                </label>
                                <div className="grid grid-cols-4 gap-2">
                                    {[
                                        { val: 0, label: 'Semua' },
                                        { val: 4.0, label: '★ 4.0+' },
                                        { val: 4.5, label: '★ 4.5+' },
                                        { val: 4.8, label: '★ 4.8+' },
                                    ].map((r) => (
                                        <button
                                            key={r.val}
                                            type="button"
                                            onClick={() => setMinRating(r.val)}
                                            className={`py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                                                minRating === r.val
                                                    ? 'bg-ink-900 text-white border-ink-900'
                                                    : 'bg-surface border-ink-300 text-ink-700 hover:border-ink-400'
                                            }`}
                                        >
                                            {r.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="p-4 border-t border-ink-200 bg-surface">
                            <button
                                type="button"
                                onClick={() => setIsFilterModalOpen(false)}
                                className="w-full py-3 rounded-full bg-primary hover:bg-primary-600 text-white text-xs font-extrabold cursor-pointer transition-colors"
                            >
                                Terapkan Filter ({filteredSpotsDB.length} Tempat)
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

Explorer.layout = (page: React.ReactNode) => <AppLayout showSearch={false} activeTab="explore">{page}</AppLayout>;
