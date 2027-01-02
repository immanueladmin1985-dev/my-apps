'use strict';
/* 가계부 화면 */
const UI = { tab: 'home', month: monthOf(ymd(new Date())), f: {} };
const today = () => ymd(new Date());
const mLabel = m => { const [y, mo] = m.split('-').map(Number); return y === new Date().getFullYear() ? `${mo}월` : `${y}년 ${mo}월`; };
const dLabel = d => { const x = new Date(d + 'T00:00:00'); return `${x.getMonth() + 1}월 ${x.getDate()}일 ${'일월화수목금토'[x.getDay()]}요일`; };
const num = s => parseInt(String(s).replace(/\D/g, '').slice(0, 10) || '0', 10);
const ro = w => { const c = (w.charCodeAt(w.length - 1) - 0xac00) % 28; return w + (c && c !== 8 ? '으로' : '로'); };
const comma = n => (n ? n.toLocaleString('ko-KR') : '');
const sw = (k, on, label, sub) => `<div class="row-set"><div class="grow"><b class="one">${label}</b>${sub ? `<span class="dim">${sub}</span>` : ''}</div><label class="switch"><input type="checkbox" data-k="${k}" ${on ? 'checked' : ''} aria-label="${label}"><i></i></label></div>`;

/* ---------- 그리기 ---------- */
let painting = 0;
function paint() { if (!painting) painting = requestAnimationFrame(() => { painting = 0; draw(); }); }
function draw() {
  const st = Store.st, v = $('#view'), nav = $('#nav');
  paintNet();
  nav.hidden = st.phase !== 'ready';
  if (st.phase !== 'ready') { v.innerHTML = gate(st); paintInstall(); return; }
  if (document.activeElement && document.activeElement.id === 'q') { $('#res').innerHTML = results(); return; } // 글자를 적는 동안에는 입력칸을 다시 그리지 않음(한글 조합이 끊기지 않게)
  v.innerHTML = UI.tab === 'home' ? home() : UI.tab === 'list' ? listView() : UI.tab === 'plan' ? planView() : settings();
  nav.innerHTML = [['home', 'house', '홈'], ['add', 'plus', '입력'], ['list', 'list', '내역'], ['plan', 'calendar-days', '예정'], ['set', 'settings', '설정']]
    .map(([k, i, t]) => `<button data-tab="${k}" class="${UI.tab === k ? 'on' : ''}" ${UI.tab === k ? 'aria-current="page"' : ''}>${ic(i)}${t}</button>`).join('');
  paintInstall();
}
function paintNet() {
  const n = $('#net'), wait = Array.from(Store.st.tx.values()).filter(t => t.pending).length, off = !navigator.onLine;
  n.hidden = Store.st.phase !== 'ready' || (!off);
  if (!n.hidden) n.innerHTML = `${ic('wifi-off')}<span class="one">${wait ? `인터넷이 연결되면 ${wait}건을 올립니다` : '인터넷이 끊겼습니다. 적은 것은 연결되면 올립니다'}</span>`;
}
function gate(st) {
  if (st.phase === 'loading') return `<div class="gate"><p class="dim">가계부를 불러오는 중입니다</p></div>`;
  if (st.phase === 'noconfig') return `<div class="gate"><h1>부부 가계부</h1><p>아직 저장소에 연결되지 않았습니다. 연결 설정이 끝나면 이 화면에서 로그인할 수 있습니다.</p></div>`;
  if (st.phase === 'denied') return st.err
    ? `<div class="gate"><h1 class="one">불러오지 못했습니다</h1><p>인터넷을 확인하고 다시 열어 주세요.</p><p class="dim">${esc(st.err)}</p><button class="btn lg wide pri" data-act="reload">다시 열기</button><button class="btn wide" data-act="logout">로그아웃</button></div>`
    : `<div class="gate"><h1 class="one">쓸 수 없는 계정입니다</h1><p><b>${esc(st.user && st.user.email)}</b></p><p>이 가계부에 등록된 두 계정으로만 볼 수 있습니다. 다른 구글 계정으로 로그인해 주세요.</p><button class="btn lg wide pri" data-act="logout">다른 계정으로 로그인</button></div>`;
  return `<div class="gate"><h1>부부 가계부</h1><p>등록된 두 사람의 구글 계정으로만 열립니다.</p><button class="btn lg wide pri" data-act="login">구글로 로그인</button></div>`;
}
const LV = { warn: '주의', over: '초과' };
const pct = (u, l) => (l > 0 ? Math.min(100, u / l * 100) : u > 0 ? 100 : 0);
function monthBar(max) {
  return `<div class="top"><div class="month"><button class="ibtn" data-mon="-1" aria-label="지난달">${ic('chevron-left')}</button><b>${mLabel(UI.month)}</b><button class="ibtn" data-mon="1" aria-label="다음 달" ${UI.month >= max ? 'disabled' : ''}>${ic('chevron-right')}</button></div><button class="ibtn" id="hFS" hidden></button></div>`;
}
function home() {
  const s = summary(Store.all(), Store.st.limits, UI.month, today()), nextM = addMonth(monthOf(today()), 1);
  const pc = Store.ctx(); let h = monthBar(nextM) + (s.isNow ? planAlert(pc) + checkBar() : '');
  if (s.limit == null) h += `<div class="empty"><p>${UI.month < monthOf(today()) ? '이 달에는 정한 한도가 없습니다.' : '한도를 정하면 남은 생활비가 나옵니다.'}</p>${UI.month < monthOf(today()) ? '' : '<button class="btn pri" data-act="limits">한도 정하기</button>'}<p class="num">쓴 돈 ${won(s.used)}</p></div>`;
  else {
    const over = s.left < 0;
    h += `<section class="hero ${s.level}"><span class="lab">${s.isNow ? '이번 달' : mLabel(s.month)} ${over ? '한도를 넘은 돈' : '남은 생활비'}</span>
      <strong class="big num lv">${Math.abs(s.left).toLocaleString('ko-KR')}<small>원</small></strong>
      <div class="bar"><i style="width:${pct(s.used, s.limit)}%"></i></div>
      <div class="sub num"><span>쓴 돈 ${won(s.used)}</span><span>한도 ${won(s.limit)}</span></div></section>`;
    if (s.isNow) h += `<div class="week"><span>${s.daysLeft < 7 ? `남은 ${s.daysLeft}일 쓸 수 있는 금액` : '이번 주 쓸 수 있는 금액'}</span><b class="num">${won(s.week)}</b></div>`;
    h += `<div class="sec"><h2>항목별</h2></div>` + s.cats.map(c => `<button class="cat ${c.level}" data-cat="${c.id}">
      <div class="l1"><b class="one">${c.name}${c.level ? `<span class="tag lv">${LV[c.level]}</span>` : ''}</b><span class="lv num">${c.left < 0 ? `${won(-c.left)} 넘음` : `${won(c.left)} 남음`}</span></div>
      <div class="bar"><i style="width:${pct(c.used, c.limit)}%"></i></div>
      <div class="l2 num"><span>${c.maxN ? `${c.n}회 / ${c.maxN}회` : `${c.n}건`}</span><span>${c.used.toLocaleString('ko-KR')} / ${won(c.limit)}</span></div></button>`).join('');
  }
  if (s.isNow) h += reserveRow(pc);
  const rec = sortTx(Store.all().filter(t => !t.deleted && monthOf(t.date) === UI.month)).slice(0, 5);
  h += `<div class="sec"><h2>최근 내역</h2>${rec.length ? '<button class="btn sm quiet" data-tab="list">모두 보기</button>' : ''}</div>`;
  h += rec.length ? rec.map(t => row(t, true)).join('') : `<div class="empty"><p>아직 적은 내역이 없습니다.</p><button class="btn" data-tab="add">내역 입력</button></div>`;
  return h;
}
function row(t, withDate) {
  const name = t.open ? (t.shop || catName(t.cat)) : '숨긴 내역', p = payOf(t.pay);
  const bits = [withDate ? dLabel(t.date).replace(/ .요일$/, '') : (t.time || ''), t.open && !t.shop ? '' : catName(t.cat), p.name + (t.inst > 1 ? ` ${t.inst}개월` : ''), Store.nameOf(t.who)].filter(Boolean);
  const side = [t.proxy ? '대신 결제' : '', t.hidden && t.open ? '나만 보임' : '', t.src ? '자동' : '', t.pending ? '올리는 중' : ''].filter(Boolean).join(' · ');
  return `<button class="tx ${t.proxy ? 'off' : ''}" data-tx="${t.id}"><div class="m"><b class="one">${esc(name)}</b><span class="one">${esc(bits.join(' · '))}</span></div><div class="a num"><b>${won(t.amount)}</b>${side ? `<span>${side}</span>` : ''}</div></button>`;
}
const chipsOf = f => [f.cat && ['cat', catName(f.cat)], f.pay && ['pay', payOf(f.pay).name], f.who && ['who', Store.nameOf(f.who)], (f.from || f.to) && ['range', `${f.from ? f.from.slice(2).replace(/-/g, '.') : ''}~${f.to ? f.to.slice(2).replace(/-/g, '.') : ''}`], f.proxy && ['proxy', '대신 결제']].filter(Boolean);
function listView() {
  const f = UI.f, chips = chipsOf(f);
  let h = f.from || f.to ? `<div class="top"><h1 class="one">기간으로 찾기</h1></div>` : monthBar(addMonth(monthOf(today()), 1));
  h += `<div class="find"><div class="in">${ic('search')}<input class="input" id="q" type="search" placeholder="가게, 메모, 금액" value="${esc(f.q || '')}" aria-label="내역 찾기"></div><button class="btn" data-act="filter">${ic('sliders-horizontal')}조건</button></div>`;
  if (chips.length) h += `<div class="chips">${chips.map(([k, t]) => `<button class="chip" data-unf="${k}" aria-label="${esc(t)} 조건 빼기">${esc(t)}${ic('x')}</button>`).join('')}</div>`;
  return h + (f.q || chips.length ? '' : checkBar()) + `<div id="res">${results()}</div>`;
}
function results() {
  const f = UI.f, range = f.from || f.to;
  const ff = range ? f : Object.assign({}, f, { from: UI.month + '-01', to: UI.month + '-31' });
  const got = sortTx(filterTx(Store.all(), ff)), sum = got.filter(inLiving).reduce((a, t) => a + t.amount, 0);
  let h = '';
  h += `<div class="day"><span>${got.length}건</span><span class="num">생활비 ${won(sum)}</span></div>`;
  if (!got.length) return h + `<div class="empty"><p>${chipsOf(f).length || f.q ? '조건에 맞는 내역이 없습니다.' : '이 달에 적은 내역이 없습니다.'}</p></div>`;
  let d = '';
  for (const t of got) {
    if (t.date !== d) { d = t.date; h += `<div class="day"><span>${dLabel(d)}</span><span class="num">${won(got.filter(x => x.date === d && inLiving(x)).reduce((a, x) => a + x.amount, 0))}</span></div>`; }
    h += row(t);
  }
  return h;
}
function settings() {
  const u = Store.st.user, lim = limitFor(Store.st.limits, monthOf(today())), tot = lim ? won(CATS.reduce((a, c) => a + (lim.items[c.id] || 0), 0)) : '정하지 않음';
  const other = Object.keys(Store.st.members).filter(k => k !== u.uid), trash = Store.all().filter(t => t.deleted).length + Array.from(Store.st.plan.values()).filter(p => p.deleted).length;
  const b = (act, i, t, s) => `<button data-act="${act}">${ic(i)}<b class="one">${t}</b>${s != null ? `<span class="num">${esc(s)}</span>` : ''}</button>`;
  return `<div class="top"><h1>설정</h1><button class="ibtn" id="hFS" hidden></button></div>
  <div class="menu">${b('limits', 'wallet', '생활비 한도', tot)}${b('limhist', 'history', '한도 바뀐 기록')}
  ${[u.uid].concat(other).map(k => `<button data-name="${k}">${ic('user-round')}<b class="one">${k === u.uid ? '내 이름' : '배우자 이름'}</b><span>${esc(Store.nameOf(k))}</span></button>`).join('')}</div>
  ${planMenu(b)}${alertMenu(b)}<div class="sec"><h2>자료</h2></div><div class="menu">${b('trash', 'trash-2', '휴지통', trash ? trash + '건' : '비어 있음')}${b('import', 'upload', '설정 파일 불러오기')}${b('export', 'download', '내역 파일로 받기')}</div>
  <div class="sec"><h2>이 폰</h2></div><div class="menu">${isStandalone() ? '' : b('install', 'smartphone', '홈 화면에 설치하기')}${b('logout', 'log-out', '로그아웃')}</div>
  ${isPC() || Native.on ? '' : sw('autoFS', S.autoFS, '자동 전체화면')}
  <p class="dim pad">${esc(u.email)}${Native.on ? `<br>앱 버전 ${APP_VER}` : ''}<br>아이콘 Lucide, 글꼴 Pretendard</p>`;
}

/* 수입·고정비·카드 메뉴 */
function planMenu(b) {
  if (Store.st.planState !== 'ready') return ''; const c = Store.ctx(), m = monthOf(today()), sum = t => ofType(c, t).filter(p => !p.v.tx).reduce((a, p) => { const x = monthly(p.v, m); return a + (x && (t !== 'inc' || p.v.sure) ? x.amount : 0); }, 0);
  return `<div class="sec"><h2>매달 오가는 돈</h2></div><div class="menu">${b('incs', 'banknote', '수입', won(sum('inc')))}${b('fixes', 'calendar-days', '고정비', won(sum('fix')))}${b('recvs', 'rotate-ccw', '매달 받을 돈', won(sum('recv')))}${b('cards', 'credit-card', '카드 결제일')}</div>`;
}

/* ---------- 내역 입력·고치기 ---------- */
/* it: 확인 필요에서 온 알림 */
function form(id, it) {
  const old = id ? Store.all().find(t => t.id === id) : null; if (id && !old) return;
  const me = Store.st.user.uid, now = new Date(), own = !old || old.by === me;
  let last = {}; try { last = JSON.parse(localStorage.getItem('gagyebu.last') || '{}'); } catch (e) {}
  const v = old ? Object.assign({}, old) : { date: today(), time: `${pad2(now.getHours())}:${pad2(now.getMinutes())}`, amount: 0, cat: '', pay: PAYS.some(p => p.id === last.pay) ? last.pay : 'kb', inst: 0, shop: '', memo: '', who: me, proxy: false, hidden: false };
  if (it) { const p = it.p, d = new Date(it.c); Object.assign(v, { date: p ? p.date : ymd(d), time: p ? p.time : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`, amount: p ? p.amount : 0, pay: it.card, inst: p && p.inst > 1 ? p.inst : 0, shop: p && it.why !== 'pay' ? p.shop : '', who: it.owner, src: 'i:' + it.id }); }
  const people = [me].concat(Object.keys(Store.st.members).filter(k => k !== me));
  const html = `${it ? `${quote(it)}<p>${WHY[it.why] || ''}</p>` : ''}
    <label class="field"><span>금액</span><div class="amt"><input class="input num" id="fAmt" inputmode="numeric" autocomplete="off" placeholder="0" value="${comma(v.amount)}"><i>원</i></div></label>
    <div class="field"><span>항목</span><div class="pick" data-g="cat">${CATS.concat(v.cat === RESERVE.id || reserve(Store.ctx()) ? [RESERVE] : []).map(c => `<button type="button" data-v="${c.id}">${c.name}</button>`).join('')}</div></div>
    <p class="dim" id="fRes" hidden>비상금에서 쓴 돈은 생활비 한도에서 빼지 않습니다.</p>
    <div class="field"><span>결제수단</span><div class="pick" data-g="pay">${PAYS.map(c => `<button type="button" data-v="${c.id}">${c.name}</button>`).join('')}</div></div>
    <label class="field" id="fInstBox"><span>할부</span><select class="input" id="fInst">${[0].concat(Array.from({ length: 35 }, (_, i) => i + 2)).map(n => `<option value="${n}" ${n === v.inst ? 'selected' : ''}>${n ? n + '개월' : '일시불'}</option>`).join('')}</select></label>
    <div class="alert" id="fInstWarn" hidden>${ic('triangle-alert')}<span></span></div>
    <div class="two"><label class="field"><span>날짜</span><input class="input" type="date" id="fDate" value="${v.date}"></label><label class="field"><span>시각</span><input class="input" type="time" id="fTime" value="${v.time}"></label></div>
    ${v.open === false ? `<div class="alert">${ic('eye-off')}<span>${esc(Store.nameOf(old.by))} 님이 가게 이름과 메모를 숨긴 내역입니다.</span></div>` : `
    <label class="field"><span>가게</span><input class="input" id="fShop" maxlength="60" autocomplete="off" value="${esc(v.shop)}"></label>
    <label class="field"><span>메모</span><input class="input" id="fMemo" maxlength="200" autocomplete="off" value="${esc(v.memo)}"></label>`}
    ${people.length > 1 ? `<div class="field"><span>쓴 사람</span><div class="pick" data-g="who">${people.map(k => `<button type="button" data-v="${k}">${esc(Store.nameOf(k))}</button>`).join('')}</div></div>` : ''}
    <div>${sw('proxy', v.proxy, '대신 결제', '생활비 한도에서 빼지 않습니다')}${own ? sw('hidden', v.hidden, '가게 이름 숨기기', '배우자에게는 금액과 항목만 보입니다') : ''}</div>
    ${old ? `<div class="dim">${esc(Store.nameOf(old.by))} 님이 적음${old.updatedBy !== old.by ? `<br>마지막으로 고친 사람 ${esc(Store.nameOf(old.updatedBy))}` : ''}</div><button class="btn" id="fHist">${ic('history')}바뀐 기록</button>` : ''}
    ${it ? `<div class="acts2">${it.p ? '<button class="btn wide" id="fFix">고정비입니다</button>' : '<button class="btn wide" id="fCopy">알림 글 복사</button>'}<button class="btn wide" id="fSkip">적지 않기</button></div>` : ''}
    <div class="foot">${old ? `<button class="btn lg danger keep" id="fDel">지우기</button>` : ''}<button class="btn lg wide pri" id="fSave">저장</button></div>`;
  sheet(old ? '내역 고치기' : it ? '확인 필요' : '내역 입력', html, (box, h) => {
    const marks = () => {
      $$('.pick', box).forEach(g => $$('button', g).forEach(b => { const on = b.dataset.v === v[g.dataset.g]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
      $('#fRes', box).hidden = v.cat !== RESERVE.id; const card = payOf(v.pay).card; $('#fInstBox', box).hidden = !card; if (!card) v.inst = 0;
      const w = $('#fInstWarn', box); w.hidden = !(v.inst > 1); $('span', w).textContent = `할부 ${v.inst}개월입니다. ${v.cat === RESERVE.id || v.proxy ? '카드값은 나눠서 나갑니다.' : '이번 달 한도에서 전체 금액을 뺍니다.'}`;
    };
    box.addEventListener('click', e => { const b = e.target.closest('.pick button'); if (b) { v[b.parentNode.dataset.g] = b.dataset.v; marks(); } });
    const a = $('#fAmt', box); a.oninput = () => { v.amount = num(a.value); a.value = comma(v.amount); };
    $('#fInst', box).onchange = e => { v.inst = +e.target.value; marks(); };
    $$('[data-k]', box).forEach(i => { i.onchange = () => { v[i.dataset.k] = i.checked; marks(); }; });
    if (it) {
      $('#fSkip', box).onclick = () => { Store.doneCheck(it.id, 'skip', 'skip', ''); h.close(); toast('적지 않았습니다'); };
      if ($('#fFix', box)) $('#fFix', box).onclick = () => pickFix(it, () => h.close());
      if ($('#fCopy', box)) $('#fCopy', box).onclick = () => copyText(it.text).then(() => toast('복사했습니다'), () => toast('복사하지 못했습니다', 'err'));
    }
    marks(); if (!old && !(it && it.p)) setTimeout(() => a.focus(), 60);
    if (old) { $('#fDel', box).onclick = () => { h.close(); remove(id); }; $('#fHist', box).onclick = () => showHistory(id, '바뀐 기록'); }
    $('#fSave', box).onclick = async () => {
      if (!v.amount) { toast('금액을 적어 주세요', 'err'); a.focus(); return; }
      if (!v.cat) { toast('항목을 골라 주세요', 'err'); return; }
      v.date = $('#fDate', box).value; v.time = $('#fTime', box).value;
      if (!/^20\d\d-\d\d-\d\d$/.test(v.date)) { toast('날짜를 골라 주세요', 'err'); return; }
      if ($('#fShop', box)) { v.shop = $('#fShop', box).value; v.memo = $('#fMemo', box).value; }
      if (v.inst > 1 && (!old || old.inst !== v.inst)) {
        const r = await ask(`<h2 class="one">새 할부를 만들까요?</h2><p>${won(v.amount)}을 ${v.inst}개월로 나눕니다. ${v.cat === RESERVE.id || v.proxy ? '' : '이번 달 한도에서는 전체 금액이 빠지고, '}카드값은 ${v.inst}개월 동안 나갑니다.</p>`, [{ label: '할부로 저장', val: 'inst' }, { label: '일시불로 저장', val: 'one', cls: 'pri' }]);
        if (!r) return; if (r === 'one') v.inst = 0;
      }
      const m = monthOf(v.date), before = summary(Store.all(), Store.st.limits, m, today()), hit = [v.shop, v.memo].some(x => scrub(x).hit);
      const nid = Store.saveTx(id, v); if (it) Store.doneCheck(it.id, 'ok', 'tx', nid);
      const taught = (old ? old.src && old.cat !== v.cat : it && it.why !== 'pay') && !v.hidden && v.cat !== RESERVE.id && v.open !== false && learn(v.shop, { cat: v.cat });
      try { localStorage.setItem('gagyebu.last', JSON.stringify({ pay: v.pay })); } catch (e) {}
      h.close();
      const rest = Store.all().filter(t => t.id !== nid).concat([Object.assign({}, v, { id: nid })]);
      const msg = crossed(before, summary(rest, Store.st.limits, m, today()));
      toast(msg || (taught ? `저장했습니다. 다음부터 이 가게는 ${ro(catName(v.cat))} 적습니다` : hit ? '저장했습니다. 카드번호로 보이는 숫자는 지웠습니다' : navigator.onLine ? '저장했습니다' : '폰에 저장했습니다. 연결되면 올립니다'), msg ? 'err' : '');
    };
  }, true);
}
/* 이번 저장으로 80% 나 100% 를 새로 넘긴 항목 알림 */
function crossed(a, b) {
  const rank = { '': 0, warn: 1, over: 2 }, out = b.cats.filter((c, i) => rank[c.level] > rank[a.cats[i].level]);
  if (!out.length) return '';
  const c = out.sort((x, y) => rank[y.level] - rank[x.level])[0];
  const byCount = c.maxN && level(c.used, c.limit) !== c.level;
  if (byCount) return c.level === 'over' ? `${c.name} 횟수를 넘었습니다 (${c.n}회)` : `${c.name} ${c.maxN}회를 모두 썼습니다`;
  return c.level === 'over' ? `${c.name} 한도를 ${won(-c.left)} 넘었습니다` : `${c.name} 한도의 80%를 썼습니다`;
}
function remove(id) { Store.setDeleted(id, true); toast('휴지통으로 옮겼습니다', '', { label: '되돌리기', fn: () => Store.setDeleted(id, false) }); }

/* ---------- 바뀐 기록 ---------- */
async function showHistory(key, title) {
  const h = sheet(title, '<p class="dim">불러오는 중입니다</p>'); let logs;
  try { logs = await Store.history(key); } catch (e) { $('.sheet-b', h.box).innerHTML = '<p>기록을 불러오지 못했습니다. 인터넷을 확인해 주세요.</p>'; return; }
  const F = { amount: ['금액', won], cat: ['항목', catName], pay: ['결제수단', x => payOf(x).name], inst: ['할부', x => (x > 1 ? x + '개월' : '일시불')], date: ['날짜', x => x], time: ['시각', x => x || '없음'], who: ['쓴 사람', Store.nameOf], proxy: ['대신 결제', x => (x ? '켬' : '끔')], hidden: ['숨기기', x => (x ? '켬' : '끔')] };
  const A = { create: '적음', edit: '고침', delete: '지움', restore: '되살림', limit: '한도 정함' }, out = [], plan = key.startsWith('plan:'); let p = null, pt = null;
  for (const l of logs) {
    const ch = [];
    if (plan) ch.push(...planDiff(p && p.v, l.after.v));
    else if (l.act === 'limit') CATS.forEach(c => { const n = l.after.items[c.id] || 0, o = p ? p.items[c.id] || 0 : null; if (o !== n) ch.push(o == null ? `${c.name} ${won(n)}` : `${c.name} ${won(o)} → ${won(n)}`); }), (!p || p.deliveryCount !== l.after.deliveryCount) && ch.push(`배달 ${p ? p.deliveryCount + '회 → ' : ''}${l.after.deliveryCount}회`);
    else if (p) { for (const k in F) if (p[k] !== l.after[k]) ch.push(`${F[k][0]} ${F[k][1](p[k])} → ${F[k][1](l.after[k])}`); if (l.txt && pt) for (const [k, n] of [['shop', '가게'], ['memo', '메모']]) if (l.txt[k] !== pt[k]) ch.push(`${n} ${pt[k] || '없음'} → ${l.txt[k] || '없음'}`); }
    else ch.push(`${won(l.after.amount)} · ${catName(l.after.cat)}`);
    const d = new Date(l.c);
    out.unshift(`<div class="hist"><b class="one">${esc(Store.nameOf(l.by))} 님이 ${A[l.act] || '고침'}</b>${ch.map(x => `<span>${esc(x)}</span>`).join('')}<span class="num">${d.getMonth() + 1}월 ${d.getDate()}일 ${pad2(d.getHours())}:${pad2(d.getMinutes())}</span></div>`);
    p = l.after; if (l.txt) pt = l.txt;
  }
  $('.sheet-b', h.box).innerHTML = out.length ? `<div>${out.join('')}</div>` : '<p class="dim">바뀐 기록이 없습니다.</p>';
}

/* ---------- 조건, 한도, 휴지통 ---------- */
function filterSheet() {
  const f = Object.assign({}, UI.f), me = Store.st.user.uid, people = [me].concat(Object.keys(Store.st.members).filter(k => k !== me));
  const sel = (k, arr, all) => `<select class="input" data-s="${k}"><option value="">${all}</option>${arr.map(([a, b]) => `<option value="${a}" ${f[k] === a ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
  sheet('조건으로 찾기', `<label class="field"><span>항목</span>${sel('cat', CATS.concat([RESERVE]).map(c => [c.id, c.name]), '모든 항목')}</label>
    <label class="field"><span>결제수단</span>${sel('pay', PAYS.map(c => [c.id, c.name]), '모든 결제수단')}</label>
    <label class="field"><span>쓴 사람</span>${sel('who', people.map(k => [k, Store.nameOf(k)]), '두 사람 모두')}</label>
    <div class="field"><span>기간 (비우면 달마다 봄)</span><div class="two"><input class="input" type="date" data-s="from" aria-label="시작 날짜" value="${f.from || ''}"><input class="input" type="date" data-s="to" aria-label="끝 날짜" value="${f.to || ''}"></div></div>
    ${sw('proxy', f.proxy, '대신 결제만')}
    <div style="display:flex;gap:8px"><button class="btn lg keep" data-clear>모두 지우기</button><button class="btn lg wide pri" data-go>찾기</button></div>`, (box, h) => {
    $('[data-clear]', box).onclick = () => { UI.f = {}; h.close(); paint(); };
    $('[data-go]', box).onclick = () => { $$('[data-s]', box).forEach(i => { f[i.dataset.s] = i.value; }); f.proxy = $('[data-k=proxy]', box).checked; UI.f = f; Store.need(f.from || (f.to ? '2000-01-01' : '')); h.close(); paint(); };
  });
}
function limitSheet(preset) {
  const now = monthOf(today()), lim = preset || limitFor(Store.st.limits, now) || { items: {}, deliveryCount: 0 }; let m = now;
  sheet('생활비 한도', `<div class="pick" data-g="m"><button type="button" data-v="${now}">${mLabel(now)}부터</button><button type="button" data-v="${addMonth(now, 1)}">${mLabel(addMonth(now, 1))}부터</button></div>
    <p class="dim">지난달 한도는 바뀌지 않습니다.</p>
    ${CATS.map(c => `<label class="lim"><b class="one">${c.name}</b><div class="amt"><input class="input num" inputmode="numeric" data-l="${c.id}" value="${comma(lim.items[c.id] || 0)}" placeholder="0"><i>원</i></div></label>`).join('')}
    <label class="lim"><b class="one">배달 횟수</b><div class="amt"><input class="input num" inputmode="numeric" data-cnt value="${lim.deliveryCount || ''}" placeholder="0"><i>회</i></div></label>
    <div class="sum"><span>한 달 합계</span><span class="num" data-sum></span></div><button class="btn lg wide pri" data-save>저장</button>`, (box, h) => {
    const mark = () => $$('.pick button', box).forEach(b => b.classList.toggle('on', b.dataset.v === m)), sum = () => { $('[data-sum]', box).textContent = won($$('[data-l]', box).reduce((a, i) => a + num(i.value), 0)); };
    $('.pick', box).onclick = e => { const b = e.target.closest('button'); if (b) { m = b.dataset.v; mark(); } };
    box.addEventListener('input', e => { if (e.target.dataset.l) { e.target.value = comma(num(e.target.value)); sum(); } });
    mark(); sum();
    $('[data-save]', box).onclick = () => { const items = {}; $$('[data-l]', box).forEach(i => { items[i.dataset.l] = num(i.value); }); Store.saveLimits(m, items, Math.min(99, num($('[data-cnt]', box).value))); h.close(); toast('한도를 저장했습니다'); };
  });
}
function trashSheet() {
  Store.need('2000-01-01');
  const html = () => { const l = sortTx(Store.all().filter(t => t.deleted)), pl = Array.from(Store.st.plan.values()).filter(p => p.deleted); return l.length || pl.length ? `<div>${l.map(t => `<div class="tx"><div class="m"><b class="one">${esc(t.open ? t.shop || catName(t.cat) : '숨긴 내역')}</b><span class="one">${esc(dLabel(t.date))} · ${catName(t.cat)}</span></div><div class="a num"><b>${won(t.amount)}</b></div><button class="btn sm" data-re="${t.id}">되살리기</button></div>`).join('')}${pl.map(p => `<div class="tx"><div class="m"><b class="one">${esc(p.v.name || '이름 없음')}</b><span class="one">${KIND[p.type] || '할부'}</span></div><div class="a num"><b>${won(p.v.amount || p.v.principal || p.v.monthly)}</b></div><button class="btn sm" data-rp="${p.id}">되살리기</button></div>`).join('')}</div>` : '<p class="dim">휴지통이 비어 있습니다.</p>'; };
  const h = sheet('휴지통', html()); const re = () => { if (h.box.isConnected) $('.sheet-b', h.box).innerHTML = html(); }; Store.on(re);
  h.box.addEventListener('click', e => { const b = e.target.closest('[data-re]'); if (b) { Store.setDeleted(b.dataset.re, false); toast('되살렸습니다'); } const q = e.target.closest('[data-rp]'); if (q) { Store.delPlan(q.dataset.rp, false); toast('되살렸습니다'); } });
}
function pickFile(fn) { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => { if (i.files[0]) i.files[0].text().then(fn); }; i.click(); }
function importFile() {
  pickFile(t => {
    let d = null; try { d = JSON.parse(t); } catch (e) {}
    if (d && d.app === 'gagyebu' && Array.isArray(d.plan)) { importPlan(d.plan); return; }
    const it = d && d.app === 'gagyebu' && d.limits && d.limits.items;
    if (!it || CATS.some(c => !Number.isInteger(it[c.id]) || it[c.id] < 0)) { toast('가계부 설정 파일이 아닙니다', 'err'); return; }
    limitSheet({ items: it, deliveryCount: d.limits.deliveryCount | 0 }); toast('파일을 읽었습니다. 확인하고 저장을 눌러 주세요');
  });
}
const copyText = t => (Native.on ? Promise.resolve(Native.call('copy', t)) : navigator.clipboard.writeText(t));
async function exportFile() {
  let l; try { l = await Store.everyTx(); } catch (e) { toast('내역을 모두 불러오지 못했습니다', 'err'); return; }
  const q = x => { x = String(x == null ? '' : x); if (/^[=+\-@\t]/.test(x)) x = "'" + x; return `"${x.replace(/"/g, '""')}"`; };
  const rows = [['날짜', '시각', '금액', '항목', '결제수단', '할부', '가게', '메모', '쓴 사람', '적은 사람', '대신 결제', '지움']].concat(sortTx(l).map(t => [t.date, t.time, t.amount, catName(t.cat), payOf(t.pay).name, t.inst || '', t.open ? t.shop : '숨김', t.open ? t.memo : '숨김', Store.nameOf(t.who), Store.nameOf(t.by), t.proxy ? 'O' : '', t.deleted ? 'O' : '']));
  const csv = '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n'); if (Native.on) { Native.call('save', { name: `가계부_${today()}.csv`, text: csv }); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `가계부_${today()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(`${l.length}건을 파일로 받았습니다`);
}
async function logout() {
  if (Store.st.phase === 'ready') {
    const ok = await Store.settled(1500);
    const r = await ask(ok ? '<h2 class="one">로그아웃할까요?</h2><p>이 폰에 남은 사본을 지웁니다. 가계부 내역은 그대로 있습니다.</p>' : '<h2 class="one">아직 올리지 못했습니다</h2><p>지금 로그아웃하면 인터넷 없이 적은 내역이 사라집니다. 인터넷을 연결한 뒤에 로그아웃해 주세요.</p>', ok ? [{ label: '취소', val: 0 }, { label: '로그아웃', val: 1, cls: 'pri' }] : [{ label: '사라져도 로그아웃', val: 1, cls: 'danger' }, { label: '취소', val: 0, cls: 'pri' }]);
    if (!r) return;
  }
  Store.logout();
}
async function rename(uid) {
  sheet(uid === Store.st.user.uid ? '내 이름' : '배우자 이름', `<label class="field"><span>이름</span><input class="input" id="nm" maxlength="12" value="${esc(Store.nameOf(uid))}"></label><button class="btn lg wide pri" data-ok>저장</button>`, (box, h) => {
    $('[data-ok]', box).onclick = () => { const n = $('#nm', box).value.trim(); if (!n) return; Store.saveName(uid, n); h.close(); };
  });
}

/* ---------- 누르기 ---------- */
const ACT = {
  login: b => { b.disabled = true; Store.login().catch(e => { if (!/popup-closed|cancelled-popup/.test(e.code || '')) toast(e.code === 'auth/unauthorized-domain' ? '이 주소가 Firebase 허용 목록에 없습니다' : '로그인하지 못했습니다. 다시 눌러 주세요', 'err'); }).finally(() => { b.disabled = false; }); },
  logout, reload: () => location.reload(), limits: () => limitSheet(), limhist: () => showHistory('limit:' + (Object.keys(Store.st.limits).filter(k => k <= monthOf(today())).sort().pop() || monthOf(today())), '한도 바뀐 기록'),
  filter: filterSheet, trash: trashSheet, import: importFile, export: exportFile, install: installSheet,
  balance: balanceSheet, incs: () => listSheet('inc'), fixes: () => listSheet('fix'), recvs: () => listSheet('recv'), cards: cardSheet, recvall: () => { PU.all = true; paint(); }, replan: () => { Store.listenPlan(); paint(); },
  checks: checksSheet, link: linkSheet, got: gotSheet, shops: shopsSheet, push: pushToggle, alertguide: () => { location.href = 'alert.html'; }
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-act],[data-mon],[data-cat],[data-tx],[data-unf],[data-name],#hFS'); if (!t || t.closest('#layer')) return;
  const d = t.dataset;
  if (t.id === 'hFS') FS.toggle();
  else if (d.tab === 'add') form();
  else if (d.tab) { UI.tab = d.tab; if (d.tab !== 'list') UI.f = {}; scrollTo(0, 0); paint(); }
  else if (d.act) ACT[d.act](t);
  else if (d.mon) { UI.month = addMonth(UI.month, +d.mon); Store.need(UI.month + '-01'); paint(); }
  else if (d.cat) { UI.tab = 'list'; UI.f = { cat: d.cat }; scrollTo(0, 0); paint(); }
  else if (d.tx) form(d.tx);
  else if (d.unf) { if (d.unf === 'range') { delete UI.f.from; delete UI.f.to; } else delete UI.f[d.unf]; paint(); }
  else if (d.name) rename(d.name);
});
document.addEventListener('input', e => { if (e.target.id === 'q') { UI.f.q = e.target.value; paint(); } });
document.addEventListener('change', e => { const k = e.target.dataset.k; if ((k === 'autoFS' || k === 'flowUnsure') && !e.target.closest('#layer')) { S[k] = e.target.checked; saveS(); paint(); } });
$('#bInst').onclick = installSheet; $('#bFs').onclick = FS.toggle;
$('#bLater').onclick = () => { S.installDismissed = true; saveS(); paintInstall(); toast('설정에서 언제든 설치할 수 있습니다'); };
window.addEventListener('online', paint); window.addEventListener('offline', paint);
/* 자정을 넘기거나 다시 열었을 때 오늘 날짜로 바꿈 */
let day = today();
function tick() { if (today() === day) return; if (UI.month === monthOf(day)) UI.month = monthOf(today()); day = today(); paint(); }
setInterval(tick, 30000); document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

/* 앱이 부르는 것: 로그인 표, 바뀐 상태, 파일 저장 결과 */
window.onNative = (name, d) => {
  if (name === 'login') Store.loginToken(d).catch(e => toast(`로그인하지 못했습니다. 다시 눌러 주세요 (${e.code || ''})`, 'err'));
  else if (name === 'state') { Native.st = d || {}; paint(); if (Native.redraw) Native.redraw(); }
  else if (name === 'say') toast(d.msg, d.err ? 'err' : '');
};
watchNotices();
Store.on(paint); paint();
Store.init(window.GAGYEBU_FIREBASE, m => toast(m, 'err'));
