/* 새해 카운트다운의 바탕: 시각, 지금 세는 방, 받은 기도제목.
   조작 화면(index.html)과 보여 줄 화면(show.html)이 함께 씁니다. 두 창은 localStorage로 같은 내용을 보고,
   중계 서버에는 한 창만 붙습니다(Web Locks). 붙어 있던 창이 닫히거나 새로고침되면 다른 창이 바로 이어받습니다. */
(function () {
  'use strict';
  var R = window.Relay, KST = 9 * 3600e3, MAX = 1000, PER = 30, TRY = 'newyear:practice', peek = false, holder = false, subs = [];
  function emit(what, arg) { subs.forEach(function (f) { f(what, arg); }); }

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

  /* ---------- 저장과 두 창 맞추기 ---------- */
  function load(name) { try { return JSON.parse(localStorage.getItem(name)) || null; } catch (e) { return null; } }
  function put(name, v) { try { v == null ? localStorage.removeItem(name) : localStorage.setItem(name, JSON.stringify(v)); } catch (e) {} }
  var M = null, net = null, crypt = null;
  function save() {
    var old = load(M.store);
    if (old && old.key === M.key) {
      (old.gone || []).forEach(function (i) { if (!M.gone.has(i) && !M.undone.has(i)) { M.gone.add(i); M.wishes = M.wishes.filter(function (w) { return w.i !== i; }); } });
      (old.wishes || []).forEach(function (w) { if (!M.gone.has(w.i) && !M.wishes.some(function (x) { return x.i === w.i; })) M.wishes.push(w); });
    } else if (M.practice && !old) return; /* 다른 창에서 연습을 끝냄 */
    put(M.store, { key: M.key, at: M.practice ? M.at : undefined, wishes: M.wishes, gone: Array.from(M.gone) });
  }
  function adopt() {
    var o = load(M.store); if (!o || o.key !== M.key) return apply();
    var before = M.wishes, t = Date.now(); M.gone = new Set(o.gone || []);
    M.wishes = (o.wishes || []).filter(function (w) { return !M.gone.has(w.i); });
    var mine = before.filter(function (w) { return M.fresh[w.i] > t - 3000 && !M.gone.has(w.i) && !M.wishes.some(function (x) { return x.i === w.i; }); });
    if (mine.length) { M.wishes = M.wishes.concat(mine); save(); }
    emit('wishes', M.wishes.filter(function (w) { return !before.some(function (x) { return x.i === w.i; }); }));
  }
  /* 연습 기록이 있으면 연습, 없으면 진짜 새해를 셉니다. 연습은 끝나고 4분 뒤, 또는 진짜 자정 90초 전에 저절로 끝납니다. */
  function over(p) { var r = realTarget().at - now(); return !p || !p.at || !R.validKey(p.key) || now() - p.at > 240000 || p.at - now() > 1000000 || (r > 0 && r < 90000); }
  function apply() {
    var t = realTarget(), p = load(TRY); if (p && over(p)) { if (!peek) put(TRY, null); p = null; }
    var store = p ? TRY : 'newyear:' + t.year, s = p || load(store), key = s && R.validKey(s.key) ? s.key : null;
    if (M && M.store === store && M.key === key) return;
    M = { practice: !!p, year: t.year, at: p ? p.at : t.at, store: store, key: key || R.newKey(), wishes: s && Array.isArray(s.wishes) ? s.wishes : [], gone: new Set(s && s.gone || []), undone: new Set(), who: {}, fresh: {} };
    if (!key) save();
    if (net) net.close(); net = crypt = null; acks = {};
    emit('mode'); if (holder) connect();
  }
  addEventListener('storage', function (e) {
    if (!M || e.key && !/^newyear:/.test(e.key)) return;
    if (e.key === M.store && e.newValue) adopt(); else apply();
  });
  function practice(on, secs) { put(TRY, on ? { key: R.newKey(), at: now() + secs * 1000, wishes: [], gone: [] } : null); apply(); }
  function link() { var u = new URL('wish.html', location.href); u.search = ''; u.hash = M.key; return u.href; }
  function qr() {
    var q = qrcode(0, 'M'); q.addData(link()); q.make();
    var n = q.getModuleCount(), d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="기도제목을 보내는 QR코드"><path fill="#0a1122" d="' + d + '"/></svg>';
    return svg;
  }
  function phase() { var left = M.at - now(), s = Math.ceil(left / 1000); return s > 10 ? 'before' : s > 0 ? 'last' : left > -14000 ? 'burst' : 'after'; }

  /* ---------- 기도제목 받기 ---------- */
  var bucket = 90;
  setInterval(function () { bucket = Math.min(90, bucket + 25); }, 500);
  async function connect() {
    var me = M; say();
    crypt = await R.room(me.key); if (M !== me) return;
    var cr = crypt;
    net = R.Net(cr.topic + '/w', function (t, u8, way) { if (--bucket >= 0) got(me, cr, u8, way); }, say);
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
          me.wishes.push({ i: m.i, t: text, n: name }); M.fresh[m.i] = t; save(); emit('wishes', [me.wishes[me.wishes.length - 1]]);
        }
      }
    }
    var q = acks[way] || (acks[way] = new Map()); if (q.size < 60) q.set(m.i, res);
  }
  /* 받았다는 답은 1초에 한 번 모아서 보냅니다(중계 서버마다 1분에 보낼 수 있는 수가 정해져 있음). */
  var acks = {};
  setInterval(async function () {
    var me = M, cr = crypt, n = net, all = acks; acks = {}; if (!cr || !n) return;
    for (var way in all) { var a = await cr.seal('a', { l: Array.from(all[way]), live: phase() === 'after' || phase() === 'burst' }); if (M === me) n.send(cr.topic + '/a', a, +way); }
  }, 1000);

  /* ---------- 창끼리 알리기: 연결 상태, 보여 줄 화면이 떠 있는지 ---------- */
  var bc = null, upAt = 0; try { bc = new BroadcastChannel('newyear'); bc.onmessage = function (e) { var d = e.data || {}; if (d.up != null) { upAt = d.up ? Date.now() : 0; emit('net'); } else emit('msg', d); }; } catch (e) {}
  function tell(d) { if (bc) try { bc.postMessage(d); } catch (e) {} }
  function say() { if (holder) { var u = net && net.up() || 0; upAt = u ? Date.now() : 0; tell({ up: u }); emit('net'); } }
  function linked() { return holder ? !!(net && net.up()) : Date.now() - upAt < 5000; }

  function erase(id) { var w = M.wishes.find(function (x) { return x.i === id; }); if (!w) return null; M.wishes = M.wishes.filter(function (x) { return x !== w; }); M.gone.add(id); M.undone.delete(id); save(); emit('wishes', []); return w; }
  function undo(w) { if (!M.gone.has(w.i)) return; M.gone.delete(w.i); M.undone.add(w.i); M.wishes.push(w); save(); emit('wishes', []); }

  function start(opt) {
    peek = !!(opt && opt.peek); var q = /[?&]t=(\d{1,3})\b/.exec(location.search);
    if (q && !peek && !load(TRY)) put(TRY, { key: R.newKey(), at: now() + Math.max(5, +q[1]) * 1000, wishes: [], gone: [] });
    apply();
    setInterval(function () { if (M.practice && over(load(TRY))) apply(); emit('tick'); }, 100);
    setInterval(function () { say(); emit('net'); }, 2000);
    syncClock().then(apply); setInterval(function () { if (M.at - now() > 120000 || M.at < now()) syncClock(); }, 20 * 60000);
    if (!peek) {
      var got = function () { holder = true; connect(); };
      if (navigator.locks) navigator.locks.request('newyear-relay', function () { got(); return new Promise(function () {}); }).catch(got); else got();
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    }
  }
  function toast(text, act, fn) {
    var box = document.getElementById('toasts'), d = document.createElement('div'); d.className = 'toast'; d.textContent = text; box.textContent = '';
    if (act) { var b = document.createElement('button'); b.textContent = act; b.onclick = function () { d.remove(); fn(); }; d.append(b); }
    box.append(d); setTimeout(function () { d.remove(); }, act ? 7000 : 4500);
  }
  function only(v) { if (v != null) put('newyear:only', v ? 1 : null); return !!load('newyear:only'); }
  window.NY = { only: only, mode: function () { return M; }, now: now, phase: phase, on: function (f) { subs.push(f); }, start: start, practice: practice, erase: erase, undo: undo, link: link, qr: qr, tell: tell, linked: linked, toast: toast, realAt: function () { return realTarget().at; } };
  window.__ny = { mode: NY.mode, link: link, net: function () { return net; }, off: function () { return off; }, holder: function () { return holder; } };
})();
