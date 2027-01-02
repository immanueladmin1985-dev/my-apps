/* 만든 동작이 설명대로인지 아바타의 실제 뼈와 살갗으로 재어 봅니다.
   node check.mjs <동작 폴더> [낱말...]      signs.mjs 에 적힌 '확인' 과, 모든 수어에 똑같이 보는 것(떨림, 파묻힘, 빠르기)
   하나라도 어긋나면 끝날 때 1 을 돌려주므로, 앱에 올리기 전에 반드시 통과해야 합니다. */
import fs from 'node:fs';
import path from 'node:path';
import { person, frame, unpack, at, hand, onFace, facing, bends, straight, inside, inHand, handVerts, sub, add, dot, len, unit } from './body.mjs';
const NM = ['5지', '1지', '2지', '3지', '4지'], sd = w => (w === '오른' ? 'R' : 'L');
/* 오르내림 횟수: 폭 이상 올라갔다 내려온 것만 셈 */
export function peaks(a, w) { let n = 0, lo = a[0], hi = a[0], up = false; for (const x of a) { if (!up) { if (x < lo) lo = x; if (x - lo >= w) { up = true; hi = x; } } else { if (x > hi) hi = x; if (hi - x >= w) { n++; up = false; lo = x; } } } return n + (up ? 1 : 0); }
const run = a => { let m = 0, c = 0; for (const x of a) { c = x ? c + 1 : 0; if (c > m) m = c; } return m; };
export function look(p, w) { const B = Array.from({ length: w.frames }, (_, f) => frame(p, w, f)); return { p, w, B }; }
/* 확인 하나. F: 사전 장면 번호를 동작 장면으로 바꾸는 함수, strict: 그때그때 맞아야 하는지(새로 만든 것) */
export function test(L, c, F, strict = true) {
  const { p, w, B } = L, [a0, b0] = w.ab, win = c.때 ? [Math.max(0, Math.round(F(c.때[0]))), c.때[1] >= 900 ? b0 : Math.min(w.frames - 1, Math.round(F(c.때[1])))] : [a0, b0], all = (f, g) => { const o = []; for (let i = f; i <= g; i++) o.push(i); return o; }, I = all(...win), need = I.length;
  const pt = (v, i) => { const [s, n] = v.split(' '); return at(B[i], hand(p, sd(s)), n); };
  /* 어떤 모습이 정해진 동안 이어지는지 */
  const hold = ok => { if (strict) { const n = I.filter(ok).length; return { ok: n >= need * 0.85, 값: `${n}/${need}장면` }; } const J = all(Math.max(0, a0 - 3), Math.min(w.frames - 1, b0 + 3)), r = run(J.map(ok)); return { ok: r >= Math.min(5, need * 0.5), 값: `이어진 ${r}장면` }; };
  const J = strict ? I : all(Math.max(0, a0 - 2), Math.min(w.frames - 1, b0 + 2)), r1 = x => Math.round(x * 10) / 10;
  const near = (v, i) => { const q = pt(v, i); if (c.얼굴) { const f = onFace(p, B[i], Array.isArray(c.얼굴) ? c.얼굴[0] : c.얼굴); return len(sub(q, f.p)); } const o = sd(c.다른손); let d = -inHand(p, B[i], o)(q); if (c.곳) d = Math.max(d, len(sub(q, at(B[i], hand(p, o), c.곳))) - 1.2); return d; };
  const cnt = (n, want) => ({ ok: n === want, 값: `${n}번(설명 ${want}번)` });
  if (c.닿음) { const g = c.사이 ?? 1.2; if (c.번) { const d = J.map(i => near(c.닿음, i)), n = peaks(d.map(x => -x), 1.6), m = Math.min(...d), hit = d.reduce((k, x, i) => k + (x < g && !(d[i - 1] < g) ? 1 : 0), 0); const q = Math.min(n, hit); return { ok: q === c.번 && m < g, 값: `${q}번 닿음(설명 ${c.번}번), 가장 가까울 때 ${r1(m)}cm` }; } const d = J.map(i => near(c.닿음, i)), h = hold(i => near(c.닿음, i) <= g); return { ok: h.ok, 값: `가장 가까울 때 ${r1(Math.min(...d))}cm, ${h.값}` }; }
  if (c.두드림) { const d = J.map(i => near(c.두드림, i)), n = peaks(d.map(x => -x), 1.5); return { ok: n === c.번 && Math.min(...d) < (c.사이 || 1.3), 값: `${n}번(설명 ${c.번}번), 가장 가까울 때 ${r1(Math.min(...d))}cm` }; }
  if (c.모양) { const s = sd(c.모양), ls = k => (c[k] || '').split(' ').filter(Boolean), bad = {}; const ok = i => { let y = true; for (const k of ['폄', '접음', '굽음']) for (const n of ls(k)) { const j = NM.indexOf(n); let v = j ? straight(p, B[i], s, j) : len(sub(at(B[i], hand(p, s), '5지끝'), at(B[i], hand(p, s), '손속'))) / 7; const t = k === '폄' ? v > (j ? 0.93 : 0.72) : k === '접음' ? v < 0.66 : v > 0.55 && v < 0.93; if (!t) { y = false; bad[n + ' ' + k] = (bad[n + ' ' + k] || 0) + 1; } } if (c.엄지 === '감쌈') { const q = at(B[i], hand(p, s), '5지바닥'), g = Math.min(...[2, 3].map(k => len(sub(q, at(B[i], hand(p, s), NM[k] + '첫마디등'))))), d = -inFolded(p, B[i], s)(q); if (d > 1) { y = false; bad['엄지 감쌈'] = (bad['엄지 감쌈'] || 0) + 1; } } return y; }; const h = hold(ok); return { ok: h.ok, 값: h.값 + (h.ok ? '' : ' ' + Object.keys(bad).join(', ')) }; }
  if (c.굽힘 || c.펴기) { const [s, n] = (c.굽힘 || c.펴기).split(' '), k = NM.indexOf(n), a = J.map(i => bends(p, B[i], sd(s))[k].reduce((x, y) => x + y, 0)), q = peaks(c.펴기 ? a.map(x => -x) : a, c.폭), m = Math.max(...a), o = cnt(q, c.번); if (c.가장 && m > c.가장) o.ok = false; if (c.머묾) { const g = J.map((i, j) => (j ? len(sub(at(B[i], hand(p, sd(s)), '손목'), at(B[J[j - 1]], hand(p, sd(s)), '손목'))) : 9)), h = run(a.map((x, j) => x > m * 0.8 && x > 60 && g[j] < 0.8)); if (h < c.머묾) o.ok = false; o.값 += `, 손을 멈추고 굽힌 시간 ${h}장면(${c.머묾} 넘게)`; } o.값 += `, 굽힘 ${Math.round(Math.min(...a))}~${Math.round(m)}도`; return o; }
  if (c.바닥) { const s = sd(c.바닥), u = unit(c.쪽), an = i => Math.acos(Math.min(1, dot(facing(p, B[i], s).n, u))) * 180 / Math.PI, h = hold(i => an(i) < (c.각 || 38)); return { ok: h.ok, 값: `가장 비슷할 때 ${Math.round(Math.min(...J.map(an)))}도 차이, ${h.값}` }; }
  if (c.손가락쪽) { const [s, n] = c.손가락쪽.split(' '), k = NM.indexOf(n), u = unit(c.쪽), an = i => Math.acos(Math.min(1, dot(unit(sub(at(B[i], hand(p, sd(s)), n + '끝'), B[i][p.no[`${sd(s)}_Finger${k}${k ? '' : '1'}`]].t)), u))) * 180 / Math.PI, h = hold(i => an(i) < (c.각 || 32)); return { ok: h.ok, 값: `가장 비슷할 때 ${Math.round(Math.min(...J.map(an)))}도 차이, ${h.값}` }; }
  if (c.스침) { const A = J.map(i => len(sub(pt(c.스침, i), onFace(p, B[i], c.얼굴[0]).p))), Z = J.map(i => len(sub(pt(c.스침, i), onFace(p, B[i], c.얼굴[1]).p))), ia = A.indexOf(Math.min(...A)), iz = Z.indexOf(Math.min(...Z)); let back = 0, mx = 1e9; for (let i = ia; i <= iz; i++) { const x = pt(c.스침, J[i])[0]; if (x > mx) back = Math.max(back, x - mx); mx = Math.min(mx, x); } return { ok: A[ia] < 1.5 && Z[iz] < 1.5 && iz > ia && back < 0.5, 값: `처음 ${r1(A[ia])}cm, 끝 ${r1(Z[iz])}cm, 되돌아감 ${r1(back)}cm` }; }
  const path1 = v => J.map(i => pt(v, i));
  if (c.이동) { const P = path1(c.이동), d = Math.max(...P.map(a => Math.max(...P.map(b => len(sub(a, b)))))); return { ok: d <= c.최대, 값: `움직인 폭 ${r1(d)}cm(${c.최대}cm 까지)` }; }
  if (c.옮겨감) { const P = path1(c.옮겨감), u = unit(c.쪽), v = P.map(q => dot(q, u)); let d = 0, lo = 1e9; for (const x of v) { lo = Math.min(lo, x); d = Math.max(d, x - lo); } return { ok: d >= c.최소, 값: `${r1(d)}cm 옮겨감(${c.최소}cm 넘게)` }; }
  if (c.오르내림) return cnt(peaks(path1(c.오르내림).map(q => q[1]), c.최소), c.번);
  if (c.좌우) return cnt(peaks(path1(c.좌우).map(q => q[0]), c.최소), c.번);
  if (c.모음) { const s = sd(c.모음), d = i => { const q = NM.map(n => at(B[i], hand(p, s), n + '끝')); return Math.max(...q.flatMap(a => q.map(b => len(sub(a, b))))); }, h = hold(i => d(i) < c.사이); return { ok: h.ok, 값: `가장 먼 손끝 사이 ${r1(Math.min(...J.map(d)))}cm(${c.사이}cm 안으로), ${h.값}` }; }
  if (c.떨어짐) { const d = i => len(sub(pt(c.떨어짐, i), pt(c.에서, i))), h = hold(i => d(i) >= c.최소); return { ok: h.ok && (!strict || Math.min(...J.map(d)) > c.최소 * 0.85), 값: `가장 가까울 때 ${r1(Math.min(...J.map(d)))}cm(${c.최소}cm 넘게)` }; }
  /* 쥔 정도: 손끝(1~4지)이 손바닥에서 떨어진 평균 */
  const grip = (s, i) => [1, 2, 3, 4].reduce((a, k) => a + len(sub(at(B[i], hand(p, s), NM[k] + '끝'), at(B[i], hand(p, s), '손바닥'))), 0) / 4;
  if (c.안쥠) { const g = J.map(i => grip(sd(c.안쥠), i)), m = Math.min(...g); return { ok: m >= c.최소, 값: `손끝과 손바닥 사이 ${r1(m)}cm(${c.최소}cm 넘게)` }; }
  if (c.쥠) { const g = J.map(i => grip(sd(c.쥠), i)); let n = 0, open = true; for (const x of g) { if (open && x < 2.7) { n++; open = false; } else if (!open && x > 6.5) open = true; } return { ok: n === c.번 && open, 값: `${n}번 쥐었다 폄(설명 ${c.번}번), 쥐었을 때 ${r1(Math.min(...g))}cm, 폈을 때 ${r1(Math.max(...g))}cm` }; }
  if (c.팔뚝) { const s = sd(c.팔뚝), u = unit(c.쪽), an = i => Math.acos(Math.min(1, dot(unit(sub(B[i][p.no[s + '_Hand']].t, B[i][p.no[s + '_Forearm']].t)), u))) * 180 / Math.PI, h = hold(i => an(i) < (c.각 || 35)); return { ok: h.ok, 값: `가장 비슷할 때 ${Math.round(Math.min(...J.map(an)))}도 차이, ${h.값}` }; }
  if (c.높이) { const y = i => pt(c.높이, i)[1] - 124.7, h = hold(i => y(i) >= c.사이[0] && y(i) <= c.사이[1]); return { ok: h.ok, 값: `어깨에서 ${r1(Math.min(...J.map(y)))}~${r1(Math.max(...J.map(y)))}cm(${c.사이.join('~')}cm), ${h.값}` }; }
  if (c.얼굴옆) { const x = i => Math.abs(pt(c.얼굴옆, i)[0] - B[i][p.no.Head].t[0]), h = hold(i => x(i) >= c.최소); return { ok: h.ok, 값: `얼굴 가운데에서 ${r1(Math.min(...J.map(x)))}cm(${c.최소}cm 넘게)` }; }
  if (c.위) { const h = hold(i => pt(c.위, i)[1] > pt(c.아래, i)[1] + 0.8); return { ok: h.ok, 값: h.값 }; }
  if (c.떨림) { const t = shake(path1(c.떨림)); return { ok: t < 2, 값: `잔떨림 ${t}번` }; }
  throw new Error('모르는 확인: ' + JSON.stringify(c));
}
/* 접은 손가락(1~4지)까지의 거리 */
function inFolded(p, B, s) { const J = n => B[p.no[`${s}_${n}`]].t, h = hand(p, s), bar = []; for (let k = 2; k < 5; k++) bar.push([J(`Finger${k}1`), J(`Finger${k}2`), h.r[k][1]], [J(`Finger${k}`), J(`Finger${k}1`), h.r[k][0]], [J(`Finger${k}2`), at(B, h, NM[k] + '속'), h.r[k][2]]); return q => Math.max(...bar.map(([a, b, r]) => { const d = sub(b, a), t = Math.min(1, Math.max(0, dot(sub(q, a), d) / dot(d, d))); return r - len(sub(q, [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t])); })); }
/* 잔떨림: 0.12cm 넘게 네 장면 안에 오가며 방향이 바뀐 횟수(한 방향마다 세어 가장 많은 것). 느린 작은 곡선은 세지 않음 */
export function shake(P) { let m = 0; for (let c = 0; c < 3; c++) { const a = P.map(q => q[c]), E = []; let dir = 0, e = 0; for (let i = 1; i < a.length; i++) { const d = (a[i] - a[e]) * (dir || Math.sign(a[i] - a[e])); if (!dir) { if (Math.abs(a[i] - a[e]) > 0.12) { dir = Math.sign(a[i] - a[e]); E.push(e); e = i; } } else if (d > 0) e = i; else if (d < -0.12) { E.push(e); dir = -dir; e = i; } } let n = 0; for (let k = 1; k < E.length; k++) if (E[k] - E[k - 1] <= 4 && Math.abs(a[E[k]] - a[E[k - 1]]) < (E[k] - E[k - 1] <= 3 ? 3 : 1.2)) n++; m = Math.max(m, n); } return m; }
/* 모든 수어에 똑같이 보는 것 */
export function common(L, sides) {
  const { p, w, B } = L, [a, b] = w.ab, I = inside(p), o = { 떨림: 0, 얼굴속: 0, 몸속: 0, 손속: 0, 빠르기: 0, 손목꺾임: 0 };
  for (const s of sides) { const P = []; for (let i = a; i <= b; i++) P.push(at(B[i], hand(p, s), '손속')); o.떨림 = Math.max(o.떨림, shake(P)); for (let i = 1; i < P.length; i++) o.빠르기 = Math.max(o.빠르기, len(sub(P[i], P[i - 1]))); for (let i = a; i <= b; i += 2) for (const q of handVerts(p, B[i], s, 9)) { o.얼굴속 = Math.max(o.얼굴속, I.head(B[i], q)); o.몸속 = Math.max(o.몸속, I.body(B[i], q)); } for (let i = a; i <= b; i++) { const H = B[i][p.no[(s) + '_Hand']].t, f = B[i][p.no[s + '_Forearm']].t; if (H[1] > 97) o.손목꺾임 = Math.max(o.손목꺾임, Math.acos(Math.min(1, dot(unit(sub(H, f)), facing(p, B[i], s).f))) * 180 / Math.PI); } }
  if (sides.length === 2) for (let i = a; i <= b; i += 2) { const f = inHand(p, B[i], 'L'); for (const q of handVerts(p, B[i], 'R', 9)) o.손속 = Math.max(o.손속, f(q)); } for (const k in o) o[k] = Math.round(o[k] * 10) / 10; return o;
}
export const say = c => { const k = Object.keys(c)[0]; return `${k} ${Array.isArray(c[k]) ? c[k].join() : c[k]}${c.얼굴 ? ' → ' + [].concat(c.얼굴).join(' 에서 ') : c.다른손 ? ' → ' + c.다른손 + (c.곳 ? ' ' + c.곳 : '손') : ''}${c.폄 ? ' 폄 ' + c.폄 : ''}${c.굽음 ? ' 굽음 ' + c.굽음 : ''}${c.접음 ? ' 접음 ' + c.접음 : ''}`; };
if (process.argv[1].endsWith('check.mjs')) {
  const [, , dir, ...W] = process.argv, { SIGNS } = await import(process.env.SIGNS ? path.resolve(process.env.SIGNS) : './signs.mjs'), who = (process.env.WHO || 'woman,man').split(','), old = !!process.env.OLD; let bad = 0, n = 0; const P = who.map(person), table = {};
  for (const word of W.length ? W : Object.keys(SIGNS)) { const S = SIGNS[word], f = path.join(dir, S.영상 + '.json'); if (!fs.existsSync(f)) { console.log(word, '동작 파일 없음'); bad++; continue; } const w = unpack(fs.readFileSync(f, 'utf8')), fps = S.fps || 30, sp = S.빠르기 || 1, K = S.오른 || S.왼, v0 = K[0].v, v1 = K.at(-1).v + (K.at(-1).멈춤 || 0);
    const F = old ? v => w.ab[0] + (v - v0) / (v1 - v0) * (w.ab[1] - w.ab[0]) : v => (S.앞 ?? 5) + (v - S.시작) * (w.ab[1] - w.ab[0]) / ((Math.max(...[S.오른, S.왼].filter(Boolean).map(k => k.at(-1).v + (k.at(-1).멈춤 || 0))) - Math.min(...[S.오른, S.왼].filter(Boolean).map(k => k[0].v)))), out = [];
    for (const p of P) { const L = look(p, w); S.확인.forEach(c => { const r = test(L, c, F, !old); n++; if (!r.ok) out.push(`${who.length > 1 ? (p.who === 'man' ? '남 ' : '여 ') : ''}✗ ${say(c)}: ${r.값}`); else if (process.env.ALL) out.push(`✓ ${say(c)}: ${r.값}`); }); const g = common(L, ['R', 'L'].filter(s => S[s === 'R' ? '오른' : '왼'])), lim = { 떨림: 1, 얼굴속: 1.3, 몸속: 1.5, 손속: 1.2, 빠르기: 9, 손목꺾임: 63, ...(S.한계 || {}) }; for (const k in lim) if (g[k] > lim[k]) out.push(`${p.who === 'man' ? '남' : '여'} ✗ ${k} ${g[k]}`); }
    table[word] = out; if (out.some(x => /✗/.test(x))) bad++; console.log(out.some(x => /✗/.test(x)) ? '✗' : '✓', word, out.length ? '\n    ' + out.join('\n    ') : ''); }
  console.log(`확인 ${n}가지, 걸린 수어 ${bad}개`); process.exitCode = bad ? 1 : 0;
}
