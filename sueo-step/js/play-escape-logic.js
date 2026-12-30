'use strict';
/* 수어 방 탈출의 규칙과 자료(화면과 상관없는 부분). 방 그림은 js/play-room.js, 화면은 js/play-escape.js.
   한 판은 자물쇠(stages)를 차례로 여는 것이고, 앞 자물쇠를 열면 다음 단서와 편지가 나옵니다. 마지막은 편지를 모아 여는 문입니다.
   문에서부터 필요한 것을 정해 앞쪽 자물쇠에 나눠 넣고, 다 만든 판은 esCheck 가 수어만 읽어 처음부터 풀어 봅니다.
   못 풀거나 답이 어긋나면 다른 씨앗으로 다시 만듭니다. tools/escapecheck.js 가 난이도마다 많이 만들어 봅니다. */
const ES = {
  /* 판을 만드는 규칙이나 자료를 바꾸면 번호를 올립니다(하던 판은 씨앗만 저장해서, 번호가 다르면 이어 하지 않습니다). */
  REV: 2,
  LEVELS: {
    easy: { label: '쉬움', n: 2, dials: 2, fake: 0, note: '자물쇠 3개예요. 수어 한두 개만 읽으면 돼요.' },
    normal: { label: '보통', n: 4, dials: 3, fake: 0, note: '자물쇠 5개예요. 편지를 모아 문 번호를 풀어요.' },
    hard: { label: '어려움', n: 6, dials: 3, fake: 1, note: '자물쇠 7개예요. 가짜 편지가 한 장 섞여 있어요.' }
  },
  /* 방 다섯. box 자물쇠를 달 수 있는 곳, hide 물건을 숨길 수 있는 곳(뒤, 안), cnt 세는 물건, like 그 방에서 더 자주 나오는 자물쇠,
     who 편지를 쓴 사람, noKey 열쇠로 열기에는 어색한 곳.
     물건의 자리와 그림은 js/play-room.js 에 있고, 여기의 이름이 거기에 모두 있어야 합니다(tools/escapecheck.js 가 봅니다). */
  ROOMS: {
    granny: { label: '할머니 방', who: '손님', like: ['twin', 'day'], box: ['상자', '서랍', '가방', '그림'], noKey: [], cnt: ['꽃', '책', '우산'],
      hide: { 시계: '뒤', 그림: '뒤', 거울: '뒤', 침대: '뒤', 책: '뒤', 꽃: '뒤', 고양이: '뒤', 우산: '안', 상자: '안', 서랍: '안', 가방: '안' } },
    school: { label: '교실', who: '선생님', like: ['spell', 'day'], box: ['책상', '컴퓨터', '상자', '가방'], noKey: ['컴퓨터'], cnt: ['책', '연필', '공'],
      hide: { 시계: '뒤', 사진: '뒤', 책: '뒤', 의자: '뒤', 연필: '뒤', 공: '뒤', 컴퓨터: '뒤', 책상: '안', 상자: '안', 가방: '안' } },
    bakery: { label: '빵집 부엌', who: '요리사', like: ['count', 'minus'], box: ['냉장고', '서랍', '상자', '가방'], noKey: [], cnt: ['빵', '컵', '계란', '사과'],
      hide: { 시계: '뒤', 빵: '뒤', 컵: '뒤', 우유: '뒤', 계란: '뒤', 사과: '뒤', 냄비: '안', 냉장고: '안', 서랍: '안', 상자: '안', 가방: '안' } },
    hotel: { label: '호텔 방', who: '아저씨', like: ['num', 'color'], box: ['가방', '서랍', '냉장고', '그림'], noKey: [], cnt: ['수건', '컵', '모자'],
      hide: { 시계: '뒤', 그림: '뒤', 거울: '뒤', 침대: '뒤', 전화: '뒤', 텔레비전: '뒤', 수건: '뒤', 컵: '뒤', 모자: '안', 신발: '안', 가방: '안', 서랍: '안', 냉장고: '안' } },
    magic: { label: '마술사의 방', who: '화가', like: ['riddle', 'twin'], box: ['상자', '가방', '서랍', '책상'], noKey: [], cnt: ['카드', '새', '공', '꽃'],
      hide: { 시계: '뒤', 거울: '뒤', 의자: '뒤', 꽃: '뒤', 카드: '뒤', 새: '뒤', 공: '뒤', 토끼: '뒤', 모자: '안', 상자: '안', 가방: '안', 서랍: '안', 책상: '안' } }
  },
  /* 세는 물건: [물음, 가장 적을 때, 가장 많을 때]. 그림도 이 수까지만 그립니다. */
  CNT: {
    꽃: ['꽃이 몇 송이예요?', 3, 6], 책: ['책이 몇 권이에요?', 4, 7], 우산: ['우산이 몇 개예요?', 2, 4], 연필: ['연필이 몇 자루예요?', 3, 6], 공: ['공이 몇 개예요?', 2, 5],
    빵: ['빵이 몇 개예요?', 3, 7], 컵: ['컵이 몇 개예요?', 2, 5], 계란: ['계란이 몇 개예요?', 3, 6], 사과: ['사과가 몇 개예요?', 2, 5], 수건: ['수건이 몇 장이에요?', 2, 5],
    모자: ['모자가 몇 개예요?', 2, 4], 카드: ['카드가 몇 장이에요?', 4, 7], 새: ['새가 몇 마리예요?', 2, 4], 별: ['별이 몇 개예요?', 4, 7]
  },
  COLORS: { 빨강: '#d9482f', 노랑: '#f2b500', 파랑: '#2f6fd0', 초록: '#2c9a5b', 보라: '#8450c4', 분홍: '#ee7fae', 검정: '#2b2f33' },
  /* 문 번호판과 편지의 색 */
  INKS: ['빨강', '노랑', '파랑', '초록'],
  DAYS: ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'],
  /* 지문자 자물쇠의 낱말: [낱말, 자모]. 겹닿소리가 없는 것만 씁니다. */
  SPELL: {
    easy: [['소', 'ㅅㅗ'], ['새', 'ㅅㅐ'], ['코', 'ㅋㅗ'], ['곰', 'ㄱㅗㅁ'], ['별', 'ㅂㅕㄹ'], ['산', 'ㅅㅏㄴ'], ['집', 'ㅈㅣㅂ'], ['컵', 'ㅋㅓㅂ']],
    normal: [['책', 'ㅊㅐㄱ'], ['강', 'ㄱㅏㅇ'], ['나비', 'ㄴㅏㅂㅣ'], ['모자', 'ㅁㅗㅈㅏ'], ['포도', 'ㅍㅗㄷㅗ'], ['바다', 'ㅂㅏㄷㅏ'], ['기차', 'ㄱㅣㅊㅏ'], ['우유', 'ㅇㅜㅇㅠ']],
    hard: [['시계', 'ㅅㅣㄱㅖ'], ['의자', 'ㅇㅢㅈㅏ'], ['거울', 'ㄱㅓㅇㅜㄹ'], ['가방', 'ㄱㅏㅂㅏㅇ'], ['편지', 'ㅍㅕㄴㅈㅣ'], ['침대', 'ㅊㅣㅁㄷㅐ'], ['우산', 'ㅇㅜㅅㅏㄴ']]
  },
  JAMO: ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ', 'ㅐ', 'ㅔ'],
  /* 수수께끼: [수어, 우리말, 답, 틀린 보기]. 틀린 보기에는 설명이 맞는 것이 없어야 합니다. */
  RIDDLES: [
    [['동물', '귀', '길다', '무엇'], '귀가 긴 동물은 무엇일까요?', '토끼', ['고양이', '새', '물고기', '오리']],
    [['동물', '코', '길다', '무엇'], '코가 긴 동물은 무엇일까요?', '코끼리', ['고양이', '새', '물고기', '토끼']],
    [['동물', '하늘', '날다', '무엇'], '하늘을 나는 동물은 무엇일까요?', '새', ['고양이', '토끼', '물고기', '곰']],
    [['과일', '노랑', '길다', '무엇'], '노랗고 긴 과일은 무엇일까요?', '바나나', ['사과', '포도', '수박', '딸기']],
    [['과일', '안', '빨강', '크다', '무엇'], '안이 빨갛고 큰 과일은 무엇일까요?', '수박', ['사과', '포도', '바나나', '배']],
    [['하양', '마시다', '무엇'], '하얗고 마시는 것은 무엇일까요?', '우유', ['커피', '빵', '사과', '김치']],
    [['비', '오다', '필요하다', '무엇'], '비가 오면 필요한 것은 무엇일까요?', '우산', ['책', '의자', '거울', '시계']],
    [['밤', '자다', '곳', '어디'], '밤에 자는 곳은 어디일까요?', '침대', ['시계', '우산', '책', '서랍']],
    [['나', '얼굴', '보다', '무엇'], '내 얼굴을 보는 것은 무엇일까요?', '거울', ['책', '우산', '상자', '의자']],
    [['글', '쓰다', '필요하다', '무엇'], '글을 쓸 때 필요한 것은 무엇일까요?', '연필', ['우산', '컵', '신발', '모자']],
    [['시간', '보다', '무엇'], '시간을 보는 것은 무엇일까요?', '시계', ['우산', '컵', '신발', '의자']],
    [['덥다', '바람', '필요하다', '무엇'], '더울 때 바람이 나오는 것은 무엇일까요?', '선풍기', ['의자', '시계', '신발', '서랍']],
    [['동물', '느리다', '무엇'], '느린 동물은 무엇일까요?', '거북', ['토끼', '새', '고양이', '개']],
    [['동물', '물', '살다', '무엇'], '물에 사는 동물은 무엇일까요?', '물고기', ['고양이', '토끼', '돼지', '새']],
    [['생일', '먹다', '무엇'], '생일에 먹는 것은 무엇일까요?', '케이크', ['우유', '커피', '김치', '사과']],
    [['밥', '먹다', '필요하다', '무엇'], '밥을 먹을 때 필요한 것은 무엇일까요?', '숟가락', ['우산', '모자', '책', '시계']],
    [['멀다', '사람', '말하다', '필요하다', '무엇'], '먼 곳의 사람과 말할 때 필요한 것은 무엇일까요?', '전화', ['우산', '의자', '컵', '모자']],
    [['여행', '옷', '넣다', '무엇'], '여행 갈 때 옷을 넣는 것은 무엇일까요?', '가방', ['시계', '컵', '우산', '의자']]
  ],
  /* 손으로 여는 자물쇠: [할 수어, 함께 놓고 견줄 수어 둘]. 손 견본끼리 충분히 다른 것만 씁니다(tools/escapecheck.js 가 잽니다). */
  HAND: [['열다', '시계', '침대'], ['꽃', '가방', '편지'], ['책', '우산', '시계'], ['상자', '열쇠', '별'], ['거울', '집', '안녕하세요'], ['집', '책', '가방']],
  /* 닮은 수어: 앞의 낱말을 찾습니다. 뒤는 닮은 낱말(js/play-near.js 의 짝 가운데 방 탈출에 어울리는 것) */
  TWIN: [['할머니', '할아버지'], ['할아버지', '할머니'], ['어머니', '아버지'], ['아버지', '어머니'], ['딸', '아들'], ['아들', '딸'], ['내일', '모레'], ['어제', '그저께'], ['마시다', '먹다'], ['먹다', '마시다']],
  /* 자물쇠 이름, 할 일 */
  LOCKS: {
    num: ['번호 자물쇠', '수어로 나온 숫자를 차례로 맞춰 주세요.'],
    count: ['번호 자물쇠', '물음마다 방에서 세어 번호를 맞춰 주세요.'],
    minus: ['번호 자물쇠', '물음마다 빼고 남은 수를 맞춰 주세요.'],
    color: ['색 자물쇠', '수어로 나온 색을 차례로 눌러 주세요.'],
    spell: ['글자 자물쇠', '지문자를 읽고 글자를 차례로 눌러 주세요.'],
    day: ['요일 자물쇠', '수어를 읽고 맞는 요일을 눌러 주세요.'],
    riddle: ['수수께끼 자물쇠', '수어로 낸 수수께끼의 답을 눌러 주세요.'],
    twin: ['닮은 수어 자물쇠', ''],
    hand: ['손 자물쇠', '']
  },
  /* 이 종류는 물음이 자물쇠 안에 있어서, 방에서는 어디를 열지만 알려 줍니다. */
  INSIDE: ['count', 'minus', 'twin', 'hand']
};
const esIs = k => k !== 'find' && k !== 'lamp' && k !== 'order';

/* 편지 한 장: 숫자 하나를 수어로 */
function esLetter(type, room, r) {
  if (type === 'n1') { const n = 1 + Math.floor(r() * 9); return { type, s: [String(n)], ko: `${n}`, ans: n }; }
  if (type === 'clock') return { type, s: ['지금', '시계', '몇'], ko: '지금 몇 시예요?', ans: room.hour };
  if (type === 'sub') { const a = 5 + Math.floor(r() * 5), b = 1 + Math.floor(r() * (a - 1)); return { type, s: [String(a), '빼다', String(b)], ko: `${a} 빼기 ${b}`, ans: a - b }; }
  const w = type.slice(4);
  return { type, s: [w, '몇'], ko: ES.CNT[w][0], ans: room.n[w] };
}
/* 요일 문제. 어려움에서는 하루를 건너뜁니다. */
function esDay(level, r) {
  const D = ES.DAYS, i = Math.floor(r() * 7), at = k => D[(i + k + 14) % 7];
  if (level === 'easy') return { s: [D[i]], ko: `${D[i]}`, ans: D[i] };
  const forms = level === 'hard'
    ? [() => ({ s: ['어제', D[i], '내일', '요일', '무엇'], ko: `어제가 ${D[i]}이에요. 내일은 무슨 요일일까요?`, ans: at(2) }), () => ({ s: ['내일', D[i], '어제', '요일', '무엇'], ko: `내일이 ${D[i]}이에요. 어제는 무슨 요일일까요?`, ans: at(-2) })]
    : [() => ({ s: [D[i], '다음', '요일', '무엇'], ko: `${D[i]} 다음은 무슨 요일일까요?`, ans: at(1) }), () => ({ s: ['어제', D[i], '오늘', '무엇'], ko: `어제가 ${D[i]}이에요. 오늘은 무슨 요일일까요?`, ans: at(1) }), () => ({ s: ['내일', D[i], '오늘', '무엇'], ko: `내일이 ${D[i]}이에요. 오늘은 무슨 요일일까요?`, ans: at(-1) })];
  return rPick(r, forms)();
}
/* 자물쇠 종류 고르기. avoid 는 바로 앞 판에 나온 종류라서 덜 나옵니다. */
function esKinds(level, r, avoid, K) {
  const n = ES.LEVELS[level].n, no = new Set(avoid || []), f = k => (no.has(k) ? .45 : 1) * (K.like.includes(k) ? 2 : 1), out = [];
  const lots = level === 'easy' ? ['num', 'color', 'spell', 'day', 'twin', 'hand'] : ['num', 'color', 'spell', 'day', 'twin', 'hand', 'count', 'minus', 'riddle'];
  const has = { easy: [.45, .2, .2], normal: [.7, .5, .35], hard: [1, .8, .6] }[level];
  if (r() < has[0]) out.push('find', 'key');
  if (out.length < n && r() < has[1] * f('lamp')) out.push('lamp');
  if (out.length < n && r() < has[2] * f('order')) out.push('order');
  if (out.length < n && !out.includes('find') && r() < (level === 'easy' ? .25 : .4)) out.push('find');
  const box = () => out.filter(esIs).length;
  for (let g = 0; g < 200 && out.length < n; g++) {
    if (box() >= K.box.length) { const x = ['lamp', 'order', 'find'].find(k => !out.includes(k)); if (!x) return null; out.push(x); continue; }
    const left = lots.filter(k => !out.includes(k)), sum = left.reduce((t, k) => t + f(k), 0);
    let t = r() * sum; out.push(left.find(k => (t -= f(k)) <= 0) || left[left.length - 1]);
  }
  return out.length === n ? out : null;
}

function esBuild(level, seed, avoid, id) {
  const L = ES.LEVELS[level], K = ES.ROOMS[id], r = playRng(seed);
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const room = { room: id, n: {}, hour: int(1, 9), pose: int(0, 2), tint: int(0, 2), tone: int(0, 2) };
  K.cnt.concat('별').forEach(w => { room.n[w] = int(ES.CNT[w][1], ES.CNT[w][2]); });
  let ks = esKinds(level, r, avoid, K); if (!ks) return null;
  ks = rShuffle(r, ks);
  /* 열쇠는 찾은 다음에 */
  const kf = ks.indexOf('find'), kk = ks.indexOf('key');
  if (kk >= 0 && kk < kf) { ks[kk] = 'find'; ks[kf] = 'key'; }
  const boxes = rShuffle(r, K.box), st = ks.map((k, i) => ({ i, k, obj: esIs(k) ? boxes.pop() : '' }));
  /* 열쇠 자물쇠가 어색한 곳에 갔으면 다른 자물쇠나 남은 곳과 바꿉니다. */
  const ky = st.find(x => x.k === 'key');
  if (ky && K.noKey.includes(ky.obj)) { const o = st.find(x => x !== ky && x.obj && !K.noKey.includes(x.obj)), t = ky.obj; if (o) { ky.obj = o.obj; o.obj = t; } else ky.obj = boxes.find(b => !K.noKey.includes(b)); }
  const used = new Set(st.map(x => x.obj).filter(Boolean));
  /* 앞뒤 차례: 어느 자물쇠를 열어야 이 단서가 나오는지 */
  const kids = i => st.filter(x => x.from === i).length;
  st.forEach((x, i) => {
    if (!i) { x.from = -1; return; }
    if (x.k === 'key') { x.from = st.findIndex(y => y.k === 'find'); return; }
    const can = st.slice(0, i).filter(y => kids(y.i) < 2).map(y => y.i);
    x.from = level === 'easy' || r() < .55 ? (can.includes(i - 1) ? i - 1 : rPick(r, can)) : rPick(r, can);
  });
  /* 물건 정하기 */
  const free = rShuffle(r, Object.keys(K.hide).filter(w => !used.has(w)));
  const flat = free.filter(w => !K.box.includes(w));
  const paired = kk >= 0;
  const find = st.find(x => x.k === 'find'), order = st.find(x => x.k === 'order'), lamp = st.find(x => x.k === 'lamp');
  if (order) {
    order.ans = flat.splice(0, level === 'hard' ? 3 : 2);
    const [a, b, c] = order.ans;
    order.s = c ? ['처음', a, '다음', b, '마지막', c] : [a, '다음', b];
    order.ko = c ? `처음은 ${a}, 다음은 ${b}, 마지막은 ${c}` : `${a} 다음에 ${b}`;
  }
  /* 편지 나누기: 끝에 있는 자물쇠, 열쇠가 없는 찾기, 불 끄기에는 꼭 편지가 있습니다. */
  const total = L.dials + L.fake + (L.fake ? 1 : 0);
  const must = new Set(st.filter(x => !kids(x.i) || (x === find && !paired) || x === lamp).map(x => x.i));
  if (must.size > total) return null;
  const put = [...must]; rShuffle(r, st.map(x => x.i).filter(i => !must.has(i))).forEach(i => { if (put.length < total) put.push(i); });
  if (put.length < total) return null;
  put.sort((a, b) => a - b);
  const inks = rShuffle(r, ES.INKS).slice(0, L.dials + L.fake), letters = [];
  /* 어려움의 마지막 편지는 색 차례이고, 차례에 없는 색이 가짜입니다. */
  const last = L.fake ? put.filter(i => i !== (lamp ? lamp.i : -1)).pop() : -1;
  const cntIn = new Set();
  const cs = st.find(x => x.k === 'count');
  if (cs) { const ws = rShuffle(r, K.cnt).slice(0, 2); ws.forEach(w => cntIn.add(w)); cs.parts = ws.map(w => esLetter('cnt:' + w, room, r)); }
  const ms = st.find(x => x.k === 'minus');
  if (ms) { const seen = new Set(); ms.parts = [0, 1].map(() => { let q; for (let g = 0; g < 9; g++) { q = esLetter('sub', room, r); if (!seen.has(q.ko)) break; } seen.add(q.ko); return q; }); }
  const cnts = K.cnt.filter(w => !cntIn.has(w)).map(w => 'cnt:' + w);
  let pool = rShuffle(r, level === 'easy' ? ['n1', ...cnts] : level === 'normal' ? ['n1', 'clock', 'sub', ...cnts] : ['clock', 'sub', ...cnts]);
  if (ms) pool = pool.filter(t => t !== 'sub');
  pool.push('n1', 'n1');
  put.forEach(i => {
    if (i === last) { st[i].plan = true; return; }
    const q = esLetter(lamp && i === lamp.i ? 'cnt:별' : pool.shift(), room, r);
    q.ink = inks[letters.length]; q.at = i; letters.push(q); st[i].letter = letters.length - 1;
  });
  if (letters.length !== L.dials + L.fake) return null;
  /* 문: dials 는 번호판마다 맞는 편지 번호 */
  const door = { dials: rShuffle(r, letters.map((_, i) => i)).slice(0, L.dials) };
  if (L.fake) { const cs2 = door.dials.map(i => letters[i].ink); door.plan = { s: cs2, ko: `${cs2.join(', ')} 차례예요. 없는 색은 가짜예요.` }; }
  door.ans = door.dials.map(i => letters[i].ans);
  /* 단서의 수어 */
  st.forEach(x => {
    const lead = level === 'hard' && esIs(x.k) ? [x.obj] : [], place = x.obj === '그림' ? '그림 뒤 금고' : x.obj;
    if (ES.INSIDE.includes(x.k)) { const on = x.obj === '컴퓨터'; x.s = [x.obj, on ? '켜다' : '열다']; x.ko = `${jo(place, '을')} ${on ? '켜세요' : '여세요'}.`; }
    if (x.k === 'find') {
      const o = x.obj = free.filter(w => !(order && order.ans.includes(w)))[0]; if (!o) { x.bad = 1; return; }
      const it = paired ? '열쇠' : '편지', p = K.hide[o], o2 = free.filter(w => w !== o && !(order && order.ans.includes(w)))[0];
      x.item = it;
      if (level === 'easy') { x.s = [o, p]; x.ko = `${o} ${jo(p, '을')} 보세요.`; }
      else if (level === 'normal' || !o2) { x.s = [o, p, it, '있다']; x.ko = `${o} ${p}에 ${jo(it, '이')} 있어요.`; }
      else { const p2 = K.hide[o2]; x.not = o2; x.s = [o2, p2, '없다', o, p, '있다']; x.ko = `${o2} ${p2}에는 없고, ${o} ${p}에 있어요.`; }
      x.ans = o;
    } else if (x.k === 'key') { x.s = level === 'easy' ? [x.obj] : ['열쇠', x.obj, '열다']; x.ko = level === 'easy' ? `${place}` : `열쇠로 ${jo(place, '을')} 여세요.`; x.ans = x.obj; }
    else if (x.k === 'lamp') { x.s = ['빛', '끄다']; x.ko = '불을 끄세요.'; x.obj = x.ans = '등'; }
    else if (x.k === 'num') { const n = { easy: 2, normal: 3, hard: 4 }[level]; x.ans = Array.from({ length: n }, () => int(1, 9)); x.s = lead.concat(x.ans.map(String)); x.ko = x.ans.join(', '); }
    else if (x.k === 'color') { const n = { easy: 2, normal: 3, hard: 4 }[level]; x.ans = rShuffle(r, Object.keys(ES.COLORS)).slice(0, n); x.opts = rShuffle(r, x.ans.concat(rShuffle(r, Object.keys(ES.COLORS).filter(c => !x.ans.includes(c))).slice(0, 6 - n))); x.s = lead.concat(x.ans); x.ko = x.ans.join(', '); }
    else if (x.k === 'spell') {
      const [w, js] = rPick(r, ES.SPELL[level]), a = [...js]; x.word = w; x.ans = a;
      const own = [...new Set(a)]; x.opts = rShuffle(r, own.concat(rShuffle(r, ES.JAMO.filter(j => !own.includes(j))).slice(0, 8 - own.length)));
      x.s = lead.concat(a); x.ko = `${a.join(', ')} (${w})`;
    } else if (x.k === 'day') { const q = esDay(level, r); x.ans = q.ans; x.s = lead.concat(q.s); x.ko = q.ko; }
    else if (x.k === 'riddle') { const [s, ko, an, no] = rPick(r, ES.RIDDLES); x.ans = an; x.s = lead.concat(s); x.ko = ko; x.opts = rShuffle(r, [an].concat(rShuffle(r, no).slice(0, 3))); }
    else if (x.k === 'twin') { const t = rPick(r, ES.TWIN); x.word = t[0]; x.alt = t[1]; x.ans = t[0]; }
    else if (x.k === 'hand') { const t = rPick(r, ES.HAND); x.word = t[0]; x.far = t.slice(1); x.ans = t[0]; }
    else if (x.k === 'count' || x.k === 'minus') x.ans = x.parts.map(q => q.ans);
    if (lead.length && !ES.INSIDE.includes(x.k) && x.k !== 'key') x.ko = `${place}: ${x.ko}`;
  });
  if (st.some(x => x.bad || !x.s)) return null;
  return { v: 1, level, seed, room, stages: st, letters, door, kinds: ks };
}

/* ----- 풀어 보기: 답(ans)은 보지 않고 수어와 방 모습만으로 답을 구합니다. ----- */
function esReadNum(s, room) {
  if (s.length === 1 && /^[1-9]$/.test(s[0])) return +s[0];
  if (s.length === 3 && s[1] === '빼다') return +s[0] - +s[2];
  if (s.join(' ') === '지금 시계 몇') return room.hour;
  if (s.length === 2 && s[1] === '몇' && room.n[s[0]]) return room.n[s[0]];
  return NaN;
}
function esReadDay(s) {
  const D = ES.DAYS, g = (w, k) => D[(D.indexOf(w) + k + 14) % 7], j = s.join(' ');
  const ds = s.filter(w => D.includes(w)); if (ds.length !== 1) return '';
  if (s.length === 1) return ds[0];
  if (s[1] === '다음') return g(ds[0], 1);
  const now = { 어제: 1, 내일: -1 }[s[0]]; if (now === undefined || s[1] !== ds[0]) return '';
  return g(ds[0], now + ({ 오늘: 0, 내일: 1, 어제: -1 }[s[2]] || 0)) + (j.endsWith('무엇') ? '' : '?');
}
function esReadStage(G, x) {
  const s = x.s.slice(), K = ES.ROOMS[G.room.room], O = Object.keys(K.hide);
  if (x.k === 'find') { let i = s.indexOf('없다'); const t = i >= 0 ? s.slice(i + 1) : s; return O.includes(t[0]) && K.hide[t[0]] === t[1] ? t[0] : ''; }
  if (x.k === 'lamp') return s.join(' ') === '빛 끄다' ? '등' : '';
  if (x.k === 'key') return s.find(w => K.box.includes(w)) || '';
  if (x.k === 'order') return s.filter(w => O.includes(w));
  if (x.k === 'twin' || x.k === 'hand') return x.word;
  if (x.parts) return x.parts.map(q => esReadNum(q.s, G.room));
  if (G.level === 'hard') { if (s.shift() !== x.obj) return ''; }
  if (x.k === 'num') return s.map(w => +w);
  if (x.k === 'color') return s.filter(w => ES.COLORS[w]);
  if (x.k === 'spell') return s;
  if (x.k === 'day') return esReadDay(s);
  if (x.k === 'riddle') { const q = ES.RIDDLES.find(y => y[0].join() === s.join()); return q ? q[2] : ''; }
  return '';
}
/* 지금 열 수 있는 자물쇠(단서를 받은 것). done 은 연 자물쇠 번호의 Set */
function esOpen(G, done) { return G.stages.filter(x => !done.has(x.i) && (x.from < 0 || done.has(x.from))); }
function esCheck(G, byW) {
  const e = [], say = (...a) => e.push(a.join(' ')), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const L = ES.LEVELS[G.level], K = ES.ROOMS[G.room.room], done = new Set(), got = new Set(); let plan = !L.fake, open = 0;
  if (G.stages.length !== L.n) say('자물쇠 수', G.stages.length);
  for (let g = 0; g < 20 && done.size < G.stages.length; g++) {
    const now = esOpen(G, done); open = Math.max(open, now.length);
    const can = now.filter(x => x.k !== 'key' || done.has(G.stages.findIndex(y => y.k === 'find')));
    if (!can.length) { say('막힘', [...done].join()); break; }
    const x = can[(G.seed + g) % can.length], a = esReadStage(G, x);
    if (!eq(a, x.ans)) say(x.k, '답이 다름', JSON.stringify(a), JSON.stringify(x.ans), x.s.join(' '));
    done.add(x.i); if (x.letter !== undefined) got.add(x.letter); if (x.plan) plan = true;
  }
  if (got.size !== L.dials + L.fake || !plan) say('편지가 모자람', got.size);
  /* 문 */
  const val = i => esReadNum(G.letters[i].s, G.room), byInk = {}; G.letters.forEach((q, i) => { byInk[q.ink] = i; });
  if (Object.keys(byInk).length !== G.letters.length) say('편지 색이 겹침');
  const seq = L.fake ? G.door.plan.s.map(c => byInk[c]) : G.door.dials;
  if (!eq(seq.map(val), G.door.ans) || G.door.ans.length !== L.dials) say('문 번호가 다름');
  if (G.door.ans.concat(...G.stages.filter(x => x.parts).map(x => x.ans)).some(n => !(n >= 1 && n <= 9))) say('번호 범위');
  /* 자리 겹침 */
  const objs = G.stages.map(x => x.obj).filter(Boolean); if (new Set(objs).size !== objs.length) say('물건이 겹침', objs.join());
  const od = G.stages.find(x => x.k === 'order'); if (od && (new Set(od.ans).size !== od.ans.length || od.ans.some(w => objs.includes(w)))) say('차례 물건이 겹침');
  if (G.stages.filter(x => x.k === 'find').length > 1) say('찾기가 두 번');
  G.stages.forEach(x => { if (esIs(x.k) && !K.box.includes(x.obj)) say(x.k, '자물쇠 자리', x.obj); if (x.k === 'key' && K.noKey.includes(x.obj)) say('열쇠가 어색한 곳', x.obj); });
  if (open > 3) say('열린 단서가 많음', open);
  G.stages.forEach(x => {
    if (x.opts) { if (new Set(x.opts).size !== x.opts.length) say(x.k, '보기가 겹침'); [].concat(x.ans).forEach(a => { if (!x.opts.includes(a)) say(x.k, '보기에 답이 없음'); }); }
    if (x.k === 'find' && x.item === '편지' && x.letter === undefined && !x.plan) say('찾은 것이 없음');
  });
  /* 빈손으로 끝나는 자물쇠가 없는지 */
  G.stages.forEach(x => { if (x.letter === undefined && !x.plan && !G.stages.some(y => y.from === x.i)) say(x.k, '아무것도 안 나옴'); });
  if (byW) esWords(G).forEach(w => { if (!byW[w]) say('없는 낱말', w); });
  return e;
}
/* 이 판에 나오는 수어 */
function esWords(G) {
  return [...new Set([].concat(...G.stages.map(x => x.s.concat(x.word && x.k !== 'spell' ? [x.word] : [], x.alt || [], x.far || [], ...(x.parts || []).map(q => q.s))), ...G.letters.map(q => q.s), G.door.plan ? G.door.plan.s : []))];
}
function esMake(level, seed, avoid, id) {
  if (!ES.LEVELS[level]) level = 'normal';
  if (!ES.ROOMS[id]) id = 'granny';
  for (let t = 0; t < 200; t++) {
    const G = esBuild(level, (seed + t * 7919) >>> 0, avoid, id);
    if (G && !esCheck(G).length) { G.start = seed >>> 0; G.tries = t; return G; }
  }
  return null;
}
/* 오늘의 방: 날짜로 방과 씨앗이 정해져서 누구에게나 같은 방이 나옵니다. 앞 판에 나온 종류(avoid)는 보지 않습니다. */
function esToday(day, level) {
  const ids = Object.keys(ES.ROOMS);
  return { id: ids[playHash('esr' + day) % ids.length], seed: playHash('es' + day + level) };
}
