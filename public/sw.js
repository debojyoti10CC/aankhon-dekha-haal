/** Lets the app open from the home screen. Our own files always come from the network first, so nobody is stuck on an old version.
 *  The body tracker and the fonts are big and never change, so they are kept after the first visit. */
const OWN = 'haal-own-1', KEEP = 'haal-keep-1', BIG = ['cdn.jsdelivr.net', 'storage.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('haal-') && k !== OWN && k !== KEEP).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const put = (e, name, r) => { if (r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(name).then((c) => c.put(e.request, copy)).catch(() => { /* storage is full */ })); } return r; };
self.addEventListener('fetch', (e) => {
  const { request: q } = e, url = new URL(q.url);
  if (q.method !== 'GET' || q.headers.has('range') || url.pathname.includes('/api/') || url.pathname.endsWith('.mp4')) return;
  if (BIG.includes(url.hostname)) e.respondWith(caches.match(q).then((hit) => hit || fetch(q).then((r) => put(e, KEEP, r))));
  else if (url.origin === location.origin) e.respondWith(fetch(q).then((r) => put(e, OWN, r)).catch(async () => (await caches.match(q, { ignoreSearch: q.mode === 'navigate' })) || Response.error()));
});
