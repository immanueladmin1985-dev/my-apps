const CACHE = 'sueo-step-v471';
const MP = 'sueo-step-hands-1';
const AV = 'sueo-step-avatar-4'; /* 아바타 인물(glb)이나 three 파일을 바꾸면 번호를 올립니다 */
/* 손 인식 파일(vendor/mediapipe)은 크기가 커서 처음 카메라 연습을 열 때 내려받아 저장합니다. */
const CORE = ['./', './index.html', './css/app.css', '../ui/base.css',
  './js/icons.js', './js/items.js', './js/course.js', './js/center-videos.js', './js/samples-default.js', './js/util.js', './js/shot.js', './js/report.js', './firebase-rules.json', './js/store.js',
  './js/avatar-words.js', './js/video.js', './js/master.js', './js/hands.js', './js/words-default.js', './js/words-crowd.js', './js/crowd.js', './js/shape-desc.js', './js/grade.js', './js/lesson.js', './js/handin.js', './js/more.js', './js/play-logic.js', './js/play.js', './js/play-hand.js', './js/play-block.js', './js/play-near.js', './js/play-shop.js', './js/app.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './img/a-bird.png', './img/a-cat.png', './img/a-dog.png', './img/a-duck.png', './img/a-pig.png', './img/a-rabbit.png', './img/a-rooster.png', './img/a-squirrel.png', './img/f-banana.png', './img/f-bibimbap.png', './img/f-candy.png', './img/f-egg.png', './img/f-grape.png', './img/f-greentea.png', './img/f-kimchi.png', './img/f-mandu.png', './img/f-naengmyeon.png', './img/f-noodle.png', './img/f-peach.png', './img/f-strawberry.png', './img/f-tomato.png', './img/f-water.png', './img/f-watermelon.png', './img/g-shop.png', './img/h-dance.png', './img/h-drum.png', './img/h-guitar.png', './img/h-piano.png', './img/h-pingpong.png', './img/h-soccer.png', './img/h-swim.png', './img/h-violin.png', './img/sh-bunsik.png', './img/sh-cafe.png', './img/sh-fruit.png', './img/g-ask.png', './img/g-month.png', './img/g-season.png', './img/g-sick.png', './img/g-sent3.png', './img/g-daily.png', './img/g-faith.png', './img/g-family.png', './img/g-food.png', './img/g-greet.png', './img/g-life.png', './img/g-mind.png', './img/g-move.png', './img/g-neighbor.png', './img/g-people.png', './img/g-place.png', './img/g-sent.png', './img/g-sent2.png', './img/g-shape.png', './img/g-talk.png', './img/g-things.png', './img/g-time.png', './img/g-value.png', './img/g-weather.png', './img/g-week.png', './img/g-rel.png', './img/g-think.png', './img/g-comm.png', './img/g-cook.png', './img/g-home.png', './img/g-wear.png', './img/g-health.png', './img/g-hour.png', './img/g-size.png', './img/g-nature.png', './img/g-land.png', './img/g-road.png', './img/g-school.png', './img/g-job.png', './img/g-money.png', './img/g-leisure.png', './img/g-world.png', './img/g-law.png', './img/g-belief.png', './img/g-chat.png', './img/g-tactile.png', './img/t-camera.png', './img/t-learn.png', './img/t-play.png', './img/t-review.png', './img/t-words.png', './img/p-cook.png', './img/p-painter.png', './img/p-reporter.png', './img/p-nurse.png', './img/p-photo.png', './img/p-hair.png', './img/p-singer.png', './img/p-farmer.png', './img/p-teacher.png', './img/p-student.png', './img/p-doctor.png', './img/p-cop.png', './img/p-friend.png', './img/p-guest.png', './img/p-neighbor.png', './img/p-patient.png', './img/l-home.png', './img/l-school.png', './img/l-church.png', './img/l-bank.png', './img/o-money.png', './img/o-phone.png', './img/o-book.png', './img/o-mobile.png', './img/o-computer.png', './img/o-photo.png', './img/o-medicine.png', './img/o-bag.png', './img/l-kitchen.png', './img/l-library.png', './img/l-salon.png', './img/l-theater.png', './img/l-parking.png', './img/l-bakery.png', './img/l-bookstore.png', './img/l-hotel.png', './img/o-ring.png', './img/o-watch.png', './img/o-cake.png', './img/o-painting.png', './img/o-umbrella.png', './img/o-camera.png', './img/o-letter.png', './img/o-flower.png', './img/s-terminal.png', './img/s-hotel.png', './img/s-market.png', './img/s-pharmacy.png', './img/s-police.png', './img/s-train.png', './img/g-block.png', './img/g-twins.png', './img/c-sea.png', './img/c-mtn.png', './img/c-big.png', './img/c-farm.png', './img/c-lake.png', './img/c-gj.png', './img/s-restaurant.png', './img/s-hospital.png', './img/s-beach.png', './img/s-hike.png', './img/s-gallery.png', './img/s-farm.png', './img/s-fishing.png', './img/s-heritage.png', './img/g-mystery.png', './img/g-travel.png', './img/f-bread.png', './img/f-apple.png', './img/f-milk.png', './img/f-tteok.png', './img/f-chips.png', './img/f-coffee.png', './img/f-ramen.png', './img/f-icecream.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sueo-step-') && k !== CACHE && k !== MP && k !== AV).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { if (r && r.ok && /\/sueo-step\/(index\.html)?$/.test(url.pathname)) { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); } return r; })
      .catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  /* 아바타 인물과 3D 도구도 크기가 커서, 처음 볼 때 받아 두고 다음부터 저장해 둔 것을 씀 */
  if (url.pathname.includes('/vendor/three/') || /\/avatar\/(\w+\.glb|cast\/[\w-]+\.bin)$/.test(url.pathname)) {
    e.respondWith(caches.open(AV).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  /* 큰 손 인식 파일은 저장해 둔 것을 먼저 씀 */
  if (url.pathname.includes('/vendor/mediapipe/')) {
    e.respondWith(caches.open(MP).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
    if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; }
    return caches.match(req, { ignoreSearch: true }).then(hit => hit || r);
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
