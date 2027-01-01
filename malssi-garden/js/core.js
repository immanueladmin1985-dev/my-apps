// 말씨정원 공통: 저장, 재화, 연속 학습, 퀘스트, 소리, 발음, 창
(function () {
  if (window.parseLangs) window.parseLangs();   // 학습 내용 읽기 (추가 단어장 포함)
  var M = window.M = {};
  // 최근 오류 몇 개를 기억해 두었다가 "이상한 곳 신고하기"에 함께 붙인다 (신고만으로는 무슨 오류인지 알 수 없었다)
  M.errLog = [];
  M.logErr = function (e, where) {
    try {
      var d = new Date(), t = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      var msg = String((e && (e.message || e.reason || e)) || '').slice(0, 160), at = e && e.stack ? String(e.stack).split('\n')[1] || '' : '';
      at = at.replace(/^\s*at\s*/, '').replace(/https?:\/\/[^\s)]*\//g, '').slice(0, 80);
      M.errLog.push(t + ' ' + (where ? where + ' · ' : '') + msg + (at ? ' (' + at + ')' : ''));
      if (M.errLog.length > 6) M.errLog.shift();
    } catch (x) {}
  };
  window.addEventListener('error', function (ev) { if (!ev || !ev.message) return; M.logErr({ message: ev.message, stack: '\n at ' + String(ev.filename || '').split('/').pop() + ':' + ev.lineno }); });
  // 마스터 시험 모드: 마스터로 로그인한 기기에서 ?mtest 로 열면 모든 컨텐츠를 열어 둔 시험용 기록을 따로 쓴다 (원래 기록은 그대로)
  M.testMode = /[?&#]mtest\b/.test(location.search + location.hash) && (function () { try { return !!(JSON.parse(localStorage.getItem('malssi-master') || '{}') || {}).on; } catch (e) { return false; } })();
  var KEY = M.testMode ? 'malssi-garden-mtest' : 'malssi-garden-v1';
  // 시험 모드의 시계: 시험 도구에서 고른 날짜·시간만큼 앱 안의 시계를 옮긴다 (시간대·요일·계절·행사가 모두 따라간다)
  if (M.testMode) (function () {
    var off = 0; try { off = parseInt(localStorage.getItem('malssi-mtest-clock') || '0', 10) || 0; } catch (e) {}
    M.realDate = Date; M.clockOff = off;
    if (!off) return;
    var RD = Date;
    var FD = function () {
      if (!(this instanceof FD)) return new RD(RD.now() + off).toString();
      if (!arguments.length) return new RD(RD.now() + off);
      return new (Function.prototype.bind.apply(RD, [null].concat(Array.prototype.slice.call(arguments))))();
    };
    FD.prototype = RD.prototype; FD.now = function () { return RD.now() + off; }; FD.UTC = RD.UTC; FD.parse = RD.parse;
    window.Date = FD;
  })();
  M.$ = function (id) { return document.getElementById(id); };
  // 한자 위에 읽기(후리가나)를 단다. 읽기는 앱의 일본어 낱말 목록(한자 낱말|읽기)에서 찾는다.
  // 동사·형용사는 한자 부분과 바로 뒤 가나 한 글자가 같을 때만 단다 (食べる → 食べます의 食)
  var FURI = null, HANRE = /[\u4e00-\u9fff々]/;
  function furiList() {
    if (FURI) return FURI; FURI = []; var seen = {};
    (window.LANGS && window.LANGS.ja ? window.LANGS.ja.stages : []).forEach(function (st) { (st.items || []).forEach(function (it) {
      var t = String(it.t || '').replace(/[～~]/g, ''), r = String(it.r || '').split(' · ')[0].split('・')[0].replace(/[～~\s]/g, '');
      if (!t || !r || !HANRE.test(t) || /[^\u3040-\u30ff\u4e00-\u9fff々ー]/.test(t) || /[^\u3040-\u30ffー]/.test(r)) return;
      var k = t, rr = r, tail = '';
      while (k.length > 1 && !HANRE.test(k.charAt(k.length - 1)) && k.charAt(k.length - 1) === rr.charAt(rr.length - 1)) { tail = k.charAt(k.length - 1); k = k.slice(0, -1); rr = rr.slice(0, -1); }
      if (/^[\u3040-\u30ff]/.test(k) || !rr || rr === k) return;
      var key = k + '|' + tail; if (seen[key]) return; seen[key] = 1;
      FURI.push({ k: k, r: rr, tail: k === t ? '' : tail });
    }); });
    ('九時:くじ 城:しろ 四時:よじ 七時:しちじ 母:はは 木:き 店:みせ 広場:ひろば 井戸:いど 花火:はなび 手:て 歯:は 金:かね 定食:ていしょく 温泉:おんせん 大丈夫:だいじょうぶ 田中:たなか 山田:やまだ 佐藤:さとう 鈴木:すずき 東京:とうきょう 京都:きょうと 大阪:おおさか 韓国:かんこく 日本:にほん 中国:ちゅうごく 料理:りょうり 学校:がっこう 駅:えき 映画:えいが 先生:せんせい 学生:がくせい 店内:てんない 三線:さんせん 線:せん 手洗:てあら 手伝:てつだ 頑張:がんば 有難:ありがと 貴方:あなた 寿司:すし 鮨:すし 馳走:ちそう 主婦:しゅふ 家族:かぞく 私:わたし 茶:ちゃ 箸:はし 水:みず 子:こ 名前:なまえ 気:き 金曜日:きんようび 木曜日:もくようび 水曜日:すいようび 一:いち 二:に 三:さん 四:よん 五:ご 六:ろく 七:なな 八:はち 九:きゅう 十:じゅう 百:ひゃく 千:せん 万:まん 円:えん 時:じ 分:ふん 人:ひと 日:ひ 月:つき 年:ねん 今日:きょう 明日:あした 昨日:きのう 毎日:まいにち 会社員:かいしゃいん 引越:ひっこ 引:ひ 越:こ 謝:あやま 美:うつく').split(' ').forEach(function (w) { var a = w.split(':'), key = a[0] + '|'; if (!seen[key]) { seen[key] = 1; FURI.push({ k: a[0], r: a[1], tail: '' }); } });
    ['て', 'ま', 'た'].forEach(function (t) { FURI.push({ k: '来', r: 'き', tail: t }); }); FURI.push({ k: '来', r: 'こ', tail: 'な' }); FURI.push({ k: '来', r: 'こ', tail: 'よ' });
    FURI.sort(function (a, b) { return b.k.length - a.k.length || b.tail.length - a.tail.length; });
    return FURI;
  }
  M.furi = function (text) {
    text = String(text == null ? '' : text);
    if (!HANRE.test(text) || (M.P && M.P.set && M.P.set.furi === false)) return M.esc(text);
    var L = furiList(), out = '', i = 0;
    while (i < text.length) {
      if (!HANRE.test(text.charAt(i))) { out += M.esc(text.charAt(i)); i++; continue; }
      var hit = null;
      for (var j = 0; j < L.length; j++) { var e = L[j]; if (text.substr(i, e.k.length) === e.k && (!e.tail || text.charAt(i + e.k.length) === e.tail)) { hit = e; break; } }
      if (!hit) for (j = 0; j < L.length; j++) { e = L[j]; if (e.tail && /[\u3040-\u309f]/.test(e.tail) && text.substr(i, e.k.length) === e.k && /[\u3040-\u309f]/.test(text.charAt(i + e.k.length) || '')) { hit = e; break; } }
      if (hit) { out += '<ruby>' + M.esc(hit.k) + '<rt>' + M.esc(hit.r) + '</rt></ruby>'; i += hit.k.length; }
      else { out += M.esc(text.charAt(i)); i++; }
    }
    return out;
  };
  // ---------- 글꼴 ----------
  M.FONTS = {
    ui: [['jua', 'Jua', '주아 (통통)'], ['gaegu', 'Gaegu', '개구 (손글씨)'], ['gowun', 'Gowun Dodum', '고운돋움 (단정)'], ['himelody', 'Hi Melody', '하이멜로디 (발랄)'], ['poorstory', 'Poor Story', '푸어스토리 (아기자기)'], ['sys', '', '기본 글꼴']],
    ja: [['mplus', 'M PLUS Rounded 1c', 'M PLUS 둥근 고딕 (또렷)'], ['zenmaru', 'Zen Maru Gothic', '젠 마루 고딕 (부드러움)'], ['kosugi', 'Kosugi Maru', '코스기 마루 (깔끔)'], ['kiwimaru', 'Kiwi Maru', '키위 마루 (동글)'], ['hachimaru', 'Hachi Maru Pop', '하치마루 팝 (아주 귀여움)'], ['yusei', 'Yusei Magic', '유세이 매직 (매직펜)'], ['sys', '', '기본 글꼴']],
    zh: [['kuaile', 'ZCOOL KuaiLe', '快乐体 (귀여움)'], ['qingke', 'ZCOOL QingKe HuangYou', '黄油体 (굵고 귀여움)'], ['notosc', 'Noto Sans SC', '思源黑体 (또렷)'], ['sys', '', '기본 글꼴']]
  };
  M.FONT_SIZES = [['s', 0.92, '작게'], ['m', 1, '보통'], ['l', 1.1, '크게'], ['xl', 1.2, '아주 크게']];
  function fontOf(kind, key) { return M.FONTS[kind].filter(function (f) { return f[0] === key; })[0] || M.FONTS[kind][0]; }
  function fontLink(key) {
    if (key === 'sys' || document.getElementById('font-' + key)) return;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'font-' + key; l.href = 'vendor/fonts/' + key + '.css'; document.head.appendChild(l);
  }
  M.applyFonts = function () {
    var s = (M.P && M.P.set) || {}, ui = fontOf('ui', s.fontUI), ja = fontOf('ja', s.fontJa), zh = fontOf('zh', s.fontZh);
    [ui, ja, zh].forEach(function (f) { fontLink(f[0]); });
    fontLink('baloo2');   // 네팔 글자 (화면에 나올 때만 내려받는다)
    var q = function (f) { return f[1] ? '"' + f[1] + '", ' : ''; }, root = document.documentElement.style;
    root.setProperty('--f-ui', q(ui) + q(ja) + 'system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif');
    root.setProperty('--f-ja', q(ja) + q(ui) + '"Hiragino Maru Gothic ProN", "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif');
    root.setProperty('--f-zh', '"Malssi Pinyin", ' + q(zh) + '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif');
    root.setProperty('--f-ne', '"Baloo 2", ' + q(ui) + '"Noto Sans Devanagari", "Kohinoor Devanagari", "Nirmala UI", system-ui, sans-serif');
    var sz = M.FONT_SIZES.filter(function (x) { return x[0] === s.fontSize; })[0] || M.FONT_SIZES[1];
    root.setProperty('--fs', sz[1]);
    M.uiFont = q(ui) + q(ja) + 'system-ui, sans-serif';
  };
  M.fz = function (text, lang) { return lang === 'ja' ? M.furi(text) : lang === 'ne' ? neRuby(text) : M.esc(text); };
  // 네팔어: 낱말 아래에 한글 발음을 단다 (설정에서 끌 수 있다. 글자를 배우는 단계에서는 M.noRead 로 끈다)
  function neRuby(text) {
    var R = window.NE_R || {}, s = M.P && M.P.set;
    if (M.noRead || (s && s.neRead === false)) return M.esc(text);
    return String(text == null ? '' : text).split(/(\s+)/).map(function (w) {
      var h = R[w.replace(/[\u0964\u0965]|[^\u0900-\u097f]/g, '')];
      return h ? '<span class="ner">' + M.esc(w) + '<span class="nr">' + h + '</span></span>' : M.esc(w);
    }).join('');
  }
  // 읽기를 따로 붙이지 않는 자리(놀이 문장 등): 네팔어만 발음을 달고, 나머지는 글자 그대로
  M.tz = function (text, lang) { return lang === 'ne' ? neRuby(text) : M.esc(text); };
  // 낱말 사이 띄어쓰기
  M.sepOf = function (lang) { return ((window.LANGS || {})[lang] || {}).sep || ''; };
  // 글자 단위로 나누기. 네팔 글자는 모음표와 붙여 쓴 글자가 떨어지지 않게 한 덩어리씩 나눈다
  var NE_CH = /[\u0904-\u0939\u0958-\u0961](?:\u094d[\u200c\u200d]?[\u0915-\u0939])*(?:[\u093e-\u094c])?(?:\u094d)?[\u0901-\u0903]*|[\s\S]/g;
  M.chars = function (text, lang) { text = String(text || ''); return lang === 'ne' ? text.match(NE_CH) || [] : Array.from(text); };
  // 네팔 글자 단계를 웬만큼 끝냈는지. 그 전에는 받아쓰기·글자 놀이를 한글 소리로 낸다
  M.neLetters = function () {
    var L = (window.LANGS || {}).ne, pr = (M.P.prog || {}).ne || {}; if (!L) return false;
    return L.stages.filter(function (s) { return s.kana && pr[s.id]; }).length >= 10;
  };
  // 받아쓰기·글자 놀이에 쓸 네팔 낱말 조각. 알맞지 않으면 null
  M.neUnits = function (it) {
    if (!it || it.kana) return null;
    if (M.neLetters()) return /^[\u0900-\u0963\u0970-\u097f]+$/.test(it.t) ? M.chars(it.t, 'ne') : null;
    var h = String(it.r || '').split(' · ')[0]; return /^[가-힣]+$/.test(h) ? h.split('') : null;
  };
  // 희귀도: 값(또는 물고기 등급)으로 ★1~4
  M.rarity = function (price, r) {
    var n = r ? (r >= 3 ? (price >= 300 ? 4 : 3) : r) : price >= 400 ? 4 : price >= 150 ? 3 : price >= 40 ? 2 : 1;
    return { n: n, stars: '★★★★'.slice(0, n), name: ['', '흔함', '조금 귀함', '귀함', '전설'][n] };
  };
  // 화면 가운데에 잠깐 뜨는 효과 (레시피 배움, 귀한 물건 등). 누르면 바로 사라진다
  M.fxPop = function (o) {
    var el = document.createElement('div'); el.className = 'fxpop';
    el.innerHTML = '<div class="fxin"><div class="fxart">' + (o.bg ? '<img class="fxbg" src="img/w/' + o.bg + '.png" alt="">' : '') + (o.img ? '<img class="fxmain" src="' + o.img + '" alt="">' : '') + '</div>' + (o.title ? '<b>' + o.title + '</b>' : '') + (o.sub ? '<small>' + o.sub + '</small>' : '') + '</div>';
    document.body.appendChild(el); var t = setTimeout(function () { el.remove(); }, o.ms || 2400);
    el.onclick = function () { clearTimeout(t); el.remove(); };
    return el;
  };
  // 작은 그림이 화면 위로 떠올랐다 사라진다 (하트, 잠자리채 등)
  M.fxFloat = function (name, size) {
    var el = document.createElement('img'); el.className = 'fxfloat'; el.src = 'img/w/' + name + '.png'; el.alt = '';
    if (size) { el.style.width = size + 'px'; el.style.height = size + 'px'; }
    document.body.appendChild(el); setTimeout(function () { el.remove(); }, 1500);
  };
  M.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  M.fmt = function (n) { return Number(n || 0).toLocaleString('ko-KR'); };
  M.rand = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  M.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  M.shuffle = function (arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  M.fast = false;   // 자동 점검 때 기다림을 없앤다
  M.wait = function (ms) { return new Promise(function (r) { setTimeout(r, M.fast ? 0 : ms); }); };

  // ---------- 날짜 ----------
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  M.today = function () { return ymd(M.now()); };
  M.ymd = ymd;
  M.now = function () { return new Date(Date.now() + (M.dayShift || 0) * 86400000); };
  M.dayShift = 0;   // 자동 점검에서 날짜를 옮겨 볼 때 쓴다
  M.addDays = function (s, n) { var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2] + n); return ymd(d); };
  M.daysBetween = function (a, b) { var pa = a.split('-'), pb = b.split('-'); return Math.round((new Date(+pb[0], +pb[1] - 1, +pb[2]) - new Date(+pa[0], +pa[1] - 1, +pa[2])) / 86400000); };
  M.weekStart = function (s) { var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); var w = (d.getDay() + 6) % 7; return M.addDays(s, -w); };

  // ---------- 저장 ----------
  M.defaults = function () {
    return {
      v: 3, started: false, lang: 'ja', petName: '말랑이',
      water: 30, coins: 60, fp: 0, xp: 0,
      prog: { ja: {}, en: {}, zh: {} }, srs: {},
      streak: 0, best: 0, lastDay: '', freeze: 0, miles: {},
      log: {},
      daily: { day: '', quests: [], bigClaimed: false, gift: false },
      week: { start: '', claimed: false },
      garden: { cells: [], open: 20 },
      pet: { lv: 1, exp: 0, full: 70, fullAt: Date.now(), petDay: '', petN: 0 },
      room: { owned: {}, placed: {} },
      rewards: [],   // 선물은 관리자가 넣는다 (예시 선물은 넣지 않는다)
      coupons: [],
      admin: { pin: '', weekBonus: 30, rate: 10 },
      requests: [],
      gifts: [],
      set: { sound: true, autoAudio: true, tapCheck: true, speak: true, furi: true, fontUI: 'jua', fontJa: 'mplus', fontZh: 'kuaile', fontSize: 'm', neRead: true, rate: 0.9, autoFS: true, wake: true, goal: 2, bgm: true, bgmVol: 0.2 },
      ui: { installDismissed: false, seenGarden: false, seenHome: false, seenShop: false },
      stats: { lessons: 0, perfect: 0, merges: 0, harvest: 0, golden: 0, speak: 0, correct: 0 }
    };
  };
  function merge(base, saved) {
    Object.keys(saved || {}).forEach(function (k) {
      var v = saved[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], v);
      else base[k] = v;
    });
    return base;
  }
  M.load = function () {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    M.P = merge(M.defaults(), raw || {});
    var g = M.P.garden;
    if (!Array.isArray(g.cells)) g.cells = [];   // 밭 줄 수 맞추기는 garden.js 가 한다
    migrate(M.P); migrate3(M.P); migrate4(M.P);
    // 숫자가 깨진 재화(NaN 등)는 0으로 되돌린다
    ['water', 'coins', 'fp', 'xp'].forEach(function (k) { if (typeof M.P[k] !== 'number' || !isFinite(M.P[k])) M.P[k] = 0; });
    if (M.enPron) M.enPron();
    Object.keys(window.LANGS || {}).forEach(function (c) { if (!M.P.prog[c]) M.P.prog[c] = {}; });   // 새 과목(아이 모드 수학·국어·영어)도 기록 자리를 만든다
    if (M.applyFonts) M.applyFonts();
  };
  // 단계 번호가 바뀐 판(v1 → v2)의 진행 기록을 옮긴다
  function migrate(P) {
    if ((P.v || 1) >= 2) return;
    var old = P.prog || {}, np = { ja: {}, en: {}, zh: {} };
    Object.keys(old.ja || {}).forEach(function (id) {
      var m = id.match(/^ja-1-(\d)$/);
      if (m) { var n = +m[1]; np.ja['ja-1-' + (n * 2 - 1)] = old.ja[id]; np.ja['ja-1-' + (n * 2)] = old.ja[id]; }
      else np.ja[id] = old.ja[id];
    });
    ['en', 'zh'].forEach(function (c) {
      Object.keys(old[c] || {}).forEach(function (id) {
        var m = id.match(/^(\w+)-(\d+)-(\d+)$/);
        if (m) np[c][m[1] + '-' + (+m[2] + 1) + '-' + m[3]] = old[c][id];
      });
    });
    P.prog = np; P.v = 2;
  }
  // v2 → v3: 단계 번호(ja-1-3) 대신 단계 이름(ja:さ행)으로 기록한다
  var V2_TITLES = {"ja-1-1": "あ행", "ja-1-2": "か행", "ja-1-3": "さ행", "ja-1-4": "た행", "ja-1-5": "な행", "ja-1-6": "は행", "ja-1-7": "ま행", "ja-1-8": "や행", "ja-1-9": "ら행", "ja-1-10": "わ·を·ん", "ja-2-1": "하루 인사", "ja-2-2": "고마워요·미안해요", "ja-2-3": "네·아니요", "ja-2-4": "이것·저것", "ja-3-1": "숫자 1 ~ 5", "ja-3-2": "숫자 6 ~ 10", "ja-3-3": "먹고 마시기", "ja-3-4": "식당에서", "ja-4-1": "자기소개", "ja-4-2": "우리 가족", "ja-4-3": "좋아하는 것", "ja-4-4": "어디에 있어요?", "en-1-1": "f 와 p", "en-1-2": "r 과 l", "en-1-3": "b · v · th", "en-2-1": "만나고 헤어질 때", "en-2-2": "고마워요·미안해요", "en-2-3": "네·아니요", "en-2-4": "안부 묻기", "en-3-1": "숫자 1 ~ 5", "en-3-2": "숫자 6 ~ 10", "en-3-3": "색깔", "en-3-4": "동물과 자연", "en-4-1": "마실 것", "en-4-2": "먹을 것", "en-4-3": "카페에서", "en-4-4": "식당에서", "en-5-1": "가족", "en-5-2": "우리 집", "en-5-3": "하는 일", "en-5-4": "어디에 있어요?", "zh-1-1": "네 가지 성조", "zh-1-2": "성조 연습", "zh-1-3": "병음 읽기 ①", "zh-1-4": "병음 읽기 ②", "zh-2-1": "만나고 헤어질 때", "zh-2-2": "고마워요·미안해요", "zh-2-3": "나·너·그", "zh-2-4": "이것·저것", "zh-3-1": "숫자 1 ~ 5", "zh-3-2": "숫자 6 ~ 10", "zh-3-3": "오늘·내일", "zh-3-4": "물건 사기", "zh-4-1": "마실 것·먹을 것", "zh-4-2": "먹고 마시기", "zh-4-3": "좋아하는 음식", "zh-4-4": "식당에서", "zh-5-1": "자기소개", "zh-5-2": "우리 가족", "zh-5-3": "좋아하는 것", "zh-5-4": "어디에 있어요?"};
  function migrate3(P) {
    if ((P.v || 1) >= 3) return;
    ['ja', 'en', 'zh'].forEach(function (c) {
      var o = P.prog[c] || {}, n = {};
      Object.keys(o).forEach(function (id) { var t = V2_TITLES[id]; if (t) n[c + ':' + t] = o[id]; else if (id.indexOf(':') > 0) n[id] = o[id]; });
      P.prog[c] = n;
    });
    if (P.last) Object.keys(P.last).forEach(function (c) { var t = V2_TITLES[P.last[c]]; if (t) P.last[c] = c + ':' + t; });
    P.v = 3;
  }
  // v3 → v4: 처음부터 들어 있던 예시 선물을 지운다. 이름·점수를 하나라도 고쳤거나 새로 넣은 선물이 있으면 그대로 둔다
  var SAMPLE_R = { r1: '어깨 안마 10분|100', r2: '설거지 면제권|200', r3: '커피 기프티콘|300', r4: '케이크 쿠폰|500', r5: '외식 한 번|1500', r6: '갖고 싶은 선물|3000',
    k1: '아이스크림 하나|100', k2: '놀이터 30분 더|200', k3: '만화 한 편 더|300', k4: '좋아하는 간식|500', k5: '게임 30분|800', k6: '장난감 고르기|3000' };
  function migrate4(P) {
    if ((P.v || 1) >= 4) return;
    var R = P.rewards || [];
    if (R.length && R.every(function (r) { return SAMPLE_R[r.id] === r.name + '|' + r.price; })) P.rewards = [];
    P.v = 4;
  }
  // 받침에 맞는 조사를 붙인다: M.j('토끼', '를', '을')가 아니라 M.j(낱말, 받침 있을 때, 받침 없을 때)
  // 조사만 돌려준다 (낱말을 <b> 등으로 감쌀 때)
  M.jp = function (w, withB, noB) { w = String(w || ''); return M.j(w, withB, noB).slice(w.length); };
  M.j = function (w, withB, noB) {
    w = String(w || ''); var c = w.charCodeAt(w.length - 1) - 0xAC00;
    var has = c >= 0 && c <= 11171 ? c % 28 !== 0 : false;
    return w + (has ? withB : noB);
  };
  // 저장 공간이 모자라면 게임 기록이 먼저다: 사진첩의 오래된 사진부터 덜어 내고 다시 저장한다 (사진은 많아야 12장이라 반복도 12번까지)
  M.save = function () {
    var txt; try { txt = JSON.stringify(M.P); } catch (e) { return; }
    for (var i = 0; i < 13; i++) {
      try { localStorage.setItem(KEY, txt); return; } catch (e) { if (!(M.photoTrim && M.photoTrim())) return; }
    }
  };
  M.exportData = function () { return JSON.stringify({ app: 'malssi-garden', at: new Date().toISOString(), data: M.P }); };
  M.importData = function (text) {
    var o = JSON.parse(text);
    if (!o || o.app !== 'malssi-garden' || !o.data) throw new Error('bad');
    M.P = merge(M.defaults(), o.data); M.save(); if (M.applyFonts) M.applyFonts(); if (M.enPron) M.enPron();
  };
  M.reset = function () {
    // 새로고침할 때 pagehide 저장이 지운 기록을 다시 써 넣지 않게 저장을 멈춘다
    M.save = function () {};
    try { localStorage.removeItem(KEY); } catch (e) {}
  };

  // ---------- 재화 ----------
  // 토끼 레벨이 오를수록 물방울을 더 받는다
  M.petBonus = function () { return Math.min(40, (M.P.pet.lv - 1) * 3); };
  M.give = function (o, why) {
    var P = M.P;
    if (o.water) P.water += o.water;
    if (o.coins) P.coins += o.coins;
    if (o.fp) P.fp += o.fp;
    if (o.freeze) P.freeze = Math.min(3, P.freeze + o.freeze);
    M.save(); M.paintTop(true);
  };
  M.spend = function (kind, n) {
    if (typeof n !== 'number' || !(n >= 0) || !(M.P[kind] >= n)) return false;
    M.P[kind] -= n; M.save(); M.paintTop(); return true;
  };
  M.rewardHtml = function (o) {
    var a = [];
    if (o.water) a.push('<span class="rw"><img src="img/water.png" alt="">' + M.fmt(o.water) + '</span>');
    if (o.coins) a.push('<span class="rw"><img src="img/coin.png" alt="">' + M.fmt(o.coins) + '</span>');
    if (o.fp) a.push('<span class="rw fp"><img src="img/flower-point.png" alt="">' + M.fmt(o.fp) + '</span>');
    if (o.freeze) a.push('<span class="rw">🧊 보호권 ' + o.freeze + '</span>');
    return a.join('');
  };
  M.paintTop = function (bump) {
    var P = M.P;
    var set = function (id, v) { var el = M.$(id); if (!el) return; if (el.textContent !== String(v) && bump) { el.parentNode.classList.remove('bump'); void el.offsetWidth; el.parentNode.classList.add('bump'); } el.textContent = v; };
    var tf = M.testMode ? function (n) { return n >= 10000 ? Math.floor(n / 1000) / 10 + '만' : M.fmt(n); } : M.fmt;   // 시험 모드는 재화가 많아 위쪽 줄이 넘치지 않게 줄여 쓴다
    set('tStreak', P.streak); set('tWater', tf(P.water)); set('tCoin', tf(P.coins)); set('tFp', tf(P.fp));
    var s = M.$('tStreakBox'); if (s) s.classList.toggle('cold', P.lastDay !== M.today());
  };

  // ---------- 하루 기록·연속 학습 ----------
  M.logDay = function (d) { var t = M.today(); var L = M.P.log[t] || (M.P.log[t] = { l: 0, xp: 0, w: 0 }); Object.keys(d).forEach(function (k) { L[k] = (L[k] || 0) + d[k]; }); };
  // 앱을 열 때: 빠진 날이 있으면 보호권을 쓰거나 연속 기록을 끊는다. 알릴 내용을 돌려준다.
  M.checkStreak = function () {
    var P = M.P, t = M.today();
    if (!P.lastDay || P.streak === 0) return null;
    var gap = M.daysBetween(P.lastDay, t) - 1;   // 공부하지 않고 지나간 날 수
    if (gap <= 0) return null;
    if (P.freeze >= gap) {
      P.freeze -= gap; P.lastDay = M.addDays(t, -1); M.save();
      return { kind: 'saved', n: gap };
    }
    var lost = P.streak; P.streak = 0; M.save();
    return { kind: 'lost', n: lost };
  };
  var MILES = [[3, 5], [7, 15], [14, 30], [30, 80], [50, 120], [100, 300], [200, 500], [365, 1000]];
  M.milestones = MILES;
  // 레슨을 끝냈을 때 호출. 새로 늘었으면 true
  M.markStudy = function () {
    var P = M.P, t = M.today();
    if (P.lastDay === t) return false;
    if (P.lastDay === M.addDays(t, -1)) P.streak += 1; else P.streak = 1;
    P.lastDay = t; P.best = Math.max(P.best, P.streak);
    M.save(); return true;
  };
  M.pendingMilestone = function () {
    var P = M.P;
    for (var i = 0; i < MILES.length; i++) if (P.streak >= MILES[i][0] && !P.miles[MILES[i][0]]) return MILES[i];
    return null;
  };

  // ---------- 주간 목표 ----------
  M.weekDays = function () {
    var P = M.P, ws = M.weekStart(M.today()), n = 0;
    for (var i = 0; i < 7; i++) { var d = M.addDays(ws, i), L = P.log[d]; if (L && L.l > 0) n++; }
    return n;
  };
  M.weekState = function () {
    var P = M.P, ws = M.weekStart(M.today());
    if (P.week.start !== ws) { P.week = { start: ws, claimed: false }; M.save(); }
    return { days: M.weekDays(), need: 5, claimed: P.week.claimed, bonus: P.admin.weekBonus };
  };

  // ---------- 오늘의 퀘스트 ----------
  M.speechOK = function () { if (M.P && ((window.LANGS || {})[M.P.lang] || {}).nospeak) return false; return !!(window.SpeechRecognition || window.webkitSpeechRecognition); };
  var QUESTS = {
    lesson: { needs: [2, 3], text: function (n) { return '레슨 ' + n + '판 끝내기'; }, icon: '📖' },
    perfect: { needs: [1], text: function () { return '실수 없이 레슨 끝내기'; }, icon: '⭐' },
    listen: { needs: [5, 8], text: function (n) { return '듣기 문제 ' + n + '개 맞히기'; }, icon: '🎧' },
    speak: { needs: [2, 3], text: function (n) { return '따라 말하기 ' + n + '번 성공'; }, icon: '🎤', ok: function () { return M.speechOK() && M.P.set.speak; } },
    merge: { needs: [5, 8], text: function (n) { return '정원에서 ' + n + '번 합치기'; }, icon: '🌱' },
    feed: { needs: [1], text: function () { return M.P.petName + '에게 먹이 주기'; }, icon: '🥕' },
    combo: { needs: [5, 8], text: function (n) { return n + '문제 연속으로 맞히기'; }, icon: '🔥', max: true },
    review: { needs: [1], text: function () { return '복습 1판 하기'; }, icon: '🔁', ok: function () { return M.learnedCount() >= 6; } },
    harvest: { needs: [2], text: function (n) { return '정원에서 ' + n + '번 팔기'; }, icon: '🧺' },
    order: { needs: [2, 3], text: function (n) { return '손님 의뢰 ' + n + '개 채우기'; }, icon: '📦' },
    craft: { needs: [1], text: function () { return '작업대에서 1개 만들기'; }, icon: '🛠️', ok: function () { return (M.P.garden.lv || 1) >= 4; } }
  };
  M.QUESTS = QUESTS;
  M.dailyState = function () {
    var P = M.P, t = M.today();
    if (P.daily.day !== t) {
      var pool = Object.keys(QUESTS).filter(function (k) { return k !== 'lesson' && (!QUESTS[k].ok || QUESTS[k].ok()); });
      var chosen = ['lesson'].concat(M.shuffle(pool).slice(0, 2));
      P.daily = { day: t, bigClaimed: false, gift: false, quests: chosen.map(function (id) { return { id: id, need: M.pick(QUESTS[id].needs), have: 0, claimed: false }; }) };
      M.save();
    }
    return P.daily;
  };
  M.quest = function (id, n) {
    var D = M.dailyState(), changed = false;
    D.quests.forEach(function (q) {
      if (q.id !== id || q.have >= q.need) return;
      var before = q.have;
      q.have = QUESTS[id].max ? Math.max(q.have, n) : q.have + (n || 1);
      q.have = Math.min(q.have, q.need);
      if (q.have >= q.need && before < q.need) { changed = true; M.toast(QUESTS[id].icon + ' 퀘스트 완료! 상자를 열어 보세요'); }
    });
    M.save(); if (M.paintBadges) M.paintBadges();
    return changed;
  };
  M.questReady = function () {
    var D = M.dailyState(), n = 0;
    D.quests.forEach(function (q) { if (q.have >= q.need && !q.claimed) n++; });
    if (D.quests.every(function (q) { return q.claimed; }) && !D.bigClaimed) n++;
    var W = M.weekState(); if (W.days >= W.need && !W.claimed) n++;
    if (M.pendingMilestone()) n++;
    return n;
  };
  // 상자에서 나오는 보상. 무엇이 나올지 몰라야 재미있다.
  M.rollChest = function (big) {
    var r = Math.random(), o = {};
    if (big) {
      o.water = M.rand(30, 60); o.coins = M.rand(30, 70);
      o.fp = M.rand(3, 6); if (r < 0.15) o.fp += 10;
      if (Math.random() < 0.2) o.freeze = 1;
    } else {
      if (r < 0.45) o.water = M.rand(15, 30);
      else if (r < 0.85) o.coins = M.rand(15, 40);
      else { o.fp = M.rand(1, 3); o.water = 10; }
    }
    return o;
  };

  // ---------- 복습 (간격 반복) ----------
  var GAP = [0, 1, 2, 4, 7, 15, 30];
  // 네팔 글자(म)와 낱말(म 나)은 모양이 같아서 글자 단계 것은 이름을 다르게 한다
  M.itemKey = function (it) { return it.lang + ':' + (it.kana && it.lang === 'ne' ? '~' : '') + it.t; };
  // 소리 비교용 열쇠: 보기·짝 맞추기에서 똑같이 들리는 낱말을 거른다.
  // 중국어는 한자가 달라도 병음이 같으면(他·她, 在·再) 같은 소리로 본다.
  // 영어 발음 표시: 'ko' 한글 발음, 'ipa' 발음기호, 'both' 둘 다(기본). 낱말의 r(읽기)을 골라 둔다
  M.enPron = function () {
    var m = (M.P && M.P.set && M.P.set.enPron) || 'both', L = window.LANGS && window.LANGS.en; if (!L || !L.stages) return;
    L.stages.forEach(function (s) { (s.items || []).forEach(function (it) { if (!it.ip) return; var ip = '/' + it.ip.replace(/ /g, '\u00a0') + '/'; it.r = m === 'ko' ? it.rk : m === 'ipa' ? ip : it.rk + ' · ' + ip; }); });
  };
  M.sndKey = function (x) {
    var b = x.say || x.t || '';
    if (x.lang === 'zh' && x.r && !x.kana) { var r0 = String(x.r).split(' · ')[0]; if (/[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/i.test(r0)) b = r0; }
    // 네팔어: 글자가 달라도 소리가 같은 것(इ·ई, उ·ऊ, श·ष·स)은 같은 소리로 본다
    if (x.lang === 'ne') b = String(b).replace(/ई/g, 'इ').replace(/ऊ/g, 'उ').replace(/[शष]/g, 'स').replace(/ी/g, 'ि').replace(/ू/g, 'ु');
    return String(b).toLowerCase().replace(/[\s。.!?？！、,~～]/g, '');
  };
  M.srsHit = function (it, ok) {
    var k = M.itemKey(it), s = M.P.srs[k] || [0, 0];
    if (!s[3]) s[3] = Date.now();
    // 맞힌 단계 올리기는 하루에 한 번만 (한 판에서 여러 번 맞혀도 다음 복습이 너무 멀어지지 않게)
    if (ok) { var td = M.today(); if (s[5] !== td) { s[0] = Math.min(6, s[0] + 1); s[5] = td; } s[1] = Date.now() + GAP[s[0]] * 86400000; }
    else { s[0] = 0; s[1] = Date.now(); s[2] = (s[2] || 0) + 1; s[4] = Date.now(); }
    M.P.srs[k] = s;
  };
  M.learnedItems = function (lang) {
    var L = window.LANGS[lang], out = [];
    L.stages.forEach(function (s) { if (M.P.prog[lang][s.id]) out = out.concat(s.items); });
    return out;
  };
  // 자주 틀린 낱말 (틀린 횟수가 많고 아직 덜 외운 순)
  M.missedItems = function (lang, n) {
    return M.learnedItems(lang).filter(function (it) { var s = M.P.srs[M.itemKey(it)]; return s && (s[2] || 0) > 0 && s[0] < 4; })
      .sort(function (a, b) { var x = M.P.srs[M.itemKey(a)], y = M.P.srs[M.itemKey(b)]; return (y[2] - x[2]) || (x[0] - y[0]); }).slice(0, n || 20);
  };
  // 이번 주(월~일) 공부 요약
  M.weekReport = function (lang) {
    lang = lang || M.P.lang; var P = M.P, ws = M.weekStart(M.today()), t0 = new Date(ws.replace(/-/g, '/')).getTime(), days = [], lessons = 0;
    for (var i = 0; i < 7; i++) { var d = M.addDays(ws, i), l = (P.log[d] || {}).l || 0; days.push(l); lessons += l; }
    var learned = M.learnedItems(lang), fresh = learned.filter(function (it) { var s = P.srs[M.itemKey(it)]; return s && s[3] >= t0; });
    var missed = M.missedItems(lang, 8).map(function (it) { var s = P.srs[M.itemKey(it)]; return { t: it.t, k: it.k, r: it.r || '', n: s[2] }; });
    var strong = learned.filter(function (it) { var s = P.srs[M.itemKey(it)]; return s && s[0] >= 4; }).length;
    return { week: ws, lang: lang, days: days, lessons: lessons, studyDays: days.filter(function (x) { return x > 0; }).length, fresh: fresh.length, freshList: fresh.slice(-12).map(function (it) { return it.t + ' = ' + it.k; }), missed: missed, total: learned.length, strong: strong, streak: P.streak || 0 };
  };
  M.learnedCount = function (lang) {
    if (lang) return M.learnedItems(lang).length;
    return M.langList().reduce(function (n, l) { return n + (M.P.prog[l] ? M.learnedItems(l).length : 0); }, 0);
  };
  // 하루 복습 상한: 복습할 낱말이 많이 쌓여도 하루 30개까지만 권한다 (더 하고 싶으면 계속할 수 있다)
  M.REVIEW_CAP = 30;
  M.reviewUsed = function () { var r = M.P.rev || {}; return r.d === M.today() ? r.n : 0; };
  M.reviewLeft = function () { return Math.max(0, M.REVIEW_CAP - M.reviewUsed()); };
  M.reviewDone = function (n) { var r = M.P.rev = M.P.rev || {}; if (r.d !== M.today()) { r.d = M.today(); r.n = 0; } r.n += n; };
  M.dueItems = function (lang) {
    var now = Date.now();
    return M.learnedItems(lang).filter(function (it) { var s = M.P.srs[M.itemKey(it)]; return !s || s[1] <= now; });
  };

  // ---------- 효과음 ----------
  var ac = null;
  function actx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, t0, dur, type, vol) {
    var c = actx(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, c.currentTime + t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
  }
  // 효과음 파일 (uisfx 의 CC0 소리, sfx/LICENSE-AUDIO.txt). 분위기는 설정에서 고른다. 불러오기 전이나 실패하면 예전 소리(tone)로 낸다
  var SFX = { ok: 'success', bad: 'error', pop: 'drop', merge: 'snap', coin: 'reward', win: 'level-up', tap: 'press' };
  // 아기자기(cute) 분위기에만 있는 소리 (fastmotion SFX Kit, CC0). 다른 분위기에서는 오른쪽 이름의 소리로 낸다
  var SFX_MORE = { cast: 'tap', splash: 'pop', reel: 'tap', catch: 'ok', sparkle: 'merge', whoosh: 'tap', poof: 'pop', bell: 'coin', page: 'tap', boing: 'pop', step: 'tap' };
  var SFX_CUTE = Object.keys(SFX_MORE);
  // 정원(garden) 분위기: Stable Audio 3 로 만든 소리 (sfx/LICENSE-AUDIO.txt). 여기 없는 소리는 아기자기(cute) 소리를 쓴다
  var GARDEN_HAS = { ok: 1, bad: 1, win: 1, coin: 1, tap: 1 };
  M.SFX_THEMES = [['garden', '정원'], ['cute', '아기자기'], ['rubber', '말랑'], ['glass', '반짝'], ['arcade', '오락실'], ['soft', '포근'], ['beep', '예전 소리']];
  var bufs = {}, loading = {};
  function loadTheme(th) {
    var c = actx(); if (!c || loading[th] || th === 'beep') return; loading[th] = true; bufs[th] = bufs[th] || {};
    Object.keys(SFX).concat(th === 'cute' || th === 'garden' ? SFX_CUTE : []).forEach(function (k) {
      var dir = th === 'garden' && !GARDEN_HAS[k] ? 'cute' : th;
      fetch('sfx/' + dir + '/' + (SFX[k] || k) + '.mp3').then(function (r) { return r.arrayBuffer(); })
        .then(function (b) { return new Promise(function (ok, no) { c.decodeAudioData(b, ok, no); }); })
        .then(function (buf) { bufs[th][k] = buf; }).catch(function () {});
    });
  }
  M.sfxTheme = function () { return (M.P && M.P.set.sfx) || 'garden'; };
  M.sfx = function (name, vol) {
    if (!M.P || !M.P.set.sound) return;
    var th = M.sfxTheme(), b = bufs[th] && bufs[th][name];
    if (!b && SFX_MORE[name]) { loadTheme(th); name = SFX_MORE[name]; b = bufs[th] && bufs[th][name]; }
    if (b) { try { var c = actx(), src = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.7 * (vol || 1); src.buffer = b; src.connect(g); g.connect(c.destination); src.start(); return; } catch (e) {} }
    loadTheme(th);
    try {
      if (name === 'ok') { tone(784, 0, 0.12); tone(1175, 0.09, 0.2); }
      else if (name === 'bad') { tone(220, 0, 0.18, 'triangle', 0.2); tone(180, 0.12, 0.22, 'triangle', 0.2); }
      else if (name === 'pop') { tone(520, 0, 0.08, 'sine', 0.15); tone(880, 0.05, 0.1, 'sine', 0.12); }
      else if (name === 'merge') { tone(660, 0, 0.1); tone(880, 0.07, 0.1); tone(1320, 0.14, 0.18); }
      else if (name === 'coin') { tone(1320, 0, 0.08, 'square', 0.06); tone(1760, 0.07, 0.15, 'square', 0.06); }
      else if (name === 'win') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.25); }); }
      else if (name === 'tap') { tone(600, 0, 0.05, 'sine', 0.08); }
    } catch (e) {}
  };
  // ---------- 배경음악 ----------
  // 곡은 sfx/music/ 에 두고 TRACKS 에 적는다. 배우기 지도와 마을에서만 작게 틀고, 레슨·놀이·낚시·땅굴·곤충 배틀 중,
  // 다른 화면, 앱을 내렸을 때는 서서히 끈다(돌아오면 듣던 자리부터). 주민이 말할 때는 소리를 줄인다.
  // - 제미나이 곡(loop 없음): 원곡을 처음부터 끝까지 한 번 틀고, 끝이 작아지기 시작하는 때(tail 초 전)에 다음 곡을 처음부터 겹쳐 시작한다.
  //   다음 곡이 지금 곡과 같으면 그 곡을 처음부터 다시 튼다. (사용자 말 2027-01-01: "끝까지 틀면 또 자연스레 처음부터 틀고")
  // - loop: true 곡(garden1, 끝과 처음이 이어지게 다듬은 50초): 두 번 돌고 3초 겹쳐 넘어간다.
  // 곡 고르기: 밤(20~5시) 곡 → 날씨 곡 → 달력(calendar.js id, 겹치면 lv 큰 것이 3번에 2번) 곡 순서로 지금 맞는 것이 있으면 4번에 3번은 그 곡, 1번은 정원 곡.
  // 메모리: 긴 곡은 풀어 두면 크므로(32kHz 로 풀어 2분 곡 약 32MB), 다음 곡 파일은 일찍 받아 두되 푸는 것(decode)은 넘어가기 30초 전에 하고,
  // 지금·다음 곡 말고는 버린다. 그래서 한꺼번에 풀려 있는 곡은 많아야 둘이다.
  // 정원 곡은 sw.js IMGS 에 넣어 미리 받고, 나머지는 처음 필요할 때 받는다(파일을 바꾸면 이름을 바꾼다: 폰이 예전 파일을 계속 쓰지 않게).
  var TRACKS = [
    { id: 'garden1', f: 'sfx/music/garden1.mp3', pool: 'garden', loop: true },   // Stable Audio 3
    { id: 'garden2', f: 'sfx/music/garden2-long.mp3', pool: 'garden', tail: 5 },   // 제미나이(Lyria 3) 1번
    { id: 'garden3', f: 'sfx/music/garden3-long.mp3', pool: 'garden', tail: 5.2 },   // 제미나이(Lyria 3) 2번
    // 아래는 계절·행사·날씨·밤 곡 (모두 제미나이 Lyria 3, 2027-01-01)
    // lv: 달력 곡끼리 겹치면 큰 수가 3번에 2번 (행사 3·2 > 계절 1). 크리스마스 곡은 12월(xmasdeco)만, 1~2월은 설날 곡과 겨울 곡
    { id: 'night', f: 'sfx/music/night-long.mp3', night: true, tail: 3 },
    { id: 'rain', f: 'sfx/music/rain-long.mp3', wx: 'rain', tail: 3.5 },
    { id: 'newyear', f: 'sfx/music/newyear-long.mp3', cal: 'newyear', lv: 3, tail: 3 },
    { id: 'xmas', f: 'sfx/music/xmas-long.mp3', cal: 'xmasdeco', lv: 2, tail: 3 },
    { id: 'chuseok', f: 'sfx/music/chuseok-long.mp3', cal: 'songpyeon', lv: 2, tail: 3 },
    { id: 'winter', f: 'sfx/music/winter-long.mp3', cal: 'winter', lv: 1, wx: 'snow', tail: 3 },   // 눈 오는 날에는 날씨 곡으로도 나온다
    { id: 'spring', f: 'sfx/music/spring-long.mp3', cal: 'spring', lv: 1, tail: 3 },
    { id: 'summer', f: 'sfx/music/summer-long.mp3', cal: 'summer', lv: 1, tail: 3 },
    { id: 'autumn', f: 'sfx/music/autumn-long.mp3', cal: 'autumn', lv: 1, tail: 3 }
  ];
  var XF = 3, LOOPS = 2, DECODE_AHEAD = 30;
  var BGM = { raw: {}, bufs: {}, loading: {}, decoding: {}, fails: {}, cur: null, old: null, xfUntil: 0, nextId: null, firstId: null, saved: null, unlocked: false };
  M.BGM_TRACKS = TRACKS;
  M.bgmPick = function (except) { return bgmPick(except); };   // 시험용: 지금 고를 곡
  M.bgmState = function () { return { cur: BGM.cur && BGM.cur.id, next: BGM.nextId, decoded: Object.keys(BGM.bufs), fetched: Object.keys(BGM.raw) }; };   // 시험용
  function bgmWanted() {
    var P = M.P, bc = document.body.classList;
    if (!P || P.set.bgm === false || M.adminOnly || document.visibilityState !== 'visible' || !BGM.unlocked) return false;
    if (bc.contains('in-lesson') || bc.contains('in-mini') || bc.contains('admin-only')) return false;
    if (document.getElementById('fishing') || document.getElementById('digGame') || document.getElementById('bbattle')) return false;
    var t = M.curTab ? M.curTab() : 'learn';
    return t === 'learn' || t === 'garden';
  }
  function bgmLevel() {
    var v = M.P && typeof M.P.set.bgmVol === 'number' ? M.P.set.bgmVol : 0.2;
    var talking = false; try { talking = !!(window.speechSynthesis && speechSynthesis.speaking); } catch (e) {}
    return talking ? v * 0.35 : v;
  }
  function trk(id) { for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === id) return TRACKS[i]; return null; }
  function usable(t) { return !!t && (BGM.fails[t.id] || 0) < 3; }
  function bgmPick(except) {
    var now = M.now ? M.now() : new Date(), h = now.getHours(), night = h >= 20 || h < 5, wx = '';
    try { wx = M.weather ? M.weather() : ''; } catch (e) {}
    var ok = TRACKS.filter(usable);
    var sp = ok.filter(function (t) { return t.night && night; });
    if (!sp.length) sp = ok.filter(function (t) { return t.wx && t.wx === wx; });
    if (!sp.length) {
      sp = ok.filter(function (t) { return t.cal && M.calOn && M.calOn(t.cal); });
      var top = Math.max.apply(null, sp.map(function (t) { return t.lv || 1; }).concat([0]));
      var hi = sp.filter(function (t) { return (t.lv || 1) === top; }), lo = sp.filter(function (t) { return (t.lv || 1) !== top; });
      sp = lo.length && Math.random() >= 2 / 3 ? lo : hi;   // 겹치면 행사 곡이 먼저(3번에 2번), 계절 곡도 가끔 나온다
    }
    var garden = ok.filter(function (t) { return t.pool === 'garden'; });
    var list = sp.length && (!garden.length || Math.random() < 0.75) ? sp : garden;
    if (!list.length) return null;
    var rest = list.filter(function (t) { return t.id !== except; }); if (!rest.length) rest = list;
    return rest[Math.floor(Math.random() * rest.length)].id;
  }
  function failed(id) { BGM.fails[id] = (BGM.fails[id] || 0) + 1; setTimeout(function () { BGM.loading[id] = false; BGM.decoding[id] = false; }, 5000); }
  // 1) 파일 받기 (압축된 mp3 그대로 둔다. 2MB 안팎)
  function bgmFetch(id) {
    var t = trk(id); if (!t || BGM.raw[id] || BGM.bufs[id] || BGM.loading[id] || !usable(t)) return;
    BGM.loading[id] = true;
    fetch(t.f).then(function (r) { if (!r.ok) throw new Error('http'); return r.arrayBuffer(); })
      .then(function (b) { BGM.raw[id] = b; BGM.loading[id] = false; }).catch(function () { failed(id); });
  }
  // 2) 풀기 (소리로 바꾼다). loop 곡은 앞뒤 빈 표본을 찾아 반복 구간에서 뺀다
  function bgmDecode(id) {
    var c = actx(), t = trk(id); if (!c || !t || BGM.bufs[id] || BGM.decoding[id] || !usable(t)) return;
    if (!BGM.raw[id]) { bgmFetch(id); return; }
    BGM.decoding[id] = true;
    var data = BGM.raw[id];
    // 긴 곡은 32kHz 로 풀어 메모리를 줄인다 (2분 곡 약 32MB, 48kHz 면 약 48MB). 안 되는 브라우저는 그냥 푼다
    var dc = c; try { var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (OAC && !t.loop) dc = new OAC(2, 1, 32000); } catch (e) { dc = c; }
    new Promise(function (ok, no) { var r = dc.decodeAudioData(data, ok, no); if (r && r.then) r.then(ok, no); }).then(function (buf) {
      var a = 0, z = buf.length - 1;
      if (t.loop) {
        var d = buf.getChannelData(0), e = buf.numberOfChannels > 1 ? buf.getChannelData(1) : d, th = 0.0005;
        while (a < buf.length && Math.abs(d[a]) < th && Math.abs(e[a]) < th) a++;
        while (z > a && Math.abs(d[z]) < th && Math.abs(e[z]) < th) z--;
      }
      BGM.bufs[id] = { buf: buf, a: a / buf.sampleRate, b: (z + 1) / buf.sampleRate }; delete BGM.raw[id]; BGM.decoding[id] = false;
    }).catch(function () { delete BGM.raw[id]; failed(id); });
  }
  function bgmLoad(id) { bgmFetch(id); bgmDecode(id); }
  // 지금·다음·겹쳐 끝나는 곡 말고는 풀어 둔 소리를 버린다 (버려도 다시 필요하면 폰에 저장된 파일로 다시 푼다)
  function bgmTrim() {
    var keep = {}; [BGM.cur, BGM.old].forEach(function (x) { if (x) keep[x.id] = 1; }); if (BGM.nextId) keep[BGM.nextId] = 1;
    Object.keys(BGM.bufs).forEach(function (id) { if (!keep[id]) delete BGM.bufs[id]; });
    Object.keys(BGM.raw).forEach(function (id) { if (!keep[id]) delete BGM.raw[id]; });
  }
  function ramp(g, to, sec) {
    var c = actx(); if (!c || !g) return;
    try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), c.currentTime); g.gain.exponentialRampToValueAtTime(Math.max(to, 0.0001), c.currentTime + sec); } catch (e) {}
  }
  function bgmStart(id, offset, fade) {
    var c = actx(), B = BGM.bufs[id], t = trk(id); if (!c || !B || !t) return;
    var g = c.createGain(), s = c.createBufferSource(), len = B.b - B.a;
    g.gain.value = 0.0001; g.connect(c.destination);
    s.buffer = B.buf; s.connect(g);
    if (t.loop) { s.loop = true; s.loopStart = B.a; s.loopEnd = B.b; s.start(0, B.a + (offset % len)); }
    else { if (offset >= len - 0.5) offset = 0; s.start(0, offset); }
    BGM.cur = { id: id, src: s, gain: g, at: c.currentTime - offset, len: len, loop: !!t.loop, tail: t.tail || XF };
    ramp(g, bgmLevel(), fade);
    BGM.nextId = bgmPick(id); if (BGM.nextId) bgmFetch(BGM.nextId);
    bgmTrim();
  }
  function fadeOut(x, sec) {
    var c = actx(); if (!x || !c) return;
    ramp(x.gain, 0.0001, sec); try { x.src.stop(c.currentTime + sec + 0.05); } catch (e) {}
  }
  function bgmStop() {
    var c = actx(), cur = BGM.cur; if (!cur || !c) return;
    BGM.saved = { id: cur.id, t: c.currentTime - cur.at };   // 돌아오면 그 곡의 그 자리부터
    fadeOut(cur, 0.8); if (BGM.old) fadeOut(BGM.old, 0.3);
    BGM.cur = null; BGM.old = null; BGM.xfUntil = 0;
  }
  function bgmTick() {
    var want = bgmWanted();
    if (!want) { if (BGM.cur) bgmStop(); return; }
    var c = actx(); if (!c) return;
    if (!BGM.cur) {
      if (BGM.saved && !usable(trk(BGM.saved.id))) BGM.saved = null;
      var id = BGM.saved ? BGM.saved.id : (BGM.firstId && usable(trk(BGM.firstId)) ? BGM.firstId : (BGM.firstId = bgmPick(null)));
      if (!id) return;
      if (!BGM.bufs[id]) { bgmLoad(id); return; }
      bgmStart(id, BGM.saved ? BGM.saved.t : 0, 0.8); BGM.saved = null; BGM.firstId = null;
      return;
    }
    var cur = BGM.cur, el = c.currentTime - cur.at;
    var due = cur.loop ? LOOPS * cur.len - XF : cur.len - cur.tail;
    var nid = BGM.nextId;
    if (nid && !usable(trk(nid))) nid = BGM.nextId = bgmPick(cur.id);
    if (nid && el >= due - DECODE_AHEAD) bgmLoad(nid);   // 넘어가기 30초 전에 다음 곡을 푼다
    if (el >= due) {
      if (cur.loop) {
        if (nid && nid !== cur.id && BGM.bufs[nid]) {
          if (BGM.old) fadeOut(BGM.old, 0.1);
          fadeOut(cur, XF); BGM.old = cur; BGM.xfUntil = c.currentTime + XF;
          bgmStart(nid, 0, XF); return;
        }
        if (!nid || nid === cur.id || (BGM.fails[nid] || 0) >= 3) { cur.at += cur.len; BGM.nextId = bgmPick(cur.id); if (BGM.nextId) bgmFetch(BGM.nextId); }   // 같은 곡이면 한 번 더 돈다
      } else {
        // 끝까지 트는 곡: 끝이 작아지는 동안 다음 곡을 처음부터 겹쳐 시작한다. 다음 곡이 아직 준비 안 됐으면 같은 곡을 처음부터
        var go = nid && BGM.bufs[nid] ? nid : cur.id;
        if (go === cur.id && nid && nid !== cur.id && el < cur.len - 0.3) { if (BGM.old && c.currentTime > BGM.xfUntil + 0.2) BGM.old = null; return; }   // 끝나기 직전까지는 기다려 본다
        if (BGM.old) fadeOut(BGM.old, 0.1);
        var left = Math.max(0.3, cur.len - el);
        BGM.old = cur; BGM.xfUntil = c.currentTime + left;   // 지금 곡은 자기 끝까지 저절로 작아지며 끝난다
        try { cur.src.stop(c.currentTime + left + 0.1); } catch (e) {}
        bgmStart(go, 0, 1.2);
        return;
      }
    }
    if (BGM.old && c.currentTime > BGM.xfUntil + 0.2) { BGM.old = null; bgmTrim(); }
    if (c.currentTime < BGM.xfUntil) return;   // 겹쳐 넘어가는 동안은 크기를 건드리지 않는다
    var g = cur.gain, target = Math.max(bgmLevel(), 0.0001);
    if (Math.abs(g.gain.value - target) > 0.005) ramp(g, target, 0.7);
  }
  // 브라우저는 화면을 한 번 누른 뒤에야 소리를 낼 수 있다
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { if (!BGM.unlocked) { BGM.unlocked = true; bgmTick(); } }, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', bgmTick);
  setInterval(bgmTick, 400);
  M.bgmTick = bgmTick;

  M.buzz = function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  // ---------- 발음 듣기 (기기 음성 합성) ----------
  var voices = [];
  function loadVoices() { try { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) { voices = []; } }
  if (window.speechSynthesis) { loadVoices(); try { speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {} }
  // 여러 문장을 차례로 읽는다 (대화 전체 듣기)
  M.sayList = function (list, lang, whos) { try { speechSynthesis.cancel(); } catch (e) {} list.forEach(function (t, i) { M.say(t, lang, false, true, whos && whos[i]); }); };
  // 소리가 안 나오는 말(설정 › 소리 들어 보기에서 '소리 없이 배우기')은 듣기 문제를 내지 않는다
  M.muted = function (lang) { var m = M.P && M.P.set && M.P.set.mute; return !!(m && m[lang || M.P.lang]); };
  M.ttsOK = function () { return !!window.speechSynthesis && !M.muted(); };
  // who: 회화에서 말하는 사람('A' 또는 'B'). 기기에 목소리가 둘 이상 있으면 서로 다른 목소리를 쓰고,
  // 하나뿐이어도 높낮이를 바꿔 A 는 여자 목소리처럼(높게), B 는 남자 목소리처럼(낮게) 들리게 한다
  function vLang(x) { return String(x.lang || '').replace(/_/g, '-'); }
  function langVoices(code) {
    var pre = code.slice(0, 2), exact = voices.filter(function (x) { return vLang(x).indexOf(code) === 0; });
    if (exact.length) return exact;
    if (code === 'zh-CN') {
      // 중국어: 표준어(보통화) 목소리만 쓴다. 광둥어(홍콩·마카오) 목소리는 성조가 전혀 달라서 고르지 않는다
      var canton = function (x) { return /hk|mo|yue|canton|粤|廣東|广东/i.test(vLang(x) + ' ' + (x.name || '')); };
      var md = voices.filter(function (x) { var l = vLang(x).toLowerCase(); return (/^(cmn|zh)(-|$)/.test(l)) && !canton(x); });
      md.sort(function (p, q) { var r = function (x) { var l = vLang(x).toLowerCase(); return /cn|hans|sg/.test(l) ? 0 : /tw|hant/.test(l) ? 2 : 1; }; return r(p) - r(q); });
      return md;   // 없으면 목소리를 고르지 않고 기기가 zh-CN 으로 알아서 읽게 둔다
    }
    return voices.filter(function (x) { return vLang(x).slice(0, 2) === pre; });
  }
  function genderOf(v) { var n = (v.name + ' ' + (v.voiceURI || '')).toLowerCase(); return /female|woman|女|kyoko|haruka|ayumi|nanami|samantha|zira|ting-ting|tingting|huihui|xiaoxiao|yuna|sora|-x-[a-z]*f|#female/.test(n) ? 'f' : /male|man|男|otoya|ichiro|keita|daniel|david|alex|yunyang|kangkang|-x-[a-z]*m|#male/.test(n) ? 'm' : ''; }
  // 주민 목소리: 몸집에 따라 높낮이를 다르게 (작은 동물은 높게, 큰 동물은 낮게)
  var CUST_PITCH = { chick: 1.45, hamster: 1.4, squirrel: 1.35, duck: 1.3, cat: 1.2, owl: 0.9, sheep: 1.15, otter: 1.15, fox: 1.1, hedgehog: 1.25, penguin: 1.25, deer: 1.15, dog: 1.1, koala: 0.95, monkey: 1.2, panda: 0.85, camel: 0.85, bear: 0.75, lion: 0.7, elephant: 0.65, tortoise: 0.8, polar: 0.72, dolphin: 1.3, sealion: 0.95, cheetah: 1.05, eagle: 0.8, redpanda: 1.2 };
  function hashS(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; }
  function voiceFor(code, who) {
    var vs = langVoices(code); if (!who || vs.length < 2) return vs[0];
    if (who === 'N') return vs[2] || vs[0];   // 이야기 읽어 주는 목소리
    if (who.indexOf('c:') === 0) return vs[hashS(who) % vs.length];
    var want = who === 'A' ? 'f' : 'm', hit = vs.filter(function (v) { return genderOf(v) === want; })[0];
    if (hit) return hit;
    var local = vs.filter(function (v) { return v.localService; }); if (local.length >= 2) vs = local;
    return vs[who === 'A' ? 0 : 1];
  }
  // 다 읽은 뒤에 다음 일을 한다 (읽기가 안 되거나 소식이 없으면 글자 수만큼 기다린다)
  M.sayThen = function (text, lang, who, then) {
    var done = false, fin = function () { if (done) return; done = true; setTimeout(then, 250); };
    var guess = 900 + String(text).length * (lang === 'en' || lang === 'ne' ? 90 : 230);
    if (M.fast) { then(); return; }
    var u = M.say(text, lang, false, false, who);
    if (u) { u.onend = fin; u.onerror = fin; setTimeout(fin, guess * 2.2); } else setTimeout(fin, guess);
  };
  M.say = function (text, lang, slow, keep, who) {
    if ((lang === 'kor' || lang === 'math') && /[a-z]/i.test(text || '') && /^[\x00-\x7F’]+$/.test(text || '')) lang = 'en';   // 아이 과목에서 영어 문장(주민 인사 등)은 영어 목소리로
    if (lang === 'ne' && !/[\u0900-\u097f]/.test(text || '') && /[a-z가-힣]/i.test(text || '')) lang = /[가-힣]/.test(text) ? 'kor' : 'en';   // 네팔어 이름이 없는 물건은 한국어로 읽는다
    if (!window.speechSynthesis || M.muted(lang)) return;
    try {
      var code = window.LANGS[lang].voice;
      if (!keep) speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = code; u.rate = slow ? 0.55 : (M.P.set.rate || 0.9);
      var v = voiceFor(code, who || M.voiceWho);
      if (v) u.voice = v;
      if (!who && M.voiceWho) who = M.voiceWho;   // 미니게임 중에는 그 주민 목소리로
      if (who && who.indexOf('c:') === 0) u.pitch = CUST_PITCH[who.slice(2)] || 1;
      else if (who === 'N') u.pitch = 1;
      else if (who) { var g2 = v && genderOf(v), vs2 = langVoices(code); u.pitch = who === 'A' ? (g2 === 'f' || vs2.length > 1 ? 1.12 : 1.3) : (g2 === 'm' || vs2.length > 1 ? 0.9 : 0.72); }
      if (lang === 'zh' && u.pitch && u.pitch !== 1) u.pitch = 1 + (u.pitch - 1) * 0.35;   // 중국어는 성조가 높낮이라서 목소리 높낮이는 조금만 바꾼다 (0.88~1.16배)
      speechSynthesis.speak(u); return u;
    } catch (e) {}
  };

  // ---------- 따라 말하기 (음성 인식) ----------
  M.listen = function (lang) {
    return new Promise(function (res, rej) {
      var R = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!R) { rej(new Error('none')); return; }
      var r; try { r = new R(); } catch (e) { rej(e); return; }
      r.lang = window.LANGS[lang].voice; r.interimResults = false; r.maxAlternatives = 5;
      var done = false, out = [];
      r.onresult = function (e) {
        for (var i = 0; i < e.results.length; i++) for (var j = 0; j < e.results[i].length; j++) out.push(e.results[i][j].transcript);
      };
      r.onerror = function (e) { if (!done) { done = true; rej(new Error(e.error || 'error')); } };
      r.onend = function () { if (!done) { done = true; res(out); } };
      try { r.start(); } catch (e) { rej(e); }
      M._rec = r;
    });
  };
  M.norm = function (s, lang) {
    s = String(s || '').toLowerCase().replace(/[\s।.,!?！？。、，'’"・~]/g, '');
    if (lang === 'ja') s = s.replace(/[\u30a1-\u30f6]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });   // 가타카나로 알아들어도 히라가나와 같게 본다
    return s;
  };
  function lev(a, b) {
    var m = a.length, n = b.length, d = [];
    for (var i = 0; i <= m; i++) { d[i] = [i]; }
    for (var j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  // 들린 말 여러 후보 × 정답 여러 형태 중 가장 비슷한 짝을 찾는다
  M.bestMatch = function (heard, targets, lang) {
    var best = { s: 0, h: heard[0] || '', t: targets[0] || '' };
    heard.forEach(function (h) {
      var a = M.norm(h, lang);
      targets.forEach(function (t) {
        var b = M.norm(t, lang); if (!a || !b) return;
        var s = 1 - lev(a, b) / Math.max(a.length, b.length);
        if (a.indexOf(b) >= 0) s = Math.max(s, 0.9);
        if (s > best.s) best = { s: s, h: h, t: t };
      });
    });
    return best;
  };
  M.similar = function (heard, targets, lang) { return M.bestMatch(heard, targets, lang).s; };

  // ---------- 알림 띠·창 ----------
  var toastQ = [], toastOn = false;
  M.toast = function (msg) { toastQ.push(msg); if (toastQ.length > 2) toastQ.splice(0, toastQ.length - 2); if (!toastOn) nextToast(); };
  function nextToast() {
    var m = toastQ.shift(); if (!m) { toastOn = false; return; }
    toastOn = true;
    var el = document.createElement('div'); el.className = 'toast'; el.textContent = m;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, M.fast ? 0 : 1900);
    setTimeout(function () { el.remove(); nextToast(); }, M.fast ? 0 : 2200);
  }
  // 창 열기. html 안의 [data-close] 를 누르면 닫힌다.
  M.modal = function (html, opt) {
    opt = opt || {};
    // page: 화면 전체를 쓰는 창 (도감·가방·가게처럼 오래 보는 창). 오른쪽 위에 닫기 단추를 붙인다
    var page = opt.page || /\bbagsheet\b|\bmapsheet\b/.test(opt.cls || '');
    // pop: 확인창·알림창처럼 짧은 창은 화면 가운데에 띄운다 (긴 목록 창은 아래에서 올라온다)
    var pop = !page && (opt.pop || /^\s*<div class="(center|chest)\b/.test(html) || (/class="row2"/.test(html) && html.replace(/<[^>]*>/g, '').length < 240));
    var dim = document.createElement('div'); dim.className = 'dim' + (opt.cls ? ' ' + opt.cls : '') + (page ? ' page' : '') + (pop ? ' pop' : '');
    dim.innerHTML = '<div class="sheet" role="dialog">' + (page ? '<button class="pgx" data-close aria-label="닫기">✕</button>' : '') + html + '</div>';
    document.body.appendChild(dim);
    var box = dim.firstChild, t0 = Date.now();
    // 창을 띄운 손가락이 떨어지며 생기는 클릭이 창 안의 버튼을 누르지 않게 잠깐 막는다
    box.addEventListener('click', function (e) { if (Date.now() - t0 < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
    box.close = function () { if (!dim.parentNode) return; dim.remove(); if (opt.onClose) opt.onClose(); };
    dim.addEventListener('click', function (e) {
      if (Date.now() - t0 < 350) return;
      if (e.target === dim && !opt.sticky) box.close();
      if (e.target.closest('[data-close]')) box.close();
    });
    return box;
  };
  // ---------- 아이콘 그림 (img/ui) ----------
  // 화면에 나오는 글 속 이모지를 그림 아이콘으로 바꿔 끼운다. 코드에서는 이모지를 그대로 써도 되고, M.ic('ic-이름')으로 직접 넣어도 된다.
  // 레슨·미니게임 안에서는 낱말 그림(내용) 이모지를 건드리지 않고 단추 아이콘(UI)만 바꾼다. 같은 그림이 보기 둘에 나오는 일을 막는다
  M.ic = function (name, cls) { return '<img class="ic' + (cls ? ' ' + cls : '') + '" src="img/ui/' + name + '.png" alt="" draggable="false">'; };
  var IC_UI = { '⚙': 'ic-settings', '✕': 'ic-close', '✖': 'ic-close', '🔊': 'ic-speaker', '🎤': 'ic-mic', '🔁': 'ic-retry', '🔒': 'ic-lock', '🔓': 'ic-unlock', '✔': 'ic-check', '✅': 'ic-check', '➕': 'ic-plus',
    '💾': 'ic-save', '🔄': 'ic-refresh', '💡': 'ic-tip', '✏': 'ic-pencil', '📝': 'ic-pencil', '⏳': 'ic-hourglass', '⌛': 'ic-hourglass', '❗': 'ic-alert', '🔥': 'ic-fire', '🎯': 'ic-target', '🏆': 'ic-trophy',
    '🎉': 'ic-party', '🎊': 'ic-party', '🔍': 'ic-search', '🔎': 'ic-search', '❓': 'ic-help' };
  var IC_ALL = { '📷': 'ic-camera', '📸': 'ic-camera', '🗺': 'ic-map', '🧺': 'ic-basket', '🎒': 'ic-backpack', '💬': 'ic-chat', '🧑‍🤝‍🧑': 'ic-friends', '👫': 'ic-friends', '👨‍👩‍👧': 'ic-family', '👨‍👩‍👦': 'ic-family', '👨‍👩': 'ic-family', '👪': 'ic-family', '👑': 'ic-crown',
    '🏅': 'ic-medal', '🎖': 'ic-medal', '✨': 'ic-sparkle', '🎁': 'ic-gift', '💌': 'ic-letter', '📓': 'ic-weaknote', '📒': 'ic-wordbook', '📗': 'ic-wordbook', '📔': 'ic-diary', '📊': 'ic-report', '📋': 'ic-board',
    '🧊': 'ic-freeze', '📮': 'ic-mail', '✉': 'ic-letter', '📬': 'ic-mail', '📨': 'ic-mail', '⚠': 'ic-alert', '💤': 'ic-sleep', '🎂': 'ic-cake', '⭐': 'ic-star', '🌟': 'ic-star', '♥': 'ic-heart', '❤': 'ic-heart', '♡': 'ic-heart-empty', '🤍': 'ic-heart-empty',
    '🏠': 'ic-home', '🏡': 'ic-village', '🏪': 'ic-gardenshop', '🛒': 'ic-store', '🏛': 'ic-museum', '🪲': 'ic-arena', '🎣': 'ic-pier', '⛏': 'ic-den', '📌': 'ic-noticeboard', '🏬': 'ic-giftshop', '🔨': 'ic-hammer',
    '🛠': 'ic-workbench', '🔧': 'ic-workbench', '🍳': 'ic-cook', '🎨': 'ic-palette', '🛋': 'ic-sofa', '👗': 'ic-wardrobe', '🚲': 'ic-bike', '🗂': 'ic-album', '📱': 'ic-phone', '📦': 'ic-package', '🚧': 'ic-movein', '🚚': 'ic-movein',
    '🌱': 'ic-learn', '📜': 'ic-quest', '🛍': 'ic-shopbag', '🍎': 'cat-fruit', '🌲': 'cat-forest', '🪨': 'cat-mineral', '🐚': 'cat-sea', '🦋': 'cat-bug', '🦴': 'cat-fossil', '🐟': 'cat-fish', '🪱': 'cat-bait',
    '☀': 'wx-clear', '☁': 'wx-cloud', '🌧': 'wx-rain', '❄': 'wx-snow', '🌈': 'wx-rainbow', '🌅': 'tm-morning', '🌞': 'tm-day', '🌇': 'tm-evening', '🌙': 'tm-night', '🟢': 'ic-online', '⚪': 'ic-offline',
    '💧': 'ic-water', '🪙': 'ic-coin', '🌸': 'ic-fpoint', '☠': 'st-poison', '🛡': 'st-shield', '🕳': 'sp-burrow', '🕸': 'sp-web', '💨': 'sp-smell', '🦵': 'sp-kick', '🗡': 'sp-counter', '💎': 'cat-mineral', '🌳': 'cat-forest', '🍰': 'ic-cake',
    '🦝': 'ic-raccoon', '🔴': 'ic-dot', '🔢': 'ic-pin', '🎮': 'ic-game', '📚': 'ic-study', '📖': 'ic-book', '📘': 'ic-book', '🙋': 'ic-request', '😢': 'ic-sad', '🎵': 'ic-music', '🎶': 'ic-music', '🔗': 'ic-link', '🗑': 'ic-trash', '👏': 'ic-clap', '💝': 'ic-praise', '🎟': 'ic-coupon', '🔑': 'ic-key', '📅': 'ic-calendar', '🗓': 'ic-calendar', '🎧': 'ic-listen', '⏱': 'ic-timer', '⏰': 'ic-timer', '🚀': 'ic-rocket', '📲': 'ic-install', '💰': 'ic-money', '📂': 'ic-folder', '📁': 'ic-folder', '📤': 'ic-share', 'ℹ': 'ic-info', '🐾': 'ic-paw',
    '💥': 'mv-ram', '🦀': 'mv-grab', '🌪': 'mv-fly', '🍲': 'ic-dish', '🪴': 'ic-pot', '🍀': 'ic-clover', '☘': 'ic-clover', '💔': 'ic-dislike', '🎩': 'ic-hat', '🧴': 'ic-misc', '🧶': 'ic-rug', '🥷': 'ic-ninja', '🍯': 'cat-sweet', '🍄': 'cat-mushroom', '🥬': 'cat-veg', '🍵': 'cat-tea', '🥛': 'cat-dairy', '🍞': 'cat-bread', '🌶': 'cat-spicy', '🍚': 'cat-rice', '🌰': 'cat-nut', '🧂': 'cat-spice', '💐': 'ic-bouquet', '🎈': 'ic-balloon', '🧸': 'ic-teddy', '☕': 'ic-coffee',
    '👋': 'ic-wave', '💕': 'ic-love', '💞': 'ic-love', '⚡': 'ic-quiz', '🃏': 'ic-pairs', '👥': 'ic-guests', '🚫': 'ic-block', '⛔': 'ic-block' };
  Object.keys(IC_UI).forEach(function (k) { IC_ALL[k] = IC_UI[k]; });
  M.IC = IC_ALL;
  var icKeys = Object.keys(IC_ALL).sort(function (a, b) { return b.length - a.length; });
  var IC_RE = new RegExp('(' + icKeys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')️?', 'g');
  var IC_SKIP = 'script,style,textarea,input,select,option,title,svg,[data-noicon]';
  var IC_LEARN = '#lesson,#mini,.mgame,.lt,.bbattle,.wbook,.wklist';   // 낱말 그림이 나오는 곳: 단추 아이콘만 바꾼다
  function iconText(node) {
    var t = node.nodeValue; if (!t || t.length > 4000) return;
    IC_RE.lastIndex = 0; if (!IC_RE.test(t)) return;
    var el = node.parentElement; if (!el || el.closest(IC_SKIP)) return;
    var learn = !!el.closest(IC_LEARN), frag = document.createDocumentFragment(), last = 0, hit = false, m;
    IC_RE.lastIndex = 0;
    while ((m = IC_RE.exec(t))) {
      var name = learn ? IC_UI[m[1]] : IC_ALL[m[1]]; if (!name) continue;
      if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
      var im = document.createElement('img'); im.className = 'ic'; im.src = 'img/ui/' + name + '.png'; im.alt = ''; im.draggable = false; im.dataset.e = m[1];
      frag.appendChild(im); last = m.index + m[0].length; hit = true;
    }
    if (!hit) return;
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }
  M.iconize = function (root) {
    if (!root) return;
    if (root.nodeType === 3) { iconText(root); return; }
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(iconText);
  };
  if (window.MutationObserver) new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === 'characterData') iconText(m.target);
      else Array.prototype.forEach.call(m.addedNodes, function (nd) { if (nd.nodeType === 1 && nd.tagName === 'IMG') return; M.iconize(nd); });
    });
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  document.addEventListener('DOMContentLoaded', function () { M.iconize(document.body); });

  // ---------- 글씨를 칸에 맞추기 ----------
  // 그림 위 이름표·표지판·깃발처럼 크기가 정해진 칸에 낱말을 쓰는 곳. 낱말이 길면(일본어 문장, 중국어 병음 등) 칸을 넘지 않을 때까지 글씨를 줄인다
  var FIT_SEL = '.rsign .sw, .gplate, .gflagtxt, .gbspot .gbw, .fishb .fw, .balloon, .acorn, .pot .face, .rword, [data-fit]';
  function overflows(box) {
    if (box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1) return true;
    var q = box.getBoundingClientRect();
    return Array.prototype.some.call(box.querySelectorAll('b, small'), function (t) { var r = t.getBoundingClientRect(); return r.width && (r.left < q.left - 1 || r.right > q.right + 1 || r.top < q.top - 1 || r.bottom > q.bottom + 1); });
  }
  // 그림이 늦게 불러와져 칸 크기가 바뀌면(첫 판에 그림이 아직 없어서 칸이 작았을 때 등) 다시 맞춘다
  var fitRO = window.ResizeObserver ? new ResizeObserver(function (es) {
    var again = false;
    es.forEach(function (e) { var b = e.target, k = b.clientWidth + 'x' + b.clientHeight; if (b.dataset.fitSize && b.dataset.fitSize !== k) { delete b.dataset.fitDone; again = true; } else if (!b.dataset.fitDone && b.clientHeight) again = true; });
    if (again) requestAnimationFrame(function () { M.fitText(document.body); });
  }) : null;
  M.fitText = function (root) {
    Array.prototype.forEach.call((root || document).querySelectorAll(FIT_SEL), function (box) {
      if (fitRO && !box._fitObs) { box._fitObs = true; fitRO.observe(box); }
      // 아직 칸 크기가 정해지지 않았으면(그림을 불러오는 중) 기다린다. 크기가 생기면 위 ResizeObserver 가 다시 부른다
      if (!box.clientWidth || !box.clientHeight || box.dataset.fitDone === box.textContent) return;
      box.dataset.fitSize = box.clientWidth + 'x' + box.clientHeight;
      var ts = box.querySelectorAll('b, small'); if (!ts.length) return;
      Array.prototype.forEach.call(ts, function (t) { t.style.fontSize = ''; });
      for (var n = 0; n < 14 && overflows(box); n++) Array.prototype.forEach.call(ts, function (t) { t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * 0.88) + 'px'; t.style.lineHeight = '1.12'; });
      box.dataset.fitDone = box.textContent;
    });
  };
  // 놀이 화면이 바뀔 때마다 맞춘다 (한 프레임에 한 번)
  var fitRaf = 0;
  if (window.MutationObserver) new MutationObserver(function () { if (!fitRaf) fitRaf = requestAnimationFrame(function () { fitRaf = 0; M.fitText(document.body); }); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', function () { Array.prototype.forEach.call(document.querySelectorAll('[data-fit-done]'), function (b) { delete b.dataset.fitDone; }); M.fitText(document.body); });
  // 열려 있는 창을 모두 닫는다 (놀이·배틀처럼 화면 전체를 쓰는 장면을 시작할 때: 창 아래에 깔리지 않게)
  M.closeSheets = function () { Array.prototype.forEach.call(document.querySelectorAll('.dim'), function (d) { if (d.firstChild && d.firstChild.close) d.firstChild.close(); else d.remove(); }); };
  M.confirm = function (title, body, okText, fn, danger) {
    var d = M.modal('<h3>' + title + '</h3><p>' + body + '</p><div class="row2"><button class="btn ghost" data-close>취소</button><button class="btn ' + (danger ? 'danger' : 'primary') + '" data-ok>' + okText + '</button></div>', { pop: true });
    d.querySelector('[data-ok]').addEventListener('click', function () { d.close(); fn(); });
    return d;
  };
  // 상자 열기 연출
  M.openChest = function (o, title) {
    M.sfx('pop');
    var d = M.modal('<div class="chest"><img class="cimg shake" src="img/chest-closed.png" alt=""><h3>' + (title || '보물상자') + '</h3><p class="hint">상자를 눌러 열어 보세요</p><div class="rws hidden"></div><button class="btn primary hidden" data-close>받기</button></div>', { sticky: true });
    var img = d.querySelector('.cimg'), opened = false;
    var open = function () {
      if (opened) return; opened = true;
      img.classList.remove('shake'); img.src = 'img/chest-open.png'; img.classList.add('popin');
      d.querySelector('.hint').classList.add('hidden');
      var rw = d.querySelector('.rws'); rw.innerHTML = M.rewardHtml(o); rw.classList.remove('hidden');
      d.querySelector('[data-close]').classList.remove('hidden');
      M.sfx('win'); M.buzz(30);
    };
    // 상자를 열기 전에 앱을 닫아도 보상이 사라지지 않게 창을 띄울 때 바로 준다
    M.give(o);
    img.addEventListener('click', open);
    d.querySelector('.hint').addEventListener('click', open);
    if (M.fast) open();
    return d;
  };

  // 보상 아이콘이 위쪽 숫자로 날아가는 연출
  M.fly = function (fromEl, src, toId, n) {
    var to = M.$(toId); if (M.fast || !fromEl || !to || !document.body.animate) return;
    M.sfx('sparkle', 0.5);
    var a = fromEl.getBoundingClientRect(), b = to.getBoundingClientRect();
    for (var i = 0; i < Math.max(1, n || 1); i++) (function (i) {
      var im = document.createElement('img'); im.className = 'flyicon'; im.src = src;
      var sx = a.left + a.width / 2 + (Math.random() - .5) * 30, sy = a.top + a.height / 2 + (Math.random() - .5) * 20;
      im.style.left = sx + 'px'; im.style.top = sy + 'px'; document.body.appendChild(im);
      var dx = b.left + b.width / 2 - sx, dy = b.top + b.height / 2 - sy;
      var an = im.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(calc(-50% + ' + (Math.random() - .5) * 60 + 'px), calc(-50% - 30px)) scale(1.1)', opacity: 1, offset: .25 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.7)', opacity: 1 }], { duration: 650, delay: i * 70, easing: 'cubic-bezier(.5,0,.7,1)', fill: 'backwards' });
      an.onfinish = function () { im.parentNode && im.parentNode.removeChild(im); var p = to.parentNode; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); };
    })(i);
  };

  // PIN 은 기기에만 저장하므로 간단한 해시로 충분하다
  M.hashPin = function (s) { var h = 5381; s = 'malssi:' + s; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
})();
