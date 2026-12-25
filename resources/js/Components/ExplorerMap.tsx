import 'leaflet/dist/leaflet.css';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { getCategoryFallbackImage } from '@/Components/SpotCard';

// Fix default Leaflet marker icon paths in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export interface MapSpotItem {
    id: number;
    name: string;
    description?: string;
    address?: string;
    latitude: string | number;
    longitude: string | number;
    price: string | number;
    is_promoted: boolean;
    average_rating: number;
    category?: { id: number; name: string } | null;
    image_url?: string | null;
    media?: { id: number; original_url: string }[];
    gallery_urls?: string[];
}

const CURATED_SPOTS = /(Lekker Paimo|Lumpia Gang Lombok|Mie Kopyok Pak Dhuwur|Nasi Gandul Pak Memet|Soto Bangkong|Toko Oen Semarang)/i;

function resolveMapSpotImage(spot: MapSpotItem): string {
    if (spot.image_url) return spot.image_url;
    if (spot.media && spot.media.length > 0 && spot.media[0].original_url) return spot.media[0].original_url;
    if (spot.gallery_urls && spot.gallery_urls.length > 0 && spot.gallery_urls[0]) return spot.gallery_urls[0];
    if (CURATED_SPOTS.test(spot.name)) {
        const folderName = spot.name.toUpperCase().replace(/\s+/g, '_');
        return `/images/merchants/${folderName}/unnamed.webp`;
    }
    return getCategoryFallbackImage(spot.category?.name, spot.name);
}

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

interface VisibleMapPin {
    spot: MapSpotItem;
    lat: number;
    lng: number;
}

function declutterSpotsForZoom(spots: MapSpotItem[], zoom: number): VisibleMapPin[] {
    const scale = 256 * Math.pow(2, zoom);
    const minW = 74;
    const minH = 32;

    const prioritized = [...spots].sort((a, b) => {
        if (Boolean(b.is_promoted) !== Boolean(a.is_promoted)) return b.is_promoted ? 1 : -1;
        const ratingDiff = (Number(b.average_rating) || 0) - (Number(a.average_rating) || 0);
        if (ratingDiff !== 0) return ratingDiff;
        return a.id - b.id;
    });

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
                        const candLat = 90 - (360 * Math.atan(Math.exp(-mercY * 2 * Math.PI))) / Math.PI;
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

function MapControllerBridge({
    onReady,
}: {
    onReady: (map: L.Map | null) => void;
}) {
    const map = useMap();
    useEffect(() => {
        map.scrollWheelZoom?.enable();
        map.touchZoom?.enable();
        map.doubleClickZoom?.enable();
        onReady(map);
        return () => onReady(null);
    }, [map, onReady]);
    return null;
}

const SpotMapMarkers = React.memo(function SpotMapMarkers({
    spots,
}: {
    spots: MapSpotItem[];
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
                            map.flyTo([lat, lng], Math.max(map.getZoom(), 15));
                        },
                    }}
                >
                    <Popup minWidth={220} maxWidth={260} className="custom-spot-popup">
                        <div className="w-57.5 overflow-hidden rounded-2xl bg-surface">
                            <div className="relative h-28 w-full overflow-hidden bg-ink-200">
                                <img
                                    src={resolveMapSpotImage(spot)}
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

export interface ExplorerMapHandle {
    flyTo: (coords: [number, number], zoom: number) => void;
    invalidateSize: () => void;
}

interface ExplorerMapProps {
    spots: MapSpotItem[];
    center: [number, number];
    zoom: number;
    onMapReady: (handle: ExplorerMapHandle | null) => void;
}

export default function ExplorerMap({ spots, center, zoom, onMapReady }: ExplorerMapProps) {
    const handleReady = React.useCallback(
        (map: L.Map | null) => {
            if (!map) {
                onMapReady(null);
                return;
            }
            onMapReady({
                flyTo: (coords, z) => map.flyTo(coords, z),
                invalidateSize: () => map.invalidateSize({ animate: false }),
            });
        },
        [onMapReady]
    );

    return (
        <MapContainer
            center={center}
            zoom={zoom}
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
            <MapControllerBridge onReady={handleReady} />
            <TileLayer
                url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
                attribution="&copy; Google Maps"
            />
            <SpotMapMarkers spots={spots} />
        </MapContainer>
    );
}
