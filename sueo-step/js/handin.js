'use strict';
/* 손으로 조작하기: 폰에서 떨어져서도 손으로 답을 고르고, 넘기고, 다시 할 수 있게 합니다.
   보기 고르기는 지숫자 1~4, 6~9 를 잠깐 들고 있으면 됩니다.
   명령은 설정에서 두 방식 가운데 고릅니다.
   - 손 모양(기본): 엄지 세우기 = 다음, 손바닥 펴기 = 다시 하기, 주먹 쥐기 = 영상 다시 보기, 지숫자 2 = 이전(카메라 탭)
   - 실제 수어: 계속 = 다음, 다시 = 다시 하기, 보다 = 영상 다시 보기, 앞 = 이전(카메라 탭)
   잘못 잡히지 않게: 채점이 손을 기다리거나 찍는 동안에는 읽지 않고, 지금 화면에서 할 수 있는 명령만 읽으며,
   손 모양은 손을 거의 움직이지 않고 1초 넘게 들고 있어야 하고, 같은 명령을 다시 하려면 손을 한 번 내려야 합니다.
   카메라 화면은 이 기기 안에서만 쓰고 어디로도 보내지 않습니다. */
const HAND_NUMS = ['1', '2', '3', '4', '6', '7', '8', '9'];
function handNum(k) { return HAND_NUMS[k] || ''; }
function hnBadge(k) { const n = handNum(k); return n ? `<i class="hn" aria-hidden="true">${n}</i>` : ''; }

const CMDS = ['next', 'again', 'replay', 'prev'];
const CMD_NAME = { next: '다음', again: '다시 하기', replay: '영상 다시 보기', prev: '이전' };
const CMD_SHAPE = { next: '엄지 세우기', again: '손바닥 펴기', replay: '주먹 쥐기', prev: '지숫자 2' };
const CMD_SIGN = { next: 'w:계속', again: 'w:다시', replay: 'w:보다', prev: 'w:앞' };
function cmdMode() { return S.cmdMode === 'sign' ? 'sign' : 'shape'; }

/* 손 모양 둘은 견본 대신 손가락 모양으로 가립니다(사전 견본에 없는 모양).
   손바닥 펴기: 네 손가락 끝이 손목에서 멀고 검지·중지·약지가 위를 향하며 엄지가 검지 뿌리에서 떨어져 있음.
   주먹 쥐기: 네 손가락 끝이 모두 손목 가까이 접혀 있고 엄지 끝이 검지·중지 마디에 붙어 있음.
   엄지 끝과 마디 사이 기준을 좁게 잡아, 엄지를 30%쯤 굽힌 지숫자 5까지는 주먹이 아니라 지숫자 5(다음)로 봅니다.
   지문자·지숫자 기본 견본 1,500여 개 가운데 어느 것도 이 두 모양으로 잡히지 않는 것을 확인했습니다(엄지를 편 지숫자 5, 엄지를 접은 4·ㅂ 포함). */
function handShape(f) {
  const P = i => [f[3 * i], f[3 * i + 1]], dd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), W = [0, 0];
  const tips = [8, 12, 16, 20].map(i => dd(P(i), W));
  const thumbOut = dd(P(4), P(5)), thumbIn = Math.min(dd(P(4), P(6)), dd(P(4), P(10)));
  const up = [[5, 8], [9, 12], [13, 16]].every(([a, b]) => { const dy = P(b)[1] - P(a)[1], dx = P(b)[0] - P(a)[0]; return dy <= -0.7 && Math.abs(dx) < -dy; });
  if (Math.min(...tips) >= 1.5 && up && thumbOut >= 0.8) return 'palm';
  if (Math.max(...tips) < 1.15 && thumbIn < 0.4) return 'fist';
  return '';
}

const HandIn = {
  on: false, run: false, paused: false, gen: 0, hold: null, lock: '', last: 0, firedAt: -1e9, sig: null, face: null, faceAt: -1e9,
  /* 지금 화면: 레슨이거나 카메라 탭 거울 연습일 때만 씁니다. */
  scr() {
    if (curScreen === 'lesson') return 'lesson';
    if (curScreen === 'cam' && typeof CamPage !== 'undefined' && CamPage.mode === 'mirror') return 'cam';
    return '';
  },
  video() { return HandIn.scr() === 'cam' ? $('#cVid') : $('#lHv'); },
  async start() {
    const g = ++HandIn.gen, scr = HandIn.scr();
    if (!scr) return;
    HandIn.on = true; HandIn.paint('준비 중');
    try {
      const v = HandIn.video();
      if (!(scr === 'cam' && Cam.stream)) await Cam.start(v);
      await Hands.load();
      if (cmdMode() === 'sign') await Face.load().catch(() => null);
    } catch (e) { if (g !== HandIn.gen) return; HandIn.on = false; S.handIn = false; saveS(); HandIn.paint(); toast(Cam.why(e), 'err'); return; }
    if (g !== HandIn.gen) return;
    HandIn.run = true; HandIn.lock = ''; HandIn.hold = null; HandIn.sig = null;
    HandIn.paint();
    HandIn.loop(g);
    if (!S.cmdPracticed) cmdPractice();
  },
  stop() { HandIn.gen++; HandIn.on = false; HandIn.run = false; HandIn.sig = null; HandIn.clear(); HandIn.big(''); $$('[data-hc]').forEach(el => { delete el.dataset.hc; }); HandIn.paint(); },
  toggle() {
    S.handIn = !HandIn.on; saveS();
    if (S.handIn) {
      HandIn.start();
      if (S.cmdPracticed) toast(cmdMode() === 'sign' ? '보기는 지숫자로 고르고, 명령은 수어로 해요' : '보기는 지숫자로 골라요. 엄지는 다음, 손바닥은 다시 하기예요');
    } else { HandIn.stop(); if (HandIn.scr() === 'lesson' && !document.querySelector('#lBody .cam-v')) Cam.stop(); }
  },
  paint(note) {
    const cam = HandIn.scr() === 'cam';
    [['#lHand', '#lesson'], ['#cHand', '#cam']].forEach(([b, sec]) => {
      const el = $(b); if (el) { el.classList.toggle('on', HandIn.on); el.setAttribute('aria-pressed', String(HandIn.on)); }
      const s = $(sec); if (s) s.classList.toggle('hand-on', HandIn.on && (sec === '#cam') === cam);
    });
    const box = $('#lHv') && $('#lHv').parentNode;
    if (box) box.hidden = !(HandIn.on && !cam);
    const t = $(cam ? '#cHt' : '#lHt'); if (t) t.textContent = HandIn.on ? (note || '') : '';
  },
  clear() { $$('.hn-hold').forEach(x => { x.classList.remove('hn-hold'); x.style.removeProperty('--hp'); }); },
  usable(el) { return !!el && !el.disabled && !el.hidden && !el.closest('[hidden]'); },
  /* 지금 화면에서 할 수 있는 일. 보이는 단추가 있을 때만 돌려줍니다. */
  target(k) {
    const scr = HandIn.scr(), ok = HandIn.usable;
    const click = el => (ok(el) ? { el, go: () => el.click() } : null);
    if (scr === 'lesson') {
      const body = $('#lBody');
      if (k === 'next') {
        if (Lesson.auto) return { el: null, go: () => Lesson.next() };
        return click($('#lBtn'));
      }
      if (k === 'again') return click($('.mir-go', body)) || click($('.sg-again', body));
      if (k === 'replay') return click($('.pl-again', body));
      if (k === 'prev') return null;
      return click($$('[data-hn]', body).find(x => x.dataset.hn === k && ok(x)));
    }
    if (scr === 'cam') {
      if (k === 'next') return click($('#cMNext'));
      if (k === 'prev') return click($('#cMPrev'));
      if (k === 'again') return click($('#cGrade'));
      if (k === 'replay') return click($('#cRef .pl-again'));
    }
    return null;
  },
  /* 지금 연습하는 낱말. 실제 수어 방식에서 명령 수어와 같으면 그 명령은 쉽니다. */
  practiceId() {
    if (HandIn.scr() === 'cam') return CamPage.it && CamPage.it.id;
    const s = Lesson.q && Lesson.q[Lesson.i];
    return s && s.it && s.it.id;
  },
  /* 이 손이 뜻하는 것: 보기 번호, 'next' 같은 명령, 또는 '' */
  read(res) {
    const want = HAND_NUMS.filter(n => HandIn.target(n));
    const shape = cmdMode() === 'shape';
    const cmd = shape ? CMDS.filter(c => HandIn.target(c)) : [];
    const set = want.slice();
    if (cmd.includes('next')) set.push('5');
    if (cmd.includes('prev') && !want.includes('2')) set.push('2');
    const r = set.length ? classify(res.f, set) : null;
    /* 손바닥·주먹은 그 명령을 지금 쓸 수 있을 때만 봅니다. 주먹은 엄지 끝이 손가락 마디에 붙었을 때만이라 엄지를 조금 굽힌 5는 주먹이 아닙니다. */
    const sh = cmd.length ? handShape(res.f) : '';
    if (sh === 'palm' && cmd.includes('again')) return 'again';
    if (sh === 'fist' && cmd.includes('replay')) return 'replay';
    /* 지숫자 5는 멀리서 조금 흐트러져도 받도록 너그러운 기준으로 봅니다(가장 비슷한 것이 5이고 주먹이 아닐 때). */
    if (r && r.j === '5' && r.loose && cmd.includes('next') && sh !== 'fist') return 'next';
    if (!r || !r.ok) return '';
    if (r.j === '5') return '';
    if (r.j === '2' && !want.includes('2')) return 'prev';
    return r.j;
  },
  label(n) { return CMD_NAME[n] || '지숫자 ' + n; },
  fire(n, tg) {
    HandIn.lock = n; HandIn.hold = null; HandIn.clear(); HandIn.firedAt = performance.now();
    buzz(true); HandIn.paint(HandIn.label(n)); HandIn.big(n, 1, true); tg.go();
  },
  /* 멀리서도 보이게 화면 위쪽에 큰 글씨로: 알아본 동작 · 할 일, 그리고 차오르는 줄 */
  big(n, p, done) {
    const sec = $(HandIn.scr() === 'cam' ? '#cam' : '#lesson'); if (!sec) return;
    let el = sec.querySelector('.hc-big');
    if (!n) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.className = 'hc-big'; el.setAttribute('aria-live', 'polite'); el.innerHTML = '<b></b><span class="hc-bar"><i></i></span>'; sec.appendChild(el); }
    el.hidden = false;
    el.classList.toggle('done', !!done);
    const how = CMDS.includes(n) ? (cmdMode() === 'sign' ? '수어 ' + (BY_ID[CMD_SIGN[n]] ? BY_ID[CMD_SIGN[n]].w : '') : CMD_SHAPE[n]) : '지숫자 ' + n;
    el.querySelector('b').textContent = CMDS.includes(n) ? `${how} · ${CMD_NAME[n]}` : `${how} · 보기 고르기`;
    el.querySelector('i').style.width = Math.round((p || 0) * 100) + '%';
  },
  /* 손으로 조작하기를 켜 두면 명령을 받는 단추에 할 동작을 작게 보여 줍니다(보기 번호처럼). */
  badges() {
    const want = new Map();
    CMDS.forEach(c => {
      const tg = HandIn.target(c);
      if (tg && tg.el) want.set(tg.el, cmdMode() === 'sign' ? (BY_ID[CMD_SIGN[c]] ? BY_ID[CMD_SIGN[c]].w : '') : CMD_SHAPE[c].replace(' 세우기', '').replace(' 펴기', '').replace(' 쥐기', ''));
    });
    $$('[data-hc]').forEach(el => { if (!want.has(el)) delete el.dataset.hc; });
    want.forEach((txt, el) => { if (el.dataset.hc !== txt) el.dataset.hc = txt; });
  },
  loop(g) {
    if (g !== HandIn.gen || !HandIn.run) return;
    const t = performance.now(), scr = HandIn.scr(), v = HandIn.video();
    if (!scr) { HandIn.stop(); return; }
    if (t - HandIn.last >= 80 && v && v.readyState >= 2 && !Grader.busy && !HandIn.paused) {
      HandIn.last = t;
      let n = '', res = null;
      try {
        res = Hands.detect(v, t);
        n = res ? HandIn.read(res) : '';
        if (cmdMode() === 'sign') HandIn.signTick(res, v, t);
        if (!n) HandIn.paint(res ? '손 보임' : '');
      } catch (e) { n = ''; }
      if (!n) HandIn.lock = '';
      if (n && n === HandIn.lock) n = '';
      const tg = n ? HandIn.target(n) : null;
      HandIn.badges();
      if (!tg) { HandIn.hold = null; HandIn.clear(); if (performance.now() - HandIn.firedAt > 900) HandIn.big(''); }
      else {
        const w = res.pts[0];
        if (!HandIn.hold || HandIn.hold.n !== n) { HandIn.clear(); HandIn.hold = { n, t0: t, x: w.x, y: w.y }; }
        /* 손을 크게 옮기면(수어를 하는 중이면) 처음부터 다시 셉니다. 기준은 화면 크기라 멀리 있어도 손 떨림에는 다시 세지 않습니다. */
        else if (Math.hypot(w.x - HandIn.hold.x, w.y - HandIn.hold.y) > 0.12) HandIn.hold = { n, t0: t, x: w.x, y: w.y };
        const isCmd = CMDS.includes(n), practice = scr === 'cam' || !!$('#lBody .cam-v');
        const need = !isCmd ? 700 : practice ? 1300 : 1000;
        const p = Math.min(1, (t - HandIn.hold.t0) / need);
        if (tg.el) { tg.el.classList.add('hn-hold'); tg.el.style.setProperty('--hp', p.toFixed(2)); }
        HandIn.paint(HandIn.label(n));
        HandIn.big(n, p);
        if (p >= 1) HandIn.fire(n, tg);
      }
    }
    requestAnimationFrame(() => HandIn.loop(g));
  },
  /* 실제 수어 방식: 손을 들면 담기 시작해 내리면(최대 5초) 끝내고, 낱말 견본 전부와 견줘서
     가장 가까운 낱말이 지금 쓸 수 있는 명령 수어이고 둘째와 충분히 차이 나면 그 명령을 합니다. */
  signTick(res, v, t) {
    if (!Face.fd) return;
    const fr = Face.fd.detectForVideo(v, t), d = fr && fr.detections && fr.detections[0];
    if (d && d.boundingBox) { const b = d.boundingBox; HandIn.face = [b.originX + b.width / 2, b.originY + b.height / 2, b.width]; HandIn.faceAt = t; }
    const face = t - HandIn.faceAt < 600 ? HandIn.face : null;
    const PL = Face.body(v, t);
    const f = face && res ? sgFrame(res.raw, face, PL, v.videoWidth || 640, v.videoHeight || 480, Hands.flip()) : null;
    const s = HandIn.sig;
    if (!s) { if (f) HandIn.sig = { frames: [f], t0: t, down: 0 }; return; }
    s.frames.push(f);
    s.down = f ? 0 : s.down + 1;
    if (s.down < 6 && t - s.t0 < 5000) return;
    HandIn.sig = null;
    const act = sgTrim(s.frames.filter(Boolean));
    if (act.length < 4) return;
    const skip = HandIn.practiceId();
    const live = CMDS.filter(c => CMD_SIGN[c] !== skip && WORD_TPL[CMD_SIGN[c]] && HandIn.target(c));
    if (!live.length) return;
    const r = sgRank(act), top = r.order[0], c = live.find(x => CMD_SIGN[x] === top);
    if (!c) return;
    const second = r.best[r.order[1]], ratio = second ? second.d / (r.best[top].d || 1e-6) : 9;
    if (ratio < 1.05) return;
    const tg = HandIn.target(c);
    if (tg) HandIn.fire(c, tg);
  }
};

/* 손 명령 안내: 처음 켤 때 한 번, 설정에서 언제든 */
function cmdGuideSheet() {
  S.cmdGuideSeen = true; saveS();
  const sign = cmdMode() === 'sign';
  const rows = CMDS.map(c => `<div class="hg-row"><b class="one">${CMD_NAME[c]}</b>${sign
    ? `<button class="chip hg-v" data-id="${esc(CMD_SIGN[c])}">${esc(BY_ID[CMD_SIGN[c]] ? BY_ID[CMD_SIGN[c]].w : '')} 수어 보기</button>`
    : `<span class="dim one">${CMD_SHAPE[c]}</span>`}</div>`).join('');
  let pl = null;
  Sheet.open('손으로 조작하기', `<p class="dim">폰에서 떨어져서 손으로 답하고 넘길 수 있어요. 손이 카메라에 보이게 하고, ${sign ? '보기 번호는' : '손 모양을'} 움직이지 말고 1초쯤 들고 있으면 돼요. 단추 아래쪽 줄이 다 차면 눌려요.</p>
    <div class="hg-row"><b class="one">보기 고르기</b><span class="dim one">보기 위 번호의 지숫자</span></div>
    ${rows}
    <p class="dim">이전은 카메라 탭 거울 연습에서만 써요. 채점이 손을 기다리거나 찍는 동안에는 명령을 읽지 않아요. 같은 명령을 또 하려면 손을 한 번 내렸다가 들어 주세요.</p>
    ${sign ? '<p class="dim">실제 수어 방식은 손을 들어 수어를 하고 내리면 알아봐요. 연습하는 낱말이 명령 수어와 같으면 그 명령은 쉬어요.</p><div class="pv hg-pv" hidden></div>' : ''}
    <button class="btn pri wide" type="button" id="hgTry">${ic('hand')}<span>따라 해 보기</span></button>
    <div class="field"><span>명령 방식</span><div class="seg" id="hgMode"><button class="${sign ? '' : 'on'}" data-m="shape">손 모양</button><button class="${sign ? 'on' : ''}" data-m="sign">실제 수어</button></div></div>`, box => {
    $('#hgTry', box).onclick = () => { Sheet.close(); cmdPractice(); };
    $('#hgMode', box).onclick = e => {
      const b = e.target.closest('button'); if (!b || b.dataset.m === cmdMode()) return;
      setCmdMode(b.dataset.m); Sheet.close(); cmdGuideSheet();
    };
    box.addEventListener('click', e => {
      const c = e.target.closest('.hg-v'); if (!c || !BY_ID[c.dataset.id]) return;
      const p = $('.hg-pv', box); p.hidden = false;
      if (!pl) pl = makePlayer(p);
      pl.play([BY_ID[c.dataset.id]]);
      try { p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (err) { /* 그대로 */ }
    });
  }, { onClose: () => { if (pl) pl.destroy(); } });
}
function setCmdMode(m) {
  S.cmdMode = m === 'sign' ? 'sign' : 'shape'; saveS();
  if (HandIn.on) { HandIn.stop(); HandIn.start(); }
}

/* 손 명령 연습: 명령을 하나씩 따라 해 보고, 잡히면 다음으로 넘어갑니다.
   손으로 조작하기를 처음 켤 때(예전부터 켜 둔 사람은 다음에 레슨을 열 때) 한 번 나오고, 설정에서 언제든 다시 할 수 있습니다. */
const PRACTICE_TEST = {
  next: f => { const r = classify(f, ['5']); return !!(r && r.loose) && handShape(f) !== 'fist'; },
  again: f => handShape(f) === 'palm',
  replay: f => handShape(f) === 'fist',
  prev: f => { const r = classify(f, ['2']); return !!(r && r.ok); }
};
const PRACTICE_HOW = {
  next: '엄지만 세우고 나머지 손가락은 접어요. 레슨에서 계속, 다음으로 넘어가요.',
  again: '다섯 손가락을 펴서 손바닥이 카메라를 보게 들어요. 채점을 받거나 다시 해요.',
  replay: '엄지로 손가락을 감싸 주먹을 쥐어요. 사전 영상을 처음부터 다시 봐요.',
  prev: '검지와 중지만 펴요. 카메라 탭 거울 연습에서 이전 낱말로 가요.'
};
function cmdPractice() {
  S.cmdPracticed = true; S.cmdGuideSeen = true; saveS();
  const sign = cmdMode() === 'sign';
  const signWord = c => (BY_ID[CMD_SIGN[c]] ? BY_ID[CMD_SIGN[c]].w : '');
  const how = c => (sign ? `수어 '${signWord(c)}'` : CMD_SHAPE[c]);
  const wasPaused = HandIn.paused; HandIn.paused = true;
  let k = 0, gen = 1, hold = 0, last = 0, sig = null, face = null, faceAt = -1e9, pl = null;
  Sheet.open('손 명령 연습', `<p class="dim">폰을 세워 두고 손이 카메라에 보이게 서 주세요. 아래 동작을 하나씩 해 보면, 잡힐 때 다음으로 넘어가요.</p>
    <div class="hp-top"><div class="hp-cam"><video playsinline muted></video><span class="hp-see"></span></div>
      <div class="hp-now"><span class="dim one hp-k"></span><b class="hp-t"></b><span class="dim hp-d"></span><span class="hc-bar"><i class="hp-bar"></i></span></div></div>
    ${sign ? '<div class="pv hp-pv"></div>' : ''}
    <ol class="hp-list">${CMDS.map(c => `<li data-c="${c}"><b class="one">${CMD_NAME[c]}</b><span class="dim one">${how(c)}</span>${ic('circle-check')}</li>`).join('')}</ol>
    <div class="row2"><button class="btn" type="button" id="hpSkip">이 동작 넘기기</button><button class="btn pri" type="button" id="hpDone">다 했어요</button></div>`, box => {
    const v = $('video', box), see = $('.hp-see', box);
    const paint = () => {
      $$('.hp-list li', box).forEach((li, i) => { li.classList.toggle('on', i === k); li.classList.toggle('ok', i < k); });
      const c = CMDS[k];
      if (!c) {
        $('.hp-k', box).textContent = '연습 끝';
        $('.hp-t', box).textContent = '모두 해 봤어요';
        $('.hp-d', box).textContent = '레슨과 거울 연습에서 그대로 쓰면 돼요. 설정에서 언제든 다시 연습할 수 있어요.';
        $('.hp-bar', box).style.width = '100%';
        $('#hpSkip', box).disabled = true;
        return;
      }
      $('.hp-k', box).textContent = `${k + 1}/${CMDS.length} · ${CMD_NAME[c]}`;
      $('.hp-t', box).textContent = sign ? `수어 '${signWord(c)}'를 해 보세요` : `${CMD_SHAPE[c]}를 해 보세요`;
      $('.hp-d', box).textContent = sign ? `손을 들어 '${signWord(c)}'를 하고 손을 내리면 알아봐요.` : PRACTICE_HOW[c];
      $('.hp-bar', box).style.width = '0%';
      if (sign) { const it = BY_ID[CMD_SIGN[c]]; if (it) { if (!pl) pl = makePlayer($('.hp-pv', box)); pl.play([it]); } }
    };
    const pass = () => { buzz(true); k++; hold = 0; sig = null; paint(); };
    $('#hpSkip', box).onclick = () => { if (CMDS[k]) { k++; hold = 0; sig = null; paint(); } };
    $('#hpDone', box).onclick = () => Sheet.close();
    paint();
    const g = gen;
    const alive = () => g === gen && v.isConnected;
    const tick = () => {
      if (!alive()) return;
      const t = performance.now();
      if (t - last >= 80 && v.readyState >= 2 && CMDS[k]) {
        const dt = last ? Math.min(200, t - last) : 0;
        last = t;
        try {
          const res = Hands.detect(v, t), c = CMDS[k];
          if (!sign) {
            const seen = !res ? '' : PRACTICE_TEST.next(res.f) ? '엄지' : handShape(res.f) === 'palm' ? '손바닥' : PRACTICE_TEST.replay(res.f) ? '주먹' : PRACTICE_TEST.prev(res.f) ? '지숫자 2' : '손 보임';
            see.textContent = res ? '보이는 모양: ' + seen : '손이 안 보여요';
            hold = res && PRACTICE_TEST[c](res.f) ? hold + dt : 0;
            $('.hp-bar', box).style.width = Math.min(100, Math.round(hold / 7)) + '%';
            if (hold >= 700) pass();
          } else if (Face.fd) {
            const fr = Face.fd.detectForVideo(v, t), d = fr && fr.detections && fr.detections[0];
            if (d && d.boundingBox) { const b = d.boundingBox; face = [b.originX + b.width / 2, b.originY + b.height / 2, b.width]; faceAt = t; }
            const fc = t - faceAt < 600 ? face : null, PL = Face.body(v, t);
            const f = fc && res ? sgFrame(res.raw, fc, PL, v.videoWidth || 640, v.videoHeight || 480, Hands.flip()) : null;
            see.textContent = !fc ? '얼굴이 안 보여요' : sig ? '보고 있어요' : res ? '손 보임' : '손을 들고 수어를 하세요';
            if (!sig) { if (f) sig = { frames: [f], t0: t, down: 0 }; }
            else {
              sig.frames.push(f);
              sig.down = f ? 0 : sig.down + 1;
              if (sig.down >= 6 || t - sig.t0 >= 5000) {
                const act = sgTrim(sig.frames.filter(Boolean));
                sig = null;
                if (act.length >= 4) {
                  const r = sgRank(act), top = r.order[0];
                  see.textContent = '알아본 수어: ' + (BY_ID[top] ? BY_ID[top].w : '');
                  if (top === CMD_SIGN[c]) pass();
                } else see.textContent = '너무 짧았어요';
              }
            }
          }
        } catch (e) { /* 한 장면을 못 읽어도 계속 */ }
      }
      requestAnimationFrame(tick);
    };
    see.textContent = '카메라를 켜는 중이에요';
    Cam.start(v).then(() => Hands.load()).then(() => (sign ? Face.load().catch(() => null) : null)).then(() => { if (alive()) { see.textContent = ''; tick(); } })
      .catch(e => { see.textContent = e && e.name ? Cam.why(e) : '손 인식을 불러오지 못했어요'; });
  }, {
    onClose: () => {
      gen++;
      HandIn.paused = wasPaused;
      if (pl) pl.destroy();
      /* 연습 화면만 카메라를 쓰고 있었으면 끕니다. */
      const using = HandIn.on || document.querySelector('#lBody .cam-v') || curScreen === 'cam';
      if (!using) Cam.stop();
    }
  });
}
