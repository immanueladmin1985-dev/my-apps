// 미니게임 다섯째 묶음 (말씨정원): 새 주민 엉금이(거북이)·눈송이(북극곰)의 놀이.
//  - 엉금이의 시계탑: 시계를 보고 시각을 말로 고르거나, 시각을 듣고 시계를 고른다
//  - 눈송이의 반대말 눈싸움: 눈뭉치에 적힌 말의 반대말이 적힌 눈사람을 맞힌다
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

  M.MINIS.push(
    { id: 'clock', cust: 'tortoise', heart: 1, icon: '🕰️', name: '엉금이의 시계탑',
      ask: '저는 느리지만 약속 시간은 꼭 지켜요. 그런데 시계탑 시각을 외국 말로 말하는 건 아직 어려워요. 같이 읽어 줄래요?', how: '시계를 보고 알맞은 시각을 고르거나, 시각을 듣고 맞는 시계를 골라요. 엉금이를 누르면 다시 들려요.', thanks: '덕분에 이제 시계를 보고 외국 말로 약속을 잡을 수 있어요. 고마워요!' },
    { id: 'opposite', cust: 'polar', heart: 1, icon: '❄️', name: '눈송이의 반대말 눈싸움',
      ask: '눈싸움하자요! 제가 던지는 눈뭉치에 적힌 말과 반대되는 말을 가진 눈사람을 맞혀 줘요.', how: '눈뭉치에 적힌 말의 반대말이 적힌 눈사람을 눌러요. 맞히면 눈사람이 넘어지고, 연속으로 맞히면 점수가 커져요.', thanks: '하하, 신나는 눈싸움이었어요! 반대말 박사가 다 됐네요.' }
  );
  X.SCENES.clock = [WI + 'ch-tortoise-happy.png', WI + 'dc-clockpost.png', '땡! 땡! 시계탑 종이 울렸어요. 약속 시간에 딱 맞췄어요!'];
  X.SCENES.opposite = [WI + 'ch-polar-happy.png', WI + 'ev-snowman.png', '눈사람이 모두 넘어졌어요! 눈송이가 깔깔 웃어요.'];

  // ========== 엉금이 · 시계 보기 ==========
  var JA_H = ['いちじ', 'にじ', 'さんじ', 'よじ', 'ごじ', 'ろくじ', 'しちじ', 'はちじ', 'くじ', 'じゅうじ', 'じゅういちじ', 'じゅうにじ'];
  var ZH_H = ['一', '两', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  var ZH_P = ['yī', 'liǎng', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ', 'shí', 'shíyī', 'shí\'èr'];
  var EN_N = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  var KO_H = ['한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'];
  function koMean(h, m) { return h + '시' + (m === 30 ? ' 반' : m ? ' ' + m + '분' : ''); }
  // 언어마다 시각을 읽는 말. t 화면 글자, r 읽기, k 뜻, say 읽어 줄 말
  function timeWord(lang, h, m) {
    var k = koMean(h, m);
    if (lang === 'ja') {
      var jr = JA_H[h - 1] + (m === 30 ? 'はん' : m === 15 ? 'じゅうごふん' : m === 45 ? 'よんじゅうごふん' : '');
      return { t: h + '時' + (m === 30 ? '半' : m ? m + '分' : ''), r: jr, k: k, lang: lang, say: jr };
    }
    if (lang === 'zh') {
      var zt = ZH_H[h - 1] + '点' + (m === 30 ? '半' : m === 15 ? '十五分' : m === 45 ? '四十五分' : '');
      return { t: zt, r: ZH_P[h - 1] + ' diǎn' + (m === 30 ? ' bàn' : m === 15 ? ' shíwǔ fēn' : m === 45 ? ' sìshíwǔ fēn' : ''), k: k, lang: lang, say: zt };
    }
    if (lang === 'kor') { var kt = KO_H[h - 1] + ' 시' + (m === 30 ? ' 반' : m === 15 ? ' 십오 분' : m === 45 ? ' 사십오 분' : ''); return { t: kt, r: '', k: k, lang: lang, say: kt }; }
    if (lang === 'math') { var mt = h + '시' + (m ? ' ' + m + '분' : ''); return { t: mt, r: '', k: '', lang: lang, say: mt }; }
    var et = m === 30 ? 'half past ' + EN_N[h - 1] : m === 15 ? 'quarter past ' + EN_N[h - 1] : m === 45 ? 'quarter to ' + EN_N[h % 12] : EN_N[h - 1] + ' o\'clock';
    return { t: et, r: '', k: k, lang: lang === 'ken' ? 'ken' : 'en', say: et };
  }
  // 바늘 시계 (SVG). 시침은 분에 따라 조금씩 움직인다
  function clockSvg(h, m, cls) {
    var ha = ((h % 12) + m / 60) * 30, ma = m * 6, ticks = '', nums = '';
    for (var i = 0; i < 12; i++) { var a = i * 30 * Math.PI / 180, r1 = i % 3 ? 40 : 36; ticks += '<line x1="' + (50 + Math.sin(a) * r1).toFixed(1) + '" y1="' + (50 - Math.cos(a) * r1).toFixed(1) + '" x2="' + (50 + Math.sin(a) * 44).toFixed(1) + '" y2="' + (50 - Math.cos(a) * 44).toFixed(1) + '" stroke="#6b4a2a" stroke-width="' + (i % 3 ? 1.6 : 3) + '" stroke-linecap="round"/>'; }
    [12, 3, 6, 9].forEach(function (n, i) { var a = i * 90 * Math.PI / 180; nums += '<text x="' + (50 + Math.sin(a) * 28).toFixed(1) + '" y="' + (50 - Math.cos(a) * 28 + 5).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#4b3a2a">' + n + '</text>'; });
    return '<svg class="gttclock ' + (cls || '') + '" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="#fffaf0" stroke="#4b3a2a" stroke-width="4"/>' + ticks + nums +
      '<line x1="50" y1="50" x2="50" y2="25" stroke="#3d6b2a" stroke-width="6" stroke-linecap="round" transform="rotate(' + ha + ' 50 50)"/>' +
      '<line x1="50" y1="50" x2="50" y2="12" stroke="#c0513b" stroke-width="3.5" stroke-linecap="round" transform="rotate(' + ma + ' 50 50)"/>' +
      '<circle cx="50" cy="50" r="4.5" fill="#4b3a2a"/></svg>';
  }
  function clockKey(h, m) { return h + ':' + m; }
  G.clock = function (g) {
    var lang = M.P.lang, N = 8, n = 0, combo = 0, tts = M.ttsOK ? M.ttsOK() : true;
    var easyOnly = lang === 'ken';   // 아이 영어는 정각·30분만
    function pickTime(hard) {
      var mins = hard && !easyOnly ? [0, 15, 30, 45] : [0, 30];
      return [1 + Math.floor(Math.random() * 12), mins[Math.floor(Math.random() * mins.length)]];
    }
    function round() {
      if (!alive(g)) return;
      if (n >= N) { X.finish(g, N * 15); return; }
      n++;
      var hard = n > 4, t = pickTime(hard), it = timeWord(lang, t[0], t[1]), rev = n % 2 === 0, tries = 0;
      // 보기 셋: 같은 시각이 겹치지 않게, 정해진 횟수 안에서 뽑는다
      var opts = [t], seen = {}; seen[clockKey(t[0], t[1])] = 1;
      for (var k = 0; k < 40 && opts.length < 3; k++) {
        var o = k % 2 ? [t[0], pickTime(hard)[1]] : [1 + (t[0] + k) % 12, t[1]];
        if (k > 20) o = pickTime(hard);
        if (!seen[clockKey(o[0], o[1])] && timeWord(lang, o[0], o[1]).t !== it.t) { seen[clockKey(o[0], o[1])] = 1; opts.push(o); }
      }
      opts = M.shuffle(opts);
      var say = function () { M.say(it.say, lang); };
      $('mBody').innerHTML = '<div class="gtt"><div class="gtttower"><button class="gnpcbtn" id="ttP" aria-label="다시 듣기"><img class="gnpc gttnpc" id="ttN" src="' + sprite('tortoise') + '" alt=""></button>' +
        '<div class="gbub"><small>' + n + ' / ' + N + (combo > 1 ? ' · 🔥' + combo + '연속' : '') + '</small>' +
        (rev ? '<span class="wtag">' + X.wordHtml(it) + '</span><em>이 시각을 가리키는 시계는?</em>' : '<em>지금 몇 시일까요?</em>') + '</div>' +
        (rev ? '' : '<div class="gttbig">' + clockSvg(t[0], t[1]) + '</div>') + '</div>' +
        '<div class="gsopts' + (rev ? ' gttclocks' : '') + '">' + opts.map(function (o, i) { return '<button class="gtile big" data-i="' + i + '">' + (rev ? clockSvg(o[0], o[1], 'sm') : X.wordHtml(timeWord(lang, o[0], o[1]))) + '</button>'; }).join('') + '</div></div>';
      var npc = $('ttN');
      $('ttP').onclick = function () { if (rev || tries) say(); else react(npc, false); };
      if (rev && tts) setTimeout(function () { if (alive(g)) say(); }, 350);
      each('.gtt .gsopts .gtile', function (b) {
        b.onclick = function () {
          if (!alive(g) || b.disabled) return;
          var o = opts[+b.dataset.i];
          if (o[0] === t[0] && o[1] === t[1]) {
            each('.gtt .gsopts .gtile', function (x) { x.disabled = true; });
            combo = tries ? 0 : combo + 1; X.setScore(g, g.score + (tries ? 7 : 12 + Math.min(3, combo)));
            b.classList.add('ok'); M.sfx(t[1] === 0 ? 'bell' : 'ok'); react(npc, true, 'tortoise'); say();
            if (!rev) { var bub = document.querySelector('.gtt .gbub em'); if (bub) bub.innerHTML = '<span class="lang-' + it.lang + '">' + esc(it.t) + '</span>' + (it.k ? ' · ' + esc(it.k) : ''); }
            setTimeout(round, 1500);
          } else { tries++; combo = 0; b.disabled = true; b.classList.add('miss'); M.sfx('bad'); react(npc, false); if (rev) say(); }
        };
      });
    }
    round(); X.timeBar(g, 110, function () { X.finish(g, N * 15); });
  };

  // ========== 눈송이 · 반대말 눈싸움 ==========
  // 한 줄에 '낱말|읽기|뜻' 두 개 (쉬운 것부터). 한 낱말은 한 짝에만 넣는다 (보기에 정답이 둘 생기지 않게)
  var OPP = {
    ja: [
      ['大きい|おおきい|크다', '小さい|ちいさい|작다'], ['高い|たかい|높다', '低い|ひくい|낮다'], ['長い|ながい|길다', '短い|みじかい|짧다'], ['新しい|あたらしい|새롭다', '古い|ふるい|오래되다'],
      ['暑い|あつい|덥다', '寒い|さむい|춥다'], ['多い|おおい|많다', '少ない|すくない|적다'], ['早い|はやい|이르다', '遅い|おそい|늦다'], ['重い|おもい|무겁다', '軽い|かるい|가볍다'],
      ['明るい|あかるい|밝다', '暗い|くらい|어둡다'], ['広い|ひろい|넓다', '狭い|せまい|좁다'], ['強い|つよい|강하다', '弱い|よわい|약하다'], ['近い|ちかい|가깝다', '遠い|とおい|멀다'],
      ['上|うえ|위', '下|した|아래'], ['右|みぎ|오른쪽', '左|ひだり|왼쪽'], ['前|まえ|앞', '後ろ|うしろ|뒤'], ['朝|あさ|아침', '夜|よる|밤'],
      ['白い|しろい|하얗다', '黒い|くろい|검다'], ['好き|すき|좋아하다', '嫌い|きらい|싫어하다'], ['入る|はいる|들어가다', '出る|でる|나가다'], ['行く|いく|가다', '来る|くる|오다'],
      ['開ける|あける|열다', '閉める|しめる|닫다'], ['買う|かう|사다', '売る|うる|팔다'], ['寝る|ねる|자다', '起きる|おきる|일어나다'], ['始まる|はじまる|시작되다', '終わる|おわる|끝나다'],
      ['上手|じょうず|잘하다', '下手|へた|서투르다'], ['易しい|やさしい|쉽다', '難しい|むずかしい|어렵다'], ['太い|ふとい|굵다', '細い|ほそい|가늘다'], ['厚い|あつい|두껍다', '薄い|うすい|얇다'],
      ['勝つ|かつ|이기다', '負ける|まける|지다'], ['押す|おす|밀다', '引く|ひく|당기다'], ['貸す|かす|빌려주다', '借りる|かりる|빌리다'], ['静か|しずか|조용하다', 'にぎやか|にぎやか|떠들썩하다'],
      ['便利|べんり|편리하다', '不便|ふべん|불편하다'], ['忙しい|いそがしい|바쁘다', '暇|ひま|한가하다'], ['増える|ふえる|늘다', '減る|へる|줄다'], ['安全|あんぜん|안전', '危険|きけん|위험']
    ],
    zh: [
      ['大|dà|크다', '小|xiǎo|작다'], ['多|duō|많다', '少|shǎo|적다'], ['长|cháng|길다', '短|duǎn|짧다'], ['冷|lěng|춥다', '热|rè|덥다'],
      ['快|kuài|빠르다', '慢|màn|느리다'], ['新|xīn|새롭다', '旧|jiù|낡다'], ['好|hǎo|좋다', '坏|huài|나쁘다'], ['早|zǎo|이르다', '晚|wǎn|늦다'],
      ['远|yuǎn|멀다', '近|jìn|가깝다'], ['上|shàng|위', '下|xià|아래'], ['左|zuǒ|왼쪽', '右|yòu|오른쪽'], ['前|qián|앞', '后|hòu|뒤'],
      ['来|lái|오다', '去|qù|가다'], ['买|mǎi|사다', '卖|mài|팔다'], ['开|kāi|열다', '关|guān|닫다'], ['黑|hēi|검다', '白|bái|하얗다'],
      ['高|gāo|(키가) 크다', '矮|ǎi|(키가) 작다'], ['胖|pàng|뚱뚱하다', '瘦|shòu|마르다'], ['贵|guì|비싸다', '便宜|piányi|싸다'], ['难|nán|어렵다', '容易|róngyì|쉽다'],
      ['重|zhòng|무겁다', '轻|qīng|가볍다'], ['进|jìn|들어가다', '出|chū|나가다'], ['哭|kū|울다', '笑|xiào|웃다'], ['问|wèn|묻다', '答|dá|대답하다'],
      ['忙|máng|바쁘다', '闲|xián|한가하다'], ['干净|gānjìng|깨끗하다', '脏|zāng|더럽다'], ['高兴|gāoxìng|기쁘다', '难过|nánguò|슬프다'], ['对|duì|맞다', '错|cuò|틀리다'],
      ['安静|ānjìng|조용하다', '热闹|rènao|떠들썩하다'], ['简单|jiǎndān|간단하다', '复杂|fùzá|복잡하다'], ['开始|kāishǐ|시작하다', '结束|jiéshù|끝나다'], ['记得|jìde|기억하다', '忘记|wàngjì|잊다'],
      ['成功|chénggōng|성공하다', '失败|shībài|실패하다'], ['增加|zēngjiā|늘다', '减少|jiǎnshǎo|줄다'], ['安全|ānquán|안전하다', '危险|wēixiǎn|위험하다'], ['借|jiè|빌리다', '还|huán|돌려주다']
    ],
    en: [
      ['big||크다', 'small||작다'], ['hot||뜨겁다', 'cold||차갑다'], ['fast||빠르다', 'slow||느리다'], ['happy||기쁘다', 'sad||슬프다'],
      ['open||열다', 'close||닫다'], ['up||위로', 'down||아래로'], ['in||안에', 'out||밖에'], ['day||낮', 'night||밤'],
      ['early||이르다', 'late||늦다'], ['heavy||무겁다', 'light||가볍다'], ['full||가득 찬', 'empty||텅 빈'], ['rich||부유한', 'poor||가난한'],
      ['easy||쉽다', 'difficult||어렵다'], ['cheap||싸다', 'expensive||비싸다'], ['buy||사다', 'sell||팔다'], ['push||밀다', 'pull||당기다'],
      ['win||이기다', 'lose||지다'], ['remember||기억하다', 'forget||잊다'], ['strong||강하다', 'weak||약하다'], ['wide||넓다', 'narrow||좁다'],
      ['thick||두껍다', 'thin||얇다'], ['clean||깨끗하다', 'dirty||더럽다'], ['quiet||조용하다', 'noisy||시끄럽다'], ['near||가깝다', 'far||멀다'],
      ['high||높다', 'low||낮다'], ['love||사랑하다', 'hate||미워하다'], ['arrive||도착하다', 'leave||떠나다'], ['wet||젖은', 'dry||마른'],
      ['safe||안전한', 'dangerous||위험한'], ['always||항상', 'never||결코 ~않다'], ['borrow||빌리다', 'lend||빌려주다'], ['increase||늘다', 'decrease||줄다'],
      ['accept||받아들이다', 'refuse||거절하다'], ['begin||시작하다', 'finish||끝내다'], ['true||참인', 'false||거짓인'], ['old||오래된', 'new||새로운']
    ],
    kor: [
      ['크다||', '작다||'], ['길다||', '짧다||'], ['높다||', '낮다||'], ['많다||', '적다||'], ['무겁다||', '가볍다||'], ['덥다||', '춥다||'],
      ['뜨겁다||', '차갑다||'], ['빠르다||', '느리다||'], ['밝다||', '어둡다||'], ['넓다||', '좁다||'], ['두껍다||', '얇다||'], ['깨끗하다||', '더럽다||'],
      ['쉽다||', '어렵다||'], ['기쁘다||', '슬프다||'], ['열다||', '닫다||'], ['들어가다||', '나오다||'], ['오르다||', '내리다||'], ['사다||', '팔다||'],
      ['앉다||', '서다||'], ['웃다||', '울다||'], ['주다||', '받다||'], ['위||', '아래||'], ['앞||', '뒤||'], ['안||', '밖||'], ['낮||', '밤||'], ['처음||', '끝||'], ['이기다||', '지다||']
    ],
    ken: [
      ['big||크다', 'small||작다'], ['hot||뜨겁다', 'cold||차갑다'], ['up||위', 'down||아래'], ['happy||기뻐요', 'sad||슬퍼요'], ['fast||빨라요', 'slow||느려요'],
      ['open||열어요', 'close||닫아요'], ['day||낮', 'night||밤'], ['in||안', 'out||밖'], ['black||검은색', 'white||흰색'], ['yes||네', 'no||아니요'],
      ['boy||남자아이', 'girl||여자아이'], ['left||왼쪽', 'right||오른쪽'], ['stop||멈춰', 'go||가'], ['wet||젖은', 'dry||마른'], ['full||가득 찬', 'empty||텅 빈'],
      ['clean||깨끗한', 'dirty||더러운'], ['old||늙은', 'young||어린'], ['long||긴', 'short||짧은']
    ]
  };
  M.OPP_DATA = OPP;   // 자동 점검용
  function oppItem(s, lang) { var p = s.split('|'); return { t: p[0], r: p[1] || '', k: p[2] || '', lang: lang, say: lang === 'ja' && p[1] ? p[1] : p[0] }; }
  // 배운 낱말이 들어 있는 짝을 먼저 내고, 모자라면 쉬운 짝부터 채운다
  function oppPairs(lang, n) {
    var list = OPP[lang] || OPP.en, L = OPP[lang] ? lang : 'en';
    var learned = {}; try { (M.learnedItems(L) || []).forEach(function (it) { learned[it.t] = 1; }); } catch (e) { }
    var known = list.filter(function (p) { return learned[p[0].split('|')[0]] || learned[p[1].split('|')[0]]; });
    var rest = list.filter(function (p) { return known.indexOf(p) < 0; }), out = M.shuffle(known).slice(0, n);
    var easy = rest.slice(0, Math.max(10, n + 4));
    M.shuffle(easy).forEach(function (p) { if (out.length < n) out.push(p); });
    return { pairs: M.shuffle(out), all: list, lang: L };
  }
  var SNOWBALL = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#fff" stroke="#9fc3e6" stroke-width="3"/><circle cx="14" cy="14" r="4" fill="#e8f3ff"/></svg>');
  G.opposite = function (g) {
    var lang = M.P.lang, N = 10, src = oppPairs(lang, N), L = src.lang, n = 0, combo = 0;
    function round() {
      if (!alive(g)) return;
      if (n >= N || n >= src.pairs.length) { X.finish(g, N * 14); return; }
      var pr = src.pairs[n++], flip = Math.random() < 0.5, q = oppItem(flip ? pr[1] : pr[0], L), ans = oppItem(flip ? pr[0] : pr[1], L), tries = 0;
      // 보기 두 개: 정답·문제와 소리가 같은 말(进·近, 暑い·厚い)은 넣지 않는다
      var others = [], used = {}; used[ans.say] = used[q.say] = 1;
      M.shuffle(src.all.filter(function (p) { return p !== pr; })).forEach(function (p) { var o = oppItem(p[Math.random() < 0.5 ? 0 : 1], L); if (others.length < 2 && !used[o.say] && o.t !== ans.t) { used[o.say] = 1; others.push(o); } });
      var opts = M.shuffle([ans].concat(others));
      $('mBody').innerHTML = '<div class="gpb"><div class="gpbfield"><div class="gbub"><small>' + n + ' / ' + N + (combo > 1 ? ' · 🔥' + combo + '연속' : '') + '</small><span class="wtag">' + X.wordHtml(q) + '</span>' + (q.k ? '<em>' + esc(q.k) + '</em>' : '') + '<em class="gpbq">이 말의 반대말은?</em></div>' +
        '<div class="gpbmen">' + opts.map(function (o, i) { return '<button class="gpbman" data-i="' + i + '"><img src="' + WI + 'ev-snowman.png" alt=""><span class="gpbtag">' + X.wordHtml(o) + '</span></button>'; }).join('') + '</div>' +
        '<div class="gpbme"><img class="gnpc gpbnpc" id="pbN" src="' + sprite('polar') + '" alt=""><img class="gpbball" id="pbB" src="' + SNOWBALL + '" alt=""></div></div></div>';
      var npc = $('pbN');
      M.say(q.say, lang);
      each('.gpbman', function (b) {
        b.onclick = function () {
          if (!alive(g) || b.disabled) return;
          var o = opts[+b.dataset.i];
          X.fly($('pbB'), SNOWBALL, b, { size: 40, ms: 420, spin: 1 });
          if (o === ans) {
            each('.gpbman', function (x) { x.disabled = true; });
            combo = tries ? 0 : combo + 1; X.setScore(g, g.score + (tries ? 6 : 11 + Math.min(3, combo)));
            setTimeout(function () { if (!alive(g)) return; b.classList.add('down'); M.sfx('poof'); react(npc, true, 'polar'); M.say(ans.say, lang); var tg = b.querySelector('.gpbtag'); if (tg && ans.k) tg.insertAdjacentHTML('beforeend', '<small class="gpbk">' + esc(ans.k) + '</small>'); }, 420);
            setTimeout(round, 1700);
          } else { tries++; combo = 0; b.disabled = true; setTimeout(function () { b.classList.add('miss'); }, 420); M.sfx('bad'); react(npc, false); }
        };
      });
    }
    round(); X.timeBar(g, 100, function () { X.finish(g, N * 14); });
  };
})();
