/* 아바타 수어 점검(개발용, 앱에서는 쓰지 않음)
   사전 영상에서 읽은 손 점(tools/dict-scan.py 가 만든 json)과 아바타 동작을 장면별로 짝지어,
   손바닥 방향, 손끝 방향, 손가락 모양, 자리, 두 손 사이, 움직임이 얼마나 다른지 잽니다.
   아바타 혼자서는 손이 튀거나 떨리는지, 손목이 지나치게 꺾이는지, 손이 몸이나 얼굴이나 다른 손을 뚫는지 봅니다.
   쓰는 법: node tools/sign-check.mjs <점 json 폴더> [--motions 폴더] [--strip 그림 폴더] [--json 결과.json] <낱말|영상 번호>...
     --motions 를 주면 그 폴더의 <영상 번호>.json 을 앱의 동작 대신 봅니다.
     --render 를 주면 점검 대신 아바타 영상 mp4 를 그 폴더에 만듭니다(dict-scan.py --files 로 읽어 --seen 으로 견줌).
     --strip 을 주면 사전 장면과 같은 때의 아바타를 앞, 옆에서 그려 한 장으로 붙입니다(영상 mp4 가 점 json 옆에 있어야 함).
   숫자는 영상에서 어림한 점과 견준 것이라 틀릴 수 있습니다. 통과해도 --strip 그림을 눈으로 꼭 봐야 합니다. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, items, unpack } from './avatar-node.mjs';
import * as D from './avatar-draw.mjs';
import { tracks } from '../studio/draft.js';

const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), nrm = a => { const l = len(a) || 1; return a.map(x => x / l); };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const deg = (a, b) => Math.acos(clamp(dot(a, b), -1, 1)) * 180 / Math.PI, pct = (l, p) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; }, r2 = x => Math.round(x * 100) / 100;
export const SIDES = ['R', 'L'];

/* 손가락마다 굽은 정도(0 = 곧게 폄, 1 = 다 접음). 손목에서 본 뿌리 방향과 손끝 방향으로 셉니다. */
function curls(d) { const o = []; for (let k = 0; k < 5; k++) { const a = d[k * 3], b = d[k * 3 + 1], c = d[k * 3 + 2]; if (!k) { o.push(clamp((deg(a, b) + deg(b, c)) / 90, 0, 1)); continue; } const m = nrm([(a[0] + b[0] + c[0]), (a[1] + b[1] + c[1]), (a[2] + b[2] + c[2])]); o.push(clamp((1 - m[1]) / 1.35, 0, 1)); } return o; }
const SEG = [0, 1, 2, 3, 4].flatMap(k => [1, 2, 3].map(j => [k * 4 + j, k * 4 + j + 1]));

/* ---------- 영상 쪽 ---------- */
export function fromVideo(raw) {
  const rows = tracks(raw); if (!rows) return null;
  const out = rows.map((r, i) => { const o = { t: raw.frames[i].t }; for (const s of SIDES) { const h = r[s]; o[s] = h && h.p[1] > -1.1 ? { p: h.p, n: h.n, f: h.f, c: h.d ? curls(h.d) : null } : null; } return o; });
  flat(raw, out); turned(raw, out); return smooth(out);
}
/* 화면에서 본 손 그림: 손목에서 본 점들의 가로, 세로(손바닥 길이 단위). 영상에서 어림한 앞뒤 깊이는 자주 틀리므로(손끝이 화면 쪽인지 옆인지),
   손 방향은 깊이를 쓰지 않는 이 그림으로 견줍니다. 손바닥이 보이는지 손등이 보이는지는 검지와 새끼 뿌리가 도는 쪽(face)으로 압니다. */
const PTS = [4, 5, 8, 9, 12, 13, 16, 17, 20];
function flat(raw, out) {
  const A = raw.aspect, U = pct(raw.frames.filter(f => f.p).map(f => Math.hypot((f.p[11][0] - f.p[12][0]) * A, f.p[11][1] - f.p[12][1])), 0.5) * 0.27;
  raw.frames.forEach((f, i) => { if (!f.p) return; const far = (h, w) => Math.hypot((h.l[0][0] - f.p[w][0]) * A, h.l[0][1] - f.p[w][1]) / U, H = f.h, m = {}; if (H.length === 2) { const x = far(H[0], 16) + far(H[1], 15) <= far(H[1], 16) + far(H[0], 15) ? 0 : 1; m.R = H[x]; m.L = H[1 - x]; } else if (H.length) m[far(H[0], 16) <= far(H[0], 15) ? 'R' : 'L'] = H[0];
    for (const s of SIDES) if (m[s] && out[i][s] && (m[s].s[0] === s || m[s].s[1] < 0.6)) out[i][s].g = m[s].l.map(q => [(q[0] - m[s].l[0][0]) * A / U, (m[s].l[0][1] - q[1]) / U]); });
}
/* 몸을 옆으로 돌린 정도(0 = 정면, 1 = 옆모습). 두 어깨 사이가 정면일 때보다 좁아진 만큼으로 어림합니다.
   아바타는 늘 정면을 보므로, 몸을 돌리면 앞으로 내민 손이 옆으로 옮겨 보이는 만큼 자리를 느슨하게 봅니다. */
function turned(raw, out) {
  const w = f => (f.p ? Math.abs(f.p[11][0] - f.p[12][0]) : 0), top = pct(raw.frames.map(w), 0.9) || 1; raw.frames.forEach((f, i) => { const c = clamp(w(f) / top, 0, 1); out[i].turn = Math.sqrt(1 - c * c); });
}
const face = (g, s) => (g[5][0] * g[17][1] - g[5][1] * g[17][0]) * (s === 'R' ? 1 : -1);
/* 두 그림의 거리(0 = 같음, 1 = 손바닥 길이만큼 어긋남). 몸을 조금 돌린 것은 봐 주려고 좌우로 0.35 까지 기운 것 가운데 가장 가까운 것으로 잽니다. */
const apart = (a, b) => PTS.reduce((t, i) => t + Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]), 0) / PTS.length;
function smooth(rows) {
  /* 잠깐 놓친 손을 잇고(오래 놓쳤으면 자리만), 앞뒤 세 장면으로 고릅니다. */
  for (const s of SIDES) for (let i = 1; i < rows.length - 1; i++) if (!rows[i][s]) { const a = rows[i - 1][s], j = rows.findIndex((x, k) => k > i && x[s]); if (a && j > 0 && j - i < 15 && (j - i < 4 || (a.p[1] > -0.8 && rows[j][s].p[1] > -0.8))) rows[i][s] = { ...a, ...(j - i < 4 ? {} : { n: null, f: null, c: null }), p: mix(a.p, rows[j][s].p, 1 / (j - i + 1)) }; }
  return rows.map((r, i) => { const o = { ...r }; for (const s of SIDES) { if (!r[s]) continue; const W = [[-1, 0.25], [0, 0.5], [1, 0.25]].map(([k, w]) => [rows[i + k] && rows[i + k][s], w]).filter(x => x[0]); const av = k => { const L = W.filter(x => x[0][k]); if (!L.length) return null; const T = L.reduce((a, x) => a + x[1], 0); return L[0][0][k].map((_, j) => L.reduce((a, x) => a + x[0][k][j] * x[1], 0) / T); }; const n = av('n'), f = av('f'); o[s] = { p: av('p'), n: n && nrm(n), f: f && nrm(f), c: av('c'), g: r[s].g }; } return o; });
}

/* ---------- 아바타 쪽 ---------- */
const FACE = {}; const faceOf = id => FACE[id] || (FACE[id] = JSON.parse(fs.readFileSync(path.join(ROOT, 'studio/kit', id + '.json'), 'utf8')));
/* 인물의 얼굴 높이를 영상 쪽에서 쓰는 기준 인물의 높이로 되돌립니다. */
const backY = (T, y) => { if (y <= 0) return y; for (let i = 1; i < T.length; i++) if (y <= T[i][1] || i === T.length - 1) { const [a, b] = [T[i - 1], T[i]]; return a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]); } return y; };
export function fromAvatar(p, w) {
  const K = faceOf(p.id), out = [];
  for (let f = 0; f < w.frames; f++) {
    D.pose(p, w, f); const o = { f }, SH = mix(D.joint(p, 'R_UpperArm'), D.joint(p, 'L_UpperArm'), 0.5); o.sh = SH;
    for (const s of SIDES) {
      const P = D.handPoints(p, s), g = s === 'R' ? 1 : -1, v = P.map(q => sub(q, P[0])), fd = nrm(v[9]); let nd = crs(v[5], v[17]).map(x => x * g); nd = nrm(sub(nd, fd.map(x => x * dot(nd, fd)))); const sd = crs(fd, nd).map(x => x * g);
      const loc = v.map(q => [dot(q, sd), dot(q, fd), dot(q, nd)]), d = SEG.map(([a, b]) => nrm(sub(loc[b], loc[a]))), C = mix(P[0], P[9], 0.55), E = D.joint(p, s + '_Forearm');
      o[s] = { P, E, w: C, p: [C[0] / K.face.spaceX, backY(K.face.y, C[1] - SH[1] * 0), C[2]], n: nd, f: fd, c: curls(d), bend: deg(nrm(sub(P[0], E)), fd), up: C[1] > -1.1, g3: v.map(q => q.map(x => x / len(v[9]))) };
    }
    out.push(o);
  }
  return out;
}

/* 그린 아바타 영상을 손 찾기로 다시 읽은 것(seen). 손을 못 찾은 장면은 자리만 뼈에서 가져옵니다. */
export function fromRender(raw, A) {
  const V = fromVideo(raw); if (!V) return null;
  return V.map((v, i) => { const a = A[Math.min(A.length - 1, i * 2)], o = { f: a.f }; for (const s of SIDES) { const h = v[s]; o[s] = { up: a[s].up, p: a[s].p, n: h && h.n, f: h && h.f, c: h && h.c, g3: a[s].g3 }; } return o; });
}

/* ---------- 짝짓기 ---------- */
const cost1 = (a, b) => { if (!a && !b) return 0; if (!a || !b) return 0.55; let c = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) * 1.2; if (a.n && b.n) c += (deg(a.n, b.n) + deg(a.f, b.f)) / 180 * 0.5 + a.c.reduce((s, x, i) => s + Math.abs(x - b.c[i]), 0) / 5 * 0.6; else c += 0.25; return c; };
function align(V, A, step = 2) {
  /* 영상의 장면마다 아바타의 장면 하나. 시간은 앞으로만 가고, 한 번에 너무 많이 건너뛰지 않습니다. */
  const n = V.length, m = A.length, up = h => h && h.p[1] > -1,
    /* 한쪽 손만 다르면 조금, 손을 든 때와 내린 때가 다르면 많이 (영상에 없는 손을 아바타가 쓰면 아예 쉬는 장면과 짝지어지던 것을 막음) */
    C = V.map(v => A.map(a => cost1(v.R, a.R.up ? a.R : null) + cost1(v.L, a.L.up ? a.L : null) + ((up(v.R) || up(v.L)) !== (a.R.up || a.L.up) ? 3 : 0))), T = C.map(() => new Float64Array(m).fill(1e9)), B = C.map(() => new Int32Array(m).fill(-1));
  for (let j = 0; j < m; j++) T[0][j] = C[0][j] + j * 0.02;
  for (let i = 1; i < n; i++) for (let j = 0; j < m; j++) for (let k = 0; k <= step * 2 + 1 && k <= j; k++) { const c = T[i - 1][j - k] + C[i][j] + Math.abs(k - step) * 0.06 / step; if (c < T[i][j]) { T[i][j] = c; B[i][j] = j - k; } }
  let j = 0; for (let q = 0; q < m; q++) if (T[n - 1][q] + (m - 1 - q) * 0.01 < T[n - 1][j] + (m - 1 - j) * 0.01) j = q; const at = []; for (let i = n - 1; i >= 0; i--) { at[i] = j; j = B[i][j]; } return at;
}
/* 손을 올린 뒤부터 내리기 전까지의 영상 장면 */
function core(V) {
  const up = v => SIDES.some(s => v[s] && v[s].p[1] > -0.85); let a = V.findIndex(up), b = V.length - 1; while (b > a && !up(V[b])) b--; if (a < 0) return null;
  const sp = i => Math.max(0, ...SIDES.map(s => { const x = V[i - 1] && V[i - 1][s], y = V[i + 1] && V[i + 1][s]; return x && y ? Math.hypot(x.p[0] - y.p[0], x.p[1] - y.p[1]) : 0.3; })); const half = a + ((b - a) >> 1);
  let x = a, y = b; for (let i = a + 1; i < half; i++) if (sp(i) < 0.1 || (sp(i) < sp(i - 1) && sp(i) <= sp(i + 1) && sp(i) < 0.22)) { x = i; break; } for (let i = b - 1; i > half; i--) if (sp(i) < 0.1 || (sp(i) < sp(i + 1) && sp(i) <= sp(i - 1) && sp(i) < 0.22)) { y = i; break; }
  return [x, y];
}
/* 되풀이 횟수: 가장 많이 움직인 쪽으로 오간 횟수와 폭 */
function swings(pts) {
  if (pts.length < 4) return { n: 0, amp: [0, 0] }; const amp = [0, 1].map(k => pct(pts.map(p => p[k]), 0.97) - pct(pts.map(p => p[k]), 0.03)), k = amp[0] > amp[1] ? 0 : 1, th = Math.max(0.05, amp[k] * 0.35); let dir = 0, ref = pts[0][k], n = 0;
  for (const p of pts) { const x = p[k]; if (dir >= 0 && x > ref) { ref = x; if (!dir && x - pts[0][k] > th) { dir = 1; n = 1; } } else if (dir <= 0 && x < ref) { ref = x; if (!dir && pts[0][k] - x > th) { dir = -1; n = 1; } } if (dir > 0 && ref - x > th) { dir = -1; ref = x; n++; } else if (dir < 0 && x - ref > th) { dir = 1; ref = x; n++; } }
  return { n, amp };
}

/* ---------- 몸 뚫기: 만들기 도구의 몸 거리표를 그대로 씁니다 ---------- */
let GRID = null;
async function grid(id) {
  if (GRID && GRID.id === id) return GRID; const info = faceOf(id), z = fs.readFileSync(path.join(ROOT, 'studio/kit', id + '.sdf')), { gunzipSync } = await import('node:zlib'), raw = gunzipSync(z), N = raw.length / 2, row = info.body.grid.n[0], a = new Float32Array(N);
  for (let i = 0, p = 0, d = 0; i < N; i++) { if (i % row === 0) { p = 0; d = 0; } d += ((raw[i] | (raw[N + i] << 8)) << 16) >> 16; p += d; a[i] = p / 20000; }
  return GRID = { id, ...info.body.grid, a };
}
const dist = (G, p) => { const q = p.map((x, i) => (x - G.lo[i]) / G.H), i = q.map(Math.floor); if (i.some((x, k) => x < 0 || x >= G.n[k] - 1)) return 9; const u = q.map((x, k) => x - i[k]); let s = 0; for (let k = 0; k < 8; k++) { const b = [k & 1, (k >> 1) & 1, k >> 2]; s += b.reduce((w, v, j) => w * (v ? u[j] : 1 - u[j]), 1) * G.a[i[0] + b[0] + G.n[0] * (i[1] + b[1] + G.n[1] * (i[2] + b[2]))]; } return s; };
const segDist = (a, b, c, d) => { const u = sub(b, a), v = sub(d, c), w = sub(a, c), A = dot(u, u), B = dot(u, v), C = dot(v, v), Dd = dot(u, w), E = dot(v, w), den = A * C - B * B; let s = den > 1e-9 ? clamp((B * E - C * Dd) / den, 0, 1) : 0; let t = clamp((B * s + E) / (C || 1), 0, 1); s = clamp((B * t - Dd) / (A || 1), 0, 1); return len(sub(a.map((x, i) => x + u[i] * s), c.map((x, i) => x + v[i] * t))); };
const BONES = [[0, 5], [0, 9], [0, 17], [5, 17], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19], [19, 20]];

export async function alone(p, w, A) {
  const G = await grid(p.id), o = { jump: 0, shake: 0, spin: 0, bend: 0, body: 0, cross: 0 };
  const say = (k, v, f) => { if (v > o[k]) { o[k] = v; o[k + 'At'] = f; } };
  for (let f = 0; f < A.length; f++) for (const s of SIDES) {
    const a = A[f][s]; if (!a.up) continue; say('bend', a.bend, f);
    /* 몸 거리표는 두 어깨 가운데가 0 인 자리로 만들어져 있습니다. 손이 드러난 점이 몸 안으로 들어간 깊이. */
    for (const i of [0, 4, 5, 8, 9, 12, 16, 17, 20]) say('body', -dist(G, a.P[i]), f);
    if (f > 1 && f < A.length - 1) {
      const b = A[f - 1][s], c = A[f + 1][s], v1 = sub(a.w, b.w), v2 = sub(c.w, a.w), acc = len(sub(v2, v1)); say('jump', acc, f);
      /* 떨림: 짧은 사이에 앞뒤로 오가는 작은 움직임 */
      if (f > 2 && f < A.length - 2) { const z = A[f - 2][s], y = A[f + 2][s], q = [z, b, a, c, y].map(x => x.w), d = [1, 2, 3, 4].map(i => sub(q[i], q[i - 1])); let t = 0; for (let i = 1; i < 4; i++) if (dot(d[i], d[i - 1]) < 0) t += Math.min(len(d[i]), len(d[i - 1])); say('shake', t, f); }
      say('spin', Math.max(deg(a.n, b.n), deg(a.f, b.f)), f);
    }
  }
  for (let f = 0; f < A.length; f += 1) { const R = A[f].R, L = A[f].L; if (!R.up || !L.up || len(sub(R.w, L.w)) > 0.6) continue; let m = 0; for (const [a, b] of BONES) for (const [c, d] of BONES) if (segDist(R.P[a], R.P[b], L.P[c], L.P[d]) < 0.016) m++; say('cross', m, f); }
  return o;
}

export function compare(V, A, step = 2) {
  const c = core(V); if (!c) return null; const at = align(V, A, step), [x, y] = c, o = { from: x, to: y, at }, I = []; for (let i = x; i <= y; i++) I.push(i); o.turn = r2(pct(I.map(i => V[i].turn || 0), 0.6));
  for (const s of SIDES) {
    const seen = I.filter(i => V[i][s] && V[i][s].p[1] > -0.85), av = I.filter(i => A[at[i]][s].up), h = { seen: r2(seen.length / I.length), av: r2(av.length / I.length) }; o[s] = h;
    const both = seen.filter(i => A[at[i]][s].up), ok = both.filter(i => V[i][s].n && A[at[i]][s].n); h.ok = ok.length; if (both.length < 3) continue;
    const g = i => A[at[i]][s], v = i => V[i][s];
    if (ok.length >= Math.max(3, I.length * 0.25)) {
    h.n = Math.round(pct(ok.map(i => deg(v(i).n, g(i).n)), 0.5)); h.n9 = Math.round(pct(ok.map(i => deg(v(i).n, g(i).n)), 0.85)); h.f = Math.round(pct(ok.map(i => deg(v(i).f, g(i).f)), 0.5)); h.f9 = Math.round(pct(ok.map(i => deg(v(i).f, g(i).f)), 0.85));
    h.c = r2(pct(ok.map(i => Math.max(...[1, 2, 3, 4].map(k => Math.abs(v(i).c[k] - g(i).c[k])))), 0.5)); h.cv = [0, 1, 2, 3, 4].map(k => r2(pct(ok.map(i => v(i).c[k]), 0.5))); h.ca = [0, 1, 2, 3, 4].map(k => r2(pct(ok.map(i => g(i).c[k]), 0.5)));
    }
    const G = both.filter(i => V[i][s].g); h.g = h.back = null;
    if (G.length >= Math.max(3, I.length * 0.2)) {
      /* 사전 영상에서 몸을 옆으로 돌리고 하기도 해서, 아바타를 -35°~35° 돌려 본 것 가운데 낱말 전체로 가장 가까운 각도를 씁니다. */
      const T = [-35, -20, 0, 20, 35].map(d => { const c = Math.cos(d * Math.PI / 180), n = Math.sin(d * Math.PI / 180), L = G.map(i => { const w = A[at[i]][s].g3.map(q => [q[0] * c + q[2] * n, q[1]]), x = V[i][s].g, a = face(x, s), b = face(w, s); return { e: apart(x, w), z: Math.min(Math.abs(a), Math.abs(b)) > 0.12 && a * b < 0 }; }); return { d, m: pct(L.map(q => q.e), 0.5), h: pct(L.map(q => q.e), 0.85), b: L.filter(q => q.z).length / L.length }; }).sort((a, b) => a.m + a.b * 0.5 - b.m - b.b * 0.5)[0];
      h.g = r2(T.m); h.g9 = r2(T.h); h.back = r2(T.b); h.turn = T.d;
    }
    const dx = both.map(i => v(i).p[0] - g(i).p[0]), dy = both.map(i => v(i).p[1] - g(i).p[1]); h.x = r2(pct(dx, 0.5)); h.y = r2(pct(dy, 0.5)); h.p9 = r2(pct(both.map((_, q) => Math.hypot(dx[q], dy[q])), 0.85));
    const sv = swings(both.map(i => v(i).p)), sa = swings(A.slice(at[x], at[y] + 1).filter(a => a[s].up).map(a => a[s].p)); h.sv = [sv.n, ...sv.amp.map(r2)]; h.sa = [sa.n, ...sa.amp.map(r2)];
  }
  const two = I.filter(i => V[i].R && V[i].L && A[at[i]].R.up && A[at[i]].L.up); if (two.length > 3) { const dv = two.map(i => sub(V[i].R.p, V[i].L.p)), da = two.map(i => sub(A[at[i]].R.p, A[at[i]].L.p)); o.rel = [0, 1].map(k => r2(pct(dv.map((v, q) => v[k] - da[q][k]), 0.5))); o.rel9 = r2(pct(dv.map((v, q) => Math.hypot(v[0] - da[q][0], v[1] - da[q][1])), 0.85)); }
  return o;
}

/* 뼈에서 바로 잰 것(a)과, 그린 영상을 손 찾기로 다시 읽어 잰 것(b)을 합칩니다. 둘 다 다르다고 할 때만 다른 것으로 보려고 항목마다 작은 쪽을 씁니다. */
export function both(a, b) {
  if (!a || !b) return a || b; const o = { ...a };
  for (const s of SIDES) { const x = { ...a[s] }, y = b[s]; for (const k of ['n', 'n9', 'f', 'f9', 'c']) if (x[k] != null && y[k] != null && y[k] < x[k]) { x[k] = y[k]; if (k === 'c') { x.cv = y.cv; x.ca = y.ca; } } if (x.p9 != null && y.p9 != null && y.p9 < x.p9) { x.p9 = y.p9; x.x = y.x; x.y = y.y; } o[s] = x; }
  if (a.rel && b.rel && b.rel9 < a.rel9) { o.rel = b.rel; o.rel9 = b.rel9; } return o;
}

/* 아바타를 사전 영상과 같은 크기의 영상으로 그립니다. 같은 손 찾기 도구로 다시 읽어, 도구가 잘못 읽는 버릇이 양쪽에 똑같이 들어가게 합니다. */
export function render(p, w, file) {
  const W = 408, H = 466, L = []; for (let f = 0; f < w.frames; f += 2) { D.pose(p, w, f); L.push(Buffer.from(D.draw(p, W, H, { h: 2.35, at: [0, 0.02, 0.12] }))); }
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', '15', '-i', '-', '-pix_fmt', 'yuv420p', '-crf', '14', file], { input: Buffer.concat(L), maxBuffer: 1 << 26 }); if (r.status) throw new Error(String(r.stderr));
}

/* 이 값을 넘으면 이상하다고 봅니다. 앱의 낱말과, 고치기 전의 틀린 판을 재어 정했습니다(tools/README-아바타점검.md). */
export const LIMIT = { g: 0.6, g9: 0.95, back: 0.3, c: 0.5, xy: 0.38, p9: 0.56, rel: 0.4, rel9: 0.62, jump: 0.09, shake: 0.03, spin: 40, bend: 82, body: 0.045, cross: 10 };
export function judge(c, a) {
  const L = LIMIT, more = c ? Math.max(0, c.turn - 0.4) * 0.5 : 0, out = [], N = { R: '오른손', L: '왼손' };
  if (!c) out.push('영상에서 손을 읽지 못함');
  else {
    for (const s of SIDES) { const h = c[s], m = N[s]; if (h.seen > 0.55 && h.av < 0.35) out.push(`${m}을 쓰는 수어인데 아바타가 쓰지 않음`); if (h.seen < 0.15 && h.av > 0.6) out.push(`${m}을 쓰지 않는데 아바타가 씀`); if (!h.sv) continue;
      if (h.g != null) { if (h.g > L.g || h.g9 > L.g9) out.push(`${m} 방향이나 모양 ${h.g}(심한 곳 ${h.g9})`); if (h.back > L.back) out.push(`${m} 손등과 손바닥이 뒤집힘 ${Math.round(h.back * 100)}%`); } if (h.n != null) { if (h.c > L.c && !(h.g < 0.45 && h.c < 0.7)) out.push(`${m} 손 모양 ${h.c} 영상 ${h.cv} 아바타 ${h.ca}`); } if (Math.abs(h.x) > L.xy + more || Math.abs(h.y) > L.xy || h.p9 > L.p9 + more) out.push(`${m} 자리 옆 ${h.x} 위 ${h.y}(심한 곳 ${h.p9})`);
      const [nv, xv, yv] = h.sv, [na, xa, ya] = h.sa, big = Math.max(xv, yv), ba = Math.max(xa, ya); if (Math.abs(nv - na) > 2 && Math.max(big, ba) > 0.15) out.push(`${m} 오간 횟수 영상 ${nv} 아바타 ${na}`); if (Math.max(big, ba) > 0.25 && (big > ba * 2.4 + 0.08 || ba > big * 2.4 + 0.08)) out.push(`${m} 움직인 폭 영상 ${xv},${yv} 아바타 ${xa},${ya}`); }
    if (c.rel && (Math.abs(c.rel[0]) > L.rel + more || Math.abs(c.rel[1]) > L.rel || c.rel9 > L.rel9 + more)) out.push(`두 손 사이 ${c.rel}(심한 곳 ${c.rel9})`);
  }
  if (a.jump > L.jump) out.push(`손이 튐 ${r2(a.jump)} (${a.jumpAt}번째)`); if (a.spin > L.spin) out.push(`손이 한 번에 ${Math.round(a.spin)}° 돌아감 (${a.spinAt}번째)`); if (a.shake > L.shake) out.push(`손이 떨림 ${r2(a.shake)} (${a.shakeAt}번째)`); if (a.bend > L.bend) out.push(`손목이 ${Math.round(a.bend)}° 꺾임 (${a.bendAt}번째)`); if (a.body > L.body) out.push(`손이 몸이나 얼굴 속으로 ${r2(a.body)} (${a.bodyAt}번째)`); if (a.cross > L.cross) out.push(`두 손이 서로 뚫음 ${a.cross}곳 (${a.crossAt}번째)`);
  return out;
}

/* ---------- 나란히 보기 ---------- */
export function strip(p, w, V, c, mp4, file, cols = 8) {
  const W = 210, H = 240, S = c ? c : { from: 0, to: V.length - 1, at: V.map((_, i) => i * 2) }, a = Math.max(0, S.from - 2), b = Math.min(V.length - 1, S.to + 1), pick = Array.from({ length: cols }, (_, k) => Math.round(a + (b - a) * k / (cols - 1)));
  const out = new Uint8Array(W * cols * H * 3 * 3), put = (im, cx, cy) => { for (let y = 0; y < H; y++) out.set(im.subarray(y * W * 3, (y + 1) * W * 3), ((cy * H + y) * W * cols + cx * W) * 3); };
  const G = [0, 0, W, H]; void G;
  pick.forEach((i, k) => {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(Math.max(0, V[i].t)), '-i', mp4, '-frames:v', '1', '-vf', `crop=408:466:146:0,scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 }); if (r.stdout.length === W * H * 3) put(r.stdout, k, 0);
    D.pose(p, w, S.at[i]); put(D.draw(p, W, H, { h: 2.25, at: [0, 0.02, 0.12] }), k, 1); put(D.draw(p, W, H, { yaw: 60, h: 2.25, at: [0, 0.02, 0.25] }), k, 2);
  });
  D.png(out, W * cols, H * 3, file);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'tools/sign-check.mjs')) {
  const arg = process.argv.slice(2), opt = n => { const i = arg.indexOf(n); return i < 0 ? '' : arg.splice(i, 2)[1]; }, who = opt('--who') || 'mina', mot = opt('--motions') || path.join(ROOT, 'avatar/motions', who), pic = opt('--strip'), json = opt('--json'), film = opt('--render'), seen = opt('--seen'), dir = arg.shift();
  const by = new Map(items().map(i => [i.w, i.v.split('/').pop()])), p = await D.person(who), res = []; let bad = 0;
  for (const x of arg) {
    const id = by.get(x) || x, f = path.join(dir, id + '.json'), m = path.join(mot, id + '.json'); if (!fs.existsSync(f) || !fs.existsSync(m)) { console.log(x, '파일 없음', !fs.existsSync(f) ? f : m); bad++; continue; }
    const w = unpack(fs.readFileSync(m, 'utf8')); if (film) { fs.mkdirSync(film, { recursive: true }); render(p, w, path.join(film, id + '.mp4')); continue; }
    const V = fromVideo(JSON.parse(fs.readFileSync(f, 'utf8'))), A = fromAvatar(p, w), sf = seen && path.join(seen, id + '.json'), S = sf && fs.existsSync(sf) ? fromRender(JSON.parse(fs.readFileSync(sf, 'utf8')), A) : null, c = V && both(compare(V, A), S && compare(V, S, 1)), a = await alone(p, w, A), why = judge(c, a); if (why.length) bad++;
    console.log(why.length ? '이상' : '통과', w.word, why.join(' / ')); if (c) { const { at, ...rest } = c; res.push({ word: w.word, id, why, c: rest, a }); } else res.push({ word: w.word, id, why, a });
    if (pic) { fs.mkdirSync(pic, { recursive: true }); strip(p, w, V, c, path.join(dir, id + '.mp4'), path.join(pic, id + '.png')); }
  }
  if (json) fs.writeFileSync(json, JSON.stringify(res)); process.exitCode = bad ? 1 : 0;
}
