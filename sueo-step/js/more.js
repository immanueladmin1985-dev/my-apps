'use strict';
/* 더한 기능: 빨리 읽기 놀이, 지문자로 쓰기, 수어로 답하기, 내 기록 화면 */

/* 지문자로 쓸 수 있는 낱말(모든 글자에 지문자 영상이 있는 낱말) */
function canSpell(w) { const js = toJamo(w); return js.length >= 2 && js.length <= 7 && js.every(j => BY_W[j] && BY_W[j].g === 'letter'); }
let SPELL_POOL = null;
function spellPool() {
  if (SPELL_POOL) return SPELL_POOL;
  const set = new Set();
  COURSES.forEach(c => c.units.forEach(u => (u.spell || []).forEach(w => set.add(w))));
  ITEMS.filter(it => it.g === 'word' && /^[가-힣]{1,3}$/.test(it.w)).forEach(it => set.add(it.w));
  SPELL_POOL = Array.from(set).filter(canSpell);
  return SPELL_POOL;
}
function fastOptions(word) {
  const n = toJamo(word).length, pool = spellPool().filter(w => w !== word);
  const near = shuffle(pool.filter(w => Math.abs(toJamo(w).length - n) <= 1));
  const out = [word];
  near.concat(shuffle(pool)).forEach(w => { if (out.length < 4 && !out.includes(w)) out.push(w); });
  return shuffle(out);
}

/* ---------- 빨리 읽기 놀이 ---------- */
/* 놀이 종류: spell 지문자, num 지숫자 */
function fastBest(mode) { return (mode === 'num' ? P.fastBestNum : P.fastBest) || 0; }
function numPool() { return ITEMS.filter(it => it.g === 'number'); }
function numOptions(it) {
  const v = +it.w, pool = numPool().filter(x => x !== it);
  const near = shuffle(pool.filter(x => Math.abs(+x.w - v) <= (v > 20 ? 30 : 5)));
  const out = [it];
  near.concat(shuffle(pool)).forEach(x => { if (out.length < 4 && !out.includes(x)) out.push(x); });
  return shuffle(out);
}
function gameSheet() {
  const row = (m, icn, t, d) => `<button class="card act" data-m="${m}">${actPic(m === 'num' ? 'm-num' : 'm-spell', icn)}<span class="act-t"><b class="one">${t}</b><span class="dim">${d} · 가장 높은 점수 <span class="num">${fastBest(m)}</span></span></span>${ic('chevron-right')}</button>`;
  Sheet.open('빨리 읽기 놀이', `<p class="dim">맞힐수록 수어가 빨라지고, 세 번 틀리면 끝나요.</p>
    <div class="gm-list">${row('spell', 'list-checks', '지문자', '지문자로 쓴 낱말 읽기')}${row('num', 'hash', '지숫자', '1부터 100까지 수 읽기')}</div>`, box => {
    $('.gm-list', box).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; Sheet.close(); Lesson.startGame(b.dataset.m); };
  });
}
Lesson.startGame = function (mode) {
  mode = mode === 'num' ? 'num' : 'spell';
  Lesson.game = { mode, score: 0, lives: 3, best: fastBest(mode), used: [] };
  Lesson.open({ id: '', name: '빨리 읽기 놀이', game: true }, [Lesson.nextFast()]);
};
Lesson.nextFast = function () {
  const G = Lesson.game;
  if (G.mode === 'num') {
    const all = numPool(), pool = all.filter(x => !G.used.includes(x.id));
    const it = pick(pool.length ? pool : all);
    G.used.push(it.id); if (G.used.length > 12) G.used.shift();
    return { k: 'fastn', it };
  }
  const pool = spellPool().filter(w => !G.used.includes(w));
  const w = pick(pool.length ? pool : spellPool());
  G.used.push(w); if (G.used.length > 30) G.used.shift();
  return { k: 'fast', word: w };
};
/* 지문자를 이어 할 때 글자마다 멈춰 보여 주는 장면 수(1초에 30장면). 빨라지면 같이 짧아집니다. */
const FAST_STAY = 14;
function fastTop(G, speed) {
  return `<div class="fs-top"><span class="fs-score">점수 <b class="num">${G.score}</b></span><span class="fs-speed num">빠르기 ${speed.toFixed(1)}배</span><span class="fs-lives" aria-label="남은 기회 ${G.lives}번">${[0, 1, 2].map(k => `<i class="${k < G.lives ? 'on' : ''}"></i>`).join('')}</span></div>`;
}
STEP.fastn = function (s, body) {
  const G = Lesson.game, speed = Math.min(2, 1 + G.score * 0.08), opts = numOptions(s.it);
  body.innerHTML = `${fastTop(G, speed)}
    <h2 class="ls-q">이 지숫자는 몇일까요?</h2>
    <div class="ls-stage"><div class="pv"></div><div class="opts">${opts.map((o, k) => `<button class="opt big" data-k="${k}" data-hn="${handNum(k)}">${hnBadge(k)}<span class="one">${esc(o.w)}</span></button>`).join('')}</div></div>`;
  Lesson.player = makePlayer($('.pv', body), { noSlow: true, avatar: true, first: true, quiz: true, stay: FAST_STAY }); Lesson.player.setRate(speed); Lesson.player.play([s.it]);
  body.querySelector('.opts').onclick = e => {
    const b = e.target.closest('.opt'); if (!b || Lesson.cur.done) return;
    const sel = +b.dataset.k, ok = opts[sel] === s.it;
    $$('.opt', body).forEach((x, k) => { x.disabled = true; if (opts[k] === s.it) x.classList.add('ok'); else if (k === sel) x.classList.add('bad'); });
    if (ok) G.score++; else G.lives--;
    if (G.lives > 0) Lesson.q.push(Lesson.nextFast());
    Lesson.answer({ ok, answer: s.it.w, wait: ok ? 700 : 1600 });
  };
  Lesson.foot('wait');
  return {};
};
STEP.fast = function (s, body) {
  const G = Lesson.game, speed = Math.min(2, 1 + G.score * 0.08), opts = fastOptions(s.word);
  const js = toJamo(s.word).map(j => BY_W[j]);
  body.innerHTML = `${fastTop(G, speed)}
    <h2 class="ls-q">지문자로 쓴 낱말을 고르세요</h2>
    <div class="ls-stage"><div class="pv"></div><div class="opts">${opts.map((o, k) => `<button class="opt" data-k="${k}" data-hn="${handNum(k)}">${hnBadge(k)}<span class="one">${esc(o)}</span></button>`).join('')}</div></div>`;
  Lesson.player = makePlayer($('.pv', body), { noSlow: true, avatar: true, first: true, quiz: true, stay: FAST_STAY }); Lesson.player.setRate(speed); Lesson.player.play(js, { seq: true });
  body.querySelector('.opts').onclick = e => {
    const b = e.target.closest('.opt'); if (!b || Lesson.cur.done) return;
    const sel = +b.dataset.k, ok = opts[sel] === s.word;
    $$('.opt', body).forEach((x, k) => { x.disabled = true; if (opts[k] === s.word) x.classList.add('ok'); else if (k === sel) x.classList.add('bad'); });
    if (ok) G.score++; else G.lives--;
    if (G.lives > 0) Lesson.q.push(Lesson.nextFast());
    Lesson.answer({ ok, answer: s.word, note: ok ? '' : esc(toJamo(s.word).join(' ')), wait: ok ? 700 : 1600 });
  };
  Lesson.foot('wait');
  return {};
};
function fastFinish() {
  const G = Lesson.game, rec = G.score > fastBest(G.mode);
  if (rec) { if (G.mode === 'num') P.fastBestNum = G.score; else P.fastBest = G.score; saveP(); }
  Rk.add(Math.min(RK.FAST, G.score));
  $('#lBar').style.width = '100%';
  $('#lBody').innerHTML = `<div class="fin">
    <div class="fin-ic">${ic('sparkles')}</div>
    <h2 class="one">${rec && G.score ? '새 기록이에요' : '놀이를 마쳤어요'}</h2><p class="fin-name one">빨리 읽기 놀이 · ${G.mode === 'num' ? '지숫자' : '지문자'}</p>
    <div class="fin-stats fin-2">
      <div><b class="num">${G.score}</b><span class="one">이번 점수</span></div>
      <div><b class="num">${fastBest(G.mode)}</b><span class="one">가장 높은 점수</span></div>
    </div>
    <button class="btn wide fin-again" id="fsAgain">${ic('rotate-ccw')}<span>다시 하기</span></button>
  </div>`;
  $('#fsAgain').onclick = () => Lesson.startGame(G.mode);
  Lesson.cur = { finish: true };
  Lesson.foot('', '', '마치기');
  fitLater($('#lBody'));
}

/* ---------- 지문자로 쓰기 ---------- */
Lesson.startWrite = function () {
  const ws = shuffle(spellPool().filter(w => toJamo(w).length <= 6)).slice(0, 6);
  Lesson.open({ id: '', name: '지문자로 쓰기' }, ws.map(w => ({ k: 'write', word: w })));
};
STEP.write = function (s, body) {
  const js = toJamo(s.word), letters = ITEMS.filter(x => x.g === 'letter').map(x => x.w);
  let k = 0, hold = 0, lockJ = '', last = 0;
  const hinted = new Set();
  body.innerHTML = `<p class="ls-kind one">지문자로 쓰기</p><h2 class="ls-q">이 낱말을 지문자로 한 글자씩 해 보세요</h2>
    <div class="ls-stage"><div class="cam wr-cam"><video class="cam-v" playsinline muted></video><div class="cam-off"><p class="dim">카메라를 켜고 있어요</p></div><span class="wr-now" hidden></span></div>
    <div class="wr"><b class="wr-w">${esc(s.word)}</b>
      <div class="wr-slots">${js.map((j, i) => `<span class="wr-s${i === 0 ? ' cur' : ''}">${esc(j)}</span>`).join('')}</div>
      <p class="dim wr-tip">글자 손 모양을 잠깐 들고 있으면 한 칸씩 채워져요.</p>
      <div class="wr-acts"><button class="btn" type="button" data-a="hint">${ic('eye')}<span>힌트</span></button><button class="btn quiet" type="button" data-a="skip"><span>건너뛰기</span></button></div></div></div>`;
  const v = $('.cam-v', body), cam = $('.cam', body), off = $('.cam-off', body), now = $('.wr-now', body);
  const slots = $$('.wr-s', body);
  const me = {};
  const alive = () => Lesson.cur === me && !me.done && curScreen === 'lesson' && v.isConnected;
  const paint = () => slots.forEach((x, i) => { x.classList.toggle('ok', i < k); x.classList.toggle('cur', i === k); x.classList.toggle('hint', hinted.has(i)); });
  const finish = () => {
    js.forEach((j, i) => mark(BY_W[j], !hinted.has(i)));
    Lesson.answer({ ok: !hinted.size, title: hinted.size ? '다 썼어요' : '잘 썼어요', note: hinted.size ? '힌트를 본 글자는 복습에 넣었어요.' : '', wait: 1200 });
  };
  const loop = () => {
    if (!alive()) return;
    const t = performance.now();
    if (t - last >= 80 && v.readyState >= 2) {
      last = t;
      let res = null, r = null;
      try { res = Hands.detect(v, t); r = res && classify(res.f, letters); } catch (e) { res = null; }
      const j = r && r.loose ? r.j : '';
      now.hidden = !j; if (j) now.textContent = '보이는 손 모양 ' + j;
      if (!j) lockJ = '';
      const want = js[k], good = j && (j === want || TWINS[want] === j) && j !== lockJ;
      hold = good ? hold + 1 : 0;
      if (hold >= 6) { hold = 0; lockJ = j; k++; buzz(true); paint(); if (k >= js.length) { finish(); return; } }
    }
    requestAnimationFrame(loop);
  };
  body.querySelector('.wr-acts').onclick = e => {
    const b = e.target.closest('button'); if (!b || me.done) return;
    if (b.dataset.a === 'skip') { js.forEach(j => mark(BY_W[j], false)); Lesson.answer({ ok: false, answer: s.word, note: esc(js.join(' ')) }); return; }
    hinted.add(k); paint();
    let pl = null;
    Sheet.open(`${js[k]} 지문자`, '<div class="pv"></div>', box => { pl = makePlayer($('.pv', box)); pl.play([BY_W[js[k]]]); }, { onClose: () => { if (pl) pl.destroy(); } });
  };
  HandIn.paused = true;
  Cam.start(v).then(() => { off.hidden = true; camAspect(v, cam, body); return Hands.load(); }).then(() => { if (alive()) loop(); })
    .catch(e => { off.hidden = false; off.querySelector('p').textContent = e && e.name ? Cam.why(e) : '손 인식을 불러오지 못했어요. 건너뛰기를 눌러 주세요.'; });
  Lesson.foot('wait');
  return me;
};

/* ---------- 수어로 답하기 ---------- */
STEP.sign = function (s, body) {
  const it = s.it;
  body.innerHTML = `<p class="ls-kind one">수어로 답하기</p><h2 class="ls-q">이 뜻을 수어로 해 보세요 <span class="chip">${esc(it.w)}</span></h2>
    <div class="mir"><div class="pv" hidden></div><div class="cam"><video class="cam-v" playsinline muted></video><div class="cam-off"><p class="dim">카메라를 켜고 있어요</p></div></div></div>`;
  const v = $('.cam-v', body), cam = $('.cam', body), off = $('.cam-off', body), pv = $('.pv', body);
  const me = {};
  const ov = document.createElement('div'); ov.className = 'cam-ov'; ov.innerHTML = '<div class="cp-res col"></div>'; cam.appendChild(ov);
  /* 결과가 나온 뒤 '다시 해 보기': 연습으로만 한 번 더 채점합니다(기록은 처음 결과 그대로). */
  const addAgain = () => {
    const box = $('.cp-res', ov); if (!box || Lesson.cur !== me) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn sm sg-again'; b.innerHTML = `${ic('rotate-ccw')}<span>다시 해 보기</span>`;
    b.onclick = () => {
      if (Grader.busy) return;
      Framer.start(v, cam);
      Grader.run({ video: v, it, box }).then(() => { if (Lesson.cur !== me) return; Framer.stop(); addAgain(); fitLater(body); });
    };
    (box.querySelector('.sg-acts') || box).appendChild(b);
  };
  Cam.start(v).then(() => {
    off.hidden = true; camAspect(v, cam, body); Framer.start(v, cam);
    return Grader.run({ video: v, it, box: $('.cp-res', ov) });
  }).then(r => {
    if (Lesson.cur !== me || me.done) return;
    Framer.stop();
    addAgain();
    const ok = !!(r && !r.none && r.grade <= 1);
    mark(it, ok);
    pv.hidden = false; Lesson.player = makePlayer(pv, { avatar: true }); Lesson.player.play([it]);
    Lesson.answer({ ok, title: ok ? (r.grade === 0 ? '잘했어요' : '거의 맞아요') : (r && r.none ? '손이 잘 보이지 않았어요' : '다시 해 볼 만해요'), note: '사전 영상과 견주어 보세요.', stay: true });
    fitLater(body);
  }).catch(e => { off.hidden = false; off.querySelector('p').textContent = Cam.why(e); });
  Lesson.foot('wait');
  $('#lSkip').hidden = false;
  return me;
};

/* ---------- 내 기록 ---------- */
function renderRecord() {
  const m = $('#rMain'), all = ITEMS.filter(learned), g = goal(), today = todayCount(), days = new Set(P.days);
  const miss = all.filter(it => P.items[it.id].bad > 0).sort((a, b) => P.items[b.id].bad - P.items[a.id].bad).slice(0, 10);
  const names = ['일', '월', '화', '수', '목', '금', '토'];
  const start = addDays(dayStr(), -29), sp = start.split('-').map(Number), pad = new Date(sp[0], sp[1] - 1, sp[2]).getDay();
  let cal = names.map(n => `<small>${n}</small>`).join('') + '<i></i>'.repeat(pad);
  for (let k = 0; k < 30; k++) {
    const d = addDays(start, k), n = (P.log && P.log[d]) || 0;
    const lv = n >= g ? 2 : (n || days.has(d)) ? 1 : 0;
    cal += `<span class="rc-d lv${lv}${k === 29 ? ' today' : ''}" title="${d}">${+d.slice(8)}</span>`;
  }
  m.innerHTML = `<div class="fin-stats rc-stats">
      <div><b class="num">${all.length}</b><span class="one">배운 낱말</span></div>
      <div><b class="num">${P.lessons || 0}</b><span class="one">마친 레슨</span></div>
      <div><b class="num">${streak()}<small>일</small></b><span class="one">연속 공부</span></div>
    </div>
    <div class="card rc-goal"><div class="today-h"><div class="grow"><b class="one">오늘 ${today}/${g} 레슨</b><span class="dim one">하루 목표를 바꿀 수 있어요</span></div></div>
      <div class="seg" id="rGoal">${[1, 2, 3, 5].map(n => `<button class="${n === g ? 'on' : ''}" data-n="${n}">${n}개</button>`).join('')}</div></div>
    <h3 class="sec-h one">지난 30일</h3>
    <div class="card rc-cal">${cal}</div>
    <p class="dim rc-key"><i class="lv1"></i>공부한 날 <i class="lv2"></i>목표를 채운 날</p>
    <h3 class="sec-h one">과정별 진도</h3>
    <div class="card rc-prog">${COURSES.map(c => { const d = c.units.filter(unitDone).length; return `<div class="rc-p"><span class="one">${esc(c.name)}</span><div class="bar"><i style="width:${Math.round((d / c.units.length) * 100)}%"></i></div><span class="num dim">${d}/${c.units.length}</span></div>`; }).join('')}</div>
    <h3 class="sec-h one">자주 틀린 낱말</h3>
    ${miss.length ? `<div class="wlist">${miss.map(it => `<button class="wrow" data-id="${esc(it.id)}"><b class="one">${esc(it.w)}</b><span class="dim one">틀림 ${P.items[it.id].bad}번 · 맞힘 ${P.items[it.id].ok}번</span>${ic('chevron-right')}</button>`).join('')}</div>` : '<p class="dim empty">아직 틀린 낱말이 없어요.</p>'}`;
  $('#rGoal').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.goal = +b.dataset.n; saveS(); renderRecord(); };
  const wl = $('.wlist', m); if (wl) wl.onclick = e => { const b = e.target.closest('.wrow'); if (b) wordSheet(BY_ID[b.dataset.id]); };
}

/* 레슨을 마친 화면에 다시 볼 낱말 (최대 10개) */
function finSeen() {
  const u = Lesson.unit;
  if (!u || u.game) return [];
  if (u.id) return unitItems(u).slice(0, 10);
  const seen = [];
  (Lesson.q || []).forEach(s => [s.it].concat(s.its || []).forEach(it => { if (it && it.id && !seen.includes(it)) seen.push(it); }));
  return seen.slice(0, 10);
}

/* 주제 골라 풀기: 한 주제의 낱말만 섞어서 풀어요 */
function practiceThemes() {
  const out = [{ key: 'letter', name: '지문자', items: ITEMS.filter(it => it.g === 'letter') }, { key: 'number', name: '지숫자', items: ITEMS.filter(it => it.g === 'number') }];
  const c = COURSES.find(x => x.id === 'word');
  (c ? c.units : []).forEach(u => {
    if (!u.theme || !u.words) return;
    let t = out.find(x => x.name === u.theme);
    if (!t) { t = { key: 't:' + u.theme, name: u.theme, items: [] }; out.push(t); }
    u.words.forEach(w => { const it = BY_W[w]; if (it && !t.items.includes(it)) t.items.push(it); });
  });
  return out.filter(t => t.items.length >= 3);
}
function themePracticeSheet() {
  const ts = practiceThemes();
  const cell = t => { const n = t.items.filter(learned).length; return `<button class="tp-b" data-k="${esc(t.key)}">${themeImg(t.name, 'tp-ic') || `<span class="tp-ic tp-gl">${ic(t.key === 'number' ? 'hash' : 'list-checks')}</span>`}<span class="tp-t"><b class="one">${esc(t.name)}</b><small class="dim one">배운 낱말 <span class="num">${n}/${t.items.length}</span></small></span></button>`; };
  Sheet.open('주제 골라 풀기', `<p class="dim">고른 주제의 낱말을 섞어서 10문제까지 풀어요. 배운 낱말을 먼저 넣어요.</p>
    <div class="tp-grid">${ts.map(cell).join('')}</div>`, box => {
    $('.tp-grid', box).onclick = e => {
      const b = e.target.closest('.tp-b'); if (!b) return;
      const t = ts.find(x => x.key === b.dataset.k); if (!t) return;
      const done = shuffle(t.items.filter(learned)), rest = shuffle(t.items.filter(it => !learned(it)));
      Sheet.close(); Lesson.startReview(done.concat(rest).slice(0, 10), t.name + ' 연습');
    };
  });
}

/* ---------- 표정과 몸짓 알아 두기 ----------
   한국수어는 손뿐 아니라 얼굴 표정과 고개 움직임(비수지 신호)으로도 뜻을 나타냅니다. 문장 단원을 처음 열 때 한 번 보여 주고, 낱말장에서 다시 열 수 있습니다.
   내용 출처: 국립국어원 「새국어생활」 2013년 여름호 한국수어 문법 글, 한국수어 비수지 신호 연구(2009). 채점은 표정을 보지 않습니다. */
const NMS_EX = [
  { label: '이름이 뭐예요?', sent: '이름이 뭐예요?' },
  { label: '화장실이 어디예요?', sent: '화장실이 어디예요?' },
  { label: '반갑다', word: '반갑다' },
  { label: '먹다', word: '먹다' }
];
function nmsSheet(after) {
  let pl = null;
  const ex = NMS_EX.filter(x => (x.sent ? SENTENCES.some(s => s.ko === x.sent) : BY_W[x.word]));
  Sheet.open('표정과 몸짓 알아 두기', `<div class="how nms">
    <p>수어는 손만으로 말하지 않아요. 얼굴 표정과 고개 움직임이 질문, 부정, 정도 같은 뜻을 더해요. 손 모양이 같아도 표정이 다르면 다른 낱말이 되기도 해요.</p>
    <h3 class="sec-h one">예, 아니오로 묻기</h3>
    <p>눈썹을 올리고 얼굴을 조금 앞으로 내밀며 해요. 같은 손동작도 이 표정을 하면 "오세요?"처럼 묻는 말이 돼요.</p>
    <h3 class="sec-h one">무엇, 어디로 묻기</h3>
    <p>무엇, 어디, 누구, 언제 같은 낱말을 할 때 묻는 표정을 함께 지어요. 표정 없이 손만 하면 묻는 말로 잘 전해지지 않아요.</p>
    <h3 class="sec-h one">아니라고 하기</h3>
    <p>낱말을 하면서 고개를 저으면 "안 ~해요"가 돼요. 예를 들어 '먹다'를 하며 고개를 저으면 '먹지 않다'예요. 이때 표정도 함께 어두워져요.</p>
    <h3 class="sec-h one">정도와 느낌</h3>
    <p>움직임의 빠르기와 표정으로 '빨리', '많이' 같은 정도를 나타내요. 반갑다, 기쁘다처럼 감정을 나타내는 낱말은 그 감정이 얼굴에도 드러나야 자연스러워요.</p>
    <h3 class="sec-h one">연습할 때</h3>
    <p>거울 연습에서 손뿐 아니라 얼굴도 사전 영상과 견주어 보세요. 앱의 채점은 표정을 보지 않으니, 표정은 영상을 보고 직접 맞춰 봐야 해요.</p>
    ${ex.length ? `<h3 class="sec-h one">예시 영상</h3><div class="chips nms-ex">${ex.map((x, k) => `<button class="chip" data-k="${k}">${esc(x.label)}</button>`).join('')}</div><div class="pv nms-pv" hidden></div>
    <p class="dim">예시는 사전의 낱말 영상을 이어 보여 줘요. 사전 영상에 담긴 표정을 눈여겨보세요.</p>` : ''}
    <p class="dim nms-src">출처: 국립국어원 「새국어생활」(2013), 한국수어 비수지 신호 연구(2009)</p>
  </div>`, box => {
    const exBox = $('.nms-ex', box);
    if (exBox) exBox.onclick = e => {
      const b = e.target.closest('.chip'); if (!b) return;
      const x = ex[+b.dataset.k], pv = $('.nms-pv', box);
      const its = x.sent ? SENTENCES.find(s => s.ko === x.sent).signs.map(w => BY_W[w]).filter(Boolean) : [BY_W[x.word]];
      pv.hidden = false;
      if (!pl) pl = makePlayer(pv);
      pl.play(its, its.length > 1 ? { seq: true } : undefined);
      $$('.chip', exBox).forEach(c => c.classList.toggle('on', c === b));
    };
  }, { onClose: () => { if (pl) pl.destroy(); if (after) after(); } });
}

/* ---------- 상황별 대화 ---------- */
/* 보기 3개: 맞는 줄과, 다른 대화에서 고른 줄 2개(대답 고르기는 대답 줄에서만) */
function dlgOptions(line, reply) {
  const all = [];
  DIALOGS.forEach(D => D.lines.forEach((l, i) => { if ((!reply || i % 2 === 1) && l.ko !== line.ko && l.signs.join() !== line.signs.join() && !all.includes(l.ko)) all.push(l.ko); }));
  return shuffle([line.ko].concat(shuffle(all).slice(0, 2)));
}
function dlgItems(line) { return line.signs.map(w => BY_W[w]).filter(Boolean); }
/* 짝수 줄(0, 2, …)은 상대가, 홀수 줄은 내가 하는 말입니다. */
function dlgWho(D, i) { return i % 2 ? '' : Avatar.cast(D.by); }
function dlgPlayer(host, D, quiz) { return makePlayer(host, { avatar: true, first: true, quiz, bg: playBg(D.bg) }); }
function dlgPlay(pl, D, i, onEnd) { pl.play(dlgItems(D.lines[i]), { seq: true, person: dlgWho(D, i), onEnd }); }
function dlgOpts(s, body, onPick) {
  const box = body.querySelector('.opts');
  box.onclick = e => {
    const b = e.target.closest('.opt'); if (!b || Lesson.cur.done) return;
    const sel = +b.dataset.k, right = s.d.lines[s.i].ko, ok = s.opts[sel] === right;
    $$('.opt', body).forEach((x, k) => { x.disabled = true; if (s.opts[k] === right) x.classList.add('ok'); else if (k === sel) x.classList.add('bad'); });
    onPick(ok, right);
  };
}
STEP.dsay = function (s, body) {
  const D = s.d, L = D.lines[s.i], prev = s.i > 0 ? D.lines[s.i - 1] : null;
  body.innerHTML = `<p class="ls-kind one">${esc(D.name)} · ${s.i + 1}/${D.lines.length}</p><h2 class="ls-q">이 말은 무슨 뜻일까요?</h2>
    ${prev ? `<p class="dl-prev one"><span class="dim">앞 말</span> ${esc(prev.ko)}</p>` : ''}
    <div class="ls-stage"><div class="pv"></div><div class="opts dl-opts">${s.opts.map((o, k) => `<button class="opt" data-k="${k}" data-hn="${handNum(k)}">${hnBadge(k)}<span class="one">${esc(o)}</span></button>`).join('')}</div></div>`;
  const its = dlgItems(L);
  Lesson.player = dlgPlayer($('.pv', body), D, true); dlgPlay(Lesson.player, D, s.i);
  dlgOpts(s, body, (ok, right) => { its.forEach(it => mark(it, ok)); Lesson.answer({ ok, answer: right, note: '수어: ' + esc(L.signs.join(' · ')), wait: ok ? 1200 : 2500 }); });
  Lesson.foot('wait');
  return {};
};
STEP.dreply = function (s, body) {
  const D = s.d, L = D.lines[s.i], Q = D.lines[s.i - 1];
  body.innerHTML = `<p class="ls-kind one">${esc(D.name)} · 대답 고르기</p><h2 class="ls-q">알맞은 대답을 고르세요</h2>
    <p class="dl-prev one"><span class="dim">상대</span> ${esc(Q.ko)}</p>
    <div class="ls-stage"><div class="pv"></div><div class="opts dl-opts">${s.opts.map((o, k) => `<button class="opt" data-k="${k}" data-hn="${handNum(k)}">${hnBadge(k)}<span class="one">${esc(o)}</span></button>`).join('')}</div></div>`;
  Lesson.player = dlgPlayer($('.pv', body), D, true); dlgPlay(Lesson.player, D, s.i - 1);
  dlgOpts(s, body, ok => {
    /* 고른 뒤에는 대답 수어를 보여 줍니다 */
    dlgPlay(Lesson.player, D, s.i);
    Lesson.answer({ ok, answer: L.ko, note: '대답 수어: ' + esc(L.signs.join(' · ')), stay: true });
  });
  Lesson.foot('wait');
  return {};
};
/* 배운 대화를 처음부터 끝까지 이어서 봅니다. 줄을 누르면 그 줄부터 다시 나옵니다. */
STEP.dview = function (s, body) {
  const D = s.d, n = D.lines.length;
  body.innerHTML = `<p class="ls-kind one">${esc(D.name)} · 이어서 보기</p><h2 class="ls-q">대화를 처음부터 이어서 보세요</h2>
    <div class="ls-stage"><div class="pv"></div><div class="dv-list">${D.lines.map((l, i) => `<button class="dv-line${i % 2 ? ' me' : ''}" data-i="${i}"><span class="dim">${i % 2 ? '나' : '상대'}</span><b>${esc(l.ko)}</b></button>`).join('')}</div></div>`;
  const pl = Lesson.player = dlgPlayer($('.pv', body), D, false);
  const go = i => {
    if (Lesson.player !== pl) return;
    $$('.dv-line', body).forEach((b, k) => b.classList.toggle('on', k === i));
    const on = $('.dv-line.on', body);
    if (on && i) on.scrollIntoView({ block: 'nearest' });
    dlgPlay(pl, D, i, () => { if (i + 1 < n) go(i + 1); });
  };
  $('.dv-list', body).onclick = e => { const b = e.target.closest('.dv-line'); if (b) go(+b.dataset.i); };
  go(0);
  Lesson.foot('', '', '계속');
  return { done: true };
};

/* ---------- 읽는 단원(글 안내) ----------
   끝까지 읽고 "다 읽었어요"를 누르면 단원을 마친 것으로 칩니다. 센터 영상이 있으면 항목 아래에 보여 줍니다. */
function guideSheet(u) {
  const G = GUIDES[u.guide]; if (!G) return;
  const cv = k => (k && typeof CENTER_VIDEOS !== 'undefined' && CENTER_VIDEOS[k]) || '';
  Sheet.open(G.title, `<div class="how gd">${G.items.map((x, i) => `<h3 class="sec-h one">${i + 1}. ${esc(x.h)}</h3><p>${esc(x.p)}</p>${cv(x.v) ? `<video class="gd-v" src="${esc(cv(x.v))}" controls playsinline preload="metadata"></video>` : ''}`).join('')}
    <button class="btn pri wide gd-done" type="button">${ic('check')}<span class="one">다 읽었어요</span></button></div>`, box => {
    $('.gd-done', box).onclick = () => {
      const first = !unitDone(u);
      finishUnit(u); logLesson(); studiedToday();
      Sheet.close();
      toast(first ? `${u.name} 단원을 마쳤어요` : '다시 읽었어요');
      if (typeof curScreen !== 'undefined' && curScreen === 'home') show('home');
    };
  });
}
