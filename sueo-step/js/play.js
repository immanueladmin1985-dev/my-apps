'use strict';
/* 놀이 화면: 수어 추리, 여행 이야기. 규칙과 자료는 js/play-logic.js 에 있습니다. 같은 창 안의 #play 화면에서 열립니다.
   수어 막기는 js/play-block.js, 닮은 수어 찾기는 js/play-near.js, 방 탈출은 js/play-escape.js, 손으로 답하기(카메라)는 js/play-hand.js 에 있습니다. */

/* 놀이 그림 이름(img/이름.webp). 입체로 만들어 붓 자국을 입힌 그림입니다. 여기 없는 그림은 글자 카드로 보여 줍니다. */
const PLAY_IMGS = ['g-fast', 'j-clean', 'j-laundry', 'j-cook', 'j-dishes', 'j-sew', 'j-drive', 'j-nurse', 'j-wrap', 'y-mon', 'y-tue', 'y-wed', 'y-thu', 'y-fri', 'y-sat', 'y-sun', 'm-camera', 'm-theme', 'm-star', 'm-guess', 'm-quiz', 'm-write', 'm-rec', 'm-mirror', 'm-spell', 'm-num', 'm-face', 'm-today', 'i-choco', 'i-cup', 'i-cupice', 'i-ice', 'i-honey', 'i-shot', 'i-peanut', 'i-powder', 'i-leek', 'i-pizza', 'i-mushroom', 'i-onion', 'i-shrimp', 'i-corn', 'i-meat', 'i-potato', 'i-chili', 'i-tea', 'd-hot-coffee', 'd-hot-latte', 'd-hot-milk', 'd-hot-tea', 'd-ice-coffee', 'd-ice-latte', 'd-ice-milk', 'd-ice-tea', 'd-hot-coffee-top', 'd-hot-latte-top', 'd-hot-milk-top', 'd-hot-tea-top', 'd-ice-coffee-top', 'd-ice-latte-top', 'd-ice-milk-top', 'd-ice-tea-top', 'sh-pizza', 'f-greentea', 'f-candy', 'f-water', 'f-mandu', 'f-kimchi', 'f-noodle', 'f-bibimbap', 'f-egg', 'f-naengmyeon', 'f-grape', 'f-strawberry', 'f-watermelon', 'f-banana', 'f-tomato', 'f-peach', 'a-dog', 'a-cat', 'a-rabbit', 'a-bird', 'a-rooster', 'a-duck', 'a-squirrel', 'a-pig', 'h-piano', 'h-guitar', 'h-violin', 'h-drum', 'h-soccer', 'h-pingpong', 'h-swim', 'h-dance', 'sh-cafe', 'sh-bunsik', 'sh-fruit', 'g-shop', 'g-escape', 'p-cook', 'p-painter', 'p-reporter', 'p-nurse', 'p-photo', 'p-hair', 'p-singer', 'p-farmer', 'l-kitchen', 'l-library', 'l-salon', 'l-theater', 'l-parking', 'l-bakery', 'l-bookstore', 'l-hotel', 'p-teacher', 'p-student', 'p-doctor', 'p-cop', 'p-friend', 'p-guest', 'p-neighbor', 'p-patient', 'l-home', 'l-school', 'l-church', 'l-bank', 'o-money', 'o-phone', 'o-book', 'o-mobile', 'o-computer', 'o-photo', 'o-medicine', 'o-bag', 'o-ring', 'o-watch', 'o-cake', 'o-painting', 'o-umbrella', 'o-camera', 'o-letter', 'o-flower', 's-terminal', 's-hotel', 's-market', 's-pharmacy', 's-police', 's-train', 'g-mystery', 'g-travel', 'g-block', 'g-twins', 'c-sea', 'c-mtn', 'c-big', 'c-farm', 'c-lake', 'c-gj', 's-restaurant', 's-hospital', 's-beach', 's-hike', 's-gallery', 's-farm', 's-fishing', 's-heritage', 'f-bread', 'f-apple', 'f-milk', 'f-tteok', 'f-chips', 'f-coffee', 'f-ramen', 'f-icecream', 'k-baked', 'k-basket-back', 'k-basket-front', 'k-bowl-bibimbap', 'k-bowl-naengmyeon', 'k-bowl-noodle', 'k-bowl-ramen', 'k-box-back', 'k-box-front', 'k-cheese', 'k-chili', 'k-corn', 'k-dough', 'k-egg', 'k-icecubes', 'k-kimchi', 'k-leek', 'k-meat', 'k-mushroom', 'k-onion', 'k-pack-box', 'k-pack-yes', 'k-potato', 'k-sauce', 'k-shrimp', 'k-spice', 'k-tomato', 'k-tteok', 'k-wrap'];
/* 넓은 배경 그림(img/bg/). 수어 하는 사람 뒤에 깝니다. 여기 없으면 작은 그림을 씁니다. */
const PLAY_BG = ['c-big', 'c-farm', 'c-gj', 'c-lake', 'c-mtn', 'c-sea', 'l-bakery', 'l-theater', 's-beach', 's-farm', 's-fishing', 's-gallery', 's-heritage', 's-hike', 's-hospital', 's-hotel', 's-market', 's-pharmacy', 's-police', 's-restaurant', 's-terminal', 's-train', 'sh-bunsik', 'sh-cafe', 'sh-fruit', 'sh-pizza'];
const playBg = key => (PLAY_BG.includes(key) ? `img/bg/${key}.webp` : PLAY_IMGS.includes(key) ? `img/${key}.webp` : '');
/* 메뉴 줄 앞의 그림 */
const actPic = (key, icn) => (PLAY_IMGS.includes(key) ? `<img class="act-pic" src="img/${key}.webp" alt="" width="52" height="52" decoding="async">` : `<span class="act-ic">${ic(icn)}</span>`);
/* 요일 그림: 달, 불, 물, 나무, 금, 새싹, 해 */
const DAY_PIC = { 월: 'y-mon', 화: 'y-tue', 수: 'y-wed', 목: 'y-thu', 금: 'y-fri', 토: 'y-sat', 일: 'y-sun' };
function playPic(key, cls, fallbackIc) {
  if (key && PLAY_IMGS.includes(key)) return `<img class="${cls}" src="img/${key}.webp" alt="" width="128" height="128" loading="lazy" decoding="async">`;
  return `<span class="${cls} pg-ph">${ic(fallbackIc || 'square-play')}</span>`;
}
function playRec() {
  if (!P.play || typeof P.play !== 'object') P.play = {};
  const R = P.play;
  if (!R.mx || typeof R.mx !== 'object') R.mx = { n: 0, stars: 0, daily: {} };
  if (!R.mx.daily || typeof R.mx.daily !== 'object') R.mx.daily = {};
  if (!R.tr || typeof R.tr !== 'object') R.tr = { n: 0, cities: {} };
  if (!R.tr.cities || typeof R.tr.cities !== 'object') R.tr.cities = {};
  return R;
}
const MX_RANKS = [[0, '견습 탐정'], [10, '탐정'], [30, '베테랑 탐정'], [60, '명탐정']];
function mxRank(stars) { let r = MX_RANKS[0][1]; MX_RANKS.forEach(([n, t]) => { if (stars >= n) r = t; }); return r; }
function mxNextRank(stars) { const x = MX_RANKS.find(([n]) => n > stars); return x ? `${x[1]}까지 별 ${x[0] - stars}개` : '가장 높은 등급이에요'; }

/* 낱말 기록: 맞히면 이미 배운 낱말만 올려 주고, 틀리면 그 낱말을 오늘 복습에 넣습니다. */
function playMarkOk(words) { words.forEach(w => { const it = BY_W[w]; if (it && learned(it)) mark(it, true); }); }
function playMarkBad(words, miss) { [...new Set(words)].forEach(w => { const it = BY_W[w]; if (it) { mark(it, false); if (miss) miss.add(it.id); } }); }
/* 정답과 고른 보기의 수어를 견주어 서로 다른 낱말(헷갈린 낱말)만 골라냅니다. */
function playDiff(right, chosen) { const d = right.filter(w => !chosen.includes(w)); return d.length ? d : right; }
function playChips(words) {
  const its = [...new Set(words)].map(w => BY_W[w]).filter(Boolean);
  return its.length ? `<div class="chips">${its.map(it => `<button class="chip" data-id="${esc(it.id)}">${esc(it.w)}${learned(it) ? '' : ' <small>새 낱말</small>'}</button>`).join('')}</div>` : '';
}
function playChipClick(box) { box.addEventListener('click', e => { const c = e.target.closest('.chip[data-id]'); if (c) wordSheet(BY_ID[c.dataset.id]); }); }

const Play = {
  kind: '', player: null, auto: 0,
  game() { return { mx: Mx, tr: Tr, bk: Bk, nr: Nr, sh: Sh, es: Es }[Play.kind]; },
  open(kind) {
    Play.kind = kind;
    show('play'); Wake.on();
    Play.game().menu();
  },
  async close(askFirst) {
    if (askFirst && Play.kind === 'tr' && Tr.saved() && Play.busy()) {
      const v = await ask('<h2 class="one">여행을 쉬었다 할까요?</h2><p class="dim">여기까지 저장했어요. 여행 이야기에서 이어할 수 있어요.</p>', [{ label: '계속하기', val: 0 }, { label: '쉬기', val: 1, cls: 'pri' }]);
      if (!v) return;
    } else if (askFirst && Play.kind === 'es' && Play.busy()) {
      const v = await ask('<h2 class="one">방 탈출을 쉬었다 할까요?</h2><p class="dim">여기까지 저장했어요. 방 탈출에서 이어할 수 있어요.</p>', [{ label: '계속하기', val: 0 }, { label: '쉬기', val: 1, cls: 'pri' }]);
      if (!v) return;
    } else if (askFirst && Play.busy()) {
      const v = await ask('<h2 class="one">놀이를 그만할까요?</h2><p class="dim">지금 하던 판은 기록하지 않아요. 틀린 낱말은 복습에 남아요.</p>', [{ label: '계속하기', val: 0 }, { label: '그만하기', val: 1, cls: 'pri' }]);
      if (!v) return;
    }
    Play.cleanup(); show('home');
  },
  busy() { const g = Play.game(); return !!g && (g.busy ? g.busy() : g === Mx ? !!Mx.G && !Mx.G.over : !!Tr.T && !Tr.T.over); },
  cleanup() { clearTimeout(Play.auto); Play.dropPlayer(); Play.dropPane(); Sheet.close(); Wake.off(); Bk.cleanup(); Nr.cleanup(); Sh.cleanup(); Es.cleanup(); Mx.G = null; Tr.T = null; },
  pane: null,
  dropPane() { if (Play.pane) { Play.pane.destroy(); Play.pane = null; } },
  dropPlayer() { if (Play.player) { Play.player.destroy(); Play.player = null; } },
  /* 화면 틀: 제목, 본문, 아래 버튼 */
  frame(title, html, foot) {
    Play.dropPlayer(); Play.dropPane(); clearTimeout(Play.auto);
    $('#pTitle').textContent = title;
    /* 화면마다 #pBody 를 새로 바꿔 붙여서, 앞 화면에서 붙인 누르기 처리가 겹치지 않게 합니다(겹치면 한 번 눌러도 여러 번 눌림). */
    const old = $('#pBody'), b = old.cloneNode(false); b.className = 'ls-body'; old.replaceWith(b);
    b.innerHTML = html; b.scrollTop = 0;
    Play.foot(foot || {});
    return b;
  },
  /* foot: { state: 'ok'|'bad', msg, btns: [{ id, label, cls, on }] } */
  foot(f) {
    const ft = $('#pFoot');
    ft.className = 'ls-foot' + (f.state ? ' ' + f.state : '');
    $('#pMsg').innerHTML = f.msg || ''; $('#pMsg').hidden = !f.msg;
    const btns = f.btns || [];
    $('#pBtns').innerHTML = btns.map((x, i) => `<button class="btn lg ${x.cls || ''}" data-i="${i}"${x.off ? ' disabled' : ''}>${x.ic ? ic(x.ic) : ''}<span class="one">${esc(x.label)}</span></button>`).join('');
    $('#pBtns').onclick = e => { const b = e.target.closest('button[data-i]'); if (b && !b.disabled) btns[+b.dataset.i].on(); };
    ft.classList.toggle('empty', !f.msg && !btns.length);
  },
  /* 화면보다 길면 단계마다 조금씩 줄입니다. 그래도 넘치면 단서 칸만 안에서 밀어 봅니다. */
  fit(b, sel) {
    const w = $('.pg-wrap', b), go = () => {
      w.classList.remove('t1', 't2');
      const over = () => { const c = sel && $(sel, b); return b.scrollHeight > b.clientHeight + 1 || (c && c.scrollHeight > c.clientHeight + 1); };
      if (over()) w.classList.add('t1');
      if (over()) w.classList.add('t2');
    };
    go();
    if (typeof ResizeObserver !== 'undefined') { let h = b.clientHeight, x = b.clientWidth; new ResizeObserver(() => { if (b.clientHeight !== h || b.clientWidth !== x) { h = b.clientHeight; x = b.clientWidth; go(); } }).observe(b); }
    return go;
  },
  /* 같은 칸에서 수어만 바뀔 때는 칸을 새로 만들지 않고 이어 씁니다(단추와 배경이 깜빡이지 않게). */
  /* opt 의 onStep, onDone, hold 는 js/video.js 의 play 로 넘깁니다. */
  play(host, signs, opt) {
    const its = signs.map(w => BY_W[w]).filter(Boolean), key = JSON.stringify(Object.assign({}, opt, { person: 0, hold: 0 })), on = { seq: true, onStep: opt.onStep, onDone: opt.onDone, hold: opt.hold };
    if (Play.player && Play.player.host === host && Play.player.key === key && host.isConnected) {
      Play.player.setRate(1); Play.player.play(its, Object.assign({ person: opt.person || '' }, on));
      return Play.player;
    }
    Play.dropPlayer();
    Play.player = Object.assign(makePlayer(host, opt), { host, key });
    Play.player.play(its, on);
    return Play.player;
  }
};

/* ================= 수어 추리 ================= */
const Mx = {
  G: null, level: 'normal', lastKind: '',
  title() { const G = Mx.G; return G.story !== undefined ? MX_STORY.title : G.daily ? '오늘의 사건' : '수어 추리'; },
  menu() {
    const R = playRec().mx, today = dayStr(), dd = R.daily[today], dk = MX_KIND_IDS[playHash('mxk' + today) % MX_KIND_IDS.length];
    Mx.G = null;
    const b = Play.frame('수어 추리', `<div class="pg-wrap mx-menu">
      <div class="card pg-hero mx-hero">${playPic('g-mystery', 'pg-hero-ic', 'search')}<div class="grow"><b class="pg-hero-t one">${mxRank(R.stars)}</b><span class="dim pg-sub">푼 사건 ${R.n}개 · 별 ${R.stars}개<br>${mxNextRank(R.stars)}</span></div><button class="btn sm" id="mxHow">${ic('circle-help')}<span class="one">방법</span></button></div>
      ${Mx.storyCard(R)}
      <button class="card act" id="mxDaily">${actPic('m-today', 'calendar-check')}<span class="act-t"><span class="dim one">오늘의 사건 · ${MX_KINDS[dk].label} · 보통</span><b class="one">${dd !== undefined ? `풀었어요 · 별 ${dd}개` : '오늘 하루 같은 사건이에요'}</b></span>${ic('chevron-right')}</button>
      <div class="card pg-new"><b class="one">새 의뢰</b><span class="dim pg-note">난이도만 고르면 ${MX_KIND_IDS.length}가지 사건 가운데 하나가 의뢰로 들어와요.</span>
        <div class="seg" id="mxLv">${Object.keys(MX.LEVELS).map(k => `<button class="${Mx.level === k ? 'on' : ''}" data-k="${k}">${MX.LEVELS[k].label}</button>`).join('')}</div>
        <p class="dim pg-note" id="mxLvNote"></p>
        <button class="btn pri wide lg" id="mxNew">${ic('play')}<span class="one">의뢰 받기</span></button></div>
    </div>`);
    const note = () => { $('#mxLvNote', b).textContent = { easy: '카드 4장씩, 쉬운 낱말로 만든 사건이에요.', normal: '카드 5장씩, 사람의 차림과 물건의 특징도 살펴봐요.', hard: '카드 6장씩, 찾는 사람의 말만 모두 거짓이에요. 두 단서를 이어서 생각해야 해요.' }[Mx.level]; };
    note();
    $('#mxLv', b).onclick = e => { const x = e.target.closest('button'); if (!x) return; Mx.level = x.dataset.k; $$('#mxLv button', b).forEach(y => y.classList.toggle('on', y === x)); note(); };
    $('#mxNew', b).onclick = () => {
      const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      /* 사건 종류는 무작위로, 바로 앞과 같은 종류는 피합니다. */
      const ks = MX_KIND_IDS.filter(k => k !== Mx.lastKind), kind = ks[seed % ks.length];
      Mx.lastKind = kind;
      Mx.start(Mx.level, seed, false, kind);
    };
    $('#mxDaily', b).onclick = () => Mx.start('normal', playHash('mx' + today), true, dk);
    $('#mxHow', b).onclick = Mx.how;
    $('#mxStory', b).onclick = Mx.storyGo;
  },
  how() {
    Sheet.open('수어 추리 놀이 방법', `<div class="pg-how">
      <p>사건마다 한 사람이 혼자 몰래 한 일이 있어요. 인물, 장소, 그리고 세 번째 카드(물건·동물·요일 등) 가운데 맞는 것을 하나씩 찾아요.</p>
      <ul>${MX_KIND_IDS.map(k => `<li><b>${esc(MX_KINDS[k].label)}</b>: ${esc(MX_KINDS[k].sub)}</li>`).join('')}</ul>
      <ol>
        <li>단서는 수어로만 나와요. 영상과 아바타 가운데 편한 쪽으로 볼 수 있어요. 뜻 보기 3개 가운데 맞는 것을 고르면 수첩에 적혀요. 모르는 수어가 있으면 <b>힌트</b>를 눌러 낱말마다 뜻을 볼 수 있어요. 별은 그대로예요.</li>
        <li>수첩의 단서를 누르면 무엇을 지울 수 있는지 볼 수 있어요. 모자·안경·가방은 인물 그림이 아니라 카드 아래의 작은 표시를 보세요.</li>
        <li>수첩의 카드를 눌러 아닌 것은 지우고(한 번), 의심 가는 것은 표시해요(두 번).</li>
        <li><b>추리 제안</b>: 카드를 갈래마다 한 장씩 고르면 그중 틀린 것을 알려 주는 단서를 받아요. ${MX.MAX_ASK}번까지 할 수 있어요. 틀린 카드가 있으면 누군가 증언하거나 탐정 보조가 조사해서 꼭 알려 줘요. 쉬움과 보통에서는 증언이 모두 참이에요.</li>
        <li><b>고발하기</b>: 답을 알면 고발해요. 범인이 없는 사건에서는 <b>정답 말하기</b>를 눌러요. ${MX.MAX_ACCUSE}번까지 할 수 있어요.</li>
      </ol>
      <p class="dim">어려움에서는 찾는 사람(범인, 준비한 사람, 도와준 사람 등)의 말은 모두 거짓이고, 다른 사람의 말은 모두 참이에요. 문장은 사전의 낱말 영상을 이어 붙인 것이라 실제 수어 문법과 표정은 담지 못해요.</p></div>`);
  },
  /* ----- 이어지는 추리 ----- */
  /* 저장: { v, seed, ch(풀 차례 0~4), tries, by(1~4장의 답), ok(들은 단서의 뜻을 맞혔는지) } */
  story() {
    const s = playRec().mx.story;
    return s && s.v === 1 && Number.isFinite(s.seed) && Number.isInteger(s.ch) && s.ch >= 0 && s.ch <= 4 && Array.isArray(s.by) && s.by.length === s.ch && Array.isArray(s.ok) && s.ok.length <= s.ch ? s : null;
  },
  storyCard(R) {
    const s = Mx.story(), ch = s ? s.ch : 0, n = R.tales || 0;
    return `<div class="card pg-new mx-tale"><b class="one">이어지는 추리 · ${MX_STORY.title}</b><span class="dim pg-note">다섯 사건이 한 이야기로 이어져요. 단서를 모아 진짜 범인을 찾아요.</span>
      <div class="mx-steps" role="img" aria-label="다섯 장 가운데 ${ch}장을 풀었어요">${MX_STORY.parts.map((_, i) => `<i class="${i < ch ? 'done' : s && i === ch ? 'cur' : ''}">${i < ch ? ic('check') : i + 1}</i>`).join('')}</div>
      <button class="btn wide lg" id="mxStory">${ic('play')}<span class="one">${s ? `${ch + 1}장 이어하기` : n ? '새 이야기 시작하기' : '1장 시작하기'}</span></button></div>`;
  },
  storyGo() {
    const R = playRec().mx;
    let s = Mx.story();
    if (!s) { s = R.story = { v: 1, seed: (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, ch: 0, tries: 0, by: [], ok: [] }; saveP(); }
    const F = mxStoryLast(s.seed), fail = () => { R.story = null; saveP(); toast('사건을 만들지 못했어요. 다시 눌러 주세요.', 'err'); Mx.menu(); };
    if (!F) { fail(); return; }
    const base = { daily: false, story: s.ch, asks: 0, accuses: 0, marks: { p: [], l: [], o: [] }, miss: new Set(), over: false, r: playRng((s.seed ^ 0x9e37) + s.ch) };
    const heard = F.clues.slice(0, s.ok.length), had = { C: F, level: 'normal', got: heard.slice(), read: heard.map((c, i) => ({ c, ok: s.ok[i] })) };
    if (s.ok.length < s.ch) { Mx.G = Object.assign(base, had, { over: true }); Mx.confess(s); return; }
    if (s.ch === 4) { Mx.G = Object.assign(base, had, { last: true }); Mx.intro(); return; }
    const C = mxStoryCase(F, s.seed, s.ch, s.tries, s.by);
    if (!C) { fail(); return; }
    Mx.G = Object.assign(base, { C, level: C.level, got: [], read: [] });
    Mx.intro();
  },
  /* 1~4장을 푼 뒤: 부탁을 받은 사람이 털어놓고, 진짜 범인의 단서를 하나 알려 줍니다. */
  confess(s) {
    const i = s.ok.length, who = s.by[i], say = MX_STORY.parts[i].say, F = Mx.G.C, G = Mx.G;
    const b = Play.frame(MX_STORY.title, `<div class="pg-wrap mx-in">
      <p class="ls-kind one">${i + 1}장 뒤 이야기</p><h2 class="ls-q">${esc(who)}: "${esc(say.ko)}"</h2><div class="pv"></div>
      <div class="card pg-rule"><p>누가 부탁했는지는 비밀이래요. 대신 그 사람에 대해 하나를 알려 준대요.</p></div></div>`,
    { btns: [{ label: '단서 듣기', cls: 'pri', ic: 'play', on: () => Mx.read(F.clues[i], () => { s.ok.push(!!G.read[G.read.length - 1].ok); saveP(); Mx.ledger(s, F); }, who) }] });
    Mx.show($('.pv', b), say.s, who);
  },
  show(pv, s, who) { return Play.play(pv, s, { avatar: true, first: true, person: Avatar.cast(who) }); },
  ledgerHTML(F, n) { return `<ol class="mx-trace">${F.clues.slice(0, n).map(c => `<li><span>${esc(c.ko)}</span></li>`).join('')}</ol>`; },
  ledger(s, F) {
    Play.frame(MX_STORY.title, `<div class="pg-wrap mx-led">
      <p class="ls-kind one">진짜 범인의 단서 ${s.ok.length}/4</p><h2 class="ls-q">${s.ch === 4 ? '이제 진짜 범인을 찾을 차례예요' : '단서를 수첩에 적었어요'}</h2>
      ${Mx.ledgerHTML(F, s.ok.length)}<p class="dim pg-note">이 단서는 마지막 장에서 써요. 여기까지 저장했어요.</p></div>`,
    { btns: [{ label: '여기서 쉬기', on: () => Play.close() }, { label: s.ch === 4 ? '마지막 장으로' : `${s.ch + 1}장으로`, cls: 'pri', on: Mx.storyGo }] });
  },
  finale(C) {
    const who = C.P[C.A.p].w, E = MX_STORY.end;
    Mx.G = null;
    const b = Play.frame(MX_STORY.title, `<div class="pg-wrap mx-in">
      <p class="ls-kind one">마지막 이야기</p><h2 class="ls-q">${esc(who)}: "${esc(E[0].ko)}"</h2><div class="pv"></div>
      <div class="card pg-rule"><p>${esc(jo(who, '이'))} 네 사람에게 부탁해서 깜짝 생일잔치를 준비했어요. 없어진 선물은 모두 잔치 자리에 있었어요.</p></div>
      <button class="btn wide" id="mxMore">${ic('square-play')}<span class="one">${esc(who)}의 말 더 보기</span></button></div>`,
    { btns: [{ label: '마치기', on: () => Play.close() }, { label: '추리 화면으로', cls: 'pri', on: Mx.menu }] });
    let k = 0;
    const say = () => { $('.ls-q', b).textContent = `${who}: "${E[k].ko}"`; Mx.show($('.pv', b), E[k].s, who); $('#mxMore .one', b).textContent = k ? '처음 말 다시 보기' : `${who}의 말 더 보기`; };
    $('#mxMore', b).onclick = () => { k = 1 - k; say(); };
    say();
  },
  start(level, seed, daily, kind) {
    const C = mxMake(level, seed, kind);
    if (!C) { toast('사건을 만들지 못했어요. 다시 눌러 주세요.', 'err'); return; }
    Mx.G = { C, level, daily, got: [], read: [], asks: 0, accuses: 0, marks: { p: [], l: [], o: [] }, miss: new Set(), over: false, r: playRng(seed ^ 0x9e37) };
    Mx.intro();
  },
  catOf(k) { const C = Mx.G.C; return k === 'p' ? C.P : k === 'l' ? C.L : C.O; },
  caseWords() { const C = Mx.G.C; return [...new Set(C.intro.s.concat(C.K.words, C.P.map(x => x.w), C.L.map(x => x.w), C.O.map(x => x.w)))]; },
  /* 세 번째 카드의 특징 값에 맞는 표시 그림 이름 */
  oMark(x) { const OA = Mx.G.C.K.oAttr; return OA && x[OA.key] ? (MX_MARK[OA.key === 'tr' ? Mx.G.C.kind : OA.key] || {})[x[OA.key]] : ''; },
  /* 카드 한 장. 차림과 특징은 글 대신 작은 표시 그림으로 보여 주고, 이름은 갈래 제목 줄(catHTML)과 화면 읽기 글에 적습니다. */
  cardHTML(k, i, opts) {
    const C = Mx.G.C, x = Mx.catOf(k)[i], m = (Mx.G.marks[k] || [])[i] || '';
    const on = k === 'p' ? Object.keys(MX_ATTR).filter(a => x[a]) : [], om = k === 'o' ? Mx.oMark(x) : '';
    const say = [x.w].concat(k === 'p' && C.level !== 'easy' ? (on.length ? on.map(a => MX_ATTR[a]) : ['모자, 안경, 가방 없음']) : om ? [C.K.oAttr.W[x[C.K.oAttr.key]]] : [], m === 'x' ? ['지움'] : m === 'q' ? ['의심'] : []);
    const fic = k === 'p' ? 'user' : k === 'l' ? 'map-pin' : C.K.oIc;
    const marks = k === 'p' && C.level !== 'easy' ? on.length ? `<span class="mx-mks">${Object.keys(MX_ATTR).map(a => `<i>${x[a] ? mark1(MX_MARK.attr[a]) : ''}</i>`).join('')}</span>` : '<span class="mx-mks one1 dim">없음</span>' : k === 'o' && C.K.oAttr && C.level !== 'easy' ? `<span class="mx-mks one1">${om ? mark1(om) : ''}</span>` : '';
    return `<button class="mx-card${m ? ' ' + m : ''}${opts && opts.sel ? ' sel' : ''}" data-k="${k}" data-i="${i}" aria-label="${esc(say.join(', '))}">
      ${k === 'o' && C.K.meet ? playPic(DAY_PIC[x.w[0]], 'mx-pic', fic) : playPic(x.img, 'mx-pic', x.ic || fic)}<b class="w${Math.min(x.w.length, 5)}">${esc(x.w)}</b>${marks}
      ${m === 'x' ? `<i class="mx-mk">${ic('x')}</i>` : m === 'q' ? '<i class="mx-mk q">?</i>' : ''}</button>`;
  },
  /* 갈래 제목 줄: 이름 옆에 이번 카드에 나온 표시 그림의 뜻을 적습니다. */
  catHTML(k, name) {
    const C = Mx.G.C, leg = [];
    if (C.level !== 'easy' && k === 'p') Object.keys(MX_ATTR).forEach(a => leg.push([MX_MARK.attr[a], MX_ATTR[a]]));
    if (C.level !== 'easy' && k === 'o' && C.K.oAttr) Object.keys(C.K.oAttr.W).forEach(z => { const x = C.O.find(y => y[C.K.oAttr.key] === z); if (x) leg.push([Mx.oMark(x), C.K.oAttr.W[z]]); });
    return `<div class="mx-cat"><h3 class="one">${name}</h3>${k === 'p' && leg.length ? '<span class="dim one mx-say">차림은 표시만 봐요</span>' : ''}${leg.length ? `<span class="mx-leg">${leg.map(([n, t]) => `<span>${mark1(n)}${t}</span>`).join('')}</span>` : ''}</div>`;
  },
  gridHTML(opts) {
    const C = Mx.G.C;
    const row = (k, name) => `<section class="mx-sec">${Mx.catHTML(k, name)}<div class="mx-row n${C.n}">${Mx.catOf(k).map((_, i) => Mx.cardHTML(k, i, opts && opts.sel && opts.sel[k] === i ? { sel: 1 } : null)).join('')}</div></section>`;
    return `<div class="mx-all">${row('p', '인물')}${row('l', '장소')}${row('o', C.K.oName)}</div>`;
  },
  intro() {
    const G = Mx.G, C = G.C, L = MX.LEVELS[G.level];
    const tale = G.story !== undefined, part = tale && MX_STORY.parts[G.story];
    const b = Play.frame(tale ? MX_STORY.title : G.daily ? '오늘의 사건' : `새 의뢰 · ${L.label}`, `<div class="pg-wrap mx-in">
      <p class="ls-kind one">${tale ? `${G.story + 1}장 · ` : G.daily ? '' : '새 의뢰가 들어왔어요 · '}${tale && G.last ? '진짜 범인' : esc(C.K.label)}</p>${tale ? `<p class="mx-lead">${esc(part.lead)}</p>` : ''}<h2 class="ls-q">${esc(C.intro.ko)}</h2>
      <div class="pv"></div>
      <div class="card pg-rule"><p>${esc(typeof C.K.rule === 'function' ? C.K.rule(C) : C.K.rule)}</p>${L.liar ? `<p><b>${esc(C.K.liarRule)}</b></p><p>증언한 사람을 의심한다면 그 말을 뒤집어 보세요.</p>` : ''}</div>
      ${G.last ? `<h3 class="sec-h one">지금까지 들은 단서</h3>${Mx.ledgerHTML(C, G.got.length)}` : ''}
    </div>`, { btns: [{ label: '카드 보기', on: Mx.cards }, { label: '단서 보기', cls: 'pri', ic: 'play', on: () => Mx.readQueue([C.timeClue].filter(Boolean).concat(C.clues.filter(c => c.open && !G.got.includes(c)))) }] });
    Play.play($('.pv', b), C.intro.s, { avatar: true, person: Avatar.cast('조수') });
    const w = document.createElement('button');
    w.className = 'btn sm'; w.type = 'button'; w.innerHTML = `${ic('book-open')}<span>낱말</span>`; w.setAttribute('aria-label', '이번 사건 낱말 보기');
    w.onclick = () => Sheet.open('이번 사건 낱말', `<p class="dim pg-note">눌러서 영상을 볼 수 있어요.</p>${playChips(Mx.caseWords())}`, playChipClick);
    $('.pl-bar', b).append(w);
    Play.fit(b);
  },
  /* 단서를 보기 전에 카드만 미리 봅니다. */
  cards() { Sheet.open('이번 사건 카드', `<div class="mx-pick">${Mx.gridHTML()}</div>`, box => $$('.mx-card', box).forEach(x => { x.disabled = true; })); },
  /* 받은 단서를 차례로 읽은 뒤 수첩으로 */
  readQueue(list) {
    if (!list.length) { Mx.board(); return; }
    Mx.read(list[0], () => Mx.readQueue(list.slice(1)));
  },
  /* asked: 추리 제안으로 받은 단서 */
  read(c, next, asked) {
    const G = Mx.G, C = G.C, who = mxSpeaker(C, c);
    const opts = mxOptions(c, G.r);
    const label = c.type === 'time' ? '사건 시간' : `단서 ${G.read.filter(x => x.c.type !== 'time').length + 1}`;
    const b = Play.frame(Mx.title(), `<div class="pg-wrap">
      <p class="ls-kind one">${label}${who ? ` · ${esc(who)}의 증언` : c.extra || asked ? ' · 조사 결과' : ''}</p><h2 class="ls-q">이 수어는 무슨 뜻일까요?</h2>
      <div class="ls-stage pg-stage"><div class="pv"></div><div class="pg-opts"><div class="mx-hint" id="mxHint" hidden></div>${opts.map((o, k) => `<button class="opt pg-opt" data-k="${k}"><i class="pg-no num">${k + 1}</i><span>${esc(o.ko)}</span></button>`).join('')}</div></div>
    </div>`, { msg: '', btns: [] });
    const pl = Play.play($('.pv', b), c.s, { avatar: true, quiz: true, person: Avatar.cast(who || '조수') });
    let done = false;
    const seen = Mx.hint(b, c, pl, () => done), fresh = ws => ws.filter(w => !seen.has(w));
    $('.pg-opts', b).onclick = e => {
      const x = e.target.closest('.pg-opt'); if (!x || done) return;
      done = true;
      const k = +x.dataset.k, ok = !!opts[k].ok, hb = $('#mxHintBtn', b);
      /* 답을 고르면 뜻이 아래에 나오므로 힌트 칸은 접습니다(아래 칸이 커져도 한 화면에 들어오게). */
      $('#mxHint', b).hidden = true; hb.hidden = true; $('.pg-opts', b).classList.add('mx-done');
      $$('.pg-opt', b).forEach((y, j) => { y.disabled = true; if (opts[j].ok) y.classList.add('ok'); else if (j === k) y.classList.add('bad'); });
      if (ok) playMarkOk(fresh(c.s)); else playMarkBad(fresh(playDiff(c.s, opts[k].s)), G.miss);
      G.read.push({ c, ok });
      if (c.type !== 'time' && !G.got.includes(c)) G.got.push(c);
      buzz(ok);
      const tip = G.level === 'hard' ? '' : `<span class="mx-tip">${esc(mxHelp(C, c))}</span>`;
      Play.foot({ state: ok ? 'ok' : 'bad', msg: (ok ? `<b>맞았어요</b><span>${esc(c.ko)}</span>` : `<b>뜻: ${esc(c.ko)}</b><span>헷갈린 낱말은 복습에 넣었어요. 단서는 수첩에 적어 둘게요.</span>`) + tip, btns: [{ label: '수첩에 적기', cls: 'pri', on: next }] });
    };
  },
  /* 낱말 뜻 힌트: 수어 순서대로 칸을 보여 주고, 누른 칸의 수어만 다시 보여 주면서 뜻을 알려 줍니다. 뜻을 본 낱말은 복습에 넣고 별은 깎지 않습니다.
     뜻을 본 낱말을 돌려줘서, 답을 고른 뒤에 그 낱말을 맞힌 것으로 적지 않게 합니다. */
  hint(b, c, pl, isDone) {
    const G = Mx.G, seen = new Set(), its = c.s.filter(w => BY_W[w]), box = $('#mxHint', b), open = new Set();
    let cur = -1;
    const btn = document.createElement('button');
    btn.className = 'btn sm'; btn.type = 'button'; btn.id = 'mxHintBtn'; btn.innerHTML = `${ic('circle-help')}<span>힌트</span>`; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'mxHint');
    $('.pl-bar', b).append(btn);
    const all = () => { cur = -1; paint(); pl.play(its.map(w => BY_W[w]), { seq: true }); };
    const paint = () => $$('.mx-hw', box).forEach((x, i) => { x.classList.toggle('seen', open.has(i)); x.classList.toggle('on', i === cur); $('b', x).textContent = open.has(i) ? its[i] : '뜻 보기'; });
    box.innerHTML = `<div class="mx-hws n${its.length}">${its.map((w, i) => `<button class="mx-hw" type="button" data-i="${i}"><small class="num">${i + 1}번째</small><b class="one">뜻 보기</b></button>`).join('')}</div><p class="dim pg-note">뜻을 본 낱말은 복습에 넣어요.</p>`;
    btn.onclick = () => { box.hidden = !box.hidden; btn.setAttribute('aria-expanded', String(!box.hidden)); btn.classList.toggle('on', !box.hidden); if (box.hidden && cur >= 0) all(); };
    box.onclick = e => {
      const x = e.target.closest('.mx-hw'); if (!x) return;
      const i = +x.dataset.i, w = its[i];
      if (!isDone() && !seen.has(w)) { seen.add(w); playMarkBad([w], G.miss); }
      open.add(i); cur = i; paint();
      pl.play([BY_W[w]]);
    };
    /* 한 낱말만 보던 중에 다시 보기를 누르면 처음처럼 문장 전체를 보여 줍니다. */
    $('.pl-again', b).addEventListener('click', e => { if (cur >= 0) { e.stopImmediatePropagation(); all(); } }, true);
    return seen;
  },
  board() {
    const G = Mx.G, C = G.C;
    const clues = (C.timeClue ? [{ c: C.timeClue }] : []).concat(G.got.map(c => ({ c }))), off = C.timeClue ? 0 : 1;
    const left = MX.MAX_ASK - G.asks;
    const b = Play.frame('탐정 수첩', `<div class="pg-wrap mx-bd">
      <div class="mx-cat"><h3 class="one">단서</h3><span class="dim one mx-say">누르면 수어를 다시 봐요</span><button class="btn sm quiet" id="mxHow2">${ic('circle-help')}<span class="one">방법</span></button></div>
      <div class="mx-clues">${clues.map((x, i) => { const who = mxSpeaker(C, x.c), P1 = who && C.P.find(y => y.w === who), r = G.read.find(y => y.c === x.c); return `<button class="mx-clue" data-i="${i}"${who ? ` aria-label="${esc(who)}의 증언, ${esc(x.c.ko)}"` : ''}><i class="num">${i + off ? i + off : ic('calendar-check')}</i>${P1 ? `<span class="mx-who">${playPic(P1.img, 'mx-face', 'user')}<b class="one">${esc(who)}</b></span>` : ''}<span class="grow">${esc(x.c.ko)}</span>${r && !r.ok ? '<small class="mx-miss one">뜻 틀림</small>' : ''}</button>`; }).join('')}</div>
      ${Mx.gridHTML()}
      <p class="dim mx-foot">카드를 한 번 누르면 지우고, 두 번 누르면 의심 표시를 해요.</p>
    </div>`, { btns: [
      { label: left > 0 ? `추리 제안 ${G.asks}/${MX.MAX_ASK}` : '제안을 다 썼어요', off: left <= 0, on: Mx.suggest },
      { label: G.last ? C.K.acc[1] : `${C.K.acc[1]} ${G.accuses}/${MX.MAX_ACCUSE}`, cls: 'pri', on: Mx.accuse }
    ] });
    Play.fit(b, '.mx-clues');
    $('#mxHow2', b).onclick = Mx.how;
    $('.mx-clues', b).onclick = e => {
      const x = e.target.closest('.mx-clue'); if (!x) return;
      const c = clues[+x.dataset.i].c;
      Sheet.open('단서 다시 보기', `<div class="pv"></div><p>${esc(c.ko)}</p><p class="mx-tip">${esc(mxHelp(C, c))}</p><p class="dim">${esc(c.s.join(' · '))}</p>`, box => { const by = mxSpeaker(C, c), p = makePlayer($('.pv', box), { avatar: true, person: Avatar.cast(by || '조수') }); p.play(c.s.map(w => BY_W[w]).filter(Boolean), { seq: true }); Sheet.cur.onClose = () => p.destroy(); });
    };
    b.addEventListener('click', e => {
      const x = e.target.closest('.mx-card'); if (!x) return;
      const k = x.dataset.k, i = +x.dataset.i, cur = G.marks[k][i] || '';
      G.marks[k][i] = cur === '' ? 'x' : cur === 'x' ? 'q' : '';
      x.outerHTML = Mx.cardHTML(k, i);
    });
  },
  /* 추리 제안, 고발: 인물·장소·물건을 하나씩 고르는 시트 */
  pickSheet(title, btn, onPick) {
    const sel = { p: -1, l: -1, o: -1 };
    Sheet.open(title, `<div class="mx-pick">${Mx.gridHTML()}<button class="btn pri wide lg" id="mxGo" disabled><span class="one">${esc(btn)}</span></button></div>`, box => {
      const paint = () => {
        $$('.mx-card', box).forEach(x => x.classList.toggle('sel', sel[x.dataset.k] === +x.dataset.i));
        $('#mxGo', box).disabled = sel.p < 0 || sel.l < 0 || sel.o < 0;
      };
      box.addEventListener('click', e => {
        const x = e.target.closest('.mx-card'); if (x) { sel[x.dataset.k] = +x.dataset.i; paint(); return; }
        if (e.target.closest('#mxGo') && !$('#mxGo', box).disabled) { Sheet.close(); onPick({ p: sel.p, l: sel.l, o: sel.o }); }
      });
    });
  },
  names(g) { const C = Mx.G.C; return `${C.P[g.p].w} · ${C.L[g.l].w} · ${C.O[g.o].w}`; },
  suggest() {
    const G = Mx.G;
    if (G.asks >= MX.MAX_ASK) return;
    Mx.pickSheet('추리 제안', '이 셋으로 제안하기', async g => {
      const res = mxRefute(G, g);
      if (res.already) {
        const cl = mxClash(G.C, G.got, g).slice(0, 2);
        await ask(`<h2 class="one">이미 아닌 조합이에요</h2><p class="dim">${esc(Mx.names(g))}<br>받은 단서와 맞지 않아요.<br>제안 횟수는 그대로예요.</p><div class="mx-clash">${cl.map(x => `<div><b class="one">단서 ${x.no}${mxSpeaker(G.C, x.c) ? ` · ${esc(mxSpeaker(G.C, x.c))}의 증언` : ''}</b><p>${esc(x.c.ko)}</p><p class="mx-tip">${esc(x.why)}</p></div>`).join('')}</div>`, [{ label: '수첩 보기', val: 1, cls: 'pri' }]);
        return;
      }
      G.asks++;
      if (res.none) { await ask(`<h2 class="one">아무도 반박하지 못했어요</h2><p class="dim">${esc(Mx.names(g))}<br>틀린 카드가 있으면 누군가 꼭 반박했을 거예요.</p>`, [{ label: '수첩 보기', val: 1, cls: 'pri' }]); Mx.board(); return; }
      const c = res.clue;
      if (c.extra) G.C.clues.push(c);
      const C = G.C, who = mxSpeaker(C, c) || (c.told = mxWitness(C, G.got.concat(c), c, G.r));
      await ask(`<h2 class="one">${who ? `${esc(jo(who, '이'))} 증언해요` : '탐정 보조가 알아냈어요'}</h2><p class="dim">제안: ${esc(Mx.names(g))}<br>${who ? '증언을' : '조사 결과를'} 수어로 보여 줄게요.</p>`, [{ label: who ? '증언 보기' : '조사 결과 보기', val: 1, cls: 'pri' }]);
      Mx.read(c, Mx.board, true);
    });
  },
  accuse() {
    const G = Mx.G;
    Mx.pickSheet(G.C.K.acc[1], `이 셋으로 ${G.C.K.acc[1]}`, async g => {
      const C = G.C, ok = g.p === C.A.p && g.l === C.A.l && g.o === C.A.o;
      G.accuses++;
      if (ok) { Mx.end(true); return; }
      if (G.last || G.accuses < MX.MAX_ACCUSE) {
        await ask(`<h2 class="one">${esc(G.C.K.wrongTitle)}</h2><p class="dim">${esc(Mx.names(g))}<br>${G.last ? '마지막 장은 찾을 때까지 고발할 수 있어요.' : `${MX.MAX_ACCUSE - G.accuses}번 더 ${C.K.acc[2]} 있어요.`} 단서를 다시 살펴보세요.</p>`, [{ label: '수첩 보기', val: 1, cls: 'pri' }]);
        Mx.board(); return;
      }
      Mx.end(false);
    });
  },
  end(win) {
    const G = Mx.G, C = G.C, R = playRec().mx;
    G.over = true;
    const stars = !win ? 0 : G.accuses === 1 ? (G.asks <= 3 ? 3 : 2) : 1;
    R.n += win ? 1 : 0; R.stars += stars; Rk.add(stars * RK.STAR);
    if (G.daily) { const t = dayStr(); R.daily[t] = Math.max(R.daily[t] || 0, stars); const ks = Object.keys(R.daily).sort(); if (ks.length > 60) ks.slice(0, ks.length - 60).forEach(k => delete R.daily[k]); }
    const tale = G.story !== undefined, s = tale && Mx.story();
    if (s) {
      if (!win) s.tries++;
      else if (G.last) { R.story = null; R.tales = (R.tales || 0) + 1; }
      else { s.by.push(C.P[C.A.p].w); s.ch++; s.tries = 0; }
    }
    saveP(); studiedToday();
    const all = G.got.concat(C.clues.filter(c => !G.got.includes(c)));
    const tr = mxTrace(C, all);
    const missWords = [...G.miss].map(id => BY_ID[id]).filter(Boolean).map(it => it.w);
    const b = Play.frame(win ? '사건 해결' : '사건 풀이', `<div class="pg-wrap mx-end">
      <div class="fin pg-fin"><div class="fin-ic">${ic(win ? 'circle-check' : 'search')}</div>
      <h2 class="one">${win ? (G.last ? '진짜 범인을 찾았어요' : esc(C.K.winTitle)) : '이번에는 놓쳤어요'}</h2>
      <div class="pg-stars" aria-label="별 ${stars}개">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}">${ic('star')}</i>`).join('')}</div>
      <p class="fin-name">${esc(C.K.end(C.P[C.A.p].w, C.L[C.A.l].w, C.O[C.A.o].w, C))}</p>
      <p class="dim one">${mxRank(R.stars)} · 별 ${R.stars}개</p></div>
      <button class="btn wide" id="mxWhy">${ic('search')}<span class="one">풀이 보기</span></button>
      ${missWords.length ? `<h3 class="sec-h one">복습에 넣은 낱말</h3>${playChips(missWords)}` : ''}
    </div>`, { btns: [{ label: tale && !(win && G.last) ? '여기서 쉬기' : '마치기', on: () => Play.close() }, tale
      ? { label: !win ? '이 장 다시 풀기' : G.last ? '마지막 이야기' : '이야기 잇기', cls: 'pri', on: () => (win && G.last ? Mx.finale(C) : Mx.storyGo()) }
      : { label: '새 의뢰', cls: 'pri', on: () => Mx.menu() }] });
    $('#mxWhy', b).onclick = () => Sheet.open('풀이', `<ol class="mx-trace">${tr.map(t => `<li class="${G.got.includes(t.c) ? '' : 'not'}"><span>${mxSpeaker(C, t.c) ? `<b>${esc(mxSpeaker(C, t.c))}의 증언</b> ` : ''}${esc(t.c.ko)}</span><small class="dim">${t.gone.length ? '지운 것: ' + esc(t.gone.join(', ')) : '이 단서만으로는 아직 지울 것이 없어요'}${G.got.includes(t.c) ? '' : ' · 받지 않은 단서'}</small></li>`).join('')}</ol>
      ${MX.LEVELS[G.level].liar ? `<p class="dim pg-note">${esc(C.P[C.A.p].w)}의 증언은 모두 거짓이었어요.</p>` : ''}`);
    playChipClick(b);
  }
};

/* ================= 여행 이야기 ================= */
/* 여행 이야기에서 말하는 사람: 장면마다 어울리는 그림 인물을 맡기고, 내 말은 고른 아바타가 합니다. */
const TR_CAST = { terminal: '버스 기사', hotel: '호텔 직원', market: '농부', bakery: '요리사', pharmacy: '약사', police: '경찰관', theater: '기자', train: '사진사',
  restaurant: '요리사', hospital: '간호사', beach: '경찰관', hike: '경찰관', gallery: '화가', farm: '농부', fishing: '농부', heritage: '기자' };
/* 함께 간 사람과 몇몇 장면의 상대는 떠날 때마다 주민 가운데서 무작위로 고르고(trPeople), 한 여행 안에서는 바꾸지 않습니다.
   TR_MATE 는 주민이 생기기 전에 저장한 여행에서 씁니다. */
const TR_MATE = { 친구: '미용사', 연인: '가수', 동생: '사진사' };
const TR_PAL = { 친구: ['친구', '학생', '이웃', '손님', '아저씨', '선생님'], 연인: ['친구', '학생', '이웃'], 동생: ['친구', '학생', '이웃'] };
const TR_RAND = { market: ['손님', '아저씨'], theater: ['학생', '이웃'], hike: ['아저씨', '학생'], fishing: ['아저씨', '농부'], train: ['손님', '학생', '이웃', '아저씨'] };
function trPeople(r, order) {
  const o = {}, pick = l => rPick(r, l);
  Object.keys(TR_PAL).forEach(k => { o[k] = pick(TR_PAL[k]); });
  /* 함께 간 사람(나중에 올 수 있는 사람까지)과 같은 얼굴이 장면의 상대로 나오지 않게 합니다. */
  const mine = [o.친구, o.연인, o.동생];
  order.forEach(id => { if (TR_RAND[id]) { const l = TR_RAND[id].filter(w => !mine.includes(w)); o[id] = l.length ? pick(l) : TR_CAST[id]; } });
  return o;
}
const Tr = {
  T: null, dest: '',
  /* 수어 보여 주기. who 가 '나'이면 고른 아바타, 아니면 그 장면의 상대 */
  sign(pv, s, who, sc) { const id = sc || Tr.T.sc.id, im = TR_IMG[id]; return Play.play(pv, s, { avatar: true, quiz: true, first: true, bg: playBg(im), person: who === '나' ? '' : Tr.face(who, id) }); },
  face(who, id) { const p = Tr.pals || {}; return Avatar.cast(TR_MATE[who] ? p[who] || TR_MATE[who] : p[id] || TR_CAST[id] || ''); },
  pals: null,
  /* 이어하기: 문제를 하나 마칠 때마다 저장합니다. next 를 1로 주면 지금 문제는 끝낸 것으로 봅니다. */
  save(next) {
    const T = Tr.T, X = T.X;
    playRec().tr.save = { v: 1, city: X.city.id, weather: X.weather, ev: X.ev, hours: X.hours, room: X.room, movie: X.movie, lostAt: X.lostAt, gift: X.gift, umbrella: X.umbrella, order: X.order, who: X.who, day: X.day, late: X.late, menu: X.menu, mate: X.mate, spot: X.spot, old: X.old, pals: X.pals,
      si: T.si, ti: T.ti + (next || 0), detour: T.detour, inDetour: T.inDetour, miss: [...T.miss], log: T.log, firstOk: T.firstOk, all: T.all, alt: T.alt };
    saveP();
  },
  saved() {
    const R = playRec().tr, V = R.save;
    if (!V) return null;
    const ok = V.v === 1 && TR_CITIES.some(c => c.id === V.city) && Array.isArray(V.order) && !!TR_IMG[V.order[V.si]] && Array.isArray(V.miss) && Array.isArray(V.log) && V.log.length > 0 && Array.isArray(V.ev);
    if (!ok) { R.save = null; return null; }
    return V;
  },
  resume() {
    const V = Tr.saved(); if (!V) { Tr.menu(); return; }
    const X = { r: playRng((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0), city: TR_CITIES.find(c => c.id === V.city) };
    ['weather', 'ev', 'hours', 'room', 'movie', 'lostAt', 'gift', 'umbrella', 'order', 'who', 'day', 'late', 'menu', 'mate', 'spot', 'old', 'pals'].forEach(k => { X[k] = V[k]; });
    /* 일정을 고르기 전에 시작한 여행은 그때의 문제 수 그대로 이어 갑니다. */
    if (!X.who) { X.who = 'solo'; X.day = '수요일'; X.old = 1; }
    Tr.pals = X.pals || null;
    const { sc, turns } = trTurns(X, X.order[V.si]);
    Tr.T = { X, si: V.si, turns: V.inDetour ? turns.concat(sc.detour.turns) : turns, ti: V.ti, sc, detour: V.detour, inDetour: V.inDetour, miss: new Set(V.miss), log: V.log.map(l => ({ ...l, talk: Array.isArray(l.talk) ? l.talk.slice() : [] })), over: false, firstOk: V.firstOk, all: V.all, alt: V.alt || 0 };
    if (!V.ti && !V.inDetour) Tr.scene(); else Tr.turn();
  },
  menu() {
    const R = playRec().tr, V = Tr.saved();
    Tr.T = null;
    const been = TR_CITIES.filter(c => R.cities[c.id]).length, clean = R.clean || {};
    /* 갈 곳: 고르지 않았으면 안 가 본 곳, 다 가 봤으면 적게 간 곳부터 */
    if (!Tr.dest) { const least = Math.min(...TR_CITIES.map(c => R.cities[c.id] || 0)), xs = TR_CITIES.filter(c => (R.cities[c.id] || 0) === least); Tr.dest = xs[Math.floor(Math.random() * xs.length)].id; }
    const b = Play.frame('여행 이야기', `<div class="pg-wrap pm tr-menu">
      <div class="card pg-hero mx-hero">${playPic('g-travel', 'pg-hero-ic', 'map-pin')}<div class="grow"><b class="pg-hero-t one">다녀온 여행 ${R.n}번</b><span class="dim pg-sub">${been === TR_CITIES.length ? '여섯 곳의 도장을 모두 모았어요' : `도시 도장 ${been}/${TR_CITIES.length}`}</span></div><button class="btn sm" id="trHow">${ic('circle-help')}<span class="one">방법</span></button></div>
      ${V ? `<div class="card pg-new tr-on"><b class="one">하던 여행</b><span class="dim one">${esc(TR_CITIES.find(c => c.id === V.city).name)} · 장면 ${V.si + 1}/${V.order.length} ${esc(V.log[V.log.length - 1].title)}</span>
        <button class="btn pri wide lg" id="trOn">${ic('play')}<span class="one">이어하기</span></button></div>` : ''}
      <div class="card pg-new"><b class="one">어디로 갈까요?</b>
        <div class="tr-map" role="group" aria-label="갈 도시">${TR_CITIES.map(c => { const n = R.cities[c.id] || 0; return `<button type="button" class="tr-city${n ? ' been' : ''}" data-c="${c.id}">${playPic('c-' + c.id, 'tr-ci', c.ic)}<b class="one">${esc(c.name)}</b><small class="one">${n ? (clean[c.id] ? '실수 없이' : `${n}번`) : '아직'}</small>${n ? `<i class="tr-st">${ic(clean[c.id] ? 'star' : 'check')}</i>` : ''}</button>`; }).join('')}</div>
        <div class="tr-when"><b class="one">누구와</b><div class="seg" data-k="who" role="group" aria-label="누구와">${Object.keys(TR_WITH).map(k => `<button type="button" data-v="${k}"><span class="one">${TR_WITH[k].label}</span></button>`).join('')}</div></div>
        <div class="tr-when"><b class="one">언제</b><div class="seg" data-k="day" role="group" aria-label="언제">${Object.keys(TR_DAYS).map(k => `<button type="button" data-v="${k}"><span class="one">${TR_DAYS[k].label}</span></button>`).join('')}</div></div>
        <button class="btn wide lg${V ? '' : ' pri'}" id="trGo">${ic(V ? 'map-pin' : 'play')}<span class="one"></span></button>
        <button class="btn wide" id="trBook" type="button" hidden>${ic('book-open')}<span class="one"></span></button></div>
    </div>`);
    $('#trHow', b).onclick = () => Sheet.open('여행 이야기 놀이 방법', '<div class="pg-how"><p>처음 가 보는 곳에서 수어로 묻고 답하며 하루를 보내요.</p><p>누구와 언제 가는지에 따라 나누는 이야기가 달라져요. 날씨와 생기는 일도 떠날 때마다 달라요.</p><p>틀려도 이야기는 이어지고, 길을 조금 돌아갈 뿐이에요.</p></div>');
    const pref = Object.assign({ who: 'friend', day: '토요일' }, R.pref);
    if (!TR_WITH[pref.who]) pref.who = 'friend';
    if (!TR_DAYS[pref.day]) pref.day = '토요일';
    let refit = null;
    const paint = () => { $$('.tr-when .seg', b).forEach(g => $$('button', g).forEach(x => { const on = pref[g.dataset.k] === x.dataset.v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }));
      const al = $('#trBook', b); if (al) { al.hidden = !(R.book && R.book[Tr.dest]); $('span', al).textContent = `지난 ${TR_CITIES.find(c => c.id === Tr.dest).name} 여행 다시 보기`; }
      $$('.tr-city', b).forEach(x => { const on = x.dataset.c === Tr.dest; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); $('#trGo span', b).textContent = `${jo(TR_CITIES.find(c => c.id === Tr.dest).name, '으로')} ${V ? '새로 ' : ''}떠나기`; };
    paint(); refit = Play.fit(b);
    $('.tr-map', b).onclick = e => { const x = e.target.closest('.tr-city'); if (x) { Tr.dest = x.dataset.c; paint(); refit(); } };
    $$('.tr-when .seg', b).forEach(g => { g.onclick = e => { const x = e.target.closest('button'); if (x) { pref[g.dataset.k] = x.dataset.v; R.pref = pref; saveP(); paint(); } }; });
    $('#trBook', b).onclick = () => Tr.album(Tr.dest, Tr.menu);
    if (V) $('#trOn', b).onclick = Tr.resume;
    $('#trGo', b).onclick = async () => {
      if (V) {
        const v = await ask('<h2 class="one">새로 떠날까요?</h2><p class="dim">하던 여행은 지워져요.</p>', [{ label: '아니요', val: 0 }, { label: '새로 떠나기', val: 1, cls: 'pri' }]);
        if (!v) return;
        playRec().tr.save = null; saveP();
      }
      Tr.start((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, Tr.dest, pref.who, pref.day);
    };
  },
  start(seed, city, who, day) {
    const X = trMake(seed, city, who, day);
    Tr.pals = X.pals = trPeople(X.r, X.order);
    Tr.T = { X, si: -1, turns: [], ti: 0, sc: null, detour: false, inDetour: false, miss: new Set(), log: [], over: false, firstOk: 0, all: 0, alt: 0 };
    const S = trScenes(X);
    const b = Play.frame('여행 이야기', `<div class="pg-wrap">
      <p class="ls-kind one">오늘의 여행</p><h2 class="ls-q">${esc(X.city.name)} · ${esc(TR_WEATHER[X.weather])}</h2>
      <p class="tr-sch one">${esc(TR_WITH[X.who].plan)} · ${X.day}에 가서 ${TR_DAYS[X.day].back}에 와요</p>
      <div class="card tr-note"><b class="one">여행 계획</b><ol>${X.order.map(id => `<li><span class="one">${esc(S[id].title)}: ${esc(S[id].goal.split(' · ')[0])}</span></li>`).join('')}</ol></div>
      <p class="dim pg-note">상대의 수어를 보고 뜻이나 대답을 골라요. 계획과 다르게 대답해도 상대가 받아 줘요.</p>
    </div>`, { btns: [{ label: '출발', cls: 'pri', ic: 'play', on: Tr.nextScene }] });
    void b;
  },
  nextScene() {
    const T = Tr.T;
    T.si++;
    if (T.si >= T.X.order.length) { Tr.end(); return; }
    const id = T.X.order[T.si];
    const { sc, turns } = trTurns(T.X, id);
    T.sc = sc; T.turns = turns; T.ti = 0; T.detour = false; T.inDetour = false;
    T.log.push({ id, title: sc.title, bad: 0, talk: [] });
    Tr.save();
    Tr.scene();
  },
  /* 장면 첫 화면 */
  scene() {
    const T = Tr.T, { sc, turns } = T, id = sc.id;
    /* 미리 보여 줄 낱말: 답을 알려 주지 않게, 보기끼리 다른 낱말(정답을 가르는 낱말)은 빼고 모든 보기에 같이 나오는 낱말만 넣습니다. */
    const common = lists => lists.length ? lists[0].filter(w => lists.every(l => l.includes(w))) : [];
    const words = turns.flatMap(t => {
      if (t.k === 'order') return t.a.s;
      if (t.k === 'see') return common(t.opts.map(o => o.s || t.q.s));
      if (t.k === 'say') return t.q.s.concat(common(t.opts.map(o => o.s)));
      return (t.q ? t.q.s : []).concat(...(t.opts || []).map(o => o.s || []));
    });
    const fresh = words.filter(w => BY_W[w] && !learned(BY_W[w]));
    const b = Play.frame(`장면 ${T.si + 1}/${T.X.order.length}`, `<div class="pg-wrap">
      <div class="tr-scene">${playPic(TR_IMG[id], 'tr-pic', 'map-pin')}<div class="grow"><p class="ls-kind one">장면 ${T.si + 1}</p><h2 class="one">${esc(sc.title)}</h2></div></div>
      ${Tr.plan({})}
      ${fresh.length ? `<h3 class="sec-h one">이 장면에 나오는 새 낱말</h3><p class="dim pg-note">눌러서 수어를 미리 볼 수 있어요.</p>${playChips(fresh)}` : ''}
    </div>`, { btns: [{ label: '시작', cls: 'pri', ic: 'play', on: Tr.turn }] });
    playChipClick(b);
  },
  turn() {
    const T = Tr.T;
    if (T.ti >= T.turns.length) {
      if (T.detour && !T.inDetour) { Tr.detour(); return; }
      Tr.sceneEnd(); return;
    }
    const t = T.turns[T.ti];
    T.tries = 0;
    ({ see: Tr.see, say: Tr.say, order: Tr.order, pick: Tr.pick })[t.k](t);
  },
  advance() { Tr.T.ti++; Tr.turn(); },
  /* 나눈 이야기를 앨범에 남깁니다: [말한 사람, 뜻, 수어 낱말] */
  talk(...xs) { const l = Tr.T.log[Tr.T.log.length - 1]; (l.talk = l.talk || []).push(...xs); },
  /* 고른 대답이 뒤 이야기를 바꾸면 이 장면의 남은 문제를 다시 만듭니다. */
  setX(set) {
    const T = Tr.T;
    if (set) Object.assign(T.X, set);
    const n = trTurns(T.X, T.sc.id); T.sc = n.sc; T.turns = T.inDetour ? n.turns.concat(n.sc.detour.turns) : n.turns;
  },
  /* 아래 칸이 커져도 인물이 보이게 올립니다. */
  up(b) { requestAnimationFrame(() => { const g = $('.pg-stage', b); if (g) b.scrollTop += g.getBoundingClientRect().top - b.getBoundingClientRect().top - 8; }); },
  /* 계획과 다른 대답이나 고른 대답에 상대가 하는 말. btns 는 '계속' 앞에 둘 단추 */
  reply(t, o, pv, btns) {
    Tr.sign(pv, o.re.s, t.who);
    Play.foot({ state: 'ok', msg: `<b>${esc(t.who)}: "${esc(o.re.ko)}"</b><span>${esc(o.re.note)}</span>`, btns: (btns || []).concat({ label: '계속', cls: 'pri', on: Tr.advance }) });
    Tr.up($('#pBody'));
  },
  /* 대답을 고르는 문제에서는 맨 위에 계획을 보여 줍니다. 정해진 답이 여기에서 나옵니다. */
  plan(t) {
    const l = Tr.T.sc.goal.split(' · ').concat(t.note || []);
    return `<div class="tr-plan"><b class="one">계획</b><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  },
  head() { const T = Tr.T; return `${T.sc.title}${T.inDetour ? ' · 돌아가는 길' : ''}`; },
  /* 틀렸을 때: 첫 번째는 "다시 말해 주세요"와 함께 천천히 다시 보여 주고 보기를 하나 줄입니다. 두 번째는 답을 보여 주고 이야기를 이어 갑니다. */
  wrong(t, b, opts, chosenIdx, wordsRight) {
    const T = Tr.T;
    T.tries++;
    if (T.tries === 1) {
      const wrongLeft = opts.map((o, j) => j).filter(j => !opts[j].ok && j !== chosenIdx);
      const drop = [chosenIdx].concat(wrongLeft.length > 1 ? [wrongLeft[0]] : []);
      $$('.pg-opt', b).forEach((y, j) => { if (drop.includes(j)) { y.disabled = true; y.classList.add('gone'); } y.classList.remove('sel'); });
      Play.foot({ state: 'bad', msg: `<b>${esc(t.who)}: "다시 말해 주세요."</b><span>천천히 다시 보여 줄게요. 한 번 더 골라 보세요.</span>` });
      const pv = $('.pv', b); if (pv && t.q) Tr.sign(pv, t.q.s, t.who).setRate(0.6);
      return false;
    }
    playMarkBad(wordsRight, T.miss);
    T.log[T.log.length - 1].bad++;
    if (!T.inDetour) T.detour = true;
    return true;
  },
  see(t) {
    const T = Tr.T, opts = trOpts(T.X, t);
    const b = Play.frame(Tr.head(), `<div class="pg-wrap">
      <p class="ls-kind one">${esc(t.who)}의 말</p><h2 class="ls-q">무슨 뜻일까요?</h2>
      <div class="ls-stage pg-stage"><div class="pv"></div><div class="pg-opts">${opts.map((o, k) => `<button class="opt pg-opt" data-k="${k}"><i class="pg-no num">${k + 1}</i><span>${esc(o.ko)}</span></button>`).join('')}</div></div>
    </div>`);
    Tr.sign($('.pv', b), t.q.s, t.who);
    let done = false;
    $('.pg-opts', b).onclick = e => {
      const x = e.target.closest('.pg-opt'); if (!x || done || x.disabled) return;
      const k = +x.dataset.k;
      T.all += T.tries ? 0 : 1;
      if (opts[k].ok) {
        done = true; if (!T.tries) { T.firstOk++; playMarkOk(t.q.s); }
        Tr.talk([t.who, t.q.ko, t.q.s]);
        Tr.save(1);
        $$('.pg-opt', b).forEach((y, j) => { y.disabled = true; if (j === k) y.classList.add('ok'); });
        buzz(true);
        Play.foot({ state: 'ok', msg: `<b>맞았어요</b><span>${esc(t.who)}: "${esc(t.q.ko)}"</span>`, btns: [{ label: '계속', cls: 'pri', on: Tr.advance }] });
        return;
      }
      buzz(false);
      const end = Tr.wrong(t, b, opts, k, playDiff(t.q.s, opts[k].s));
      if (end) {
        done = true; Tr.talk([t.who, t.q.ko, t.q.s]); Tr.save(1);
        $$('.pg-opt', b).forEach((y, j) => { y.disabled = true; if (opts[j].ok) y.classList.add('ok'); else if (j === k) y.classList.add('bad'); });
        Play.foot({ state: 'bad', msg: `<b>뜻: "${esc(t.q.ko)}"</b><span>헷갈린 낱말은 복습에 넣었어요. 이야기는 이어져요.</span>`, btns: [{ label: '계속', cls: 'pri', on: Tr.advance }] });
      }
    };
  },
  say(t) {
    const T = Tr.T, opts = trOpts(T.X, t), canHand = hdLinesOk(opts.map(o => o.s));
    const b = Play.frame(Tr.head(), `<div class="pg-wrap">
      ${Tr.plan(t)}
      <p class="ls-kind one">${esc(t.who)}의 물음</p><h2 class="ls-q">알맞은 대답을 고르세요</h2>
      <div class="ls-stage pg-stage"><div class="pv"></div><div class="pg-opts">
        <button class="opt pg-q" type="button">${ic('rotate-ccw')}<span class="one">물음 다시 보기</span></button>
        <div class="tr-asks">${opts.map((o, k) => `<button class="opt pg-opt tr-ans" data-k="${k}">${ic('square-play')}<span class="one">대답 ${k + 1}</span></button>`).join('')}</div>
        <div class="tr-cam" hidden></div>${canHand ? `<button class="btn wide" id="trHand" type="button">${ic('camera')}<span class="one">손으로 대답하기</span></button>` : ''}</div></div>
      <p class="dim pg-note">대답을 누르면 수어로 보여 줘요. 알맞은 대답을 고른 뒤 아래 단추를 눌러요.</p>
    </div>`, { btns: [{ label: '대답을 먼저 보세요', cls: 'pri', off: true, on: () => choose() }] });
    const pv = $('.pv', b);
    Tr.sign(pv, t.q.s, t.who);
    let sel = -1, done = false;
    let hand = false, fails = 0;
    const setBtn = () => Play.foot(hand ? {} : { btns: [{ label: sel < 0 ? '대답을 먼저 보세요' : `대답 ${sel + 1} 고르기`, cls: 'pri', off: sel < 0, on: () => choose() }] });
    const now = x => $$('.tr-ans', b).forEach(y => y.classList.toggle(done ? 'now' : 'sel', y === x));
    let heard = t.q.s;
    $('.pg-q', b).onclick = () => { if (done) now(null); Tr.sign(pv, heard, t.who); };
    $('.pg-opts', b).addEventListener('click', e => {
      const x = e.target.closest('.tr-ans'); if (!x || x.disabled) return;
      now(x);
      Tr.sign(pv, opts[+x.dataset.k].s, '나');
      if (done) return;
      sel = +x.dataset.k;
      setBtn();
    });
    /* 손으로 대답하기: 남은 대답(최대 3개)만 후보로 두고 알아봅니다. 알아본 대답을 아바타로 보여 준 뒤 4초가 지나면 그 대답을 고른 것으로 하고,
       그 전에 손을 다시 들면 새로 봅니다. 두 번 못 알아들으면 눌러서 고르게 합니다. */
    const setHand = on => {
      clearTimeout(Play.auto); Play.dropPane();
      if (on === hand) return;
      hand = on; fails = 0; sel = -1;
      $('.pg-stage', b).classList.toggle('hand', on);
      const box = $('.tr-cam', b), btn = $('#trHand', b); box.hidden = !on;
      if (btn) btn.innerHTML = on ? `${ic('square-play')}<span class="one">눌러서 고르기</span>` : `${ic('camera')}<span class="one">손으로 대답하기</span>`;
      if (done) return;
      $('.ls-q', b).textContent = on ? '계획에 맞게 수어로 대답하세요' : '알맞은 대답을 고르세요';
      $('.pg-note', b).hidden = on;
      now(null); setBtn();
      if (!on) return;
      const left = () => opts.map((o, k) => k).filter(k => !$$('.tr-ans', b)[k].disabled);
      Play.pane = handPane(box, {
        join: true, paused: () => done || !!Sheet.cur || !!$('#layer .dlg'),
        onFail: why => { Play.pane = null; toast(why + ' 눌러서 골라 주세요.', 'err'); S.trHand = false; saveS(); setHand(false); },
        onLive: s => { if (s === 'rec' && sel >= 0) { clearTimeout(Play.auto); sel = -1; } },
        judge: act => {
          if (done) return;
          const ks = left(), r = hdLine(act, ks.map(k => opts[k].s));
          if (r.i < 0) {
            if (++fails < 2) { Play.pane.say('한 번 더 해 보세요', 'warn'); buzz(false); return; }
            toast('잘 안 보였어요. 이번에는 눌러서 골라 주세요.');
            setHand(false); return;
          }
          sel = ks[r.i]; fails = 0;
          Play.pane.say('이렇게 봤어요. 아니면 다시 해 주세요', 'ok', 4000);
          Tr.sign(pv, opts[sel].s, '나');
          clearTimeout(Play.auto); Play.auto = setTimeout(() => { if (sel >= 0 && !done && hand) choose(); }, 4000);
        }
      });
      requestAnimationFrame(() => { b.scrollTop += $('.pg-stage', b).getBoundingClientRect().bottom > b.getBoundingClientRect().bottom ? $('.pg-stage', b).getBoundingClientRect().top - b.getBoundingClientRect().top - 8 : 0; });
    };
    if (canHand) {
      $('#trHand', b).onclick = () => { S.trHand = !hand; saveS(); setHand(!hand); };
      if (S.trHand) setHand(true);
    }
    /* 문제가 끝나면 대답마다 뜻을 보여 주고, 눌러서 수어를 다시 볼 수 있게 합니다. */
    const reveal = (k, alt) => {
      setHand(false);
      if ($('#trHand', b)) $('#trHand', b).hidden = true;
      $$('.tr-ans', b).forEach((y, j) => {
        y.disabled = false; y.classList.remove('sel', 'gone');
        if (alt) y.classList.toggle('alt', j === k); else if (opts[j].ok) y.classList.add('ok'); else if (j === k) y.classList.add('bad');
        y.innerHTML = `<i class="pg-no num">${j + 1}</i><span>${esc(opts[j].ko)}</span>${ic('square-play')}`;
        y.setAttribute('aria-label', `대답 ${j + 1}, ${opts[j].ko} 수어 다시 보기`);
      });
      $('.pg-opts', b).classList.add('done');
      $('.pg-note', b).textContent = '대답을 누르면 뜻과 견주며 수어를 다시 볼 수 있어요.';
      Tr.save(1);
      /* 아래 칸이 커져도 인물과 세 대답이 함께 보이게 올립니다. */
      requestAnimationFrame(() => { b.scrollTop += $('.pg-stage', b).getBoundingClientRect().top - b.getBoundingClientRect().top - 8; });
    };
    function choose() {
      if (sel < 0 || done) return;
      const k = sel, right = opts.find(o => o.ok), o = opts[k];
      /* 계획과 다른 대답: 틀린 것으로 하지 않고 상대가 받아 줍니다. 몰라서 골랐다면 낱말을 복습에 넣을 수 있습니다. */
      if (!o.ok && o.re) {
        done = true; T.alt++;
        Tr.talk([t.who, t.q.ko, t.q.s], ['나', o.ko, o.s], [t.who, o.re.ko, o.re.s]);
        Tr.setX(o.set);
        reveal(k, true);
        buzz(true);
        heard = o.re.s; $('.pg-q span', b).textContent = '상대의 말 다시 보기';
        $('.ls-kind', b).textContent = '내가 한 말'; $('.ls-q', b).textContent = `"${o.ko}"`;
        Tr.reply(t, o, pv, [{ label: '헷갈렸어요', on: () => { playMarkBad(playDiff(right.s, o.s), T.miss); Tr.save(1); toast('헷갈린 낱말을 복습에 넣었어요'); Tr.advance(); } }]);
        return;
      }
      T.all += T.tries ? 0 : 1;
      if (opts[k].ok) {
        done = true; if (!T.tries) { T.firstOk++; playMarkOk(right.s); }
        Tr.talk([t.who, t.q.ko, t.q.s], ['나', o.ko, o.s]);
        reveal(-1);
        buzz(true);
        Play.foot({ state: 'ok', msg: `<b>맞았어요</b><span>${esc(t.who)}: "${esc(t.q.ko)}" · 나: "${esc(right.ko)}"</span>`, btns: [{ label: '계속', cls: 'pri', on: Tr.advance }] });
        return;
      }
      buzz(false);
      const end = Tr.wrong(t, b, opts, k, playDiff(right.s, opts[k].s));
      sel = -1;
      if (!end) { $$('.tr-ans', b).forEach(y => y.classList.remove('sel')); if (hand) return; Play.foot({ state: 'bad', msg: $('#pMsg').innerHTML, btns: [{ label: '대답을 먼저 보세요', cls: 'pri', off: true, on: () => {} }] }); return; }
      done = true;
      reveal(k);
      now($('.tr-ans.ok', b));
      Tr.sign(pv, right.s, '나');
      Play.foot({ state: 'bad', msg: `<b>알맞은 대답: "${esc(right.ko)}"</b><span>${esc(t.who)}: "${esc(t.q.ko)}" · 헷갈린 낱말은 복습에 넣었어요.</span>`, btns: [{ label: '계속', cls: 'pri', on: Tr.advance }] });
    }
  },
  order(t) {
    const T = Tr.T, its = t.a.s.map(w => BY_W[w]);
    let bank = rShuffle(T.X.r, its.map((it, k) => ({ it, k })));
    if (bank.every((x, i) => x.k === i)) bank = bank.slice(1).concat(bank[0]);
    const b = Play.frame(Tr.head(), `<div class="pg-wrap">
      <p class="ls-kind one">내가 할 말</p><h2 class="ls-q">"${esc(t.a.ko)}"</h2>
      <p class="dim pg-note">수어 차례대로 낱말을 놓으세요.</p>
      <div class="od"><div class="od-slots" aria-label="고른 차례"></div><div class="od-bank">${bank.map(x => `<button class="tile" data-k="${x.k}"><span class="one">${esc(x.it.w)}</span></button>`).join('')}</div></div>
      <div class="pv" hidden></div>
    </div>`);
    const slots = $('.od-slots', b), bankEl = $('.od-bank', b);
    let picked = [], done = false;
    const reset = keepFirst => {
      $$('.tile', slots).forEach(x => bankEl.appendChild(x)); picked = [];
      if (keepFirst) { const f = $(`.tile[data-k="0"]`, bankEl); if (f) { slots.appendChild(f); picked.push(0); f.disabled = true; f.classList.add('hint'); } }
    };
    $('.od', b).onclick = e => {
      const x = e.target.closest('.tile'); if (!x || done || x.disabled) return;
      if (x.parentNode === slots) { picked.splice(picked.indexOf(+x.dataset.k), 1); bankEl.appendChild(x); return; }
      picked.push(+x.dataset.k); slots.appendChild(x);
      if (picked.length !== its.length) return;
      const ok = picked.every((k, i) => its[k].w === its[i].w);
      T.all += T.tries ? 0 : 1;
      if (ok) {
        done = true; if (!T.tries) { T.firstOk++; playMarkOk(t.a.s); }
        Tr.talk(['나', t.a.ko, t.a.s]);
        Tr.save(1);
        $$('.tile', slots).forEach(y => { y.disabled = true; y.classList.add('ok'); });
        const pv = $('.pv', b); pv.hidden = false; Tr.sign(pv, t.a.s, '나');
        buzz(true);
        Play.foot({ state: 'ok', msg: `<b>맞았어요</b><span>수어를 보며 거울 앞에서 따라 해 보세요.</span>`, btns: [{ label: '계속', cls: 'pri', on: Tr.advance }] });
        return;
      }
      buzz(false);
      T.tries++;
      if (T.tries === 1) {
        reset(true);
        Play.foot({ state: 'bad', msg: `<b>차례가 달라요</b><span>첫 낱말을 놓아 두었어요. 한 번 더 해 보세요.</span>` });
        return;
      }
      done = true;
      playMarkBad(t.a.s, T.miss);
      Tr.talk(['나', t.a.ko, t.a.s]);
      T.log[T.log.length - 1].bad++;
      if (!T.inDetour) T.detour = true;
      Tr.save(1);
      $$('.tile', slots).forEach((y, i) => { y.disabled = true; y.classList.add(its[+y.dataset.k].w === its[i].w ? 'ok' : 'bad'); });
      const pv = $('.pv', b); pv.hidden = false; Tr.sign(pv, t.a.s, '나');
      Play.foot({ state: 'bad', msg: `<b>차례: ${esc(t.a.s.join(' · '))}</b><span>수어로 차례를 확인해 보세요. 낱말은 복습에 넣었어요.</span>`, btns: [{ label: '계속', cls: 'pri', on: Tr.advance }] });
    };
  },
  pick(t) {
    const T = Tr.T, opts = t.opts;
    const b = Play.frame(Tr.head(), `<div class="pg-wrap">
      ${Tr.plan(t)}
      <p class="ls-kind one">${esc(t.who)}의 물음</p><h2 class="ls-q">하고 싶은 대답을 고르세요</h2>
      <div class="ls-stage pg-stage"><div class="pv"></div><div class="pg-opts">${opts.map((o, k) => `<button class="opt pg-opt" data-k="${k}"><i class="pg-no num">${k + 1}</i><span>${esc(o.ko)}</span></button>`).join('')}</div></div>
      <p class="dim pg-note">어느 것을 골라도 괜찮아요. 고른 것에 따라 뒤 이야기가 달라져요.</p>
    </div>`);
    const pv = $('.pv', b);
    Tr.sign(pv, t.q.s, t.who);
    let done = false;
    $('.pg-opts', b).onclick = e => {
      const x = e.target.closest('.pg-opt'); if (!x || done) return;
      done = true;
      const o = opts[+x.dataset.k];
      Tr.talk([t.who, t.q.ko, t.q.s], ['나', o.ko, o.s]);
      if (o.re) Tr.talk([t.who, o.re.ko, o.re.s]);
      Tr.setX(o.set);
      Tr.save(1);
      $$('.pg-opt', b).forEach(y => { y.disabled = true; if (y === x) y.classList.add('ok'); });
      Tr.sign(pv, o.s, '나');
      Play.foot({ state: 'ok', msg: `<b>나: "${esc(o.ko)}"</b><span>내가 하는 말을 수어로 보여 줄게요.</span>`, btns: [o.re ? { label: `${jo(t.who, '이')} 하는 말 보기`, cls: 'pri', on: () => Tr.reply(t, o, pv) } : { label: '계속', cls: 'pri', on: Tr.advance }] });
    };
  },
  detour() {
    const T = Tr.T;
    T.inDetour = true;
    T.turns = T.turns.concat(T.sc.detour.turns);
    Tr.save();
    Play.frame(Tr.head(), `<div class="pg-wrap">
      <p class="ls-kind one">돌아가는 길</p><h2 class="ls-q">${esc(T.sc.detour.note)}</h2>
      <p class="dim pg-note">괜찮아요. 짧게 한 장면만 더 하고 이어 가요.</p></div>`, { btns: [{ label: '계속', cls: 'pri', on: Tr.turn }] });
  },
  sceneEnd() {
    const T = Tr.T, sc = T.sc, last = T.si === T.X.order.length - 1;
    if (sc.id === 'hotel' && T.X.weather === 'rain') T.X.umbrella = 1;
    Tr.save();
    Play.frame(sc.title, `<div class="pg-wrap"><div class="fin pg-fin"><div class="fin-ic">${ic('circle-check')}</div>
      <h2 class="one">${esc(sc.title)} 장면을 마쳤어요</h2>${sc.after ? `<p>${esc(sc.after)}</p>` : ''}<p class="dim">${esc(sc.goal.split(' · ')[0])}</p></div></div>`,
    { btns: (last ? [] : [{ label: '여기서 쉬기', on: () => { toast('여기까지 저장했어요'); Play.close(); } }]).concat({ label: last ? '여행 마치기' : '다음 장면', cls: 'pri', on: Tr.nextScene }) });
  },
  end() {
    const T = Tr.T, R = playRec().tr;
    T.over = true; R.save = null;
    /* 도시마다 마지막 여행의 이야기를 남깁니다. */
    if (!R.book || typeof R.book !== 'object') R.book = {};
    R.book[T.X.city.id] = { who: T.X.who, day: T.X.day, late: T.X.late || '', pals: T.X.pals || null, log: T.log.map(l => ({ id: l.id, title: l.title, talk: l.talk || [] })) };
    const cityId = T.X.city.id;
    const isNew = !R.cities[T.X.city.id], clean = !T.log.some(l => l.bad);
    R.n++; R.cities[T.X.city.id] = (R.cities[T.X.city.id] || 0) + 1;
    if (clean) { if (!R.clean || typeof R.clean !== 'object') R.clean = {}; R.clean[T.X.city.id] = 1; }
    Tr.dest = ''; Rk.add(RK.TRIP);
    const been = TR_CITIES.filter(c => R.cities[c.id]).length;
    saveP(); studiedToday();
    const missWords = [...T.miss].map(id => BY_ID[id]).filter(Boolean).map(it => it.w);
    const b = Play.frame('여행 앨범', `<div class="pg-wrap">
      <div class="fin pg-fin"><div class="fin-ic">${ic('circle-check')}</div><h2 class="one">${esc(T.X.city.name)} 여행을 마쳤어요</h2>
      <p class="dim one">한 번에 맞힌 것 ${T.firstOk}/${T.all}${T.alt ? ` · 계획과 다른 대답 ${T.alt}번` : ''}</p></div>
      <div class="card tr-got">${playPic('c-' + T.X.city.id, 'tr-ci', T.X.city.ic)}<div class="grow"><b class="one">${isNew ? '새 도장을 받았어요' : `${esc(T.X.city.name)} ${R.cities[T.X.city.id]}번째`}</b><span class="dim one">${been === TR_CITIES.length ? '여섯 곳의 도장을 모두 모았어요' : `도시 도장 ${been}/${TR_CITIES.length}`}${clean ? ' · 실수 없는 여행' : ''}</span></div></div>
      <button class="btn wide" id="trBook" type="button">${ic('book-open')}<span class="one">오늘 나눈 이야기 다시 보기</span></button>
      <div class="tr-album">${T.log.map(l => `<div class="tr-stamp${l.bad ? ' bad' : ''}">${ic(l.bad ? 'rotate-ccw' : 'check')}<span class="one">${esc(l.title)}</span></div>`).join('')}</div>
      ${missWords.length ? `<h3 class="sec-h one">복습에 넣은 낱말</h3>${playChips(missWords)}` : '<p class="dim pg-note">틀린 낱말 없이 다녀왔어요.</p>'}
    </div>`, { btns: [{ label: '마치기', on: () => Play.close() }, { label: '다시 떠나기', cls: 'pri', on: () => Tr.menu() }] });
    playChipClick(b);
    $('#trBook', b).onclick = () => Tr.album(cityId, Tr.menu);
  },
  /* 지난 여행에서 나눈 이야기를 장면마다 차례로 다시 봅니다. */
  album(city, back) {
    const K = (playRec().tr.book || {})[city], cs = TR_CITIES.find(c => c.id === city);
    const log = K && Array.isArray(K.log) ? K.log.filter(l => TR_IMG[l.id] && Array.isArray(l.talk) && l.talk.length) : [];
    if (!log.length) { toast('아직 남은 이야기가 없어요'); back(); return; }
    const w = TR_WITH[K.who] || TR_WITH.solo, d = TR_DAYS[K.day] ? K.day : '';
    let si = 0, li = 0;
    Tr.pals = K.pals || null;
    const show = () => {
      const l = log[si];
      const b = Play.frame(`${cs.name} 이야기`, `<div class="pg-wrap">
        <p class="ls-kind one">${esc(w.plan)}${d ? ` · ${d}` : ''} · 장면 ${si + 1}/${log.length}</p><h2 class="ls-q">${esc(l.title)}</h2>
        <div class="ls-stage pg-stage tr-book"><div class="pv"></div><div class="pg-opts tr-lines">${l.talk.map((x, k) => `<button type="button" class="opt tr-line${x[0] === '나' ? ' me' : ''}" data-k="${k}"><small class="one">${esc(x[0])}</small><span>${esc(x[1])}</span></button>`).join('')}</div></div>
      </div>`);
      const pv = $('.pv', b);
      const go = k => {
        li = k;
        const x = l.talk[k];
        $$('.tr-line', b).forEach((y, j) => y.classList.toggle('now', j === k));
        const y = $$('.tr-line', b)[k], box = $('.tr-lines', b);
        if (y && box.scrollHeight > box.clientHeight) box.scrollTop = y.offsetTop - (box.clientHeight - y.offsetHeight) / 2;
        Tr.sign(pv, x[2].filter(z => BY_W[z]), x[0], l.id);
        const end = k === l.talk.length - 1, last = end && si === log.length - 1;
        Play.foot({ btns: [{ label: '이전', off: !k && !si, on: () => { if (li) go(li - 1); else { si--; li = 0; show(); } } }, last ? { label: '마치기', cls: 'pri', on: () => back() } : { label: end ? '다음 장면' : '다음 말', cls: 'pri', on: () => { if (end) { si++; li = 0; show(); } else go(li + 1); } }] });
      };
      $('.tr-lines', b).onclick = e => { const x = e.target.closest('.tr-line'); if (x) go(+x.dataset.k); };
      go(0);
      if (innerHeight < 480) Tr.up(b);
    };
    show();
  }
};
