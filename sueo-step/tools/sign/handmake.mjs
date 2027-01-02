/* 손을 처음부터 새로 만듭니다(개발용): 수식으로 적은 둥근 마디들을 이어 붙여 겉면을 만들고, 뼈 무게와 살결 그림까지 만들어 avatar/our 에 넣습니다.
   node handmake.mjs <고치기 전 head·body 파일 폴더(깃 9b5cdb1 의 avatar/our)>
   cm. 손목 관절이 (0, 0, 0), x 손끝 쪽, y 손등 쪽, z 엄지 쪽(왼손). 오른손은 뒤집어 만듭니다. 두 인물이 같은 손을 씁니다. */
import { Q, add, sub, mul, dot, cross, unit, len, clamp, ss, mix } from './body.mjs';
const lerp = (T, V, t) => { if (t <= T[0]) return V[0]; for (let i = 1; i < T.length; i++) if (t <= T[i]) { const k = (t - T[i - 1]) / (T[i] - T[i - 1]), s = k * k * (3 - 2 * k) * 0.5 + k * 0.5; return V[i - 1] + (V[i] - V[i - 1]) * s; } return V[V.length - 1]; };
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h); };
/* 관절 자리. 손가락 관절은 손가락 굵기의 가운데 가까이에 두어 굽혔을 때 손마디가 둥글게 나옵니다. */
export const J = {
  0: [[1.5, -0.7, 1.55], [3.18, -0.80, 3.22], [4.38, -0.80, 4.48], [5.22, -0.45, 5.64]],
  1: [[5.417, 0.26, 1.876], [8.2, 0.30, 2.321], [9.923, 0.28, 2.519], [12.09, 0.14, 2.76]],
  2: [[5.609, 0.42, 0.405], [8.739, 0.36, 0.610], [10.664, 0.20, 0.685], [12.79, -0.04, 0.76]],
  3: [[5.481, 0.42, -0.984], [8.544, 0.42, -0.979], [10.224, 0.46, -0.962], [12.08, 0.46, -0.95]],
  4: [[4.826, 0.02, -2.382], [7.89, 0.05, -2.388], [9.423, 0.14, -2.477], [11.05, 0.16, -2.57]]
};
/* 반너비(옆), 반두께, 가운데 줄을 관절에서 아래로 내린 길이. 차례: 뿌리, 첫마디 가운데, 둘째 관절, 둘째 마디 가운데, 끝 관절, 살집, 끝 가까이 */
const KN = [0, 0.5, 1, 1.5, 2, 2.45, 3];
const PROF = {
  1: { w: [0.80, 0.735, 0.735, 0.685, 0.655, 0.630, 0.50], h: [0.86, 0.86, 0.74, 0.725, 0.590, 0.590, 0.40], d: [0.14, 0.20, 0.06, 0.12, 0.03, 0.08, 0.05] },
  2: { w: [0.82, 0.755, 0.755, 0.700, 0.670, 0.645, 0.51], h: [0.88, 0.88, 0.76, 0.745, 0.605, 0.600, 0.41], d: [0.14, 0.20, 0.06, 0.12, 0.03, 0.08, 0.05] },
  3: { w: [0.78, 0.710, 0.710, 0.665, 0.635, 0.605, 0.48], h: [0.84, 0.83, 0.71, 0.700, 0.565, 0.565, 0.38], d: [0.14, 0.20, 0.06, 0.12, 0.03, 0.08, 0.05] },
  4: { w: [0.70, 0.625, 0.620, 0.585, 0.560, 0.530, 0.41], h: [0.74, 0.73, 0.620, 0.620, 0.490, 0.490, 0.33], d: [0.12, 0.17, 0.05, 0.10, 0.03, 0.07, 0.04] },
  0: { w: [0.86, 0.92, 0.86, 0.700, 0.760, 0.725, 0.44], h: [1.00, 1.00, 0.84, 0.680, 0.655, 0.570, 0.32], d: [0.05, 0.05, 0.02, 0.0, 0.0, 0.07, 0.05] }
};
/* 만들 때만 손가락을 조금 벌려 둠(도): 손가락 사이가 붙지 않게 */
const SPREAD = { 0: 0, 1: 7, 2: 1, 3: -6, 4: -15 };
const spin = (k, v) => add(J[k][0], Q.rot(Q.axis([0, 1, 0], -SPREAD[k] * Math.PI / 180), sub(v, J[k][0])));
const CH = {};
for (let k = 0; k < 5; k++) {
  const a = J[k].map(v => spin(k, v)), N = 30, g = PROF[k], C = [], end = unit(sub(a[3], a[2])), tr = k ? 0.40 : 0.32; a[3] = sub(a[3], mul(end, tr));
  /* 관절에서 꺾이지 않게 가운데 줄을 조금 둥글림 */
  for (let i = 0; i <= N; i++) { const t = i / N * 3, j = Math.min(2, Math.floor(t)), u = t - j, v = [0, 1, 2].map(x => mix(a[j], a[j + 1], clamp(u, 0, 1))[x]), q = Math.round(t), r = t - q; let c = v; if (q > 0 && q < 3 && Math.abs(r) < 0.35) { const A = mix(a[q], a[q - 1], 0.35), B = mix(a[q], a[q + 1], 0.35), w = (r + 0.35) / 0.7; c = add(add(mul(A, (1 - w) ** 2), mul(a[q], 2 * w * (1 - w))), mul(B, w * w)); } C.push({ t, c }); }
  /* 엄지의 위쪽(손톱 쪽)은 손등과 엄지 바깥쪽 사이를 봄 */
  const up0 = k ? [0, 1, 0] : unit([-0.18, 1, 0.20]); C.forEach((q, i) => { const d = unit(sub(C[Math.min(N, i + 1)].c, C[Math.max(0, i - 1)].c)), s = unit(cross(d, up0)), u = cross(s, d); q.d = d; q.s = s; q.u = u; q.w = lerp(KN, g.w, q.t); q.h = lerp(KN, g.h, q.t); q.o = lerp(KN, g.d, q.t); }); C.forEach(q => { q.c = sub(q.c, mul(q.u, q.o)); }); CH[k] = C;
}
/* 마디 줄까지의 거리와 줄 위 자리(0 뿌리, 1 둘째 관절, 2 끝 관절, 3 끝) */
function tube(k, P) { const C = CH[k]; let best = 9, at = 0; for (let i = 0; i < C.length - 1; i++) { const A = C[i], B = C[i + 1], d = sub(B.c, A.c), L = dot(d, d), q = clamp(dot(sub(P, A.c), d) / L, 0, 1), X = sub(P, add(A.c, mul(d, q))), w = A.w + (B.w - A.w) * q, h = A.h + (B.h - A.h) * q, m = (w + h) / 2, e = (Math.hypot(dot(X, A.s) / w, dot(X, A.u) / h, dot(X, A.d) / m) - 1) * m; if (e < best) { best = e; at = A.t + (B.t - A.t) * q; } } return [best, at]; }
/* 굵기가 다른 둥근 기둥(가로 ry, 세로 비율) */
const bar = (P, a, b, ra, rb, fy = 1) => { const d = sub(b, a), t = clamp(dot(sub(P, a), d) / dot(d, d), 0, 1), x = sub(P, add(a, mul(d, t))); return Math.hypot(x[0], x[1] * fy, x[2]) - (ra + (rb - ra) * t); };
const SLEEVE = 3.6, ARM = unit([-0.9966, 0, -0.0823]);
function palm(P) {
  /* 팔목과 아래팔: 손바닥에서 좁아졌다가 팔 쪽으로 조금씩 굵어짐 */
  let D; { const t = dot(P, ARM), x = sub(P, mul(ARM, t)), w = lerp([-2.4, -1, 0.6, 2.2, 5, 9], [2.25, 2.02, 1.93, 1.98, 2.25, 2.6], t), h = lerp([-2.4, -1, 0.6, 2.2, 5, 9], [1.30, 1.34, 1.36, 1.42, 1.72, 2.1], t), c = lerp([-2.4, 0, 9], [-0.1, -0.18, -0.35], t), m = (w + h) / 2, e = (Math.hypot(x[2] / w, (x[1] - c) / h) - 1) * m; D = Math.max(e, -t - 2.4); }
  /* 손허리 네 줄 */
  const M = [[1, 0.95, 0.5, 0.98, 0.86], [2, 0.32, 0.55, 1.0, 0.90], [3, -0.35, 0.5, 0.98, 0.86], [4, -1.0, 0.35, 0.95, 0.78]];
  let H = 9; for (const [k, z, x, ra, rb] of M) { const e = J[k][0]; H = smin(H, bar(P, [x, -0.1, z], [e[0] - 0.05, e[1] - 0.2, e[2] * 0.97], ra, rb), 0.75); }
  D = smin(D, H, 1.0);
  /* 엄지 두덩, 새끼 두덩, 손가락 밑 살 */
  D = smin(D, bar(P, [1.2, -0.75, 1.0], [2.6, -0.78, 1.95], 0.98, 0.86), 0.9);
  D = smin(D, bar(P, [0.9, -0.72, -1.15], [3.6, -0.62, -2.05], 0.98, 0.80), 0.8);
  D = smin(D, bar(P, [5.7, -0.42, 1.7], [5.4, -0.45, -2.1], 0.62, 0.52), 0.6);
  /* 엄지와 검지 사이 */
  D = smin(D, bar(P, [2.2, -0.5, 1.9], [3.7, -0.25, 1.6], 0.45, 0.45), 0.6);
  /* 손가락 사이 갈퀴 */
  for (const [a, b, t] of [[1, 2, 0.44], [2, 3, 0.44], [3, 4, 0.36]]) { const p = mix(CH[a][0].c, CH[b][0].c, 0.5), q = mix(CH[a][Math.round(t * 10)].c, CH[b][Math.round(t * 10)].c, 0.5); p[1] -= 0.10; q[1] -= 0.48; D = smin(D, bar(P, p, q, 0.50, 0.20), 0.25); }
  /* 손바닥 가운데는 살짝 오목하게 */
  if (P[1] < 0) D += 0.20 * Math.exp(-(((P[0] - 3.9) / 1.35) ** 2) - ((P[2] - 0.1) / 1.0) ** 2);
  return D;
}
export function field(P) { const F = [0, 1, 2, 3, 4].map(k => tube(k, P)); let D = palm(P); for (let k = 1; k < 5; k++) D = smin(D, F[k][0], 0.30 * (1 - 0.8 * ss(0.35, 0.75, F[k][1])) + 0.02); D = smin(D, F[0][0], 0.10 + 0.60 * ss(1.05, 0.3, F[0][1])); return { D: Math.max(D, -7.4 - P[0]), F }; }
const sd = P => field(P).D, grad = (P, e = 0.03) => unit([0, 1, 2].map(i => { const a = P.slice(), b = P.slice(); a[i] += e; b[i] -= e; return sd(a) - sd(b); }));
/* 겉면 만들기: 칸마다 점 하나씩 두고 이음 */
function skinOf(h) {
  const lo = [-7.6, -2.9, -4.9], hi = [13.3, 2.4, 6.5], n = lo.map((a, i) => Math.ceil((hi[i] - a) / h) + 1), at = (i, j, k) => (i * n[1] + j) * n[2] + k, V = new Float32Array(n[0] * n[1] * n[2]); for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) V[at(i, j, k)] = sd([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h]);
  const id = new Int32Array(V.length).fill(-1), P = [], T = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let i = 0; i < n[0] - 1; i++) for (let j = 0; j < n[1] - 1; j++) for (let k = 0; k < n[2] - 1; k++) { const c = []; for (let q = 0; q < 8; q++) c.push(V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2 & 1))]); let s = [0, 0, 0], m = 0; for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]), A = [a & 1, a >> 1 & 1, a >> 2 & 1], B = [b & 1, b >> 1 & 1, b >> 2 & 1]; s = add(s, mix(A, B, t)); m++; } if (m) { id[at(i, j, k)] = P.length; P.push([lo[0] + (i + s[0] / m) * h, lo[1] + (j + s[1] / m) * h, lo[2] + (k + s[2] / m) * h]); } }
  for (let i = 1; i < n[0] - 1; i++) for (let j = 1; j < n[1] - 1; j++) for (let k = 1; k < n[2] - 1; k++) { const a = V[at(i, j, k)] < 0; for (const [x, q] of [[0, [[0, 0, 0], [0, -1, 0], [0, -1, -1], [0, 0, -1]]], [1, [[0, 0, 0], [0, 0, -1], [-1, 0, -1], [-1, 0, 0]]], [2, [[0, 0, 0], [-1, 0, 0], [-1, -1, 0], [0, -1, 0]]]]) { const b = V[at(i + (x === 0), j + (x === 1), k + (x === 2))] < 0; if (a === b) continue; const v = q.map(d => id[at(i + d[0], j + d[1], k + d[2])]); if (v.includes(-1)) continue; const w = a ? v : v.slice().reverse(); T.push(w); } }
  return { P, T };
}
export function make(h = 0.2, goal = 7000) {
  let { P, T } = skinOf(h); { const use = new Map(); T = T.map(q => q.map(i => { if (!use.has(i)) use.set(i, use.size); return use.get(i); })); const o = []; for (const [i, k] of use) o[k] = P[i]; P = o; } const nb = P.map(() => new Set()); for (const q of T) for (let i = 0; i < 4; i++) { nb[q[i]].add(q[(i + 1) % 4]); nb[q[(i + 1) % 4]].add(q[i]); }
  for (let r = 0; r < 6; r++) { P = P.map((v, i) => { const N = [...nb[i]]; const m = mul(N.reduce((a, j) => add(a, P[j]), [0, 0, 0]), 1 / N.length), g = grad(v), d = sub(m, v); let q = add(v, mul(sub(d, mul(g, dot(d, g))), 0.6)); for (let s = 0; s < 2; s++) q = sub(q, mul(grad(q), sd(q) * 0.9)); return q; }); }
  const F = []; for (const q of T) { const a = len(sub(P[q[0]], P[q[2]])), b = len(sub(P[q[1]], P[q[3]])); if (a < b) F.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); else F.push([q[0], q[1], q[3]], [q[1], q[2], q[3]]); }
  return thin(P, F, goal);
}
/* 굽히는 관절과 손끝 가까이(1)는 점을 아끼지 않음 */
const busy = P => { let t = 0; for (let k = 0; k < 5; k++) { const [d, a] = tube(k, P); if (d > 0.35) continue; t = Math.max(t, ss(0.42, 0.18, Math.abs(a - 1)), ss(0.42, 0.18, Math.abs(a - 2)), ss(2.5, 2.75, a), k ? ss(0.35, 0.05, a) : 0); } return t; };
/* 점 줄이기: 모양이 덜 바뀌는 변부터 한 점으로 모읍니다(굽은 곳에는 점이 더 남음). */
function thin(P, F, goal) {
  P = P.map(v => v.slice()); const quad = f => { const [a, b, c] = f.map(i => P[i]), n = cross(sub(b, a), sub(c, a)), A = len(n) || 1e-9, u = mul(n, 1 / A), p = [...u, -dot(u, a)], o = []; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) o.push(p[i] * p[j] * A); return o; }, Qs = P.map(() => new Array(10).fill(0)), err = (q, v) => { const [x, y, z] = v; return q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]; };
  for (const f of F) { const q = quad(f); for (const i of f) q.forEach((x, k) => { Qs[i][k] += x; }); }
  for (let pass = 0; pass < 200 && F.length > goal; pass++) {
    const near = P.map(() => []); F.forEach((f, i) => f.forEach(v => near[v].push(i))); const E = []; for (const f of F) for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3]; if (a < b) { const m = sub(mix(P[a], P[b], 0.5), mul(grad(mix(P[a], P[b], 0.5)), sd(mix(P[a], P[b], 0.5)))), q = Qs[a].map((x, i) => x + Qs[b][i]), l = len(sub(P[a], P[b])); const t = busy(m); if (l < 0.66 - 0.30 * t) E.push([(err(q, m) + 0.0008 * l ** 4) * (1 + 9 * t), a, b, m, q]); } }
    E.sort((x, y) => x[0] - y[0]); const used = new Uint8Array(P.length), to = new Map(); let left = Math.min(F.length - goal, F.length * 0.12);
    for (const [, a, b, m, q] of E) { if (left <= 0) break; const ring = new Set([...near[a], ...near[b]].flatMap(i => F[i])); if ([...ring].some(v => used[v])) continue; const na = new Set(near[a].flatMap(i => F[i])), nb = new Set(near[b].flatMap(i => F[i])); let c = 0; for (const v of na) if (v !== a && v !== b && nb.has(v)) c++; if (c !== 2) continue;
      let bad = false; for (const i of [...near[a], ...near[b]]) { const f = F[i]; if (f.includes(a) && f.includes(b)) continue; const o = f.map(v => P[v]), w = f.map(v => (v === a || v === b ? m : P[v])), n0 = cross(sub(o[1], o[0]), sub(o[2], o[0])), n1 = cross(sub(w[1], w[0]), sub(w[2], w[0])), e = Math.max(len(sub(w[1], w[0])), len(sub(w[2], w[1])), len(sub(w[0], w[2]))); if (dot(unit(n0), unit(n1)) < 0.75 || len(n1) < 0.22 * e * e) { bad = true; break; } } if (bad) continue;
      P[a] = m; Qs[a] = q; to.set(b, a); for (const v of ring) used[v] = 1; left -= 2; }
    if (!to.size) break; F = F.map(f => f.map(v => (to.has(v) ? to.get(v) : v))).filter(f => f[0] !== f[1] && f[1] !== f[2] && f[2] !== f[0]);
  }
  const use = new Map(), o = []; F = F.map(f => f.map(v => { if (!use.has(v)) { use.set(v, use.size); o.push(P[v]); } return use.get(v); })); return { P: o, F };
}

/* ---------- 뼈 무게 ---------- */
const NAMES = ['Forearm', 'Hand', ...[0, 1, 2, 3, 4].flatMap(k => [`Finger${k}`, `Finger${k}1`, `Finger${k}2`])];
const along = (k, P) => { const C = CH[k], d = unit(sub(J[k][1].map((x, i) => spin(k, J[k][1])[i]), J[k][0])), L = len(sub(J[k][1], J[k][0])); return dot(sub(P, J[k][0]), d) / L; };
export function weights(P) {
  const { F } = field(P), w = new Float64Array(NAMES.length), L = k => [1, 2, 3].map(i => len(sub(J[k][i], J[k][i - 1])));
  for (let k = 0; k < 5; k++) {
    const l = L(k), at = F[k][1], cm = at <= 1 ? (at < 0.04 ? Math.min(at, along(k, P)) : at) * l[0] : at <= 2 ? l[0] + (at - 1) * l[1] : l[0] + l[1] + (at - 2) * l[2];
    const o = Math.min(...[0, 1, 2, 3, 4].filter(x => x !== k).map(x => F[x][0] + (x === 0 || k === 0 ? 0.15 : 0))), inn = 1 / (1 + Math.exp((F[k][0] - o) / (k > 1 ? 0.07 : k ? 0.07 + 0.25 * ss(0.5, 0, F[1][1]) : 0.10 + 0.28 * ss(1.5, 0.8, F[0][1]))));
    const q = k ? inn * ss(-0.55, 0.75, cm) * ss(1.1, 0.25, F[k][0]) : inn * ss(-1.1, 1.6, cm) * (out => ss(1.05 + 1.55 * out, 0.10 + 0.50 * out, F[0][0]))(ss(-0.3, 0.5, dot(sub(P, mix(J[0][0], J[0][1], clamp(at, 0, 1))), [-0.7, 0, 0.7])));
    const r = k ? 0.50 : 0.70, a = ss(l[0] - r, l[0] + r, cm), b = ss(l[0] + l[1] - r * 0.9, l[0] + l[1] + r * 0.9, cm), i = 2 + k * 3; w[i] += q * (1 - a); w[i + 1] += q * a * (1 - b); w[i + 2] += q * a * b;
  }
  const s = w.reduce((a, b) => a + b, 0); if (s > 1) w.forEach((x, i) => { w[i] = x / s; }); const r = Math.max(0, 1 - s), f = ss(0.9, -1.1, P[0]); w[0] = r * f; w[1] = r * (1 - f);
  const top = [...w].map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), t = top.reduce((a, b) => a + b[0], 0); return top.map(([x, i]) => [i, x / t]);
}
/* 벌려 만든 손가락을 쉬는 자세로 되돌림(두 짝 쿼터니언: 앱의 our.mjs 와 같은 방식) */
const back = (P, W) => { let r = [0, 0, 0, 0], d = [0, 0, 0, 0]; for (const [i, w] of W) { const k = i < 2 ? -1 : Math.floor((i - 2) / 3), q = k < 0 ? Q.id : Q.axis([0, 1, 0], SPREAD[k] * Math.PI / 180), c = k < 0 ? [0, 0, 0] : J[k][0], t = sub(c, Q.rot(q, c)), e = Q.mul([...t, 0], q).map(x => x / 2); r = r.map((x, j) => x + q[j] * w); d = d.map((x, j) => x + e[j] * w); } const n = Math.hypot(...r); r = r.map(x => x / n); d = d.map(x => x / n); const t = Q.mul(d, Q.inv(r)).map(x => 2 * x); return add(Q.rot(r, P), t.slice(0, 3)); };
/* ---------- 살결 그림 ---------- */
const X0 = -7.6, XL = 20.8, Z0 = -3.6, ZL = 9.8, NT = 768;
const uvOf = (P, top) => [(P[2] - Z0) / ZL * 0.48 + 0.01 + (top ? 0 : 0.5), 0.02 + (P[0] - X0) / XL * 0.96];
function paint() {
  const rest = (k, q) => add(J[k][0], Q.rot(Q.axis([0, 1, 0], SPREAD[k] * Math.PI / 180), sub(q, J[k][0]))), BASE = [252, 200, 186], img = Buffer.alloc(NT * NT * 3);
  const at = (k, t) => { const C = CH[k], i = clamp(Math.round(t * 10), 0, C.length - 1), q = C[i], r = Q.axis([0, 1, 0], SPREAD[k] * Math.PI / 180), d = Q.rot(r, q.d); return { c: rest(k, q.c), d: unit([d[0], 0, d[2]]), w: q.w }; };
  const nail = [0, 1, 2, 3, 4].map(k => { const a = at(k, k ? 2.62 : 2.60), e = CH[k][30], tip = rest(k, e.c), L = k ? 0.50 : 0.60; return { c: add(tip, mul(a.d, k ? -0.16 : -0.20)), d: a.d, l: L, w: a.w * (k ? 0.66 : 0.70) }; });
  const fold = []; for (let k = 1; k < 5; k++) for (const [t, s, n] of [[0.46, 0.7, 1], [1, 1, 1], [2, 0.8, 1]]) for (let j = 0; j < n; j++) { const a = at(k, t); fold.push({ c: add(a.c, mul(a.d, n > 1 ? (j - 0.5) * 0.20 : 0)), d: a.d, w: a.w * 0.72, s: s * (n > 1 ? 0.8 : 1) }); } { const a = at(0, 2), b = at(0, 1.02); fold.push({ c: a.c, d: a.d, w: a.w * 0.72, s: 0.9 }, { c: b.c, d: b.d, w: b.w * 0.6, s: 0.6 }); }
  const LINES = [[[4.55, -2.75], [4.75, -1.2], [4.9, 0.3], [6.1, 0.95]], [[4.75, 2.35], [4.45, 1.0], [3.9, -0.4], [3.1, -1.7]], [[4.8, 2.4], [4.1, 0.9], [2.6, 0.45], [0.9, 0.75]]].map(L => { const o = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3; o.push([0, 1].map(q => a * L[0][q] + b * L[1][q] + c * L[2][q] + d * L[3][q])); } return o; });
  for (let y = 0; y < NT; y++) for (let x = 0; x < NT; x++) {
    const u = (x + 0.5) / NT, v = 1 - (y + 0.5) / NT, top = u < 0.5, X = (v - 0.02) / 0.96 * XL + X0, Z = (u - 0.01 - (top ? 0 : 0.5)) / 0.48 * ZL + Z0; let red = 0, line = 0, nl = 0, ed = 0, hi = 0; const g = (c, r, r2 = r) => Math.exp(-(((X - c[0]) / r) ** 2) - ((Z - c[2]) / r2) ** 2);
    for (let k = 0; k < 5; k++) { const e = at(k, 2.75); red += 0.55 * g(e.c, 0.62); if (top) { red += 0.42 * g(at(k, 1).c, 0.5); red += 0.22 * g(at(k, 2).c, 0.42); if (k) red += 0.38 * g(at(k, 0).c, 0.62); } }
    if (top) {
      for (const n of nail) { const dx = X - n.c[0], dz = Z - n.c[2], a = (dx * n.d[0] + dz * n.d[2]) / n.l, b = (-dx * n.d[2] + dz * n.d[0]) / n.w, r = (Math.abs(a) ** 2.8 + Math.abs(b) ** 2.8) ** (1 / 2.8), q = (r - 1) * n.w; nl = Math.max(nl, ss(0.03, -0.03, q)); ed = Math.max(ed, Math.exp(-((q / 0.035) ** 2)) * (a > 0.55 ? 0.55 : 1)); if (a > 0.62 && r < 1) hi = Math.max(hi, ss(0.62, 0.78, a)); }
      for (let k = 1; k < 5; k++) for (const o of [0.03]) { const a = at(k, 1), c = add(a.c, mul(a.d, o)), dx = X - c[0], dz = Z - c[2], f = dx * a.d[0] + dz * a.d[2], s = -dx * a.d[2] + dz * a.d[0]; line = Math.max(line, 0.42 * Math.exp(-(((f + (o < 0 ? 0.10 : -0.10) * (s / a.w) ** 2) / 0.030) ** 2)) * ss(a.w * 0.50, a.w * 0.22, Math.abs(s))); }
    } else {
      for (const c of fold) { const dx = X - c.c[0], dz = Z - c.c[2], f = dx * c.d[0] + dz * c.d[2], s = -dx * c.d[2] + dz * c.d[0]; line = Math.max(line, 0.75 * c.s * Math.exp(-((f / 0.040) ** 2)) * ss(c.w, c.w * 0.55, Math.abs(s))); }
      for (const L of LINES) { let m = 9, e = 0; for (let i = 0; i < 40; i++) { const a = L[i], b = L[i + 1], px = b[0] - a[0], pz = b[1] - a[1], q = clamp(((X - a[0]) * px + (Z - a[1]) * pz) / (px * px + pz * pz), 0, 1), d = Math.hypot(X - a[0] - px * q, Z - a[1] - pz * q); if (d < m) { m = d; e = (i + q) / 40; } } line = Math.max(line, 0.9 * Math.exp(-((m / 0.048) ** 2)) * ss(0, 0.12, e) * ss(1, 0.75, e)); }
      red += 0.42 * g([2.3, 0, 2.2], 1.5, 1.1) + 0.36 * g([2.5, 0, -1.9], 1.7, 0.9) + 0.30 * g([5.5, 0, 0], 0.7, 2.6) - 0.15 * g([3.9, 0, 0.2], 1.1, 0.9);
    }
    red = clamp(red, 0, 1); let c = BASE.map((b, i) => b * (1 - red * [0.015, 0.115, 0.115][i]) * (1 - line * [0.13, 0.30, 0.30][i])); c = c.map((b, i) => b * (1 - nl) + (BASE[i] * [1.0, 0.945, 0.955][i] + [2, 5, 6][i] + hi * [0, 14, 16][i]) * nl); c = c.map((b, i) => b * (1 - ed * [0.10, 0.23, 0.21][i])); const o = (y * NT + x) * 3; for (let i = 0; i < 3; i++) img[o + i] = clamp(Math.round(c[i]), 0, 255);
  } return img;
}
/* ---------- 파일에 넣기 ---------- */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { ROOT } from './body.mjs';
export function build(src, out, h = 0.21) {
  const { P: P0, F } = make(h, +process.env.FACES || 12000), W = P0.map(weights), P = P0.map((v, i) => back(v, W[i])), N = P.map(() => [0, 0, 0]); for (const f of F) { const m = cross(sub(P[f[1]], P[f[0]]), sub(P[f[2]], P[f[0]])); for (const i of f) N[i] = add(N[i], m); } N.forEach((v, i) => { N[i] = unit(v); });
  /* 손등과 손바닥으로 나눠 펼침 */
  const V = [], ID = new Map(), I = []; for (const f of F) { const t = f.reduce((a, i) => a + N[i][1], 0) >= 0; for (const i of f) { const k = i * 2 + (t ? 1 : 0); if (!ID.has(k)) { ID.set(k, V.length); V.push([i, t]); } I.push(ID.get(k)); } }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hand-')); fs.writeFileSync(tmp + '/t.rgb', paint()); execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.frombytes("RGB",(int(sys.argv[3]),)*2,open(sys.argv[1],"rb").read()).save(sys.argv[2],"WEBP",quality=90,method=6)', tmp + '/t.rgb', tmp + '/t.webp', String(NT)]); const tex = fs.readFileSync(tmp + '/t.webp');
  for (const who of ['woman', 'man']) for (const part of ['head', 'body']) {
    const raw = gunzipSync(fs.readFileSync(`${src}/${part}-${who}.bin`)), n = raw.readUInt32LE(12), js = JSON.parse(raw.subarray(20, 20 + n).toString()), bin = raw.subarray(28 + n), no = Object.fromEntries(js.nodes.map((x, i) => [x.name, i])), up = {}; js.nodes.forEach((x, i) => (x.children || []).forEach(c => { up[c] = i; }));
    const world = i => { let t = [0, 0, 0]; for (let k = i; k !== undefined; k = up[k]) t = add(t, js.nodes[k].translation || [0, 0, 0]); return t; }, H = { L: world(no.L_Hand), R: world(no.R_Hand) }, pos = {};
    for (const s of 'LR') { const g = s === 'L' ? 1 : -1; for (let k = 0; k < 5; k++) ['', '1', '2', '2_end'].forEach((e, i) => { const j = J[k][i]; pos[no[`${s}_Finger${k}${e}`]] = add(H[s], [j[0] * g / 100, j[1] / 100, j[2] / 100]); }); }
    const new_ = { ...pos }; for (const i in pos) { const u = up[i]; js.nodes[i].translation = sub(pos[i], new_[u] || world(u)).map(x => Math.round(x * 1e6) / 1e6); }
    /* 모든 표를 새 묶음으로 옮겨 담음 */
    const SZ = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, views = [], parts = []; let off = 0; const put = (b, target) => { while (off % 4) { parts.push(Buffer.alloc(1)); off++; } views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) }); parts.push(b); off += b.length; return views.length - 1; };
    /* 소매 끝을 팔 쪽으로 걷고 팔목 굵기에 맞게 조임: 손과 팔목이 이어져 보이게 */
    if (part === 'body') for (const m of js.meshes.filter(x => /CLOTH/.test(x.name))) for (const pr of m.primitives) { const a = js.accessors[pr.attributes.POSITION]; if (a.componentType !== 5126) continue; const v = js.bufferViews[a.bufferView], st = v.byteStride || 12, o = (v.byteOffset || 0) + (a.byteOffset || 0), lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < a.count; i++) { const at = o + i * st; let q = [0, 4, 8].map(k => bin.readFloatLE(at + k)); for (const s of 'LR') { const g = s === 'L' ? 1 : -1, e = [(q[0] - H[s][0]) * g * 100, (q[1] - H[s][1]) * 100, (q[2] - H[s][2]) * 100], t = dot(e, ARM), c = mul(ARM, t), x = sub(e, c); if (t < -3 || t > 14 || len(x) > 7.5) continue; const n = t > 11 ? t : SLEEVE + (t - 0.6) * (11 - SLEEVE) / (11 - 0.6), k = 1 - 0.24 * ss(10.5, 4, n), y = add(mul(ARM, n), [x[0] * k, (x[1] + 0.35) * k - 0.35, x[2] * k]); q = [H[s][0] + y[0] * g / 100, H[s][1] + y[1] / 100, H[s][2] + y[2] / 100]; } q.forEach((x, k) => { bin.writeFloatLE(x, at + k * 4); lo[k] = Math.min(lo[k], Math.fround(x)); hi[k] = Math.max(hi[k], Math.fround(x)); }); } a.min = lo; a.max = hi; }
    const fresh = {}; if (part === 'body') for (const s of 'LR') {
      const g = s === 'L' ? 1 : -1, m = js.meshes.find(x => x.name === `Hand${s}_SKIN`).primitives[0], jt = js.skins[0].joints.map(j => js.nodes[j].name), c = V.length, p = Buffer.alloc(c * 12), nn = Buffer.alloc(c * 4), uv = Buffer.alloc(c * 4), jj = Buffer.alloc(c * 4), ww = Buffer.alloc(c * 4), ix = Buffer.alloc(I.length * 2), lo = [9, 9, 9], hi = [-9, -9, -9];
      V.forEach(([i, t], a) => { [P[i][0] * g, P[i][1], P[i][2]].forEach((x, k) => { const q = Math.fround(H[s][k] + x / 100); p.writeFloatLE(q, a * 12 + k * 4); lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); }); [N[i][0] * g, N[i][1], N[i][2]].forEach((x, k) => nn.writeInt8(Math.round(clamp(x, -1, 1) * 127), a * 4 + k)); uvOf(P[i], t).forEach((x, k) => uv.writeUInt16LE(Math.round(clamp(k ? 1 - x : x, 0, 1) * 65535), a * 4 + k * 2)); const q = W[i].map(x => Math.round(x[1] * 255)); q[0] += 255 - q.reduce((a, b) => a + b, 0); W[i].forEach((x, k) => { jj.writeUInt8(q[k] ? jt.indexOf(`${s}_${NAMES[x[0]]}`) : 0, a * 4 + k); ww.writeUInt8(q[k], a * 4 + k); }); });
      for (let f = 0; f < I.length; f += 3) { const q = g > 0 ? [I[f], I[f + 1], I[f + 2]] : [I[f], I[f + 2], I[f + 1]]; q.forEach((x, k) => ix.writeUInt16LE(x, (f + k) * 2)); }
      const A = m.attributes; fresh[A.POSITION] = { b: p, componentType: 5126, count: c, type: 'VEC3', min: lo, max: hi, target: 34962 }; fresh[A.NORMAL] = { b: nn, componentType: 5120, normalized: true, count: c, type: 'VEC3', st: 4, target: 34962 }; fresh[A.TEXCOORD_0] = { b: uv, componentType: 5123, normalized: true, count: c, type: 'VEC2', target: 34962 }; fresh[A.JOINTS_0] = { b: jj, componentType: 5121, count: c, type: 'VEC4', target: 34962 }; fresh[A.WEIGHTS_0] = { b: ww, componentType: 5121, normalized: true, count: c, type: 'VEC4', target: 34962 }; fresh[m.indices] = { b: ix, componentType: 5123, count: I.length, type: 'SCALAR', target: 34963 };
    }
    js.accessors = js.accessors.map((a, i) => { const f = fresh[i]; if (f) { const { b, st, target, ...o } = f, v = put(b, target); if (st) views[v].byteStride = st; return { bufferView: v, ...o }; } const v = js.bufferViews[a.bufferView], e = SZ[a.componentType] * NC[a.type], st = v.byteStride || e, o = (v.byteOffset || 0) + (a.byteOffset || 0), b = Buffer.alloc(st * a.count); bin.copy(b, 0, o, o + st * (a.count - 1) + e); const w = put(b, v.target); if (v.byteStride) views[w].byteStride = v.byteStride; const { byteOffset, ...r } = a; return { ...r, bufferView: w }; });
    const handTex = part === 'body' ? js.textures[js.materials[js.meshes.find(x => x.name === 'HandL_SKIN').primitives[0].material].pbrMetallicRoughness.baseColorTexture.index].extensions.EXT_texture_webp.source : -1;
    (js.images || []).forEach((m, i) => { const v = js.bufferViews[m.bufferView], o = v.byteOffset || 0; m.bufferView = put(i === handTex ? tex : Buffer.from(bin.subarray(o, o + v.byteLength))); });
    for (const sk of js.skins) { const a = js.accessors[sk.inverseBindMatrices], v = views[a.bufferView], b = parts[parts.findIndex((x, i) => x.length === v.byteLength && parts.slice(0, i).reduce((p, q) => p + q.length, 0) === v.byteOffset)]; sk.joints.forEach((j, i) => { if (pos[j]) pos[j].forEach((x, k) => b.writeFloatLE(-x, i * 64 + 48 + k * 4)); }); }
    js.bufferViews = views; while (off % 4) { parts.push(Buffer.alloc(1)); off++; } js.buffers = [{ byteLength: off }];
    let t = Buffer.from(JSON.stringify(js)); while (t.length % 4) t = Buffer.concat([t, Buffer.from(' ')]); const hd = Buffer.alloc(20), bh = Buffer.alloc(8); hd.write('glTF', 0); hd.writeUInt32LE(2, 4); hd.writeUInt32LE(28 + t.length + off, 8); hd.writeUInt32LE(t.length, 12); hd.write('JSON', 16); bh.writeUInt32LE(off, 0); bh.write('BIN\0', 4); const f = `${out}/${part}-${who}.bin`; fs.writeFileSync(tmp + '/o', Buffer.concat([hd, t, bh, ...parts]));
    /* 파이썬의 gzip 이 더 작게 누름 */
    execFileSync('python3', ['-I', '-c', 'import sys,gzip;open(sys.argv[2],"wb").write(gzip.compress(open(sys.argv[1],"rb").read(),9,mtime=0))', tmp + '/o', f]); console.log(part, who, fs.statSync(f).size);
  }
  fs.rmSync(tmp, { recursive: true }); return { P: V.length, F: F.length };
}
if (process.argv[1] && import.meta.url.endsWith(encodeURI(path.basename(process.argv[1])))) { const src = process.argv[2]; if (!src) { console.log('고치기 전 파일 폴더를 적어 주세요'); process.exit(1); } console.log(build(src, process.argv[3] || ROOT + 'avatar/our', +process.argv[4] || 0.21)); }
