'use strict';
/* 한 장면 그리기: 미리 보기와 내보내기가 같은 함수를 씁니다. 좌표는 모두 화면 비율(0~1)로 저장합니다. */
const FMT = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };
const FMT_LABEL = { '9:16': '세로 (쇼츠)', '16:9': '가로', '1:1': '정사각', '4:5': '세로 4:5' };
const FONTS = {
  pre: { label: '프리텐다드', css: '"BCPre", "Pretendard Variable", Pretendard, sans-serif', w: 800 },
  jalnan: { label: '잘난체', css: '"BCJalnan", "Black Han Sans", sans-serif', w: 400 },
  maru: { label: '마루부리', css: '"BCMaru", serif', w: 700 }
};
const TSTYLES = {
  outline: '흰 글씨 테두리',
  yellow: '노란 글씨',
  box: '검은 띠',
  white: '흰 띠',
  shadow: '그림자만'
};
const TPL = { W: 1080, H: 1920, TOP: 271, FOOT: 1442, BG: '#004d65' };

const Render = (() => {
  let fontsP = null;
  function fonts() {
    if (fontsP) return fontsP;
    const L = [
      ['BCPre', 'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static/Pretendard-ExtraBold.otf', '800'],
      ['BCJalnan', 'https://cdn.jsdelivr.net/npm/@noonnu/yg-jalnan@0.1.0/fonts/yg-jalnan-normal.woff', '400'],
      ['BCMaru', 'https://cdn.jsdelivr.net/npm/@kfonts/maruburi-otf@0.1.0/src/MaruBuri-Bold.otf', '700']
    ];
    fontsP = Promise.all(L.map(([n, u, w]) => new FontFace(n, `url(${u})`, { weight: w }).load().then(f => { document.fonts.add(f); return true; }).catch(() => false)));
    return fontsP;
  }

  /* ctx.filter(흐림)를 정말 지원하는지 그려 보고 확인 (사파리는 속성만 있고 안 될 수 있음) */
  const canFilter = (() => {
    try {
      const c = document.createElement('canvas'); c.width = 9; c.height = 9;
      const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 9, 9);
      const s = document.createElement('canvas'); s.width = 9; s.height = 9;
      const sg = s.getContext('2d'); sg.fillStyle = '#fff'; sg.fillRect(4, 4, 1, 1);
      g.filter = 'blur(2px)'; g.drawImage(s, 0, 0);
      return g.getImageData(2, 4, 1, 1).data[0] > 0;
    } catch (e) { return false; }
  })();

  function size(P) { return FMT[P.fmt] || FMT['9:16']; }

  /* 시간 줄: 클립들이 차례로 이어짐 */
  function clipLen(c) { return Math.max(0.05, (c.out - c.in) / (c.speed || 1)); }
  function layout(P) {
    let t = 0; const L = [];
    for (const c of P.clips) { const d = clipLen(c); L.push({ c, start: t, end: t + d }); t += d; }
    return { L, dur: t };
  }
  function clipAt(P, t) {
    const { L, dur } = layout(P);
    if (!L.length) return null;
    t = clamp(t, 0, Math.max(0, dur - 1e-4));
    let i = L.findIndex(x => t < x.end); if (i < 0) i = L.length - 1;
    const x = L[i];
    return { c: x.c, i, start: x.start, end: x.end, local: x.c.in + (t - x.start) * (x.c.speed || 1) };
  }
  function duration(P) { return layout(P).dur; }

  /* 재사용 캔버스 */
  const pool = {};
  function tmp(name, w, h) {
    let c = pool[name]; if (!c) { c = pool[name] = document.createElement('canvas'); }
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (c.width !== w) c.width = w; if (c.height !== h) c.height = h;
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; g.globalAlpha = 1; g.clearRect(0, 0, w, h);
    return [c, g];
  }
  function srcSize(s) {
    if (!s) return [0, 0];
    if (s.videoWidth) return [s.videoWidth, s.videoHeight];
    if (s.naturalWidth) return [s.naturalWidth, s.naturalHeight];
    return [s.width || 0, s.height || 0];
  }

  /* 영상 칸 안에 원본을 맞춰 그림 */
  function placeRect(c, sw, sh, ax, ay, aw, ah) {
    const base = c.fit === 'contain' ? Math.min(aw / sw, ah / sh) : Math.max(aw / sw, ah / sh);
    const s = base * (c.zoom || 1), dw = sw * s, dh = sh * s;
    return [ax + (aw - dw) * (c.px == null ? 0.5 : c.px), ay + (ah - dh) * (c.py == null ? 0.5 : c.py), dw, dh];
  }
  function blurBackdrop(g, src, sw, sh, ax, ay, aw, ah) {
    const k = 24, s = Math.max(aw / sw, ah / sh);
    const [c, cg] = tmp('bd', aw / k, ah / k);
    const dw = sw * s / k, dh = sh * s / k;
    cg.imageSmoothingQuality = 'low';
    if (canFilter) cg.filter = 'blur(2px)';
    cg.drawImage(src, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(c, ax, ay, aw, ah);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(ax, ay, aw, ah); g.restore();
  }

  /* 영역 흐리게 (가리기) */
  function blurRegion(g, x, y, w, h, amt, shape) {
    const W = g.canvas.width, H = g.canvas.height;
    const r = Math.max(2, Math.round(Math.min(W, H) * (0.006 + 0.03 * amt)));
    const pad = r * 2;
    const sx = Math.max(0, Math.floor(x - pad)), sy = Math.max(0, Math.floor(y - pad));
    const ex = Math.min(W, Math.ceil(x + w + pad)), ey = Math.min(H, Math.ceil(y + h + pad));
    const bw = ex - sx, bh = ey - sy; if (bw < 2 || bh < 2) return;
    let out;
    if (canFilter) {
      const [a, ag] = tmp('br1', bw, bh); ag.drawImage(g.canvas, sx, sy, bw, bh, 0, 0, bw, bh);
      const [b, bg] = tmp('br2', bw, bh); bg.filter = `blur(${r}px)`; bg.drawImage(a, 0, 0); out = b;
    } else {
      const k = Math.max(2, r / 1.5);
      const [a, ag] = tmp('br1', bw / k, bh / k); ag.imageSmoothingQuality = 'high'; ag.drawImage(g.canvas, sx, sy, bw, bh, 0, 0, a.width, a.height);
      const [b, bg] = tmp('br2', bw, bh); bg.imageSmoothingQuality = 'high'; bg.drawImage(a, 0, 0, bw, bh); out = b;
    }
    g.save(); g.beginPath();
    if (shape === 'round') g.ellipse(x + w / 2, y + h / 2, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
    else if (g.roundRect) g.roundRect(x, y, w, h, Math.min(w, h) * 0.08); else g.rect(x, y, w, h);
    g.clip(); g.drawImage(out, sx, sy); g.restore();
  }

  /* 글자 줄 나누기: 띄어쓰기 기준, 너무 긴 낱말은 글자 단위 */
  function wrap(g, text, maxW) {
    const out = [];
    for (const para of String(text || '').split('\n')) {
      const words = para.split(/\s+/).filter(Boolean); let line = '';
      for (let w of words) {
        const t = line ? line + ' ' + w : w;
        if (g.measureText(t).width <= maxW) { line = t; continue; }
        if (line) { out.push(line); line = ''; }
        while (g.measureText(w).width > maxW && w.length > 1) {
          let n = w.length - 1; while (n > 1 && g.measureText(w.slice(0, n)).width > maxW) n--;
          out.push(w.slice(0, n)); w = w.slice(n);
        }
        line = w;
      }
      if (line || !words.length) out.push(line);
    }
    return out;
  }
  function textStyleOf(P, it) { return it.kind === 'cap' ? Object.assign({}, P.cap, { text: it.text, x: 0.5 }) : it; }
  /* 글자 상자 크기 재기 (화면에서 끌어 옮길 때도 씀) */
  function textBox(g, P, it, W, H) {
    const st = textStyleOf(P, it), f = FONTS[st.font] || FONTS.pre;
    const k = Math.min(W, H) / 1080, sz = (st.size || 64) * k;
    g.font = `${f.w} ${sz}px ${f.css}`;
    const lines = wrap(g, it.text, W * 0.88), lh = sz * 1.28;
    const widths = lines.map(l => g.measureText(l).width), bw = Math.max(1, ...widths);
    const cx = (st.x == null ? 0.5 : st.x) * W, cy = (st.y == null ? 0.5 : st.y) * H;
    return { st, f, sz, lines, lh, widths, cx, cy, x: cx - bw / 2, y: cy - lines.length * lh / 2, w: bw, h: lines.length * lh };
  }
  function drawText(g, P, it, W, H, alpha) {
    if (!String(it.text || '').trim()) return;
    const b = textBox(g, P, it, W, H), sz = b.sz, style = b.st.style || 'outline';
    g.save(); g.globalAlpha = alpha; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.font = `${b.f.w} ${sz}px ${b.f.css}`;
    b.lines.forEach((l, i) => {
      const y = b.y + b.lh * (i + 0.5), w = b.widths[i];
      if (style === 'box' || style === 'white') {
        const px = sz * 0.32, py = sz * 0.12;
        g.fillStyle = style === 'box' ? 'rgba(0,0,0,.72)' : '#ffffff';
        const rx = b.cx - w / 2 - px, ry = y - b.lh / 2 + py * 0.3, rw = w + px * 2, rh = b.lh - py * 0.6;
        g.beginPath(); if (g.roundRect) g.roundRect(rx, ry, rw, rh, sz * 0.18); else g.rect(rx, ry, rw, rh); g.fill();
        g.fillStyle = style === 'box' ? '#ffffff' : '#111111'; g.fillText(l, b.cx, y + sz * 0.04);
        return;
      }
      if (style === 'shadow') {
        g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = sz * 0.25; g.shadowOffsetY = sz * 0.04;
        g.fillStyle = '#ffffff'; g.fillText(l, b.cx, y); g.shadowColor = 'transparent';
        return;
      }
      g.lineWidth = sz * 0.16; g.strokeStyle = '#000000'; g.strokeText(l, b.cx, y);
      g.fillStyle = style === 'yellow' ? '#ffd83d' : '#ffffff'; g.fillText(l, b.cx, y);
    });
    g.restore();
  }

  /* 교회 쇼츠 틀 (예배 리모컨 쇼츠와 같은 모양, 세로 화면만) */
  function tplArea(W, H) { const k = W / TPL.W; return [0, TPL.TOP * k, W, (TPL.FOOT - TPL.TOP) * k]; }
  function tplWrap(g, text, maxW) { return wrap(g, text, maxW); }
  function drawTplOverlay(g, P, W, H) {
    const k = W / TPL.W, T = P.tpl || {};
    g.save();
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, W, TPL.TOP * k); g.fillRect(0, TPL.FOOT * k, W, H - TPL.FOOT * k);
    g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.lineJoin = 'round';
    const out = (t, x, y, lw) => { if (lw) { g.lineWidth = lw; g.strokeStyle = '#000'; g.strokeText(t, x, y); } g.fillText(t, x, y); };
    if (T.title) {
      let sz = 82, L = [];
      for (; sz >= 54; sz -= 2) { g.font = `${sz * k}px ${FONTS.jalnan.css}`; L = tplWrap(g, T.title, 960 * k); if (L.length <= 2) break; }
      L = L.slice(0, 3); const lh = sz * k * 1.18, total = lh * L.length; let y = Math.max(20 * k, (TPL.TOP * k - total) / 2 + 4 * k);
      for (const l of L) { out(l, W / 2, y, 12 * k); y += lh; }
    }
    const ch = String(T.church || '').split('\n').map(s => s.trim()).filter(Boolean);
    let y = (TPL.TOP + 11) * k;
    ch.forEach((l, i) => { const s = (ch.length > 1 && i === ch.length - 1 ? 52 : 38) * k; g.font = `800 ${s}px ${FONTS.pre.css}`; out(l, 946 * k, y, 6 * k); y += s * 1.22; });
    const ft = String(T.foot || '').split('\n').map(s => s.trim()).filter(Boolean);
    g.fillStyle = '#e6e6e6'; y = (TPL.FOOT + 28) * k;
    ft.forEach(l => { g.font = `700 ${78 * k}px ${FONTS.maru.css}`; out(l, W / 2, y, 0); y += 78 * k * 1.25; });
    g.restore();
  }

  /* 장면 하나 그리기. src: 지금 클립의 그림(영상 요소·캔버스·사진) */
  function draw(g, P, t, src, opt) {
    opt = opt || {};
    const W = g.canvas.width, H = g.canvas.height;
    const useTpl = P.tpl && P.tpl.on && P.fmt === '9:16';
    g.save(); g.globalAlpha = 1; g.filter = 'none';
    g.fillStyle = useTpl ? TPL.BG : '#000'; g.fillRect(0, 0, W, H);
    const [ax, ay, aw, ah] = useTpl ? tplArea(W, H) : [0, 0, W, H];
    const at = opt.at || clipAt(P, t);
    if (at && src) {
      const [sw, sh] = srcSize(src);
      if (sw && sh) {
        const c = at.c;
        g.save(); g.beginPath(); g.rect(ax, ay, aw, ah); g.clip();
        if (c.fit === 'contain' && P.bg !== 'black') blurBackdrop(g, src, sw, sh, ax, ay, aw, ah);
        const [dx, dy, dw, dh] = placeRect(c, sw, sh, ax, ay, aw, ah);
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(src, dx, dy, dw, dh);
        g.restore();
      }
    }
    for (const b of P.blurs || []) if (t >= b.t0 && t < b.t1) blurRegion(g, b.x * W, b.y * H, b.w * W, b.h * H, b.amt == null ? 0.6 : b.amt, b.shape);
    if (useTpl) drawTplOverlay(g, P, W, H);
    if (!opt.noText) {
      for (const it of P.texts || []) {
        if (!(t >= it.t0 && t < it.t1)) continue;
        /* 멈춰 있을 때는 서서히 나타나기를 빼고 그대로 보여 줌 (고칠 때 안 보이는 일이 없게) */
        const fade = it.kind === 'cap' ? 0.06 : 0.15;
        const a = opt.still ? 1 : Math.min(1, (t - it.t0) / fade, (it.t1 - t) / fade);
        drawText(g, P, it, W, H, clamp(a, 0, 1));
      }
    }
    g.restore();
  }

  return { fonts, size, layout, clipAt, duration, clipLen, draw, textBox, placeRect, srcSize, tplArea, canFilter };
})();
