/* 사진에서 캐릭터만 오려 냅니다. 모두 이 기기 안에서 합니다. */
export const TALL = 1000, PAD = 30;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const px = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
export async function load(file, max = 1600) {
  let im; try { im = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) {
    const url = URL.createObjectURL(file); im = new Image(); im.src = url; try { await im.decode(); } finally { URL.revokeObjectURL(url); }
  }
  const s = Math.min(1, max / Math.max(im.width, im.height)), c = mk(im.width * s, im.height * s);
  c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, c.width, c.height); if (im.close) im.close();
  return c;
}

/* 네모 흐리기(가로, 세로) */
function blur(a, w, h, r) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length);
  for (let y = 0; y < h; y++) { let s = 0, n = 0; for (let x = -r; x < w; x++) { if (x + r < w) { s += a[y * w + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[y * w + x - r - 1]; n--; } if (x >= 0) t[y * w + x] = s / n; } }
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = -r; y < h; y++) { if (y + r < h) { s += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; } if (y >= 0) o[y * w + x] = s / n; } }
  return o;
}
/* 흐릿한 사람 자리를 사진의 실제 경계에 맞춥니다(guided filter). */
function snapEdge(d, w, h, m, r, eps) {
  const g = new Float32Array(w * h), gg = new Float32Array(w * h), gm = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) { g[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; gg[i] = g[i] * g[i]; gm[i] = g[i] * m[i]; }
  const mg = blur(g, w, h, r), mm = blur(m, w, h, r), a = blur(gg, w, h, r), b = blur(gm, w, h, r);
  for (let i = 0; i < a.length; i++) { const v = a[i] - mg[i] * mg[i], c = b[i] - mg[i] * mm[i]; a[i] = c / (v + eps); b[i] = mm[i] - a[i] * mg[i]; }
  const ma = blur(a, w, h, r), mb = blur(b, w, h, r);
  for (let i = 0; i < g.length; i++) g[i] = ma[i] * g[i] + mb[i];
  return g;
}

const toLine = (x, y, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(x - a[0] - u * t, y - a[1] - v * t); };
function tidy(d, w, h, m, P) {
  const k = Math.min(1, 300 / Math.max(w, h)), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)), n = W * H, col = new Float32Array(n * 3), M = new Float32Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X0 = Math.floor(x / k), X1 = Math.min(w, Math.max(X0 + 1, Math.floor((x + 1) / k))), Y0 = Math.floor(y / k), Y1 = Math.min(h, Math.max(Y0 + 1, Math.floor((y + 1) / k))); let c = 0; const o = y * W + x; for (let v = Y0; v < Y1; v++) for (let u = X0; u < X1; u++) { const i = v * w + u; for (let q = 0; q < 3; q++) col[o * 3 + q] += d[i * 4 + q]; M[o] += m[i]; c++; } for (let q = 0; q < 3; q++) col[o * 3 + q] /= c; M[o] /= c; }
  /* 뼈대에서 얼마나 먼가 (1 = 몸 굵기만큼) */
  const p = i => [P[i][0] * k, P[i][1] * k], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], sh = mid(p(11), p(12)), hp = mid(p(23), p(24)), tor = Math.hypot(sh[0] - hp[0], sh[1] - hp[1]); if (tor < 6) return;
  const head = mid(p(7), p(8)), crown = [head[0] + (head[0] - sh[0]) * 0.35, head[1] + (head[1] - sh[1]) * 0.35], B = [[sh, hp, 0.5], [p(11), p(12), 0.3], [p(23), p(24), 0.36], [sh, head, 0.3], [head, crown, 0.42]];
  for (const s of [0, 1]) { const a = p(15 + s), e = p(13 + s); B.push([p(11 + s), e, 0.25], [e, a, 0.21], [a, [a[0] + (a[0] - e[0]) * 0.55, a[1] + (a[1] - e[1]) * 0.55], 0.2], [p(23 + s), p(25 + s), 0.32], [p(25 + s), p(27 + s), 0.24], [p(27 + s), p(31 + s), 0.2], [p(27 + s), p(29 + s), 0.2]); }
  const far = new Float32Array(n); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let b = 9; for (const [a, c, r] of B) b = Math.min(b, toLine(x, y, a, c) / (r * tor)); far[y * W + x] = b; }
  /* 몸과 배경의 색을 세어, 색만으로 어느 쪽에 가까운지 봅니다. */
  const N = 12, bin = i => { const f = q => Math.min(N - 1, (col[i * 3 + q] / 256) * N | 0); return (f(0) * N + f(1)) * N + f(2); }, hist = pick => { let a = new Float32Array(N ** 3), t = 0; for (let i = 0; i < n; i++) { const v = pick(i); if (v) { a[bin(i)] += v; t += v; } } for (let s = 0; s < 1; s++) { const b = a.slice(); for (let i = 0; i < a.length; i++) { const z = i % N, y = ((i / N) | 0) % N, x = (i / (N * N)) | 0; let v = a[i] * 2, c = 2; if (z) { v += a[i - 1]; c++; } if (z < N - 1) { v += a[i + 1]; c++; } if (y) { v += a[i - N]; c++; } if (y < N - 1) { v += a[i + N]; c++; } if (x) { v += a[i - N * N]; c++; } if (x < N - 1) { v += a[i + N * N]; c++; } b[i] = v / c; } a = b; } return i => a[bin(i)] / (t || 1) + 2e-4; };
  let F = M.slice();
  for (let round = 0; round < 2; round++) {
    const fg = hist(i => (F[i] > 0.6 && far[i] < 0.75 ? 1 : 0)), bg = hist(i => (F[i] < 0.2 || far[i] > 1.9 ? 1 : 0)), U = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = Math.max(0.04, Math.min(0.96, M[i])); U[i] = Math.log(a / (1 - a)) * 0.8 + Math.max(-3, Math.min(M[i] < 0.3 ? 0.4 + M[i] * 6 : 3, Math.log(fg(i) / bg(i)))) * 0.9 + (far[i] < 0.6 ? 1.2 * (1 - far[i] / 0.6) : far[i] > 1.1 ? -2.4 * Math.min(2, far[i] - 1.1) : 0); F[i] = 1 / (1 + Math.exp(-U[i])); }
    /* 색이 비슷한 이웃끼리는 같은 쪽으로 */
    const dif = (i, j) => Math.exp(-((col[i * 3] - col[j * 3]) ** 2 + (col[i * 3 + 1] - col[j * 3 + 1]) ** 2 + (col[i * 3 + 2] - col[j * 3 + 2]) ** 2) / 500);
    for (let t = 0; t < 30; t++) for (let i = 0; i < n; i++) { let v = U[i]; for (const j of around(i, W, H)) if (j >= 0) v += 1.5 * dif(i, j) * (F[j] * 2 - 1); F[i] = 1 / (1 + Math.exp(-v)); }
  }
  /* 처음부터 아주 분명했던 곳은 그대로 둡니다. */
  for (let i = 0; i < n; i++) { if (M[i] > 0.9 && far[i] < 1) F[i] = Math.max(F[i], M[i]); if (M[i] < 0.12 && far[i] > 0.45) F[i] = Math.min(F[i], M[i]); }
  /* 너무 많이 바뀌면(색이 배경과 거의 같은 사진) 처음 것을 그대로 씁니다. */
  let a = 0, b = 0; for (let i = 0; i < n; i++) { if (far[i] < 0.6 && M[i] > 0.5) { a++; if (F[i] > 0.5) b++; } } if (b < a * 0.8) return;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fx = Math.max(0, Math.min(W - 1.001, (x + 0.5) * k - 0.5)), fy = Math.max(0, Math.min(H - 1.001, (y + 0.5) * k - 0.5)), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, o = j * W + i; m[y * w + x] = (F[o] * (1 - u) + F[o + 1] * u) * (1 - v) + (F[o + W] * (1 - u) + F[o + W + 1] * u) * v; }
}
const around = (i, w, h) => { const x = i % w; return [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w < w * h ? i + w : -1]; };
/* 남은 덩어리마다 번호와 네모 자리 */
function lumps(w, h, seen) {
  const id = new Int32Array(w * h), box = [null];
  for (let s = 0; s < id.length; s++) { if (seen[s] || id[s]) continue; const k = box.length, b = { x0: w, x1: 0, y0: h, y1: 0 }, q = [s]; id[s] = k; box.push(b); while (q.length) { const i = q.pop(), x = i % w, y = (i / w) | 0; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; for (const j of around(i, w, h)) if (j >= 0 && !seen[j] && !id[j]) { id[j] = k; q.push(j); } } }
  return { id, box };
}
/* 몸에 둘러싸인 배경. 흰 배경에 흰 옷처럼 색이 겹칠 수 있어서, 흰 배경에서는 두 다리 사이(아래쪽 가운데의 길쭉한 곳)만 지웁니다. */
function pockets(d, w, h, mid, off, seen, step, { id, box }) {
  const n = w * h, vis = new Uint8Array(n), white = Math.min(...mid) > 232, vivid = Math.max(...mid) - Math.min(...mid) > 60;
  for (let s = 0; s < n; s++) {
    if (seen[s] || vis[s] || off(s) >= 7) continue; const c = [s], b = box[id[s]], H = b.y1 - b.y0; vis[s] = 1; let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let t = 0; t < c.length; t++) { const x = c[t] % w, y = (c[t] / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const j of around(c[t], w, h)) if (j >= 0 && !seen[j] && !vis[j] && off(j) < 7) { vis[j] = 1; c.push(j); } }
    const same = c.filter(i => off(i) < 4).length > c.length * 0.4; if (vivid ? c.length < 6 : c.length < H * H * (same && !white ? 0.0002 : 0.0008)) continue;
    const legs = y0 > b.y0 + H * 0.42 && y1 - y0 > (x1 - x0) * 1.4 && Math.abs((x0 + x1) / 2 - (b.x0 + b.x1) / 2) < H * 0.06;
    if (white ? !legs : y1 < b.y0 + H * 0.18 && !same && !vivid) continue;
    for (const i of c) seen[i] = 1; let on = c; for (let t = 0; t < step && on.length; t++) { const nx = []; for (const i of on) for (const j of around(i, w, h)) if (j >= 0 && !seen[j] && off(j) < 26) { seen[j] = 1; nx.push(j); } on = nx; }
  }
}
/* 발밑 그림자: 배경색이 서서히 어두워지는 곳을 그림 아래쪽에서만 따라가며 지웁니다. 신발처럼 색이 뚝 바뀌는 곳에서 멈춥니다. */
function floor(d, w, h, mid, seen, { id, box }) {
  const n = w * h, lum = mid[0] * 0.3 + mid[1] * 0.59 + mid[2] * 0.11; if (lum < 60) return;
  const low = i => { const b = box[id[i]]; return b && ((i / w) | 0) > b.y1 - (b.y1 - b.y0) * 0.14; };
  const L = i => (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / lum, /* 배경이 또렷한 색이면 어두워져도 색의 방향이 그대로 남습니다. */
    vivid = Math.max(...mid) - Math.min(...mid) > 60, tone = v => { const m = (v[0] + v[1] + v[2]) / 3, t = [v[0] - m, v[1] - m, v[2] - m], l = Math.hypot(...t) || 1; return [t[0] / l, t[1] / l, t[2] / l, l]; }, T = tone(mid),
    shade = i => { const k = L(i); if (k < 0.3 || k > 1.04) return false; if (vivid) { const t = tone([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]); return t[3] > T[3] * 0.2 && t[0] * T[0] + t[1] * T[1] + t[2] * T[2] > 0.96; } for (let c = 0; c < 3; c++) if (Math.abs(d[i * 4 + c] - mid[c] * k) > 9) return false; return true; };
  const q = []; for (let i = 0; i < n; i++) if (seen[i] && around(i, w, h).some(j => j >= 0 && !seen[j] && low(j))) q.push(i);
  while (q.length) { const i = q.pop(), l = L(i); for (const j of around(i, w, h)) if (j >= 0 && !seen[j] && low(j) && shade(j) && Math.abs(L(j) - l) < (vivid ? 0.2 : 0.035)) { seen[j] = 1; q.push(j); } }
}

/* 가장자리 다듬기. 그림과 배경이 섞인 점에서 배경색을 빼내어, 원래 색과 비치는 정도로 나눕니다.
   배경이 또렷한 색이고 캐릭터에 그 색이 없으면, 가장자리뿐 아니라 끈 사이나 귀덮개 안쪽에 남은 배경까지 색으로 가려 지웁니다. */
function edge(d, w, h, mid, seen) {
  const n = w * h, step = Math.max(2, Math.round(h / 300)), dep = new Uint8Array(n).fill(255); let q = [];
  for (let i = 0; i < n; i++) if (!seen[i] && around(i, w, h).some(j => j < 0 || seen[j])) { dep[i] = 0; q.push(i); }
  const deep = step * 4; for (let k = 0; k < q.length; k++) { const i = q[k]; if (dep[i] >= deep) continue; for (const j of around(i, w, h)) if (j >= 0 && !seen[j] && dep[j] === 255) { dep[j] = dep[i] + 1; q.push(j); } }
  const m3 = (mid[0] + mid[1] + mid[2]) / 3, T = mid.map(v => v - m3), C = Math.hypot(...T), key = i => { const a = d[i * 4], b = d[i * 4 + 1], c = d[i * 4 + 2], m = (a + b + c) / 3; return ((a - m) * T[0] + (b - m) * T[1] + (c - m) * T[2]) / (C * C || 1); };
  if (C > 60) {
    let inside = 0, own = 0; for (let i = 0; i < n; i++) if (!seen[i] && dep[i] === 255) { inside++; if (key(i) > 0.45) own++; }
    if (own < inside * 0.03) {
      const K = new Float32Array(n), near = new Float32Array(n); for (let i = 0; i < n; i++) if (!seen[i]) K[i] = key(i);
      /* 배경 기운이 뚜렷한 점과 그 둘레만 손봅니다. 고글 유리처럼 옅게 푸른 곳은 그대로 둡니다. */
      q = []; for (let i = 0; i < n; i++) if (!seen[i] && (K[i] > 0.4 || (dep[i] <= step && K[i] > 0.08))) { near[i] = 1; q.push(i); }
      for (let k = 0, end = q.length, t = 0; t < step; t++, end = q.length) for (; k < end; k++) for (const j of around(q[k], w, h)) if (j >= 0 && !seen[j] && !near[j] && K[j] > 0.08) { near[j] = 1; q.push(j); }
      /* 옷이 배경과 비슷한 계열일 수 있어, 바로 안쪽의 옷 색이 원래 띠는 만큼은 배경으로 보지 않습니다. */
      const own2 = new Float32Array(n).fill(-1), r = []; for (const i of q) for (const j of around(i, w, h)) if (j >= 0 && !seen[j] && !near[j]) { own2[i] = Math.max(0, K[j]); r.push(i); break; }
      for (let k = 0; k < r.length; k++) for (const j of around(r[k], w, h)) if (j >= 0 && near[j] && own2[j] < 0) { own2[j] = own2[r[k]]; r.push(j); }
      for (const i of q) {
        const f = Math.min(0.4, Math.max(0.04, own2[i])); if (K[i] < f + 0.05) continue;
        const a = Math.max(0, Math.min(1, 1 - (K[i] - f) / (0.94 - f))); if (a < 0.12) { d[i * 4 + 3] = 0; seen[i] = 1; continue; }
        for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.max(0, Math.min(255, (d[i * 4 + c] - (1 - a) * mid[c]) / a));
        d[i * 4 + 3] = Math.round(255 * Math.min(1, a * 1.15));
      }
      return;
    }
  }
  /* 연한 배경: 가장자리 점이 배경색과 안쪽 색 사이에 있을 때만 안쪽 색으로 바꿉니다. */
  const src = d.slice(0), far = step * 2;
  for (const i of q) {
    if (dep[i] > step) continue; const x = i % w, y = (i / w) | 0; let gx = 0, gy = 0; for (let b = -far; b <= far; b += 2) for (let a = -far; a <= far; a += 2) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h && !seen[Y * w + X]) { gx += a; gy += b; } }
    const g = Math.hypot(gx, gy); if (!g) continue; const j = Math.round(y + (gy / g) * (far + 1)) * w + Math.round(x + (gx / g) * (far + 1)); if (j < 0 || j >= n || seen[j]) continue;
    let uv = 0, uu = 0, vv = 0; for (let c = 0; c < 3; c++) { const u = src[j * 4 + c] - mid[c], v = src[i * 4 + c] - mid[c]; uv += u * v; uu += u * u; vv += v * v; } if (uu < 900) continue;
    const a = uv / uu; if (a > 0.95 || a < 0 || vv - a * a * uu > 400) continue;
    for (let c = 0; c < 3; c++) d[i * 4 + c] = src[j * 4 + c]; d[i * 4 + 3] = Math.round(255 * Math.min(1, a * 1.2));
  }
}

/* 오려 낸 그림과 그 안의 덩어리(인물)들. how: alpha 이미 투명, plain 한 가지 색 배경, person 사람, none 못 지움 */
export async function cut(src, getReader) {
  const w = src.width, h = src.height, im = px(src), d = im.data, n = w * h;
  let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 40) clear++;
  let how = 'none';
  if (clear > n * 0.04) how = 'alpha';
  else {
    const rim = []; for (let x = 0; x < w; x += 2) rim.push(x, (h - 1) * w + x); for (let y = 0; y < h; y += 2) rim.push(y * w, y * w + w - 1);
    const mid = [0, 1, 2].map(k => { const v = rim.map(i => d[i * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; });
    const off = i => Math.max(Math.abs(d[i * 4] - mid[0]), Math.abs(d[i * 4 + 1] - mid[1]), Math.abs(d[i * 4 + 2] - mid[2]));
    if (rim.filter(i => off(i) < 26).length > rim.length * 0.8) {
      how = 'plain';
      const seen = new Uint8Array(n), q = []; for (const i of rim) if (!seen[i] && off(i) < 26) { seen[i] = 1; q.push(i); }
      /* 배경이 고르면 그만큼 엄격하게: 연한 배경 앞의 흰 소매까지 지우지 않게 합니다. 남는 흐린 테두리는 몇 점만 더 벗깁니다. */
      const spread = rim.map(off).sort((a, b) => a - b)[Math.floor(rim.length * 0.97)], lim = Math.max(7, Math.min(26, spread * 1.5 + 5));
      while (q.length) { const i = q.pop(); for (const j of around(i, w, h)) if (j >= 0 && !seen[j] && off(j) < lim) { seen[j] = 1; q.push(j); } }
      if (lim < 26) { const step = Math.max(1, Math.round(h / 500)); let on = []; for (let i = 0; i < n; i++) if (seen[i] && around(i, w, h).some(j => j >= 0 && !seen[j])) on.push(i);
        for (let t = 0; t < step; t++) { const nx = []; for (const i of on) for (const j of around(i, w, h)) if (j >= 0 && !seen[j] && off(j) < 26) { seen[j] = 1; nx.push(j); } on = nx; } }
      const all = lumps(w, h, seen); pockets(d, w, h, mid, off, seen, lim < 26 ? Math.max(1, Math.round(h / 500)) : 1e9, all); floor(d, w, h, mid, seen, all);
      for (let i = 0; i < n; i++) if (seen[i]) d[i * 4 + 3] = 0;
      edge(d, w, h, mid, seen);
    } else {
      const rd = await getReader(), one = await rd.see(src);
      if (one.mask) {
        how = 'person';
        /* 사람 둘레만 다시 잘라 한 번 더 읽으면 가장자리가 또렷해집니다. */
        const M = one.mask; let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
        for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) if (M.a[y * M.w + x] > 0.5) { x0 = Math.min(x0, x / M.w); x1 = Math.max(x1, x / M.w); y0 = Math.min(y0, y / M.h); y1 = Math.max(y1, y / M.h); }
        const side = Math.max((x1 - x0) * w, (y1 - y0) * h) * 1.16, cx = ((x0 + x1) / 2) * w, cy = ((y0 + y1) / 2) * h, c = mk(Math.min(1024, side), Math.min(1024, side)), g = c.getContext('2d', { willReadFrequently: true });
        g.fillStyle = '#888'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, cx - side / 2, cy - side / 2, side, side, 0, 0, c.width, c.height);
        const two = await rd.see(c), T = two.mask || null, m = new Float32Array(n);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const A = T || M, u = T ? (x - cx + side / 2) / side : x / w, v = T ? (y - cy + side / 2) / side : y / h;
          if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
          const fx = Math.max(0, Math.min(A.w - 1.001, u * A.w - 0.5)), fy = Math.max(0, Math.min(A.h - 1.001, v * A.h - 0.5)), a = fx | 0, b = fy | 0, p = fx - a, r = fy - b, o = b * A.w + a;
          m[y * w + x] = (A.a[o] * (1 - p) + A.a[o + 1] * p) * (1 - r) + (A.a[o + A.w] * (1 - p) + A.a[o + A.w + 1] * p) * r;
        }
        /* 관절 자리(원래 그림의 점)와 색으로 한 번 더 가려냅니다. 뒷모습은 얼굴이 없어 배경까지 사람으로 볼 때가 많습니다. */
        const P = T && two.p ? two.p.map(a => [cx - side / 2 + a[0] * side, cy - side / 2 + a[1] * side]) : one.p ? one.p.map(a => [a[0] * w, a[1] * h]) : null;
        if (P) tidy(d, w, h, m, P);
        const f = snapEdge(d, w, h, m, Math.max(3, Math.round(side / 110)), 0.0006);
        for (let i = 0; i < n; i++) d[i * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, (f[i] - 0.38) / 0.24)));
      }
    }
  }
  const out = mk(w, h); out.getContext('2d').putImageData(im, 0, 0);
  return { how, figures: figures(out, src), whole: out };
}
/* 서로 떨어진 큰 덩어리마다 한 장씩 */
function figures(c, src) {
  const w = c.width, h = c.height, d = px(c).data, id = new Int32Array(w * h), list = [];
  for (let s = 0; s < id.length; s++) {
    if (id[s] || d[s * 4 + 3] < 128) continue;
    const k = list.length + 1, f = { k, n: 0, x0: w, y0: h, x1: 0, y1: 0 }, q = [s]; id[s] = k;
    while (q.length) { const i = q.pop(), x = i % w, y = (i / w) | 0; f.n++; if (x < f.x0) f.x0 = x; if (x > f.x1) f.x1 = x; if (y < f.y0) f.y0 = y; if (y > f.y1) f.y1 = y; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < id.length && !id[j] && d[j * 4 + 3] >= 128) { id[j] = k; q.push(j); } }
    list.push(f);
  }
  const big = Math.max(0, ...list.map(f => f.n)), tall = Math.max(0, ...list.filter(f => f.n > big * 0.12).map(f => f.y1 - f.y0));
  const keep = list.filter(f => f.n > big * 0.12 && f.y1 - f.y0 > tall * 0.45).sort((a, b) => a.x0 - b.x0);
  /* 나중에 배경을 다듬을 수 있게 둘레를 조금 넉넉히, 원래 사진도 같은 자리로 잘라 함께 둡니다. */
  return keep.map(f => {
    const m = Math.round((f.y1 - f.y0) * 0.08), X = Math.max(0, f.x0 - m), Y = Math.max(0, f.y0 - m), bw = Math.min(w, f.x1 + m + 1) - X, bh = Math.min(h, f.y1 + m + 1) - Y;
    const o = mk(bw, bh), g = o.getContext('2d', { willReadFrequently: true }), r = mk(bw, bh); g.drawImage(c, -X, -Y); r.getContext('2d').drawImage(src, -X, -Y);
    const im = g.getImageData(0, 0, bw, bh);
    /* 다른 덩어리는 지웁니다. 이 덩어리의 흐린 가장자리는 남깁니다. */
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const j = (y + Y) * w + x + X; if (id[j] !== f.k && im.data[(y * bw + x) * 4 + 3]) { let near = false; for (const q of [j - 1, j + 1, j - w, j + w]) if (id[q] === f.k) near = true; if (!near) im.data[(y * bw + x) * 4 + 3] = 0; } }
    g.putImageData(im, 0, 0); return { cut: o, src: r, top: f.y0, bottom: f.y1 };
  });
}
/* 키를 똑같이 맞춘 그림(높이 TALL, 둘레 여백 PAD) */
export function fit(c) {
  const d = px(c).data, w = c.width, h = c.height; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 127) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const s = TALL / (y1 - y0 + 1), o = mk((x1 - x0 + 1) * s + PAD * 2, TALL + PAD * 2), g = o.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, PAD, PAD, (x1 - x0 + 1) * s, TALL); return o;
}

/* 옆모습이 그림의 왼쪽을 보는지. 사람이면 코와 귀로 알아내고, 모르면 null */
export async function facing(c, rd) {
  const o = mk(Math.max(c.width, c.height), c.height), g = o.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#cfcfca'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, (o.width - c.width) / 2, 0);
  let p = null; try { p = (await rd.see(o)).p; } catch (e) { console.warn(e); }
  /* 사람으로 못 읽으면 신발코가 나온 쪽을 봅니다. */
  if (!p) { const w = c.width, h = c.height, a = px(c).data, mean = (y0, y1) => { let s = 0, n = 0; for (let y = Math.round(y0); y < y1; y += 2) for (let x = 0; x < w; x += 2) if (a[(y * w + x) * 4 + 3] > 127) { s += x; n++; } return n ? s / n : 0; }, T = h - PAD * 2, e = mean(h - PAD - T * 0.035, h - PAD) - mean(h - PAD - T * 0.16, h - PAD - T * 0.1); return Math.abs(e) < T * 0.012 ? null : e < 0; }
  const d = p[0][0] - (p[7][0] + p[8][0]) / 2; return Math.abs(d) < 0.008 ? null : d < 0;
}

/* 바깥을 두른 굵은 선을 안쪽 색으로 덮은 작은 그림. 몸을 알아볼 때만 씁니다. */
function unline(src) {
  const H = 640, k = H / src.height, W = Math.round(src.width * k), c = mk(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, W, H);
  const I = g.getImageData(0, 0, W, H), D = I.data, N = W * H, d = new Int16Array(N).fill(99), R = 7, near = i => [i - 1, i + 1, i - W, i + W]; let q = []; for (let i = 0; i < N; i++) if (D[i * 4 + 3] < 200) { d[i] = 0; q.push(i); }
  for (let r = 1; r <= R && q.length; r++) { const n = []; for (const i of q) for (const j of near(i)) if (j >= 0 && j < N && d[j] === 99) { d[j] = r; n.push(j); } q = n; }
  for (let r = R - 1; r > 0; r--) for (let i = 0; i < N; i++) if (d[i] === r) { let n = 0, s = [0, 0, 0]; for (const j of near(i)) if (j >= 0 && j < N && d[j] > r) { n++; for (let e = 0; e < 3; e++) s[e] += D[j * 4 + e]; } if (n) { for (let e = 0; e < 3; e++) D[i * 4 + e] = s[e] / n; } }
  g.putImageData(I, 0, 0); return c;
}
/* ---------- 관절 자리 ---------- */
export const JOINTS = [['neck', '목'], ['lSh', '어깨'], ['lEl', '팔꿈치'], ['lWr', '손목'], ['rSh', '어깨'], ['rEl', '팔꿈치'], ['rWr', '손목'], ['lHip', '다리 시작'], ['lKn', '무릎'], ['lAn', '발목'], ['rHip', '다리 시작'], ['rKn', '무릎'], ['rAn', '발목']];
/* l 은 캐릭터의 왼쪽(그림에서는 오른쪽) */
/* behind: 뒷모습. 이때 l 은 그림에서도 왼쪽입니다. */
export async function joints(front, rd, behind = false) {
  const w = front.width, h = front.height;
  const d = px(front).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[((y | 0) * w + (x | 0)) * 4 + 3] > 127;
  /* 윤곽만 보고 잡은 자리와 크게 다르면 잘못 본 것으로 칩니다. */
  const guess = outline(w, h, on), swap = at => Object.fromEntries(Object.entries(at).map(([n, p]) => [n[0] === 'l' ? 'r' + n.slice(1) : n[0] === 'r' ? 'l' + n.slice(1) : n, p])), ref = guess.found ? (behind ? swap(guess.at) : guess.at) : null;
  /* 그대로 못 알아보면 둘레를 넓혀 보고, 그래도 안 되면 굵은 테두리를 지운 그림으로 다시 봅니다. */
  let soft = null; for (const [pad, plain] of rd ? [[1, 0], [1.3, 0], [1.3, 1], [1, 1], [1.6, 1]] : []) {
    const S = Math.max(w, h) * pad, c = mk(pad > 1 ? S : Math.max(w, h), pad > 1 ? S : h), g = c.getContext('2d', { willReadFrequently: true }), dx = (c.width - w) / 2, dy = (c.height - h) / 2;
    g.fillStyle = '#cfcfca'; g.fillRect(0, 0, c.width, c.height); g.drawImage(plain ? soft || (soft = unline(front)) : front, dx, dy, w, h);
    let p = null; try { p = (await rd.see(c)).p; } catch (e) { console.warn(e); } if (!p) continue;
    if (behind && p[11][0] > p[12][0]) p = [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 18, 17, 20, 19, 22, 21, 24, 23, 26, 25, 28, 27, 30, 29, 32, 31].map(i => p[i]);
    const q = i => [p[i][0] * c.width - dx, p[i][1] * c.height - dy], sh = [q(11), q(12)], hp = [q(23), q(24)], body = (hp[0][1] + hp[1][1] - sh[0][1] - sh[1][1]) / 2;
    const all = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].map(q);
    /* 점이 거의 다 그림 안에 있고 위아래 순서가 맞을 때만 믿습니다. */
    /* 어깨나 골반이 한 점에 몰렸거나 비스듬하면 잘못 본 것입니다. */
    const fine = (a, b, m) => Math.abs(a[0] - b[0]) > h * m && Math.abs(a[1] - b[1]) < Math.abs(a[0] - b[0]) * 0.7, sg = Math.sign(sh[0][0] - sh[1][0]); if (!fine(sh[0], sh[1], 0.06) || !fine(hp[0], hp[1], 0.03) || (hp[0][0] - hp[1][0]) * sg < 0 || (q(27)[0] - q(28)[0]) * sg < 0) continue;
    if (all.filter(a => on(a[0], a[1])).length >= 10 && body > h * 0.12 && (behind ? sh[0][0] < sh[1][0] : sh[0][0] > sh[1][0]) && q(27)[1] > q(25)[1] && q(25)[1] > hp[0][1] && Math.min(q(27)[1], q(28)[1]) > h * 0.72) {
      const chin = (q(9)[1] + q(10)[1]) / 2, sy = (sh[0][1] + sh[1][1]) / 2;
      const o = { neck: [(sh[0][0] + sh[1][0]) / 2, sy - (sy - chin) * 0.45], lSh: sh[0], rSh: sh[1], lEl: q(13), rEl: q(14), lWr: q(15), rWr: q(16), lHip: hp[0], rHip: hp[1], lKn: q(25), rKn: q(26), lAn: q(27), rAn: q(28) };
      /* 무릎과 발목이 두 다리 사이의 빈 곳이나 가장자리에 찍히면 그 다리의 한가운데로 옮깁니다. */
      const T = h - PAD * 2, mx = (hp[0][0] + hp[1][0]) / 2;
      for (const j of ['Kn', 'An']) {
        const legs = ['l', 'r'].map(s => { const y = Math.round(o[s + j][1]), run = []; let b = -1; for (let x = 0; x <= w; x++) { const v = on(x, y); if (v && b < 0) b = x; if (!v && b >= 0) { if (x - b > T * 0.015) run.push([b, x]); b = -1; } } return run.sort((p, q) => Math.abs((p[0] + p[1]) / 2 - mx) - Math.abs((q[0] + q[1]) / 2 - mx)).slice(0, 2).sort((p, q) => p[0] - q[0]); });
        if (legs.some(r => r.length < 2)) continue; const first = o['l' + j][0] < o['r' + j][0] ? 0 : 1;
        ['l', 'r'].forEach((s, i) => { const [a, b] = legs[i][i ? 1 - first : first], x = o[s + j][0], q = (b - a) * 0.3; if (x < a + q || x > b - q) o[s + j] = [(a + b) / 2, o[s + j][1]]; });
      }
      if (ref && ['lSh', 'rSh', 'lWr', 'rWr'].some(n => Math.hypot(o[n][0] - ref[n][0], o[n][1] - ref[n][1]) > h * 0.13)) continue;
      return { at: o, found: true };
    }
  }
  if (behind) return ref && { at: ref, found: true };
  return guess;
}
/* 그림의 윤곽으로 관절을 잡습니다. on(x, y): 그림이 있는 곳 */
function outline(w, h, on) {
  /* 못 찾으면(동물, 머리가 큰 캐릭터) 윤곽으로 어림합니다. */
  const T = h - PAD * 2, row = y => { let a = -1, b = -1, m = w / 2, best = 0, s = -1; for (let x = 0; x <= w; x++) { const v = x < w && on(x, y); if (v && s < 0) s = x; if (!v && s >= 0) { if (x - s > best && s <= m + w * 0.12 && x >= m - w * 0.12) { best = x - s; a = s; b = x; } s = -1; } } return [a, b]; };
  let ny = PAD + T * 0.2, low = 1e9;
  const wide = []; for (let y = PAD; y < h - PAD; y += 4) { const r = row(y); wide.push([y, r[1] - r[0], (r[0] + r[1]) / 2]); }
  /* 두 다리로 갈라지는 곳부터는 목을 찾지 않습니다. */
  const legs = y => { const l = []; let s = -1; for (let x = Math.round(w * 0.2); x <= w * 0.8; x++) { const v = on(x, y); if (v && s < 0) s = x; if (!v && s >= 0) { l.push(x - s); s = -1; } } if (s >= 0) l.push(w * 0.8 - s); const b = l.filter(v => v > T * 0.02).sort((a, c) => c - a); return b.length === 2 && b[1] > b[0] * 0.6; };
  let fork = 1; for (let y = h - PAD * 2; y > PAD + T * 0.4; y -= 4) if (legs(y)) fork = (y - PAD) / T; else if (fork < 1 && fork - (y - PAD) / T > 0.03) break;
  for (const [y, v] of wide) { const u = (y - PAD) / T; if (u < 0.14 || u > Math.min(0.62, fork < 1 ? fork - 0.12 : 1)) continue; const above = Math.max(...wide.filter(z => z[0] < y).map(z => z[1])); const sc = v / above + Math.abs(u - 0.35) * 0.15; if (v > 0 && sc < low) { low = sc; ny = y; } }
  const nr = row(ny), nx = (nr[0] + nr[1]) / 2, rest = h - PAD - ny, half = Math.min(nr[1] - nr[0], T * 0.3) / 2, sy = ny + rest * 0.1, hy = ny + rest * 0.6, an = h - PAD - rest * 0.08, br = row(sy), wide2 = Math.min((br[1] - br[0]) / 2, T * 0.24);
  const far = s => { let best = [nx + s * half * 1.6, ny + rest * 0.4], m = 0; for (let y = ny - rest * 0.5; y < hy; y += 3) for (let x = nx; x > 0 && x < w; x += s * 3) if (on(x, y) && Math.abs(x - nx) + (y > ny ? (y - ny) * 0.35 : 0) > m && y > ny - rest * 0.3) { m = Math.abs(x - nx) + (y > ny ? (y - ny) * 0.35 : 0); best = [x, y]; } return best; };
  const o = { neck: [nx, ny] };
  for (const [k, s] of [['l', 1], ['r', -1]]) {
    let f = far(s);
    /* 팔을 내린 그림이면, 가장 불룩한 곳에서 아래로 내려가 윤곽이 안으로 꺾이는 곳이 손끝입니다. */
    if (f[1] > sy) { let y = f[1]; const edge = q => { const r = row(q); return s > 0 ? r[1] - nx : nx - r[0]; }, m = edge(f[1]); while (y < hy + rest * 0.2 && edge(y) > m - T * 0.045) y += 3; f = [f[0] - s * T * 0.035, Math.max(f[1], y - T * 0.02)]; }
    const S = [nx + s * Math.max(half * 0.72, wide2 * 0.66), sy], W = [S[0] + (f[0] - S[0]) * 0.74, S[1] + (f[1] - S[1]) * 0.74], x = nx + s * half * 0.45;
    Object.assign(o, { [k + 'Sh']: S, [k + 'El']: [(S[0] + W[0]) / 2, (S[1] + W[1]) / 2], [k + 'Wr']: W, [k + 'Hip']: [x, hy], [k + 'Kn']: [x, (hy + an) / 2], [k + 'An']: [x, an] });
  }
  /* 다리가 갈라져 보이면 두 다리 한가운데에 맞춥니다. */
  if (fork < 1 && fork > (ny - PAD) / T + 0.12) {
    const cen = y => { const l = []; let s = -1; for (let x = Math.round(w * 0.2); x <= w * 0.8; x++) { const v = on(x, y); if (v && s < 0) s = x; if (!v && s >= 0) { l.push([x - s, (x + s) / 2]); s = -1; } } return l.sort((a, b) => b[0] - a[0]).slice(0, 2).map(v => v[1]).sort((a, b) => a - b); }, top = PAD + T * fork, H = Math.max(ny + rest * 0.3, top - T * 0.05), k = (top + an) / 2;
    const up = cen(top + 6), md = cen(k), lo = cen(an - T * 0.05);
    if (up.length === 2) for (const [n, i] of [['r', 0], ['l', 1]]) { o[n + 'Hip'] = [up[i], H]; o[n + 'Kn'] = [(md.length === 2 ? md : up)[i], (H + an) / 2]; o[n + 'An'] = [(lo.length === 2 ? lo : up)[i], an]; }
  }
  /* 팔을 옆으로 벌린 그림이면, 손끝에서 몸통까지 팔의 한가운데를 따라가 어깨와 손목을 잡습니다. */
  const reach = s => {
    const y0 = Math.round(ny - T * 0.04), y1 = Math.round(Math.min(h - PAD, hy + rest * 0.12)), runs = x => { const l = []; let b = -1; for (let y = y0; y <= y1; y++) { const v = y < y1 && on(x, y); if (v && b < 0) b = y; if (!v && b >= 0) { if (y - b > 2) l.push([b, y]); b = -1; } } return l; };
    let x = s > 0 ? w - 1 : 0, r = []; while (x > 0 && x < w - 1 ? (x - nx) * s > 0 : true) { r = runs(Math.round(x)); if (r.length) break; x -= s * 2; if ((x - nx) * s <= 0) return null; }
    const tip = x, path = []; let cur = [r[0][0], r.at(-1)[1]];
    for (; (x - nx) * s > half * 0.3; x -= s * 2) {
      const l = runs(Math.round(x)).filter(q => q[1] > cur[0] - T * 0.02 && q[0] < cur[1] + T * 0.02); if (!l.length) break; const e = [l[0][0], l.at(-1)[1]], old = path.at(-8);
      /* 아래쪽이 갑자기 내려가면 겨드랑이를 지나 몸통에 닿은 것입니다. */
      if (path.length > 14 && old && e[1] - old[2] > T * 0.05 && e[1] - e[0] > (old[2] - old[1]) * 1.3) { path.length -= 6; break; } path.push([x, ...e]); cur = e;
    }
    const q = path.slice(-Math.max(6, path.length >> 1)), root = path.at(-1); if (path.length < 20 || Math.abs(tip - root[0]) < T * 0.12) return null;
    const mid = p => (p[1] + p[2]) / 2, n = q.length, ax = q.reduce((t, p) => t + p[0], 0) / n, ay = q.reduce((t, p) => t + mid(p), 0) / n, k = q.reduce((t, p) => t + (p[0] - ax) * (mid(p) - ay), 0) / q.reduce((t, p) => t + (p[0] - ax) ** 2, 0), at = X => [X, ay + (X - ax) * k], wide = (root[2] - root[1]) / Math.hypot(1, k);
    const S = at(root[0] - s * wide * 0.3), tipY = path.slice(0, 12).reduce((t, p) => t + mid(p), 0) / Math.min(12, path.length), W = [S[0] + (tip - S[0]) * 0.74, S[1] + (tipY - S[1]) * 0.74]; return on(...S) && on(...W) ? { S, W } : null;
  };
  const both = ['l', 'r'].map((k, i) => { const a = reach(i ? -1 : 1); if (a) Object.assign(o, { [k + 'Sh']: a.S, [k + 'El']: [(a.S[0] + a.W[0]) / 2, (a.S[1] + a.W[1]) / 2], [k + 'Wr']: a.W }); return a; });
  if (both[0] && both[1]) { const y = (both[0].S[1] + both[1].S[1]) / 2; if (o.neck[1] > y - T * 0.03) o.neck = [o.neck[0], y - T * 0.05]; }
  return { at: o, found: !!(both[0] && both[1] && fork < 1 && Math.abs(both[0].S[1] - both[1].S[1]) < T * 0.05) };
}
