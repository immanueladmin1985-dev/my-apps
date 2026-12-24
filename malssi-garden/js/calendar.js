// 행사 달력 (말씨정원). 계절 배경·마을 장식·계절 행사 놀이·루돌프의 겨울이 언제부터 언제까지인지 여기 한 곳에서 정한다.
// world.js(계절 배경), season.js(마을 장식), festival.js(행사 놀이), rudolph.js(루돌프)가 모두 이 표를 읽고,
// 광장 게시판의 "행사 공지"와 "1년 행사표"도 같은 표로 그린다. 날짜는 [월, 일]이고 끝날도 포함한다.
// 2월 29일처럼 그 해에 없는 날은 그달의 마지막 날로 본다.
(function () {
  var M = window.M, esc = M.esc;
  var EV = [
    { id: 'spring', kind: 'bg', icon: '🌸', name: '봄 마을', from: [3, 1], to: [5, 31], what: '꽃잎이 깔리고 벚꽃이 펴요' },
    { id: 'summer', kind: 'bg', icon: '☀️', name: '여름 마을', from: [6, 1], to: [8, 31], what: '푸른 여름 나무가 자라요' },
    { id: 'autumn', kind: 'bg', icon: '🍁', name: '가을 마을', from: [9, 1], to: [11, 30], what: '단풍이 들고 낙엽이 깔려요' },
    { id: 'winter', kind: 'bg', icon: '❄️', name: '겨울 마을', from: [12, 1], to: [2, 29], what: '나무와 땅에 눈이 덮여요' },
    { id: 'harvest', kind: 'deco', icon: '🎃', name: '가을 수확제', from: [9, 1], to: [11, 30], what: '허수아비·호박 장식, 누르면 계절 인사' },
    { id: 'xmasdeco', kind: 'deco', icon: '🎄', name: '크리스마스 장식', from: [12, 1], to: [12, 31], what: '트리·선물·눈사람 장식, 누르면 계절 인사' },
    { id: 'newyear', kind: 'deco', icon: '🧧', name: '새해 장식', from: [1, 1], to: [2, 29], what: '연·복주머니 장식, 누르면 새해 인사' },
    { id: 'rudolph', kind: 'event', icon: '🦌', name: '루돌프의 겨울', from: [12, 1], to: [1, 15], what: '선물 배달·굴뚝 배달 놀이와 방울 상점' },
    { id: 'sebae', kind: 'fest', icon: '🧧', name: '세배와 복주머니', from: [1, 1], to: [2, 29], what: '세배 놀이' },
    { id: 'kite', kind: 'fest', icon: '🪁', name: '설날 연날리기', from: [1, 1], to: [2, 29], what: '연날리기 놀이' },
    { id: 'blossom', kind: 'fest', icon: '🌸', name: '봄 꽃놀이 사진', from: [3, 1], to: [4, 30], what: '꽃놀이 사진 놀이' },
    { id: 'treasure', kind: 'fest', icon: '🎁', name: '어린이날 보물찾기', from: [5, 1], to: [5, 31], what: '보물찾기 놀이' },
    { id: 'rainbow', kind: 'fest', icon: '🌈', name: '비와 무지개', from: [6, 1], to: [7, 31], what: '무지개 놀이' },
    { id: 'fireworks', kind: 'fest', icon: '🎆', name: '여름 불꽃놀이', from: [8, 1], to: [8, 31], what: '불꽃놀이 놀이' },
    { id: 'firefly', kind: 'fest', icon: '✨', name: '반딧불 단어잡기', from: [8, 1], to: [8, 31], what: '반딧불 놀이' },
    { id: 'songpyeon', kind: 'fest', icon: '🌕', name: '추석 송편 빚기', from: [9, 1], to: [9, 30], what: '송편 빚기 놀이' },
    { id: 'flowershow', kind: 'fest', icon: '🏵️', name: '화분 품평회', from: [10, 1], to: [11, 30], what: '화분 품평회 놀이' }
  ];
  var WEEK = [
    { icon: '🎣', name: '낚시 대회', days: [6], what: '가장 큰 물고기를 겨뤄요' },
    { icon: '🪲', name: '곤충 대회', days: [0], what: '곤충 점수를 모아요' },
    { icon: '⛏️', name: '광산 보물 축제', days: [6, 0], what: '광산에서 귀한 것이 2배' }
  ];
  var KIND = { bg: '계절 배경', deco: '마을 장식', event: '특별 행사', fest: '행사 놀이' };
  var byId = {}; EV.forEach(function (e) { byId[e.id] = e; });

  function dim(y, m) { return new Date(y, m, 0).getDate(); }   // m: 1~12
  function mkDate(y, md) { return new Date(y, md[0] - 1, Math.min(md[1], dim(y, md[0]))); }
  function day0(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function wraps(e) { return e.from[0] * 100 + e.from[1] > e.to[0] * 100 + e.to[1]; }
  // d 가 들어 있는 행사 기간 [시작, 끝] (없으면 null)
  function span(e, d) {
    var y = d.getFullYear(), t = day0(d);
    var tries = wraps(e) ? [[y - 1, y], [y, y + 1]] : [[y, y]];
    for (var i = 0; i < tries.length; i++) {
      var s = mkDate(tries[i][0], e.from), f = mkDate(tries[i][1], e.to);
      if (t >= s && t <= f) return [s, f];
    }
    return null;
  }
  // d 다음에 처음 시작하는 기간 [시작, 끝]
  function nextSpan(e, d) {
    var t = day0(d);
    for (var y = t.getFullYear(); y <= t.getFullYear() + 1; y++) {
      var s = mkDate(y, e.from); if (s > t) return [s, mkDate(wraps(e) ? y + 1 : y, e.to)];
    }
    return null;
  }
  function daysBetween(a, b) { return Math.round((day0(b) - day0(a)) / 86400000); }
  function md(d) { return (d.getMonth() + 1) + '.' + d.getDate(); }

  M.CAL = EV;
  M.calOn = function (id) { var e = byId[id]; return !!(e && span(e, M.now())); };
  M.calInfo = function (id) { return byId[id] || null; };
  // 지금 열린 것 (배경은 빼고 행사·장식·놀이만). 남은 날이 적은 것부터
  M.calNow = function (withBg) {
    var now = M.now();
    return EV.filter(function (e) { return withBg || e.kind !== 'bg'; }).map(function (e) { var s = span(e, now); return s ? { e: e, from: s[0], to: s[1], left: daysBetween(now, s[1]) } : null; })
      .filter(Boolean).sort(function (a, b) { return a.left - b.left; });
  };
  // 다음에 시작하는 행사 (지금 열린 것은 뺀다). 가장 가까운 시작일의 것들
  M.calNext = function () {
    var now = M.now(), open = {}; M.calNow().forEach(function (x) { open[x.e.id] = 1; });
    var list = EV.filter(function (e) { return e.kind !== 'bg' && !open[e.id]; }).map(function (e) { var s = nextSpan(e, now); return s ? { e: e, from: s[0], to: s[1], wait: daysBetween(now, s[0]) } : null; }).filter(Boolean);
    if (!list.length) return [];
    var min = Math.min.apply(null, list.map(function (x) { return x.wait; }));
    return list.filter(function (x) { return x.wait === min; });
  };
  M.calWeek = function () { var w = M.now().getDay(); return WEEK.map(function (x) { return { x: x, today: x.days.indexOf(w) >= 0 }; }); };
  function key(x) { return x.e.id + ':' + x.from.getFullYear() + '-' + (x.from.getMonth() + 1) + '-' + x.from.getDate(); }
  function ui() { M.P.ui = M.P.ui || {}; return M.P.ui; }
  function seenMap(k) { var u = ui(); if (!u[k] || typeof u[k] !== 'object') u[k] = {}; return u[k]; }
  // 게시판 ❗: 아직 게시판에서 못 본 새 행사가 있는지
  M.calBoardNew = function () { var s = seenMap('calBoard'); return M.calNow().some(function (x) { return !s[key(x)]; }); };
  function markBoard() { var s = seenMap('calBoard'), now = {}; M.calNow().forEach(function (x) { now[key(x)] = 1; }); Object.keys(s).forEach(function (k) { if (!now[k]) delete s[k]; }); Object.keys(now).forEach(function (k) { s[k] = 1; }); M.save(); }

  function leftTxt(n) { return n <= 0 ? '오늘까지' : n + '일 남음'; }
  function waitTxt(n) { return n === 1 ? '내일 시작' : n + '일 뒤 시작'; }
  function card(x, tail) {
    return '<div class="calc"><span class="calic">' + x.e.icon + '</span><span class="calb"><b>' + esc(x.e.name) + '</b><small>' + esc(x.e.what) + '</small></span>' +
      '<span class="calr"><em>' + md(x.from) + ' ~ ' + md(x.to) + '</em><i>' + tail + '</i></span></div>';
  }
  // 광장 게시판 맨 위에 넣는 "행사 공지" (보면 ❗를 지운다)
  M.calBoardHtml = function () {
    var now = M.calNow(), nx = M.calNext(), wk = M.calWeek().filter(function (w) { return w.today; });
    var h = '<h4>📌 행사 공지</h4>';
    h += now.length ? '<div class="calsub">지금 열린 행사</div>' + now.map(function (x) { return card(x, leftTxt(x.left)); }).join('') : '<p class="hint">지금은 열린 행사가 없어요.</p>';
    if (nx.length) h += '<div class="calsub">다음 행사</div>' + nx.map(function (x) { return card(x, waitTxt(x.wait)); }).join('');
    if (wk.length) h += '<div class="calsub">오늘의 주말 행사</div>' + wk.map(function (w) { return '<div class="calc"><span class="calic">' + w.x.icon + '</span><span class="calb"><b>' + esc(w.x.name) + '</b><small>' + esc(w.x.what) + '</small></span><span class="calr"><i>오늘</i></span></div>'; }).join('');
    h += '<button class="btn wide" data-calyear>🗓️ 1년 행사표</button>';
    setTimeout(markBoard, 0);
    return h;
  };
  // 1년 행사표: 종류마다 기간을 모아 보여 준다
  M.calYear = function () {
    var now = {}; M.calNow(true).forEach(function (x) { now[x.e.id] = 1; });
    var y = M.now().getFullYear(), row = function (e) {
      var s = mkDate(y, e.from), f = mkDate(wraps(e) ? y + 1 : y, e.to);
      return '<div class="calc' + (now[e.id] ? ' on' : '') + '"><span class="calic">' + e.icon + '</span><span class="calb"><b>' + esc(e.name) + '</b><small>' + esc(e.what) + '</small></span><span class="calr"><em>' + md(s) + ' ~ ' + md(f) + '</em>' + (now[e.id] ? '<i>지금</i>' : '') + '</span></div>';
    };
    var h = '<h3>🗓️ 1년 행사표</h3><div class="helpbody">';
    ['event', 'fest', 'deco', 'bg'].forEach(function (k) { h += '<div class="calsub">' + KIND[k] + '</div>' + EV.filter(function (e) { return e.kind === k; }).map(row).join(''); });
    h += '<div class="calsub">주말</div>' + WEEK.map(function (w) { return '<div class="calc"><span class="calic">' + w.icon + '</span><span class="calb"><b>' + esc(w.name) + '</b><small>' + esc(w.what) + '</small></span><span class="calr"><em>' + w.days.map(function (d) { return '일월화수목금토'.charAt(d); }).join('·') + '요일</em></span></div>'; }).join('');
    h += '</div><button class="btn primary wide" data-close>닫기</button>';
    M.modal(h, { cls: 'bagsheet' });
  };
  // 마을에 들어왔을 때: 아직 알려 드리지 않은 새 행사가 열렸으면 한 번만 알려 준다
  M.calPopup = function () {
    if (!M.P || !M.P.started || M.visiting || M.friendVisit) return;
    var s = seenMap('calPop'), fresh = M.calNow().filter(function (x) { return !s[key(x)]; });
    var now = {}; M.calNow().forEach(function (x) { now[key(x)] = 1; }); Object.keys(s).forEach(function (k) { if (!now[k]) delete s[k]; });
    if (!fresh.length) return;
    fresh.forEach(function (x) { s[key(x)] = 1; }); M.save();
    var d = M.modal('<div class="center"><div class="tbig">' + fresh[0].e.icon + '</div><h3>새 행사가 열렸어요</h3></div>' + fresh.map(function (x) { return card(x, leftTxt(x.left)); }).join('') +
      '<p class="hint">기간은 광장 게시판의 행사 공지에서 언제든 볼 수 있어요.</p><button class="btn wide" data-calyear>🗓️ 1년 행사표</button><button class="btn primary wide" data-close>알겠어요</button>');
    d.addEventListener('click', function (e) { if (e.target.closest('[data-calyear]')) d.close(); });
  };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-calyear]'); if (b) M.calYear(); });
})();
