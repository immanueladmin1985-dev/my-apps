// 네온덱: 한 번 열어 두면 인터넷 없이도 할 수 있게 파일을 저장합니다.
// 코드만 고치면 CODE 만 올리고, 그림을 더하거나 바꾸면 IMG 도 올립니다.
const CODE = 'neondeck-code-2', IMG = 'neondeck-img-1';
const FILES = ['./', './index.html', './css/style.css?v=2', './js/shell.js?v=2', './js/data.js?v=2', './js/engine.js?v=2', './js/ui-base.js?v=2', './js/ui.js?v=2', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const IMGS = ['img/boss/chair.webp', 'img/boss/ice.webp', 'img/boss/landlord.webp', 'img/boss/pawn.webp', 'img/boss/twins.webp', 'img/boss/umbrella.webp', 'img/reg/boxer.webp', 'img/reg/cat.webp', 'img/reg/cookie.webp', 'img/reg/dumpling.webp', 'img/reg/fruit.webp', 'img/reg/neon.webp', 'img/reg/rider.webp', 'img/reg/skewer.webp', 'img/reg/tailor.webp', 'img/reg/taxi.webp', 'img/reg/violin.webp', 'img/reg/watch.webp', 'img/title.webp'];
self.addEventListener('install', e => {
  e.waitUntil(Promise.all([
    caches.open(CODE).then(c => c.addAll(FILES)),
    caches.open(IMG).then(c => Promise.all(IMGS.map(u => caches.match(u).then(r => r ? c.put(u, r) : c.add(u)).catch(() => {}))))
  ]).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 같은 주소에 있는 다른 앱의 저장본은 지우지 않습니다.
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('neondeck-') && k !== CODE && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const keep = (name, r) => { if (r.ok) { const cp = r.clone(); caches.open(name).then(c => c.put(req, cp)); } return r; };
  if (url.origin === location.origin && !url.pathname.includes('/img/')) {
    e.respondWith(fetch(req).then(r => keep(CODE, r)).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
  } else if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(url.host)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(x => keep(url.origin === location.origin ? IMG : CODE, x))));
  }
});
