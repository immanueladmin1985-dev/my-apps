// 마스터 시험 모드 (말씨정원): 마스터로 로그인한 기기에서 ?mtest 로 연다.
//  - 시험용 기록(malssi-garden-mtest)을 따로 쓰므로 원래 기록과 서버의 기록은 바뀌지 않는다.
//  - 강의 단계, 주민과 놀이, 곤충 리그, 요리법이 모두 열리고, 재화도 넉넉히 채운다.
//  - 시험 도구에서 과목마다 진도를 골라 맞출 수 있다.
(function () {
  var M = window.M, esc = M.esc;
  var TEST_KEY = 'malssi-garden-mtest';

  // 게임 창에서 시험 모드를 새 창으로 연다 (막히면 지금 창에서)
  M.mtestOpen = function () {
    var url = location.pathname + '?mtest', w = null;
    try { w = window.open(url, 'malssi-mtest'); } catch (e) { w = null; }
    if (!w) location.href = url;
  };
  if (!M.testMode) return;

  // ---------- 가족·친구 연결은 쓰지 않는다 ----------
  var off = function () { M.toast('🧪 시험 모드에서는 가족·친구 연결을 쓰지 않아요'); };
  if (M.Family) { M.Family.start = function () {}; M.Family.backup = function () {}; M.Family.sheet = off; M.Family.transferSheet = off; M.Family.adminPanel = off; }
  if (M.Social) { M.Social.start = function () {}; M.Social.open = off; }

  // ---------- 모두 열기 ----------
  function unlockAll() {
    var P = M.P;
    if (M.gardenSetLv) M.gardenSetLv(40);
    var g = M.gardenState();
    ((M.SHOP && M.SHOP.CUSTOMERS) || []).forEach(function (c) { if ((g.friends[c.id] || 0) < 20) g.friends[c.id] = 20; });   // ♥5: 이야기와 놀이가 모두 열린다
    P.pet = P.pet || { lv: 1 }; if ((P.pet.lv || 1) < 30) { P.pet.lv = 30; P.pet.exp = 0; }
    P.house = P.house || { lv: 1 }; if (M.HOUSE_MAX) P.house.lv = M.HOUSE_MAX;
    if (M.recipeAll) M.recipeAll();
    if (P.water < 9999) P.water = 9999;
    if (P.coins < 99999) P.coins = 99999;
    if (P.fp < 9999) P.fp = 9999;
    M.save();
  }
  M.mtestSetup = function () {
    var P = M.P;
    if (!P.started) {   // 처음 화면(누가 배우나요 등)은 건너뛴다
      P.started = true; P.petName = P.petName || '말랑이'; P.lang = 'ja'; P.kid = false;
      P.set.goal = P.set.goal || 2; P.look = P.look || { ch: 'rabbit', grow: true };
    }
    if (!P.mtestInit) { P.mtestInit = 1; unlockAll(); }
    M.save();
  };

  // ---------- 과목별 진도 ----------
  var ALL = function () { return M.ADULT_LANGS.concat(M.KID_LANGS).filter(function (c) { return window.LANGS[c]; }); };
  function units(tr) { var us = []; tr.stages.forEach(function (st, i) { var last = us[us.length - 1]; if (!last || last.u !== st.unit) us.push({ u: st.unit, from: i, n: 0 }); us[us.length - 1].n++; }); return us; }
  function unitLabel(L, ui) { var lv = L.units[ui].level || 'base', num = L.units.slice(0, ui + 1).filter(function (x) { return (x.level || 'base') === lv; }).length; return { lv: lv, t: num + '단원 · ' + L.units[ui].title }; }
  function cutText(lang, tr, n) {
    var L = window.LANGS[lang];
    if (n <= 0) return '아직 시작 전';
    if (n >= tr.stages.length) return '모두 끝냄';
    var st = tr.stages[n - 1], us = units(tr).filter(function (x) { return x.u === st.unit; })[0], ul = unitLabel(L, st.unit);
    return M.lvName(lang, ul.lv) + ' ' + ul.t.split(' · ')[0] + ' ' + (n - us.from) + '단계까지';
  }
  function stageOpts(tr, k) {
    var x = units(tr)[k], h = '<option value="' + (x.from + x.n) + '">이 단원 전부 끝냄</option>';
    for (var j = 1; j < x.n; j++) h += '<option value="' + (x.from + j) + '">' + j + '단계 · ' + esc(tr.stages[x.from + j - 1].title) + '까지</option>';
    return h;
  }
  function langName(c) { var L = window.LANGS[c]; return L.flag + ' ' + (M.KID_LANGS.indexOf(c) >= 0 && c === 'ken' ? '아이 영어' : L.name); }

  M.mtestPanel = function () {
    var lang = ALL().indexOf(M.P.lang) >= 0 ? M.P.lang : 'ja';
    var d = M.modal('<div class="mtpanel"><h3>🧪 시험 도구</h3><p class="hint">시험용 기록이에요. 여기서 바꾼 것은 원래 기록과 서버에 남지 않아요.</p><div class="mtbody"></div></div>', { onClose: M.render });
    var body = d.querySelector('.mtbody');
    function paint() {
      var cuts = (M.progCuts && M.progCuts()) || {};
      // progCuts 는 지금 보이는 과목만 센다. 시험 모드는 여섯 과목이 모두 보이므로 그대로 쓴다
      var cur = cuts[lang] || {};
      body.innerHTML = '<h4>📚 과목별 진도</h4><div class="fcats mtlangs">' + ALL().map(function (c) { return '<button data-mtl="' + c + '" class="' + (c === lang ? 'on' : '') + '">' + esc(langName(c)) + '</button>'; }).join('') + '</div>' +
        '<p class="hint">과정마다 어디까지 끝낸 것으로 할지 골라요. 고른 단계 뒤의 기록은 지워져요.</p>' +
        M.progTracks(lang).map(function (tr) {
          var L = window.LANGS[lang], groups = {}, order = [];
          units(tr).forEach(function (x, k) { var ul = unitLabel(L, x.u); if (!groups[ul.lv]) { groups[ul.lv] = []; order.push(ul.lv); } groups[ul.lv].push('<option value="' + k + '">' + esc((tr.levels.length > 1 ? M.lvName(lang, ul.lv) + ' ' : '') + ul.t) + ' (' + x.n + '단계)</option>'); });
          var n = cur[tr.key] || 0;
          return '<div class="msajtr" data-mttr="' + esc(tr.key) + '"><b>' + (tr.key === 'main' ? '📗 본 과정' : '📘 ' + esc(tr.name)) + '</b>' + (tr.key === 'main' ? '<small>' + esc(tr.name) + '</small>' : '') +
            '<small>지금: <b>' + esc(cutText(lang, tr, n)) + '</b> · 모두 ' + tr.stages.length + '단계</small>' +
            '<div class="msajsel"><select data-mtu><option value="">그대로 두기</option><option value="none">처음부터 (하나도 안 함)</option><option value="all">모두 끝냄</option>' +
            order.map(function (lv) { return '<optgroup label="' + esc(M.lvName(lang, lv)) + '">' + groups[lv].join('') + '</optgroup>'; }).join('') + '</select>' +
            '<select data-mts disabled><option value="">단원을 먼저 골라요</option></select></div></div>';
        }).join('') +
        '<button class="btn primary wide" data-mtgo>📚 ' + esc(window.LANGS[lang].name) + ' 진도 맞추기</button>' +
        '<h4>🔓 모두 열기</h4><p class="hint">주민 친밀도, 가게 레벨, 집, 요리법, 재화를 다시 가득 채워요.</p><button class="btn wide" data-mtfill>🔓 다시 채우기</button>' +
        '<h4>🗂️ 시험 기록</h4><button class="btn wide" data-mtgame>🎮 원래 게임으로 가기</button><button class="btn danger wide" data-mtreset>🧹 시험 기록 처음부터</button>' +
        '<button class="btn ghost wide" data-close>닫기</button>';
    }
    paint();
    d.addEventListener('change', function (e) {
      var t = e.target; if (!t.matches('[data-mtu]')) return;
      var row = t.closest('[data-mttr]'), ss = row.querySelector('[data-mts]'), tr = M.progTracks(lang).filter(function (x) { return x.key === row.dataset.mttr; })[0];
      if (!t.value || t.value === 'none' || t.value === 'all') { ss.innerHTML = '<option value="">' + (t.value === 'none' ? '하나도 안 한 것으로' : t.value === 'all' ? '모든 단계를 끝낸 것으로' : '단원을 먼저 골라요') + '</option>'; ss.disabled = true; }
      else { ss.innerHTML = stageOpts(tr, +t.value); ss.disabled = false; }
    });
    d.addEventListener('click', function (e) {
      var l = e.target.closest('[data-mtl]'); if (l) { lang = l.dataset.mtl; paint(); return; }
      if (e.target.closest('[data-mtgo]')) {
        var n = 0;
        Array.prototype.forEach.call(body.querySelectorAll('[data-mttr]'), function (row) {
          var uv = row.querySelector('[data-mtu]').value; if (!uv) return;
          var tr = M.progTracks(lang).filter(function (t) { return t.key === row.dataset.mttr; })[0]; if (!tr) return;
          M.progSet(lang, tr.key, uv === 'none' ? 0 : uv === 'all' ? tr.stages.length : +row.querySelector('[data-mts]').value); n++;
        });
        if (!n) { M.toast('바꿀 과정을 하나 이상 골라 주세요'); return; }
        M.save(); M.toast('📚 ' + window.LANGS[lang].name + ' 진도를 맞췄어요'); paint(); return;
      }
      if (e.target.closest('[data-mtfill]')) { unlockAll(); M.paintTop(); M.toast('🔓 모두 다시 채웠어요'); return; }
      if (e.target.closest('[data-mtgame]')) { location.href = location.pathname; return; }
      if (e.target.closest('[data-mtreset]')) {
        M.confirm('시험 기록을 처음부터 할까요?', '시험용 기록만 지워지고, 원래 기록은 그대로예요. 다시 열면 모든 컨텐츠가 열린 상태로 시작해요.', '처음부터', function () {
          M.save = function () {}; try { localStorage.removeItem(TEST_KEY); } catch (er) {} location.reload();
        }, true);
      }
    });
  };
})();
