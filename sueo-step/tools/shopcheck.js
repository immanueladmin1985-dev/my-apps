/* 수어 가게 규칙 검사: node tools/shopcheck.js [가게마다 하루에 만들 수] [보기 수]
   주문의 모든 낱말이 사전과 아바타에 있는지, 말끼리 어긋나지 않는지, 화면에서 만들 수 있는 주문인지 봅니다. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = {}; vm.createContext(ctx);
const src = ['items.js', 'avatar-words.js', 'play-logic.js', 'play-shop.js'].map(f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8').replace("'use strict';", '')).join('\n;');
vm.runInContext(src.split('/* ================= 화면')[0] + '\n;Object.assign(this,{ITEMS,AVATAR_WORDS,SH_SHOPS,SH_IDS,SH_TWIST,shDay,shJudge,shBlank,shNorm,shKeys,shPartOf,shSay,shNews,shPay,shCount,shCan,shBrew,shRow,shPos,shPut,shRead,shWant,shLack});', ctx);
const byW = new Set(ctx.ITEMS.map(i => i.w)), N = +process.argv[2] || 60, show = +process.argv[3] || 0;
const people = ['학생', '이웃', '손님', '아저씨', '선생님', '의사', '친구', '환자'];
let bad = 0, orders = 0, said = 0, off = 0, nl = 0; const miss = new Set(), kinds = {};
const err = (...a) => { bad++; if (bad < 15) console.log(...a); };
for (const shop of ctx.SH_IDS) for (let day = 1; day <= 16; day++) {
  ctx.shNews(shop, day).forEach(x => x.words.forEach(w => { if (!byW.has(w)) miss.add(w); }));
  for (let s = 0; s < N; s++) {
    const D = ctx.shDay(shop, day, 1000 * day + s * 17, people);
    if (JSON.stringify(D) !== JSON.stringify(ctx.shDay(shop, day, 1000 * day + s * 17, people))) err('다시 만들면 다른 주문', shop, day, s);
    D.forEach((o, i) => {
      orders++;
      if (!ctx.shPay(o, 2, 9)) err('돈이 없음', shop, day);
      o.items.forEach(it => {
        const seen = new Set();
        /* 넣는 차례대로 눌러서 다시 만들면 주문과 같아야 합니다. */
        const L = ctx.shWant(shop, it.st, day), make = X => { let log = []; for (const k of X) { const m = ctx.shPut(shop, log, k, day); if (m.why) return m; log = m.log; } const st = ctx.shRead(shop, log, day, { size: it.st.size, pack: it.st.pack }); return { log, st, why: ctx.shLack(shop, log, st, day) }; };
        const M = make(L); if (M.why) err('넣을 수 없음', shop, day, M.why, L); else if (!ctx.shJudge(shop, it, M.st).ok) err('만들어도 주문과 다름', shop, day, L, it.st, M.st);
        if (!it.same) {
          /* 말한 것을 차례로 따라가면 화면의 재료를 위에서 아래로(같은 줄은 왼쪽에서 오른쪽으로) 한 번만 지나가야 합니다. */
          said++; it.lines.reduce((a, l) => { const q = l.keys.map(k => ctx.shPos(shop, k)); if (q.some(x => x < 0) || Math.min(...q) <= a) { off++; err('말하는 차례가 놓인 차례와 다름', shop, day, it.lines.map(x => x.ko)); } return Math.max(...q); }, -1);
          /* 넣을 것은 모두 말해야 합니다(말하지 않은 것을 짐작하지 않게). */
          const keys = it.lines.flatMap(l => l.keys);
          if (shop === 'cafe') L.forEach(k => { const q = ctx.shRow({ ice: 'ice', hotwater: 'liq', water: 'liq', shot: 'base', tea: 'base', choco: 'base' }[k] || (/milk$/.test(k) ? (L.some(x => /water$/.test(x)) ? 'add' : 'liq') : k)); if (!it.lines.some(l => ctx.shRow(l.keys[0]) === q)) err('말하지 않은 재료', day, k, it.lines.map(x => x.ko)); });
          else L.forEach(k => { const h = k.split(':')[0]; if (!keys.includes(h === 'half' ? 'h1' : keys.includes(k) ? k : h)) err('말하지 않은 재료', shop, day, k, it.lines.map(x => x.ko)); });
        }
        it.lines.forEach(l => { if (l.s.length < 2) err('낱말이 하나뿐인 말', shop, day, l.ko); });
        for (let c = 1; c < 6; c++) { const i = (s * 7 + c * 3) % L.length, w = make(L.filter((_, j) => j !== i)); if (!w.why && ctx.shJudge(shop, it, w.st).ok) err('하나 빠져도 맞음', shop, day, L, L[i]); }
        if (!it.lines.length || it.lines.length > 8) err('말 수', shop, day, it.lines.length);
        nl += it.lines.length; kinds[it.lines.length] = (kinds[it.lines.length] || 0) + 1;
        it.lines.forEach(l => {
          l.s.forEach(w => { if (!byW.has(w) || !ctx.AVATAR_WORDS.has(w)) miss.add(w); });
          if (/undefined|null|NaN|\s\s/.test(l.ko + l.s.join('|'))) err('빈 말', shop, day, l);
          l.keys.forEach(k => { if (seen.has(k)) err('같은 칸을 두 번 말함', shop, day, k); seen.add(k); });
        });
        /* 말하지 않은 칸은 처음 값이어야 하고, 아직 열리지 않은 칸은 바뀌지 않아야 합니다. */
        const blank = ctx.shNorm(shop, ctx.shBlank(shop));
        ctx.shKeys(shop).forEach(k => {
          const p = ctx.shPartOf(shop, k), v = it.st[k];
          if (!it.same && !seen.has(k) && v !== blank[k] && !(it.skip || []).includes(k) && !(k === 'base' && v === '우유')) err('말하지 않은 칸이 바뀜', shop, day, k, v);
          if (p.day > day && v !== blank[k]) err('아직 안 열린 칸', shop, day, k);
          if (p.kind === 'one' && !p.opts.some(x => x.v === v && (x.day || 1) <= day)) err('고를 수 없는 값', shop, day, k, v);
          if (p.kind === 'tap' && !(v >= 0 && v <= p.keys.find(x => x.k === k).max && (!v || (p.keys.find(x => x.k === k).day || 1) <= day))) err('고를 수 없는 개수', shop, day, k, v);
          if (/undefined/.test(ctx.shSay(shop, k, v))) err('이름 없음', k, v);
        });
        if (!ctx.shJudge(shop, it, it.st).ok) err('그대로 만들어도 틀림', shop, day, it.lines);
        const m = Object.assign({}, it.st), q = ctx.shKeys(shop).find(k => typeof m[k] === 'number'); if (q) { m[q] = m[q] ? 0 : 1; if (ctx.shJudge(shop, it, m).ok) err('틀리게 만들어도 맞음', shop, day, q); }
      });
      if (s < show && i < 2) console.log(shop, day + '일', o.items.map(x => x.lines.map(l => `${l.ko} [${l.s.join(' ')}]`).join(' / ')).join(' // '));
    });
  }
}
if (miss.size) { bad++; console.log('없는 낱말', [...miss]); }
console.log('수어 가게 주문', orders, '말 수', kinds, `놓인 차례와 다르게 말한 주문 ${off}/${said}`, bad ? '문제 ' + bad : '모두 통과');
process.exit(bad ? 1 : 0);
