// 푸시 알림: 공부 알림·연속 기록 지키기·친구 소식.
// 폰은 알림 주소(토큰)와 고른 설정, 오늘 공부했는지를 push/<uid> 에 올린다.
// 실제로 알림을 보내는 일은 GitHub 예약 작업(.github/workflows/malssi-push.yml → tools/push/send.js)이 15분마다 한다.
(function () {
  var M = window.M, esc = M.esc;
  var TIMES = [];
  for (var h = 7; h <= 22; h++) { TIMES.push(pad(h) + ':00'); if (h < 22) TIMES.push(pad(h) + ':30'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function S() {
    var P = M.P; if (!P.push || typeof P.push !== 'object') P.push = {};
    var s = P.push; if (!s.on) s.on = { s: true, k: true, f: true }; if (!s.at) s.at = '20:00';
    return s;
  }
  function can() { return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window && location.protocol === 'https:'; }
  function iOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); }
  function standalone() { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return false; } }
  function perm() { return 'Notification' in window ? Notification.permission : 'unsupported'; }
  function fx() { return M.Family && M.Family.fx ? M.Family.fx() : null; }
  function uid() { return M.Family && M.Family.uid ? M.Family.uid() : ''; }
  function hm() { var t = TIMES.indexOf(S().at) >= 0 ? S().at : '20:00'; var p = t.split(':'); return (+p[0] >= 12 ? '오후 ' : '오전 ') + ((+p[0] % 12) || 12) + '시' + (p[1] === '30' ? ' 반' : ''); }

  // 서버에 올리는 내용: 알림 주소, 고른 알림, 시간, 오늘 공부했는지
  function record() {
    var P = M.P, s = S(), st = M.Family && M.Family.state ? M.Family.state() : {};
    return { tk: s.tk || '', on: { s: !!s.on.s, k: !!s.on.k, f: !!s.on.f }, at: s.at, tz: -new Date().getTimezoneOffset(), day: P.lastDay || '', streak: P.streak || 0, nm: String(M.myName ? M.myName() : '').slice(0, 12), fid: st.ready ? st.fid || '' : '', upd: Date.now() };
  }
  var syncT = 0;
  function sync(now) {
    var s = S(); if (!s.tk || !fx() || !uid()) return Promise.resolve(false);
    if (!now && Date.now() - syncT < 3000) return Promise.resolve(true);
    syncT = Date.now();
    return fx().update('push/' + uid(), record()).then(function () { return true; }).catch(function (e) { M.Push.lastErr = e; return false; });
  }
  // 공부한 날이 바뀌면 바로 올린다 (그날 공부 알림·연속 기록 알림을 보내지 않게)
  var mark0 = M.markStudy;
  M.markStudy = function () { var r = mark0.apply(this, arguments); if (S().tk) sync(true); return r; };

  function getToken() {
    return navigator.serviceWorker.ready.then(function (reg) {
      if (!window.firebase || !firebase.messaging) throw { code: 'nosdk' };
      var m = firebase.app().messaging ? firebase.app().messaging() : firebase.messaging();
      return m.getToken({ serviceWorkerRegistration: reg });
    });
  }
  function turnOn() {
    if (!can()) return Promise.reject({ code: 'unsupported' });
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') throw { code: p === 'denied' ? 'denied' : 'dismissed' };
      return M.Family.ensureUser();
    }).then(getToken).then(function (tk) {
      if (!tk) throw { code: 'notoken' };
      var s = S(); s.tk = tk; s.ok = true; M.save();
      return sync(true).then(function (ok) { if (!ok) throw { code: 'server' }; });
    });
  }
  function turnOff() {
    var s = S(), t = s.tk; s.ok = false; s.tk = ''; M.save();
    var p = fx() && uid() ? fx().remove('push/' + uid()).catch(function () {}) : Promise.resolve();
    try { if (t && firebase.messaging) firebase.messaging().deleteToken().catch(function () {}); } catch (e) {}
    return p;
  }
  function errText(e) {
    var c = e && e.code;
    if (c === 'denied') return '알림이 막혀 있어요. 폰 설정 › 앱 › 크롬(또는 말씨정원) › 알림에서 허용한 뒤 다시 눌러 주세요.';
    if (c === 'dismissed') return '알림 허용 창이 닫혔어요. 다시 눌러서 허용을 골라 주세요.';
    if (c === 'unsupported') return iOS() ? '아이폰은 말씨정원을 홈 화면에 추가한 뒤 그 아이콘으로 열어야 알림을 받을 수 있어요 (iOS 16.4 이상).' : '이 브라우저는 알림을 지원하지 않아요. 크롬으로 열어 주세요.';
    if (c === 'server' || c === 'network') return '인터넷 연결을 확인하고 다시 눌러 주세요.';
    return '알림을 켜지 못했어요. 잠시 뒤 다시 눌러 주세요.';
  }

  M.Push = {
    on: function () { return !!S().tk && perm() === 'granted'; },
    label: function () { return M.Push.on() ? '켜짐' : '꺼짐'; },
    sync: sync,
    sheet: sheet
  };

  function sheet() {
    var s = S(), on = M.Push.on();
    var row = function (k, t, sub) { return '<label class="tg"><span>' + t + '<small>' + sub + '</small></span><input type="checkbox" data-pk="' + k + '"' + (s.on[k] ? ' checked' : '') + (on ? '' : ' disabled') + '><i></i></label>'; };
    var note = !can() ? errText({ code: 'unsupported' }) : perm() === 'denied' ? errText({ code: 'denied' }) : iOS() && !standalone() ? errText({ code: 'unsupported' }) : '';
    var d = M.modal('<h3>🔔 알림</h3>' +
      '<label class="tg pmain"><span>알림 받기<small>' + (on ? '이 폰으로 알림이 와요' : '켜면 알림 허용 창이 떠요') + '</small></span><input type="checkbox" data-pmain' + (on ? ' checked' : '') + '><i></i></label>' +
      '<div class="pbox' + (on ? '' : ' off') + '">' +
      row('s', '📖 공부 알림', '고른 시간에 알려요 · 이미 공부한 날은 안 와요') +
      '<label class="sel"><span>공부 알림 시간</span><select data-pat' + (on ? '' : ' disabled') + '>' + TIMES.map(function (t) { var p = t.split(':'); return '<option value="' + t + '"' + (t === s.at ? ' selected' : '') + '>' + (+p[0] >= 12 ? '오후 ' : '오전 ') + ((+p[0] % 12) || 12) + '시' + (p[1] === '30' ? ' 30분' : '') + '</option>'; }).join('') + '</select></label>' +
      row('k', '🔥 연속 기록 지키기', '밤 9시까지 공부를 안 했으면 한 번 알려요') +
      row('f', '💌 친구 소식', '선물·채팅·친구 신청 소식을 모아서 알려요') +
      '<button class="btn wide" data-ptest' + (on ? '' : ' disabled') + '>🔔 시험 알림 보내 보기</button>' +
      '</div>' +
      (note ? '<p class="hint pnote">' + esc(note) + '</p>' : '') +
      '<p class="hint">알림은 15분마다 확인해서 보내므로 몇 분에서 십몇 분 늦게 올 수 있어요.</p>' +
      '<button class="btn primary wide" data-close>닫기</button>');
    var busy = false;
    function redraw() { d.close(); setTimeout(sheet, 380); }
    d.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.pmain !== undefined) {
        if (busy) return; busy = true; t.disabled = true;
        (t.checked ? turnOn().then(function () { M.toast('🔔 알림을 켰어요'); }) : turnOff().then(function () { M.toast('알림을 껐어요'); }))
          .catch(function (er) { t.checked = false; M.toast(errText(er)); })
          .then(function () { busy = false; redraw(); });
        return;
      }
      if (t.dataset.pk) { s.on[t.dataset.pk] = t.checked; M.save(); sync(true); return; }
      if (t.dataset.pat !== undefined) { s.at = t.value; M.save(); sync(true); M.toast('📖 공부 알림을 ' + hm() + '에 보내요'); }
    });
    d.addEventListener('click', function (e) {
      if (!e.target.closest('[data-ptest]')) return;
      navigator.serviceWorker.ready.then(function (reg) {
        return reg.showNotification('🌱 말씨정원', { body: '알림이 잘 와요! 이렇게 알려 드릴게요.', icon: 'icon-192.png', badge: 'img/ui/badge-rabbit.png', tag: 'malssi-test' });
      }).catch(function () { M.toast(errText({ code: 'unsupported' })); });
    });
  }

  // 앱을 열 때: 알림 주소가 바뀌었으면 다시 받아 올리고, 오늘 공부 기록도 맞춘다
  function boot() {
    var s = M.P && M.P.push; if (!s || !s.tk || perm() !== 'granted' || !M.Family || !M.Family.ensureUser) return;
    M.Family.ensureUser().then(getToken).then(function (tk) { if (tk && tk !== s.tk) { s.tk = tk; M.save(); } return sync(true); }).catch(function () {});
  }
  window.addEventListener('load', function () { setTimeout(boot, 4000); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && M.P && M.P.push && M.P.push.tk) sync(); });
})();
