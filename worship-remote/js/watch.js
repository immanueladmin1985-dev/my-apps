'use strict';
/* 예배 리모컨 — 문제 알림: 방송이나 카메라에 문제가 있으면 리모컨을 닫아 두어도 이 핸드폰으로 알림을 받음
   실제 점검과 보내기는 PC 프로그램이 합니다 (약속: pc-kit/GUIDE.md). PC가 꺼져 있을 때는 pc-kit/away.gs 가 대신 봅니다.
   PC가 state 안의 watch 를 적어 주기 전에는 "준비 전"으로만 보입니다.
   state.watch = { v:1, pub, sched:[{d:[요일],s,e}], ph:[등록된 폰 uid 앞 8자], now:{at,obs,live,yt,cam}, away:{at} } */
window.Watch = (() => {
  const DAY = ['일', '월', '화', '수', '목', '금', '토'];
  const W = { open: false, busy: '', edit: null, sync: '', fail: 0, html: '' };
  const mine = () => { if (!S.wt || typeof S.wt !== 'object') S.wt = {}; return S.wt; };
  const info = () => { const w = V.st && V.st.watch; return w && w.v === 1 && w.pub && Array.isArray(w.sched) ? w : null; };
  const pcOn = () => !!(V.pc && V.pc.on);
  const can = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window && window.isSecureContext;
  const perm = () => 'Notification' in window ? Notification.permission : 'none';
  const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const me = () => String(V.uid).slice(0, 8);
  const listed = w => !!(w && (w.ph || []).includes(me()));
  const on = w => !!mine().ep && perm() === 'granted' && listed(w);
  const hm = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  const day = t => new Date(t).toDateString() === new Date().toDateString() ? '오늘' : new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });

  /* ---------- 켜기 · 끄기 ---------- */
  const key = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  const same = (buf, arr) => { if (!buf) return false; const a = new Uint8Array(buf); return a.length === arr.length && a.every((x, i) => x === arr[i]); };
  async function reg(){
    const r = await Promise.race([navigator.serviceWorker.ready, new Promise(ok => setTimeout(() => ok(null), 8000))]);
    if (!r) throw new Error('앱을 완전히 닫았다가 다시 열고 눌러 주세요.');
    return r;
  }
  async function askPerm(){
    if (!can()) throw new Error(ios() ? '아이폰은 홈 화면에 추가한 아이콘으로 열어야 알림을 받을 수 있습니다.' : '이 브라우저는 알림을 받을 수 없습니다. 크롬으로 열어 주세요.');
    const p = perm() === 'granted' ? 'granted' : await Notification.requestPermission();
    if (p === 'denied') throw new Error('알림이 막혀 있습니다. 핸드폰 설정의 앱 알림에서 허용한 뒤 다시 눌러 주세요.');
    if (p !== 'granted') throw new Error('알림 허용을 골라 주세요.');
  }
  async function getSub(pub){
    const r = await reg(), k = key(pub);
    let s = await r.pushManager.getSubscription();
    if (s && !same(s.options && s.options.applicationServerKey, k)){ await s.unsubscribe().catch(() => {}); s = null; }
    return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  }
  const tell = s => { const j = s.toJSON(); return send('watchOn', { sub: { endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } }, name: S.name || guessName() }); };
  async function turnOn(){
    const w = info(); if (!w) return;
    await askPerm();
    let s; try{ s = await getSub(w.pub); }catch(e){ throw e.name ? new Error('알림 주소를 받지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요.') : e; }
    await tell(s);
    Object.assign(mine(), { ep: s.endpoint, off: false }); save();
  }
  async function turnOff(){
    // PC가 꺼져 있어도 이 핸드폰에서 먼저 끊으므로 바로 안 온다
    try{ const r = await reg(), s = await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); }catch(e){}
    Object.assign(mine(), { ep: '', off: true }); save();
    if (pcOn()) try{ await send('watchOff', {}); mine().off = false; save(); }catch(e){}
  }
  // 앱을 열 때: 알림 주소가 바뀌었거나 PC 목록에서 빠졌으면 조용히 맞춘다
  async function syncUp(){
    const w = info(), m = mine(); if (!w || !pcOn() || V.mgr) return;
    const k = [w.pub, listed(w), !!m.off, !!m.ep].join('|'); if (W.sync === k || Date.now() - W.fail < 60000) return; W.sync = k;
    try{
      if (m.off){ await send('watchOff', {}); m.off = false; save(); return; }
      if (!m.ep || perm() !== 'granted' || !can()) return;
      const s = await getSub(w.pub);
      if (s.endpoint !== m.ep || !listed(w)){ await tell(s); m.ep = s.endpoint; save(); }
    }catch(e){ W.sync = ''; W.fail = Date.now(); }
  }

  /* ---------- 화면 ---------- */
  function card(st){
    const w = info();
    const t = !w ? '아직 준비 전입니다. 지금은 알림이 오지 않습니다.' : on(w) ? '이 핸드폰으로 알림이 옵니다.' : '이 핸드폰은 알림이 꺼져 있습니다.';
    return `<div class="card"><h2>문제 알림</h2><div class="dim">방송이나 카메라가 안 켜지면 알려 줍니다.<br>${esc(t)}</div><button class="btn wide" style="margin-top:10px" data-wt="open">알림 설정</button></div>`;
  }
  const MARK = { true: ['ok', '정상'], false: ['bad', '문제 있음'], null: ['na', '확인 못 함'] };
  function nowHtml(w){
    const n = w.now || {}, a = w.away || {}, seen = n.cam && n.cam !== 'unknown', camOk = !seen || n.cam === 'blue' ? null : n.cam === 'ok', pwOk = seen ? n.cam !== 'blue' : null;
    const row = (t, v, x) => { const m = x || (n.at ? MARK[String(v === undefined ? null : v)] : ['na', '점검 전']) || MARK.null; return `<div class="wt-r"><span>${t}</span><b class="wt-${m[0]}">${m[1]}</b></div>`; };
    return `<div class="card"><h2>점검 결과</h2>
      ${row('OBS 켜짐', n.obs)}${row('방송 나감', n.live)}${row('유튜브 라이브', n.yt)}${row('강대상 카메라', camOk)}${row('순차전원기', pwOk)}
      ${row('컴퓨터 꺼짐 알림', null, a.at ? ['ok', '켜짐'] : ['na', '준비 전'])}
      <div class="dim" style="margin-top:8px">${n.at ? '마지막 점검: ' + day(n.at) + ' ' + hm(n.at) : '정한 시각이 되면 점검합니다.'}</div></div>`;
  }
  function schedHtml(w, dis){
    const L = W.edit || w.sched, d = dis ? 'disabled' : '';
    return `<div class="card"><h2>점검할 때</h2>
      ${L.map((r, i) => `<div class="wt-s" data-i="${i}">
        <div class="wt-d">${DAY.map((n, k) => `<button ${d} data-wd="${k}" class="${r.d.includes(k) ? 'on' : ''}" aria-pressed="${r.d.includes(k)}">${n}</button>`).join('')}</div>
        <div class="wt-t"><input type="time" data-wk="s" value="${esc(r.s)}" aria-label="시작 시각" ${d}><span>~</span><input type="time" data-wk="e" value="${esc(r.e)}" aria-label="끝 시각" ${d}></div>
        ${L.length > 1 ? `<button class="wt-x" data-wt="del" ${d}>이 줄 지우기</button>` : ''}</div>`).join('')}
      <button class="btn wide" data-wt="add" ${d || (L.length >= 7 ? 'disabled' : '')}>요일과 시각 추가</button>
      ${W.edit ? `<div class="grid2" style="margin-top:10px"><button class="btn" data-wt="undo">되돌리기</button><button class="btn pri" data-wt="save" ${d || (W.busy ? 'disabled' : '')}>${W.busy === 'save' ? '저장하는 중…' : '저장'}</button></div>` : ''}
      <div class="dim" style="margin-top:10px">방송이 켜지고 5분쯤 뒤를 시작 시각으로 두면 좋습니다. 끝나기 15분 전부터는 방송이 멈춰도 예배가 끝난 것으로 봅니다.</div></div>`;
  }
  function body(){
    const w = info();
    if (!w) return `<div class="card"><h2>아직 준비 전입니다</h2>
      <div class="dim">교회 컴퓨터 프로그램에 점검 기능을 넣은 뒤부터 쓸 수 있습니다. <b style="color:#f0c27a">지금은 방송이나 카메라에 문제가 있어도 알림이 오지 않습니다.</b></div></div>
      <div class="card"><h2>이 핸드폰 미리 확인하기</h2><div class="dim">이 핸드폰에 알림이 뜨는지만 봅니다. 점검과는 상관없습니다.</div><button class="btn wide" style="margin-top:10px" data-wt="local" ${W.busy ? 'disabled' : ''}>알림 띄워 보기</button></div>`;
    const dis = !pcOn(), y = on(w);
    return `${dis ? '<div class="warnbox">교회 컴퓨터가 꺼져 있어서 지금은 바꿀 수 없습니다. 켜져 있을 때 다시 열어 주세요.</div>' : ''}
      <div class="card"><div class="sw"><span class="t"><b>알림 받기</b><br><small class="dim">${y ? '리모컨을 닫아 두어도 옵니다' : '이 핸드폰은 꺼져 있습니다'}</small></span><button class="tg ${y ? 'on' : ''}" data-wt="tog" role="switch" aria-checked="${y}" aria-label="알림 받기" ${W.busy || (dis && !y) ? 'disabled' : ''}></button></div>
      <button class="btn wide" style="margin-top:8px" data-wt="test" ${y && !dis && !W.busy ? '' : 'disabled'}>${W.busy === 'test' ? '보내는 중…' : '시험 알림 받기'}</button></div>
      ${schedHtml(w, dis)}${nowHtml(w)}`;
  }
  function paint(force){
    const ov = document.querySelector('#wtOv'); if (!ov || !W.open) return;
    const ae = document.activeElement;
    // 시각을 고르는 중에는 다시 그리지 않음
    if (!force && ae && ae.dataset && ae.dataset.wk) return;
    const b = ov.querySelector('.wt-b'), h = body(); if (!force && W.html === h) return;
    const y = b.scrollTop; b.innerHTML = h; W.html = h; b.scrollTop = y;
  }
  function open(){
    let ov = document.querySelector('#wtOv');
    if (!ov){
      ov = document.createElement('div'); ov.id = 'wtOv';
      ov.innerHTML = '<div class="wt-h"><b>문제 알림</b><span style="flex:1"></span><button class="btn sm" data-wt="close">닫기</button></div><div class="wt-b"></div>';
      document.body.appendChild(ov); ov.addEventListener('click', click); ov.addEventListener('change', change);
    }
    W.open = true; W.edit = null; ov.classList.remove('hidden'); paint(true);
  }
  function close(){ W.open = false; W.edit = null; const ov = document.querySelector('#wtOv'); if (ov) ov.classList.add('hidden'); }
  const draft = () => W.edit || (W.edit = JSON.parse(JSON.stringify(info().sched)));
  function bad(L){ for (const r of L){ if (!r.d.length) return '요일을 하나 이상 골라 주세요.'; if (!r.s || !r.e || r.s >= r.e) return '끝 시각은 시작 시각보다 늦어야 합니다.'; } return ''; }
  async function run(name, f, okMsg){
    if (W.busy) return; W.busy = name; paint(true);
    try{ const r = await f(); const t = typeof okMsg === 'function' ? okMsg(r) : okMsg; if (t) toast(t, 'ok'); }catch(e){ toast(e.message || '하지 못했습니다.', 'err'); }
    W.busy = ''; paint(true); render();
  }
  async function click(e){
    const d = e.target.closest('[data-wd]');
    if (d){ const r = draft()[+d.closest('.wt-s').dataset.i], k = +d.dataset.wd; r.d = r.d.includes(k) ? r.d.filter(x => x !== k) : r.d.concat(k).sort(); return paint(true); }
    const b = e.target.closest('[data-wt]'); if (!b || b.disabled) return;
    const k = b.dataset.wt;
    if (k === 'close'){
      if (W.edit && !(await modal('<p class="msg">바꾼 시각을 저장하지 않고 닫을까요?</p>', [{ label: '계속 고치기', val: false }, { label: '닫기', val: true, cls: 'pri' }]))) return;
      return close();
    }
    if (k === 'add'){ draft().push({ d: [], s: '19:45', e: '21:00' }); return paint(true); }
    if (k === 'del'){ draft().splice(+b.closest('.wt-s').dataset.i, 1); return paint(true); }
    if (k === 'undo'){ W.edit = null; return paint(true); }
    if (k === 'save'){ const L = W.edit, x = bad(L); if (x) return toast(x, 'warn'); return run('save', async () => { await send('watchSet', { sched: L }); if (V.st && V.st.watch) V.st.watch.sched = L; W.edit = null; }, '점검 시각을 저장했습니다'); }
    if (k === 'tog'){ const y = on(info()); return run('tog', async () => { await (y ? turnOff() : turnOn()); const w = V.st && V.st.watch; if (w) w.ph = (w.ph || []).filter(x => x !== me()).concat(y ? [] : [me()]); }, y ? '이 핸드폰의 알림을 껐습니다' : '이 핸드폰의 알림을 켰습니다'); }
    if (k === 'test') return run('test', () => send('watchTest', {}, 20000), '교회 컴퓨터가 시험 알림을 보냈습니다');
    if (k === 'local') return run('local', async () => { await askPerm(); await (await reg()).showNotification('예배 리모컨 알림 확인', { body: '이 핸드폰에는 알림이 이렇게 뜹니다.', icon: 'icon-192.png', tag: 'wr-local' }); }, '');
  }
  function change(e){ const k = e.target.dataset && e.target.dataset.wk; if (!k) return; draft()[+e.target.closest('.wt-s').dataset.i][k] = e.target.value; e.target.blur(); paint(true); }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-wt="open"]'); if (b) open(); });
  // [더 보기] 단추 아래에 적는 짧은 상태
  const line = () => { const w = info(); return !w ? '준비 전' : on(w) ? '이 폰으로 옴' : '이 폰은 꺼짐'; };
  return { card, line, open, close, paint, syncUp, isOpen: () => W.open };
})();
