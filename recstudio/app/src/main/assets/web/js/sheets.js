'use strict';
/* 아래에서 올라오는 창들 */
const cur = () => track(app.song, app.sel) || app.song.tracks[0];

function addSheet() {
  sheet('트랙 넣기', h('div.list', null,
    rowBtn('mic', '녹음할 트랙', '', () => { const s = app.song, t = newTrack(s.nextId++, '트랙 ' + (s.tracks.length + 1), s.tracks.length); s.tracks.push(t); app.sel = t.id; closeSheet(); commit(); tlScroll(0, 1e5); }),
    rowBtn('file-audio', '음악 파일 불러오기', '여러 개 가능', () => { closeSheet(); importFiles(); })));
}

function trackSheet() {
  const s = app.song, t = cur(), i = s.tracks.indexOf(t);
  const move = (d) => { s.tracks.splice(i, 1); s.tracks.splice(i + d, 0, t); commit(); trackSheet(); };
  sheet(t.name, [
    slider('음량', { min: 0, max: 1.5, step: 0.01, value: t.vol, fmt: pct, input: (v) => { t.vol = v; pushSoon(); }, change: () => commit(1) }),
    slider('좌우 위치', { min: -1, max: 1, step: 0.05, value: t.pan, fmt: (v) => Math.abs(v) < 0.03 ? '가운데' : (v < 0 ? '왼쪽 ' : '오른쪽 ') + Math.round(Math.abs(v) * 100), input: (v) => { t.pan = v; pushSoon(); }, change: () => commit(1) }),
    h('div.list', null,
      rowBtn('wand-sparkles', '이펙트', t.preset, fxSheet),
      rowBtn('spline', '구간별 음량', t.autos.length ? '점 ' + t.autos.length + '개' : '', () => { closeSheet(); setMode('auto'); }),
      t.autos.length ? rowBtn('rotate-ccw', '구간별 음량 지우기', '', () => { t.autos = []; commit(); trackSheet(); }) : null,
      rowBtn('pencil', '이름 바꾸기', '', async () => { const n = await ask('트랙 이름', t.name); if (n) { t.name = n; commit(); trackSheet(); } }),
      i > 0 ? rowBtn('arrow-left-to-line', '위로 옮기기', '', () => move(-1)) : null,
      i < s.tracks.length - 1 ? rowBtn('arrow-right-to-line', '아래로 옮기기', '', () => move(1)) : null,
      rowBtn('copy', '트랙 복사', '', () => { const n = JSON.parse(JSON.stringify(t)); n.id = s.nextId++; n.name = t.name + ' 복사'; n.color = s.tracks.length % TRACK_COLORS.length; n.clips.forEach((c) => { c.id = s.nextId++; }); s.tracks.splice(i + 1, 0, n); app.sel = n.id; closeSheet(); commit(); }),
      s.tracks.length > 1 ? rowBtn('trash-2', '트랙 지우기', '', () => { s.tracks.splice(i, 1); app.sel = s.tracks[Math.max(0, i - 1)].id; app.clip = 0; closeSheet(); commit(); tlScroll(0, 0); toast('트랙을 지웠습니다.', { act: '되돌리기', run: () => travel(-1) }); }, 'danger') : null),
  ]);
}

let fxOpen = '';
function fxSheet() {
  const t = cur(), again = () => { const y = document.querySelector('.sheet').scrollTop; fxSheet(); document.querySelector('.sheet').scrollTop = y; };
  const row = (id, name, hint, on, flip, body) => h('div.fx' + (fxOpen === id ? '.open' : ''), null,
    h('div.fx-h', null, h('button', { onclick: (e) => { const f = e.currentTarget.closest('.fx'), o = f.classList.contains('open'); document.querySelectorAll('.fx.open').forEach((x) => x.classList.remove('open')); fxOpen = o ? '' : id; if (!o) { f.classList.add('open'); f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } }, h('span.one', null, name, h('small', null, hint)), h('i', { html: ic('chevron-down'), style: 'display:contents' })), toggle(on, flip)),
    h('div.fx-b', null, body));
  const live = FX.map((f) => {
    const x = t.fx[f.id] || Object.assign({ on: false }, fxDefaults(f.id));
    const put = () => { t.fx[f.id] = x; };
    return row(f.id, f.name, f.hint, x.on, (v) => { x.on = v; put(); t.preset = '직접 고름'; fxOpen = v ? f.id : fxOpen; commit(1); again(); }, f.sub.map((s) => s.beat
      ? h('div.field', null, h('span', null, s.name + ' (박자에 맞춤)'), seg(BEATS, x[s.k], (v) => { x[s.k] = v; put(); commit(1); }))
      : slider(s.name, { min: s.min, max: s.max, step: s.step, value: x[s.k], fmt: s.fmt, input: (v) => { x[s.k] = v; x.on = true; put(); pushSoon(); }, change: () => { t.preset = '직접 고름'; commit(1); again(); } })));
  });
  // 시간이 걸리는 처리는 값을 다 고른 뒤 한 번에 적용한다
  const c = Object.assign({ on: false, mode: 0, amount: 0.7 }, t.clean), u = Object.assign({ on: false, key: 0, scale: 0, amount: 1, robot: false }, t.tune);
  const apply = async () => { closeSheet(); commit(1); if (!(await runNeeds())) travel(-1); };
  const slow = [
    row('clean', '잡음 줄이기', '배경 소리 지우기', c.on, (v) => { if (v) { fxOpen = 'clean'; t.clean = Object.assign(c, { on: true }); apply(); } else { t.clean = Object.assign(c, { on: false }); commit(1); again(); } }, [
      h('div.field', null, h('span', null, '어떤 소리인가요'), seg([[0, '노래·악기'], [1, '말소리']], c.mode, (v) => { c.mode = v; })),
      slider('세기', { min: 0.2, max: 1, step: 0.1, value: c.amount, fmt: pct, input: (v) => { c.amount = v; } }),
      h('button.btn.wide', { onclick: () => { t.clean = Object.assign(c, { on: true }); apply(); } }, '적용')]),
    row('tune', '음정 보정', '고른 조에 맞추기', u.on, (v) => { if (v) { fxOpen = 'tune'; t.tune = u; again(); toast('노래의 조를 고르고 적용을 눌러 주세요.'); } else { t.tune = Object.assign(u, { on: false }); commit(1); again(); } }, [
      h('div.field', null, h('span', null, '노래의 조'), keyGrid(u)),
      seg(SCALE_NAMES, u.scale, (v) => { u.scale = v; }),
      seg([[false, '자연스럽게'], [true, '로봇처럼']], u.robot, (v) => { u.robot = v; }),
      slider('세기', { min: 0.2, max: 1, step: 0.1, value: u.amount, fmt: pct, input: (v) => { u.amount = v; } }),
      h('p.note', null, '조를 모르면 모든 음을 고르세요. 목소리 하나만 녹음한 트랙에 잘 맞습니다.'),
      h('button.btn.wide', { onclick: () => { t.tune = Object.assign(u, { on: true }); apply(); } }, '적용')]),
  ];
  sheet(t.name + ' 이펙트', [
    h('div.chips', null, PRESETS.map(([n, p]) => h('button.chip' + (t.preset === n ? '.on' : ''), { onclick: () => { t.preset = n; t.fx = presetFx(p); commit(1); again(); if (!app.playing && songEnd(app.song)) startPlay(); } }, n))),
    h('div', null, slow, live)]);
  const on = document.querySelector('.chip.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
}
function keyGrid(u) {
  const g = h('div.keys');
  KEYS_EN.forEach((k, i) => g.append(h('button.chip' + (u.key === i ? '.on' : ''), { onclick: (e) => { u.key = i; for (const b of g.children) b.classList.remove('on'); e.currentTarget.classList.add('on'); } }, k)));
  return g;
}

function clipSheet(t, c) {
  const sec = (v) => (v / SR).toFixed(1) + '초', max = Math.min(10, Math.floor(c.len / SR * 10) / 10);
  const nudge = (ms) => { const o = c.start; c.start = Math.max(0, c.start + ms * 48); app.pos = Math.max(0, app.pos + c.start - o); commit(1); redraw(); info.textContent = '시작 ' + (c.start / SR).toFixed(3) + '초'; };
  const info = h('b', { style: 'font-size:16px' }, '시작 ' + (c.start / SR).toFixed(3) + '초');
  sheet('조각 음량', [
    slider('음량', { min: 0, max: 3, step: 0.05, value: c.gain, fmt: pct, input: (v) => { c.gain = v; pushSoon(); redraw(); }, change: () => commit(1) }),
    slider('서서히 커지기', { min: 0, max, step: 0.1, value: c.fi / SR, fmt: (v) => v.toFixed(1) + '초', input: (v) => { c.fi = Math.min(c.len - c.fo, v * SR); pushSoon(); redraw(); }, change: () => commit(1) }),
    slider('서서히 작아지기', { min: 0, max, step: 0.1, value: c.fo / SR, fmt: (v) => v.toFixed(1) + '초', input: (v) => { c.fo = Math.min(c.len - c.fi, v * SR); pushSoon(); redraw(); }, change: () => commit(1) }),
    h('div.field', null, h('span', null, '박자가 어긋나면 조금씩 옮기기'), h('div.step', null, h('button.btn', { onclick: () => nudge(-10) }, '앞으로'), info, h('button.btn', { onclick: () => nudge(10) }, '뒤로'))),
  ]);
  void sec;
}

function speedSheet(t, c) {
  let sp = 1, key = 0, all = false, voice = true;
  const kb = h('b', null, '0'), kset = (d) => { key = clamp(key + d, -12, 12); kb.textContent = (key > 0 ? '+' : '') + key; };
  sheet('속도와 키', [
    slider('속도', { min: 50, max: 150, step: 1, value: 100, fmt: (v) => v + '%', input: (v) => { sp = v / 100; } }),
    h('div.field', null, h('span', null, '키 (반음)'), h('div.step', null, h('button.btn', { html: ic('minus'), ariaLabel: '키 내리기', onclick: () => kset(-1) }), kb, h('button.btn', { html: ic('plus'), ariaLabel: '키 올리기', onclick: () => kset(1) }))),
    h('div.field', null, h('span', null, '바꿀 곳'), seg([[false, '이 조각만'], [true, '곡 전체']], false, (v) => { all = v; })),
    rowSet('목소리 느낌 지키기', '키를 바꿔도 목소리가 얇아지지 않습니다', toggle(true, (v) => { voice = v; })),
    h('button.btn.pri.lg.wide', { onclick: () => { if (sp === 1 && !key) { toast('속도나 키를 먼저 바꿔 주세요.'); return; } closeSheet(); applySpeed(all, t, c, sp, key, voice); } }, '적용')]);
}
async function applySpeed(all, t0, c0, speed, semis, voice) {
  const s = app.song, jobs = [];
  for (const t of all ? s.tracks : [t0]) for (const c of all ? t.clips : [c0]) jobs.push(c);
  if (app.playing) { Nat.stop(); stopped(); }
  const out = await withProgress('속도와 키를 바꾸는 중', async (say, stop) => {
    const r = [];
    for (let i = 0; i < jobs.length; i++) {
      if (stop()) throw new Error('');
      if (jobs.length > 1) say((i + 1) + ' / ' + jobs.length);
      const c = jobs[i];
      r.push(await call('job', app.id, JSON.stringify({ type: 'stretch', src: c.src, from: c.off, len: c.len, speed, semis, voice })));
    }
    return r;
  });
  if (!out) return;
  out.forEach((o, i) => {
    const c = jobs[i], old = s.srcs[c.src];
    s.srcs[o.file] = { frames: o.frames, ch: o.ch, name: old ? old.name : '' };
    c.src = o.file; c.off = 0; c.len = o.frames; c.fi = Math.round(c.fi / speed); c.fo = Math.round(c.fo / speed);
    if (all) c.start = Math.round(c.start / speed);
  });
  if (all) { s.bpm = Math.round(s.bpm * speed * 100) / 100; s.tracks.forEach((t) => t.autos.forEach((a) => { a.t = Math.round(a.t / speed); })); app.pos = Math.round(app.pos / speed); app.range = null; }
  else settle(s, t0, c0);
  commit(); showTime(); await runNeeds();
}

function beatSheet() {
  const s = app.song; let taps = [];
  const sl = slider('빠르기', { min: 40, max: 220, step: 1, value: Math.round(s.bpm), fmt: (v) => v + 'BPM', input: (v) => { s.bpm = v; pushSoon(); redraw(); showTime(); }, change: () => commit(1) });
  sheet('박자', [
    rowSet('박자 소리', '녹음과 재생에 함께 들리고, 완성곡에는 들어가지 않습니다', toggle(app.set.metro, (v) => { app.set.metro = v; saveSet(); pushOptions(); showButtons(); })),
    sl,
    h('button.btn.wide', { onclick: () => { const n = performance.now(); if (taps.length && n - taps[taps.length - 1] > 2000) taps = []; taps.push(n); if (taps.length > 8) taps.shift(); if (taps.length > 2) { s.bpm = clamp(Math.round(60000 * (taps.length - 1) / (n - taps[0])), 40, 220); sl.set(s.bpm); commit(1); redraw(); showTime(); } } }, '박자에 맞춰 여러 번 누르기'),
    h('div.field', null, h('span', null, '한 마디'), seg([[2, '2박'], [3, '3박'], [4, '4박'], [6, '6박']], s.beats, (v) => { s.beats = v; commit(1); redraw(); showTime(); })),
    slider('박자 소리 크기', { min: 0.1, max: 1, step: 0.05, value: app.set.click, fmt: pct, input: (v) => { app.set.click = v; pushOptions(); }, change: saveSet }),
    rowSet('마디 눈금에 붙이기', '조각을 옮길 때 박자에 맞춥니다', toggle(app.set.snap, (v) => { app.set.snap = v; saveSet(); })),
  ]);
}

function mixSheet() {
  const m = app.song.master;
  sheet('전체 소리', [
    h('div.field', null, h('span', null, '마무리 느낌'), h('div.chips', null, MASTERS.map(([n]) => h('button.chip' + (m.preset === n ? '.on' : ''), { onclick: () => { m.preset = n; commit(1); mixSheet(); } }, n)))),
    m.preset !== '그대로' ? slider('느낌의 세기', { min: 0.2, max: 1.5, step: 0.05, value: m.amount, fmt: pct, input: (v) => { m.amount = v; pushSoon(); }, change: () => commit(1) }) : null,
    slider('전체 음량', { min: 0, max: 1.5, step: 0.01, value: m.vol, fmt: pct, input: (v) => { m.vol = v; pushSoon(); }, change: () => commit(1) }),
    h('div.list', null, app.song.tracks.map((t) => slider(t.name, { min: 0, max: 1.5, step: 0.01, value: t.vol, fmt: pct, input: (v) => { t.vol = v; pushSoon(); }, change: () => commit(1) }))),
  ]);
}

const ROUTE = { speaker: ['speaker', '폰 스피커'], wired: ['cable', '유선 이어폰'], usb: ['cable', 'USB 이어폰'], bt: ['bluetooth', '블루투스'] };
function recSheet() {
  route = JSON.parse(Nat.route());
  const s = app.set, ab = JSON.parse(Nat.about()), r = ROUTE[route.type], cal = s.cal[route.type], lvl = h('i'), box = h('div.level', { style: 'height:8px;margin:0' }, lvl);
  let timer = 0;
  const meter = h('div.field', null, h('span', null, '마이크 확인'), h('button.btn.wide', { onclick: async (e) => {
    const b = e.currentTarget;
    if (app.ready) { stopTest(); b.textContent = '소리 내어 확인하기'; return; }
    if (!(await call('askMic'))) { toast('마이크 권한을 허용해 주세요.'); return; }
    if (app.playing) { Nat.stop(); stopped(); }
    clearTimeout(idleT);
    const er = Nat.open(true, presetNo()); if (er) { toast(audioErr(er), { err: 1 }); return; }
    app.ready = true; pushOptions(); b.textContent = '확인 끝내기'; let now = 0;
    timer = setInterval(() => { const v = +Nat.status().split(',')[3]; now = Math.max(v, now * 0.85); lvl.style.transform = 'scaleX(' + Math.min(1, Math.sqrt(now)) + ')'; box.classList.toggle('hot', now > 0.97); }, 50);
  } }, '소리 내어 확인하기'), box);
  const stopTest = () => { clearInterval(timer); timer = 0; if (app.ready) { app.ready = false; pushOptions(); goIdle(); } lvl.style.transform = 'scaleX(0)'; };
  sheet('녹음 설정', [
    meter,
    slider('마이크 크기', { min: -12, max: 24, step: 1, value: s.gain, fmt: db, input: (v) => { s.gain = v; pushOptions(); }, change: saveSet }),
    h('div.field', null, h('span', null, '시작하기 전 박자'), seg([[0, '없음'], [1, '1마디'], [2, '2마디']], s.count, (v) => { s.count = v; saveSet(); })),
    h('div.field', null, h('span', null, '마이크 방식'), seg([['normal', '기본'], ['live', '노래용']].concat(ab.raw ? [['raw', '원음']] : []), s.mic, (v) => { s.mic = v; saveSet(); if (app.ready) Nat.open(true, presetNo()); })),
    rowSet('내 목소리 들으며 녹음', route.type === 'speaker' ? '유선 이어폰을 꽂으면 켤 수 있습니다' : route.type === 'bt' ? '블루투스는 늦게 들립니다' : '고른 트랙의 이펙트도 함께 들립니다', toggle(s.monitor, (v) => { s.monitor = v; saveSet(); pushOptions(); })),
    h('div.list', null, rowBtn(r[0], '녹음 밀림 맞추기', cal != null ? Math.round(cal / 48) + 'ms' : '아직 안 함', () => { stopTest(); calSheet(); })),
  ], stopTest);
}

function calSheet() {
  const r = ROUTE[route.type], sp = route.type === 'speaker';
  sheet('녹음 밀림 맞추기', [
    h('p.note', null, '반주를 들으며 녹음하면 폰마다 조금씩 늦게 담깁니다. 한 번 재어 두면 앱이 알아서 당겨 놓습니다.'),
    h('p', null, sp ? '지금 연결: ' + r[1] + '. 음량을 절반보다 크게 하고 조용한 곳에서 눌러 주세요.' : '지금 연결: ' + r[1] + '. 이어폰 한쪽을 폰 아래쪽 마이크에 바짝 댄 뒤 눌러 주세요.'),
    h('button.btn.pri.lg.wide', { onclick: async (e) => {
      const b = e.currentTarget; if (b.disabled) return;
      if (!(await call('askMic'))) { toast('마이크 권한을 허용해 주세요.'); return; }
      if (app.playing) { Nat.stop(); stopped(); }
      clearTimeout(idleT); b.disabled = true; b.textContent = '재는 중입니다';
      app.ready = true;
      const er = Nat.open(true, presetNo());
      if (er) { app.ready = false; toast(audioErr(er), { err: 1 }); calSheet(); return; }
      await new Promise((z) => setTimeout(z, 700));
      let v = -1; try { v = await call('calibrate'); } catch (x) { v = -1; }
      app.ready = false; goIdle();
      if (v > 0) { app.set.cal[route.type] = v; saveSet(); closeSheet(); toast(Math.round(v / 48) + 'ms만큼 당겨서 녹음을 맞춥니다.', { ms: 4000 }); }
      else { toast('소리를 듣지 못했습니다. 음량을 키우고 다시 해 주세요.', { err: 1, ms: 5000 }); calSheet(); }
    } }, '재기 시작'),
    app.set.cal[route.type] != null ? h('button.btn.quiet.wide', { onclick: () => { delete app.set.cal[route.type]; saveSet(); toast('잰 값을 지웠습니다.'); recSheet(); } }, '잰 값 지우기') : null]);
}

function exportSheet() {
  const s = app.song, o = prefGet('export', { format: 'mp3', kbps: 256 });
  if (!songEnd(s)) { toast('아직 저장할 소리가 없습니다.'); return; }
  const go = async (stems, share) => {
    closeSheet(); prefSet('export', o);
    if (app.playing) { Nat.stop(); stopped(); }
    if (!(await runNeeds())) return;
    const r = await withProgress(stems ? '트랙을 저장하는 중' : '완성곡을 만드는 중', async (say) => {
      window.onImport = (i, n) => say(i + ' / ' + n);
      const job = { format: o.format, kbps: o.kbps, name: s.name, state: stateText(s, dir) };
      if (o.part && app.range) { job.from = Math.round(app.range.a); job.to = Math.round(app.range.b); }
      if (stems) job.tracks = s.tracks.filter((t) => t.clips.length).map((t, i) => ({ id: t.id, name: String(i + 1).padStart(2, '0') + ' ' + t.name }));
      return call('export', JSON.stringify(job));
    });
    if (!r) return;
    if (share) Nat.share(JSON.stringify(r.uris), r.mime);
    else toast('음악 폴더의 우리 녹음실에 저장했습니다.', { act: '공유', run: () => Nat.share(JSON.stringify(r.uris), r.mime) });
  };
  const q = h('div.field');
  const quality = () => q.replaceChildren(h('span', null, '음질'), o.format.startsWith('wav') ? seg([['wav16', '16비트'], ['wav24', '24비트']], o.format, (v) => { o.format = v; }) : seg([[128, '보통'], [192, '좋음'], [256, '아주 좋음']], o.kbps, (v) => { o.kbps = v; }));
  quality();
  sheet('내보내기', [
    h('div.field', null, h('span', null, '형식'), seg([['mp3', 'MP3'], ['m4a', 'M4A'], ['wav', 'WAV']], o.format.slice(0, 3), (v) => { o.format = v === 'wav' ? 'wav24' : v; quality(); })),
    q,
    app.range ? h('div.field', null, h('span', null, '저장할 곳'), seg([[false, '곡 전체'], [true, '고른 구간만']], !!o.part, (v) => { o.part = v; })) : null,
    h('div.two', null, h('button.btn.lg', { html: ic('share') + '공유', onclick: () => go(false, true) }), h('button.btn.pri.lg', { html: ic('download') + '저장', onclick: () => go(false, false) })),
    h('div.list', null, rowBtn('layers', '트랙마다 따로 저장', '', () => go(true, false)), rowBtn('save', '작업 전체 백업', '', () => { closeSheet(); saveNow(); backup(app.id, s.name); })),
  ]);
}
async function backup(id, name) {
  const r = await withProgress('백업하는 중', () => call('backup', id, name));
  if (r) toast('다운로드 폴더의 우리 녹음실에 백업했습니다.', { act: '공유', run: () => Nat.share(JSON.stringify(r.uris), r.mime) });
}

function songMenu(s) {
  sheet(s.name, h('div.list', null,
    rowBtn('pencil', '이름 바꾸기', '', async () => { closeSheet(); const n = await ask('곡 이름', s.name); if (!n) return; const j = JSON.parse(Nat.load(s.id)); j.name = n; Nat.save(s.id, JSON.stringify(j)); showHome(); }),
    rowBtn('copy', '곡 복사', '', async () => { closeSheet(); try { await call('copy', s.id, s.name + ' 복사'); toast('복사했습니다.'); } catch (e) { toast('복사하지 못했습니다. 남은 공간을 확인해 주세요.', { err: 1 }); } showHome(); }),
    rowBtn('save', '백업 파일 만들기', sizeText(s.size), () => { closeSheet(); backup(s.id, s.name); }),
    rowBtn('trash-2', '곡 지우기', '', () => { closeSheet(); Nat.remove(s.id); showHome(); toast('곡을 지웠습니다.', { act: '되돌리기', run: () => { Nat.restore(s.id); showHome(); } }); }, 'danger')));
}

function settingsSheet() {
  const a = JSON.parse(Nat.about());
  sheet('설정', [h('div.list', null,
    rowBtn('folder-open', '백업 불러오기', '', async () => { closeSheet(); try { const id = await call('pickBackup'); if (typeof id === 'string') { showHome(); toast('백업한 곡을 불러왔습니다.'); } } catch (e) { toast('이 파일은 우리 녹음실 백업이 아닙니다.', { err: 1, ms: 5000 }); } }),
    rowBtn('info', '쓰인 공개 프로그램', '', () => sheet('쓰인 공개 프로그램', h('div.note', { style: 'display:grid;gap:8px' }, ['Oboe (Google, Apache 2.0)', 'LAME (LGPL 2)', 'RNNoise (Xiph.Org, BSD)', 'Signalsmith Stretch, Linear (MIT)', 'Lucide 아이콘 (ISC)', 'Pretendard 글꼴 (OFL 1.1)'].map((x) => h('div', null, x)))))),
    h('p.note', null, '남은 공간 ' + sizeText(a.free) + ' · 버전 ' + a.version),
    h('p.note', null, '앱을 지우면 곡도 함께 지워집니다. 오래 둘 곡은 백업 파일을 만들어 주세요.')]);
}
