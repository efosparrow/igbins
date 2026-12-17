importScripts('/dictionary.js');
const CACHE = 'igbins-v58';
const SHELL = ['/', '/voice.js', '/mission-play.js', '/dictionary.js', '/royal-drum.html', '/drum-run.html', '/3d/three.min.js', '/3d/GLTFLoader.js', '/3d/run3d.js', '/3d/runner.glb', '/3d/village.glb', '/word-catch.html', '/rhythm.html', '/img/rewards/drum-collectible.webp', '/img/brand/village.webp', '/content.json', '/library-offline.json', '/proverbs.json', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/favicon-32.png', '/img/brand/logo.webp', '/img/brand/loading.webp', '/img/characters/explorer.webp', '/img/characters/inventor.webp', '/img/characters/wise-guide.webp', '/img/characters/trickster.webp', '/img/rewards/badge-explorer.webp', '/img/rewards/badge-language.webp', '/img/games/missing-royal-drum-cover.webp', '/img/games/edo-market-cover.webp', '/img/market/stall.webp', '/img/market/basket.webp', '/img/market/bananas.webp', '/img/market/oranges.webp', '/img/market/mangoes.webp', '/img/market/plantains.webp', '/img/market/tomatoes.webp', '/img/market/yams.webp', '/img/market/onions.webp', '/img/market/peppers.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
async function saveMedia() { // pictures and recordings for offline use; skips what is already saved
  const r = await caches.match('/library-offline.json'); if (!r) return;
  const c = await caches.open(CACHE);
  for (const x of await r.json()) for (const f of [x.img, x.audio]) if (f && !(await c.match(f))) await c.add(f).catch(() => {});
}
self.addEventListener('message', e => { if (e.data === 'media') e.waitUntil(saveMedia()); });
async function offlineSearch(u) {
  const all = await (await caches.match('/library-offline.json')).json(), g = k => (u.searchParams.get(k) || ''), page = +g('page') || 0;
  const hit = DICTIONARY.search(all, { q: g('q'), d: g('d') || 'both', l: g('l').toLowerCase(), p: g('p') });
  return new Response(JSON.stringify({ total: all.length, found: hit.length, page, size: 40, items: hit.slice(page * 40, page * 40 + 40) }), { headers: { 'content-type': 'application/json' } });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin === location.origin && u.pathname === '/api/library') return e.respondWith(fetch(e.request).catch(() => offlineSearch(u)));
  if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(api|admin)/.test(u.pathname)) return; // never cache the reviewer area
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then(m => m || caches.match('/')))
  );
});
