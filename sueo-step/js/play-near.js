'use strict';
/* 닮은 수어 찾기: 헷갈리는 수어 둘을 나란히 보고 어느 쪽인지 맞힙니다.
   짝과 다른 점은 국립국어원 한국수어사전의 수형 설명을 읽고 쉬운 말로 적은 것입니다. 원래 설명은 답을 고른 뒤에 그대로 보여 줍니다.
   같은 영상이거나 사전에 같은 수어로 실린 낱말은 넣지 않습니다(tools/playcheck.js 가 확인). */
const NR = {
  N: 8,
  KINDS: { shape: '손 모양', pos: '손의 자리', move: '움직임', dir: '손 방향', part: '앞뒤 동작' },
  ASK: { shape: '손 모양이 달라요', pos: '손의 자리가 달라요', move: '움직임이 달라요', dir: '손 방향이 달라요', part: '앞이나 뒤에 붙는 동작이 달라요' },
  /* [낱말, 낱말, 다른 점, 난이도 1~3, 첫 낱말 설명, 둘째 낱말 설명] */
  PAIRS: [
    ['아버지', '어머니', 'shape', 1, '엄지를 세워요', '새끼손가락을 세워요'],
    ['할아버지', '할머니', 'shape', 1, '마지막에 엄지를 세워요', '마지막에 새끼손가락을 세워요'],
    ['여자', '산', 'shape', 1, '새끼손가락을 세워요', '가운뎃손가락을 세워요'],
    ['아들', '딸', 'shape', 1, '엄지로 배를 쓸어내려요', '새끼손가락으로 배를 쓸어내려요'],
    ['내일', '모레', 'shape', 1, '검지 하나만 펴요', '검지와 가운뎃손가락을 펴요'],
    ['어제', '그저께', 'shape', 1, '검지 하나만 펴요', '검지와 가운뎃손가락을 펴요'],
    ['1월', '2월', 'shape', 1, '왼손 손가락 하나를 펴요', '왼손 손가락 두 개를 펴요'],
    ['2월', '3월', 'shape', 1, '왼손 손가락 두 개를 펴요', '왼손 손가락 세 개를 펴요'],
    ['3월', '4월', 'shape', 2, '왼손 손가락 세 개를 펴요', '왼손 손가락 네 개를 펴요'],
    ['6월', '8월', 'shape', 3, '왼손은 엄지와 검지만 펴요', '왼손은 새끼손가락만 접어요'],
    ['2월', '12월', 'shape', 3, '왼손 검지를 곧게 펴요', '왼손 검지를 반쯤 구부려요'],
    ['먹다', '마시다', 'shape', 1, '손을 펴서 입으로 올려요', '손을 둥글게 쥐고 입으로 기울여요'],
    ['아버지', '부모', 'shape', 2, '엄지만 세워요', '엄지와 새끼손가락을 함께 세워요'],
    ['형', '오빠', 'shape', 2, '두 손 모두 가운뎃손가락을 세워요', '왼손은 새끼손가락을 세워요'],
    ['누나', '언니', 'shape', 2, '왼손은 가운뎃손가락을 세워요', '두 손 모두 새끼손가락을 세워요'],
    ['괜찮다', '핀란드', 'shape', 2, '새끼손가락을 턱에 대요', '구부린 검지를 턱에 대요'],
    ['예쁘다', '어렵다', 'shape', 2, '검지 끝을 볼에 대고 돌려요', '주먹을 볼에 대고 돌려요'],
    ['웃다', '독일', 'shape', 2, '주먹으로 턱을 두드려요', '엄지와 새끼손가락을 편 채 두드려요'],
    ['달다', '맵다', 'shape', 2, '손을 펴서 입 앞에서 돌려요', '손가락을 구부려 입 앞에서 돌려요'],
    ['맵다', '곰', 'shape', 2, '손가락을 구부려 돌려요', '주먹을 쥐고 돌려요'],
    ['코', '입', 'pos', 1, '검지를 코에 대요', '검지로 입 둘레를 돌려요'],
    ['좋다', '과자', 'pos', 1, '주먹을 코에 대요', '주먹으로 볼을 두드려요'],
    ['말하다', '듣다', 'pos', 1, '검지를 입에서 앞으로 내밀어요', '검지를 귀 옆에서 움직여요'],
    ['좋다', '성적', 'pos', 2, '주먹을 코에 대요', '주먹을 턱에 대고 움직여요'],
    ['보청기', '레몬', 'pos', 2, '손가락을 귀 뒤에 걸어요', '엄지 끝을 입 옆에 대요'],
    ['왜', '배우다', 'pos', 2, '검지를 관자놀이에 대요', '검지를 코 쪽으로 당겨요'],
    ['농담', '질투', 'pos', 3, '눈 밑을 두드려요', '코에 대고 움직여요'],
    ['혈압', '짜증', 'pos', 3, '귀 뒤에서 오르내려요', '머리 옆에서 오르내려요'],
    ['어제', '내일', 'move', 1, '어깨 뒤로 넘겨요', '앞으로 내밀어요'],
    ['알다', '모르다', 'move', 1, '가슴을 쓸어내려요', '가슴을 스쳐 올려요'],
    ['길다', '짧다', 'move', 1, '두 손을 양옆으로 벌려요', '두 손을 가운데로 모아요'],
    ['싸다', '비싸다', 'move', 1, '손바닥에 빠르게 내려놓아요', '손바닥에서 위로 올려요'],
    ['형', '동생', 'move', 1, '손을 위로 올려요', '손을 아래로 내려요'],
    ['주다', '받다', 'move', 1, '앞으로 내밀어요', '몸 쪽으로 당겨요'],
    ['열다', '닫다', 'move', 1, '맞댄 두 손을 벌려요', '벌린 두 손을 맞대요'],
    ['보다', '찾다', 'move', 1, '눈에서 앞으로 내밀어요', '눈앞에서 엇갈려 돌려요'],
    ['그저께', '모레', 'move', 2, '어깨 뒤로 넘겨요', '앞으로 내밀어요'],
    ['작년', '내년', 'move', 2, '어깨 뒤를 가리켜요', '앞으로 내밀어요'],
    ['코', '나쁘다', 'move', 2, '검지를 코에 대요', '검지로 코끝을 스쳐요'],
    ['초록', '잎', 'move', 2, '볼에서 위로 올려요', '볼에서 떼면서 흔들어요'],
    ['무엇', '높다', 'move', 2, '제자리에서 좌우로 흔들어요', '흔들면서 위로 올려요'],
    ['찾다', '포도', 'move', 2, '눈앞에서 엇갈려 돌려요', '위아래로 엇갈려 흔들어요'],
    ['친구', '친하다', 'move', 2, '두 손을 두 번 맞잡아요', '맞잡은 두 손을 돌려요'],
    ['하양', '노랑', 'move', 3, '이를 가리켜요', '이를 스쳐 내요'],
    ['콧물', '질투', 'move', 3, '코밑에서 아래로 내려요', '코에 대고 위아래로 움직여요'],
    ['생각', '왜', 'move', 3, '관자놀이에 대고 살짝 돌려요', '관자놀이에 대고 궁금한 표정을 지어요'],
    ['겸손', '지루하다', 'move', 3, '코에 대고 고개를 숙여요', '콧등을 쓸어내리며 주먹을 쥐어요'],
    ['결혼', '부부', 'move', 3, '두 손가락을 맞대요', '두 손가락을 댔다 떼기를 되풀이해요'],
    ['오전', '오후', 'move', 3, '이마 앞에서 손을 안으로 당겨요', '이마 앞에서 손을 옆으로 눕혀요'],
    ['서다', '눕다', 'dir', 1, '손바닥 위에 두 손가락을 세워요', '손바닥 위에 두 손가락을 눕혀요'],
    ['연습', '맵다', 'dir', 2, '손바닥이 밖을 향해요', '손끝이 입을 향해요'],
    ['병원', '진찰', 'dir', 2, '왼손 손등이 밖을 향해요', '왼손 손등이 안을 향해요'],
    ['콩', '콩나물', 'part', 1, '턱에 댄 엄지만 움직여요', '뒤에 검지를 세웠다 구부려요'],
    ['약', '약국', 'part', 1, '손바닥만 문질러요', '뒤에 손을 구부려 아래로 내려요'],
    ['일본어', '독일어', 'part', 1, '먼저 볼을 잡았다 놓아요', '먼저 턱을 두 번 두드려요'],
    ['중학교', '고등학교', 'part', 1, '먼저 왼손 손가락에 검지를 대요', '먼저 이마 앞에서 손을 돌려요'],
    ['입원', '퇴원', 'part', 2, '뒤에 두 손가락을 눕혀요', '뒤에 눕힌 두 손가락을 옆으로 내려요'],
    ['종이', '마스크', 'part', 2, '뒤에 두 검지로 네모를 그려요', '뒤에 입 앞에서 네모를 그려요'],
    ['공책', '교과서', 'part', 2, '먼저 이를 가리켜요', '먼저 코를 두 번 가리켜요'],
    ['어디', '학원', 'part', 2, '먼저 검지를 흔들어요', '먼저 검지를 코 쪽으로 당겨요'],
    ['밥', '먹다', 'part', 2, '먼저 손가락을 이에 대요', '입으로 올리기만 해요'],
    ['달다', '꿀', 'part', 2, '입 앞에서 돌리기만 해요', '먼저 볼에 손을 대요'],
    ['초등학교', '중학교', 'part', 3, '먼저 두 손가락 사이에 검지를 끼워요', '먼저 두 손가락 가운데에 검지를 대요']
  ]
};
const nrKey = p => p[0] + '|' + p[1];
function nrRec() {
  const R = playRec();
  if (!R.nr || typeof R.nr !== 'object') R.nr = { n: 0, stars: 0, ok: {} };
  if (!R.nr.ok || typeof R.nr.ok !== 'object') R.nr.ok = {};
  return R.nr;
}
function nrList() { return NR.PAIRS.filter(p => BY_W[p[0]] && BY_W[p[1]]); }
function nrFound() { const ok = nrRec().ok; return nrList().filter(p => ok[nrKey(p)]).length; }
/* 한 판의 짝: 쉬운 것부터. 아직 못 구별한 짝과 배운 낱말이 든 짝을 먼저 고르고, 같은 낱말은 한 판에 한 번만 냅니다. */
function nrDeck() {
  const ok = nrRec().ok, used = new Set(), out = [];
  const score = p => (ok[nrKey(p)] ? 0 : 2) + [p[0], p[1]].filter(w => learned(BY_W[w])).length;
  const pool = shuffle(nrList()).sort((a, b) => score(b) - score(a));
  const take = (n, lv) => pool.forEach(p => { if (n > 0 && (!lv || p[3] === lv) && !used.has(p[0]) && !used.has(p[1])) { n--; used.add(p[0]); used.add(p[1]); out.push(p); } });
  take(3, 1); take(3, 2); take(2, 3); take(NR.N - out.length, 0);
  return out.sort((a, b) => a[3] - b[3]);
}
const Nr = {
  G: null, slow: false,
  busy() { return !!Nr.G && !Nr.G.over; },
  cleanup() { Nr.G = null; },
  menu() {
    Nr.G = null;
    const R = nrRec(), all = nrList();
    const ks = Object.keys(NR.KINDS), of = k => all.map((p, i) => [p, i]).filter(([p]) => p[2] === k);
    if (!ks.includes(Nr.tab)) Nr.tab = ks[0];
    const b = Play.frame('닮은 수어 찾기', `<div class="pg-wrap pm nr-menu">
      <div class="card pg-hero mx-hero">${playPic('g-twins', 'pg-hero-ic', 'arrow-left-right')}<div class="grow"><b class="pg-hero-t one">구별한 짝 ${nrFound()}/${all.length}</b><span class="dim pg-sub">마친 판 ${R.n}번 · 별 ${R.stars}개</span><span class="dim pg-sub nr-sub">둘을 견주어 어느 쪽인지 맞혀요</span></div></div>
      <button class="btn pri wide lg" id="nrGo">${ic('play')}<span class="one">시작하기</span></button>
      <div class="mx-cat"><h3 class="one">닮은 수어 모음</h3><span class="dim one mx-say">누르면 둘을 나란히 봐요</span></div>
      <div class="seg nr-tabs" id="nrTab" role="group" aria-label="무엇이 다른지">${ks.map(k => `<button type="button" data-k="${k}"><span class="one">${NR.KINDS[k]}</span></button>`).join('')}</div>
      <div class="chips" id="nrList"></div>
    </div>`);
    const list = () => {
      $$('#nrTab button', b).forEach(x => { const on = x.dataset.k === Nr.tab; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      $('#nrList', b).innerHTML = of(Nr.tab).map(([p, i]) => `<button class="chip nr-p" data-i="${i}">${R.ok[nrKey(p)] ? ic('check') : ''}<span class="one">${esc(p[0])} · ${esc(p[1])}</span></button>`).join('');
    };
    /* 가장 많은 갈래로 맞춰서, 갈래를 바꿔도 단추 크기가 달라지지 않게 합니다. */
    const cur = Nr.tab; Nr.tab = ks.slice().sort((x, y) => of(y).length - of(x).length)[0]; list(); Play.fit(b); Nr.tab = cur; list();
    $('#nrTab', b).onclick = e => { const x = e.target.closest('button'); if (x) { Nr.tab = x.dataset.k; list(); } };
    $('#nrGo', b).onclick = Nr.start;
    b.addEventListener('click', e => { const x = e.target.closest('.nr-p'); if (x) Nr.compare(all[+x.dataset.i]); });
  },
  start() {
    const deck = nrDeck();
    Nr.G = { deck, i: 0, good: 0, miss: new Set(), over: false, one: Math.floor(Math.random() * 3) };
    Nr.round();
  },
  /* 나란히 놓인 두 칸. words 가 하나면 한 칸만 둡니다. */
  duoHTML(n) { return `<div class="nr-duo n${n}">${Array.from({ length: n }, (_, i) => `<div class="nr-c" data-i="${i}"><div class="pv"></div>${n > 1 ? `<b class="nr-no num">${i + 1}</b>` : ''}</div>`).join('')}</div>`; },
  barHTML() { return `<div class="nr-bar"><div class="seg nr-kind" role="group" aria-label="보는 방법"><button type="button" data-m="video">영상</button><button type="button" data-m="avatar">아바타</button></div><button class="btn sm" type="button" id="nrAgain">${ic('rotate-ccw')}<span class="one">다시 보기</span></button><button class="btn sm" type="button" id="nrSlow">${ic('turtle')}<span class="one">천천히</span></button></div>`; },
  /* 두 칸을 함께 움직이는 단추(영상·아바타, 다시 보기, 천천히). 칸을 더하면 돌려준 add 로 붙입니다. */
  players(b, words) {
    Play.dropPlayer();
    const ps = [], has = w => Avatar.has(BY_W[w]);
    const add = (host, w) => { const p = makePlayer(host, { avatar: true, quiz: true, first: true, slot: ps.length }); ps.push(p); p.slow(Nr.slow); p.play([BY_W[w]]); return p; };
    $$('.nr-c .pv', b).forEach((h, i) => add(h, words[i]));
    Play.player = { destroy() { ps.forEach(p => p.destroy()); } };
    const kind = $('.nr-kind', b), paint = () => {
      const av = S.avView !== false;
      $$('button', kind).forEach(x => { const on = (x.dataset.m === 'avatar') === av; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      $('#nrSlow', b).classList.toggle('on', Nr.slow); $('#nrSlow', b).setAttribute('aria-pressed', String(Nr.slow));
    };
    kind.hidden = !words.every(has);
    kind.onclick = e => { const x = e.target.closest('button'); if (!x) return; S.avView = x.dataset.m === 'avatar'; saveS(); ps.forEach(p => p.mode(S.avView)); paint(); };
    $('#nrAgain', b).onclick = () => ps.forEach(p => p.again());
    $('#nrSlow', b).onclick = () => { Nr.slow = !Nr.slow; ps.forEach(p => p.slow(Nr.slow)); paint(); };
    paint();
    return add;
  },
  /* 답을 고른 뒤 아래에 붙는 설명. 사전의 수형 설명은 고치지 않고 그대로 둡니다. */
  tellHTML(p) {
    const row = i => `<div class="nr-t"><div class="nr-th"><button class="chip" data-id="${esc(BY_W[p[i]].id)}">${esc(p[i])}</button><span>${esc(p[4 + i])}</span></div>${shapeDescHTML(BY_W[p[i]], true)}</div>`;
    return `<div class="card nr-tell"><b class="one">${NR.ASK[p[2]]}</b>${row(0)}${row(1)}</div>`;
  },
  /* 칸에 낱말 이름표를 답니다. */
  tag(c, w, cls) { let t = $('.nr-no', c); if (!t) { t = document.createElement('b'); c.append(t); } t.className = 'nr-no name one'; t.textContent = w; if (cls) c.classList.add(cls); },
  round() {
    const G = Nr.G, p = G.deck[G.i], goal = Math.random() < 0.5 ? 0 : 1, ask = p[goal], other = p[1 - goal];
    /* 세 문제에 한 번은 수어 하나를 보고 낱말을 고릅니다. */
    const single = (G.i + G.one) % 3 === 2, side = Math.random() < 0.5 ? 0 : 1;
    const words = single ? [ask] : side ? [other, ask] : [ask, other], opts = single ? shuffle([ask, other]) : ['1번', '2번'];
    const right = single ? opts.indexOf(ask) : side;
    const b = Play.frame('닮은 수어 찾기', `<div class="nr">
      <p class="ls-kind one">${G.i + 1}/${G.deck.length}</p><h2 class="ls-q">${single ? '이 수어는 어느 쪽일까요?' : `‘${esc(ask)}’ 수어는 몇 번일까요?`}</h2>
      ${Nr.barHTML()}${Nr.duoHTML(words.length)}
    </div>`);
    let done = false;
    const add = Nr.players(b, words);
    const answer = k => {
      if (done) return;
      done = true;
      const ok = k === right, duo = $('.nr-duo', b);
      if (single) {
        const c = document.createElement('div'); c.className = 'nr-c'; c.dataset.i = '1'; c.innerHTML = '<div class="pv"></div>';
        duo.classList.replace('n1', 'n2'); duo.append(c); add($('.pv', c), other);
        Nr.tag($$('.nr-c', duo)[0], ask, ok ? 'ok' : 'bad'); Nr.tag(c, other);
      } else $$('.nr-c', duo).forEach((c, i) => Nr.tag(c, words[i], i === right ? 'ok' : i === k ? 'bad' : ''));
      $('.nr', b).insertAdjacentHTML('beforeend', Nr.tellHTML(p));
      if (ok) { G.good++; nrRec().ok[nrKey(p)] = 1; playMarkOk([ask]); saveP(); } else playMarkBad([ask, other], G.miss);
      buzz(ok);
      duo.classList.add('done');
      const note = w => p.indexOf(w), line = i => `<span><i class="nr-w">${esc(p[i])}</i> ${esc(p[4 + i])}</span>`;
      Play.foot({ state: ok ? 'ok' : 'bad', msg: `<b>${ok ? '맞았어요' : single ? `정답은 ${esc(jo(ask, '이에요'))}` : `정답은 ${right + 1}번이에요`}</b>${(single ? [ask, other] : words).map(w => line(note(w))).join('')}`, btns: [{ label: G.i + 1 < G.deck.length ? '다음' : '결과 보기', cls: 'pri', on: () => { G.i++; if (G.i < G.deck.length) Nr.round(); else Nr.end(); } }] });
    };
    playChipClick(b);
    Play.foot({ btns: opts.map((t, k) => ({ label: t, on: () => answer(k) })) });
  },
  /* 모음에서 고른 짝을 나란히 보기 */
  compare(p) {
    const b = Play.frame('닮은 수어 찾기', `<div class="nr">
      <p class="ls-kind one">${NR.KINDS[p[2]]}</p><h2 class="ls-q">${NR.ASK[p[2]]}</h2>${Nr.barHTML()}${Nr.duoHTML(2)}${Nr.tellHTML(p)}</div>`, { btns: [{ label: '모음으로', cls: 'pri', on: Nr.menu }] });
    $$('.nr-c', b).forEach((c, i) => Nr.tag(c, p[i]));
    Nr.players(b, [p[0], p[1]]);
    playChipClick(b);
  },
  end() {
    const G = Nr.G, R = nrRec(), n = G.deck.length, bad = n - G.good, stars = bad === 0 ? 3 : bad <= 2 ? 2 : bad <= 4 ? 1 : 0;
    G.over = true;
    R.n++; R.stars += stars; Rk.add(stars * RK.STAR); saveP(); studiedToday();
    const miss = [...G.miss].map(id => BY_ID[id]).filter(Boolean).map(it => it.w);
    const b = Play.frame('닮은 수어 찾기', `<div class="pg-wrap">
      <div class="fin pg-fin"><div class="fin-ic">${ic('circle-check')}</div>
      <h2 class="one">${n}문제 가운데 ${G.good}문제 맞혔어요</h2>
      <div class="pg-stars" aria-label="별 ${stars}개">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}">${ic('star')}</i>`).join('')}</div>
      <p class="dim one">구별한 짝 ${nrFound()}/${nrList().length} · 별 ${R.stars}개</p></div>
      ${miss.length ? `<h3 class="sec-h one">복습에 넣은 낱말</h3>${playChips(miss)}` : '<p class="dim pg-note">틀린 짝 없이 모두 구별했어요.</p>'}
    </div>`, { btns: [{ label: '모음 보기', on: Nr.menu }, { label: '한 판 더', cls: 'pri', on: Nr.start }] });
    playChipClick(b);
  }
};
