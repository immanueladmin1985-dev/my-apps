'use strict';
/* 손으로 답하기: 레슨에서 지숫자를 잠깐 들고 있으면 그 번호의 보기를 누른 것으로 칩니다.
   1~4, 6~9 는 보기 고르기, 5(엄지 세우기)는 다음으로 넘기기입니다.
   카메라 화면은 이 기기 안에서만 쓰고 어디로도 보내지 않습니다. */
const HAND_NUMS = ['1', '2', '3', '4', '6', '7', '8', '9'];
function handNum(k) { return HAND_NUMS[k] || ''; }
function hnBadge(k) { const n = handNum(k); return n ? `<i class="hn" aria-hidden="true">${n}</i>` : ''; }
const HandIn = {
  on: false, run: false, paused: false, gen: 0, hold: null, holdT: 0, lock: '', last: 0,
  video() { return $('#lHv'); },
  async start() {
    const g = ++HandIn.gen;
    HandIn.on = true; HandIn.paint('준비 중');
    try { await Cam.start(HandIn.video()); await Hands.load(); }
    catch (e) { if (g !== HandIn.gen) return; HandIn.on = false; S.handIn = false; saveS(); HandIn.paint(); toast(Cam.why(e), 'err'); return; }
    if (g !== HandIn.gen) return;
    HandIn.run = true; HandIn.lock = ''; HandIn.hold = null;
    HandIn.paint();
    HandIn.loop(g);
  },
  stop() { HandIn.gen++; HandIn.on = false; HandIn.run = false; HandIn.clear(); HandIn.paint(); },
  toggle() {
    S.handIn = !HandIn.on; saveS();
    if (S.handIn) { HandIn.start(); toast('지숫자를 잠깐 들면 그 번호로 답해요. 5(엄지)는 넘기기예요.'); }
    else { HandIn.stop(); if (!document.querySelector('#lBody .cam-v')) Cam.stop(); }
  },
  paint(note) {
    const b = $('#lHand'), box = $('#lHv') && $('#lHv').parentNode;
    if (b) { b.classList.toggle('on', HandIn.on); b.setAttribute('aria-pressed', String(HandIn.on)); }
    if (box) box.hidden = !HandIn.on;
    $('#lesson').classList.toggle('hand-on', HandIn.on);
    const t = $('#lHt'); if (t) t.textContent = note || '';
  },
  clear() { $$('#lesson .hn-hold').forEach(x => { x.classList.remove('hn-hold'); x.style.removeProperty('--hp'); }); },
  /* 지금 화면에서 이 번호가 할 일: 보기 단추를 누르거나, 5면 다음으로 넘깁니다. */
  target(n) {
    if (n === '5') {
      if (Lesson.auto) return { el: null, go: () => Lesson.next() };
      const b = $('#lBtn');
      return b && !b.hidden && !b.disabled ? { el: b, go: () => b.click() } : null;
    }
    const el = $$('#lBody [data-hn]').find(x => x.dataset.hn === n && !x.disabled && !x.closest('[hidden]'));
    return el ? { el, go: () => el.click() } : null;
  },
  loop(g) {
    if (g !== HandIn.gen || !HandIn.run) return;
    const t = performance.now(), v = HandIn.video();
    if (t - HandIn.last >= 80 && curScreen === 'lesson' && v && v.readyState >= 2 && !Grader.busy && !HandIn.paused) {
      HandIn.last = t;
      let n = '';
      try {
        const res = Hands.detect(v, t);
        const r = res && classify(res.f, HAND_NUMS.concat('5'));
        if (r && r.ok) n = r.j;
        HandIn.paint(res ? (n ? '지숫자 ' + n : '손 보임') : '');
      } catch (e) { n = ''; }
      if (!n) HandIn.lock = '';
      if (n && n === HandIn.lock) n = '';
      const tg = n ? HandIn.target(n) : null;
      if (!tg) { HandIn.hold = null; HandIn.clear(); }
      else {
        if (!HandIn.hold || HandIn.hold.n !== n) { HandIn.clear(); HandIn.hold = { n, t0: t }; }
        const need = n === '5' ? 1000 : 700;
        const p = Math.min(1, (t - HandIn.hold.t0) / need);
        if (tg.el) { tg.el.classList.add('hn-hold'); tg.el.style.setProperty('--hp', p.toFixed(2)); }
        if (p >= 1) { HandIn.lock = n; HandIn.hold = null; HandIn.clear(); tg.go(); }
      }
    }
    requestAnimationFrame(() => HandIn.loop(g));
  }
};
