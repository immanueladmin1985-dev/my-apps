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
    setTimeout(function () { fin(''); }, 9000);
    loadH2C(function () {
      if (!window.html2canvas) { fin(canvasOnly()); return; }
      var sc = Math.min(1, 720 / Math.max(1, window.innerWidth));
      try {
        window.html2canvas(document.body, { scale: sc, logging: false, useCORS: true, width: window.innerWidth, height: window.innerHeight, x: window.scrollX, y: window.scrollY, windowWidth: window.innerWidth, windowHeight: window.innerHeight, ignoreElements: function (el) { return el.classList && el.classList.contains('toast'); } })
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

  // 신고 시작: 설정 창 같은 것을 닫고 바로 화면을 찍은 뒤 글 쓰는 창을 띄운다
  M.Report.start = function (opt) {
    opt = opt || {};
    var w = where();
    if (opt.closeSheet) { var sh = document.querySelectorAll('.dim'); if (sh.length) sh[sh.length - 1].remove(); w = where(); }
    M.toast('📸 화면을 찍는 중이에요…');
    setTimeout(function () { capture(function (img) { form(img, w); }); }, 250);
  };
  function form(img, w) {
    var r = S(), left = Math.max(0, DAY_MAX - r.n);
    var d = M.modal('<h3>🐞 이상한 곳 신고하기</h3>' +
      (img ? '<img class="rpshot" src="' + img + '" alt="찍은 화면">' : '<p class="hint">화면을 찍지 못했어요. 글로만 보내도 괜찮아요.</p>') +
      '<p class="hint">화면: <b>' + esc(w) + '</b></p>' +
      '<textarea class="rptext" maxlength="800" placeholder="무엇이 이상했는지 적어 주세요. 예) 글자가 버튼을 가려요 / 눌러도 반응이 없어요"></textarea>' +
      '<p class="hint">' + (left ? '보내면 고마움의 표시로 <b>' + REWARD + '코인</b>을 바로 드려요 (오늘 ' + left + '번 더). ' : '오늘 받을 수 있는 신고 코인은 다 받았어요. 그래도 보내 주시면 고칠게요! ') + '고쳐지면 <b>' + THANKS + '코인</b> 선물을 더 받아요.</p>' +
      '<div class="row2"><button class="btn ghost" data-close>그만두기</button><button class="btn primary" data-rpsend>📮 보내기</button></div>');
    var ta = d.querySelector('.rptext'); setTimeout(function () { try { ta.focus(); } catch (e) {} }, 400);
    d.querySelector('[data-rpsend]').onclick = function () {
      var text = ta.value.trim(); if (!text) { M.toast('무엇이 이상했는지 한 줄만 적어 주세요'); return; }
      var b = this; b.disabled = true; b.textContent = '보내는 중…';
      send({ text: text.slice(0, 800), img: img, where: w }).then(function (id) {
        d.close();
        var rr = S(), got = rr.n < DAY_MAX;
        rr.mine.push({ id: id, at: Date.now() }); if (rr.mine.length > 40) rr.mine = rr.mine.slice(-40);
        if (got) { rr.n++; M.give({ coins: REWARD }); }
        M.save(); M.sfx && M.sfx('win');
        M.modal('<div class="center"><div class="tbig">💌</div><h3>신고가 잘 들어갔어요!</h3><p>알려 주셔서 고마워요. 모아서 고칠게요.</p>' + (got ? M.rewardHtml({ coins: REWARD }) : '') + '<button class="btn primary wide" data-close>확인</button></div>');
      }, function (e) {
        b.disabled = false; b.textContent = '📮 다시 보내기';
        M.toast('보내지 못했어요: ' + (M.Family && M.Family.explain ? M.Family.explain(e).replace(/<[^>]+>/g, '') : '인터넷을 확인해 주세요'));
      });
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
      if (o.img) rec.img = o.img;
      return f.push('reports', rec);
    });
  }
  // 고쳐진 신고 확인: 접속할 때 한 번 내 신고들을 읽고, 마스터가 "고쳤어요" 한 것에 고마움 선물을 준다
  var checked = false;
  M.Report.check = function () {
    if (checked) return; var r = S(), f = fx(); if (!f || !r.mine.some(function (m) { return !m.got; })) return;
    checked = true;
    M.Family.ensureUser().then(function () {
      r.mine.filter(function (m) { return !m.got; }).forEach(function (m) {
        f.get('reports/' + m.id + '/st').then(function (st) {
          if (st === 'fixed' && !m.got) {
            m.got = 1; M.give({ coins: THANKS }); M.save(); M.sfx && M.sfx('win');
            M.modal('<div class="center"><div class="tbig">🛠️</div><h3>신고해 주신 곳을 고쳤어요!</h3><p>덕분에 말씨정원이 더 좋아졌어요. 고마움 선물이에요.</p>' + M.rewardHtml({ coins: THANKS }) + '<button class="btn primary wide" data-close>고마워요</button></div>');
          } else if (st === null && Date.now() - m.at > 7 * 86400000) { m.got = -1; M.save(); }
        }).catch(function () {});
      });
    }).catch(function () { checked = false; });
  };
  setTimeout(function () { try { M.Report.check(); } catch (e) {} }, 8000);

  // ---------- 마스터 창 "🐞 신고" 탭 ----------
  var reps = {}, off = null, rflt = 'new';
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 60 ? m + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; }
  function line(id, x, i) {
    var dt = new Date(x.at || 0);
    return (i != null ? (i + 1) + '. ' : '') + '[' + id.slice(-6) + '] ' + (dt.getMonth() + 1) + '/' + dt.getDate() + ' ' + dt.getHours() + ':' + String(dt.getMinutes()).padStart(2, '0') +
      ' · ' + (x.name || '?') + ' · 화면: ' + (x.where || '') + ' · 기기: ' + (x.size || '') + (x.lang ? ' · ' + x.lang : '') + '\n   ' + String(x.text || '').replace(/\n/g, '\n   ');
  }
  function list() { return Object.keys(reps).filter(function (id) { var st = reps[id].st || 'new'; return rflt === 'all' || st === rflt; }).sort(function (a, b) { return (reps[b].at || 0) - (reps[a].at || 0); }); }
  function html() {
    var ids = list(), nNew = Object.keys(reps).filter(function (id) { return (reps[id].st || 'new') === 'new'; }).length;
    return '<p class="hint">사람들이 게임 안 설정 › "🐞 이상한 곳 신고하기"로 보낸 것이에요. <b>모두 복사</b>해서 Claude 에게 붙여 넣거나, <b>파일로 받기</b>로 그림까지 한 파일로 받아 채팅에 올리면 정리해서 고쳐요.</p>' +
      '<div class="fcats">' + [['new', '새 신고 ' + nNew], ['fixed', '고친 것'], ['all', '전체']].map(function (c) { return '<button data-rpf="' + c[0] + '" class="' + (rflt === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="row2"><button class="btn" data-rpcopy="all">📋 모두 복사</button><button class="btn" data-rpfile>💾 파일로 받기</button></div>' +
      (ids.length ? ids.map(function (id) {
        var x = reps[id];
        return '<div class="rpcard' + (x.st === 'fixed' ? ' fixed' : '') + '">' + (x.img ? '<img class="rpthumb" data-rpimg="' + id + '" src="' + x.img + '" alt="">' : '<div class="rpthumb none">그림 없음</div>') +
          '<div class="rpin"><b>' + esc(x.name || '?') + ' <small>' + ago(x.at || 0) + ' · ' + esc(id.slice(-6)) + '</small></b><small>📍 ' + esc(x.where || '') + ' · ' + esc(x.size || '') + '</small><p>' + esc(x.text || '') + '</p>' +
          '<div class="rpbtns"><button class="btn" data-rpcopy="' + id + '">📋 복사</button>' + (x.st === 'fixed' ? '<button class="btn" data-rpst="' + id + ':new">↩ 다시 열기</button>' : '<button class="btn primary" data-rpst="' + id + ':fixed">✔ 고쳤어요 (+' + THANKS + '코인 선물)</button>') +
          '<button class="btn ghost" data-rpdel="' + id + '">🗑</button></div></div></div>';
      }).join('') : '<p class="hint center">' + (rflt === 'new' ? '새 신고가 없어요 🎉' : '신고가 없어요') + '</p>');
  }
  function copy(txt) {
    var ok = function () { M.toast('📋 복사했어요. Claude 채팅에 붙여 넣어 주세요'); };
    var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(ta);
    var fb = function () { ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { M.toast('복사하지 못했어요'); } ta.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { ok(); ta.remove(); }, fb); else fb();
  }
  M.Report.mountMaster = function (box) {
    var paint = function () { if (box.isConnected) box.innerHTML = html(); };
    box.innerHTML = '<p class="hint">불러오는 중…</p>';
    if (off) off(); off = fx().on('reports', function (v) { reps = v || {}; paint(); });
    box.onclick = function (e) {
      var t = e.target;
      var f = t.closest('[data-rpf]'); if (f) { rflt = f.dataset.rpf; paint(); return; }
      var c = t.closest('[data-rpcopy]'); if (c) {
        var ids = c.dataset.rpcopy === 'all' ? list() : [c.dataset.rpcopy];
        if (!ids.length) { M.toast('복사할 신고가 없어요'); return; }
        copy('말씨정원 신고 ' + ids.length + '건 (그림은 마스터 창에서 확인)\n\n' + ids.map(function (id, i) { return line(id, reps[id], ids.length > 1 ? i : null); }).join('\n\n'));
        return;
      }
      if (t.closest('[data-rpfile]')) {
        var all = list(), out = all.map(function (id) { var x = reps[id]; return { id: id, at: new Date(x.at || 0).toISOString(), name: x.name, where: x.where, size: x.size, lang: x.lang, ua: x.ua, st: x.st, text: x.text, img: x.img || '' }; });
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
        a.download = 'malssi-reports-' + M.today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        M.toast('💾 ' + all.length + '건을 파일로 받았어요'); return;
      }
      var im = t.closest('[data-rpimg]'); if (im) { M.modal('<img class="rpbig" src="' + reps[im.dataset.rpimg].img + '" alt=""><button class="btn wide" data-close>닫기</button>', { page: true }); return; }
      var s = t.closest('[data-rpst]'); if (s) { var p = s.dataset.rpst.split(':'); fx().update('reports/' + p[0], { st: p[1], fixedAt: Date.now() }).catch(function (er) { M.toast(M.Family.explain(er).replace(/<[^>]+>/g, '')); }); return; }
      var dl = t.closest('[data-rpdel]'); if (dl) { var id = dl.dataset.rpdel; M.confirm('이 신고를 지울까요?', reps[id] && reps[id].st !== 'fixed' ? '아직 "고쳤어요"를 누르지 않았어요. 지우면 신고한 사람이 고마움 선물을 받지 못해요.' : '지운 신고는 되돌릴 수 없어요.', '지우기', function () { fx().remove('reports/' + id).catch(function () {}); }, true); }
    };
  };
  M.Report.unmountMaster = function () { if (off) off(); off = null; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-report]'); if (!b) return;
    e.stopPropagation(); M.Report.start({ closeSheet: !!b.closest('.dim') });
  }, true);
})();
