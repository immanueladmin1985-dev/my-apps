'use strict';
/* 트랙과 소리 조각을 그리고, 손가락으로 옮기고 자르게 한다 */
const RULER = 36, ROW = 80;
const TL = {
  sx: 0, sy: 0,
  // 화면 1px 이 나타내는 프레임 수
  fpp: SR / 40,
  peaks: {}, loading: {}, w: 0, h: 0, dirty: true, snapAt: -1,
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
  TL.w = r.width; TL.h = r.height;
  cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
  cx.setTransform(d, 0, 0, d, 0, 0);
  tlScroll(0, 0);
}
function redraw() { TL.dirty = true; }
const xOf = (f) => f / TL.fpp - TL.sx + 12;
const fOf = (x) => (x + TL.sx - 12) * TL.fpp;
const rowY = (i) => RULER + i * ROW - TL.sy;
const beatF = () => 60 * SR / app.song.bpm;

function tlScroll(dx, dy) {
  if (!app.song) return;
  const maxX = Math.max(0, (Math.max(songEnd(app.song), app.pos) + SR * 20) / TL.fpp - TL.w * 0.5);
  const maxY = Math.max(0, app.song.tracks.length * ROW + 24 - (TL.h - RULER));
  TL.sx = clamp(TL.sx + dx, 0, maxX); TL.sy = clamp(TL.sy + dy, 0, maxY);
  $('heads').style.transform = 'translateY(' + -TL.sy + 'px)';
  redraw();
}
function tlFollow() {
  const x = xOf(app.pos);
  if (x > TL.w * 0.82 || x < 0) { TL.sx = Math.max(0, app.pos / TL.fpp - TL.w * 0.2); redraw(); }
}
function loadPeaks(file) {
  if (TL.peaks[file] || TL.loading[file]) return;
  TL.loading[file] = 1;
  call('peaks', app.id, file).then((b) => { TL.peaks[file] = bytesOf(b); redraw(); }).catch(() => {}).finally(() => delete TL.loading[file]);
}

function wave(pk, fromF, x0, x1, y, hh, gain) {
  // 피크는 1초에 100칸. 한 픽셀에 여러 칸이면 가장 큰 값을 쓴다
  const mid = y + hh / 2, per = TL.fpp / 480;
  cx.beginPath();
  const step = 2;
  for (let x = Math.floor(x0); x < x1; x += step) {
    let i = (fromF + (x - x0) * TL.fpp) / 480, e = i + per * step, m = 0;
    i = Math.max(0, i | 0); e = Math.min(pk.length, Math.max(i + 1, e | 0));
    for (; i < e; i++) if (pk[i] > m) m = pk[i];
    const a = Math.max(0.5, Math.min(1, m / 255 * Math.sqrt(gain)) * hh / 2);
    cx.rect(x, mid - a, step - 0.5, a * 2);
  }
  cx.fill();
}
function rr(x, y, w, hh, r) { cx.beginPath(); cx.roundRect(x, y, w, hh, Math.min(r, w / 2, hh / 2)); }

function tlDraw() {
  const s = app.song, W = TL.w, H = TL.h, css = getComputedStyle(document.documentElement);
  cx.clearRect(0, 0, W, H);
  const bf = beatF(), bar = bf * s.beats;
  // 눈금: 너무 촘촘하면 마디를 건너뛴다
  let every = 1; while (bar * every / TL.fpp < 44) every *= 2;
  const showBeat = bf / TL.fpp > 14, b0 = Math.max(0, Math.floor(fOf(0) / bar)), b1 = Math.ceil(fOf(W) / bar);
  cx.textBaseline = 'middle';
  cx.font = '12px "Pretendard Variable", sans-serif';
  for (let i = 0; i < s.tracks.length; i++) { const y = rowY(i); if (s.tracks[i].id === app.sel) { cx.fillStyle = '#161616'; cx.fillRect(0, y, W, ROW); } cx.fillStyle = '#262626'; cx.fillRect(0, y + ROW - 1, W, 1); }
  for (let b = b0; b <= b1; b++) {
    const x = xOf(b * bar);
    if (b % every === 0) { cx.fillStyle = '#2a2a2a'; cx.fillRect(x, RULER, 1, H); }
    if (showBeat && every === 1) { cx.fillStyle = '#1d1d1d'; for (let k = 1; k < s.beats; k++) cx.fillRect(xOf(b * bar + k * bf), RULER, 1, H); }
  }
  cx.save(); cx.beginPath(); cx.rect(0, RULER, W, H - RULER); cx.clip();
  s.tracks.forEach((t, i) => {
    const y = rowY(i); if (y > H || y + ROW < RULER) return;
    const col = TRACK_COLORS[t.color], quiet = t.mute || (s.tracks.some((q) => q.solo) && !t.solo);
    for (const c of t.clips) drawClip(s, t, c, y, col, quiet);
    if (app.mode === 'auto' && app.sel === t.id) drawAutos(t, y);
  });
  if (app.rec) {
    const i = s.tracks.findIndex((t) => t.id === app.rec.track), y = rowY(i), a = app.rec.a >= 0 ? app.rec.a : app.rec.from, x0 = xOf(a), x1 = xOf(Math.max(a, app.pos));
    cx.fillStyle = '#5a1f1a'; rr(x0, y + 6, Math.max(2, x1 - x0), ROW - 13, 6); cx.fill();
    cx.fillStyle = '#ff8b80'; wave(app.rec.peaks, app.rec.countIn + app.rec.lat + (a - app.rec.from), x0, x1, y + 6, ROW - 13, 1);
  }
  cx.restore();
  // 눈금자
  cx.fillStyle = '#1b1b1b'; cx.fillRect(0, 0, W, RULER);
  if (app.range) {
    const a = xOf(app.range.a), b = xOf(app.range.b);
    cx.fillStyle = 'rgba(242,169,59,.10)'; cx.fillRect(a, RULER, b - a, H);
    cx.fillStyle = 'rgba(242,169,59,.35)'; cx.fillRect(a, 0, b - a, RULER);
    cx.fillStyle = css.getPropertyValue('--ac'); rr(a - 5, 4, 10, RULER - 8, 4); cx.fill(); rr(b - 5, 4, 10, RULER - 8, 4); cx.fill();
  }
  cx.fillStyle = '#343434'; cx.fillRect(0, RULER - 1, W, 1);
  cx.fillStyle = '#a8a8a3';
  for (let b = b0; b <= b1; b++) if (b % every === 0) { const x = xOf(b * bar); cx.fillRect(x, RULER - 8, 1, 7); cx.fillText(String(b + 1), x + 4, RULER / 2); }
  const px = xOf(app.pos);
  if (px >= -8 && px <= W + 8) {
    cx.fillStyle = app.rec ? '#ff5a4d' : '#f2f2f0'; cx.fillRect(px - 0.75, 12, 1.5, H);
    cx.beginPath(); cx.moveTo(px - 7, 8); cx.lineTo(px + 7, 8); cx.lineTo(px + 7, 15); cx.lineTo(px, 22); cx.lineTo(px - 7, 15); cx.closePath(); cx.fill();
  }
}
function drawClip(s, t, c, y, col, quiet) {
  const x0 = xOf(c.start), x1 = xOf(clipEnd(c)), yy = y + 6, hh = ROW - 13;
  if (x1 < -4 || x0 > TL.w + 4) return;
  const on = app.clip === c.id, w = Math.max(3, x1 - x0);
  cx.save();
  cx.globalAlpha = quiet ? 0.35 : 1;
  rr(x0, yy, w, hh, 6); cx.fillStyle = col; cx.globalAlpha *= on ? 0.42 : 0.24; cx.fill();
  cx.globalAlpha = quiet ? 0.35 : 1;
  cx.save(); rr(x0, yy, w, hh, 6); cx.clip();
  const pk = TL.peaks[c.src];
  if (pk) { const a = Math.max(x0, -2), b = Math.min(x1, TL.w + 2); cx.fillStyle = col; wave(pk, c.off + (a - x0) * TL.fpp, a, b, yy + 2, hh - 4, c.gain); } else loadPeaks(c.src);
  // 서서히 커지고 작아지는 곳
  cx.fillStyle = 'rgba(12,12,12,.6)';
  if (c.fi > 960) { const f = c.fi / TL.fpp; cx.beginPath(); cx.moveTo(x0, yy); cx.lineTo(x0 + f, yy); cx.lineTo(x0, yy + hh); cx.fill(); }
  if (c.fo > 960) { const f = c.fo / TL.fpp; cx.beginPath(); cx.moveTo(x1, yy); cx.lineTo(x1 - f, yy); cx.lineTo(x1, yy + hh); cx.fill(); }
  cx.restore();
  if (on) {
    cx.lineWidth = 2; cx.strokeStyle = '#f2f2f0'; rr(x0 + 1, yy + 1, w - 2, hh - 2, 5); cx.stroke();
    cx.fillStyle = '#f2f2f0';
    rr(x0 - 1, yy + hh / 2 - 14, 7, 28, 3); cx.fill(); rr(x1 - 6, yy + hh / 2 - 14, 7, 28, 3); cx.fill();
    if (w > 70) { for (const x of [x0 + Math.max(16, c.fi / TL.fpp), x1 - Math.max(16, c.fo / TL.fpp)]) { cx.beginPath(); cx.arc(x, yy + 9, 6, 0, 7); cx.fillStyle = '#f2f2f0'; cx.fill(); cx.beginPath(); cx.arc(x, yy + 9, 3, 0, 7); cx.fillStyle = '#111'; cx.fill(); } }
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
function snap(f, skip) {
  const s = app.song, near = 9 * TL.fpp; let best = f, d = near;
  const tryAt = (v) => { const e = Math.abs(v - f); if (e < d) { d = e; best = v; } };
  tryAt(0); tryAt(app.pos);
  for (const t of s.tracks) for (const c of t.clips) if (c.id !== skip) { tryAt(c.start); tryAt(clipEnd(c)); }
  if (app.set.snap) { const b = beatF() * (beatF() / TL.fpp > 14 ? 1 : s.beats); tryAt(Math.round(f / b) * b); }
  return Math.round(best);
}

function hitTest(x, y) {
  const s = app.song;
  if (y < RULER) {
    if (app.range) { const a = xOf(app.range.a), b = xOf(app.range.b); if (Math.abs(x - b) < 20 && Math.abs(x - b) <= Math.abs(x - a)) return { k: 'rb' }; if (Math.abs(x - a) < 20) return { k: 'ra' }; }
    return { k: 'ruler' };
  }
  const i = Math.floor((y - RULER + TL.sy) / ROW), t = s.tracks[i];
  if (!t) return { k: 'none' };
  const f = fOf(x), yy = rowY(i) + 6;
  if (app.mode === 'auto' && t.id === app.sel) {
    const p = t.autos.find((q) => Math.hypot(xOf(q.t) - x, autoY(q.v, rowY(i)) - y) < 22);
    return { k: 'auto', t, p, y0: rowY(i) };
  }
  const sel = t.clips.find((c) => c.id === app.clip);
  if (sel) {
    const x0 = xOf(sel.start), x1 = xOf(clipEnd(sel));
    if (x1 - x0 > 70 && y - yy < 24) {
      if (Math.abs(x - (x0 + Math.max(16, sel.fi / TL.fpp))) < 16) return { k: 'fi', t, c: sel };
      if (Math.abs(x - (x1 - Math.max(16, sel.fo / TL.fpp))) < 16) return { k: 'fo', t, c: sel };
    }
    const g = Math.min(20, (x1 - x0) / 3);
    if (x > x0 - 16 && x < x0 + g) return { k: 'l', t, c: sel };
    if (x < x1 + 16 && x > x1 - g) return { k: 'r', t, c: sel };
  }
  const c = t.clips.find((q) => f >= q.start && f < clipEnd(q)) || t.clips.find((q) => Math.abs(xOf((q.start + clipEnd(q)) / 2) - x) < 12 && q.len / TL.fpp < 24);
  return c ? { k: 'clip', t, c } : { k: 'row', t };
}

function tlTouch() {
  const pts = new Map(); let g = null, vel = 0, last = 0, spin = 0;
  const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = (e) => {
    if (!app.song) return;
    cancelAnimationFrame(spin);
    const [x, y] = at(e); pts.set(e.pointerId, [x, y]); cv.setPointerCapture(e.pointerId);
    if (pts.size === 2) {
      if (g && g.edit) cancelEdit();
      const [p, q] = [...pts.values()]; g = { k: 'pinch', d: Math.max(20, Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) * 0.3), fpp: TL.fpp, f: fOf((p[0] + q[0]) / 2) }; return;
    }
    if (pts.size > 2) return;
    const hit = hitTest(x, y);
    g = { k: hit.k, hit, x, y, moved: false, f0: fOf(x) };
    vel = 0; last = e.timeStamp;
    if (hit.c) Object.assign(g, { start: hit.c.start, off: hit.c.off, len: hit.c.len, fi: hit.c.fi, fo: hit.c.fo, end: clipEnd(hit.c), home: hit.t });
  };
  cv.onpointermove = (e) => {
    if (!g || !pts.has(e.pointerId)) return;
    const [x, y] = at(e), old = pts.get(e.pointerId); pts.set(e.pointerId, [x, y]);
    if (g.k === 'pinch') {
      if (pts.size < 2) return;
      const [p, q] = [...pts.values()], d = Math.max(20, Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) * 0.3);
      TL.fpp = clamp(g.fpp * g.d / d, 60, SR * 2); TL.sx = g.f / TL.fpp - (p[0] + q[0]) / 2 + 12; tlScroll(0, 0); return;
    }
    if (!g.moved && Math.hypot(x - g.x, y - g.y) < 8) return;
    const first = !g.moved; g.moved = true;
    const c = g.hit.c, f = fOf(x);
    // 녹음 중에는 둘러보기만 된다
    const kind = app.rec ? 'pan' : g.k === 'clip' && app.clip !== c.id ? 'pan' : g.k;
    if (kind === 'ruler') { setPos(Math.max(0, snap(f))); return; }
    if (kind === 'ra' || kind === 'rb') {
      const v = Math.max(0, snap(f)), r = app.range;
      if (kind === 'ra') r.a = Math.min(v, r.b - 4800); else r.b = Math.max(v, r.a + 4800);
      redraw(); return;
    }
    if (kind === 'auto') {
      const v = clamp(1.5 * (1 - (y - g.hit.y0 - 10) / (ROW - 21)), 0, 1.5), t = g.hit.t;
      if (!g.hit.p) { g.hit.p = { t: Math.max(0, Math.round(fOf(g.x))), v }; t.autos.push(g.hit.p); }
      const p = g.hit.p; p.v = v; p.t = Math.max(0, Math.round(f)); t.autos.sort((m, n) => m.t - n.t); g.edit = true; pushState(); redraw(); return;
    }
    if (c && ['clip', 'l', 'r', 'fi', 'fo'].includes(kind)) {
      g.edit = true; if (first) $('clipbar').style.opacity = '.4';
      if (kind === 'clip') {
        let ns = Math.max(0, g.start + f - g.f0); const a = snap(ns, c.id), b = snap(ns + c.len, c.id) - c.len;
        ns = Math.abs(a - ns) <= Math.abs(b - ns) && a !== Math.round(ns) ? a : b !== Math.round(ns) && b >= 0 ? b : a;
        c.start = Math.max(0, Math.round(ns));
        const i = Math.floor((y - RULER + TL.sy) / ROW), t = app.song.tracks[i];
        if (t && t !== g.hit.t && Math.abs(y - g.y) > ROW * 0.5) { g.hit.t.clips.splice(g.hit.t.clips.indexOf(c), 1); t.clips.push(c); g.hit.t = t; app.sel = t.id; renderHeads(); }
        if (x > TL.w - 28) tlScroll(8, 0); else if (x < 28) tlScroll(-8, 0);
      } else if (kind === 'l') { Object.assign(c, { start: g.start, off: g.off, len: g.len }); trimStart(app.song, c, snap(f, c.id)); }
      else if (kind === 'r') { c.len = g.len; trimEnd(app.song, c, snap(f, c.id)); }
      else if (kind === 'fi') c.fi = clamp(Math.round(f - c.start), 0, Math.min(c.len - c.fo, c.len));
      else if (kind === 'fo') c.fo = clamp(Math.round(clipEnd(c) - f), 0, Math.min(c.len - c.fi, c.len));
      if (kind.startsWith('f') && c[kind] < 16 * TL.fpp * 0.6) c[kind] = 0;
      redraw(); return;
    }
    const dx = x - old[0], dt = Math.max(1, e.timeStamp - last); last = e.timeStamp;
    vel = 0.7 * vel + 0.3 * dx / dt;
    app.follow = false;
    tlScroll(-dx, -(y - old[1]));
  };
  const up = (e) => {
    pts.delete(e.pointerId);
    if (!g) return;
    if (g.k === 'pinch') { if (!pts.size) g = null; return; }
    const m = g; g = null; $('clipbar').style.opacity = '';
    if (e.type === 'pointercancel' && !m.edit) return;
    if (m.edit) {
      if (m.k === 'clip' || m.k === 'l' || m.k === 'r') settle(app.song, m.hit.t, m.hit.c);
      commit(); return;
    }
    if (m.moved) {
      if ((m.k === 'row' || m.k === 'none' || m.k === 'clip') && Math.abs(vel) > 0.25) { let v = vel * 16; const go = () => { v *= 0.95; tlScroll(-v, 0); if (Math.abs(v) > 0.4) spin = requestAnimationFrame(go); }; go(); }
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
    if (m.hit.t) selectTrack(m.hit.t.id);
    if (m.hit.c) { selectClip(m.hit.c.id === app.clip ? 0 : m.hit.c.id); if (!app.playing) setPos(clamp(fOf(m.x), m.hit.c.start, clipEnd(m.hit.c))); }
    else { selectClip(0); if (m.k === 'row') setPos(Math.max(0, fOf(m.x))); }
  };
  cv.onpointerup = up; cv.onpointercancel = up;
  cv.onwheel = (e) => { e.preventDefault(); if (e.ctrlKey) { const f = fOf(e.offsetX); TL.fpp = clamp(TL.fpp * (e.deltaY > 0 ? 1.15 : 0.87), 60, SR * 2); TL.sx = f / TL.fpp - e.offsetX + 12; tlScroll(0, 0); } else tlScroll(e.deltaX, e.deltaY); };
  const hw = $('headsWrap'); let hy = null;
  hw.onpointerdown = (e) => { hy = e.clientY; };
  hw.onpointermove = (e) => { if (hy != null && e.buttons) { tlScroll(0, hy - e.clientY); hy = e.clientY; } };
  hw.onpointerup = () => { hy = null; };
}
