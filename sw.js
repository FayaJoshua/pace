
const CACHE_NAME = "pace-v1.1.5";

const FILES = [
    "./",
    "./index.html",
    "./style.css?v=1.1.5",
    "./app.js?v=1.1.5",
    "./manifest.json",
    "./assets/icons/icon-180.png",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png",
    "./assets/fonts/InterVariable.woff2"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(FILES.map(url => new Request(url, {cache: "reload"}))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("pace-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    if (
        event.request.method !== "GET" ||
        new URL(event.request.url).origin !== self.location.origin
    ) return;

    event.respondWith(
        fetch(event.request)
            .catch(async () => {
                const cached = await caches.open(CACHE_NAME).then(cache => cache.match(event.request));

                if (cached) return cached;

                if (event.request.mode === "navigate") {
                    return caches.open(CACHE_NAME).then(cache => cache.match("./index.html"));
                }

                return Response.error();
            })
    );
});

