'use strict';
/* 고른 조각을 다루는 단추와 메뉴, 여러 번 녹음한 것 고르기, 곡 표시 */
const clipNow = () => findClip(app.song, app.clip);

function closeMenu() { if (!app.cmenu) return; app.cmenu = false; $('cmenu').hidden = true; const b = $('ctool').lastChild; if (b) b.innerHTML = ic('ellipsis-vertical'); }
/* 트랙을 그릴 때마다 단추를 고른 조각 아래로 옮긴다. 자리가 없으면 위로 올린다 */
function placeTools() {
  const box = $('ctool'), [t, c] = clipNow(), x0 = c ? xOf(c.start) : 0, x1 = c ? xOf(clipEnd(c)) : 0;
  const show = c && !app.rec && !TL.drag && !app.mode && !app.paste && !app.panel && app.tab === 'track' && $('mixer').hidden && x1 > HEAD && x0 < TL.w;
  box.hidden = !show; if (!show) { if (app.cmenu) closeMenu(); return; }
  if (!box.firstChild) buildTools(box);
  const w = box.offsetWidth, i = app.song.tracks.indexOf(t), hh = 56; let y = rowY(i) + ROW + 6;
  if (y + hh > TL.h - 4) y = rowY(i) - hh - 6;
  y = clamp(y, RULER + 4, TL.h - hh - 4);
  const x = clamp((Math.max(x0, HEAD) + Math.min(x1, TL.w)) / 2 - w / 2, HEAD + 4, TL.w - w - 6);
  box.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  if (app.cmenu) {
    const m = $('cmenu'), full = m.scrollHeight, room = TL.h - 8 - (y + hh + 6), top = room >= Math.min(full, 230) ? y + hh + 6 : Math.max(8, TL.h - 8 - full);
    m.style.top = top + 'px'; m.style.maxHeight = TL.h - 8 - top + 'px'; m.style.left = clamp(x + w - m.offsetWidth, HEAD + 4, TL.w - m.offsetWidth - 6) + 'px';
  }
}
function buildTools(box) {
  const b = (icon, label, run) => h('button', { html: ic(icon) + '<span>' + label + '</span>', onclick: () => { const [t, c] = clipNow(); if (c) { closeMenu(); run(t, c); } } });
  box.replaceChildren(h('div', null,
    b('trash-2', '지우기', (t, c) => { t.clips.splice(t.clips.indexOf(c), 1); app.clip = 0; commit(); toast('조각을 지웠습니다.', { act: '되돌리기', run: () => travel(-1) }); }),
    b('copy', '복사', copyClip),
    b('repeat', '되풀이', repeatSheet),
    b('split', '나누기', (t, c) => { const n = splitClip(app.song, t, c, app.pos); if (n) { app.clip = n.id; commit(); } else toast('나눌 곳을 흰 선에 맞춘 뒤 눌러 주세요.'); })),
  h('button', { html: ic('ellipsis-vertical'), ariaLabel: '조각 메뉴', onclick: (e) => { if (app.cmenu) { closeMenu(); return; } app.cmenu = true; e.currentTarget.innerHTML = ic('chevron-up'); buildMenu(); redraw(); } }));
}
function buildMenu() {
  const [t, c] = clipNow(), g = takeGroup(t, c), m = $('cmenu');
  const r = (icon, label, run, more, small) => h('button', { onclick: () => { closeMenu(); run(t, c); } }, h('i', { html: ic(icon) }), h('span', null, label), small ? h('small', null, small) : null, more ? h('i', { html: ic('chevron-right') }) : null);
  m.replaceChildren(...[
    r('scissors', '잘라내기', cutClip), app.copy ? r('clipboard-paste', '흰 선에 붙여넣기', pasteHere) : null, r('select', '여러 개 고르기', (a, b) => startMulti(b.id)), h('hr'),
    g ? r('history', '다른 녹음 고르기', takeSheet, 1, (g.cur + 1) + ' / ' + g.list.length) : null, g ? h('hr') : null,
    r('volume-2', '음량', gainSheet, 1), r('unfold-vertical', '크기 키우기', normalize), r('key', '키 바꾸기', (a, b) => speedSheet(a, b, false, 'key'), 1), r('unfold-horizontal', '끌어서 늘리기', () => setMode('stretch')), r('gauge', '속도 바꾸기', (a, b) => speedSheet(a, b, false, 'speed'), 1),
    r('move-horizontal', '조금씩 옮기기', (a, b) => shiftSheet([[a, b]]), 1), r('blend', '서서히 커지고 작아지기', fadeSheet, 1), h('hr'),
    r('denoise', '잡음 줄이기', (a, b) => fixSheet(a, b, 'denoise'), 1), r('wind', '숨소리 줄이기', (a, b) => fixSheet(a, b, 'breath'), 1), r('flip-horizontal-2', '거꾸로', reverseClip), h('hr'),
    r('eraser', '연주 없는 곳 비우기', (a, b) => hushSheet(a, [b]), 1), r('crop', '앞뒤 자르기', cutSheet, 1), r('merge', '조각 합치기', joinSheet, 1)].filter(Boolean));
  m.hidden = false; m.scrollTop = 0;
}

/* 복사는 기억만 하고 화면은 그대로 둔다 */
const picked = () => app.mode === 'multi' ? app.multi : new Set(app.clip ? [app.clip] : []);
function copyClip() {
  const c = copyOf(app.song, picked()); if (!c) { toast('먼저 조각을 골라 주세요.'); return false; }
  app.copy = c; corner(); toast((c.items.length > 1 ? c.items.length + '개를 ' : '') + '복사했습니다. 붙일 곳을 꾹 눌러 주세요.'); return true;
}
function dropPicked() { const ids = picked(); for (const t of app.song.tracks) t.clips = t.clips.filter((c) => !ids.has(c.id)); app.clip = 0; app.multi = new Set(); commit(); if (app.mode === 'multi') multiBar(); }
function cutClip() { if (!copyClip()) return; const n = app.copy.items.length; dropPicked(); toast((n > 1 ? n + '개를 ' : '') + '잘라냈습니다. 붙일 곳을 꾹 눌러 주세요.'); }
function putCopy(ti, f) {
  const s = app.song, l = pasteAll(s, app.copy, ti, f), n = l.length; app.sel = s.tracks[ti].id; app.clip = n === 1 ? l[0].id : 0;
  if (app.mode === 'multi') { app.multi = new Set(l.map((c) => c.id)); app.clip = 0; multiBar(); }
  commit(); runNeeds();
}
/* 고른 트랙의 흰 선 자리에 바로 붙인다 */
function pasteHere() { if (!app.song || !app.copy || app.rec) return; putCopy(app.song.tracks.indexOf(cur()), Math.round(app.pos)); }
/* 꾹 누른 자리에 붙여넣기와 빈칸 지우기 단추를 띄운다. 붙여 넣을 자리는 점선으로, 지울 빈칸은 노랗게 보여 준다 */
function openPaste(t, f, x, y) {
  const gap = gapAt(t, f); if (!app.copy && !gap) return;
  if (app.playing) { Nat.stop(); stopped(); }
  const at = Math.max(0, snap(f)), m = $('pmenu'), hh = 48;
  app.paste = { t: t.id, at, len: app.copy ? app.copy.len : 0, gap };
  m.replaceChildren(...[app.copy ? h('button', { html: ic('clipboard-paste') + '붙여넣기', onclick: doPaste }) : null, gap ? h('button', { html: ic('arrow-left-to-line') + '빈칸 지우기', onclick: () => { closePaste(); gapSheet(t, gap); } }) : null].filter(Boolean));
  m.hidden = false; const w = m.offsetWidth, top = y - hh - 28;
  m.style.left = clamp(x - w / 2, HEAD + 4, TL.w - w - 6) + 'px'; m.style.top = (top > RULER ? top : Math.min(y + 36, TL.h - hh - 4)) + 'px';
  redraw();
}
function closePaste() { if (!app.paste) return; app.paste = null; $('pmenu').hidden = true; redraw(); }
function doPaste() {
  const p = app.paste, t = p && track(app.song, p.t); closePaste(); if (t && app.copy) putCopy(app.song.tracks.indexOf(t), p.at);
}
/* 빈칸을 없애고 뒤를 당긴다. 고를 것이 없으면 묻지 않고 바로 붙인다 */
function gapSheet(t, g) {
  const s = app.song, after = t.clips.filter((c) => c.start >= g.b).length, others = s.tracks.some((q) => q !== t && q.clips.some((c) => clipEnd(c) > g.a));
  const go = (how) => { closeSheet(); closeGap(s, t, g, how); if (how === 'all') { app.range = null; if (app.pos > g.a) app.pos = Math.max(g.a, app.pos - (g.b - g.a)); showTime(); showButtons(); } commit(); undoToast('빈칸을 지웠습니다.'); };
  if (after < 2 && !others) { go('one'); return; }
  sheet('빈칸 ' + ((g.b - g.a) / SR).toFixed(1) + '초 지우기', [h('div.list', null,
    after > 1 ? rowBtn('arrow-left-to-line', '바로 뒤 조각만', '나머지는 그대로', () => go('one')) : null,
    rowBtn('arrow-left', after > 1 ? '뒤 조각 모두' : '뒤 조각 당기기', '이 트랙만', () => go('track')),
    others ? rowBtn('layers', '모든 트랙 함께', '반주도 잘라 당김', () => go('all')) : null),
  others ? h('p.note', null, '이 트랙만 당기면 뒤쪽이 다른 트랙보다 빨리 나옵니다.') : null]);
}
/* 쉬는 동안의 숨소리와 잡음을 한 번에 비운다. 남은 연주는 제자리에 있다 */
async function hushSheet(t, clips) {
  const s = app.song; let level = 1;
  for (const c of clips) if (!TL.peaks[c.src]) try { TL.peaks[c.src] = bytesOf(await call('peaks', app.id, c.src)); } catch (e) { /* 이 조각은 건너뛴다 */ }
  if (app.song !== s) return;
  const info = h('b.one'), btn = h('button.btn.pri.lg.wide', { onclick: () => {
    const m = TL.hush; closeSheet(); if (!keepSpans(s, t, m)) return; app.clip = 0; commit(); undoToast('연주 없는 곳을 비웠습니다.');
  } }, '비우기');
  const look = () => {
    TL.hush = new Map(); let n = 0, len = 0;
    for (const c of clips) { const l = TL.peaks[c.src] && playedSpans(TL.peaks[c.src], c.off, c.len, level); if (!l || !l.length) continue; const cut = c.len - l.reduce((k, [a, b]) => k + b - a, 0); if (cut < 9600) continue; TL.hush.set(c.id, l); len += cut; n += l.length - 1 + (l[0][0] > c.off) + (l[l.length - 1][1] < c.off + c.len); }
    info.textContent = n ? n + '곳, 모두 ' + (len / SR).toFixed(1) + '초를 비웁니다' : '비울 만한 곳이 없습니다'; btn.disabled = !n; redraw();
  };
  look();
  sheet('연주 없는 곳 비우기', [h('p.note', null, '쉬는 동안의 숨소리와 잡음을 지웁니다. 연주는 제자리에 그대로 있습니다.'),
    h('div.field', null, h('span', null, '비우는 정도'), seg([[0, '조금'], [1, '보통'], [2, '많이']], level, (v) => { level = v; look(); })), info, btn], () => { TL.hush = null; redraw(); });
}
/* 조각 여러 개를 골라 함께 옮기고, 복사하고, 지운다 */
function startMulti(id) { app.multi = new Set(id ? [id] : []); app.clip = 0; setMode('multi'); }
function multiBar() {
  const all = app.song.tracks.flatMap((t) => t.clips), n = app.multi.size, key = (icon, label, run) => h('button', { html: ic(icon) + '<span>' + label + '</span>', disabled: !n, onclick: run });
  const pick = (l) => { app.multi = new Set(l.map((c) => c.id)); multiBar(); redraw(); };
  $('modebar').replaceChildren(h('div.mrow1', null, h('b.one', null, n ? n + '개 골랐습니다' : '조각을 눌러 고르세요'), h('button.btn.sm', { onclick: () => pick(n === all.length ? [] : all) }, n && n === all.length ? '모두 빼기' : '모두'), h('button.btn.sm', { onclick: () => pick(all.filter((c) => clipEnd(c) > app.pos + 480)) }, '흰 선 뒤'), h('button.btn.sm.pri', { onclick: () => setMode('') }, '끝내기')),
    h('div.keys5', null, key('copy', '복사', copyClip), key('scissors', '잘라내기', cutClip), key('merge', '합치기', mergeSheet), key('trash-2', '지우기', () => { dropPicked(); toast('조각을 지웠습니다.', { act: '되돌리기', run: () => travel(-1) }); }), key('ellipsis-vertical', '더보기', moreSheet)));
}
const pickedClips = () => app.song.tracks.flatMap((t) => t.clips.filter((c) => app.multi.has(c.id)).map((c) => [t, c]));
const undoToast = (text) => toast(text, { act: '되돌리기', run: () => travel(-1) });
/* 고른 조각을 트랙마다 하나로 잇는다. 사이에 안 고른 조각이 끼어 있으면 그 앞뒤를 따로 잇는다 */
function mergeSheet() {
  const s = app.song, runs = runsOf(s, app.multi), n = runs.reduce((k, r) => k + r.l.length, 0), gap = runs.some((r) => gapOf(r.l) > 48);
  if (!runs.length) { toast(app.multi.size > 1 ? '같은 트랙에서 나란히 있는 조각을 골라 주세요.' : '조각을 두 개 넘게 골라 주세요.'); return; }
  const join = async (tight) => {
    closeSheet(); if (app.playing) { Nat.stop(); stopped(); }
    const made = [];
    for (const r of runs) { const use = r.l.map((c) => Object.assign({}, c)); if (tight) closeGaps(use); const c = await joinClips(use); if (!c) return; made.push([r, c]); }
    for (const [r, c] of made) { r.t.clips = r.t.clips.filter((k) => !r.l.includes(k)); r.t.clips.push(c); r.t.clips.sort((x, y) => x.start - y.start); }
    const one = made.length === 1 && app.multi.size === n; app.multi = new Set(made.map((x) => x[1].id));
    if (one) { setMode(''); app.clip = made[0][1].id; app.sel = made[0][0].t.id; }
    commit(); if (!one) multiBar(); await runNeeds(); undoToast(n + '개를 ' + (made.length > 1 ? made.length + '개로' : '하나로') + ' 합쳤습니다.');
  };
  if (!gap) { join(false); return; }
  sheet('합치기', [h('div.list', null,
    rowBtn('merge', '이대로 합치기', '빈 곳은 조용하게', () => join(false)), rowBtn('arrow-left-to-line', '당겨서 합치기', '빈 곳 없이', () => join(true)),
    rowBtn('move-horizontal', '당기기만 하기', '합치지 않음', () => { closeSheet(); for (const r of runs) closeGaps(r.l); commit(); undoToast('빈 곳 없이 붙였습니다.'); })),
    runs.length > 1 ? h('p.note', null, '트랙마다 따로 합칩니다.') : null]);
}
/* 고른 조각을 한꺼번에 다듬는다 */
function moreSheet() {
  const l = pickedClips(), n = l.length; if (!n) return;
  sheet(n + '개 다듬기', h('div.list', null,
    runsOf(app.song, app.multi).length ? rowBtn('merge', '합치기', '', mergeSheet) : null,
    rowBtn('volume-2', '음량', '', () => {
      const base = l.map((x) => x[1].gain);
      sheet('음량', [slider('지금보다', { min: -24, max: 24, step: 0.5, value: 0, fmt: db, input: (v) => { l.forEach((x, i) => { x[1].gain = +Math.min(24, base[i] * Math.pow(10, v / 20)).toFixed(4); }); pushSoon(); redraw(); }, change: () => commit(1) })]);
    }),
    rowBtn('unfold-vertical', '크기 키우기', '저마다 알맞게', async () => {
      closeSheet(); let k = 0; for (const [t, c] of l) { const g = await fitGain(t, c); if (g && Math.abs(g / c.gain - 1) >= 0.02) { c.gain = g; k++; } }
      if (!k) { toast('더 키울 조각이 없습니다.'); return; } commit(); undoToast(k + '개의 크기를 맞췄습니다.');
    }),
    rowBtn('flip-horizontal-2', '거꾸로', '제자리에서', async () => { closeSheet(); const f = []; for (const [, c] of l) { const r = await flipFile(c); if (!r) return; f.push(r); } l.forEach((x, i) => flipTo(x[1], f[i])); commit(); await runNeeds(); undoToast(n + '개를 거꾸로 뒤집었습니다.'); }),
    rowBtn('move-horizontal', '조금씩 옮기기', '', () => shiftSheet(l))));
}
/* 곡 전체를 한 화면에 맞춘다. 한 번 더 누르면 보던 크기로 돌아간다 */
function fitAll() {
  const e = songEnd(app.song); if (!e) return; const w = Math.max(80, TL.w - TL.px - 20), z = clamp(e / w, 24, SR * 30);
  if (Math.abs(TL.fpp / z - 1) < 0.02 && app.zoom) { TL.fpp = app.zoom; app.zoom = 0; } else { app.zoom = TL.fpp; TL.fpp = z; if (!app.playing) app.pos = 0; }
  showTime(); redraw();
}
/* 트랙 화면 오른쪽 아래의 단추 셋 */
function corner() {
  const b = $('corner'), s = app.song; if (!s) return; b.hidden = !!(app.rec || app.mode || app.panel || app.tab !== 'track' || !$('mixer').hidden || !(songEnd(s) || app.copy));
  if (b.hidden) return; const k = (icon, label, run) => h('button', { html: ic(icon) + '<span>' + label + '</span>', onclick: run });
  b.replaceChildren(...[app.copy ? k('clipboard-paste', '붙이기', pasteHere) : null, k('select', '여러 개', () => startMulti(app.clip)), k('fit', '전체', fitAll)].filter(Boolean));
}
/* 끝을 끌어 정한 길이로 소리를 다시 만든다. 음 높이는 그대로 두고, 뒤에 있는 조각은 움직이지 않는다 */
async function stretchTo(t, c, v) {
  const s = app.song, q = s.srcs[c.src] || {}, o = stretchFrom(s, c), k = v.len / c.len;
  let f = o.src, off = o.off;
  if (Math.abs(v.len / o.len - 1) > 0.002) {
    const job = () => call('job', app.id, JSON.stringify({ type: 'stretch', src: o.src, from: o.off, len: o.len, speed: o.len / v.len, semis: 0, voice: false }));
    let r = null;
    // 음 하나쯤은 금방 끝나므로 기다리는 창을 띄우지 않는다
    if (o.len > SR * 20) r = await withProgress('길이를 맞추는 중', job);
    else { app.busy = true; try { r = await job(); } catch (e) { toast(e.message, { err: 1, ms: 5000 }); } finally { app.busy = false; } }
    TL.st = null; redraw();
    if (!r || app.song !== s || findClip(s, c.id)[1] !== c) return;
    f = r.file; off = 0; s.srcs[f] = { frames: r.frames, ch: r.ch, name: q.name || '', kind: q.kind || (q.drum ? 'file' : 'rec'), st: o };
    v.len = Math.min(v.len, r.frames);
  } else v.len = o.len;
  TL.st = null; c.src = f; c.off = off; c.start = v.start; c.len = v.len; c.fi = Math.round(c.fi * k); c.fo = Math.round(c.fo * k); freeze(c);
  settle(s, t, c); commit(); await runNeeds();
}

function gainSheet(t, c) {
  const to = (g) => g < 0.032 ? -30 : 20 * Math.log10(g);
  sheet('조각 음량', [slider('음량', { min: -30, max: 24, step: 0.5, value: to(c.gain), fmt: (v) => v <= -30 ? '무음' : db(v), input: (v) => { c.gain = v <= -30 ? 0 : +Math.pow(10, v / 20).toFixed(4); pushSoon(); redraw(); }, change: () => commit(1) }),
    h('button.btn.wide', { onclick: () => { c.gain = 1; commit(); gainSheet(t, c); } }, '처음 크기로')]);
}
/* 가장 큰 곳이 찢어지기 바로 전까지 오도록 키운다 */
async function fitGain(t, c) {
  let p = 0; try { p = await call('topLevel', app.id, procSteps(app.song, t, c.src).file, c.off, c.len); } catch (e) { /* 소리가 없는 것으로 본다 */ }
  return p > 0.0005 ? +Math.min(24, 0.89 / p).toFixed(4) : 0;
}
async function normalize(t, c) {
  const g = await fitGain(t, c); if (!g) { toast('소리가 없는 조각입니다.'); return; }
  if (Math.abs(g / c.gain - 1) < 0.02) { toast('이미 알맞게 커져 있습니다.'); return; }
  c.gain = g; commit(); toast('조각의 크기를 맞췄습니다. ' + db(20 * Math.log10(g)), { act: '되돌리기', run: () => travel(-1) });
}
/* l: [[트랙, 조각], ...] 을 같은 만큼 함께 옮긴다 */
function shiftSheet(l) {
  let ms = 10; const first = Math.min(...l.map((x) => x[1].start)), info = h('b.num'), at = () => Math.min(...l.map((x) => x[1].start)), show = () => { const d = (at() - first) / 48; info.textContent = l.length > 1 ? (d > 0 ? '+' : '') + Math.round(d) + 'ms' : (at() / SR).toFixed(3) + '초'; };
  const done = () => { if (app.song) { for (const [t, c] of l) if (t.clips.includes(c)) settle(app.song, t, c); commit(1); } };
  const go = (k) => { const d = Math.max(-at(), k * ms * 48); for (const x of l) x[1].start += d; if (!app.playing) app.pos = Math.max(0, app.pos + d); show(); pushSoon(); redraw(); clearTimeout(go.t); go.t = setTimeout(done, 500); };
  show();
  sheet('조금씩 옮기기', [h('div.field', null, h('span', null, '한 번에 옮길 만큼'), seg([[1, '1ms'], [10, '10ms'], [100, '0.1초']], ms, (v) => { ms = v; })),
    h('div.step', null, h('button.btn', { html: ic('arrow-left'), ariaLabel: '앞으로 옮기기', onclick: () => go(-1) }), info, h('button.btn.flip', { html: ic('arrow-left'), ariaLabel: '뒤로 옮기기', onclick: () => go(1) }))], () => { clearTimeout(go.t); done(); });
}
function fadeSheet(t, c) {
  const max = Math.min(10, Math.floor(c.len / SR * 10) / 10), s = (v) => v ? v.toFixed(1) + '초' : '안 함';
  sheet('서서히 커지고 작아지기', [
    slider('서서히 커지기', { min: 0, max, step: 0.1, value: c.fi / SR, fmt: s, input: (v) => { c.fi = Math.min(c.len - c.fo, Math.round(v * SR)); pushSoon(); redraw(); }, change: () => commit(1) }),
    slider('서서히 작아지기', { min: 0, max, step: 0.1, value: c.fo / SR, fmt: s, input: (v) => { c.fo = Math.min(c.len - c.fi, Math.round(v * SR)); pushSoon(); redraw(); }, change: () => commit(1) })]);
}
function repeatSheet(t, c) {
  const s = app.song, end = Math.max(...s.tracks.map((x) => x === t ? 0 : x.clips.reduce((m, k) => Math.max(m, clipEnd(k)), 0))), fill = Math.ceil((end - c.start) / c.len);
  const go = (n) => { closeSheet(); repeatClip(s, t, c, n, beatF()); commit(); toast('모두 ' + n + '번 이어지게 놓았습니다.', { act: '되돌리기', run: () => travel(-1) }); };
  sheet('되풀이', [h('p.note', null, '이 조각이 모두 몇 번 이어질지 고르세요.'), h('div.nums', null, [2, 3, 4, 8, 16].map((n) => h('button.btn', { onclick: () => go(n) }, n + '번'))),
    fill > 2 && fill <= 400 ? h('button.btn.wide', { onclick: () => go(fill) }, '다른 트랙이 끝날 때까지') : null]);
}

/* 조각의 소리를 새 파일로 만들어 바꿔 끼운다. 전의 소리는 남겨 두어 되돌릴 수 있다 */
async function remake(title, c, job) {
  if (app.playing) { Nat.stop(); stopped(); }
  const o = await withProgress(title, () => call('job', app.id, JSON.stringify(Object.assign({ src: c.src }, job)))); if (!o || !app.song) return null;
  const old = app.song.srcs[c.src] || {};
  app.song.srcs[o.file] = { frames: o.frames, ch: o.ch, name: old.name || '', kind: old.kind || (old.drum ? 'file' : 'rec') }; return o.file;
}
function fixSheet(t, c, type) {
  const s = app.song, breath = type === 'breath'; let mode = 0, amount = 0.7;
  const raw = s.srcs[c.src] && s.srcs[c.src].raw && s.srcs[s.srcs[c.src].raw] ? s.srcs[c.src].raw : '';
  sheet(breath ? '숨소리 줄이기' : '잡음 줄이기', [
    h('p.note', null, breath ? '음과 음 사이에 숨 쉬는 소리를 줄입니다. 음이 시작하고 끝나는 곳은 건드리지 않습니다.' : '이 조각에서 계속 나는 배경 소리를 줄입니다. 트랙 전체는 이펙트 편집에서 줄일 수 있습니다.'),
    breath ? null : h('div.field', null, h('span', null, '어떤 소리인가요'), seg([[0, '악기·노래'], [1, '사람 말소리']], mode, (v) => { mode = v; })),
    slider('세기', { min: 0.2, max: 1, step: 0.1, value: amount, fmt: pct, input: (v) => { amount = v; } }),
    h('button.btn.pri.lg.wide', { onclick: async () => {
      closeSheet(); const from = c.src, f = await remake(breath ? '숨소리를 줄이는 중' : '잡음을 줄이는 중', c, breath ? { type, amount } : { type, mode, amount }); if (!f) return;
      s.srcs[f].raw = from; c.src = f; commit(); await runNeeds(); listenClip(c); toast('다 됐습니다. 들어 보세요.', { act: '되돌리기', run: () => travel(-1) });
    } }, '적용'),
    raw ? h('button.btn.quiet.wide', { onclick: () => { c.src = raw; closeSheet(); commit(); runNeeds(); } }, '다듬기 전 소리로') : null]);
}
function listenClip(c) { if (app.rec) return; app.pos = c.start; startPlay(c.start); }
const flipFile = (c) => remake('거꾸로 뒤집는 중', c, { type: 'reverse', from: c.off, len: c.len });
function flipTo(c, f) { const o = c.fi; delete c.lo; delete c.hi; c.src = f; c.off = 0; c.len = app.song.srcs[f].frames; c.fi = c.fo; c.fo = o; }
async function reverseClip(t, c) {
  const f = await flipFile(c); if (!f) return;
  flipTo(c, f); commit(); await runNeeds();
  toast('거꾸로 뒤집었습니다.', { act: '되돌리기', run: () => travel(-1) });
}
function cutTo(c, front) {
  if (app.pos <= c.start + 480 || app.pos >= clipEnd(c) - 480) { toast('자를 곳을 흰 선에 맞춘 뒤 눌러 주세요.'); return; }
  if (front) trimStart(app.song, c, app.pos); else trimEnd(app.song, c, app.pos);
  closeSheet(); commit();
}
function cutSheet(t, c) {
  sheet('앞뒤 자르기', h('div.list', null,
    rowBtn('arrow-left-to-line', '흰 선 앞쪽 버리기', '', () => cutTo(c, true)), rowBtn('arrow-right-to-line', '흰 선 뒤쪽 버리기', '', () => cutTo(c, false)),
    rowBtn('crop', '앞뒤 빈 곳 자르기', '소리만 남김', () => {
      const pk = TL.peaks[c.src], r = pk && soundRange(pk, c.off, c.len); closeSheet();
      if (!r || (r[0] - c.off < 2400 && c.off + c.len - r[1] < 2400)) { toast('자를 만한 빈 곳이 없습니다.'); return; }
      const e = c.start + r[1] - c.off; trimStart(app.song, c, c.start + r[0] - c.off); trimEnd(app.song, c, e); commit();
      toast('앞뒤 빈 곳을 잘랐습니다.', { act: '되돌리기', run: () => travel(-1) });
    })));
}
/* 여러 조각을 한 파일로 이어 새 조각으로 돌려준다. 트랙의 이펙트는 그대로 걸려 있으므로 소리에는 넣지 않는다 */
async function joinClips(use) {
  const s = app.song, a = use[0].start, b = Math.max(...use.map(clipEnd));
  const state = 'M 1 0 0 0 0 0\nB ' + s.bpm + ' ' + s.beats + '\nT 1 1 0 0 0 1\n' + use.map((k) => 'C ' + dir + '/' + k.src + ' ' + [k.start, k.off, k.len, k.gain, Math.round(k.fi), Math.round(k.fo)].join(' ')).join('\n') + '\n';
  const f = await remake('조각을 합치는 중', use[0], { type: 'join', state, track: 1, from: a, to: b }); return f ? clipFor(s, f, a, 0, s.srcs[f].frames) : null;
}
function joinSheet(t, c) {
  const l = t.clips.slice().sort((a, b) => a.start - b.start), i = l.indexOf(c);
  if (l.length < 2) { toast('이 트랙에는 조각이 하나뿐입니다.'); return; }
  const go = async (use) => {
    closeSheet(); const n = await joinClips(use); if (!n) return;
    t.clips = t.clips.filter((k) => !use.includes(k)); t.clips.push(n); t.clips.sort((x, y) => x.start - y.start);
    app.clip = n.id; commit(); await runNeeds(); undoToast(use.length + '개를 하나로 합쳤습니다.');
  };
  sheet('조각 합치기', [h('div.list', null,
    i > 0 ? rowBtn('arrow-left-to-line', '바로 앞 조각과', '', () => go([l[i - 1], c])) : null, i < l.length - 1 ? rowBtn('arrow-right-to-line', '바로 뒤 조각과', '', () => go([c, l[i + 1]])) : null,
    l.length > 2 ? rowBtn('merge', '이 트랙의 조각 모두', l.length + '개', () => go(l)) : null), h('p.note', null, '떨어져 있던 사이는 조용한 채로 이어집니다.')]);
}

/* 여러 번 녹음한 것 가운데 고르기. 누르면 바로 바뀌고 들려준다 */
function takeSheet() {
  const [t, c] = clipNow(), g = takeGroup(t, c); if (!g) return;
  const len = (k) => { const l = k === g.cur ? t.clips.filter((x) => x.tk === g.id) : g.list[k].clips; return mmss(l.reduce((n, x) => n + x.len, 0)); };
  sheet('다른 녹음 고르기', [h('div.list', null, g.list.map((x, k) => h('div.irr', null,
    h('button.one' + (k === g.cur ? '.on' : ''), { onclick: async () => { const n = pickTake(app.song, t, g, k); if (n) { app.clip = n.id; commit(); takeSheet(); await runNeeds(); } const f = clipNow()[1]; if (f) listenClip(f); } }, x.n + '번째 녹음 · ' + len(k)),
    k === g.cur ? h('i', { html: ic('check') }) : h('button.ibtn', { html: ic('trash-2'), ariaLabel: x.n + '번째 녹음 지우기', onclick: () => { dropTake(t, g, k); commit(); if (takeGroup(t, clipNow()[1])) takeSheet(); else closeSheet(); toast('녹음 하나를 지웠습니다.', { act: '되돌리기', run: () => { closeSheet(); travel(-1); } }); } })))),
  h('p.note', null, '누르면 그 녹음으로 바뀌고 바로 들립니다. 같은 자리에 다시 녹음하면 여기에 쌓입니다.')]);
}

/* 곡 표시: 1절, 후렴처럼 이름을 달고 눌러서 간다 */
function sizeRuler() { const s = app.song, n = s && s.marks.length ? RH + 24 : RH, ch = n !== RULER; RULER = n; $('headsWrap').style.top = RULER + 'px'; if (ch && s) tlResize(); }
/* 반주에서 전주와 절을 찾아 표시를 단다. hand 는 사람이 눌렀을 때 */
const AUTO_MARK = /^(전주|후주|\d+절)$/;
async function findVerses(c, hand) {
  const id = app.id; let r = null;
  if (hand) toast('절을 찾는 중입니다.', { ms: 20000 });
  try { r = await call('verses', id, c.src); } catch (e) { /* 못 찾은 것으로 본다 */ }
  // 그 사이 녹음을 시작했으면 끝난 뒤에 단다
  while (app.song && app.id === id && (app.rec || app.busy)) await new Promise((z) => setTimeout(z, 500));
  const s = app.song, k = s && app.id === id && findClip(s, c.id)[1]; if (!k || !hand && s.marks.length) return;
  const l = hand || r && r.bounds.length > 2 ? versesToMarks(r, k) : [];
  if (!l.length) { if (hand) toast('되풀이되는 절을 찾지 못했습니다.'); return; }
  s.marks = s.marks.filter((m) => !AUTO_MARK.test(m.name)).concat(l).sort((a, b) => a.t - b.t); commit();
  undoToast(l.some((m) => m.name === '전주') ? '전주와 절을 표시했습니다.' : '절을 표시했습니다.');
}
/* 절을 찾을 소리: 불러온 음악 가운데 가장 긴 것 */
function backing(s) { let b = null; for (const t of s.tracks) if (trackKind(s, t) === 'file') for (const c of t.clips) if (c.len > SR * 30 && (!b || c.len > b.len)) b = c; return b; }
function markSheet() {
  const s = app.song, at = app.pos, put = (name) => { const o = s.marks.find((m) => Math.abs(m.t - at) < 4800); if (o) o.name = name; else s.marks.push({ t: Math.round(at), name }); s.marks.sort((a, b) => a.t - b.t); commit(); renderHint(); markSheet(); };
  sheet('곡 표시', [
    h('div.field', null, h('span', null, '지금 자리 ' + mmss(at, true) + ' 에 달 이름'), h('div.wrap', null, ['전주', '1절', '후렴', '2절', '간주', '끝'].map((n) => h('button.chip', { onclick: () => put(n) }, n)), h('button.chip', { onclick: async () => { const n = await ask('표시 이름', ''); if (n) put(n.slice(0, 12)); } }, '직접 쓰기'))),
    backing(s) ? h('div.list', null, rowBtn('list-music', '절 자동으로 찾기', '반주를 듣고', () => { closeSheet(); findVerses(backing(s), true); })) : null,
    s.marks.length ? h('div.list', null, s.marks.map((m) => h('div.irr', null, h('button.one', { onclick: () => { closeSheet(); setPos(m.t); } }, m.name + ' · ' + mmss(m.t, true)),
      h('button.ibtn', { html: ic('pencil'), ariaLabel: m.name + ' 이름 바꾸기', onclick: async () => { const n = await ask('표시 이름', m.name); if (n) { m.name = n.slice(0, 12); commit(); markSheet(); } } }),
      h('button.ibtn', { html: ic('trash-2'), ariaLabel: m.name + ' 지우기', onclick: () => { s.marks.splice(s.marks.indexOf(m), 1); commit(); renderHint(); markSheet(); } })))) : h('p.note', null, '표시를 달면 눈금 아래에 이름이 보이고, 누르면 그 자리로 갑니다.')]);
}
