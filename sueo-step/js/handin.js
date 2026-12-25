'use strict';
/* 손으로 조작하기: 폰에서 떨어져서도 손으로 답을 고르고, 넘기고, 다시 할 수 있게 합니다.
   보기 고르기는 지숫자 1~4, 6~9 를 잠깐 들고 있으면 됩니다.
   명령은 설정에서 두 방식 가운데 고릅니다.
   - 실제 수어(기본): 알다 = 알겠어요, 시작 = 채점 받기 같은 시작, 다시 = 영상 다시 보기와 다시 하기, 다음 = 넘기기와 건너뛰기, 아까 = 이전 낱말(카메라 탭)
   - 손 모양: 엄지 세우기 = 넘기기, 손바닥 펴기 = 시작, 주먹 쥐기 = 다시, 지숫자 2 = 이전 낱말(카메라 탭)
   잘못 잡히지 않게: 채점이 손을 기다리거나 찍는 동안에는 읽지 않고, 지금 화면에서 할 수 있는 명령만 읽으며,
   손 모양은 손을 거의 움직이지 않고 1초 넘게 들고 있어야 하고, 같은 명령을 다시 하려면 손을 한 번 내려야 합니다.
   카메라 화면은 이 기기 안에서만 쓰고 어디로도 보내지 않습니다. */
const HAND_NUMS = ['1', '2', '3', '4', '6', '7', '8', '9'];
function handNum(k) { return HAND_NUMS[k] || ''; }
function hnBadge(k) { const n = handNum(k); return n ? `<i class="hn" aria-hidden="true">${n}</i>` : ''; }

const CMDS = ['know', 'start', 'again', 'next', 'prev'];
const CMD_NAME = { know: '알겠어요', start: '채점 받기, 시작', again: '다시 보기, 다시 하기', next: '다음, 건너뛰기', prev: '이전 낱말' };
const CMD_SHAPE = { next: '엄지 세우기', start: '손바닥 펴기', again: '주먹 쥐기', prev: '지숫자 2' };
const CMD_SIGN = { know: 'w:알다', start: 'w:시작', again: 'w:다시', next: 'w:다음', prev: 'w:아까' };
/* 처음에는 손 모양이 기본이라 S.cmdMode 에 남은 값은 쓰지 않습니다. */
function cmdMode() { return S.cmdWay === 'shape' ? 'shape' : 'sign'; }
/* 손 모양 방식에서는 '알겠어요'도 엄지로 넘깁니다. */
function cmdList() { return cmdMode() === 'sign' ? CMDS : CMDS.filter(c => CMD_SHAPE[c]); }
function signWord(c) { const it = BY_ID[CMD_SIGN[c]]; return it ? it.w : ''; }

/* 한 동작이 지금 쓸 수 있는 명령 수어(live) 가운데 무엇인지. { c: 명령 또는 '', near: 비슷하긴 했는지, top: 가장 가까운 낱말 }
   명령 수어 하나와 거리가 기준 안이고, 다른 명령보다 뚜렷이 가까우며, 낱말 전부 가운데 가장 가까운 것과 견주어도 크게 밀리지 않아야 합니다.
   낱말 전부 가운데 꼭 1등일 필요는 없게 해서, 사람마다 동작이 조금 달라도 알아봅니다. 두 손 수어(시작)는 거리가 크게 나와 기준도 큽니다.
   skip 은 지금 연습하는 낱말이고, 그 낱말에 더 가까우면 명령으로 보지 않습니다. */
const CMD_DIST = { know: 1.7, start: 2.5, again: 1.7, next: 1.7, prev: 1.7 };
function cmdSignMatch(act, live, skip) {
  const ids = live.map(c => CMD_SIGN[c]);
  const r = sgRank(act, ids), c = live[ids.indexOf(r.order[0])], d = r.best[r.order[0]].d;
  /* 지문자·지숫자를 연습할 때는 손 모양을 가만히 들고 있는 것이 명령으로 보이지 않게 더 엄격하게 봅니다. */
  const lim = CMD_DIST[c] * (skip && !WORD_TPL[skip] ? 0.65 : 1);
  if (d > lim) return { c: '', near: d <= lim * 1.35 };
  if (r.order[1] && r.best[r.order[1]].d < d * 1.12) return { c: '', near: true };
  const all = sgRank(act), top = all.order[0];
  if (d > all.best[top].d * 1.25) return { c: '', near: false, top };
  if (skip && all.best[skip] && all.best[skip].d < d * 1.05) return { c: '', near: false, top: skip };
  return { c, near: true, top };
}
/* 손을 들면 담기 시작하고, 내리거나 동작 끝에서 손이 멈추면 한 동작으로 돌려줍니다(최대 5초). 카메라 장면마다 부릅니다. */
function cmdCapture() {
  let sig = null, wait = 0, still = 0;
  const far = (a, b) => (a && b && a[0] && b[0] ? Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]) : 9);
  const act = x => { const a = sgTrim(x.filter(Boolean)); return a.length >= 4 ? a : null; };
  return {
    busy: () => !!sig,
    /* 명령을 하나 받은 뒤에는 손을 한 번 내려야 다음 동작을 봅니다. */
    rest() { sig = null; wait = 3; },
    push(f, t) {
      if (wait) { wait = f ? 3 : wait - 1; return null; }
      if (!sig) { if (f) { sig = { frames: [f], t0: t, down: 0 }; still = 0; } return null; }
      sig.frames.push(f);
      sig.down = f ? 0 : sig.down + 1;
      if (sig.down >= 4 || t - sig.t0 >= 5000) { const a = act(sig.frames); sig = null; return a ? { act: a, end: true } : null; }
      const n = sig.frames.length, last = sig.frames.slice(-7);
      const stop = f && n >= 12 && last.every(x => far(x, f) < 0.15);
      if (!stop) { still = 0; return null; }
      if (still) return null;
      still = 1;
      const a = act(sig.frames.slice(0, -4));
      return a ? { act: a, end: false } : null;
    }
  };
}

/* 손 모양 둘은 견본 대신 손가락 모양으로 가립니다(사전 견본에 없는 모양).
   손바닥 펴기: 네 손가락 끝이 손목에서 멀고 검지·중지·약지가 위를 향하며 엄지가 검지 뿌리에서 떨어져 있음.
   주먹 쥐기: 네 손가락 끝이 모두 손목 가까이 접혀 있고 엄지 끝이 검지·중지 마디에 붙어 있음.
   엄지 끝과 마디 사이 기준을 좁게 잡아, 엄지를 30%쯤 굽힌 지숫자 5까지는 주먹이 아니라 지숫자 5(넘기기)로 봅니다.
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
  on: false, run: false, paused: false, gen: 0, hold: null, lock: '', last: 0, firedAt: -1e9, cap: cmdCapture(), noteAt: -1e9, face: null, faceAt: -1e9,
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
    HandIn.run = true; HandIn.lock = ''; HandIn.hold = null; HandIn.cap = cmdCapture();
    HandIn.paint();
    HandIn.loop(g);
    if (!HandIn.practiced()) cmdPractice();
  },
  /* 실제 수어 방식으로 바뀐 뒤에는 한 번 더 따라 해 보게 합니다. */
  practiced() { return cmdMode() === 'sign' ? !!S.cmdSignPracticed : !!S.cmdPracticed; },
  stop() { HandIn.gen++; HandIn.on = false; HandIn.run = false; HandIn.cap = cmdCapture(); HandIn.clear(); HandIn.big(''); $$('[data-hc]').forEach(el => { delete el.dataset.hc; }); HandIn.paint(); },
  toggle() {
    S.handIn = !HandIn.on; saveS();
    if (S.handIn) {
      HandIn.start();
      if (HandIn.practiced()) toast(cmdMode() === 'sign' ? '보기는 지숫자로, 넘기기는 수어로 해요' : '보기는 지숫자로, 넘기기는 엄지로 해요');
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
      const body = $('#lBody'), sign = cmdMode() === 'sign', me = HandIn.practiceId();
      /* '알겠어요'는 알다, 그 밖에 넘기는 단추는 다음. 연습하는 낱말이 그 명령 수어면 서로 대신합니다. */
      if (k === 'know' || k === 'next') {
        if (Lesson.auto) return k === 'next' ? { el: null, go: () => Lesson.next() } : null;
        const st = Lesson.q[Lesson.i], fresh = !!(st && st.k === 'new');
        const want = !sign ? 'next' : fresh ? (me === CMD_SIGN.know ? 'next' : 'know') : (me === CMD_SIGN.next ? 'know' : 'next');
        return k === want ? click($('#lBtn')) || click($('#lSkip')) : null;
      }
      if (k === 'start') return click($('.mir-go', body)) || click($('.sg-again', body)) || click($('.cam-off .btn', body));
      if (k === 'again') return Lesson.cur && Lesson.cur.finish ? click($('.fin-again', body)) : click($('.pl-again', body));
      if (k === 'prev') return null;
      return click($$('[data-hn]', body).find(x => x.dataset.hn === k && ok(x)));
    }
    if (scr === 'cam') {
      if (k === 'next') return click($('#cMNext'));
      if (k === 'prev') return click($('#cMPrev'));
      if (k === 'start') return click($('#cGrade'));
      if (k === 'again') return click($('#cRef .pl-again'));
    }
    return null;
  },
  /* 지금 연습하는 낱말. 실제 수어 방식에서 명령 수어와 같으면 그 명령은 쉽니다. */
  practiceId() {
    if (HandIn.scr() === 'cam') return CamPage.it && CamPage.it.id;
    const s = Lesson.q && Lesson.q[Lesson.i];
    /* 손으로 따라 하는 단계에서만. 뜻 고르기에서 쉬면 그 단추 글씨가 사라져 답이 드러납니다. */
    return s && ['new', 'mirror', 'sign'].includes(s.k) && s.it ? s.it.id : '';
  },
  /* 지금 쓸 수 있는 명령. 연습하는 낱말과 같은 수어는 쉽니다. */
  live() {
    const sign = cmdMode() === 'sign', me = sign ? HandIn.practiceId() : '';
    return cmdList().filter(c => !(sign && (CMD_SIGN[c] === me || !WORD_TPL[CMD_SIGN[c]])) && HandIn.target(c));
  },
  /* 이 손이 뜻하는 것: 보기 번호, 'next' 같은 명령, 또는 '' */
  read(res) {
    const want = HAND_NUMS.filter(n => HandIn.target(n));
    const shape = cmdMode() === 'shape';
    const cmd = shape ? HandIn.live() : [];
    const set = want.slice();
    if (cmd.includes('next')) set.push('5');
    if (cmd.includes('prev') && !want.includes('2')) set.push('2');
    const r = set.length ? classify(res.f, set) : null;
    /* 손바닥·주먹은 그 명령을 지금 쓸 수 있을 때만 봅니다. 주먹은 엄지 끝이 손가락 마디에 붙었을 때만이라 엄지를 조금 굽힌 5는 주먹이 아닙니다. */
    const sh = cmd.length ? handShape(res.f) : '';
    if (sh === 'palm' && cmd.includes('start')) return 'start';
    if (sh === 'fist' && cmd.includes('again')) return 'again';
    /* 지숫자 5는 멀리서 조금 흐트러져도 받도록 너그러운 기준으로 봅니다(가장 비슷한 것이 5이고 주먹이 아닐 때). */
    if (r && r.j === '5' && r.loose && cmd.includes('next') && sh !== 'fist') return 'next';
    if (!r || !r.ok) return '';
    if (r.j === '5') return '';
    if (r.j === '2' && !want.includes('2')) return 'prev';
    return r.j;
  },
  how(n) { return !CMDS.includes(n) ? '지숫자 ' + n : cmdMode() === 'sign' ? signWord(n) : CMD_SHAPE[n]; },
  label(n) { return HandIn.how(n); },
  /* 이 명령이 누르는 단추의 글씨(큰 글씨로 무엇을 했는지 보여 줄 때) */
  does(n, tg) { const x = tg && tg.el && (tg.el.querySelector('span') || tg.el).textContent.trim(); return x || (tg && tg.el && tg.el.getAttribute('aria-label')) || '다음'; },
  fire(n, tg) {
    HandIn.lock = n; HandIn.hold = null; HandIn.cap.rest(); HandIn.clear(); HandIn.firedAt = performance.now();
    buzz(true); HandIn.paint(HandIn.label(n)); HandIn.big(n, 1, true, tg); tg.go();
  },
  /* 멀리서도 보이게 화면 위쪽에 큰 글씨로: 알아본 동작 · 할 일, 그리고 차오르는 줄 */
  big(n, p, done, tg) {
    const sec = $(HandIn.scr() === 'cam' ? '#cam' : '#lesson'); if (!sec) return;
    let el = sec.querySelector('.hc-big');
    if (!n) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.className = 'hc-big'; el.setAttribute('aria-live', 'polite'); el.innerHTML = '<b></b><span class="hc-bar"><i></i></span>'; sec.appendChild(el); }
    el.hidden = false;
    el.classList.toggle('done', !!done);
    el.querySelector('b').textContent = CMDS.includes(n) ? `${HandIn.how(n)} · ${HandIn.does(n, tg || HandIn.target(n))}` : `${HandIn.how(n)} · 보기 고르기`;
    el.querySelector('i').style.width = Math.round((p || 0) * 100) + '%';
  },
  /* 손으로 조작하기를 켜 두면 명령을 받는 단추에 할 동작을 작게 보여 줍니다(보기 번호처럼). */
  badges() {
    const want = new Map();
    HandIn.live().forEach(c => {
      const tg = HandIn.target(c);
      if (tg && tg.el) want.set(tg.el, cmdMode() === 'sign' ? signWord(c) : CMD_SHAPE[c].replace(' 세우기', '').replace(' 펴기', '').replace(' 쥐기', ''));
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
        if (!n && t - HandIn.noteAt > 1500) HandIn.paint(res ? '손 보임' : '');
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
  /* 실제 수어 방식: 손을 들어 수어를 하고 내리거나 멈추면, 지금 쓸 수 있는 명령 수어인지 봅니다. */
  signTick(res, v, t) {
    if (!Face.fd) return;
    const d = Face.find(v, t);
    if (d) { HandIn.face = d; HandIn.faceAt = t; }
    const face = t - HandIn.faceAt < 600 ? HandIn.face : null;
    const PL = Face.body(v, t);
    const f = face && res ? sgFrame(res.raw, face, PL, v.videoWidth || 640, v.videoHeight || 480, Hands.flip()) : null;
    const got = HandIn.cap.push(f, t);
    if (!got) return;
    const live = HandIn.live();
    if (!live.length) return;
    const m = cmdSignMatch(got.act, live, HandIn.practiceId());
    const tg = m.c && HandIn.target(m.c);
    if (tg) HandIn.fire(m.c, tg);
    else if (m.near && got.end) { HandIn.noteAt = t; HandIn.paint('한 번 더 해 보세요'); }
  }
};

/* 손 명령 안내: 처음 켤 때 한 번, 설정에서 언제든 */
function cmdGuideSheet() {
  S.cmdGuideSeen = true; saveS();
  const sign = cmdMode() === 'sign';
  const rows = cmdList().map(c => `<div class="hg-row"><b class="one">${CMD_NAME[c]}</b>${sign
    ? `<button class="chip hg-v" data-id="${esc(CMD_SIGN[c])}">${esc(signWord(c))} 수어 보기</button>`
    : `<span class="dim one">${CMD_SHAPE[c]}</span>`}</div>`).join('');
  let pl = null;
  Sheet.open('손으로 조작하기', `<p class="dim">폰에서 떨어져서 손으로 답하고 넘길 수 있어요. ${sign ? '얼굴과 손이 카메라에 함께 보이게 해 주세요. 보기 번호는 1초쯤 들고 있으면 되고, 나머지는 단추에 적힌 수어를 하고 손을 내리면 돼요.' : '손이 카메라에 보이게 하고, 손 모양을 움직이지 말고 1초쯤 들고 있으면 돼요. 단추 아래쪽 줄이 다 차면 눌려요.'}</p>
    <div class="hg-row"><b class="one">보기 고르기</b><span class="dim one">보기 위 번호의 지숫자</span></div>
    ${rows}
    <p class="dim">이전 낱말은 카메라 탭 거울 연습에서만 써요. 채점이 손을 기다리거나 찍는 동안에는 명령을 읽지 않아요. 같은 명령을 또 하려면 손을 한 번 내렸다가 들어 주세요.</p>
    ${sign ? '<p class="dim">연습하는 낱말이 명령 수어와 같으면 그 명령은 쉬어요.</p><div class="pv hg-pv" hidden></div>' : ''}
    <button class="btn pri wide" type="button" id="hgTry">${ic('hand')}<span>따라 해 보기</span></button>
    <div class="field"><span>명령 방식</span><div class="seg" id="hgMode"><button class="${sign ? 'on' : ''}" data-m="sign">실제 수어</button><button class="${sign ? '' : 'on'}" data-m="shape">손 모양</button></div></div>`, box => {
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
  S.cmdWay = m === 'shape' ? 'shape' : 'sign'; saveS();
  if (HandIn.on) { HandIn.stop(); HandIn.start(); }
}

/* 손 명령 연습: 명령을 하나씩 따라 해 보고, 잡히면 다음으로 넘어갑니다.
   손으로 조작하기를 처음 켤 때(예전부터 켜 둔 사람은 다음에 레슨을 열 때) 한 번 나오고, 설정에서 언제든 다시 할 수 있습니다. */
const PRACTICE_TEST = {
  next: f => { const r = classify(f, ['5']); return !!(r && r.loose) && handShape(f) !== 'fist'; },
  start: f => handShape(f) === 'palm',
  again: f => handShape(f) === 'fist',
  prev: f => { const r = classify(f, ['2']); return !!(r && r.ok); }
};
const PRACTICE_HOW = {
  next: '엄지만 세우고 나머지 손가락은 접어요. 레슨에서 다음으로 넘어가요.',
  start: '다섯 손가락을 펴서 손바닥이 카메라를 보게 들어요. 채점을 시작해요.',
  again: '엄지로 손가락을 감싸 주먹을 쥐어요. 영상을 처음부터 다시 봐요.',
  prev: '검지와 중지만 펴요. 카메라 탭 거울 연습에서 이전 낱말로 가요.'
};
const PRACTICE_SIGN = {
  know: '새 낱말을 다 보고 알겠다고 할 때 해요.',
  start: '채점 받기처럼 무언가 시작할 때 해요.',
  again: '영상을 다시 보거나 레슨을 다시 할 때 해요.',
  next: '다음으로 넘어가거나 건너뛸 때 해요.',
  prev: '카메라 탭 거울 연습에서 이전 낱말로 갈 때 해요.'
};
function cmdPractice() {
  const sign = cmdMode() === 'sign', list = cmdList();
  S[sign ? 'cmdSignPracticed' : 'cmdPracticed'] = true; S.cmdGuideSeen = true; saveS();
  const how = c => (sign ? signWord(c) : CMD_SHAPE[c]);
  const wasPaused = HandIn.paused; HandIn.paused = true;
  let k = 0, gen = 1, hold = 0, last = 0, cap = cmdCapture(), noteAt = -1e9, face = null, faceAt = -1e9, pl = null;
  Sheet.open('손 명령 연습', `<p class="dim">폰을 세워 두고 ${sign ? '얼굴과 손이' : '손이'} 카메라에 보이게 서 주세요. 아래 동작을 하나씩 해 보면, 잡힐 때 다음으로 넘어가요.</p>
    <div class="hp-top"><div class="hp-cam"><video playsinline muted></video><span class="hp-see"></span></div>
      <div class="hp-now"><span class="dim one hp-k"></span><b class="hp-t"></b><span class="dim hp-d"></span><span class="hc-bar"><i class="hp-bar"></i></span></div></div>
    ${sign ? '<div class="pv hp-pv"></div>' : ''}
    <ol class="hp-list">${list.map(c => `<li data-c="${c}"><b class="one">${CMD_NAME[c]}</b><span class="dim one">${how(c)}</span>${ic('circle-check')}</li>`).join('')}</ol>
    <div class="row2"><button class="btn" type="button" id="hpSkip">이 동작 넘기기</button><button class="btn pri" type="button" id="hpDone">다 했어요</button></div>`, box => {
    const v = $('video', box), see = $('.hp-see', box);
    const paint = () => {
      $$('.hp-list li', box).forEach((li, i) => { li.classList.toggle('on', i === k); li.classList.toggle('ok', i < k); });
      const c = list[k];
      if (!c) {
        $('.hp-k', box).textContent = '연습 끝';
        $('.hp-t', box).textContent = '모두 해 봤어요';
        $('.hp-d', box).textContent = '레슨과 거울 연습에서 그대로 쓰면 돼요. 설정에서 언제든 다시 연습할 수 있어요.';
        $('.hp-bar', box).style.width = '100%';
        $('#hpSkip', box).disabled = true;
        return;
      }
      $('.hp-k', box).textContent = `${k + 1}/${list.length} · ${CMD_NAME[c]}`;
      $('.hp-t', box).textContent = sign ? signWord(c) : `${CMD_SHAPE[c]}를 해 보세요`;
      $('.hp-d', box).textContent = sign ? PRACTICE_SIGN[c] : PRACTICE_HOW[c];
      $('.hp-bar', box).style.width = '0%';
      if (sign) { const it = BY_ID[CMD_SIGN[c]]; if (it) { if (!pl) pl = makePlayer($('.hp-pv', box)); pl.play([it]); } }
    };
    const pass = () => { buzz(true); k++; hold = 0; cap.rest(); paint(); };
    $('#hpSkip', box).onclick = () => { if (list[k]) { k++; hold = 0; cap.rest(); paint(); } };
    $('#hpDone', box).onclick = () => Sheet.close();
    paint();
    const g = gen;
    const alive = () => g === gen && v.isConnected;
    const tick = () => {
      if (!alive()) return;
      const t = performance.now();
      if (t - last >= 80 && v.readyState >= 2 && list[k]) {
        const dt = last ? Math.min(200, t - last) : 0;
        last = t;
        try {
          const res = Hands.detect(v, t), c = list[k];
          if (!sign) {
            const seen = !res ? '' : PRACTICE_TEST.next(res.f) ? '엄지' : handShape(res.f) === 'palm' ? '손바닥' : PRACTICE_TEST.again(res.f) ? '주먹' : PRACTICE_TEST.prev(res.f) ? '지숫자 2' : '손 보임';
            see.textContent = res ? '보이는 모양: ' + seen : '손이 안 보여요';
            hold = res && PRACTICE_TEST[c](res.f) ? hold + dt : 0;
            $('.hp-bar', box).style.width = Math.min(100, Math.round(hold / 7)) + '%';
            if (hold >= 700) pass();
          } else if (Face.fd) {
            const d = Face.find(v, t);
            if (d) { face = d; faceAt = t; }
            const fc = t - faceAt < 600 ? face : null, PL = Face.body(v, t);
            const f = fc && res ? sgFrame(res.raw, fc, PL, v.videoWidth || 640, v.videoHeight || 480, Hands.flip()) : null;
            if (t - noteAt > 2000) see.textContent = !fc ? '얼굴이 안 보여요' : cap.busy() ? '보고 있어요' : res ? '손 보임' : '손을 들고 수어를 하세요';
            const got = cap.push(f, t);
            if (got) {
              const m = cmdSignMatch(got.act, list, '');
              if (m.c === c) pass();
              else if (got.end) { noteAt = t; see.textContent = m.near && !m.c ? '비슷해요. 한 번 더 해 보세요' : m.c || m.top ? `'${m.c ? signWord(m.c) : BY_ID[m.top] ? BY_ID[m.top].w : ''}'에 더 가까워요` : '영상처럼 한 번 더 해 보세요'; }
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
