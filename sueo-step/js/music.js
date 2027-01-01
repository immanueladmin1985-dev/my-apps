'use strict';
/* 배경음악. 첫 화면을 여는 데 부담이 없게, 처음 누를 때 받아서 작게 시작합니다(휴대폰 브라우저는 누른 뒤에만 소리를 냅니다).
   아이폰은 audio 태그의 크기를 바꾸지 못하므로 Web Audio 로 틀고 크기를 맞춥니다.
   파일은 120초짜리 고리 앞뒤에 1초씩 이어 붙인 것입니다(끝 1초 + 120초 + 처음 1초).
   0.5초부터 정확히 120초를 되풀이하므로, 압축 때문에 앞에 빈틈이 생겨도 이음새는 끊기지 않습니다.
   곡을 바꾸면 파일 이름의 번호를 올리고 LOOP 를 새 고리 길이로 맞춥니다. */
const Music = {
  FILE: 'music/bgm-1.mp3', LOOP: 120,
  ctx: null, gain: null, src: null, buf: null, loading: null, busy: false, stuck: false, retryAt: 0,
  on() { return S.bgm !== false; },
  vol() { const v = Number(S.bgmVol); return isFinite(v) ? Math.min(100, Math.max(0, v)) : 50; },
  /* 작은 쪽을 더 곱게 나눔. 50이면 곡의 원래 크기에서 9dB 쯤 줄어듭니다. */
  level() { return Music.on() ? Math.pow(Music.vol() / 100, 1.5) : 0; },
  want() { return Music.level() > 0 && document.visibilityState !== 'hidden'; },
  ramp(v, sec) { const c = Music.ctx; if (!c) return; try { Music.gain.gain.cancelScheduledValues(c.currentTime); Music.gain.gain.setTargetAtTime(v, c.currentTime, sec); } catch (e) {} },
  make() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { Music.ctx = new AC({ latencyHint: 'playback' }); } catch (e) { try { Music.ctx = new AC(); } catch (x) { return false; } }
    const c = Music.ctx;
    Music.gain = c.createGain(); Music.gain.gain.value = 0; Music.gain.connect(c.destination);
    /* 전화나 카메라 때문에 멈췄으면 잠시 뒤 다시 켭니다. 안 되면 다음에 누를 때 켭니다. */
    c.onstatechange = () => { if (c === Music.ctx && c.state !== 'running' && c.state !== 'closed') setTimeout(() => { if (c === Music.ctx && Music.want()) Music.resume(); }, 500); };
    return true;
  },
  resume() { const c = Music.ctx; if (!c || c.state === 'running') return; try { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} },
  load() {
    if (Music.buf) return Promise.resolve(Music.buf);
    if (!Music.loading) {
      const c = Music.ctx;
      Music.loading = fetch(Music.FILE).then(r => { if (!r.ok) throw new Error('bgm ' + r.status); return r.arrayBuffer(); })
        .then(b => new Promise((ok, no) => { const p = c.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
        .then(b => { Music.loading = null; Music.buf = b; return b; }, e => { Music.loading = null; throw e; });
    }
    return Music.loading;
  },
  /* 화면을 누를 때마다 부르지만, 이미 나오고 있으면 아무 일도 하지 않습니다. */
  tap() {
    if (!Music.want()) return;
    if (Music.stuck && Music.ctx) { Music.drop(true); }
    Music.stuck = false;
    if (!Music.ctx && !Music.make()) return;
    const c = Music.ctx;
    if (c.state !== 'running') { Music.resume(); setTimeout(() => { if (c === Music.ctx && Music.want() && c.state !== 'running') Music.stuck = true; }, 2000); }
    if (Music.src) { Music.ramp(Music.level(), 0.3); return; }
    if (!Music.busy && Date.now() >= Music.retryAt) Music.start();
  },
  async start() {
    Music.busy = true;
    try {
      const b = await Music.load();
      if (Music.ctx && !Music.src && Music.on()) {
        const s = Music.ctx.createBufferSource(); s.buffer = b; s.loop = true;
        if (b.duration >= Music.LOOP + 1) { s.loopStart = 0.5; s.loopEnd = 0.5 + Music.LOOP; }
        s.connect(Music.gain); s.start(0, b.duration >= Music.LOOP + 1 ? 1 : 0);
        Music.src = s; Music.ramp(Music.want() ? Music.level() : 0, 0.8);
      }
    } catch (e) { Music.retryAt = Date.now() + 20000; }
    Music.busy = false;
    if (!Music.on()) Music.drop();
  },
  /* 소리 장치를 닫고 기억 공간을 돌려줍니다. keep 이면 풀어 둔 곡은 남깁니다. */
  drop(keep) {
    const c = Music.ctx, s = Music.src;
    Music.ctx = Music.gain = Music.src = null; if (!keep) Music.buf = null;
    try { if (s) s.stop(); } catch (e) {}
    try { if (c) { const p = c.close(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
  },
  /* 끄기·볼륨·화면 숨김이 바뀔 때마다 지금 상태에 맞춤 */
  sync() {
    if (Music.want()) { if (Music.ctx) { Music.resume(); Music.ramp(Music.level(), 0.05); } return; }
    const c = Music.ctx; if (!c) return;
    Music.ramp(0, 0.03);
    setTimeout(() => {
      if (c !== Music.ctx || Music.want()) return;
      if (!Music.on()) { if (!Music.busy) Music.drop(); }
      else try { const p = c.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    }, 150);
  },
  /* ----- 설정 화면 ----- */
  html() {
    return `<div class="bgm"><label class="row-set"><span class="grow"><b class="one">배경음악</b><span class="dim">끄면 음소거돼요</span></span><span class="switch"><input type="checkbox" id="sBgm"><i></i></span></label>
      <div class="bgm-v"><span class="bgm-i"></span><input class="range" id="sBgmVol" type="range" min="0" max="100" step="5" aria-label="배경음악 볼륨"><b class="num" id="sBgmNum"></b></div></div>`;
  },
  mount(box) {
    const sw = $('#sBgm', box), r = $('#sBgmVol', box); if (!sw) return;
    const paint = () => {
      const v = Music.vol(), on = Music.on(); sw.checked = on; r.value = v; r.style.setProperty('--p', v + '%'); r.setAttribute('aria-valuetext', on ? v + '%' : v + '%, 음소거');
      $('#sBgmNum', box).textContent = v + '%'; $('.bgm', box).classList.toggle('off', !on); $('.bgm-i', box).innerHTML = ic(on && v > 0 ? 'volume-2' : 'volume-x');
    };
    sw.onchange = () => { S.bgm = sw.checked; if (S.bgm && !Music.vol()) S.bgmVol = 50; saveS(); paint(); Music.sync(); Music.tap(); };
    /* 음소거한 채로 볼륨을 움직이면 음소거가 풀립니다. */
    r.oninput = () => { S.bgmVol = +r.value; S.bgm = true; paint(); Music.sync(); };
    r.onchange = () => { saveS(); Music.tap(); };
    paint();
  }
};
['pointerup', 'touchend', 'click', 'keydown'].forEach(n => document.addEventListener(n, () => Music.tap(), { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => Music.sync());
window.addEventListener('pagehide', () => { const c = Music.ctx; if (c) try { const p = c.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) {} });
window.addEventListener('pageshow', () => Music.sync());
