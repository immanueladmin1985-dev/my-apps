// 루돌프의 겨울 (말씨정원, 12월 1일 ~ 1월 15일).
// 루돌프가 마을 광장 옆에 집을 짓고 지낸다. 선물 배달(듣기)·굴뚝 배달(읽기) 놀이로 🔔 방울을 모으고,
// 루돌프 상점에서 크리스마스 가구·겨울 장식·크리스마스 음식·벽지로 바꾼다.
// 기록: P.rudolf { bell, day, got, gift, food: { id: 개수 }, plays: { 놀이: 날짜 } }
(function () {
  var M = window.M, esc = M.esc, WI = 'img/w/';
  var DAY_MAX = 36;   // 하루에 모을 수 있는 방울
  M.rudolphOpen = function () { var d = M.now(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 15); };
  function R() {
    var r = M.P.rudolf = M.P.rudolf || {};
    if (typeof r.bell !== 'number') r.bell = 0;
    if (!r.food || typeof r.food !== 'object') r.food = {};
    if (!r.plays || typeof r.plays !== 'object') r.plays = {};
    if (r.day !== M.today()) { r.day = M.today(); r.got = 0; }
    return r;
  }
  M.bells = function () { return R().bell; };
  M.bellSpend = function (n) { var r = R(); if (r.bell < n) return false; r.bell -= n; M.save(); return true; };
  // 오늘 모을 수 있는 만큼만 준다. 실제로 준 개수를 돌려준다
  function bellGive(n) { var r = R(), k = Math.max(0, Math.min(n, DAY_MAX - (r.got || 0))); r.bell += k; r.got = (r.got || 0) + k; M.save(); return k; }
  M.bellLeftToday = function () { return Math.max(0, DAY_MAX - (R().got || 0)); };

  // 크리스마스 음식: 토끼에게 주면 친밀도와 배부름이 많이 오른다. [id, 이름, 방울, 친밀도, 배부름]
  var XFOODS = [
    ['roastchicken', '로스트 치킨', 5, 90, 60], ['steak', '스테이크', 5, 85, 55], ['creamsoup', '크림수프', 3, 45, 30], ['xmascake', '크리스마스 케이크', 5, 90, 50], ['gingerbread', '진저브레드 쿠키', 3, 40, 25],
    ['buche', '통나무 케이크', 4, 70, 40], ['cupcake', '컵케이크', 3, 40, 25], ['candymug', '사탕 지팡이 컵', 3, 35, 20], ['cookies', '별 쿠키', 3, 35, 20], ['pie', '크리스마스 파이', 4, 65, 40],
    ['pudding', '크리스마스 푸딩', 4, 60, 35], ['stew', '따뜻한 스튜', 4, 60, 45], ['hotchoco', '핫초코', 3, 35, 20], ['gratin', '그라탱', 4, 60, 45], ['salad', '별 샐러드', 3, 40, 30],
    ['treepizza', '트리 피자', 5, 80, 55], ['pasta', '파스타', 4, 60, 45], ['seafood', '해산물 냄비', 5, 85, 60], ['fondue', '치즈 퐁듀', 4, 65, 40], ['chickenbasket', '치킨 바스켓', 5, 80, 55],
    ['parfait', '아이스크림 파르페', 3, 45, 25], ['mochi', '모찌', 3, 35, 20], ['fruitcake', '과일 케이크', 4, 65, 40], ['mulled', '따뜻한 과일 음료', 3, 35, 20], ['punch', '크리스마스 펀치', 3, 40, 20]
  ].map(function (a) { return { id: a[0], name: a[1], bell: a[2], exp: a[3], full: a[4], img: WI + 'xfood-' + a[0] + '.png' }; });
  M.XFOODS = XFOODS;
  M.xfoodHave = function (id) { return R().food[id] || 0; };
  M.xfoodUse = function (id) { var r = R(); if (!(r.food[id] > 0)) return false; r.food[id]--; M.save(); return true; };

  // ---------- 놀이 보상: 점수 10점마다 방울 1개(한 판 최대 8개), 오늘 처음 하는 놀이는 3개 더 ----------
  function reward(id) {
    return function (g, stars) {
      if (M.friendVisit || !M.rudolphOpen()) return '';
      var r = R(), first = r.plays[id] !== M.today(), n = stars ? Math.min(8, Math.round(g.score / 10)) + (first ? 3 : 0) : 0;
      if (stars) r.plays[id] = M.today();
      var k = n ? bellGive(n) : 0; M.save();
      return '<p class="rudgot center">' + (k ? '🔔 루돌프 방울 +' + k + (first && stars ? ' <small>(오늘 첫 놀이 +3 포함)</small>' : '') : n ? '오늘 모을 수 있는 방울을 다 모았어요. 내일 또 와요!' : '별을 하나 이상 받으면 방울을 받아요') + '</p>';
    };
  }
  var WHO = { name: '루돌프', em: '🦌' }, face = function (h) { return WI + 'ch-rudolph-' + (h ? 'happy' : 'front') + '.png'; };
  M.rudolphGame = function (id) {
    var X = M.MG; if (!X) return;
    var m = id === 'chimney' ? CH : M.xmasGame;
    if (!m) return;
    m.who = WHO; m.face = face; m.after = reward(id);
    X.start(m);
  };

  // ---------- 굴뚝 배달: 위에 뜻이 나오면 그 낱말이 적힌 집 굴뚝을 눌러 선물을 넣는다 ----------
  var CH = { id: 'chimney', cust: 'rudolph', solo: true, icon: '🏠', name: '루돌프 굴뚝 배달', thanks: '굴뚝마다 선물이 쏙쏙! 고마워요!' };
  (function () {
    var X = M.MG; if (!X) return;
    var $ = function (id) { return document.getElementById(id); };
    X.SCENES.chimney = [WI + 'h-rudolph.png', WI + 'ev-gift.png', '오늘 밤 모든 굴뚝에 선물이 들어갔어요!'];
    X.GAMES.chimney = function (g) {
      var pool = X.words(16, function (it) { return !!it.e && it.t.length <= 8; });
      if (pool.length < 4) pool = X.words(16);
      if (!X.need(pool, 4)) return;
      // 집 그림: 빈집(파랑·초록·분홍) + 우리 마을 주민 집. 판마다 다른 집 넷을 고른다
      var homes = ['h-blue', 'h-green', 'h-pink'].concat((M.V ? M.V.residents() : []).map(function (c) { return 'h-' + c.id; }));
      var n = 0, total = 10;
      function round() {
        if (!g.alive || !$('mBody')) return;
        if (n >= total) { X.finish(g, total * 10); return; }
        n++;
        var four = M.shuffle(pool).slice(0, 4), want = four[0], hs = M.shuffle(homes).slice(0, 4); four = M.shuffle(four);
        // 밤하늘 위쪽에서 루돌프 썰매가 천천히 좌우로 오가고, 썰매에 실린 카드에 문제(뜻)를 적는다. 집은 하늘 아래쪽, 낱말은 지붕 위
        $('mBody').innerHTML = '<div class="rcwrap"><div class="rcsky"><div class="rcfly"><img class="rcsled" id="rcS" src="' + WI + 'ev-rudolph-sled.png" alt=""><div class="rccard"><small>' + n + ' / ' + total + '</small><span class="rcqm">' + (want.e ? '<span class="rcqe">' + want.e + '</span>' : '') + '<b>' + esc(want.k) + '</b></span></div></div>' +
          '<p class="rchint">썰매에 적힌 뜻의 낱말을 찾아 그 집 굴뚝에 선물을 넣어요</p>' +
          '<div class="rchouses">' + four.map(function (it, i) { return '<button class="rchouse" data-i="' + i + '"><span class="rcsign">' + X.wordHtml(it) + '</span><img class="rchimg" src="' + WI + hs[i] + '.png" alt=""><i class="rcchim"></i></button>'; }).join('') + '</div></div></div>';
        Array.prototype.forEach.call(document.querySelectorAll('.rchouse'), function (b) {
          b.onclick = function () {
            if (!g.alive || b.disabled) return;
            if (four[+b.dataset.i] === want) {
              Array.prototype.forEach.call(document.querySelectorAll('.rchouse'), function (x) { x.disabled = true; });
              X.setScore(g, g.score + 10); M.sfx('ok'); M.say(want.say, want.lang); b.classList.add('got');
              X.fly($('rcS'), WI + 'ev-gift.png', b.querySelector('.rcchim'), { size: 46, ms: 650, spin: 30, end: 0.5, done: function () { X.fxAt(b, 'sparkle'); } });
              setTimeout(round, 1200);
            } else { b.disabled = true; b.classList.add('miss'); M.sfx('bad'); X.setScore(g, g.score - 2); }
          };
        });
      }
      round(); X.timeBar(g, 90, function () { X.finish(g, total * 10); });
    };
  })();

  // ---------- 루돌프 상점 ----------
  var GREET = { ja: ['メリークリスマス！', '메리 크리스마스!'], zh: ['圣诞快乐！', '메리 크리스마스!'], en: ['Merry Christmas!', '메리 크리스마스!'], ne: window.NE2('xmas') };
  function greet() { return GREET[M.P.lang] || ['메리 크리스마스!', '']; }
  var tab = 'furn';
  function furnList() { return (M.FURN || []).filter(function (f) { return f.bell; }); }
  function wallInfo() { return M.xmasWall ? M.xmasWall() : null; }
  M.rudolphShop = function (t) {
    if (t) tab = t;
    var r = R();
    if (!M.rudolphOpen()) { M.toast('루돌프는 12월 1일부터 1월 15일까지 마을에 와요'); return; }
    var d = M.modal('<div class="rudhead"></div><div class="tabs rudtabs"></div><div class="rudgrid"></div>', { page: true, cls: 'rudpage' });
    function card(img, name, cost, have, key, sub) {
      var can = !have && r.bell >= cost;
      return '<div class="rudcard' + (have ? ' own' : '') + '"><img src="' + img + '" alt=""><b>' + esc(name) + '</b>' + (sub ? '<small>' + sub + '</small>' : '') +
        (have && key.indexOf('food') !== 0 ? '<span class="rudown">✔ 받았어요</span>' : '<button class="btn' + (can ? ' primary' : '') + '" data-rudbuy="' + key + '"' + (r.bell >= cost ? '' : ' disabled') + '>🔔 ' + cost + '</button>') + '</div>';
    }
    function paint() {
      var g = greet(), gift = r.gift !== M.today();
      d.querySelector('.rudhead').innerHTML = '<img class="rudme" src="' + WI + 'ch-rudolph-' + (gift ? 'jump' : 'happy') + '.png" alt=""><div class="gbub rudsay"><button class="rudvoice" data-rudsay><b class="lang-' + M.P.lang + '">' + esc(g[0]) + '</b></button><small>' + esc(g[1]) + ' 루돌프예요. 선물 배달을 도와주면 방울을 드려요!</small></div>' +
        '<div class="rudbar"><span class="rudbell">🔔 <b>' + r.bell + '</b> 방울</span><small>오늘 더 모을 수 있는 방울 ' + M.bellLeftToday() + '개</small>' + (gift ? '<button class="btn primary" data-rudgift>🎁 오늘의 방울 받기</button>' : '') + '</div>' +
        '<div class="rudgames"><button class="btn" data-rudplay="xmas">🎁 선물 배달<small>듣고 고르기' + (r.plays.xmas === M.today() ? ' ✔' : '') + '</small></button><button class="btn" data-rudplay="chimney">🏠 굴뚝 배달<small>읽고 고르기' + (r.plays.chimney === M.today() ? ' ✔' : '') + '</small></button></div>';
      d.querySelector('.rudtabs').innerHTML = [['furn', '🛋️ 가구'], ['deco', '⛄ 마을 장식'], ['food', '🍗 음식'], ['wall', '🖼️ 벽지']].map(function (t) { return '<button data-rudt="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
      var h = '', room = M.P.room || { owned: {} };
      if (tab === 'furn') h = '<p class="hint rudfull">받은 가구는 집 › 꾸미기 › 🎄 크리스마스에서 꺼내 놓아요.</p>' + furnList().map(function (f) { return card('img/furn-' + f.id + '.png', f.name, f.bell, !!(room.owned && room.owned[f.id]), 'furn:' + f.id); }).join('');
      else if (tab === 'deco') h = '<p class="hint rudfull">받은 장식은 마을 꾸미기(🪑)에서 마을에 놓아요. 몇 개든 더 받을 수 있어요.</p>' + (M.decoBellList ? M.decoBellList() : []).map(function (x) { var hv = M.decoOwned(x.id); return card(WI + x.id + '.png', x.name, x.bell, false, 'deco:' + x.id, hv ? '가진 것 ' + hv + '개' : ''); }).join('');
      else if (tab === 'food') h = '<p class="hint rudfull">집에서 토끼에게 먹이를 줄 때 고를 수 있어요. 친밀도가 많이 올라요.</p>' + XFOODS.map(function (f) { var hv = r.food[f.id] || 0; return card(f.img, f.name, f.bell, false, 'food:' + f.id, '친밀도 +' + f.exp + (hv ? ' · 가진 것 ' + hv + '개' : '')); }).join('');
      else { var w = wallInfo(); h = w ? '<p class="hint rudfull">받은 벽지는 집 › 꾸미기 › 벽지에서 골라요.</p>' + card(w.src, w.name, w.bell, !!(room.walls && room.walls[w.id]), 'wall:' + w.id) : ''; }
      d.querySelector('.rudgrid').innerHTML = h;
    }
    paint();
    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-rudt]'); if (t) { tab = t.dataset.rudt; paint(); return; }
      if (e.target.closest('[data-rudsay]')) { M.say(greet()[0], M.P.lang); return; }
      if (e.target.closest('[data-rudgift]')) { r.gift = M.today(); var k = bellGive(3); M.sfx('coin'); M.toast(k ? '🔔 방울 ' + k + '개를 받았어요' : '오늘 모을 수 있는 방울을 다 모았어요'); paint(); return; }
      var p = e.target.closest('[data-rudplay]'); if (p) { d.close(); M.rudolphGame(p.dataset.rudplay); return; }
      var b = e.target.closest('[data-rudbuy]'); if (!b) return;
      var kv = b.dataset.rudbuy.split(':'), kind = kv[0], id = kv[1], cost = 0, name = '';
      if (kind === 'furn') { var f = furnList().filter(function (x) { return x.id === id; })[0]; if (!f) return; cost = f.bell; name = f.name; }
      else if (kind === 'deco') { var x = M.decoInfo(id); if (!x) return; cost = x.bell; name = x.name; }
      else if (kind === 'food') { var fd = XFOODS.filter(function (x2) { return x2.id === id; })[0]; if (!fd) return; cost = fd.bell; name = fd.name; }
      else { var w = wallInfo(); if (!w) return; cost = w.bell; name = w.name; }
      if (!M.bellSpend(cost)) { M.toast('방울이 모자라요. 선물 배달·굴뚝 배달로 모아요'); return; }
      var P = M.P;
      if (kind === 'furn') { P.room.owned = P.room.owned || {}; P.room.owned[id] = true; }
      else if (kind === 'deco') M.decoGive(id, 1);
      else if (kind === 'food') R().food[id] = (R().food[id] || 0) + 1;
      else { P.room.walls = P.room.walls || {}; P.room.walls[id] = true; }
      M.save(); M.sfx('win'); M.toast('🎁 ' + M.j(name, '을', '를') + ' 받았어요!');
      paint();
    });
  };
  // 마을에서 루돌프를 누르면: 하루 처음에는 인사, 그다음은 상점
  M.rudolphTalk = function () { M.rudolphShop(); };
  M.rudolphBadge = function () { var r = R(); return r.gift !== M.today() || r.plays.xmas !== M.today() || r.plays.chimney !== M.today(); };
  M.rudolphTest = { R: R, bellGive: bellGive, XFOODS: XFOODS, DAY_MAX: DAY_MAX };
})();
