const CACHE = 'hymn-loop-v10';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './css/style.css', './js/analyze.js', './js/ppt.js', './js/loopfile.js', './js/app.js', './vendor/mediabunny.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const save = (req, r) => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; };
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 앱 화면은 인터넷이 되면 항상 새 버전을, 안 되면 저장해 둔 버전을 씀
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => save(new Request('./index.html'), r)).catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  if (url.origin !== location.origin) return;
  // 큰 라이브러리·아이콘은 저장해 둔 것을 먼저
  if (/\/vendor\/|\.png$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => save(req, r))));
    return;
  }
  // 코드(js·css)는 화면과 버전이 어긋나지 않게 인터넷이 되면 항상 새것을 (예전에는 새 화면 + 옛 코드가 섞여 새 단추가 안 눌렸음)
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => save(req, r)).catch(() => caches.match(req)));
});
