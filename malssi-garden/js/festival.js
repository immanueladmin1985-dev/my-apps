// 계절 행사 (말씨정원): 설날 연날리기·세배와 복주머니(1~2월), 봄 꽃놀이 사진(3~4월), 어린이날 보물찾기(5월), 비와 무지개(6~7월),
// 여름 불꽃놀이·반딧불(8월), 추석 송편(9월), 화분 품평회(10~11월). 크리스마스(12월)는 xmas.js.
// 행사 기간에만 마을 오른쪽에 단추가 생기고, 하루 한 번 끝까지 하면 ✔가 붙는다 (P.fest[id] = 날짜).
(function () {
  var M = window.M, X = M.MG; if (!X) return;
  var esc = X.esc, $ = function (id) { return document.getElementById(id); }, WI = 'img/w/';
  function alive(g) { return g.alive && $('mBody'); }
  function bounce(el, cls) { if (!el) return; el.classList.remove('hop', 'nope'); void el.offsetWidth; el.classList.add(cls); }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  function residents() { var rs = (M.V ? M.V.residents() : []).map(function (c) { return c.id; }); return rs.length >= 3 ? rs : ['bear', 'squirrel', 'chick', 'panda', 'fox', 'cat']; }
  function done(id) { M.P.fest = M.P.fest || {}; M.P.fest[id] = M.today(); M.save(); }

  var FEST = [
    { id: 'sebae', months: [0, 1], chip: '세배', img: 'ev-pouch.png', m: { id: 'sebae', cust: 'bear', solo: true, icon: '🧧', name: '세배와 복주머니', thanks: '새해 복 많이 받으세요! 복주머니가 복으로 가득 찼어요.', after: sebaeAfter } },
    { id: 'kite', months: [0, 1], chip: '연날리기', img: 'ev-kite.png', m: { id: 'kite', cust: 'squirrel', solo: true, icon: '🪁', name: '설날 연날리기', thanks: '새해 복 많이 받으세요! 연이 구름 위까지 날았어요.' } },
    { id: 'blossom', months: [2, 3], chip: '꽃놀이', img: 'it-flowers.png', m: { id: 'blossom', cust: 'chick', solo: true, icon: '🌸', name: '봄 꽃놀이 사진', thanks: '사진첩이 꽃잎과 웃음으로 가득해요!' } },
    { id: 'treasure', months: [4], chip: '보물찾기', img: 'dg-chest.png', m: { id: 'treasure', cust: 'chick', solo: true, icon: '🎁', name: '어린이날 보물찾기', thanks: '보물 상자를 다 찾았어요! 어린이날 축하해요.', after: function (g, st) { return evGift('treasure', st, '', '', 'dg-chestopen.png'); } } },
    { id: 'rainbow', months: [5, 6], chip: '무지개', img: 'wx-rainbow.png', m: { id: 'rainbow', cust: 'duck', solo: true, icon: '🌈', name: '비와 무지개', thanks: '비가 그치고 커다란 무지개가 떴어요!', after: function (g, st) { return evGift('rainbow', st, '', '', 'wx-rainbow.png'); } } },
    { id: 'fireworks', months: [7], chip: '불꽃놀이', img: 'fx-burst.png', m: { id: 'fireworks', cust: 'fox', solo: true, icon: '🎆', name: '여름 불꽃놀이', thanks: '펑! 펑! 올해 불꽃놀이도 정말 예뻤어요.' } },
    { id: 'firefly', months: [7], chip: '반딧불', img: 'bug-firefly.png', m: { id: 'firefly', cust: 'owl', solo: true, icon: '✨', name: '반딧불 단어잡기', thanks: '병 안이 반딧불이로 반짝반짝해요!', after: function (g, st) { return evGift('firefly', st, 'dc-fireflypost', '반딧불이 병 기둥', 'bug-firefly.png'); } } },
    { id: 'songpyeon', months: [8], chip: '송편', img: 'ev-songpyeon.png', m: { id: 'songpyeon', cust: 'bear', solo: true, icon: '🌕', name: '추석 송편 빚기', thanks: '쟁반 가득 송편을 빚었어요! 보름달처럼 넉넉한 추석 보내요.', after: function (g, st) { return evGift('songpyeon', st, 'dc-moonlamp', '달 가로등', 'dc-moonlamp.png'); } } },
    { id: 'flowershow', months: [9, 10], chip: '품평회', img: 'plant-rose-5.png', m: { id: 'flowershow', cust: 'owl', solo: true, icon: '🏵️', name: '화분 품평회', thanks: '심사가 모두 끝났어요. 화분들이 정말 훌륭했어요!', after: function (g, st) { var t = trophyOf(g); return evGift('flowershow', st, t[0], t[1], t[0] + '.png'); } } }
  ];
  // 지금 열린 행사들 (설날처럼 한 달에 두 개가 열릴 수도 있다)
  M.festList = function () { return FEST.filter(function (f) { return M.calOn(f.id); }); };   // 기간은 calendar.js 에서 정한다 (months 는 참고용)
  M.festNow = function () { return M.festList()[0] || null; };
  M.festDone = function (id) { return ((M.P.fest || {})[id] || '') === M.today(); };
  M.festStart = function (id) { var l = M.festList(), f = l.filter(function (x) { return x.id === id; })[0] || l[0]; if (!f) { M.toast('지금은 열린 행사가 없어요'); return; } X.start(f.m); };
  M.festChip = function () { return M.festList().map(function (f) { return '<button class="wsb chip fest" data-wfest="' + f.id + '"><img src="' + WI + f.img + '" alt=""><span>' + f.chip + (M.festDone(f.id) ? ' ✔' : '') + '</span></button>'; }).join(''); };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-wfest]'); if (b) M.festStart(b.dataset.wfest); });

  X.SCENES.sebae = [WI + 'ch-bear-happy.png', WI + 'ev-pouch.png', '세배를 마쳤어요! 새해 복 많이 받으세요!'];
  X.SCENES.kite = [WI + 'ev-kite.png', WI + 'ev-pouch.png', '연이 하늘 높이 날았어요! 새해 복 많이 받으세요!'];
  X.SCENES.blossom = [WI + 'ch-chick-happy.png', WI + 'it-flowers.png', '꽃놀이 사진첩을 다 채웠어요!'];
  X.SCENES.fireworks = [WI + 'ch-fox-happy.png', WI + 'fx-burst.png', '밤하늘에 불꽃이 활짝 피었어요!'];
  X.SCENES.treasure = [WI + 'ch-chick-happy.png', WI + 'dg-chestopen.png', '숨은 보물을 모두 찾았어요!'];
  X.SCENES.rainbow = [WI + 'ch-duck-happy.png', WI + 'wx-rainbow.png', '비가 그치고 무지개가 떴어요!'];
  X.SCENES.firefly = [WI + 'ch-owl-happy.png', WI + 'dc-fireflypost.png', '반딧불이 병이 환하게 빛나요!'];
  X.SCENES.songpyeon = [WI + 'ch-bear-happy.png', WI + 'ev-songpyeon.png', '보름달 아래 송편을 다 빚었어요!'];
  X.SCENES.flowershow = [WI + 'ch-owl-happy.png', WI + 'plant-rose-5.png', '품평회가 멋지게 끝났어요!'];

  // ---------- 설날 · 세배와 복주머니 ----------
  // 주민이 새해 인사말이나 설날 낱말을 말하면, 그 뜻이 적힌 복주머니를 고른다. 맞히면 복주머니가 열려 복이 쌓인다.
  // 하루 처음 별을 받으면 복주머니 선물(장식 하나 + 코인)을 준다. 장식은 복주머니 → 설날 연 차례로, 다 모으면 코인만.
  var NY = {
    ja: [['明けましておめでとうございます', 'あけましておめでとうございます', '새해 축하합니다'], ['今年もよろしくお願いします', 'ことしもよろしくおねがいします', '올해도 잘 부탁합니다'], ['お年玉', 'おとしだま', '세뱃돈'], ['お餅', 'おもち', '떡'], ['お正月', 'おしょうがつ', '설(정월)'], ['年賀状', 'ねんがじょう', '연하장'], ['初詣', 'はつもうで', '새해 첫 참배'], ['おせち料理', 'おせちりょうり', '설 명절 음식']],
    zh: [['新年快乐', 'xīnnián kuàilè', '새해 축하해요'], ['恭喜发财', 'gōngxǐ fācái', '부자 되세요'], ['万事如意', 'wànshì rúyì', '모든 일이 뜻대로 되길'], ['身体健康', 'shēntǐ jiànkāng', '건강하세요'], ['红包', 'hóngbāo', '세뱃돈 봉투'], ['饺子', 'jiǎozi', '만두'], ['春节', 'Chūnjié', '설날(춘절)'], ['拜年', 'bàinián', '세배하다']],
    en: [['Happy New Year!', '', '새해 복 많이 받으세요'], ['Best wishes!', '', '행운을 빌어요'], ['Have a great year!', '', '멋진 한 해 보내세요'], ['Stay healthy!', '', '건강하세요'], ['lucky money', '', '세뱃돈'], ['rice cake soup', '', '떡국'], ['bow', '', '절하다'], ['New Year\'s Day', '', '새해 첫날']],
    kor: [['새해 복 많이 받으세요', '', '어른께 드리는 새해 인사'], ['건강하세요', '', '아프지 말라는 인사'], ['세배', '', '설날에 어른께 하는 큰절'], ['세뱃돈', '', '세배하고 받는 돈'], ['떡국', '', '설날 아침에 먹는 음식'], ['한복', '', '설날에 입는 우리 옷'], ['윷놀이', '', '윷을 던지며 하는 놀이'], ['복주머니', '', '복을 담는 작은 주머니']]
  };
  NY.ken = NY.en;
  function nyPool() {
    var L = M.P.lang;
    if (L === 'math') return [[1, 1], [2, 2], [3, 1], [1, 3], [4, 1], [5, 1], [2, 4], [1, 2]].map(function (x) { return { t: '💵 1000원 ' + x[0] + '장 + 🪙 500원 ' + x[1] + '개', r: '', k: M.fmt(x[0] * 1000 + x[1] * 500) + '원', say: '', lang: 'math', math: 1 }; });
    var list = L === 'ne' ? (window.NE || {}).sebae : NY[L];   // 네팔어 인사는 data-ne.js 에 있다
    if (!list) return X.words(16);
    return list.map(function (x) { return { t: x[0], r: x[1], k: x[2], say: L === 'ja' ? x[1] : x[0], lang: L }; });
  }
  var NYDECO = ['ev-pouch', 'ev-kite'];
  function sebaeAfter(g, stars) {
    M.P.fest = M.P.fest || {};
    if (!stars || M.P.fest.sebaeGift === M.today()) return '';
    M.P.fest.sebaeGift = M.today();
    var own = M.P.fest.sebaeDeco = M.P.fest.sebaeDeco || {}, next = NYDECO.filter(function (id) { return !own[id]; })[0], coins = 30 + stars * 10;
    if (next && M.decoGive) { own[next] = 1; M.decoGive(next, 1); }
    M.give({ coins: coins }); M.save();
    var nm = { 'ev-pouch': '복주머니', 'ev-kite': '설날 연' };
    return '<div class="gsbgift"><img src="' + WI + 'ev-pouch.png" alt=""><p><b>🧧 오늘의 복주머니 선물</b><br><img class="inl" src="img/coin.png" alt=""> 코인 ' + coins + (next ? '<br>🪑 ' + nm[next] + ' 장식 (장식 상자에 넣었어요)' : '') + '</p></div>';
  }
  X.GAMES.sebae = function (g) {
    var pool = nyPool(); if (!X.need(pool, 3)) return;
    var rs = residents(), n = 0, total = 6, opened = 0;
    function round() {
      if (!alive(g)) return;
      if (n >= total) { done('sebae'); X.finish(g, total * 12); return; }
      n++; var who = rs[(n * 3) % rs.length], three = M.shuffle(pool).slice(0, 3), want = three[0], tries = 0; three = M.shuffle(three);
      $('mBody').innerHTML = '<div class="gsebae"><div class="gsbroom"><span class="gsbbows">' + new Array(opened + 1).join('🧧') + '</span><img class="gnpc gsbnpc" id="sN" src="' + WI + 'ch-' + who + '-front.png" alt="">' +
        '<button class="gbub" id="sQ"><small>' + n + ' / ' + total + (want.math ? ' · 세뱃돈은 모두 얼마일까요?' : ' · 눌러서 다시 듣기') + '</small>' + (want.math ? '<b class="w3">' + esc(want.t) + '</b>' : '<span class="wtag">' + X.wordHtml(want) + '</span>') + '</button></div>' +
        '<div class="gpouches">' + three.map(function (it, i) { return '<button class="gpouch" data-i="' + i + '"><img src="' + WI + 'ev-pouch.png" alt=""><b>' + esc(it.k) + '</b></button>'; }).join('') + '</div></div>';
      var say = function () { if (want.say) M.say(want.say, want.lang, false, false, 'c:' + who); bounce($('sN'), 'hop'); };
      $('sQ').onclick = say; setTimeout(function () { if (alive(g)) say(); }, 300);
      each('.gpouch', function (b) {
        b.onclick = function () {
          if (!alive(g) || b.disabled) return;
          if (three[+b.dataset.i] === want) {
            each('.gpouch', function (x) { x.disabled = true; }); b.classList.add('ok', 'open');
            X.setScore(g, g.score + (tries ? 6 : 12)); M.sfx('coin'); opened++;
            var npc = $('sN'); if (npc) { npc.src = WI + 'ch-' + who + '-happy.png'; bounce(npc, 'hop'); }
            X.fly(b.querySelector('img'), WI + 'ev-pouch.png', npc, { size: 48, ms: 550, spin: 25, end: 0.5 });
            setTimeout(round, 1300);
          } else { tries++; b.disabled = true; b.classList.add('miss'); M.sfx('bad'); bounce($('sN'), 'nope'); }
        };
      });
    }
    round(); X.timeBar(g, 90, function () { X.finish(g, total * 12); });
  };

  // ---------- 설날 · 연날리기 ----------
  // 낱말을 듣고 뜻이 적힌 복주머니를 고르면 연이 한 칸씩 높이 오른다 (8번이면 구름 위)
  X.GAMES.kite = function (g) {
    var pool = X.words(16); if (!X.need(pool, 3)) return;
    var n = 0, total = 8, h = 0;
    function draw() { var k = $('kKite'); if (k) k.style.bottom = (8 + h * 10) + '%'; var l = $('kLine'); if (l) l.style.height = (8 + h * 10) + '%'; }
    function round() {
      if (!alive(g)) return;
      if (n >= total) { done('kite'); X.finish(g, total * 12); return; }
      n++; var three = M.shuffle(pool).slice(0, 3), want = three[0], tries = 0; three = M.shuffle(three);
      $('mBody').innerHTML = '<div class="gkitewrap"><div class="gsky" id="kSky"><i class="gcloud c1"></i><i class="gcloud c2"></i><i class="gkline" id="kLine"></i><img class="gkite" id="kKite" src="' + WI + 'ev-kite.png" alt="">' +
        '<img class="gnpc gkboy" id="kN" src="' + WI + 'ch-squirrel-front.png" alt=""></div>' +
        '<div class="gkcol"><button class="gbub" id="kQ"><small>' + n + ' / ' + total + ' · 눌러서 다시 듣기</small><span class="wtag">' + X.wordHtml(want) + '</span></button>' +
        '<div class="gpouches">' + three.map(function (it, i) { return '<button class="gpouch" data-i="' + i + '"><img src="' + WI + 'ev-pouch.png" alt=""><b>' + esc(it.k) + '</b></button>'; }).join('') + '</div></div></div>';
      draw();
      var say = function () { M.say(want.say, want.lang); }; $('kQ').onclick = say; setTimeout(function () { if (alive(g)) say(); }, 300);
      each('.gpouch', function (b) {
        b.onclick = function () {
          if (!alive(g) || b.disabled) return;
          if (three[+b.dataset.i] === want) {
            each('.gpouch', function (x) { x.disabled = true; }); b.classList.add('ok');
            X.setScore(g, g.score + (tries ? 6 : 12)); M.sfx('ok'); h++;
            X.fly(b.querySelector('img'), WI + 'ev-pouch.png', $('kKite'), { size: 44, ms: 500, spin: 30, end: 0.5, done: function () { draw(); var k = $('kN'); if (k) { k.src = WI + 'ch-squirrel-happy.png'; bounce(k, 'hop'); } } });
            setTimeout(round, 1300);
          } else { tries++; b.disabled = true; b.classList.add('miss'); M.sfx('bad'); bounce($('kKite'), 'nope'); bounce($('kN'), 'nope'); say(); }
        };
      });
    }
    round(); X.timeBar(g, 100, function () { X.finish(g, total * 12); });
  };

  // ---------- 봄 · 꽃놀이 사진 ----------
  // 벚나무 아래에서 주민이 낱말을 말하면, 그 뜻이 적힌 액자를 골라 사진을 찍는다. 사진은 아래 사진첩에 쌓인다
  X.GAMES.blossom = function (g) {
    var pool = X.words(16); if (!X.need(pool, 4)) return;
    var rs = residents(), n = 0, total = 6, album = [];
    function round() {
      if (!alive(g)) return;
      if (n >= total) { done('blossom'); X.finish(g, total * 15); return; }
      n++; var who = rs[(n * 5) % rs.length], four = M.shuffle(pool).slice(0, 4), want = four[0], tries = 0; four = M.shuffle(four);
      $('mBody').innerHTML = '<div class="gbloom"><div class="gcherry" id="bC"><i class="gpetal p1"></i><i class="gpetal p2"></i><i class="gpetal p3"></i><i class="gpetal p4"></i><i class="gpetal p5"></i>' +
        '<img class="gnpc gpose" id="bN" src="' + WI + 'ch-' + who + '-front.png" alt=""><button class="gbub" id="bQ"><small>' + n + ' / ' + total + ' · 눌러서 다시 듣기</small>📸 이 말을 하면 찍어 줘요!</button><div class="gflash" id="bF"></div></div>' +
        '<div class="gbcol2"><div class="gframes">' + four.map(function (it, i) { return '<button class="gframe" data-i="' + i + '"><b>' + (it.e ? '<i>' + it.e + '</i>' : '') + esc(it.k) + '</b></button>'; }).join('') + '</div>' +
        '<div class="galbum" id="bA">' + album.map(function (a) { return '<span><img src="' + WI + 'ch-' + a.who + '-happy.png" alt=""><small class="lang-' + a.lang + '">' + esc(a.t) + '</small></span>'; }).join('') + '</div></div></div>';
      var say = function () { M.say(want.say, want.lang, false, false, 'c:' + who); bounce($('bN'), 'hop'); };
      $('bQ').onclick = say; setTimeout(function () { if (alive(g)) say(); }, 300);
      each('.gframe', function (b) {
        b.onclick = function () {
          if (!alive(g) || b.disabled) return;
          if (four[+b.dataset.i] === want) {
            each('.gframe', function (x) { x.disabled = true; }); b.classList.add('ok');
            X.setScore(g, g.score + (tries ? 7 : 15)); M.sfx('ok');
            var f = $('bF'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
            var npc = $('bN'); npc.src = WI + 'ch-' + who + '-happy.png';
            $('bQ').innerHTML = '<span class="wtag">' + X.wordHtml(want) + '</span> = ' + esc(want.k);
            album.push({ who: who, t: want.t, lang: want.lang });
            X.fly(npc, WI + 'ch-' + who + '-happy.png', $('bA'), { size: 60, ms: 650, spin: 0, end: 0.5, done: function () { var a = $('bA'); if (!a) return; var s = document.createElement('span'); s.className = 'new'; s.innerHTML = '<img src="' + WI + 'ch-' + who + '-happy.png" alt=""><small class="lang-' + want.lang + '">' + esc(want.t) + '</small>'; a.appendChild(s); } });
            setTimeout(round, 1600);
          } else { tries++; b.disabled = true; b.classList.add('miss'); M.sfx('bad'); bounce($('bN'), 'nope'); }
        };
      });
    }
    round(); X.timeBar(g, 100, function () { X.finish(g, total * 15); });
  };

  // ---------- 여름 · 불꽃놀이 ----------
  // 낱말이 적힌 폭죽 세 개가 밤하늘로 올라간다. 위에 적힌 뜻과 맞는 폭죽이 터지기 전에 누르면 펑!
  var COLORS = ['#ff6b8b', '#ffd34d', '#6bd1ff', '#9b7bff', '#5fe0a0'];
  X.GAMES.fireworks = function (g) {
    var pool = X.words(16); if (!X.need(pool, 3)) return;
    var hits = 0, total = 10, want = null, wave = 0;
    $('mBody').innerHTML = '<div class="gfire"><div class="gnight" id="fS"><i class="gstar s1"></i><i class="gstar s2"></i><i class="gstar s3"></i><i class="gstar s4"></i>' +
      '<img class="gnpc gfox" id="fN" src="' + WI + 'ch-fox-front.png" alt=""><div class="gwant" id="fW"></div></div></div>';
    function burst(x, y, color) {
      var s = $('fS'); if (!s) return;
      var b = document.createElement('div'); b.className = 'gboom'; b.style.left = x + 'px'; b.style.top = y + 'px';
      for (var i = 0; i < 14; i++) { var p = document.createElement('i'); p.style.setProperty('--a', (i * 360 / 14) + 'deg'); p.style.background = color; b.appendChild(p); }
      s.appendChild(b); setTimeout(function () { b.remove(); }, 1100);
    }
    function launch() {
      if (!alive(g)) return;
      if (hits >= total) { done('fireworks'); X.finish(g, total * 12); return; }
      wave++; var my = wave;
      var three = M.shuffle(pool).slice(0, 3); want = three[0]; three = M.shuffle(three);
      $('fW').innerHTML = '<small>' + hits + ' / ' + total + ' 펑!</small><b>' + (want.e ? want.e + ' ' : '') + esc(want.k) + '</b>';
      var s = $('fS');
      Array.prototype.forEach.call(s.querySelectorAll('.grocket'), function (r) { r.remove(); });
      three.forEach(function (it, i) {
        var r = document.createElement('button'); r.className = 'grocket'; r.style.left = (14 + i * 28) + '%'; r.style.animationDuration = (3.6 + Math.random() * 0.8) + 's';
        r.innerHTML = '<span class="gtail"></span>' + X.wordHtml(it); s.appendChild(r);
        r.onclick = function () {
          if (!alive(g) || r.disabled) return; r.disabled = true;
          var sr = s.getBoundingClientRect(), rr = r.getBoundingClientRect(), x = rr.left - sr.left + rr.width / 2, y = rr.top - sr.top;
          if (it === want) {
            hits++; X.setScore(g, g.score + 12); M.sfx('ok'); M.say(it.say, it.lang);
            burst(x, y, M.pick(COLORS)); r.remove(); bounce($('fN'), 'hop'); $('fN').src = WI + 'ch-fox-happy.png';
            Array.prototype.forEach.call(s.querySelectorAll('.grocket'), function (o) { o.classList.add('fade'); });
            setTimeout(function () { if (my === wave) launch(); }, 900);
          } else { M.sfx('bad'); X.setScore(g, g.score - 3); r.classList.add('fizz'); bounce($('fN'), 'nope'); }
        };
      });
      setTimeout(function () { if (my === wave && alive(g)) { M.say(want.say, want.lang); } }, 200);
      g.timers.push(setTimeout(function () { if (my === wave && alive(g)) launch(); }, 4600));   // 놓치면 다음 폭죽이 올라온다
    }
    launch(); X.timeBar(g, 75, function () { X.finish(g, total * 12); });
  };
  // ---------- 달마다 새 행사 (어린이날 보물찾기·비와 무지개·반딧불·추석 송편·화분 품평회) ----------
  // 다섯 행사 모두 같은 틀이다: 주민이 오늘 배운 낱말을 말하면(위 말풍선) 뜻이 적힌 보기 중 맞는 것을 고른다.
  // 행사마다 장면(stage)과 보기 모양(opt), 맞혔을 때 움직임(ok)만 다르다
  function evGift(id, stars, deco, decoName, img) {
    M.P.fest = M.P.fest || {};
    if (!stars || M.P.fest[id + 'Gift'] === M.today()) return '';
    M.P.fest[id + 'Gift'] = M.today();
    var coins = 30 + stars * 10, gave = '';
    if (deco && M.decoGive && !M.P.fest[id + 'Deco_' + deco]) { M.P.fest[id + 'Deco_' + deco] = 1; M.decoGive(deco, 1); gave = '<br>🪑 ' + decoName + ' 장식 (장식 상자에 넣었어요)'; }
    M.give({ coins: coins }); M.save();
    return '<div class="gsbgift"><img src="' + WI + img + '" alt=""><p><b>🎁 오늘의 행사 선물</b><br><img class="inl" src="img/coin.png" alt=""> 코인 ' + coins + gave + '</p></div>';
  }
  function evQuiz(g, o) {
    var pool = X.words(16); if (!X.need(pool, o.n)) return;
    var rs = residents(), n = 0, miss = 0;
    g.ev = { miss: 0 };
    function round() {
      if (!alive(g)) return;
      if (n >= o.total) { g.ev.miss = miss; done(o.id); X.finish(g, o.total * o.pts); return; }
      n++; var who = o.who || rs[(n * 3) % rs.length], ch = M.shuffle(pool).slice(0, o.n), want = ch[0], tries = 0; ch = M.shuffle(ch);
      $('mBody').innerHTML = '<div class="gev gev-' + o.id + '"><div class="gevstage" id="evS">' + o.stage(n) + '<img class="gnpc gevnpc" id="evN" src="' + WI + 'ch-' + who + '-front.png" alt=""></div>' +
        '<div class="gevcol"><button class="gbub" id="evQ"><small>' + n + ' / ' + o.total + ' · 눌러서 다시 듣기</small><span class="wtag">' + X.wordHtml(want) + '</span></button>' +
        '<div class="gevopts n' + o.n + '">' + ch.map(function (it, i) { return '<button class="gevopt" data-i="' + i + '">' + o.opt(it, i, n) + '<b>' + (it.e ? '<i>' + it.e + '</i>' : '') + esc(it.k) + '</b></button>'; }).join('') + '</div></div></div>';
      var say = function () { M.say(want.say, want.lang, false, false, 'c:' + who); bounce($('evN'), 'hop'); };
      $('evQ').onclick = say; setTimeout(function () { if (alive(g)) say(); }, 300);
      each('.gevopt', function (b) {
        b.onclick = function () {
          if (!alive(g) || b.disabled) return;
          if (ch[+b.dataset.i] === want) {
            each('.gevopt', function (x) { x.disabled = true; }); b.classList.add('ok');
            X.setScore(g, g.score + (tries ? Math.round(o.pts / 2) : o.pts)); M.sfx('ok');
            var npc = $('evN'); if (npc) { npc.src = WI + 'ch-' + who + '-happy.png'; bounce(npc, 'hop'); }
            o.ok(b, n, want);
            setTimeout(round, 1400);
          } else { tries++; miss++; b.disabled = true; b.classList.add('miss'); M.sfx('bad'); bounce($('evN'), 'nope'); say(); }
        };
      });
    }
    round(); X.timeBar(g, o.time, function () { g.ev.miss = miss; X.finish(g, o.total * o.pts); });
  }
  function flyTo(b, img, toId, size) { var t = $(toId); if (!t) return; X.fly(b.querySelector('img') || b, WI + img, t, { size: size || 48, ms: 600, spin: 20, end: 0.5 }); }

  // 어린이날 보물찾기 (5월): 보물 상자를 열면 선물이 바구니로 날아간다
  var tr = { got: 0 };
  X.GAMES.treasure = function (g) {
    tr.got = 0;
    evQuiz(g, { id: 'treasure', n: 3, total: 6, pts: 12, time: 90, who: 'chick',
      stage: function () { return '<i class="gtbush b1"></i><i class="gtbush b2"></i><i class="gtbush b3"></i><span class="gtbag" id="evBag"><img src="' + WI + 'dg-chestopen.png" alt=""><b>' + tr.got + ' / 6</b></span>'; },
      opt: function () { return '<img src="' + WI + 'dg-chest.png" alt="">'; },
      ok: function (b) { var im = b.querySelector('img'); im.src = WI + 'dg-chestopen.png'; tr.got++; flyTo(b, 'ev-gift.png', 'evBag', 44); setTimeout(function () { var t = $('evBag'); if (t) t.querySelector('b').textContent = tr.got + ' / 6'; }, 600); }
    });
  };
  // 비와 무지개 (6~7월): 맞힐 때마다 무지개 띠가 하나씩 생기고, 일곱 개가 모이면 비가 그친다
  var rb = { n: 0 };
  X.GAMES.rainbow = function (g) {
    rb.n = 0;
    evQuiz(g, { id: 'rainbow', n: 3, total: 7, pts: 12, time: 100, who: 'duck',
      stage: function () { var s = '<div class="grbarc" id="evArc">'; for (var i = 0; i < 7; i++) s += '<i class="c' + i + (i < rb.n ? ' on' : '') + '"></i>'; return s + '</div>' + (rb.n < 7 ? '<i class="grdrop d1"></i><i class="grdrop d2"></i><i class="grdrop d3"></i><i class="grdrop d4"></i><i class="grdrop d5"></i>' : ''); },
      opt: function () { return '<span class="grbdrop"></span>'; },
      ok: function () { rb.n++; var a = $('evArc'); if (a && a.children[rb.n - 1]) a.children[rb.n - 1].classList.add('on'); if (rb.n >= 7) each('.grdrop', function (d) { d.remove(); }); }
    });
  };
  // 반딧불 단어잡기 (8월): 낱말을 들으면 뜻이 적힌 반딧불이 셋이 날아다닌다. 맞는 반딧불이를 잡아 병에 담는다
  var ff = { n: 0 };
  X.GAMES.firefly = function (g) {
    ff.n = 0;
    evQuiz(g, { id: 'firefly', n: 3, total: 8, pts: 12, time: 100, who: 'owl',
      stage: function () { return '<i class="gstar s1"></i><i class="gstar s2"></i><i class="gstar s3"></i><i class="gstar s4"></i><span class="gffjar" id="evJar"><img src="' + WI + 'dc-fireflypost.png" alt=""><b>' + ff.n + '</b></span>'; },
      opt: function (it, i) { return '<img class="gffbug f' + i + '" src="' + WI + 'bug-firefly.png" alt="">'; },
      ok: function (b) { ff.n++; flyTo(b, 'bug-firefly.png', 'evJar', 40); setTimeout(function () { var j = $('evJar'); if (j) { j.querySelector('b').textContent = ff.n; j.classList.add('glow'); } }, 600); }
    });
  };
  // 추석 송편 빚기 (9월): 뜻이 적힌 소(깨·콩·밤)를 골라 송편을 빚으면 쟁반에 하나씩 놓인다.
  // 송편 그림(ev-songpyeon.png)이 있으면 그 그림을, 없으면 CSS로 그린 송편을 쓴다
  var sp = { n: 0 }, SPI = null, SPC = ['#ffd1dc', '#c8e6a0', '#fff6e8', '#ffe08a'];
  function spHtml(i) { if (SPI && SPI.complete && SPI.naturalWidth) return '<img class="gspimg" src="' + WI + 'ev-songpyeon.png" alt="">'; return '<i class="gspcss" style="--c:' + SPC[i % 4] + '"></i>'; }
  X.GAMES.songpyeon = function (g) {
    if (!SPI) { SPI = new Image(); SPI.src = WI + 'ev-songpyeon.png'; }
    sp.n = 0;
    evQuiz(g, { id: 'songpyeon', n: 3, total: 8, pts: 12, time: 100, who: 'bear',
      stage: function () { var s = '<i class="gspmoon"></i><div class="gsptray" id="evTray">'; for (var i = 0; i < sp.n; i++) s += spHtml(i); return s + '</div>'; },
      opt: function (it, i) { return '<span class="gspfill f' + i + '">' + ['깨', '콩', '밤'][i] + '</span>'; },
      ok: function (b) { var t = $('evTray'); if (!t) return; if (b) flyTo(b, 'ev-songpyeon.png', 'evTray', 44); var k = sp.n++; setTimeout(function () { var t2 = $('evTray'); if (!t2) return; t2.insertAdjacentHTML('beforeend', spHtml(k)); var last = t2.lastElementChild; if (last) last.classList.add('new'); }, b ? 550 : 0); }
    });
  };
  // 화분 품평회 (10~11월): 심사위원이 낱말을 말하면 뜻이 적힌 화분에 리본을 단다. 틀린 횟수로 금·은·동 트로피
  var POTS = ['rose', 'sunflower', 'strawberry', 'tomato', 'lemon'];
  X.GAMES.flowershow = function (g) {
    evQuiz(g, { id: 'flowershow', n: 3, total: 6, pts: 15, time: 100, who: 'owl',
      stage: function (n) { return '<span class="gfsign">🏵️ 화분 품평회 ' + n + '번째 심사</span><i class="gfstable"></i>'; },
      opt: function (it, i, n) { return '<img src="' + WI + 'plant-' + POTS[(i + n) % POTS.length] + '-5.png" alt="">'; },
      ok: function (b) { b.insertAdjacentHTML('beforeend', '<img class="gfsribbon" src="img/acc-ribbon.png" alt="">'); }
    });
  };
  function trophyOf(g) { var m = (g.ev && g.ev.miss) || 0; return m === 0 ? ['dc-trophy-gold', '금 트로피'] : m <= 2 ? ['dc-trophy-silver', '은 트로피'] : ['dc-trophy-bronze', '동 트로피']; }
})();
