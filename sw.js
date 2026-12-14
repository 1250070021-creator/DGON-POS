
/* ==========================================
   DGON-POS - SERVICE WORKER V8
   Design by Thang Quang
========================================== */

const CACHE_NAME = "dgon-pos-splash-v8";

const ASSETS = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json",
    "./icon.svg",
    "./anh1.png",
    "./anh2.png",
    "./splash.css",
    "./splash.js"
];

// ==========================================
// INSTALL
// ==========================================

self.addEventListener("install", (event) => {

    event.waitUntil(

        (async () => {

            const cache = await caches.open(
                CACHE_NAME
            );

            const requests = ASSETS.map(
                (asset) => new Request(
                    new URL(
                        asset,
                        self.registration.scope
                    ),
                    { cache: "reload" }
                )
            );

            await cache.addAll(requests);

            await self.skipWaiting();

        })()

    );

});

// ==========================================
// ACTIVATE
// ==========================================

self.addEventListener("activate", (event) => {

    event.waitUntil(

        (async () => {

            const keys = await caches.keys();

            await Promise.all(

                keys

                    .filter((key) =>

                        key.startsWith("dgon-pos") &&
                        key !== CACHE_NAME

                    )

                    .map((key) => caches.delete(key))

            );

            await self.clients.claim();

        })()

    );

});

// ==========================================
// FETCH
// ==========================================

self.addEventListener("fetch", (event) => {

    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== "GET") {
        return;
    }

    if (url.origin !== self.location.origin) {
        return;
    }

    if (!url.href.startsWith(self.registration.scope)) {
        return;
    }

    event.respondWith(

        (async () => {

            const cache = await caches.open(
                CACHE_NAME
            );

            try {

                // Uu tien phien ban moi tu GitHub

                const response = await fetch(
                    request,
                    { cache: "no-cache" }
                );

                if (response.ok) {

                    try {

                        await cache.put(
                            request,
                            response.clone()
                        );

                    } catch (error) {

                        console.warn(
                            "DGON cache error:",
                            error
                        );

                    }

                }

                if (response.status >= 500) {

                    throw new Error(
                        "Server unavailable"
                    );

                }

                return response;

            } catch (error) {

                // Su dung cache khi mat mang

                const cachedResponse =
                    await cache.match(request);

                if (cachedResponse) {

                    return cachedResponse;

                }

                // Ho tro cac file co tham so phien ban

                const assetUrl = new URL(
                    request.url
                );

                assetUrl.search = "";

                const cachedAsset =
                    await cache.match(
                        assetUrl.href
                    );

                if (cachedAsset) {

                    return cachedAsset;

                }

                // Trang mac dinh khi offline

                if (request.mode === "navigate") {

                    const fallback =
                        await cache.match(
                            "./index.html"
                        );

                    if (fallback) {

                        return fallback;

                    }

                }

                return new Response(

                    "DGON-POS: Không có kết nối mạng",

                    {
                        status: 503,
                        headers: {
                            "Content-Type":
                                "text/plain; charset=utf-8"
                        }
                    }

                );

            }

        })()

    );

});

// ==========================================
// NHAN LENH CAP NHAT
// ==========================================

self.addEventListener("message", (event) => {

    if (
        event.data === "SKIP_WAITING" ||
        event.data?.type === "SKIP_WAITING"
    ) {

        event.waitUntil(
            self.skipWaiting()
        );

    }

});
