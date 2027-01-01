'use strict';
/* 수어 한 걸음 공통 도구: 화면 요소, 알림, 창, 시트, 설정, 설치와 전체화면 */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inFrame = (() => { try { return window.top !== window; } catch (e) { return true; } })();
const APP_URL = 'https://immanueladmin1985-dev.github.io/my-apps/sueo-step/';
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const pick = a => a[Math.floor(Math.random() * a.length)];
function dayStr(d) { d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function addDays(s, n) { const p = s.split('-').map(Number); const d = new Date(p[0], p[1] - 1, p[2]); d.setDate(d.getDate() + n); return dayStr(d); }

/* 설정 (이 기기에만 저장) */
const SK = 'sueo.settings';
const S = Object.assign({ autoFS: true, installDismissed: false, slow: false, mirror: true, sens: 1, hand: 'right', camFlip: false, bgm: true, bgmVol: 50 },
  (() => { try { return JSON.parse(localStorage.getItem(SK) || '{}'); } catch (e) { return {}; } })());
function saveS() { try { localStorage.setItem(SK, JSON.stringify(S)); } catch (e) {} }
/* 2026-12-19 좌우 기준을 바로잡으면서, 임시로 켰을 수 있는 카메라 좌우 바꾸기를 한 번 끕니다. */
if (S.flipFix !== 3) { S.camFlip = false; S.flipFix = 3; saveS(); }

/* 스크롤이 생기지 않게 영상·카메라 칸을 줄입니다. 그래도 넘치면 긴 설명을 두 줄로 줄이고 '더 보기'를 보여 줍니다. */
function fitNoScroll(box) {
  if (!box || !box.isConnected) return;
  box.classList.remove('fit-clamp'); box.style.setProperty('--fit', '1');
  const over = () => box.scrollHeight > box.clientHeight;
  if (over()) {
    for (let k = 19; k >= 8; k--) {
      const s = k / 20;
      if (s < 0.65 && box.querySelector('.sd-t')) box.classList.add('fit-clamp');
      box.style.setProperty('--fit', String(s));
      if (!over()) break;
    }
  }
  $$('.sd-more', box).forEach(b => { const t = b.parentNode.querySelector('.sd-t'); b.hidden = !(t && t.scrollHeight > t.clientHeight + 1); });
}
let fitRaf = 0, fitBox = null, fitRO = null;
/* 글꼴이 늦게 오거나 글이 바뀌어 높이가 달라져도 다시 맞춥니다. */
function fitLater(box) {
  fitBox = box;
  cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(() => fitNoScroll(box));
  try {
    if (!fitRO && window.ResizeObserver) fitRO = new ResizeObserver(() => { if (fitBox) { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(() => fitNoScroll(fitBox)); } });
    if (fitRO && box) { fitRO.disconnect(); fitRO.observe(box); Array.from(box.children).forEach(c => fitRO.observe(c)); }
  } catch (e) {}
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (fitBox === box) fitNoScroll(box); });
}

/* 카메라 칸을 실제 카메라 비율(휴대폰은 세로)에 맞춰 검은 칸이 생기지 않게 합니다. */
function camAspect(v, box, fitBox) {
  const set = () => { if (v.videoWidth && v.videoHeight && box) { box.style.aspectRatio = v.videoWidth + ' / ' + v.videoHeight; if (fitBox) fitLater(fitBox); } };
  set();
  v.addEventListener('loadedmetadata', set);
  v.addEventListener('resize', set);
}

/* 맞고 틀릴 때 짧게 떨림(안 되는 기기에서는 조용히 넘어감) */
function buzz(ok) { try { if (S.vibe !== false && navigator.vibrate) navigator.vibrate(ok ? 25 : [40, 60, 40]); } catch (e) {} }

/* 짧은 알림 */
function toast(msg, kind) {
  const w = $('#toasts'); if (!w) return;
  const d = document.createElement('div'); d.className = 'toast' + (kind === 'err' ? ' err' : '');
  d.textContent = msg; w.appendChild(d);
  setTimeout(() => d.remove(), kind === 'err' ? 5000 : 3000);
}

/* 가운데 창: 버튼 [{label, val, cls}] 중 누른 val 을 돌려줌 */
function ask(html, buttons) {
  return new Promise(ok => {
    const d = document.createElement('div'); d.className = 'dlg';
    d.innerHTML = `<div role="dialog" aria-modal="true">${html}<div class="acts">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div></div>`;
    const done = v => { d.remove(); ok(v); };
    d.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) done(buttons[+b.dataset.i].val); else if (e.target === d) done(undefined); });
    $('#layer').appendChild(d);
    const p = d.querySelector('.btn.pri') || d.querySelector('.btn'); if (p) p.focus();
  });
}

/* 아래에서 올라오는 시트 */
const Sheet = {
  cur: null,
  open(title, html, mount, opts) {
    Sheet.close(true);
    opts = opts || {};
    const box = document.createElement('div'); box.className = 'sheet';
    box.innerHTML = `<div class="sheet-h"><h2>${esc(title)}</h2>${Report.btn()}<button class="ibtn" data-close aria-label="닫기">${ic('x')}</button></div><div class="sheet-b">${html}</div>`;
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    scrim.onclick = () => Sheet.close();
    $('#layer').append(scrim, box);
    box.querySelector('[data-close]').onclick = () => Sheet.close();
    Sheet.cur = { box, scrim, onClose: opts.onClose };
    if (mount) mount(box);
    return box;
  },
  close() {
    const c = Sheet.cur; if (!c) return;
    Sheet.cur = null; c.box.remove(); c.scrim.remove();
    if (c.onClose) c.onClose();
  }
};

/* 화면이 꺼지지 않게 (레슨과 카메라 연습 중) */
const Wake = {
  lock: null, want: false,
  async on() { Wake.want = true; try { if ('wakeLock' in navigator && !Wake.lock) { Wake.lock = await navigator.wakeLock.request('screen'); Wake.lock.addEventListener('release', () => { Wake.lock = null; }); } } catch (e) {} },
  off() { Wake.want = false; try { if (Wake.lock) Wake.lock.release(); } catch (e) {} Wake.lock = null; }
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Wake.want) Wake.on(); });

/* ---------- 홈 화면 설치·전체화면 (CLAUDE.md 공통 규칙) ---------- */
const BOOT_SA = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true;
function isStandalone() { if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) return true; if (document.fullscreenElement || document.webkitFullscreenElement) return BOOT_SA; return BOOT_SA || matchMedia('(display-mode: fullscreen)').matches; }
// PC(마우스가 주 입력인 기기)에서는 전체화면 버튼과 자동 전체화면을 쓰지 않습니다(사용자 요청 2026-12-14).
function isPC() { try { return !matchMedia('(pointer: coarse)').matches && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); } catch (e) { return false; } }
const FS = {
  userExit: false,
  supported() { const d = document.documentElement; return !isPC() && !!(d.requestFullscreen || d.webkitRequestFullscreen) && !isStandalone() && !inFrame; },
  on() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  enter() { const d = document.documentElement; try { const r = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : (d.webkitRequestFullscreen && d.webkitRequestFullscreen()); if (r && r.catch) r.catch(() => {}); } catch (e) {} },
  exit() { try { const r = document.exitFullscreen ? document.exitFullscreen() : (document.webkitExitFullscreen && document.webkitExitFullscreen()); if (r && r.catch) r.catch(() => {}); } catch (e) {} },
  toggle() { if (!FS.supported()) { installSheet(); return; } if (FS.on()) { FS.userExit = true; FS.exit(); } else { FS.userExit = false; FS.enter(); } }
};
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; paintInstall(); });
window.addEventListener('appinstalled', () => { installEvt = null; S.installDismissed = true; saveS(); paintInstall(); toast('홈 화면에 설치했어요'); });
function paintInstall() {
  const sa = isStandalone();
  $('#banner').hidden = sa || inFrame || S.installDismissed || location.protocol === 'file:';
  $('#bFs').hidden = !FS.supported();
  const h = $('#hFS'); h.hidden = sa || isPC() || !FS.supported();
  h.innerHTML = ic(FS.on() ? 'minimize' : 'maximize'); h.setAttribute('aria-label', FS.on() ? '전체화면 끝내기' : '전체화면');
}
function installSheet() {
  if (isStandalone()) { toast('이미 홈 화면 앱으로 열려 있어요'); return; }
  if (installEvt) { const ev = installEvt; installEvt = null; try { ev.prompt(); ev.userChoice.then(r => { if (r && r.outcome === 'accepted') { S.installDismissed = true; saveS(); } paintInstall(); }).catch(() => {}); } catch (e) {} return; }
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const samsung = /SamsungBrowser/i.test(ua), inapp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua), mobile = /Android|Mobi/i.test(ua) || ios;
  const k = t => `<span class="kbd">${t}</span>`; let how;
  if (location.protocol === 'file:' || inFrame) how = `<p>지금 화면에서는 설치할 수 없어요. 크롬이나 사파리에서 <b>${esc(APP_URL.replace('https://', ''))}</b> 주소로 열어 주세요.</p>`;
  else if (inapp) how = `<ol><li>${k('⋮')} 메뉴를 누르세요</li><li><b>다른 브라우저로 열기</b>를 누르세요</li><li>열린 화면에서 다시 <b>설치하기</b>를 누르세요</li></ol>`;
  else if (ios) how = `<ol><li>사파리의 ${k('공유')} 단추를 누르세요</li><li>메뉴를 올려 <b>홈 화면에 추가</b>를 누르세요</li><li>오른쪽 위 <b>추가</b>를 누르세요</li></ol>`;
  else if (samsung) how = `<ol><li>아래 ${k('≡')} 메뉴를 누르세요</li><li><b>현재 페이지 추가</b> → <b>홈 화면</b>을 누르세요</li></ol>`;
  else if (mobile) how = `<ol><li>오른쪽 위 ${k('⋮')} 메뉴를 누르세요</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누르세요</li><li>뜨는 창에서 <b>설치</b>를 누르세요</li></ol>`;
  else how = `<ol><li>크롬·엣지 주소창 오른쪽의 ${k('설치')} 아이콘을 누르세요</li><li>없으면 ${k('⋮')} 메뉴 → <b>앱 설치</b>를 누르세요</li></ol>`;
  ask(`<h2 class="one">홈 화면에 설치</h2><div class="how">${how}</div>`, [{ label: '확인', val: 1, cls: 'pri' }]);
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(n => document.addEventListener(n, () => { if (!FS.on()) FS.userExit = true; paintInstall(); }));
document.addEventListener('click', e => {
  if (!S.autoFS || FS.userExit || FS.on() || !FS.supported()) return;
  if (e.target.closest && e.target.closest('#hFS,#banner,.dlg,input[type=file],label')) return;
  FS.enter();
}, true);
if ('serviceWorker' in navigator && location.protocol === 'https:' && !inFrame) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
