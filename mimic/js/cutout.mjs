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
      while (q.length) { const i = q.pop(), x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j] && off(j) < 26) { seen[j] = 1; q.push(j); } }
      for (let i = 0; i < n; i++) if (seen[i]) d[i * 4 + 3] = 0;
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
        const f = snapEdge(d, w, h, m, Math.max(3, Math.round(side / 110)), 0.0006);
        for (let i = 0; i < n; i++) d[i * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, (f[i] - 0.38) / 0.24)));
      }
    }
  }
  const out = mk(w, h); out.getContext('2d').putImageData(im, 0, 0);
  return { how, figures: figures(out, src) };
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
    g.putImageData(im, 0, 0); return { cut: o, src: r };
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
  if (!p) return null; const d = p[0][0] - (p[7][0] + p[8][0]) / 2; return Math.abs(d) < 0.008 ? null : d < 0;
}

/* ---------- 관절 자리 ---------- */
export const JOINTS = [['neck', '목'], ['lSh', '어깨'], ['lEl', '팔꿈치'], ['lWr', '손목'], ['rSh', '어깨'], ['rEl', '팔꿈치'], ['rWr', '손목'], ['lHip', '다리 시작'], ['lKn', '무릎'], ['lAn', '발목'], ['rHip', '다리 시작'], ['rKn', '무릎'], ['rAn', '발목']];
/* l 은 캐릭터의 왼쪽(그림에서는 오른쪽) */
export async function joints(front, rd) {
  const w = front.width, h = front.height, c = mk(Math.max(w, h), h), g = c.getContext('2d', { willReadFrequently: true }), dx = (c.width - w) / 2;
  g.fillStyle = '#cfcfca'; g.fillRect(0, 0, c.width, c.height); g.drawImage(front, dx, 0);
  let p = null; try { p = rd && (await rd.see(c)).p; } catch (e) { console.warn(e); }
  const d = px(front).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[((y | 0) * w + (x | 0)) * 4 + 3] > 127;
  if (p) {
    const q = i => [p[i][0] * c.width - dx, p[i][1] * c.height], sh = [q(11), q(12)], hp = [q(23), q(24)], body = (hp[0][1] + hp[1][1] - sh[0][1] - sh[1][1]) / 2;
    const all = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].map(q);
    /* 점이 거의 다 그림 안에 있고 위아래 순서가 맞을 때만 믿습니다. */
    if (all.filter(a => on(a[0], a[1])).length >= 10 && body > h * 0.12 && sh[0][0] > sh[1][0] && q(27)[1] > q(25)[1] && q(25)[1] > hp[0][1]) {
      const chin = (q(9)[1] + q(10)[1]) / 2, sy = (sh[0][1] + sh[1][1]) / 2;
      const o = { neck: [(sh[0][0] + sh[1][0]) / 2, sy - (sy - chin) * 0.45], lSh: sh[0], rSh: sh[1], lEl: q(13), rEl: q(14), lWr: q(15), rWr: q(16), lHip: hp[0], rHip: hp[1], lKn: q(25), rKn: q(26), lAn: q(27), rAn: q(28) };
      return { at: o, found: true };
    }
  }
  /* 못 찾으면(동물, 머리가 큰 캐릭터) 윤곽으로 어림합니다. */
  const T = h - PAD * 2, row = y => { let a = -1, b = -1, m = w / 2, best = 0, s = -1; for (let x = 0; x <= w; x++) { const v = x < w && on(x, y); if (v && s < 0) s = x; if (!v && s >= 0) { if (x - s > best && s <= m + w * 0.12 && x >= m - w * 0.12) { best = x - s; a = s; b = x; } s = -1; } } return [a, b]; };
  let ny = PAD + T * 0.2, low = 1e9;
  const wide = []; for (let y = PAD; y < h - PAD; y += 4) { const r = row(y); wide.push([y, r[1] - r[0], (r[0] + r[1]) / 2]); }
  for (const [y, v] of wide) { const u = (y - PAD) / T; if (u < 0.14 || u > 0.62) continue; const above = Math.max(...wide.filter(z => z[0] < y).map(z => z[1])); const sc = v / above + Math.abs(u - 0.35) * 0.15; if (v > 0 && sc < low) { low = sc; ny = y; } }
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
  return { at: o, found: false };
}
