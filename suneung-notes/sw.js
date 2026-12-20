const CACHE = 'suneung-notes-v10';
const CORE = ['./', './index.html', './s.html', './js/student.js', './js/firebase-config.js', './vendor/qrcode/qrcode.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // 화면은 인터넷이 되면 항상 새 버전, 안 되면 저장해 둔 버전
  if (req.mode === 'navigate') {
    const key = url.pathname.endsWith('/s.html') ? './s.html' : './index.html';
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(key, cp)); return r; })
      .catch(() => caches.match(key).then(r => r || caches.match('./'))));
    return;
  }
  // 그 밖의 파일(라이브러리, 그림)은 저장해 둔 것을 먼저 쓰고 뒤에서 새로 받음
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
