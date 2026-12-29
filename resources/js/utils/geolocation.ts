/**
 * Global session-cached browser Geolocation helper:
 * - Supports watchPosition best-fix refinement (waits briefly for a sharper Wi-Fi/GPS lock
 *   instead of stopping at the first coarse IP/cache reading)
 * - Automatic network fallback on timeout/unavailable
 * - Tracks accuracy so coarse IP/Wi-Fi fixes never lock out high-accuracy requests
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
export const PIN_ACCURATE_THRESHOLD_METERS = 300;

const COORDS_STORAGE_KEY = 'javafood:user_coords:v2';
const DENIED_STORAGE_KEY = 'javafood:gps_denied:v2';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes per session
export const COORDS_UPDATED_EVENT = 'javafood:coords-updated';

let inFlightRequest: Promise<GeolocationResult> | null = null;

export function isAccurateCoords(
    coords: UserCoords | null | undefined,
    thresholdMeters = ACCURATE_THRESHOLD_METERS
): boolean {
    if (!coords) return false;
    if (typeof coords.accuracy !== 'number' || !Number.isFinite(coords.accuracy)) {
        return true;
    }
    return coords.accuracy <= thresholdMeters;
}

export function formatAccuracyLabel(accuracy?: number | null): string {
    if (typeof accuracy !== 'number' || !Number.isFinite(accuracy) || accuracy <= 0) {
        return '';
    }
    if (accuracy < 1000) {
        return `±${Math.max(5, Math.round(accuracy))} m`;
    }
    return `±${(accuracy / 1000).toFixed(1).replace('.', ',')} km`;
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

/**
 * Sample multiple readings via watchPosition for a short window and pick the lowest-accuracy (sharpest) fix.
 * Resolves immediately as soon as a reading achieves <= targetAccuracyMeters (default 50 m).
 */
function getBestPositionViaWatch(params: {
    targetAccuracyMeters?: number;
    settleMs?: number;
    timeoutMs?: number;
}): Promise<GeolocationPosition> {
    const targetAccuracy = params.targetAccuracyMeters ?? 50;
    const settleMs = params.settleMs ?? 3500;
    const timeoutMs = params.timeoutMs ?? 10000;

    return new Promise((resolve, reject) => {
        let bestPos: GeolocationPosition | null = null;
        let finished = false;
        let settleTimer: number | null = null;
        let hardTimer: number | null = null;
        let watchId: number | null = null;

        const cleanup = () => {
            if (watchId !== null) {
                navigator.geolocation.clearWatch(watchId);
                watchId = null;
            }
            if (settleTimer !== null) {
                window.clearTimeout(settleTimer);
                settleTimer = null;
            }
            if (hardTimer !== null) {
                window.clearTimeout(hardTimer);
                hardTimer = null;
            }
        };

        const finishSuccess = (pos: GeolocationPosition) => {
            if (finished) return;
            finished = true;
            cleanup();
            resolve(pos);
        };

        const finishError = (err: unknown) => {
            if (finished) return;
            finished = true;
            cleanup();
            if (bestPos) {
                resolve(bestPos);
            } else {
                reject(err);
            }
        };

        hardTimer = window.setTimeout(() => {
            if (bestPos) {
                finishSuccess(bestPos);
            } else {
                finishError({ code: 3, message: 'Timeout' });
            }
        }, timeoutMs);

        watchId = navigator.geolocation.watchPosition(
            (pos) => {
                if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
                    bestPos = pos;
                }

                if (pos.coords.accuracy <= targetAccuracy) {
                    finishSuccess(bestPos);
                    return;
                }

                if (settleTimer === null) {
                    settleTimer = window.setTimeout(() => {
                        if (bestPos) finishSuccess(bestPos);
                    }, settleMs);
                }
            },
            (err) => {
                // Permission denied should abort immediately; transient errors allow waiting for timeout/bestPos
                if (err.code === err.PERMISSION_DENIED) {
                    bestPos = null;
                    finishError(err);
                } else if (!bestPos) {
                    finishError(err);
                }
            },
            {
                enableHighAccuracy: true,
                maximumAge: 0,
                timeout: timeoutMs,
            }
        );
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
    refine?: boolean;
    timeoutMs?: number;
}): Promise<GeolocationResult> {
    const force = options?.force ?? false;
    const highAccuracy = options?.highAccuracy ?? true;
    const refine = options?.refine ?? false;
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
        const threshold = refine ? PIN_ACCURATE_THRESHOLD_METERS : ACCURATE_THRESHOLD_METERS;
        if (cached && (!highAccuracy || isAccurateCoords(cached, threshold))) {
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
            const pos = refine && highAccuracy
                ? await getBestPositionViaWatch({
                      targetAccuracyMeters: 50,
                      settleMs: 3500,
                      timeoutMs,
                  })
                : await getPositionOnce({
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
