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
    { id: 'shark', ko: '상어', em: '🦈', at: 'sea', t: 'en', r: 3, size: [100, 300], price: 200, ja: ['サメ', 'さめ'], en: ['shark'], zh: ['鲨鱼', 'shāyú'] },
    // 심해어·희귀한 물고기 (그림: img/w/fish-<id>.png)
    { id: 'anglerfish', ko: '아귀', em: '🐟', at: 'sea', t: 'en', r: 2, size: [30, 100], price: 110, ja: ['アンコウ', 'あんこう'], en: ['anglerfish'], zh: ['鮟鱇鱼', 'ānkāngyú'] },
    { id: 'giantsquid', ko: '대왕오징어', em: '🦑', at: 'sea', t: 'n', r: 3, size: [300, 1200], price: 600, ja: ['ダイオウイカ', 'だいおういか'], en: ['giant squid'], zh: ['大王乌贼', 'dàwáng wūzéi'] },
    { id: 'coelacanth', ko: '실러캔스', em: '🐟', at: 'sea', t: 'n', r: 3, size: [100, 200], price: 800, ja: ['シーラカンス', 'しーらかんす'], en: ['coelacanth'], zh: ['腔棘鱼', 'qiāngjíyú'] },
    { id: 'oarfish', ko: '산갈치', em: '🐟', at: 'sea', t: 'n', r: 3, size: [200, 800], price: 550, ja: ['リュウグウノツカイ', 'りゅうぐうのつかい'], en: ['oarfish'], zh: ['皇带鱼', 'huángdàiyú'] },
    { id: 'sunfish', ko: '개복치', em: '🐟', at: 'sea', t: 'd', r: 2, size: [100, 300], price: 160, ja: ['マンボウ', 'まんぼう'], en: ['ocean sunfish'], zh: ['翻车鱼', 'fānchēyú'] },
    { id: 'blobfish', ko: '블롭피시', em: '🐟', at: 'sea', t: 'n', r: 2, size: [20, 40], price: 140, ja: ['ニュウドウカジカ', 'にゅうどうかじか'], en: ['blobfish'], zh: ['水滴鱼', 'shuǐdīyú'] },
    { id: 'gulper', ko: '펠리컨장어', em: '🐍', at: 'sea', t: 'n', r: 3, size: [50, 100], price: 420, ja: ['フクロウナギ', 'ふくろうなぎ'], en: ['gulper eel'], zh: ['宽咽鱼', 'kuānyānyú'] },
    { id: 'lionfish', ko: '쏠배감펭', em: '🐠', at: 'sea', t: 'de', r: 2, size: [20, 38], price: 130, ja: ['ミノカサゴ', 'みのかさご'], en: ['lionfish'], zh: ['狮子鱼', 'shīziyú'] },
    { id: 'napoleon', ko: '나폴레옹피시', em: '🐠', at: 'sea', t: 'd', r: 3, size: [100, 200], price: 450, ja: ['メガネモチノウオ', 'めがねもちのうお'], en: ['humphead wrasse'], zh: ['苏眉鱼', 'sūméiyú'] },
    { id: 'manta', ko: '만타가오리', em: '🐟', at: 'sea', t: 'md', r: 3, size: [300, 700], price: 500, ja: ['オニイトマキエイ', 'おにいとまきえい'], en: ['manta ray'], zh: ['蝠鲼', 'fúfèn'] },
    { id: 'marlin', ko: '청새치', em: '🐟', at: 'sea', t: 'md', r: 3, size: [150, 400], price: 480, ja: ['クロカジキ', 'くろかじき'], en: ['blue marlin'], zh: ['蓝枪鱼', 'lán qiāngyú'] },
    { id: 'swordfish', ko: '황새치', em: '🐟', at: 'sea', t: 'me', r: 3, size: [150, 450], price: 460, ja: ['メカジキ', 'めかじき'], en: ['swordfish'], zh: ['剑鱼', 'jiànyú'] },
    { id: 'hammerhead', ko: '귀상어', em: '🦈', at: 'sea', t: 'en', r: 3, size: [200, 450], price: 420, ja: ['シュモクザメ', 'しゅもくざめ'], en: ['hammerhead shark'], zh: ['双髻鲨', 'shuāngjìshā'] },
    { id: 'kingcrab', ko: '킹크랩', em: '🦀', at: 'sea', t: 'en', r: 2, size: [20, 40], price: 180, ja: ['タラバガニ', 'たらばがに'], en: ['king crab'], zh: ['帝王蟹', 'dìwángxiè'] },
    { id: 'lobster', ko: '바닷가재', em: '🦞', at: 'sea', t: 'n', r: 2, size: [25, 60], price: 170, ja: ['ロブスター', 'ろぶすたー'], en: ['lobster'], zh: ['龙虾', 'lóngxiā'] },
    { id: 'horseshoe', ko: '투구게', em: '🦀', at: 'sea', t: 'n', r: 2, size: [30, 60], price: 150, ja: ['カブトガニ', 'かぶとがに'], en: ['horseshoe crab'], zh: ['鲎', 'hòu'] },
    { id: 'nautilus', ko: '앵무조개', em: '🐚', at: 'sea', t: 'n', r: 3, size: [15, 25], price: 400, ja: ['オウムガイ', 'おうむがい'], en: ['nautilus'], zh: ['鹦鹉螺', 'yīngwǔluó'] },
    { id: 'goldmandarin', ko: '황쏘가리', em: '🐟', at: 'river', t: 'me', r: 3, size: [20, 50], price: 450, ja: ['キンケツギョ', 'きんけつぎょ'], en: ['golden mandarin fish'], zh: ['黄鳜鱼', 'huáng guìyú'] },
    { id: 'lenok', ko: '열목어', em: '🐟', at: 'river', t: 'm', r: 2, size: [30, 70], price: 120, ja: ['コクチマス', 'こくちます'], en: ['lenok'], zh: ['细鳞鱼', 'xìlínyú'] },
    { id: 'masu', ko: '산천어', em: '🐟', at: 'river', t: 'md', r: 2, size: [20, 40], price: 110, ja: ['ヤマメ', 'やまめ'], en: ['masu salmon'], zh: ['马苏大马哈鱼', 'mǎsū dàmǎhǎyú'] },
    { id: 'arapaima', ko: '피라루쿠', em: '🐟', at: 'river', t: 'd', r: 3, size: [150, 300], price: 520, ja: ['ピラルク', 'ぴらるく'], en: ['arapaima'], zh: ['巨骨舌鱼', 'jùgǔshéyú'] },
    { id: 'arowana', ko: '아로와나', em: '🐟', at: 'river', t: 'e', r: 3, size: [60, 100], price: 480, ja: ['アロワナ', 'あろわな'], en: ['arowana'], zh: ['银龙鱼', 'yínlóngyú'] },
    { id: 'stickleback', ko: '가시고기', em: '🐟', at: 'river', t: 'md', r: 1, size: [4, 8], price: 25, ja: ['トゲウオ', 'とげうお'], en: ['stickleback'], zh: ['刺鱼', 'cìyú'] },
    { id: 'softturtle', ko: '자라', em: '🐢', at: 'river', t: 'en', r: 2, size: [20, 40], price: 140, ja: ['スッポン', 'すっぽん'], en: ['soft-shelled turtle'], zh: ['甲鱼', 'jiǎyú'] },
    { id: 'rainbowfish', ko: '무지개 물고기', em: '🌈', at: 'sea', t: 'mden', r: 3, wx: 'rainbow', size: [10, 25], price: 700, ja: ['ニジイロのさかな', 'にじいろのさかな'], en: ['rainbowfish'], zh: ['彩虹鱼', 'cǎihóngyú'] },
    { id: 'axolotl', ko: '우파루파', em: '🦎', at: 'river', t: 'n', r: 2, size: [15, 25], price: 160, ja: ['ウーパールーパー', 'うーぱーるーぱー'], en: ['axolotl'], zh: ['六角恐龙', 'liùjiǎo kǒnglóng'] }
  ];
  function fimg(f) { return '<img src="img/w/fish-' + f.id + '.png" alt="' + f.ko + '">'; }
  var TNAME = { m: '아침', d: '낮', e: '저녁', n: '밤' };
  M.FISH = FISH;
  function slot() { var h = new Date().getHours(); return h >= 5 && h < 10 ? 'm' : h < 17 && h >= 10 ? 'd' : h >= 17 && h < 20 ? 'e' : 'n'; }
  function dex() { M.P.fishDex = M.P.fishDex || {}; return M.P.fishDex; }
  function nameOf(f, lang) { if (lang === 'kor' || lang === 'math' || (lang === 'ne' && !f.ne)) return { t: f.ko, r: '' }; if (lang === 'ken') lang = 'en'; var v = f[lang] || f.en; return { t: v[0], r: lang === 'en' ? '' : v[1] || '' }; }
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
  var DEEP = { squid: 1, octopus: 1, moray: 1, ray: 1, hairtail: 1, flounder: 1, shark: 1, whaleshark: 1, eel: 1, catfish: 1, sturgeon: 1, puffer: 1, anglerfish: 1, giantsquid: 1, coelacanth: 1, oarfish: 1, blobfish: 1, gulper: 1, nautilus: 1, kingcrab: 1, horseshoe: 1, arapaima: 1 };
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
  // 이번 주 물고기: 주마다(월요일 시작) 귀한 물고기 하나를 정해, 시간대와 상관없이 3배 잘 물게 한다.
  // 이번 주에 처음 잡으면 코인 선물, 팔 때도 1.5배. 날씨 물고기는 빼고, 강·바다를 번갈아 고른다
  function weekFish() {
    var ws = M.weekStart(M.today()), p = ws.split('-'), n = Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 604800000);
    var at = n % 2 ? 'sea' : 'river', list = FISH.filter(function (f) { return f.r >= 2 && !f.wx && f.at === at; });
    var h = Math.imul(n, 2654435761) >>> 0;
    return { f: list[h % list.length], ws: ws };
  }
  M.weekFish = weekFish;
  function weights(where, mult) {
    var now = slot(), wx = M.weather ? M.weather() : 'clear', wk = weekFish().f.id, pool = FISH.filter(function (f) { return f.at === where && (f.t.indexOf(now) >= 0 || f.id === wk) && (!f.wx || f.wx === wx); });
    var luck = M.luckOn && M.luckOn(), mu = (mult || 1) * rodNow().luck, fl = floatNow().id;
    var w = pool.map(function (f) {
      var x = f.r === 1 ? 10 : f.r === 2 ? 5 * Math.sqrt(mu) : (luck ? 3 : 1.3) * mu;
      if (f.wx) x *= 2.5;
      if (f.id === wk) x *= 3;
      if (wx === 'rain' && (f.id === 'frog' || f.id === 'tadpole')) x *= 3;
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

  // 장비(낚싯대·찌)와 미끼 고르기: 낚시 장면 위에 뜬다. startTab 으로 처음 탭을 고른다
  function setupSheet(where, startTab) {
    var g = gear(), b = bait(), tab = startTab || 'rod';
    var d = M.modal('<h3><img class="fstbox" src="img/w/it-tacklebox.png" alt=""> ' + (where === 'river' ? '강' : '바다') + ' 낚시 준비</h3><div class="fsgear" id="fsNow"></div><div class="tabs fstabs" id="fsTabs"></div><div id="fsBody"></div>' +
      '<div class="fsgo"><button class="btn primary wide big" id="fsCast">🎣 던지기!</button></div>', { page: true, cls: 'fishsetup', onClose: function () { side(); } });
    function now() {
      var r = rodNow(), fl = floatNow(), bk = b.use || 'worm', o = odds(where, bk), pc = function (x) { return x < 0.01 && x > 0 ? '1%↓' : Math.round(x * 100) + '%'; };
      d.querySelector('#fsNow').innerHTML = '<div class="fsnow"><span class="fsrod" style="--rc:' + r.col + '"><img src="img/w/rod-' + r.id + '.png" alt=""></span><span><b>' + r.name + '</b><small>' + '<img class="inl" src="img/w/float-' + fl.id + '.png" alt=""> ' + fl.name + ' · ' + bIcon(bk) + ' ' + BAITS[bk].name + ' (' + baitLeft(bk) + ')</small></span></div>' +
        '<div class="fsodds"><span class="r1">★ ' + pc(o[1]) + '</span><span class="r2">★★ ' + pc(o[2]) + '</span><span class="r3">★★★ ' + pc(o[3]) + '</span><small>지금(' + TNAME[slot()] + ') 이 장비로 물 확률 · 잡은 물고기 ' + caughtTotal() + '마리</small></div>' +
        (function () { var W = weekFish(), got = M.P.weekFishGot === W.ws; return '<div class="fsweek"><img src="img/w/fish-' + W.f.id + '.png" alt=""><span><b>이번 주 물고기: ' + W.f.ko + '</b><small>' + (W.f.at === 'river' ? '강' : '바다') + '에서 아무 때나 3배 잘 물어요 · ' + (got ? '이번 주 선물은 받았어요 · 팔면 1.5배' : '이번 주에 처음 잡으면 코인 150 선물') + '</small></span></div>'; })();
      d.querySelector('#fsTabs').innerHTML = [['rod', '<img class="fsti" src="img/w/rod-' + r.id + '.png" alt=""> 낚싯대'], ['float', '<img class="fsti" src="img/w/float-' + fl.id + '.png" alt=""> 찌'], ['bait', bIcon(bk, 'fsti') + ' 미끼']].map(function (t) { return '<button data-fst="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
      var n = caughtTotal(), coins = M.P.coins || 0, body = d.querySelector('#fsBody');
      if (tab === 'rod') body.innerHTML = '<div class="fslist">' + RODS.map(function (r) {
        var own = g.rods[r.id], use = g.rod === r.id, lock = n < r.need;
        return '<div class="fsitem' + (use ? ' on' : '') + (lock && !own ? ' lock' : '') + '"><span class="fsrod" style="--rc:' + r.col + '"><img src="img/w/rod-' + r.id + '.png" alt=""></span><span class="fsin"><b>' + r.name + '</b><small>귀한 물고기 ×' + r.luck + ' · 감는 힘 ×' + r.power + ' · 줄 ×' + r.line + '</small>' +
          (own ? '' : '<small>' + (lock ? '🔒 물고기 ' + r.need + '마리 잡으면 (지금 ' + n + ')' : '살 수 있어요') + '</small>') + '</span>' +
          (use ? '<b class="fsuse">쓰는 중</b>' : own ? '<button class="btn" data-rod="' + r.id + '">쓰기</button>' : '<button class="btn primary" data-rbuy="' + r.id + '"' + (lock || coins < r.price ? ' disabled' : '') + '><img class="inl" src="img/coin.png" alt="">' + M.fmt(r.price) + '</button>') + '</div>';
      }).join('') + '</div>';
      else if (tab === 'float') body.innerHTML = '<div class="fslist">' + FLOATS.map(function (f) {
        var own = g.floats[f.id], use = g.float === f.id, lock = n < f.need;
        return '<div class="fsitem' + (use ? ' on' : '') + (lock && !own ? ' lock' : '') + '"><span class="fsrod"><img src="img/w/float-' + f.id + '.png" alt=""></span><span class="fsin"><b>' + f.name + '</b><small>' + f.desc + '</small>' + (own ? '' : '<small>' + (lock ? '🔒 물고기 ' + f.need + '마리 잡으면' : '살 수 있어요') + '</small>') + '</span>' +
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
  // ---------- 낚시 장면 ----------
  // 화면 전체에 하늘·물·낚싯대를 그리고, 왼쪽에 장비·미끼·도감 단추, 오른쪽 아래에 큰 둥근 단추를 둔다.
  // 큰 단추: 던지기 → (찌를 기다리며) 당기기 → (걸리면) 꾹 눌러 감기. 줄 팽팽함은 단추 둘레의 원으로 보여 준다
  var cur = null;   // { where, state: idle·wait·bite·fight·got·miss, fish, timers, bait, F, size }
  var RING = 2 * Math.PI * 54;
  M.fishStart = function (where) {
    if (M.visiting) { M.toast('🦝 방문 중에는 낚시할 수 없어요'); return; }
    if ($('fishing')) return;
    scene(where);
  };
  M.fishCast = function (where) { if (!$('fishing')) scene(where); cast(); };
  function scene(where) {
    M.closeSheets();
    cur = { where: where, state: 'idle', timers: [], bait: bait().use || 'worm' };
    var el = document.createElement('div'); el.className = 'fishing fscene hasbg ' + where; el.id = 'fishing';
    el.innerHTML = '<div class="fsky"><span class="fsun">' + ({ m: '🌅', d: '☀️', e: '🌇', n: '🌙' })[slot()] + '</span><span class="fisle"></span></div>' +
      '<div class="fsea" id="fSea"><div class="fwave"></div><div class="fwave w2"></div><div class="fwave w3"></div>' +
      '<div class="fring" id="fRing"></div><div class="fbob" id="fBob"><img id="fBobI" src="img/w/float-basic.png" alt=""></div><div class="fexcl" id="fEx"><img src="img/w/fx-alert.png" alt="!"></div>' +
      '<div class="ffish" id="fFish"><span class="fblob"></span><img class="fshadow" id="fSh" alt=""><span class="fsplash2" id="fSp">💦</span><span class="fdist" id="fDist"></span><span class="fhpb"><i id="fHp"></i></span></div></div>' +
      '<img class="frodimg" id="fRodImg" alt=""><svg class="frod" id="fRod"><path class="fline" id="fLine"/></svg>' +
      '<div class="ftop"><button class="fexit" id="fExit" aria-label="그만하기">✕</button><span class="fplace">🎣 ' + (where === 'river' ? '강' : '바다') + ' · ' + TNAME[slot()] + '</span><span class="ftimer" id="fTimer"></span><button class="fexit frep" data-report aria-label="이상한 곳 신고하기">🐞</button></div>' +
      '<div class="fside"><button id="fGear"><span class="fsico" id="fGearI"></span><small id="fGearT"></small></button><button id="fBaitB"><span class="fsico" id="fBaitI"></span><small id="fBaitT"></small></button><button id="fDexB"><span class="fsico">📖</span><small>도감</small></button></div>' +
      '<div class="fmsg2" id="fMsg"></div>' +
      '<div class="fbtnwrap"><svg class="fgauge" viewBox="0 0 120 120"><circle class="fgbg" cx="60" cy="60" r="54"/><circle class="fgv" id="fGauge" cx="60" cy="60" r="54" stroke-dasharray="' + RING + '" stroke-dashoffset="' + RING + '"/></svg><button class="fbig2" id="fBtn"></button></div>' +
      '<div class="fpanel" id="fPanel" hidden></div>';
    document.body.appendChild(el);   // 화면 전체를 덮는다 (마을 화면의 transform 영향을 받지 않게 body 에 붙인다)
    $('fExit').onclick = function () { if (cur && cur.autoKeep && cur.state !== 'fight') { cur.autoKeep(); end(); return; } if (cur && cur.state === 'fight') { M.confirm('그만할까요?', '걸린 물고기를 놓쳐요.', '그만하기', function () { end(); }); return; } end(); };
    $('fGear').onclick = function () { if (busy()) return; setupSheet(where, 'rod'); };
    $('fBaitB').onclick = function () { if (busy()) return; setupSheet(where, 'bait'); };
    $('fDexB').onclick = function () { if (busy()) return; M.fishDexSheet(); };
    var btn = $('fBtn');
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); press(true); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (k) { btn.addEventListener(k, function () { press(false); }); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    $('fSea').addEventListener('pointerdown', function () { if (cur && (cur.state === 'wait' || cur.state === 'bite')) hook(); });
    window.addEventListener('resize', drawRod);
    idle(); requestAnimationFrame(drawRod);
  }
  function busy() { return cur && (cur.state === 'wait' || cur.state === 'bite' || cur.state === 'fight'); }
  function side() {
    var r = rodNow(), fl = floatNow(), bk = bait().use || 'worm';
    if ($('fGearT')) $('fGearT').textContent = r.name.replace(' 낚싯대', '');
    if ($('fGearI')) $('fGearI').innerHTML = '<img src="img/w/rod-' + r.id + '.png" alt="">';
    var ri = $('fRodImg'); if (ri && ri.dataset.rod !== r.id) { ri.dataset.rod = r.id; ri.onload = drawRod; ri.src = 'img/w/rod-' + r.id + '-big.png'; }   // 화면 속 낚싯대: 받은 그림(줄·찌를 지운 장면용)
    if ($('fBobI')) $('fBobI').src = 'img/w/float-' + fl.id + '.png';
    if ($('fBaitI')) $('fBaitI').innerHTML = bIcon(bk, '');
    if ($('fBaitT')) $('fBaitT').textContent = BAITS[bk].name.replace(' 미끼', '') + ' ' + baitLeft(bk);
  }
  M.fishSide = side;
  function msg(t) { var m = $('fMsg'); if (m) m.innerHTML = t; }
  function setBtn(label, cls) { var b = $('fBtn'); if (!b) return; b.innerHTML = label; b.className = 'fbig2 ' + (cls || ''); }
  function gauge(v, cls) { var g = $('fGauge'); if (!g) return; g.setAttribute('stroke-dashoffset', RING * (1 - Math.max(0, Math.min(100, v)) / 100)); g.setAttribute('class', 'fgv ' + (cls || '')); }
  function idle() {
    if (!cur) return;
    cur.state = 'idle'; cur.timers.forEach(clearTimeout); cur.timers = [];
    var el = $('fishing'); if (el) el.classList.remove('cast', 'fight', 'bite');
    side(); setBtn('<b>던지기</b><small>START</small>', 'start'); gauge(0); $('fTimer').textContent = '';
    var bk = bait().use || 'worm';
    msg(baitLeft(bk) ? '왼쪽에서 장비·미끼를 고르고 <b>던지기</b>를 눌러요' : '🪱 미끼가 없어요. 왼쪽 미끼 단추를 눌러 사 주세요');
    drawRod();
  }
  // 오른쪽 아래 큰 단추: 상황에 따라 던지기·당기기·감기
  function press(down) {
    if (!cur) return;
    if (cur.state === 'fight') { if (cur.fightHold) cur.fightHold(down); return; }
    if (!down) return;
    if (cur.state === 'idle') cast();
    else if (cur.state === 'wait' || cur.state === 'bite') hook();
  }
  function cast() {
    if (!cur || cur.state !== 'idle') return;
    var bk = bait().use || 'worm';
    if (!baitLeft(bk) || !useBait(bk)) { M.toast(M.j(BAITS[bk].name, '이', '가') + ' 떨어졌어요. 미끼를 골라 주세요'); setupSheet(cur.where, 'bait'); return; }
    bait().use = bk; M.save(); side();
    var where = cur.where;
    cur.state = 'wait'; cur.bait = bk; cur.size = 0;
    cur.fish = pick(where, BAITS[bk].mult * (bk === 'fish' && where === 'river' ? 0.6 : 1) * (M.buffOn && M.buffOn('fish') ? 1.8 : 1) * (M.weatherFishMult ? M.weatherFishMult() : 1));
    var el = $('fishing'); el.classList.add('cast'); el.classList.remove('bite', 'fight');
    $('fBob').className = 'fbob drop'; $('fEx').classList.remove('on');
    setBtn('<b>당기기</b><small>찌가 들어가면!</small>', 'hook'); msg(bIcon(bk) + ' ' + BAITS[bk].name + '로 던졌어요… 찌가 <b>쑥</b> 들어가면 당겨요!');
    M.sfx('cast'); cur.timers.push(setTimeout(function () { M.sfx('splash', 0.7); }, 480));
    var wait = 1800 + Math.random() * 4500;
    cur.timers.push(setTimeout(nibble, wait * 0.45));
    cur.timers.push(setTimeout(bite, wait));
    requestAnimationFrame(drawRod); cur.timers.push(setTimeout(drawRod, 560));   // 찌가 물에 떨어진 뒤 줄을 다시 그린다
  }
  function nibble() { if (!cur || cur.state !== 'wait') return; var b = $('fBob'); if (b) { b.classList.remove('nib'); void b.offsetWidth; b.classList.add('nib'); } if (M.buzz) M.buzz(10); drawRod(); }
  function bite() {
    if (!cur || cur.state !== 'wait') return;
    cur.state = 'bite'; cur.biteAt = Date.now();
    $('fishing').classList.add('bite'); $('fBob').classList.add('down'); setTimeout(drawRod, 150); $('fEx').classList.add('on'); msg('<b>지금이에요! 당겨요!</b>'); setBtn('<b>당겨!</b><small>지금!</small>', 'hook now'); if (M.buzz) M.buzz([30, 20, 30]); M.sfx('splash');
    var win = cur.fish.r === 3 ? 650 : cur.fish.r === 2 ? 800 : 1000;   // 귀한 물고기일수록 짧다
    cur.timers.push(setTimeout(function () { if (cur && cur.state === 'bite') missed('앗, 물고기가 미끼만 먹고 갔어요…'); }, win));
  }
  function hook() {
    if (!cur) return;
    if (cur.state === 'wait') { missed('너무 일찍 당겼어요! 물고기가 도망갔어요'); return; }
    if (cur.state !== 'bite') return;
    cur.state = 'fight'; cur.timers.forEach(clearTimeout); M.sfx('ok');
    fight(cur.fish);
  }
  function missed(t) {
    if (!cur) return;
    cur.state = 'miss'; cur.timers.forEach(clearTimeout); M.sfx('bad');
    var el = $('fishing'); if (el) el.classList.remove('bite', 'cast');
    $('fBob').className = 'fbob'; $('fEx').classList.remove('on');
    msg(t); setBtn('<b>다시 던지기</b>', 'start');
    cur.state = 'idle'; cur.timers = [];
    drawRod();
  }
  function end() { if (cur) cur.timers.forEach(clearTimeout); cur = null; var el = $('fishing'); if (el) el.remove(); window.removeEventListener('resize', drawRod); }
  // 낚싯대와 줄: 왼쪽 아래의 낚싯대 그림(줄이 팽팽할수록 앞으로 휘듯 기울인다)의 끝에서 찌나 걸린 물고기까지 줄을 그린다
  var ROD_TIP = { x: 0.982, y: 0.01 };   // 장면용 낚싯대 그림에서 대 끝의 위치 (그림 너비·높이에 대한 비율)
  function drawRod() {
    var el = $('fishing'), svg = $('fRod'), img = $('fRodImg'); if (!el || !svg || !img) return;
    var W = el.clientWidth, H = el.clientHeight; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var F = cur && cur.F, deg = F ? Math.min(1, F.ten / 100) * 10 : 0, th = deg * Math.PI / 180;
    img.style.transform = 'rotate(' + deg.toFixed(2) + 'deg)';
    var w = img.offsetWidth, h = img.offsetHeight, vx = ROD_TIP.x * w, vy = ROD_TIP.y * h - h;
    var tip = { x: img.offsetLeft + vx * Math.cos(th) - vy * Math.sin(th), y: img.offsetTop + h + vx * Math.sin(th) + vy * Math.cos(th) };
    var line = $('fLine'), target = null, er = el.getBoundingClientRect();
    if (cur && cur.state === 'fight') { var fe = $('fFish'), fr = (fe.classList.contains('reveal') ? $('fSh') : fe.querySelector('.fblob')).getBoundingClientRect(); target = { x: fr.left + fr.width / 2 - er.left, y: fr.top + fr.height * 0.3 - er.top }; }
    else if (cur && (cur.state === 'wait' || cur.state === 'bite')) { var br = $('fBob').getBoundingClientRect(); target = { x: br.left + br.width / 2 - er.left, y: br.top + br.height * 0.2 - er.top }; }
    if (!target) { line.setAttribute('d', 'M' + tip.x + ' ' + tip.y + ' L' + tip.x + ' ' + (tip.y + H * 0.12)); return; }
    var sag = F ? (1 - Math.min(1, F.ten / 100)) * H * 0.12 : H * 0.05;   // 느슨할수록 줄이 처진다
    line.setAttribute('d', 'M' + tip.x + ' ' + tip.y + ' Q' + ((tip.x + target.x) / 2) + ' ' + (Math.max(tip.y, target.y) + sag) + ' ' + target.x + ' ' + target.y);
  }

  // ---------- 낚아 올리기: 줄다리기 ----------
  // 꾹 누르면 줄을 감아 물고기 힘이 줄고 거리가 가까워지지만 줄이 팽팽해진다. 손을 떼면 줄이 느슨해지는 대신 물고기가 멀어진다.
  // 줄이 끝까지 팽팽하면 끊어지고, 너무 멀어지면 놓친다. 귀한 물고기는 힘이 세고 자주 몸부림친다. 길어도 30초 안에 끝난다
  var FIGHT_MAX = 30, MAX_M = 60;
  function fight(f) {
    var el = $('fishing'); if (!el) return;
    var rod = rodNow(), kid = M.P.kid ? 0.75 : 1;
    var size = Math.round(f.size[0] + Math.pow(Math.random(), 1.6) * (f.size[1] - f.size[0]));
    if (floatNow().id === 'big') size = Math.round(size * 1.15);
    cur.size = size;
    var sz = Math.max(0, Math.min(1, (size - f.size[0]) / ((f.size[1] - f.size[0]) || 1)));
    var F = { hp: [0, 40, 80, 130][f.r] * (0.85 + sz * 0.4), pull: [0, 0.3, 0.55, 0.82][f.r] * kid, ten: 20, dist: 35, burst: 0, nextBurst: 1 + Math.random() * 1.5, t: 0, hold: false };
    F.max = F.hp; cur.F = F;
    el.classList.remove('bite', 'cast'); el.classList.add('fight'); $('fBob').className = 'fbob'; $('fEx').classList.remove('on');
    $('fSh').src = 'img/w/fish-' + f.id + '.png';
    // 물고기 정체는 거의 잡을 때까지 숨긴다: 처음엔 물속 그림자(타원)만, 힘이 많이 빠지거나 가까이 오면 실루엣
    var ff = $('fFish'); ff.classList.remove('reveal'); ff.style.setProperty('--blob', f.size[1] >= 150 ? 1.5 : f.size[1] >= 60 ? 1.15 : 0.8);   // 큰 물고기일수록 그림자가 크다
    var feel = f.r === 3 ? '엄청 무거워요!' : f.r === 2 ? '묵직해요!' : '가벼워요.';
    setBtn('<b>꾹 눌러<br>감기</b>', 'reel'); msg('🐟 걸렸어요! ' + feel + ' <b>꾹 누르면 감고, 떼면 풀어요.</b> 원이 빨개지면 손을 떼요!');
    cur.fightHold = function (v) { F.hold = !!v; var b = $('fBtn'); if (b) b.classList.toggle('on', F.hold); };
    var last = performance.now();
    (function tick() {
      if (!cur || cur.state !== 'fight' || !$('fBtn')) return;
      var t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t; F.t += dt;
      // 오래 끌면 물고기가 지친다
      var tired = F.t > 20 ? 0.45 : F.t > 12 ? 0.7 : 1, pull = F.pull * tired;
      if (F.burst > 0) F.burst -= dt; else if ((F.nextBurst -= dt) <= 0) { F.burst = 0.6 + Math.random() * 0.7 * F.pull; F.nextBurst = (2.6 - F.pull * 1.4) + Math.random() * 1.6; if (M.buzz) M.buzz(15); }
      var p = pull * (F.burst > 0 ? 2.1 : 1);
      if (F.hold) {
        if ((F.rs = (F.rs || 0) - dt) <= 0) { F.rs = 0.42; M.sfx('reel', 0.55); }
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
    gauge(F.ten, F.ten > 80 ? 'hot' : F.ten > 45 ? 'good' : '');
    var hp = $('fHp'); if (hp) hp.style.width = Math.max(0, F.hp / F.max * 100) + '%';
    var left = Math.max(0, FIGHT_MAX - F.t), tm = $('fTimer'); if (tm) { tm.textContent = '00:' + String(Math.ceil(left)).padStart(2, '0'); tm.classList.toggle('low', left < 8); }
    var dEl = $('fDist'); if (dEl) dEl.textContent = (F.dist / 100 * MAX_M).toFixed(1) + 'm';
    var fishEl = $('fFish');
    if (fishEl) { fishEl.style.top = (12 + (100 - F.dist) * 0.62) + '%'; fishEl.style.left = (50 + Math.sin(F.t * (F.burst > 0 ? 9 : 2)) * (F.burst > 0 ? 14 : 7)) + '%'; fishEl.style.setProperty('--fs', (0.55 + (100 - F.dist) / 160).toFixed(2)); }
    var sp = $('fSp'); if (sp) sp.classList.toggle('on', F.burst > 0);
    if (fishEl && !fishEl.classList.contains('reveal') && (F.hp < F.max * 0.35 || F.dist < 18)) { fishEl.classList.add('reveal'); if (M.sfx) M.sfx('pop'); }
    msg(F.ten > 82 ? '⚠️ <b>줄이 끊어지겠어요! 손을 떼요!</b>' : F.dist > 80 ? '⚠️ <b>물고기가 멀어져요! 감아요!</b>' : F.burst > 0 ? '💦 몸부림쳐요! 잠깐 손을 떼요' : F.hold ? '감는 중… 원이 <b style="color:#2f9e6e">초록</b>일 때 가장 잘 감겨요' : '꾹 눌러서 감아요');
    drawRod();
  }
  function panel(html) { var p = $('fPanel'); if (!p) return null; p.innerHTML = '<div class="fscard">' + html + '</div>'; p.hidden = false; return p; }
  function closePanel() { var p = $('fPanel'); if (p) { p.hidden = true; p.innerHTML = ''; } }
  function afterFight() { var el = $('fishing'); if (el) el.classList.remove('fight'); if (cur) { cur.F = null; cur.fightHold = null; } gauge(0); if ($('fTimer')) $('fTimer').textContent = ''; setBtn('<b>던지기</b><small>START</small>', 'start'); drawRod(); }
  function fightEnd(f, how) {
    if (!cur) return;
    if (cur.fightHold) cur.fightHold(false);
    afterFight();
    if (how === 'win') { cur.state = 'got'; M.sfx('splash'); caught(f); return; }
    cur.state = 'miss'; M.sfx('bad'); if (M.buzz) M.buzz([40, 30, 40]);
    var t = how === 'snap' ? '줄이 끊어졌어요! 너무 세게 당겼어요' : how === 'away' ? M.j(f.ko, '이', '가') + ' 멀리 도망갔어요' : '시간이 다 됐어요. ' + M.j(f.ko, '이', '가') + ' 빠져나갔어요';
    var p = panel('<img class="fmissimg" src="img/w/fish-' + f.id + '.png" alt=""><h3>' + t + '</h3><p class="hint">' + (f.r >= 2 ? '귀한 물고기는 힘이 세요. 좋은 낚싯대를 쓰면 더 쉬워요' : '몸부림칠 때 손을 떼고, 조용할 때 감아요') + '</p>' +
      '<button class="btn primary wide" id="fRe">🎣 계속 낚시하기</button><button class="btn ghost wide" id="fOk">그만하기</button>');
    if (!p) return;
    $('fRe').onclick = function () { closePanel(); idle(); };
    $('fOk').onclick = function () { end(); };
  }

  function caught(f) {
    var d = dex(), first = !d[f.id], lang = M.P.lang, nm = nameOf(f, lang);
    var size = cur && cur.size ? cur.size : Math.round(f.size[0] + Math.pow(Math.random(), 1.6) * (f.size[1] - f.size[0]));
    var known = FISH.filter(function (x) { return d[x.id]; });
    if (!$('fishing')) return;
    // ✕로 나가도 잡은 물고기를 잃지 않게, 아직 고르지 않았으면 가방에 넣는다
    var done = false, shown = false;
    var keepIt = function () { done = true; var fb = M.P.fishBag = M.P.fishBag || {}; fb[f.id] = (fb[f.id] || 0) + 1; M.save(); if (M.recipeCheck) setTimeout(M.recipeCheck, 600); M.toast('🧺 ' + M.j(f.ko, '을', '를') + ' 가방에 넣었어요'); };
    if (cur) cur.autoKeep = function () { if (done) return; if (!shown) { var r0 = d[f.id] || { n: 0, max: 0 }; r0.n++; r0.max = Math.max(r0.max, size); d[f.id] = r0; if (M.quest) M.quest('fish', 1); } keepIt(); };
    function show(bonus) {
      shown = true;
      size = Math.round(size * (bonus ? 1.2 : 1));
      var cupMsg = M.cupFish ? M.cupFish(f, size) : '';
      var rec = d[f.id] || { n: 0, max: 0 }; rec.n++; var best = size > rec.max; rec.max = Math.max(rec.max, size); d[f.id] = rec;
      var price = Math.round(f.price * (0.7 + 0.6 * (size - f.size[0]) / (f.size[1] - f.size[0] || 1)));
      var W = weekFish(), isWk = W.f.id === f.id, wkGift = isWk && M.P.weekFishGot !== W.ws;
      if (isWk) price = Math.round(price * 1.5);
      if (wkGift) { M.P.weekFishGot = W.ws; M.give({ coins: 150 }); }
      M.save(); if (M.quest) M.quest('fish', 1);
      var p = panel('<div class="fbig"><img class="fsplash" src="img/w/fx-splash.png" alt="">' + fimg(f) + '</div><h3>' + f.ko + (first ? ' <span class="newtag">처음!</span>' : '') + (isWk ? ' <span class="newtag">이번 주 물고기</span>' : '') + '</h3><p class="rar r' + M.rarity(f.price, f.r).n + '">' + M.rarity(f.price, f.r).stars + ' ' + M.rarity(f.price, f.r).name + '</p>' +
        '<button class="fname lang-' + lang + '" data-fsay="' + esc(nm.t) + '">🔊 <b>' + esc(nm.t) + '</b>' + (nm.r ? '<small>' + esc(nm.r) + '</small>' : '') + '</button>' +
        '<p>' + size + 'cm' + (best && !first ? ' · 최고 기록!' : '') + (bonus ? ' · 이름 맞힘 보너스 +20%' : '') + '</p>' + (wkGift ? '<p class="cupmsg">이번 주 물고기를 잡아서 코인 150을 받았어요!</p>' : '') + (cupMsg ? '<p class="cupmsg">' + cupMsg + '</p>' : '') +
        '<button class="btn primary wide" id="fAgain">🧺 가방에 넣고 계속 낚시하기</button><button class="btn wide" id="fKeep">🧺 가방에 넣고 그만하기</button>' +
        '<div class="row2"><button class="btn ghost" id="fSell">팔기 <img class="inl" src="img/coin.png" alt="">' + price + '</button><button class="btn ghost" id="fRel">놓아주기</button></div><p class="hint">박물관 물고기 도감에 기록했어요</p>');
      if (!p) return;
      M.say(nm.t, lang);
      p.querySelector('[data-fsay]').onclick = function () { M.say(nm.t, lang); };
      var keep = keepIt;
      $('fRel').onclick = function () { done = true; M.sfx('splash', 0.6); M.toast(f.em + ' 잘 가!'); M.give({ water: 1 }); closePanel(); idle(); };
      $('fSell').onclick = function () { done = true; M.give({ coins: price }); M.sfx('coin'); closePanel(); idle(); };
      $('fKeep').onclick = function () { keep(); end(); };
      $('fAgain').onclick = function () { keep(); closePanel(); idle(); };   // 가방에 넣고 낚시 화면으로 돌아간다. 장비·미끼를 바꾼 뒤 직접 던진다
      setTimeout(function () { M.sfx('catch'); }, 200);
    }
    // 세 종류 이상 잡았으면 이름 맞히기 (맞히면 크기 보너스)
    if (known.length >= 3 && !first) {
      var opts = M.shuffle([f].concat(M.shuffle(known.filter(function (x) { return x !== f; })).slice(0, 2)));
      var p = panel('<div class="fbig"><img class="fsplash" src="img/w/fx-splash.png" alt="">' + fimg(f) + '</div><h3>' + M.j(f.ko, '을', '를') + ' 낚았어요!</h3><p>이 물고기를 배우는 말로 뭐라고 할까요?</p><div class="copts">' +
        opts.map(function (x, i) { var n2 = nameOf(x, lang); return '<div class="coptrow"><button class="csay" data-s="' + i + '" aria-label="듣기">🔊</button><button class="copt lang-' + lang + '" data-i="' + i + '">' + esc(n2.t) + (n2.r && n2.r !== n2.t ? ' <small>' + esc(n2.r) + '</small>' : '') + '</button></div>'; }).join('') + '</div><p class="hint">🔊를 누르면 소리를 들을 수 있어요</p>');
      Array.prototype.forEach.call(p.querySelectorAll('.csay'), function (b) { b.onclick = function () { M.say(nameOf(opts[+b.dataset.s], lang).t, lang); }; });
      Array.prototype.forEach.call(p.querySelectorAll('.copt'), function (b) {
        b.onclick = function () { var ok = opts[+b.dataset.i] === f; M.sfx(ok ? 'ok' : 'bad'); show(ok); };
      });
    } else show(false);
  }
  // 자동 점검용: 줄다리기를 바로 시작하고, 상태를 읽고, 누르기·떼기를 흉내 낸다
  M.fishTest2 = {
    fight: function (id, where) { var fsh = FISH.filter(function (x) { return x.id === id; })[0]; if (!$('fishing')) scene(where || fsh.at); closePanel(); cur.fish = fsh; cur.state = 'fight'; fight(fsh); },
    F: function () { return cur && cur.F; }, state: function () { return cur && cur.state; }, hold: function (v) { if (cur && cur.fightHold) cur.fightHold(v); },
    bite: function () { if (cur && cur.state === 'wait') { cur.timers.forEach(clearTimeout); bite(); } }
  };
  M.fishTest = { pick: pick, caught: function (id) { if (!$('fishing')) scene('river'); caught(FISH.filter(function (f) { return f.id === id; })[0]); }, bite: function () { M.fishTest2.bite(); }, slot: slot };

  // 박물관 물고기 도감
  M.fishDexSheet = function () {
    var d = dex(), lang = M.P.lang, n = FISH.filter(function (f) { return d[f.id]; }).length;
    M.modal('<h3>🐟 물고기 도감 <small>' + n + ' / ' + FISH.length + '</small></h3><p class="hint">지금은 <b>' + TNAME[slot()] + '</b>이에요. 시간대마다 나오는 물고기가 달라요.</p><div class="fdex">' + FISH.map(function (f) {
      var r = d[f.id], nm = nameOf(f, lang);
      return '<div class="fd' + (r ? '' : ' unk') + '"' + (r ? ' data-fcard="' + f.id + '"' : '') + '><span class="fde">' + fimg(f) + '</span><b>' + (r ? f.ko : '???') + '</b>' + (r ? '<small class="lang-' + lang + '">' + esc(nm.t) + '</small><small>최고 ' + r.max + 'cm · ' + r.n + '마리</small>' : '') +
        '<small>' + (f.at === 'river' ? '강' : '바다') + ' · ' + (f.wx === 'rainbow' ? '🌈 무지개 뜬 날만' : f.t.split('').map(function (k) { return TNAME[k]; }).join('·')) + '</small></div>';
    }).join('') + '</div><p class="hint center">잡은 물고기를 누르면 세 나라 말로 들을 수 있어요</p><button class="btn primary wide" data-close>닫기</button>', { page: true });
  };
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[data-fcard]'); if (!c) return;
    var f = FISH.filter(function (x) { return x.id === c.dataset.fcard; })[0], r = dex()[f.id];
    M.dexCard('img/w/fish-' + f.id + '.png', f.ko, { ja: [f.ja[0], f.ja[1]], en: [f.en[0], ''], zh: [f.zh[0], f.zh[1]] }, M.rarity(f.price, f.r).stars + ' ' + M.rarity(f.price, f.r).name + ' · 최고 ' + r.max + 'cm · ' + r.n + '마리 · ' + (f.at === 'river' ? '강' : '바다'));
  });
})();
