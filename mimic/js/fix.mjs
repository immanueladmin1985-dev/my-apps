/* 직접 고치기: 보기 화면에서 관절 점을 끌어 옮깁니다. 읽은 동작은 그대로 두고, 고친 만큼(차이)만 따로 적어 두었다가 앞뒤 장면에 나누어 더합니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { BONES, holes } from './solve.mjs';
import { Stage } from './stage.mjs';

const N = BONES.length, AT = Object.fromEntries(BONES.map((b, i) => [b, i * 4])), PAR = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' };
for (const s of ['left', 'right']) { let p = 'chest'; for (const b of ['Shoulder', 'UpperArm', 'LowerArm', 'Hand']) { PAR[s + b] = p; p = s + b; } p = 'hips'; for (const b of ['UpperLeg', 'LowerLeg', 'Foot']) { PAR[s + b] = p; p = s + b; } }
const ORDER = ['hips', ...Object.keys(PAR)];
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), I = new THREE.Quaternion();
const quat = a => new THREE.Quaternion().fromArray(a);

/* ---------- 화면 ---------- */
const HANDLE = { 0: 'head', 34: 'neck', 33: 'hips', 13: 'leftLowerArm', 14: 'rightLowerArm', 15: 'leftHand', 16: 'rightHand', 25: 'leftLowerLeg', 26: 'rightLowerLeg', 27: 'leftFoot', 28: 'rightFoot' };
const BAR = { 0: ['고개', 80], 34: ['몸통', 80], 33: ['온몸', 180], 13: ['팔꿈치', 90], 14: ['팔꿈치', 90], 15: ['손바닥', 90], 16: ['손바닥', 90], 25: ['무릎', 60], 26: ['무릎', 60], 27: ['발끝', 60], 28: ['발끝', 60] };
const LINE = [[0, 34], [34, 33], [34, 'leftUpperArm'], ['leftUpperArm', 13], [13, 15], [34, 'rightUpperArm'], ['rightUpperArm', 14], [14, 16], [33, 'leftUpperLeg'], ['leftUpperLeg', 25], [25, 27], [33, 'rightUpperLeg'], ['rightUpperLeg', 26], [26, 28]];
const node = j => Stage.who.node[HANDLE[j] || j] || Stage.who.node.head;
const place = j => { const o = node(j), p = o.getWorldPosition(new THREE.Vector3()); if (j === 0) p.add(new THREE.Vector3(0, 0.12, 0).applyQuaternion(world(now()).head)); return p; };
const box = () => $('#sBox');
const flatTo = p => { const v = p.clone().project(Stage.camera), b = box(); return [((v.x + 1) / 2) * b.clientWidth, ((1 - v.y) / 2) * b.clientHeight]; };

let m = null, pick = null, undo = [], hold = null, root = {};
const clip = () => m.c.clip, frame = () => Math.max(0, Math.min(clip().n - 1, Math.round(m.t * clip().fps)));
const now = () => { const c = Stage.made, f = frame() * N * 4, o = {}; for (const b of ORDER) o[b] = quat(Array.from(c.q.subarray(f + AT[b], f + AT[b] + 4))); return o; };
const world = l => { const W = { hips: l.hips.clone() }; for (const b of ORDER.slice(1)) W[b] = W[PAR[b]].clone().multiply(l[b]); return W; };

/* 고른 관절을 지금 장면에 적습니다. next: 뼈 → 새 회전(부모 기준) */
function write(next, move) {
  const f = frame(), F = (m.c.fix = m.c.fix || { keys: [] }); let k = F.keys.find(v => v.f === f); if (!k) F.keys.push((k = { f, span: span(), b: {}, turn: {} })); k.span = span();
  const base = Stage.plain; for (const [b, r] of Object.entries(next)) { const q0 = quat(Array.from(base.q.subarray(f * N * 4 + AT[b], f * N * 4 + AT[b] + 4))), d = r.clone().multiply(q0.invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); k.b[b] = d.toArray().map(v => +v.toFixed(5)); }
  if (move) { const was = k.move || [Stage.made.x[f] - base.x[f], Stage.made.up[f] - base.up[f]]; k.move = [was[0] + move[0], was[1] + move[1]]; }
  Stage.refit(m.c.fix, root); return k;
}
const key = () => m.c.fix && m.c.fix.keys.find(k => k.f === frame());
const span = () => (Fix.span = Fix.span || 0.4);

/* 한 뼈의 방향 d 와 꺾이는 축 n 을 새 방향으로 */
const basis = (d, n) => { const x = d.clone().normalize(), z = n.clone().addScaledVector(x, -n.dot(x)); if (z.lengthSq() < 1e-6) z.copy(Math.abs(x.y) < 0.9 ? Y : X).addScaledVector(x, -(Math.abs(x.y) < 0.9 ? x.y : x.x)); z.normalize(); return quat(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)).toArray()); };
const turnTo = (R, d, n, d1, n1) => basis(d1, n1).multiply(basis(d, n).invert()).multiply(R);
function limb(j, T) {
  const arm = j < 17, s = j % 2 ? 'left' : 'right', g = j % 2 ? 1 : -1, [U, L, E] = (arm ? ['UpperArm', 'LowerArm', 'Hand'] : ['UpperLeg', 'LowerLeg', 'Foot']).map(b => s + b), l = now(), W = world(l), S = place(U), M = place(L), H = place(E), u = M.clone().sub(S), f = H.clone().sub(M), a = u.length(), b = f.length(), ends = j === 15 || j === 16 || j > 26;
  const hinge = (arm ? Y.clone().multiplyScalar(-g) : X.clone()).applyQuaternion(W[U]), c0 = u.clone().normalize().cross(f.clone().normalize()), sign = c0.dot(hinge) < 0 ? -1 : 1, ax = c0.multiplyScalar(sign).addScaledVector(hinge, 0.06); let nu, nf;
  if (ends) {
    const to = H.clone().sub(S), t = T.clone().sub(S), D = Math.max(Math.abs(a - b) + 0.05 * (a + b), Math.min((a + b) * 0.9985, t.length())), dir = t.normalize(), Q = new THREE.Quaternion().setFromUnitVectors(to.normalize(), dir), n = ax.clone().multiplyScalar(sign).applyQuaternion(Q).addScaledVector(dir, 0); n.addScaledVector(dir, -n.dot(dir)).normalize();
    nu = dir.clone().applyAxisAngle(n, -Math.acos(Math.max(-1, Math.min(1, (a * a + D * D - b * b) / (2 * a * D))))); nf = dir.multiplyScalar(D).addScaledVector(nu, -a);
  } else { nu = T.clone().sub(S).normalize(); nf = H.clone().sub(S.clone().addScaledVector(nu, a)); }
  nf.normalize(); const old = ax.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(u.clone().normalize(), nu)), n1 = nu.clone().cross(nf), nx = n1.multiplyScalar(n1.dot(old) < 0 ? -1 : 1).addScaledVector(old.normalize(), 0.06);
  const RU = turnTo(W[U], u, ax, nu, nx), RL = turnTo(W[L], f, ax, nf, nx), out = { [U]: W[PAR[U]].clone().invert().multiply(RU), [L]: RU.clone().invert().multiply(RL) };
  if (!arm) { const w = RL.angleTo(W[E]); out[E] = RL.clone().invert().multiply(w > 0.9 ? RL.clone().slerp(W[E], 0.9 / w) : W[E]); }
  return out;
}
function drag(j, T) {
  if (j === 33) { const P = place(33), k = Stage.who.tall || 1, out = Math.abs(Stage.camera.matrixWorld.elements[0]) > 0.3 ? T.x - P.x : 0; write({}, [out / k, (T.y - P.y) / k]); return; }
  if (j > 33 || !j) {
    const l = now(), W = world(l), root = place(j ? 'hips' : 'neck'), d = new THREE.Quaternion().setFromUnitVectors(place(j).sub(root).normalize(), T.clone().sub(root).normalize()), a = 2 * Math.acos(Math.min(1, Math.abs(d.w))); if (a > 1.2) d.copy(I.clone().slerp(d, 1.2 / a));
    const [mid, end] = j ? ['spine', 'chest'] : ['neck', 'head'], A = I.clone().slerp(d, j ? 0.55 : 0.4).multiply(W[mid]), B = d.clone().multiply(W[end]); write({ [mid]: W[PAR[mid]].clone().invert().multiply(A), [end]: A.clone().invert().multiply(B) }); return;
  }
  write(limb(j, T));
}
/* 막대: 고른 관절을 제 축으로 돌립니다. l 은 막대를 잡기 전의 자세 */
function twist(j, a, l) {
  const W = world(l), s = j % 2 ? 'left' : 'right', about = (b, ax, k = 1) => new THREE.Quaternion().setFromAxisAngle(ax, a * k).multiply(W[b]), loc = (b, R, P) => (P || W[PAR[b]]).clone().invert().multiply(R);
  if (j === 33) return { hips: about('hips', Y) };
  if (j === 34 || j === 0) { const [mid, end] = j ? ['spine', 'chest'] : ['neck', 'head'], ax = Y.clone().applyQuaternion(W[j ? 'hips' : 'chest']), A = about(mid, ax, 0.5); return { [mid]: loc(mid, A), [end]: loc(end, about(end, ax), A) }; }
  if (j === 15 || j === 16) { const ax = X.clone().multiplyScalar(j === 15 ? 1 : -1).applyQuaternion(W[s + 'LowerArm']), A = about(s + 'LowerArm', ax, 0.7); return { [s + 'LowerArm']: loc(s + 'LowerArm', A), [s + 'Hand']: loc(s + 'Hand', about(s + 'Hand', ax), A) }; }
  if (j > 26) return { [s + 'Foot']: loc(s + 'Foot', about(s + 'Foot', Y.clone().applyQuaternion(W[s + 'LowerLeg']))) };
  const [U, L, E] = (j < 17 ? ['UpperArm', 'LowerArm', 'Hand'] : ['UpperLeg', 'LowerLeg', 'Foot']).map(b => s + b), ax = hold.axis, A = about(U, ax), B = about(L, ax); return { [U]: loc(U, A), [L]: loc(L, B, A), ...(j > 17 ? { [E]: loc(E, W[E], B) } : {}) };
}

/* ---------- 되돌리기와 저장 ---------- */
const snap = () => JSON.stringify((m.c.fix && m.c.fix.keys) || []);
const mark = () => { undo.push(snap()); if (undo.length > 60) undo.shift(); };
const save = () => { root = {}; Stage.refit(m.c.fix, root); Store.put(m.c).catch(() => toast('저장 공간이 모자라 고친 것이 저장되지 않았습니다.', 'err')); paint(); };
const set = keys => { m.c.fix = keys.length ? { keys } : undefined; save(); };

/* ---------- 영상 ---------- */
function view() {
  const v = $('#vV'), a = clip().at, p = v.parentElement, W = p.clientWidth, H = p.clientHeight; if (!a || !v.videoWidth || !$('#view').classList.contains('pair')) return;
  const asp = v.videoWidth / v.videoHeight, i = Math.max(0, Math.min(clip().n - 1, Math.round(m.t * clip().fps))) * 4, fit = Math.min(H, W / asp), s = Math.max(fit, Math.min(fit * 5, H / (a[i + 3] * 1.3), W / (a[i + 2] * 1.4))), w = s * asp;
  const put = (size, room, c) => (size <= room ? (room - size) / 2 : Math.max(room - size, Math.min(0, room / 2 - c * size)));
  v.style.cssText = `position:absolute;max-width:none;max-height:none;width:${w}px;height:${s}px;left:${put(w, W, a[i])}px;top:${put(s, H, a[i + 1])}px`;
}

/* ---------- 조절 칸 ---------- */
const list = () => holes(clip().miss, clip().fps, 15);
function paint() {
  if (!m) return; const n = Math.max(1, clip().n - 1), keys = (m.c.fix && m.c.fix.keys) || [], H = list(), left = H.filter(h => !keys.some(k => k.f >= h[0] - 1 && k.f <= h[1] + 1)), pc = v => (v / n) * 100;
  $('#fMarks').innerHTML = H.map(h => `<i class="${left.includes(h) ? '' : 'ok'}" style="left:${pc(h[0])}%;width:${Math.max(1, pc(h[1] - h[0]))}%"></i>`).join('') + keys.map(k => `<b style="left:${pc(k.f)}%"></b>`).join('');
  $('#fNext').disabled = !left.length; $('#fNext').textContent = left.length ? `못 읽은 곳 ${left.length}군데` : !clip().miss ? '새로 읽으면 표시됨' : H.length ? '모두 고쳤습니다' : '못 읽은 곳 없음';
  $('#fUndo').disabled = !undo.length; $('#fReset').disabled = !keys.length; $$('#fSpan button').forEach(b => { const on = +b.dataset.v === span(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); knob();
}
function knob() {
  const b = pick === null ? null : BAR[pick], e = $('#fTurn'); $('#fHint').hidden = !!b; $('#fTurnL').hidden = !b; if (!b) return;
  const k = key(), v = (k && k.turn[pick]) || 0; $('#fTurnT').textContent = b[0]; e.min = -b[1]; e.max = b[1]; e.value = v; e.setAttribute('aria-label', b[0] + ' 돌리기'); bar(v, b[1]);
}
const bar = (v, r) => { $('#fTurnN').textContent = `${Math.round(v)}°`; const p = 50 + (v / r) * 50, e = $('#fTurn'); e.style.setProperty('--from', Math.min(50, p) + '%'); e.style.setProperty('--to', Math.max(50, p) + '%'); };

/* ---------- 관절 점 ---------- */
function draw() {
  const cv = $('#fC'), b = box(); if (!m || !b.clientWidth) return; const q = Math.min(devicePixelRatio || 1, 2), w = b.clientWidth, h = b.clientHeight; if (cv.width !== Math.round(w * q) || cv.height !== Math.round(h * q)) { cv.width = Math.round(w * q); cv.height = Math.round(h * q); }
  const g = cv.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, w, h); if (m.playing || !Stage.who) { Fix.dots = null; return; }
  const P = {}, at = j => (P[j] = P[j] || flatTo(place(j))), ac = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#b8432f', col = j => (+j > 32 || !+j ? '#6b6b66' : j % 2 ? ac : '#2f6f9f');
  g.lineCap = 'round'; for (const [lw, c] of [[5, 'rgba(255,255,255,.8)'], [2.5, '']]) for (const [i, j] of LINE) { g.strokeStyle = c || col(j > 33 ? 33 : typeof j === 'string' ? 33 : j); g.lineWidth = lw; g.beginPath(); g.moveTo(...at(i)); g.lineTo(...at(j)); g.stroke(); }
  const D = {}; for (const j of Object.keys(HANDLE)) { const p = (D[j] = at(+j)), on = +j === pick; for (const [r, c] of [[on ? 11 : 8, '#fff'], [on ? 8 : 5.5, col(+j)]]) { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = c; g.fill(); } if (on) { g.strokeStyle = col(+j); g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], 15, 0, 7); g.stroke(); } }
  Fix.dots = D;
}
const near = (x, y) => { let b = null, d = 30; for (const [j, p] of Object.entries(Fix.dots || {})) { const v = Math.hypot(p[0] - x, p[1] - y) - (+j === pick ? 6 : 0); if (v < d) { d = v; b = +j; } } return b; };
const fingers = new Set(); let passing = false;
function down(e) {
  if (!m || passing || e.button === 2) return; const r = box().getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (hold) { if (hold.id < 0 || hold.go) { e.stopPropagation(); return; }
    /* 점을 누른 채 다른 손가락이 닿으면 두 손가락으로 키우는 것입니다. */
    const h = hold; hold = null; Stage.steady = false; const r0 = box().getBoundingClientRect(); passing = true; Stage.canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: h.id, clientX: h.from[0] + r0.left, clientY: h.from[1] + r0.top })); passing = false; fingers.add(e.pointerId); return; }
  fingers.add(e.pointerId); if (fingers.size > 1) return;
  if (m.playing) { Fix.stop(); return; } const j = near(x, y); if (j === null) return; e.stopPropagation(); e.preventDefault();
  stand(); pick = j; const p = Fix.dots[j]; hold = { id: e.pointerId, j, off: [p[0] - x, p[1] - y], from: [x, y], go: false }; Stage.steady = true; try { box().setPointerCapture(e.pointerId); } catch (z) {} knob(); Stage.touch();
}
/* 화면의 자리를, 지금 관절과 같은 깊이의 공간으로 옮깁니다. */
const aim = (j, s) => { const P = place(j), b = box(), v = P.clone().project(Stage.camera); return new THREE.Vector3((s[0] / b.clientWidth) * 2 - 1, 1 - (s[1] / b.clientHeight) * 2, v.z).unproject(Stage.camera); };
function move(e) {
  if (!hold || e.pointerId !== hold.id) return; e.stopPropagation(); const r = box().getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!hold.go) { if (Math.hypot(x - hold.from[0], y - hold.from[1]) < 4) return; hold.go = true; mark(); }
  const to = [x + hold.off[0], y + hold.off[1]]; hold.to = to; if (hold.wait) return; hold.wait = requestAnimationFrame(() => { if (!hold) return; hold.wait = 0; pull(hold.j, hold.to); });
}
function pull(j, to) {
  let T = aim(j, to); for (let t = 0; t < (j === 33 ? 1 : 3); t++) { drag(j, T); Stage.still(m.t); const s = flatTo(place(j)), e = [to[0] - s[0], to[1] - s[1]]; if (Math.hypot(...e) < 1.5 || Math.hypot(...e) > 60) break; T = T.add(aim(j, to).sub(place(j)).multiplyScalar(0.8)); }
  Stage.touch();
}
function up(e) { fingers.delete(e.pointerId); if (!hold || e.pointerId !== hold.id) return; e.stopPropagation(); const h = hold; if (h.wait) { cancelAnimationFrame(h.wait); pull(h.j, h.to); } hold = null; Stage.steady = false; if (h.go) save(); else knob(); }

/* 장면 하나에 딱 맞춰 섭니다. */
const stand = () => { m.t = frame() / clip().fps; Fix.seek(m.t); };
export const Fix = {
  dots: null, stop: null, seek: null, get on() { return !!m; }, span: 0.4,
  open(o) { m = o; pick = null; undo = []; hold = null; root = {}; Fix.stop(); stand(); fingers.clear(); Stage.after = draw; Stage.tight = true; paint(); view(); Stage.touch(); },
  close() { if (hold && hold.go) save(); m = null; hold = null; Stage.after = null; Stage.view(Stage.yaw); Stage.tight = Stage.steady = false; $('#vV').removeAttribute('style'); const c = $('#fC'); c.width = c.width; },
  /* 시각이나 인물이 바뀌었을 때 */
  tick() { if (m) { knob(); Stage.touch(); } },
  /* 영상을 사람 쪽으로 키워 보여 줍니다. */
  view() { view(); }
};
{
  const b = box(), step = d => { if (!m) return; Fix.stop(); m.t = Math.max(0, Math.min(clip().n - 1, frame() + d)) / clip().fps; Fix.seek(m.t); knob(); Stage.touch(); };
  b.addEventListener('pointerdown', down, true); b.addEventListener('pointermove', move, true); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, up, true);
  $('#fPrev').innerHTML = ic('chevron-left'); $('#fFwd').innerHTML = ic('chevron-right'); $('#fUndo').innerHTML = ic('undo-2'); $('#fReset').innerHTML = ic('rotate-ccw');
  $('#fPrev').onclick = () => step(-1); $('#fFwd').onclick = () => step(1);
  $('#fNext').onclick = () => { const keys = (m.c.fix && m.c.fix.keys) || [], l = list().filter(h => !keys.some(k => k.f >= h[0] - 1 && k.f <= h[1] + 1)), mid = h => Math.round((h[0] + h[1]) / 2), h = l.find(h => mid(h) > frame()) || l[0]; if (!h) return; Fix.stop(); m.t = mid(h) / clip().fps; pick = h[2] & 8 ? null : h[2] & 1 ? 15 : h[2] & 2 ? 16 : 27; Fix.seek(m.t); knob(); Stage.touch(); };
  $('#fSpan').onclick = e => { const b = e.target.closest('button'); if (!b) return; Fix.span = +b.dataset.v; const k = key(); if (k && k.span !== Fix.span) { mark(); k.span = Fix.span; save(); } else paint(); };
  $('#fUndo').onclick = () => { if (undo.length) set(JSON.parse(undo.pop())); };
  $('#fReset').onclick = () => { const k = key(), all = (m.c.fix && m.c.fix.keys) || []; Sheet.open('원래대로', `<button class="btn wide" data-a="one" ${k ? '' : 'disabled'}>이 장면만</button><button class="btn wide" data-a="all">고친 장면 모두</button>`, x => { $('[data-a=one]', x).onclick = () => { Sheet.close(); mark(); set(all.filter(v => v !== k)); }; $('[data-a=all]', x).onclick = () => { Sheet.close(); mark(); set([]); }; }); };
  const t = $('#fTurn'); let turning = null;
  t.oninput = () => {
    if (!m || pick === null) return; if (!turning) { Fix.stop(); stand(); mark(); const k = key(), l = now(), s = pick % 2 ? 'left' : 'right', arm = pick < 17, mid = [13, 14, 25, 26].includes(pick); turning = { l, v: (k && k.turn[pick]) || 0 }; hold = { id: -1, axis: mid ? place(s + (arm ? 'Hand' : 'Foot')).sub(place(s + (arm ? 'UpperArm' : 'UpperLeg'))).normalize() : null }; }
    let v = +t.value; if (Math.abs(v) < 3) v = 0; const k = write(twist(pick, ((v - turning.v) * Math.PI) / 180, turning.l)); k.turn[pick] = v; bar(v, BAR[pick][1]); Stage.touch();
  };
  t.onchange = () => { if (!turning) return; turning = null; hold = null; save(); };
}
