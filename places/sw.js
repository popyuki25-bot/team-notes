const V = 'pl2-v34';
const SHELL = ['./', 'index.html', 'app.js', 'search.js', 'app.css', 'manifest.webmanifest', 'favicon.png', 'icon-192.png', 'icon-512.png', 'splash-mark.png', 'fonts.css', 'exceljs.min.js', 'jspdf.umd.min.js', 'app/index.json', 'app/osm-layer.json', 'app/factories/index.json'];
const scope = new URL(self.registration.scope);
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(path => new Request(new URL(path, scope), { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
    const c = await caches.open(V);
    for (const k of (await caches.keys()).filter(k => /^pl2-v\d+$/.test(k) && k !== V)) {
        const old = await caches.open(k);
        for (const req of await old.keys()) {
            const u = new URL(req.url);
            if (u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname + 'app/') || u.pathname.endsWith('/index.json') || await c.match(req, { ignoreSearch: true })) continue;
            const saved = await old.match(req);
            if (saved) await c.put(req, saved).catch(() => {});
        }
        await caches.delete(k);
    }
    await self.clients.claim();
})()); });
self.addEventListener('fetch', e => {
    const u = new URL(e.request.url);
    if (e.request.method !== 'GET' || u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname)) return;
    e.respondWith((async () => {
        const c = await caches.open(V);
        try {
            const r = await fetch(e.request);
            if (r && r.ok) await c.put(e.request, r.clone()).catch(() => {});
            return r;
        } catch (err) {
            const hit = await c.match(e.request, { ignoreSearch: true });
            if (hit) return hit;
            throw err;
        }
    })());
});
