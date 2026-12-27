'use strict';
let L = null, worker = null, stopBusy = null;
const loader = async () => L || (L = await import('./loader.mjs'));

/* ---------- 되돌리기와 저장 ---------- */
const Hist = {
  u: [], r: [],
  /* 바꾸기 직전에 부름 */
  mark() { Hist.u.push(Model.dump()); if (Hist.u.length > 200) Hist.u.shift(); Hist.r = []; },
  go(from, to) { if (!from.length) return; to.push(Model.dump()); Model.load(from.pop()); changed(); Player.seek(Player.T, true); },
  clear() { Hist.u = []; Hist.r = []; }
};
/* 원본 영상은 저장하지 않음. 같은 영상들을 다시 고르면 편집하던 내용이 돌아옴 */
const WK = 'moacut.work';
const sig = c => c.name + '|' + c.size;
const Work = {
  all() { try { return JSON.parse(localStorage.getItem(WK) || '[]'); } catch (e) { return []; } },
  key: () => P.clips.map(sig).sort().join('\n'),
  save: debounce(() => {
    if (!P.clips.length) return;
    const d = Model.dump(), k = Work.key(), sigs = {};
    P.clips.forEach(c => { sigs[c.id] = sig(c); });
    try { localStorage.setItem(WK, JSON.stringify([{ k, d, sigs }].concat(Work.all().filter(w => w.k !== k)).slice(0, 10))); } catch (e) {}
  }, 400),
  find() {
    const w = Work.all().find(v => v.k === Work.key()); if (!w) return null;
    const id = {}; for (const old in w.sigs) { const c = P.clips.find(q => sig(q) === w.sigs[old]); if (c) id[old] = c.id; }
    const d = w.d; d.audio = id[d.audio] || null;
    d.cuts.forEach(k => { k.id = id[k.id]; }); d.clips.forEach(c => { c.id = id[c.id]; });
    return d;
  }
};

/* ---------- 기다리는 창 ---------- */
function busy(title, onStop) {
  $('#busyT').textContent = title; $('#busyS').textContent = ''; $('#busyB').style.width = '0'; $('#busyX').hidden = !onStop;
  stopBusy = onStop; $('#busy').hidden = false;
}
function busyP(p, text) { $('#busyB').style.width = Math.round(p * 100) + '%'; if (text != null) $('#busyS').textContent = text; }
function busyEnd() { $('#busy').hidden = true; stopBusy = null; }
let lock = null;
async function awake(on) { try { if (on) lock = await navigator.wakeLock.request('screen'); else if (lock) { const l = lock; lock = null; await l.release(); } } catch (e) {} }

/* ---------- 영상 넣기 ---------- */
function runSync(clips) {
  return new Promise((ok, no) => {
    if (!worker) worker = new Worker('js/sync.js');
    worker.onmessage = e => {
      if (e.data.p != null) { busyP(0.7 + 0.3 * e.data.p); return; }
      if (e.data.err) { no(new Error(e.data.err)); return; }
      clips.forEach((c, i) => { c.x = e.data.xs[i]; }); ok(e.data.res);
    };
    worker.onerror = e => { worker = null; no(new Error(e.message || '시간 맞추기 실패')); };
    const xs = clips.map(c => c.x);
    worker.postMessage({ xs, durs: clips.map(c => c.dur) }, xs.map(x => x.buffer));
  });
}
function measure(c) {
  const x = c.x; let peak = 0, sum = 0;
  c.waveRate = Math.min(50, Math.max(5, 20000 / c.dur));
  const n = x.length ? Math.ceil(c.dur * c.waveRate) : 0; c.wave = new Float32Array(n);
  for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]), k = Math.floor(i / 8000 * c.waveRate); if (v > c.wave[k]) c.wave[k] = v; if (v > peak) peak = v; sum += v * v; }
  c.peak = peak; c.rms = Math.sqrt(sum / Math.max(1, x.length));
  if (peak > 0) for (let i = 0; i < n; i++) c.wave[i] /= peak;
}
async function addFiles(files) {
  files = Array.from(files).filter(f => !P.clips.some(c => c.name === f.name && c.size === f.size));
  if (!files.length) return;
  Player.stop(); Sheet.close();
  const added = [], failed = [], old = P.clips.slice();
  busy('영상을 읽는 중'); awake(true);
  try {
    const ld = await loader();
    for (let i = 0; i < files.length; i++) {
      const f = files[i], at = p => busyP(0.7 * (i + p) / files.length, `${i + 1} / ${files.length}  ${f.name}`);
      const c = { id: uid(), name: f.name, size: f.size, blob: f, kind: 'video', off: 0, rate: 1, ok: false, manual: false, fit: 'contain' };
      at(0);
      try {
        await ld.probe(c);
        try { c.x = await ld.sound8k(c, at); } catch (e) { console.warn(e); c.x = new Float32Array(0); c.hasA = false; }
        measure(c); c.url = URL.createObjectURL(f); added.push(c);
      } catch (e) { console.warn(f.name, e); failed.push(f.name); }
      ld.forget(c);
    }
    if (added.length) {
      $('#busyT').textContent = '소리로 시간을 맞추는 중'; busyP(0.7, '');
      const all = old.concat(added), res = await runSync(all);
      place(all, res, old);
    }
  } catch (e) { console.error(e); toast('영상을 넣지 못했습니다. 다시 해 보세요', 'err'); added.forEach(c => { if (c.url && !P.clips.includes(c)) URL.revokeObjectURL(c.url); }); }
  busyEnd(); awake(false);
  if (failed.length) toast(`읽지 못했습니다: ${failed.join(', ')}`, 'err');
  if (!P.clips.length) return;
  $('#home').hidden = true; $('#ed').hidden = false;
  for (const c of P.clips) if (!c.el) Player.mount(c);
  const blind = P.clips.filter(c => c.blind && added.includes(c));
  if (blind.length) ask(`<h2>화면을 읽지 못한 영상</h2><p>${blind.map(c => esc(c.name)).join('<br>')}</p><p class="dim">이 브라우저가 못 읽는 형식이라 소리만 씁니다. 크롬이나 엣지 최신판에서 열거나, 보낸 분께 일반(MP4) 형식으로 다시 받아 주세요.</p>`, [{ label: '확인', val: 1, cls: 'pri' }]);
  const miss = P.clips.filter(c => !Model.placed(c)).length, n = P.clips.length;
  if (added.length && n > 1) toast(miss ? `${n}개 가운데 ${miss}개는 시간을 맞추지 못했습니다` : `${n}개의 시간을 맞췄습니다`, miss ? 'err' : '');
  const saved = added.length ? Work.find() : null;
  if (saved) { Hist.mark(); Model.load(saved); toast('지난번 편집을 이어서 엽니다', '', { label: '처음부터', fn: () => Hist.go(Hist.u, Hist.r) }); }
  buildCams(); TL.setZoom(1); changed(); Player.seek(Math.max(P.in, Player.T));
}
/* 맞춘 결과를 넣음. 이미 편집하던 것이 있으면 장면 자리가 그대로이도록 같이 옮김 */
function place(all, res, old) {
  const keep = old.find((c, i) => c.ok && res[i].ok), d = keep ? res[old.indexOf(keep)].off - keep.off : 0;
  if (old.length && !keep) { all.forEach((c, i) => { if (!old.includes(c)) Object.assign(c, { off: 0, rate: 1, ok: false }); }); }
  else all.forEach((c, i) => {
    if (c.manual) { c.off += d; return; }
    const r = res[i]; Object.assign(c, { ok: r.ok, off: r.ok ? r.off : 0, rate: r.ok ? r.rate : 1 });
  });
  /* 직접 맞춘 영상이 0초보다 앞으로 나가면 전체를 뒤로 밂 */
  const min = Math.min(0, ...all.filter(Model.placed).map(c => c.off));
  all.forEach(c => { c.off -= min; });
  P.cuts.forEach(k => { k.t = Math.max(0, k.t + d - min); });
  if (P.in) P.in += d - min;
  if (P.out != null) P.out += d - min;
  P.clips = all; Hist.clear();
  if (!old.length) {
    /* 소리만 있는 파일은 따로 녹음한 것이니 먼저 쓰고, 없으면 가장 길게 찍은 영상의 소리 */
    const s = all.filter(c => Model.placed(c) && c.hasA).sort((a, b) => (a.w ? 1 : 0) - (b.w ? 1 : 0) || b.dur - a.dur)[0];
    P.audio = s ? s.id : null;
    const v = all.filter(c => c.hasV); /* 소리만 있는 앞뒤는 빼고 시작 */
    if (v.length) { const a = Math.min(...v.filter(Model.placed).map(c => c.off)), b = Math.max(...v.filter(Model.placed).map(Model.end)); if (isFinite(a)) { P.in = a; P.out = b < Model.total() - 0.05 ? b : null; } }
    P.aspect = v.filter(c => c.h > c.w).length > v.length / 2 ? 'tall' : 'wide';
  }
}
async function removeClip(c) {
  if (!await ask(`<h2>영상 빼기</h2><p>${esc(c.name)}</p><p class="dim">이 편집에서만 빠지고 원본 파일은 그대로 있습니다.</p>`, [{ label: '취소', val: 0 }, { label: '빼기', val: 1, cls: 'danger' }])) return;
  Player.stop(); Sheet.close(); Player.unmount(c); URL.revokeObjectURL(c.url);
  P.clips = P.clips.filter(k => k !== c); if (P.audio === c.id) P.audio = null;
  Model.tidy(); Hist.clear();
  if (!P.clips.length) { P.cuts = []; P.in = 0; P.out = null; Player.T = 0; $('#ed').hidden = true; $('#home').hidden = false; return; }
  buildCams(); changed(); Player.seek(Player.T);
}

/* ---------- 화면 ---------- */
const UI = {
  tick() {
    const T = Player.T, m = Model.mainAt(T), a = Model.audioAt(T);
    $('#tcNow').textContent = tc(T);
    $('#stageNo').hidden = !m; if (m) $('#stageNo').textContent = `${P.clips.indexOf(m) + 1}  ${m.name}`;
    $('#stageTip').hidden = P.cuts.length > 0 || P.clips.filter(c => c.hasV).length < 2;
    if (UI.was !== Player.on) { UI.was = Player.on; $('#tPlay').innerHTML = ic(Player.on ? 'pause' : 'play'); $('#tPlay').setAttribute('aria-label', Player.on ? '멈춤' : '재생'); }
    for (const c of P.clips) if (c.box) {
      c.box.classList.toggle('on', c === m); c.box.classList.toggle('away', !Model.covers(c, T));
      c.box.querySelector('.cam-snd').hidden = c !== a;
      const off = c.box.querySelector('.cam-off'), msg = !Model.placed(c) ? '직접 맞추기' : !c.hasV ? '소리만' : Model.covers(c, T) ? '' : T < c.off ? '아직 시작 전' : '촬영 끝남';
      if (off.textContent !== msg) off.textContent = msg;
    }
    TL.follow(); TL.draw();
  }
};
function changed() {
  $('#eUndo').disabled = !Hist.u.length; $('#eRedo').disabled = !Hist.r.length;
  $('#tcDur').textContent = ' / ' + tc(Model.total());
  Player.draw(); UI.tick(); Work.save();
}
function buildCams() {
  const w = $('#cams'); w.innerHTML = '';
  P.clips.forEach((c, i) => {
    const d = c.box = document.createElement('div'); d.className = 'cam';
    d.innerHTML = `<button class="cam-pick" aria-label="${i + 1}번 영상을 메인으로"><span class="cam-pic"><span class="cam-off"></span></span></button><span class="cam-no">${i + 1}</span>
      <div class="cam-row"><span class="one">${esc(c.name)}</span><span class="cam-snd" title="지금 나오는 소리" hidden>${ic('volume-2')}</span><button class="ibtn" aria-label="${i + 1}번 영상 설정">${ic('ellipsis-vertical')}</button></div>`;
    if (c.hasV) d.querySelector('.cam-pic').prepend(c.el);
    d.querySelector('.cam-pick').onclick = () => pick(c);
    d.querySelector('.ibtn').onclick = () => clipSheet(c);
    w.appendChild(d);
  });
}
/* 누른 순간부터 이 영상이 메인 */
function pick(c) {
  if (!Model.placed(c) || !c.hasV) { clipSheet(c); return; }
  if (!Model.covers(c, Player.T)) { toast('이때는 찍히지 않은 영상입니다'); return; }
  if (Model.mainAt(Player.T) === c) return;
  Hist.mark(); Model.setMain(Player.T, c.id); changed();
}
function clipSheet(c) {
  const no = P.clips.indexOf(c) + 1;
  const html = `<p class="dim">${esc(c.name)}</p>
    ${Model.placed(c) ? '' : '<p>같은 소리를 찾지 못했습니다. 흰 선을 이 영상이 시작할 곳에 두고 [흰 선에서 시작]을 누른 뒤, 아래 단추로 다듬어 주세요.</p>'}
    ${c.hasA ? `<button class="btn wide" data-snd>${ic('volume-2')}이 소리로 쓰기</button>` : ''}
    ${c.hasV ? `<div class="seg" data-fit><button data-v="contain">전체 보이기</button><button data-v="cover">꽉 채우기</button></div>` : ''}
    <h3>시간 다듬기</h3>
    ${Model.placed(c) ? '' : '<button class="btn pri wide" data-here>흰 선에서 시작</button>'}
    <div class="row-set"><span class="grow one">소리 같이 들어 보기</span><label class="switch"><input type="checkbox" data-both aria-label="소리 같이 들어 보기"><i></i></label></div>
    <div class="nudge">${[-1, -0.5, 0.5, 1, -0.1, -0.03, 0.03, 0.1].map(v => `<button class="btn sm num" data-n="${v}">${v < 0 ? '−' : '+'}${Math.abs(v)}초</button>`).join('')}</div>
    <p class="dim">−는 이 영상이 더 빨리, +는 더 늦게 나옵니다.</p>
    <button class="btn danger wide" data-del>${ic('trash-2')}영상 빼기</button>`;
  Sheet.open(`${no}번 영상`, html, box => {
    const paint = () => { $$('[data-fit] button', box).forEach(b => b.classList.toggle('on', b.dataset.v === c.fit)); const s = $('[data-snd]', box); if (s) s.disabled = P.audio === c.id || !Model.placed(c); $$('[data-n]', box).forEach(b => { b.disabled = !Model.placed(c); }); };
    const move = off => {
      Hist.mark(); c.off = off; c.manual = true;
      /* 0초보다 앞이면 나머지를 뒤로 밂 */
      if (c.off < 0) { const k = -c.off; P.clips.forEach(q => { q.off += k; }); P.cuts.forEach(q => { q.t += k; }); if (P.in) P.in += k; if (P.out != null) P.out += k; Player.T += k; }
      changed(); Player.seek(Player.T, true); paint();
    };
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.n) move(c.off + +b.dataset.n);
      else if ('here' in b.dataset) { move(Player.T); clipSheet(c); }
      else if ('snd' in b.dataset) { Hist.mark(); P.audio = c.id; changed(); paint(); toast(`${no}번 소리를 씁니다`); }
      else if (b.dataset.v) { Hist.mark(); c.fit = b.dataset.v; changed(); paint(); }
      else if ('del' in b.dataset) removeClip(c);
    });
    $('[data-both]', box).onchange = e => { c.listen = e.target.checked; };
    paint();
  }, { light: true, onClose: () => { c.listen = false; } });
}
function settingsSheet() {
  Sheet.open('설정', `<div class="row-set" data-fsrow><span class="grow one">자동 전체화면</span><label class="switch"><input type="checkbox" data-fs aria-label="자동 전체화면"><i></i></label></div>
    <button class="btn wide" data-inst>홈 화면에 설치하기</button>
    <p class="dim">영상은 이 기기 안에서만 다루고 어디에도 올리지 않습니다. 영상 읽기와 쓰기는 Mediabunny(MPL-2.0), 아이콘은 Lucide(ISC)를 씁니다.</p>`, box => {
    $('[data-fsrow]', box).hidden = !FS.supported(); $('[data-inst]', box).hidden = isStandalone();
    const f = $('[data-fs]', box); f.checked = S.autoFS; f.onchange = () => { S.autoFS = f.checked; saveS(); };
    $('[data-inst]', box).onclick = installSheet;
  });
}

/* ---------- 내보내기 ---------- */
function exportSheet() {
  Player.stop();
  const a = P.in, b = Model.outAt();
  if (b - a < 0.2) { toast('내보낼 부분이 없습니다. 시작점과 끝점을 확인해 주세요', 'err'); return; }
  const miss = P.clips.filter(c => !Model.placed(c)).length, d = new Date();
  Sheet.open('내보내기', `<p>길이 <b class="num">${tc(b - a, 0)}</b></p>${miss ? `<p class="dim">시간을 못 맞춘 영상 ${miss}개는 들어가지 않습니다.</p>` : ''}
    <label class="field"><span>파일 이름</span><input class="input" data-name maxlength="60" value="${`모아컷 ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`}"></label>
    <div class="field"><span>화면 모양</span><div class="seg" data-as><button data-v="wide">가로 (유튜브)</button><button data-v="tall">세로 (쇼츠)</button></div></div>
    <div class="field"><span>화질</span><div class="seg" data-q><button data-v="1080">1080 선명하게</button><button data-v="720">720 작은 파일</button></div></div>
    <button class="btn pri lg wide" data-go>영상 만들기</button>`, box => {
    const paint = () => { $$('[data-as] button', box).forEach(k => k.classList.toggle('on', k.dataset.v === P.aspect)); $$('[data-q] button', box).forEach(k => k.classList.toggle('on', +k.dataset.v === S.quality)); };
    $('[data-as]', box).onclick = e => { const v = e.target.dataset.v; if (v && v !== P.aspect) { Hist.mark(); P.aspect = v; changed(); paint(); } };
    $('[data-q]', box).onclick = e => { const v = +e.target.dataset.v; if (v) { S.quality = v; saveS(); paint(); } };
    $('[data-go]', box).onclick = () => runExport(safeName($('[data-name]', box).value) + '.mp4', a, b);
    paint();
  }, { light: true });
}
async function runExport(name, a, b) {
  /* 긴 예배도 메모리에 다 담지 않도록 파일에 바로 씀: PC는 고른 자리, 휴대폰은 앱 저장 공간을 거침 */
  let handle = null, picked = false, stopped = false, writable = null;
  if (window.showSaveFilePicker) {
    try { handle = await showSaveFilePicker({ suggestedName: name, types: [{ description: 'MP4 영상', accept: { 'video/mp4': ['.mp4'] } }] }); picked = true; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  Sheet.close(); busy('영상을 만드는 중', () => { stopped = true; $('#busyT').textContent = '그만두는 중'; }); awake(true);
  let blob = null, ok = false;
  try {
    if (!handle) { try { handle = await (await navigator.storage.getDirectory()).getFileHandle('moacut-out.mp4', { create: true }); } catch (e) { handle = null; } }
    if (handle && handle.createWritable) writable = await handle.createWritable(); else handle = null;
    const ld = await loader(), [W, H] = Player.size(S.quality), ref = Model.clip(P.audio);
    /* 휴대폰은 한꺼번에 푸는 영상 수가 적어 미리보기를 잠시 비움 */
    if (!isPC()) P.clips.forEach(c => { Player.unmount(c); });
    /* 소리가 다른 영상으로 넘어가도 크기가 비슷하게 */
    const asegs = Model.segs(Model.audioAt, a, b).map(s => Object.assign(s, { gain: !s.c || !ref || s.c === ref || !s.c.rms ? 1 : Math.min(clamp(ref.rms / s.c.rms, 0.5, 3), Math.max(1, 0.95 / s.c.peak)) }));
    const res = await ld.makeVideo({ segs: Model.segs(Model.mainAt, a, b), asegs, from: a, to: b, W, H, writable, onP: busyP, stopped: () => stopped });
    if (res) { ok = true; blob = writable ? await handle.getFile() : res; }
  } catch (e) {
    console.error(e);
    const full = e && e.name === 'QuotaExceededError';
    ask(`<h2>영상을 만들지 못했습니다</h2><p>${esc(full ? '저장 공간이 모자랍니다. 공간을 비우거나 화질을 720으로 바꿔 보세요.' : e.userMsg || '화질을 720으로 바꾸거나, 다른 앱을 닫고 다시 해 보세요.')}</p><p class="dim">${esc(e && e.message || e)}</p>`, [{ label: '확인', val: 1, cls: 'pri' }]);
  }
  busyEnd(); awake(false);
  if (!isPC()) { P.clips.forEach(c => { if (!c.el) Player.mount(c); }); buildCams(); Player.seek(Player.T); }
  if (ok) done(new File([blob], name, { type: 'video/mp4' }), picked);
  else if (stopped) toast('그만두었습니다');
}
async function done(file, picked) {
  const share = !isPC() && navigator.canShare && navigator.canShare({ files: [file] });
  const url = URL.createObjectURL(file), size = file.size > 1e9 ? (file.size / 1e9).toFixed(1) + 'GB' : Math.max(1, Math.round(file.size / 1e6)) + 'MB';
  const down = () => { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); };
  if (picked) { toast(`저장했습니다: ${file.name} (${size})`); URL.revokeObjectURL(url); return; }
  for (let more = true; more;) {
    const v = await ask(`<h2>영상을 만들었습니다</h2><p>${esc(file.name)} (${size})</p>`, [{ label: '닫기', val: 0 }].concat(share ? [{ label: '공유', val: 2 }] : [], [{ label: '저장', val: 1, cls: 'pri' }]));
    if (v === 1) down(); else if (v === 2) { try { await navigator.share({ files: [file] }); } catch (e) {} } else more = false;
  }
  URL.revokeObjectURL(url);
}

/* ---------- 시작 ---------- */
function jump(dir) {
  const ts = Model.segs(Model.mainAt, 0, Model.total()).map(s => s.a).concat(P.in, Model.outAt()).sort((p, q) => p - q);
  const t = dir < 0 ? ts.filter(v => v < Player.T - (Player.on ? 1 : 0.05)).pop() : ts.find(v => v > Player.T + 0.05);
  Player.seek(t == null ? (dir < 0 ? 0 : Model.outAt()) : t);
}
(function init() {
  $('#hAdd').innerHTML = ic('plus') + '영상 고르기'; $('#eAdd').innerHTML = ic('plus') + '영상 추가';
  [['#hSet', 'settings'], ['#eUndo', 'undo-2'], ['#eRedo', 'redo-2'], ['#tPrev', 'chevron-left'], ['#tNext', 'chevron-right'], ['#tZout', 'zoom-out'], ['#tZin', 'zoom-in']].forEach(([s, n]) => { $(s).innerHTML = ic(n); });
  $('#hAdd').onclick = $('#eAdd').onclick = () => $('#file').click();
  $('#file').onchange = e => { const f = Array.from(e.target.files); e.target.value = ''; addFiles(f); };
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); if ($('#busy').hidden) addFiles(e.dataTransfer.files); });
  $('#hSet').onclick = settingsSheet; $('#hFS').onclick = $('#bFs').onclick = FS.toggle; $('#bInst').onclick = $('#hInst2').onclick = installSheet;
  $('#bLater').onclick = () => { S.installDismissed = true; saveS(); paintInstall(); };
  $('#eUndo').onclick = () => Hist.go(Hist.u, Hist.r); $('#eRedo').onclick = () => Hist.go(Hist.r, Hist.u);
  $('#eExport').onclick = exportSheet; $('#busyX').onclick = () => { if (stopBusy) stopBusy(); };
  $('#tPlay').onclick = Player.toggle; $('#tPrev').onclick = () => jump(-1); $('#tNext').onclick = () => jump(1);
  $('#tZin').onclick = () => TL.setZoom(TL.zoom * 2); $('#tZout').onclick = () => TL.setZoom(TL.zoom / 2);
  $('#eIn').onclick = () => { if (Player.T >= Model.outAt()) { toast('시작점은 끝점보다 앞이어야 합니다'); return; } Hist.mark(); P.in = Player.T; changed(); toast(`${tc(P.in)}부터 내보냅니다`); };
  $('#eOut').onclick = () => { if (Player.T <= P.in) { toast('끝점은 시작점보다 뒤여야 합니다'); return; } Hist.mark(); P.out = Player.T; changed(); toast(`${tc(P.out)}까지 내보냅니다`); };
  $('#eJoin').onclick = () => { const d = Model.dump(); if (Model.joinPrev(Player.T)) { Hist.u.push(d); Hist.r = []; changed(); toast('앞 장면과 합쳤습니다'); } else toast('첫 장면은 지울 수 없습니다'); };
  addEventListener('keydown', e => {
    if ($('#ed').hidden || !$('#busy').hidden || $('.dlg') || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const n = +e.key;
    if (e.code === 'Space') { e.preventDefault(); Player.toggle(); }
    else if (n >= 1 && n <= P.clips.length && !e.ctrlKey && !e.altKey) pick(P.clips[n - 1]);
    else if (e.key === 'ArrowLeft') Player.seek(Player.T - (e.shiftKey ? 1 / 30 : 1));
    else if (e.key === 'ArrowRight') Player.seek(Player.T + (e.shiftKey ? 1 / 30 : 1));
    else if (e.ctrlKey && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? Hist.go(Hist.r, Hist.u) : Hist.go(Hist.u, Hist.r); }
  });
  addEventListener('beforeunload', e => { if (!$('#busy').hidden) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) Player.stop(); });
  document.addEventListener('pointerup', () => { if (S.autoFS && FS.supported() && !FS.on() && !FS.userExit) FS.enter(); });
  TL.init(); paintInstall();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
