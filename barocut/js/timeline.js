'use strict';
/* 시간 줄: 가운데 세로선이 지금 시각입니다. 밀어서 넘겨 보고, 누르면 고르고, 고른 것의 양 끝을 끌어 길이를 바꿉니다. */
const Timeline = (() => {
  let root, sc, inner, H;
  let pps = 60, fitDone = false, progScroll = false, lastSeekT = -1;
  const ROW = { clip: 60, text: 30, blur: 30, music: 30 };
  const ROWNAME = { text: '글자', blur: '가리기', music: '음악' };
  const thumbs = new Map();
  let thumbQ = [], thumbBusy = false;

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
    /* 꾹 눌러 든 뒤나 끄는 동안에는 시간 줄이 밀리지 않게 */
    inner.addEventListener('touchmove', e => { if ((lp && lp.armed) || drag.on) e.preventDefault(); }, { passive: false });
    inner.addEventListener('contextmenu', e => { if (e.target.closest('.it')) e.preventDefault(); });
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
      el.addEventListener('click', e => { e.stopPropagation(); if (drag.moved || Date.now() < noClick) return; H.onSelect({ type: el.dataset.type, id: el.dataset.id }); });
      el.addEventListener('pointerdown', e => onDown(e, el));
      el.addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType !== 'touch' && !lp) { H.onSelect({ type: el.dataset.type, id: el.dataset.id }); H.onMenu && H.onMenu({ type: el.dataset.type, id: el.dataset.id }); } });
    });
    paintThumbs();
  }

  /* 다시 그리지 않고 자리만 옮김 (끄는 동안 손가락을 놓치지 않게) */
  function relayout() {
    const P = H.getP(); if (!P) return;
    const vw = sc.clientWidth || 360, half = vw / 2, dur = Render.duration(P);
    const put = (type, id, t0, t1, min) => { const el = inner.querySelector(`.it.${type}[data-id="${id}"]`); if (el) { el.style.left = (half + t0 * pps) + 'px'; el.style.width = Math.max(min, (t1 - t0) * pps) + 'px'; } };
    Render.layout(P).L.forEach(({ c, start, end }) => put('clip', c.id, start, end, 4));
    (P.texts || []).forEach(x => put('text', x.id, x.t0, x.t1, 6));
    (P.blurs || []).forEach(x => put('blur', x.id, x.t0, x.t1, 6));
    (P.music || []).forEach(x => put('music', x.id, x.t0, x.t0 + (x.out - x.in), 6));
    inner.style.width = (dur * pps + vw) + 'px';
  }
  const itemOf = (type, id) => {
    const P = H.getP();
    return type === 'clip' ? P.clips.find(c => c.id === id) : type === 'text' ? P.texts.find(x => x.id === id) : type === 'blur' ? P.blurs.find(x => x.id === id) : P.music.find(x => x.id === id);
  };

  /* ---------- 끌기·꾹 누르기 ----------
     고른 것의 양 끝(손잡이)은 바로 끌어 길이를 바꾸고, 고른 글자·가리기·음악은 바로 끌어 옮깁니다.
     어느 것이든 꾹 누르면 들려서 옮길 수 있고(영상은 순서 바꾸기), 그냥 떼면 메뉴가 열립니다. */
  const drag = { on: false, moved: false };
  let lp = null, noClick = 0;
  const LP_MS = 420, SLOP = 10;
  function onDown(e, el) {
    if (e.button > 0 || drag.on || lp) return;
    const sel = H.getSel(), type = el.dataset.type, id = el.dataset.id;
    const h = e.target.dataset && e.target.dataset.h;
    const isSel = sel && sel.id === id;
    if (isSel && (h || type !== 'clip')) return startDrag(e, el, h);
    const x0 = e.clientX, y0 = e.clientY;
    lp = { el, type, id, x0, y0, armed: false, moved: false, pid: e.pointerId };
    lp.timer = setTimeout(() => arm(), LP_MS);
    window.addEventListener('pointermove', lpMove, true);
    window.addEventListener('pointerup', lpUp, true);
    window.addEventListener('pointercancel', lpCancel, true);
  }
  function lpOff() {
    window.removeEventListener('pointermove', lpMove, true);
    window.removeEventListener('pointerup', lpUp, true);
    window.removeEventListener('pointercancel', lpCancel, true);
    if (lp) { clearTimeout(lp.timer); if (lp.el) lp.el.classList.remove('lift'); }
    if (mark) { mark.remove(); mark = null; }
    stopAuto();
    lp = null;
  }
  function arm() {
    if (!lp) return;
    lp.armed = true;
    try { navigator.vibrate && navigator.vibrate(12); } catch (err) {}
    lp.el.classList.add('lift');
    try { lp.el.setPointerCapture(lp.pid); } catch (err) {}
    lp.item = itemOf(lp.type, lp.id);
    lp.orig = lp.item ? JSON.parse(JSON.stringify(lp.item)) : null;
    lp.scroll0 = sc.scrollLeft;
  }
  function lpCancel() { lpOff(); }
  function lpMove(ev) {
    if (!lp || ev.pointerId !== lp.pid) return;
    const dx = ev.clientX - lp.x0, dy = ev.clientY - lp.y0;
    if (!lp.armed) { if (Math.hypot(dx, dy) > SLOP) lpOff(); return; }
    ev.preventDefault();
    if (Math.abs(dx) > 4) lp.moved = true;
    if (!lp.moved || !lp.item) return;
    lp.lastX = ev.clientX;
    autoScroll(ev.clientX);
    follow();
  }
  /* 손가락 위치(스크롤 포함)에 맞춰 옮김 */
  function follow() {
    if (!lp || !lp.item) return;
    const dt = ((lp.lastX - lp.x0) + (sc.scrollLeft - lp.scroll0)) / pps;
    if (lp.type === 'clip') {
      lp.el.style.transform = `translateX(${dt * pps}px)`;
      lp.to = dropIndex(dt);
      return;
    }
    Object.assign(drag, { item: lp.item, orig: lp.orig, type: lp.type, h: undefined });
    applyDrag(dt); relayout(); H.onChange(false);
  }
  function lpUp(ev) {
    if (!lp || ev.pointerId !== lp.pid) return;
    const L = lp; lpOff();
    if (!L.armed) return;
    noClick = Date.now() + 400;
    ev.preventDefault();
    L.el.style.transform = '';
    const s = { type: L.type, id: L.id };
    if (!L.moved) { H.onSelect(s); if (H.onMenu) H.onMenu(s); return; }
    if (L.type === 'clip') { if (H.onReorder && L.to != null) H.onReorder(L.id, L.to); else render(); }
    else { H.onSelect(s); H.onChange(true); }
  }
  /* 영상을 끌어다 놓을 자리: 다른 클립들의 가운데를 기준으로 셈 */
  let mark = null;
  function dropIndex(dt) {
    const P = H.getP(), { L } = Render.layout(P);
    const me = L.find(x => x.c.id === lp.id); if (!me) return null;
    const mid = (me.start + me.end) / 2 + dt;
    const others = L.filter(x => x.c.id !== lp.id);
    let idx = others.findIndex(x => mid < (x.start + x.end) / 2);
    if (idx < 0) idx = others.length;
    const curIdx = L.indexOf(me), half = (sc.clientWidth || 360) / 2;
    const at = idx <= curIdx ? (others[idx] ? others[idx].start : me.start) : others[idx - 1].end;
    if (!mark) { mark = document.createElement('div'); mark.className = 'drop-mark'; inner.appendChild(mark); }
    mark.hidden = idx === curIdx;
    mark.style.left = (half + at * pps - 2) + 'px';
    return idx;
  }
  let autoRaf = 0, autoV = 0;
  function autoScroll(x) {
    const r = sc.getBoundingClientRect(), edge = 48;
    autoV = x < r.left + edge ? -Math.ceil((r.left + edge - x) / 4) : x > r.right - edge ? Math.ceil((x - (r.right - edge)) / 4) : 0;
    if (autoV && !autoRaf) {
      const tick = () => { if (!autoV || !lp) { autoRaf = 0; return; } sc.scrollLeft += autoV; follow(); autoRaf = requestAnimationFrame(tick); };
      autoRaf = requestAnimationFrame(tick);
    }
  }
  function stopAuto() { autoV = 0; if (autoRaf) cancelAnimationFrame(autoRaf); autoRaf = 0; }

  /* 고른 것을 바로 끌기 (손잡이로 길이, 몸통으로 옮기기) */
  function startDrag(e, el, h) {
    const type = el.dataset.type;
    const item = itemOf(type, el.dataset.id);
    if (!item) return;
    e.preventDefault(); e.stopPropagation();
    Object.assign(drag, { on: true, moved: false, x0: e.clientX, type, h, item, orig: JSON.parse(JSON.stringify(item)), el, pid: e.pointerId, scroll0: sc.scrollLeft });
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    const move = ev => {
      if (ev.pointerId !== drag.pid) return;
      const dx = ev.clientX - drag.x0; if (Math.abs(dx) > 3) drag.moved = true;
      if (!drag.moved) return;
      ev.preventDefault();
      applyDrag(dx / pps);
      relayout(); H.onChange(false);
    };
    const up = ev => {
      if (ev.pointerId !== drag.pid) return;
      window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
      drag.on = false;
      if (drag.moved) { noClick = Date.now() + 300; H.onChange(true); }
      setTimeout(() => { drag.moved = false; }, 30);
    };
    window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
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
  /* 썸네일은 파일에서 직접 꺼냄 (클립마다 한 번에, 다 쓰면 바로 닫아서 휴대폰의 영상 풀기 장치를 붙잡지 않음) */
  const thumbBad = new Map();
  let mediaMod = null;
  async function pump() {
    if (thumbBusy) return; thumbBusy = true;
    try {
      while (thumbQ.length) {
        const m = thumbQ[0].m;
        const jobs = thumbQ.filter(j => j.m === m);
        thumbQ = thumbQ.filter(j => j.m !== m);
        const todo = jobs.filter(j => !thumbs.has(j.key) && !(thumbBad.get(j.key) > Date.now()));
        const byKey = new Map();
        todo.forEach(j => { if (!byKey.has(j.key)) byKey.set(j.key, j.at); });
        if (byKey.size) {
          const list = [...byKey.entries()].sort((x, y) => x[1] - y[1]);
          let got = 0;
          try {
            if (m.kind === 'image') { const c = makeImageThumb(m); list.forEach(([k]) => c && thumbs.set(k, c)); got = c ? list.length : 0; }
            else {
              if (!Player.playing) Player.release();
              mediaMod = mediaMod || await import('./media.mjs?v=5');
              let i = 0;
              for await (const f of mediaMod.frames(m, list.map(x => x[1]), 120)) {
                const k = list[i++][0];
                const c = copyThumb(f);
                if (c) { thumbs.set(k, c); got++; }
                jobs.forEach(j => { if (j.key === k && c && j.g.canvas.isConnected) drawThumb(j.g, c, j.x, j.tw); });
              }
            }
          } catch (e) { console.warn('썸네일', e); }
          list.forEach(([k]) => { if (!thumbs.has(k)) thumbBad.set(k, Date.now() + 20000); });
        }
        jobs.forEach(j => { const c = thumbs.get(j.key); if (c && j.g.canvas.isConnected) drawThumb(j.g, c, j.x, j.tw); });
      }
    } finally { thumbBusy = false; }
  }
  function copyThumb(f) {
    if (!f) return null;
    const w = f.videoWidth || f.width, h = f.videoHeight || f.height; if (!w || !h) return null;
    const c = document.createElement('canvas'), s = 120 / Math.max(w, h);
    c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    try { c.getContext('2d').drawImage(f, 0, 0, c.width, c.height); } catch (e) { return null; }
    return c;
  }
  function makeImageThumb(m) { return m.img ? copyThumb(m.img) : null; }
  return { init, render, setTime, zoom(f) { setPps(pps * f); }, fit() { fitDone = false; render(); }, get pps() { return pps; } };
})();
