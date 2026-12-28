/* 놀이의 손 인식 검사: node tools/handcheck.js [번 수]
   사전 견본을 흔들어 만든 동작(위치, 크기, 기울기, 손 모양 버릇, 떨림, 빠르기, 손을 올리고 내리는 장면, 다른 손 놓침)으로 맞히는 비율을 잽니다.
   실제 사람의 동작이 아니라 견본에서 만든 것이라, 이 숫자는 어림일 뿐입니다. 흔들기 3.5 는 낱말 전부 가운데 1등으로 맞히는 비율이 20%쯤으로 떨어질 만큼 심한 정도입니다. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = path.join(__dirname, '..', 'js'), N = +process.argv[2] || 200;
const c = { console, window: {}, localStorage: { getItem: () => null, setItem() {} }, performance, document: { addEventListener() {} }, setTimeout };
vm.createContext(c);
vm.runInContext(['items', 'words-default', 'words-crowd', 'grade', 'course', 'play-logic', 'play-hand'].map(f => fs.readFileSync(path.join(D, f + '.js'), 'utf8').replace("'use strict';", '')).join('\n;')
  + '\n;const BY_W = {}; ITEMS.forEach(it => { BY_W[it.w] = BY_W[it.w] || it; }); Object.assign(this, { BY_W, ITEMS, COURSES, WORD_TPL, sgTrim, hdWord, hdLine, hdLinesOk, hdFar, trMake, trTurns, TR_CITIES });', c);
let seed = 7;
const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const G = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2832 * R());
const mix = (a, b, k) => (a && b ? a.map((v, i) => v + (b[i] - v) * k) : k < 0.5 ? a : b);
function shake(tpl, lv, long) {
  const n = tpl.length, m = (long ? Math.round(1.5 * n) : 10) + Math.floor(R() * 12), gam = Math.exp((long ? 0.2 : 0.35) * lv * G());
  const sx = 0.25 * lv * G(), sy = 0.25 * lv * G(), sc = 1 + 0.12 * lv * G(), th = 0.1 * lv * G(), lose = R() < 0.15 * lv, out = [];
  const bias = [0, 1].map(() => Array.from({ length: 23 }, (_, i) => (i < 2 ? 0 : (i < 20 ? 0.18 : 0.15) * lv * G())));
  const one = (h, q) => { if (!h) return 0; const o = h.map((v, j) => v + bias[q][j] + (j < 2 ? 0.06 : j < 20 ? 0.1 : 0.08) * lv * G()), x = o[0] * sc, y = o[1] * sc; o[0] = x * Math.cos(th) - y * Math.sin(th) + sx; o[1] = x * Math.sin(th) + y * Math.cos(th) + sy; return o; };
  for (let k = 0; k < m; k++) {
    const u = Math.pow(k / (m - 1), gam) * (n - 1), i = Math.max(0, Math.min(n - 2, Math.floor(u))), a = tpl[i], b = tpl[Math.min(n - 1, i + 1)];
    out.push([one(mix(a[0], b[0], u - i), 0), lose && R() < 0.6 ? 0 : one(mix(a[1], b[1], u - i), 1)]);
  }
  const ext = (f, k) => Array.from({ length: k }, (_, i) => f.map(h => (h ? h.map((v, j) => (j === 1 ? v + (2.4 - v) * (i + 1) / (k + 1) * 0.9 : v)) : 0)));
  return ext(out[0], 1 + Math.floor(R() * 4)).reverse().concat(out, ext(out[out.length - 1], 1 + Math.floor(R() * 4)));
}
const pct = (a, n) => (100 * a / n).toFixed(0) + '%';
const words = [...new Set(c.COURSES.find(x => x.id === 'word').units.slice(0, 40).flatMap(u => u.words || []))].map(w => c.BY_W[w]).filter(it => it && c.WORD_TPL[it.id]);
console.log('수어 막기: 안 닮은 낱말 4개 가운데');
[1.6, 2.5, 3.5].forEach(lv => {
  let ok = 0, no = 0, bad = 0;
  for (let t = 0; t < N; t++) {
    const pool = []; for (let g = 0; pool.length < 4 && g < 500; g++) { const x = words[Math.floor(R() * words.length)]; if (c.hdFar(x, pool)) pool.push(x); }
    const r = c.hdWord(c.sgTrim(shake(c.WORD_TPL[pool[0].id], lv)), pool.map(x => x.id));
    if (r.i === 0) ok++; else if (r.i < 0) no++; else bad++;
  }
  console.log(`  흔들기 ${lv}: 맞음 ${pct(ok, N)}, 다시 하기 ${pct(no, N)}, 다른 낱말로 봄 ${pct(bad, N)}`);
});
/* 여행의 대답: 손으로 할 수 있는 턴이 얼마나 되는지, 그 턴에서 맞히는 비율 */
const turns = {}; let all = 0;
for (let s = 0; s < 400; s++) {
  const X = c.trMake(9000 + s);
  X.order.forEach(id => c.trTurns(X, id).turns.forEach(t => { if (t.k === 'say') turns[t.opts.map(o => o.s.join(' ')).join(' / ')] = t; }));
}
const list = Object.values(turns), can = list.filter(t => c.hdLinesOk(t.opts.map(o => o.s))); all = list.length;
console.log(`여행의 대답: 손으로 할 수 있는 물음 ${can.length}/${all}`);
list.filter(t => !can.includes(t)).forEach(t => console.log('  손 대답을 끄는 물음:', t.opts.map(o => o.s.join(' ')).join(' / ')));
[1.6, 2.5, 3.5].forEach(lv => {
  let ok = 0, no = 0, bad = 0, n = 0;
  for (let k = 0; k < N; k++) {
    const t = can[k % can.length], L = t.opts.map(o => o.s), me = Math.floor(R() * L.length);
    const r = c.hdLine(c.sgTrim(shake([].concat(...L[me].map(w => c.WORD_TPL[c.BY_W[w].id])), lv, 1)), L); n++;
    if (r.i === me) ok++; else if (r.i < 0) no++; else bad++;
  }
  console.log(`  흔들기 ${lv}: 맞음 ${pct(ok, n)}, 다시 하기 ${pct(no, n)}, 다른 대답으로 봄 ${pct(bad, n)}`);
});
