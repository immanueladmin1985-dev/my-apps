/* 뒤돌아 선 장면을 바로잡습니다. 읽는 모델은 얼굴이 안 보이면 몸 방향을 덜 돌아간 것으로 읽거나, 앞뒤를 뒤바꿔 읽을 때가 있습니다. */
const PI = Math.PI, wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), clip = (v, a, b) => Math.max(a, Math.min(b, v));
const at = (list, r) => { const s = list.slice().sort((a, b) => a - b); return s[Math.round((s.length - 1) * r)]; };
const ease = (v, a, b) => { const t = clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* 왼쪽과 오른쪽 점의 짝 */
const SWAP = [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9]; for (let i = 11; i < 33; i += 2) SWAP.push(i + 1, i);
const yawOf = (w, l, r) => Math.atan2(w[l][2] - w[r][2], w[l][0] - w[r][0]);

/* 앞뒤가 뒤바뀐 장면 찾기: 앞 장면에서 갑자기 반 바퀴 도는 길보다, 이어지는 길을 고릅니다. */
export function flips(frames, fps) {
  const n = frames.length, yaw = frames.map(f => (f.w ? yawOf(f.w, 11, 12) : null)), out = new Uint8Array(n), idx = yaw.map((v, i) => (v === null ? -1 : i)).filter(i => i >= 0);
  if (idx.length < 3) return out;
  /* 앞을 볼 때 얼굴이 거의 늘 잡히는 영상에서만 "얼굴 없음"을 뒤돌아 있다는 표시로 씁니다. */
  const ahead = idx.filter(i => Math.abs(yaw[i]) < 0.9), seen = ahead.length ? ahead.filter(i => frames[i].f).length / ahead.length : 0;
  const cost = (i, s) => { const back = Math.abs(wrap(yaw[i] + (s ? PI : 0))) > 1.9; return (s ? 0.35 : 0) + (frames[i].f ? (back ? 1.6 : 0) : back ? 0 : 0.5 * Math.max(0, seen - 0.5)); };
  const free = 9 / fps, step = (i, s, j, t) => { const v = Math.abs(wrap(yaw[j] + (t ? PI : 0) - yaw[i] - (s ? PI : 0))) - free * (j - i); return v > 0 ? 5 * v : 0; };
  let c = [cost(idx[0], 0), cost(idx[0], 1)]; const from = [];
  for (let k = 1; k < idx.length; k++) { const nx = [], fr = []; for (const t of [0, 1]) { const a = c[0] + step(idx[k - 1], 0, idx[k], t), b = c[1] + step(idx[k - 1], 1, idx[k], t); fr.push(a <= b ? 0 : 1); nx.push(Math.min(a, b) + cost(idx[k], t)); } from.push(fr); c = nx; }
  let s = c[0] <= c[1] ? 0 : 1; for (let k = idx.length - 1; k >= 0; k--) { out[idx[k]] = s; if (k) s = from[k - 1][s]; }
  return out;
}
export const mirror = (frames, flip) => (flip.some(Boolean) ? frames.map((f, i) => (flip[i] ? { ...f, w: f.w && SWAP.map(k => f.w[k]), p: f.p && SWAP.map(k => f.p[k]), l: f.r, r: f.l, f: null } : f)) : frames);

/* 장면마다 뒤돈 정도(0~1)와 바로잡은 몸 방향. 어깨가 화면에서 얼마나 넓게 보이는지로 덜 읽힌 각도를 채웁니다. */
export function facing(body, pic, aspect, fps) {
  const n = body.length, win = Math.max(1, Math.round(fps * 0.4));
  const tor = pic.map(p => Math.hypot(((p[11][0] + p[12][0] - p[23][0] - p[24][0]) / 2) * aspect, (p[11][1] + p[12][1] - p[23][1] - p[24][1]) / 2));
  const wide = pic.map((p, i) => ((p[11][0] - p[12][0]) * aspect) / (at(tor.slice(Math.max(0, i - win), i + win + 1), 0.7) || 1)), full = clip(at(wide.map(Math.abs), 0.8), 0.45, 0.95);
  const back = new Float32Array(n), turn = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = yawOf(body[i], 11, 12), b = Math.acos(clip(wide[i] / full, -1, 1)) * (Math.sign(a) || 1), u = ease(Math.abs(a), 1.75, 2.35);
    back[i] = u; turn[i] = a + wrap(b - a) * 0.7 * u;
  }
  return { back, turn };
}

/* 뒤돌아서 안 보이는 팔꿈치와 손목은 앞뒤 장면에서 잘 보인 만큼 섞어 부드럽게 잇습니다. */
export function hide(body, back, fps) {
  const n = body.length, r = Math.max(1, Math.round(fps * 0.35)), out = body.map(w => w.map(q => q.slice()));
  for (const [sh, el, wr, tips] of [[11, 13, 15, [17, 19, 21]], [12, 14, 16, [18, 20, 22]]]) {
   
    for (const [a, b] of [[sh, el], [el, wr]]) {
      const dir = body.map((w, i) => { const y = yawOf(w, 11, 12), c = Math.cos(y), s = Math.sin(y), x = w[b][0] - w[a][0], z = w[b][2] - w[a][2]; return [x * c + z * s, w[b][1] - w[a][1], z * c - x * s]; });
      for (let i = 0; i < n; i++) {
        const trust = clip((body[i][b][3] - 0.1) / 0.5, 0, 1), u = back[i] * (1 - trust) * 0.85; if (u < 0.02) { out[i][b] = out[i][b].slice(); if (a === sh) continue; const m = out[i][a].map((v, k) => (k < 3 ? v - body[i][a][k] : 0)); for (let k = 0; k < 3; k++) out[i][b][k] = body[i][b][k] + m[k]; continue; }
        const s = [0, 0, 0]; let g = 0; for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k++) { const w = Math.exp(-(((k - i) / (r * 0.55)) ** 2) / 2) * (0.06 + clip((body[k][b][3] - 0.1) / 0.5, 0, 1)); g += w; for (let c = 0; c < 3; c++) s[c] += dir[k][c] * w; }
        const L = Math.hypot(...dir[i]), l = Math.hypot(...s) || 1, y = yawOf(body[i], 11, 12), c = Math.cos(y), z = Math.sin(y), v = s.map((q, k) => dir[i][k] + ((q / l) * L - dir[i][k]) * u), V = Math.hypot(...v) || 1; for (let k = 0; k < 3; k++) v[k] *= L / V;
        out[i][b][0] = out[i][a][0] + v[0] * c - v[2] * z; out[i][b][1] = out[i][a][1] + v[1]; out[i][b][2] = out[i][a][2] + v[2] * c + v[0] * z;
      }
    }
    for (let i = 0; i < n; i++) for (const t of tips) for (let k = 0; k < 3; k++) out[i][t][k] += out[i][wr][k] - body[i][wr][k];
  }
  return out;
}
