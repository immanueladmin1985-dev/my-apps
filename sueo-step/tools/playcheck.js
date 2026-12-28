/* 놀이 검사: node tools/playcheck.js [사건 수]
   수어 추리 사건을 단계마다 많이 만들어 답이 하나뿐인지, 필요 없는 단서가 없는지, 뜻 보기의 정답이 하나뿐인지 봅니다.
   여행 이야기는 도시·날씨·일어나는 일·고른 선물의 모든 갈래를 돌며 턴을 검사합니다. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/items.js'), 'utf8') + '\n;this.ITEMS=ITEMS;', ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/play-logic.js'), 'utf8') + '\n;Object.assign(this,{MX,MX_KINDS,MX_STORY,mxStoryLast,mxStoryCase,mxStoryWear,mxMake,mxWitness,mxCheck,mxSolve,mxRefute,mxOptions,mxTrace,trMake,trTurns,trCheck,trOpts,trScenes,TR_CITIES,TR_IMG,TR_WITH,TR_DAYS,playRng});', ctx);
const byW = {}; ctx.ITEMS.forEach(it => { if (!byW[it.w]) byW[it.w] = it; });
/* 손으로 대답하기: 보기끼리 손 견본으로 가려지는지 앱과 같은 기준으로 봅니다. */
const hc = { console, localStorage: { getItem: () => null, setItem() {} }, window: {}, performance, document: { addEventListener() {} }, setTimeout };
vm.createContext(hc);
vm.runInContext(['items.js', 'words-default.js', 'words-crowd.js', 'shape-desc.js', 'avatar-words.js', 'grade.js'].map(f => fs.readFileSync(path.join(root, 'js', f), 'utf8').replace("'use strict';", '')).join('\n;') + '\n;var BY_W={},BY_ID={};ITEMS.forEach(i=>{BY_ID[i.id]=i;if(!BY_W[i.w])BY_W[i.w]=i;});', hc);
vm.runInContext(fs.readFileSync(path.join(root, 'js/play-hand.js'), 'utf8').replace("'use strict';", '') + '\n;this.hdLinesOk=hdLinesOk;', hc);
const hdMemo = {}, handOk = ls => { const k = JSON.stringify(ls); return k in hdMemo ? hdMemo[k] : (hdMemo[k] = hc.hdLinesOk(ls)); };
const N = +process.argv[2] || 300;
let bad = 0;
const told = {}, types = {}, sizes = {}, pos = [0, 0, 0], lens = { ok: 0, alt: 0, n: 0 };
for (const kind of Object.keys(ctx.MX_KINDS)) for (const lv of ['easy', 'normal', 'hard']) {
  let fail = 0, made = 0, smart = 0, askSum = 0;
  for (let i = 0; i < N; i++) {
    const C = ctx.mxMake(lv, 1000 + i * 31 + lv.length, kind);
    if (!C) { fail++; continue; }
    made++;
    const r = ctx.mxCheck(C, C.clues, byW);
    const te = ctx.mxCheck(C, [], byW); void te;
    const tErr = (() => { const c = C.timeClue; if (!c) return []; const all = [{ ko: c.ko, s: c.s }].concat(c.alts); return all.flatMap(x => x.s).filter(w => !byW[w]); })();
    if (!r.ok || tErr.length) { bad++; if (bad < 8) console.log(kind, lv, i, r.errs, tErr); }
    sizes[kind + ':' + lv + ':' + C.clues.length] = (sizes[kind + ':' + lv + ':' + C.clues.length] || 0) + 1;
    C.clues.forEach(c => { types[kind + ':' + c.type] = (types[kind + ':' + c.type] || 0) + 1; });
    /* 보기 자리와 길이 */
    const rr = ctx.playRng(i + 5);
    C.clues.forEach(c => { const o = ctx.mxOptions(c, rr); pos[o.findIndex(x => x.ok)]++; lens.ok += c.ko.length; lens.alt += (c.alts[0].ko.length + c.alts[1].ko.length) / 2; lens.n++; });
    /* 놀이를 흉내 내기: 아무렇게나 제안해도 끝까지 풀리는지 */
    const G = { C, got: C.clues.filter(c => c.open) };
    for (let k = 0; k < ctx.MX.MAX_ASK + 3; k++) {
      const guess = { p: Math.floor(rr() * C.n), l: Math.floor(rr() * C.n), o: Math.floor(rr() * C.n) };
      const res = ctx.mxRefute(G, guess);
      if (res.clue && !G.got.includes(res.clue)) {
        /* 답인 사람이 스스로 털어놓는 증언이 나오지 않는지 */
        if (res.clue.by === undefined) { const w = ctx.mxWitness(C, G.got.concat(res.clue), res.clue, rr); told[lv + (w ? ' 증언' : ' 조사')] = (told[lv + (w ? ' 증언' : ' 조사')] || 0) + 1; if (w === C.P[C.A.p].w || (w && lv === 'hard')) { bad++; console.log('답인 사람의 증언', kind, lv, i, w); } }
        G.got.push(res.clue);
      }
    }
    const left = ctx.mxSolve(G.got, C.n);
    if (left.length < 1) { bad++; console.log('모순', kind, lv, i); }
    /* 받은 단서와 맞는 조합으로만 제안하면 5번 안에 풀리는지(아무도 반박 못 하면 그게 답) */
    const S = { C, got: C.clues.filter(c => c.open) };
    let solved = false, asks = 0;
    while (asks < ctx.MX.MAX_ASK && !solved) {
      const cand = ctx.mxSolve(S.got, C.n);
      if (cand.length === 1) { solved = true; break; }
      const g = cand[Math.floor(rr() * cand.length)];
      const res = ctx.mxRefute(S, g); asks++;
      if (res.none) { solved = true; break; }
      if (res.clue && !S.got.includes(res.clue)) S.got.push(res.clue);
    }
    if (!solved && ctx.mxSolve(S.got, C.n).length === 1) solved = true;
    if (solved) { smart++; askSum += asks; }
  }
  console.log(kind, lv, '만든 사건', made, '/', N, '실패', fail, '5번 안에 풀림', smart, '평균 제안', (askSum / Math.max(1, smart)).toFixed(1));
}
/* console.log('단서 수', sizes); */
console.log('단서 종류', types);
console.log('제안으로 받은 단서', told);
console.log('정답 자리(1·2·3번)', pos, '평균 글자 수 정답', (lens.ok / lens.n).toFixed(1), '틀린 보기', (lens.alt / lens.n).toFixed(1));
/* 이어지는 추리: 장마다 답이 하나인지, 부탁받은 사람이 겹치지 않는지, 네 단서만으로 답이 드러나지 않는지, 차림이 이어지는지 */
{
  const M = Math.max(30, Math.round(N / 2)); let sbad = 0, sum = 0;
  const oops = (...x) => { sbad++; if (sbad < 10) console.log('이야기', ...x); };
  ctx.MX_STORY.parts.map(p => p.intro).concat(ctx.MX_STORY.parts.map(p => p.say).filter(Boolean), ctx.MX_STORY.end).forEach(x => { const m = x.s.filter(w => !byW[w]); if (m.length) oops('없는 낱말', x.ko, m); });
  for (let i = 0; i < M; i++) {
    const seed = 90001 + i * 7907, F = ctx.mxStoryLast(seed), by = [];
    if (!F) { oops('마지막 장을 못 만듦', seed); continue; }
    const cf = ctx.mxCheck(F, F.clues, byW); if (!cf.ok) oops('마지막 장', seed, cf.errs);
    const four = F.clues.slice(0, 4); sum += F.clues.length;
    if (!four.every(c => c.open) || F.clues.length < 6) oops('단서 수', seed, F.clues.length);
    const ws = ctx.mxSolve(four, F.n); ['p', 'l', 'o'].forEach(k => { if (new Set(ws.map(w => w[k])).size < 2) oops('네 단서만으로 드러남', seed, k); });
    const W = ctx.mxStoryWear(F, seed);
    for (let ch = 0; ch < 4; ch++) {
      const C = ctx.mxStoryCase(F, seed, ch, i % 3, by);
      if (!C) { oops('못 만듦', seed, ch); break; }
      const e = ctx.mxCheck(C, C.clues, byW); if (!e.ok) oops(ch + 1, '장', seed, e.errs);
      const w = C.P[C.A.p].w;
      if (by.includes(w) || F.P.some(x => x.w === w)) oops('겹치는 사람', seed, ch, w);
      if (C.level !== 'easy' && C.P.some(x => ['hat', 'gl', 'bag'].some(k => !!x[k] !== !!W[x.w][k]))) oops('차림이 다름', seed, ch);
      by.push(w);
    }
  }
  console.log('이어지는 추리', M, '편 문제', sbad, '마지막 장 단서 평균', (sum / M).toFixed(1)); bad += sbad;
}
/* 닮은 수어 찾기: 낱말이 있는지, 서로 다른 수어인지, 두 설명이 다른지 */
{
  const c2 = { BY_W: byW, P: {} }; vm.createContext(c2);
  vm.runInContext(['js/avatar-words.js', 'js/shape-desc.js', 'js/play-near.js'].map(f => fs.readFileSync(path.join(root, f), 'utf8').replace("'use strict';", '')).join('\n;') + '\n;Object.assign(this,{NR,AVATAR_WORDS,SHAPE_DESC});', c2);
  const seen = new Set(); let nbad = 0;
  c2.NR.PAIRS.forEach(p => {
    const e = [], a = byW[p[0]], b = byW[p[1]], key = [p[0], p[1]].sort().join('|');
    if (!a || !b) e.push('없는 낱말');
    else {
      if (a.v === b.v) e.push('같은 영상');
      if ((a.t || []).some(x => (b.t || []).includes(x)) || (a.t || []).includes(b.w) || (b.t || []).includes(a.w)) e.push('뜻이 겹침');
      if (!c2.AVATAR_WORDS.has(a.w) || !c2.AVATAR_WORDS.has(b.w)) e.push('아바타 없음');
      if (!c2.SHAPE_DESC[a.id] || !c2.SHAPE_DESC[b.id] || c2.SHAPE_DESC[a.id] === c2.SHAPE_DESC[b.id]) e.push('수형 설명이 없거나 같음');
    }
    if (seen.has(key)) e.push('같은 짝이 두 번'); seen.add(key);
    if (!c2.NR.KINDS[p[2]] || ![1, 2, 3].includes(p[3]) || p.length !== 6 || p[4] === p[5]) e.push('모양이 틀림');
    if (e.length) { nbad++; console.log('닮은 짝', p[0], p[1], e); }
  });
  console.log('닮은 짝', c2.NR.PAIRS.length, '문제', nbad); bad += nbad;
}
/* 여행: 모든 갈래 */
let turns = 0, tbad = 0;
const tpos = [0, 0, 0], met = new Set(), nohand = new Set(), longs = new Set();
for (let s = 0; s < 400; s++) {
  for (const gift of ['flower', 'fruit']) {
    /* 누구와 네 가지, 언제 세 가지, 나중에 오는 사람, 바꾼 음식까지 모든 갈래를 돌립니다. */
    const whos = Object.keys(ctx.TR_WITH), days = Object.keys(ctx.TR_DAYS), alt = s % 3;
    const X = ctx.trMake(7000 + s, s % 7 ? ctx.TR_CITIES[s % 6].id : '', whos[(s >> 1) % 4], days[(s >> 3) % 3]);
    if (s % 11 === 10) { X.who = 'solo'; X.day = '수요일'; X.old = 1; }
    longs.add(X.order.length);
    if (new Set(X.order).size !== X.order.length || !X.order.includes(X.city.spot)) { tbad++; console.log('장면 차례', X.city.id, X.order); }
    X.order.forEach(id => { met.add(id); if (!ctx.TR_IMG[id]) { tbad++; console.log('그림 이름 없음', id); } });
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
        if (t.k === 'say' && alt) { const o = t.opts.filter(x => !x.ok)[alt - 1]; if (o && o.set) Object.assign(X, o.set); }
        if (t.k === 'pick' && t.opts.some(x => x.re)) Object.assign(X, t.opts[s % 2].set || {});
        if (t.k === 'say' && !handOk(t.opts.map(x => x.s))) nohand.add(id + ': ' + t.opts.map(x => x.s.join(' ')).join(' / '));
        const jt = JSON.stringify(t); if (/undefined|null|NaN/.test(jt)) { tbad++; console.log('빈 값', id, jt.slice(0, 200)); }
      });
    }
  }
}
{ const all = Object.keys(ctx.trScenes(ctx.trMake(1))), miss = all.filter(id => !met.has(id)); if (miss.length) { tbad++; console.log('한 번도 안 나온 장면', miss); } console.log('장면', all.length, '한 여행의 장면 수', [...longs].join(',')); }
if (nohand.size) { tbad++; console.log('손으로 대답할 수 없는 물음', [...nohand]); }
console.log('여행 턴', turns, '문제', tbad, '정답 자리', tpos);
console.log(bad || tbad ? '문제 있음' : '모두 통과');
process.exit(bad || tbad ? 1 : 0);
