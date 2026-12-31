(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = document.body, R = window.Relay;
  var KST = 9 * 3600e3, MAX = 1000, PER = 30;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 시각: 컴퓨터 시계가 틀려도 맞게 세도록 사이트 서버 시각과 견줍니다 ---------- */
  var off = 0;
  function now() { return Date.now() + off; }
  async function syncClock() {
    var lo = -Infinity, hi = Infinity;
    for (var i = 0; i < 9; i++) {
      try {
        var a = Date.now(), r = await fetch('relay.js?clock=' + a, { method: 'HEAD', cache: 'no-store' }), b = Date.now(), s = Date.parse(r.headers.get('date'));
        if (s && b - a < 3000) { lo = Math.max(lo, s - b); hi = Math.min(hi, s + 1000 - a); }
      } catch (e) {}
      await new Promise(function (ok) { setTimeout(ok, 230); });
    }
    if (isFinite(lo) && hi >= lo && (lo > 250 || hi < -250)) R.off = off = Math.round((lo + hi) / 2);
  }

  /* ---------- 언제까지 세는지: 1월에는 막 온 새해, 그 밖에는 다음 새해 ---------- */
  function realTarget() {
    var k = new Date(now() + KST), y = k.getUTCFullYear() + (k.getUTCMonth() === 0 ? 0 : 1);
    return { year: y, at: Date.UTC(y, 0, 1) - KST };
  }

  /* ---------- 방(열쇠, 받은 기도제목). 진짜 방은 이 브라우저에 저장, 연습 방은 저장하지 않음 ---------- */
  function load(name) { try { return JSON.parse(localStorage.getItem(name)) || null; } catch (e) { return null; } }
  var M = null, net = null, crypt = null;
  function save() {
    if (!M || M.practice) return;
    var old = load(M.store);
    if (old && old.key === M.key) {
      (old.gone || []).forEach(function (i) { if (!M.gone.has(i) && !M.undone.has(i)) { M.gone.add(i); M.wishes = M.wishes.filter(function (w) { return w.i !== i; }); } });
      (old.wishes || []).forEach(function (w) { if (!M.gone.has(w.i) && !M.wishes.some(function (x) { return x.i === w.i; })) M.wishes.push(w); });
    }
    try { localStorage.setItem(M.store, JSON.stringify({ key: M.key, wishes: M.wishes, gone: Array.from(M.gone) })); } catch (e) {}
  }
  function setMode(practice, secs) {
    if (net) net.close(); net = crypt = null; acks = {};
    var t = realTarget(), store = 'newyear:' + t.year, s = practice ? null : load(store);
    M = {
      practice: !!practice, year: t.year, at: practice ? now() + secs * 1000 : t.at, store: store,
      key: s && R.validKey(s.key) ? s.key : R.newKey(), wishes: s && Array.isArray(s.wishes) ? s.wishes : [],
      gone: new Set(s && s.gone || []), undone: new Set(), who: {}, realAt: t.at
    };
    save(); clearWishes(); stars = []; M.wishes.forEach(function () { addStar(false); }); fire = []; phase = ''; shown = '';
    $('until').textContent = practice ? '연습으로 세는 중입니다' : t.year + '년 새해까지';
    document.querySelectorAll('.yy').forEach(function (e) { e.textContent = t.year; });
    $('bTry').textContent = practice ? '연습 끝내기' : '연습하기';
    drawQR(); showCount(); tick(); connect();
  }
  function link() { var u = new URL('wish.html', location.href); u.search = ''; u.hash = M.key; return u.href; }
  function drawQR() {
    var q = qrcode(0, 'M'); q.addData(link()); q.make();
    var n = q.getModuleCount(), d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="기도제목을 보내는 QR코드"><path fill="#0a1122" d="' + d + '"/></svg>';
    $('qr').innerHTML = $('qr2').innerHTML = svg;
  }

  /* ---------- 기도제목 받기 ---------- */
  var bucket = 90;
  setInterval(function () { bucket = Math.min(90, bucket + 25); }, 500);
  async function connect() {
    var me = M; netNote();
    crypt = await R.room(me.key); if (M !== me) return;
    var cr = crypt;
    net = R.Net(cr.topic + '/w', function (t, u8, way) { if (--bucket >= 0) got(me, cr, u8, way); }, netNote);
  }
  async function got(me, cr, u8, way) {
    var m; try { m = await cr.open('w', u8); } catch (e) { return; }
    if (M !== me || !m || !/^[a-z0-9]{8,24}$/.test(m.i) || !/^[a-z0-9]{8,24}$/.test(m.c)) return;
    var t = Date.now(), res = 'ok';
    if (!m.p) {
      var known = me.gone.has(m.i) || me.wishes.some(function (w) { return w.i === m.i; });
      if (!known) {
        var text = R.clean(m.t, R.WISH), name = R.clean(m.n, R.NAME); if (!text) return;
        var who = me.who[m.c] || (me.who[m.c] = { n: 0, at: 0 });
        if (who.n >= PER || me.wishes.length >= MAX) res = 'full';
        else {
          if (t - who.at < 1200) return; /* 너무 빠르면 답하지 않음: 휴대폰이 잠시 뒤 다시 보냅니다 */
          who.n++; who.at = t;
          me.wishes.push({ i: m.i, t: text, n: name }); save(); addStar(true); showCount();
        }
      }
    }
    var q = acks[way] || (acks[way] = new Map()); if (q.size < 60) q.set(m.i, res);
  }
  /* 받았다는 답은 1초에 한 번 모아서 보냅니다(중계 서버마다 1분에 보낼 수 있는 수가 정해져 있음). */
  var acks = {};
  setInterval(async function () {
    var me = M, cr = crypt, n = net, all = acks; acks = {}; if (!cr || !n) return;
    for (var way in all) { var a = await cr.seal('a', { l: Array.from(all[way]), live: phase === 'after' || phase === 'burst' }); if (M === me) n.send(cr.topic + '/a', a, +way); }
  }, 1000);
  var netTimer;
  function netNote() {
    clearTimeout(netTimer);
    var up = net && net.up();
    if (up) $('net').hidden = true;
    else netTimer = setTimeout(function () { if (!(net && net.up())) { $('net').textContent = '기도제목 받기를 다시 연결하는 중입니다'; $('net').hidden = false; } }, 6000);
  }
  function showCount() {
    var n = M.wishes.length, g = $('gathered'); g.textContent = '';
    if (n) { g.append('모인 기도제목 '); var b = document.createElement('b'); b.className = 'num'; b.textContent = n + '개'; g.append(b); }
    $('none').hidden = n > 0;
  }

  /* ---------- 화면 바꾸기 ---------- */
  var phase = '', shown = '';
  function pad(n) { return ('0' + n).slice(-2); }
  function tick() {
    var left = M.at - now(), s = Math.ceil(left / 1000), p = s > 10 ? 'before' : s > 0 ? 'last' : left > -14000 ? 'burst' : 'after';
    if (p !== phase) {
      var was = phase; phase = p; B.dataset.phase = p;
      if (p === 'burst') { fireUntil = performance.now() + 32000; nextFire = 0; $('last').className = 'num'; $('last').textContent = ''; }
      if (p !== 'after') clearWishes();
      if (p === 'before' || p === 'last') { fireUntil = 0; }
      if (was === '' && p !== 'last') $('last').textContent = '';
    }
    if (p === 'before') {
      var d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, x = s % 60;
      var parts = s < 60 ? [String(s)] : s < 3600 ? [pad(m), pad(x)] : [pad(h), pad(m), pad(x)];
      var key = d + '|' + parts.join(':');
      if (key !== shown) {
        shown = key; var el = $('digits'); el.dataset.n = parts.length; el.textContent = '';
        parts.forEach(function (v, i) { if (i) { var c = document.createElement('i'); c.textContent = ':'; el.append(c); } el.append(v); });
        if (!M.practice) $('until').textContent = M.year + '년 새해까지' + (d ? ' ' + d + '일' : '');
      }
    } else if (p === 'last' && shown !== 'L' + s) {
      shown = 'L' + s; var l = $('last'); l.textContent = s; l.classList.remove('hit'); void l.offsetWidth; l.classList.add('hit');
    } else if (p === 'after') place();
    if (M.practice && (left < -240000 || M.realAt - now() < 90000 && M.realAt > now())) setMode(false);
    var near = M.realAt - now(); $('bTry').hidden = !M.practice && near > 0 && near < 180000;
  }

  /* ---------- 떠다니는 기도제목: 화면을 칸으로 나눠 빈칸에 하나씩 띄우고 돌아가며 바꿉니다 ---------- */
  var live = [], runs = {}, TINT = ['#fff7e8', '#fff7e8', '#ffe2b4', '#ffd3bb', '#d6e6ff'];
  function clearWishes() { live.forEach(function (w) { w.el.remove(); }); live = []; runs = {}; }
  function grid() { var w = innerWidth, h = $('wishes').clientHeight || innerHeight * .79, wide = w > h; return { w: w, h: h, c: wide ? (w < 760 ? 3 : 4) : 2, r: wide ? 3 : 5 }; }
  var lastPlace = 0, lastCell = -1;
  function place() {
    var t = performance.now(), G = grid(), cells = G.c * G.r, cap = Math.max(4, cells - 2);
    var idle = M.wishes.filter(function (w) { return !live.some(function (l) { return l.w === w; }); });
    var fresh = idle.filter(function (w) { return !runs[w.i]; }).length;
    live.slice().forEach(function (l) {
      var age = t - l.at;
      if (!l.out && age > (fresh ? 9000 : idle.length ? 15000 : 26000) + l.r * 5000 && !l.el.matches(':hover')) { l.out = t; l.el.classList.remove('on'); }
      if (l.out && t - l.out > 2500) { l.el.remove(); live.splice(live.indexOf(l), 1); }
    });
    if (live.length >= cap || !idle.length || t - lastPlace < (live.length < cap / 2 ? 380 : 650)) return;
    idle.sort(function (a, b) { return (runs[a.i] || 0) - (runs[b.i] || 0); });
    var w = idle[0]; if (runs[w.i] && live.some(function (l) { return l.w === w; })) return;
    var used = live.map(function (l) { return l.cell; }), free = [];
    for (var i = 0; i < cells; i++) if (used.indexOf(i) < 0 && i !== lastCell) free.push(i);
    if (!free.length) return;
    lastPlace = t; runs[w.i] = (runs[w.i] || 0) + 1;
    show(w, lastCell = free[Math.floor(Math.random() * free.length)], G);
  }
  function show(w, cell, G) {
    var cw = G.w / G.c, ch = G.h / G.r, n = Array.from(w.t).length, k = n <= 10 ? .125 : n <= 22 ? .098 : n <= 45 ? .078 : .064;
    var el = document.createElement('button'), s = document.createElement('span'); el.type = 'button'; el.className = 'wish'; el.title = '누르면 지웁니다';
    s.textContent = w.t; if (w.n) { var sm = document.createElement('small'); sm.textContent = w.n; s.append(sm); } el.append(s);
    el.style.width = 'max-content'; el.style.maxWidth = cw * .9 + 'px'; el.style.setProperty('--c', TINT[Math.floor(Math.random() * TINT.length)]);
    $('wishes').append(el);
    var f = Math.max(12, cw * k); el.style.fontSize = f + 'px';
    while (f > 11 && el.offsetHeight > ch * .92) { f *= .93; el.style.fontSize = f + 'px'; }
    var sx = Math.max(0, cw - el.offsetWidth), sy = Math.max(0, ch - el.offsetHeight), dx = Math.min(sx * .22, cw * .06), dy = Math.min(sy * .22, ch * .1);
    var j = function () { return Math.random() - .5; };
    el.style.left = (cell % G.c + .5) * cw + j() * sx * .5 + 'px'; el.style.top = (Math.floor(cell / G.c) + .5) * ch + j() * sy * .5 + 'px';
    el.style.setProperty('--x1', -dx + 'px'); el.style.setProperty('--x2', dx + 'px'); el.style.setProperty('--y1', dy + 'px'); el.style.setProperty('--y2', -dy + 'px'); el.style.setProperty('--d', 9 + Math.random() * 6 + 's');
    var l = { w: w, el: el, cell: cell, at: performance.now(), r: Math.random(), out: 0 }; live.push(l);
    el.onclick = function () { erase(l); };
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); }); });
  }
  function erase(l) {
    var me = M, w = l.w, at = me.wishes.indexOf(w); if (at < 0) return;
    me.wishes.splice(at, 1); me.gone.add(w.i); me.undone.delete(w.i); save(); showCount();
    l.el.classList.add('gone'); l.el.classList.remove('on'); l.out = performance.now() - 2000;
    toast('기도제목을 지웠습니다', '되돌리기', function () { me.gone.delete(w.i); me.undone.add(w.i); me.wishes.push(w); delete runs[w.i]; if (M === me) { save(); showCount(); } });
  }
  addEventListener('resize', function () { live.forEach(function (l) { l.el.remove(); }); live = []; size(); });
  addEventListener('storage', function (e) { if (M && !M.practice && e.key === M.store && e.newValue) { var n = M.wishes.length; try { var o = JSON.parse(e.newValue); if (o.key === M.key) { o.gone.forEach(function (i) { if (!M.undone.has(i)) M.gone.add(i); }); M.wishes = M.wishes.filter(function (w) { return !M.gone.has(w.i); }); o.wishes.forEach(function (w) { if (!M.gone.has(w.i) && !M.wishes.some(function (x) { return x.i === w.i; })) { M.wishes.push(w); addStar(true); } }); showCount(); } } catch (x) {} } });

  /* ---------- 밤하늘: 별, 기도제목 별, 불꽃. 모두 점과 빛만 씁니다 ---------- */
  var cv = $('sky'), g = cv.getContext('2d'), W = 0, H = 0, base = [], stars = [], fire = [], fireUntil = 0, nextFire = 0;
  function size() {
    var r = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0);
    base = []; var n = Math.min(260, W * H / 6500); for (var i = 0; i < n; i++) base.push({ x: Math.random() * W, y: Math.pow(Math.random(), 1.25) * H * .95, r: Math.random() * .9 + .35, a: Math.random() * .5 + .15, p: Math.random() * 6.3, s: Math.random() * .0011 + .0004 });
  }
  function addStar(isNew) { if (stars.length < 400) stars.push({ x: Math.random(), y: Math.random() * .82, p: Math.random() * 6.3, at: isNew ? performance.now() : -1e6 }); }
  function burst() {
    var x = W * (.12 + Math.random() * .76), y = H * (.12 + Math.random() * .4), n = 70 + Math.random() * 50, v = Math.min(W, H) * (.0052 + Math.random() * .0034), c = ['255,214,140', '255,244,222', '255,168,120', '170,205,255'][Math.floor(Math.random() * 4)];
    for (var i = 0; i < n; i++) { var a = i / n * 6.283 + Math.random() * .1, s = v * (.55 + Math.random() * .45); fire.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, d: .010 + Math.random() * .008, c: c }); }
  }
  var glow = 0, lastT = 0;
  function draw(t) {
    requestAnimationFrame(draw); if (t - lastT < 30) return; var dt = Math.min(3, (t - lastT) / 16.7); lastT = t;
    var left = M ? M.at - now() : 1e9, want = left <= 0 ? 1 : .12 + .5 * Math.max(0, 1 - left / 3600e3); glow += (want - glow) * .03;
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#0a1122'; g.fillRect(0, 0, W, H);
    var gr = g.createRadialGradient(W / 2, H * 1.25, 0, W / 2, H * 1.25, Math.max(W * .62, H * .8)); gr.addColorStop(0, 'rgba(255,170,92,' + .62 * glow + ')'); gr.addColorStop(.55, 'rgba(150,110,110,' + .3 * glow + ')'); gr.addColorStop(1, 'rgba(10,17,34,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#dfe8ff'; base.forEach(function (s) { g.globalAlpha = s.a * (.65 + .35 * Math.sin(t * s.s + s.p)); g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.3); g.fill(); });
    g.globalCompositeOperation = 'lighter'; var dim = phase === 'after' ? .45 : 1;
    stars.forEach(function (s) {
      var age = (t - s.at) / 1800, f = age < 1 ? 1 - age : 0, x = s.x * W, y = s.y * H, r = (2 + f * 9) * Math.max(1, W / 1400);
      g.globalAlpha = dim * (.75 + .25 * Math.sin(t * .0012 + s.p)); g.fillStyle = '#ffe3ac'; g.beginPath(); g.arc(x, y, r * .55, 0, 6.3); g.fill();
      var hr = r * (3 + f * 3), hg = g.createRadialGradient(x, y, 0, x, y, hr); hg.addColorStop(0, 'rgba(255,214,140,.6)'); hg.addColorStop(1, 'rgba(255,214,140,0)'); g.globalAlpha *= .5 + f * .5; g.fillStyle = hg; g.beginPath(); g.arc(x, y, hr, 0, 6.3); g.fill();
    });
    if (!reduce && t < fireUntil && t > nextFire && !document.hidden) { burst(); if (phase === 'burst') burst(); nextFire = t + (phase === 'burst' ? 420 : 1500) + Math.random() * 500; }
    g.lineCap = 'round'; g.lineWidth = Math.max(1.4, W / 800);
    fire = fire.filter(function (p) {
      var x = p.x, y = p.y, k = Math.pow(.972, dt); p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= k; p.vy = p.vy * k + .035 * dt; p.l -= p.d * dt; if (p.l <= 0) return false;
      g.globalAlpha = Math.min(1, p.l * 1.4) * (phase === 'after' ? .6 : 1); g.strokeStyle = 'rgb(' + p.c + ')'; g.beginPath(); g.moveTo(x - p.vx * 1.5, y - p.vy * 1.5); g.lineTo(p.x, p.y); g.stroke(); return true;
    });
    g.globalAlpha = 1;
  }

  /* ---------- 단추, 알림 ---------- */
  function toast(text, act, fn) {
    var d = document.createElement('div'); d.className = 'toast'; d.textContent = text; $('toasts').textContent = '';
    if (act) { var b = document.createElement('button'); b.textContent = act; b.onclick = function () { d.remove(); fn(); }; d.append(b); }
    $('toasts').append(d); setTimeout(function () { d.remove(); }, act ? 7000 : 3500);
  }
  function dialog(title, body, acts) {
    $('dlgT').textContent = title; $('dlgP').textContent = body; $('dlgA').textContent = '';
    acts.forEach(function (a) { var b = document.createElement('button'); b.className = 'btn' + (a[2] ? ' pri' : ''); b.textContent = a[0]; b.onclick = function () { $('dlg').hidden = true; if (a[1]) a[1](); }; $('dlgA').append(b); });
    $('dlg').hidden = false; $('dlgA').lastChild.focus();
  }
  var standalone = (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true), ask = null;
  $('bInstall').hidden = standalone;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', function () { $('bInstall').hidden = true; });
  function install() {
    if (ask) { ask.prompt(); ask = null; return; }
    var u = navigator.userAgent, how = /iPhone|iPad|iPod/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? '사파리의 공유 버튼을 누르고 "홈 화면에 추가"를 골라 주세요.' : /SamsungBrowser/.test(u) ? '아래쪽 메뉴(≡)에서 "현재 페이지 추가"를 누르고 "홈 화면"을 골라 주세요.' : /Android/.test(u) ? '크롬 오른쪽 위 메뉴(⋮)에서 "홈 화면에 추가"를 눌러 주세요.' : '주소창 오른쪽 끝의 설치 아이콘을 눌러 주세요. 크롬과 엣지에서 됩니다.';
    dialog('홈 화면에 설치', how, [['닫기', null, true]]);
  }
  $('bInstall').onclick = install;
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  $('bFull').onclick = function () {
    var d = document.documentElement;
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { var f = d.requestFullscreen || d.webkitRequestFullscreen; if (!f) return install(); var p = f.call(d); if (p && p.catch) p.catch(function () { toast('이 화면에서는 전체 화면을 쓸 수 없습니다'); }); }
  };
  function fsLabel() { $('bFull').textContent = fsEl() ? '전체 화면 끄기' : '전체 화면'; }
  document.addEventListener('fullscreenchange', fsLabel); document.addEventListener('webkitfullscreenchange', fsLabel);
  $('bTry').onclick = function () {
    if (M.practice) return setMode(false);
    dialog('1분 뒤로 맞춰 연습하기', '지금 화면의 QR코드가 연습용으로 바뀝니다. 연습에서 받은 기도제목은 남지 않습니다.', [['취소'], ['연습 시작', function () { setMode(true, 60); }, true]]);
  };
  var idle; function wake() { B.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(function () { if ($('dlg').hidden) B.classList.add('idle'); }, 4000); }
  ['pointermove', 'pointerdown', 'keydown'].forEach(function (e) { addEventListener(e, wake); });
  var lock; async function awake() { if (document.hidden || !navigator.wakeLock) return; try { lock = await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', awake); addEventListener('pointerdown', function () { if (!lock || lock.released) awake(); });

  /* ---------- 시작 ---------- */
  size(); var q = /[?&]t=(\d{1,3})\b/.exec(location.search);
  setMode(!!q, q ? Math.max(5, +q[1]) : 0);
  setInterval(tick, 100); requestAnimationFrame(draw); wake(); awake();
  syncClock().then(function () { if (!M.practice && realTarget().year !== M.year) setMode(false); });
  setInterval(function () { if (M.at - now() > 120000 || M.at < now()) syncClock(); }, 20 * 60000);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  window.__ny = { off: function () { return off; }, mode: function () { return M; }, link: link, net: function () { return net; } };
})();
