// 이번 주 주제 (말씨정원). 광장 게시판의 "이번 주 주제" 칸: 주제 낱말 8개와 회화 한 장면을 모두 끝내면 그 주에 한 번 코인을 받는다.
// 주제는 월요일마다 바뀐다. TOPICS 의 첫 주제가 START 주에 열리고, 한 주에 하나씩 넘어가다가 끝까지 가면 처음부터 다시 돈다(새 주제는 맨 뒤에 더한다).
// 낱말: 코스에 있는 낱말은 글자만 적으면 그 풀이를 가져오고, 없는 낱말은 "낱말|읽기|뜻|그림" 으로 적는다.
// 회화: "A|말|뜻|읽기" / "B|말|뜻|읽기|오답;오답;오답". 내 역할은 B 이고 B 줄마다 문제가 된다. 문자열 "=제목" 이면 코스에 있는 그 회화 장면을 쓴다.
// 레슨 화면은 lesson.js 를 그대로 쓰지만 강의 진도(P.prog)·이어서 하기(P.last)에는 적지 않는다(st.topic).
// 기록: P.wtopic { "주 시작일": { ja: { w: 1, c: 1 }, paid: 1 } } (최근 8주만 둔다)
(function () {
  var M = window.M, esc = M.esc;
  var START = '2027-01-04', COINS = 150, WI = 'img/w/';
  // 새 낱말의 네팔어 한글 발음 (data-ne.js 의 NE_R 에 없는 것만)
  var NR = { 'कोरियाको': '꼬리야꼬', 'कसरी': '꺼서리', 'बसमा': '버스마', 'परिवारसँग': '뻐리와르성거', 'किन्नुहुन्छ': '낀누훈처', 'आमालाई': '아마라이', 'किन्छु': '낀추', 'मःमः': '머머', 'मकै': '머꺼이', 'सखरखण्ड': '서커르컨더', 'होटल': '호떨' };

  var TOPICS = [
    { id: 'winterfood', name: '겨울 음식', img: 'dish-seafoodstew.png',
      ja: { w: ['鍋|なべ|전골 (냄비 요리)|🍲', 'おでん||어묵탕|🍢', 'うどん||우동|🍜', '焼き芋|やきいも|군고구마|🍠', 'みかん||귤|🍊', 'スープ', '熱い', '温かい|あたたかい|따뜻하다 (음식·물건)|'],
        c: ['전골집에서', `
A|いらっしゃいませ。何名様ですか。|어서 오세요. 몇 분이세요?
B|二人です。|두 명이에요.||七時です。;あそこです。;冬です。
A|ご注文は何にしますか。|주문은 무엇으로 하시겠어요?
B|きのこ鍋をください。|버섯전골 주세요.||電車で行きます。;昨日は寒かったです。;学生です。
A|お飲み物はどうしますか。|음료는 어떻게 하시겠어요?
B|あたたかいお茶をお願いします。|따뜻한 차로 부탁해요.||二階にあります。;雪が好きです。;明日帰ります。
A|お待たせしました。熱いので気をつけてください。|오래 기다리셨어요. 뜨거우니 조심하세요.
B|わあ、おいしそうですね。|와, 맛있겠네요.||駅はどこですか。;会社員です。;切符を買いました。`] },
      zh: { w: ['火锅|huǒ guō|훠궈 (중국식 전골)|🍲', '饺子', '汤|tāng|국|🥣', '面条', '烤红薯|kǎo hóng shǔ|군고구마|🍠', '橘子|jú zi|귤|🍊', '茶', '辣'],
        c: ['훠궈집에서', `
A|欢迎光临，请问几位？|어서 오세요, 몇 분이세요?|Huānyíng guānglín, qǐngwèn jǐ wèi?
B|两个人。|두 명이에요.|Liǎng ge rén.|三点半。;在那边。;很好看。
A|您想吃什么？|무엇을 드시겠어요?|Nín xiǎng chī shénme?
B|我们想吃火锅。|저희는 훠궈를 먹고 싶어요.|Wǒmen xiǎng chī huǒguō.|我坐火车去。;昨天很冷。;他是老师。
A|要辣的还是不辣的？|매운 걸로 할까요, 안 매운 걸로 할까요?|Yào là de háishi bú là de?
B|不辣的，谢谢。|안 매운 걸로요, 고맙습니다.|Bú là de, xièxie.|明天早上。;在二楼。;我是学生。
A|喝点儿什么？|음료는 뭐로 하시겠어요?|Hē diǎnr shénme?
B|来两杯热茶。|뜨거운 차 두 잔 주세요.|Lái liǎng bēi rè chá.|外面下雪了。;我的书在这儿。;他不在家。`] },
      en: { w: ['soup', 'noodles', 'potato', 'tea', 'spicy', 'warm', 'pot', 'delicious'], c: '=식당에서 주문하기' },
      ken: { w: ['hot', 'warm', 'milk', 'bread', 'cookie', 'soup|수프|수프|🍲', 'potato|포테이토|감자|🥔', 'corn|콘|옥수수|🌽'], c: '=좋아하는 것 묻기' },
      ne: { w: ['चिया', 'सुप', 'मःमः|머머|모모 (네팔 만두)|🥟', 'मकै|머꺼이|옥수수|🌽', 'सखरखण्ड|서커르컨더|고구마|🍠', 'सुन्तला', 'तातो', 'पिरो'],
        c: ['따뜻한 음식 권하기', `
A|आज धेरै जाडो छ।|오늘 많이 춥네요.
B|हजुर, तातो चिया पिउनुहुन्छ?|네, 따뜻한 차 드실래요?||यो टिकट हो।;भोलि आइतबार हो।;म बसमा जान्छु।
A|हुन्छ, धन्यवाद। यो के हो?|좋아요, 고맙습니다. 이건 뭐예요?
B|यो कोरियाको सुप हो।|이건 한국 국이에요.||म बसमा जान्छु।;भोलि आइतबार हो।;मेरो घर नजिक छ।
A|यो पिरो छ?|이거 매워요?
B|पिरो छैन, मीठो छ।|안 매워요, 맛있어요.||म पहाड जान्छु।;टिकट यहाँ छ।;मेरो घर नजिक छ।
A|अलि दिनुहोस्।|조금 주세요.
B|धेरै खानुहोस्।|많이 드세요.||भोलि आइतबार हो।;म बसमा जान्छु।;तपाईं कहाँ जानुहुन्छ?`] } },
    { id: 'wintertrip', name: '겨울 여행', img: 'dc-snowcabin.png',
      ja: { w: ['温泉|おんせん|온천|♨️', '旅館', '雪', '電車', '切符', '予約', '寒い', '景色'],
        c: ['온천 여관에서', `
A|いらっしゃいませ。お名前は？|어서 오세요. 성함이 어떻게 되세요?
B|予約したキムです。|예약한 김이에요.||雨が降っています。;五百円です。;みかんが好きです。
A|キム様ですね。お部屋は二階です。|김 님이시군요. 방은 2층이에요.
B|ありがとうございます。温泉は何時までですか。|고맙습니다. 온천은 몇 시까지예요?||いいえ、学生です。;りんごを三つください。;昨日は休みでした。
A|夜九時までです。|밤 9시까지예요.
B|わかりました。朝ごはんは何時ですか。|알겠습니다. 아침 식사는 몇 시예요?||田中さんは先生です。;これは私の傘です。;犬が二匹います。
A|七時です。外は寒いので気をつけてください。|7시예요. 밖은 추우니 조심하세요.
B|はい、ありがとうございます。|네, 고맙습니다.||五百円です。;これは私の傘です。;田中さんは先生です。`] },
      zh: { w: ['旅行', '下雪', '滑雪|huá xuě|스키를 타다|⛷️', '温泉|wēn quán|온천|♨️', '火车', '酒店', '票', '冷'],
        c: ['눈 보러 가는 길', `
A|你好，你要去哪儿？|안녕하세요, 어디 가세요?|Nǐ hǎo, nǐ yào qù nǎr?
B|我要去哈尔滨，买两张票。|하얼빈에 가요, 표 두 장 주세요.|Wǒ yào qù Hā'ěrbīn, mǎi liǎng zhāng piào.|这个菜很辣。;我有两个姐姐。;现在三点半。
A|什么时候走？|언제 출발하세요?|Shénme shíhou zǒu?
B|明天早上。|내일 아침이요.|Míngtiān zǎoshang.|很好吃。;在桌子上。;我是学生。
A|那儿很冷，在下雪。|거기는 추워요, 눈이 오고 있어요.|Nàr hěn lěng, zài xià xuě.
B|没关系，我喜欢雪。|괜찮아요, 저는 눈을 좋아해요.|Méi guānxi, wǒ xǐhuan xuě.|一共三个人。;他是我弟弟。;这本书很贵。
A|一共三百块。|모두 300위안이에요.|Yígòng sānbǎi kuài.
B|好的，给你钱。|네, 돈 여기 있어요.|Hǎo de, gěi nǐ qián.|我姓王。;外面有一只猫。;他在学校。`] },
      en: { w: ['snow', 'ski', 'train', 'ticket', 'hotel', 'trip', 'cold', 'mountain'], c: '=스키 장비 빌리기' },
      ken: { w: ['snowy', 'cold', 'coat', 'gloves', 'scarf', 'train', 'skate', 'ski|스키|스키 타다|⛷️'], c: '=날씨와 기분 묻기' },
      ne: { w: ['हिउँ', 'पहाड', 'बस', 'टिकट', 'जाडो', 'यात्रा|야뜨라|여행|🧳', 'होटल|호떨|호텔|🏨', 'न्यानो'],
        c: ['눈 보러 가기', `
A|तपाईं कहाँ जानुहुन्छ?|어디 가세요?
B|म पहाड जान्छु।|저는 산에 가요.||यो पिरो छैन।;भोलि आइतबार हो।;सुप मीठो छ।
A|त्यहाँ हिउँ पर्छ?|거기 눈이 와요?
B|हजुर, धेरै हिउँ पर्छ।|네, 눈이 많이 와요.||यो मेरो घर हो।;चिया तातो छ।;टिकट यहाँ छ।
A|कसरी जानुहुन्छ?|어떻게 가세요?
B|बसमा जान्छु।|버스로 가요.||हजुर, मीठो छ।;भोलि आइतबार हो।;यो उपहार हो।
A|न्यानो लुगा लगाउनुहोस्।|따뜻한 옷을 입으세요.
B|हजुर, धन्यवाद।|네, 고맙습니다.||सुप पिरो छ।;यो उपहार हो।;मेरो घर नजिक छ।`] } },
    { id: 'familyday', name: '가족과 명절 준비', img: 'ev-pouch.png',
      ja: { w: ['家族|かぞく|가족|👪', '正月', 'プレゼント', '掃除', '料理|りょうり|요리|🍳', '買い物', 'お餅|おもち|떡|🍡', '帰る'],
        c: ['설날 준비하기', `
A|お正月の準備はどうですか。|설날 준비는 어때요?
B|今、料理を作っています。|지금 요리를 만들고 있어요.||五百円です。;二階にあります。;右に曲がってください。
A|何か手伝いましょうか。|뭐 좀 도와드릴까요?
B|じゃあ、掃除をお願いします。|그럼 청소를 부탁해요.||去年行きました。;私は学生です。;切符は二枚です。
A|家族はいつ帰りますか。|가족은 언제 돌아와요?
B|明日の夜、みんな帰ってきます。|내일 밤에 모두 돌아와요.||とてもおいしいです。;駅の前にあります。;青いのが好きです。
A|プレゼントも買いましたか。|선물도 샀어요?
B|はい、母に手袋を買いました。|네, 어머니께 드릴 장갑을 샀어요.||はい、寒いです。;右に曲がってください。;いいえ、三階です。`] },
      zh: { w: ['家人', '春节', '礼物', '打扫|dǎ sǎo|청소하다|🧹', '做饭', '红包|hóng bāo|세뱃돈 봉투|🧧', '回家', '买东西|mǎi dōng xi|물건을 사다|🛒'],
        c: ['설에 집에 가기', `
A|春节你回家吗？|설에 집에 가요?|Chūnjié nǐ huí jiā ma?
B|对，我后天回家。|네, 모레 집에 가요.|Duì, wǒ hòutiān huí jiā.|这是我的手机。;一杯热茶。;他很高。
A|礼物买好了吗？|선물은 다 샀어요?|Lǐwù mǎi hǎo le ma?
B|还没有，今天下午去买。|아직요, 오늘 오후에 사러 가요.|Hái méiyǒu, jīntiān xiàwǔ qù mǎi.|在学校前面。;我不会游泳。;现在三点半。
A|你想给妈妈买什么？|어머니께 뭘 사 드리고 싶어요?|Nǐ xiǎng gěi māma mǎi shénme?
B|我想买一件衣服。|옷 한 벌을 사고 싶어요.|Wǒ xiǎng mǎi yí jiàn yīfu.|她是医生。;外面很冷。;我坐火车去。
A|过年你们吃什么？|설에는 뭘 먹어요?|Guònián nǐmen chī shénme?
B|我们一起包饺子。|함께 만두를 빚어요.|Wǒmen yìqǐ bāo jiǎozi.|在二楼。;我不认识他。;明天下雨。`] },
      en: { w: ['family', 'gift', 'clean', 'cook', 'visit', 'market', 'home', 'celebrate'], c: '=선물 고르기' },
      ken: { w: ['mom', 'dad', 'brother', 'sister', 'family|패밀리|가족|👪', 'gift|기프트|선물|🎁', 'home|홈|집|🏡', 'cook|쿡|요리하다|🍳'], c: '=물건 묻기' },
      ne: { w: ['परिवार', 'चाड', 'उपहार', 'खाना', 'घर', 'बजार', 'निम्तो', 'किन्नु'],
        c: ['명절 준비하기', `
A|भोलि चाड हो?|내일이 명절이에요?
B|हजुर, कोरियाको नयाँ वर्ष हो।|네, 한국 설날이에요.||म बसमा जान्छु।;सुप पिरो छ।;यो टिकट हो।
A|के गर्नुहुन्छ?|뭐 하세요?
B|परिवारसँग खाना खान्छु।|가족과 밥을 먹어요.||यो पिरो छैन।;टिकट यहाँ छ।;आज जाडो छ।
A|के किन्नुहुन्छ?|뭘 사세요?
B|आमालाई उपहार किन्छु।|어머니께 드릴 선물을 사요.||आज जाडो छ।;म पहाड जान्छु।;मेरो घर नजिक छ।
A|म पनि आउन सक्छु?|저도 갈 수 있어요?
B|हुन्छ, हाम्रो घर आउनुहोस्।|그럼요, 우리 집에 오세요.||सुप पिरो छ।;यो उपहार हो।;आज जाडो छ।`] } }
  ];

  if (window.NE_R) Object.keys(NR).forEach(function (k) { if (!window.NE_R[k]) window.NE_R[k] = NR[k]; });

  // ---------- 이번 주 ----------
  function utc(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function weekNo(ws) { return Math.round((utc(ws) - utc(START)) / 604800000); }
  function topicOf(ws) { var n = weekNo(ws); return n < 0 ? null : TOPICS[n % TOPICS.length]; }
  function thisWeek() { return M.weekStart(M.today()); }
  function md(s) { var p = s.split('-'); return +p[1] + '.' + +p[2]; }
  // 아이 수학·국어처럼 낱말과 회화로 나눌 수 없는 과목에는 칸을 내지 않는다
  function has(lang) { return TOPICS.every(function (t) { return !!t[lang]; }); }
  function REC(ws, make) {
    var R = M.P.wtopic; if (!R || typeof R !== 'object' || Array.isArray(R)) { if (!make) return {}; R = M.P.wtopic = {}; }
    if (!R[ws] && make) { R[ws] = {}; Object.keys(R).sort().slice(0, -8).forEach(function (k) { delete R[k]; }); }
    return R[ws] || {};
  }

  // ---------- 레슨 단계 만들기 ----------
  var made = {};   // id → 단계 (lesson.js stageOf 가 찾는다)
  M.topicStage = function (id) { return made[id] || null; };
  function word(line, lang, sid) {
    var f = line.split('|'), it = null;
    if (f.length > 1) it = { t: f[0], r: f[1] || '', k: f[2] || '', e: f[3] || '', alt: [], say: f[0], lang: lang, kana: false };
    else {
      window.LANGS[lang].stages.some(function (s) { if (s.gram || s.kana || s.read || s.ear) return false; it = s.items.filter(function (x) { return x.t === f[0]; })[0] || null; return !!it; });
      if (!it) { console.warn('주제 낱말이 코스에 없어요:', lang, f[0]); return null; }
      it = Object.assign({}, it);
    }
    it.sid = sid; return it;
  }
  function build(ws, part, lang) {
    var T = topicOf(ws), D = T && T[lang]; if (!D) return null;
    var id = lang + ':@' + ws + ':' + part, base = { id: id, lang: lang, idx: -1, unit: -1, topic: { ws: ws, part: part }, sents: [] };
    var st;
    if (part === 'w') { st = Object.assign(base, { title: T.name + ' 낱말', items: D.w.map(function (l) { return word(l, lang, id); }).filter(Boolean) }); }
    else if (typeof D.c === 'string') {   // 코스에 있는 장면
      var t = D.c.slice(1), src = window.LANGS[lang].stages.filter(function (s) { return s.conv && s.title === t; })[0];
      if (!src) { console.warn('주제 회화가 코스에 없어요:', lang, t); return null; }
      st = Object.assign({}, src, base);
    } else {
      var dlg = D.c[1].trim().split('\n').map(function (line) { var f = line.split('|'); return { who: f[0], nr: f[0] === 'A', t: f[1], k: f[2] || '', r: f[3] || '', alts: [], w: f[4] ? f[4].split(';') : [] }; });
      var xf = [];
      dlg.forEach(function (d, i) {
        if (d.who !== 'B') return; var pv = dlg[i - 1];
        xf.push({ p: pv.t, a: d.t, k: d.k, w: d.w, di: i, alts: [], pw: pv.who, aw: 'B', pk: pv.k, pr: pv.r, item: { t: d.t, r: d.r, k: d.k, e: '', alt: [], say: d.t, lang: lang, sid: id, sent: true } });
      });
      st = Object.assign(base, { title: D.c[0], gram: true, conv: true, dlg: dlg, xf: xf, items: xf.map(function (x) { return x.item; }) });
    }
    return (made[id] = st);
  }
  function convTitle(D) { return typeof D.c === 'string' ? D.c.slice(1) : D.c[0]; }
  M.topicStart = function (part) { var st = build(thisWeek(), part, M.P.lang); if (st) M.startLesson(M.P.lang, st); };

  // ---------- 레슨을 끝냈을 때 (lesson.js finish) ----------
  // 낱말과 회화를 모두 끝낸 첫 순간에만 코인을 준다. 언어를 바꿔 또 해도 한 주에 한 번이다
  M.topicDone = function (st) {
    var r = REC(st.topic.ws, true), g = r[st.lang] = r[st.lang] || {}; g[st.topic.part] = 1;
    var both = !!(g.w && g.c), coins = 0;
    if (both && !r.paid) { r.paid = 1; coins = COINS; M.give({ coins: coins }); }
    M.save();
    return { coins: coins, both: both, paid: !!r.paid, next: both ? null : build(st.topic.ws, g.w ? 'c' : 'w', st.lang), max: COINS };
  };

  // ---------- 게시판 칸 ----------
  M.topicBoardHtml = function () {
    var lang = M.P.lang; if (!has(lang)) return '';
    var ws = thisWeek(), T = topicOf(ws), soon = !T, w0 = soon ? START : ws; if (soon) T = TOPICS[0];
    var r = REC(ws), g = r[lang] || {}, left = 6 - (M.now().getDay() + 6) % 7, wait = M.daysBetween(M.today(), START);
    var part = function (p, name) { return '<button class="wtpb' + (g[p] ? ' done' : '') + '" data-wtopic="' + p + '"><span>' + esc(name) + '</span><em>' + (g[p] ? '✔ 다시 하기' : '시작') + '</em></button>'; };
    return '<h4>📖 이번 주 주제</h4><div class="wtpc"><div class="wtph"><img src="' + WI + T.img + '" alt=""><span class="calb"><b>' + esc(T.name) + '</b><small>' +
      (r.paid ? '이번 주 코인을 받았어요' : '모두 끝내면 코인 ' + COINS) + '</small></span><span class="calr"><em>' + md(w0) + ' ~ ' + md(M.addDays(w0, 6)) + '</em><i>' +
      (soon ? (wait === 1 ? '내일 시작' : wait + '일 뒤 시작') : left ? left + '일 남음' : '오늘까지') + '</i></span></div>' +
      (soon ? '' : part('w', '낱말 ' + T[lang].w.length + '개') + part('c', '회화 · ' + convTitle(T[lang]))) + '</div>';
  };

  M.topicTest = { TOPICS: TOPICS, build: build, topicOf: topicOf };   // 자동 점검용
})();
