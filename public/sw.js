const CACHE_NAME = 'javafood-cache-v9';
const MAP_CACHE_NAME = 'javafood-map-tiles-v2';
const IMG_CACHE_NAME = 'javafood-images-v3';
const VALID_CACHES = new Set([CACHE_NAME, MAP_CACHE_NAME, IMG_CACHE_NAME]);
const MAX_TILE_ENTRIES = 250;
const MAX_IMAGE_ENTRIES = 350;
const SENSITIVE_PATH_PREFIXES = ['/admin', '/merchant', '/profile', '/favorites', '/login', '/register', '/logout', '/auth', '/api', '/spot/submit'];

async function putWithCap(cacheName, request, response, maxEntries) {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
    const keys = await cache.keys();
    if (keys.length > maxEntries) {
        const overflow = keys.length - maxEntries;
        await Promise.all(keys.slice(0, overflow).map((k) => cache.delete(k)));
    }
}

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((cacheNames) =>
                Promise.all(
                    cacheNames.map((cacheName) => {
                        if (!VALID_CACHES.has(cacheName)) {
                            return caches.delete(cacheName);
                        }
                        return undefined;
                    })
                )
            )
            .then(() => clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') {
        return;
    }

    const url = new URL(event.request.url);

    // Vite dev-server module graph (/@vite/, /@fs/, HMR) must NEVER be cached
    if (url.pathname.includes('/@vite/') || url.pathname.includes('/@fs/') || url.pathname.includes('/@react-refresh')) {
        return;
    }

    // Cache Map Tiles (Google Maps tiles used in Explorer + OpenStreetMap tiles in Detail)
    if (url.hostname.includes('mt1.google.com') || url.hostname.includes('tile.openstreetmap.org')) {
        event.respondWith(
            caches.match(event.request).then((cached) => {
                if (cached) return cached;
                return fetch(event.request).then((networkResponse) => {
                    if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
                        putWithCap(MAP_CACHE_NAME, event.request, networkResponse.clone(), MAX_TILE_ENTRIES);
                    }
                    return networkResponse;
                });
            })
        );
        return;
    }

    // Cache hashed Vite build assets (immutable filenames)
    if (url.origin === self.location.origin && url.pathname.startsWith('/build/')) {
        event.respondWith(
            caches.match(event.request).then((cached) => {
                if (cached) return cached;
                return fetch(event.request).then((networkResponse) => {
                    if (networkResponse && networkResponse.ok) {
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse.clone()));
                    }
                    return networkResponse;
                });
            })
        );
        return;
    }

    // Cache static culinary images (Cache-First with bounded cap)
    if (url.origin === self.location.origin && url.pathname.startsWith('/images/')) {
        event.respondWith(
            caches.match(event.request).then((cached) => {
                if (cached) return cached;
                return fetch(event.request).then((networkResponse) => {
                    if (networkResponse && networkResponse.ok) {
                        putWithCap(IMG_CACHE_NAME, event.request, networkResponse.clone(), MAX_IMAGE_ENTRIES);
                    }
                    return networkResponse;
                });
            })
        );
        return;
    }

    // Never cache authenticated, admin, merchant, or API routes in Service Worker
    if (
        url.origin === self.location.origin &&
        SENSITIVE_PATH_PREFIXES.some((prefix) => url.pathname === prefix || url.pathname.startsWith(prefix + '/'))
    ) {
        return;
    }

    // Network-First, Cache-Fallback for public HTML shell and GET Inertia requests
    if (
        event.request.mode === 'navigate' ||
        event.request.destination === 'document' ||
        event.request.headers.get('X-Inertia')
    ) {
        event.respondWith(
            fetch(event.request)
                .then((networkResponse) => {
                    if (networkResponse && networkResponse.ok) {
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse.clone()));
                    }
                    return networkResponse;
                })
                .catch(async () => {
                    const cachedResponse = await caches.match(event.request);
                    if (cachedResponse) {
                        return cachedResponse;
                    }
                    return new Response('Offline - Server tidak terjangkau sementara', { status: 503 });
                })
        );
    }
});
