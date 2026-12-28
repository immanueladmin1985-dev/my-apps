'use strict';
const SR = 48000;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* h('div.cls', {onclick, ...}, 자식...) 로 화면 조각을 만든다 */
function h(sel, attrs, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el[k] = v;
    else if (k in el && k !== 'list' && k !== 'role') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}

function toast(msg, opt) {
  const o = opt || {};
  const t = h('div.toast' + (o.err ? '.err' : ''), null, msg);
  if (o.act) {
    const b = h('button.btn.sm.quiet', { onclick: () => { t.remove(); o.run(); }, style: 'color:inherit;margin:-8px -8px -8px 8px;text-decoration:underline' }, o.act);
    t.append(b);
  }
  $('toasts').replaceChildren(t);
  setTimeout(() => t.remove(), o.ms || (o.act ? 6000 : 3000));
}

/* 아래에서 올라오는 시트. 한 번에 하나만 연다 */
let sheetOff = null;
function sheet(title, body, onclose) {
  closeSheet(); $('toasts').replaceChildren();
  const close = () => { if (sheetOff !== close) return; sheetOff = null; $('layer').replaceChildren(); if (onclose) onclose(); };
  const box = h('div.sheet', { role: 'dialog' },
    h('div.sheet-h', null, h('h2', null, title), h('button.ibtn', { html: ic('x'), onclick: close, ariaLabel: '닫기' })),
    h('div.sheet-b', null, body));
  $('layer').replaceChildren(h('div.scrim', { onclick: close }), box);
  sheetOff = close;
  return close;
}
function closeSheet() { if (sheetOff) sheetOff(); }

/* 가운데 창. 고른 값으로 끝나는 약속을 돌려준다 */
let dlgOff = null;
function dialog(title, text, acts, extra) {
  return new Promise((ok) => {
    const end = (v) => { box.remove(); dlgOff = null; ok(v); };
    const box = h('div.dlg', null, h('div', null, h('h2', null, title), text ? h('p.dim', null, text) : null, extra || null,
      h('div.acts', null, acts.map((a) => h('button.btn' + (a.cls ? '.' + a.cls : ''), { onclick: () => end(a.v) }, a.t)))));
    document.body.append(box);
    dlgOff = () => end(null);
  });
}
async function ask(title, value, okText) {
  const i = h('input.input', { value: value || '', maxLength: 60, enterKeyHint: 'done' });
  i.style.userSelect = 'text';
  setTimeout(() => { i.focus(); i.select(); }, 60);
  i.onkeydown = (e) => { if (e.key === 'Enter') i.closest('.dlg').querySelector('.pri').click(); };
  const r = await dialog(title, '', [{ t: '취소', v: null, cls: 'quiet' }, { t: okText || '확인', v: 1, cls: 'pri' }], i);
  return r ? i.value.trim() : null;
}

/* 처음 한 번만 알려 준다. 다른 알림이나 창이 떠 있으면 다음으로 미룬다 */
function tip(k, text) {
  const seen = prefGet('tips', {}); if (seen[k] || sheetOff || dlgOff || $('toasts').firstChild) return false;
  seen[k] = 1; prefSet('tips', seen); toast(text, { ms: 5000 }); return true;
}
/* 꾹 누르기. 손을 뗄 때 따라오는 눌림은 버린다 */
let eat = 0;
function held() { eat = Infinity; if (Nat.buzz) Nat.buzz(); }
addEventListener('pointerdown', () => { if (eat === Infinity) eat = 0; }, true);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (eat === Infinity) eat = performance.now() + 300; }, true);
addEventListener('click', (e) => { if (e.isTrusted && performance.now() < eat) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('contextmenu', (e) => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault(); });
/* 움직이거나 먼저 떼면 없던 일이 된다 */
function longPress(el, run, ok) {
  let p = null; const off = () => { if (p) clearTimeout(p.t); p = null; };
  el.addEventListener('pointerdown', (e) => { off(); if (e.button || (ok && !ok())) return; p = { x: e.clientX, y: e.clientY, t: setTimeout(() => { p = null; held(); run(); }, 450) }; });
  el.addEventListener('pointermove', (e) => { if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) off(); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, off);
  return el;
}
/* 꾹 누르면 el 을 들어 올려, 끌어서 list() 안의 자리를 바꾼다. box() 는 끝에 닿으면 넘겨 볼 칸, drop(처음 자리, 놓은 자리) */
function dragSort(grip, el, list, box, drop) {
  let p = null;
  const off = () => { if (!p) return; clearTimeout(p.t); cancelAnimationFrame(p.f); if (p.r) { for (const q of p.l) { q.style.transform = ''; q.classList.remove('sorting', 'lift'); } } p = null; };
  const show = () => {
    const one = (k) => p.r.every((q) => Math.abs(q[k] - p.r[0][k]) < 2), a = p.r[p.i];
    const dx = one('x') ? 0 : p.x - p.x0 + p.b.scrollLeft - p.sx, dy = one('y') ? 0 : p.y - p.y0 + p.b.scrollTop - p.sy;
    let best = Infinity; p.r.forEach((q, k) => { const d = Math.hypot(q.x + q.width / 2 - a.x - a.width / 2 - dx, q.y + q.height / 2 - a.y - a.height / 2 - dy); if (d < best) { best = d; p.j = k; } });
    p.l.forEach((q, k) => { const to = k > p.i && k <= p.j ? k - 1 : k < p.i && k >= p.j ? k + 1 : k; q.style.transform = q === el ? 'translate(' + dx + 'px,' + dy + 'px)' : to === k ? '' : 'translate(' + (p.r[to].x - p.r[k].x) + 'px,' + (p.r[to].y - p.r[k].y) + 'px)'; });
  };
  const edge = () => {
    const c = p.br, push = (v, a, b) => (v < a + 40 ? -6 : v > b - 40 ? 6 : 0), sx = p.b.scrollLeft, sy = p.b.scrollTop;
    p.b.scrollLeft += push(p.x, c.left, c.right); p.b.scrollTop += push(p.y, c.top, c.bottom);
    if (p.b.scrollLeft !== sx || p.b.scrollTop !== sy) show(); p.f = requestAnimationFrame(edge);
  };
  const lift = () => {
    const l = list(), b = box(); if (l.length < 2 || !el.isConnected) { off(); return; }
    Object.assign(p, { l, b, i: l.indexOf(el), r: l.map((q) => q.getBoundingClientRect()), br: b.getBoundingClientRect(), sx: b.scrollLeft, sy: b.scrollTop }); p.j = p.i;
    held(); for (const q of l) q.classList.add(q === el ? 'lift' : 'sorting'); p.f = requestAnimationFrame(edge);
  };
  grip.addEventListener('pointerdown', (e) => { off(); if (e.button || app.rec || app.busy) return; p = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: setTimeout(lift, 400) }; });
  grip.addEventListener('pointermove', (e) => { if (!p) return; if (!p.r) { if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 8) off(); return; } p.x = e.clientX; p.y = e.clientY; show(); });
  // 들어 올린 뒤에는 화면이 함께 넘어가지 않게 막는다
  grip.addEventListener('touchmove', (e) => { if (p && p.r) e.preventDefault(); }, { passive: false });
  grip.addEventListener('pointerup', () => { const q = p && p.r ? p : null; off(); if (q && q.i !== q.j) drop(q.i, q.j); });
  grip.addEventListener('pointercancel', off);
}

/* 이름표와 값이 붙은 밀기 막대 */
/* 막대와 함께 숫자로도 적을 수 있는 칸. o.typed: [가장 작은 값, 가장 큰 값] 은 막대보다 넓어도 된다 */
function numSlider(label, o) {
  const i = h('input', { type: 'text', inputMode: 'numeric', maxLength: 3, value: String(o.value), enterKeyHint: 'done', ariaLabel: label + ' 숫자로 적기' });
  const s = slider(label, Object.assign({}, o, { fmt: null, input: (v) => { i.value = v; o.input(v); } }));
  i.onfocus = () => { setTimeout(() => i.select(), 0); }; i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); };
  i.oninput = () => { i.value = i.value.replace(/[^0-9]/g, ''); if (i.value) { const v = +i.value; s.set(clamp(v, o.min, o.max)); o.input(v); } };
  i.onblur = () => { const v = clamp(+i.value || o.value, o.typed[0], o.typed[1]); i.value = v; s.set(clamp(v, o.min, o.max)); o.input(v); };
  s.querySelector('b').replaceWith(h('span.typed', null, i, o.unit)); return s;
}
function slider(label, o) {
  const val = h('b', null, '');
  const r = h('input.range', { type: 'range', min: o.min, max: o.max, step: o.step || 1, value: o.value, ariaLabel: label });
  const show = () => { val.textContent = o.fmt ? o.fmt(+r.value) : r.value; r.style.setProperty('--p', ((r.value - o.min) / (o.max - o.min) * 100) + '%'); };
  r.oninput = () => { show(); if (o.input) o.input(+r.value); };
  r.onchange = () => { if (o.change) o.change(+r.value); };
  show();
  const el = h('label.sl', null, h('div', null, h('span.one', null, label), val), r);
  el.set = (v) => { r.value = v; show(); };
  return el;
}
function seg(items, value, pick) {
  const el = h('div.seg' + (items.length > 5 ? '.many' : ''));
  items.forEach(([v, t]) => el.append(h('button' + (v === value ? '.on' : ''), { onclick: (e) => { for (const b of el.children) b.classList.remove('on'); e.currentTarget.classList.add('on'); pick(v); } }, t)));
  return el;
}
function toggle(on, change) {
  const i = h('input', { type: 'checkbox', checked: !!on, onchange: () => change(i.checked) });
  return h('span.switch', null, i, h('i'));
}
/* 그림이 꽉 찬 단추 */
function picBtn(img, label, run, on) { return h('button.pic' + (on ? '.on' : ''), { onclick: run, ariaPressed: on }, h('img', { src: 'img/' + img + '.webp', alt: '', draggable: false, loading: 'lazy' }), h('b.one', null, label)); }
function rowSet(label, sub, ctl) { return h('div.row-set', null, h('div.grow', null, h('div', null, label), sub ? h('div.dim', null, sub) : null), ctl); }
function rowBtn(icon, label, small, run, cls) { return h('button.rowbtn' + (cls ? '.' + cls : ''), { onclick: run }, h('i', { html: ic(icon), style: 'display:contents' }), h('span.one', null, label), small ? h('small', null, small) : null); }

function mmss(f, dec) {
  const s = Math.max(0, f) / SR, m = Math.floor(s / 60);
  return m + ':' + (dec ? (Math.floor((s % 60) * 10) / 10).toFixed(1).padStart(4, '0') : String(Math.floor(s % 60)).padStart(2, '0'));
}
function when(t) {
  const d = new Date(t), n = new Date(), day = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return day <= 0 ? '오늘' : day === 1 ? '어제' : day < 7 ? day + '일 전' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
}
function sizeText(b) { return b >= 1e9 ? (b / 1e9).toFixed(1) + 'GB' : Math.max(1, Math.round(b / 1e6)) + 'MB'; }
function bytesOf(b64) { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }

/* 안드로이드 쪽에 일을 맡기고 결과를 기다린다 */
const Nat = window.RecNative;
const waits = {};
let cbN = 0;
function natCb(id, ok, v) { const w = waits[id]; if (!w) return; delete waits[id]; ok ? w[0](v) : w[1](new Error(v || '하지 못했습니다')); }
function call(name, ...args) { return new Promise((a, b) => { const id = 'c' + (++cbN); waits[id] = [a, b]; Nat[name](id, ...args); }); }
function prefGet(k, d) { try { const s = Nat.getPref(k); return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function prefSet(k, v) { try { Nat.setPref(k, JSON.stringify(v)); } catch (e) { toast('설정을 저장하지 못했습니다', { err: 1 }); } }

// 단추 그림의 모서리 너비를 화면 점에 딱 떨어지게 맞춘다. 화면 배율이 바뀌면 다시 맞춘다
function snapParts(d) {
  for (const n of [7, 8, 10, 13, 16, 17, 20, 27, 42]) document.documentElement.style.setProperty('--p' + n, (Math.round(n * d) + .01) / d + 'px');
}
snapParts(devicePixelRatio || 1);
addEventListener('resize', () => snapParts(devicePixelRatio || 1));
