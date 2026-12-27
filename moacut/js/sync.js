'use strict';
/* 소리로 시간 맞추기. 화면과 무관한 계산만 있어서 Worker 와 node 시험(tools/sync-test.js)이 같이 씁니다.
   1) 소리를 8kHz 한 줄로 받아 20ms마다 8개 음역의 크기 변화를 뽑고
   2) 두 영상의 변화 모양이 가장 잘 겹치는 자리를 전체 길이에서 찾은 뒤
   3) 원래 소리로 1ms 안쪽까지 다듬습니다. 시계가 조금씩 어긋나는 긴 영상은 빠르기(rate)도 구합니다. */
const SR = 8000, HOP = 160, WIN = 512, BANDS = 8, FPS_F = SR / HOP;
/* 못 맞춘 것으로 보는 기준: 겹침 점수(잡음이면 5~6), 두 번째 후보와의 차이, 원래 소리가 맞는 정도(다른 소리는 0.03쯤, 같은 소리는 0.4쯤) */
const MIN_SCORE = 9, MIN_RATIO = 1.4, MIN_FINE = 0.06, MIN_OVER = 4 * FPS_F;

const twiddles = new Map();
function fft(re, im, inv) {
  const n = re.length;
  let tw = twiddles.get(n);
  if (!tw) {
    tw = { c: new Float64Array(n / 2), s: new Float64Array(n / 2) };
    for (let i = 0; i < n / 2; i++) { tw.c[i] = Math.cos(2 * Math.PI * i / n); tw.s[i] = Math.sin(2 * Math.PI * i / n); }
    twiddles.set(n, tw);
  }
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  const sg = inv ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, step = n / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0, t = 0; k < h; k++, t += step) {
        const wr = tw.c[t], wi = sg * tw.s[t], a = i + k, b = a + h;
        const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
const pow2 = n => { let p = 1; while (p < n) p <<= 1; return p; };

/* 음역마다 크기 변화 (평균 0, 표준편차 1) */
function features(x) {
  const n = Math.max(0, Math.floor((x.length - WIN) / HOP) + 1);
  const F = Array.from({ length: BANDS }, () => new Float32Array(n));
  const hann = new Float64Array(WIN), edge = [];
  for (let i = 0; i < WIN; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / WIN);
  for (let b = 0; b <= BANDS; b++) edge.push(Math.round(150 * Math.pow(3600 / 150, b / BANDS) * WIN / SR));
  for (let b = 1; b <= BANDS; b++) edge[b] = Math.max(edge[b], edge[b - 1] + 1);
  const re = new Float64Array(WIN), im = new Float64Array(WIN);
  for (let t = 0; t < n; t++) {
    for (let i = 0; i < WIN; i++) { re[i] = x[t * HOP + i] * hann[i]; im[i] = 0; }
    fft(re, im);
    for (let b = 0; b < BANDS; b++) {
      let e = 0;
      for (let k = edge[b]; k < edge[b + 1]; k++) e += re[k] * re[k] + im[k] * im[k];
      F[b][t] = e;
    }
  }
  for (const f of F) {
    let mean = 0;
    for (const v of f) mean += v / n;
    const eps = mean * 1e-3 + 1e-12;
    for (let t = 0; t < n; t++) f[t] = Math.log(f[t] + eps);
    for (let t = n - 1; t >= 0; t--) f[t] = t >= 2 ? f[t] - f[t - 2] : 0;
    let s2 = 0;
    for (const v of f) s2 += v * v / n;
    const k = 1 / (Math.sqrt(s2) + 1e-9);
    for (let t = 0; t < n; t++) f[t] = Math.max(-3, Math.min(3, f[t] * k));
  }
  return { F, n };
}

function spectra(ft, N) {
  return ft.F.map(f => { const re = new Float32Array(N), im = new Float32Array(N); re.set(f); fft(re, im); return { re, im }; });
}

/* b 가 a 의 몇 초에서 시작하는지 (대략) */
function coarse(A, B, na, nb, N) {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let b = 0; b < BANDS; b++) {
    const p = A[b], q = B[b];
    for (let i = 0; i < N; i++) { re[i] += p.re[i] * q.re[i] + p.im[i] * q.im[i]; im[i] += p.im[i] * q.re[i] - p.re[i] * q.im[i]; }
  }
  fft(re, im, true);
  const need = Math.min(MIN_OVER, na, nb);
  const score = L => { const over = Math.min(na, L + nb) - Math.max(0, L); return over < need ? 0 : re[(L + N) % N] / Math.sqrt(over * BANDS); };
  /* 후렴처럼 되풀이되는 소리는 비슷한 자리가 여럿 나오므로 후보를 6개까지 남김 */
  const top = [];
  for (let k = 0; k < 6; k++) {
    let best = 0, at = 0;
    for (let L = -nb + 1; L < na; L++) { const s = score(L); if (s > best && top.every(p => Math.abs(p.L - L) > FPS_F / 2)) { best = s; at = L; } }
    if (best < MIN_SCORE * 0.7) break;
    top.push({ L: at, lag: at / FPS_F, score: best });
  }
  return top;
}

/* 후보 가운데 원래 소리까지 맞는 자리를 고름. 되풀이된 소리는 모양만 비슷하고 원래 소리는 안 맞음 */
function match(xa, xb, A, B, na, nb, N) {
  const top = coarse(A, B, na, nb, N);
  if (!top.length || top[0].score < MIN_SCORE) return null;
  for (const c of top) Object.assign(c, { fine: refine(xa, xb, c.lag) });
  const q = c => c.fine.agree * c.fine.peak, best = top.slice().sort((a, b) => q(b) - q(a))[0];
  if (q(best) >= MIN_FINE && best.fine.agree >= 0.5) return best;
  return top.length < 2 || top[0].score / top[1].score >= MIN_RATIO ? top[0] : null;
}

/* 원래 소리로 다듬기: 겹치는 곳 여러 군데에서 정밀한 차이를 재고 가운데 값을 씀 */
function refine(xa, xb, lag) {
  const W = 1 << 16, a0 = Math.max(0, lag), a1 = Math.min(xa.length / SR, lag + xb.length / SR);
  const win = Math.min(W / SR, (a1 - a0) / 2), span = (a1 - a0) - win, K = Math.max(5, Math.min(16, Math.floor(span / 4)));
  const re = new Float64Array(W), im = new Float64Array(W), cr = new Float64Array(W), ci = new Float64Array(W);
  const R = Math.round(0.08 * SR), pts = [];
  for (let k = 0; k < K; k++) {
    const t = a0 + span * k / (K - 1);
    const ia = Math.round(t * SR), ib = Math.round((t - lag) * SR), len = Math.floor(win * SR);
    /* a 는 실수부, b 는 허수부에 넣어 한 번에 변환 */
    let ea = 0, eb = 0;
    for (let i = 0; i < W; i++) {
      const h = i < len ? 0.5 - 0.5 * Math.cos(2 * Math.PI * i / len) : 0;
      re[i] = h ? (xa[ia + i] || 0) * h : 0; im[i] = h ? (xb[ib + i] || 0) * h : 0;
      ea += re[i] * re[i]; eb += im[i] * im[i];
    }
    if (ea < 1e-9 || eb < 1e-9) continue;
    fft(re, im);
    cr.fill(0); ci.fill(0);
    const lo = Math.round(200 * W / SR), hi = Math.round(3400 * W / SR);
    for (let i = lo; i < hi; i++) {
      const j = W - i;
      const ar = (re[i] + re[j]) / 2, ai = (im[i] - im[j]) / 2, br = (im[i] + im[j]) / 2, bi = (re[j] - re[i]) / 2;
      const xr = ar * br + ai * bi, xi = ai * br - ar * bi, m = Math.hypot(xr, xi) + 1e-20;
      cr[i] = xr / m; ci[i] = xi / m; cr[j] = cr[i]; ci[j] = -ci[i];
    }
    fft(cr, ci, true);
    let best = -1, d = 0;
    for (let L = -R; L <= R; L++) { const v = cr[(L + W) % W]; if (v > best) { best = v; d = L; } }
    pts.push({ tb: t - lag + len / 2 / SR, d: d / SR, v: best });
  }
  if (!pts.length) return { lag, slope: 0, agree: 0, peak: 0 };
  const median = v => { const s = v.slice().sort((p, q) => p - q); return s[s.length >> 1]; };
  let slope = 0;
  if (a1 - a0 > 300 && pts.length >= 6) {
    const sl = [];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) sl.push((pts[j].d - pts[i].d) / (pts[j].tb - pts[i].tb));
    slope = median(sl);
    /* 휴대폰 시계 차이는 보통 0.01% 아래. 그보다 크면 잘못 잰 것으로 보고 버림 */
    if (Math.abs(slope) > 3e-4) slope = 0;
  }
  const base = median(pts.map(p => p.d - slope * p.tb));
  const near = pts.filter(p => Math.abs(p.d - slope * p.tb - base) < 0.012), agree = near.length / pts.length, peak = median(near.map(p => p.v));
  /* 정밀한 값이 서로 안 맞으면(멀리서 찍어 울림이 큰 경우) 대략 맞춘 자리를 그대로 씀 */
  return agree >= 0.3 ? { lag: lag + base, slope, agree, peak } : { lag, slope: 0, agree, peak };
}

/* xs: 영상마다 8kHz 소리(Float32Array, 소리가 없으면 길이 0), durs: 길이(초)
   돌려주는 값: 영상마다 { off: 전체 시간에서 시작하는 초, rate, ok: 소리로 맞췄는지 }. 영상 안 시각 = (전체 시각 - off) * rate */
function syncAll(xs, durs, onP) {
  onP = onP || (() => {});
  const n = xs.length, ft = [];
  xs.forEach((x, i) => { ft.push(features(x)); onP(0.5 * (i + 1) / n); });
  const edges = [], lens = ft.map(f => f.n).sort((a, b) => b - a);
  if (n > 1) {
    const N = pow2(lens[0] + lens[1] + 1), sp = ft.map(f => f.n > FPS_F ? spectra(f, N) : null);
    let k = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (sp[i] && sp[j]) {
        const c = match(xs[i], xs[j], sp[i], sp[j], ft[i].n, ft[j].n, N);
        if (c) edges.push(Object.assign({ i, j }, c));
      }
      onP(0.5 + 0.4 * ++k / (n * (n - 1) / 2));
    }
  }
  edges.sort((p, q) => q.score * (0.2 + q.fine.agree) - p.score * (0.2 + p.fine.agree));
  const out = durs.map(() => null), order = durs.map((d, i) => i).sort((a, b) => durs[b] - durs[a]);
  const groups = [];
  for (const root of order) {
    if (out[root]) continue;
    const group = [root];
    out[root] = { off: 0, rate: 1, ok: false };
    for (let guard = 0; guard < n; guard++) {
      const e = edges.find(q => !!out[q.i] !== !!out[q.j]);
      if (!e) break;
      const fwd = !!out[e.i], p = fwd ? e.i : e.j, c = fwd ? e.j : e.i;
      /* 앞 영상 시각 = lag + 뒤 영상 시각 * (1 + slope). 거꾸로 이을 때는 뒤집음 */
      const f = e.fine, m = 1 + f.slope, lag = fwd ? f.lag : -f.lag / m, k = fwd ? m : 1 / m, P = out[p];
      out[c] = { off: P.off + lag / P.rate, rate: P.rate / k, ok: false, score: e.score, agree: f.agree };
      group.push(c);
    }
    const min = Math.min(...group.map(i => out[i].off));
    for (const i of group) out[i].off -= min;
    groups.push(group);
  }
  /* 가장 많이 이어진 묶음만 맞춘 것으로 봄 (같으면 긴 영상이 있는 묶음) */
  if (groups.length) for (const i of groups.sort((a, b) => b.length - a.length)[0]) out[i].ok = true;
  onP(1);
  return out;
}

if (typeof module !== 'undefined') module.exports = { syncAll, SR };
else if (typeof WorkerGlobalScope !== 'undefined') {
  self.onmessage = e => {
    try { self.postMessage({ res: syncAll(e.data.xs, e.data.durs, p => self.postMessage({ p })), xs: e.data.xs }, e.data.xs.map(x => x.buffer)); }
    catch (err) { self.postMessage({ err: String(err && err.message || err) }); }
  };
}
