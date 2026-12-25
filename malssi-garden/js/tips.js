// 헷갈리는 표현 해설: 우리말과 조사·전치사·쓰임이 달라 틀리기 쉬운 말에 💡 해설을 붙인다
// 낱말 조각(w)과 앞(b)·뒤(a)에 오는 말로 찾고, g 가 있으면 그 조각의 우리말 풀이(또는 k: 문장의 우리말 뜻)도 맞아야 붙인다
// 조각이 없는 글(문법 바꾸기 문제)은 글 전체로 찾는다. tx: false 는 글 전체로 찾지 않는다 (在·得처럼 뜻이 여럿인 말)
// 쓰는 곳: 레슨 문장 만들기·문법 문제를 틀렸을 때, 문장 소개 카드의 낱말 풀이, 빈칸 놀이를 틀렸을 때
(function () {
  var M = window.M;
  var KO_OBJ = /[을를](\s|$)/;   // 우리말 뜻에 "~을/를"이 들어 있으면 헷갈리는 문장이다
  var AT_TIME = '시간 앞에는 at·on·in을 나눠 써요. 시각은 at(at seven), 요일·날짜는 on(on Monday), 달·계절·아침저녁은 in(in the morning)이에요. 우리말은 모두 "~에"예요.';
  var T = {
    ja: [
      { id: 'ja-noru', w: 'に', a: '(乗|のっ|のり|のる|のれ|のら)', s: '乗る(타다)는 に와 함께 써요',
        l: '乗る(타다)는 탈것 앞에 を가 아니라 に를 써요. 우리말은 "버스를 타다"지만, 일본어는 "버스에 오르다"처럼 생각해요. 電車に乗る, タクシーに乗る도 같아요.' },
      { id: 'ja-au', w: 'に', a: '(ばったり)?(会|あい|あう|あっ|あわ|あえ|出会|であ)', g: /을|를/, k: KO_OBJ, s: '会う(만나다)는 사람 앞에 に를 써요',
        l: '会う(만나다)는 만나는 사람 앞에 を가 아니라 に를 써요. "친구를 만나다"는 友達に会う예요. 우연히 마주치는 出会う도 같아요.' },
      { id: 'ja-niru', w: 'に', a: '似', s: '似る(닮다)는 に와 함께 써요',
        l: '似る(닮다)는 닮은 사람 앞에 を가 아니라 に를 써요. "아버지를 닮았다"는 父に似ている예요. 보통 似ている 꼴로 써요.' },
      { id: 'ja-kiwotsukeru', w: 'に', a: '(気をつけ|気を付け)', s: '気をつける(조심하다)는 に와 함께 써요',
        l: '気をつける(조심하다)는 조심할 대상 앞에 を가 아니라 に를 써요. すりに気をつける = 소매치기를 조심하다.' },
      { id: 'ja-katsu', w: 'に', a: '(勝|かっ|かち|かつ)', s: '勝つ(이기다)는 に와 함께 써요',
        l: '勝つ(이기다)는 상대나 경기 앞에 に를 써요. 試合に勝つ = 시합에서 이기다, 相手に勝つ = 상대를 이기다.' },
      { id: 'ja-oitsuku', w: 'に', a: '(追い付|追いつ|おいつ)', s: '追いつく(따라잡다)는 に와 함께 써요',
        l: '追いつく(따라잡다)는 따라잡을 상대 앞에 を가 아니라 に를 써요. 前の人に追いつく = 앞사람을 따라잡다.' },
      { id: 'ja-suki', w: 'が', g: /을|를/, k: KO_OBJ, a: '(大?好き|大?すき|大?嫌い|大?きらい)', s: '好き·嫌い는 が와 함께 써요',
        l: '好き(좋아함)·嫌い(싫어함)는 동사가 아니라 상태를 나타내는 말이라서, 좋아하는 대상에 を가 아니라 が를 써요. 漫画が好きです = 만화를 좋아해요.' },
      { id: 'ja-jouzu', w: 'が', g: /을|를/, k: KO_OBJ, a: '(上手|じょうず|下手|へた|得意|とくい|苦手|にがて)', s: '上手·苦手는 が와 함께 써요',
        l: '上手(잘함)·下手(못함)·得意(자신 있음)·苦手(서투름)도 상태를 나타내는 말이라서, 대상에 が를 써요. 日本語が上手です = 일본어를 잘하시네요.' },
      { id: 'ja-wakaru', w: 'が', g: /을|를/, k: KO_OBJ, a: '(分か|わか)', s: '分かる(알다)는 が와 함께 써요',
        l: '分かる(알다)는 "~이 이해되다"라는 뜻이라서, 아는 대상에 を가 아니라 が를 써요. 日本語が分かります = 일본어를 알아요.' },
      { id: 'ja-dekiru', w: 'が', g: /을|를/, k: KO_OBJ, a: '(でき|出来)', x: /借りが/, s: 'できる(할 수 있다)는 が와 함께 써요',
        l: 'できる(할 수 있다)는 "~이 가능하다"라는 뜻이라서, 할 수 있는 일에 を가 아니라 が를 써요. 運転ができます = 운전을 할 수 있어요.' },
      { id: 'ja-kanou', w: 'が', g: /을|를/, k: KO_OBJ, a: '(弾け|話せ|読め|書け|泳げ|食べられ|飲め|作れ|歌え|使え|見られ|来られ|行け|乗れ)', s: '"~할 수 있다" 꼴은 が와 자주 써요',
        l: '読める·話せる처럼 "~할 수 있다" 꼴의 동사는 대상에 を 대신 が를 쓰는 일이 많아요. 漢字が読めます = 한자를 읽을 수 있어요.' },
      { id: 'ja-hoshii', w: 'が', g: /을|를/, k: KO_OBJ, a: '(欲し|ほし)', s: '欲しい(갖고 싶다)는 が와 함께 써요',
        l: '欲しい(갖고 싶다)는 형용사라서, 갖고 싶은 것에 を가 아니라 が를 써요. 新しい靴が欲しいです = 새 신발을 갖고 싶어요.' },
      { id: 'ja-oriru', w: 'を', a: '(降り|おり)', s: '降りる(내리다)는 を와 함께 써요',
        l: '降りる(내리다)는 내리는 곳 앞에 を를 써요. 우리말은 "버스에서 내리다"지만 일본어는 バスを降りる예요.' }
    ],
    en: [
      { id: 'en-listen', b: 'listen(s|ed|ing)?', w: 'to', s: 'listen은 to와 함께 써요',
        l: 'listen(듣다)은 듣는 대상 앞에 to를 붙여요. listen to music = 음악을 듣다. hear는 to 없이 써요.' },
      { id: 'en-wait', b: 'wait(s|ed|ing)?', w: 'for', s: 'wait는 for와 함께 써요',
        l: 'wait(기다리다)는 기다리는 대상 앞에 for를 붙여요. wait for the bus = 버스를 기다리다.' },
      { id: 'en-look', b: 'look(s|ed|ing)?', w: 'at', s: 'look은 at과 함께 써요',
        l: 'look(보다)은 바라보는 대상 앞에 at을 붙여요. look at the sky = 하늘을 보다. see·watch는 at 없이 써요.' },
      { id: 'en-goodat', b: '(good|bad|better|best|great)', w: 'at', s: '"~을 잘하다"는 good at이에요',
        l: '"~을 잘하다"는 be good at이에요. 잘하는 것 앞에 at을 써요. good at math = 수학을 잘하다.' },
      { id: 'en-afraid', b: '(afraid|scared)', w: 'of', s: '"~을 무서워하다"는 afraid of예요',
        l: '"~을 무서워하다"는 be afraid of예요. 무서워하는 것 앞에 of를 써요. afraid of dogs = 개를 무서워하다.' },
      { id: 'en-interested', b: 'interested', w: 'in', s: '"~에 관심이 있다"는 interested in이에요',
        l: '"~에 관심이 있다"는 be interested in이에요. 관심 있는 것 앞에 in을 써요. interested in art = 미술에 관심이 있다.' },
      { id: 'en-depend', b: 'depend(s|ed|ing)?', w: 'on', s: '"~에 달려 있다"는 depend on이에요',
        l: '"~에 달려 있다"는 depend on이에요. It depends on the weather = 날씨에 달려 있어요.' },
      { id: 'en-arrive', b: 'arriv(e|es|ed|ing)', w: /^(at|in)$/i, s: 'arrive는 at이나 in과 함께 써요',
        l: 'arrive(도착하다)는 to가 아니라 at(역·공항 같은 지점)이나 in(도시·나라)을 써요. arrive at the station, arrive in Seoul.' },
      { id: 'en-ride', w: /^(on|off)$/i, a: '(the|a|my) (bus|train|subway|plane|ship|boat)', s: '버스·기차는 on을 써요',
        l: '버스·기차·비행기를 탈 때는 on을 써요. on the bus = 버스를 타고, get on·get off = 타다·내리다. 승용차·택시는 in을 써요(in a taxi).' },
      { id: 'en-at-time', w: 'at', a: '(\\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|night|midnight|lunch)\\b', s: '시각 앞에는 at을 써요', l: AT_TIME },
      { id: 'en-on-day', w: 'on', a: '(monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekends?|the weekend|my birthday|christmas day)\\b', s: '요일·날짜 앞에는 on을 써요', l: AT_TIME },
      { id: 'en-in-period', w: 'in', a: '(the )?(morning|afternoon|evening|january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|fall|autumn|winter|\\d{4})\\b', s: '달·계절·아침저녁 앞에는 in을 써요', l: AT_TIME }
    ],
    zh: [
      { id: 'zh-zai', w: '在', g: /에서/, tx: false, s: '在 + 장소는 동사 앞에 와요',
        l: '在 + 장소는 "~에서"예요. 우리말과 달리 장소는 동사 앞에, 목적어는 동사 뒤에 와요. 我在家吃饭 = 나는 집에서 밥을 먹어요.' },
      { id: 'zh-measure', w: /^[一两二三四五六七八九十几][个本杯张件只条瓶双位家块辆台节]$/, s: '수 뒤에는 세는 말(양사)이 와요',
        l: '중국어는 수 뒤에 세는 말(양사)이 꼭 들어가요. 우리말 "한 명, 세 권"처럼요. 一个人 = 사람 한 명, 三本书 = 책 세 권, 一杯茶 = 차 한 잔.' },
      { id: 'zh-le', w: '了', s: '了는 끝났거나 바뀐 것을 나타내요',
        l: '了는 동작이 끝났거나(완료) 상황이 바뀐 것(변화)을 나타내요. 동사 바로 뒤나 문장 끝에 붙여요. 我明白了 = 이해했어요.' },
      { id: 'zh-ma', w: '吗', s: '吗는 문장 끝에 붙여 질문을 만들어요',
        l: '吗를 문장 끝에 붙이면 "네·아니요"로 답하는 질문이 돼요. 말의 순서는 바꾸지 않아요. 你好吗? = 잘 지내요?' },
      { id: 'zh-ba', w: '把', s: '把는 목적어를 동사 앞으로 가져와요',
        l: '把는 목적어를 동사 앞으로 가져올 때 써요. "무엇을 어떻게 했다"를 또렷하게 말해요. 把门关上 = 문을 닫아요.' },
      { id: 'zh-de-deg', w: /^[^记觉值获取显晓舍使免懂]?得$/, g: /하게|정도|것이|게$/, tx: false, s: '동사 뒤 得는 정도를 말해요',
        l: '동사 뒤 得는 그 동작이 어떤지(정도)를 이어서 말해요. 他跑得很快 = 그는 빨리 달려요.' },
      { id: 'zh-de', w: '的', s: '的는 앞말이 뒷말을 꾸며요',
        l: '的는 "~의, ~한"처럼 앞말이 뒷말을 꾸밀 때 써요. 我的书 = 내 책, 好看的衣服 = 예쁜 옷.' }
    ]
  };
  // 빈칸 놀이에서 둘 다 정답처럼 보이는 낱말은 함께 보기로 내지 않는다
  var SWAP = { ja: { 'は': ['が'], 'が': ['は'] }, en: { a: ['the'], an: ['the'], the: ['a', 'an'] } };

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function wSrc(w) { return w instanceof RegExp ? w.source.replace(/^\^/, '').replace(/\$$/, '') : esc(w); }
  function wHit(w, tok) { return w instanceof RegExp ? w.test(tok) : (tok === w || tok.toLowerCase() === w); }
  function sepOf(lang) { return lang === 'en' || lang === 'ne' ? ' ' : ''; }

  // 문장(낱말 조각이 있으면 조각으로, 없으면 글 전체로)에서 해설을 찾는다
  // 돌려주는 값: { tip, i: 해설이 붙는 조각, j: 짝이 되는 조각 } (글 전체로 찾았으면 i·j 는 -1)
  M.tipOf = function (sn) {
    var list = sn && T[sn.lang]; if (!list) return null;
    var sep = sepOf(sn.lang), sp = sep ? '\\s+' : '', fl = sn.lang === 'en' ? 'i' : '';
    for (var n = 0; n < list.length; n++) {
      var tp = list[n];
      if (sn.w && sn.w.length) {
        if (tp.x && tp.x.test(sn.w.join(sep))) continue;   // x: 뜻이 다른 쓰임은 뺀다
        for (var i = 0; i < sn.w.length; i++) {
          if (!wHit(tp.w, sn.w[i])) continue;
          if (tp.b && !(i > 0 && new RegExp('^' + tp.b + '$', 'i').test(sn.w[i - 1]))) continue;
          if (tp.a && !new RegExp('^' + tp.a, fl).test(sn.w.slice(i + 1).join(sep))) continue;
          if (tp.g && !(sn.g && sn.g[i] && tp.g.test(sn.g[i])) && !(tp.k && sn.k && tp.k.test(sn.k))) continue;   // 낱말 풀이나 우리말 뜻이 맞아야 붙인다
          return { tip: tp, i: i, j: tp.b ? i - 1 : tp.a ? i + 1 : i };
        }
      } else if (sn.t && tp.tx !== false) {
        var re = new RegExp((fl ? '\\b' : '') + (tp.b ? '(?:' + tp.b + ')' + sp : '') + '(?:' + wSrc(tp.w) + ')' + (tp.a ? sp + '(?:' + tp.a + ')' : '') + (fl && !tp.a ? '\\b' : ''), fl);
        if (re.test(sn.t) && !(tp.x && tp.x.test(sn.t))) return { tip: tp, i: -1, j: -1 };
      }
    }
    return null;
  };
  // 처음 본 해설이면 true (맞혔을 때 짧은 해설은 한 번만 보여 준다)
  M.tipFirst = function (tp) {
    var ui = M.P.ui, seen = ui.tipSeen || (ui.tipSeen = {});
    if (seen[tp.id]) return false;
    seen[tp.id] = 1; M.save(); return true;
  };
  M.tipSwap = function (lang, w) { var m = SWAP[lang]; return (m && m[w]) || []; };
  M.TIPS = T;
})();
