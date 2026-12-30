// 마을 바닥: 풀밭·길·광장·물·모래·꽃밭을 이음매 없이 한 번에 그린다 (world.js 의 drawGround 가 부른다)
(function () {
  var M = window.M, T = 32;
  function hs(x, y, k) { var h = (x * 374761393 + y * 668265263 + (k || 0) * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function sm(t) { return t * t * (3 - 2 * t); }
  function noise(x, y, k) { var i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return (hs(i, j, k) * (1 - u) + hs(i + 1, j, k) * u) * (1 - v) + (hs(i, j + 1, k) * (1 - u) + hs(i + 1, j + 1, k) * u) * v; }
  function pick(a, r) { return a[Math.min(a.length - 1, Math.floor(r * a.length))]; }
  var INK = '#3a2412';
  // ---------- 칸 모양 → 부드러운 테두리 (Path2D + 점 목록) ----------
  function contour(W, H, pred, o) {
    var s = 4, pad = 6, gw = W * T / s + pad * 2 + 1, gh = H * T / s + pad * 2 + 1, f = new Float32Array(gw * gh), t = new Float32Array(gw * gh), x, y, i;
    for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) { var cx = Math.max(0, Math.min(W - 1, Math.floor((x - pad + 0.01) * s / T))), cy = Math.max(0, Math.min(H - 1, Math.floor((y - pad + 0.01) * s / T))); f[y * gw + x] = pred(cy * W + cx, cx, cy) ? 1 : 0; }
    var R = o.blur || 2;
    for (var n = 0; n < 2; n++) {
      for (y = 0; y < gh; y++) { var a = 0; for (x = -R; x <= R; x++) a += f[y * gw + Math.max(0, x)]; for (x = 0; x < gw; x++) { t[y * gw + x] = a / (2 * R + 1); a += f[y * gw + Math.min(gw - 1, x + R + 1)] - f[y * gw + Math.max(0, x - R)]; } }
      for (x = 0; x < gw; x++) { a = 0; for (y = -R; y <= R; y++) a += t[Math.max(0, y) * gw + x]; for (y = 0; y < gh; y++) { f[y * gw + x] = a / (2 * R + 1); a += t[Math.min(gh - 1, y + R + 1) * gw + x] - t[Math.max(0, y - R) * gw + x]; } }
    }
    var am = o.amp || 0, fq = o.freq || 26, th = o.th || 0.5, sd = o.seed || 1;
    for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) { i = y * gw + x; if (f[i] > 0.001 && f[i] < 0.999) f[i] -= (noise(x * s / fq, y * s / fq, sd) - 0.5) * am; f[i] -= th; if (x === 0 || y === 0 || x === gw - 1 || y === gh - 1) f[i] = -1; }
    // 마칭 스퀘어: 변 위의 점을 잇는다
    var nx = {}, P = {};
    function pt(e, x1, y1, v1, x2, y2, v2) { if (!P[e]) { var k = v1 / (v1 - v2); P[e] = [(x1 + (x2 - x1) * k - pad + 0.5) * s, (y1 + (y2 - y1) * k - pad + 0.5) * s]; } return e; }
    for (y = 0; y < gh - 1; y++) for (x = 0; x < gw - 1; x++) {
      i = y * gw + x; var A = f[i], B = f[i + 1], C = f[i + gw + 1], D = f[i + gw], c = (A > 0 ? 8 : 0) | (B > 0 ? 4 : 0) | (C > 0 ? 2 : 0) | (D > 0 ? 1 : 0); if (!c || c === 15) continue;
      var N = 2 * i, E = 2 * (i + 1) + 1, S = 2 * (i + gw), L = 2 * i + 1;
      var fn = { N: function () { return pt(N, x, y, A, x + 1, y, B); }, E: function () { return pt(E, x + 1, y, B, x + 1, y + 1, C); }, S: function () { return pt(S, x, y + 1, D, x + 1, y + 1, C); }, L: function () { return pt(L, x, y, A, x, y + 1, D); } };
      var tb = { 1: ['SL'], 2: ['ES'], 3: ['EL'], 4: ['NE'], 5: ['NL', 'SE'], 6: ['NS'], 7: ['NL'], 8: ['LN'], 9: ['SN'], 10: ['LS', 'EN'], 11: ['EN'], 12: ['LE'], 13: ['SE'], 14: ['LS'] }[c];
      tb.forEach(function (q) { nx[fn[q[0]]()] = fn[q[1]](); });
    }
    var loops = [], used = {}, path = new Path2D();
    Object.keys(nx).forEach(function (k0) {
      if (used[k0]) return; var l = [], k = k0; while (k !== undefined && !used[k]) { used[k] = 1; l.push(P[k]); k = nx[k]; }
      if (l.length < 8) return; var l2 = []; for (var q = 0; q < l.length; q += 2) { var p0 = l[(q - 1 + l.length) % l.length], p1 = l[q], p2 = l[(q + 1) % l.length]; l2.push([(p0[0] + 2 * p1[0] + p2[0]) / 4, (p0[1] + 2 * p1[1] + p2[1]) / 4]); }
      loops.push(l2);
    });
    loops.forEach(function (l) { var m = l.length, a = l[m - 1], b = l[0]; path.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (var q = 0; q < m; q++) { var u = l[q], v = l[(q + 1) % m]; path.quadraticCurveTo(u[0], u[1], (u[0] + v[0]) / 2, (u[1] + v[1]) / 2); } path.closePath(); });
    return { path: path, loops: loops, inside: function (px, py) { var gx = Math.round(px / s + pad - 0.5), gy = Math.round(py / s + pad - 0.5); if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return -1; return f[gy * gw + gx]; } };
  }
  function along(ct, step, k, fn) { ct.loops.forEach(function (l, li) { var d = 0, nxt = step * hs(li, 7, k), n = 0; for (var i = 0; i < l.length; i++) { var a = l[i], b = l[(i + 1) % l.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (nxt < d + L) { var t = (nxt - d) / L; fn(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[1] - a[1]) / L, -(b[0] - a[0]) / L, hs(n, li, k + 1), hs(n, li, k + 2), hs(n, li, k + 3)); n++; nxt += step * (0.55 + 0.9 * hs(n, li, k + 4)); } d += L; } }); }
  // 흩뿌리기: 간격 d 의 칸마다 하나씩 (자리마다 정해져서 길을 고쳐도 나머지는 안 바뀐다)
  function strew(w, h, d, k, fn) { for (var j = 0; j * d < h; j++) for (var i = 0; i * d < w; i++) fn((i + 0.15 + hs(i, j, k) * 0.7) * d, (j + 0.15 + hs(i, j, k + 1) * 0.7) * d, hs(i, j, k + 2), hs(i, j, k + 3), hs(i, j, k + 4)); }
  function dots(g, l) { l.forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], q[2], 0, 7); g.fill(); }); }
  // ---------- 작은 그림들 ----------
  function tuft(g, x, y, s, c1, c2, r) {   // 풀 한 포기: 잎 세 장
    [[-1, 0.72], [1, 0.8], [0, 1]].forEach(function (q, i) { var lean = q[0] * s * 0.62 + (r - 0.5) * s * 0.3, hgt = s * q[1]; g.fillStyle = i === 2 ? c2 : c1; g.beginPath(); g.moveTo(x + q[0] * s * 0.22 - s * 0.17, y); g.quadraticCurveTo(x + lean * 0.3 - s * 0.12, y - hgt * 0.55, x + lean, y - hgt); g.quadraticCurveTo(x + lean * 0.5 + s * 0.2, y - hgt * 0.4, x + q[0] * s * 0.22 + s * 0.17, y); g.fill(); });
  }
  function stone(g, x, y, rx, ry, a, cols, r) {   // 납작한 돌: 테두리, 옆면, 윗면, 빛
    function shp(k, dy) { g.beginPath(); for (var i = 0; i <= 7; i++) { var t = i / 7 * 6.2832, q = 0.86 + 0.28 * hs(Math.round(r * 9999), i % 7, 3), px = Math.cos(t) * rx * q * k, py = Math.sin(t) * ry * q * k, X = x + px * Math.cos(a) - py * Math.sin(a), Y = y + dy + px * Math.sin(a) + py * Math.cos(a); if (!i) { shp.p = [X, Y]; shp.f = [X, Y]; continue; } var mx = (shp.p[0] + X) / 2, my = (shp.p[1] + Y) / 2; if (i === 1) { g.moveTo(mx, my); shp.s = [mx, my]; shp.s2 = [X, Y]; } else g.quadraticCurveTo(shp.p[0], shp.p[1], mx, my); shp.p = [X, Y]; } g.quadraticCurveTo(shp.p[0], shp.p[1], shp.s[0], shp.s[1]); g.closePath(); }
    g.fillStyle = cols.ink; shp(1 + 1.6 / Math.max(rx, ry), 0.8); g.fill();
    g.fillStyle = cols.side; shp(1, 0.5); g.fill();
    g.fillStyle = pick(cols.top, r); shp(0.93, -0.5); g.fill();
    g.fillStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.ellipse(x - rx * 0.28, y - ry * 0.42, rx * 0.36, ry * 0.18, a * 0.3 - 0.2, 0, 7); g.fill();
  }
  // 꽃 포기: 굵은 테두리를 먼저 깔고 잎과 꽃을 얹는다 (마을 소품과 같은 그리기 순서). 100×100 자리에 그려 둔다
  function bloom(g, x, y, r, n, col, mid, ink, tilt) {
    g.save(); g.translate(x, y); g.scale(1, 0.9); g.rotate(tilt);
    var kw = Math.min(1, 6 / n); for (var i = 0; i < n; i++) { g.save(); g.rotate(i * 6.2832 / n); g.scale(kw, 1); g.beginPath(); g.moveTo(0, -r * 0.08); g.bezierCurveTo(-r * 0.62, -r * 0.3, -r * 0.5, -r * 1.06, 0, -r); g.bezierCurveTo(r * 0.5, -r * 1.06, r * 0.62, -r * 0.3, 0, -r * 0.08); g.closePath(); if (ink) { g.lineWidth = ink; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); } else { var gr = g.createLinearGradient(0, 0, 0, -r); gr.addColorStop(0, col[1]); gr.addColorStop(0.55, col[0]); gr.addColorStop(1, col[2] || col[0]); g.fillStyle = gr; g.fill(); g.lineWidth = 0.8; g.strokeStyle = col[3]; g.stroke(); } g.restore(); }
    if (!ink) { g.beginPath(); g.arc(0, 0, r * 0.3, 0, 7); g.fillStyle = mid[0]; g.fill(); g.lineWidth = 0.9; g.strokeStyle = mid[1]; g.stroke(); g.beginPath(); g.arc(-r * 0.08, -r * 0.1, r * 0.11, 0, 7); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); }
    g.restore();
  }
  var CO = { white: ['#ffffff', '#ffe9ef', '#ffffff', '#b9a3a8'], pink: ['#ff9dbd', '#f0608f', '#ffc3d6', '#b5386a'], yel: ['#ffd23c', '#f5a317', '#ffe77a', '#b36a0c'], red: ['#f4524d', '#c92f35', '#ff8b7c', '#8a1d24'], pur: ['#a98af0', '#7e5cd6', '#c9b3ff', '#5638a0'], blue: ['#7db8ff', '#4b86e4', '#b3d6ff', '#2f5cab'], coral: ['#ff8f6b', '#e8603f', '#ffb99c', '#9d3a20'] };
  var MY = ['#ffd03a', '#a9680f'], MO = ['#e98a1c', '#8a4a0a'];
  // 꽃 포기 그림: 땅을 그리기 전에 먼저 불러온다
  var FI = {}, FLK = ['daisy', 'cosmos', 'dande', 'blue', 'tulip', 'lav', 'camel'];
  M.groundArt = function (done) {
    var left = FLK.length * 2;
    FLK.forEach(function (k) { [0, 1].forEach(function (v) { var im = new Image(); im.onload = im.onerror = function () { if (--left === 0) done(); }; im.src = 'img/w/n/fl-' + k + v + '.png'; FI[k + v] = im; }); });
  };
  function putClump(g, kind, v, x, y, h) { g.fillStyle = 'rgba(30,70,20,.2)'; g.beginPath(); g.ellipse(x + 1.5, y - 0.5, h * 0.42, h * 0.12, 0, 0, 7); g.fill(); var im = FI[kind + v]; if (im && im.complete && im.naturalWidth) { var ww = h * im.naturalWidth / im.naturalHeight; g.drawImage(im, x - ww / 2, y - h * 0.9, ww, h); } }
  // 땅에 묻힌 납작한 돌: 길과 거의 같은 색, 테두리 없이
  function flat(g, x, y, rx, ry, a, col, edge, r) { [[1, edge, 0.7], [0.94, col, 0]].forEach(function (q) { g.fillStyle = q[1]; g.beginPath(); for (var i = 0; i < 6; i++) { var t = i / 6 * 6.2832 + a, k = 0.84 + 0.3 * hs(Math.round(r * 9999), i, 3), t2 = (i + 0.5) / 6 * 6.2832 + a, px = x + Math.cos(t) * rx * k * q[0], py = y + q[2] + Math.sin(t) * ry * k * q[0]; if (!i) g.moveTo(px, py); var t3 = (i + 1) / 6 * 6.2832 + a, k3 = 0.84 + 0.3 * hs(Math.round(r * 9999), (i + 1) % 6, 3); g.quadraticCurveTo(x + Math.cos(t2) * rx * 1.12 * q[0], y + q[2] + Math.sin(t2) * ry * 1.12 * q[0], x + Math.cos(t3) * rx * k3 * q[0], y + q[2] + Math.sin(t3) * ry * k3 * q[0]); } g.closePath(); g.fill(); }); }
  function plank(g, x, y, w, h, r, vert) {   // 판자 한 장
    var c = pick(['#d99a56', '#cf8f4c', '#e2a663', '#c98645', '#dba05e'], r); g.fillStyle = '#6b4120'; rr(g, x, y, w, h, 2.2); g.fill();
    g.fillStyle = c; rr(g, x + 0.9, y + 0.9, w - 1.8, h - 1.8, 1.8); g.fill(); g.fillStyle = 'rgba(255,232,180,.5)'; if (vert) g.fillRect(x + 1.6, y + 2.4, 1.1, h - 5); else g.fillRect(x + 2.4, y + 1.6, w - 5, 1.1);
    g.fillStyle = 'rgba(110,62,24,.28)'; if (vert) { g.fillRect(x + w * 0.62, y + h * (0.15 + r * 0.3), 0.8, h * 0.4); g.fillRect(x + w * 0.4, y + h * 0.6, 0.8, h * 0.22); } else { g.fillRect(x + w * (0.15 + r * 0.3), y + h * 0.62, w * 0.36, 0.8); g.fillRect(x + w * 0.62, y + h * 0.42, w * 0.2, 0.8); }
    g.fillStyle = '#7a4a24'; if (vert) [[0.5, 3.2], [0.5, h - 3.2]].forEach(function (q) { g.beginPath(); g.arc(x + w * q[0], y + q[1], 0.9, 0, 7); g.fill(); }); else [[3.4, 0.5], [w - 3.4, 0.5]].forEach(function (q) { g.beginPath(); g.arc(x + q[0], y + h * q[1], 0.9, 0, 7); g.fill(); });
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function post(g, x, y, h) { g.fillStyle = 'rgba(20,50,80,.25)'; g.beginPath(); g.ellipse(x + 2, y + 1, 5, 2.4, 0, 0, 7); g.fill(); g.fillStyle = INK; rr(g, x - 4.6, y - h - 1.2, 9.2, h + 2.8, 3); g.fill(); var gr = g.createLinearGradient(x - 4, 0, x + 4, 0); gr.addColorStop(0, '#e0a765'); gr.addColorStop(0.5, '#b87840'); gr.addColorStop(1, '#8f5a2c'); g.fillStyle = gr; rr(g, x - 3.3, y - h, 6.6, h + 0.4, 2.2); g.fill(); g.fillStyle = '#f0c48a'; g.beginPath(); g.ellipse(x, y - h + 1.8, 2.7, 1.5, 0, 0, 7); g.fill(); }
  function puddle(g, x, y, k) { var E2 = [[0, 0, 15, 7.5], [10, 3, 10, 5.5], [-9, 3.5, 9, 5]]; [[3, '#6f8f58', 0], [1.4, '#cfeefa', 0.6], [0, '#7ccbee', 1.4]].forEach(function (q) { g.fillStyle = q[1]; E2.forEach(function (e) { g.beginPath(); g.ellipse(x + e[0] * k, y + e[1] + q[2], e[2] * k + q[0], e[3] * k + q[0] * 0.8, 0, 0, 7); g.fill(); }); }); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x - 3, y + 1, 7 * k, 3 * k, 0, 3.4, 4.9); g.stroke(); }
  M.gSoil = function (g, x, y, w, h) {
    g.lineJoin = 'round'; rr(g, x + 1, y + 3, w - 2, h - 3, 12); g.fillStyle = '#4a2c16'; g.fill(); rr(g, x + 3, y + 5, w - 6, h - 7, 10); g.fillStyle = '#8a5a33'; g.fill(); g.save(); g.clip();
    for (var i = 0; i < 6; i++) { var yy = y + 10 + i * (h - 8) / 6; g.beginPath(); g.moveTo(x, yy + 7); for (var q = 0; q <= w; q += 8) g.lineTo(x + q, yy + (hs(q, i, 5) - 0.5) * 2.4); g.lineTo(x + w, yy + 8); g.closePath(); g.fillStyle = '#b27b49'; g.fill(); g.strokeStyle = '#d29d66'; g.lineWidth = 1.6; g.beginPath(); for (q = 0; q <= w; q += 8) g[q ? 'lineTo' : 'moveTo'](x + q, yy + (hs(q, i, 5) - 0.5) * 2.4); g.stroke(); }
    for (i = 0; i < 26; i++) { g.fillStyle = i % 3 ? '#74481f' : '#d8a873'; g.beginPath(); g.ellipse(x + 6 + hs(i, 1, 2) * (w - 12), y + 10 + hs(i, 2, 2) * (h - 16), 1.7, 1.2, 0, 0, 7); g.fill(); } g.restore();
  };
  // ---------- 바닥 전체 ----------
  var PAL = {
    g: { base: '#98d068', hi: '#a9dc78', lo: '#8ac65f', rim: '#68a548', t1: '#74b64d', t2: '#bce58a', lip: '#a9dc78' },
    au: { base: '#adcb66', hi: '#bfd879', lo: '#a0bf5a', rim: '#7f9d45', t1: '#8bab4b', t2: '#d5e28a', lip: '#bfd879' },
    wi: { base: '#e9f3fa', hi: '#f8fcff', lo: '#d6e6f2', rim: '#a9c3d8', t1: '#7fae86', t2: '#a9d0a0', lip: '#ffffff' }
  };
  var DIRT = { base: '#ecd3a6', hi: '#f3dfb9', lo: '#e3c794', rim: '#c09a68' };
  var RK = { ink: '#6f6458', side: '#a09a92', top: ['#c9c4bd', '#bdb7b0', '#cfc8bd'] };
  var KEPT = {}, KW = 0;   // 길·건물 배치와 상관없는 모양은 한 번만 계산해 둔다 (길을 깔 때마다 바닥을 다시 그려서)
  M.paintGround = function (g, e) {
    if (KW !== e.W) { KEPT = {}; KW = e.W; }
    function keep(k, make) { return KEPT[k] || (KEPT[k] = make()); }
    var W = e.W, H = e.H, G = e.G, PAVE = e.PAVE, se = e.season, wpx = W * T, hpx = H * T, P = PAL[se === 'wi' ? 'wi' : se === 'au' ? 'au' : 'g'], wi = se === 'wi', RY = e.RIVER_Y, SY = e.SAND_Y, EY = e.SEA_Y;
    function at(px, py) { var x = Math.floor(px / T), y = Math.floor(py / T); return x < 0 || y < 0 || x >= W || y >= H ? -1 : G[y * W + x]; }
    function clear(px, py, m) { return at(px, py) === 0 && at(px - m, py) === 0 && at(px + m, py) === 0 && at(px, py - m) === 0 && at(px, py + m * 0.6) === 0; }
    function openAt(px, py) { return !e.occ(Math.floor(py / T) * W + Math.floor(px / T)); }
    g.lineJoin = 'round'; g.lineCap = 'round';
    // 1. 풀밭: 밝고 어두운 결이 크게 섞이고, 풀 포기가 드문드문 난다
    g.fillStyle = P.base; g.fillRect(0, 0, wpx, hpx);
    function shade(k, fq, th, col, al) { var s = 8, gw = Math.ceil(wpx / s) + 2, gh = Math.ceil((SY * T) / s) + 2; var c = keep('sh' + k + col, function () { var c = document.createElement('canvas'); c.width = gw * 2; c.height = gh * 2; var q = c.getContext('2d'), im = q.createImageData(gw * 2, gh * 2), d = im.data, rgb = [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)]; for (var y = 0; y < gh * 2; y++) for (var x = 0; x < gw * 2; x++) { var X4 = x * 4, Y4 = y * 5.6, n3 = function (f, q) { return (noise(X4 / f, Y4 / f, q) + noise((X4 * 0.8 + Y4 * 0.6) / f, (Y4 * 0.8 - X4 * 0.6) / f, q + 1) + noise((X4 * 0.28 - Y4 * 0.96) / f, (Y4 * 0.28 + X4 * 0.96) / f, q + 2)) / 3; }, v = n3(fq, k) * 0.72 + n3(fq * 0.4, k + 5) * 0.28, a = Math.max(0, Math.min(1, (v - th) * 16)); var i = (y * gw * 2 + x) * 4; d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = a * 255 * al; } q.putImageData(im, 0, 0); return c; }); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, gw * 8, gh * 8); }
    shade(11, 130, 0.55, P.hi, 0.85); shade(23, 105, 0.575, P.lo, 0.7);
    // 숲 바닥: 나무가 모인 가장자리는 조금 짙게
    if (!wi) { var fr = keep('wood', function () { return contour(W, H, function (i, x, y) { return y < 3 || ((x < 2 || x > W - 3) && y < RY); }, { blur: 5, amp: 0.7, freq: 40, seed: 5 }); }); g.save(); g.globalAlpha = 0.5; g.fillStyle = P.lo; g.fill(fr.path); g.restore(); }
    strew(wpx, RY * T, 25, 61, function (x, y, a, b, c) {
      if (!clear(x, y, 7)) return;
      if (a < 0.4) tuft(g, x, y, 5 + b * 3, P.t1, wi ? P.t2 : c < 0.5 ? P.hi : P.t2, b);
      else if (a < 0.47 && !wi) { g.fillStyle = c < 0.6 ? '#fffdf5' : '#ffe27a'; for (var i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.2566) * 1.7, y + Math.sin(i * 1.2566) * 1.5, 1.25, 0, 7); g.fill(); } g.fillStyle = c < 0.6 ? '#f7b733' : '#f29a1f'; g.beginPath(); g.arc(x, y, 1.05, 0, 7); g.fill(); }
      else if (a > 0.93 && !wi) { g.fillStyle = P.t1; [[-2.2, 0], [2.2, 0.2], [0, -2.6]].forEach(function (q) { g.beginPath(); g.arc(x + q[0], y + q[1], 2.1, 0, 7); g.fill(); }); g.fillStyle = P.t2; [[-2.4, -0.4], [2, -0.2], [-0.2, -3]].forEach(function (q) { g.beginPath(); g.arc(x + q[0], y + q[1], 1.1, 0, 7); g.fill(); }); }
      else if (wi && a > 0.8) { g.strokeStyle = 'rgba(170,196,218,.6)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - 6, y); g.quadraticCurveTo(x, y - 3.5 - b * 2, x + 7, y); g.stroke(); }
    });
    // 계절: 봄 꽃잎, 가을 낙엽을 하나씩 또렷하게
    if (se === 'sp' || se === 'au') strew(wpx, RY * T, 20, 91, function (x, y, a, b, c) {
      if (noise(x / 90, y / 70, 33) < 0.6 || a > 0.5 || !clear(x, y, 5)) return; g.save(); g.translate(x, y); g.rotate(b * 6.28);
      if (se === 'sp') { g.fillStyle = c < 0.5 ? '#ffc4d8' : '#ffdfe9'; g.strokeStyle = '#e58fb0'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, 2.6); g.bezierCurveTo(-3, 0.8, -2.2, -2.6, -0.5, -2.6); g.lineTo(0, -1.9); g.lineTo(0.5, -2.6); g.bezierCurveTo(2.2, -2.6, 3, 0.8, 0, 2.6); g.fill(); g.stroke(); }
      else { g.fillStyle = pick(['#f2953a', '#e5642f', '#f6bb42'], c); g.strokeStyle = '#8f4316'; g.lineWidth = 0.8; g.beginPath(); for (var i = 0; i < 10; i++) { var t = i * 0.6283 - 1.5708, r = i % 2 ? 2.2 : 4.6; g[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, 1); g.lineTo(0, 6); g.stroke(); }
      g.restore();
    });
    // 2. 모래사장
    var sand = keep('sand', function () { return contour(W, H, function (i, x, y) { return y >= RY + 1; }, { blur: 3, amp: 0.5, freq: 44, seed: 3 }); }), sbase = wi ? '#f0e6cf' : '#f3e0b4';
    g.fillStyle = sbase; g.fill(sand.path);
    strew(wpx, hpx, 34, 131, function (x, y, a, b, c) { var v = at(x, y); if (v !== 3) return; if (a < 0.55) { g.strokeStyle = 'rgba(214,176,108,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 9 - b * 6, y); g.quadraticCurveTo(x - 2, y - 4 - c * 2, x + 8 + b * 8, y + 0.5); g.stroke(); g.strokeStyle = 'rgba(255,246,214,.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 8 - b * 5, y + 2); g.quadraticCurveTo(x - 1, y - 1.6 - c * 2, x + 7 + b * 7, y + 2.4); g.stroke(); } else if (a < 0.7) { g.fillStyle = '#d9b777'; dots(g, [[x, y, 1.1], [x + 5, y + 2, 0.9], [x - 3, y + 4, 0.8]]); } });
    // 3. 강과 바다
    var WB = { d: wi ? '#58aede' : '#3fb1e8', m: wi ? '#78c4ea' : '#5cc6f0', s: wi ? '#b5e2f4' : '#92e2f3' };
    function waves(y0, y1, inside, dn, sd) {
      strew(wpx, y1, 30, sd, function (x, y, a, b, c) { if (y < y0 || !inside(x, y) || a > dn) return; var L = 7 + b * 9; g.strokeStyle = 'rgba(28,132,200,.38)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - L, y + 2.4); g.quadraticCurveTo(x - L * 0.5, y - 1.6, x, y + 2.4); g.quadraticCurveTo(x + L * 0.5, y + 6, x + L, y + 2); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - L, y); g.quadraticCurveTo(x - L * 0.5, y - 4, x, y); g.quadraticCurveTo(x + L * 0.5, y + 3.6, x + L, y - 0.4); g.stroke();  });
    }
    var riv = keep('river', function () { return contour(W, H, function (i, x, y) { return y === RY || y === RY + 1; }, { blur: 4, amp: 0.75, freq: 60, seed: 8, th: 0.42 }); });
    g.strokeStyle = P.rim; g.lineWidth = 5; g.save(); g.beginPath(); g.rect(0, 0, wpx, (RY + 1) * T); g.clip(); g.stroke(riv.path); g.restore();
    g.fillStyle = '#a97c4a'; g.fill(riv.path);
    g.save(); g.clip(riv.path);
    g.fillStyle = '#8a6036'; g.save(); g.translate(0, 3.5); g.strokeStyle = '#c99b62'; g.lineWidth = 2; g.stroke(riv.path); g.restore();
    g.save(); g.translate(0, 7); g.fillStyle = WB.s; g.fill(riv.path); g.save(); g.clip(riv.path);
    g.fillStyle = WB.m; g.save(); g.translate(0, 5); g.fill(keep('river2', function () { return contour(W, H, function (i, x, y) { return y === RY || y === RY + 1; }, { blur: 4, amp: 0.5, freq: 48, seed: 9, th: 0.6 }); }).path); g.restore();
    g.fillStyle = WB.d; g.save(); g.translate(0, 4); g.globalAlpha = 0.75; g.fill(keep('river3', function () { return contour(W, H, function (i, x, y) { return y === RY || y === RY + 1; }, { blur: 5, amp: 0.55, freq: 70, seed: 10, th: 0.74 }); }).path); g.restore();
    g.restore(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.6; g.stroke(riv.path); g.restore();
    waves(RY * T + 14, (RY + 2) * T - 4, function (x, y) { return riv.inside(x, y) > 0.2; }, 0.62, 151);
    g.restore();
    if (wi) { g.save(); g.beginPath(); g.rect(0, 0, wpx, (RY + 1) * T); g.clip(); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.stroke(riv.path); g.restore(); }
    // 강 아래쪽 물가: 젖은 모래
    g.save(); g.beginPath(); g.rect(0, (RY + 1) * T + 8, wpx, T * 2); g.clip(); g.strokeStyle = '#d9b777'; g.lineWidth = 7; g.stroke(riv.path); g.strokeStyle = '#fffdf2'; g.lineWidth = 2.4; g.stroke(riv.path); g.restore();
    // 바다: 거품 → 얕은 물 → 깊은 물
    function shore(dy, amp, k) { g.beginPath(); g.moveTo(-10, hpx + 10); for (var x = -10; x <= wpx + 10; x += 6) g.lineTo(x, EY * T + dy + (noise(x / 46, k, 71) - 0.5) * amp + Math.sin(x / 31 + k) * amp * 0.16); g.lineTo(wpx + 10, hpx + 10); g.closePath(); }
    g.fillStyle = '#e3c587'; shore(-7, 14, 1); g.fill(); g.fillStyle = '#ffffff'; shore(0, 14, 1); g.fill(); g.fillStyle = '#c9f1f8'; shore(4.5, 14, 1); g.fill(); g.fillStyle = WB.s; shore(9, 13, 1); g.fill();
    g.save(); shore(9, 13, 1); g.clip(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.2; g.setLineDash([26, 14, 44, 18]); shore(19, 13, 2); g.stroke(); g.setLineDash([]); g.fillStyle = WB.m; shore(32, 20, 3); g.fill(); g.fillStyle = WB.d; g.globalAlpha = 0.8; shore(74, 30, 4); g.fill(); g.restore();
    waves(EY * T + 34, hpx, function () { return true; }, 0.42, 171);
    // 4. 길: 흙길에 납작한 돌이 드문드문
    var ways = contour(W, H, function (i) { return G[i] === 1 && PAVE[i] !== 'wood' && PAVE[i] !== 'stone'; }, { blur: 2, amp: 0.42, freq: 24, seed: 2 });
    var RYc = RY * T + 4;
    g.save(); g.beginPath(); g.rect(0, 0, wpx, RYc); g.clip();
    g.strokeStyle = P.rim; g.lineWidth = 4.5; g.stroke(ways.path); g.fillStyle = DIRT.base; g.fill(ways.path);
    g.save(); g.clip(ways.path);
    strew(wpx, RY * T, 30, 201, function (x, y, a, b, c) { if (ways.inside(x, y) < -0.3) return; g.fillStyle = a < 0.5 ? DIRT.hi : DIRT.lo; g.globalAlpha = a < 0.5 ? 0.6 : 0.32; g.beginPath(); g.ellipse(x, y, 9 + b * 11, 4 + c * 4, 0, 0, 7); g.fill(); g.globalAlpha = 1; });
    strew(wpx, RY * T, 17, 211, function (x, y, a, b, c) { if (ways.inside(x, y) < 0.34) return; if (a < 0.34) flat(g, x, y, 6.5 + b * 4.5, 4.4 + b * 2.6, c * 1.5, pick(['#f1dcb5', '#e9d2a9', '#efdabb', '#ead6b4'], c), 'rgba(200,166,116,.42)', b); else if (a > 0.72) { g.fillStyle = 'rgba(190,150,96,.55)'; dots(g, [[x, y, 0.9], [x + 5, y + 2, 0.7], [x - 3, y + 4, 0.6]]); } });
    g.save(); g.translate(0, 2.6); g.strokeStyle = wi ? 'rgba(120,130,160,.35)' : 'rgba(140,98,50,.24)'; g.lineWidth = 5; g.stroke(ways.path); g.restore(); g.strokeStyle = DIRT.rim; g.globalAlpha = 0.6; g.lineWidth = 2; g.stroke(ways.path); g.globalAlpha = 1;
    g.restore(); g.restore();
    // 길가 풀: 길 아래쪽은 풀잎이 길 위로 올라오고, 위쪽은 풀이 살짝 덮는다
    if (wi) { g.save(); g.beginPath(); g.rect(0, 0, wpx, RYc - 2); g.clip(); g.strokeStyle = 'rgba(140,168,196,.75)'; g.lineWidth = 7.4; g.stroke(ways.path); g.strokeStyle = '#ffffff'; g.lineWidth = 5.6; g.stroke(ways.path); g.restore(); }
    along(ways, wi ? 15 : 11, 31, function (x, y, nx, ny, a, b, c) {
      if (y > RY * T - 6 || at(x, y - 2) === 5 || at(x, y + 6) === 5) return;
      if (wi) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - nx * 0.5, y - ny * 0.5, 7 + a * 6, 3.4 + b * 1.8, Math.atan2(nx, -ny), 0, 7); g.fill(); if (c < 0.1) tuft(g, x, y + 3, 6, P.t1, P.t2, b); return; }
      var sd = Math.abs(nx) > 0.75; if (sd ? a < 0.3 : a < 0.75) { var ox = ways.inside(x + 4, y) > ways.inside(x - 4, y) ? -2.4 : 2.4; tuft(g, x + (sd ? ox : 0), y + (sd ? 2 : ways.inside(x, y - 5) > 0 ? 3.5 : 1), 5 + b * 3.4, P.rim, c < 0.6 ? P.hi : P.t2, c); }
      
    });
    // 5. 벽돌길: 벽돌을 한 장씩, 양옆은 돌로 마감하고 끝은 흙길로 스며든다
    var bk = function (x, y) { return x >= 0 && y >= 0 && x < W && y < H && PAVE[y * W + x] === 'brick' && G[y * W + x] === 1; }, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (bk(x, y)) {
      var up = !bk(x, y - 1), dn = !bk(x, y + 1), pl = G[(y + 1) * W + x] === 5, lf = !bk(x - 1, y), rt = !bk(x + 1, y), x0 = x * T + (lf ? 6 : 0), x1 = (x + 1) * T - (rt ? 6 : 0);
      for (var k = 0; k < 4; k++) { var by = y * T + k * 8, ed = Math.min(up ? k : 9, dn && !pl ? 3 - k : 9); if (ed === 9 || ed > 1) { g.fillStyle = '#dcb99a'; g.fillRect(x0 - 1, by, x1 - x0 + 2, 8.4); } var of = (y * 4 + k) % 2 ? 8 : 0; for (var bx = x * T - of; bx < (x + 1) * T; bx += 16) { var l = Math.max(bx, x0), r = Math.min(bx + 16, x1); if (r - l < 3) continue; if ((bx + 8 < x * T && !lf) || (bx + 8 >= (x + 1) * T && !rt)) { continue; } if (!lf && bx < x * T) l = bx; if (!rt && bx + 16 > (x + 1) * T) r = bx + 16; var h1 = hs(Math.floor(bx), Math.floor(by), 4); if (ed < 2 && h1 < 0.62 - ed * 0.35) continue; g.fillStyle = '#b57a60'; rr(g, l + 0.6, by + 0.7, r - l - 1.2, 7.3, 1.8); g.fill(); g.fillStyle = pick(['#d99a7c', '#d28f72', '#dfa488', '#cd886c', '#dc9f82'], h1); rr(g, l + 1, by + 0.7, r - l - 2, 6.2, 1.6); g.fill(); g.fillStyle = 'rgba(255,235,215,.35)'; g.fillRect(l + 2.6, by + 1.5, Math.max(1, r - l - 7), 1); } }
[[lf, x * T + 1], [rt, (x + 1) * T - 6]].forEach(function (q) { if (!q[0]) return; var y0 = y * T + (up ? 6 : 0), hh = T - (up ? 6 : 0) - (dn && !pl ? 6 : 0); g.fillStyle = '#b8a68e'; g.fillRect(q[1] - 0.6, y0, 6.2, hh); g.fillStyle = '#ddd0ba'; g.fillRect(q[1], y0, 5, hh); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(q[1] + 0.6, y0, 1.1, hh); g.fillStyle = 'rgba(150,130,105,.6)'; g.fillRect(q[1], y0 + (up ? 0 : 10), 5, 0.9); });
    }
    // 6. 광장: 크기가 다른 판돌을 한 장씩 깔고 둘레를 돌로 두른다
    var pz = contour(W, H, function (i) { return G[i] === 5; }, { blur: 2, amp: 0.1, seed: 4 }), any = pz.loops.length;
    if (any) {
      g.strokeStyle = P.rim; g.lineWidth = 6; g.stroke(pz.path); g.fillStyle = '#b39f80'; g.fill(pz.path); g.save(); g.clip(pz.path);
      var bx0 = 1e9, by0 = 1e9, bx1 = 0, by1 = 0; for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (G[y * W + x] === 5) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x + 1); by1 = Math.max(by1, y + 1); }
      g.fillStyle = '#d3c4ab'; g.fillRect(bx0 * T - 8, by0 * T - 8, (bx1 - bx0) * T + 16, (by1 - by0) * T + 16);
      var mx = (bx0 + bx1) / 2 * T, my = (by0 + by1) / 2 * T, RG = ['#eae0cd', '#e6dac5', '#ede4d3', '#e3d7c3', '#e9ddc8'], sq = 0.86;
      function tile(a0, a1, r0, r1, col, h3) { g.beginPath(); g.ellipse(mx, my, r1, r1 * sq, 0, a0, a1); g.ellipse(mx, my, r0, r0 * sq, 0, a1, a0, true); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(mx, my, r1 - 1.2, (r1 - 1.2) * sq, 0, a0 + 0.01, a1 - 0.01); g.stroke(); }
      for (var rn = 0; rn < 24; rn++) { var r0 = 46 + rn * 17, r1 = r0 + 15.8, nT = Math.round(r1 * 6.2832 / 30), of2 = hs(rn, 1, 6) * 6.28; if (r0 > 260) break; for (var cn = 0; cn < nT; cn++) { var a0 = of2 + cn * 6.2832 / nT, h3 = hs(cn, rn, 13), gap = 1.3 / r1; tile(a0 + gap / 2, a0 + 6.2832 / nT - gap / 2, r0, r1, rn % 4 === 2 ? pick(['#dcc3ae', '#e0c9b5', '#d9bfa9'], h3) : pick(RG, h3), h3); } }
      g.fillStyle = '#cbb79a'; g.beginPath(); g.ellipse(mx, my, 45, 38.7, 0, 0, 7); g.fill(); g.fillStyle = '#efe6d5'; g.beginPath(); g.ellipse(mx, my, 43.6, 37.4, 0, 0, 7); g.fill();
      g.restore();
      [['#a08c70', 8.4], ['#d8cab2', 6.6], ['rgba(255,255,255,.35)', 1.2]].forEach(function (q) { g.strokeStyle = q[0]; g.lineWidth = q[1]; g.stroke(pz.path); });
      g.strokeStyle = 'rgba(140,120,95,.6)'; g.lineWidth = 1; pz.loops.forEach(function (l) { var d = 0, nxt = 12; for (var i = 0; i < l.length; i++) { var a = l[i], b = l[(i + 1) % l.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (nxt < d + L) { var t = (nxt - d) / L, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t, nx = (b[1] - a[1]) / L * 3.2, ny = -(b[0] - a[0]) / L * 3.2; g.beginPath(); g.moveTo(px - nx, py - ny); g.lineTo(px + nx, py + ny); g.stroke(); nxt += 27; } d += L; } });
    }
    // 7. 디딤돌길
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (PAVE[y * W + x] === 'stone' && G[y * W + x] === 1) [[0.32, 0.22, 10.5], [0.74, 0.72, 10]].forEach(function (q, k) { var h4 = hs(x * 3 + k, y, 19); stone(g, (x + q[0]) * T, (y + q[1]) * T, q[2] + h4 * 1.6, q[2] * 0.68, (h4 - 0.5) * 0.5, { ink: 'rgba(95,120,60,.55)', side: '#b3a894', top: ['#ddd4c4', '#d5ccbd', '#e2d9c8'] }, h4); if (!wi) tuft(g, (x + q[0]) * T + 9, (y + q[1]) * T + 5, 5, P.rim, P.hi, h4); });
    // 8. 꽃밭: 짙은 풀 위에 꽃 포기를 간격을 두고 심는다 (길·집과는 떨어뜨린다)
    var FK = [['daisy', 'cosmos'], ['daisy', 'dande'], ['lav', 'blue'], ['tulip', 'daisy']];
    e.PATCH.forEach(function (pc) {
      if (pc[2] && !(pc[0] < W && W > 44)) return;
      var cx = (pc[0] + 0.5) * T, cy = (pc[1] + 0.6) * T, rx = T * 2.15, ry2 = T * 1.45, ks = wi ? ['camel', 'camel'] : FK[(pc[0] + pc[1]) % 4], L = [], spots = [];
      function ok(px, py, m) { for (var a = 0; a < 6.28; a += 0.785) { var qx = px + Math.cos(a) * m, qy = py - 5 + Math.sin(a) * m * 0.8; if (at(qx, qy) !== 0 || !openAt(qx, qy)) return false; } return true; }
      for (var j = -4; j <= 4; j++) for (var i = -5; i <= 5; i++) { var h5 = hs(pc[0] * 31 + i, pc[1] * 17 + j, 23), px = cx + (i + (j & 1 ? 0.5 : 0)) * 27 + (h5 - 0.5) * 14, py = cy + j * 17 + (hs(i, j, pc[0]) - 0.5) * 11, dd = Math.pow((px - cx) / rx, 2) + Math.pow((py - cy) / ry2, 2); if (dd > 1) continue; if (ok(px, py, 14)) { L.push([px, py]); if (hs(i, j, pc[1] + 40) < (wi ? 0.55 : 0.74)) spots.push([px, py, h5]); } }
      L = L.filter(function (q) { return L.filter(function (z) { return Math.hypot(z[0] - q[0], z[1] - q[1]) < 40; }).length > 2 && spots.some(function (z) { return Math.hypot(z[0] - q[0], z[1] - q[1]) < 34; }); }); spots = spots.filter(function (z) { return L.some(function (q) { return q[0] === z[0] && q[1] === z[1]; }); });
      if (L.length < 3) return;
      function bed(k, dy, c) { g.fillStyle = c; L.forEach(function (q, i) { g.beginPath(); g.ellipse(q[0], q[1] - 5 + dy, 17 * k + (i % 3), 12.5 * k + (i % 2), 0, 0, 7); g.fill(); }); }
      if (!wi) { g.save(); g.globalAlpha = 0.45; bed(1.06, 1, P.lo); g.restore(); g.save(); g.globalAlpha = 0.35; bed(0.8, 0, P.t1); g.restore(); L.forEach(function (q, i) { var a = hs(i, pc[0], 3); tuft(g, q[0] + (a - 0.5) * 24, q[1] + 4, 6.5, P.rim, P.hi, a); tuft(g, q[0] - (a - 0.5) * 30, q[1] - 5, 5.5, P.t1, P.t2, 1 - a); }); }
      else { bed(1.05, 1.5, '#b9d0e2'); bed(1, 0, '#fbfeff'); }
      spots.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q) { putClump(g, ks[q[2] < 0.72 ? 0 : 1], q[2] * 10 % 1 < 0.5 ? 0 : 1, q[0], q[1] + 4, 27 + (q[2] * 7 % 1) * 6); });
    });
    if (e.rain) strew(wpx, RY * T, 118, 57, function (x, y, a, b) { if (a < 0.7 && clear(x, y, 22) && openAt(x, y) && openAt(x + 14, y) && openAt(x - 14, y)) puddle(g, x, y, 0.8 + b * 0.4); });
    // 9. 물가의 풀과 돌, 강의 연잎
    along(riv, 15, 81, function (x, y, nx, ny, a, b, c) {
      if (Math.abs(x - 22 * T) < 46) return;
      if (y < (RY + 1) * T) { if (wi) { if (a > 0.8) stone(g, x, y + 5, 7 + b * 3.5, 5 + b * 2, 0, RK, c); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y - 1, 11 + a * 5, 4 + b, Math.atan2(nx, -ny), 0, 7); g.fill(); return; } if (a < 0.7) tuft(g, x, y + 3.5, 7 + b * 4, P.rim, P.hi, c); else if (a < 0.86) stone(g, x, y + 5, 7 + b * 3.5, 5 + b * 2, 0, RK, c); else if (c < 0.7) { [[-3, 17], [1.5, 23], [5, 15]].forEach(function (q) { g.strokeStyle = '#3f6b2a'; g.lineWidth = 2.8; g.beginPath(); g.moveTo(x, y + 5); g.quadraticCurveTo(x + q[0] * 0.4, y - 6, x + q[0], y + 5 - q[1]); g.stroke(); g.strokeStyle = '#6fbe45'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = INK; g.beginPath(); g.ellipse(x + q[0], y + 3 - q[1], 2.9, 5.4, 0.08, 0, 7); g.fill(); g.fillStyle = '#b9763a'; g.beginPath(); g.ellipse(x + q[0], y + 3 - q[1], 2, 4.5, 0.08, 0, 7); g.fill(); }); tuft(g, x + 3, y + 7, 11, P.rim, P.hi, c); } }
      else if (a < 0.2) stone(g, x, y, 5 + b * 4, 3.8 + b * 2, 0, RK, c);
    });
    if (!wi) strew(wpx, 1, 150, 301, function (x, y, a, b, c) { y = RY * T + 32 + b * 14; if (a > 0.72 || Math.abs(x - 22 * T) < 56 || riv.inside(x, y) < 0.3) return; [[0, 0, 8], [14, 5, 6]].forEach(function (q, i) { g.save(); g.translate(x + q[0], y + q[1]); g.scale(1, 0.62); g.rotate(b * 6 + i * 2); g.fillStyle = 'rgba(20,90,150,.3)'; g.beginPath(); g.arc(0, 3, q[2], 0, 7); g.fill(); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, q[2], 0.35, 6); g.closePath(); g.lineWidth = 2.6; g.strokeStyle = '#285c25'; g.stroke(); g.fillStyle = i ? '#66b843' : '#7bcb4a'; g.fill(); g.restore(); }); if (c < 0.5) bloom2(g, x + 1, y - 2, 5.2); });
    function bloom2(g, x, y, r) { g.save(); g.lineJoin = 'round'; bloom(g, x, y, r, 6, CO.pink, MY, 2.6, 0); bloom(g, x, y, r, 6, ['#ffd3e2', '#ff9dbd', '#ffffff', '#c25586'], MY, 0, 0); g.restore(); }
    // 10. 나무 바닥: 모래 위 판자길, 다리, 선착장
    var wd = function (x, y) { return x >= 0 && y >= 0 && x < W && y < H && PAVE[y * W + x] === 'wood' && G[y * W + x] === 1; };
    g.fillStyle = 'rgba(150,105,50,.3)'; for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (wd(x, y) && !wd(x, y + 1)) g.fillRect(x * T + (wd(x - 1, y) ? 0 : 1), (y + 1) * T - 2, T, 5);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (wd(x, y)) {
      var vv = wd(x, y - 1) || wd(x, y + 1) || G[(y - 1) * W + x] === 4;   // 세로로 걷는 길은 가로 판자
      if (vv) { if (wd(x - 1, y) && (wd(x - 1, y - 1) || wd(x - 1, y + 1) || G[(y - 1) * W + x - 1] === 4)) continue; var wn = 1; while (wd(x + wn, y) && (wd(x + wn, y - 1) || wd(x + wn, y + 1))) wn++; for (var k2 = 0; k2 < 4; k2++) { var j2 = hs(x, y * 4 + k2, 6); plank(g, x * T - 1 + j2 * 3, y * T + k2 * 8 + 0.2, wn * T + 1 - j2 * 4.4, 7.8, j2, false); } }
      else for (var k3 = 0; k3 < 4; k3++) { var j3 = hs(x * 4 + k3, y, 6); plank(g, x * T + k3 * 8 + 0.2, y * T + 1 + j3 * 2.6, 7.8, T - 2 - j3 * 3, j3, true); }
    }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (G[y * W + x] === 4 && G[y * W + x - 1] !== 4 && G[(y - 1) * W + x] !== 4) {
      var bw = 1, bh = 1; while (G[y * W + x + bw] === 4) bw++; while (y + bh < H && G[(y + bh) * W + x] === 4) bh++;
      var bl = x * T, bt = y * T - (bw > 1 ? 7 : 3), bW = bw * T, bB = (y + bh) * T + (bw > 1 ? 7 : 2); g.fillStyle = 'rgba(18,80,130,.3)'; g.fillRect(bl - 1, bt + 9, bW + 9, bB - bt - 6);
      var nP = Math.round((bB - bt) / 8), ph = (bB - bt) / nP; for (var k4 = 0; k4 < nP; k4++) plank(g, bl, bt + k4 * ph, bW, ph - 0.1, hs(x, k4, y), false);
      if (bw > 1) { [bl - 1, bl + bW + 1].forEach(function (rx2) { var ys = [bt + 5, (bt + bB) / 2 + 2, bB + 1]; g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(rx2, ys[0] - 10); g.quadraticCurveTo(rx2, ys[1] - 16, rx2, ys[2] - 10); g.stroke(); g.lineWidth = 4.2; g.strokeStyle = '#c98645'; g.stroke(); ys.forEach(function (q) { post(g, rx2, q, 15); }); }); }
      else for (var py2 = bt + 8; py2 < bB; py2 += 30) { post(g, bl - 1, py2, 9); post(g, bl + bW + 1, py2, 9); }
    }
  };
})();
