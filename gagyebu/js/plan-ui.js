'use strict';
/* '예정' 화면: 현금 흐름, 카드값, 할부, 받을 돈. 수입·고정비·카드·할부·잔액 적기 */
const PU = { seg: 'flow', all: false };
const SHIFT = [['next', '다음 평일'], ['prev', '앞 평일'], ['', '그대로']];
const shiftName = s => (s === 'next' ? '쉬는 날이면 다음 평일' : s === 'prev' ? '쉬는 날이면 앞 평일' : '');
const dayName = d => (d === 31 ? '말일' : `${d}일`);
const mdLabel = d => `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`;
const mdw = d => `${mdLabel(d)} ${'일월화수목금토'[toDate(d).getDay()]}요일`;
const moFull = m => (m ? `${m.slice(0, 4) === today().slice(0, 4) ? '' : m.slice(0, 4) + '년 '}${+m.slice(5)}월` : '');
const payName = k => (k === 'bank' ? '통장' : k === 'card' ? '카드 미정' : payOf(k).name);
const line = (a, b, sub, cls) => `<div class="ln ${cls || ''}"><span class="one">${esc(a)}</span><b class="num">${b}</b>${sub ? `<i>${esc(sub)}</i>` : ''}</div>`;
const balNow = () => { const p = Store.st.plan.get('bal'); return p && !p.deleted ? p.v : null; };
const rowBtn = (attr, name, sub, amt, side, cls) => `<button class="tx ${cls || ''}" ${attr}><div class="m"><b class="one">${esc(name)}</b><span class="one">${esc(sub)}</span></div><div class="a num"><b>${amt}</b>${side ? `<span>${esc(side)}</span>` : ''}</div></button>`;

function planView() {
  const st = Store.st;
  if (st.planState === 'denied') return `<div class="top"><h1>예정</h1></div><div class="empty"><p>예정 화면을 쓰려면 Firebase 규칙을 한 번 다시 게시해야 합니다. Firebase를 만드신 분이 한 번만 하시면 됩니다.</p><a class="btn pri" href="setup.html#rules">규칙 다시 게시하기</a><button class="btn" data-act="replan">다시 확인</button></div>`;
  if (st.planState === 'error') return `<div class="top"><h1>예정</h1></div><div class="empty"><p>예정을 불러오지 못했습니다.</p><button class="btn" data-act="replan">다시 확인</button></div>`;
  if (st.planState !== 'ready') return `<div class="top"><h1>예정</h1></div><p class="dim">불러오는 중입니다</p>`;
  const c = Store.ctx(), segs = [['flow', '현금 흐름'], ['card', '카드값'], ['inst', '할부'], ['recv', '받을 돈']];
  return `<div class="seg" role="tablist">${segs.map(([k, t]) => `<button role="tab" data-seg="${k}" class="${PU.seg === k ? 'on' : ''}" aria-selected="${PU.seg === k}">${t}</button>`).join('')}</div>` + { flow: flowView, card: cardView, inst: instView, recv: recvView }[PU.seg](c);
}
const hero = (lab, n, cls, l, r) => `<section class="hero ${cls || ''}"><span class="lab">${lab}</span><strong class="big num lv">${n < 0 ? '-' : ''}${Math.abs(Math.round(n)).toLocaleString('ko-KR')}<small>원</small></strong>${l || r ? `<div class="sub num"><span>${l || ''}</span><span>${r || ''}</span></div>` : ''}</section>`;

/* ---------- 현금 흐름 ---------- */
function flowView(c) {
  const bal = balNow(), noPlan = !c.plan.some(p => !p.deleted && (p.type === 'inc' || p.type === 'fix'));
  const need = noPlan ? `<div class="empty"><p>수입과 고정비를 넣으면 앞으로의 잔액이 나옵니다.</p><button class="btn pri" data-act="import">설정 파일 불러오기</button><button class="btn" data-tab="set">직접 넣기</button></div>` : '';
  if (!bal) return `<div class="empty"><p>지금 통장 잔액을 적으면, 들어올 돈과 나갈 돈을 날짜순으로 더하고 빼서 보여 드립니다.</p><button class="btn pri" data-act="balance">통장 잔액 적기</button></div>${need}`;
  const mode = S.flowMode || 'limit', f = flow(c, bal, { mode, unsure: !!S.flowUnsure }), old = diffDay(bal.date, c.today);
  const worst = f.worst.date === bal.date ? '오늘' : mdLabel(f.worst.date);
  let h = f.neg ? hero(f.neg.date <= c.today ? '지금 모자라는 돈' : `${mdLabel(f.neg.date)}부터 모자라는 돈`, -f.neg.amount, 'over', f.worst.amount < f.neg.amount ? `가장 모자랄 때 ${won(-f.worst.amount)}` : '', f.worst.amount < f.neg.amount ? worst : '')
    : hero(`${+f.until.slice(5, 7)}월까지 가장 적을 때 잔액`, f.worst.amount, '', f.worst.date === bal.date ? '지금이 가장 적습니다' : mdw(f.worst.date), '');
  h += `<div class="menu"><button data-act="balance">${ic('landmark')}<b class="one">통장 잔액</b><span class="num ${old > 7 ? 'warn-t' : ''}">${won(bal.amount)}</span></button></div><p class="dim pad">${mdLabel(bal.date)}에 적은 잔액입니다.${old > 7 ? ' 지금 잔액으로 다시 적어 주세요.' : ''}</p>`;
  h += `<div class="pick half"><button data-mode="limit" class="${mode === 'limit' ? 'on' : ''}" aria-pressed="${mode === 'limit'}">한도까지 쓸 때</button><button data-mode="now" class="${mode === 'now' ? 'on' : ''}" aria-pressed="${mode === 'now'}">지금까지 쓴 만큼</button></div>`;
  if (c.plan.some(p => p.type === 'inc' && !p.deleted && !p.v.sure)) h += sw('flowUnsure', S.flowUnsure, '미확정 수입도 넣기');
  const SUB = { inc: '수입', fix: '통장 고정비', recv: '받을 돈', prepay: '할부 선결제', nocard: '카드를 정해 주세요', left: '남은 한도', tx: '적은 내역' };
  for (const d of f.days) {
    h += `<div class="day"><span>${mdw(d.date)}</span><span class="num ${d.end < 0 ? 'err-t' : ''}">잔액 ${won(d.end)}</span></div>`;
    h += d.items.map(e => rowBtn(`data-ev="${esc(e.key)}"`, e.name, e.late ? `${mdLabel(e.late)} 예정, 아직` : e.kind === 'bill' ? (e.sure ? '확정' : '예상') : e.unsure ? '미확정 수입' : SUB[e.kind], `${e.amount > 0 ? '+' : '-'}${won(Math.abs(e.amount))}`, '', e.amount > 0 ? 'plus' : '')).join('');
  }
  return h + need + (f.days.length ? `<p class="dim pad">${moFull(monthOf(f.until))} 말까지입니다. 현금과 송금은 적은 날 통장에서 나간 것으로 봅니다.</p>` : '');
}
function openEvent(key) {
  const c = Store.ctx(), m = monthOf(c.today);
  const e = events(c, addMonth(m, -2), addMonth(m, 3), { mode: 'limit', unsure: true }).find(x => x.key === key);
  if (key.startsWith('tx-')) form(key.slice(3));
  else if (!e) return;
  else if (e.kind === 'bill') billSheet(e.k, e.m);
  else if (e.kind === 'inc' || e.kind === 'fix') monthSheet(e.id, e.m);
  else if (e.kind === 'recv') recvSheet(key);
  else if (e.kind === 'prepay') editInst(e.id);
  else if (e.kind === 'nocard') listSheet('fix');
  else limitSheet();
}
/* 통장 잔액 */
function balanceSheet() {
  const c = Store.ctx(), old = balNow(), D = today(), near = around(c, D), was = k => (old ? (old.done && old.done[k] ? true : old.open && old.open[k] ? false : null) : null);
  sheet('통장 잔액', `<label class="field"><span>지금 통장에 있는 돈</span><div class="amt"><input class="input num" id="bAmt" inputmode="numeric" autocomplete="off" placeholder="0" value="${old ? comma(old.amount) : ''}"><i>원</i></div></label>
    ${near.length ? `<div><p class="dim">이미 통장에 들어왔거나 나간 것을 켜 주세요.</p>${near.map(e => sw('n:' + e.key, was(e.key) != null ? was(e.key) : e.date < D, esc(e.name), `${mdLabel(e.date)} · ${e.amount > 0 ? '+' : '-'}${won(Math.abs(e.amount))}`)).join('')}</div>` : ''}
    <button class="btn lg wide pri" data-ok>저장</button>`, (box, h) => {
    const a = $('#bAmt', box); a.oninput = () => { a.value = comma(num(a.value)) || (a.value ? '0' : ''); }; setTimeout(() => { a.focus(); a.select(); }, 60);
    $('[data-ok]', box).onclick = () => {
      if (a.value === '') { toast('잔액을 적어 주세요', 'err'); return; }
      const open = {}, done = {}; $$('[data-k]', box).forEach(i => { const k = i.dataset.k.slice(2), e = near.find(x => x.key === k); if (i.checked) { if (e.date === D) done[k] = true; } else if (e.date < D) open[k] = true; });
      Store.savePlan('bal', 'bal', { amount: num(a.value), date: D, c: Date.now(), open, done }); h.close(); toast('잔액을 저장했습니다');
    };
  });
}

/* ---------- 카드값 ---------- */
function cardView(c) {
  const m = monthOf(c.today), n = addMonth(m, 1), ins = instList(c), a = CARDS.map(k => bill(c, k.id, m, ins)), b = CARDS.map(k => bill(c, k.id, n, ins)), sum = x => x.reduce((s, y) => s + y.total, 0), nc = bill(c, '', m).total, nn = bill(c, '', n).total;
  const used = summary(c.tx, c.limits, m, c.today).used, ml = +m.slice(5), nl = +n.slice(5);
  let h = hero(`${ml}월에 낼 카드값`, sum(a) + nc, '', `${ml}월에 쓴 생활비 ${won(used)}`, '');
  h += `<p class="dim">${ml}월에 카드로 쓴 돈은 거의 ${nl}월 카드값으로 나갑니다.</p>`;
  const one = (x, t) => rowBtn(`data-bill="${x.k}:${x.m}"`, `${+x.m.slice(5)}월 ${t}`, `${mdw(x.date)}${x.date < c.today ? ' 나감' : ' 출금'}`, won(x.total), x.set ? (x.sure ? '확정' : '예상') : '계산한 금액');
  h += CARDS.map((k, i) => `<div class="sec"><h2>${k.name}</h2></div>${one(a[i], '낼 금액')}${one(b[i], '예상')}`).join('');
  if (nc || nn) h += `<div class="sec"><h2>카드 미정</h2></div>${rowBtn('data-act="fixes"', '카드를 정하지 않은 고정비', `${ml}월 ${won(nc)}`, won(nn), `${nl}월`)}`;
  return h + `<div class="day tot"><span>${nl}월 예상 합계</span><span class="num">${won(sum(b) + nn)}</span></div>`;
}
function billSheet(k, m) {
  const c = Store.ctx(), x = bill(c, k, m), u = usageOf(cardOf(c, k), m), p = planOf(c, `bill-${k}-${m}`), v = Object.assign({}, p && p.v); let sure = !!v.sure;
  const many = x.once.length > 6, part = (t, n, rows) => (n ? `<div>${line(t, won(n), '', 'head')}${rows}</div>` : '');
  sheet(`${payOf(k).name} ${moFull(m)} 카드값`, `<p class="dim">${mdLabel(u[0])}부터 ${mdLabel(u[1])}까지 쓴 돈이 ${mdw(x.date)}에 나갑니다.</p>
    ${part('일시불', x.parts.once, sortTx(x.once).slice(0, many ? 5 : 6).map(t => line(t.open ? t.shop || catName(t.cat) : '숨긴 내역', won(t.amount), mdLabel(t.date) + (t.proxy ? ' · 대신 결제' : ''))).join('') + (many ? `<p class="dim">그 밖에 ${x.once.length - 5}건</p>` : ''))}
    ${part('할부', x.parts.inst, x.inst.map(({ i, due }) => line(i.name, won(due.amount), `${due.n && i.months ? `${due.n} / ${i.months}회차` : i.last ? `${moFull(i.last)}에 끝남` : '회차 모름'}${due.fee ? ` · 수수료 ${won(due.fee)}` : ''}`)).join(''))}
    ${part('카드 고정비', x.parts.fix, x.fix.map(f => line(f.name, won(f.amount), `${+f.um.slice(5)}월분`)).join(''))}
    ${x.parts.discount ? line('할인', '-' + won(x.parts.discount), '', 'head') : ''}
    <div class="sum"><span>계산한 금액</span><span class="num">${won(x.calc)}</span></div>
    <label class="field"><span>카드사에 나온 금액 (적으면 이 금액을 씁니다)</span><div class="amt"><input class="input num" id="cAmt" inputmode="numeric" autocomplete="off" placeholder="없음" value="${x.set ? v.amount.toLocaleString('ko-KR') : ''}"><i>원</i></div></label>
    <div class="pick half"><button type="button" data-s="0">예상</button><button type="button" data-s="1">확정</button></div>
    <label class="field"><span>할인 (계산한 금액에서 뺍니다)</span><div class="amt sm"><input class="input num" id="cDis" inputmode="numeric" autocomplete="off" placeholder="0" value="${comma(v.discount || 0)}"><i>원</i></div></label>
    <div class="acts2">${p ? '<button class="btn lg keep" data-h>바뀐 기록</button>' : ''}<button class="btn lg wide pri" data-ok>저장</button></div>`, (box, h) => {
    const mark = () => $$('[data-s]', box).forEach(b => { const on = (b.dataset.s === '1') === sure; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('.pick', box).onclick = e => { const b = e.target.closest('[data-s]'); if (b) { sure = b.dataset.s === '1'; mark(); } }; mark();
    for (const i of ['#cAmt', '#cDis']) $(i, box).oninput = e => { const t = e.target; t.value = t.value.replace(/\D/g, '') ? num(t.value).toLocaleString('ko-KR') : ''; };
    if (p) $('[data-h]', box).onclick = () => showHistory('plan:' + p.id, '바뀐 기록');
    $('[data-ok]', box).onclick = () => {
      const a = $('#cAmt', box).value, d = num($('#cDis', box).value), n = { k, m }; if (a !== '') { n.amount = num(a); n.sure = sure; } if (d) n.discount = d;
      if (p || a !== '' || d) Store.savePlan(`bill-${k}-${m}`, 'bill', n); h.close(); toast('카드값을 저장했습니다');
    };
  });
}

/* ---------- 할부 ---------- */
function instView(c) {
  const l = instList(c).map(i => ({ i, s: instState(i, cardOf(c, i.pay), c.today) })), on = l.filter(x => !x.s.done), off = l.filter(x => x.s.done);
  const m = monthOf(c.today), mon = CARDS.reduce((a, k) => a + bill(c, k.id, m).parts.inst, 0), unk = on.filter(x => x.s.left == null).length;
  let h = on.length ? hero('남은 할부 원금', on.reduce((a, x) => a + (x.s.left || 0), 0), '', `${+m.slice(5)}월에 낼 할부 ${won(mon)}`, unk ? `모르는 것 ${unk}건 빼고` : '') : `<div class="empty"><p>진행 중인 할부가 없습니다.</p></div>`;
  const sub = ({ i, s }) => [payOf(i.pay).name, i.months ? (s.n ? `${s.n} / ${i.months}회차` : `모두 ${i.months}회`) : '', i.prepay ? `${mdLabel(i.prepay)} 선결제` : i.last ? `${moFull(i.last)}에 끝남` : ''].filter(Boolean).join(' · ');
  h += on.sort((a, b) => (a.i.last || '9').localeCompare(b.i.last || '9')).map(x => rowBtn(`data-inst="${x.i.id}"`, x.i.name, x.i.unknown ? '회차를 적어 주세요' : sub(x), `월 ${won(x.s.due ? x.s.due.amount : 0)}`, x.s.left == null ? '' : `남은 원금 ${won(x.s.left)}`, x.i.unknown ? 'need' : '')).join('');
  h += `<div class="pad"><button class="btn wide" data-inst="">${ic('plus')}진행 중인 할부 넣기</button></div><p class="dim">새로 산 할부는 입력 화면에서 적으면 여기에 저절로 나옵니다.</p>`;
  if (off.length) h += `<div class="sec"><h2>끝난 할부</h2></div>` + off.map(x => rowBtn(`data-inst="${x.i.id}"`, x.i.name, `${payOf(x.i.pay).name} · ${x.s.prepaid ? '선결제함' : `${moFull(x.i.last)}에 끝남`}`, won(x.i.principal || x.i.monthly * (x.i.months || 1)), '', 'off')).join('');
  return h;
}

/* ---------- 받을 돈 ---------- */
function recvView(c) {
  const l = receivables(c), wait = l.filter(r => !r.got), got = l.filter(r => r.got).reverse(), late = wait.filter(r => r.due && r.due < c.today).length;
  const name = r => r.name + (r.m ? ` ${+r.m.slice(5)}월분` : '');
  let h = wait.length ? hero('아직 받을 돈', wait.reduce((a, r) => a + r.amount, 0), '', `${wait.length}건`, late ? `받을 날이 지난 것 ${late}건` : '') : `<div class="empty"><p>받을 돈이 없습니다. 입력할 때 ‘대신 결제’를 켜면 여기에 모입니다.</p></div>`;
  h += wait.map(r => `<div class="rv">${rowBtn(`data-recv="${esc(r.key)}"`, name(r), r.due ? `${mdLabel(r.due)}에 받기로 함` : `${mdLabel(r.date)}에 대신 결제`, won(r.amount), r.due && r.due < c.today ? '날짜 지남' : '')}<button class="btn sm" data-got="${esc(r.key)}">받음</button></div>`).join('');
  h += `<div class="pad"><button class="btn wide" data-act="recvs">${ic('plus')}매달 받을 돈 정하기</button></div>`;
  if (got.length) h += `<div class="sec"><h2>받은 돈</h2></div>` + got.slice(0, PU.all ? 999 : 5).map(r => rowBtn(`data-recv="${esc(r.key)}"`, name(r), `${mdLabel(r.got)}에 받음`, won(r.amount), '', 'off')).join('') + (got.length > 5 && !PU.all ? '<button class="btn sm quiet" data-act="recvall">모두 보기</button>' : '');
  return h;
}
function setGot(key, date) {
  const c = Store.ctx(), r = receivables(c, addMonth(monthOf(c.today), 3)).find(x => x.key === key); if (!r) return;
  if (r.tx) { const p = Store.st.plan.get(key); Store.savePlan(key, 'recv', Object.assign({ tx: r.tx }, p && p.v, { got: date })); }
  else { const v = JSON.parse(JSON.stringify(Store.st.plan.get(r.id).v)); v.got = v.got || {}; if (date) v.got[r.m] = date; else delete v.got[r.m]; Store.savePlan(r.id, 'recv', v); }
}
function gotIt(key) { setGot(key, today()); toast('받은 것으로 적었습니다', '', { label: '되돌리기', fn: () => setGot(key, '') }); }
function recvSheet(key) {
  const c = Store.ctx(), r = receivables(c, addMonth(monthOf(c.today), 3)).find(x => x.key === key); if (!r) return;
  sheet(r.name + (r.m ? ` ${+r.m.slice(5)}월분` : ''), `${line('금액', won(r.amount))}${r.tx ? line('대신 결제한 날', mdLabel(r.date)) : ''}
    ${r.tx ? `<label class="field"><span>받을 날 (적으면 현금 흐름에 넣습니다)</span><input class="input" type="date" id="rDue" value="${r.due}"></label>` : line('받을 날', mdLabel(r.due))}
    <label class="field"><span>받은 날 (아직이면 비워 둡니다)</span><input class="input" type="date" id="rGot" value="${r.got}"></label>
    <div class="acts2"><button class="btn lg keep" data-more>${r.tx ? '내역 보기' : '매달 내용'}</button><button class="btn lg wide pri" data-ok>저장</button></div>`, (box, h) => {
    $('[data-more]', box).onclick = () => { h.close(); if (r.tx) form(r.tx); else editor('recv', r.id); };
    $('[data-ok]', box).onclick = () => {
      const g = $('#rGot', box).value; if (r.tx) { const p = Store.st.plan.get(key), due = $('#rDue', box).value; if (p || due || g) Store.savePlan(key, 'recv', { tx: r.tx, due, got: g }); } else setGot(key, g);
      h.close(); toast('저장했습니다');
    };
  });
}

/* ---------- 목록과 적기: 수입, 고정비, 카드, 매달 받을 돈 ---------- */
const KIND = { inc: '수입', fix: '고정비', recv: '매달 받을 돈', shop: '가게 분류' };
function live(h, html) { const r = () => { if (h.box.isConnected) $('.sheet-b', h.box).innerHTML = html(); }; Store.on(r); }
function listSheet(type) {
  const html = () => {
    const c = Store.ctx(), m = monthOf(c.today), l = ofType(c, type).filter(p => !p.v.tx), ended = p => p.v.to && p.v.to < m;
    const FL = { review: '해지 검토', cancel: '해지 예정' };
    const row = p => { const x = monthly(Object.assign({}, p.v), m), v = p.v; return rowBtn(`data-ed="${p.id}"`, v.name, [v.from && v.from === v.to ? `${moFull(v.from)} 한 번` : v.day ? `매달 ${dayName(v.day)}` : '날짜 모름', v.from !== v.to && v.to ? `${moFull(v.to)}까지` : '', v.save ? '비상금' : ''].filter(Boolean).join(' · '), won(x ? x.amount : v.amount), [FL[v.flag] || '', type === 'inc' && !v.sure ? '미확정' : '', v.over && v.over[m] ? '이 달만 다름' : ''].filter(Boolean).join(' · '), ended(p) ? 'off' : ''); };
    const by = a => a.sort((x, y) => (x.v.day || 32) - (y.v.day || 32)).map(row).join(''), on = l.filter(p => !ended(p)), off = l.filter(ended), sum = a => a.reduce((s, p) => { const x = monthly(p.v, m); return s + (x ? x.amount : 0); }, 0);
    let h = '';
    if (type === 'fix') for (const k of ['bank', 'kb', 'samsung', 'woori', 'card']) { const g = on.filter(p => p.v.pay === k); if (g.length) h += `<div><div class="day"><span>${payName(k)}</span><span class="num">${+m.slice(5)}월 ${won(sum(g))}</span></div>${by(g)}</div>`; }
    else if (on.length) h += `<div><div class="day"><span>${on.length}건</span><span class="num">${+m.slice(5)}월 ${won(sum(on))}</span></div>${by(on)}</div>`;
    if (off.length) h += `<div><div class="day"><span>끝난 것</span></div>${by(off)}</div>`;
    return (h || `<p class="dim">아직 넣은 ${KIND[type]}${type === 'inc' ? '이' : type === 'fix' ? '가' : '이'} 없습니다.</p>`) + `<button class="btn lg wide pri" data-ed="">${ic('plus')}${type === 'recv' ? '받을 돈' : KIND[type]} 더하기</button>`;
  };
  const h = sheet(KIND[type], html()); live(h, html);
  h.box.addEventListener('click', e => { const b = e.target.closest('[data-ed]'); if (b) editor(type, b.dataset.ed); });
}
/* 칸 만들기 */
const dayOpts = (v, none) => (none ? `<option value="0">${none}</option>` : '') + Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${v === i + 1 ? 'selected' : ''}>${dayName(i + 1)}</option>`).join('');
const fAmt = (id, t, v, ph) => `<label class="field"><span>${t}</span><div class="amt sm"><input class="input num" id="${id}" data-won inputmode="numeric" autocomplete="off" placeholder="${ph || '0'}" value="${comma(v || 0)}"><i>원</i></div></label>`;
const fTxt = (id, t, v) => `<label class="field"><span>${t}</span><input class="input" id="${id}" maxlength="30" autocomplete="off" value="${esc(v || '')}"></label>`;
const fMon = (id, t, v) => `<label class="field" data-box="${id}"><span>${t}</span><input class="input" type="month" id="${id}" value="${v || ''}"></label>`;
const pickBox = (g, t, arr) => `<div class="field" data-box="${g}"><span>${t}</span><div class="pick" data-g="${g}">${arr.map(([k, n]) => `<button type="button" data-v="${k}">${n}</button>`).join('')}</div></div>`;
function wire(box, v, after) {
  const marks = () => { $$('.pick[data-g]', box).forEach(g => $$('button', g).forEach(b => { const on = b.dataset.v === String(v[g.dataset.g] == null ? '' : v[g.dataset.g]); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); })); if (after) after(); };
  box.addEventListener('click', e => { const b = e.target.closest('.pick[data-g] button'); if (b) { v[b.parentNode.dataset.g] = b.dataset.v; marks(); } });
  $$('[data-won]', box).forEach(i => { i.oninput = () => { i.value = comma(num(i.value)); if (after) after(); }; });
  $$('[data-k]', box).forEach(i => { i.onchange = () => { v[i.dataset.k] = i.checked; marks(); }; });
  marks(); return marks;
}
const okMon = s => /^20\d\d-(0[1-9]|1[0-2])$/.test(s);
const footer = (old, more) => `<div class="foot">${old ? '<button class="btn lg danger keep" data-del>지우기</button>' : ''}<button class="btn lg wide pri" data-ok>저장</button></div>`;
function delWithUndo(id) { Store.delPlan(id, true); toast('휴지통으로 옮겼습니다', '', { label: '되돌리기', fn: () => Store.delPlan(id, false) }); }

function editor(type, id) {
  const p = id ? Store.st.plan.get(id) : null, now = monthOf(today()), insts = instList(Store.ctx());
  const v = p ? JSON.parse(JSON.stringify(p.v)) : { name: '', amount: 0, day: 25, shift: type === 'inc' ? 'prev' : 'next', from: now, to: '', sure: true, pay: 'bank', flag: '' };
  v.once = !!(v.from && v.from === v.to); if (v.shift == null) v.shift = ''; if (v.flag == null) v.flag = '';
  sheet(p ? `${KIND[type]} 고치기` : `${type === 'recv' ? '매달 받을 돈' : KIND[type]} 더하기`, `${fTxt('eName', '이름', v.name)}${fAmt('eAmt', type === 'fix' ? '금액 (달마다 바뀌면 보통 금액)' : '금액', v.amount)}
    ${type === 'fix' ? pickBox('pay', '나가는 곳', [['bank', '통장'], ['kb', 'KB'], ['samsung', '삼성'], ['woori', '우리'], ['card', '카드 미정']]) : ''}
    <label class="field"><span>날짜</span><select class="input" id="eDay">${dayOpts(v.day, type === 'fix' ? '모름' : '')}</select></label>
    ${pickBox('shift', '쉬는 날이면', SHIFT)}
    ${sw('once', v.once, '한 번만', '매달 되풀이하지 않습니다')}
    <div class="two">${fMon('eFrom', '시작하는 달', v.from)}${fMon('eTo', '끝나는 달 (없으면 비움)', v.to)}</div>
    ${type === 'inc' ? sw('sure', v.sure, '확정된 수입', '끄면 예상 잔액에 넣지 않습니다') : ''}
    ${type === 'fix' ? pickBox('flag', '계속 쓸지', [['', '계속'], ['review', '해지 검토'], ['cancel', '해지 예정']]) + `<div data-box="save">${sw('save', v.save, '비상금으로 모으는 돈', '항목을 비상금으로 적으면 여기서 빠집니다')}</div>` : ''}
    ${type === 'recv' ? `<label class="field"><span>이어진 할부 (할부가 끝나면 함께 끝남)</span><select class="input" id="eInst"><option value="">없음</option>${insts.filter(i => !i.tx).map(i => `<option value="${i.id}" ${i.id === v.inst ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</select></label>` : ''}
    ${p ? `<div class="acts2"><button class="btn wide" data-mon>${ic('pencil')}이 달만 고치기</button><button class="btn wide" data-hist>${ic('history')}바뀐 기록</button></div>` : ''}${footer(p)}`, (box, h) => {
    wire(box, v, () => { if (type === 'fix') { const bank = v.pay === 'bank'; $('[data-box=shift]', box).hidden = !bank; $('[data-box=save]', box).hidden = !bank; } $('[data-box=eTo]', box).hidden = v.once; $('[data-box=eFrom] span', box).textContent = v.once ? '오가는 달' : '시작하는 달'; });
    if (p) { $('[data-del]', box).onclick = () => { h.close(); delWithUndo(id); }; $('[data-hist]', box).onclick = () => showHistory('plan:' + id, '바뀐 기록'); $('[data-mon]', box).onclick = () => { h.close(); monthSheet(id, now); }; }
    $('[data-ok]', box).onclick = () => {
      const n = { name: $('#eName', box).value.trim(), amount: num($('#eAmt', box).value), day: +$('#eDay', box).value, from: $('#eFrom', box).value, to: v.once ? $('#eFrom', box).value : $('#eTo', box).value };
      if (!n.name) { toast('이름을 적어 주세요', 'err'); return; } if (!n.amount) { toast('금액을 적어 주세요', 'err'); return; }
      if (!okMon(n.from) || (n.to && !okMon(n.to))) { toast('달을 2027-01처럼 적어 주세요', 'err'); return; } if (n.to && n.to < n.from) { toast('끝나는 달이 시작하는 달보다 앞입니다', 'err'); return; }
      if (type === 'fix' && v.pay === 'bank' && !n.day) { toast('통장에서 나가는 날짜를 골라 주세요', 'err'); return; }
      n.shift = type === 'fix' && v.pay !== 'bank' ? '' : v.shift; if (type === 'inc') n.sure = !!v.sure; if (type === 'fix') { n.pay = v.pay; n.flag = v.flag; n.save = v.pay === 'bank' && !!v.save; } if (type === 'recv') { n.inst = $('#eInst', box).value; n.got = v.got || {}; }
      if (v.over) n.over = v.over; Store.savePlan(id, type, n); h.close(); toast('저장했습니다');
    };
  }, true);
}
/* 이 달만 다른 금액이나 날짜 */
function monthSheet(id, m) {
  const p = Store.st.plan.get(id); if (!p) return; const now = monthOf(today()), v = { m }, ms = [0, 1, 2].map(i => addMonth(now, i)); if (!ms.includes(m)) ms.unshift(m);
  sheet(p.v.name, `${pickBox('m', '어느 달', ms.map(x => [x, moFull(x)]))}${fAmt('mAmt', '이 달 금액 (없으면 0원)', 0)}<label class="field"><span>이 달 날짜</span><input class="input" type="date" id="mDay"></label>
    <div class="acts2"><button class="btn lg keep" data-all>매달 내용 고치기</button><button class="btn lg wide pri" data-ok>저장</button></div>`, (box, h) => {
    let cur = null; const base = x => monthly(Object.assign({}, p.v, { over: null }), x);
    const fill = () => { if (cur === v.m) return; cur = v.m; const x = monthly(p.v, cur), o = (p.v.over || {})[cur], b = base(cur); $('#mAmt', box).value = (x ? x.amount : o && o.a === 0 ? 0 : b ? b.amount : 0).toLocaleString('ko-KR'); $('#mDay', box).value = x ? x.date : b ? b.date : ''; };
    wire(box, v, fill); $('[data-all]', box).onclick = () => { h.close(); editor(p.type, id); };
    $('#mAmt', box).oninput = e => { e.target.value = num(e.target.value).toLocaleString('ko-KR'); };
    $('[data-ok]', box).onclick = () => {
      const n = JSON.parse(JSON.stringify(p.v)), b = base(v.m), a = num($('#mAmt', box).value), d = $('#mDay', box).value, o = {};
      if (!b) { toast('이 달에는 오가는 돈이 없습니다', 'err'); return; }
      if (d && (d < addMonth(v.m, -1) + '-15' || d > addMonth(v.m, 1) + '-15')) { toast('날짜가 그 달과 너무 멉니다', 'err'); return; }
      if (a !== b.amount) o.a = a; if (d && d !== b.date) o.d = d; n.over = n.over || {}; if (o.a != null || o.d) n.over[v.m] = o; else delete n.over[v.m];
      Store.savePlan(id, p.type, n); h.close(); toast('이 달만 고쳤습니다');
    };
  });
}
function cardSheet() {
  const c = Store.ctx(), range = s => (s === 1 ? '전월 1일 ~ 전월 말일' : `전월 ${s}일 ~ 당월 ${s - 1}일`);
  sheet('카드 결제일', CARDS.map(k => { const x = cardOf(c, k.id); return `<div class="crd"><h3>${k.name}</h3><label class="field"><span>결제일</span><select class="input" data-pd="${k.id}">${dayOpts(x.payDay)}</select></label><label class="field"><span>사용 기간</span><select class="input" data-st="${k.id}">${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${x.start === i + 1 ? 'selected' : ''}>${range(i + 1)}</option>`).join('')}</select></label></div>`; }).join('') + '<p class="dim">사용 기간은 카드 명세서에 나와 있습니다.</p><button class="btn lg wide pri" data-ok>저장</button>', (box, h) => {
    $('[data-ok]', box).onclick = () => { CARDS.forEach(k => Store.savePlan('card-' + k.id, 'card', { payDay: +$(`[data-pd=${k.id}]`, box).value, start: +$(`[data-st=${k.id}]`, box).value })); h.close(); toast('카드 결제일을 저장했습니다'); };
  });
}
/* 할부. 내역에서 할부로 적은 것은 수수료율과 선결제만 더 적음 */
function editInst(id) {
  const c = Store.ctx(), now = monthOf(c.today), i = id ? instList(c).find(x => x.id === id) : null, p = id ? Store.st.plan.get(id) : null, tx = i && i.tx;
  const v = { pay: i ? i.pay : 'kb' }, first = i && i.first ? i.first : '', rate = (i && i.rate) || '';
  const fee = `<label class="field"><span>수수료율 (연 %, 무이자면 비움)</span><input class="input num" id="iRate" inputmode="decimal" autocomplete="off" value="${rate}"></label><label class="field"><span>신청한 날 (1회차 수수료 계산용)</span><input class="input" type="date" id="iFee" value="${(i && i.feeFrom) || ''}"></label>
    <label class="field"><span>선결제하는 날 (없으면 비움)</span><input class="input" type="date" id="iPre" value="${(i && i.prepay) || ''}"></label><p class="dim" id="iPreT"></p>`;
  sheet(i ? '할부 고치기' : '진행 중인 할부 넣기', (tx ? `${line(i.name, won(i.principal), `${payOf(i.pay).name} · ${i.months}개월 · ${moFull(i.first)}부터`)}` : `${fTxt('iName', '이름', i && i.name)}${pickBox('pay', '카드', CARDS.map(k => [k.id, k.name]))}
    <div class="two">${fAmt('iPrin', '나눈 원금 전체', i && i.principal, '모름')}<label class="field"><span>모두 몇 회</span><select class="input" id="iN"><option value="0">모름</option>${Array.from({ length: 35 }, (_, k) => `<option value="${k + 2}" ${i && i.months === k + 2 ? 'selected' : ''}>${k + 2}회</option>`).join('')}</select></label></div>
    ${fAmt('iMon', '한 달에 내는 돈 (비우면 원금을 나눔)', i && i.monthly, '원금 ÷ 회차')}
    <label class="field" data-box="iCur"><span>이번 달이 몇 회차</span><select class="input" id="iCur"></select></label>
    <div class="two">${fMon('iFirst', '1회차가 나가는 달', first)}${fMon('iLast', '끝나는 달', i && !i.months ? i.last : '')}</div>`) + fee
    + (p && !tx ? `<button class="btn" data-hist>${ic('history')}바뀐 기록</button>` : tx ? `<button class="btn" data-tx2>내역 보기</button>` : '') + footer(p && !tx), (box, h) => {
    const read = () => {
      const o = { rate: Math.min(100, parseFloat($('#iRate', box).value.replace(',', '.')) || 0), feeFrom: $('#iFee', box).value, prepay: $('#iPre', box).value }; if (tx) return Object.assign({ tx }, o);
      const n = +$('#iN', box).value; return Object.assign({ name: $('#iName', box).value.trim(), pay: v.pay, principal: num($('#iPrin', box).value), months: n, monthly: num($('#iMon', box).value), first: $('#iFirst', box).value, last: n ? '' : $('#iLast', box).value }, o);
    };
    const show = () => {
      const r = read(), x = instOf('x', tx ? Object.assign({}, i, { rate: r.rate, feeFrom: r.feeFrom, prepay: r.prepay, months: i.months }) : r);
      if (!tx) { const n = r.months, sel = $('#iCur', box), k = r.first && n ? diffMonth(r.first, now) + 1 : 0; $('[data-box=iCur]', box).hidden = !n; $('[data-box=iLast]', box).hidden = !!n; $('[data-box=iFirst]', box).hidden = !n; sel.innerHTML = `<option value="0">${k > n ? '끝남' : k < 1 && r.first ? '아직 시작 전' : '모름'}</option>` + Array.from({ length: n }, (_, j) => `<option value="${j + 1}" ${k === j + 1 ? 'selected' : ''}>${j + 1}회차</option>`).join(''); }
      const q = prepayOf(x, cardOf(c, x.pay)); $('#iPreT', box).textContent = q ? `${mdLabel(q.date)}에 ${won(q.amount)}을 내고 끝납니다${q.fee ? ` (수수료 ${won(q.fee)} 포함)` : ''}. 내기 전에 카드사에 그달 청구서가 확정됐는지 확인하세요.` : r.prepay ? '그날까지 낼 것이 남지 않거나 회차를 몰라서 계산하지 못합니다.' : '';
    };
    wire(box, v, show); box.addEventListener('change', e => { if (e.target.id === 'iCur') { const k = +e.target.value; $('#iFirst', box).value = k ? addMonth(now, 1 - k) : ''; } show(); });
    if ($('[data-hist]', box)) $('[data-hist]', box).onclick = () => showHistory('plan:' + id, '바뀐 기록'); if ($('[data-tx2]', box)) $('[data-tx2]', box).onclick = () => { h.close(); form(tx); };
    if ($('[data-del]', box)) $('[data-del]', box).onclick = () => { h.close(); delWithUndo(id); };
    $('[data-ok]', box).onclick = () => {
      const r = read(); if (!tx) { if (!r.name) { toast('이름을 적어 주세요', 'err'); return; } if (!r.monthly && !(r.principal && r.months)) { toast('한 달에 내는 돈을 적거나, 원금과 회차를 적어 주세요', 'err'); return; } if ((r.first && !okMon(r.first)) || (r.last && !okMon(r.last))) { toast('달을 2027-01처럼 적어 주세요', 'err'); return; } }
      Store.savePlan(id || null, 'inst', r); h.close(); toast('할부를 저장했습니다');
    };
  }, true);
}

/* ---------- 설정 파일 ---------- */
async function importPlan(list) {
  const T = ['inc', 'fix', 'card', 'bill', 'inst', 'recv'], good = list.every(x => x && T.includes(x.type) && /^[a-z0-9-]{2,50}$/.test(x.id) && x.v && typeof x.v === 'object');
  if (!good || !list.length) { toast('가계부 설정 파일이 아닙니다', 'err'); return; }
  if (Store.st.planState !== 'ready') { toast('먼저 예정 화면에서 규칙을 다시 게시해 주세요', 'err'); return; }
  const same = list.filter(x => Store.st.plan.has(x.id)).length, n = k => list.filter(x => x.type === k).length;
  const t = [['inc', '수입'], ['fix', '고정비'], ['inst', '할부'], ['recv', '매달 받을 돈'], ['card', '카드 결제일'], ['bill', '카드값']].filter(([k]) => n(k)).map(([k, s]) => `<li>${s} ${n(k)}건</li>`).join('');
  const r = await ask(`<h2 class="one">설정을 넣을까요?</h2><ul class="im">${t}</ul>${same ? `<p>이미 있는 ${same}건은 파일 내용으로 바뀝니다.</p>` : ''}`, [{ label: '취소', val: 0 }, { label: '넣기', val: 1, cls: 'pri' }]);
  if (!r) return; list.forEach(x => Store.savePlan(x.id, x.type, x.v)); UI.tab = 'plan'; PU.seg = 'flow'; paint(); toast(`${list.length}건을 넣었습니다`);
}

/* ---------- 홈에 보일 것 ---------- */
function planAlert(c) {
  if (Store.st.planState !== 'ready') return ''; const a = cardAlert(c, balNow()); if (!a) return '';
  const t = a.ask ? `${mdLabel(a.b.date)}에 ${payName(a.b.k)} 카드값 ${won(a.b.total)}이 나갑니다. 통장 잔액을 적어 주세요.` : `${mdLabel(a.date)}에 통장이 ${won(a.short)} 모자랍니다. ${payName(a.b.k)} 카드값이 나가기 전에 채워 주세요.`;
  return `<button class="alert act" ${a.ask ? 'data-act="balance"' : 'data-goseg="flow"'}>${ic('triangle-alert')}<span>${t}</span></button>`;
}
function reserveRow(c) {
  const r = Store.st.planState === 'ready' ? reserve(c) : null; if (!r) return '';
  return `<div class="sec"><h2>비상금</h2></div><div class="cat ${r.left < 0 ? 'over' : ''}"><div class="l1"><b class="one">모은 돈에서 남은 돈</b><span class="lv num">${won(r.left)}</span></div><div class="l2 num"><span>쓴 돈 ${won(r.used)}</span>${r.nextDate ? `<span>${mdLabel(r.nextDate)}에 ${won(r.next)}</span>` : ''}</div></div>`;
}
/* 바뀐 기록에서 쓰는 이름 */
const PL = { name: ['이름', x => x], cat: ['항목', catName], amount: ['금액', won], day: ['날짜', x => (x ? dayName(x) : '모름')], shift: ['쉬는 날', x => shiftName(x) || '그대로'], from: ['시작', moFull], to: ['끝', x => moFull(x) || '없음'], sure: ['확정', x => (x ? '확정' : '미확정')], pay: ['나가는 곳', payName], flag: ['표시', x => ({ review: '해지 검토', cancel: '해지 예정' }[x] || '계속')], save: ['비상금', x => (x ? '켬' : '끔')], discount: ['할인', x => won(x || 0)], principal: ['원금', won], months: ['회차', x => (x ? x + '회' : '모름')], monthly: ['한 달', won], first: ['1회차', x => moFull(x) || '모름'], last: ['끝나는 달', x => moFull(x) || '모름'], rate: ['수수료율', x => `${x || 0}%`], feeFrom: ['신청한 날', x => x || '없음'], prepay: ['선결제', x => x || '없음'], payDay: ['결제일', dayName], start: ['사용 기간', x => `${x}일부터`], due: ['받을 날', x => x || '없음'] };
function planDiff(a, b) {
  const o = []; for (const k in PL) { const x = a ? a[k] : undefined, y = b[k]; if (y === undefined && x === undefined) continue; if (!a) { if (y && ['name', 'amount', 'principal', 'monthly'].includes(k)) o.push(`${PL[k][0]} ${PL[k][1](y)}`); } else if (x !== y) o.push(`${PL[k][0]} ${x === undefined ? '없음' : PL[k][1](x)} → ${y === undefined ? '없음' : PL[k][1](y)}`); }
  if (a) { const A = a.over || {}, B = b.over || {}; for (const m of new Set(Object.keys(A).concat(Object.keys(B)))) if (JSON.stringify(A[m]) !== JSON.stringify(B[m])) o.push(`${moFull(m)}만 ${B[m] ? [B[m].a != null ? won(B[m].a) : '', B[m].d ? mdLabel(B[m].d) : ''].filter(Boolean).join(', ') : '원래대로'}`); if (typeof b.got === 'object') { const G = a.got || {}; for (const m in b.got) if (!G[m]) o.push(`${moFull(m)}분 받음`); for (const m in G) if (!b.got[m]) o.push(`${moFull(m)}분 받음 지움`); } }
  return o;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-seg],[data-goseg],[data-mode],[data-ev],[data-bill],[data-inst],[data-recv],[data-got]'); if (!t || t.closest('#layer')) return; const d = t.dataset;
  if (d.seg) { PU.seg = d.seg; scrollTo(0, 0); paint(); } else if (d.goseg) { UI.tab = 'plan'; PU.seg = d.goseg; scrollTo(0, 0); paint(); }
  else if (d.mode) { S.flowMode = d.mode; saveS(); paint(); } else if (d.ev) openEvent(d.ev); else if (d.bill) billSheet(...d.bill.split(':')); else if (d.inst != null) editInst(d.inst); else if (d.recv) recvSheet(d.recv); else if (d.got) gotIt(d.got);
});
