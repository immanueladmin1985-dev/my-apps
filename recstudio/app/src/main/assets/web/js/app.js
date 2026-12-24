'use strict';
const app = { id: '', song: null, sel: 1, clip: 0, pos: 0, playing: false, rec: null, range: null, mode: '', follow: true, hist: [], hi: -1, set: null, hide: null };
const SET0 = { gain: 0, click: 0.6, metro: false, monitor: false, mic: 'normal', count: 1, snap: true, cal: {} };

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
  if (!quiet) { renderHeads(); showClipbar(); renderHint(); redraw(); }
}
function snapText() { const p = app.song.pending, r = app.song.proc; app.song.pending = null; app.song.proc = {}; const j = JSON.stringify(app.song); app.song.pending = p; app.song.proc = r; return j; }
function travel(d) {
  if (app.rec || !app.hist[app.hi + d]) return;
  app.hi += d;
  const proc = app.song.proc, srcs = app.song.srcs;
  app.song = JSON.parse(app.hist[app.hi]); app.song.proc = proc; app.song.srcs = Object.assign({}, srcs, app.song.srcs);
  if (!findClip(app.song, app.clip)[1]) app.clip = 0;
  if (!track(app.song, app.sel)) app.sel = app.song.tracks[0].id;
  if (app.mode === 'auto') setMode('');
  saveSoon(); pushState(); renderHeads(); showClipbar(); showButtons(); renderHint(); $('title').textContent = app.song.name; tlScroll(0, 0); runNeeds();
}

/* 곡 목록 */
function showHome() {
  $('edit').hidden = true; $('home').hidden = false; document.body.classList.remove('editing');
  let l = []; try { l = JSON.parse(Nat.list()); } catch (e) { toast('곡 목록을 읽지 못했습니다.', { err: 1 }); }
  $('songs').replaceChildren(...(l.length ? l.map((s) => h('div.song', null,
    h('button', { onclick: () => openSong(s.id) }, h('b.one', null, s.name), h('span.one', null, mmss(s.length) + ' · 트랙 ' + s.tracks + '개 · ' + when(s.updated))),
    h('button.ibtn', { html: ic('ellipsis-vertical'), ariaLabel: s.name + ' 메뉴', onclick: () => songMenu(s) })))
    : [h('div.empty', null, h('h2', null, '아직 만든 곡이 없습니다'), h('p', null, '새 곡을 만들고 바로 녹음하거나, 받아 둔 음악 파일을 불러올 수 있습니다.'))]));
}
function newName() { const d = new Date(); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 녹음'; }
function createSong() { const s = newSong(newName()); openSong(Nat.create(JSON.stringify(s))); }

async function openSong(id) {
  const j = Nat.load(id);
  if (!j) { toast('이 곡을 열지 못했습니다.', { err: 1 }); return; }
  const s = JSON.parse(j);
  app.id = id; app.song = s; dir = Nat.audioPath(id);
  app.sel = s.tracks[0].id; app.clip = 0; app.pos = 0; app.range = null; app.mode = ''; app.hist = []; app.hi = -1; app.playing = false; app.rec = null; app.hide = null; app.told = false;
  TL.peaks = {}; TL.sx = TL.sy = 0;
  route = JSON.parse(Nat.route());
  if (s.pending) {
    // 녹음하던 중에 앱이 꺼졌던 곡
    const p = s.pending; s.pending = null;
    const r = Nat.repair(id, p.file), i = r ? JSON.parse(r) : null, c = i && i.frames ? placeRecording(s, p, i.frames, p.lat) : null;
    if (c) toast('지난번에 끊긴 녹음을 살렸습니다.', { ms: 5000 });
  }
  $('home').hidden = true; $('edit').hidden = false; document.body.classList.add('editing');
  $('title').textContent = s.name;
  tlResize(); fitView(); renderHeads(); setMode(''); commit();
  showTime(); showButtons(); renderHint(); showClipbar(); redraw();
}
function fitView() { const e = songEnd(app.song); TL.fpp = e ? clamp(e / Math.max(100, TL.w - 40), 300, SR / 10) : SR / 40; }
function closeSong() {
  if (app.rec) return;
  if (app.playing) { Nat.stop(); app.playing = false; }
  closeSheet(); prune(app.song); saveNow(); clearTimeout(idleT); Nat.closeSong(); Nat.awake(false);
  app.song = null; showHome();
}

/* 작업 화면 */
function renderHeads() {
  const s = app.song;
  $('heads').replaceChildren(...s.tracks.map((t, i) => {
    const el = h('div.head' + (t.id === app.sel ? '.on' : ''), { style: 'top:' + i * ROW + 'px;--tc:' + TRACK_COLORS[t.color] },
      h('button.nm.one', { onclick: () => { if (app.sel === t.id) trackSheet(); else selectTrack(t.id); } }, t.name),
      h('div.bt', null,
        h('button.m' + (t.mute ? '.on' : ''), { html: ic('volume-x'), ariaLabel: t.name + ' 음소거', onclick: () => { t.mute = !t.mute; commit(); } }),
        h('button.s' + (t.solo ? '.on' : ''), { html: ic('headphones'), ariaLabel: t.name + '만 듣기', onclick: () => { t.solo = !t.solo; commit(); } })),
      h('div.mt', null, h('i')));
    el.dataset.id = t.id;
    return el;
  }));
}
function selectTrack(id) { if (app.sel === id) return; app.sel = id; if (app.mode === 'auto') setMode(''); renderHeads(); pushOptions(); redraw(); }
function selectClip(id) { app.clip = id; showClipbar(); redraw(); }
function renderHint() {
  const e = $('emptyHint'), show = !songEnd(app.song) && !app.rec;
  e.hidden = !show;
  if (show) e.replaceChildren(h('p', null, '아래 빨간 버튼을 누르면 녹음합니다.'), h('button.btn.sm', { html: ic('file-audio') + '음악 파일 불러오기', onclick: importFiles }));
}
function showTime() {
  $('time').textContent = mmss(app.pos, true);
  const b = app.pos / beatF() + 1e-6, n = app.song.beats;
  $('bars').textContent = (Math.floor(b / n) + 1) + '마디 ' + (Math.floor(b % n) + 1) + '박';
}
function showButtons() {
  const on = app.playing || app.rec;
  $('play').innerHTML = ic(on ? 'pause' : 'play') + '<span>' + (on ? '멈춤' : '재생') + '</span>';
  $('undo').disabled = app.hi <= 0; $('redo').disabled = app.hi >= app.hist.length - 1;
  $('metro').classList.toggle('on', !!app.set.metro); $('range').classList.toggle('on', !!app.range);
}
function showClipbar() {
  const [t, c] = findClip(app.song, app.clip), bar = $('clipbar');
  bar.hidden = !c || !!app.rec || app.mode === 'auto';
  if (bar.hidden) return;
  const b = (icon, label, run, cls) => h('button' + (cls ? '.' + cls : ''), { html: ic(icon) + '<span>' + label + '</span>', onclick: run });
  bar.replaceChildren(
    b('scissors', '나누기', () => { const n = splitClip(app.song, t, c, app.pos); if (n) { app.clip = n.id; commit(); } else toast('흰 선을 조각 가운데로 옮긴 뒤 눌러 주세요.'); }),
    b('arrow-left-to-line', '앞 자르기', () => cutTo(t, c, true)),
    b('arrow-right-to-line', '뒤 자르기', () => cutTo(t, c, false)),
    b('sliders-horizontal', '음량', () => clipSheet(t, c)),
    b('copy', '복사', () => { const n = Object.assign({}, c, { id: app.song.nextId++, start: clipEnd(c) }); t.clips.push(n); settle(app.song, t, n); app.clip = n.id; app.pos = n.start; commit(); tlFollow(); }),
    b('gauge', '속도·키', () => speedSheet(t, c)),
    b('trash-2', '지우기', () => { t.clips.splice(t.clips.indexOf(c), 1); app.clip = 0; commit(); toast('조각을 지웠습니다.', { act: '되돌리기', run: () => travel(-1) }); }, 'danger'));
}
function cutTo(t, c, front) {
  if (app.pos <= c.start + 480 || app.pos >= clipEnd(c) - 480) { toast('흰 선을 자를 곳에 둔 뒤 눌러 주세요.'); return; }
  if (front) trimStart(app.song, c, app.pos); else trimEnd(app.song, c, app.pos);
  commit();
}
function setMode(m) {
  app.mode = m;
  const bar = $('modebar'); bar.hidden = !m;
  if (m === 'auto') {
    app.clip = 0;
    bar.replaceChildren(h('p', null, '트랙을 눌러 점을 찍고, 끌어서 음량을 바꿉니다. 점을 다시 누르면 지워집니다.'), h('button.btn.sm.pri', { onclick: () => setMode('') }, '끝내기'));
  }
  showClipbar(); redraw();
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
  try { r = await call('pickAudio', app.id); } catch (e) { toast(e.message, { err: 1, ms: 5000 }); return; } finally { clearInterval(t); box.remove(); }
  if (!r || !r.length || !app.song) return;
  const s = app.song, bad = r.filter((x) => x.error), good = r.filter((x) => x.file);
  for (const f of good) {
    s.srcs[f.file] = { frames: f.frames, ch: f.ch, name: f.name };
    // 비어 있는 트랙이 하나뿐인 새 곡이면 녹음용으로 남겨 두고 새 트랙에 넣는다
    const tr = newTrack(s.nextId++, f.name.slice(0, 40), s.tracks.length); s.tracks.push(tr);
    const c = clipFor(s, f.file, good.length > 1 ? 0 : app.pos, 0, f.frames); tr.clips.push(c);
  }
  if (good.length) { if (songEnd(s) / TL.fpp > TL.w) fitView(); commit(); toast(good.length > 1 ? good.length + '개를 처음 위치에 나란히 넣었습니다.' : '불러왔습니다.'); }
  if (bad.length) toast(bad[0].name + ': 이 파일은 읽지 못했습니다.', { err: 1, ms: 5000 });
}

/* 안드로이드가 부르는 것들 */
window.onRoute = () => { const o = route.type; route = JSON.parse(Nat.route()); if (o !== route.type && app.song) pushOptions(); };
window.onFocusLost = () => { if (app.rec) finishRec('전화나 다른 앱의 소리 때문에 녹음을 멈췄습니다.'); else if (app.playing) stopped(); };
window.onHide = () => { if (app.song) saveNow(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && (app.playing || app.rec)) poll(); });
// 화면이 꺼져 있을 때는 그리기가 멈추므로 따로 지켜본다
setInterval(() => { if (document.hidden && app.song && (app.playing || app.rec)) poll(); }, 500);
function goBack() {
  if (dlgOff) { dlgOff(); return true; }
  if (app.busy) return true;
  if (sheetOff) { closeSheet(); return true; }
  if (!app.song) return false;
  if (app.rec) { toast('녹음하는 중입니다. 먼저 녹음을 멈춰 주세요.'); return true; }
  if (app.mode) { setMode(''); return true; }
  if (app.clip) { selectClip(0); return true; }
  closeSong(); return true;
}

(function start() {
  app.set = Object.assign({}, SET0, prefGet('set', {})); app.set.cal = app.set.cal || {};
  const put = (id, html, run) => { $(id).innerHTML = html; $(id).onclick = run; };
  put('homeSet', ic('settings'), settingsSheet); put('newSong', ic('plus') + '새 곡', createSong);
  put('back', ic('arrow-left'), closeSong); put('undo', ic('undo-2'), () => travel(-1)); put('redo', ic('redo-2'), () => travel(1));
  put('addTrack', ic('plus') + '트랙', addSheet); put('export', '내보내기', exportSheet);
  put('metro', ic('metronome') + '박자', beatSheet); put('range', ic('repeat') + '구간', toggleRange); put('mixBtn', ic('audio-lines') + '전체', mixSheet);
  put('toStart', ic('skip-back') + '<span>처음</span>', () => { setPos(app.range && app.pos > app.range.a ? app.range.a : 0); TL.sx = 0; tlFollow(); });
  $('play').onclick = togglePlay; $('rec').onclick = startRec;
  put('trackFx', ic('wand-sparkles') + '<span>이펙트</span>', () => fxSheet()); put('recSet', ic('mic') + '<span>녹음 설정</span>', recSheet);
  $('title').onclick = async () => { const n = await ask('곡 이름', app.song.name); if (n) { app.song.name = n; $('title').textContent = n; commit(); } };
  tlInit(); showHome();
})();
