const V = 'pl2-v7';
const SHELL = ['./', 'index.html', 'app.js', 'app.css', 'manifest.webmanifest', 'favicon.png', 'icon-192.png', 'icon-512.png', 'splash-mark.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
    const u = new URL(e.request.url);
    if (e.request.method !== 'GET' || u.origin !== location.origin) return;
    e.respondWith((async () => {
        const c = await caches.open(V);
        try {
            const r = await fetch(e.request);
            if (r && r.ok) c.put(e.request, r.clone());
            return r;
        } catch (err) {
            const hit = await c.match(e.request, { ignoreSearch: true });
            if (hit) return hit;
            throw err;
        }
    })());
});
