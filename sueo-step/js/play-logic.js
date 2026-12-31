'use strict';
/* 놀이(수어 추리, 여행 이야기)의 자료와 규칙. 화면과 상관없는 부분만 모았습니다.
   tools/playcheck.js 가 이 파일만 불러서 사건과 여행을 많이 만들어 보고 검사합니다.
   단서와 대사의 수어(s)는 앱에 있는 낱말 영상을 차례로 이어서 보여 줍니다. 실제 수어 문법과 표정은 담지 못합니다. */

/* ---------- 공통 ---------- */
function playRng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function playHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rShuffle(r, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
function rPick(r, a) { return a[Math.floor(r() * a.length)]; }

/* 받침이 있는지 보고 조사를 붙입니다. jo('요리사', '은') → '요리사는' */
function hasJong(w) {
  const c = String(w).charCodeAt(String(w).length - 1);
  if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 !== 0;
  return /[013678]$/.test(String(w));
}
function isRieul(w) { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 === 8; }
const JOSA = { 도: ['도', '도'],  은: ['은', '는'], 이: ['이', '가'], 을: ['을', '를'], 과: ['과', '와'], 이에요: ['이에요', '예요'], 이랑: ['이랑', '랑'] };
function jo(w, k) {
  if (k === '으로') return w + (hasJong(w) && !isRieul(w) ? '으로' : '로');
  const p = JOSA[k]; return w + (hasJong(w) ? p[0] : p[1]);
}

/* ---------- 수어 추리 ---------- */
const MX_ATTR = { hat: '모자', gl: '안경', bag: '가방' };
const MX_SIZE = { s: '작다', b: '크다', l: '길다' };
const MX_SIZE_KO = { s: '작아요', b: '커요', l: '길어요' };
const MX = {
  /* 그림 카드를 쓰는 인물·장소·물건(보통, 어려움). 인물의 모자·안경·가방은 사건마다 무작위로 정합니다(mxWear). 그림과는 상관없습니다. */
  people: [
    { w: '요리사', img: 'p-cook' },
    { w: '화가', img: 'p-painter' },
    { w: '기자', img: 'p-reporter' },
    { w: '간호사', img: 'p-nurse' },
    { w: '사진사', img: 'p-photo' },
    { w: '미용사', img: 'p-hair' },
    { w: '가수', img: 'p-singer' },
    { w: '농부', img: 'p-farmer' }
  ],
  places: [
    { w: '부엌', img: 'l-kitchen' }, { w: '도서관', img: 'l-library' }, { w: '미용실', img: 'l-salon' }, { w: '극장', img: 'l-theater' },
    { w: '주차장', img: 'l-parking' }, { w: '빵집', img: 'l-bakery' }, { w: '서점', img: 'l-bookstore' }, { w: '호텔', img: 'l-hotel' }
  ],
  objects: [
    { w: '반지', img: 'o-ring', size: 's' }, { w: '시계', img: 'o-watch', size: 's' }, { w: '케이크', img: 'o-cake', size: 'b' }, { w: '그림', img: 'o-painting', size: 'b' },
    { w: '우산', img: 'o-umbrella', size: 'l' }, { w: '카메라', img: 'o-camera', size: 'b' }, { w: '편지', img: 'o-letter', size: 's' }, { w: '꽃', img: 'o-flower', size: 's' }
  ],
  /* 쉬움: 첫걸음 낱말로만 만든 카드. 모자·안경·크기 단서는 쓰지 않습니다. */
  easy: {
    people: [
      { w: '선생님', img: 'p-teacher' }, { w: '학생', img: 'p-student' }, { w: '의사', img: 'p-doctor' }, { w: '경찰', img: 'p-cop' },
      { w: '친구', img: 'p-friend' }, { w: '손님', img: 'p-guest' }, { w: '이웃', img: 'p-neighbor' }, { w: '환자', img: 'p-patient' }
    ],
    places: [
      { w: '집', img: 'l-home' }, { w: '학교', img: 'l-school' }, { w: '병원', img: 's-hospital' }, { w: '교회', img: 'l-church' },
      { w: '식당', img: 's-restaurant' }, { w: '시장', img: 's-market' }, { w: '은행', img: 'l-bank' }, { w: '도서관', img: 'l-library' }
    ],
    objects: [
      { w: '돈', img: 'o-money' }, { w: '전화', img: 'o-phone' }, { w: '책', img: 'o-book' }, { w: '휴대폰', img: 'o-mobile' },
      { w: '컴퓨터', img: 'o-computer' }, { w: '사진', img: 'o-photo' }, { w: '약', img: 'o-medicine' }, { w: '가방', img: 'o-bag' }
    ]
  },
  intros: [
    { ko: '할머니 생일잔치에서 선물이 없어졌어요.', s: ['할머니', '생일', '선물', '없다'] },
    { ko: '친구 결혼식에서 선물이 없어졌어요.', s: ['친구', '결혼', '선물', '없다'] },
    { ko: '크리스마스 잔치에서 선물이 없어졌어요.', s: ['크리스마스', '선물', '없다'] },
    { ko: '선생님 축하 모임에서 선물이 없어졌어요.', s: ['선생님', '축하', '선물', '없다'] }
  ],
  times: ['아침', '저녁', '밤'],
  LEVELS: {
    easy: { n: 4, label: '쉬움', open: 2, min: 3, max: 6, maxDirect: 3, types: 2 },
    normal: { n: 5, label: '보통', open: 3, min: 5, max: 8, maxDirect: 2, types: 3 },
    hard: { n: 6, label: '어려움', open: 4, min: 6, max: 9, maxDirect: 1, types: 4, liar: true }
  },
  MAX_ASK: 5,
  MAX_ACCUSE: 2
};

/* ---------- 사건 종류 ----------
   종류마다 세 번째 카드(물건·간식·선물·요일·동물·연습·도운 일)와 문장 틀이 다릅니다. 풀이 규칙(세 장 가운데 하나씩 맞히기)은 같습니다.
   acc 는 답을 낼 때 쓰는 말입니다(범인이 없는 사건에서는 고발이라고 하지 않습니다).
   v(C) 는 그 사건에서 쓸 문장 틀을 돌려줍니다. 문장마다 [뜻, 수어 낱말 차례] 입니다. */
const MX_TASTE = { h: '뜨겁다', c: '시원하다', m: '맵다', z: '짜다', s: '달다' };
const MX_TASTE_KO = { h: '뜨거웠어요', c: '시원했어요', m: '매웠어요', z: '짰어요', s: '달았어요' };
const MX_DRINK = ['우유', '커피'];
const MX_DAYS = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
function mxEat(o) { return MX_DRINK.includes(o) ? ['마셨어요', '마시다'] : ['먹었어요', '먹다']; }
const MX_KINDS = {
  theft: {
    label: '사라진 선물', short: '무엇을 가져갔나', sub: '누가 어디서 무엇을 가져갔나', oName: '물건', oIc: 'gift',
    objects: MX.objects, easyObjects: MX.easy.objects, intros: MX.intros, words: ['범인', '선물'],
    oAttr: { key: 'size', W: MX_SIZE },
    rule: '범인 한 명이 혼자 몰래 가져갔어요. 누가, 어디서, 무엇을 가져갔는지 찾아요.',
    liarRule: '범인의 말은 모두 거짓이고, 다른 사람의 말은 모두 참이에요.', finder: '범인', acc: ['고발', '고발하기', '고발할 수'], winTitle: '범인을 찾았어요', wrongTitle: '범인이 아니에요',
    end: (P, L, O) => `${jo(P, '이')} ${L}에서 ${jo(O, '을')} 가져갔어요.`,
    v: () => ({
      notP: n => [`${jo(n, '은')} 범인이 아니에요.`, [n, '범인', '아니요']],
      isP: n => [`${jo(n, '이')} 범인이에요.`, [n, '범인']],
      notL: l => [`범인은 ${l}에 가지 않았어요.`, ['범인', l, '가다', '아니요']],
      isL: l => [`범인은 ${l}에 갔어요.`, ['범인', l, '가다']],
      notO: o => [`${jo(o, '은')} 그대로 있어요.`, [o, '있다']],
      isO: o => [`${jo(o, '이')} 없어졌어요.`, [o, '없다']],
      notO2: (x, y) => [`${jo(x, '과')} ${jo(y, '은')} 그대로 있어요.`, [x, y, '있다']],
      isO2: (x, y) => [`${jo(x, '과')} ${jo(y, '이')} 없어졌어요.`, [x, y, '없다']],
      who: ['범인은', ['범인']],
      ifthen: (n, o) => [`${jo(n, '이')} 범인이라면, 선물은 ${jo(o, '이에요')}.`, [n, '범인', '선물', o]],
      oAttr: z => [`없어진 선물은 ${MX_SIZE_KO[z]}.`, ['선물', MX_SIZE[z]]],
      time: T => [`범인은 ${T}에 몰래 왔어요.`, ['범인', T, '오다']]
    })
  },
  snack: {
    label: '간식 도둑', short: '무엇을 먹었나', sub: '누가 어디서 무엇을 먹었나', oName: '간식', oIc: 'gift',
    objects: [
      { w: '빵', img: 'f-bread' }, { w: '사과', img: 'f-apple', taste: 's' }, { w: '우유', img: 'f-milk', taste: 'c' }, { w: '떡', img: 'f-tteok', taste: 'm' },
      { w: '과자', img: 'f-chips', taste: 'z' }, { w: '커피', img: 'f-coffee', taste: 'h' }, { w: '라면', img: 'f-ramen', taste: 'h' }, { w: '아이스크림', img: 'f-icecream', taste: 'c' }
    ],
    intros: [
      { ko: '학교 축제에서 먹을 것이 없어졌어요.', s: ['학교', '축제', '먹다', '없다'] },
      { ko: '할머니 생일에 준비한 먹을 것이 없어졌어요.', s: ['할머니', '생일', '준비', '먹다', '없다'] },
      { ko: '교회 축제에서 먹을 것이 없어졌어요.', s: ['교회', '축제', '먹다', '없다'] },
      { ko: '회사에서 먹을 것이 없어졌어요.', s: ['회사', '먹다', '없다'] }
    ],
    words: ['범인', '먹다', '마시다'],
    oAttr: { key: 'taste', W: MX_TASTE },
    rule: '범인 한 명이 혼자 몰래 먹었어요. 누가, 어디서, 무엇을 먹었는지 찾아요.',
    liarRule: '범인의 말은 모두 거짓이고, 다른 사람의 말은 모두 참이에요.', finder: '범인', acc: ['고발', '고발하기', '고발할 수'], winTitle: '간식 도둑을 찾았어요', wrongTitle: '범인이 아니에요',
    end: (P, L, O) => `${jo(P, '이')} ${L}에서 ${jo(O, '을')} 몰래 ${mxEat(O)[0]}.`,
    v: () => ({
      notP: n => [`${jo(n, '은')} 범인이 아니에요.`, [n, '범인', '아니요']],
      isP: n => [`${jo(n, '이')} 범인이에요.`, [n, '범인']],
      notL: l => [`범인은 ${l}에 가지 않았어요.`, ['범인', l, '가다', '아니요']],
      isL: l => [`범인은 ${l}에 갔어요.`, ['범인', l, '가다']],
      notO: o => [`${jo(o, '은')} 그대로 있어요.`, [o, '있다']],
      isO: o => [`${jo(o, '이')} 없어졌어요.`, [o, '없다']],
      notO2: (x, y) => [`${jo(x, '과')} ${jo(y, '은')} 그대로 있어요.`, [x, y, '있다']],
      isO2: (x, y) => [`${jo(x, '과')} ${jo(y, '이')} 없어졌어요.`, [x, y, '없다']],
      who: ['범인은', ['범인']],
      ifthen: (n, o) => [`${jo(n, '이')} 범인이라면, ${jo(o, '을')} ${mxEat(o)[0]}.`, [n, '범인', o, mxEat(o)[1]]],
      oAttr: z => [`범인이 먹은 것은 ${MX_TASTE_KO[z]}.`, ['범인', '먹다', MX_TASTE[z]]],
      time: T => [`범인은 ${T}에 몰래 먹었어요.`, ['범인', T, '먹다']]
    })
  },
  gift: {
    label: '깜짝 선물', short: '무슨 선물을 준비했나', sub: '누가 어디서 무슨 선물을 준비했나', oName: '선물', oIc: 'gift',
    objects: MX.objects,
    easyObjects: ['책', '휴대폰', '컴퓨터', '사진', '가방', '돈', '전화', '꽃'].map(w => MX.easy.objects.find(o => o.w === w) || { w, img: 'o-flower' }),
    intros: [
      { ko: '선생님 생일에 누군가 몰래 선물을 준비했어요.', s: ['선생님', '생일', '선물', '준비'] },
      { ko: '할머니 생일에 누군가 몰래 선물을 준비했어요.', s: ['할머니', '생일', '선물', '준비'] },
      { ko: '크리스마스에 누군가 몰래 선물을 준비했어요.', s: ['크리스마스', '선물', '준비'] },
      { ko: '친구 결혼을 축하하려고 누군가 몰래 선물을 준비했어요.', s: ['친구', '결혼', '축하', '선물', '준비'] }
    ],
    words: ['선물', '준비'],
    oAttr: { key: 'size', W: MX_SIZE },
    rule: '한 사람이 혼자 몰래 선물을 준비했어요. 누가, 어디서, 무슨 선물을 준비했는지 찾아요.',
    liarRule: '선물을 준비한 사람의 말은 모두 거짓이고, 다른 사람의 말은 모두 참이에요.', finder: '준비한 사람', acc: ['정답', '정답 말하기', '말할 수'], winTitle: '선물을 준비한 사람을 찾았어요', wrongTitle: '준비한 사람이 아니에요',
    end: (P, L, O) => `${jo(P, '이')} ${L}에서 ${jo(O, '을')} 몰래 준비했어요.`,
    v: () => ({
      notP: n => [`${jo(n, '은')} 선물을 준비하지 않았어요.`, [n, '선물', '준비', '아니요']],
      isP: n => [`${jo(n, '이')} 선물을 준비했어요.`, [n, '선물', '준비']],
      notL: l => [`선물은 ${l}에서 준비하지 않았어요.`, ['선물', l, '준비', '아니요']],
      isL: l => [`선물은 ${l}에서 준비했어요.`, ['선물', l, '준비']],
      notO: o => [`${jo(o, '은')} 선물이 아니에요.`, [o, '선물', '아니요']],
      isO: o => [`${jo(o, '이')} 선물이에요.`, [o, '선물']],
      notO2: (x, y) => [`${jo(x, '과')} ${jo(y, '은')} 선물이 아니에요.`, [x, y, '선물', '아니요']],
      isO2: (x, y) => [`선물은 ${jo(x, '이랑')} ${jo(y, '이에요')}.`, ['선물', x, y]],
      who: ['준비한 사람은', ['준비', '사람']],
      ifthen: (n, o) => [`${jo(n, '이')} 준비했다면, 선물은 ${jo(o, '이에요')}.`, [n, '준비', '선물', o]],
      oAttr: z => [`준비한 선물은 ${MX_SIZE_KO[z]}.`, ['선물', MX_SIZE[z]]],
      time: T => [`선물은 ${T}에 몰래 준비했어요.`, ['선물', T, '준비']]
    })
  },
  meet: {
    label: '비밀 약속', short: '언제 누구를 만났나', sub: '누구를 무슨 요일에 어디서 만났나', oName: '요일', oIc: 'calendar-check', meet: true,
    objects: MX_DAYS.map(w => ({ w })), easyObjects: MX_DAYS.map(w => ({ w })),
    intros: [
      { ko: '할머니가 이번 주에 비밀 약속을 했어요.', s: ['할머니', '비밀', '약속'], host: '할머니' },
      { ko: '할아버지가 이번 주에 비밀 약속을 했어요.', s: ['할아버지', '비밀', '약속'], host: '할아버지' },
      { ko: '선생님이 이번 주에 비밀 약속을 했어요.', s: ['선생님', '비밀', '약속'], host: '선생님' }
    ],
    words: ['비밀', '약속', '만나다'],
    rule: C => `${jo(C.host, '은')} 이번 주에 딱 한 사람을 몰래 만났어요. 누구를, 어디서, 무슨 요일에 만났는지 찾아요.`,
    liarRule: '몰래 만난 사람의 말은 모두 거짓이고, 다른 사람의 말은 모두 참이에요.', finder: '만난 사람', acc: ['정답', '정답 말하기', '말할 수'], winTitle: '비밀 약속을 찾았어요', wrongTitle: '그 약속이 아니에요',
    end: (P, L, O, C) => `${jo(C.host, '은')} ${O}에 ${L}에서 ${jo(P, '을')} 만났어요.`,
    v: C => {
      const H = C.host;
      return {
        notP: n => [`${jo(H, '은')} ${jo(n, '을')} 만나지 않았어요.`, [H, n, '만나다', '아니요']],
        isP: n => [`${jo(H, '은')} ${jo(n, '을')} 만났어요.`, [H, n, '만나다']],
        notL: l => [`${l}에서는 만나지 않았어요.`, [l, '만나다', '아니요']],
        isL: l => [`${l}에서 만났어요.`, [l, '만나다']],
        notO: d => [`${d}에는 약속이 없었어요.`, [d, '약속', '없다']],
        isO: d => [`${d}에 약속이 있었어요.`, [d, '약속', '있다']],
        notO2: (x, y) => [`${jo(x, '과')} ${y}에는 약속이 없었어요.`, [x, y, '약속', '없다']],
        isO2: (x, y) => [`${jo(x, '과')} ${y}에 약속이 있었어요.`, [x, y, '약속', '있다']],
        who: [`${jo(H, '이')} 만난 사람은`, [H, '만나다', '사람']],
        ifthen: (n, d) => [`${jo(n, '을')} 만났다면, 약속은 ${d}이었어요.`, [n, '만나다', '약속', d]],
        oAttr: null, time: null
      };
    }
  },
  pet: {
    label: '사라진 동물', short: '어느 동물을 돌보나', sub: '누가 어디서 어느 동물을 돌보고 있나', oName: '동물', oIc: 'paw-print',
    objects: [
      { w: '개', img: 'a-dog', tr: 'n' }, { w: '고양이', img: 'a-cat', tr: 'q' }, { w: '토끼', img: 'a-rabbit', tr: 'q' }, { w: '새', img: 'a-bird', tr: 's' },
      { w: '닭', img: 'a-rooster', tr: 'n' }, { w: '오리', img: 'a-duck', tr: 'n' }, { w: '다람쥐', img: 'a-squirrel', tr: 's' }, { w: '돼지', img: 'a-pig', tr: 'b' }
    ],
    intros: [
      { ko: '우리 동네 동물 한 마리가 없어졌어요.', s: ['우리', '동네', '동물', '없다'] },
      { ko: '할아버지가 기르는 동물이 없어졌어요.', s: ['할아버지', '기르다', '동물', '없다'] },
      { ko: '학교에서 기르는 동물이 없어졌어요.', s: ['학교', '기르다', '동물', '없다'] }
    ],
    words: ['동물', '돌보다', '데려오다'],
    oAttr: { key: 'tr', W: { b: '크다', s: '작다', n: '시끄럽다', q: '조용하다' } },
    rule: '길 잃은 동물을 한 사람이 혼자 데려가서 돌보고 있어요. 누가, 어디서, 어느 동물을 돌보는지 찾아요.',
    liarRule: '동물을 돌보는 사람의 말은 모두 거짓이고, 다른 사람의 말은 모두 참이에요.', finder: '돌보는 사람', acc: ['정답', '정답 말하기', '말할 수'], winTitle: '사라진 동물을 찾았어요', wrongTitle: '돌보는 사람이 아니에요',
    end: (P, L, O) => `${jo(P, '이')} ${L}에서 ${jo(O, '을')} 돌보고 있었어요.`,
    v: () => ({
      notP: n => [`${jo(n, '은')} 동물을 돌보지 않아요.`, [n, '동물', '돌보다', '아니요']],
      isP: n => [`${jo(n, '이')} 동물을 돌봐요.`, [n, '동물', '돌보다']],
      notL: l => [`${l}에는 동물이 없어요.`, [l, '동물', '없다']],
      isL: l => [`${l}에 동물이 있어요.`, [l, '동물', '있다']],
      notO: o => [`${jo(o, '은')} 그대로 있어요.`, [o, '있다']],
      isO: o => [`${jo(o, '이')} 없어졌어요.`, [o, '없다']],
      notO2: (x, y) => [`${jo(x, '과')} ${jo(y, '은')} 그대로 있어요.`, [x, y, '있다']],
      isO2: (x, y) => [`${jo(x, '과')} ${jo(y, '이')} 없어졌어요.`, [x, y, '없다']],
      who: ['돌보는 사람은', ['돌보다', '사람']],
      ifthen: (n, o) => [`${jo(n, '이')} 돌본다면, 그 동물은 ${jo(o, '이에요')}.`, [n, '돌보다', '동물', o]],
      oAttr: z => [`없어진 동물은 ${{ b: '커요', s: '작아요', n: '시끄러워요', q: '조용해요' }[z]}.`, ['동물', { b: '크다', s: '작다', n: '시끄럽다', q: '조용하다' }[z]]],
      time: T => [`동물은 ${T}에 몰래 데려왔어요.`, ['동물', T, '데려오다']]
    })
  },
  drill: {
    label: '비밀 연습', short: '무엇을 연습했나', sub: '누가 어디서 무엇을 연습했나', oName: '연습', oIc: 'music',
    objects: [
      { w: '피아노', img: 'h-piano', tr: 'h' }, { w: '기타', img: 'h-guitar', tr: 'e' }, { w: '바이올린', img: 'h-violin', tr: 'h' }, { w: '북', img: 'h-drum', tr: 'e' },
      { w: '축구', img: 'h-soccer', tr: 't' }, { w: '탁구', img: 'h-pingpong', tr: 'e' }, { w: '수영', img: 'h-swim', tr: 't' }, { w: '춤', img: 'h-dance', tr: 't' }
    ],
    intros: [
      { ko: '학교 축제를 앞두고 누군가 몰래 연습하고 있어요.', s: ['학교', '축제', '비밀', '연습'] },
      { ko: '할머니 생일을 앞두고 누군가 몰래 연습하고 있어요.', s: ['할머니', '생일', '비밀', '연습'] },
      { ko: '크리스마스를 앞두고 누군가 몰래 연습하고 있어요.', s: ['크리스마스', '비밀', '연습'] }
    ],
    words: ['비밀', '연습'],
    oAttr: { key: 'tr', W: { h: '어렵다', e: '쉽다', t: '힘들다' } },
    rule: '한 사람이 혼자 몰래 연습했어요. 누가, 어디서, 무엇을 연습했는지 찾아요.',
    liarRule: '연습한 사람의 말은 모두 거짓이고, 다른 사람의 말은 모두 참이에요.', finder: '연습한 사람', acc: ['정답', '정답 말하기', '말할 수'], winTitle: '연습한 사람을 찾았어요', wrongTitle: '연습한 사람이 아니에요',
    end: (P, L, O) => `${jo(P, '이')} ${L}에서 ${jo(O, '을')} 몰래 연습했어요.`,
    v: () => ({
      notP: n => [`${jo(n, '은')} 연습하지 않았어요.`, [n, '연습', '아니요']],
      isP: n => [`${jo(n, '이')} 연습했어요.`, [n, '연습']],
      notL: l => [`${l}에서는 연습하지 않았어요.`, [l, '연습', '아니요']],
      isL: l => [`${l}에서 연습했어요.`, [l, '연습']],
      notO: o => [`${jo(o, '은')} 연습하지 않았어요.`, [o, '연습', '아니요']],
      isO: o => [`${jo(o, '을')} 연습했어요.`, [o, '연습']],
      notO2: (x, y) => [`${jo(x, '과')} ${jo(y, '은')} 연습하지 않았어요.`, [x, y, '연습', '아니요']],
      isO2: (x, y) => [`${jo(x, '이랑')} ${jo(y, '을')} 연습했어요.`, [x, y, '연습']],
      who: ['연습한 사람은', ['연습', '사람']],
      ifthen: (n, o) => [`${jo(n, '이')} 연습했다면, ${jo(o, '을')} 했어요.`, [n, '연습', o]],
      oAttr: z => [`그 연습은 ${{ h: '어려워요', e: '쉬워요', t: '힘들어요' }[z]}.`, ['연습', { h: '어렵다', e: '쉽다', t: '힘들다' }[z]]],
      time: T => [`${T}에 몰래 연습했어요.`, [T, '비밀', '연습']]
    })
  },
  thanks: {
    label: '고마운 사람', short: '무슨 일을 도왔나', sub: '누가 어디서 무슨 일을 도왔나', oName: '도운 일', oIc: 'heart-handshake',
    objects: [
      { w: '청소', img: 'j-clean', ic: 'brush-cleaning' }, { w: '빨래', img: 'j-laundry', ic: 'washing-machine' }, { w: '요리', img: 'j-cook', ic: 'cooking-pot' }, { w: '설거지', img: 'j-dishes', ic: 'utensils' },
      { w: '바느질', img: 'j-sew', ic: 'scissors' }, { w: '운전', img: 'j-drive', ic: 'car' }, { w: '간호', img: 'j-nurse', ic: 'heart-pulse' }, { w: '포장', img: 'j-wrap', ic: 'package' }
    ],
    intros: [
      { ko: '할머니가 아플 때 누군가 몰래 도왔어요.', s: ['할머니', '아프다', '비밀', '돕다'] },
      { ko: '할아버지가 바쁠 때 누군가 몰래 도왔어요.', s: ['할아버지', '바쁘다', '비밀', '돕다'] },
      { ko: '우리 동네를 누군가 몰래 도왔어요.', s: ['우리', '동네', '비밀', '돕다'] }
    ],
    words: ['비밀', '돕다'],
    oAttr: null,
    rule: '한 사람이 혼자 몰래 도왔어요. 누가, 어디서, 무슨 일을 도왔는지 찾아서 고맙다고 말해요.',
    liarRule: '도와준 사람은 부끄러워서 모두 거짓으로 말하고, 다른 사람의 말은 모두 참이에요.', finder: '도와준 사람', acc: ['정답', '정답 말하기', '말할 수'], winTitle: '고마운 사람을 찾았어요', wrongTitle: '도와준 사람이 아니에요',
    end: (P, L, O) => `${jo(P, '이')} ${L}에서 ${jo(O, '을')} 도왔어요.`,
    v: () => ({
      notP: n => [`${jo(n, '은')} 돕지 않았어요.`, [n, '돕다', '아니요']],
      isP: n => [`${jo(n, '이')} 도왔어요.`, [n, '돕다']],
      notL: l => [`${l}에서는 돕지 않았어요.`, [l, '돕다', '아니요']],
      isL: l => [`${l}에서 도왔어요.`, [l, '돕다']],
      notO: o => [`${jo(o, '은')} 돕지 않았어요.`, [o, '돕다', '아니요']],
      isO: o => [`${jo(o, '을')} 도왔어요.`, [o, '돕다']],
      notO2: (x, y) => [`${jo(x, '과')} ${jo(y, '은')} 돕지 않았어요.`, [x, y, '돕다', '아니요']],
      isO2: (x, y) => [`${jo(x, '이랑')} ${jo(y, '을')} 도왔어요.`, [x, y, '돕다']],
      who: ['도와준 사람은', ['돕다', '사람']],
      ifthen: (n, o) => [`${jo(n, '이')} 도왔다면, ${jo(o, '을')} 했어요.`, [n, '돕다', o]],
      oAttr: null,
      time: T => [`${T}에 몰래 도왔어요.`, [T, '비밀', '돕다']]
    })
  }
};
const MX_KIND_IDS = Object.keys(MX_KINDS);

/* 단서 하나를 만드는 틀. 각 틀은 뜻(ko)·수어(s)·참거짓(pred)·헷갈리는 보기(alts)를 만듭니다.
   pred(w) 의 w 는 {p, l, o}(인물·장소·물건 번호), 사건 C 의 카드 이름은 C.P[i].w 처럼 꺼냅니다. */
const MX_T = {
  /* 바로 지우기 */
  notP(C, a) {
    const V = C.V, n = C.P[a.p].w, [ko, sg] = V.notP(n), [fk, fs] = V.isP(n);
    return { type: 'notP', direct: true, ko, s: sg, pred: w => w.p !== a.p,
      alts: [...mxSwap(C, 'P', a.p, 1).map(i => { const [k2, s2] = V.notP(C.P[i].w); return { ko: k2, s: s2 }; }), { ko: fk, s: fs }] };
  },
  notL(C, a) {
    const V = C.V, n = C.L[a.l].w, [ko, sg] = V.notL(n), [fk, fs] = V.isL(n);
    return { type: 'notL', direct: true, ko, s: sg, pred: w => w.l !== a.l,
      alts: [...mxSwap(C, 'L', a.l, 1).map(i => { const [k2, s2] = V.notL(C.L[i].w); return { ko: k2, s: s2 }; }), { ko: fk, s: fs }] };
  },
  notO(C, a) {
    const V = C.V, n = C.O[a.o].w, [ko, sg] = V.notO(n), [fk, fs] = V.isO(n);
    return { type: 'notO', direct: true, ko, s: sg, pred: w => w.o !== a.o,
      alts: [...mxSwap(C, 'O', a.o, 1).map(i => { const [k2, s2] = V.notO(C.O[i].w); return { ko: k2, s: s2 }; }), { ko: fk, s: fs }] };
  },
  /* 세 번째 카드 두 장을 한꺼번에 지웁니다. */
  notO2(C, a) {
    const V = C.V, [x, y] = a.os.map(i => C.O[i].w), sw = C.O[mxSwap(C, 'O', a.os, 1)[0]].w;
    const [ko, sg] = V.notO2(x, y), [k2, s2] = V.notO2(x, sw), [k3, s3] = V.isO2(x, y);
    return { type: 'notO2', ko, s: sg, pred: w => !a.os.includes(w.o), alts: [{ ko: k2, s: s2 }, { ko: k3, s: s3 }] };
  },
  /* 찾는 사람의 모습: 이번 사건에서 정한 차림(카드에 적힌 글)을 보고 지웁니다. */
  attrP(C, a) {
    const [who, whoS] = C.V.who;
    const say = (k, has) => {
      const w = MX_ATTR[k];
      if (k === 'bag') return has ? `${who} 가방을 멨어요.` : `${who} 가방이 없었어요.`;
      return has ? `${who} ${jo(w, '을')} 썼어요.` : `${who} ${jo(w, '을')} 안 썼어요.`;
    };
    const sg = (k, has) => whoS.concat(MX_ATTR[k], has ? '있다' : '없다');
    const others = Object.keys(MX_ATTR).filter(k => k !== a.k);
    return { type: 'attrP', ko: say(a.k, a.has), s: sg(a.k, a.has), pred: w => !!C.P[w.p][a.k] === !!a.has,
      alts: [{ ko: say(others[0], a.has), s: sg(others[0], a.has) }, { ko: say(a.k, !a.has), s: sg(a.k, !a.has) }] };
  },
  /* 세 번째 카드의 특징(선물의 크기, 간식의 맛) */
  attrO(C, a) {
    const A = C.K.oAttr, others = rShuffle(C.r || Math.random, Object.keys(A.W).filter(k => k !== a.z)).slice(0, 2);
    const [ko, sg] = C.V.oAttr(a.z);
    return { type: 'attrO', ko, s: sg, pred: w => C.O[w.o][A.key] === a.z,
      alts: others.map(z => { const [k2, s2] = C.V.oAttr(z); return { ko: k2, s: s2 }; }) };
  },
  /* 그 시간에 아무도 가지 않은 곳 */
  empty(C, a) {
    const ns = a.ls.map(i => C.L[i].w), T = C.T;
    const nm = xs => xs.length > 1 ? `${jo(xs[0], '과')} ${xs[1]}` : xs[0];
    const sw = mxSwap(C, 'L', a.ls, 1)[0];
    const ns2 = ns.slice(); ns2[ns2.length - 1] = C.L[sw].w;
    const no = xs => ({ ko: `${T}에 ${nm(xs)}에는 아무도 가지 않았어요.`, s: [T, ...xs, '사람', '가다', '아니요'] });
    return Object.assign(no(ns), { type: 'empty', pred: w => !a.ls.includes(w.l),
      alts: [no(ns2), { ko: `${T}에 ${nm(ns)}에 사람이 갔어요.`, s: [T, ...ns, '사람', '가다'] }] });
  },
  /* 그 시간에 잠겨 있던 곳(아무도 못 들어감) */
  shut(C, a) {
    const n = C.L[a.l].w, T = C.T, sw = C.L[mxSwap(C, 'L', a.l, 1)[0]].w;
    const txt = (L, op) => ({ ko: `${T}에 ${jo(L, '은')} ${op ? '열려' : '잠겨'} 있었어요.`, s: [T, L, op ? '열다' : '닫다'] });
    return Object.assign(txt(n), { type: 'shut', pred: w => w.l !== a.l, alts: [txt(sw), txt(n, 1)] });
  },
  /* 함께 있던 두 사람(범인은 혼자 움직였어요) */
  alibi(C, a) {
    const n1 = C.P[a.p1].w, n2 = C.P[a.p2].w, T = C.T, sw = C.P[mxSwap(C, 'P', [a.p1, a.p2], 1)[0]].w;
    const T2 = MX.times.find(t => t !== T);
    return { type: 'alibi', ko: `${T}에 ${jo(n1, '과')} ${jo(n2, '은')} 내내 함께 있었어요.`, s: [T, n1, n2, '함께', '있다'], pred: w => w.p !== a.p1 && w.p !== a.p2,
      alts: [{ ko: `${T}에 ${jo(n1, '과')} ${jo(sw, '은')} 내내 함께 있었어요.`, s: [T, n1, sw, '함께', '있다'] }, { ko: `${T2}에 ${jo(n1, '과')} ${jo(n2, '은')} 내내 함께 있었어요.`, s: [T2, n1, n2, '함께', '있다'] }] };
  },
  /* 만약 ~라면 */
  ifthen(C, a) {
    const V = C.V, n = C.P[a.p].w, o = C.O[a.o].w, so = C.O[mxSwap(C, 'O', a.o, 1)[0]].w, sp = C.P[mxSwap(C, 'P', a.p, 1)[0]].w;
    const [ko, sg] = V.ifthen(n, o), [k2, s2] = V.ifthen(n, so), [k3, s3] = V.ifthen(sp, o);
    return { type: 'ifthen', tip: `${jo(n, '이')} 맞다면 ${jo(o, '도')} 맞아요. ${jo(o, '을')} 지우면 ${jo(n, '도')} 지워요.`, ko, s: sg, pred: w => w.p !== a.p || w.o === a.o, alts: [{ ko: k2, s: s2 }, { ko: k3, s: s3 }] };
  },
  /* 어려움: 그 시간에 그곳에 혼자 간 사람. 그 사람이 답이면 장소도 그곳, 그 사람이 아니면 그곳도 아닙니다. */
  alone(C, a) {
    const l = C.L[a.l].w, p = C.P[a.p].w, T = C.T, sp = C.P[mxSwap(C, 'P', a.p, 1)[0]].w, sl = C.L[mxSwap(C, 'L', a.l, 1)[0]].w;
    const txt = (L, P) => ({ ko: `${T}에 ${L}에는 ${P} 혼자 갔어요.`, s: [T, L, P, '혼자', '가다'] });
    return Object.assign(txt(l, p), { type: 'alone', tip: `${jo(p, '과')} ${jo(l, '은')} 둘 다 맞거나 둘 다 아니에요.`, pred: w => (w.l === a.l) === (w.p === a.p), alts: [txt(l, sp), txt(sl, p)] });
  },
  /* 어려움: 인물의 증언. 범인의 말은 모두 거짓이에요. */
  sayAlibi(C, a) {
    const n2 = C.P[a.p2].w, T = C.T, sw = C.P[mxSwap(C, 'P', [a.by, a.p2], 1)[0]].w, T2 = MX.times.find(t => t !== T);
    return { type: 'sayAlibi', by: a.by, ko: `"${T}에 저는 ${jo(n2, '과')} 내내 함께 있었어요."`, s: [T, '나', n2, '함께', '있다'], pred: w => w.p !== a.by && w.p !== a.p2,
      alts: [{ ko: `"${T}에 저는 ${jo(sw, '과')} 내내 함께 있었어요."`, s: [T, '나', sw, '함께', '있다'] }, { ko: `"${T2}에 저는 ${jo(n2, '과')} 내내 함께 있었어요."`, s: [T2, '나', n2, '함께', '있다'] }] };
  },
  sayNotP(C, a) {
    const b = MX_T.notP(C, a);
    return Object.assign(b, { type: 'sayNotP', by: a.by, direct: false, ko: `"${b.ko}"`, alts: b.alts.map(x => ({ ko: `"${x.ko}"`, s: x.s })) });
  },
  sayEmpty(C, a) {
    const n = C.L[a.l].w, T = C.T, sw = C.L[mxSwap(C, 'L', a.l, 1)[0]].w;
    const txt = L => `"${T}에 저는 ${L}에 있었는데, 아무도 오지 않았어요."`;
    return { type: 'sayEmpty', by: a.by, ko: txt(n), s: [T, '나', n, '있다', '사람', '없다'], pred: w => w.l !== a.l,
      alts: [{ ko: txt(sw), s: [T, '나', sw, '있다', '사람', '없다'] }, { ko: `"${T}에 저는 ${n}에 있었는데, 사람이 많았어요."`, s: [T, '나', n, '있다', '사람', '많다'] }] };
  },
  sayAttr(C, a) {
    const b = MX_T.attrP(C, a);
    return Object.assign(b, { type: 'sayAttr', by: a.by, ko: `"${b.ko}"`, alts: b.alts.map(x => ({ ko: `"${x.ko}"`, s: x.s })) });
  },
  /* 비밀 약속: 요일 차례(카드는 요일 차례대로 놓여 있어요) */
  before(C, a) {
    const d = C.O[a.j].w, js = []; for (let i = 0; i < C.n; i++) if (i !== a.j) js.push(i);
    const d2 = C.O[rPick(C.r || Math.random, js)].w;
    const txt = (D, af) => [`약속한 날은 ${D}보다 ${af ? '뒤예요' : '앞이에요'}.`, ['약속', D, af ? '뒤' : '앞']];
    const [ko, sg] = txt(d, a.after), [k2, s2] = txt(d2, a.after), [k3, s3] = txt(d, !a.after);
    return { type: 'before', ko, s: sg, pred: w => a.after ? w.o > a.j : w.o < a.j, alts: [{ ko: k2, s: s2 }, { ko: k3, s: s3 }] };
  },
  /* 비밀 약속: 사람 둘, 장소 둘을 한꺼번에 지웁니다. */
  notP2(C, a) {
    const H = C.host, [x, y] = a.ps.map(i => C.P[i].w), sw = C.P[mxSwap(C, 'P', a.ps, 1)[0]].w;
    const txt = (X, Y, no) => ({ ko: `${jo(H, '은')} ${jo(X, '과')} ${jo(Y, '을')} ${no ? '만나지 않았어요' : '만났어요'}.`, s: no ? [H, X, Y, '만나다', '아니요'] : [H, X, Y, '만나다'] });
    return Object.assign(txt(x, y, 1), { type: 'notP2', pred: w => !a.ps.includes(w.p), alts: [txt(x, sw, 1), txt(x, y, 0)] });
  },
  notL2(C, a) {
    const [x, y] = a.ls.map(i => C.L[i].w), sw = C.L[mxSwap(C, 'L', a.ls, 1)[0]].w;
    const txt = (X, Y, no) => ({ ko: `${jo(X, '과')} ${Y}에서${no ? '는 만나지 않았어요' : ' 만났어요'}.`, s: no ? [X, Y, '만나다', '아니요'] : [X, Y, '만나다'] });
    return Object.assign(txt(x, y, 1), { type: 'notL2', pred: w => !a.ls.includes(w.l), alts: [txt(x, sw, 1), txt(x, y, 0)] });
  },
  /* 그 요일에 쉬는 곳 */
  closed(C, a) {
    const l = C.L[a.l].w, d = C.O[a.d].w, sl = C.L[mxSwap(C, 'L', a.l, 1)[0]].w, sd = C.O[mxSwap(C, 'O', a.d, 1)[0]].w;
    const txt = (L, D) => ({ ko: `${jo(L, '은')} ${D}에 쉬어요.`, s: [L, D, '쉬다'] });
    return Object.assign(txt(l, d), { type: 'closed', tip: `${jo(l, '과')} ${jo(d, '이')} 함께 답일 수는 없어요.`, pred: w => !(w.l === a.l && w.o === a.d), alts: [txt(l, sd), txt(sl, d)] });
  },
  /* 그 요일에 바빴던 사람 */
  busy(C, a) {
    const n = C.P[a.p].w, d = C.O[a.d].w, sp = C.P[mxSwap(C, 'P', a.p, 1)[0]].w, sd = C.O[mxSwap(C, 'O', a.d, 1)[0]].w;
    const txt = (N, D) => ({ ko: `${jo(N, '은')} ${D}에 바빴어요.`, s: [N, D, '바쁘다'] });
    return Object.assign(txt(n, d), { type: 'busy', tip: `${jo(n, '과')} ${jo(d, '이')} 함께 답일 수는 없어요.`, pred: w => !(w.p === a.p && w.o === a.d), alts: [txt(n, sd), txt(sp, d)] });
  },
  /* 그 요일이었다면 그곳에서 */
  ifthenDL(C, a) {
    const d = C.O[a.d].w, l = C.L[a.l].w, sl = C.L[mxSwap(C, 'L', a.l, 1)[0]].w, sd = C.O[mxSwap(C, 'O', a.d, 1)[0]].w;
    const txt = (D, L) => ({ ko: `약속이 ${D}이었다면, ${L}에서 만났어요.`, s: ['약속', D, L, '만나다'] });
    return Object.assign(txt(d, l), { type: 'ifthenDL', tip: `${jo(d, '이')} 맞다면 ${jo(l, '도')} 맞아요. ${jo(l, '을')} 지우면 ${jo(d, '도')} 지워요.`, pred: w => w.o !== a.d || w.l === a.l, alts: [txt(d, sl), txt(sd, l)] });
  },
  /* 비밀 약속의 증언 */
  sayBusy(C, a) {
    const d = C.O[a.d].w, sd = C.O[mxSwap(C, 'O', a.d, 1)[0]].w;
    return { type: 'sayBusy', by: a.by, tip: `${jo(C.P[a.by].w, '과')} ${jo(d, '이')} 함께 답일 수는 없어요.`, ko: `"저는 ${d}에 바빴어요."`, s: ['나', d, '바쁘다'], pred: w => !(w.p === a.by && w.o === a.d),
      alts: [{ ko: `"저는 ${sd}에 바빴어요."`, s: ['나', sd, '바쁘다'] }, { ko: `"저는 ${d}에 쉬었어요."`, s: ['나', d, '쉬다'] }] };
  },
  sayClosed(C, a) {
    const b = MX_T.closed(C, a), l = C.L[a.l].w, d = C.O[a.d].w;
    const txt = (L, D) => ({ ko: `"${D}에 ${L}에 가 보니 쉬는 날이었어요."`, s: ['나', D, L, '가다', '쉬다'] });
    return Object.assign(txt(l, d), { type: 'sayClosed', by: a.by, tip: b.tip, pred: b.pred, alts: b.alts.map(x => txt(x.s[0], x.s[1])) });
  },
  sayNotL(C, a) {
    const H = C.host, l = C.L[a.l].w, sl = C.L[mxSwap(C, 'L', a.l, 1)[0]].w;
    const txt = L => ({ ko: `"${jo(H, '은')} ${L}에서는 아무도 만나지 않았어요."`, s: [H, L, '만나다', '아니요'] });
    return Object.assign(txt(l), { type: 'sayNotL', by: a.by, pred: w => w.l !== a.l, alts: [txt(sl), { ko: `"${jo(H, '은')} ${l}에서 누군가를 만났어요."`, s: [H, l, '누구', '만나다'] }] });
  }
};
/* 같은 갈래의 다른 카드 번호를 골라 줍니다(헷갈리는 보기용). 사건에 나온 카드 가운데서만 고릅니다. */
function mxSwap(C, cat, not, k) {
  const nots = [].concat(not), n = C[cat].length;
  const r = C.r || Math.random;
  const pool = []; for (let i = 0; i < n; i++) if (!nots.includes(i)) pool.push(i);
  return rShuffle(r, pool).slice(0, k);
}

/* 이 세계(w)에서 단서 c 가 맞는지: 범인이 한 증언은 거짓이어야 합니다. */
function mxHolds(c, w) { const t = c.pred(w); return c.by === undefined ? t : (c.by === w.p ? !t : t); }
function mxWorlds(n) { const out = []; for (let p = 0; p < n; p++) for (let l = 0; l < n; l++) for (let o = 0; o < n; o++) out.push({ p, l, o }); return out; }
function mxSolve(clues, n) { return mxWorlds(n).filter(w => clues.every(c => mxHolds(c, w))); }

/* 사건 하나 만들기. seed 가 같으면 늘 같은 사건이 나옵니다(오늘의 사건).
   opt 는 이어지는 추리에서만 씁니다. L: 단계 값 바꾸기, intro: 첫 문장, not: 답이 되면 안 되는 사람, wear: 사람마다 정해 둔 차림.
   opt 를 안 주면 난수를 쓰는 차례가 그대로라서 예전과 같은 사건이 나옵니다. */
function mxMake(level, seed, kind, opt) {
  opt = opt || {};
  const L = Object.assign({}, MX.LEVELS[level] || MX.LEVELS.normal, opt.L);
  const K = MX_KINDS[kind] || MX_KINDS.theft;
  for (let tries = 0; tries < 240; tries++) {
    const r = playRng((seed + tries * 7919) >>> 0);
    const src = level === 'easy' ? MX.easy : MX;
    const own = rPick(r, K.intros), intro = opt.intro || own;
    const C = {
      level, n: L.n, r, seed, kind: kind in MX_KINDS ? kind : 'theft', K, host: intro.host,
      P: rShuffle(r, src.people.filter(x => x.w !== intro.host)).slice(0, L.n),
      L: rShuffle(r, src.places).slice(0, L.n),
      O: rShuffle(r, level === 'easy' && K.easyObjects ? K.easyObjects : K.objects).slice(0, L.n),
      T: rPick(r, MX.times), intro
    };
    /* 요일은 차례대로 놓습니다. */
    if (K.meet) C.O.sort((x, y) => MX_DAYS.indexOf(x.w) - MX_DAYS.indexOf(y.w));
    if (level !== 'easy') { if (opt.wear) C.P = C.P.map(x => Object.assign({}, x, opt.wear[x.w])); else mxWear(C); }
    C.V = K.v(C);
    C.A = { p: Math.floor(r() * L.n), l: Math.floor(r() * L.n), o: Math.floor(r() * L.n) };
    if (opt.not && opt.not.includes(C.P[C.A.p].w)) continue;
    const set = mxPick(C, L, r);
    if (!set) continue;
    C.clues = set;
    C.timeClue = mxTimeClue(C);
    return C;
  }
  return null;
}
/* ---------- 이어지는 추리 ----------
   축제에서 생긴 다섯 사건이 한 이야기로 이어집니다. 마지막 사건을 먼저 만들고, 그 단서 네 개를 1~4장을 풀 때마다 하나씩 들려줍니다.
   1~4장의 답은 부탁을 받은 사람이라서, 마지막 사건의 용의자와 겹치지 않고 서로도 겹치지 않습니다. */
const MX_STORY = {
  title: '축제에 생긴 일',
  parts: [
    { kind: 'theft', level: 'easy', lead: '동네 축제가 시작되는 날이에요. 그런데 아침부터 소동이 났어요.',
      intro: { ko: '동네 축제에서 선물이 없어졌어요.', s: ['동네', '축제', '선물', '없다'] },
      say: { ko: '미안해요. 저는 부탁을 받았어요.', s: ['미안합니다', '나', '부탁', '받다'] } },
    { kind: 'snack', level: 'easy', lead: '선물을 찾자마자 이번에는 음식이 없어졌어요.',
      intro: { ko: '축제에서 먹을 것이 없어졌어요.', s: ['축제', '먹다', '없다'] },
      say: { ko: '맛있는지 먹어 보라는 부탁을 받았어요.', s: ['맛있다', '먹다', '부탁', '받다'] } },
    { kind: 'meet', level: 'normal', lead: '이상한 부탁이 두 번이나 있었어요. 축제 회장도 무언가 숨기는 것 같아요.',
      intro: { ko: '회장이 이번 주에 비밀 약속을 했어요.', s: ['회장', '비밀', '약속'], host: '회장' },
      say: { ko: '회장을 만나 달라는 부탁을 받았어요.', s: ['회장', '만나다', '부탁', '받다'] } },
    { kind: 'gift', level: 'normal', lead: '누군가 회장이 자리를 비우기를 바랐어요. 그사이 선물이 하나 준비됐어요.',
      intro: { ko: '누군가 몰래 회장 선물을 준비했어요.', s: ['회장', '선물', '비밀', '준비'] },
      say: { ko: '선물을 준비해 달라는 부탁을 받았어요.', s: ['선물', '준비', '부탁', '받다'] } },
    { kind: 'theft', level: 'normal', lead: '축제 마지막 날이에요. 네 사람에게 부탁한 사람이 드디어 직접 움직였어요. 지금까지 들은 단서로 진짜 범인을 찾아요.',
      intro: { ko: '축제 마지막 날에 선물이 또 없어졌어요.', s: ['축제', '마지막', '선물', '다시', '없다'] } }
  ],
  end: [
    { ko: '오늘은 회장 생일이에요. 축하하려고 준비했어요.', s: ['오늘', '회장', '생일', '축하', '준비'] },
    { ko: '놀라게 해서 미안해요. 함께 먹어요.', s: ['놀라다', '미안합니다', '함께', '먹다'] }
  ]
};
function mxStoryLast(seed) {
  const p = MX_STORY.parts[4];
  for (let k = 0; k < 6; k++) { const C = mxMake(p.level, (seed + k * 7717) >>> 0, p.kind, { L: { open: 4, min: 6 }, intro: p.intro }); if (C) return C; }
  return null;
}
/* 사람마다 차림은 이야기가 끝날 때까지 같습니다. */
function mxStoryWear(F, seed) {
  const r = playRng((seed ^ 0x51ed) >>> 0), W = {};
  MX.people.forEach(x => { const f = F.P.find(y => y.w === x.w); W[x.w] = {}; Object.keys(MX_ATTR).forEach(k => { const v = r() < 0.5 ? 1 : 0; W[x.w][k] = f ? f[k] : v; }); });
  return W;
}
/* ch: 0~3, tries: 그 장을 다시 푼 횟수, by: 앞 장의 답이었던 사람 */
function mxStoryCase(F, seed, ch, tries, by) {
  const p = MX_STORY.parts[ch], opt = { intro: p.intro, not: F.P.map(x => x.w).concat(by), wear: mxStoryWear(F, seed) };
  for (let k = 0; k < 6; k++) { const C = mxMake(p.level, (seed + (ch + 1) * 104729 + tries * 15485 + k * 611953) >>> 0, p.kind, opt); if (C) return C; }
  return null;
}
/* 이번 사건의 차림: 모자·안경·가방을 그림과 상관없이 무작위로. 한 가지마다 두 명 이상이 가지고, 두 명 이상은 가지지 않습니다. */
function mxWear(C) {
  const n = C.n, on = {};
  Object.keys(MX_ATTR).forEach(k => { const idx = []; for (let i = 0; i < n; i++) idx.push(i); on[k] = rShuffle(C.r, idx).slice(0, 2 + Math.floor(C.r() * (n - 3))); });
  C.P = C.P.map((x, i) => Object.assign({}, x, ...Object.keys(MX_ATTR).map(k => ({ [k]: on[k].includes(i) ? 1 : 0 }))));
}
/* 단서를 읽은 뒤 무엇을 지울 수 있는지 한 줄로 알려 줍니다. */
function mxHelp(C, c) {
  if (c.type === 'time') return '이 시간에 누가 어디에 있었는지 살펴봐요.';
  const f = C.K.finder;
  if (c.by !== undefined) {
    const S = mxSay(C, c), who = C.P[c.by].w;
    if (!S.lie) return `${jo(who, '이')} ${f}이라면 ${S.why} 맞지 않아요. ${jo(S.gone.join(', '), '을')} 모두 지워요.`;
    const both = S.both.length ? `${jo(S.both.join(', '), '은')} 어느 쪽이든 지워요. ` : '';
    const pair = c.type === 'sayClosed' ? ` ${c.tip}` : '';
    return `${both}이 말이 참이면 ${jo(S.gone.join(', '), '을')} 지워요.${pair} 거짓이면 ${jo(who, '이')} ${f}이${S.fix.length ? `고 ${jo(S.fix.join(', '), '이')} 맞아요.` : '에요.'}`;
  }
  const gone = mxGone(C, mxWorlds(C.n).filter(w => c.pred(w))), del = gone.length ? `${jo(gone.join(', '), '을')} 지워요.` : '';
  const why = {
    empty: `${jo(f, '도')} 거기에 가지 않았어요. `, shut: '아무도 들어갈 수 없었어요. ', alibi: `${jo(f, '은')} 혼자였어요. `
  }[c.type] || '';
  return del ? why + del : (c.tip || '');
}
/* 남은 세계(ws)에 한 번도 나오지 않는 카드 이름 */
function mxGone(C, ws) {
  const out = [];
  [['p', C.P], ['l', C.L], ['o', C.O]].forEach(([k, xs]) => xs.forEach((x, i) => { if (!ws.some(w => w[k] === i)) out.push(x.w); }));
  return out;
}
/* 증언 하나를 참일 때와 거짓일 때로 나눠 봅니다. 찾는 사람의 말은 모두 거짓이고 다른 사람의 말은 모두 참입니다.
   lie: 말한 사람이 찾는 사람일 수 있는지, gone: 참이면 지워지는 카드, both: 어느 쪽이든 지워지는 카드, fix: 거짓이면 정해지는 다른 카드 */
function mxSay(C, c) {
  const W = mxWorlds(C.n), T = W.filter(w => w.p !== c.by && c.pred(w)), F = W.filter(w => w.p === c.by && !c.pred(w)), gone = mxGone(C, T);
  if (!F.length) {
    const other = gone.filter(x => x !== C.P[c.by].w);
    return { lie: false, gone, both: gone, fix: [], why: c.type === 'sayNotP' ? `${jo(other[0], '도')} ${C.K.finder}이 되어` : '이 말이 참이 되어' };
  }
  const never = mxGone(C, F), both = gone.filter(x => never.includes(x));
  const fix = []; [['l', C.L], ['o', C.O]].forEach(([k, xs]) => { if (new Set(F.map(w => w[k])).size === 1) fix.push(xs[F[0][k]].w); });
  return { lie: true, gone: gone.filter(x => !both.includes(x)), both, fix, why: '' };
}
/* 추리 제안이 이미 받은 단서와 맞지 않을 때, 그 단서와 까닭. known 은 받은 차례대로 */
function mxClash(C, known, g) {
  const name = { p: C.P[g.p].w, l: C.L[g.l].w, o: C.O[g.o].w }, f = C.K.finder;
  return known.map((c, i) => {
    if (mxHolds(c, g)) return null;
    let why;
    if (c.by !== undefined && c.by === g.p) {
      const S = mxSay(C, c);
      why = S.lie ? `${jo(name.p, '이')} ${f}이라면 이 말은 거짓이라서 ${jo(S.fix.join(', '), '이')} 맞아야 해요.` : `${jo(name.p, '이')} ${f}이라면 ${S.why} 맞지 않아요.`;
    } else {
      const gone = mxGone(C, mxWorlds(C.n).filter(w => c.pred(w))), bad = ['p', 'l', 'o'].map(k => name[k]).filter(x => gone.includes(x));
      why = (c.by === undefined ? '' : `${jo(C.P[c.by].w, '이')} ${f}이 아니라면 이 말은 참이에요. `) + (bad.length ? `그래서 ${jo(bad.join(', '), '은')} 맞지 않아요.` : c.tip);
      if (c.by === undefined && bad.length) why = `${jo(bad.join(', '), '은')} 맞지 않아요.`;
    }
    return { no: i + 1, c, why };
  }).filter(Boolean);
}
function mxTimeClue(C) {
  if (!C.V.time) return null;
  const others = MX.times.filter(t => t !== C.T);
  const [ko, sg] = C.V.time(C.T);
  return { type: 'time', ko, s: sg, alts: others.map(t => { const [k2, s2] = C.V.time(t); return { ko: k2, s: s2 }; }) };
}
/* 이 사건에서 쓸 수 있는 단서를 모두 만든 뒤, 답이 하나가 될 때까지 고르고, 필요 없는 단서를 뺍니다. */
function mxPool(C, L, r) {
  if (C.K.meet) return mxPoolMeet(C, L, r);
  const A = C.A, n = C.n, pool = [];
  const add = (t, a, wt) => { const c = MX_T[t](C, a); if (mxHolds(c, A)) { c.wt = wt; pool.push(c); } };
  const others = k => { const o = []; for (let i = 0; i < n; i++) if (i !== A[k]) o.push(i); return o; };
  others('p').forEach(p => add('notP', { p }, 1));
  others('l').forEach(l => add('notL', { l }, 1));
  others('o').forEach(o => add('notO', { o }, 1));
  const oo = others('o');
  for (let i = 0; i < oo.length; i++) for (let j = i + 1; j < oo.length; j++) add('notO2', { os: [oo[i], oo[j]] }, 2);
  if (C.level !== 'easy') {
    Object.keys(MX_ATTR).forEach(k => add('attrP', { k, has: C.P[A.p][k] ? 1 : 0 }, 4));
    if (C.K.oAttr && C.O[A.o][C.K.oAttr.key]) add('attrO', { z: C.O[A.o][C.K.oAttr.key] }, 4);
  }
  /* 범인이 아닌 사람마다 그 시간에 한 일을 하나씩 정합니다: 둘이 함께 있었거나, 어느 곳을 혼자 지켰거나.
     장소마다 그 시간의 모습도 하나씩 정합니다(빈 곳, 잠긴 곳, 누가 혼자 간 곳, 누가 지킨 곳). 서로 어긋나는 단서가 나오지 않게 합니다. */
  const inno = rShuffle(r, others('p')), pairs = [], watchers = [];
  for (let i = 0; i < inno.length;) {
    if (i + 1 < inno.length && r() < 0.5) { pairs.push([inno[i], inno[i + 1]]); i += 2; } else { watchers.push(inno[i]); i++; }
  }
  const st = {}, watchOf = {}, hard = !!L.liar;
  /* 혼자 어느 곳에 간 사람: 함께 있던 두 사람은 빼고, 한 사람이 한 곳만 */
  let wi = 0;
  st[A.l] = hard && r() < 0.5 ? 'aloneA' : 'none';
  rShuffle(r, others('l')).forEach(l => {
    const k = hard && wi < watchers.length ? r() : 1;
    if (k < 0.35) { st[l] = 'watched'; watchOf[watchers[wi]] = l; wi++; }
    else if (k < 0.7) { st[l] = 'alone'; add('alone', { l, p: watchers[wi] }, 5); wi++; }
    else st[l] = rPick(r, ['empty', 'shut']);
  });
  const empties = Object.keys(st).filter(l => st[l] === 'empty').map(Number);
  empties.forEach(l => add('empty', { ls: [l] }, 3));
  for (let i = 0; i < empties.length; i++) for (let j = i + 1; j < empties.length; j++) add('empty', { ls: [empties[i], empties[j]] }, 4);
  Object.keys(st).filter(l => st[l] === 'shut').forEach(l => add('shut', { l: +l }, 3));
  if (st[A.l] === 'aloneA') add('alone', { l: A.l, p: A.p }, 5);
  pairs.forEach(([a1, a2]) => add('alibi', { p1: a1, p2: a2 }, 4));
  /* '만약' 단서는 바로 지울 카드가 없어서 어려움에만 냅니다. */
  if (hard) {
    others('p').forEach(p => { const o = rPick(r, others('o')); add('ifthen', { p, o }, 5); });
    add('ifthen', { p: A.p, o: A.o }, 3);
  }
  if (L.liar) {
    /* 증언: 범인이 아닌 사람은 자기가 한 일과 아는 것을 참으로 말하고, 범인은 들통날 만한 거짓말을 합니다. */
    const say = (by, t, a, wt) => { const c = MX_T[t](C, Object.assign({ by }, a)); if (mxHolds(c, A)) { c.wt = wt; return c; } return null; };
    const ps = []; for (let i = 0; i < n; i++) ps.push(i);
    ps.forEach(by => {
      const cand = [];
      if (by === A.p) {
        ps.filter(x => x !== by).forEach(p2 => cand.push(say(by, 'sayAlibi', { p2 }, 8)));
        cand.push(say(by, 'sayEmpty', { l: A.l }, 8));
        Object.keys(MX_ATTR).forEach(k => cand.push(say(by, 'sayAttr', { k, has: C.P[A.p][k] ? 0 : 1 }, 6)));
      } else {
        const pr = pairs.find(x => x.includes(by));
        if (pr) cand.push(say(by, 'sayAlibi', { p2: pr[0] === by ? pr[1] : pr[0] }, 6));
        if (watchOf[by] !== undefined) cand.push(say(by, 'sayEmpty', { l: watchOf[by] }, 6));
        ps.filter(x => x !== by && x !== A.p).forEach(p => cand.push(say(by, 'sayNotP', { p }, 3)));
        Object.keys(MX_ATTR).forEach(k => cand.push(say(by, 'sayAttr', { k, has: C.P[A.p][k] ? 1 : 0 }, 3)));
      }
      rShuffle(r, cand.filter(Boolean)).slice(0, 3).forEach(c => pool.push(c));
    });
  }
  return pool;
}
/* 비밀 약속의 단서 모음: 사람마다 바빴던 요일, 장소마다 쉬는 요일을 정해 두고, 그 사실로만 단서와 증언을 만듭니다. */
function mxPoolMeet(C, L, r) {
  const A = C.A, n = C.n, pool = [], easy = C.level === 'easy';
  const add = (t, a, wt) => { const c = MX_T[t](C, a); if (mxHolds(c, A)) { c.wt = wt; pool.push(c); return c; } return null; };
  const others = k => { const o = []; for (let i = 0; i < n; i++) if (i !== A[k]) o.push(i); return o; };
  others('p').forEach(p => add('notP', { p }, 1));
  others('l').forEach(l => add('notL', { l }, 1));
  others('o').forEach(o => add('notO', { o }, 1));
  const oo = others('o');
  for (let i = 0; i < oo.length; i++) for (let j = i + 1; j < oo.length; j++) add('notO2', { os: [oo[i], oo[j]] }, 2);
  for (let j = 0; j < n; j++) if (j !== A.o) add('before', { j, after: A.o > j }, 4);
  const pp = others('p'), ll = others('l');
  for (let i = 0; i < pp.length; i++) for (let j = i + 1; j < pp.length; j++) add('notP2', { ps: [pp[i], pp[j]] }, 2);
  for (let i = 0; i < ll.length; i++) for (let j = i + 1; j < ll.length; j++) add('notL2', { ls: [ll[i], ll[j]] }, 2);
  /* 쉬는 곳과 바빴던 사람(답이 되는 짝은 빼고) */
  const closed = [], busy = [];
  for (let l = 0; l < n; l++) for (let d = 0; d < n; d++) if (!(l === A.l && d === A.o) && r() < 0.28) closed.push({ l, d });
  for (let p = 0; p < n; p++) for (let d = 0; d < n; d++) if (!(p === A.p && d === A.o) && r() < 0.28) busy.push({ p, d });
  /* 두 카드를 이어서 생각해야 하는 단서는 어려움에만 냅니다. */
  if (L.liar) { closed.forEach(x => add('closed', x, 4)); busy.forEach(x => add('busy', x, 4)); }
  if (!easy) {
    Object.keys(MX_ATTR).forEach(k => add('attrP', { k, has: C.P[A.p][k] ? 1 : 0 }, 4));
  }
  if (L.liar) {
    others('p').forEach(p => add('ifthen', { p, o: rPick(r, others('o')) }, 5));
    add('ifthen', { p: A.p, o: A.o }, 3);
    others('o').forEach(d => add('ifthenDL', { d, l: rPick(r, others('l')) }, 5));
    add('ifthenDL', { d: A.o, l: A.l }, 3);
  }
  if (L.liar) {
    const say = (by, t, a, wt) => { const c = MX_T[t](C, Object.assign({ by }, a)); if (mxHolds(c, A)) { c.wt = wt; return c; } return null; };
    for (let by = 0; by < n; by++) {
      const cand = [];
      if (by === A.p) {
        cand.push(say(by, 'sayBusy', { d: A.o }, 8));
        cand.push(say(by, 'sayClosed', { l: A.l, d: A.o }, 8));
        cand.push(say(by, 'sayNotL', { l: A.l }, 6));
        Object.keys(MX_ATTR).forEach(k => cand.push(say(by, 'sayAttr', { k, has: C.P[A.p][k] ? 0 : 1 }, 6)));
      } else {
        busy.filter(x => x.p === by).forEach(x => cand.push(say(by, 'sayBusy', { d: x.d }, 6)));
        rShuffle(r, closed).slice(0, 2).forEach(x => cand.push(say(by, 'sayClosed', x, 5)));
        others('l').forEach(l => cand.push(say(by, 'sayNotL', { l }, 3)));
        for (let p = 0; p < n; p++) if (p !== by && p !== A.p) cand.push(say(by, 'sayNotP', { p }, 3));
        Object.keys(MX_ATTR).forEach(k => cand.push(say(by, 'sayAttr', { k, has: C.P[A.p][k] ? 1 : 0 }, 3)));
      }
      rShuffle(r, cand.filter(Boolean)).slice(0, 3).forEach(c => pool.push(c));
    }
  }
  return pool;
}
function mxPick(C, L, r) {
  const pool = mxPool(C, L, r);
  for (let att = 0; att < 12; att++) {
    /* 무게가 큰(생각해야 풀리는) 단서를 먼저 고릅니다. */
    const order = pool.map(c => ({ c, k: r() * c.wt })).sort((a, b) => b.k - a.k).map(x => x.c);
    let left = mxWorlds(C.n);
    const chosen = [];
    for (const c of order) {
      const nx = left.filter(w => mxHolds(c, w));
      if (nx.length < left.length) { chosen.push(c); left = nx; }
      if (left.length === 1) break;
    }
    if (left.length !== 1) continue;
    /* 필요 없는 단서 빼기 */
    let set = rShuffle(r, chosen);
    for (let i = set.length - 1; i >= 0; i--) {
      const t = set.slice(0, i).concat(set.slice(i + 1));
      if (mxSolve(t, C.n).length === 1) set = t;
    }
    if (!mxGood(C, L, set)) continue;
    const s = mxOrder(C, L, set, r);
    if (s) return s;
  }
  return null;
}
/* 단서 묶음만 보고도 인물·장소·세 번째 카드 가운데 하나가 정해지는지 */
function mxTells(set, n) {
  const ws = mxSolve(set, n);
  return ['p', 'l', 'o'].some(k => new Set(ws.map(w => w[k])).size < 2);
}
/* 고른 단서 묶음이 이 단계의 조건에 맞는지 */
function mxGood(C, L, set) {
  if (set.length < L.min || set.length > L.max) return false;
  if (set.length - L.open > MX.MAX_ASK) return false;
  if (set.filter(c => c.direct).length > L.maxDirect + (C.K.meet && !L.liar ? 1 : 0)) return false;
  if (new Set(set.map(c => c.type)).size < L.types) return false;
  /* 같은 종류의 단서가 너무 많이 나오지 않게 */
  const cnt = {}; set.forEach(c => { cnt[c.type] = (cnt[c.type] || 0) + 1; });
  /* 단서 하나로 답이 정해지면 안 됩니다(모자 쓴 사람이 한 명뿐인데 '모자를 썼어요'가 나오는 경우). */
  if (set.some(c => mxTells([c], C.n))) return false;
  if ((cnt.notO2 || 0) > 1 || (cnt.notP2 || 0) > 1 || (cnt.notL2 || 0) > 1) return false;
  if (Object.keys(cnt).some(t => cnt[t] > (C.level === 'easy' || (C.K.meet && !L.liar) ? 3 : 2) && !/^say/.test(t))) return false;
  if (L.liar) {
    if (!set.some(c => c.by === C.A.p)) return false;
    if (!set.some(c => c.by !== undefined && c.by !== C.A.p)) return false;
  }
  return mxCheck(C, set).ok;
}
/* 처음에 줄 단서와 나중에(추리 제안으로) 받을 단서를 나눕니다. 처음 단서만으로는 누가·어디서·무엇을 가운데 어느 것도 정해지지 않게 합니다. */
function mxOrder(C, L, set, r) {
  for (let t = 0; t < 12; t++) {
    const s = rShuffle(r, set);
    /* 증언은 처음에 하나 이상 보여 줘서 어려움 규칙을 바로 느끼게 합니다. */
    if (L.liar) { const i = s.findIndex(c => c.by !== undefined); if (i > 0) { const [x] = s.splice(i, 1); s.unshift(x); } }
    if (mxTells(s.slice(0, L.open), C.n)) continue;
    s.forEach((c, i) => { c.open = i < L.open; });
    return s;
  }
  return null;
}

/* 자동 검사: 답이 하나뿐인지, 단서마다 꼭 필요한지, 뜻 보기의 정답이 하나뿐인지 */
function mxCheck(C, set, byW) {
  const errs = [];
  const sol = mxSolve(set, C.n);
  if (sol.length !== 1 || sol[0].p !== C.A.p || sol[0].l !== C.A.l || sol[0].o !== C.A.o) errs.push('답이 하나가 아님: ' + sol.length);
  set.forEach((c, i) => {
    const t = set.slice(0, i).concat(set.slice(i + 1));
    if (mxSolve(t, C.n).length === 1) errs.push('필요 없는 단서: ' + c.ko);
    const e = mxOptErr(c, byW); if (e) errs.push(e);
  });
  return { ok: !errs.length, errs };
}
/* 뜻 보기 검사: 보기 글이 서로 다르고, 수어(영상 차례)도 서로 달라야 정답이 하나뿐입니다. */
function mxOptErr(c, byW) {
  const all = [{ ko: c.ko, s: c.s }].concat(c.alts || []);
  if (all.length < 3) return '보기가 모자람: ' + c.ko;
  const kos = new Set(all.map(x => x.ko)); if (kos.size !== all.length) return '보기 글이 겹침: ' + c.ko;
  const key = x => x.s.map(w => (byW && byW[w] ? byW[w].v : w)).join('|');
  const ks = new Set(all.map(key)); if (ks.size !== all.length) return '보기 수어가 겹침: ' + c.ko;
  if (byW) { const miss = all.flatMap(x => x.s).filter(w => !byW[w]); if (miss.length) return '앱에 없는 낱말: ' + miss.join(', '); }
  return '';
}

/* 추리 제안: 고른 세 장 가운데 틀린 것을 반박할 단서를 하나 줍니다(아직 받지 않은 단서에서). */
function mxRefute(G, guess) {
  const C = G.C, n = C.n;
  const isAnswer = guess.p === C.A.p && guess.l === C.A.l && guess.o === C.A.o;
  if (isAnswer) return { none: true };
  const known = C.clues.filter(c => G.got.includes(c));
  const hidden = C.clues.filter(c => !G.got.includes(c));
  const ok = cs => cs.every(c => mxHolds(c, guess));
  if (!ok(known)) return { already: true };
  /* 이미 아는 단서와 함께 보면 이 조합을 지울 수 있는 단서를 먼저 */
  const kill = hidden.filter(c => !mxHolds(c, guess));
  let pickC = kill[0];
  if (!pickC && hidden.length) {
    let best = null, bl = 1e9;
    hidden.forEach(c => { const l = mxSolve(known.concat(c), n).length; if (l < bl) { bl = l; best = c; } });
    pickC = best;
  }
  if (pickC) return { clue: pickC };
  /* 받을 단서가 모두 떨어졌으면, 틀린 카드 하나를 바로 알려 줍니다. */
  const wrong = ['p', 'l', 'o'].filter(k => guess[k] !== C.A[k]);
  const k = wrong[0];
  const t = k === 'p' ? 'notP' : k === 'l' ? 'notL' : 'notO';
  const c = MX_T[t](C, { [k]: guess[k] });
  c.extra = true;
  return { clue: c };
}
/* 풀이: 받은 차례대로 단서를 보며, 단서마다 새로 지워지는 카드를 적습니다. */
function mxTrace(C, list) {
  const n = C.n;
  let left = mxWorlds(n);
  const alive = ws => ({ p: new Set(ws.map(w => w.p)), l: new Set(ws.map(w => w.l)), o: new Set(ws.map(w => w.o)) });
  let prev = alive(left);
  return list.map(c => {
    left = left.filter(w => mxHolds(c, w));
    const now = alive(left);
    const gone = [];
    ['p', 'l', 'o'].forEach(k => { const cat = k === 'p' ? C.P : k === 'l' ? C.L : C.O; prev[k].forEach(i => { if (!now[k].has(i)) gone.push(cat[i].w); }); });
    prev = now;
    return { c, gone, left: left.length };
  });
}
function mxSpeaker(C, c) { return c.by === undefined ? c.told || '' : C.P[c.by].w; }
/* 추리 제안으로 받는 단서를 증언해 줄 사람. 찾는 사람이 스스로 털어놓는 것처럼 되지 않게, 지금까지의 단서로 이미 아닌 것이 밝혀진 사람 가운데서만 고릅니다.
   알맞은 사람이 없거나, 거짓말하는 사람이 있는 어려움이면 빈 글자를 돌려주고 탐정 보조가 조사한 것으로 합니다(어려움에서 이 단서는 늘 참이라 증언이라고 하면 규칙과 어긋납니다). */
function mxWitness(C, clues, c, r) {
  if (MX.LEVELS[C.level].liar) return '';
  const left = new Set(mxWorlds(C.n).filter(w => clues.every(x => x.pred(w))).map(w => w.p));
  const xs = C.P.filter((x, i) => i !== C.A.p && !left.has(i) && !c.s.includes(x.w)).map(x => x.w);
  return xs.length ? xs[Math.floor(r() * xs.length)] : '';
}

/* ---------- 여행 이야기 ---------- */
/* 도시 6곳. dest 는 버스 행선지 낱말, fruit 은 시장 과일, spot 은 그 도시에서만 가는 곳, ic 는 그림이 없을 때 쓰는 아이콘. */
const TR_CITIES = [
  { id: 'sea', name: '바다 마을', dest: '바다', fruit: '딸기', spot: 'beach', ic: 'waves' },
  { id: 'mtn', name: '산 마을', dest: '산', fruit: '사과', spot: 'hike', ic: 'mountain' },
  { id: 'big', name: '큰 도시', dest: '도시', fruit: '포도', spot: 'gallery', ic: 'building-2' },
  { id: 'farm', name: '시골 마을', dest: '시골', fruit: '참외', spot: 'farm', ic: 'sprout' },
  { id: 'lake', name: '호수 마을', dest: '호수', fruit: '복숭아', spot: 'fishing', ic: 'fish' },
  { id: 'gj', name: '경주', dest: '경주', fruit: '감', spot: 'heritage', ic: 'landmark' }
];
/* 누구와: w 는 수어 낱말, mate 는 말을 거는 사람, n 은 사람 수. 언제: 떠나는 요일과 집에 가는 요일, 틀린 보기로 쓸 요일 */
const TR_WITH = {
  solo: { label: '혼자', plan: '혼자 여행', w: '', mate: '', n: 1 },
  friend: { label: '친구', plan: '친구와 둘이 여행', w: '친구', mate: '친구', n: 2 },
  lover: { label: '연인', plan: '연인과 둘이 여행', w: '연인', mate: '연인', n: 2 },
  family: { label: '가족', plan: '가족 네 명이 여행', w: '가족', mate: '동생', n: 4 }
};
const TR_DAYS = { 수요일: { label: '평일', back: '목요일', no: ['금요일', '화요일'] }, 토요일: { label: '토요일', back: '일요일', no: ['월요일', '화요일'] }, 일요일: { label: '일요일', back: '월요일', no: ['수요일', '금요일'], end: 1 } };
const TR_WEATHER = { sun: '맑은 날', rain: '비 오는 날', snow: '눈 오는 날' };
/* 장면 그림 이름(사용자가 만든 그림을 img/ 에 넣으면 나옵니다) */
const TR_IMG = { terminal: 's-terminal', hotel: 's-hotel', market: 's-market', bakery: 'l-bakery', pharmacy: 's-pharmacy', police: 's-police', theater: 'l-theater', train: 's-train',
  restaurant: 's-restaurant', hospital: 's-hospital', beach: 's-beach', hike: 's-hike', gallery: 's-gallery', farm: 's-farm', fishing: 's-fishing', heritage: 's-heritage' };

/* 한 턴의 모양
   k: 'see'   상대 수어를 보고 뜻 고르기(보기는 글)
      'say'   상대 물음에 알맞은 대답 수어를 영상 3개 가운데 고르기
      'order' 할 말을 수어 차례대로 놓기
      'pick'  하고 싶은 말을 고르기(모두 맞음, 뒤 이야기가 달라짐)
   who: 말하는 사람, q: { s, ko } 상대가 하는 말, opts: [{ s, ko, ok }]
   say 의 계획과 다른 대답에는 re 가 꼭 있습니다. re: { s, ko, note } 상대가 그 대답을 듣고 하는 말과, 이야기가 이어지는 설명.
   set 을 주면 그 대답으로 여행이 달라집니다(친구가 나중에 옴, 다른 음식을 먹음 등). */
const re = (s, ko, note) => ({ s, ko, note });
/* 함께 간 사람이 거는 말. 장면마다 하나씩, 관계에 따라 다릅니다. */
function trMateTurns(id, W, X) {
  const who = W.mate, see = (s, ko, a, b) => ({ k: 'see', who, q: { s, ko }, opts: [{ ko, ok: 1 }, { ko: a[1], s: a[0] }, { ko: b[1], s: b[0] }] });
  const pick = (s, ko, ...o) => ({ k: 'pick', who, q: { s, ko }, opts: o.map(x => ({ s: x[0], ko: x[1], set: x[2], re: x[3] })) });
  const rel = W.w === '친구' ? 0 : W.w === '연인' ? 1 : 2;
  const T = {
    terminal: [
      () => see(['오랜만', '여행', '신나다'], '오랜만에 여행이라 신나요.', [['오랜만', '여행', '피곤하다'], '오랜만에 여행이라 피곤해요.'], [['처음', '여행', '신나다'], '첫 여행이라 신나요.']),
      () => see(['우리', '함께', '여행', '행복'], '우리가 함께 여행해서 행복해요.', [['우리', '함께', '운동', '행복'], '우리가 함께 운동해서 행복해요.'], [['우리', '함께', '여행', '걱정'], '우리가 함께 여행해서 걱정이에요.']),
      () => see(['가족', '모두', '여행', '기쁘다'], '가족 모두 여행해서 기뻐요.', [['친구', '모두', '여행', '기쁘다'], '친구 모두 여행해서 기뻐요.'], [['가족', '모두', '여행', '피곤하다'], '가족 모두 여행해서 피곤해요.'])],
    market: [
      () => pick(['모자', '같다', '사다', '원하다'], '똑같은 모자를 사고 싶어요.', [['좋다', '함께', '사다'], '좋아요. 같이 사요.', { mate: 1 }, re(['정말', '신나다'], '정말 신나요!', '똑같은 모자를 쓰고 다니기로 했어요.')], [['아니요', '비싸다'], '아니요, 비싸요.', { mate: 0 }, re(['맞다', '나중', '사다'], '맞아요. 나중에 사요.', '모자는 구경만 했어요.')]),
      () => pick(['반지', '예쁘다'], '반지가 예뻐요.', [['너', '선물', '주다'], '선물로 줄게요.', { mate: 1 }, re(['놀라다', '기쁘다'], '놀랐어요. 기뻐요.', '반지를 선물했어요.')], [['나중', '다시', '보다'], '나중에 다시 봐요.', { mate: 0 }, re(['괜찮다', '구경', '좋다'], '괜찮아요. 구경만 해도 좋아요.', '반지는 구경만 했어요.')]),
      () => pick(['사탕', '사다', '원하다'], '사탕을 사고 싶어요.', [['좋다', '사탕', '사다'], '좋아요. 사탕 사요.', { mate: 1 }, re(['감사합니다', '맛있다'], '고마워요. 맛있어요.', '동생이 사탕을 먹으며 웃었어요.')], [['아니요', '나중', '사다'], '아니요, 나중에 사요.', { mate: 0 }, re(['섭섭하다', '괜찮다'], '섭섭하지만 괜찮아요.', '동생이 조금 섭섭해했어요.')])],
    bakery: [
      () => see(['케이크', '사진', '촬영', '원하다'], '케이크 사진을 찍고 싶어요.', [['빵', '사진', '촬영', '원하다'], '빵 사진을 찍고 싶어요.'], [['케이크', '먹다', '원하다'], '케이크를 먹고 싶어요.']),
      () => see(['우리', '생일', '케이크', '사다'], '우리 생일에도 케이크를 사요.', [['우리', '결혼', '케이크', '사다'], '우리 결혼식에도 케이크를 사요.'], [['우리', '생일', '꽃', '사다'], '우리 생일에도 꽃을 사요.']),
      () => see(['할머니', '케이크', '좋다'], '할머니가 케이크를 좋아하세요.', [['할머니', '떡', '좋다'], '할머니가 떡을 좋아하세요.'], [['할머니', '케이크', '싫다'], '할머니가 케이크를 싫어하세요.'])],
    restaurant: [
      () => see(['오늘', '밥', '나', '사다'], '오늘 밥은 제가 살게요.', [['내일', '밥', '나', '사다'], '내일 밥은 제가 살게요.'], [['오늘', '커피', '나', '사다'], '오늘 커피는 제가 살게요.']),
      () => see(['맛있다', '나누다', '먹다'], '맛있어요. 나눠 먹어요.', [['맛있다', '혼자', '먹다'], '맛있어요. 혼자 먹을래요.'], [['맵다', '나누다', '먹다'], '매워요. 나눠 먹어요.']),
      () => see(['배부르다', '아이스크림', '원하다'], '배부르지만 아이스크림은 먹고 싶어요.', [['배고프다', '아이스크림', '원하다'], '배고파서 아이스크림을 먹고 싶어요.'], [['배부르다', '커피', '원하다'], '배부르지만 커피는 마시고 싶어요.'])],
    spot: [
      () => pick(['사진', '함께', '촬영'], '사진을 같이 찍을까요?', [['좋다', '함께', '촬영'], '좋아요. 같이 찍어요.', { spot: 1 }, re(['얼굴', '웃다'], '웃어요!', '둘이 웃는 사진을 찍었어요.')], [['아니요', '부끄럽다'], '아니요, 부끄러워요.', { spot: 0 }, re(['괜찮다', '나', '혼자', '촬영'], '괜찮아요. 저 혼자 찍을게요.', '친구 사진만 찍어 줬어요.')]),
      () => pick(['손', '잡다', '걷다', '원하다'], '손잡고 걷고 싶어요.', [['좋다', '함께', '걷다'], '좋아요. 같이 걸어요.', { spot: 1 }, re(['따뜻하다', '행복'], '따뜻하고 행복해요.', '손을 잡고 천천히 걸었어요.')], [['잠깐', '쉬다', '원하다'], '잠깐 쉬고 싶어요.', { spot: 0 }, re(['괜찮다', '앉다'], '괜찮아요. 앉아요.', '둘이 앉아서 쉬었어요.')]),
      () => pick(['다리', '아프다', '쉬다', '원하다'], '다리가 아파서 쉬고 싶어요.', [['앉다', '쉬다'], '앉아서 쉬어요.', { spot: 1 }, re(['감사합니다', '시원하다'], '고마워요. 시원해요.', '그늘에 앉아 바람을 쐬었어요.')], [['함께', '느리다', '걷다'], '같이 천천히 걸어요.', { spot: 0 }, re(['맞다', '느리다', '가다'], '네, 천천히 가요.', '동생에게 맞춰 천천히 걸었어요.')])],
    train: [
      () => (X.mate ? see(['모자', '같다', '좋다'], '모자가 똑같아서 좋아요.', [['모자', '다르다', '좋다'], '모자가 달라서 좋아요.'], [['신발', '같다', '좋다'], '신발이 똑같아서 좋아요.']) : see(['오늘', '정말', '신나다'], '오늘 정말 신났어요.', [['오늘', '정말', '피곤하다'], '오늘 정말 피곤했어요.'], [['내일', '정말', '바쁘다'], '내일 정말 바빠요.'])),
      () => (X.mate ? see(['반지', '감사합니다', '사랑'], '반지 고마워요. 사랑해요.', [['꽃', '감사합니다', '사랑'], '꽃 고마워요. 사랑해요.'], [['반지', '미안합니다', '비싸다'], '반지 미안해요. 비싸잖아요.']) : see(['오늘', '행복', '사랑'], '오늘 행복했어요. 사랑해요.', [['어제', '행복', '사랑'], '어제 행복했어요. 사랑해요.'], [['오늘', '섭섭하다', '사랑'], '오늘 섭섭했지만 사랑해요.'])),
      () => (X.mate ? see(['사탕', '맛있다', '감사합니다'], '사탕 맛있었어요. 고마워요.', [['사탕', '짜다', '감사합니다'], '사탕이 짰지만 고마워요.'], [['과자', '맛있다', '감사합니다'], '과자 맛있었어요. 고마워요.']) : see(['졸리다', '집', '자다', '원하다'], '졸려요. 집에서 자고 싶어요.', [['졸리다', '기차', '자다', '원하다'], '졸려요. 기차에서 자고 싶어요.'], [['배고프다', '집', '먹다', '원하다'], '배고파요. 집에서 먹고 싶어요.']))]
  };
  return T[id] && W.mate ? [T[id][rel]()] : [];
}
function trScenes(X) {
  const c = X.city, d = c.dest;
  const otherDest = TR_CITIES.filter(x => x.id !== c.id).map(x => x.dest);
  const gw = X.gift === 'flower' ? '꽃' : c.fruit;
  /* W: 떠날 때 함께 간 사람, M: 밥 먹을 때부터 함께 있는 사람(나중에 온 사람 포함) */
  const W = TR_WITH[X.who] || TR_WITH.solo, M = TR_WITH[X.late] || W, D = TR_DAYS[X.day] || TR_DAYS['수요일'], weekend = X.day === '토요일' || X.day === '일요일';
  const mate = (id, w) => trMateTurns(id, w, X), cnt = { 1: '한', 2: '두', 4: '네' }[M.n], menu = X.menu || '비빔밥';
  const withKo = w => (w === '가족' ? '가족과 함께 왔어요.' : `${jo(w, '과')} 함께 왔어요.`);
  const S = {};
  S.terminal = {
    id: 'terminal', title: '터미널', goal: `${jo(d === '도시' ? '큰 도시' : d, '으로')} 가는 버스 타기`,
    turns: [
      { k: 'say', who: '기사', q: { s: ['안녕하세요', '어디', '가다'], ko: '안녕하세요. 어디 가요?' },
        opts: [{ s: [d, '가다'], ko: `${d}에 가요.`, ok: 1 }, { s: [otherDest[0], '가다'], ko: `${otherDest[0]}에 가요.`, re: re([otherDest[0], '버스', '다르다'], `${otherDest[0]} 버스는 달라요.`, `표를 다시 보니 ${jo(d, '으로')} 가는 버스였어요. 이 버스가 맞아요.`) }, { s: ['집', '가다'], ko: '집에 가요.', re: re(['집', '반대쪽', '버스'], '집은 반대쪽 버스예요.', `아직 집에 갈 때가 아니에요. ${jo(d, '으로')} 간다고 다시 말했어요.`) }] },
      { k: 'see', who: '기사', q: { s: ['버스', X.hours, '시간', '타다'], ko: `버스는 ${X.hours}시간 타요.` },
        opts: [{ ko: `버스는 ${X.hours}시간 타요.`, ok: 1 }, ...trNums(X, X.hours).map(n => ({ ko: `버스는 ${n}시간 타요.`, s: ['버스', String(n), '시간', '타다'] }))] },
      { k: 'order', who: '나', a: { s: ['버스', d, '가다', '맞다'], ko: `이 버스 ${d}에 가는 거 맞아요?` } },
      weekend
        ? { k: 'see', who: '기사', q: { s: ['맞다', '사람', '많다', '빨리', '앉다'], ko: '맞아요. 사람이 많으니 빨리 앉으세요.' },
            opts: [{ ko: '맞아요. 사람이 많으니 빨리 앉으세요.', ok: 1 }, { ko: '맞아요. 사람이 없으니 천천히 앉으세요.', s: ['맞다', '사람', '없다', '느리다', '앉다'] }, { ko: '아니요. 사람이 많으니 기다리세요.', s: ['아니요', '사람', '많다', '기다리다'] }] }
        : { k: 'see', who: '기사', q: { s: ['맞다', '앉다'], ko: '맞아요. 앉으세요.' },
            opts: [{ ko: '맞아요. 앉으세요.', ok: 1 }, { ko: '아니요. 내리세요.', s: ['아니요', '내리다'] }, { ko: '맞아요. 기다리세요.', s: ['맞다', '기다리다'] }] },
      ...mate('terminal', W)
    ],
    detour: { note: '버스를 잘못 알아들어서 한 정거장 더 갔어요.', turns: [
      { k: 'see', who: '기사', q: { s: ['다음', '정류장', '내리다'], ko: '다음 정류장에서 내리세요.' },
        opts: [{ ko: '다음 정류장에서 내리세요.', ok: 1 }, { ko: '다음 정류장에서 타세요.', s: ['다음', '정류장', '타다'] }, { ko: '다음 버스를 기다리세요.', s: ['다음', '버스', '기다리다'] }] }] }
  };
  S.hotel = {
    id: 'hotel', title: '호텔', goal: `방 열쇠 받고 아침밥 신청하기 · ${W.plan}${X.old ? '' : ` · ${D.back}에 집에 감`}`,
    turns: [
      { k: 'say', who: '직원', q: { s: ['몇', '사람'], ko: '몇 분이세요?' },
        opts: (() => {
          const me = { s: ['나', '혼자'], ko: '저 혼자예요.' }, wi = w => ({ s: [w, '함께'], ko: withKo(w) });
          if (!W.w) return [Object.assign(me, { ok: 1 }), ...[['가족', 'family', '가족에게 연락했더니 정말 온대요. 밥 먹을 때 만나기로 했어요.'], ['친구', 'friend', '친구에게 연락했더니 정말 온대요. 밥 먹을 때 만나기로 했어요.']].map(([w, id, note]) => Object.assign(wi(w), { set: { late: id }, re: re([w, '나중', '오다'], `${jo(w, '은')} 나중에 와요?`, note) }))];
          const other = W.w === '친구' ? '가족' : '친구';
          return [Object.assign(wi(W.w), { ok: 1 }), Object.assign(me, { re: re([W.w, '어디', '가다'], `${jo(W.w, '은')} 어디 갔어요?`, `${jo(W.mate, '이')} 뒤에서 손을 흔들며 들어왔어요.`) }),
            Object.assign(wi(other), { re: W.w === '가족' ? re(['얼굴', '닮다', '가족'], '얼굴이 닮았는데 가족 아니에요?', '모두 웃으며 가족이라고 다시 말했어요.') : re(['2', '사람', other], `두 분이 ${jo(other, '이에요')}?`, `${W.mate === '연인' ? '연인' : '친구'} 사이라고 웃으며 다시 말했어요.`) })];
        })() },
      { k: 'see', who: '직원', q: { s: ['방', X.room, '열쇠', '주다'], ko: `방은 ${X.room}번이에요. 열쇠 드릴게요.` },
        opts: [{ ko: `방은 ${X.room}번이에요. 열쇠 드릴게요.`, ok: 1 }, ...trNums(X, X.room).map(n => ({ ko: `방은 ${n}번이에요. 열쇠 드릴게요.`, s: ['방', String(n), '열쇠', '주다'] }))] },
      { k: 'say', who: '직원', q: { s: ['아침', '밥', '먹다', '원하다'], ko: '아침밥 드실 거예요?' },
        opts: [{ s: ['맞다', '먹다'], ko: '네, 먹을게요.', ok: 1 }, { s: ['아니요', '괜찮다'], ko: '아니요, 괜찮아요.', re: re(['알다', '커피', '주다'], '알겠어요. 커피만 드릴게요.', '아침에는 커피만 마시기로 했어요.') }, { s: ['저녁', '먹다'], ko: '저녁에 먹을게요.', re: re(['저녁', '식당', '많다'], '저녁에는 식당이 많아요.', '저녁은 밖에서 먹고, 아침밥도 신청했어요.') }] },
      X.weather === 'rain'
        ? { k: 'say', who: '직원', q: { s: ['비', '오다', '우산', '있다'], ko: '비가 와요. 우산 있어요?' }, note: '우산은 안 가져옴',
            opts: [{ s: ['우산', '없다'], ko: '우산이 없어요.', ok: 1 }, { s: ['우산', '있다'], ko: '우산 있어요.', re: re(['정말', '우산', '어디'], '정말요? 우산이 어디 있어요?', '가방을 열어 보니 우산이 없었어요. 시장에서 사기로 했어요.') }, { s: ['비', '좋다'], ko: '비가 좋아요.', re: re(['비', '감기', '걱정'], '비 맞으면 감기 걱정이에요.', '감기에 걸리지 않게 시장에서 우산을 사기로 했어요.') }], set: { umbrella: 1 } }
        : X.weather === 'snow'
          ? { k: 'see', who: '직원', q: { s: ['눈', '오다', '춥다', '옷', '입다'], ko: '눈이 와서 추워요. 옷 따뜻하게 입으세요.' },
              opts: [{ ko: '눈이 와서 추워요. 옷 따뜻하게 입으세요.', ok: 1 }, { ko: '비가 와서 추워요. 옷 따뜻하게 입으세요.', s: ['비', '오다', '춥다', '옷', '입다'] }, { ko: '눈이 와서 추워요. 집에 계세요.', s: ['눈', '오다', '춥다', '집', '있다'] }] }
          : { k: 'see', who: '직원', q: { s: ['오늘', '덥다', '물', '마시다'], ko: '오늘 더워요. 물 자주 드세요.' },
              opts: [{ ko: '오늘 더워요. 물 자주 드세요.', ok: 1 }, { ko: '오늘 추워요. 물 자주 드세요.', s: ['오늘', '춥다', '물', '마시다'] }, { ko: '오늘 더워요. 커피 드세요.', s: ['오늘', '덥다', '커피', '마시다'] }] },
      ...(X.old ? [] : [{ k: 'say', who: '직원', q: { s: ['언제', '집', '가다'], ko: '언제 집에 가세요?' },
        opts: [{ s: [D.back, '가다'], ko: `${D.back}에 가요.`, ok: 1 }, ...D.no.map(x => ({ s: [x, '가다'], ko: `${x}에 가요.`, re: re([x, '방', '없다'], `${x}에는 방이 없어요.`, `원래 계획대로 ${D.back}에 나가기로 했어요.`) }))] }])
    ],
    detour: { note: '방 번호를 잘못 알아들어서 다른 방 앞에 갔어요.', turns: [
      { k: 'see', who: '직원', q: { s: ['방', '다르다', '다시', '오다'], ko: '그 방이 아니에요. 다시 오세요.' },
        opts: [{ ko: '그 방이 아니에요. 다시 오세요.', ok: 1 }, { ko: '그 방이 맞아요. 들어가세요.', s: ['방', '맞다', '가다'] }, { ko: '그 방이 아니에요. 기다리세요.', s: ['방', '다르다', '기다리다'] }] }] }
  };
  S.market = {
    id: 'market', title: '시장', goal: `할머니 선물 고르기${X.umbrella ? ' · 우산 사기' : ''}`,
    turns: [
      { k: 'pick', who: '사장', q: { s: ['무엇', '찾다'], ko: '무엇을 찾으세요?' },
        opts: [{ s: ['꽃', '사다', '원하다'], ko: '꽃을 사고 싶어요.', set: { gift: 'flower' } }, { s: [c.fruit, '사다', '원하다'], ko: `${jo(c.fruit, '을')} 사고 싶어요.`, set: { gift: 'fruit' } }] },
      /* 고른 선물에 따라 사장의 말이 달라집니다. 아래 턴은 고른 뒤에 만듭니다. */
      { k: 'later', make: Y => Y.gift === 'flower'
        ? { k: 'see', who: '사장', q: { s: ['꽃', '예쁘다', '할머니', '좋다'], ko: '꽃이 예뻐요. 할머니가 좋아하실 거예요.' },
            opts: [{ ko: '꽃이 예뻐요. 할머니가 좋아하실 거예요.', ok: 1 }, { ko: '꽃이 비싸요. 할머니가 좋아하실 거예요.', s: ['꽃', '비싸다', '할머니', '좋다'] }, { ko: '꽃이 예뻐요. 친구가 좋아할 거예요.', s: ['꽃', '예쁘다', '친구', '좋다'] }] }
        : { k: 'see', who: '사장', q: { s: [c.fruit, '맛있다', '싸다'], ko: `${jo(c.fruit, '이')} 맛있고 싸요.` },
            opts: [{ ko: `${jo(c.fruit, '이')} 맛있고 싸요.`, ok: 1 }, { ko: `${jo(c.fruit, '이')} 맛있고 비싸요.`, s: [c.fruit, '맛있다', '비싸다'] }, { ko: `${jo(c.fruit === '딸기' ? '수박' : '바나나', '이')} 맛있고 싸요.`, s: [c.fruit === '딸기' ? '수박' : '바나나', '맛있다', '싸다'] }] } },
      { k: 'order', who: '나', a: { s: ['할머니', '생일', '선물'], ko: '할머니 생일 선물이에요.' } },
      X.umbrella
        ? { k: 'say', who: '사장', q: { s: ['우산', '필요하다'], ko: '우산도 필요해요?' },
            opts: [{ s: ['맞다', '우산', '사다'], ko: '네, 우산도 살게요.', ok: 1 }, { s: ['아니요', '괜찮다'], ko: '아니요, 괜찮아요.', re: re(['비', '많다', '조심'], '비가 많이 와요. 조심하세요.', '밖을 보니 비가 더 왔어요. 결국 우산을 샀어요.') }, { s: ['모자', '사다'], ko: '모자를 살게요.', re: re(['모자', '비', '젖다'], '모자는 비에 젖어요.', '모자 대신 우산을 샀어요.') }] }
        : { k: 'see', who: '사장', q: { s: ['감사합니다', '다시', '오다'], ko: '고마워요. 또 오세요.' },
            opts: [{ ko: '고마워요. 또 오세요.', ok: 1 }, { ko: '미안해요. 또 오세요.', s: ['미안합니다', '다시', '오다'] }, { ko: '고마워요. 조심히 가세요.', s: ['감사합니다', '잘', '가다'] }] },
      ...mate('market', W)
    ],
    detour: { note: '돈을 잘못 내서 다시 냈어요.', turns: [
      { k: 'see', who: '사장', q: { s: ['돈', '다르다', '다시', '주다'], ko: '돈이 모자라요. 다시 주세요.' },
        opts: [{ ko: '돈이 모자라요. 다시 주세요.', ok: 1 }, { ko: '돈이 맞아요. 고마워요.', s: ['돈', '맞다', '감사합니다'] }, { ko: '돈이 모자라요. 카드 주세요.', s: ['돈', '다르다', '카드', '주다'] }] }] }
  };
  S.bakery = {
    id: 'bakery', title: '빵집', goal: '할머니 생일 케이크 사기',
    turns: [
      { k: 'say', who: '점원', q: { s: ['무엇', '원하다'], ko: '뭘 드릴까요?' },
        opts: [{ s: ['케이크', '사다', '원하다'], ko: '케이크를 사고 싶어요.', ok: 1 }, { s: ['빵', '사다', '원하다'], ko: '빵을 사고 싶어요.', re: re(['빵', '방금', '만들다'], '빵은 방금 만들었어요.', '따뜻한 빵도 사고, 할머니 생일 케이크도 골랐어요.') }, { s: ['우유', '사다', '원하다'], ko: '우유를 사고 싶어요.', re: re(['우유', '시원하다', '맛있다'], '우유가 시원하고 맛있어요.', '우유도 사고, 할머니 생일 케이크도 골랐어요.') }] },
      { k: 'see', who: '점원', q: { s: ['생일', '축하', '쓰다'], ko: '생일 축하 글을 써 드릴까요?' },
        opts: [{ ko: '생일 축하 글을 써 드릴까요?', ok: 1 }, { ko: '생일 축하 노래를 불러 드릴까요?', s: ['생일', '축하', '노래'] }, { ko: '생일 선물을 싸 드릴까요?', s: ['생일', '선물', '주다'] }] },
      { k: 'say', who: '점원', q: { s: ['누구', '생일'], ko: '누구 생일이에요?' },
        opts: [{ s: ['할머니', '생일'], ko: '할머니 생일이에요.', ok: 1 }, { s: ['친구', '생일'], ko: '친구 생일이에요.', re: re(['친구', '이름', '쓰다'], '친구 이름을 쓸까요?', '이름을 쓰기 전에 할머니 생일이라고 다시 말했어요.') }, { s: ['선생님', '생일'], ko: '선생님 생일이에요.', re: re(['선생님', '이름', '쓰다'], '선생님 이름을 쓸까요?', '이름을 쓰기 전에 할머니 생일이라고 다시 말했어요.') }] },
      { k: 'order', who: '나', a: { s: ['케이크', '예쁘다', '감사합니다'], ko: '케이크가 예뻐요. 감사합니다.' } },
      ...mate('bakery', M)
    ],
    detour: { note: '주문을 잘못 알아들어서 다시 말했어요.', turns: [
      { k: 'see', who: '점원', q: { s: ['시간', '기다리다'], ko: '조금만 기다려 주세요.' },
        opts: [{ ko: '조금만 기다려 주세요.', ok: 1 }, { ko: '조금만 앉아 주세요.', s: ['시간', '앉다'] }, { ko: '내일 다시 오세요.', s: ['내일', '다시', '오다'] }] }] }
  };
  S.pharmacy = {
    id: 'pharmacy', title: '약국', goal: '감기약 사기 · 기침하고 콧물이 나요',
    turns: [
      { k: 'say', who: '약사', q: { s: ['기침', '있다'], ko: '기침해요?' },
        opts: [{ s: ['맞다', '기침', '콧물'], ko: '네, 기침하고 콧물이 나요.', ok: 1 }, { s: ['아니요', '머리', '아프다'], ko: '아니요, 머리가 아파요.', re: re(['머리', '약', '다르다'], '머리 약은 달라요.', '그때 기침이 나왔어요. 약사가 웃으며 감기약을 꺼냈어요.') }, { s: ['아니요', '배', '아프다'], ko: '아니요, 배가 아파요.', re: re(['배', '약', '다르다'], '배 약은 달라요.', '그때 기침이 나왔어요. 약사가 웃으며 감기약을 꺼냈어요.') }] },
      { k: 'see', who: '약사', q: { s: ['약', '아침', '저녁', '먹다'], ko: '약은 아침과 저녁에 드세요.' },
        opts: [{ ko: '약은 아침과 저녁에 드세요.', ok: 1 }, { ko: '약은 저녁과 밤에 드세요.', s: ['약', '저녁', '밤', '먹다'] }, { ko: '약은 아침과 밤에 드세요.', s: ['약', '아침', '밤', '먹다'] }] },
      { k: 'see', who: '약사', q: { s: ['물', '많다', '마시다', '쉬다'], ko: '물을 많이 마시고 쉬세요.' },
        opts: [{ ko: '물을 많이 마시고 쉬세요.', ok: 1 }, { ko: '커피를 많이 마시고 쉬세요.', s: ['커피', '많다', '마시다', '쉬다'] }, { ko: '물을 많이 마시고 걸으세요.', s: ['물', '많다', '마시다', '걷다'] }] },
      { k: 'order', who: '나', a: { s: ['약', '잘', '먹다'], ko: '약 잘 먹을게요.' } }
    ],
    detour: { note: '약 먹는 때를 다시 물어봤어요.', turns: [
      { k: 'see', who: '약사', q: { s: ['밥', '먹다', '약', '먹다'], ko: '밥 먹고 약 드세요.' },
        opts: [{ ko: '밥 먹고 약 드세요.', ok: 1 }, { ko: '밥 먹고 물 드세요.', s: ['밥', '먹다', '물', '먹다'] }, { ko: '빵 먹고 약 드세요.', s: ['빵', '먹다', '약', '먹다'] }] }] }
  };
  S.police = {
    id: 'police', title: '경찰서', goal: `잃어버린 지갑 찾기 · ${X.lostAt}에서 없어졌어요`,
    turns: [
      { k: 'say', who: '경찰', q: { s: ['무엇', '찾다'], ko: '무엇을 찾으세요?' },
        opts: [{ s: ['지갑', '찾다'], ko: '지갑을 찾아요.', ok: 1 }, { s: ['휴대폰', '찾다'], ko: '휴대폰을 찾아요.', re: re(['휴대폰', '색깔', '무엇'], '휴대폰이 무슨 색이에요?', '주머니에 휴대폰이 있었어요. 잃어버린 것은 지갑이라고 다시 말했어요.') }, { s: ['가방', '찾다'], ko: '가방을 찾아요.', re: re(['가방', '색깔', '무엇'], '가방이 무슨 색이에요?', '가방은 메고 있었어요. 잃어버린 것은 지갑이라고 다시 말했어요.') }] },
      { k: 'say', who: '경찰', q: { s: ['지갑', '어디', '없다'], ko: '지갑이 어디서 없어졌어요?' },
        opts: ['버스', '시장', (X.order || []).includes('restaurant') ? '식당' : '빵집'].map(p => ({ s: [p, '없다'], ko: `${p}에서 없어졌어요.`, ok: p === X.lostAt ? 1 : 0, re: p === X.lostAt ? undefined : re([p, '전화', '묻다'], `${p}에 전화해서 물어볼게요.`, `${p}에는 지갑이 없대요. ${X.lostAt}에서 없어진 것 같다고 다시 말했어요.`) })) },
      { k: 'see', who: '경찰', q: { s: ['이름', '쓰다', '부탁'], ko: '이름을 써 주세요.' },
        opts: [{ ko: '이름을 써 주세요.', ok: 1 }, { ko: '이름을 말해 주세요.', s: ['이름', '말하다', '부탁'] }, { ko: '전화해 주세요.', s: ['전화', '부탁'] }] },
      { k: 'see', who: '경찰', q: { s: ['지갑', '찾다', '전화', '주다'], ko: '지갑을 찾으면 전화할게요.' },
        opts: [{ ko: '지갑을 찾으면 전화할게요.', ok: 1 }, { ko: '지갑을 찾으면 편지를 보낼게요.', s: ['지갑', '찾다', '편지', '보내다'] }, { ko: '휴대폰을 찾으면 전화할게요.', s: ['휴대폰', '찾다', '전화', '주다'] }] }
    ],
    after: '저녁에 경찰서에서 전화가 왔어요. 지갑을 찾았어요.',
    detour: { note: '경찰이 한 번 더 물어봤어요.', turns: [
      { k: 'see', who: '경찰', q: { s: ['앉다', '기다리다'], ko: '앉아서 기다리세요.' },
        opts: [{ ko: '앉아서 기다리세요.', ok: 1 }, { ko: '서서 기다리세요.', s: ['서다', '기다리다'] }, { ko: '앉아서 쓰세요.', s: ['앉다', '쓰다'] }] }] }
  };
  S.theater = {
    id: 'theater', title: '극장', goal: `저녁 영화 보기 · ${M === W ? W.plan : `나중에 온 ${jo(M.w, '과')} 함께`}`,
    turns: [
      { k: 'see', who: '직원', q: { s: ['영화', '저녁', '시작'], ko: '영화는 저녁에 시작해요.' },
        opts: [{ ko: '영화는 저녁에 시작해요.', ok: 1 }, { ko: '영화는 아침에 시작해요.', s: ['영화', '아침', '시작'] }, { ko: '영화는 저녁에 끝나요.', s: ['영화', '저녁', '끝'] }] },
      { k: 'say', who: '직원', q: { s: ['혼자', '오다'], ko: '혼자 오셨어요?' },
        opts: (() => {
          const me = { s: ['맞다', '혼자'], ko: '네, 혼자 왔어요.' }, wi = w => ({ s: ['아니요', w, '함께'], ko: `아니요, ${jo(w, '이랑')} 왔어요.` }), seat = w => re([w, '의자', '필요하다'], `${w} 자리도 필요해요?`, M.w ? `${jo(M.w, '이랑')} 왔다고 다시 말하고 자리를 받았어요.` : '혼자 왔다고 다시 말하고 자리를 하나 받았어요.');
          if (!M.w) return [Object.assign(me, { ok: 1 }), ...['친구', '가족'].map(w => Object.assign(wi(w), { re: seat(w) }))];
          const other = M.w === '친구' ? '가족' : '친구';
          return [Object.assign(wi(M.w), { ok: 1 }), Object.assign(me, { re: re(['의자', '1', '주다'], '자리를 하나만 드릴까요?', `${jo(M.mate, '이')} 옆에서 웃었어요. 자리를 ${cnt} 개 받았어요.`) }), Object.assign(wi(other), { re: seat(other) })];
        })() },
      { k: 'see', who: '직원', q: { s: ['영화', X.movie, '시간'], ko: `영화는 ${X.movie}시간 해요.` },
        opts: [{ ko: `영화는 ${X.movie}시간 해요.`, ok: 1 }, ...trNums(X, X.movie, [1, 2, 3]).map(n => ({ ko: `영화는 ${n}시간 해요.`, s: ['영화', String(n), '시간'] }))] },
      { k: 'order', who: '나', a: { s: ['영화', '보다', '기쁘다'], ko: '영화를 봐서 기뻐요.' } },
      ...(X.old ? [] : [weekend
        ? { k: 'see', who: '직원', q: { s: ['휴일', '영화', '비싸다'], ko: '휴일에는 영화가 비싸요.' },
            opts: [{ ko: '휴일에는 영화가 비싸요.', ok: 1 }, { ko: '휴일에는 영화가 싸요.', s: ['휴일', '영화', '싸다'] }, { ko: '휴일에는 영화가 없어요.', s: ['휴일', '영화', '없다'] }] }
        : { k: 'see', who: '직원', q: { s: ['오늘', '영화', '할인'], ko: '오늘은 영화를 할인해요.' },
            opts: [{ ko: '오늘은 영화를 할인해요.', ok: 1 }, { ko: '내일은 영화를 할인해요.', s: ['내일', '영화', '할인'] }, { ko: '오늘은 영화가 비싸요.', s: ['오늘', '영화', '비싸다'] }] }])
    ],
    detour: { note: '시간을 잘못 알아들어서 조금 늦었어요.', turns: [
      { k: 'see', who: '직원', q: { s: ['영화', '시작', '빨리'], ko: '영화가 벌써 시작했어요. 서두르세요.' },
        opts: [{ ko: '영화가 벌써 시작했어요. 서두르세요.', ok: 1 }, { ko: '영화가 벌써 끝났어요. 집에 가세요.', s: ['영화', '끝', '집', '가다'] }, { ko: '영화가 곧 시작해요. 기다리세요.', s: ['영화', '시작', '기다리다'] }] }] }
  };
  const spotW = { beach: ['바다', '바다'], hike: ['산', '산'], gallery: ['그림', '그림'], farm: ['농장', '농장'], fishing: ['낚시', '낚시'], heritage: ['역사', '역사 이야기'] }[c.spot], foodW = (X.order || []).includes('restaurant') ? menu : '케이크';
  S.train = {
    id: 'train', title: '기차', goal: `${jo(M.w || '옆자리 사람', '과')} 이야기하기 · ${d} 여행 · 할머니 선물은 ${gw}`,
    turns: [
      M.w
        ? { k: 'pick', who: M.mate, q: { s: ['여행', '무엇', '좋다'], ko: '여행에서 뭐가 좋았어요?' },
            opts: [{ s: [spotW[0], '좋다'], ko: `${jo(spotW[1], '이')} 좋았어요.`, re: re(['나', '생각', '같다'], '저도 생각이 같아요.', '창밖을 보며 오늘 이야기를 나눴어요.') }, { s: [foodW, '맛있다'], ko: `${jo(foodW, '이')} 맛있었어요.`, re: re(['맞다', '다시', '먹다'], '맞아요. 또 먹고 싶어요.', '먹은 이야기를 하니 또 배가 고파졌어요.') }] }
        : { k: 'say', who: M.mate || '옆자리 사람', q: { s: ['여행', '오다'], ko: '여행 오셨어요?' },
        opts: [{ s: ['맞다', d, '여행'], ko: `네, ${d}에 여행 왔어요.`, ok: 1 }, { s: ['아니요', '학교', '가다'], ko: '아니요, 학교에 가요.', re: weekend ? re(['오늘', '학교', '쉬다'], '오늘은 학교가 쉬는 날이에요.', `사실은 ${d}에 다녀오는 길이라고 웃으며 말했어요.`) : re(['학교', '어디', '있다'], '학교가 어디 있어요?', `사실은 ${d}에 다녀오는 길이라고 웃으며 말했어요.`) }, { s: ['아니요', '회사', '가다'], ko: '아니요, 회사에 가요.', re: re(['회사', '바쁘다', '피곤하다'], '회사가 바빠서 피곤하겠어요.', `사실은 ${d}에 다녀오는 길이라고 웃으며 말했어요.`) }] },
      { k: 'say', who: M.mate || '옆자리 사람', q: { s: ['무엇', '사다'], ko: '뭘 샀어요?' },
        opts: [{ s: ['할머니', '선물', gw], ko: `할머니 선물로 ${jo(gw, '을')} 샀어요.`, ok: 1 },
          ...['꽃', c.fruit, '우산', '케이크'].filter(w => w !== gw).slice(0, 2).map(w => ({ s: ['할머니', '선물', w], ko: `할머니 선물로 ${jo(w, '을')} 샀어요.`, re: re(['가방', '안', gw, '있다'], `가방 안에 ${jo(gw, '이')} 있는데요?`, `가방을 열어 보니 할머니 선물은 ${jo(gw, '이에요')}.`) }))] },
      { k: 'see', who: M.mate || '옆자리 사람', q: { s: ['할머니', '좋다'], ko: '할머니가 좋아하시겠어요.' },
        opts: [{ ko: '할머니가 좋아하시겠어요.', ok: 1 }, { ko: '할머니가 슬퍼하시겠어요.', s: ['할머니', '슬프다'] }, { ko: '친구가 좋아하겠어요.', s: ['친구', '좋다'] }] },
      X.ev.includes('wallet')
        ? { k: 'see', who: M.mate || '옆자리 사람', q: { s: ['지갑', '찾다', '좋다'], ko: '지갑을 찾아서 다행이에요.' },
            opts: [{ ko: '지갑을 찾아서 다행이에요.', ok: 1 }, { ko: '휴대폰을 찾아서 다행이에요.', s: ['휴대폰', '찾다', '좋다'] }, { ko: '지갑이 없어서 걱정이에요.', s: ['지갑', '없다', '걱정'] }] }
        : X.ev.includes('cold')
          ? { k: 'see', who: M.mate || '옆자리 사람', q: { s: ['감기', '괜찮다'], ko: '감기는 좀 괜찮아요?' },
              opts: [{ ko: '감기는 좀 괜찮아요?', ok: 1 }, { ko: '머리는 좀 괜찮아요?', s: ['머리', '괜찮다'] }, { ko: '감기에 걸렸어요?', s: ['감기', '있다'] }] }
          : X.ev.includes('hurt')
          ? { k: 'see', who: M.mate || '옆자리 사람', q: { s: ['다리', '괜찮다'], ko: '다리는 좀 괜찮아요?' },
              opts: [{ ko: '다리는 좀 괜찮아요?', ok: 1 }, { ko: '손은 좀 괜찮아요?', s: ['손', '괜찮다'] }, { ko: '다리를 다쳤어요?', s: ['다리', '다치다'] }] }
          : { k: 'see', who: M.mate || '옆자리 사람', q: { s: ['여행', '좋다'], ko: '여행이 즐거웠겠어요.' },
              opts: [{ ko: '여행이 즐거웠겠어요.', ok: 1 }, { ko: '여행이 힘들었겠어요.', s: ['여행', '피곤하다'] }, { ko: '공부가 즐거웠겠어요.', s: ['공부', '좋다'] }] },
      { k: 'order', who: '나', a: M.w ? { s: ['다음', '함께', '여행', '가다'], ko: '다음에도 함께 여행 가요.' } : { s: ['다음', '여행', '오다'], ko: '다음에 또 여행 올 거예요.' } },
      ...mate('train', M)
    ],
    detour: { note: '자리를 잘못 앉아서 옮겼어요.', turns: [
      { k: 'see', who: M.mate || '옆자리 사람', q: { s: ['의자', '나', '미안합니다'], ko: '미안해요. 제 자리예요.' },
        opts: [{ ko: '미안해요. 제 자리예요.', ok: 1 }, { ko: '괜찮아요. 앉으세요.', s: ['괜찮다', '앉다'] }, { ko: '미안해요. 제 가방이에요.', s: ['가방', '나', '미안합니다'] }] }] }
  };
  S.restaurant = {
    id: 'restaurant', title: '식당', goal: '점심으로 비빔밥 먹기 · 매운 것은 싫어함',
    turns: [
      { k: 'say', who: '요리사', q: { s: ['무엇', '먹다', '원하다'], ko: '무엇을 드실래요?' },
        opts: [['비빔밥', 1], ['냉면', 0, re(['냉면', '시원하다', '맛있다'], '냉면은 시원하고 맛있어요.', '계획을 바꿔 냉면을 먹기로 했어요.')], ['불고기', 0, re(['불고기', '달다', '맛있다'], '불고기는 달고 맛있어요.', '계획을 바꿔 불고기를 먹기로 했어요.')]].map(([w, ok, x]) => ({ s: [w, '주다'], ko: `${w} 주세요.`, ok, re: x, set: ok ? undefined : { menu: w } })) },
      { k: 'say', who: '요리사', q: { s: ['맵다', '괜찮다'], ko: '매운 것 괜찮아요?' },
        opts: [{ s: ['아니요', '맵다', '싫다'], ko: '아니요, 매운 것은 싫어요.', ok: 1 }, { s: ['맞다', '맵다', '좋다'], ko: '네, 매운 것을 좋아해요.', re: re(['고추', '많다', '넣다'], '고추를 많이 넣을게요.', '한 입 먹고 매워서 물을 많이 마셨어요.') }, { s: ['고추장', '많다', '주다'], ko: '고추장을 많이 주세요.', re: re(['정말', '맵다', '조심'], '정말 매워요. 조심하세요.', '한 입 먹고 매워서 물을 많이 마셨어요.') }] },
      { k: 'see', who: '요리사', q: { s: ['물', '직접', '가져오다'], ko: '물은 직접 가져오세요.' },
        opts: [{ ko: '물은 직접 가져오세요.', ok: 1 }, { ko: '밥은 직접 가져오세요.', s: ['밥', '직접', '가져오다'] }, { ko: '물은 제가 드릴게요.', s: ['물', '나', '주다'] }] },
      { k: 'order', who: '나', a: { s: [menu, '정말', '맛있다'], ko: `${jo(menu, '이')} 정말 맛있어요.` } },
      ...mate('restaurant', M)
    ],
    detour: { note: '다른 음식이 나와서 다시 말했어요.', turns: [
      { k: 'see', who: '요리사', q: { s: ['미안합니다', '다시', '만들다'], ko: '미안해요. 다시 만들게요.' },
        opts: [{ ko: '미안해요. 다시 만들게요.', ok: 1 }, { ko: '미안해요. 이제 없어요.', s: ['미안합니다', '없다'] }, { ko: '고마워요. 다시 오세요.', s: ['감사합니다', '다시', '오다'] }] }] }
  };
  S.hospital = {
    id: 'hospital', title: '병원', goal: '다친 다리 보이기 · 길에서 넘어졌어요',
    turns: [
      { k: 'say', who: '간호사', q: { s: ['어디', '아프다'], ko: '어디가 아파요?' },
        opts: [{ s: ['다리', '아프다'], ko: '다리가 아파요.', ok: 1 }, { s: ['어깨', '아프다'], ko: '어깨가 아파요.', re: re(['어깨', '보다', '괜찮다'], '어깨는 괜찮아 보여요.', '걷는 모습을 보고 다친 다리를 찾아냈어요.') }, { s: ['머리', '아프다'], ko: '머리가 아파요.', re: re(['머리', '보다', '괜찮다'], '머리는 괜찮아 보여요.', '걷는 모습을 보고 다친 다리를 찾아냈어요.') }] },
      { k: 'say', who: '간호사', q: { s: ['왜', '다치다'], ko: '왜 다쳤어요?' },
        opts: [{ s: ['길', '넘어지다'], ko: '길에서 넘어졌어요.', ok: 1 }, { s: ['계단', '넘어지다'], ko: '계단에서 넘어졌어요.', re: re(['계단', '위험', '조심'], '계단은 위험해요. 조심하세요.', '생각해 보니 길에서 넘어졌다고 다시 말했어요.') }, { s: ['운동', '다치다'], ko: '운동하다가 다쳤어요.', re: re(['운동', '잠깐', '쉬다'], '운동은 잠깐 쉬세요.', '생각해 보니 길에서 넘어졌다고 다시 말했어요.') }] },
      { k: 'see', who: '간호사', q: { s: ['뼈', '괜찮다', '붕대', '필요하다'], ko: '뼈는 괜찮아요. 붕대가 필요해요.' },
        opts: [{ ko: '뼈는 괜찮아요. 붕대가 필요해요.', ok: 1 }, { ko: '뼈는 괜찮아요. 주사가 필요해요.', s: ['뼈', '괜찮다', '주사', '필요하다'] }, { ko: '뼈를 다쳤어요. 수술이 필요해요.', s: ['뼈', '다치다', '수술', '필요하다'] }] },
      { k: 'order', who: '나', a: { s: ['다리', '괜찮다', '감사합니다'], ko: '다리가 괜찮아졌어요. 감사합니다.' } }
    ],
    after: '붕대를 감고 천천히 걷기로 했어요.',
    detour: { note: '다른 진료실에 잘못 들어갔어요.', turns: [
      { k: 'see', who: '간호사', q: { s: ['이름', '쓰다', '기다리다'], ko: '이름을 쓰고 기다리세요.' },
        opts: [{ ko: '이름을 쓰고 기다리세요.', ok: 1 }, { ko: '이름을 말하고 기다리세요.', s: ['이름', '말하다', '기다리다'] }, { ko: '이름을 쓰고 들어가세요.', s: ['이름', '쓰다', '들어가다'] }] }] }
  };
  /* ----- 도시마다 하나씩 있는 곳 ----- */
  S.beach = {
    id: 'beach', title: '해수욕장', goal: '모래에서 놀기 · 수영은 안 함',
    turns: [
      { k: 'say', who: '안전 요원', q: { s: ['무엇', '원하다'], ko: '무엇을 하고 싶어요?' },
        opts: [{ s: ['모래', '놀다', '원하다'], ko: '모래에서 놀고 싶어요.', ok: 1 }, { s: ['수영', '원하다'], ko: '수영하고 싶어요.', re: re(['오늘', '수영', '안되다'], '오늘은 수영하면 안 돼요.', '수영은 다음에 하고 모래에서 놀기로 했어요.') }, { s: ['낚시', '원하다'], ko: '낚시하고 싶어요.', re: re(['낚시', '항구', '가다'], '낚시는 항구로 가세요.', '항구는 멀어서 모래에서 놀기로 했어요.') }] },
      { k: 'see', who: '안전 요원', q: { s: ['파도', '높다', '위험'], ko: '파도가 높아서 위험해요.' },
        opts: [{ ko: '파도가 높아서 위험해요.', ok: 1 }, { ko: '파도가 낮아서 안전해요.', s: ['파도', '낮다', '안전'] }, { ko: '바람이 많아서 위험해요.', s: ['바람', '많다', '위험'] }] },
      X.weather === 'sun'
        ? { k: 'see', who: '안전 요원', q: { s: ['신발', '벗다', '들어가다'], ko: '신발을 벗고 들어가세요.' },
            opts: [{ ko: '신발을 벗고 들어가세요.', ok: 1 }, { ko: '양말을 벗고 들어가세요.', s: ['양말', '벗다', '들어가다'] }, { ko: '신발을 벗고 기다리세요.', s: ['신발', '벗다', '기다리다'] }] }
        : { k: 'see', who: '안전 요원', q: { s: ['바다', '바람', '춥다'], ko: '바닷바람이 추워요.' },
            opts: [{ ko: '바닷바람이 추워요.', ok: 1 }, { ko: '바닷바람이 시원해요.', s: ['바다', '바람', '시원하다'] }, { ko: '산바람이 추워요.', s: ['산', '바람', '춥다'] }] },
      { k: 'order', who: '나', a: { s: ['바다', '예쁘다', '사진', '원하다'], ko: '바다가 예뻐서 사진을 찍고 싶어요.' } }
    ],
    detour: { note: '파도를 피해서 조금 돌아갔어요.', turns: [
      { k: 'see', who: '안전 요원', q: { s: ['오른쪽', '길', '가다'], ko: '오른쪽 길로 가세요.' },
        opts: [{ ko: '오른쪽 길로 가세요.', ok: 1 }, { ko: '왼쪽 길로 가세요.', s: ['왼쪽', '길', '가다'] }, { ko: '오른쪽 길에서 기다리세요.', s: ['오른쪽', '길', '기다리다'] }] }] }
  };
  S.hike = {
    id: 'hike', title: '등산', goal: '산에 천천히 오르기 · 등산은 처음',
    turns: [
      { k: 'say', who: '등산객', q: { s: ['등산', '처음'], ko: '등산은 처음이에요?' },
        opts: [{ s: ['맞다', '처음'], ko: '네, 처음이에요.', ok: 1 }, { s: ['아니요', '자주', '가다'], ko: '아니요, 자주 가요.', re: re(['정말', '용감하다', '훌륭하다'], '정말 용감하고 훌륭해요.', '칭찬은 받았지만 금방 숨이 찼어요. 사실 처음이라고 말했어요.') }, { s: ['아니요', '매일', '운동'], ko: '아니요, 매일 운동해요.', re: re(['건강', '부럽다'], '건강해서 부러워요.', '칭찬은 받았지만 금방 숨이 찼어요. 사실 처음이라고 말했어요.') }] },
      { k: 'see', who: '등산객', q: { s: ['길', '미끄럽다', '조심'], ko: '길이 미끄러워요. 조심하세요.' },
        opts: [{ ko: '길이 미끄러워요. 조심하세요.', ok: 1 }, { ko: '돌이 미끄러워요. 조심하세요.', s: ['돌', '미끄럽다', '조심'] }, { ko: '길이 멀어요. 쉬세요.', s: ['길', '멀다', '쉬다'] }] },
      { k: 'see', who: '등산객', q: { s: ['물', '준비', '있다'], ko: '물은 준비했어요?' },
        opts: [{ ko: '물은 준비했어요?', ok: 1 }, { ko: '옷은 준비했어요?', s: ['옷', '준비', '있다'] }, { ko: '물이 필요해요?', s: ['물', '필요하다'] }] },
      { k: 'order', who: '나', a: { s: ['산', '높다', '좋다'], ko: '산이 높아서 좋아요.' } }
    ],
    detour: { note: '길을 잘못 들어서 다시 내려왔어요.', turns: [
      { k: 'see', who: '등산객', q: { s: ['길', '다르다', '왼쪽', '가다'], ko: '그 길이 아니에요. 왼쪽으로 가세요.' },
        opts: [{ ko: '그 길이 아니에요. 왼쪽으로 가세요.', ok: 1 }, { ko: '그 길이 아니에요. 오른쪽으로 가세요.', s: ['길', '다르다', '오른쪽', '가다'] }, { ko: '그 길이 맞아요. 왼쪽으로 가세요.', s: ['길', '맞다', '왼쪽', '가다'] }] }] }
  };
  S.gallery = {
    id: 'gallery', title: '미술관', goal: '꽃 그림 보기',
    turns: [
      { k: 'say', who: '화가', q: { s: ['무엇', '그림', '보다', '원하다'], ko: '무슨 그림을 보고 싶어요?' },
        opts: [{ s: ['꽃', '그림'], ko: '꽃 그림이요.', ok: 1 }, { s: ['바다', '그림'], ko: '바다 그림이요.', re: re(['바다', '그림', '오른쪽', '있다'], '바다 그림은 오른쪽에 있어요.', '바다 그림을 먼저 보고, 옆에 걸린 꽃 그림도 봤어요.') }, { s: ['사람', '그림'], ko: '사람 그림이요.', re: re(['사람', '그림', '왼쪽', '있다'], '사람 그림은 왼쪽에 있어요.', '사람 그림을 먼저 보고, 옆에 걸린 꽃 그림도 봤어요.') }] },
      { k: 'see', who: '화가', q: { s: ['그림', '사진', '안되다'], ko: '그림 사진은 안 돼요.' },
        opts: [{ ko: '그림 사진은 안 돼요.', ok: 1 }, { ko: '그림 사진은 괜찮아요.', s: ['그림', '사진', '괜찮다'] }, { ko: '커피는 안 돼요.', s: ['커피', '안되다'] }] },
      { k: 'see', who: '화가', q: { s: ['그림', '일주일', '만들다'], ko: '이 그림은 일주일 동안 만들었어요.' },
        opts: [{ ko: '이 그림은 일주일 동안 만들었어요.', ok: 1 }, { ko: '이 그림은 어제 만들었어요.', s: ['그림', '어제', '만들다'] }, { ko: '이 그림은 일주일 동안 팔아요.', s: ['그림', '일주일', '팔다'] }] },
      { k: 'order', who: '나', a: { s: ['그림', '색깔', '예쁘다'], ko: '그림 색깔이 예뻐요.' } }
    ],
    detour: { note: '다른 방으로 잘못 들어갔어요.', turns: [
      { k: 'see', who: '화가', q: { s: ['꽃', '그림', '안', '있다'], ko: '꽃 그림은 안에 있어요.' },
        opts: [{ ko: '꽃 그림은 안에 있어요.', ok: 1 }, { ko: '꽃 그림은 바깥에 있어요.', s: ['꽃', '그림', '바깥', '있다'] }, { ko: '꽃 그림은 없어요.', s: ['꽃', '그림', '없다'] }] }] }
  };
  S.farm = {
    id: 'farm', title: '농장', goal: '고구마 농사 돕기 · 농사는 처음',
    turns: [
      { k: 'say', who: '농부', q: { s: ['농사', '경험', '있다'], ko: '농사지어 본 적 있어요?' },
        opts: [{ s: ['아니요', '처음'], ko: '아니요, 처음이에요.', ok: 1 }, { s: ['맞다', '매일', '농사'], ko: '네, 매일 농사지어요.', re: re(['농부', '같다', '반갑다'], '저와 같은 농부네요. 반가워요.', '호미를 거꾸로 잡아서 처음인 것을 들켰어요.') }, { s: ['맞다', '작년', '농사'], ko: '네, 작년에 농사지었어요.', re: re(['작년', '무엇', '심다'], '작년에 무엇을 심었어요?', '대답을 못 해서 처음인 것을 들켰어요.') }] },
      { k: 'see', who: '농부', q: { s: ['고구마', '땅', '안', '있다'], ko: '고구마는 땅 안에 있어요.' },
        opts: [{ ko: '고구마는 땅 안에 있어요.', ok: 1 }, { ko: '감자는 땅 안에 있어요.', s: ['감자', '땅', '안', '있다'] }, { ko: '고구마는 상자 안에 있어요.', s: ['고구마', '상자', '안', '있다'] }] },
      { k: 'see', who: '농부', q: { s: ['고구마', '크다', '상자', '넣다'], ko: '큰 고구마는 상자에 넣으세요.' },
        opts: [{ ko: '큰 고구마는 상자에 넣으세요.', ok: 1 }, { ko: '작은 고구마는 상자에 넣으세요.', s: ['고구마', '작다', '상자', '넣다'] }, { ko: '큰 고구마는 봉투에 넣으세요.', s: ['고구마', '크다', '봉투', '넣다'] }] },
      { k: 'order', who: '나', a: { s: ['고구마', '굽다', '먹다', '맛있다'], ko: '고구마를 구워 먹으니 맛있어요.' } }
    ],
    detour: { note: '밭을 잘못 찾아갔어요.', turns: [
      { k: 'see', who: '농부', q: { s: ['밭', '오른쪽', '있다'], ko: '밭은 오른쪽에 있어요.' },
        opts: [{ ko: '밭은 오른쪽에 있어요.', ok: 1 }, { ko: '밭은 왼쪽에 있어요.', s: ['밭', '왼쪽', '있다'] }, { ko: '집은 오른쪽에 있어요.', s: ['집', '오른쪽', '있다'] }] }] }
  };
  S.fishing = {
    id: 'fishing', title: '낚시터', goal: '호수에서 낚시하기 · 잡은 물고기는 호수로 보내기',
    turns: [
      { k: 'say', who: '어부', q: { s: ['물고기', '먹다', '원하다'], ko: '물고기를 잡으면 먹을 거예요?' },
        opts: [{ s: ['아니요', '호수', '보내다'], ko: '아니요, 호수로 보낼 거예요.', ok: 1 }, { s: ['맞다', '굽다', '먹다'], ko: '네, 구워 먹을 거예요.', re: re(['불', '위험', '안되다'], '불은 위험해서 안 돼요.', '굽지 않고 호수로 보내기로 했어요.') }, { s: ['시장', '팔다'], ko: '시장에서 팔 거예요.', re: re(['물고기', '팔다', '안되다'], '물고기를 팔면 안 돼요.', '팔지 않고 호수로 보내기로 했어요.') }] },
      { k: 'see', who: '어부', q: { s: ['조용하다', '기다리다'], ko: '조용히 기다리세요.' },
        opts: [{ ko: '조용히 기다리세요.', ok: 1 }, { ko: '조용히 걸으세요.', s: ['조용하다', '걷다'] }, { ko: '앉아서 기다리세요.', s: ['앉다', '기다리다'] }] },
      { k: 'see', who: '어부', q: { s: ['물고기', '크다', '축하'], ko: '물고기가 크네요. 축하해요.' },
        opts: [{ ko: '물고기가 크네요. 축하해요.', ok: 1 }, { ko: '물고기가 작네요. 괜찮아요.', s: ['물고기', '작다', '괜찮다'] }, { ko: '큰 물고기가 도망갔어요.', s: ['물고기', '크다', '도망'] }] },
      { k: 'order', who: '나', a: { s: ['호수', '조용하다', '좋다'], ko: '호수가 조용해서 좋아요.' } }
    ],
    detour: { note: '낚시하면 안 되는 곳으로 갔어요.', turns: [
      { k: 'see', who: '어부', q: { s: ['낚시', '안되다', '위험'], ko: '낚시하면 안 돼요. 위험해요.' },
        opts: [{ ko: '낚시하면 안 돼요. 위험해요.', ok: 1 }, { ko: '낚시해도 괜찮아요. 안전해요.', s: ['낚시', '괜찮다', '안전'] }, { ko: '수영하면 안 돼요. 위험해요.', s: ['수영', '안되다', '위험'] }] }] }
  };
  S.heritage = {
    id: 'heritage', title: '유적지', goal: '신라 유적지 구경하기 · 역사를 좋아함',
    turns: [
      { k: 'say', who: '안내원', q: { s: ['역사', '좋다'], ko: '역사를 좋아해요?' },
        opts: [{ s: ['맞다', '역사', '좋다'], ko: '네, 역사를 좋아해요.', ok: 1 }, { s: ['아니요', '운동', '좋다'], ko: '아니요, 운동을 좋아해요.', re: re(['옛날', '사람', '씨름', '좋다'], '옛날 사람은 씨름을 좋아했어요.', '씨름 이야기를 듣다 보니 역사도 재미있어졌어요.') }, { s: ['아니요', '영화', '좋다'], ko: '아니요, 영화를 좋아해요.', re: re(['역사', '영화', '많다'], '역사 영화도 많아요.', '영화 이야기를 듣다 보니 역사도 재미있어졌어요.') }] },
      { k: 'see', who: '안내원', q: { s: ['옛날', '신라', '왕', '집'], ko: '옛날 신라 왕의 집이에요.' },
        opts: [{ ko: '옛날 신라 왕의 집이에요.', ok: 1 }, { ko: '옛날 백제 왕의 집이에요.', s: ['옛날', '백제', '왕', '집'] }, { ko: '옛날 신라 장군의 집이에요.', s: ['옛날', '신라', '장군', '집'] }] },
      { k: 'see', who: '안내원', q: { s: ['국보', '소중하다', '조심'], ko: '소중한 국보예요. 조심하세요.' },
        opts: [{ ko: '소중한 국보예요. 조심하세요.', ok: 1 }, { ko: '소중한 그림이에요. 조심하세요.', s: ['그림', '소중하다', '조심'] }, { ko: '소중한 국보예요. 사진은 안 돼요.', s: ['국보', '소중하다', '사진', '안되다'] }] },
      { k: 'order', who: '나', a: { s: ['신라', '역사', '배우다', '좋다'], ko: '신라 역사를 배워서 좋아요.' } }
    ],
    detour: { note: '설명을 잘못 알아들어서 다시 들었어요.', turns: [
      { k: 'see', who: '안내원', q: { s: ['다시', '설명', '주다'], ko: '다시 설명해 드릴게요.' },
        opts: [{ ko: '다시 설명해 드릴게요.', ok: 1 }, { ko: '다시 사진을 드릴게요.', s: ['다시', '사진', '주다'] }, { ko: '나중에 설명해 드릴게요.', s: ['나중', '설명', '주다'] }] }] }
  };
  S[c.spot].turns = S[c.spot].turns.concat(mate('spot', M));
  /* 나중에 오기로 한 사람은 밥 먹는 곳에서 만납니다. */
  if (X.late && M.mate) {
    const come = { k: 'see', who: M.mate, q: { s: ['미안합니다', '지금', '도착'], ko: '미안해요. 지금 도착했어요.' }, opts: [{ ko: '미안해요. 지금 도착했어요.', ok: 1 }, { ko: '미안해요. 내일 도착해요.', s: ['미안합니다', '내일', '도착'] }, { ko: '미안해요. 아직 버스예요.', s: ['미안합니다', '아직', '버스'] }] };
    ['bakery', 'restaurant'].forEach(id => { S[id].turns.unshift(come); });
  }
  return S;
}
/* 숫자 보기 2개(정답과 다른 수) */
function trNums(X, ans, pool) {
  pool = pool || [1, 2, 3, 4, 5];
  return rShuffle(X.r, pool.filter(n => n !== ans)).slice(0, 2);
}
/* 여행 하나 만들기: 날씨, 일어나는 일(지갑, 감기, 다침)을 정하고 장면 차례를 만듭니다. city 를 주면 그 도시로 갑니다.
   밥은 빵집과 식당 가운데 한 곳에서 먹고, 일이 하나만 생긴 날에는 저녁에 극장에 갑니다(장면은 늘 8개).
   who, day 는 고른 일정. late 는 나중에 오기로 한 사람, menu 는 바꾼 음식, mate 와 spot 은 함께 간 사람의 부탁을 들어줬는지. */
function trMake(seed, city, who, day) {
  const r = playRng(seed >>> 0);
  const X = {
    r, seed,
    city: TR_CITIES.find(c => c.id === city) || rPick(r, TR_CITIES),
    weather: rPick(r, ['sun', 'sun', 'rain', 'snow']),
    ev: rPick(r, [['wallet'], ['cold'], ['hurt'], ['wallet', 'cold'], ['wallet', 'hurt']]),
    hours: rPick(r, [1, 2, 3]), room: rPick(r, [2, 3, 5, 7]), movie: rPick(r, [2, 3]),
    lostAt: '', gift: '', umbrella: 0,
    who: TR_WITH[who] ? who : 'solo', day: TR_DAYS[day] ? day : '수요일', late: '', menu: '', mate: 0, spot: 0
  };
  const food = rPick(r, ['bakery', 'restaurant']);
  X.lostAt = rPick(r, ['버스', '시장', food === 'bakery' ? '빵집' : '식당']);
  X.order = ['terminal', 'hotel', 'market', food, X.city.spot];
  if (X.ev.includes('cold')) X.order.push('pharmacy');
  if (X.ev.includes('hurt')) X.order.push('hospital');
  if (X.ev.includes('wallet')) X.order.push('police');
  if (X.ev.length < 2) X.order.push('theater');
  X.order.push('train');
  return X;
}
/* 장면 하나의 턴 목록. 'later' 턴은 앞에서 고른 것에 맞춰 이때 만듭니다. */
function trTurns(X, id) {
  const sc = trScenes(X)[id];
  return { sc, turns: sc.turns.map(t => (t.k === 'later' ? t.make(X) : t)) };
}
/* 턴의 보기 섞기: 정답 자리가 한쪽으로 쏠리지 않게 무작위로 둡니다. */
function trOpts(X, t) {
  const o = (t.opts || []).map(x => Object.assign({}, x, { s: x.s || (t.q && t.q.s) }));
  return rShuffle(X.r, o);
}
/* 턴 검사: 정답이 꼭 하나(pick 은 모두 맞음), 보기 글·수어가 서로 다름, 낱말이 앱에 있음 */
function trCheck(t, byW) {
  const errs = [];
  const words = [];
  if (t.q) words.push(...t.q.s);
  if (t.a) words.push(...t.a.s);
  (t.opts || []).forEach(o => { words.push(...(o.s || [])); if (o.re) words.push(...o.re.s); if ((t.k === 'say' && !o.ok && !(o.re && o.re.ko && o.re.note)) || (o.ok && o.re)) errs.push('되받는 말이 없거나 정답에 있음: ' + o.ko); });
  if (byW) { const miss = words.filter(w => !byW[w]); if (miss.length) errs.push('앱에 없는 낱말: ' + [...new Set(miss)].join(', ')); }
  if (t.k === 'see' || t.k === 'say') {
    const oks = t.opts.filter(o => o.ok).length;
    if (oks !== 1) errs.push('정답 수: ' + oks + ' (' + (t.q && t.q.ko) + ')');
    if (t.opts.length !== 3) errs.push('보기 수: ' + t.opts.length);
    const ks = new Set(t.opts.map(o => o.ko)); if (ks.size !== t.opts.length) errs.push('보기 글 겹침: ' + t.q.ko);
    const key = o => (o.s || t.q.s).map(w => (byW && byW[w] ? byW[w].v : w)).join('|');
    const ss = new Set(t.opts.map(key)); if (ss.size !== t.opts.length) errs.push('보기 수어 겹침: ' + t.q.ko);
  }
  if (t.k === 'pick' && t.opts.some(o => o.ok)) errs.push('고르기 턴에 정답 표시');
  if (t.k === 'order' && (!t.a || t.a.s.length < 3)) errs.push('어순 낱말이 3개보다 적음');
  return errs;
}
/* 뜻 보기 3개를 섞어서 돌려줍니다. */
function mxOptions(c, r) { return rShuffle(r || Math.random, [{ ko: c.ko, s: c.s, ok: 1 }].concat((c.alts || []).slice(0, 2).map(a => ({ ko: a.ko, s: a.s, ok: 0 })))); }
