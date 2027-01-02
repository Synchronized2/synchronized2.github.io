const CACHE_NAME = "solar-system-v150-boarding-tower-tank-j16";
const CHARACTER_CACHE = "zootopia-characters-v1";
const TEXTURE_CACHE = "solar-system-textures-v1";
const APP_SHELL = [
    "./",
    "./index.html",
    "./solar.html",
    "./css/worlds.css?v=9",
    "./beijing.html",
    "./css/beijing.css",
    "./images/beijing-icon.svg",
    "./images/beijing-preview.webp",
    "./js/beijing.js",
    "./js/beijing-world.js",
    "./js/beijing-tower.js",
    "./js/beijing-kit.js",
    "./js/beijing-park.js",
    "./js/beijing-guide.js",
    "./js/beijing-gate.js",
    "./js/beijing-lands.js",
    "./js/beijing-jungle.js",
    "./js/beijing-tracks.js",
    "./js/beijing-spinners.js",
    "./js/beijing-studios.js",
    "./js/beijing-experiences.js",
    "./zootopia.html",
    "./css/zootopia.css?v=22",
    "./images/zootopia-icon.svg",
    "./js/zootopia.js?v=103",
    "./js/zootopia-company.js?v=2",
    "./js/zootopia-rainwear.js?v=4",
    "./js/zootopia-guests.js?v=3",
    "./js/zootopia-streets.js?v=9",
    "./js/zootopia-avenue.js?v=2",
    "./js/zootopia-climate.js?v=2",
    "./js/zootopia-bonds.js?v=3",
    "./js/zootopia-bonds.js?v=4",
    "./js/zootopia-seats.js?v=1",
    "./js/zootopia-access.js?v=2",
    "./js/zootopia-world.js?v=48",
    "./js/zootopia-home.js?v=11",
    "./js/zootopia-household.js?v=5",
    "./js/zootopia-household.js?v=6",
    "./js/zootopia-party.js?v=5",
    "./js/zootopia-party.js?v=6",
    "./js/zootopia-outings.js?v=3",
    "./js/zootopia-penthouse.js?v=3",
    "./js/zootopia-glide.js?v=1",
    "./js/zootopia-boy.js?v=15",
    "./js/zootopia-music.js?v=3",
    "./js/zootopia-lake.js?v=5",
    "./js/zootopia-dive.js?v=6",
    "./js/zootopia-roads.js?v=2",
    "./js/zootopia-drive.js?v=1",
    "./js/zootopia-trip.js?v=31",
    "./js/zootopia-adventure.js?v=10",
    "./js/zootopia-giants.js?v=2",
    "./js/zootopia-festival.js?v=10",
    "./js/zootopia-sports.js?v=2",
    "./js/zootopia-art.js?v=5",
    "./js/zootopia-flight.js?v=9",
    "./js/zootopia-carousel.js?v=7",
    "./js/zootopia-sky.js?v=5",
    "./js/zootopia-seasons.js?v=5",
    "./js/zootopia-island.js?v=13",
    "./js/zootopia-parks.js?v=10",
    "./js/zootopia-rail.js?v=5",
    "./images/zootopia-preview.webp?v=2",
    "./christmas.html",
    "./css/christmas.css?v=2",
    "./js/vendor/three-r149.min.js",
    "./js/christmas.js?v=2",
    "./images/christmas-preview.webp",
    "./fonts/christmas/explora-latin-400-normal.woff2",
    "./css/scene-loading.css?v=1",
    "./js/scene-loading.js?v=1",
    "./js/site.js?v=1",
    "./manifest.json",
    "./images/solar-icon.svg",
    "./images/earth-preview.jpg",
    "./images/bamboo.svg",
    "./images/acacia.svg",
    "./images/canopy.svg",
    "./css/main.css?v=17",
    "./css/solar-day-night.css?v=3",
    "./js/solar-day-night.js?v=3",
    "./js/solar-system.js?v=18"
];

self.addEventListener("install", (event) => {
    // Avoid an all-or-nothing burst of requests while the park is loading.
    // Keep a working previous copy of a resource if its refresh failed.
    event.waitUntil((async()=>{
        const cache=await caches.open(CACHE_NAME);
        const queue=APP_SHELL.slice();
        async function fill(){
            while(queue.length){
                const url=queue.shift();
                const prior=await caches.match(url);
                if(prior && /[?]v=\d+$/.test(url)){
                    await cache.put(url,prior);
                    continue;
                }
                try {
                    const response=await fetch(url,{priority:"low"});
                    if(!response.ok)throw Error(String(response.status));
                    await cache.put(url,response);
                }catch(error){
                    if(prior)await cache.put(url,prior);
                    else if(url==="./"||url==="./index.html"||url==="./zootopia.html")throw error;
                }
            }
        }
        await Promise.all(Array.from({length:5},fill));
    })());
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key.startsWith("solar-system-v") && key !== CACHE_NAME && key !== TEXTURE_CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET" || event.request.destination === "video" ||
        event.request.headers.has("range")) return;
    const requestUrl = new URL(event.request.url);
    // A manual retry must bypass the first response, including a broken cached image.
    if (requestUrl.origin === self.location.origin && requestUrl.searchParams.has("earthRetry")) {
        requestUrl.searchParams.delete("earthRetry");
        const bucket = requestUrl.pathname.endsWith("/earth-preview.jpg") ? CACHE_NAME : TEXTURE_CACHE;
        event.respondWith(fetch(event.request, { cache: "reload" }).then(response => {
            if (response.ok && response.headers.get("content-type")?.startsWith("image/")) {
                const copy = response.clone();
                caches.open(bucket).then(cache => cache.put(requestUrl.href, copy)).catch(() => {});
            }
            return response;
        }));
        return;
    }
    // Versioned character models are fetched only when needed. A recovery
    // download replaces the canonical entry, never a cache-busting retry key.
    if (requestUrl.origin === self.location.origin && requestUrl.pathname.endsWith(".glb")) {
        const retry = requestUrl.searchParams.has("characterRetry");
        requestUrl.searchParams.delete("characterRetry");
        event.respondWith((async () => {
            // A road or UI release does not invalidate the versioned character files.
            const cache = await caches.open(CHARACTER_CACHE);
            if (!retry) {
                const hit = await cache.match(requestUrl.href);
                if (hit) return hit;
            }
            const response = await fetch(event.request, retry ? { cache: "reload" } : {});
            if (response.status === 200 && !response.headers.get("content-type")?.includes("text/html")) {
                cache.put(requestUrl.href, response.clone()).catch(() => {});
            }
            return response;
        })());
        return;
    }
    // Only content-versioned park modules use cache-first. The page itself
    // remains network-first so it always advertises the current graph.
    if(requestUrl.origin===self.location.origin &&
        /^\/js\/zootopia(?:-[a-z]+)?\.js$/.test(requestUrl.pathname) &&
        /^\?v=\d+$/.test(requestUrl.search)){
        event.respondWith((async()=>{
            const cache=await caches.open(CACHE_NAME);
            const hit=await cache.match(event.request);
            if(hit)return hit;
            const response=await fetch(event.request);
            if(response.ok&&response.headers.get("content-type")?.includes("javascript"))
                cache.put(event.request,response.clone()).catch(()=>{});
            return response;
        })());
        return;
    }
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
        fetch(event.request, event.request.mode === "navigate" ? { cache: "no-cache" } : {})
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
