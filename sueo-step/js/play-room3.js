'use strict';
/* 방 탈출의 둘러보는 방. 한 자리에서 고개를 돌려 사방을 보고, 물건을 누르면 다가갑니다.
   3D 모델을 휴대폰에서 그리지 않고, 미리 그린 그림을 겹칩니다.
     img/room/방/pano.webp   사방을 두른 그림(자물쇠와 세는 물건, 시침이 없는 모습)
     img/room/방/dark.webp   불을 껐을 때 곱하는 어두움
     img/room/방/c_물건.webp  다가갔을 때 덮는 또렷한 그림
     img/room/방/물건_상태.webp  바뀐 자리만 오린 조각: _l 잠김, _o 열림, _숫자 개수(시계는 시각)
   물건의 방향과 조각의 자리는 js/play-room3-data.js(R3_DATA)에 있습니다. 규칙은 js/play-escape-logic.js 의 물건 이름만 압니다.
   이 기기에서 쓸 수 없거나 그림을 못 받으면 js/play-room.js 의 선 그림으로 돌아갑니다. */
const R3 = {
  LAT: 52 * Math.PI / 180, YAW0: Math.PI / 4,
  /* 불을 끄면 별이 보이는 벽: [방향, 높이] (도) */
  STARS: [[104, 14], [114, 21], [121, 8], [130, 17], [138, 6], [143, 20], [150, 12]],
  bad: false, el: null, gl: null, st: null, room: '', yaw: 0, pit: 0, hf: 0, near: '', cu: 0, dk: 0, anim: null, vx: 0, vy: 0, dirty: true, raf: 0, tx: {}, im: {}, tok: 0, ready: false, onTap: null, wait: null,
  use(id) {
    if (R3.bad || typeof R3_DATA === 'undefined' || !R3_DATA[id]) return false;
    if (!R3.gl) R3.init();
    return !R3.bad;
  },
  data() { return R3_DATA[R3.room]; },
  still() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } },
  init() {
    const el = document.createElement('div');
    el.className = 'r3';
    el.innerHTML = `<canvas aria-hidden="true"></canvas><div class="r3-os"></div>
      <button class="r3-turn l" type="button" aria-label="왼쪽 보기">${ic('chevron-left')}</button><button class="r3-turn r" type="button" aria-label="오른쪽 보기">${ic('chevron-right')}</button>
      <button class="r3-back" type="button" hidden>${ic('chevron-left')}<span class="one">뒤로</span></button><div class="r3-cams"><button class="r3-alb" type="button" hidden></button><button class="r3-cam" type="button" aria-label="사진 찍기"><img src="img/m-camera.webp" alt="" width="96" height="96" draggable="false"></button></div><p class="r3-load one">방을 준비하고 있어요</p>`;
    const cv = $('canvas', el), gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) { R3.bad = true; return; }
    R3.el = el; R3.cv = cv; R3.gl = gl;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); R3.fail(); });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\n' + v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\n' + f)); gl.linkProgram(p); return p; };
    const DARK = 'uniform sampler2D D; uniform float dk; uniform vec2 L; vec2 at(vec3 d){ return vec2(fract(.5+(atan(d.x,d.y)-L.x)/6.2831853), clamp(.5-asin(d.z)/(2.*L.y), .002, .998)); } vec3 night(vec3 c, vec3 d){ return dk > 0. ? c*mix(vec3(1.), textureLod(D, at(d), 0.).rgb, dk) : c; }\n';
    /* 사방 그림 */
    R3.pa = prog('uniform mat3 M; uniform vec2 t; out vec3 d; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2)*2.-1.; d = M*vec3(p*t, 1.); gl_Position = vec4(p, 0., 1.); }',
      DARK + 'in vec3 d; out vec4 o; uniform sampler2D A; void main(){ vec3 n = normalize(d); o = vec4(night(textureLod(A, at(n), 0.).rgb, n), 1.); }');
    /* 조각: 네 모서리의 방향만 넘기면 보는 방향에 맞춰 놓입니다. e 는 가장자리 흐리기, g 는 별처럼 스스로 빛나는 조각 */
    R3.pb = prog('uniform mat3 M; uniform vec2 t; uniform vec3 K[4]; out vec3 d; out vec2 q; void main(){ int i = gl_VertexID; q = vec2(i&1, i>>1); d = K[i]; vec3 c = d*M; gl_Position = vec4(c.x/t.x, c.y/t.y, 0., c.z); }',
      DARK + 'in vec3 d; in vec2 q; out vec4 o; uniform sampler2D A; uniform float a, e, g; void main(){ vec4 c = texture(A, q); float w = c.a*a; if (e > 0.) { vec2 s = min(q, 1.-q); w *= smoothstep(0., e, min(s.x, s.y)); } vec3 n = normalize(d); o = vec4(g > 0. ? c.rgb : night(c.rgb, n), w); }');
    if (![R3.pa, R3.pb].every(p => gl.getProgramParameter(p, gl.LINK_STATUS))) { R3.bad = true; return; }
    R3.u = [R3.pa, R3.pb].map(p => new Proxy({}, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k)) }));
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const pts = new Map(); let moved = 0, sx = 0, sy = 0;
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; sx = e.clientX; sy = e.clientY; R3.vx = R3.vy = 0; R3.kick(); });
    el.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p || pts.size > 1) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (!moved) { if (Math.hypot(e.clientX - sx, e.clientY - sy) < 7) return; moved = 1; try { el.setPointerCapture(e.pointerId); } catch (x) {} if (R3.near) R3.leave(); const R = esRec(); if (!R.turn) { R.turn = 1; saveP(); } }
      p[0] = e.clientX; p[1] = e.clientY;
      const k = R3.hf / (el.clientWidth || 360); R3.vx = -dx * k; R3.vy = dy * k; R3.yaw += R3.vx; if (!R3.anim) R3.pit += R3.vy; R3.kick();
    });
    const up = e => { pts.delete(e.pointerId); if (!pts.size && R3.still()) R3.vx = R3.vy = 0; R3.kick(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    R3.held = () => pts.size > 0;
    /* 옆으로 민 뒤에 손을 떼면서 생기는 누름은 셈하지 않습니다. */
    el.addEventListener('click', e => { if (moved) { moved = 0; if (!e.target.closest('button')) { e.stopPropagation(); e.preventDefault(); } } }, true);
    $$('.r3-turn', el).forEach(b => { b.onclick = () => R3.look(R3.yaw + (b.classList.contains('l') ? -1 : 1) * Math.PI / 4, R3.near ? 0 : R3.pit, 380); });
    $('.r3-back', el).onclick = () => R3.leave();
    el.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (k) { e.preventDefault(); R3.look(R3.yaw + k[0] * .35, R3.pit + k[1] * .2, 200); } else if (e.key === 'Escape' && R3.near) { e.stopPropagation(); R3.leave(); }
    });
    el.addEventListener('focusin', e => { const b = e.target.closest('.es-o'); if (b && b.matches(':focus-visible') && !R3.near) { const o = R3.data().o[b.dataset.o]; R3.look(o[1], o[2], 300); } });
    if (window.ResizeObserver) new ResizeObserver(() => R3.size()).observe(el);
  },
  fail() { R3.bad = true; cancelAnimationFrame(R3.raf); R3.raf = 0; if (R3.el) R3.el.remove(); if (R3.onFail) R3.onFail(); },
  /* 그림 하나를 받아 둡니다. */
  img(n) {
    const k = R3.room + '/' + n;
    return R3.im[k] || (R3.im[k] = new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => { delete R3.im[k]; no(new Error(k)); }; i.src = `img/room/${n === 'star' ? 'star' : k}.webp`; }));
  },
  tex(n, im) {
    const gl = R3.gl, t = R3.tx[n] || (R3.tx[n] = gl.createTexture());
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const wide = n === 'pano' || n === 'dark'; gl.texImage2D(gl.TEXTURE_2D, 0, wide ? gl.RGB : gl.RGBA, wide ? gl.RGB : gl.RGBA, gl.UNSIGNED_BYTE, im);
    if (!wide) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, wide ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wide ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    R3.kick(); return t;
  },
  drop(n) { if (R3.tx[n]) { R3.gl.deleteTexture(R3.tx[n]); delete R3.tx[n]; } },
  async load(n) { const tok = R3.tok, im = await R3.img(n); if (tok === R3.tok && !R3.tx[n]) R3.tex(n, im); },
  /* 방을 바꿀 때 */
  open(id) {
    R3.tok++; Object.keys(R3.tx).forEach(R3.drop); R3.im = {}; R3.room = id; R3.ready = false; R3.near = ''; R3.cu = R3.dk = 0; R3.anim = null; R3.vx = R3.vy = 0; R3.hf = 0; R3.st = null; $('.r3-back', R3.el).hidden = true;
    const D = R3.data(), ws = Object.keys(D.o).sort((a, b) => D.o[b][4] * D.o[b][5] - D.o[a][4] * D.o[a][5]), nm = { 그림: '벽 그림', 등: '등불', 우산: '우산통', 꽃: '꽃병' };
    $('.r3-os', R3.el).innerHTML = ws.map(w => `<div class="r3-p"><div class="es-o" data-o="${w}" role="button" tabindex="0" aria-label="${nm[w] || w}"><i class="es-hit"></i></div></div>`).join('');
    R3.os = $$('.r3-p', R3.el).map(e => { const o = D.o[$('.es-o', e).dataset.o]; return { e, w: $('.es-o', e).dataset.o, d: R3.dir(o[1], o[2]), o }; });
  },
  mount(host) {
    if (R3.el.parentNode !== host) { host.innerHTML = ''; host.appendChild(R3.el); R3.size(); }
    R3.kick();
  },
  /* 지금 모습: { room, n, hour, dark, lock, open } */
  set(o, fresh) {
    if (R3.room !== o.room) { R3.open(o.room); fresh = true; }
    const D = R3.data(), on = [];
    Object.keys(D.o).forEach(w => {
      const k = D.o[w][0];
      if (o.open[w] && D.p[k + '_o']) on.push(k + '_o'); else if (o.lock[w] && D.p[k + '_l']) on.push(k + '_l');
      const c = k === 'clock' ? o.hour : o.n && o.n[w]; if (c && D.p[k + '_' + c]) on.push(k + '_' + c);
    });
    on.sort((a, b) => /_o$/.test(b) - /_o$/.test(a));
    const first = !R3.st; R3.st = { on, dark: !!o.dark, stars: (o.n && o.n['별']) || 5 };
    if (first) { R3.dk = o.dark ? 1 : 0; if (fresh) { R3.yaw = 0; R3.pit = -.09; } }
    const tok = R3.tok, main = ['pano', 'dark', 'star'].concat(on);
    $('.r3-load', R3.el).hidden = R3.ready;
    return Promise.all(main.map(R3.load)).then(() => {
      if (tok !== R3.tok) return;
      if (!R3.ready) { R3.ready = true; $('.r3-load', R3.el).hidden = true; R3.kick(); R3.rest(); }
    }).catch(() => { if (tok === R3.tok && !R3.ready) R3.fail(); });
  },
  /* 나머지는 한가할 때 하나씩 받아 둡니다: 열린 모습 먼저, 그다음 다가간 그림 */
  async rest() {
    const tok = R3.tok, D = R3.data(), ns = Object.keys(D.p).filter(k => /_o$/.test(k)).concat(Object.keys(D.o).map(w => 'c_' + D.o[w][0]));
    for (const n of ns) { if (tok !== R3.tok) return; try { await R3.img(n); } catch (e) {} }
  },
  /* 놀이에서 나갈 때 */
  close() { if (!R3.gl) return; R3.tok++; cancelAnimationFrame(R3.raf); R3.raf = 0; Object.keys(R3.tx).forEach(R3.drop); R3.im = {}; R3.room = ''; R3.st = null; R3.near = ''; R3.el.remove(); },
  dir(y, p) { return [Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)]; },
  /* 보는 방향의 세 축: 오른쪽, 위, 앞 */
  axes(y, p) { const f = R3.dir(y, p), r = [Math.cos(y), -Math.sin(y), 0]; return [r, [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], f]; },
  ratio() { return R3.rat || R3.el.clientHeight / (R3.el.clientWidth || 1) || 1; },
  wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); },
  /* 긴 쪽이 74도 */
  base() { const q = R3.ratio(), v = Math.tan(37 * Math.PI / 180); return 2 * Math.atan(q > 1 ? v / q : v); },
  /* 다가간 그림이 짧은 쪽에 꽉 차게 */
  fit(w) { const q = R3.ratio(), f = Math.tan(R3.data().o[w][3] / 2); return 2 * Math.atan((q < 1 ? f / q : f) * .98); },
  /* 다가가서 볼 때의 고개 각도: 방 그림도 다가간 그림도 없는 바닥 아래, 천장 위가 보이지 않게 조금 듭니다 */
  tilt(w) {
    const o = R3.data().o[w], v = Math.atan(Math.tan(R3.fit(w) / 2) * R3.ratio()), e = o[3] * .44, lo = Math.min(-R3.LAT, o[2] - e) + v, hi = Math.max(R3.LAT, o[2] + e) - v;
    return lo > hi ? o[2] : Math.max(lo, Math.min(hi, o[2]));
  },
  lim(hf) { return Math.max(0, R3.LAT - Math.atan(Math.tan((hf || R3.hf) / 2) * R3.ratio()) - .01); },
  size() {
    if (!R3.el || !R3.el.clientWidth) return;
    const d = Math.min(2.5, devicePixelRatio || 1), w = Math.round(R3.el.clientWidth * d), h = Math.round(R3.el.clientHeight * d);
    if (R3.cv.width !== w || R3.cv.height !== h) { R3.cv.width = w; R3.cv.height = h; }
    if (!R3.anim) { R3.hf = R3.near ? R3.fit(R3.near) : R3.base(); if (R3.near) R3.pit = R3.tilt(R3.near); }
    R3.kick();
  },
  move(y, p, f, ms, end) {
    const a = [R3.yaw, R3.pit, R3.hf], dy = R3.wrap(y - R3.yaw), t0 = performance.now(), lp = R3.lim(f); if (!R3.near) p = Math.max(-lp, Math.min(lp, p));
    R3.vx = R3.vy = 0;
    if (R3.still()) { R3.anim = null; R3.yaw += dy; R3.pit = p; R3.hf = f; R3.kick(); if (end) end(); return; }
    let done = 0;
    R3.anim = n => { const k = Math.min(1, Math.max(0, (n - t0) / ms)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, d = R3.held() ? 0 : dy * e; R3.yaw += d - (R3.held() ? 0 : done); done = R3.held() ? done : d; R3.pit = a[1] + (p - a[1]) * e; R3.hf = a[2] + (f - a[2]) * e; if (k === 1) { R3.anim = null; if (end) end(); } };
    R3.kick();
  },
  look(y, p, ms, end) { R3.away(); R3.move(y, p, R3.base(), ms || 500, end); },
  away() { if (R3.near) { R3.last = R3.near; R3.near = ''; } $('.r3-back', R3.el).hidden = true; },
  /* 물건 앞으로 다가갑니다. 다 가면 end */
  step(w, end) {
    const o = R3.data().o[w], tok = R3.tok; if (!o) { if (end) end(); return; }
    if (R3.near === w && !R3.anim) { if (end) end(); return; }
    R3.near = w; R3.cu = 0; const n = 'c_' + o[0];
    Object.keys(R3.tx).forEach(k => { if (k.startsWith('c_') && k !== n) R3.drop(k); });
    R3.load(n).catch(() => {});
    $('.r3-back', R3.el).hidden = false;
    R3.move(o[1], R3.tilt(w), R3.fit(w), 460, () => { if (tok === R3.tok && end) end(); });
  },
  leave(ms) { if (!R3.near) return; R3.away(); const p = R3.pit, l = R3.lim(R3.base()); R3.move(R3.yaw, Math.max(-l, Math.min(l, p)) * .8, R3.base(), ms || 420); },
  /* 그 물건 쪽으로 고개만 돌립니다. */
  face(w, ms) { const o = R3.data().o[w]; if (o) R3.look(o[1], o[2] * .7, ms || 700); },
  sky() { R3.look(127 * Math.PI / 180, .2, 900); },
  kick() { R3.dirty = true; if (!R3.raf && R3.st) R3.raf = requestAnimationFrame(R3.frame); },
  frame(n) {
    R3.raf = 0; if (!R3.st || !R3.el.isConnected) return;
    if (!R3.cv.width || !R3.hf) R3.size();
    let go = false;
    if (R3.anim) { R3.anim(n); go = true; }
    else if (!R3.near) {
      if (!R3.held() && Math.abs(R3.vx) + Math.abs(R3.vy) > 2e-4) { R3.yaw += R3.vx; R3.pit += R3.vy; R3.vx *= .92; R3.vy *= .92; go = true; }
      const l = R3.lim(); R3.pit = Math.max(-l, Math.min(l, R3.pit));
    }
    const ct = R3.near && R3.tx['c_' + R3.data().o[R3.near][0]], cw = ct ? 1 : 0, dw = R3.st.dark ? 1 : 0, fast = R3.still();
    if (Math.abs(cw - R3.cu) > .01) { R3.cu = fast ? cw : R3.cu + (cw - R3.cu) * .14; go = true; } else R3.cu = cw;
    if (Math.abs(dw - R3.dk) > .01) { R3.dk = fast ? dw : R3.dk + (dw - R3.dk) * .1; go = true; } else R3.dk = dw;
    if (R3.ready) R3.draw();
    R3.dirty = false; if (go) R3.kick();
  },
  /* ----- 사진 -----
     사진은 그림 파일 대신 보던 방향과 방의 모습(v)만 적어 둡니다. 그래서 저장이 가볍고, 이어 할 때 다시 뽑을 수 있습니다. */
  snap() {
    if (!R3.ready || !R3.st) return null;
    const v = { y: R3.yaw, p: R3.pit, h: R3.hf, q: R3.ratio(), w: R3.near, c: R3.near ? 1 : 0, d: R3.st.dark ? 1 : 0, on: R3.st.on.slice(), s: R3.st.stars };
    return { v, u: R3.print(v) };
  },
  print(v) {
    const cv = R3.cv, old = [R3.yaw, R3.pit, R3.hf, R3.near, R3.cu, R3.dk, R3.st, cv.width, cv.height], L = 900; let u = '';
    try {
      R3.rat = v.q; R3.yaw = v.y; R3.pit = v.p; R3.hf = v.h; R3.near = v.w; R3.cu = v.c; R3.dk = v.d; R3.st = { on: v.on, stars: v.s };
      cv.width = Math.round(v.q > 1 ? L / v.q : L); cv.height = Math.round(v.q > 1 ? L : L * v.q);
      R3.draw(); u = cv.toDataURL('image/jpeg', .84);
    } catch (e) {}
    R3.rat = 0; [R3.yaw, R3.pit, R3.hf, R3.near, R3.cu, R3.dk, R3.st, cv.width, cv.height] = old;
    R3.draw(); return u;
  },
  /* 이어 할 때: 적어 둔 것으로 사진을 다시 뽑습니다. */
  async develop(v) {
    const D = R3.data(), tok = R3.tok, o = v.w && D.o[v.w], c = o && 'c_' + o[0];
    await Promise.all(['pano', 'dark', 'star'].concat(v.on.filter(n => D.p[n]), c || []).map(R3.load));
    if (tok !== R3.tok) return '';
    const u = R3.print(v);
    if (c && !(R3.near && 'c_' + D.o[R3.near][0] === c)) R3.drop(c);
    return u;
  },
  draw() {
    const gl = R3.gl, D = R3.data(), [r, u, f] = R3.axes(R3.yaw, R3.pit), M = new Float32Array([...r, ...u, ...f]), tx = Math.tan(R3.hf / 2), ty = tx * R3.ratio(), W = R3.el.clientWidth, H = R3.el.clientHeight;
    gl.viewport(0, 0, R3.cv.width, R3.cv.height); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R3.tx.dark); gl.activeTexture(gl.TEXTURE0);
    [[R3.pa, R3.u[0]], [R3.pb, R3.u[1]]].forEach(([p, U]) => { gl.useProgram(p); gl.uniformMatrix3fv(U.M, false, M); gl.uniform2f(U.t, tx, ty); gl.uniform2f(U.L, R3.YAW0, R3.LAT); gl.uniform1f(U.dk, R3.dk); gl.uniform1i(U.D, 1); gl.uniform1i(U.A, 0); });
    gl.disable(gl.BLEND); gl.useProgram(R3.pa); gl.bindTexture(gl.TEXTURE_2D, R3.tx.pano); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.useProgram(R3.pb); const U = R3.u[1];
    /* b 는 다가간 그림(720 x 720) 안의 자리 */
    const quad = (t, o, b, a, e) => {
      const [x, y, z] = R3.axes(o[1], o[2]), k = Math.tan(o[3] / 2), K = [];
      [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].forEach(([p, q]) => { const s = (p / 360 - 1) * k, v = (1 - q / 360) * k; for (let i = 0; i < 3; i++) K.push(z[i] + x[i] * s + y[i] * v); });
      gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform3fv(U['K[0]'], K); gl.uniform1f(U.a, a); gl.uniform1f(U.e, e || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    gl.uniform1f(U.g, 0);
    const nw = R3.near && D.o[R3.near], ct = nw && R3.tx['c_' + nw[0]];
    if (ct && R3.cu > .01) quad(ct, nw, [0, 0, 720, 720], R3.cu, .07);
    const by = {}; Object.values(D.o).forEach(o => { by[o[0]] = o; });
    /* 공은 바닥 그늘이 조각 끝에서 잘려 보여서 가장자리를 흐립니다. */
    R3.st.on.forEach(n => { const p = D.p[n], t = R3.tx[n]; if (t) quad(t, by[n.split('_')[0]], p, 1, n.startsWith('ball_') ? .05 : 0); });
    if (R3.dk > .02 && R3.tx.star) { gl.uniform1f(U.g, 1); R3.STARS.slice(0, R3.st.stars).forEach(([y, p], i) => { const z = 58 + (i * 37) % 22; quad(R3.tx.star, ['', y * Math.PI / 180, p * Math.PI / 180, .7], [360 - z, 360 - z, 360 + z, 360 + z], R3.dk); }); }
    if (R3.rat) return;
    /* 누르는 자리 */
    const px = W / 2 / tx;
    R3.os.forEach(({ e, w, d, o }) => {
      const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], hide = z < .25 || (R3.near && R3.near !== w && !R3.anim && R3.hf < R3.base() * .55 && Math.abs(R3.wrap(o[1] - R3.yaw)) > R3.hf / 2);
      if (hide) { if (!e.hidden) e.hidden = true; return; }
      if (e.hidden) e.hidden = false;
      const x = W / 2 + (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z * px, y = H / 2 - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z * px, w2 = Math.max(44, 2 * px * Math.tan(o[4]) / z), h2 = Math.max(44, 2 * px * Math.tan(o[5]) / z);
      e.style.transform = `translate(${(x - w2 / 2).toFixed(1)}px,${(y - h2 / 2).toFixed(1)}px)`; e.style.width = w2.toFixed(1) + 'px'; e.style.height = h2.toFixed(1) + 'px';
      e.classList.toggle('me', R3.near === w);
    });
  }
};
