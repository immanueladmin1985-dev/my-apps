/* 오려 낸 앞(옆, 뒤) 그림으로 뼈대가 든 입체 인형을 만듭니다.
   1) 앞모습 윤곽을 부풀려 두께를 만들고, 옆모습이 있으면 그 두께에 맞춥니다.
   2) 점마다 가까운 뼈를 정합니다. 팔이 몸에 붙은 곳은 떼어서 따로 움직이게 합니다. */
import { TALL, PAD } from './cutout.mjs';
const STEP = 5, BLEND = 0.3;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const data = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);

/* 그림 밖을 가장자리 색으로 채워, 테두리에 배경색이 비치지 않게 합니다. */
function bleed(c, edit, drop) {
  const w = c.width, h = c.height, im = data(c), d = im.data, solid = new Uint8Array(w * h);
  for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] > 200 ? 1 : 0;
  const core = solid.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i] && (x < 2 || y < 2 || x > w - 3 || y > h - 3 || !solid[i - 2] || !solid[i + 2] || !solid[i - 2 * w] || !solid[i + 2 * w])) core[i] = 0; }
  const line = peel(d, w, h, core); if (!line) fringe(d, w, h, core, 4); if (edit) edit(d, w, h, core);
  if (drop) { for (let i = 0; i < core.length; i++) if (core[i] && drop(i % w, (i / w) | 0)) core[i] = 0; fringe(d, w, h, core, 6);
    /* 떼어 낸 자리에 남은 검은 테두리도 벗깁니다. */
    if (line) { const near = i => [i - 1, i + 1, i - w, i + w], dark = i => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11 < 95; let on = []; for (let i = w; i < core.length - w; i++) if (core[i] && dark(i) && near(i).some(j => !core[j])) on.push(i);
      for (let t = 0; t < h * 0.035 && on.length; t++) { const nx = new Set(); for (const i of on) core[i] = 0; for (const i of on) for (const j of near(i)) if (j >= w && j < core.length - w && core[j] && dark(j)) nx.add(j); on = [...nx]; } } }
  const q = []; for (let i = 0; i < core.length; i++) if (core[i]) q.push(i);
  for (let k = 0; k < q.length; k++) { const i = q[k], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < core.length && !core[j]) { core[j] = 1; d[j * 4] = d[i * 4]; d[j * 4 + 1] = d[i * 4 + 1]; d[j * 4 + 2] = d[i * 4 + 2]; q.push(j); } }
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

const seg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l)); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };

export function build({ front, side, back, joints: J, backJoints = null, sideLeft = true }) {
  const w = front.width, h = front.height, W = Math.ceil(w / STEP) + 1, H = Math.ceil(h / STEP) + 1, N = W * H;
  const F = data(front).data, alpha = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : F[((y | 0) * w + (x | 0)) * 4 + 3] / 255);
  /* 격자마다 그림이 얼마나 차 있는지 */
  let sol = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) s += alpha(x * STEP + a * 1.5, y * STEP + b * 1.5); sol[y * W + x] = s / 25; }
  const cover = sol, inn = new Uint8Array(N); for (let i = 0; i < N; i++) inn[i] = cover[i] > 0.5 ? 1 : 0;
  const near4 = i => { const x = i % W; return [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]; };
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
  const headR = Math.max(3, Math.min(E(head), (G.neck[1] - top) / 2 + 1)), torsoR = Math.max(3, len(G.lHip, G.rHip) * 0.6), legR = Math.max(2, Math.min(E(G.lKn) || 9, E(G.rKn) || 9), len(G.lHip, G.rHip) * 0.55);
  const quad = [G.lSh, G.lHip, G.rHip, G.rSh], inQuad = p => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const a = quad[i], b = quad[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  for (let i = 0; i < N; i++) {
    if (!inn[i]) continue; const p = [i % W, (i / W) | 0];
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
    let A = null; for (let y = Math.ceil(a.S[1] + 2); y < Math.min(hipC[1], a.Wr[1]) && !A; y++) { const e = armX(y); if (e == null) continue; for (let x = Math.round(a.S[0] - d * 3); d > 0 ? x < e : x > e; x += d) if (!on(x, y) && !on(x, y + 2)) { A = [x, y]; break; } }
    if (!A || A[1] - a.S[1] > (hipC[1] - a.S[1]) * 0.75) continue;
    const l = len(A, a.S) || 1, v = [(a.S[0] - A[0]) / l, (a.S[1] - A[1]) / l]; let T = a.S; for (let t = l; t < l + torsoR * 2; t += 0.5) { const p = [A[0] + v[0] * t, A[1] + v[1] * t]; if (!on(...p)) break; T = p; }
    a.gap = { A, T, w: len(A, T), n: [-v[1], v[0]] }; if ((a.El[0] - A[0]) * a.gap.n[0] + (a.El[1] - A[1]) * a.gap.n[1] < 0) a.gap.n = a.gap.n.map(q => -q);
    /* 팔꿈치에서 줄을 넘지 않고 닿는 곳이 팔 */
    const sg = i => ((i % W) - A[0]) * a.gap.n[0] + (((i / W) | 0) - A[1]) * a.gap.n[1], seen = new Uint8Array(N); let q = []; for (let i = 0; i < N; i++) if (inn[i] && part[i] === a.k && sg(i) > 0) { seen[i] = 1; q.push(i); }
    const inBand = i => { const t = ((i % W) - A[0]) * v[0] + (((i / W) | 0) - A[1]) * v[1]; return t > -2 && t < a.gap.w + 2; }; a.gap.sg = sg;
    while (q.length) { const i = q.pop(); for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && !seen[j] && sg(j) > 0 && inBand(j)) { seen[j] = 1; q.push(j); } }
    for (let i = 0; i < N; i++) if (inn[i]) { if (seen[i]) part[i] = a.k; else if (part[i] === a.k) part[i] = 0; }
    a.S = G[s + 'Sh'] = mix(T, A, 0.38);
  }
  /* 소매 끝처럼 색이 또렷이 갈리는 곳에 맞춰, 팔과 몸의 경계를 한 번 더 다듬습니다. */
  {
    const col = new Float32Array(N * 3); for (let i = 0; i < N; i++) if (inn[i]) { const o = (Math.min(h - 1, ((i / W) | 0) * STEP) * w + Math.min(w - 1, (i % W) * STEP)) * 4; for (let k = 0; k < 3; k++) col[i * 3 + k] = F[o + k]; }
    for (const s of ['l', 'r']) {
      const a = arms[s]; if (a.gap) continue; const band = new Uint8Array(N), wide = Math.max(2, a.r * 0.8), edge = [];
      for (let i = 0; i < N; i++) if (inn[i] && part[i] === a.k && near4(i).some(j => j >= 0 && j < N && inn[j] && part[j] === 0)) edge.push(i);
      if (!edge.length) continue; let q = edge.slice(); const st = new Map(q.map(i => [i, 0])); for (let k = 0; k < q.length; k++) { const i = q[k], e = st.get(i); band[i] = 1; if (e >= wide) continue; for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && !st.has(j) && (part[j] === a.k || part[j] === 0)) { st.set(j, e + 1); q.push(j); } }
      const axis = p => Math.min(seg(p, a.El, a.Wr), seg(p, a.Wr, a.tip), seg(p, mix(a.S, a.El, 0.35), a.El));
      for (const i of st.keys()) { const p = [i % W, (i / W) | 0]; if (Math.hypot(p[0] - a.S[0], p[1] - a.S[1]) < a.r * 1.2 || (part[i] === a.k && axis(p) < a.r * 0.35)) band[i] = 0; }
      /* 팔 쪽에서 오는 길과 몸 쪽에서 오는 길을 따로 재서, 색이 확실히 갈릴 때만 처음 정한 것을 바꿉니다(소매와 몸이 같은 색이면 그대로). */
      const walk = from => { const t = new Float32Array(N).fill(1e6); let q = []; for (const i of st.keys()) if ((!band[i] || st.get(i) >= wide) && part[i] === from) { t[i] = 0; q.push(i); } while (q.length) { const nx = []; for (const i of q) for (const j of near4(i)) if (j >= 0 && j < N && inn[j] && band[j]) { const c = t[i] + 0.04 + Math.max(0, Math.hypot(col[i * 3] - col[j * 3], col[i * 3 + 1] - col[j * 3 + 1], col[i * 3 + 2] - col[j * 3 + 2]) - 6) / 30; if (c < t[j] - 1e-4) { t[j] = c; nx.push(j); } } q = nx; } return t; };
      const ta = walk(a.k), tb = walk(0);
      for (const i of st.keys()) if (band[i]) { if (part[i] === 0 && tb[i] - ta[i] > 1.2 && axis([i % W, (i / W) | 0]) < a.r * 1.5) part[i] = a.k; else if (part[i] === a.k && ta[i] - tb[i] > 1.2) part[i] = 0; }
    }
    tidyParts();
  }
  /* 정강이 사이는 떨어져 있는데 신발만 맞닿은 그림: 맞닿은 줄부터 아래를 가운데에서 가릅니다. */
  const feet = new Uint8Array(N); {
    const mx = (G.lAn[0] + G.rAn[0]) / 2, lim = Math.round((G.lKn[1] + G.rKn[1]) / 2), half = Math.max(2, Math.abs(G.lAn[0] - G.rAn[0]) / 2); let y = bot, x0 = -1, e = 0, met = false;
    for (; y > lim; y--) { const gap = []; for (let x = Math.ceil(mx - half); x <= mx + half; x++) if (!inn[y * W + x]) gap.push(x); if (!gap.length) met = true; else if (met) { x0 = gap[gap.length >> 1]; e = y; met = false; } }
    if (x0 >= 0) for (y = e + 1; y <= bot; y++) for (let x = 0; x < W; x++) if (inn[y * W + x]) feet[y * W + x] = x < x0 ? 1 : 2;
  }
  const cutAt = (i, j) => { if (feet[i] && feet[j] && feet[i] !== feet[j]) return true; const a = part[i], b = part[j]; if (a === b) return false; const s = a === 1 || b === 1 ? arms.l : arms.r, o = a && b ? null : s; if (!o) return true; const x = ((i % W) + (j % W)) / 2, y = (((i / W) | 0) + ((j / W) | 0)) / 2; if (o.gap) return seg([x, y], o.gap.A, o.gap.T) > 2.5; return Math.hypot(x - o.S[0], y - o.S[1]) > o.r * 1.2; };
  const link = (i, j) => j >= 0 && j < N && inn[i] && inn[j] && !cutAt(i, j);

  /* 부풀리기: 테두리는 0, 안쪽은 불룩하게 */
  const rim = new Uint8Array(N), nb = new Array(N); let list = [];
  for (let i = 0; i < N; i++) if (inn[i]) { nb[i] = near4(i).map(j => (link(i, j) ? j : -1)); if (nb[i].some(j => j < 0)) rim[i] = 1; list.push(i); }
  const u = new Float32Array(N); for (const i of list) u[i] = rim[i] ? 0 : edt[i] * 2;
  for (let t = 0; t < 420; t++) for (let a = 0; a < list.length; a++) { const i = t & 1 ? list[list.length - 1 - a] : list[a]; if (rim[i]) continue; const n = nb[i], v = (u[n[0]] + u[n[1]] + u[n[2]] + u[n[3]] + 2) / 4; u[i] += (v - u[i]) * 1.88; if (u[i] < 0) u[i] = 0; }
  const thick = new Float32Array(N); for (const i of list) thick[i] = Math.sqrt(u[i]);

  /* 뼈와 영향 */
  const B = [['hips', hipC, mix(hipC, G.neck, 0.45), -1], ['chest', mix(hipC, G.neck, 0.45), G.neck, 0], ['head', G.neck, [G.neck[0], top], 1]];
  for (const [n, s] of [['left', 'l'], ['right', 'r']]) { const a = B.length, foot = [G[s + 'An'][0], Math.max(G[s + 'An'][1] + 1, bot)]; B.push([n + 'UpperArm', G[s + 'Sh'], G[s + 'El'], 1], [n + 'LowerArm', G[s + 'El'], G[s + 'Wr'], a], [n + 'Hand', G[s + 'Wr'], arms[s].tip, a + 1], [n + 'UpperLeg', G[s + 'Hip'], G[s + 'Kn'], 0], [n + 'LowerLeg', G[s + 'Kn'], G[s + 'An'], a + 3], [n + 'Foot', G[s + 'An'], foot, a + 4]); }
  const M = B.length, wt = new Float32Array(N * M), dist = new Float32Array(N), isArm = B.map(b => /Arm|Hand/.test(b[0]));
  const near8 = i => { const x = i % W, o = []; for (const [dx, dy, c] of [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [1, 1, 1.414]]) { if (x + dx < 0 || x + dx >= W) continue; const j = i + dy * W + dx; if (link(i, j)) o.push([j, c]); } return o; };
  const n8 = new Array(N); for (const i of list) n8[i] = near8(i);
  const snap = p => { let b = -1, m = 1e9; for (const i of list) { const v = (i % W - p[0]) ** 2 + (((i / W) | 0) - p[1]) ** 2; if (v < m) { m = v; b = i; } } return b; };
  B.forEach((b, m) => {
    dist.fill(1e6); let q = []; const rs = [];
    for (let k = 0; k <= 24; k++) { const s = snap(mix(b[1], b[2], k / 24)); if (isArm[m] && part[s] === 0 && k > 6) continue; if (dist[s]) { dist[s] = 0; q.push(s); rs.push(edt[s]); } }
    if (!q.length) { const s = snap(b[1]); dist[s] = 0; q.push(s); rs.push(edt[s]); }
    rs.sort((x, y) => x - y); let R = Math.max(1.5, rs[rs.length >> 1]); if (isArm[m]) R = Math.min(R, arms[b[0][0]].r * 1.15);
    while (q.length) { const nx = []; for (const i of q) for (const [j, c] of n8[i]) if (dist[i] + c < dist[j] - 1e-4) { dist[j] = dist[i] + c; nx.push(j); } q = nx; }
    for (const i of list) wt[i * M + m] = 1 / Math.max(dist[i] / R, 0.25) ** 6;
  });
  /* 어깨에서 멀어지면 팔은 팔뼈만, 몸은 몸뼈만 따르게 합니다. */
  for (const i of list) {
    const x = i % W, y = (i / W) | 0;
    for (const [s, b] of [['l', 'left'], ['r', 'right']]) {
      const o = arms[s]; if (o.gap) { const e = part[i] === o.k ? seg([x, y], o.gap.A, o.gap.T) : -seg([x, y], o.gap.A, o.gap.T), z = o.gap.w * BLEND, t = Math.max(0, Math.min(1, (e + z) / (2 * z))), f = t * t * (3 - 2 * t); let a = 0, b0 = 0; for (let m = 0; m < M; m++) if (isArm[m] && B[m][0].startsWith(b)) a += wt[i * M + m]; else b0 += wt[i * M + m]; for (let m = 0; m < M; m++) wt[i * M + m] *= isArm[m] && B[m][0].startsWith(b) ? f / (a || 1) : (1 - f) / (b0 || 1); continue; } const far = Math.max(0, Math.min(1, (Math.hypot(x - o.S[0], y - o.S[1]) / o.r - 0.9) / 0.6)); if (!far) continue;
      const own = part[i] === o.k, keep = 1 - far * far * (3 - 2 * far);
      for (let m = 0; m < M; m++) { const mine = isArm[m] && B[m][0].startsWith(b); if (own !== mine) wt[i * M + m] *= keep; }
    }
  }
  const norm = () => { for (const i of list) { let s = 0; for (let m = 0; m < M; m++) s += wt[i * M + m]; for (let m = 0; m < M; m++) wt[i * M + m] /= s || 1; } };
  norm(); { const t = new Float32Array(wt.length); for (let k = 0; k < 10; k++) { for (const i of list) for (let m = 0; m < M; m++) { let s = wt[i * M + m] * 2, c = 2; for (const j of nb[i]) if (j >= 0) { s += wt[j * M + m]; c++; } t[i * M + m] = s / c; } wt.set(t); } }

  /* 옆 그림이 팔 없이 그려졌는지: 앞 그림의 팔꿈치 아래에만 있는 색이 옆 그림의 손 높이에 보이지 않으면 팔이 없는 그림입니다.
     팔에만 있는 색이 없어 알 수 없으면(온몸이 한 색) 팔이 있다고 봅니다. */
  function armless(D, sw, sh) {
    const rgb = (d, o) => [d[o], d[o + 1], d[o + 2]], far = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
    const top0 = Math.min(...['l', 'r'].map(s => arms[s].S[1] + len(arms[s].S, arms[s].El) * 0.6)), end = Math.max(...['l', 'r'].map(s => { const a = arms[s]; return a.S[1] + len(a.S, a.El) + len(a.El, a.Wr) + len(a.Wr, a.tip); }));
    const bins = pick => { const m = new Map(); let n = 0; for (const i of list) { if (!pick(i)) continue; const c = rgb(F, (Math.min(h - 1, ((i / W) | 0) * STEP) * w + Math.min(w - 1, (i % W) * STEP)) * 4), k = c.map(v => v >> 4).join(), b = m.get(k) || [0, 0, 0, 0]; for (let q = 0; q < 3; q++) b[q] += c[q]; b[3]++; m.set(k, b); n++; } return [...m.values()].map(b => ({ c: [b[0] / b[3], b[1] / b[3], b[2] / b[3]], n: b[3], v: b[3] / (n || 1) })); };
    const low = i => { const a = part[i] === 1 ? arms.l : arms.r, p = [i % W, (i / W) | 0]; return part[i] && !rim[i] && Math.min(seg(p, a.El, a.Wr), seg(p, a.Wr, a.tip)) < seg(p, a.S, mix(a.S, a.El, 0.8)); };
    const body = bins(i => !part[i] && ((i / W) | 0) > top0 && ((i / W) | 0) < end + 2).filter(b => b.v > 0.008), hand = bins(low).filter(b => b.v > 0.01 && !body.some(o => far(o.c, b.c) < 30));
    const want = hand.reduce((n, b) => n + b.n, 0) / 2; let got = 0; if (want < 6) return false;
    for (let y = Math.round(top0); y < end; y++) for (let x = 0; x < sw; x += STEP) { const o = (Math.min(sh - 1, y * STEP) * sw + x) * 4; if (D[o + 3] > 200 && hand.some(b => far(b.c, rgb(D, o)) < 20)) got++; }
    return got < want * 0.25;
  }
  /* 옆모습으로 두께 맞추기. 줄마다 앞 끝과 뒤 끝을 잽니다. */
  const mid = new Float32Array(H), half = new Float32Array(H), big = new Float32Array(H), arm = new Float32Array(N); let axis = 0, sideTex = null, bare = false;
  for (const i of list) { let s = 0; for (let m = 0; m < M; m++) if (isArm[m]) s += wt[i * M + m]; arm[i] = s; const y = (i / W) | 0; if (s < 0.3 && thick[i] > big[y]) big[y] = thick[i]; }
  if (side) {
    const D = data(side).data, sw = side.width; const lo = new Float32Array(H).fill(-1), hi = new Float32Array(H);
    for (let y = 0; y < H; y++) { const Y = Math.min(side.height - 1, y * STEP); let a = -1, b = -1, s = -1; for (let x = 0; x <= sw; x++) { const v = x < sw && D[(Y * sw + x) * 4 + 3] > 127; if (v && s < 0) s = x; if (!v && s >= 0) { if (x - 1 - s > b - a || a < 0) { a = s; b = x - 1; } s = -1; } } lo[y] = a; hi[y] = b; }
    const ys = []; for (let y = Math.round(G.neck[1]); y < hipC[1]; y++) if (lo[y] >= 0) ys.push((lo[y] + hi[y]) / 2); ys.sort((a, b) => a - b); axis = ys[ys.length >> 1] || sw / 2;
    const dir = sideLeft ? -1 : 1, m0 = new Float32Array(H), h0 = new Float32Array(H); let last = [0, 0];
    for (let y = 0; y < H; y++) { if (lo[y] >= 0) last = [(dir * ((lo[y] + hi[y]) / 2 - axis)) / STEP, (hi[y] - lo[y]) / 2 / STEP]; m0[y] = last[0]; h0[y] = last[1]; }
    for (let y = 0; y < H; y++) { let s = 0, t = 0, g = 0, c = 0; for (let k = -3; k <= 3; k++) { const z = Math.max(0, Math.min(H - 1, y + k)); s += m0[z]; t += h0[z]; g += big[z]; c++; } mid[y] = s / c; half[y] = big[y] ? Math.max(0.45, Math.min(2.4, t / Math.max(g, c))) : 1; }
    sideTex = bleed(side); bare = armless(D, sw, side.height);
  } else half.fill(0.92);
  const armZ = mid[Math.max(0, Math.min(H - 1, Math.round(G.lSh[1])))];

  /* 테두리 점을 실제 윤곽 위로 옮겨 계단을 없앱니다. 떼어 낸 자리는 틈이 안 보이게 반 칸 맞닿게 합니다. */
  const X = new Float32Array(N), Yy = new Float32Array(N);
  for (const i of list) {
    let x = i % W, y = (i / W) | 0;
    if (rim[i]) {
      const n = near4(i); let gx = 0, gy = 0, c = 0; for (const [k, dx, dy] of [[0, -1, 0], [1, 1, 0], [2, 0, -1], [3, 0, 1]]) { const j = n[k]; if (j >= 0 && j < N && inn[j] && nb[i][k] < 0) { gx += dx; gy += dy; c++; } }
      if (c) { x += (gx / c) * 0.55; y += (gy / c) * 0.55; }
      else { const ax = (cover[i + 1] || 0) - (cover[i - 1] || 0), ay = (cover[i + W] || 0) - (cover[i - W] || 0), g = Math.hypot(ax, ay); if (g > 0.05) { const t = Math.min(1, ((cover[i] - 0.5) / g) * 2); x -= (ax / g) * t; y -= (ay / g) * t; } }
    }
    X[i] = x; Yy[i] = y;
  }
  /* 계단을 한 번 더 고르게: 테두리 점끼리 평균 */
  for (let k = 0; k < 2; k++) { const ox = X.slice(), oy = Yy.slice(); for (const i of list) if (rim[i]) { let sx = 0, sy = 0, c = 0; for (const [j] of n8[i]) if (rim[j]) { sx += ox[j]; sy += oy[j]; c++; } if (c >= 2) { X[i] = ox[i] * 0.5 + (sx / c) * 0.5; Yy[i] = oy[i] * 0.5 + (sy / c) * 0.5; } } }

  /* 무늬는 테두리보다 조금 안쪽에서 가져옵니다. 테두리의 밝거나 흐린 줄이 옆면에 길게 늘어나는 것을 막습니다. */
  const Ux = X.slice(), Uy = Yy.slice(); {
    let ring = list.filter(i => rim[i]); const lay = new Uint8Array(N); for (const i of ring) lay[i] = 1;
    for (const [m, pull] of [[1, 1.4], [2, 1], [3, 0.5]]) {
      const nx = []; for (const i of ring) for (const [j] of n8[i]) if (!lay[j]) { lay[j] = m + 1; nx.push(j); }
      for (const i of ring) { let dx = 0, dy = 0, c = 0; for (const [j] of n8[i]) if (lay[j] > m) { dx += (j % W) - (i % W); dy += ((j / W) | 0) - ((i / W) | 0); c++; } const l = Math.hypot(dx, dy); if (c && l > 0.3) { Ux[i] += (dx / l) * pull; Uy[i] += (dy / l) * pull; } }
      ring = nx;
    }
  }

  /* 점과 면. 앞쪽과 뒤쪽을 따로 만들고 테두리에서 만납니다. 단위: 키 1.6 */
  const S = 1.6 / (bot - top), cx = hipC[0], at = new Int32Array(N).fill(-1); list.forEach((i, k) => { at[i] = k; });
  const n = list.length, make = sg => {
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), uvs = new Float32Array(n * 2);
    list.forEach((i, k) => {
      const y = (i / W) | 0, a = Math.min(1, arm[i] * 1.6), z = sg * thick[i] * (1 + (half[y] - 1) * (1 - a)) + mid[y] * (1 - a) + armZ * a;
      pos[k * 3] = (X[i] - cx) * S; pos[k * 3 + 1] = (bot - Yy[i]) * S; pos[k * 3 + 2] = z * S;
      uv[k * 2] = (Ux[i] * STEP) / w; uv[k * 2 + 1] = 1 - (Uy[i] * STEP) / h;
      if (side) { uvs[k * 2] = (axis + (sideLeft ? -1 : 1) * z * STEP) / side.width; uvs[k * 2 + 1] = 1 - (Yy[i] * STEP) / side.height; }
    });
    return { pos, uv, uvs };
  };
  const fr = make(1), bk = make(-1);
  const bpos = new Float32Array(n * 2);
  if (back) {
    /* 뒷모습은 좌우가 뒤집혀 있습니다. 머리 가운데를 앞모습과 맞추고, 뒤 그림의 관절을 알면 팔다리를 뼈마다 그 자리로 옮깁니다. */
    const D = data(back).data, bw = back.width, midOf = (d, ww, hh) => { let s = 0, c = 0; const y1 = PAD + TALL * 0.02, y2 = Math.min(hh, G.neck[1] * STEP); for (let y = y1 | 0; y < y2; y += 4) for (let x = 0; x < ww; x += 2) if (d[(y * ww + x) * 4 + 3] > 127) { s += x; c++; } return c ? s / c : ww / 2; };
    const fm = midOf(F, w, h), bm = midOf(D, bw, back.height), move = backJoints ? limbs(J, backJoints, p => [bm - (p[0] - fm), p[1]]) : null;
    list.forEach((i, k) => {
      const p = [Ux[i] * STEP, Uy[i] * STEP]; let x = bm - (p[0] - fm), y = p[1];
      if (move) { const b0 = [x, y]; for (let m = 0; m < M; m++) { const t = move[B[m][0]], v = wt[i * M + m]; if (!t || v < 0.01) continue; const q = t(p); x += (q[0] - b0[0]) * v; y += (q[1] - b0[1]) * v; } }
      bpos[k * 2] = x; bpos[k * 2 + 1] = y; bk.uv[k * 2] = x / bw; bk.uv[k * 2 + 1] = 1 - y / back.height;
    });
  }
  /* 옆 그림에서 손이 닿을 수 있는 가장 낮은 곳. 그 아래 다리에만 옆 그림의 무늬를 씁니다(위쪽 다리에는 손이 칠해져 보임). */
  const reach = Math.max(...['l', 'r'].map(s => { const a = arms[s]; return a.S[1] + len(a.S, a.El) + len(a.El, a.Wr) + len(a.Wr, a.tip); })), clear = y => { const t = Math.max(0, Math.min(1, (y - reach - (bot - top) * 0.01) / ((bot - top) * 0.05))); return t * t * (3 - 2 * t); };
  const idx = [], ok = (a, b, c) => at[a] >= 0 && at[b] >= 0 && at[c] >= 0 && link(a, b) && link(b, c) && link(a, c);
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const a = y * W + x, b = a + 1, c = a + W, d = c + 1; if (ok(a, c, b) && ok(b, c, d)) idx.push(at[a], at[c], at[b], at[b], at[c], at[d]); else if (ok(a, c, d) && ok(a, d, b)) idx.push(at[a], at[c], at[d], at[a], at[d], at[b]); else for (const t of [[a, c, b], [b, c, d], [a, c, d], [a, d, b]]) if (ok(...t)) { idx.push(...t.map(v => at[v])); break; } }
  const ji = new Uint16Array(n * 4), jw = new Float32Array(n * 4), sideW = new Float32Array(n), fore = new Float32Array(n), headM = 2;
  list.forEach((i, k) => {
    const o = Array.from({ length: M }, (_, m) => m).sort((p, q) => wt[i * M + q] - wt[i * M + p]).slice(0, 4); let s = 0; o.forEach(m => { s += wt[i * M + m]; }); o.forEach((m, c) => { ji[k * 4 + c] = m; jw[k * 4 + c] = wt[i * M + m] / s; });
    /* 옆 사진의 무늬는 머리와 다리에만 씁니다(몸통은 옆 사진에서 팔에 가려져 있음). */
    if (side) { let v = wt[i * M + headM]; const y = (i / W) | 0, fwd = thick[i] / Math.max(1, big[y]); for (let m = 0; m < M; m++) if (bare ? !isArm[m] && m !== headM : /Leg|Foot/.test(B[m][0])) v += wt[i * M + m] * (bare ? 1 : clear(y)); sideW[k] = Math.max(0, Math.min(1, v * 1.5 - 0.5)); fore[k] = Math.max(0, Math.min(1, (0.62 - fwd) / 0.25)); }
  });
  const pt = (p, z) => [(p[0] - cx) * S, (bot - p[1]) * S, z * S];
  const bones = B.map(b => { const y = Math.max(0, Math.min(H - 1, Math.round(b[1][1]))), z = /Arm|Hand/.test(b[0]) ? armZ : mid[y]; return { name: b[0], par: b[3], a: pt(b[1], z), b: pt(b[2], z) }; });
  /* 팔이 몸에 붙은 그림이면 몸 무늬와 팔 무늬를 따로 둡니다. 한 장으로 쓰면 떼어 낸 자리에 소매가 몸에 묻어 보입니다. */
  const armOf = new Float32Array(n), stuck = list.filter(i => nb[i].some((j, k) => { const t = near4(i)[k]; return j < 0 && t >= 0 && t < N && inn[t] && part[t] !== part[i]; })).length;
  list.forEach((i, k) => { armOf[k] = part[i] ? 1 : 0; });
  const apart = stuck > 6, cell = (x, y) => Math.min(H - 1, Math.round(y / STEP)) * W + Math.min(W - 1, Math.round(x / STEP)), nearArm = i => { if (part[i]) return Math.hypot((i % W) - (part[i] === 1 ? arms.l : arms.r).S[0], ((i / W) | 0) - (part[i] === 1 ? arms.l : arms.r).S[1]) <= (part[i] === 1 ? arms.l : arms.r).r * 1.2; return ['l', 'r'].some(s => Math.hypot((i % W) - arms[s].S[0], ((i / W) | 0) - arms[s].S[1]) <= arms[s].r * 1.2); };
  const flags = apart ? new Uint8Array(N) : null; if (apart) for (const i of list) flags[i] = nearArm(i) ? 3 : part[i] ? 2 : 1;
  /* 뒤 그림에서도 어디가 팔인지: 앞에서 정한 것을 뒤 그림 자리로 옮겨 칠합니다. */
  let bf = null, bW = 0; if (apart && back) { bW = Math.ceil(back.width / STEP) + 1; const bH = Math.ceil(back.height / STEP) + 1; bf = new Uint8Array(bW * bH); list.forEach((i, k) => { const x = Math.round(bpos[k * 2] / STEP), y = Math.round(bpos[k * 2 + 1] / STEP); if (x >= 0 && y >= 0 && x < bW && y < bH) bf[y * bW + x] |= flags[i]; }); }
  const cutF = keep => (x, y) => { const f = flags[cell(x, y)]; return f && !(f & keep); }, cutB = keep => (x, y) => { const f = bf[Math.min((bf.length / bW | 0) - 1, Math.round(y / STEP)) * bW + Math.min(bW - 1, Math.round(x / STEP))]; return f && !(f & keep); }, face = hideFace(J.neck[1]);
  const tex = { front: bleed(front, null, apart && cutF(1)), back: back ? bleed(back, null, apart && cutB(1)) : bleed(front, face, apart && cutF(1)), side: sideTex };
  if (apart) { tex.frontArm = bleed(front, null, cutF(2)); tex.backArm = back ? bleed(back, null, cutB(2)) : tex.frontArm; }
  return { front: fr, back: bk, idx, ji, jw, sideW, fore, armOf, bones, tex, stuck };
}
