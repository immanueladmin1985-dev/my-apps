// 펫: 마을에서 토끼 뒤를 따라다니는 작은 친구. 별 3개 레슨으로 알을 받고, 레슨을 더 하면 알이 깨어난다
// 하나만 데리고 다니고, 데리고 다니는 펫이 작은 버프를 준다
(function () {
  var M = window.M, esc = M.esc;
  var KIND = { fly: { name: '날기', em: '🪽' }, walk: { name: '걷기', em: '🐾' }, crawl: { name: '기기', em: '🐚' } };
  var PALS = [
    { id: 'butterfly', name: '나비', kind: 'fly', em: '🦋', perk: 'water', pct: 3, desc: '레슨 물방울 +3%' },
    { id: 'bee', name: '꿀벌', kind: 'fly', em: '🐝', perk: 'order', pct: 3, desc: '정원 주문 코인 +3%' },
    { id: 'ladybug', name: '무당벌레', kind: 'fly', em: '🐞', perk: 'luck', pct: 1, desc: '생산기 행운 +1%p' },
    { id: 'firefly', name: '반딧불이', kind: 'fly', em: '✨', perk: 'perfect', pct: 5, desc: '별 3개 레슨 물방울 +5%' },
    { id: 'mouse', name: '생쥐', kind: 'walk', em: '🐭', perk: 'coin', pct: 5, desc: '레슨 코인 +5%' },
    { id: 'guinea', name: '기니피그', kind: 'walk', em: '🐹', perk: 'pot', pct: 5, desc: '화분이 5% 빨리 자라요' },
    { id: 'frog', name: '개구리', kind: 'walk', em: '🐸', perk: 'review', pct: 5, desc: '복습 레슨 물방울 +5%' },
    { id: 'meerkat', name: '미어캣', kind: 'walk', em: '🦡', perk: 'craft', pct: 5, desc: '작업대가 5% 빨리 만들어요' },
    { id: 'snail', name: '달팽이', kind: 'crawl', em: '🐌', perk: 'sell', pct: 5, desc: '정원 물건 팔 때 코인 +5%' },
    { id: 'caterpillar', name: '애벌레', kind: 'crawl', em: '🐛', perk: 'exp', pct: 5, desc: '토끼 경험치 +5%' },
    { id: 'crab', name: '꽃게', kind: 'crawl', em: '🦀', perk: 'fruit', pct: 5, desc: '화분 열매 팔 때 코인 +5%' },
    { id: 'gecko', name: '아기 도마뱀', kind: 'crawl', em: '🦎', perk: 'oxp', pct: 5, desc: '정원 주문 경험치 +5%' }
  ];
  // 그림이 있는 펫 (없는 펫은 이모지로 보여 준다)
  var PAL_IMG = {}, EGG_IMG = true;
  PALS.forEach(function (p) { PAL_IMG[p.id] = true; });
  var EGG_PRICE = 120, EGG_MAX = 3, HATCH = 3, PERFECT_FOR_EGG = 10;
  var BY = {}; PALS.forEach(function (p) { BY[p.id] = p; });
  M.PALS = PALS;

  function S() {
    var P = M.P; P.pals = P.pals || { own: {}, eq: '', eggs: [], p3: 0, buy: '', fresh: '' };
    return P.pals;
  }
  function owned() { var s = S(); return PALS.filter(function (p) { return s.own[p.id]; }); }
  M.palPerk = function (type) { if (!M.P) return 0; var p = BY[S().eq]; return p && p.perk === type ? p.pct : 0; };
  M.palNow = function () { if (!M.P || !M.P.started) return null; var p = BY[S().eq]; return p ? { id: p.id, kind: p.kind, em: p.em, img: !!PAL_IMG[p.id] } : null; };

  function face(p, view, cls) {
    if (PAL_IMG[p.id]) return '<img class="palimg ' + (cls || '') + '" src="img/w/pet-' + p.id + '-' + (view || 'front') + '.png" alt="' + esc(p.name) + '">';
    return '<span class="palem ' + (cls || '') + '">' + p.em + '</span>';
  }
  function eggFace(k, cls) {
    if (EGG_IMG) return '<img class="palimg ' + (cls || '') + '" src="img/w/pet-egg-' + k + '.png" alt="">';
    return '<span class="palegg ' + k + ' ' + (cls || '') + '">🥚</span>';
  }
  function pickFor(kind) {
    var s = S(), pool = PALS.filter(function (p) { return p.kind === kind && !s.own[p.id]; });
    if (!pool.length) pool = PALS.filter(function (p) { return !s.own[p.id]; });
    return pool.length ? M.pick(pool) : null;
  }
  function randKind() { return M.pick(['fly', 'walk', 'crawl']); }

  // 레슨이 끝날 때: 별 3개를 세어 알을 주고, 가진 알을 한 칸 키운다
  M.palLesson = function (stars) {
    var s = S(), got = null, hatched = null;
    if (s.eggs.length) {
      var e = s.eggs[0]; e.n = (e.n || 0) + 1;
      if (e.n >= HATCH) { s.eggs.shift(); hatched = hatch(e.k); }
    }
    if (stars === 3) {
      s.p3 = Math.min(PERFECT_FOR_EGG, (s.p3 || 0) + 1);
      if (s.p3 >= PERFECT_FOR_EGG && s.eggs.length < EGG_MAX && owned().length + s.eggs.length < PALS.length) { s.p3 = 0; got = { k: randKind(), n: 0 }; s.eggs.push(got); }
    }
    M.save();
    if (hatched && M.queuePopup) M.queuePopup(function () { return hatchModal(hatched); });
    if (got && M.queuePopup) M.queuePopup(function () {
      return M.modal('<div class="center palpop">' + eggFace(got.k, 'big') + '<h3>펫 알을 받았어요!</h3><p>별 3개 레슨을 ' + PERFECT_FOR_EGG + '번 해서 <b>' + KIND[got.k].name + ' 알</b>이 생겼어요.<br>레슨을 ' + HATCH + '번 더 하면 깨어나요.</p><button class="btn primary wide" data-close>좋아요</button></div>');
    });
  };
  function hatch(kind) {
    var s = S(), p = pickFor(kind);
    if (!p) { M.give({ coins: 300 }); return { none: true }; }
    s.own[p.id] = 1; s.fresh = p.id;
    var auto = !s.eq; if (auto) s.eq = p.id;
    M.save();
    return { p: p, auto: auto };
  }
  function hatchModal(h) {
    if (h.none) return M.modal('<div class="center palpop"><div class="tbig">🎉</div><h3>펫을 모두 모았어요!</h3><p>알 대신 ' + M.rewardHtml({ coins: 300 }) + '을 받았어요.</p><button class="btn primary wide" data-close>좋아요</button></div>');
    var p = h.p;
    M.sfx('win'); M.buzz([30, 40, 60]);
    var d = M.modal('<div class="center palpop">' + face(p, 'happy', 'big hop') + '<h3>' + esc(M.j(p.name, '이', '가')) + ' 깨어났어요!</h3><p class="palkind">' + KIND[p.kind].em + ' ' + KIND[p.kind].name + ' 펫 · ' + p.desc + '</p>' +
      (h.auto ? '<p class="hint">지금부터 마을에서 토끼 뒤를 따라다녀요.</p><button class="btn primary wide" data-close>좋아요</button>' :
        '<div class="row2"><button class="btn ghost" data-close>나중에</button><button class="btn primary" data-paleq="' + p.id + '">데리고 다니기</button></div>') + '</div>');
    return d;
  }
  function equip(id) {
    var s = S(), p = BY[id]; if (!p || !s.own[id]) return;
    s.eq = s.eq === id ? '' : id; M.save(); M.sfx('pop');
    M.toast(s.eq ? p.em + ' ' + M.j(p.name, '이', '가') + ' 따라다녀요 · ' + p.desc : p.em + ' ' + M.j(p.name, '을', '를') + ' 집에 두었어요');
  }

  function buyEgg(kind) {
    var s = S(), P = M.P;
    if (s.buy === M.today()) { M.toast('펫 알은 하루에 하나만 살 수 있어요'); return false; }
    if (s.eggs.length >= EGG_MAX) { M.toast('알은 ' + EGG_MAX + '개까지 가질 수 있어요. 레슨을 해서 먼저 깨워 주세요'); return false; }
    if (owned().length + s.eggs.length >= PALS.length) { M.toast('모을 펫이 더 없어요'); return false; }
    if (P.fp < EGG_PRICE) { M.toast('꽃 포인트가 ' + (EGG_PRICE - P.fp) + '점 부족해요'); return false; }
    if (!M.spend('fp', EGG_PRICE)) return false;
    s.buy = M.today(); s.eggs.push({ k: kind, n: 0 }); M.save(); M.sfx('win'); if (M.paintTop) M.paintTop();
    M.toast('🥚 ' + KIND[kind].name + ' 알을 샀어요! 레슨을 ' + HATCH + '번 하면 깨어나요');
    return true;
  }
  function eggBuySheet(after) {
    var s = S(), left = PALS.length - owned().length;
    var d = M.modal('<h3>🥚 펫 알 사기</h3><p class="hint">어떤 펫이 나올지는 알이 깨어날 때 알 수 있어요. 레슨을 ' + HATCH + '번 하면 깨어나요.</p><div class="paleggs3">' + Object.keys(KIND).map(function (k) {
      var n = PALS.filter(function (p) { return p.kind === k && !s.own[p.id]; }).length;
      return '<button class="palbuy" data-eggk="' + k + '"' + (n ? '' : ' disabled') + '>' + eggFace(k) + '<b>' + KIND[k].name + ' 알</b><small>' + (n ? '아직 못 만난 펫 ' + n + '마리' : '모두 만났어요') + '</small></button>';
    }).join('') + '</div><p class="palprice"><img class="inl" src="img/flower-point.png" alt="">' + EGG_PRICE + '점 · 하루 한 번 · 내 꽃 포인트 ' + M.fmt(M.P.fp) + '</p><button class="btn ghost wide" data-close>닫기</button>');
    if (!left) d.querySelector('.hint').textContent = '펫을 모두 모았어요!';
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-eggk]'); if (!b || b.disabled) return;
      if (buyEgg(b.dataset.eggk)) { d.close(); if (after) after(); }
    });
  }

  M.palSheet = function () {
    var s = S(); s.fresh = ''; M.save();
    var cur = BY[s.eq], have = owned().length;
    var h = '<h3>🐾 내 펫 <small class="palcount">' + have + ' / ' + PALS.length + '</small></h3>' +
      '<div class="palnow">' + (cur ? face(cur, 'front', 'mid') + '<div><b>' + esc(cur.name) + '</b> <small>데리고 다니는 중</small><small class="palperk">' + cur.desc + '</small></div>' : '<span class="palem mid dim2">🐾</span><div><b>데리고 다니는 펫이 없어요</b><small>아래에서 펫을 눌러 골라 주세요</small></div>') + '</div>';
    h += '<div class="paleggs">' + (s.eggs.length ? s.eggs.map(function (e, i) {
      return '<div class="paleggrow">' + eggFace(e.k) + '<div><b>' + KIND[e.k].name + ' 알</b><div class="mbar"><i style="width:' + Math.round((i ? 0 : e.n || 0) / HATCH * 100) + '%"></i></div><small>' + (i ? '앞의 알이 깨어나면 자라요' : '레슨 ' + (HATCH - (e.n || 0)) + '번 더 하면 깨어나요') + '</small></div></div>';
    }).join('') : '<p class="hint">가진 알이 없어요.</p>') +
      '<div class="palnext"><small>⭐ 별 3개 레슨 ' + (s.p3 || 0) + ' / ' + PERFECT_FOR_EGG + ' · 다 채우면 알 하나</small><div class="mbar"><i style="width:' + Math.round((s.p3 || 0) / PERFECT_FOR_EGG * 100) + '%"></i></div></div>' +
      '<button class="btn wide" id="palBuy"' + (s.buy === M.today() ? ' disabled' : '') + '>🥚 펫 알 사기 <img class="inl" src="img/flower-point.png" alt="">' + EGG_PRICE + (s.buy === M.today() ? ' · 내일 다시' : '') + '</button></div>';
    h += '<div class="palgrid">' + PALS.map(function (p) {
      var own = s.own[p.id];
      return '<button class="palcard' + (own ? '' : ' lock') + (s.eq === p.id ? ' on' : '') + '"' + (own ? ' data-paleq="' + p.id + '"' : '') + '>' + (own ? face(p) : '<span class="palem q">?</span>') + '<b>' + (own ? esc(p.name) : KIND[p.kind].name + ' 펫') + '</b><small>' + p.desc + '</small>' + (s.eq === p.id ? '<i class="paltag">함께</i>' : '') + '</button>';
    }).join('') + '</div><button class="btn ghost wide" data-close>닫기</button>';
    var d = M.modal(h);
    d.classList.add('palsheet');
    d.addEventListener('click', function (e) {
      if (e.target.closest('#palBuy')) { eggBuySheet(function () { d.close(); M.palSheet(); }); return; }
      var b = e.target.closest('[data-paleq]'); if (!b) return;
      equip(b.dataset.paleq); d.close(); M.palSheet();
    });
    return d;
  };
  M.palHot = function () { return M.P && M.P.pals ? (M.P.pals.fresh ? 1 : 0) : 0; };
  M.palShopHtml = function () {
    var s = S(), today = s.buy === M.today();
    return '<h3 class="sec">🐾 펫 <small>마을에서 따라다녀요</small></h3><div class="list"><div class="reward bstrow"><span class="re">' + (EGG_IMG ? '<img class="palimg" src="img/w/pet-egg-hatch.png" alt="">' : '🥚') + '</span><div class="rn"><b>펫 알</b> <small class="bmin">하루 한 번</small><small>레슨 ' + HATCH + '번이면 깨어나요 · 내 펫 ' + owned().length + '/' + PALS.length + '</small></div>' +
      (today ? '<span class="bst">내일 다시</span>' : '<button class="btn ' + (M.P.fp >= EGG_PRICE ? 'primary' : 'ghost') + '" data-palegg><img src="img/flower-point.png" alt="">' + EGG_PRICE + '</button>') + '</div>' +
      '<button class="btn ghost wide" data-palopen>🐾 내 펫 보기</button></div>';
  };
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var q = e.target.closest('.palpop [data-paleq]');
    if (q) { equip(q.dataset.paleq); var sh = q.closest('.sheet'); if (sh && sh.close) sh.close(); return; }
    if (e.target.closest('#shopView [data-palegg]')) { eggBuySheet(function () { var r = M.$('shopView'); if (r && M.renderShop) M.renderShop(r); }); return; }
    if (e.target.closest('#shopView [data-palopen]') || e.target.closest('#hPal')) M.palSheet();
  });
  M.palTest = { S: S, hatch: hatch, BY: BY };   // 자동 점검용
})();
