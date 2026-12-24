'use strict';
const app = { id: '', song: null, sel: 1, clip: 0, pos: 0, playing: false, rec: null, range: null, mode: '', tab: 'track', panel: '', listen: false, hist: [], hi: -1, set: null, hide: null };
const SET0 = { gain: 0, click: 0.6, metro: false, monitor: false, mic: 'normal', count: 1, snap: true, input: 0, safe: false, cal: {} };

/* 저장: 고칠 때마다 조금 뒤에, 화면을 떠날 때는 바로 */
let saveT = 0;
function saveNow() {
  clearTimeout(saveT); saveT = 0;
  if (!app.song) return;
  app.song.updated = Date.now(); app.song.length = songEnd(app.song);
  const e = Nat.save(app.id, JSON.stringify(app.song));
  if (e) toast('저장하지 못했습니다. 폰에 남은 공간을 확인해 주세요.', { err: 1, ms: 6000 });
}
function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveNow, 500); }
function saveSet() { prefSet('set', app.set); }

/* 한 가지를 고칠 때마다 부른다: 되돌리기 기록, 저장, 소리와 화면 반영 */
function commit(quiet) {
  const j = snapText();
  if (j === app.hist[app.hi]) return;
  app.hist = app.hist.slice(0, app.hi + 1); app.hist.push(j);
  if (app.hist.length > 80) app.hist.shift();
  app.hi = app.hist.length - 1;
  saveSoon(); pushState(); showButtons();
  if (!quiet) { renderHeads(); showClipbar(); renderHint(); if (!$('mixer').hidden) renderMixer(); } redraw();
}
function snapText() { const p = app.song.pending, r = app.song.proc; app.song.pending = null; app.song.proc = {}; const j = JSON.stringify(app.song); app.song.pending = p; app.song.proc = r; return j; }
function travel(d) {
  if (app.rec || app.busy || !app.hist[app.hi + d]) return;
  app.hi += d;
  const proc = app.song.proc, srcs = app.song.srcs;
  app.song = JSON.parse(app.hist[app.hi]); app.song.proc = proc; app.song.srcs = Object.assign({}, srcs, app.song.srcs);
  if (!findClip(app.song, app.clip)[1]) app.clip = 0;
  if (!track(app.song, app.sel)) app.sel = app.song.tracks[0].id;
  if (app.mode === 'auto') setMode('');
  saveSoon(); pushState(); renderHeads(); showClipbar(); showButtons(); renderHint(); if (!$('mixer').hidden) renderMixer(); renderSetup(); $('lyrics').value = app.song.lyrics; refreshPanel(); tlMove(0, 0); showTime(); runNeeds();
}

async function openSong(id) {
  const j = Nat.load(id);
  if (!j) { toast('이 곡을 열지 못했습니다.', { err: 1 }); return; }
  const s = upgrade(JSON.parse(j));
  app.id = id; app.song = s; dir = Nat.audioPath(id); irDir = Nat.irPath();
  app.sel = s.tracks[0].id; app.clip = 0; app.pos = 0; app.range = null; app.mode = ''; app.hist = []; app.hi = -1; app.playing = false; app.rec = null; app.hide = null; app.told = false; app.listen = false;
  TL.peaks = {}; TL.sy = 0;
  route = JSON.parse(Nat.route());
  if (s.pending) {
    // 녹음하던 중에 앱이 꺼졌던 곡
    const p = s.pending; s.pending = null;
    const r = Nat.repair(id, p.file), i = r ? JSON.parse(r) : null, c = i && i.frames ? placeRecording(s, p, i.frames, p.lat) : null;
    if (c) toast('지난번에 끊긴 녹음을 살렸습니다.', { ms: 5000 });
  }
  $('home').hidden = true; $('edit').hidden = false; document.body.classList.add('editing');
  $('lyrics').value = s.lyrics; closePanel(); toggleMixer(false); setTab('track');
  tlResize(); fitView(); renderHeads(); setMode(''); commit();
  showTime(); showButtons(); renderHint(); showClipbar(); redraw();
}
/* 열 때는 마디 안의 눈금이 보일 만큼만 넓게 본다 */
function fitView() { const e = songEnd(app.song); const bar = beatF() * app.song.beats; TL.fpp = e ? clamp(e / Math.max(100, TL.w - TL.px - 16), 300, bar / 56) : bar / 76; }
function closeSong(quiet) {
  if (app.rec) return;
  if (app.playing) { Nat.stop(); app.playing = false; }
  app.listen = false; closeSheet(); closePanel(); clearTimeout(DR.t); prune(app.song); saveNow(); clearTimeout(idleT); Nat.closeSong(); Nat.awake(false);
  app.song = null; if (!quiet) showHome();
}

/* 작업 화면 */
/* 위쪽 탭: 트랙, 가사, 설정 */
function setTab(t) {
  if (t !== 'track') { closePanel(); toggleMixer(false); if (app.mode) setMode(''); }
  app.tab = t; $('words').hidden = t !== 'words'; $('setup').hidden = t !== 'setup';
  for (const b of $('tabs').children) { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-pressed', b.dataset.tab === t); }
  if (t === 'setup') renderSetup();
  if (app.song) showClipbar();
}
function renderHeads() {
  const s = app.song;
  $('heads').replaceChildren(...s.tracks.map((t, i) => {
    const el = h('button.head' + (t.id === app.sel ? '.on' : '') + (t.mute ? '.off' : ''), { style: 'top:' + i * ROW + 'px;--tc:' + TRACK_COLORS[t.color], ariaLabel: t.name, onclick: () => { if (app.rec) return; if (app.sel === t.id) trackSheet(); else selectTrack(t.id); } },
      h('i', { html: ic(kindIcon(t)) }), h('div.mt', { 'data-id': t.id }, h('i')));
    return el;
  }), h('button.addt', { style: 'top:' + (s.tracks.length * ROW + 12) + 'px', html: ic('plus'), ariaLabel: '트랙 추가', onclick: () => { if (!app.rec) addSheet(); } }));
}
function selectTrack(id) { if (app.sel === id) return; app.sel = id; if (app.mode === 'auto') setMode(''); renderHeads(); pushOptions(); if (app.listen) pushState(); redraw(); }
function selectClip(id) { app.clip = id; showClipbar(); redraw(); }
function renderHint() {
  const e = $('hint'), show = !songEnd(app.song) && !app.rec;
  e.hidden = !show; if (show) { e.textContent = '빨간 버튼을 누르면 트랙 1에 녹음합니다.'; e.style.top = RULER + app.song.tracks.length * ROW + 24 + 'px'; }
}
function showTime() {
  $('time').textContent = mmss(app.pos, true);
}
function showButtons() {
  const on = app.playing || app.rec;
  $('play').innerHTML = ic(on ? 'pause' : 'play'); $('play').ariaLabel = on ? '멈춤' : '재생';
  $('undo').disabled = app.hi <= 0; $('redo').disabled = app.hi >= app.hist.length - 1;
  $('metro').classList.toggle('on', !!app.set.metro); $('range').classList.toggle('on', !!app.range);
  $('listen').classList.toggle('on', !!app.set.monitor); $('snap').classList.toggle('on', !!app.set.snap); $('autoBtn').classList.toggle('on', app.mode === 'auto');
}
function showClipbar() {
  const [t, c] = findClip(app.song, app.clip), bar = $('clipbar');
  bar.hidden = !c || !!app.rec || app.mode === 'auto' || !!app.panel || app.tab !== 'track';
  $('pills').hidden = !bar.hidden || app.mode === 'auto';
  if (bar.hidden) return;
  const b = (icon, label, run, cls) => h('button' + (cls ? '.' + cls : ''), { html: ic(icon) + '<span>' + label + '</span>', onclick: run });
  bar.replaceChildren(
    b('scissors', '나누기', () => { const n = splitClip(app.song, t, c, app.pos); if (n) { app.clip = n.id; commit(); } else toast('나눌 곳을 흰 선에 맞춘 뒤 눌러 주세요.'); }),
    b('arrow-left-to-line', '앞 자르기', () => cutTo(t, c, true)),
    b('arrow-right-to-line', '뒤 자르기', () => cutTo(t, c, false)),
    b('sliders-horizontal', '음량', () => clipSheet(t, c)),
    b('copy', '복사', () => { const n = Object.assign({}, c, { id: app.song.nextId++, start: clipEnd(c) }); t.clips.push(n); settle(app.song, t, n); app.clip = n.id; app.pos = n.start; commit(); showTime(); }),
    b('gauge', '속도·키', () => speedSheet(t, c)),
    b('trash-2', '지우기', () => { t.clips.splice(t.clips.indexOf(c), 1); app.clip = 0; commit(); toast('조각을 지웠습니다.', { act: '되돌리기', run: () => travel(-1) }); }, 'danger'));
}
function cutTo(t, c, front) {
  if (app.pos <= c.start + 480 || app.pos >= clipEnd(c) - 480) { toast('자를 곳을 흰 선에 맞춘 뒤 눌러 주세요.'); return; }
  if (front) trimStart(app.song, c, app.pos); else trimEnd(app.song, c, app.pos);
  commit();
}
function setMode(m) {
  app.mode = m;
  const bar = $('modebar'); bar.hidden = !m;
  if (m === 'auto') {
    app.clip = 0; const t = cur();
    bar.replaceChildren(h('p', null, '트랙을 눌러 점을 찍고, 점을 끌어 음량을 바꿉니다.'), h('button.btn.sm', { onclick: () => { t.autos = []; commit(); } }, '모두 지우기'), h('button.btn.sm.pri', { onclick: () => setMode('') }, '끝내기'));
  }
  if (app.song) { showClipbar(); showButtons(); } redraw();
}
function toggleRange() {
  if (app.range) app.range = null;
  else {
    const c = findClip(app.song, app.clip)[1], bar = beatF() * app.song.beats;
    app.range = c ? { a: c.start, b: clipEnd(c) } : { a: Math.floor(app.pos / bar + 0.001) * bar, b: (Math.floor(app.pos / bar + 0.001) + 2) * bar };
    toast('위쪽 노란 손잡이로 구간을 정합니다. 되풀이해 듣거나, 이 구간만 다시 녹음합니다.', { ms: 5000 });
  }
  if (app.playing) startPlay(app.pos);
  showButtons(); redraw();
}

async function importFiles() {
  let r; const d = h('p.dim', null, '');
  window.onImport = (i, n, name) => { d.textContent = n > 1 ? i + ' / ' + n + ' ' + name : name; };
  const box = h('div.dlg', { hidden: true }, h('div', null, h('h2', null, '음악 파일을 불러오는 중'), h('div.prog', null, h('i')), d));
  document.body.append(box);
  const t = setInterval(() => { if (d.textContent) { box.hidden = false; box.querySelector('i').style.width = Math.round(Nat.jobProgress() * 100) + '%'; } }, 150);
  try { r = await call('pickAudio', app.id); } catch (e) { toast(e.message, { err: 1, ms: 5000 }); return 0; } finally { clearInterval(t); box.remove(); }
  if (!r || !r.length || !app.song) return 0;
  const s = app.song, bad = r.filter((x) => x.error), good = r.filter((x) => x.file);
  for (const f of good) {
    s.srcs[f.file] = { frames: f.frames, ch: f.ch, name: f.name, kind: 'file' };
    // 비어 있는 트랙이 하나뿐인 새 곡이면 녹음용으로 남겨 두고 새 트랙에 넣는다
    const tr = newTrack(s.nextId++, f.name.slice(0, 40), s.tracks.length); s.tracks.push(tr);
    const c = clipFor(s, f.file, good.length > 1 ? 0 : app.pos, 0, f.frames); tr.clips.push(c); app.sel = tr.id;
  }
  if (good.length) { fitView(); commit(); showTime(); toast(good.length > 1 ? good.length + '개를 처음 위치에 나란히 넣었습니다.' : '불러왔습니다.'); }
  if (bad.length) toast(bad[0].name + ': 이 파일은 읽지 못했습니다.', { err: 1, ms: 5000 });
  return good.length;
}

/* 안드로이드가 부르는 것들 */
window.onRoute = () => { const o = route.type; route = JSON.parse(Nat.route()); if (!app.song) return; if (o !== route.type) { if (app.listen && route.type === 'speaker') { app.listen = app.set.monitor = false; saveSet(); toast('이어폰이 빠져 듣기를 껐습니다.'); showButtons(); } pushOptions(); pushState(); } renderSetup(); };
window.onFocusLost = () => { if (app.rec) finishRec('전화나 다른 앱의 소리 때문에 녹음을 멈췄습니다.'); else if (app.playing) stopped(); };
window.onHide = () => { if (app.song) saveNow(); if (app.listen) { app.listen = app.set.monitor = false; saveSet(); showButtons(); pushOptions(); if (!app.playing && !app.rec) goIdle(); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && (app.playing || app.rec)) poll(); });
// 화면이 꺼져 있을 때는 그리기가 멈추므로 따로 지켜본다
setInterval(() => { if (document.hidden && app.song && (app.playing || app.rec)) poll(); }, 500);
function goBack() {
  if (dlgOff) { dlgOff(); return true; }
  if (app.busy) return true;
  if (sheetOff) { closeSheet(); return true; }
  if (!app.song) { if (!homeAll) return false; homeAll = false; showHome(); return true; }
  if (app.rec) { toast('녹음하는 중입니다. 먼저 녹음을 멈춰 주세요.'); return true; }
  if (app.panel === 'edit') { openFx(); return true; }
  if (app.panel) { closePanel(); return true; }
  if (!$('mixer').hidden) { toggleMixer(false); return true; }
  if (app.tab !== 'track') { setTab('track'); return true; }
  if (app.mode) { setMode(''); return true; }
  if (app.clip) { selectClip(0); return true; }
  closeSong(); return true;
}

(function start() {
  app.set = Object.assign({}, SET0, prefGet('set', {})); app.set.cal = app.set.cal || {};
  const put = (id, html, run) => { $(id).innerHTML = html; $(id).onclick = run; }, lab = (i, t) => ic(i) + '<span>' + t + '</span>';
  put('homeSet', ic('settings'), settingsSheet); put('homeBack', ic('arrow-left'), () => { homeAll = false; showHome(); }); put('newSong', ic('plus') + '새 곡', () => createSong());
  put('back', ic('arrow-left'), () => { if (app.panel || !$('mixer').hidden || app.tab !== 'track') goBack(); else closeSong(); }); put('export', ic('share'), exportSheet);
  [['audio-waveform', '트랙'], ['notebook-pen', '가사'], ['settings', '설정']].forEach(([i, t], k) => { const b = $('tabs').children[k]; b.innerHTML = lab(i, t); b.onclick = () => { if (b.dataset.tab === 'track') { closePanel(); toggleMixer(false); } setTab(b.dataset.tab); showClipbar(); }; });
  put('undo', ic('undo-2'), () => travel(-1)); put('redo', ic('redo-2'), () => travel(1));
  put('autoBtn', ic('spline'), () => setMode(app.mode === 'auto' ? '' : 'auto')); put('range', ic('repeat'), toggleRange);
  put('snap', ic('magnet'), () => { app.set.snap = !app.set.snap; saveSet(); showButtons(); toast(app.set.snap ? '눈금에 붙입니다.' : '눈금에 붙이지 않고 자유롭게 옮깁니다.'); });
  put('recSet', ic('mic'), recSheet); $('trackFx').onclick = () => { if (app.panel === 'fx') closePanel(); else openFx(); }; $('tuneBtn').onclick = tuneSheet;
  put('tunerBtn', lab('guitar', '조율기'), openTuner); put('listen', lab('headphones', '듣기'), toggleListen);
  put('mixBtn', lab('sliders-horizontal', '믹서'), () => toggleMixer()); put('metro', lab('metronome', '박자'), () => { app.set.metro = !app.set.metro; saveSet(); pushOptions(); showButtons(); });
  put('toStart', ic('skip-back'), () => setPos(app.range && app.pos > app.range.a ? app.range.a : 0));
  $('play').onclick = togglePlay; $('rec').onclick = startRec;
  const L = $('lyrics'); L.oninput = () => { app.song.lyrics = L.value; saveSoon(); };
  L.onfocus = () => document.body.classList.add('typing'); L.onblur = () => { document.body.classList.remove('typing'); if (app.song) commit(1); };
  tlInit(); showHome();
})();
