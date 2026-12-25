/* 놀이 검사: node tools/playcheck.js [사건 수]
   수어 추리 사건을 단계마다 많이 만들어 답이 하나뿐인지, 필요 없는 단서가 없는지, 뜻 보기의 정답이 하나뿐인지 봅니다.
   여행 이야기는 도시·날씨·일어나는 일·고른 선물의 모든 갈래를 돌며 턴을 검사합니다. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/items.js'), 'utf8') + '\n;this.ITEMS=ITEMS;', ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/play-logic.js'), 'utf8') + '\n;Object.assign(this,{MX,mxMake,mxCheck,mxSolve,mxRefute,mxOptions,mxTrace,trMake,trTurns,trCheck,trOpts,TR_CITIES,playRng});', ctx);
const byW = {}; ctx.ITEMS.forEach(it => { if (!byW[it.w]) byW[it.w] = it; });
const N = +process.argv[2] || 300;
let bad = 0;
const types = {}, sizes = {}, pos = [0, 0, 0], lens = { ok: 0, alt: 0, n: 0 };
for (const lv of ['easy', 'normal', 'hard']) {
  let fail = 0, made = 0;
  for (let i = 0; i < N; i++) {
    const C = ctx.mxMake(lv, 1000 + i * 31 + lv.length);
    if (!C) { fail++; continue; }
    made++;
    const r = ctx.mxCheck(C, C.clues, byW);
    const te = ctx.mxCheck(C, [], byW); void te;
    const tErr = (() => { const c = C.timeClue; const all = [{ ko: c.ko, s: c.s }].concat(c.alts); return all.flatMap(x => x.s).filter(w => !byW[w]); })();
    if (!r.ok || tErr.length) { bad++; if (bad < 8) console.log(lv, i, r.errs, tErr); }
    sizes[lv + ':' + C.clues.length] = (sizes[lv + ':' + C.clues.length] || 0) + 1;
    C.clues.forEach(c => { types[lv + ':' + c.type] = (types[lv + ':' + c.type] || 0) + 1; });
    /* 보기 자리와 길이 */
    const rr = ctx.playRng(i + 5);
    C.clues.forEach(c => { const o = ctx.mxOptions(c, rr); pos[o.findIndex(x => x.ok)]++; lens.ok += c.ko.length; lens.alt += (c.alts[0].ko.length + c.alts[1].ko.length) / 2; lens.n++; });
    /* 놀이를 흉내 내기: 아무렇게나 제안해도 끝까지 풀리는지 */
    const G = { C, got: C.clues.filter(c => c.open) };
    for (let k = 0; k < ctx.MX.MAX_ASK + 3; k++) {
      const guess = { p: Math.floor(rr() * C.n), l: Math.floor(rr() * C.n), o: Math.floor(rr() * C.n) };
      const res = ctx.mxRefute(G, guess);
      if (res.clue && !G.got.includes(res.clue)) G.got.push(res.clue);
    }
    const left = ctx.mxSolve(G.got, C.n);
    if (left.length < 1) { bad++; console.log('모순', lv, i); }
  }
  console.log(lv, '만든 사건', made, '/', N, '실패', fail);
}
console.log('단서 수', sizes);
console.log('단서 종류', types);
console.log('정답 자리(1·2·3번)', pos, '평균 글자 수 정답', (lens.ok / lens.n).toFixed(1), '틀린 보기', (lens.alt / lens.n).toFixed(1));
/* 여행: 모든 갈래 */
let turns = 0, tbad = 0;
const tpos = [0, 0, 0];
for (let s = 0; s < 400; s++) {
  for (const gift of ['flower', 'fruit']) {
    const X = ctx.trMake(7000 + s);
    for (const id of X.order) {
      const before = ctx.trTurns(X, id);
      const all = before.turns.concat(before.sc.detour.turns);
      all.forEach(t => {
        turns++;
        const e = ctx.trCheck(t, byW);
        if (e.length) { tbad++; if (tbad < 10) console.log(X.city.id, X.weather, X.ev, id, e); }
        if (t.k === 'see' || t.k === 'say') { const o = ctx.trOpts(X, t); tpos[o.findIndex(x => x.ok)]++; }
        if (t.k === 'pick') { const o = t.opts.find(x => x.set && x.set.gift === gift); if (o) Object.assign(X, o.set); }
        if (t.set) Object.assign(X, t.set);
      });
    }
  }
}
console.log('여행 턴', turns, '문제', tbad, '정답 자리', tpos);
console.log(bad || tbad ? '문제 있음' : '모두 통과');
process.exit(bad || tbad ? 1 : 0);
