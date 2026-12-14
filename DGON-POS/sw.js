
const CACHE_NAME = "dgon-pos-commercial-v2";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json",
    "./icon.svg"
];

// Cài đặt Service Worker
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

// Xóa bộ nhớ đệm của phiên bản cũ
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("dgon-pos-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// Xử lý truy cập website
self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;

    if (
        new URL(request.url).origin !== self.location.origin
    ) return;

    event.respondWith(
        fetch(request)
            .then(async response => {

                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);

                    await cache.put(
                        request,
                        response.clone()
                    ).catch(() => {});
                }

                return response;
            })
            .catch(async () => {

                const cached = await caches.match(request);

                if (cached) return cached;

                if (request.mode === "navigate") {
                    const home = await caches.match("./index.html");

                    if (home) return home;
                }

                return new Response(
                    "DGON POS đang ngoại tuyến.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type":
                                "text/plain;charset=utf-8"
                        }
                    }
                );
            })
    );
});
