// 계절 행사 (말씨정원): 설날 연날리기·세배와 복주머니(1~2월), 봄 꽃놀이 사진(4월), 여름 불꽃놀이(8월). 크리스마스(12월)는 xmas.js.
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
    { id: 'blossom', months: [3], chip: '꽃놀이', img: 'it-flowers.png', m: { id: 'blossom', cust: 'chick', solo: true, icon: '🌸', name: '봄 꽃놀이 사진', thanks: '사진첩이 꽃잎과 웃음으로 가득해요!' } },
    { id: 'fireworks', months: [7], chip: '불꽃놀이', img: 'fx-burst.png', m: { id: 'fireworks', cust: 'fox', solo: true, icon: '🎆', name: '여름 불꽃놀이', thanks: '펑! 펑! 올해 불꽃놀이도 정말 예뻤어요.' } }
  ];
  // 지금 열린 행사들 (설날처럼 한 달에 두 개가 열릴 수도 있다)
  M.festList = function () { var mo = M.now().getMonth(); return FEST.filter(function (f) { return f.months.indexOf(mo) >= 0; }); };
  M.festNow = function () { return M.festList()[0] || null; };
  M.festDone = function (id) { return ((M.P.fest || {})[id] || '') === M.today(); };
  M.festStart = function (id) { var l = M.festList(), f = l.filter(function (x) { return x.id === id; })[0] || l[0]; if (!f) { M.toast('지금은 열린 행사가 없어요'); return; } X.start(f.m); };
  M.festChip = function () { return M.festList().map(function (f) { return '<button class="wsb chip fest" data-wfest="' + f.id + '"><img src="' + WI + f.img + '" alt=""><span>' + f.chip + (M.festDone(f.id) ? ' ✔' : '') + '</span></button>'; }).join(''); };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-wfest]'); if (b) M.festStart(b.dataset.wfest); });

  X.SCENES.sebae = [WI + 'ch-bear-happy.png', WI + 'ev-pouch.png', '세배를 마쳤어요! 새해 복 많이 받으세요!'];
  X.SCENES.kite = [WI + 'ev-kite.png', WI + 'ev-pouch.png', '연이 하늘 높이 날았어요! 새해 복 많이 받으세요!'];
  X.SCENES.blossom = [WI + 'ch-chick-happy.png', WI + 'it-flowers.png', '꽃놀이 사진첩을 다 채웠어요!'];
  X.SCENES.fireworks = [WI + 'ch-fox-happy.png', WI + 'fx-burst.png', '밤하늘에 불꽃이 활짝 피었어요!'];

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
    var list = NY[L];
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
})();
