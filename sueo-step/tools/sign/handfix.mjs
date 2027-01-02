/* 손 생김새를 사람 손 비율로 (개발용, 한 번 돌림).  node handfix.mjs <고치기 전 head·body 파일 폴더>
   엄지: 뿌리 관절을 손목에서 앞으로 옮기고 마디를 줄임. 굵기는 [마디 시작, 마디 끝] 배수로, 뿌리는 도톰하고 끝은 가늘게. 물갈퀴(cm)는 엄지와 검지 사이 골을 채움. 새끼와 약지 뿌리를 조금 뒤로 물려 손마루가 둥글게(첫마디를 조금 늘려 손끝 자리는 거의 그대로), 손목은 잘록하게.
   관절 자리(뼈), 살갗, 결 방향을 함께 고치므로 여러 번 돌려도 같은 결과가 나옵니다(늘 고치기 전 파일에서 시작). */
import fs from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { ROOT, add, sub, mul, dot, cross, unit, len, clamp, ss, Q } from './body.mjs';
/* 손목에서 잰 cm: [손끝 쪽, 위, 엄지 쪽] */
export const SHAPE = { 뿌리: [1.6, -0.7, 1.75], 첫: { 쪽: [0.72, -0.05, 0.69], 길이: 2.5, 굵기: [1, 1.18] }, 둘: { 쪽: [0.735, -0.05, 0.68], 길이: 1.55, 굵기: [1.18, 1.08] }, 셋: { 길이: 1.25, 굵기: [1.08, 0.95] }, 물갈퀴: 0.8, 물림: [0, 0, 0, 0.18, 0.55], 늘림: [0, 0, 0, 0.15, 0.4], 손목: [0.8, 0.9], 모서리: 0.3, 마루: 0.16, 소매: 0.78 };
if (process.env.HAND) { const h = JSON.parse(process.env.HAND); for (const k in h) SHAPE[k] = Array.isArray(h[k]) || typeof h[k] !== 'object' ? h[k] : { ...SHAPE[k], ...h[k] }; }
const src = process.argv[2]; if (!src) { console.log('고치기 전 파일 폴더를 적어 주세요'); process.exit(1); }
for (const who of ['woman', 'man']) for (const part of ['head', 'body']) {
  const raw = Buffer.from(gunzipSync(fs.readFileSync(`${src}/${part}-${who}.bin`))), n = raw.readUInt32LE(12), js = JSON.parse(raw.subarray(20, 20 + n).toString()), o0 = 28 + n, no = Object.fromEntries(js.nodes.map((x, i) => [x.name, i])), up = {}; js.nodes.forEach((x, i) => (x.children || []).forEach(c => { up[c] = i; }));
  const world = i => { let t = [0, 0, 0]; for (let k = i; k !== undefined; k = up[k]) t = add(t, js.nodes[k].translation || [0, 0, 0]); return t; };
  const view = a => { const c = js.accessors[a], v = js.bufferViews[c.bufferView], z = { 5126: 4, 5123: 2, 5122: 2, 5121: 1, 5120: 1, 5125: 4 }[c.componentType], k = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[c.type], st = v.byteStride || z * k, o = o0 + (v.byteOffset || 0) + (c.byteOffset || 0), rd = { 5126: 'readFloatLE', 5123: 'readUInt16LE', 5121: 'readUInt8', 5120: 'readInt8', 5122: 'readInt16LE', 5125: 'readUInt32LE' }[c.componentType]; return { c, n: c.count, get: (i, j) => raw[rd](o + i * st + j * z), put: (i, j, x) => { const q = o + i * st + j * z; if (c.componentType === 5126) raw.writeFloatLE(x, q); else if (c.componentType === 5120) raw.writeInt8(Math.round(clamp(x, -1, 1) * 127), q); else raw.writeInt16LE(Math.round(clamp(x, -1, 1) * 32767), q); } }; };
  for (const s of 'LR') {
    const g = s === 'L' ? 1 : -1, W = world(no[s + '_Hand']), to = v => { const e = sub(v, W); return [e[0] * g * 100, e[1] * 100, e[2] * 100]; }, back = e => add(W, [e[0] * g / 100, e[1] / 100, e[2] / 100]);
    const N = k => s + '_Finger' + k, old = {}, nw = {}; for (let k = 0; k < 5; k++) for (const e of ['', '1', '2', '2_end']) old[k + e] = to(world(no[N(k + e)]));
    for (let k = 1; k < 5; k++) for (const e of ['', '1', '2', '2_end']) nw[k + e] = sub(old[k + e], [SHAPE.물림[k] - (e ? SHAPE.늘림[k] : 0), 0, 0]);
    const d1 = unit(SHAPE.첫.쪽), d2 = unit(SHAPE.둘.쪽); nw['0'] = SHAPE.뿌리; nw['01'] = add(nw['0'], mul(d1, SHAPE.첫.길이)); nw['02'] = add(nw['01'], mul(d2, SHAPE.둘.길이)); nw['02_end'] = add(nw['02'], mul(d2, len(sub(old['02_end'], old['02'])) * 0.7));
    const seg = (a, b, a2, dir, k, r) => { const d = unit(sub(b, a)), L = len(sub(b, a)), ax = cross(d, dir), q = len(ax) < 1e-6 ? Q.id : Q.norm([...ax, 1 + dot(d, dir)]); return v => { const e = sub(v, a), t = dot(e, d), x = sub(e, mul(d, t)); return add(a2, Q.rot(q, add(mul(d, t * k), mul(x, r[0] + (r[1] - r[0]) * clamp(t / L, 0, 1))))); }; };
    /* 손등 끝을 둥글게: 뿌리를 물린 만큼 손등도 물리고, 새끼 쪽 모서리를 깎고, 손마루마다 살짝 솟게 */
    const rec = z => SHAPE.물림[3] * ss(0, -1, z) + (SHAPE.물림[4] - SHAPE.물림[3]) * ss(-1, -2.3, z), knob = v => { const e = ss(2.5, 5, v[0]); let y = v[1], z = v[2]; if (z < -1.6) z = -1.6 + (z + 1.6) * (1 - SHAPE.모서리 * e); if (y > 0) { for (let k = 1; k < 5; k++) { const c = nw[k], d2 = ((v[0] - c[0] - 0.1) / 0.75) ** 2 + ((z - c[2]) / 0.5) ** 2; y += SHAPE.마루 * Math.exp(-d2); } } return [v[0], y, z]; };
    const T = { Hand: v => { const t = ss(0.2, 3.4, v[0]), z = SHAPE.손목[0] + (1 - SHAPE.손목[0]) * t, y = SHAPE.손목[1] + (1 - SHAPE.손목[1]) * t; return knob([v[0] - rec(v[2]) * ss(2.2, 4.8, v[0]), -0.2 + (v[1] + 0.2) * y, 0.2 + (v[2] - 0.2) * z]); } }; T.Forearm = T.Hand;
    for (let k = 1; k < 5; k++) for (const e of ['', '1', '2']) T['Finger' + k + e] = v => (e ? sub(v, [SHAPE.물림[k] - SHAPE.늘림[k], 0, 0]) : knob(sub(v, [SHAPE.물림[k] - SHAPE.늘림[k] * clamp((v[0] - old[k][0]) / (old[k + '1'][0] - old[k][0]), 0, 1), 0, 0])));
    T.Finger0 = seg(old['0'], old['01'], nw['0'], d1, SHAPE.첫.길이 / len(sub(old['01'], old['0'])), SHAPE.첫.굵기); T.Finger01 = seg(old['01'], old['02'], nw['01'], d2, SHAPE.둘.길이 / len(sub(old['02'], old['01'])), SHAPE.둘.굵기);
    const me = js.meshes.find(m => m.name === `Hand${s}_SKIN`);
    if (me) {
      const A = me.primitives[0].attributes, P = view(A.POSITION), R = view(A.NORMAL), J = view(A.JOINTS_0), We = view(A.WEIGHTS_0), ix = view(me.primitives[0].indices), jt = js.skins[0].joints.map(j => js.nodes[j].name.slice(2)), ws = We.c.componentType === 5126 ? 1 : We.c.componentType === 5121 ? 255 : 65535;
      const V = Array.from({ length: P.n }, (_, i) => to([0, 1, 2].map(k => P.get(i, k)))), dd = unit(sub(old['02'], old['01'])), top = Math.max(...V.filter((_, i) => [0, 1, 2, 3].some(c => We.get(i, c) / ws > 0.9 && jt[J.get(i, c)] === 'Finger02')).map(v => dot(sub(v, old['02']), dd)));
      T.Finger02 = seg(old['02'], add(old['02'], mul(dd, top)), nw['02'], d2, SHAPE.셋.길이 / top, SHAPE.셋.굵기);
      const X = V.map((v, i) => { let o = [0, 0, 0], w = 0; for (let c = 0; c < 4; c++) { const k = We.get(i, c) / ws; if (k < 1e-4) continue; const f = T[jt[J.get(i, c)]] || (x => x); o = add(o, mul(f(v), k)); w += k; } o = mul(o, 1 / w); if (SHAPE.물갈퀴) { const c = mul(add(nw['01'], nw['1']), 0.5), dir = unit(add(d2, [1, 0, 0])), q = sub(o, c), t = dot(q, dir), side = len(sub(q, mul(dir, t))); o = add(o, mul(dir, SHAPE.물갈퀴 * Math.exp(-((t / 1.3) ** 2) - (side / 1.0) ** 2))); } return back(o); });
      X.forEach((v, i) => v.forEach((x, k) => P.put(i, k, x))); P.c.min = [0, 1, 2].map(k => Math.min(...X.map(v => v[k]))); P.c.max = [0, 1, 2].map(k => Math.max(...X.map(v => v[k])));
      const key = V.map(v => v.map(x => x.toFixed(3)).join()), sum = {}; for (let i = 0; i < ix.n; i += 3) { const [a, b, c] = [0, 1, 2].map(k => ix.get(i + k, 0)), m = cross(sub(X[b], X[a]), sub(X[c], X[a])); for (const k of [a, b, c]) sum[key[k]] = add(sum[key[k]] || [0, 0, 0], m); } key.forEach((k, i) => unit(sum[k]).forEach((x, c) => R.put(i, c, x)));
      console.log(who, s, '엄지 끝마디', top.toFixed(2), '→', SHAPE.셋.길이);
    }
    /* 소매 끝을 손목에 맞게 조금 조임: 헐렁하면 손목이 꺾일 때 손이 소매에서 떨어져 보임 */
    const E = to(world(no[s + '_Forearm'])), arm = unit(E); for (const m of part === 'body' ? js.meshes.filter(x => /CLOTH/.test(x.name)) : []) for (const pr of m.primitives) {
      const A = pr.attributes, P = view(A.POSITION); if (P.c.componentType !== 5126) continue; const X = []; for (let i = 0; i < P.n; i++) { const w = [0, 1, 2].map(k => P.get(i, k)), v = to(w), t = dot(v, arm), c = mul(arm, t), r = sub(v, c); if (t < -2 || t > 8 || len(r) > 7) { X.push(w); continue; } const q = back(add(c, mul(r, 1 - (1 - SHAPE.소매) * ss(8, 2.5, t)))); q.forEach((x, k) => P.put(i, k, x)); X.push(q); }
      P.c.min = [0, 1, 2].map(k => Math.min(...X.map(v => v[k]))); P.c.max = [0, 1, 2].map(k => Math.max(...X.map(v => v[k])));
    }
    const sets = []; for (const k in nw) sets.push([no[N(k)], back(nw[k])]); const pw = Object.fromEntries(sets); for (const [i, t] of sets) { const u = up[i]; js.nodes[i].translation = sub(t, pw[u] || world(u)).map(x => Math.round(x * 1e6) / 1e6); }
    for (const sk of js.skins) { const M = view(sk.inverseBindMatrices); sk.joints.forEach((j, i) => { if (pw[j]) pw[j].forEach((x, k) => M.put(i, 12 + k, -x)); }); }
  }
  let t = Buffer.from(JSON.stringify(js)); while (t.length % 4) t = Buffer.concat([t, Buffer.from(' ')]); const bin = raw.subarray(20 + n), h = Buffer.alloc(20); raw.copy(h, 0, 0, 20); h.writeUInt32LE(20 + t.length + bin.length, 8); h.writeUInt32LE(t.length, 12); fs.writeFileSync(`${ROOT}avatar/our/${part}-${who}.bin`, gzipSync(Buffer.concat([h, t, bin]), { level: 9, memLevel: 8 }));
}
