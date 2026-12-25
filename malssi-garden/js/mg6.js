// 미니게임 여섯째 묶음 (말씨정원): 새 주민 다섯의 놀이.
//  - 퐁퐁이(돌고래)의 메아리 파도: 화면의 말과 퐁퐁이가 들려준 말이 같은지 다른지 고른다
//  - 통통이(바다사자)의 공 채우기: 낱말에서 빠진 한 글자를 공에서 골라 채운다 (수학: 식의 빈칸 숫자)
//  - 번개(치타)의 달리기 시합: 그림(또는 뜻)에 맞는 말이 있는 길로 달려 번개보다 먼저 결승선에 들어간다
//  - 하늘이(독수리)의 낱말 찾기: 글자판에 숨은 낱말의 첫 글자와 끝 글자를 누른다 (수학: 숨은 답 숫자)
//  - 단풍이(레서판다)의 틀린 잎 찾기: 문장 잎 가운데 뜻과 맞지 않는 잎 하나를 찾는다
(function () {
  var M = window.M, X = M.MG; if (!X || !M.MINIS) return;
  var G = X.GAMES, esc = X.esc, $ = function (id) { return document.getElementById(id); };
  var WI = 'img/w/';
  function sprite(cust, kind) { return WI + 'ch-' + cust + '-' + (kind || 'front') + '.png'; }
  function alive(g) { return g.alive && $('mBody'); }
  function react(el, ok, cust) {
    if (!el) return;
    el.classList.remove('hop', 'nope'); void el.offsetWidth; el.classList.add(ok ? 'hop' : 'nope');
    if (cust && ok) { el.src = sprite(cust, 'happy'); clearTimeout(el._t); el._t = setTimeout(function () { el.src = sprite(cust, 'front'); }, 800); }
  }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function later(g, fn, ms) { var t = setTimeout(function () { if (alive(g)) fn(); }, ms); g.timers.push(t); }
  function prog(n, N, combo) { return '<small>' + n + ' / ' + N + (combo > 1 ? ' · 🔥' + combo + '연속' : '') + '</small>'; }
  function sayIt(it) { M.say(it.say || it.t, it.lang === 'ken' ? 'ken' : it.lang); }
  // 무대: 배경(cls) 위에 말풍선, 가운데 내용, 왼쪽 아래 주민
  function stage(cls, cust, bub, mid, id) {
    return '<div class="gtt g6"><div class="gtttower g6st ' + cls + '"><div class="gbub">' + bub + '</div>' + (mid || '') +
      '<button class="gnpcbtn" id="' + id + 'P" aria-label="다시 듣기"><img class="gnpc gttnpc" id="' + id + 'N" src="' + sprite(cust) + '" alt=""></button></div>';
  }

  M.MINIS.push(
    { id: 'wave', cust: 'dolphin', heart: 1, icon: '🌊', name: '퐁퐁이의 메아리 파도',
      ask: '저는 메아리 놀이를 좋아해요. 제가 말한 말이 화면의 말과 같은지 귀를 쫑긋 세우고 맞혀 줄래요?', how: '퐁퐁이가 들려주는 말이 화면에 적힌 말과 같으면 같아요, 다르면 달라요를 눌러요. 퐁퐁이를 누르면 다시 들려요.', thanks: '와, 귀가 정말 밝네요! 비슷한 소리도 척척 가려냈어요.' },
    { id: 'ball', cust: 'sealion', heart: 1, icon: '⚽', name: '통통이의 공 채우기',
      ask: '공에 글자를 하나씩 적어 왔어요. 낱말에서 빠진 한 글자를 찾아 공을 던져 줄래요?', how: '뜻을 보고 낱말의 빈칸에 들어갈 글자 공을 눌러요. 수학에서는 식의 빈칸에 들어갈 수를 골라요.', thanks: '빈칸이 다 채워졌어요! 박수 짝짝짝!' },
    { id: 'race', cust: 'cheetah', heart: 1, icon: '🏁', name: '번개의 달리기 시합',
      ask: '저랑 달리기 시합해요! 문제를 맞히면 앞으로 달려 나갈 수 있어요. 제가 먼저 들어가면 제가 이겨요!', how: '그림이나 뜻에 맞는 말이 있는 길을 눌러 앞으로 달려요. 번개보다 먼저 결승선에 들어가면 이겨요. 수학에서는 더 큰 수 쪽으로 달려요.', thanks: '와, 정말 빠르네요! 다음엔 저도 더 연습해 올게요.' },
    { id: 'search', cust: 'eagle', heart: 1, icon: '🔎', name: '하늘이의 낱말 찾기',
      ask: '하늘 위에서 보니 글자판에 낱말이 숨어 있어요. 저처럼 눈을 크게 뜨고 찾아볼래요?', how: '뜻을 보고 글자판에 숨은 낱말을 찾아 첫 글자와 끝 글자를 차례로 눌러요. 낱말은 오른쪽이나 아래쪽으로 이어져요. 수학에서는 답이 되는 수를 찾아요.', thanks: '하나도 놓치지 않았네요! 독수리 눈이 다 됐어요.' },
    { id: 'leaf', cust: 'redpanda', heart: 1, icon: '🍁', name: '단풍이의 틀린 잎 찾기',
      ask: '단풍잎으로 문장을 만들었는데, 바람이 불어서 엉뚱한 잎이 하나 섞였어요. 찾아 줄래요?', how: '뜻을 보고 문장 잎 가운데 맞지 않는 잎을 눌러요. 문장이 없으면 짝이 틀린 잎을 찾아요.', thanks: '잎이 다 제자리를 찾았어요! 정말 고마워요.' }
  );
  X.SCENES.wave = [WI + 'ch-dolphin-happy.png', WI + 'h-dolphin.png', '퐁퐁이가 물 위로 높이 뛰어올랐어요!'];
  X.SCENES.ball = [WI + 'ch-sealion-happy.png', WI + 'mg2-ball.png', '통통이가 코 위에 공을 올리고 빙글 돌아요!'];
  X.SCENES.race = [WI + 'ch-cheetah-happy.png', WI + 'dc-trophy-gold.png', '멋진 시합이었어요! 번개가 손을 내밀어 악수해요.'];
  X.SCENES.search = [WI + 'ch-eagle-happy.png', WI + 'h-eagle.png', '하늘이가 하늘을 한 바퀴 빙 돌며 축하해요!'];
  X.SCENES.leaf = [WI + 'ch-redpanda-happy.png', WI + 'h-redpanda.png', '단풍잎 문장이 바르게 다 놓였어요!'];

  // ---------- 글자 나누기 ----------
  var HIRA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'.split('');
  var KATA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン'.split('');
  var ABC = 'abcdefghijklmnopqrstuvwxyz'.split('');
  var ZHC = '人大小中天日月水火山上下口手心手门马米鱼牛花草书车白红'.split('');
  var NEC = 'क ख ग घ च छ ज ट ठ ड त थ द न प फ ब भ म य र ल व स ह मा का ना पा ता नी री ली रो को मो'.split(' ');
  var KOC = '가나다라마바사아자차카타파하고노도로모보소오조호구누두루무부수우주후기니디리미비시이지치'.split('');
  // 한국어 모드에서 배운 말이 모자랄 때 쓰는 쉬운 낱말
  var KO_WORDS = [['사과', '빨간 과일'], ['바다', '넓고 짠 물'], ['나무', '숲에 사는 키 큰 식물'], ['학교', '공부하는 곳'], ['우유', '하얀 마실 것'], ['토끼', '귀가 긴 동물'],
    ['기차', '철길을 달리는 탈것'], ['하늘', '구름이 떠 있는 곳'], ['구름', '하늘에 뜬 하얀 것'], ['고래', '바다의 큰 동물'], ['모자', '머리에 쓰는 것'], ['연필', '글씨 쓰는 도구'],
    ['바나나', '노란 과일'], ['자동차', '길을 달리는 탈것'], ['비행기', '하늘을 나는 탈것'], ['해바라기', '해를 닮은 노란 꽃'], ['무지개', '비 온 뒤 일곱 빛깔'], ['친구', '같이 노는 사람'],
    ['가방', '물건을 넣어 메는 것'], ['시계', '시간을 알려 주는 것'], ['우산', '비 올 때 쓰는 것'], ['도토리', '다람쥐가 좋아하는 열매'], ['수박', '여름에 먹는 큰 과일'], ['바지', '다리에 입는 옷']
  ].map(function (p) { return { t: p[0], k: p[1], r: '', lang: 'kor', say: p[0] }; });
  // 한 글자씩 읽기: 일본어는 한자 한 글자마다 후리가나, 중국어는 글자마다 병음.
  // 한자가 둘 이상 붙어 있는 일본어 낱말(勉強 등)은 글자마다 나눌 수 없어 낱말 찾기에 쓰지 않는다
  function readsOf(it, lang) {
    var t = String(it.t || '').trim(), r = String(it.r || '').split(' · ')[0];
    if (lang === 'zh') { var py = r.trim().split(/\s+/); return py.length === t.length && py[0] ? py : null; }
    if (lang !== 'ja') return null;
    if (!/[一-鿿]/.test(t)) return t.split('').map(function () { return ''; });
    if (/[一-鿿]{2}/.test(t)) return null;
    r = r.split('・')[0].replace(/\s/g, '');
    var re = '^' + t.split('').map(function (c) { return /[一-鿿]/.test(c) ? '(.+?)' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('') + '$', m = r.match(new RegExp(re));
    if (!m) return null;
    var k = 1; return t.split('').map(function (c) { return /[一-鿿]/.test(c) ? m[k++] : ''; });
  }
  function unitsOf(it, lang, kind) {
    var t = String(it.t || '').trim();
    if (lang === 'ja') { if (kind === 'search' ? /^[ぁ-ヿ一-鿿]{2,5}$/.test(t) && readsOf(it, lang) : /^[ぁ-ゖァ-ヺー]{2,6}$/.test(t)) return t.split(''); return null; }
    if (lang === 'zh') return /^[一-鿿]{2,4}$/.test(t) && (kind !== 'search' || readsOf(it, lang)) ? t.split('') : null;
    if (lang === 'kor') return /^[가-힣]{2,4}$/.test(t) ? t.split('') : null;
    if (lang === 'ne') { var nu = M.neUnits(it); return nu && nu.length >= 2 && nu.length <= 4 ? nu : null; }
    if (lang === 'en' || lang === 'ken') return (kind === 'search' ? /^[a-zA-Z]{3,5}$/ : /^[a-zA-Z]{3,7}$/).test(t) ? t.toLowerCase().split('') : null;
    return null;
  }
  function wordPool(lang, n, kind) {
    var pool = X.words(n, function (it) { return !!unitsOf(it, lang, kind); });
    if (lang === 'kor' && pool.length < n) M.shuffle(KO_WORDS).forEach(function (it) { if (pool.length < n && !pool.some(function (p) { return p.t === it.t; })) pool.push(it); });
    return pool;
  }
  // 글자 하나와 같은 갈래(히라가나·가타카나·한자·알파벳·한글)의 다른 글자들
  function sameKind(ch, lang, from) {
    var base = lang === 'ja' ? (/[ァ-ヺー]/.test(ch) ? KATA : /[ぁ-ゖ]/.test(ch) ? HIRA : ZHC) : lang === 'zh' ? ZHC : lang === 'kor' || (lang === 'ne' && /[가-힣]/.test(ch)) ? KOC : lang === 'ne' ? NEC : ABC;
    var test = function (c) { return lang === 'ja' ? (base === KATA ? /[ァ-ヺ]/.test(c) : base === HIRA ? /[ぁ-ゖ]/.test(c) : /[一-鿿]/.test(c)) : true; };
    var out = [], seen = {}; seen[ch] = 1;
    M.shuffle((from || []).filter(test)).concat(M.shuffle(base.slice())).forEach(function (c) { if (!seen[c]) { seen[c] = 1; out.push(c); } });
    return out;
  }

  // ---------- 수학 문제 만들기 ----------
  function mathQ(level) {
    var a, b, op;
    if (level <= 0) { a = 1 + rnd(9); b = 1 + rnd(9); op = '+'; }
    else if (level === 1) { op = Math.random() < 0.5 ? '+' : '−'; a = 5 + rnd(15); b = 1 + rnd(9); if (op === '−' && b > a) { var s = a; a = b; b = s; } }
    else if (level === 2) { op = '×'; a = 2 + rnd(8); b = 1 + rnd(9); }
    else { op = Math.random() < 0.5 ? '+' : '−'; a = 20 + rnd(70); b = 10 + rnd(40); if (op === '−' && b > a) { var s2 = a; a = b; b = s2; } }
    var v = op === '+' ? a + b : op === '−' ? a - b : a * b;
    return { a: a, b: b, op: op, v: v, t: a + ' ' + op + ' ' + b };
  }
  function nearNums(v, n, min) {
    var out = [v], k = 0; min = min === undefined ? 0 : min;
    while (out.length < n && k++ < 60) { var d = 1 + rnd(k > 20 ? 9 : 3), c = Math.random() < 0.5 ? v + d : v - d; if (c >= min && out.indexOf(c) < 0) out.push(c); }
    return M.shuffle(out);
  }
  function mathItem(t) { return { t: String(t), k: '', r: '', lang: 'math', say: String(t) }; }

  // ========== 퐁퐁이 · 메아리 파도 ==========
  // 비슷한 말: 글자 수가 같고 앞뒤 글자가 겹칠수록 비슷하다고 본다
  function likeness(a, b) {
    var x = String(a.t), y = String(b.t), s = 0;
    if (x.length === y.length) s += 3; else if (Math.abs(x.length - y.length) === 1) s += 1;
    if (x[0] === y[0]) s += 2; if (x[x.length - 1] === y[y.length - 1]) s += 1;
    for (var i = 0; i < Math.min(x.length, y.length); i++) if (x[i] === y[i]) s += 1;
    return s + Math.random();
  }
  function sndOf(it) { return String(it.say || it.t).replace(/\s/g, ''); }
  G.wave = function (g) {
    var lang = M.P.lang, N = 10, n = 0, combo = 0, tts = M.ttsOK ? M.ttsOK() : true, isMath = lang === 'math';
    var pool = isMath ? [] : X.words(16);
    if (!isMath && !X.need(pool, 4)) return;
    var order = M.shuffle(pool.slice());
    function round() {
      if (!alive(g)) return;
      if (n >= N) { X.finish(g, N * 14); return; }
      n++;
      var same = Math.random() < 0.5, a, b, showB = !tts || isMath;
      if (isMath) {
        var q = mathQ(n <= 3 ? 0 : n <= 6 ? 1 : 2); a = { t: q.t, k: '', lang: 'math', say: q.t };
        b = same ? mathItem(q.v) : mathItem(nearNums(q.v, 2, 0).filter(function (x) { return x !== q.v; })[0]);
      } else {
        a = order[(n - 1) % order.length];
        var others = pool.filter(function (o) { return o.t !== a.t && sndOf(o) !== sndOf(a); }).sort(function (x, y) { return likeness(a, y) - likeness(a, x); });
        b = same || !others.length ? a : others[rnd(Math.min(3, others.length))];
        same = b === a;
      }
      var bub = prog(n, N, combo) + '<span class="wtag">' + X.wordHtml(a) + '</span>' + (a.k ? '<em class="g6k">' + esc(a.k) + '</em>' : '') +
        '<em>' + (isMath ? '식의 답과 퐁퐁이의 공에 적힌 수가 같을까요?' : '퐁퐁이가 말한 말이 이 말과 같을까요?') + '</em>';
      var mid = '<div class="g6echo" id="wvE">' + (showB ? '<span class="g6bubble">' + X.wordHtml(b) + '</span>' : '<span class="g6bubble q">🔊 ?</span>') + '</div>';
      $('mBody').innerHTML = stage('sea', 'dolphin', bub, mid, 'wv') +
        '<div class="gsopts g6two"><button class="gtile big" data-s="1">🙆 같아요</button><button class="gtile big" data-s="0">🙅 달라요</button></div></div>';
      var npc = $('wvN'), say = function () { if (!isMath) sayIt(b); };
      $('wvP').onclick = function () { say(); react(npc, true); };
      if (!isMath) later(g, say, 350);
      each('.g6two .gtile', function (btn) {
        btn.onclick = function () {
          if (!alive(g) || btn.disabled) return;
          each('.g6two .gtile', function (x) { x.disabled = true; });
          var ok = (btn.dataset.s === '1') === same;
          $('wvE').innerHTML = '<span class="g6bubble ' + (ok ? 'ok' : 'bad') + '">' + X.wordHtml(b) + (b.k && !same ? '<small>' + esc(b.k) + '</small>' : '') + '</span>';
          if (ok) { combo++; X.setScore(g, g.score + 11 + Math.min(3, combo)); btn.classList.add('ok'); M.sfx('ok'); react(npc, true, 'dolphin'); }
          else { combo = 0; btn.classList.add('miss'); M.sfx('bad'); react(npc, false); }
          later(g, round, ok ? 1300 : 2100);
        };
      });
    }
    round(); X.timeBar(g, 110, function () { X.finish(g, N * 14); });
  };

  // ========== 통통이 · 공 채우기 ==========
  G.ball = function (g) {
    var lang = M.P.lang, N = 8, n = 0, combo = 0, isMath = lang === 'math', pool = [], allU = [];
    if (!isMath) {
      pool = wordPool(lang, 14, 'ball');
      if (!X.need(pool, 3, '빈칸을 낼 낱말이 아직 모자라요. 낱말을 조금 더 배우고 와 주세요!')) return;
      pool.forEach(function (it) { allU = allU.concat(unitsOf(it, lang, 'ball')); });
    }
    var order = M.shuffle(pool.slice()), known = {}; pool.forEach(function (it) { known[String(it.t).toLowerCase()] = 1; });
    function round() {
      if (!alive(g)) return;
      if (n >= N) { X.finish(g, N * 15); return; }
      n++;
      var tries = 0, cells, blank, ans, opts, it, mean;
      if (isMath) {
        var q = mathQ(n <= 3 ? 0 : n <= 5 ? 1 : 2), form = rnd(3);
        if (q.op === '−' && form === 1) form = 0;
        // form 0: a op □ = v, 1: □ op b = v, 2: a op b = □
        cells = form === 0 ? [q.a, q.op, '□', '=', q.v] : form === 1 ? ['□', q.op, q.b, '=', q.v] : [q.a, q.op, q.b, '=', '□'];
        ans = form === 0 ? q.b : form === 1 ? q.a : q.v; blank = cells.indexOf('□');
        opts = nearNums(ans, 4, 0).map(String); ans = String(ans); mean = '빈칸에 들어갈 수는?';
        it = { t: cells.join(' ').replace('□', ans), lang: 'math', say: '' };
      } else {
        it = order[(n - 1) % order.length]; var u = unitsOf(it, lang, 'ball');
        var idxs = u.map(function (c, i) { return i; }).filter(function (i) { return u[i] !== 'ー'; });
        blank = pick(idxs); ans = u[blank]; cells = u.slice(); cells[blank] = '□';
        // 오답 글자: 넣었을 때 다른 아는 낱말이 되지 않는 것만
        var wrong = sameKind(ans, lang, allU).filter(function (c) { var w = u.slice(); w[blank] = c; return !known[w.join('')]; }).slice(0, 3);
        opts = M.shuffle([ans].concat(wrong)); mean = it.k;
      }
      var word = '<div class="g6word lang-' + (isMath ? 'math' : lang) + '" id="blW">' + cells.map(function (c, i) { return '<span class="g6ch' + (i === blank ? ' blank' : '') + '">' + (i === blank ? '?' : esc(String(c))) + '</span>'; }).join('') + '</div>';
      var bub = prog(n, N, combo) + '<b class="g6mean">' + esc(mean) + '</b>' + '<em>' + (isMath ? '알맞은 수 공을 던져요' : '빠진 한 글자를 골라요') + '</em>';
      $('mBody').innerHTML = stage('beach', 'sealion', bub, word, 'bl') +
        '<div class="g6balls">' + opts.map(function (o, i) { return '<button class="g6ball b' + (i % 4) + (String(o).length > 2 ? ' sm' : '') + ' lang-' + (isMath ? 'math' : lang) + '" data-i="' + i + '">' + esc(String(o)) + '</button>'; }).join('') + '</div></div>';
      var npc = $('blN');
      $('blP').onclick = function () { if (isMath) { react(npc, false); return; } if (tries) sayIt(it); else react(npc, false); };
      each('.g6ball', function (b) {
        b.onclick = function () {
          if (!alive(g) || b.disabled) return;
          var o = opts[+b.dataset.i], slot = document.querySelector('#blW .blank');
          if (String(o) === String(ans)) {
            each('.g6ball', function (x) { x.disabled = true; });
            X.fly(b, WI + 'mg2-ball.png', slot, { size: 30, ms: 350, quiet: 1 });
            combo = tries ? 0 : combo + 1; X.setScore(g, g.score + (tries ? 7 : 12 + Math.min(3, combo)));
            b.classList.add('ok'); M.sfx('ok'); react(npc, true, 'sealion');
            if (slot) { slot.textContent = String(ans); slot.classList.add('ok'); }
            if (!isMath) sayIt(it);
            later(g, round, 1500);
          } else { tries++; combo = 0; b.disabled = true; b.classList.add('miss'); M.sfx('bad'); react(npc, false); }
        };
      });
    }
    round(); X.timeBar(g, 100, function () { X.finish(g, N * 15); });
  };

  // ========== 번개 · 달리기 시합 ==========
  G.race = function (g) {
    var lang = M.P.lang, isMath = lang === 'math', STEPS = 10, me = 0, rv = 0, n = 0, combo = 0, over = false, busy = false;
    var pic = [], pool = [];
    if (!isMath) {
      pic = lang === 'kor' ? [] : X.words(14, function (it) { return !!it.e; });
      pool = pic.length >= 4 ? pic : X.words(14);
      if (!X.need(pool, 4)) return;
    }
    var usePic = pool === pic, myImg = WI + (M.avName ? M.avName('side', 1) : 'ch-rabbit1-side1') + '.png';
    function track() {
      return '<div class="g6track"><div class="g6lane"><img class="g6run rv" id="rcR" src="' + sprite('cheetah', 'side') + '" alt="" style="left:' + (rv / STEPS * 82) + '%"></div>' +
        '<div class="g6lane"><img class="g6run me" id="rcM" src="' + myImg + '" alt="" style="left:' + (me / STEPS * 82) + '%"></div><i class="g6goal"></i></div>';
    }
    function moveRunners() { var a = $('rcM'), b = $('rcR'); if (a) a.style.left = (Math.min(me, STEPS) / STEPS * 82) + '%'; if (b) b.style.left = (Math.min(rv, STEPS) / STEPS * 82) + '%'; }
    function end(win) {
      if (over) return; over = true;
      if (win) X.setScore(g, g.score + 40);
      var t = document.querySelector('.g6race .gbub em'); if (t) t.textContent = win ? '결승선 통과! 내가 이겼어요!' : '번개가 먼저 들어왔어요!';
      M.sfx(win ? 'win' : 'bad'); react($('rcN'), true, 'cheetah');
      later(g, function () { X.finish(g, STEPS * 12 + 40); }, 1400);
    }
    function round() {
      if (!alive(g) || over) return;
      n++; busy = false;
      var q, opts, good;
      if (isMath) {
        var lv = me < 4 ? 1 : me < 7 ? 2 : 3, x = mathQ(lv), y = mathQ(lv), k = 0;
        while (y.v === x.v && k++ < 20) y = mathQ(lv);
        if (y.v === x.v) y = { t: String(x.v + 1), v: x.v + 1 };
        opts = M.shuffle([x, y]); good = opts[0].v > opts[1].v ? 0 : 1;
        q = '<b class="g6mean">더 큰 수 쪽으로 달려요!</b><em>답이 더 큰 식이 있는 길을 눌러요</em>';
      } else {
        var it = pick(pool), other = pick(pool.filter(function (o) { return o.t !== it.t && o.k !== it.k && (!usePic || o.e !== it.e); }));
        if (!other) other = pool[0] === it ? pool[1] : pool[0];
        opts = M.shuffle([it, other]); good = opts.indexOf(it);
        q = usePic ? '<span class="g6pic">' + it.e + '</span><em>이 그림에 맞는 말은?</em>' : '<b class="g6mean">' + esc(it.k) + '</b><em>이 뜻에 맞는 말은?</em>';
        opts.say = it;
      }
      var bub = '<small>' + me + ' / ' + STEPS + ' 걸음' + (combo > 1 ? ' · 🔥' + combo + '연속' : '') + '</small>' + q;
      $('mBody').innerHTML = stage('track g6race', 'cheetah', bub, track(), 'rc') +
        '<div class="gsopts g6two">' + opts.map(function (o, i) { return '<button class="gtile big" data-i="' + i + '">' + (isMath ? '<b class="w1 lang-math">' + esc(o.t) + '</b>' : X.wordHtml(o)) + '</button>'; }).join('') + '</div></div>';
      $('rcP').onclick = function () { react($('rcN'), true); };
      each('.g6two .gtile', function (b) {
        b.onclick = function () {
          if (!alive(g) || busy || over || b.disabled) return;
          if (+b.dataset.i === good) {
            busy = true; b.classList.add('ok'); combo++; me++; X.setScore(g, g.score + 10 + Math.min(2, combo)); M.sfx('ok'); moveRunners();
            if (!isMath && opts.say) sayIt(opts.say);
            if (me >= STEPS) { end(true); return; }
            later(g, round, 650);
          } else {
            busy = true; combo = 0; b.classList.add('miss'); M.sfx('bad');
            var mi = $('rcM'); if (mi) { mi.classList.remove('trip'); void mi.offsetWidth; mi.classList.add('trip'); }
            later(g, round, 1300);   // 넘어지면 잠깐 쉰다
          }
        };
      });
    }
    // 번개는 쉬지 않고 달린다. 갈수록 조금씩 빨라진다
    var iv = setInterval(function () {
      if (!alive(g) || over) return;
      rv += 0.019 + rv * 0.0006; moveRunners();
      if (rv >= STEPS) end(false);
    }, 100);
    g.timers.push(iv);
    round(); X.timeBar(g, 70, function () { end(me >= rv); });
  };

  // ========== 하늘이 · 낱말 찾기 ==========
  var SZ = 5;
  function lineStrings(grid) {
    var out = [], r, c, s;
    for (r = 0; r < SZ; r++) { s = ''; for (c = 0; c < SZ; c++) s += grid[r * SZ + c] + '\u0001'; out.push(s); }
    for (c = 0; c < SZ; c++) { s = ''; for (r = 0; r < SZ; r++) s += grid[r * SZ + c] + '\u0001'; out.push(s); }
    return out;
  }
  function countIn(grid, units) {
    var key = units.join('\u0001') + '\u0001', n = 0;
    lineStrings(grid).forEach(function (s) { var i = -1; while ((i = s.indexOf(key, i + 1)) >= 0) { if (i === 0 || s[i - 1] === '\u0001') n++; } });
    return n;
  }
  function buildGrid(units, filler) {
    for (var tryN = 0; tryN < 40; tryN++) {
      var len = units.length, hor = Math.random() < 0.5, r0 = rnd(hor ? SZ : SZ - len + 1), c0 = rnd(hor ? SZ - len + 1 : SZ);
      var grid = [], cells = [];
      for (var i = 0; i < SZ * SZ; i++) grid.push(pick(filler));
      units.forEach(function (u, k) { var idx = hor ? r0 * SZ + c0 + k : (r0 + k) * SZ + c0; grid[idx] = u; cells.push(idx); });
      if (countIn(grid, units) === 1 && countIn(grid, units.slice().reverse()) === (units.join('') === units.slice().reverse().join('') ? 1 : 0)) return { grid: grid, cells: cells };
    }
    return null;
  }
  var JA_SMALL = /^[ーぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]$/;
  G.search = function (g) {
    var lang = M.P.lang, isMath = lang === 'math', N = 6, n = 0, combo = 0, pool = [], filler = [];
    if (!isMath) {
      pool = wordPool(lang, 12, 'search');
      if (!X.need(pool, 3, '찾을 낱말이 아직 모자라요. 낱말을 조금 더 배우고 와 주세요!')) return;
      pool.forEach(function (it) { filler = filler.concat(unitsOf(it, lang, 'search')); });
    }
    var order = M.shuffle(pool.slice()), rmap = {}, ruby = lang === 'zh' || (lang === 'ja' && M.P.set.furi !== false);
    pool.forEach(function (it) { var rd = readsOf(it, lang); if (rd) it.t.split('').forEach(function (c, i) { if (rd[i] && !rmap[c]) rmap[c] = rd[i]; }); });
    function cellHtml(c, rd) { return ruby && rd ? '<ruby>' + esc(c) + '<rt>' + esc(rd) + '</rt></ruby>' : esc(c); }
    function round() {
      if (!alive(g)) return;
      if (n >= N) { X.finish(g, N * 18); return; }
      n++;
      var it, units, fill, prompt, tries = 0, sel = -1;
      if (isMath) {
        var q = mathQ(n <= 2 ? 1 : 3); while (q.v < 10) q = mathQ(3);
        units = String(q.v).split(''); fill = '0123456789'.split(''); it = { t: String(q.v), lang: 'math', say: String(q.v) };
        prompt = '<b class="g6mean">' + esc(q.t) + ' = ?</b><em>답이 되는 수를 찾아 첫 숫자와 끝 숫자를 눌러요</em>';
      } else {
        it = order[(n - 1) % order.length]; units = unitsOf(it, lang, 'search');
        fill = sameKind(units[0], lang, filler).slice(0, 14).concat(filler);
        // 한자는 읽기를 아는 글자만 채운다 (글자판의 한자마다 후리가나·병음을 달 수 있게)
        if (lang === 'ja' || lang === 'zh') { fill = fill.filter(function (c) { return !/[一-鿿]/.test(c) || rmap[c]; }); if (lang === 'ja' && /[一-鿿]/.test(units[0])) fill = fill.concat(M.shuffle(HIRA.slice()).slice(0, 8)); }
        // 늘임표(ー)·작은 글자(っ·ゃ…)는 채움 글자로 쓰지 않는다. 여기저기 있으면 낱말 끝을 헷갈린다 (신고 2026-12-19, コーヒー)
        if (lang === 'ja') { var nf = fill.filter(function (c) { return !JA_SMALL.test(c); }); if (nf.length >= 6) fill = nf; }
        prompt = '<b class="g6mean">' + esc(it.k) + '</b><em>숨은 낱말의 첫 글자와 끝 글자를 눌러요</em>';
      }
      var b = buildGrid(units, fill) || buildGrid(units, (lang === 'en' || lang === 'ken') ? ABC : lang === 'kor' ? KOC : lang === 'ne' ? (M.neLetters() ? NEC : KOC) : isMath ? '0123456789'.split('') : HIRA);
      if (!b) { later(g, round, 10); return; }
      var first = b.cells[0], last = b.cells[b.cells.length - 1], tRd = isMath ? null : readsOf(it, lang), at = {};
      b.cells.forEach(function (ci, k) { at[ci] = k; });
      $('mBody').innerHTML = stage('sky', 'eagle', prog(n, N, combo) + prompt, '', 'sr') +
        '<div class="g6grid lang-' + (isMath ? 'math' : lang) + '">' + b.grid.map(function (c, i) { return '<button class="g6cell" data-i="' + i + '">' + cellHtml(c, tRd && at[i] != null ? tRd[at[i]] : rmap[c]) + '</button>'; }).join('') + '</div></div>';
      var npc = $('srN');
      $('srP').onclick = function () { if (!isMath && tries) sayIt(it); else react(npc, false); };
      // 첫 글자와 끝 글자를 누르면 된다. 낱말 글자를 차례로 눌러 가도 된다 (신고 2026-12-19: 차례로 누르면 가운데에서 틀렸다)
      // 낱말에 없는 칸을 누르면 틀림. 두 번 틀리면 첫 글자를 알려 주고 "정답 보고 넘어가기" 단추를 보여 준다
      var picked = {};
      function clearPick() { Object.keys(picked).forEach(function (k) { var el = document.querySelector('.g6cell[data-i="' + k + '"]'); if (el) el.classList.remove('sel'); }); picked = {}; sel = -1; }
      function solved(skip) {
        each('.g6cell', function (x) { x.disabled = true; x.classList.remove('sel'); });
        var sk = $('srSkip'); if (sk) sk.remove();
        b.cells.forEach(function (ci, k) { var el = document.querySelector('.g6cell[data-i="' + ci + '"]'); if (el) setTimeout(function () { el.classList.add('found'); }, k * 70); });
        if (skip) { combo = 0; M.sfx('pop'); } else { combo = tries ? 0 : combo + 1; X.setScore(g, g.score + (tries ? 9 : 15 + Math.min(3, combo))); M.sfx('ok'); react(npc, true, 'eagle'); }
        if (!isMath) sayIt(it);
        var em = document.querySelector('.g6 .gbub em'); if (em && !isMath) em.innerHTML = '<span class="lang-' + lang + '">' + esc(it.t) + '</span>' + (it.r && (lang === 'ne' || (lang === 'ja' && /[一-鿿]/.test(it.t))) ? ' (' + esc(it.r) + ')' : '');
        later(g, round, skip ? 2200 : 1600);
      }
      each('.g6cell', function (btn) {
        btn.onclick = function () {
          if (!alive(g) || btn.disabled) return;
          var i = +btn.dataset.i;
          if (picked[i]) { if (Object.keys(picked).length === 1) clearPick(); return; }   // 하나만 고른 것을 다시 누르면 고르기 취소
          if (at[i] != null) {
            picked[i] = 1; btn.classList.add('sel'); sel = i;
            if (picked[first] && picked[last]) { solved(false); return; }
            M.sfx('pop'); return;
          }
          tries++; combo = 0; M.sfx('bad'); react(npc, false); clearPick();
          btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
          if (tries >= 2) {
            var h = document.querySelector('.g6cell[data-i="' + first + '"]'); if (h) h.classList.add('hint');
            if (!$('srSkip')) { var gd = document.querySelector('.g6grid'); if (gd) gd.insertAdjacentHTML('afterend', '<button class="btn wide g6skip" id="srSkip">정답 보고 넘어가기</button>'); $('srSkip').onclick = function () { if (alive(g)) solved(true); }; }
          }
        };
      });
    }
    round(); X.timeBar(g, 120, function () { X.finish(g, N * 18); });
  };

  // ========== 단풍이 · 틀린 잎 찾기 ==========
  G.leaf = function (g) {
    var lang = M.P.lang, isMath = lang === 'math', N = 8, n = 0, combo = 0;
    var sents = isMath || lang === 'kor' ? [] : X.sentences(N), chunks = [];
    var useSent = sents.length >= 4;
    if (useSent) { (X.sentences(30) || []).concat(sents).forEach(function (s) { s.w.forEach(function (w) { if (chunks.indexOf(w) < 0) chunks.push(w); }); }); }
    var pool = useSent || isMath ? [] : (lang === 'kor' ? M.shuffle(KO_WORDS.slice()) : X.words(16));
    if (!useSent && !isMath && !X.need(pool, 4)) return;
    function longEnough(w) { return lang === 'en' || lang === 'ken' ? w.replace(/[^a-z]/gi, '').length >= 3 : w.replace(/[\s.,!?。、！？，]/g, '').length >= 2; }
    function round() {
      if (!alive(g)) return;
      if (n >= N || (useSent && n >= sents.length)) { X.finish(g, N * 15); return; }
      n++;
      var tries = 0, leaves, bad, fix, mean, ask, sn = null;
      if (useSent) {
        sn = sents[n - 1];
        var idx = sn.w.map(function (w, i) { return i; }).filter(function (i) { return longEnough(sn.w[i]); });
        if (!idx.length) idx = sn.w.map(function (w, i) { return i; });
        bad = pick(idx); fix = sn.w[bad];
        var cand = chunks.filter(function (c) { return sn.w.indexOf(c) < 0 && longEnough(c) && c !== fix; });
        var rep = cand.length ? pick(cand) : null;
        if (!rep) { later(g, round, 10); return; }
        leaves = sn.w.slice(); leaves[bad] = rep; mean = sn.k; ask = '뜻과 맞지 않는 잎 하나를 찾아요';
      } else if (isMath) {
        leaves = []; for (var k = 0; k < 4; k++) { var q = mathQ(n <= 4 ? 1 : 2); leaves.push(q); }
        bad = rnd(4); var wrongV = nearNums(leaves[bad].v, 2, 0).filter(function (x) { return x !== leaves[bad].v; })[0];
        fix = leaves[bad].t + ' = ' + leaves[bad].v;
        leaves = leaves.map(function (q, i) { return q.t + ' = ' + (i === bad ? wrongV : q.v); });
        mean = '계산이 틀린 잎은?'; ask = '답이 틀린 식 하나를 찾아요';
      } else {
        var four = M.shuffle(pool).slice(0, 4); bad = rnd(4);
        var wrongK = pick(pool.filter(function (o) { return four.indexOf(o) < 0 && o.k !== four[bad].k; }).concat([four[(bad + 1) % 4]]));
        fix = four[bad].k;
        leaves = four.map(function (it, i) { return { it: it, k: i === bad ? wrongK.k : it.k }; });
        mean = '낱말과 뜻이 맞지 않는 잎은?'; ask = '짝이 틀린 잎 하나를 찾아요';
      }
      var L = isMath ? 'math' : lang;
      $('mBody').innerHTML = stage('autumn', 'redpanda', prog(n, N, combo) + '<b class="g6mean">' + esc(mean) + '</b><em>' + ask + '</em>', '', 'lf') +
        '<div class="g6leaves' + (useSent ? ' sent' : ' pairs') + ' lang-' + L + '">' + leaves.map(function (l, i) {
          return '<button class="g6leaf" data-i="' + i + '">' + (useSent ? M.fz(l, L) : isMath ? esc(l) : X.wordHtml(l.it) + '<small>' + esc(l.k) + '</small>') + '</button>';
        }).join('') + '</div></div>';
      var npc = $('lfN');
      $('lfP').onclick = function () { if (sn && tries) M.say(sn.say, sn.lang); else react(npc, false); };
      each('.g6leaf', function (b) {
        b.onclick = function () {
          if (!alive(g) || b.disabled) return;
          if (+b.dataset.i === bad) {
            each('.g6leaf', function (x) { x.disabled = true; });
            combo = tries ? 0 : combo + 1; X.setScore(g, g.score + (tries ? 7 : 12 + Math.min(3, combo)));
            b.classList.add('fall'); M.sfx('ok'); react(npc, true, 'redpanda');
            setTimeout(function () {
              if (!alive(g)) return;
              b.classList.remove('fall'); b.classList.add('fixed');
              if (useSent) b.innerHTML = M.fz(fix, L); else if (isMath) b.textContent = fix; else { var s = b.querySelector('small'); if (s) s.textContent = fix; }
              if (sn) M.say(sn.say, sn.lang);
            }, 550);
            later(g, round, 2000);
          } else { tries++; combo = 0; b.disabled = true; b.classList.add('miss'); M.sfx('bad'); react(npc, false); }
        };
      });
    }
    round(); X.timeBar(g, 120, function () { X.finish(g, N * 15); });
  };
})();
