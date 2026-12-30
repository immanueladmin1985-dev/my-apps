'use strict';
/* 트랙과 소리 조각을 그리고, 손가락으로 옮기고 자르게 한다.
   재생 위치를 나타내는 흰 줄은 늘 같은 자리에 있고, 그 아래로 트랙이 지나간다 */
const RH = 40, HEAD = 52;
const FONT = (n) => '700 ' + n + 'px "LINE Seed KR", sans-serif';
/* 화면 바탕과 같은 색들. css/app.css 의 --bg, --well, --ink 와 맞춘다 */
const CB = '#2b343c', CW = '#1d242a', CI = '#10151a';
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
  // 다음 그리기를 먼저 맡겨, 한 번 잘못되어도 화면이 멈춰 버리지 않게 한다
  const draw = () => { requestAnimationFrame(draw); if (TL.dirty && app.song) { TL.dirty = false; tlDraw(); } };
  requestAnimationFrame(draw);
}
function tlResize() {
  const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  if (!r.width) return;
  // 눕히면 트랙 이름 자리만 남기고 왼쪽으로 당겨, 앞으로 올 소리가 넓게 보이게 한다
  const was = TL.px; TL.w = r.width; TL.h = r.height; TL.px = r.width > r.height * 1.3 ? 268 : Math.round(Math.min(400, r.width * 0.44));
  const row = r.width > r.height * 1.3 ? clamp(Math.floor((r.height - RULER) / 3), 68, 84) : 84;
  if (was !== TL.px && row === ROW && app.song) renderHint();
  if (row !== ROW) { ROW = row; document.documentElement.style.setProperty('--row', ROW + 'px'); if (app.song) { renderHeads(); renderHint(); } }
  cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
  cx.setTransform(d, 0, 0, d, 0, 0);
  tlMove(0, 0);
}
function redraw() { TL.dirty = true; }
const xOf = (f) => (f - app.pos) / TL.fpp + TL.px;
const fOf = (x) => app.pos + (x - TL.px) * TL.fpp;
const rowY = (i) => RULER + i * ROW - TL.sy;
const rowAt = (y) => Math.floor((y - RULER + TL.sy) / ROW);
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
    const y = rowY(i); if (TL.lift && TL.lift.t === t) return;
    if (t.id === app.sel) { cx.fillStyle = CB; cx.fillRect(0, y, W, ROW - 1); }
    cx.fillStyle = CI; cx.fillRect(0, y + ROW - 1, W, 1);
  });
  // 세로줄: 마디, 박, 더 잘게
  const g = every > 1 ? 0 : gridBeats(12), rows = Math.min(H, rowY(s.tracks.length));
  for (let b = b0; b <= b1; b++) {
    if (b % every === 0) { cx.fillStyle = 'rgba(185,197,206,.2)'; cx.fillRect(xOf(b * bar), RULER, 1, rows - RULER); }
    if (g && g < s.beats) for (let k = g; k < s.beats; k += g) { cx.fillStyle = k % 1 ? 'rgba(185,197,206,.05)' : 'rgba(185,197,206,.1)'; cx.fillRect(xOf(b * bar + k * bf), RULER, 1, rows - RULER); }
  }
  cx.save(); cx.beginPath(); cx.rect(0, RULER, W, H - RULER); cx.clip();
  const line = (t, y) => {
    if (y > H || y + ROW < RULER) return;
    const col = TRACK_COLORS[t.color], quiet = t.mute || (s.tracks.some((q) => q.solo) && !t.solo);
    // 고른 조각은 맨 위에 그려, 옆 조각이 손잡이를 가리지 않게 한다
    const st = t.clips.find((c) => c.id === app.clip);
    for (const c of t.clips) if (c !== st) drawClip(s, t, c, y, col, quiet);
    if (st) drawClip(s, t, st, y, col, quiet);
    if (app.paste && app.paste.t === t.id && app.paste.gap) { const a = Math.max(-4, xOf(app.paste.gap.a)), b = Math.min(TL.w + 4, xOf(app.paste.gap.b)); cx.fillStyle = 'rgba(255,210,62,.22)'; rr(a, y + 2, Math.max(3, b - a), ROW - 5, 4); cx.fill(); }
    if (app.paste && app.paste.t === t.id && app.paste.len) { cx.save(); cx.setLineDash([6, 5]); cx.lineWidth = 2; cx.strokeStyle = '#fff'; const w = Math.max(6, app.paste.len / TL.fpp); rr(xOf(app.paste.at) + 1, y + 5, w - 2, ROW - 11, 5); cx.stroke(); cx.restore(); }
    drawName(t, y, col);
    if (app.mode === 'auto' && app.sel === t.id) drawAutos(t, y);
  };
  s.tracks.forEach((t, i) => { if (!TL.lift || TL.lift.t !== t) line(t, rowY(i)); });
  if (TL.lift) {
    // 순서를 바꾸려고 들어 올린 트랙은 손가락을 따라 맨 위에 떠 있다
    const y = RULER + TL.lift.top - TL.sy; cx.save(); cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 14; cx.fillStyle = '#41505c'; cx.fillRect(0, y, W, ROW - 1); cx.restore(); line(TL.lift.t, y);
  }
  if (TL.box) {
    // 꾹 눌러 고르는 중인 네모. 아직 끌지 않았으면 누른 자리에 작게 보인다
    const b = TL.box, x0 = xOf(b.f0), y0 = b.moved ? Math.min(rowY(b.row), rowY(rowAt(b.ly))) : b.y - 20, y1 = b.moved ? Math.max(rowY(b.row), rowY(rowAt(b.ly))) + ROW : b.y + 20, l = b.moved ? Math.min(x0, b.lx) : x0 - 20, w = b.moved ? Math.abs(b.lx - x0) : 40;
    cx.fillStyle = 'rgba(255,255,255,.14)'; rr(l, y0, Math.max(2, w), y1 - y0, 6); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.stroke();
  }
  if (app.rec) {
    const i = s.tracks.findIndex((t) => t.id === app.rec.track), y = rowY(i), a = app.rec.a >= 0 ? app.rec.a : app.rec.from, x0 = xOf(a), x1 = xOf(Math.max(a, app.pos));
    cx.fillStyle = '#c4213a'; rr(x0, y + 2, Math.max(2, x1 - x0), ROW - 5, 4); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.92)'; const v0 = Math.max(0, x0); wave(app.rec.peaks, app.rec.countIn + app.rec.lat + (a - app.rec.from) + (v0 - x0) * TL.fpp, v0, x1, y + 4, ROW - 9, 1);
  }
  cx.restore();
  drawRuler(s, W, H, bf, bar, pb, every, b0, b1);
  // 흰 줄
  cx.fillStyle = app.rec ? '#ff4458' : '#fff'; cx.fillRect(TL.px - 1, RH - 4, 2, H);
  part(app.rec ? 'lamp-red' : 'cap', TL.px, RH - 6, 16);
  placeTools();
}
// 받은 부품 그림을 가운데 자리에 그린다
const PARTS = {};
function pic(n) { let i = PARTS[n]; if (!i) { i = PARTS[n] = new Image(); i.onload = () => redraw(); i.src = 'img/part/' + n + '.webp'; } return i.complete && i.naturalWidth ? i : null; }
function part(n, x, y, w) {
  const i = pic(n); if (i) cx.drawImage(i, x - w / 2, y - w / 2, w, w * i.naturalHeight / i.naturalWidth);
}
// 넓은 단추는 양 끝을 그대로 두고 가운데만 늘인다. 폰의 점에 딱 맞춰야 조각 사이가 선처럼 벌어지지 않는다
function wide(n, x, y, w, h) {
  const i = pic(n); if (!i) return; const D = devicePixelRatio || 1, q = (v) => Math.round(v * D) / D, W = i.naturalWidth, H = i.naturalHeight, c = 60;
  x = q(x); y = q(y); w = q(w); h = q(h); const e = q(c * h / H);
  cx.drawImage(i, 0, 0, c, H, x, y, e, h); cx.drawImage(i, c, 0, W - 2 * c, H, x + e, y, w - 2 * e, h); cx.drawImage(i, W - c, 0, c, H, x + w - e, y, e, h);
}
function drawRuler(s, W, H, bf, bar, pb, every, b0, b1) {
  cx.fillStyle = CB; cx.fillRect(0, 0, W, RH);
  if (app.range) {
    const a = xOf(app.range.a), b = xOf(app.range.b);
    cx.fillStyle = 'rgba(255,210,62,.12)'; cx.fillRect(a, RH, b - a, H);
    cx.fillStyle = 'rgba(255,210,62,.4)'; cx.fillRect(a, 0, b - a, RH - 1);
  }
  const g = gridBeats(3.6);
  for (let b = b0 - (b0 % every); b <= b1; b += every) {
    const x = xOf(b * bar);
    cx.fillStyle = '#8a99a5'; cx.fillRect(x, 6, 1, RH - 7);
    cx.font = FONT(14); cx.fillStyle = '#e3eaee'; cx.fillText(String(b + 1), x + 5, 13);
    if (every > 1) { cx.fillStyle = '#64727d'; for (let k = 1; k < every; k++) cx.fillRect(xOf((b + k) * bar), RH - 9, 1, 8); continue; }
    for (let k = g; k < s.beats; k += g) {
      const hh = k % 1 === 0 ? 11 : k % 0.5 === 0 ? 8 : k % 0.25 === 0 ? 6 : 4, xx = xOf(b * bar + k * bf);
      cx.fillStyle = k % 1 === 0 ? '#a5b2bc' : '#64727d'; cx.fillRect(xx, RH - 1 - hh, 1, hh);
      // 넓게 펼치면 박마다 번호도 붙인다 (2마디 3박 = 2.3)
      if (k % 1 === 0 && pb > 52) { cx.font = FONT(12); cx.fillStyle = '#8a99a5'; cx.fillText(b + 1 + '.' + (k + 1), xx + 5, 14); }
    }
  }
  cx.fillStyle = CI; cx.fillRect(0, RH - 1, W, 1);
  if (app.range) for (const f of [app.range.a, app.range.b]) { const x = xOf(f); cx.fillStyle = '#ffd23e'; rr(x - 6, 2, 12, RH - 5, 4); cx.fill(); cx.fillStyle = CW; cx.fillRect(x - 1.5, 12, 1, 14); cx.fillRect(x + 1.5, 12, 1, 14); }
  if (RULER > RH) {
    cx.fillStyle = CB; cx.fillRect(0, RH, W, RULER - RH); cx.fillStyle = CI; cx.fillRect(0, RULER - 1, W, 1);
    cx.font = FONT(12);
    // 끌고 있는 표시는 다른 표시에 가리지 않게 맨 나중에 그린다
    for (const m of TL.mk ? s.marks.filter((q) => q !== TL.mk).concat(TL.mk) : s.marks) {
      const x = xOf(m.t); m._w = cx.measureText(m.name).width + 14; if (x + m._w < 0 || x > W) continue;
      cx.fillStyle = TL.mk === m ? '#ffd23e' : '#fff'; cx.beginPath(); cx.roundRect(x, RH + 3, m._w, 18, [0, 6, 6, 0]); cx.fill(); cx.fillRect(x, RH, 1.5, RULER - RH);
      cx.fillStyle = CW; cx.fillText(m.name, x + 7, RH + 12.5);
    }
  }
}
/* 트랙 이름과 이펙트 단추는 곡의 맨 앞에 붙어 함께 지나간다 */
function drawName(t, y, col) {
  const x = xOf(0) - (TL.px - HEAD) + 8, w = TL.px - HEAD - 20;
  if (x + w < HEAD) return;
  cx.font = FONT(14); cx.fillStyle = '#eceee9';
  let n = t.name; if (cx.measureText(n).width > w) { while (n.length > 1 && cx.measureText(n + '…').width > w) n = n.slice(0, -1); n += '…'; }
  const m = ROW < 78 ? 5 : 0; cx.fillText(n, x, y + 24 - m);
  const lb = t.chain.length && t.preset ? t.preset : '이펙트'; cx.font = FONT(12);
  let q = lb; while (q.length > 1 && cx.measureText(q).width > w - 20) q = q.slice(0, -1);
  const cw = cx.measureText(q).width + 20; t._cw = cw;
  wide(t.chain.length ? 'key-on' : 'key', x, y + 39 - m * 1.6, cw, 30);
  const on = t.chain.length, ty = y + 54.5 - m * 1.6; if (!on) { cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillText(q, x + 10, ty + 1); }
  cx.fillStyle = on ? '#3a332a' : '#e0e4de'; cx.fillText(q, x + 10, ty);
}
function drawClip(s, t, c, y, col, quiet) {
  // 끌어서 늘리는 중이면 놓일 모양으로 미리 그린다
  const st = TL.st && TL.st.id === c.id ? TL.st : null, z = st ? c.len / st.len : 1;
  if (st) c = Object.assign({}, c, { start: st.start, len: st.len, fi: c.fi / z, fo: c.fo / z });
  const x0 = xOf(c.start), x1 = xOf(clipEnd(c)) - 1, yy = y + 2, hh = ROW - 5;
  if (x1 < -4 || x0 > TL.w + 4) return;
  const many = app.mode === 'multi' && app.multi.has(c.id), on = app.clip === c.id || many, w = Math.max(3, x1 - x0);
  cx.save();
  rr(x0, yy, w, hh, 4); cx.fillStyle = CW; cx.fill();
  cx.globalAlpha = quiet ? 0.35 : app.mode === 'multi' && !many ? 0.6 : 1; cx.fillStyle = col; cx.fill();
  cx.save(); cx.clip();
  // 위쪽 이름 띠와 하얀 파형
  cx.fillStyle = 'rgba(0,0,0,.2)'; cx.fillRect(x0, yy, w, 20); cx.fillStyle = 'rgba(255,255,255,.18)'; cx.fillRect(x0, yy, w, 1.5);
  const pk = TL.peaks[c.src];
  if (pk) { const a = Math.max(x0, -2), b = Math.min(x1, TL.w + 2); cx.fillStyle = 'rgba(255,255,255,.92)'; wave(pk, c.off + (a - x0) * TL.fpp * z, a, b, yy + 21, hh - 23, c.gain, z); } else loadPeaks(c.src);
  // 비울 곳을 미리 어둡게 보여 준다
  const hs = TL.hush && TL.hush.get(c.id); if (hs) { cx.fillStyle = 'rgba(16,21,26,.78)'; let e = c.off; for (const [a, b] of hs.concat([[c.off + c.len, 0]])) { cx.fillRect(x0 + (e - c.off) / TL.fpp, yy + 20, (a - e) / TL.fpp, hh - 20); e = b; } }
  // 서서히 커지고 작아지는 곳
  cx.fillStyle = 'rgba(16,21,26,.55)'; const fy = yy + 20, fh = hh - 20;
  if (c.fi > 960) { const f = c.fi / TL.fpp; cx.beginPath(); cx.moveTo(x0, fy); cx.lineTo(x0 + f, fy); cx.lineTo(x0, fy + fh); cx.fill(); }
  if (c.fo > 960) { const f = c.fo / TL.fpp; cx.beginPath(); cx.moveTo(x1, fy); cx.lineTo(x1 - f, fy); cx.lineTo(x1, fy + fh); cx.fill(); }
  const tg = takeGroup(t, c); cx.font = FONT(12); cx.fillStyle = '#fff'; if (w > 24) cx.fillText((tg && w > 54 ? (tg.cur + 1) + ' / ' + tg.list.length + '  ' : '') + ((s.srcs[c.src] || {}).name || t.name), Math.max(x0, HEAD) + (fades(c, w) ? 20 : 7), yy + 11);
  cx.restore();
  // 여러 번 녹음한 곳은 이름 앞에 몇 번째 녹음인지 적힌다
  const sm = on && app.mode === 'stretch';
  if (on) {
    cx.lineWidth = 3; cx.strokeStyle = '#fff'; rr(x0 + 1.5, yy + 1.5, Math.max(1, w - 3), hh - 3, 3); cx.stroke();
    if (many) { cx.restore(); return; }
    for (const x of [x0, x1]) part('cap', x, yy + hh / 2, sm ? 30 : 24);
    if (fades(c, w)) for (const k of ['fi', 'fo']) {
      const x = fadeX(c, k); part('cap', clamp(x, x0 + 9, x1 - 9), yy + 10, 17);
      if (TL.fade === k) { const tx = (c[k] / SR).toFixed(1) + '초'; cx.font = FONT(12); const tw = cx.measureText(tx).width + 12, bx = clamp(x - tw / 2, HEAD + 4, TL.w - tw - 4); cx.fillStyle = CI; rr(bx, yy + hh / 2 - 9, tw, 18, 4); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(tx, bx + 6, yy + hh / 2 + 0.5); }
    }
    if (sm) {
      // 늘리는 손잡이에는 양쪽 화살표를, 조각에는 처음 길이의 몇 배인지 적는다
      cx.lineWidth = 2; cx.strokeStyle = '#141414'; cx.lineCap = cx.lineJoin = 'round'; const m = yy + hh / 2;
      for (const x of [x0, x1]) { cx.beginPath(); cx.moveTo(x - 4, m - 4); cx.lineTo(x - 8, m); cx.lineTo(x - 4, m + 4); cx.moveTo(x + 4, m - 4); cx.lineTo(x + 8, m); cx.lineTo(x + 4, m + 4); cx.stroke(); }
      const tx = Math.round((st ? st.len / st.org : c.len / stretchFrom(s, c).len) * 100) + '%'; cx.font = FONT(12); const tw = cx.measureText(tx).width + 12, bx = (x0 + x1 - tw) / 2;
      cx.fillStyle = CI; rr(bx, yy + hh / 2 - 9, tw, 18, 4); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(tx, bx + 6, yy + hh / 2 + 0.5);
    }
  }
  cx.restore();
}
/* 고른 조각 위쪽의 점: 끌면 소리가 서서히 커지고 작아진다 */
const fades = (c, w) => app.clip === c.id && !app.mode && !app.rec && w >= 64;
const fadeX = (c, k) => k === 'fi' ? xOf(c.start + c.fi) : xOf(clipEnd(c) - c.fo) - 1;
const autoY = (v, y) => y + 10 + (1 - v / 1.5) * (ROW - 21);
function drawAutos(t, y) {
  cx.strokeStyle = '#ffd23e'; cx.lineWidth = 2.5; cx.beginPath();
  const a = t.autos;
  cx.moveTo(0, autoY(a.length ? a[0].v : 1, y));
  for (const p of a) cx.lineTo(xOf(p.t), autoY(p.v, y));
  cx.lineTo(TL.w, autoY(a.length ? a[a.length - 1].v : 1, y)); cx.stroke();
  for (const p of a) { cx.beginPath(); cx.arc(xOf(p.t), autoY(p.v, y), 7, 0, 7); cx.fillStyle = '#ffd23e'; cx.fill(); }
}

/* 조각 끝, 재생 위치, 박자에 붙인다 */
function snap(f, skip, noPos) {
  const s = app.song, near = 9 * TL.fpp; let best = f, d = near;
  const tryAt = (v) => { const e = Math.abs(v - f); if (e < d) { d = e; best = v; } };
  tryAt(0); if (!noPos) tryAt(app.pos);
  const own = (id) => skip instanceof Set ? skip.has(id) : id === skip;
  for (const t of s.tracks) for (const c of t.clips) if (!own(c.id)) { tryAt(c.start); tryAt(clipEnd(c)); }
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
    if (fades(sel, x1 - x0) && y < rowY(i) + 28) { const a = Math.abs(x - fadeX(sel, 'fi')), b = Math.abs(x - fadeX(sel, 'fo')); if (Math.min(a, b) < 18) return { k: a <= b ? 'fi' : 'fo', t, c: sel }; }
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
    } else if (kind === 'mk') g.hit.m.t = Math.max(0, snap(g.t0 + f - g.f0));
    else if (kind === 'fi' || kind === 'fo') {
      const v = g[kind] + (kind === 'fi' ? f - g.f0 : g.f0 - f); TL.fade = kind;
      c[kind] = v < 6 * TL.fpp ? 0 : Math.round(Math.min(v, 10 * SR, c.len - c[kind === 'fi' ? 'fo' : 'fi']));
    } else if (kind === 'auto') {
      const v = clamp(1.5 * (1 - (y - g.hit.y0 - 10) / (ROW - 21)), 0, 1.5), t = g.hit.t;
      if (!g.hit.p) { g.hit.p = { t: Math.max(0, Math.round(fOf(g.x))), v }; t.autos.push(g.hit.p); }
      const p = g.hit.p; p.v = v; p.t = Math.max(0, Math.round(f)); t.autos.sort((m, n) => m.t - n.t); pushSoon();
    } else if (g.all) {
      // 고른 조각들을 같은 만큼 함께 옮긴다
      const a = snap(g.start + f - g.f0, app.multi), d = Math.max(-Math.min(...g.all.map((x) => x[2])), a - g.start);
      for (const [, k, at] of g.all) k.start = Math.round(at + d);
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
  /* 처음 누른 자리부터 손가락까지의 네모에 닿은 조각을 고른다 */
  const box = (x, y) => {
    const f = fOf(x), a = Math.min(f, g.f0), b = Math.max(f, g.f0), r = rowAt(y), r0 = Math.min(r, g.row), r1 = Math.max(r, g.row);
    app.multi = new Set(g.base); app.song.tracks.forEach((t, i) => { if (i >= r0 && i <= r1) for (const c of t.clips) if (c.start < b && clipEnd(c) > a) app.multi.add(c.id); });
    if (g.n !== app.multi.size) { g.n = app.multi.size; multiBar(); } redraw();
  };
  const edging = () => {
    if (!edge || !g || !g.edit) { edge = 0; return; }
    tlMove(edge * 5, 0); (g.k === 'box' ? box : drag)(g.lx, g.ly); requestAnimationFrame(edging);
  };
  cv.onpointerdown = (e) => {
    if (!app.song || app.busy) return;
    if (app.paste) { closePaste(); return; }
    cancelAnimationFrame(TL.spin); TL.spin = 0; if (app.cmenu) closeMenu();
    const [x, y] = at(e); pts.set(e.pointerId, [x, y]); cv.setPointerCapture(e.pointerId);
    clearTimeout(press);
    if (pts.size === 2) {
      if (g && g.k === 'box') TL.box = null; else if (g && g.edit) { if (TL.st) TL.st = null; else commit(); }
      const [p, q] = [...pts.values()]; g = { k: 'pinch', d: Math.max(20, Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) * 0.3), fpp: TL.fpp }; return;
    }
    if (pts.size > 2) return;
    const hit = hitTest(x, y);
    g = { k: hit.k, hit, x, y, moved: false, f0: fOf(x) };
    vel = 0; last = e.timeStamp;
    if (hit.c) Object.assign(g, { start: hit.c.start, off: hit.c.off, len: hit.c.len, fi: hit.c.fi, fo: hit.c.fo, t0: hit.t });
    // 꾹 눌러 끌면 지나간 조각을 모두 고르고, 끌지 않고 떼면 붙여넣기나 그 조각 고르기. 이미 고른 조각은 꾹 누른 채 끌어 옮기는 일이 많아 뺀다
    const mine = hit.c && (app.mode === 'multi' ? app.multi.has(hit.c.id) : hit.c.id === app.clip);
    if (!app.rec && (!app.mode || app.mode === 'multi') && ['row', 'none', 'clip'].includes(hit.k)) press = setTimeout(() => {
      if (!g || g.moved || pts.size !== 1) return;
      held(); if (mine) { g.long = true; return; }
      g.k = 'box'; g.row = rowAt(y); g.base = app.mode === 'multi' ? new Set(app.multi) : new Set(); g.lx = x; g.ly = y; TL.box = g; closeMenu(); redraw();
    }, 450);
    // 곡 표시는 꾹 누른 채 끌어 옮긴다
    if (!app.rec && hit.k === 'mark') press = setTimeout(() => { if (!g || g.moved || pts.size !== 1) return; held(); g.k = 'mk'; g.t0 = hit.m.t; TL.mk = hit.m; redraw(); }, 450);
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
    if (g.k === 'box') {
      if (first) { hold(); g.edit = true; if (app.mode !== 'multi') startMulti(0); }
      g.lx = x; g.ly = y; box(x, y);
      const o = edge; edge = x > TL.w - 28 ? 1 : x < 28 ? -1 : 0; if (edge && !o) edging();
      return;
    }
    // 녹음 중에는 위아래로 둘러보기만 된다
    if (!app.rec && ['ra', 'rb', 'auto', 'l', 'r', 'fi', 'fo', 'mk'].includes(g.k) || (g.k === 'clip' && !app.rec && (app.mode === 'multi' ? app.multi.has(g.hit.c.id) : app.clip === g.hit.c.id && app.mode !== 'stretch'))) {
      if (first) { hold(); g.edit = true; TL.drag = true; closeMenu(); if (app.mode === 'multi') g.all = app.song.tracks.flatMap((t) => t.clips.filter((c) => app.multi.has(c.id)).map((c) => [t, c, c.start])); }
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
    const m = g; g = null; edge = 0; TL.drag = false; TL.box = TL.mk = null; TL.fade = '';
    if (m.k === 'box') {
      if (m.moved) { if (!app.multi.size) { setMode(''); toast('고른 조각이 없습니다. 조각 위로 지나가게 끌어 주세요.'); } else multiBar(); redraw(); rest(); return; }
      redraw(); if (e.type === 'pointercancel') return;
      if (app.mode === 'multi') { if (m.hit.c) { app.multi.add(m.hit.c.id); multiBar(); } } else if (m.hit.t && (app.copy || !m.hit.c && gapAt(m.hit.t, m.f0))) openPaste(m.hit.t, m.f0, m.x, m.y); else if (m.hit.c) startMulti(m.hit.c.id); else toast('누른 채 끌면 조각을 여러 개 고릅니다.');
      return;
    }
    if (m.long && !m.moved && e.type !== 'pointercancel') { if (app.mode !== 'multi') startMulti(m.hit.c.id); else if (app.multi.size > 1) moreSheet(); return; }
    if (m.edit) {
      if (TL.st) { stretchTo(m.hit.t, m.hit.c, TL.st); rest(); return; }
      if (m.all) { for (const [t, c] of m.all) settle(app.song, t, c); commit(); rest(); return; }
      if (m.k === 'clip' && m.hit.t !== m.t0) freeze(m.hit.c);
      if (m.k === 'clip' || m.k === 'l' || m.k === 'r') settle(app.song, m.hit.t, m.hit.c);
      if (m.k === 'mk') app.song.marks.sort((a, b) => a.t - b.t);
      if (m.k !== 'ra' && m.k !== 'rb') commit();
      rest(); return;
    }
    if (e.type === 'pointercancel') { redraw(); rest(); return; }
    if (m.k === 'mk') { redraw(); markSheet(); return; }
    if (m.moved) {
      if (m.axis !== 'y' && !app.rec && Math.abs(vel) > 0.25) {
        let v = vel * 16; const go = () => { v *= 0.94; const o = app.pos; tlMove(-v, 0); if (Math.abs(v) > 0.4 && app.pos !== o) TL.spin = requestAnimationFrame(go); else { TL.spin = 0; rest(); } }; go();
      } else rest();
      return;
    }
    if (app.rec) return;
    if (app.mode === 'multi') { if (m.hit.c) { if (!app.multi.delete(m.hit.c.id)) app.multi.add(m.hit.c.id); multiBar(); redraw(); return; } if (m.k === 'name' || m.k === 'fxbtn' || m.k === 'row') return; }
    if (m.k === 'auto') {
      const t = m.hit.t;
      if (m.hit.p) t.autos.splice(t.autos.indexOf(m.hit.p), 1);
      else { t.autos.push({ t: Math.max(0, Math.round(fOf(m.x))), v: clamp(1.5 * (1 - (m.y - m.hit.y0 - 10) / (ROW - 21)), 0, 1.5) }); t.autos.sort((a, b) => a.t - b.t); }
      commit(); return;
    }
    if (m.k === 'ruler' || m.k === 'ra' || m.k === 'rb') { setPos(Math.max(0, snap(fOf(m.x)))); return; }
    if (m.k === 'mark') { setPos(m.hit.m.t); tip('mark', '곡 표시를 꾹 눌러 끌면 자리를 옮깁니다.'); return; }
    if (m.k === 'fxbtn') { selectTrack(m.hit.t.id); openFx(); return; }
    if (m.k === 'name') { if (app.sel === m.hit.t.id) trackSheet(); else selectTrack(m.hit.t.id); return; }
    if (m.hit.t) selectTrack(m.hit.t.id);
    selectClip(m.hit.c && (app.mode === 'stretch' || m.hit.c.id !== app.clip) ? m.hit.c.id : 0);
  };
  cv.onpointerup = up; cv.onpointercancel = up;
  cv.onwheel = (e) => { e.preventDefault(); if (e.ctrlKey) { TL.fpp = clamp(TL.fpp * (e.deltaY > 0 ? 1.15 : 0.87), 24, SR * 2); redraw(); } else if (!app.playing && !app.rec) tlMove(e.deltaX, e.deltaY); else tlMove(0, e.deltaY); };
  headTouch();
}
/* 왼쪽 트랙 그림: 밀면 트랙이 넘어가고, 꾹 눌러 끌면 순서가 바뀐다 */
function headTouch() {
  const hw = $('headsWrap'); let hy = null, hm = false, press = 0, L = null;
  const move = () => {
    const s = app.song, n = s.tracks.length; L.top = clamp(L.i * ROW + L.y - L.y0 + TL.sy - L.sy, -ROW / 4, (n - 0.75) * ROW);
    const j = clamp(Math.round(L.top / ROW), 0, n - 1), o = s.tracks.indexOf(L.t);
    if (j !== o) { s.tracks.splice(o, 1); s.tracks.splice(j, 0, L.t); s.tracks.forEach((t, k) => { if (t !== L.t) L.els.get(t).style.top = k * ROW + 'px'; }); }
    L.el.style.top = L.top + 'px'; redraw();
  };
  const edge = () => { if (!L) return; const r = hw.getBoundingClientRect(), d = L.y < r.top + 30 ? -5 : L.y > r.bottom - 30 ? 5 : 0; if (d) { tlMove(0, d); move(); } L.f = requestAnimationFrame(edge); };
  const lift = (el, id) => {
    const s = app.song, i = [...$('heads').children].indexOf(el), t = s && s.tracks[i]; if (!t || app.rec || app.busy) return;
    held(); hm = true; closeMenu(); closePaste(); TL.drag = true; app.sel = t.id;
    L = TL.lift = { t, el, i, y: hy, y0: hy, sy: TL.sy, top: i * ROW, was: s.tracks.slice(), song: s, els: new Map(s.tracks.map((q, k) => [q, $('heads').children[k]])) };
    for (const q of $('heads').children) q.classList.toggle('on', q === el); el.classList.add('lift'); hw.setPointerCapture(id); L.f = requestAnimationFrame(edge); redraw();
  };
  const end = (ok) => {
    clearTimeout(press); hy = null; if (!L) return;
    const q = L; cancelAnimationFrame(q.f); L = TL.lift = null; TL.drag = false; if (app.song !== q.song) return;
    if (!ok) app.song.tracks.splice(0, q.was.length, ...q.was);
    renderHeads(); commit(); redraw();
  };
  hw.addEventListener('pointerdown', (e) => {
    if (L) return; hy = e.clientY; hm = false; clearTimeout(press); const el = e.target.closest('.head');
    if (el && !app.rec && !app.busy && !app.mode && app.song.tracks.length > 1) press = setTimeout(() => lift(el, e.pointerId), 400);
  });
  hw.addEventListener('pointermove', (e) => { if (hy == null || !e.buttons) return; if (L) { hy = L.y = e.clientY; move(); return; } if (Math.abs(e.clientY - hy) >= 8) clearTimeout(press); if (!hm && Math.abs(e.clientY - hy) < 8) return; hm = true; tlMove(0, hy - e.clientY); hy = e.clientY; });
  hw.addEventListener('pointerup', () => end(true)); hw.addEventListener('pointercancel', () => end(false));
  hw.addEventListener('click', (e) => { if (hm) { e.stopPropagation(); hm = false; } }, true);
}
