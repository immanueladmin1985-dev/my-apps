// 곤충 배틀 (말씨정원). 마을의 곤충 경기장에서 주민 리그와 친구가 등록한 곤충과 겨룬다.
// 매 턴 기술 셋 중 하나를 고른다: 들이받기 > 붙잡기 > 날아오르기 > 들이받기 (가위바위보).
// 위아래로 움직이는 힘 막대가 가운데(★)에 있을 때 누르면 더 세게 들어간다. 기술 이름은 배우는 말로 나온다.
// 곤충마다 특성(격투·비행·물·땅속…)에 맞는 필살기가 하나씩 있다. 게이지는 턴마다, 그리고 맞을수록 차고, 약한 곤충일수록 빨리 찬다.
(function () {
  var M = window.M, esc = M.esc, $ = function (id) { return document.getElementById(id); };
  var MOVES = [
    { id: 'ram', em: '💥', ko: '들이받기', ja: ['たいあたり', 'たいあたり'], en: ['Tackle', ''], zh: ['冲撞', 'chōngzhuàng'], beats: 'grab' },
    { id: 'grab', em: '🦀', ko: '붙잡기', ja: ['つかむ', 'つかむ'], en: ['Grab', ''], zh: ['抓住', 'zhuāzhù'], beats: 'fly' },
    { id: 'fly', em: '🌪️', ko: '날아오르기', ja: ['とびあがる', 'とびあがる'], en: ['Fly up', ''], zh: ['飞起', 'fēiqǐ'], beats: 'ram' }
  ];
  // 곤충 종류마다 잘하는 기술 (그 기술이 30% 세다)
  var POWER = /beetle|stag|longhorn|chafer|jewel|dung|divingbeetle/, FLYER = /bf|butterfly|monarch|whitebf|swallowtail|peacock|moth|dragonfly|redfly|damselfly|bee|cicada|higurashi|firefly/;
  function style(id) { return POWER.test(id) ? 'ram' : FLYER.test(id) ? 'fly' : 'grab'; }

  // ---------- 특성과 필살기 ----------
  // mult: 피해 배수, unblock: 막기·피하기 무시, dodge: 이번 턴(또는 n턴) 공격 피하기, shield: [턴, 받는 피해 비율], heal: 최대 체력 비율 회복,
  // blind: 상대가 n턴 동안 자주 빗맞힘, weak: [턴, 상대 힘 비율], poison: n턴 동안 독, stun: 상대의 이번 턴 행동 막기, counter: 받은 공격을 몇 배로 돌려주기
  var SPECIAL = {
    horn: { trait: '🦏 격투', name: '뿔 던지기', em: '💥', mult: 2.4, unblock: 1, desc: '막기·피하기를 뚫는 큰 한 방' },
    armor: { trait: '🛡️ 단단한 몸', name: '단단한 등껍질', em: '🛡️', mult: 0.8, shield: [2, 0.3], desc: '2턴 동안 받는 피해를 70% 줄여요' },
    shell: { trait: '🐚 껍데기', name: '껍데기 숨기', em: '🐚', mult: 0, heal: 0.3, shield: [1, 0.2], desc: '체력 30% 회복하고 한 턴 숨어요' },
    powder: { trait: '🦋 날개', name: '날개 가루', em: '✨', mult: 0.7, blind: 2, desc: '상대가 2턴 동안 자주 빗맞혀요' },
    dive: { trait: '🪽 비행', name: '급강하', em: '🌪️', mult: 2.0, dodge: 1, desc: '상대 공격을 피하며 내려꽂아요' },
    burrow: { trait: '🕳️ 땅속', name: '땅굴 기습', em: '🕳️', mult: 2.0, dodge: 1, desc: '땅속으로 숨었다가 튀어나와요' },
    sting: { trait: '🐝 독침', name: '독침', em: '☠️', mult: 1.1, poison: 3, desc: '3턴 동안 독으로 체력이 줄어요' },
    web: { trait: '🕸️ 거미줄', name: '거미줄 묶기', em: '🕸️', mult: 0.6, weak: [3, 0.4], desc: '3턴 동안 상대 힘을 크게 묶어요' },
    water: { trait: '💧 물', name: '물보라', em: '💧', mult: 0.6, heal: 0.25, blind: 1, desc: '체력 25% 회복, 상대 눈을 가려요' },
    counter: { trait: '🗡️ 사냥꾼', name: '낫 반격', em: '🗡️', mult: 0.5, counter: 1.8, desc: '이번 턴 공격을 받아쳐 1.8배로 돌려줘요' },
    camo: { trait: '🌿 위장', name: '나뭇가지 위장', em: '🌿', mult: 0.5, dodge: 2, desc: '2턴 동안 공격을 피해요' },
    sound: { trait: '🎵 소리', name: '울음소리', em: '🎵', mult: 0.6, weak: [3, 0.6], desc: '3턴 동안 상대 힘이 약해져요' },
    smell: { trait: '💨 냄새', name: '고약한 냄새', em: '💨', mult: 0.6, weak: [3, 0.6], desc: '3턴 동안 상대 힘이 약해져요' },
    kick: { trait: '🦵 점프', name: '뒷다리 차기', em: '🦵', mult: 2.2, desc: '힘껏 뛰어올라 차요' },
    flash: { trait: '💡 빛', name: '섬광', em: '💡', mult: 0.8, stun: 1, desc: '번쩍! 상대가 이번 턴에 아무것도 못 해요' }
  };
  var TRAIT = {
    beetle: 'horn', stag: 'horn', goldstag: 'horn', longhorn: 'armor', chafer: 'armor', jewel: 'armor', snail: 'shell',
    yellowbf: 'powder', bluebf: 'powder', monarch: 'powder', whitebf: 'powder', swallowtail: 'powder', peacock: 'powder', rainbowbf: 'powder', moth: 'powder',
    dragonfly: 'dive', redfly: 'dive', damselfly: 'dive', ant: 'burrow', dung: 'burrow', bee: 'sting', spider: 'web',
    strider: 'water', divingbeetle: 'water', waterbug: 'water', mantis: 'counter', stick: 'camo',
    cicada: 'sound', higurashi: 'sound', cricket: 'sound', katydid: 'sound', grasshopper: 'kick', ricegrass: 'kick', firefly: 'flash', ladybug: 'smell'
  };
  // 필살기 아이콘 그림 (img/ui/sp-<종류>.png)
  Object.keys(SPECIAL).forEach(function (k) { SPECIAL[k].ic = M.ic('sp-' + k, 'spic'); });
  function kindOf(id) { return TRAIT[String(id).replace(/^bug-/, '')] || 'kick'; }
  M.bugSpecial = function (id) { return SPECIAL[kindOf(id)]; };

  function B() { var b = M.P.bugBattle = M.P.bugBattle || { rank: 0, lv: {}, day: '', won: {} }; if (b.day !== M.today()) { b.day = M.today(); b.won = {}; b.fwon = {}; } b.fwon = b.fwon || {}; return b; }
  function item(id) { return M.GATHER.ITEMS[id]; }
  // 그림이 오른쪽을 보는 곤충 (나머지는 머리가 왼쪽)
  var RIGHT = { 'bug-cricket': 1 };
  function rf(id) { return RIGHT[id] ? ' rf' : ''; }
  M.bugFacesRight = function (id) { return !!RIGHT[id]; };
  function stats(id, lv) {
    var it = item(id), n = M.rarity(it.price).n; lv = lv || 1;
    return { hp: 100 + n * 32 + lv * 9, atk: 7 + n * 3 + lv * 1.5, style: style(id), n: n, lv: lv, kind: kindOf(id) };
  }
  M.bugStats = stats;
  // 리그: 아래부터 차례로 이기면 다음 상대가 열린다
  var LEAGUE = [
    { cust: 'chick', bug: 'ladybug', lv: 1 }, { cust: 'squirrel', bug: 'bug-grasshopper', lv: 2 }, { cust: 'hedgehog', bug: 'bug-mantis', lv: 3 },
    { cust: 'hamster', bug: 'cicada', lv: 4 }, { cust: 'fox', bug: 'bug-longhorn', lv: 5 }, { cust: 'cat', bug: 'dragonfly', lv: 6 },
    { cust: 'bear', bug: 'beetle', lv: 7 }, { cust: 'owl', bug: 'bug-jewel', lv: 8 }, { cust: 'lion', bug: 'stag', lv: 10 }, { cust: 'monkey', bug: 'bug-goldstag', lv: 12 }
  ];
  // 주간 보스: 챔피언이 된 뒤 열린다. 주마다(월요일 시작) 리그에 없는 값비싼 곤충 8가지 중 하나와 주민이 바뀌고, 이길수록 다음 주 보스가 세진다
  function bossOpp() {
    var b = B(), ws = M.weekStart(M.today()), p = ws.split('-'), n = Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 604800000);
    var IT = M.GATHER.ITEMS, pool = Object.keys(IT).filter(function (k) { return IT[k].cat === 'bug' && !LEAGUE.some(function (o) { return o.bug === k; }); }).sort(function (a, c) { return (IT[c].price - IT[a].price) || (a < c ? -1 : 1); }).slice(0, 8);
    if (!pool.length) pool = ['stag'];
    var bb = b.boss = b.boss && b.boss.ws === ws ? b.boss : { ws: ws, won: 0, wins: (b.boss && b.boss.wins) || 0 };
    return { cust: ['lion', 'owl', 'bear', 'monkey', 'fox', 'cat'][n % 6], bug: pool[(Math.imul(n, 2654435761) >>> 0) % pool.length], lv: Math.min(20, 14 + 2 * bb.wins), won: bb.won };
  }
  M.bugBoss = bossOpp;
  if (window.NE) MOVES.forEach(function (m, i) { m.ne = window.NE.moves[i]; });
  function mvName(m) { var L = M.P.lang, v = m[L] || m.en; if (L === 'kor' || L === 'math') return { t: m.ko, r: '' }; if (L === 'ken') v = m.en; return { t: v[0], r: L === 'en' || L === 'ken' ? '' : v[1] }; }
  function sayLang() { return M.P.lang === 'ken' ? 'en' : M.P.lang; }
  function bugName(id) { var it = item(id), L = M.P.lang; if (L === 'kor' || L === 'math' || (L === 'ne' && !it.ne)) return it.ko; var v = it[L === 'ken' ? 'en' : L] || it.en; return v[0]; }
  function myBugs() { var bag = (M.P.gather && M.P.gather.bag) || {}; return Object.keys(bag).filter(function (k) { return bag[k] > 0 && item(k) && item(k).cat === 'bug'; }); }

  // ---------- 한 턴 계산 (직접 싸우기와 자동 대결이 같이 쓴다) ----------
  // side: { id, s, hp, g(게이지 0~100), st:{ shield:[턴,비율], blind, weak:[턴,비율], poison, dodge } }
  function side(id, s) { return { id: id, s: s, hp: s.hp, g: 0, st: {} }; }
  function gaugeGain(x, taken) { return (16 + taken / x.s.hp * 120) * (1 + Math.max(0, 4 - x.s.n) * 0.22); }   // 약한 곤충(별이 적을수록)이 빨리 찬다
  function resolve(A, Bs, mA, mB, powA, powB) {
    var spA = mA === 'sp' ? SPECIAL[A.s.kind] : null, spB = mB === 'sp' ? SPECIAL[Bs.s.kind] : null, log = { a: {}, b: {} };
    if (spA) A.g = 0; if (spB) Bs.g = 0;
    var mvA = spA ? null : MOVES.filter(function (m) { return m.id === mA; })[0], mvB = spB ? null : MOVES.filter(function (m) { return m.id === mB; })[0];
    var win = mvA && mvB ? (mvA.beats === mvB.id ? 1 : mvB.beats === mvA.id ? -1 : 0) : null;
    // 섬광: 상대의 이번 턴 행동을 막는다
    var stunA = spB && spB.stun, stunB = spA && spA.stun;
    function base(x, mv, sp, w, pow, foe) {
      var atk = x.s.atk * (x.st.weak && x.st.weak[0] > 0 ? x.st.weak[1] : 1), pm = pow == null ? 1 : (function () { var acc = 1 - Math.abs(pow - 0.5) * 2; return acc > 0.8 ? 1.5 : acc > 0.5 ? 1.15 : 0.9; })();
      if (sp) return Math.round(atk * sp.mult * pm);
      if (foe) return Math.round(atk * (mv.id === x.s.style ? 1.3 : 1) * pm);   // 상대가 필살기를 쓰면 가위바위보 없이 보통 공격
      return Math.round(atk * (mv.id === x.s.style ? 1.3 : 1) * pm * (w === 1 ? 1.6 : w === 0 ? 0.5 : 0));
    }
    var dA = stunA ? 0 : base(A, mvA, spA, win, powA, !!spB && !spA), dB = stunB ? 0 : base(Bs, mvB, spB, win === null ? null : -win, powB, !!spA && !spB);
    // 받는 쪽 효과: 피하기·막기·빗맞힘·반격
    function land(att, def, d, attSp, defSp, L) {
      if (!d) return 0;
      if (!(attSp && attSp.unblock)) {
        if ((defSp && defSp.dodge) || (def.st.dodge > 0)) { L.dodge = 1; return 0; }
        if (att.st.blind > 0 && Math.random() < 0.65) { L.miss = 1; return 0; }
        if (defSp && defSp.counter) { L.counter = Math.round(d * defSp.counter); return 0; }
        if (def.st.shield && def.st.shield[0] > 0) d = Math.round(d * def.st.shield[1]);
        if (defSp && defSp.shield) d = Math.round(d * defSp.shield[1]);
      }
      return d;
    }
    var hitB = land(A, Bs, dA, spA, spB, log.b), hitA = land(Bs, A, dB, spB, spA, log.a);
    if (log.b.counter) hitA += log.b.counter;   // B 가 받아쳤다 → A 가 맞는다
    if (log.a.counter) hitB += log.a.counter;
    A.hp -= hitA; Bs.hp -= hitB;
    // 필살기 효과 남기기
    function after(x, foe, sp) {
      if (!sp) return;
      if (sp.heal) x.hp = Math.min(x.s.hp, x.hp + Math.round(x.s.hp * sp.heal));
      if (sp.shield) x.st.shield = [sp.shield[0], sp.shield[1]];
      if (sp.dodge > 1) x.st.dodge = sp.dodge;
      if (sp.blind) foe.st.blind = sp.blind;
      if (sp.weak) foe.st.weak = [sp.weak[0], sp.weak[1]];
      if (sp.poison) foe.st.poison = sp.poison;
    }
    after(A, Bs, spA); after(Bs, A, spB);
    // 독
    [A, Bs].forEach(function (x) { if (x.st.poison > 0 && x.hp > 0) { var p = Math.max(2, Math.round(x.s.hp * 0.08)); x.hp -= p; (x === A ? log.a : log.b).poison = p; } });
    // 남은 턴 줄이기 (이번 턴에 건 효과는 다음 턴부터 센다)
    function tick(x, sp, foeSp) {
      var st = x.st;
      if (st.shield && !(sp && sp.shield)) st.shield[0]--;
      if (st.dodge > 0 && !(sp && sp.dodge > 1)) st.dodge--;
      if (st.blind > 0 && !(foeSp && foeSp.blind)) st.blind--;
      if (st.weak && !(foeSp && foeSp.weak)) st.weak[0]--;
      if (st.poison > 0 && !(foeSp && foeSp.poison)) st.poison--;
    }
    tick(A, spA, spB); tick(Bs, spB, spA);
    if (!spA) A.g = Math.min(100, A.g + gaugeGain(A, hitA)); if (!spB) Bs.g = Math.min(100, Bs.g + gaugeGain(Bs, hitB));
    return { win: win, hitA: hitA, hitB: hitB, spA: spA, spB: spB, mvA: mvA, mvB: mvB, stunA: stunA, stunB: stunB, log: log };
  }
  // 상대(컴퓨터)의 선택: 게이지가 차면 필살기를 노린다. 회복형은 체력이 줄었을 때 쓴다
  function ai(x, foe) {
    if (x.g >= 100) {
      var sp = SPECIAL[x.s.kind];
      if (!sp.heal || x.hp < x.s.hp * 0.6) { if (Math.random() < 0.85) return 'sp'; }
    }
    var w = MOVES.map(function (m) { return m.id === x.s.style ? 2 : 1; }), s = w[0] + w[1] + w[2], r = Math.random() * s;
    return r < w[0] ? 'ram' : r < w[0] + w[1] ? 'grab' : 'fly';
  }
  // 자동 대결: 둘 다 컴퓨터가 고른다 (친구가 등록한 곤충과 결과만 보기)
  function autoFight(aId, aLv, bId, bLv) {
    var A = side(aId, stats(aId, aLv)), Bs = side(bId, stats(bId, bLv)), lines = [], t = 0;
    while (A.hp > 0 && Bs.hp > 0 && t < 40) {
      var ma = ai(A, Bs), mb = ai(Bs, A), r = resolve(A, Bs, ma, mb, 0.3 + Math.random() * 0.4, 0.3 + Math.random() * 0.4); t++;
      if (r.spA || r.spB || t <= 2 || A.hp <= 0 || Bs.hp <= 0) lines.push(t + '턴: ' + (r.spA ? r.spA.em + ' ' + r.spA.name : r.mvA.em) + ' vs ' + (r.spB ? r.spB.em + ' ' + r.spB.name : r.mvB.em) + ' → ' + r.hitB + ' / ' + r.hitA + ' 피해');
    }
    return { win: A.hp > 0 && (Bs.hp <= 0 || A.hp / A.s.hp >= Bs.hp / Bs.s.hp), turns: t, lines: lines, a: A, b: Bs };
  }
  M.bugSim = autoFight;
  // 같이 놀기(가족·친구 실시간 곤충 배틀)도 같은 계산을 쓴다: 서버에 둔 곤충 기록 → 계산용 모습
  M.bugResolve = resolve;
  M.bugSideOf = function (rec) {
    var st = rec.st || {};
    return { id: rec.id, s: { hp: rec.max, atk: rec.atk, style: rec.style, n: rec.n || 1, lv: rec.lv || 1, kind: rec.kind || kindOf(rec.id) }, hp: rec.hp, g: rec.g || 0, st: { shield: st.shield, blind: st.blind || 0, weak: st.weak, poison: st.poison || 0, dodge: st.dodge || 0 } };
  };

  // ---------- 경기장 ----------
  var atab = 'league';
  M.bugArena = function () {
    var d = M.modal('<div class="bbhead"><img class="bbhimg" src="img/w/bb-arena.png" alt=""><h3>🪲 곤충 경기장' + (B().champ ? ' <img class="inl" src="img/w/bb-crown.png" alt="">' : '') + '</h3><p class="hint">들이받기 💥 &gt; 붙잡기 🦀 &gt; 날아오르기 🌪️ &gt; 들이받기. 막대가 ★에 있을 때 누르면 세게! 게이지가 차면 필살기를 쓸 수 있어요.</p></div>' +
      '<div class="tabs bbtabs" id="bbTabs"></div><div id="bbBody"></div><button class="btn ghost wide" data-close>나가기</button>', { page: true, cls: 'bagsheet bbhall' });
    function paint() {
      d.querySelector('#bbTabs').innerHTML = [['league', '🏆 주민 리그'], ['friend', '🧑‍🤝‍🧑 친구 곤충'], ['mine', '🪲 내 곤충·필살기']].map(function (t) { return '<button data-bt="' + t[0] + '" class="' + (atab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
      d.querySelector('#bbBody').innerHTML = atab === 'league' ? leagueHtml() : atab === 'friend' ? friendHtml() : mineHtml();
    }
    paint();
    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-bt]'); if (t) { atab = t.dataset.bt; paint(); return; }
      var o = e.target.closest('[data-opp]');
      if (o && !o.disabled) { if (!myBugs().length) { M.toast('가방에 곤충이 없어요. 마을에서 곤충을 잡아 와요!'); return; } d.close(); pickBug({ league: +o.dataset.opp }); return; }
      var bs = e.target.closest('[data-boss]');
      if (bs && !bs.disabled) { if (!myBugs().length) { M.toast('가방에 곤충이 없어요. 마을에서 곤충을 잡아 와요!'); return; } d.close(); pickBug({ boss: 1 }); return; }
      var rep = e.target.closest('[data-rep]'); if (rep) { setRep(rep.dataset.rep); paint(); return; }
      var ff = e.target.closest('[data-ffight]'); if (ff) { var fo = friendOpp(ff.dataset.ffight); if (!fo) return; if (!myBugs().length) { M.toast('가방에 곤충이 없어요'); return; } d.close(); pickBug({ friend: fo }); return; }
      var fa = e.target.closest('[data-fauto]'); if (fa) { var fo2 = friendOpp(fa.dataset.fauto); if (!fo2) return; if (!B().rep || !item(B().rep)) { M.toast('먼저 "내 곤충·필살기"에서 대표 곤충을 정해 주세요'); atab = 'mine'; paint(); return; } autoResult(fo2); return; }
    });
  };
  function leagueHtml() {
    var b = B(), mine = myBugs();
    return '<div class="list">' + LEAGUE.map(function (o, i) {
      var c = M.custOf(o.cust) || { name: o.cust }, lock = i > b.rank && !M.testMode, it = item(o.bug), sp = SPECIAL[kindOf(o.bug)];
      return '<button class="litem bbopp' + (lock ? ' lock' : '') + '" data-opp="' + i + '"' + (lock ? ' disabled' : '') + '>' + (b.rank > i || (b.champ && i === LEAGUE.length - 1) ? '<img class="bbmedal" src="img/w/' + (i >= 6 ? 'bb-trophy' : i >= 3 ? 'bb-silver' : 'bb-bronze') + '.png" alt="">' : '') + '<span class="le dishe"><img src="' + (M.custImg(o.cust) || it.img) + '" alt=""></span><span class="ln">' + (i + 1) + '단계 · ' + esc(c.name) + '<small>' + (lock ? '앞 단계를 이기면 열려요' : '🪲 ' + esc(it.ko) + ' Lv.' + o.lv + ' · ' + sp.ic + ' ' + sp.name + (b.won[i] ? ' · 오늘 이겼어요 ✔' : '')) + '</small></span><img class="bbbug" src="' + it.img + '" alt=""></button>';
    }).join('') + (function () {
      var bo = bossOpp(), c = M.custOf(bo.cust) || { name: bo.cust }, it = item(bo.bug), sp = SPECIAL[kindOf(bo.bug)], lock = !b.champ && !M.testMode;
      return '<button class="litem bbopp bbboss' + (lock ? ' lock' : '') + '" data-boss' + (lock ? ' disabled' : '') + '>' + (bo.won ? '<img class="bbmedal" src="img/w/bb-crown.png" alt="">' : '') + '<span class="le dishe"><img src="' + (M.custImg(bo.cust) || it.img) + '" alt=""></span><span class="ln">이번 주 보스 · ' + esc(c.name) + '<small>' + (lock ? '10단계 챔피언이 되면 열려요' : '🪲 ' + esc(it.ko) + ' Lv.' + bo.lv + ' · ' + sp.ic + ' ' + sp.name + (bo.won ? ' · 이번 주에 이겼어요 ✔' : ' · 이기면 코인 400') + ' · 월요일마다 바뀌어요') + '</small></span><img class="bbbug" src="' + it.img + '" alt=""></button>';
    })() + '</div>' + (mine.length ? '' : '<p class="hint center">가방에 곤충이 없어요. 마을에서 곤충을 잡아 와요!</p>');
  }
  function bugCard(k, extra) {
    var b = B(), s = stats(k, b.lv[k]), sp = SPECIAL[s.kind], mv = MOVES.filter(function (m) { return m.id === s.style; })[0];
    return '<span class="le dishe"><img src="' + item(k).img + '" alt=""></span><span class="ln">' + esc(item(k).ko) + ' <small class="rs">' + M.rarity(item(k).price).stars + '</small>' +
      '<small>Lv.' + s.lv + ' · 체력 ' + s.hp + ' · 힘 ' + Math.round(s.atk) + ' · 특기 ' + mv.em + mv.ko + '</small><small class="bbsptxt">' + sp.trait + ' · 필살기 ' + sp.ic + ' <b>' + sp.name + '</b>: ' + sp.desc + '</small>' + (extra || '') + '</span>';
  }
  function mineHtml() {
    var b = B(), mine = myBugs().sort(function (x, y) { return stats(y, b.lv[y]).hp - stats(x, b.lv[x]).hp; });
    var soc = M.Social && M.Social.active && M.Social.active();
    return '<p class="hint">대표 곤충은 친구들이 경기장에서 도전할 수 있는 내 곤충이에요.' + (soc ? '' : ' (친구 기능을 켜면 친구에게 보여요)') + ' 약한 곤충도 필살기 게이지가 빨리 차서, 잘 쓰면 이길 수 있어요.</p>' +
      (mine.length ? '<div class="list">' + mine.map(function (k) { return '<div class="litem bbmine' + (b.rep === k ? ' on' : '') + '">' + bugCard(k) + (b.rep === k ? '<b class="bbrep">⭐ 대표</b>' : '<button class="btn" data-rep="' + k + '">대표로</button>') + '</div>'; }).join('') + '</div>' : '<p class="hint center">가방에 곤충이 없어요. 마을에서 곤충을 잡아 와요!</p>');
  }
  function setRep(k) {
    var b = B(); b.rep = k; M.save();
    publishRep();
    M.toast('⭐ ' + M.j(item(k).ko, '을', '를') + ' 대표 곤충으로 정했어요');
  }
  // 대표 곤충을 사람 목록(people/<나>/bug)에 올린다: 친구들이 읽어서 겨룬다
  function publishRep() {
    var b = B(), fx = M.Family && M.Family.fx && M.Family.fx(), u = M.Family && M.Family.uid && M.Family.uid();
    if (!b.rep || !fx || !u || !(M.Social && M.Social.active && M.Social.active())) return;
    fx.set('people/' + u + '/bug', { id: b.rep, lv: b.lv[b.rep] || 1, at: Date.now() }).catch(function () {});
  }
  M.bugPublishRep = publishRep;
  function friendOpp(u) {
    var l = M.Social && M.Social.friendList ? M.Social.friendList() : [], f = l.filter(function (x) { return x.uid === u; })[0];
    if (!f || !f.bug || !item(f.bug.id)) return null;
    return { uid: u, name: f.name, ch: f.ch, id: f.bug.id, lv: Math.max(1, Math.min(20, parseInt(f.bug.lv, 10) || 1)) };
  }
  function friendHtml() {
    if (!(M.Social && M.Social.active && M.Social.active())) return '<p class="hint center">친구 기능을 켜면 친구가 등록한 곤충과 겨룰 수 있어요. 마을 위쪽 🧑‍🤝‍🧑 친구 단추를 눌러 보세요.</p>';
    var l = M.Social.friendList(), b = B();
    var rep = b.rep && item(b.rep) ? '<p>내 대표 곤충: <b>' + esc(item(b.rep).ko) + '</b> Lv.' + (b.lv[b.rep] || 1) + '</p>' : '<p class="hint">아직 대표 곤충이 없어요. "내 곤충·필살기"에서 정해 주세요.</p>';
    return rep + '<p class="hint">친구가 등록한 대표 곤충과 겨뤄요. 직접 싸우거나, 자동으로 겨뤄 결과만 볼 수 있어요. 결과는 친구에게도 알려 줘요.</p>' +
      (l.length ? '<div class="list">' + l.map(function (f) {
        var bug = f.bug && item(f.bug.id), sp = bug && SPECIAL[kindOf(f.bug.id)];
        return '<div class="litem bbfr"><span class="le dishe"><img src="' + M.lookImg(f.ch || 'rabbit') + '" alt=""></span><span class="ln">' + esc(f.name) + (b.fwon[f.uid] ? ' <small>오늘 이겼어요 ✔</small>' : '') + '<small>' + (bug ? '🪲 ' + esc(bug.ko) + ' Lv.' + (f.bug.lv || 1) + ' · ' + sp.ic + ' ' + sp.name : '대표 곤충이 아직 없어요') + '</small></span>' +
          (bug ? '<img class="bbbug" src="' + bug.img + '" alt=""><span class="bbfbtn"><button class="btn primary" data-ffight="' + esc(f.uid) + '">직접 싸우기</button><button class="btn" data-fauto="' + esc(f.uid) + '">자동 대결</button></span>' : '') + '</div>';
      }).join('') + '</div>' : '<p class="hint center">아직 친구가 없어요.</p>');
  }
  function friendReward(fo, won) {
    var b = B(), coins = 0;
    if (won && !b.fwon[fo.uid]) { b.fwon[fo.uid] = 1; coins = 30; M.give({ coins: coins }); }
    M.save();
    if (M.Social && M.Social.sendBugResult) M.Social.sendBugResult(fo.uid, { mine: fo.id, theirs: G && G.my ? G.my.id : B().rep, win: !won });
    return coins;
  }
  function autoResult(fo) {
    var b = B(), r = autoFight(b.rep, b.lv[b.rep] || 1, fo.id, fo.lv), coins = 0;
    if (r.win && !b.fwon[fo.uid]) { b.fwon[fo.uid] = 1; coins = 20; M.give({ coins: coins }); }
    M.save(); M.sfx(r.win ? 'win' : 'bad');
    if (M.Social && M.Social.sendBugResult) M.Social.sendBugResult(fo.uid, { mine: fo.id, theirs: b.rep, win: !r.win, auto: 1 });
    M.modal('<div class="center"><div class="bbauto"><img src="' + item(b.rep).img + '" alt=""><b>VS</b><img src="' + item(fo.id).img + '" alt=""></div><h3>' + (r.win ? '🏆 내 ' + esc(item(b.rep).ko) + ' 승리!' : '😢 ' + esc(fo.name) + '의 ' + esc(item(fo.id).ko) + ' 승리') + '</h3><p class="hint">' + r.turns + '턴 · 남은 체력 ' + Math.max(0, r.a.hp) + ' / ' + Math.max(0, r.b.hp) + (coins ? ' · +' + coins + '코인' : '') + '</p></div>' +
      '<div class="bblog">' + r.lines.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div><button class="btn primary wide" data-close>확인</button>');
  }
  function pickBug(opt) {
    var b = B(), mine = myBugs().sort(function (x, y) { return stats(y, b.lv[y]).hp - stats(x, b.lv[x]).hp; });
    var d = M.modal('<h3>어떤 곤충으로 싸울까요?</h3><div class="list">' + mine.map(function (k) { return '<button class="litem" data-bug="' + k + '">' + bugCard(k) + '</button>'; }).join('') + '</div><button class="btn ghost wide" data-close>닫기</button>', { page: true, cls: 'bagsheet' });
    d.addEventListener('click', function (e) { var x = e.target.closest('[data-bug]'); if (!x) return; d.close(); setTimeout(function () { fight(opt, x.dataset.bug); }, 60); });
  }

  // ---------- 대결 ----------
  var G = null;
  function fight(opt, myId) {
    M.closeSheets();
    if (typeof opt === 'number') opt = { league: opt };
    var b = B(), o = opt.friend ? { bug: opt.friend.id, lv: opt.friend.lv } : opt.boss ? bossOpp() : LEAGUE[opt.league], c = opt.friend ? { name: opt.friend.name } : M.custOf(o.cust) || { name: '상대' };
    var me = stats(myId, b.lv[myId]), op = stats(o.bug, o.lv);
    G = { opt: opt, my: side(myId, me), op: side(o.bug, op), turn: 0, busy: false, alive: true, t0: performance.now() };
    var el = document.createElement('div'); el.id = 'bbattle'; el.className = 'bbattle';
    var hpPanel = function (sd, id, st, who) { var k = sd === 'me' ? 'M' : 'O'; return '<div class="bbhpp ' + sd + '"><div class="bbnm"><b>' + esc(item(id).ko) + '</b> <small class="lang-' + M.P.lang + '">' + esc(bugName(id)) + '</small></div><div class="bbhp"><i id="bbHp' + k + '"></i></div><div class="bbg"><i id="bbG' + k + '"></i></div><small class="bbhpt" id="bbHt' + k + '"></small><small class="bbwho">' + who + ' · Lv.' + st.lv + ' <span class="bbst" id="bbSt' + k + '"></span></small></div>'; };
    var coachOp = opt.friend ? M.lookImg(opt.friend.ch || 'rabbit') : 'img/w/ch-' + o.cust + '-front.png', sp = SPECIAL[me.kind];
    el.innerHTML = '<div class="bbtop"><button class="ib" id="bbQuit" aria-label="그만하기">✕</button>' + hpPanel('me', myId, me, '나') + '<img class="bbvsmini" src="img/w/bb-vs.png" alt="VS">' + hpPanel('op', o.bug, op, esc(c.name)) + '</div>' + '<button class="ib mrep bbrpt" data-report aria-label="이상한 곳 신고하기">🐞</button>' +
      '<div class="bbstage"><span class="bbturn" id="bbTurn"></span><div class="bbring"><img class="bbarena" src="img/w/bb-arena.png" alt="">' +
      '<img class="bbimg me' + rf(myId) + '" id="bbM" src="' + item(myId).img + '" alt=""><img class="bbimg op' + rf(o.bug) + '" id="bbO" src="' + item(o.bug).img + '" alt="">' +
      '<img class="bbfx me" id="bbFxM" alt=""><img class="bbfx op" id="bbFxO" alt=""><span class="bbspfx me" id="bbSpM"></span><span class="bbspfx op" id="bbSpO"></span></div>' +
      '<img class="bbcoach me" src="img/w/' + (M.avName ? M.avName('front', 1) : 'ch-rabbit1-front1') + '.png" alt=""><img class="bbcoach op" src="' + coachOp + '" alt=""></div>' +
      '<div class="bbmsg" id="bbMsg">기술을 골라요! 막대가 ★일 때 누르면 세게 들어가요</div>' +
      '<div class="bbpow" id="bbAim"><i id="bbPow"></i><span class="bbstar">★</span><b class="bbaimtxt">★에서 눌러 멈춰요!</b></div>' +
      '<div class="bbmoves">' + MOVES.map(function (m) { var n = mvName(m); return '<button class="bbmove' + (m.id === me.style ? ' fav' : '') + '" data-mv="' + m.id + '"><img class="bbic" src="img/w/bb-' + m.id + '.png" alt=""><b class="lang-' + M.P.lang + '">' + esc(n.t) + '</b>' + (n.r && n.r !== n.t ? '<small>' + esc(n.r) + '</small>' : '') + '<small class="mvko">' + m.ko + '</small></button>'; }).join('') +
      '<button class="bbmove bbsp" data-mv="sp" id="bbSpBtn" disabled><span class="bbspem">' + sp.ic + '</span><b>' + sp.name + '</b><small class="mvko" id="bbSpTxt">게이지를 채워요</small></button></div>';
    document.body.appendChild(el); document.body.classList.add('in-mini');
    $('bbQuit').onclick = function () { if (!G || !G.alive) { close(); M.bugArena(); return; } M.confirm('그만할까요?', '이 대결은 진 것으로 쳐요.', '그만하기', function () { end(false); }); };
    Array.prototype.forEach.call(el.querySelectorAll('.bbmove'), function (bt) { bt.onclick = function () { if (!bt.disabled) choose(bt.dataset.mv); }; });
    hp(); M.say(bugName(o.bug), sayLang());
    var vs = document.createElement('img'); vs.className = 'bbvs'; vs.src = 'img/w/bb-vs.png'; el.appendChild(vs); setTimeout(function () { vs.remove(); }, 1300);
    // 막대가 나온 동안에는 화면 어디를 눌러도 멈춘다 (기술 단추를 누른 그 손가락은 빼고)
    el.addEventListener('click', function (e) { if (G && G.aim && performance.now() - G.aimAt > 200 && !e.target.closest('#bbQuit')) stopAim(); });
  }
  // 힘 막대: 기술을 고른 뒤에 나타나고, 눌러서 멈춘 자리로 세기가 정해진다 (★ 가운데일수록 세다). 3초 안에 안 누르면 그 자리에서 멈춘다
  function startAim(mid) {
    var el = $('bbattle'); if (!el) return;
    G.aim = mid; G.t0 = G.aimAt = performance.now(); el.classList.add('aiming');
    $('bbMsg').innerHTML = '막대가 <b>★</b>에 오면 화면을 눌러요! 가운데일수록 세게 들어가요';
    var started = performance.now();
    (function loop() {
      if (!G || !G.alive || !G.aim) return;
      var p = (Math.sin((performance.now() - G.t0) / 300 - Math.PI / 2) + 1) / 2, bar = $('bbPow'); if (bar) bar.style.left = (p * 100) + '%'; G.pow = p;
      if (performance.now() - started > 3000) { stopAim(); return; }
      G.raf = requestAnimationFrame(loop);
    })();
  }
  function stopAim() {
    if (!G || !G.aim) return; var mid = G.aim; G.aim = null; cancelAnimationFrame(G.raf);
    var el = $('bbattle'); if (el) el.classList.remove('aiming');
    doTurn(mid, G.pow);
  }
  function stIcons(x) {
    var s = x.st, out = [], ic = function (n, v) { return '<span class="bbsti">' + M.ic('st-' + n) + v + '</span>'; };
    if (s.shield && s.shield[0] > 0) out.push(ic('shield', s.shield[0])); if (s.dodge > 0) out.push(ic('dodge', s.dodge)); if (s.blind > 0) out.push(ic('blind', s.blind));
    if (s.weak && s.weak[0] > 0) out.push(ic('weak', s.weak[0])); if (s.poison > 0) out.push(ic('poison', s.poison));
    return out.join(' ');
  }
  M.bugStIcons = stIcons;
  function hp() {
    var a = $('bbHpM'), o = $('bbHpO'); if (!a) return;
    a.style.width = Math.max(0, G.my.hp / G.my.s.hp * 100) + '%'; o.style.width = Math.max(0, G.op.hp / G.op.s.hp * 100) + '%';
    $('bbGM').style.width = G.my.g + '%'; $('bbGO').style.width = G.op.g + '%';
    $('bbTurn').textContent = (G.turn + 1) + '턴'; $('bbHtM').textContent = Math.max(0, G.my.hp) + ' / ' + G.my.s.hp; $('bbHtO').textContent = Math.max(0, G.op.hp) + ' / ' + G.op.s.hp;
    $('bbStM').innerHTML = stIcons(G.my); $('bbStO').innerHTML = stIcons(G.op);
    var sb = $('bbSpBtn'), ready = G.my.g >= 100; if (!sb) return; sb.disabled = !ready; sb.classList.toggle('ready', ready); $('bbSpTxt').textContent = ready ? '필살기 준비 완료!' : '게이지 ' + Math.floor(G.my.g) + '%';
  }
  function fx(id, src) { var e = $(id); if (!e) return; e.src = 'img/w/' + src + '.png'; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  function spFx(id, em) { var e = $(id); if (!e) return; e.innerHTML = em; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  function choose(mid) {
    if (!G || G.busy || !G.alive) return; G.busy = true;
    var b = document.querySelector('#bbattle [data-mv="' + mid + '"]'); Array.prototype.forEach.call(document.querySelectorAll('#bbattle .bbmove'), function (x) { x.classList.toggle('picked', x === b); });
    startAim(mid);
  }
  function doTurn(mid, pow) {
    if (!G || !G.alive) return; G.pow = pow;
    Array.prototype.forEach.call(document.querySelectorAll('#bbattle .bbmove'), function (x) { x.classList.remove('picked'); });
    var om = ai(G.op, G.my), r = resolve(G.my, G.op, mid, om, pow, null);
    var mine = r.spA ? r.spA.ic + ' <b>' + r.spA.name + '</b>' : r.mvA.em + ' <b class="lang-' + M.P.lang + '">' + esc(mvName(r.mvA).t) + '</b>';
    var theirs = r.spB ? r.spB.ic + ' <b>' + r.spB.name + '</b>' : r.mvB.em + ' <b class="lang-' + M.P.lang + '">' + esc(mvName(r.mvB).t) + '</b>';
    if (r.mvA) M.say(mvName(r.mvA).t, sayLang());
    if (r.mvB) { G.seen = G.seen || {}; G.seen[r.mvB.id] = 1; var on = mvName(r.mvB); setTimeout(function () { if (G && G.alive) M.say(on.t, sayLang()); }, 900); }
    var acc = 1 - Math.abs(G.pow - 0.5) * 2, note = [];
    if (r.spA) note.push('필살기! ' + r.spA.desc); if (r.spB) note.push('상대 필살기! ' + r.spB.desc);
    if (r.stunA) note.push('번쩍! 내가 움직이지 못했어요'); if (r.stunB) note.push('번쩍! 상대가 움직이지 못했어요');
    if (r.log.b.dodge) note.push('상대가 피했어요'); if (r.log.a.dodge) note.push('내가 피했어요!');
    if (r.log.b.miss) note.push('내 공격이 빗나갔어요'); if (r.log.a.miss) note.push('상대 공격이 빗나갔어요!');
    if (r.log.a.counter) note.push('받아쳤어요! ' + r.log.a.counter + ' 피해'); if (r.log.b.counter) note.push('상대가 받아쳤어요!');
    if (r.log.a.poison) note.push('☠️ 독 ' + r.log.a.poison); if (r.log.b.poison) note.push('상대 ☠️ 독 ' + r.log.b.poison);
    var res = r.win === 1 ? '이겼어요! ' : r.win === -1 ? '막혔어요… ' : r.win === 0 ? '맞부딪혔어요! ' : '';
    $('bbMsg').innerHTML = '나: ' + mine + ' ' + (acc > 0.8 ? '<span class="crit">완벽!</span>' : '') + ' vs 상대: ' + theirs + '<br>' + res + '준 피해 ' + r.hitB + ' · 받은 피해 ' + r.hitA + (note.length ? '<br><small>' + note.join(' · ') + '</small>' : '');
    var mi = $('bbM'), oi = $('bbO');
    mi.classList.remove('hit', 'atk'); oi.classList.remove('hit', 'atk'); void mi.offsetWidth;
    if (r.hitB) { mi.classList.add('atk'); oi.classList.add('hit'); fx('bbFxO', acc > 0.8 && r.win === 1 ? 'bb-crit' : 'bb-hit'); }
    if (r.hitA) { oi.classList.add('atk'); mi.classList.add('hit'); fx('bbFxM', 'bb-hit'); }
    if (r.spA) spFx('bbSpM', r.spA.ic); if (r.spB) spFx('bbSpO', r.spB.ic);
    M.sfx(r.hitB > r.hitA ? 'ok' : r.hitA > r.hitB ? 'bad' : 'pop'); if (M.buzz) M.buzz(r.hitA > r.hitB ? [30, 30, 30] : 20);
    G.turn++;
    setTimeout(function () {
      if (!G) return; hp();
      if (G.op.hp <= 0 || G.my.hp <= 0) { setTimeout(function () { end(G.op.hp <= 0 && G.my.hp > 0 ? true : G.op.hp <= 0 && G.my.hp <= 0 ? G.my.hp >= G.op.hp : false); }, 600); return; }
      G.busy = false;
    }, 700);
  }
  function end(won) {
    if (!G || !G.alive) return; G.alive = false; cancelAnimationFrame(G.raf);
    var b = B(), opt = G.opt, up = '', coins = 0, myId = G.my.id, oi = opt.league;
    // 레벨은 비슷하거나 센 상대를 이겼을 때만 오른다 (약한 상대를 되풀이해 이겨 레벨이 끝없이 오르지 않게)
    var oppLv = opt.friend ? (opt.friend.lv || 1) : opt.boss ? bossOpp().lv : LEAGUE[oi].lv, lvUp = function () { var cur = b.lv[myId] || 1; if (cur >= 20) return ''; if (oppLv + 2 >= cur) { b.lv[myId] = Math.min(20, cur + 1); return ''; } return '<p class="hint">상대가 많이 약해서 레벨은 오르지 않았어요. 더 센 상대에게 도전해 봐요</p>'; };
    if (opt.friend) { coins = friendReward(opt.friend, won); if (won) { up = lvUp(); if (b.rep === myId) publishRep(); } }
    else if (opt.boss) {
      if (won) {
        var bb = b.boss;
        if (!bb.won) { bb.won = 1; bb.wins = (bb.wins || 0) + 1; coins = 400; up = '<p>👑 이번 주 보스를 이겼어요! 다음 주 보스는 더 세져요</p>'; } else coins = 20;
        up += lvUp(); M.give({ coins: coins }); if (M.quest) M.quest('gather', 1);
        if (b.rep === myId) publishRep();
      }
    }
    else if (won) {
      var first = !b.won[oi];
      coins = first ? 30 + oi * 15 : 8; b.won[oi] = 1;
      if (oi === b.rank && b.rank < LEAGUE.length - 1) { b.rank++; up = '<p>🏆 다음 단계 상대가 열렸어요!</p>'; }
      else if (oi === b.rank && b.rank === LEAGUE.length - 1 && !b.champ) { b.champ = 1; up = '<p>👑 곤충 리그 챔피언이 됐어요!</p>'; coins += 300; }
      up += lvUp();
      M.give({ coins: coins }); if (M.quest) M.quest('gather', 1);
      if (b.rep === myId) publishRep();
    }
    M.save(); M.sfx(won ? 'win' : 'bad');
    var el = $('bbattle'); if (!el) return;
    el.querySelector('.bbmoves').innerHTML = ''; el.querySelector('.bbpow').style.display = 'none';
    var prize = opt.boss ? 'bb-crown' : opt.friend ? 'bb-trophy' : b.champ && oi === LEAGUE.length - 1 ? 'bb-crown' : oi >= 6 ? 'bb-trophy' : oi >= 3 ? 'bb-silver' : 'bb-bronze';
    $('bbMsg').innerHTML = '<div class="bbend">' + (won ? '<img class="bbprize" src="img/w/' + prize + '.png" alt="">' : '<div class="tbig">😢</div>') + '<h3>' + (won ? '이겼어요!' : '졌어요…') + '</h3>' +
      (won ? '<p>' + esc(item(myId).ko) + ' Lv.' + b.lv[myId] + (coins ? ' · +' + coins + '코인' : '') + '</p>' : '<p class="hint">필살기 게이지는 맞을수록 빨리 차요. 상대 필살기를 피하는 기술도 써 봐요</p>') + up +
      (won ? '<div id="bbQuiz"></div>' : '') + '<button class="btn primary wide" id="bbAgain">다시 도전</button><button class="btn ghost wide" id="bbOut">경기장으로</button></div>';
    if (won) {   // 보너스 문제: 상대가 외친 기술 이름의 뜻
      var ids = Object.keys(G.seen || {}), qm = MOVES.filter(function (m) { return m.id === (ids.length ? M.pick(ids) : 'ram'); })[0], qn = mvName(qm);
      $('bbQuiz').innerHTML = '<p class="bbq">🎓 보너스 문제: 상대가 외친 <button class="gname lang-' + M.P.lang + '" id="bbQs">🔊 ' + M.tz(qn.t, M.P.lang) + '</button>의 뜻은 무엇일까요?</p><div class="row3">' + M.shuffle(MOVES).map(function (m) { return '<button class="btn" data-qa="' + m.id + '">' + m.ko + '</button>'; }).join('') + '</div>';
      $('bbQs').onclick = function () { M.say(qn.t, sayLang()); };
      $('bbQuiz').onclick = function (e) {
        var a = e.target.closest('[data-qa]'); if (!a) return;
        if (a.dataset.qa === qm.id) { M.give({ coins: 10 }); M.sfx('win'); $('bbQuiz').innerHTML = '<p class="bbq">정답! 「' + esc(qn.t) + '」 = ' + qm.ko + ' · +10코인</p>'; }
        else { M.sfx('bad'); $('bbQuiz').innerHTML = '<p class="bbq">아쉬워요! 「' + esc(qn.t) + '」는 ' + qm.ko + '이에요</p>'; }
      };
    }
    $('bbAgain').onclick = function () { close(); pickBug(opt); };
    $('bbOut').onclick = function () { close(); M.bugArena(); };
  }
  function close() { var el = $('bbattle'); if (el) el.remove(); document.body.classList.remove('in-mini'); var g = G; G = null; return g; }
  M.bugBattleTest = function (oi, id) { fight(typeof oi === 'object' ? oi : { league: oi }, id); return function (mv) { G.busy = true; doTurn(mv, 0.5); }; };   // 자동 점검용
  M.bugBattleState = function () { return G && { my: G.my.hp, op: G.op.hp, turn: G.turn, alive: G.alive, g: G.my.g, og: G.op.g }; };
})();
