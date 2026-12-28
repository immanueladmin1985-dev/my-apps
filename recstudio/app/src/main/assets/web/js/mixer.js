'use strict';
/* 왼쪽에서 열리는 믹서 */
const cur = () => track(app.song, app.sel) || app.song.tracks[0];
const gainDb = (v) => v < 0.005 ? '무음' : (v >= 1.0005 ? '+' : '') + (20 * Math.log10(v)).toFixed(1) + 'dB';

function toggleMixer(on) {
  const m = $('mixer'), show = on == null ? m.hidden : on;
  if (show) { closePanel(); setTab('track'); selectClip(0); setMode(''); renderMixer(); }
  m.hidden = !show; corner(); $('mixBtn').classList.toggle('on', show);
}

/* 좌우 위치를 정하는 동그란 손잡이. 옆이나 위아래로 밀고, 두 번 누르면 가운데로 */
function knob(value, name, input, change) {
  let v = value, st = null, tap = 0;
  const el = h('button.knob', { ariaLabel: name + ' 좌우 위치', role: 'slider' }, h('i'));
  const show = () => { el.style.setProperty('--a', v * 135 + 'deg'); el.setAttribute('aria-valuetext', Math.abs(v) < 0.03 ? '가운데' : (v < 0 ? '왼쪽 ' : '오른쪽 ') + Math.round(Math.abs(v) * 100)); };
  el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); st = { x: e.clientX, y: e.clientY, v }; const n = performance.now(); if (n - tap < 350) { v = 0; show(); input(v); change(); st = null; } tap = n; };
  el.onpointermove = (e) => { if (!st) return; const d = e.clientX - st.x - (e.clientY - st.y); if (Math.abs(d) > 4) st.m = 1; if (!st.m) return; tap = 0; v = clamp(st.v + d / 90, -1, 1); if (Math.abs(v) < 0.06) v = 0; show(); input(v); };
  el.onpointerup = el.onpointercancel = () => { if (st && st.m) change(); st = null; };
  show(); return el;
}
function bareRange(o) {
  const r = h('input.range', { type: 'range', min: o.min, max: o.max, step: o.step, value: o.value, ariaLabel: o.label });
  const show = () => r.style.setProperty('--p', (r.value - o.min) / (o.max - o.min) * 100 + '%');
  r.oninput = () => { show(); o.input(+r.value); }; r.onchange = () => o.change(); show(); return r;
}

function renderMixer() {
  const s = app.song, m = s.master, box = $('mixer'), y = box.scrollTop;
  const cards = s.tracks.map((t, i) => {
    const db = h('small.num', null, gainDb(t.vol));
    return h('div.mx' + (t.id === app.sel ? '.on' : ''), { style: '--tc:' + TRACK_COLORS[t.color] }, h('img', { src: trackImg(t), alt: '', draggable: false }),
      h('div.mx1', null,
        h('button.mxn', { onclick: () => { selectTrack(t.id); renderMixer(); } }, h('b', null, String(i + 1)), h('span.one', null, t.name)),
        h('button.mchip' + (t.chain.some((x) => x.on) ? '.on' : ''), { onclick: () => { selectTrack(t.id); openFx(); } }, '이펙트'),
        h('button.mchip' + (t.mute ? '.on' : ''), { ariaLabel: t.name + ' 끄기', ariaPressed: t.mute, onclick: () => { t.mute = !t.mute; commit(); } }, '끄기'),
        h('button.mchip' + (t.solo ? '.on' : ''), { ariaLabel: t.name + ' 혼자 듣기', ariaPressed: t.solo, onclick: () => { t.solo = !t.solo; commit(); } }, '혼자'),
        h('button.mmenu', { html: ic('ellipsis-vertical'), ariaLabel: t.name + ' 메뉴', onclick: () => { app.sel = t.id; renderHeads(); trackSheet(); } })),
      h('div.mx2', null,
        h('div.mxv', null, bareRange({ min: 0, max: 1.5, step: 0.01, value: t.vol, label: t.name + ' 음량', input: (v) => { t.vol = Math.abs(v - 1) < 0.02 ? 1 : v; db.textContent = gainDb(t.vol); pushSoon(); }, change: () => commit(1) }), h('div.mt.hz', { 'data-id': t.id }, h('i'))),
        db, h('span', null, '좌'), knob(t.pan, t.name, (v) => { t.pan = v; pushSoon(); }, () => commit(1)), h('span', null, '우')));
  });
  const mdb = h('small.num', null, gainDb(m.vol));
  box.replaceChildren(...cards,
    h('button.mrow', { onclick: addSheet }, h('i', { html: ic('plus') }), h('span.one', null, '트랙 추가')),
    h('button.mrow', { onclick: autoLevel }, h('i', { html: ic('wand-sparkles') }), h('span.one', null, '자동으로 음량 맞추기'), h('i', { html: ic('chevron-right') })),
    h('button.mrow', { onclick: masterSheet }, h('i', { html: ic('sliders-vertical') }), h('span.one', null, '전체 소리 다듬기'), h('small', null, m.preset), h('i', { html: ic('chevron-right') })),
    h('div.mrow', null, h('i', { html: ic('volume-2') }), h('div.mxv', null, bareRange({ min: 0, max: 1.5, step: 0.01, value: m.vol, label: '전체 음량', input: (v) => { m.vol = Math.abs(v - 1) < 0.02 ? 1 : v; mdb.textContent = gainDb(m.vol); pushSoon(); }, change: () => commit(1) }), h('div.mt.hz', null, h('i', { id: 'mlvl' }))), mdb));
  box.scrollTop = y;
  const all = [...box.querySelectorAll('.mx')];
  all.forEach((el) => dragSort(el.querySelector('img'), el, () => all, () => box, (i, j) => { const t = s.tracks[i]; if (app.song !== s) return; s.tracks.splice(i, 1); s.tracks.splice(j, 0, t); app.sel = t.id; commit(); }));
  if (all.length > 1) tip('order', '트랙 그림을 꾹 누른 채 끌면 순서가 바뀝니다.');
}

function masterSheet() {
  const m = app.song.master;
  sheet('전체 소리 다듬기', [
    h('div.mgrid', null, MASTERS.map(([n, , d]) => h('button' + (m.preset === n ? '.on' : ''), { onclick: () => { m.preset = n; commit(); masterSheet(); if (!app.playing && !app.rec && songEnd(app.song)) startPlay(); } }, h('b', null, n), h('small', null, d)))),
    m.preset !== '그대로' ? slider('세기', { min: 0.2, max: 1.5, step: 0.05, value: m.amount, fmt: pct, input: (v) => { m.amount = v; pushSoon(); }, change: () => commit(1) }) : null,
    slider('전체 음량', { min: 0, max: 1.5, step: 0.01, value: m.vol, fmt: gainDb, input: (v) => { m.vol = v; pushSoon(); }, change: () => commit() }),
  ]);
}

/* 트랙마다 귀에 들리는 크기를 재어 서로 어울리게 맞춘다. 녹음한 첫 트랙이 가장 앞에 나온다 */
async function autoLevel() {
  const s = app.song, ts = s.tracks.filter((t) => t.clips.length && !t.mute);
  if (!ts.length) { toast('아직 소리가 없습니다. 녹음하거나 파일을 불러온 뒤 눌러 주세요.'); return; }
  if (app.playing) { Nat.stop(); stopped(); }
  const L = await withProgress('트랙마다 크기를 재는 중', () => call('loudness', stateText(s, dir, null, irDir), ts.map((t) => t.id).join(',')));
  if (!L) return;
  const recs = ts.filter((t) => trackKind(s, t) === 'rec'); let n = 0;
  const want = ts.map((t) => { const k = trackKind(s, t); return k === 'rec' ? (t === recs[0] ? -18 : -21) : k === 'drum' ? -23 : recs.length ? -21.5 : -18; });
  ts.forEach((t, i) => {
    if (!(L[i] > -65)) return;
    let v = Math.pow(10, (want[i] - L[i]) / 20);
    // 너무 작게 녹음된 소리는 조각의 음량까지 올린다
    if (v > 1.4) { const up = Math.min(v / 1.2, 3 / Math.max(...t.clips.map((c) => c.gain))); if (up > 1) { t.clips.forEach((c) => { c.gain = +(c.gain * up).toFixed(3); }); v /= up; } }
    t.vol = clamp(+v.toFixed(3), 0.05, 1.5); n++;
  });
  commit();
  toast(n ? '트랙 ' + n + '개의 음량을 맞췄습니다.' : '소리가 너무 작아 재지 못했습니다.', n ? { act: '되돌리기', run: () => travel(-1) } : {});
}
