// 마스터 창 (말씨정원): 앱을 운영하는 사람이 모든 가족과 친구를 한눈에 보고 관리한다.
//  - 마스터 비밀번호는 Firebase 콘솔의 masterKey 에만 있다. 이 기기 계정을 masters/<uid> 에 비밀번호와 함께 올려서 권한을 얻는다 (규칙이 비교한다).
//  - 각 가족의 관리자가 '마스터에게 보여 주기' 범위를 정한다. 숨긴 자리는 서버 규칙이 막으므로 여기서는 "숨겼어요"로만 보인다.
//  - ?master 주소로 열면 게임은 열지 않고 마스터 창만 연다. 이 창에서는 게임 기록을 저장하지 않는다.
(function () {
  var M = window.M, esc = M.esc;
  var KEY = 'malssi-master';
  var ST = load();
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }
  M.Master = {};
  M.masterOnly = /[?&#]master\b/.test(location.search + location.hash);
  function fx() { return M.Family && M.Family.fx && M.Family.fx(); }
  function uid() { return M.Family && M.Family.uid && M.Family.uid(); }
  M.Master.on = function () { return !!ST.on; };

  // ---------- 로그인 ----------
  M.Master.login = function (after) {
    var d = M.modal('<h3>👑 마스터 로그인</h3><p class="hint">마스터 비밀번호를 넣어 주세요. 이 기기는 다음부터 자동으로 마스터로 열려요.</p>' +
      '<label class="fld">비밀번호<input id="msPw" type="password" autocomplete="current-password" maxlength="64"></label><p class="fmsg hint"></p>' +
      '<button class="btn primary wide" data-ms>들어가기</button><button class="btn ghost wide" data-close>닫기</button>');
    var inp = d.querySelector('#msPw'), msg = d.querySelector('.fmsg');
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 100);
    function go() {
      var pw = inp.value; if (!pw) { msg.textContent = '비밀번호를 넣어 주세요'; return; }
      msg.textContent = '확인하는 중…';
      // 콘솔에서 masterKey 를 숫자로 넣었으면(따옴표 없이) 규칙은 문자와 숫자를 다르게 보므로, 숫자 비밀번호는 숫자로도 한 번 더 시도한다
      M.Family.ensureUser().then(function () { return fx().set('masters/' + uid(), pw).catch(function (e) { if (/^\d{1,15}$/.test(pw)) return fx().set('masters/' + uid(), Number(pw)); throw e; }); })
        .then(function () { ST.on = true; store(); d.close(); M.toast('👑 마스터로 들어왔어요'); if (after) after(); })
        .catch(function (e) { msg.innerHTML = /permission|denied/i.test(String(e && (e.code || e.message))) ? '비밀번호가 맞지 않아요. (처음이라면 Firebase 콘솔에 masterKey 를 먼저 넣어 주세요)' : M.Family.explain(e); });
    }
    d.querySelector('[data-ms]').onclick = go;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  };
  M.Master.logout = function () {
    var u = uid(); ST.on = false; store();
    if (u && fx()) fx().remove('masters/' + u).catch(function () {});
    M.toast('이 기기의 마스터 로그인을 풀었어요');
  };
  // 게임 창에서: 새 창 없이 지금 창에서 마스터 화면으로 들어간다 (사용자 요청 2026-12-15)
  M.Master.openWindow = function () { M.save(); location.href = location.pathname + '?master'; };

  // ---------- 데이터 ----------
  var people = {}, fams = {}, offPeople = null;
  function isOnline(p) { return p && p.on && Date.now() - p.on < 3 * 60000; }
  function ago(t) {
    if (!t) return '기록 없음'; var m = Math.round((Date.now() - t) / 60000);
    return m < 2 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전';
  }
  function famOf(fid) { return fid ? Object.keys(people).filter(function (u) { return people[u].fid === fid; }) : []; }
  function adminOf(fid) { return famOf(fid).filter(function (u) { return people[u].role === 'husband'; })[0]; }
  function roleLabel(u) {
    var p = people[u]; if (!p.fid) return '🙋 가족 없음';
    if (p.role === 'husband') return '💌 관리자' + (p.kids ? ' · ' + p.kids + '명 관리' : '');
    return adminOf(p.fid) ? '📚 배우는 사람' : '🙋 혼자 (마스터 관리)';
  }
  function solo(u) { var p = people[u]; return !p.fid || (p.role !== 'husband' && !adminOf(p.fid)); }
  function flag(lang) { var L = window.LANGS && window.LANGS[lang]; return L ? (L.flag || '') + ' ' + (L.name || lang) : ''; }
  function nameOf(u) { var p = people[u] || {}; return p.name || '이름 없음'; }
  // 가족마다 공개 범위·기다리는 쿠폰 수를 읽어 둔다 (숨긴 가족은 읽기가 막힌다)
  function loadFam(fid) {
    if (!fid || fams[fid]) return Promise.resolve(fams[fid]);
    var f = fams[fid] = { share: 'all', state: {}, pub: {}, members: {}, loading: true };
    return fx().get('families/' + fid + '/share').then(function (s) { f.share = typeof s === 'string' ? s : 'all'; })
      .catch(function () { f.share = 'name'; })
      .then(function () { return fx().get('families/' + fid + '/members').then(function (m) { f.members = m || {}; }).catch(function () {}); })
      .then(function () { return f.share === 'name' ? null : fx().get('families/' + fid + '/pub').then(function (v) { f.pub = v || {}; }).catch(function () {}); })
      .then(function () { return f.share !== 'all' ? null : fx().get('families/' + fid + '/state').then(function (v) { f.state = v || {}; }).catch(function () {}); })
      .then(function () { f.loading = false; return f; });
  }
  function waiting(u) {
    var p = people[u], f = p && fams[p.fid], s = f && f.state && f.state[u]; if (!s) return 0;
    return (s.coupons || []).filter(function (c) { return c.status === 'wait'; }).length + (s.requests || []).length;
  }

  // ---------- 마스터 창 ----------
  var view = null, tab = 'people', flt = 'all', q = '';
  M.Master.panel = function () {
    if (!ST.on) { M.Master.login(M.Master.panel); return; }
    if (view && view.isConnected) return;
    var d = view = M.modal('<div class="admin mspage"><div class="ahead"><h3>👑 마스터 <small>모든 가족과 친구</small></h3><button class="btn ahome" data-close>' + (M.masterOnly ? '✕ 닫기' : '🎮 게임으로') + '</button></div>' +
      '<p class="rsub hint">불러오는 중…</p><div class="tabs atabs">' + [['people', '👥 사람 목록'], ['todo', '📬 할 일'], ['bug', '🐞 신고'], ['etc', '⚙️ 설정']].map(function (t) { return '<button data-mt="' + t[0] + '">' + t[1] + '</button>'; }).join('') +
      '</div><div class="abody"></div></div>', { cls: 'adminpage', sticky: true, onClose: function () { if (M.Report) M.Report.unmountMaster(); if (offPeople) offPeople(); offPeople = null; view = null; if (M.masterOnly) M.Master.home(); } });
    var body = d.querySelector('.abody'), sub = d.querySelector('.rsub');
    function paint() {
      Array.prototype.forEach.call(d.querySelectorAll('[data-mt]'), function (b) { b.classList.toggle('on', b.dataset.mt === tab); });
      var n = Object.keys(people).length, on = Object.keys(people).filter(function (u) { return isOnline(people[u]); }).length;
      if (!sub.classList.contains('lostbox')) sub.textContent = '사람 ' + n + '명 · 지금 접속 ' + on + '명';
      if (tab === 'people' && document.activeElement && document.activeElement.id === 'msQ') { paintList(); return; }
      if (tab === 'bug') { if (!body.querySelector('.mrepbox') && M.Report) { body.innerHTML = '<div class="mrepbox"></div>'; M.Report.mountMaster(body.querySelector('.mrepbox')); } return; }
      if (M.Report) M.Report.unmountMaster();
      body.innerHTML = tab === 'people' ? peopleHtml() : tab === 'todo' ? todoHtml() : etcHtml();
    }
    function paintList() { var l = body.querySelector('.mslist'); if (l) l.innerHTML = listHtml(); }
    // 이 기기 계정이 서버에 마스터로 등록되어 있는지 본다. 브라우저를 바꾸거나 앱 데이터가 지워지면 기기 계정이 새로 생겨 등록이 풀린다
    function checkReg() {
      return fx().get('masters/' + uid()).then(function (v) { if (v == null && d.isConnected) lost(); }, function () {});
    }
    function lost() {
      sub.innerHTML = '<span class="mslost">⚠️ 이 기기의 마스터 등록이 풀렸어요. 비밀번호로 다시 로그인하면 사람 목록과 신고가 보여요.</span><button class="btn primary" data-mrelogin>👑 다시 로그인</button>';
      sub.classList.add('lostbox');
    }
    M.Master.lost = lost;
    M.Family.ensureUser().then(function () { if (!d.isConnected) return; checkReg(); offPeople = fx().on('people', function (v) {
      people = v || {};
      // 마스터 자신과, 복구 핀으로 새 기기로 옮겨 간 예전 기록은 목록에서 뺀다
      delete people[uid()];
      Object.keys(people).forEach(function (u) { if (people[u] && people[u].moved) delete people[u]; });
      var fids = {}; Object.keys(people).forEach(function (u) { if (people[u].fid) fids[people[u].fid] = 1; });
      Promise.all(Object.keys(fids).map(loadFam)).then(function () { if (d.isConnected) paint(); });
      paint();
    }); }).catch(function (e) { sub.innerHTML = M.Family.explain(e); });
    d.addEventListener('input', function (e) { if (e.target.id === 'msQ') { q = e.target.value.trim(); paintList(); } });
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-mrelogin]')) { M.Master.login(function () { d.close(); setTimeout(M.Master.panel, 200); }); return; }
      var t = e.target.closest('[data-mt]'); if (t) { tab = t.dataset.mt; body.scrollTop = 0; paint(); return; }
      var f = e.target.closest('[data-mf]'); if (f) { flt = f.dataset.mf; paint(); return; }
      var c = e.target.closest('[data-mp]'); if (c) { M.Master.person(c.dataset.mp); return; }
      var m = e.target.closest('[data-mman]'); if (m) { manage(m.dataset.mman); return; }
      if (e.target.closest('[data-mreload]')) { fams = {}; var fids = {}; Object.keys(people).forEach(function (u) { if (people[u].fid) fids[people[u].fid] = 1; }); Promise.all(Object.keys(fids).map(loadFam)).then(paint); return; }
      if (e.target.closest('[data-mlogout]')) { M.confirm('마스터 로그아웃', '이 기기의 마스터 권한을 풀어요. 다시 쓰려면 비밀번호가 필요해요.', '로그아웃', function () { M.Master.logout(); d.close(); }, true); }
    });
    paint();
    return d;
  };
  function peopleHtml() {
    var chips = [['all', '전체'], ['fam', '가족별'], ['solo', '짝 없는 사람'], ['on', '접속 중']];
    return '<div class="mstool"><input id="msQ" type="search" placeholder="🔍 이름으로 찾기" value="' + esc(q) + '" autocomplete="off"><div class="fcats">' +
      chips.map(function (c) { return '<button data-mf="' + c[0] + '" class="' + (flt === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div></div><div class="mslist">' + listHtml() + '</div>';
  }
  function card(u) {
    var p = people[u], w = waiting(u), f = fams[p.fid];
    return '<button class="mscard' + (isOnline(p) ? ' on' : '') + '" data-mp="' + esc(u) + '">' + (w ? '<b class="nbadge">' + w + '</b>' : '') +
      '<img src="' + M.lookImg(p.ch || 'rabbit') + '" alt=""><span class="msin"><b>' + esc(nameOf(u)) + (p.kid ? ' <small class="mskid">아이</small>' : '') + '</b>' +
      '<small>' + roleLabel(u) + '</small><small>' + (isOnline(p) ? '🟢 접속 중' : '⚪ ' + ago(p.at)) + (p.lv ? ' · 마을 Lv.' + p.lv : '') + '</small>' +
      (p.lang ? '<small>' + flag(p.lang) + '</small>' : '') + (f && f.share !== 'all' ? '<small class="mslock">🔒 ' + (f.share === 'study' ? '공부 기록만 공개' : '이름만 공개') + '</small>' : '') + '</span></button>';
  }
  function listHtml() {
    var us = Object.keys(people).filter(function (u) { return !q || nameOf(u).indexOf(q) >= 0; });
    if (flt === 'solo') us = us.filter(solo);
    if (flt === 'on') us = us.filter(function (u) { return isOnline(people[u]); });
    us.sort(function (a, b) { return (isOnline(people[b]) ? 1 : 0) - (isOnline(people[a]) ? 1 : 0) || (people[b].at || 0) - (people[a].at || 0); });
    if (!us.length) return '<p class="hint center">' + (Object.keys(people).length ? '조건에 맞는 사람이 없어요' : '아직 등록된 사람이 없어요. 가족이나 친구를 연결하면 여기에 나와요.') + '</p>';
    if (flt !== 'fam') return '<div class="msgrid">' + us.map(card).join('') + '</div>';
    // 가족별: 관리자 이름으로 묶고, 혼자 하는 사람은 따로 모은다
    var groups = {}, lone = [];
    us.forEach(function (u) { if (solo(u)) lone.push(u); else (groups[people[u].fid] = groups[people[u].fid] || []).push(u); });
    var h = Object.keys(groups).map(function (fid) {
      var a = adminOf(fid), list = groups[fid].sort(function (x, y) { return (people[x].role === 'husband' ? 0 : 1) - (people[y].role === 'husband' ? 0 : 1); });
      return '<h4 class="msfam">🏠 ' + esc(a ? nameOf(a) + '네 가족' : '가족') + ' <small>' + famOf(fid).length + '명</small></h4><div class="msgrid">' + list.map(card).join('') + '</div>';
    }).join('');
    if (lone.length) h += '<h4 class="msfam">🙋 혼자 하는 사람 <small>마스터가 관리해요</small></h4><div class="msgrid">' + lone.map(card).join('') + '</div>';
    return h;
  }
  function todoHtml() {
    var rows = [];
    Object.keys(people).forEach(function (u) {
      var p = people[u], f = fams[p.fid], s = f && f.state && f.state[u]; if (!s) return;
      (s.coupons || []).filter(function (c) { return c.status === 'wait'; }).forEach(function (c) { rows.push({ u: u, at: c.at, h: '🎟️ 쿠폰 <b>' + esc(c.e) + ' ' + esc(c.name) + '</b> · ' + M.fmt(c.price) + '점' }); });
      (s.requests || []).forEach(function (r) { rows.push({ u: u, at: r.at, h: '🙋 신청 <b>' + esc(r.e) + ' ' + esc(r.name) + '</b>' + (r.won ? ' · ' + M.fmt(r.won) + '원' : '') }); });
    });
    rows.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    return '<p class="hint">"전부 보여 주기"로 둔 가족의 기다리는 쿠폰과 선물 신청을 모았어요. 관리자가 있는 가족은 관리자가 먼저 처리해요.</p>' +
      (rows.length ? rows.map(function (r) { return '<div class="acoupon"><img class="mstimg" src="' + M.lookImg(people[r.u].ch || 'rabbit') + '" alt=""><div class="an"><b>' + esc(nameOf(r.u)) + '</b><small>' + r.h + '</small></div><button class="btn primary" data-mman="' + esc(r.u) + '">관리하기</button></div>'; }).join('') : '<p class="hint center">기다리는 일이 없어요 🎉</p>') +
      '<button class="btn ghost wide" data-mreload>🔄 다시 불러오기</button>';
  }
  function etcHtml() {
    return '<h4>이 기기</h4><p>이 기기는 마스터로 로그인되어 있어요.</p><button class="btn wide" data-mlogout>🔓 마스터 로그아웃</button>' +
      '<h4>비밀번호 바꾸기</h4><p class="hint">Firebase 콘솔 › Realtime Database › 데이터에서 <b>masterKey</b> 값을 바꾸면 돼요. 바꾸면 모든 기기에서 다시 로그인해야 해요.</p>' +
      '<h4>공개 범위</h4><p class="hint">각 가족의 관리자가 관리자 모드 › 설정에서 정해요. "전부 보여 주기"인 가족만 마스터가 쿠폰·선물을 대신 관리할 수 있어요.</p>';
  }
  function manage(u) {
    var p = people[u]; if (!p || !p.fid) return;
    var f = fams[p.fid]; if (!f || f.share !== 'all') { M.toast('🔒 이 가족은 마스터에게 선물 관리를 열어 두지 않았어요'); return; }
    M.Family.adminPanel({ target: { fid: p.fid, uid: u, name: nameOf(u) } });
  }

  // ---------- 한 사람 정보 ----------
  M.Master.person = function (u) {
    var p = people[u]; if (!p) return;
    var d = M.modal('<div class="msperson"><p class="hint center">불러오는 중…</p></div>', { page: true, cls: 'mspersonpage' });
    var box = d.querySelector('.msperson');
    (p.fid ? loadFam(p.fid) : Promise.resolve(null)).then(function (f) {
      if (!d.isConnected) return;
      var pub = f && f.pub && f.pub[u], st = f && f.state && f.state[u], share = f ? f.share : 'all';
      var lock = function (what) { return '<p class="mslock">🔒 관리자가 ' + what + ' 숨겼어요</p>'; };
      var h = '<div class="mshead"><img src="' + M.lookImg(p.ch || 'rabbit') + '" alt=""><div><h3>' + esc(nameOf(u)) + (p.kid ? ' <small class="mskid">아이 모드</small>' : '') + '</h3>' +
        '<p>' + roleLabel(u) + '</p><p class="hint">' + (isOnline(p) ? '🟢 지금 접속 중' : '⚪ 마지막 접속 ' + ago(p.at)) + (p.lang ? ' · ' + flag(p.lang) : '') + (p.lv ? ' · 마을 Lv.' + p.lv : '') + '</p></div></div>';
      // 가족
      if (p.fid) {
        var mates = famOf(p.fid).filter(function (x) { return x !== u; });
        h += '<h4>🏠 가족</h4>' + (mates.length ? '<div class="msgrid">' + mates.map(card).join('') + '</div>' : '<p class="hint">같은 가족에 다른 사람이 없어요.</p>');
      }
      h += recoverHtml(u);
      if (p.role !== 'husband') h += adjustHtml(u, f);
      if (p.role === 'husband') { h += '<p class="hint">관리자는 공부 기록이 없어요. 위의 가족 카드를 누르면 배우는 사람의 정보를 볼 수 있어요.</p>'; box.innerHTML = h + '<button class="btn ghost wide" data-close>닫기</button>'; return; }
      // 공부
      h += '<h4>📚 공부</h4>';
      if (share === 'name') h += lock('공부 기록을');
      else if (!pub) h += '<p class="hint">아직 공부 기록이 올라오지 않았어요.</p>';
      else {
        var days = pub.days || [], mx = Math.max(1, Math.max.apply(null, days.map(function (x) { return x.l || 0; }).concat([1])));
        h += '<div class="astats"><div><b>' + (pub.streak || 0) + '일</b><small>연속 공부</small></div><div><b>' + (pub.best || 0) + '일</b><small>최고 기록</small></div><div><b>' + (pub.week || 0) + '/7</b><small>이번 주</small></div><div><b>' + (pub.lessons || 0) + '판</b><small>모든 레슨</small></div></div>' +
          (days.length ? '<h4>최근 2주 레슨 수</h4><div class="chart">' + days.map(function (x) { return '<div class="cb"><i style="height:' + Math.round((x.l || 0) / mx * 100) + '%"></i><span>' + (x.l || '') + '</span><small>' + (+String(x.d).slice(8)) + '</small></div>'; }).join('') + '</div>' : '') +
          '<h4>익힌 단어</h4><div class="astats">' + Object.keys(pub.learned || {}).filter(function (c) { return M.showLang(c, pub.learned[c]); }).map(function (c) { var L = window.LANGS[c]; return '<div><b>' + (pub.learned[c] || 0) + '개</b><small>' + (L.flag || '') + ' ' + L.name + '</small></div>'; }).join('') + '</div>' +
          (pub.report && M.reportHtml ? '<h4>📊 이번 주 리포트</h4>' + M.reportHtml(pub.report, nameOf(u)) : '');
      }
      // 선물
      h += '<h4>🎁 선물·쿠폰</h4>';
      if (share !== 'all') h += lock('선물·쿠폰을');
      else if (!st) h += '<p class="hint">아직 선물 정보가 올라오지 않았어요.</p>';
      else {
        var wc = (st.coupons || []).filter(function (c) { return c.status === 'wait'; }), rq = st.requests || [], rw = st.rewards || [];
        h += '<p>꽃 포인트 <b>' + M.fmt(st.fp) + '점</b> · 코인 ' + M.fmt(st.coins) + '</p>' +
          '<p>기다리는 쿠폰 <b>' + wc.length + '개</b>' + (wc.length ? ': ' + wc.map(function (c) { return esc(c.e + ' ' + c.name); }).join(', ') : '') + '</p>' +
          '<p>선물 신청 <b>' + rq.length + '개</b>' + (rq.length ? ': ' + rq.map(function (c) { return esc(c.e + ' ' + c.name); }).join(', ') : '') + '</p>' +
          '<p>선물 목록 ' + rw.length + '개' + (rw.length ? ': ' + rw.slice(0, 8).map(function (c) { return esc(c.e + ' ' + c.name + ' ' + c.price + '점'); }).join(', ') : '') + '</p>' +
          '<button class="btn primary wide" data-mman="' + esc(u) + '">🎁 선물·쿠폰·칭찬 관리하기</button>' + (adminOf(p.fid) ? '<p class="hint">이 가족에는 관리자가 있어요. 꼭 필요할 때만 대신 처리해 주세요.</p>' : '');
      }
      box.innerHTML = h + '<button class="btn ghost wide" data-close>닫기</button>';
    });
    d.addEventListener('click', function (e) {
      var c = e.target.closest('[data-mp]'); if (c) { d.close(); M.Master.person(c.dataset.mp); return; }
      var m = e.target.closest('[data-mman]'); if (m) manage(m.dataset.mman);
      var rp = e.target.closest('[data-mrpin]'); if (rp) makeRpin(rp.dataset.mrpin);
      var aj = e.target.closest('[data-madj]'); if (aj) M.Master.adjust(u, aj.dataset.madj);
    });
  };
  // ---------- 기록 복구 핀 ----------
  // 앱을 지웠거나 폰을 바꾼 사람에게 보낼 핀. 새 기기에서 '핀으로 기록 받기'에 넣으면 서버 백업(backups/<uid>)과 가족·친구 연결이 새 기기로 옮겨 간다.
  // 마스터는 백업 내용을 읽지 못하고(규칙), 핀(rpins)만 만든다
  function recoverHtml(u) {
    var bk = (people[u] || {}).bk;
    return '<h4>💾 기록 복구</h4>' +
      '<p class="hint">' + (bk && bk.at ? '서버 백업: <b>' + ago(bk.at) + '</b> (' + Math.max(1, Math.round((bk.size || 0) / 1024)) + 'KB)' : '아직 서버 백업이 없어요. 이 사람이 새 버전 앱을 열어 두면 몇 분 안에 자동으로 백업돼요.') + '</p>' +
      '<button class="btn wide" data-mrpin="' + esc(u) + '">🔑 복구 핀 만들기</button>' +
      '<p class="hint">앱을 지웠거나 새 폰으로 바꿨을 때 이 핀을 보내 주세요. 새 기기에서 핀을 넣으면 ' + (bk && bk.at ? '마지막 백업 기록과 ' : '') + '가족·친구 연결을 그 기기로 옮겨요. 30분 동안 쓸 수 있어요.</p>';
  }
  function makeRpin(u) {
    var p = people[u]; if (!p || !fx()) return;
    var a = new Uint8Array(6); crypto.getRandomValues(a);
    var pin = Array.prototype.map.call(a, function (x) { return String(x % 10); }).join(''), show = pin.slice(0, 3) + ' ' + pin.slice(3);
    M.Family.ensureUser().then(function () {
      return fx().set('rpins/' + pin, { uid: u, fid: p.fid || '', role: p.role || '', name: nameOf(u), by: uid(), at: Date.now() });
    }).then(function () {
      var txt = '[말씨정원 기록 복구 핀] ' + show + '\n' +
        '1. 말씨정원 앱을 열어요.\n2. 오른쪽 위 톱니바퀴(설정) › 📱 다른 기기에서 이어하기 › 🔢 핀으로 기록 받기를 눌러요.\n3. 위의 숫자 6자리를 넣으면 끝이에요.\n(30분 안에 넣어 주세요)';
      var d = M.modal('<div class="center"><h3>🔑 복구 핀</h3><p><b>' + esc(nameOf(u)) + '</b>에게 아래 메시지를 그대로 보내 주세요.</p><div class="fpin">' + show + '</div>' +
        '<textarea class="msrpmsg" readonly rows="6">' + esc(txt) + '</textarea>' +
        '<button class="btn primary wide" data-rpcopy>📋 메시지 복사하기</button>' + (navigator.share ? '<button class="btn wide" data-rpshare>📤 바로 보내기</button>' : '') +
        '<p class="hint">' + (p.bk && p.bk.at ? '마지막 백업(' + ago(p.bk.at) + ')으로 되돌아가요.' : '이 사람은 아직 서버 백업이 없어서 게임 기록은 옮겨지지 않고, 가족·친구 연결만 옮겨져요.') + '</p>' +
        '<button class="btn ghost wide" data-close>닫기</button></div>');
      d.addEventListener('click', function (e) {
        if (e.target.closest('[data-rpcopy]')) {
          var ta = d.querySelector('.msrpmsg'), ok = function () { M.toast('📋 복사했어요. 메신저에 붙여 넣어 보내 주세요'); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { ta.select(); try { document.execCommand('copy'); ok(); } catch (e2) {} });
          else { ta.select(); try { document.execCommand('copy'); ok(); } catch (e2) {} }
        }
        if (e.target.closest('[data-rpshare]')) navigator.share({ text: txt }).catch(function () {});
      });
    }).catch(function (e) { M.toast(M.Family.explain(e)); });
  }

  // ---------- 기록 조정: 레벨·강의 진도·우편 선물 ----------
  // 그 사람 폰으로 요청(families/<fid>/cmds/<uid>, by: 'master')을 보내면 그 폰의 앱이 열릴 때 반영한다(family.js apply).
  // 지금 값은 그 폰이 올린 state(plv·hlv·blv·pg 등)에서 읽는다. 고르지 않은 칸은 "그대로 두기"라 바뀌지 않는다
  function adjustHtml(u, f) {
    var p = people[u], h = '<h4>🛠️ 기록 조정</h4>';
    if (!p.fid) return h + '<p class="hint">가족이나 친구 연결이 없는 사람이라 서버로 요청을 보낼 수 없어요.</p>';
    if (f && (f.share === 'study' || f.share === 'name')) return h + '<p class="mslock">🔒 관리자가 마스터에게 기록 관리를 열어 두지 않았어요 ("전부 보여 주기"일 때만 쓸 수 있어요)</p>';
    return h + '<p class="hint">레벨과 강의 진도를 원하는 값으로 맞추거나, 물건을 골라 우편으로 보내요. 기록을 잃어버린 사람을 되돌려 줄 때 써요.</p>' +
      '<div class="row3 msajbtns"><button class="btn" data-madj="lv">⭐ 레벨</button><button class="btn" data-madj="prog">📚 강의 진도</button><button class="btn" data-madj="mail">📮 우편 보내기</button></div>';
  }
  M.Master.adjust = function (u, firstTab) {
    var p = people[u]; if (!p || !p.fid || !fx()) return;
    var f = fams[p.fid]; if (f && (f.share === 'study' || f.share === 'name')) { M.toast('🔒 이 가족은 마스터에게 기록 관리를 열어 두지 않았어요'); return; }
    var base = 'families/' + p.fid + '/', S = (f && f.state && f.state[u]) || null, pend = {}, tab = firstTab || 'lv', lang = '', dirty = false;
    var mk = { cat: 'cur', q: '', pick: {}, msg: '' }, I = function () { return (M.GATHER && M.GATHER.ITEMS) || {}; }, offs = [];
    var d = M.modal('<div class="admin mspage msaj"><div class="ahead"><h3>🛠️ 기록 조정 <small>' + esc(nameOf(u)) + '</small></h3><button class="btn ahome" data-close>✕ 닫기</button></div><p class="rsub hint">불러오는 중…</p><div class="tabs atabs">' +
      [['lv', '⭐ 레벨'], ['prog', '📚 강의 진도'], ['mail', '📮 우편 보내기']].map(function (t) { return '<button data-ajt="' + t[0] + '">' + t[1] + '</button>'; }).join('') +
      '</div><div class="abody"></div></div>', { cls: 'adminpage', sticky: true, onClose: function () { offs.forEach(function (o) { o(); }); } });
    var body = d.querySelector('.abody'), sub = d.querySelector('.rsub');
    function paintSub() {
      var n = Object.keys(pend).length;
      sub.innerHTML = (S ? '이 사람 폰의 마지막 소식: ' + ago(S.at) : '이 사람 폰에서 아직 기록이 올라오지 않았어요') + (n ? '<br><b>반영을 기다리는 요청 ' + n + '개</b> (그 사람이 앱을 열면 반영돼요)' : '');
    }
    function paint(fromServer) {
      paintSub();
      Array.prototype.forEach.call(d.querySelectorAll('[data-ajt]'), function (b) { b.classList.toggle('on', b.dataset.ajt === tab); });
      if (fromServer && (dirty || (tab === 'mail' && document.activeElement && body.contains(document.activeElement)))) {   // 고르는 중에는 다시 그리지 않는다 (보내기 단추만 맞춘다)
        Array.prototype.forEach.call(body.querySelectorAll('[data-ajsend]'), function (b) { b.disabled = !ready(); });
        if (ready()) Array.prototype.forEach.call(body.querySelectorAll('.mslock'), function (x) { x.remove(); });
        return;
      }
      body.innerHTML = tab === 'lv' ? lvHtml() : tab === 'prog' ? progHtml() : mailHtml();
      if (tab === 'mail') paintMail();
    }
    // 옛 버전 앱은 모르는 요청을 반영하지 않고 지워 버리므로, 새 버전이 지금 값(pg)을 올린 뒤에만 보낸다
    var READY_MSG = '이 사람 폰의 앱이 아직 새 버전으로 열리지 않았어요. 앱을 완전히 껐다가 다시 열게 해 주세요. 새 버전이 열리면 여기에 지금 값이 보이고, 그때부터 보낼 수 있어요.';
    function ready() { return !!(S && S.pg); }
    function old() { return ready() ? '' : '<p class="mslock">🔒 ' + READY_MSG + '</p>'; }
    var keep = function (txt) { return '<option value="">' + (txt ? '그대로 · 지금 ' + txt : '그대로 두기') + '</option>'; };
    function lvHtml() {
      var s = S || {}, inv = (s.inv && s.inv.item) || {}, Is = I();
      var opts = function (lo, hi, lab) { var h = ''; for (var i = lo; i <= hi; i++) h += '<option value="' + i + '">' + (lab ? lab(i) : 'Lv.' + i) + '</option>'; return h; };
      var hname = function (i) { return i + '단계 · ' + (M.houseName ? M.houseName(i) : ''); };
      var bugs = Object.keys(inv).filter(function (id) { return Is[id] && Is[id].cat === 'bug' && inv[id] > 0; });
      return old() + '<p class="hint">바꿀 칸만 골라요. 그 사람 폰에서 앱이 열려 있으면 곧 바뀌고, 닫혀 있으면 다음에 열 때 바뀌어요.</p>' +
        '<label class="sel"><span>🏪 가게 레벨<small>주민 수·생산기·제작법이 이 레벨을 따라요</small></span><select id="ajG">' + keep(s.glv ? 'Lv.' + s.glv : '') + opts(1, Math.max(30, s.glv || 1)) + '</select></label>' +
        '<label class="sel"><span>🐰 ' + esc(s.pet || '말랑이') + ' 레벨<small>Lv.5와 Lv.10에서 모습이 자라요</small></span><select id="ajP">' + keep(s.plv ? 'Lv.' + s.plv : '') + opts(1, 30) + '</select></label>' +
        '<label class="sel"><span>🏠 집</span><select id="ajH">' + keep(s.hlv ? hname(s.hlv) : '') + opts(1, M.HOUSE_MAX || 1, hname) + '</select></label>' +
        (bugs.length ? '<h4>🪲 곤충 배틀 레벨</h4>' + bugs.map(function (id) { var cur = (s.blv || {})[id] || 1; return '<label class="sel"><span><img class="msajimg" src="' + Is[id].img + '" alt="">' + esc(Is[id].ko) + '</span><select data-ajbug="' + esc(id) + '">' + keep('Lv.' + cur) + opts(1, 20) + '</select></label>'; }).join('') : '') +
        '<button class="btn primary wide" data-ajsend="lv"' + (ready() ? '' : ' disabled') + '>⭐ 레벨 맞추기</button>';
    }
    // 진도: 과정마다 "몇 단원 몇 단계까지 끝냈는지"를 두 칸으로 고른다
    function units(tr) { var us = []; tr.stages.forEach(function (st, i) { var last = us[us.length - 1]; if (!last || last.u !== st.unit) us.push({ u: st.unit, from: i, n: 0 }); us[us.length - 1].n++; }); return us; }
    function unitLabel(L, ui) { var lv = L.units[ui].level || 'base', num = L.units.slice(0, ui + 1).filter(function (x) { return (x.level || 'base') === lv; }).length; return { lv: lv, t: num + '단원 · ' + L.units[ui].title }; }
    function cutText(L, tr, n) {
      if (n == null) return '';
      if (n <= 0) return '아직 시작 전';
      if (n >= tr.stages.length) return '모두 끝냄';
      var st = tr.stages[n - 1], us = units(tr).filter(function (x) { return x.u === st.unit; })[0], ul = unitLabel(L, st.unit);
      return M.lvName(lang, ul.lv) + ' ' + ul.t.split(' · ')[0] + ' ' + (n - us.from) + '단계까지';
    }
    function progHtml() {
      var s = S || {}, langs = (s.kid ? M.KID_LANGS : M.ADULT_LANGS).filter(function (c) { return window.LANGS[c]; });
      if (langs.indexOf(lang) < 0) lang = langs.indexOf(s.qlang) >= 0 ? s.qlang : langs[0];
      var L = window.LANGS[lang], cuts = (s.pg && s.pg[lang]) || null;
      return '<div class="fcats">' + langs.map(function (c) { return '<button data-ajl="' + c + '" class="' + (c === lang ? 'on' : '') + '">' + flag(c) + '</button>'; }).join('') + '</div>' + old() +
        '<p class="hint">과정마다 어디까지 끝냈는지 골라요. 고른 단계까지는 끝낸 것(별 1개)으로, 그 뒤 단계는 아직 안 한 것으로 맞춰요. 새로 끝낸 단계의 낱말은 아는 낱말로 복습 목록에 들어가요.</p>' +
        M.progTracks(lang).map(function (tr) {
          var cur = cuts ? cuts[tr.key] : null, groups = {}, order = [];
          units(tr).forEach(function (x, k) { var ul = unitLabel(L, x.u); if (!groups[ul.lv]) { groups[ul.lv] = []; order.push(ul.lv); } groups[ul.lv].push('<option value="' + k + '">' + esc((tr.levels.length > 1 ? M.lvName(lang, ul.lv) + ' ' : '') + ul.t) + ' (' + x.n + '단계)</option>'); });
          return '<div class="msajtr" data-ajtr="' + esc(tr.key) + '"><b>' + (tr.key === 'main' ? '📗 본 과정' : '📘 ' + esc(tr.name)) + '</b>' + (tr.key === 'main' ? '<small>' + esc(tr.name) + '</small>' : '') +
            '<small>지금: <b>' + esc(cur == null ? '알 수 없음' : cutText(L, tr, cur)) + '</b> · 모두 ' + tr.stages.length + '단계</small>' +
            '<div class="msajsel"><select data-aju>' + keep('') + '<option value="none">처음부터 (하나도 안 함)</option>' + order.map(function (lv) { return '<optgroup label="' + esc(M.lvName(lang, lv)) + '">' + groups[lv].join('') + '</optgroup>'; }).join('') + '</select>' +
            '<select data-ajs disabled><option value="">단원을 먼저 골라요</option></select></div></div>';
        }).join('') + '<button class="btn primary wide" data-ajsend="prog"' + (ready() ? '' : ' disabled') + '>📚 ' + esc(L.name) + ' 진도 맞추기</button>';
    }
    function stageOpts(tr, k) {
      var x = units(tr)[k], L = window.LANGS[lang], h = '<option value="' + (x.from + x.n) + '">이 단원 전부 끝냄</option>';
      for (var j = 1; j < x.n; j++) h += '<option value="' + (x.from + j) + '">' + j + '단계 · ' + esc(tr.stages[x.from + j - 1].title) + '까지</option>';
      return h;
    }
    // 우편: 종류별 목록에서 개수를 적으면 고른 물건에 들어간다
    function mailHtml() {
      var cats = Object.keys(M.GIFT_KINDS || {});
      return old() + '<p class="hint">보낼 물건의 개수를 적어요. 여러 종류에서 골라 한 번에 보낼 수 있어요. 받는 사람은 우체통(편지)에서 "모두 받기"를 눌러 받아요.</p>' +
        '<div class="fcats">' + cats.map(function (c) { return '<button data-ajc="' + c + '" class="' + (mk.cat === c ? 'on' : '') + '">' + M.GIFT_KINDS[c] + '</button>'; }).join('') + '</div>' +
        '<div class="hmtools"><input id="ajQ" type="search" placeholder="🔍 이름 찾기" value="' + esc(mk.q) + '" autocomplete="off"></div>' +
        '<div class="hmlist msajlist"></div><div class="msajpick"></div>' +
        '<label class="fld">한마디 (선물 상자에 함께 보여요)<input id="ajMsg" maxlength="80" value="' + esc(mk.msg) + '" placeholder="예: 잃어버린 기록을 채워 줄게요!"></label>' +
        '<button class="btn primary wide" data-ajsend="mail"' + (ready() ? '' : ' disabled') + '>📮 우편으로 보내기</button>';
    }
    function haveText(r) {
      var s = S || {}, inv = s.inv || {}, m = { item: inv.item, seed: inv.seed, pan: inv.pan, bait: inv.bait }[r.k];
      if (r.k === 'furn') return (s.owned || []).indexOf(r.id) >= 0 ? '이미 있어요' : '';
      return m && m[r.id] ? '가진 것 ' + m[r.id] : '';
    }
    function paintMail() {
      var list = body.querySelector('.msajlist'); if (!list) return;
      var rows = M.giftCatalog(mk.cat); if (mk.q) rows = rows.filter(function (r) { return r.name.indexOf(mk.q) >= 0; });
      list.innerHTML = rows.length ? rows.slice(0, 200).map(function (r) {
        var key = r.k + ':' + r.id, pk = mk.pick[key], hv = haveText(r);
        return '<div class="msajrow' + (pk ? ' on' : '') + '" data-key="' + esc(key) + '">' + (r.img ? '<img src="' + r.img + '" alt="">' : '<span class="hme">' + r.em + '</span>') + '<span>' + esc(r.name) + (hv ? '<small>' + hv + '</small>' : '') + '</span>' +
          (r.k === 'furn' ? '<button class="btn' + (pk ? ' primary' : ' ghost') + '" data-ajfurn>' + (pk ? '✔ 넣음' : '넣기') + '</button>' : '<input type="number" inputmode="numeric" min="0" class="msajn" value="' + (pk ? pk.n : '') + '" placeholder="0" aria-label="개수">') + '</div>';
      }).join('') : '<p class="hint center">해당하는 물건이 없어요</p>';
      paintPick();
    }
    function paintPick() {
      var box = body.querySelector('.msajpick'); if (!box) return;
      var ks = Object.keys(mk.pick);
      box.innerHTML = ks.length ? '<b>보낼 물건 ' + ks.length + '가지</b>' + ks.map(function (key) { var pk = mk.pick[key], fi = M.giftInfo(pk.k, pk.id) || { name: pk.id }; return '<button data-ajdel="' + esc(key) + '">' + esc(fi.name) + ' ×' + M.fmt(pk.n) + ' ✕</button>'; }).join('') : '<small class="hint">아직 고른 물건이 없어요</small>';
    }
    function send(cmd, ok) {
      if (!ready()) { M.modal('<h3>아직 보낼 수 없어요</h3><p>' + READY_MSG + '</p><p class="hint">옛 버전 앱은 이 요청을 알아듣지 못하고 지워 버려요.</p><button class="btn primary wide" data-close>알겠어요</button>'); return Promise.reject(new Error('old')); }
      cmd.at = Date.now(); cmd.by = 'master';
      return fx().push(base + 'cmds/' + u, cmd).then(function () { M.toast(ok); if (M.sfx) M.sfx('pop'); }, function (e) { M.toast('보내지 못했어요'); sub.innerHTML = M.Family.explain(e); throw e; });
    }
    function sendLv() {
      var cmd = { t: 'lv' }, g = body.querySelector('#ajG').value, pv = body.querySelector('#ajP').value, hv = body.querySelector('#ajH').value, bug = {}, nb = 0, said = [];
      if (g) { cmd.glv = +g; said.push('가게 Lv.' + g); }
      if (pv) { cmd.plv = +pv; said.push((S && S.pet ? S.pet : '말랑이') + ' Lv.' + pv); }
      if (hv) { cmd.hlv = +hv; said.push('집 ' + hv + '단계'); }
      Array.prototype.forEach.call(body.querySelectorAll('[data-ajbug]'), function (sel) { if (sel.value) { bug[sel.dataset.ajbug] = +sel.value; nb++; } });
      if (nb) { cmd.bug = bug; said.push('곤충 ' + nb + '마리'); }
      if (!said.length) { M.toast('바꿀 칸을 하나 이상 골라 주세요'); return; }
      send(cmd, '⭐ ' + said.join(', ') + '(으)로 맞추라고 보냈어요').then(function () { dirty = false; paint(); }, function () {});
    }
    function sendProg() {
      var L = window.LANGS[lang], set = {}, lines = [], down = false, cuts = (S && S.pg && S.pg[lang]) || {};
      Array.prototype.forEach.call(body.querySelectorAll('[data-ajtr]'), function (row) {
        var uv = row.querySelector('[data-aju]').value; if (!uv) return;
        var key = row.dataset.ajtr, tr = M.progTracks(lang).filter(function (t) { return t.key === key; })[0]; if (!tr) return;
        var n = uv === 'none' ? 0 : +row.querySelector('[data-ajs]').value;
        set[key] = n; if (cuts[key] != null && n < cuts[key]) down = true;
        lines.push('<li>' + (key === 'main' ? '본 과정' : esc(tr.name)) + ': <b>' + esc(cutText(L, tr, n)) + '</b>' + (cuts[key] != null ? ' <small>(지금 ' + esc(cutText(L, tr, cuts[key])) + ')</small>' : '') + '</li>');
      });
      if (!lines.length) { M.toast('바꿀 과정을 하나 이상 골라 주세요'); return; }
      M.confirm('📚 ' + esc(L.name) + ' 진도 맞추기', '<ul class="unl">' + lines.join('') + '</ul>' + (down ? '<b>지금보다 뒤로 돌리는 과정이 있어요. 고른 단계 뒤의 기록(별)은 지워져요.</b>' : '고른 단계까지 끝낸 것으로 바뀌어요.'), '보내기', function () {
        send({ t: 'prog', lang: lang, set: set }, '📚 진도를 맞추라고 보냈어요').then(function () { dirty = false; paint(); }, function () {});
      }, down);
    }
    function sendMail() {
      var ks = Object.keys(mk.pick); mk.msg = (body.querySelector('#ajMsg').value || '').trim().slice(0, 80);
      if (!ks.length) { M.toast('보낼 물건의 개수를 적어 주세요'); return; }
      var items = ks.map(function (key) { var pk = mk.pick[key]; return { k: pk.k, id: pk.id, n: pk.n }; });
      send({ t: 'mail', items: items, msg: mk.msg || '마스터가 보낸 선물이에요' }, '📮 ' + nameOf(u) + '의 우체통으로 ' + ks.length + '가지를 보냈어요').then(function () { mk.pick = {}; mk.msg = ''; paint(); }, function () {});
    }
    d.addEventListener('change', function (e) {
      var t = e.target;
      if (t.matches('[data-aju]')) {
        var row = t.closest('[data-ajtr]'), ss = row.querySelector('[data-ajs]'), tr = M.progTracks(lang).filter(function (x) { return x.key === row.dataset.ajtr; })[0];
        if (!t.value || t.value === 'none') { ss.innerHTML = '<option value="">' + (t.value ? '하나도 안 한 것으로' : '단원을 먼저 골라요') + '</option>'; ss.disabled = true; }
        else { ss.innerHTML = stageOpts(tr, +t.value); ss.disabled = false; }
        dirty = true; return;
      }
      if (t.closest('select')) dirty = true;
    });
    d.addEventListener('input', function (e) {
      var t = e.target;
      if (t.id === 'ajQ') { mk.q = t.value.trim(); paintMail(); return; }
      if (t.id === 'ajMsg') { mk.msg = t.value; return; }
      if (t.classList.contains('msajn')) {
        var row = t.closest('[data-key]'), key = row.dataset.key, kk = key.split(':'), n = Math.max(0, Math.min(kk[0] === 'cur' ? 1000000 : 999, parseInt(t.value, 10) || 0));
        if (n) mk.pick[key] = { k: kk[0], id: kk.slice(1).join(':'), n: n }; else delete mk.pick[key];
        row.classList.toggle('on', !!n); paintPick();
      }
    });
    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-ajt]'); if (t) { tab = t.dataset.ajt; dirty = false; body.scrollTop = 0; paint(); return; }
      var l = e.target.closest('[data-ajl]'); if (l) { lang = l.dataset.ajl; dirty = false; paint(); return; }
      var c = e.target.closest('[data-ajc]'); if (c) { mk.cat = c.dataset.ajc; mk.q = ''; Array.prototype.forEach.call(body.querySelectorAll('[data-ajc]'), function (b) { b.classList.toggle('on', b === c); }); var qi = body.querySelector('#ajQ'); if (qi) qi.value = ''; paintMail(); return; }
      var fb = e.target.closest('[data-ajfurn]'); if (fb) { var key = fb.closest('[data-key]').dataset.key, kk = key.split(':'); if (mk.pick[key]) delete mk.pick[key]; else mk.pick[key] = { k: kk[0], id: kk.slice(1).join(':'), n: 1 }; paintMail(); return; }
      var dl = e.target.closest('[data-ajdel]'); if (dl) { delete mk.pick[dl.dataset.ajdel]; paintMail(); return; }
      var sd = e.target.closest('[data-ajsend]'); if (!sd) return;
      if (sd.dataset.ajsend === 'lv') sendLv(); else if (sd.dataset.ajsend === 'prog') sendProg(); else sendMail();
    });
    M.Family.ensureUser().then(function () {
      if (!d.isConnected) return;
      offs.push(fx().on(base + 'state/' + u, function (v) { S = v || null; paint(true); }));
      offs.push(fx().on(base + 'cmds/' + u, function (v) { pend = v || {}; paintSub(); }));
    }).catch(function (e) { sub.innerHTML = M.Family.explain(e); });
    paint();
    return d;
  };

  // ---------- ?master 로 열었을 때의 첫 화면 ----------
  M.Master.home = function () {
    var el = document.getElementById('masterHome'); if (!el) { el = document.createElement('div'); el.id = 'masterHome'; el.className = 'ahwrap-host'; document.body.appendChild(el); }
    el.innerHTML = '<div class="ahwrap"><img src="icon-192.png" alt=""><h2>👑 마스터</h2><p>모든 가족과 친구를 보고 관리해요. 이 창에서는 게임 기록을 바꾸지 않아요.</p>' +
      '<button class="btn primary wide big" data-mh="open">' + (ST.on ? '마스터 창 열기' : '마스터 로그인') + '</button><button class="btn wide" data-mh="game">🎮 게임 열기</button>' + (ST.on ? '<button class="btn wide" data-mh="test">🧪 시험 모드 열기</button>' : '') + '</div>';
    el.onclick = function (e) { var b = e.target.closest('[data-mh]'); if (!b) return; if (b.dataset.mh === 'open') M.Master.panel(); else if (b.dataset.mh === 'test') location.href = location.pathname + '?mtest'; else location.href = location.pathname; };
  };
  M.Master.startOnly = function () {
    M.save = function () {};   // 이 창은 게임 기록을 덮어쓰지 않는다
    document.body.classList.add('admin-only');
    M.Master.home();
    if (M.Family && M.Family.start) M.Family.start();
    if (ST.on) setTimeout(M.Master.panel, 300);
  };
})();
