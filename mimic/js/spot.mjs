/* 자세 잡기: 영상의 한 장면 위에 캐릭터를 겹쳐 놓고 사람에 맞춘 다음, 관절을 하나씩 짚어 같은 자세로 만듭니다. */
import { Stage } from './stage.mjs';
import { still } from './solve.mjs';
import { build, points, about, pelvis, take, upright, LEN } from './lift.mjs';
import { stillReader } from './read.mjs';

const RAD = Math.PI / 180, wrap = d => ((((d + 180) % 360) + 360) % 360) - 180, LEG = LEN.thigh + LEN.shin;
const NAME = { 11: '왼쪽 어깨', 12: '오른쪽 어깨', 13: '왼쪽 팔꿈치', 14: '오른쪽 팔꿈치', 15: '왼쪽 손목', 16: '오른쪽 손목', 23: '왼쪽 골반', 24: '오른쪽 골반', 25: '왼쪽 무릎', 26: '오른쪽 무릎', 27: '왼쪽 발목', 28: '오른쪽 발목' };
const DOTS = Object.keys(NAME).map(Number), LINK = [[11, 12], [23, 24], [11, 23], [12, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]], PAIR = [[11, 12], [13, 14], [15, 16], [23, 24], [25, 26], [27, 28]];
/* 골반을 더 자세히 짚는 점: 허리와 엉덩이 바깥. 따로 자리를 갖지 않고 골반 막대(hip)의 값에서 셈하므로, 점을 끌면 막대도 함께 바뀝니다. */
const PEL = { 33: '허리', 35: '왼쪽 엉덩이', 36: '오른쪽 엉덩이' }, MORE = Object.keys(PEL).map(Number), REACH = { 33: [0, 0.2], 35: [0.21, -0.02], 36: [-0.21, -0.02] }, PLINK = [[33, 23], [33, 24], [23, 35], [24, 36]]; Object.assign(NAME, PEL);
const nap = ms => new Promise(ok => setTimeout(ok, ms));
const START = { x: 0.5, y: 0.35, len: 0.8, tilt: 0, yaw: 0 };
/* 몸의 상태: at 은 엉덩이 자리와 크기, spots 는 엉덩이에서 잰 관절 자리(m, y 아래), near 는 가까이(1)·멀리(-1)를 고른 관절 */
let pic = null, done = null, at = { ...START }, spots = null, near = {}, edited = false, pose = null, body = null, unit = 0;
/* 골반 막대: 화면에서 본 쪽으로 잰 도. 좌우 + 는 오른쪽이 내려감, 앞뒤 + 는 엉덩이가 뒤로, 돌리기 + 는 화면 오른쪽으로 */
const FLAT = { roll: 0, dip: 0, spin: 0 }; let hip = { ...FLAT }, sideOn = null;
const hipOff = () => { const g = Math.cos(at.yaw) < -0.5 ? -1 : 1; return { r: -hip.roll * RAD * g, t: hip.spin * RAD * g, p: hip.dip * RAD }; };
let view = null, want = null, raf = 0, turn = 0, mode = 'all', pick = 0, grab = null;
const cv = $('#pC'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ---------- 몸 ---------- */
const scale = () => at.len / LEG, spin = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/* 관절의 화면 자리. 화면 높이가 1 입니다. */
function dots() { const s = scale(), X = (at.x * pic.width) / pic.height, o = {}; for (const j of DOTS) { const [x, y] = spin(spots[j][0] * s, spots[j][1] * s, at.tilt * RAD); o[j] = [X + x, at.y + y]; } return o; }
/* 골반 점이 엉덩이 가운데에서 어느 쪽으로 얼마나(m, y 위, z 가까이) 있는지 */
let pel = null; const pelAt = (j, h = hipOff()) => { const [X, U, F] = pel, r = h.r + (edited && pose ? pose.roll : 0), [a, b] = REACH[j]; let v = [0, 1, 2].map(i => X[i] * a + U[i] * b); v = about(X, h.p, v); v = about(U, h.t, v); return about(F, r, v); };
function every() { const p = dots(); if (!pel) return p; const c = hipOf(p), s = scale(); for (const j of MORE) { const v = pelAt(j); p[j] = [c[0] + v[0] * s, c[1] - v[1] * s]; } return p; }
/* 끌어 놓은 자리에 점이 가장 가까이 오는 골반 기울기를 찾습니다. 허리는 좌우와 앞뒤, 엉덩이는 좌우와 돌리기를 정합니다. */
function aimPel(j, x, y) {
  const s = scale(), c = hipOf(dots()), tx = x - c[0], ty = y - c[1], key = j === 33 ? 'dip' : 'spin', old = hip, cost = (a, b) => { hip = { ...old, roll: a, [key]: b }; const v = pelAt(j); return (v[0] - tx / s) ** 2 + (v[1] + ty / s) ** 2 + 3e-7 * (b - old[key]) ** 2 + 1e-7 * (b * b + a * a); };
  let best = [old.roll, old[key]], least = cost(...best); for (const [d, na, nb] of [[5, 6, 9], [1, 4, 4]]) { const o = d > 1 ? [0, 0] : best; for (let a = -na; a <= na; a++) for (let b = -nb; b <= nb; b++) { const q = [Math.max(-30, Math.min(30, o[0] + a * d)), Math.max(-45, Math.min(45, o[1] + b * d))], v = cost(...q); if (v < least) { least = v; best = q; } } }
  hip = { ...old, roll: best[0], [key]: best[1] };
}
const hipOf = p => [(p[23][0] + p[24][0]) / 2, (p[23][1] + p[24][1]) / 2];
/* 캐릭터를 지금 자세로 그립니다. */
function shape(rest) {
  if (!unit) { const f = Stage.figure(still(points(upright(0))), true); unit = LEG / ((f.joints[27][1] + f.joints[28][1] - f.joints[23][1] - f.joints[24][1]) / 2); }
  if (!spots) { const f = Stage.figure(still(points(upright(at.yaw)))), c = hipOf(f.joints); spots = {}; for (const j of DOTS) spots[j] = [(f.joints[j][0] - c[0]) * unit, (f.joints[j][1] - c[1]) * unit]; }
  const p = dots(); pose = build({ p, yaw: at.yaw, tilt: at.tilt * RAD, near, k: scale() });
  let o = pose; if (!edited) { const a = at.tilt * RAD, r = v => [v[0] * Math.cos(a) + v[1] * Math.sin(a), v[1] * Math.cos(a) - v[0] * Math.sin(a), v[2]], u = upright(at.yaw); o = { pel: u.pel.map(r), chest: u.chest.map(r), bone: Object.fromEntries(Object.entries(u.bone).map(([k, v]) => [k, v.map(r)])) }; }
  pel = o.pel; const h = hipOff(), stand = (o, more) => Stage.figure(still(pelvis(points(o), { r: h.r + (edited ? pose.roll : 0), t: h.t }), h.p), more);
  /* 앞뒤 기울기는 앞에서 보면 잘 안 보여서, 골반을 맞출 때는 옆으로 돌린 모습도 함께 그립니다. */
  sideOn = null; if (mode === 'hips') { const g = v => [-v[2], v[1], v[0]]; sideOn = stand({ pel: o.pel.map(g), chest: o.chest.map(g), bone: Object.fromEntries(Object.entries(o.bone).map(([k, v]) => [k, v.map(g)])) }, true); }
  const f = stand(o, rest || !!sideOn); body = { ...f, k: (edited ? pose.s : scale()) * unit };
}
let due = 0; const reshape = () => { if (!due) due = requestAnimationFrame(() => { due = 0; if (pic && unit) { shape(false); draw(); } }); };
/* 관절이 뿌리 쪽보다 가까이 있는지 */
function depth(j) { if (j > 32) return pel ? pelAt(j)[2] - (j === 33 ? pel[1][2] * 0.2 : 0) : 0; const g = j % 2 ? 1 : -1, root = j > 22 ? (g > 0 ? 23 : 24) : g > 0 ? 11 : 12; return j === root ? (j > 22 ? pose.pel : pose.chest)[0][2] * g : pose.bone[root][j === root + 2 ? 0 : 1][2]; }

/* ---------- 그리기 ---------- */
/* 화면에 보일 범위(장면의 픽셀): 장면과 캐릭터가 모두 들어오게. 관절을 짚을 때는 몸을 크게 봅니다. */
function room() {
  const W = pic.width, H = pic.height, r = cv.getBoundingClientRect(), fit = (a, b, c, d, g) => Math.min((r.width - g) / (c - a), (r.height - g) / (d - b)); let a = 0, b = 0, c = W, d = H, z = 0;
  if (spots) {
    const p = Object.values(dots()), s = scale() * H, X = p.map(q => q[0] * H), Y = p.map(q => q[1] * H), up = 0.3 * s, e = 0.2 * s, B = [Math.min(...X) - e, Math.min(...Y) - up, Math.max(...X) + e, Math.max(...Y) + e];
    if (mode !== 'all') { [a, b, c, d] = B; z = fit(a, b, c, d, 32); } else { a = Math.min(a, B[0]); b = Math.min(b, B[1]); c = Math.max(c, B[2]); d = Math.max(d, B[3]); }
  }
  z = z || Math.max(fit(a, b, c, d, 24), fit(0, 0, W, H, 24) * 0.3);
  return { z, x: r.width / 2 - ((a + c) / 2) * z, y: r.height / 2 - ((b + d) / 2) * z };
}
function draw() {
  if (!pic) return; const r = cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * q), h = Math.round(r.height * q); if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  if (!view) view = room(); const g = cv.getContext('2d'), W = pic.width, H = pic.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  const base = () => g.setTransform(q * view.z, 0, 0, q * view.z, q * view.x, q * view.y); base(); g.drawImage(pic, 0, 0);
  const ac = css('--ac') || '#b8432f', two = '#2f6f9f';
  if (body && spots) {
    const p = dots(), c = hipOf(p), k = body.k * H, put = (a, inside) => { g.save(); g.beginPath(); if (!inside) g.rect(-9 * W, -9 * H, 19 * W, 19 * H); g.rect(0, 0, W, H); g.clip('evenodd'); g.globalAlpha = a; g.translate(c[0] * H, c[1] * H); g.scale(k, k); g.drawImage(body.img, -body.at[0], -body.at[1]); g.restore(); };
    put({ all: 0.55, dots: 0.4, hips: 0.75 }[mode], true); put(mode === 'dots' ? 0.8 : 1, false);
    g.strokeStyle = ac; g.lineWidth = 2 / view.z; g.strokeRect(0, 0, W, H);
    if (mode === 'dots') { const e = every(); marks(g, e, H, view.z, ac, two); if (grab && grab.j) lens(g, q, r, e, ac, two); }
    if (sideOn && mode === 'hips') aside(g, q, r);
  } else { g.strokeStyle = ac; g.lineWidth = 2 / view.z; g.strokeRect(0, 0, W, H); }
}
/* 옆으로 돌린 모습을 구석에 */
function aside(g, q, r) {
  const [x0, y0, x1, y1] = sideOn.box, h = Math.min(190, r.height * 0.56), k = h / (y1 - y0), w = Math.max(72, (x1 - x0) * k), x = 8, y = 8; g.save(); g.setTransform(q, 0, 0, q, 0, 0); g.beginPath(); g.roundRect(x, y, w, h, 10); g.fillStyle = css('--s1') || '#fff'; g.fill(); g.strokeStyle = css('--line') || '#ddd'; g.lineWidth = 1; g.stroke(); g.clip();
  g.drawImage(sideOn.img, x + w / 2 - ((x0 + x1) / 2) * k, y - y0 * k, sideOn.img.width * k, sideOn.img.height * k); g.restore();
}
function marks(g, p, H, z, ac, two) {
  const col = j => (j === 33 ? '#6b6b66' : j % 2 ? ac : two), all = pel ? [...MORE, ...DOTS] : DOTS; g.lineCap = 'round';
  for (const [w, c] of [[6, 'rgba(255,255,255,.85)'], [3, '']]) for (const [a, b] of pel ? [...LINK, ...PLINK] : LINK) { g.strokeStyle = c || (a % 2 === b % 2 && a !== 33 ? col(a) : '#6b6b66'); g.lineWidth = w / z; g.beginPath(); g.moveTo(p[a][0] * H, p[a][1] * H); g.lineTo(p[b][0] * H, p[b][1] * H); g.stroke(); }
  for (const j of all) { const x = p[j][0] * H, y = p[j][1] * H, on = j === pick; g.beginPath(); g.arc(x, y, (on ? 11 : 8) / z, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x, y, (on ? 8 : 5.5) / z, 0, 7); g.fillStyle = col(j); g.fill(); if (j > 32) { g.beginPath(); g.arc(x, y, (on ? 4 : 2.5) / z, 0, 7); g.fillStyle = '#fff'; g.fill(); } }
}
/* 손가락에 가려지는 곳을 구석에 크게 보여 줍니다. */
function lens(g, q, r, p, ac, two) {
  const H = pic.height, x = p[grab.j][0] * H, y = p[grab.j][1] * H, sx = x * view.z + view.x, sy = y * view.z + view.y, R = Math.min(60, r.height * 0.24), z = view.z * 2, cx = sx < r.width / 2 && sy < R * 2 + 60 ? r.width - R - 10 : R + 10, cy = R + 10;
  g.save(); g.setTransform(q, 0, 0, q, 0, 0); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = css('--s1') || '#fff'; g.fill(); g.clip(); g.translate(cx - x * z, cy - y * z); g.scale(z, z); g.drawImage(pic, 0, 0); g.setTransform(q, 0, 0, q, 0, 0);
  g.strokeStyle = grab.j % 2 ? ac : two; g.lineWidth = 2; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(cx + a * 6, cy + b * 6); g.lineTo(cx + a * 18, cy + b * 18); g.stroke(); } g.restore();
  g.setTransform(q, 0, 0, q, 0, 0); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
}
/* 손을 떼면 장면과 캐릭터가 다 보이게 천천히 맞춥니다. */
function settle(now) {
  if (!pic) return; want = room(); if (now || calm.matches || !view) { view = want; draw(); return; }
  cancelAnimationFrame(raf); const from = view, t0 = performance.now(), run = t => { if (!pic) return; const u = Math.min(1, Math.max(0, (t - t0) / 220)), e = u * (2 - u); view = { z: from.z + (want.z - from.z) * e, x: from.x + (want.x - from.x) * e, y: from.y + (want.y - from.y) * e }; draw(); if (u < 1) raf = requestAnimationFrame(run); }; raf = requestAnimationFrame(run);
}

/* ---------- 조절 ---------- */
const SAY = { all: '캐릭터를 사람 위에 겹쳐 주세요.', dots: '점을 끌어서 관절에 맞춰 주세요.', hips: '막대를 밀어 골반을 맞춰 주세요.' };
let word = ''; const say = t => { word = t || ''; $('#pMsg').textContent = word || SAY[mode]; };
const HIP = [['#pRoll', 'roll', '왼쪽', '오른쪽'], ['#pDip', 'dip', '앞으로', '뒤로'], ['#pSpin', 'spin', '왼쪽', '오른쪽']];
function knobs() {
  $('#pSize').value = Math.log(at.len / 0.8); $('#pTilt').value = at.tilt; $('#pTilt').setAttribute('aria-valuetext', Math.round(at.tilt) + '도');
  const seg = (box, v) => $$(box + ' button').forEach(b => { const on = b.dataset.v === String(v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  seg('#pMode', mode); $$('#pSide button').forEach(b => { const on = +b.dataset.v === at.yaw; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $$('#spot [data-m]').forEach(e => { e.hidden = !e.dataset.m.split(' ').includes(mode); });
  for (const [q, k, a, b] of HIP) { const e = $(q), v = hip[k], m = +e.max, at = x => ((x + m) / (2 * m)) * 100, t = v ? (v > 0 ? b : a) + ' ' + Math.abs(v) + '°' : '0°'; e.value = v; e.style.setProperty('--from', Math.min(50, at(v)) + '%'); e.style.setProperty('--to', Math.max(50, at(v)) + '%'); e.nextElementSibling.textContent = t; e.setAttribute('aria-valuetext', t); }
  $('#pDeepT').textContent = pick ? NAME[pick] : '고른 점'; $$('#pDeep button').forEach(b => { b.disabled = !pick; }); seg('#pDeep', pick && pose ? (depth(pick) > 0.02 ? 1 : depth(pick) < -0.02 ? -1 : 0) : 0);
}
function side(yaw) {
  /* 앞과 뒤를 바꾸면 왼쪽과 오른쪽 관절의 자리도 바뀝니다. */
  if (edited && Math.cos(yaw) * Math.cos(at.yaw) < -0.5) for (const [a, b] of PAIR) [spots[a], spots[b]] = [spots[b], spots[a]];
  at.yaw = yaw; near = {}; if (!edited) spots = null; touched = true; shape(true); knobs(); settle();
}
const size = v => Math.max(0.16, Math.min(3.24, v)), keep = v => Math.max(-0.8, Math.min(1.8, v));
function move(j, dx, dy) { if (j > 32) { if (!grab || !grab.at) { const q = every()[j]; if (grab) grab.at = [...q]; else { aimPel(j, q[0] + dx / pic.height, q[1] + dy / pic.height); edited = touched = true; knobs(); reshape(); return; } } grab.at[0] += dx / pic.height; grab.at[1] += dy / pic.height; if (!edited) { edited = true; shape(false); } aimPel(j, ...grab.at); touched = true; reshape(); return; } const s = scale() * pic.height, [x, y] = spin(dx / s, dy / s, -at.tilt * RAD); spots[j] = [spots[j][0] + x, spots[j][1] + y]; edited = touched = true; reshape(); }

/* 왼쪽 어깨와 오른쪽 어깨를 서로 바꿔 짚으면 앞을 보는지 뒤를 보는지도 바꿉니다. */
function across() { const w = Math.cos(at.yaw), d = spots[11][0] - spots[12][0]; if (Math.abs(w) > 0.7 && d * Math.sign(w) < -LEN.chest * 0.45) { at.yaw = w > 0 ? 3.1416 : 0; near = {}; } }

/* 끌기, 두 손가락, 휠, 화살표 */
const ptr = new Map(); let pinch = null, touched = false;
const two = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
/* 손가락이 닿은 곳에서 가장 가까운 점 */
function near1(e) { const r = cv.getBoundingClientRect(), p = every(), H = pic.height * view.z; let j = 0, m = 34; for (const k of pel ? [...DOTS, ...MORE] : DOTS) { const d = Math.hypot(p[k][0] * H + view.x + r.left - e.clientX, p[k][1] * H + view.y + r.top - e.clientY) - (k === pick ? 6 : 0); if (d < m) { m = d; j = k; } } return j; }
cv.addEventListener('pointerdown', e => {
  if (!pic || !body) return; cancelAnimationFrame(raf); try { cv.setPointerCapture(e.pointerId); } catch (x) {} ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = ptr.size === 2 ? two() : null;
  if (mode === 'dots') { grab = ptr.size === 1 ? { j: near1(e) } : null; if (grab && grab.j) { pick = grab.j; knobs(); } draw(); }
});
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p || !pic) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; const W = pic.width * view.z, H = pic.height * view.z;
  if (mode !== 'all') {
    if (grab && grab.j) { move(grab.j, dx / view.z, dy / view.z); return; }
    if (ptr.size === 1) { view.x += dx; view.y += dy; } else if (pinch) { const n = two(), r = cv.getBoundingClientRect(), k = Math.max(0.2, Math.min(12, view.z * (n.d / pinch.d))) / view.z; view = { z: view.z * k, x: n.x - r.left - (pinch.x - r.left - view.x) * k, y: n.y - r.top - (pinch.y - r.top - view.y) * k }; pinch = n; }
    draw(); return;
  }
  touched = true;
  if (ptr.size === 1) { at.x = keep(at.x + dx / W); at.y = keep(at.y + dy / H); }
  else if (pinch && ptr.size === 2) {
    /* 두 손가락 가운데를 중심으로 키우고 돌립니다. */
    const n = two(), r = cv.getBoundingClientRect(), old = at.len, k = (at.len = size(at.len * (n.d / pinch.d))) / old, t = Math.atan2(Math.sin(n.a - pinch.a), Math.cos(n.a - pinch.a)), hx = at.x * W + view.x + r.left - pinch.x, hy = at.y * H + view.y + r.top - pinch.y;
    at.x = keep((n.x + k * (hx * Math.cos(t) - hy * Math.sin(t)) - r.left - view.x) / W); at.y = keep((n.y + k * (hx * Math.sin(t) + hy * Math.cos(t)) - r.top - view.y) / H); at.tilt = wrap(at.tilt + t / RAD); pinch = n; knobs(); reshape(); return;
  }
  body.k = (edited && pose ? pose.s : scale()) * unit; draw();
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (!ptr.delete(e.pointerId)) return; pinch = null; if (mode === 'hips') return; if (mode === 'dots') { grab = null; if (!ptr.size && pic) { across(); knobs(); reshape(); } } else if (!ptr.size) settle(); });
let rest = 0; const later = () => { clearTimeout(rest); rest = setTimeout(() => { if (mode === 'all') settle(); }, 260); };
cv.addEventListener('wheel', e => {
  if (!pic || !spots) return; e.preventDefault();
  if (mode !== 'all') { const r = cv.getBoundingClientRect(), k = Math.max(0.2, Math.min(12, view.z * Math.exp(-e.deltaY * 0.001))) / view.z, x = e.clientX - r.left, y = e.clientY - r.top; view = { z: view.z * k, x: x - (x - view.x) * k, y: y - (y - view.y) * k }; draw(); return; }
  touched = true; if (e.shiftKey) at.tilt = wrap(at.tilt + (e.deltaY || e.deltaX) * 0.05); else at.len = size(at.len * Math.exp(-e.deltaY * 0.001)); knobs(); reshape(); later();
}, { passive: false });
cv.addEventListener('keydown', e => {
  const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!pic || !spots) return;
  /* 자판으로는 Enter 로 다음 점을 고릅니다. */
  if (mode === 'dots' && e.key === 'Enter') { e.preventDefault(); { const l = [...DOTS, ...MORE]; pick = l[(l.indexOf(pick) + 1) % l.length]; } say(NAME[pick]); knobs(); draw(); return; }
  if (!k) return; e.preventDefault(); if (mode === 'hips') return; if (mode === 'dots') { if (pick) move(pick, k[0] * 4 / view.z, k[1] * 4 / view.z); return; }
  touched = true; at.x = keep(at.x + k[0] * 0.02); at.y = keep(at.y + k[1] * 0.02); draw(); later();
});
$('#pSize').oninput = e => { at.len = size(0.8 * Math.exp(+e.target.value)); touched = true; reshape(); }; $('#pSize').onchange = () => settle();
$('#pTilt').oninput = e => { const v = +e.target.value; at.tilt = [-90, 0, 90].find(a => Math.abs(a - v) < 3) ?? v; e.target.setAttribute('aria-valuetext', at.tilt + '도'); touched = true; reshape(); }; $('#pTilt').onchange = () => { knobs(); settle(); };
$('#pSide').onclick = e => { const b = e.target.closest('button'); if (b && body) side(+b.dataset.v); };
$('#pMode').onclick = e => { const b = e.target.closest('button'); if (!b || !body) return; const was = mode; mode = b.dataset.v; pick = 0; if (mode === 'hips' || was === 'hips') shape(true); say(''); knobs(); settle(); };
for (const [q, k] of HIP) $(q).oninput = e => { const v = +e.target.value; hip[k] = Math.abs(v) < 2 ? 0 : v; edited = touched = true; knobs(); reshape(); };
$('#pDeep').onclick = e => { const b = e.target.closest('button'); if (!b || !pick) return; if (pick > 32) { const k = pick === 33 ? 'dip' : 'spin', v = Math.max(15, Math.abs(hip[k])), z = [v, -v].map(q => { hip = { ...hip, [k]: q }; return [pelAt(pick)[2], q]; }).sort((a, c) => (c[0] - a[0]) * +b.dataset.v); hip = { ...hip, [k]: z[0][1] }; edited = touched = true; shape(true); knobs(); draw(); return; } const j = pick === 23 ? 11 : pick === 24 ? 12 : pick; if (j < 13) { delete near[11]; delete near[12]; } near[j] = +b.dataset.v; edited = touched = true; shape(true); knobs(); draw(); };
$('#pReset').onclick = () => { if (!body) return; at = { ...START, yaw: at.yaw }; spots = null; near = {}; hip = { ...FLAT }; edited = false; pick = 0; touched = true; shape(true); say(''); knobs(); settle(); };
new ResizeObserver(() => { if (pic) { view = room(); draw(); } }).observe(cv.parentElement);
const fail = e => { console.error(e); toast('캐릭터를 불러오지 못했습니다. 인터넷을 확인해 주세요.', 'err'); };
const end = v => { const f = done; done = pic = null; turn++; ptr.clear(); grab = null; if (f) f(v); };

/* 장면에서 자세를 먼저 읽어 봅니다. 잘 읽히면 그 자세에서 시작하고, 어긋난 점만 고치면 됩니다. */
async function guess(c, me) {
  const rd = await stillReader(), r = await rd.see(c); if (me !== turn || touched || !pic || !r.p || !r.w) return false;
  /* 사람이 화면 위쪽에서 잘려 있으면 머리가 안 나온 것입니다. 이때 읽은 자세는 몸을 화면 안에 억지로 구겨 넣은 것이라 쓰지 않습니다. */
  const m = r.mask; if (m) { let n = 0; for (let x = 0; x < m.w; x++) if (m.a[x + m.w * 2] > 0.5) n++; if (n > m.w * 0.04) return false; }
  const p = r.p, H = c.width / c.height, inside = DOTS.filter(j => p[j][0] > -0.02 && p[j][0] < 1.02 && p[j][1] > -0.02 && p[j][1] < 1.02 && p[j][3] > 0.6);
  if (inside.length < 7 || Math.max(Math.hypot((p[11][0] - p[23][0]) * H, p[11][1] - p[23][1]), Math.hypot((p[23][0] - p[27][0]) * H, p[23][1] - p[27][1])) < 0.12) return false;
  const T = take(r.w), F = T.chest[2], yaw = Math.atan2(-F[0], F[2]), q = {}; for (const j of DOTS) q[j] = [p[j][0] * H, p[j][1]];
  at.yaw = [0, 1.5708, -1.5708, 3.1416].reduce((a, b) => (Math.cos(b - yaw) > Math.cos(a - yaw) ? b : a)); near = {};
  for (const [root, g] of [[11, 0], [12, 1]]) for (const k of [0, 1]) { const z = T.bone[root][k][2]; if (Math.abs(z) > 0.4) near[13 + k * 2 + g] = Math.sign(z); }
  const s = build({ p: q, yaw: at.yaw, tilt: 0, near }).s, h = hipOf(q); at = { ...at, x: h[0] / H, y: h[1], len: s * LEG, tilt: 0 }; spots = {}; for (const j of DOTS) spots[j] = [(q[j][0] - h[0]) / s, (q[j][1] - h[1]) / s];
  edited = true; return true;
}

$('#pOk').onclick = () => {
  if (!body || !spots) return; shape(true); const p = dots(), h = hipOf(p), H = pic.height / pic.width, tilt = edited ? Math.atan2(p[11][0] + p[12][0] - 2 * h[0], 2 * h[1] - p[11][1] - p[12][1]) : at.tilt * RAD;
  end({ img: body.img, box: body.box, at: body.at, k: body.k, hip: [h[0] * H, h[1]], rot: 0, tilt, yaw: at.yaw, mark: edited ? { p, yaw: at.yaw, tilt: at.tilt * RAD, near: { ...near }, hip: hipOff(), k: pose.s } : null });
};
$('#pSkip').onclick = () => end(null);

export const Spot = {
  get on() { return !!done; },
  init({ leave }) { $('#spot [data-back]').innerHTML = ic('chevron-left'); $('#spot [data-back]').onclick = leave; $('#pReset').innerHTML = ic('rotate-ccw'); },
  /* 자리를 잡으면 read.mjs 의 widen 이 쓰는 값과 짚은 관절(mark)을, 맞추지 않기를 누르면 null 을 돌려줍니다. */
  ask(p, more) {
    /* 읽는 동안 장면 그림이 바뀔 수 있어 옮겨 둡니다. */
    const c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d', { willReadFrequently: true }).drawImage(p, 0, 0); pic = c; view = null;
    if (!more) at = { ...START }; else at = { ...at, tilt: 0 }; $('#pT').textContent = more ? '자세 다시 잡기' : '자세 잡기'; $('#pSkip').hidden = !more;
    mode = 'all'; pick = 0; near = {}; hip = { ...FLAT }; sideOn = null; edited = touched = false; spots = null; body = null; $('#pOk').disabled = true; say('자세를 찾는 중입니다.'); knobs(); draw();
    const me = ++turn;
    (async () => {
      await Stage.use('mina'); if (me !== turn) return; shape(true); $('#pOk').disabled = false; view = null; knobs(); settle(true); await nap(60);
      let ok = false; try { ok = await guess(c, me); } catch (e) { console.warn(e); } if (me !== turn) return;
      if (ok) { shape(true); knobs(); settle(); } say(ok ? '어긋난 곳은 관절에서 고쳐 주세요.' : more ? '바뀐 장면에 다시 맞춰 주세요.' : '');
    })().catch(fail);
    return new Promise(ok => { done = ok; });
  },
  close() { end(null); }
};
