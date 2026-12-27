/* 오려 낸 앞(옆, 뒤) 그림으로 뼈대가 든 입체 인형을 만듭니다.
   1) 앞모습 윤곽을 부풀려 두께를 만들고, 옆모습이 있으면 그 두께에 맞춥니다.
   2) 점마다 가까운 뼈를 정합니다. 팔이 몸에 붙은 곳은 떼어서 따로 움직이게 합니다. */
import { TALL, PAD } from './cutout.mjs';
const STEP = 5, BLEND = 0.3, UNDER = 0.45;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const data = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);

/* 그림 밖을 가장자리 색으로 채워, 테두리에 배경색이 비치지 않게 합니다. */
function bleed(c, edit, drop, soft) {
  const w = c.width, h = c.height, im = data(c), d = im.data, solid = new Uint8Array(w * h);
  for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] > 200 ? 1 : 0;
  const core = solid.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i] && (x < 2 || y < 2 || x > w - 3 || y > h - 3 || !solid[i - 2] || !solid[i + 2] || !solid[i - 2 * w] || !solid[i + 2 * w])) core[i] = 0; }
  const line = peel(d, w, h, core); if (!line) fringe(d, w, h, core, 1); if (edit) edit(d, w, h, core);
  if (drop) { for (let i = 0; i < core.length; i++) if (core[i] && drop(i % w, (i / w) | 0)) core[i] = 0; fringe(d, w, h, core, 6);
    /* 떼어 낸 자리에 남은 검은 테두리도 벗깁니다. */
    if (line) { const near = i => [i - 1, i + 1, i - w, i + w], dark = i => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11 < 95; let on = []; for (let i = w; i < core.length - w; i++) if (core[i] && dark(i) && near(i).some(j => !core[j])) on.push(i);
      for (let t = 0; t < h * 0.035 && on.length; t++) { const nx = new Set(); for (const i of on) core[i] = 0; for (const i of on) for (const j of near(i)) if (j >= w && j < core.length - w && core[j] && dark(j)) nx.add(j); on = [...nx]; } } }
  const near = i => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w], gone = new Uint8Array(soft ? core.length : 0);
  /* 가슴에 가려진 팔: 떼어 낸 자리 둘레의 그늘진 줄을 더 벗기고, 가장자리보다 안쪽 색으로 메워 얼룩이 지지 않게 합니다. */
  if (soft && drop) {
    for (let i = 0; i < core.length; i++) if (solid[i] && !core[i] && drop(i % w, (i / w) | 0)) gone[i] = 1;
    let on = []; for (let i = w; i < core.length - w; i++) if (core[i] && near(i).some(j => j >= 0 && gone[j])) on.push(i);
    for (let t = 0; t < 10 && on.length; t++) { const nx = new Set(); for (const i of on) { core[i] = 0; gone[i] = 1; } for (const i of on) for (const j of near(i)) if (j >= 0 && j < core.length && core[j]) nx.add(j); on = [...nx]; }
  }
  const own = core.slice(); if (soft) { let on = []; for (let i = 0; i < core.length; i++) if (core[i] && near(i).some(j => j < 0 || j >= core.length || !core[j])) on.push(i); for (let t = 0; t < 7; t++) { const nx = new Set(); for (const i of on) core[i] = 0; for (const i of on) for (const j of near(i)) if (j >= 0 && j < core.length && core[j]) nx.add(j); on = [...nx]; } }
  const q = [], src = soft ? new Int32Array(core.length) : null; for (let i = 0; i < core.length; i++) if (core[i]) { q.push(i); if (src) src[i] = i; }
  for (let k = 0; k < q.length; k++) { const i = q[k]; for (const j of near(i)) if (j >= 0 && j < core.length && !core[j]) { core[j] = 1; const f = src ? (src[j] = src[i]) : i; if (!own[j]) { d[j * 4] = d[f * 4]; d[j * 4 + 1] = d[f * 4 + 1]; d[j * 4 + 2] = d[f * 4 + 2]; } q.push(j); } }
  if (soft) { const fill = q.filter(i => gone[i] && i > w * 2 && i < core.length - w * 2); for (let t = 0; t < 30; t++) for (let a = 0; a < fill.length; a++) { const i = fill[t & 1 ? fill.length - 1 - a : a]; for (let k = 0; k < 3; k++) d[i * 4 + k] = (d[(i - 2) * 4 + k] + d[(i + 2) * 4 + k] + d[(i - 2 * w) * 4 + k] + d[(i + 2 * w) * 4 + k]) / 4; } }
  for (let i = 3; i < d.length; i += 4) d[i] = 255;
  const o = mk(w, h); o.getContext('2d').putImageData(im, 0, 0); return o;
}
/* 테두리에 얇게 남은 배경색: 안쪽 색과 뚜렷이 다르면 몇 점만 벗깁니다. 그대로 두면 옆면에 허연 줄로 늘어납니다. */
function fringe(d, w, h, core, times) {
  for (let t = 0; t < times; t++) {
    const off = [];
    for (let y = 6; y < h - 6; y++) for (let x = 6; x < w - 6; x++) {
      const i = y * w + x; if (!core[i] || (core[i - 1] && core[i + 1] && core[i - w] && core[i + w])) continue;
      let gx = 0, gy = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (core[i + b * w + a]) { gx += a; gy += b; }
      const g = Math.hypot(gx, gy); if (g < 2) continue; const at = k => Math.round(y + (gy / g) * k) * w + Math.round(x + (gx / g) * k), dif = j => !(j >= 0 && j < core.length) || !core[j] || Math.max(Math.abs(d[i * 4] - d[j * 4]), Math.abs(d[i * 4 + 1] - d[j * 4 + 1]), Math.abs(d[i * 4 + 2] - d[j * 4 + 2])) > 24;
      /* 안쪽 어디에도 비슷한 색이 없을 때만: 옷의 줄무늬 옆 바탕색을 벗기지 않게 */
      if (core[at(5)] && [Math.max(3, 7 - t), 9, 13, 18, 24].every(k => dif(at(k)))) off.push(i);
    }
    for (const i of off) core[i] = 0;
  }
}
/* 만화처럼 검은 테두리가 둘러진 그림이면 그 테두리를 벗깁니다. 그대로 두면 옆면이 온통 검게 늘어납니다. */
function peel(d, w, h, core) {
  const deep = Math.round(h * 0.05), dep = new Int16Array(core.length).fill(-1), lum = i => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11, q = [];
  for (let i = 0; i < core.length; i++) if (core[i] && (!core[i - 1] || !core[i + 1] || !core[i - w] || !core[i + w])) { dep[i] = 0; q.push(i); }
  let a = 0, an = 0, b = 0, bn = 0; const skin = Math.round(h * 0.006), near = i => [i - 1, i + 1, i - w, i + w];
  for (let k = 0; k < q.length; k++) { const i = q[k]; if (dep[i] === skin) { an++; if (lum(i) < 70) a++; } if (dep[i] === deep) { bn++; if (lum(i) < 70) b++; } if (dep[i] < deep) for (const j of near(i)) if (j >= 0 && j < core.length && core[j] && dep[j] < 0) { dep[j] = dep[i] + 1; q.push(j); } }
  if (!an || !bn || a / an < 0.65 || b / bn > 0.3) return false;
  /* 테두리만 어두운지, 검은 옷처럼 안쪽까지 어두운지 */
  let dark = 0, light = 0; for (const i of q) if (dep[i] === skin && lum(i) < 70) { let gx = 0, gy = 0; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const z = i + v * w + u, e = core[z] ? (dep[z] < 0 ? deep : dep[z]) : 0; gx += u * e; gy += v * e; } const g = Math.hypot(gx, gy) || 1, at = u => i + Math.round((gy / g) * deep * u) * w + Math.round((gx / g) * deep * u), far = [0.5, 0.75, 1].map(at).filter(j => core[j]); if (far.length) { dark++; if (far.some(j => lum(j) > 85)) light++; } }
  if (light < dark * 0.5) return false;
  /* 가장자리에서 어두운 점을 따라 들어가며 지우고, 흐린 경계 몇 점을 더 지웁니다. */
  let on = []; for (const i of q) if (dep[i] <= skin) { core[i] = 0; on.push(i); }
  while (on.length) { const nx = []; for (const i of on) for (const j of near(i)) if (j >= 0 && j < core.length && core[j] && dep[j] >= 0 && dep[j] < deep * 0.8 && lum(j) < 95) { core[j] = 0; nx.push(j); } on = nx; }
  for (let t = 0; t < Math.round(h * 0.005); t++) { const off = []; for (const i of q) if (core[i] && near(i).some(j => !core[j])) off.push(i); for (const i of off) core[i] = 0; }
  return true;
}
/* 뒷모습이 없을 때: 앞 그림의 얼굴 자리를 머리 가장자리 색으로 덮습니다. */
function hideFace(neckY) {
  return (d, w, h, core) => {
    const G = 8, gw = Math.ceil(w / G), gh = Math.ceil(neckY / G), on = new Uint8Array(gw * gh), dep = new Int16Array(gw * gh).fill(-1), q = [];
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) on[y * gw + x] = core[Math.min(h - 1, y * G + 4) * w + Math.min(w - 1, x * G + 4)];
    for (let i = 0; i < on.length; i++) { const x = i % gw, y = (i / gw) | 0; if (on[i] && (x < 1 || x > gw - 2 || y < 1 || !on[i - 1] || !on[i + 1] || !on[i - gw] || (y < gh - 1 && !on[i + gw]))) { dep[i] = 0; q.push(i); } }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % gw; for (const j of [x ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, i - gw, i + gw]) if (j >= 0 && j < on.length && on[j] && dep[j] < 0) { dep[j] = dep[i] + 1; q.push(j); } }
    const deep = Math.max(...dep), a = deep * 0.1, b = Math.max(a + 1.5, deep * 0.24), v = new Float32Array(gw * gh * 3), fix = new Uint8Array(gw * gh);
    let n = 0; const mean = [0, 0, 0];
    for (let i = 0; i < on.length; i++) if (on[i] && dep[i] >= a && dep[i] <= b && ((i / gw) | 0) < gh * 0.62) { const s = [0, 0, 0]; let c = 0; const X = (i % gw) * G, Y = ((i / gw) | 0) * G; for (let y = Y; y < Math.min(h, Y + G); y += 2) for (let x = X; x < Math.min(w, X + G); x += 2) if (core[y * w + x]) { const o = (y * w + x) * 4; s[0] += d[o]; s[1] += d[o + 1]; s[2] += d[o + 2]; c++; } if (c) { fix[i] = 1; n++; for (let k = 0; k < 3; k++) { v[i * 3 + k] = s[k] / c; mean[k] += s[k] / c; } } }
    if (!n) return;
    for (let i = 0; i < on.length; i++) if (!fix[i]) for (let k = 0; k < 3; k++) v[i * 3 + k] = mean[k] / n;
    for (let t = 0; t < 240; t++) for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x; if (fix[i] || !on[i]) continue; for (let k = 0; k < 3; k++) { let s = 0, c = 0; for (const j of [x ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, y ? i - gw : -1, y < gh - 1 ? i + gw : -1]) if (j >= 0 && on[j]) { s += v[j * 3 + k]; c++; } if (c) v[i * 3 + k] = s / c; } }
    const at = (x, y, k) => { const fx = Math.max(0, Math.min(gw - 1.001, x / G - 0.5)), fy = Math.max(0, Math.min(gh - 1.001, y / G - 0.5)), i = fx | 0, j = fy | 0, p = fx - i, r = fy - j, o = j * gw + i; return (v[o * 3 + k] * (1 - p) + v[(o + 1) * 3 + k] * p) * (1 - r) + (v[(o + gw) * 3 + k] * (1 - p) + v[(o + gw + 1) * 3 + k] * p) * r; };
    for (let y = 0; y < neckY; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!core[i]) continue; const e = dep[((y / G) | 0) * gw + ((x / G) | 0)]; const u = Math.max(0, Math.min(1, (e - a) / (b - a))) * Math.min(1, (neckY - y) / 24); if (u > 0) for (let k = 0; k < 3; k++) d[i * 4 + k] += (at(x, y, k) - d[i * 4 + k]) * u; }
  };
}

/* 앞 그림의 뼈마디를 뒤 그림의 같은 뼈마디로 옮기는 셈. 길이가 너무 다르면(잘못 찾은 관절) 그 마디는 옮기지 않습니다. */
function limbs(A, B, base) {
  const out = {}, tip = (P, a, b, t) => [P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t];
  for (const [n, s] of [['left', 'l'], ['right', 'r']]) for (const chain of [[['UpperArm', 'Sh', 'El'], ['LowerArm', 'El', 'Wr'], ['Hand', 'Wr', null, 'El']], [['UpperLeg', 'Hip', 'Kn'], ['LowerLeg', 'Kn', 'An'], ['Foot', 'An', null, 'Kn']]]) {
    let good = true; const made = {};
    for (const [bone, a, b, c] of chain) {
      const ka = s + a, end = P => (b ? P[s + b] : tip(P, s + c, ka, 1.45)), p0 = base(A[ka]), p1 = base(end(A)), q0 = B[ka], q1 = end(B), u = [p1[0] - p0[0], p1[1] - p0[1]], v = [q1[0] - q0[0], q1[1] - q0[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, k = lv / lu;
      if (k < 0.6 || k > 1.6 || Math.hypot(q0[0] - p0[0], q0[1] - p0[1]) > TALL * 0.3) { good = false; break; }
      made[n + bone] = p => { const z = base(p), x = z[0] - p0[0], y = z[1] - p0[1], t = ((x * u[0] + y * u[1]) / lu) * k, o = (x * -u[1] + y * u[0]) / lu; return [q0[0] + (v[0] * t - v[1] * o) / lv, q0[1] + (v[1] * t + v[0] * o) / lv]; };
    }
    if (good) Object.assign(out, made);
  }
  return out;
}

/* 그림이 비치는 정도만 담은 그림 */
function mask(c) { const o = mk(c.width, c.height), a = data(c), d = a.data; for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = d[i + 3]; d[i + 3] = 255; } o.getContext('2d').putImageData(a, 0, 0); return o; }
const near4p = (i, w) => [i - 1, i + 1, i - w, i + w];
const seg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l)); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };

/* 뒤 그림을 좌우로 뒤집어 앞 그림에 포개 봅니다. 거의 같으면(한 번에 그린 그림) 관절로 옮기지 않고 그대로 붙입니다. 뒤에서 읽은 관절은 위아래로 많이 틀립니다. */
const SLIP = 0.012, FORE = 0.85;
function twin(F, w, h, fm, D, bw, bh, bm) { let u = 0, v = 0; for (let y = 0; y < Math.min(h, bh); y += 4) for (let x = 0; x < w; x += 4) { const q = Math.round(bm - (x - fm)), a = F[(y * w + x) * 4 + 3] > 127, b = q >= 0 && q < bw && D[(y * bw + q) * 4 + 3] > 127; if (a || b) v++; if (a && b) u++; } return u > v * 0.88; }
/* 머리카락이 어깨를 덮어 팔이 몸에서 떨어지면, 어깨 둘레의 머리카락을 몸으로 보고 다시 만듭니다. */
export function build(o) { return make(o, false) || make(o, true); }
function make({ front, side, back, joints: J, backJoints = null, sideLeft = true, sex = '', more = {} }, loose) {
  const w = front.width, h = front.height, W = Math.ceil(w / STEP) + 1, H = Math.ceil(h / STEP) + 1, N = W * H;
  const F = data(front).data, alpha = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : F[((y | 0) * w + (x | 0)) * 4 + 3] / 255);
  /* 격자마다 그림이 얼마나 차 있는지 */
  let sol = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) s += alpha(x * STEP + a * 1.5, y * STEP + b * 1.5); sol[y * W + x] = s / 25; }
  const cover = sol, inn = new Uint8Array(N); for (let i = 0; i < N; i++) inn[i] = cover[i] > 0.5 ? 1 : 0;
  const near4 = i => { const x = i % W; return [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]; };
  /* 손은 격자로 만들면 손가락이 뭉칩니다. 손 둘레를 조금 넓게 만들고, 그림의 윤곽대로 잘라 보여 줍니다(hand 1 = 손). */
  const hand = new Float32Array(N); for (const s of ['l', 'r']) {
    const El = J[s + 'El'].map(v => v / STEP), Wr = J[s + 'Wr'].map(v => v / STEP), l = Math.hypot(Wr[0] - El[0], Wr[1] - El[1]) || 1, u = [(Wr[0] - El[0]) / l, (Wr[1] - El[1]) / l], z = Math.max(8, l * 0.75);
    const at2 = i => { const x = (i % W) - Wr[0], y = ((i / W) | 0) - Wr[1]; return [x * u[0] + y * u[1], Math.abs(x * -u[1] + y * u[0])]; }, grow = [];
    for (let i = 0; i < N; i++) { const [t, o] = at2(i); if (t > -2 && t < z && o < z * 0.75 && (inn[i] || cover[i] > 0.02)) grow.push([i, t]); }
    const own = new Set(grow.map(g => g[0])); for (const [i, t] of grow) { if (!inn[i] && t >= 3) { let bad = false; for (const j of [i - 2, i + 2, i - 2 * W, i + 2 * W]) if (j >= 0 && j < N && inn[j] && !own.has(j)) bad = true; if (!bad) inn[i] = 2; } hand[i] = Math.max(0, Math.min(1, t / 3)); }
  }
  for (let i = 0; i < N; i++) if (inn[i] === 2) for (const j of near4(i)) if (j >= 0 && j < N && !inn[j] && hand[i] === 1) { inn[j] = 3; hand[j] = 1; }
  for (let i = 0; i < N; i++) if (inn[i]) inn[i] = 1; else hand[i] = 0;
  /* 가장 큰 덩어리만 */
  { const id = new Int32Array(N); let best = 0, bk = 0, k = 0; for (let s = 0; s < N; s++) { if (!inn[s] || id[s]) continue; k++; let n = 0; const q = [s]; id[s] = k; while (q.length) { const i = q.pop(); n++; for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && !id[j]) { id[j] = k; q.push(j); } } if (n > best) { best = n; bk = k; } } for (let i = 0; i < N; i++) if (id[i] !== bk) inn[i] = 0; }
  const G = {}; for (const k in J) G[k] = [J[k][0] / STEP, J[k][1] / STEP];
  /* 윤곽까지 거리 */
  const edt = new Float32Array(N).fill(1e6); { const r2 = Math.SQRT2, f = (i, j, c) => { if (j >= 0 && j < N && edt[j] + c < edt[i]) edt[i] = edt[j] + c; }; for (let i = 0; i < N; i++) if (!inn[i]) edt[i] = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (x) f(i, i - 1, 1); f(i, i - W, 1); if (x) f(i, i - W - 1, r2); if (x < W - 1) f(i, i - W + 1, r2); } for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (x < W - 1) f(i, i + 1, 1); f(i, i + W, 1); if (x < W - 1) f(i, i + W + 1, r2); if (x) f(i, i + W - 1, r2); } }
  const E = p => edt[Math.max(0, Math.min(H - 1, Math.round(p[1]))) * W + Math.max(0, Math.min(W - 1, Math.round(p[0])))];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let top = H, bot = 0; for (let i = 0; i < N; i++) if (inn[i]) { const y = (i / W) | 0; if (y < top) top = y; if (y > bot) bot = y; }
  const hipC = mix(G.lHip, G.rHip, 0.5), head = [G.neck[0], (G.neck[1] + top) / 2];

  /* 팔이 몸에 붙은 곳을 떼어 냅니다. part 0 몸, 1 왼팔, 2 오른팔 */
  const part = new Uint8Array(N), arms = {};
  for (const [k, s] of [[1, 'l'], [2, 'r']]) {
    const S = G[s + 'Sh'], El = G[s + 'El'], Wr = G[s + 'Wr'], tip = mix(El, Wr, 1.45 + Math.max(0, 0.5 - len(El, Wr) / (E(Wr) * 8 + 1))), r = Math.max(2, Math.min(Math.max(E(El), E(Wr)) * 1.2 || 99, len(S, Wr) * 0.62 + 1));
    arms[s] = { S, El, Wr, tip, r, k };
  }
  /* 긴 머리: 턱 높이의 맨 바깥이 얼굴빛이 아니면 머리카락입니다. 그 색을 따라 어깨 위로 내려온 곳까지 찾아, 팔이 아니라 머리를 따라 움직이게 합니다. */
  const hair = new Uint8Array(N); let hue0 = null; {
    const tint = i => { const o = (Math.min(h - 1, ((i / W) | 0) * STEP) * w + Math.min(w - 1, (i % W) * STEP)) * 4; return [F[o], F[o + 1], F[o + 2]]; }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), ny = Math.round(G.neck[1]), hh = ny - top, med = l => [0, 1, 2].map(k => { const v = l.map(c => c[k]).sort((a, b) => a - b); return v[v.length >> 1]; });
    const skin = []; for (let y = Math.round(ny - hh * 0.3); y < ny - hh * 0.12; y++) for (let x = -4; x <= 4; x++) { const i = y * W + Math.round(G.neck[0]) + x; if (inn[i]) skin.push(tint(i)); }
    for (const d of [-1, 1]) {
      const edge = []; for (let y = Math.round(ny - hh * 0.22); y <= ny; y++) { let x = d < 0 ? 0 : W - 1; while (x >= 0 && x < W && !(inn[y * W + x] && edt[y * W + x] > 2)) x -= d; if (x >= 0 && x < W && Math.abs(x - G.neck[0]) > 3) edge.push(y * W + x); }
      if (edge.length < 4 || !skin.length) continue; const c = med(edge.map(tint)), sk = med(skin); if (far(c, sk) < 70) continue;
      const hue = t => { const m = t[0] + t[1] + t[2] + 24; return [t[0] / m, t[1] / m, t[2] / m]; }, cloth = [0.4, 0.6, 0.8].map(k => mix(G.lEl, G.lWr, k)).concat([0.4, 0.6, 0.8].map(k => mix(G.rEl, G.rWr, k))).map(p => Math.round(p[1]) * W + Math.round(p[0])).filter(i => inn[i]).map(tint).filter(t => far(t, c) > 20), same = i => { const t = tint(i), v = far(t, c); return v < 48 && v < far(t, sk) && cloth.every(k => far(hue(k), hue(c)) > 0.07 ? far(hue(t), hue(c)) < far(hue(t), hue(k)) : v < far(t, k) * 0.9); }, q = edge.filter(same), suit = [0.3, 0.42, 0.54, 0.66].flatMap(t => [-4, 0, 4].map(o => { const p = mix(G.neck, hipC, t); return Math.round(p[1]) * W + Math.round(p[0]) + o; })).filter(i => inn[i]), /* 몸통의 옷이 머리(또는 모자)와 같은 색이면 어깨 아래는 옷입니다. */ lim = suit.length > 5 && suit.filter(i => far(tint(i), c) < 60).length > suit.length * 0.6 ? ny : ny + hh * 0.9; q.forEach(i => { hair[i] = 1; }); hue0 = { c, sk };
      while (q.length) { const i = q.pop(); for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && !hair[j] && ((j / W) | 0) < lim && ((j / W) | 0) > ny - hh * 0.6 && (same(j) || edt[j] < 1.6)) { hair[j] = 1; if (same(j)) q.push(j); } }
    }
  }
  /* 가슴 범위를 정해 준 그림: 그 안은 늘 몸입니다(머리카락과 같은 색의 옷이어도). */
  const area = side && sex !== 'm' && more.chest ? ['l', 'r'].map(s => more.chest[s].map(v => v / STEP)) : null, inArea = (x, y) => !!area && area.some(e => ((x - e[0]) / e[2]) ** 2 + ((y - e[1]) / e[3]) ** 2 < 1);
  if (loose || area) for (let i = 0; i < N; i++) if (hair[i] && ((i / W) | 0) > G.neck[1] && ['l', 'r'].some(s => Math.hypot(i % W - arms[s].S[0], ((i / W) | 0) - arms[s].S[1]) < Math.max(arms[s].r * 2.6, len(arms.l.S, arms.r.S) * 0.36))) hair[i] = 0;
  if (area) for (let i = 0; i < N; i++) if (hair[i] && inArea(i % W, (i / W) | 0)) hair[i] = 0;
  const headR = Math.max(3, Math.min(E(head), (G.neck[1] - top) / 2 + 1)), torsoR = Math.max(3, len(G.lHip, G.rHip) * 0.6), legR = Math.max(2, Math.min(E(G.lKn) || 9, E(G.rKn) || 9), len(G.lHip, G.rHip) * 0.55);
  const quad = [G.lSh, G.lHip, G.rHip, G.rSh], inQuad = p => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const a = quad[i], b = quad[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  for (let i = 0; i < N; i++) {
    if (!inn[i] || hair[i]) continue; const p = [i % W, (i / W) | 0];
    let b = inQuad(p) ? 0 : Math.min(...quad.map((a, k) => seg(p, a, quad[(k + 1) % 4]))) / (torsoR * 0.45);
    b = Math.min(b, seg(p, mix(G.neck, head, 0.6), mix(head, [head[0], top], 0.3)) / headR, seg(p, G.neck, hipC) / torsoR);
    for (const s of ['l', 'r']) b = Math.min(b, seg(p, G[s + 'Hip'], G[s + 'Kn']) / legR, seg(p, G[s + 'Kn'], G[s + 'An']) / legR);
    let best = b; for (const s of ['l', 'r']) { const a = arms[s]; if (p[1] < G.neck[1] && Math.min(a.El[1], a.Wr[1]) > G.neck[1]) continue; const v = Math.min(seg(p, mix(a.S, a.El, 0.35), a.El), seg(p, a.El, a.Wr), seg(p, a.Wr, a.tip)) / a.r; if (v < best && (v < 1.05 || b > 2.2)) { best = v; part[i] = a.k; } }
  }
  /* 몸에서 떨어져 나온 조각은 가까운 팔에, 팔에서 떨어져 나온 조각은 몸에 붙입니다. */
  const tidyParts = () => { const id = new Int32Array(N), g = []; for (let s = 0; s < N; s++) { if (!inn[s] || id[s]) continue; const k = g.length + 1, q = [s], c = []; let arm = 0; id[s] = k; while (q.length) { const i = q.pop(); c.push(i); for (const j of near4(i)) if (j >= 0 && j < N && inn[j]) { if (part[j] !== part[s]) arm = part[j] || arm; else if (!id[j]) { id[j] = k; q.push(j); } } } g.push({ c, p: part[s], arm }); }
    for (const p of [0, 1, 2]) { const l = g.filter(x => x.p === p).sort((a, b) => b.c.length - a.c.length).slice(1); for (const x of l) for (const i of x.c) part[i] = p ? 0 : x.arm; } };
  tidyParts();
  /* 팔을 벌려 겨드랑이가 보이면: 겨드랑이에서 어깨 위까지 한 줄로 나누고, 그 줄은 자르지 않고 늘어나게 합니다. */
  for (const s of ['l', 'r']) {
    const a = arms[s], d = Math.sign(a.El[0] - a.S[0]) || 1, on = (x, y) => { const X = Math.round(x), Y = Math.round(y); return X >= 0 && Y >= 0 && X < W && Y < H && inn[Y * W + X]; };
    const armX = y => { const P = [a.S, a.El, a.Wr, a.tip]; for (let k = 0; k < 3; k++) if (y >= Math.min(P[k][1], P[k + 1][1]) && y <= Math.max(P[k][1], P[k + 1][1]) && P[k][1] !== P[k + 1][1]) return P[k][0] + ((y - P[k][1]) / (P[k + 1][1] - P[k][1])) * (P[k + 1][0] - P[k][0]); return null; };
    let A = null; for (let y = Math.ceil(a.S[1] + 2); y < Math.min(hipC[1], a.Wr[1]) && !A; y++) { const e = armX(y); if (e == null || !on(e, y)) continue; for (let x = Math.round(a.S[0] - d * 3); d > 0 ? x < e : x > e; x += d) if (!on(x, y) && !on(x, y + 2)) { A = [x, y]; break; } }
    if (!A || A[1] - a.S[1] > (hipC[1] - a.S[1]) * 0.75) continue;
    const l = len(A, a.S) || 1, v = [(a.S[0] - A[0]) / l, (a.S[1] - A[1]) / l]; let T = a.S; for (let t = l; t < l + torsoR * 2; t += 0.5) { const p = [A[0] + v[0] * t, A[1] + v[1] * t]; if (!on(...p) || p[1] < G.neck[1]) break; T = p; }
    a.gap = { A, T, w: len(A, T), n: [-v[1], v[0]] }; if ((a.El[0] - A[0]) * a.gap.n[0] + (a.El[1] - A[1]) * a.gap.n[1] < 0) a.gap.n = a.gap.n.map(q => -q);
    /* 팔꿈치에서 줄을 넘지 않고 닿는 곳이 팔 */
    const sg = i => ((i % W) - A[0]) * a.gap.n[0] + (((i / W) | 0) - A[1]) * a.gap.n[1], seen = new Uint8Array(N); let q = []; for (let i = 0; i < N; i++) if (inn[i] && !hair[i] && part[i] === a.k && sg(i) > 0) { seen[i] = 1; q.push(i); }
    const inBand = i => { const t = ((i % W) - A[0]) * v[0] + (((i / W) | 0) - A[1]) * v[1]; return t > -2 && t < a.gap.w + 2; }; a.gap.sg = sg;
    while (q.length) { const i = q.pop(); for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && !hair[j] && !seen[j] && sg(j) > 0 && inBand(j)) { seen[j] = 1; q.push(j); } }
    for (let i = 0; i < N; i++) if (inn[i]) { if (seen[i]) part[i] = a.k; else if (part[i] === a.k) part[i] = 0; }
    /* 어깨 관절은 팔의 가운데 줄이 그 줄과 만나는 곳에 둡니다. 더 아래에 두면 팔을 들 때 어깨가 가라앉습니다. */
    const mids = []; for (const t of [0.45, 0.6, 0.75, 0.9]) { const c = mix(a.S, a.El, t), e = len(a.S, a.El) || 1, u = [-(a.El[1] - a.S[1]) / e, (a.El[0] - a.S[0]) / e], go = z => { let k = 0; while (k < torsoR * 2 && on(c[0] + u[0] * z * k, c[1] + u[1] * z * k)) k += 0.5; return k; }; if (on(...c)) { const p = go(1), q = go(-1); mids.push({ c: [c[0] + (u[0] * (p - q)) / 2, c[1] + (u[1] * (p - q)) / 2], w: (p + q) / 2 }); } }
    let f = 0.2; if (mids.length > 1) { const p = mids[0].c, q = mids[mids.length - 1].c, X = q[0] - p[0], Y = q[1] - p[1], U = A[0] - T[0], V = A[1] - T[1], D = U * Y - V * X; if (Math.abs(D) > 1e-3) f = ((p[0] - T[0]) * Y - (p[1] - T[1]) * X) / D; a.w = mids[0].w; }
    /* 가슴이 커서 겨드랑이를 가린 그림: 팔과 몸이 만나 보이는 곳(A)은 가슴 옆이고, 진짜 겨드랑이는 그보다 위에 있습니다. 허리보다 훨씬 넓은 곳에서 만나면 그런 그림으로 보고, 팔 굵기만큼만 이어 두고 그 아래는 떼어 냅니다. */
    const waist = (() => { const l = []; for (let y = Math.round(A[1] + 3); y < hipC[1]; y++) { let x = Math.round(G.neck[0]); while (x > 0 && x < W && inn[y * W + x]) x += d; l.push(Math.abs(x - G.neck[0])); } return l.length ? Math.min(...l) : 99; })(), puff = (Math.abs(A[0] - G.neck[0]) - waist) / Math.max(1, Math.abs(a.S[0] - G.neck[0]));
    if (puff > 0.25) {
      const ws = [[a.S, a.El, 0.8], [a.S, a.El, 0.95], [a.El, a.Wr, 0.12], [a.El, a.Wr, 0.25]].map(([p, q, t]) => { const c = mix(p, q, t), e = len(p, q) || 1, u = [-(q[1] - p[1]) / e, (q[0] - p[0]) / e], go = z => { let k = 0; while (k < torsoR * 2 && on(c[0] + u[0] * z * k, c[1] + u[1] * z * k)) k += 0.5; return k; }; return go(1) + go(-1); }).sort((p, q) => p - q), g = a.gap, w = Math.max(5, ((ws[1] + ws[2]) / 2) * 1.45);
      if (w < g.w * 0.9) { g.low = A; g.A = mix(T, A, w / g.w); g.w = w; g.thin = (ws[1] + ws[2]) / 2; }
    }
    a.S = G[s + 'Sh'] = mix(T, a.gap.A, Math.max(0.16, Math.min(0.34, f)));
  }
  /* 가슴 범위를 정해 준 그림은, 가슴 바깥의 겨드랑이와 어깨 위를 잇는 줄에서 팔을 나눕니다. */
  if (area) { for (const [n, s] of ['l', 'r'].entries()) {
    const a = arms[s], e = area[n], d = Math.sign(a.El[0] - G.neck[0]) || 1; let P = null;
    /* 팔과 몸 사이 빈 곳의 맨 위가 겨드랑이입니다. 팔을 옆으로 든 그림에서는 높이가 비슷하므로 몸에 가까운 쪽을 고릅니다. */
    let far = 1e9; for (let x = Math.round(G.neck[0] + (a.S[0] - G.neck[0]) * 0.5); (a.El[0] - x) * d > 0 && x > 0 && x < W; x += d) for (let y = Math.max(1, Math.round(a.S[1] + 2)); y < hipC[1]; y++) if (!inn[y * W + x] && inn[(y - 1) * W + x]) { const v = y + Math.abs(x - G.neck[0]) * 0.35; if (v < far) { far = v; P = [x, y]; } break; }
    if (P) {
      const tx = Math.round(P[0] - d); let ty = P[1] - 2; while (ty > 0 && inn[ty * W + tx]) ty--; const T = [tx, ty + 1], w = len(P, T) || 1, v = [(T[0] - P[0]) / w, (T[1] - P[1]) / w]; let nn = [-v[1], v[0]]; if (nn[0] * d < 0) nn = nn.map(q => -q); const sg = i => ((i % W) - P[0]) * nn[0] + (((i / W) | 0) - P[1]) * nn[1];
      const near = p => Math.min(seg(p, a.S, a.El), seg(p, a.El, a.Wr), seg(p, a.Wr, a.tip));
      for (let i = 0; i < N; i++) { const x = i % W, y = (i / W) | 0; if (!inn[i] || hair[i] || (x - G.neck[0]) * d < 0) continue; const on = y > T[1] - w * 0.6 && sg(i) > 0 && (y < P[1] || (!inArea(x, y) && (part[i] === a.k || near([x, y]) < a.r * 1.6))); if (on) part[i] = a.k; else if (part[i] === a.k) part[i] = 0; }
      a.gap = { A: P, T, w, n: nn, sg, own: true }; a.S = G[s + 'Sh'] = mix(T, P, 0.34);
    } else for (let i = 0; i < N; i++) if (part[i] === a.k && inArea(i % W, (i / W) | 0)) part[i] = 0;
  } tidyParts(); }
  /* 소매 끝처럼 색이 또렷이 갈리는 곳에 맞춰, 팔과 몸의 경계를 한 번 더 다듬습니다. */
  {
    const col = new Float32Array(N * 3); for (let i = 0; i < N; i++) if (inn[i]) { const o = (Math.min(h - 1, ((i / W) | 0) * STEP) * w + Math.min(w - 1, (i % W) * STEP)) * 4; for (let k = 0; k < 3; k++) col[i * 3 + k] = F[o + k]; }
    for (const s of ['l', 'r']) {
      const a = arms[s]; if ((a.gap && !a.gap.low) || area) continue; const below = i => !a.gap || ((i % W) - a.gap.A[0]) * (a.gap.low[0] - a.gap.A[0]) + (((i / W) | 0) - a.gap.A[1]) * (a.gap.low[1] - a.gap.A[1]) > 0, band = new Uint8Array(N), wide = Math.max(2, a.r * 0.8), edge = [];
      for (let i = 0; i < N; i++) if (inn[i] && part[i] === a.k && below(i) && near4(i).some(j => j >= 0 && j < N && inn[j] && part[j] === 0)) edge.push(i);
      if (!edge.length) continue; let q = edge.slice(); const st = new Map(q.map(i => [i, 0])); for (let k = 0; k < q.length; k++) { const i = q[k], e = st.get(i); band[i] = 1; if (e >= wide) continue; for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && !st.has(j) && (part[j] === a.k || part[j] === 0)) { st.set(j, e + 1); q.push(j); } }
      const axis = p => Math.min(seg(p, a.El, a.Wr), seg(p, a.Wr, a.tip), seg(p, mix(a.S, a.El, 0.35), a.El));
      for (const i of st.keys()) { const p = [i % W, (i / W) | 0]; if (!below(i) || (!a.gap && Math.hypot(p[0] - a.S[0], p[1] - a.S[1]) < a.r * 1.2) || (part[i] === a.k && axis(p) < a.r * 0.35)) band[i] = 0; }
      /* 팔 쪽에서 오는 길과 몸 쪽에서 오는 길을 따로 재서, 색이 확실히 갈릴 때만 처음 정한 것을 바꿉니다(소매와 몸이 같은 색이면 그대로). */
      const walk = from => { const t = new Float32Array(N).fill(1e6); let q = []; for (const i of st.keys()) if ((!band[i] || st.get(i) >= wide) && part[i] === from) { t[i] = 0; q.push(i); } while (q.length) { const nx = []; for (const i of q) for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && band[j]) { const c = t[i] + 0.04 + Math.max(0, Math.hypot(col[i * 3] - col[j * 3], col[i * 3 + 1] - col[j * 3 + 1], col[i * 3 + 2] - col[j * 3 + 2]) - 6) / 30; if (c < t[j] - 1e-4) { t[j] = c; nx.push(j); } } q = nx; } return t; };
      const ta = walk(a.k), tb = walk(0);
      for (const i of st.keys()) if (band[i]) { if (part[i] === 0 && tb[i] - ta[i] > 1.2 && axis([i % W, (i / W) | 0]) < a.r * 1.5) part[i] = a.k; else if (part[i] === a.k && ta[i] - tb[i] > 1.2) part[i] = 0; }
    }
    /* 가슴 위에 드러난 팔의 살은, 겨드랑이 줄보다 안쪽이어도 팔입니다. 팔뚝의 색을 따라 찾습니다. */
    for (const s of ['l', 'r']) {
      const a = arms[s]; if (!a.gap || !a.gap.low) continue; const at = p => { const i = Math.round(p[1]) * W + Math.round(p[0]); return inn[i] ? [col[i * 3], col[i * 3 + 1], col[i * 3 + 2]] : null; }, med = l => [0, 1, 2].map(k => l.map(c => c[k]).sort((p, q) => p - q)[l.length >> 1]), dif = (i, c) => Math.hypot(col[i * 3] - c[0], col[i * 3 + 1] - c[1], col[i * 3 + 2] - c[2]);
      const skin = [0.55, 0.7, 0.85, 1].map(t => at(mix(a.S, a.El, t))).concat([0.2, 0.4].map(t => at(mix(a.El, a.Wr, t)))).filter(Boolean), cloth = []; for (let k = -6; k <= 6; k++) { const c = at([(G.neck[0] + a.gap.low[0]) / 2 + k, a.gap.low[1]]); if (c) cloth.push(c); } if (skin.length < 3 || cloth.length < 5) continue;
      const sk = med(skin), cl = med(cloth); if (Math.hypot(sk[0] - cl[0], sk[1] - cl[1], sk[2] - cl[2]) < 40) continue;
      let q = []; for (let i = 0; i < N; i++) if (inn[i] && part[i] === a.k && dif(i, sk) < dif(i, cl)) q.push(i); const lim = a.gap.w * 1.3, L = Math.hypot(a.gap.n[0], a.gap.n[1]) || 1, inside = j => -(((j % W) - a.gap.A[0]) * a.gap.n[0] + (((j / W) | 0) - a.gap.A[1]) * a.gap.n[1]) / L; /* 민소매는 어깨 살이 목까지 이어지므로, 겨드랑이 줄에서 팔 굵기 안쪽까지만 */
      while (q.length) { const i = q.pop(); for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && !part[j] && !hair[j] && dif(j, sk) < dif(j, cl) * 0.8 && Math.hypot((j % W) - a.gap.A[0], ((j / W) | 0) - a.gap.A[1]) < lim && inside(j) < a.gap.thin * 0.7) { part[j] = a.k; q.push(j); } }
      a.gap.skin = i => dif(i, sk) < dif(i, cl);
    }
    tidyParts();
  }
  /* 정강이 사이는 떨어져 있는데 신발만 맞닿은 그림: 맞닿은 줄부터 아래를 가운데에서 가릅니다. */
  const feet = new Uint8Array(N); {
    const mx = (G.lAn[0] + G.rAn[0]) / 2, lim = Math.round((G.lKn[1] + G.rKn[1]) / 2), half = Math.max(2, Math.abs(G.lAn[0] - G.rAn[0]) / 2); let y = bot, x0 = -1, e = 0, met = false;
    for (; y > lim; y--) { const gap = []; for (let x = Math.ceil(mx - half); x <= mx + half; x++) if (!inn[y * W + x]) gap.push(x); if (!gap.length) met = true; else if (met) { x0 = gap[gap.length >> 1]; e = y; met = false; } }
    if (x0 >= 0) for (y = e + 1; y <= bot; y++) for (let x = 0; x < W; x++) if (inn[y * W + x]) feet[y * W + x] = x < x0 ? 1 : 2;
  }
  const cutAt = (i, j) => { if (feet[i] && feet[j] && feet[i] !== feet[j]) return true; const a = part[i], b = part[j]; if (a === b) return false; if (hair[i] !== hair[j]) return true; const s = a === 1 || b === 1 ? arms.l : arms.r, o = a && b ? null : s; if (!o) return true; const x = ((i % W) + (j % W)) / 2, y = (((i / W) | 0) + ((j / W) | 0)) / 2; if (o.gap) return seg([x, y], o.gap.A, o.gap.T) > 2.5 || (!!o.gap.own && (x - o.gap.A[0]) * (o.gap.T[0] - o.gap.A[0]) + (y - o.gap.A[1]) * (o.gap.T[1] - o.gap.A[1]) < o.gap.w * 0.5); return Math.hypot(x - o.S[0], y - o.S[1]) > o.r * 1.2; };
  /* 엉덩이에서 이어지지 않는 조각이 있으면 다시 만들고, 그래도 남으면 어깨 둘레에서 몸에 붙입니다. */
  const glue = new Uint8Array(N); {
    const from = Math.round(hipC[1]) * W + Math.round(hipC[0]), id = new Int32Array(N), flood = (s, k) => { const q = [s], c = []; id[s] = k; while (q.length) { const i = q.pop(); c.push(i); for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && !id[j] && !cutAt(i, j)) { id[j] = k; q.push(j); } } return c; };
    let s0 = from; if (!inn[s0]) { let m = 1e9; for (let i = 0; i < N; i++) if (inn[i]) { const v = Math.hypot(i % W - hipC[0], ((i / W) | 0) - hipC[1]); if (v < m) { m = v; s0 = i; } } }
    flood(s0, 1); let k = 1; for (let i = 0; i < N; i++) if (inn[i] && !id[i]) { const c = flood(i, ++k); if (c.length < 40) continue; if (!loose) return null;
      const edge = c.filter(e => near4(e).some(j => j >= 0 && j < N && inn[j] && id[j] !== k)); if (!edge.length) continue; const S = ['l', 'r'].map(n => arms[n]).sort((p, q) => Math.min(...edge.map(e => Math.hypot(e % W - p.S[0], ((e / W) | 0) - p.S[1]))) - Math.min(...edge.map(e => Math.hypot(e % W - q.S[0], ((e / W) | 0) - q.S[1]))))[0];
      const arm = c.filter(e => part[e]).length > c.length / 2; for (const e of edge) if (!arm || Math.hypot(e % W - S.S[0], ((e / W) | 0) - S.S[1]) < S.r * 2) { glue[e] = 1; for (const j of near4(e)) if (j >= 0 && j < N && inn[j] && id[j] !== k) glue[j] = 1; } } }
  const link = (i, j) => j >= 0 && j < N && inn[i] && inn[j] && ((glue[i] && glue[j] && !(feet[i] && feet[j] && feet[i] !== feet[j])) || !cutAt(i, j));

  /* 부풀리기: 테두리는 0, 안쪽은 불룩하게 */
  const rim = new Uint8Array(N), nb = new Array(N); let list = [];
  for (let i = 0; i < N; i++) if (inn[i]) { nb[i] = near4(i).map(j => (link(i, j) ? j : -1)); if (nb[i].some(j => j < 0)) rim[i] = 1; list.push(i); }
  const u = new Float32Array(N); for (const i of list) u[i] = rim[i] ? 0 : edt[i] * 2;
  for (let t = 0; t < 420; t++) for (let a = 0; a < list.length; a++) { const i = t & 1 ? list[list.length - 1 - a] : list[a]; if (rim[i]) continue; const n = nb[i], v = (u[n[0]] + u[n[1]] + u[n[2]] + u[n[3]] + 2) / 4; u[i] += (v - u[i]) * 1.88; if (u[i] < 0) u[i] = 0; }
  const thick = new Float32Array(N); for (const i of list) thick[i] = Math.sqrt(u[i]);

  for (const i of list) if (hand[i]) thick[i] *= 1 - 0.45 * hand[i];

  /* 뼈와 영향 */
  /* 허리와 엉덩이 바깥을 짚어 주면, 허리가 휘는 곳과 골반을 따라 움직일 범위로 씁니다. */
  const waist = more.waist ? more.waist.map(v => v / STEP) : mix(hipC, G.neck, 0.45), rims = more.lOut && more.rOut ? [more.lOut, more.rOut].map(p => mix(hipC, p.map(v => v / STEP), 0.72)) : null;
  const B = [['hips', hipC, waist, -1], ['chest', waist, G.neck, 0], ['head', G.neck, [G.neck[0], top], 1]];
  for (const [n, s] of [['left', 'l'], ['right', 'r']]) { const a = B.length, foot = [G[s + 'An'][0], Math.max(G[s + 'An'][1] + 1, bot)]; B.push([n + 'UpperArm', G[s + 'Sh'], G[s + 'El'], 1], [n + 'LowerArm', G[s + 'El'], G[s + 'Wr'], a], [n + 'Hand', G[s + 'Wr'], arms[s].tip, a + 1], [n + 'UpperLeg', G[s + 'Hip'], G[s + 'Kn'], 0], [n + 'LowerLeg', G[s + 'Kn'], G[s + 'An'], a + 3], [n + 'Foot', G[s + 'An'], foot, a + 4]); }
  const M = B.length, wt = new Float32Array(N * M), dist = new Float32Array(N), isArm = B.map(b => /Arm|Hand/.test(b[0]));
  const near8 = i => { const x = i % W, o = []; for (const [dx, dy, c] of [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [1, 1, 1.414]]) { if (x + dx < 0 || x + dx >= W) continue; const j = i + dy * W + dx; if (link(i, j)) o.push([j, c]); } return o; };
  const n8 = new Array(N); for (const i of list) n8[i] = near8(i);
  const snap = p => { let b = -1, m = 1e9; for (const i of list) { const v = (i % W - p[0]) ** 2 + (((i / W) | 0) - p[1]) ** 2; if (v < m) { m = v; b = i; } } return b; };
  B.forEach((b, m) => {
    dist.fill(1e6); let q = []; const rs = [];
    for (let k = 0; k <= 24; k++) { const s = snap(mix(b[1], b[2], k / 24)); if (isArm[m] && part[s] === 0 && k > 6) continue; if (dist[s]) { dist[s] = 0; q.push(s); rs.push(edt[s]); } }
    if (rims && b[0] === 'hips') for (const e of rims) for (let k = 0; k <= 12; k++) { const s = snap(mix(hipC, e, k / 12)); if (dist[s] && !part[s]) { dist[s] = 0; q.push(s); } }
    if (!q.length) { const s = snap(b[1]); dist[s] = 0; q.push(s); rs.push(edt[s]); }
    rs.sort((x, y) => x - y); let R = Math.max(1.5, rs[rs.length >> 1]); if (isArm[m]) R = Math.min(R, arms[b[0][0]].r * 1.15);
    while (q.length) { const nx = []; for (const i of q) for (const [j, c] of n8[i]) if (dist[i] + c < dist[j] - 1e-4) { dist[j] = dist[i] + c; nx.push(j); } q = nx; }
    for (const i of list) wt[i * M + m] = 1 / Math.max(dist[i] / R, 0.25) ** 6;
  });
  /* 겨드랑이 아래 옆구리: 팔을 들면 허리까지 비스듬히 따라 당겨집니다. */
  const flank = (o, x, y) => { const A = o.gap.A, w = o.gap.w, T = o.gap.T, dn = (y - A[1]) / (w * 2.6), sg = Math.sign(o.El[0] - o.S[0]) || 1, inw = (A[0] - x) * sg / (w * 1.1); if (dn > 1 || inw > 1 || y < T[1]) return 0; const v = 1 - Math.max(0, dn), h = 1 - Math.max(0, inw), up = y < A[1] ? Math.max(0, 1 - (A[1] - y) / w) : 1; return v * v * (3 - 2 * v) * h * h * (3 - 2 * h) * up * up * (3 - 2 * up); };
  /* 어깨에서 멀어지면 팔은 팔뼈만, 몸은 몸뼈만 따르게 합니다. */
  for (const i of list) {
    const x = i % W, y = (i / W) | 0;
    for (const [s, b] of [['l', 'left'], ['r', 'right']]) {
      const o = arms[s]; if (o.gap) { const e = part[i] === o.k ? seg([x, y], o.gap.A, o.gap.T) : -seg([x, y], o.gap.A, o.gap.T), z = o.gap.w * BLEND, t = Math.max(0, Math.min(1, (e + z * 0.35) / (1.5 * z))), f = t * t * (3 - 2 * t); let a = 0, b0 = 0; for (let m = 0; m < M; m++) if (isArm[m] && B[m][0].startsWith(b)) a += wt[i * M + m]; else b0 += wt[i * M + m]; for (let m = 0; m < M; m++) wt[i * M + m] *= isArm[m] && B[m][0].startsWith(b) ? f / (a || 1) : (1 - f) / (b0 || 1); continue; } const far = Math.max(0, Math.min(1, (Math.hypot(x - o.S[0], y - o.S[1]) / o.r - 0.9) / 0.6)); if (!far) continue;
      const own = part[i] === o.k, keep = 1 - far * far * (3 - 2 * far);
      for (let m = 0; m < M; m++) { const mine = isArm[m] && B[m][0].startsWith(b); if (own !== mine) wt[i * M + m] *= keep; }
    }
  }
  const norm = () => { for (const i of list) { let s = 0; for (let m = 0; m < M; m++) s += wt[i * M + m]; for (let m = 0; m < M; m++) wt[i * M + m] /= s || 1; } };
  norm(); { const t = new Float32Array(wt.length); for (let k = 0; k < 10; k++) { for (const i of list) for (let m = 0; m < M; m++) { let s = wt[i * M + m] * 2, c = 2; for (const j of nb[i]) if (j >= 0) { s += wt[j * M + m]; c++; } t[i * M + m] = s / c; } wt.set(t); } }
  /* 턱보다 위와 머리카락은 머리만 따르게 합니다. 몸이 조금이라도 섞이면 얼굴 선이 우글거립니다. */
  { let hv = new Float32Array(N); const reachY = (bot - top) * 0.05; for (const i of list) { const t = Math.max(0, Math.min(1, (G.neck[1] - ((i / W) | 0)) / reachY)); hv[i] = Math.max(hair[i], t * t * (3 - 2 * t)); }
    for (let k = 0; k < 3; k++) { const t = hv.slice(); for (const i of list) { if (hair[i] || part[i]) continue; let s = hv[i] * 2, c = 2; for (const j of nb[i]) if (j >= 0) { s += hv[j]; c++; } t[i] = Math.max(hv[i], s / c); } hv = t; }
    for (const i of list) { const v = part[i] ? 0 : hv[i]; if (!v) continue; for (let m = 0; m < M; m++) wt[i * M + m] *= 1 - v; wt[i * M + 2] += v; } }

  /* 옆 그림이 팔 없이 그려졌는지: 앞 그림의 팔꿈치 아래에만 있는 색이 옆 그림의 손 높이에 보이지 않으면 팔이 없는 그림입니다.
     팔에만 있는 색이 없어 알 수 없으면(온몸이 한 색) 팔이 있다고 봅니다. */
  function armless(D, sw, sh) {
    const rgb = (d, o) => [d[o], d[o + 1], d[o + 2]], far = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
    const top0 = Math.min(...['l', 'r'].map(s => arms[s].S[1] + len(arms[s].S, arms[s].El) * 0.6)); let end = Math.max(...['l', 'r'].map(s => { const a = arms[s]; return a.S[1] + len(a.S, a.El) + len(a.El, a.Wr) + len(a.Wr, a.tip); }));
    const bins = pick => { const m = new Map(); let n = 0; for (const i of list) { if (!pick(i)) continue; const o4 = (Math.min(h - 1, ((i / W) | 0) * STEP) * w + Math.min(w - 1, (i % W) * STEP)) * 4; if (F[o4 + 3] < 200) continue; const c = rgb(F, o4), k = c.map(v => v >> 4).join(), b = m.get(k) || [0, 0, 0, 0]; for (let q = 0; q < 3; q++) b[q] += c[q]; b[3]++; m.set(k, b); n++; } return [...m.values()].map(b => ({ c: [b[0] / b[3], b[1] / b[3], b[2] / b[3]], n: b[3], v: b[3] / (n || 1) })); };
    const low = i => { const a = part[i] === 1 ? arms.l : arms.r, p = [i % W, (i / W) | 0]; return part[i] && !rim[i] && Math.min(seg(p, a.El, a.Wr), seg(p, a.Wr, a.tip)) < seg(p, a.S, mix(a.S, a.El, 0.8)); };
    const body = bins(i => !part[i] && ((i / W) | 0) > top0 && ((i / W) | 0) < end + 2).filter(b => b.v > 0.008), hand = bins(low).filter(b => b.v > 0.01 && !body.some(o => far(o.c, b.c) < 30));
    /* 다리 살이 보이기 시작하는 줄부터는 손과 헷갈리므로 보지 않습니다. */
    for (let y = Math.round(top0); y < end; y++) { let n = 0, k = 0; for (let x = 0; x < W; x++) { const i = y * W + x; if (!inn[i] || part[i]) continue; const o = (Math.min(h - 1, y * STEP) * w + Math.min(w - 1, x * STEP)) * 4; if (F[o + 3] < 200) continue; n++; if (hand.some(b => far(b.c, rgb(F, o)) < 20)) k++; } if (y > hipC[1] && n && k > n * 0.2) { end = y - 2; break; } }
    const want = hand.reduce((n, b) => n + b.n, 0) / 2; let got = 0; if (want < 6) return false;
    const from = Math.max(...['l', 'r'].map(s => arms[s].S[1] + len(arms[s].S, arms[s].El) * 1.3)); for (let y = Math.round(from); y < end; y++) for (let x = 0; x < sw; x += STEP) { const o = (Math.min(sh - 1, y * STEP) * sw + x) * 4; if (D[o + 3] > 200 && hand.some(b => far(b.c, rgb(D, o)) < 20)) got++; }
    return got < want * 0.4;
  }
  function add(c, d, o) { c[0] += d[o]; c[1] += d[o + 1]; c[2] += d[o + 2]; }
  /* 두 그림의 줄을 짝짓습니다. 줄마다 옮길 칸 수를 돌려줍니다(이웃한 줄끼리는 비슷하게). */
  function match(fa, fb) {
    const R = 10, Q = R * 4 + 1, fbs = new Map(), get = y => { const k = Math.round(y * 2) / 2; if (!fbs.has(k)) { const a = fb(Math.floor(k)), b = fb(Math.ceil(k)); fbs.set(k, a && b ? a.map((v, i) => (v + b[i]) / 2) : null); } return fbs.get(k); }, cost = [], from = []; let prev = new Float32Array(Q);
    for (let y = top; y <= bot; y++) { const a = fa(y), now = new Float32Array(Q), fr = new Int8Array(Q); for (let q = 0; q < Q; q++) { const sh = (q - R * 2) / 2, b = get(y + sh); let best = 1e9, bi = 0; for (const [z, c] of [[0, 0], [-1, 5], [1, 5]]) { const v = q + z < 0 || q + z >= Q ? 1e9 : prev[q + z] + c; if (v < best) { best = v; bi = z; } } fr[q] = bi; now[q] = best + (a && b ? Math.min(70, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) : 30) + Math.abs(sh) * 0.6; } from.push(fr); prev = now; }
    const out = new Float32Array(H); let q = 0; for (let k = 1; k < Q; k++) if (prev[k] < prev[q]) q = k; for (let y = bot; y >= top; y--) { out[y] = (q - R * 2) / 2; q += from[y - top][q]; }
    { const ny = Math.round(G.neck[1]); for (let y = 0; y < H; y++) out[y] *= Math.max(0, Math.min(1, (y - ny) / 8)); }
    for (let t = 0; t < 3; t++) { const o = out.slice(); for (let y = top + 1; y < bot; y++) out[y] = (o[y - 1] + o[y] * 2 + o[y + 1]) / 4; } return out;
  }
  /* 팔 없는 옆 그림에 소매가 그려져 있으면, 몸통에 없는 소매 색을 찾아 둘레의 옷 색으로 메웁니다. */
  function sleeve(sw, lo, hi) {
    const rgb = (d, o) => [d[o], d[o + 1], d[o + 2]], far = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])), at = i => rgb(F, (Math.min(h - 1, ((i / W) | 0) * STEP) * w + Math.min(w - 1, (i % W) * STEP)) * 4);
    const y0 = Math.min(...['l', 'r'].map(s => (arms[s].gap ? arms[s].gap.T[1] : arms[s].S[1]))) - 2, y1 = Math.max(...['l', 'r'].map(s => arms[s].S[1] + len(arms[s].S, arms[s].El) * 1.5)), wide = Math.abs(G.lSh[0] - G.rSh[0]) / 2, up = [], body = [];
    for (const i of list) { const x = i % W, y = (i / W) | 0; if (rim[i]) continue; if (part[i]) { const a = part[i] === 1 ? arms.l : arms.r; if (seg([x, y], a.S, mix(a.S, a.El, 0.7)) < seg([x, y], a.El, a.Wr)) up.push(at(i)); } else if (y > y0 + 2 && y < y1 && Math.abs(x - G.neck[0]) > wide * 0.55) body.push(at(i)); }
    if (up.length < 20 || body.length < 20) return null; const near = (c, set, r) => { let k = 0; for (const b of set) if (far(b, c) < r) k++; return k / set.length; };
    return (d, W2, H2, core) => {
      const memo = new Map(), isS = o => { const c = rgb(d, o), k = ((c[0] >> 3) << 10) | ((c[1] >> 3) << 5) | (c[2] >> 3); if (!memo.has(k)) memo.set(k, near(c, up, 26) > 0.03 + near(c, body, 26) * 3); return memo.get(k); };
      const a = Math.max(0, Math.round(y0 * STEP)), b = Math.min(H2, Math.round(y1 * STEP)), m = new Uint8Array(W2 * H2); let n = 0;
      for (let y = a; y < b; y++) { const gy = Math.min(H - 1, Math.round(y / STEP)), front = sideLeft ? lo[gy] + (hi[gy] - lo[gy]) * 0.3 : hi[gy] - (hi[gy] - lo[gy]) * 0.3; for (let x = 0; x < W2; x++) { const i = y * W2 + x; if (core[i] && (sideLeft ? x > front : x < front) && isS(i * 4)) { m[i] = 1; n++; } } }
      if (n < 200) return;
      /* 경계의 섞인 색까지 조금 넓혀 지우고, 남은 옷 색을 사방에서 이어 채웁니다. */
      for (let t = 0; t < 7; t++) { const on = []; for (let y = a; y < b; y++) for (let x = 1; x < W2 - 1; x++) { const i = y * W2 + x; if (!m[i] && core[i] && (m[i - 1] || m[i + 1] || m[i - W2] || m[i + W2])) on.push(i); } for (const i of on) m[i] = 1; }
      const q = [], v = new Float32Array(W2 * H2 * 3), ok = new Uint8Array(W2 * H2); for (let i = 0; i < m.length; i++) if (core[i] && !m[i]) ok[i] = 1;
      for (let i = W2; i < m.length - W2; i++) if (ok[i] && near4p(i, W2).some(j => m[j])) q.push(i);
      for (let k = 0; k < q.length; k++) for (const j of near4p(q[k], W2)) if (m[j] && !ok[j]) { ok[j] = 1; let c = 0; const s = [0, 0, 0]; for (let z = 1; z <= 3; z++) for (const g of [j - z, j + z, j - z * W2, j + z * W2, j - z * W2 - z, j - z * W2 + z, j + z * W2 - z, j + z * W2 + z]) if (g >= 0 && g < m.length && ok[g] && g !== j && (!m[g] || v[g * 3 + 1] || d[g * 4 + 3])) { s[0] += d[g * 4]; s[1] += d[g * 4 + 1]; s[2] += d[g * 4 + 2]; c++; } if (c) for (let e = 0; e < 3; e++) d[j * 4 + e] = s[e] / c; q.push(j); }
    };
  }
  /* 옆모습으로 두께 맞추기. 줄마다 앞 끝과 뒤 끝을 잽니다. */
  const mid = new Float32Array(H), half = new Float32Array(H), big = new Float32Array(H), arm = new Float32Array(N); const lo = new Float32Array(H), hi = new Float32Array(H); let axis = 0, sideTex = null, bare = false, slide = null;
  for (const i of list) { let s = 0; for (let m = 0; m < M; m++) if (isArm[m]) s += wt[i * M + m]; arm[i] = s; const y = (i / W) | 0; if (s < 0.3 && thick[i] > big[y]) big[y] = thick[i]; }
  if (side) {
    const D = data(side).data, sw = side.width; lo.fill(-1);
    for (let y = 0; y < H; y++) { const Y = Math.min(side.height - 1, y * STEP); let a = -1, b = -1, s = -1; for (let x = 0; x <= sw; x++) { const v = x < sw && D[(Y * sw + x) * 4 + 3] > 127; if (v && s < 0) s = x; if (!v && s >= 0) { if (x - 1 - s > b - a || a < 0) { a = s; b = x - 1; } s = -1; } } lo[y] = a; hi[y] = b; }
    /* 등이나 가슴으로 늘어진 긴 머리까지 몸 두께로 재면 몸이 원반처럼 뻗칩니다. 어깨 아래에서는 앞뒤 끝의 머리카락 색을 빼고 잽니다. */
    /* 옷이 머리카락과 비슷한 색이면 가려낼 수 없으므로 그대로 둡니다. */
    if (hue0 && (() => { let k = 0, c = 0; for (let y = Math.round(G.neck[1] + 2); y < bot - 3; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!inn[i] || hair[i] || edt[i] < 2) continue; const o = (Math.min(h - 1, y * STEP) * w + Math.min(w - 1, x * STEP)) * 4; c++; if (Math.hypot(F[o] - hue0.c[0], F[o + 1] - hue0.c[1], F[o + 2] - hue0.c[2]) < 60) k++; } return k < c * 0.12; })()) { const far = (x, y) => { const o = (Math.min(side.height - 1, y * STEP) * sw + x) * 4, t = [D[o], D[o + 1], D[o + 2]], d = c => Math.hypot(t[0] - c[0], t[1] - c[1], t[2] - c[2]); return d(hue0.c) < 60 && d(hue0.c) < d(hue0.sk); }, ne = Math.round(G.neck[1] + (hipC[1] - G.neck[1]) * 0.06), en = Math.round(hipC[1] + (bot - hipC[1]) * 0.2);
      for (let y = ne; y < Math.min(H, en); y++) { if (lo[y] < 0) continue; const w0 = hi[y] - lo[y]; let a = lo[y], b = hi[y]; for (const d of [1, -1]) { let x = d > 0 ? a : b, miss = 0, cut = x; for (let k = 0; k < w0 * 0.6; k++, x += d) { if (far(x, y)) { cut = x + d; miss = 0; } else if (++miss > 5) break; } if (Math.abs(cut - (d > 0 ? a : b)) > 4) { if (d > 0) a = cut; else b = cut; } } if (b - a > w0 * 0.3) { lo[y] = a; hi[y] = b; } } }
    /* 그림 맨 아랫줄은 밑창이 반만 걸려 짧게 재어지므로 바로 윗줄 것을 씁니다. */
    { let e = H - 1; while (e > 8 && lo[e] < 0) e--; for (let y = e - 2; y <= e; y++) if (hi[y] - lo[y] < (hi[y - 1] - lo[y - 1]) * 0.85) { lo[y] = lo[y - 1]; hi[y] = hi[y - 1]; } }
    const ys = []; for (let y = Math.round(G.neck[1]); y < hipC[1]; y++) if (lo[y] >= 0) ys.push((lo[y] + hi[y]) / 2); ys.sort((a, b) => a - b); axis = ys[ys.length >> 1] || sw / 2;
    const dir = sideLeft ? -1 : 1, m0 = new Float32Array(H), h0 = new Float32Array(H); let last = [0, 0];
    for (let y = 0; y < H; y++) { if (lo[y] >= 0) last = [(dir * ((lo[y] + hi[y]) / 2 - axis)) / STEP, (hi[y] - lo[y]) / 2 / STEP]; m0[y] = last[0]; h0[y] = last[1]; }
    for (let y = 0; y < H; y++) { let s = 0, t = 0, g = 0, c = 0; for (let k = -3; k <= 3; k++) { const z = Math.max(0, Math.min(H - 1, y + k)); s += m0[z]; t += h0[z]; g += big[z]; c++; } mid[y] = s / c; half[y] = big[y] ? Math.max(0.45, Math.min(2.4, t / Math.max(g, c))) : 1; }
    bare = armless(D, sw, side.height);
    /* 앞 그림과 옆 그림에서 허리띠, 바지 끝, 양말, 신발의 높이가 조금씩 다릅니다. 줄마다 색을 견줘 같은 높이끼리 짝을 맞춥니다. */
    slide = match(y => { const c = [0, 0, 0]; let k = 0; for (let x = 0; x < W; x++) { const i = y * W + x; if (!inn[i] || part[i] || edt[i] < 2 || edt[i] > 9) continue; add(c, F, (Math.min(h - 1, y * STEP) * w + Math.min(w - 1, x * STEP)) * 4); k++; } return k ? c.map(v => v / k) : null; },
      y => { if (y < 0 || y >= H || lo[y] < 0) return null; const c = [0, 0, 0]; let k = 0; for (let x = lo[y] + 6; x < hi[y] - 5; x += 4) { add(c, D, (Math.min(side.height - 1, y * STEP) * sw + Math.round(x)) * 4); k++; } return k ? c.map(v => v / k) : null; });
    sideTex = bleed(side, bare ? sleeve(sw, lo, hi) : null);
  } else half.fill(0.92);
  /* 신발: 발바닥은 평평하게, 앞뒤 길이는 옆 그림대로 */
  if (side) for (const s of ['l', 'r']) {
    const an = Math.round(G[s + 'An'][1]), k = s === 'l' ? 'left' : 'right', f = B.findIndex(b => b[0] === k + 'Foot'), y0 = Math.round(an + (bot - an) * 0.15);
    const raw = [], ra = [], rb = []; for (let y = y0; y <= bot; y++) { let a = W, b = -1; for (let x = 0; x < W; x++) if (inn[y * W + x] && wt[(y * W + x) * M + f] > 0.5) { if (x < a) a = x; if (x > b) b = x; } const z = Math.max(0, Math.min(H - 1, y + Math.round(slide[y]))); ra.push(a); rb.push(b); raw.push(lo[z] >= 0 ? (hi[z] - lo[z]) / 2 / STEP : 0); }
    /* 줄마다 들쭉날쭉한 길이를 그대로 쓰면 신발 끝이 삐죽해집니다. 가운데값을 고른 뒤 부드럽게 잇습니다. */
    const n = raw.length, at = (v, i) => v[Math.max(0, Math.min(n - 1, i))]; if (n < 6 || raw.filter(v => v > 0).length < n * 0.6) continue;
    for (let i = 0; i < n; i++) if (!raw[i]) raw[i] = i ? raw[i - 1] : raw.find(v => v > 0); raw[n - 1] = raw[n - 2] = raw[n - 3];
    const md = raw.map((_, i) => [-2, -1, 0, 1, 2].map(k => at(raw, i + k)).sort((x, y) => x - y)[2]), dep = md.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].reduce((q, k) => q + at(md, i + k), 0) / 7);
    const own = []; for (let y = y0; y <= bot; y++) { const q = y - y0, a = ra[q], b = rb[q]; if (b - a < 2) continue; const c = (a + b) / 2, r = (b - a) / 2, g = Math.min(1, q / Math.max(4, n * 0.35)), blend = g * g * (3 - 2 * g);
      for (let x = a; x <= b; x++) { const i = y * W + x; if (!inn[i]) continue; const u = Math.min(1, Math.abs(x - c) / r), t = dep[q] * Math.pow(Math.max(0, 1 - Math.pow(u, 2.5)), 1 / 2.2) / half[y]; thick[i] = thick[i] * (1 - blend) + t * blend; own.push(i); } }
    const rimOf = new Set(own.filter(i => near4(i).some(j => j < 0 || j >= N || !inn[j]))); for (const i of rimOf) thick[i] = 0;
    for (let t = 0; t < 2; t++) { const o = thick.slice(); for (const i of own) if (!rimOf.has(i)) { let v = o[i] * 2, c = 2; for (const j of nb[i]) if (j >= 0) { v += o[j]; c++; } thick[i] = v / c; } }
  }
  const armZ = mid[Math.max(0, Math.min(H - 1, Math.round(G.lSh[1])))];

  /* 테두리 점을 실제 윤곽 위로 옮겨 계단을 없앱니다. 떼어 낸 자리는 틈이 안 보이게 반 칸 맞닿게 합니다. */
  const X = new Float32Array(N), Yy = new Float32Array(N);
  for (const i of list) {
    let x = i % W, y = (i / W) | 0;
    if (rim[i] && hand[i] < 1) {
      const n = near4(i); let gx = 0, gy = 0, c = 0; for (const [k, dx, dy] of [[0, -1, 0], [1, 1, 0], [2, 0, -1], [3, 0, 1]]) { const j = n[k]; if (j >= 0 && j < N && inn[j] && nb[i][k] < 0) { gx += dx; gy += dy; c++; } }
      if (c) { x += (gx / c) * 0.55; y += (gy / c) * 0.55; }
      else { const ax = (cover[i + 1] || 0) - (cover[i - 1] || 0), ay = (cover[i + W] || 0) - (cover[i - W] || 0), g = Math.hypot(ax, ay); if (g > 0.05) { const t = Math.min(1, ((cover[i] - 0.5) / g) * 2); x -= (ax / g) * t; y -= (ay / g) * t; } }
    }
    X[i] = x; Yy[i] = y;
  }
  /* 계단을 한 번 더 고르게: 테두리 점끼리 평균 */
  for (let k = 0; k < 2; k++) { const ox = X.slice(), oy = Yy.slice(); for (const i of list) if (rim[i] && hand[i] < 1) { let sx = 0, sy = 0, c = 0; for (const [j] of n8[i]) if (rim[j]) { sx += ox[j]; sy += oy[j]; c++; } if (c >= 2) { X[i] = ox[i] * 0.5 + (sx / c) * 0.5; Yy[i] = oy[i] * 0.5 + (sy / c) * 0.5; } } }

  /* 무늬는 테두리보다 조금 안쪽에서 가져옵니다. 테두리의 밝거나 흐린 줄이 옆면에 길게 늘어나는 것을 막습니다. */
  const Ux = X.slice(), Uy = Yy.slice(); {
    let ring = list.filter(i => rim[i]); const lay = new Uint8Array(N); for (const i of ring) lay[i] = 1;
    for (const [m, pull] of [[1, 0.9], [2, 0.6], [3, 0.3]]) {
      const nx = []; for (const i of ring) for (const [j] of n8[i]) if (!lay[j]) { lay[j] = m + 1; nx.push(j); }
      for (const i of ring) { let dx = 0, dy = 0, c = 0; for (const [j] of n8[i]) if (lay[j] > m) { dx += (j % W) - (i % W); dy += ((j / W) | 0) - ((i / W) | 0); c++; } const l = Math.hypot(dx, dy); if (c && l > 0.3 && hand[i] < 1) { Ux[i] += (dx / l) * pull; Uy[i] += (dy / l) * pull; } }
      ring = nx;
    }
  }

  /* 점과 면. 앞쪽과 뒤쪽을 따로 만들고 테두리에서 만납니다. 단위: 키 1.6 */
  const S = 1.6 / (bot - top), cx = hipC[0], at = new Int32Array(N).fill(-1); list.forEach((i, k) => { at[i] = k; });
  /* 몸통의 옆선을 곧게 두고 앞과 뒤의 두께를 따로 줍니다. 가슴, 배, 엉덩이가 옆 그림대로 나오고 등은 납작하게 남습니다. */
  const line = mid.slice(); if (side) { const R = Math.round((bot - top) * 0.09), kn = (G.lKn[1] + G.rKn[1]) / 2, ne = G.neck[1]; for (let y = 0; y < H; y++) { let q = 0, c = 0; for (let k = -R; k <= R; k++) { const z = Math.max(Math.round(ne), Math.min(H - 1, y + k)); q += mid[z]; c++; } const f = Math.max(0, Math.min(1, (y - ne) / 6)) * Math.max(0, Math.min(1, (kn - y) / 12)); line[y] = mid[y] * (1 - f) + (q / c) * f; } }
  const n = list.length, make = sg => {
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), uvs = new Float32Array(n * 2);
    list.forEach((i, k) => {
      const y = (i / W) | 0, a = Math.min(1, arm[i] * 1.6), deep = Math.max(1, half[y] * big[y]), lean = Math.max(-0.45, Math.min(0.45, (mid[y] - line[y]) / deep)) * (1 - a), z = sg * thick[i] * (1 + (half[y] - 1) * (1 - a)) * (1 + sg * lean) + line[y] * (1 - a) + armZ * a;
      pos[k * 3] = (X[i] - cx) * S; pos[k * 3 + 1] = (bot - Yy[i]) * S; pos[k * 3 + 2] = z * S;
      uv[k * 2] = (Ux[i] * STEP) / w; uv[k * 2 + 1] = 1 - (Uy[i] * STEP) / h;
      if (side) { uvs[k * 2] = (axis + (sideLeft ? -1 : 1) * z * STEP) / side.width; uvs[k * 2 + 1] = 1 - ((Yy[i] + slide[y]) * STEP) / side.height; }
    });
    return { pos, uv, uvs };
  };
  const fr = make(1), bk = make(-1);
  /* 옆얼굴: 줄마다 옆 그림의 앞 끝과 뒤 끝에 꼭 맞춥니다. 이마, 뺨처럼 완만한 차이는 얼굴 전체에, 코와 입술처럼 좁은 것은 가운데에만 줍니다. */
  if (side) {
    const y0 = top, y1 = Math.min(H - 2, Math.round(G.neck[1] + 1)), R = Math.max(3, Math.round((y1 - y0) * 0.11)), rows = []; for (let y = 0; y < H; y++) rows.push([]); list.forEach((i, k) => { const y = (i / W) | 0; if (y >= y0 && y <= y1 && !part[i]) rows[y].push(k); });
    const dir = sideLeft ? -1 : 1, edge = (y, f) => { let s = 0, c = 0; for (const [e, g] of [[-1, 1], [0, 2], [1, 1]]) { const z = Math.max(0, Math.min(H - 1, y + e)); if (lo[z] < 0) continue; s += g * (f ? Math.max(dir * (lo[z] - axis), dir * (hi[z] - axis)) : Math.min(dir * (lo[z] - axis), dir * (hi[z] - axis))) / STEP; c += g; } return c ? s / c : null; };
    for (const [m, f] of [[fr, 1], [bk, 0]]) {
      const dif = new Float32Array(H), peak = new Float32Array(H); for (let y = y0; y <= y1; y++) { let e = 0, t = 0; for (const k of rows[y]) { const z = m.pos[k * 3 + 2] / S; if (!t || (f ? z > e : z < e)) { e = z; t = 1; } } const q = edge(y, f); dif[y] = t && q !== null ? Math.max(-9, Math.min(9, q - e)) : 0; for (const k of rows[y]) peak[y] = Math.max(peak[y], thick[list[k]]); }
      const slow = dif.map((_, y) => { let s = 0, c = 0; for (let e = -R; e <= R; e++) { const z = Math.max(y0, Math.min(y1, y + e)), g = R + 1 - Math.abs(e); s += dif[z] * g; c += g; } return s / c; });
      const fx = (() => { let a = W, b = 0; const y = Math.round(y0 + (y1 - y0) * 0.55); for (const k of rows[y]) { a = Math.min(a, list[k] % W); b = Math.max(b, list[k] % W); } return [(a + b) / 2, Math.max(3, (b - a) / 2)]; })();
      for (let y = y0; y <= y1; y++) for (const k of rows[y]) { const i = list[k], u = ((i % W) - fx[0]) / (fx[1] * 0.2), t = Math.min(1, thick[i] / Math.max(1, peak[y])), end = Math.min(1, (y1 - y) / 4), z = (slow[y] * t + (dif[y] - slow[y]) * (f ? Math.exp(-u * u / 2) * Math.min(1, t * 1.5) : t)) * end; m.pos[k * 3 + 2] += z * S; m.uvs[k * 2] += (dir * z * STEP) / side.width; }
    }
  }
  /* 가슴: 옆 그림의 앞 선이 어깨 아래에서 나왔다가 허리에서 들어가면, 그 나온 만큼을 한 덩어리가 아니라 양쪽으로 나누어 둥글게 둡니다. 옆에서 본 윤곽은 그대로입니다. */
  /* 성별을 여자로 고르면 옆 그림에서 못 찾아도 가슴 자리를 어림잡고(plainBust), 남자로 고르면 찾지 않습니다. */
  /* 범위를 정해 주면 그 안에서만 찾습니다. */
  const zone = area && { u: Math.round((area[0][1] + area[1][1] - area[0][3] - area[1][3]) / 2), q: Math.round((area[0][1] + area[1][1] + area[0][3] + area[1][3]) / 2), mx: (area[0][0] + area[1][0]) / 2, c: Math.max(1, Math.abs(area[0][0] - area[1][0]) / 2), rx: (area[0][2] + area[1][2]) / 2, ry: (area[0][3] + area[1][3]) / 2 }, zoneOut = zone && { x: (zone.mx - cx) * S, c: zone.c * S, rx: zone.rx * S, ry: zone.ry * S, y: (bot - (zone.u + zone.q) / 2) * S };
  const bust = !side || sex === 'm' ? null : figure() || (sex === 'f' || zone ? plainBust() : null);
  function plainBust() {
    const sh = (G.lSh[1] + G.rSh[1]) / 2, T = hipC[1] - sh, dir = sideLeft ? -1 : 1, u = zone ? zone.u : Math.round(sh + T * 0.06), q = zone ? zone.q : Math.round(sh + T * 0.58), p = zone ? Math.round((u + q) / 2) : Math.round(sh + T * 0.36), z = Math.max(0, Math.min(H - 1, Math.round(p + slide[p]))); if (T < 12 || lo[z] < 0) return null;
    let a = W, c = 0; for (let x = 0; x < W; x++) { const i = p * W + x; if (inn[i] && !part[i] && !hair[i]) { a = Math.min(a, x); c = Math.max(c, x); } } if (c - a < 6) return null;
    const hw = (c - a) / 2, mx = zone ? zone.mx : (a + c) / 2, off = zone ? zone.c : hw * 0.46, wd = zone ? zone.rx * 0.75 : hw * 0.42, own = new Float32Array(n), lobe = new Float32Array(n * 2); list.forEach((i, k) => { if (part[i] || hair[i]) return; const x = (i % W) - mx, y = ((i / W) | 0) - p; for (const s of [1, -1]) lobe[k * 2 + (s > 0 ? 0 : 1)] = Math.exp(-(((x - s * off) / wd) ** 2) - (y / ((y < 0 ? p - u : q - p) * 0.62)) ** 2) * (1 - Math.min(1, arm[i] * 1.6)); });
    return { flat: true, zone: zoneOut, own, lobe, trim: new Float32Array(n), span: [(bot - u) * S, (bot - q) * S], y: (bot - p) * S, z: (Math.max(dir * (lo[z] - axis), dir * (hi[z] - axis)) / STEP) * S, out: T * 0.12 * S, fold: (bot - q) * S };
  }
  function figure() {
    const sh = (G.lSh[1] + G.rSh[1]) / 2, T = hipC[1] - sh, dir = sideLeft ? -1 : 1, F0 = new Float32Array(H), y0 = Math.round(sh), y1 = Math.round(sh + T * 0.9); if (T < 12) return null;
    for (let y = y0 - 4; y <= y1 + 4; y++) { let s = 0, c = 0; for (let e = -2; e <= 2; e++) { const z = Math.max(0, Math.min(H - 1, Math.round(y + e + slide[y]))); if (lo[z] < 0) continue; s += Math.max(dir * (lo[z] - axis), dir * (hi[z] - axis)) / STEP; c++; } F0[y] = c ? s / c : 0; }
    let p = -1; for (let y = Math.round(sh + T * 0.12); y <= sh + T * 0.62; y++) if (p < 0 || F0[y] > F0[p]) p = y; let q = p; for (let y = p + 1; y <= y1; y++) if (F0[y] < F0[q]) q = y;
    if (zone) { p = zone.u; for (let y = zone.u; y <= zone.q; y++) if (F0[y] > F0[p]) p = y; p = Math.max(zone.u + 3, Math.min(zone.q - 3, p)); q = Math.min(H - 3, zone.q); }
    let u = zone ? Math.max(0, zone.u) : y0; if (!zone) { let far = 0; for (let y = y0; y < p; y++) { const t = (y - y0) / (p - y0 || 1), v = F0[y0] + (F0[p] - F0[y0]) * t - F0[y]; if (v > far) { far = v; u = y; } } }
    /* 가슴 아래로 배까지 계속 비스듬히 들어가는 옆모습이면, 선이 꺾이는 곳을 가슴 아래로 봅니다. */
    const slope = !zone && q === y1; if (slope) { let far = 0; for (let y = p + 1; y < y1; y++) { const v = F0[p] + (F0[y1] - F0[p]) * ((y - p) / (y1 - p)) - F0[y]; if (v > far) { far = v; q = y; } } }
    const depth = Math.max(1, (hi[p] - lo[p]) / STEP), out = F0[p] - (F0[u] + (F0[q] - F0[u]) * ((p - u) / (q - u || 1))); if (zone) { if (out < depth * 0.05) return null; } else if (q - p < T * 0.12 || q === y1 || q - sh > T * 0.75 || out < depth * (slope ? 0.25 : 0.09) || F0[p] - F0[q] < depth * 0.1) return null;
    const own = new Float32Array(n), lobe = new Float32Array(n * 2), trim = new Float32Array(n), b = new Float32Array(H); for (let y = u; y <= q; y++) { const base = F0[u] + (F0[q] - F0[u]) * ((y - u) / (q - u)), e = Math.min(1, (y - u) / 3, (q - y) / 3); b[y] = Math.max(0, F0[y] - base) * e; }
    /* 옆 그림의 가슴 밑선은 한두 줄 만에 꺾이는데, 위에서 고르게 한 옆선은 그것을 비스듬히 뭉갭니다. 가장 확 꺾이는 줄을 찾아, 그 둘레만 그림의 선 그대로 되돌립니다. */
    /* 색으로 맞춘 줄 밀림은 밑선 둘레에서 가슴 아래쪽을 늘여 버리므로, 가슴 끝의 밀림을 그대로 쓰다가 배에서 천천히 돌아갑니다. */
    const line = y => (lo[y] < 0 ? null : Math.max(dir * (lo[y] - axis), dir * (hi[y] - axis)) / STEP), edge = y => { const back = Math.max(0, Math.min(1, (y - q) / (T * 0.16))), z = Math.max(0, Math.min(H - 2, y + slide[p] + (slide[y] - slide[p]) * back)), a = line(Math.floor(z)), b = line(Math.floor(z) + 1); return a === null || b === null ? F0[y] : a + (b - a) * (z - Math.floor(z)); }; let fold = q, most = 0; for (let y = p + 2; y <= q + 2; y++) { const v = edge(y - 2) - edge(y + 1); if (v > most) { most = v; fold = y; } }
    const crisp = new Float32Array(H); if (most > depth * 0.08) for (let y = p; y <= Math.min(y1, q + T * 0.16); y++) crisp[y] = Math.max(-out * 0.5, Math.min(out * 0.5, edge(y) - F0[y])) * Math.min(1, (y - p) / 2, (q + T * 0.16 - y) / 3); else fold = q;
    const wide = new Float32Array(H), cen = new Float32Array(H); for (let y = u; y <= q; y++) { let a = W, c = 0; for (let x = 0; x < W; x++) { const i = y * W + x; if (inn[i] && !part[i] && !hair[i]) { a = Math.min(a, x); c = Math.max(c, x); } } wide[y] = (c - a) / 2; cen[y] = (a + c) / 2; } const hw = wide[p], mx = zone ? zone.mx : cen[p], c = zone ? zone.c : hw * 0.46, soft = zone ? zone.rx * 1.1 : hw * 0.62;
    const peak = new Float32Array(H); list.forEach(i => { const y = (i / W) | 0; if (!part[i] && !hair[i]) peak[y] = Math.max(peak[y], thick[i]); });
    list.forEach((i, k) => {
      const y = (i / W) | 0; if ((!b[y] && !crisp[y]) || hair[i]) return; const x = (i % W) - mx, a = Math.min(1, arm[i] * 1.6), r = Math.abs(x), t = Math.min(1, thick[i] / Math.max(1, peak[y])), z = r < c ? 0.7 + 0.3 * (0.5 - 0.5 * Math.cos((Math.PI * r) / c)) : 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, (r - c) / soft)), m = Math.min(z, t * 2.2) * (1 - a);
      const dz = b[y] * (m - t * (1 - a)); fr.pos[k * 3 + 2] += (dz + crisp[y] * m) * S; fr.uvs[k * 2] += (dir * dz * STEP) / side.width; own[k] = b[y] * m * S; trim[k] = crisp[y] * m * S; const f = (b[y] / out) * m, s = Math.max(0, Math.min(1, 0.5 + x / (c * 0.9))); lobe[k * 2] = f * s; lobe[k * 2 + 1] = f * (1 - s);
    });
    return { zone: zoneOut, own, lobe, trim, span: [(bot - u) * S, (bot - q) * S], y: (bot - p) * S, z: F0[p] * S, out: out * S, fold: (bot - fold) * S };
  }
  const bpos = new Float32Array(n * 2);
  if (back) {
    /* 뒷모습은 좌우가 뒤집혀 있습니다. 머리 가운데를 앞모습과 맞추고, 뒤 그림의 관절을 알면 팔다리를 뼈마다 그 자리로 옮깁니다. */
    const D = data(back).data, bw = back.width, midOf = (d, ww, hh) => { let s = 0, c = 0; const y1 = PAD + TALL * 0.02, y2 = Math.min(hh, G.neck[1] * STEP); for (let y = y1 | 0; y < y2; y += 4) for (let x = 0; x < ww; x += 2) if (d[(y * ww + x) * 4 + 3] > 127) { s += x; c++; } return c ? s / c : ww / 2; };
    const fm = midOf(F, w, h), bm = midOf(D, bw, back.height), same = twin(F, w, h, fm, D, bw, back.height, bm), move = backJoints && !same ? limbs(J, backJoints, p => [bm - (p[0] - fm), p[1]]) : null;
    /* 뒤 그림의 팔꿈치나 무릎을 조금 다르게 읽으면 소매 끝과 무늬가 앞뒤로 어긋납니다. 옮긴 자리와 그대로 뒤집은 자리 가운데 앞 그림과 색이 더 맞는 쪽을 팔다리마다 고릅니다. */
    if (move) for (const [n, s] of [['left', 'l'], ['right', 'r']]) for (const [ks, chain] of [[['UpperArm', 'LowerArm', 'Hand'], ['Sh', 'El', 'Wr']], [['UpperLeg', 'LowerLeg', 'Foot'], ['Hip', 'Kn', 'An']]]) {
      if (!move[n + ks[0]]) continue; let moved = 0, plain = 0, c = 0; const px = (d, W0, H0, p) => { const x = Math.round(p[0]), y = Math.round(p[1]); if (x < 0 || y < 0 || x >= W0 || y >= H0) return null; const o = (y * W0 + x) * 4; return d[o + 3] < 200 ? null : [d[o], d[o + 1], d[o + 2]]; }, far = (a, b) => (b ? Math.min(150, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) : 150);
      for (const k of [0, 1]) for (let t = 0.15; t < 1; t += 0.05) for (const o of [-0.03, 0, 0.03]) { const p = mix(J[s + chain[k]], J[s + chain[k + 1]], t); p[0] += o * TALL * 0.5; const f = px(F, w, h, p); if (!f) continue; c++; moved += far(f, px(D, bw, back.height, move[n + ks[k]](p))); plain += far(f, px(D, bw, back.height, [bm - (p[0] - fm), p[1]])); }
      if (c > 20 && plain < moved * 0.8) for (const k of ks) delete move[n + k];
    }
    const bh = back.height, slideB = match(y => { const c = [0, 0, 0]; let k = 0; for (let x = 0; x < W; x++) { const i = y * W + x; if (!inn[i] || part[i] || edt[i] < 2 || edt[i] > 7) continue; add(c, F, (Math.min(h - 1, y * STEP) * w + Math.min(w - 1, x * STEP)) * 4); k++; } return k ? c.map(v => v / k) : null; },
      y => { const c = [0, 0, 0]; let k = 0; const Y = Math.min(bh - 1, y * STEP); if (Y < 0) return null; const wide = Math.abs(G.lHip[0] - G.rHip[0]) * STEP * 1.6; for (let x = 0; x < bw; x += STEP) { if (Math.abs(x - bm) > wide && y < hipC[1] + (bot - hipC[1]) * 0.35) continue; const o = (Y * bw + x) * 4; if (D[o + 3] < 200 || D[o - 7 * 4 + 3] < 200 && D[o + 7 * 4 + 3] < 200) continue; if (D[o - 45 * 4 + 3] > 200 && D[o + 45 * 4 + 3] > 200) continue; add(c, D, o); k++; } return k ? c.map(v => v / k) : null; });
    list.forEach((i, k) => {
      const p = [Ux[i] * STEP, Uy[i] * STEP]; let x = bm - (p[0] - fm), y = p[1];
      if (move) { const b0 = [x, y]; for (let m = 0; m < M; m++) { const t = move[B[m][0]], v = wt[i * M + m]; if (!t || v < 0.01) continue; const q = t(p); x += (q[0] - b0[0]) * v; y += (q[1] - b0[1]) * v; } }
      if (same) { const v = SLIP * TALL * (1 - Math.min(1, arm[i] * 1.6)), gy = Math.max(0, Math.min(H - 1, (y / STEP) | 0)); y += Math.max(-v, Math.min(v, slideB[gy] * STEP)); } else { const a = Math.min(1, arm[i] * 1.6), gy = Math.max(0, Math.min(H - 1, (y / STEP) | 0)); y = move ? y + (slideB[gy] * STEP * (1 - a)) * (wt[i * M + 2] < 0.5 ? 1 : 1) : y + slideB[gy] * STEP * (1 - a); }
      bpos[k * 2] = x; bpos[k * 2 + 1] = y; bk.uv[k * 2] = x / bw; bk.uv[k * 2 + 1] = 1 - y / back.height;
    });
  }
  /* 옆 그림에서 손이 닿을 수 있는 가장 낮은 곳. 그 아래 다리에만 옆 그림의 무늬를 씁니다(위쪽 다리에는 손이 칠해져 보임). */
  const reach = Math.max(...['l', 'r'].map(s => { const a = arms[s]; return a.S[1] + len(a.S, a.El) + len(a.El, a.Wr) + len(a.Wr, a.tip); })), clear = y => { const t = Math.max(0, Math.min(1, (y - reach - (bot - top) * 0.01) / ((bot - top) * 0.05))); return t * t * (3 - 2 * t); };
  const idx = [], ok = (a, b, c) => at[a] >= 0 && at[b] >= 0 && at[c] >= 0 && link(a, b) && link(b, c) && link(a, c);
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const a = y * W + x, b = a + 1, c = a + W, d = c + 1; if (ok(a, c, b) && ok(b, c, d)) idx.push(at[a], at[c], at[b], at[b], at[c], at[d]); else if (ok(a, c, d) && ok(a, d, b)) idx.push(at[a], at[c], at[d], at[a], at[d], at[b]); else for (const t of [[a, c, b], [b, c, d], [a, c, d], [a, d, b]]) if (ok(...t)) { idx.push(...t.map(v => at[v])); break; } }
  const ji = new Uint16Array(n * 4), jw = new Float32Array(n * 4), sideW = new Float32Array(n), fore = new Float32Array(n), headM = 2;
  list.forEach((i, k) => {
    const row = Array.from(wt.subarray(i * M, i * M + M)); row.push(...Array(8).fill(0));
    /* 어깨: 몸과 팔 사이에 반만 도는 뼈를 끼워, 접히는 곳이 꺼지지 않고 둥글게 이어지게 합니다. */
    for (const [b, e0] of [['left', M], ['right', M + 4]]) {
      const mine = m => isArm[m] && B[m][0].startsWith(b), ua = B.findIndex(q => q[0] === b + 'UpperArm'), o = B[ua], g = arms[b[0]], L = len(o[1], o[2]) || 1, px = (i % W) - o[1][0], py = ((i / W) | 0) - o[1][1], dx = (o[2][0] - o[1][0]) / L, dy = (o[2][1] - o[1][1]) / L, sg = Math.sign(dx) || 1;
      { const v = g.gap && part[i] !== g.k && !hair[i] ? flank(g, i % W, (i / W) | 0) : 0; if (v > 0.01) { let t = 0; for (let m = 0; m < M; m++) if (!isArm[m]) { t += row[m] * v; row[m] *= 1 - v; } row[e0 + 3] = t; } }
      let a = 0; for (let m = 0; m < M; m++) if (mine(m)) a += row[m]; if (a < 0.02) continue;
      const up = Math.max(0, 2 * a - 1), dn = Math.max(0, 1 - 2 * a), t = (px * dx + py * dy) / L, low = (py * dx - px * dy) * sg / ((g.gap ? g.gap.w : g.r * 2) * UNDER), c = Math.max(0, Math.min(1, low)), u = c * c * (3 - 2 * c), h = Math.max(0, Math.min(1, (0.85 - t) / 0.65)), hem = h * h * (3 - 2 * h);
      if (a <= 0.98) { for (let m = 0; m < M; m++) row[m] *= mine(m) ? up / a : dn / (1 - a); row[e0 + 3] *= dn / (1 - a); const mid = 1 - up - dn; row[e0] = mid * (1 - u); row[e0 + 1] = mid * u; }
      /* 팔 아래쪽만 따로: 팔을 들면 헐렁한 옷이 팔에 붙습니다. 어깨 윗부분은 건드리지 않습니다. */
      row[e0 + 2] = row[ua] * u * hem; row[ua] *= 1 - u * hem;
    }
    const o = row.map((_, m) => m).sort((p, q) => row[q] - row[p]).slice(0, 4); let s = 0; o.forEach(m => { s += row[m]; }); o.forEach((m, c) => { ji[k * 4 + c] = m; jw[k * 4 + c] = row[m] / s; });
    /* 옆 사진의 무늬는 머리와 다리에만 씁니다(몸통은 옆 사진에서 팔에 가려져 있음). */
    if (side) { let v = wt[i * M + headM]; const y = (i / W) | 0, fwd = thick[i] / Math.max(1, big[y]), X0 = i % W; for (let m = 0; m < M; m++) if (bare ? !isArm[m] && m !== headM : /Leg|Foot/.test(B[m][0])) v += wt[i * M + m] * (bare ? 1 : clear(y)); let inner = 1; for (let m = 0; m < M; m++) if (/Leg/.test(B[m][0])) { const c = B[m][1][0] + (B[m][2][0] - B[m][1][0]) * Math.max(0, Math.min(1, (y - B[m][1][1]) / (B[m][2][1] - B[m][1][1] || 1))), out = (X0 - c) * Math.sign(c - hipC[0]); if (out < 0) inner -= wt[i * M + m]; }
      sideW[k] = Math.max(0, Math.min(1, v * 1.5 - 0.5)) * Math.max(0, inner); fore[k] = Math.max(0, Math.min(1, ((wt[i * M + B.findIndex(b => b[0] === 'leftFoot')] + wt[i * M + B.findIndex(b => b[0] === 'rightFoot')] > 0.5 ? 1.3 : FORE) - fwd) / 0.25)); }
  });
  const pt = (p, z) => [(p[0] - cx) * S, (bot - p[1]) * S, z * S];
  const bones = B.map(b => { const y = Math.max(0, Math.min(H - 1, Math.round(b[1][1]))), z = /Arm|Hand/.test(b[0]) ? armZ : mid[y]; return { name: b[0], par: b[3], a: pt(b[1], z), b: pt(b[2], z) }; });
  for (const s of ['left', 'right']) {
    const m = bones.findIndex(b => b.name === s + 'UpperArm'), u = bones[m], a = arms[s[0]]; u.lift = (a.w || a.r) * S;
    bones.push({ ...u, name: s + 'Shoulder', of: u.name, frac: 0.5 }, { ...u, name: s + 'ShoulderUnder', of: u.name, frac: 0.5, slim: 0.8 }, { ...u, name: s + 'ArmUnder', of: u.name, par: m, sleeve: 1, slim: 0.8 }, { ...u, name: s + 'Flank', of: u.name, flank: 1 });
  }
  /* 팔이 몸에 붙은 그림이면 몸 무늬와 팔 무늬를 따로 둡니다. 한 장으로 쓰면 떼어 낸 자리에 소매가 몸에 묻어 보입니다. */
  const handOf = new Float32Array(n); list.forEach((i, k) => { handOf[k] = part[i] ? hand[i] : 0; });
  const armOf = new Float32Array(n), stuck = list.filter(i => nb[i].some((j, k) => { const t = near4(i)[k]; return j < 0 && t >= 0 && t < N && inn[t] && part[t] !== part[i]; })).length;
  list.forEach((i, k) => { armOf[k] = part[i] ? 1 : 0; });
  const apart = stuck > 6, cell = (x, y) => Math.min(H - 1, Math.round(y / STEP)) * W + Math.min(W - 1, Math.round(x / STEP)), nearArm = i => { const g = ['l', 'r'].map(s => arms[s]).find(a => a.gap && a.gap.low && (part[i] === a.k || (!part[i] && ((i % W) - cx) * (a.S[0] - cx) > 0))); if (g) return seg([i % W, (i / W) | 0], g.gap.A, g.gap.T) < 2.5 && !(g.gap.skin && g.gap.skin(i)); if (part[i]) return Math.hypot((i % W) - (part[i] === 1 ? arms.l : arms.r).S[0], ((i / W) | 0) - (part[i] === 1 ? arms.l : arms.r).S[1]) <= (part[i] === 1 ? arms.l : arms.r).r * 1.2; return ['l', 'r'].some(s => Math.hypot((i % W) - arms[s].S[0], ((i / W) | 0) - arms[s].S[1]) <= arms[s].r * 1.2); };
  const flags = apart ? new Uint8Array(N) : null; if (apart) for (const i of list) flags[i] = nearArm(i) ? 3 : part[i] ? 2 : 1;
  /* 뒤 그림에서도 어디가 팔인지: 앞에서 정한 것을 뒤 그림 자리로 옮겨 칠합니다. */
  let bf = null, bW = 0; if (apart && back) { bW = Math.ceil(back.width / STEP) + 1; const bH = Math.ceil(back.height / STEP) + 1; bf = new Uint8Array(bW * bH); list.forEach((i, k) => { const x = Math.round(bpos[k * 2] / STEP), y = Math.round(bpos[k * 2 + 1] / STEP); if (x >= 0 && y >= 0 && x < bW && y < bH) bf[y * bW + x] |= flags[i]; }); }
  const cutF = keep => (x, y) => { const f = flags[cell(x, y)]; return f && !(f & keep); }, cutB = keep => (x, y) => { const f = bf[Math.min((bf.length / bW | 0) - 1, Math.round(y / STEP)) * bW + Math.min(bW - 1, Math.round(x / STEP))]; return f && !(f & keep); }, face = hideFace(J.neck[1]);
  const soft = apart && ['l', 'r'].some(s => arms[s].gap && arms[s].gap.low), tex = { front: bleed(front, null, apart && cutF(1), soft), back: back ? bleed(back, null, apart && cutB(1), soft) : bleed(front, face, apart && cutF(1), soft), side: sideTex };
  if (apart) { tex.frontArm = bleed(front, null, cutF(2), soft); tex.backArm = back ? bleed(back, null, cutB(2), soft) : tex.frontArm; }
  /* 손 두께와 가운데 깊이, 그림 자리와 몸 자리의 비율 */
  function handZ() {
    let a = 1e9, b = -1e9; handOf.forEach((v, i) => { if (v === 1) { a = Math.min(a, bk.pos[i * 3 + 2]); b = Math.max(b, fr.pos[i * 3 + 2]); } }); const fitTo = c => { let x = 0, y = 0, xx = 0, xy = 0; for (let i = 0; i < n; i++) { const u = fr.pos[i * 3 + c], t = fr.uv[i * 2 + c]; x += u; y += t; xx += u * u; xy += u * t; } return (n * xy - x * y) / (n * xx - x * x); };
    return a > b ? null : { mid: (a + b) / 2, half: (b - a) / 2, uv: [fitTo(0), fitTo(1)], step: S };
  }
  return { front: fr, back: bk, idx, ji, jw, sideW, fore, armOf, handOf, mask: mask(front), handZ: handZ(), bones, tex, stuck, bust };
}
