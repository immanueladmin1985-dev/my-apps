// 낚시 (말씨정원). 강·바다의 물가에서 찌가 쑥 들어갈 때 눌러 낚는다.
// 물고기는 실제 시간대(아침·낮·저녁·밤)에 따라 다르고, 잡을 때마다 배우는 언어로 이름을 알려 준다.
(function () {
  var M = window.M, $ = M.$, esc = M.esc;
  // 미끼: 지렁이를 사서 쓰거나 잡은 작은 물고기를 쓴다. 좋은 미끼일수록 귀한 물고기가 잘 문다
  var BAITS = {
    worm: { name: '지렁이', em: '🪱', img: 'it-worm', price: 5, mult: 1, desc: '보통 미끼' },
    fat: { name: '통통 지렁이', em: '🪱', img: 'it-worm-fat', price: 20, mult: 2.2, desc: '귀한 물고기 2배' },
    gold: { name: '황금 지렁이', em: '🪱', img: 'it-worm-gold', price: 60, mult: 4.5, desc: '귀한 물고기 4배 넘게' },
    fish: { name: '작은 물고기 미끼', em: '🐟', img: 'it-bait-fish', price: 0, mult: 3.2, desc: '가방의 ★1 흔한 물고기 한 마리 (가장 많이 가진 것부터) · 큰 물고기가 잘 물어요' }
  };
  M.BAITS = BAITS;
  function bIcon(k, cls) { return '<img class="' + (cls || 'inl') + '" src="img/w/' + BAITS[k].img + '.png" alt="">'; }
  M.baitIcon = bIcon;
  function bait() { var b = M.P.bait = M.P.bait || { worm: 3, fat: 0, gold: 0, use: 'worm' }; return b; }
  // 미끼로 쓰는 물고기: 희귀도 ★1(흔함)이면서 값이 싼(60코인 이하) 물고기만. 가장 많이 가진 것부터 쓴다 (같으면 더 싼 것)
  function smallFish() { var fb = M.P.fishBag || {}; return FISH.filter(function (f) { return f.r === 1 && f.price <= 60 && fb[f.id] > 0; }).sort(function (a, b) { return (fb[b.id] - fb[a.id]) || (a.price - b.price); }); }
  function baitLeft(k) { return k === 'fish' ? smallFish().reduce(function (a, f) { return a + M.P.fishBag[f.id]; }, 0) : bait()[k] || 0; }
  function useBait(k) {
    if (k === 'fish') { var f = smallFish()[0]; if (!f) return false; M.P.fishBag[f.id]--; return true; }
    var b = bait(); if (!b[k]) return false; b[k]--; return true;
  }
  M.baitSheet = function (where, then) {
    var b = bait(), d = M.modal('<h3><img class="inl" src="img/w/it-rod.png" alt=""> 미끼 고르기</h3><p class="hint">좋은 미끼일수록 귀한(★★★) 물고기가 잘 물어요</p><div class="list" id="bList"></div><button class="btn ghost wide" data-close>닫기</button>');
    function paint() {
      d.querySelector('#bList').innerHTML = Object.keys(BAITS).map(function (k) {
        var B = BAITS[k], n = baitLeft(k);
        return '<div class="litem' + (b.use === k ? ' on' : '') + '"><span class="le dishe">' + bIcon(k, '') + '</span><span class="ln">' + B.name + ' <small>' + B.desc + ' · 가진 것 ' + n + (k === 'fish' ? (n ? '<br>다음에 쓸 것: ' + smallFish()[0].em + ' ' + smallFish()[0].ko + ' · 쓸 수 있는 것: ' + smallFish().map(function (f) { return f.ko + ' ' + M.P.fishBag[f.id]; }).join(', ') : '<br>★1 흔한 물고기(값 60코인 이하)가 가방에 있으면 써요') : '') + '</small></span>' +
          (k === 'fish' ? '' : '<button class="btn" data-bb="' + k + '"><img class="inl" src="img/coin.png" alt="">' + B.price + '×3</button>') +
          '<button class="btn primary" data-bu="' + k + '"' + (n ? '' : ' disabled') + '>쓰기</button></div>';
      }).join('');
    }
    paint();
    d.addEventListener('click', function (e) {
      var bb = e.target.closest('[data-bb]'), bu = e.target.closest('[data-bu]');
      if (bb) { var k = bb.dataset.bb; if (!M.spend('coins', BAITS[k].price * 3)) { M.toast('코인이 모자라요'); return; } b[k] = (b[k] || 0) + 3; M.save(); M.sfx('coin'); paint(); return; }
      if (bu && !bu.disabled) { b.use = bu.dataset.bu; M.save(); d.close(); if (then) then(); else if (where) M.fishStart(where); }
    });
  };
  // t: 나오는 시간대 (m 아침 5~10시, d 낮 10~17시, e 저녁 17~20시, n 밤 20~5시)
  var FISH = [
    { id: 'crucian', ko: '붕어', em: '🐟', at: 'river', t: 'mden', r: 1, size: [8, 25], price: 15, ja: ['フナ', 'ふな'], en: ['crucian carp'], zh: ['鲫鱼', 'jìyú'] },
    { id: 'carp', ko: '잉어', em: '🐟', at: 'river', t: 'mde', r: 2, size: [30, 70], price: 40, ja: ['コイ', 'こい'], en: ['carp'], zh: ['鲤鱼', 'lǐyú'] },
    { id: 'catfish', ko: '메기', em: '🐟', at: 'river', t: 'en', r: 2, size: [30, 80], price: 45, ja: ['ナマズ', 'なまず'], en: ['catfish'], zh: ['鲶鱼', 'niányú'] },
    { id: 'trout', ko: '송어', em: '🐟', at: 'river', t: 'm', r: 2, size: [25, 60], price: 50, ja: ['マス', 'ます'], en: ['trout'], zh: ['鳟鱼', 'zūnyú'] },
    { id: 'crayfish', ko: '가재', em: '🦞', at: 'river', t: 'den', r: 1, size: [6, 14], price: 20, ja: ['ザリガニ', 'ざりがに'], en: ['crayfish'], zh: ['小龙虾', 'xiǎolóngxiā'] },
    { id: 'loach', ko: '미꾸라지', em: '🐟', at: 'river', t: 'mn', r: 1, size: [8, 18], price: 18, ja: ['ドジョウ', 'どじょう'], en: ['loach'], zh: ['泥鳅', 'níqiu'] },
    { id: 'mackerel', ko: '고등어', em: '🐟', at: 'sea', t: 'mde', r: 1, size: [25, 45], price: 25, ja: ['サバ', 'さば'], en: ['mackerel'], zh: ['鲭鱼', 'qīngyú'] },
    { id: 'seabream', ko: '도미', em: '🐠', at: 'sea', t: 'md', r: 2, size: [30, 60], price: 60, ja: ['タイ', 'たい'], en: ['sea bream'], zh: ['鲷鱼', 'diāoyú'] },
    { id: 'squid', ko: '오징어', em: '🦑', at: 'sea', t: 'en', r: 1, size: [20, 40], price: 30, ja: ['イカ', 'いか'], en: ['squid'], zh: ['鱿鱼', 'yóuyú'] },
    { id: 'octopus', ko: '문어', em: '🐙', at: 'sea', t: 'den', r: 2, size: [40, 90], price: 55, ja: ['タコ', 'たこ'], en: ['octopus'], zh: ['章鱼', 'zhāngyú'] },
    { id: 'puffer', ko: '복어', em: '🐡', at: 'sea', t: 'dn', r: 2, size: [15, 35], price: 50, ja: ['フグ', 'ふぐ'], en: ['pufferfish'], zh: ['河豚', 'hétún'] },
    { id: 'shrimp', ko: '새우', em: '🦐', at: 'sea', t: 'mden', r: 1, size: [5, 15], price: 15, ja: ['エビ', 'えび'], en: ['shrimp'], zh: ['虾', 'xiā'] },
    { id: 'jelly', ko: '해파리', em: '🪼', at: 'sea', t: 'n', r: 1, size: [10, 30], price: 20, ja: ['クラゲ', 'くらげ'], en: ['jellyfish'], zh: ['水母', 'shuǐmǔ'] },
    { id: 'tuna', ko: '참치', em: '🐟', at: 'sea', t: 'md', r: 3, size: [80, 200], price: 150, ja: ['マグロ', 'まぐろ'], en: ['tuna'], zh: ['金枪鱼', 'jīnqiāngyú'] },
    { id: 'ayu', ko: '은어', em: '🐟', at: 'river', t: 'md', r: 2, size: [15, 30], price: 45, ja: ['アユ', 'あゆ'], en: ['sweetfish'], zh: ['香鱼', 'xiāngyú'] },
    { id: 'mandarin', ko: '쏘가리', em: '🐟', at: 'river', t: 'en', r: 2, size: [20, 50], price: 60, ja: ['ケツギョ', 'けつぎょ'], en: ['mandarin fish'], zh: ['鳜鱼', 'guìyú'] },
    { id: 'goldfish', ko: '금붕어', em: '🐠', at: 'river', t: 'md', r: 1, size: [5, 15], price: 25, ja: ['キンギョ', 'きんぎょ'], en: ['goldfish'], zh: ['金鱼', 'jīnyú'] },
    { id: 'chub', ko: '피라미', em: '🐟', at: 'river', t: 'mde', r: 1, size: [8, 15], price: 12, ja: ['オイカワ', 'おいかわ'], en: ['pale chub'], zh: ['宽鳍鱲', 'kuānqíliè'] },
    { id: 'eel', ko: '장어', em: '🐍', at: 'river', t: 'n', r: 2, size: [40, 100], price: 80, ja: ['ウナギ', 'うなぎ'], en: ['eel'], zh: ['鳗鱼', 'mányú'] },
    { id: 'turtle', ko: '거북이', em: '🐢', at: 'river', t: 'd', r: 2, size: [15, 30], price: 70, ja: ['カメ', 'かめ'], en: ['turtle'], zh: ['乌龟', 'wūguī'] },
    { id: 'frog', ko: '개구리', em: '🐸', at: 'river', t: 'men', r: 1, size: [5, 10], price: 15, ja: ['カエル', 'かえる'], en: ['frog'], zh: ['青蛙', 'qīngwā'] },
    { id: 'tadpole', ko: '올챙이', em: '🐸', at: 'river', t: 'md', r: 1, size: [1, 3], price: 5, ja: ['オタマジャクシ', 'おたまじゃくし'], en: ['tadpole'], zh: ['蝌蚪', 'kēdǒu'] },
    { id: 'medaka', ko: '송사리', em: '🐟', at: 'river', t: 'md', r: 1, size: [2, 4], price: 8, ja: ['メダカ', 'めだか'], en: ['killifish'], zh: ['青鳉', 'qīngjiāng'] },
    { id: 'sturgeon', ko: '철갑상어', em: '🐟', at: 'river', t: 'en', r: 3, size: [100, 250], price: 250, ja: ['チョウザメ', 'ちょうざめ'], en: ['sturgeon'], zh: ['鲟鱼', 'xúnyú'] },
    { id: 'goldcarp', ko: '황금 잉어', em: '🐟', at: 'river', t: 'me', r: 3, size: [40, 80], price: 300, ja: ['キンゴイ', 'きんごい'], en: ['golden carp'], zh: ['金色鲤鱼', 'jīnsè lǐyú'] },
    { id: 'rainbow', ko: '무지개송어', em: '🐟', at: 'river', t: 'm', r: 3, size: [30, 70], price: 220, ja: ['ニジマス', 'にじます'], en: ['rainbow trout'], zh: ['虹鳟', 'hóngzūn'] },
    { id: 'flounder', ko: '광어', em: '🐟', at: 'sea', t: 'dn', r: 2, size: [30, 70], price: 60, ja: ['ヒラメ', 'ひらめ'], en: ['flounder'], zh: ['比目鱼', 'bǐmùyú'] },
    { id: 'salmon', ko: '연어', em: '🐟', at: 'sea', t: 'me', r: 2, size: [50, 90], price: 70, ja: ['サケ', 'さけ'], en: ['salmon'], zh: ['三文鱼', 'sānwényú'] },
    { id: 'hairtail', ko: '갈치', em: '🐟', at: 'sea', t: 'n', r: 2, size: [60, 120], price: 55, ja: ['タチウオ', 'たちうお'], en: ['cutlassfish'], zh: ['带鱼', 'dàiyú'] },
    { id: 'saury', ko: '꽁치', em: '🐟', at: 'sea', t: 'me', r: 1, size: [25, 35], price: 20, ja: ['サンマ', 'さんま'], en: ['Pacific saury'], zh: ['秋刀鱼', 'qiūdāoyú'] },
    { id: 'horsemack', ko: '전갱이', em: '🐟', at: 'sea', t: 'mde', r: 1, size: [15, 35], price: 18, ja: ['アジ', 'あじ'], en: ['horse mackerel'], zh: ['竹荚鱼', 'zhújiáyú'] },
    { id: 'clown', ko: '흰동가리', em: '🐠', at: 'sea', t: 'd', r: 2, size: [6, 11], price: 50, ja: ['カクレクマノミ', 'かくれくまのみ'], en: ['clownfish'], zh: ['小丑鱼', 'xiǎochǒuyú'] },
    { id: 'bluetang', ko: '블루탱', em: '🐠', at: 'sea', t: 'd', r: 2, size: [15, 30], price: 55, ja: ['ナンヨウハギ', 'なんようはぎ'], en: ['blue tang'], zh: ['蓝倒吊', 'lán dàodiào'] },
    { id: 'seahorse', ko: '해마', em: '🐠', at: 'sea', t: 'md', r: 2, size: [5, 15], price: 65, ja: ['タツノオトシゴ', 'たつのおとしご'], en: ['seahorse'], zh: ['海马', 'hǎimǎ'] },
    { id: 'ray', ko: '가오리', em: '🐟', at: 'sea', t: 'en', r: 2, size: [60, 150], price: 75, ja: ['エイ', 'えい'], en: ['stingray'], zh: ['魟鱼', 'hóngyú'] },
    { id: 'moray', ko: '곰치', em: '🐟', at: 'sea', t: 'n', r: 2, size: [60, 150], price: 70, ja: ['ウツボ', 'うつぼ'], en: ['moray eel'], zh: ['海鳗', 'hǎimán'] },
    { id: 'whaleshark', ko: '고래상어', em: '🦈', at: 'sea', t: 'd', r: 3, size: [400, 1000], price: 500, ja: ['ジンベエザメ', 'じんべえざめ'], en: ['whale shark'], zh: ['鲸鲨', 'jīngshā'] },
    { id: 'dolphin', ko: '돌고래', em: '🐬', at: 'sea', t: 'md', r: 3, size: [150, 300], price: 400, ja: ['イルカ', 'いるか'], en: ['dolphin'], zh: ['海豚', 'hǎitún'] },
    { id: 'seaturtle', ko: '바다거북', em: '🐢', at: 'sea', t: 'de', r: 3, size: [70, 150], price: 350, ja: ['ウミガメ', 'うみがめ'], en: ['sea turtle'], zh: ['海龟', 'hǎiguī'] },
    { id: 'shark', ko: '상어', em: '🦈', at: 'sea', t: 'en', r: 3, size: [100, 300], price: 200, ja: ['サメ', 'さめ'], en: ['shark'], zh: ['鲨鱼', 'shāyú'] }
  ];
  function fimg(f) { return '<img src="img/w/fish-' + f.id + '.png" alt="' + f.ko + '">'; }
  var TNAME = { m: '아침', d: '낮', e: '저녁', n: '밤' };
  M.FISH = FISH;
  function slot() { var h = new Date().getHours(); return h >= 5 && h < 10 ? 'm' : h < 17 && h >= 10 ? 'd' : h >= 17 && h < 20 ? 'e' : 'n'; }
  function dex() { M.P.fishDex = M.P.fishDex || {}; return M.P.fishDex; }
  function nameOf(f, lang) { if (lang === 'kor' || lang === 'math') return { t: f.ko, r: '' }; if (lang === 'ken') lang = 'en'; var v = f[lang] || f.en; return { t: v[0], r: lang === 'en' ? '' : v[1] || '' }; }
  // ---------- 장비: 낚싯대·찌 ----------
  // 낚싯대: 잡은 물고기 수를 채우고 코인을 내면 산다. 좋을수록 귀한 물고기가 잘 물고(luck), 빨리 감고(power), 줄이 튼튼하다(line)
  var RODS = [
    { id: 'bamboo', name: '대나무 낚싯대', need: 0, price: 0, luck: 1, power: 1, line: 1, col: '#c9a86a' },
    { id: 'wood', name: '원목 낚싯대', need: 15, price: 300, luck: 1.2, power: 1.15, line: 1.1, col: '#a0663a' },
    { id: 'fiber', name: '유리섬유 낚싯대', need: 40, price: 900, luck: 1.45, power: 1.3, line: 1.22, col: '#5fa8d3' },
    { id: 'carbon', name: '카본 낚싯대', need: 80, price: 2000, luck: 1.75, power: 1.45, line: 1.35, col: '#3d405b' },
    { id: 'silver', name: '은빛 낚싯대', need: 150, price: 4500, luck: 2.1, power: 1.6, line: 1.5, col: '#9aa5b1' },
    { id: 'gold', name: '황금 낚싯대', need: 250, price: 9000, luck: 2.5, power: 1.8, line: 1.7, col: '#e0a800' }
  ];
  // 찌: 무엇을 잘 낚을지 정한다 (하나만 단다)
  var DEEP = { squid: 1, octopus: 1, moray: 1, ray: 1, hairtail: 1, flounder: 1, shark: 1, whaleshark: 1, eel: 1, catfish: 1, sturgeon: 1, puffer: 1 };
  var FLOATS = [
    { id: 'basic', name: '기본 찌', em: '🔴', need: 0, price: 0, desc: '특별한 효과는 없어요' },
    { id: 'small', name: '작은 찌', em: '🟡', need: 5, price: 120, desc: '★1 흔한 물고기가 3배 잘 물어요 (미끼용 물고기 모으기)' },
    { id: 'big', name: '큰 찌', em: '🟠', need: 20, price: 450, desc: '몸집 큰 물고기가 2.5배 잘 물고, 잡은 물고기가 15% 더 커요' },
    { id: 'deep', name: '심해 찌', em: '🔵', need: 35, price: 700, desc: '깊은 물에 사는 물고기(오징어·문어·장어·상어…)가 2.5배 잘 물어요' },
    { id: 'shine', name: '반짝 찌', em: '✨', need: 80, price: 1600, desc: '★3 귀한 물고기가 1.8배 잘 물고, 흔한 물고기는 덜 물어요' }
  ];
  M.RODS = RODS; M.FLOATS = FLOATS;
  function gear() { var g = M.P.fishGear = M.P.fishGear || { rod: 'bamboo', rods: { bamboo: 1 }, float: 'basic', floats: { basic: 1 } }; return g; }
  function rodNow() { var g = gear(); return RODS.filter(function (r) { return r.id === g.rod; })[0] || RODS[0]; }
  function floatNow() { var g = gear(); return FLOATS.filter(function (r) { return r.id === g.float; })[0] || FLOATS[0]; }
  function caughtTotal() { var d = dex(); return Object.keys(d).reduce(function (a, k) { return a + ((d[k] && d[k].n) || 0); }, 0); }
  M.fishCaughtTotal = caughtTotal;
  function big(f) { return f.size[1] >= 80; }
  function weights(where, mult) {
    var now = slot(), pool = FISH.filter(function (f) { return f.at === where && f.t.indexOf(now) >= 0; });
    var luck = M.luckOn && M.luckOn(), mu = (mult || 1) * rodNow().luck, fl = floatNow().id;
    var w = pool.map(function (f) {
      var x = f.r === 1 ? 10 : f.r === 2 ? 5 * Math.sqrt(mu) : (luck ? 3 : 1.3) * mu;
      if (fl === 'small') x *= f.r === 1 ? 3 : 0.6;
      else if (fl === 'big' && big(f)) x *= 2.5;
      else if (fl === 'deep' && DEEP[f.id]) x *= 2.5;
      else if (fl === 'shine') x *= f.r === 3 ? 1.8 : f.r === 1 ? 0.6 : 1;
      return x;
    });
    return { pool: pool, w: w };
  }
  function pick(where, mult) {
    var o = weights(where, mult), sum = o.w.reduce(function (a, b) { return a + b; }, 0), x = Math.random() * sum;
    for (var i = 0; i < o.pool.length; i++) { x -= o.w[i]; if (x <= 0) return o.pool[i]; }
    return o.pool[0];
  }
  // 준비 화면에 보여 줄 확률 (지금 장비·미끼·시간대 기준)
  function odds(where, bk) {
    var o = weights(where, BAITS[bk].mult * (bk === 'fish' && where === 'river' ? 0.6 : 1) * (M.buffOn && M.buffOn('fish') ? 1.8 : 1) * (M.weatherFishMult ? M.weatherFishMult() : 1)), sum = o.w.reduce(function (a, b) { return a + b; }, 0) || 1, r = [0, 0, 0, 0];
    o.pool.forEach(function (f, i) { r[f.r] += o.w[i] / sum; });
    return r;
  }

  var cur = null;
  // 낚시하기: 먼저 장비(낚싯대·찌)와 미끼를 고르는 준비 화면을 띄운다
  M.fishStart = function (where) {
    if (M.visiting) { M.toast('🦝 방문 중에는 낚시할 수 없어요'); return; }
    if (cur) return;
    setupSheet(where);
  };
  function setupSheet(where) {
    var g = gear(), b = bait(), tab = 'rod';
    var d = M.modal('<h3>🎣 ' + (where === 'river' ? '강' : '바다') + ' 낚시 준비</h3><div class="fsgear" id="fsNow"></div><div class="tabs fstabs" id="fsTabs"></div><div id="fsBody"></div>' +
      '<div class="fsgo"><button class="btn primary wide big" id="fsCast">🎣 던지기!</button></div>', { page: true, cls: 'fishsetup' });
    function now() {
      var r = rodNow(), fl = floatNow(), bk = b.use || 'worm', o = odds(where, bk), pc = function (x) { return x < 0.01 && x > 0 ? '1%↓' : Math.round(x * 100) + '%'; };
      d.querySelector('#fsNow').innerHTML = '<div class="fsnow"><span class="fsrod" style="--rc:' + r.col + '">🎣</span><span><b>' + r.name + '</b><small>' + fl.em + ' ' + fl.name + ' · ' + bIcon(bk) + ' ' + BAITS[bk].name + ' (' + baitLeft(bk) + ')</small></span></div>' +
        '<div class="fsodds"><span class="r1">★ ' + pc(o[1]) + '</span><span class="r2">★★ ' + pc(o[2]) + '</span><span class="r3">★★★ ' + pc(o[3]) + '</span><small>지금(' + TNAME[slot()] + ') 이 장비로 물 확률 · 잡은 물고기 ' + caughtTotal() + '마리</small></div>';
      d.querySelector('#fsTabs').innerHTML = [['rod', '🎣 낚싯대'], ['float', '🔴 찌'], ['bait', '🪱 미끼']].map(function (t) { return '<button data-fst="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
      var n = caughtTotal(), coins = M.P.coins || 0, body = d.querySelector('#fsBody');
      if (tab === 'rod') body.innerHTML = '<div class="fslist">' + RODS.map(function (r) {
        var own = g.rods[r.id], use = g.rod === r.id, lock = n < r.need;
        return '<div class="fsitem' + (use ? ' on' : '') + (lock && !own ? ' lock' : '') + '"><span class="fsrod" style="--rc:' + r.col + '">🎣</span><span class="fsin"><b>' + r.name + '</b><small>귀한 물고기 ×' + r.luck + ' · 감는 힘 ×' + r.power + ' · 줄 ×' + r.line + '</small>' +
          (own ? '' : '<small>' + (lock ? '🔒 물고기 ' + r.need + '마리 잡으면 (지금 ' + n + ')' : '살 수 있어요') + '</small>') + '</span>' +
          (use ? '<b class="fsuse">쓰는 중</b>' : own ? '<button class="btn" data-rod="' + r.id + '">쓰기</button>' : '<button class="btn primary" data-rbuy="' + r.id + '"' + (lock || coins < r.price ? ' disabled' : '') + '><img class="inl" src="img/coin.png" alt="">' + M.fmt(r.price) + '</button>') + '</div>';
      }).join('') + '</div>';
      else if (tab === 'float') body.innerHTML = '<div class="fslist">' + FLOATS.map(function (f) {
        var own = g.floats[f.id], use = g.float === f.id, lock = n < f.need;
        return '<div class="fsitem' + (use ? ' on' : '') + (lock && !own ? ' lock' : '') + '"><span class="fsrod">' + f.em + '</span><span class="fsin"><b>' + f.name + '</b><small>' + f.desc + '</small>' + (own ? '' : '<small>' + (lock ? '🔒 물고기 ' + f.need + '마리 잡으면' : '살 수 있어요') + '</small>') + '</span>' +
          (use ? '<b class="fsuse">다는 중</b>' : own ? '<button class="btn" data-flt="' + f.id + '">달기</button>' : '<button class="btn primary" data-fbuy="' + f.id + '"' + (lock || coins < f.price ? ' disabled' : '') + '><img class="inl" src="img/coin.png" alt="">' + M.fmt(f.price) + '</button>') + '</div>';
      }).join('') + '</div>';
      else body.innerHTML = '<div class="fslist">' + Object.keys(BAITS).map(function (k) {
        var B = BAITS[k], left = baitLeft(k), use = (b.use || 'worm') === k;
        return '<div class="fsitem' + (use ? ' on' : '') + '"><span class="fsrod">' + bIcon(k, '') + '</span><span class="fsin"><b>' + B.name + ' <small>가진 것 ' + left + '</small></b><small>' + B.desc + (k === 'fish' && left ? ' · 다음에 쓸 것: ' + smallFish()[0].ko : '') + '</small></span>' +
          (k === 'fish' ? '' : '<button class="btn" data-bbuy="' + k + '"><img class="inl" src="img/coin.png" alt="">' + B.price + '×3</button>') + (use ? '<b class="fsuse">쓰는 중</b>' : '<button class="btn primary" data-buse="' + k + '"' + (left ? '' : ' disabled') + '>쓰기</button>') + '</div>';
      }).join('') + '</div>';
    }
    now();
    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-fst]'); if (t) { tab = t.dataset.fst; now(); return; }
      var x;
      if ((x = e.target.closest('[data-rod]'))) { g.rod = x.dataset.rod; M.save(); now(); return; }
      if ((x = e.target.closest('[data-flt]'))) { g.float = x.dataset.flt; M.save(); now(); return; }
      if ((x = e.target.closest('[data-rbuy]')) && !x.disabled) { var r = RODS.filter(function (q) { return q.id === x.dataset.rbuy; })[0]; if (!M.spend('coins', r.price)) { M.toast('코인이 모자라요'); return; } g.rods[r.id] = 1; g.rod = r.id; M.save(); M.sfx('win'); M.toast('🎣 ' + M.j(r.name, '을', '를') + ' 샀어요!'); now(); return; }
      if ((x = e.target.closest('[data-fbuy]')) && !x.disabled) { var f = FLOATS.filter(function (q) { return q.id === x.dataset.fbuy; })[0]; if (!M.spend('coins', f.price)) { M.toast('코인이 모자라요'); return; } g.floats[f.id] = 1; g.float = f.id; M.save(); M.sfx('win'); M.toast(f.em + ' ' + M.j(f.name, '을', '를') + ' 샀어요!'); now(); return; }
      if ((x = e.target.closest('[data-bbuy]'))) { var k = x.dataset.bbuy; if (!M.spend('coins', BAITS[k].price * 3)) { M.toast('코인이 모자라요'); return; } b[k] = (b[k] || 0) + 3; M.save(); M.sfx('coin'); now(); return; }
      if ((x = e.target.closest('[data-buse]')) && !x.disabled) { b.use = x.dataset.buse; M.save(); now(); return; }
      if (e.target.closest('#fsCast')) {
        var bk = b.use || 'worm';
        if (!baitLeft(bk)) { tab = 'bait'; now(); M.toast(M.j(BAITS[bk].name, '이', '가') + ' 없어요. 미끼를 사거나 다른 미끼를 골라 주세요'); return; }
        d.close(); M.fishCast(where);
      }
    });
  }
  M.fishSetup = setupSheet;
  // 바로 던지기 (준비 화면의 "던지기", 잡은 뒤 "한 번 더", "다시 던지기")
  M.fishCast = function (where) {
    if (cur) return;
    var bk = bait().use || 'worm';
    if (!baitLeft(bk) || !useBait(bk)) { M.toast(M.j(BAITS[bk].name, '이', '가') + ' 떨어졌어요. 미끼를 골라 주세요'); setupSheet(where); return; }
    bait().use = bk; M.save();
    var host = document.querySelector('.world'); if (!host) return;
    var el = document.createElement('div'); el.className = 'fishing ' + where; el.id = 'fishing';
    el.innerHTML = '<div class="fhead">🎣 ' + (where === 'river' ? '강' : '바다') + '에서 낚시 중 <small>' + TNAME[slot()] + ' · ' + rodNow().name + ' · ' + floatNow().em + '</small></div><div class="fwater"><div class="fwave"></div><div class="fwave w2"></div><div class="fring"></div><div class="fbob" id="fBob"><img src="img/w/it-bobber.png" alt=""></div><div class="fexcl" id="fEx"><img src="img/w/fx-alert.png" alt="!"></div></div>' +
      '<p class="fmsg" id="fMsg">' + bIcon(bk) + ' ' + BAITS[bk].name + '(남은 것 ' + baitLeft(bk) + ')로 던졌어요… 찌가 쑥 들어가면 눌러요!</p><button class="btn primary wide fpull" id="fPull">낚아채기!</button><button class="btn ghost wide" id="fStop">그만하기</button><button class="btn ghost wide" id="fBait">🎣 장비·미끼 바꾸기</button>';
    document.body.appendChild(el);   // 화면 전체를 덮는다 (마을 화면의 transform 영향을 받지 않게 body 에 붙인다)
    cur = { where: where, state: 'wait', fish: pick(where, BAITS[bk].mult * (bk === 'fish' && where === 'river' ? 0.6 : 1) * (M.buffOn && M.buffOn('fish') ? 1.8 : 1) * (M.weatherFishMult ? M.weatherFishMult() : 1)), timers: [], bait: bk };
    var wait = 1800 + Math.random() * 4500;
    // 입질 몇 번 (살짝 흔들림) 뒤에 진짜로 문다
    cur.timers.push(setTimeout(function () { nibble(); }, wait * 0.45));
    cur.timers.push(setTimeout(function () { bite(); }, wait));
    $('fPull').onclick = pull; $('fStop').onclick = function () { end(); }; $('fBait').onclick = function () { var w = cur.where; end(); setupSheet(w); };
    el.querySelector('.fwater').onclick = pull;
  };
  function nibble() { if (!cur || cur.state !== 'wait') return; var b = $('fBob'); if (b) { b.classList.remove('nib'); void b.offsetWidth; b.classList.add('nib'); } M.buzz(10); }
  function bite() {
    if (!cur || cur.state !== 'wait') return;
    cur.state = 'bite'; cur.biteAt = Date.now();
    $('fBob').classList.add('down'); $('fEx').classList.add('on'); $('fMsg').textContent = '지금이에요!'; M.buzz([30, 20, 30]); M.sfx('pop');
    var win = cur.fish.r === 3 ? 650 : cur.fish.r === 2 ? 800 : 1000;   // 귀한 물고기일수록 짧다
    cur.timers.push(setTimeout(function () { if (cur && cur.state === 'bite') { cur.state = 'miss'; $('fMsg').textContent = '앗, 물고기가 미끼만 먹고 갔어요…'; $('fBob').classList.remove('down'); $('fEx').classList.remove('on'); M.sfx('bad'); retry(); } }, win));
  }
  function pull() {
    if (!cur) return;
    if (cur.state === 'wait') { cur.state = 'miss'; cur.timers.forEach(clearTimeout); $('fMsg').textContent = '너무 일찍 당겼어요! 물고기가 도망갔어요'; M.sfx('bad'); retry(); return; }
    if (cur.state !== 'bite') return;
    cur.state = 'fight'; cur.timers.forEach(clearTimeout); M.sfx('ok');
    fight(cur.fish);
  }
  // ---------- 낚아 올리기: 줄다리기 ----------
  // 꾹 누르면 줄을 감아 물고기 힘이 줄고 거리가 가까워지지만 줄이 팽팽해진다. 손을 떼면 줄이 느슨해지는 대신 물고기가 멀어진다.
  // 줄이 끝까지 팽팽하면 끊어지고, 너무 멀어지면 놓친다. 귀한 물고기는 힘이 세고 자주 몸부림친다. 길어도 30초 안에 끝난다
  var FIGHT_MAX = 30;
  function fight(f) {
    var el = $('fishing'); if (!el) return;
    var rod = rodNow(), kid = M.P.kid ? 0.75 : 1;
    var size = Math.round(f.size[0] + Math.pow(Math.random(), 1.6) * (f.size[1] - f.size[0]));
    if (floatNow().id === 'big') size = Math.round(size * 1.15);
    cur.size = size;
    var sz = Math.max(0, Math.min(1, (size - f.size[0]) / ((f.size[1] - f.size[0]) || 1)));
    var F = { hp: [0, 40, 80, 130][f.r] * (0.85 + sz * 0.4), pull: [0, 0.3, 0.55, 0.82][f.r] * kid, ten: 20, dist: 35, burst: 0, nextBurst: 1 + Math.random() * 1.5, t: 0, hold: false };
    F.max = F.hp; cur.F = F;
    el.innerHTML = '<div class="fhead">🎣 걸렸어요! <small>' + M.rarity(f.price, f.r).stars + '</small></div>' +
      '<div class="fwater ffight"><div class="fwave"></div><div class="fwave w2"></div><img class="fshadow" id="fSh" src="img/w/fish-' + f.id + '.png" alt=""><div class="fsplash2" id="fSp">💦</div></div>' +
      '<div class="fbars"><div class="fbar"><span>🐟 물고기 힘</span><div class="fgb hp"><i id="fHp"></i></div></div>' +
      '<div class="fbar"><span>🧵 줄 팽팽함</span><div class="fgb ten"><em class="fzone"></em><i id="fTen"></i></div></div>' +
      '<div class="fbar"><span>📏 거리</span><div class="fgb dist"><i id="fDi"></i></div></div></div>' +
      '<p class="fmsg" id="fMsg">버튼을 꾹 누르면 감고, 떼면 풀어요. 물고기가 💦 몸부림칠 때는 손을 떼요!</p>' +
      '<div class="ftime"><i id="fTi"></i></div><button class="btn primary wide fpull freel" id="fReel">🎣 꾹 눌러 감기</button>';
    var btn = $('fReel'), water = el.querySelector('.ffight');
    var on = function (e) { if (e && e.preventDefault) e.preventDefault(); F.hold = true; btn.classList.add('on'); }, off = function () { F.hold = false; btn.classList.remove('on'); };
    [btn, water].forEach(function (x) { x.addEventListener('pointerdown', on); x.addEventListener('pointerup', off); x.addEventListener('pointerleave', off); x.addEventListener('pointercancel', off); x.addEventListener('contextmenu', function (e) { e.preventDefault(); }); });
    cur.fightOn = on; cur.fightOff = off;
    var last = performance.now();
    (function tick() {
      if (!cur || cur.state !== 'fight' || !$('fReel')) return;
      var t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t; F.t += dt;
      // 오래 끌면 물고기가 지친다
      var tired = F.t > 20 ? 0.45 : F.t > 12 ? 0.7 : 1, pull = F.pull * tired;
      if (F.burst > 0) F.burst -= dt; else if ((F.nextBurst -= dt) <= 0) { F.burst = 0.6 + Math.random() * 0.7 * F.pull; F.nextBurst = (2.6 - F.pull * 1.4) + Math.random() * 1.6; if (M.buzz) M.buzz(15); }
      var p = pull * (F.burst > 0 ? 2.1 : 1);
      if (F.hold) {
        F.ten += (16 + p * 28) / rod.line * dt;
        F.hp -= 13 * rod.power * (F.ten > 45 ? 1.5 : 1) * dt;   // 줄이 적당히 팽팽할 때(초록) 더 잘 감긴다
        F.dist -= (9 + 6 * rod.power - p * 7) * dt;
      } else {
        F.ten -= 70 * dt;
        F.dist += (p * 6 + (F.burst > 0 ? 5 : 1)) * dt;
      }
      F.ten = Math.max(0, F.ten); F.dist = Math.max(0, Math.min(100, F.dist));
      paintFight(F);
      if (F.hp <= 0 || (F.dist <= 0 && F.hp < F.max * 0.25)) { fightEnd(f, 'win'); return; }
      if (F.ten >= 100) { fightEnd(f, 'snap'); return; }
      if (F.dist >= 100) { fightEnd(f, 'away'); return; }
      if (F.t >= FIGHT_MAX) { fightEnd(f, 'time'); return; }
      requestAnimationFrame(tick);
    })();
  }
  function paintFight(F) {
    var w = function (id, v) { var e = $(id); if (e) e.style.width = Math.max(0, Math.min(100, v)) + '%'; };
    w('fHp', F.hp / F.max * 100); w('fTen', F.ten); w('fDi', F.dist); w('fTi', (1 - F.t / FIGHT_MAX) * 100);
    var tb = $('fTen'); if (tb) tb.className = F.ten > 80 ? 'hot' : F.ten > 45 ? 'good' : '';
    var sh = $('fSh'), sp = $('fSp');
    if (sh) { sh.style.top = (22 + F.dist * 0.55) + '%'; sh.style.left = (50 + Math.sin(F.t * (F.burst > 0 ? 9 : 2)) * (F.burst > 0 ? 14 : 8)) + '%'; sh.style.transform = 'translate(-50%,-50%) scale(' + (1.25 - F.dist / 200) + ')'; }
    if (sp) { sp.classList.toggle('on', F.burst > 0); if (sh) { sp.style.top = sh.style.top; sp.style.left = sh.style.left; } }
    var msg = $('fMsg'); if (msg) msg.textContent = F.ten > 82 ? '⚠️ 줄이 끊어지겠어요! 손을 떼요!' : F.dist > 80 ? '⚠️ 물고기가 멀어져요! 감아요!' : F.burst > 0 ? '💦 몸부림쳐요! 잠깐 손을 떼요' : F.hold ? '감는 중… 좋아요!' : '꾹 눌러서 감아요';
  }
  function fightEnd(f, how) {
    if (!cur) return;
    if (cur.fightOff) cur.fightOff();
    if (how === 'win') { cur.state = 'got'; M.sfx('ok'); caught(f); return; }
    cur.state = 'miss'; M.sfx('bad'); if (M.buzz) M.buzz([40, 30, 40]);
    var el = $('fishing'); if (!el) return;
    var msg = how === 'snap' ? '줄이 끊어졌어요! 너무 세게 당겼어요' : how === 'away' ? M.j(f.ko, '이', '가') + ' 멀리 도망갔어요' : '시간이 다 됐어요. ' + M.j(f.ko, '이', '가') + ' 빠져나갔어요';
    el.innerHTML = '<div class="fhead">🎣 아쉬워요</div><div class="fcatch"><div class="fbig"><img class="fmissimg" src="img/w/fish-' + f.id + '.png" alt=""></div><h3>' + msg + '</h3><p class="hint">' + (f.r >= 2 ? '귀한 물고기는 힘이 세요. 좋은 낚싯대를 쓰면 더 쉬워요' : '몸부림칠 때 손을 떼고, 조용할 때 감아요') + '</p>' +
      '<button class="btn primary wide" id="fRe">다시 던지기 ' + bIcon(cur.bait) + '</button><button class="btn wide" id="fSet">🎣 장비·미끼 바꾸기</button><button class="btn ghost wide" id="fStop2">그만하기</button></div>';
    var w = cur.where;
    $('fRe').onclick = function () { end(); M.fishCast(w); };
    $('fSet').onclick = function () { end(); setupSheet(w); };
    $('fStop2').onclick = function () { end(); };
  }
  // 자동 점검용: 줄다리기를 바로 시작하고, 상태를 읽고, 누르기·떼기를 흉내 낸다
  M.fishTest2 = { fight: function (id, where) { var fsh = FISH.filter(function (x) { return x.id === id; })[0]; cur = cur || { where: where || fsh.at, timers: [], bait: 'worm' }; cur.fish = fsh; cur.state = 'fight'; if (!$('fishing')) { var el = document.createElement('div'); el.className = 'fishing ' + cur.where; el.id = 'fishing'; document.body.appendChild(el); } fight(fsh); }, F: function () { return cur && cur.F; }, state: function () { return cur && cur.state; }, hold: function (v) { if (cur) (v ? cur.fightOn : cur.fightOff)(); } };
  function retry() {
    var b = $('fPull'); if (!b) return;
    b.innerHTML = '다시 던지기 ' + bIcon(cur.bait);
    b.onclick = function () { var w = cur.where; end(true); M.fishCast(w); };
    var fw = document.querySelector('#fishing .fwater'); if (fw) fw.onclick = null;
  }
  function end() { if (cur) cur.timers.forEach(clearTimeout); cur = null; var el = $('fishing'); if (el) el.remove(); }

  function caught(f) {
    var d = dex(), first = !d[f.id], lang = M.P.lang, nm = nameOf(f, lang);
    var size = cur && cur.size ? cur.size : Math.round(f.size[0] + Math.pow(Math.random(), 1.6) * (f.size[1] - f.size[0]));
    var known = FISH.filter(function (x) { return d[x.id]; });
    var el = $('fishing'); if (!el) return;
    function show(bonus) {
      size = Math.round(size * (bonus ? 1.2 : 1));
      var cupMsg = M.cupFish ? M.cupFish(f, size) : '';
      var rec = d[f.id] || { n: 0, max: 0 }; rec.n++; var best = size > rec.max; rec.max = Math.max(rec.max, size); d[f.id] = rec;
      var price = Math.round(f.price * (0.7 + 0.6 * (size - f.size[0]) / (f.size[1] - f.size[0] || 1)));
      M.save(); M.quest && M.quest('fish', 1);
      el.innerHTML = '<div class="fcatch"><div class="fbig"><img class="fsplash" src="img/w/fx-splash.png" alt="">' + fimg(f) + '</div><h3>' + f.ko + (first ? ' <span class="newtag">처음!</span>' : '') + '</h3><p class="rar r' + M.rarity(f.price, f.r).n + '">' + M.rarity(f.price, f.r).stars + ' ' + M.rarity(f.price, f.r).name + '</p>' +
        '<button class="fname lang-' + lang + '" data-fsay="' + esc(nm.t) + '">🔊 <b>' + esc(nm.t) + '</b>' + (nm.r ? '<small>' + esc(nm.r) + '</small>' : '') + '</button>' +
        '<p>' + size + 'cm' + (best && !first ? ' · 최고 기록!' : '') + (bonus ? ' · 이름 맞힘 보너스 +20%' : '') + '</p>' + (cupMsg ? '<p class="cupmsg">' + cupMsg + '</p>' : '') +
        '<button class="btn primary wide" id="fAgain">🧺 가방에 넣고 한 번 더 ' + bIcon(cur ? cur.bait : 'worm') + '</button><button class="btn wide" id="fKeep">🧺 가방에 넣고 그만하기</button>' +
        '<div class="row2"><button class="btn ghost" id="fSell">팔기 <img class="inl" src="img/coin.png" alt="">' + price + '</button><button class="btn ghost" id="fRel">놓아주기</button></div><p class="hint">박물관 물고기 도감에 기록했어요</p></div>';
      M.say(nm.t, lang);
      el.querySelector('[data-fsay]').onclick = function () { M.say(nm.t, lang); };
      $('fRel').onclick = function () { M.toast(f.em + ' 잘 가!'); M.give({ water: 1 }); end(); };
      $('fSell').onclick = function () { M.give({ coins: price }); M.sfx('coin'); end(); };
      var keep = function () { var fb = M.P.fishBag = M.P.fishBag || {}; fb[f.id] = (fb[f.id] || 0) + 1; M.save(); if (M.recipeCheck) setTimeout(M.recipeCheck, 600); M.toast('🧺 ' + M.j(f.ko, '을', '를') + ' 가방에 넣었어요'); };
      $('fKeep').onclick = function () { keep(); end(); };
      $('fAgain').onclick = function () { var w = cur ? cur.where : f.at; keep(); end(); M.fishCast(w); };   // 한 번 더: 잡은 물고기는 가방에 넣고 다시 던진다
      M.sfx('win');
    }
    // 세 종류 이상 잡았으면 이름 맞히기 (맞히면 크기 보너스)
    if (known.length >= 3 && !first) {
      var opts = M.shuffle([f].concat(M.shuffle(known.filter(function (x) { return x !== f; })).slice(0, 2)));
      el.innerHTML = '<div class="fcatch"><div class="fbig"><img class="fsplash" src="img/w/fx-splash.png" alt="">' + fimg(f) + '</div><h3>' + M.j(f.ko, '을', '를') + ' 낚았어요!</h3><p>이 물고기를 배우는 말로 뭐라고 할까요?</p><div class="copts">' +
        opts.map(function (x, i) { var n2 = nameOf(x, lang); return '<div class="coptrow"><button class="csay" data-s="' + i + '" aria-label="듣기">🔊</button><button class="copt lang-' + lang + '" data-i="' + i + '">' + esc(n2.t) + (n2.r && n2.r !== n2.t ? ' <small>' + esc(n2.r) + '</small>' : '') + '</button></div>'; }).join('') + '</div><p class="hint">🔊를 누르면 소리를 들을 수 있어요</p></div>';
      Array.prototype.forEach.call(el.querySelectorAll('.csay'), function (b) { b.onclick = function () { M.say(nameOf(opts[+b.dataset.s], lang).t, lang); }; });
      Array.prototype.forEach.call(el.querySelectorAll('.copt'), function (b) {
        b.onclick = function () { var ok = opts[+b.dataset.i] === f; M.sfx(ok ? 'ok' : 'bad'); show(ok); };
      });
    } else show(false);
  }

  // 박물관 물고기 도감
  M.fishDexSheet = function () {
    var d = dex(), lang = M.P.lang, n = FISH.filter(function (f) { return d[f.id]; }).length;
    M.modal('<h3>🐟 물고기 도감 <small>' + n + ' / ' + FISH.length + '</small></h3><p class="hint">지금은 <b>' + TNAME[slot()] + '</b>이에요. 시간대마다 나오는 물고기가 달라요.</p><div class="fdex">' + FISH.map(function (f) {
      var r = d[f.id], nm = nameOf(f, lang);
      return '<div class="fd' + (r ? '' : ' unk') + '"' + (r ? ' data-fcard="' + f.id + '"' : '') + '><span class="fde">' + fimg(f) + '</span><b>' + (r ? f.ko : '???') + '</b>' + (r ? '<small class="lang-' + lang + '">' + esc(nm.t) + '</small><small>최고 ' + r.max + 'cm · ' + r.n + '마리</small>' : '') +
        '<small>' + (f.at === 'river' ? '강' : '바다') + ' · ' + f.t.split('').map(function (k) { return TNAME[k]; }).join('·') + '</small></div>';
    }).join('') + '</div><p class="hint center">잡은 물고기를 누르면 세 나라 말로 들을 수 있어요</p><button class="btn primary wide" data-close>닫기</button>', { page: true });
  };
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[data-fcard]'); if (!c) return;
    var f = FISH.filter(function (x) { return x.id === c.dataset.fcard; })[0], r = dex()[f.id];
    M.dexCard('img/w/fish-' + f.id + '.png', f.ko, { ja: [f.ja[0], f.ja[1]], en: [f.en[0], ''], zh: [f.zh[0], f.zh[1]] }, M.rarity(f.price, f.r).stars + ' ' + M.rarity(f.price, f.r).name + ' · 최고 ' + r.max + 'cm · ' + r.n + '마리 · ' + (f.at === 'river' ? '강' : '바다'));
  });
  M.fishTest = { pick: pick, caught: function (id) { cur = cur || { where: 'river', timers: [] }; caught(FISH.filter(function (f) { return f.id === id; })[0]); }, bite: function () { if (cur) { cur.timers.forEach(clearTimeout); bite(); } }, slot: slot };
})();
