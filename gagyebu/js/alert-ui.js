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
  return `<div class="sec"><h2>카드 알림</h2></div><div class="menu">${b('checks', 'triangle-alert', '확인 필요', n ? n + '건' : '없음')}${b('link', 'message-square-text', '이 폰의 카드 알림', d ? (d.last ? '받는 중' : '첫 알림 기다림') : '연결 안 됨')}${b('got', 'list', '받은 알림')}${b('shops', 'store', '가게 분류')}${b('push', 'bell', '한도와 잔액 알림', S.push ? '켬' : '끔')}</div>`;
}
const ago = t => { const d = t && t.toDate ? t.toDate() : null; return d ? `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad2(d.getHours())}:${pad2(d.getMinutes())}` : ''; };
function gotSheet() {
  const h = sheet('받은 알림', '<p class="dim">불러오는 중입니다</p>');
  Store.myInbox().then(l => {
    $('.sheet-b', h.box).innerHTML = `<p class="dim">내 폰에서 보낸 카드 알림입니다. 배우자에게는 확인이 필요한 것만 보입니다. 카드번호와 이름은 지우고 저장합니다.</p>` + (l.length ? l.map(x => `<div class="hist"><b class="one">${esc(itName(x))}${x.p ? ' · ' + won(x.p.amount) : ''}</b><span>${itWhen(x)} · ${x.app === 'kakao' ? '카톡' : '문자'} · ${x.state === 'new' ? '확인 필요' : WHAT[x.state === 'skip' && x.what !== 'cancel' ? 'skip' : x.what] || ''}</span>${quote(x)}</div>`).join('') : '<p>아직 받은 알림이 없습니다.</p>');
  }).catch(() => { $('.sheet-b', h.box).innerHTML = '<p>불러오지 못했습니다. 인터넷을 확인해 주세요.</p>'; });
}
function linkSheet() {
  const st = Store.st, url = st.hook;
  if (st.inboxState === 'denied' || !url) { location.href = 'alert.html'; return; }
  const html = () => {
    const d = Store.myDevice();
    return `${d ? `<div>${line('연결 시험', d.test ? '됨' : '아직', d.test ? ago(d.test) : '')}${line('마지막으로 받은 알림', d.last ? ago(d.last) : '아직 없음', d.n ? `모두 ${d.n}건` : '')}${d.drop ? line('카드 알림이 아니라서 버린 것', `${d.drop}건`, '글은 어디에도 남기지 않았습니다') : ''}</div>` : ''}
      <ol class="im"><li>플레이 스토어에서 <b>MacroDroid</b>를 설치하고 한 번 열어 주세요.<br><a class="btn sm" href="https://play.google.com/store/apps/details?id=com.arlosoft.macrodroid">MacroDroid 설치</a></li>
      <li>아래에서 <b>연결 파일</b>(gagyebu-card.macro)을 받아 주세요. 이 파일에는 비밀키가 들어 있으니 다른 사람에게 보내지 마세요.</li>
      <li>MacroDroid의 <b>내보내기/가져오기</b>에서 <b>가져오기</b>를 누르고, 받은 파일을 골라 주세요.</li>
      <li>알림 접근 권한을 물으면 허용하고, 오른쪽 위의 스위치를 켜 주세요.</li></ol>
      <button class="btn lg wide pri" data-mk>${d ? '연결 파일 다시 받기' : '연결 파일 받기'}</button>${d ? '<p class="dim">다시 받으면 지난 파일은 쓸 수 없게 됩니다.</p><button class="btn wide" data-off>이 폰 연결 끊기</button>' : ''}`;
  };
  const h = sheet('이 폰의 카드 알림', html()); live(h, html);
  h.box.addEventListener('click', async e => {
    const b = e.target.closest('[data-mk],[data-off]'); if (!b) return; b.disabled = true;
    try {
      if (b.hasAttribute('data-off')) { if (await ask('<h2 class="one">연결을 끊을까요?</h2><p>이 폰의 카드 알림을 더 받지 않습니다. 적은 내역은 그대로 있습니다.</p>', [{ label: '취소', val: 0 }, { label: '연결 끊기', val: 1, cls: 'pri' }])) { await Store.offDevices(); toast('연결을 끊었습니다'); } return; }
      const key = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
      await Store.addDevice(await sha(key)); const ok = await testLink(url, key);
      save('gagyebu-card.macro', JSON.stringify(macro(url, key)), 'application/octet-stream');
      toast(ok ? '연결 시험이 됐습니다. 받은 파일을 MacroDroid에서 가져와 주세요' : '파일은 받았지만 연결 시험이 안 됐습니다. 화면을 사진으로 보내 주세요', ok ? '' : 'err');
    } catch (x) { toast('연결하지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요', 'err'); } finally { b.disabled = false; }
  });
}
const sha = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map(b => pad2(b.toString(16))).join('');
function save(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const packet = (key, app, when, title, text, big) => `K:${key}\nA:${app}\nW:${when}\nT:${title}\n-----\n${text}\n-----\n${big}`;
async function testLink(url, key) { try { const r = await fetch(url, { method: 'POST', body: packet(key, 'app', String(Date.now()), '', '연결 시험', '') }); return /GAGYEBU OK/.test(await r.text()); } catch (e) { return false; } }

/* MacroDroid 가 가져올 매크로. 문자와 카톡 알림 가운데 카드 알림만 골라 보내고, 저장됐다는 답이 올 때까지 5분마다 다시 보냄 */
function macro(url, key) {
  const id = () => -(crypto.getRandomValues(new Uint32Array(1))[0] * 1e5 + crypto.getRandomValues(new Uint16Array(1))[0] + 1);
  const it = (cls, o, cons, or) => Object.assign({}, o, { disableLogging: false, m_SIGUID: id(), m_classType: cls, m_constraintList: cons || [], m_isDisabled: false, m_isOrCondition: !!or });
  const V = (name, val) => ({ dictionary: { entries: [], isArray: false, variableType: 4, type: 'Dictionary' }, isActionBlockWorkingVar: false, isLocal: true, isLocalVar: true, isSecure: false, m_booleanValue: false, m_decimalValue: 0, m_intValue: 0, m_name: name, m_stringValue: val || '', m_type: 2, supportsInput: false, supportsOutput: true });
  const set = (name, val) => it('SetVariableAction', { booleanDictionaryKeys: { keys: [] }, dictionaryKeys: { keys: [] }, dictionaryOrArrayType: -1, m_booleanInvert: false, m_darkMode: -1, m_doubleRandom: false, m_doubleRandomMax: 0, m_doubleRandomMin: 0, m_falseLabel: 'False', m_intExpression: false, m_intRandom: false, m_intRandomMax: 0, m_intRandomMin: 0, m_intValueDecrement: false, m_intValueIncrement: false, m_newBooleanValue: false, m_newDoubleValue: 0, m_newIntValue: 0, m_newStringValue: val, m_trueLabel: 'True', m_userPrompt: false, m_userPromptEmptyAtStart: false, m_userPromptPassword: false, m_userPromptShowCancel: true, m_userPromptStopAfterCancel: true, m_variable: V(name) });
  const has = (name, s, yes) => it('MacroDroidVariableConstraint', { enableRegex: false, m_variable: V(name), m_stringValue: s, m_stringComparisonType: yes === false ? 2 : 1, m_stringEqual: true, m_intValue: 0, m_doubleValue: 0, m_booleanValue: false });
  const IF = (cons, or) => it('IfConditionAction', { childrenCollapsed: false, dontLogIfConditionIsFalse: true }, cons, or), END = () => it('EndIfAction', {});
  const wait = () => has('rsp', 'GAGYEBU', false);
  const http = it('HttpRequestAction', { requestConfig: { allowAnyCertificate: false, basicAuthEnabled: false, basicAuthPassword: '', basicAuthUsername: '', blockNextAction: true, contentBodyFileDisplayName: '', contentBodyFileUri: '', contentBodySource: 0, contentBodyText: packet(key, '{lv=app}', '{lv=when}', '{lv=ttl}', '{lv=txt}', '{lv=big}'), contentType: 'text/plain', followRedirects: true, headerParams: [], queryParams: [], requestTimeOutSeconds: 60, requestType: 1, responseVariableName: 'rsp', saveResponseFileName: '', saveResponseFolderPathDisplayName: '', saveResponseFolderPathUri: '', saveResponseType: 1, saveReturnCodeToVariable: false, saveReturnHeadersToVariable: false, urlToOpen: url } });
  const acts = [set('app', '{not_app_package}'), set('when', '{not_timestamp}'), set('ttl', '{not_title}'), set('txt', '{notification}'), set('big', '{not_text_big}'), set('all', '{not_title} {notification} {not_text_big}'), set('rsp', 'WAIT'),
    IF([has('all', '승인'), has('all', '취소'), has('all', '자동결제')], true),
    IF(['인증번호', '인증 번호', '인증코드', '비밀번호', '보안코드', 'OTP'].map(x => has('all', x, false))),
    IF([has('ttl', '카드'), has('ttl', 'KB국민'), has('app', 'kakao', false)], true),
    IF(['삼성', 'KB', '국민', '우리'].map(x => has('all', x)), true),
    it('LoopAction', { m_fixedOptionCount: 300, m_option: 0 }), IF([wait()]), http, IF([wait()]), it('PauseAction', { m_delayInMilliSeconds: 0, m_delayInSeconds: 300, m_useAlarm: true, unitForVariables: 0 }), END(), END(), it('EndLoopAction', {}),
    END(), END(), END(), END()];
  const trig = it('NotificationTrigger', { enableRegex: false, ignoreCase: true, m_applicationNameList: ['메시지', 'Messages', '카카오톡'], m_exactMatch: false, m_excludeApps: false, m_excludes: false, m_ignoreOngoing: true, m_option: 0, m_packageNameList: ['com.samsung.android.messaging', 'com.google.android.apps.messaging', 'com.kakao.talk'], m_soundOption: 0, m_supressMultiples: false, m_textContent: '', matchOptionMessage: 0, matchOptionTitle: 0, messageContent: '', separateTitleAndMessage: true, titleContent: '' });
  return { globalVariables: [], macro: { disabledTimestamp: 0, exportedActionBlocks: [], forceEvenIfNotEnabledTimestamp: 0, isActionBlock: false, isBeingImported: false, isClonedInstance: false, isExtra: false, isFavourite: false, lastEditedTimestamp: Date.now(), localVariables: ['app', 'when', 'ttl', 'txt', 'big', 'all', 'rsp'].map(n => V(n)), m_GUID: id(), m_actionList: acts, m_category: '가계부', m_constraintList: [], m_description: '카드 승인과 취소 알림만 가계부로 보냅니다. 인증번호와 대화는 보내지 않습니다.', m_descriptionOpen: false, m_enabled: true, m_excludeLog: false, m_headingColor: 0, m_isOrCondition: false, m_name: '가계부 카드 알림', m_triggerList: [trig] }, macroExportVersion: 1 };
}

/* ---------- 폰 알림 ---------- */
async function pushToggle() {
  if (S.push) { await Store.pushOff(S.push).catch(() => {}); S.push = ''; saveS(); paint(); toast('이 폰에는 알림을 보내지 않습니다'); return; }
  if (!('Notification' in window) || !('serviceWorker' in navigator)) { toast('이 브라우저에서는 폰 알림을 쓸 수 없습니다', 'err'); return; }
  if (!await ask('<h2 class="one">한도와 잔액 알림</h2><p>항목 한도의 80%와 100%에 닿을 때, 카드 출금 3일 전부터 통장이 모자랄 때 이 폰에 알립니다.</p>', [{ label: '다음에', val: 0 }, { label: '켜기', val: 1, cls: 'pri' }])) return;
  if (await Notification.requestPermission() !== 'granted') { toast('폰 설정에서 이 앱의 알림을 허용해 주세요', 'err'); return; }
  try { S.push = await Store.pushOn(await navigator.serviceWorker.ready); saveS(); paint(); toast('이 폰에 알림을 보냅니다'); } catch (e) { toast('알림을 켜지 못했습니다. 화면을 사진으로 보내 주세요 (' + (e.code || e.message || '') + ')', 'err'); }
}
