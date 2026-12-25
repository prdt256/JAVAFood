/**
 * Global session-cached browser Geolocation helper (Option B: request early on site load,
 * reuse immediately across Explorer, LocationPickerMap, and SubmitSpot without repeated prompts).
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

const COORDS_STORAGE_KEY = 'javafood:user_coords:v1';
const DENIED_STORAGE_KEY = 'javafood:gps_denied:v1';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes per session
export const COORDS_UPDATED_EVENT = 'javafood:coords-updated';

let inFlightRequest: Promise<GeolocationResult> | null = null;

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

export function saveUserCoords(lat: number, lng: number, accuracy?: number): UserCoords {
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

export function requestUserLocation(options?: {
    force?: boolean;
    highAccuracy?: boolean;
    timeoutMs?: number;
}): Promise<GeolocationResult> {
    const force = options?.force ?? false;
    const highAccuracy = options?.highAccuracy ?? false;
    const timeoutMs = options?.timeoutMs ?? 8000;

    if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.geolocation) {
        return Promise.resolve({
            coords: FALLBACK_COORDS,
            live: false,
            error: 'Browser tidak mendukung deteksi lokasi GPS.',
        });
    }

    if (!force) {
        const cached = getCachedUserCoords();
        if (cached) {
            return Promise.resolve({ coords: cached, live: true });
        }
        if (isGpsDeniedInSession()) {
            return Promise.resolve({
                coords: FALLBACK_COORDS,
                live: false,
                denied: true,
                error: 'Izin lokasi sebelumnya ditolak di sesi ini.',
            });
        }
        if (inFlightRequest) {
            return inFlightRequest;
        }
    }

    const promise = new Promise<GeolocationResult>((resolve) => {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const saved = saveUserCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
                resolve({ coords: saved, live: true });
            },
            (err) => {
                const denied = err.code === err.PERMISSION_DENIED;
                if (denied) {
                    try {
                        window.sessionStorage.setItem(DENIED_STORAGE_KEY, '1');
                    } catch {
                        // Ignore storage errors
                    }
                }
                resolve({
                    coords: getCachedUserCoords() || FALLBACK_COORDS,
                    live: false,
                    denied,
                    error: denied
                        ? 'Izin lokasi ditolak. Aktifkan izin lokasi di browser atau pilih titik langsung di peta.'
                        : 'Gagal mendeteksi lokasi GPS secara otomatis. Anda tetap bisa klik langsung di peta.',
                });
            },
            {
                enableHighAccuracy: highAccuracy,
                maximumAge: force ? 0 : 120000,
                timeout: timeoutMs,
            }
        );
    }).finally(() => {
        if (!force) {
            inFlightRequest = null;
        }
    });

    if (!force) {
        inFlightRequest = promise;
    }

    return promise;
}
