'use strict';
/* 바로컷 공통 도구: 화면 요소, 알림, 창, 시트, 설정 */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const inFrame = (() => { try { return window.top !== window; } catch (e) { return true; } })();
const APP_URL = 'https://immanueladmin1985-dev.github.io/my-apps/barocut/';

/* 시간 표시: 0:05.3 */
function tc(s, dec) {
  s = Math.max(0, s || 0);
  const m = Math.floor(s / 60), r = s - m * 60;
  if (dec === 0) return `${m}:${String(Math.floor(r)).padStart(2, '0')}`;
  return `${m}:${r.toFixed(1).padStart(4, '0')}`;
}
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function debounce(fn, ms) { let t = 0; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
function safeName(s) { return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || '바로컷'; }

/* 설정 (이 기기에만 저장) */
const SK = 'barocut.settings';
const S = Object.assign({
  autoFS: true, installDismissed: false, model: '', church: '대한예수교장로회\n임마누엘교회', foot: '설교 : 홍사현 담임목사',
  quality: 1080, addDate: true, tipSeen: false
}, (() => { try { return JSON.parse(localStorage.getItem(SK) || '{}'); } catch (e) { return {}; } })());
function saveS() { try { localStorage.setItem(SK, JSON.stringify(S)); } catch (e) {} }

/* 짧은 알림 */
/* 짧은 알림. act = { label, fn } 를 주면 오른쪽에 버튼(예: 되돌리기)이 붙습니다. */
function toast(msg, kind, act) {
  const w = $('#toasts'); if (!w) return;
  const d = document.createElement('div'); d.className = 'toast' + (kind === 'err' ? ' err' : '') + (act ? ' has-act' : '');
  const sp = document.createElement('span'); sp.textContent = msg; d.appendChild(sp);
  if (act) {
    const b = document.createElement('button'); b.className = 't-act'; b.type = 'button'; b.textContent = act.label;
    b.onclick = () => { d.remove(); act.fn(); }; d.appendChild(b);
  }
  w.appendChild(d); setTimeout(() => d.remove(), act ? 5000 : kind === 'err' ? 5000 : 3000);
}

/* 가운데 창: 버튼 [{label, val, cls}] 중 누른 val을 돌려줌 */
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
function askText(title, value, opts) {
  opts = opts || {};
  return new Promise(ok => {
    const d = document.createElement('div'); d.className = 'dlg';
    d.innerHTML = `<div role="dialog" aria-modal="true"><h2 class="one">${esc(title)}</h2>
      <input class="input" id="askIn" maxlength="${opts.max || 60}" value="${esc(value || '')}">
      <div class="acts"><button class="btn" data-v="0">취소</button><button class="btn pri" data-v="1">${esc(opts.ok || '확인')}</button></div></div>`;
    const inp = d.querySelector('#askIn');
    const done = v => { d.remove(); ok(v); };
    d.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) done(b.dataset.v === '1' ? inp.value.trim() : null); else if (e.target === d) done(null); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value.trim()); });
    $('#layer').appendChild(d); inp.focus(); inp.select();
  });
}

/* 아래에서 올라오는 시트. 큰 화면에서는 오른쪽 패널(#side)에 넣음 */
const Sheet = {
  cur: null,
  open(title, html, mount, opts) {
    Sheet.close(true);
    opts = opts || {};
    const side = opts.side !== false && window.matchMedia('(min-width: 900px)').matches && $('#side') && !$('#ed').hidden;
    const box = document.createElement('div');
    box.className = side ? 'panel' : 'sheet';
    box.innerHTML = `<div class="sheet-h"><h2>${esc(title)}</h2><button class="ibtn" data-close aria-label="닫기">${ic('x')}</button></div><div class="sheet-b">${html}</div>`;
    let scrim = null;
    if (side) { $('#side').innerHTML = ''; $('#side').appendChild(box); $('#side').classList.add('on'); }
    else {
      scrim = document.createElement('div'); scrim.className = 'scrim' + (opts.light || !$('#ed').hidden ? ' light' : '');
      scrim.onclick = () => Sheet.close();
      $('#layer').append(scrim, box);
    }
    box.querySelector('[data-close]').onclick = () => Sheet.close();
    Sheet.cur = { box, scrim, side, onClose: opts.onClose };
    if (mount) mount(box);
    return box;
  },
  close(silent) {
    const c = Sheet.cur; if (!c) return;
    Sheet.cur = null;
    c.box.remove(); if (c.scrim) c.scrim.remove();
    if (c.side) $('#side').classList.remove('on');
    if (c.onClose) c.onClose();
  }
};

/* ---------- 홈 화면 설치·전체화면 (CLAUDE.md 공통 규칙) ---------- */
document.querySelectorAll('body meta, body link[rel]').forEach(n => document.head.appendChild(n));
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
window.addEventListener('appinstalled', () => { installEvt = null; S.installDismissed = true; saveS(); paintInstall(); toast('홈 화면에 설치했습니다'); });
function paintInstall() {
  const sa = isStandalone();
  $('#banner').hidden = sa || inFrame || S.installDismissed || location.protocol === 'file:';
  $('#bFs').hidden = !FS.supported();
  const h = $('#hFS'); h.hidden = sa || isPC() || !FS.supported();
  h.innerHTML = ic(FS.on() ? 'minimize' : 'maximize'); h.setAttribute('aria-label', FS.on() ? '전체화면 끝내기' : '전체화면');
  $('#hInst2').hidden = sa;
}
function installSheet() {
  if (isStandalone()) { toast('이미 홈 화면 앱으로 실행 중입니다'); return; }
  if (installEvt) { const ev = installEvt; installEvt = null; try { ev.prompt(); ev.userChoice.then(r => { if (r && r.outcome === 'accepted') { S.installDismissed = true; saveS(); } paintInstall(); }).catch(() => {}); } catch (e) {} return; }
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const samsung = /SamsungBrowser/i.test(ua), inapp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua), mobile = /Android|Mobi/i.test(ua) || ios;
  const k = t => `<span class="kbd">${t}</span>`; let how;
  if (location.protocol === 'file:' || inFrame) how = `<p>지금 화면에서는 설치할 수 없습니다. 크롬이나 사파리에서 <b>${esc(APP_URL.replace('https://', ''))}</b> 주소로 열어 주세요.</p>`;
  else if (inapp) how = `<ol><li>${k('⋮')} 메뉴를 누르세요</li><li><b>다른 브라우저로 열기</b>(크롬·사파리)를 누르세요</li><li>열린 화면에서 다시 <b>설치하기</b>를 누르세요</li></ol>`;
  else if (ios) how = `<ol><li>사파리의 ${k('공유')} 단추를 누르세요</li><li>메뉴를 올려 <b>홈 화면에 추가</b>를 누르세요</li><li>오른쪽 위 <b>추가</b>를 누르세요</li></ol>`;
  else if (samsung) how = `<ol><li>아래 ${k('≡')} 메뉴를 누르세요</li><li><b>현재 페이지 추가</b> → <b>홈 화면</b>을 누르세요</li></ol>`;
  else if (mobile) how = `<ol><li>오른쪽 위 ${k('⋮')} 메뉴를 누르세요</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누르세요</li><li>뜨는 창에서 <b>설치</b>를 누르세요</li></ol>`;
  else how = `<ol><li>크롬·엣지 주소창 오른쪽의 ${k('설치')} 아이콘을 누르세요</li><li>없으면 ${k('⋮')} 메뉴 → <b>앱 설치</b>(또는 <b>전송, 저장 및 공유</b> → <b>페이지를 앱으로 설치</b>)를 누르세요</li></ol>`;
  ask(`<h2 class="one">홈 화면에 설치</h2><div class="how">${how}</div>`, [{ label: '확인', val: 1, cls: 'pri' }]);
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(n => document.addEventListener(n, () => { if (!FS.on()) FS.userExit = true; paintInstall(); }));
document.addEventListener('click', e => {
  if (!S.autoFS || FS.userExit || FS.on() || !FS.supported()) return;
  if (e.target.closest && e.target.closest('#hFS,#banner,.dlg,input[type=file],label')) return;
  FS.enter();
}, true);
if ('serviceWorker' in navigator && location.protocol === 'https:' && !inFrame) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
