import React, { useEffect, useMemo, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';

interface LocationPickerMapProps {
    latitude: string;
    longitude: string;
    onChangeCoords: (lat: string, lng: string) => void;
    onAddressFound?: (address: string) => void;
    initialSearch?: string;
    theme?: 'light' | 'dark';
}

const DEFAULT_CENTER: [number, number] = [-6.9932, 110.4203]; // Semarang, Jawa Tengah

const pinIcon = L.divIcon({
    className: 'javafood-picker-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#c85a2b;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.35);"><div style="width:10px;height:10px;border-radius:50%;background:#fff;transform:rotate(45deg);"></div></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
});

function MapClickAndSync({
    position,
    onSelect,
}: {
    position: [number, number] | null;
    onSelect: (lat: number, lng: number) => void;
}) {
    const map = useMap();

    useEffect(() => {
        if (position) {
            map.flyTo(position, Math.max(map.getZoom(), 15), { duration: 0.5 });
        }
    }, [position?.[0], position?.[1]]);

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
    initialSearch = '',
    theme = 'light',
}: LocationPickerMapProps) {
    const [searchQuery, setSearchQuery] = useState(initialSearch);
    const [searching, setSearching] = useState(false);
    const [locating, setLocating] = useState(false);
    const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

    const parsedPosition = useMemo<[number, number] | null>(() => {
        const lat = parseFloat(latitude);
        const lng = parseFloat(longitude);
        if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
            return [lat, lng];
        }
        return null;
    }, [latitude, longitude]);

    const handleSelectPoint = (lat: number, lng: number) => {
        onChangeCoords(lat.toFixed(6), lng.toFixed(6));
        setStatusMsg({ type: 'ok', text: `Titik dipilih: ${lat.toFixed(6)}, ${lng.toFixed(6)}` });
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
                onChangeCoords(lat.toFixed(6), lng.toFixed(6));
                if (onAddressFound) {
                    onAddressFound(q);
                }
                setStatusMsg({
                    type: 'ok',
                    text: `Lokasi ditemukan (${lat.toFixed(5)}, ${lng.toFixed(5)}). Klik atau geser pin di peta bila perlu disesuaikan.`,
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
        setStatusMsg(null);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                onChangeCoords(lat.toFixed(6), lng.toFixed(6));
                setStatusMsg({ type: 'ok', text: `Lokasi GPS aktif: ${lat.toFixed(6)}, ${lng.toFixed(6)}` });
                setLocating(false);
            },
            () => {
                setStatusMsg({ type: 'err', text: 'Izin lokasi ditolak. Silakan klik langsung titik di peta.' });
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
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
                        {searching ? 'Mencari...' : 'Cari di Peta'}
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
                    {locating ? 'Mendeteksi...' : 'Lokasi Saya'}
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
                    zoom={parsedPosition ? 15 : 11}
                    scrollWheelZoom={true}
                    style={{ width: '100%', height: '100%' }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <MapClickAndSync position={parsedPosition} onSelect={handleSelectPoint} />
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
                        background: 'rgba(17, 24, 39, 0.82)',
                        color: '#fff',
                        backdropFilter: 'blur(4px)',
                    }}
                >
                    Klik titik di peta atau geser pin merah untuk menentukan koordinat toko
                </div>
            </div>

            {statusMsg && (
                <div
                    className="flex items-center gap-1.5 text-xs font-semibold"
                    style={{
                        color:
                            statusMsg.type === 'ok'
                                ? isDark
                                    ? '#8ff0b4'
                                    : '#15803d'
                                : isDark
                                  ? '#ff8a68'
                                  : '#dc2626',
                    }}
                >
                    <span className="material-symbols-outlined text-base shrink-0">
                        {statusMsg.type === 'ok' ? 'check_circle' : 'error'}
                    </span>
                    <span>{statusMsg.text}</span>
                </div>
            )}
        </div>
    );
}
