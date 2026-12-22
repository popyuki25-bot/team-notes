/* Aman Outdoor Lite — service worker */
var C = 'pll-v10';
var CORE = ['./', './index.html', './app.css', './app.js?v=lite10', './data.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
var FRESH = ['app.js', 'app.css', 'data.js', 'index.html', ''];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(C).then(function (cache) {
    return Promise.all(CORE.map(function (u) {
      return cache.add(new Request(u, { cache: 'reload' })).catch(function () { });
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('pll-v') === 0 && k !== C; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone();
      caches.open(C).then(function (c) { c.put('./index.html', copy); });
      return r;
    }).catch(function () { return caches.match('./index.html').then(function (r) { return r || caches.match('./'); }); }));
    return;
  }
  var last = url.pathname.split('/').pop();
  var networkFirst = url.origin === self.location.origin && FRESH.indexOf(last) >= 0;
  if (networkFirst) {
    e.respondWith(fetch(req).then(function (r) {
      if (r && r.ok) { var copy = r.clone(); caches.open(C).then(function (c) { c.put(req, copy); }); }
      return r;
    }).catch(function () { return caches.match(req); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (r) {
      if (r && (r.ok || r.type === 'opaque')) {
        var copy = r.clone();
        caches.open(C).then(function (c) { c.put(req, copy); });
      }
      return r;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
