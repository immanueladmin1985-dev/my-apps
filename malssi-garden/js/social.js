// 친구 (말씨정원): 핀으로 친구를 맺고, 접속을 보고, 서로의 마을에 놀러 가고, 목표 선물을 정하고, 채팅한다.
//  - 서버 자리: fpins/<핀> (친구 초대), people/<uid>/freq (친구 신청), friends/<나>/<친구>, finbox/<받는 사람> (친구끼리 주고받는 알림),
//    visits/<주인> (놀러 간 마을: ok 허락, pos 위치, emote 인사, game 같이 놀기, vis 마을 모습), chats/<uid_uid> (1:1 채팅)
//  - 놀러 가면 내 캐릭터로 친구 마을을 다닌다. 얻은 것은 모두 내 기록에 들어가고, 친구의 집·정원·주민은 바꾸지 않는다. 의뢰(부탁 보상)는 받지 않는다.
//  - 친구 목표 선물: 친구에게 목표를 요청하고, 친구가 수락하면 내 목표가 된다. 이룰 때 쓴 꽃 포인트는 친구에게 가지 않고 사라진다.
(function () {
  var M = window.M, esc = M.esc;
  M.Social = {};
  var MAX_GUESTS = 3, OK_TTL = 12 * 3600 * 1000;
  function fx() { return M.Family && M.Family.fx && M.Family.fx(); }
  function me() { return (M.Family && M.Family.uid && M.Family.uid()) || ''; }
  function S() {
    var x = M.P.social = M.P.social || {};
    x.goals = x.goals || []; x.greqOut = x.greqOut || []; x.greqIn = x.greqIn || []; x.done = x.done || []; x.chatLog = x.chatLog || [];
    return x;
  }
  M.Social.active = function () { return !!(M.P && M.P.social && M.P.social.on); };
  function pairOf(a, b) { return [a, b].sort().join('_'); }
  function now() { return Date.now(); }
  function newPin() { var a = new Uint8Array(6); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return String(x % 10); }).join(''); }
  function newId() { return 'x' + now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  function isOnline(p) { return !!(p && p.on && now() - p.on < 3 * 60000); }
  function ago(t) { if (!t) return ''; var m = Math.round((now() - t) / 60000); return m < 2 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; }
  function err(e) { M.toast(M.Family.explain(e)); }

  // ---------- 상태 ----------
  var friends = {}, ppl = {}, reqs = {}, chats = {}, offs = [], fOffs = {}, started = false, roomOffs = [];
  var guests = {}, hostPos = {};   // 내 마을에 온 손님 (uid → 허락한 시각)
  var room = null;   // 내가 놀러 간 마을: { host, name }
  function friendName(u) { var p = ppl[u] || {}, f = friends[u] || {}; return p.name || f.name || '친구'; }
  M.Social.friendName = friendName;
  // 친구들의 공개 정보 (칭호·주간 공부·대회 기록). 친구가 아닌 사람은 넣지 않는다
  M.Social.people = function () { var o = {}; Object.keys(friends).forEach(function (u) { if (ppl[u]) o[u] = ppl[u]; }); return o; };
  M.Social.guestCount = function () { return Object.keys(guests).length; };
  M.Social.badge = function () { return Object.keys(reqs).length + Object.keys(friends).reduce(function (a, u) { return a + unread(u); }, 0) + S().greqIn.length; };

  // ---------- 시작 ----------
  M.Social.start = function () {
    if (started || !M.Social.active() || !fx()) return;
    var t0 = now();
    (function wait() {
      if (!me()) { if (now() - t0 < 15000) setTimeout(wait, 300); return; }
      started = true; listen();
    })();
  };
  function listen() {
    var u = me();
    offs.push(fx().on('friends/' + u, function (v) {
      friends = v || {};
      Object.keys(fOffs).forEach(function (k) { if (!friends[k]) { fOffs[k].forEach(function (f) { f(); }); delete fOffs[k]; delete ppl[k]; delete chats[k]; } });
      Object.keys(friends).forEach(function (k) { if (!fOffs[k]) watchFriend(k); });
      repaint();
    }));
    offs.push(fx().on('people/' + u + '/freq', function (v) {
      var old = Object.keys(reqs).length; reqs = v || {};
      if (Object.keys(reqs).length > old) { M.toast('🧑‍🤝‍🧑 친구 신청이 왔어요! 친구 창에서 확인해 주세요'); M.sfx && M.sfx('pop'); }
      repaint();
    }));
    offs.push(fx().on('finbox/' + u, onInbox));
    // 실시간 알림을 놓쳤을 때를 대비해 화면이 켜져 있으면 30초마다 한 번 더 읽는다
    setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      fx().get('finbox/' + u).then(onInbox).catch(function () {});
      fx().get('people/' + u + '/freq').then(function (v) { if (JSON.stringify(v || {}) !== JSON.stringify(reqs)) { reqs = v || {}; repaint(); } }).catch(function () {});
    }, 30000);
    // 내 마을에 온 손님
    offs.push(fx().on('visits/' + u + '/ok', function (v) {
      v = v || {}; var g = {};
      Object.keys(v).forEach(function (k) { if (now() - v[k] < OK_TTL) g[k] = v[k]; else fx().remove('visits/' + u + '/ok/' + k).catch(function () {}); });
      var had = Object.keys(guests).length; guests = g;
      if (Object.keys(guests).length && !hostWatch) startHosting();
      if (!Object.keys(guests).length && hostWatch) stopHosting();
      if (had !== Object.keys(guests).length && M.render && !document.querySelector('.dim') && !room) refreshBar();
    }));
    M.Family.register(true);
    if (M.bugPublishRep) setTimeout(M.bugPublishRep, 1500);
  }
  function watchFriend(k) {
    var pair = pairOf(me(), k);
    fOffs[k] = [
      fx().on('people/' + k, function (p) { ppl[k] = p || {}; repaint(); }),
      fx().on('chats/' + pair, function (c) { var old = chats[k]; chats[k] = c || {}; onChat(k, old, chats[k]); repaint(); })
    ];
  }
  function refreshBar() { try { if (document.querySelector('.village.world') && M.render) M.render(); } catch (e) {} }
  var view = null;
  function repaint() {
    if (view && view.isConnected && view.paint) view.paint();
    var b = document.getElementById('vFriends'), n = M.Social.badge();   // 마을 위쪽 친구 단추의 빨간 숫자
    if (b) { var nb = b.querySelector('.nbadge'); if (n && !nb) { nb = document.createElement('b'); nb.className = 'nbadge'; b.appendChild(nb); } if (nb) { if (n) nb.textContent = n; else nb.remove(); } }
  }

  // ---------- 처음 쓰기: 이름 정하고, 가족이 없으면 혼자 가족을 만든다 (마스터가 관리할 수 있게) ----------
  function activate(after) {
    M.Family.ensureUser().then(function () {
      S().on = true; M.save();
      var fam = M.Family.state();
      var go = function () { M.Family.register(true); M.Social.start(); if (after) after(); };
      if (!fam.ready && M.Family.createSolo) M.Family.createSolo().then(go).catch(function (e) { err(e); go(); });
      else go();
    }).catch(err);
  }
  M.Social.open = function () {
    if (!fx()) { M.toast('연결 도구를 불러오지 못했어요. 인터넷을 확인해 주세요'); return; }
    if (!M.Social.active()) {
      var fam = M.Family.state();
      var d = M.modal('<div class="center"><div class="tbig">🧑‍🤝‍🧑</div><h3>친구와 같이 하기</h3></div><p>핀 번호로 친구를 맺으면 친구가 접속했는지 보고, 서로의 마을에 놀러 가고, 채팅하고, 목표 선물을 정할 수 있어요.</p>' +
        '<label class="fld">친구에게 보일 내 이름<input id="soName" maxlength="12" value="' + esc(M.P.nick || '') + '" placeholder="예: 지은"></label>' +
        (fam.ready ? '' : '<p class="hint">ℹ️ 이 앱을 운영하는 <b>마스터</b>가 공부 기록과 선물을 보고 관리해 줘요. 가족을 연결하면 가족의 관리자가 마스터에게 보여 줄 범위를 정할 수 있어요.</p>') +
        '<button class="btn primary wide" data-so>시작하기</button><button class="btn ghost wide" data-close>다음에</button>');
      d.querySelector('[data-so]').onclick = function () {
        var n = d.querySelector('#soName').value.trim(); if (!n) { M.toast('이름을 적어 주세요'); return; }
        M.P.nick = n; M.save(); d.close(); activate(function () { M.Family.setMyName(n); M.Social.open(); });
      };
      return;
    }
    M.Social.start();
    friendsPage();
  };

  // ---------- 친구 창 ----------
  var tab = 'list';
  function friendsPage() {
    if (view && view.isConnected) { view.paint(); return; }
    var d = view = M.modal('<h3>🧑‍🤝‍🧑 친구 <small>' + esc(M.myName()) + '</small></h3><div class="tabs sotabs"></div><div class="sobody"></div>', { page: true, cls: 'sopage', onClose: function () { view = null; } });
    var tabsEl = d.querySelector('.sotabs'), body = d.querySelector('.sobody');
    d.paint = function () {
      var nReq = Object.keys(reqs).length, nIn = S().greqIn.length;
      tabsEl.innerHTML = [['list', '👫 친구' + (nReq ? ' 🔴' : '')], ['goal', '🎯 목표 선물' + (nIn ? ' 🔴' : '')]].map(function (t) { return '<button data-sot="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
      if (document.activeElement && body.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
      body.innerHTML = tab === 'list' ? listHtml() : goalHtml();
    };
    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-sot]'); if (t) { tab = t.dataset.sot; d.paint(); return; }
      var b = e.target.closest('[data-so]'); if (!b) return; var a = b.dataset.so, u = b.dataset.u;
      if (a === 'invite') invitePin();
      else if (a === 'enter') enterPin();
      else if (a === 'name') M.Family.nameSheet(function () { d.close(); friendsPage(); });
      else if (a === 'acc') accept(u);
      else if (a === 'rej') { fx().remove('people/' + me() + '/freq/' + u).catch(err); }
      else if (a === 'person') M.Social.personSheet(u);
      else if (a === 'chat') M.Social.chat(u);
      else if (a === 'visit') visitAsk(u);
      else if (a === 'greq') goalRequest(u);
      else if (a === 'gacc') goalAnswer(b.dataset.id, true);
      else if (a === 'grej') goalAnswer(b.dataset.id, false);
      else if (a === 'gdo') goalAchieve(b.dataset.id);
      else if (a === 'gcancel') { var x = S(); x.greqOut = x.greqOut.filter(function (g) { return g.id !== b.dataset.id; }); M.save(); d.paint(); }
    });
    d.paint();
  }
  function friendCard(u) {
    var p = ppl[u] || {}, on = isOnline(p), n = unread(u);
    return '<div class="socard' + (on ? ' on' : '') + '"><button class="soface" data-so="person" data-u="' + esc(u) + '"><img src="' + M.lookImg(p.ch || 'rabbit') + '" alt=""></button>' +
      '<div class="soin"><b>' + esc(friendName(u)) + (p.tt ? ' <small class="ttag">' + esc(p.tt) + '</small>' : '') + '</b><small>' + (on ? '🟢 접속 중' : '⚪ 쉬는 중' + (p.at ? ' · ' + ago(p.at) : '')) + (p.lv ? ' · 마을 Lv.' + p.lv : '') + '</small></div>' +
      '<div class="sobtns"><button class="btn" data-so="chat" data-u="' + esc(u) + '">💬' + (n ? '<b class="nbadge">' + n + '</b>' : '') + '</button><button class="btn primary" data-so="visit" data-u="' + esc(u) + '"' + (on ? '' : ' disabled') + '>🏡 놀러 가기</button></div></div>';
  }
  function listHtml() {
    var fs = Object.keys(friends).sort(function (a, b) { return (isOnline(ppl[b]) ? 1 : 0) - (isOnline(ppl[a]) ? 1 : 0) || friendName(a).localeCompare(friendName(b)); });
    var rq = Object.keys(reqs);
    return '<div class="row2"><button class="btn primary" data-so="invite">➕ 친구 초대하기</button><button class="btn" data-so="enter">🔢 핀으로 친구 신청</button></div>' +
      (rq.length ? '<h4>📨 친구 신청</h4>' + rq.map(function (u) { var r = reqs[u] || {}; return '<div class="socard"><span class="soface"><img src="' + M.lookImg(r.ch || 'rabbit') + '" alt=""></span><div class="soin"><b>' + esc(r.name || '친구') + '</b><small>친구가 되고 싶어 해요</small></div><div class="sobtns"><button class="btn ghost" data-so="rej" data-u="' + esc(u) + '">거절</button><button class="btn primary" data-so="acc" data-u="' + esc(u) + '">수락</button></div></div>'; }).join('') : '') +
      (M.weekGoalHtml ? M.weekGoalHtml() : '') +
      '<h4>👫 내 친구 ' + fs.length + '명</h4>' + (fs.length ? '<div class="solist">' + fs.map(friendCard).join('') + '</div>' : '<p class="hint center">아직 친구가 없어요. "친구 초대하기"를 눌러 핀을 친구에게 알려 주세요.</p>') +
      '<p class="hint">친구가 접속해 있을 때 놀러 갈 수 있어요. 친구가 허락하면 내 캐릭터로 친구 마을에 들어가요. 얼굴을 누르면 목표 요청·친구 끊기를 할 수 있어요.</p>' +
      '<button class="btn ghost wide" data-so="name">✏️ 내 이름: ' + esc(M.myName()) + '</button>';
  }

  // ---------- 친구 맺기 ----------
  function invitePin() {
    var pin = newPin();
    fx().set('fpins/' + pin, { uid: me(), name: M.myName(), at: now() }).then(function () {
      M.modal('<div class="center"><h3>➕ 친구 초대</h3><p>친구 폰에서 <b>친구 › 핀으로 친구 신청</b>을 누르고 이 번호를 넣어 달라고 해 주세요.</p><div class="fpin">' + pin.slice(0, 3) + ' ' + pin.slice(3) + '</div><p class="hint">15분 동안 쓸 수 있어요. 신청이 오면 친구 창에서 수락하면 돼요.</p></div><button class="btn ghost wide" data-close>닫기</button>');
    }).catch(err);
  }
  function enterPin() {
    var v = '';
    var d = M.modal('<h3>🔢 핀으로 친구 신청</h3><p class="hint">친구 폰에 나온 6자리 번호를 넣어 주세요</p><div class="fpin" id="spIn">___ ___</div><p class="fmsg hint center"></p><div class="pad">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, '취소', 0, '⌫'].map(function (k) { return '<button data-k="' + k + '">' + k + '</button>'; }).join('') + '</div>');
    var paint = function () { d.querySelector('#spIn').textContent = (v + '______').slice(0, 6).replace(/(...)(...)/, '$1 $2'); }, msg = d.querySelector('.fmsg');
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return; var k = b.dataset.k;
      if (k === '취소') { d.close(); return; }
      if (k === '⌫') v = v.slice(0, -1); else if (v.length < 6) v += k;
      paint();
      if (v.length !== 6) return;
      var pin = v; msg.textContent = '보내는 중…';
      fx().get('fpins/' + pin).then(function (p) {
        if (!p || !p.uid || now() - (p.at || 0) > 15 * 60000) throw { code: 'nopin' };
        if (p.uid === me()) throw { code: 'self' };
        if (friends[p.uid]) throw { code: 'already' };
        return fx().set('people/' + p.uid + '/freq/' + me(), { pin: pin, name: M.myName(), ch: M.look ? M.look().ch : 'rabbit', at: now() }).then(function () { return p; });
      }).then(function (p) { d.close(); M.toast('📨 ' + (p.name || '친구') + '에게 친구 신청을 보냈어요. 수락하면 친구가 돼요'); M.sfx && M.sfx('pop'); })
        .catch(function (e) {
          v = ''; paint(); msg.innerHTML = e && e.code === 'self' ? '내 핀이에요. 친구 폰의 핀을 넣어 주세요.' : e && e.code === 'already' ? '이미 친구예요.' : M.Family.explain(e);
          if (e && e.code === 'nopin' && M.Family.pinHint) M.Family.pinHint(pin, 'friend').then(function (h) { if (h) msg.innerHTML = h; });
        });
    });
  }
  function accept(u) {
    var r = reqs[u] || {}, m = me();
    fx().set('friends/' + m + '/' + u, { at: now(), name: r.name || '' })
      .then(function () { return fx().set('friends/' + u + '/' + m, { at: now(), name: M.myName() }); })
      .then(function () { return fx().remove('people/' + m + '/freq/' + u); })
      .then(function () { send(u, { t: 'fok' }); M.toast('🎉 ' + M.j((r.name || '친구'), '과', '와') + ' 친구가 됐어요!'); M.sfx && M.sfx('win'); })
      .catch(err);
  }
  function unfriend(u) {
    var m = me();
    fx().remove('friends/' + m + '/' + u).then(function () { return fx().remove('friends/' + u + '/' + m); }).then(function () { M.toast('친구를 끊었어요'); }).catch(err);
  }
  function block(u) {
    fx().set('people/' + me() + '/block/' + u, true).then(function () { unfriend(u); }).catch(err);
  }

  // ---------- 친구끼리 알림 (finbox) ----------
  function send(u, msg) { msg.from = me(); msg.fname = M.myName(); msg.at = now(); return fx().set('finbox/' + u + '/' + newId(), msg).catch(function () {}); }
  var visitDlg = null, waitDlg = null, handled = {};
  function onInbox(v) {
    if (!v) return;
    Object.keys(v).sort(function (a, b) { return ((v[a] || {}).at || 0) - ((v[b] || {}).at || 0); }).forEach(function (id) {
      if (handled[id]) return; handled[id] = 1;   // 같은 알림을 두 번 처리하지 않는다
      var m = v[id]; fx().remove('finbox/' + me() + '/' + id).catch(function () {});
      if (!m || typeof m.t !== 'string' || typeof m.from !== 'string') return;
      var nm = String(m.fname || friendName(m.from)).slice(0, 12), fresh = now() - (m.at || 0) < 120000, x = S();
      if (m.t === 'fok') { M.toast('🎉 ' + M.j(nm, '과', '와') + ' 친구가 됐어요!'); M.sfx && M.sfx('win'); }
      else if (m.t === 'visit' && fresh) visitAsked(m.from, nm, m);
      else if (m.t === 'visitok') { if (waitDlg) waitDlg.close(); enterVisit(m.from, nm); }
      else if (m.t === 'visitno') { if (waitDlg) waitDlg.close(); M.toast(M.j(nm, '이', '가') + ' 다음에 놀러 오래요'); }
      else if (m.t === 'visitfull') { if (waitDlg) waitDlg.close(); M.toast(nm + '의 마을에 손님이 가득 찼어요 (최대 ' + MAX_GUESTS + '명)'); }
      else if (m.t === 'visitcancel') { if (visitDlg) visitDlg.close(); }
      else if (m.t === 'kick') { if (room && room.host === m.from) { M.toast('🏠 ' + M.j(nm, '이', '가') + ' 방문을 마쳤어요. 내 마을로 돌아왔어요'); M.Social.leaveVisit(true); } }
      else if (m.t === 'bye') { fx().remove('visits/' + me() + '/ok/' + m.from).catch(function () {}); fx().remove('visits/' + me() + '/pos/' + m.from).catch(function () {}); M.toast('👋 ' + M.j(nm, '이', '가') + ' 돌아갔어요'); }
      else if (m.t === 'greq' && typeof m.name === 'string') {
        x.greqIn = x.greqIn.filter(function (g) { return g.id !== m.id; }).concat([{ id: String(m.id).slice(0, 40), fuid: m.from, fname: nm, e: String(m.e || '🎁').slice(0, 4), name: m.name.slice(0, 30), price: num(m.price), at: m.at }]).slice(-30);
        M.save(); M.toast('🎯 ' + M.j(nm, '이', '가') + ' 목표 선물을 요청했어요 (친구 창 › 목표 선물)');
      }
      else if (m.t === 'gok') {
        var g = x.greqOut.filter(function (q) { return q.id === m.id && q.fuid === m.from; })[0]; if (!g) return;
        x.greqOut = x.greqOut.filter(function (q) { return q !== g; });
        g.price = num(m.price || g.price); g.at = now(); x.goals.push(g); M.save();
        M.toast('🎯 ' + M.j(nm, '이', '가') + ' "' + g.name + '" 목표를 수락했어요! (' + g.price + '점)'); M.sfx && M.sfx('win');
      }
      else if (m.t === 'gno') { x.greqOut = x.greqOut.filter(function (q) { return !(q.id === m.id && q.fuid === m.from); }); M.save(); M.toast(M.j(nm, '이', '가') + ' 목표 요청을 거절했어요'); }
      else if (m.t === 'bugres') {
        var I = (M.GATHER && M.GATHER.ITEMS) || {}, mb = I[m.mine], tb = I[m.theirs];
        if (mb && tb) M.toast('🪲 ' + M.j(nm, '이', '가') + ' ' + M.j(tb.ko, '으로', '로') + ' 내 대표 ' + M.j(mb.ko, '에게', '에게') + ' 도전했어요: ' + (m.win ? '내 곤충이 이겼어요! 🏆' : '졌어요 😢'));
      }
      else if (m.t === 'gdone') { M.fxPop && M.fxPop({ bg: 'fx-ring', img: 'img/giftcard.png', title: '🎯 ' + M.j(nm, '이', '가') + ' 목표를 이뤘어요!', sub: String(m.e || '🎁') + ' ' + String(m.name || '').slice(0, 30) + ' · ' + num(m.price) + '점', ms: 3500 }); M.sfx && M.sfx('win'); }
      repaint();
    });
  }
  function num(v) { v = parseInt(v, 10); return isNaN(v) ? 100 : Math.max(1, Math.min(1000000, v)); }

  // ---------- 놀러 가기 ----------
  function visitAsk(u) {
    if (room) { M.toast('지금은 ' + room.name + '의 마을에 놀러 와 있어요. 먼저 돌아가 주세요'); return; }
    if (!isOnline(ppl[u])) { M.toast('친구가 접속해 있을 때 놀러 갈 수 있어요'); return; }
    send(u, { t: 'visit', ch: M.look ? M.look().ch : 'rabbit' });
    if (view) view.close();
    waitDlg = M.modal('<div class="center"><div class="tbig">🏡</div><h3>' + esc(friendName(u)) + '의 대답을 기다리는 중…</h3><p class="hint">친구가 허락하면 바로 들어가요</p></div><button class="btn ghost wide" data-close>취소</button>', { sticky: true, onClose: function () { waitDlg = null; } });
    var w = waitDlg; waitDlg.querySelector('[data-close]').addEventListener('click', function () { send(u, { t: 'visitcancel' }); });
    setTimeout(function () { if (w && w.isConnected) { w.close(); M.toast(M.j(friendName(u), '이', '가') + ' 대답하지 않았어요. 나중에 다시 해 봐요'); } }, 60000);
  }
  function visitAsked(u, nm) {
    if (visitDlg && visitDlg.isConnected) visitDlg.close();
    M.sfx && M.sfx('pop');
    visitDlg = M.modal('<div class="center"><div class="tbig">🏡</div><h3>' + esc(M.j(nm, '이', '가')) + ' 놀러 오고 싶어 해요!</h3><p>허락하면 ' + esc(nm) + '의 캐릭터가 내 마을에 들어와요. 내 집·정원·주민은 바뀌지 않아요.</p></div><div class="row2"><button class="btn ghost" data-v="no">다음에</button><button class="btn primary" data-v="yes">허락하기</button></div>', { sticky: true });
    var d = visitDlg;
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return; d.close();
      if (b.dataset.v === 'no') { send(u, { t: 'visitno' }); return; }
      if (Object.keys(guests).length >= MAX_GUESTS && !guests[u]) { send(u, { t: 'visitfull' }); M.toast('손님은 ' + MAX_GUESTS + '명까지 올 수 있어요'); return; }
      var host = me();
      fx().set('visits/' + host + '/vis', visSnap()).then(function () { return fx().set('visits/' + host + '/ok/' + u, now()); })
        .then(function () { send(u, { t: 'visitok' }); M.toast('🏡 ' + M.j(nm, '이', '가') + ' 놀러 와요!'); }).catch(err);
    });
  }
  function visSnap() {
    var P = M.P;
    return { deco: M.decoPub ? M.decoPub() : [], skin: M.decoSkins ? M.decoSkins() : {}, lay: M.layPub ? M.layPub() : null, tt: M.titleName ? M.titleName() : '', name: M.myName(), pet: P.petName, friends: (P.garden && P.garden.friends) || {}, house: M.houseLv ? M.houseLv() : 1, hstyle: (P.house && P.house.style) || 'bunny', stage: M.petStage ? M.petStage() : 1, glv: (P.garden && P.garden.lv) || 1, at: now() };
  }
  // 손님: 친구 마을에 들어간다
  function enterVisit(host, nm) {
    fx().get('visits/' + host + '/vis').then(function (vis) {
      if (!vis) { M.toast('친구 마을 정보를 불러오지 못했어요'); return; }
      document.querySelectorAll('.dim').forEach(function (x) { if (x.firstChild && x.firstChild.close) x.firstChild.close(); });
      room = { host: host, name: vis.name || nm };
      M.friendVisit = room; M.visitData = vis; M.visitLv = vis.glv || 1; M.inVillage = false;
      if (M.World) { M.World.clearOthers(); if (M.World.resetNpcs) M.World.resetNpcs(); }
      watchRoom(host);
      M.go('garden'); M.render();
      M.toast('🏡 ' + room.name + '의 마을에 놀러 왔어요!'); M.sfx && M.sfx('win');
      setTimeout(function () { if (M.World && M.World.announce) M.World.announce(); }, 500);
    }).catch(err);
  }
  function watchRoom(host) {
    stopRoom();
    var m = me();
    roomOffs.push(fx().on('visits/' + host + '/pos', function (v) { v = v || {}; showPeople(v, m); }));
    var lastE = {};
    roomOffs.push(fx().on('visits/' + host + '/emote', function (v) {
      v = v || {}; Object.keys(v).forEach(function (k) { var e = v[k]; if (!e || k === m || (lastE[k] || 0) >= e.at || now() - e.at > 15000) return; lastE[k] = e.at; if (M.World) M.World.emote(k, String(e.t).slice(0, 60), String(e.k || '').slice(0, 60)); });
    }));
    roomOffs.push(fx().on('visits/' + host + '/game', M.Family.gameFrom('visits/' + host + '/game')));
    if (host !== m) roomOffs.push(fx().on('visits/' + host + '/ok/' + m, function (v) { if (room && room.host === host && !v) { M.toast('🏠 방문이 끝나서 내 마을로 돌아왔어요'); M.Social.leaveVisit(true); } }));
  }
  function stopRoom() { roomOffs.forEach(function (f) { try { f(); } catch (e) {} }); roomOffs = []; if (M.World && M.World.clearOthers) M.World.clearOthers(); }
  function showPeople(v, m) {
    if (!M.World || !M.World.setOther) return;
    var seen = {};
    Object.keys(v).forEach(function (k) {
      var p = v[k]; if (k === m || !p || now() - (p.at || 0) > 120000 || p.place === '') return;
      seen[k] = 1; M.World.setOther(k, { x: p.x, y: p.y, d: p.d, ch: p.ch, stage: p.stage, rd: p.rd, rv: p.rv, name: p.name || friendName(k), tt: p.tt || (ppl[k] || {}).tt || '', tag: room && k === room.host ? '🏡' : '🙂' });
    });
    (M.World.others ? M.World.others() : []).forEach(function (k) { if (!seen[k]) M.World.setOther(k, null); });
  }
  // 주인: 손님이 있으면 내 위치를 같은 자리에 올리고 손님을 보여 준다
  var hostWatch = false;
  function startHosting() { if (room) return; hostWatch = true; watchRoom(me()); }
  function stopHosting() { hostWatch = false; if (!room) stopRoom(); }
  function roomHost() { return room ? room.host : hostWatch ? me() : ''; }
  M.Social.roomHost = roomHost;
  var lastP = '', lastPT = 0;
  M.Social.myPos = function (x, y, d, rd) {
    var h = roomHost(); if (!h) return;
    var k = x + ',' + y + ',' + d, t = now(); if (k === lastP && t - lastPT < 25000) return; if (rd && t - lastPT < 250) return;
    lastP = k; lastPT = t;
    fx().set('visits/' + h + '/pos/' + me(), { x: x, y: y, d: d || 'down', name: M.myName(), tt: M.titleName ? M.titleName() : '', stage: M.avStage ? M.avStage() : 1, ch: M.look ? M.look().ch : 'rabbit', rd: !!rd, rv: (M.rideNow && M.rideNow()) || 'bike', place: 'village', at: t }).catch(function () {});
  };
  M.Social.leaveVillage = function () { var h = roomHost(); if (h) { lastP = ''; fx().remove('visits/' + h + '/pos/' + me()).catch(function () {}); } };
  M.Social.leaveVisit = function (kicked) {
    if (!room) return; var h = room.host;
    fx().remove('visits/' + h + '/pos/' + me()).catch(function () {});
    if (!kicked) send(h, { t: 'bye' });
    room = null; M.friendVisit = null; M.visitData = null; M.visitLv = 0; stopRoom();
    if (M.World && M.World.resetNpcs) M.World.resetNpcs();
    if (Object.keys(guests).length) startHosting();
    M.render(); if (!kicked) M.toast('🏠 내 마을로 돌아왔어요');
  };
  M.Social.emote = function (t, k) {
    var h = roomHost(); if (!h) return;
    fx().set('visits/' + h + '/emote/' + me(), { t: t, k: k || '', at: now() }).catch(function () {});
    if (M.World) M.World.emote('me', t, k);
  };
  // 손님 관리 (주인)
  M.Social.guestsSheet = function () {
    var gs = Object.keys(guests);
    var d = M.modal('<h3>👥 내 마을에 온 손님</h3>' + (gs.length ? gs.map(function (u) { return '<div class="socard"><span class="soface"><img src="' + M.lookImg((ppl[u] || {}).ch || 'rabbit') + '" alt=""></span><div class="soin"><b>' + esc(friendName(u)) + '</b><small>' + ago(guests[u]) + ' 들어옴</small></div><div class="sobtns"><button class="btn ghost" data-kick="' + esc(u) + '">돌려보내기</button></div></div>'; }).join('') : '<p class="hint">지금은 손님이 없어요.</p>') +
      '<p class="hint">손님은 ' + MAX_GUESTS + '명까지 올 수 있어요.</p><button class="btn ghost wide" data-close>닫기</button>');
    d.addEventListener('click', function (e) {
      var k = e.target.closest('[data-kick]'); if (!k) return; var u = k.dataset.kick;
      fx().remove('visits/' + me() + '/ok/' + u).then(function () { return fx().remove('visits/' + me() + '/pos/' + u); }).then(function () { send(u, { t: 'kick' }); d.close(); M.toast('👋 ' + M.j(friendName(u), '을', '를') + ' 돌려보냈어요'); }).catch(err);
    });
  };

  // ---------- 친구 한 명 ----------
  var HELLO = { ja: ['やっほー！', '안녕!'], en: ['Hi there!', '안녕!'], zh: ['你好呀！', '안녕!'], ne: window.NE2('hello') };
  M.Social.personSheet = function (u) {
    var p = ppl[u] || {}, here = roomHost() && M.World && M.World.others && M.World.others().indexOf(u) >= 0, isF = !!friends[u];
    var h0 = HELLO[M.P.lang] || HELLO.en;
    var d = M.modal('<div class="sohead"><img src="' + M.lookImg(p.ch || 'rabbit') + '" alt=""><div><h3>' + esc(friendName(u)) + '</h3>' + (p.tt ? '<span class="ttag big">🏅 ' + esc(p.tt) + '</span>' : '') + '<p class="hint">' + (isOnline(p) ? '🟢 접속 중' : '⚪ 쉬는 중') + (p.lv ? ' · 마을 Lv.' + p.lv : '') + '</p></div></div>' +
      (here ? '<div class="row2"><button class="btn" data-pp="hi">👋 ' + esc(h0[0]) + '</button><button class="btn" data-pp="heart">💕 하트</button></div>' +
        '<button class="btn primary wide" data-pp="quiz">⚡ 같이 놀기: 단어 빨리 맞히기</button><button class="btn primary wide" data-pp="pairs">🃏 같이 놀기: 둘이서 짝 맞추기</button><button class="btn primary wide" data-pp="bugs">🪲 같이 놀기: 곤충 배틀</button>' : '') +
      (isF ? '<button class="btn wide" data-pp="chat">💬 채팅</button>' + (here ? '' : '<button class="btn wide" data-pp="visit">🏡 놀러 가기</button>') + '<button class="btn wide" data-pp="greq">🎯 목표 선물 요청하기</button>' +
        '<div class="row2"><button class="btn ghost" data-pp="unf">친구 끊기</button><button class="btn ghost" data-pp="block">차단하기</button></div>' : '') +
      (!isF && guests[u] ? '<button class="btn ghost wide" data-pp="kick">돌려보내기</button>' : '') +
      '<button class="btn ghost wide" data-close>닫기</button>');
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pp]'); if (!b) return; var a = b.dataset.pp; d.close();
      if (a === 'hi') { M.Social.emote(h0[0], h0[1]); M.say(h0[0], M.P.lang); }
      else if (a === 'heart') { M.Social.emote('💕', ''); M.fxFloat && M.fxFloat('fx-hearts', 120); }
      else if (a === 'quiz' || a === 'pairs' || a === 'bugs') M.Family.invite(a, { path: 'visits/' + roomHost() + '/game', opp: u, name: friendName(u) });
      else if (a === 'chat') M.Social.chat(u);
      else if (a === 'visit') visitAsk(u);
      else if (a === 'greq') goalRequest(u);
      else if (a === 'unf') M.confirm('친구 끊기', esc(M.j(friendName(u), '과', '와')) + ' 친구를 끊을까요? 다시 친구가 되려면 핀이 필요해요.', '끊기', function () { unfriend(u); }, true);
      else if (a === 'block') M.confirm('차단하기', esc(M.j(friendName(u), '을', '를')) + ' 차단하면 친구가 끊기고, 다시 친구 신청이나 알림을 보낼 수 없어요.', '차단', function () { block(u); }, true);
      else if (a === 'kick') { fx().remove('visits/' + me() + '/ok/' + u).catch(err); send(u, { t: 'kick' }); }
    });
  };

  // ---------- 목표 선물 ----------
  var GEM = ['🎁', '🍰', '☕', '🎬', '🍕', '🧸', '🎮', '📚', '💐', '🍦'];
  function goalHtml() {
    var x = S(), fp = M.P.fp || 0;
    return '<p class="hint">친구에게 목표를 요청하고, 친구가 수락하면 내 목표가 돼요. 꽃 포인트를 모아 목표를 이루면 친구에게 알려 줘요. 쓴 포인트는 친구에게 가지 않고 사라져요.</p>' +
      (x.greqIn.length ? '<h4>📨 친구가 요청한 목표</h4>' + x.greqIn.map(function (g) {
        return '<div class="socard"><span class="soface goe">' + esc(g.e) + '</span><div class="soin"><b>' + esc(g.name) + '</b><small>' + esc(g.fname) + '의 요청 · 점수 <input class="gpts" type="number" inputmode="numeric" min="1" max="100000" value="' + g.price + '" data-gp="' + esc(g.id) + '">점</small></div><div class="sobtns"><button class="btn ghost" data-so="grej" data-id="' + esc(g.id) + '">거절</button><button class="btn primary" data-so="gacc" data-id="' + esc(g.id) + '">수락</button></div></div>';
      }).join('') : '') +
      '<h4>🎯 내 목표 <small>꽃 포인트 ' + M.fmt(fp) + '점</small></h4>' + (x.goals.length ? x.goals.map(function (g) {
        var ok = fp >= g.price, pct = Math.min(100, Math.round(fp / g.price * 100));
        return '<div class="socard goal' + (ok ? ' ok' : '') + '"><span class="soface goe">' + esc(g.e) + '</span><div class="soin"><b>' + esc(g.name) + '</b><small>' + esc(M.j(g.fname, '과', '와')) + ' 정한 목표</small><div class="mbar"><i style="width:' + pct + '%"></i></div><small>' + (ok ? '지금 이룰 수 있어요!' : (g.price - fp) + '점 더 모으면 돼요') + '</small></div><div class="sobtns"><button class="btn ' + (ok ? 'primary' : 'ghost') + '" data-so="gdo" data-id="' + esc(g.id) + '"' + (ok ? '' : ' disabled') + '>🌸 ' + M.fmt(g.price) + '</button></div></div>';
      }).join('') : '<p class="hint center">아직 목표가 없어요. 친구 얼굴을 누르고 "목표 선물 요청하기"를 눌러 보세요.</p>') +
      (x.greqOut.length ? '<h4>⏳ 수락을 기다리는 요청</h4>' + x.greqOut.map(function (g) { return '<div class="socard"><span class="soface goe">' + esc(g.e) + '</span><div class="soin"><b>' + esc(g.name) + '</b><small>' + esc(g.fname) + '에게 요청 · ' + g.price + '점</small></div><div class="sobtns"><button class="btn ghost" data-so="gcancel" data-id="' + esc(g.id) + '">취소</button></div></div>'; }).join('') : '') +
      (x.done.length ? '<h4>🏆 이룬 목표</h4><p class="hint">' + x.done.slice(-10).reverse().map(function (g) { return esc(g.e + ' ' + g.name + ' (' + g.fname + ')'); }).join(' · ') + '</p>' : '');
  }
  function goalRequest(u) {
    var pick = GEM[0];
    var d = M.modal('<h3>🎯 ' + esc(friendName(u)) + '에게 목표 요청</h3><p class="hint">친구가 수락하면 내 목표가 돼요. 친구가 점수를 바꿔서 수락할 수도 있어요.</p>' +
      '<div class="gemrow">' + GEM.map(function (e, i) { return '<button data-ge="' + e + '" class="' + (i ? '' : 'on') + '">' + e + '</button>'; }).join('') + '</div>' +
      '<label class="fld">목표 이름<input id="goName" maxlength="30" placeholder="예: 같이 영화 보기"></label><label class="fld">꽃 포인트<input id="goPts" type="number" inputmode="numeric" min="1" max="100000" value="300"></label>' +
      '<button class="btn primary wide" data-gosend>요청 보내기</button><button class="btn ghost wide" data-close>닫기</button>');
    d.addEventListener('click', function (e) {
      var g = e.target.closest('[data-ge]'); if (g) { pick = g.dataset.ge; Array.prototype.forEach.call(d.querySelectorAll('[data-ge]'), function (b) { b.classList.toggle('on', b === g); }); return; }
      if (!e.target.closest('[data-gosend]')) return;
      var name = d.querySelector('#goName').value.trim().slice(0, 30), pts = num(d.querySelector('#goPts').value);
      if (!name) { M.toast('목표 이름을 적어 주세요'); return; }
      var id = newId(), x = S();
      x.greqOut.push({ id: id, fuid: u, fname: friendName(u), e: pick, name: name, price: pts, at: now() }); M.save();
      send(u, { t: 'greq', id: id, e: pick, name: name, price: pts });
      d.close(); M.toast('📨 ' + friendName(u) + '에게 목표를 요청했어요'); repaint();
    });
  }
  function goalAnswer(id, yes) {
    var x = S(), g = x.greqIn.filter(function (q) { return q.id === id; })[0]; if (!g) return;
    var inp = view && view.querySelector('[data-gp="' + id + '"]'), pts = num(inp ? inp.value : g.price);
    x.greqIn = x.greqIn.filter(function (q) { return q !== g; }); M.save();
    send(g.fuid, yes ? { t: 'gok', id: id, price: pts } : { t: 'gno', id: id });
    M.toast(yes ? '🎯 ' + g.fname + '의 목표를 수락했어요' : '목표 요청을 거절했어요'); repaint();
  }
  function goalAchieve(id) {
    var x = S(), g = x.goals.filter(function (q) { return q.id === id; })[0]; if (!g) return;
    M.confirm('목표 이루기', esc(g.e + ' ' + g.name) + '<br>꽃 포인트 ' + M.fmt(g.price) + '점을 써요. 포인트는 사라지고 ' + esc(g.fname) + '에게 알려 줘요.', '이루기', function () {
      if ((M.P.fp || 0) < g.price) { M.toast('꽃 포인트가 모자라요'); return; }
      M.P.fp -= g.price; x.goals = x.goals.filter(function (q) { return q !== g; }); g.doneAt = now(); x.done.push(g); x.done = x.done.slice(-40); M.save();
      send(g.fuid, { t: 'gdone', e: g.e, name: g.name, price: g.price });
      M.fxPop && M.fxPop({ bg: 'fx-ring', img: 'img/giftcard.png', title: '🎯 목표를 이뤘어요!', sub: g.e + ' ' + g.name + ' · ' + g.fname + '에게 알렸어요', ms: 3000 }); M.sfx && M.sfx('win');
      if (M.paintTop) M.paintTop(); if (M.render) M.render(); repaint();
    });
  }
  // 곤충 경기장: 친구 목록(대표 곤충 포함)과 대결 결과 알림
  M.Social.friendList = function () { return Object.keys(friends).map(function (u) { var p = ppl[u] || {}; return { uid: u, name: friendName(u), ch: p.ch || 'rabbit', bug: p.bug && typeof p.bug.id === 'string' ? p.bug : null, on: isOnline(p) }; }); };
  M.Social.sendBugResult = function (u, r) { if (friends[u]) send(u, { t: 'bugres', mine: String(r.mine || ''), theirs: String(r.theirs || ''), win: !!r.win, auto: !!r.auto }); };
  M.Social.goals = function () { return M.Social.active() ? S().goals : []; };
  M.Social.goalAchieve = goalAchieve;

  // ---------- 채팅 ----------
  var QUICK = ['안녕! 👋', '같이 놀자!', '놀러 갈게', '고마워 💕', '오늘 공부했어?', '잘 자 🌙'];
  function msgs(u) { var c = chats[u] || {}, m = c.msgs || {}; return Object.keys(m).map(function (k) { var x = m[k] || {}; x.k = k; return x; }).filter(function (x) { return typeof x.t === 'string'; }).sort(function (a, b) { return (a.at || 0) - (b.at || 0); }); }
  function unread(u) { var c = chats[u] || {}, r = (c.read || {})[me()] || 0; return msgs(u).filter(function (x) { return x.from !== me() && x.at > r; }).length; }
  function chatAllowed() { return !(M.P.kid && !S().kidChat); }
  var chatView = null;
  function onChat(u, old, cur) {
    var oldK = (old && old.msgs) || {}, list = msgs(u).filter(function (x) { return !oldK[x.k]; });
    if (!old) return;   // 처음 불러온 것은 알리지 않는다
    list.forEach(function (x) {
      if (S().kidChatView) logChat(u, x);
      if (x.from === me()) return;
      if (roomHost() && M.World && M.World.others && M.World.others().indexOf(u) >= 0) M.World.emote(u, x.t.slice(0, 40), '');
      if (!(chatView && chatView.u === u && chatView.isConnected)) M.toast('💬 ' + friendName(u) + ': ' + x.t.slice(0, 30));
    });
    if (chatView && chatView.u === u && chatView.isConnected) chatView.paint();
  }
  function logChat(u, x) { var l = S().chatLog; l.push({ w: x.from === me() ? '나' : friendName(u), t: String(x.t).slice(0, 120), at: x.at }); S().chatLog = l.slice(-30); M.save(); }
  M.Social.chat = function (u) {
    if (!friends[u]) { M.toast('친구에게만 채팅할 수 있어요'); return; }
    var pair = pairOf(me(), u);
    var d = chatView = M.modal('<h3>💬 ' + esc(friendName(u)) + '</h3><div class="chlist"></div>' +
      (chatAllowed() ? '<div class="chquick">' + QUICK.map(function (q) { return '<button data-cq="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div><div class="chin"><input id="chIn" maxlength="120" placeholder="메시지 쓰기" autocomplete="off"><button class="btn primary" data-chs>보내기</button></div>'
        : '<p class="hint center">🔒 아이 모드에서는 관리자가 채팅을 켜야 쓸 수 있어요.</p>'), { page: true, cls: 'chpage', onClose: function () { chatView = null; } });
    d.u = u;
    var list = d.querySelector('.chlist');
    d.paint = function () {
      var ms = msgs(u);
      list.innerHTML = ms.length ? ms.map(function (x) { var mine = x.from === me(); return '<div class="chm' + (mine ? ' me' : '') + '"><span>' + esc(x.t) + '</span><small>' + new Date(x.at || 0).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) + '</small></div>'; }).join('') : '<p class="hint center">첫 메시지를 보내 보세요!</p>';
      list.scrollTop = list.scrollHeight;
      // 읽음 표시는 새 메시지가 있을 때만 올린다 (올리면 다시 알림이 와서 계속 도는 것을 막는다)
      var lastAt = ms.length ? ms[ms.length - 1].at || 0 : 0, rd = ((chats[u] || {}).read || {})[me()] || 0;
      if (lastAt > rd) fx().set('chats/' + pair + '/read/' + me(), lastAt).catch(function () {});
    };
    function sendMsg(t) {
      t = String(t || '').trim().slice(0, 120); if (!t || !chatAllowed()) return;
      fx().push('chats/' + pair + '/msgs', { from: me(), t: t, at: now() }).then(function () {
        var ms = msgs(u); if (ms.length > 100) ms.slice(0, ms.length - 100).forEach(function (x) { fx().remove('chats/' + pair + '/msgs/' + x.k).catch(function () {}); });   // 최근 100개만 남긴다
      }).catch(err);
      if (roomHost() && M.World) M.World.emote('me', t.slice(0, 40), '');
    }
    d.addEventListener('click', function (e) {
      var q = e.target.closest('[data-cq]'); if (q) { sendMsg(q.dataset.cq); return; }
      if (e.target.closest('[data-chs]')) { var i = d.querySelector('#chIn'); sendMsg(i.value); i.value = ''; i.focus(); }
    });
    var inp = d.querySelector('#chIn'); if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { sendMsg(inp.value); inp.value = ''; } });
    d.paint();
  };
  // 관리자가 아이 모드 채팅을 켜고 끈다 (family.js 의 명령으로 온다)
  M.Social.setKidChat = function (on, viewOn) { var x = S(); x.kidChat = !!on; x.kidChatView = !!viewOn; if (!viewOn) x.chatLog = []; M.save(); };
  M.Social.kidInfo = function () { var x = M.P.social || {}; return { kidChat: !!x.kidChat, kidChatView: !!x.kidChatView, chatLog: x.kidChatView ? (x.chatLog || []).slice(-30) : [] }; };
})();
