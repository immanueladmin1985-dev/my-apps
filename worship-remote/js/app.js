'use strict';
/* 예배 리모컨 — 예배 준비 도우미(PC 프로그램)를 핸드폰으로 조작
   PC와 직접 잇지 않고 Firebase Realtime Database를 우편함처럼 거칩니다 (교회 와이파이·LTE 어디서나).
   wsr/{방}: req/{나} 연결 요청 · allow/{나} PC가 허락함 · pc 켜짐 · state 상태 · pages 장 목록 · thumb 지금 화면 · cmd 명령 · res/{나} 결과
   방 이름은 PC 프로그램의 QR에만 들어 있고, 처음에는 PC에서 [허락]을 눌러야 씁니다. */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'worshipRemote';
const S = Object.assign({ room: '', name: '', tab: 'show', autoFS: true, installDismissed: false }, (() => { try{ return JSON.parse(localStorage.getItem(KEY) || '{}'); }catch(e){ return {}; } })());
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };
const code4 = uid => { let h = 0; for (const c of String(uid)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return String(h % 10000).padStart(4, '0'); };   // PC 창에도 같은 번호가 보임
const V = { screen: 'boot', uid: '', db: null, pc: null, st: null, pages: [], thumb: null, offs: [], wait: {}, yt: { list: null, loading: false, err: '' }, vmt: { list: null, loading: false, err: '' }, rs: { plan: null, loading: false, err: '' }, q: { plan: null, list: null, loading: false, err: '' }, noteAt: 0, req: null, err: '', pw: { at: '', until: '22:40' } };

/* ---------- 주소의 방 이름 (#r=…) ---------- */
(() => {
  const m = /[#&]r=([A-Za-z0-9]{20,64})/.exec(location.hash);
  if (m){ if (m[1] !== S.room){ S.room = m[1]; save(); } try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){} }
})();

// 주소 끝이 #selah 나 ?selah 이면 반주기 탭으로 바로 열림
if (location.hash === '#selah' || location.search === '?selah'){ S.tab = 'selah'; save(); try{ history.replaceState(null, '', location.pathname); }catch(e){} }

/* ---------- Firebase ---------- */
function loadScript(src){ return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.appendChild(s); }); }
async function fb(){
  if (V.db) return V.db;
  if (!window.firebase || !firebase.database) for (const f of ['app', 'auth', 'database']) await loadScript(`vendor/firebase-${f}-compat.js`);
  const app = firebase.apps.find(a => a.name === 'wr') || firebase.initializeApp(window.FIREBASE_CONFIG, 'wr');
  const auth = app.auth();
  if (!auth.currentUser) await new Promise(ok => { const off = auth.onAuthStateChanged(() => { off(); ok(); }); });   // 저장된 로그인부터 기다림
  if (!auth.currentUser) await auth.signInAnonymously();
  V.uid = auth.currentUser.uid; V.db = app.database();
  return V.db;
}
const P = s => `wsr/${S.room}/${s}`;
const TS = () => firebase.database.ServerValue.TIMESTAMP;
function listen(path, ev, cb, onErr){ const r = V.db.ref(path); const f = r.on(ev, s => cb(s), e => { if (onErr) onErr(e); }); V.offs.push(() => r.off(ev, f)); }
function stopAll(){ V.offs.forEach(f => { try{ f(); }catch(e){} }); V.offs = []; }

async function boot(){
  stopAll();
  if (!S.room){ V.screen = 'need'; return render(); }
  if (!window.FIREBASE_CONFIG || !window.FIREBASE_CONFIG.apiKey){ V.screen = 'err'; V.err = '설정이 비어 있습니다.'; return render(); }
  V.screen = 'boot'; render();
  try{ await fb(); }catch(e){ V.screen = 'err'; V.err = /admin-restricted|operation-not-allowed/.test(e.code || '') ? 'Firebase 익명 로그인이 꺼져 있습니다.' : '인터넷에 연결하지 못했습니다.'; render(); setTimeout(boot, 8000); return; }
  // 허락받았는지
  listen(P('allow/' + V.uid), 'value', s => {
    const ok = !!s.val(); V.mgr = ok && s.val().role === 'manager';
    if (ok && V.screen === 'main'){ mgrTab(); if (V.mgr && window.Watch) Watch.close(); render(); }
    if (ok && V.screen !== 'main') startMain();
    else if (!ok && V.screen === 'main'){ stopAll(); V.screen = 'pair'; V.req = null; toast('PC에서 이 핸드폰 연결을 뺐습니다. 다시 요청해 주세요.', 'warn'); boot(); }
    else if (!ok && V.screen !== 'pair' && V.screen !== 'main'){ V.screen = 'pair'; render(); }
  }, () => { V.screen = 'err'; V.err = 'Firebase 규칙이 막고 있습니다.'; render(); });
  listen(P('req/' + V.uid), 'value', s => { const was = V.req; V.req = s.val(); if (was && !V.req && V.screen === 'pair') toast('요청이 끝났습니다. 허락되지 않았으면 다시 요청해 주세요.', 'info'); if (V.screen === 'pair') render(); });
}
async function askJoin(){
  const name = ($('#nm') && $('#nm').value.trim()) || S.name || guessName();
  S.name = name.slice(0, 40); save();
  try{ await V.db.ref(P('req/' + V.uid)).set({ name: S.name, t: TS() }); toast('PC에 연결 요청을 보냈습니다. PC 화면에서 [허락]을 눌러 주세요.', 'ok'); }
  catch(e){ toast('요청하지 못했습니다. PC의 주소가 바뀌었을 수 있습니다. PC 프로그램 [핸드폰]의 QR을 다시 찍어 주세요.', 'err'); }
}
function guessName(){ const ua = navigator.userAgent; return /iPhone/.test(ua) ? '아이폰' : /iPad/.test(ua) ? '아이패드' : /SM-|Samsung/i.test(ua) ? '갤럭시' : /Android/.test(ua) ? '안드로이드 핸드폰' : '핸드폰'; }

function startMain(){
  V.screen = 'main'; mgrTab(); render();
  listen(P('pc'), 'value', s => { V.pc = s.val(); paintPc(); if (window.Watch){ Watch.paint(); Watch.syncUp(); } });
  listen(P('state'), 'value', s => {
    const v = s.val(); let st = null; try{ st = v ? JSON.parse(v.j) : null; }catch(e){}
    const first = !V.st; V.st = st;
    if (st && st.notes){ if (first) V.noteAt = Math.max(0, ...st.notes.map(n => n.at)); else for (const n of st.notes) if (n.at > V.noteAt){ V.noteAt = n.at; toast('PC: ' + n.t, n.k); } }
    render(); gridPaint(); if (window.Watch){ Watch.paint(); Watch.syncUp(); }
  });
  listen(P('pages'), 'value', s => { const v = s.val(); try{ V.pages = v ? JSON.parse(v.j) : []; }catch(e){ V.pages = []; } gridReset(); if (S.tab === 'show') render(); gridPaint(); });
  listen(P('thumb'), 'value', s => {
    V.thumb = s.val(); const im = $('#thImg'), nx = $('#thN');
    if (im && V.thumb && V.thumb.d){ im.src = V.thumb.d; if (nx){ if (V.thumb.nd) nx.src = V.thumb.nd; else nx.removeAttribute('src'); } }
    else if (S.tab === 'show') render();
  });
  listen(P('res/' + V.uid), 'child_added', s => {
    const v = s.val(), w = V.wait[s.key]; V.db.ref(P('res/' + V.uid + '/' + s.key)).remove().catch(() => {});
    if (!w) return; delete V.wait[s.key]; clearTimeout(w.tm);
    let m = ''; try{ m = JSON.parse(v.m); }catch(e){}
    v.ok ? w.ok(m) : w.no(new Error(m || '하지 못했습니다.'));
  });
  wake();
  if (S.tab === 'yt' && !V.yt.list) ytLoad();
  sndTick(); if (S.tab === 'snd') sndLoad();
}

/* ---------- 명령 보내기 ---------- */
function send(c, a, ms){
  if (!V.pc || !V.pc.on) return Promise.reject(new Error('PC 프로그램이 꺼져 있거나 인터넷에 연결되어 있지 않습니다.'));
  const ref = V.db.ref(P('cmd')).push(), id = ref.key;
  return new Promise((ok, no) => {
    V.wait[id] = { ok, no, tm: setTimeout(() => { delete V.wait[id]; no(new Error('PC가 답하지 않습니다. PC 프로그램이 켜져 있는지 확인해 주세요.')); }, ms || 15000) };
    ref.set({ by: V.uid, c, a: JSON.stringify(a || {}), t: TS() }).catch(e => { clearTimeout(V.wait[id] && V.wait[id].tm); delete V.wait[id]; no(new Error('보내지 못했습니다: ' + e.message)); });
  });
}
async function act(c, a, o = {}){
  try{
    if (navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
    const r = await send(c, a, o.ms);
    if (typeof r === 'string' && r && !o.quiet) toast(r, 'ok');
    return r;
  }catch(e){ toast(e.message, 'err'); throw e; }
}

/* ---------- 화면 그리기 ---------- */
const TABS = { show: '화면 넘기기', yt: '유튜브', setup: '예배 세팅', snd: '소리', up: '영상', shorts: '쇼츠 만들기', selah: '반주기' };
// PC와 잇지 않아도 쓰는 탭
const SOLO = ['shorts', 'selah'];
// 관리자 폰(PC에서 정함)은 예배 PPT, 반주기, 소리만 보임. 실제로 막는 것은 PC 프로그램
const MGR_TABS = ['show', 'snd', 'selah'];
function mgrTab(){ if (V.mgr && !MGR_TABS.includes(S.tab)){ S.tab = 'show'; save(); } }
// 반주기 탭이 교회 컴퓨터를 거쳐 조작할 때 쓰는 길
const SELAH = { st: () => V.screen === 'main' && V.pc && V.pc.on && V.st && V.st.selah || null, pic: () => !!(V.screen === 'main' && V.pc && V.pc.on && V.st && (V.st.mgShot || V.st.selah && V.st.selah.shot)), send: (c, a, ms) => send(c, a, ms),
  ask: (t, l) => modal(`<p class="msg">${esc(t)}</p>`, [{ label: '닫기', val: false }, { label: l, val: true, cls: 'red' }]) };
function paintPc(){
  const box = $('#pcSt'); box.classList.toggle('hidden', V.screen !== 'main');
  const on = !!(V.pc && V.pc.on); $('#pcDot').className = 'dot ' + (on ? 'on' : 'off'); $('#pcTxt').textContent = on ? 'PC 켜짐' : 'PC 꺼짐'; if (window.Selah) Selah.refresh();
}
function render(){
  const ae = document.activeElement; if (ae && ae.dataset && ae.dataset.pw && V.screen === 'main' && S.tab === 'setup') return;
  if (S.tab === 'snd' && SND.drag && V.screen === 'main') return;   // 볼륨을 끄는 중이면 다시 그리지 않음   // 전원 시각을 고르는 중이면 화면을 다시 그리지 않음
  paintPc();
  const shortsOn = S.tab === 'shorts' && (V.screen === 'main' || V.shortsOnly);
  const selahOn = S.tab === 'selah';
  $('#tabs').classList.toggle('hidden', V.screen !== 'main' && !V.shortsOnly && !selahOn);
  const mgr = V.mgr && V.screen === 'main'; $('#tabs').classList.toggle('mgr', mgr);
  document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === S.tab); b.classList.toggle('hidden', mgr && !MGR_TABS.includes(b.dataset.tab)); });
  const m = $('#main');
  if (shortsOn){ if (!m.querySelector('#sh-root')){ m.innerHTML = Shorts.html(); Shorts.mount(m.querySelector('#sh-root').parentNode, toast); } return; }
  // 반주기 탭은 폰이 반주기와 바로 이어지므로, PC 상태가 바뀌어도 다시 그리지 않음
  if (selahOn){ if (!m.querySelector('#se-root')){ m.innerHTML = Selah.html(); Selah.mount(m, toast, SELAH); } return; }
  if (V.screen === 'boot'){ m.innerHTML = '<div class="pair"><p class="dim">연결하는 중…</p></div>'; return; }
  if (V.screen === 'err'){ m.innerHTML = `<div class="pair"><h2>연결하지 못했습니다</h2><p class="dim">${esc(V.err)}</p><button class="btn pri" data-x="retry">다시 해 보기</button></div>`; return; }
  if (V.screen === 'need'){ m.innerHTML = `<div class="pair"><h2>PC와 연결하기</h2><p class="dim">PC의 <b>예배 준비 도우미</b> 왼쪽 아래 <b>[핸드폰]</b> 단추를 누르고<br>[켜기]를 누른 뒤 나오는 <b>QR 코드를 핸드폰 카메라로 찍어</b> 주세요.</p>${shortsLink()}</div>`; return; }
  if (V.screen === 'pair'){
    m.innerHTML = V.req
      ? `<div class="pair"><h2>PC의 허락을 기다리는 중</h2><p class="dim">PC 화면에 뜬 창에서 이 번호를 확인하고 <b>[허락]</b>을 눌러 주세요.</p><div class="code">${code4(V.uid)}</div><p class="dim">PC 창이 안 보이면 프로그램이 트레이에 숨어 있을 수 있습니다.</p><button class="btn" data-x="join">요청 다시 보내기</button></div>`
      : `<div class="pair"><h2>이 핸드폰 연결하기</h2><p class="dim">PC에 보일 이 핸드폰 이름</p><input type="text" id="nm" maxlength="40" value="${esc(S.name || guessName())}"><button class="btn pri wide" data-x="join">PC에 연결 요청</button><p class="dim" style="margin-top:16px">확인 번호: <b>${code4(V.uid)}</b></p>${shortsLink()}</div>`;
    return;
  }
  const st = V.st;
  if (!st){ m.innerHTML = `<div class="pair"><p class="dim">${V.pc && V.pc.on ? 'PC 상태를 받는 중…' : 'PC 프로그램이 꺼져 있습니다.<br>PC에서 예배 준비 도우미를 켜면 여기에 바로 나타납니다.'}</p></div>`; return; }
  const off = !(V.pc && V.pc.on) ? `<div class="card" style="border-color:#7f1d1d"><b style="color:#fca5a5">PC 프로그램이 꺼져 있습니다</b><div class="dim">아래는 마지막으로 받은 상태입니다. PC에서 프로그램을 켜면 다시 조작할 수 있습니다.</div></div>` : '';
  const top = S.tab === 'show' ? (m.querySelector('.pl') || {}).scrollTop : null;
  const sTop = S.tab === 'snd' ? window.scrollY : null;
  m.innerHTML = off + ({ show: showHtml, yt: ytHtml, setup: setupHtml, snd: sndHtml, up: vmHtml }[S.tab] || showHtml)(st);
  if (sTop != null) window.scrollTo(0, sTop);
  const pl = m.querySelector('.pl');
  if (pl){ if (top != null && V.plKeep) pl.scrollTop = top; else { const c = pl.querySelector('.cur'); if (c) pl.scrollTop = c.offsetTop - pl.clientHeight / 2; } V.plKeep = false; }
}
/* ---------- 소리 (X32 콘솔): 묶음별로 보기 · 켜기/음소거 · 볼륨 ---------- */
const SND = { list: null, grps: null, ok: true, why: '', cat: S.sndCat || '묶음', loading: false, err: '', drag: false, at: 0, tm: 0 };
const sndCatOf = c => c.cat || c.k || '기타';
// 자주 쓰는 소리 묶음: 한 번 눌러 안에 든 채널을 모두 켜거나 끔. 묶음은 PC에 있어 모든 폰이 같은 것을 봄
const grpOn = g => { const L = g.chs.map(n => SND.list.find(c => c.n === n)).filter(Boolean); return [L.filter(c => c.on).length, L.length, L.some(c => c.on == null)]; };
function grpHtml(){
  const G = SND.grps;
  return `<div class="sg">${G.map(g => { const [on, n, na] = grpOn(g); return `<div class="sg-i"><button class="sg-b ${na ? 'na' : on === n && n ? 'on' : on ? 'part' : ''}" data-grp="${esc(g.id)}" ${n ? '' : 'disabled'}><b>${esc(g.n)}</b><small>${!n ? '채널 없음' : na ? '상태 모름' : on === n ? '켜짐' : on ? `${n}개 중 ${on}개 켜짐` : '꺼짐'}</small></button>${V.mgr ? '' : `<button class="sg-e" data-grpe="${esc(g.id)}">고치기</button>`}</div>`; }).join('')}</div>
    ${G.length ? '' : '<div class="dim">자주 함께 켜고 끄는 채널을 묶어 두면 여기서 한 번에 켜고 끕니다.</div>'}${V.mgr ? '' : '<button class="btn wide" data-grpe="" style="margin-top:10px">묶음 만들기</button>'}`;
}
async function grpEdit(id){
  const g = SND.grps.find(x => x.id === id) || { n: '', chs: [] };
  const k = await modal(`<h3>${id ? '묶음 고치기' : '묶음 만들기'}</h3><input type="text" id="gN" maxlength="20" placeholder="묶음 이름 (예: 찬양팀)" value="${esc(g.n)}"><div class="sg-c">${SND.list.map(c => `<label><input type="checkbox" value="${esc(c.n)}" ${g.chs.includes(c.n) ? 'checked' : ''}><span>${esc(c.n)}</span></label>`).join('')}</div>`,
    [{ label: '취소', val: '' }, ...(id ? [{ label: '지우기', val: 'del' }] : []), { label: '저장', val: 'ok', cls: 'pri' }]);
  if (!k) return;
  const a = { id, n: $('#gN').value.trim(), chs: [...document.querySelectorAll('.sg-c input:checked')].map(x => x.value) };
  if (k === 'del' && !(await modal(`<p class="msg">'${esc(g.n)}' 묶음을 지울까요?</p>`, [{ label: '취소', val: false }, { label: '지우기', val: true, cls: 'red' }]))) return;
  try{ toast(await send('x32Grp', k === 'del' ? { id, del: true } : a, 15000)); }catch(e){ toast(e.message, 'err'); }
  sndLoad(true);
}
async function grpSet(g){
  const [on, n] = grpOn(g), to = on < n;
  try{ await send('x32GrpSet', { id: g.id, on: to }, 20000); for (const c of SND.list) if (g.chs.includes(c.n)) c.on = to; }catch(e){ toast(e.message, 'err'); }
  if (S.tab === 'snd') render(); setTimeout(() => sndLoad(true), 700);
}
function sndHtml(){
  const L = SND.list;
  const head = `<div class="card"><h2>소리 (X32)<span style="flex:1"></span><button class="btn sm" data-x="sndLoad">${SND.loading ? '읽는 중…' : '새로 고침'}</button></h2>`;
  if (!L) return head + `<div class="dim">${SND.err ? '<span style="color:#fca5a5">' + esc(SND.err) + '</span>' : '채널을 읽는 중…'}</div></div>`;
  const cats = [...(SND.grps ? ['묶음'] : []), '전체', ...[...new Set(L.map(sndCatOf))]];
  if (!cats.includes(SND.cat)) SND.cat = '전체'; const grp = SND.cat === '묶음';
  const rows = L.filter(c => SND.cat === '전체' || sndCatOf(c) === SND.cat).map(c => {
    const min = c.pc ? 0 : -90, max = c.pc ? 100 : 10, v = c.v == null ? min : Math.max(min, Math.min(max, c.v));
    const lab = c.v == null ? '-' : c.pc ? Math.round(c.v) + '%' : (c.v <= -89.5 ? '-∞' : (Math.round(c.v * 10) / 10) + ' dB');
    return `<div class="snd"><div class="snd-h"><b>${esc(c.n)}</b><small>${esc(c.k)}</small><button class="snd-m ${c.on == null ? 'na' : c.on ? '' : 'off'}" data-sndm="${esc(c.n)}">${c.on == null ? '?' : c.on ? '켜짐' : '음소거'}</button></div>
      <div class="snd-r"><input type="range" min="${min}" max="${max}" step="${c.pc ? 1 : 0.5}" value="${v}" data-sndv="${esc(c.n)}" data-pc="${c.pc ? 1 : ''}"><span data-sndl="${esc(c.n)}">${lab}</span></div></div>`;
  }).join('');
  return head + `${!SND.ok ? '<div class="dim" style="color:#fca5a5">' + esc(SND.why || 'X32 응답 없음') + '</div>' : ''}${SND.err ? '<div class="dim" style="color:#fca5a5">' + esc(SND.err) + '</div>' : ''}
    <div class="snd-cats">${cats.map(k => `<button data-sndcat="${esc(k)}" class="${k === SND.cat ? 'on' : ''}">${esc(k)}</button>`).join('')}</div>
    ${grp ? grpHtml() : rows || '<div class="dim">채널이 없습니다. PC의 예배 세팅 → 소리 채널에서 넣어 주세요.</div>'}
    <div class="dim" style="margin-top:10px">누르면 바로 X32로 보냅니다.${grp ? '' : ' 볼륨은 손을 뗄 때 보냅니다.'} 5초마다 새로 읽습니다.</div></div>`;
}
async function sndLoad(quiet){
  if (SND.loading) return; SND.loading = true; if (!quiet && S.tab === 'snd') render();
  try{ const r = await send('x32List', {}, 20000); SND.list = r.list || []; SND.grps = r.grps || null; SND.ok = r.ok !== false; SND.why = r.why || ''; SND.err = ''; SND.at = Date.now(); }
  catch(e){ SND.err = e.message; }
  SND.loading = false; if (S.tab === 'snd') render();
}
function sndTick(){ clearInterval(SND.tm); SND.tm = setInterval(() => { if (S.tab === 'snd' && V.screen === 'main' && document.visibilityState === 'visible' && !SND.drag) sndLoad(true); }, 5000); }
async function sndSet(ch, op, v){
  try{ await send('x32Set', { ch, op, v }, 15000); const c = (SND.list || []).find(x => x.n === ch); if (c){ if (op === 'vol') c.v = v; else c.on = op === 'unmute'; } }
  catch(e){ toast(e.message, 'err'); }
  if (S.tab === 'snd') render(); setTimeout(() => sndLoad(true), 700);
}
document.addEventListener('click', e => {
  const k = e.target.closest('[data-sndcat]'); if (k){ SND.cat = k.dataset.sndcat; S.sndCat = SND.cat; save(); render(); return; }
  const ge = e.target.closest('[data-grpe]'); if (ge) return grpEdit(ge.dataset.grpe);
  const gb = e.target.closest('[data-grp]'); if (gb){ const g = SND.grps.find(x => x.id === gb.dataset.grp); if (g){ if (navigator.vibrate) try{ navigator.vibrate(12); }catch(x){} gb.disabled = true; grpSet(g); } return; }
  const m = e.target.closest('[data-sndm]'); if (m){ const c = (SND.list || []).find(x => x.n === m.dataset.sndm); if (!c) return; if (navigator.vibrate) try{ navigator.vibrate(12); }catch(x){} m.disabled = true; sndSet(c.n, c.on === false ? 'unmute' : 'mute'); }
});
document.addEventListener('input', e => { const r = e.target.closest && e.target.closest('[data-sndv]'); if (!r) return; SND.drag = true; const l = document.querySelector(`[data-sndl="${CSS.escape(r.dataset.sndv)}"]`); if (l) l.textContent = r.dataset.pc ? Math.round(+r.value) + '%' : (+r.value <= -89.5 ? '-∞' : (+r.value) + ' dB'); });
document.addEventListener('change', e => { const r = e.target.closest && e.target.closest('[data-sndv]'); if (!r) return; SND.drag = false; sndSet(r.dataset.sndv, 'vol', +r.value); });
['pointerup', 'touchend', 'touchcancel'].forEach(n => document.addEventListener(n, () => { if (SND.drag) setTimeout(() => { SND.drag = false; }, 400); }));
function shortsLink(){ return '<div style="margin-top:28px"><button class="btn wide" data-x="shorts">PC 없이 쇼츠 만들기</button><button class="btn wide" data-x="selah" style="margin-top:8px">PC 없이 반주기 조작하기</button></div>'; }
function showHtml(st){
  const s = st.show;
  if (!s.showing){
    return `<div class="card"><h2>지금 띄우는 화면이 없습니다</h2><p class="dim">예배 PPT를 TV에 띄우면 여기에서 넘길 수 있습니다.</p>
      ${s.canStart ? '<button class="btn pri wide" data-c="showStart" data-ms="60000">이번 주 예배 PPT 띄우기</button>' : '<p class="dim">PC에 이번 주 예배 순서가 아직 없습니다.</p>'}</div>`;
  }
  const th = V.thumb && V.thumb.d ? `<img id="thImg" src="${V.thumb.d}" alt="">` : '<img id="thImg" alt="">';
  const thn = V.thumb && V.thumb.nd ? `<img id="thN" src="${V.thumb.nd}" alt="">` : '<img id="thN" alt="">';
  let sec = null;
  // v10.40 목록: 순서 이름과 함께 그 장에 들어간 글 앞부분 (찬양은 가사, 말씀은 본문)
  const list = (V.pages || []).map((p, i) => { const h = p[1] && p[1] !== sec ? `<div class="sh">${esc(sec = p[1])}</div>` : ''; return `${h}<button data-go="${i}" class="${i === s.idx ? 'cur' : ''}"><small>${i + 1}</small><span class="pt"><b>${esc(p[0])}</b>${p[2] ? `<em>${esc(p[2])}</em>` : ''}</span></button>`; }).join('');
  return `<div class="card showc">
      <div class="sc-l">
        <div class="thumb">${th}${s.black ? '<span class="blk">검은 화면</span>' : ''}</div>
        <div class="now"><div class="sec">${esc(s.sec || s.title)}</div><b>${esc(s.cur)}</b> <span class="pos">${s.idx + 1} / ${s.n}</span></div>
      </div>
      <div class="sc-r">
        <div class="nxrow"><div class="thumb sm">${thn}</div><div class="nx"><span class="dim">다음</span><b>${esc(s.next || '끝')}</b>${s.nsec && s.nsec !== s.sec ? `<span class="dim">${esc(s.nsec)}</span>` : ''}</div></div>
        <div class="big"><button class="btn" data-c="prev">◀ 이전</button><button class="btn pri" data-c="next">다음 ▶</button></div>
        <button class="btn wide gridbtn" data-x="grid">▦ 모든 슬라이드 보기</button>
        <div class="grid4">
          <button class="btn ${s.black ? 'on' : ''}" data-c="black"><b>■</b>검은 화면</button>
          <button class="btn" data-c="next" data-a='{"skip":1}' title="자막을 건너뛰고 다음 장"><b>⇣</b>다음 장</button>
          ${st.show.on ? `<button class="btn ${s.rep === 1 ? 'on' : ''}" data-c="rep" ${s.song || s.rep === 1 ? '' : 'disabled'}><b>↻</b>곡 반복</button>
          <button class="btn ${s.rep === 2 ? 'on' : ''}" data-c="rep" data-a='{"cho":1}' ${s.song || s.rep === 2 ? '' : 'disabled'}><b>↺</b>후렴 반복</button>` : '<span></span><span></span>'}
        </div>
        ${st.show.on && s.obs ? `<div class="sw" style="margin-top:6px"><span class="t">OBS 자막 숨기기</span><button class="tg ${s.mute ? 'on' : ''}" data-c="mute" aria-label="OBS 자막 숨기기"></button></div>` : ''}
      </div>
    </div>
    ${list ? `<div class="card"><h2>장으로 바로 가기</h2><div class="pl">${list}</div></div>` : ''}
    ${st.show.on ? '<div class="card"><button class="btn wide" data-c="showClose" data-arm="띄우기를 끝낼까요? 한 번 더 누르세요">띄우기 끝내기</button></div>' : ''}`;
}
/* ---------- v10.40 모든 슬라이드 보기 (발표자 화면처럼 카드로 · 누르면 그 장으로) ---------- */
const G = { open: false, th: {}, key: '', loading: false };
function gridKey(){ return (V.pages || []).map(p => p[0] + '|' + (p[2] || '')).join('\n'); }
function gridReset(){ const k = gridKey(); if (k !== G.key){ G.key = k; G.th = {}; if (G.open) gridLoad(); } }
function gridOpen(){
  G.open = true; let ov = $('#gridOv');
  if (!ov){ ov = document.createElement('div'); ov.id = 'gridOv'; document.body.appendChild(ov);
    ov.addEventListener('click', e => {
      if (e.target.closest('[data-gx]')) return gridClose();
      const b = e.target.closest('[data-gi]'); if (!b) return;
      act('go', { i: +b.dataset.gi }, { quiet: true }).catch(() => {}); gridClose();
    });
  }
  ov.classList.remove('hidden'); gridPaint(true); gridLoad();
}
function gridClose(){ G.open = false; const ov = $('#gridOv'); if (ov) ov.classList.add('hidden'); }
function gridPaint(scroll){
  const ov = $('#gridOv'); if (!ov || !G.open) return;
  const P = V.pages || [], cur = V.st && V.st.show ? V.st.show.idx : -1;
  if (ov.dataset.k !== G.key || !ov.querySelector('.gg')){
    let sec = null, h = '';
    P.forEach((p, i) => { if (p[1] && p[1] !== sec) h += `<div class="gs">${esc(sec = p[1])}</div>`; h += `<div class="gc" role="button" tabindex="0" data-gi="${i}"><div class="gt">${G.th[i] ? `<img src="${G.th[i]}" alt="">` : ''}<span class="gn">${i + 1}</span></div><div class="gl"><b>${esc(p[0])}</b>${p[2] ? `<em>${esc(p[2])}</em>` : ''}</div></div>`; });
    ov.innerHTML = `<div class="gh"><b>모든 슬라이드</b><span class="dim">${P.length}장 · 누르면 그 장으로</span><span style="flex:1"></span><button class="btn sm" data-gx="1">닫기</button></div><div class="gg"><div class="ggi">${h || '<div class="dim">띄우는 장이 없습니다.</div>'}</div></div>`;
    ov.dataset.k = G.key;
  }
  ov.querySelectorAll('.gc').forEach(b => b.classList.toggle('cur', +b.dataset.gi === cur));
  if (scroll){ const c = ov.querySelector('.gc.cur'); if (c) c.scrollIntoView({ block: 'center' }); }
}
async function gridLoad(){
  if (G.loading) return; G.loading = true;
  try{
    const N = (V.pages || []).length, key = G.key;
    for (let from = 0; from < N && G.open && key === G.key; from += 12){
      if ([...Array(Math.min(12, N - from)).keys()].every(k => G.th[from + k])) continue;
      const r = await send('thumbs', { from, n: 12 }, 30000);
      if (key !== G.key) break;
      for (const x of (r && r.list) || []){ if (!x.d) continue; G.th[x.i] = x.d; const t = document.querySelector(`#gridOv [data-gi="${x.i}"] .gt`); if (t && !t.querySelector('img')) t.insertAdjacentHTML('afterbegin', `<img src="${x.d}" alt="">`); }
    }
  }catch(e){ if (G.open) toast('그림을 다 받지 못했습니다: ' + e.message, 'warn'); }
  G.loading = false;
}
function ytHtml(st){
  const Y = V.yt, L = Y.list;
  const when = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }); };
  const rows = L ? L.map(x => `<div class="li"><div class="t"><b>${esc(x.title)}</b><small>${x.live ? '<span class="live">● 라이브 중</span>' : esc(when(x.at)) + ' 예정'}</small></div>
      ${x.live ? `<button class="btn sm red" data-c="ytEnd" data-a='${esc(JSON.stringify({ id: x.id }))}' data-ms="90000" data-arm="한 번 더 누르면 끝냄" data-yt="1">라이브 끝내기</button>` : `<button class="btn sm pri" data-c="ytGo" data-a='${esc(JSON.stringify({ id: x.id }))}' data-ms="120000" data-ask="'${esc(x.title)}' 방송을 지금 라이브로 시작할까요?\nOBS에서 [방송 시작]이 켜져 있어야 합니다." data-yt="1">라이브 시작</button>`}</div>`).join('') || `<div class="dim">오늘 예정된 방송이나 라이브 중인 방송이 없습니다.</div><button class="btn pri wide" style="margin-top:10px" data-c="ytMake" data-ms="180000" data-ask="이번 예배 유튜브 예약을 만들까요?\n제목·시간은 PC [유튜브] 설정대로 정해집니다. 같은 날 예약이 이미 있으면 제목과 썸네일만 고칩니다." data-yt="1">+ 유튜브 예약 만들기</button>` : '';
  return `<div class="card"><h2>오늘 유튜브 방송<span style="flex:1"></span><button class="btn sm" data-x="ytLoad">${Y.loading ? '불러오는 중…' : '새로 고침'}</button></h2>
      ${Y.err ? `<div class="dim" style="color:#fca5a5">${esc(Y.err)}</div>` : ''}${L ? rows : Y.loading ? '<div class="dim">불러오는 중…</div>' : ''}</div>
    <div class="card"><h2>설정</h2>
      <div class="sw"><span class="t">예약 시각이 되면 라이브 저절로 시작<br><small class="dim">PC 프로그램이 켜져 있어야 합니다</small></span><button class="tg ${st.yt.autoLive ? 'on' : ''}" data-c="ytAuto" data-a='{"on":${!st.yt.autoLive}}'></button></div>
      <div class="dim">라이브를 끝내면 ${st.yt.cmtAfter ? '기도제목 댓글을 달고' : ''}${st.yt.pin ? ' PC 크롬에서 고정합니다' : ''}${!st.yt.cmtAfter && !st.yt.pin ? '아무것도 더 하지 않습니다' : ''}. (PC [유튜브] 탭 설정을 따름)</div></div>`;
}
function setupHtml(st){
  const U = st.setup, nx = U.next;
  const whenTxt = t => { const d = new Date(t); return d.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' }); };
  const G = U.groups || [];
  const sel = G.find(g => g.id === V.suSel) || G.find(g => g.id === (U.busy && U.lastG)) || G.find(g => g.id === U.cur) || G[0];
  const R = U.res || {}, its = (sel && sel.its) || [], showRes = !!sel && (U.lastG === sel.id || U.busy);
  const mark = id => { const r = showRes && R[id]; return r === 'ok' ? '<span style="color:#86efac">✓</span>' : r === 'err' ? '<span style="color:#fca5a5">⚠</span>' : r === 'run' ? '⏳' : ''; };
  const bad = showRes ? its.filter(x => R[x[0]] === 'err') : [];
  const q = o => esc(JSON.stringify(o));
  return `<div class="card"><h2>예배 세팅 한 번에 켜기</h2>
      ${sel ? `<select id="suSel" ${U.busy ? 'disabled' : ''} style="width:100%;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--card2);color:var(--tx);font:inherit;margin-bottom:10px">${G.map(g => `<option value="${esc(g.id)}" ${g.id === sel.id ? 'selected' : ''}>${esc(g.name)} (${g.n}개)</option>`).join('')}</select>
      <button class="btn pri wide" data-c="suRun" data-a='${q({ id: sel.id })}' data-ask="'${esc(sel.name)}' 묶음을 켤까요?\nPC에서 프로그램들이 켜지고 모니터마다 자리를 잡습니다." ${U.busy ? 'disabled' : ''}>${U.busy ? '⏳ 켜는 중…' : '▶ 세팅 실행'}</button>
      ${bad.length && !U.busy ? `<button class="btn wide" style="margin-top:8px" data-c="suRun" data-a='${q({ id: sel.id, items: bad.map(x => x[0]) })}' data-ask="안 된 ${bad.length}개 항목만 다시 실행할까요?">⚠ 안 된 것 ${bad.length}개만 다시</button>` : ''}
      <div style="margin-top:8px">${its.map(x => `<div class="li"><div class="t"><b style="${x[2] ? '' : 'opacity:.55'}">${mark(x[0])} ${esc(x[1])}</b>${x[2] ? '' : '<small>꺼 둔 항목</small>'}</div><button class="btn sm" data-c="suRun" data-a='${q({ id: sel.id, items: [x[0]] })}' data-ask="'${esc(x[1])}' 항목만 실행할까요?" ${U.busy ? 'disabled' : ''}>${showRes && R[x[0]] === 'err' ? '다시' : '▶'}</button></div>`).join('')}</div>` : '<div class="dim">PC [예배 세팅]에 만든 묶음이 없습니다.</div>'}
      ${U.busy || U.log.length ? `<div class="log">${U.busy ? '<div>⏳ 켜는 중…</div>' : ''}${U.log.map(([k, t]) => `<div class="${esc(k)}">${esc(t)}</div>`).join('')}</div>` : ''}</div>
    ${window.Watch ? Watch.card(st) : ''}
    ${pwHtml(st)}
    <div class="card"><h2>Zoom</h2><div class="grid2"><button class="btn" data-c="zoom" data-a='{"op":"start"}' data-ms="60000" data-ask="Zoom 새 회의를 열까요?">새 회의 열기</button><button class="btn" data-c="zoom" data-a='{"op":"secure"}' data-ms="60000">참가자 권한 끄기</button></div></div>
    ${nx ? `<div class="card"><h2>다음 예약</h2><div><b>${esc(nx.name)}</b> · ${esc(whenTxt(nx.at))}</div><div class="dim">${esc(nx.what || '')}</div></div>` : ''}`;
}
/* ---------- 컴퓨터 전원: 지금 끄기 · 다시 켜져도 꺼 두기 · 시각에 끄기 ---------- */
const pwTs = hm => { const m = /^(\d{1,2}):(\d{2})$/.exec(hm || ''); if (!m) return 0; const d = new Date(); d.setHours(+m[1], +m[2], 0, 0); if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1); return d.getTime(); };
const pwHm = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
const pwDay = t => new Date(t).toDateString() === new Date().toDateString() ? '오늘' : '내일';
function pwHtml(st){
  const P = st.power; if (!P) return '<div class="card"><h2>컴퓨터 전원</h2><div class="dim">PC 프로그램을 새 버전(10.98 이상)으로 바꾸면 여기서 컴퓨터를 끌 수 있습니다.</div></div>';
  const W = V.pw, pend = P.pending > Date.now();
  return `<div class="card"><h2>컴퓨터 전원</h2>
    ${pend ? `<div class="warnbox">⏻ ${esc(pwHm(P.pending))}에 꺼집니다</div><button class="btn pri wide" data-c="power" data-a='{"op":"cancel"}'>끄기 취소</button>` : '<button class="btn red wide" data-x="pwNow">지금 끄기</button>'}
    <div class="dim" style="margin-top:14px">이 시각까지는 다시 켜져도 바로 끄기<br><small>저절로 켜지는 날, 켜진 뒤 1분 지나면 다시 끕니다 (PC 앞에서 [끄기 취소]를 누르면 안 꺼짐)</small></div>
    <div class="row" style="margin-top:6px"><input type="time" data-pw="until" value="${esc(W.until)}" style="flex:1"><button class="btn sm" data-x="pwUntil">정하기</button></div>
    <div class="dim" style="margin-top:14px">이 시각에 끄기</div>
    <div class="row" style="margin-top:6px"><input type="time" data-pw="at" value="${esc(W.at)}" style="flex:1"><button class="btn sm" data-x="pwAt">정하기</button></div>
    ${P.offAt || P.offUntil ? `<div class="dim" style="margin-top:12px">${P.offAt ? `· ${pwDay(P.offAt)} ${esc(pwHm(P.offAt))}에 끕니다<br>` : ''}${P.offUntil ? `· ${pwDay(P.offUntil)} ${esc(pwHm(P.offUntil))}까지는 켜지면 다시 끕니다` : ''}</div><button class="btn sm" style="margin-top:8px" data-c="power" data-a='{"op":"set","offAt":0,"offUntil":0}' data-ask="전원 예약을 모두 지울까요?">예약 지우기</button>` : ''}
  </div>`;
}
async function pwX(k){
  const P = (V.st && V.st.power) || {};
  if (k === 'pwNow'){
    const u = pwTs(V.pw.until);
    const v = await modal('<p class="msg">PC를 지금 끌까요?<br>30초 뒤에 꺼집니다. 그 사이 [끄기 취소]로 멈출 수 있습니다.</p>', [{ label: '취소', val: 0 }, { label: '끄기', val: 1, cls: 'red' }].concat(u ? [{ label: `끄고 ${pwHm(u)}까지 꺼 두기`, val: 2, cls: 'pri' }] : []));
    if (!v) return;
    await act('power', v === 2 ? { op: 'now', offUntil: u, offAt: P.offAt || 0 } : { op: 'now' }).catch(() => {});
    return;
  }
  if (k === 'pwUntil'){ const u = pwTs(V.pw.until); if (!u) return toast('시각을 골라 주세요', 'warn'); await act('power', { op: 'set', offAt: P.offAt || 0, offUntil: u }).catch(() => {}); return; }
  if (k === 'pwAt'){ const t = pwTs(V.pw.at); if (!t) return toast('시각을 골라 주세요', 'warn'); if (!(await modal(`<p class="msg">${pwDay(t)} ${esc(pwHm(t))}에 PC를 끌까요?</p>`, [{ label: '취소', val: false }, { label: '예약', val: true, cls: 'pri' }]))) return; await act('power', { op: 'set', offAt: t, offUntil: P.offUntil || 0 }).catch(() => {}); }
}
function autoHtml(st){
  const A = st.vm; if (!A) return '';
  const ic = { wait: '○', run: '⏳', ok: '✅', skip: '⏭', err: '⚠️' };
  const T = V.vmt;
  if (A.busy){
    return `<div class="card"><h2>쇼츠 알아서 만드는 중</h2><div class="dim">${esc(A.title)}</div>
      <div class="steps">${A.steps.map(s => `<div class="step ${esc(s.state)}"><span>${ic[s.state] || '○'}</span><div><b>${esc(s.label)}</b>${s.note ? `<small>${esc(s.note)}</small>` : ''}</div></div>`).join('')}</div>
      ${A.results && A.results.length ? `<div class="dim" style="margin-top:8px">지금까지 ${A.results.length}/${A.n}<br>${A.results.map(r => `${r.ok ? '✅' : '⚠️'} ${esc(r.label)} — ${esc(r.note)}`).join('<br>')}</div>` : ''}
      <button class="btn wide" style="margin-top:12px" data-c="vmStop" ${A.stop ? 'disabled' : ''}>${A.stop ? '이 예배까지 하고 멈춥니다' : '이 예배까지만 하고 멈추기'}</button></div>`;
  }
  const last = A.last && A.last.res && A.last.res.length ? `<div class="dim" style="margin-top:10px">지난 자동 작업 (${esc(new Date(A.last.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }))})<br>${A.last.res.slice(-5).reverse().map(r => `${r.ok ? '✅' : '⚠️'} ${esc(r.label)}${r.ok ? '' : ' — ' + esc(r.note)}`).join('<br>')}${A.last.res.length > 5 ? `<br>… 그 밖에 ${A.last.res.length - 5}개 (✅ ${A.last.res.filter(r => r.ok).length}개 · ⚠️ ${A.last.res.filter(r => !r.ok).length}개)` : ''}</div>` : '';
  const done = A.results && A.results.length ? `<div class="dim" style="margin-top:10px">방금 한 일<br>${A.results.map(r => `${r.ok ? '✅' : '⚠️'} ${esc(r.label)} — ${esc(r.note)}`).join('<br>')}</div>` : '';
  let body;
  if (T.loading) body = '<div class="dim">쇼츠를 아직 다 못 만든 예배를 찾는 중… (라이브 목록을 읽느라 30초쯤 걸릴 수 있습니다)</div>';
  else if (T.err) body = `<div class="dim" style="color:#fca5a5">${esc(T.err)}</div>`;
  else if (!T.list) body = '<button class="btn pri wide" data-x="vmLoad">할 일 남은 예배 불러오기</button>';
  else if (!T.list.length) body = '<div class="dim">쇼츠를 만들 예배가 없습니다. 다 만들어 올렸습니다.</div>';
  else body = `${T.list.length > 1 ? `<button class="btn pri wide" data-c="vmAuto" data-a='{"key":"all"}' data-ms="60000" data-ask="남은 예배 ${T.list.length}개를 오래된 것부터 차례로 할까요?\n영상·자막 받기 → 클로드로 장면 고르기 → 쇼츠 자르기 → 유튜브 예약 올리기까지 PC가 알아서 합니다.">남은 예배 ${T.list.length}개 모두 차례로</button>` : ''}
      ${T.list.map(t => `<div class="li"><div class="t"><b>${esc(t.label)}</b></div><button class="btn sm" data-c="vmAuto" data-a='${esc(JSON.stringify({ key: t.key }))}' data-ms="60000" data-ask="'${esc(t.label)}' 쇼츠를 처음부터 끝까지 알아서 할까요?">시작</button></div>`).join('')}`;
  const warn = T.warn && !T.loading ? `<div class="warnbox">⚠️ ${esc(T.warn)}</div>` : '';
  return `<div class="card"><h2>쇼츠 처음부터 끝까지 알아서<span style="flex:1"></span>${T.list && !T.loading ? '<button class="btn sm" data-x="vmLoad">새로 고침</button>' : ''}</h2>
    <div class="dim" style="margin-bottom:10px">영상·자막 받기 → 클로드로 장면 고르기 → 세로 쇼츠 만들기 → 유튜브 예약 올리기. 이미 한 단계는 건너뜁니다. PC에서 클로드 창은 숨긴 채로 하고, 유튜브 올리기는 OBS가 꺼진 뒤 저절로 합니다.</div>
    ${warn}${body}${done}${last}</div>`;
}
function upHtml(st){
  const L = st.up || [];
  const lab = { uploading: '올리는 중', queued: '기다리는 중', paused: '멈춤', error: '오류', done: '다 올림' };
  const when = iso => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : ' · 공개 ' + d.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' }); };
  const paused = L.filter(j => j.st === 'paused' || j.st === 'error').length, dn = L.filter(j => j.st === 'done').length;
  const NOW = '지금 올릴까요?\n방송 중이라면 올리는 동안 방송이 끊길 수 있습니다.';
  const btns = j => {
    const id = esc(JSON.stringify({ id: j.id }));
    const b = [];
    if (j.st === 'paused' || j.st === 'error') b.push(`<button class="btn sm pri" data-c="upResume" data-a='${id}' data-ask="${esc(NOW)}">지금 올리기</button>`);
    if (j.st === 'uploading' || j.st === 'queued') b.push(`<button class="btn sm" data-c="upPause" data-a='${id}'>멈춤</button>`);
    if (j.st !== 'done') b.push(`<button class="btn sm" data-c="upRemove" data-a='${id}' data-arm="한 번 더">빼기</button>`);
    if (j.url) b.push(`<a class="btn sm" href="${esc(j.url)}" target="_blank" rel="noopener">보기</a>`);
    return b.length ? `<div class="row">${b.join('')}</div>` : '';
  };
  return `<div class="card"><h2>유튜브 영상 올리기</h2>
    ${paused > 1 || dn ? `<div class="row" style="margin-bottom:6px">${paused > 1 ? `<button class="btn sm pri" data-c="upResume" data-ask="${esc('멈춘 ' + paused + '개를 모두 ' + NOW)}">멈춘 ${paused}개 모두 지금 올리기</button>` : ''}${dn ? `<button class="btn sm" data-c="upClear">다 올린 것 지우기</button>` : ''}</div>` : ''}
    ${L.length ? L.map(j => `<div class="li col"><div class="t"><b>${esc(j.title)}</b><small>${esc(lab[j.st] || j.st)}${j.st === 'uploading' || j.st === 'paused' ? ' ' + j.pct + '%' : ''}${esc(when(j.at))}</small>${j.msg && j.st !== 'done' ? `<div class="dim">${esc(j.msg)}</div>` : ''}${j.st !== 'done' ? `<div class="bar"><i style="width:${j.pct}%"></i></div>` : ''}</div>${btns(j)}</div>`).join('') : '<div class="dim">올리는 영상이 없습니다.</div>'}</div>`;
}
function rsHtml(){
  const R = V.rs, P = R.plan;
  const w = iso => { const d = new Date(iso); return d.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' }); };
  let body;
  if (R.loading) body = '<div class="dim">채널의 예약을 읽는 중…</div>';
  else if (!P) body = '<button class="btn wide" data-x="rsLoad">미리 보기</button>';
  else if (!P.items.length) body = '<div class="dim">공개 예약이 걸린 쇼츠가 없습니다.</div>';
  else body = `<div class="dim">${P.channel ? '채널: <b>' + esc(P.channel) + '</b> · ' : ''}쇼츠 ${P.items.length}개를 순서는 그대로 <b>${P.perDay > 1 ? '하루에 두 개씩 (' + esc(P.times.join(' · ')) + ')' : '하루에 하나씩 (' + esc(P.times[0]) + ')'}</b>${P.fixed ? ` · 올리는 중인 ${P.fixed}개는 그대로` : ''}</div>
      ${P.items.map(x => `<div class="li"><div class="t"><b>${esc(x.title)}</b><small>${x.kind === 'yt' ? '유튜브' : '올릴 것'} · ${esc(w(x.from))}${x.change ? ' → <span style="color:#a5b4fc">' + esc(w(x.to)) + '</span>' : ' (그대로)'}</small></div></div>`).join('')}
      ${P.changes ? `<button class="btn pri wide" style="margin-top:10px" data-c="vmRsApply" data-a='${esc(JSON.stringify({ id: P.id }))}' data-ms="180000" data-ask="쇼츠 ${P.changes}개의 공개 시각을 바꿀까요?">${P.changes}개 바꾸기</button>` : '<div class="dim" style="margin-top:8px">바꿀 것이 없습니다.</div>'}`;
  return `<div class="card"><h2>예약 다시 짜기<span style="flex:1"></span>${P && !R.loading ? '<button class="btn sm" data-x="rsLoad">새로 고침</button>' : ''}</h2>
    <div class="dim" style="margin-bottom:10px">공개 예약이 걸린 쇼츠를 PC [영상 관리] 설정의 하루 개수·시각대로 다시 배치합니다. 이미 올라간 것은 공개 시각만 바꿉니다.</div>
    ${R.err ? `<div class="warnbox">⚠️ ${esc(R.err)}</div>` : ''}${body}</div>`;
}
async function rsLoad(){
  V.rs.loading = true; V.rs.err = ''; render();
  try{ V.rs.plan = await send('vmRsPlan', {}, 60000); }catch(e){ V.rs.err = e.message; V.rs.plan = null; }
  V.rs.loading = false; if (S.tab === 'up') render();
}
function qHtml(){
  const Q = V.q, P = Q.plan, L = Q.list;
  const w = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' }); };
  const act = { keep: '그대로', fill: '새로 채움', move: '옮김', release: '풀기', wait: '대기' };
  let body = '';
  if (Q.loading) body = '<div class="dim">채널의 예약을 읽는 중…</div>';
  else if (P){
    const ask = (P.init ? '' : '처음 7일 창으로 바꾸는 것입니다. 7일 뒤쪽 예약은 풀리고 대기로 바뀝니다.\n') + `채움 ${P.fill} · 옮김 ${P.move} · 풀기 ${P.release} · 대기 ${P.waiting}\n적용할까요?`;
    body = `${P.init ? '' : '<div class="warnbox">⚠️ 처음 7일 창으로 바꿉니다. 7일 뒤쪽 예약은 풀려서 대기로 바뀝니다.</div>'}
      <div class="dim">채움 <b>${P.fill}</b> · 옮김 <b>${P.move}</b> · 풀기 <b>${P.release}</b> · 대기 <b>${P.waiting}</b></div>
      ${P.items.map(x => `<div class="li"><div class="t"><b>${esc(x.title)}</b><small>${esc(x.label || '')}${x.label ? ' · ' : ''}${esc(act[x.action] || x.action)}${x.to ? ' · ' + esc(w(x.to)) : ''}${x.from && x.from !== x.to ? ' (전: ' + esc(w(x.from)) + ')' : ''}</small></div></div>`).join('')}
      ${P.changes ? `<button class="btn pri wide" style="margin-top:10px" data-c="vmQApply" data-a='${esc(JSON.stringify({ id: P.id }))}' data-ms="180000" data-ask="${esc(ask)}">적용 (${P.changes}개 바뀜)</button>` : '<div class="dim" style="margin-top:8px">바뀌는 것이 없습니다.</div>'}
      <button class="btn wide" style="margin-top:8px" data-x="qCancel">미리 보기 닫기</button>`;
  } else if (L){
    body = `<div class="dim">${L.init ? `지금 ${L.days}일 창 · 대기 ${L.waiting}개` : '아직 7일 창으로 바꾸기 전입니다'}</div>
      ${L.items.slice(0, 40).map(x => `<div class="li"><div class="t"><b>${esc(x.title)}</b><small>${esc(x.label || '')}${x.label ? ' · ' : ''}${x.at ? esc(w(x.at)) : '대기'}</small></div></div>`).join('') || '<div class="dim">공개 예약이 걸린 쇼츠가 없습니다.</div>'}`;
  }
  const btns = Q.loading ? '' : `<div class="grid2" style="margin-top:10px"><button class="btn" data-x="qPlanShuffle">섞어서 다시 짜기 미리 보기</button><button class="btn" data-x="qPlanKeep">그대로 다시 짜기</button></div>`;
  return `<div class="card"><h2>공개 대기열<span style="flex:1"></span><button class="btn sm" data-x="qLoad">${L ? '새로 고침' : '지금 모습 보기'}</button></h2>
    <div class="dim" style="margin-bottom:10px">쇼츠를 7일치만 공개 예약하고 나머지는 대기시킵니다. 먼저 미리 보고, 확인한 뒤에 적용합니다.</div>
    ${Q.err ? `<div class="warnbox">⚠️ ${esc(Q.err)}</div>` : ''}${body}${btns}</div>`;
}
async function qRun(kind){
  const Q = V.q; Q.loading = true; Q.err = ''; render();
  try{
    if (kind === 'list'){ Q.list = await send('vmQList', {}, 90000); Q.plan = null; }
    else { Q.plan = await send('vmQPlan', kind === 'shuffle' ? { shuffle: true } : {}, 90000); }
  }catch(e){ Q.err = e.message; }
  Q.loading = false; if (S.tab === 'up') render();
}
function vmHtml(st){ return autoHtml(st) + rsHtml() + qHtml() + upHtml(st); }
async function vmLoad(){
  V.vmt.loading = true; V.vmt.err = ''; render();
  try{ const r = await send('vmTargets', {}, 90000); V.vmt.list = Array.isArray(r) ? r : (r && r.list) || []; V.vmt.warn = (r && r.warn) || ''; }catch(e){ V.vmt.err = e.message; }
  V.vmt.loading = false; if (S.tab === 'up') render();
}

/* ---------- 누르기 ---------- */
async function ytLoad(){
  V.yt.loading = true; V.yt.err = ''; render();
  try{ V.yt.list = await send('ytList', {}, 30000); }catch(e){ V.yt.err = e.message; }
  V.yt.loading = false; if (S.tab === 'yt') render();
}
$('#main').addEventListener('click', async e => {
  const x = e.target.closest('[data-x]');
  if (x){ const k = x.dataset.x; if (/^pw/.test(k)){ pwX(k); return; } if (k === 'retry') boot(); else if (SOLO.includes(k)){ V.shortsOnly = true; S.tab = k; save(); render(); } else if (k === 'join') askJoin(); else if (k === 'ytLoad') ytLoad(); else if (k === 'vmLoad') vmLoad(); else if (k === 'rsLoad') rsLoad(); else if (k === 'qLoad') qRun('list'); else if (k === 'qPlanShuffle') qRun('shuffle'); else if (k === 'qPlanKeep') qRun('keep'); else if (k === 'qCancel'){ V.q.plan = null; render(); } else if (k === 'grid') gridOpen(); return; }
  const g = e.target.closest('[data-go]'); if (g){ V.plKeep = true; act('go', { i: +g.dataset.go }).catch(() => {}); return; }
  const b = e.target.closest('[data-c]'); if (!b || b.disabled) return;
  if (b.dataset.arm && !b.classList.contains('arm')){ const t = b.textContent; b.classList.add('arm'); b.textContent = b.dataset.arm; setTimeout(() => { if (b.isConnected){ b.classList.remove('arm'); b.textContent = t; } }, 4000); return; }
  if (b.dataset.ask && !(await modal(`<p class="msg">${esc(b.dataset.ask)}</p>`, [{ label: '취소', val: false }, { label: '예', val: true, cls: 'pri' }]))) return;
  let a = {}; try{ a = JSON.parse(b.dataset.a || '{}'); }catch(err){}
  const quick = ['next', 'prev', 'go', 'black', 'rep', 'mute'].includes(b.dataset.c);
  const label = b.innerHTML; if (!quick){ b.disabled = true; b.textContent = '하는 중…'; }
  try{ await act(b.dataset.c, a, { ms: +b.dataset.ms || undefined, quiet: quick }); if (b.dataset.yt) setTimeout(ytLoad, 1500); if (b.dataset.c === 'vmAuto') V.vmt.list = null; if (b.dataset.c === 'vmRsApply') V.rs.plan = null; if (b.dataset.c === 'vmQApply'){ V.q.plan = null; V.q.list = null; setTimeout(() => qRun('list'), 1500); } }catch(err){}
  if (!quick && b.isConnected){ b.disabled = false; b.innerHTML = label; }
});
$('#main').addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.pw; if (k) V.pw[k] = e.target.value; });
$('#main').addEventListener('change', e => { if (e.target.id === 'suRun' || e.target.id === 'suSel'){ V.suSel = e.target.value; render(); } });
document.querySelectorAll('#tabs button').forEach(b => b.onclick = async () => { if (S.tab === 'shorts' && b.dataset.tab !== 'shorts' && Shorts.busy){ if (!(await modal('<p class="msg">쇼츠를 만드는 중입니다. 그만둘까요?</p>', [{ label: '계속 만들기', val: false }, { label: '그만두기', val: true, cls: 'pri' }]))) return; Shorts.stop(); } if (SOLO.includes(b.dataset.tab) && V.screen !== 'main') V.shortsOnly = true; if (!SOLO.includes(b.dataset.tab) && V.shortsOnly && V.screen !== 'main'){ V.shortsOnly = false; S.tab = 'show'; save(); render(); return; } S.tab = b.dataset.tab; save(); render(); window.scrollTo(0, 0); if (S.tab === 'yt' && !V.yt.list && !V.yt.loading) ytLoad(); if (S.tab === 'snd') sndLoad(); });
// 볼륨 단추·키보드(블루투스 리모컨)로도 넘김
document.addEventListener('keydown', e => {
  if (V.screen !== 'main' || S.tab !== 'show' || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (window.Watch && Watch.isOpen()) return;
  if (e.key === 'Escape' && G.open){ gridClose(); return; }
  if (['ArrowRight', 'PageDown', ' '].includes(e.key)){ e.preventDefault(); act('next').catch(() => {}); }
  else if (['ArrowLeft', 'PageUp'].includes(e.key)){ e.preventDefault(); act('prev').catch(() => {}); }
});

/* ---------- 알림 · 창 ---------- */
function toast(m, k){
  const d = document.createElement('div'); d.className = k || 'info'; d.textContent = m; $('#toast').appendChild(d);
  setTimeout(() => d.remove(), k === 'err' ? 6000 : 3200);
  while ($('#toast').children.length > 3) $('#toast').firstChild.remove();
}
function modal(html, btns){
  return new Promise(res => {
    $('#modalBox').innerHTML = html + `<div class="btns">${btns.map((b, i) => `<button class="btn sm ${b.cls || ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div>`;
    $('#modal').classList.remove('hidden');
    const done = v => { $('#modal').classList.add('hidden'); $('#modal').onclick = null; res(v); };
    $('#modal').onclick = e => { const b = e.target.closest('[data-i]'); if (b) done(btns[+b.dataset.i].val); else if (e.target.id === 'modal') done(btns[0].val); };
  });
}
function settings(){
  const sa = isStandalone();
  modal(`<h3>설정</h3>${S.tab === 'selah' ? Selah.settings.html() : ''}
    <div class="sw${isPC() ? ' hidden' : ''}"><span class="t">자동 전체화면<br><small class="dim">화면을 처음 누르면 전체화면으로</small></span><button class="tg ${S.autoFS ? 'on' : ''}" id="sAutoFS"></button></div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
      <button class="btn sm ${FS.supported() ? '' : 'hidden'}" id="sFS">${FS.on() ? '전체화면 끝내기' : '전체화면 켜기'}</button>
      <button class="btn sm ${sa ? 'hidden' : ''}" id="sInst">홈 화면에 설치하기</button>
      ${V.screen === 'main' && !V.mgr && window.Watch ? '<button class="btn sm" id="sWatch">문제 알림</button>' : ''}
      ${S.room ? '<button class="btn sm" id="sUnpair">이 핸드폰 연결 끊기</button>' : ''}
    </div>
    <p class="dim" style="margin-top:12px">이 핸드폰 확인 번호: ${V.uid ? code4(V.uid) : '-'}</p>`, [{ label: '닫기', val: true, cls: 'pri' }]);
  $('#sAutoFS').onclick = e => { S.autoFS = !S.autoFS; save(); e.currentTarget.classList.toggle('on', S.autoFS); };
  $('#sFS').onclick = () => { FS.toggle(); $('#modal').classList.add('hidden'); };
  $('#sInst').onclick = () => { $('#modal').classList.add('hidden'); installSheet(); };
  const wb = $('#sWatch'); if (wb) wb.onclick = () => { $('#modal').classList.add('hidden'); Watch.open(); };
  if (S.tab === 'selah') Selah.settings.bind($('#modalBox'), () => $('#modal').classList.add('hidden'));
  const u = $('#sUnpair'); if (u) u.onclick = async () => {
    if (u.dataset.arm !== '1'){ u.dataset.arm = '1'; u.textContent = '한 번 더 누르면 끊음 (QR을 다시 찍어야 함)'; return; }
    $('#modal').classList.add('hidden'); stopAll(); S.room = ''; save(); V.st = null; V.screen = 'need'; render();
  };
}
$('#hSet').innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
$('#hSet').onclick = settings;

/* ---------- 화면 꺼짐 막기 ---------- */
let WL = null;
async function wake(){ try{ if (V.screen === 'main' && 'wakeLock' in navigator && !WL && document.visibilityState === 'visible'){ WL = await navigator.wakeLock.request('screen'); WL.addEventListener('release', () => { WL = null; }); } }catch(e){} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });

/* ---------- 홈 화면 설치 · 전체화면 ---------- */
// 크롬은 브라우저 전체화면(Fullscreen API)도 display-mode: fullscreen 으로 알려 주므로, 처음 열렸을 때 값으로 판단
const BOOT_STANDALONE = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true;
function isStandalone(){
  if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) return true;
  if (document.fullscreenElement || document.webkitFullscreenElement) return BOOT_STANDALONE;
  return BOOT_STANDALONE || matchMedia('(display-mode: fullscreen)').matches;
}
let inFrame = false; try{ inFrame = window.self !== window.top; }catch(e){ inFrame = true; }
const SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ICON = { fsOn: SVG('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'), fsOff: SVG('M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5'), inst: SVG('M12 4v11M7 10l5 5 5-5M5 20h14') };
// PC(마우스가 주 입력인 기기)에서는 전체화면 버튼과 자동 전체화면을 쓰지 않습니다(사용자 요청 2026-12-14).
function isPC(){try{return !matchMedia('(pointer: coarse)').matches&&!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent))}catch(e){return false}}
const FS = {
  userExit: false,
  supported: () => { const d = document.documentElement; return !isPC() && !!(d.requestFullscreen || d.webkitRequestFullscreen) && !isStandalone() && !inFrame; },
  on: () => !!(document.fullscreenElement || document.webkitFullscreenElement),
  enter(){ const d = document.documentElement; try{ const r = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : (d.webkitRequestFullscreen && d.webkitRequestFullscreen()); if (r && r.catch) r.catch(() => {}); }catch(e){} },
  exit(){ try{ const r = document.exitFullscreen ? document.exitFullscreen() : (document.webkitExitFullscreen && document.webkitExitFullscreen()); if (r && r.catch) r.catch(() => {}); }catch(e){} },
  toggle(){ if (!FS.supported()){ installSheet(); return; } if (FS.on()){ FS.userExit = true; FS.exit(); } else { FS.userExit = false; FS.enter(); } }
};
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; paintInstall(); });
window.addEventListener('appinstalled', () => { installEvt = null; S.installDismissed = true; save(); paintInstall(); toast('홈 화면에 설치했습니다', 'ok'); });
function paintInstall(){
  const sa = isStandalone();
  $('#banner').classList.toggle('hidden', sa || inFrame || S.installDismissed);
  $('#bFs').classList.toggle('hidden', !FS.supported());
  $('#hInst').classList.toggle('hidden', sa); $('#hInst').innerHTML = ICON.inst;
  const h = $('#hFS'); h.classList.toggle('hidden', sa || isPC()); h.innerHTML = FS.on() ? ICON.fsOff : ICON.fsOn;
  h.setAttribute('aria-label', FS.on() ? '전체화면 끝내기' : '전체화면'); h.title = h.getAttribute('aria-label');
}
function installSheet(){
  if (isStandalone()){ toast('이미 홈 화면 앱으로 실행 중입니다'); return; }
  if (installEvt){ const ev = installEvt; installEvt = null; try{ ev.prompt(); ev.userChoice.then(r => { if (r && r.outcome === 'accepted'){ S.installDismissed = true; save(); } paintInstall(); }).catch(() => {}); }catch(e){} return; }
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const samsung = /SamsungBrowser/i.test(ua), inapp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua), mobile = /Android|Mobi/i.test(ua) || ios;
  const kbd = t => `<span class="kbd">${t}</span>`;
  let how;
  if (inapp) how = `<ol><li>${kbd('⋮')} 메뉴를 누르세요</li><li><b>다른 브라우저로 열기</b>(크롬·사파리)를 누르세요</li><li>열린 화면에서 다시 <b>설치하기</b>를 누르세요</li></ol>`;
  else if (ios) how = `<ol><li>사파리의 ${kbd('공유 ⬆')} 단추를 누르세요</li><li>메뉴를 올려 <b>홈 화면에 추가</b>를 누르세요</li><li>오른쪽 위 <b>추가</b>를 누르세요</li></ol>`;
  else if (samsung) how = `<ol><li>아래 ${kbd('≡')} 메뉴를 누르세요</li><li><b>현재 페이지 추가</b> → <b>홈 화면</b>을 누르세요</li></ol>`;
  else if (mobile) how = `<ol><li>오른쪽 위 ${kbd('⋮')} 메뉴를 누르세요</li><li><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 누르세요</li><li>뜨는 창에서 <b>설치</b>를 누르세요</li></ol>`;
  else how = `<ol><li>크롬·엣지 주소창 오른쪽의 ${kbd('설치 ⊕')} 아이콘을 누르세요</li><li>없으면 ${kbd('⋮')} 메뉴 → <b>앱 설치</b>를 누르세요</li></ol>`;
  modal(`<h3>홈 화면에 설치하기</h3><p class="msg">설치하면 아이콘으로 바로 열리고, 주소창 없이 화면을 넓게 쓸 수 있습니다.</p>${how}`, [{ label: '알겠어요', val: true, cls: 'pri' }]);
}
$('#hFS').onclick = FS.toggle; $('#hInst').onclick = installSheet;
$('#bInst').onclick = installSheet; $('#bFs').onclick = FS.toggle;
$('#bLater').onclick = () => { S.installDismissed = true; save(); paintInstall(); toast('설정에서 언제든 설치할 수 있습니다'); };
// 전체화면이 단추가 아닌 방법(옆에서 밀어 뒤로 가기 등)으로 풀리면, 이번에는 다시 자동으로 켜지 않는다 (누를 때마다 화면 크기가 바뀌어 터치가 씹히던 문제)
;['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) { document.addEventListener(n, function () { if (!(document.fullscreenElement || document.webkitFullscreenElement)) FS.userExit = true; }); });
document.addEventListener('click', e => {   // 자동 전체화면: 화면을 처음 누를 때 (버튼으로 직접 끈 뒤에는 다시 켜지 않음)
  if (!S.autoFS || FS.userExit || FS.on() || !FS.supported()) return;
  if (e.target.closest && e.target.closest('#hFS,#hInst,#banner,#modal,#hSet,#seConn')) return;
  FS.enter();
}, true);
const onFs = () => paintInstall();
document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);
if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

paintInstall();
boot();
