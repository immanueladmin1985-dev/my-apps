'use strict';
/* 아래에서 올라오는 창들 */
function addSheet() {
  const add = () => { const s = app.song, t = newTrack(s.nextId++, '트랙 ' + (s.tracks.length + 1), s.tracks.length); s.tracks.push(t); app.sel = t.id; closeSheet(); toggleMixer(false); commit(); tlMove(0, 1e5); };
  sheet('트랙 추가', h('div.quad', null,
    picBtn('k-empty', '빈 트랙', add),
    picBtn('k-mic', '새 트랙에 녹음', () => { add(); startRec(); }),
    picBtn('k-file', '음악 파일', () => { closeSheet(); toggleMixer(false); importFiles(); }),
    picBtn('k-drum', '드럼 머신', async () => { closeSheet(); toggleMixer(false); const t = await drumTrack(); if (t) { tlMove(0, 1e5); openDrum(); } })));
}

function removeTrack(t) {
  const s = app.song, i = s.tracks.indexOf(t);
  s.tracks.splice(i, 1);
  // 마지막 트랙을 지우면 빈 트랙 하나를 남긴다
  if (!s.tracks.length) s.tracks.push(newTrack(s.nextId++, '트랙 1', 0));
  app.sel = s.tracks[Math.max(0, i - 1)].id; app.clip = 0; closeSheet(); closePanel(); commit(); tlMove(0, 0);
  toast('트랙을 지웠습니다.', { act: '되돌리기', run: () => travel(-1) });
}
function trackSheet() {
  const s = app.song, t = cur(), i = s.tracks.indexOf(t);
  const move = (d) => { s.tracks.splice(i, 1); s.tracks.splice(i + d, 0, t); commit(); trackSheet(); };
  const flip = (k, icon, label) => h('button.btn' + (t[k] ? '.pri' : ''), { html: ic(icon) + label, ariaPressed: t[k], onclick: () => { t[k] = !t[k]; commit(); trackSheet(); } });
  sheet(t.name, [h('div.two.flip', null, flip('mute', 'mute', '소리 끄기'), flip('solo', 'solo', '혼자 듣기')), h('div.list', null,
    drumSrc(t) ? rowBtn('drum', '드럼 고치기', '', () => { closeSheet(); openDrum(); }) : null,
    rowBtn('wand-sparkles', '이펙트', t.preset, () => { closeSheet(); openFx(); }),
    app.copy ? rowBtn('clipboard-paste', '흰 선에 붙여넣기', '', () => { closeSheet(); toggleMixer(false); pasteHere(); }) : null,
    rowBtn('folder-open', '이 트랙에 파일 넣기', '흰 선부터', () => { closeSheet(); toggleMixer(false); importFiles(t); }),
    rowBtn('denoise', '잡음 줄이기', t.clean && t.clean.on ? '켜짐' : '', () => { closeSheet(); FXP.cur = 'clean'; openEditor(); }),
    t.clips.length ? rowBtn('eraser', '연주 없는 곳 비우기', '', () => { toggleMixer(false); hushSheet(t, t.clips.slice()); }) : null,
    rowBtn('spline', '구간별 음량', t.autos.length ? '점 ' + t.autos.length + '개' : '', () => { closeSheet(); toggleMixer(false); setMode('auto'); }),
    rowBtn('pencil', '이름 바꾸기', '', async () => { const n = await ask('트랙 이름', t.name); if (n) { t.name = n; commit(); trackSheet(); } }),
    rowBtn('circle', '색 바꾸기', '', () => sheet('트랙 색', h('div.colors', null, TRACK_COLORS.map((c, k) => h('button' + (t.color === k ? '.on' : ''), { style: 'background:' + c, ariaLabel: (k + 1) + '번 색', onclick: () => { t.color = k; closeSheet(); commit(); } }))))),
    rowBtn('copy', '트랙 복사', '', () => { const n = JSON.parse(JSON.stringify(t)); n.id = s.nextId++; n.name = t.name + ' 복사'; n.color = s.tracks.length % TRACK_COLORS.length; n.clips.forEach((c) => { c.id = s.nextId++; }); n.chain.forEach((x) => { x.u = s.nextId++; }); s.tracks.splice(i + 1, 0, n); app.sel = n.id; closeSheet(); commit(); }),
    i > 0 ? rowBtn('arrow-up', '위로 옮기기', '', () => move(-1)) : null,
    i < s.tracks.length - 1 ? rowBtn('arrow-down', '아래로 옮기기', '', () => move(1)) : null,
    rowBtn('trash-2', '트랙 삭제', '', () => removeTrack(t), 'danger'))]);
}

/* what: 'key' 키만, 'speed' 속도만, 없으면 둘 다 */
function speedSheet(t, c, whole, what) {
  let sp = 1, key = 0, all = !!whole, voice = trackKind(app.song, t) === 'rec';
  if (!c) return;
  const kb = h('b', null, '0'), kset = (d) => { key = clamp(key + d, -12, 12); kb.textContent = (key > 0 ? '+' : '') + key; };
  sheet(what === 'key' ? '키 바꾸기' : what === 'speed' ? '속도 바꾸기' : '속도와 키', [
    what !== 'key' ? numSlider('속도', { min: 50, max: 150, step: 1, value: 100, typed: [25, 400], unit: '%', input: (v) => { sp = clamp(v, 25, 400) / 100; } }) : null,
    what !== 'speed' ? h('div.field', null, h('span', null, '키 (반음)'), h('div.step', null, h('button.btn', { html: ic('minus'), ariaLabel: '키 내리기', onclick: () => kset(-1) }), kb, h('button.btn', { html: ic('plus'), ariaLabel: '키 올리기', onclick: () => kset(1) }))) : null,
    h('div.field', null, h('span', null, '바꿀 곳'), seg([[false, '이 조각만'], [true, '곡 전체']], all, (v) => { all = v; })),
    what !== 'speed' ? rowSet('원래 음색 지키기', '키를 바꿔도 소리가 가늘어지지 않습니다', toggle(voice, (v) => { voice = v; })) : null,
    h('button.btn.pri.lg.wide', { onclick: () => { if (sp === 1 && !key) { toast(what === 'key' ? '키를 먼저 바꿔 주세요.' : '속도나 키를 먼저 바꿔 주세요.'); return; } closeSheet(); applySpeed(all, t, c, sp, key, voice); } }, '적용')]);
}
async function applySpeed(all, t0, c0, speed, semis, voice) {
  const s = app.song, jobs = [];
  // 드럼 머신으로 만든 소리는 새 빠르기로 다시 만들면 되므로 늘이지 않는다
  for (const t of all ? s.tracks : [t0]) for (const c of all ? t.clips : [c0]) if (!all || !s.srcs[c.src].drum) jobs.push(c);
  // 고르지 않은 녹음도 같은 빠르기로 바꿔 두어야 나중에 골라도 맞는다
  if (all) for (const t of s.tracks) for (const g of t.takes) for (const k of g.list) for (const c of k.clips || []) jobs.push(c);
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
    delete c.lo; delete c.hi; c.src = o.file; c.off = 0; c.len = o.frames; c.fi = Math.round(c.fi / speed); c.fo = Math.round(c.fo / speed);
    if (old && old.kind) s.srcs[o.file].kind = old.kind; if (all) c.start = Math.round(c.start / speed);
  });
  if (all) { s.bpm = Math.round(s.bpm * speed * 100) / 100; s.tracks.forEach((t) => t.autos.forEach((a) => { a.t = Math.round(a.t / speed); })); s.marks.forEach((m) => { m.t = Math.round(m.t / speed); }); app.pos = Math.round(app.pos / speed); app.range = null; }
  else settle(s, t0, c0);
  await redrum(); commit(); showTime(); await runNeeds();
}

/* 녹음 버튼을 꾹 누르면 녹음 직전에 자주 바꾸는 것만 모아 보여 준다 */
function recQuick() {
  const a = app.set, put = (k) => (v) => { a[k] = v; saveSet(); renderSetup(); };
  sheet('녹음 설정', [
    h('div.field', null, h('span', null, '예비 박'), seg(COUNTS, a.count, put('count'))),
    h('div.field', null, h('span', null, '앞부분 듣기'), seg(COUNTS, a.lead, put('lead'))),
    slider('마이크 크기', { min: -12, max: 24, step: 1, value: a.gain, fmt: db, input: (v) => { a.gain = v; pushOptions(); }, change: saveSet }),
    h('div.list', null, rowBtn('mic', '마이크 시험하기', '', recSheet))]);
}
function recSheet() {
  const s = app.set, ab = JSON.parse(Nat.about()), lvl = h('i'), box = h('div.level.fat', null, lvl);
  let timer = 0;
  const stopTest = () => { clearInterval(timer); timer = 0; if (app.ready) { app.ready = false; pushOptions(); goIdle(); } lvl.style.transform = 'scaleX(0)'; };
  const start = async () => {
    if (!(await call('askMic')) || app.rec || !box.isConnected) return;
    if (app.playing) { Nat.stop(); stopped(); }
    clearTimeout(idleT); const er = openAudio(true); if (er) { toast(audioErr(er), { err: 1 }); return; }
    app.ready = true; pushOptions(); let now = 0;
    timer = setInterval(() => { const v = +Nat.status().split(',')[3]; now = Math.max(v, now * 0.85); lvl.style.transform = 'scaleX(' + Math.min(1, Math.sqrt(now)) + ')'; box.classList.toggle('hot', now > 0.97); }, 50);
  };
  sheet('마이크', [
    h('p.note', null, '소리를 내 보고, 막대가 빨개지면 크기를 줄여 주세요.'), box,
    slider('마이크 크기', { min: -12, max: 24, step: 1, value: s.gain, fmt: db, input: (v) => { s.gain = v; pushOptions(); }, change: saveSet }),
    h('div.field', null, h('span', null, '마이크 방식'), seg([['normal', '기본'], ['live', '공연용']].concat(ab.raw ? [['raw', '원음']] : []), s.mic, (v) => { s.mic = v; saveSet(); if (app.ready) openAudio(true); })),
    h('p.note', null, ab.raw ? '악기는 원음이 가장 자연스럽습니다. 폰이 소리를 다듬지 않고 그대로 담습니다.' : '두 가지로 짧게 녹음해 보고 더 나은 쪽을 고르세요.'),
  ], stopTest);
  start();
}

function calSheet() {
  route = JSON.parse(Nat.route());
  const r = ROUTE[route.type], sp = route.type === 'speaker', k = calKey(), n = h('b.num'), show = () => { n.textContent = Math.round(latencyNow() / 48) + 'ms'; };
  const nudge = (ms) => { app.set.cal[k] = clamp(Math.round(latencyNow() + ms * 48), 0, 48000); saveSet(); show(); renderSetup(); };
  show();
  sheet('녹음 밀림 맞추기', [
    h('p.note', null, '반주를 들으며 녹음하면 폰마다 조금씩 늦게 담깁니다. 한 번 재어 두면 앱이 알아서 당겨 놓습니다.'),
    h('p', null, sp ? '지금 연결: ' + r[1] + '. 음량을 절반보다 크게 하고 조용한 곳에서 눌러 주세요.' : '지금 연결: ' + r[1] + '. 이어폰 한쪽을 폰 아래쪽 마이크에 바짝 댄 뒤 눌러 주세요.'),
    h('button.btn.pri.lg.wide', { onclick: async (e) => {
      const b = e.currentTarget; if (b.disabled || app.rec) return;
      if (!(await call('askMic'))) { toast('마이크 권한을 허용해 주세요.'); return; }
      if (app.playing) { Nat.stop(); stopped(); }
      clearTimeout(idleT); b.disabled = true; b.textContent = '재는 중입니다';
      app.ready = true;
      const er = openAudio(true);
      if (er) { app.ready = false; toast(audioErr(er), { err: 1 }); calSheet(); return; }
      await new Promise((z) => setTimeout(z, 700));
      let v = -1; try { v = await call('calibrate'); } catch (x) { v = -1; }
      app.ready = false; goIdle();
      if (v > 0) { app.set.cal[k] = v; saveSet(); toast(Math.round(v / 48) + 'ms만큼 당겨서 녹음을 맞춥니다.', { ms: 4000 }); }
      else toast('소리를 듣지 못했습니다. 음량을 키우고 다시 해 주세요.', { err: 1, ms: 5000 });
      renderSetup(); calSheet();
    } }, '재기 시작'),
    h('div.field', null, h('span', null, '귀로 들어 보고 조금씩 옮기기'), h('div.step', null, h('button.btn', { html: ic('minus'), ariaLabel: '1ms 덜 당기기', onclick: () => nudge(-1) }), n, h('button.btn', { html: ic('plus'), ariaLabel: '1ms 더 당기기', onclick: () => nudge(1) }))),
    app.set.cal[k] != null ? h('button.btn.quiet.wide', { onclick: () => { delete app.set.cal[k]; saveSet(); renderSetup(); calSheet(); } }, '맞춘 값 지우기') : null]);
}

/* 유튜브는 큰 소리를 -14 로 줄여서 튼다. 처음부터 맞춰 두면 다른 영상과 크기가 비슷하다 */
const loudField = (o) => h('div.field', null, h('span', null, '소리 크기'), seg([[0, '만든 그대로'], [-14, '유튜브에 맞춤']], o.lufs || 0, (v) => { o.lufs = v; }));
/* 저장할 이름을 적는 칸. take 는 적은 이름을 곡에 남긴다 */
function nameField(ext, after) {
  const s = app.song, tail = h('b', null, ext);
  const i = h('input.input', { value: fileName(s), placeholder: fileName(s), maxLength: 60, enterKeyHint: 'done', ariaLabel: '파일 이름', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') i.blur(); }, onfocus: () => { if (autoName(s.name)) setTimeout(() => i.select(), 60); }, onchange: () => take() });
  const take = () => {
    if (app.song !== s) return;
    // 이름은 되돌리기에 걸리지 않게 지난 기록에도 함께 바꿔 둔다
    if (setFileName(s, i.value)) { app.hist = app.hist.map((j) => JSON.stringify(Object.assign(JSON.parse(j), { name: s.name }))); renderSetup(); }
    i.value = fileName(s); saveSoon(); if (after) after();
  };
  return { box: h('div.field', null, h('span', null, '파일 이름'), h('div.fname', null, i, tail)), take, ext: (t) => { tail.textContent = t; } };
}
function exportSheet() {
  const s = app.song, o = prefGet('export', { format: 'mp3', kbps: 256, lufs: 0 });
  if (!songEnd(s)) { toast('아직 저장할 소리가 없습니다.'); return; }
  const nm = nameField('.' + o.format.slice(0, 3)), go = async (stems, share) => {
    closeSheet(); prefSet('export', o);
    if (app.playing) { Nat.stop(); stopped(); }
    if (!(await runNeeds())) return;
    const r = await withProgress(stems ? '트랙을 저장하는 중' : '완성곡을 만드는 중', async (say) => {
      window.onImport = (i, n) => say(i + ' / ' + n);
      const job = { format: o.format, kbps: o.kbps, name: fileName(s), lufs: stems ? 0 : o.lufs || 0, state: stateText(s, dir, null, irDir) };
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
    nm.box,
    h('div.field', null, h('span', null, '형식'), seg([['mp3', 'MP3'], ['m4a', 'M4A'], ['wav', 'WAV']], o.format.slice(0, 3), (v) => { o.format = v === 'wav' ? 'wav24' : v; nm.ext('.' + v); quality(); })),
    q,
    loudField(o),
    app.range ? h('div.field', null, h('span', null, '저장할 곳'), seg([[false, '곡 전체'], [true, '고른 구간만']], !!o.part, (v) => { o.part = v; })) : null,
    h('div.two', null, h('button.btn.lg', { html: ic('share') + '공유', onclick: () => go(false, true) }), h('button.btn.pri.lg', { html: ic('download') + '저장', onclick: () => go(false, false) })),
    h('div.list', null, rowBtn('film', '유튜브 영상 만들기', '사진과 제목으로', coverSheet), rowBtn('layers', '트랙마다 따로 저장', '', () => go(true, false)), rowBtn('save', '작업 전체 백업', '', () => { closeSheet(); saveNow(); backup(app.id, fileName(s)); })),
  ], nm.take);
}
async function backup(id, name) {
  const r = await withProgress('백업하는 중', () => call('backup', id, name));
  if (r) toast('다운로드 폴더의 우리 녹음실에 백업했습니다.', { act: '공유', run: () => Nat.share(JSON.stringify(r.uris), r.mime) });
}

function songMenu(s) {
  sheet(s.name, h('div.list', null,
    rowBtn('pencil', '이름 바꾸기', '', async () => { closeSheet(); const n = await ask('곡 이름', s.name); if (!n) return; const j = upgrade(JSON.parse(Nat.load(s.id))); j.name = n; delete j.file; Nat.save(s.id, JSON.stringify(j)); showHome(); }),
    rowBtn('copy', '곡 복사', '', async () => { closeSheet(); try { await call('copy', s.id, s.name + ' 복사'); toast('복사했습니다.'); } catch (e) { toast('복사하지 못했습니다. 남은 공간을 확인해 주세요.', { err: 1 }); } showHome(); }),
    rowBtn('save', '백업 파일 만들기', sizeText(s.size), () => { closeSheet(); backup(s.id, s.name); }),
    rowBtn('trash-2', '곡 지우기', '', () => { closeSheet(); Nat.remove(s.id); showHome(); toast('곡을 지웠습니다.', { act: '되돌리기', run: () => { Nat.restore(s.id); showHome(); } }); }, 'danger')));
}

function settingsSheet() {
  const a = JSON.parse(Nat.about());
  sheet('설정', [h('div.list', null,
    rowBtn('folder-open', '백업 불러오기', '', async () => { closeSheet(); try { const id = await call('pickBackup'); if (typeof id === 'string') { showHome(); toast('백업한 곡을 불러왔습니다.'); } } catch (e) { toast('이 파일은 우리 녹음실 백업이 아닙니다.', { err: 1, ms: 5000 }); } }),
    rowBtn('repeat', UPD.v ? '새 버전 받기' : '새 버전 확인', '버전 ' + (UPD.v ? UPD.v.name : a.version), () => { closeSheet(); if (UPD.v) updateSheet(); else checkUpdate(true); }),
    rowBtn('info', '쓰인 공개 프로그램', '', () => sheet('쓰인 공개 프로그램', h('div.note', { style: 'display:grid;gap:8px' }, ['Oboe (Google, Apache 2.0)', 'Airwindows 이펙트 (Chris Johnson, MIT)', 'LAME (LGPL 2)', 'RNNoise (Xiph.Org, BSD)', 'Signalsmith Stretch, Linear (MIT)', '기본 기호 Lucide (ISC)', 'LINE Seed 글꼴 (LY Corporation, OFL 1.1)'].map((x) => h('div', null, x)), h('b', null, '실제 공간의 울림'), h('div', null, 'OpenAIR (요크 대학교), reverb.js (Andi). 앞뒤를 다듬고 크기를 맞춰 넣었습니다.'), IR_CREDITS.map((x) => h('div', null, x)))))),
    h('p.note', null, '지금 버전 ' + a.version + ' · 남은 공간 ' + sizeText(a.free)),
    h('p.note', null, '앱을 지우면 곡도 함께 지워집니다. 오래 둘 곡은 백업 파일을 만들어 주세요.')]);
}
const IR_CREDITS = ['큰 대성당: York Minster (CC BY-SA)', '돔 건물: Hamilton Mausoleum (CC BY-SA)', '대성당 옆방: Lady Chapel, St Albans Cathedral (CC BY-SA)', '시골 성당: St Patrick’s Church, Patrington (CC BY-SA)', '돌로 지은 성당: St Andrew’s Church (CC BY-SA)', '작은 성당: Saint Lawrence Church, Molenbeek (공개)', '강당: Spokane Woman’s Club (CC BY)', '넓은 사무실: Terry’s Typing Room (CC BY-SA)', '지하 주차장: Underground Car Park (CC BY-SA)', '빈 방: Empty Apartment Bedroom (공개)', '계단: St Mary’s Abbey (CC BY-SA)', '돌방: Maes Howe (CC BY-SA)', '피아노 속: Yamaha 피아노, Andi (CC BY-SA)'];
