'use strict';
/* 시간 줄: 맨 위는 완성 영상의 장면, 아래는 영상마다 파형. 메인으로 쓰이는 부분만 강조색 */
const TL = {
  zoom: 1, RULE: 20, TOP: 34, ROW: 36,
  view() { const el = $('#tl'); return { w: el.clientWidth, x: el.scrollLeft, pps: el.clientWidth * TL.zoom / Math.max(1, Model.total()) }; },
  setZoom(z) {
    TL.zoom = clamp(z, 1, Math.max(1, Model.total() / 5));
    const el = $('#tl'); $('#tlIn').style.width = el.clientWidth * TL.zoom + 'px';
    el.style.touchAction = TL.zoom > 1 ? 'pan-x pan-y' : 'pan-y';
    el.scrollLeft = Player.T * TL.view().pps - el.clientWidth / 2;
    TL.draw();
  },
  draw() {
    const cv = $('#tlc'), { w, x, pps } = TL.view(); if (!w) return;
    const dpr = window.devicePixelRatio || 1, h = TL.RULE + TL.TOP + TL.ROW * P.clips.length + 4;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    const g = cv.getContext('2d'), css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
    const ac = col('--ac'), on = col('--on-ac'), s2 = col('--s2'), tx = col('--tx'), tx2 = col('--tx2'), font = css.getPropertyValue('--font');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.textBaseline = 'middle';
    const X = t => t * pps - x, segs = Model.segs(Model.mainAt, 0, Model.total());
    g.fillStyle = tx2; g.font = '12px ' + font;
    const step = [1, 2, 5, 10, 30, 60, 120, 300, 600, 1800].find(s => s * pps > 60) || 3600;
    for (let t = Math.max(0, Math.floor(x / pps / step) * step); X(t) < w; t += step) { g.fillRect(X(t), 14, 1, 6); g.fillText(tc(t, 0), X(t) + 4, 9); }
    g.font = '600 14px ' + font;
    for (const s of segs) {
      const a = X(s.a), b = X(s.b); if (b < 0 || a > w || !s.c) continue;
      g.fillStyle = ac; g.fillRect(a + 0.5, TL.RULE + 2, Math.max(1, b - a - 1), TL.TOP - 6);
      if (b - a > 18) { g.fillStyle = on; g.fillText(P.clips.indexOf(s.c) + 1, Math.max(a, 0) + 6, TL.RULE + TL.TOP / 2 - 1); }
    }
    P.clips.forEach((c, i) => {
      const y = TL.RULE + TL.TOP + i * TL.ROW, hh = TL.ROW - 4;
      if (!Model.placed(c)) { g.fillStyle = tx2; g.fillText(`${i + 1}  시간을 맞추지 못했습니다`, 8, y + hh / 2); return; }
      const a = Math.max(0, X(c.off)), b = Math.min(w, X(Model.end(c))); if (b <= 0 || a >= w) return;
      g.fillStyle = s2; g.fillRect(a, y, b - a, hh);
      for (const s of segs) if (s.c === c) { const p = Math.max(a, X(s.a)), q = Math.min(b, X(s.b)); if (q > p) { g.globalAlpha = 0.45; g.fillStyle = ac; g.fillRect(p, y, q - p, hh); g.globalAlpha = 1; } }
      if (c.wave && c.wave.length) {
        g.fillStyle = tx; g.globalAlpha = 0.6;
        for (let px = Math.floor(a); px < b; px += 2) {
          const t0 = Model.local(c, (px + x) / pps) * c.waveRate, t1 = Math.max(t0 + 1, t0 + 2 / pps * c.waveRate);
          let v = 0;
          for (let k = Math.max(0, Math.floor(t0)); k < t1 && k < c.wave.length; k++) if (c.wave[k] > v) v = c.wave[k];
          g.fillRect(px, y + hh / 2 - v * hh * 0.45, 1, Math.max(1, v * hh * 0.9));
        }
        g.globalAlpha = 1;
      }
      g.fillStyle = 'rgba(10,14,17,.8)'; g.fillRect(a, y, 22, hh);
      g.fillStyle = tx; g.fillText(String(i + 1), a + 7, y + hh / 2);
    });
    /* 내보내지 않는 앞뒤는 어둡게 */
    g.fillStyle = 'rgba(10,14,17,.72)';
    if (P.in > 0) g.fillRect(0, TL.RULE, Math.max(0, X(P.in)), h);
    if (P.out != null) g.fillRect(X(P.out), TL.RULE, Math.max(0, w - X(P.out)), h);
    g.fillStyle = '#fff'; g.fillRect(Math.round(X(Player.T)) - 1, 0, 2, h);
  },
  /* 재생할 때 흰 선이 화면 밖으로 나가면 따라감 */
  follow() { const el = $('#tl'), { w, x, pps } = TL.view(), px = Player.T * pps - x; if (Player.on && TL.zoom > 1 && (px > w * 0.9 || px < 0)) el.scrollLeft = Player.T * pps - w * 0.1; },
  init() {
    const el = $('#tl'); let down = false;
    const go = e => { const r = el.getBoundingClientRect(); Player.seek((e.clientX - r.left + el.scrollLeft) / TL.view().pps); };
    /* 스크롤 막대를 누른 것은 뺌 */
    el.addEventListener('pointerdown', e => { if (e.button || e.clientY - el.getBoundingClientRect().top > el.clientHeight) return; down = true; if (e.pointerType === 'mouse') { el.setPointerCapture(e.pointerId); go(e); } });
    el.addEventListener('pointermove', e => { if (down && (e.pointerType === 'mouse' || TL.zoom === 1)) go(e); });
    el.addEventListener('pointerup', e => { if (down && e.pointerType !== 'mouse') go(e); down = false; });
    el.addEventListener('pointercancel', () => { down = false; });
    el.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); TL.setZoom(TL.zoom * (e.deltaY < 0 ? 1.25 : 0.8)); } }, { passive: false });
    el.addEventListener('scroll', TL.draw);
    new ResizeObserver(() => { $('#tlIn').style.width = el.clientWidth * TL.zoom + 'px'; TL.draw(); }).observe(el);
  }
};
