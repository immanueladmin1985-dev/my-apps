/* 그림으로 만든 인물(추리 게임의 증인). 단발머리 아바타의 수어 동작을 그대로 받아, 몸집이 다른 그림 인물에게 옮깁니다.
   <이름>.bin 은 앞, 옆, 뒤 그림으로 만든 입체와 표정 그림을 한데 묶은 파일이고, rig.json 은 단발머리의 뼈와 몸 앞면 깊이입니다. */
import * as THREE from '../../vendor/three/three.module.min.js';
import { makeDoll, handsOf } from './dollview.mjs';
import { handScale } from './hand.mjs';
import { BONES } from './bones.mjs';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), DIR = new URL('./', import.meta.url).href;
const get = async (u, how) => { const r = await fetch(DIR + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r[how](); };
const TYPES = { f4: Float32Array, u2: Uint16Array, u4: Uint32Array, u1: Uint8Array }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), slide = v => { const u = clamp(v, 0, 1); return u * u * (3 - 2 * u); };

/* ---------- 파일 풀기 ---------- */
async function unpack(buf) {
  const D = new DataView(buf), n = D.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n;
  const raw = await new Response(new Blob([new Uint8Array(buf, at + head.mesh[0], head.mesh[1])]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), A = {};
  for (const [k, t, off, len, lo, hi] of head.arrays) { const a = new TYPES[t](raw.slice(off, off + len * TYPES[t].BYTES_PER_ELEMENT)); A[k] = lo === undefined ? a : Float32Array.from(a, v => lo + (v / 65535) * (hi - lo)); }
  const pics = {}; await Promise.all(Object.entries(head.pics).map(async ([k, [off, len]]) => { const b = await createImageBitmap(new Blob([new Uint8Array(buf, at + off, len)], { type: 'image/webp' })), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d', { willReadFrequently: true }).drawImage(b, 0, 0); b.close(); pics[k] = c; }));
  const unit = a => Float32Array.from(a, v => v / 255), flat = a => a && unit(a);
  /* 뼈 무게는 한 칸(0~255)으로 줄여 담아 넷을 더해도 꼭 255 가 되지 않습니다. 그대로 쓰면 점마다 조금씩 어긋나 옷의 줄무늬와 끝단이 울퉁불퉁해지므로, 더해서 1이 되게 맞춥니다. */
  const whole = a => { const o = unit(a); for (let i = 0; i < o.length; i += 4) { const s = o[i] + o[i + 1] + o[i + 2] + o[i + 3]; if (s > 0) for (let k = 0; k < 4; k++) o[i + k] /= s; } return o; };
  return {
    front: { pos: A.fpos, uv: A.fuv, uvs: A.fuvs }, back: { pos: A.bpos, uv: A.buv, uvs: A.buvs }, idx: Array.from(A.idx), ji: head.wide ? A.ji : Uint16Array.from(A.ji), jw: whole(A.jw), sideW: flat(A.sideW), fore: flat(A.fore), armOf: flat(A.armOf), handOf: flat(A.handOf),
    mask: pics.mask, handZ: head.handZ, bones: head.bones, hands: head.hands, marks: head.marks, stuck: 0,
    tex: { front: pics.front, back: pics.back || pics.front, side: pics.side || null, ...(pics.frontArm ? { frontArm: pics.frontArm, backArm: pics.backArm || pics.frontArm } : {}) },
    face: head.face ? { ...head.face, map: pics.faceMap, mask: pics.faceMask } : null
  };
}

/* 몸 앞면의 깊이: 손이 얼굴과 가슴에 닿는 자리를 두 몸에서 맞추는 데 씁니다. */
/* HAND: 손 길이(키 1.6 기준). 얼굴이 작은 인물은 얼굴 크기에 맞춰 줄입니다. */
/* EAR: 비스듬히 볼 때도 앞 그림의 귀를 그대로 쓰는 인물. 나머지는 옆 그림의 귀로 바꿉니다. */
const CELL = 0.02, HAND = 0.258, LONG = 1.5, EDGE = 2.2, THICK = 0.05, JAW = ['hair-2'], EAR = ['helper-1', 'teacher-1', 'friend-1', 'cook-2', 'nurse-2', 'singer-2', 'farmer-2'];
/* 칸마다 잰 깊이를 넓게 이어 매끈한 면으로 만듭니다. 칸을 넘을 때 값이 계단처럼 바뀌면 손이 앞뒤로 튀어 떨려 보입니다. */
const WX = 70, HY = 110, LOW = 5, FAR = 14, SOFT = 5;
function relief(cells) {
  const W = WX * 2 + 1, H = HY + LOW, z = new Float32Array(W * H), far = new Int16Array(W * H).fill(-1); let ring = [];
  for (const [k, v] of cells) { const x = Math.round(k / 1000), y = k - x * 1000, i = (y + LOW) * W + x + WX; if (Math.abs(x) > WX || y < -LOW || y >= HY) continue; z[i] = v; far[i] = 0; ring.push(i); }
  /* 몸 밖은 가장 가까운 가장자리의 깊이에서 0으로 천천히 이어 갑니다. */
  for (let r = 1; ring.length; r++) { const sum = new Map(); for (const i of ring) for (const d of [1, -1, W, -W]) { const j = i + d; if (j < 0 || j >= W * H || far[j] >= 0 || (Math.abs(d) === 1 && Math.floor(i / W) !== Math.floor(j / W))) continue; const e = sum.get(j) || [0, 0]; e[0] += z[i]; e[1]++; sum.set(j, e); } ring = [...sum.keys()]; for (const [j, e] of sum) { z[j] = e[0] / e[1]; far[j] = r; } }
  for (let i = 0; i < z.length; i++) { const u = clamp(far[i] / FAR, 0, 1); z[i] *= 1 - u * u * (3 - 2 * u); }
  for (let t = 0; t < SOFT; t++) for (const d of [1, W]) { const o = z.slice(); for (let i = d; i < z.length - d; i++) z[i] = (o[i - d] + 2 * o[i] + o[i + d]) / 4; }
  const B = u => [(1 - u) ** 3 / 6, (3 * u ** 3 - 6 * u * u + 4) / 6, (-3 * u ** 3 + 3 * u * u + 3 * u + 1) / 6, u ** 3 / 6];
  return (x, y) => { const X = clamp(x / CELL + WX, 1, W - 3), Y = clamp(y / CELL + LOW, 1, H - 3), i = Math.floor(X), j = Math.floor(Y), a = B(X - i), b = B(Y - j); let v = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) v += z[(j + m - 1) * W + i + n - 1] * a[n] * b[m]; return v; };
}

/* 머리가 큰 인물은 팔이 짧아 눈과 이마에 손이 닿지 않습니다. 어깨에서 손목까지를 k 배로 늘이고 손은 그대로 옮깁니다. */
function longer(d, info, k) {
  const n = d.handOf.length;
  for (const s of ['left', 'right']) {
    const S = d.bones.find(b => b.name === s + 'UpperArm').a.slice(), W = d.bones.find(b => b.name === s + 'LowerArm').b, L = Math.hypot(W[0] - S[0], W[1] - S[1]), u = [(W[0] - S[0]) / L, (W[1] - S[1]) / L], add = p => Math.max(0, Math.min(L, (p[0] - S[0]) * u[0] + (p[1] - S[1]) * u[1])) * (k - 1), mine = d.bones.map(b => (b.name.startsWith(s) && /Arm|Hand|Shoulder|Flank/.test(b.name) ? 1 : 0));
    for (const P of [d.front.pos, d.back.pos]) for (let i = 0; i < n; i++) { let w = 0; for (let c = i * 4; c < i * 4 + 4; c++) w += mine[d.ji[c]] * d.jw[c]; if (w < 0.01) continue; const m = add([P[i * 3], P[i * 3 + 1]]) * Math.min(1, w); P[i * 3] += u[0] * m; P[i * 3 + 1] += u[1] * m; }
    const move = p => { const m = add(p); return [p[0] + u[0] * m, p[1] + u[1] * m, p[2]]; }; d.bones.forEach((b, i) => { if (mine[i]) { b.a = move(b.a); b.b = move(b.b); } }); if (info) { const i = info[s]; i.mid = move(i.mid); i.end = move(i.end); i.bare *= k; }
  }
}

/* ---------- 표정 ---------- */
/* 웃는 입 그림에 이가 없는 인물: 입 안의 윗자리에 윗니를 그려 넣습니다. 값은 384칸 그림에서 입이 있는 네모입니다. */
const GUM = { 'cook-2': [154, 283, 235, 336], 'nurse-2': [154, 269, 240, 324], 'painter-2': [158, 259, 237, 309], 'photo-2': [149, 283, 243, 336], 'reporter-2': [149, 280, 245, 338] };
function grin(map, [x0, y0, x1, y1]) {
  const c = map.getContext('2d'), S = map.width / 3, k = S / 384, X = Math.round(S * 2 + x0 * k), Y = Math.round(y0 * k), W = Math.round((x1 - x0) * k), H = Math.round((y1 - y0) * k), p = c.getImageData(X, Y, W, H).data, top = [], low = [];
  for (let x = 0; x < W; x++) { let a = -1, b = -1; for (let y = 0; y < H; y++) if (p[(y * W + x) * 4 + 1] < 135 && (a < 0 || y - b < 14 * k)) { if (a < 0) a = y; b = y; } top.push(a); low.push(b); }
  const deep = Math.max(...low.map((v, i) => v - top[i])), tall = deep * 0.27, on = top.map((v, i) => v >= 0 && low[i] - v > tall * 1.5 ? i : -1).filter(i => i >= 0), l = on[0] + 2 * k, r = on[on.length - 1] - 2 * k, edge = x => { let s = 0, n = 0; for (let i = Math.round(x) - 3; i <= x + 3; i++) if (top[i] >= 0) { s += top[i]; n++; } return s / n + 2.2 * k; }, N = 24, q = 5 * k;
  if (on.length < 20) return;
  c.save(); c.beginPath(); for (let i = 0; i <= N; i++) { const x = l + (r - l) * i / N; c.lineTo(X + x, Y + edge(x)); }
  for (let i = N; i >= 0; i--) { const x = l + (r - l) * i / N, e = Math.min(1, Math.min(x - l, r - x) / q); c.lineTo(X + x, Y + edge(x) + tall * (0.45 + 0.55 * Math.sqrt(e))); }
  c.closePath(); c.fillStyle = '#f8f4ef'; c.fill(); c.restore();
}
/* 칸: 0 기본, 1 눈 감기, 2 웃음, 3 놀람, 4 슬픔, 5 화남 */
function mood(v, blink) {
  const n = k => v[k] || 0, shut = Math.max(blink, n('AK_09_EyeBlinkLeft'), n('AK_10_EyeBlinkRight')), mad = Math.max(n('SX_BrowAngry'), n('SX_EyeAngry'), n('AU_04_BrowLowerer')), up = n('AU_01_InnerBrowRaiser'), sad = Math.max(n('AU_15_LipCornerDepressor'), n('AU_17_ChinRaiser') * 0.7), wide = n('SX_EyeWide'), joy = Math.max(n('HB_07_MouthSmile'), (n('AU_12_LipCornerPuller') - 0.25) * 1.2), open = Math.max(n('AA_VI_10_aa'), n('AA_VI_13_O'));
  const eyes = shut > 0.5 ? 1 : mad > 0.45 && mad > up ? 5 : wide > 0.35 && up < 0.8 ? 3 : up > 0.4 ? (open > 0.3 ? 3 : 4) : joy > 0.45 ? 2 : 0;
  const lips = n('TEETH') > 0.4 || joy > 0.45 ? 2 : open > 0.28 ? 3 : Math.max(sad, n('SX_MouthAngry')) > 0.3 ? (mad > up ? 5 : 4) : 0;
  return [eyes, lips];
}

/* ---------- 인물 ---------- */
let rig = null;
export async function castPerson(id) {
  if (!rig) rig = get('rig.json', 'json').catch(e => { rig = null; throw e; });
  const [R, d] = await Promise.all([rig, get(id + '.bin', 'arrayBuffer').then(unpack)]);
  const root = new THREE.Group(), node = {}, rest = {}; root.scale.setScalar(R.scale);
  for (const [n, par, x, y, z] of R.bones) { const o = new THREE.Object3D(); o.name = n; const p = par ? rest[par] : V(); rest[n] = V(x, y, z); o.position.copy(rest[n]).sub(p); (par ? node[par] : root).add(o); node[n] = o; }
  for (const s of 'LR') node[s + '_UpperArmIn'] = new THREE.Object3D();
  const at0 = n => d.bones.find(b => b.name === n), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), arm = dist(at0('leftUpperArm').a, at0('leftLowerArm').b), info = handsOf(d);
  if (info) { d.hands = true; d.flat = true; d.pull = !EAR.includes(id); d.info = info; info.was = { pos: d.front.pos.slice(), left: { ...info.left }, right: { ...info.right } }; longer(d, info, clamp((d.marks.eye - at0('leftUpperArm').a[1]) * LONG / arm, 1, 1.5)); }
  /* 수어가 잘 보이게 손을 그림보다 조금 크게 */
  if (info) for (const s of ['left', 'right']) Object.assign(info[s], { big: Math.max(1.2, Math.min(HAND, (d.marks.eye - at0('head').a[1]) * 1.5) / (handScale(info[s]) * 0.162)), edge: EDGE });
  if (d.face && GUM[id]) grin(d.face.map, GUM[id]); const doll = makeDoll('cast-' + id, d); root.add(doll.root); if (doll.face && JAW.includes(id)) doll.face.jaw.value = 1;
  /* 얼굴 앞에서도 손이 구별되게 테두리를 진하게 */
  for (const o of doll.hands) {
    const line = o.h.root.children.filter(x => x.isSkinnedMesh)[1], was = line.material.onBeforeCompile;
    line.material.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('vec3(0.40, 0.30, 0.33)', 'vec3(0.30, 0.17, 0.17)'); }; line.material.customProgramCacheKey = () => 'cast-line';
  }

  const bone = n => d.bones.find(b => b.name === n), len = b => Math.hypot(b.a[0] - b.b[0], b.a[1] - b.b[1], b.a[2] - b.b[2]), sides = { left: 'L', right: 'R' };
  /* 두 몸의 높이 맞추기: 골반, 어깨, 입, 코, 눈, 머리 끝. 얼굴이 큰 인물도 입과 눈 바로 곁에서는 손 크기만큼만 움직입니다. */
  const M = R.marks, N = d.marks, big = doll.hands.length ? (doll.hands[0].h.scale * 0.162) / M.hand : 1, by = (a, b, v) => [a + v, b + v * big];
  const ys = [[0, 0], [rest.Pelvis.y, bone('hips').a[1]], [rest.L_UpperArm.y, (bone('leftUpperArm').a[1] + bone('rightUpperArm').a[1]) / 2], by(M.mouth, N.mouth, -0.012), by(M.mouth, N.mouth, 0.007), [M.mouth + (M.eye - M.mouth) * 0.4, (N.mouth + N.eye) / 2], by(M.eye, N.eye, -0.016), by(M.eye, N.eye, 0.03), [M.top, N.crown]].filter((p, i, l) => !i || (p[0] > l[i - 1][0] && p[1] > l[i - 1][1]));
  /* 높이를 잇는 길이 꺾이면 손이 그 높이를 지날 때마다 덜컥거리므로, 오르기만 하는 매끈한 곡선으로 잇습니다. */
  const gap = ys.slice(1).map((p, i) => p[0] - ys[i][0]), rise = gap.map((h, i) => (ys[i + 1][1] - ys[i][1]) / h), lean = ys.map((p, i) => { if (!i) return rise[0]; if (i === rise.length) return rise[i - 1]; const a = 2 * gap[i] + gap[i - 1], b = gap[i] + 2 * gap[i - 1]; return (a + b) / (a / rise[i - 1] + b / rise[i]); });
  const high = y => { const e = ys.length - 1; if (y <= ys[0][0]) return ys[0][1] + rise[0] * (y - ys[0][0]); if (y >= ys[e][0]) return ys[e][1] + rise[e - 1] * (y - ys[e][0]); let i = 0; while (y > ys[i + 1][0]) i++; const h = gap[i], u = (y - ys[i][0]) / h, v = 1 - u; return ys[i][1] * (1 + 2 * u) * v * v + lean[i] * h * u * v * v + ys[i + 1][1] * u * u * (3 - 2 * u) - lean[i + 1] * h * u * u * v; };
  const armR = rest.L_UpperArm.distanceTo(rest.L_Forearm) + rest.L_Forearm.distanceTo(rest.L_Hand), sx = (Math.abs(bone('leftUpperArm').a[0]) + len(bone('leftUpperArm')) + len(bone('leftLowerArm'))) / (rest.L_UpperArm.x + armR);
  const Fv = relief(new Map(R.front)), mine = new Map(), P = d.front.pos;
  for (let i = 0; i < d.armOf.length; i++) { if (d.armOf[i] > 0.3) continue; const k = Math.round(P[i * 3] / CELL) * 1000 + Math.round(P[i * 3 + 1] / CELL), v = mine.get(k); if (v === undefined || v < P[i * 3 + 2]) mine.set(k, P[i * 3 + 2]); }
  const Fd = relief(mine), fx = N.eyeX ? Math.max(sx, N.eyeX / M.eyeX) : sx, side = (x, y) => { const e = slide((y - M.mouth + 0.08) / 0.08), a = Math.abs(x), v = Math.min(a, 0.08) * fx + Math.max(0, a - 0.08) * sx; return x * sx * (1 - e) + Math.sign(x) * v * e; }, map = p => { const y = high(p.y), x = side(p.x, p.y), near = slide((0.32 - Math.abs(p.x)) / 0.16); return V(x, y, (Fd(x, y) + (p.z - Fv(p.x, p.y)) * sx) * near + p.z * sx * (1 - near)); };
  const size = doll.hands.length ? big : sx;

  /* 인형에게 줄 자세 한 장면 */
  const C = { n: 1, fps: 30, q: new Float32Array(BONES.length * 4), x: new Float32Array(1), up: new Float32Array(1), face: new Float32Array(9) }; for (let i = 0; i < BONES.length; i++) C.q[i * 4 + 3] = 1;
  const AT = Object.fromEntries(BONES.map((b, i) => [b, i * 4])), set = (n, q) => q.toArray(C.q, AT[n]), L = n => node[n].quaternion, W = n => node[n].getWorldQuaternion(Q()), at = n => node[n].getWorldPosition(V());
  const FING = [['Thumb', ['Metacarpal', 'Proximal', 'Distal']], ...['Index', 'Middle', 'Ring', 'Little'].map(f => [f, ['Proximal', 'Intermediate', 'Distal']])];
  /* 팔 하나를 손목 자리 T 에 닿게 굽힙니다. 팔꿈치는 원래 동작의 쪽으로 두되, 손목이 덜 꺾이게 swing 만큼 돌립니다. */
  const arms = Object.fromEntries(Object.keys(sides).map(n => { const l1 = len(bone(n + 'UpperArm')), l2 = len(bone(n + 'LowerArm')); return [n, { l1, l2, most: (l1 + l2) * 0.999, soft: (l1 + l2) * 0.04, least: Math.abs(l1 - l2) * 1.05 + 0.02 }]; }));
  /* 팔이 거의 다 펴질 때 팔꿈치가 갑자기 튀지 않게, 끝으로 갈수록 조금씩만 더 폅니다. */
  const stretch = (d, A) => { const a = A.most - A.soft; return Math.max(A.least, d > a ? a + A.soft * (1 - Math.exp((a - d) / A.soft)) : d); };
  const poleOf = s => { const a = at(s + '_UpperArm'), axis = at(s + '_Hand').sub(a).normalize(), pole = at(s + '_Forearm').sub(a); pole.addScaledVector(axis, -pole.dot(axis)).add(V(0, -0.006, -0.002)); return { axis, pole }; };
  function elbow(A, S, T, { axis, pole }, swing) {
    const dir = T.clone().sub(S), D = stretch(dir.length(), A); dir.normalize();
    const out = pole.clone().applyQuaternion(Q().setFromUnitVectors(axis, dir)); out.addScaledVector(dir, -out.dot(dir)).normalize(); if (swing) out.applyAxisAngle(dir, swing);
    const ca = (A.l1 * A.l1 + D * D - A.l2 * A.l2) / (2 * A.l1 * D), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    return { E: S.clone().addScaledVector(dir, A.l1 * ca).addScaledVector(out, A.l1 * sa), H: S.clone().addScaledVector(dir, D) };
  }
  function reach(side, s, T, swing) {
    const S = doll.node[side + 'UpperArm'].getWorldPosition(V()), { E, H } = elbow(arms[side], S, T, poleOf(s), swing), X = V(s === 'L' ? 1 : -1), turn = (q, to) => Q().setFromUnitVectors(X.clone().applyQuaternion(q), to).multiply(q), fore = H.sub(E).normalize();
    return [turn(W(s + '_UpperArm'), E.clone().sub(S).normalize()), turn(W(s + '_Forearm'), fore), fore];
  }
  /* 사람 손목은 직각 넘게 꺾이지 않으므로, 넘는 만큼은 손을 팔 쪽으로 눕힙니다. */
  const BEND = 92 * Math.PI / 180;
  function ease(q, s, fore) { const d = V(s === 'L' ? 1 : -1).applyQuaternion(q), a = d.angleTo(fore); return a <= BEND ? q : Q().setFromAxisAngle(d.clone().cross(fore).normalize(), (a - BEND) * 0.85).multiply(q); }

  /* 두 손목이 갈 자리를, 원래 동작의 손목에서 얼마나 옮겨야 하는지로 셈합니다. */
  function aims(pose) {
    if (pose) { set('hips', L('Pelvis')); set('spine', L('Spine')); set('chest', Q().copy(L('Spine1')).multiply(L('Spine2'))); set('neck', L('Neck')); set('head', L('Head')); }
    const G = {};
    for (const [side, s] of Object.entries(sides)) {
      const w = at(s + '_Hand'), c = at(s + '_Finger2').lerp(at(s + '_Finger12'), 0.85).sub(w);
      /* 얼굴 가까이에서는 얼굴에 가장 가까운 손끝이 닿는 자리를 맞춥니다. 있다는 엄지, 괜찮다는 새끼손가락이 닿습니다. */
      const ends = [0, 1, 2, 3, 4].map(i => { const e = at(`${s}_Finger${i}2`); return e.addScaledVector(e.clone().sub(at(`${s}_Finger${i}1`)), 0.9); }), off = ends.map((e, i) => Math.abs(e.z - Fv(e.x, e.y)) + (i === 1 ? 0 : 0.006) + Math.max(0, R.marks.mouth - 0.05 - e.y)), least = Math.min(...off), pull = off.map(v => Math.exp((least - v) / 0.008)), all = pull.reduce((x, y) => x + y, 0);
      const tip = ends.reduce((v, e, i) => v.addScaledVector(e, pull[i] / all), V()), up = slide((tip.y - R.marks.mouth + 0.11) / 0.12); tip.sub(w); c.lerp(tip, up * 0.9); G[side] = { s, q: W(s + '_Hand'), c, up, w, ends, mid: w.clone().add(c) };
      if (!pose) continue;
      set(side + 'Shoulder', L(s + '_Clavicle')); set(side + 'UpperArm', L(s + '_UpperArm')); set(side + 'LowerArm', L(s + '_Forearm')); set(side + 'Hand', L(s + '_Hand'));
      FING.forEach(([f, ps], i) => ps.forEach((p, k) => set(side + f + p, L(`${s}_Finger${i}${k || ''}`))));
    }
    /* 두 손이 가까우면 가운데 자리만 옮기고, 손끼리의 간격은 손 크기대로 둡니다. 두 손이 다 얼굴에 있으면 눈과 볼을 따릅니다. */
    const a = G.left, b = G.right, k = slide((0.36 - a.mid.distanceTo(b.mid)) / 0.16) * (1 - 0.9 * Math.min(a.up, b.up)), m0 = a.mid.clone().add(b.mid).multiplyScalar(0.5), m1 = map(m0);
    for (const g of [a, b]) g.want = map(g.mid).lerp(m1.clone().add(g.mid.clone().sub(m0).multiplyScalar(size)), k).sub(g.c.clone().multiplyScalar(size));
    /* 손목이 배나 앞치마 속에 묻히면 팔과 손이 끊겨 보입니다. 묻힌 만큼 앞으로 꺼냅니다. 두 손이 맞닿아 있으면 같이 꺼냅니다. */
    const sunk = [a, b].map(g => { const w = g.want, z = Math.max(...[1, 1.25, 1.5].map(v => Fd(w.x * v, w.y))) + THICK - w.z; return clamp(z, 0, 0.16) * (1 - g.up); }), most = Math.max(...sunk); [a, b].forEach((g, i) => { g.want.z += sunk[i] + (most - sunk[i]) * k; });
    /* 얼굴이 단발머리보다 둥글고 커서 손끝이 살 속에 묻히면, 단발머리에서 떠 있던 만큼이 되게 앞으로 꺼냅니다. */
    [a, b].forEach(g => { let out = 0; for (const e of g.ends) { const lift = e.z - Fv(e.x, e.y); if (lift > 0.05) continue; const p = e.clone().sub(g.w).multiplyScalar(size).add(g.want); out = Math.max(out, Fd(p.x, p.y) + Math.max(lift, 0.004) - p.z); } g.want.z += clamp(out, 0, 0.07) * g.up; });
    return G;
  }
  /* 동작 하나의 모든 장면에서 미리 셈해 앞뒤 장면과 고르게 섞습니다. 손이 턱이나 가슴 앞을 빠르게 지날 때 덜컥거리지 않습니다.
     장면마다 여덟 칸: 두 손목을 옮길 거리(셋씩)와 두 팔꿈치를 돌릴 각도 */
  const plans = new WeakMap(), GO = Array.from({ length: 25 }, (_, i) => (i - 12) * Math.PI / 18); let plan = null;
  const blur = (v, n, c, times) => { for (let t = 0; t < times; t++) { const o = v.slice(); for (let f = 0; f < n; f++) for (const k of c) { const g = d => o[clamp(f + d, 0, n - 1) * 8 + k]; v[f * 8 + k] = (g(-2) + 4 * g(-1) + 6 * g(0) + 4 * g(1) + g(2)) / 16; } } };
  function smoothPlan(n, at) {
    const v = new Float32Array(n * 8), seen = [];
    for (let f = 0; f < n; f++) { at(f); const G = aims(true); doll.pose(C, 0, 0, 0); const hip = doll.node.hips.getWorldPosition(V()).sub(V(...bone('hips').a)); seen.push(['left', 'right'].map((side, h) => { const g = G[side]; g.want.clone().sub(g.w).toArray(v, f * 8 + h * 3); return { w: g.w, S: doll.node[side + 'UpperArm'].getWorldPosition(V()).sub(hip), pole: poleOf(g.s), hand: V(h ? -1 : 1).applyQuaternion(g.q) }; })); }
    blur(v, n, [0, 1, 2, 3, 4, 5], 5);
    ['left', 'right'].forEach((side, h) => {
      const A = arms[side], K = GO.length, from = []; let cost = null;
      for (let f = 0; f < n; f++) {
        const e = seen[f][h], T = V().fromArray(v, f * 8 + h * 3).add(e.w), now = GO.map(go => { const { E, H } = elbow(A, e.S, T, e.pole, go), bend = H.sub(E).angleTo(e.hand) * 57.3, over = Math.max(0, E.y - e.S.y - 0.05), into = Math.max(0, Math.abs(e.S.x) * 0.75 - E.x * Math.sign(e.S.x)); return Math.max(0, bend - 55) ** 2 + 0.12 * (go * 57.3) ** 2 + 60000 * over * over + 20000 * into * into; });
        if (!cost) { cost = now; from.push(null); continue; }
        const b = new Int8Array(K), next = now.map((c, k) => { let m = 1e12; for (let j = Math.max(0, k - 2); j <= Math.min(K - 1, k + 2); j++) { const x = cost[j] + 150 * (j - k) ** 2; if (x < m) { m = x; b[k] = j; } } return c + m; }); cost = next; from.push(b);
      }
      let k = cost.indexOf(Math.min(...cost)); for (let f = n - 1; f >= 0; f--) { v[f * 8 + 6 + h] = GO[k]; if (f) k = from[f][k]; }
    });
    blur(v, n, [6, 7], 6); return v;
  }
  function solve(f) {
    const G = aims(true), hip = V(...bone('hips').a);
    if (plan) { const n = plan.length / 8, i = clamp(Math.floor(f), 0, n - 1), j = Math.min(n - 1, i + 1), u = clamp(f - i, 0, 1); [G.left, G.right].forEach((g, h) => { g.want.fromArray(plan, i * 8 + h * 3).lerp(V().fromArray(plan, j * 8 + h * 3), u).add(g.w); g.swing = plan[i * 8 + 6 + h] * (1 - u) + plan[j * 8 + 6 + h] * u; }); }
    for (let r = 0; r < 4; r++) {
      doll.pose(C, 0, 0, 0); if (r === 3) break; const move = doll.node.hips.getWorldPosition(V()).sub(hip), par0 = Q(); for (const n of ['hips', 'spine', 'chest']) par0.multiply(Q().fromArray(C.q, AT[n]));
      doll.hands.forEach(o => {
        const g = G[o.s], T = g.want.clone().add(move); if (r) g.fix.add(T.clone().sub(o.h.root.getWorldPosition(V())).clampLength(0, 0.06)); else g.fix = V(); const seen = r ? o.h.root.getWorldPosition(V()).sub(doll.node[o.s + 'LowerArm'].getWorldPosition(V())).normalize() : null;
        const [qu, ql, fore] = reach(o.s, g.s, T.add(g.fix), g.swing || 0), par = par0.clone().multiply(Q().fromArray(C.q, AT[o.s + 'Shoulder']));
        set(o.s + 'UpperArm', par.invert().multiply(qu)); set(o.s + 'LowerArm', qu.clone().invert().multiply(ql)); set(o.s + 'Hand', ql.clone().invert().multiply(ease(g.q, g.s, seen || fore)));
      });
    }
  }
  /* 표정은 바뀔 때 살짝 섞어 넘기고, 눈을 감고 뜰 때는 겹쳐 보이지 않게 바로 바꿉니다. */
  const swap = [0, 1].map(() => ({ was: 0, now: 0, t: -1e9 })), put = (u, s, now) => { const k = clamp((now - s.t) / 70, 0, 1); u.value.set(s.was, s.now, k); return k < 1; };
  const back = V(), spot = {};
  return {
    id, motion: 'mina', fps: R.fps, root, node, morph: [], bones: R.bones.map(b => node[b[0]]), top: (d.marks.top - R.marks.hair) * R.scale + R.top,
    /* 새 동작을 걸 때 부릅니다. at(f) 는 뼈만 f 째 장면으로 움직이는 함수입니다. */
    plan(word, at) {
      if (!plans.has(word)) { back.copy(root.position); plans.set(word, smoothPlan(word.frames, f => { at(f); root.position.set(0, 0, 0); root.scale.setScalar(1); root.updateMatrixWorld(true); })); root.position.copy(back); root.scale.setScalar(R.scale); }
      plan = plans.get(word);
    },
    /* 뼈를 다 움직인 뒤에 부릅니다. 셈은 크기 1, 자리 0 에서 하고 되돌립니다. 표정이 넘어가는 중이면 참 */
    after(fx, blink, f) {
      back.copy(root.position); root.position.set(0, 0, 0); root.scale.setScalar(1); root.updateMatrixWorld(true); solve(f); root.position.copy(back); root.scale.setScalar(R.scale); root.updateMatrixWorld(true);
      if (!doll.face) return false; const now = performance.now(), next = mood(fx, blink); next.forEach((n, i) => { const s = swap[i]; if (n !== s.now) { s.was = n === 1 || s.now === 1 ? n : s.now; s.now = n; s.t = now; } });
      const a = put(doll.face.eye, swap[0], now), b = put(doll.face.lip, swap[1], now); return a || b;
    },
    /* 옆에서 볼 때 얼굴을 옆 그림으로 바꿉니다. 카메라를 옮긴 뒤에 부르고, 바뀌는 중이면 참 */
    look: (camera, dt) => doll.seen(camera, dt),
    /* 단발머리의 높이가 이 인물에게서는 어디인지(화면 잡기) */
    level(y) { const o = root.position.y; return high((y - o) / R.scale) * R.scale + o; },
    spot(s, out) { const o = doll.hands.find(h => h.s === (s === 'L' ? 'left' : 'right')); return o.h.root.children[0].localToWorld(out.set(s === 'L' ? 0.07 : -0.07, 0, 0)); }
  };
}
