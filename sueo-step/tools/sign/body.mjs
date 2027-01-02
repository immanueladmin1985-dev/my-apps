/* 앱에 나오는 아바타(avatar/our)의 뼈와 살갗을 그대로 읽어, 손끝과 얼굴 자리를 cm 로 재는 도구(개발용).
   만들기(make.mjs)와 점검(check.mjs)이 모두 이 파일의 같은 살갗을 씁니다. 아바타 모양이 바뀌면 닿는 자리도 저절로 따라 바뀝니다.
   자리: x 는 인물의 왼쪽(+), y 는 바닥에서의 높이, z 는 앞(+). 모두 cm 이고, 어깨 높이는 약 124.7 입니다. */
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* 돌림(쿼터니언 [x,y,z,w]) */
export const Q = {
  id: [0, 0, 0, 1],
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  inv: a => [-a[0], -a[1], -a[2], a[3]],
  rot(q, v) { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; },
  axis(a, ang) { const u = unit(a), s = Math.sin(ang / 2); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(ang / 2)]; },
  norm(q) { const l = Math.hypot(...q) || 1; return q.map(x => x / l); },
  slerp(a, b, t) { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d)); const th = Math.acos(d); if (th < 1e-5) return Q.norm(a.map((x, i) => x + (s * b[i] - x) * t)); const k0 = Math.sin((1 - t) * th) / Math.sin(th), k1 = s * Math.sin(t * th) / Math.sin(th); return a.map((x, i) => x * k0 + b[i] * k1); },
  /* 세 축(서로 수직인 X, Y, Z)으로 가는 돌림 */
  basis(X, Y, Z) { const m = [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]], t = m[0] + m[4] + m[8]; let q; if (t > 0) { const s = 2 * Math.sqrt(t + 1); q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; } else if (m[0] > m[4] && m[0] > m[8]) { const s = 2 * Math.sqrt(1 + m[0] - m[4] - m[8]); q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; } else if (m[4] > m[8]) { const s = 2 * Math.sqrt(1 + m[4] - m[0] - m[8]); q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; } else { const s = 2 * Math.sqrt(1 + m[8] - m[0] - m[4]); q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; } return Q.norm(q); },
  ang: (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])))
};

/* ---------- 파일 읽기 ---------- */
function glb(file) {
  const raw = gunzipSync(fs.readFileSync(file)), n = raw.readUInt32LE(12), js = JSON.parse(raw.subarray(20, 20 + n).toString()), bin = raw.subarray(28 + n);
  const T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, W = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const acc = i => { const a = js.accessors[i], v = js.bufferViews[a.bufferView], C = T[a.componentType], w = W[a.type], st = v.byteStride || w * C.BYTES_PER_ELEMENT, o = (v.byteOffset || 0) + (a.byteOffset || 0), out = new Float64Array(a.count * w), dv = new DataView(bin.buffer, bin.byteOffset), g = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType], mx = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1; for (let k = 0; k < a.count; k++) for (let c = 0; c < w; c++) out[k * w + c] = dv[g](o + k * st + c * C.BYTES_PER_ELEMENT, true) / mx; return out; };
  return { js, acc };
}
/* 인물 하나: 뼈 차례와 길이, 살갗 점(쉬는 자세)과 뼈 무게 */
export function person(who = 'woman') {
  const dir = ROOT + 'avatar/our/', rig = JSON.parse(fs.readFileSync(dir + 'rig.json', 'utf8')), bones = [], mesh = [];
  for (const f of [`head-${who}.bin`, `body-${who}.bin`]) {
    const { js, acc } = glb(dir + f), par = {}; js.nodes.forEach((n, i) => (n.children || []).forEach(c => { par[c] = i; }));
    if (!bones.length) { const walk = i => { const n = js.nodes[i]; if (n.mesh === undefined) { const p = par[i]; bones.push({ name: n.name, t: (n.translation || [0, 0, 0]).map(x => x * 100), q: n.rotation || Q.id, up: p === undefined ? -1 : bones.findIndex(b => b.node === p && b.f === f), node: i, f }); } (n.children || []).forEach(walk); }; js.scenes[0].nodes.forEach(walk); }
    js.nodes.forEach((n, i) => { if (n.mesh === undefined) return; const sk = n.skin === undefined ? null : js.skins[n.skin].joints.map(j => js.nodes[j].name); let at = par[i]; js.meshes[n.mesh].primitives.forEach(pr => { const P = acc(pr.attributes.POSITION), ix = pr.indices === undefined ? null : acc(pr.indices), name = (pr.material !== undefined && js.materials[pr.material].name) || n.name; mesh.push({ name, node: n, at: at === undefined ? null : js.nodes[at].name, P: P.map(x => x * 100), ix, J: sk && acc(pr.attributes.JOINTS_0), W: sk && acc(pr.attributes.WEIGHTS_0), sk }); }); });
  }
  const no = Object.fromEntries(bones.map((b, i) => [b.name, i])), p = { who, rig, bones, no, mesh, scale: rig.scale };
  p.rest = fk(p, () => null, [0, 0, 0]); return p;
}
/* 뼈마다 온 세상에서의 돌림 q 와 자리 t. rot(이름)이 없으면 쉬는 자세 */
export function fk(p, rot, move) {
  const out = new Array(p.bones.length); p.bones.forEach((b, i) => { const r = rot(b.name) || b.q; if (b.up < 0) { out[i] = { q: r, t: add(b.t, move) }; return; } const u = out[b.up]; out[i] = { q: Q.mul(u.q, r), t: add(u.t, Q.rot(u.q, b.t)) }; }); return out;
}
/* 동작 파일의 f 번째 장면 */
export const unpack = t => { const w = typeof t === 'string' ? JSON.parse(t) : t; if (typeof w.q !== 'string') return w; const by = s => { const b = Buffer.from(s, 'base64'); return new Uint8Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }; w.q = new Int16Array(by(w.q).buffer); w.fx = by(w.fx); return w; };
export function frame(p, w, f) {
  const n = p.rig.bones.length * 4, k = i => { const a = f * n + i * 4; return Q.norm([w.q[a], w.q[a + 1], w.q[a + 2], w.q[a + 3]]); }, ix = p.ix || (p.ix = Object.fromEntries(p.rig.bones.map((b, i) => [b, i])));
  /* 앱은 인물 전체를 p0 + p 만큼 옮기고 키웁니다. 여기서는 서 있는 자리를 기준으로 되돌려 잽니다. */
  const mv = [0, 1, 2].map(c => (w.p0[c] + w.p[f * 3 + c]) / p.scale * 100 - (c === 1 ? -124.58 : 0));
  return fk(p, name => (ix[name] === undefined ? null : k(ix[name])), mv);
}

/* ---------- 살갗 ---------- */
/* 쉬는 자세의 점을 지금 자세로 */
export function skin(p, B, M, i) {
  const v = [M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]], o = [0, 0, 0]; if (!M.sk) { const b = p.no[M.at], r = p.rest[b], u = Q.rot(B[b].q, Q.rot(Q.inv(r.q), sub(v, r.t))); return add(u, B[b].t); }
  /* 손은 앱과 같이 두 짝 쿼터니언으로 섞음(avatar/our/our.mjs 의 JOINT) */
  if (/^Hand/.test(M.name)) { let R = [0, 0, 0, 0], D = [0, 0, 0, 0], f = null; for (let c = 0; c < 4; c++) { const w = M.W[i * 4 + c]; if (w < 1e-4) continue; const b = p.no[M.sk[M.J[i * 4 + c]]], r = p.rest[b]; let q = Q.mul(B[b].q, Q.inv(r.q)); if (!f) f = q; if (q[0] * f[0] + q[1] * f[1] + q[2] * f[2] + q[3] * f[3] < 0) q = q.map(x => -x); const t = sub(B[b].t, Q.rot(q, r.t)), e = Q.mul([...t, 0], q); R = R.map((x, k) => x + w * q[k]); D = D.map((x, k) => x + w * 0.5 * e[k]); } const n = Math.hypot(...R); R = R.map(x => x / n); D = D.map(x => x / n); return add(Q.rot(R, v), Q.mul(D, Q.inv(R)).slice(0, 3).map(x => 2 * x)); }
  for (let c = 0; c < 4; c++) { const w = M.W[i * 4 + c]; if (w < 1e-4) continue; const b = p.no[M.sk[M.J[i * 4 + c]]], r = p.rest[b], u = add(Q.rot(B[b].q, Q.rot(Q.inv(r.q), sub(v, r.t))), B[b].t); o[0] += u[0] * w; o[1] += u[1] * w; o[2] += u[2] * w; } return o;
}
export const HEADS = /^(Head|Ear|Hair)/;
function tris(p, re) { const out = []; for (const M of p.mesh) if (re.test(M.name)) { const n = M.ix ? M.ix.length : M.P.length / 3; for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map(k => { const a = (M.ix ? M.ix[i + k] : i + k) * 3; return [M.P[a], M.P[a + 1], M.P[a + 2]]; }); out.push(v); } } return out; }
/* 밖에서 안으로 쏜 선이 처음 닿는 살갗 {p, n} */
export function ray(T, o, d) {
  let best = 1e9, n = null; for (const [a, b, c] of T) { const e1 = sub(b, a), e2 = sub(c, a), h = cross(d, e2), k = dot(e1, h); if (Math.abs(k) < 1e-9) continue; const s = sub(o, a), u = dot(s, h) / k; if (u < 0 || u > 1) continue; const q = cross(s, e1), v = dot(d, q) / k; if (v < 0 || u + v > 1) continue; const t = dot(e2, q) / k; if (t > 1e-4 && t < best) { best = t; n = unit(cross(e1, e2)); } }
  if (!n) return null; if (dot(n, d) > 0) n = mul(n, -1); return { p: add(o, mul(d, best)), n };
}
/* 얼굴의 이름 붙은 자리(쉬는 자세, 머리 뼈 기준). 그림 점 (u, v)는 눈높이 가운데가 (0, 0)이고 한 점이 0.113cm 입니다. */
const UV = { 코끝: [0, 25], 콧등: [0, 8], 인중: [0, 37], 입: [0, 48], 윗니: [0, 45], 입술밑: [0, 57], 턱: [0, 72], 이마: [0, -40], 미간: [0, -14], 오른콧방울밑: [-11, 35], 왼입술밑: [18, 54], 오른입술밑: [-20, 54], 오른입꼬리: [-17, 48], 왼입꼬리: [17, 48] };
/* 옆쪽 자리: [높이 v, 앞에서 옆으로 돈 각도(오른쪽 -, 왼쪽 +)] */
const SIDE = { 오른눈옆: [-4, -62], 오른관자놀이: [-14, -72], 오른볼: [26, -58], 왼볼: [26, 58], 왼눈옆: [-4, 62], 왼관자놀이: [-14, 72], 오른볼옆: [22, -75] };
export function face(p) {
  if (p.face) return p.face; const T = tris(p, HEADS), S = tris(p, /^(Head|Ear)/), h = p.rest[p.no.Head], o = {}, put = (k, r) => { if (r) o[k] = { p: Q.rot(Q.inv(h.q), sub(r.p, h.t)), n: Q.rot(Q.inv(h.q), r.n) }; };
  for (const [k, [u, v]] of Object.entries(UV)) put(k, ray(S, [u * 0.113, 140.86 - v * 0.113, 60], [0, 0, -1]));
  const y0 = v => 140.86 - v * 0.113; for (const [k, [v, a]] of Object.entries(SIDE)) { const r = a * Math.PI / 180, d = [Math.sin(r), 0, Math.cos(r)], c = [0, y0(v), 1.5]; put(k, ray(/관자|눈옆/.test(k) ? T : S, add(c, mul(d, 40)), mul(d, -1))); }
  return (p.face = o);
}
/* 머리와 몸통까지의 거리를 재는 표: 가운데에서 본 방향마다 살갗까지의 거리 */
function shell(T, c, flat) {
  const A = 96, E = flat ? 60 : 48, R = new Float32Array(A * E).fill(-1); const put = (i, j, r) => { i = (i + A) % A; if (j < 0 || j >= E) return; if (r > R[j * A + i]) R[j * A + i] = r; };
  for (const [a, b, d] of T) { const m = Math.max(len(sub(a, b)), len(sub(b, d)), len(sub(a, d))), k = Math.max(1, Math.ceil(m / 0.35)); for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const q = add(a, add(mul(sub(b, a), i / k), mul(sub(d, a), j / k))), v = sub(q, c), t = (Math.atan2(v[0], v[2]) / (2 * Math.PI) + 0.5) * A; if (flat) put(Math.floor(t), Math.floor((q[1] - flat[0]) / (flat[1] - flat[0]) * E), Math.hypot(v[0], v[2])); else put(Math.floor(t), Math.floor((Math.asin(clamp(v[1] / len(v), -1, 1)) / Math.PI + 0.5) * E), len(v)); } }
  /* 안으로 얼마나 들어갔나(cm, 밖이면 음수) */
  return q => { const v = sub(q, c), t = Math.floor((Math.atan2(v[0], v[2]) / (2 * Math.PI) + 0.5) * A) % A, j = flat ? Math.floor((q[1] - flat[0]) / (flat[1] - flat[0]) * E) : Math.min(E - 1, Math.floor((Math.asin(clamp(v[1] / (len(v) || 1), -1, 1)) / Math.PI + 0.5) * E)); if (j < 0 || j >= E) return -9; const r = R[j * A + t]; return r < 0 ? -9 : r - (flat ? Math.hypot(v[0], v[2]) : len(v)); };
}
/* 점이 머리(머리카락 포함)나 몸통 안으로 들어간 깊이 */
export function inside(p) {
  if (p.in) return p.in; const H = p.no.Head, S = p.no.Spine2, h = p.rest[H], s = p.rest[S], head = shell(tris(p, /^(Head|Ear|Hair)/), [0, 139, 1.2]);
  const M = p.mesh.find(m => /^Top/.test(m.name)), keep = []; { const ok = i => { let w = 0; for (let c = 0; c < 4; c++) if (/Arm|Hand|Finger|Clav/.test(M.sk[M.J[i * 4 + c]])) w += M.W[i * 4 + c]; return w < 0.35; }; for (let i = 0; i < M.ix.length; i += 3) { const t = [M.ix[i], M.ix[i + 1], M.ix[i + 2]]; if (t.every(ok)) keep.push(t.map(a => [M.P[a * 3], M.P[a * 3 + 1], M.P[a * 3 + 2]])); } }
  const body = shell(keep, [0, 0, 1], [84, 126]);
  return (p.in = { head: (B, q) => head(add(Q.rot(h.q, Q.rot(Q.inv(B[H].q), sub(q, B[H].t))), h.t)), body: (B, q) => body(add(Q.rot(s.q, Q.rot(Q.inv(B[S].q), sub(q, B[S].t))), s.t)) });
}
/* ---------- 손 ---------- */
/* 손의 이름 붙은 자리. 뼈 하나에 붙은 점(뼈, 자리)으로 적어 두어 손가락이 굽으면 따라 움직입니다. f 손끝 쪽, n 손바닥 쪽, s 엄지 쪽 */
export function hand(p, s) {
  const key = 'hand' + s; if (p[key]) return p[key]; const M = p.mesh.find(m => m.name === `Hand${s}_SKIN`) || p.mesh.find(m => /SKIN/.test(m.name) && new RegExp(`Hand${s}`).test(m.name + m.node.name)), T = []; for (let i = 0; i < M.ix.length; i += 3) T.push([0, 1, 2].map(k => { const a = M.ix[i + k] * 3; return [M.P[a], M.P[a + 1], M.P[a + 2]]; }));
  const g = s === 'R' ? -1 : 1, f0 = [g, 0, 0], n0 = [0, -1, 0], s0 = [0, 0, 1], R = n => p.rest[p.no[`${s}_${n}`]], o = { M, pt: {}, f0, n0, s0 }, put = (k, b, q) => { const r = R(b); o.pt[k] = { b: p.no[`${s}_${b}`], v: Q.rot(Q.inv(r.q), sub(q, r.t)) }; };
  const hit = (c, d) => { const r = ray(T, c, d); return r ? r.p : c; };
  const nm = ['5지', '1지', '2지', '3지', '4지'];
  for (let k = 0; k < 5; k++) { const a = R(`Finger${k}1`).t, c = R(`Finger${k}2`).t, d = unit(sub(c, a)), tip = hit(c, d), L = len(sub(tip, c)), pal = k ? n0 : unit(sub([-g * 0.25, -1, -0.35].map((x, i) => x), mul(d, dot([-g * 0.25, -1, -0.35], d)))), m = add(c, mul(d, L * 0.62)), q = add(c, mul(d, L - 0.25));
    put(nm[k] + '끝', `Finger${k}2`, tip); put(nm[k] + '바닥', `Finger${k}2`, hit(m, pal)); put(nm[k] + '등', `Finger${k}2`, hit(m, mul(pal, -1))); const side = unit(cross(d, pal)); put(nm[k] + '옆', `Finger${k}2`, hit(m, dot(side, s0) > 0 ? side : mul(side, -1))); put(nm[k] + '옆2', `Finger${k}2`, hit(m, dot(side, s0) > 0 ? mul(side, -1) : side)); put(nm[k] + '속', `Finger${k}2`, q);
    const b = R(`Finger${k}`).t, e = mix(b, a, 0.5), pr = k ? n0 : pal; put(nm[k] + '첫마디등', `Finger${k}`, hit(e, mul(pr, -1))); put(nm[k] + '첫마디바닥', `Finger${k}`, hit(e, pr)); }
  const W = R('Hand').t, mid = mix(R('Finger2').t, R('Finger3').t, 0.5), c = mix(W, mid, 0.55);
  put('손바닥', 'Hand', hit(c, n0)); put('손등', 'Hand', hit(c, [0, 1, 0])); put('손속', 'Hand', c); put('손목', 'Hand', W); const nw = mix(W, mid, 0.08); put('손목안', 'Hand', hit(nw, n0)); put('손목등', 'Hand', hit(nw, [0, 1, 0])); put('손목엄지쪽', 'Hand', hit(nw, [0, 0, 1])); put('손목새끼쪽', 'Hand', hit(nw, [0, 0, -1]));
  const un = mix(W, R('Finger4').t, 0.6); put('손날', 'Hand', hit(un, [0, 0, -1])); put('엄지쪽', 'Hand', hit(mix(W, R('Finger1').t, 0.85), [0, 0, 1])); put('손뿌리', 'Hand', mid);
  /* 손가락마다 마디 둘레(반지름) */
  o.r = [0, 1, 2, 3, 4].map(k => ['', '1', '2'].map(e => { const a = R(`Finger${k}${e}`).t, b = e === '2' ? null : R(`Finger${k}${e ? 2 : 1}`).t, d = b ? unit(sub(b, a)) : unit(sub(a, R(`Finger${k}1`).t)), q = b ? mix(a, b, 0.6) : add(a, mul(d, 1)), v = []; for (const u of [n0, mul(n0, -1)]) v.push(len(sub(hit(q, u), q))); return (v[0] + v[1]) / 2; }));
  return (p[key] = o);
}
export const at = (B, h, name) => { const q = h.pt[name]; if (!q) throw new Error('손에 없는 자리: ' + name); return add(B[q.b].t, Q.rot(B[q.b].q, q.v)); };
export const onFace = (p, B, name) => { const q = face(p)[name]; if (!q) throw new Error('얼굴에 없는 자리: ' + name); const h = B[p.no.Head]; return { p: add(h.t, Q.rot(h.q, q.p)), n: Q.rot(h.q, q.n) }; };
/* 손의 방향: 손끝 쪽 f, 손바닥 쪽 n, 엄지 쪽 s */
export const facing = (p, B, s) => { const h = p['hand' + s] || hand(p, s), q = Q.mul(B[p.no[s + '_Hand']].q, Q.inv(p.rest[p.no[s + '_Hand']].q)); return { f: Q.rot(q, h.f0), n: Q.rot(q, h.n0), s: Q.rot(q, h.s0) }; };
/* 손가락이 굽은 정도(도): [뿌리, 가운데, 끝] */
export function bends(p, B, s) { return [0, 1, 2, 3, 4].map(k => { const b = ['', '1', '2'].map(e => p.no[`${s}_Finger${k}${e}`]), up = p.no[s + '_Hand'], a = [up, b[0], b[1]]; return b.map((x, i) => Q.ang(B[a[i]].q, B[x].q) * 180 / Math.PI); }); }
/* 손가락 하나가 곧은 정도 0~1: 뿌리에서 손끝까지의 곧은 거리 / 마디 길이의 합 */
export function straight(p, B, s, k) { const h = hand(p, s), nm = ['5지', '1지', '2지', '3지', '4지'][k], a = B[p.no[`${s}_Finger${k}`]].t, b = B[p.no[`${s}_Finger${k}1`]].t, c = B[p.no[`${s}_Finger${k}2`]].t, d = at(B, h, nm + '끝'); return len(sub(d, a)) / (len(sub(b, a)) + len(sub(c, b)) + len(sub(d, c))); }
/* 손 살갗 점 여러 개(파묻힘을 잴 때) */
export function handVerts(p, B, s, step = 3) { const M = hand(p, s).M, o = []; for (let i = 0; i < M.P.length / 3; i += step) o.push(skin(p, B, M, i)); return o; }
/* 점이 손 안으로 들어간 깊이: 손가락 마디와 손바닥을 둥근 막대로 봄 */
export function inHand(p, B, s) {
  const h = hand(p, s), bar = [], J = n => B[p.no[`${s}_${n}`]].t; for (let k = 0; k < 5; k++) { const a = J(`Finger${k}`), b = J(`Finger${k}1`), c = J(`Finger${k}2`), d = at(B, h, ['5지', '1지', '2지', '3지', '4지'][k] + '속'); bar.push([a, b, h.r[k][0]], [b, c, h.r[k][1]], [c, d, h.r[k][2] * 0.95]); if (k) bar.push([mix(J('Hand'), a, 0.15), a, 1.05]); }
  return q => { let m = -99; for (const [a, b, r] of bar) { const d = sub(b, a), t = clamp(dot(sub(q, a), d) / (dot(d, d) || 1), 0, 1), e = r - len(sub(q, add(a, mul(d, t)))); if (e > m) m = e; } return m; };
}
