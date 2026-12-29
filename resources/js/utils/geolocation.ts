/**
 * Global session-cached browser Geolocation helper:
 * - Requests high-accuracy GPS first (maximumAge: 0) with automatic network fallback on timeout/unavailable
 * - Tracks accuracy so coarse IP/Wi-Fi fixes never lock out high-accuracy requests (e.g. LocationPickerMap)
 * - Syncs with navigator.permissions so granting permission clears stale session denial flags
 */

export interface UserCoords {
    lat: number;
    lng: number;
    accuracy?: number;
    timestamp?: number;
}

export interface GeolocationResult {
    coords: UserCoords;
    live: boolean;
    denied?: boolean;
    error?: string;
}

export const FALLBACK_COORDS: UserCoords = {
    lat: -6.9822,
    lng: 110.4091,
};

export const ACCURATE_THRESHOLD_METERS = 1500;

const COORDS_STORAGE_KEY = 'javafood:user_coords:v2';
const DENIED_STORAGE_KEY = 'javafood:gps_denied:v2';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes per session
export const COORDS_UPDATED_EVENT = 'javafood:coords-updated';

let inFlightRequest: Promise<GeolocationResult> | null = null;

export function isAccurateCoords(coords: UserCoords | null | undefined): boolean {
    if (!coords) return false;
    if (typeof coords.accuracy !== 'number' || !Number.isFinite(coords.accuracy)) {
        return true;
    }
    return coords.accuracy <= ACCURATE_THRESHOLD_METERS;
}

export function getCachedUserCoords(): UserCoords | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.sessionStorage.getItem(COORDS_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as UserCoords;
        if (
            typeof parsed.lat === 'number' &&
            typeof parsed.lng === 'number' &&
            Number.isFinite(parsed.lat) &&
            Number.isFinite(parsed.lng) &&
            (!parsed.timestamp || Date.now() - parsed.timestamp < CACHE_TTL_MS)
        ) {
            return parsed;
        }
    } catch {
        // Ignore storage errors (private browsing, etc.)
    }
    return null;
}

export function isGpsDeniedInSession(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        return window.sessionStorage.getItem(DENIED_STORAGE_KEY) === '1';
    } catch {
        return false;
    }
}

export function saveUserCoords(lat: number, lng: number, accuracy?: number, forceOverwrite = false): UserCoords {
    const existing = getCachedUserCoords();
    // Never downgrade a fresh accurate fix to a coarse IP fix unless explicitly forced
    if (
        !forceOverwrite &&
        existing &&
        isAccurateCoords(existing) &&
        typeof accuracy === 'number' &&
        accuracy > ACCURATE_THRESHOLD_METERS &&
        existing.timestamp &&
        Date.now() - existing.timestamp < 5 * 60 * 1000
    ) {
        return existing;
    }

    const entry: UserCoords = { lat, lng, accuracy, timestamp: Date.now() };
    if (typeof window !== 'undefined') {
        try {
            window.sessionStorage.setItem(COORDS_STORAGE_KEY, JSON.stringify(entry));
            window.sessionStorage.removeItem(DENIED_STORAGE_KEY);
        } catch {
            // Ignore storage errors
        }
        window.dispatchEvent(new CustomEvent<UserCoords>(COORDS_UPDATED_EVENT, { detail: entry }));
    }
    return entry;
}

function getPositionOnce(options: PositionOptions): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });
}

async function queryPermissionState(): Promise<PermissionState | null> {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
        return null;
    }
    try {
        const status = await navigator.permissions.query({ name: 'geolocation' });
        return status.state;
    } catch {
        return null;
    }
}

export function requestUserLocation(options?: {
    force?: boolean;
    highAccuracy?: boolean;
    timeoutMs?: number;
}): Promise<GeolocationResult> {
    const force = options?.force ?? false;
    const highAccuracy = options?.highAccuracy ?? true;
    const timeoutMs = options?.timeoutMs ?? 10000;

    if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.geolocation) {
        return Promise.resolve({
            coords: FALLBACK_COORDS,
            live: false,
            error: 'Browser tidak mendukung deteksi lokasi GPS.',
        });
    }

    if (!force) {
        const cached = getCachedUserCoords();
        if (cached && (!highAccuracy || isAccurateCoords(cached))) {
            return Promise.resolve({ coords: cached, live: true });
        }
        if (inFlightRequest) {
            return inFlightRequest;
        }
    }

    const promise = (async (): Promise<GeolocationResult> => {
        const permState = await queryPermissionState();
        if (permState === 'granted') {
            try {
                window.sessionStorage.removeItem(DENIED_STORAGE_KEY);
            } catch {
                // Ignore storage errors
            }
        } else if (permState === 'denied' && !force) {
            try {
                window.sessionStorage.setItem(DENIED_STORAGE_KEY, '1');
            } catch {
                // Ignore storage errors
            }
            return {
                coords: getCachedUserCoords() || FALLBACK_COORDS,
                live: false,
                denied: true,
                error: 'Izin lokasi ditolak di browser. Aktifkan izin lokasi pada ikon gembok/info di bilah alamat.',
            };
        } else if (!force && isGpsDeniedInSession()) {
            return {
                coords: FALLBACK_COORDS,
                live: false,
                denied: true,
                error: 'Izin lokasi sebelumnya ditolak di sesi ini.',
            };
        }

        try {
            const pos = await getPositionOnce({
                enableHighAccuracy: highAccuracy,
                maximumAge: force || highAccuracy ? 0 : 60000,
                timeout: timeoutMs,
            });
            const saved = saveUserCoords(
                pos.coords.latitude,
                pos.coords.longitude,
                pos.coords.accuracy,
                force
            );
            return { coords: saved, live: true };
        } catch (err) {
            const geoErr = err as GeolocationPositionError;
            if (geoErr?.code === geoErr?.PERMISSION_DENIED) {
                try {
                    window.sessionStorage.setItem(DENIED_STORAGE_KEY, '1');
                } catch {
                    // Ignore storage errors
                }
                return {
                    coords: getCachedUserCoords() || FALLBACK_COORDS,
                    live: false,
                    denied: true,
                    error: 'Izin lokasi ditolak. Aktifkan izin lokasi di browser atau pilih titik langsung di peta.',
                };
            }

            // Automatic fallback: if highAccuracy timed out or unavailable (common indoors/desktop),
            // retry once with network/coarse location so user still gets a working nearby fix.
            if (highAccuracy) {
                try {
                    const fallbackPos = await getPositionOnce({
                        enableHighAccuracy: false,
                        maximumAge: 60000,
                        timeout: 6000,
                    });
                    const saved = saveUserCoords(
                        fallbackPos.coords.latitude,
                        fallbackPos.coords.longitude,
                        fallbackPos.coords.accuracy,
                        force
                    );
                    return { coords: saved, live: true };
                } catch {
                    // Fall through to error return below
                }
            }

            const existing = getCachedUserCoords();
            return {
                coords: existing || FALLBACK_COORDS,
                live: Boolean(existing),
                denied: false,
                error: 'Gagal mendeteksi lokasi GPS secara otomatis. Anda tetap bisa klik langsung di peta.',
            };
        }
    })().finally(() => {
        if (!force) {
            inFlightRequest = null;
        }
    });

    if (!force) {
        inFlightRequest = promise;
    }

    return promise;
}
