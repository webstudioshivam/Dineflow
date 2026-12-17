// CaffCrew service worker v2: pages/assets network-first (live data stays fresh), shell cached for offline.
const CACHE = 'caffcrew-v12';
const SHELL = ['./', 'index.html', 'login.html', 'offline.html', 'manifest.json', 'favicon.ico',
  'css/auth.css', 'css/entry.css', 'css/brand.css', 'css/admin-ui.css', 'css/motion.css', 'css/cinematic.css', 'js/motion.js', 'js/cinematic.js', 'js/three-scene.js', 'css/coffee.css', 'css/fonts.css', 'css/landing-white.css', 'js/coffee.js', 'css/coffee-order.css', 'js/coffee-order.js', 'js/upload.js', 'js/config.js', 'js/admin.js', 'js/splash.js', 'js/coin.js', 'js/pwa.js', 'css/loyalty.css', 'js/loyalty.js', 'js/i18n-loyalty.js',
  'assets/coffee/bean-b_top.webp', 'assets/coffee/bean-b_left.webp', 'assets/coffee/bean-b_bot.webp', 'assets/coffee/bean-c_b.webp', 'assets/coffee/bean-b_br.webp',
  'icons/logo-96.png', 'icons/logo-256.png', 'icons/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('offline.html') : Response.error())))
  );
});
