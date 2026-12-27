/* 캐릭터 만들기 화면: 사진 넣기 → (배경 다듬기) → 관절 맞추기 → 미리 보기. 모두 같은 창에서 바뀝니다. */
import { load, cut, fit, joints, facing, JOINTS } from './cutout.mjs';
import { build } from './doll.mjs';
import { handsOf } from './dollview.mjs';
import { fitFaces } from './faces.mjs';
import { stillReader } from './read.mjs';
import { BONES } from './solve.mjs';
import { Stage } from './stage.mjs';
import { open, names, still } from './model.mjs';
import { PARTS, RANGE, PLAIN, figureOf } from './shape.mjs';
import { Box3 } from '../vendor/three/three.module.min.js';

const KIND = [['front', '앞모습', '필수'], ['side', '옆모습', '선택'], ['back', '뒷모습', '선택']];
const LABEL = Object.fromEntries(KIND.map(k => [k[0], k[1]])), NAME = Object.fromEntries(JOINTS);
const fresh = () => ({ id: null, name: '', front: null, side: null, back: null, left: true, at: null, auto: null, backAt: null, model: null, face: null, hands: null, sex: '', more: {}, figure: { ...PLAIN } });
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
  /* to 에 mk3 을 주면 사진과 관절은 그대로 두고 체형만 바꾸러 바로 갑니다. */
  async edit(c, to = 'mk1') {
    if (c.file) return Make.file(c.file, c);
    const e = fresh(); Object.assign(e, { id: c.id, name: c.name, left: c.left, at: c.at, backAt: c.backAt || null, hands: c.hands === undefined ? null : c.hands, sex: c.sex || '', more: c.more || {}, figure: figureOf(c.figure) });
    try { for (const [k] of KIND) if (c[k]) { const s = await load(c[k], 4096); e[k] = { cut: s, src: null, pic: s }; } if (c.face) e.face = { list: null, sheet: c.face.sheet, pic: await load(c.face.sheet, 3000), fit: await openFace(c.face) }; } catch (x) { console.warn(x); toast('캐릭터를 열지 못했습니다.', 'err'); return; }
    d = e; built = null; depth = 0; push(to);
  },
  /* 뒤로 가기로 돌아온 자리. 이 화면의 일이면 참을 돌려줍니다. */
  back(state) {
    if (!step) return false;
    quit(); if (state && state.mk && (state.mk === 'mk1' || d.front || d.model)) { depth = state.in; render(state.mk); return true; }
    step = 0; return false;
  }
};
const front = () => { d.front = { pic: Stage.photo(still(d.model.scene, d.model.yaw)) }; };
/* 저장한 표정: 맞춰 둔 그림(map, mask)과 자리. sheet 는 앞모습을 바꿨을 때 다시 맞추려고 함께 둡니다. */
const openFace = async f => (f ? { map: await load(f.map, 4096), mask: await load(f.mask, 4096), box: f.box, size: f.size } : null);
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
  const f = $('#mFaces'); f.innerHTML = busy === 'face' ? '<div class="slot long"><span class="slot-p">표정을 나누는 중</span></div>' : d.face ? '<button class="slot has long" aria-label="표정 그림 고치기"><span class="slot-p"></span></button>'
    : `<label class="slot long"><span class="slot-p">${ic('image-plus')}<span>표정 그림 넣기 (선택)</span></span><input type="file" accept="image/*" class="hide-in" aria-label="표정 그림 고르기" ${busy ? 'disabled' : ''}></label>`;
  const has = $('.slot.has', f), inp = $('input', f); if (has) { $('.slot-p', has).append(copy(d.face.pic, 900)); has.onclick = () => { if (!busy) faceSheet(); }; } if (inp) inp.onchange = () => { if (inp.files[0]) putFace(inp.files[0]); };
  $('#mNext').disabled = !d.front || !!busy;
}
/* 표정 그림: 얼굴 여섯을 찾아 순서대로 둡니다. 두 줄로 그려졌으면 윗줄부터 봅니다. */
async function sheetFaces(src) {
  const r = await cut(src, reader), f = r.figures; if (f.length === 6) {
    const mid = x => (x.top + x.bottom) / 2, tall = Math.max(...f.map(x => x.bottom - x.top)), ys = f.map(mid).sort((a, b) => a - b); if (ys[5] - ys[0] > tall * 0.6) { const line = (ys[0] + ys[5]) / 2, up = f.filter(x => mid(x) < line); if (up.length === 3) return [...up, ...f.filter(x => mid(x) >= line)].map(x => x.cut); }
    return f.map(x => x.cut);
  }
  /* 머리끼리 닿았거나 조각이 떨어져 나간 그림은 그림이 찬 자리를 여섯 칸(한 줄 또는 두 줄)으로 똑같이 나눕니다. */
  const D = r.whole.getContext('2d').getImageData(0, 0, src.width, src.height).data; let x0 = src.width, y0 = src.height, x1 = 0, y1 = 0; for (let y = 0; y < src.height; y += 2) for (let x = 0; x < src.width; x += 2) if (D[(y * src.width + x) * 4 + 3] > 127) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ratio = (x1 - x0) / (y1 - y0 || 1); if (r.how === 'none' || !(ratio > 0.9)) return null; const col = ratio > 2.4 ? 6 : 3, w = (x1 - x0 + 2) / col, h = (y1 - y0 + 2) / (6 / col);
  return Array.from({ length: 6 }, (_, i) => { const o = document.createElement('canvas'); o.width = Math.round(w); o.height = Math.round(h); o.getContext('2d').drawImage(r.whole, -x0 - (i % col) * w, -y0 - Math.floor(i / col) * h); return o; });
}
async function putFace(file) {
  busy = 'face'; slots(); await nextFrame(); let list = null, pic = null;
  try { pic = await load(file, 3000); list = await sheetFaces(pic); } catch (e) { console.error(e); }
  busy = null; if (step !== 'mk1') return; if (list) { d.face = { list, sheet: null, pic, fit: null }; built = null; } slots();
  if (!list) ask('<h2>얼굴 여섯 개를 찾지 못했습니다</h2><p>같은 캐릭터의 얼굴 여섯 개가 한 줄로, 서로 떨어져 그려진 그림을 넣어 주세요.</p>', [{ label: '확인', cls: 'pri' }]);
}
function faceSheet() {
  Sheet.open('표정 그림', '<label class="btn wide">다른 그림으로 바꾸기<input type="file" accept="image/*" class="hide-in"></label><button class="btn wide danger" data-a="out">빼기</button>', box => {
    $('[data-a=out]', box).onclick = () => { Sheet.close(); const old = d.face; d.face = null; built = null; slots(); toast('표정 그림을 뺐습니다', '', { label: '되돌리기', fn: () => { if (!d.face) { d.face = old; built = null; if (step === 'mk1') slots(); } } }); };
    $('input', box).onchange = e => { const f = e.target.files[0]; if (f) { Sheet.close(); putFace(f); } };
  });
}
/* 앞모습의 얼굴 자리에 표정을 맞춥니다. */
async function match() {
  const f = d.face; if (!f || f.fit) return true;
  if (!f.list) f.list = await sheetFaces(f.pic); f.fit = f.list && (await fitFaces(d.front.pic, d.at.neck, f.list)); return !!f.fit;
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
  const pic = fit(f.cut); if (!pic) return; d[k] = { cut: f.cut, src: f.src, pic }; built = null; if (k === 'front') { d.at = d.auto = null; d.more = {}; if (d.face) d.face.fit = null; }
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
  toast('앞, 옆, 뒤로 나눠 넣었습니다', '', { label: '직접 고르기', fn: async () => { if (step !== 'mk1' || busy) return; for (const [k] of KIND) d[k] = null; d.at = d.auto = d.backAt = null; d.more = {}; built = null; slots(); await share('front', figs); slots(); } });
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
      Sheet.close(); const old = d[k], at = d.at, auto = d.auto, more = d.more; d[k] = null; built = null; if (k === 'front') { d.at = d.auto = null; d.more = {}; } slots();
      toast(`${LABEL[k]}을 뺐습니다`, '', { label: '되돌리기', fn: () => { if (d[k]) return; d[k] = old; if (k === 'front') { d.at = at; d.auto = auto; d.more = more; } built = null; if (step === 'mk1') slots(); } });
    };
    $('input', box).onchange = e => { const f = e.target.files[0]; if (f) { Sheet.close(); put(k, f); } };
    const s = $('#mFace', box); if (s) { seg(s, d.left); s.onclick = e => { const b = e.target.closest('button'); if (b) { d.left = b.dataset.v === 'true'; built = null; seg(s, d.left); } }; }
  });
}
$('#mNext').onclick = () => push('mk2');
/* 그림 AI에 붙여 넣을 문구 복사. 복사가 막힌 브라우저에서는 문구를 보여 주고 직접 고르게 합니다. */
const promptSheet = text => Sheet.open('그림 프롬프트', `<textarea class="input say" id="mSay" readonly aria-label="프롬프트 문구"></textarea><button class="btn pri lg wide" id="mSayGo">${ic('copy')}<span class="one">복사하기</span></button>`, box => { $('#mSay', box).value = text; $('#mSayGo', box).onclick = async () => { if (await copyText(text, $('#mSay', box))) { Sheet.close(); toast('프롬프트를 복사했습니다'); } else { $('#mSay', box).focus(); $('#mSay', box).select(); toast('복사하지 못했습니다. 문구를 길게 눌러 복사해 주세요.', 'err'); } }; });
async function copyText(text, area) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { console.warn(e); }
  let t = area; if (!t) { t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); }
  t.select(); t.setSelectionRange(0, text.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { console.warn(e); } if (!area) t.remove(); return ok;
}
for (const [id, name, text] of [['#mCopy', '그림 프롬프트 복사', SHEET_PROMPT], ['#mFCopy', '표정 프롬프트 복사', FACE_PROMPT]]) {
  $(id).innerHTML = `${ic('copy')}<span class="one">${name}</span>`;
  $(id).onclick = async () => { if (await copyText(text)) toast('프롬프트를 복사했습니다', '', { label: '문구 보기', fn: () => promptSheet(text) }); else promptSheet(text); };
}

/* ---------- 그림을 화면에 맞춰 놓고, 두 손가락으로 키우기 ---------- */
function board(cv, W, H, on) {
  const view = { s: 1, x: 0, y: 0 }, box = cv.parentElement, dpr = Math.min(devicePixelRatio || 1, 2), P = new Map(); let base = 1, two = null, one = null;
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); base = Math.min((w - 24) / W, (h - 24) / H); view.s = base; view.x = (w - W * base) / 2; view.y = (h - H * base) / 2; if (on.home) on.home(view, base, w, h); on.draw(); };
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, pic = p => [(p[0] - view.x) / view.s, (p[1] - view.y) / view.s];
  const grip = () => { const [a, b] = [...P.values()]; return { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, xy(e)); if (P.size === 1) { one = e.pointerId; on.down(pic(xy(e)), xy(e)); } else if (P.size === 2) { if (one != null) { on.cancel(); one = null; } const g = grip(); two = { g, s: view.s, at: pic(g.m) }; } };
  cv.onpointermove = e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, xy(e)); if (two && P.size === 2) { const g = grip(); view.s = clamp((two.s * g.l) / two.g.l, base, base * 8); view.x = g.m[0] - two.at[0] * view.s; view.y = g.m[1] - two.at[1] * view.s; if (view.s <= base * 1.01) { view.x = (box.clientWidth - W * base) / 2; view.y = (box.clientHeight - H * base) / 2; } on.draw(); } else if (e.pointerId === one) on.move(pic(xy(e)), xy(e)); };
  cv.onpointerup = cv.onpointercancel = e => { if (!P.delete(e.pointerId)) return; if (P.size < 2) two = null; if (e.pointerId === one) { one = null; on.up(); } };
  cv.onwheel = e => { e.preventDefault(); const p = xy(e), a = pic(p); view.s = clamp(view.s * Math.exp(-e.deltaY * 0.002), base, base * 8); view.x = p[0] - a[0] * view.s; view.y = p[1] - a[1] * view.s; if (view.s <= base * 1.01) { view.x = (box.clientWidth - W * base) / 2; view.y = (box.clientHeight - H * base) / 2; } on.draw(); };
  if (cv.ro) cv.ro.disconnect(); cv.ro = new ResizeObserver(size); cv.ro.observe(box);
  return { view, size, dpr, start(g) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.setTransform(dpr * view.s, 0, 0, dpr * view.s, dpr * view.x, dpr * view.y); } };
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
  wNow = { undo() { const k = undo.pop(); if (k) back(k); $('#wUndo').disabled = !undo.length; draw(); }, draw, done() { const pic = fit(c); if (!pic) { toast('남은 그림이 없습니다. 되돌린 뒤 다시 해 주세요.', 'err'); return; } const f = biggest(c); d[work] = { cut: f, src: s.src, pic: fit(f) }; built = null; if (work === 'front' && undo.length) { d.at = d.auto = null; d.more = {}; if (d.face) d.face.fit = null; } history.back(); } };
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
/* 골반을 더 자세히: 짚지 않으면 관절에서 어림잡은 자리에 흐리게 보여 주고, 끌어서 옮긴 것만 씁니다(d.more). */
const MORE = [['waist', '허리'], ['lOut', '엉덩이 바깥'], ['rOut', '엉덩이 바깥']], MLINK = [['waist', 'lHip'], ['waist', 'rHip'], ['lHip', 'lOut'], ['rHip', 'rOut']];
const mid2 = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function guessMore() {
  const p = d.front.pic, a = d.at, hip = mid2(a.lHip, a.rHip), o = { waist: mid2(hip, a.neck, 0.45) }, half = Math.abs(a.lHip[0] - a.rHip[0]) / 2, y = Math.round(clamp(hip[1], 0, p.height - 1)), row = p.getContext('2d', { willReadFrequently: true }).getImageData(0, y, p.width, 1).data;
  for (const s of ['l', 'r']) { const g = Math.sign(a[s + 'Hip'][0] - hip[0]) || 1, most = half * 3; let k = half; while (k < most && row[clamp(Math.round(hip[0] + g * k), 0, p.width - 1) * 4 + 3] > 127) k++; o[s + 'Out'] = [hip[0] + g * Math.max(half * 1.2, k - 8), hip[1]]; }
  return o;
}
/* 가슴 범위: 왼쪽과 오른쪽 동그라미 [x, y, 너비 반, 높이 반] */
function guessChest() { const a = d.at, w = Math.abs(a.lSh[0] - a.rSh[0]), y = (a.lSh[1] + a.rSh[1]) / 2, h = (a.lHip[1] + a.rHip[1]) / 2 - y, g = Math.sign(a.lSh[0] - a.rSh[0]) || 1; return { l: [a.neck[0] + g * w * 0.28, y + h * 0.26, w * 0.28, w * 0.28], r: [a.neck[0] - g * w * 0.28, y + h * 0.26, w * 0.28, w * 0.28] }; }
let loupe = null, jNow = null, jMode = 'at';
async function dots() {
  const pic = d.front.pic, cv = $('#jC'), g = cv.getContext('2d'), msg = $('#jMsg'), ok = $('#jOk'), ac = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim(); let pick = null, off = null, hold = null; loupe = null; $('#jTurn').hidden = !d.model; const can = !d.model && !!d.side && d.sex !== 'm'; $('#jMode').hidden = !can; if (!can) jMode = 'at';
  const extra = d.model ? [] : MORE, at = k => d.at[k] || d.more[k] || (guess = guess || guessMore())[k], rings = () => d.more.chest || guessChest(); let guess = null;
  const grip1 = (e, g) => [e[0] + g * e[2] * 0.707, e[1] + e[3] * 0.707], outer = c => Math.sign(c.l[0] - c.r[0]) || 1;
  const chest = s => {
    const c = rings(), mine = !!d.more.chest, o = outer(c); g.lineCap = 'round';
    for (const [k, w] of [['l', o], ['r', -o]]) { const e = c[k], h = grip1(e, w); for (const [lw, col] of [[4.5, 'rgba(255,255,255,.9)'], [2, ac]]) { g.lineWidth = lw / s; g.strokeStyle = col; g.setLineDash(mine ? [] : [7 / s, 7 / s]); g.beginPath(); g.ellipse(e[0], e[1], e[2], e[3], 0, 0, 7); g.stroke(); } g.setLineDash([]); g.beginPath(); g.arc(h[0], h[1], 9 / s, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3 / s; g.strokeStyle = ac; g.stroke(); }
  };
  const skel = (s, big) => {
    if (!d.at) return; if (jMode === 'chest') { chest(s); return; } g.lineWidth = 3 / s; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineCap = 'round';
    for (const p of [0, 1]) { if (p) { g.lineWidth = 1.5 / s; g.strokeStyle = ac; } for (const [a, b] of extra.length ? [...LINK, ...MLINK] : LINK) { g.beginPath(); g.moveTo(...at(a)); g.lineTo(...at(b)); g.stroke(); } }
    for (const [k] of extra) if (k !== pick && !d.more[k]) { g.beginPath(); g.arc(...at(k), 7 / s, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.5 / s; g.strokeStyle = ac; g.stroke(); }
    for (const [k] of [...JOINTS, ...extra.filter(([k]) => k === pick || d.more[k])]) { g.beginPath(); g.arc(...at(k), (k === pick ? 11 : 8) / s, 0, 7); g.fillStyle = big && k === pick ? 'rgba(255,255,255,.4)' : k === pick ? '#fff' : ac; g.fill(); g.lineWidth = 2.5 / s; g.strokeStyle = k === pick ? ac : '#fff'; g.stroke(); }
  };
  const draw = () => {
    b.start(g); g.drawImage(pic, 0, 0); skel(b.view.s);
    if (!pick) return;
    /* 손가락에 가린 자리를 돋보기로 보여 줍니다. */
    const p = at(pick), R = 64, W = cv.width / b.dpr, sx = p[0] * b.view.s + b.view.x, sy = p[1] * b.view.s + b.view.y, z = b.view.s * 2.4, cx = sx < W / 2 && sy < 200 ? W - R - 12 : R + 12, cy = R + 12;
    g.save(); g.setTransform(b.dpr, 0, 0, b.dpr, 0, 0); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = '#e9e9e4'; g.fill(); g.clip(); g.translate(cx - p[0] * z, cy - p[1] * z); g.scale(z, z); g.drawImage(pic, 0, 0); skel(z, true); g.restore();
    g.setTransform(b.dpr, 0, 0, b.dpr, 0, 0); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
  };
  const tell = () => { seg($('#jMode'), jMode); $('#jNote').hidden = jMode !== 'chest'; msg.textContent = d.at && jMode === 'chest' ? '동그라미를 가슴에 맞춰 주세요.' : pick ? NAME[pick] || MORE.find(([k]) => k === pick)[1] : d.at ? (d.found === false ? '점을 끌어서 관절 자리에 맞춰 주세요.' : '점이 어긋난 곳만 끌어서 맞춰 주세요.') : '관절을 찾는 중'; };
  const b = board(cv, pic.width, pic.height, {
    draw,
    /* 가슴 범위를 맞출 때는 윗몸을 크게 봅니다. */
    home(v, base, w, h) { if (jMode !== 'chest' || !d.at) return; const c = rings(), x = (c.l[0] + c.r[0]) / 2, y = (c.l[1] + c.r[1]) / 2, half = Math.abs(c.l[0] - c.r[0]) / 2 + c.l[2]; v.s = clamp(Math.min(w / (half * 4), h / (c.l[3] * 6)), base, base * 4); v.x = w / 2 - x * v.s; v.y = h / 2 - y * v.s; },
    down(p) {
      if (!d.at) return; let m = 34 / b.view.s;
      if (jMode === 'chest') {
        /* 흰 점은 크기, 동그라미 안은 자리입니다. 두 동그라미는 거울처럼 함께 움직이고, 둘이 겹친 가운데를 끌면 같이 옮겨집니다. */
        const c = JSON.parse(JSON.stringify(rings())), o = outer(c), inn = k => Math.hypot((p[0] - c[k][0]) / c[k][2], (p[1] - c[k][1]) / c[k][3]); hold = null;
        for (const [k, w] of [['l', o], ['r', -o]]) { const h = grip1(c[k], w), l = Math.hypot(h[0] - p[0], h[1] - p[1]); if (l < m) { m = l; hold = { k, w, how: 'size', c, p }; } }
        if (!hold) { const a = inn('l'), z = inn('r'); if (Math.min(a, z) < 1.12) hold = { k: a < z ? 'l' : 'r', how: a < 1 && z < 1 ? 'both' : 'move', c, p }; } return;
      }
      for (const [k] of [...JOINTS, ...extra]) { const q = at(k), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < m) { m = l; pick = k; } } if (pick) off = [at(pick)[0] - p[0], at(pick)[1] - p[1]]; tell(); draw();
    },
    move(p) {
      if (hold) {
        const { k, how, c, w } = hold, z = k === 'l' ? 'r' : 'l', dx = p[0] - hold.p[0], dy = p[1] - hold.p[1], n = { l: [...c.l], r: [...c.r] }, H = pic.height;
        if (how === 'size') { const rx = clamp(c[k][2] + (dx * w) / 0.707, H * 0.02, H * 0.2), ry = clamp(c[k][3] + dy / 0.707, H * 0.02, H * 0.2); for (const s of ['l', 'r']) { n[s][2] = rx; n[s][3] = ry; } }
        else { n[k][0] += dx; n[z][0] += how === 'both' ? dx : -dx; for (const s of ['l', 'r']) n[s][1] = clamp(c[s][1] + dy, 0, H); if ((n.l[0] - n.r[0]) * (c.l[0] - c.r[0]) <= 0) return; }
        d.more = { ...d.more, chest: n }; built = null; draw(); return;
      }
      if (!pick) return; const q = [clamp(p[0] + off[0], 0, pic.width), clamp(p[1] + off[1], 0, pic.height)]; built = null; guess = null;
      /* 엉덩이 바깥은 두 점을 함께 쓰므로, 하나를 옮기면 다른 쪽도 지금 자리로 정해 둡니다. */
      if (d.at[pick]) d.at[pick] = q; else { const z = { lOut: 'rOut', rOut: 'lOut' }[pick]; d.more = { ...d.more, ...(z ? { [z]: at(z) } : {}), [pick]: q }; } draw();
    },
    up() { pick = hold = null; tell(); draw(); }, cancel() { pick = hold = null; tell(); draw(); }
  });
  const find = async () => {
    if (!d.auto) { d.at = null; ok.disabled = true; tell(); draw(); await nextFrame(); let r = null; try { r = await reader(); } catch (e) { console.warn(e); } const f = await joints(pic, r); if (step !== 'mk2') return; d.auto = f.at; d.found = f.found; }
    d.at = JSON.parse(JSON.stringify(d.auto)); guess = null; d.more = d.more.chest ? { chest: d.more.chest } : {}; built = null; ok.disabled = false; tell(); draw();
  };
  const mode = v => { jMode = v; pick = hold = null; tell(); b.size(); }, plain = () => { if (jMode === 'chest') { const { chest: _, ...o } = d.more; d.more = o; built = null; draw(); } else find(); };
  jNow = { find: plain, mode }; ok.disabled = !d.at; tell(); if (!d.at) await find();
}
$('#jTurn').onclick = async () => { d.model.yaw = (d.model.yaw + Math.PI / 2) % (Math.PI * 2); d.at = d.auto = null; built = null; front(); await dots(); };
$('#jAuto').onclick = () => jNow && jNow.find(); $('#jOk').onclick = () => push('mk3'); $('#jMode').onclick = e => { const b = e.target.closest('button'); if (b && jNow && d.at) jNow.mode(b.dataset.v); };

/* ---------- 미리 보기 ---------- */
/* 팔 들기, 흔들기, 앉았다 일어나기, 걷기로 이어지는 시험 동작 */
function demo() {
  const fps = 30, n = 240, B = BONES.length, q = new Float32Array(n * B * 4), x = new Float32Array(n), up = new Float32Array(n), F = 9, face = new Float32Array(n * F), ease = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, bump = (t, a, b, c, e) => ease(t, a, b) * (1 - ease(t, c, e));
  for (let i = 0; i < n; i++) {
    const t = i / fps, set = (b, X, Y, Z) => { const c1 = Math.cos(X / 2), s1 = Math.sin(X / 2), c2 = Math.cos(Y / 2), s2 = Math.sin(Y / 2), c3 = Math.cos(Z / 2), s3 = Math.sin(Z / 2), o = (i * B + BONES.indexOf(b)) * 4; q[o] = s1 * c2 * c3 + c1 * s2 * s3; q[o + 1] = c1 * s2 * c3 - s1 * c2 * s3; q[o + 2] = c1 * c2 * s3 + s1 * s2 * c3; q[o + 3] = c1 * c2 * c3 - s1 * s2 * s3; };
    for (let b = 0; b < B; b++) q[(i * B + b) * 4 + 3] = 1;
    const wave = bump(t, 0.4, 1, 2.2, 2.8), both = bump(t, 2.8, 3.4, 4.2, 4.8), sit = bump(t, 3.2, 3.8, 4.1, 4.8), walk = bump(t, 4.9, 5.3, 7.2, 7.8), ph = t * 5.2, sw = Math.sin(ph) * walk;
    const down = 1.15;
    set('leftUpperArm', 0, -sw * 0.5, -down + (down + 0.7) * wave + (down + 0.5) * both); set('rightUpperArm', 0, -sw * 0.5, down - (down + 0.5) * both);
    set('leftLowerArm', 0, -0.25 - walk * 0.3, (0.75 + Math.sin(t * 9) * 0.35) * wave + 0.5 * both); set('rightLowerArm', 0, 0.25 + walk * 0.3, -0.5 * both);
    const lift = s => Math.max(0, Math.sin(ph + (s > 0 ? 0 : Math.PI))) * walk;
    for (const [s, k] of [['left', 1], ['right', -1]]) { set(s + 'UpperLeg', -lift(k) * 0.75 - sit * 0.8, 0, k * sit * 0.14); set(s + 'LowerLeg', lift(k) * 0.95 + sit * 1.35, 0, 0); set(s + 'Foot', -sit * 0.5, 0, 0); }
    /* 손을 들고 흔들 때는 펴고, 두 팔을 들 때는 하나씩 접었다 폅니다. */
    for (const [s, k] of [['left', 1], ['right', -1]]) {
      FINGERS.forEach((f, m) => { const a = 0.28 + 0.06 * m - 0.2 * (k > 0 ? wave : 0) + bump(t, 3.2 + m * 0.12, 3.4 + m * 0.12, 3.8 + m * 0.12, 4.1 + m * 0.12) * 1.15; for (const p of ['Proximal', 'Intermediate', 'Distal']) set(s + f + p, 0, 0, -k * a); });
      const th = 0.15 + bump(t, 3.5, 3.8, 4.1, 4.4) * 0.6; set(s + 'ThumbProximal', 0, k * th, 0); set(s + 'ThumbDistal', 0, k * th, 0);
    }
    const blink = t > 0.35 && t < 0.5 ? 1 : 0, joy = bump(t, 0.9, 1, 2.3, 2.4), wow = bump(t, 2.9, 3, 4.3, 4.4), sad = bump(t, 4.9, 5, 6, 6.1), mad = bump(t, 6.3, 6.4, 7.4, 7.5); face.set([blink, blink, wow * 0.6, joy, joy, Math.max(wow, sad), mad, sad * 0.8, wow], i * F);
    set('hips', sit * 0.06, sw * 0.08, 0); set('spine', sit * 0.12, -sw * 0.08, Math.sin(t * 1.6) * 0.03); set('head', 0, Math.sin(t * 1.3) * 0.18, wave * 0.08);
  }
  return { fps, n, q, x, up, face, legs: true, hands: 1, body: 1 };
}
const FINGERS = ['Index', 'Middle', 'Ring', 'Little'];
export { demo };
let clip = null;
async function look() {
  const box = $('#lStage'), wait = document.createElement('p'); $$('.wait', box).forEach(e => e.remove()); wait.className = 'wait dim'; wait.textContent = '캐릭터를 만드는 중'; box.append(wait); $('#lOk').disabled = true; seg($('#lYaw'), 0); await nextFrame();
  $('#lFix').hidden = !!(d.model && d.model.ready); $('#lYaw').parentElement.classList.toggle('solo', $('#lFix').hidden);
  let miss = false; try { if (!built) { if (!d.model) miss = !(await match()); built = d.model ? { buf: d.model.buf, at: d.model.ready ? null : d.at, yaw: d.model.yaw, width: d.front && d.front.pic.width } : build({ front: d.front.pic, side: d.side && d.side.pic, back: d.back && d.back.pic, joints: d.at, backJoints: d.backAt, sideLeft: d.left, sex: d.sex, more: d.more }); if (!d.model) { built.hands = d.hands; built.figure = d.figure; built.face = d.face && d.face.fit; } Stage.drop('draft'); } await Stage.use('draft'); }
  catch (e) { console.error(e); built = null; wait.textContent = d.model && d.model.ready ? '이 파일은 움직이지 못했습니다.' : '캐릭터를 만들지 못했습니다. 관절 자리를 다시 맞춰 주세요.'; return; }
  if (step !== 'mk3') return; wait.remove(); hand(); figure();
  if (miss) ask('<h2>표정을 맞추지 못했습니다</h2><p>앞모습과 같은 캐릭터의 얼굴인지 확인해 주세요. 지금은 표정 없이 움직입니다.</p>', [{ label: '확인', cls: 'pri' }]);
  let t = 0; Stage.clock = dt => { t = (t + dt) % ((clip.n - 1) / clip.fps); return t; }; Stage.onTurn = () => seg($('#lYaw'), ''); Stage.show(box, clip = demo.one || (demo.one = demo())); Stage.canvas.setAttribute('aria-label', '만든 캐릭터'); $('#lOk').disabled = false;
}
$('#lYaw').onclick = e => { const b = e.target.closest('button'); if (b) { Stage.view(+b.dataset.v); seg($('#lYaw'), b.dataset.v); } };
/* 움직이는 손과 그림의 손 가운데 고르기 */
function hand() { const s = $('#lHand'), can = !d.model && built && handsOf(built); s.hidden = !can; if (can) Stage.use('draft').then(() => seg(s, Stage.moving)); }
$('#lHand').onclick = async e => { const b = e.target.closest('button'); if (!b || !built) return; d.hands = built.hands = b.dataset.v === 'true'; seg($('#lHand'), d.hands); Stage.drop('draft'); await Stage.use('draft'); };
/* 체형: 고른 곳의 크기와 흔들림을 막대로 바꿉니다. 가슴은 옆 그림에서 찾았거나 여자를 골랐을 때만 나옵니다. */
let part = '';
function figure() {
  const on = !d.model && Stage.form; $('#lBody').hidden = !on; if (!on) return; seg($('#lSex'), d.sex); $('#lSex').closest('.bar-l').hidden = !d.side; const l = PARTS.filter(([k]) => k !== 'chest' || Stage.bust); if (!l.some(([k]) => k === part)) part = l[0][0];
  $('#lPart').innerHTML = l.map(([k, n]) => `<button data-v="${k}">${n}</button>`).join(''); bars();
}
function bars() {
  seg($('#lPart'), part); const f = d.figure, [a, b] = part === 'chest' && Stage.flat ? [1, RANGE.chest[1]] : RANGE[part], size = $('#lSize'), sway = $('#lSway'), at = v => ((v - a) / (b - a)) * 100, name = PARTS.find(([k]) => k === part)[1]; size.min = a; size.max = b; size.value = f[part]; sway.value = f[part + 'Sway'];
  /* 그림대로(100%)에서 얼마나 늘고 줄었는지 색으로 보여 줍니다. */
  size.style.setProperty('--from', Math.min(at(1), at(f[part])) + '%'); size.style.setProperty('--to', Math.max(at(1), at(f[part])) + '%'); sway.style.setProperty('--to', f[part + 'Sway'] * 100 + '%');
  const p = v => Math.round(v * 100) + '%'; $('#lSizeN').textContent = p(f[part]); $('#lSwayN').textContent = p(f[part + 'Sway']); size.setAttribute('aria-label', name + ' 크기'); sway.setAttribute('aria-label', name + ' 흔들림'); size.setAttribute('aria-valuetext', p(f[part])); sway.setAttribute('aria-valuetext', p(f[part + 'Sway']));
  $('#lPlain').disabled = Object.keys(PLAIN).every(k => f[k] === PLAIN[k]);
}
$('#lPart').onclick = e => { const b = e.target.closest('button'); if (b) { part = b.dataset.v; bars(); } };
$('#lSex').onclick = async e => { const b = e.target.closest('button'); if (!b || !built || b.dataset.v === d.sex) return; d.sex = b.dataset.v; part = d.sex === 'f' ? 'chest' : part; if (d.sex === 'm') Object.assign(d.figure, { chest: 1, chestSway: 0 }); built = null; await look(); };
const bar = (q, key, snap) => { $(q).oninput = e => { let v = +e.target.value; if (snap && Math.abs(v - 1) < 0.03) v = 1; d.figure[key()] = v; Stage.shape({ [key()]: v }); if (!snap) bounce(v > 0); bars(); }; };
bar('#lSize', () => part, true); bar('#lSway', () => part + 'Sway', false);
/* 흔들림을 고르는 동안에는 제자리에서 뛰는 동작을 보여 줍니다. */
function bounce(on) { const to = on ? hop() : demo.one || (demo.one = demo()); if (clip !== to) Stage.motion((clip = to)); }
function hop() {
  if (hop.one) return hop.one; const fps = 30, n = 90, B = BONES.length, q = new Float32Array(n * B * 4), up = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    for (let b = 0; b < B; b++) q[(i * B + b) * 4 + 3] = 1; const ph = (i / (n - 1)) * Math.PI * 2 * 4, turn = (b, a, ax) => { const o = (i * B + BONES.indexOf(b)) * 4; q[o + ax] = Math.sin(a / 2); q[o + 3] = Math.cos(a / 2); }; up[i] = Math.abs(Math.sin(ph)) * 0.09;
    for (const [s, k] of [['left', 1], ['right', -1]]) { const l = Math.max(0, Math.sin(ph) * k); turn(s + 'UpperLeg', -l * 0.7, 0); turn(s + 'LowerLeg', l * 1.1, 0); turn(s + 'UpperArm', -k * 1.05, 2); turn(s + 'LowerArm', -k * (0.9 + 0.3 * Math.sin(ph)), 1); }
    turn('spine', 0.06, 0);
  }
  return (hop.one = { fps, n, q, x: new Float32Array(n), up, face: new Float32Array(n * 9), legs: true, hands: 0, body: 1 });
}
$('#lPlain').onclick = () => { Object.assign(d.figure, PLAIN); Stage.shape({ ...PLAIN }); bars(); };
$('#lFix').onclick = () => { if (depth > 1) history.back(); else push('mk2'); };
$('#lOk').onclick = async () => {
  const name = await askText('캐릭터 이름', d.name || '내 캐릭터', { max: 12, ok: '저장' }); if (!name) return;
  try {
    const c = { id: d.id || 'c' + uid(), name, made: Date.now(), left: d.left, at: d.at, backAt: d.backAt, hands: d.hands, sex: d.sex, more: d.more, figure: d.figure, thumb: d.model ? Stage.face(160) : head() };
    if (d.model) Object.assign(c, { file: d.model.blob, yaw: d.model.yaw, width: d.front && d.front.pic.width }); else for (const [k] of KIND) c[k] = d[k] ? await blobOf(d[k].pic) : null;
    if (!d.model && d.face && d.face.fit) c.face = { sheet: d.face.sheet || await blobOf(d.face.pic), map: await blobOf(d.face.fit.map), mask: await blobOf(d.face.fit.mask), box: d.face.fit.box, size: d.face.fit.size };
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
  const g = async b => (b ? load(b, 4096) : null); return Object.assign(build({ front: await g(c.front), side: await g(c.side), back: await g(c.back), joints: c.at, backJoints: c.backAt || null, sideLeft: c.left, sex: c.sex || '', more: c.more || {} }), { hands: c.hands === undefined ? null : c.hands, figure: figureOf(c.figure), face: await openFace(c.face) });
};
$$('[data-back]').forEach(b => { b.innerHTML = ic('chevron-left'); b.onclick = () => history.back(); });
$('#wUndo').innerHTML = ic('undo-2'); $('#jAuto').innerHTML = $('#lPlain').innerHTML = ic('rotate-ccw'); $('#jTurn').innerHTML = ic('rotate-3d');
