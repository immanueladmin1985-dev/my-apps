/* 손 생김새(handmake.mjs)를 바꾼 뒤 한 번: 예전 손으로 닿아 있던 손끝이 새 손에서도 닿게 동작 파일을 조금만 고칩니다.
   node refit.mjs <예전 아바타 폴더(avatar/our 가 든 곳의 tools/sign/body.mjs)> <나온 동작 폴더> [몇 번째] [몇 조각]
   엄지와 다른 손가락이 맞닿은 것은 그 두 손가락만, 얼굴이나 다른 손에 닿은 것은 팔만 움직입니다. 그 밖의 장면은 그대로입니다. */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as N from './body.mjs';
import { SIGNS } from './signs.mjs';
import { pack } from './make.mjs';
const { Q, add, sub, mul, dot, cross, unit, len, mix, clamp, ss } = N, [, , oldf, outd, K = 0, M = 1] = process.argv, O = await import(pathToFileURL(path.resolve(oldf)).href), SRC = process.env.MOT || N.ROOT + 'avatar/motions/mina/', skip = new Set(Object.values(SIGNS).map(s => s.영상 + '.json')), po = O.person('woman'), pn = N.person('woman'), NM = ['5지', '1지', '2지', '3지', '4지'], log = [];
const rig = pn.rig.bones, ix = Object.fromEntries(rig.map((b, i) => [b, i]));
const sm = (A, g) => A.map((_, i) => { let a = Array.isArray(A[0]) ? A[0].map(() => 0) : 0, w = 0; for (let e = -Math.ceil(3 * g); e <= Math.ceil(3 * g); e++) { const k = Math.exp(-e * e / 2 / g / g), x = A[clamp(i + e, 0, A.length - 1)]; w += k; a = Array.isArray(x) ? a.map((y, c) => y + x[c] * k) : a + x * k; } return Array.isArray(a) ? a.map(x => x / w) : a / w; });
/* 손가락 둘을 돌려 맞닿게: 엄지 뿌리 두 방향과 마디 둘, 짝 손가락 뿌리와 가운데 */
function pinch(p, s, loc, k, want) {
  const nm = ['0', '01', '02', `${k}`, `${k}1`, `${k}2`].map(x => `${s}_Finger${x}`), g = s === 'R' ? -1 : 1, h = N.hand(p, s), zx = [0, 0, -g], R = b => p.bones[p.no[b]].t, chain = (names, L, q) => { let r = Q.id, t = [0, 0, 0]; names.forEach((b, i) => { t = add(t, Q.rot(r, R(b))); r = Q.mul(r, L[b]); }); return { t, r }; };
  const c1 = nm.slice(0, 3), c2 = nm.slice(3), v1 = h.pt['5지속'].v, v2 = h.pt[NM[k] + '속'].v, d1 = unit(sub(R(nm[2]), [0, 0, 0])), hx = unit(cross(d1, [0, -1, 0]));
  const pose = x => { const L = {}; nm.forEach(b => { L[b] = loc[b]; }); L[nm[0]] = Q.mul(Q.mul(Q.axis([0, 1, 0], x[0]), Q.axis(unit([0.3, 0, 1]), x[1])), loc[nm[0]]); L[nm[1]] = Q.mul(loc[nm[1]], Q.axis(hx, x[2])); L[nm[2]] = Q.mul(loc[nm[2]], Q.axis(hx, x[3])); L[nm[3]] = Q.mul(Q.axis(zx, x[4]), loc[nm[3]]); L[nm[4]] = Q.mul(Q.axis(zx, x[5]), loc[nm[4]]); return L; };
  const E = x => { const L = pose(x), a = chain(c1, L), b = chain(c2, L), d = sub(add(a.t, Q.rot(a.r, v1)), add(b.t, Q.rot(b.r, v2))); return Math.max(0, len(d) - want) ** 2 + 0.3 * x.reduce((m, y) => m + y * y, 0); };
  let x = [0, 0, 0, 0, 0, 0], e = E(x), st = 0.16; while (st > 0.008) { let im = 0; for (let i = 0; i < 6; i++) for (const q of [1, -1]) { const y = x.slice(); y[i] = clamp(y[i] + q * st, -0.55, 0.55); const n = E(y); if (n < e - 1e-6) { x = y; e = n; im = 1; } } if (!im) st /= 2; } return { x, pose };
}
const files = fs.readdirSync(SRC).filter(f => f.endsWith('.json') && !skip.has(f)).filter((_, i) => i % M == K); fs.mkdirSync(outd, { recursive: true });
for (const f of files) {
  const w = N.unpack(fs.readFileSync(SRC + f, 'utf8')), n = w.frames, nb = rig.length, get = (F, b) => { const a = (F * nb + ix[b]) * 4; return Q.norm([w.q[a], w.q[a + 1], w.q[a + 2], w.q[a + 3]]); }, set = (F, b, q) => { const a = (F * nb + ix[b]) * 4; let s = 0; for (let c = 0; c < 4; c++) s += q[c] * w.q[a + c]; const g = s < 0 ? -32767 : 32767; for (let c = 0; c < 4; c++) w.q[a + c] = Math.round(q[c] * g); }; let did = '';
  const Bo = Array.from({ length: n }, (_, F) => O.frame(po, w, F)), ho = { R: O.hand(po, 'R'), L: O.hand(po, 'L') };
  const up = s => Bo.map(B => B[po.no[s + '_Hand']].t[1] > 92);
  /* 1. 맞닿은 손가락 */
  for (const s of 'RL') { const U = up(s); for (let k = 1; k < 5; k++) {
    const nm = ['0', '01', '02', `${k}`, `${k}1`, `${k}2`].map(x => `${s}_Finger${x}`), D = Bo.map(B => sub(O.at(B, ho[s], '5지속'), O.at(B, ho[s], NM[k] + '속'))), d = D.map(len), W = sm(d.map((x, F) => (U[F] ? 1 - ss(1.25, 2.2, x) : 0)), 1); if (Math.max(...W) < 0.5) continue; { const C = W.map((g, F) => { if (d[F] > 1.25) return 0; const c = N.frame(pn, w, F); return len(sub(N.at(c, N.hand(pn, s), '5지속'), N.at(c, N.hand(pn, s), NM[k] + '속'))) - d[F]; }).sort((a, b) => b - a); if (!(C[2] > 0.5)) continue; }
    const X = W.map((g, F) => { if (g < 0.02) return [0, 0, 0, 0, 0, 0]; const loc = Object.fromEntries(nm.map(b => [b, get(F, b)])); return pinch(pn, s, loc, k, Math.max(0.95, d[F])).x; }), Y = sm(X, 1.6); let any = 0;
    Y.forEach((x, F) => { const y = x.map(a => a * W[F]); if (Math.max(...y.map(Math.abs)) < 0.01) return; any = Math.max(any, ...y.map(Math.abs)); const loc = Object.fromEntries(nm.map(b => [b, get(F, b)])), L = pinch(pn, s, loc, k, 9).pose(y); nm.slice(0, 5).forEach(b => set(F, b, L[b])); }); if (any > 0.05) did += ` ${s}엄지-${NM[k]}`;
  } }
  /* 2. 얼굴이나 다른 손에 닿은 손끝: 닿은 자리 그대로 오게 팔을 옮김 */
  const tip = ['5지끝', '4지끝'], REST = ['손바닥', '손등', '손날', '엄지쪽', ...NM.slice(1).flatMap(x => [x + '바닥', x + '등', x + '첫마디등', x + '첫마디바닥'])], Dl = {}, far = {}; for (const s of 'RL') { const U = up(s), t = s === 'R' ? 'L' : 'R'; Dl[s] = Bo.map((B, F) => { if (!U[F]) return [0, 0, 0]; const gap = q => Math.min(-O.inside(po).head(B, q), -O.inHand(po, B, t)(q)), T = NM.map(x => [x + '끝', gap(O.at(B, ho[s], x + '끝'))]).sort((a, b) => a[1] - b[1]); if (!tip.includes(T[0][0]) || T[1][1] < T[0][1] + 0.35) return [0, 0, 0]; if (REST.some(x => !x.startsWith(T[0][0].slice(0, 2)) && gap(O.at(B, ho[s], x)) < T[0][1] + 0.35)) return [0, 0, 0]; const g = 1 - ss(0.5, 1.8, T[0][1]); if (g < 0.01) return [0, 0, 0]; const C = N.frame(pn, w, F), z = N.at(C, N.hand(pn, s), T[0][0]), gp = q => Math.min(-N.inside(pn).head(C, q), -N.inHand(pn, C, t)(q)), e = sub(O.at(B, ho[s], T[0][0]), z), lim = Math.max(0.1, T[0][1]) + 0.15, g1 = gp(z); if ((T[0][1] < 0.3 && g1 - Math.max(0, T[0][1]) > 0.5) || (T[0][0] === '5지끝' && T[0][1] < 1 && len(sub(O.at(B, ho.R, '5지속'), O.at(B, ho.L, '5지속'))) < 1.9 && len(e) > 1 && g1 > 1)) far[s] = (far[s] || 0) + 1; let a = 0; while (a < 1 && gp(add(z, mul(e, a))) > lim) a += 0.1; return mul(e, g * Math.min(1, a)); }); }
  for (const s of 'RL') { const E = sm(Dl[s], 1.5), m = Math.max(...E.map(len)); if (m < 0.25 || !(far[s] >= 3)) continue; did += ` ${s}팔${m.toFixed(1)}`;
    E.forEach((e, F) => { if (len(e) < 0.03) return; const C = N.frame(pn, w, F), no = pn.no, A = C[no[s + '_UpperArm']].t, B0 = C[no[s + '_Forearm']].t, H = C[no[s + '_Hand']].t, l1 = len(sub(B0, A)), l2 = len(sub(H, B0)), T = add(H, e), v = sub(T, A), d = clamp(len(v), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.05), ax = unit(v), x = (l1 * l1 - l2 * l2 + d * d) / 2 / d, r = Math.sqrt(Math.max(0, l1 * l1 - x * x)), pl = sub(B0, A), pp = unit(sub(pl, mul(ax, dot(pl, ax)))), E1 = add(A, add(mul(ax, x), mul(pp, r))), T1 = add(A, mul(ax, d)), turn = (a, b) => { a = unit(a); b = unit(b); return Q.norm([...cross(a, b), 1 + dot(a, b)]); };
      const qa = Q.mul(turn(sub(B0, A), sub(E1, A)), C[no[s + '_UpperArm']].q), qf = Q.mul(turn(sub(H, B0), sub(T1, E1)), C[no[s + '_Forearm']].q), qh = C[no[s + '_Hand']].q; set(F, s + '_UpperArm', Q.mul(Q.inv(C[no[s + '_Clavicle']].q), qa)); set(F, s + '_Forearm', Q.mul(Q.inv(qa), qf)); set(F, s + '_Hand', Q.mul(Q.inv(qf), qh)); }); }
  if (did) { fs.writeFileSync(path.join(outd, f), pack(w)); log.push(`${w.word || f} ${f}${did}`); }
}
console.log(log.join('\n'));
