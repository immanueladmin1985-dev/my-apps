/* 조작 화면: 모니터 고르기, 연습, 받은 기도제목 지우기 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, NY = window.NY, B = document.body;

  /* ---------- 미리 보기와 남은 시간 ---------- */
  function fit() { $('peek').style.transform = 'scale(' + $('view').clientWidth / 1280 + ')'; }
  addEventListener('resize', fit); $('peek').src = 'show.html?peek=1'; fit();
  function pad(n) { return ('0' + n).slice(-2); }
  function clock() {
    var M = NY.mode(), s = Math.ceil((M.at - NY.now()) / 1000), d = Math.floor(s / 86400), t, k = M.practice ? '연습 중' : '새해까지';
    if (s > 0) t = (d ? d + '일 ' : '') + (s >= 3600 ? pad(Math.floor(s / 3600) % 24) + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
    else { t = '새해입니다'; if (!M.practice) k = M.year + '년'; }
    if ($('time').dataset.v !== k + t) { $('time').dataset.v = k + t; var sm = document.createElement('small'); sm.textContent = k; $('time').textContent = ''; $('time').append(sm, t); }
    var near = NY.realAt() - NY.now(); $('bTry').textContent = M.practice ? '연습 끝내기' : '연습하기'; $('bTry').hidden = !M.practice && near > 0 && near < 180000;
  }
  function onlyLabel() { $('bOnly').textContent = NY.only() ? '기도제목도 띄우기' : '문구만 띄우기'; }
  $('bOnly').onclick = function () { NY.only(!NY.only()); onlyLabel(); }; onlyLabel();
  $('bTry').onclick = function () {
    if (NY.mode().practice) return NY.practice(false);
    dialog('1분 뒤로 맞춰 연습하기', '보여 줄 화면의 QR코드도 잠시 연습용으로 바뀝니다. 연습에서 받은 기도제목은 남지 않고, 연습을 끝내면 원래 화면으로 돌아옵니다.', [['취소'], ['연습 시작', function () { NY.practice(true, 60); }, true]]);
  };

  /* ---------- 받은 기도제목 ---------- */
  function list() {
    var W = NY.mode().wishes, ul = $('ul'), top = ul.scrollTop; $('cnt').textContent = W.length ? W.length + '개' : ''; $('empty').hidden = W.length > 0; ul.textContent = '';
    W.slice().reverse().forEach(function (w) {
      var li = document.createElement('li'), p = document.createElement('p'), b = document.createElement('button');
      p.textContent = w.t; if (w.n) { var s = document.createElement('small'); s.textContent = w.n; p.append(s); }
      b.className = 'btn sm danger'; b.textContent = '지우기';
      b.onclick = function () { var x = NY.erase(w.i); if (x) NY.toast('기도제목을 지웠습니다', '되돌리기', function () { NY.undo(x); }); };
      li.append(p, b); ul.append(li);
    });
    ul.scrollTop = top;
  }
  function netNote() { var ok = NY.linked(), t = ok ? '기도제목을 받고 있습니다' : '기도제목 받기를 연결하는 중입니다'; if ($('net').textContent !== t) { $('net').textContent = t; $('net').classList.toggle('ok', ok); } }

  /* ---------- 보여 줄 화면: 모니터를 골라 새 창으로 ---------- */
  var win = null, name = '', showAt = 0, showFull = false, sd = null, chosen = '';
  try { name = sessionStorage.getItem('newyear-win') || ''; chosen = sessionStorage.getItem('newyear-mon') || ''; } catch (e) {}
  function alive() { return Date.now() - showAt < 2600; }
  function label(s) { return (sd.screens.indexOf(s) + 1) + '번 모니터'; }
  function open(s) {
    var old = win; if (old && !old.closed) old.close(); else if (alive()) NY.tell({ close: true });
    name = 'newyear-show-' + Date.now(); chosen = s ? label(s) : '';
    var f = s ? 'popup,fullscreen,left=' + s.availLeft + ',top=' + s.availTop + ',width=' + s.availWidth + ',height=' + s.availHeight : 'popup,width=1280,height=760';
    win = window.open('show.html?win=1', name, f);
    if (!win) return dialog('새 창이 막혔습니다', '주소창 오른쪽의 팝업 차단 아이콘을 눌러 "항상 허용"을 고른 뒤 다시 눌러 주세요.', [['닫기', null, true]]);
    try { sessionStorage.setItem('newyear-win', name); sessionStorage.setItem('newyear-mon', chosen); } catch (e) {}
    if (s) [300, 1200].forEach(function (t) { setTimeout(function () { try { if (win && !win.closed && !showFull) { win.moveTo(s.availLeft, s.availTop); win.resizeTo(s.availWidth, s.availHeight); } } catch (e) {} }, t); });
    showFull = false; showAt = Date.now() + 1500; panel();
  }
  async function find(quiet) {
    if (!window.getScreenDetails) return quiet || dialog('모니터 목록을 볼 수 없습니다', '크롬이나 엣지에서 열면 모니터를 고를 수 있습니다. 이 브라우저에서는 "창으로 띄우기"를 누르고, 뜬 창을 원하는 모니터로 옮긴 뒤 창을 한 번 눌러 주세요.', [['닫기', null, true]]);
    try { sd = await getScreenDetails(); sd.addEventListener('screenschange', panel); sd.addEventListener('currentscreenchange', panel); }
    catch (e) { if (!quiet) dialog('모니터 목록이 막혀 있습니다', '주소창 왼쪽의 아이콘을 눌러 "창 관리"를 허용해 주세요. 허용하지 않아도 "창으로 띄우기"로 띄운 창을 원하는 모니터로 옮긴 뒤 한 번 누르면 꽉 찹니다.', [['닫기', null, true]]); }
    panel();
  }
  function panel() {
    var on = alive(), box = $('mons'); box.textContent = '';
    if (sd) {
      var ext = sd.screens.find(function (s) { return s !== sd.currentScreen; });
      sd.screens.forEach(function (s) {
        var b = document.createElement('button'), t = document.createElement('b'), z = document.createElement('span'), i = document.createElement('i'), here = on && chosen === label(s); b.className = 'mon' + (here || !on && s === ext ? ' best' : '');
        t.textContent = label(s); z.textContent = s === sd.currentScreen ? '이 조작 화면이 있는 곳' : s.width + ' × ' + s.height; i.textContent = here ? '띄우는 중' : '여기에 띄우기';
        b.append(t, z, i); b.onclick = function () { open(s); }; box.append(b);
      });
    }
    $('sHelp').textContent = on ? (showFull ? '화면이 꽉 차게 나가고 있습니다. 이 조작 화면은 그쪽에 나오지 않습니다.' : '창이 떠 있습니다. "꽉 채우기"를 누르거나 뜬 창을 한 번 눌러 주세요.')
      : sd && sd.screens.length < 2 ? '연결된 모니터가 하나뿐입니다. 프로젝터를 연결하고 윈도우 키와 P를 눌러 "확장"을 고르면 여기에 나옵니다.'
      : sd ? '화면을 내보낼 모니터를 골라 주세요.' : '모니터를 고르면 그쪽에 카운트다운만 나갑니다. 처음 한 번은 브라우저가 묻는 창에서 "허용"을 눌러 주세요.';
    $('bFind').hidden = !!sd; $('bFind').classList.toggle('pri', !on); $('bFull').hidden = !on || showFull; $('bFull').classList.toggle('pri', on && !showFull); $('bClose').hidden = !on; $('bOpen').hidden = on; $('aHere').hidden = on;
  }
  /* 작게 띄우기: 다른 창 위에 늘 떠 있는 작은 창(크롬, 엣지). 안 되는 브라우저에서는 작은 보통 창을 엽니다. */
  var pip = null;
  $('bMini').onclick = async function () {
    if (pip) { pip.close(); return; }
    var url = new URL('show.html?peek=1&mini=1&v=13', location.href).href;
    if (window.documentPictureInPicture) try {
      pip = await documentPictureInPicture.requestWindow({ width: 512, height: 288 });
      var d = pip.document, f = d.createElement('iframe'); d.title = '새해 카운트다운'; d.body.style.cssText = 'margin:0;background:#0a1122;overflow:hidden';
      f.src = url; f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0'; d.body.append(f);
      $('bMini').textContent = '작은 창 닫기'; pip.addEventListener('pagehide', function () { pip = null; $('bMini').textContent = '작게 띄우기'; });
      return;
    } catch (e) { pip = null; }
    if (window.open(url, 'newyear-mini', 'popup,width=512,height=288')) NY.toast('작은 창을 띄웠습니다. 다른 창을 누르면 뒤로 갈 수 있습니다');
    else dialog('새 창이 막혔습니다', '주소창 오른쪽의 팝업 차단 아이콘을 눌러 "항상 허용"을 고른 뒤 다시 눌러 주세요.', [['닫기', null, true]]);
  };
  $('bFind').onclick = function () { find(); }; $('bOpen').onclick = function () { open(null); };
  $('bFull').onclick = function () {
    if ((!win || win.closed) && name && alive()) win = window.open('', name);
    try { win.focus(); win.postMessage('newyear-full', { targetOrigin: location.origin, delegate: 'fullscreen' }); } catch (e) { try { win.postMessage('newyear-full', location.origin); } catch (x) {} }
    setTimeout(function () { if (!showFull) NY.toast('뜬 창을 한 번 누르면 꽉 찹니다'); }, 1800);
  };
  $('bClose').onclick = function () { if (win && !win.closed) win.close(); NY.tell({ close: true }); showAt = 0; panel(); };

  /* ---------- 창, 설치 ---------- */
  function dialog(title, body, acts) {
    $('dlgT').textContent = title; $('dlgP').textContent = body; $('dlgA').textContent = '';
    acts.forEach(function (a) { var b = document.createElement('button'); b.className = 'btn' + (a[2] ? ' pri' : ''); b.textContent = a[0]; b.onclick = function () { $('dlg').hidden = true; if (a[1]) a[1](); }; $('dlgA').append(b); });
    $('dlg').hidden = false; $('dlgA').lastChild.focus();
  }
  addEventListener('keydown', function (e) { if (e.key === 'Escape') $('dlg').hidden = true; });
  var ask = null; $('bInstall').hidden = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', function () { $('bInstall').hidden = true; });
  $('bInstall').onclick = function () {
    if (ask) { ask.prompt(); ask = null; return; }
    var u = navigator.userAgent, how = /iPhone|iPad|iPod/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? '사파리의 공유 버튼을 누르고 "홈 화면에 추가"를 골라 주세요.' : /SamsungBrowser/.test(u) ? '아래쪽 메뉴(≡)에서 "현재 페이지 추가"를 누르고 "홈 화면"을 골라 주세요.' : /Android/.test(u) ? '크롬 오른쪽 위 메뉴(⋮)에서 "홈 화면에 추가"를 눌러 주세요.' : '주소창 오른쪽 끝의 설치 아이콘을 눌러 주세요. 크롬과 엣지에서 됩니다.';
    dialog('홈 화면에 설치', how, [['닫기', null, true]]);
  };
  var lock; async function awake() { if (document.hidden || !navigator.wakeLock) return; try { lock = await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', awake); addEventListener('pointerdown', function () { if (!lock || lock.released) awake(); }); awake();

  /* ---------- 시작 ---------- */
  var was = null;
  NY.on(function (what, d) {
    if (what === 'tick') { clock(); var a = alive() + '|' + showFull; if (a !== was) { was = a; panel(); } }
    else if (what === 'mode') { list(); clock(); } else if (what === 'wishes') list(); else if (what === 'net') netNote();
    else if (what === 'msg' && d.show != null) { showAt = d.show ? Math.max(showAt, Date.now()) : 0; if (d.show) showFull = d.full; }
  });
  NY.start(); netNote(); panel();
  if (navigator.permissions) navigator.permissions.query({ name: 'window-management' }).then(function (p) { if (p.state === 'granted') find(true); }).catch(function () {});
})();
