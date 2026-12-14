const CACHE = 'barocut-v3';
const CORE = ['./', './index.html', './css/app.css', '../ui/base.css',
  './js/icons.js', './js/util.js', './js/store.js', './js/render.js', './js/player.js', './js/timeline.js', './js/panels.js', './js/app.js',
  './js/media.mjs', './js/asr.mjs', './js/asr-worker.mjs', './js/export.mjs',
  './vendor/mediabunny/mediabunny.min.mjs',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('barocut-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // 화면은 인터넷이 되면 항상 새 버전, 안 되면 저장해 둔 버전
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  // 그 밖의 파일은 저장해 둔 것을 먼저 쓰고 뒤에서 새로 받음
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
