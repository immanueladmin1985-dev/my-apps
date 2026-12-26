/* 캐릭터 만들기 화면: 사진 넣기 → (배경 다듬기) → 관절 맞추기 → 미리 보기. 모두 같은 창에서 바뀝니다. */
import { load, cut, fit, joints, facing, JOINTS } from './cutout.mjs';
import { build } from './doll.mjs';
import { stillReader } from './read.mjs';
import { BONES } from './solve.mjs';
import { Stage } from './stage.mjs';
import { open, names, still } from './model.mjs';
import { Box3 } from '../vendor/three/three.module.min.js';

const KIND = [['front', '앞모습', '필수'], ['side', '옆모습', '선택'], ['back', '뒷모습', '선택']];
const LABEL = Object.fromEntries(KIND.map(k => [k[0], k[1]])), NAME = Object.fromEntries(JOINTS);
const fresh = () => ({ id: null, name: '', front: null, side: null, back: null, left: true, at: null, auto: null, backAt: null, model: null });
let d = fresh(), step = 0, depth = 0, hooks = {}, busy = null, rd = null, built = null;
const reader = async () => rd || (rd = await stillReader());
const show = id => hooks.go(id);
const push = id => { depth++; history.pushState({ in: depth, mk: id }, ''); render(id); };
const nextFrame = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 30)));
const seg = (el, v) => $$('button', el).forEach(b => { const on = b.dataset.v === String(v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
const blobOf = c => new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('blob'))), 'image/png'));

export const Make = {
  get on() { return step !== 0; },
  init(h) { hooks = h; },
  /* 만들다 만 것이 있으면 이어서 합니다. */
  start() { if (d.id || d.model) { d = fresh(); built = null; } depth = 0; push('mk1'); },
  /* 3D 파일(VRM, GLB)을 엽니다. 뼈대를 알아보면 바로 미리 보기로, 아니면 관절 맞추기로 갑니다. */
  async file(f, c) {
    if (f.size > 2e8) { ask('<h2>파일이 너무 큽니다</h2><p>200MB보다 작은 파일로 줄여서 다시 골라 주세요.</p>', [{ label: '확인', cls: 'pri' }]); return; }
    try {
      const buf = await f.arrayBuffer(), m = await open(buf), e = fresh();
      Object.assign(e, { name: c ? c.name : (f.name || '').replace(/\.[^.]*$/, '').trim().slice(0, 12), id: c ? c.id : null });
      e.model = { blob: f, buf, scene: m.scene, yaw: 0, ready: !!(m.vrm || names(m.scene)) }; d = e; built = null; depth = 0;
      if (e.model.ready) { push('mk3'); return; }
      if (c) { e.model.yaw = c.yaw; e.at = c.at; } else { const g = still(m.scene, 0).children.reduce((b, x) => { x.geometry.computeBoundingBox(); return b.union(x.geometry.boundingBox); }, new Box3()); if (g.max.z - g.min.z > (g.max.x - g.min.x) * 1.15) e.model.yaw = Math.PI / 2; }
      front(); push('mk2');
    } catch (x) { console.error(x); ask(`<h2>3D 파일을 열지 못했습니다</h2><p>${esc(x.say || '파일이 깨졌거나 이 앱이 모르는 모양입니다. GLB나 VRM으로 다시 내보내 주세요.')}</p>`, [{ label: '확인', cls: 'pri' }]); }
  },
  async edit(c) {
    if (c.file) return Make.file(c.file, c);
    const e = fresh(); Object.assign(e, { id: c.id, name: c.name, left: c.left, at: c.at, backAt: c.backAt || null });
    try { for (const [k] of KIND) if (c[k]) { const s = await load(c[k], 4096); e[k] = { cut: s, src: null, pic: s }; } } catch (x) { console.warn(x); toast('캐릭터를 열지 못했습니다.', 'err'); return; }
    d = e; built = null; depth = 0; push('mk1');
  },
  /* 뒤로 가기로 돌아온 자리. 이 화면의 일이면 참을 돌려줍니다. */
  back(state) {
    if (!step) return false;
    quit(); if (state && state.mk && (state.mk === 'mk1' || d.front || d.model)) { depth = state.in; render(state.mk); return true; }
    step = 0; return false;
  }
};
const front = () => { d.front = { pic: Stage.photo(still(d.model.scene, d.model.yaw)) }; };
function quit() { if (step === 'mk3') Stage.hide(); if (step === 'mk2') loupe = null; }
function render(id) { step = id; show(id); if (id === 'mk1') slots(); if (id === 'mkb') brush(); if (id === 'mk2') dots(); if (id === 'mk3') look(); }

/* ---------- 사진 넣기 ---------- */
function slots() {
  const box = $('#mSlots');
  box.innerHTML = KIND.map(([k, n, s]) => {
    if (busy === k) return `<div class="slot"><span class="slot-p">배경을 지우는 중</span><b class="one">${n}</b></div>`;
    if (d[k]) return `<button class="slot has" data-k="${k}" aria-label="${n} 고치기"><span class="slot-p"></span><b class="one">${n}</b></button>`;
    return `<label class="slot"><span class="slot-p">${ic('image-plus')}<span>${s}</span></span><b class="one">${n}</b><input type="file" accept="image/*" class="hide-in" data-f="${k}" aria-label="${n} 고르기" ${busy ? 'disabled' : ''}></label>`;
  }).join('');
  $$('.slot.has', box).forEach(b => { $('.slot-p', b).append(copy(d[b.dataset.k].pic, 400)); b.onclick = () => { if (!busy) slot(b.dataset.k); }; });
  $$('[data-f]', box).forEach(i => { i.onchange = () => { const f = i.files[0]; if (f) put(i.dataset.f, f); }; });
  $('#mNext').disabled = !d.front || !!busy;
}
function copy(c, max) { const s = Math.min(1, max / Math.max(c.width, c.height)), o = document.createElement('canvas'); o.width = Math.max(1, Math.round(c.width * s)); o.height = Math.max(1, Math.round(c.height * s)); const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); return o; }
async function put(k, file) {
  busy = k; slots(); await nextFrame(); let r;
  try { r = await cut(await load(file), reader); } catch (e) {
    console.error(e); busy = null; slots();
    const net = !navigator.onLine || /fetch|import|40\d|50\d|network/i.test(String(e && e.message));
    ask(`<h2>사진을 읽지 못했습니다</h2><p>${net ? '필요한 파일을 받지 못했습니다. 인터넷을 확인하고 다시 골라 주세요.' : '다른 사진을 골라 주세요.'}</p>`, [{ label: '확인', cls: 'pri' }]); return;
  }
  busy = null;
  if (!r.figures.length) { slots(); toast('사진에서 캐릭터를 찾지 못했습니다. 다른 사진을 골라 주세요.', 'err'); return; }
  if (r.figures.length === 1) await set(k, r.figures[0]); else if (r.figures.length === 3 && !KIND.some(([o]) => o !== k && d[o])) await spread(k, r.figures); else await share(k, r.figures);
  slots();
  if (r.how === 'none') toast('배경을 지우지 못했습니다', 'err', { label: '다듬기', fn: () => { if (step === 'mk1' && d[k]) { work = k; push('mkb'); } } });
}
async function set(k, f) {
  const pic = fit(f.cut); if (!pic) return; d[k] = { cut: f.cut, src: f.src, pic }; built = null; if (k === 'front') d.at = d.auto = null;
  if (k === 'back') { d.backAt = null; busy = 'back'; slots(); await nextFrame(); try { const b = await joints(pic, await reader(), true); d.backAt = b && b.at; } catch (e) { console.warn(e); } busy = null; return; }
  if (k !== 'side') return;
  busy = 'side'; slots(); await nextFrame(); let v = null; try { v = await facing(pic, await reader()); } catch (e) { console.warn(e); } busy = null;
  if (v == null) v = await ask('<h2>어느 쪽을 보고 있나요?</h2>', [{ label: '왼쪽', val: true }, { label: '오른쪽', val: false }]);
  d.left = v !== false;
}
/* 셋이 나란한 그림: 폭이 가장 좁은 것이 옆모습, 남은 둘은 왼쪽부터 앞, 뒤로 넣습니다. */
async function spread(first, figs) {
  const thin = f => { const p = fit(f.cut); return p ? p.width : 1e9; }, w = figs.map(thin), side = w.indexOf(Math.min(...w)), rest = figs.filter((f, i) => i !== side);
  for (const [k, f] of [['front', rest[0]], ['side', figs[side]], ['back', rest[1]]]) { await set(k, f); if (step !== 'mk1') return; slots(); }
  toast('앞, 옆, 뒤로 나눠 넣었습니다', '', { label: '직접 고르기', fn: async () => { if (step !== 'mk1' || busy) return; for (const [k] of KIND) d[k] = null; d.at = d.auto = d.backAt = null; built = null; slots(); await share('front', figs); slots(); } });
}
/* 한 그림에 여럿이 있을 때: 앞, 옆, 뒤를 차례로 고릅니다. */
async function share(first, figs) {
  const left = figs.slice(), order = [first, ...KIND.map(k => k[0]).filter(k => k !== first && !d[k])];
  for (const k of order) {
    if (!left.some(Boolean)) break;
    const n = await new Promise(ok => {
      let done = false; const end = v => { if (done) return; done = true; Sheet.close(); ok(v); };
      Sheet.open(`${LABEL[k]} 고르기`, `<div class="figs">${left.map((f, i) => `<button data-i="${i}" ${f ? '' : 'disabled'} aria-label="${i + 1}번째 그림"></button>`).join('')}</div><button class="btn wide" data-no>${k === first ? '그만두기' : `${LABEL[k]} 없음`}</button>`, box => {
        $$('.figs button', box).forEach(b => { b.append(copy(figs[+b.dataset.i].cut, 260)); b.onclick = () => end(+b.dataset.i); });
        $('[data-no]', box).onclick = () => end(-1);
      });
      const cur = Sheet.cur, t = setInterval(() => { if (Sheet.cur !== cur) { clearInterval(t); end(-2); } }, 200);
    });
    if (n === -2 || (n === -1 && k === first) || step !== 'mk1') return;
    if (n >= 0) { const f = left[n]; left[n] = null; await set(k, f); slots(); }
  }
}
let work = null;
function slot(k) {
  Sheet.open(LABEL[k], `<button class="btn wide" data-a="fix">배경 다듬기</button>${k === 'side' ? '<div class="field"><span>보는 쪽</span><div class="seg" id="mFace"><button data-v="true">왼쪽</button><button data-v="false">오른쪽</button></div></div>' : ''}
    <label class="btn wide">다른 사진으로 바꾸기<input type="file" accept="image/*" class="hide-in"></label><button class="btn wide danger" data-a="out">빼기</button>`, box => {
    $('[data-a=fix]', box).onclick = () => { Sheet.close(); work = k; push('mkb'); };
    $('[data-a=out]', box).onclick = () => {
      Sheet.close(); const old = d[k], at = d.at, auto = d.auto; d[k] = null; built = null; if (k === 'front') d.at = d.auto = null; slots();
      toast(`${LABEL[k]}을 뺐습니다`, '', { label: '되돌리기', fn: () => { if (d[k]) return; d[k] = old; if (k === 'front') { d.at = at; d.auto = auto; } built = null; if (step === 'mk1') slots(); } });
    };
    $('input', box).onchange = e => { const f = e.target.files[0]; if (f) { Sheet.close(); put(k, f); } };
    const s = $('#mFace', box); if (s) { seg(s, d.left); s.onclick = e => { const b = e.target.closest('button'); if (b) { d.left = b.dataset.v === 'true'; built = null; seg(s, d.left); } }; }
  });
}
$('#mNext').onclick = () => push('mk2');
/* 그림 AI에 붙여 넣을 문구 복사. 복사가 막힌 브라우저에서는 문구를 보여 주고 직접 고르게 합니다. */
const promptSheet = () => Sheet.open('그림 프롬프트', `<textarea class="input say" id="mSay" readonly aria-label="프롬프트 문구"></textarea><button class="btn pri lg wide" id="mSayGo">${ic('copy')}<span class="one">복사하기</span></button>`, box => { $('#mSay', box).value = SHEET_PROMPT; $('#mSayGo', box).onclick = async () => { if (await copyText($('#mSay', box))) { Sheet.close(); toast('프롬프트를 복사했습니다'); } else { $('#mSay', box).focus(); $('#mSay', box).select(); toast('복사하지 못했습니다. 문구를 길게 눌러 복사해 주세요.', 'err'); } }; });
async function copyText(area) {
  try { await navigator.clipboard.writeText(SHEET_PROMPT); return true; } catch (e) { console.warn(e); }
  let t = area; if (!t) { t = document.createElement('textarea'); t.value = SHEET_PROMPT; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); }
  t.select(); t.setSelectionRange(0, SHEET_PROMPT.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { console.warn(e); } if (!area) t.remove(); return ok;
}
$('#mCopy').innerHTML = `${ic('copy')}<span class="one">그림 프롬프트 복사</span>`;
$('#mCopy').onclick = async () => { if (await copyText()) toast('프롬프트를 복사했습니다', '', { label: '문구 보기', fn: promptSheet }); else promptSheet(); };

/* ---------- 그림을 화면에 맞춰 놓고, 두 손가락으로 키우기 ---------- */
function board(cv, W, H, on) {
  const view = { s: 1, x: 0, y: 0 }, box = cv.parentElement, dpr = Math.min(devicePixelRatio || 1, 2), P = new Map(); let base = 1, two = null, one = null;
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); base = Math.min((w - 24) / W, (h - 24) / H); view.s = base; view.x = (w - W * base) / 2; view.y = (h - H * base) / 2; on.draw(); };
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, pic = p => [(p[0] - view.x) / view.s, (p[1] - view.y) / view.s];
  const grip = () => { const [a, b] = [...P.values()]; return { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, xy(e)); if (P.size === 1) { one = e.pointerId; on.down(pic(xy(e)), xy(e)); } else if (P.size === 2) { if (one != null) { on.cancel(); one = null; } const g = grip(); two = { g, s: view.s, at: pic(g.m) }; } };
  cv.onpointermove = e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, xy(e)); if (two && P.size === 2) { const g = grip(); view.s = clamp((two.s * g.l) / two.g.l, base, base * 8); view.x = g.m[0] - two.at[0] * view.s; view.y = g.m[1] - two.at[1] * view.s; if (view.s <= base * 1.01) { view.x = (box.clientWidth - W * base) / 2; view.y = (box.clientHeight - H * base) / 2; } on.draw(); } else if (e.pointerId === one) on.move(pic(xy(e)), xy(e)); };
  cv.onpointerup = cv.onpointercancel = e => { if (!P.delete(e.pointerId)) return; if (P.size < 2) two = null; if (e.pointerId === one) { one = null; on.up(); } };
  cv.onwheel = e => { e.preventDefault(); const p = xy(e), a = pic(p); view.s = clamp(view.s * Math.exp(-e.deltaY * 0.002), base, base * 8); view.x = p[0] - a[0] * view.s; view.y = p[1] - a[1] * view.s; if (view.s <= base * 1.01) { view.x = (box.clientWidth - W * base) / 2; view.y = (box.clientHeight - H * base) / 2; } on.draw(); };
  if (cv.ro) cv.ro.disconnect(); cv.ro = new ResizeObserver(size); cv.ro.observe(box);
  return { view, dpr, start(g) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.x, dpr * view.y); } };
}

/* ---------- 배경 다듬기 ---------- */
let wMode = 'cut', wSize = 20, wNow = null;
function brush() {
  const s = d[work], w = s.cut.width, h = s.cut.height, c = copy(s.cut, 1e5), g = c.getContext('2d', { willReadFrequently: true }), cv = $('#wC'), v = cv.getContext('2d'), undo = []; let last = null, keep = null, tip = null;
  if (!s.src) wMode = 'cut'; const again = $('[data-v=back]', $('#wMode')); again.disabled = !s.src; again.style.opacity = s.src ? '' : 0.4;
  const pat = s.src && g.createPattern(s.src, 'no-repeat');
  const draw = () => { b.start(v); if (s.src) { v.globalAlpha = wMode === 'back' ? 0.35 : 0.12; v.drawImage(s.src, 0, 0); v.globalAlpha = 1; } v.drawImage(c, 0, 0); if (tip) { v.beginPath(); v.arc(tip[0], tip[1], wSize / b.view.s, 0, 7); v.lineWidth = 2 / b.view.s; v.strokeStyle = '#fff'; v.stroke(); v.lineWidth = 1 / b.view.s; v.strokeStyle = '#111'; v.stroke(); } };
  const line = p => { g.globalCompositeOperation = wMode === 'cut' ? 'destination-out' : 'source-over'; g.strokeStyle = wMode === 'cut' ? '#000' : pat; g.lineWidth = (wSize * 2) / b.view.s; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...(last || p)); g.lineTo(p[0] + 0.01, p[1]); g.stroke(); last = tip = p; draw(); };
  const b = board(cv, w, h, {
    draw, down(p) { keep = copy(c, 1e5); line(p); }, move: line,
    up() { if (keep) { undo.push(keep); if (undo.length > 12) undo.shift(); } keep = last = tip = null; $('#wUndo').disabled = !undo.length; draw(); },
    cancel() { if (keep) back(keep); keep = last = tip = null; draw(); }
  });
  const back = k => { g.globalCompositeOperation = 'copy'; g.drawImage(k, 0, 0); g.globalCompositeOperation = 'source-over'; };
  wNow = { undo() { const k = undo.pop(); if (k) back(k); $('#wUndo').disabled = !undo.length; draw(); }, draw, done() { const pic = fit(c); if (!pic) { toast('남은 그림이 없습니다. 되돌린 뒤 다시 해 주세요.', 'err'); return; } const f = biggest(c); d[work] = { cut: f, src: s.src, pic: fit(f) }; built = null; if (work === 'front' && undo.length) d.at = d.auto = null; history.back(); } };
  $('#wUndo').disabled = true; seg($('#wMode'), wMode); seg($('#wSize'), wSize);
}
/* 지우고 남은 작은 조각은 버립니다. */
function biggest(c) {
  const w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, w, h), a = im.data, id = new Int32Array(w * h); let k = 0, best = 0, bk = 0;
  for (let s = 0; s < id.length; s++) { if (id[s] || a[s * 4 + 3] < 40) continue; k++; let n = 0; const q = [s]; id[s] = k; while (q.length) { const i = q.pop(), x = i % w; n++; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < id.length && !id[j] && a[j * 4 + 3] >= 40) { id[j] = k; q.push(j); } } if (n > best) { best = n; bk = k; } }
  for (let i = 0; i < id.length; i++) if (id[i] !== bk) a[i * 4 + 3] = 0; g.putImageData(im, 0, 0); return c;
}
$('#wUndo').onclick = () => wNow.undo(); $('#wOk').onclick = () => wNow.done();
$('#wMode').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) { wMode = b.dataset.v; seg($('#wMode'), wMode); wNow.draw(); } };
$('#wSize').onclick = e => { const b = e.target.closest('button'); if (b) { wSize = +b.dataset.v; seg($('#wSize'), wSize); } };

/* ---------- 관절 맞추기 ---------- */
const LINK = [['neck', 'lSh'], ['neck', 'rSh'], ['lSh', 'lEl'], ['lEl', 'lWr'], ['rSh', 'rEl'], ['rEl', 'rWr'], ['lSh', 'lHip'], ['rSh', 'rHip'], ['lHip', 'rHip'], ['lHip', 'lKn'], ['lKn', 'lAn'], ['rHip', 'rKn'], ['rKn', 'rAn']];
let loupe = null, jNow = null;
async function dots() {
  const pic = d.front.pic, cv = $('#jC'), g = cv.getContext('2d'), msg = $('#jMsg'), ok = $('#jOk'), ac = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim(); let pick = null, off = null; loupe = null; $('#jTurn').hidden = !d.model;
  const skel = (s, big) => {
    if (!d.at) return; g.lineWidth = 3 / s; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineCap = 'round';
    for (const p of [0, 1]) { if (p) { g.lineWidth = 1.5 / s; g.strokeStyle = ac; } for (const [a, b] of LINK) { g.beginPath(); g.moveTo(...d.at[a]); g.lineTo(...d.at[b]); g.stroke(); } }
    for (const [k] of JOINTS) { g.beginPath(); g.arc(...d.at[k], (k === pick ? 11 : 8) / s, 0, 7); g.fillStyle = big && k === pick ? 'rgba(255,255,255,.4)' : k === pick ? '#fff' : ac; g.fill(); g.lineWidth = 2.5 / s; g.strokeStyle = k === pick ? ac : '#fff'; g.stroke(); }
  };
  const draw = () => {
    b.start(g); g.drawImage(pic, 0, 0); skel(b.view.s);
    if (!pick) return;
    /* 손가락에 가린 자리를 돋보기로 보여 줍니다. */
    const p = d.at[pick], R = 64, W = cv.width / b.dpr, sx = p[0] * b.view.s + b.view.x, sy = p[1] * b.view.s + b.view.y, z = b.view.s * 2.4, cx = sx < W / 2 && sy < 200 ? W - R - 12 : R + 12, cy = R + 12;
    g.save(); g.setTransform(b.dpr, 0, 0, b.dpr, 0, 0); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = '#e9e9e4'; g.fill(); g.clip(); g.translate(cx - p[0] * z, cy - p[1] * z); g.scale(z, z); g.drawImage(pic, 0, 0); skel(z, true); g.restore();
    g.setTransform(b.dpr, 0, 0, b.dpr, 0, 0); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
  };
  const tell = () => { msg.textContent = pick ? NAME[pick] : d.at ? (d.found === false ? '점을 끌어서 관절 자리에 맞춰 주세요.' : '점이 어긋난 곳만 끌어서 맞춰 주세요.') : '관절을 찾는 중'; };
  const b = board(cv, pic.width, pic.height, {
    draw,
    down(p) { if (!d.at) return; let m = 34 / b.view.s; for (const [k] of JOINTS) { const l = Math.hypot(d.at[k][0] - p[0], d.at[k][1] - p[1]); if (l < m) { m = l; pick = k; } } if (pick) off = [d.at[pick][0] - p[0], d.at[pick][1] - p[1]]; tell(); draw(); },
    move(p) { if (!pick) return; d.at[pick] = [clamp(p[0] + off[0], 0, pic.width), clamp(p[1] + off[1], 0, pic.height)]; built = null; draw(); },
    up() { pick = null; tell(); draw(); }, cancel() { pick = null; tell(); draw(); }
  });
  const find = async () => {
    if (!d.auto) { d.at = null; ok.disabled = true; tell(); draw(); await nextFrame(); let r = null; try { r = await reader(); } catch (e) { console.warn(e); } const f = await joints(pic, r); if (step !== 'mk2') return; d.auto = f.at; d.found = f.found; }
    d.at = JSON.parse(JSON.stringify(d.auto)); built = null; ok.disabled = false; tell(); draw();
  };
  jNow = { find }; ok.disabled = !d.at; tell(); if (!d.at) await find();
}
$('#jTurn').onclick = async () => { d.model.yaw = (d.model.yaw + Math.PI / 2) % (Math.PI * 2); d.at = d.auto = null; built = null; front(); await dots(); };
$('#jAuto').onclick = () => jNow && jNow.find(); $('#jOk').onclick = () => push('mk3');

/* ---------- 미리 보기 ---------- */
/* 팔 들기, 흔들기, 앉았다 일어나기, 걷기로 이어지는 시험 동작 */
function demo() {
  const fps = 30, n = 240, B = BONES.length, q = new Float32Array(n * B * 4), x = new Float32Array(n), up = new Float32Array(n), ease = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, bump = (t, a, b, c, e) => ease(t, a, b) * (1 - ease(t, c, e));
  for (let i = 0; i < n; i++) {
    const t = i / fps, set = (b, X, Y, Z) => { const c1 = Math.cos(X / 2), s1 = Math.sin(X / 2), c2 = Math.cos(Y / 2), s2 = Math.sin(Y / 2), c3 = Math.cos(Z / 2), s3 = Math.sin(Z / 2), o = (i * B + BONES.indexOf(b)) * 4; q[o] = s1 * c2 * c3 + c1 * s2 * s3; q[o + 1] = c1 * s2 * c3 - s1 * c2 * s3; q[o + 2] = c1 * c2 * s3 + s1 * s2 * c3; q[o + 3] = c1 * c2 * c3 - s1 * s2 * s3; };
    for (let b = 0; b < B; b++) q[(i * B + b) * 4 + 3] = 1;
    const wave = bump(t, 0.4, 1, 2.2, 2.8), both = bump(t, 2.8, 3.4, 4.2, 4.8), sit = bump(t, 3.2, 3.8, 4.1, 4.8), walk = bump(t, 4.9, 5.3, 7.2, 7.8), ph = t * 5.2, sw = Math.sin(ph) * walk;
    const down = 1.15;
    set('leftUpperArm', 0, -sw * 0.5, -down + (down + 0.7) * wave + (down + 0.5) * both); set('rightUpperArm', 0, -sw * 0.5, down - (down + 0.5) * both);
    set('leftLowerArm', 0, -0.25 - walk * 0.3, (0.75 + Math.sin(t * 9) * 0.35) * wave + 0.5 * both); set('rightLowerArm', 0, 0.25 + walk * 0.3, -0.5 * both);
    const lift = s => Math.max(0, Math.sin(ph + (s > 0 ? 0 : Math.PI))) * walk;
    for (const [s, k] of [['left', 1], ['right', -1]]) { set(s + 'UpperLeg', -lift(k) * 0.75 - sit * 0.8, 0, k * sit * 0.14); set(s + 'LowerLeg', lift(k) * 0.95 + sit * 1.35, 0, 0); set(s + 'Foot', -sit * 0.5, 0, 0); }
    set('hips', sit * 0.06, sw * 0.08, 0); set('spine', sit * 0.12, -sw * 0.08, Math.sin(t * 1.6) * 0.03); set('head', 0, Math.sin(t * 1.3) * 0.18, wave * 0.08);
  }
  return { fps, n, q, x, up, face: new Float32Array(n * 5), legs: true, hands: 1, body: 1 };
}
let clip = null;
async function look() {
  const box = $('#lStage'), wait = document.createElement('p'); $$('.wait', box).forEach(e => e.remove()); wait.className = 'wait dim'; wait.textContent = '캐릭터를 만드는 중'; box.append(wait); $('#lOk').disabled = true; seg($('#lYaw'), 0); await nextFrame();
  $('#lFix').hidden = !!(d.model && d.model.ready); $('#lYaw').parentElement.classList.toggle('solo', $('#lFix').hidden);
  try { if (!built) { built = d.model ? { buf: d.model.buf, at: d.model.ready ? null : d.at, yaw: d.model.yaw, width: d.front && d.front.pic.width } : build({ front: d.front.pic, side: d.side && d.side.pic, back: d.back && d.back.pic, joints: d.at, backJoints: d.backAt, sideLeft: d.left }); Stage.drop('draft'); } await Stage.use('draft'); }
  catch (e) { console.error(e); built = null; wait.textContent = d.model && d.model.ready ? '이 파일은 움직이지 못했습니다.' : '캐릭터를 만들지 못했습니다. 관절 자리를 다시 맞춰 주세요.'; return; }
  if (step !== 'mk3') return; wait.remove();
  let t = 0; Stage.clock = dt => { t = (t + dt) % ((clip.n - 1) / clip.fps); return t; }; Stage.onTurn = () => seg($('#lYaw'), ''); Stage.show(box, clip = clip || demo()); Stage.canvas.setAttribute('aria-label', '만든 캐릭터'); $('#lOk').disabled = false;
}
$('#lYaw').onclick = e => { const b = e.target.closest('button'); if (b) { Stage.view(+b.dataset.v); seg($('#lYaw'), b.dataset.v); } };
$('#lFix').onclick = () => history.back();
$('#lOk').onclick = async () => {
  const name = await askText('캐릭터 이름', d.name || '내 캐릭터', { max: 12, ok: '저장' }); if (!name) return;
  try {
    const c = { id: d.id || 'c' + uid(), name, made: Date.now(), left: d.left, at: d.at, backAt: d.backAt, thumb: d.model ? Stage.face(160) : head() };
    if (d.model) Object.assign(c, { file: d.model.blob, yaw: d.model.yaw, width: d.front && d.front.pic.width }); else for (const [k] of KIND) c[k] = d[k] ? await blobOf(d[k].pic) : null;
    await Store.putChar(c); Stage.drop(c.id); S.who = c.id; saveS();
  } catch (e) { console.error(e); toast('저장 공간이 모자라 저장하지 못했습니다.', 'err'); return; }
  const n = depth; quit(); step = 0; d = fresh(); built = null; Stage.drop('draft'); history.go(-n); toast('저장했습니다. 이제 영상을 골라 주세요.');
};
function head() { const p = d.front.pic, o = document.createElement('canvas'), s = Math.min(p.width, p.height * 0.5); o.width = o.height = 160; o.getContext('2d').drawImage(p, clamp(d.at.neck[0] - s / 2, 0, p.width - s), 0, s, s, 0, 0, 160, 160); return o.toDataURL('image/png'); }
/* 저장된 캐릭터(또는 만들고 있는 것)를 무대에 올릴 자료로 바꿉니다. */
Stage.source = async id => {
  if (id === 'draft') return built;
  const c = await Store.char(id); if (!c) throw new Error('no character ' + id);
  if (c.file) return { buf: await c.file.arrayBuffer(), at: c.at, yaw: c.yaw, width: c.width };
  const g = async b => (b ? load(b, 4096) : null); return build({ front: await g(c.front), side: await g(c.side), back: await g(c.back), joints: c.at, backJoints: c.backAt || null, sideLeft: c.left });
};
$$('[data-back]').forEach(b => { b.innerHTML = ic('chevron-left'); b.onclick = () => history.back(); });
$('#wUndo').innerHTML = ic('undo-2'); $('#jAuto').innerHTML = ic('rotate-ccw'); $('#jTurn').innerHTML = ic('rotate-3d');
