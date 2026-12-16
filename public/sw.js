const CACHE = 'igbins-v36';
const SHELL = ['/', '/mission-play.js', '/royal-drum.html', '/drum-run.html', '/word-catch.html', '/rhythm.html', '/img/rewards/drum-collectible.webp', '/img/brand/village.webp', '/content.json', '/library-offline.json', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/favicon-32.png', '/img/brand/logo.webp', '/img/brand/loading.webp', '/img/characters/explorer.webp', '/img/characters/inventor.webp', '/img/characters/wise-guide.webp', '/img/characters/trickster.webp', '/img/rewards/badge-explorer.webp', '/img/rewards/badge-language.webp', '/img/games/missing-royal-drum-cover.webp', '/img/games/edo-market-cover.webp', '/img/market/stall.webp', '/img/market/basket.webp', '/img/market/bananas.webp', '/img/market/oranges.webp', '/img/market/mangoes.webp', '/img/market/plantains.webp', '/img/market/tomatoes.webp', '/img/market/yams.webp', '/img/market/onions.webp', '/img/market/peppers.webp'];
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
  const all = await (await caches.match('/library-offline.json')).json(), t = (u.searchParams.get('q') || '').toLowerCase(), l = (u.searchParams.get('l') || '').toLowerCase(), page = +u.searchParams.get('page') || 0, P = u.searchParams.get('p');
  const hit = all.filter(x => (!l || x.edo.toLowerCase().startsWith(l)) && (!P || new RegExp('^' + (P === 'v' ? 'vb?' : P) + '\\.', 'i').test(x.en)) && (!t || x.edo.toLowerCase().includes(t) || x.en.toLowerCase().includes(t)));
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
