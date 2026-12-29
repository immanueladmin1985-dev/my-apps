/* 사전 영상에서 읽은 점(scan30.py)을 장면마다 그대로 따라가는 동작으로 바꿉니다.
   장면 목록(studio/words.json)은 손 모양 이름, 앞뒤 깊이, 닿음의 기준으로만 씁니다. */
import fs from 'node:fs';
const T = new URL('../../', import.meta.url).pathname;
const { ask, pack, unpack, items } = await import(T + 'tools/avatar-node.mjs');
await ask('open', { id: 'mina' });
export const E = await import(T + 'studio/kit/eng.js'), Vc = await import(T + 'studio/kit/vocab.js');
export { ask, pack, unpack, items };
const { buildHand, norm, dot, cross, sub, add, mul, len, clamp } = E, mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
const FACEK = JSON.parse(fs.readFileSync(T + 'studio/kit/mina.json')).face;
const med = l => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; }, pct = (l, p) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };
const lin = (Tb, y) => { if (y <= Tb[0][0]) return y - Tb[0][0] + Tb[0][1]; for (let i = 1; i < Tb.length; i++) if (y <= Tb[i][0] || i === Tb.length - 1) { const [a, b] = [Tb[i - 1], Tb[i]]; return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return y; };
const smooth = (a, s) => { if (s <= 0) return a; const R = Math.ceil(s * 3), g = []; for (let k = -R; k <= R; k++) g.push(Math.exp(-k * k / (2 * s * s))); return a.map((_, i) => { let w = 0, o = null; for (let k = -R; k <= R; k++) { const v = a[clamp(i + k, 0, a.length - 1)], c = g[k + R]; w += c; o = Array.isArray(v) ? (o ? o.map((x, j) => x + v[j] * c) : v.map(x => x * c)) : (o || 0) + v * c; } return Array.isArray(o) ? o.map(x => x / w) : o / w; }); };
/* 쿼터니언 */
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qr = (q, v) => { const [x, y, z, w] = q, t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]; };
const qd = (a, b) => { const d = Math.min(1, Math.abs(a.reduce((s, x, i) => s + x * b[i], 0))); return 2 * Math.acos(d); };
const qn = q => { const l = Math.hypot(...q); return q.map(x => x / l); };
const qexp = v => { const a = Math.hypot(...v); if (a < 1e-9) return [0, 0, 0, 1]; const s = Math.sin(a / 2) / a; return [v[0] * s, v[1] * s, v[2] * s, Math.cos(a / 2)]; };
// eng.js 는 (w,x,y,z), 여기는 (x,y,z,w)
export const orientOf = (n, f) => { const q = E.orientOf(n, f); return [q[1], q[2], q[3], q[0]]; };

/* ---------- 1. 영상 → 손마다 자리와 화면 속 손 점 ---------- */
export function read(raw) {
  const A = raw.aspect, F = raw.frames, ok = F.filter(f => f.p && f.p[11][3] > 0.5 && f.p[12][3] > 0.5); if (ok.length < 8) return null;
  const U = pct(ok.map(f => Math.hypot((f.p[11][0] - f.p[12][0]) * A, f.p[11][1] - f.p[12][1])), 0.7);
  const n = F.length; let last = ok[0]; const P = F.map(f => (f.p ? (last = f) : last));
  const Sh = smooth(P.map(f => [(f.p[11][0] + f.p[12][0]) / 2, (f.p[11][1] + f.p[12][1]) / 2]), 1.5);
  const at = (q, i) => [((q[0] - Sh[i][0]) * A) / U, (Sh[i][1] - q[1]) / U];
  const up = k => med(P.map((f, i) => k.reduce((s, j) => s + (Sh[i][1] - f.p[j][1]) / U, 0) / k.length));
  const my = up([9, 10]), ny = up([0]), ey = up([2, 5]);
  const Tb = [[-1.2, -1.12], [0, 0.07], [my, 0.5], [Math.max(ny, my + 0.02), 0.605], [Math.max(ey, my + 0.05), 0.716], [ey + (ey - my) * 1.4, 1.02]];
  const high = y => lin(Tb, y);
  /* 어느 손인지 고르기 */
  const prev = { R: null, L: null }, H = { R: [], L: [] };
  for (let i = 0; i < n; i++) {
    let C = F[i].h.map(h => ({ h, w: at(h.l[0], i), m: at(mix(h.l[0], h.l[9], 0.55), i) })).sort((a, b) => b.h.s[1] - a.h.s[1]);
    C = C.filter((c, k) => !C.slice(0, k).some(d => Math.hypot(d.m[0] - c.m[0], d.m[1] - c.m[1]) < 0.1 && Math.hypot(d.w[0] - c.w[0], d.w[1] - c.w[1]) < 0.12));
    const co = (c, s) => { if (!c) return 0.75; const pw = P[i].p[s === 'R' ? 16 : 15], w = at(pw, i), vis = pw[3]; const pr = prev[s], age = pr ? i - pr.i : 99; return Math.hypot(w[0] - c.w[0], w[1] - c.w[1]) * (0.5 + vis * 0.5) + (c.h.s[0] === s ? 0 : 0.45 * (2 * c.h.s[1] - 1)) + (age < 6 ? Math.min(0.5, Math.hypot(pr.w[0] - c.w[0], pr.w[1] - c.w[1]) * 0.7) : 0.1); };
    let best = [1e9, null, null]; const L = [...C, null];
    for (const a of L) for (const b of L) { if (a && a === b) continue; const v = co(a, 'R') + co(b, 'L'); if (v < best[0]) best = [v, a, b]; }
    for (const [s, c] of [['R', best[1]], ['L', best[2]]]) { H[s][i] = c ? { w: c.w, m: c.m, o: c.h.l.map(q => [((q[0] - c.h.l[0][0]) * A) / U, (c.h.l[0][1] - q[1]) / U, -(q[2] - c.h.l[0][2]) * A / U]), world: c.h.w.map(q => [q[0], -q[1], -q[2]]), odd: c.h.s[0] !== s && c.h.s[1] > 0.6, sc: c.h.s[1] } : null; if (c) prev[s] = { i, w: c.w }; }
  }
  /* 천천히 움직여 건너뛴 장면은 앞뒤의 가운데로 */
  for (const i of raw.skip || []) for (const s of ['R', 'L']) { const a = H[s][i - 1], b = H[s][i + 1]; if (!H[s][i] && a && b) H[s][i] = { w: mix(a.w, b.w, 0.5), m: mix(a.m, b.m, 0.5), o: a.o.map((q, j) => mix(q, b.o[j], 0.5)), world: a.world.map((q, j) => mix(q, b.world[j], 0.5)), odd: a.odd && b.odd, sc: (a.sc + b.sc) / 2 }; }
  /* 팔로 어림한 앞뒤 깊이(손목) */
  const Z = {};
  for (const [s, sh, el, wi] of [['R', 12, 14, 16], ['L', 11, 13, 15]]) Z[s] = P.map((f, i) => {
    const Uw = Math.hypot(...[0, 1, 2].map(k => f.w[11][k] - f.w[12][k])) || 0.35, zs = (f.w[11][2] + f.w[12][2]) / 2, W = H[s][i] ? H[s][i].w : at(f.p[wi], i), Ep = at(f.p[el], i), S = at(f.p[sh], i);
    const zw = -(f.w[wi][2] - zs) / Uw, ze = -(f.w[el][2] - zs) / Uw;
    const za = Math.sqrt(Math.max(0, 0.8 ** 2 - (Ep[0] - S[0]) ** 2 - (Ep[1] - S[1]) ** 2)) * Math.tanh(ze / 0.2), zb = za + Math.sqrt(Math.max(0, 0.72 ** 2 - (W[0] - Ep[0]) ** 2 - (W[1] - Ep[1]) ** 2)) * Math.tanh((zw - ze) / 0.15);
    return clamp((zw * 0.5 + zb * 0.5) * 0.7 + 0.24, 0.1, 1.15);
  });
  const Wp = s => P.map((f, i) => at(f.p[s === 'R' ? 16 : 15], i));
  return { n, U, H, Z, Wp: { R: Wp('R'), L: Wp('L') }, high, Sh, P, A };
}

/* ---------- 2. 손 방향과 손 모양을 화면 속 손 그림에 맞추기 ---------- */
const WT = [1, .5, .7, .9, 1.1, 1.2, .8, .8, 1.1, 1.2, .8, .8, 1.1, 1.1, .8, .8, 1.1, 1.2, .8, .8, 1.1];
const templ = {}; const model = (s, name) => templ[s + name] || (templ[s + name] = buildHand(s, [0, 0, 0], [0, 0, 1], [0, 1, 0], Vc.손모양(name)));
/* k: 사람 손과 아바타 손의 크기 비. 자리는 무게 중심을 맞춰 없앱니다. */
function resid(M, q, ob, k, zw) {
  const n = 21, R = new Array(21); let cx = 0, cy = 0, cz = 0, ox = 0, oy = 0, oz = 0, W = 0;
  for (let j = 0; j < n; j++) { const v = qr(q, M[j]); R[j] = v; const w = WT[j]; W += w; cx += v[0] * w; cy += v[1] * w; cz += v[2] * w; ox += ob[j][0] * w; oy += ob[j][1] * w; oz += ob[j][2] * w; }
  cx /= W; cy /= W; cz /= W; ox /= W; oy /= W; oz /= W; const r = [];
  for (let j = 0; j < n; j++) { const w = Math.sqrt(WT[j]); r.push(((R[j][0] - cx) * k - ob[j][0] + ox) * w, ((R[j][1] - cy) * k - ob[j][1] + oy) * w, ((R[j][2] - cz) * k - ob[j][2] + oz) * w * zw); }
  return r;
}
const sq = r => { let s = 0; for (const x of r) s += x * x; return s; };
function solve3(A, b) { const m = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < 3; i++) { let p = i; for (let j = i + 1; j < 3; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j; [m[i], m[p]] = [m[p], m[i]]; const d = m[i][i] || 1e-9; for (let j = i; j < 4; j++) m[i][j] /= d; for (let j = 0; j < 3; j++) if (j !== i) { const f = m[j][i]; for (let k = i; k < 4; k++) m[j][k] -= f * m[i][k]; } } return m.map(r => r[3]); }
function fit(M, q0, ob, k, zw) {
  let q = q0, r = resid(M, q, ob, k, zw), c = sq(r), lam = 1e-3;
  for (let it = 0; it < 9; it++) {
    const J = [0, 1, 2].map(a => { const v = [0, 0, 0]; v[a] = 1e-3; const r2 = resid(M, qn(qm(qexp(v), q)), ob, k, zw); return r2.map((x, i) => (x - r[i]) / 1e-3); });
    const AA = J.map(a => J.map(b => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; })), g = J.map(a => { let s = 0; for (let i = 0; i < a.length; i++) s -= a[i] * r[i]; return s; });
    for (let i = 0; i < 3; i++) AA[i][i] += lam + 1e-4; const d = solve3(AA, g), q2 = qn(qm(qexp(d.map(x => clamp(x, -0.8, 0.8))), q)), r2 = resid(M, q2, ob, k, zw), c2 = sq(r2);
    if (c2 < c) { const stop = c - c2 < 1e-6; q = q2; r = r2; c = c2; lam *= 0.4; if (stop) break; } else { lam *= 6; if (lam > 1e3) break; }
  }
  return { q, c };
}
export const palmQ = (v, s) => palm(v, s);
const palm = (v, s) => { const f = norm(sub(v[9], v[0])); let n = cross(sub(v[5], v[0]), sub(v[17], v[0])); if (s === 'L') n = mul(n, -1); n = norm(sub(n, mul(f, dot(n, f)))); return orientOf(n, f); };
/* 화면 그림은 같고 앞뒤만 뒤집힌 방향 */
const flip = q => { const n = qr(q, [0, 0, 1]), f = qr(q, [0, 1, 0]); return orientOf([-n[0], -n[1], n[2]], [f[0], f[1], -f[2]]); };
const SP = [[0, 5], [0, 9], [0, 17], [5, 17], [0, 13]];
export function handSize(V) { const T0 = model('R', '편손'), ms = SP.map(([a, b]) => len(sub(T0[a], T0[b]))), K = []; for (const s of ['R', 'L']) V.H[s].forEach(h => { if (h) K.push(Math.max(...SP.map(([a, b], i) => Math.hypot(h.o[a][0] - h.o[b][0], h.o[a][1] - h.o[b][1]) / ms[i]))); }); return clamp(pct(K, 0.8) || 1.75, 1.5, 2.05); }
/* 손가락 마디를 화면 속 손에 맞춰 조금 고칩니다. h0(이름 붙은 손 모양)에서 멀어질수록 벌점. */
export function finger(s, h0, q0, ob, k, sig = 0.3) {
  const pr = (h, v) => { const M = buildHand(s, [0, 0, 0], [0, 0, 1], [0, 1, 0], h), r = resid(M, qn(qm(qexp(v), q0)), ob, k, 0.35); for (let i = 0; i < 13; i++) r.push((h[i] - h0[i]) * (i === 12 ? 0.12 : i < 4 ? 0.10 : 0.09) / sig * 0.3 / 0.3); r.push(v[0] * 0.22, v[1] * 0.22, v[2] * 0.22); return r; };
  let h = h0.slice(), v = [0, 0, 0], r = pr(h, v), c = sq(r), lam = 1e-2; const N = 15, ix = [...Array(12).keys()];
  for (let it = 0; it < 6; it++) {
    const J = []; for (let a = 0; a < N; a++) { const hh = h.slice(), vv = v.slice(); if (a < 12) hh[a] += 2e-3; else vv[a - 12] += 2e-3; const r2 = pr(hh, vv); J.push(r2.map((x, i) => (x - r[i]) / 2e-3)); }
    const A = J.map(a => J.map(b => { let t = 0; for (let i = 0; i < a.length; i++) t += a[i] * b[i]; return t; })), g = J.map(a => { let t = 0; for (let i = 0; i < a.length; i++) t -= a[i] * r[i]; return t; }); for (let i = 0; i < N; i++) A[i][i] *= 1 + lam, A[i][i] += 1e-5;
    const m = A.map((x, i) => [...x, g[i]]); for (let i = 0; i < N; i++) { let p = i; for (let j = i + 1; j < N; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j; [m[i], m[p]] = [m[p], m[i]]; const d = m[i][i]; for (let j = i + 1; j < N; j++) { const f = m[j][i] / d; if (f) for (let z = i; z <= N; z++) m[j][z] -= f * m[i][z]; } } const d = new Array(N); for (let i = N - 1; i >= 0; i--) { let t = m[i][N]; for (let j = i + 1; j < N; j++) t -= m[i][j] * d[j]; d[i] = t / m[i][i]; }
    const h2 = h.map((x, i) => (i < 12 ? clamp(x + clamp(d[i], -0.4, 0.4), i < 4 ? -0.6 : i % 2 ? 0 : -0.35, i < 4 ? 1.6 : i % 2 ? 1.95 : 1.65) : x)), v2 = v.map((x, i) => x + clamp(d[12 + i], -0.3, 0.3)), r2 = pr(h2, v2), c2 = sq(r2); if (c2 < c) { const stop = c - c2 < 1e-5; h = h2; v = v2; r = r2; c = c2; lam *= 0.3; if (stop) break; } else lam *= 8;
  }
  void ix; return { h, q: qn(qm(qexp(v), q0)), c };
}
const DG = Math.PI / 180;
/* 그 팔로 할 수 없는 손 방향이면 벌점 (앞뒤가 뒤집힌 것을 가려냄) */
export function anat(s, A, q) {
  const f = qr(q, [0, 1, 0]), r = mul(qr(q, [1, 0, 0]), s === 'R' ? 1 : -1), a = E.armAngles(s, A.sh, A.el, A.wr, f, r), ov = (v, hi, lo) => Math.max(0, v - hi * DG, -v - lo * DG);
  const u = norm(sub(A.wr, A.el)), bd = Math.max(0, Math.acos(clamp(dot(u, f), -1, 1)) - 70 * DG), pr = ov(a.pr, 92, 100) * clamp((a.bend / DG - 15) / 30, 0, 1), dv = ov(a.dev, 32, 45);
  return 0.4 * Math.min(1.2, pr) ** 2 + 0.35 * bd * bd + 0.1 * dv * dv;
}
/* 손 점(아바타 단위)이 이름 붙은 손 모양 가운데 어느 것에 가까운지 */
export function shapeOf(s, names, P) { const q = palm(P, s), iv = [-q[0], -q[1], -q[2], q[3]], L = P.map(v => qr(iv, sub(v, P[0]))); let b = 0, bc = 1e9; names.forEach((x, m) => { const M = model(s, x), q2 = palm(M, s), i2 = [-q2[0], -q2[1], -q2[2], q2[3]]; let c = 0; for (const j of [4, 8, 12, 16, 20]) { const d = sub(qr(i2, sub(M[j], M[0])), L[j]); c += dot(d, d); } if (c < bc) { bc = c; b = m; } }); return b; }
/* 손가락마다 얼마나 펴졌는지 (1이면 곧게) */
const ext = P => [5, 9, 13, 17].map(j => len(sub(P[j + 3], P[j])) / (len(sub(P[j + 1], P[j])) + len(sub(P[j + 2], P[j + 1])) + len(sub(P[j + 3], P[j + 2])) + 1e-6));
/* 손가락 뿌리에서 얼마나 꺾였는지 (1이면 곧게, 0이면 직각) */
const knk = P => [5, 9, 13, 17].map(j => dot(norm(sub(P[j], P[0])), norm(sub(P[j + 1], P[j]))));
const FC = {};
const palmLen = P => (len(sub(P[9], P[0])) + len(sub(P[5], P[0])) + len(sub(P[17], P[0]))) / 3;
const feat = P => { const u = palmLen(P) || 1; return [...ext(P).map(x => x * 1.2), ...knk(P).map(x => x * 0.4), len(sub(P[4], P[5])) / u, len(sub(P[4], P[17])) / u, len(sub(P[8], P[20])) / u * 0.6]; };
const COMMON = ['편손', '1지', '주먹', '편손벌림', '5지', '4·5지', '1·5지 맞댐', '약간구부린손', '1·5지', '구부린손', '1·2지 붙임', '동그라미', '1·2·3·4·5지 맞댐', '4지', '1·2지 벌림', '손끝모음', '1지 구부림', '반구부린손', '1·2지 구부림', '1·2·5지 벌림', '1·5지 반구부림', '2지', '1·2·3지 벌림', '1·5지 구부림', '꺾은손', '1·2·3·4지 구부림 5지', '둥글게쥔손', '가볍게쥔주먹'];
/* 적힌 손 모양으로 잘 안 맞는 장면이 많으면 흔한 손 모양에서 더 찾음 */
export function extra(V, s, names, h) {
  const F = COMMON.map(x => feat(model(s, x))), vote = {}; let n = 0, bad = 0;
  h.track.forEach((t, i) => { if (!t || V.H[s][i].m[1] < -1.1 || h.rel[i] < 0.5) return; n++; if (t.h) return; const f = feat(V.H[s][i].world), d = g => g.reduce((a, x, j) => a + (x - f[j]) ** 2, 0), own = d(feat(model(s, names[t.m]))); let b = -1, bc = own * 0.6 - 0.04; F.forEach((g, m) => { const c = d(g); if (c < bc) { bc = c; b = m; } }); if (b >= 0 && (t.c > 0.09 || own > 0.35)) { bad++; vote[b] = (vote[b] || 0) + 1; } });
  if (bad < Math.max(5, n * 0.12)) return [];
  return Object.entries(vote).filter(([m, c]) => c >= Math.max(4, bad * 0.22) && !names.includes(COMMON[m])).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => COMMON[m]);
}
export function hands(V, s, names, prior, k0, arm, sh, base) {
  const H = V.H[s], MS = names.map(x => model(s, x)), K = [];
  const k = k0 || handSize(V); void K;
  /* 두 손이 겹치거나 좌우를 잘못 읽은 장면은 덜 믿음 */
  const O2 = V.H[s === 'R' ? 'L' : 'R'], rel = H.map((h, i) => { if (!h) return 1; const o = O2[i], d = o ? Math.hypot(o.m[0] - h.m[0], o.m[1] - h.m[1]) / k : 9; return (0.12 + 0.88 * clamp((d - 0.06) / 0.1, 0, 1)) * (h.odd ? 0.35 : 1) * (V.trust && (V.trust < 2 || (V.face && V.face(h))) ? 0.04 : 1); });
  const cand = H.map((h, i) => {
    if (!h) return null; const o = [], v = h.world, q0 = palm(v, s), st = [q0, flip(q0)]; if (prior && prior[i]) st.push(prior[i]);
    MS.forEach((M, m) => { const got = []; for (const [j, q] of st.entries()) { const r = fit(M, q, h.o, k, j ? 0.02 : 0.3); r.c = sq(resid(M, r.q, h.o, k, 0.2)); if (!got.some(g => qd(g.q, r.q) < 0.15)) got.push(r); } for (const g of got.slice()) { const f = flip(g.q); if (!got.some(x => qd(x.q, f) < 0.5)) got.push({ q: f, c: sq(resid(M, f, h.o, k, 0.2)) }); } if (prior && prior[i]) got.push({ q: prior[i], c: sq(resid(M, prior[i], h.o, k, 0.2)) }); got.forEach(g => o.push({ q: g.q, m, c: g.c, pr: prior && prior[i] ? qd(prior[i], g.q) : 0 })); });
    return o;
  });
  if (globalThis.CDBG) cand.forEach((c, i) => c && globalThis.CDBG.push([s, i, c, arm && arm[i], names]));
  /* 앞뒤 장면과 이어지는 것을 고르기 */
  const idx = cand.map((c, i) => (c ? i : -1)).filter(i => i >= 0); if (idx.length < 3) return null;
  const XM = MS.map(M => [...ext(M), ...knk(M).map(x => x * 0.45)]), XH = H.map(h => h && [...ext(h.world), ...knk(h.world).map(x => x * 0.45)]), xd = (i, m) => { let t = 0; for (let j = 0; j < 8; j++) t += (XM[m][j] - XH[i][j]) ** 2; return Math.min(0.4, 0.45 * t); };
  const own1 = (i, x) => (Math.min(0.5, x.c * 1.6) + (x.h ? 0 : MS.length > 1 ? xd(i, x.m) : 0) + (x.h ? 0 : base && x.m >= base ? 0.1 : 0)) + (x.h ? (V.face && V.face(H[i]) ? 0.3 : 0.16) : 0) * rel[i] + 0.025 * x.pr * x.pr + (arm && arm[i] ? anat(s, arm[i], x.q) : 0) + (sh && sh[i] && x.m < (base || 99) && !x.h && sh[i][0] !== x.m ? sh[i][1] : 0);
  /* 이름 붙은 손 모양으로 안 맞는 장면은 영상 속 손가락을 그대로 읽음 */
  if (V.free) for (const i of idx) {
    if (rel[i] < 0.6 || Math.min(...cand[i].map(x => x.c * 1.6 + xd(i, x.m))) < 0.15) continue;
    const h = H[i], ft = feat(h.world); let b = 0, bc = 1e9; FC[s] = FC[s] || COMMON.map(x => feat(model(s, x))); FC[s].forEach((g, m) => { const c = g.reduce((a, x, j) => a + (x - ft[j]) ** 2, 0); if (c < bc) { bc = c; b = m; } });
    const h0 = Vc.손모양(COMMON[b]), M = model(s, COMMON[b]), q0 = fit(M, palm(h.world, s), h.o, k, 0.3).q, r = finger(s, h0, q0, h.o, k, 1.1), M2 = buildHand(s, [0, 0, 0], [0, 0, 1], [0, 1, 0], r.h), c = sq(resid(M2, r.q, h.o, k, 0.2));
    cand[i].push({ q: r.q, m: names.length, h: r.h, c, pr: prior && prior[i] ? qd(prior[i], r.q) : 0 });
    const f = flip(r.q), cf = sq(resid(M2, f, h.o, k, 0.2)); cand[i].push({ q: f, m: names.length, h: r.h, c: cf, pr: prior && prior[i] ? qd(prior[i], f) : 0 });
  }
  const pass = () => {
    let D = null; const B = [], OW = []; idx.forEach((i, t) => { const c = cand[i], own = c.map(x => own1(i, x)); OW.push(own); if (!t) { D = own; B.push(c.map(() => -1)); return; } const p = cand[idx[t - 1]], gap = i - idx[t - 1], nd = [], nb = []; c.forEach((x, a) => { let bv = 1e9, bi = 0; p.forEach((y, b) => { const g = qd(x.q, y.q), v = D[b] + 0.3 * g * g / gap + (x.m === y.m ? 0 : 0.10); if (v < bv) { bv = v; bi = b; } }); nd.push(bv + own[a]); nb.push(bi); }); D = nd; B.push(nb); });
    let a = D.indexOf(Math.min(...D)); const o = new Array(H.length).fill(null); for (let t = idx.length - 1; t >= 0; t--) { o[idx[t]] = { ...cand[idx[t]][a], k, own: OW[t][a], fit: Math.min(0.5, cand[idx[t]][a].c * 1.6) + (cand[idx[t]][a].h ? 0 : xd(idx[t], cand[idx[t]][a].m)) }; a = B[t][a]; } return o;
  };
  let out = pass();
  /* 잘 맞지 않은 장면은 앞뒤의 좋은 장면 사이에서 다시 찾음 */
  const good = idx.filter(i => out[i].own < 0.2);
  if (good.length > 2) {
    let more = 0;
    for (const i of idx) {
      if (out[i].own < 0.2) continue; const a = good.filter(j => j < i).at(-1), b = good.find(j => j > i); if (a == null && b == null) continue;
      const qa = out[a ?? b], qb = out[b ?? a]; if (qa.h || qb.h) continue; const w = a == null || b == null ? 0 : (i - a) / (b - a), q = slerp(qa.q, qb.q, w), M = MS[(w < 0.5 ? qa : qb).m], m = (w < 0.5 ? qa : qb).m, pr = q => (prior && prior[i] ? qd(prior[i], q) : 0);
      const r = fit(M, q, H[i].o, k, 0.02); cand[i].push({ q: r.q, m, c: sq(resid(M, r.q, H[i].o, k, 0.2)), pr: pr(r.q) }, { q, m, c: Math.min(0.16, sq(resid(M, q, H[i].o, k, 0.2))), pr: pr(q) }); more++;
    }
    if (more) out = pass();
  }
  return { track: out, k, names: [...names, '읽은 손'], rel, err: med(out.filter(Boolean).map(x => Math.sqrt(x.c / 21))) };
}
const slerp = (a, b, u) => { let d = a.reduce((s, x, i) => s + x * b[i], 0), c = b; if (d < 0) { c = b.map(x => -x); d = -d; } if (d > 0.9995) return qn(a.map((x, i) => x + (c[i] - x) * u)); const t = Math.acos(d), s = Math.sin(t); return a.map((x, i) => (x * Math.sin((1 - u) * t) + c[i] * Math.sin(u * t)) / s); };
export const smoothQ = (Q, s) => { const R = Math.ceil(s * 2.5); return Q.map((q, i) => { let o = [0, 0, 0, 0]; for (let k = -R; k <= R; k++) { const p = Q[clamp(i + k, 0, Q.length - 1)], g = Math.exp(-k * k / (2 * s * s)), sg = p.reduce((a, x, j) => a + x * q[j], 0) < 0 ? -1 : 1; o = o.map((x, j) => x + p[j] * g * sg); } return qn(o); }); };
export const util = { med, pct, lin, smooth, qd, qr, qn, qm, slerp, flip, FACEK, clamp, mix, orientOf };
