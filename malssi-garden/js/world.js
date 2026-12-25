// 위에서 내려다보는 칸(타일) 마을 (말씨정원).
// 누른 칸까지 길을 찾아 걸어간다(터치로만 움직인다). 주민이나 건물 문을 누르면 그 앞까지 가서 말을 걸거나 들어간다.
// 바닥(풀·길·물·모래·돌바닥)은 이음매가 없도록 코드로 그린다. 나무·건물·캐릭터는 그림이 오면 IMG 에 넣는다.
(function () {
  var M = window.M, $ = M.$;
  var T = 32, W0 = 44, W = W0, H = 58;   // 칸 크기(화면 px), 지도 가로·세로 칸 수 (가로는 마을을 넓히면 늘어난다)
  var EXW = 8, EXMAX = 3;       // 마을 넓히기: 한 번에 오른쪽으로 8칸, 3번까지 (P.vdeco.lay.ex)
  var STEP = 170;               // 한 칸 걷는 시간(ms)
  // 그림이 오면 켠다. 예: tree: 'img/w-tree.png', house_bear: 'img/w-house-bear.png', ch_rabbit: 'img/ch-rabbit.png'(앞·뒤·옆 세 칸)
  var IMG = {};
  var WI = 'img/w/', CH_H = 1.6;   // 캐릭터 키(칸): 곰 기준
  // 실제 덩치를 생각한 크기 (곰 = 1)
  var SIZE = { bear: 1, panda: 1, lion: 1.05, elephant: 1.25, camel: 1.15, deer: 0.9, dog: 0.8, fox: 0.8, sheep: 0.85, koala: 0.75, monkey: 0.8, otter: 0.72, penguin: 0.75, owl: 0.62, cat: 0.68, squirrel: 0.58, hedgehog: 0.55, hamster: 0.5, duck: 0.6, chick: 0.5, rabbit: 0.72, raccoon: 0.8, rudolph: 0.9, tortoise: 0.7, polar: 1.05, dolphin: 0.85, sealion: 0.8, cheetah: 0.9, eagle: 0.8, redpanda: 0.72 };
  function sizeOf(a) { return a.kind === 'npc' ? SIZE[a.id] || 0.8 : (a.kind === 'mate' && a.av === 'raccoon') || (a.kind === 'me' && M.visiting) ? SIZE.raccoon : a.riding ? rideSize(a) : SIZE.rabbit; }
  function rideOf(a) { return a.kind === 'mate' ? (a.rv || 'bike') : (M.rideNow ? M.rideNow() || 'bike' : 'bike'); }
  function rideSize(a) { var r = M.rideInfo ? M.rideInfo(rideOf(a)) : null; return r && r.size ? r.size : 0.85; }
  M.charSize = function (id) { return SIZE[id] || 0.8; };
  var TILES = ['lawn', 'grass1', 'grass3', 'path', 'water', 'sand', 'plaza', 'plankh', 'flowers', 'fl-daisy', 'fl-dandelion', 'fl-lavender', 'fl-tulip', 'gr-clover', 'gr-tall', 'gr-moss', 'gr-leaves', 'pa-stone', 'pa-gravel', 'pa-wood', 'pa-brick', 'se-snow', 'se-petal', 'se-sand', 'se-puddle'];
  var TREES = ['t-green', 't-autumn', 't-cherry', 't-pine', 't-green2', 't-cherry2', 't-pine2', 't-green3', 't-cherry3'];
  var FLOWERS = ['d-flower1', 'd-flower2', 'd-tulip', 'd-grass1', 'd-grass2'];
  var DECO = ['d-bush1', 'd-bush2', 'd-bush3', 'd-bush4', 'd-bush5', 'd-bush6', 'd-bush7', 'd-flowerbush', 'd-rock', 'd-rock2', 'd-rock3', 'd-rock4', 'd-rocks', 'd-stump'];

  // ---------- 지도 만들기 ----------
  // 바닥: 0 풀, 1 길, 2 물, 3 모래, 4 다리, 5 돌바닥(광장)
  var G = [], SOLID = [], OBJ = [], DOORS = {}, built = false, PATCH = [], LOTOBJ = [], groundRes = -1, groundWx = null, PAVE = [];
  // 정원 가게(id 'shop')는 집 옆 뒷마당 텃밭으로 그린다 (yard)
  var BUILD = [
    { id: 'museum', name: '박물관', x: 4, y: 5, w: 5, h: 3, color: '#c9d6e8', roof: '#7d8fb3', em: '🏛️' },
    { id: 'shop', name: '뒷마당 정원', x: 4, y: 14, w: 4, h: 3, yard: true, color: '#ffe3ea', roof: '#ff8fab', em: '🌷' },
    { id: 'home', name: '내 집', x: 9, y: 15, w: 3, h: 2, color: '#fff', roof: '#e07a5f', em: '🐰' },
    { id: 'gift', name: '선물 교환소', x: 30, y: 15, w: 3, h: 2, color: '#fff3c9', roof: '#ffb02e', em: '🎁' },
    { id: 'den', name: '두더지 땅굴', x: 36, y: 5, w: 3, h: 2, color: '#c9a06a', roof: '#8a5a2b', em: '⛏️' },
    { id: 'store', name: '잡화점', x: 35, y: 15, w: 3, h: 2, color: '#e9f7e4', roof: '#6cbf7a', em: '🛍️' },
    { id: 'arena', name: '곤충 경기장', x: 11, y: 19, w: 5, h: 2, color: '#e6f4d8', roof: '#7fb069', em: '🪲' }
  ];
  var LOTS = [[3, 26], [8, 26], [13, 26], [25, 26], [30, 26], [35, 26], [3, 33], [8, 33], [13, 33], [25, 33], [30, 33], [35, 33],
    [12, 5], [16, 5], [25, 5], [30, 5], [3, 40], [8, 40], [13, 40], [25, 40], [30, 40], [35, 40],
    [39, 26], [39, 33], [39, 40], [17, 33], [39, 5]];   // 13번째부터는 새 주민 자리
  var HOUSE_COL = { bear: '#d9a066', squirrel: '#c98b5a', chick: '#ffe08a', hedgehog: '#e8b4a0', panda: '#e8e8e8', fox: '#f4a261', koala: '#b8c4d6', hamster: '#f6d6a8', penguin: '#cfe9f7', cat: '#f3d9b1', sheep: '#fbf7ef', owl: '#b5926a', dog: '#fff1dc', otter: '#e6c48a', deer: '#d9eccc', duck: '#ffe680', lion: '#f6a54b', camel: '#e8c99a', elephant: '#c9ccd6', monkey: '#c79a6a', tortoise: '#9cc27a', polar: '#e6f0fa', dolphin: '#bfe3f5', sealion: '#cfe0f5', cheetah: '#f1d79a', eagle: '#c8a27a', redpanda: '#e9a46b' };
  var BOARD = { x: 18, y: 15 }, PIER = { x: 30, y: 55 };
  var SEA_Y = 52, RIVER_Y = 47, SAND_Y = 49;

  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function exOf(l) { var e = Math.floor(+(l && l.ex) || 0); return e < 0 ? 0 : e > EXMAX ? EXMAX : e; }
  function setW(nw) { if (nw === W) return; W = nw; fpSeen = fpPrev = fpQ = null; ground = null; }
  function set(x, y, v) { if (x >= 0 && y >= 0 && x < W && y < H) G[y * W + x] = v; }
  function hpath(y, x1, x2) { for (var x = x1; x <= x2; x++) { set(x, y, 1); } }
  function vpath(x, y1, y2) { for (var y = y1; y <= y2; y++) { set(x, y, 1); } }
  function solid(x, y, v) { if (x >= 0 && y >= 0 && x < W && y < H) SOLID[y * W + x] = v || 1; }
  // ---------- 마을 배치 바꾸기 (P.vdeco.lay, village2.js) ----------
  // lay = { m: { 자리 이름: [x, y] }, pa: { 'p칸번호': 1 길 깔기 | 0 길 걷기 }, na: 1 이면 옮긴 건물에 길을 저절로 내지 않는다 }
  // 자리 이름: 'b:museum' 건물, 'l:3' 주민 집(우체통 포함), 'o:lamp1' 광장 시설, 'f0'·'t5_9'·'r3_4' 나무·덤불·바위
  // 바닥에 그린 무늬처럼 저절로 생기는 나무·꽃(SCAT)은 처음 배치로 한 번만 뽑아 두고, 건물을 옮겨도 자리가 바뀌지 않게 한다
  var DEF_B = BUILD.map(function (b) { return [b.x, b.y]; }), DEF_L = LOTS.map(function (l) { return l.slice(); }), DEF_BOARD = [BOARD.x, BOARD.y];
  var DEFPOS = {}, BLOCK = [], OWN = [], MOV = [], SCAT = null, builtSig = '', MAILP = { x: 16, y: 17 }, MARKP = { x: 25, y: 15 };
  function occ(i) { return SOLID[i] || BLOCK[i]; }
  function curLay() { var l = M.layNow ? M.layNow() : null; return l && typeof l === 'object' ? l : {}; }
  function laySig(l) { return JSON.stringify([l.m || {}, l.pa || {}, l.na ? 1 : 0, exOf(l)]); }
  function layPos(m, key, x, y) { var p = m && m[key]; return p && typeof p[0] === 'number' && typeof p[1] === 'number' && p[0] >= 0 && p[1] >= 0 && p[0] < W && p[1] < H ? [Math.floor(p[0]), Math.floor(p[1])] : [x, y]; }
  // 차지하는 칸: 그림이 서 있는 바닥 전체(BLOCK)는 다른 것을 못 놓고, 그중 앞쪽 줄(solidFrom부터)만 못 지나간다
  function mark(key, cells, solidFrom, v) { cells.forEach(function (c) { var i = c[1] * W + c[0]; if (c[0] < 0 || c[1] < 0 || c[0] >= W || c[1] >= H) return; BLOCK[i] = 1; OWN[i] = key; if (c[2] >= solidFrom) SOLID[i] = v || 1; }); }
  function rectCells(x, y, w, h) { var a = []; for (var dy = 0; dy < h; dy++) for (var dx = 0; dx < w; dx++) a.push([x + dx, y + dy, dy]); return a; }
  function lotCells(x, y) { var a = rectCells(x, y, 3, 3); a.push([x + 3, y + 2, 2]); return a; }
  // 옮긴 건물·집: 문 앞에서 가장 가까운 길(또는 광장)까지 풀밭 위로 길을 낸다
  function bfsPath(sx, sy, out) {
    var si = sy * W + sx; if (G[si] === 1 || G[si] === 5) return;
    var prev = {}, q = [si], n = 0, goal = -1; prev[si] = -1;
    while (q.length && n < 2500) {
      var c = q.shift(), cx = c % W, cy = (c - cx) / W; n++;
      if (c !== si && (G[c] === 1 || G[c] === 5)) { goal = c; break; }
      [[0, 1], [1, 0], [-1, 0], [0, -1]].forEach(function (d) { var x = cx + d[0], y = cy + d[1], i = y * W + x; if (x < 1 || y < 3 || x > W - 2 || y >= RIVER_Y || i in prev) return; if (G[i] !== 0 && G[i] !== 1 && G[i] !== 5) return; if (occ(i) && G[i] === 0) return; prev[i] = c; q.push(i); });
    }
    if (goal < 0) { if (G[si] === 0) { G[si] = 1; if (out) out.push(si); } return; }
    for (var p = prev[goal]; p >= 0; p = prev[p]) if (G[p] === 0) { G[p] = 1; if (out) out.push(p); }
  }
  function layout(lay) {
    var i, x, y, m = lay.m || {}, auto = [];
    setW(W0 + EXW * exOf(lay));
    for (i = 0; i < W * H; i++) { G[i] = 0; SOLID[i] = 0; BLOCK[i] = 0; OWN[i] = ''; }
    OBJ.length = 0; DOORS = {}; LOTOBJ = []; PAVE = []; MOV = []; YIELD = []; DSOL = []; RUDY = null;
    // 길
    vpath(21, 3, 46); vpath(22, 3, 46);
    var RX = W - 4;   // 큰길 오른쪽 끝 (넓힌 마을에서는 끝에 세로 길을 하나 더 내서 이어 준다)
    hpath(12, 3, RX); hpath(24, 3, RX); hpath(31, 3, RX); hpath(38, 3, RX); hpath(45, 3, RX);
    if (W > W0) vpath(RX, 12, 45);
    for (y = 14; y <= 21; y++) for (x = 16; x <= 27; x++) set(x, y, 5);   // 광장
    // 강과 다리
    for (x = 0; x < W; x++) { set(x, RIVER_Y, 2); set(x, RIVER_Y + 1, 2); }
    [21, 22].forEach(function (bx) { set(bx, RIVER_Y, 4); set(bx, RIVER_Y + 1, 4); });
    // 모래사장과 바다, 선착장
    for (y = SAND_Y; y < SEA_Y; y++) for (x = 0; x < W; x++) set(x, y, 3);
    for (y = SEA_Y; y < H; y++) for (x = 0; x < W; x++) set(x, y, 2);
    for (y = SEA_Y; y <= PIER.y; y++) set(PIER.x, y, 4);
    vpath(21, SAND_Y, SEA_Y - 1); vpath(22, SAND_Y, SEA_Y - 1); hpath(SAND_Y + 1, 22, PIER.x);
    // 건물: 몸통은 막히고(높은 건물은 앞쪽 두 줄만), 문 앞 칸까지 길을 낸다
    BUILD.forEach(function (b, n) {
      var p = layPos(m, 'b:' + b.id, DEF_B[n][0], DEF_B[n][1]), moved = p[0] !== DEF_B[n][0] || p[1] !== DEF_B[n][1];
      b.x = p[0]; b.y = p[1];
      mark('b:' + b.id, rectCells(b.x, b.y, b.w, b.h), b.yard || b.h < 3 ? 0 : b.h - 2, 1);
      var dx = b.x + Math.floor(b.w / 2), dy = b.y + b.h;   // 문 앞 칸
      b.door = { x: dx, y: dy }; DOORS[dx + ',' + dy] = { type: 'place', id: b.id };
      if (moved) auto.push([dx, dy, null]);
      else { var py = dy; while (py < H && G[py * W + dx] !== 1 && G[py * W + dx] !== 5) { set(dx, py, 1); py++; } }
      OBJ.push({ kind: 'build', b: b, y: b.y + b.h });
      MOV.push({ key: 'b:' + b.id, x: b.x, y: b.y, cells: function (x2, y2) { return rectCells(x2, y2, b.w, b.h); }, door: [Math.floor(b.w / 2), b.h], up: 2, name: b.name });
    });
    // 주민 집: 집 3×3(뒷줄은 지나갈 수 있다) + 옆 우체통
    LOTS = DEF_L.map(function (l, k) { return layPos(m, 'l:' + k, l[0], l[1]); });
    LOTS.forEach(function (l, k) {
      var moved = l[0] !== DEF_L[k][0] || l[1] !== DEF_L[k][1];
      var lot = { x: l[0], y: l[1], w: 3, h: 3, k: k };
      lot.door = { x: l[0] + 1, y: l[1] + 3 }; DOORS[lot.door.x + ',' + lot.door.y] = { type: 'lot', k: k };
      mark('l:' + k, lotCells(l[0], l[1]), 1, 2 + k);   // 집터 (집이 없으면 나중에 풀어 준다)
      lot.stub = [];
      if (moved) auto.push([lot.door.x, lot.door.y, lot.stub]);
      else { var py = lot.door.y; while (py < H && G[py * W + lot.door.x] !== 1) { set(lot.door.x, py, 1); lot.stub.push(py * W + lot.door.x); py++; } }
      LOTOBJ[k] = lot;
      OBJ.push({ kind: 'lot', lot: lot, y: lot.y + 3 });
      OBJ.push({ kind: 'mail', k: k, x: l[0] + 3.5, y: l[1] + 3, skin: 'rmail' + k, stx: l[0] + 3, sty: l[1] + 2, sw: 1 });
      MOV.push({ key: 'l:' + k, k: k, x: l[0], y: l[1], cells: lotCells, door: [1, 3], up: 2 });
    });
    // 게시판·선착장·다리
    var bp = layPos(m, 'o:board', DEF_BOARD[0], DEF_BOARD[1]); BOARD = { x: bp[0], y: bp[1] };
    mark('o:board', rectCells(BOARD.x, BOARD.y, 2, 1), 0, 1); OBJ.push({ kind: 'board', x: BOARD.x, y: BOARD.y + 1 }); DOORS[BOARD.x + ',' + (BOARD.y + 1)] = { type: 'place', id: 'board' };
    MOV.push({ key: 'o:board', x: BOARD.x, y: BOARD.y, cells: function (x2, y2) { return rectCells(x2, y2, 2, 1); }, door: [0, 1], up: 2, name: '게시판' });
    DOORS[PIER.x + ',' + PIER.y] = { type: 'place', id: 'pier' };
    solid(PIER.x + 1, SAND_Y + 2); OBJ.push({ kind: 'img', src: 'o-sign', x: PIER.x + 1.5, y: SAND_Y + 3, h: 1.1 }); OBJ.push({ kind: 'label', text: '🎣 낚시터', x: PIER.x + 1.5, y: SAND_Y + 1.6, z: SAND_Y + 3 });
    OBJ.push({ kind: 'img', src: 'o-pier', x: PIER.x + 0.5, y: PIER.y + 1.4, h: 1.6, under: true });
    OBJ.push({ kind: 'img', src: 'm-arch', x: 22, y: 13.6, h: 2.4 });
    // 광장 시설: 옮길 수 있다 (자리 이름은 모양 바꾸기 자리 이름과 같다)
    function pob(key, x0, y0, w, mk, name, cond) {
      DEFPOS[key] = [x0, y0]; var p = layPos(m, key, x0, y0);
      if (cond && !cond(p[0], p[1])) return null;
      mark(key, rectCells(p[0], p[1], w, 1), 0, 1);
      var o = mk(p[0], p[1]); o.mkey = key; OBJ.push(o);
      MOV.push({ key: key, x: p[0], y: p[1], cells: function (x2, y2) { return rectCells(x2, y2, w, 1); }, up: 1, name: name });
      return p;
    }
    [[16, 14, 'o-lamp'], [27, 14, 'o-lamp1'], [16, 21, 'o-lamp2'], [27, 21, 'o-lamp3']].forEach(function (q) { var sk = 'lamp' + q[2].slice(6); pob('o:' + sk, q[0], q[1], 1, function (x2, y2) { return { kind: 'img', src: q[2], x: x2 + 0.5, y: y2 + 1, h: 1.6, skin: sk, stx: x2, sty: y2, sw: 1 }; }, '가로등'); });
    [[24, 18, 'o-bench'], [24, 20, 'o-bench1'], [17, 19, 'o-bench2']].forEach(function (q) { var sk = 'bench' + q[2].slice(7); pob('o:' + sk, q[0], q[1], 2, function (x2, y2) { return { kind: 'img', src: q[2], x: x2 + 1, y: y2 + 1, h: 1.1, skin: sk, stx: x2, sty: y2, sw: 2 }; }, '벤치'); });
    [[19, 14, 'o-planter', '화분'], [24, 14, 'o-flowerbed', '꽃밭']].forEach(function (q) { pob('o:' + q[2].slice(2), q[0], q[1], 1, function (x2, y2) { return { kind: 'img', src: q[2], x: x2 + 0.5, y: y2 + 1, h: 0.9 }; }, q[3]); });
    pob('o:fountain', 21, 17, 2, function (x2, y2) { return { kind: 'img', src: 'x-fountain', x: x2 + 1, y: y2 + 1, h: 1.7, skin: 'fountain', stx: x2, sty: y2, sw: 2 }; }, '분수');
    pob('o:well', 19, 20, 1, function (x2, y2) { return { kind: 'img', src: 'o-well', x: x2 + 0.5, y: y2 + 1, h: 1.5, skin: 'well', stx: x2, sty: y2, sw: 1 }; }, '우물');
    // 떠돌이 장터는 장 서는 날에만 보이고 막지 않는다
    DEFPOS['o:market'] = [25, 15]; var mk2 = layPos(m, 'o:market', 25, 15); MARKP = { x: mk2[0], y: mk2[1] };
    OBJ.push({ kind: 'market', x: MARKP.x + 0.5, y: MARKP.y + 1, tx: MARKP.x, ty: MARKP.y });
    MOV.push({ key: 'o:market', x: MARKP.x, y: MARKP.y, cells: function (x2, y2) { return rectCells(x2, y2, 2, 1); }, up: 2, name: '떠돌이 장터', soft: 1 });
    var mp = pob('o:mail', 16, 17, 1, function (x2, y2) { return { kind: 'mailbox', x: x2 + 0.5, y: y2 + 1, skin: 'mail', stx: x2, sty: y2, sw: 1 }; }, '우체통'); if (mp) MAILP = { x: mp[0], y: mp[1] };
    pob('o:sign', 23, 13, 1, function (x2, y2) { return { kind: 'img', src: 'x-signpost', x: x2 + 0.5, y: y2 + 1, h: 1.4, skin: 'sign', stx: x2, sty: y2, sw: 1 }; }, '이정표');
    [[33, 18, 'x-barrel', 1, '나무통'], [34, 18, 'x-applecrate', 0.9, '사과 상자'], [29, 19, 'x-flowercart', 1.1, '꽃수레'], [3, 19, 'x-tulipbox', 0.9, '튤립 상자'], [13, 18, 'x-topiary', 1.3, '모양 나무'], [15, 23, 'x-flag', 1.6, '깃발'], [28, 23, 'x-flag', 1.6, '깃발']].forEach(function (q, n) {
      pob('o:p' + n, q[0], q[1], 1, function (x2, y2) { return { kind: 'img', src: q[2], x: x2 + 0.5, y: y2 + 1, h: q[3] }; }, q[4], function (x2, y2) { var gi = y2 * W + x2; return G[gi] === 0 && !occ(gi); });
    });
    // 옮긴 건물·집의 길
    if (!lay.na) auto.forEach(function (a) { bfsPath(a[0], a[1], a[2]); });
    // 직접 깐 길·걷어 낸 길 (바닥 그림만 바뀌고 걷는 길은 그대로다)
    var pa = lay.pa || {};
    // 자리 이름: 'q가로_세로' (예전 기록 'p칸번호'는 가로 44칸 지도의 칸 번호)
    Object.keys(pa).forEach(function (k) {
      var s2 = String(k), mm = /^q(\d+)_(\d+)$/.exec(s2), x2, y2;
      if (mm) { x2 = +mm[1]; y2 = +mm[2]; } else { var j0 = parseInt(s2.replace(/^p/, ''), 10); if (!(j0 >= 0)) return; x2 = j0 % W0; y2 = Math.floor(j0 / W0); }
      if (x2 < 0 || x2 >= W || y2 < 3 || y2 >= RIVER_Y - 1) return;
      var j = y2 * W + x2; if (pa[k] && G[j] === 0 && !occ(j)) G[j] = 1; else if (!pa[k] && G[j] === 1) G[j] = 0;
    });
    // 길 재료: 박물관 길과 광장으로 들어오는 큰길은 벽돌, 땅굴 가는 길은 디딤돌, 바닷가 길은 나무 판자
    function pave(x2, y2, kind) { if (G[y2 * W + x2] === 1) PAVE[y2 * W + x2] = kind; }
    for (y = 3; y <= 13; y++) { pave(21, y, 'brick'); pave(22, y, 'brick'); }
    BUILD.forEach(function (b) { var kind = b.id === 'museum' ? 'brick' : b.id === 'den' ? 'stone' : null; if (!kind) return; for (y = b.door.y; y < H && G[y * W + b.door.x] === 1 && y !== 12; y++) pave(b.door.x, y, kind); });
    for (y = SAND_Y; y < SEA_Y; y++) for (x = 0; x < W; x++) pave(x, y, 'wood');
  }
  // 저절로 나는 나무·바위·꽃·계절 장식 (처음 배치에서 한 번만 뽑는다)
  function scatter() {
    var x, y;
    function sc(o, key) { o.key = o.key || key; o.tx0 = o.tx; o.ty0 = o.ty; o.ox = o.x - o.tx; o.oy = o.y - o.ty; return o; }
    // 열매 나무 6그루: 사방이 풀인 곳에 서로 떨어뜨려 심는다
    var rf = rnd(31), FK = ['apple', 'orange', 'peach', 'pear', 'cherry', 'apple'], fts = [];
    for (var tries = 0; tries < 3000 && fts.length < FK.length; tries++) {
      var fx = 3 + Math.floor(rf() * (W - 6)), fy = 4 + Math.floor(rf() * 40), okk = true;
      for (var a2 = -1; a2 <= 1 && okk; a2++) for (var b2 = -1; b2 <= 1; b2++) { var gi = (fy + b2) * W + fx + a2; if (G[gi] !== 0 || occ(gi)) { okk = false; break; } }
      if (okk && fts.every(function (f) { return Math.abs(f[0] - fx) + Math.abs(f[1] - fy) > 6; })) fts.push([fx, fy]);
    }
    fts.forEach(function (f, k) { solid(f[0], f[1]); OBJ.push(sc({ kind: 'ftree', fk: FK[k], key: 'f' + k, tx: f[0], ty: f[1], x: f[0] + 0.5, y: f[1] + 1, h: 2.5 })); });
    // 숲 테두리와 흩어진 나무·덤불·바위·꽃
    var r = rnd(7), TREEAT = [], FOREST = ['t-green', 't-green2', 't-green3', 't-pine', 't-pine2', 't-green', 't-autumn', 't-cherry'];
    for (y = 0; y < RIVER_Y; y++) for (x = 0; x < W; x++) {
      var edge = y < 3 || x < 2 || x > W - 3;
      if (G[y * W + x] !== 0 || occ(y * W + x)) continue;
      var nearPath = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]].some(function (d) { var v = G[(y + d[1]) * W + x + d[0]]; return v === 1 || v === 5 || occ((y + d[1]) * W + x + d[0]); });
      var q = r();
      var crowd = 0; for (var dy2 = -1; dy2 <= 1; dy2++) for (var dx2 = -1; dx2 <= 1; dx2++) if (TREEAT[(y + dy2) * W + x + dx2]) crowd++;
      if ((edge ? q < 0.55 : (!nearPath && q < 0.05)) && crowd < (edge ? 3 : 1)) {
        solid(x, y); TREEAT[y * W + x] = 1;
        var tn = edge ? FOREST[Math.floor(r() * FOREST.length)] : TREES[Math.floor(r() * TREES.length)];
        OBJ.push(sc({ kind: 'tree', src: tn, key: 't' + x + '_' + y, tx: x, ty: y, pine: tn.indexOf('pine') >= 0, x: x + 0.5 + (r() - 0.5) * 0.3, y: y + 1, h: (tn.indexOf('pine') >= 0 ? 2.6 : 2.2) + r() * 0.35 }));
      }
      else if (!nearPath && q < 0.085 && !crowd) { solid(x, y); var dn = DECO[Math.floor(r() * DECO.length)], isRock = dn.indexOf('rock') >= 0; OBJ.push(sc({ kind: isRock ? 'rock' : 'img', src: dn, key: 'r' + x + '_' + y, tx: x, ty: y, x: x + 0.5, y: y + 1, h: isRock ? 1.0 : 0.8 + r() * 0.2 })); }
    }
    // 꽃은 군락으로: 풀밭 몇 군데에 같은 꽃을 모아 심는다
    var rfl = rnd(23), patches = [];
    for (var pt = 0; pt < 4000 && patches.length < 16; pt++) {
      var cx = 3 + Math.floor(rfl() * (W - 6)), cy = 4 + Math.floor(rfl() * (RIVER_Y - 6));
      if (G[cy * W + cx] !== 0 || occ(cy * W + cx)) continue;
      if (patches.some(function (p) { return Math.abs(p[0] - cx) + Math.abs(p[1] - cy) < 7; })) continue;
      patches.push([cx, cy]); PATCH.push([cx, cy]);
      var kind = FLOWERS[patches.length % FLOWERS.length], n2 = 14 + Math.floor(rfl() * 8);
      for (var f2 = 0; f2 < n2; f2++) {   // 한 칸에 여러 송이씩, 가운데일수록 촘촘하게
        var ang = rfl() * 6.283, rad = Math.sqrt(rfl()) * 1.7, fxf = cx + 0.5 + Math.cos(ang) * rad * 1.15, fyf = cy + 0.6 + Math.sin(ang) * rad * 0.8;
        var fx2 = Math.floor(fxf), fy2 = Math.floor(fyf);
        if (G[fy2 * W + fx2] !== 0 || occ(fy2 * W + fx2) || DOORS[fx2 + ',' + fy2]) continue;
        OBJ.push({ kind: 'img', src: f2 % 4 === 3 ? FLOWERS[(patches.length + 1) % FLOWERS.length] : kind, x: fxf, y: fyf + 0.35, h: 0.38 + rfl() * 0.16, flat: true, fi: fy2 * W + fx2 });
      }
    }
    // 계절 장식
    if (M.seasonObjs) M.seasonObjs(function (x2, y2) { return G[y2 * W + x2] === 0 && !occ(y2 * W + x2) && !DOORS[x2 + ',' + y2]; }).forEach(function (o) { solid(o.x, o.y); OBJ.push(sc({ kind: 'img', src: o.src, x: o.x + 0.5, y: o.y + 1, h: o.h, season: true, tx: o.x, ty: o.y }, '')); });
    // (모래사장의 조개 무늬 장식은 뺐다: 누를 수 없는데 주울 수 있는 조개처럼 보여서 헷갈렸다. 진짜 조개는 gather.js가 모래사장에 놓는다)
  }
  // 넓힌 땅의 나무·덤불·꽃: 줄마다 따로 뽑아서, 더 넓혀도 앞서 넓힌 땅의 나무 자리는 (오른쪽 끝 숲 줄 말고는) 그대로다
  var EXT = null;
  function extScatter() {
    var x, y, x0 = W0 - 2, TA = [], FOREST = ['t-green', 't-green2', 't-green3', 't-pine', 't-pine2', 't-green', 't-autumn', 't-cherry'];
    function sc(o) { o.ext = 1; o.tx0 = o.tx; o.ty0 = o.ty; o.ox = o.x - o.tx; o.oy = o.y - o.ty; return o; }
    for (x = x0; x < W; x++) {
      var r = rnd(7919 + x * 131);
      for (y = 0; y < RIVER_Y; y++) {
        var q = r(), q2 = r(), q3 = r(), q4 = r();
        if (x < W0 && y < 3) continue;   // 예전 지도 위쪽 숲은 처음 그대로
        var edge = y < 3 || x > W - 3, i = y * W + x;
        if (G[i] !== 0 || occ(i)) continue;
        var nearPath = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]].some(function (d) { var j = (y + d[1]) * W + x + d[0], v = G[j]; return v === 1 || v === 5 || occ(j); });
        var crowd = 0; for (var dy2 = -1; dy2 <= 1; dy2++) for (var dx2 = -1; dx2 <= 1; dx2++) if (TA[(y + dy2) * W + x + dx2]) crowd++;
        if ((edge ? q < 0.55 : (!nearPath && q < 0.06)) && crowd < (edge ? 3 : 1)) {
          solid(x, y); TA[i] = 1;
          var tn = edge ? FOREST[Math.floor(q2 * FOREST.length)] : TREES[Math.floor(q2 * TREES.length)], pine = tn.indexOf('pine') >= 0;
          OBJ.push(sc({ kind: 'tree', src: tn, key: 'u' + x + '_' + y, tx: x, ty: y, pine: pine, x: x + 0.5 + (q3 - 0.5) * 0.3, y: y + 1, h: (pine ? 2.6 : 2.2) + q4 * 0.35 }));
        } else if (!edge && !nearPath && q < 0.095 && !crowd) {
          solid(x, y); var dn = DECO[Math.floor(q2 * DECO.length)], isRock = dn.indexOf('rock') >= 0;
          OBJ.push(sc({ kind: isRock ? 'rock' : 'img', src: dn, key: 'v' + x + '_' + y, tx: x, ty: y, x: x + 0.5, y: y + 1, h: isRock ? 1.0 : 0.8 + q3 * 0.2 }));
        }
      }
    }
    // 꽃 군락 (넓힌 한 번마다 두 군데)
    var rf = rnd(4243 + W), made = 0;
    for (var t = 0; t < 2000 && made < (W - W0) / 4; t++) {
      var cx = W0 + Math.floor(rf() * (W - W0 - 3)), cy = 4 + Math.floor(rf() * (RIVER_Y - 6));
      if (G[cy * W + cx] !== 0 || occ(cy * W + cx) || PATCH.some(function (p) { return Math.abs(p[0] - cx) + Math.abs(p[1] - cy) < 7; })) continue;
      made++; PATCH.push([cx, cy, 1]);
      var kind = FLOWERS[(cx + cy) % FLOWERS.length], n2 = 14 + Math.floor(rf() * 8);
      for (var f2 = 0; f2 < n2; f2++) {
        var ang = rf() * 6.283, rad = Math.sqrt(rf()) * 1.7, fxf = cx + 0.5 + Math.cos(ang) * rad * 1.15, fyf = cy + 0.6 + Math.sin(ang) * rad * 0.8, fx2 = Math.floor(fxf), fy2 = Math.floor(fyf);
        if (G[fy2 * W + fx2] !== 0 || occ(fy2 * W + fx2) || DOORS[fx2 + ',' + fy2]) continue;
        OBJ.push({ kind: 'img', src: f2 % 4 === 3 ? FLOWERS[(cx + cy + 1) % FLOWERS.length] : kind, x: fxf, y: fyf + 0.35, h: 0.38 + rf() * 0.16, flat: true, fx: fx2, fy: fy2, ext: 1 });
      }
    }
  }
  var SC_NAME = { tree: '나무', ftree: '열매 나무', rock: '바위', img: '덤불' };
  function extList() { return W > W0 && EXT && EXT.w === W ? EXT.list : []; }
  function addScatter(m) {
    function free(x, y) { var i = y * W + x; return x >= 0 && y >= 0 && x < W && y < RIVER_Y && G[i] === 0 && !occ(i) && !DOORS[x + ',' + y]; }
    SCAT.concat(extList()).forEach(function (o) {
      if (o.tx0 === undefined) { if (o.fx === undefined) { OBJ.push(o); return; } var fi = o.fy * W + o.fx; if (o.fx < W && G[fi] === 0 && !occ(fi) && !DOORS[o.fx + ',' + o.fy]) OBJ.push(o); return; }
      // 넓힌 마을: 예전 오른쪽 끝 숲 줄은 걷어 낸다 (옮겨 둔 나무는 그대로)
      if (W > W0 && o.kind === 'tree' && !o.ext && o.tx0 >= W0 - 2 && o.ty0 >= 3 && !(o.key && m[o.key])) return;
      var p = o.key ? layPos(m, o.key, o.tx0, o.ty0) : [o.tx0, o.ty0];
      if (!free(p[0], p[1])) p = [o.tx0, o.ty0];
      if (!free(p[0], p[1])) return;   // 옮긴 건물 밑이 되면 잠시 쉰다 (건물을 치우면 다시 난다)
      o.tx = p[0]; o.ty = p[1]; o.x = p[0] + o.ox; o.y = p[1] + o.oy;
      var i = p[1] * W + p[0]; SOLID[i] = 1; OWN[i] = '~' + (o.key || '');
      OBJ.push(o);
      if (o.key && !o.season && o.tx > 0 && o.tx < W - 1 && o.ty >= 3) MOV.push({ key: o.key, x: o.tx, y: o.ty, cells: function (x2, y2) { return [[x2, y2, 0]]; }, up: o.kind === 'tree' || o.kind === 'ftree' ? 2 : 0, sc: 1, name: SC_NAME[o.kind] || '나무' });
    });
  }
  function build() {
    var lay = curLay(), sig = laySig(lay);
    if (built && sig === builtSig) return false;
    if (!SCAT) {
      layout({}); var n0 = OBJ.length; scatter(); SCAT = OBJ.slice(n0);
      SCAT.forEach(function (o) { if (o.fi !== undefined) { o.fx = o.fi % W0; o.fy = Math.floor(o.fi / W0); delete o.fi; } });   // 꽃 자리는 가로·세로로 (지도 가로가 바뀌어도 그대로)
    }
    var ex = exOf(lay);
    if (ex && (!EXT || EXT.w !== W0 + EXW * ex)) { PATCH = PATCH.filter(function (p) { return !p[2]; }); layout({ ex: ex }); var n1 = OBJ.length; extScatter(); EXT = { w: W, list: OBJ.slice(n1) }; }
    layout(lay); addScatter(lay.m || {});
    built = true; builtSig = sig; cands = null; dailyCache = null;
    rudyBuild(lay);
    return true;
  }
  // ---------- 루돌프의 집 (12월 1일 ~ 1월 15일, rudolph.js): 광장에서 가까운 빈 풀밭 3×2칸에 짓는다 ----------
  var RUDY = null, rudyTest = false;
  // 자리는 한 번 정하면 기억한다 (예전에는 마을에 올 때마다 새로 찾아서 장식·길을 놓으면 집이 옮겨 갔다: 신고 2026-12-25)
  // 옮기기에서 옮긴 자리(lay.m['o:rudy'])가 먼저, 그다음 처음 정한 자리(P.ui.rudyAt), 둘 다 못 쓰면 광장 가까운 빈 풀밭
  function rudyBuild(lay) {
    RUDY = null; if (!(M.rudolphOpen && M.rudolphOpen())) return;
    lay = lay || curLay();
    var mine = (M.decoPlaced ? M.decoPlaced() : []).map(function (d) { return d.y * W + d.x; }), before = reachSet(), cntB = Object.keys(before).length;
    function tryAt(sx, sy) {
      var ok = true, i, dx, dy;
      if (sx < 1 || sy < 3 || sx + 3 > W - 1 || sy + 2 >= RIVER_Y - 1) return false;
      for (dy = 0; dy < 2 && ok; dy++) for (dx = 0; dx < 3; dx++) { i = (sy + dy) * W + sx + dx; if (G[i] !== 0 || occ(i) || DOORS[(sx + dx) + ',' + (sy + dy)] || mine.indexOf(i) >= 0) { ok = false; break; } }
      // 둘레 한 칸에도 다른 물건이 없어야 한다 (집이 다른 그림과 겹쳐 보이지 않게)
      for (dy = -1; dy <= 2 && ok; dy++) for (dx = -1; dx <= 3; dx++) { i = (sy + dy) * W + sx + dx; if (occ(i) || G[i] === 2) { ok = false; break; } }
      if (!ok) return false;
      var di = (sy + 2) * W + sx + 1; if (occ(di) || G[di] === 2 || G[di] === 4) return false;
      var lose = 0; for (dy = 0; dy < 2; dy++) for (dx = 0; dx < 3; dx++) { i = (sy + dy) * W + sx + dx; if (before[i]) lose++; SOLID[i] = 1; BLOCK[i] = 1; OWN[i] = 'o:rudy'; }
      if (Object.keys(reachSet()).length !== cntB - lose || !reachSet()[di]) { for (dy = 0; dy < 2; dy++) for (dx = 0; dx < 3; dx++) { i = (sy + dy) * W + sx + dx; SOLID[i] = 0; BLOCK[i] = 0; OWN[i] = ''; } return false; }
      RUDY = { x: sx, y: sy, door: { x: sx + 1, y: sy + 2 } };
      OBJ.push({ kind: 'rhouse', x: sx + 1.5, y: sy + 2, tx: sx, ty: sy });
      MOV.push({ key: 'o:rudy', x: sx, y: sy, cells: function (x2, y2) { return rectCells(x2, y2, 3, 2); }, door: [1, 2], up: 2, name: '루돌프의 집' });
      return true;
    }
    var moved = lay.m && lay.m['o:rudy'] ? layPos(lay.m, 'o:rudy', -1, -1) : null, ui = M.P.ui || {};
    if (moved && moved[0] >= 0 && tryAt(moved[0], moved[1])) return;
    if (!moved && !M.visiting && ui.rudyAt && tryAt(ui.rudyAt[0], ui.rudyAt[1])) return;
    var spots = [];
    for (var y = 4; y < RIVER_Y - 4; y++) for (var x = 3; x < W - 5; x++) spots.push([x, y, Math.abs(x + 1 - 22) + Math.abs(y - 18) * 1.3]);
    spots.sort(function (a, b) { return a[2] - b[2]; });
    for (var k = 0; k < spots.length; k++) {
      if (!tryAt(spots[k][0], spots[k][1])) continue;
      if (!moved && !rudyTest && !M.visiting && M.P.ui) { M.P.ui.rudyAt = [RUDY.x, RUDY.y]; M.save(); }
      return;
    }
  }

  // ---------- 마을 꾸미기: 내가 놓은 장식 (친구 마을에 놀러 가면 친구 장식) ----------
  var DSOL = [];
  function decoFree(x, y) {
    if (x < 2 || y < 3 || x > W - 3 || y >= RIVER_Y - 1) return false;
    var i = y * W + x, g = G[i];
    return (g === 0 || g === 5) && !occ(i) && !DOORS[x + ',' + y];
  }
  // 장식 크기: s배로 키우면 바닥도 가로·세로 s배 (1칸 → 2배면 4칸). 2칸짜리는 2배까지, 1칸짜리는 3배까지
  function sizeMax(it) { return (it && it.w || 1) > 1 ? 2 : 3; }
  function decoDim(d, it) { var s = Math.max(1, Math.min(sizeMax(it), Math.floor(d.s) || 1)); return { w: (it.w || 1) * s, h: s, s: s }; }
  // 꾸미기 미리보기 (반투명 그림 + 놓을 수 있으면 초록, 없으면 빨강 칸)
  // ghost: 장식이면 { id, x, y, w, h(바닥 줄 수), s, ih(그림 높이), deco(옮기는 장식) }, 건물·시설이면 { mv: 자리 이름, e, x, y }
  var ghost = null, sel = null, LIFT = null, putS = 1;
  function ghostSet(id, x, y, s) {
    var inf = M.decoInfo(id) || {}; s = Math.max(1, Math.min(sizeMax(inf), s || 1));
    var w = (inf.w || 1) * s, h = s;
    x = Math.max(0, Math.min(W - w, x)); y = Math.max(1, Math.min(H - h, y));
    ghost = { id: id, x: x, y: y, w: w, h: h, s: s, ih: (inf.h || 1) * s, deco: LIFT, why: decoCanPlace(x, y, w, h) };
    if (M.decoGhostChanged) M.decoGhostChanged();
  }
  function ghostMv(key, x, y) {
    var e = movOf(key); if (!e) { ghost = null; return; }
    var b = cellBox(e);
    x = Math.max(0, Math.min(W - b.w, x)); y = Math.max(1, Math.min(H - b.h, y));
    ghost = { mv: key, e: e, x: x, y: y, why: canMove(key, x, y) };
    if (M.decoGhostChanged) M.decoGhostChanged();
  }
  function ghostPlace() {
    if (!ghost) return false;
    if (ghost.why) { M.toast(ghost.why); return false; }
    var g = ghost; ghost = null; sel = null;
    if (g.mv) { if (g.x !== g.e.x || g.y !== g.e.y) M.layMove(g.mv, g.x, g.y); else if (M.decoGhostChanged) M.decoGhostChanged(); }
    else if (g.deco) { LIFT = null; M.decoMoveTo(g.deco, g.x, g.y, g.s); }
    else M.decoPut(g.id, g.x, g.y, g.s);
    tapMark = { x: g.x, y: g.y, t: performance.now() }; return true;
  }
  function ghostClear() { ghost = null; sel = null; if (LIFT) { LIFT = null; decoApply(); } }
  // 옮길 물건을 옮긴 모습 그대로 그린다 (반투명 미리보기)
  function shifted(e, dx, dy) {
    var k = e.key, o;
    if (k.indexOf('b:') === 0) { var b0 = BUILD.filter(function (b) { return 'b:' + b.id === k; })[0]; if (!b0) return null; var b = {}; for (var p in b0) b[p] = b0[p]; b.x += dx; b.y += dy; return [{ kind: 'build', b: b, y: b.y + b.h }]; }
    if (k.indexOf('l:') === 0) { var l0 = LOTOBJ[e.k]; if (!l0) return null; var l = { x: l0.x + dx, y: l0.y + dy, w: 3, h: 3, k: l0.k }; return [{ kind: 'lot', lot: l, y: l.y + 3 }, { kind: 'mail', k: l0.k, x: l.x + 3.5, y: l.y + 3, skin: 'rmail' + l0.k, stx: l.x + 3, sty: l.y + 2, sw: 1 }]; }
    if (k === 'o:board') return [{ kind: 'board', x: BOARD.x + dx, y: BOARD.y + 1 + dy }];
    if (k === 'o:market') return [{ kind: 'img', src: 'x-stand', x: MARKP.x + 0.5 + dx, y: MARKP.y + 1 + dy, h: 1.7 }];
    var src = OBJ.filter(function (q) { return q.mkey === k || (q.key === k && !q.deco); })[0]; if (!src) return null;
    o = {}; for (var p2 in src) o[p2] = src[p2];
    o.x += dx; o.y += dy; if (typeof o.tx === 'number') { o.tx += dx; o.ty += dy; } if (typeof o.stx === 'number') { o.stx += dx; o.sty += dy; } o.shake = 0;
    return [o];
  }
  function ghostDraw() {
    if (!ghost) return;
    var g = ghost, ok = !g.why, pulse = 0.5 + Math.sin(performance.now() / 260) * 0.12;
    ctx.fillStyle = ok ? 'rgba(80,200,120,.35)' : 'rgba(240,80,80,.38)'; ctx.lineWidth = 2; ctx.strokeStyle = ok ? 'rgba(40,160,90,.95)' : 'rgba(220,50,50,.95)';
    if (g.mv) {
      g.e.cells(g.x, g.y).forEach(function (c) { ctx.fillRect(c[0] * T + 1, c[1] * T + 1, T - 2, T - 2); ctx.strokeRect(c[0] * T + 1, c[1] * T + 1, T - 2, T - 2); });
      var sh = shifted(g.e, g.x - g.e.x, g.y - g.e.y);
      if (sh) { ctx.save(); ctx.globalAlpha = ok ? pulse + 0.15 : 0.4; sh.forEach(drawObj); ctx.restore(); }
      return;
    }
    ctx.fillRect(g.x * T + 1, g.y * T + 1, g.w * T - 2, g.h * T - 2); ctx.strokeRect(g.x * T + 1, g.y * T + 1, g.w * T - 2, g.h * T - 2);
    ctx.save(); ctx.globalAlpha = ok ? pulse + 0.1 : 0.4; sprite(g.id, g.x + g.w / 2, g.y + g.h, 0, false, g.ih); ctx.restore();
  }
  // 내가 놓은 장식이 늘 먼저다. 마을이 바뀌어(새 집터·길이 생기거나 나무 자리가 바뀌어) 장식 자리가 막히면
  //  1) 그 칸의 저절로 난 나무·덤불·바위·계절 장식을 치우고 그 자리에 그대로 보여 주고,
  //  2) 집터·길·건물처럼 치울 수 없는 것에 막히면 가장 가까운 빈칸에 옮겨 보여 준다 (저장된 자리는 건드리지 않는다)
  var YIELD = [];
  function sceneryAt(i) {
    for (var j = 0; j < OBJ.length; j++) { var o = OBJ[j]; if (o.deco || typeof o.tx !== 'number' || o.ty * W + o.tx !== i) continue; if (o.kind === 'tree' || o.kind === 'ftree' || o.kind === 'rock' || o.season || (o.kind === 'img' && o.key && o.key.charAt(0) === 'r')) return j; }
    return -1;
  }
  function decoCanTake(x, y) {
    if (decoFree(x, y)) return true;
    if (x < 2 || y < 3 || x > W - 3 || y >= RIVER_Y - 1) return false;
    var i = y * W + x, g = G[i];
    return (g === 0 || g === 5) && SOLID[i] === 1 && !BLOCK[i] && !DOORS[x + ',' + y] && sceneryAt(i) >= 0;
  }
  function decoClear(x, y) {
    var i = y * W + x, j = sceneryAt(i);
    while (j >= 0) { YIELD.push(OBJ[j]); OBJ.splice(j, 1); j = sceneryAt(i); }
    if (SOLID[i] === 1) SOLID[i] = 0;
    if (OWN[i] && OWN[i].charAt(0) === '~') OWN[i] = '';
  }
  function decoApply() {
    if (!built) return;
    DSOL.forEach(function (i) { if (SOLID[i] === 1) SOLID[i] = 0; }); DSOL = [];
    for (var i = OBJ.length - 1; i >= 0; i--) if (OBJ[i].deco) OBJ.splice(i, 1);
    YIELD.forEach(function (o) { OBJ.push(o); SOLID[o.ty * W + o.tx] = 1; OWN[o.ty * W + o.tx] = '~' + (o.key || ''); }); YIELD = [];
    var moved = [];
    function put(d, it, dm, x, y) {
      for (var dy = 0; dy < dm.h; dy++) for (var k = 0; k < dm.w; k++) { var j = (y + dy) * W + x + k; decoClear(x + k, y + dy); SOLID[j] = 1; DSOL.push(j); }
      OBJ.push({ kind: 'img', src: it.id, x: x + dm.w / 2, y: y + dm.h, h: it.h * dm.s, deco: d, tx: x, ty: y, dw: dm.w, dh: dm.h });
    }
    function fits(x, y, dm, soft) { for (var dy = 0; dy < dm.h; dy++) for (var k = 0; k < dm.w; k++) if (soft ? !decoCanTake(x + k, y + dy) : !decoFree(x + k, y + dy)) return false; return true; }
    (M.decoPlaced ? M.decoPlaced() : []).forEach(function (d) {
      var it = M.decoInfo && M.decoInfo(d.id);
      if (!it || d === LIFT || typeof d.x !== 'number' || typeof d.y !== 'number') return;
      var dm = decoDim(d, it);
      if (fits(d.x, d.y, dm, true)) put(d, it, dm, d.x, d.y); else moved.push([d, it, dm]);
    });
    // 치울 수 없는 것에 막힌 장식: 가까운 빈칸부터 찾는다 (먼저 빈 풀밭, 없으면 덤불 자리)
    moved.forEach(function (m) {
      var d = m[0], best = null;
      for (var r = 1; r <= 12 && !best; r++) {
        for (var soft = 0; soft < 2 && !best; soft++) for (var dy = -r; dy <= r && !best; dy++) for (var dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (fits(d.x + dx, d.y + dy, m[2], !!soft)) { best = [d.x + dx, d.y + dy]; break; }
        }
      }
      if (best) put(d, m[1], m[2], best[0], best[1]);
    });
    cands = null;
  }
  // 걸어갈 수 있는 칸 (선착장에서 시작한다. 장식·건물이 길을 막는지 볼 때 쓴다)
  function reachSet() {
    var seen = {}, q = [[PIER.x, PIER.y]], n = 0; seen[PIER.y * W + PIER.x] = 1;
    while (q.length && n < 4000) {
      var c = q.shift(); n++;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x = c[0] + d[0], y = c[1] + d[1], i = y * W + x; if (!seen[i] && walkable(x, y)) { seen[i] = 1; q.push([x, y]); } });
    }
    return seen;
  }
  function decoCanPlace(x, y, w, h) {
    var k, i, dy; h = h || 1;
    for (dy = 0; dy < h; dy++) for (k = 0; k < w; k++) {
      var cx = x + k, cy = y + dy;
      if (!decoFree(cx, cy)) return '여기에는 놓을 수 없어요 (풀밭이나 광장 빈칸에 놓아요)';
      if (me && ((me.x === cx && me.y === cy) || (me.tx === cx && me.ty === cy))) return '토끼가 서 있는 칸이에요';
      if (npcs.some(function (n) { return (n.x === cx && n.y === cy) || (n.tx === cx && n.ty === cy); })) return '주민이 서 있는 칸이에요';
      if (daily().some(function (d) { return d.x === cx && d.y === cy; })) return '주울 물건이 놓인 칸이에요';
    }
    var before = reachSet(), lose = 0, cntB = Object.keys(before).length;
    for (dy = 0; dy < h; dy++) for (k = 0; k < w; k++) { i = (y + dy) * W + x + k; if (before[i]) lose++; SOLID[i] = 1; }
    var cntA = Object.keys(reachSet()).length;
    for (dy = 0; dy < h; dy++) for (k = 0; k < w; k++) SOLID[(y + dy) * W + x + k] = 0;
    return cntA === cntB - lose ? '' : '여기에 놓으면 길이 막혀요';
  }
  // ---------- 건물·집·시설·나무 옮기기 ----------
  function movOf(key) { return MOV.filter(function (e) { return e.key === key; })[0] || null; }
  function cellBox(e) { var c = e.cells(0, 0), w = 0, h = 0; c.forEach(function (q) { w = Math.max(w, q[0] + 1); h = Math.max(h, q[1] + 1); }); return { w: w, h: h }; }
  function relay(lay) { built = false; builtSig = ''; layout(lay); addScatter(lay.m || {}); built = true; builtSig = laySig(lay); cands = null; dailyCache = null; rudyBuild(lay); decoApply(); }
  function mustReach() {
    var l = BUILD.map(function (b) { return b.door; }).concat([{ x: BOARD.x, y: BOARD.y + 1 }]), nr = M.V.residents().length;
    LOTOBJ.forEach(function (lot, k) { if (residentAt(k) || (k === nr && M.V.nextMover())) l.push(lot.door); });
    if (RUDY) l.push(RUDY.door);
    return l;
  }
  function unreach(rs) { var n = 0; for (var y = 3; y < RIVER_Y; y++) for (var x = 1; x < W - 1; x++) { var i = y * W + x; if (G[i] !== 2 && walkable(x, y) && !rs[i]) n++; } return n; }
  function canMove(key, nx, ny) {
    var e = movOf(key); if (!e) return '옮길 수 없어요';
    if (nx === e.x && ny === e.y) return '';
    var cells = e.cells(nx, ny), dxy = e.door ? [nx + e.door[0], ny + e.door[1]] : null, oldDoor = e.door ? (e.x + e.door[0]) + ',' + (e.y + e.door[1]) : '';
    for (var k = 0; k < cells.length; k++) {
      var x = cells[k][0], y = cells[k][1], i = y * W + x, g = G[i], ow = OWN[i];
      if (x < 1 || y < 3 || x > W - 2 || y >= RIVER_Y - 1) return '마을 밖이나 강가에는 옮길 수 없어요';
      if (e.sc ? g !== 0 : (g !== 0 && g !== 1 && g !== 5)) return e.sc ? '풀밭에만 옮겨 심을 수 있어요' : '물·모래·다리 위에는 옮길 수 없어요';
      if (ow && ow !== key && (e.sc || ow.charAt(0) !== '~')) return '다른 것과 겹쳐요';
      if (e.sc && SOLID[i] && ow !== key) return '다른 것과 겹쳐요';
      if (DSOL.indexOf(i) >= 0) return '내가 놓은 장식과 겹쳐요';
      if (DOORS[x + ',' + y] && x + ',' + y !== oldDoor) return '문 앞 칸이에요';
    }
    if (dxy) {
      var di = dxy[1] * W + dxy[0], dow = OWN[di];
      if (dxy[1] >= RIVER_Y - 1 || G[di] === 2 || G[di] === 4) return '문 앞이 물가예요';
      if ((dow && dow !== key && dow.charAt(0) !== '~') || DSOL.indexOf(di) >= 0) return '문 앞이 막혀요';
    }
    // 실제로 옮겨 본 뒤 문까지 걸어갈 수 있는지, 새로 갇히는 풀밭이 없는지 본다
    // 넓힌 마을이면 넓힌 크기(ex) 그대로 따진다. 예전에는 빠져서 넓히기 전 크기로 계산하다 바닥 그림이 지워졌다 (2026-12-25)
    var real = curLay(), cand = { m: {}, pa: real.pa || {}, na: real.na ? 1 : 0, ex: real.ex };
    Object.keys(real.m || {}).forEach(function (q) { cand.m[q] = real.m[q]; }); cand.m[key] = [nx, ny];
    var before = unreach(reachSet()), why = '';
    rudyTest = true; relay(cand);
    var e2 = movOf(key);
    if (!e2 || e2.x !== nx || e2.y !== ny) why = '여기에는 옮길 수 없어요';
    else { var rs = reachSet(); if (mustReach().some(function (d) { return !rs[d.y * W + d.x]; })) why = '여기에 두면 집이나 가게 문까지 가는 길이 막혀요'; else if (unreach(rs) > before) why = '여기에 두면 길이 막혀요'; }
    relay(real); rudyTest = false;
    return why;
  }
  // 누른 칸에 있는 것: 내가 놓은 장식이 먼저, 그다음 앞쪽(아래쪽)에 있는 것
  function pickAt(tx, ty) {
    var dob = OBJ.filter(function (o) { return o.deco && ty >= o.ty - 1 && ty <= o.ty + (o.dh || 1) - 1 && tx >= o.tx && tx < o.tx + o.dw; }).sort(function (a, b) { return b.y - a.y; })[0];
    if (dob) return { d: dob.deco };
    var best = null;
    MOV.forEach(function (e) {
      if (e.key === 'o:market' && !(M.marketToday && M.marketToday())) return;
      if (e.k !== undefined && !residentAt(e.k) && !(e.k === M.V.residents().length && M.V.nextMover())) return;
      var c = e.cells(e.x, e.y), x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      c.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      if (tx < x0 || tx > x1 || ty < y0 - (e.up || 0) || ty > y1) return;
      var exact = c.some(function (q) { return q[0] === tx && q[1] === ty; }) ? 1 : 0;
      if (!best || exact > best.ex || (exact === best.ex && y1 > best.y1)) best = { e: e, ex: exact, y1: y1 };
    });
    return best ? { key: best.e.key } : null;
  }
  // 꾸미는 중 고른 물건이 화면 가운데에 오게 시야를 옮긴다
  function lookAt(x, y) {
    if (!cv) return; var vw = cv.clientWidth || 360, vh = cv.clientHeight || 600;
    freeCam = { x: Math.max(0, Math.min(W * T - vw, x * T - vw / 2)), y: Math.max(0, Math.min(H * T - vh, y * T - vh / 2)) };
  }
  function moveSelect(p) {
    sel = p;
    if (p.d) { LIFT = p.d; decoApply(); ghostSet(p.d.id, p.d.x, p.d.y, p.d.s); }
    else { var e = movOf(p.key); ghost = { mv: p.key, e: e, x: e.x, y: e.y, why: '' }; if (M.decoGhostChanged) M.decoGhostChanged(); }
    if (ghost && !mvDrag) { var gb = ghost.id ? { w: ghost.w, h: ghost.h } : cellBox(ghost.e); lookAt(ghost.x + gb.w / 2, ghost.y + gb.h / 2); }
    M.sfx && M.sfx('tap');
  }
  // 반투명 미리보기가 그 칸을 덮고 있나
  function onGhost(tx, ty) {
    if (!ghost) return false;
    if (ghost.id) return tx >= ghost.x && tx < ghost.x + ghost.w && ty >= ghost.y - 1 && ty <= ghost.y + ghost.h - 1;
    if (ghost.mv) { var b = cellBox(ghost.e); return tx >= ghost.x && tx < ghost.x + b.w && ty >= ghost.y - (ghost.e.up || 0) && ty <= ghost.y + b.h - 1; }
    return false;
  }
  function moveTap(tx, ty) {
    if (!sel) {
      var p = pickAt(tx, ty); if (!p) { M.toast('옮길 것을 눌러 주세요'); return; }
      moveSelect(p); return;
    }
    if (ghost && ghost.id) {
      var nx = tx - Math.floor((ghost.w - 1) / 2), ny = ty - (ghost.h - 1);
      if (ghost.x === nx && ghost.y === ny && !ghost.why) { ghostPlace(); return; }
      ghostSet(ghost.id, nx, ny, ghost.s); return;
    }
    if (ghost && ghost.mv) {
      var b = cellBox(ghost.e), mx = tx - (ghost.e.door ? ghost.e.door[0] : Math.floor((b.w - 1) / 2)), my = ty - (b.h - 1);
      if (ghost.x === mx && ghost.y === my && !ghost.why) { ghostPlace(); return; }
      ghostMv(ghost.mv, mx, my);
    }
  }
  function pathTap(tx, ty) {
    if (tx < 1 || ty < 3 || tx > W - 2 || ty >= RIVER_Y - 1) { M.toast('마을 안 풀밭이나 길을 눌러 주세요'); return; }
    var i = ty * W + tx, g = G[i];
    if (g === 1) { M.layPath(tx, ty, false); }
    else if (g === 0 && !occ(i)) { M.layPath(tx, ty, true); }
    else { M.toast(g === 0 ? '물건이 있는 칸에는 길을 깔 수 없어요' : '풀밭이나 길을 눌러 주세요'); return; }
    tapMark = { x: tx, y: ty, t: performance.now() };
  }
  // 배치가 바뀐 뒤: 새로 짓고, 바닥을 다시 그리고, 막힌 칸에 선 캐릭터는 가까운 빈칸으로 옮긴다
  function relayout() {
    built = false; build(); decoApply();
    if (cv) { ground = null; drawGround(); }
    npcs = []; if (mounted) syncNpcs();
    fixActors();
  }
  function fixActors() {
    [me, mate].concat(Object.keys(others).map(function (k) { return others[k]; })).forEach(function (a) {
      if (!a) return;
      if (a.x > W - 3) { a.x = a.px = a.tx = W - 3; a.path = []; }   // 더 좁은 마을(친구 마을)에 오면 안쪽으로
      if (walkable(a.x, a.y)) return;
      var n = null; for (var r = 1; r < 8 && !n; r++) for (var dy = -r; dy <= r && !n; dy++) for (var dx = -r; dx <= r; dx++) if (walkable(a.x + dx, a.y + dy) && G[(a.y + dy) * W + a.x + dx] !== 2) { n = [a.x + dx, a.y + dy]; break; }
      if (n) { a.x = a.px = a.tx = n[0]; a.y = a.py = a.ty = n[1]; a.path = []; a.t = 1; }
    });
  }
  function walkable(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    var g = G[y * W + x]; if (g === 2) return false;
    var s = SOLID[y * W + x]; if (!s) return true;
    if (s >= 2) { return !lotHasHouse(s - 2); }
    return false;
  }
  function lotHasHouse(k) { return !!residentAt(k); }
  // 주민 목록은 길 찾기에서 아주 자주 묻는다. 0.5초마다 한 번만 새로 읽는다 (버벅임 줄이기)
  var rsCache = null, rsAt = 0;
  function RES() { var t = Date.now(); if (!rsCache || t - rsAt > 500) { rsCache = M.V.residents(); rsAt = t; } return rsCache; }
  function residentAt(k) { return RES()[k] || null; }

  // ---------- 바닥 그리기 (한 번만 그려 둔다) ----------
  var ground = null, groundScale = 1;
  // 바닥 그림(이음매 없이 이어지게 만든 64px 타일)을 먼저 불러온다
  var tileImg = {}, tilesReady = false;
  function loadTiles(done) {
    var left = TILES.length;
    TILES.forEach(function (n) { var im = new Image(); im.onload = im.onerror = function () { if (--left === 0) done(); }; im.src = WI + 'tile-' + n + '.png'; tileImg[n] = im; });
  }
  function drawGround() {
    var sc = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(16e6 / (W * T * H * T))); groundScale = sc;   // 휴대폰 그림판 크기 한도를 넘지 않게
    var c = document.createElement('canvas'); c.width = W * T * sc; c.height = H * T * sc;
    var g = c.getContext('2d'); g.scale(sc, sc);
    var pat = {};
    TILES.forEach(function (n) {
      var im = tileImg[n]; if (!im || !im.naturalWidth) return;
      var p = g.createPattern(im, 'repeat'); if (p.setTransform && window.DOMMatrix) p.setTransform(new DOMMatrix().scale(T / im.naturalWidth));
      pat[n] = p;
    });
    var P = function (n, fb) { return pat[n] || fb; };
    var r = rnd(11), x, y;
    // 풀밭 전체
    g.fillStyle = P('lawn', '#96d06e'); g.fillRect(0, 0, W * T, H * T);
    // 물·모래: 이웃이 같으면 이어서, 가장자리는 둥글게
    function rect(x0, y0, w, h, l, rr, u, d) {
      var rad = 9; g.beginPath();
      g.moveTo(x0 + (u || l ? 0 : rad), y0); g.lineTo(x0 + w - (u || rr ? 0 : rad), y0);
      g.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + (u || rr ? 0 : rad)); g.lineTo(x0 + w, y0 + h - (d || rr ? 0 : rad));
      g.quadraticCurveTo(x0 + w, y0 + h, x0 + w - (d || rr ? 0 : rad), y0 + h); g.lineTo(x0 + (d || l ? 0 : rad), y0 + h);
      g.quadraticCurveTo(x0, y0 + h, x0, y0 + h - (d || l ? 0 : rad)); g.lineTo(x0, y0 + (u || l ? 0 : rad));
      g.quadraticCurveTo(x0, y0, x0 + (u || l ? 0 : rad), y0); g.fill();
    }
    function blob(type, fill, edge, inset, pred) {
      function same(a, b) { if (pred) return a >= 0 && b >= 0 && a < W && b < H && pred(b * W + a); if (a < 0 || b < 0 || a >= W || b >= H) return type.indexOf(G[Math.max(0, Math.min(H - 1, b)) * W + Math.max(0, Math.min(W - 1, a))]) >= 0; return type.indexOf(G[b * W + a]) >= 0; }
      [0, 1].forEach(function (pass) {   // 테두리를 먼저 다 그리고, 안쪽을 나중에 칠해서 칸 사이 줄이 안 보이게
        for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
          if (!same(x, y)) continue;
          var l = same(x - 1, y), rr = same(x + 1, y), u = same(x, y - 1), d = same(x, y + 1);
          var x0 = x * T + (l ? 0 : inset), x1 = x * T + T - (rr ? 0 : inset), y0 = y * T + (u ? 0 : inset), y1 = y * T + T - (d ? 0 : inset);
          if (!pass) { g.fillStyle = edge; rect(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6, l, rr, u, d); }
          else { g.fillStyle = fill; rect(x0 - (l ? 1 : 0), y0 - (u ? 1 : 0), x1 - x0 + (l ? 1 : 0) + (rr ? 1 : 0), y1 - y0 + (u ? 1 : 0) + (d ? 1 : 0), l, rr, u, d); }
        }
      });
    }
    // 무늬 얼룩: 따로 그린 뒤 가장자리를 투명하게 녹여서(알파 마스크) 잔디와 이음매 없이 섞는다
    function soft(name, cx, cy, rx, ry, rot, alpha) {
      var im = tileImg[name]; if (!im || !im.naturalWidth) return;
      var R = Math.ceil(Math.max(rx, ry)) + 2, c2 = document.createElement('canvas'); c2.width = c2.height = R * 2;
      var q = c2.getContext('2d'), pt = q.createPattern(im, 'repeat');
      if (pt.setTransform && window.DOMMatrix) pt.setTransform(new DOMMatrix().translate(-(cx - R), -(cy - R)).scale(T / im.naturalWidth));
      q.fillStyle = pt; q.fillRect(0, 0, R * 2, R * 2);
      q.globalCompositeOperation = 'destination-in';
      q.translate(R, R); q.rotate(rot); q.scale(rx / R, ry / R);
      var mg = q.createRadialGradient(0, 0, 0, 0, 0, R); mg.addColorStop(0, 'rgba(0,0,0,1)'); mg.addColorStop(0.55, 'rgba(0,0,0,.95)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
      q.fillStyle = mg; q.fillRect(-R * 2, -R * 2, R * 4, R * 4);
      g.save(); g.globalAlpha = alpha; g.drawImage(c2, cx - R, cy - R); g.restore();
    }
    PATCH.filter(function (pc) { return !pc[2] || (pc[0] < W && extList().length); }).forEach(function (pc) { soft(['fl-daisy', 'fl-dandelion', 'fl-lavender', 'fl-tulip'][(pc[0] + pc[1]) % 4], (pc[0] + 0.5) * T, (pc[1] + 0.6) * T, T * 2.3, T * 1.6, 0, 1); });
    // 풀밭 얼룩 (클로버·이끼) + 계절 얼룩 (봄 꽃잎·가을 낙엽·겨울 눈)
    var se = season(), rp = rnd(41), spots = { sp: 'se-petal', au: 'gr-leaves', wi: 'se-snow' }[se];
    for (var sp = 0; sp < 50; sp++) {
      var sx = 2 + Math.floor(rp() * (W - 4)), sy = 3 + Math.floor(rp() * (RIVER_Y - 5)), r1 = rp(), r2 = rp(), r3 = rp(); if (G[sy * W + sx] !== 0) continue;
      soft(sp % 3 === 0 && spots ? spots : sp % 2 ? 'gr-clover' : 'gr-moss', (sx + 0.5) * T, (sy + 0.5) * T, T * (1.3 + r1 * 1.3), T * (0.9 + r2 * 0.8), r3 * 3, 0.75);
    }
    if (se === 'wi' && pat['se-snow']) { g.save(); g.globalAlpha = 0.35; g.fillStyle = pat['se-snow']; g.fillRect(0, 0, W * T, RIVER_Y * T); g.restore(); }
    blob([3], P('se-sand', P('sand', '#f4e3b5')), '#e6cf95', 0);
    blob([2, 4], P('water', '#79c4ea'), '#eaf7ff', 2);
    // 다리와 선착장: 가로 판자, 양옆 난간
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (G[y * W + x] === 4) {
      g.fillStyle = P('plankh', '#c99a5b'); g.fillRect(x * T, y * T - 2, T, T + 4);
      var lw = G[y * W + x - 1] === 4, rw = G[y * W + x + 1] === 4;
      g.fillStyle = '#8a5a2b';
      if (!lw) { g.fillRect(x * T - 3, y * T - 4, 6, T + 8); g.beginPath(); g.arc(x * T, y * T + 2, 5, 0, 7); g.fill(); }
      if (!rw) { g.fillRect(x * T + T - 3, y * T - 4, 6, T + 8); g.beginPath(); g.arc(x * T + T, y * T + 2, 5, 0, 7); g.fill(); }
    }
    // 아직 집이 없는 집터로 가는 짧은 길은 그리지 않는다 (막다른 길 정리)
    var nres = M.V ? M.V.residents().length : 0, hidden = []; groundRes = nres;
    LOTOBJ.forEach(function (lot, k) { if (k > nres && lot.stub) lot.stub.forEach(function (i) { if (G[i] === 1) { hidden.push(i); G[i] = 0; } }); });
    blob([1], P('pa-gravel', P('path', '#ead1a0')), '#d2b07a', 3);
    hidden.forEach(function (i) { G[i] = 1; });
    blob([5], P('plaza', '#e4dccd'), '#c9b99c', 2);
    blob(null, P('pa-brick', '#d9774f'), '#a9573a', 3, function (i) { return PAVE[i] === 'brick'; });
    blob(null, P('pa-wood', '#c99a5b'), '#8a5a2b', 3, function (i) { return PAVE[i] === 'wood'; });
    // 디딤돌: 길 대신 돌 무늬를 가장자리만 녹여서 풀밭 위에 얹는다
    PAVE.forEach(function (k, i) { if (k === 'stone') { var px = i % W, py = (i - px) / W; g.save(); g.fillStyle = P('lawn', '#96d06e'); g.fillRect(px * T - 4, py * T - 1, T + 8, T + 2); g.restore(); soft('pa-stone', (px + 0.5) * T, (py + 0.5) * T, T * 0.95, T * 0.8, 0, 1); } });
    // 비 오는 동안에는 풀밭 곳곳에 물웅덩이가 생긴다
    groundWx = M.weather ? M.weather() : 'clear';
    if (groundWx === 'rain') { var rw = rnd(57); for (var pd = 0; pd < 40; pd++) { var wx = 2 + Math.floor(rw() * (W - 4)), wy = 3 + Math.floor(rw() * (RIVER_Y - 5)); if (G[wy * W + wx] !== 0 || SOLID[wy * W + wx]) continue; soft('se-puddle', (wx + 0.5) * T, (wy + 0.5) * T, T * 0.62, T * 0.55, 0, 1); } }
    ground = c;
  }

  // ---------- 캐릭터 ----------
  var mate = null;   // 가족 연결: 상대 토끼
  var others = {};   // 친구 마을 방문: 같은 마을에 있는 다른 사람들 (uid → 캐릭터)
  function mates() { var l = mate ? [mate] : []; Object.keys(others).forEach(function (k) { l.push(others[k]); }); return l; }
  var me = null, npcs = [], cam = { x: 0, y: 0 }, cv = null, ctx = null, raf = 0, imgs = {}, lastT = 0, mounted = null;
  function img(src) {
    if (!src) return null;
    var at = src.indexOf('@'); if (at > 0) return tinted(src.slice(0, at) + '.png', src.slice(at + 1, -4));
    if (!imgs[src]) { var i = new Image(); i.src = src; imgs[src] = i; } return imgs[src].complete && imgs[src].naturalWidth ? imgs[src] : null;
  }
  // 계절 색: 잎(초록·분홍)만 골라 색을 바꾼다. 줄기(갈색)와 외곽선은 그대로 둔다
  var tints = {};
  function tinted(base, mode) {
    var key = base + '@' + mode; if (tints[key]) return tints[key];
    var im = img(base); if (!im) return null;
    var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    var g = c.getContext('2d'); g.drawImage(im, 0, 0);
    try {
      var d = g.getImageData(0, 0, c.width, c.height), a = d.data, target = { or: 30, yl: 44, rd: 14, gr: 105 }[mode];
      for (var i = 0; i < a.length; i += 4) {
        if (a[i + 3] < 10) continue;
        var r = a[i] / 255, gg = a[i + 1] / 255, b = a[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, s = mx === mn ? 0 : (l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn)), h = 0;
        if (mx !== mn) { h = mx === r ? (gg - b) / (mx - mn) + (gg < b ? 6 : 0) : mx === gg ? (b - r) / (mx - mn) + 2 : (r - gg) / (mx - mn) + 4; h *= 60; }
        var leaf = s > 0.18 && l > 0.18 && ((h > 65 && h < 175) || h > 290 || (h < 12 && l > 0.6));   // 초록 잎 또는 분홍 꽃잎
        if (!leaf) continue;
        var nh, ns = s, nl = l;
        if (mode === 'wn') { nh = 30; ns = s * 0.25; nl = Math.min(0.92, l * 1.05 + 0.08); }   // 겨울: 빛바랜 가지 색
        else { nh = target + (h > 290 || h < 12 ? 0 : (h - 110) * 0.15); if (mode !== 'gr') { ns = Math.min(1, s * 1.05); nl = l * (mode === 'rd' ? 0.9 : 1); } }
        var q = nl < 0.5 ? nl * (1 + ns) : nl + ns - nl * ns, p = 2 * nl - q, hk = ((nh % 360) + 360) % 360 / 360;
        var f = function (t) { t = t < 0 ? t + 1 : t > 1 ? t - 1 : t; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
        a[i] = f(hk + 1 / 3) * 255; a[i + 1] = f(hk) * 255; a[i + 2] = f(hk - 1 / 3) * 255;
      }
      g.putImageData(d, 0, 0);
    } catch (e) {}
    c.naturalWidth = c.width; c.naturalHeight = c.height; tints[key] = c; return c;
  }
  function season() { return M.calOn('spring') ? 'sp' : M.calOn('summer') ? 'su' : M.calOn('autumn') ? 'au' : 'wi'; }   // 기간은 calendar.js 에서 정한다
  M.seasonNow = season;
  // 계절에 맞는 나무 그림 이름 (분홍 벚꽃은 봄에만)
  function treeSrc(src, key) {
    var se = season(); if (src.indexOf('pine') >= 0) return src;
    var hs = 0; for (var i = 0; i < key.length; i++) hs = (hs * 31 + key.charCodeAt(i)) % 997;
    var cherry = src.indexOf('cherry') >= 0;
    if (cherry && se !== 'sp') src = src.replace('cherry', 'green');   // 벚꽃은 봄에만. 다른 철에는 같은 모양의 초록 나무로
    if (se === 'sp') return src.indexOf('autumn') >= 0 ? 't-green' : src;
    if (se === 'su') return src.indexOf('autumn') >= 0 ? 't-green' : src;
    if (se === 'au') { if (src.indexOf('autumn') >= 0) return src; return src + '@' + ['or', 'yl', 'rd', 'or', 'yl'][hs % 5]; }
    return src.indexOf('autumn') >= 0 ? 't-green@wn' : src + '@wn';
  }
  function Wst() { var P = M.P; P.world = P.world || { x: 22, y: 24, d: 'down' }; return P.world; }
  function mkActor(x, y, kind, id) { return { x: x, y: y, px: x, py: y, tx: x, ty: y, t: 1, d: 'down', path: [], kind: kind, id: id, wait: 0 }; }
  // 밖에 나와 다니는 주민은 루돌프까지 합쳐 8명까지. 나머지는 집 안에 있고, 1시간 반마다 돌아가며 바뀐다
  var OUT_MAX = 8, outKey = '', outIds = [];
  function hsh(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function outNow() {
    var d = new Date(), slot = M.today() + ':' + Math.floor((d.getHours() * 60 + d.getMinutes()) / 90), rs = RES(), key = slot + ':' + rs.length + ':' + (RUDY ? 1 : 0);
    if (key !== outKey) {
      outKey = key;
      outIds = rs.map(function (c) { return c.id; }).sort(function (a, b) { return hsh(a + slot) - hsh(b + slot); }).slice(0, OUT_MAX - (RUDY ? 1 : 0));
    }
    return outIds;
  }
  function homeBound(n) { return !n.ev && outNow().indexOf(n.id) < 0; }
  function syncNpcs() {
    var rs = M.V.residents();
    npcs = npcs.filter(function (n) { return n.ev ? !!RUDY : rs.some(function (c) { return c.id === n.id; }); });
    if (RUDY && !npcs.some(function (n) { return n.ev; })) { var rn = mkActor(RUDY.door.x, RUDY.door.y, 'npc', 'rudolph'); rn.ev = true; rn.k = 5; rn.home = { x: rn.x, y: rn.y }; rn.door = { x: RUDY.door.x, y: RUDY.door.y - 1 }; rn.asleep = sleepy(rn); rn.wait = 800; npcs.push(rn); }
    rs.forEach(function (c, k) {
      if (npcs.some(function (n) { return n.id === c.id; }) || !LOTS[k]) return;
      var l = LOTS[k], n = mkActor(l[0] + 1, l[1] + 4, 'npc', c.id); n.home = { x: n.x, y: n.y }; n.k = k; n.door = { x: l[0] + 1, y: l[1] + 3 }; n.asleep = sleepy(n) || homeBound(n); n.inHome = n.asleep && !sleepy(n); n.wait = 500 + Math.random() * 2000; npcs.push(n);
    });
  }
  // 잠: 밤 9시부터 한 명씩 집에 들어가 자고, 자정에는 모두 잔다. 아침 6시부터 차례로 나온다
  function hourNow() { var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
  function sleepy(n) { var h = hourNow(), at = 21 + ((n.k * 7) % 12) * 0.25, wake = 6 + ((n.k * 5) % 4) * 0.25; return h >= at || h < wake; }
  M.residentAsleep = function (id) { var n = npcs.filter(function (x) { return x.id === id; })[0]; return n ? !!n.asleep && !n.inHome : (function () { var h = hourNow(); return h < 6 || h >= 23.9; })(); };
  function occupied(x, y, self) {
    if (self && self.kind === 'mate') return false;   // 상대 토끼는 겹쳐도 지나간다
    if (me && me !== self && ((me.x === x && me.y === y) || (me.tx === x && me.ty === y))) return true;
    return npcs.some(function (n) { return n !== self && !n.asleep && ((n.x === x && n.y === y) || (n.tx === x && n.ty === y)); });
  }
  // 길 찾기 (네 방향 BFS)
  var fpSeen = null, fpPrev = null, fpQ = null, fpStamp = 0;
  function findPath(sx, sy, gx, gy, self) {
    if (sx === gx && sy === gy) return [];
    if (!fpSeen) { fpSeen = new Int32Array(W * H); fpPrev = new Int32Array(W * H); fpQ = new Int32Array(W * H); }
    fpStamp++;
    var s0 = sy * W + sx, goal = gy * W + gx, head = 0, tail = 0, found = false, DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
    fpSeen[s0] = fpStamp; fpPrev[s0] = -1; fpQ[tail++] = s0;
    while (head < tail) {
      var c = fpQ[head++];
      if (c === goal) { found = true; break; }
      var cx = c % W, cy = (c - cx) / W;
      for (var k = 0; k < 4; k++) {
        var nx = cx + DX[k], ny = cy + DY[k];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        var ni = ny * W + nx;
        if (fpSeen[ni] === fpStamp || !walkable(nx, ny)) continue;
        if (ni !== goal && occupied(nx, ny, self)) continue;
        fpSeen[ni] = fpStamp; fpPrev[ni] = c; fpQ[tail++] = ni;
      }
      if (tail > 3000) break;
    }
    if (!found && fpSeen[goal] !== fpStamp) return null;
    var path = [], p = goal;
    while (p !== s0 && p >= 0) { path.unshift([p % W, Math.floor(p / W)]); p = fpPrev[p]; }
    return path;
  }
  function stepActor(a, dt) {
    if (a.t < 1) {
      a.t = Math.min(1, a.t + dt / (a.kind === 'npc' ? STEP * 1.8 : a.riding ? STEP / 2.6 : STEP));
      if (a.t >= 1) { a.x = a.tx; a.y = a.ty; if (a === me) { var w = Wst(); w.x = a.x; w.y = a.y; w.d = a.d; if (M.Family && M.Family.myPos) M.Family.myPos(a.x, a.y, a.d, a.riding && a.path.length > 0); } }
      return;
    }
    if (a.path.length) {
      var n = a.path[0];
      if (!walkable(n[0], n[1]) || occupied(n[0], n[1], a)) { a.path = a.kind === 'me' && a.goal ? (findPath(a.x, a.y, a.goal[0], a.goal[1], a) || []) : []; return; }
      a.path.shift();
      a.d = n[0] > a.x ? 'right' : n[0] < a.x ? 'left' : n[1] > a.y ? 'down' : 'up';
      a.px = a.x; a.py = a.y; a.tx = n[0]; a.ty = n[1]; a.t = 0;
      return;
    }
    if (a === me) a.riding = false;
    if (a === me && a.onArrive) { var f = a.onArrive; a.onArrive = null; f(); }
  }
  // 주민이 혼잣말을 한다 (배우는 말 + 뜻). 누르면 다가가서 이야기한다
  var CHAT = {
    ja: [['いい天気！', '날씨 좋다!'], ['おなかすいた…', '배고파…'], ['こんにちは！', '안녕!'], ['♪ ラララ', '♪ 랄랄라'], ['ねむい…', '졸려…'], ['あそぼう！', '놀자!'], ['おはよう！', '좋은 아침!'], ['きれいな花！', '예쁜 꽃!']],
    zh: [['天气真好！', '날씨 좋다!'], ['我饿了…', '배고파…'], ['你好！', '안녕!'], ['♪ 啦啦啦', '♪ 랄랄라'], ['好困…', '졸려…'], ['一起玩吧！', '같이 놀자!'], ['早上好！', '좋은 아침!'], ['花真漂亮！', '꽃이 예뻐!']],
    en: [['Nice weather!', '날씨 좋다!'], ["I'm hungry…", '배고파…'], ['Hello!', '안녕!'], ['♪ La la la', '♪ 랄랄라'], ['So sleepy…', '졸려…'], ["Let's play!", '놀자!'], ['Good morning!', '좋은 아침!'], ['Pretty flowers!', '예쁜 꽃!']],
    ne: window.NE.chat.map(function (x, i) { return window.NE2('chat', i); })
  };
  // 루돌프 혼잣말
  var RCHAT = {
    ja: [['メリークリスマス！', '메리 크리스마스!'], ['プレゼントだよ！', '선물이야!'], ['ゆきだ！', '눈이다!'], ['さむいね！', '춥다!']],
    zh: [['圣诞快乐！', '메리 크리스마스!'], ['礼物来了！', '선물 왔어요!'], ['下雪了！', '눈이 와요!'], ['好冷啊！', '춥다!']],
    en: [['Merry Christmas!', '메리 크리스마스!'], ['Presents!', '선물이에요!'], ["It's snowing!", '눈이 와요!'], ["It's cold!", '춥다!']],
    ne: window.NE.rchat.map(function (x, i) { return window.NE2('rchat', i); })
  };
  var SLEEPY = { ja: ['ねむい…', '졸려…'], zh: ['好困…', '졸려…'], en: ['So sleepy…', '졸려…'], ne: window.NE2('sleepy') };
  function npcThink(n, dt) {
    if (n.asleep) {
      var zz = sleepy(n);
      if (!zz && !homeBound(n)) { n.asleep = false; n.inHome = false; n.x = n.px = n.tx = n.door.x; n.y = n.py = n.ty = n.door.y + 1; n.path = []; }
      else n.inHome = !zz;
      return;
    }
    var late = new Date().getHours() >= 20;
    var zzz = sleepy(n);
    if ((zzz || homeBound(n)) && !n.talking) {   // 집으로 가서 잔다 (낮에는 집에서 쉰다)
      if (n.t < 1) return;
      if (n.x === n.door.x && n.y === n.door.y + 1) { n.asleep = true; n.inHome = !zzz; n.say = null; n.path = []; return; }
      if (!n.path.length) { var hp = findPath(n.x, n.y, n.door.x, n.door.y + 1, n); if (hp && hp.length) n.path = hp; else { n.asleep = true; n.inHome = !zzz; return; } }
      if (zzz && !n.say) n.say = { t: (SLEEPY[M.P.lang] || SLEEPY.en)[0], k: '졸려… 집에 가서 잘래요', until: performance.now() + 2500 };
      return;
    }
    if (n.say && performance.now() > n.say.until) n.say = null;
    if (!n.say && !n.talking && Math.random() < dt / 9000) { var L = late ? [SLEEPY[M.P.lang] || SLEEPY.en] : n.ev ? (RCHAT[M.P.lang] || RCHAT.en) : (CHAT[M.P.lang] || CHAT.en), c = L[Math.floor(Math.random() * L.length)]; n.say = { t: c[0], k: c[1], until: performance.now() + 3200 }; }
    if (n.t < 1 || n.path.length || n.talking) return;
    n.wait -= dt; if (n.wait > 0) return;
    n.wait = 1500 + Math.random() * 3500;
    // 가끔은 먼 곳(광장·다른 집·바닷가)까지 산책하고, 집에서 너무 멀면 돌아온다
    var far = Math.abs(n.x - n.home.x) + Math.abs(n.y - n.home.y);
    if (Math.random() < 0.45 || far > 18) {
      var tx, ty, k;
      for (k = 0; k < 12; k++) {
        if (far > 18) { tx = n.home.x + Math.round((Math.random() - 0.5) * 4); ty = n.home.y + Math.round((Math.random() - 0.5) * 2); }
        else if (Math.random() < 0.3) { tx = 14 + Math.floor(Math.random() * 8); ty = 14 + Math.floor(Math.random() * 6); }   // 광장
        else { tx = n.x + Math.round((Math.random() - 0.5) * 16); ty = n.y + Math.round((Math.random() - 0.5) * 12); }
        if (walkable(tx, ty) && !DOORS[tx + ',' + ty] && !occupied(tx, ty, n)) break;
      }
      if (k < 12) { var pth = findPath(n.x, n.y, tx, ty, n); if (pth && pth.length && pth.length <= 30) { n.path = pth; return; } }
    }
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], d = dirs[Math.floor(Math.random() * 4)], nx = n.x + d[0], ny = n.y + d[1];
    if (Math.abs(nx - n.home.x) > 4 || Math.abs(ny - n.home.y) > 3) { nx = n.x + Math.sign(n.home.x - n.x); ny = n.y + (nx === n.x ? Math.sign(n.home.y - n.y) : 0); }
    if (walkable(nx, ny) && !occupied(nx, ny, n) && !DOORS[nx + ',' + ny]) n.path = [[nx, ny]];
    else n.d = ['down', 'left', 'right', 'up'][Math.floor(Math.random() * 4)];
  }
  function pos(a) { var e = a.t < 1 ? a.t : 1; return { x: a.px + (a.tx - a.px) * e, y: a.py + (a.ty - a.py) * e }; }

  // ---------- 그리기 ----------
  function draw(now) {
    var go = true;
    try { go = drawFrame(now) !== false; }
    catch (e) { if (!draw.bad) { draw.bad = 1; if (M.logErr) M.logErr(e, '마을 화면'); } try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; } catch (x) {} }
    if (go) raf = requestAnimationFrame(draw);   // 한 장면에서 오류가 나도 다음 장면은 계속 그린다
  }
  function drawFrame(now) {
    if (!mounted || !cv.isConnected || (mounted.classList && mounted.classList.contains('hidden'))) { raf = 0; if (M.Family && M.Family.leaveVillage) M.Family.leaveVillage(); return false; }
    var dt = Math.min(60, now - (lastT || now)); lastT = now;
    stepActor(me, dt); npcs.forEach(function (n) { npcThink(n, dt); stepActor(n, dt); }); mates().forEach(function (a) { stepActor(a, dt); });
    palStep(dt);
    [me].concat(mates()).forEach(function (a) { if (a && a.say && a.sayUntil && now > a.sayUntil) a.say = null; });
    var vw = cv.clientWidth, vh = cv.clientHeight, mp = pos(me);
    // 시야: 손가락으로 끌어 옮긴 동안은 그 자리, 아니면 토끼를 부드럽게 따라간다
    var fx = (mp.x + 0.5) * T - vw / 2, fy = (mp.y + 0.5) * T - vh / 2;
    if (freeCam) { fx = freeCam.x; fy = freeCam.y; }
    fx = Math.max(0, Math.min(W * T - vw, fx)); fy = Math.max(0, Math.min(H * T - vh, fy));
    if (freeCam) { freeCam.x = fx; freeCam.y = fy; cam.x = fx; cam.y = fy; }
    else if (camEase) { var k = Math.min(1, dt / 120); cam.x += (fx - cam.x) * k; cam.y += (fy - cam.y) * k; if (Math.abs(fx - cam.x) + Math.abs(fy - cam.y) < 1) camEase = false; }
    else { cam.x = fx; cam.y = fy; }
    var sc = cv.width / vw;
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    if (!ground) drawGround();   // 바닥 그림이 지워졌으면 다시 그린다 (없으면 화면 전체가 초록으로 멈췄다)
    ctx.drawImage(ground, cam.x * groundScale, cam.y * groundScale, vw * groundScale, vh * groundScale, 0, 0, vw, vh);
    ctx.translate(-cam.x, -cam.y);
    // 물체와 캐릭터를 아래쪽(y)이 큰 순서로 그려 앞뒤를 맞춘다
    OBJ.forEach(function (o) { if (o.under) drawObj(o); });
    var list = OBJ.filter(function (o) { var oy = o.y * T; return !o.under && oy > cam.y - 40 && oy < cam.y + vh + 260; }).map(function (o) { return { y: o.z || o.y, o: o }; });
    [me].concat(mates(), npcs.filter(function (n) { return !n.asleep; })).forEach(function (a) { var p = pos(a); list.push({ y: p.y + 1, a: a, p: p }); });
    if (pal.on) list.push({ y: pal.y + 0.98, pl: 1 });
    daily().forEach(function (d) { list.push({ y: d.y + 0.5, g: d }); });
    bugTick(dt, now); bugs.forEach(function (b) { list.push({ y: b.y + 2, b: b }); });
    list.sort(function (A, B) { return A.y - B.y; });
    // 2.5D: 토끼 앞(아래쪽)에 있는 건물·나무·장식이 토끼를 가리면, 토끼 둘레만 반투명하게 비춰 보인다
    var hy = mp.y + 1, hole = { x: (mp.x + 0.5) * T, y: (mp.y + 1 - CH_H * sizeOf(me) * 0.5) * T, r: T * 1.05 };
    list.forEach(function (it) {
      var bb = it.o && it.o._bb;
      if (bb && it.y > hy && it.y - hy < 6 && !it.o.flat && it.o.kind !== 'label' && bb[0] < hole.x + hole.r && bb[2] > hole.x - hole.r && bb[1] < hole.y + hole.r * 0.6 && bb[3] > hole.y - hole.r) {
        ctx.save(); ctx.beginPath(); ctx.rect(cam.x - T * 4, cam.y - T * 8, vw + T * 8, vh + T * 16); ctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2, true); ctx.clip('evenodd'); drawObjBB(it.o); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2); ctx.clip(); ctx.globalAlpha = 0.32; drawObj(it.o); ctx.restore();
      }
      else if (it.o) drawObjBB(it.o);
      else if (it.g) sprite(it.g.type === 'd' ? 'dig-spot' : (M.GATHER.ITEMS[it.g.id] || {}).img.replace('img/w/', '').replace('.png', ''), it.g.x + 0.5, it.g.y + 0.9, 0, false, it.g.type === 'd' ? 0.7 : 0.62);
      else if (it.b) { var fl = Math.sin(now / 120 + it.b.ph) * 0.12; sprite(M.GATHER.ITEMS[it.b.id].img.replace('img/w/', '').replace('.png', ''), it.b.x, it.b.y + fl, 0, (it.b.vx > 0) !== !!(M.bugFacesRight && M.bugFacesRight(it.b.id)), 0.62); if (it.b.id === 'firefly' && M.V.tint() !== 'day') { ctx.fillStyle = 'rgba(255,240,120,.35)'; ctx.beginPath(); ctx.arc(it.b.x * T, (it.b.y + fl - 0.3) * T, 12, 0, 7); ctx.fill(); } }
      else if (it.pl) drawPal(now);
      else drawActor(it.a, it.p, now);
    });
    if (M.decoEditing && M.decoEditing()) {
      ctx.lineWidth = 2;
      var emode = M.decoMode ? M.decoMode() : 'put';
      if (emode !== 'path') OBJ.forEach(function (o) { if (o.deco) { ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.setLineDash([5, 4]); ctx.strokeRect(o.tx * T + 2, o.ty * T + 2, o.dw * T - 4, (o.dh || 1) * T - 4); ctx.setLineDash([]); } });
      if (emode === 'put') OBJ.forEach(function (o) { if (o.skin && (o.kind !== 'mail' || residentAt(o.k))) { ctx.strokeStyle = 'rgba(255,214,90,.95)'; ctx.setLineDash([3, 3]); ctx.strokeRect(o.stx * T + 2, (o.sty - 1) * T + 2, o.sw * T - 4, 2 * T - 4); ctx.setLineDash([]); } });
      if (emode === 'move' && !sel) {   // 옮길 수 있는 건물·집·시설 바닥을 노란 점선으로
        ctx.strokeStyle = 'rgba(255,214,90,.9)'; ctx.setLineDash([3, 3]);
        MOV.forEach(function (e) { if (e.sc || (e.key === 'o:market' && !(M.marketToday && M.marketToday())) || (e.k !== undefined && !residentAt(e.k))) return; var c = e.cells(e.x, e.y), x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; c.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); if (x0 * T + T < cam.x || x0 * T > cam.x + vw + T * 6 || y1 * T < cam.y - T || y0 * T > cam.y + vh) return; ctx.strokeRect(x0 * T + 3, y0 * T + 3, (x1 - x0 + 1) * T - 6, (y1 - y0 + 1) * T - 6); });
        ctx.setLineDash([]);
      }
      if (emode === 'path') {   // 길 칸을 옅게 보여 준다
        ctx.fillStyle = 'rgba(255,255,255,.18)';
        for (var py2 = Math.max(3, Math.floor(cam.y / T)); py2 < Math.min(RIVER_Y - 1, Math.ceil((cam.y + vh) / T)); py2++) for (var px2 = Math.max(1, Math.floor(cam.x / T)); px2 < Math.min(W - 1, Math.ceil((cam.x + vw) / T)); px2++) if (G[py2 * W + px2] === 1) ctx.fillRect(px2 * T + 4, py2 * T + 4, T - 8, T - 8);
      }
      ghostDraw();
    }
    snowDraw();
    if (tapMark && now - tapMark.t < 600) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - (now - tapMark.t) / 600) + ')'; ctx.lineWidth = 3; ctx.strokeRect(tapMark.x * T + 3, tapMark.y * T + 3, T - 6, T - 6); }
    // 시간대 빛깔
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    if (M.weatherDraw) M.weatherDraw(ctx, vw, vh, dt);
    if (M.starTick && Math.random() < 0.01) M.starTick(cv.parentNode);
    var tint = M.V.tint();
    if (tint !== 'day') {
      // 저녁은 노을빛을 살짝, 밤은 푸른빛. 탁해지지 않게 곱하기 대신 부드러운 덧칠
      ctx.save();
      if (tint === 'night') { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(150,160,215)'; ctx.fillRect(0, 0, vw, vh); }
      else { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = tint === 'dusk' ? 'rgba(255,150,90,.55)' : 'rgba(255,190,170,.4)'; ctx.fillRect(0, 0, vw, vh); }
      ctx.restore();
      if (tint === 'night' || tint === 'dusk') {   // 가로등과 집 창문 불빛
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; var a0 = tint === 'night' ? 0.55 : 0.28, fl = 0.92 + Math.sin(now / 300) * 0.08;
        var glow = function (x, y, r, a) { var X = x * T - cam.x, Y = y * T - cam.y; if (X < -r || Y < -r || X > vw + r || Y > vh + r) return; var gr = ctx.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, 'rgba(255,214,120,' + a + ')'); gr.addColorStop(1, 'rgba(255,200,100,0)'); ctx.fillStyle = gr; ctx.fillRect(X - r, Y - r, r * 2, r * 2); };
        if (!lampList || now - lampAt > 1000) { lampAt = now; lampList = OBJ.filter(function (o) { var gs = (o.skin && M.decoSkin && M.decoSkin(o.skin)) || (o.kind === 'img' ? o.src : ''); return gs && /o-lamp|dc-starlamp|x-lamp|x-lantern|dc-stonelantern|dc-mushlamp|dc-campfire|dc-acornlamp|dc-paperlanterns|dc-fireflypost|dc-heartlamp|dc-moonlamp|dc-candlestand|dc-snowsignlamp|dc-snowlamp|dc-candlejar|dc-snowcampfire/.test(gs); }); }
        lampList.forEach(function (o) { glow(o.x, o.y - 1.35, T * 2.2, a0 * fl); });
        LOTS.forEach(function (l, k) { var zn = npcs.filter(function (n) { return n.k === k; })[0]; if (residentAt(k) && !(zn && zn.asleep && !zn.inHome)) glow(l[0] + 1.5, l[1] + 1.6, T * 1.6, a0 * 0.8); });
        BUILD.forEach(function (b) { if (b.id === 'home' || b.id === 'store' || b.id === 'gift') glow(b.x + b.w / 2, b.y + b.h * 0.6, T * 1.8, a0 * 0.8); });
        ctx.restore();
      }
    }
  }
  function label(text, x, y, color) {
    ctx.font = '700 11px ' + (M.uiFont || 'system-ui, sans-serif'); var w = ctx.measureText(text).width + 10;
    ctx.fillStyle = 'rgba(255,255,255,.92)'; roundRect(x - w / 2, y - 9, w, 17, 8); ctx.fill();
    ctx.fillStyle = color || '#5b4630'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y);
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  // 아이콘 그림(img/ui)이 있는 이모지는 그림으로 그린다. 그림을 아직 못 받았으면 글자로 그린다
  function emoji(e, x, y, size) {
    var nm = M.IC && M.IC[String(e).replace(/\uFE0F/g, '')], im = nm && img('img/ui/' + nm + '.png');
    if (im) { var d = size * 1.35; ctx.drawImage(im, x - d / 2, y - d / 2, d, d); return; }
    ctx.font = size + 'px "Noto Color Emoji", "Apple Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y);
  }
  function house(x, y, w, h, wall, roof) {
    var X = x * T, Y = y * T, WW = w * T, HH = h * T; bbAdd(X - 4, Y - 6, WW + 8, HH + 6);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(X + 4, Y + HH - 6, WW, 8);
    ctx.fillStyle = wall; ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 2.5;
    roundRect(X + 2, Y + HH * 0.42, WW - 4, HH * 0.58 - 2, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(X - 4, Y + HH * 0.48); ctx.lineTo(X + WW / 2, Y - 6); ctx.lineTo(X + WW + 4, Y + HH * 0.48); ctx.closePath(); ctx.fill(); ctx.stroke();
    var dw = T * 0.7; ctx.fillStyle = '#8a5a2b'; roundRect(X + WW / 2 - dw / 2, Y + HH - T * 0.95, dw, T * 0.95 - 2, 6); ctx.fill(); ctx.stroke();
  }
  // 그림을 가로 w칸 너비로, 아래쪽 가운데가 (x, y) 칸 좌표에 오게 그린다
  // 물체를 그리면서 그림이 차지한 상자를 기억해 둔다 (토끼를 가리는지 볼 때 쓴다)
  var bbObj = null, lampList = null, lampAt = 0;
  function drawObjBB(o) { bbObj = o; o._bb = null; drawObj(o); bbObj = null; }
  function bbAdd(X, Y, w, h) { if (!bbObj) return; var b = bbObj._bb; if (!b) bbObj._bb = [X, Y, X + w, Y + h]; else { if (X < b[0]) b[0] = X; if (Y < b[1]) b[1] = Y; if (X + w > b[2]) b[2] = X + w; if (Y + h > b[3]) b[3] = Y + h; } }
  function sprite(name, x, y, w, flip, h) {
    var im = img(WI + name + '.png'); if (!im) return false;
    var ar = im.naturalHeight / im.naturalWidth, dw, dh;
    if (w && h) { dw = Math.min(w * T, h * T / ar); dh = dw * ar; }   // 상자 안에 맞춘다
    else if (h) { dh = h * T; dw = dh / ar; }
    else { dw = w * T; dh = dw * ar; }
    var X = x * T - dw / 2, Y = y * T - dh; bbAdd(X, Y, dw, dh);
    if (flip) { ctx.save(); ctx.translate(X + dw, Y); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, dw, dh); ctx.restore(); }
    else ctx.drawImage(im, X, Y, dw, dh);
    return { top: Y, h: dh };
  }
  // 뒷마당 정원: 갈아 둔 흙에 작물이 자라고 나무 울타리로 둘렀다
  // 내 집 그림: 단계 그림(home-1~4)이 오면 그것을, 없으면 지금 그림을 크게 쓴다
  function homeSprite(hl) { var n = M.homeImg ? M.homeImg(hl) : 'h-pink'; return img(WI + n + '.png') ? n : 'h-pink'; }
  function drawYard(b) {
    var X = b.x * T, Y = b.y * T, WW = b.w * T, HH = b.h * T;
    ctx.fillStyle = '#b07b4a'; roundRect(X + 2, Y + 4, WW - 4, HH - 6, 10); ctx.fill();
    ctx.fillStyle = '#9a6a3c'; for (var rr = 0; rr < 3; rr++) { roundRect(X + 8, Y + 10 + rr * (HH - 14) / 3, WW - 16, 6, 3); ctx.fill(); }
    ['plant-strawberry-5', 'plant-tomato-5', 'plant-corn-5', 'plant-pumpkin-5', 'plant-carrot-5', 'plant-sunflower-5'].forEach(function (n, k) {
      sprite(n, b.x + 0.7 + (k % 3) * (b.w - 1.4) / 2, b.y + 1.15 + Math.floor(k / 3) * 1.25, 0, false, 1.1);
    });
    for (var fx = 0; fx < b.w; fx++) { sprite('o-fencew', b.x + fx + 0.5, b.y + 0.55, 0, false, 0.7); if (fx !== Math.floor(b.w / 2)) sprite('o-fencew', b.x + fx + 0.5, b.y + b.h + 0.15, 0, false, 0.7); }
    return { top: Y - 8 };
  }
  // 광장 시설·주민 우체통은 산 장식으로 모양만 바꿀 수 있다 (하는 일은 그대로, village2.js decoSkin)
  function skinAt(tx, ty) {
    if (M.visiting || M.friendVisit) return null;
    return OBJ.filter(function (o) { return o.skin && (o.kind !== 'mail' || residentAt(o.k)) && tx >= o.stx && tx < o.stx + o.sw && ty >= o.sty - 1 && ty <= o.sty; })[0] || null;
  }
  // 물건 하나를 그리다 오류가 나도 마을 전체가 멈추지 않게 한다 (신고 2026-12-25: 집을 넓힌 뒤 마을이 통째로 비어 보였다)
  var badDraw = {};
  function drawObj(o) {
    try { drawObj0(o); }
    catch (e) {
      var k = (o.kind || '') + ':' + (o.src || o.id || o.key || '');
      if (!badDraw[k]) { badDraw[k] = 1; if (M.logErr) M.logErr(e, '마을 그리기 ' + k); }
    }
  }
  function drawObj0(o) {
    var X, Y, r;
    var sk = o.skin && M.decoSkin && M.decoSkin(o.skin);
    if (sk && (o.kind !== 'mail' || residentAt(o.k))) {
      var si = M.decoInfo(sk) || {}, sr = sprite(sk, o.stx + o.sw / 2, o.sty + 1.05, o.sw === 2 ? 2.2 : 1.5, false, Math.min(2, si.h || 1.4));
      if (o.kind === 'mailbox' && M.mailUnread && M.mailUnread()) emoji('✉️', o.x * T + T * 0.5, (sr ? sr.top : o.y * T - 40) + 4, 16);
      return;
    }
    if (o.kind === 'img') { sprite(o.src, o.x, o.y + (o.flat ? -0.1 : 0.05), o.w, false, o.h); }
    else if (o.kind === 'tree' || o.kind === 'ftree' || o.kind === 'rock') {
      var sh = o.shake ? performance.now() - o.shake : 1e9, dx = sh < 600 ? Math.sin(sh / 35) * (1 - sh / 600) * (o.kind === 'rock' ? 3 : 6) : 0;
      ctx.save(); ctx.translate(dx, 0);
      sprite(o.kind === 'ftree' ? (M.fruitReady && M.fruitReady(o.key) ? 'ft-' + o.fk : 'ft-none') : o.kind === 'tree' ? treeSrc(o.src, o.key || '') : o.src, o.x, o.y + 0.05, 0, false, o.h);
      ctx.restore();
      if (sh < 700 && o.kind !== 'rock') sprite('fx-leaves', o.x + 0.2, o.y - o.h * 0.35 + sh / 500, 0, false, 0.8);
      if (sh < 500 && o.kind === 'rock') sprite('fx-dust', o.x, o.y + 0.1, 0, false, 0.6);
    }
    else if (o.kind === 'label') { label(o.text, o.x * T, o.y * T); }
    else if (o.kind === 'mailbox') { var mr = sprite('mail-box', o.x, o.y, 0, false, 1.3); if (M.mailUnread && M.mailUnread()) emoji('✉️', o.x * T + T * 0.5, (mr ? mr.top : o.y * T - 40) + 4, 16); }
    else if (o.kind === 'market') { if (M.marketToday && M.marketToday()) { var rr = sprite('x-stand', o.x, o.y, 0, false, 1.7); sprite('ch-raccoon-front', o.x + 0.9, o.y + 0.25, 0, false, CH_H); label(M.hmarket && M.hmarket() ? '🦝 특별 장터' : '떠돌이 장터', o.x * T, (rr ? rr.top : o.y * T - 50) + 2); } }
    else if (o.kind === 'rhouse') { var rh = sprite('h-rudolph', o.x, o.y + 0.15, 3.4, false, 2.5); label('🦌 루돌프의 집', o.x * T, (rh ? rh.top : (o.y - 2.5) * T) + 4); }
    else if (o.kind === 'shell') { emoji('🐚', o.x * T + T / 2, (o.y - 1) * T + T / 2, 13); }
    else if (o.kind === 'mail') { if (residentAt(o.k)) sprite(['o-mail', 'o-mail1', 'o-mail2'][o.k % 3], o.x, o.y + 0.05, 0, false, 1.1); }
    else if (o.kind === 'build') {
      var b = o.b, nm = b.id === 'home' ? 'h-pink' : b.id === 'arena' ? 'bb-arena' : 'b-' + b.id;
      if (b.yard) { r = drawYard(b); }
      else { var hl = b.id === 'home' && M.houseLv ? M.houseLv() : 1, hs = b.id === 'home' ? 0.95 + (hl - 1) * 0.16 : 1; nm = b.id === 'home' ? homeSprite(hl) : nm; r = sprite(nm, b.x + b.w / 2, b.y + b.h + 0.15, (b.id === 'museum' ? 5.6 : b.id === 'den' ? 4 : b.id === 'arena' ? 7 : 3.5) * hs, false, (b.id === 'museum' ? 4.6 : b.id === 'den' ? 2.6 : b.id === 'arena' ? 2.4 : 3.4) * hs); }
      if (!r) { house(b.x, b.y, b.w, b.h, b.color, b.roof); emoji(b.em, (b.x + b.w / 2) * T, (b.y + b.h * 0.62) * T, 22); r = { top: b.y * T }; }
      label(b.id === 'home' && M.visitData ? M.visitData.pet + '네 집' : b.id === 'shop' && M.visitData ? M.visitData.pet + '네 뒷마당' : b.name, (b.x + b.w / 2) * T, r.top + 4);
      if ((b.id === 'shop' && M.gardenOrderReady && M.gardenOrderReady())) emoji('📦', (b.x + b.w) * T, r.top + 10, 18);
    } else if (o.kind === 'lot') {
      var l = o.lot, c = residentAt(l.k);
      if (c) {
        r = sprite('h-' + c.id, l.x + 1.5, l.y + 3.15, 3.5, false, 3.4);
        if (!r) { house(l.x, l.y, 3, 3, HOUSE_COL[c.id] || '#fff', '#c46b6b'); r = { top: l.y * T }; }
        label(c.name + (M.V.hearts(c.id) ? ' ♥' + M.V.hearts(c.id) : ''), (l.x + 1.5) * T, r.top + 2);
        if (M.isBday && M.isBday(c.id)) { sprite('dish-strawcake', l.x + 0.15, l.y + 3.2, 0, false, 0.95); emoji('🎈', (l.x + 2.85) * T, r.top + 24 + Math.sin(performance.now() / 600) * 4, 20); }
        if (M.residentAsleep(c.id)) emoji('💤', (l.x + 2.6) * T, r.top + 18 + Math.sin(performance.now() / 500) * 3, 18);
      } else if (l.k === RES().length && M.V.nextMover()) {
        r = sprite('b-lot', l.x + 1.5, l.y + 3.1, 3.4, false, 2.6);
        sprite('m-boxes', l.x + 0.9, l.y + 2.4, 0, false, 1.1);
        label('이사 예정', (l.x + 1.5) * T, (r ? r.top : l.y * T) + 4);
      }
    } else if (o.kind === 'board') {
      r = sprite('b-board', o.x + 1, o.y + 0.05, 0, false, 1.9);
      label('게시판', (o.x + 1) * T, (r ? r.top : (o.y - 2) * T) + 2);
      if (M.V.boardNews()) emoji('❗', (o.x + 2.1) * T, (r ? r.top : (o.y - 2) * T) + 8, 16);
    }
  }
  // 토끼: ch-rabbit<단계>-<front|back|side><1|2>, 주민: ch-<id>-<front|back|side>. 옆모습 그림은 오른쪽을 본다
  // ---------- 펫: 토끼가 지나간 자리를 따라 한 칸쯤 뒤에서 따라온다 ----------
  var pal = { on: false, x: 0, y: 0, tr: [], d: 'down', mv: 0 };
  function palStep(dt) {
    var info = M.palNow && !M.visiting ? M.palNow() : null;
    if (!info || !me) { pal.on = false; pal.tr = []; return; }
    var mp = pos(me), tr = pal.tr, last = tr[tr.length - 1];
    if (!pal.on || !last || Math.abs(last.x - mp.x) + Math.abs(last.y - mp.y) > 4) { pal.on = true; pal.x = mp.x - 0.6; pal.y = mp.y + 0.2; tr.length = 0; tr.push({ x: mp.x, y: mp.y }); }
    else if (Math.abs(last.x - mp.x) + Math.abs(last.y - mp.y) > 0.06) { tr.push({ x: mp.x, y: mp.y }); if (tr.length > 60) tr.shift(); }
    // 지나온 길을 거슬러 약 0.95칸 뒤를 목표로 삼는다
    var want = 0.95, tx = tr[0].x, ty = tr[0].y;
    for (var i = tr.length - 1; i > 0; i--) {
      var a = tr[i], b = tr[i - 1], seg = Math.hypot(a.x - b.x, a.y - b.y);
      if (seg >= want) { var f = want / seg; tx = a.x + (b.x - a.x) * f; ty = a.y + (b.y - a.y) * f; want = 0; break; }
      want -= seg;
    }
    if (tr.length === 1) { tx = mp.x - 0.6; ty = mp.y + 0.2; }
    var k = Math.min(1, dt / (info.kind === 'crawl' ? 220 : 150)), nx = pal.x + (tx - pal.x) * k, ny = pal.y + (ty - pal.y) * k, dx = nx - pal.x, dy = ny - pal.y, sp = Math.hypot(dx, dy) / Math.max(1, dt);
    if (sp > 0.0004) pal.d = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy < 0 ? 'up' : 'down');
    pal.mv = sp > 0.0004 ? Math.min(1, pal.mv + dt / 120) : Math.max(0, pal.mv - dt / 200);
    pal.x = nx; pal.y = ny;
  }
  function drawPal(now) {
    var info = M.palNow && M.palNow(); if (!info) return;
    var X = (pal.x + 0.5) * T, gy = pal.y + 1, moving = pal.mv > 0.3, fly = info.kind === 'fly', crawl = info.kind === 'crawl';
    var lift = fly ? 0.62 + Math.sin(now / 240) * 0.09 : !crawl && moving ? Math.abs(Math.sin(now / 85)) * 0.08 : 0;
    ctx.fillStyle = 'rgba(0,0,0,' + (fly ? '.1' : '.16') + ')'; ctx.beginPath(); ctx.ellipse(X, gy * T - 3, T * (fly ? 0.16 : 0.22), T * 0.07, 0, 0, 7); ctx.fill();
    var view = pal.d === 'up' ? 'back' : pal.d === 'down' ? 'front' : 'side', flip = pal.d === 'left', hh = crawl ? 0.5 : 0.6;
    var step = Math.floor(now / (crawl ? 260 : fly ? 110 : 150)) % 2, nm = 'pet-' + info.id + '-' + (view === 'side' ? 'side' + (moving || fly ? step + 1 : 1) : view);
    if (info.img && (sprite(nm, pal.x + 0.5, gy - lift, 0, flip, hh) || sprite('pet-' + info.id + '-front', pal.x + 0.5, gy - lift, 0, false, hh))) return;
    var sz = crawl ? 17 : 19, Y = (gy - lift) * T - sz * 0.55, sq = crawl && moving ? 1 + Math.sin(now / 130) * 0.08 : 1;
    ctx.save(); ctx.translate(X, Y); ctx.scale(pal.d === 'right' ? -sq : sq, 1 / sq); emoji(info.em, 0, 0, sz); ctx.restore();
  }
  function drawActor(a, p, now) {
    var X = p.x * T, Y = p.y * T, walking = a.t < 1 || (a.path && a.path.length), step = Math.floor(now / 160) % 2;
    var bob = walking ? Math.abs(Math.sin(now / 80)) * 2.5 : 0;
    var rid = a.riding ? rideOf(a) : '', rinfo = rid && M.rideInfo ? M.rideInfo(rid) : null, fly = !!(rinfo && rinfo.fly);
    if (fly) bob = T * 0.7 + Math.sin(now / 260) * 4;   // 제트기·하늘배는 떠서 날아간다
    ctx.fillStyle = 'rgba(0,0,0,' + (fly ? '.12' : '.18') + ')'; ctx.beginPath(); ctx.ellipse(X + T / 2, Y + T - 3, T * (fly ? 0.42 : rid ? 0.5 : 0.34), T * 0.13, 0, 0, 7); ctx.fill();
    var view = a.d === 'up' ? 'back' : a.d === 'down' ? 'front' : 'side', flip = a.d === 'left';
    var stg = a.kind === 'mate' ? (a.stage || 1) : M.avStage(), mch = a.kind === 'mate' ? (a.ch || 'rabbit') : M.look().ch, coon = (a.kind === 'mate' && a.av === 'raccoon') || (a.kind === 'me' && M.visiting);
    var name = a.riding ? M.rideName(rid, view, walking ? step + 1 : 1, mch) : coon ? 'ch-raccoon-' + view : a.kind === 'me' || a.kind === 'mate' ? M.avName(view, walking ? step + 1 : 1, mch, stg) : 'ch-' + a.id + '-' + view;
    var hh = CH_H * sizeOf(a), r = sprite(name, p.x + 0.5, p.y + 1 - bob / T, 0, flip, hh);
    if (!r) {   // 그 방향 그림을 아직 불러오는 중이면, 이미 불러온 다른 모습으로 그린다 (예전 상반신 그림은 쓰지 않는다)
      var alts = a.kind === 'me' || a.kind === 'mate' ? [M.avName(view, 1, mch, stg), M.avName('front', 1, mch, stg)] : ['ch-' + a.id + '-front', 'ch-' + a.id + '-side'];
      for (var k = 0; k < alts.length && !r; k++) r = sprite(alts[k], p.x + 0.5, p.y + 1 - bob / T, 0, flip, hh);
    }
    if (a.kind === 'mate') { label((a.tag || '💕') + ' ' + (a.name || ''), X + T / 2, (r ? r.top : Y - T) - 2); if (a.tt) label('🏅 ' + a.tt, X + T / 2, (r ? r.top : Y - T) - 22, '#b07a00'); }
    if (a.say) {   // 말풍선
      var top = (r ? r.top : Y - T) - 6, cx = X + T / 2;
      ctx.font = '700 12px ' + (M.uiFont || 'system-ui, sans-serif'); var tw = Math.max(ctx.measureText(a.say.t).width, ctx.measureText(a.say.k).width * 0.85) + 14;
      ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.strokeStyle = '#d9c7ae'; ctx.lineWidth = 1.5; roundRect(cx - tw / 2, top - 34, tw, 32, 10); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 5, top - 3); ctx.lineTo(cx + 5, top - 3); ctx.lineTo(cx, top + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4b3a2a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(a.say.t, cx, top - 24);
      ctx.font = '600 10px ' + (M.uiFont || 'system-ui, sans-serif'); ctx.fillStyle = '#9a8a78'; ctx.fillText(a.say.k, cx, top - 11);
      return;
    }
    if (a.kind === 'npc' && a.ev) { if (M.rudolphBadge && M.rudolphBadge()) emoji('🔔', X + T * 0.95, (r ? r.top : Y - T * 0.45) + 6, 15); }
    else if (a.kind === 'npc') {
      var mq = M.miniAvail && M.miniAvail(a.id);
      if (mq) emoji('❗', X + T * 0.95, (r ? r.top : Y - T * 0.45) + 6, 15);
    }
  }

  // ---------- 채집: 오늘 놓인 물건, 곤충 ----------
  var cands = null, dailyCache = null, dailyDay = '';
  function daily() {
    if (!M.gatherDaily) return [];
    if (!cands) {
      cands = { grass: [], sand: [] };
      for (var y = 4; y < RIVER_Y - 1; y++) for (var x = 3; x < W - 3; x++) if (G[y * W + x] === 0 && !occ(y * W + x) && !DOORS[x + ',' + y]) cands.grass.push([x, y]);
      for (y = SAND_Y; y < SEA_Y; y++) for (x = 1; x < W - 1; x++) if (G[y * W + x] === 3 && !SOLID[y * W + x]) cands.sand.push([x, y]);
    }
    var lk = M.luckOn && M.luckOn() ? (M.P.gather.luckSeed || 1) : 0;
    if (dailyDay !== M.today() + lk || !dailyCache) { dailyDay = M.today() + lk; dailyCache = M.gatherDaily(cands).concat(lk ? M.gatherDaily(cands, lk) : []); }
    return dailyCache;
  }
  var bugs = [], bugNext = 0;
  function bugTick(dt, now) {
    if (!M.bugNow) return;
    var luck = (M.luckOn && M.luckOn()) || (M.buffOn && M.buffOn('bug'));
    if (!bugNext) bugNext = now + 30000 + Math.random() * 30000;   // 마을에 들어오고 30~60초 뒤에 첫 곤충
    if (now > bugNext && bugs.length < (luck ? 2 : 1)) {
      bugNext = now + (luck ? 0.5 : 1) * (M.weather && M.weather() === 'rain' ? 0.6 : 1) * (90000 + Math.random() * 90000);   // 평소 1분 30초~3분에 한 마리(한 번에 한 마리만), 향수를 쓰면 두 배
      var where = ['flower', 'flower', 'tree', 'water'][Math.floor(Math.random() * 4)], id = M.bugNow(where);
      if (id) {
        var pool = where === 'tree' ? OBJ.filter(function (o) { return o.kind === 'tree' && o.tx > 2 && o.tx < W - 3 && o.ty > 3; }) : where === 'water' ? [{ x: 4 + Math.random() * (W - 8), y: RIVER_Y + 0.5 }] : OBJ.filter(function (o) { return o.kind === 'img' && o.flat; });
        var at = pool[Math.floor(Math.random() * pool.length)];
        if (at) bugs.push({ id: id, x: at.x + (Math.random() - 0.5), y: at.y - (where === 'tree' ? 1.6 : 0.8), hx: at.x, hy: at.y - (where === 'tree' ? 1.6 : 0.8), vx: 0.4, vy: 0, ph: Math.random() * 6, life: now + 40000 + Math.random() * 40000 });
      }
    }
    bugs = bugs.filter(function (b) { return b.held || now < b.life; });
    bugs.forEach(function (b) {
      if (b.held) return;
      if (Math.random() < dt / 800) { b.vx = (Math.random() - 0.5) * 1.6; b.vy = (Math.random() - 0.5) * 1.2; }
      b.x += b.vx * dt / 1000; b.y += b.vy * dt / 1000;
      if (Math.abs(b.x - b.hx) > 2) b.vx = -Math.sign(b.x - b.hx) * Math.abs(b.vx || 0.5);
      if (Math.abs(b.y - b.hy) > 1.2) b.vy = -Math.sign(b.y - b.hy) * Math.abs(b.vy || 0.4);
    });
  }
  // 눈 오는 날: 풀밭에 눈뭉치가 생긴다 (4시간 칸마다 4개). 세 개 모으면 눈사람을 만든다
  var snowCache = null, snowKey = '';
  function snowBalls() {
    if (!M.weather || M.weather() !== 'snow' || M.visiting || M.friendVisit || !M.snowPicked) return [];
    var key = M.today() + ':' + Math.floor(M.now().getHours() / 4);
    if (snowKey !== key || !snowCache) {
      snowKey = key; snowCache = [];
      daily();
      var seed = parseInt(key.replace(/\D/g, ''), 10) % 2147483646 + 1, r = rnd(seed), list = cands ? cands.grass : [];
      for (var i = 0; i < 4 && list.length; i++) { var c = list[Math.floor(r() * list.length)]; snowCache.push({ x: c[0], y: c[1], key: key + ':' + i }); }
    }
    return snowCache.filter(function (b) { return !M.snowPicked(b.key) && !SOLID[b.y * W + b.x]; });
  }
  function snowDraw() {
    snowBalls().forEach(function (b) {
      var X = (b.x + 0.5) * T, Y = (b.y + 0.7) * T;
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(X, Y + 6, 11, 4, 0, 0, 7); ctx.fill();
      var gr = ctx.createRadialGradient(X - 4, Y - 5, 2, X, Y, 12); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#cfe0f0');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(X, Y, 10, 0, 7); ctx.fill(); ctx.strokeStyle = '#a9bfd6'; ctx.lineWidth = 1.5; ctx.stroke();
    });
  }
  function snowTap(tx, ty) {
    var b = snowBalls().filter(function (s) { return s.x === tx && (s.y === ty || s.y === ty + 1); })[0];
    if (!b) return false;
    goTo(b.x, b.y, function () { M.snowGot(b.key); });
    return true;
  }
  function gatherTap(tx, ty, wx, wy) {
    if (M.visiting) return false;   // 방문 중에는 채집하지 않는다
    // 곤충
    var bg = bugs.filter(function (b) { return Math.abs(wx / T - b.x) < 0.7 && Math.abs(wy / T - (b.y - 0.3)) < 0.7; })[0];
    if (bg) {
      bg.held = true; var gx = Math.round(bg.x - 0.5), gy = Math.round(bg.y);
      var near = nearestWalkable(gx, gy) || [gx, gy];
      goTo(near[0], near[1], function () { bugs = bugs.filter(function (b) { return b !== bg; }); M.fxFloat('fx-netbug', 110); M.gatherGot(bg.id); if (M.cupBug) M.cupBug(bg.id); });
      return true;
    }
    // 오늘 놓인 물건
    var dg = daily().filter(function (d) { return d.x === tx && (d.y === ty || d.y === ty + 1); })[0];
    if (dg) {
      tapMark = { x: dg.x, y: dg.y, t: performance.now() };
      goTo(dg.x, dg.y, function () { M.gatherPick(dg); dailyCache = null; if (dg.type === 'd') M.sfx('merge'); });
      return true;
    }
    // 우체통 (내 집 옆)
    if (tx === MAILP.x && (ty === MAILP.y || ty === MAILP.y - 1)) { goNear(MAILP.x, MAILP.y, function () { M.mailSheet(); }); return true; }
    // 떠돌이 장터
    if (M.marketToday && M.marketToday() && (tx === MARKP.x || tx === MARKP.x + 1) && (ty === MARKP.y - 1 || ty === MARKP.y)) { goNear(MARKP.x, MARKP.y + 1, function () { M.marketSheet(); }); return true; }
    // 나무·열매 나무·바위
    var o = OBJ.filter(function (o) { return (o.kind === 'tree' || o.kind === 'ftree' || o.kind === 'rock') && o.tx === tx && (ty === o.ty || ty === o.ty - 1 || (o.kind !== 'rock' && ty === o.ty - 2)); })[0];
    if (o) {
      goNear(o.tx, o.ty, function () {
        me.d = o.tx > me.x ? 'right' : o.tx < me.x ? 'left' : o.ty < me.y ? 'up' : 'down';
        o.shake = performance.now();
        if (o.kind === 'ftree') M.shakeFruitTree(o.key, o.fk); else if (o.kind === 'tree') M.shakeTree(o.key, o.pine); else M.hitRock(o.key);
      });
      return true;
    }
    return false;
  }

  // ---------- 시야 옮기기: 한 손가락으로 끌거나 두 손가락으로 밀기 ----------
  var freeCam = null, camEase = false, ptrs = {}, panFrom = null, panned = 0;
  // 손짓 하나마다 처음 12px 안쪽 움직임은 누르기로 본다. 예전에는 한 번 지도를 끌고 나면(freeCam) 이 기준이 꺼져서,
  // 그 뒤로는 누를 때 손가락이 1px만 흔들려도 끌기로 처리되어 눌러서 걷기가 안 됐다
  // 마을 꾸미기 옮기기: 물건(또는 미리보기)을 누른 채 끌면 누른 자리에서부터 따라온다 (신고 2026-12-25)
  // 끌지 않고 손을 떼면 예전처럼 누르기(고르기 → 놓을 곳 누르기)로 처리한다
  var mvDrag = null;
  function tileOf(e) { var r = cv.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left + cam.x) / T), y: Math.floor((e.clientY - r.top + cam.y) / T) }; }
  function mvDown(e) {
    if (!(M.decoEditing && M.decoEditing()) || M.friendVisit || M.visiting || !(M.decoMode && M.decoMode() === 'move') || !e.isPrimary) return false;
    var t = tileOf(e), p = null;
    if (!onGhost(t.x, t.y)) { if (sel) return false; p = pickAt(t.x, t.y); if (!p) return false; }
    mvDrag = { pid: e.pointerId, cx: e.clientX, cy: e.clientY, t0: t, p: p, on: false };
    return true;
  }
  function mvMove(e) {
    if (!mvDrag || e.pointerId !== mvDrag.pid) return false;
    e.preventDefault();
    if (!mvDrag.on) {
      if (Math.abs(e.clientX - mvDrag.cx) + Math.abs(e.clientY - mvDrag.cy) < 8) return true;
      mvDrag.on = true;
      if (mvDrag.p) moveSelect(mvDrag.p);
      if (!ghost) { mvDrag = null; return true; }
      mvDrag.gx = ghost.x; mvDrag.gy = ghost.y; mvDrag.last = '';
    }
    var t = tileOf(e), nx = mvDrag.gx + t.x - mvDrag.t0.x, ny = mvDrag.gy + t.y - mvDrag.t0.y, k = nx + ',' + ny;
    if (k === mvDrag.last || !ghost) return true;
    mvDrag.last = k;
    if (ghost.id) ghostSet(ghost.id, nx, ny, ghost.s); else if (ghost.mv) ghostMv(ghost.mv, nx, ny);
    panned = Date.now();
    return true;
  }
  function mvUp(e) {
    if (!mvDrag || e.pointerId !== mvDrag.pid) return false;
    if (mvDrag.on) panned = Date.now();   // 끌기 뒤의 손 뗌은 누르기가 아니다
    mvDrag = null; return true;
  }
  function onDown(e) {
    if (mvDown(e)) return;
    if (e.isPrimary) ptrs = {};   // 새 손짓: 손 뗌을 놓친 예전 손가락은 지운다
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    panFrom = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, n: Object.keys(ptrs).length, pan: !!(panFrom && panFrom.pan && Object.keys(ptrs).length > 1) };
  }
  function onMove(e) {
    if (mvMove(e)) return;
    if (!ptrs[e.pointerId]) return;
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ks = Object.keys(ptrs), mx = 0, my = 0; ks.forEach(function (k) { mx += ptrs[k].x; my += ptrs[k].y; }); mx /= ks.length; my /= ks.length;
    if (!panFrom || panFrom.n !== ks.length) { panFrom = { x: mx, y: my, cx: cam.x, cy: cam.y, n: ks.length, pan: !!(panFrom && panFrom.pan) }; return; }
    var dx = mx - panFrom.x, dy = my - panFrom.y;
    if (!panFrom.pan && Math.abs(dx) + Math.abs(dy) < 12) return;
    panFrom.pan = true;
    freeCam = { x: panFrom.cx - dx, y: panFrom.cy - dy }; panned = Date.now(); e.preventDefault();
  }
  function onUp(e) { if (mvUp(e)) return; delete ptrs[e.pointerId]; panFrom = null; }

  // ---------- 누르기 ----------
  var tapMark = null;
  // 지도 축소판: 누른 곳으로 바로 간다
  // 마을 지도: 장소마다 둥근 섬 위에 건물을 올리고, 주민은 얼굴 표지로 보여 준다 (실제 위치 그대로)
  function minimap() {
    var vw = Math.min(window.innerWidth - 44, window.innerWidth >= 900 ? 560 : 420, Math.max(260, (window.innerHeight - 190) * W / H)), sc = vw / (W * T), vh = H * T * sc;   // 화면 높이에도 맞춘다
    var d = M.modal('<h3>🗺️ 마을 지도</h3><p class="hint">섬이나 주민 얼굴을 누르면 그곳으로 가요' + (canRide() ? ' 🚲' : '') + '</p><div class="mmwrap isl" style="height:' + Math.round(vh) + 'px"><canvas id="mmC"></canvas><div id="mmL"></div></div><button class="btn ghost wide" data-close>닫기</button>', { cls: 'mapsheet' });
    var c = d.querySelector('#mmC'), dpr = Math.min(2, window.devicePixelRatio || 1); c.width = vw * dpr; c.height = vh * dpr; c.style.width = vw + 'px'; c.style.height = vh + 'px';
    var g = c.getContext('2d'); g.scale(dpr, dpr);
    // 바탕: 납작한 파스텔 땅, 옅은 칸 줄, 물(강·바다)과 모래, 길
    var u = T * sc, x, y;
    g.fillStyle = '#f4e6c8'; g.fillRect(0, 0, vw, vh);
    g.strokeStyle = 'rgba(160,130,80,.12)'; g.lineWidth = 1;
    for (x = 0; x <= W; x += 3) { g.beginPath(); g.moveTo(x * u, 0); g.lineTo(x * u, vh); g.stroke(); }
    for (y = 0; y <= H; y += 3) { g.beginPath(); g.moveTo(0, y * u); g.lineTo(vw, y * u); g.stroke(); }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var v = G[y * W + x];
      if (v === 1 || v === 5) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x * u, y * u, u + 0.5, u + 0.5); }
      else if (v === 3) { g.fillStyle = '#fbe9c9'; g.fillRect(x * u, y * u, u + 0.5, u + 0.5); }
      else if (v === 2 || v === 4) { g.fillStyle = v === 4 ? '#d8b98c' : '#bfe6d6'; g.fillRect(x * u, y * u, u + 0.5, u + 0.5); }
    }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5;   // 물결
    for (y = RIVER_Y; y < H; y += 2) for (x = 1; x < W; x += 5) { if (G[y * W + x] !== 2) continue; g.beginPath(); g.moveTo(x * u, y * u + u / 2); g.quadraticCurveTo((x + 0.5) * u, y * u, (x + 1) * u, y * u + u / 2); g.quadraticCurveTo((x + 1.5) * u, y * u + u, (x + 2) * u, y * u + u / 2); g.stroke(); }
    OBJ.forEach(function (o) { if (o.kind !== 'tree' && o.kind !== 'ftree') return; var cx = o.x * u, cy = (o.y - 0.4) * u, r = Math.max(3, u * 0.7); g.fillStyle = o.kind === 'ftree' ? '#f0a27a' : o.pine ? '#9fd3b4' : '#b5ddb0'; g.beginPath(); g.moveTo(cx, cy - r * 1.3); g.lineTo(cx + r, cy + r * 0.6); g.lineTo(cx - r, cy + r * 0.6); g.closePath(); g.fill(); });
    // 섬과 표지
    var L = d.querySelector('#mmL'), h = '', rs = M.V.residents();
    var at = function (tx, ty) { return 'left:' + (tx * u) + 'px;top:' + (ty * u) + 'px'; };
    var tag = function (t) { return t ? '<i class="itag">' + t + '</i>' : ''; };
    var spots = BUILD.map(function (b) {
      var src = b.id === 'home' ? homeSprite(M.houseLv ? M.houseLv() : 1) : 'b-' + b.id, t = '';
      if (b.id === 'shop' && M.gardenOrderReady && M.gardenOrderReady()) t = '📦';
      return { x: b.x + b.w / 2, y: b.y + b.h, src: src, name: b.id === 'home' && M.visitData ? M.visitData.pet + '네 집' : ({ shop: '뒷마당', gift: '선물 교환' }[b.id] || b.name), tag: t, door: b.door };
    });
    spots.push({ x: BOARD.x + 1, y: BOARD.y + 1, src: 'b-board', name: '게시판', tag: M.V.boardNews() ? '❗' : '', door: { x: BOARD.x, y: BOARD.y + 1 } });
    spots.push({ x: PIER.x + 1, y: SAND_Y + 3, src: 'b-pier', name: '낚시터', tag: M.cupNow && M.cupNow() === 'fish' ? '🏆' : '', door: { x: PIER.x, y: PIER.y } });
    spots.forEach(function (sp, k) { h += '<button class="isle" data-sp="' + k + '" style="' + at(sp.x, sp.y) + '"><span class="ibase"></span><img src="' + WI + sp.src + '.png" alt="">' + tag(sp.tag) + '<small>' + M.esc(sp.name) + '</small></button>'; });
    LOTS.forEach(function (l, k) {
      var c2 = rs[k]; if (!c2) return;
      var ask = M.miniAvail && M.miniAvail(c2.id), bd = M.isBday && M.isBday(c2.id);
      h += '<button class="ipin' + (ask || bd ? ' hot' : '') + '" data-lot="' + k + '" style="' + at(l[0] + 1.5, l[1] + 1.6) + '"><img src="' + M.custImg(c2.id) + '" alt="">' + tag(bd ? '🎂' : ask ? '❗' : '') + '<small>' + M.esc(c2.name) + '</small></button>';
    });
    h += '<div class="imme" style="' + at(me.x + 0.5, me.y + 0.5) + '">' + (M.visiting ? '🦝' : '🐰') + '</div>';
    mates().forEach(function (a) { h += '<div class="imme" style="' + at(a.x + 0.5, a.y + 0.5) + '">' + (a.av === 'raccoon' ? '🦝' : a.uid ? '🙂' : '💕') + '</div>'; });
    L.innerHTML = h;
    function go(x2, y2, then) {
      d.close(); freeCam = null; camEase = true; goTo(x2, y2, then);
      if (me.path.length) { if (canRide()) me.riding = true; else if (me.path.length > 15) M.toast('🚲 탈것이 있으면 빨리 갈 수 있어요 (우리 집 › 꾸미기 › 탈것)'); }
      M.sfx && M.sfx('pop'); tapMark = { x: x2, y: y2, t: performance.now() };
    }
    d.querySelector('.mmwrap').addEventListener('click', function (e) {
      var sb = e.target.closest('[data-sp]'); if (sb) { var sp = spots[+sb.dataset.sp]; go(sp.door.x, sp.door.y); return; }
      var lb = e.target.closest('[data-lot]'); if (lb) { var lot = LOTOBJ[+lb.dataset.lot], rid = rs[+lb.dataset.lot].id; go(lot.door.x, lot.door.y, function () { M.V.resident(rid); }); return; }
      var r = c.getBoundingClientRect(), tx = Math.floor((e.clientX - r.left) / sc / T), ty = Math.floor((e.clientY - r.top) / sc / T), best = null;
      for (var rad = 0; rad < 8 && !best; rad++) for (var yy = ty - rad; yy <= ty + rad; yy++) for (var xx = tx - rad; xx <= tx + rad; xx++) { if (!best && walkable(xx, yy) && G[yy * W + xx] !== 2 && !occupied(xx, yy, me)) best = [xx, yy]; }
      if (best) go(best[0], best[1]);
    });
  }
  function canRide() { return !!(M.rideNow && M.rideNow()) && !M.visiting; }
  function onTap(e) {
    if (Date.now() - panned < 250) return;   // 시야를 옮긴 직후의 손 뗌은 누르기가 아니다
    var r = cv.getBoundingClientRect(), wx = e.clientX - r.left + cam.x, wy = e.clientY - r.top + cam.y;
    var decoNow = M.decoEditing && M.decoEditing() && !M.friendVisit && !M.visiting;
    if (freeCam && !decoNow) { freeCam = null; camEase = true; }   // 옮긴 시야에서 누르면 토끼 쪽으로 돌아가며 걸어간다 (꾸미는 중에는 시야를 그대로 둔다)
    var tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    if (M.decoEditing && M.decoEditing() && !M.friendVisit && !M.visiting) {
      var mode = M.decoMode ? M.decoMode() : 'put';
      if (mode === 'path') { pathTap(tx, ty); return; }
      if (mode === 'move') { moveTap(tx, ty); return; }
      var dob = OBJ.filter(function (o) { return o.deco && ty >= o.ty - 1 && ty <= o.ty + (o.dh || 1) - 1 && tx >= o.tx && tx < o.tx + o.dw; })[0];
      if (dob) { ghost = null; M.decoTake(dob.deco); return; }
      var sk = skinAt(tx, ty); if (sk && M.decoSkinSheet) { ghost = null; M.decoSkinSheet(sk.skin); return; }
      var pid = M.decoPicking && M.decoPicking(); if (!pid) { M.toast('아래에서 놓을 장식을 골라 주세요'); return; }
      // 바로 놓지 않고 반투명 미리보기를 먼저 띄운다. 같은 칸을 한 번 더 누르거나 "여기에 놓기"를 누르면 놓는다
      var gs = ghost && ghost.id === pid ? ghost.s : putS, gw = ((M.decoInfo(pid) || {}).w || 1) * gs, gx = tx - Math.floor((gw - 1) / 2), gy = ty - (gs - 1);
      if (ghost && ghost.id === pid && !ghost.deco && ghost.x === gx && ghost.y === gy && !ghost.why) { ghostPlace(); return; }
      ghostSet(pid, gx, gy, gs); return;
    }
    if (snowTap(tx, ty)) return;
    // 주민을 눌렀나 (그림이 칸보다 커서 조금 넉넉하게 본다)
    var hit = npcs.filter(function (n) { if (n.asleep) return false; var p = pos(n); return wx > p.x * T - 8 && wx < p.x * T + T + 8 && wy > (p.y + 1 - Math.max(1, CH_H * sizeOf(n))) * T - 4 && wy < p.y * T + T + 4; })[0];
    if (hit) { talkTo(hit); return; }
    var hitO = Object.keys(others).filter(function (k) { var o = others[k], op = pos(o); return wx > op.x * T - 8 && wx < op.x * T + T + 8 && wy > (op.y + 1 - CH_H) * T - 4 && wy < op.y * T + T + 4; })[0];
    if (hitO) { var oo = others[hitO]; goNear(oo.x, oo.y, function () { if (M.Social) M.Social.personSheet(hitO); }); return; }
    if (mate) { var mp2 = pos(mate); if (wx > mp2.x * T - 8 && wx < mp2.x * T + T + 8 && wy > (mp2.y + 1 - CH_H) * T - 4 && wy < mp2.y * T + T + 4) { goNear(mate.x, mate.y, function () { if (M.Family) M.Family.mateSheet(); }); return; } }
    if (gatherTap(tx, ty, wx, wy)) return;
    // 계절 장식: 하루 처음 한 번만 인사를 보여 준다 (그다음부터는 눌러도 그냥 걸어간다)
    var so = M.seasonFresh && M.seasonFresh() && OBJ.filter(function (o) { return o.season && o.tx === tx && ty >= o.ty - 1 && ty <= o.ty; })[0];
    if (so) { goNear(so.tx, so.ty, function () { M.seasonTap(); }); return; }
    if (false) {
      npcs.forEach(function (n) { if (n.talking === 'wait') n.talking = false; });
      hit.talking = 'wait'; hit.path = [];
      var tgt = hit.t < 1 ? [hit.tx, hit.ty] : [hit.x, hit.y];
      goNear(tgt[0], tgt[1], function () { face(hit); M.V.resident(hit.id); setTimeout(function () { hit.talking = false; }, 1500); });
      return;
    }
    if (RUDY && tx >= RUDY.x && tx < RUDY.x + 3 && ty >= RUDY.y - 1 && ty <= RUDY.y + 1) { goTo(RUDY.door.x, RUDY.door.y, function () { me.d = 'up'; M.rudolphShop(); }); return; }
    // 건물·집·게시판을 눌렀나 → 문 앞으로
    var b = BUILD.filter(function (b) { return tx >= b.x && tx < b.x + b.w && ty >= b.y - 1 && ty <= b.y + b.h; })[0];
    if (b) { goTo(b.door.x, b.door.y, function () { me.d = 'up'; M.V.enter(b.id === 'home' ? 'home' : b.id); }); return; }
    var l = LOTS.map(function (v, k) { return { x: v[0], y: v[1], k: k }; }).filter(function (v) { return tx >= v.x && tx < v.x + 3 && ty >= v.y - 1 && ty <= v.y + 3; })[0];
    if (l) {
      var c = residentAt(l.k), door = { x: l.x + 1, y: l.y + 3 };
      if (c && M.residentAsleep(c.id)) { M.toast('💤 ' + M.j(c.name, '은', '는') + ' 쿨쿨 자고 있어요. 아침 6시쯤 일어나요'); return; }
      if (c) { var out = npcs.filter(function (n) { return n.id === c.id && !n.asleep; })[0]; if (out) { M.toast(M.j(c.name, '은', '는') + ' 밖에서 산책 중이에요. 찾아가 볼게요!'); talkTo(out); return; } goTo(door.x, door.y, function () { me.d = 'up'; M.V.resident(c.id); }); return; }
      if (l.k === M.V.residents().length && M.V.nextMover()) { var nm = M.V.nextMover(); M.modal('<div class="center"><div class="tbig">🚧</div><h3>이사 예정</h3><p>가게 레벨 <b>' + nm.lv + '</b>부터 <b>새로운 친구</b>의 집이 여기에 생겨요.</p><button class="btn primary wide" data-close>알겠어요</button></div>'); return; }
    }
    if (tx >= BOARD.x && tx <= BOARD.x + 1 && ty >= BOARD.y - 2 && ty <= BOARD.y + 1) { goTo(BOARD.x, BOARD.y + 1, function () { me.d = 'up'; M.V.enter('board'); }); return; }
    if ((tx === PIER.x + 1 && ty === PIER.y) || (tx === PIER.x && ty === PIER.y)) { goTo(PIER.x, PIER.y, function () { me.d = 'down'; M.fishStart('sea'); }); return; }
    // 물을 누르면 그 물가로 가서 낚시
    if (tx >= 0 && ty >= 0 && tx < W && ty < H && G[ty * W + tx] === 2) {
      var where = ty >= SEA_Y ? 'sea' : 'river', best = null;
      [[0, -1], [0, 1], [-1, 0], [1, 0], [0, -2], [0, 2]].forEach(function (d2) {
        var sx = tx + d2[0], sy = ty + d2[1]; if (!walkable(sx, sy)) return;
        var pth = (sx === me.x && sy === me.y) ? [] : findPath(me.x, me.y, sx, sy, me); if (!pth) return;
        if (!best || pth.length < best.p.length) best = { p: pth, x: sx, y: sy };
      });
      if (!best) { M.toast('물가까지 걸어가서 눌러 주세요'); return; }
      tapMark = { x: tx, y: ty, t: performance.now() };
      goTo(best.x, best.y, function () { me.d = ty < me.y ? 'up' : ty > me.y ? 'down' : tx < me.x ? 'left' : 'right'; M.fishStart(where); });
      return;
    }
    if (!walkable(tx, ty)) { var near = nearestWalkable(tx, ty); if (!near) return; tx = near[0]; ty = near[1]; }
    tapMark = { x: tx, y: ty, t: performance.now() };
    goTo(tx, ty);
  }
  function talkTo(hit) {   // 누른 주민은 멈춰서 기다리고, 토끼가 옆으로 가서 말을 건다
    npcs.forEach(function (n) { if (n.talking === 'wait') n.talking = false; });
    hit.talking = 'wait'; hit.path = [];
    var tgt = hit.t < 1 ? [hit.tx, hit.ty] : [hit.x, hit.y];
    goNear(tgt[0], tgt[1], function () { face(hit); hit.say = null; if (hit.ev) M.rudolphTalk(); else M.V.resident(hit.id); setTimeout(function () { hit.talking = false; }, 1500); });
  }
  function nearestWalkable(x, y) {
    for (var r = 1; r < 4; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) if (walkable(x + dx, y + dy)) return [x + dx, y + dy];
    return null;
  }
  function goTo(x, y, then) {
    var start = me.t < 1 ? [me.tx, me.ty] : [me.x, me.y];
    var p = findPath(start[0], start[1], x, y, me);
    if (!p) { M.toast('거기까지는 갈 수 없어요'); return; }
    me.path = p; me.goal = [x, y]; me.onArrive = then || null; me.riding = canRide() && p.length >= 12;
    if (!p.length && me.t >= 1 && then) { me.onArrive = null; then(); }
  }
  function goNear(x, y, then) {
    var best = null;
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (d) {
      var nx = x + d[0], ny = y + d[1]; if (!walkable(nx, ny)) return;
      var p = (nx === me.x && ny === me.y) ? [] : findPath(me.x, me.y, nx, ny, me); if (!p) return;
      if (!best || p.length < best.p.length) best = { p: p, x: nx, y: ny };
    });
    if (!best) { M.toast('지금은 가까이 갈 수 없어요'); return; }
    goTo(best.x, best.y, then);
  }
  function face(n) { me.d = n.x > me.x ? 'right' : n.x < me.x ? 'left' : n.y > me.y ? 'down' : 'up'; n.d = { right: 'left', left: 'right', up: 'down', down: 'up' }[me.d]; }

  // ---------- 붙이기 ----------
  M.World = {
    mount: function (root) {
      if (build()) { ground = null; npcs = []; fixActors(); } if (ground && M.V && (groundRes !== M.V.residents().length || (M.weather && (groundWx === 'rain') !== (M.weather() === 'rain')))) ground = null;
      if (!ground) { if (!tilesReady) { loadTiles(function () { tilesReady = true; ground = null; drawGround(); }); } drawGround(); }
      decoApply();
      var w = Wst();
      if (!me) { me = mkActor(w.x, w.y, 'me'); me.d = w.d || 'down'; if (!walkable(me.x, me.y)) { me.x = me.px = me.tx = 22; me.y = me.py = me.ty = 24; } }
      syncNpcs();
      // 캐릭터 그림을 미리 불러 둔다 (걷는 방향이 바뀔 때 깜빡이지 않게)
      ['front', 'back', 'side'].forEach(function (v) { [1, 2].forEach(function (k) { img(WI + M.avName(v, k) + '.png'); }); if (M.rideNow && M.rideNow()) img(WI + M.rideName(M.rideNow(), v, 1) + '.png'); npcs.forEach(function (n) { img(WI + 'ch-' + n.id + '-' + v + '.png'); }); });
      var rs = M.V.residents(), nm = M.V.nextMover();
      root.innerHTML = '<div class="village world"><div class="vbar">' + (M.friendVisit ? '<b>🏡 ' + M.esc(M.friendVisit.name) + '의 마을에 놀러 왔어요</b><button class="vbag" id="vHome">🏠 돌아가기</button>' : M.visiting ? '<b>🦝 ' + M.esc(M.Family.mateName()) + '의 마을 방문 중</b><button class="vbag" id="vHome">🏠 돌아가기</button>' : '<b>🏡 ' + M.esc(M.P.petName) + '네 마을</b>' + (M.Social && M.Social.guestCount() ? '<button class="vbag" id="vGuests">👥 손님 ' + M.Social.guestCount() + '</button>' : '')) + (M.weatherInfo ? '<span class="vwx" title="' + M.weatherInfo().name + '">' + M.weatherInfo().em + '</span>' : '') + (function () { var bl = (M.buffList ? M.buffList() : []).map(function (b) { return '<i title="' + b.name + '">' + b.em + b.min + '</i>'; }); if (M.luckLeft && M.luckLeft()) bl.unshift('<i>✨' + Math.ceil(M.luckLeft() / 60000) + '</i>'); return bl.length ? '<span class="vbuffs">' + bl.join('') + '</span>' : ''; })() + '<small>주민 ' + rs.length + '명</small><button class="vbag" id="vFriends">🧑‍🤝‍🧑 친구' + (M.Social && M.Social.active() && M.Social.badge() ? '<b class="nbadge">' + M.Social.badge() + '</b>' : '') + '</button><button class="vbag" id="vMap">🗺️ 지도</button><button class="vbag" id="vBag">🧺 가방</button><button class="helpbtn" id="vHelp" aria-label="도움말">' + M.ic('ic-help') + '</button></div><canvas id="wCanvas" class="wcanvas"></canvas></div>';
      cv = $('wCanvas'); ctx = cv.getContext('2d');
      var fit = function () { var dpr = Math.min(2, window.devicePixelRatio || 1), r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); };
      fit(); window.removeEventListener('resize', M.World._fit); M.World._fit = fit; window.addEventListener('resize', fit);
      cv.addEventListener('click', onTap);
      $('vMap').onclick = minimap;
      cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove, { passive: false });
      cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('pointerleave', onUp);
      freeCam = null;
      mounted = root; lastT = 0;
      if (!raf) raf = requestAnimationFrame(draw);
      if (M.moveInCheck) M.moveInCheck();
      if (M.villageSide) M.villageSide(cv.parentNode);
      if (M.Family && M.Family.myPos) M.Family.myPos(me.x, me.y, me.d);
    },
    goToRudolph: function () { var n = npcs.filter(function (x) { return x.ev; })[0]; if (!n || !me) return false; if (n.asleep) { goTo(RUDY.door.x, RUDY.door.y, function () { me.d = 'up'; M.rudolphShop(); }); return true; } talkTo(n); return true; },
    rudy: function () { return RUDY; },
    goToResident: function (id) { var k = M.V.residents().map(function (c) { return c.id; }).indexOf(id), lot = LOTOBJ[k]; if (!lot) return; goTo(lot.door.x, lot.door.y, function () { M.V.resident(id); }); },
    announce: function () { if (me && mounted && cv && cv.isConnected && M.Family && M.Family.myPos) M.Family.myPos(me.x, me.y, me.d); },
    // 자동 점검용
    state: function () { return { me: me && { x: me.x, y: me.y, moving: me.t < 1 || me.path.length > 0 }, npcs: npcs.map(function (n) { return { id: n.id, x: n.x, y: n.y, out: !n.asleep, home: !!n.inHome }; }) }; },
    tapTile: function (x, y) { onTap({ clientX: cv.getBoundingClientRect().left + x * T - cam.x + T / 2, clientY: cv.getBoundingClientRect().top + y * T - cam.y + T / 2 }); },
    objs: function () { return { ftree: OBJ.filter(function (o) { return o.kind === 'ftree'; }).map(function (o) { return [o.tx, o.ty, o.fk]; }), rock: OBJ.filter(function (o) { return o.kind === 'rock'; }).slice(0, 3).map(function (o) { return [o.tx, o.ty]; }), tree: OBJ.filter(function (o) { return o.kind === 'tree' && o.tx > 2 && o.tx < W - 3 && o.ty > 3; }).slice(0, 3).map(function (o) { return [o.tx, o.ty]; }), daily: daily().map(function (d) { return [d.x, d.y, d.type, d.id]; }), bugs: bugs.length }; },
    decoApply: function () { decoApply(); },
    ghost: function () { return ghost; },
    ghostPlace: function () { return ghostPlace(); },
    ghostMove: function (dx, dy) { if (!ghost) return; if (ghost.mv) ghostMv(ghost.mv, ghost.x + dx, ghost.y + dy); else ghostSet(ghost.id, ghost.x + dx, ghost.y + dy, ghost.s); },
    ghostClear: function () { ghostClear(); },
    ghostScale: function (s) { if (!ghost || !ghost.id) { putS = s; return; } putS = ghost.deco ? putS : s; ghostSet(ghost.id, ghost.x, ghost.y, s); },
    putSize: function () { return putS; },
    sizeMax: function (id) { return sizeMax(M.decoInfo(id)); },
    exStep: EXW, exMax: EXMAX, width: function () { return W; }, baseWidth: W0,
    // 넓힌 땅 쪽으로 화면을 옮겨 보여 준다
    lookEast: function () { if (!cv) return; var r = cv.getBoundingClientRect(); freeCam = { x: Math.max(0, W * T - r.width), y: cam.y }; panned = Date.now(); },
    sel: function () { return sel; },
    selName: function () { if (!sel) return ''; if (sel.d) return ((M.decoInfo(sel.d.id) || {}).name) || '장식'; var e = movOf(sel.key); if (!e) return ''; if (e.k !== undefined) { var c = residentAt(e.k); return c ? c.name + '네 집' : '새 집터'; } return e.name || ''; },
    layDefault: function (key) { if (key.indexOf('b:') === 0) { var n = BUILD.map(function (b) { return 'b:' + b.id; }).indexOf(key); return n >= 0 ? DEF_B[n].slice() : null; } if (key.indexOf('l:') === 0) { var l = DEF_L[+key.slice(2)]; return l ? l.slice() : null; } if (key === 'o:board') return DEF_BOARD.slice(); var o = SCAT.concat(extList()).filter(function (q) { return q.key === key; })[0]; if (o) return [o.tx0, o.ty0]; return DEFPOS[key] ? DEFPOS[key].slice() : null; },
    canMove: function (key, x, y) { return canMove(key, x, y); },
    moveHome: function () { if (!ghost || !ghost.mv) return; var d = this.layDefault(ghost.mv); if (d) ghostMv(ghost.mv, d[0], d[1]); },
    relayout: function () { ghost = null; sel = null; LIFT = null; relayout(); },
    // 고른 장식의 미리보기를 지금 보이는 화면 가운데 근처 빈칸에 띄운다
    ghostNear: function (id) {
      if (!cv || !id) { ghost = null; return; }
      var r = cv.getBoundingClientRect(), cx = Math.floor((cam.x + r.width / 2) / T), cy = Math.floor((cam.y + r.height * 0.42) / T), w = (M.decoInfo(id) || {}).w || 1;
      for (var d = 0; d < 7; d++) for (var yy = cy - d; yy <= cy + d; yy++) for (var xx = cx - d; xx <= cx + d; xx++) {
        if (Math.max(Math.abs(xx - cx), Math.abs(yy - cy)) !== d) continue;
        var ok = true; for (var k = 0; k < w * putS; k++) for (var q = 0; q < putS; q++) if (!decoFree(xx + k, yy + q)) ok = false;
        if (ok && !decoCanPlace(xx, yy, w * putS, putS)) { ghostSet(id, xx, yy, putS); return; }
      }
      ghostSet(id, cx, cy, putS);
    },
    decoObjs: function () { return OBJ.filter(function (o) { return o.deco; }).map(function (o) { return [o.src, o.x, o.y, o.h]; }); },
    decoCanPlace: function (x, y, w, h) { return decoCanPlace(x, y, w || 1, h || 1); },
    movs: function () { return MOV.map(function (e) { return [e.key, e.x, e.y]; }); },
    camNow: function () { return { x: cam.x, y: cam.y, t: T }; },   // 시험용: 지금 시야 위치
    teleport: function (x, y) { me.x = me.px = me.tx = x; me.y = me.py = me.ty = y; me.path = []; },
    setMate: function (m) {
      if (!m) { mate = null; return; }
      if (!built) build();
      if (!mate || Math.abs(mate.x - m.x) + Math.abs(mate.y - m.y) > 30) { mate = mkActor(m.x, m.y, 'mate', 'mate'); }
      else { var p = findPath(mate.t < 1 ? mate.tx : mate.x, mate.t < 1 ? mate.ty : mate.y, m.x, m.y, mate); if (p) mate.path = p; else { mate.x = mate.px = mate.tx = m.x; mate.y = mate.py = mate.ty = m.y; mate.path = []; } }
      mate.stage = m.stage; mate.ch = m.ch || 'rabbit'; mate.name = m.name; mate.av = m.av || ''; mate.riding = !!m.rd; mate.rv = typeof m.rv === 'string' ? m.rv : 'bike'; if (!mate.path.length) mate.d = m.d || mate.d;
    },
    // 친구 마을의 다른 사람: m 이 없으면 지운다. tag 는 이름 앞 표시
    setOther: function (uid, m) {
      if (!m) { delete others[uid]; return; }
      if (!built) build();
      var o = others[uid];
      if (!o || Math.abs(o.x - m.x) + Math.abs(o.y - m.y) > 30) { o = others[uid] = mkActor(m.x, m.y, 'mate', 'mate'); o.uid = uid; }
      else { var pth = findPath(o.t < 1 ? o.tx : o.x, o.t < 1 ? o.ty : o.y, m.x, m.y, o); if (pth) o.path = pth; else { o.x = o.px = o.tx = m.x; o.y = o.py = o.ty = m.y; o.path = []; } }
      o.stage = m.stage || 1; o.ch = typeof m.ch === 'string' && /^[a-z0-9]{2,12}$/.test(m.ch) ? m.ch : 'rabbit'; o.name = String(m.name || '').slice(0, 12); o.tt = String(m.tt || '').slice(0, 12); o.tag = m.tag || '🙂'; o.av = ''; o.riding = !!m.rd; o.rv = typeof m.rv === 'string' ? m.rv : 'bike'; if (!o.path.length) o.d = m.d || o.d;
    },
    clearOthers: function () { others = {}; },
    others: function () { return Object.keys(others); },
    emote: function (who, t, k) { var a = who === 'me' ? me : who === 'mate' ? mate : others[who]; if (!a) return; a.say = { t: t, k: k || '' }; a.sayUntil = performance.now() + 4000; },
    mate: function () { return mate && { x: mate.x, y: mate.y, tx: mate.tx, ty: mate.ty, name: mate.name, say: mate.say }; },
    resetNpcs: function () { npcs = []; if (built && mounted) syncNpcs(); },
    reach: function (gx, gy) { var p = findPath(me.x, me.y, gx, gy); return p ? p.length : -1; },
    lots: function () { return LOTS; },
    doorOf: function (id) { var b = BUILD.filter(function (b) { return b.id === id; })[0]; return b && b.door; },
    T: T
  };
})();
