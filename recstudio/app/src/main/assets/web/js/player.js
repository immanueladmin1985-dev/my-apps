'use strict';
/* 재생과 녹음. 소리는 안드로이드 쪽 엔진이 내고, 여기서는 시키고 지켜본다 */
let idleT = 0, dir = '', irDir = '', route = { type: 'speaker', name: '' }, stateT = 0;

function pushState(hide) {
  if (!app.song) return '';
  clearTimeout(stateT); stateT = 0;
  return Nat.setState(stateText(app.song, dir, hide || app.hide, irDir));
}
/* 막대를 미는 동안에는 너무 자주 보내지 않는다 */
function pushSoon() { if (!stateT) stateT = setTimeout(() => { stateT = 0; pushState(); }, 40); }
function pushOptions() {
  const s = app.set;
  Nat.options(Math.pow(10, s.gain / 20), s.click, !!s.metro, !!(s.monitor && route.type !== 'speaker' && (app.rec || app.ready || app.listen)), app.sel || -1);
}
/* 고른 입력 장치. 지금 꽂혀 있지 않으면 0(자동) */
function inputId() { const k = app.set.input; if (!k) return 0; try { const d = JSON.parse(Nat.inputs()).find((x) => x.type === k); return d ? d.id : 0; } catch (e) { return 0; } }
function openAudio(input) { return Nat.open(!!(input || app.listen), presetNo(), inputId(), !!app.set.safe); }
/* 듣기: 이어폰으로 내 소리를 바로 듣는다. 고른 트랙의 이펙트도 함께 들린다 */
async function toggleListen() {
  const s = app.set; route = JSON.parse(Nat.route());
  if (s.monitor) { s.monitor = app.listen = false; saveSet(); pushOptions(); pushState(); if (!app.playing && !app.rec) goIdle(); showButtons(); return; }
  if (route.type === 'speaker') { toast('유선 이어폰을 꽂으면 내 소리를 들을 수 있습니다.', { ms: 4000 }); return; }
  if (!(await call('askMic'))) { toast('마이크 권한을 허용해 주세요.'); return; }
  s.monitor = true; saveSet();
  if (!app.rec && app.song) { app.listen = true; clearTimeout(idleT); if (app.playing) { Nat.stop(); stopped(); clearTimeout(idleT); } const e = openAudio(true); if (e) { app.listen = false; toast(audioErr(e), { err: 1 }); } }
  pushOptions(); pushState(); showButtons();
  toast(route.type === 'bt' ? '블루투스는 소리가 늦게 들립니다. 유선 이어폰이 좋습니다.' : '이제 이어폰으로 내 소리가 들립니다.', { ms: 4000 });
}
const presetNo = () => ({ normal: 0, raw: 1, live: 2 }[app.set.mic] || 0);
function audioErr(e) { return /in:/.test(e) ? '마이크를 켜지 못했습니다. 다른 앱이 마이크를 쓰고 있는지 확인해 주세요.' : '소리 장치를 켜지 못했습니다. 다른 앱의 소리를 끄고 다시 눌러 주세요. (' + e.replace('out:', '') + ')'; }

function setPos(f) {
  app.pos = Math.max(0, Math.round(f));
  if (app.playing && !app.rec) startPlay(app.pos);
  showTime(); redraw();
}
/* 고른 트랙에서 한 조각씩 앞으로. 듣는 중에는 그사이 조금 흘러가므로 1.5초까지는 맨 앞으로 본다 */
function stepBack() {
  cancelAnimationFrame(TL.spin); TL.spin = 0;
  setPos(prevStart(cur(), app.pos, app.playing ? SR * 1.5 : 240, app.range ? Math.round(app.range.a) : null)); tip('back', '꾹 누르면 곡 맨 앞으로 갑니다.');
}
function toFront() { cancelAnimationFrame(TL.spin); TL.spin = 0; setPos(0); }
function startPlay(from) {
  const s = app.song, end = songEnd(s);
  if (!end) { toast('아직 소리가 없습니다. 빨간 버튼으로 녹음해 주세요.'); return; }
  const r = app.range, loop = r && r.b - r.a > 2400;
  let p = from == null ? app.pos : from;
  if (loop && (p < r.a || p >= r.b - 480)) p = r.a; else if (!loop && p >= end - 480) p = 0;
  clearTimeout(idleT);
  const e = openAudio(false);
  if (e) { toast(audioErr(e), { err: 1 }); return; }
  pushOptions(); pushState();
  Nat.play(p, loop ? r.a : -1, loop ? r.b : -1, loop ? -1 : end + SR);
  app.playing = true; app.pos = p; app.seen = false; app.t0 = performance.now();
  Nat.awake(true); showButtons(); watch();
}
function togglePlay() {
  if (app.rec) { finishRec(); return; }
  if (app.playing) { Nat.stop(); stopped(); } else startPlay();
}
function stopped() { app.playing = false; Nat.awake(false); showButtons(); goIdle(); }
/* 멈추고 조금 지나면 마이크와 스피커를 놓아 준다 */
function goIdle() { clearTimeout(idleT); idleT = setTimeout(() => { if (!app.playing && !app.rec && !app.ready && !app.listen) Nat.closeAudio(); }, 3000); if (!app.listen) Nat.idle(); }

let watching = false;
function watch() { if (watching) return; watching = true; requestAnimationFrame(tick); }
function tick() {
  if (!app.playing && !app.rec) { watching = false; meters(null); return; }
  poll(); requestAnimationFrame(tick);
}
function poll() {
  const v = Nat.status().split(',').map(Number), on = v[0] > 0.5, recOn = v[1] > 0.5;
  if (on || recOn) app.seen = true;
  // 장치가 켜지는 데 걸리는 시간은 기다려 준다
  const gone = !on && !recOn && (app.seen || performance.now() - app.t0 > 4000);
  if (v[7] > 0.5) { if (app.rec) finishRec('이어폰이나 소리 장치가 바뀌어 녹음을 멈췄습니다.'); else if (app.playing) { stopped(); toast('소리 장치가 바뀌어 멈췄습니다.'); } return; }
  if (app.rec) {
    const r = app.rec, left = v[2];
    countdown(left > 0 ? left : r.a >= 0 && app.seen ? (r.a - v[8]) / SR : 0, left <= 0);
    if (app.seen && performance.now() - r.latT > 1000 && r.lats.length < 600) { r.latT = performance.now(); r.lats.push(latencyNow()); }
    if (left <= 0) app.pos = v[8];
    if (r.peaks.length < 4e6) { const b = Nat.recPeaks(r.peaks.n || 0); if (b) { const a = bytesOf(b); growPeaks(r, a); } }
    if (gone && !r.closing) { finishRec(); return; }
  } else if (app.playing) {
    if (gone) { app.pos = app.range ? app.pos : 0; stopped(); }
    else if (on) app.pos = v[8];
  }
  meters(v); showTime(); redraw();
}
function growPeaks(r, a) {
  const n = r.peaks.n || 0;
  if (n + a.length > r.peaks.length) { const b = new Uint8Array(Math.max(6000, (n + a.length) * 2)); b.set(r.peaks.subarray(0, n)); r.peaks = b; }
  r.peaks.set(a, n); r.peaks.n = n + a.length;
}
let hot = 0;
function meters(v) {
  const L = $('lvl');
  if (!v) { L.style.transform = 'scaleX(0)'; document.querySelectorAll('.mt i').forEach((i) => { i.v = 0; i.style.transform = ''; }); return; }
  const m = app.rec ? v[3] : Math.max(v[4], v[5]);
  meters.now = Math.max(m, (meters.now || 0) * 0.88);
  L.style.transform = 'scaleX(' + Math.min(1, Math.sqrt(meters.now)) + ')';
  if (app.rec && m > 0.985) { hot = 40; app.rec.clipped = true; }
  $('lvl').parentNode.classList.toggle('hot', hot > 0); if (hot) hot--;
  const ids = app.song.tracks.map((t) => t.id), p = Nat.trackPeaks(ids.join(',')).split(',');
  ids.forEach((id, i) => document.querySelectorAll('.mt[data-id="' + id + '"] i').forEach((e) => { e.v = Math.max(+p[i] || 0, (e.v || 0) * 0.86); const k = Math.min(1, Math.sqrt(e.v)); e.style.transform = e.parentNode.classList.contains('hz') ? 'scaleX(' + k + ')' : 'scaleY(' + k + ')'; }));
  const M = $('mlvl'); if (M) { const k = Math.min(1, Math.sqrt(Math.max(v[4], v[5]))); M.v = Math.max(k, (M.v || 0) * 0.94); M.style.transform = 'scaleX(' + M.v + ')'; }
}
/* 녹음이 시작될 때까지 남은 박. lead: 앞부분을 들려주는 중 */
function countdown(left, lead) {
  let el = $('countdown');
  if (left <= 0) { if (el) el.remove(); return; }
  if (!el) { el = h('div', { id: 'countdown' }); document.body.append(el); }
  el.classList.toggle('lead', !!lead); el.dataset.t = lead ? '앞부분 듣는 중' : '';
  el.textContent = Math.max(1, Math.ceil(left / (60 / app.song.bpm) - 0.02));
}

/* 이 폰에서 잰 왕복 지연. 재지 않았으면 폰이 알려 주는 값, 그것도 없으면 흔한 값 */
const calKey = () => route.type + (app.set.safe ? '+s' : '');
function latencyNow() {
  const c = app.set.cal[calKey()];
  if (c != null) return c;
  const e = Nat.estimate();
  return e > 0 ? Math.round(e) + Nat.look() : 2900 + Nat.look();
}

async function startRec() {
  if (app.rec) { finishRec(); return; }
  if (app.playing) { Nat.stop(); app.playing = false; }
  if (app.busyRec) return;
  app.busyRec = true; if (app.mode) setMode('');
  try {
    if (!(await call('askMic'))) {
      const go = await dialog('마이크 권한이 필요합니다', '설정의 권한에서 마이크를 허용해 주세요.', [{ t: '닫기', v: 0, cls: 'quiet' }, { t: '설정 열기', v: 1, cls: 'pri' }]);
      if (go) Nat.appSettings();
      return;
    }
    const s = app.song, t = track(s, app.sel) || s.tracks[0], set = app.set, bar = 60 * SR / s.bpm * s.beats, others = s.tracks.some((q) => q !== t && !q.mute && q.clips.length);
    app.sel = t.id; selectClip(0);
    if (JSON.parse(Nat.about()).free < 2e8) { toast('폰에 남은 공간이 부족합니다. 200MB 넘게 비운 뒤 녹음해 주세요.', { err: 1, ms: 5000 }); return; }
    route = JSON.parse(Nat.route());
    if (others && !app.told) {
      app.told = true;
      if (route.type === 'speaker') toast('유선 이어폰을 쓰면 반주가 마이크에 섞이지 않습니다.', { ms: 5000 });
      else if (route.type === 'bt' && set.cal[calKey()] == null) toast('블루투스는 소리가 늦습니다. 설정에서 밀림을 맞춰 주세요.', { ms: 6000 });
    }
    // 카운트가 끝나면 앞부분을 들려주고, 흰 선(구간을 정했으면 구간의 처음)부터 담는다
    const at = Math.round(app.range ? app.range.a : app.pos), from = leadFrom(s, at, set.lead);
    let a = -1, b = -1, count = Math.round(set.count * bar), stopAt = -1;
    if (from < at) a = at;
    if (app.range) { a = at; b = Math.round(app.range.b); stopAt = b + 4800; if (!count && from === at) count = Math.round(bar); }
    clearTimeout(idleT);
    const e = openAudio(true);
    if (e) { toast(audioErr(e), { err: 1, ms: 5000 }); return; }
    app.rec = { file: '', track: t.id, from, countIn: count, a, b, lat: latencyNow(), lats: [], latT: 0, peaks: new Uint8Array(6000) };
    app.rec.peaks.n = 0;
    app.hide = { track: t.id, a: a >= 0 ? a : from, b: b >= 0 ? b : 1e12 };
    pushOptions(); pushState();
    const file = Nat.startRec(app.id, from, count, stopAt, app.rec.lat);
    if (!file) { app.rec = null; app.hide = null; toast('녹음 파일을 만들지 못했습니다. 다시 눌러 주세요.', { err: 1 }); return; }
    app.rec.file = file;
    // 앱이 갑자기 꺼져도 다음에 열 때 살릴 수 있게 먼저 적어 둔다
    s.pending = { file, track: t.id, from, countIn: count, a, b, lat: app.rec.lat };
    saveNow();
    app.pos = from; app.seen = false; app.t0 = performance.now();
    document.body.classList.add('recording'); Nat.awake(true); closeSheet(); closePanel(); toggleMixer(false); showButtons(); renderHint(); showClipbar(); watch();
  } finally { app.busyRec = false; }
}
async function finishRec(why) {
  const r = app.rec; if (!r || r.closing) return;
  r.closing = true;
  // 멈추기 전에, 장치가 돌고 있을 때 지연을 한 번 더 읽는다
  // 잰 값들의 가운데를 써서, 순간적으로 튄 값에 끌려가지 않게 한다
  if (app.seen) r.lats.push(latencyNow());
  const lat = r.lats.length ? r.lats.sort((a, b) => a - b)[r.lats.length >> 1] : r.lat;
  let res = [0, 0, 1];
  try { res = await call('stopRec'); } catch (e) { /* 아래에서 알린다 */ }
  const s = app.song, before = r.a >= 0 ? r.a : r.from;
  app.rec = null; app.hide = null; app.playing = false; countdown(0);
  document.body.classList.remove('recording'); Nat.awake(false);
  s.pending = null;
  const c = res[0] > 0 ? placeRecording(s, r, res[0], lat) : null;
  if (c) {
    TL.peaks[r.file] = r.peaks.slice(0, r.peaks.n);
    app.clip = c.id; app.pos = c.start; commit(); tlMove(0, 0);
    if (why) toast(why + ' 그때까지는 저장했습니다.', { ms: 5000 });
    else if (res[2]) toast('저장 공간이 모자라 녹음 뒷부분이 빠졌을 수 있습니다.', { err: 1, ms: 6000 });
    else if (res[1] > 0) toast('녹음 중에 소리가 잠깐 끊긴 곳이 있습니다. 한번 들어 보세요.', { ms: 5000 });
    else if (r.clipped) toast('소리가 너무 커서 찢어진 곳이 있습니다. 녹음 설정에서 마이크 크기를 줄여 보세요.', { ms: 6000 });
    else if (takeGroup(track(s, r.track) || s.tracks[0], c)) toast('전 녹음도 남아 있습니다.', { act: '골라 듣기', run: () => { app.clip = c.id; takeSheet(); }, ms: 7000 });
    runNeeds();
  } else { app.pos = before; saveNow(); toast(why || '녹음이 너무 짧아 저장하지 않았습니다.'); }
  showButtons(); showTime(); renderHint(); showClipbar(); pushState(); redraw(); goIdle();
}

/* 잡음 줄이기와 음정 보정처럼 시간이 걸리는 처리 */
async function withProgress(title, run) {
  const bar = h('i'), note = h('p.dim', null, ''); let stop = false;
  const box = h('div.dlg', null, h('div', null, h('h2', null, title), h('div.prog', null, bar), note,
    h('div.acts', null, h('button.btn.quiet', { onclick: () => { stop = true; Nat.jobCancel(); } }, '취소'))));
  document.body.append(box);
  app.busy = true;
  const t = setInterval(() => { bar.style.width = Math.round(Nat.jobProgress() * 100) + '%'; }, 120);
  try { return await run((s) => { note.textContent = s; }, () => stop); }
  catch (e) { if (!stop) toast(e.message, { err: 1, ms: 5000 }); return null; }
  finally { clearInterval(t); box.remove(); app.busy = false; }
}
async function runNeeds() {
  const s = app.song, need = songNeeds(s);
  if (!need.length || app.busy) return true;
  const r = await withProgress('소리를 다듬는 중', async (say, stopped) => {
    for (let i = 0; i < need.length; i++) {
      if (stopped()) return false;
      const n = need[i]; say(n.job.type === 'tune' ? '음정 보정' : '잡음 줄이기');
      const src = n.src || s.proc[n.from];
      const o = await call('job', app.id, JSON.stringify(Object.assign({ src }, n.job)));
      s.proc[n.key] = o.file;
    }
    return true;
  });
  saveSoon(); pushState();
  return !!r;
}
