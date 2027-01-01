// 말씨정원 화면 전환, 지도, 처음 화면, 퀘스트, 설정, 설치·전체화면
(function () {
  var M = window.M, $ = M.$, esc = M.esc;
  // Artifact 로 게시하면 head 태그가 body 로 들어가므로 다시 옮긴다
  Array.prototype.forEach.call(document.querySelectorAll('body meta, body link[rel]'), function (n) { document.head.appendChild(n); });
  var BOOT_STANDALONE = false;
  try { BOOT_STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches; } catch (e) {}
  function isStandalone() {
    if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) return true;
    if (document.fullscreenElement || document.webkitFullscreenElement) return BOOT_STANDALONE;
    return BOOT_STANDALONE || matchMedia('(display-mode: fullscreen)').matches;
  }
  var inFrame = false; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }

  M.load();
  if (M.testMode && M.mtestSetup) M.mtestSetup();
  var P = M.P, tab = 'learn';
  M.curTab = function () { return tab; };   // 배경음악이 지금 화면을 본다 (core.js)

  // ---------- 그리기 ----------
  M.render = function () {
    P = M.P;
    M.paintTop();
    var np = document.getElementById('navPet'); if (np && M.look && M.lookImg) { var src = M.lookImg(M.look().ch); if (np.dataset.src !== src) { np.dataset.src = src; np.innerHTML = '<img class="ic navpet" src="' + src + '" alt="" draggable="false">'; } }   // 아래 메뉴 집 단추는 내 캐릭터 얼굴
    if (!P.started) { intro(); return; }
    $('intro').classList.add('hidden');
    $('app').classList.remove('hidden');
    ['learn', 'garden', 'home', 'shop'].forEach(function (t) {
      $(t + 'View').classList.toggle('hidden', t !== tab);
      var b = document.querySelector('#nav [data-tab="' + t + '"]'); if (b) b.classList.toggle('on', t === tab);
    });
    if (tab === 'learn') renderMap($('learnView'));
    else if (tab === 'garden') (M.renderVillage || M.renderGarden)($('gardenView'));
    else if (tab === 'home') M.renderHome($('homeView'));
    else if (tab === 'shop') M.renderShop($('shopView'));
    if (tab !== 'garden') { var sec = $(tab + 'View'), hb = document.createElement('button'); hb.className = 'helpbtn float'; hb.dataset.help = tab; hb.innerHTML = M.ic('ic-help'); hb.setAttribute('aria-label', '도움말'); var room = tab === 'home' && $('room'); if (room) { hb.className = 'helpbtn inroom'; room.appendChild(hb); } else sec.insertBefore(hb, sec.firstChild); }
    paintInstall();
    M.paintBadges();
  };
  M.go = function (t) {
    if (t === tab) return;
    if (M.stopEditing) M.stopEditing();
    tab = t; $('view').scrollTop = 0; M.render();
  };
  // 도움말: 저절로 띄우지 않고, 화면 오른쪽 위 작은 ? 버튼을 눌렀을 때만 보여 준다
  M.help = function (t) {
    if (t === 'garden') { M.gardenHelp(); return; }
    var H = {
      learn: ['📖 배우기', '<ul class="unl"><li>위 탭에서 <b>기초 / N5 / N4</b>처럼 수준을 고르면 그 단원만 보여요.</li><li><b>▶ 이어서 하기</b>는 마지막으로 하던 단계부터 시작해요.</li><li>끝낸 단계를 누르면 <b>다시 하기</b>를 할 수 있어요. 끝낸 단원은 눌러서 접고 펼쳐요.</li><li><b>✏️ 틀린 것</b>은 마지막에 틀린 낱말만 다시 풀어요. <b>🔁 복습</b>은 잊을 때가 된 낱말을 풀어요.</li><li>🎯 <b>복습 놀이</b>는 자주 틀린 낱말만 모아 뜻 고르기로 다시 풀어요. 맞히면 틀린 횟수가 줄어요.</li><li>📊 <b>리포트</b>에서 이번 주 공부한 날, 새로 배운 낱말, 자주 틀리는 낱말을 봐요. 가족을 연결하면 ' + M.who('A') + ' 폰에서도 볼 수 있어요.</li><li>레슨을 하면 <b>물방울</b>을 받아 정원에서 써요. 하루 처음 세 번은 마을에서 쓸 <b>낚시 미끼</b>도, 오늘 목표를 채우면 <b>행운의 향수</b>도 받아요.</li></ul>'],
      home: ['🏠 ' + esc(P.petName) + '의 집', '<ul class="unl"><li>코인으로 <b>먹이</b>를 주면 ' + esc(M.j(P.petName, '이가', '가')) + ' 자라요. 레벨이 오를수록 레슨에서 물방울을 더 받아요.</li><li><b>꾸미기 상점</b>에서 가구·벽지를 사요. <b>👗 옷장</b>에서는 모자, 옷, 가방·도구, 장식을 사서 입혀요. 옷은 사기 전에 입은 모습을 미리 볼 수 있고, 모자와는 같이 쓰지 않아요.</li><li>방 왼쪽 위 📷 단추로 방 사진을 찍어요.</li><li><b>✏️ 꾸미기</b>를 누르면 가구를 끌어서 옮겨요.</li></ul>'],
      shop: ['🎁 상점', '<ul class="unl"><li><b>꽃 포인트</b>를 모아 ' + M.whoJ('A', '이', '가') + ' 등록한 <b>진짜 선물</b>로 바꿔요. 바꾸면 쿠폰이 생기고, ' + M.whoJ('A', '이', '가') + ' 확인하면 받아요.</li><li>갖고 싶은 물건은 <b>선물 신청</b>으로 이름·가격·링크를 보내요.</li><li>꽃 포인트는 정원 손님 의뢰, 퀘스트, 주간 목표에서 받아요.</li></ul>']
    }[t];
    if (H) M.modal('<h3>' + H[0] + '</h3>' + H[1] + '<button class="btn primary wide" data-close>닫기</button>');
  };
  M.paintBadges = function () {
    var set = function (t, v) { var b = document.querySelector('#nav [data-tab="' + t + '"] .badge'); if (b) { b.textContent = v || ''; b.classList.toggle('hidden', !v); } };
    var g = P.garden, free = 0;
    for (var i = 0; i < g.cells.length; i++) { if (!g.cells[i]) free++; }
    set('learn', '');
    var qb = document.querySelector('#navQuest .badge'); if (qb) { var qr = M.questReady(); qb.textContent = qr || ''; qb.classList.toggle('hidden', !qr); }
    set('garden', M.gardenOrderReady && M.gardenOrderReady() ? '📦' : (P.water >= 25 && free ? '💧' : ''));
    set('home', M.petFull() < 30 ? '!' : (M.potAlert && M.potAlert()) || '');
    set('shop', P.rewards.some(function (r) { return P.fp >= r.price; }) ? '🎁' : '');
  };

  // ---------- 배우기 지도 ----------
  var SHIFT = [0, 1, 0, -1];
  // 문법 단원(GR)은 단어 단계와 따로 진행한다 (단어를 다 끝내지 않아도 시작할 수 있다)
  function gr(s) { var lv = window.LANGS[s.lang].units[s.unit].level || ''; return lv === 'GR' || lv === 'CV' || lv === 'CO' || lv === 'RD' || lv === 'PR' || lv === 'CH' || /^K\d$/.test(lv); }   // 아이 과목은 수준마다 따로 시작할 수 있다
  function firstOpen(L, prog, wantGr) { var i = L.stages.findIndex(function (s) { return !prog[s.id] && gr(s) === wantGr; }); return i < 0 ? L.stages.length : i; }
  var LVNAME = { PR: '발음', RD: '읽기', CO: '첫걸음', CV: '회화', GR: '문법', base: '기초', N5: 'JLPT N5', N4: 'JLPT N4', N3: 'JLPT N3', HSK1: 'HSK 1급', HSK2: 'HSK 2급', HSK3: 'HSK 3급', A1: '생활 영어', A2: '생활 영어 2', B1: '생활 영어 3', B2: '생활 영어 4', N2: 'JLPT N2', HSK4: 'HSK 4급' };
  function lvName(lang, lv) { var L = window.LANGS[lang] || {}; return (L.lvname && L.lvname[lv]) || (lv === 'CO' && lang === 'en' ? 'A2 회화' : LVNAME[lv]) || lv; }
  M.lvName = lvName;
  // 진도 줄: 본 과정(기초 → N5 → N4 …)은 차례대로, 문법·회화 같은 곁 과정은 따로 나아간다. 마스터가 진도를 맞출 때 쓴다
  M.progTracks = function (lang) {
    var L = window.LANGS[lang]; if (!L) return [];
    var out = [], by = {};
    L.stages.forEach(function (s) {
      var lv = L.units[s.unit].level || 'base', key = gr(s) ? lv : 'main';
      if (!by[key]) { by[key] = { key: key, levels: [], stages: [] }; out.push(by[key]); }
      if (by[key].levels.indexOf(lv) < 0) by[key].levels.push(lv);
      by[key].stages.push(s);
    });
    out.forEach(function (t) { t.name = t.levels.map(function (lv) { return lvName(lang, lv); }).join(' → '); });
    return out;
  };
  // 과정마다 앞에서부터 몇 단계를 끝냈는지
  M.progCuts = function () {
    var o = {};
    M.langList().forEach(function (c) {
      var pr = M.P.prog[c] || {}, t = {};
      M.progTracks(c).forEach(function (tr) { var i = tr.stages.findIndex(function (s) { return !pr[s.id]; }); t[tr.key] = i < 0 ? tr.stages.length : i; });
      o[c] = t;
    });
    return o;
  };
  // 앞에서부터 n단계를 끝낸 것으로 맞춘다. 새로 끝낸 단계의 낱말은 레벨 테스트처럼 아는 낱말로 복습 일정에 넣고, 뒤의 단계는 안 한 것으로 돌린다
  M.progSet = function (lang, key, n) {
    var L = window.LANGS[lang], P = M.P, tr = M.progTracks(lang).filter(function (t) { return t.key === key; })[0]; if (!L || !tr) return false;
    var pr = P.prog[lang] = P.prog[lang] || {}, now = Date.now(), DAY = 86400000;
    n = Math.max(0, Math.min(tr.stages.length, parseInt(n, 10) || 0));
    tr.stages.forEach(function (s, i) {
      if (i >= n) { delete pr[s.id]; return; }
      if (pr[s.id]) return;
      pr[s.id] = 1;
      s.items.forEach(function (it, j) { var k = M.itemKey(it); if (!P.srs[k]) P.srs[k] = [3, now + (3 + (j * 7 + s.idx) % 25) * DAY, 0, now, 0]; });
    });
    var nx = tr.stages[Math.min(n, tr.stages.length - 1)];
    if (key === 'main' && nx) { P.ui.lv = P.ui.lv || {}; P.ui.lv[lang] = L.units[nx.unit].level || 'base'; }
    return true;
  };
  // 언어 줄: 고른 말만 보이고, 옆 단추로 같은 화면에서 고른 말을 바꾼다 (아이 모드·시험 모드는 과목 전부)
  function langBar() {
    var ls = M.myLangs(), plus = !P.kid && !M.testMode, n = ls.length;
    return '<div class="langbar' + (plus ? ' lp n' + n : '') + '">' + ls.map(function (c) { var X = window.LANGS[c]; return '<button data-lang="' + c + '" class="' + (c === P.lang ? 'on' : '') + '"><i>' + X.flag + '</i> ' + X.name + '</button>'; }).join('') +
      (plus ? '<button class="lplus" data-langs aria-label="배우는 언어 고르기">' + (n < 3 ? '＋ 언어' : '＋') + '</button>' : '') + '</div>';
  }
  function renderMap(root) {
    var L = window.LANGS[P.lang], prog = P.prog[P.lang];
    var cur = firstOpen(L, prog, false);
    var D = M.dailyState(), today = (P.log[M.today()] || {}).l || 0;
    var goalPct = Math.min(100, Math.round(today / P.set.goal * 100));
    var ready = M.questReady();
    var dueAll = M.dueItems(P.lang).length, revLeft = M.reviewLeft(), due = Math.min(dueAll, revLeft), revDone = dueAll > 0 && revLeft === 0, wrongN = M.wrongItems(P.lang).length;
    // 수준별 탭: 기초 / N5 / N4 처럼 나눈다. 고른 탭이 없으면 지금 배우는 단계가 있는 탭
    var levels = []; L.units.forEach(function (u) { var lv = u.level || 'base'; if (levels.indexOf(lv) < 0) levels.push(lv); });
    var lvOf = function (s) { return L.units[s.unit].level || 'base'; };
    P.ui.lv = P.ui.lv || {};
    var tab = P.ui.lv[P.lang]; if (levels.indexOf(tab) < 0) tab = L.kid ? levels[0] : cur < L.stages.length ? lvOf(L.stages[cur]) : levels[levels.length - 1];   // 아이 과목은 첫 수준부터
    var h = '<div class="map theme-' + P.lang + '">' +
      langBar() +
      '<div class="mleft">' +
      // 오늘 카드: 오늘 목표·연속 기록·이어서 하기를 한 장에 모은다
      '<div class="todaycard"><img class="tscene tscene-' + P.lang + '" src="img/bg-map-' + (L.kid || (L.rare && !L.scene) ? 'en' : P.lang) + '.png" alt="">' +
      '<button class="tgoal" id="dGoal"><div class="ring" style="--p:' + goalPct + '"><span>' + today + '/' + P.set.goal + '</span></div><span class="tgt"><b>' + (today >= P.set.goal ? '오늘 목표 달성! 🎉' : '오늘 목표 ' + P.set.goal + '판') + '</b><small>🔥 ' + (P.streak || 0) + '일 연속 공부 중</small>' + (due ? '<small>🔁 오늘 복습 ' + due + '개 남음</small>' : revDone ? '<small>✔ 오늘 복습 끝</small>' : '') + '</span></button>' +
      '<div class="tchips"><button class="tchip" id="dQuest">' + (ready ? '<i class="dot">' + ready + '</i>' : '') + '<img src="img/chest-closed.png" alt="" class="' + (ready ? 'wiggle' : '') + '">퀘스트</button><button class="tchip" id="dWords"><span>📒</span>단어장</button><button class="tchip" id="dDiary">' + (M.diaryReady && M.diaryReady() ? '<i class="dot">!</i>' : '') + '<span>📔</span>일기</button></div>' +
      contBtn(L, prog, cur) + '</div>' +
      '<div class="acts' + (L.kid ? ' kid2' : '') + '">' +
      '<button class="act" id="dReview"' + (M.learnedCount(P.lang) < 4 ? ' disabled' : '') + '><span class="ae">🔁</span><b>복습</b><small>' + (revDone ? '오늘 복습 끝 ✔' : due ? '오늘 ' + due + '개' + (dueAll > due ? ' (쌓인 ' + dueAll + ')' : '') : '잊기 전에 다시') + '</small></button>' +
      '<button class="act" id="dWrong"' + (wrongN ? '' : ' disabled') + '>' + (wrongN ? '<i class="dot">' + wrongN + '</i>' : '') + '<span class="ae">✏️</span><b>틀린 것</b><small>' + (wrongN ? wrongN + '개 다시 풀기' : '틀린 낱말이 없어요') + '</small></button>' +
      (L.kid ? '' : (function () { var wk = M.missedItems(P.lang, 30).length; return '<button class="act" id="dGame"' + (wk ? '' : ' disabled') + '><span class="ae">📓</span><b>약점 공책</b><small>' + (wk ? '헷갈리는 낱말 ' + wk + '개' : '아직 없어요') + '</small></button>'; })()) +
      (L.kid ? '' : '<button class="act" id="dReport"><span class="ae">📊</span><b>리포트</b><small>이번 주 공부</small></button>') +   // 아이 모드: 리포트·약점 공책은 아빠(엄마) 폰에서 본다
      '</div></div><div class="mright">' +
      '<div class="lvtabs">' + levels.map(function (lv) {
        var us = L.stages.filter(function (s) { return lvOf(s) === lv; }), dn = us.filter(function (s) { return prog[s.id]; }).length;
        return '<button data-lv="' + esc(lv) + '" class="' + (lv === tab ? 'on' : '') + '"><b>' + esc((L.lvname && L.lvname[lv]) || (lv === 'CO' && P.lang === 'en' ? 'A2 회화' : LVNAME[lv]) || lv) + '</b><small>' + dn + '/' + us.length + '</small></button>';
      }).join('') + '</div>' + (function () {
        // 아직 닿지 않은 수준: 레벨 테스트로 앞 단계를 건너뛸 수 있다
        if (gr({ lang: P.lang, unit: L.units.findIndex(function (u) { return (u.level || 'base') === tab; }) })) return '';
        var first = L.stages.findIndex(function (s) { return lvOf(s) === tab; });
        if (first < 0 || first <= cur) return '';
        return '<button class="lvtest" data-lvtest="' + esc(tab) + '"><b>🚀 ' + esc((L.lvname && L.lvname[tab]) || LVNAME[tab] || tab) + '부터 시작하고 싶다면?</b><small>레벨 테스트 15문제 · 12개 이상 맞히면 앞 단계를 건너뛰어요</small></button>';
      })() + '<div class="path">';
    var n = 0;
    L.units.forEach(function (u, ui) {
      if ((u.level || 'base') !== tab) return;   // 고른 수준의 단원만 보여 준다
      var unum = L.units.slice(0, ui + 1).filter(function (x) { return (x.level || 'base') === tab; }).length;
      var us = L.stages.filter(function (s) { return s.unit === ui; });
      var got = us.reduce(function (a, s) { return a + (prog[s.id] || 0); }, 0);
      var udone = us.every(function (s) { return prog[s.id]; }), ukey = P.lang + ':' + ui;
      var open = !udone || (P.ui.open || {})[ukey];
      h += '<button class="unit' + (udone ? ' udone' : '') + '"' + (udone ? ' data-unit="' + ukey + '"' : '') + '><b>' + (udone ? '✔ ' : '') + unum + '단원 · ' + esc(u.title) + '</b><small>★ ' + got + '/' + us.length * 3 + (udone ? (open ? ' ▲' : ' ▼') : '') + '</small></button>';
      if (!open) { n += us.length; return; }
      us.forEach(function (s) {
        var cT = (tab === 'GR' || tab === 'CV' || tab === 'CO' || tab === 'RD' || tab === 'PR' || tab === 'CH' || /^K\d$/.test(tab)) ? L.stages.findIndex(function (x) { return !prog[x.id] && lvOf(x) === tab; }) : cur; if (cT < 0) cT = L.stages.length;
        var st = prog[s.id] || 0, state = st ? 'done' : (s.idx === cT ? 'cur' : (s.idx < cT ? 'done' : M.testMode ? 'open' : 'lock'));
        var x = SHIFT[n % 4] * 62; n++;
        var DECO = { ja: ['🌸', '🗻', '🍡', '⛩️'], en: ['🎈', '🏰', '🌷', '☕'], zh: ['🎋', '🏮', '🐼', '🥟'], ne: ['🏔️', '🪷', '🍛', '🪁'], math: ['➕', '🔢', '✖️', '📐'], kor: ['📖', '✏️', 'ㄱ', '🌱'], ken: ['🔤', '🍎', '⭐', '🎈'] }[P.lang] || ['⭐', '🌸', '🎈', '🌱'];
        var deco = n % 3 === 1 ? '<span class="deco" style="' + (x > 0 ? 'left:-' : x < 0 ? 'right:-' : (n % 2 ? 'left:-' : 'right:-')) + '95px">' + DECO[(n >> 1) % 4] + '</span>' : '';
        h += '<div class="nodewrap" style="transform:translateX(' + x + 'px)">' + deco +
          (state === 'cur' ? '<img class="mpet" src="' + M.petImg('happy') + '" alt=""><span class="go">시작!</span>' : '') +
          '<button class="node ' + state + (st === 3 ? ' perfect' : '') + '" data-sid="' + s.id + '">' + (state === 'lock' ? '🔒' : state === 'cur' ? '▶' : state === 'open' ? '▷' : (s.kana ? s.items[0].t : '★')) + '</button>' +
          '<div class="nstars">' + (st ? [1, 2, 3].map(function (i) { return '<i class="' + (i <= st ? 'on' : '') + '">★</i>'; }).join('') : '') + '</div>' +
          '<div class="nname">' + esc(s.title) + '</div></div>';
      });
    });
    h += '</div>' + (L.stages.every(function (s) { return prog[s.id]; }) ? '<div class="card center">🎉 ' + esc(L.name) + '의 모든 단계를 끝냈어요! 복습으로 실력을 다져 보세요.<br><small>새 단계는 곧 추가될 예정이에요.</small></div>' : '') +
      '<button class="btn ghost wide inst-btn" id="hInst">📲 홈 화면에 설치하기</button></div></div>';
    root.innerHTML = h;
    if (!mapScrolled) {
      mapScrolled = true;
      var c = root.querySelector('.node.cur');
      if (c) setTimeout(function () { var v = $('view'); v.scrollTop = Math.max(0, c.offsetTop - v.clientHeight / 2); }, 30);
    }
  }
  var mapScrolled = false;
  // 마지막으로 하던 단계(끝내지 않았으면 그 단계, 끝냈으면 다음 단계)에서 바로 시작
  function contTarget(L, prog, cur) {
    var last = (P.last || {})[P.lang], ls = last && L.stages.filter(function (x) { return x.id === last; })[0];
    if (ls && !prog[ls.id]) return ls;
    if (L.kid) { var lt = (P.ui.lv || {})[P.lang]; var nx = L.stages.filter(function (x) { return !prog[x.id] && (!lt || (L.units[x.unit].level || 'base') === lt); })[0]; if (nx) return nx; }   // 아이 과목: 고른 수준에서 아직 안 한 첫 단계
    return cur < L.stages.length ? L.stages[cur] : null;
  }
  function contBtn(L, prog, cur) {
    var t = contTarget(L, prog, cur); if (!t) return '';
    return '<button class="btn primary wide cont" id="dCont">▶ ' + (P.stats.lessons ? '이어서 하기' : '첫 레슨 시작') + ' <small>' + esc(t.title) + '</small></button>';
  }
  function stageSheet(sid) {
    var L = window.LANGS[P.lang], s = L.stages.filter(function (x) { return x.id === sid; })[0];
    var prog = P.prog[P.lang], slv = L.units[s.unit].level || 'base', cur = gr(s) ? L.stages.findIndex(function (x) { return !prog[x.id] && (L.units[x.unit].level || 'base') === slv; }) : firstOpen(L, prog, false); if (cur < 0) cur = L.stages.length;
    if (s.idx > cur && !M.testMode) { M.toast('🔒 앞 단계를 먼저 끝내 주세요'); M.buzz(30); return; }
    var st = prog[s.id] || 0;
    var d = M.modal('<div class="ssheet"><small>' + L.flag + ' ' + esc(L.units[s.unit].title) + '</small><h3>' + esc(s.title) + '</h3>' +
      (st ? '<div class="stars sm">' + [1, 2, 3].map(function (i) { return '<span class="st' + (i <= st ? ' on' : '') + '">★</span>'; }).join('') + '</div>' : '') +
      '<p class="hint">' + (st ? (st < 3 ? '실수 없이 풀면 별 3개를 받아요' : '별을 다 모았어요! 다시 풀어도 물방울을 받아요') : '처음 끝내면 물방울 보너스 +15') + '</p>' +
      '<div class="chips">' + s.items.map(function (it) { return '<button class="chip lang-' + it.lang + '" data-say="' + esc(it.say || it.t) + '"><b>' + (it.kana ? esc(it.t) : M.tz(it.t, it.lang)) + '</b><small>' + esc(it.k) + '</small></button>'; }).join('') + '</div>' +
      '<button class="btn primary wide big" id="sGo">' + (st ? '다시 하기' : '시작하기') + '</button></div>');
    d.addEventListener('click', function (e) {
      var c = e.target.closest('[data-say]'); if (c) { M.say(c.dataset.say, P.lang); return; }
      if (e.target.closest('#sGo')) { d.close(); M.startLesson(P.lang, s); }
    });
  }
  function wordBook() {
    var L = window.LANGS[P.lang], lang = P.lang;
    var ss = L.stages.filter(function (s) { return P.prog[lang][s.id]; });
    var fav = P.fav = P.fav || {}, st = { q: '', mode: 'all' };
    var all = []; ss.forEach(function (s) { s.items.forEach(function (it) { all.push({ s: s, it: it, key: M.itemKey(it) }); }); });
    var norm = function (x) { return String(x || '').toLowerCase().replace(/[\s·.,!?~()（）]/g, ''); };
    function row(x) {
      var it = x.it, r = P.srs[x.key] || [0, 0], lv = Math.min(5, r[0]);
      var long = String(it.t).length > (it.lang === 'en' ? 14 : 6) || String(it.k).length > 12;
      return '<div class="wcell' + (long ? ' long' : '') + '"><button class="wrow lang-' + it.lang + '" data-say="' + esc(it.say || it.t) + '"><span class="wt">' + esc(it.t) + '</span><span class="wr">' + esc(it.r) + '</span><span class="wk">' + (it.e ? it.e + ' ' : '') + esc(it.k) + '</span><span class="wl">' + '●●●●●'.slice(0, lv) + '<i>' + '●●●●●'.slice(lv) + '</i></span></button>' +
        '<button class="wfav' + (fav[x.key] ? ' on' : '') + '" data-star="' + esc(x.key) + '" aria-label="즐겨찾기">' + (fav[x.key] ? '★' : '☆') + '</button></div>';
    }
    function list() {
      var q = norm(st.q);
      var shown = all.filter(function (x) {
        if (st.mode === 'fav' && !fav[x.key]) return false;
        if (st.mode === 'weak') { var r = P.srs[x.key] || [0]; if (!((r[2] > 0 && r[0] < 4) || !r[0])) return false; }   // 틀린 적 있고 아직 덜 외웠거나, 한 번도 맞히지 못한 낱말
        return !q || norm(x.it.t).indexOf(q) >= 0 || norm(x.it.r).indexOf(q) >= 0 || norm(x.it.k).indexOf(q) >= 0;
      });
      if (!all.length) return '<p class="hint center">첫 단계를 끝내면 단어가 여기에 모여요.</p>';
      if (!shown.length) return '<p class="hint center">' + (st.mode === 'fav' && !q ? '☆를 눌러 즐겨찾기한 낱말이 여기에 모여요.' : '찾는 낱말이 없어요.') + '</p>';
      var h = '<p class="hint wbcount">' + shown.length + '개' + (st.mode === 'fav' && shown.length >= 3 ? ' · <button class="favplay" data-favplay>🎮 즐겨찾기 낱말로 놀이</button>' : '') + '</p>', cur = null, buf = [];
      function flush() { if (cur) h += '<h4>' + esc(cur.title) + '</h4><div class="wbsec">' + buf.join('') + '</div>'; buf = []; }
      shown.forEach(function (x) { if (x.s !== cur) { flush(); cur = x.s; } buf.push(row(x)); });
      flush(); return h;
    }
    var d = M.modal('<h3>📒 ' + L.flag + ' ' + L.name + ' 단어장</h3><div class="wbtools"><input id="wbQ" type="search" placeholder="🔍 찾기 (외국어·읽기·뜻)" autocomplete="off"><div class="wbmodes"><button data-wbm="all" class="on">전체</button><button data-wbm="fav">⭐ 즐겨찾기</button><button data-wbm="weak">✏️ 잘 못 외운 것</button></div></div>' +
      '<p class="hint">누르면 발음을 들려줘요. 점은 얼마나 잘 외웠는지 보여 줘요.</p><div class="wbook" id="wbList">' + list() + '</div><button class="btn ghost wide" data-close>닫기</button>', { page: true, cls: 'full' });
    var paint = function () { var el = d.querySelector('#wbList'); if (el) el.innerHTML = list(); };
    d.querySelector('#wbQ').addEventListener('input', function () { st.q = this.value; paint(); });
    d.addEventListener('click', function (e) {
      var sb = e.target.closest('[data-star]');
      if (sb) { var k = sb.dataset.star; if (fav[k]) delete fav[k]; else fav[k] = 1; M.save(); sb.classList.toggle('on', !!fav[k]); sb.textContent = fav[k] ? '★' : '☆'; if (st.mode === 'fav') paint(); return; }
      var mb = e.target.closest('[data-wbm]'); if (mb) { st.mode = mb.dataset.wbm; Array.prototype.forEach.call(d.querySelectorAll('[data-wbm]'), function (x) { x.classList.toggle('on', x === mb); }); paint(); return; }
      if (e.target.closest('[data-favplay]')) { var items = all.filter(function (x) { return fav[x.key]; }).map(function (x) { return x.it; }); d.close(); if (M.weakPlay) M.weakPlay(items, '⭐ 즐겨찾기 낱말이 먼저 나와요'); return; }
      var c = e.target.closest('[data-say]'); if (c) M.say(c.dataset.say, lang);
    });
  }

  // ---------- 주간 리포트 ----------
  M.reportHtml = function (r, who) {
    // 서버(Firebase)를 거치면 빈 배열이 사라지므로 기본값을 채운다
    r = Object.assign({ days: [0, 0, 0, 0, 0, 0, 0], freshList: [], missed: [], studyDays: 0, lessons: 0, fresh: 0, strong: 0, week: '' }, r || {});
    var W = ['월', '화', '수', '목', '금', '토', '일'], mx = Math.max(1, Math.max.apply(null, r.days)), L = window.LANGS[r.lang] || { flag: '', name: '' };
    return '<div class="wrep"><p class="hint">' + esc(r.week) + ' 주 · ' + L.flag + ' ' + L.name + (who ? ' · ' + esc(who) : '') + '</p>' +
      '<div class="astats"><div><b>' + r.studyDays + '/7</b><small>공부한 날</small></div><div><b>' + r.lessons + '판</b><small>레슨</small></div><div><b>+' + r.fresh + '</b><small>새 낱말</small></div><div><b>' + r.strong + '</b><small>잘 외운 낱말</small></div></div>' +
      '<div class="chart c7">' + r.days.map(function (x, i) { return '<div class="cb"><i style="height:' + Math.round(x / mx * 100) + '%"></i><span>' + (x || '') + '</span><small>' + W[i] + '</small></div>'; }).join('') + '</div>' +
      (r.freshList.length ? '<h4>🌱 이번 주 새로 배운 낱말</h4><p class="wlist lang-' + r.lang + '">' + r.freshList.map(function (w) { return M.tz(w, r.lang); }).join(' · ') + '</p>' : '') +
      (r.missed.length ? '<h4>✏️ 자주 틀리는 낱말</h4><div class="wmiss">' + r.missed.map(function (m) { return '<span class="lang-' + r.lang + '"><b>' + esc(m.t) + '</b>' + (m.r && m.r !== m.t ? '<small>' + esc(m.r) + '</small>' : '') + '<em>' + esc(m.k) + ' · ' + m.n + '번</em></span>'; }).join('') + '</div>' : '<p class="hint">자주 틀리는 낱말이 없어요. 아주 잘하고 있어요! 👏</p>') + '</div>';
  };
  M.openReport = function () {
    var d = M.modal('<h3>📊 이번 주 공부 리포트</h3>' + M.reportHtml(M.weekReport()) + (M.missedItems(P.lang).length >= 3 ? '<button class="btn primary wide" data-rv>🎯 틀린 낱말 복습 놀이</button>' : '') + '<button class="btn ghost wide" data-close>닫기</button>', { cls: 'bagsheet' });
    d.addEventListener('click', function (e) { if (e.target.closest('[data-rv]')) { d.close(); M.reviewGame(); } });
  };
  // ---------- 퀘스트 ----------
  M.openQuests = function () { quests(); };
  function quests() {
    var d = M.modal('<div id="qBody"></div><button class="btn ghost wide" data-close>닫기</button>', { onClose: M.render });
    var paint = function () {
      var D = M.dailyState(), W = M.weekState(), all = D.quests.every(function (q) { return q.claimed; });
      var ms = M.pendingMilestone(), nextMs = M.milestones.filter(function (m) { return !P.miles[m[0]]; })[0];
      var h = '<h3>📋 오늘의 퀘스트</h3><div class="quests">' + D.quests.map(function (q, i) {
        var Q = M.QUESTS[q.id], done = q.have >= q.need;
        return '<div class="quest' + (q.claimed ? ' claimed' : done ? ' done' : '') + '"><span class="qi">' + Q.icon + '</span><div class="qn"><b>' + esc(Q.text(q.need)) + '</b><div class="mbar"><i style="width:' + Math.round(q.have / q.need * 100) + '%"></i></div><small>' + q.have + '/' + q.need + '</small></div>' +
          (q.claimed ? '<span class="qok">✔</span>' : '<button class="btn ' + (done ? 'primary' : 'ghost') + '" data-q="' + i + '"' + (done ? '' : ' disabled') + '><img src="img/chest-closed.png" alt=""></button>') + '</div>';
      }).join('') + '</div>' +
        '<div class="quest big' + (D.bigClaimed ? ' claimed' : all ? ' done' : '') + '"><span class="qi">🏆</span><div class="qn"><b>퀘스트 3개 모두 끝내기</b><small>큰 상자에서 꽃 포인트가 나와요</small></div>' +
        (D.bigClaimed ? '<span class="qok">✔</span>' : '<button class="btn ' + (all ? 'primary' : 'ghost') + '" data-big="1"' + (all ? '' : ' disabled') + '><img src="img/chest-open.png" alt=""></button>') + '</div>' +
        '<h3>📅 이번 주 목표</h3><div class="week">' + ['월', '화', '수', '목', '금', '토', '일'].map(function (w, i) {
          var dd = M.addDays(M.weekStart(M.today()), i), on = (P.log[dd] || {}).l > 0;
          return '<div class="wd' + (on ? ' on' : '') + (dd === M.today() ? ' today' : '') + '"><span>' + (on ? '🌸' : '·') + '</span><small>' + w + '</small></div>';
        }).join('') + '</div>' +
        '<div class="quest' + (W.claimed ? ' claimed' : W.days >= W.need ? ' done' : '') + '"><span class="qi">🗓️</span><div class="qn"><b>일주일에 5일 공부하기</b><div class="mbar"><i style="width:' + Math.min(100, Math.round(W.days / W.need * 100)) + '%"></i></div><small>' + W.days + '/5일 · 보상 꽃 포인트 ' + W.bonus + '</small></div>' +
        (W.claimed ? '<span class="qok">✔</span>' : '<button class="btn ' + (W.days >= W.need ? 'primary' : 'ghost') + '" data-week="1"' + (W.days >= W.need ? '' : ' disabled') + '>받기</button>') + '</div>' +
        '<h3>🔥 연속 공부 ' + P.streak + '일 <small class="hint">최고 ' + P.best + '일 · 보호권 🧊' + P.freeze + '</small></h3>' +
        (ms ? '<div class="quest done"><span class="qi">🔥</span><div class="qn"><b>' + ms[0] + '일 연속 달성!</b><small>꽃 포인트 ' + ms[1] + '</small></div><button class="btn primary" data-ms="1">받기</button></div>' :
          nextMs ? '<p class="hint">' + nextMs[0] + '일 연속으로 공부하면 꽃 포인트 ' + nextMs[1] + '점을 받아요.</p>' : '');
      d.querySelector('#qBody').innerHTML = h;
    };
    paint();
    d.addEventListener('click', function (e) {
      var D = M.dailyState();
      var q = e.target.closest('[data-q]');
      if (q) { var Q = D.quests[+q.dataset.q]; if (Q.claimed || Q.have < Q.need) return; Q.claimed = true; M.save(); M.openChest(M.rollChest(false), '퀘스트 상자'); paint(); return; }
      if (e.target.closest('[data-big]')) { if (D.bigClaimed) return; D.bigClaimed = true; M.save(); M.openChest(M.rollChest(true), '오늘의 큰 상자'); paint(); return; }
      if (e.target.closest('[data-week]')) { var W = M.weekState(); if (W.claimed || W.days < W.need) return; P.week.claimed = true; M.save(); M.openChest({ fp: W.bonus, coins: 50 }, '주간 목표 상자'); paint(); return; }
      if (e.target.closest('[data-ms]')) { var m = M.pendingMilestone(); if (!m) return; P.miles[m[0]] = true; M.save(); M.openChest({ fp: m[1] }, '🔥 ' + m[0] + '일 연속 선물'); paint(); }
    });
  }

  // ---------- 처음 화면 ----------
  var introStep = 0, introData = { lang: 'ja', name: '말랑이', goal: 2 };
  function intro() {
    $('app').classList.add('hidden');
    var el = $('intro'); el.classList.remove('hidden');
    $('view').insertBefore($('banner'), $('view').firstChild);   // 다시 그리기 전에 안내 띠를 꺼내 둔다
    var h = '<div class="banner-slot"></div>';
    if (introStep === 0) {
      h += '<img class="ilogo popin" src="img/pet-1-happy.png" alt=""><h1>말씨정원</h1><p>말을 배우면 씨앗이 자라요.<br>매일 조금씩 배우고, 정원을 키우고,<br><b>진짜 선물</b>로 바꿔 보세요!</p>' +
        '<div class="ifeat"><span>📖 3분 레슨</span><span>🌱 머지 정원</span><span>🐾 친구 키우기</span><span>🎁 선물 교환</span></div>' +
        '<button class="btn primary wide big" data-next>시작하기</button>';
    } else if (introStep === 1) {
      // 1단계: 누가 배우는지 먼저 묻는다 (아이면 다음 단계에서 아이 과목을 고른다)
      h += '<h2>누가 배우나요?</h2><div class="whochips wcfirst">' + [['아내', '남편'], ['아들', '아빠'], ['딸', '아빠'], ['아들', '엄마'], ['딸', '엄마']].map(function (w) { var on = (introData.who || '아내|남편') === w.join('|'); return '<button data-iwho="' + w.join('|') + '" class="' + (on ? 'on' : '') + '">' + w[0] + ' · ' + w[1] + '</button>'; }).join('') + '</div>' +
        '<p class="hint">앞이 배우는 사람, 뒤가 선물을 확인하는 사람이에요.<br>아들·딸을 고르면 🧒 아이 모드(닌자 캐릭터·도장 집·탈것, 아이용 선물)로 시작해요. 설정에서 바꿀 수 있어요.</p>' +
        '<button class="btn primary wide big" data-next>다음</button>';
    } else if (introStep === 2) {
      // 2단계: 배울 말(아이는 과목)
      var kidI = /^(아들|딸)\|/.test(introData.who || ''), ll = kidI ? M.KID_LANGS : M.ADULT_LANGS;
      if (ll.indexOf(introData.lang) < 0) introData.lang = ll[0];
      var hid = introData.more || kidI ? [] : ll.filter(function (c) { return M.MAIN_LANGS.indexOf(c) < 0 && c !== introData.lang; }); ll = ll.filter(function (c) { return hid.indexOf(c) < 0; });
      h += '<h2>' + (kidI ? '어떤 과목부터 할까요?' : '어떤 말부터 배울까요?') + '</h2><p class="hint">' + (kidI ? '언제든 바꿀 수 있고, 세 가지를 함께 배워도 돼요.' : '언제든 바꿀 수 있고, 여러 말을 함께 배워도 돼요.') + '</p><div class="ilangs">' + ll.map(function (c) {
        var L = window.LANGS[c]; return '<button class="ilang' + (introData.lang === c ? ' on' : '') + '" data-il="' + c + '"><span>' + L.flag + '</span><b>' + L.name + '</b><small' + (L.rare ? ' class="lang-' + c + '"' : '') + '>' + esc(L.hello) + '</small></button>';
      }).join('') + '</div>' + (hid.length ? '<button class="btn ghost wide imore" data-imore>언어 더 보기</button>' : '') + '<button class="btn primary wide big" data-next>다음</button>';
    } else if (introStep === 3) {
      var lk = introData.look || 'rabbit';
      h += '<img class="ilogo" src="' + M.lookImg(lk) + '" alt=""><h3>함께할 친구를 골라 주세요</h3><p class="hint">🌱 자라는 토끼는 레벨이 오르면 모습이 바뀌어요. 다른 친구는 레벨만 올라요.</p>' + M.lookGrid(lk) +
        '<h3>친구 이름</h3><input class="iname" id="iName" maxlength="8" value="' + esc(introData.name) + '">' +
        '<h3>하루 목표</h3><div class="goals">' + [[1, '가볍게'], [2, '보통'], [3, '열심히'], [5, '아주 열심히']].map(function (g) {
          return '<button class="' + (introData.goal === g[0] ? 'on' : '') + '" data-goal="' + g[0] + '"><b>' + g[0] + '판</b><small>' + g[1] + '</small></button>';
        }).join('') + '</div><p class="hint">레슨 한 판은 3~5분 걸려요.</p><button class="btn primary wide big" data-next>시작!</button>';
    }
    el.innerHTML = '<div class="iwrap">' + h + '</div>';
    var slot = el.querySelector('.banner-slot'); slot.appendChild($('banner'));
    paintInstall();
  }
  function el0() { return $('intro'); }
  $('intro').addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-imore]')) { introData.more = true; intro(); return; }
    var il = t.closest('[data-il]'); if (il) { introData.lang = il.dataset.il; M.say(window.LANGS[il.dataset.il].hello, il.dataset.il); intro(); return; }
    var lkb = t.closest('[data-look]'); if (lkb) {   // 다시 그리지 않고 고른 표시만 바꾼다 (격자 스크롤이 맨 위로 돌아가지 않게)
      introData.look = lkb.dataset.look; introData.picked = true;
      el0().querySelectorAll('[data-look]').forEach(function (b) { b.classList.toggle('on', b === lkb); });
      var lg = el0().querySelector('.ilogo'); if (lg) lg.src = M.lookImg(introData.look);
      return;
    }
    var iw = t.closest('[data-iwho]');
    if (iw) {   // 아들·딸이 배우면 아이 모드를 켜고, 아직 친구를 안 골랐으면 닌자를 먼저 골라 둔다
      introData.name = ($('iName') || {}).value || introData.name; introData.who = iw.dataset.iwho;
      var kid = /^(아들|딸)\|/.test(introData.who); P.kid = kid; if (kid && !introData.picked) introData.look = 'njfire'; if (!kid && !introData.picked) introData.look = 'rabbit';
      intro(); return;
    }
    var g = t.closest('[data-goal]'); if (g) { introData.goal = +g.dataset.goal; el0().querySelectorAll('.goals [data-goal]').forEach(function (b) { b.classList.toggle('on', b === g); }); return; }
    if (t.closest('[data-next]')) {
      if (introStep === 3) {
        P.petName = (($('iName') || {}).value || '').trim() || '말랑이';
        P.lang = introData.lang; P.set.goal = introData.goal; P.started = true;
        P.look = { ch: introData.look || 'rabbit', grow: (introData.look || 'rabbit') === 'rabbit' }; var iwv = (introData.who || '아내|남편').split('|'); M.setWho(iwv[0], iwv[1]); M.setKid(/^(아들|딸)$/.test(iwv[0])); if (M.langList().indexOf(introData.lang) >= 0) P.lang = introData.lang; if (!P.kid) P.set.langs = [P.lang];
        $('view').insertBefore($('banner'), $('view').firstChild);
        M.save(); M.render();
        M.modal('<div class="center"><img class="bigpet popin" src="' + M.petImg('happy') + '" alt=""><h3>' + esc(M.j(P.petName, '과', '와')) + ' 함께 시작해요!</h3><p>첫 레슨을 끝내면 물방울을 받아요.<br>물방울은 🏡 마을의 정원 가게에서 재료를 만드는 데 써요 🌱</p><button class="btn primary wide" data-close>좋아요</button></div>', { onClose: function () { soundCheck(P.lang); } });
        dayCheck();
        return;
      }
      introStep++; intro();
    }
  });

  // ---------- 배우는 언어 고르기 ----------
  function langSheet() {
    var pick = M.myLangs().slice(), was = pick.slice();
    var d = M.modal('<h3>배우는 언어</h3><p class="hint">고른 언어만 배우기 화면 위쪽에 보여요.<br>끄더라도 공부한 기록은 그대로 남아요.</p><div class="lgpick"></div><button class="btn primary wide" data-lgok>다 골랐어요</button>');
    var box = d.querySelector('.lgpick');
    function paint() {
      box.innerHTML = M.ADULT_LANGS.map(function (c) { var X = window.LANGS[c], on = pick.indexOf(c) >= 0; return '<button class="lgrow' + (on ? ' on' : '') + '" data-lg="' + c + '" aria-pressed="' + on + '"><span class="lgf">' + X.flag + '</span><b>' + X.name + '</b><small class="lang-' + c + '">' + esc(X.hello) + '</small><i class="lgck">' + (on ? '✓' : '') + '</i></button>'; }).join('');
    }
    paint();
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lg]');
      if (b) {
        var c = b.dataset.lg, i = pick.indexOf(c);
        if (i >= 0) { if (pick.length < 2) { M.toast('언어를 하나는 골라야 해요'); return; } pick.splice(i, 1); } else pick.push(c);
        M.sfx('tap'); paint(); return;
      }
      if (!e.target.closest('[data-lgok]')) return;
      var fresh = pick.filter(function (c) { return was.indexOf(c) < 0; });
      P.set.langs = M.ADULT_LANGS.filter(function (c) { return pick.indexOf(c) >= 0; });
      // 새로 고른 말이 있으면 그 말부터 보여 준다
      if (fresh.length) P.lang = fresh[fresh.length - 1]; else if (pick.indexOf(P.lang) < 0) P.lang = P.set.langs[0];
      M.save(); mapScrolled = false; d.close(); M.render(); soundCheck(P.lang);
    });
  }
  M.langSheet = langSheet;

  // ---------- 소리 들어 보기 ----------
  // 폰과 브라우저마다 있는 목소리가 달라서, 적게 쓰는 말은 처음 고를 때 소리가 나는지 직접 들어 보게 한다
  function soundCheck(lang, again) {
    var L = window.LANGS[lang]; if (!L || !L.rare || M.fast) return;
    P.set.snd = P.set.snd || {}; if (P.set.snd[lang] && !again) return;
    var done = function (mute) { P.set.snd[lang] = 1; P.set.mute = P.set.mute || {}; if (mute) P.set.mute[lang] = 1; else delete P.set.mute[lang]; M.save(); };
    var d = M.modal('<div class="center sndck"></div>', { sticky: true, pop: true }), box = d.querySelector('.sndck');
    var play = function () { if (P.set.mute) delete P.set.mute[lang]; M.say(L.hello, lang); };
    function ask() {
      box.innerHTML = '<h3>' + L.name + ' 소리 들어 보기</h3><p class="hint">폰마다 읽어 주는 목소리가 달라요.<br>아래 단추를 눌러 들어 보세요.</p>' +
        '<button class="fname lang-' + lang + '" data-sp>🔊 <b>' + M.fz(L.hello, lang) + '</b></button><div class="row2"><button class="btn" data-sno>안 들려요</button><button class="btn primary" data-sok>잘 들려요</button></div>';
    }
    function help() {
      var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), and = /Android/.test(ua), sam = /SamsungBrowser/.test(ua);
      box.innerHTML = '<h3>소리가 안 들릴 때</h3><ol class="sndol">' +
        (ios ? '<li>폰 설정에서 <b>손쉬운 사용</b>을 열어요.</li><li>읽어 주는 목소리에서 <b>' + L.name + '</b>를 받아요.</li><li>앱을 껐다가 다시 열어요.</li>'
          : (sam ? '<li>먼저 <b>크롬</b>으로 열어 보세요. 삼성 인터넷은 ' + L.name + '를 못 읽을 수 있어요.</li>' : '') +
            (and || sam ? '<li>폰 설정에서 <b>텍스트 음성 변환</b>을 검색해 열어요.</li><li>기본 엔진을 <b>Google</b>로 바꿔요.</li><li>옆의 톱니바퀴에서 음성 데이터 설치를 열고 <b>' + L.name + '</b>를 받아요.</li>' : '<li>크롬이나 엣지로 열어 보세요.</li>')) + '</ol>' +
        (sam ? '<button class="btn wide" data-schr>크롬으로 열기</button><p class="hint">공부 기록은 브라우저마다 따로 남아요.<br>옮기려면 설정의 ‘다른 기기에서 이어하기’를 쓰세요.</p>' : '') +
        '<button class="btn wide" data-sag>다시 들어 보기</button><button class="btn ghost wide" data-smu>소리 없이 배우기</button><p class="hint">소리 없이 배우면 듣기 문제가 나오지 않아요.<br>설정에서 다시 켤 수 있어요.</p>';
    }
    ask();
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-sp]')) { play(); return; }
      if (e.target.closest('[data-sok]')) { done(false); d.close(); M.render(); return; }
      if (e.target.closest('[data-sno]')) { help(); return; }
      if (e.target.closest('[data-sag]')) { ask(); play(); return; }
      if (e.target.closest('[data-schr]')) { location.href = 'intent://' + location.host + location.pathname + '#Intent;scheme=https;package=com.android.chrome;end'; return; }
      if (e.target.closest('[data-smu]')) { done(true); d.close(); M.render(); }
    });
  }
  M.soundCheck = soundCheck;

  // ---------- 설정 ----------
  function fontSel(kind, key, label, sample, lang) {
    var cur = P.set[key] || M.FONTS[kind][0][0];
    return '<label class="sel"><span>' + label + '</span><select data-font="' + key + '" data-kind="' + kind + '">' + M.FONTS[kind].map(function (f) { return '<option value="' + f[0] + '"' + (f[0] === cur ? ' selected' : '') + '>' + f[2] + '</option>'; }).join('') + '</select></label>' +
      '<p class="fprev' + (lang ? ' lang-' + lang : '') + '" data-prev="' + key + '">' + sample + '</p>';
  }
  function settings() {
    var tg = function (k, label, sub) { return '<label class="tg"><span>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span><input type="checkbox" data-s="' + k + '"' + (P.set[k] ? ' checked' : '') + '><i></i></label>'; };
    var ml = M.myLangs(), rare = P.kid || M.testMode ? [] : ml.filter(function (c) { return window.LANGS[c].rare; });
    var h = '<h3>⚙️ 설정</h3>' +
      (P.kid || M.testMode ? '' : '<button class="btn wide" data-a="langs">🌏 배우는 언어 <small>(' + (ml.length < 3 ? ml.map(function (c) { return window.LANGS[c].name; }).join(' · ') : ml.length + '개') + ')</small></button>') +
      rare.map(function (c) { return '<button class="btn wide" data-a="snd" data-lc="' + c + '">🔊 ' + window.LANGS[c].name + ' 소리 들어 보기' + (M.muted(c) ? ' <small>(꺼짐)</small>' : '') + '</button>'; }).join('') +
      tg('sound', '효과음') +
      '<label class="sel"><span>효과음 느낌</span><select data-sfx>' + M.SFX_THEMES.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + '</option>'; }).join('') + '</select></label>' +
      tg('bgm', '배경음악', '배우기 화면과 마을에서 작게 흘러요') +
      '<label class="sel"><span>배경음악 크기</span><select data-v="bgmVol"><option value="0.1">작게</option><option value="0.2">보통</option><option value="0.35">크게</option></select></label>' +
      tg('tapCheck', '누르면 바로 채점', '끄면 고른 뒤 확인을 눌러요') +
      tg('autoAudio', '발음 자동으로 듣기') +
      tg('furi', '한자 위에 읽기(후리가나) 표시', '일본어 한자 위에 히라가나를 작게 달아요') +
      (ml.indexOf('ne') >= 0 ? tg('neRead', '네팔 글자 아래 한글 발음', '문장에 한글 발음을 작게 달아요') : '') +
      tg('speak', '따라 말하기 문제', window.LANGS[P.lang].nospeak ? window.LANGS[P.lang].name + '에는 아직 없어요' : M.speechOK() ? '마이크로 발음을 확인해요' : '이 브라우저는 음성 인식을 지원하지 않아요') +
      '<label class="sel"><span>영어 발음 표시</span><select data-enpr><option value="both">한글 발음 · 발음기호</option><option value="ko">한글 발음만</option><option value="ipa">발음기호만</option></select></label>' +
      '<label class="sel"><span>발음 빠르기</span><select data-v="rate"><option value="0.7">느리게</option><option value="0.9">보통</option><option value="1.05">빠르게</option></select></label>' +
      '<label class="sel"><span>하루 목표</span><select data-v="goal"><option value="1">1판</option><option value="2">2판</option><option value="3">3판</option><option value="5">5판</option></select></label>' +
      '<label class="sel"><span>캐릭터 이름</span><input data-name maxlength="8" value="' + esc(P.petName) + '"></label>' +
      '<button class="btn wide" data-report>🐞 이상한 곳 신고하기 <small>(지금 화면을 찍어 보내요 · 코인 보상)</small></button>' +
      '<button class="btn wide" data-a="who">👨‍👦 가족 호칭과 캐릭터 <small>(' + esc(M.who('L')) + ' · ' + esc(M.who('A')) + ' · ' + esc(M.lookName(M.look().ch)) + ')</small></button>' +
      '<h4>글꼴</h4>' + fontSel('ui', 'fontUI', '화면 글꼴', '안녕하세요! 말씨정원 123') + fontSel('ja', 'fontJa', '일본어 글꼴', 'こんにちは 日本語 カタカナ', 'ja') + fontSel('zh', 'fontZh', '중국어 글꼴', '你好 学习 nǐ hǎo', 'zh') +
      '<label class="sel"><span>글자 크기</span><select data-fs>' + M.FONT_SIZES.map(function (x) { return '<option value="' + x[0] + '"' + (P.set.fontSize === x[0] ? ' selected' : '') + '>' + x[2] + '</option>'; }).join('') + '</select></label>' +
      '<h4>알림</h4><button class="btn wide" data-a="push">🔔 알림 설정 <small>(' + (M.Push ? M.Push.label() : '꺼짐') + ')</small></button>' +
      '<h4>화면</h4>' + (isPC() ? '' : tg('autoFS', '자동 전체화면', '화면을 처음 누르면 전체화면으로 바꿔요')) + tg('wake', '레슨 중 화면 켜 두기') +
      (isStandalone() ? '' : (isPC() ? '' : '<button class="btn wide" data-a="fs">' + (FS.on() ? '전체화면 끄기' : '전체화면 켜기') + '</button>') + '<button class="btn wide" data-a="inst">📲 홈 화면에 설치하기</button>') +
      '<h4>기록</h4><button class="btn wide" data-a="move">📱 다른 기기에서 이어하기 (핀)</button><button class="btn wide" data-a="export">💾 백업 파일 저장하기</button><button class="btn wide" data-a="import">📂 백업 파일 불러오기 (관리자)</button>' +
      '<p class="hint">기록은 이 폰에만 저장돼요. 폰을 바꾸거나 브라우저 데이터를 지우기 전에 백업 파일을 저장해 두세요.</p>' +
      '<button class="btn wide" data-a="admin">🔒 관리자 메뉴</button>' +
      '<button class="btn wide" data-a="stk">🏅 스티커 앨범</button>' +
      '<button class="btn wide" data-a="friends">🧑‍🤝‍🧑 친구' + (M.Social && M.Social.active() && M.Social.badge() ? ' 🔴' : '') + '</button>' +
      '<button class="btn wide" data-a="family">👨‍👩 가족 연결' + (M.Family && M.Family.state().ready ? ' ✔' : '') + '</button>' +
      (M.Family && M.Family.isHusband() ? '<button class="btn wide" data-a="remote">💌 원격 관리 (' + esc(M.Family.mateName() || M.who('L')) + ' 폰)' + (M.Family.waiting ? ' 🔴' : '') + '</button>' +
        '<label class="tg"><span>앱을 열면 관리자 모드로 시작<small>게임은 위쪽 “🎮 게임으로” 단추로 들어가요</small></span><input type="checkbox" data-admstart' + (M.Family.pref('adminStart') ? ' checked' : '') + '><i></i></label>' +
        '<button class="btn wide" data-a="admtab">🗂️ 관리자 모드를 새 창(탭)으로 열기</button>' : '') +
      '<button class="btn wide" data-a="master">👑 마스터 창</button>' +
      (M.testMode ? '<button class="btn wide" data-a="mtest">🧪 시험 도구</button>' : M.Master && M.Master.on() ? '<button class="btn wide" data-a="mtest">🧪 시험 모드 (모두 열림)</button>' : '') +
      (M.testMode ? '' : '<button class="btn danger wide" data-a="reset">모든 기록 지우기</button>') +
      '<button class="btn primary wide" data-close>닫기</button>';
    var d = M.modal(h, { onClose: M.render });
    d.querySelector('[data-v="rate"]').value = String(P.set.rate);
    d.querySelector('[data-sfx]').value = M.sfxTheme();
    d.querySelector('[data-v="bgmVol"]').value = String(typeof P.set.bgmVol === 'number' ? P.set.bgmVol : 0.2);
    d.querySelector('[data-v="goal"]').value = String(P.set.goal);
    d.querySelector('[data-enpr]').value = P.set.enPron || 'both';
    d.addEventListener('change', function (e) {
      var s = e.target.dataset.s, v = e.target.dataset.v;
      if (s) { P.set[s] = e.target.checked; if (s === 'autoFS' && P.set.autoFS) FS.userExit = false; }
      if (v) P.set[v] = parseFloat(e.target.value);
      if (e.target.dataset.name !== undefined) P.petName = e.target.value.trim() || '말랑이';
      if (e.target.dataset.admstart !== undefined && M.Family) M.Family.pref('adminStart', e.target.checked);
      if (e.target.dataset.font) { P.set[e.target.dataset.font] = e.target.value; M.applyFonts(); }
      if (e.target.dataset.enpr !== undefined) { P.set.enPron = e.target.value; M.enPron(); M.save(); M.toast(e.target.value === 'ko' ? '영어 낱말에 한글 발음만 보여요' : e.target.value === 'ipa' ? '영어 낱말에 발음기호만 보여요' : '영어 낱말에 한글 발음과 발음기호를 함께 보여요'); }
      if (e.target.dataset.fs !== undefined) { P.set.fontSize = e.target.value; M.applyFonts(); }
      if (e.target.dataset.sfx !== undefined) { P.set.sfx = e.target.value; M.save(); M.sfx('win'); setTimeout(function () { M.sfx('win'); }, 400); }   // 처음엔 불러오는 중이라 한 번 더 들려준다
      M.save();
      if (s === 'bgm' || v === 'bgmVol') M.bgmTick();
    });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.dataset.a;
      if (a === 'langs') { d.close(); langSheet(); }
      else if (a === 'snd') { d.close(); soundCheck(b.dataset.lc, true); }
      else if (a === 'fs') { d.close(); FS.toggle(); }
      else if (a === 'inst') { d.close(); installSheet(); }
      else if (a === 'who') { d.close(); M.whoSheet(); }
      else if (a === 'export') exportBackup();
      else if (a === 'import') { d.close(); M.askPin('백업 불러오기', M.pickBackup); }
      else if (a === 'admin') { d.close(); M.openAdmin(); }
      else if (a === 'remote') { d.close(); M.Family.adminPanel(); }
      else if (a === 'master') { d.close(); if (M.Master.on()) M.Master.openWindow(); else M.Master.login(M.Master.openWindow); }
      else if (a === 'mtest') { d.close(); if (M.testMode) M.mtestPanel(); else M.mtestOpen(); }
      else if (a === 'admtab') { window.open(location.pathname + '?admin', '_blank'); }
      else if (a === 'family') { d.close(); M.Family.sheet(); }
      else if (a === 'push') { d.close(); if (M.Push) M.Push.sheet(); }
      else if (a === 'friends') { d.close(); M.Social.open(); }
      else if (a === 'stk') { d.close(); M.stickerAlbum(); }
      else if (a === 'move') { d.close(); M.Family.transferSheet(); }
      else if (a === 'reset') {
        d.close();
        var doReset = function () { M.confirm('모든 기록을 지울까요?', '배운 단계, 정원, 캐릭터, 꽃 포인트, 쿠폰이 모두 사라지고 되돌릴 수 없어요.', '모두 지우기', function () { M.reset(); location.reload(); }, true); };
        if (P.admin.pin) M.askPin('기록 지우기', doReset); else doReset();
      }
    });
  }
  function exportBackup() {
    try {
      var blob = new Blob([M.exportData()], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '말씨정원-백업-' + M.today() + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      M.toast('백업 파일을 저장했어요 (다운로드 폴더)');
    } catch (e) { M.toast('저장하지 못했어요'); }
  }
  M.pickBackup = function () {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try { M.importData(String(r.result)); P = M.P; M.toast('백업을 불러왔어요'); M.render(); }
        catch (e) { M.modal('<h3>불러오지 못했어요</h3><p>말씨정원 백업 파일이 맞는지 확인해 주세요.</p><button class="btn primary wide" data-close>확인</button>'); }
      };
      r.readAsText(f);
    };
    inp.click();
  };

  // ---------- 화면 꺼짐 방지 ----------
  M.wake = {
    lock: null, want: false,
    on: function () {
      M.wake.want = true;
      if (!P.set.wake || M.wake.lock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
      try { navigator.wakeLock.request('screen').then(function (l) { M.wake.lock = l; l.addEventListener('release', function () { M.wake.lock = null; }); }).catch(function () {}); } catch (e) {}
    },
    off: function () { M.wake.want = false; if (M.wake.lock) { try { M.wake.lock.release(); } catch (e) {} M.wake.lock = null; } }
  };
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { if (M.wake.want) M.wake.on(); dayCheck(); }
    else M.save();
  });
  window.addEventListener('pagehide', function () { M.save(); });

  // ---------- 전체화면·홈 화면 설치 ----------
  // PC(마우스가 주 입력인 기기)에서는 전체화면 버튼과 자동 전체화면을 쓰지 않습니다(사용자 요청 2026-12-14).
  function isPC(){try{return !matchMedia('(pointer: coarse)').matches&&!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent))}catch(e){return false}}
  var FS = {
    userExit: false,
    supported: function () { var d = document.documentElement; return !isPC() && !!(d.requestFullscreen || d.webkitRequestFullscreen) && !isStandalone() && !inFrame; },
    on: function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
    enter: function () {
      var d = document.documentElement;
      try { var r = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : (d.webkitRequestFullscreen && d.webkitRequestFullscreen()); if (r && r.catch) r.catch(function () {}); } catch (e) {}
    },
    exit: function () {
      try { var r = document.exitFullscreen ? document.exitFullscreen() : (document.webkitExitFullscreen && document.webkitExitFullscreen()); if (r && r.catch) r.catch(function () {}); } catch (e) {}
    },
    toggle: function () {
      if (!FS.supported()) { installSheet(); return; }   // 아이폰·iframe 처럼 전체화면이 막힌 곳은 설치 방법 안내
      if (FS.on()) { FS.userExit = true; FS.exit(); } else { FS.userExit = false; FS.enter(); }
    }
  };
  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; paintInstall(); });
  window.addEventListener('appinstalled', function () { installEvt = null; P.ui.installDismissed = true; M.save(); paintInstall(); M.toast('홈 화면에 설치했어요'); });
  function paintInstall() {
    var sa = isStandalone(), onFirst = !P.started || tab === 'learn';
    $('banner').classList.toggle('hidden', sa || inFrame || P.ui.installDismissed || !onFirst);
    $('bFs').classList.toggle('hidden', !FS.supported());
    var hi = $('hInst'); if (hi) hi.classList.toggle('hidden', sa);
    var top = $('bFsTop');
    if (top) {
      top.classList.toggle('hidden', sa || isPC());
      top.innerHTML = M.ic(FS.on() ? 'ic-fs-off' : 'ic-fs-on');
      top.setAttribute('aria-label', FS.on() ? '전체화면 끄기' : '전체화면 켜기');
    }
  }
  function doInstall() {
    var ev = installEvt; installEvt = null;
    try {
      ev.prompt();
      ev.userChoice.then(function (r) { if (r && r.outcome === 'accepted') { P.ui.installDismissed = true; M.save(); } paintInstall(); }).catch(function () {});
    } catch (e) { installSheet(); }
  }
  function installSheet() {
    if (isStandalone()) { M.toast('이미 홈 화면 앱으로 실행 중이에요'); return; }
    if (installEvt) { doInstall(); return; }
    var ua = navigator.userAgent;
    var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var samsung = /SamsungBrowser/i.test(ua), inapp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua);
    var mobile = /Android|Mobi/i.test(ua) || ios;
    var kbd = function (t) { return '<span class="kbd">' + t + '</span>'; };
    var how;
    if (location.protocol === 'file:') how = '<p>지금은 파일로 열려 있어서 설치할 수 없어요. 휴대폰 크롬에서 아래 주소로 열어 주세요.</p><p><b>immanueladmin1985-dev.github.io/my-apps/malssi-garden/</b></p>';
    else if (inapp) how = '<ol><li>오른쪽 아래(또는 위) ' + kbd('⋮') + ' 메뉴를 누르세요</li><li><b>다른 브라우저로 열기</b>(크롬)를 누르세요</li><li>열린 화면에서 다시 <b>설치하기</b>를 누르세요</li></ol>';
    else if (ios) how = '<ol><li>사파리 아래(아이패드는 위) ' + kbd('공유 ⬆') + ' 단추를 누르세요</li><li>메뉴를 올려 <b>홈 화면에 추가</b>를 누르세요</li><li>오른쪽 위 <b>추가</b>를 누르세요</li></ol><p>아이폰·아이패드는 홈 화면 앱으로 열어야 주소창 없이 넓게 보여요.</p>';
    else if (samsung) how = '<ol><li>아래 ' + kbd('≡') + ' 메뉴를 누르세요</li><li><b>현재 페이지 추가</b> → <b>홈 화면</b>을 누르세요</li></ol>';
    else if (mobile) how = '<ol><li>오른쪽 위 ' + kbd('⋮') + ' 메뉴를 누르세요</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누르세요</li><li>뜨는 창에서 <b>설치</b>를 누르세요</li></ol>';
    else how = '<ol><li>크롬·엣지 주소창 오른쪽의 ' + kbd('설치 ⊕') + ' 아이콘을 누르세요</li><li>없으면 ' + kbd('⋮') + ' 메뉴 → <b>앱 설치</b>(또는 <b>앱</b> → <b>이 사이트를 앱으로 설치</b>)를 누르세요</li></ol>';
    M.modal('<h3>홈 화면에 설치하기</h3><p>설치하면 아이콘으로 바로 열리고, 주소창 없이 화면을 넓게 쓸 수 있어요.</p>' + how + '<button class="btn primary wide" data-close>알겠어요</button>');
  }
  $('bInst').addEventListener('click', installSheet);
  $('bFs').addEventListener('click', FS.toggle);
  $('bLater').addEventListener('click', function () { P.ui.installDismissed = true; M.save(); paintInstall(); M.toast('첫 화면 아래와 설정에서 언제든 설치할 수 있어요'); });
  $('bFsTop').addEventListener('click', FS.toggle);
  // 전체화면이 단추가 아닌 방법(옆에서 밀어 뒤로 가기 등)으로 풀리면, 이번에는 다시 자동으로 켜지 않는다 (누를 때마다 화면 크기가 바뀌어 터치가 씹히던 문제)
  ;['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) { document.addEventListener(n, function () { if (!(document.fullscreenElement || document.webkitFullscreenElement)) FS.userExit = true; }); });
  document.addEventListener('click', function (e) {
    if (!P.set.autoFS || FS.userExit || FS.on() || !FS.supported()) return;
    if (e.target.closest && e.target.closest('#banner, #bFsTop')) return;
    FS.enter();
  }, true);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) { document.addEventListener(n, paintInstall); });

  // 길게 누를 때 뜨는 이미지 복사·저장 메뉴를 막는다 (글자 입력칸은 그대로 둔다)
  document.addEventListener('contextmenu', function (e) { if (!e.target.closest('input, textarea')) e.preventDefault(); });

  // ---------- 누르기 ----------
  document.addEventListener('click', function (e) {
    var t = e.target;
    var hp = t.closest('[data-help]'); if (hp) { M.help(hp.dataset.help); return; }
    var nb = t.closest('#nav [data-tab]'); if (nb) { M.sfx('tap'); M.go(nb.dataset.tab); return; }
    if (t.closest('#navQuest')) { M.sfx('tap'); quests(); return; }
    if (t.closest('#bTest')) { M.mtestPanel(); return; }
    if (t.closest('#bSet')) { settings(); return; }
    if (t.closest('#tStreakBox')) { quests(); return; }
    if (!t.closest('#learnView')) return;
    if (t.closest('[data-langs]')) { langSheet(); return; }
    var lb = t.closest('[data-lang]'); if (lb) { if (M.testMode) { var kl = M.KID_LANGS.indexOf(lb.dataset.lang) >= 0; if (!!P.kid !== kl) M.setKid(kl); } P.lang = lb.dataset.lang; M.save(); mapScrolled = false; M.render(); soundCheck(P.lang); return; }
    var nd = t.closest('.node'); if (nd) { stageSheet(nd.dataset.sid); return; }
    var ub = t.closest('[data-unit]'); if (ub) { P.ui.open = P.ui.open || {}; P.ui.open[ub.dataset.unit] = !P.ui.open[ub.dataset.unit]; M.save(); M.render(); return; }
    if (t.closest('#dCont')) { var L0 = window.LANGS[P.lang], pr0 = P.prog[P.lang], c0 = firstOpen(L0, pr0, false); var tg = contTarget(L0, pr0, c0); if (tg) M.startLesson(P.lang, tg); return; }
    if (t.closest('#dQuest') || t.closest('#dGoal')) { quests(); return; }
    var lt = t.closest('[data-lvtest]'); if (lt) { M.levelTest(P.lang, lt.dataset.lvtest, function () { mapScrolled = false; renderMap($('learnView')); }); return; }
    if (t.closest('#dReview')) { if (M.learnedCount(P.lang) >= 4) M.startLesson(P.lang, null); return; }
    if (t.closest('#dGame')) { M.weakBook(); return; }
    if (t.closest('#dReport')) { M.openReport(); return; }
    if (t.closest('#dWrong')) { if (M.wrongItems(P.lang).length) M.startLesson(P.lang, null, true); return; }
    var lvb = t.closest('[data-lv]'); if (lvb) { P.ui.lv = P.ui.lv || {}; P.ui.lv[P.lang] = lvb.dataset.lv; M.save(); mapScrolled = false; M.render(); return; }
    if (t.closest('#dWords')) { wordBook(); return; }
    if (t.closest('#dDiary')) { if (M.diaryReady && M.diaryReady()) M.diaryWrite(); else M.diaryBook(); return; }
    if (t.closest('#hInst')) installSheet();
  });

  // 레슨이 끝난 뒤
  M.afterLesson = function (S, first) {
    var ms = M.pendingMilestone();
    if (ms) M.toast('🔥 ' + ms[0] + '일 연속! 퀘스트에서 선물을 받아요');
    if (first && S.stage) {
      var L = window.LANGS[S.lang], last = L.stages.filter(function (s) { return s.unit === S.stage.unit; }).pop();
      if (last.id === S.stage.id) { var ulv = L.units[S.stage.unit].level || 'base', unum = L.units.slice(0, S.stage.unit + 1).filter(function (x) { return (x.level || 'base') === ulv; }).length; M.toast('🎉 ' + unum + '단원을 끝냈어요! (' + L.units[S.stage.unit].title + ')'); }
    }
  };

  // ---------- 하루가 바뀔 때 알림 차례대로 ----------
  var queue = [];
  M.queuePopup = function (f) { queue.push(f); setTimeout(runQueue, M.fast ? 0 : 300); };
  function runQueue() {
    if (document.querySelector('.dim') || document.body.classList.contains('in-lesson') || document.body.classList.contains('in-mini')) { setTimeout(runQueue, 400); return; }
    var f = queue.shift(); if (!f) return;
    f();
    setTimeout(runQueue, M.fast ? 0 : 400);   // 띄운 창이 닫힐 때까지 기다렸다가 다음 것을 띄운다
  }
  var lastCheck = '';
  function dayCheck() {
    if (!P.started) return;
    var t = M.today(); if (lastCheck === t) return; lastCheck = t;
    var s = M.checkStreak();
    if (s && s.kind === 'saved') queue.push(function () { return M.modal('<div class="center"><div class="tbig">🧊</div><h3>보호권이 연속 기록을 지켰어요</h3><p>보호권 ' + s.n + '개를 써서 <b>' + P.streak + '일</b> 연속 기록이 이어져요.</p><button class="btn primary wide" data-close>고마워요</button></div>'); });
    if (s && s.kind === 'lost') queue.push(function () { return M.modal('<div class="center"><img class="bigpet" src="' + M.petImg('sad') + '" alt=""><h3>연속 기록이 끊겼어요</h3><p>' + s.n + '일 연속 기록이 끝났어요. 괜찮아요, 오늘부터 다시 시작해요!</p><p class="hint">상점에서 연속 보호권을 사 두면 하루 빠져도 기록이 이어져요.</p><button class="btn primary wide" data-close>다시 시작하기</button></div>'); });
    M.dailyState();
    if (!P.daily.gift) queue.push(function () {
      P.daily.gift = true; M.save();
      return M.openChest({ water: 15, coins: 10 }, '오늘의 출석 선물');
    });
    P.gifts.forEach(function () { queue.push(function () { return M.showGifts(); }); });
    M.render();
    setTimeout(runQueue, M.fast ? 0 : 400);
  }

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  // ---------- 관리자 모드로 시작 ----------
  // 주소에 ?admin (또는 #admin)이 있으면 게임은 열지 않고 관리 화면만 연다. 이 창에서는 게임 기록을 저장하지 않는다 (게임 창과 따로 써도 섞이지 않게)
  M.adminOnly = /[?&#]admin\b/.test(location.search + location.hash);
  M.adminHome = function () {
    var el = $('adminHome'); if (!el) { el = document.createElement('div'); el.id = 'adminHome'; document.body.appendChild(el); }
    var F = M.Family ? M.Family.state() : {}, ok = M.Family && M.Family.isHusband() && F.mateUid;
    el.innerHTML = '<div class="ahwrap"><img src="icon-192.png" alt=""><h2>💌 관리자 모드</h2>' +
      (!M.Family || !F.ready ? '<p class="hint">가족 연결을 확인하는 중이에요…</p>' : ok ? '<p>' + esc(M.Family.mateName()) + ' 폰의 쿠폰·선물·공부 현황을 관리해요.</p><button class="btn primary wide big" data-ah="open">관리 화면 열기</button>' :
        '<p>관리자 모드는 <b>관리하는 사람 폰</b>으로 가족 연결을 한 뒤에 쓸 수 있어요.</p><button class="btn primary wide" data-ah="family">👨‍👩 가족 연결하기</button>') +
      '<button class="btn wide" data-ah="game">🎮 게임 열기</button><p class="hint">관리자 모드에서는 게임 기록을 바꾸지 않아요. 게임은 다른 창에서 함께 열어 둬도 괜찮아요.</p></div>';
    el.onclick = function (e) { var b = e.target.closest('[data-ah]'); if (!b) return; var k = b.dataset.ah; if (k === 'open') M.Family.adminPanel(); else if (k === 'family') M.Family.sheet(); else location.href = location.pathname; };
  };
  if (M.masterOnly && M.Master) {
    M.Master.startOnly();
  } else if (M.adminOnly) {
    M.save = function () {};   // 이 창은 게임 기록을 덮어쓰지 않는다
    document.body.classList.add('admin-only');
    M.adminHome();
    if (M.Family && M.Family.start) M.Family.start();
    if (M.Family) M.Family.whenReady(function () { M.adminHome(); if (M.Family.isHusband() && M.Family.state().mateUid) M.Family.adminPanel(); });
  } else if (M.testMode) {
    // 시험 모드: 가족·친구 연결과 서버 백업은 켜지 않는다 (시험 기록이 서버의 진짜 기록을 덮지 않게)
    document.body.classList.add('mtest');
    $('bTest').classList.remove('hidden');
    M.render();
    dayCheck();
  } else {
    M.render();
    dayCheck();
    if (M.Family && M.Family.start) M.Family.start();
    if (M.Social) M.Social.start();
    // 설정에서 "앱을 열면 관리자 모드로 시작"을 켰으면 관리 화면부터 연다 (닫으면 게임)
    if (M.Family && M.Family.pref('adminStart')) M.Family.whenReady(function () { if (M.Family.isHusband() && M.Family.state().mateUid) M.Family.adminPanel(); });
  }
  // 자동 점검용
  window.__malssi = M;
})();
