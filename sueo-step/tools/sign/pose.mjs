/* 적은 자세를 그대로 아바타의 뼈로 바꾸는 계산. 용수철이나 밀어내기, 손가락 늦추기를 쓰지 않아, 적은 것과 보이는 것이 같습니다.
   손 모양은 손가락마다 굽힌 도수로, 자리는 "손의 어느 점을 어디에"로 적습니다. */
import { Q, add, sub, mul, dot, cross, len, unit, mix, clamp, ss, hand, fk, inside, bends } from './body.mjs';
const D = Math.PI / 180;

/* ---------- 손 모양 ----------
   손가락: [뿌리, 가운데, 끝] 굽힘(도). 벌림: 검지~새끼가 옆으로 벌어진 도수(+ 가 엄지 쪽).
   엄지 { 벌림: 손바닥 면에서 검지와 벌어진 각, 앞: 손바닥 앞으로 나온 각, 굽힘: [가운데, 끝], 돌림 } */
const FIST = [87, 110, 80], UP = [2, 4, 3], F = (a, b, c, d) => [a, b, c, d], W0 = [-5.5, -0.8, 2.6, 6.5], W1 = [11, 1, -8, -17], W2 = [7, -7, 0, 0];
const TH = { 폄: { 벌림: 52, 앞: 8, 굽힘: [0, 0] }, 붙임: { 벌림: 14, 앞: 14, 굽힘: [4, 8] }, 감쌈: { 벌림: 20, 앞: 54, 굽힘: [56, 34], 돌림: 40 }, 감쌈2: { 벌림: 0, 앞: 31, 굽힘: [52, 0], 돌림: 20 }, 덮음: { 벌림: 23, 앞: 58, 굽힘: [62, 30], 돌림: 47 }, 옆붙임: { 벌림: 37, 앞: 8, 굽힘: [48, 76], 돌림: 12 }, 접음: { 벌림: 6, 앞: 52, 굽힘: [38, 40] }, 세움: { 벌림: 66, 앞: 6, 굽힘: [4, -20], 돌림: 12 } };
export const SHAPES = {
  편손: { 손가락: F(UP, UP, UP, UP), 벌림: W0, 엄지: TH.붙임 }, 편손벌림: { 손가락: F(UP, UP, UP, UP), 벌림: W1, 엄지: TH.폄 }, 편손엄지: { 손가락: F(UP, UP, UP, UP), 벌림: W0, 엄지: TH.폄 },
  주먹: { 손가락: F(FIST, FIST, FIST, FIST), 벌림: [0, 0, 0, 0], 엄지: TH.덮음 }, 가벼운주먹: { 손가락: F([62, 78, 42], [66, 82, 44], [68, 84, 44], [68, 82, 42]), 벌림: [0, 0, 0, 0], 엄지: { 벌림: 24, 앞: 40, 굽힘: [24, 30] } },
  '1지': { 손가락: F(UP, FIST, FIST, FIST), 벌림: [0, 0, 0, 0], 엄지: TH.감쌈 }, '1·2지': { 손가락: F(UP, UP, FIST, FIST), 벌림: [-6, 2.5, 0, 0], 엄지: TH.감쌈2 }, '1·2지 벌림': { 손가락: F(UP, UP, FIST, FIST), 벌림: W2, 엄지: TH.감쌈2 },
  '5지': { 손가락: F(FIST, FIST, FIST, FIST), 벌림: [0, 0, 0, 0], 엄지: TH.세움 }, '1·5지': { 손가락: F(UP, FIST, FIST, FIST), 벌림: [0, 0, 0, 0], 엄지: TH.세움 }, '4·5지': { 손가락: F(FIST, FIST, FIST, UP), 벌림: [0, 0, 0, -12], 엄지: TH.세움 },
  '1·2·5지': { 손가락: F(UP, UP, FIST, FIST), 벌림: [8, -6, 0, 0], 엄지: TH.세움 },
  주먹옆: { 손가락: F(FIST, FIST, FIST, FIST), 벌림: [0, 0, 0, 0], 엄지: TH.옆붙임 },
  갈퀴: { 손가락: F([28, 62, 38], [28, 62, 38], [28, 62, 38], [28, 62, 38]), 벌림: [5, 0, -4, -9], 엄지: { 벌림: 44, 앞: 34, 굽힘: [14, 30] } }, 둥근손: { 손가락: F([34, 34, 20], [36, 36, 22], [38, 36, 22], [40, 36, 22]), 벌림: [0, 0, 0, 0], 엄지: { 벌림: 40, 앞: 46, 굽힘: [6, 10] } },
  모은손: { 손가락: F([64, 22, 10], [66, 24, 12], [66, 26, 12], [64, 30, 14]), 벌림: [-4, -1, 3, 7], 엄지: { 벌림: 22, 앞: 62, 굽힘: [4, 10] } },
  뾰족손: { 손가락: F([32, 16, 8], [30, 18, 9], [32, 20, 10], [34, 24, 12]), 벌림: [-12, -2, 9, 20], 엄지: { 벌림: 6, 앞: 26, 굽힘: [8, 8] } },
  손끝모음: { 손가락: F([0, 76, 24], [0, 78, 24], [18, 76, 23], [2, 68, 18]), 벌림: [-26, -17, 34, 32], 엄지: { 벌림: -12, 앞: 20, 굽힘: [1, -1], 돌림: 4 } },
  쥔손: { 손가락: F([70, 92, 54], [72, 94, 54], [74, 94, 54], [74, 92, 52]), 벌림: [0, 0, 0, 0], 엄지: TH.덮음 },
  모은주먹: { 손가락: F([72, 70, 40], [66, 64, 36], [68, 64, 36], [68, 62, 34]), 벌림: [-3, 0, 2, 5], 엄지: { 벌림: 24, 앞: 46, 굽힘: [26, 34], 돌림: 20 } },
  '굽은 1지': { 손가락: F([26, 78, 52], FIST, FIST, FIST), 벌림: [0, 0, 0, 0], 엄지: TH.감쌈 }, '굽은 1·2지': { 손가락: F([20, 74, 46], [20, 74, 46], FIST, FIST), 벌림: [-4, 2, 0, 0], 엄지: TH.감쌈2 }, 반모은손: { 손가락: F([46, 46, 30], [48, 48, 32], [50, 48, 32], [52, 46, 30]), 벌림: [0, 0, 0, 0], 엄지: { 벌림: 26, 앞: 52, 굽힘: [10, 22] } }
};
export function shape(x) {
  if (typeof x === 'string') { const s = SHAPES[x]; if (!s) throw new Error('손 모양 이름이 없음: ' + x); return shape(s); }
  const b = x.바탕 ? shape(x.바탕) : null, g = b ? b.손가락.map(a => a.slice()) : x.손가락.map(a => a.slice()); if (b) ['1지', '2지', '3지', '4지'].forEach((n, i) => { if (x[n]) g[i] = x[n].slice(); });
  return { 손가락: g, 벌림: (x.벌림 || (b && b.벌림) || [0, 0, 0, 0]).slice(), 엄지: { 벌림: 30, 앞: 20, 굽힘: [5, 5], 돌림: 0, ...(b ? b.엄지 : {}), ...(x.엄지 || {}) } };
}
/* 섞기 쉬운 숫자 줄로 */
export const flat = s => { const e = s.엄지; return [...s.손가락.flat(), ...s.벌림, e.벌림, e.앞, e.굽힘[0], e.굽힘[1], e.돌림 || 0]; };
/* 깊이 접으면 손가락이 서로 모여 붙습니다(도). 사람 손처럼 사이가 벌어지지 않게 */
const CLOSE = [0, 6.5, 1, -3, -7];
/* 손가락 뼈의 돌림(손 뼈 기준). 손가락 이름마다 */
export function fingers(p, s, v) {
  const g = s === 'R' ? -1 : 1, o = {}, zx = [0, 0, -g]; /* 손바닥 쪽으로 굽히는 축 */
  for (let k = 1; k < 5; k++) { const a = v.slice((k - 1) * 3, (k - 1) * 3 + 3), w = v[12 + k - 1] * clamp(1 - a[0] / 75, 0, 1); o[`${s}_Finger${k}`] = Q.mul(Q.axis([1, 0, 0], CLOSE[k] * ss(40, 85, a[0]) * D), Q.mul(Q.axis([0, 1, 0], -g * w * D), Q.axis(zx, a[0] * D))); o[`${s}_Finger${k}1`] = Q.axis(zx, a[1] * D); o[`${s}_Finger${k}2`] = Q.axis(zx, a[2] * D); }
  const R = n => p.rest[p.no[`${s}_${n}`]].t, d0 = unit(sub(R('Finger01'), R('Finger0'))), d1 = unit(sub(R('Finger02'), R('Finger01'))), [al, be, m, i, ro] = v.slice(16), f = [g, 0, 0], n = [0, -1, 0], e = [0, 0, 1];
  const d = unit(add(mul(add(mul(f, Math.cos(al * D)), mul(e, Math.sin(al * D))), Math.cos(be * D)), mul(n, Math.sin(be * D))));
  /* 쉬는 자세의 엄지 지문은 손바닥 쪽과 새끼손가락 쪽 사이를 봅니다. 앞으로 나올수록 새끼손가락 쪽으로 더 돕니다. */
  const pad0 = padOf(g, d0), padT = unit((() => { const w = add(mul(n, Math.cos((be * 0.9 + 32 + ro) * D)), mul(add(mul(f, Math.sin(al * D)), mul(e, -Math.cos(al * D))), Math.sin((be * 0.9 + 32 + ro) * D))); return sub(w, mul(d, dot(w, d))); })());
  const q0 = Q.mul(Q.basis(d, padT, cross(d, padT)), Q.inv(Q.basis(d0, pad0, cross(d0, pad0)))), hx = unit(cross(d1, padOf(g, d1)));
  o[`${s}_Finger0`] = q0; o[`${s}_Finger01`] = Q.axis(hx, m * D); o[`${s}_Finger02`] = Q.axis(hx, i * D); return o;
}
const padOf = (g, d) => { const w = [-g * 0.25, -0.85, -0.45]; return unit(sub(w, mul(d, dot(w, d)))); };
/* 손 전체의 돌림: 손끝 쪽 f 와 손바닥 쪽 n */
export function handQ(s, f, n) { const g = s === 'R' ? -1 : 1, F1 = unit(f), N1 = unit(sub(n, mul(F1, dot(n, F1)))), f0 = [g, 0, 0], n0 = [0, -1, 0]; return Q.mul(Q.basis(F1, N1, cross(F1, N1)), Q.inv(Q.basis(f0, n0, cross(f0, n0)))); }

/* ---------- 팔 ---------- */
export function armLen(p, s) { return [len(p.bones[p.no[s + '_Forearm']].t), len(p.bones[p.no[s + '_Hand']].t)]; }
/* 어깨 S 에서 손목 W 까지, 팔꿈치를 ph 만큼 돌린 자세 */
export function arm(p, s, S, W, q, ph) {
  const g = s === 'R' ? -1 : 1, [L1, L2] = armLen(p, s), v = sub(W, S), d = clamp(len(v), Math.abs(L1 - L2) + 1, L1 + L2 - 0.05), ax = unit(v), x = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
  /* ph = 0 은 아래, + 는 몸 바깥쪽 */
  const dn = unit(sub([0, -1, 0], mul(ax, -ax[1]))), ot = (() => { const c = cross(ax, dn); return c[0] * g > 0 ? c : mul(c, -1); })(), E = add(S, add(mul(ax, x), add(mul(dn, Math.cos(ph) * h), mul(ot, Math.sin(ph) * h)))), W1 = add(S, mul(ax, d)), a = unit(sub(E, S)), b = unit(sub(W1, E));
  let hg = cross(a, b); hg = len(hg) < 0.02 ? [0, -g, 0] : unit(hg); const a0 = unit(p.bones[p.no[s + '_Forearm']].t), b0 = unit(p.bones[p.no[s + '_Hand']].t), h0 = [0, -g, 0], B = (x1, y) => { const z = unit(cross(x1, y)); return Q.basis(x1, cross(z, x1), z); };
  const qa = Q.mul(B(a, hg), Q.inv(B(a0, h0))), qf = Q.mul(B(b, hg), Q.inv(B(b0, h0))), r = Q.mul(Q.inv(qf), q); let tw = 2 * Math.atan2(dot(r, b0), r[3]); if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI;
  const r2 = Q.mul(Q.inv(Q.axis(b0, tw)), r), fd = Q.rot(r2, [g, 0, 0]), flex = Math.atan2(-fd[1], fd[0] * g) / D, dev = Math.asin(clamp(fd[2], -1, 1)) / D;
  return { E, W: W1, qa, qf, tw, b0, flex, dev, over: len(v) - (L1 + L2 - 0.05) };
}
const ex = (v, lo, hi) => Math.max(0, v - hi, lo - v);
function cost(p, s, B, S, a, want) {
  const g = s === 'R' ? -1 : 1, t = a.tw * 180 / Math.PI * -g, I = inside(p), e = unit(sub(a.E, S)), pr = want || unit([g * 0.3, -0.95, 0.05]);
  let c = (ex(a.flex, -62, 62) / 9) ** 2 + (ex(a.dev, -34, 24) / 7) ** 2 + (ex(t, -84, 84) / 9) ** 2 + 0.5 * (a.flex / 62) ** 2 + 0.5 * (a.dev / 28) ** 2 + 0.35 * (t / 84) ** 2 + (want ? 8 : 5) * (1 - dot(e, pr));
  for (const k of [0.35, 0.7, 1]) { const d = I.body(B, mix(S, a.E, k)) + 3.2; if (d > 0 && k > 0.5) c += (d / 1.5) ** 2; } for (const k of [0.3, 0.6, 0.9]) { const d = I.body(B, mix(a.E, a.W, k)) + 2.6; if (d > 0) c += (d / 1.2) ** 2; } return c;
}
/* 장면마다의 손목 자리와 손 돌림으로 팔꿈치를 고릅니다. 앞뒤 장면과 이어지게, 손목이 덜 꺾이게. */
export function elbows(p, s, X) {
  const N = 49, P = Array.from({ length: N }, (_, i) => (-70 + i * 4.2) * D), n = X.length, C = X.map(x => P.map(ph => cost(p, s, x.B, x.S, arm(p, s, x.S, x.W, x.q, ph), x.el))); let A = C[0].slice(); const K = [];
  for (let i = 1; i < n; i++) { const b = [], k = []; for (let j = 0; j < N; j++) { let m = 1e9, q = 0; for (let e = Math.max(0, j - 4); e <= Math.min(N - 1, j + 4); e++) { const v = A[e] + 0.5 * (j - e) ** 2; if (v < m) { m = v; q = e; } } b.push(m + C[i][j]); k.push(q); } A = b; K.push(k); }
  let j = A.indexOf(Math.min(...A)); const o = new Array(n); for (let i = n - 1; i >= 0; i--) { o[i] = P[j]; if (i) j = K[i - 1][j]; }
  const sg = 3, sm = o.map((_, i) => { let a = 0, w = 0; for (let e = -9; e <= 9; e++) { const k = Math.exp(-e * e / 2 / sg / sg), q = o[clamp(i + e, 0, n - 1)]; a += q * k; w += k; } return a / w; }); return sm;
}
/* 팔뚝과 손으로 비틀림을 나눔: 팔뚝이 대부분 돌고 손목에서 조금 더 돕니다. */
export function armBones(p, s, B, a, q, k = 0.85) { const up = B[p.no[s + '_Clavicle']].q, tf = Q.mul(a.qf, Q.axis(a.b0, a.tw * k)); return { [s + '_UpperArm']: Q.mul(Q.inv(up), a.qa), [s + '_Forearm']: Q.mul(Q.inv(a.qa), tf), [s + '_Hand']: Q.mul(Q.inv(tf), q) }; }
