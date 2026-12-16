const CACHE = 'igbins-v34';
const SHELL = ['/', '/mission-play.js', '/royal-drum.html', '/drum-run.html', '/word-catch.html', '/rhythm.html', '/img/rewards/drum-collectible.webp', '/img/brand/village.webp', '/content.json', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/favicon-32.png', '/img/brand/logo.webp', '/img/brand/loading.webp', '/img/characters/explorer.webp', '/img/characters/inventor.webp', '/img/characters/wise-guide.webp', '/img/characters/trickster.webp', '/img/rewards/badge-explorer.webp', '/img/rewards/badge-language.webp', '/img/games/missing-royal-drum-cover.webp', '/img/games/edo-market-cover.webp', '/img/market/stall.webp', '/img/market/basket.webp', '/img/market/bananas.webp', '/img/market/oranges.webp', '/img/market/mangoes.webp', '/img/market/plantains.webp', '/img/market/tomatoes.webp', '/img/market/yams.webp', '/img/market/onions.webp', '/img/market/peppers.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(api|admin)/.test(u.pathname)) return; // never cache the reviewer area
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then(m => m || caches.match('/')))
  );
});
