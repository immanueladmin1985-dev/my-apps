/* 수어 적은 것(signs.mjs)을 동작 파일로 만듭니다.  node make.mjs <만들 폴더> [낱말...]
   때(v)는 사전 영상의 장면 번호라서 빠르기가 영상과 같습니다. 사전 영상에서 읽은 점(S30 폴더)은 고개, 몸, 표정에만 씁니다. */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, person, fk, Q, add, sub, mul, dot, cross, len, unit, mix, clamp, ss, at, hand, onFace, unpack, frame } from './body.mjs';
import { shape, flat, fingers, handQ, arm, elbows, armBones } from './pose.mjs';
import { video } from './video.mjs';
const mir = v => [-v[0], v[1], v[2]];
/* 기울기가 뒤집히는 곳에서 멈추고, 지나가는 곳은 부드럽게 잇는 길 */
function track(T, V) {
  const n = T.length, D = V[0].length, M = V.map((_, i) => V[0].map((__, c) => { if (!i || i === n - 1) return 0; const a = (V[i][c] - V[i - 1][c]) / (T[i] - T[i - 1]), b = (V[i + 1][c] - V[i][c]) / (T[i + 1] - T[i]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }));
  return t => { if (t <= T[0]) return V[0].slice(); if (t >= T[n - 1]) return V[n - 1].slice(); let k = 0; while (t > T[k + 1]) k++; const h = T[k + 1] - T[k], x = (t - T[k]) / h, x2 = x * x, x3 = x2 * x, o = new Array(D); for (let c = 0; c < D; c++) o[c] = V[k][c] * (2 * x3 - 3 * x2 + 1) + M[k][c] * h * (x3 - 2 * x2 + x) + V[k + 1][c] * (3 * x2 - 2 * x3) + M[k + 1][c] * h * (x3 - x2); return o; };
}
let REST = null;
export function restPose(p) { if (REST && REST.p === p) return REST; const w = unpack(fs.readFileSync(ROOT + 'avatar/motions/mina/MOV000255212.json', 'utf8')), q = {}; p.rig.bones.forEach((b, i) => { q[b] = Q.norm([w.q[i * 4], w.q[i * 4 + 1], w.q[i * 4 + 2], w.q[i * 4 + 3]]); }); return (REST = { p, q, p0: w.p0 }); }

export function make(word, S, p = person('woman')) {
  const V = video(S.영상, S), R0 = restPose(p), lead = S.앞 ?? 5, tail = S.뒤 ?? 8, fps = V ? V.fps : 30, v0 = S.시작, v1 = S.끝, sp = S.빠르기 || 1, N = Math.round(lead + (v1 - v0) / fps * 30 / sp + tail), fv = v => lead + (v - v0) / fps * 30 / sp, vf = i => v0 + (i - lead) * sp * fps / 30;
  /* 쉬는 자세의 손: 손목 자리, 손끝과 손바닥 쪽, 손가락 */
  const base = fk(p, b => R0.q[b] || null, [0, 0, 0]);
  /* 고개와 몸 */
  const HD = S.머리 && track(S.머리.map(k => fv(k[0])), S.머리.map(k => k.slice(1))), BD = S.몸 && track(S.몸.map(k => fv(k[0])), S.몸.map(k => k.slice(1)));
  const on = i => ss(0, 9, i) * ss(N - 1, N - 10, i), body = Array.from({ length: N }, (_, i) => { const k = on(i), h = HD ? HD(i) : V ? V.head(vf(i)).map((x, c) => x * (S.고개 ?? [0.7, 0.7, 0.7])[c]) : [0, 0, 0], b = BD ? BD(i) : V ? V.body(vf(i)).map(x => x * (S.몸통 ?? 0.6)) : [0, 0]; return { h: h.map(x => x * k * Math.PI / 180), b: b.map(x => x * k * Math.PI / 180) }; });
  const breathe = i => 0.0;
  const trunk = (i, up) => { const { h, b } = body[i], yw = Q.axis([0, 1, 0], b[0] / 2), rl = Q.axis([0, 0, 1], (b[1] || 0) / 2), sp1 = Q.mul(yw, rl), o = { Spine1: sp1, Spine2: sp1 }, want = Q.mul(Q.mul(Q.axis([0, 1, 0], h[1]), Q.axis([1, 0, 0], h[0])), Q.axis([0, 0, 1], h[2])), loc = Q.mul(Q.inv(Q.mul(sp1, sp1)), want); o.Neck = Q.slerp(Q.id, loc, 0.4); o.Head = Q.mul(Q.inv(o.Neck), loc); for (const s of 'LR') { const g = s === 'R' ? -1 : 1, r = R0.q[s + '_Clavicle']; o[s + '_Clavicle'] = Q.mul(Q.axis([0, 0, 1], g * up[s][i] * Math.PI / 180), r); } return o; };
  const sides = ['L', 'R'].filter(s => S[s === 'R' ? '오른' : '왼']), up = { R: new Array(N).fill(0), L: new Array(N).fill(0) }, out = {};
  /* 먼저 정해 둘 손: 다른 손에 대는 손은 나중에 */
  const ref = s => (S[s === 'R' ? '오른' : '왼'] || []).some(k => k.자리 && k.자리.다른손); sides.sort((a, b) => ref(a) - ref(b)); if (sides.length === 2 && ref(sides[0]) && ref(sides[1])) throw new Error('두 손이 서로를 기준으로 삼음');
  let BT = null; const rebuild = () => { BT = Array.from({ length: N }, (_, i) => { const t = trunk(i, up), o = {}; for (const s of Object.keys(out)) Object.assign(o, out[s][i]); return fk(p, b => o[b] || t[b] || R0.q[b] || null, [0, breathe(i), 0]); }); }; rebuild();
  const report = {};
  for (const s of sides) {
    const g = s === 'R' ? -1 : 1, H = hand(p, s), wb = p.no[s + '_Hand'], r = base[wb], rq = Q.mul(r.q, Q.inv(p.rest[wb].q)), rest = { t: 0, f: Q.rot(rq, H.f0), n: Q.rot(rq, H.n0), h: flat(shape(REST_HAND)), P: () => r.t, k: '손목', rest: 1 };
    /* 같은 모양이 이어지면 적지 않아도 됩니다. */
    let last = {}; const K = [{ ...rest, t: lead - 3 }]; for (const k of S[s === 'R' ? '오른' : '왼']) { const m = { ...last, ...k }; if (!k.자리) m.자리 = last.자리; last = m; const t0 = fv(k.v), e = { t: t0, f: unit(m.끝), n: m.바닥, h: flat(shape(m.손)), k: m.자리.손 || '손속', j: m.자리, el: m.팔꿈치, raw: m }; K.push(e); if (k.멈춤) K.push({ ...e, t: fv(k.v + k.멈춤), hold: 1 }); } K.push({ ...rest, t: N - 4 });
    for (let i = 1; i < K.length; i++) if (K[i].t <= K[i - 1].t) throw new Error(`${word} ${s}: 때가 거꾸로임 ${K[i - 1].t} → ${K[i].t}`);
    for (const e of K) if (!e.P) { const j = e.j, lift = j.띄움 ?? 0, mv = j.옮김 || [0, 0, 0]; if (j.얼굴) e.P = i => { const q = onFace(p, BT[i], j.얼굴); return add(add(q.p, mul(q.n, lift)), mv); }; else if (j.다른손) { const o = s === 'R' ? 'L' : 'R'; e.P = i => { const q = at(BT[i], hand(p, o), j.다른손), d = j.쪽 ? Q.rot(Q.mul(BT[p.no[o + '_Hand']] ? BT[i][p.no[o + '_Hand']].q : Q.id, Q.id), j.쪽) : [0, 0, 0]; return add(add(q, mul(d, lift)), mv); }; } else e.P = () => [j.몸[0], j.몸[1] + 124.7, j.몸[2]]; }
    const T = K.map(k => k.t), lag = 0, ft = track(T, K.map(k => k.f)), nt = track(T, K.map(k => unit(sub(k.n, mul(unit(k.f), dot(k.n, unit(k.f))))))), ht = track(T, K.map(k => k.h));
    /* 손목에서 본 손의 점 k 의 자리 */
    const off = (name, q, h) => { const fg = fingers(p, s, h), B = new Array(p.bones.length); p.bones.forEach((b, i) => { if (i === wb) B[i] = { q, t: [0, 0, 0] }; else if (b.up >= 0 && B[b.up]) B[i] = { q: Q.mul(B[b.up].q, fg[b.name] || b.q), t: add(B[b.up].t, Q.rot(B[b.up].q, b.t)) }; }); return at(B, H, name); };
    const q = [], h = [], Wt = []; for (let i = 0; i < N; i++) { q.push(handQ(s, ft(i), nt(i))); h.push(ht(i)); }
    const kq = K.map(k => handQ(s, k.f, k.n));
    for (let i = 0; i < N; i++) {
      let a = 0; while (a < K.length - 2 && i > K[a + 1].t) a++; const A = K[a], B = K[a + 1], go = name => { /* 점 name 이 네 자세에서 있던 곳을 잇는 길 */ const L = [a - 1, a, a + 1, a + 2].filter(x => x >= 0 && x < K.length), P = L.map(x => { const k = K[x], w = k.P(i); return k.k === name ? w : add(sub(w, off(k.k, kq[x], k.h)), off(name, kq[x], k.h)); }); return track(L.map(x => K[x].t), P)(clamp(i, A.t, B.t)); };
      const Wa = sub(go(A.k), off(A.k, q[i], h[i])); if (A.k === B.k) { Wt.push(Wa); continue; } const Wb = sub(go(B.k), off(B.k, q[i], h[i])); Wt.push(mix(Wa, Wb, ss(0, 1, (i - A.t) / (B.t - A.t))));
    }
    /* 손이 얼굴 높이보다 올라가면 어깨도 조금 들림 */
    for (let i = 0; i < N; i++) up[s][i] = (S.어깨 ?? 1) * 7 * ss(112, 150, Wt[i][1]); rebuild();
    const X = Wt.map((W, i) => { const o = { B: BT[i], S: BT[i][p.no[s + '_UpperArm']].t, W, q: q[i] }; let a = 0; while (a < K.length - 2 && i > K[a + 1].t) a++; if (K[a].el || K[a + 1].el) o.el = unit(mix(K[a].el || K[a + 1].el, K[a + 1].el || K[a].el, clamp((i - K[a].t) / (K[a + 1].t - K[a].t), 0, 1))); return o; }), ph = elbows(p, s, X);
    report[s] = { over: 0, flex: 0, dev: 0, tw: 0 };
    out[s] = X.map((x, i) => { const A = arm(p, s, x.S, x.W, x.q, ph[i]), o = { ...armBones(p, s, BT[i], A, x.q), ...fingers(p, s, h[i]) }, k = ss(1, 6, i) * ss(N - 2, N - 7, i); const c = report[s]; if (k === 1) { c.over = Math.max(c.over, A.over); if (Math.abs(A.flex) > Math.abs(c.flex)) c.flex = A.flex; if (Math.abs(A.dev) > Math.abs(c.dev)) c.dev = A.dev; if (Math.abs(A.tw) > Math.abs(c.tw)) c.tw = A.tw; } if (k < 1) for (const b in o) o[b] = Q.slerp(R0.q[b], o[b], k); return o; });
    c0(report[s]); rebuild();
  }
  /* 동작 파일 모양으로 */
  const fx = V ? V.face(i => vf(i), N, on, S) : Array.from({ length: N }, () => ({ AU_12_LipCornerPuller: 0.25, AU_06_CheekRaiser: 0.1 })), fxNames = [...new Set(fx.flatMap(e => Object.keys(e)))], qs = [];
  for (let i = 0; i < N; i++) { const t = trunk(i, up), o = {}; for (const s of Object.keys(out)) Object.assign(o, out[s][i]); for (const b of p.rig.bones) qs.push(...(o[b] || t[b] || R0.q[b] || Q.id)); }
  const first = sides.map(s => S[s === 'R' ? '오른' : '왼'][0].v), lasts = sides.map(s => { const k = S[s === 'R' ? '오른' : '왼'].at(-1); return k.v + (k.멈춤 || 0); });
  return { report, motion: { word, ab: [Math.round(fv(Math.min(...first))), Math.round(fv(Math.max(...lasts)))], frames: N, p0: R0.p0, p: new Array(N * 3).fill(0), q: Int16Array.from(qs.map(x => Math.round(clamp(x, -1, 1) * 32767))), fxNames, fx: Uint8Array.from(fx.flatMap(e => fxNames.map(k => Math.min(255, Math.max(0, Math.round((e[k] || 0) * 150)))))) } };
}
const c0 = r => { r.tw = Math.round(r.tw * 180 / Math.PI); r.flex = Math.round(r.flex); r.dev = Math.round(r.dev); r.over = +r.over.toFixed(1); };
const REST_HAND = { 손가락: [[18, 26, 16], [24, 32, 20], [28, 38, 24], [32, 42, 26]], 벌림: [3, 0, -2, -4], 엄지: { 벌림: 24, 앞: 26, 굽힘: [10, 14] } };
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
export const pack = m => JSON.stringify({ ...m, q: b64(m.q), fx: b64(m.fx) });
if (process.argv[1].endsWith('make.mjs')) {
  const [, , dir, ...L] = process.argv, { SIGNS } = await import(process.env.SIGNS ? path.resolve(process.env.SIGNS) : './signs.mjs'); fs.mkdirSync(dir, { recursive: true }); const p = person('woman');
  for (const w of L.length ? L : Object.keys(SIGNS)) { try { const m = make(w, SIGNS[w], p); fs.writeFileSync(path.join(dir, SIGNS[w].영상 + '.json'), pack(m.motion)); console.log(w, SIGNS[w].영상, m.motion.frames, m.motion.ab.join('-'), JSON.stringify(m.report)); } catch (e) { console.log(w, e.stack.slice(0, 400)); } }
}
