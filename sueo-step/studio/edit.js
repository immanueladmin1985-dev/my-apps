/* 마스터 모드: 아바타 고치기 화면.
   낱말 하나를 장면(손 모양, 손바닥과 손끝 방향, 위치, 시간)으로 나누어 보여 주고, 고칠 때마다 아바타가 바로 다시 움직입니다. */
import { ask, build, close as letGo } from './maker.js';

const HAND = { 오른: '오른손', 왼: '왼손' }, SIDE = { 오른: 'R', 왼: 'L' }, BOTH = ['오른', '왼'];
const STEP = [['조금', 0.04], ['보통', 0.1], ['많이', 0.25]];
const FACE = [['앞', [0, 0, 1]], ['몸쪽', [0, 0, -1]], ['위', [0, 1, 0]], ['아래', [0, -1, 0]], ['안쪽', 'in'], ['바깥쪽', 'out']];
const TABS = [['pos', '위치'], ['shape', '손 모양'], ['dir', '방향'], ['time', '속도']];
const r3 = x => Math.round(x * 1000) / 1000, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k) => a.map((x, i) => x + b[i] * (k === undefined ? 1 : k)), nrm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* 축 k 둘레로 deg 도 돌리기 */
const spin = (v, k, deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), x = crs(k, v), d = dot(k, v) * (1 - c); return v.map((y, i) => y * c + x[i] * s + k[i] * d); };
const mirror = v => [-v[0], v[1], v[2]];

/* 손 모양 이름을 쉬운 말로: 사전에서는 검지를 1지, 엄지를 5지라고 부릅니다. */
const FING = { 1: '검지', 2: '중지', 3: '약지', 4: '새끼', 5: '엄지' };
const NAME = { 편손: '편 손', 편손벌림: '벌려 편 손', 약간구부린손: '조금 굽힌 손', 구부린손: '굽힌 손', 반구부린손: '반쯤 굽힌 손', 떨림1: '떨리는 손 1', 떨림2: '떨리는 손 2', 손끝모음: '손끝 모은 손', 가볍게쥔주먹: '가볍게 쥔 주먹', 둥글게쥔손: '둥글게 쥔 손', 꺾은손: '꺾은 손', 둥근손: '둥근 손', 오므린손: '오므린 손', 집게손: '집게 손', 쉬는손: '편하게 둔 손' };
const PART = { 약간벌림: '조금 벌림', 약간구부림: '조금 굽힘', 반구부림: '반쯤 굽힘', 구부림: '굽힘', 붙임: '붙임', 벌림: '벌림', 맞댐: '맞댐', 둥글게: '둥글게' };
const nice = n => NAME[n] || n.replace(/[1-5](·[1-5])*지/g, m => (m === '1·2·3·4·5지' ? '다섯 손가락' : m.replace('지', '').split('·').map(d => FING[d]).join('·'))).split(' ').map((w, i) => (PART[w] ? ' ' + PART[w] : (i ? ', ' : '') + w)).join('');

let it = null, view = null, me = null, who = 'woman', keys = [], first = '', sel = 0, hand = '오른', tab = 'pos', step = 1, all = false, more = false;
let info = null, past = [], token = 0, busy = false, want = null, playing = true, near = null, clip = null, ref = '', saved = true, shapes = null, alive = false, vid = null;
const E = {}, q = s => $('#sBody ' + s);

/* ---------- 열고 닫기 ---------- */
export async function open(item) {
  close(); alive = true; it = item; who = Avatar.who(); sel = 0; hand = '오른'; tab = 'pos'; all = false; more = false; past = []; info = null; near = null; ref = ''; saved = true; playing = true; want = null;
  const mark = ++token, on = () => alive && mark === token;
  const [v, base, list] = await Promise.all([Avatar.load(), ask('mina', 'read', { word: it.w }), shapes || fetch(new URL('shapes.json', import.meta.url)).then(r => r.json())]);
  if (!on()) return; view = v; shapes = list;
  const mine = await Master.get(it.w).catch(() => null), draft = await Master.get(it.w, 'drafts').catch(() => null); if (!on()) return;
  first = JSON.stringify(base.keys); keys = (draft && draft.keys) || (mine && mine.keys) || base.keys; saved = !draft;
  hand = keys.some(k => up(k, '오른')) ? (keys.some(k => up(k, '왼')) && same() ? '둘' : '오른') : '왼';
  paint(); await make(); if (!on()) return;
  if (draft) toast('지난번에 고치던 곳부터 이어서 해요');
}
export function close() {
  if (vid) { vid.stop(); vid = null; }
  alive = false; token++; if (view && me) view.hide(me); me = null; letGo(); if (clip) { URL.revokeObjectURL(clip.url); clip = null; }
}
const up = (k, h) => k[h] && k[h] !== '내림';
/* 두 손이 거울처럼 같은 수어인지(처음부터 두 손을 함께 고르게) */
const same = () => keys.every(k => up(k, '오른') === up(k, '왼') && (!up(k, '오른') || k.오른.모양 === k.왼.모양));
const hands = () => (hand === '둘' ? BOTH : [hand]);

/* ---------- 화면 ---------- */
function paint() {
  $('#sBody').innerHTML = `<div class="st-main">
    <div class="st-view"><div class="pl-box av st-box"><span class="pl-load"></span>
        ${BOTH.map(h => `<button class="st-h" type="button" data-h="${h}" aria-label="${HAND[h]} 끌어서 옮기기" hidden></button>`).join('')}
        <button class="pl-near st-near" type="button" aria-pressed="false">손 가까이</button>
        <div class="pl-ang" role="group" aria-label="보는 각도">${Avatar.ANGLES.map(([d, n, x, l]) => `<button type="button" data-d="${d}" aria-label="${l}">${n}<i>${x}</i></button>`).join('')}</div>
        <span class="st-warn one" hidden>손목이 많이 꺾였어요</span></div>
      <div class="st-ref" hidden><video playsinline muted loop></video><div class="st-refk"></div></div>
      <div class="st-line"><button class="btn sm st-play" type="button"></button><div class="st-keys" role="group" aria-label="장면"></div></div></div>
    <div class="st-ctl">
      <div class="seg st-hand" role="group" aria-label="고칠 손"><button type="button" data-h="오른">오른손</button><button type="button" data-h="둘">두 손</button><button type="button" data-h="왼">왼손</button></div>
      <div class="st-tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" data-t="${k}">${n}</button>`).join('')}</div>
      <div class="st-panel"></div>
      <div class="row2 st-ops"><button class="btn sm" type="button" data-o="add">${ic('plus')}<span class="one">장면 더하기</span></button><button class="btn sm" type="button" data-o="del">${ic('trash-2')}<span class="one">장면 지우기</span></button></div>
    </div></div>`;
  const F = $('#sFoot'); F.hidden = false; F.className = 'ls-foot';
  F.innerHTML = `<div class="ls-btns st-btns"><button class="btn lg" id="sVid" type="button">${ic('video')}<span class="one">영상 넣기</span></button><button class="btn pri lg" id="sSave" type="button">저장하기</button></div>`;
  Object.assign(E, { box: q('.st-box'), load: q('.pl-load'), play: q('.st-play'), keys: q('.st-keys'), panel: q('.st-panel'), warn: q('.st-warn'), ang: q('.pl-ang'), ref: q('.st-ref') });
  $('#sBack').onclick = () => { if (vid) { vid.leave(); return; } const d = !saved; Master.close(); if (d) toast('고치던 것은 그대로 두었어요. 다시 열면 이어서 할 수 있어요.'); };
  $('#sUndo').onclick = undo; $('#sMore').onclick = moreSheet;
  $('#sSave').onclick = save; $('#sVid').onclick = async () => { const m = await import('./clip.js').catch(() => null); if (!alive) return; if (!m) { toast('영상 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', 'err'); return; } startClip(m); };
  E.play.onclick = () => { if (playing) stopAt(sel); else { playing = true; if (view) view.again(); live(); } };
  E.keys.onclick = e => { const b = e.target.closest('button'); if (b) stopAt(+b.dataset.i); };
  q('.st-hand').onclick = e => { const b = e.target.closest('button'); if (b) { hand = b.dataset.h; more = false; stopAt(sel); panel(); } };
  q('.st-tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; more = false; if (playing) stopAt(sel); else { live(); panel(); } } };
  q('.st-ops').onclick = e => { const b = e.target.closest('button'); if (b) ops[b.dataset.o](); };
  E.ang.onclick = e => { const b = e.target.closest('button'); if (!b || !view) return; Avatar.angle = +b.dataset.d; view.side(Avatar.angle); paintAng(Avatar.angle); };
  const nb = q('.st-near'); nb.onclick = () => { const v = !nb.classList.contains('on'); nb.classList.toggle('on', v); nb.setAttribute('aria-pressed', String(v)); if (view) view.setNear(v); };
  E.panel.onclick = press; drags(); live(); panel(); paintRef();
}
const paintAng = d => $$('button', E.ang).forEach(b => { const v = +b.dataset.d === d; b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); });
/* 장면 줄, 재생 단추, 되돌리기 단추 */
function live() {
  if (!E.keys) return;
  E.play.innerHTML = playing ? `${ic('pause')}<span class="one">멈추기</span>` : `${ic('play')}<span class="one">재생하기</span>`;
  if (E.keys.children.length !== keys.length) E.keys.innerHTML = keys.map((_, i) => `<button type="button" data-i="${i}" aria-label="장면 ${i + 1}">${i + 1}</button>`).join('');
  $$('button', E.keys).forEach((b, i) => { const v = i === sel; if (v && !b.classList.contains('on') && !playing) b.scrollIntoView({ block: 'nearest', inline: 'center' }); b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); });
  $$('.st-hand button', $('#sBody')).forEach(b => b.classList.toggle('on', b.dataset.h === hand));
  $$('.st-tabs button', $('#sBody')).forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.setAttribute('aria-selected', String(b.dataset.t === tab)); });
  $('[data-o=del]', $('#sBody')).disabled = keys.length < 2;
  $('#sUndo').disabled = !past.length; $('#sSave').disabled = busy;
  warn();
  if (playing) $$('.st-h', E.box).forEach(h => { h.hidden = true; });
}
const mid = i => { const a = info && info.at[i]; return a ? Math.round((a[0] + a[1]) / 2) : 0; };
function stopAt(i) { sel = clamp(i, 0, keys.length - 1); playing = false; if (view && info) view.seek(mid(sel)); live(); panel(); }

/* ---------- 동작 다시 만들기: 고치는 동안 밀린 것은 건너뛰고 마지막 것만 만듭니다 ---------- */
async function make() {
  if (busy) { want = true; return; }
  busy = true; const mark = token, src = JSON.stringify(keys); $('#sSave').disabled = true;
  try {
    const r = await ask('mina', 'make', { word: it.w, keys }); if (!alive || mark !== token) return;
    info = { ...r, src };
    if (!me) {
      me = { back() { if (alive && info) view.show(E.box, me, who, info.motion, label()).then(ready); } };
      view.setSpeed(1); view.setFlip(false);
      if (!await view.show(E.box, me, who, info.motion, label())) return; ready();
    } else view.put(info.motion, playing ? null : mid(sel));
    E.load.hidden = true;
  } catch (e) {
    console.warn(e); if (!alive || mark !== token) return;
    if (past.length) { keys = JSON.parse(past.pop()); toast('그렇게는 움직일 수 없어서 바로 앞으로 되돌렸어요', 'err'); want = true; } else throw e;
  } finally { if (mark === token) busy = false; }
  if (!alive || mark !== token) return;
  if (want) { want = false; await make(); return; }
  live(); if (tab !== 'shape') panel();
}
const label = () => `${it.w} 수어를 하는 아바타`;
function ready() {
  view.side(Avatar.angle); paintAng(Avatar.angle); view.onTurn = () => paintAng(null); if (!playing) view.seek(mid(sel));
  view.onDraw = f => {
    if (!info) return;
    if (playing) { let k = 0; while (k + 1 < info.at.length && f >= info.at[k + 1][0]) k++; if (k !== sel) { sel = k; live(); if (tab !== 'shape' || !more) panel(); } return; }
    place();
  };
}
/* 손목이 사람 손목보다 많이 꺾인 장면을 알려 줍니다(장면 번호에 점, 그 장면에서는 글로). */
function warn() {
  const bad = i => { const r = info && info.rows[i]; return !!r && ['R', 'L'].some(s => r[s] && r[s].bend > 85); };
  $$('button', E.keys).forEach((b, i) => b.classList.toggle('bad', bad(i)));
  E.warn.hidden = playing || !bad(sel);
}

/* ---------- 고치기 ---------- */
function edit(f, group) {
  const before = JSON.stringify(keys); f(); if (JSON.stringify(keys) === before) return;
  /* 같은 단추를 잇달아 누른 것은 한 번에 되돌립니다. */
  const now = Date.now(); if (!group || group !== edit.group || now - edit.at > 1200) { past.push(before); if (past.length > 80) past.shift(); } edit.group = group || ''; edit.at = now;
  touched();
}
function touched() { saved = false; playing = false; sel = clamp(sel, 0, keys.length - 1); Master.draft(it.w, keys); live(); panel(); make().catch(e => console.warn(e)); }
function undo() { if (!past.length) return; keys = JSON.parse(past.pop()); edit.group = ''; touched(); }
/* 고를 장면과 손마다 한 번씩 */
const each = f => (all ? keys.map((_, i) => i) : [sel]).forEach(i => hands().forEach(h => { if (up(keys[i], h)) f(keys[i][h], h, i); }));
function shift(s, h, d) {
  if (Array.isArray(s.위치) && !s.닿음) { s.위치 = add(s.위치, d).map(r3); return; }
  const o = s.옮김; let v = [0, 0, 0];
  if (Array.isArray(o)) v = o; else if (o) { const K = { 위: [0, 1, 0], 아래: [0, -1, 0], 밖: [0, 0, 1], 앞: [0, 0, 1], 안: [0, 0, -1], 몸쪽: [0, 0, -1], 뒤: [0, 0, -1], 왼: [1, 0, 0], 왼쪽: [1, 0, 0], 오른: [-1, 0, 0], 오른쪽: [-1, 0, 0], 중앙: [inward(h), 0, 0], 바깥: [-inward(h), 0, 0] }; for (const [k, w] of Object.entries(o)) for (const t of k.split('+')) { const m = /^(-?[\d.]+)?(.+)$/.exec(t.trim()); if (K[m[2]]) v = add(v, K[m[2]], w * (m[1] ? +m[1] : 1)); } }
  s.옮김 = add(v, d).map(r3);
}
const inward = h => (h === '오른' ? 1 : -1);
const vec = (d, h) => (d === 'in' ? [inward(h), 0, 0] : d === 'out' ? [-inward(h), 0, 0] : d);
const now = (i, h) => info && info.rows[i] && info.rows[i][SIDE[h]];
function setDir(s, n, f) { n = nrm(n); f = nrm(add(f, n, -dot(f, n))); s.바닥 = n.map(r3); s.끝 = f.map(r3); for (const k of ['등', '기울임', '꺾음', '비틂']) delete s[k]; }
function toPalm(s, h, i, d) { const c = now(i, h); if (!c) return; const n = vec(d, h); let f = add(c.f, n, -dot(c.f, n)); if (Math.hypot(...f) < 0.35) f = Math.abs(n[1]) > 0.7 ? [0, 0, 1] : [0, 1, 0]; setDir(s, n, f); }
function toTip(s, h, i, d) { const c = now(i, h); if (!c) return; const f = vec(d, h); let n = add(c.n, f, -dot(c.n, f)); if (Math.hypot(...n) < 0.35) n = Math.abs(f[1]) > 0.7 ? [0, 0, f[1]] : [0, -1, 0]; n = nrm(n); s.끝 = f.map(r3); s.바닥 = n.map(r3); for (const k of ['등', '기울임', '꺾음', '비틂']) delete s[k]; }
/* 조금씩 돌리기: roll 손목 돌리기, pitch 손끝 올리기, yaw 손끝을 몸 안쪽으로 */
function twist(s, h, i, kind, deg) {
  const c = now(i, h); if (!c) return; let k;
  if (kind === 'roll') k = c.f.map(x => x * inward(h)); else if (kind === 'yaw') k = [0, inward(h), 0]; else { k = crs(c.f, [0, 1, 0]); if (Math.hypot(...k) < 0.2) k = crs(c.f, c.n); k = nrm(k); }
  setDir(s, spin(c.n, k, deg), spin(c.f, k, deg));
}
const ops = {
  add() { edit(() => { const k = structuredClone(keys[sel]); k.시간 = 8; k.멈춤 = Math.min(k.멈춤 || 0, 4); delete k.머리; keys.splice(sel + 1, 0, k); if (near) near.splice(sel + 1, 0, near[sel]); sel++; info = info && { ...info, rows: spliced(info.rows), at: spliced(info.at) }; }); toast('같은 장면을 하나 더 넣었어요. 여기서 손을 옮겨 보세요.'); },
  del() { if (keys.length < 2) return; edit(() => { keys.splice(sel, 1); if (near) near.splice(sel, 1); if (info) { info.rows.splice(sel, 1); info.at.splice(sel, 1); } sel = Math.min(sel, keys.length - 1); }); }
};
const spliced = a => { const b = a.slice(); b.splice(sel, 0, b[sel - 1]); return b; };
/* 손 내리기와 올리기 */
function drop(h) { edit(() => { (all ? keys : [keys[sel]]).forEach(k => { k[h] = '내림'; }); }); }
function raise(h) {
  edit(() => {
    const o = h === '오른' ? '왼' : '오른', list = keys.map((k, i) => (up(k, h) ? i : -1)).filter(i => i >= 0).sort((a, b) => Math.abs(a - sel) - Math.abs(b - sel));
    (all ? keys.map((_, i) => i) : [sel]).forEach(i => {
      if (up(keys[i], h)) return; const c = up(keys[i], o) && now(i, o);
      if (list.length) keys[i][h] = structuredClone(keys[list[0]][h]);
      else if (c) keys[i][h] = { 모양: keys[i][o].모양, 바닥: mirror(c.n).map(r3), 끝: mirror(c.f).map(r3), 위치: [r3(-c.p[0] || 0.3 * -inward(h)), r3(c.p[1]), r3(c.p[2])] };
      else keys[i][h] = { 모양: '편손', 바닥: [inward(h), 0, 0], 끝: [0, 0.6, 0.8], 위치: [-0.4 * inward(h), -0.4, 0.8] };
      if (Array.isArray(keys[i][h].위치) && Math.abs(keys[i][h].위치[0]) < 0.12) keys[i][h].위치[0] = -0.2 * inward(h);
    });
  });
}

/* ---------- 고르는 칸 ---------- */
const sec = f => `${(f / 30).toFixed(1)}초`;
const allSwitch = () => `<label class="row-set st-all"><span class="grow"><b class="one">모든 장면을 함께 고치기</b></span><span class="switch"><input type="checkbox"${all ? ' checked' : ''}><i></i></span></label>`;
const btn = (a, v, t, x) => `<button class="btn" type="button" data-a="${a}" data-v="${v}"${x || ''}>${t}</button>`;
function panel() {
  if (!E.panel || !alive) return;
  const k = keys[sel], hs = hands(), off = hs.filter(h => !up(k, h)); let h = '';
  if (tab === 'time') {
    const row = (f, t, d) => `<div class="st-step"><span class="grow"><b class="one">${t}</b><span class="dim">${d}</span></span><button class="ibtn" type="button" data-a="${f}" data-v="-1" aria-label="${t} 줄이기">${ic('minus')}</button><span class="num st-sec">${sec(k[f] || 0)}</span><button class="ibtn" type="button" data-a="${f}" data-v="1" aria-label="${t} 늘리기">${ic('plus')}</button></div>`;
    h = row('시간', sel ? '오는 시간' : '올리는 시간', sel ? `장면 ${sel}에서 여기까지` : '손을 내린 자세에서 여기까지') + row('멈춤', '머무는 시간', '이 장면에서 가만히 있는 시간')
      + `<div class="st-step"><span class="grow"><b class="one">전체 빠르기</b><span class="dim">모든 장면을 함께 바꿔요</span></span>${btn('speed', '1.12', '느리게')}${btn('speed', '0.89', '빠르게')}</div>`;
  } else if (off.length === hs.length) {
    h = `<div class="st-off"><p>이 장면에서는 ${hs.length > 1 ? '두 손을' : HAND[hs[0]] + '을'} 내리고 있어요.</p>${btn('raise', hs.join(','), hs.length > 1 ? '두 손 올리기' : HAND[hs[0]] + ' 올리기')}</div>${allSwitch()}`;
  } else {
    if (tab === 'pos') h = `<div class="st-pad">${btn('mv', '0,1,0', '위로')}${btn('mv', 'in', '안쪽으로')}${btn('mv', '0,0,1', '앞으로')}${btn('mv', '0,-1,0', '아래로')}${btn('mv', 'out', '바깥쪽으로')}${btn('mv', '0,0,-1', '몸쪽으로')}</div>
      <div class="seg" role="group" aria-label="한 번에 옮기는 만큼">${STEP.map(([n], i) => `<button type="button" data-a="step" data-v="${i}" class="${step === i ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="dim">아바타 위의 동그라미를 끌어서 옮길 수도 있어요.</p>`;
    if (tab === 'dir') h = `<h3 class="sec-h">손바닥이 보는 쪽</h3><div class="st-pad">${FACE.map(([n], i) => btn('palm', i, n)).join('')}</div><h3 class="sec-h">손끝이 가리키는 쪽</h3><div class="st-pad">${FACE.map(([n], i) => btn('tip', i, n)).join('')}</div>
      <h3 class="sec-h">조금씩 돌리기</h3><div class="st-pad two">${btn('tw', 'pitch,15', '손끝 올리기')}${btn('tw', 'pitch,-15', '손끝 내리기')}${btn('tw', 'yaw,15', '손끝 안쪽으로')}${btn('tw', 'yaw,-15', '손끝 바깥쪽으로')}${btn('tw', 'roll,15', '손목 돌리기')}${btn('tw', 'roll,-15', '손목 반대로 돌리기')}</div>`;
    if (tab === 'shape') {
      const cur = k[hs.find(x => up(k, x))].모양, sug = near && near[sel] && near[sel][hs.find(x => up(k, x))] || [], list = more ? shapes : shapes.slice(0, 24), known = shapes.some(s => s[0] === cur);
      const cell = n => { const i = shapes.findIndex(s => s[0] === n); return i < 0 ? '' : `<button type="button" class="st-s${n === cur ? ' on' : ''}" data-a="shape" data-v="${i}" aria-pressed="${n === cur}"><i style="background-position:${(i % 14) * 100 / 13}% ${Math.floor(i / 14) * 100 / 10}%"></i><span>${esc(nice(n))}</span></button>`; };
      h = `<p class="st-cur">지금 모양: <b>${esc(nice(cur))}</b></p>${sug.length ? `<h3 class="sec-h">영상에서 본 손과 비슷한 모양</h3><div class="st-sg">${sug.map(cell).join('')}</div><h3 class="sec-h">자주 쓰는 모양</h3>` : ''}
        <div class="st-sg">${known && !list.some(s => s[0] === cur) ? cell(cur) : ''}${list.map(s => cell(s[0])).join('')}</div>${more ? '' : `<button class="btn wide" type="button" data-a="more">손 모양 ${shapes.length}가지 모두 보기</button>`}`;
    }
    h += allSwitch() + `<div class="st-pad two">${hs.map(x => (up(k, x) ? btn('drop', x, `${HAND[x]} 내리기`) : btn('raise', x, `${HAND[x]} 올리기`))).join('')}</div>`;
  }
  const key = tab + sel + hand + more; const top = E.panel.dataset.k === key; if (E.panel.innerHTML !== h && E.panel.__h !== h) { const a = document.activeElement, f = top && a && E.panel.contains(a) && a.dataset.a ? `[data-a="${a.dataset.a}"][data-v="${a.dataset.v}"]` : ''; E.panel.innerHTML = h; if (f) { const b = E.panel.querySelector(f); if (b) b.focus({ preventScroll: true }); } } E.panel.__h = h; E.panel.dataset.k = key;
  const sw = $('.st-all input', E.panel); if (sw) sw.onchange = () => { all = sw.checked; E.panel.__h = ''; };
}
function press(e) {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
  if (a === 'mv') edit(() => each((s, h) => shift(s, h, (v === 'in' || v === 'out' ? vec(v, h) : v.split(',').map(Number)).map(x => x * STEP[step][1]))), 'mv' + v + hand + sel + all);
  else if (a === 'step') { step = +v; panel(); }
  else if (a === 'palm') edit(() => each((s, h, i) => toPalm(s, h, i, FACE[v][1])));
  else if (a === 'tip') edit(() => each((s, h, i) => toTip(s, h, i, FACE[v][1])));
  else if (a === 'tw') { if (busy) return; const [k, d] = v.split(','); edit(() => each((s, h, i) => twist(s, h, i, k, +d)), 'tw' + v + hand + sel + all); }
  else if (a === 'shape') edit(() => each(s => { s.모양 = shapes[v][0]; }), 'shape' + hand + sel + all);
  else if (a === 'more') { more = true; panel(); }
  else if (a === 'raise') v.split(',').forEach(raise);
  else if (a === 'drop') drop(v);
  else if (a === '시간' || a === '멈춤') edit(() => { const k = keys[sel]; k[a] = clamp(Math.round((k[a] || 0) / 3) * 3 + v * 3, a === '시간' ? 3 : 0, 90); if (a === '멈춤') { if (k.멈춤) delete k.지나감; } }, a + v + sel);
  else if (a === 'speed') edit(() => keys.forEach(k => { k.시간 = clamp(r3((k.시간 ?? 8) * v), 2.5, 90); k.멈춤 = clamp(r3((k.멈춤 || 0) * v), 0, 90); }), 'speed' + v);
}

/* ---------- 손 끌기 ---------- */
function place() { $$('.st-h', E.box).forEach(b => { const h = b.dataset.h; b.hidden = !up(keys[sel], h); if (b.hidden || b.drag) return; const [x, y] = view.spot(SIDE[h]); b.style.transform = `translate(${x}px,${y}px)`; b.at = [x, y]; b.classList.toggle('on', hands().includes(h)); }); }
function drags() {
  $$('.st-h', E.box).forEach(b => {
    const h = b.dataset.h; let p = null;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); p = [e.clientX, e.clientY]; b.drag = [0, 0]; if (hand !== '둘' && hand !== h) { hand = h; live(); panel(); } });
    b.addEventListener('pointermove', e => { if (!p) return; b.drag = [e.clientX - p[0], e.clientY - p[1]]; b.style.transform = `translate(${b.at[0] + b.drag[0]}px,${b.at[1] + b.drag[1]}px)`; });
    const end = e => {
      if (!p) return; p = null; const [dx, dy] = b.drag; b.drag = null;
      if (e.type === 'pointercancel' || Math.hypot(dx, dy) < 3) { place(); return; }
      /* 보이는 화면을 따라 옮깁니다. 앞에서 보면 위아래와 좌우, 옆에서 보면 앞뒤도 함께 바뀝니다. 두 손을 고르면 다른 손은 거울처럼 옮깁니다. */
      const d = view.span(SIDE[h], dx, dy);
      b.at = [b.at[0] + dx, b.at[1] + dy]; edit(() => each((s, g) => shift(s, g, g === h ? d : mirror(d))));
    };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    b.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0, 0], ArrowRight: [1, 0, 0], ArrowUp: [0, 1, 0], ArrowDown: [0, -1, 0] }[e.key]; if (!k) return; e.preventDefault(); if (hand !== '둘') hand = h; edit(() => each((s, g) => shift(s, g, (g === h ? k : mirror(k)).map(x => x * STEP[step][1]))), 'key' + e.key + sel); });
  });
}

/* ---------- 견줄 영상 ---------- */
function paintRef() {
  const v = $('video', E.ref), on = !!ref; E.ref.hidden = !on; q('.st-view').classList.toggle('two', on);
  if (!on) { v.pause(); v.removeAttribute('src'); return; }
  const src = ref === 'mine' && clip ? clip.url : Video.src(it); if (v.getAttribute('src') !== src) { v.src = src; v.currentTime = 0; }
  v.ontimeupdate = ref === 'mine' && clip ? () => { if (v.currentTime > clip.to || v.currentTime < clip.from - 0.1) v.currentTime = clip.from; } : null;
  const p = v.play(); if (p && p.catch) p.catch(() => {});
  v.onclick = () => { if (v.paused) v.play(); else v.pause(); };
  $('.st-refk', E.ref).innerHTML = `${clip ? `<button type="button" data-r="mine" class="${ref === 'mine' ? 'on' : ''}">내 영상</button><button type="button" data-r="dict" class="${ref === 'dict' ? 'on' : ''}">사전</button>` : ''}<button type="button" data-r="" aria-label="견줄 영상 닫기">${ic('x')}</button>`;
  $('.st-refk', E.ref).onclick = e => { const b = e.target.closest('button'); if (b) { ref = b.dataset.r; paintRef(); } };
}
function moreSheet() {
  if (!it || vid) return;
  Sheet.open('더 보기', `<button class="btn wide" id="mRef">${ic('eye')}<span class="one">${ref ? '견줄 영상 닫기' : '영상과 나란히 보기'}</span></button>
    <button class="btn wide" id="mFirst">${ic('undo-2')}<span class="one">앱에 있던 동작으로 되돌리기</span></button>
    <button class="btn wide" id="mList">${ic('list-checks')}<span class="one">고친 수어 모두 보기</span></button>`, box => {
    $('#mRef', box).onclick = () => { ref = ref ? '' : clip ? 'mine' : 'dict'; Sheet.close(); paintRef(); };
    $('#mFirst', box).onclick = () => { Sheet.close(); if (JSON.stringify(keys) === first) { toast('앱에 있던 동작 그대로예요'); return; } edit(() => { keys = JSON.parse(first); near = null; sel = 0; }); toast('앱에 있던 동작으로 되돌렸어요. 저장하기를 눌러야 바뀌어요.'); };
    $('#mList', box).onclick = () => { Master.close(); Master.sheet(); };
  });
}

/* ---------- 저장 ---------- */
async function save() {
  const b = $('#sSave'); if (busy || b.disabled) return; const mark = token; b.disabled = true; b.textContent = '저장하는 중';
  try {
    /* 앱에 있던 동작과 똑같으면 고친 것을 지워 앱의 동작이 나오게 합니다. */
    if (JSON.stringify(keys) === first) await Master.remove(it.w);
    else await Master.save(await build(it.w, keys, info && info.src === JSON.stringify(keys) ? { id: 'mina', motion: info.motion } : null));
    if (mark !== token) return; saved = true; await Master.draft(it.w); toast('저장했어요. 이제 이 기기에서는 이 동작으로 나와요.');
  } catch (e) { console.warn(e); if (mark === token) toast('저장하지 못했어요. 다시 눌러 주세요.', 'err'); }
  if (mark === token && alive) { b.disabled = false; b.textContent = '저장하기'; }
}

/* ---------- 영상으로 초안 만들기 ---------- */
function startClip(m) {
  if (view) view.seek(mid(sel)); playing = false; live();
  const main = q('.st-main'), F = $('#sFoot'), host = document.createElement('div'); main.hidden = true; F.hidden = true; $('#sUndo').hidden = $('#sMore').hidden = true; host.className = 'st-clip'; $('#sBody').appendChild(host);
  const back = () => { if (vid) vid.stop(); vid = null; host.remove(); if (!alive) return; main.hidden = false; F.hidden = false; $('#sUndo').hidden = $('#sMore').hidden = false; $('#sBody').scrollTop = 0; };
  vid = m.start(host, { word: it.w, shapes: () => ask('mina', 'shapes', {}), leave: back, done(r) {
    if (clip) URL.revokeObjectURL(clip.url); clip = { url: r.url, from: r.from, to: r.to }; back();
    edit(() => { keys = r.keys; near = r.near; sel = 0; info = null; }); hand = up(keys[0], '오른') && up(keys[0], '왼') ? '둘' : up(keys[0], '왼') ? '왼' : '오른'; ref = 'mine'; paintRef(); playing = true; live(); panel();
    toast('초안을 만들었어요. 영상과 견주면서 장면마다 고쳐 보세요.');
  } });
}
