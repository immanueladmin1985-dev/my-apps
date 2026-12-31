/* 보여 줄 화면: 모니터나 프로젝터에 나가는 화면. 조작 화면이 닫혀도 혼자 계속 셉니다. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = document.body, NY = window.NY;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, peek = /[?&]peek\b/.test(location.search), win = /[?&]win\b/.test(location.search);
  var mini = /[?&]mini\b/.test(location.search);
  if (peek) B.classList.add('peek'); if (mini) B.classList.add('small');

  /* ---------- 화면 바꾸기 ---------- */
  var phase = '', shown = '';
  function pad(n) { return ('0' + n).slice(-2); }
  function showCount() {
    var n = NY.mode().wishes.length, g = $('gathered'); g.textContent = '';
    if (n) { g.append('모인 기도제목 '); var b = document.createElement('b'); b.className = 'num'; b.textContent = n + '개'; g.append(b); }
    $('none').hidden = n > 0;
  }
  function newMode() {
    var M = NY.mode(); clearWishes(); stars = []; M.wishes.forEach(function () { addStar(false); }); fire = []; phase = ''; shown = '';
    $('until').textContent = M.practice ? '연습으로 세는 중입니다' : M.year + '년 새해까지';
    document.querySelectorAll('.yy').forEach(function (e) { e.textContent = M.year; });
    $('qr').innerHTML = $('qr2').innerHTML = NY.qr(); showCount(); tick();
  }
  function tick() {
    var M = NY.mode(), left = M.at - NY.now(), s = Math.ceil(left / 1000), p = s > 10 ? 'before' : s > 0 ? 'last' : left > -14000 ? 'burst' : 'after';
    var only = NY.only(); B.classList.toggle('only', only); if (only && p === 'after') p = 'burst'; /* 문구만 띄우기 */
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
  }

  /* ---------- 떠다니는 기도제목: 화면을 칸으로 나눠 빈칸에 하나씩 띄우고 돌아가며 바꿉니다 ---------- */
  var live = [], runs = {}, TINT = ['#fff7e8', '#fff7e8', '#ffe2b4', '#ffd3bb', '#d6e6ff'];
  function clearWishes() { live.forEach(function (w) { w.el.remove(); }); live = []; runs = {}; }
  function grid() { var w = innerWidth, h = $('wishes').clientHeight || innerHeight * .79, wide = w > h; if (mini && w < 760) return { w: w, h: h, c: 2, r: 2 }; return { w: w, h: h, c: wide ? (w < 760 ? 3 : 4) : 2, r: wide ? 3 : 5 }; }
  var lastPlace = 0, lastCell = -1;
  function place() {
    var t = performance.now(), G = grid(), cells = G.c * G.r, cap = Math.max(4, cells - 2);
    var idle = NY.mode().wishes.filter(function (w) { return !live.some(function (l) { return l.w.i === w.i; }); });
    var fresh = idle.filter(function (w) { return !runs[w.i]; }).length;
    live.slice().forEach(function (l) {
      var age = t - l.at;
      if (!l.out && age > (fresh ? 9000 : idle.length ? 15000 : 26000) + l.r * 5000 && !l.el.matches(':hover')) { l.out = t; l.el.classList.remove('on'); }
      if (l.out && t - l.out > 2500) { l.el.remove(); live.splice(live.indexOf(l), 1); }
    });
    if (live.length >= cap || !idle.length || t - lastPlace < (live.length < cap / 2 ? 380 : 650)) return;
    idle.sort(function (a, b) { return (runs[a.i] || 0) - (runs[b.i] || 0); });
    var w = idle[0]; if (runs[w.i] && live.some(function (l) { return l.w.i === w.i; })) return;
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
    var w = NY.erase(l.w.i); if (!w) return; drop(l);
    NY.toast('기도제목을 지웠습니다', '되돌리기', function () { delete runs[w.i]; NY.undo(w); });
  }
  function drop(l) { l.el.classList.add('gone'); l.el.classList.remove('on'); l.out = performance.now() - 2000; }
  addEventListener('resize', function () { live.forEach(function (l) { l.el.remove(); }); live = []; size(); });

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
    var M = NY.mode();
    requestAnimationFrame(draw); if (t - lastT < 30) return; var dt = Math.min(3, (t - lastT) / 16.7); lastT = t;
    var left = M ? M.at - NY.now() : 1e9, want = left <= 0 ? 1 : .12 + .5 * Math.max(0, 1 - left / 3600e3); glow += (want - glow) * .03;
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

  /* ---------- 전체 화면 ---------- */
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function isFull() { return !!fsEl() || innerHeight >= screen.height - 3 && innerWidth >= screen.width - 3; }
  function full() { if (fsEl()) return; var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (!f) return NY.toast('이 기기에서는 전체 화면을 쓸 수 없습니다'); try { var p = f.call(d); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  function look() { var f = isFull(); $('hint').hidden = !win || f; $('bFull').textContent = fsEl() ? '전체 화면 끄기' : '전체 화면'; if (!peek) NY.tell({ show: true, full: f, win: win }); }
  if (win) { $('menu').hidden = true; addEventListener('pointerup', function (e) { if (!isFull() && !e.target.closest('.wish, .toast')) full(); }); full(); }
  $('bFull').onclick = function () { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else full(); };
  document.addEventListener('fullscreenchange', look); document.addEventListener('webkitfullscreenchange', look); addEventListener('resize', look);
  addEventListener('message', function (e) { if (e.origin === location.origin && e.data === 'newyear-full') full(); });
  if (!peek) { setInterval(look, 1000); addEventListener('pagehide', function () { NY.tell({ show: false }); }); }

  var idle; function wake() { B.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(function () { B.classList.add('idle'); }, 4000); }
  ['pointermove', 'pointerdown', 'keydown'].forEach(function (e) { addEventListener(e, wake); });
  var lock; async function awake() { if (peek || document.hidden || !navigator.wakeLock) return; try { lock = await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', awake); addEventListener('pointerdown', function () { if (!lock || lock.released) awake(); });

  /* ---------- 시작 ---------- */
  NY.on(function (what, d) {
    if (what === 'tick') tick(); else if (what === 'mode') newMode();
    else if (what === 'wishes') { d.forEach(function () { addStar(true); }); showCount(); var ids = new Set(NY.mode().wishes.map(function (w) { return w.i; })); live.forEach(function (l) { if (!l.out && !ids.has(l.w.i)) drop(l); }); }
    else if (what === 'msg' && d.close && win) window.close();
  });
  size(); NY.start({ peek: peek }); requestAnimationFrame(draw); wake(); awake(); look();
})();
