// Ascend offline worker: the page comes from the network when online, everything else from the cache.
const V = 'ascend-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith('http')) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(V).then(ca => ca.put('index.html', c)); }
      return res;
    }).catch(() => caches.match('index.html')));
    return;
  }
  // Same-site files (engine, icons) are cache-first. Other sites (fonts) are served from cache and refreshed in the background.
  e.respondWith(caches.match(r).then(hit => {
    const same = r.url.startsWith(self.location.origin);
    if (hit && same) return hit;
    const net = fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(V).then(ca => ca.put(r, c)); }
      return res;
    });
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }));
});
