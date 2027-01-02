'use strict';
/* 카드 알림: 확인 필요, 받은 알림, 가게 분류, 이 폰 연결, 폰 알림. 알림을 적는 것은 backup/Alert.gs */
const WHY = { read: '아직 읽지 못하는 알림입니다. 글을 보고 적어 주세요.', cat: '어느 항목인지 골라 주세요. 다음부터는 저절로 적습니다.', pay: '실제로 어디에서 썼는지 적어 주세요.', twice: '같은 결제를 한 번 더 받은 것일 수 있습니다.', hand: '이미 적으신 내역과 같은 결제일 수 있습니다.', inst: '새 할부입니다. 저장하면 이번 달 한도에서 전체 금액을 뺍니다.', fix: '금액이 같은 고정비가 있습니다.', cancel: '취소 알림인데 원래 결제를 찾지 못했습니다.' };
const WHYS = { read: '읽지 못한 알림', cat: '항목 모름', pay: '가게 모름', twice: '두 번 온 알림', hand: '이미 적은 내역', inst: '새 할부', fix: '고정비일 수 있음', cancel: '취소' };
const WHAT = { tx: '내역에 적음', same: '같은 결제라 한 번만 적음', fix: '고정비로 적음', cancel: '취소해서 지움', skip: '적지 않음' };
const checks = () => Array.from(Store.st.inbox.values()).sort((a, b) => b.c - a.c);
const itName = it => (it.p && it.p.shop) || `${payName(it.card)} 알림`;
const itWhen = it => { const d = new Date(it.c); return it.p ? `${mdLabel(it.p.date)}${it.p.time ? ' ' + it.p.time : ''}` : `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const quote = it => `<div class="quote">${esc(it.text)}</div>`;

function checkBar() {
  const l = checks(); if (!l.length) return ''; const sum = l.reduce((a, x) => a + (x.p && x.p.kind !== 'cancel' && !['twice', 'hand', 'fix'].includes(x.why) ? x.p.amount : 0), 0);
  return `<button class="alert act" data-act="checks">${ic('message-square-text')}<span>확인할 카드 알림 ${l.length}건${sum ? `<br><small class="num">아직 생활비에서 빼지 않은 돈 ${won(sum)}</small>` : ''}</span></button>`;
}
function checksSheet() {
  const html = () => { const l = checks(); return l.length ? `<div>${l.map(x => rowBtn(`data-chk="${x.id}"`, itName(x), `${itWhen(x)} · ${WHYS[x.why] || ''}`, x.p ? (x.p.kind === 'cancel' ? '-' : '') + won(x.p.amount) : '', payName(x.card))).join('')}</div>` : '<p class="dim">확인할 알림이 없습니다.</p>'; };
  const h = sheet('확인 필요', html()); live(h, html);
  h.box.addEventListener('click', e => { const b = e.target.closest('[data-chk]'); if (b) checkSheet(b.dataset.chk); });
}
function checkSheet(id) {
  const it = Store.st.inbox.get(id); if (!it) return; const c = Store.ctx();
  const head = `${quote(it)}<p>${WHY[it.why] || ''}</p>`, close = (h, what, tx, msg) => { Store.doneCheck(id, what === 'skip' ? 'skip' : 'ok', what, tx || ''); h.close(); toast(msg); };
  if (it.why === 'twice' || it.why === 'hand') {
    const t = it.tx && c.tx.find(x => x.id === it.tx);
    sheet('확인 필요', `${head}${t ? `<div>${line(t.open ? t.shop || catName(t.cat) : '숨긴 내역', won(t.amount), `이미 적은 내역 · ${mdLabel(t.date)} ${t.time || ''}`)}</div>` : ''}<div class="acts2"><button class="btn lg wide" data-new>다른 결제</button><button class="btn lg wide pri" data-same>같은 결제</button></div>`, (box, h) => {
      $('[data-same]', box).onclick = () => close(h, 'same', it.tx, '한 번만 적었습니다'); $('[data-new]', box).onclick = () => { h.close(); form(null, it); };
    }); return;
  }
  if (it.why === 'cancel') {
    const p = it.p, l = c.tx.filter(t => !t.deleted && t.pay === p.card && t.date <= p.date && t.amount >= p.amount).sort((a, b) => a.amount - b.amount || b.date.localeCompare(a.date)).slice(0, 8);
    sheet('확인 필요', `${head}${l.length ? `<div><p class="dim">원래 결제를 눌러 주세요. 취소한 금액만큼 뺍니다.</p>${l.map(t => rowBtn(`data-orig="${t.id}"`, t.open ? t.shop || catName(t.cat) : '숨긴 내역', mdLabel(t.date), won(t.amount), '')).join('')}</div>` : '<p class="dim">이 카드로 적은 결제 가운데 맞는 것이 없습니다.</p>'}<button class="btn lg wide" data-skip>적지 않기</button>`, (box, h) => {
      $('[data-skip]', box).onclick = () => close(h, 'skip', '', '적지 않았습니다');
      box.addEventListener('click', e => { const b = e.target.closest('[data-orig]'); if (!b) return; const t = c.tx.find(x => x.id === b.dataset.orig); if (t.amount === p.amount) Store.setDeleted(t.id, true); else Store.saveTx(t.id, Object.assign({}, t, { amount: t.amount - p.amount })); close(h, 'cancel', t.id, '취소한 금액을 뺐습니다'); });
    }); return;
  }
  if (it.why === 'fix') {
    const f = Store.st.plan.get(it.fix), m = monthOf(it.p.date);
    sheet('확인 필요', `${head}${f ? line(f.v.name, won(it.p.amount), `${moFull(m)} 카드 고정비`) : ''}<div class="acts2"><button class="btn lg wide" data-new>생활비로 적기</button><button class="btn lg wide pri" data-fix>고정비가 맞음</button></div>`, (box, h) => {
      $('[data-new]', box).onclick = () => { h.close(); form(null, it); }; $('[data-fix]', box).onclick = () => { asFix(it, it.fix); h.close(); };
    }); return;
  }
  form(null, it);
}
/* 이 결제를 고정비로: 그달 금액만 바꾸고 가게 이름을 기억 */
function asFix(it, fid) {
  const f = Store.st.plan.get(fid); if (!f || !it.p) return; const v = JSON.parse(JSON.stringify(f.v)), m = monthOf(it.p.date); v.over = Object.assign({}, v.over, { [m]: { a: it.p.amount, d: it.p.date, t: it.id } }); if (v.pay === 'card') v.pay = it.p.card;
  Store.savePlan(fid, 'fix', v); if (it.why !== 'pay') learn(it.p.shop, { fix: fid }); Store.doneCheck(it.id, 'ok', 'fix', fid); toast(`${f.v.name}에 적었습니다`);
}
function pickFix(it, done) {
  const c = Store.ctx(), m = monthOf(it.p.date), l = ofType(c, 'fix').filter(f => (f.v.pay === it.p.card || f.v.pay === 'card') && monthly(f.v, m));
  sheet('어느 고정비인가요', l.length ? `<div>${l.map(f => rowBtn(`data-f="${f.id}"`, f.v.name, payName(f.v.pay), won(monthly(f.v, m).amount), '')).join('')}</div>` : '<p class="dim">이 카드로 나가는 고정비가 없습니다. 설정의 고정비에서 먼저 넣어 주세요.</p>', (box, h) => { box.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { asFix(it, b.dataset.f); h.close(); done(); } }); });
}

/* ---------- 가게 분류 ---------- */
const shopRule = shop => Array.from(Store.st.plan.values()).find(p => p.type === 'shop' && shopKey(p.v.name) === shopKey(shop));
function learn(shop, to) { if (Store.st.planState !== 'ready' || shopKey(shop).length < 2) return false; const old = shopRule(shop), v = Object.assign({ name: shop }, to); if (old && !old.deleted && old.v.cat === v.cat && old.v.fix === v.fix) return false; Store.savePlan(old ? old.id : null, 'shop', v); return true; }
let BOOK = null;
async function shopsSheet() {
  if (!BOOK) try { BOOK = await (await fetch('backup/formats.json', { cache: 'no-cache' })).json(); } catch (e) { BOOK = { shops: {} }; }
  const html = () => {
    const mine = Array.from(Store.st.plan.values()).filter(p => p.type === 'shop' && !p.deleted).sort((a, b) => a.v.name.localeCompare(b.v.name)), has = k => mine.some(p => shopKey(p.v.name) === shopKey(k)), to = v => (v.fix ? (Store.st.plan.get(v.fix) || { v: { name: '고정비' } }).v.name : catName(v.cat));
    return `<p class="dim">가게 이름에 이 낱말이 들어 있으면 그 항목으로 적습니다. 내역의 항목을 고치시면 여기에 저절로 더해집니다.</p>
      ${mine.length ? `<div><div class="day"><span>정하신 것</span></div>${mine.map(p => rowBtn(`data-sh="${p.id}"`, p.v.name, to(p.v), '', '')).join('')}</div>` : ''}
      <div><div class="day"><span>처음부터 있는 것</span></div>${CATS.map(c => { const l = (BOOK.shops[c.id] || []).filter(k => !has(k)); return l.length ? `<div class="kw"><b>${c.name}</b><div>${l.map(k => `<button class="chip" data-base="${esc(k)}" data-cat0="${c.id}">${esc(k)}</button>`).join('')}</div></div>` : ''; }).join('')}</div><button class="btn lg wide pri" data-sh="">${ic('plus')}가게 더하기</button>`;
  };
  const h = sheet('가게 분류', html()); live(h, html);
  h.box.addEventListener('click', e => { const b = e.target.closest('[data-sh],[data-base]'); if (b) shopEdit(b.dataset.sh || '', b.dataset.base, b.dataset.cat0); });
}
function shopEdit(id, name, cat) {
  const p = id ? Store.st.plan.get(id) : null, v = { cat: (p && p.v.cat) || cat || '' };
  sheet(p ? '가게 고치기' : '가게 더하기', `${fTxt('sName', '가게 이름에 들어 있는 낱말', p ? p.v.name : name)}${p && p.v.fix ? '<p class="dim">지금은 고정비로 적습니다. 항목을 고르면 생활비로 바뀝니다.</p>' : ''}${pickBox('cat', '항목', CATS.map(c => [c.id, c.name]))}<div class="acts2">${p ? '<button class="btn lg danger keep" data-del>지우기</button>' : ''}<button class="btn lg wide pri" data-ok>저장</button></div>`, (box, h) => {
    wire(box, v); if (p) $('[data-del]', box).onclick = () => { h.close(); delWithUndo(id); };
    $('[data-ok]', box).onclick = () => { const n = $('#sName', box).value.trim(); if (shopKey(n).length < 2) { toast('두 글자 넘게 적어 주세요', 'err'); return; } if (!v.cat) { toast('항목을 골라 주세요', 'err'); return; } const old = p || shopRule(n); Store.savePlan(old ? old.id : null, 'shop', { name: n, cat: v.cat }); h.close(); toast('저장했습니다'); };
  });
}

/* ---------- 설정 ---------- */
function alertMenu(b) {
  const st = Store.st, d = Store.myDevice(), n = st.inbox.size;
  if (st.inboxState === 'denied') return `<div class="sec"><h2>카드 알림</h2></div><div class="menu">${b('alertguide', 'message-square-text', '카드 알림 연결하기')}</div>`;
  return `<div class="sec"><h2>카드 알림</h2></div><div class="menu">${b('checks', 'triangle-alert', '확인 필요', n ? n + '건' : '없음')}${b('link', 'message-square-text', '이 폰의 카드 알림', linkState())}${b('got', 'list', '받은 알림')}${b('shops', 'store', '가게 분류')}${b('push', 'bell', '한도와 잔액 알림', (Native.on ? Native.st.push : S.push) ? '켬' : '끔')}</div>`;
}
const ago = t => { const d = t && t.toDate ? t.toDate() : null; return d ? `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad2(d.getHours())}:${pad2(d.getMinutes())}` : ''; };
function gotSheet() {
  const h = sheet('받은 알림', '<p class="dim">불러오는 중입니다</p>');
  Store.myInbox().then(l => {
    $('.sheet-b', h.box).innerHTML = `<p class="dim">내 폰에서 보낸 카드 알림입니다. 배우자에게는 확인이 필요한 것만 보입니다. 카드번호와 이름은 지우고 저장합니다.</p>` + (l.length ? l.map(x => `<div class="hist"><b class="one">${esc(itName(x))}${x.p ? ' · ' + won(x.p.amount) : ''}</b><span>${itWhen(x)} · ${x.app === 'kakao' ? '카톡' : '문자'} · ${x.state === 'new' ? '확인 필요' : WHAT[x.state === 'skip' && x.what !== 'cancel' ? 'skip' : x.what] || ''}</span>${quote(x)}</div>`).join('') : '<p>아직 받은 알림이 없습니다.</p>');
  }).catch(() => { $('.sheet-b', h.box).innerHTML = '<p>불러오지 못했습니다. 인터넷을 확인해 주세요.</p>'; });
}
const clock = ms => { const d = new Date(ms); return ms ? `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad2(d.getHours())}:${pad2(d.getMinutes())}` : '아직 없음'; };
const linkState = () => { const n = Native.st, d = Store.myDevice(); return !Native.on ? (d ? (d.last ? '받는 중' : '첫 알림 기다림') : '연결 안 됨') : !n.listen ? '알림 읽기 꺼짐' : !(n.linked && d) ? '연결 안 됨' : n.last ? '받는 중' : '첫 알림 기다림'; };
function linkSheet() {
  const st = Store.st, url = st.hook;
  if (st.inboxState === 'denied' || !url) { location.href = 'alert.html'; return; }
  const row = (t, ok, on, off, sub) => `<div class="stp"><div><b class="one">${t}</b><b class="${ok ? 'ok' : 'no'}">${ok ? on : off}</b></div><p class="dim">${sub}</p></div>`, btn = (k, t, pri) => `<button class="btn lg wide${pri ? ' pri' : ''}" data-n="${k}">${t}</button>`;
  const html = () => {
    const d = Store.myDevice(), n = Native.st, linked = n.linked && d, off = d ? '<button class="btn wide" data-off>카드 알림 연결 끊기</button>' : '';
    if (!Native.on) return `${d ? `<div>${line('마지막으로 받은 알림', d.last ? ago(d.last) : '아직 없음', d.n ? `모두 ${d.n}건` : '')}</div>` : ''}<p>카드 알림은 안드로이드 폰에 설치한 <b>부부 가계부 앱</b>에서만 받을 수 있습니다. 그 앱을 열고 이 화면으로 오시면 켤 수 있습니다.</p>${off}`;
    return `${row('알림 읽기', n.listen, '켜짐', '꺼짐', '문자, 카톡, KB Pay에 온 카드 승인과 취소 알림만 고릅니다. 인증번호와 대화는 보내지 않습니다.')}
      ${n.listen ? '' : btn('listen', '알림 읽기 켜기', 1) + (n.sdk >= 33 ? '<p class="dim">‘제한된 설정’이라고 나오면 앱 정보를 열고, 오른쪽 위 점 세 개에서 ‘제한된 설정 허용’을 먼저 눌러 주세요.</p>' + btn('info', '앱 정보 열기') : '')}
      ${row('가계부 연결', linked, '됨', '안 됨', linked ? '카드 알림이 오면 바로 가계부에 적습니다.' : '누르시면 이 폰의 카드 알림을 가계부에 적기 시작합니다.')}${linked ? '' : btn('link', '연결하기', n.listen)}
      ${row('배터리 제한 없음', n.free, '켜짐', '꺼짐', '폰이 앱을 쉬게 하면 알림을 놓칠 수 있습니다. 배터리는 거의 쓰지 않습니다.')}${n.free ? '' : btn('battery', '배터리 제한 풀기')}
      <div>${line('마지막 카드 알림', clock(n.last))}${line('가계부에 보낸 것', `${n.n || 0}건`)}${line('보내기를 기다리는 것', `${n.waiting || 0}건`)}</div>${n.waiting && linked ? btn('send', '지금 보내기') : ''}
      ${(n.skips || []).length ? `<div class="sec"><h2>읽지 못한 KB Pay 알림</h2></div><p class="dim">이 폰에만 있습니다. 카드 결제 알림이면 복사해서 Claude에게 보내 주세요. 읽을 수 있게 고치겠습니다.</p>${n.skips.map((s, i) => `<div class="quote">${esc(s)}</div><button class="btn wide" data-cp="${i}">복사</button>`).join('')}` : ''}${off}`;
  };
  if (Native.on) Native.read();
  const h = sheet('이 폰의 카드 알림', html()), redraw = () => { if (h.box.isConnected) $('.sheet-b', h.box).innerHTML = html(); }; live(h, html); Native.redraw = redraw;
  h.box.addEventListener('click', async e => {
    const b = e.target.closest('[data-n],[data-off],[data-cp]'); if (!b) return; const k = b.dataset.n;
    if (b.dataset.cp) { Native.call('copy', Native.st.skips[+b.dataset.cp]); toast('복사했습니다'); return; }
    if (k && k !== 'link') { Native.call(k); return; }
    b.disabled = true;
    try {
      if (b.hasAttribute('data-off')) { if (await ask('<h2 class="one">연결을 끊을까요?</h2><p>이 폰의 카드 알림을 더 받지 않습니다. 적은 내역은 그대로 있습니다.</p>', [{ label: '취소', val: 0 }, { label: '연결 끊기', val: 1, cls: 'pri' }])) { await Store.offDevices(); Native.call('unlink'); toast('연결을 끊었습니다'); } return; }
      const key = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
      await Store.addDevice(await sha(key)); const r = Native.call('link', { url, key }); if (!r || !r.ok) throw 0;
    } catch (x) { toast('연결하지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요', 'err'); } finally { b.disabled = false; if (Native.on) Native.read(); redraw(); }
  });
}
const sha = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map(b => pad2(b.toString(16))).join('');

/* ---------- 폰 알림 ---------- */
async function pushToggle() {
  if (Native.on && Native.st.push) { Native.call('push', '0'); Native.read(); paint(); toast('이 폰에는 알림을 보내지 않습니다'); return; }
  if (!Native.on && S.push) { await Store.pushOff(S.push).catch(() => {}); S.push = ''; saveS(); paint(); toast('이 폰에는 알림을 보내지 않습니다'); return; }
  if (!Native.on && (!('Notification' in window) || !('serviceWorker' in navigator))) { toast('이 브라우저에서는 폰 알림을 쓸 수 없습니다', 'err'); return; }
  if (!await ask('<h2 class="one">한도와 잔액 알림</h2><p>항목 한도의 80%와 100%에 닿을 때, 카드 출금 3일 전부터 통장이 모자랄 때 이 폰에 알립니다.</p>', [{ label: '다음에', val: 0 }, { label: '켜기', val: 1, cls: 'pri' }])) return;
  if (Native.on) { Native.call('push', '1'); return; }
  if (await Notification.requestPermission() !== 'granted') { toast('폰 설정에서 이 앱의 알림을 허용해 주세요', 'err'); return; }
  try { S.push = await Store.pushOn(await navigator.serviceWorker.ready); saveS(); paint(); toast('이 폰에 알림을 보냅니다'); } catch (e) { toast('알림을 켜지 못했습니다. 화면을 사진으로 보내 주세요 (' + (e.code || e.message || '') + ')', 'err'); }
}
