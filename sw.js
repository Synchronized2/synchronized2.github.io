const CACHE_NAME = "solar-system-v33";
const TEXTURE_CACHE = "solar-system-textures-v1";
const APP_SHELL = [
    "./",
    "./index.html",
    "./solar.html",
    "./penglai.html",
    "./sakura.html",
    "./css/worlds.css?v=1",
    "./css/worlds.css?v=2",
    "./css/worlds.css?v=3",
    "./css/worlds.css?v=4",
    "./css/worlds.css?v=5",
    "./css/worlds.css?v=6",
    "./css/worlds.css?v=7",
    "./zootopia.html",
    "./css/zootopia.css",
    "./js/zootopia.js",
    "./js/zootopia-world.js",
    "./js/zootopia-flight.js",
    "./js/zootopia-carousel.js",
    "./js/zootopia-sky.js",
    "./images/zootopia-preview.webp",
    "./christmas.html",
    "./css/christmas.css?v=2",
    "./js/vendor/three-r149.min.js",
    "./js/christmas.js?v=2",
    "./images/christmas-preview.webp",
    "./fonts/christmas/explora-latin-400-normal.woff2",
    "./park.html",
    "./css/park.css?v=1",
    "./js/park.js?v=1",
    "./js/park-models.js",
    "./js/park-environment.js",
    "./ultra.html",
    "./css/ultra.css?v=1",
    "./js/ultra/main.js?v=1",
    "./js/ultra/book.js",
    "./js/ultra/popup.js",
    "./js/ultra/chapters.js",
    "./css/scene-loading.css?v=1",
    "./js/scene-loading.js?v=1",
    "./css/sakura.css?v=1",
    "./js/sakura.js?v=1",
    "./js/sakura-street.js?v=1",
    "./js/sakura-props.js?v=1",
    "./js/sakura-walkers.js?v=1",
    "./js/site.js?v=1",
    "./js/penglai.js?v=1",
    "./js/penglai-land.js?v=1",
    "./js/penglai-buildings.js?v=1",
    "./js/penglai-life.js?v=1",
    "./js/penglai-sound.js?v=1",
    "./manifest.json",
    "./images/solar-icon.svg",
    "./css/main.css?v=15",
    "./js/solar-system.js?v=14"
];

self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME && key !== TEXTURE_CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET") return;
    const requestUrl = new URL(event.request.url);
    const isTexture = requestUrl.origin === self.location.origin && requestUrl.pathname.includes("/images/textures/");
    if (isTexture) {
        event.respondWith(
            caches.open(TEXTURE_CACHE).then((cache) => cache.match(event.request).then((cached) => {
                if (cached) return cached;
                return fetch(event.request).then((response) => {
                    if (response.ok) cache.put(event.request, response.clone());
                    return response;
                });
            }))
        );
        return;
    }
    event.respondWith(
        fetch(event.request)
            .then((response) => {
                if (response.ok && requestUrl.origin === self.location.origin) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                }
                return response;
            })
            .catch(() => caches.match(event.request))
    );
});
