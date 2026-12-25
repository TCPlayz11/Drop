// Offline copy. Network first, so updates show up next time you open the app.
// Only touches caches starting with "drop-" because other apps share this website.
const CACHE = 'drop-v4';
const ASSETS = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/game.js', 'js/themes.js', 'js/store.js', 'js/fx.js', 'js/account.js', 'js/config.js', 'js/changelog.js', 'js/powers.js',
  'manifest.webmanifest', 'fonts/lilita.woff2', 'fonts/nunito-800.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('drop-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    try { const res = await fetch(e.request, { cache: 'no-cache' }); if (res.ok) c.put(e.request, res.clone()); return res; }
    catch { return (await c.match(e.request, { ignoreSearch: true })) || (await c.match('index.html')); }
  }));
});
