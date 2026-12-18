// 꽃 포인트로 사는 버프: 정해진 시간 동안 작업대·화분·토끼 성장을 빠르게 한다. 버프마다 하루 한 번만 살 수 있다
(function () {
  var M = window.M;
  var MIN = 60000;
  var BOOSTS = [
    { k: 'craft2', em: '⚒️', name: '작업대 두 배', desc: '정원 작업대가 두 배 빨리 만들어요', min: 60, price: 30 },
    { k: 'pot2', em: '🌱', name: '화분 두 배', desc: '화분에 심은 씨앗이 두 배 빨리 자라요', min: 180, price: 20 },
    { k: 'exp2', em: '🐰', name: '토끼 경험치 두 배', desc: '토끼가 받는 경험치가 두 배가 돼요', min: 60, price: 20 }
  ];
  var BY = {};
  BOOSTS.forEach(function (b) { BY[b.k] = b; if (M.BUFF) M.BUFF[b.k] = { em: b.em, name: b.name, desc: b.desc }; });
  M.BOOSTS = BOOSTS;

  function ends() { M.P.buffs = M.P.buffs || {}; return M.P.buffs; }
  function day() { var d = M.P.boostDay; if (!d || d.d !== M.today()) d = M.P.boostDay = { d: M.today(), got: {} }; return d; }
  // 버프가 켜진 시간 [시작, 끝]. 하루 한 번만 사므로 끝에서 길이를 빼면 시작이다
  function win(k) { var e = ends()[k] || 0, b = BY[k]; return e && b ? { s: e - b.min * MIN, e: e } : null; }
  // a~b 사이에 버프가 켜져 있던 시간(ms)
  M.boostSpan = function (k, a, b) { var w = win(k); if (!w || b <= a) return 0; return Math.max(0, Math.min(b, w.e) - Math.max(a, w.s)); };
  // 지금부터 need 만큼(보통 속도 기준) 진행하는 데 실제로 걸리는 시간. mul 은 펫 같은 작은 속도 보너스
  M.boostRealMs = function (k, need, mul, now) {
    now = now || Date.now(); mul = mul || 1;
    var w = win(k), B = w && w.e > now ? w.e - Math.max(now, w.s) : 0, fast = 2 * mul;
    if (need <= 0) return 0;
    if (need <= fast * B) return need / fast;
    return B + (need - fast * B) / mul;
  };
  M.boostOn = function (k) { return M.buffOn ? M.buffOn(k) : false; };

  function leftTxt(ms) { var m = Math.max(1, Math.ceil(ms / MIN)), h = Math.floor(m / 60); return h ? h + '시간' + (m % 60 ? ' ' + (m % 60) + '분' : '') : m + '분'; }
  M.boostShopHtml = function () {
    var P = M.P, got = day().got;
    return '<h3 class="sec">⚡ 버프 <small>꽃 포인트 · 하루 한 번씩</small></h3><div class="list">' + BOOSTS.map(function (b) {
      var left = M.buffLeft ? M.buffLeft(b.k) : 0, ok = P.fp >= b.price, btn;
      if (left > 0) btn = '<span class="bst on">' + leftTxt(left) + ' 남음</span>';
      else if (got[b.k]) btn = '<span class="bst">내일 다시</span>';
      else btn = '<button class="btn ' + (ok ? 'primary' : 'ghost') + '" data-boost="' + b.k + '"><img src="img/flower-point.png" alt="">' + b.price + '</button>';
      return '<div class="reward bstrow' + (left > 0 ? ' ok' : '') + '"><span class="re">' + b.em + '</span><div class="rn"><b>' + b.name + '</b> <small class="bmin">' + leftTxt(b.min * MIN) + '</small><small>' + b.desc + '</small></div>' + btn + '</div>';
    }).join('') + '</div>';
  };
  function buy(k) {
    var b = BY[k], d = day(), P = M.P; if (!b) return;
    if (d.got[k]) { M.toast('오늘은 이미 샀어요. 내일 다시 살 수 있어요'); return; }
    if (P.fp < b.price) { M.toast('꽃 포인트가 ' + (b.price - P.fp) + '점 부족해요'); return; }
    M.confirm(b.em + ' ' + b.name, '<img class="inl" src="img/flower-point.png" alt="">' + b.price + '점으로 ' + leftTxt(b.min * MIN) + ' 동안 켤까요?<br>' + b.desc + '.', '켜기', function () {
      if (d.got[k] || !M.spend('fp', b.price)) return;
      var now = Date.now();
      if (k === 'craft2' && M.gardenBoostSlots) M.gardenBoostSlots(function () { ends()[k] = now + b.min * MIN; });
      else ends()[k] = now + b.min * MIN;
      d.got[k] = 1; M.save(); M.sfx('win'); if (M.paintTop) M.paintTop();
      M.toast(b.em + ' ' + b.name + ' 켜졌어요! ' + leftTxt(b.min * MIN) + ' 동안');
      var r = M.$('shopView'); if (r && M.renderShop) M.renderShop(r);
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#shopView [data-boost]'); if (!t) return;
    buy(t.dataset.boost);
  });
})();
