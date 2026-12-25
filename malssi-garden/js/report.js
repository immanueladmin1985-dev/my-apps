// 이상한 곳 신고하기: 화면을 찍어 글과 함께 서버(reports/<id>)에 올리고, 마스터 창 "🐞 신고" 탭에서 모아 본다.
// 신고한 사람은 하루 3번까지 바로 코인을 받고, 마스터가 "고쳤어요"를 누르면 다음 접속 때 고마움 선물을 더 받는다.
(function () {
  var M = window.M, esc = M.esc;
  var DAY_MAX = 3, REWARD = 30, THANKS = 100, IMG_MAX = 550000;
  M.Report = {};
  function S() {
    var r = M.P.reports = M.P.reports || { mine: [], day: '', n: 0 };
    if (!Array.isArray(r.mine)) r.mine = [];
    if (r.day !== M.today()) { r.day = M.today(); r.n = 0; }
    return r;
  }
  function fx() { return M.Family && M.Family.fx ? M.Family.fx() : null; }
  function loadH2C(cb) {
    if (window.html2canvas) { cb(); return; }
    var s = document.createElement('script'); s.src = 'vendor/html2canvas/html2canvas.min.js';
    s.onload = function () { cb(); }; s.onerror = function () { cb(); };
    document.head.appendChild(s);
  }
  // 지금 보고 있는 화면 이름 (마스터가 어디서 생긴 일인지 알 수 있게)
  function where() {
    var q = function (s) { var e = document.querySelector(s); return e ? (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) : ''; };
    var sh = document.querySelectorAll('.dim .sheet'), top = sh.length ? sh[sh.length - 1] : null, h3 = top && top.querySelector('h3');
    var parts = [];
    var nav = q('#nav .on'); if (nav) parts.push(nav);
    if (document.getElementById('bbattle') || document.getElementById('cbbArena')) parts.push('곤충 배틀');
    if (document.getElementById('fishing')) parts.push('낚시');
    var mg = q('.mgame .mgt'); if (mg) parts.push(mg);
    if (h3) parts.push((h3.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30));
    if (document.body.classList.contains('dcedit')) parts.push('마을 꾸미기');
    return parts.join(' › ') || '첫 화면';
  }
  // 화면 찍기: html2canvas 로 지금 화면을 그대로 그린다. 실패하면 마을 캔버스라도 담는다
  function capture(cb) {
    var done = false, fin = function (url) { if (!done) { done = true; cb(url || ''); } };
    setTimeout(function () { fin(canvasOnly()); }, 7000);
    loadH2C(function () {
      if (!window.html2canvas) { fin(canvasOnly()); return; }
      var sc = Math.min(1, 720 / Math.max(1, window.innerWidth));
      try {
        window.html2canvas(document.body, { scale: sc, logging: false, useCORS: true, width: window.innerWidth, height: window.innerHeight, x: window.scrollX, y: window.scrollY, windowWidth: window.innerWidth, windowHeight: window.innerHeight, ignoreElements: function (el) { return el.classList && (el.classList.contains('toast') || el.classList.contains('rpdim')); } })
          .then(function (c) { fin(shrink(c)); }, function () { fin(canvasOnly()); });
      } catch (e) { fin(canvasOnly()); }
    });
  }
  function shrink(c) {
    try {
      var q = 0.62, url = c.toDataURL('image/jpeg', q);
      while (url.length > IMG_MAX && q > 0.25) { q -= 0.12; url = c.toDataURL('image/jpeg', q); }
      if (url.length > IMG_MAX) { var k = document.createElement('canvas'); k.width = c.width / 2; k.height = c.height / 2; k.getContext('2d').drawImage(c, 0, 0, k.width, k.height); url = k.toDataURL('image/jpeg', 0.5); }
      return url.length > IMG_MAX ? '' : url;
    } catch (e) { return ''; }
  }
  function canvasOnly() { var c = document.getElementById('wCanvas'); return c ? shrink(c) : ''; }

  // 신고 시작: 설정 창 같은 것을 닫고 글 쓰는 창을 바로 띄운다. 화면은 창을 뺀 채로 뒤에서 찍어 채운다.
  // opt.img: 이미 찍은 사진(마을 사진 등)으로 신고할 때. opt.where: 화면 이름
  M.Report.start = function (opt) {
    opt = opt || {};
    var w = opt.where || where();
    if (opt.closeSheet) { var sh = document.querySelectorAll('.dim'); if (sh.length) sh[sh.length - 1].remove(); w = opt.where || where(); }
    var f = form(w);
    if (opt.img) { fitUrl(opt.img, f.setImg); return; }
    setTimeout(function () { capture(f.setImg); }, 60);
  };
  // 사진 주소를 신고에 맞는 크기로 줄인다
  function fitUrl(url, cb) {
    var im = new Image(), t0 = setTimeout(function () { cb(url.length <= IMG_MAX ? url : ''); }, 4000), cb0 = cb;
    cb = function (u) { clearTimeout(t0); cb0(u); cb = function () {}; };
    im.onload = function () { try { var k = Math.min(1, 720 / Math.max(1, im.naturalWidth)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(shrink(c)); } catch (e) { cb(url.length <= IMG_MAX ? url : ''); } };
    im.onerror = function () { cb(''); };
    im.src = url;
  }
  function form(w) {
    var r = S(), left = Math.max(0, DAY_MAX - r.n), img = null;
    var d = M.modal('<h3>🐞 이상한 곳 신고하기</h3>' +
      '<div class="rpshotbox"><p class="hint center rpwait">📸 화면을 찍는 중이에요…</p></div>' +
      '<p class="hint">화면: <b>' + esc(w) + '</b></p>' +
      '<textarea class="rptext" maxlength="800" placeholder="무엇이 이상했는지 적어 주세요. 예) 글자가 버튼을 가려요 / 눌러도 반응이 없어요"></textarea>' +
      '<p class="hint">' + (left ? '보내면 고마움의 표시로 <b>' + REWARD + '코인</b>을 바로 드려요 (오늘 ' + left + '번 더). ' : '오늘 받을 수 있는 신고 코인은 다 받았어요. 그래도 보내 주시면 고칠게요! ') + '고쳐지면 <b>고마움 선물</b>을 더 받아요.</p>' +
      '<div class="row2"><button class="btn ghost" data-close>그만두기</button><button class="btn primary" data-rpsend>📮 보내기</button></div>', { cls: 'rpdim' });
    var ta = d.querySelector('.rptext'), sb = d.querySelector('[data-rpsend]'), box = d.querySelector('.rpshotbox'), wantSend = false;
    setTimeout(function () { try { ta.focus(); } catch (e) {} }, 400);
    function go() {
      var text = ta.value.trim();
      sb.disabled = true; sb.textContent = '보내는 중…';
      send({ text: text.slice(0, 800), img: img, where: w }).then(function (id) {
        d.close();
        var rr = S(), got = rr.n < DAY_MAX;
        rr.mine.push({ id: id, at: Date.now() }); if (rr.mine.length > 40) rr.mine = rr.mine.slice(-40);
        if (got) { rr.n++; M.give({ coins: REWARD }); }
        M.save(); M.sfx && M.sfx('win');
        M.modal('<div class="center"><div class="tbig">💌</div><h3>신고가 잘 들어갔어요!</h3><p>알려 주셔서 고마워요. 모아서 고칠게요.</p>' + (got ? M.rewardHtml({ coins: REWARD }) : '') + '<button class="btn primary wide" data-close>확인</button></div>');
      }, function (e) {
        sb.disabled = false; sb.textContent = '📮 다시 보내기';
        M.toast('보내지 못했어요: ' + (M.Family && M.Family.explain ? M.Family.explain(e).replace(/<[^>]+>/g, '') : '인터넷을 확인해 주세요'));
      });
    }
    sb.onclick = function () {
      if (!ta.value.trim()) { M.toast('무엇이 이상했는지 한 줄만 적어 주세요'); return; }
      if (img === null) { wantSend = true; sb.disabled = true; sb.textContent = '화면 찍는 중…'; return; }   // 다 찍으면 바로 보낸다
      go();
    };
    return {
      setImg: function (url) {
        if (img !== null || !d.isConnected) return;
        img = url || '';
        box.innerHTML = img ? '<img class="rpshot" src="' + img + '" alt="찍은 화면">' : '<p class="hint">화면을 찍지 못했어요. 글로만 보내도 괜찮아요.</p>';
        if (wantSend) go();
      }
    };
  }
  function send(o) {
    var f = fx(); if (!f) return Promise.reject({ code: 'network' });
    var ensure = M.Family.ensureUser ? M.Family.ensureUser() : Promise.resolve();
    return ensure.then(function () {
      var uid = M.Family.uid && M.Family.uid(); if (!uid) throw { code: 'network' };
      var ver = '';
      try { ver = (document.querySelector('script[src*="app.js"]') || {}).src || ''; } catch (e) {}
      var rec = { uid: uid, at: Date.now(), text: o.text, where: o.where, name: String(M.myName ? M.myName() : '').slice(0, 20), lang: M.P.lang || '', size: window.innerWidth + 'x' + window.innerHeight, ua: navigator.userAgent.slice(0, 160), st: 'new', ver: String(M.CACHE_VER || ver).slice(-40) };
      if (M.errLog && M.errLog.length) rec.err = M.errLog.join('\n').slice(0, 900);   // 최근 오류 (무슨 오류였는지 알 수 있게)
      if (M.testMode) rec.test = 1;   // 마스터 시험 모드에서 보낸 신고: 신고 탭의 '시험 신고'에 따로 모인다
      // 그림은 reports_img/<id> 에 따로 둔다 (신고 목록이 가볍게 열리게). 서버 규칙이 아직 없으면 예전처럼 신고 안에 넣는다
      var id = f.key ? f.key('reports') : '-r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
      var put = o.img ? f.set('reports_img/' + id, o.img).then(function () { return true; }, function () { return false; }) : Promise.resolve(false);
      return put.then(function (sep) {
        if (o.img) { if (sep) rec.pic = 1; else rec.img = o.img; }
        return f.set('reports/' + id, rec).then(function () { return id; });
      });
    });
  }
  // ---------- 고마움 선물: 마스터가 "고쳤어요"를 누를 때 고른 코인·꽃포인트·물·물건 ----------
  // reports/<id>/gift = { coins, fp, water, items: [{ k, id, n }] }. 예전 신고처럼 gift 가 없으면 100코인을 준다.
  function cleanGift(g) {
    if (!g || typeof g !== 'object') return null;
    var n = function (v, max) { v = parseInt(v, 10) || 0; return Math.max(0, Math.min(max, v)); };
    var raw = Array.isArray(g.items) ? g.items : g.items && typeof g.items === 'object' ? Object.keys(g.items).map(function (k) { return g.items[k]; }) : [];
    var out = { coins: n(g.coins, 1000000), fp: n(g.fp, 100000), water: n(g.water, 1000000), items: raw.slice(0, 30).filter(function (x) { return x && M.GIFT_KINDS && M.GIFT_KINDS[x.k] && x.k !== 'cur' && M.giftInfo && M.giftInfo(x.k, String(x.id)); }).map(function (x) { return { k: x.k, id: String(x.id), n: Math.max(1, Math.min(999, parseInt(x.n, 10) || 1)) }; }) };
    return out.coins || out.fp || out.water || out.items.length ? out : null;
  }
  function giveGift(g) {
    var o = {}; if (g.coins) o.coins = g.coins; if (g.fp) o.fp = g.fp; if (g.water) o.water = g.water;
    if (o.coins || o.fp || o.water) M.give(o);
    (g.items || []).forEach(function (x) { if (M.giftGive) M.giftGive(x.k, x.id, x.n); });
  }
  function giftHtml(g) {
    return M.rewardHtml({ coins: g.coins, fp: g.fp, water: g.water }) + (g.items || []).map(function (x) {
      var fi = M.giftInfo(x.k, x.id) || { name: x.id };
      return '<span class="rw">' + (fi.img ? '<img src="' + fi.img + '" alt="">' : (fi.em || '🎁') + ' ') + esc(fi.name) + ' ×' + M.fmt(x.n) + '</span>';
    }).join('');
  }
  function giftText(g) {
    var a = [];
    if (g.coins) a.push('코인 ' + M.fmt(g.coins)); if (g.fp) a.push('꽃포인트 ' + M.fmt(g.fp)); if (g.water) a.push('물 ' + M.fmt(g.water));
    (g.items || []).forEach(function (x) { var fi = M.giftInfo(x.k, x.id) || { name: x.id }; a.push(fi.name + ' ×' + M.fmt(x.n)); });
    return a.join(' · ');
  }
  // 마스터가 선물을 고르는 창. 바로 전에 고른 선물을 다음 신고에 미리 채워 둔다
  var lastGift = null;
  function pickGift(rep, done) {
    var g0 = lastGift || { coins: THANKS, fp: 0, water: 0, items: [] }, pick = {}, cat = 'item', q = '';
    (g0.items || []).forEach(function (x) { pick[x.k + ':' + x.id] = { k: x.k, id: x.id, n: x.n }; });
    var cats = Object.keys(M.GIFT_KINDS || {}).filter(function (c) { return c !== 'cur'; });
    var num = function (k, img, label) { return '<label><img src="' + img + '" alt=""><span>' + label + '</span><input type="number" inputmode="numeric" min="0" data-rgc="' + k + '" value="' + (g0[k] || '') + '" placeholder="0"></label>'; };
    var d = M.modal('<div class="rpgift"><h3>🎁 고마움 선물 고르기</h3><p class="hint">' + esc((rep && rep.name) || '신고한 사람') + '님이 다음에 앱을 열 때 받아요.</p>' +
      '<div class="rpcur">' + num('coins', 'img/coin.png', '코인') + num('fp', 'img/flower-point.png', '꽃포인트') + num('water', 'img/water.png', '물') + '</div>' +
      '<b class="rpsub">물건도 함께 주기</b><div class="fcats">' + cats.map(function (c) { return '<button data-rgcat="' + c + '" class="' + (c === cat ? 'on' : '') + '">' + M.GIFT_KINDS[c] + '</button>'; }).join('') + '</div>' +
      '<div class="hmtools"><input class="rgq" type="search" placeholder="🔍 이름 찾기" autocomplete="off"></div><div class="hmlist msajlist rglist"></div><div class="msajpick rgpick"></div>' +
      '<div class="row2"><button class="btn" data-close>취소</button><button class="btn primary" data-rgok>🎁 선물 보내기</button></div></div>', { cls: 'rpgiftdim', sticky: true });
    function cur() { var o = {}; Array.prototype.forEach.call(d.querySelectorAll('[data-rgc]'), function (i) { o[i.dataset.rgc] = Math.max(0, parseInt(i.value, 10) || 0); }); return o; }
    function paintPick() {
      var ks = Object.keys(pick), box = d.querySelector('.rgpick');
      box.innerHTML = ks.length ? '<b>고른 물건 ' + ks.length + '가지</b>' + ks.map(function (k) { var p = pick[k], fi = M.giftInfo(p.k, p.id) || { name: p.id }; return '<button data-rgdel="' + esc(k) + '">' + esc(fi.name) + ' ×' + M.fmt(p.n) + ' ✕</button>'; }).join('') : '<small class="hint">고른 물건이 없어요</small>';
    }
    function paintList() {
      var rows = M.giftCatalog(cat); if (q) rows = rows.filter(function (r) { return r.name.indexOf(q) >= 0; });
      d.querySelector('.rglist').innerHTML = rows.length ? rows.slice(0, 200).map(function (r) {
        var key = r.k + ':' + r.id, pk = pick[key];
        return '<div class="msajrow' + (pk ? ' on' : '') + '" data-key="' + esc(key) + '">' + (r.img ? '<img src="' + r.img + '" alt="">' : '<span class="hme">' + r.em + '</span>') + '<span>' + esc(r.name) + '</span>' +
          (r.k === 'furn' ? '<button class="btn' + (pk ? ' primary' : ' ghost') + '" data-rgfurn>' + (pk ? '✔ 넣음' : '넣기') + '</button>' : '<input type="number" inputmode="numeric" min="0" class="msajn" value="' + (pk ? pk.n : '') + '" placeholder="0" aria-label="개수">') + '</div>';
      }).join('') : '<p class="hint center">해당하는 물건이 없어요</p>';
      paintPick();
    }
    paintList();
    d.addEventListener('input', function (e) {
      var t = e.target;
      if (t.classList.contains('rgq')) { q = t.value.trim(); paintList(); return; }
      if (t.classList.contains('msajn')) {
        var row = t.closest('[data-key]'), key = row.dataset.key, kk = key.split(':'), n = Math.max(0, Math.min(999, parseInt(t.value, 10) || 0));
        if (n) pick[key] = { k: kk[0], id: kk.slice(1).join(':'), n: n }; else delete pick[key];
        row.classList.toggle('on', !!n); paintPick();
      }
    });
    d.addEventListener('click', function (e) {
      var t = e.target, c = t.closest('[data-rgcat]');
      if (c) { cat = c.dataset.rgcat; Array.prototype.forEach.call(d.querySelectorAll('[data-rgcat]'), function (b) { b.classList.toggle('on', b === c); }); paintList(); return; }
      var fu = t.closest('[data-rgfurn]'); if (fu) { var key = fu.closest('[data-key]').dataset.key, kk = key.split(':'); if (pick[key]) delete pick[key]; else pick[key] = { k: kk[0], id: kk.slice(1).join(':'), n: 1 }; paintList(); return; }
      var dl = t.closest('[data-rgdel]'); if (dl) { delete pick[dl.dataset.rgdel]; paintList(); return; }
      if (t.closest('[data-rgok]')) {
        var o = cur(), g = { coins: Math.min(1000000, o.coins), fp: Math.min(100000, o.fp), water: Math.min(1000000, o.water), items: Object.keys(pick).map(function (k) { return pick[k]; }) };
        if (!g.coins && !g.fp && !g.water && !g.items.length) { M.toast('줄 선물을 하나 이상 골라 주세요'); return; }
        lastGift = g; d.close(); done(g);
      }
    });
  }

  // 고쳐진 신고 확인: 접속할 때 한 번 내 신고들을 읽고, 마스터가 "고쳤어요" 한 것에 고마움 선물을 준다
  var checked = false;
  M.Report.check = function () {
    if (checked || M.testMode) return; var r = S(), f = fx(); if (!f || !r.mine.some(function (m) { return !m.got; })) return;
    checked = true;
    M.Family.ensureUser().then(function () {
      r.mine.filter(function (m) { return !m.got; }).forEach(function (m) {
        f.get('reports/' + m.id + '/st').then(function (st) {
          if (st === 'fixed' && !m.got) {
            return f.get('reports/' + m.id + '/gift').then(function (g) {
              if (m.got) return;
              var gift = cleanGift(g) || { coins: THANKS, items: [] };
              m.got = 1; giveGift(gift); M.save(); M.sfx && M.sfx('win');
              M.modal('<div class="center"><div class="tbig">🛠️</div><h3>신고해 주신 곳을 고쳤어요!</h3><p>덕분에 말씨정원이 더 좋아졌어요. 고마움 선물이에요.</p><div class="rpgot">' + giftHtml(gift) + '</div><button class="btn primary wide" data-close>고마워요</button></div>');
            });
          } else if (st === null && Date.now() - m.at > 7 * 86400000) { m.got = -1; M.save(); }
        }).catch(function () {});
      });
    }).catch(function () { checked = false; });
  };
  setTimeout(function () { try { M.Report.check(); } catch (e) {} }, 8000);

  // ---------- 마스터 창 "🐞 신고" 탭 ----------
  var reps = {}, off = null, rflt = 'new', pics = {}, picLoad = {}, moved = {}, SHOW = 60;
  function imgOf(id) { return (reps[id] && reps[id].img) || pics[id] || ''; }
  // 따로 둔 그림을 화면에 보이는 신고 것만 불러온다
  function loadPics(ids, done) {
    var want = ids.filter(function (id) { return reps[id] && reps[id].pic && !pics[id] && !picLoad[id]; });
    if (!want.length) { if (done) done(); return; }
    var n = want.length;
    want.forEach(function (id) {
      picLoad[id] = 1;
      fx().get('reports_img/' + id).then(function (v) { if (typeof v === 'string') pics[id] = v; }, function () {}).then(function () { if (--n === 0 && done) done(); });
    });
  }
  // 예전 신고처럼 그림이 신고 안에 들어 있으면 따로 옮겨 둔다 (마스터만, 서버 규칙이 있을 때). 다음부터 목록이 가볍게 열린다
  function moveOld() {
    Object.keys(reps).forEach(function (id) {
      var x = reps[id]; if (!x.img || moved[id]) return; moved[id] = 1;
      var url = x.img;
      fx().set('reports_img/' + id, url).then(function () { pics[id] = url; return fx().update('reports/' + id, { img: null, pic: 1 }); }).catch(function () {});
    });
  }
  function isNew(x) { return (x.st || 'new') === 'new'; }
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; }
  function line(id, x, i) {
    var dt = new Date(x.at || 0);
    return (i != null ? (i + 1) + '. ' : '') + (x.test ? '[시험] ' : '') + '[' + id.slice(-6) + '] ' + (dt.getMonth() + 1) + '/' + dt.getDate() + ' ' + dt.getHours() + ':' + String(dt.getMinutes()).padStart(2, '0') +
      ' · ' + (x.name || '?') + ' · 화면: ' + (x.where || '') + ' · 기기: ' + (x.size || '') + (x.lang ? ' · ' + x.lang : '') + '\n   ' + String(x.text || '').replace(/\n/g, '\n   ') +
      (x.err ? '\n   [최근 오류] ' + String(x.err).replace(/\n/g, ' / ') : '');
  }
  function list() { return Object.keys(reps).filter(function (id) { var x = reps[id], st = x.st || 'new'; return rflt === 'all' || (rflt === 'test' ? x.test && st === 'new' : rflt === 'new' ? !x.test && st === 'new' : st === rflt); }).sort(function (a, b) { return (reps[b].at || 0) - (reps[a].at || 0); }); }
  function html() {
    var ids = list(), nNew = Object.keys(reps).filter(function (id) { return isNew(reps[id]) && !reps[id].test; }).length, nTest = Object.keys(reps).filter(function (id) { return isNew(reps[id]) && reps[id].test; }).length;
    return '<p class="hint">사람들이 게임 안 설정 › "🐞 이상한 곳 신고하기"로 보낸 것이에요. <b>모두 복사</b>해서 Claude 에게 붙여 넣거나, <b>파일로 받기</b>로 그림까지 한 파일로 받아 채팅에 올리면 정리해서 고쳐요. 마스터 시험 모드에서 보낸 신고는 <b>🧪 시험 신고</b>에 따로 모여요.</p>' +
      '<div class="fcats">' + [['new', '새 신고 ' + nNew], ['test', '🧪 시험 신고 ' + nTest], ['fixed', '고친 것'], ['all', '전체']].map(function (c) { return '<button data-rpf="' + c[0] + '" class="' + (rflt === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="row2"><button class="btn" data-rpcopy="all">📋 모두 복사</button><button class="btn" data-rpfile>💾 파일로 받기</button></div>' +
      (ids.length ? ids.map(function (id) {
        var x = reps[id];
        return '<div class="rpcard' + (x.st === 'fixed' ? ' fixed' : '') + '">' + (x.img || pics[id] ? '<img class="rpthumb" data-rpimg="' + id + '" src="' + (x.img || pics[id]) + '" alt="">' : x.pic ? '<div class="rpthumb none" data-rppic="' + id + '">그림 불러오는 중</div>' : '<div class="rpthumb none">그림 없음</div>') +
          '<div class="rpin"><b>' + (x.test ? '<i class="rptest">🧪 시험</i>' : '') + esc(x.name || '?') + ' <small>' + ago(x.at || 0) + ' · ' + esc(id.slice(-6)) + '</small></b><small>📍 ' + esc(x.where || '') + ' · ' + esc(x.size || '') + '</small><p>' + esc(x.text || '') + '</p>' + (x.err ? '<small class="rperr">⚠️ 최근 오류: ' + esc(x.err).replace(/\n/g, '<br>') + '</small>' : '') + (x.st === 'fixed' && !x.test ? '<small class="rpgiftline">🎁 ' + esc(giftText(cleanGift(x.gift) || { coins: THANKS, items: [] })) + '</small>' : '') +
          '<div class="rpbtns"><button class="btn" data-rpcopy="' + id + '">📋 복사</button>' + (x.st === 'fixed' ? '<button class="btn" data-rpst="' + id + ':new">↩ 다시 열기</button>' : (x.test ? '<button class="btn primary" data-rpst="' + id + ':fixed">✔ 고쳤어요</button>' : '<button class="btn primary" data-rpfix="' + id + '">✔ 고쳤어요 · 선물 고르기</button>')) +
          '<button class="btn ghost" data-rpdel="' + id + '">🗑</button></div></div></div>';
      }).join('') : '<p class="hint center">' + (rflt === 'new' ? '새 신고가 없어요 🎉' : rflt === 'test' ? '시험 모드에서 보낸 새 신고가 없어요' : '신고가 없어요') + '</p>');
  }
  function copy(txt) {
    var ok = function () { M.toast('📋 복사했어요. Claude 채팅에 붙여 넣어 주세요'); };
    var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(ta);
    var fb = function () { ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { M.toast('복사하지 못했어요'); } ta.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { ok(); ta.remove(); }, fb); else fb();
  }
  M.Report.mountMaster = function (box, flt) {
    rflt = flt || 'new';
    var paint = function () { if (box.isConnected) box.innerHTML = html(); };
    box.innerHTML = '<p class="hint">불러오는 중…</p>';
    var slow = setTimeout(function () { if (box.isConnected && !Object.keys(reps).length && /불러오는 중/.test(box.textContent)) box.innerHTML = '<p class="hint">아직 불러오는 중이에요. 인터넷이 느리거나, 예전 신고에 그림이 많이 들어 있으면 오래 걸려요.</p>'; }, 8000);
    if (off) off();
    var F = fx(), watch = F.watch ? function (p, n, cb, er) { return F.watch(p, n, cb, er); } : function (p, n, cb) { return F.on(p, cb); };
    off = watch('reports', SHOW, function (v) {
      clearTimeout(slow); reps = v || {}; paint();
      loadPics(list().slice(0, 30), paint);
      moveOld();
    }, function (e) {
      clearTimeout(slow);
      if (!box.isConnected) return;
      if (/permission|denied/i.test(String(e && (e.code || e.message)))) {   // 규칙이 막았다 = 이 기기가 서버에 마스터로 등록되어 있지 않다
        box.innerHTML = '<p class="hint">이 기기의 마스터 등록이 풀려서 신고를 볼 수 없어요. 브라우저를 바꾸었거나 앱 데이터가 지워지면 이렇게 돼요.</p><button class="btn primary wide" data-mrelogin>👑 비밀번호로 다시 로그인</button>';
        if (M.Master && M.Master.lost) M.Master.lost();
        return;
      }
      box.innerHTML = '<p class="hint">신고를 불러오지 못했어요. ' + esc(M.Family && M.Family.explain ? M.Family.explain(e).replace(/<[^>]+>/g, '') : '인터넷을 확인해 주세요') + '</p>';
    });
    box.onclick = function (e) {
      var t = e.target;
      var f = t.closest('[data-rpf]'); if (f) { rflt = f.dataset.rpf; paint(); loadPics(list().slice(0, 30), paint); return; }
      var c = t.closest('[data-rpcopy]'); if (c) {
        var ids = c.dataset.rpcopy === 'all' ? list() : [c.dataset.rpcopy];
        if (!ids.length) { M.toast('복사할 신고가 없어요'); return; }
        copy('말씨정원 신고 ' + ids.length + '건 (그림은 마스터 창에서 확인)\n\n' + ids.map(function (id, i) { return line(id, reps[id], ids.length > 1 ? i : null); }).join('\n\n'));
        return;
      }
      if (t.closest('[data-rpfile]')) {
        var all = list();
        M.toast('그림을 모으는 중이에요…');
        loadPics(all, function () {
        var out = all.map(function (id) { var x = reps[id]; return { id: id, at: new Date(x.at || 0).toISOString(), name: x.name, where: x.where, size: x.size, lang: x.lang, ua: x.ua, st: x.st, text: x.text, img: imgOf(id) }; });
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
        a.download = 'malssi-reports-' + M.today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        M.toast('💾 ' + all.length + '건을 파일로 받았어요');
        });
        return;
      }
      var im = t.closest('[data-rpimg]'); if (im) { M.modal('<img class="rpbig" src="' + imgOf(im.dataset.rpimg) + '" alt=""><button class="btn wide" data-close>닫기</button>', { page: true }); return; }
      var fz = t.closest('[data-rpfix]'); if (fz) { var fid = fz.dataset.rpfix; pickGift(reps[fid], function (g) { fx().update('reports/' + fid, { st: 'fixed', fixedAt: Date.now(), gift: g }).then(function () { M.toast('🎁 선물을 정했어요. 다음에 앱을 열면 받아요'); }, function (er) { M.toast(M.Family.explain(er).replace(/<[^>]+>/g, '')); }); }); return; }
      var s = t.closest('[data-rpst]'); if (s) { var p = s.dataset.rpst.split(':'); fx().update('reports/' + p[0], { st: p[1], fixedAt: Date.now(), gift: null }).catch(function (er) { M.toast(M.Family.explain(er).replace(/<[^>]+>/g, '')); }); return; }
      var dl = t.closest('[data-rpdel]'); if (dl) { var id = dl.dataset.rpdel; M.confirm('이 신고를 지울까요?', reps[id] && reps[id].st !== 'fixed' ? '아직 "고쳤어요"를 누르지 않았어요. 지우면 신고한 사람이 고마움 선물을 받지 못해요.' : '지운 신고는 되돌릴 수 없어요.', '지우기', function () { fx().remove('reports/' + id).catch(function () {}); if (reps[id] && reps[id].pic) fx().remove('reports_img/' + id).catch(function () {}); delete pics[id]; }, true); }
    };
  };
  M.Report.unmountMaster = function () { if (off) off(); off = null; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-report]'); if (!b) return;
    e.stopPropagation(); M.Report.start({ closeSheet: !!b.closest('.dim') });
  }, true);
})();
