// 마을 꾸미기·칭호·친구와 함께 하는 주간 목표·눈사람 만들기·밤하늘 별자리 관찰 (말씨정원).
// 장식은 P.vdeco { own: { id: 개수 }, at: [{ id, x, y }] } 에 둔다. 친구가 놀러 오면 visSnap 의 deco 로 같은 장식을 본다.
(function () {
  var M = window.M, esc = M.esc;

  // ==================== 마을 꾸미기 ====================
  // kind: shop 코인으로 산다 / star 별의 조각으로 만든다 / cup 주말 대회 상품 / snow 눈 오는 날 만든다 / bell 루돌프 방울로 바꾼다(rudolph.js)
  var DECO = [
    { id: 'o-planter', cat: 'nature', name: '작은 화분', kind: 'shop', price: 60, h: 0.9 },
    { id: 'x-tulipbox', cat: 'nature', name: '튤립 상자', kind: 'shop', price: 70, h: 0.9 },
    { id: 'o-flowerbed', cat: 'nature', name: '꽃밭', kind: 'shop', price: 80, h: 0.9 },
    { id: 'd-flowerbush', cat: 'nature', name: '꽃덤불', kind: 'shop', price: 40, h: 1 },
    { id: 'x-bushpink', cat: 'nature', name: '분홍 덤불', kind: 'shop', price: 50, h: 1 },
    { id: 'x-hedge', cat: 'nature', name: '산울타리', kind: 'shop', price: 60, h: 0.9 },
    { id: 'o-picket', cat: 'build', name: '나무 울타리', kind: 'shop', price: 40, h: 0.9 },
    { id: 'x-barrel', cat: 'stall', name: '나무통', kind: 'shop', price: 50, h: 1 },
    { id: 'x-applecrate', cat: 'stall', name: '사과 상자', kind: 'shop', price: 60, h: 0.9 },
    { id: 'x-signpost', cat: 'build', name: '이정표', kind: 'shop', price: 80, h: 1.4 },
    { id: 'x-flag', cat: 'build', name: '깃발', kind: 'shop', price: 90, h: 1.6 },
    { id: 'x-lantern', cat: 'light', name: '등불', kind: 'shop', price: 100, h: 1.3 },
    { id: 'o-lamp1', cat: 'light', name: '가로등', kind: 'shop', price: 150, h: 1.6 },
    { id: 'x-lamp', cat: 'light', name: '깃발 가로등', kind: 'shop', price: 180, h: 1.6 },
    { id: 'o-bench', cat: 'rest', name: '나무 벤치', kind: 'shop', price: 120, h: 1.1, w: 2 },
    { id: 'x-bench1', cat: 'rest', name: '공원 벤치', kind: 'shop', price: 150, h: 1.1, w: 2 },
    { id: 'x-topiary', cat: 'nature', name: '모양 나무', kind: 'shop', price: 200, h: 1.3 },
    { id: 'x-flowercart', cat: 'stall', name: '꽃수레', kind: 'shop', price: 180, h: 1.1 },
    { id: 'o-well', cat: 'build', name: '우물', kind: 'shop', price: 300, h: 1.5 },
    { id: 'x-arch', cat: 'nature', name: '꽃 아치', kind: 'shop', price: 400, h: 1.8, w: 2 },
    { id: 'x-fountain', cat: 'build', name: '분수', kind: 'shop', price: 800, h: 1.7, w: 2 },
    { id: 'dc-pinkbench', cat: 'rest', name: '꽃 벤치', kind: 'shop', price: 160, h: 1.1, w: 2 },
    { id: 'dc-swing', cat: 'play', name: '그네', kind: 'shop', price: 300, h: 1.4, w: 2 },
    { id: 'dc-slide', cat: 'play', name: '미끄럼틀', kind: 'shop', price: 350, h: 1.5, w: 2 },
    { id: 'dc-seesaw', cat: 'play', name: '시소', kind: 'shop', price: 250, h: 1.0 },
    { id: 'dc-sandbox', cat: 'play', name: '모래놀이터', kind: 'shop', price: 220, h: 1.0 },
    { id: 'dc-picnic', cat: 'rest', name: '피크닉 테이블', kind: 'shop', price: 260, h: 1.2, w: 2 },
    { id: 'dc-parasol', cat: 'rest', name: '파라솔 테이블', kind: 'shop', price: 280, h: 1.5, w: 2 },
    { id: 'dc-birdhouse', cat: 'nature', name: '새집', kind: 'shop', price: 120, h: 1.5 },
    { id: 'dc-windmill', cat: 'build', name: '작은 풍차', kind: 'shop', price: 450, h: 1.9 },
    { id: 'dc-clockpost', cat: 'build', name: '시계 기둥', kind: 'shop', price: 300, h: 1.8 },
    { id: 'dc-icecart', cat: 'stall', name: '아이스크림 수레', kind: 'shop', price: 380, h: 1.6 },
    { id: 'dc-lemonade', cat: 'stall', name: '레모네이드 가판대', kind: 'shop', price: 380, h: 1.6, w: 2 },
    { id: 'dc-pond', cat: 'nature', name: '작은 연못', kind: 'shop', price: 400, h: 1.2, w: 2 },
    { id: 'dc-stonelantern', cat: 'light', name: '돌 등롱', kind: 'shop', price: 200, h: 1.6 },
    { id: 'dc-sunflower', cat: 'nature', name: '해바라기 화단', kind: 'shop', price: 150, h: 1.4 },
    { id: 'dc-rosebush', cat: 'nature', name: '장미 덤불', kind: 'shop', price: 120, h: 1.1 },
    { id: 'dc-mushlamp', cat: 'light', name: '버섯 램프', kind: 'shop', price: 180, h: 1.4 },
    { id: 'dc-bearstatue', cat: 'build', name: '곰 동상', kind: 'shop', price: 500, h: 1.7 },
    { id: 'dc-rabbitstatue', cat: 'build', name: '토끼 동상', kind: 'shop', price: 500, h: 1.7 },
    { id: 'dc-hammock', cat: 'rest', name: '해먹', kind: 'shop', price: 260, h: 1.3, w: 2 },
    { id: 'dc-campfire', cat: 'light', name: '모닥불', kind: 'shop', price: 200, h: 1.0 },
    { id: 'dc-tent', cat: 'rest', name: '텐트', kind: 'shop', price: 300, h: 1.5, w: 2 },
    { id: 'dc-balloons', cat: 'play', name: '풍선 기둥', kind: 'shop', price: 150, h: 1.8 },
    { id: 'dc-harvest', cat: 'season', name: '가을 수확 장식', kind: 'shop', price: 220, h: 1.3 },
    { id: 'dc-carousel', cat: 'play', name: '회전목마', kind: 'shop', price: 1200, h: 2.1, w: 2 },
    { id: 'dc-cherrytree', cat: 'nature', name: '벚꽃 나무', kind: 'shop', price: 420, h: 2.0, w: 2 },
    { id: 'dc-forsythia', cat: 'nature', name: '개나리 덤불', kind: 'shop', price: 120, h: 1.0 },
    { id: 'dc-lavender', cat: 'nature', name: '라벤더 화단', kind: 'shop', price: 130, h: 1.0 },
    { id: 'dc-hydrangea', cat: 'nature', name: '수국 덤불', kind: 'shop', price: 140, h: 1.0 },
    { id: 'dc-whitetulip', cat: 'nature', name: '흰 튤립 화분', kind: 'shop', price: 110, h: 1.0 },
    { id: 'dc-rosefence', cat: 'build', name: '장미 울타리', kind: 'shop', price: 160, h: 1.1 },
    { id: 'dc-appletree', cat: 'nature', name: '사과 화분 나무', kind: 'shop', price: 260, h: 1.5 },
    { id: 'dc-twintrees', cat: 'nature', name: '쌍둥이 나무', kind: 'shop', price: 280, h: 1.6, w: 2 },
    { id: 'dc-cactus', cat: 'nature', name: '선인장 화분', kind: 'shop', price: 90, h: 1.0 },
    { id: 'dc-bamboo', cat: 'nature', name: '대나무 숲', kind: 'shop', price: 200, h: 1.8 },
    { id: 'dc-lotusbowl', cat: 'nature', name: '연꽃 돌확', kind: 'shop', price: 220, h: 0.9 },
    { id: 'dc-creek', cat: 'nature', name: '돌다리 개울', kind: 'shop', price: 450, h: 1.1, w: 2 },
    { id: 'dc-waterfall', cat: 'nature', name: '바위 폭포', kind: 'shop', price: 600, h: 1.6, w: 2 },
    { id: 'dc-waterbarrel', cat: 'nature', name: '물 수련 통', kind: 'shop', price: 180, h: 0.9 },
    { id: 'dc-birdbath', cat: 'nature', name: '새 물그릇', kind: 'shop', price: 200, h: 1.2 },
    { id: 'dc-mushstump', cat: 'nature', name: '버섯 그루터기', kind: 'shop', price: 120, h: 1.0 },
    { id: 'dc-mossrock', cat: 'nature', name: '이끼 바위', kind: 'shop', price: 100, h: 1.0 },
    { id: 'dc-pebblepath', cat: 'nature', name: '조약돌 길', kind: 'shop', price: 80, h: 0.6 },
    { id: 'dc-flowerhill', cat: 'nature', name: '들꽃 언덕', kind: 'shop', price: 90, h: 0.8 },
    { id: 'dc-clover', cat: 'nature', name: '클로버 덤불', kind: 'shop', price: 70, h: 0.8 },
    { id: 'dc-vegpatch', cat: 'nature', name: '채소밭', kind: 'shop', price: 180, h: 0.8 },
    { id: 'dc-pumpkinvine', cat: 'season', name: '호박 넝쿨', kind: 'shop', price: 160, h: 0.9 },
    { id: 'dc-strawberrybox', cat: 'nature', name: '딸기 화분 상자', kind: 'shop', price: 150, h: 0.9 },
    { id: 'dc-flowerbarrow', cat: 'stall', name: '꽃 손수레', kind: 'shop', price: 200, h: 1.0 },
    { id: 'dc-petalarch', cat: 'nature', name: '꽃잎 아치', kind: 'shop', price: 380, h: 1.8, w: 2 },
    { id: 'dc-eastereggs', cat: 'season', name: '부활절 달걀 바구니', kind: 'shop', price: 140, h: 1.0 },
    { id: 'dc-flowerswing', cat: 'play', name: '꽃 그네', kind: 'shop', price: 320, h: 1.5 },
    { id: 'dc-butterflyarch', cat: 'nature', name: '나비 아치', kind: 'shop', price: 360, h: 1.6, w: 2 },
    { id: 'dc-cherrypicnic', cat: 'rest', name: '벚꽃 피크닉', kind: 'shop', price: 300, h: 1.3 },
    { id: 'dc-sproutbox', cat: 'nature', name: '새싹 화단', kind: 'shop', price: 90, h: 0.8 },
    { id: 'dc-beachchair', cat: 'rest', name: '바닷가 의자', kind: 'shop', price: 260, h: 1.3 },
    { id: 'dc-kiddiepool', cat: 'play', name: '아기 수영장', kind: 'shop', price: 240, h: 0.9 },
    { id: 'dc-watermelon', cat: 'stall', name: '수박 상자', kind: 'shop', price: 120, h: 0.9 },
    { id: 'dc-pinwheel', cat: 'play', name: '바람개비 화분', kind: 'shop', price: 100, h: 1.3 },
    { id: 'dc-sandcastle', cat: 'play', name: '모래성', kind: 'shop', price: 180, h: 1.1 },
    { id: 'dc-mapleleaves', cat: 'season', name: '단풍잎 더미', kind: 'shop', price: 80, h: 0.8 },
    { id: 'dc-acornlamp', cat: 'light', name: '도토리 등불', kind: 'shop', price: 200, h: 1.4 },
    { id: 'dc-chestnutbasket', cat: 'season', name: '밤 바구니', kind: 'shop', price: 120, h: 0.9 },
    { id: 'dc-scarecrow', cat: 'season', name: '허수아비', kind: 'shop', price: 220, h: 1.5 },
    { id: 'dc-ginkgo', cat: 'season', name: '은행나무', kind: 'shop', price: 400, h: 2.0, w: 2 },
    { id: 'dc-xmastree', cat: 'season', name: '크리스마스트리', kind: 'shop', price: 500, h: 1.9, w: 2 },
    { id: 'dc-giftpile', cat: 'season', name: '선물 더미', kind: 'shop', price: 200, h: 1.0 },
    { id: 'dc-snowpine', cat: 'season', name: '눈 덮인 전나무', kind: 'shop', price: 300, h: 1.8 },
    { id: 'dc-sled', cat: 'season', name: '나무 썰매', kind: 'shop', price: 180, h: 0.8 },
    { id: 'dc-igloo', cat: 'season', name: '이글루', kind: 'shop', price: 400, h: 1.3 },
    { id: 'dc-bdaycake', cat: 'season', name: '생일 케이크', kind: 'shop', price: 220, h: 1.2 },
    { id: 'dc-garland', cat: 'play', name: '깃발 줄', kind: 'shop', price: 160, h: 1.3 },
    { id: 'dc-fireworks', cat: 'play', name: '불꽃놀이 통', kind: 'shop', price: 200, h: 1.3 },
    { id: 'dc-wishbamboo', cat: 'season', name: '소원 대나무', kind: 'shop', price: 180, h: 1.6 },
    { id: 'dc-kitepole', cat: 'play', name: '연 기둥', kind: 'shop', price: 160, h: 1.6 },
    { id: 'dc-bakery', cat: 'stall', name: '빵 가게 가판대', kind: 'shop', price: 450, h: 1.6 },
    { id: 'dc-flowerstall', cat: 'stall', name: '꽃 가게 수레', kind: 'shop', price: 400, h: 1.6 },
    { id: 'dc-cottoncandy', cat: 'stall', name: '솜사탕 수레', kind: 'shop', price: 380, h: 1.6 },
    { id: 'dc-fruitstall', cat: 'stall', name: '과일 가판대', kind: 'shop', price: 400, h: 1.5 },
    { id: 'dc-coffeecart', cat: 'stall', name: '커피 수레', kind: 'shop', price: 380, h: 1.6 },
    { id: 'dc-phonebooth', cat: 'build', name: '빨간 전화 부스', kind: 'shop', price: 350, h: 1.9, w: 2 },
    { id: 'dc-woodmailbox', cat: 'build', name: '나무 우체통', kind: 'shop', price: 100, h: 1.4 },
    { id: 'dc-trashbins', cat: 'build', name: '분리수거함', kind: 'shop', price: 90, h: 1.0 },
    { id: 'dc-bikerack', cat: 'build', name: '자전거 거치대', kind: 'shop', price: 140, h: 0.9 },
    { id: 'dc-noticeboard', cat: 'build', name: '동네 알림판', kind: 'shop', price: 160, h: 1.3 },
    { id: 'dc-paperlanterns', cat: 'light', name: '종이 등불 줄', kind: 'shop', price: 220, h: 1.3, w: 2 },
    { id: 'dc-fireflypost', cat: 'light', name: '반딧불이 병 기둥', kind: 'shop', price: 200, h: 1.6 },
    { id: 'dc-heartlamp', cat: 'light', name: '하트 가로등', kind: 'shop', price: 220, h: 1.7 },
    { id: 'dc-moonlamp', cat: 'light', name: '달 가로등', kind: 'shop', price: 240, h: 1.7 },
    { id: 'dc-candlestand', cat: 'light', name: '촛대 기둥', kind: 'shop', price: 150, h: 1.2 },
    { id: 'dc-whalefountain', cat: 'build', name: '고래 분수', kind: 'shop', price: 650, h: 1.5 },
    { id: 'dc-catstatue', cat: 'build', name: '고양이 동상', kind: 'shop', price: 450, h: 1.4 },
    { id: 'dc-sundial', cat: 'build', name: '해시계', kind: 'shop', price: 300, h: 1.0 },
    { id: 'dc-belltower', cat: 'build', name: '종탑', kind: 'shop', price: 500, h: 1.8 },
    { id: 'dc-heartsculpture', cat: 'build', name: '하트 조형물', kind: 'shop', price: 380, h: 1.3 },
    { id: 'dc-spinner', cat: 'play', name: '빙글빙글 놀이기구', kind: 'shop', price: 900, h: 1.9, w: 2 },
    { id: 'dc-junglegym', cat: 'play', name: '정글짐', kind: 'shop', price: 400, h: 1.2 },
    { id: 'dc-trampoline', cat: 'play', name: '트램펄린', kind: 'shop', price: 350, h: 0.8 },
    { id: 'dc-stage', cat: 'play', name: '작은 무대', kind: 'shop', price: 600, h: 1.3, w: 2 },
    { id: 'dc-ferriswheel', cat: 'play', name: '대관람차', kind: 'shop', price: 1500, h: 2.3, w: 2 },
    { id: 'dc-snowhouse', cat: 'season', name: '눈 덮인 집', kind: 'bell', bell: 20, h: 2.0, w: 2 },
    { id: 'dc-snowtree', cat: 'season', name: '눈 덮인 트리', kind: 'bell', bell: 12, h: 1.9 },
    { id: 'dc-snowman2', cat: 'season', name: '모자 쓴 눈사람', kind: 'bell', bell: 8, h: 1.4 },
    { id: 'dc-snowsignlamp', cat: 'light', name: '눈 덮인 이정표 등', kind: 'bell', bell: 8, h: 1.6 },
    { id: 'dc-snowbench', cat: 'season', name: '눈 덮인 벤치', kind: 'bell', bell: 8, h: 1.1 },
    { id: 'dc-snowlamp', cat: 'light', name: '리본 가로등', kind: 'bell', bell: 8, h: 1.8 },
    { id: 'dc-snowmailbox', cat: 'season', name: '눈 덮인 우체통', kind: 'bell', bell: 6, h: 1.4 },
    { id: 'dc-wintermarket', cat: 'season', name: '겨울 장터', kind: 'bell', bell: 18, h: 1.6, w: 2 },
    { id: 'dc-igloo2', cat: 'season', name: '작은 이글루', kind: 'bell', bell: 12, h: 1.3, w: 2 },
    { id: 'dc-penguin', cat: 'season', name: '산타 모자 펭귄', kind: 'bell', bell: 10, h: 1.2 },
    { id: 'dc-wreathfence', cat: 'season', name: '리스 울타리', kind: 'bell', bell: 6, h: 1.0 },
    { id: 'dc-icepond', cat: 'season', name: '얼음 연못', kind: 'bell', bell: 14, h: 1.0 },
    { id: 'dc-snowbridge', cat: 'season', name: '눈 덮인 돌다리', kind: 'bell', bell: 14, h: 1.1 },
    { id: 'dc-snowwindmill', cat: 'season', name: '눈 덮인 풍차', kind: 'bell', bell: 16, h: 1.9 },
    { id: 'dc-snowfountain', cat: 'season', name: '눈 덮인 새 분수', kind: 'bell', bell: 14, h: 1.4 },
    { id: 'dc-xmastree2', cat: 'season', name: '선물 트리', kind: 'bell', bell: 15, h: 1.9, w: 2 },
    { id: 'dc-santasack', cat: 'season', name: '산타 선물 자루', kind: 'bell', bell: 8, h: 1.0 },
    { id: 'dc-snowglobe', cat: 'season', name: '스노우볼', kind: 'bell', bell: 10, h: 1.3 },
    { id: 'dc-candlejar', cat: 'light', name: '촛불 유리병', kind: 'bell', bell: 6, h: 1.1 },
    { id: 'dc-candyarch', cat: 'season', name: '사탕 지팡이 아치', kind: 'bell', bell: 12, h: 1.5, w: 2 },
    { id: 'dc-snowsled', cat: 'season', name: '눈 썰매', kind: 'bell', bell: 10, h: 0.8 },
    { id: 'dc-snowcabin', cat: 'season', name: '눈 덮인 가판대', kind: 'bell', bell: 14, h: 1.4 },
    { id: 'dc-partyhat', cat: 'season', name: '고깔 트리', kind: 'bell', bell: 6, h: 1.3 },
    { id: 'dc-snowbirdhouse', cat: 'season', name: '새집 울타리', kind: 'bell', bell: 8, h: 1.0 },
    { id: 'dc-snowcampfire', cat: 'light', name: '눈밭 모닥불', kind: 'bell', bell: 8, h: 0.9 },
    { id: 'dc-starlamp', name: '별빛 가로등', kind: 'star', star: 3, price: 100, h: 1.9 },
    { id: 'dc-starstatue', name: '별 조각상', kind: 'star', star: 5, price: 200, h: 1.5 },
    { id: 'dc-telescope', name: '망원경', kind: 'star', star: 8, price: 300, h: 1.5 },
    { id: 'dc-trophy-gold', name: '금 트로피', kind: 'cup', h: 1.2 },
    { id: 'dc-trophy-silver', name: '은 트로피', kind: 'cup', h: 1.15 },
    { id: 'dc-trophy-bronze', name: '동 트로피', kind: 'cup', h: 1.1 },
    { id: 'ev-snowman', name: '눈사람', kind: 'snow', h: 1.4 },
    { id: 'ev-pouch', name: '복주머니', kind: 'fest', h: 1.0 },
    { id: 'ev-kite', name: '설날 연', kind: 'fest', h: 1.3 }
  ];
  var DMAP = {}; DECO.forEach(function (d) { DMAP[d.id] = d; });
  var MAX_PLACED = 100, STAR = 'min-starpiece';
  // 마을을 넓힐 때마다 장식을 40개 더 놓을 수 있다
  function exNow() { var l = V().lay, e = Math.floor(+(l && l.ex) || 0); return e < 0 ? 0 : e > 3 ? 3 : e; }
  function placeMax() { return MAX_PLACED + 40 * exNow(); }
  M.decoPlaceMax = placeMax;
  M.decoInfo = function (id) { return DMAP[id] || null; };
  function V() {
    var v = M.P.vdeco = M.P.vdeco || { own: {}, at: [] };
    if (!v.own || typeof v.own !== 'object') v.own = {};
    if (!Array.isArray(v.at)) v.at = v.at && typeof v.at === 'object' ? Object.keys(v.at).map(function (k) { return v.at[k]; }) : [];
    return v;
  }
  function away() { return !!(M.friendVisit || M.visiting); }
  M.decoPlaced = function () {
    if (away()) { var d = M.visitData && M.visitData.deco; return Array.isArray(d) ? d : d && typeof d === 'object' ? Object.keys(d).map(function (k) { return d[k]; }) : []; }
    return V().at;
  };
  M.decoPub = function () { return V().at.slice(0, placeMax()).map(function (d) { var o = { id: d.id, x: d.x, y: d.y }; if (d.s > 1) o.s = d.s; return o; }); };
  // ---------- 마을 배치: 건물·주민 집·광장 시설·나무 자리와 길 (world.js 가 그린다) ----------
  // 기록: P.vdeco.lay { m: { 자리 이름: [x, y] }, pa: { 'p칸번호': 1 깐 길 | 0 걷어 낸 길 }, na: 1 이면 옮긴 건물에 길을 저절로 내지 않는다 }
  function LAY() {
    var v = V(), l = v.lay; if (!l || typeof l !== 'object') l = v.lay = {};
    if (!l.m || typeof l.m !== 'object') l.m = {};
    if (!l.pa || typeof l.pa !== 'object') l.pa = {};
    return l;
  }
  M.layNow = function () {
    if (away()) { var f = M.visitData && M.visitData.lay; return f && typeof f === 'object' ? f : {}; }
    var l = V().lay; return l && typeof l === 'object' ? l : {};
  };
  M.layPub = function () { var l = V().lay; if (!l || typeof l !== 'object') return null; var o = { m: l.m || {}, pa: l.pa || {}, na: l.na ? 1 : 0 }; if (exNow()) o.ex = exNow(); return o; };
  M.layMove = function (key, x, y) {
    if (away()) return; var l = LAY(), d = M.World && M.World.layDefault ? M.World.layDefault(key) : null;
    if (d && d[0] === x && d[1] === y) delete l.m[key]; else l.m[key] = [x, y];
    M.save(); if (M.World && M.World.relayout) M.World.relayout();
    M.sfx && M.sfx('pop'); paintBar();
  };
  // 길 자리 이름: 'q가로_세로'. 예전 기록('p칸번호', 가로 44칸 지도)은 손댈 때 새 이름으로 바꾼다
  M.layPath = function (x, y, add) {
    if (away()) return; var l = LAY(), k = 'q' + x + '_' + y, old = x < 44 ? 'p' + (y * 44 + x) : '';
    if (old && old in l.pa) { if (!(k in l.pa)) l.pa[k] = l.pa[old]; delete l.pa[old]; }
    if (add) { if (l.pa[k] === 0) delete l.pa[k]; else l.pa[k] = 1; }
    else { if (l.pa[k] === 1) delete l.pa[k]; else l.pa[k] = 0; }
    M.save(); if (M.World && M.World.relayout) M.World.relayout();
    M.sfx && M.sfx('step'); paintBar();
  };
  function clampS(id, s) { var mx = M.World && M.World.sizeMax ? M.World.sizeMax(id) : 1; s = Math.round(s || 1); return s < 1 ? 1 : s > mx ? mx : s; }
  M.decoMoveTo = function (d, x, y, s) {
    var v = V(); if (v.at.indexOf(d) < 0) return;
    s = clampS(d.id, s);
    d.x = x; d.y = y; if (s > 1) d.s = s; else delete d.s;
    M.save(); if (M.World && M.World.decoApply) M.World.decoApply();
    M.sfx && M.sfx('pop'); paintBar();
  };
  // ---------- 시설 모양 바꾸기: 광장 우체통·가로등·벤치·분수·우물·이정표, 주민 우체통 ----------
  // 장식 상자의 장식 하나를 써서 모양만 바꾼다(하는 일은 그대로). 기본 모양으로 되돌리면 장식은 상자로 돌아온다. 기록: P.vdeco.skin {자리: 장식 id}
  var SKIN_GROUPS = {
    mail: { name: '우체통', def: 'mail-box', ok: function (d) { return /mailbox/.test(d.id); } },
    lamp: { name: '가로등', def: 'o-lamp', ok: function (d) { return d.cat === 'light' && (d.w || 1) === 1; } },
    bench: { name: '벤치', def: 'o-bench', ok: function (d) { return (d.cat === 'rest' || /bench/.test(d.id)) && !/tent|hammock|picnic|parasol/.test(d.id); } },
    fountain: { name: '분수', def: 'x-fountain', ok: function (d) { return /fountain|birdbath|lotusbowl|statue|sculpture|xmastree|snowtree|belltower|sundial|clockpost|waterfall|pond/.test(d.id); } },
    well: { name: '우물', def: 'o-well', ok: function (d) { return /well|waterbarrel|lotusbowl|birdbath|wishbamboo|snowpine|xmastree|sundial/.test(d.id); } },
    sign: { name: '이정표', def: 'x-signpost', ok: function (d) { return /signpost|signlamp|noticeboard|clockpost|x-flag|kitepole|balloons/.test(d.id); } }
  };
  function skinGroup(key) { return SKIN_GROUPS[key.replace(/\d+$/, '').replace(/^rmail$/, 'mail')] || null; }
  function skins() { var v = V(); if (!v.skin || typeof v.skin !== 'object') v.skin = {}; return v.skin; }
  M.decoSkins = function () { var o = {}, sk = skins(); Object.keys(sk).forEach(function (k) { if (DMAP[sk[k]]) o[k] = sk[k]; }); return o; };
  M.decoSkin = function (key) {
    var sk = away() ? (M.visitData && M.visitData.skin) || {} : skins(), id = sk[key];
    return id && DMAP[id] ? id : '';
  };
  M.decoSkinSet = function (key, id) {
    var g = skinGroup(key), sk = skins(), v = V(), old = sk[key];
    if (!g || away()) return false;
    if (id && (!DMAP[id] || !g.ok(DMAP[id]) || (v.own[id] || 0) <= 0)) return false;
    if (old && DMAP[old]) v.own[old] = (v.own[old] || 0) + 1;
    if (id) { v.own[id]--; sk[key] = id; } else delete sk[key];
    M.save(); M.sfx && M.sfx(id ? 'sparkle' : 'poof'); paintBar(); return true;
  };
  M.decoSkinSheet = function (key) {
    var g = skinGroup(key); if (!g) return;
    var v = V(), cur = M.decoSkin(key), list = DECO.filter(function (d) { return g.ok(d); });
    var have = list.filter(function (d) { return (v.own[d.id] || 0) > 0 && d.id !== cur; }), want = list.filter(function (d) { return !owned(d.id); });
    var m = M.modal('<h3>✨ ' + g.name + ' 모양 바꾸기</h3><p class="hint">' + (key === 'mail' ? '모양만 바뀌고, 누르면 지금처럼 우체통이 열려요. ' : '') + '장식 상자의 장식 하나로 모양을 바꿔요. 기본 모양으로 되돌리면 장식은 상자로 돌아와요.</p>' +
      '<div class="dcskins"><button class="dcsk' + (cur ? '' : ' on') + '" data-dcskin=""><img src="img/w/' + g.def + '.png" alt=""><b>기본 모양</b></button>' +
      (cur ? '<button class="dcsk on" disabled><img src="img/w/' + cur + '.png" alt=""><b>' + esc(DMAP[cur].name) + '</b><small>지금 모양</small></button>' : '') +
      have.map(function (d) { return '<button class="dcsk" data-dcskin="' + d.id + '"><img src="img/w/' + d.id + '.png" alt=""><b>' + esc(d.name) + '</b><small>상자 ' + v.own[d.id] + '개</small></button>'; }).join('') + '</div>' +
      (have.length ? '' : '<p class="hint">장식 상자에 바꿀 수 있는 장식이 없어요.' + (want.length ? ' 장식 가게의 <b>' + want.slice(0, 4).map(function (d) { return esc(d.name); }).join(', ') + '</b> 같은 장식으로 바꿀 수 있어요.' : '') + '</p>') +
      '<button class="btn wide" data-close>닫기</button>');
    m.addEventListener('click', function (e) { var b = e.target.closest('[data-dcskin]'); if (b && !b.disabled) { M.decoSkinSet(key, b.dataset.dcskin); m.close(); } });
  };
  M.decoBellList = function () { return DECO.filter(function (x) { return x.kind === 'bell'; }); };
  M.decoOwned = function (id) { return owned(id); };
  M.decoGive = function (id, n) { if (!DMAP[id]) return; var v = V(); v.own[id] = (v.own[id] || 0) + (n || 1); M.save(); };
  function owned(id) { var v = V(), sk = skins(); return (v.own[id] || 0) + v.at.filter(function (d) { return d.id === id; }).length + Object.keys(sk).filter(function (k) { return sk[k] === id; }).length; }
  function starCount() { var g = M.P.gather; return (g && g.bag && g.bag[STAR]) || 0; }
  function useStar(n) { var g = M.P.gather; if (!g || !g.bag || (g.bag[STAR] || 0) < n) return false; g.bag[STAR] -= n; return true; }

  // ---------- 꾸미기 모드: 마을 아래쪽 막대에서 장식을 고르고, 칸을 눌러 놓는다 ----------
  // 놓기(put): 상자의 장식을 놓는다 / 옮기기(move): 장식·건물·주민 집·광장 시설·나무를 옮긴다 / 길(path): 풀밭에 길을 깔거나 걷는다
  var editing = false, picking = '', dmode = 'put';
  M.decoEditing = function () { return editing; };
  M.decoMode = function () { return editing ? dmode : ''; };
  function setMode(m) {
    dmode = m; if (M.World && M.World.ghostClear) M.World.ghostClear();
    if (m === 'put' && M.World && M.World.ghostNear && M.decoPicking()) M.World.ghostNear(M.decoPicking());
    paintBar();
  }
  M.decoPicking = function () { return picking && (V().own[picking] || 0) > 0 ? picking : ''; };
  M.decoStart = function (id, mode) {
    if (away()) { M.toast('내 마을에서만 꾸밀 수 있어요'); return; }
    editing = true; picking = id || picking || firstOwned(); dmode = mode || (id ? 'put' : dmode === 'path' ? 'path' : 'put');
    if (!document.querySelector('.village.world')) { M.go('garden'); M.render(); }
    editLayout(true);
    paintBar();
    // 화면 크기가 바뀐 뒤에 미리보기를 화면 가운데 근처에 띄운다
    setTimeout(function () { if (editing && dmode === 'put' && M.World && M.World.ghostNear) { M.World.ghostNear(M.decoPicking()); paintBar(); } }, 120);
  };
  // 꾸미는 동안에는 위·아래 메뉴와 마을 단추를 숨기고 마을을 화면 가득 보여 준다
  function editLayout(on) {
    document.body.classList.toggle('dcedit', !!on);
    if (M.World && M.World._fit) setTimeout(M.World._fit, 0);
  }
  M.decoGhostChanged = function () { paintBar(); };
  function firstOwned() { var v = V(); return Object.keys(v.own).filter(function (k) { return v.own[k] > 0 && DMAP[k]; })[0] || ''; }
  function endEdit() { editing = false; picking = ''; var b = document.getElementById('dcBar'); if (b) b.remove(); if (M.World && M.World.ghostClear) M.World.ghostClear(); editLayout(false); M.save(); if (M.titleCheck) M.titleCheck(); }
  M.decoPut = function (id, x, y, s) {
    var v = V(); if ((v.own[id] || 0) <= 0) return;
    if (v.at.length >= placeMax()) { M.toast('장식은 ' + placeMax() + '개까지 놓을 수 있어요' + (exNow() < 3 ? '. 마을을 넓히면 더 놓을 수 있어요' : '')); return; }
    s = clampS(id, s);
    var nd = { id: id, x: x, y: y }; if (s > 1) nd.s = s;
    v.own[id]--; v.at.push(nd); M.save();
    if (M.World && M.World.decoApply) M.World.decoApply();
    M.sfx && M.sfx('pop');
    if (!v.own[id]) picking = firstOwned();
    paintBar();
    if (M.World && M.World.ghostClear) M.World.ghostClear();
  };
  M.decoTake = function (d) {
    var v = V(), i = v.at.indexOf(d);
    if (i < 0) i = v.at.map(function (a) { return a.id + a.x + ',' + a.y; }).indexOf(d.id + d.x + ',' + d.y);
    if (i < 0) return;
    v.at.splice(i, 1); v.own[d.id] = (v.own[d.id] || 0) + 1; picking = d.id; M.save();
    if (M.World && M.World.decoApply) M.World.decoApply();
    M.toast('📦 ' + M.j((DMAP[d.id] || {}).name, '을', '를') + ' 장식 상자에 넣었어요');
    paintBar();
  };
  function sizeChips(id, cur) {
    var mx = M.World && M.World.sizeMax ? M.World.sizeMax(id) : 1; if (mx < 2) return '';
    var h = '<div class="dcsize"><span>크기</span>';
    for (var k = 1; k <= mx; k++) h += '<button data-dcsize="' + k + '" class="' + (k === cur ? 'on' : '') + '">' + (k === 1 ? '보통' : k + '배') + '</button>';
    return h + '</div>';
  }
  function arrows(okLabel, dis) {
    return '<div class="dcghost"><div class="dcarrows"><button class="btn" data-dcmv="-1,0" aria-label="왼쪽">◀</button><button class="btn" data-dcmv="0,-1" aria-label="위">▲</button><button class="btn" data-dcmv="0,1" aria-label="아래">▼</button><button class="btn" data-dcmv="1,0" aria-label="오른쪽">▶</button></div>' +
      '<button class="btn primary" data-dcput' + (dis ? ' disabled' : '') + '>' + okLabel + '</button><button class="btn ghost dcx" data-dcx aria-label="취소">✕</button></div>';
  }
  function paintBar() {
    if (!editing) return;
    var host = document.querySelector('.village.world'); if (!host) { endEdit(); return; }
    var b = document.getElementById('dcBar'); if (!b) { b = document.createElement('div'); b.id = 'dcBar'; b.className = 'dcbar'; host.appendChild(b); }
    var v = V(), W0 = M.World || {}, gh = W0.ghost && W0.ghost(), body = '', tip = '';
    var modes = '<div class="dcmodes">' + [['put', '🪑 놓기'], ['move', '✋ 옮기기'], ['path', '🛤️ 길']].map(function (t) { return '<button data-dcmode="' + t[0] + '" class="' + (dmode === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (dmode === 'put') {
      var ks = DECO.filter(function (d) { return (v.own[d.id] || 0) > 0; }), cur = M.decoPicking();
      if (gh && (gh.mv || gh.deco || gh.id !== cur)) { W0.ghostClear(); gh = null; }
      tip = gh ? (gh.why ? '<span class="dcbad">' + esc(gh.why) + '</span> 다른 칸을 누르거나 화살표로 옮겨요' : '보이는 자리가 좋으면 <b>여기에 놓기</b>를 눌러요. 다른 칸을 누르면 그쪽으로 옮겨요')
        : cur ? '놓을 칸을 누르면 <b>' + esc(DMAP[cur].name) + '</b>' + M.jp(DMAP[cur].name, '이', '가') + ' 어떻게 보일지 먼저 보여 줘요' : '장식이 없으면 가게에서 사 주세요';
      body = (gh ? arrows('✔ 여기에 놓기', gh.why) + sizeChips(gh.id, gh.s) : '<small class="dcsub">놓인 장식(흰 점선)을 누르면 상자에 넣고, 광장 시설·주민 우체통(노란 점선)을 누르면 모양을 바꿔요</small>') +
        '<div class="dcitems">' + (ks.length ? ks.map(function (d) { return '<button class="dcit' + (d.id === cur ? ' on' : '') + '" data-dcpick="' + d.id + '"><img src="img/w/' + d.id + '.png" alt=""><i>' + v.own[d.id] + '</i></button>'; }).join('') : '<span class="hint">장식 상자가 비었어요</span>') + '</div>';
    } else if (dmode === 'move') {
      var sel = W0.sel && W0.sel(), nm = W0.selName ? W0.selName() : '';
      if (!sel) { tip = '옮길 장식이나 건물·주민 집·광장 시설·나무를 눌러요. 노란 점선은 건물·집 바닥이에요'; }
      else {
        tip = '<b>' + esc(nm) + '</b> · ' + (gh && gh.why ? '<span class="dcbad">' + esc(gh.why) + '</span>' : '옮길 칸을 누르면 미리 보여 줘요. 같은 칸을 한 번 더 눌러도 옮겨져요');
        body = arrows('✔ 여기로 옮기기', !gh || gh.why) +
          (sel.d ? '<div class="dcrow">' + sizeChips(sel.d.id, gh ? gh.s : 1) + '<button class="btn ghost dcsm" data-dcbox>📦 상자에 넣기</button></div>'
            : (function () { var d = W0.layDefault && W0.layDefault(sel.key), e = gh && gh.e; return d && e && (e.x !== d[0] || e.y !== d[1]) ? '<div class="dcrow"><button class="btn ghost dcsm" data-dchome>↩ 처음 자리로</button></div>' : ''; })());
      }
    } else {
      var l = LAY(), nPa = Object.keys(l.pa).length;
      tip = '풀밭을 누르면 길이 깔리고, 길을 누르면 다시 풀밭이 돼요. 길은 꾸미기라서 어디로든 걸어 다닐 수 있어요';
      body = '<div class="dcrow"><button class="btn dcsm' + (l.na ? '' : ' on') + '" data-dcauto>' + (l.na ? '🛤️ 옮긴 건물 길 저절로 깔기: 꺼짐' : '🛤️ 옮긴 건물 길 저절로 깔기: 켜짐') + '</button>' +
        (nPa ? '<button class="btn ghost dcsm" data-dcpathreset>↩ 손댄 길 되돌리기</button>' : '') + '</div>';
    }
    b.className = 'dcbar m-' + dmode;
    b.innerHTML = modes + '<div class="dchead"><small>' + tip + '</small></div>' + body +
      '<div class="dcbtns"><button class="btn" data-dcshop>🛒 장식 가게</button><button class="btn primary" data-dcend>✔ 다 했어요</button></div>';
  }

  // ---------- 장식 가게 ----------
  var shopTab = 'shop', shopCat = 'all';
  var CATS = [['all', '전체'], ['nature', '🌷 꽃·나무'], ['rest', '🪑 쉼터'], ['play', '🎠 놀이'], ['light', '💡 불빛'], ['build', '🗿 조형물'], ['stall', '🍦 가게·소품'], ['season', '🎃 계절']];
  M.decoShop = function () {
    var d = M.modal('<h3>🪑 마을 꾸미기 <small>놓은 장식 ' + V().at.length + ' / ' + placeMax() + '</small></h3><div class="dcqrow"><button class="btn dcquick" data-dcedit>✋ 바로 꾸미기 <small>옮기기 · 길 깔기</small></button><button class="btn dcquick" data-dcex>🌳 마을 넓히기 <small>' + (exNow() >= 3 ? '끝까지 넓혔어요' : exNow() + ' / 3단계') + '</small></button></div><div class="tabs dctabs"></div><div class="dcgrid"></div><button class="btn primary wide" data-dcgo>🪑 마을에 놓으러 가기</button>', { page: true, cls: 'dcpage' });
    function paint() {
      d.querySelector('.dctabs').innerHTML = [['shop', '🛒 가게'], ['mine', '📦 가진 것만'], ['star', '⭐ 별 공방'], ['bell', '🦌 루돌프']].map(function (t) { return '<button data-dct="' + t[0] + '" class="' + (shopTab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
      var v = V(), list = shopTab === 'mine' ? DECO.filter(function (x) { return owned(x.id) > 0; }) : DECO.filter(function (x) { return x.kind === shopTab && (shopTab !== 'shop' || shopCat === 'all' || x.cat === shopCat); });
      var chips = shopTab === 'shop' ? '<div class="dccats dcfull">' + CATS.filter(function (c) { return c[0] === 'all' || DECO.some(function (x) { return x.kind === 'shop' && x.cat === c[0]; }); }).map(function (c) { return '<button data-dccat="' + c[0] + '" class="' + (shopCat === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>' : '';
      var head = shopTab === 'bell' ? '<p class="hint dcfull">' + (M.rudolphOpen && M.rudolphOpen() ? '12월에 마을에 온 루돌프의 겨울 장식이에요. 선물 배달·굴뚝 배달로 모은 <b>🔔 방울</b>로 바꿔요. 지금 가진 방울 🔔' + M.bells() + '개' : '루돌프는 12월 1일부터 1월 15일까지 마을에 와요. 그때 방울로 바꿀 수 있어요.') + '</p>' : shopTab === 'star' ? '<p class="hint dcfull">밤하늘 별자리를 찾거나 별똥별에 소원을 빌면 <b>별의 조각</b>을 얻어요. 지금 가진 별의 조각 ⭐' + starCount() + '개</p>' :
        shopTab === 'mine' ? '<p class="hint dcfull">가지고 있는 장식만 모았어요. 🏆 트로피는 주말 대회 1~3등 상품, ⛄ 눈사람은 눈 오는 날 눈뭉치 세 개로 만들어요. 🧧 복주머니와 설날 연은 1~2월 세배 놀이 선물이에요.</p>' : '<p class="hint dcfull">산 장식은 마을 풀밭이나 광장 빈칸에 놓을 수 있어요. 친구가 놀러 오면 같이 보여요.</p>';
      d.querySelector('.dcgrid').innerHTML = head + chips + (list.length ? list.map(function (x) {
        var have = owned(x.id), cost = x.kind === 'star' ? '⭐' + x.star + ' + ' + x.price + '코인' : x.kind === 'shop' ? M.fmt(x.price) + '코인' : x.kind === 'cup' ? '대회 상품' : x.kind === 'bell' ? '🔔' + x.bell + '방울' : x.kind === 'fest' ? '설날 세배 선물' : '눈 오는 날';
        var can = x.kind === 'shop' ? M.P.coins >= x.price : x.kind === 'star' ? M.P.coins >= x.price && starCount() >= x.star : x.kind === 'bell' ? !!(M.rudolphOpen && M.rudolphOpen()) && M.bells() >= x.bell : false;
        return '<div class="dccard"><img src="img/w/' + x.id + '.png" alt=""><b>' + esc(x.name) + '</b><small>' + (have ? '가진 것 ' + have + '개 · 상자 ' + (v.own[x.id] || 0) : cost) + '</small>' +
          (x.kind === 'shop' || x.kind === 'star' || x.kind === 'bell' ? '<button class="btn' + (can ? ' primary' : '') + '" data-dcbuy="' + x.id + '"' + (can ? '' : ' disabled') + '>' + (have ? '하나 더 · ' + cost : x.kind === 'star' ? '만들기' : x.kind === 'bell' ? '바꾸기' : '사기') + '</button>' : '') +
          ((v.own[x.id] || 0) > 0 ? '<button class="btn ghost" data-dcplace="' + x.id + '">놓기</button>' : '') + '</div>';
      }).join('') : '<p class="hint center dcfull">아직 가진 장식이 없어요. 가게에서 골라 보세요.</p>');
    }
    paint();
    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-dct]'); if (t) { shopTab = t.dataset.dct; paint(); return; }
      var ct = e.target.closest('[data-dccat]'); if (ct) { shopCat = ct.dataset.dccat; paint(); return; }
      var b = e.target.closest('[data-dcbuy]');
      if (b) {
        var x = DMAP[b.dataset.dcbuy]; if (!x) return;
        if (x.kind === 'star' && starCount() < x.star) { M.toast('별의 조각이 모자라요'); return; }
        if (x.kind === 'bell') { if (!M.bellSpend(x.bell)) { M.toast('방울이 모자라요. 루돌프 놀이로 모아요'); return; } }
        else if (!M.spend('coins', x.price)) { M.toast('코인이 모자라요'); return; }
        if (x.kind === 'star') useStar(x.star);
        M.decoGive(x.id, 1); M.sfx && M.sfx('win'); M.toast('🪑 ' + M.j(x.name, '을', '를') + ' 장식 상자에 넣었어요. "놓기"를 눌러 마을에 놓아요');
        paint(); return;
      }
      var p = e.target.closest('[data-dcplace]'); if (p) { d.close(); M.decoStart(p.dataset.dcplace); return; }
      if (e.target.closest('[data-dcgo]')) { d.close(); M.decoStart(null, 'put'); return; }
      if (e.target.closest('[data-dcedit]')) { d.close(); M.decoStart(null, 'move'); }
      if (e.target.closest('[data-dcex]')) { M.villageExpand(function () { d.close(); }); }
    });
  };
  // ---------- 마을 넓히기: 오른쪽 숲을 걷어 내고 8칸씩 넓힌다 (코인) ----------
  var EX_COST = [3000, 6000, 12000];
  M.villageExpand = function (done) {
    if (away()) { M.toast('내 마을에서만 넓힐 수 있어요'); return; }
    var e = exNow(), step = (M.World && M.World.exStep) || 8, base = (M.World && M.World.baseWidth) || 44, c = EX_COST[e];
    var dots = [0, 1, 2].map(function (i) { return '<i class="' + (i < e ? 'on' : '') + '"></i>'; }).join('');
    var body = e >= 3 ? '<p class="exdone">🌳 마을을 끝까지 넓혔어요. 넓은 땅을 마음껏 꾸며 보세요!</p>'
      : '<div class="exnext"><div><small>지금</small><b>가로 ' + (base + step * e) + '칸</b><small>장식 ' + placeMax() + '개</small></div><span>→</span><div class="on"><small>넓히면</small><b>가로 ' + (base + step * (e + 1)) + '칸</b><small>장식 ' + (placeMax() + 40) + '개</small></div></div>' +
        '<button class="btn primary wide" data-exgo' + (M.P.coins >= c ? '' : ' disabled') + '>🌳 넓히기 <span class="exc"><img src="img/coin.png" alt="">' + M.fmt(c) + '</span></button>' +
        (M.P.coins >= c ? '' : '<p class="hint center">코인이 ' + M.fmt(c - M.P.coins) + '개 모자라요</p>');
    var d = M.modal('<h3>🌳 마을 넓히기</h3><p class="hint">마을 오른쪽 숲을 걷어 내고 땅을 넓혀요. 큰길이 새 땅까지 이어지고, 장식을 더 많이 놓을 수 있어요.</p><div class="exdots">' + dots + '</div>' + body + '<button class="btn ghost wide" data-close>' + (e >= 3 ? '닫기' : '다음에 할게요') + '</button>');
    var go = d.querySelector('[data-exgo]');
    if (go) go.onclick = function () {
      if (exNow() !== e) return;
      if (!M.spend('coins', c)) { M.toast('코인이 모자라요'); return; }
      var l = LAY(); l.ex = e + 1; M.save(); d.close(); if (done) done();
      if (M.World && M.World.relayout) M.World.relayout();
      M.sfx && M.sfx('win');
      M.modal('<div class="center"><div class="tbig">🌳</div><h3>마을이 넓어졌어요!</h3><p>가로 ' + (base + step * (e + 1)) + '칸이 됐어요. 장식은 이제 ' + placeMax() + '개까지 놓을 수 있어요.</p><button class="btn primary wide" data-close>새 땅 보러 가기</button></div>', { onClose: function () { if (M.World && M.World.lookEast) M.World.lookEast(); } });
    };
  };

  // ==================== 칭호 ====================
  function dex(cat, half) { var p = M.dexProg ? M.dexProg(cat) : [0, 1]; return [p[0], half ? Math.ceil(p[1] / 2) : p[1]]; }
  function cupW() { var c = M.P.cupWins || {}; return (c[1] || 0) + (c[2] || 0) + (c[3] || 0); }
  var TITLES = [
    { id: 'fish1', name: '낚시꾼', em: '🎣', how: '물고기 도감 절반 채우기', p: function () { return dex('fish', 1); } },
    { id: 'fish2', name: '낚시 명인', em: '🎣', top: 1, how: '물고기 도감 모두 채우기', p: function () { return dex('fish'); } },
    { id: 'bug1', name: '곤충 수집가', em: '🦋', how: '곤충 도감 절반 채우기', p: function () { return dex('bug', 1); } },
    { id: 'bug2', name: '곤충 박사', em: '🦋', top: 1, how: '곤충 도감 모두 채우기', p: function () { return dex('bug'); } },
    { id: 'fossil1', name: '화석 탐험가', em: '🦴', how: '화석 도감 절반 채우기', p: function () { return dex('fossil', 1); } },
    { id: 'fossil2', name: '화석 박사', em: '🦴', top: 1, how: '화석 도감 모두 채우기', p: function () { return dex('fossil'); } },
    { id: 'sea1', name: '바닷가 수집가', em: '🐚', how: '바다 도감 절반 채우기', p: function () { return dex('sea', 1); } },
    { id: 'sea2', name: '바다 박사', em: '🐚', top: 1, how: '바다 도감 모두 채우기', p: function () { return dex('sea'); } },
    { id: 'forest1', name: '숲 산책가', em: '🌲', how: '꽃·숲·열매 도감 절반 채우기', p: function () { return dex('forest', 1); } },
    { id: 'forest2', name: '숲의 현자', em: '🌲', top: 1, how: '꽃·숲·열매 도감 모두 채우기', p: function () { return dex('forest'); } },
    { id: 'mineral1', name: '광물 수집가', em: '💎', how: '광물·보석 도감 절반 채우기', p: function () { return dex('mineral', 1); } },
    { id: 'mineral2', name: '보석 장인', em: '💎', top: 1, how: '광물·보석 도감 모두 채우기', p: function () { return dex('mineral'); } },
    { id: 'cup1', name: '대회 입상자', em: '🏆', how: '주말 대회 1~3등 한 번', p: function () { return [cupW(), 1]; } },
    { id: 'cup2', name: '대회 챔피언', em: '🏆', top: 1, how: '주말 대회 1등 세 번', p: function () { return [(M.P.cupWins || {})[1] || 0, 3]; } },
    { id: 'star1', name: '별 관찰자', em: '🔭', how: '별자리 세 개 찾기', p: function () { return [skyFound(), 3]; } },
    { id: 'star2', name: '별 박사', em: '🌌', top: 1, how: '별자리 모두 찾기', p: function () { return [skyFound(), SKY.length]; } },
    { id: 'study1', name: '꾸준한 학생', em: '🔥', how: '연속 공부 7일', p: function () { return [Math.max(M.P.best || 0, M.P.streak || 0), 7]; } },
    { id: 'study2', name: '공부의 달인', em: '🔥', top: 1, how: '연속 공부 30일', p: function () { return [Math.max(M.P.best || 0, M.P.streak || 0), 30]; } },
    { id: 'snow1', name: '눈사람 장인', em: '⛄', how: '눈사람 세 개 만들기', p: function () { return [SN().made || 0, 3]; } },
    { id: 'team1', name: '좋은 이웃', em: '🤝', how: '친구와 주간 목표 한 번 채우기', p: function () { return [WG().n || 0, 1]; } },
    { id: 'team2', name: '함께하는 이웃', em: '🤝', top: 1, how: '친구와 주간 목표 다섯 번 채우기', p: function () { return [WG().n || 0, 5]; } },
    { id: 'deco1', name: '꾸미기 장인', em: '🪑', how: '마을에 장식 열 개 놓기', p: function () { return [V().at.length, 10]; } }
  ];
  function TS() { var t = M.P.titles = M.P.titles || { got: {}, on: '' }; if (!t.got || typeof t.got !== 'object') t.got = {}; return t; }
  M.titleName = function () { var t = TS(), x = TITLES.filter(function (q) { return q.id === t.on && t.got[q.id]; })[0]; return x ? x.name : ''; };
  var checkT = 0;
  M.titleCheck = function () {
    if (away() || !M.P || !M.P.started) return;
    var t = TS(), news = [];
    TITLES.forEach(function (x) { if (t.got[x.id]) return; var p = x.p(); if (p[1] > 0 && p[0] >= p[1]) { t.got[x.id] = M.today(); news.push(x); } });
    if (!news.length) return;
    var coins = news.reduce(function (a, x) { return a + (x.top ? 800 : 200); }, 0);
    if (!t.on) t.on = news[news.length - 1].id;
    M.give({ coins: coins, water: 10 * news.length }); M.save(); M.sfx && M.sfx('win');
    M.fxPop({ bg: 'fx-burst', img: 'img/w/bb-trophy.png', title: '🏅 새 칭호를 얻었어요!', sub: news.map(function (x) { return x.em + ' <b>' + esc(x.name) + '</b> · ' + esc(x.how); }).join('<br>') + '<br>+' + coins + '코인 · 칭호는 친구에게도 보여요', ms: 3800 });
    if (M.Family && M.Family.register) setTimeout(function () { M.Family.register(true); }, 500);
  };
  M.titleSheet = function () {
    var d = M.modal('<h3>🏅 칭호</h3><p class="hint">얻은 칭호를 하나 골라 달면 친구 목록, 대회 순위표, 친구 마을에서 이름과 같이 보여요.</p><div class="ttlist"></div><button class="btn ghost wide" data-close>닫기</button>', { page: true, cls: 'ttpage' });
    function paint() {
      var t = TS();
      d.querySelector('.ttlist').innerHTML = '<button class="ttrow' + (!t.on ? ' on' : '') + '" data-tton=""><span class="tte">🚫</span><span class="ttin"><b>칭호 안 달기</b></span></button>' + TITLES.map(function (x) {
        var got = !!t.got[x.id], p = x.p(), pct = Math.min(100, Math.round(p[0] / Math.max(1, p[1]) * 100));
        return '<button class="ttrow' + (got ? ' got' : '') + (t.on === x.id ? ' on' : '') + '"' + (got ? ' data-tton="' + x.id + '"' : ' disabled') + '><span class="tte">' + x.em + '</span><span class="ttin"><b>' + esc(x.name) + (t.on === x.id ? ' <small>· 달고 있어요</small>' : '') + '</b><small>' + esc(x.how) + ' · 상 ' + (x.top ? 800 : 200) + '코인</small>' +
          (got ? '' : '<span class="mbar"><i style="width:' + pct + '%"></i></span><small>' + Math.min(p[0], p[1]) + ' / ' + p[1] + '</small>') + '</span>' + (got ? '<span class="ttok">✔</span>' : '') + '</button>';
      }).join('');
    }
    paint();
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tton]'); if (!b) return;
      TS().on = b.dataset.tton; M.save(); paint();
      M.toast(b.dataset.tton ? '🏅 ' + M.titleName() + ' 칭호를 달았어요' : '칭호를 뗐어요');
      if (M.Family && M.Family.register) M.Family.register(true);
    });
  };

  // ==================== 친구와 함께 하는 주간 목표 ====================
  // 이번 주(월~일)에 나와 친구들이 끝낸 레슨 수를 모아 게이지를 채운다. 다 차면 모두 같은 선물을 받는다(각자 한 번)
  function weekStart() { return M.weekStart(M.today()); }
  function myWeek() { var ws = weekStart(), n = 0, lg = M.P.log || {}; for (var i = 0; i < 7; i++) n += ((lg[M.addDays(ws, i)] || {}).l) || 0; return n; }
  M.weekPub = function () { return { w: weekStart(), l: myWeek() }; };
  function WG() { var g = M.P.wgoal = M.P.wgoal || { w: '', got: 0, n: 0 }; if (g.w !== weekStart()) { g.w = weekStart(); g.got = 0; } return g; }
  function weekState() {
    var ws = weekStart(), ppl = M.Social && M.Social.people ? M.Social.people() : {}, us = Object.keys(ppl);
    var rows = [{ name: M.myName ? M.myName() : '나', l: myWeek(), me: true }];
    us.forEach(function (u) { var w = ppl[u].wk; rows.push({ name: String(ppl[u].name || '친구').slice(0, 12), l: w && w.w === ws ? Math.min(200, +w.l || 0) : 0 }); });
    var total = rows.reduce(function (a, r) { return a + r.l; }, 0), goal = Math.max(20, Math.min(150, 10 * rows.length));
    return { rows: rows, total: total, goal: goal, friends: us.length };
  }
  function weekOn() { return !!(M.Social && M.Social.active && M.Social.active() && M.Social.people && Object.keys(M.Social.people()).length); }
  function weekReady() { if (!weekOn()) return false; var s = weekState(); return s.total >= s.goal && !WG().got; }
  M.weekGoalHtml = function () {
    if (!weekOn()) return '';
    var s = weekState(), g = WG(), pct = Math.min(100, Math.round(s.total / s.goal * 100));
    var top = s.rows.slice().sort(function (a, b) { return b.l - a.l; }).slice(0, 6);
    return '<div class="wgcard' + (s.total >= s.goal ? ' full' : '') + '"><h4>🤝 이번 주 마을 목표 <small>월요일마다 새로 시작</small></h4><p>나와 친구들이 이번 주에 끝낸 레슨 <b>' + s.total + ' / ' + s.goal + '</b>개</p>' +
      '<div class="mbar"><i style="width:' + pct + '%"></i></div><p class="wgwho">' + top.map(function (r) { return esc(r.name) + (r.me ? '(나)' : '') + ' ' + r.l; }).join(' · ') + '</p>' +
      (g.got ? '<p class="hint">🎁 이번 주 선물을 받았어요. 다음 주에도 같이 해요!</p>' : s.total >= s.goal ? '<button class="btn primary wide" data-wgclaim>🎁 다 같이 받는 선물 받기</button>' : '<p class="hint">다 채우면 모두 💧20 · 300코인 · 꽃 포인트 5 · ⭐별의 조각 1개를 받아요</p>') + '</div>';
  };
  function weekClaim(btn) {
    if (!weekReady()) return;
    var g = WG(); g.got = 1; g.n = (g.n || 0) + 1;
    M.give({ water: 20, coins: 300, fp: 5 }); if (M.gatherGot) M.gatherGot(STAR, 1); M.save();
    M.fxPop({ bg: 'fx-burst', img: 'img/w/ev-gift.png', title: '🤝 이번 주 마을 목표 달성!', sub: '친구들과 함께 채웠어요<br>💧20 · 300코인 · 꽃 포인트 5 · ⭐별의 조각', ms: 3200 });
    if (btn) btn.outerHTML = '<p class="hint">🎁 이번 주 선물을 받았어요. 다음 주에도 같이 해요!</p>';
    setTimeout(function () { if (M.titleCheck) M.titleCheck(); refreshSide(); }, 3400);
  }

  // ==================== 눈사람 만들기 (눈 오는 날) ====================
  function SN() { var s = M.P.snowv = M.P.snowv || { picked: {}, balls: 0, made: 0 }; if (!s.picked || typeof s.picked !== 'object') s.picked = {}; return s; }
  M.snowPicked = function (key) { return !!SN().picked[key]; };
  M.snowGot = function (key) {
    var s = SN(); if (s.picked[key]) return;
    Object.keys(s.picked).forEach(function (k) { if (k.indexOf(M.today()) !== 0) delete s.picked[k]; });
    s.picked[key] = 1; s.balls = (s.balls || 0) + 1; M.save(); M.sfx && M.sfx('pop');
    M.toast('❄️ 눈뭉치 ' + s.balls + '개' + (s.balls >= 3 ? ' · 눈사람을 만들 수 있어요!' : ' · 세 개 모으면 눈사람을 만들어요'));
    refreshSide();
  };
  var SNOWMAN = { ja: ['ゆきだるま', ''], en: ['snowman', ''], zh: ['雪人', 'xuěrén'], ken: ['snowman', ''], kor: ['눈사람', ''], math: ['눈사람', ''], ne: window.NE.snowman[0] };
  function snowMake() {
    var s = SN(); if ((s.balls || 0) < 3) { M.toast('눈뭉치가 세 개 있어야 해요. 눈 오는 날 풀밭의 눈뭉치를 주워요'); return; }
    s.balls -= 3; s.made = (s.made || 0) + 1; M.decoGive('ev-snowman', 1); M.give({ coins: 30 }); M.save();
    var L = M.P.lang, w = SNOWMAN[L] || SNOWMAN.en; M.say(w[0], L);
    M.fxPop({ bg: 'fx-burst', img: 'img/w/ev-snowman.png', title: '⛄ 눈사람을 만들었어요!', sub: '<span class="lang-' + L + '">' + esc(w[0]) + '</span>' + (w[1] ? ' (' + w[1] + ')' : '') + ' = 눈사람<br>장식 상자에 넣었어요. 마을 꾸미기에서 놓아 보세요 · +30코인', ms: 3400 });
    setTimeout(function () { if (M.titleCheck) M.titleCheck(); refreshSide(); }, 3600);
  }

  // ==================== 밤하늘 별자리 관찰 ====================
  // 맑은 밤(저녁 8시~새벽 5시)에 하룻밤 한 번. 빛나는 별을 눌러 별자리를 찾고, 하늘 낱말 퀴즈를 풀면 별의 조각을 받는다
  var SKY = [
    { id: 'dipper', ko: '북두칠성', fact: '국자 모양의 일곱 별이에요. 국자 끝을 따라가면 북극성을 찾을 수 있어요.', s: [[10, 22], [22, 18], [33, 22], [43, 27], [47, 41], [63, 45], [67, 30]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
    { id: 'cassio', ko: '카시오페이아자리', fact: 'W 모양으로 보이는 별자리예요. 북쪽 하늘에서 일 년 내내 볼 수 있어요.', s: [[10, 18], [26, 40], [42, 24], [58, 42], [74, 16]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { id: 'orion', ko: '오리온자리', fact: '사냥꾼 모양의 겨울 별자리예요. 가운데 나란히 선 세 별이 허리띠예요.', s: [[30, 10], [62, 8], [41, 32], [47, 33], [53, 34], [32, 58], [64, 56]], l: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
    { id: 'cygnus', ko: '백조자리', fact: '날개를 펼친 백조 모양이에요. 십자가처럼 보여서 북십자성이라고도 해요.', s: [[48, 6], [48, 28], [48, 56], [22, 22], [76, 34]], l: [[0, 1], [1, 2], [3, 1], [1, 4]] },
    { id: 'leo', ko: '사자자리', fact: '봄 하늘의 사자예요. 물음표를 뒤집은 모양이 사자의 머리예요.', s: [[20, 22], [24, 10], [35, 6], [41, 16], [38, 28], [60, 32], [80, 38], [64, 48], [42, 42]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 4]] },
    { id: 'scorpius', ko: '전갈자리', fact: '여름 남쪽 하늘의 전갈이에요. 빨간 별 안타레스가 전갈의 심장이에요.', s: [[14, 12], [22, 6], [24, 18], [34, 24], [44, 31], [50, 42], [52, 55], [62, 60], [73, 54], [76, 44]], l: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]] },
    { id: 'ursamin', ko: '작은곰자리', fact: '작은 국자 모양이에요. 손잡이 끝의 별이 길잡이별인 북극성이에요.', s: [[12, 8], [26, 16], [37, 22], [49, 30], [62, 27], [68, 40], [55, 44]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
    { id: 'lyra', ko: '거문고자리', fact: '작은 평행사변형 별자리예요. 아주 밝은 별 직녀성이 있어요.', s: [[50, 8], [43, 28], [58, 30], [39, 54], [54, 56]], l: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]] }
  ];
  // 하늘 낱말: [한국어, 그림, ja(글자|읽기), en, zh(글자|병음)]
  var SKYW = [['별', '⭐', '星|ほし', 'star', '星星|xīngxing'], ['달', '🌙', '月|つき', 'moon', '月亮|yuèliang'], ['하늘', '🌌', '空|そら', 'sky', '天空|tiānkōng'], ['밤', '🌃', '夜|よる', 'night', '夜晚|yèwǎn'],
    ['구름', '☁️', '雲|くも', 'cloud', '云|yún'], ['해', '☀️', '太陽|たいよう', 'sun', '太阳|tàiyáng'], ['무지개', '🌈', '虹|にじ', 'rainbow', '彩虹|cǎihóng'], ['소원', '🙏', '願い|ねがい', 'wish', '愿望|yuànwàng'],
    ['우주', '🪐', '宇宙|うちゅう', 'space', '宇宙|yǔzhòu'], ['빛', '✨', '光|ひかり', 'light', '光|guāng']];
  function SK() { var s = M.P.sky = M.P.sky || { found: {}, night: '' }; if (!s.found || typeof s.found !== 'object') s.found = {}; return s; }
  function skyFound() { return Object.keys(SK().found).filter(function (k) { return SKY.some(function (x) { return x.id === k; }); }).length; }
  function nightKey() { var h = M.now().getHours(); return h < 5 ? M.addDays(M.today(), -1) : M.today(); }
  function isNight() { var h = M.now().getHours(); return h >= 20 || h < 5; }
  // 날씨와 상관없이 밤이면 볼 수 있다 (흐린 날에도 구름 사이로 보인다는 설정, 사용자 요청)
  function skyClear() { return true; }
  function skyReady() { return isNight() && skyClear() && SK().night !== nightKey() && !away(); }
  function wordOf(w) {
    var L = M.P.lang, p;
    if (L === 'ja') { p = w[2].split('|'); return { t: p[0], r: p[1], lang: 'ja' }; }
    if (L === 'zh') { p = w[4].split('|'); return { t: p[0], r: p[1], lang: 'zh' }; }
    if (L === 'en' || L === 'ken') return { t: w[3], r: '', lang: L };
    if (L === 'ne') { p = window.NE.sky.filter(function (x) { return x[2] === w[0]; })[0]; if (p) return { t: p[0], r: p[1], lang: 'ne' }; }
    if (L === 'kor' || L === 'math') return { t: w[0], r: '', lang: 'kor' };
    return { t: w[3], r: '', lang: 'en' };
  }
  function seedRnd(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 2147483646; h = h || 1; return function () { h = (h * 16807) % 2147483647; return (h - 1) / 2147483646; }; }
  M.skyOpen = function () {
    if (!isNight()) { M.toast('🔭 별자리는 밤(저녁 8시~새벽 5시)에 볼 수 있어요'); return; }
    if (!skyClear()) { M.toast('☁️ 오늘 밤은 하늘이 흐려서 별이 안 보여요'); return; }
    if (SK().night === nightKey()) { M.toast('🔭 오늘 밤 관찰은 끝났어요. 내일 밤에 또 와요'); return; }
    var key = nightKey(), r = seedRnd('sky' + key), left = SKY.filter(function (x) { return !SK().found[x.id]; }), pool = left.length ? left : SKY;
    var c = pool[Math.floor(r() * pool.length)], sc = 0.8 + r() * 0.12, ox = 6 + r() * 8, oy = 6 + r() * 6;
    var pts = c.s.map(function (p) { return [ox + p[0] * sc, oy + p[1] * sc]; }), got = {}, n = 0;
    var bg = ''; for (var i = 0; i < 46; i++) { var bx = r() * 100, by = r() * 70; if (pts.some(function (p) { return Math.abs(p[0] - bx) + Math.abs(p[1] - by) < 5; })) continue; bg += '<circle class="skybg" cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="' + (0.25 + r() * 0.45).toFixed(2) + '" style="animation-delay:' + (r() * 3).toFixed(1) + 's"/>'; }
    var stars = pts.map(function (p, k) { return '<g class="skyst" data-sk="' + k + '"><circle class="skyhit" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.5"/><circle class="skydot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="0.95" style="animation-delay:' + (k * 0.4).toFixed(1) + 's"/></g>'; }).join('');
    var lines = c.l.map(function (l) { var a = pts[l[0]], b = pts[l[1]]; return '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>'; }).join('');
    var d = M.modal('<h3>🔭 밤하늘 별자리 관찰</h3><p class="hint skymsg">조금 더 반짝이는 별 <b>' + pts.length + '개</b>를 모두 찾아 눌러 보세요</p>' +
      '<div class="skybox"><svg viewBox="0 0 100 70" preserveAspectRatio="xMidYMid meet"><g class="skylines">' + lines + '</g>' + bg + stars + '</svg><div class="skycount">0 / ' + pts.length + '</div></div><div class="skyq"></div>', { page: true, cls: 'skypage' });
    var svg = d.querySelector('svg'), msg = d.querySelector('.skymsg'), cnt = d.querySelector('.skycount');
    svg.addEventListener('click', function (e) {
      var g = e.target.closest('[data-sk]'); if (!g || got[g.dataset.sk]) return;
      got[g.dataset.sk] = 1; n++; g.classList.add('on'); cnt.textContent = n + ' / ' + pts.length; M.sfx && M.sfx('pop');
      if (n < pts.length) return;
      svg.querySelector('.skylines').classList.add('on'); d.querySelector('.skybox').classList.add('done');
      msg.innerHTML = '🌌 <b>' + esc(c.ko) + '</b>를 찾았어요! ' + esc(c.fact);
      M.sfx && M.sfx('win');
      setTimeout(function () { quiz(d, c); }, 900);
    });
  };
  function quiz(d, c) {
    var all = SKYW.slice(), ans = all[Math.floor(Math.random() * all.length)], others = all.filter(function (x) { return x !== ans; }).sort(function () { return Math.random() - 0.5; }).slice(0, 2);
    var opts = [ans].concat(others).sort(function () { return Math.random() - 0.5; }), w = wordOf(ans), kid = M.P.lang === 'kor' || M.P.lang === 'math';
    var q = d.querySelector('.skyq');
    q.innerHTML = '<h4>✨ 하늘 낱말 퀴즈</h4><button class="fname skyword lang-' + w.lang + '" data-skysay><b>' + esc(w.t) + '</b>' + (w.r ? '<small>' + esc(w.r) + '</small>' : '') + ' 🔊</button><p class="hint">' + (kid ? '이 낱말에 맞는 그림을 골라요' : '이 말은 무슨 뜻일까요?') + '</p>' +
      '<div class="skyopts">' + opts.map(function (o) { return '<button class="btn skyopt" data-sko="' + esc(o[0]) + '"><span>' + o[1] + '</span>' + (kid ? '' : '<b>' + esc(o[0]) + '</b>') + '</button>'; }).join('') + '</div>';
    M.say(w.t, w.lang);
    q.addEventListener('click', function (e) {
      if (e.target.closest('[data-skysay]')) { M.say(w.t, w.lang); return; }
      var b = e.target.closest('[data-sko]'); if (!b || q.dataset.done) return; q.dataset.done = 1;
      var ok = b.dataset.sko === ans[0], n2 = ok ? 2 : 1;
      b.classList.add(ok ? 'ok' : 'no');
      if (!ok) Array.prototype.forEach.call(q.querySelectorAll('[data-sko]'), function (x) { if (x.dataset.sko === ans[0]) x.classList.add('ok'); });
      var s = SK(), first = !s.found[c.id]; s.found[c.id] = s.found[c.id] || M.today(); s.night = nightKey(); M.save();
      if (M.gatherGot) M.gatherGot(STAR, n2);
      setTimeout(function () {
        d.close();
        M.fxPop({ bg: 'fx-burst', img: 'img/w/min-starpiece.png', title: (ok ? '⭐ 정답이에요!' : '🌙 아쉬워요! 정답은 ' + ans[1] + ' ' + ans[0]), sub: esc(c.ko) + (first ? ' 별자리 수첩에 새로 적었어요 (' + skyFound() + ' / ' + SKY.length + ')' : '') + '<br>별의 조각 ' + n2 + '개를 받았어요 · 별 공방에서 장식을 만들 수 있어요', ms: 3600 });
        setTimeout(function () { if (M.titleCheck) M.titleCheck(); refreshSide(); }, 3800);
      }, 1100);
    });
  }
  M.skyProg = function () { return [skyFound(), SKY.length]; };
  M.titleProg = function () { var t = TS(); return [TITLES.filter(function (x) { return t.got[x.id]; }).length, TITLES.length]; };
  M.skyBook = function () {
    var s = SK();
    M.modal('<h3>📖 별자리 수첩 <small>' + skyFound() + ' / ' + SKY.length + '</small></h3><div class="skybook">' + SKY.map(function (c) {
      var got = !!s.found[c.id], pts = c.s, lines = c.l.map(function (l) { var a = pts[l[0]], b = pts[l[1]]; return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>'; }).join('');
      return '<div class="skycard' + (got ? '' : ' unk') + '"><svg viewBox="0 0 90 66">' + (got ? lines : '') + pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2"/>'; }).join('') + '</svg><b>' + (got ? esc(c.ko) : '???') + '</b>' + (got ? '<small>' + esc(c.fact) + '</small>' : '') + '</div>';
    }).join('') + '</div><p class="hint">맑은 밤에 마을 오른쪽 🔭 단추를 눌러 별자리를 찾아요. 하룻밤에 한 번 볼 수 있어요.</p><button class="btn primary wide" data-close>닫기</button>', { page: true });
  };

  // ==================== 마을 오른쪽 단추 ====================
  M.sideExtra = function () {
    if (away()) return '';
    setTimeout(function () { if (Date.now() - checkT > 20000) { checkT = Date.now(); M.titleCheck(); } if (editing) paintBar(); }, 800);
    var sn = SN(), snowy = M.weather && M.weather() === 'snow';
    return '<button class="wsb" data-dcopen aria-label="마을 꾸미기">🪑</button><button class="wsb" data-ttopen aria-label="칭호">🏅</button>' +
      (weekReady() ? '<button class="wsb chip wg" data-wgopen><img src="img/w/ev-gift.png" alt=""><span>주간 목표 선물</span></button>' : '') +
      ((sn.balls || 0) >= 3 || (snowy && sn.balls) ? '<button class="wsb chip sn" data-snow><img src="img/w/ev-snowman.png" alt=""><span>눈사람 ' + Math.min(3, sn.balls || 0) + '/3</span></button>' : '') +
      (skyReady() ? '<button class="wsb chip sky" data-sky><img src="img/w/dc-telescope.png" alt=""><span>별자리 관찰</span></button>' : '');
  };
  function refreshSide() { var h = document.querySelector('.village.world'); if (h && M.villageSide) M.villageSide(h); }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.closest('[data-dcopen]')) { M.decoShop(); return; }
    if (t.closest('[data-ttopen]')) { M.titleSheet(); return; }
    if (t.closest('[data-wgopen]')) { M.Social.open(); return; }
    var wc = t.closest('[data-wgclaim]'); if (wc) { weekClaim(wc); return; }
    if (t.closest('[data-snow]')) { snowMake(); return; }
    if (t.closest('[data-sky]')) { M.skyOpen(); return; }
    var p = t.closest('[data-dcpick]'); if (p) { picking = p.dataset.dcpick; if (M.World && M.World.ghostNear) M.World.ghostNear(picking); paintBar(); return; }
    var mv = t.closest('[data-dcmv]'); if (mv && M.World) { var q = mv.dataset.dcmv.split(','); M.World.ghostMove(+q[0], +q[1]); M.sfx && M.sfx('tap'); return; }
    if (t.closest('[data-dcput]') && M.World) { M.World.ghostPlace(); paintBar(); return; }
    if (t.closest('[data-dcx]') && M.World) { M.World.ghostClear(); paintBar(); return; }
    var md = t.closest('[data-dcmode]'); if (md) { setMode(md.dataset.dcmode); M.sfx && M.sfx('tap'); return; }
    var sz = t.closest('[data-dcsize]'); if (sz && M.World) { M.World.ghostScale(+sz.dataset.dcsize); paintBar(); return; }
    if (t.closest('[data-dcbox]') && M.World) { var sl = M.World.sel(); if (sl && sl.d) { M.World.ghostClear(); M.decoTake(sl.d); } return; }
    if (t.closest('[data-dchome]') && M.World) { M.World.moveHome(); paintBar(); return; }
    if (t.closest('[data-dcauto]')) { var la = LAY(); if (la.na) delete la.na; else la.na = 1; M.save(); if (M.World) M.World.relayout(); paintBar(); return; }
    if (t.closest('[data-dcpathreset]')) { M.confirm('손댄 길 되돌리기', '직접 깔거나 걷어 낸 길을 모두 처음처럼 되돌릴까요? 옮긴 건물 자리는 그대로예요.', '되돌리기', function () { LAY().pa = {}; M.save(); if (M.World) M.World.relayout(); paintBar(); }); return; }
    if (t.closest('[data-dcshop]')) { M.decoShop(); return; }
    if (t.closest('[data-dcend]')) { endEdit(); return; }
  });
  M.v2Test = { SKY: SKY, TITLES: TITLES, weekState: weekState, endEdit: endEdit };
})();
