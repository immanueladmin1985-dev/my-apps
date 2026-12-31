'use strict';
/* 수어 가게: 손님이 수어로 한 가지씩 주문하면, 재료를 골라 그대로 만들어 내는 놀이입니다.
   날이 지날수록 새 메뉴와 새 요구가 늘어납니다. 앞부분은 규칙(화면 없이 시험할 수 있음), 뒷부분은 화면입니다.
   사전에 없는 말은 있는 낱말로 바꿔 씁니다: 시럽 → 꿀, 에스프레소 한 샷 → 커피 1, 드리즐 → 꿀 뿌리다. */

/* ================= 규칙 ================= */
const SH_NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];
const SH_AMT = ['없음', '조금', '보통', '많이'];
const SH_AMT_S = ['빼다', '작다', '보통', '많다'];
/* base: 처음부터 들어 있는 재료(얼음, 파). 처음에 없는 재료는 양을 말하지 않으면 보통입니다. */
const shAmtKo = (n, v, base) => (v === 0 ? `${jo(n, '은')} 빼 주세요.` : v === 2 ? (base ? `${jo(n, '은')} 보통으로 주세요.` : `${jo(n, '을')} 넣어 주세요.`) : `${n} ${SH_AMT[v]} 넣어 주세요.`);
const shAmtS = (w, v, base) => (v === 0 ? [w, '빼다'] : v === 2 ? (base ? [w, '보통'] : [w, '넣다']) : [w, SH_AMT_S[v], '넣다']);

/* 칸(part) 하나는 고르는 자리 하나입니다.
   kind 'one' : 여럿 가운데 하나를 고릅니다. opts 의 v 가 값입니다.
   kind 'tap' : 재료 카드를 누를 때마다 하나씩 늘고, max 를 넘으면 0 으로 돌아갑니다. labels 가 있으면 숫자 대신 그 말을 보여 줍니다.
   day : 이 칸이 열리는 날. must : 주문마다 꼭 말해 주는 칸(처음 값이 없음). */
const shPack = day => ({
  k: 'pack', name: '포장', ws: ['포장', '여기', '먹다'], day, kind: 'one', def: 'no', opts: [{ v: 'no', t: '여기서 먹기', ic: 'utensils' }, { v: 'yes', t: '포장', ic: 'package' }],
  line: v => (v === 'yes' ? { s: ['포장', '주세요'], ko: '포장해 주세요.' } : { s: ['여기', '먹다'], ko: '여기에서 먹을게요.' })
});
const shSide = (day, items) => ({
  k: 'side', name: '곁들임', day, kind: 'tap', keys: items.map(([w, img, n]) => ({ k: 'side:' + w, w, img, max: 3, n })),
  pick: r => (r() < 0.75 ? 1 : 2), val: r => 1 + Math.floor(r() * 3),
  line: (x, v) => (v === 0 ? { s: [x.w, '빼다'], ko: `${jo(x.w, '은')} 빼 주세요.` } : { s: [x.w, String(v), '주세요'], ko: `${x.w} ${SH_NUM[v]} ${x.n} 주세요.` })
});
const SH_SHOPS = {
  /* 카페는 재료를 컵에 직접 넣어 만듭니다. 손님은 화면에 재료가 놓인 차례(SH_ROW) 그대로, 넣을 것만 말합니다. 음료 이름을 먼저 말하지 않습니다.
     opts 의 day : 그 값이 나오기 시작하는 날. only : 처음 값은 말하지 않음. */
  cafe: {
    name: '카페', img: 'sh-cafe', cost: 0, item: '음료',
    parts: [
      { k: 'temp', name: '온도', day: 1, kind: 'one', def: '', must: true, opts: [{ v: 'hot', t: '뜨겁게' }, { v: 'ice', t: '시원하게', day: 2 }] },
      { k: 'base', name: '음료', day: 1, kind: 'one', def: '', must: true, opts: [{ v: '커피' }, { v: '녹차' }, { v: '우유', day: 3 }, { v: '초코', day: 4 }] },
      { k: 'size', name: '컵', day: 5, kind: 'one', def: '2', opts: [{ v: '1', t: '작은 컵' }, { v: '2', t: '보통 컵' }, { v: '3', t: '큰 컵' }],
        line: v => ({ s: ['컵', { 1: '작다', 2: '보통', 3: '크다' }[v]], ko: `컵은 ${{ 1: '작은 것으로', 2: '보통으로', 3: '큰 것으로' }[v]} 주세요.` }) },
      { k: 'ice', pre: 1, name: '얼음', day: 2, kind: 'one', def: '0', when: s => s.temp === 'ice', opts: SH_AMT.map((t, i) => ({ v: String(i), t })),
        line: v => ({ s: shAmtS('얼음', +v, 1), ko: shAmtKo('얼음', +v, 1) }) },
      { k: 'liq', name: '붓기', day: 1, kind: 'one', def: 'water', only: true, when: s => s.base === '우유' || s.add === '0', opts: [{ v: 'water', t: '물로 만듦' }, { v: 'milk', t: '우유로 만듦' }],
        line: () => ({ s: ['물', '아니요', '우유', '주세요'], ko: '물 말고 우유로 해 주세요.' }) },
      { k: 'add', pre: 1, name: '우유', day: 6, kind: 'one', def: '0', only: true, when: s => ['커피', '녹차', '초코'].includes(s.base) && s.liq === 'water', opts: SH_AMT.map((t, i) => ({ v: String(i), t })),
        line: v => (v === '0' ? { s: ['우유', '빼다'], ko: '우유는 빼 주세요.' } : { s: ['우유', SH_AMT_S[v], '넣다'], ko: v === '2' ? '우유를 보통으로 넣어 주세요.' : `우유 ${SH_AMT[v]} 넣어 주세요.` }) },
      { k: 'shot', name: '커피 샷', day: 6, kind: 'one', def: '1', when: s => s.base === '커피', opts: [1, 2, 3, 4].map(n => ({ v: String(n), t: `커피 ${SH_NUM[n]} 샷` })),
        line: v => ({ s: ['커피', String(v)], ko: `커피는 ${SH_NUM[v]} 샷이요.` }), fix: (a, z) => ({ s: ['커피', String(a), '아니요', String(z)], ko: `커피는 ${SH_NUM[a]} 샷 말고 ${SH_NUM[z]} 샷이요.` }) },
      { k: 'honey', name: '꿀', day: 7, kind: 'tap', keys: [{ k: 'honey', w: '꿀', max: 5, n: '번' }], val: r => 1 + Math.floor(r() * 5),
        line: (x, v) => (v === 0 ? { s: ['꿀', '빼다'], ko: '꿀은 빼 주세요.' } : { s: ['꿀', String(v)], ko: `꿀은 ${SH_NUM[v]} 번 넣어 주세요.` }), fix: (x, a, z) => ({ s: ['꿀', String(a), '아니요', String(z)], ko: `꿀은 ${SH_NUM[a]} 번 말고 ${SH_NUM[z]} 번이요.` }) },
      { k: 'top', name: '위에 뿌리기', day: 8, kind: 'tap', keys: [{ k: 'top:꿀', w: '꿀', max: 1 }, { k: 'top:땅콩', w: '땅콩', max: 1 }, { k: 'top:가루', w: '가루', max: 1 }], labels: ['없음', '뿌림'],
        val: () => 1, line: (x, v) => (v === 0 ? { s: [x.w, '뿌리다', '아니요'], ko: `${jo(x.w, '은')} 뿌리지 마세요.` } : { s: ['위', x.w, '뿌리다'], ko: `위에 ${jo(x.w, '을')} 뿌려 주세요.` }) },
      shSide(9, [['빵', 'f-bread', '개'], ['케이크', 'o-cake', '조각'], ['과자', 'f-chips', '봉지'], ['사탕', 'f-candy', '개'], ['물', 'f-water', '잔']]),
      shPack(9)
    ],
    /* 날마다 새로 나오는 것. rec 는 만드는 차례(재료 그림)입니다. */
    news: {
      1: [{ t: '뜨거운 녹차와 커피', words: ['뜨겁다', '물', '녹차', '커피', '넣다'], rec: ['hotwater', 'tea'] }],
      2: [{ t: '시원한 음료', words: ['얼음', '시원하다'], rec: ['ice', 'water', 'shot'], note: '얼음을 먼저 넣고 찬물을 부어요.' }],
      3: [{ t: '물 대신 우유', words: ['우유'], ex: ['뜨겁다', '우유', '넣다'], rec: ['hotmilk', 'tea'], note: '물을 말하지 않고 우유를 말하면 우유를 부어요. 우유만 주문하는 손님도 있어요.' }],
      4: [{ t: '초코', words: ['ㅊ', 'ㅗ', 'ㅋ'], ex: ['ㅊ', 'ㅗ', 'ㅋ', 'ㅗ'], rec: ['hotmilk', 'choco'], note: '초코는 사전에 수어가 없어서 지문자로 말해요.' }],
      5: [{ t: '컵 크기', words: ['컵', '크다', '작다', '보통'] }, { t: '얼음 양', words: ['많다', '빼다'], note: '한 번 누르면 조금, 두 번은 보통, 세 번은 많이예요. 작다는 조금이라는 뜻으로도 써요.' }],
      6: [{ t: '커피 몇 샷', words: ['커피'], ex: ['커피', '2'], note: '커피 뒤에 숫자가 오면 몇 샷인지 말하는 거예요.' }, { t: '물에 우유 조금 더', words: ['우유', '넣다'], ex: ['우유', '작다', '넣다'], rec: ['hotwater', 'hotmilk', 'shot'] }],
      7: [{ t: '꿀 몇 번', words: ['꿀'], ex: ['꿀', '3'], note: '꿀 뒤에 숫자가 오면 몇 번 넣을지 말하는 거예요.' }],
      8: [{ t: '위에 뿌리기', words: ['위', '뿌리다', '땅콩', '가루'], ex: ['위', '꿀', '뿌리다'], note: '위에 꿀을 뿌리는 것과 꿀을 넣는 것은 달라요. 위 수어가 있는지 보세요.' }],
      9: [{ t: '함께 먹을 것', words: ['빵', '케이크', '과자', '사탕'] }, { t: '포장', words: ['포장', '여기', '먹다'], note: '맨 마지막에 말해요. 아래 단추로 골라서 내줘요.' }]
    }
  },
  /* 분식집, 과일 가게, 피자 가게도 재료를 직접 넣어 만듭니다. say : 맨 먼저 고르는 것(음식, 도우). opts 의 hid : 넣지 않은 처음 값(고르거나 말하지 않음). keys 의 day : 나오기 시작하는 날 */
  bunsik: {
    name: '분식집', img: 'sh-bunsik', cost: 150, item: '음식',
    parts: [
      { k: 'base', name: '음식', day: 1, kind: 'one', def: '', must: true, opts: ['라면', '국수', '비빔밥', '냉면'].map(v => ({ v })), say: v => ({ s: [v, '주세요'], ko: `${v} 주세요.` }) },
      { k: 'spicy', pre: 1, name: '맵기', day: 1, kind: 'one', def: '0', opts: ['안 맵게', '조금', '보통', '많이'].map((t, i) => ({ v: String(i), t })),
        line: v => ({ s: ['맵다', ['아니요', '작다', '보통', '많다'][v]], ko: ['안 맵게 해 주세요.', '조금 맵게 해 주세요.', '맵기는 보통으로 해 주세요.', '많이 맵게 해 주세요.'][v] }) },
      { k: 'egg', name: '계란', day: 2, kind: 'tap', keys: [{ k: 'egg', w: '계란', max: 4, n: '개' }], val: r => 1 + Math.floor(r() * 4),
        line: (x, v) => (v === 0 ? { s: ['계란', '빼다'], ko: '계란은 빼 주세요.' } : { s: ['계란', String(v), '넣다'], ko: `계란 ${SH_NUM[v]} 개 넣어 주세요.` }), fix: (x, a, z) => ({ s: ['계란', String(a), '아니요', String(z)], ko: `계란은 ${SH_NUM[a]} 개 말고 ${SH_NUM[z]} 개요.` }) },
      { k: 'leek', name: '파', day: 3, kind: 'tap', amt: true, keys: [{ k: 'leek', w: '파', max: 3 }], labels: SH_AMT, val: r => 1 + Math.floor(r() * 3), line: (x, v) => ({ s: shAmtS(x.w, v), ko: shAmtKo(x.w, v) }) },
      { k: 'add', name: '더 넣기', day: 4, kind: 'tap', amt: true, keys: ['떡', '김치', '버섯', '고기'].map(w => ({ k: 'add:' + w, w, max: 3 })), labels: SH_AMT,
        pick: r => (r() < 0.6 ? 1 : 2), val: r => 1 + Math.floor(r() * 3), line: (x, v) => ({ s: shAmtS(x.w, v), ko: shAmtKo(x.w, v) }) },
      shSide(6, [['만두', 'f-mandu', '접시'], ['물', 'f-water', '잔'], ['우유', 'f-milk', '개']]),
      shPack(7)
    ],
    news: {
      1: [{ t: '음식 고르기', words: ['라면', '국수', '비빔밥', '냉면'] }, { t: '맵기', words: ['맵다', '아니요', '작다', '보통', '많다'], note: '고추를 한 번 누르면 조금, 두 번은 보통, 세 번은 많이 매워요. 맵다 뒤에 아니요가 오면 고추를 넣지 않아요.' }],
      2: [{ t: '계란 몇 개', words: ['계란', '넣다'], ex: ['계란', '2', '넣다'], rec: ['base:라면', 'egg'] }],
      3: [{ t: '파', words: ['파'], ex: ['파', '넣다'], rec: ['base:라면', 'egg', 'leek'] }],
      4: [{ t: '더 넣기', words: ['떡', '김치', '버섯', '고기'] }],
      6: [{ t: '함께 먹을 것', words: ['만두', '물', '우유'] }],
      7: [{ t: '포장', words: ['포장', '여기', '먹다'], note: '맨 마지막에 말해요. 아래 단추로 골라서 내줘요.' }]
    }
  },
  fruit: {
    name: '과일 가게', img: 'sh-fruit', cost: 250, item: '바구니', packIn: true,
    parts: [
      { k: 'fr', name: '과일', day: 1, kind: 'tap', must: true, keys: [['사과'], ['딸기'], ['포도'], ['바나나'], ['수박'], ['토마토', 2], ['복숭아', 2]].map(([w, day]) => ({ k: 'fr:' + w, w, max: 5, n: '개', day })),
        pick: (r, d) => Math.min(5, 2 + Math.floor(r() * (1 + d / 3))), val: (r, d) => 1 + Math.floor(r() * (d < 2 ? 3 : 5)),
        line: (x, v) => (v === 0 ? { s: [x.w, '빼다'], ko: `${jo(x.w, '은')} 빼 주세요.` } : { s: [x.w, String(v)], ko: `${x.w} ${SH_NUM[v]} 개 담아 주세요.` }), fix: (x, a, z) => ({ s: [x.w, String(a), '아니요', String(z)], ko: `${jo(x.w, '은')} ${SH_NUM[a]} 개 말고 ${SH_NUM[z]} 개요.` }) },
      { k: 'pack', name: '담기', day: 3, kind: 'one', def: 'no', opts: [{ v: 'no', t: '그냥 담기' }, { v: 'yes', t: '포장' }, { v: 'box', t: '상자 포장' }],
        line: v => ({ no: { s: ['포장', '아니요'], ko: '포장은 안 해도 돼요.' }, yes: { s: ['포장', '주세요'], ko: '포장해 주세요.' }, box: { s: ['상자', '포장', '주세요'], ko: '상자에 포장해 주세요.' } }[v]) }
    ],
    /* 한 가지뿐인 색이나 크기로 돌려 말합니다. */
    riddle: { 바나나: [['노랑', '과일'], '노란 과일'], 수박: [['제일', '크다', '과일'], '제일 큰 과일'], 포도: [['보라', '과일'], '보라색 과일'], 복숭아: [['분홍', '과일'], '분홍색 과일'] },
    news: {
      1: [{ t: '과일 몇 개', words: ['사과', '딸기', '포도', '바나나', '수박'], ex: ['사과', '3'], note: '과일 뒤에 숫자가 오면 그만큼 바구니에 담아요.' }],
      2: [{ t: '새 과일', words: ['토마토', '복숭아'] }],
      3: [{ t: '포장', words: ['포장', '상자', '아니요'], note: '맨 마지막에 말해요. 포장 뒤에 아니요가 오면 바구니 그대로 내줘요.' }]
    },
    note: { riddle: '과일 이름 대신 색이나 크기로 말하기도 해요. 진열대에 하나뿐인 것을 찾으세요.', both: '두 과일 뒤에 모두가 오면 둘 다 그 개수만큼이에요.' }
  },
  pizza: {
    name: '피자 가게', img: 'sh-pizza', need: 'i-pizza', cost: 300, item: '피자',
    parts: [
      { k: 'size', name: '크기', day: 1, kind: 'one', def: '', must: true, opts: [{ v: '1', t: '작은 피자' }, { v: '2', t: '보통 피자' }, { v: '3', t: '큰 피자' }],
        say: v => ({ s: ['피자', { 1: '작다', 2: '보통', 3: '크다' }[v]], ko: `피자는 ${{ 1: '작은 것으로', 2: '보통 크기로', 3: '큰 것으로' }[v]} 해 주세요.` }) },
      { k: 'tp', name: '토핑', day: 1, kind: 'tap', must: true, amt: true, keys: [['버섯'], ['양파'], ['고기'], ['토마토'], ['새우', 3], ['옥수수', 3], ['감자', 3], ['고추', 3]].map(([w, day]) => ({ k: 'tp:' + w, w, max: 3, day })), labels: SH_AMT,
        pick: (r, d) => Math.min(4, 1 + Math.floor(r() * (1.6 + d / 2.5))), val: r => 1 + Math.floor(r() * 3),
        line: (x, v) => ({ s: shAmtS(x.w, v), ko: shAmtKo(x.w, v) }) },
      { k: 'half', name: '절반씩', day: 5, kind: 'half', def: '' },
      { k: 'bake', name: '굽기', day: 6, kind: 'one', def: '0', all: true, opts: [{ v: '0', t: '안 구움', hid: true }, { v: '1', t: '조금 굽기' }, { v: '2', t: '보통 굽기' }, { v: '3', t: '많이 굽기' }],
        line: v => ({ s: ['굽다', SH_AMT_S[v]], ko: v === '2' ? '보통으로 구워 주세요.' : `${SH_AMT[v]} 구워 주세요.` }) },
      { k: 'cut', name: '자르기', day: 2, kind: 'one', def: '0', opts: [{ v: '0', t: '안 자름' }].concat(['4', '6', '8'].map(v => ({ v, t: `${SH_NUM[v]} 조각` }))),
        line: v => (v === '0' ? { s: ['자르다', '아니요'], ko: '자르지 마세요.' } : { s: ['자르다', v], ko: `${SH_NUM[v]} 조각으로 잘라 주세요.` }), fix: (a, z) => (a === '0' || z === '0' ? null : { s: ['자르다', a, '아니요', z], ko: `${SH_NUM[a]} 조각 말고 ${SH_NUM[z]} 조각으로 잘라 주세요.` }) },
      shPack(8)
    ],
    news: {
      1: [{ t: '피자 크기', words: ['피자', '크다', '작다', '보통'] }, { t: '토핑 얹기', words: ['버섯', '양파', '고기', '토마토'], rec: ['size:2', 'tp:버섯', 'tp:토마토'] }],
      2: [{ t: '자르기', words: ['자르다'], ex: ['자르다', '6'], rec: ['size:2', 'tp:버섯', 'cut:6'], note: '자르다 뒤에 오는 숫자가 조각 수예요. 말하지 않으면 자르지 않아요.' }],
      3: [{ t: '새 토핑', words: ['새우', '옥수수', '감자', '고추'] }],
      5: [{ t: '절반씩', words: ['절반'], ex: ['절반', '버섯', '절반', '양파'], note: '절반씩을 먼저 누르고 토핑 두 가지를 누르세요. 어느 쪽이든 괜찮아요.' }],
      6: [{ t: '굽기', words: ['굽다', '작다', '많다'], ex: ['굽다', '많다'], rec: ['size:2', 'tp:버섯', 'bake:2', 'cut:6'], note: '토핑을 다 얹고 구운 다음에 잘라요.' }],
      8: [{ t: '포장', words: ['포장', '여기', '먹다'], note: '맨 마지막에 말해요. 아래 단추로 골라서 내줘요.' }]
    }
  }
};
const SH_IDS = Object.keys(SH_SHOPS);
/* 칸 말고 주문 방식이 바뀌는 날 */
const SH_TWIST = {
  cafe: { two: 10, fix: 11, same: 12 }, bunsik: { amt: 5, two: 8, fix: 9, same: 10 },
  fruit: { both: 4, riddle: 5, fix: 6, same: 7 }, pizza: { amt: 4, two: 9, fix: 10, same: 11 }
};
const SH_TWIST_T = {
  two: ['두 가지를 한 번에 주문하는 손님', ['1', '더', '주세요']], fix: ['말을 바꾸는 손님', ['3', '아니요', '2']], same: ['앞 손님과 같은 것을 찾는 손님', ['아까', '같다', '주세요']],
  amt: ['조금, 많이 넣어 달라는 손님', ['많다', '넣다']], both: ['두 과일을 묶어 말하는 손님', ['사과', '포도', '모두', '2']], riddle: ['색이나 크기로 말하는 손님', ['노랑', '과일', '2', '주세요']]
};
const shKeys = shop => SH_SHOPS[shop].parts.flatMap(p => (p.kind === 'tap' ? p.keys.map(x => x.k) : p.kind === 'half' ? ['h1', 'h2'] : [p.k]));
function shBlank(shop) {
  const s = {};
  SH_SHOPS[shop].parts.forEach(p => { if (p.kind === 'tap') p.keys.forEach(x => { s[x.k] = 0; }); else if (p.kind === 'half') { s.h1 = ''; s.h2 = ''; } else s[p.k] = p.def; });
  return s;
}
/* 넣을 수 없는 칸은 처음 값으로 되돌리고, 절반 토핑은 순서를 맞춥니다. */
function shNorm(shop, s) {
  const o = Object.assign({}, s);
  SH_SHOPS[shop].parts.forEach(p => { if (p.when && !p.when(o)) o[p.k] = p.def; });
  if ('h1' in o) { const h = [o.h1, o.h2].sort(); o.h1 = h[0]; o.h2 = h[1]; }
  return o;
}
const shPartOf = (shop, key) => SH_SHOPS[shop].parts.find(p => (p.kind === 'tap' ? p.keys.some(x => x.k === key) : p.kind === 'half' ? key === 'h1' || key === 'h2' : p.k === key));
/* 한 칸의 값을 말로 */
function shSay(shop, key, v) {
  const p = shPartOf(shop, key);
  if (p.kind === 'half') return v ? `절반 ${v}` : '절반 비움';
  if (p.kind === 'tap') { const x = p.keys.find(y => y.k === key); return `${p.k === 'top' ? '위에 ' : ''}${x.w} ${p.labels ? p.labels[v] : v ? `${v}${x.n}` : '없음'}`; }
  const o = p.opts.find(y => y.v === v);
  const t = o ? o.t || o.v : '안 고름';
  return p.pre || !o ? `${p.name} ${t}` : t;
}

/* 화면에 재료가 놓인 차례(위에서 아래, 왼쪽에서 오른쪽). 손님은 이 차례대로만 말합니다. js/play-cafe.js 와 js/play-stall.js 의 줄과 같아야 합니다. */
const SH_POS = {
  bunsik: ['base', 'spicy', 'egg', 'leek', 'add:떡', 'add:김치', 'add:버섯', 'add:고기', 'side:만두', 'side:물', 'side:우유', 'pack'],
  fruit: SH_SHOPS.fruit.parts[0].keys.map(x => x.k).concat('pack'),
  pizza: ['size'].concat(SH_SHOPS.pizza.parts[1].keys.map(x => x.k), 'h1', 'bake', 'cut', 'pack')
};
const shPos = (shop, k) => (shop === 'cafe' ? shRow(k) : SH_POS[shop].indexOf(k === 'h2' ? 'h1' : k));
/* 조금, 많이를 배우는 날. 그 전에는 한 번 넣으면 보통입니다. */
const shAmtOn = (shop, day) => day >= (SH_TWIST[shop].amt || 0);
/* 분식, 과일, 피자 하나. 넣을 것만, 놓인 차례대로 말합니다. want 는 말의 수입니다. */
function shMakeItem(shop, day, r, want) {
  const K = SH_SHOPS[shop], TW = SH_TWIST[shop], st = shBlank(shop), lines = [], fix = day >= TW.fix;
  const add = (l, ...keys) => lines.push({ s: l.s, ko: l.ko, keys });
  const open = K.parts.filter(p => p.day <= day && (p.k !== 'pack' || K.packIn));
  open.filter(p => p.say).forEach(p => { st[p.k] = rPick(r, p.opts).v; add(p.say(st[p.k]), p.k); });
  const all = open.filter(p => p.all || p.k === 'pack'), must = open.filter(p => p.must && !p.say), rest = open.filter(p => !p.say && !all.includes(p) && !must.includes(p));
  const nw = rest.filter(p => p.day === day && r() < 0.75), todo = all.concat(nw.length ? nw : [], must, rShuffle(r, rest.filter(p => p.day < day)));
  for (const p of todo) {
    /* 꼭 넣을 것(과일, 토핑)의 자리 하나는 남겨 둡니다. */
    const left = Math.max(want - lines.length, p.must ? 1 : 0) - (nw.includes(p) && must.length ? 1 : 0);
    if (left <= 0) continue;
    if (p.kind === 'half') {
      const two = rShuffle(r, K.parts.find(x => x.k === 'tp').keys.filter(x => !st[x.k])).slice(0, 2).map(x => x.w);
      if (r() < 0.4 && p.day < day) continue;
      const q = two.sort((a, b) => shPos(shop, 'tp:' + a) - shPos(shop, 'tp:' + b));
      st.h1 = q[0]; st.h2 = q[1];
      add({ s: ['절반', q[0], '절반', q[1]], ko: `절반은 ${q[0]}, 절반은 ${jo(q[1], '으로')} 해 주세요.` }, 'h1', 'h2');
    } else if (p.kind === 'tap') {
      const can = p.keys.filter(x => (x.day || 1) <= day && x.w !== st.h1 && x.w !== st.h2), n = Math.max(1, Math.min(left, p.pick ? p.pick(r, day) : 1));
      const xs = rShuffle(r, can.filter(x => x.day === day)).slice(0, 1 + Math.floor(r() * 2)).concat(rShuffle(r, can)).filter((x, i, a) => a.indexOf(x) === i).slice(0, n).sort((a, b) => shPos(shop, a.k) - shPos(shop, b.k));
      if (TW.both && day >= TW.both && xs.length > 1 && r() < (day === TW.both ? 0.7 : 0.4)) {
        const v = 1 + Math.floor(r() * 4), [a, z] = xs.splice(Math.floor(r() * (xs.length - 1)), 2);
        st[a.k] = v; st[z.k] = v;
        add({ s: [a.w, z.w, '모두', String(v)], ko: `${jo(a.w, '과')} ${jo(z.w, '은')} 모두 ${SH_NUM[v]} 개씩이요.` }, a.k, z.k);
      }
      xs.forEach(x => {
        const one = p.amt && !shAmtOn(shop, day), v = one ? 2 : Math.min(x.max, p.val(r, day)), rd = K.riddle && K.riddle[x.w], a = 1 + (v + Math.floor(r() * (x.max - 1))) % x.max;
        st[x.k] = v;
        if (rd && day >= TW.riddle && r() < 0.6) add({ s: rd[0].concat(String(v)), ko: `${rd[1]} ${SH_NUM[v]} 개 담아 주세요.` }, x.k);
        else if (p.fix && fix && a !== v && r() < 0.3) add(p.fix(x, a, v), x.k);
        else add(p.line(x, v), x.k);
      });
    } else {
      const xs = p.opts.filter(o => !o.hid && (o.v !== p.def || p.k === 'pack' || r() < 0.4)), v = rPick(r, xs).v, a = rPick(r, p.opts.filter(o => !o.hid && o.v !== v)).v;
      st[p.k] = v;
      add(p.fix && fix && r() < 0.3 && p.fix(a, v) || p.line(v), p.k);
    }
  }
  return { st: shNorm(shop, st), lines: lines.sort((a, b) => shPos(shop, a.keys[0]) - shPos(shop, b.keys[0])) };
}
/* 카페: 화면에 놓인 차례. 컵, 얼음, 물·우유, 우유 더, 커피·녹차·초코, 꿀, 위에, 함께, 포장 */
const SH_ROW = ['size', 'ice', 'liq', 'add', 'base', 'honey', 'top', 'side', 'pack'];
const shRow = k => SH_ROW.indexOf({ temp: 'liq', shot: 'base' }[k] || k.split(':')[0]);
/* 카페 음료 하나. 넣을 것만, 놓인 차례대로 말합니다. want 는 말의 수입니다. */
function shBrewItem(shop, day, r, want) {
  const K = SH_SHOPS[shop], st = shBlank(shop), P = k => K.parts.find(p => p.k === k), at = {}, on = (k, d) => day === d ? r() < 0.75 : r() < 0.5;
  const pick = p => { const xs = P(p).opts.filter(o => (o.day || 1) <= day), nw = xs.filter(o => o.day === day); return rPick(r, nw.length && r() < 0.65 ? nw : xs).v; };
  const fix = day >= SH_TWIST[shop].fix, say = (k, l, keys) => { at[k] = { s: l.s, ko: l.ko, keys: keys || [k] }; };
  st.temp = pick('temp'); st.base = pick('base');
  const hot = st.temp === 'hot', T = hot ? '뜨겁다' : '시원하다', t = hot ? '뜨거운 ' : '찬';
  st.liq = st.base === '우유' || day >= 3 && r() < (day === 3 ? 0.75 : 0.45) ? 'milk' : 'water';
  if (st.liq === 'milk' && fix && r() < 0.3) say('liq', { s: [T, '물', '아니요', '우유'], ko: `${t}물 말고 ${hot ? '' : '찬 '}우유를 부어 주세요.` }, ['temp', 'liq']);
  else { const w = st.liq === 'milk' ? '우유' : '물'; say('liq', { s: [T, w, '넣다'], ko: `${t}${!hot && w === '우유' ? ' ' : ''}${jo(w, '을')} 부어 주세요.` }, ['temp', 'liq']); }
  if (!hot) {
    st.ice = day < SH_AMT_DAY ? '2' : r() < 0.12 ? '0' : rPick(r, ['1', '2', '3']);
    say('ice', day < SH_AMT_DAY ? { s: ['얼음', '넣다'], ko: '얼음을 넣어 주세요.' } : P('ice').line(st.ice));
  }
  if (st.base === '커피') {
    if (day >= SH_SHOT_DAY) st.shot = pick('shot');
    const v = +st.shot, a = 1 + (v + Math.floor(r() * 3)) % 4;
    say('base', day < SH_SHOT_DAY ? { s: ['커피', '넣다'], ko: '커피를 넣어 주세요.' } : fix && a !== v && r() < 0.3 ? P('shot').fix(a, v) : { s: ['커피', String(v)], ko: `커피는 ${SH_NUM[v]} 샷이요.` }, ['base', 'shot']);
  } else if (st.base !== '우유') say('base', { s: (st.base === '초코' ? ['ㅊ', 'ㅗ', 'ㅋ', 'ㅗ'] : [st.base]).concat('넣다'), ko: `${jo(st.base, '을')} 넣어 주세요.` });
  /* 나머지는 오늘 새로 나오는 것부터, 말의 수가 찰 때까지 고릅니다. */
  const more = rShuffle(r, ['size', 'add', 'honey', 'top', 'side'].filter(k => day >= P(k).day)).sort((a, b) => (P(b).day === day) - (P(a).day === day));
  for (const k of more) {
    if (Object.keys(at).length >= want) break;
    const p = P(k); if (!on(k, p.day) || k === 'add' && (st.liq === 'milk' || st.base === '우유')) continue;
    if (p.kind === 'tap') {
      const x = rPick(r, p.keys), v = Math.min(x.max, p.val(r, day)), a = 1 + (v + Math.floor(r() * 3)) % 5;
      st[x.k] = v; say(k, p.fix && fix && a !== v && r() < 0.3 ? p.fix(x, a, v) : p.line(x, v), [x.k]);
    } else { st[k] = rPick(r, k === 'add' ? ['1', '2', '3'] : p.opts.map(o => o.v)); say(k, p.line(st[k])); }
  }
  return { st: shNorm(shop, st), lines: SH_ROW.filter(k => at[k]).map(k => at[k]) };
}
/* 손님 한 명의 주문. 포장은 마지막에 한 번만 말하고, 포장을 배우기 전에는 끝에 주세요를 붙입니다. 과일 가게는 바구니마다 포장을 말합니다(packIn). */
function shOrder(shop, day, r, two) {
  const K = SH_SHOPS[shop], cafe = shop === 'cafe', p = K.parts.find(x => x.k === 'pack'), want = two ? 3 : cafe ? [0, 2, 3, 3, 3, 4, 5, 5, 6][day] || 5 : Math.min(day >= p.day && !K.packIn ? 5 : 6, 2 + Math.ceil(day / 2));
  const items = Array.from({ length: two ? 2 : 1 }, () => (cafe ? shBrewItem : shMakeItem)(shop, day, r, want)), end = items[items.length - 1];
  if (day >= p.day && K.packIn) return items;
  if (day >= p.day) {
    const v = rPick(r, p.opts).v, l = p.line(v);
    items.forEach(x => { x.st.pack = v; if (x !== end) x.skip = ['pack']; });
    end.lines.push({ s: l.s, ko: l.ko, keys: ['pack'] });
  } else { const l = end.lines[end.lines.length - 1]; if (l.s[l.s.length - 1] !== '주세요') l.s = l.s.concat('주세요'); }
  return items;
}
/* 앞 손님과 같은 것에서 한 가지만 바꿉니다. */
function shSameItem(shop, day, r, prev) {
  const st = Object.assign({}, prev.st), K = SH_SHOPS[shop], can = [];
  K.parts.forEach(p => {
    if (p.day > day || p.kind === 'half' || !p.line || (p.when && !p.when(st))) return;
    if (p.kind === 'tap') p.keys.forEach(x => { if (x.w !== st.h1 && x.w !== st.h2) { for (let v = 0; v <= x.max; v++) if (v !== st[x.k]) can.push([p, x, v]); } });
    else p.opts.forEach(o => { if (o.v !== st[p.k] && !o.hid && !(p.only && o.v === p.def)) can.push([p, null, o.v]); });
  });
  const lines = [{ s: ['아까', '같다', '주세요'], ko: '앞 손님과 같은 것으로 주세요.', keys: null }];
  /* 과일이나 토핑이 하나도 남지 않게 바꾸지는 않습니다. */
  const ok = can.filter(([p, x, v]) => !(x && v === 0 && p.must && p.keys.filter(y => st[y.k]).length < 2));
  const byPart = rShuffle(r, ok), c = byPart.find(z => z[0].k === (rPick(r, ok)[0].k)) || byPart[0];
  const [p, x, v] = c, k = x ? x.k : p.k;
  st[k] = v;
  const l = x ? p.line(x, v) : p.line(v);
  lines.push({ s: l.s, ko: l.ko, keys: [k] });
  lines[0].keys = shKeys(shop).filter(y => y !== k);
  return { st: shNorm(shop, st), lines, same: true };
}
const shCount = day => Math.min(6, 3 + Math.floor(day / 3));
/* 하루 손님 모두. 같은 seed 면 언제나 같은 손님이 와서, 닫았다 열어도 이어집니다. */
function shDay(shop, day, seed, people) {
  const r = playRng(seed), TW = SH_TWIST[shop], out = [], who = rShuffle(r, people);
  for (let i = 0; i < shCount(day); i++) {
    const prev = out[i - 1];
    let items;
    if (prev && prev.items.length === 1 && TW.same && day >= TW.same && r() < (day === TW.same ? 0.7 : 0.3)) items = [shSameItem(shop, day, r, prev.items[0])];
    else if (TW.two && day >= TW.two && r() < (day === TW.two ? 0.6 : 0.3)) {
      items = shOrder(shop, day, r, true);
      const f = items[1].lines[0];
      f.s = ['1', '더'].concat(f.s); f.ko = `하나 더요. ${f.ko}`;
    } else items = shOrder(shop, day, r);
    out.push({ who: who[i % who.length], items });
  }
  return out;
}
/* 만든 것을 주문과 견줍니다. 말마다 맞았는지, 주문에 없는데 바꾼 칸은 무엇인지 돌려줍니다. */
function shJudge(shop, item, made) {
  const m = shNorm(shop, made), t = item.st, said = new Set(item.lines.flatMap(l => l.keys));
  /* 절반 토핑은 두 칸을 함께 봅니다. */
  const same = k => (k === 'h1' || k === 'h2' ? m.h1 === t.h1 && m.h2 === t.h2 : m[k] === t[k]);
  const lines = item.lines.map(l => ({ l, ok: l.keys.every(same) }));
  const extra = shKeys(shop).filter(k => !said.has(k) && !same(k) && !(item.skip || []).includes(k));
  return { ok: lines.every(x => x.ok) && !extra.length, lines, extra };
}
/* 돈: 말 하나에 5원씩 더하고, 뜻 보기나 다시 만들기를 쓰면 줄어듭니다. */
function shPay(order, tries, hints) {
  const n = order.items.reduce((a, x) => a + x.lines.length, 0), full = 10 + n * 5;
  if (tries === 0) return Math.max(Math.round(full * 0.6), full - hints * 3) + (hints ? 0 : 5);
  return tries === 1 ? Math.round(full * 0.6) : Math.round(full * 0.3);
}
/* 오늘 새로 열리는 것: 칸과 주문 방식 */
function shNews(shop, day) {
  const K = SH_SHOPS[shop], out = [], TW = SH_TWIST[shop], N = K.note || {};
  (K.news[day] || []).forEach((x, i) => out.push(Object.assign({ k: `n${i}`, note: '' }, x)));
  Object.keys(TW).forEach(k => { if (TW[k] === day) out.push({ k, t: SH_TWIST_T[k][0], words: SH_TWIST_T[k][1].filter(w => !/^\d+$/.test(w)), ex: SH_TWIST_T[k][1], note: N[k] || '' }); });
  return out;
}

/* ----- 컵에 직접 넣어 만들기 -----
   log : 넣은 차례. ice hotwater water hotmilk milk shot tea choco honey top:꿀 top:땅콩 top:가루 side:빵 … */
const SH_AMT_DAY = 5, SH_SHOT_DAY = 6;
const shN = (log, ...ks) => log.filter(x => ks.includes(x)).length;
const shFlavor = log => (shN(log, 'shot') ? '커피' : shN(log, 'tea') ? '녹차' : shN(log, 'choco') ? '초코' : '');
/* 넣을 수 있으면 빈 글, 없으면 그 까닭 */
function shCan(log, k, day) {
  const wat = shN(log, 'water', 'hotwater'), milk = shN(log, 'milk', 'hotmilk'), wet = wat + milk, fl = shFlavor(log), n = shN(log, k);
  if (k.startsWith('side:')) return '';
  if (k === 'ice') return wet ? '얼음은 물이나 우유보다 먼저 넣어요' : day < SH_AMT_DAY ? (n ? '오늘은 한 번이면 돼요' : '') : n >= 3 ? '얼음은 세 번까지 넣어요' : '';
  if (k === 'water' || k === 'hotwater') return wat ? '물은 한 번이면 돼요' : milk ? '컵에 우유가 들어 있어요' : '';
  if (k === 'milk' || k === 'hotmilk') return !wet ? '' : !wat ? '우유는 한 번이면 돼요' : day < SH_SHOT_DAY ? '컵에 물이 들어 있어요' : milk >= 3 ? '우유는 세 번까지 더 넣어요' : '';
  if (!wet) return '물이나 우유를 먼저 부어요';
  const mine = { shot: '커피', tea: '녹차', choco: '초코' }[k];
  if (mine && fl && fl !== mine) return `컵에 ${jo(fl, '이')} 들어 있어요`;
  if (k === 'shot') return day < SH_SHOT_DAY ? (n ? '오늘은 한 샷이면 돼요' : '') : n >= 4 ? '커피는 네 샷까지 넣어요' : '';
  if (k === 'tea') return n ? '티백은 하나면 돼요' : '';
  if (k === 'choco') return n ? '초코는 한 번이면 돼요' : '';
  if (k === 'honey') return n >= 5 ? '꿀은 다섯 번까지 넣어요' : '';
  return '';
}
/* 넣은 것 → 주문과 견줄 값. 뜨거운 것을 부으면 얼음은 녹습니다. */
function shBrew(shop, log, size, pack, day) {
  const s = shBlank(shop), wat = shN(log, 'water', 'hotwater'), milk = shN(log, 'milk', 'hotmilk'), hot = log.find(x => ['water', 'hotwater', 'milk', 'hotmilk'].includes(x)) || '', ice = shN(log, 'ice');
  s.size = String(size); s.pack = pack;
  s.temp = !hot ? '' : hot.startsWith('hot') ? 'hot' : 'ice';
  s.base = shFlavor(log) || (milk && !wat ? '우유' : '');
  s.ice = String(ice && day < SH_AMT_DAY ? 2 : ice);
  s.liq = milk && !wat ? 'milk' : 'water'; s.add = String(wat ? milk : 0);
  s.shot = String(shN(log, 'shot') || 1);
  shKeys(shop).filter(k => k === 'honey' || /^(top|side):/.test(k)).forEach(k => { s[k] = shN(log, k); });
  return s;
}
/* 바라는 값 → 넣는 차례 */
function shLog(shop, st, day) {
  const h = st.temp === 'hot' ? 'hot' : '', rep = (k, n) => Array.from({ length: +n }, () => k), milky = st.base === '우유' || st.liq === 'milk';
  return [].concat(h ? [] : rep('ice', day < SH_AMT_DAY ? (+st.ice ? 1 : 0) : st.ice), h + (milky ? 'milk' : 'water'), milky ? [] : rep(h + 'milk', st.add),
    st.base === '커피' ? rep('shot', st.shot) : st.base === '녹차' ? 'tea' : st.base === '초코' ? 'choco' : [], ...shKeys(shop).filter(k => k === 'honey' || /^(top|side):/.test(k)).map(k => rep(k, st[k])));
}

/* ----- 분식, 과일, 피자 직접 만들기 -----
   log : 넣은 차례. 분식 base:라면 spicy egg leek add:떡 side:만두 / 과일 fr:사과 pack:yes / 피자 size:2 tp:버섯 half:양파 bake:2 cut:6
   shPut 은 k 를 눌렀을 때의 새 차례({ log })나 넣을 수 없는 까닭({ why })을 돌려줍니다. 하나만 고르는 것은 바꿔 끼우고, 끝까지 넣은 것을 또 누르면 비웁니다. */
const shHas = (log, h) => log.find(x => x.startsWith(h));
function shPut(shop, log, k, day) {
  const [h, w] = k.split(':'), had = shHas(log, h + ':'), p = SH_SHOPS[shop].parts.find(x => x.k === h), n = shN(log, k), cut = () => log.filter(x => x !== k), put = { log: log.concat(k) };
  if (shop === 'cafe') {
    if (!/^(top|side)$/.test(h)) { const why = shCan(log, k, day); return why ? { why } : put; }
    const why = shCan(log, k, day); return why ? { why } : n >= p.keys.find(x => x.k === k).max ? { log: cut() } : put;
  }
  if (h === 'size' || h === 'base') return had === k ? { log } : { log: had ? log.map(x => (x === had ? k : x)) : [k].concat(log) };
  if (shop === 'fruit') {
    if (h === 'pack') return !shHas(log, 'fr:') ? { why: '과일을 먼저 담아 주세요' } : had === k ? { log: cut() } : { log: log.filter(x => x !== had).concat(k) };
    if (shHas(log, 'pack:')) return { why: '과일을 다 담은 다음에 포장해요' };
  }
  if (shop === 'bunsik' && h !== 'side' && !shHas(log, 'base:')) return { why: '음식을 먼저 골라 주세요' };
  if (shop === 'pizza') {
    if (!shHas(log, 'size:')) return { why: '피자 크기를 먼저 골라 주세요' };
    if (h === 'bake' || h === 'cut') {
      if (!shHas(log, 'tp:') && !shHas(log, 'half:')) return { why: '토핑을 먼저 얹어 주세요' };
      if (h === 'cut' && day >= 6 && !shHas(log, 'bake:')) return { why: '구운 다음에 잘라요' };
      return had === k ? { log } : { log: had ? log.map(x => (x === had ? k : x)) : log.concat(k) };
    }
    if (shHas(log, 'bake:') || shHas(log, 'cut:')) return { why: day >= 6 ? '토핑은 굽기 전에 얹어요' : '토핑은 자르기 전에 얹어요' };
    if (h === 'half') return shN(log, k) || shN(log, 'tp:' + w) ? { why: `${jo(w, '은')} 벌써 얹었어요` } : put;
    if (shN(log, 'half:' + w)) return { why: `${jo(w, '은')} 절반에 얹었어요` };
  }
  const max = h === 'spicy' ? 3 : (p.amt && !shAmtOn(shop, day)) ? 1 : p.keys.find(x => x.k === k).max;
  return n >= max ? { log: cut() } : put;
}
/* 넣은 차례 → 칸의 값 */
function shRead(shop, log, day, o) {
  if (shop === 'cafe') return shBrew(shop, log, o.size, o.pack, day);
  const s = shBlank(shop), get = (h, d) => { const x = shHas(log, h + ':'); return x ? x.slice(h.length + 1) : d; };
  SH_SHOPS[shop].parts.forEach(p => {
    if (p.kind === 'tap') p.keys.forEach(x => { const n = shN(log, x.k); s[x.k] = p.amt && n && !shAmtOn(shop, day) ? 2 : n; });
    else if (p.kind === 'half') { const h = log.filter(x => x.startsWith('half:')).map(x => x.slice(5)); s.h1 = h[0] || ''; s.h2 = h[1] || ''; }
    else if (p.k === 'spicy') s.spicy = String(shN(log, 'spicy'));
    else if (p.k === 'pack' && !SH_SHOPS[shop].packIn) s.pack = o.pack;
    else s[p.k] = get(p.k, p.def);
  });
  return shNorm(shop, s);
}
/* 바라는 값 → 넣는 차례 */
function shWant(shop, st, day) {
  if (shop === 'cafe') return shLog(shop, st, day);
  const out = [], rep = (k, n) => { for (let i = 0; i < n; i++) out.push(k); };
  SH_POS[shop].forEach(k => {
    const p = shPartOf(shop, k), v = st[k];
    if (p.kind === 'tap') rep(k, p.amt && v && !shAmtOn(shop, day) ? 1 : v);
    else if (p.kind === 'half') { if (st.h1) out.push('half:' + st.h1); if (st.h2) out.push('half:' + st.h2); }
    else if (k === 'spicy') rep(k, +v);
    else if (v && v !== p.def && (k !== 'pack' || SH_SHOPS[shop].packIn)) out.push(`${k}:${v}`);
  });
  return out;
}
/* 아직 내줄 수 없으면 무엇이 빠졌는지 */
function shLack(shop, log, s, day) {
  if (shop === 'cafe') return !log.length ? '컵이 비었어요' : !s.temp ? '물이나 우유를 부어 주세요' : !s.base ? '커피나 녹차처럼 맛을 내는 것을 넣어 주세요' : '';
  if (shop === 'fruit') return shHas(log, 'fr:') ? '' : '바구니가 비었어요';
  if (shop === 'bunsik') return s.base ? '' : '음식을 먼저 골라 주세요';
  return !s.size ? '피자 크기를 먼저 골라 주세요' : !shHas(log, 'tp:') && !shHas(log, 'half:') ? '토핑을 얹어 주세요' : day >= 6 && s.bake === '0' ? '아직 굽지 않았어요' : '';
}

/* ================= 화면 ================= */
const SH_RANKS = [[0, '새내기 사장'], [500, '동네 사장'], [1500, '소문난 사장'], [3500, '이름난 사장'], [7000, '수어 사장']];
function shRec() {
  const R = playRec();
  if (!R.sh || typeof R.sh !== 'object') R.sh = { n: 0, coins: 0, sum: 0, open: { cafe: 1 }, day: {}, star: {}, cur: null };
  const s = R.sh;
  ['open', 'day', 'star'].forEach(k => { if (!s[k] || typeof s[k] !== 'object') s[k] = {}; });
  s.open.cafe = 1;
  return s;
}
/* 피자 가게는 그림(i-pizza)이 있어야 목록에 나옵니다. */
const shOpen = () => SH_IDS.filter(id => !SH_SHOPS[id].need || PLAY_IMGS.includes(SH_SHOPS[id].need));
const shRank = sum => SH_RANKS.filter(([n]) => sum >= n).pop()[1];
const shPeople = () => Object.keys(Avatar.CAST).filter(w => w !== '조수' && w !== '경찰');
const Sh = {
  G: null, slow: false,
  busy() { return false; },
  cleanup() { Sh.G = null; },
  menu() {
    Sh.G = null;
    const R = shRec(), nx = SH_RANKS.find(([n]) => n > R.sum), cur = R.cur && SH_SHOPS[R.cur.shop] ? R.cur : null;
    const b = Play.frame('수어 가게', `<div class="pg-wrap">
      <div class="card pg-hero">${playPic('g-shop', 'pg-hero-ic', 'store')}<div class="grow"><b class="pg-hero-t one">수어 가게</b><span class="dim pg-sub">손님이 수어로 말하는 대로 만들어 주세요</span></div></div>
      <div class="card pg-rank"><div class="grow"><b class="one">${shRank(R.sum)} · ${R.coins}원</b><span class="dim one">${nx ? `${nx[1]}까지 ${nx[0] - R.sum}원` : '가장 높은 등급이에요'} · 맞이한 손님 ${R.n}명</span></div></div>
      ${cur ? `<button class="btn pri wide lg" id="shCont">${ic('play')}<span class="one">${SH_SHOPS[cur.shop].name} ${cur.day}일째 이어 하기</span></button>` : ''}
      <h3 class="sec-h one">가게</h3>
      ${shOpen().map(id => { const K = SH_SHOPS[id], on = R.open[id], d = R.day[id] || 1; return `<button class="card act sh-go" data-s="${id}">${playPic(K.img, 'sh-go-ic', 'store')}<span class="act-t"><b class="one">${K.name}</b><span class="dim one">${on ? `${d}일째` : R.coins >= K.cost ? `${K.cost}원으로 열 수 있어요` : `${K.cost}원을 모으면 열려요`}</span></span>${on ? ic('chevron-right') : ic('lock')}</button>`; }).join('')}
    </div>`);
    if (cur) $('#shCont', b).onclick = () => Sh.start(cur.shop, cur.day, cur);
    b.addEventListener('click', async e => {
      const x = e.target.closest('.sh-go'); if (!x) return;
      const id = x.dataset.s, K = SH_SHOPS[id];
      if (R.open[id]) { Sh.news(id, R.day[id] || 1); return; }
      if (R.coins < K.cost) { toast(`${K.cost - R.coins}원을 더 모으면 열 수 있어요`); return; }
      const v = await ask(`<h2 class="one">${jo(K.name, '을')} 열까요?</h2><p class="dim">모은 돈 ${R.coins}원에서 ${K.cost}원을 써요.</p>`, [{ label: '다음에', val: 0 }, { label: '가게 열기', val: 1, cls: 'pri' }]);
      if (!v || R.open[id]) return;
      R.coins -= K.cost; R.open[id] = 1; R.day[id] = 1; saveP();
      Sh.news(id, 1);
    });
  },
  /* 하루를 열기 전: 오늘 새로 나오는 주문과 낱말 */
  news(shop, day) {
    const R = shRec(), K = SH_SHOPS[shop], top = R.day[shop] || 1, nw = shNews(shop, day);
    const words = day === 1 ? ['주세요'] : [];
    const b = Play.frame(K.name, `<div class="pg-wrap cf-news">
      <div class="card pg-hero">${playPic(K.img, 'sh-hero-ic', 'store')}<div class="grow"><b class="pg-hero-t one">${K.name} ${day}일째</b><span class="dim pg-sub">손님 ${shCount(day)}명이 와요</span></div></div>
      <h3 class="sec-h one">오늘 새로 나오는 주문</h3>
      ${nw.length ? nw.map(x => `<div class="card sh-new"><b>${esc(x.t)}</b>${x.rec ? Cafe.rec(x.rec, shop) : ''}${x.note ? `<p class="dim pg-note">${esc(x.note)}</p>` : ''}${playChips(x.words.concat(words.splice(0)))}</div>`).join('') : '<p class="dim pg-note">새 주문은 없어요. 지금까지 나온 주문이 섞여서 나와요.</p>'}
      <p class="dim pg-note">낱말을 누르면 수어를 볼 수 있어요. 손님은 재료가 놓인 차례대로, 넣을 것만 쭉 이어서 말해요.</p>
      ${top > 1 ? `<h3 class="sec-h one">다른 날 다시 하기</h3><div class="chips">${Array.from({ length: Math.min(top, 16) }, (_, i) => top - i).reverse().map(d => `<button class="chip sh-day${d === day ? ' on' : ''}" data-d="${d}"><span class="one">${d}일</span>${((R.star[shop] || {})[d] || 0) === 3 ? ic('star') : ''}</button>`).join('')}</div>` : ''}
    </div>`, { btns: [{ label: '가게 고르기', on: Sh.menu }, { label: '가게 열기', cls: 'pri', on: () => Sh.start(shop, day) }] });
    playChipClick(b);
    b.addEventListener('click', e => { const x = e.target.closest('.sh-day'); if (x) Sh.news(shop, +x.dataset.d); });
  },
  start(shop, day, cur) {
    const R = shRec();
    if (!cur) R.cur = cur = { shop, day, seed: (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, i: 0, got: 0, ok: 0, best: 0, miss: [] };
    saveP();
    Sh.G = { shop, day, cur, list: shDay(shop, day, cur.seed, shPeople()) };
    if (cur.i >= Sh.G.list.length) Sh.end(); else Sh.guest();
  },
  /* 손님 한 명 */
  guest() {
    const G = Sh.G, K = SH_SHOPS[G.shop], o = G.list[G.cur.i];
    Object.assign(G, { o, made: o.items.map(() => shBlank(G.shop)), it: 0, tries: 0, hints: new Set(), seen: new Set([0]), bad: new Set(), line: 0, done: false });
    G.lines = o.items.flatMap((x, n) => x.lines.map(l => ({ l, n })));
    const back = SH_TWIST[G.shop].same <= G.day && G.cur.i > 0;
    const b = Play.frame(`${K.name} ${G.day}일째`, Cafe.html(o, back, G.shop), {});
    G.b = b;
    $('#shLines', b).onclick = e => { const x = e.target.closest('button'); if (x) Sh.say(+x.dataset.i); };
    $('#shHint', b).onclick = Sh.hint;
    $('#shSlow', b).onclick = () => { Sh.slow = !Sh.slow; Play.player.slow(Sh.slow); $('#shSlow', b).classList.toggle('on', Sh.slow); $('#shSlow', b).setAttribute('aria-pressed', String(Sh.slow)); };
    if (back) $('#shPrev', b).onclick = Sh.prev;
    $('#shIts', b).onclick = e => { const x = e.target.closest('button'); if (x) { G.it = +x.dataset.i; Sh.paint(); } };
    Cafe.open(G);
    Cafe.foot();
    Sh.tell();
    Sh.paint();
    $('#shSlow', b).classList.toggle('on', Sh.slow);
    if (Sh.slow) Play.player.slow(true);
  },
  /* 주문을 처음부터 끝까지 이어서 말합니다. 말하는 동안에도 재료를 넣을 수 있고, 번호는 지금 어디쯤인지 보여 줍니다. */
  tell() {
    const G = Sh.G, words = G.lines.flatMap(x => x.l.s), of = G.lines.flatMap((x, i) => x.l.s.map(() => i)), hold = of.map((x, k) => (k < of.length - 1 && of[k + 1] !== x ? k : -1)).filter(k => k >= 0);
    G.telling = true; G.pin = null; G.line = 0; $('#shBub', G.b).hidden = true;
    const mine = () => Sh.G === G && G.telling;
    Sh.watch(words, {
      hold,
      onStep: k => { if (mine() && (of[k] !== G.line || !G.seen.has(of[k]))) { G.line = of[k]; G.seen.add(G.line); Sh.paintLines(); } },
      onDone: () => { if (mine()) { G.telling = false; Sh.paintLines(); } }
    });
    Sh.paintLines();
  },
  watch(words, on) {
    const G = Sh.G, K = SH_SHOPS[G.shop];
    Play.play($('.pv', G.b), words, Object.assign({ avatar: true, quiz: true, person: Avatar.cast(G.o.who), bg: CF_ONE.includes(G.shop) ? '' : playBg(K.img) }, on));
  },
  say(i) {
    const G = Sh.G; G.line = i; G.seen.add(i); G.telling = false; G.pin = null;
    $('#shBub', G.b).hidden = true;
    Sh.watch(G.lines[i].l.s);
    /* 두 가지를 주문하면, 듣는 말에 맞는 것을 보여 줍니다. */
    if (!G.done && G.it !== G.lines[i].n) { G.it = G.lines[i].n; Sh.paint(); }
    Sh.paintLines();
  },
  hint() {
    const G = Sh.G, i = G.line; if (G.done) return;
    if (!G.hints.has(i)) { G.hints.add(i); playMarkBad(G.lines[i].l.s.filter(w => !/^\d+$/.test(w)), null); Sh.missAdd(G.lines[i].l.s); }
    if (G.telling) G.pin = i;
    Sh.paintLines();
  },
  missAdd(ws) { const m = Sh.G.cur.miss; ws.forEach(w => { if (!/^\d+$/.test(w) && BY_W[w] && !m.includes(w)) m.push(w); }); saveP(); },
  prev() {
    const G = Sh.G, o = G.list[G.cur.i - 1];
    Sheet.open('앞 손님이 받은 것', o.items.map((x, n) => `<div class="card sh-new">${o.items.length > 1 ? `<b class="one">${n + 1}번 ${SH_SHOPS[G.shop].item}</b>` : ''}<div class="cf-prev">${Cafe.still(G.shop, x.st, G.day)}</div><ul class="sh-ul">${Sh.has(x.st).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('') + '<p class="dim pg-note">여기에 없는 것은 처음 그대로예요.</p>');
  },
  /* 처음 값과 다른 칸만 말로 */
  has(st) {
    const G = Sh.G, bl = shBlank(G.shop), s = shNorm(G.shop, st);
    return shKeys(G.shop).filter(k => { const p = shPartOf(G.shop, k); return p.day <= G.day && s[k] !== '' && s[k] !== bl[k]; }).map(k => shSay(G.shop, k, s[k]));
  },
  paintLines() {
    const G = Sh.G, b = G.b, two = G.o.items.length > 1;
    $('#shLines', b).innerHTML = G.lines.map((x, i) => `${two && (!i || G.lines[i - 1].n !== x.n) ? `<small class="one">${x.n + 1}번</small>` : ''}<button type="button" class="sh-ln num${i === G.line ? ' on' : ''}${G.seen.has(i) ? ' seen' : ''}${G.bad.has(i) ? ' bad' : ''}" data-i="${i}" aria-label="${i + 1}번째 말">${i + 1}</button>`).join('');
    /* 이어 말하는 동안 뜻을 보면, 다음 말로 넘어가도 그 뜻을 그대로 둡니다. */
    const at = G.telling && G.pin != null ? G.pin : G.line, open = G.hints.has(at) || G.done && !G.telling, m = $('#shMean', b), no = G.lines.length > 1 ? `${at + 1}. ` : '';
    m.hidden = !open; m.textContent = no + G.lines[at].l.ko; $('#shHint', b).hidden = G.hints.has(G.line) || G.done;
  },
  paint() {
    const G = Sh.G, b = G.b, K = SH_SHOPS[G.shop];
    if (G.o.items.length > 1) $('#shIts', b).innerHTML = G.o.items.map((_, i) => `<button type="button" data-i="${i}" class="${i === G.it ? 'on' : ''}" aria-pressed="${i === G.it}">${i + 1}번 ${K.item}</button>`).join('');
    Cafe.paint();
  },
  give() {
    const G = Sh.G, K = SH_SHOPS[G.shop]; if (G.done) return;
    const at = G.made.findIndex((_, n) => Cafe.lack(n));
    if (at >= 0) { const why = Cafe.lack(at); if (G.it !== at) { G.it = at; Sh.paint(); } toast(`${G.made.length > 1 ? `${at + 1}번 ${K.item}: ` : ''}${why}`); return; }
    const J = G.o.items.map((x, i) => shJudge(G.shop, x, G.made[i])), ok = J.every(x => x.ok), res = J.flatMap(x => x.lines);
    G.bad = new Set(res.map((x, i) => (x.ok ? -1 : i)).filter(i => i >= 0));
    if (ok) { Sh.finish(true); return; }
    buzz(false);
    G.tries++;
    if (G.tries >= 3) { Sh.finish(false); return; }
    const nums = [...G.bad];
    if (nums.length) { G.line = nums[0]; G.it = G.lines[nums[0]].n; }
    Sh.say(G.line); Sh.paint();
    const head = `<b>${nums.length ? `${nums.map(i => i + 1).join('·')}번째 말이 달라요` : '말하지 않은 것이 바뀌었어요'}</b>`;
    const ex = J.flatMap((x, i) => x.extra.map(k => Cafe.extra(k, shNorm(G.shop, G.made[i])))); Cafe.foot({ state: 'bad', msg: `${head}<span>${esc(ex[0] || '손님의 수어를 다시 보고 고쳐 주세요.')}</span>` });
  },
  finish(ok) {
    const G = Sh.G, cur = G.cur, R = shRec(); if (G.done) return;
    G.done = true;
    const pay = shPay(G.o, ok ? Math.min(1, G.tries) : 2, G.hints.size), first = ok && !G.tries && !G.hints.size;
    const words = i => G.lines[i].l.s.filter(w => !/^\d+$/.test(w));
    G.lines.forEach((_, i) => { if (G.hints.has(i)) return; if (ok || !G.bad.has(i)) { if (!G.bad.has(i)) playMarkOk(words(i)); } else { playMarkBad(words(i), null); Sh.missAdd(words(i)); } });
    cur.i++; cur.got += pay; cur.ok += ok ? 1 : 0; cur.best += first ? 1 : 0;
    R.n++; R.coins += pay; R.sum += pay; saveP(); studiedToday();
    buzz(ok);
    if (!ok) { G.made = G.o.items.map(x => Object.assign({}, x.st)); Cafe.answer(G); Sh.paint(); }
    Sh.paintLines();
    const bub = $('#shBub', G.b), happy = G.shop === 'fruit' ? [['좋다', '감사합니다'], '좋아요. 고맙습니다.'] : [['맛있다', '감사합니다'], '맛있어요. 고맙습니다.'];
    const say = ok ? happy : [['괜찮다', '감사합니다'], '괜찮아요. 고맙습니다.'];
    Sh.watch(say[0]); bub.textContent = say[1]; bub.hidden = false;
    const last = cur.i >= G.list.length;
    Play.foot({ state: ok ? 'ok' : 'bad', msg: `<b>${ok ? (first ? '한 번에 맞혔어요' : '주문대로 만들었어요') : '이렇게 만들면 돼요'} · ${pay}원</b><span>${ok ? '번호를 누르면 손님이 한 말의 뜻을 볼 수 있어요.' : `${[...G.bad].slice(0, 2).map(i => `${i + 1}번째: ${esc(G.lines[i].l.ko)}`).join(' ')}`}</span>`, btns: [{ label: last ? '가게 닫기' : '다음 손님', cls: 'pri', on: () => (last ? Sh.end() : Sh.guest()) }] });
  },
  end() {
    const G = Sh.G, R = shRec(), c = G.cur, n = G.list.length, K = SH_SHOPS[G.shop], stars = c.best === n ? 3 : c.ok === n || c.best >= n * 0.6 ? 2 : c.ok ? 1 : 0;
    const top = R.day[G.shop] || 1;
    R.star[G.shop] = R.star[G.shop] || {};
    R.star[G.shop][G.day] = Math.max(stars, R.star[G.shop][G.day] || 0);
    if (G.day >= top) R.day[G.shop] = G.day + 1;
    R.cur = null; saveP(); Rk.add(stars * RK.STAR);
    const nd = G.day + 1, nw = shNews(G.shop, nd), can = shOpen().find(id => !R.open[id] && R.coins >= SH_SHOPS[id].cost);
    const b = Play.frame(K.name, `<div class="pg-wrap">
      <div class="fin pg-fin"><div class="fin-ic">${ic('coins')}</div>
      <h2 class="one">${G.day}일째 장사 끝</h2>
      <p class="fin-name">손님 ${n}명 가운데 ${c.ok}명에게 주문대로 내줬어요. ${c.got}원을 벌었어요.</p>
      <div class="pg-stars" aria-label="별 ${stars}개">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}">${ic('star')}</i>`).join('')}</div>
      <p class="dim one">${shRank(R.sum)} · 모은 돈 ${R.coins}원</p></div>
      ${can ? `<div class="card sh-new"><b>${jo(SH_SHOPS[can].name, '을')} 열 수 있어요</b><p class="dim pg-note">가게 고르기에서 ${SH_SHOPS[can].cost}원으로 열어요.</p></div>` : ''}
      ${nw.length ? `<div class="card sh-new"><b>내일 새로 나오는 주문</b><p class="dim pg-note">${esc(nw.map(x => x.t).join(', '))}</p></div>` : ''}
      ${c.miss.length ? `<h3 class="sec-h one">복습에 넣은 낱말</h3>${playChips(c.miss)}` : '<p class="dim pg-note">뜻을 한 번도 보지 않고 모두 알아들었어요.</p>'}
    </div>`, { btns: [{ label: '가게 고르기', on: Sh.menu }, { label: '다음 날', cls: 'pri', on: () => Sh.news(G.shop, nd) }] });
    playChipClick(b);
  }
};
