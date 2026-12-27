'use strict';
/* 같이 틀기: 영상마다 작은 <video>를 두고 전체 시간에 맞춰 함께 움직이며, 메인 영상을 큰 화면에 그립니다. */
const Player = {
  T: 0, on: false, at0: 0, t0: 0, raf: 0, g: null,
  /* 휴대폰은 큰 영상을 여러 개 한꺼번에 못 풀어서, 많으면 메인만 틀고 나머지는 가끔 그림만 바꿈 */
  light() { return !isPC() && P.clips.reduce((s, c) => s + (c.hasV ? c.w * c.h : 0), 0) > 4 * 1920 * 1080; },
  mount(c) {
    const el = c.el = document.createElement(c.hasV ? 'video' : 'audio');
    el.playsInline = true; el.muted = true; el.preload = 'auto'; el.disablePictureInPicture = true;
    const redraw = () => { if (!Player.on) Player.draw(); };
    el.addEventListener('seeked', redraw); el.addEventListener('loadeddata', redraw);
    el.addEventListener('error', () => { if (el.getAttribute('src')) toast(`${c.name}: 미리보기를 틀지 못했습니다`, 'err'); });
    el.src = c.url;
  },
  unmount(c) { const el = c.el; if (!el) return; el.pause(); el.removeAttribute('src'); el.load(); el.remove(); c.el = null; },
  seek(T, keep) {
    Player.T = clamp(T, 0, Model.total());
    Player.at0 = performance.now(); Player.t0 = Player.T;
    if (!keep || !Player.on) for (const c of P.clips) Player.place(c);
    Player.draw(); UI.tick();
  },
  /* 멈춰 있을 때 영상 하나를 지금 시각의 그림으로 */
  place(c) {
    if (!c.el || !Model.placed(c)) return;
    const t = clamp(Model.local(c, Player.T), 0, Math.max(0, c.dur - 0.05));
    if (Math.abs(c.el.currentTime - t) > 0.001) c.el.currentTime = t;
  },
  play() {
    if (Player.on || !P.clips.length) return;
    if (Player.T >= Model.outAt() - 0.05) Player.seek(P.in);
    Player.on = true; Player.at0 = performance.now(); Player.t0 = Player.T;
    for (const c of P.clips) c.seekAt = 0;
    Player.loop(); UI.tick();
  },
  stop() {
    if (!Player.on) return;
    Player.on = false; cancelAnimationFrame(Player.raf);
    for (const c of P.clips) if (c.el) c.el.pause();
    Player.seek(Player.T);
  },
  toggle() { Player.on ? Player.stop() : Player.play(); },
  loop() {
    if (!Player.on) return;
    const now = performance.now(), aud = Model.audioAt(Player.T);
    let T = Player.t0 + (now - Player.at0) / 1000;
    /* 소리가 끊기지 않도록 소리 영상의 시계를 기준으로 삼음 */
    if (aud && aud.el && !aud.el.paused && !aud.el.seeking && aud.el.readyState >= 3) {
      const d = aud.off + aud.el.currentTime / aud.rate - T;
      if (Math.abs(d) < 0.3) { T += d * 0.2; Player.t0 = T; Player.at0 = now; }
    }
    Player.T = T;
    if (T >= Model.outAt()) { Player.T = Model.outAt(); Player.stop(); return; }
    Player.follow(now); Player.draw(); UI.tick();
    Player.raf = requestAnimationFrame(Player.loop);
  },
  follow(now) {
    const T = Player.T, main = Model.mainAt(T), aud = Model.audioAt(T), light = Player.light();
    for (const c of P.clips) {
      const el = c.el; if (!el) continue;
      const here = Model.covers(c, T), run = here && (!light || c === main || c === aud || c.listen), t = Model.local(c, T);
      el.muted = !(c === aud || c.listen);
      if (!run) {
        if (!el.paused) el.pause();
        if (here && now - (c.seekAt || 0) > 2000) { c.seekAt = now; el.currentTime = t; }
        continue;
      }
      if (el.paused && !el.ended) { el.currentTime = t; c.seekAt = now; const p = el.play(); if (p) p.catch(() => {}); continue; }
      const d = t - el.currentTime;
      if (Math.abs(d) > 0.3) {
        if (!el.seeking && now - (c.seekAt || 0) > 1000) { c.seekAt = now; el.currentTime = t + 0.1; }
      } else el.playbackRate = c.rate * (c === aud || Math.abs(d) < 0.02 ? 1 : 1 + clamp(d, -0.08, 0.08));
    }
  },
  size(q) { const s = q || 720, l = Math.round(s * 16 / 9 / 2) * 2; return P.aspect === 'tall' ? [s, l] : [l, s]; },
  draw() {
    const cv = $('#cv'), [W, H] = Player.size();
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; Player.g = null; }
    const g = Player.g || (Player.g = cv.getContext('2d', { alpha: false })), m = Model.mainAt(Player.T);
    if (!m) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return; }
    /* 새 자리를 찾는 중이면 앞 그림을 그대로 둠 */
    if (m.el && m.el.readyState >= 2 && !(Player.on && m.el.seeking)) drawFrame(g, W, H, m.el, m.fit);
  }
};
