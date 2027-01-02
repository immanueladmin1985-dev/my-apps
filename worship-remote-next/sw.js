const CACHE = 'worship-remote-v34';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './css/look.css?v=34', './js/config.js?v=34', './js/icons.js?v=34', './js/shorts.js?v=34', './js/watch.js?v=34', './js/songs.js?v=34', './js/selah.js?v=34', './js/app.js?v=34', './img/icons.webp', './img/key.webp', './img/key-on.webp', './img/key-red.webp', './img/key-green.webp', './img/key-amber.webp', './img/key-down.webp', './img/glass.webp', './vendor/firebase-app-compat.js', './vendor/firebase-auth-compat.js', './vendor/firebase-database-compat.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 앱 화면은 인터넷이 되면 항상 새 버전을, 안 되면 저장해 둔 버전을 씀 (Firebase 통신은 건드리지 않음)
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  if (url.origin === location.origin) {
    // 고친 화면이 바로 보이게: 인터넷이 되면 새 파일, 안 되면 저장해 둔 파일
    e.respondWith(fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; }).catch(() => caches.match(req)));
  }
});

/* 문제 알림: PC가 보낸 알림을 보여 줌. 내용 없이 오면 교회 밖 점검(pc-kit/away.gs)이 보낸 "컴퓨터 꺼짐" 알림임 */
const PC_OFF = { k: 'pc', t: '교회 컴퓨터가 꺼져 있는 것 같습니다', b: '점검할 시간인데 예배 준비 도우미가 응답하지 않습니다.', tag: 'wr-pc' };
self.addEventListener('push', e => {
  let m = PC_OFF; try{ if (e.data) m = Object.assign({}, e.data.json()); }catch(x){}
  const calm = m.k === 'ok';
  e.waitUntil(self.registration.showNotification(String(m.t || '예배 리모컨'), { body: String(m.b || ''), icon: './icon-192.png', tag: String(m.tag || 'wr'), renotify: true, lang: 'ko', timestamp: Date.now(), silent: calm, requireInteraction: !calm && m.k !== 'test', ...(calm ? {} : { vibrate: [300, 120, 300] }) }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => { const c = L.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow(self.registration.scope); }));
});
