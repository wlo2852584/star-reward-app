/**
 * Service Worker for Kids Star Rewards PWA
 * Provides offline capabilities by caching app shell assets.
 */

const CACHE_NAME = 'star-rewards-v3';
const ASSETS_TO_CACHE = [
    './index.html',
    './manifest.json',
    './js/app.js',
    './js/storage.js',
    './js/components.js',
    './js/confetti.js',
    './js/theme.js',
    './js/firebase-sync.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE);
        }).then(() => {
            return self.skipWaiting();
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            return self.clients.claim();
        })
    );
});

self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }
            return fetch(event.request).then((response) => {
                // Optional: cache new dynamic requests if needed, or simply return network response
                return response;
            }).catch(() => {
                // Fallback for offline navigation if needed
                if (event.request.mode === 'navigate') {
                    return caches.match('./index.html');
                }
            });
        })
    );
});
