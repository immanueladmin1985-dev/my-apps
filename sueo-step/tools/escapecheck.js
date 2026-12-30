/* 방 탈출 검사: node tools/escapecheck.js [판 수]
   방과 난이도마다 많이 만들어, 수어와 방 모습만 보고 처음부터 문까지 풀리는지, 답이 맞는지, 낱말마다 아바타 동작이 있는지 봅니다.
   손으로 여는 자물쇠의 낱말끼리 손 견본이 충분히 다른지도 앱과 같은 기준으로 잽니다. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), N = +process.argv[2] || 3000;
const src = f => fs.readFileSync(path.join(root, 'js', f), 'utf8').replace("'use strict';", '');
const c = { console, localStorage: { getItem: () => null, setItem() {} }, window: {}, performance, document: { addEventListener() {} }, setTimeout }; vm.createContext(c);
vm.runInContext(['items.js', 'words-default.js', 'words-crowd.js', 'shape-desc.js', 'avatar-words.js', 'grade.js', 'play-hand.js', 'play-logic.js', 'play-escape-logic.js', 'play-room.js', 'play-room3-data.js', 'play-near.js'].map(src).join('\n;')
  + '\n;var BY_W = {}, BY_ID = {}; ITEMS.forEach(i => { if (!BY_W[i.w]) BY_W[i.w] = i; BY_ID[i.id] = i; }); Object.assign(this, { ITEMS, BY_W, ES, NR, AVATAR_WORDS, esMake, esToday, roomSVG, R3_DATA, esCheck, esWords, hdDist, HD_FAR });', c);
let bad = 0; const oops = (...x) => { bad++; if (bad < 20) console.log('문제:', ...x); };
const has = w => { const it = c.BY_W[w]; return it && c.AVATAR_WORDS.has(w) && fs.existsSync(path.join(root, 'avatar/motions/mina', it.v.split('/').pop() + '.json')); };
const words = new Set();
for (const id of Object.keys(c.ES.ROOMS)) for (const lv of Object.keys(c.ES.LEVELS)) {
  const kinds = {}, len = [], sig = new Set(); let tries = 0, near = 0, prev = null;
  for (let i = 0; i < N; i++) {
    const seed = (i * 2654435761 + lv.length * 97) >>> 0, G = c.esMake(lv, seed, prev && prev.kinds, id);
    if (!G) { oops(id, lv, seed, '못 만듦'); continue; }
    const e = c.esCheck(G, c.BY_W); if (e.length) oops(id, lv, seed, e.join(' / '));
    const again = c.esMake(lv, seed, prev && prev.kinds, id); if (JSON.stringify(again) !== JSON.stringify(G)) oops(id, lv, seed, '같은 씨앗인데 다른 판');
    G.kinds.forEach(k => { kinds[k] = (kinds[k] || 0) + 1; }); tries += G.tries;
    G.stages.forEach(x => len.push(x.s.length)); c.esWords(G).forEach(w => words.add(w));
    if (prev) near += G.kinds.filter(k => prev.kinds.includes(k)).length;
    sig.add(JSON.stringify([G.stages.map(x => [x.k, x.obj, x.s]), G.door.ans])); prev = G;
  }
  console.log(c.ES.ROOMS[id].label, lv, N, '판, 서로 다른 판', sig.size, '다시 만든 횟수 평균', (tries / N).toFixed(2), '단서 수어', Math.min(...len) + '~' + Math.max(...len), '앞 판과 겹친 종류 평균', (near / N).toFixed(2), kinds);
}
/* 방 그림: 규칙에 있는 물건이 그림에 모두 있고, 하나씩만 있어야 합니다. 세는 물건은 수만큼 그림이 달라져야 합니다. */
for (const id of Object.keys(c.ES.ROOMS)) {
  const K = c.ES.ROOMS[id], svg = c.roomSVG({ room: id }), have = [...svg.matchAll(/data-o="([^"]+)"/g)].map(m => m[1]);
  [...new Set(Object.keys(K.hide).concat(K.box, K.cnt, '등', '문'))].forEach(w => { if (have.filter(h => h === w).length !== 1) oops(id, '그림에 없거나 겹치는 물건', w); });
  K.cnt.forEach(w => { const l = new Set(); for (let n = c.ES.CNT[w][1]; n <= c.ES.CNT[w][2]; n++) l.add(c.roomSVG({ room: id, n: { [w]: n } })); if (l.size !== c.ES.CNT[w][2] - c.ES.CNT[w][1] + 1) oops(id, '개수대로 그려지지 않음', w); });
}
/* 둘러보는 방: 규칙에 있는 물건의 자리와, 잠김·열림·개수·시각 조각이 모두 있어야 합니다. */
for (const id of Object.keys(c.ES.ROOMS)) {
  const K = c.ES.ROOMS[id], T = c.R3_DATA[id], file = n => fs.existsSync(path.join(root, 'img/room', id, n + '.webp')); if (!T) { oops(id, '둘러보는 방 자리표가 없음'); continue; }
  const need = ['pano', 'dark', 'th'], ob = w => (T.o[w] ? T.o[w][0] : (oops(id, '둘러보는 방에 없는 물건', w), '?'));
  Object.keys(K.hide).concat(K.box, K.cnt, '등', '문').forEach(w => need.push('c_' + ob(w)));
  const st = K.box.concat('문').flatMap(w => [ob(w) + '_l', ob(w) + '_o']).concat(K.cnt.flatMap(w => Array.from({ length: c.ES.CNT[w][2] - c.ES.CNT[w][1] + 1 }, (_, i) => ob(w) + '_' + (c.ES.CNT[w][1] + i))), Array.from({ length: 9 }, (_, i) => ob('시계') + '_' + (i + 1)));
  st.forEach(n => { if (!T.p[n]) oops(id, '조각 자리가 없음', n); }); [...new Set(need.concat(st))].forEach(n => { if (!file(n)) oops(id, '그림 파일이 없음', n); });
}
/* 오늘의 방: 앞으로 1년 동안 방마다 고르게 나오는지 */
const days = {}; for (let i = 0; i < 365; i++) { const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10); for (const lv of Object.keys(c.ES.LEVELS)) { const t = c.esToday(d, lv); if (!c.esMake(lv, t.seed, [], t.id)) oops('오늘의 방을 못 만듦', d, lv); if (lv === 'easy') days[t.id] = (days[t.id] || 0) + 1; } }
console.log('오늘의 방 1년', days);
[...words].forEach(w => { if (!has(w)) oops('아바타가 없는 낱말', w); });
console.log('나온 수어', words.size);
c.ES.HAND.forEach(t => { for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const d = c.hdDist(c.BY_W[t[i]].id, c.BY_W[t[j]].id); if (!(d >= c.HD_FAR)) oops('손 견본이 가까움', t[i], t[j], d.toFixed(2)); } });
c.ES.TWIN.forEach(t => { if (!c.NR.PAIRS.some(p => t.includes(p[0]) && t.includes(p[1]))) oops('닮은 짝에 없음', t.join()); });
console.log(bad ? `문제 ${bad}개` : '문제 없음'); process.exit(bad ? 1 : 0);
