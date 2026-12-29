import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import {
    PIN_ACCURATE_THRESHOLD_METERS,
    formatAccuracyLabel,
    getCachedUserCoords,
    isAccurateCoords,
    requestUserLocation,
    saveUserCoords,
} from '@/utils/geolocation';

export interface ReverseGeocodeInfo {
    address: string;
    shortAddress: string;
    regionHints: string[];
}

interface LocationPickerMapProps {
    latitude: string;
    longitude: string;
    onChangeCoords: (lat: string, lng: string) => void;
    onAddressFound?: (address: string) => void;
    onReverseGeocode?: (info: ReverseGeocodeInfo) => void;
    autoLocate?: boolean;
    initialSearch?: string;
    theme?: 'light' | 'dark';
}

const DEFAULT_CENTER: [number, number] = [-6.9932, 110.4203]; // Fallback Semarang, Jawa Tengah

const pinIcon = L.divIcon({
    className: 'javafood-picker-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#c85a2b;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.35);"><div style="width:10px;height:10px;border-radius:50%;background:#fff;transform:rotate(45deg);"></div></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
});

function MapClickAndSync({
    position,
    accuracy,
    onSelect,
}: {
    position: [number, number] | null;
    accuracy?: number | null;
    onSelect: (lat: number, lng: number) => void;
}) {
    const map = useMap();

    useEffect(() => {
        if (position) {
            const targetZoom =
                accuracy && accuracy > 1500
                    ? 13
                    : accuracy && accuracy > 400
                      ? 14
                      : Math.max(map.getZoom(), 16);
            map.flyTo(position, targetZoom, { duration: 0.45 });
        }
    }, [position?.[0], position?.[1], accuracy]);

    useMapEvents({
        click(e) {
            onSelect(e.latlng.lat, e.latlng.lng);
        },
    });

    return null;
}

export default function LocationPickerMap({
    latitude,
    longitude,
    onChangeCoords,
    onAddressFound,
    onReverseGeocode,
    autoLocate = false,
    initialSearch = '',
    theme = 'light',
}: LocationPickerMapProps) {
    const [searchQuery, setSearchQuery] = useState(initialSearch);
    const [searching, setSearching] = useState(false);
    const [locating, setLocating] = useState(false);
    const [resolvingAddress, setResolvingAddress] = useState(false);
    const [detectedAddress, setDetectedAddress] = useState<string>('');
    const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
    const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(null);

    const reverseTimerRef = useRef<number | null>(null);
    const reverseAbortRef = useRef<AbortController | null>(null);
    const autoLocatedRef = useRef(false);

    const onChangeCoordsRef = useRef(onChangeCoords);
    onChangeCoordsRef.current = onChangeCoords;
    const onAddressFoundRef = useRef(onAddressFound);
    onAddressFoundRef.current = onAddressFound;
    const onReverseGeocodeRef = useRef(onReverseGeocode);
    onReverseGeocodeRef.current = onReverseGeocode;

    const parsedPosition = useMemo<[number, number] | null>(() => {
        const lat = parseFloat(latitude);
        const lng = parseFloat(longitude);
        if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
            return [lat, lng];
        }
        return null;
    }, [latitude, longitude]);

    const runReverseGeocode = useCallback((lat: number, lng: number, immediate = false) => {
        if (reverseTimerRef.current) {
            window.clearTimeout(reverseTimerRef.current);
        }

        const execute = async () => {
            if (reverseAbortRef.current) {
                reverseAbortRef.current.abort();
            }
            const controller = new AbortController();
            reverseAbortRef.current = controller;
            setResolvingAddress(true);

            try {
                const response = await fetch(
                    `/api/geocode?lat=${encodeURIComponent(lat.toFixed(6))}&lng=${encodeURIComponent(lng.toFixed(6))}`,
                    { signal: controller.signal }
                );
                const res = await response.json();
                if (res.success && res.data) {
                    const shortAddress = String(res.data.short_address || res.data.address || '').trim();
                    const fullAddress = String(res.data.address || shortAddress).trim();
                    const regionHints: string[] = Array.isArray(res.data.region_hints) ? res.data.region_hints : [];

                    if (shortAddress) {
                        setDetectedAddress(shortAddress);
                        onAddressFoundRef.current?.(shortAddress);
                    }
                    onReverseGeocodeRef.current?.({
                        address: fullAddress,
                        shortAddress,
                        regionHints,
                    });
                }
            } catch (err: any) {
                if (err?.name !== 'AbortError') {
                    // Silent fallback: coordinates are still saved cleanly even if Nominatim is slow/offline
                }
            } finally {
                if (reverseAbortRef.current === controller) {
                    setResolvingAddress(false);
                }
            }
        };

        if (immediate) {
            void execute();
        } else {
            reverseTimerRef.current = window.setTimeout(() => {
                void execute();
            }, 450);
        }
    }, []);

    useEffect(() => {
        return () => {
            if (reverseTimerRef.current) window.clearTimeout(reverseTimerRef.current);
            if (reverseAbortRef.current) reverseAbortRef.current.abort();
        };
    }, []);

    const applyCoordinates = useCallback(
        (
            lat: number,
            lng: number,
            message: string,
            immediateReverse = false,
            options?: { accuracy?: number | null; statusType?: 'ok' | 'err' | 'info' }
        ) => {
            onChangeCoordsRef.current(lat.toFixed(6), lng.toFixed(6));
            setGpsAccuracy(options?.accuracy ?? null);
            setStatusMsg({ type: options?.statusType ?? 'ok', text: message });
            runReverseGeocode(lat, lng, immediateReverse);
        },
        [runReverseGeocode]
    );

    const buildGpsStatus = useCallback((lat: number, lng: number, accuracy?: number) => {
        const accLabel = formatAccuracyLabel(accuracy);
        const isCoarse = typeof accuracy === 'number' && accuracy > PIN_ACCURATE_THRESHOLD_METERS;
        if (isCoarse) {
            return {
                statusType: 'info' as const,
                text: `Browser hanya mendeteksi perkiraan jaringan/IP (${accLabel}) sehingga titik bisa meleset. Geser pin merah, cari nama jalan di atas, atau buka dari HP untuk GPS satelit.`,
            };
        }
        return {
            statusType: 'ok' as const,
            text: `Lokasi GPS terdeteksi (${lat.toFixed(5)}, ${lng.toFixed(5)}${accLabel ? ` · akurasi ${accLabel}` : ''}). Geser pin bila perlu disesuaikan.`,
        };
    }, []);

    // Auto-fill from user's GPS when creating a new shop (autoLocate=true and coords are still empty)
    useEffect(() => {
        if (!autoLocate || parsedPosition || autoLocatedRef.current) return;
        autoLocatedRef.current = true;

        const cached = getCachedUserCoords();
        if (cached && isAccurateCoords(cached, PIN_ACCURATE_THRESHOLD_METERS)) {
            const st = buildGpsStatus(cached.lat, cached.lng, cached.accuracy);
            applyCoordinates(cached.lat, cached.lng, st.text, true, {
                accuracy: cached.accuracy ?? null,
                statusType: st.statusType,
            });
            return;
        }

        let cancelled = false;
        setLocating(true);
        setStatusMsg({ type: 'info', text: 'Mencari titik GPS paling akurat (±3 detik)...' });

        requestUserLocation({ force: Boolean(cached), highAccuracy: true, refine: true, timeoutMs: 10000 }).then((res) => {
            if (cancelled) return;
            setLocating(false);
            if (res.live) {
                const st = buildGpsStatus(res.coords.lat, res.coords.lng, res.coords.accuracy);
                applyCoordinates(res.coords.lat, res.coords.lng, st.text, true, {
                    accuracy: res.coords.accuracy ?? null,
                    statusType: st.statusType,
                });
            } else {
                setStatusMsg({
                    type: 'info',
                    text: 'GPS belum aktif. Klik tombol "Lokasi Saya", cari alamat, atau klik langsung titik di peta.',
                });
            }
        });

        return () => {
            cancelled = true;
        };
    }, [autoLocate, parsedPosition, applyCoordinates, buildGpsStatus]);

    const handleSelectPoint = (lat: number, lng: number) => {
        applyCoordinates(
            lat,
            lng,
            `Titik dipilih: ${lat.toFixed(6)}, ${lng.toFixed(6)} — alamat sedang disesuaikan otomatis.`
        );
    };

    const handleSearchLocation = async () => {
        const q = searchQuery.trim();
        if (!q) return;
        setSearching(true);
        setStatusMsg(null);
        try {
            const response = await fetch(`/api/geocode/search?q=${encodeURIComponent(q)}`);
            const res = await response.json();
            if (res.success && res.data) {
                const lat = Number(res.data.latitude);
                const lng = Number(res.data.longitude);
                setGpsAccuracy(null);
                onChangeCoords(lat.toFixed(6), lng.toFixed(6));
                const resolvedAddr = String(res.data.short_address || q).trim();
                setDetectedAddress(resolvedAddr);
                onAddressFound?.(resolvedAddr);
                onReverseGeocode?.({
                    address: String(res.data.display_name || resolvedAddr),
                    shortAddress: resolvedAddr,
                    regionHints: Array.isArray(res.data.region_hints) ? res.data.region_hints : [],
                });
                setStatusMsg({
                    type: 'ok',
                    text: `Lokasi ditemukan (${lat.toFixed(5)}, ${lng.toFixed(5)}). Geser pin merah bila perlu dikoreksi sedikit.`,
                });
            } else {
                setStatusMsg({
                    type: 'err',
                    text: 'Alamat tidak ditemukan. Coba tambahkan nama kota atau langsung klik titiknya di peta.',
                });
            }
        } catch {
            setStatusMsg({
                type: 'err',
                text: 'Gagal mencari alamat. Anda tetap bisa klik langsung titik lokasi di peta.',
            });
        } finally {
            setSearching(false);
        }
    };

    const handleUseMyLocation = () => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setStatusMsg({ type: 'err', text: 'Browser tidak mendukung deteksi lokasi GPS.' });
            return;
        }
        setLocating(true);
        setStatusMsg({ type: 'info', text: 'Mencari titik GPS paling akurat (±3 detik)...' });
        requestUserLocation({ force: true, highAccuracy: true, refine: true, timeoutMs: 10000 }).then((res) => {
            setLocating(false);
            if (res.live) {
                saveUserCoords(res.coords.lat, res.coords.lng, res.coords.accuracy, true);
                const st = buildGpsStatus(res.coords.lat, res.coords.lng, res.coords.accuracy);
                applyCoordinates(res.coords.lat, res.coords.lng, st.text, true, {
                    accuracy: res.coords.accuracy ?? null,
                    statusType: st.statusType,
                });
            } else {
                setStatusMsg({
                    type: 'err',
                    text: res.error || 'Izin lokasi ditolak. Silakan klik langsung titik di peta.',
                });
            }
        });
    };

    const isDark = theme === 'dark';

    return (
        <div
            className="space-y-3"
            style={
                isDark
                    ? {
                          background: 'var(--color-admin-bg)',
                          border: '1px solid var(--color-admin-line)',
                          borderRadius: 16,
                          padding: 14,
                      }
                    : undefined
            }
        >
            {/* Search & GPS Controls */}
            <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex flex-1 gap-2">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSearchLocation();
                            }
                        }}
                        placeholder="Cari nama jalan / landmark / kota di peta..."
                        className={
                            isDark
                                ? 'flex-1 h-11 px-3.5 rounded-xl text-xs font-medium outline-none'
                                : 'flex-1 h-11 px-3.5 rounded-xl border border-ink-300 bg-surface text-sm text-ink-900 placeholder:text-ink-400 outline-none focus:border-primary'
                        }
                        style={
                            isDark
                                ? {
                                      background: 'var(--color-admin-surface)',
                                      border: '1px solid var(--color-admin-line)',
                                      color: 'var(--color-admin-ink)',
                                  }
                                : undefined
                        }
                    />
                    <button
                        type="button"
                        onClick={handleSearchLocation}
                        disabled={searching}
                        className={
                            isDark
                                ? 'h-11 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50'
                                : 'h-11 px-4 rounded-xl bg-ink-900 hover:bg-ink-800 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50'
                        }
                        style={
                            isDark
                                ? { background: 'var(--color-admin-accent)', color: '#fff', border: 'none' }
                                : undefined
                        }
                    >
                        <span className="material-symbols-outlined text-base">search</span>
                        {searching ? 'Mencari...' : 'Cari'}
                    </button>
                </div>
                <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={locating}
                    className={
                        isDark
                            ? 'h-11 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50'
                            : 'h-11 px-3.5 rounded-xl border border-ink-300 bg-surface hover:bg-ink-100 text-ink-700 text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50'
                    }
                    style={
                        isDark
                            ? {
                                  background: 'var(--color-admin-surface)',
                                  border: '1px solid var(--color-admin-line)',
                                  color: 'var(--color-admin-ink)',
                              }
                            : undefined
                    }
                >
                    <span className="material-symbols-outlined text-base">my_location</span>
                    {locating ? 'Mendeteksi GPS...' : 'Lokasi Saya (GPS)'}
                </button>
            </div>

            {/* Interactive Leaflet Map */}
            <div
                className="relative w-full h-72.5 rounded-2xl overflow-hidden z-0"
                style={{
                    border: isDark ? '1px solid var(--color-admin-line)' : '1px solid var(--color-ink-300, #d8ccb8)',
                }}
            >
                <MapContainer
                    center={parsedPosition || DEFAULT_CENTER}
                    zoom={parsedPosition ? 16 : 12}
                    scrollWheelZoom={true}
                    style={{ width: '100%', height: '100%' }}
                >
                    <TileLayer
                        attribution="&copy; Google Maps"
                        url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
                    />
                    <MapClickAndSync position={parsedPosition} accuracy={gpsAccuracy} onSelect={handleSelectPoint} />
                    {parsedPosition && gpsAccuracy && gpsAccuracy > 15 && (
                        <Circle
                            center={parsedPosition}
                            radius={Math.min(gpsAccuracy, 5000)}
                            pathOptions={{
                                color: gpsAccuracy > PIN_ACCURATE_THRESHOLD_METERS ? '#d97706' : '#2563eb',
                                fillColor: gpsAccuracy > PIN_ACCURATE_THRESHOLD_METERS ? '#f59e0b' : '#3b82f6',
                                fillOpacity: 0.12,
                                weight: 1.5,
                            }}
                        />
                    )}
                    {parsedPosition && (
                        <Marker
                            position={parsedPosition}
                            icon={pinIcon}
                            draggable={true}
                            eventHandlers={{
                                dragend(e) {
                                    const latlng = e.target.getLatLng();
                                    handleSelectPoint(latlng.lat, latlng.lng);
                                },
                            }}
                        />
                    )}
                </MapContainer>
                <div
                    className="absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto pointer-events-none z-400 px-3 py-1.5 rounded-xl text-[11px] font-semibold shadow"
                    style={{
                        background: 'rgba(17, 24, 39, 0.85)',
                        color: '#fff',
                    }}
                >
                    {resolvingAddress
                        ? 'Membaca alamat dari titik peta...'
                        : 'Klik peta atau geser pin merah untuk koreksi lokasi & alamat otomatis'}
                </div>
            </div>

            {statusMsg && (
                <div
                    className="flex items-start gap-1.5 text-xs font-semibold"
                    style={{
                        color:
                            statusMsg.type === 'ok'
                                ? isDark
                                    ? '#8ff0b4'
                                    : '#15803d'
                                : statusMsg.type === 'info'
                                  ? isDark
                                      ? '#e0b76e'
                                      : '#745840'
                                  : isDark
                                    ? '#ff8a68'
                                    : '#dc2626',
                    }}
                >
                    <span className="material-symbols-outlined text-base shrink-0">
                        {statusMsg.type === 'ok'
                            ? 'check_circle'
                            : statusMsg.type === 'info'
                              ? 'my_location'
                              : 'error'}
                    </span>
                    <span>{statusMsg.text}</span>
                </div>
            )}

            {detectedAddress && (
                <div
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs"
                    style={
                        isDark
                            ? {
                                  background: 'var(--color-admin-surface)',
                                  border: '1px solid var(--color-admin-line)',
                                  color: 'var(--color-admin-ink)',
                              }
                            : {
                                  background: 'var(--color-ink-100)',
                                  border: '1px solid var(--color-ink-300)',
                                  color: 'var(--color-ink-800)',
                              }
                    }
                >
                    <div className="flex items-center gap-1.5 min-w-0">
                        <span className="material-symbols-outlined text-[16px] text-primary shrink-0">place</span>
                        <span className="truncate font-medium">
                            Terdeteksi: <strong>{detectedAddress}</strong>
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
