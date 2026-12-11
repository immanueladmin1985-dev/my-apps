const CACHE = 'church-prayer-v13';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './icon-apple-180.png', './img/paper.jpg', './img/paper-dark.jpg', './img/pray.jpg', './img/roll.jpg', './img/i-pen.png', './img/i-cal.png', './img/i-chart.png', './img/i-book.png', './img/i-candle.png', './img/i-roll.png', './img/i-cross.png', './img/i-pray.png', './img/i-wait.png', './css/app.css', './js/config.js', './js/app.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;   // 구글 시트(서버) 요청은 저장하지 않음
  if (url.pathname.endsWith('.gs')) { e.respondWith(fetch(req.url, { cache: 'no-store' })); return; }
  // 인터넷이 되면 항상 새 버전, 안 되면 저장해 둔 버전
  e.respondWith(fetch(req).then(r => {
    if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? './index.html' : req, cp)); }
    return r;
  }).catch(() => caches.match(req.mode === 'navigate' ? './index.html' : req).then(r => r || caches.match('./'))));
});
