'use strict';
/* 학생 답안 화면 (s.html)
   QR 주소: s.html#t=<답안지 열쇠>&d=<Firebase 데이터베이스 이름>
   asg/<열쇠>   선생님이 올린 답안지(문항 번호, 답 종류, 정답 지문(해시), 원인 목록, 그림 이름)
   img/<열쇠>/<이름>  문항·지문 그림 (data URL 글자)
   sub/<열쇠>   학생이 보낸 답과 원인, 풀이 그림(wk/q<번호>) (선생님만 읽을 수 있음)
   Firebase Realtime Database의 REST 주소를 바로 써서 로그인이나 SDK 없이 동작합니다. */
(function () {
  const SN = {};
  SN.norm = v => String(v == null ? '' : v).replace(/[①②③④⑤]/g, c => String('①②③④⑤'.indexOf(c) + 1)).replace(/\s/g, '').replace(/^0+(?=\d)/, '');
  SN.hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  SN.hashOf = async (tok, no, v) => SN.hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tok + ':' + no + ':' + SN.norm(v)))).slice(0, 12);
  SN.dbHost = c => {
    c = String(c || '').toLowerCase();
    if (!/^~?[a-z0-9][a-z0-9.-]{2,120}$/.test(c)) return '';
    let h;
    if (c[0] === '~') h = c.slice(1);
    else { const i = c.indexOf('.'); h = i < 0 ? c + '-default-rtdb.firebaseio.com' : c.slice(0, i) + '-default-rtdb.' + c.slice(i + 1) + '.firebasedatabase.app'; }
    return /(\.firebaseio\.com|\.firebasedatabase\.app)$/.test(h) ? h : '';
  };
  SN.grade = async (tok, qs, ans) => {
    const wrong = []; let right = 0;
    for (const q of qs) {
      const mine = String(ans['q' + q.no] == null ? '' : ans['q' + q.no]).trim();
      if (mine !== '' && await SN.hashOf(tok, q.no, mine) === q.h) right++; else wrong.push(q.no);
    }
    return { right, total: qs.length, wrong };
  };
  /* 그림을 data URL 글자로 줄입니다. 한 장이 450000자를 넘지 않게 크기를 줄여 가며 다시 만듭니다. */
  SN.MAX = 440000;
  SN.toData = (src, side) => {
    const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
    if (!w0 || !h0) throw new Error('noimg');
    side = side || 1400;
    for (let i = 0; i < 6; i++) {
      const k = Math.min(1, side / Math.max(w0, h0)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
      const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height);
      let u = c.toDataURL('image/webp', 0.62);
      if (!/^data:image\/webp/.test(u)) u = c.toDataURL('image/jpeg', 0.72);
      if (u.length < SN.MAX) return u;
      side = Math.round(side * 0.75);
    }
    throw new Error('big');
  };
  /* 그린 선(화면 좌표 묶음)을 흰 바탕 그림으로 만듭니다. 그린 곳만 잘라 냅니다. */
  SN.padOut = (strokes, lw) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    strokes.forEach(s => s.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }));
    if (!isFinite(x0)) return '';
    const m = 24, sc = 2, c = document.createElement('canvas');
    c.width = Math.ceil((x1 - x0 + m * 2) * sc); c.height = Math.ceil((y1 - y0 + m * 2) * sc);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.setTransform(sc, 0, 0, sc, (m - x0) * sc, (m - y0) * sc);
    SN.ink(g, strokes, lw);
    return SN.toData(c, 1600);
  };
  SN.ink = (g, strokes, lw) => {
    g.strokeStyle = '#16131a'; g.lineWidth = lw || 3; g.lineCap = 'round'; g.lineJoin = 'round';
    strokes.forEach(s => {
      if (!s.length) return;
      g.beginPath(); g.moveTo(s[0][0], s[0][1]);
      if (s.length === 1) g.lineTo(s[0][0] + 0.1, s[0][1]);
      for (let i = 1; i < s.length; i++) g.lineTo(s[i][0], s[i][1]);
      g.stroke();
    });
  };
  window.SN = SN;
  if (window.__SN_TEST) return;

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const P = new URLSearchParams(location.hash.slice(1));
  const T = String(P.get('t') || ''), HOST = SN.dbHost(P.get('d'));
  const LS = 'sn-ans-' + T;
  let D = null, step = 'ans', warned = false, res = null;
  let st = { ans: {}, cause: {}, memo: {}, hide: false };
  try { const v = JSON.parse(localStorage.getItem(LS) || 'null'); if (v && typeof v === 'object') st = Object.assign(st, v); } catch (e) {}
  const keep = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} };
  /* 풀이 그림은 답과 따로 이 기기에 둡니다(한 장이 커서 답 저장을 막지 않도록). */
  const WK = {}, WK_MAX = 15;
  const wkKey = k => LS + '-wk-' + k;
  function wkLoad() { D.qs.forEach(q => { try { const v = localStorage.getItem(wkKey('q' + q.no)); if (v && /^data:image\//.test(v)) WK['q' + q.no] = v; } catch (e) {} }); }
  function wkSet(k, v) {
    if (v) WK[k] = v; else delete WK[k];
    try { if (v) localStorage.setItem(wkKey(k), v); else localStorage.removeItem(wkKey(k)); }
    catch (e) { if (v) alertBox('이 기기에 풀이를 저장하지 못했습니다. 이 창을 닫지 말고 그대로 보내 주세요.'); }
  }
  const base = () => 'https://' + HOST + '/';

  function msg(t, sub) {
    $('bar').hidden = true;
    $('m').innerHTML = '<div class="msg"><div class="big" style="font-size:24px">' + esc(t) + '</div>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
  }
  async function getJson(path) {
    const r = await fetch(base() + path + '.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }

  async function start() {
    if (!/^[A-Za-z0-9]{16,40}$/.test(T) || !HOST) { msg('주소가 올바르지 않습니다', '선생님이 준 QR을 다시 찍어 주세요.'); return; }
    try { D = await getJson('asg/' + T); }
    catch (e) { msg('답안지를 불러오지 못했습니다', '인터넷 연결을 확인하고 이 화면을 새로 고쳐 주세요.'); return; }
    if (!D || !Array.isArray(D.qs)) { msg('이 QR은 더 이상 쓰지 않습니다', '선생님께 새 QR을 받아 주세요.'); return; }
    D.qs = D.qs.filter(q => q && q.no);
    D.causes = Array.isArray(D.causes) ? D.causes : [];
    D.ps = D.ps || {};
    wkLoad();
    $('who').textContent = (D.student || '') + ' 학생';
    $('what').textContent = (D.exam || '') + ' · ' + D.qs.length + '문항';
    document.title = (D.student || '') + ' 답안 입력';
    const hasImg = D.qs.some(q => q.im);
    $('tog').hidden = !hasImg;
    applyHide();
    if (st.sent && st.res) { res = st.res; done(!res.wrong.length); }
    else if (st.res && st.res.wrong && st.res.wrong.length) { res = st.res; step = 'cause'; drawCause(); }
    else drawAns();
  }

  function applyHide() {
    document.body.classList.toggle('hide', !!st.hide);
    $('tog').textContent = st.hide ? '그림 보기' : '그림 숨기기';
  }
  $('tog').onclick = () => { st.hide = !st.hide; keep(); applyHide(); if (!st.hide) loadImgs(); };

  const filled = () => D.qs.filter(q => String(st.ans['q' + q.no] || '').trim() !== '').length;
  function psFor(q) { return (q.ps || []).filter(k => D.ps[k]); }

  function drawAns() {
    step = 'ans';
    const seen = new Set();
    let h = '<p class="tip">문제를 보고 내 답을 누르세요. 그림을 누르면 크게 볼 수 있습니다. 다 고르면 아래 버튼을 누르면 됩니다.</p>';
    for (const q of D.qs) {
      h += '<section class="q">';
      for (const k of psFor(q)) {
        const r = D.ps[k];
        if (!seen.has(k)) { seen.add(k); h += '<details class="psg" open><summary>[' + r[0] + '~' + r[1] + '] 지문</summary>' + fig(k, r[0] + '~' + r[1] + '번 지문') + '</details>'; }
        else h += '<button class="again" data-z="' + esc(k) + '">[' + r[0] + '~' + r[1] + '] 지문 다시 보기</button>';
      }
      if (q.im) h += fig('q' + q.no, q.no + '번 문항');
      const v = String(st.ans['q' + q.no] || '');
      h += '<div class="arow"><b>' + q.no + '번</b>' + (q.t === 'n'
        ? '<input inputmode="numeric" data-no="' + q.no + '" value="' + esc(v) + '" placeholder="숫자 답" aria-label="' + q.no + '번 답">'
        : '<div class="ch">' + [1, 2, 3, 4, 5].map(x => '<button data-no="' + q.no + '" data-v="' + x + '" class="' + (v === String(x) ? 'on' : '') + '" aria-label="' + q.no + '번 ' + x + '번 보기">' + x + '</button>').join('') + '</div>') + '</div>' + (q.t === 'n' ? wkHtml(q.no) : '') + '</section>';
    }
    $('m').innerHTML = h;
    drawBar();
    loadImgs();
  }
  function wkHtml(no) {
    const u = WK['q' + no];
    return '<div class="wk" data-wk="' + no + '">' + (u
      ? '<img alt="' + no + '번 내 풀이" src="' + u + '" data-wkz="' + no + '"><div class="wkb"><span>' + no + '번 풀이를 넣었어요</span><button data-wkz="' + no + '">크게</button><button data-draw="' + no + '">다시 그리기</button><button data-wkdel="' + no + '">빼기</button></div>'
      : '<button data-draw="' + no + '">✎ 풀이 그리기</button><button data-photo="' + no + '">📷 풀이 사진</button>') + '</div>';
  }
  function wkRedraw(no) { document.querySelectorAll('.wk[data-wk="' + no + '"]').forEach(n => { n.outerHTML = wkHtml(no); }); }
  function fig(k, alt) { return '<figure class="fig" data-alt="' + esc(alt) + '" data-k="' + esc(k) + '"><span class="ld">그림 불러오는 중…</span></figure>'; }

  const IMG = {};
  let loading = false;
  async function getImg(k) {
    if (IMG[k]) return IMG[k];
    const v = await getJson('img/' + T + '/' + k);
    if (typeof v !== 'string' || !/^data:image\/(webp|jpeg|png);base64,/.test(v)) throw new Error('noimg');
    return (IMG[k] = v);
  }
  function paint(k) {
    document.querySelectorAll('.fig[data-k="' + k + '"]').forEach(f => {
      if (f.querySelector('img')) return;
      if (IMG[k]) f.innerHTML = '<img alt="' + esc(f.dataset.alt || '') + '" src="' + IMG[k] + '"><button class="zm" data-z="' + esc(k) + '">크게</button>';
      else f.innerHTML = '<button class="again" data-retry="1">그림을 불러오지 못했습니다 · 다시</button>';
    });
  }
  async function loadImgs() {
    if (loading || st.hide || step !== 'ans') return;
    loading = true;
    const ks = [...new Set([...document.querySelectorAll('.fig[data-k]')].filter(f => !f.querySelector('img')).map(f => f.dataset.k))];
    let i = 0;
    const work = async () => { while (i < ks.length) { const k = ks[i++]; try { await getImg(k); } catch (e) {} paint(k); } };
    await Promise.all([work(), work(), work(), work()]);
    loading = false;
  }

  function zoom(k) {
    if (!IMG[k]) return;
    $('zImg').src = IMG[k]; $('zImg').style.width = '100%'; $('zoom').hidden = false; $('zs').scrollTo(0, 0);
  }
  const zw = d => { const w = Math.max(100, Math.min(400, (parseFloat($('zImg').style.width) || 100) + d)); $('zImg').style.width = w + '%'; };
  $('zIn').onclick = () => zw(50); $('zOut').onclick = () => zw(-50); $('zX').onclick = () => { $('zoom').hidden = true; };

  function zoomSrc(u) { if (!u) return; $('zImg').src = u; $('zImg').style.width = '100%'; $('zoom').hidden = false; $('zs').scrollTo(0, 0); }

  /* 풀이 넣기: 손가락이나 펜으로 그리기, 또는 사진 고르기 */
  let photoFor = 0, padNo = 0, strokes = [], cur = null, pctx = null;
  function roomFor(no) {
    if (WK['q' + no] || Object.keys(WK).length < WK_MAX) return true;
    alertBox('풀이는 ' + WK_MAX + '장까지 넣을 수 있습니다. 다른 풀이를 빼고 넣어 주세요.'); return false;
  }
  function padSize() {
    const c = $('padC'), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
    try { pctx = c.getContext('2d'); } catch (e) { pctx = null; }
    if (pctx) pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    padPaint();
  }
  function padPaint() {
    if (!pctx) return;
    const c = $('padC');
    pctx.save(); pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.fillStyle = '#fff'; pctx.fillRect(0, 0, c.width, c.height); pctx.restore();
    SN.ink(pctx, strokes, 3);
  }
  function padOpen(no) {
    if (!roomFor(no)) return;
    padNo = no; strokes = []; cur = null;
    $('padT').textContent = no + '번 풀이';
    $('pad').hidden = false; document.body.classList.add('padon');
    padSize();
  }
  function padClose() { $('pad').hidden = true; document.body.classList.remove('padon'); strokes = []; cur = null; }
  const ptOf = e => { const r = $('padC').getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
  $('padC').addEventListener('pointerdown', e => {
    e.preventDefault(); try { $('padC').setPointerCapture(e.pointerId); } catch (x) {}
    cur = [ptOf(e)]; strokes.push(cur); padPaint();
  });
  $('padC').addEventListener('pointermove', e => {
    if (!cur) return; e.preventDefault();
    let evs = [e];
    try { if (e.getCoalescedEvents) { const c = e.getCoalescedEvents(); if (c.length) evs = c; } } catch (x) {}
    evs.forEach(v => cur.push(ptOf(v)));
    if (pctx) SN.ink(pctx, [cur.slice(-evs.length - 1)], 3);
  });
  const endStroke = () => { cur = null; };
  $('padC').addEventListener('pointerup', endStroke); $('padC').addEventListener('pointercancel', endStroke);
  $('padUndo').onclick = () => { strokes.pop(); cur = null; padPaint(); };
  $('padClr').onclick = () => { strokes = []; cur = null; padPaint(); };
  $('padNo').onclick = () => { if (strokes.length && !confirm('그린 풀이를 버릴까요?')) return; padClose(); };
  $('padOk').onclick = () => {
    if (!strokes.length) { padClose(); return; }
    let u = '';
    try { u = SN.padOut(strokes, 3); } catch (e) { u = ''; }
    if (!u) { alertBox('풀이를 저장하지 못했습니다. 다시 그려 주세요.'); return; }
    const no = padNo; padClose(); clearBox(); wkSet('q' + no, u); wkRedraw(no);
  };
  window.addEventListener('resize', () => { if (!$('pad').hidden) padSize(); });
  $('photoIn').onchange = async () => {
    const f = $('photoIn').files && $('photoIn').files[0], no = photoFor;
    if (!f || !no) return;
    if (f.type && !/^image\//.test(f.type)) { alertBox('사진 파일을 골라 주세요.'); return; }
    const url = URL.createObjectURL(f);
    try {
      const im = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
      clearBox(); wkSet('q' + no, SN.toData(im, 1400)); wkRedraw(no);
    } catch (e) { alertBox('사진을 넣지 못했습니다. 다른 사진으로 해 주세요.'); }
    finally { URL.revokeObjectURL(url); }
  };

  function drawBar() {
    $('bar').hidden = step === 'done';
    if (step === 'ans') { $('bar').innerHTML = '<span>' + filled() + ' / ' + D.qs.length + ' 고름</span><button class="btn" id="go">채점하고 보내기</button>'; $('go').onclick = sendAns; }
    else if (step === 'cause') { $('bar').innerHTML = '<button class="btn" id="go">원인 보내기</button>'; $('go').onclick = sendCause; }
    else $('bar').innerHTML = '';
  }

  $('m').addEventListener('click', ev => {
    const wz = ev.target.closest('[data-wkz]'); if (wz) { zoomSrc(WK['q' + wz.dataset.wkz]); return; }
    const dr = ev.target.closest('[data-draw]'); if (dr) { padOpen(+dr.dataset.draw); return; }
    const ph = ev.target.closest('[data-photo]'); if (ph) { photoFor = +ph.dataset.photo; if (!roomFor(photoFor)) return; $('photoIn').value = ''; $('photoIn').click(); return; }
    const wd = ev.target.closest('[data-wkdel]'); if (wd) { wkSet('q' + wd.dataset.wkdel, ''); wkRedraw(wd.dataset.wkdel); return; }
    const z = ev.target.closest('[data-z]'); if (z) { zoom(z.dataset.z); return; }
    if (ev.target.closest('[data-retry]')) { const f = ev.target.closest('.fig'); if (f) f.innerHTML = '<span class="ld">그림 불러오는 중…</span>'; loadImgs(); return; }
    const im = ev.target.closest('.fig img'); if (im) { zoom(im.closest('.fig').dataset.k); return; }
    const b = ev.target.closest('button[data-no]');
    if (b && step === 'ans') {
      const k = 'q' + b.dataset.no; st.ans[k] = String(st.ans[k]) === b.dataset.v ? '' : b.dataset.v;
      b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === st.ans[k]));
      warned = false; keep(); drawBar(); return;
    }
    const c = ev.target.closest('button[data-c]');
    if (c) { const k = 'q' + c.dataset.w, arr = st.cause[k] || (st.cause[k] = []); const i = arr.indexOf(c.dataset.c); if (i < 0) arr.push(c.dataset.c); else arr.splice(i, 1); c.classList.toggle('on', i < 0); keep(); }
  });
  $('m').addEventListener('input', ev => {
    const t = ev.target;
    if (t.dataset.no) { st.ans['q' + t.dataset.no] = t.value.trim().slice(0, 10); keep(); drawBar(); }
    if (t.dataset.memo) { st.memo['q' + t.dataset.memo] = t.value.slice(0, 300); keep(); }
  });

  function busy(on, txt) { const g = $('go'); if (g) { g.disabled = on; if (txt) g.textContent = txt; } }
  function alertBox(t) { let w = document.querySelector('.warn'); if (!w) { w = document.createElement('p'); w.className = 'warn'; document.body.appendChild(w); } w.textContent = t; }
  function clearBox() { const w = document.querySelector('.warn'); if (w) w.remove(); }
  function pick(o, keys) { const r = {}; keys.forEach(k => { r[k] = o[k]; }); return r; }

  async function put(body) {
    const r = await fetch(base() + 'sub/' + T + '.json', { method: 'PUT', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
    if (r.status === 401 || r.status === 403) throw new Error('gone');
    if (!r.ok) throw new Error('net');
  }
  function subBody(done) {
    const ks = D.qs.map(q => 'q' + q.no);
    const ans = {}; ks.forEach(k => { const v = String(st.ans[k] || '').trim().slice(0, 10); if (v) ans[k] = v; });
    const cause = {}, memo = {};
    if (done) res.wrong.forEach(no => {
      const k = 'q' + no;
      cause[k] = (st.cause[k] || []).filter(c => D.causes.includes(c));
      if (!cause[k].length) delete cause[k];
      const m = String(st.memo[k] || '').trim().slice(0, 300); if (m) memo[k] = m;
    });
    const wk = {}; ks.forEach(k => { if (WK[k]) wk[k] = WK[k]; });
    return { at: { '.sv': 'timestamp' }, ans, right: res.right, total: res.total, wrong: res.wrong.length ? res.wrong : null, causes: cause, memo, wk, done };
  }
  function fail(e) {
    busy(false, step === 'ans' ? '채점하고 보내기' : '원인 보내기');
    alertBox(e && e.message === 'gone' ? '이 답안지는 선생님이 지웠습니다. 새 QR을 받아 주세요.' : '보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.');
  }

  async function sendAns() {
    const f = filled(), n = D.qs.length;
    if (f < n && !warned) { warned = true; alertBox('아직 ' + (n - f) + '문항을 고르지 않았습니다. 그대로 보내려면 한 번 더 누르세요.'); return; }
    clearBox(); busy(true, '채점 중…');
    try {
      res = await SN.grade(T, D.qs, st.ans);
      const all = !res.wrong.length;
      await put(subBody(all));
      st.res = res; st.sent = all; keep();
      if (all) done(true); else { step = 'cause'; drawCause(); }
    } catch (e) { fail(e); }
  }
  function drawCause() {
    step = 'cause';
    $('m').innerHTML = '<div class="card"><p class="tip" style="margin:0">' + res.total + '문항 중</p><div class="big">' + res.right + '개 맞았어요</div><p style="margin:0;word-break:keep-all">틀린 문항마다 왜 틀렸는지 골라 주세요. 여러 개 골라도 됩니다. 내 풀이를 그리거나 사진으로 넣으면 선생님이 함께 봅니다.</p></div>' +
      res.wrong.map(no => { const k = 'q' + no, on = st.cause[k] || []; return '<div class="card"><h2>' + no + '번</h2><div class="chips">' + D.causes.map(c => '<button data-w="' + no + '" data-c="' + esc(c) + '" class="' + (on.includes(c) ? 'on' : '') + '">' + esc(c) + '</button>').join('') + '</div><textarea rows="1" data-memo="' + no + '" placeholder="하고 싶은 말 (안 써도 됩니다)">' + esc(st.memo[k] || '') + '</textarea>' + wkHtml(no) + '</div>'; }).join('');
    drawBar(); window.scrollTo(0, 0);
  }
  async function sendCause() {
    clearBox(); busy(true, '보내는 중…');
    try { await put(subBody(true)); st.sent = true; keep(); done(false); } catch (e) { fail(e); }
  }
  function done(all) {
    step = 'done'; drawBar(); clearBox();
    $('m').innerHTML = '<div class="msg"><div class="big" style="font-size:30px">보냈습니다</div><p>' + (all ? '모두 맞았어요. ' : '') + '선생님이 확인할 거예요. 이 창은 닫아도 됩니다.</p><button class="btn ghost" id="again">다시 풀어서 보내기</button></div>';
    $('again').onclick = () => { st.res = null; st.sent = false; st.cause = {}; st.memo = {}; keep(); warned = false; drawAns(); window.scrollTo(0, 0); };
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('zoom').hidden = true; });
  window.addEventListener('hashchange', () => location.reload());
  start();
})();
