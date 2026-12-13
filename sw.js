/* 回憶錄 App 的 service worker：讓網站可以安裝成 App，也能離線打開。
   同網站的檔案一律「先上網拿最新的」，拿不到（沒網路）才用上次存下來的版本，
   所以後台發佈的新內容會直接出現。存下來的回憶都還是加密的。
   GitHub API、字型等其他網站的請求不經過這裡。 */
const CACHE = 'memories-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok && res.status === 200) await cache.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(req, {ignoreSearch: true})
        || (req.mode === 'navigate' ? (await cache.match('./index.html')) || (await cache.match('./')) : undefined);
      if (hit) return hit;
      throw err;
    }
  })());
});
