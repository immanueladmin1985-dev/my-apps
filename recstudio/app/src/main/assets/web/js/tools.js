'use strict';
/* 드럼 머신, 조율기, 메트로놈, 그리고 설정 탭 */
/* 트랙 왼쪽에 보이는 그림: 걸어 둔 묶음, 없으면 소리의 갈래 */
const presetImg = (p) => 'img/' + (p.mine ? 'mine' : p.img || p.id) + '.webp';
function trackImg(t) { const p = t.chain.length && t.pid && presetOf(t.pid); return p ? presetImg(p) : 'img/' + (!t.clips.length ? 'k-empty' : { rec: 'k-mic', file: 'k-file', drum: 'k-drum' }[trackKind(app.song, t)]) + '.webp'; }

/* 박자에 맞춰 여러 번 누르면 빠르기를 알려 준다 */
function tapper(got) {
  let taps = [];
  return () => { const n = performance.now(); if (taps.length && n - taps[taps.length - 1] > 2000) taps = []; taps.push(n); if (taps.length > 8) taps.shift(); if (taps.length > 2) got(clamp(Math.round(60000 * (taps.length - 1) / (n - taps[0])), 40, 240)); };
}

/* ───── 드럼 머신 */
const DR = { t: 0, job: 0 };
const beatSets = (n) => BEAT_SETS.filter((b) => b[1] === n || (n === 2 && b[1] === 4));
const fitRow = (r, n) => (r || '').slice(0, n * 4).padEnd(n * 4, '0');
const drumSrc = (t) => { for (const c of t.clips) { const q = app.song.srcs[c.src]; if (q && q.drum) return c.src; } return ''; };

async function drumTrack() {
  const s = app.song, bar = beatF() * s.beats, set = beatSets(s.beats)[0], end = songEnd(s);
  const info = { name: set[0], pat: DRUMS.map((_, i) => fitRow(set[2][i], s.beats)), kit: 0, swing: 0, bars: end ? clamp(Math.ceil(end / bar), 4, 200) : 8, bpm: s.bpm, beats: s.beats };
  const o = await makeDrum(info); if (!o) return null;
  // 막 만든 곡이면 비어 있는 첫 트랙은 녹음용으로 남겨 둔다
  const n = s.tracks.filter((t) => /^드럼/.test(t.name)).length, t = newTrack(s.nextId++, n ? '드럼 ' + (n + 1) : '드럼', s.tracks.length);
  s.tracks.push(t); t.clips.push(clipFor(s, o, 0, 0, s.srcs[o].frames)); app.sel = t.id; commit(); return t;
}
async function makeDrum(info) {
  try {
    const o = await call('job', app.id, JSON.stringify({ type: 'drums', pattern: info.pat.join('/'), kit: info.kit, bpm: info.bpm, beats: info.beats, bars: info.bars, swing: info.swing }));
    if (!app.song) return '';
    app.song.srcs[o.file] = { frames: o.frames, ch: o.ch, name: '드럼', drum: info }; return o.file;
  } catch (e) { toast('드럼 소리를 만들지 못했습니다. 다시 눌러 주세요.', { err: 1 }); return ''; }
}
/* 리듬을 고치면 소리를 새로 만들어 갈아 끼운다 */
function drumChanged(t, info) {
  clearTimeout(DR.t);
  DR.t = setTimeout(async () => {
    const my = ++DR.job, old = drumSrc(t); if (!old) return;
    const f = await makeDrum(JSON.parse(JSON.stringify(info))); if (!f || my !== DR.job || !app.song) return;
    swapDrum(old, f, 1); commit(1); redraw();
  }, 220);
}
/* k: 옛 빠르기 ÷ 새 빠르기 */
function swapDrum(old, f, k) {
  const s = app.song, a = s.srcs[old].frames, b = s.srcs[f].frames;
  for (const t of s.tracks) for (const c of t.clips) if (c.src === old) {
    const whole = c.off === 0 && Math.abs(c.len - a) < 100;
    c.src = f; c.start = Math.round(c.start * k); c.off = Math.min(Math.round(c.off * k), b - 480); c.len = whole ? b : Math.min(Math.round(c.len * k), b - c.off); c.fi = Math.min(c.fi, c.len); c.fo = Math.min(c.fo, c.len);
  }
}
/* 곡의 빠르기나 박자가 바뀌면 드럼도 따라 바꾼다 */
async function redrum() {
  const s = app.song, seen = new Set();
  for (const t of s.tracks) for (const c of t.clips) { const q = s.srcs[c.src]; if (q && q.drum && (q.drum.bpm !== s.bpm || q.drum.beats !== s.beats)) seen.add(c.src); }
  for (const old of seen) {
    const d = s.srcs[old].drum, info = Object.assign({}, d, { bpm: s.bpm, beats: s.beats, pat: d.pat.map((r) => fitRow(d.beats === s.beats ? r : r.slice(0, Math.min(d.beats, s.beats) * 4), s.beats)) });
    const f = await makeDrum(info); if (f && app.song === s) swapDrum(old, f, d.bpm / s.bpm);
  }
}
async function tempoDone() { await redrum(); if (app.song) { commit(1); redraw(); showTime(); refreshPanel(); } }

async function openDrum(keep) {
  let t = cur(); if (!drumSrc(t)) { if (keep) { closePanel(); return; } t = await drumTrack(); if (!t) return; }
  const s = app.song, info = JSON.parse(JSON.stringify(s.srcs[drumSrc(t)].drum)), n = info.beats * 4, y = keep && document.querySelector('.p-drum .grid') ? document.querySelector('.p-drum .grid').scrollLeft : 0;
  const go = () => { drumChanged(t, info); if (!app.playing && !app.rec) startPlay(app.pos < clipEnd(t.clips[0]) ? app.pos : 0); };
  const cell = (r, i) => { const b = h('button.dc' + (Math.floor(i / 4) % 2 ? '.alt' : ''), { ariaLabel: DRUMS[r] + ' ' + (Math.floor(i / 4) + 1) + '박 ' + (i % 4 + 1) }); const show = () => { b.dataset.v = info.pat[r][i]; }; show(); b.onclick = () => { const v = { 0: '2', 2: '1', 1: '0' }[info.pat[r][i]]; info.pat[r] = info.pat[r].slice(0, i) + v + info.pat[r].slice(i + 1); info.name = ''; show(); document.querySelectorAll('.p-drum .chip.on').forEach((x) => x.classList.remove('on')); go(); }; return b; };
  const bn = h('b.num', null, info.bars + '마디'), bars = (d) => { info.bars = clamp(info.bars + d, 1, 200); bn.textContent = info.bars + '마디'; drumChanged(t, info); };
  openPanel('drum', false, [
    h('div.ph', { style: '--tc:' + TRACK_COLORS[t.color] }, h('i', { html: ic('drum') }), h('b.one', null, t.name), h('button.ibtn', { html: ic('x'), ariaLabel: '닫기', onclick: closePanel })),
    h('div.pbody', null,
      h('div.chips', null, beatSets(info.beats).map((b) => h('button.chip' + (info.name === b[0] ? '.on' : ''), { onclick: (e) => { info.name = b[0]; info.pat = DRUMS.map((_, i) => fitRow(b[2][i], info.beats)); drumGrid(); for (const c of e.currentTarget.parentNode.children) c.classList.remove('on'); e.currentTarget.classList.add('on'); go(); } }, b[0]))),
      h('div.gridw', null, h('div.gl', null, DRUMS.map((d) => h('span', null, d))), h('div.grid', { style: '--n:' + n })),
      h('p.note', null, '칸을 누르면 세게, 여리게, 쉼 순서로 바뀝니다.'),
      h('div.field', null, h('span', null, '드럼 소리'), seg(KITS, info.kit, (v) => { info.kit = v; go(); })),
      slider('흔들리는 느낌', { min: 0, max: 1, step: 0.05, value: info.swing, fmt: (v) => v ? pct(v) : '반듯하게', input: (v) => { info.swing = v; }, change: go }),
      h('div.field', null, h('span', null, '길이'), h('div.step', null, h('button.btn', { html: ic('minus'), ariaLabel: '한 마디 줄이기', onclick: () => bars(-1) }), bn, h('button.btn', { html: ic('plus'), ariaLabel: '한 마디 늘리기', onclick: () => bars(1) })))),
  ]);
  const G = document.querySelector('.p-drum .grid');
  function drumGrid() { const g = G || document.querySelector('.p-drum .grid'); g.replaceChildren(...DRUMS.flatMap((_, r) => Array.from({ length: n }, (_x, i) => cell(r, i)))); }
  drumGrid(); G.scrollLeft = y;
}

/* ───── 조율기 */
function openTuner() {
  if (app.rec) return;
  let ref = prefGet('a4', 440), t = 0, hist = [], seen = 0;
  const ASK = '한 음을 길게 내 보세요', note = h('b.tn'), cents = h('span.num', null, ASK), pin = h('i'), bar = h('div.vu', null, [[-42, '낮음'], [0, '맞음'], [42, '높음']].map(([a, n]) => h('b', { style: '--r:' + a + 'deg' }, n)), h('u'), pin);
  const again = h('button.btn', { hidden: true, onclick: () => listen() }, '다시 켜기'), why = h('p.note', { hidden: true }), fail = (m, e) => { why.hidden = !e; why.textContent = '까닭: ' + e; note.textContent = ''; cents.textContent = m; again.hidden = false; app.ready = false; };
  const stop = () => { clearInterval(t); t = 0; app.ready = false; if (app.song) { pushOptions(); pushState(); } goIdle(); };
  sheet('조율기', [h('div.tuner', null, bar, h('div.tscr', null, note, cents), again, why), h('div.field', null, h('span', null, '기준 음 (라)'), seg([[440, '440'], [441, '441'], [442, '442'], [443, '443']], ref, (v) => { ref = v; prefSet('a4', v); }))], stop);
  async function listen() {
    again.hidden = why.hidden = true; clearInterval(t); cents.textContent = ASK;
    if (!(await call('askMic'))) { fail('마이크를 허용해 주세요'); return; }
    if (!sheetOff || !note.isConnected) return;
    if (app.playing) { Nat.stop(); stopped(); }
    clearTimeout(idleT); app.ready = true;
    const raw = JSON.parse(Nat.about()).raw, e = Nat.open(true, raw ? 1 : 0, inputId(), !!app.set.safe);
    if (e) { fail(/in:/.test(e) ? '마이크를 켜지 못했습니다' : '소리 장치를 켜지 못했습니다', e); return; }
    Nat.options(1, 0, false, false, -1);
    t = setInterval(() => {
      const f = Nat.tuner(), now = performance.now();
      if (f > 0) { hist.push(12 * Math.log2(f / ref) + 69); if (hist.length > 5) hist.shift(); seen = now; }
      else if (now - seen > 900) { hist = []; if (seen) { note.textContent = ''; bar.className = 'vu'; cents.textContent = ASK; pin.style.transform = ''; } return; }
      if (!hist.length) return;
      const m = hist.slice().sort((a, b) => a - b)[hist.length >> 1], n = Math.round(m), c = Math.round((m - n) * 100), k = ((n % 12) + 12) % 12;
      note.replaceChildren(KEYS[k], h('small', null, KEYS_EN[k] + (Math.floor(n / 12) - 1))); pin.style.transform = 'rotate(' + clamp(c, -50, 50) + 'deg)'; bar.className = 'vu' + (Math.abs(c) <= 6 ? ' ok' : '');
      cents.textContent = Math.abs(c) <= 6 ? '맞습니다' : c < 0 ? '낮습니다 ' + c : '높습니다 +' + c;
    }, 70);
  }
  listen();
}

/* ───── 메트로놈 (곡 없이 혼자 쓰는 것) */
function openMetronome() {
  const o = prefGet('metronome', { bpm: 100, beats: 4 }); let on = false;
  const send = () => Nat.setState('M 1 0 0 0 0 0\nB ' + o.bpm + ' ' + o.beats + '\n');
  const start = () => { clearTimeout(idleT); const e = Nat.open(false, 0, 0, !!app.set.safe); if (e) { toast(audioErr(e), { err: 1 }); return; } Nat.options(1, Math.max(0.3, app.set.click), true, false, -1); send(); Nat.play(0, -1, -1, -1); on = true; Nat.awake(true); show(); };
  const stop = () => { if (on) { Nat.stop(); on = false; Nat.awake(false); goIdle(); } show(); };
  const btn = h('button.btn.pri.lg.wide', { onclick: () => on ? stop() : start() }), show = () => { btn.innerHTML = ic(on ? 'square' : 'play') + (on ? '멈춤' : '시작'); };
  const set = (v) => { o.bpm = v; n.textContent = v; sl.set(v); prefSet('metronome', o); if (on) send(); };
  const n = h('b.num', null, String(o.bpm)), sl = slider('빠르기', { min: 40, max: 240, step: 1, value: o.bpm, input: set });
  show();
  sheet('메트로놈', [h('div.step', null, h('button.btn', { html: ic('minus'), ariaLabel: '느리게', onclick: () => set(clamp(o.bpm - 1, 40, 240)) }), n, h('button.btn', { html: ic('plus'), ariaLabel: '빠르게', onclick: () => set(clamp(o.bpm + 1, 40, 240)) })), sl,
    h('button.btn.wide', { onclick: tapper(set) }, '두드려서 빠르기 맞추기'),
    h('div.field', null, h('span', null, '한 마디'), seg([[2, '2박'], [3, '3박'], [4, '4박'], [6, '6박']], o.beats, (v) => { o.beats = v; prefSet('metronome', o); if (on) send(); })), btn], stop);
}

/* ───── 설정 탭 */
const ROUTE = { speaker: ['speaker', '폰 스피커'], wired: ['cable', '유선 이어폰'], usb: ['cable', 'USB 이어폰'], bt: ['bluetooth', '블루투스'] };
const COUNTS = [[0, '없음'], [1, '1마디'], [2, '2마디']];
/* 이어폰을 꽂거나 뺄 때 열려 있는 창을 다시 그리는 함수 */
let routeSheet = null;
const earName = () => (route.type === 'bt' || route.type === 'usb') && route.name ? route.name : ROUTE[route.type][1];
/* 이어폰이 연결됐는지, 연주는 어느 마이크로 담기는지 보여 준다 */
function earSheet() {
  route = JSON.parse(Nat.route()); const on = route.type !== 'speaker';
  sheet('이어폰', [h('b.one', null, on ? earName() + ' 연결됨' : '연결된 이어폰이 없습니다'),
    h('p.note', null, !on ? '플러그를 끝까지 밀어 넣어 주세요. 그래도 그대로면 뺐다가 다시 꽂아 주세요.' : route.mic ? '반주는 이어폰으로 들립니다. 이어폰에 달린 마이크도 쓸 수 있습니다.' : '반주는 이어폰으로 들립니다. 이어폰에서는 마이크가 잡히지 않아, 연주는 폰 마이크로 담습니다.'),
    on ? null : h('p.note', null, '폰이 알려 준 장치: ' + (route.raw || '없음')), on && route.mic ? h('button.btn.wide', { onclick: inputSheet }, '마이크 고르기') : null], () => { routeSheet = null; });
  routeSheet = earSheet;
}
function inputSheet() {
  let ins = []; try { ins = JSON.parse(Nat.inputs()); } catch (e) { /* 목록을 못 읽으면 자동만 보인다 */ }
  route = JSON.parse(Nat.route()); const a = app.set, on = route.type !== 'speaker';
  choose('입력 장치', [[0, '자동']].concat(ins.map((x) => [x.type, x.name])), a.input || 0, (v) => { a.input = v; saveSet(); if (app.listen && !app.playing) openAudio(true); renderSetup(); },
    on && !route.mic ? earName() + ' 연결됨. 이어폰에서는 마이크가 잡히지 않아 폰 마이크로 담습니다.' : '소리를 담을 마이크를 고릅니다. 자동으로 두면 폰이 알아서 고릅니다.', () => { routeSheet = null; });
  routeSheet = inputSheet;
}
function setRow(label, value, run) { return h('button.setr', { onclick: run }, h('span.one', null, label), h('small.one', null, value), h('i', { html: ic('chevron-right') })); }
function choose(title, items, value, pick, note, onclose) {
  sheet(title, [h('div.list', null, items.map(([v, n]) => h('div.irr', null, h('button.one' + (v === value ? '.on' : ''), { onclick: () => { closeSheet(); pick(v); } }, n), v === value ? h('i', { html: ic('check') }) : null))), note ? h('p.note', null, note) : null], onclose);
}
/* 곡 빠르기: 설정 탭과 박자 버튼을 꾹 눌렀을 때 함께 쓴다 */
function bpmBox() {
  const s = app.song;
  const n = h('b.num', null, String(Math.round(s.bpm)));
  const bpm = (v, end) => { s.bpm = clamp(v, 40, 240); n.textContent = Math.round(s.bpm); redraw(); showTime(); pushSoon(); clearTimeout(bpm.t); bpm.t = setTimeout(tempoDone, end ? 0 : 500); };
  return [
    h('div.bpm', null, h('button.ibtn', { html: ic('minus'), ariaLabel: '느리게', onclick: () => bpm(Math.round(s.bpm) - 1) }), h('button.bpmv', { ariaLabel: '빠르기', onclick: async () => { const v = parseFloat(await ask('빠르기 (40~240)', String(Math.round(s.bpm)))); if (v) bpm(v, 1); } }, n, h('small', null, 'BPM')), h('button.ibtn', { html: ic('plus'), ariaLabel: '빠르게', onclick: () => bpm(Math.round(s.bpm) + 1) })),
    h('button.btn.wide', { onclick: tapper((v) => bpm(v)) }, '두드려서 빠르기 맞추기')];
}
function tempoSheet() {
  const a = app.set;
  sheet('곡 빠르기', [bpmBox(), slider('메트로놈 음량', { min: 0.05, max: 1, step: 0.05, value: a.click, fmt: pct, input: (v) => { a.click = v; pushOptions(); }, change: saveSet }),
    h('p.note', null, '이미 녹음한 소리의 빠르기는 바뀌지 않습니다.')]);
}
function renderSetup() {
  if (!app.song || $('setup').hidden) return;
  const s = app.song, a = app.set, box = $('setup'), y = box.scrollTop; route = JSON.parse(Nat.route());
  let ins = []; try { ins = JSON.parse(Nat.inputs()); } catch (e) { /* 목록을 못 읽으면 자동만 보인다 */ }
  const inn = (ins.find((x) => x.type === a.input) || { name: '자동' }).name, cal = a.cal[calKey()];
  box.replaceChildren(
    h('div.box', null, h('h2', null, '곡'),
      setRow('곡 이름', s.name, async () => { const v = await ask('곡 이름', s.name); if (v) { s.name = v; delete s.file; commit(); renderSetup(); } }),
      bpmBox(),
      setRow('박자', s.beats + '박', () => choose('박자', [[2, '한 마디에 2박'], [3, '한 마디에 3박'], [4, '한 마디에 4박'], [6, '한 마디에 6박']], s.beats, async (v) => { s.beats = v; await tempoDone(); renderSetup(); })),
      setRow('조', keyName(s.key, s.scale), () => { const u = { key: s.key, scale: s.scale }; sheet('곡의 조', [seg(SCALE_NAMES.map(([v, t]) => [v, v === 2 ? '정하지 않음' : t]), u.scale, (v) => { u.scale = v; }), keyGrid(u, () => { if (u.scale === 2) u.scale = 0; }), h('p.note', null, '여기서 정한 조가 음정 보정을 처음 켤 때 쓰입니다.'), h('button.btn.pri.wide', { onclick: () => { s.key = u.key; s.scale = u.scale; closeSheet(); commit(1); renderSetup(); } }, '정하기')]); })),
    h('div.box', null, h('h2', null, '녹음'),
      setRow('예비 박', COUNTS.find((c) => c[0] === a.count)[1], () => choose('녹음 전 예비 박', COUNTS, a.count, (v) => { a.count = v; saveSet(); renderSetup(); })),
      setRow('앞부분 듣기', COUNTS.find((c) => c[0] === a.lead)[1], () => choose('녹음 전 앞부분 듣기', COUNTS, a.lead, (v) => { a.lead = v; saveSet(); renderSetup(); }, '카운트가 끝난 뒤 앞부분을 들려주고, 흰 선부터 녹음합니다.')),
      h('div.setp', null, slider('메트로놈 음량', { min: 0.05, max: 1, step: 0.05, value: a.click, fmt: pct, input: (v) => { a.click = v; pushOptions(); }, change: saveSet })),
      setRow('이어폰', route.type === 'speaker' ? '연결 안 됨' : earName(), earSheet),
      setRow('입력 장치', inn, inputSheet),
      setRow('마이크', '크기와 방식', recSheet),
      h('div.setr', null, h('span.one', null, '내 소리 들으며 녹음'), toggle(a.monitor, async () => { await toggleListen(); renderSetup(); })),
      setRow('녹음 밀림 맞추기', cal != null ? Math.round(cal / 48) + 'ms' : '아직 안 함', calSheet),
      h('div.setr', null, h('span.one', null, '안전 모드'), toggle(!!a.safe, (v) => { a.safe = v; saveSet(); if (app.playing) { Nat.stop(); stopped(); } Nat.closeAudio(); renderSetup(); })),
      h('p.note', null, '녹음에 뚝뚝 끊기는 소리가 섞이면 안전 모드를 켜 보세요. 대신 내 소리를 들을 때 조금 늦게 들립니다.')));
  box.scrollTop = y;
}
