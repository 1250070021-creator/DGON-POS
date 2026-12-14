
const CACHE_NAME = "dgon-pos-splash-v6";

const ASSETS = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json",
    "./anh1.png",
    "./anh2.png",
    "./splash.css",
    "./splash.js"
];

// ==========================================
// CAI DAT SERVICE WORKER
// ==========================================

self.addEventListener("install", (event) => {

    event.waitUntil(

        caches.open(CACHE_NAME)

            .then((cache) => {

                console.log("DGON-POS: Creating cache");

                return cache.addAll(ASSETS);

            })

            .then(() => self.skipWaiting())

    );

});

// ==========================================
// XOA CACHE CU
// ==========================================

self.addEventListener("activate", (event) => {

    event.waitUntil(

        caches.keys()

            .then((keys) => {

                return Promise.all(

                    keys

                        .filter((key) =>

                            key.startsWith("dgon-pos") &&
                            key !== CACHE_NAME

                        )

                        .map((key) => caches.delete(key))

                );

            })

            .then(() => self.clients.claim())

    );

});

// ==========================================
// XU LY TAI NGUYEN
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

        fetch(request, { cache: "no-cache" })

            .then(async (response) => {

                if (response.ok) {

                    try {

                        const cache =
                            await caches.open(CACHE_NAME);

                        await cache.put(
                            request,
                            response.clone()
                        );

                    } catch (error) {

                        console.warn("Cache error:", error);

                    }

                }

                return response;

            })

            .catch(async () => {

                const cache =
                    await caches.open(CACHE_NAME);

                const cachedResponse =
                    await cache.match(request);

                if (cachedResponse) {
                    return cachedResponse;
                }

                if (request.mode === "navigate") {

                    const fallback =
                        await cache.match("./index.html");

                    if (fallback) {
                        return fallback;
                    }

                }

                return new Response(
                    "DGON-POS: Khong co ket noi mang",
                    {
                        status: 503,
                        statusText: "Service Unavailable",
                        headers: {
                            "Content-Type":
                                "text/plain; charset=utf-8"
                        }
                    }
                );

            })

    );

});

// ==========================================
// CAP NHAT UNG DUNG
// ==========================================

self.addEventListener("message", (event) => {

    if (
        event.data === "SKIP_WAITING" ||
        event.data?.type === "SKIP_WAITING"
    ) {

        self.skipWaiting();

    }

});
