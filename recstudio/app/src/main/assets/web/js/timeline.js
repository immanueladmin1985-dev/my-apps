'use strict';
/* 트랙과 소리 조각을 그리고, 손가락으로 옮기고 자르게 한다.
   재생 위치를 나타내는 흰 줄은 늘 같은 자리에 있고, 그 아래로 트랙이 지나간다 */
const RH = 40, HEAD = 52;
/* 트랙 한 줄의 높이. 눕힌 화면에서는 셋쯤 보이게 줄인다 (tlResize) */
let ROW = 84;
// 눈금자의 높이. 곡에 표시를 달면 표시가 들어갈 만큼 늘어난다
let RULER = RH;
const TL = {
  // 흰 줄의 가로 자리
  px: 158, sy: 0,
  // 화면 1px 이 나타내는 프레임 수
  fpp: SR / 40,
  peaks: {}, loading: {}, w: 0, h: 0, dirty: true, spin: 0,
};
let cv, cx;

function tlInit() {
  cv = $('tl'); cx = cv.getContext('2d');
  new ResizeObserver(tlResize).observe($('stage'));
  tlTouch();
  const draw = () => { if (TL.dirty && app.song) { TL.dirty = false; tlDraw(); } requestAnimationFrame(draw); };
  requestAnimationFrame(draw);
}
function tlResize() {
  const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  if (!r.width) return;
  // 눕히면 트랙 이름 자리만 남기고 왼쪽으로 당겨, 앞으로 올 소리가 넓게 보이게 한다
  TL.w = r.width; TL.h = r.height; TL.px = r.width > r.height * 1.3 ? 268 : Math.round(Math.min(400, r.width * 0.44));
  const row = r.width > r.height * 1.3 ? clamp(Math.floor((r.height - RULER) / 3), 68, 84) : 84;
  if (row !== ROW) { ROW = row; document.documentElement.style.setProperty('--row', ROW + 'px'); if (app.song) { renderHeads(); renderHint(); } }
  cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
  cx.setTransform(d, 0, 0, d, 0, 0);
  tlMove(0, 0);
}
function redraw() { TL.dirty = true; }
const xOf = (f) => (f - app.pos) / TL.fpp + TL.px;
const fOf = (x) => app.pos + (x - TL.px) * TL.fpp;
const rowY = (i) => RULER + i * ROW - TL.sy;
const beatF = () => 60 * SR / app.song.bpm;

/* 옆으로 밀면 재생 위치가 바뀌고, 위아래로 밀면 트랙이 넘어간다 */
function tlMove(dx, dy) {
  if (!app.song) return;
  if (dx) { app.pos = clamp(app.pos + dx * TL.fpp, 0, Math.max(songEnd(app.song), 0) + SR * 60); showTime(); }
  TL.sy = clamp(TL.sy + dy, 0, Math.max(0, app.song.tracks.length * ROW + 80 - (TL.h - RULER)));
  $('heads').style.transform = 'translateY(' + -TL.sy + 'px)';
  redraw();
}
/* 눈금 한 칸의 크기(박 단위). 넓게 볼수록 마디로, 가까이 볼수록 32분의 1까지 잘게 나눈다 */
function gridBeats(min) { const pb = beatF() / TL.fpp; for (const g of [0.125, 0.25, 0.5, 1]) if (pb * g >= min) return g; return app.song.beats; }
function loadPeaks(file) {
  if (TL.peaks[file] || TL.loading[file]) return;
  TL.loading[file] = 1;
  call('peaks', app.id, file).then((b) => { TL.peaks[file] = bytesOf(b); redraw(); }).catch(() => {}).finally(() => delete TL.loading[file]);
}

/* z: 늘리는 중인 조각을 그릴 때, 화면 1프레임이 소리의 몇 프레임인지 */
function wave(pk, fromF, x0, x1, y, hh, gain, z = 1) {
  // 피크는 1초에 100칸. 한 픽셀에 여러 칸이면 가장 큰 값을 쓴다
  const mid = y + hh / 2, per = TL.fpp * z / 480;
  cx.beginPath();
  const step = 2;
  for (let x = Math.floor(x0); x < x1; x += step) {
    let i = (fromF + (x - x0) * TL.fpp * z) / 480, e = i + per * step, m = 0;
    i = Math.max(0, i | 0); e = Math.min(pk.length, Math.max(i + 1, e | 0));
    for (; i < e; i++) if (pk[i] > m) m = pk[i];
    const a = Math.max(0.5, Math.min(1, m / 255 * Math.sqrt(gain)) * hh / 2);
    cx.rect(x, mid - a, step - 0.5, a * 2);
  }
  cx.fill();
}
function rr(x, y, w, hh, r) { cx.beginPath(); cx.roundRect(x, y, w, hh, Math.min(r, w / 2, hh / 2)); }

function tlDraw() {
  const s = app.song, W = TL.w, H = TL.h, bf = beatF(), bar = bf * s.beats, pb = bf / TL.fpp;
  cx.clearRect(0, 0, W, H);
  // 너무 촘촘하면 마디를 건너뛴다
  let every = 1; while (bar * every / TL.fpp < 40) every *= 2;
  const f0 = Math.max(0, fOf(0)), f1 = fOf(W), b0 = Math.floor(f0 / bar), b1 = Math.ceil(f1 / bar);
  cx.textBaseline = 'middle';
  s.tracks.forEach((t, i) => {
    const y = rowY(i);
    if (t.id === app.sel) { cx.globalAlpha = 0.13; cx.fillStyle = TRACK_COLORS[t.color]; cx.fillRect(0, y, W, ROW - 1); cx.globalAlpha = 1; }
    cx.fillStyle = '#232323'; cx.fillRect(0, y + ROW - 1, W, 1);
  });
  // 세로줄: 마디, 박, 더 잘게
  const g = every > 1 ? 0 : gridBeats(12), rows = Math.min(H, rowY(s.tracks.length));
  for (let b = b0; b <= b1; b++) {
    if (b % every === 0) { cx.fillStyle = '#333'; cx.fillRect(xOf(b * bar), RULER, 1, rows - RULER); }
    if (g && g < s.beats) for (let k = g; k < s.beats; k += g) { cx.fillStyle = k % 1 ? '#191919' : '#242424'; cx.fillRect(xOf(b * bar + k * bf), RULER, 1, rows - RULER); }
  }
  cx.save(); cx.beginPath(); cx.rect(0, RULER, W, H - RULER); cx.clip();
  s.tracks.forEach((t, i) => {
    const y = rowY(i); if (y > H || y + ROW < RULER) return;
    const col = TRACK_COLORS[t.color], quiet = t.mute || (s.tracks.some((q) => q.solo) && !t.solo);
    // 고른 조각은 맨 위에 그려, 옆 조각이 손잡이를 가리지 않게 한다
    const st = t.clips.find((c) => c.id === app.clip);
    for (const c of t.clips) if (c !== st) drawClip(s, t, c, y, col, quiet);
    if (st) drawClip(s, t, st, y, col, quiet);
    if (app.paste && app.paste.t === t.id) { cx.save(); cx.setLineDash([6, 5]); cx.lineWidth = 2; cx.strokeStyle = '#f2f2f0'; const w = Math.max(6, app.paste.len / TL.fpp); rr(xOf(app.paste.at) + 1, y + 5, w - 2, ROW - 11, 5); cx.stroke(); cx.restore(); }
    drawName(t, y, col);
    if (app.mode === 'auto' && app.sel === t.id) drawAutos(t, y);
  });
  if (app.rec) {
    const i = s.tracks.findIndex((t) => t.id === app.rec.track), y = rowY(i), a = app.rec.a >= 0 ? app.rec.a : app.rec.from, x0 = xOf(a), x1 = xOf(Math.max(a, app.pos));
    cx.fillStyle = '#5a1f1a'; rr(x0, y + 4, Math.max(2, x1 - x0), ROW - 9, 6); cx.fill();
    cx.fillStyle = '#ff8b80'; const v0 = Math.max(0, x0); wave(app.rec.peaks, app.rec.countIn + app.rec.lat + (a - app.rec.from) + (v0 - x0) * TL.fpp, v0, x1, y + 4, ROW - 9, 1);
  }
  cx.restore();
  drawRuler(s, W, H, bf, bar, pb, every, b0, b1);
  // 흰 줄
  cx.fillStyle = app.rec ? '#ff5a4d' : '#f2f2f0'; cx.fillRect(TL.px - 1, RH - 4, 2, H);
  cx.beginPath(); cx.arc(TL.px, RH - 4, 5, 0, 7); cx.fill();
  placeTools();
}
function drawRuler(s, W, H, bf, bar, pb, every, b0, b1) {
  cx.fillStyle = '#111'; cx.fillRect(0, 0, W, RH);
  if (app.range) {
    const a = xOf(app.range.a), b = xOf(app.range.b);
    cx.fillStyle = 'rgba(242,169,59,.12)'; cx.fillRect(a, RH, b - a, H);
    cx.fillStyle = 'rgba(242,169,59,.4)'; cx.fillRect(a, 0, b - a, RH - 1);
  }
  const g = gridBeats(3.6);
  for (let b = b0 - (b0 % every); b <= b1; b += every) {
    const x = xOf(b * bar);
    cx.fillStyle = '#8d8d88'; cx.fillRect(x, 6, 1, RH - 7);
    cx.font = '600 14px "Pretendard Variable", sans-serif'; cx.fillStyle = '#d6d6d2'; cx.fillText(String(b + 1), x + 5, 13);
    if (every > 1) { cx.fillStyle = '#5e5e5a'; for (let k = 1; k < every; k++) cx.fillRect(xOf((b + k) * bar), RH - 9, 1, 8); continue; }
    for (let k = g; k < s.beats; k += g) {
      const hh = k % 1 === 0 ? 11 : k % 0.5 === 0 ? 8 : k % 0.25 === 0 ? 6 : 4, xx = xOf(b * bar + k * bf);
      cx.fillStyle = k % 1 === 0 ? '#a8a8a3' : '#5e5e5a'; cx.fillRect(xx, RH - 1 - hh, 1, hh);
      // 넓게 펼치면 박마다 번호도 붙인다 (2마디 3박 = 2.3)
      if (k % 1 === 0 && pb > 52) { cx.font = '12px "Pretendard Variable", sans-serif'; cx.fillStyle = '#74746f'; cx.fillText(b + 1 + '.' + (k + 1), xx + 5, 14); }
    }
  }
  cx.fillStyle = '#343434'; cx.fillRect(0, RH - 1, W, 1);
  if (app.range) for (const f of [app.range.a, app.range.b]) { const x = xOf(f); cx.fillStyle = '#f2a93b'; rr(x - 6, 2, 12, RH - 5, 4); cx.fill(); cx.fillStyle = '#1b1b1a'; cx.fillRect(x - 1.5, 12, 1, 14); cx.fillRect(x + 1.5, 12, 1, 14); }
  if (RULER > RH) {
    cx.fillStyle = '#111'; cx.fillRect(0, RH, W, RULER - RH); cx.fillStyle = '#343434'; cx.fillRect(0, RULER - 1, W, 1);
    cx.font = '600 12px "Pretendard Variable", sans-serif';
    for (const m of s.marks) {
      const x = xOf(m.t); m._w = cx.measureText(m.name).width + 14; if (x + m._w < 0 || x > W) continue;
      cx.fillStyle = '#f2f2f0'; cx.beginPath(); cx.roundRect(x, RH + 3, m._w, 18, [0, 6, 6, 0]); cx.fill(); cx.fillRect(x, RH, 1.5, RULER - RH);
      cx.fillStyle = '#1b1b1a'; cx.fillText(m.name, x + 7, RH + 12.5);
    }
  }
}
/* 트랙 이름과 이펙트 단추는 곡의 맨 앞에 붙어 함께 지나간다 */
function drawName(t, y, col) {
  const x = xOf(0) - (TL.px - HEAD) + 8, w = TL.px - HEAD - 20;
  if (x + w < HEAD) return;
  cx.font = '600 14px "Pretendard Variable", sans-serif'; cx.fillStyle = col;
  let n = t.name; if (cx.measureText(n).width > w) { while (n.length > 1 && cx.measureText(n + '…').width > w) n = n.slice(0, -1); n += '…'; }
  const m = ROW < 78 ? 5 : 0; cx.fillText(n, x, y + 24 - m);
  const lb = t.chain.length && t.preset ? t.preset : '이펙트'; cx.font = '600 12px "Pretendard Variable", sans-serif';
  let q = lb; while (q.length > 1 && cx.measureText(q).width > w - 20) q = q.slice(0, -1);
  const cw = cx.measureText(q).width + 20; t._cw = cw;
  cx.fillStyle = t.chain.length ? '#4a4a46' : '#2f2f2f'; rr(x, y + 40 - m * 1.6, cw, 28, 14); cx.fill();
  cx.fillStyle = '#f2f2f0'; cx.fillText(q, x + 10, y + 54.5 - m * 1.6);
}
function drawClip(s, t, c, y, col, quiet) {
  // 끌어서 늘리는 중이면 놓일 모양으로 미리 그린다
  const st = TL.st && TL.st.id === c.id ? TL.st : null, z = st ? c.len / st.len : 1;
  if (st) c = Object.assign({}, c, { start: st.start, len: st.len, fi: c.fi / z, fo: c.fo / z });
  const x0 = xOf(c.start), x1 = xOf(clipEnd(c)), yy = y + 4, hh = ROW - 9;
  if (x1 < -4 || x0 > TL.w + 4) return;
  const on = app.clip === c.id, w = Math.max(3, x1 - x0);
  cx.save();
  if (st) { rr(x0, yy, w, hh, 6); cx.fillStyle = '#0c0c0c'; cx.fill(); }
  cx.globalAlpha = quiet ? 0.35 : 1;
  rr(x0, yy, w, hh, 6); cx.fillStyle = col; cx.globalAlpha *= on ? 0.42 : 0.24; cx.fill();
  cx.globalAlpha = quiet ? 0.35 : 1;
  cx.save(); rr(x0, yy, w, hh, 6); cx.clip();
  const pk = TL.peaks[c.src];
  if (pk) { const a = Math.max(x0, -2), b = Math.min(x1, TL.w + 2); cx.fillStyle = col; wave(pk, c.off + (a - x0) * TL.fpp * z, a, b, yy + 2, hh - 4, c.gain, z); } else loadPeaks(c.src);
  // 서서히 커지고 작아지는 곳
  cx.fillStyle = 'rgba(12,12,12,.6)';
  if (c.fi > 960) { const f = c.fi / TL.fpp; cx.beginPath(); cx.moveTo(x0, yy); cx.lineTo(x0 + f, yy); cx.lineTo(x0, yy + hh); cx.fill(); }
  if (c.fo > 960) { const f = c.fo / TL.fpp; cx.beginPath(); cx.moveTo(x1, yy); cx.lineTo(x1 - f, yy); cx.lineTo(x1, yy + hh); cx.fill(); }
  cx.restore();
  const g = takeGroup(t, c), sm = on && app.mode === 'stretch';
  if (g && w > 54 && !sm) {
    // 여러 번 녹음한 곳: 몇 번째 녹음을 듣고 있는지
    const tx = (g.cur + 1) + ' / ' + g.list.length; cx.font = '600 12px "Pretendard Variable", sans-serif'; const tw = cx.measureText(tx).width + 12;
    cx.fillStyle = 'rgba(12,12,12,.7)'; rr(x0 + 6, yy + 5, tw, 18, 9); cx.fill(); cx.fillStyle = '#f2f2f0'; cx.fillText(tx, x0 + 12, yy + 14.5);
  }
  if (on) {
    cx.lineWidth = 2; cx.strokeStyle = '#f2f2f0'; rr(x0 + 1, yy + 1, w - 2, hh - 2, 5); cx.stroke();
    cx.fillStyle = sm ? '#f2a93b' : '#f2f2f0';
    for (const x of [x0, x1]) { cx.beginPath(); cx.arc(x, yy + hh / 2, sm ? 13 : 9, 0, 7); cx.fill(); }
    if (sm) {
      // 늘리는 손잡이에는 양쪽 화살표를, 조각에는 처음 길이의 몇 배인지 적는다
      cx.lineWidth = 2; cx.strokeStyle = '#141414'; cx.lineCap = cx.lineJoin = 'round'; const m = yy + hh / 2;
      for (const x of [x0, x1]) { cx.beginPath(); cx.moveTo(x - 4, m - 4); cx.lineTo(x - 8, m); cx.lineTo(x - 4, m + 4); cx.moveTo(x + 4, m - 4); cx.lineTo(x + 8, m); cx.lineTo(x + 4, m + 4); cx.stroke(); }
      const tx = Math.round((st ? st.len / st.org : c.len / stretchFrom(s, c).len) * 100) + '%'; cx.font = '600 12px "Pretendard Variable", sans-serif'; const tw = cx.measureText(tx).width + 12, bx = (x0 + x1 - tw) / 2;
      cx.fillStyle = 'rgba(12,12,12,.8)'; rr(bx, yy + 4, tw, 18, 9); cx.fill(); cx.fillStyle = '#f2f2f0'; cx.fillText(tx, bx + 6, yy + 13.5);
    }
  }
  cx.restore();
}
const autoY = (v, y) => y + 10 + (1 - v / 1.5) * (ROW - 21);
function drawAutos(t, y) {
  cx.strokeStyle = '#f2f2f0'; cx.lineWidth = 2; cx.beginPath();
  const a = t.autos;
  cx.moveTo(0, autoY(a.length ? a[0].v : 1, y));
  for (const p of a) cx.lineTo(xOf(p.t), autoY(p.v, y));
  cx.lineTo(TL.w, autoY(a.length ? a[a.length - 1].v : 1, y)); cx.stroke();
  for (const p of a) { cx.beginPath(); cx.arc(xOf(p.t), autoY(p.v, y), 7, 0, 7); cx.fillStyle = '#f2a93b'; cx.fill(); }
}

/* 조각 끝, 재생 위치, 박자에 붙인다 */
function snap(f, skip, noPos) {
  const s = app.song, near = 9 * TL.fpp; let best = f, d = near;
  const tryAt = (v) => { const e = Math.abs(v - f); if (e < d) { d = e; best = v; } };
  tryAt(0); if (!noPos) tryAt(app.pos);
  for (const t of s.tracks) for (const c of t.clips) if (c.id !== skip) { tryAt(c.start); tryAt(clipEnd(c)); }
  if (app.set.snap) { const b = beatF() * gridBeats(12); tryAt(Math.round(f / b) * b); }
  return Math.round(best);
}

function hitTest(x, y) {
  const s = app.song;
  if (y < RULER && y > RH) { const m = s.marks.slice().reverse().find((q) => x >= xOf(q.t) - 6 && x <= xOf(q.t) + (q._w || 30) + 6); if (m) return { k: 'mark', m }; }
  if (y < RULER) {
    if (app.range) { const a = xOf(app.range.a), b = xOf(app.range.b); if (Math.abs(x - b) < 24 && Math.abs(x - b) <= Math.abs(x - a)) return { k: 'rb' }; if (Math.abs(x - a) < 24) return { k: 'ra' }; }
    return { k: 'ruler' };
  }
  const i = Math.floor((y - RULER + TL.sy) / ROW), t = s.tracks[i];
  if (!t) return { k: 'none' };
  const f = fOf(x), yy = rowY(i) + 4, nx = xOf(0) - (TL.px - HEAD) + 8;
  if (x < xOf(0) - 6 && app.mode !== 'auto') return x < nx + (t._cw || 60) + 8 && y - yy > 30 ? { k: 'fxbtn', t } : { k: 'name', t };
  if (app.mode === 'auto' && t.id === app.sel) {
    const p = t.autos.find((q) => Math.hypot(xOf(q.t) - x, autoY(q.v, rowY(i)) - y) < 22);
    return { k: 'auto', t, p, y0: rowY(i) };
  }
  const sel = t.clips.find((c) => c.id === app.clip);
  if (sel) {
    const x0 = xOf(sel.start), x1 = xOf(clipEnd(sel));
    const sm = app.mode === 'stretch', g = Math.min(sm ? 30 : 20, (x1 - x0) / 3), o = sm ? 26 : 16;
    if (x > x0 - o && x < x0 + g) return { k: 'l', t, c: sel };
    if (x < x1 + o && x > x1 - g) return { k: 'r', t, c: sel };
  }
  const c = t.clips.find((q) => f >= q.start && f < clipEnd(q)) || t.clips.find((q) => Math.abs(xOf((q.start + clipEnd(q)) / 2) - x) < 12 && q.len / TL.fpp < 24);
  return c ? { k: 'clip', t, c } : { k: 'row', t };
}

function tlTouch() {
  const pts = new Map(); let g = null, vel = 0, last = 0, resume = false, edge = 0, press = 0;
  const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  /* 듣는 중에 만지면 잠깐 멈췄다가, 손을 떼면 그 자리에서 이어 준다 */
  const hold = () => { if (app.playing && !app.rec) { resume = true; Nat.stop(); app.playing = false; } };
  const rest = () => {
    if (!resume && app.set.snap && !app.rec && !app.playing) { const f = snap(app.pos, 0, true); if (Math.abs(f - app.pos) < 8 * TL.fpp) { app.pos = f; showTime(); redraw(); } }
    app.pos = Math.round(app.pos);
    if (resume) { resume = false; startPlay(app.pos); }
  };
  const drag = (x, y) => {
    const c = g.hit.c, f = fOf(x), kind = g.k;
    if (kind === 'ra' || kind === 'rb') {
      const v = Math.max(0, snap(f)), r = app.range;
      if (kind === 'ra') r.a = Math.min(v, r.b - 4800); else r.b = Math.max(v, r.a + 4800);
    } else if (kind === 'auto') {
      const v = clamp(1.5 * (1 - (y - g.hit.y0 - 10) / (ROW - 21)), 0, 1.5), t = g.hit.t;
      if (!g.hit.p) { g.hit.p = { t: Math.max(0, Math.round(fOf(g.x))), v }; t.autos.push(g.hit.p); }
      const p = g.hit.p; p.v = v; p.t = Math.max(0, Math.round(f)); t.autos.sort((m, n) => m.t - n.t); pushSoon();
    } else if (kind === 'clip') {
      let ns = Math.max(0, g.start + f - g.f0); const a = snap(ns, c.id), b = snap(ns + c.len, c.id) - c.len;
      ns = Math.abs(a - ns) <= Math.abs(b - ns) && a !== Math.round(ns) ? a : b !== Math.round(ns) && b >= 0 ? b : a;
      c.start = Math.max(0, Math.round(ns));
      const i = Math.floor((y - RULER + TL.sy) / ROW), t = app.song.tracks[i];
      if (t && t !== g.hit.t && Math.abs(y - g.y) > ROW * 0.5) { g.hit.t.clips.splice(g.hit.t.clips.indexOf(c), 1); t.clips.push(c); g.hit.t = t; app.sel = t.id; renderHeads(); }
    } else if (app.mode === 'stretch') TL.st = Object.assign({ id: c.id }, stretchSpan(app.song, c, kind === 'l', snap(f, c.id)));
    else if (kind === 'l') { Object.assign(c, { start: g.start, off: g.off, len: g.len }); trimStart(app.song, c, snap(f, c.id)); }
    else if (kind === 'r') { c.len = g.len; trimEnd(app.song, c, snap(f, c.id)); }
    redraw();
  };
  const edging = () => {
    if (!edge || !g || !g.edit) { edge = 0; return; }
    tlMove(edge * 5, 0); drag(g.lx, g.ly); requestAnimationFrame(edging);
  };
  cv.onpointerdown = (e) => {
    if (!app.song || app.busy) return;
    if (app.paste) { closePaste(); return; }
    cancelAnimationFrame(TL.spin); TL.spin = 0; if (app.cmenu) closeMenu();
    const [x, y] = at(e); pts.set(e.pointerId, [x, y]); cv.setPointerCapture(e.pointerId);
    clearTimeout(press);
    if (pts.size === 2) {
      if (g && g.edit) { if (TL.st) TL.st = null; else commit(); }
      const [p, q] = [...pts.values()]; g = { k: 'pinch', d: Math.max(20, Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) * 0.3), fpp: TL.fpp }; return;
    }
    if (pts.size > 2) return;
    const hit = hitTest(x, y);
    g = { k: hit.k, hit, x, y, moved: false, f0: fOf(x) };
    vel = 0; last = e.timeStamp;
    if (hit.c) Object.assign(g, { start: hit.c.start, off: hit.c.off, len: hit.c.len, t0: hit.t });
    // 꾹 누르면 그 자리에 붙여넣기. 고른 조각은 꾹 누른 채 끌어 옮기는 일이 많아 뺀다
    if (!app.rec && !app.mode && (hit.k === 'row' || (hit.k === 'clip' && app.copy && hit.c.id !== app.clip))) press = setTimeout(() => { if (g && !g.moved && pts.size === 1) { const f = g.f0; g = null; openPaste(hit.t, f, x, y); } }, 450);
  };
  cv.onpointermove = (e) => {
    if (!g || !pts.has(e.pointerId)) return;
    const [x, y] = at(e), old = pts.get(e.pointerId); pts.set(e.pointerId, [x, y]);
    if (g.k === 'pinch') {
      if (pts.size < 2) return;
      const [p, q] = [...pts.values()], d = Math.max(20, Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) * 0.3);
      TL.fpp = clamp(g.fpp * g.d / d, 24, SR * 2); redraw(); return;
    }
    if (!g.moved && Math.hypot(x - g.x, y - g.y) < 8) return;
    const first = !g.moved; g.moved = true; clearTimeout(press);
    // 녹음 중에는 위아래로 둘러보기만 된다
    if (!app.rec && ['ra', 'rb', 'auto', 'l', 'r'].includes(g.k) || (g.k === 'clip' && app.clip === g.hit.c.id && !app.rec && app.mode !== 'stretch')) {
      if (first) { hold(); g.edit = true; TL.drag = true; closeMenu(); }
      g.lx = x; g.ly = y; drag(x, y);
      const o = edge; edge = g.k === 'auto' ? 0 : x > TL.w - 28 ? 1 : x < 28 ? -1 : 0; if (edge && !o) edging();
      return;
    }
    const dx = x - old[0], dt = Math.max(1, e.timeStamp - last); last = e.timeStamp;
    vel = 0.7 * vel + 0.3 * dx / dt;
    if (first) { hold(); g.axis = Math.abs(x - g.x) > Math.abs(y - g.y) * 1.2 || g.k === 'ruler' || g.k === 'mark' ? 'x' : Math.abs(y - g.y) > Math.abs(x - g.x) * 1.2 ? 'y' : ''; }
    tlMove(app.rec || g.axis === 'y' ? 0 : -dx, g.axis === 'x' ? 0 : -(y - old[1]));
  };
  const up = (e) => {
    clearTimeout(press); if (!pts.delete(e.pointerId) || !g) return;
    if (g.k === 'pinch') { if (!pts.size) { g = null; rest(); } return; }
    const m = g; g = null; edge = 0; TL.drag = false;
    if (m.edit) {
      if (TL.st) { stretchTo(m.hit.t, m.hit.c, TL.st); rest(); return; }
      if (m.k === 'clip' && m.hit.t !== m.t0) freeze(m.hit.c);
      if (m.k === 'clip' || m.k === 'l' || m.k === 'r') settle(app.song, m.hit.t, m.hit.c);
      if (m.k !== 'ra' && m.k !== 'rb') commit();
      rest(); return;
    }
    if (e.type === 'pointercancel') { rest(); return; }
    if (m.moved) {
      if (m.axis !== 'y' && !app.rec && Math.abs(vel) > 0.25) {
        let v = vel * 16; const go = () => { v *= 0.94; const o = app.pos; tlMove(-v, 0); if (Math.abs(v) > 0.4 && app.pos !== o) TL.spin = requestAnimationFrame(go); else { TL.spin = 0; rest(); } }; go();
      } else rest();
      return;
    }
    if (app.rec) return;
    if (m.k === 'auto') {
      const t = m.hit.t;
      if (m.hit.p) t.autos.splice(t.autos.indexOf(m.hit.p), 1);
      else { t.autos.push({ t: Math.max(0, Math.round(fOf(m.x))), v: clamp(1.5 * (1 - (m.y - m.hit.y0 - 10) / (ROW - 21)), 0, 1.5) }); t.autos.sort((a, b) => a.t - b.t); }
      commit(); return;
    }
    if (m.k === 'ruler' || m.k === 'ra' || m.k === 'rb') { setPos(Math.max(0, snap(fOf(m.x)))); return; }
    if (m.k === 'mark') { setPos(m.hit.m.t); return; }
    if (m.k === 'fxbtn') { selectTrack(m.hit.t.id); openFx(); return; }
    if (m.k === 'name') { if (app.sel === m.hit.t.id) trackSheet(); else selectTrack(m.hit.t.id); return; }
    if (m.hit.t) selectTrack(m.hit.t.id);
    selectClip(m.hit.c && (app.mode === 'stretch' || m.hit.c.id !== app.clip) ? m.hit.c.id : 0);
  };
  cv.onpointerup = up; cv.onpointercancel = up;
  cv.onwheel = (e) => { e.preventDefault(); if (e.ctrlKey) { TL.fpp = clamp(TL.fpp * (e.deltaY > 0 ? 1.15 : 0.87), 24, SR * 2); redraw(); } else if (!app.playing && !app.rec) tlMove(e.deltaX, e.deltaY); else tlMove(0, e.deltaY); };
  const hw = $('headsWrap'); let hy = null, hm = false;
  hw.addEventListener('pointerdown', (e) => { hy = e.clientY; hm = false; });
  hw.addEventListener('pointermove', (e) => { if (hy == null || !e.buttons) return; if (!hm && Math.abs(e.clientY - hy) < 8) return; hm = true; tlMove(0, hy - e.clientY); hy = e.clientY; });
  hw.addEventListener('pointerup', () => { hy = null; });
  hw.addEventListener('click', (e) => { if (hm) { e.stopPropagation(); hm = false; } }, true);
}
