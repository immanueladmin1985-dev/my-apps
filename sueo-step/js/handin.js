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
   주먹 쥐기: 네 손가락 끝이 모두 손목 가까이 접혀 있고 엄지 끝이 검지·중지 마디 가까이 있음.
   지문자·지숫자 기본 견본 1,500여 개 가운데 어느 것도 이 두 모양으로 잡히지 않는 것을 확인했습니다(엄지를 편 지숫자 5, 엄지를 접은 4·ㅂ 포함). */
function handShape(f) {
  const P = i => [f[3 * i], f[3 * i + 1]], dd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), W = [0, 0];
  const tips = [8, 12, 16, 20].map(i => dd(P(i), W));
  const thumbOut = dd(P(4), P(5)), thumbIn = Math.min(dd(P(4), P(6)), dd(P(4), P(10)));
  const up = [[5, 8], [9, 12], [13, 16]].every(([a, b]) => { const dy = P(b)[1] - P(a)[1], dx = P(b)[0] - P(a)[0]; return dy <= -0.7 && Math.abs(dx) < -dy; });
  if (Math.min(...tips) >= 1.5 && up && thumbOut >= 0.8) return 'palm';
  if (Math.max(...tips) < 1.15 && thumbIn < 0.5) return 'fist';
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
  },
  stop() { HandIn.gen++; HandIn.on = false; HandIn.run = false; HandIn.sig = null; HandIn.clear(); HandIn.paint(); },
  toggle() {
    S.handIn = !HandIn.on; saveS();
    if (S.handIn) {
      HandIn.start();
      if (!S.cmdGuideSeen) cmdGuideSheet();
      else toast(cmdMode() === 'sign' ? '보기는 지숫자로 고르고, 명령은 수어로 해요' : '보기는 지숫자로 골라요. 엄지는 다음, 손바닥은 다시 하기예요');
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
    /* 손바닥·주먹은 그 명령을 지금 쓸 수 있을 때만 봅니다. */
    const sh = cmd.length ? handShape(res.f) : '';
    if (sh === 'palm' && cmd.includes('again')) return 'again';
    if (sh === 'fist' && cmd.includes('replay')) return 'replay';
    const set = want.slice();
    if (cmd.includes('next')) set.push('5');
    if (cmd.includes('prev') && !want.includes('2')) set.push('2');
    if (!set.length) return '';
    const r = classify(res.f, set);
    if (!r || !r.ok) return '';
    if (r.j === '5') return cmd.includes('next') ? 'next' : '';
    if (r.j === '2' && !want.includes('2')) return 'prev';
    return r.j;
  },
  label(n) { return CMD_NAME[n] || '지숫자 ' + n; },
  fire(n, tg) {
    HandIn.lock = n; HandIn.hold = null; HandIn.clear(); HandIn.firedAt = performance.now();
    buzz(true); HandIn.paint(HandIn.label(n)); tg.go();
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
      if (!tg) { HandIn.hold = null; HandIn.clear(); }
      else {
        const w = res.pts[0], pz = Math.hypot(res.pts[9].x - w.x, res.pts[9].y - w.y) || 0.05;
        if (!HandIn.hold || HandIn.hold.n !== n) { HandIn.clear(); HandIn.hold = { n, t0: t, x: w.x, y: w.y }; }
        /* 손이 움직이면(수어를 하는 중이면) 처음부터 다시 셉니다. */
        else if (Math.hypot(w.x - HandIn.hold.x, w.y - HandIn.hold.y) > pz * 0.6) HandIn.hold = { n, t0: t, x: w.x, y: w.y };
        const isCmd = CMDS.includes(n), practice = scr === 'cam' || !!$('#lBody .cam-v');
        const need = !isCmd ? 700 : practice ? 1300 : 1000;
        const p = Math.min(1, (t - HandIn.hold.t0) / need);
        if (tg.el) { tg.el.classList.add('hn-hold'); tg.el.style.setProperty('--hp', p.toFixed(2)); }
        HandIn.paint(HandIn.label(n));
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
    <div class="field"><span>명령 방식</span><div class="seg" id="hgMode"><button class="${sign ? '' : 'on'}" data-m="shape">손 모양</button><button class="${sign ? 'on' : ''}" data-m="sign">실제 수어</button></div></div>`, box => {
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
