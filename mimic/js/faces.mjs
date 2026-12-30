/* 표정: 한 줄로 그려진 얼굴 여섯을 앞모습의 얼굴 자리에 맞춰 놓고, 눈과 입을 따로 바꿔 끼웁니다. */
export const FACES = ['기본', '눈 감기', '웃음', '놀람', '슬픔', '화남'];
const CELL = 384, mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }, ctx = c => c.getContext('2d', { willReadFrequently: true });
const ramp = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* 그림이 찬 자리: 맨 위, 아래, 가운데 x */
function extent(c) {
  const k = Math.min(1, 200 / c.height), s = mk(c.width * k, 200 * Math.min(1, c.height / 200)), g = ctx(s); g.drawImage(c, 0, 0, s.width, s.height); const d = g.getImageData(0, 0, s.width, s.height).data; let y0 = -1, y1 = 0; const row = [];
  for (let y = 0; y < s.height; y++) { let a = -1, b = -1; for (let x = 0; x < s.width; x++) if (d[(y * s.width + x) * 4 + 3] > 127) { if (a < 0) a = x; b = x; } row.push([a, b]); if (a >= 0 && b - a > 2) { if (y0 < 0) y0 = y; y1 = y; } }
  return { top: y0 / k, bot: (y1 + 1) / k, mid: (from, to) => { const v = []; for (let y = Math.max(0, Math.floor(from * k)); y < Math.min(s.height, to * k); y++) if (row[y][0] >= 0) v.push((row[y][0] + row[y][1]) / 2); v.sort((a, b) => a - b); return (v.length ? v[v.length >> 1] : s.width / 2) / k; } };
}
/* 정사각형 자리(x, y, 한 변 s)를 n 점으로 떠냅니다. */
function grab(c, x, y, s, n) { const o = mk(n, n), g = ctx(o); g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); g.imageSmoothingQuality = 'high'; const k = n / s; g.drawImage(c, -x * k, -y * k, c.width * k, c.height * k); return o; }
const read = c => ctx(c).getImageData(0, 0, c.width, c.height).data;
const wrap = n => { const w = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = ((x + 0.5) / n - 0.5) / 0.36, v = ((y + 0.5) / n - 0.56) / 0.36; w[y * n + x] = 1 - ramp(0.7, 1.15, Math.hypot(u, v)); } return w; };
/* 두 그림이 얼마나 닮았는지(0 이 가장 닮음). 밝기와 색의 전체 차이는 빼고 봅니다. */
function gap(A, B, w, n, ox, oy, m, loose) {
  let s = 0; const N = w.length;
  if (loose) { let k = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, W = w[i]; if (W < 0.05) continue; const j = ((y + oy) * m + x + ox) * 4; let e = 0; for (let c = 0; c < 3; c++) e += Math.abs(A[i * 4 + c] - B[j + c]); s += W * Math.min(e, 90); k += W; } return s / k / 90; }
  for (let c = 0; c < 3; c++) { let a = 0, b = 0, aa = 0, bb = 0, ab = 0, k = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const W = w[y * n + x]; if (W < 0.05) continue; const p = A[(y * n + x) * 4 + c], q = B[((y + oy) * m + x + ox) * 4 + c]; k += W; a += W * p; b += W * q; aa += W * p * p; bb += W * q * q; ab += W * p * q; } s += 1 - (ab / k - (a / k) * (b / k)) / Math.sqrt(Math.max(1, aa / k - (a / k) ** 2) * Math.max(1, bb / k - (b / k) ** 2)); }
  return s / 3;
}
/* T(본 그림, 정사각형)에 가장 잘 맞는 자리를 c 에서 찾습니다. */
function seek(T, c, g, spans, loose) {
  let best = { ...g, e: 9 };
  for (const [n, scales, step, reach] of spans) {
    const A = read(grab(T, 0, 0, T.width, n)), w = wrap(n), from = { ...best }; best.e = 9;
    for (let k = -scales; k <= scales; k++) {
      const s = from.s * (1 + step) ** k, u = s / n, m = n + reach * 2, cx = from.x + from.s / 2, cy = from.y + from.s * 0.56, x0 = cx - s / 2, y0 = cy - s * 0.56, B = read(grab(c, x0 - reach * u, y0 - reach * u, m * u, m));
      for (let oy = 0; oy <= reach * 2; oy++) for (let ox = 0; ox <= reach * 2; ox++) { const e = gap(A, B, w, n, ox, oy, m, loose); if (e < best.e) best = { e, s, x: x0 + (ox - reach) * u, y: y0 + (oy - reach) * u }; }
    }
  }
  return best;
}
const rest = () => new Promise(ok => setTimeout(ok, 0));

/* front: 앞모습 그림, neck: 목 자리 [x, y], list: 얼굴 그림 여섯. 못 맞추면 null */
export async function fitFaces(front, neck, list) {
  const E = extent(front), H = neck[1] - E.top; if (H < 20 || list.length !== 6) return null;
  const S = H * 1.3, X = E.mid(E.top + H * 0.3, neck[1] - H * 0.1) - S / 2, Y = E.top + H * 0.56 - S * 0.56, T = grab(front, X, Y, S, 192), at = [], ext = list.map(extent);
  /* 기본 얼굴: 머리만 있는지 가슴까지 있는지 모르므로 여러 크기로 대 봅니다. */
  { const e = ext[0], h = e.bot - e.top; let top = null; for (const r of [1, 1.22, 1.5, 1.85, 2.25]) { const s = (h / r) * 1.3, hh = h / r, g = { s, x: e.mid(e.top + hh * 0.3, e.top + hh * 0.9) - s / 2, y: e.top + hh * 0.56 - s * 0.56 }, f = seek(T, list[0], g, [[40, 2, 0.05, 6]]); if (!top || f.e < top.e) top = f; await rest(); }
    at.push(seek(T, list[0], top, [[64, 3, 0.02, 4], [128, 2, 0.008, 3]])); if (at[0].e > 0.45) return null; }
  const N = grab(list[0], at[0].x, at[0].y, at[0].s, 256), rel = { s: at[0].s, x: at[0].x - ext[0].mid(ext[0].top, ext[0].top + at[0].s * 0.6), y: at[0].y - ext[0].top };
  for (let i = 1; i < 6; i++) { await rest(); const g = { s: rel.s, x: rel.x + ext[i].mid(ext[i].top, ext[i].top + rel.s * 0.6), y: rel.y + ext[i].top }; at.push(seek(N, list[i], g, [[40, 3, 0.03, 5], [80, 2, 0.012, 3], [160, 2, 0.005, 2]], true)); }
  const cells = at.map((a, i) => grab(list[i], a.x, a.y, a.s, CELL)), n = 96, small = cells.map(c => read(grab(c, 0, 0, CELL, n))), W = wrap(n);
  const diff = (i, y0) => { let k = 0, sx = 0, sy = 0; const v = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const j = y * n + x; if (W[j] < 0.4 || y / n < y0) continue; const e = Math.abs(small[i][j * 4] - small[0][j * 4]) + Math.abs(small[i][j * 4 + 1] - small[0][j * 4 + 1]) + Math.abs(small[i][j * 4 + 2] - small[0][j * 4 + 2]); if (e > 60) v.push([e - 40, x / n, y / n]); } for (const [e, x, y] of v) { k += e; sx += e * x; sy += e * y; } sx /= k; sy /= k; let q = 0; for (const [e, x] of v) q += e * (x - sx) ** 2; return k > 200 ? { x: sx, y: sy, w: Math.sqrt(q / k) } : null; };
  /* 눈 자리는 눈 감은 얼굴이 기본 얼굴과 다른 곳, 입 자리는 웃음과 놀람이 다른 곳 */
  const eye = diff(1, 0.3) || { x: 0.5, y: 0.58, w: 0.13 }, m1 = diff(2, eye.y + 0.1), m2 = diff(3, eye.y + 0.1), ms = [m1, m2].filter(Boolean), mouth = ms.length ? { x: ms.reduce((a, m) => a + m.x, 0) / ms.length, y: ms.reduce((a, m) => a + m.y, 0) / ms.length } : { x: eye.x, y: eye.y + 0.19 };
  const G = Math.max(0.1, Math.min(0.32, mouth.y - eye.y)), ew = Math.max(0.12, Math.min(0.27, eye.w * 2.1)), cx = Math.abs(eye.x - mouth.x) < 0.06 ? (eye.x + mouth.x) / 2 : 0.5;
  /* 얼굴빛을 앞모습에 맞춥니다: 눈과 입 사이 볼 */
  const F = read(grab(front, X, Y, S, n)), gain = small.map(d => { const a = [0, 0, 0], b = [0, 0, 0]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = y / n, u = Math.abs(x / n - cx); if (v < eye.y + G * 0.35 || v > mouth.y - G * 0.25 || u > ew * 0.8) continue; const j = (y * n + x) * 4; for (let c = 0; c < 3; c++) { a[c] += F[j + c]; b[c] += d[j + c]; } } return a.map((v, c) => Math.max(0.75, Math.min(1.3, v / (b[c] || 1)))); });
  const map = mk(CELL * 3, CELL * 2), mg = ctx(map); cells.forEach((c, i) => { const g = ctx(c), im = g.getImageData(0, 0, CELL, CELL), d = im.data; for (let j = 0; j < d.length; j += 4) for (let k = 0; k < 3; k++) d[j + k] *= gain[i][k]; g.putImageData(im, 0, 0); mg.drawImage(c, (i % 3) * CELL, ((i / 3) | 0) * CELL); });
  /* 바꿔 끼울 자리: 빨강 눈, 초록 입, 파랑 얼굴 */
  const M = 192, mask = mk(M, M), kg = ctx(mask), im = kg.createImageData(M, M), al = ctx(mk(M, M)), k = M / S; al.drawImage(front, -X * k, -Y * k, front.width * k, front.height * k); const A = al.getImageData(0, 0, M, M).data;
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const u = (x + 0.5) / M, v = (y + 0.5) / M, i = (y * M + x) * 4, oval = (px, py, w, h, p) => 1 - ramp(0.72, 1, (Math.abs((u - px) / w) ** p + Math.abs((v - py) / h) ** p) ** (1 / p)), solid = A[i + 3] / 255;
    const e = oval(cx, eye.y - G * 0.2, ew * 1.2, G * 0.72, 3), m = oval(cx, mouth.y + G * 0.02, Math.max(ew * 0.8, G * 0.9), G * 0.55, 2.5), f = Math.max(e, m, oval(cx, eye.y + G * 0.45, ew * 1.05, G * 1.05, 2.4));
    im.data[i] = 255 * e * solid; im.data[i + 1] = 255 * m * solid; im.data[i + 2] = 255 * f * solid; im.data[i + 3] = 255;
  }
  kg.putImageData(im, 0, 0);
  return { map, mask, box: [X, Y, S], size: [front.width, front.height], miss: at.map(a => +a.e.toFixed(3)), eye, mouth };
}

/* 영상에서 읽은 얼굴 값으로 눈과 입을 고릅니다. 장면마다 [눈 앞것, 눈 지금, 눈 바뀐 장면, 입 앞것, 입 지금, 입 바뀐 장면] */
const seen = new WeakMap();
export function faceTrack(clip) {
  if (seen.has(clip.face)) return seen.get(clip.face);
  const n = clip.n, F = Math.round(clip.face.length / n), at = (i, c) => { if (c >= F) return 0; let s = 0, k = 0; for (let j = Math.max(0, i - 1); j <= Math.min(n - 1, i + 1); j++) { s += clip.face[j * F + c]; k++; } return s / k; };
  let some = 0; for (let i = 0; i < n; i++) some = Math.max(some, clip.face[i * F], clip.face[i * F + 1]);
  const eyes = [], lips = [];
  for (let i = 0; i < n; i++) {
    const shut = (at(i, 0) + at(i, 1)) / 2, jaw = at(i, 2), joy = (at(i, 3) + at(i, 4)) / 2, up = at(i, 5), down = at(i, 6), sad = at(i, 7), wide = at(i, 8), t = (i / clip.fps) % 3.4;
    /* 얼굴을 못 읽은 영상에서는 가끔 눈만 깜박입니다. */
    eyes.push(some < 0.25 ? (t > 2.9 && t < 3.05 ? 1 : 0) : shut > 0.5 ? 1 : down > 0.42 ? 5 : up > 0.4 && (sad > 0.15 || jaw < 0.12) ? 4 : wide > 0.3 || (up > 0.4 && jaw > 0.2) ? 3 : joy > 0.42 ? 2 : 0);
    lips.push(joy > 0.42 ? 2 : jaw > 0.24 ? 3 : sad > 0.3 ? (down > up ? 5 : 4) : down > 0.55 ? 5 : 0);
  }
  /* 한 장면만 스치는 표정은 버립니다. */
  const calm = v => { for (let i = 1; i < n - 1; i++) if (v[i] !== v[i - 1] && v[i] !== v[i + 1]) v[i] = v[i - 1]; const out = []; let was = v[0], now = v[0], from = -99; for (let i = 0; i < n; i++) { if (v[i] !== now) { was = now; now = v[i]; from = i; } out.push([was, now, from]); } return out; };
  const r = { eyes: calm(eyes), lips: calm(lips) }; seen.set(clip.face, r); return r;
}
