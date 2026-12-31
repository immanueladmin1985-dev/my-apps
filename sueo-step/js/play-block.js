'use strict';
/* 수어 막기: 낱말을 단 구름이 내려오면, 땅에 닿기 전에 그 수어를 해서 없앱니다.
   카메라: 화면에 있는 구름(모자라면 안 보이는 낱말로 네 개까지 채움)만 후보로 두고 알아봅니다. 두 번 못 알아들으면 그 구름은 손으로 눌러 없앱니다.
   터치: 구름이 한 줄로 내려오고, 아래에 나오는 수어와 같은 낱말의 구름을 누릅니다. */
const BK = {
  N: 12, LIFE: 3,
  /* fall: 땅까지 걸리는 초, gap: 다음 구름까지 초, max: 함께 떠 있는 수 */
  LEVELS: {
    slow: { label: '느리게', fall: 40, gap: 12, max: 3, note: '구름이 아주 천천히 내려와요.' },
    normal: { label: '보통', fall: 28, gap: 8, max: 3, note: '구름이 조금 더 빨리 내려와요.' },
    fast: { label: '빠르게', fall: 20, gap: 5, max: 4, note: '빨리 내려오고, 구름이 네 개까지 함께 떠요.' }
  }
};
function bkRec() {
  const R = playRec();
  if (!R.bk || typeof R.bk !== 'object') R.bk = { n: 0, hit: 0, stars: 0 };
  return R.bk;
}
/* 이 놀이에 쓸 수 있는 낱말: 견본이 있고, 구름에 한 줄로 들어가는 길이 */
function bkCan(it) { return it.g === 'word' && !!WORD_TPL[it.id] && it.w.length <= 5; }
function bkSource(src) {
  if (src === 'mine') return ITEMS.filter(it => learned(it) && bkCan(it));
  if (src === 'due') return dueItems().filter(bkCan);
  const c = COURSES.find(x => x.id === 'word');
  return [...new Set(c.units.slice(0, 14).flatMap(u => u.words || []))].map(w => BY_W[w]).filter(it => it && bkCan(it));
}
/* 한 판에 쓸 낱말. 어느 셋을 골라도 서로 안 닮은 것이 많게, 되도록 모두와 떨어진 낱말부터 넣습니다. */
function bkDeck(src, n) {
  const pool = shuffle(bkSource(src)), out = [];
  pool.forEach(it => { if (out.length < n && !out.some(x => hdSame(x, it)) && out.filter(x => hdDist(x.id, it.id) < HD_FAR).length <= 1) out.push(it); });
  return out;
}
const Bk = {
  G: null, level: 'slow', src: '', deck: null,
  busy() { return !!Bk.G && !Bk.G.over; },
  cleanup() { const G = Bk.G; Bk.G = null; if (G) { cancelAnimationFrame(G.raf); if (G.pane) G.pane.destroy(); } },
  menu() {
    Bk.cleanup();
    const R = bkRec(), srcs = [['mine', '배운 낱말'], ['due', '복습할 낱말'], ['easy', '쉬운 낱말']].filter(([k]) => k === 'easy' || bkSource(k).length >= BK.N);
    if (!srcs.some(([k]) => k === Bk.src)) { Bk.src = srcs[0][0]; Bk.deck = null; }
    if (!Bk.deck || Bk.deck.length < 6) Bk.deck = bkDeck(Bk.src, BK.N);
    const b = Play.frame('수어 막기', `<div class="pg-wrap pm bk-menu">
      <div class="card pg-hero mx-hero">${playPic('g-block', 'pg-hero-ic', 'cloud')}<div class="grow"><b class="pg-hero-t one">막은 구름 ${R.hit}개</b><span class="dim pg-sub">마친 판 ${R.n}번 · 별 ${R.stars}개</span></div><button class="btn sm" id="bkHow">${ic('circle-help')}<span class="one">방법</span></button></div>
      <div class="card pg-new">
        ${srcs.length > 1 ? `<div class="seg" id="bkSrc">${srcs.map(([k, t]) => `<button class="${Bk.src === k ? 'on' : ''}" data-k="${k}">${t}</button>`).join('')}</div>` : ''}
        <div class="seg" id="bkLv">${Object.keys(BK.LEVELS).map(k => `<button class="${Bk.level === k ? 'on' : ''}" data-k="${k}">${BK.LEVELS[k].label}</button>`).join('')}</div>
        <p class="dim pg-note" id="bkNote">${BK.LEVELS[Bk.level].note}</p>
        <div class="bk-go"><button class="btn pri lg" id="bkCam">${ic('camera')}<span class="one">카메라로 하기</span></button>
        <button class="btn lg" id="bkTap">${ic('hand')}<span class="one">눌러서 하기</span></button></div></div>
      <div class="mx-cat"><h3 class="one">이번 판 낱말</h3><span class="dim one mx-say">누르면 수어를 미리 봐요</span><button class="btn sm quiet" id="bkRe">${ic('shuffle')}<span class="one">바꾸기</span></button></div>
      <div id="bkDeck">${playChips(Bk.deck.map(it => it.w))}</div>
      <p class="dim bk-note">카메라 화면은 이 기기 안에서만 써요.</p>
    </div>`);
    const refit = Play.fit(b);
    $('#bkHow', b).onclick = () => Sheet.open('수어 막기 놀이 방법', '<div class="pg-how"><p>내려오는 구름의 낱말을 수어로 해서 땅에 닿기 전에 없애요.</p><p><b>카메라로 하기</b>: 휴대폰을 세워 두고 얼굴과 두 손이 보이게 서 주세요. 두 번 못 알아들으면 눌러서 막을 수 있어요. 카메라 화면은 이 기기 안에서만 써요.</p><p><b>눌러서 하기</b>: 아래에 나오는 수어를 보고 같은 낱말의 구름을 눌러요.</p></div>');
    const seg = (id, f) => { const s = $(id, b); if (s) s.onclick = e => { const x = e.target.closest('button'); if (!x) return; $$('button', s).forEach(y => y.classList.toggle('on', y === x)); f(x.dataset.k); }; };
    const redeck = () => { Bk.deck = bkDeck(Bk.src, BK.N); $('#bkDeck', b).innerHTML = playChips(Bk.deck.map(it => it.w)); refit(); };
    seg('#bkSrc', k => { Bk.src = k; redeck(); });
    seg('#bkLv', k => { Bk.level = k; $('#bkNote', b).textContent = BK.LEVELS[k].note; });
    $('#bkRe', b).onclick = redeck;
    $('#bkCam', b).onclick = () => Bk.start(true);
    $('#bkTap', b).onclick = () => Bk.start(false);
    playChipClick(b);
  },
  start(cam) {
    Bk.cleanup();
    const L = BK.LEVELS[Bk.level], deck = Bk.deck.slice();
    const G = Bk.G = { L, cam, left: shuffle(deck), all: deck, on: [], life: BK.LIFE, hit: 0, done: 0, n: deck.length, miss: new Set(), seen: new Set(), fails: 0, help: null, wait: true, over: false, busy: false, last: 0, since: 1e9, raf: 0, pane: null };
    const b = Play.frame('수어 막기', `<div class="bk${cam ? '' : ' tap'}">
      <div class="bk-top"><span class="fs-score"><b class="num" id="bkHit">0</b>/${G.n}</span><span class="grow dim one" id="bkSay">${cam ? '구름을 누르면 수어를 보여 줘요' : '아래 수어와 같은 구름을 누르세요'}</span><span class="fs-lives" id="bkLife"></span></div>
      <div class="bk-sky" id="bkSky"><i class="bk-land"></i></div>
      <div class="bk-side"><div class="bk-pane" id="bkPane"></div><div class="bk-help" id="bkHelp" hidden><p class="one">이 수어와 같은 구름을 누르세요</p><div class="pv"></div></div></div>
    </div>`);
    b.classList.add('bk-body');
    Bk.lives();
    $('#bkSky', b).onclick = e => { const x = e.target.closest('.bk-c'); if (x) Bk.tap(G.on.find(c => c.el === x)); };
    if (cam) {
      Bk.say('카메라를 켜고 있어요');
      G.pane = handPane($('#bkPane', b), {
        judge: Bk.judge, paused: () => Bk.G !== G || !!G.help || Bk.held(),
        onReady: () => { if (Bk.G === G) { G.wait = false; Bk.say('구름의 낱말을 수어로 해 보세요'); } },
        onFail: why => {
          if (Bk.G !== G) return;
          G.pane = null; toast(why + ' 눌러서 할게요.', 'err');
          Bk.start(false);
        }
      });
    } else { G.wait = false; $('#bkPane', b).hidden = true; Bk.wave(); }
    G.raf = requestAnimationFrame(Bk.tick);
  },
  say(x) { const el = $('#bkSay'); if (el) el.textContent = x; },
  lives() { const G = Bk.G; $('#bkLife').innerHTML = Array.from({ length: BK.LIFE }, (_, i) => `<i class="${i < G.life ? 'on' : ''}"></i>`).join(''); $('#bkLife').setAttribute('aria-label', `남은 기회 ${G.life}번`); $('#bkHit').textContent = G.hit; },
  /* 창이 떠 있거나 앱이 뒤로 가 있으면 멈춥니다. */
  held() { return document.hidden || !!Sheet.cur || !!$('#layer .dlg'); },
  add(it, x, y) {
    const G = Bk.G, el = document.createElement('button');
    el.type = 'button'; el.className = 'bk-c'; el.innerHTML = `<b class="one">${esc(it.w)}</b>`;
    $('#bkSky').appendChild(el);
    const W = $('#bkSky').clientWidth, room = Math.max(0, W - el.offsetWidth - 16), c = { it, el, y: y || 0, x: 8 + room * x };
    el.style.left = Math.round(c.x) + 'px';
    G.on.push(c); Bk.place(c);
    return c;
  },
  place(c) { const H = $('#bkSky').clientHeight - 10 - c.el.offsetHeight; c.el.style.transform = `translateY(${Math.round(-c.el.offsetHeight + (H + c.el.offsetHeight) * c.y)}px)`; },
  /* 다음 구름: 지금 떠 있는 낱말과 안 닮은 것부터 */
  next(any) {
    const G = Bk.G, now = G.on.map(c => c.it);
    let k = G.left.findIndex(it => hdFar(it, now));
    if (k < 0) { if (now.length && !any) return false; k = 0; }
    const [it] = G.left.splice(k, 1), prev = G.on[G.on.length - 1];
    let x = Math.random(); if (prev && Math.abs(x - G.lastX) < 0.35) x = G.lastX > 0.5 ? x * 0.4 : 0.6 + x * 0.4;
    G.lastX = x; Bk.add(it, x, 0.15); G.since = 0;
    return true;
  },
  tick(t) {
    const G = Bk.G; if (!G || G.over) return;
    const dt = Math.min(0.1, (t - (G.last || t)) / 1000); G.last = t;
    if (!G.wait && !G.help && !Bk.held()) {
      /* 수어를 하는 동안에는 천천히 내려옵니다. */
      const v = dt / (G.cam ? G.L.fall : G.L.fall * 0.6) * (G.cam && $('.ph-say') && !$('.ph-say').hidden ? 0.35 : 1);
      G.on.forEach(c => { c.y += v; Bk.place(c); });
      const low = G.on.filter(c => c.y >= 1);
      if (low.length) { if (G.cam) low.forEach(Bk.fall); else Bk.fallWave(); if (Bk.G !== G || G.over) return; }
      if (G.cam) {
        G.since += dt;
        const top = G.on.length ? Math.min(...G.on.map(c => c.y)) : 1;
        if (G.left.length && G.on.length < G.L.max && (G.since >= G.L.gap || !G.on.length) && top > 0.34) Bk.next();
      }
      G.on.forEach(c => c.el.classList.toggle('low', G.cam && G.on.length > 1 && c.y === Math.max(...G.on.map(x => x.y))));
    }
    G.raf = requestAnimationFrame(Bk.tick);
  },
  drop(c, cls) { const G = Bk.G; G.on = G.on.filter(x => x !== c); c.el.classList.add(cls); c.el.disabled = true; setTimeout(() => c.el.remove(), 420); },
  hit(c, clean) {
    const G = Bk.G;
    G.hit++; G.done++; G.fails = 0;
    if (clean && !G.seen.has(c.it.id) && !G.miss.has(c.it.id)) playMarkOk([c.it.w]);
    Bk.drop(c, 'hit'); buzz(true); Bk.lives(); Bk.say(`${c.it.w}, 막았어요`);
    Bk.check();
  },
  fall(c) {
    const G = Bk.G;
    G.life--; G.done++; G.fails = 0;
    playMarkBad([c.it.w], G.miss);
    Bk.drop(c, 'miss'); buzz(false); Bk.lives(); Bk.say(`${c.it.w}, 놓쳤어요`);
    Bk.check();
  },
  check() { const G = Bk.G; if (G.life <= 0 || G.done >= G.n) Bk.end(); },
  /* 카메라로 담은 동작 하나. 알아봤으면 true */
  judge(act, end) {
    const G = Bk.G; if (!G || G.over || G.help || !G.on.length) return false;
    const now = G.on.map(c => c.it), more = [];
    /* 떠 있는 구름이 적으면 안 보이는 낱말을 후보에 더해서, 아무 동작이나 구름을 없애지 않게 합니다. */
    G.all.forEach(it => { if (now.length + more.length < 4 && !now.includes(it) && hdFar(it, now.concat(more))) more.push(it); });
    const r = hdWord(act, now.concat(more).map(it => it.id)), c = r.i >= 0 ? G.on[r.i] : null;
    if (c) { G.pane.say(c.it.w, 'ok'); Bk.hit(c, true); return true; }
    if (!end) return false;
    G.fails++;
    if (G.fails < 2) { G.pane.say('한 번 더 해 보세요', 'warn'); buzz(false); return false; }
    Bk.helpOn();
    return false;
  },
  /* 두 번 못 알아들었을 때: 구름을 멈추고 수어를 보여 준 뒤 눌러서 고르게 합니다. */
  helpOn() {
    const G = Bk.G;
    G.fails = 0;
    for (let i = 0; i < 3 && G.on.length < 3 && G.left.length; i++) {
      if (!Bk.next(true)) break;
    }
    /* 겹치지 않게 위아래로 벌려 놓습니다. */
    G.on.slice().sort((a, b) => b.y - a.y).reduce((y, c, i) => { c.y = i ? Math.min(c.y, y) : Math.max(c.y, 0.6); Bk.place(c); return c.y - 0.22; }, 1);
    const c = G.on.slice().sort((a, b) => b.y - a.y)[0];
    G.help = { c, bad: 0 };
    Bk.say('이번에는 눌러서 막아요');
    Bk.sign(c.it);
    $('#bkPane').classList.add('off');
  },
  sign(it) { const h = $('#bkHelp'); h.hidden = false; Play.play($('.pv', h), [it.w], { avatar: true, quiz: true, first: true }); },
  helpOff() { const G = Bk.G; G.help = null; Play.dropPlayer(); $('#bkHelp').hidden = true; $('#bkPane').classList.remove('off'); },
  tap(c) {
    const G = Bk.G; if (!c || !G || G.over || G.wait) return;
    if (G.help) {
      if (c === G.help.c) { const bad = G.help.bad; if (G.cam) Bk.helpOff(); else G.help = null; if (G.cam) Bk.hit(c, !bad); else Bk.waveHit(c, !bad); return; }
      Bk.wrong(c, G.help); return;
    }
    if (G.cam) {
      /* 수어 보기: 뜻이 아니라 수어를 보는 것이라, 본 낱말은 맞힌 것으로 적지 않고 복습에 넣습니다. */
      if (!G.seen.has(c.it.id)) { G.seen.add(c.it.id); playMarkBad([c.it.w], G.miss); }
      let pl = null;
      Sheet.open(c.it.w, '<div class="pv"></div><p class="dim">창을 닫으면 구름이 다시 내려와요. 본 낱말은 복습에 넣었어요.</p>', box => { pl = makePlayer($('.pv', box), { avatar: true }); pl.play([c.it]); }, { onClose: () => { if (pl) pl.destroy(); } });
      return;
    }
    const w = G.goal; if (!w) return;
    if (c === w.c) Bk.waveHit(c, !w.bad); else Bk.wrong(c, w);
  },
  wrong(c, st) {
    const G = Bk.G;
    st.bad++; buzz(false);
    playMarkBad([st.c.it.w], G.miss);
    c.el.classList.remove('no'); void c.el.offsetWidth; c.el.classList.add('no');
    Bk.say(`${jo(c.it.w, '은')} 다른 수어예요`);
    if (st.bad >= 2) st.c.el.classList.add('ans');
  },
  /* ----- 터치: 구름이 한 줄로 내려옵니다 ----- */
  wave() {
    const G = Bk.G;
    G.on.forEach(c => c.el.remove()); G.on = [];
    if (!G.left.length) return;
    const it = G.left.shift(), n = Math.min(G.L.max, 4), mates = [];
    shuffle(G.all).concat(shuffle(bkSource('easy'))).forEach(x => { if (mates.length < n - 1 && x !== it && !mates.includes(x) && !hdSame(x, it)) mates.push(x); });
    const row = shuffle([it].concat(mates)), W = $('#bkSky').clientWidth, two = W < 420 && n > 3;
    row.forEach((x, k) => {
      const c = Bk.add(x, 0, two ? (k > 1 ? 0 : 0.2) : 0.04 * (k % 2)), cols = two ? 2 : n, i = two ? k % 2 : k, lane = W / cols;
      c.x = lane * i + (lane - c.el.offsetWidth) / 2; c.el.style.left = Math.round(c.x) + 'px';
      if (x === it) G.goal = { c, bad: 0 };
    });
    Bk.sign(it);
  },
  waveHit(c, clean) {
    const G = Bk.G;
    G.goal = null;
    G.on.filter(x => x !== c).forEach(x => Bk.drop(x, 'gone'));
    Bk.hit(c, clean);
    if (Bk.G === G && !G.over) setTimeout(() => { if (Bk.G === G && !G.over) Bk.wave(); }, 700);
  },
  fallWave() {
    const G = Bk.G, w = G.goal; if (!w) { return; }
    G.goal = null;
    G.on.filter(x => x !== w.c).forEach(x => Bk.drop(x, 'gone'));
    Bk.fall(w.c);
    if (Bk.G === G && !G.over) setTimeout(() => { if (Bk.G === G && !G.over) Bk.wave(); }, 900);
  },
  end() {
    const G = Bk.G, R = bkRec(), lost = BK.LIFE - G.life, win = G.life > 0, stars = win ? 3 - lost : 0;
    G.over = true;
    cancelAnimationFrame(G.raf);
    R.hit += G.hit; if (win) R.n++; R.stars += stars; Rk.add(stars * RK.STAR);
    saveP(); studiedToday();
    const missWords = [...G.miss].map(id => BY_ID[id]).filter(Boolean).map(it => it.w), n = G.n;
    setTimeout(() => {
      if (Bk.G !== G) return;
      if (G.pane) { G.pane.destroy(); G.pane = null; }
      const b = Play.frame('수어 막기', `<div class="pg-wrap">
        <div class="fin pg-fin"><div class="fin-ic">${ic(win ? 'circle-check' : 'cloud')}</div>
        <h2 class="one">${win ? '구름을 모두 막았어요' : '구름이 땅에 닿았어요'}</h2>
        <div class="pg-stars" aria-label="별 ${stars}개">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}">${ic('star')}</i>`).join('')}</div>
        <p class="dim one">막은 구름 ${G.hit}/${n} · 별 ${R.stars}개</p></div>
        ${missWords.length ? `<h3 class="sec-h one">복습에 넣은 낱말</h3>${playChips(missWords)}` : '<p class="dim pg-note">틀린 낱말 없이 막았어요.</p>'}
      </div>`, { btns: [{ label: '마치기', on: () => Play.close() }, { label: '한 판 더', cls: 'pri', on: () => { Bk.deck = null; Bk.menu(); } }] });
      playChipClick(b);
    }, 650);
  }
};
