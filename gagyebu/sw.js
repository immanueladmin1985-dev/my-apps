const CACHE = 'gagyebu-v5';
const CORE = ['./', './index.html', './css/app.css', '../ui/base.css', './js/icons.js', './js/calc.js', './js/plan.js', './js/plan-ui.js', './js/util.js', './js/store.js', './js/app.js',
  './js/firebase-config.js', './vendor/firebase/firebase.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gagyebu-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* 앱 파일만 저장합니다. 가계부 자료는 여기에 저장하지 않습니다. 인터넷이 되면 새 것, 안 되면 저장해 둔 것 */
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (/(setup|backup)\.html$|\/backup\//.test(new URL(req.url).pathname)) return;
  const nav = req.mode === 'navigate';
  e.respondWith(fetch(req, nav ? undefined : { cache: 'no-cache' }).then(r => {
    if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(nav ? './index.html' : req, cp)); }
    return r;
  }).catch(() => caches.match(nav ? './index.html' : req, { ignoreSearch: true })));
});
