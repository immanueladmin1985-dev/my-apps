'use strict';
/* 레슨: 새로 배워요, 뜻 고르기, 짝 맞추기, 지문자 읽기, 어순 맞추기, 거울 연습 */

/* 보기 고르기: 같은 영상이거나 뜻(사전 표제어)이 겹치는 낱말은 보기에 넣지 않습니다. */
function clash(a, b) { return a.id === b.id || a.v === b.v || a.w === b.w || a.t.some(x => b.t.includes(x)); }
function optionsFor(it, near) {
  const out = [it];
  const tryAdd = list => shuffle(list).forEach(c => { if (out.length < 4 && c.g === it.g && !out.some(o => clash(o, c))) out.push(c); });
  tryAdd(near || []);
  tryAdd(ITEMS.filter(learned));
  tryAdd(ITEMS);
  return shuffle(out);
}
function spellOptions(word, pool) {
  const out = [word];
  shuffle(pool.concat(COURSES[0].units.filter(u => u.spell).flatMap(u => u.spell))).forEach(w => { if (out.length < 4 && !out.includes(w)) out.push(w); });
  return shuffle(out);
}

const Lesson = {
  unit: null, q: [], i: 0, player: null, cur: null, again: new Set(), stats: null, busy: false, auto: 0,

  build(u) {
    const q = [], its = (u.words || []).map(w => BY_W[w]).filter(Boolean), rev = (u.review || []).map(w => BY_W[w]).filter(Boolean);
    const near = unitItems(u);
    const introduce = list => {
      for (let k = 0; k < list.length; k += 2) {
        const a = list[k], b = list[k + 1];
        q.push({ k: 'new', it: a }); if (b) q.push({ k: 'new', it: b });
        q.push({ k: 'pick', it: a, opts: optionsFor(a, near) }); if (b) q.push({ k: 'pick', it: b, opts: optionsFor(b, near) });
      }
    };
    if (u.spell) {
      u.spell.forEach(w => q.push({ k: 'spell', word: w, opts: spellOptions(w, u.spell) }));
      if (S.handIn) shuffle(u.spell.filter(canSpell)).slice(0, 2).forEach(w => q.push({ k: 'write', word: w }));
    } else if (u.dialog !== undefined && DIALOGS[u.dialog]) {
      /* 상황별 대화: 새 낱말 4개까지 익힌 뒤, 줄마다 뜻 고르기, 대답 고르기 2번, 어순 맞추기 1번, 이어서 보기 */
      const D = DIALOGS[u.dialog];
      introduce(near.filter(it => !learned(it)).slice(0, 4));
      D.lines.forEach((l, i) => q.push({ k: 'dsay', d: D, i, opts: dlgOptions(D.lines[i]) }));
      shuffle(D.lines.map((l, i) => i).filter(i => i % 2 === 1)).slice(0, 2).sort((a, b) => a - b)
        .forEach(i => q.push({ k: 'dreply', d: D, i, opts: dlgOptions(D.lines[i], true) }));
      const long = D.lines.filter(l => l.signs.length >= 3);
      if (long.length) q.push({ k: 'order', s: pick(long) });
      q.push({ k: 'dview', d: D });
    } else if (u.sentences) {
      const fresh = near.filter(it => !learned(it));
      introduce(fresh.slice(0, 4));
      u.sentences.forEach(i => q.push({ k: 'order', s: SENTENCES[i] }));
    } else {
      introduce(its);
      let m = its.slice(0, 4);
      if (m.length < 3) m = m.concat(rev).slice(0, 4);
      if (m.length >= 3) q.push({ k: 'match', its: shuffle(m) });
      shuffle(its.concat(rev)).forEach(it => q.push({ k: 'pick', it, opts: optionsFor(it, near) }));
      /* 손으로 답하기를 켜 두면 수어로 답하는 문제를 두 개까지 섞습니다. */
      if (S.handIn) shuffle(its.filter(it => it.g === 'word' && Grader.can(it))).slice(0, 2).forEach(it => q.push({ k: 'sign', it }));
      if (S.mirror) q.push({ k: 'mirror', it: pick(its) });
    }
    return q;
  },
  buildReview(list) {
    const q = list.map(it => ({ k: 'pick', it, opts: optionsFor(it, list) }));
    if (list.length >= 4) q.splice(Math.min(4, q.length), 0, { k: 'match', its: shuffle(list).slice(0, 4) });
    return q;
  },

  /* 문장 단원을 처음 열 때는 표정과 몸짓 안내를 먼저 한 번 보여 줍니다. */
  start(u) {
    if (u.guide) { guideSheet(u); return; }
    if (u.sentences && !S.nmsSeen && typeof nmsSheet === 'function') { S.nmsSeen = true; saveS(); nmsSheet(() => Lesson.open(u, Lesson.build(u))); return; }
    Lesson.open(u, Lesson.build(u));
  },
  startReview(list, title) { Lesson.open({ id: '', name: title || '복습' }, Lesson.buildReview(list)); },
  open(u, q) {
    const q0 = q.slice();
    /* 마지막 화면의 '다시 하기': 단원은 문제를 새로 섞고, 복습은 같은 문제로 처음부터 */
    Lesson.redo = () => Lesson.open(u, u.id ? Lesson.build(u) : q0);
    Lesson.unit = u; Lesson.q = q; Lesson.i = 0; Lesson.again = new Set(); Lesson.stats = { ok: 0, bad: 0, fresh: 0 };
    Lesson.player = null;
    show('lesson'); Wake.on();
    if (S.handIn && !HandIn.on) HandIn.start(); else HandIn.paint();
    Lesson.step();
  },
  async close(ask1) {
    if (ask1 && Lesson.i < Lesson.q.length) {
      const g = Lesson.unit && Lesson.unit.game;
      const v = await ask(g ? '<h2 class="one">놀이를 그만할까요?</h2><p class="dim">이번 점수는 기록하지 않아요.</p>' : '<h2 class="one">레슨을 그만할까요?</h2><p class="dim">지금까지 푼 문제의 기록은 남아요.</p>', [{ label: '계속하기', val: 0 }, { label: '그만하기', val: 1, cls: 'pri' }]);
      if (!v) return;
    }
    Lesson.cleanup(); show('home');
  },
  /* keep: 마지막 화면에서도 손으로 조작할 수 있게 손 읽기와 카메라는 켜 둡니다. */
  cleanup(keep) { clearTimeout(Lesson.auto); Lesson.auto = 0; Lesson.flash(''); Framer.stop(); if (Lesson.player) { Lesson.player.destroy(); Lesson.player = null; } Grader.stop(); if (keep) return; HandIn.stop(); Cam.stop(); Wake.off(); },
  /* 맞고 틀림을 화면 한가운데에 크게 잠깐 보여 줍니다(손으로 답했을 때). */
  flash(cls, html) {
    let el = $('#lesson .ls-flash');
    if (!cls) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.setAttribute('role', 'status'); $('#lesson').appendChild(el); }
    el.className = 'ls-flash ' + cls; el.innerHTML = html;
  },

  bar() {
    const G = Lesson.unit && Lesson.unit.game && Lesson.game;
    $('#lBar').style.width = (G ? Math.min(100, Math.round((G.score / Math.max(10, G.best)) * 100)) : Math.round((Lesson.i / Math.max(1, Lesson.q.length)) * 100)) + '%';
  },
  foot(state, text, btn) {
    const f = $('#lFoot'); f.className = 'ls-foot' + (state ? ' ' + state : '');
    $('#lMsg').innerHTML = text || ''; $('#lMsg').hidden = !text;
    const b = $('#lBtn'); b.textContent = btn || ''; b.hidden = !btn; b.disabled = false;
    $('#lSkip').hidden = true;
    f.classList.toggle('empty', !text && !btn);
  },
  /* 보기를 누르면 바로 채점하고, 맞으면 짧게, 틀리면 조금 길게 보여 준 뒤 넘어갑니다. 화면을 누르면 바로 넘어갑니다. */
  answer(r) {
    const c = Lesson.cur; if (!c || c.done || !r) return;
    c.done = true;
    const s = Lesson.q[Lesson.i];
    const note = r.note ? `<span>${r.note}</span>` : '';
    const btn = r.stay ? '계속' : '';
    /* 손으로 답했으면 화면 한가운데에, 단추를 눌렀으면 아래에 보여 줍니다. 채점처럼 머무는 화면은 둘 다 보여 줍니다. */
    const hand = HandIn.on && performance.now() - HandIn.firedAt < (r.stay ? 20000 : 1500);
    const say = (cls, title) => {
      if (hand) { HandIn.big(''); Lesson.flash(cls, `${ic(cls === 'ok' ? 'circle-check' : 'info')}<b>${title}</b>${r.stay ? '' : note}`); if (r.stay) setTimeout(() => { if (Lesson.cur === c) Lesson.flash(''); }, 1400); }
      if (hand && !r.stay) Lesson.foot('wait'); else Lesson.foot(cls, `<b>${title}</b>${note}`, btn);
    };
    if (r.ok) { Lesson.stats.ok++; say('ok', r.title || '맞았어요'); }
    else {
      Lesson.stats.bad++;
      say('bad', r.title || '정답: ' + esc(r.answer));
      if (s.it && !Lesson.unit.game && !Lesson.again.has(s.it.id)) { Lesson.again.add(s.it.id); Lesson.q.push({ k: 'pick', it: s.it, opts: optionsFor(s.it, unitItems(Lesson.unit)) }); }
    }
    buzz(r.ok);
    requestAnimationFrame(() => { const okEl = $('#lBody .ok'); if (okEl && okEl.scrollIntoView) okEl.scrollIntoView({ block: 'nearest' }); });
    clearTimeout(Lesson.auto);
    if (r.stay) { Lesson.auto = 0; return; }
    /* 손으로 조작할 때는 떨어져서 보므로 결과를 더 오래 보여 줍니다(다음 수어로 바로 넘길 수 있음). */
    const wait = r.wait || (r.ok ? 600 : 1500);
    Lesson.auto = setTimeout(Lesson.next, HandIn.on ? Math.max(wait, r.ok ? 1500 : 3000) : wait);
  },
  next() {
    clearTimeout(Lesson.auto); Lesson.auto = 0;
    const c = Lesson.cur; if (!c || !c.done || c.finish) return;
    Lesson.i++; Lesson.step();
  },
  step() {
    clearTimeout(Lesson.auto); Lesson.auto = 0; HandIn.paused = false;
    Lesson.flash('');
    if (Lesson.player) { Lesson.player.destroy(); Lesson.player = null; }
    Grader.stop(); Framer.stop();
    if (!HandIn.on) Cam.stop();
    Lesson.bar();
    const s = Lesson.q[Lesson.i];
    if (!s) { Lesson.finish(); return; }
    const body = $('#lBody'); body.innerHTML = ''; body.scrollTop = 0;
    Lesson.cur = STEP[s.k](s, body);
    fitLater(body);
  },
  /* 확인 또는 계속 */
  press() {
    const c = Lesson.cur; if (!c || Lesson.busy) return;
    if (c.finish) { Lesson.cleanup(); show('home'); return; }
    if (c.done) Lesson.next();
  },
  finish() {
    Lesson.cleanup(HandIn.on);
    studiedToday();
    if (Lesson.unit && Lesson.unit.game) { fastFinish(); return; }
    logLesson(); Rk.add(RK.LESSON);
    if (Lesson.unit && Lesson.unit.id) finishUnit(Lesson.unit);
    const st = Lesson.stats, all = st.ok + st.bad, rate = all ? Math.round((st.ok / all) * 100) : 100;
    $('#lBar').style.width = '100%';
    $('#lBody').innerHTML = `<div class="fin">
      <div class="fin-ic">${ic('circle-check')}</div>
      <h2 class="one">레슨을 마쳤어요</h2><p class="fin-name one">${esc(Lesson.unit.name)}</p>
      <div class="fin-stats">
        <div><b class="num">${st.ok}<small>/${all}</small></b><span class="one">맞힌 문제</span></div>
        <div><b class="num">${st.fresh}</b><span class="one">새로 배운 낱말</span></div>
        <div><b class="num">${streak()}<small>일</small></b><span class="one">연속 공부</span></div>
      </div>
      <p class="fin-msg">${rate >= 90 ? '거의 다 맞혔어요. 아주 잘했어요.' : rate >= 60 ? '잘하고 있어요. 틀린 것만 한 번 더 보면 돼요.' : '처음엔 헷갈려요. 복습으로 한 번 더 보면 금방 익숙해져요.'}</p>
      ${st.bad ? '<p class="dim">틀린 낱말은 복습에 넣어 두었어요.</p>' : ''}
      ${finSeen().length ? `<div class="fin-seen"><p class="dim one">눌러서 영상을 다시 볼 수 있어요</p><div class="chips">${finSeen().map(it => `<button class="chip" data-id="${esc(it.id)}">${esc(it.w)}</button>`).join('')}</div></div>` : ''}
      <button class="btn wide fin-again" type="button">${ic('rotate-ccw')}<span>다시 하기</span></button>
    </div>`;
    $('.fin-again', $('#lBody')).onclick = () => Lesson.redo();
    const fs = $('.fin-seen', $('#lBody'));
    if (fs) fs.onclick = e => { const c = e.target.closest('.chip[data-id]'); if (c) wordSheet(BY_ID[c.dataset.id]); };
    Lesson.cur = { finish: true };
    Lesson.foot('', '', '마치기');
    fitLater($('#lBody'));
  }
};

/* 문제 그리기 */
const STEP = {
  new(s, body) {
    const it = s.it;
    if (!learned(it)) Lesson.stats.fresh++;
    body.innerHTML = `<p class="ls-kind one">새로 배워요</p>
      <div class="ls-stage"><div class="pv"></div><div class="nw"><b class="nw-w">${esc(it.w)}</b><p class="dim">${it.g === 'letter' ? '지문자' : it.g === 'number' ? '지숫자' : '낱말'} · 영상을 보고 손 모양과 움직임을 따라 해 보세요.</p>${it.t.some(x => x !== it.w) ? `<p class="nw-t">같은 수어로 쓰는 말: ${esc(it.t.filter(x => x !== it.w).slice(0, 4).join(', '))}</p>` : ''}${shapeDescHTML(it)}</div></div>`;
    Lesson.player = makePlayer($('.pv', body), { avatar: true }); Lesson.player.play([it]);
    if (!P.items[it.id]) { P.items[it.id] = { b: 0, due: dayStr(), ok: 0, bad: 0 }; saveP(); }
    Lesson.foot('', '', '알겠어요');
    return { done: true };
  },
  pick(s, body) {
    body.innerHTML = `<p class="ls-kind one">뜻 고르기</p><h2 class="ls-q">이 수어는 무슨 뜻일까요?</h2>
      <div class="ls-stage"><div class="pv"></div><div class="opts">${s.opts.map((o, k) => `<button class="opt${o.g !== 'word' ? ' big' : ''}" data-k="${k}" data-hn="${handNum(k)}">${hnBadge(k)}<span class="one">${esc(o.w)}</span></button>`).join('')}</div></div>`;
    Lesson.player = makePlayer($('.pv', body), { avatar: true, quiz: true }); Lesson.player.play([s.it]);
    body.querySelector('.opts').onclick = e => {
      const b = e.target.closest('.opt'); if (!b || Lesson.cur.done) return;
      const sel = +b.dataset.k, ok = s.opts[sel].id === s.it.id;
      $$('.opt', body).forEach((x, k) => { x.disabled = true; if (s.opts[k].id === s.it.id) x.classList.add('ok'); else if (k === sel) x.classList.add('bad'); });
      mark(s.it, ok);
      Lesson.answer({ ok, answer: s.it.w });
    };
    Lesson.foot('wait');
    return {};
  },
  match(s, body) {
    const ws = shuffle(s.its);
    body.innerHTML = `<p class="ls-kind one">짝 맞추기</p><h2 class="ls-q">영상을 누른 뒤 맞는 낱말을 고르세요</h2>
      <div class="ls-stage"><div class="pv"></div><div class="mt">
        <div class="mt-col">${s.its.map((it, k) => `<button class="opt mt-v" data-k="${k}" data-hn="${handNum(k)}">${hnBadge(k)}${ic('square-play')}<span class="one">영상 ${k + 1}</span></button>`).join('')}</div>
        <div class="mt-col">${ws.map((it, k) => `<button class="opt mt-w${it.g !== 'word' ? ' big' : ''}" data-id="${esc(it.id)}" data-hn="${handNum(k + 4)}">${hnBadge(k + 4)}<span class="one">${esc(it.w)}</span></button>`).join('')}</div>
      </div></div>`;
    Lesson.player = makePlayer($('.pv', body), { avatar: true, quiz: true });
    let selV = -1, left = s.its.length;
    const missed = new Set();
    const chooseV = k => { selV = k; $$('.mt-v', body).forEach(x => x.classList.toggle('sel', +x.dataset.k === k)); Lesson.player.play([s.its[k]]); };
    body.querySelector('.mt').onclick = e => {
      const v = e.target.closest('.mt-v'), w = e.target.closest('.mt-w');
      if (v && !v.disabled) { chooseV(+v.dataset.k); return; }
      if (!w || w.disabled) return;
      if (selV < 0) { toast('먼저 영상을 눌러 보세요'); return; }
      const it = s.its[selV], vb = body.querySelector(`.mt-v[data-k="${selV}"]`);
      if (w.dataset.id === it.id) {
        vb.disabled = true; w.disabled = true; vb.classList.remove('sel'); vb.classList.add('ok'); w.classList.add('ok');
        vb.querySelector('span').textContent = it.w;
        mark(it, !missed.has(it.id)); left--; selV = -1;
        if (!left) {
          Lesson.answer(missed.size ? { ok: false, title: '모두 맞췄어요', note: '헷갈린 낱말은 복습에 넣었어요.', wait: 1500 } : { ok: true, title: '모두 맞췄어요', wait: 900 });
        } else {
          const nx = $$('.mt-v', body).find(x => !x.disabled); if (nx) chooseV(+nx.dataset.k);
        }
      } else {
        missed.add(it.id); w.classList.add('bad'); setTimeout(() => w.classList.remove('bad'), 500);
      }
    };
    chooseV(0);
    Lesson.foot('wait');
    return {};
  },
  spell(s, body) {
    const js = toJamo(s.word).map(j => BY_W[j]);
    body.innerHTML = `<p class="ls-kind one">지문자 읽기</p><h2 class="ls-q">지문자로 쓴 낱말을 고르세요</h2>
      <div class="ls-stage"><div class="pv"></div><div class="opts">${s.opts.map((o, k) => `<button class="opt" data-k="${k}" data-hn="${handNum(k)}">${hnBadge(k)}<span class="one">${esc(o)}</span></button>`).join('')}</div></div>`;
    Lesson.player = makePlayer($('.pv', body), { avatar: true, quiz: true, stay: FAST_STAY }); Lesson.player.play(js, { seq: true });
    body.querySelector('.opts').onclick = e => {
      const b = e.target.closest('.opt'); if (!b || Lesson.cur.done) return;
      const sel = +b.dataset.k, ok = s.opts[sel] === s.word;
      $$('.opt', body).forEach((x, k) => { x.disabled = true; if (s.opts[k] === s.word) x.classList.add('ok'); else if (k === sel) x.classList.add('bad'); });
      js.forEach(it => mark(it, ok));
      Lesson.answer({ ok, answer: s.word, note: esc(toJamo(s.word).join(' ')) });
    };
    Lesson.foot('wait');
    return {};
  },
  order(st, body) {
    const s = st.s || st;
    const its = s.signs.map(w => BY_W[w]);
    const bank = shuffle(its.map((it, k) => ({ it, k })));
    body.innerHTML = `<p class="ls-kind one">어순 맞추기</p><h2 class="ls-q">수어 차례대로 낱말을 놓으세요</h2>
      <div class="ls-stage"><div class="pv"></div><div class="od"><div class="od-slots" aria-label="고른 차례"></div><div class="od-bank">${bank.map(b => `<button class="tile" data-k="${b.k}"><span class="one">${esc(b.it.w)}</span></button>`).join('')}</div></div></div>`;
    Lesson.player = makePlayer($('.pv', body), { avatar: true, quiz: true }); Lesson.player.play(its, { seq: true });
    const slots = $('.od-slots', body), picked = [];
    const renum = () => {
      $$('.tile', slots).forEach(x => { x.removeAttribute('data-hn'); const b = x.querySelector('.hn'); if (b) b.remove(); });
      $$('.od-bank .tile', body).forEach((x, k) => { const n = handNum(k); x.dataset.hn = n; let b = x.querySelector('.hn'); if (!b) { x.insertAdjacentHTML('afterbegin', '<i class="hn" aria-hidden="true"></i>'); b = x.querySelector('.hn'); } b.textContent = n; });
    };
    renum();
    body.querySelector('.od').onclick = e => {
      const t = e.target.closest('.tile'); if (!t || Lesson.cur.done) return;
      if (t.parentNode === slots) { picked.splice(picked.indexOf(+t.dataset.k), 1); $('.od-bank', body).appendChild(t); renum(); return; }
      picked.push(+t.dataset.k); slots.appendChild(t); renum();
      if (picked.length !== its.length) return;
      const ok = picked.every((k, i) => its[k].w === its[i].w);
      $$('.tile', body).forEach(x => { x.disabled = true; });
      $$('.tile', slots).forEach((x, i) => x.classList.add(its[+x.dataset.k].w === its[i].w ? 'ok' : 'bad'));
      its.forEach(it => mark(it, ok));
      Lesson.answer({ ok, answer: s.signs.join(' · '), note: '뜻: ' + esc(s.ko), wait: ok ? 1500 : 2500 });
    };
    Lesson.foot('wait');
    return {};
  },
  mirror(s, body) {
    body.innerHTML = `<p class="ls-kind one">거울 연습</p><h2 class="ls-q">영상을 보며 따라 해 보세요 <span class="chip">${esc(s.it.w)}</span></h2>
      <div class="mir"><div class="pv"></div><div class="cam"><video class="cam-v" playsinline muted></video>
      <div class="cam-off"><p class="dim">내 모습을 거울처럼 보며 연습해요. 카메라 화면은 이 기기 밖으로 나가지 않아요.</p><button class="btn pri" type="button">${ic('camera')}<span>카메라 켜기</span></button></div></div></div>
      <div class="mir-grade" hidden>${Grader.can(s.it) ? `<button class="btn mir-go" type="button">${ic('circle-check')}<span>채점 받기</span></button>` : ''}<button class="btn quiet mir-help" type="button" aria-label="카메라 맞추는 법">${ic('circle-help')}<span>카메라 맞추는 법</span></button></div>`;
    Lesson.player = makePlayer($('.pv', body), { avatar: true }); Lesson.player.play([s.it]);
    const off = $('.cam-off', body), v = $('.cam-v', body);
    const mg = $('.mir-grade', body);
    const cam = $('.cam', body);
    const on = () => Cam.start(v).then(() => { off.hidden = true; S.camOn = true; saveS(); mg.hidden = false; camAspect(v, cam, body); Framer.start(v, cam); firstCameraGuide(); fitLater(body); }).catch(e => { S.camOn = false; saveS(); off.querySelector('p').textContent = Cam.why(e); });
    $('.mir-help', mg).onclick = cameraGuideSheet;
    const gb = $('.mir-go', mg);
    if (gb) {
      const ov = document.createElement('div'); ov.className = 'cam-ov'; ov.hidden = true; ov.innerHTML = '<div class="cp-res col"></div>';
      cam.appendChild(ov);
      ov.onclick = () => { if (!gb.disabled) ov.hidden = true; };
      gb.onclick = () => { ov.hidden = false; Grader.run({ video: v, it: s.it, box: $('.cp-res', ov), btn: gb }); };
    }
    off.querySelector('.btn').onclick = on;
    if (S.camOn) on();
    Lesson.foot('', '', '따라 했어요');
    $('#lSkip').hidden = false;
    return { done: true };
  }
};
