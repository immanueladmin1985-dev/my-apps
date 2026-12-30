const CACHE = 'mimic-v27';
/* 큰 파일(움직임 읽기, 3D 도구, 캐릭터)은 따로 저장합니다. 그 파일을 바꾸면 이 번호와 js/app.mjs 의 BIG 번호를 함께 올립니다. */
const BIG = 'mimic-big-1';
const CORE = ['./', './index.html', './css/app.css', '../ui/base.css',
  './js/icons.js', './js/util.js', './js/store.js', './js/app.mjs', './js/read.mjs', './js/solve.mjs', './js/back.mjs', './js/prompt.js', './js/stage.mjs', './js/dollview.mjs', './js/hand.mjs', './js/handmesh.mjs', './js/faces.mjs', './js/cutout.mjs', './js/doll.mjs', './js/make.mjs', './js/model.mjs', './js/film.mjs', './js/spot.mjs', './js/fix.mjs', './js/lift.mjs', './js/shape.mjs',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mimic-') && k !== CACHE && k !== BIG).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { if (r && r.ok && /\/mimic\/(index\.html)?$/.test(url.pathname)) { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); } return r; })
      .catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  /* 앱이 '받아 두기'로 직접 받아 저장하는 요청은 건드리지 않음 */
  if (url.search === '?get') return;
  /* 큰 파일은 저장해 둔 것을 먼저 씀 */
  if (/\/mimic\/(vendor|chars)\//.test(url.pathname)) {
    e.respondWith(caches.open(BIG).then(c => c.match(req.url).then(hit => hit || fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); c.put(req.url, cp).catch(() => {}); } return r; }))));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
    if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; }
    return caches.match(req, { ignoreSearch: true }).then(hit => hit || r);
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
