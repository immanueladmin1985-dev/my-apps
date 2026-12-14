'use strict';
/* 시간 줄: 가운데 세로선이 지금 시각입니다. 밀어서 넘겨 보고, 누르면 고르고, 고른 것의 양 끝을 끌어 길이를 바꿉니다. */
const Timeline = (() => {
  let root, sc, inner, H;
  let pps = 60, fitDone = false, progScroll = false, lastSeekT = -1;
  const ROW = { clip: 60, text: 30, blur: 30, music: 30 };
  const ROWNAME = { text: '글자', blur: '가리기', music: '음악' };
  const thumbs = new Map();
  let thumbQ = [], thumbBusy = false, thumbVid = null;

  function init(opts) {
    H = opts; root = $('#tl'); sc = $('#tlScroll'); inner = $('#tlIn');
    sc.addEventListener('scroll', () => {
      if (progScroll) { progScroll = false; return; }
      const t = sc.scrollLeft / pps;
      if (Math.abs(t - lastSeekT) > 1e-3) { lastSeekT = t; H.onScrub(t); }
    }, { passive: true });
    sc.addEventListener('click', e => {
      if (e.target.closest('.it') || drag.moved) return;
      H.onSelect(null);
    });
    /* 두 손가락으로 벌리고 오므리기, PC는 Ctrl+휠 */
    let pinch = null;
    sc.addEventListener('touchstart', e => { if (e.touches.length === 2) pinch = { d: dist(e.touches), p: pps, t: H.time() }; }, { passive: true });
    sc.addEventListener('touchmove', e => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault(); setPps(pinch.p * dist(e.touches) / pinch.d, pinch.t);
    }, { passive: false });
    sc.addEventListener('touchend', e => { if (e.touches.length < 2) pinch = null; });
    sc.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); setPps(pps * (e.deltaY < 0 ? 1.12 : 1 / 1.12), H.time()); }
      else if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); sc.scrollLeft += e.deltaY; }
    }, { passive: false });
    window.addEventListener('resize', () => render());
  }
  const dist = T => Math.hypot(T[0].clientX - T[1].clientX, T[0].clientY - T[1].clientY);
  function setPps(v, keepT) {
    pps = clamp(v, 8, 400); render(); setTime(keepT == null ? H.time() : keepT, true);
  }
  function fit() {
    const P = H.getP(), d = Render.duration(P) || 10;
    pps = clamp((sc.clientWidth || 360) * 0.7 / d, 8, 200); fitDone = true;
  }
  function setTime(t, force) {
    const x = t * pps;
    if (force || Math.abs(sc.scrollLeft - x) > 0.5) { progScroll = true; sc.scrollLeft = x; lastSeekT = t; }
  }

  /* 겹치는 것은 줄을 나눠 놓음 */
  function lanes(items) {
    const ends = []; const out = new Map();
    [...items].sort((a, b) => a.t0 - b.t0).forEach(it => {
      let l = ends.findIndex(e => e <= it.t0 + 1e-3); if (l < 0) { l = ends.length; ends.push(0); }
      ends[l] = it.t1; out.set(it.id, l);
    });
    return { map: out, n: Math.max(1, ends.length) };
  }

  function render() {
    if (!H) return;
    const P = H.getP(), M = H.getM(), sel = H.getSel();
    if (!P) return;
    if (!fitDone) fit();
    const vw = sc.clientWidth || 360, half = vw / 2, dur = Render.duration(P);
    const width = dur * pps;
    let html = '', y = 22;
    /* 눈금 */
    const step = [0.5, 1, 2, 5, 10, 15, 30, 60, 120].find(s => s * pps >= 56) || 120;
    let ruler = '';
    for (let s = 0; s <= dur + 1e-6; s += step) ruler += `<span class="tick" style="left:${half + s * pps}px">${tc(s, step < 1 ? 1 : 0)}</span>`;
    html += `<div class="ruler" style="width:${width + vw}px">${ruler}</div>`;
    /* 영상 줄 */
    const { L } = Render.layout(P);
    html += `<div class="row row-clip" style="top:${y}px;height:${ROW.clip}px">`;
    L.forEach(({ c, start, end }) => {
      const m = M[c.mid] || {}, on = sel && sel.type === 'clip' && sel.id === c.id;
      const w = Math.max(4, (end - start) * pps);
      html += `<div class="it clip${on ? ' on' : ''}${m.missing ? ' miss' : ''}" data-type="clip" data-id="${c.id}" style="left:${half + start * pps}px;width:${w}px">
        <canvas class="th" width="${Math.min(4096, Math.round(w))}" height="60"></canvas>
        ${c.mute || c.vol === 0 ? `<span class="badge">${ic('volume-x')}</span>` : ''}
        ${m.kind === 'image' ? `<span class="badge l">${ic('image')}</span>` : ''}
        ${on ? '<span class="hd l" data-h="l"></span><span class="hd r" data-h="r"></span>' : ''}</div>`;
    });
    if (!L.length) html += `<div class="row-empty" style="left:${half}px">영상을 넣어 주세요</div>`;
    html += '</div>';
    y += ROW.clip + 8;
    /* 글자·가리기·음악 줄 */
    const rows = [
      ['text', P.texts || [], it => it.kind === 'cap' ? '' : ''],
      ['blur', P.blurs || []],
      ['music', (P.music || []).map(mu => ({ id: mu.id, t0: mu.t0, t1: mu.t0 + (mu.out - mu.in), mu }))]
    ];
    for (const [type, items] of rows) {
      if (!items.length) continue;
      const ln = lanes(items), rh = ROW[type];
      html += `<div class="row row-${type}" style="top:${y}px;height:${ln.n * rh}px"><span class="row-n">${ROWNAME[type]}</span>`;
      for (const it of items) {
        const on = sel && sel.type === type && sel.id === it.id;
        const label = type === 'text' ? (it.text || '').replace(/\s+/g, ' ') : type === 'blur' ? '가리기' : ((M[it.mu.mid] || {}).name || '음악');
        const cls = type === 'text' && it.kind === 'cap' ? ' cap' : '';
        html += `<div class="it ${type}${cls}${on ? ' on' : ''}" data-type="${type}" data-id="${it.id}" style="left:${half + it.t0 * pps}px;width:${Math.max(6, (it.t1 - it.t0) * pps)}px;top:${ln.map.get(it.id) * rh + 2}px;height:${rh - 4}px"><span class="one">${esc(label)}</span>${on ? '<span class="hd l" data-h="l"></span><span class="hd r" data-h="r"></span>' : ''}</div>`;
      }
      html += '</div>';
      y += ln.n * rh + 6;
    }
    inner.style.width = (width + vw) + 'px';
    inner.style.height = (y + 4) + 'px';
    inner.innerHTML = html;
    $$('.it', inner).forEach(el => {
      el.addEventListener('click', e => { e.stopPropagation(); if (drag.moved) return; H.onSelect({ type: el.dataset.type, id: el.dataset.id }); });
      el.addEventListener('pointerdown', e => startDrag(e, el));
    });
    paintThumbs();
  }

  /* ---------- 끌기 (고른 것만) ---------- */
  const drag = { on: false, moved: false };
  function startDrag(e, el) {
    const sel = H.getSel();
    if (!sel || sel.id !== el.dataset.id) return;
    const h = e.target.dataset && e.target.dataset.h;
    const type = el.dataset.type;
    if (type === 'clip' && !h) return;
    e.preventDefault(); e.stopPropagation();
    const P = H.getP();
    const item = type === 'clip' ? P.clips.find(c => c.id === sel.id) : type === 'text' ? P.texts.find(x => x.id === sel.id) : type === 'blur' ? P.blurs.find(x => x.id === sel.id) : P.music.find(x => x.id === sel.id);
    if (!item) return;
    Object.assign(drag, { on: true, moved: false, x0: e.clientX, type, h, item, orig: JSON.parse(JSON.stringify(item)), el });
    el.setPointerCapture && el.setPointerCapture(e.pointerId);
    const move = ev => {
      const dx = ev.clientX - drag.x0; if (Math.abs(dx) > 3) drag.moved = true;
      if (!drag.moved) return;
      applyDrag(dx / pps);
      H.onChange(false); render();
    };
    const up = () => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      drag.on = false;
      if (drag.moved) H.onChange(true);
      setTimeout(() => { drag.moved = false; }, 30);
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  function snapT(t, ignore) {
    const P = H.getP(), cands = [H.time(), 0];
    Render.layout(P).L.forEach(x => { cands.push(x.start, x.end); });
    (P.texts || []).concat(P.blurs || []).forEach(x => { if (x.id !== ignore) cands.push(x.t0, x.t1); });
    const lim = 8 / pps;
    let best = t, bd = lim;
    cands.forEach(c => { const d = Math.abs(c - t); if (d < bd) { bd = d; best = c; } });
    return best;
  }
  function applyDrag(dt) {
    const { type, h, item, orig } = drag, M = H.getM();
    const P = H.getP(), dur = Render.duration(P);
    if (type === 'clip') {
      const m = M[item.mid] || {}, max = m.kind === 'image' ? 600 : (m.dur || orig.out);
      if (h === 'l') item.in = clamp(orig.in + dt, m.kind === 'image' ? 0 : 0, orig.out - 0.2);
      else item.out = clamp(orig.out + dt, orig.in + 0.2, max);
      if (m.kind === 'image') { item.out = item.out - item.in; item.in = 0; }
      return;
    }
    if (type === 'music') {
      const m = M[item.mid] || {}, mdur = m.dur || orig.out;
      if (h === 'l') { const d = clamp(dt, -orig.in, (orig.out - orig.in) - 0.3); item.in = orig.in + d; item.t0 = Math.max(0, orig.t0 + d); }
      else if (h === 'r') item.out = clamp(orig.out + dt, orig.in + 0.3, mdur);
      else item.t0 = Math.max(0, snapT(orig.t0 + dt, item.id));
      return;
    }
    const len = orig.t1 - orig.t0;
    if (h === 'l') item.t0 = clamp(snapT(orig.t0 + dt, item.id), 0, orig.t1 - 0.2);
    else if (h === 'r') item.t1 = clamp(snapT(orig.t1 + dt, item.id), orig.t0 + 0.2, Math.max(dur, orig.t1));
    else {
      let t0 = clamp(orig.t0 + dt, 0, Math.max(0, dur - len));
      const s0 = snapT(t0, item.id), s1 = snapT(t0 + len, item.id);
      if (s0 !== t0) t0 = s0; else if (s1 !== t0 + len) t0 = s1 - len;
      item.t0 = Math.max(0, t0); item.t1 = item.t0 + len;
    }
  }

  /* ---------- 클립 썸네일 ---------- */
  function paintThumbs() {
    const P = H.getP(), M = H.getM(); const { L } = Render.layout(P);
    thumbQ = [];
    L.forEach(({ c, start, end }) => {
      const el = inner.querySelector(`.it.clip[data-id="${c.id}"] canvas.th`); if (!el) return;
      const m = M[c.mid]; if (!m) return;
      const tw = 34, n = Math.max(1, Math.ceil(el.width / tw));
      const g = el.getContext('2d');
      for (let i = 0; i < n; i++) {
        const lt = c.in + ((i + 0.5) * tw / pps) * (c.speed || 1);
        const key = m.kind === 'image' ? m.id : m.id + '@' + (Math.round(Math.min(lt, c.out - 0.05) * 2) / 2);
        const hit = thumbs.get(key);
        if (hit) drawThumb(g, hit, i * tw, tw);
        else thumbQ.push({ key, m, at: Math.min(lt, c.out - 0.05), g, x: i * tw, tw });
      }
    });
    pump();
  }
  function drawThumb(g, img, x, tw) {
    const h = 60, iw = img.width, ih = img.height, s = Math.max(tw / iw, h / ih);
    g.save(); g.beginPath(); g.rect(x, 0, tw, h); g.clip();
    g.drawImage(img, x + (tw - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s); g.restore();
  }
  async function pump() {
    if (thumbBusy) return; thumbBusy = true;
    try {
      while (thumbQ.length) {
        const j = thumbQ.shift();
        let img = thumbs.get(j.key);
        if (!img) img = await makeThumb(j.m, j.at).catch(() => null);
        if (img) { thumbs.set(j.key, img); if (j.g.canvas.isConnected) drawThumb(j.g, img, j.x, j.tw); }
      }
    } finally { thumbBusy = false; }
  }
  function makeThumb(m, at) {
    if (m.kind === 'image') {
      if (!m.img) return Promise.resolve(null);
      const c = document.createElement('canvas'), s = 120 / Math.max(m.img.width, m.img.height);
      c.width = Math.max(1, m.img.width * s); c.height = Math.max(1, m.img.height * s); c.getContext('2d').drawImage(m.img, 0, 0, c.width, c.height);
      return Promise.resolve(c);
    }
    if (!m.url) return Promise.resolve(null);
    return new Promise(ok => {
      if (!thumbVid) { thumbVid = document.createElement('video'); thumbVid.muted = true; thumbVid.playsInline = true; thumbVid.preload = 'auto'; }
      const v = thumbVid; let done = false;
      const fin = () => { if (done) return; done = true; clearTimeout(to); v.onseeked = null; v.onloadeddata = null;
        if (!v.videoWidth) return ok(null);
        const c = document.createElement('canvas'), s = 120 / Math.max(v.videoWidth, v.videoHeight);
        c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
        try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); } catch (e) { return ok(null); }
        ok(c); };
      const to = setTimeout(fin, 4000);
      const go = () => { v.onseeked = fin; v.currentTime = Math.max(0.01, at); };
      if (v.dataset.src !== m.url) { v.dataset.src = m.url; v.src = m.url; v.onloadeddata = go; }
      else go();
    });
  }
  return { init, render, setTime, zoom(f) { setPps(pps * f); }, fit() { fitDone = false; render(); }, get pps() { return pps; } };
})();
