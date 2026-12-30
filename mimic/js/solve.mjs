/* 읽은 점을 캐릭터의 관절 회전으로 바꿉니다. 결과는 인물과 상관없이 쓸 수 있습니다(VRM 표준 뼈대). */
import * as THREE from '../vendor/three/three.module.min.js';
import { flips, mirror, facing, hide } from './back.mjs';
import { follow, pelvis } from './lift.mjs';

const FING = ['Index', 'Middle', 'Ring', 'Little'], PART = ['Proximal', 'Intermediate', 'Distal'];
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head'];
for (const s of ['left', 'right']) {
  for (const n of ['Shoulder', 'UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot', 'ThumbProximal', 'ThumbDistal']) BONES.push(s + n);
  for (const f of FING) for (const p of PART) BONES.push(s + f + p);
}
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const vec = p => new THREE.Vector3(p[0], -p[1], -p[2]);
const sub = (a, b) => a.clone().sub(b), mid = (a, b) => a.clone().add(b).multiplyScalar(0.5);
const quat = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
const flat = (v, n) => v.clone().addScaledVector(n, -v.dot(n));
const frameOf = (d, n) => { const x = d.clone().normalize(), z = flat(n, x).normalize(); return quat(x, z.clone().cross(x), z); };
/* 쉬는 자세의 방향(d0)과 꺾이는 축(n0)을 지금 방향(d, n)으로 돌리는 회전 */
const aim = (d0, n0, d, n) => frameOf(d, n).multiply(frameOf(d0, n0).invert());
const spin = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);

/* 비어 있는 장면 채우기: 짧게 빠진 곳은 앞뒤를 이어 주고, limit(장면 수)보다 길면 비워 둡니다. */
function fill(seq, limit) {
  const out = seq.slice(), n = seq.length;
  let a = -1;
  for (let i = 0; i <= n; i++) {
    if (i < n && !seq[i]) continue;
    if (i - a > 1 && i - a - 1 <= limit) {
      const p = a >= 0 ? seq[a] : seq[i], q = i < n ? seq[i] : seq[a];
      if (p && q) for (let k = a + 1; k < i; k++) { const u = a < 0 || i === n ? 0 : (k - a) / (i - a); out[k] = p.map((v, j) => v.map((x, c) => x + (q[j][c] - x) * u)); }
    }
    a = i;
  }
  return out;
}
/* 떨림 줄이기: 천천히 움직일 때는 많이, 빠를 때는 적게. 앞뒤로 두 번 걸러서 늦어지지 않습니다. */
function calm(seq, dt, base, gain) {
  const run = s => {
    let last = null, sp = null;
    return s.map(f => {
      if (!f) { last = null; return null; }
      if (!last) { last = f.map(q => q.slice()); sp = f.map(() => [0, 0, 0]); return last; }
      last = f.map((q, i) => {
        const r = q.slice();
        for (let k = 0; k < 3; k++) {
          const v = (q[k] - last[i][k]) / dt;
          sp[i][k] += (v - sp[i][k]) / (1 + 1 / (2 * Math.PI * dt));
          r[k] = last[i][k] + (q[k] - last[i][k]) / (1 + 1 / (2 * Math.PI * (base + gain * Math.abs(sp[i][k])) * dt));
        }
        return r;
      });
      return last;
    });
  };
  const a = run(seq), b = run(seq.slice().reverse()).reverse();
  return a.map((f, i) => f && f.map((q, j) => q.map((v, k) => (k < 3 ? (v + b[i][j][k]) / 2 : v))));
}
const pick = (list, r) => { const s = list.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * r)))]; };

/* 카메라 하나로 읽으면 몸이 앞뒤로 기운 것처럼 나올 때가 많습니다. 발목 위에 엉덩이가 오도록 몸 전체를 천천히 세워 줍니다. */
function stand(body, fps) {
  const n = body.length, lean = body.map(w => {
    const y = -(w[23][1] + w[24][1] - w[27][1] - w[28][1]) / 2, z = -(w[23][2] + w[24][2] - w[27][2] - w[28][2]) / 2;
    return y > 0.45 ? Math.atan2(z, y) : null;
  });
  const known = lean.filter(v => v !== null); if (known.length < n * 0.3) return;
  const base = pick(known, 0.5), win = Math.round(fps * 0.7);
  for (let i = 0; i < n; i++) {
    let sum = 0, c = 0;
    for (let k = Math.max(0, i - win); k <= Math.min(n - 1, i + win); k++) { sum += lean[k] === null ? 0 : lean[k] - base; c++; }
    const a = Math.max(-0.6, Math.min(0.6, base + (sum / c) * 0.7)), cs = Math.cos(a), sn = Math.sin(a);
    /* 화면 쪽 점은 y 아래, z 뒤가 +. 세운 좌표(Y = -y, Z = -z)에서 x축으로 돌립니다. */
    body[i] = body[i].map(q => { const Yy = -q[1], Zz = -q[2]; return [q[0], -(Yy * cs + Zz * sn), -(Zz * cs - Yy * sn), q[3]]; });
  }
}

/* 몸의 점(입체)은 짐작이 섞여 있고, 화면 위의 점은 정확합니다. 팔다리의 화면 방향과 길이를 화면의 점에 맞추고,
   앞뒤 깊이는 뼈 길이가 늘 같다는 것으로 다시 셈합니다. 앞인지 뒤인지는 짐작한 깊이의 부호를 따릅니다. */
const CHAIN = [[11, 13, 0.85], [13, 15, 0.85], [12, 14, 0.85], [14, 16, 0.85], [23, 25, 0.85], [25, 27, 0.85], [24, 26, 0.85], [26, 28, 0.85]], KIN = { 15: [17, 19, 21], 16: [18, 20, 22], 27: [29, 31], 28: [30, 32] };
function pin(body, pic, aspect, fps) {
  const n = body.length, d2 = (p, a, b) => Math.hypot((p[b][0] - p[a][0]) * aspect, p[b][1] - p[a][1]), w2 = (w, a, b) => Math.hypot(w[b][0] - w[a][0], w[b][1] - w[a][1]);
  const pairs = [...CHAIN.map(c => c.slice(0, 2)), [11, 23], [12, 24]], raw = body.map((w, i) => { const l = pairs.filter(([a, b]) => Math.min(pic[i][a][3], pic[i][b][3]) > 0.5 && w2(w, a, b) > 0.12).map(([a, b]) => d2(pic[i], a, b) / w2(w, a, b)); return l.length > 2 ? pick(l, 0.5) : null; });
  const known = raw.filter(v => v !== null); if (known.length < n * 0.3) return body; const base = pick(known, 0.5), win = Math.round(fps * 0.4), size = raw.map((_, i) => { const l = raw.slice(Math.max(0, i - win), i + win + 1).filter(v => v !== null); return l.length ? pick(l, 0.5) : base; });
  const long = Object.fromEntries(CHAIN.map(([a, b]) => { const c = a % 2 ? a : a - 1, e = b % 2 ? b : b - 1; return [a, pick(body.flatMap(w => [[c, e], [c + 1, e + 1]].map(([p, q]) => Math.hypot(w[q][0] - w[p][0], w[q][1] - w[p][1], w[q][2] - w[p][2]))), 0.5)]; }));
  return body.map((w, i) => {
    const o = w.map(q => q.slice()), p = pic[i];
    for (const [a, b, most] of CHAIN) {
      const u = most * Math.max(0, Math.min(1, (Math.min(p[a][3], p[b][3]) - 0.35) / 0.4)), d = [0, 1, 2].map(k => w[b][k] - w[a][k]);
      if (u > 0) { const L = long[a], x = ((p[b][0] - p[a][0]) * aspect) / size[i], y = (p[b][1] - p[a][1]) / size[i], m = Math.hypot(x, y), k = m > L ? L / m : 1, z = Math.sqrt(Math.max(0, L * L - (m * k) ** 2)) * Math.tanh(d[2] / 0.04); d[0] += (x * k - d[0]) * u; d[1] += (y * k - d[1]) * u; d[2] += (z - d[2]) * u * DEEP; }
      const was = o[b].slice(); for (let k = 0; k < 3; k++) o[b][k] = o[a][k] + d[k];
      for (const t of KIN[b] || []) for (let k = 0; k < 3; k++) o[t][k] += o[b][k] - was[k];
    }
    return o;
  });
}
const DEEP = 0.5;

/* 읽은 점은 골반에 둘뿐이라 엉덩이를 옆으로 뺀 것을 적게 봅니다. 몸 테두리에서 엉덩이 한가운데가 점보다 얼마나 옆에 있는지 재어 보탭니다. (몸통 길이 대비, 화면 오른쪽이 +) */
function lean(frames, pic, aspect, fps) {
  const n = pic.length, v = new Float64Array(n), k = new Float64Array(n), row = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const m = frames[i].m, p = pic[i]; if (!m || m.length < 48) continue;
    const at = j => [p[j][0] * aspect, p[j][1]], mid = (a, b) => [(at(a)[0] + at(b)[0]) / 2, (at(a)[1] + at(b)[1]) / 2], S = mid(11, 12), H = mid(23, 24), T = Math.hypot(H[0] - S[0], H[1] - S[1]) || 1; if (H[1] - S[1] < T * 0.8) continue;
    const face = Math.min(1, Math.max(0, (Math.abs(at(11)[0] - at(12)[0]) / T - 0.3) / 0.2));
    /* 허리: 팔이 옆구리에 붙어 있지 않을 때만, 갈비뼈 아래에서 골반 위까지 몸 가운데가 어디인지 봅니다. */
    if (![13, 14, 15, 16].some(j => { const q = at(j), dy = (q[1] - S[1]) / T; return p[j][3] > 0.3 && dy > 0.4 && dy < 1 && Math.abs(q[0] - S[0]) / T < 0.75; })) row[i] = { c: [5, 6, 7, 8].map(j => (m[j * 2] - m[j * 2 + 1]) / 2), k: face };
    /* 손이나 팔이 엉덩이 옆에 있으면 테두리가 팔까지 재므로 셈에서 뺍니다. */
    if ([13, 14, 15, 16].some(j => { const q = at(j), dx = Math.abs(q[0] - H[0]) / T, dy = (q[1] - H[1]) / T; return p[j][3] > 0.3 && dy > -0.35 && dy < 0.4 && dx > 0.22 && dx < 0.9; })) continue;
    const l = []; for (let j = 10; j < 15; j++) l.push((m[j * 2] - m[j * 2 + 1]) / 2);
    v[i] = Math.max(-0.16, Math.min(0.16, pick(l, 0.5) * 0.7)); k[i] = face; /* 옆모습에서는 배와 엉덩이가 원래 치우쳐 있어 쓰지 않습니다. */
  }
  const w = Math.max(1, fps * 0.07), R = Math.ceil(w * 3), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let a = 0, b = 0.25; for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) { const g = Math.exp(-(((j - i) / w) ** 2) / 2) * k[j]; a += v[j] * g; b += g; } out[i] = a / b; }
  /* 엉덩이를 옆으로 빼도 허리는 어깨 아래에 남습니다. 어깨와 (빠진) 엉덩이를 잇는 줄에서 허리가 얼마나 옆에 있는지 */
  const bow = row.map((r, i) => { if (!r) return null; let a = 0, b = 0; r.c.forEach((c, e) => { const t = (e + 5) / 11, u = 1 - t, h = u < 0.45 ? u / 0.45 : (1 - u) / 0.55; a += (c - out[i] * t) * h; b += h * h; }); return Math.max(-0.14, Math.min(0.14, a / b)); });
  out.bow = Float64Array.from(bow, (_, i) => { let a = 0, b = 0.25; for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) if (row[j]) { const g = Math.exp(-(((j - i) / w) ** 2) / 2) * row[j].k; a += bow[j] * g; b += g; } return a / b; });
  out.sure = Float64Array.from(row, (_, i) => { let a = 0; for (let j = Math.max(0, i - R); j <= Math.min(n - 1, i + R); j++) if (row[j]) a = Math.max(a, Math.exp(-(((j - i) / w) ** 2) / 2) * row[j].k); return a; });
  return out;
}
/* 골반과 어깨의 좌우 기울기는 화면에서 또렷이 보이지만, 입체로 읽은 점에서는 절반도 안 남습니다. 화면에서 읽은 기울기로 맞추고, 내려간 쪽 무릎을 그만큼 굽혀 두 발을 바닥에 둡니다. */
const ROLL = [[23, 24, 0.2, 1.3], [11, 12, 0.33, 1]], TRUNK = 0.48, ARMS = { 11: [13, 15, 17, 19, 21], 12: [14, 16, 18, 20, 22] }, FEET = { 23: [25, 27, 29, 31], 24: [26, 28, 30, 32] };
function tilt(body, pic, aside, aspect, fps, legs, power) {
  const n = body.length, out = body.map(w => w.map(q => q.slice())), lim = (v, a, b) => Math.max(a, Math.min(b, v)), size = pic.map(p => Math.hypot(((p[11][0] + p[12][0] - p[23][0] - p[24][0]) / 2) * aspect, (p[11][1] + p[12][1] - p[23][1] - p[24][1]) / 2)), win = Math.round(fps * 0.5), tor = size.map((_, i) => pick(size.slice(Math.max(0, i - win), i + win + 1), 0.8) || 1);
  /* 골반 움직임 크기: 1이면 영상대로, 더 크면 옆으로 빼는 것과 기울기를 그만큼 키웁니다. */
  const mid = pic.map(p => (p[23][0] + p[24][0] - (p[11][0] + p[12][0] + p[27][0] + p[28][0]) / 2) / 2 * aspect), base = pick(mid, 0.5); const side = aside.slice(); if (power !== 1) for (let i = 0; i < n; i++) side[i] = lim(side[i] * power + ((mid[i] - base) / tor[i]) * (power - 1), -0.35, 0.35);
  const E = ROLL.map(([l, r, L, own]) => { const gain = l === 23 ? own * power : own; const e = body.map((w, i) => {
    const p = pic[i], dx = (p[l][0] - p[r][0]) * aspect, dy = p[l][1] - p[r][1], wide = lim((Math.abs(dx) / tor[i] * TRUNK / L - 0.35) / 0.3, 0, 1), sure = lim((Math.min(p[l][3], p[r][3]) - 0.4) / 0.3, 0, 1);
    const x = w[l][0] - w[r][0], y = w[l][1] - w[r][1], z = w[l][2] - w[r][2], up = (w[11][1] + w[12][1] - w[23][1] - w[24][1]) / 2, stand = lim((-up - 0.2) / 0.15, 0, 1), h = Math.hypot(x, z);
    return ((h * Math.tan(lim(Math.atan(dy / (Math.abs(dx) || 1e-6)) * gain, -0.45, 0.45)) - y) / 2) * lim((Math.abs(x) / (h || 1) - 0.72) / 0.2, 0, 1) * wide * sure * stand; });
    return e.map((v, i) => (v * 2 + (e[i - 1] ?? v) + (e[i + 1] ?? v)) / 4); });
  for (let i = 0; i < n; i++) {
    const w = out[i], e = E[0][i], s = side[i] * TRUNK, g = E[1][i];
    for (const [j, k] of [[11, 1], [12, -1]]) for (const q of [j, ...ARMS[j]]) w[q][1] += g * k;
    if (!legs) { w[23][1] += e; w[24][1] -= e; continue; }
    const flat = 1 - lim((Math.abs(w[27][1] - w[28][1]) - 0.08) / 0.12, 0, 1), hx = w[23][0] - w[24][0], hz = w[23][2] - w[24][2], hh = Math.hypot(hx, hz) || 1, fw = [hz / hh, 0, -hx / hh];
    /* 높이 차이는 올라간 쪽 무릎을 펴서 먼저 메우고, 남은 만큼만 내려간 쪽 무릎을 굽힙니다. 아주 작은 차이는 그대로 둡니다. */
    const reach = h => { const [a, b] = FEET[h], l = (p, q) => Math.hypot(w[p][0] - w[q][0], w[p][1] - w[q][1], w[p][2] - w[q][2]); return [(l(h, a) + l(a, b)) * 0.998, l(h, b)]; }, [most, now] = reach(e > 0 ? 24 : 23), need = Math.max(0, Math.abs(e) * 2 - 0.02) * flat, grow = Math.min(need, Math.max(0, most - now)), cutBy = need - grow;
    for (const [h, k] of [[23, 1], [24, -1]]) {
      const [kn, an] = FEET[h], A = Math.hypot(...[0, 1, 2].map(c => w[kn][c] - w[h][c])), B = Math.hypot(...[0, 1, 2].map(c => w[an][c] - w[kn][c])), was = w[an].slice(), knee = w[kn].slice(0, 3), d0 = Math.hypot(...[0, 1, 2].map(c => was[c] - w[h][c]));
      w[h][1] += e * k; w[h][0] += s; const dir = [0, 1, 2].map(c => was[c] - w[h][c] + (c === 1 ? e * k * (1 - flat) : 0)), m = Math.hypot(...dir) || 1, u = dir.map(v => v / m);
      const D = lim(d0 + (e * k > 0 ? -cutBy : grow), Math.abs(A - B) + 0.02, (A + B) * 0.9995), a = (A * A - B * B + D * D) / (2 * D), off = Math.sqrt(Math.max(0, A * A - a * a));
      let bend = knee.map((v, c) => v - was[c]); { const t = bend.reduce((q, v, c) => q + v * u[c], 0); bend = bend.map((v, c) => v - t * u[c]); } bend = bend.map((v, c) => v + fw[c] * Math.min(0.04, Math.max(0, e * k) * 2)); { const t = bend.reduce((q, v, c) => q + v * u[c], 0); bend = bend.map((v, c) => v - t * u[c]); } const bl = Math.hypot(...bend) || 1;
      for (let c = 0; c < 3; c++) { w[kn][c] = w[h][c] + u[c] * a + (bend[c] / bl) * off; const t = w[h][c] + u[c] * D - was[c]; for (const q of FEET[h].slice(1)) w[q][c] += t; }
    }
  }
  out.side = side; return out;
}

/* 사람 몸은 장면 사이에 갑자기 튀지 않습니다. 다리나 팔의 왼쪽과 오른쪽이 뒤바뀐 장면을 되돌리고, 한두 장면만 튄 점은 지워서 앞뒤 장면으로 잇습니다. */
const PAIRS = [[[25, 26], [27, 28], [29, 30], [31, 32]], [[13, 14], [15, 16], [17, 18], [19, 20], [21, 22]]];
function steady(frames, aspect, fps, cuts) {
  /* 화면이 바뀐 곳에서는 앞뒤를 잇지 않습니다. */
  if (cuts && cuts.length) { const at = [0, ...cuts, frames.length]; return at.slice(1).flatMap((e, k) => steady(frames.slice(at[k], e), aspect, fps)); }
  const n = frames.length, out = frames.map(f => ({ ...f, w: f.w && f.w.map(q => q.slice()), p: f.p && f.p.map(q => q.slice()) })), idx = out.map((f, i) => (f.w && f.p ? i : -1)).filter(i => i >= 0); if (idx.length < 5) return out;
  const tor = pick(idx.map(i => { const p = out[i].p; return Math.hypot(((p[11][0] + p[12][0] - p[23][0] - p[24][0]) / 2) * aspect, (p[11][1] + p[12][1] - p[23][1] - p[24][1]) / 2); }), 0.7) || 0.3;
  for (const set of PAIRS) {
    const at = (i, s) => set.slice(0, 2).flatMap(([a, b]) => { const f = out[i], [l, r] = s ? [b, a] : [a, b], c = [(f.p[23][0] + f.p[24][0]) / 2, (f.p[23][1] + f.p[24][1]) / 2]; return [l, r].map(k => [((f.p[k][0] - c[0]) * aspect) / tor, (f.p[k][1] - c[1]) / tor, f.w[k][2] * 1.2]); });
    const far = (a, b) => a.reduce((x, q, k) => x + Math.min(1.2, Math.hypot(q[0] - b[k][0], q[1] - b[k][1], (q[2] - b[k][2]) * 0.6)), 0), own = 0.12;
    let c = [0, own * 2]; const from = [], A = idx.map(i => [at(i, 0), at(i, 1)]);
    for (let k = 1; k < idx.length; k++) { const nx = [], fr = []; for (const t of [0, 1]) { const v = [0, 1].map(s => c[s] + far(A[k - 1][s], A[k][t])); fr.push(v[0] <= v[1] ? 0 : 1); nx.push(Math.min(...v) + t * own); } from.push(fr); c = nx; }
    let s = c[0] <= c[1] ? 0 : 1; for (let k = idx.length - 1; k >= 0; k--) { if (s) { const f = out[idx[k]]; for (const [a, b] of set) for (const L of [f.w, f.p]) [L[a], L[b]] = [L[b], L[a]]; if (set === PAIRS[1]) [f.l, f.r] = [f.r, f.l]; } if (k) s = from[k - 1][s]; }
  }
  /* 팔다리가 한 장면 만에 멀리 갔다가 1초 안에 제자리로 되돌아오면, 그 사이는 다른 것을 잘못 본 것으로 보고 앞뒤로 잇습니다. */
  for (const [root, ch] of [[23, [25, 27, 29, 31]], [24, [26, 28, 30, 32]], [11, [13, 15, 17, 19, 21]], [12, [14, 16, 18, 20, 22]]]) {
    const e = ch[1], P = idx.map(i => { const p = out[i].p; return [ch[0], e].flatMap(j => [((p[j][0] - p[root][0]) * aspect) / tor, (p[j][1] - p[root][1]) / tor]); }), D = (a, b) => Math.hypot(...P[a].map((v, k) => v - P[b][k])), st = idx.map((_, k) => (k ? D(k - 1, k) : 0));
    const calmAt = k => pick(st.slice(Math.max(1, k - fps), k + fps).filter((_, x, l) => l.length), 0.5) || 0, far = Math.round(fps * 1);
    for (let a = 1; a < idx.length; a++) {
      if (st[a] < 0.5 || st[a] < 4 * calmAt(a)) continue; let b = 0;
      for (let k = a + 1; k < Math.min(idx.length, a + far); k++) if (st[k] > 0.3 && D(a - 1, k) < 0.55 * D(a - 1, k - 1)) { b = k; break; }
      if (!b) continue; const A = out[idx[a - 1]], B = out[idx[b]];
      for (let k = a; k < b; k++) { const u = (k - a + 1) / (b - a + 1); for (const j of ch) for (const key of ['p', 'w']) for (let d = 0; d < 3; d++) { const base = x => x[key][j][d] - x[key][root][d]; out[idx[k]][key][j][d] = out[idx[k]][key][root][d] + base(A) * (1 - u) + base(B) * u; } }
      a = b;
    }
  }
  /* 튄 점: 앞뒤 장면의 가운데 값에서 크게 벗어난 점을 앞뒤로 잇습니다. */
  const win = Math.max(2, Math.round(fps * 0.25)), mid3 = (get, k) => { const l = []; for (let e = -win; e <= win; e++) { const v = idx[k + e]; if (v !== undefined && Math.abs(v - idx[k]) <= win) l.push(get(out[v])); } return l[0].map((_, d) => pick(l.map(q => q[d]), 0.5)); };
  for (let j = 11; j < 33; j++) for (const [key, lim, sc] of [['p', 0.32 * tor, aspect], ['w', 0.17, 1]]) {
    const m = idx.map((_, k) => mid3(f => f[key][j].slice(0, 3), k)), bad = idx.map((i, k) => { const q = out[i][key][j]; return Math.hypot((q[0] - m[k][0]) * sc, q[1] - m[k][1], key === 'w' ? q[2] - m[k][2] : 0) > lim * (j < 23 ? 2 : 1); });
    idx.forEach((i, k) => { if (bad[k]) for (let d = 0; d < 3; d++) out[i][key][j][d] = m[k][d]; });
  }
  return out;
}

/* 몸의 점 한 벌을 캐릭터에 입힐 멈춘 자세로 */
export function still(w, dip = 0) {
  const got = one(w, null, null, true, {}, 0, 0, dip), q = new Float32Array(BONES.length * 4); BONES.forEach((b, k) => { const r = got[b]; q.set(r ? [r.x, r.y, r.z, r.w] : [0, 0, 0, 1], k * 4); });
  return { fps: 10, n: 1, q, x: new Float32Array(1), up: new Float32Array(1), face: new Float32Array(9), legs: true };
}

/* raw = read() 의 결과 → { fps, n, q(관절 회전), x(좌우 자리), up(뛴 높이), face, legs, hands } */
export function solve(raw, power = 1) {
  const { fps, aspect } = raw, n = raw.frames.length, dt = 1 / fps;
  const seen = raw.frames.filter(f => f.w).length;
  if (seen < Math.max(2, n * 0.3)) return null;
  const frames = steady(mirror(raw.frames, flips(raw.frames, fps)), aspect, fps, raw.cuts);
  const take = (k, lim, base, gain) => calm(fill(frames.map(f => f[k] || null), lim), dt, base, gain);
  let body = take('w', n, 1.6, 2.2); const pic = take('p', n, 2, 4), L = take('l', fps * 0.6, 2, 6), R = take('r', fps * 0.6, 2, 6);
  /* 무릎과 발목이 거의 화면 밖이면 다리는 짐작이라서, 서 있는 자세로 둡니다. */
  const out = i => pic.filter(p => p[i][1] > 1.02 || p[i][3] < 0.3).length / n;
  const legs = Math.min(out(27), out(28)) < 0.6 && Math.min(out(25), out(26)) < 0.5;

  const calmed = body.slice(); body = pin(body, pic, aspect, fps);
  const near = lean(raw.frames, pic, aspect, fps); body = tilt(body, pic, near, aspect, fps, legs, power); const side = body.side;
  if (legs) stand(body, fps);
  const way = facing(body, pic, aspect, fps); body = hide(body, way.back, fps);
  /* 관절을 짚어 준 장면부터는, 짚은 자세에서 이어 갑니다. dip: 골반의 앞뒤 기울기(+ 엉덩이가 뒤로) */
  const dip = new Float32Array(n);
  if (raw.marks && raw.marks.length) { const f = follow(calmed, pic, aspect, fps, raw.marks, raw.cuts); f.body = tilt(f.body.map((w, i) => w || body[i]), pic, near, aspect, fps, legs, power); const w = Math.max(1, Math.round(fps * 0.12)), hip = f.hip.map((_, i) => { const l = f.hip.slice(Math.max(0, i - w), i + w + 1); return [0, 1, 2].map(k => l.reduce((s, v) => s + v[k], 0) / l.length); }); f.own.forEach((v, i) => { if (v) { body[i] = pelvis(f.body[i], { r: hip[i][0], t: hip[i][1] }); dip[i] = hip[i][2]; way.back[i] = 0; } }); body = calm(body, dt, 1.6, 2.2); }

  const q = new Float32Array(n * BONES.length * 4), x = new Float32Array(n), up = new Float32Array(n), F = 9, face = new Float32Array(n * F), mem = {};
  /* 몸 길이(어깨에서 엉덩이)로 화면 거리를 실제 비율로 바꿉니다. */
  const torso = pick(pic.map(p => Math.hypot(((p[11][0] + p[12][0] - p[23][0] - p[24][0]) / 2) * aspect, (p[11][1] + p[12][1] - p[23][1] - p[24][1]) / 2)), 0.7) || 0.3;
  const cx = pic.map(p => ((p[23][0] + p[24][0]) / 2) * aspect), c0 = pick(cx, 0.5);
  /* 발이 바닥 줄보다 올라간 만큼만 뛴 것으로 봅니다. */
  /* 눕거나 엎드린 동작에서는 발이 아니라 등이나 손이 바닥에 닿으므로, 몸에서 가장 낮은 곳을 봅니다. */
  const foot = pic.map(p => Math.max(...p.map(q => q[1]))), win = Math.round(fps * 0.8), seat = pic.map(p => (p[23][1] + p[24][1]) / 2);
  for (let i = 0; i < n; i++) {
    x[i] = Math.max(-1.2, Math.min(1.2, ((cx[i] - c0) / torso + side[i]) * 0.5));
    const floor = pick(foot.slice(Math.max(0, i - win), i + win + 1), 0.85);
    /* 뛰면 엉덩이도 함께 올라갑니다. 앉거나 발만 끌 때는 바닥에 둡니다. */
    const rise = ((pick(seat.slice(Math.max(0, i - win), i + win + 1), 0.5) - seat[i]) / torso) * 0.5;
    up[i] = legs && floor < 0.97 ? Math.min(0.6, Math.max(0, Math.min(rise + 0.08, ((floor - foot[i]) / torso) * 0.5 - 0.08))) : 0;
  }
  let lastFace = new Array(F).fill(0);
  for (let i = 0; i < n; i++) {
    const f = frames[i].f; if (f) lastFace = lastFace.map((v, k) => v + ((f[k] || 0) - v) * (k < 2 ? 0.8 : 0.6));
    face.set(lastFace, i * F);
    const got = one(body[i], L[i], R[i], legs, mem, way.back[i], way.turn[i], dip[i], near.bow[i] * power, near.sure[i] * (1 - way.back[i]) * Math.min(1, power));
    BONES.forEach((b, k) => { const r = got[b]; q.set(r ? [r.x, r.y, r.z, r.w] : [0, 0, 0, 1], (i * BONES.length + k) * 4); });
  }
  /* 손이 갑자기 보이거나 사라질 때 튀지 않게, 손목과 손가락은 앞뒤 장면과 조금 섞습니다. */
  const soft = BONES.map((b, k) => (/Hand|Thumb|Proximal|Intermediate|Distal/.test(b) ? k : -1)).filter(k => k >= 0);
  const u = 1 - Math.exp(-dt / 0.05), a = new THREE.Quaternion(), b = new THREE.Quaternion();
  for (const k of soft) for (const dir of [1, -1]) {
    let at = dir > 0 ? 0 : n - 1; a.fromArray(q, (at * BONES.length + k) * 4);
    for (let c = 1; c < n; c++) { at += dir; const o = (at * BONES.length + k) * 4; b.fromArray(q, o); a.slerp(b, u); a.toArray(q, o); }
  }
  flow(q, n, fps, raw.cuts);
  const have = k => frames.filter(f => f[k]).length / n;
  return { fps, n, q, x, up, face, legs, hands: (have('l') + have('r')) / 2, body: seen / n };
}

/* 마지막으로, 어떤 까닭으로든 한 장면 만에 확 꺾인 관절은 앞뒤 몇 장면에 나누어 이어지게 합니다. 화면이 바뀐 곳도 짧게 잇습니다. */
const FAST = b => (/hips|spine|chest|neck|head|Shoulder|UpperLeg/.test(b) ? 420 : 600);
function flow(q, n, fps) {
  const a = new THREE.Quaternion(), b = new THREE.Quaternion(), B = BONES.length;
  BONES.forEach((name, k) => {
    const lim = ((FAST(name) / fps) * Math.PI) / 180, at = i => (i * B + k) * 4;
    for (let t = 0; t < 60; t++) {
      let far = false;
      for (let e = 1; e < n; e++) { const i = t & 1 ? n - e : e; a.fromArray(q, at(i - 1)); b.fromArray(q, at(i)); const w = a.angleTo(b); if (w <= lim * 1.02) continue; far = true; const u = ((w - lim) / w) * 0.5, c = a.clone().slerp(b, u); b.slerp(a, u); c.toArray(q, at(i - 1)); b.toArray(q, at(i)); }
      if (!far) break;
    }
  });
}

const BOW = 1;
function one(w, lh, rh, legs, mem, back, turned, dip = 0, bow = 0, sure = 0) {
  const p = w.map(vec), W = {}, out = {};
  const set = (n, r, par) => { W[n] = r; out[n] = (par ? W[par].clone().invert() : new THREE.Quaternion()).multiply(r); };
  const trunk = (l, r, u) => { const a = sub(l, r).normalize(), b = flat(u, a).normalize(); return quat(a, b, a.clone().cross(b)); };
  const up = sub(mid(p[11], p[12]), mid(p[23], p[24])).normalize();
  let hips = trunk(p[23], p[24], up), chest = trunk(p[11], p[12], up);
  if (!legs) { const f = Z.clone().applyQuaternion(chest); hips = spin(Y, Math.atan2(f.x, f.z) * 0.6); }
  /* 뒤돈 장면: 골반은 어깨보다 훨씬 덜 돌아간 것으로 읽히므로, 바로잡은 어깨 방향에 맞춥니다. */
  if (back) {
    const yaw = r => { const f = Z.clone().applyQuaternion(r); return Math.atan2(f.x, f.z); }, by = (r, a) => spin(Y, a).multiply(r), near = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
    chest = by(chest, near(turned - yaw(chest)) * back); hips = by(hips, near(turned - yaw(hips)) * back);
  }
  if (dip) hips.multiply(spin(X, dip));
  /* 골반과 가슴이 서로 다르게 기울면 허리가 그 사이를 휘어 잇습니다. 어깨가 화면에서 본 자리에 오도록 허리 기울기를 맞춥니다. */
  const waist = hips.clone().slerp(chest, 0.5), along = Y.clone().applyQuaternion(hips).multiplyScalar(0.17).add(Y.clone().applyQuaternion(waist).multiplyScalar(0.28)).add(Y.clone().applyQuaternion(chest).multiplyScalar(0.55)), front = Z.clone().applyQuaternion(waist), miss = up.clone().sub(along).dot(front.clone().cross(up).normalize());
  waist.premultiply(spin(front, Math.max(-0.35, Math.min(0.35, -miss / 0.28))));
  /* 골반을 앞뒤로 기울이면 허리가 뒤나 앞으로 휘어, 어깨는 제자리에 남습니다. */
  if (dip) waist.multiply(spin(X, Math.max(-0.6, Math.min(0.6, (up.clone().sub(along).dot(front) / 0.28) * Math.min(1, Math.abs(dip) / 0.1)))));
  /* 영상에서 허리가 있던 자리로 허리를 옮깁니다. 어깨는 제자리에 남고, 골반과 가슴 사이가 휩니다. */
  const ribs = chest.clone();
  if (sure > 0) { const x = r => Y.clone().applyQuaternion(r).x, at = x(hips) * 0.17 + x(waist) * 0.28, now = at - (at + x(chest) * 0.55) * 0.45, d = Math.max(-0.12, Math.min(0.12, (bow - now) * sure * BOW)); waist.premultiply(spin(Z, -Math.asin(d / 0.28))); ribs.premultiply(spin(Z, Math.asin(d / 0.55))); }
  set('hips', hips); set('spine', waist, 'hips'); set('chest', ribs, 'spine');
  const hx = sub(p[7], p[8]).normalize(), fw = flat(sub(p[0], mid(p[7], p[8])), hx).normalize();
  const head = spin(hx, -0.22).multiply(quat(hx, fw.clone().cross(hx), fw));
  /* 뒤에서는 얼굴이 안 보여 머리 방향이 짐작이므로, 몸을 따라가게 합니다. */
  if (back) head.slerp(chest, back * 0.8);
  const turn = chest.angleTo(head); if (turn > 1.3) head.copy(chest.clone().slerp(head, 1.3 / turn));
  set('neck', chest.clone().slerp(head, 0.4), 'chest'); set('head', head, 'neck');

  for (const [s, g, sh, el, wr, hp, kn, an, he, to] of [['left', 1, 11, 13, 15, 23, 25, 27, 29, 31], ['right', -1, 12, 14, 16, 24, 26, 28, 30, 32]]) {
    const d0 = X.clone().multiplyScalar(g), n0 = Y.clone().multiplyScalar(-g);
    const u = sub(p[el], p[sh]).normalize(), f = sub(p[wr], p[el]).normalize();
    /* 팔을 들면 어깨도 조금 따라 올라갑니다. */
    const lift = u.dot(Y.clone().applyQuaternion(chest));
    set(s + 'Shoulder', chest.clone().multiply(spin(Z, g * (0.1 + 0.24 * Math.max(0, lift + 0.2)))), 'chest');
    /* 팔꿈치가 꺾이는 축. 팔을 거의 폈을 때는 방향이 불안해서 앞 장면의 축을 이어 씁니다. */
    let ax = u.clone().cross(f); const bend = ax.length(); ax.normalize();
    const keep = mem[s] || n0.clone().applyQuaternion(chest);
    ax = flat(keep.clone().lerp(ax, Math.min(1, bend / 0.35)), u); if (ax.lengthSq() < 1e-4) ax = flat(n0.clone().applyQuaternion(chest), u);
    ax.normalize(); mem[s] = ax.clone();
    set(s + 'UpperArm', aim(d0, n0, u, ax), s + 'Shoulder');
    const H = (g > 0 ? lh : rh) && (g > 0 ? lh : rh).map(vec), fore = aim(d0, n0, f, ax);
    if (H) {
      const hd = sub(H[9], H[0]).normalize(), pn = sub(H[5], H[0]).cross(sub(H[17], H[0])).normalize().multiplyScalar(-g);
      const hand = aim(d0, Y, hd, pn), rel = fore.clone().invert().multiply(hand);
      const tw = new THREE.Quaternion(rel.x, 0, 0, rel.w); if (tw.lengthSq() < 1e-6) tw.identity(); tw.normalize(); if (tw.w < 0) tw.set(-tw.x, 0, 0, -tw.w);
      const arm = fore.multiply(new THREE.Quaternion().slerp(tw, 0.65)); set(s + 'LowerArm', arm, s + 'UpperArm');
      const a = arm.angleTo(hand); set(s + 'Hand', a > 1.35 ? arm.clone().slerp(hand, 1.35 / a) : hand, s + 'LowerArm');
      for (let k = 0; k < 4; k++) {
        const c = 5 + k * 4, v = [sub(H[c], H[0]), sub(H[c + 1], H[c]), sub(H[c + 2], H[c + 1]), sub(H[c + 3], H[c + 2])].map(z => z.normalize());
        PART.forEach((nm, j) => { out[s + FING[k] + nm] = spin(Z, -g * Math.min(1.6, Math.max(0, v[j].angleTo(v[j + 1]) - (j ? 0 : 0.12)))); });
      }
      const t = [sub(H[2], H[1]), sub(H[3], H[2]), sub(H[4], H[3])].map(z => z.normalize());
      out[s + 'ThumbProximal'] = spin(Y, g * Math.min(0.9, t[0].angleTo(t[1]))); out[s + 'ThumbDistal'] = spin(Y, g * Math.min(1.1, t[1].angleTo(t[2])));
    } else {
      /* 손을 못 본 장면: 팔을 그대로 잇고 손가락은 살짝 굽힙니다. */
      set(s + 'LowerArm', fore, s + 'UpperArm'); out[s + 'Hand'] = new THREE.Quaternion();
      for (let k = 0; k < 4; k++) PART.forEach((nm, j) => { out[s + FING[k] + nm] = spin(Z, -g * (0.22 + 0.05 * k + 0.05 * j)); });
      out[s + 'ThumbProximal'] = spin(Y, g * 0.2); out[s + 'ThumbDistal'] = spin(Y, g * 0.15);
    }
    if (!legs) continue;
    const dn = Y.clone().negate(), th = sub(p[kn], p[hp]).normalize(), ca = sub(p[an], p[kn]).normalize(), side = X.clone().applyQuaternion(hips);
    let kx = th.clone().cross(ca); const kb = kx.length(); kx.normalize(); if (kx.dot(side) < 0) kx = side.clone();
    kx = flat(side.clone().lerp(kx, Math.min(1, Math.max(0, (kb - 0.12) / 0.35))), th).normalize();
    set(s + 'UpperLeg', aim(dn, X, th, kx), 'hips'); const kc = flat(kx, ca).normalize(); set(s + 'LowerLeg', aim(dn, X, ca, kc), s + 'UpperLeg');
    const ft = sub(p[to], p[he]).normalize(), foot = aim(new THREE.Vector3(0, -0.35, 1).normalize(), X, ft, flat(kc, ft)), fa = W[s + 'LowerLeg'].angleTo(foot);
    set(s + 'Foot', fa > 0.9 ? W[s + 'LowerLeg'].clone().slerp(foot, 0.9 / fa) : foot, s + 'LowerLeg');
  }
  return out;
}

/* 골반 움직임 막대: 없음(0)과 두 배(2)로 푼 것을 함께 두고, 그 사이를 이어 씁니다. */
export function hips(raw, clip) { const pick = k => { const c = solve(raw, k); return c && { q: c.q, x: c.x, up: c.up }; }; clip.hip = { a: pick(0), b: pick(2), q: clip.q, x: clip.x, up: clip.up }; return clip; }
export function swing(clip, k) {
  const h = clip.hip; if (!h) return clip; const e = k < 1 ? h.a : h.b, u = Math.abs(k - 1); if (!u) return { ...clip, q: h.q, x: h.x, up: h.up };
  const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * u), q = new Float32Array(h.q.length), a = new THREE.Quaternion(), b = new THREE.Quaternion();
  for (let i = 0; i < q.length; i += 4) a.fromArray(h.q, i).slerp(b.fromArray(e.q, i), u).toArray(q, i);
  return { ...clip, q, x: mix(h.x, e.x), up: mix(h.up, e.up) };
}
