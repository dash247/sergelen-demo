const CACHE = "sergelen-demo-9.1.1"; 
const urls = ["./", "./index.html", "./style.css", "./script.js", "./demo.js", "./upgrade.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const absoluteUrls = new Set(urls.map(url => new URL(url, self.location.href).href));
self.addEventListener("install", event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(urls)));
    self.skipWaiting();
});
self.addEventListener("activate", event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("sergelen-demo-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;
    if (!absoluteUrls.has(event.request.url) && event.request.mode !== "navigate") return;
    if (event.request.mode === "navigate") {
        event.respondWith(fetch(event.request).catch(() => caches.match("./index.html")));
        return;
    }
    event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
});
