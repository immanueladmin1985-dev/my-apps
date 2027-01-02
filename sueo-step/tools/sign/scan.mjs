/* 낱말을 하나하나 적지 않고도, 국립국어원 수형 설명의 글에서 뽑은 알맹이로 앱의 모든 동작을 훑어 같은 원인이 있어 보이는 것을 찾습니다.
   node scan.mjs [out.json]     짐작이라서 고치기 전에 한 낱말씩 영상과 견주어야 합니다. */
import fs from 'node:fs';
import { ROOT, person, frame, unpack, at, hand, onFace, bends, sub, len } from './body.mjs';
import { peaks, shake } from './check.mjs';
const ITEMS = [...fs.readFileSync(ROOT + 'js/items.js', 'utf8').matchAll(/\{"id": "([^"]+)", "w": "([^"]+)", "g": "([^"]+)", "v": "[^"]*?(MOV\d+)"/g)].map(m => ({ id: m[1], w: m[2], g: m[3], v: m[4] })), DESC = new Function(fs.readFileSync(ROOT + 'js/shape-desc.js', 'utf8') + ';return SHAPE_DESC')(), p = person('woman');
const SPOT = [[/콧등/, ['콧등', '코끝']], [/코(?!트)(를|에|로|끝|의| |밑|앞)/, ['코끝', '콧등', '인중', '오른콧방울밑']], [/(입술 밑|아랫입술)/, ['입술밑', '왼입술밑', '오른입술밑', '입']], [/입(술)?(에|을| |의|꼬리)/, ['입', '윗니', '왼입꼬리', '오른입꼬리', '입술밑', '인중']], [/턱/, ['턱', '입술밑', '왼입술밑', '오른입술밑']], [/이마/, ['이마', '미간', '오른관자놀이', '왼관자놀이']], [/관자놀이/, ['오른관자놀이', '왼관자놀이', '오른눈옆', '왼눈옆']], [/(뺨|볼에|볼을)/, ['오른볼', '왼볼', '오른볼옆']], [/눈(에|을| 옆| 밑|앞| 앞)/, ['오른눈옆', '왼눈옆', '미간', '오른볼', '왼볼']]];
const TIP = ['5지끝', '1지끝', '2지끝', '3지끝', '4지끝', '5지바닥', '1지바닥', '2지바닥', '3지바닥', '1지옆', '2지옆', '1지등', '2지등', '4지옆2', '손바닥', '손날', '엄지쪽', '1지첫마디바닥', '2지첫마디바닥', '1지첫마디등', '2지첫마디등', '손등'];
export function scan(v, d) {
  const w = unpack(fs.readFileSync(ROOT + 'avatar/motions/mina/' + v + '.json', 'utf8')), [a, b] = w.ab, B = []; for (let f = a; f <= b; f++) B.push(frame(p, w, f)); const r = {}, P = { R: [], L: [] }; for (const s of 'RL') for (const x of B) P[s].push(at(x, hand(p, s), '손속'));
  const act = s => Math.max(...P[s].map(q => q[1])) > 92;
  if (d) {
    /* 닿는 곳: 그 말이 나온 마디에 "댄다, 대고, 대었다, 스쳐"가 있을 때만 */
    for (const part of d.split(/[,.]|다음/)) { if (!/(대고|댔다|댄다|대어|댄 |대었|스쳐|두드리|찍)/.test(part)) continue; for (const [re, L] of SPOT) if (re.test(part)) { let m = 99, m2 = 99; for (const x of B) for (const s of 'RL') { if (!act(s)) continue; const H = hand(p, s); for (const n of L) { const f = onFace(p, x, n).p; for (const t of TIP) { const e = sub(at(x, H, t), f); m = Math.min(m, len(e)); m2 = Math.min(m2, Math.hypot(e[0], e[1])); } } } r.닿음 = Math.max(r.닿음 || 0, +m.toFixed(1)); r.앞에서 = Math.max(r.앞에서 || 0, +m2.toFixed(1)); break; } }
    /* 굽혔다 펴기 */
    if (/(구부렸다 ?폈|구부렸다 ?편|구부렸다가 ?편|쥐었다 ?폈|쥐었다 ?편|오므렸다 ?폈|오므렸다 ?편|폈다 ?구부|폈다 ?오므|폈다 ?쥐)/.test(d)) { let m = 0; for (const s of 'RL') if (act(s)) for (let k = 1; k < 5; k++) { const q = B.map(x => bends(p, x, s)[k].reduce((c, y) => c + y, 0)); let lo = 1e9, hi = 0; m = Math.max(m, Math.round(Math.max(...q) - Math.min(...q))); } r.굽힘 = m; }
    /* 횟수: 가장 크게 오가는 방향에서, 그 폭의 절반 넘게 오간 횟수 */
    const two = /(두 번|2회|반복)/.test(d), one = !/(두 번|세 번|번갈아|반복|흔들|떨|비비|돌리|하면서|상하로|좌우로|전후로|엇갈|폈다 한다|편다 한다)/.test(d);
    if (two || one) { let best = 0; for (const s of 'RL') if (act(s)) for (const n of ['1지끝', '손속']) { const q = B.map(x => at(x, hand(p, s), n)); for (let c = 0; c < 3; c++) { const v1 = q.map(y => y[c]), W = Math.max(...v1) - Math.min(...v1); for (const z of [0.9, 1.6]) { const k = Math.min(peaks(v1, z), peaks(v1.map(y => -y), z)) ; best = Math.max(best, k); } } } r.횟수 = [two ? 2 : 1, best]; }
  }
  r.떨림 = Math.max(...['R', 'L'].filter(act).map(s => shake(P[s])), 0); if (d && /(떨|흔들|비비|살짝|두드)/.test(d)) r.떨림허용 = 1; return r;
}
if (process.argv[1].endsWith('scan.mjs')) { const o = {}; for (const x of ITEMS) { if (!fs.existsSync(ROOT + 'avatar/motions/mina/' + x.v + '.json')) continue; o[x.id] = { w: x.w, g: x.g, v: x.v, d: !!DESC[x.id], ...scan(x.v, DESC[x.id]) }; } fs.writeFileSync(process.argv[2] || '/tmp/scan.json', JSON.stringify(o)); console.log(Object.keys(o).length); }
