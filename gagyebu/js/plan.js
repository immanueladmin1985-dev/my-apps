'use strict';
/* 2단계 계산: 수입, 고정비, 카드값, 할부, 받을 돈, 현금 흐름 (화면과 저장소를 모르는 순수 함수). 시험: node gagyebu/tools/plan-test.js
   ctx = { tx: 내역, limits: 달마다 한도, plan: 설정 [{ id, type, v, deleted }], today: 'YYYY-MM-DD' } */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./calc.js'));

/* 공휴일과 대체공휴일 (한국천문연구원 달력자료, 2027-01-02 확인). 토·일요일에 겹친 날은 적지 않아도 됨. 해마다 더함 */
const HOLIDAYS = new Set(('2027-01-01 2027-02-08 2027-02-09 2027-03-01 2027-05-03 2027-05-05 2027-05-13 2027-07-19 2027-08-16 2027-09-14 2027-09-15 2027-09-16 2027-10-04 2027-10-11 2027-12-27 '
  + '2028-01-26 2028-01-27 2028-01-28 2028-03-01 2028-04-12 2028-05-01 2028-05-02 2028-05-05 2028-06-06 2028-07-17 2028-08-15 2028-10-02 2028-10-03 2028-10-04 2028-10-05 2028-10-09 2028-12-25').split(' '));
const CARDS = PAYS.filter(p => p.card);
const toDate = s => new Date(s + 'T12:00:00');
const addDay = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
const diffDay = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
const diffMonth = (a, b) => { const [y, m] = a.split('-').map(Number), [Y, M] = b.split('-').map(Number); return (Y - y) * 12 + M - m; };
const isOff = s => { const w = toDate(s).getDay(); return w === 0 || w === 6 || HOLIDAYS.has(s); };
function shiftDay(s, how) { if (how !== 'prev' && how !== 'next') return s; while (isOff(s)) s = addDay(s, how === 'prev' ? -1 : 1); return s; }
/* 31 은 그 달 말일 */
const dayIn = (m, day) => `${m}-${pad2(Math.min(day, daysIn(m)))}`;
const ofType = (ctx, type) => ctx.plan.filter(p => p.type === type && !p.deleted);
const planOf = (ctx, id) => { const p = ctx.plan.find(x => x.id === id); return p && !p.deleted ? p : null; };

/* ---------- 카드: 결제일과 사용 기간 ---------- */
/* start 1 = 전월 1일~말일, 2 = 전월 2일~당월 1일. 결제일보다 늦게 끝나는 기간이면 한 달 더 앞의 것 */
function cardOf(ctx, k) { const p = planOf(ctx, 'card-' + k), v = (p && p.v) || {}; return { id: k, payDay: v.payDay || 14, start: v.start || 1 }; }
const billLag = c => (c.start > 1 && c.start - 1 >= c.payDay ? 1 : 0);
function billMonthOf(c, date) { const d = +date.slice(8, 10); return addMonth(monthOf(date), (d >= c.start ? 1 : 0) + billLag(c)); }
const payDate = (c, m) => shiftDay(dayIn(m, c.payDay), 'next');
function usageOf(c, m) { const a = addMonth(m, -1 - billLag(c)); return c.start === 1 ? [a + '-01', dayIn(a, 31)] : [dayIn(a, c.start), addDay(dayIn(addMonth(a, 1), c.start), -1)]; }

/* ---------- 할부 ---------- */
/* 적어 둔 할부(plan)와 내역에서 할부로 산 것을 같은 모양으로 */
function instList(ctx) {
  const out = ofType(ctx, 'inst').filter(p => !p.v.tx).map(p => instOf(p.id, p.v));
  for (const t of ctx.tx) {
    if (t.deleted || !(t.inst > 1) || !payOf(t.pay).card) continue;
    const x = planOf(ctx, 'inst-' + t.id), e = (x && x.v) || {};
    out.push(instOf('inst-' + t.id, { name: t.open === false ? '숨긴 내역' : t.shop || catName(t.cat), pay: t.pay, principal: t.amount, months: t.inst, first: billMonthOf(cardOf(ctx, t.pay), t.date), rate: e.rate || 0, feeFrom: e.feeFrom || '', prepay: e.prepay || '', tx: t.id }));
  }
  return out;
}
function instOf(id, v) {
  const i = { id, name: v.name || '할부', pay: v.pay, principal: v.principal || 0, months: v.months || 0, monthly: v.monthly || 0, first: v.first || '', last: v.last || '', rate: v.rate || 0, feeFrom: v.feeFrom || '', prepay: v.prepay || '', tx: v.tx || '' };
  if (i.months && i.first) i.last = addMonth(i.first, i.months - 1); else if (i.months && i.last) i.first = addMonth(i.last, 1 - i.months);
  i.unknown = !i.last; // 회차도 끝나는 달도 모름
  return i;
}
/* 원금을 나눈 회차 금액. 나누어떨어지지 않는 몇 원은 1회차에 */
const share = (i, n) => { const b = Math.floor(i.principal / i.months); return n === 1 ? i.principal - b * (i.months - 1) : b; };
const leftAfter = (i, n) => (n <= 0 ? i.principal : i.principal - share(i, 1) - share(i, 2) * (n - 1));
/* 수수료 = 남은 원금 × 연이율 × 날짜 수 ÷ 365 (원 아래 버림) */
const feeOf = (left, rate, days) => Math.max(0, Math.floor(left * rate * days / 36500 + 1e-9));
const nominal = (c, m) => dayIn(m, c.payDay);
/* m 월에 청구되는 회차. 없으면 null */
function instDue(i, c, m) {
  if ((i.first && m < i.first) || (i.last && m > i.last)) return null;
  if (i.prepay && payDate(c, m) > i.prepay) return null;
  const n = i.first ? diffMonth(i.first, m) + 1 : 0;
  if (i.principal && i.months && n) {
    const before = leftAfter(i, n - 1), prin = i.monthly || share(i, n), from = n === 1 && i.feeFrom ? i.feeFrom : nominal(c, addMonth(m, -1));
    const fee = i.rate ? feeOf(before, i.rate, diffDay(from, nominal(c, m))) : 0;
    return { n, amount: prin + fee, prin, fee };
  }
  const a = i.monthly || (i.principal && i.months ? Math.round(i.principal / i.months) : 0);
  return { n, amount: a, prin: a, fee: 0 };
}
/* 오늘 기준: 지금 몇 회차인지, 남은 원금. 이번 달 출금일이 지나면 그 회차는 낸 것으로 봄 */
function instState(i, c, today) {
  const cur = monthOf(today), paidThis = payDate(c, cur) <= today, next = paidThis ? addMonth(cur, 1) : cur;
  if (i.prepay && i.prepay <= today) return { done: true, left: 0, n: 0, prepaid: true };
  if (i.last && next > i.last) return { done: true, left: 0, n: i.months };
  const start = i.first && i.first > next ? i.first : next, n = i.first ? diffMonth(i.first, start) + 1 : 0;
  let left = null;
  if (i.principal && i.months && n) left = leftAfter(i, n - 1); else if (i.last) left = (diffMonth(start, i.last) + 1) * i.monthly;
  return { done: false, left, n, next: start, due: instDue(i, c, start) };
}
/* 선결제하는 날 나가는 돈: 그날까지 낸 회차를 뺀 남은 원금 + 마지막 결제일부터 그날까지의 수수료 */
function prepayOf(i, c) {
  if (!i.prepay || !i.last) return null;
  let m = monthOf(i.prepay); if (payDate(c, m) > i.prepay) m = addMonth(m, -1); // m = 마지막으로 낸 달
  if (i.last <= m) return null;
  if (i.principal && i.months && i.first) {
    const n = Math.max(0, diffMonth(i.first, m) + 1), left = leftAfter(i, n), from = n ? nominal(c, m) : i.feeFrom || nominal(c, addMonth(i.first, -1));
    const fee = i.rate ? feeOf(left, i.rate, Math.max(0, diffDay(from, i.prepay))) : 0;
    return { date: i.prepay, prin: left, fee, amount: left + fee };
  }
  const a = (diffMonth(m, i.last) - (i.first && i.first > m ? diffMonth(m, i.first) - 1 : 0)) * i.monthly;
  return a > 0 ? { date: i.prepay, prin: a, fee: 0, amount: a } : null;
}

/* ---------- 매달 오가는 돈 ---------- */
/* 그 달의 금액과 날짜. over[m] = { a: 그 달만 다른 금액, d: 그 달만 다른 날 } */
function monthly(v, m, dflt) {
  if ((v.from && m < v.from) || (v.to && m > v.to)) return null;
  const o = (v.over && v.over[m]) || {}, amount = o.a != null ? o.a : v.amount;
  if (!amount) return null;
  return { amount, date: o.d || shiftDay(dayIn(m, v.day || dflt || 15), v.shift) };
}

/* ---------- 카드값 ---------- */
/* k 카드에서 m 월에 나가는 돈. k 가 '' 이면 카드를 정하지 않은 고정비 */
function bill(ctx, k, m, insts) {
  const c = k ? cardOf(ctx, k) : { payDay: 14, start: 1 }, p = k ? planOf(ctx, `bill-${k}-${m}`) : null, v = (p && p.v) || {};
  const once = !k ? [] : ctx.tx.filter(t => !t.deleted && t.pay === k && !(t.inst > 1) && billMonthOf(c, t.date) === m);
  const inst = !k ? [] : (insts || instList(ctx)).filter(i => i.pay === k).map(i => ({ i, due: instDue(i, c, m) })).filter(x => x.due);
  const fix = [];
  for (const f of ofType(ctx, 'fix')) {
    if (f.v.pay !== (k || 'card')) continue;
    for (const um of [addMonth(m, -2), addMonth(m, -1), m]) { const x = monthly(Object.assign({}, f.v, { shift: '' }), um); if (x && billMonthOf(c, x.date) === m) fix.push({ id: f.id, name: f.v.name, um, amount: x.amount }); }
  }
  const sum = (a, g) => a.reduce((s, x) => s + g(x), 0);
  const parts = { once: sum(once, t => t.amount), inst: sum(inst, x => x.due.amount), fix: sum(fix, x => x.amount), discount: v.discount || 0 };
  const calc = Math.max(0, parts.once + parts.inst + parts.fix - parts.discount), set = v.amount != null;
  return { k, m, date: k ? payDate(c, m) : '', once, inst, fix, parts, calc, total: set ? v.amount : calc, set, sure: set && !!v.sure };
}
const firstPay = (ctx, m) => CARDS.map(c => payDate(cardOf(ctx, c.id), m)).sort()[0];

/* ---------- 받을 돈 ---------- */
function receivables(ctx, until) {
  const out = [], insts = instList(ctx); until = until || monthOf(ctx.today);
  for (const t of ctx.tx) {
    if (!t.proxy || t.deleted) continue; const p = planOf(ctx, 'recv-' + t.id), v = (p && p.v) || {};
    out.push({ key: 'recv-' + t.id, tx: t.id, name: t.open === false ? '숨긴 내역' : t.shop || catName(t.cat), amount: t.amount, date: t.date, due: v.due || '', got: v.got || '' });
  }
  for (const r of ofType(ctx, 'recv')) {
    if (r.v.tx) continue; const i = r.v.inst ? insts.find(x => x.id === r.v.inst) : null;
    for (let m = r.v.from || monthOf(ctx.today); m <= until; m = addMonth(m, 1)) {
      if (i && ((i.last && m > i.last) || (i.first && m < i.first))) continue;
      const x = monthly(r.v, m); if (x) out.push({ key: `${r.id}:${m}`, id: r.id, m, name: r.v.name, amount: x.amount, date: x.date, due: x.date, got: (r.v.got && r.v.got[m]) || '' });
    }
  }
  return out.sort((a, b) => (a.due || a.date).localeCompare(b.due || b.date));
}

/* 비상금: 넣는 날이 지난 만큼 더하고, 항목이 비상금인 내역만큼 뺌 */
function reserve(ctx) {
  const list = ofType(ctx, 'fix').filter(f => f.v.save); if (!list.length) return null;
  let put = 0, nextDate = '', next = 0;
  for (const f of list) for (let m = f.v.from || monthOf(ctx.today), n = 0; n < 240; m = addMonth(m, 1), n++) {
    const x = monthly(f.v, m); if (x && x.date <= ctx.today) put += x.amount; else if (x) { if (!nextDate || x.date < nextDate) { nextDate = x.date; next = x.amount; } break; } else if (f.v.to && m > f.v.to) break;
  }
  const used = ctx.tx.filter(t => !t.deleted && t.cat === 'reserve').reduce((s, t) => s + t.amount, 0);
  return { put, used, left: put - used, nextDate, next };
}

/* ---------- 현금 흐름 ---------- */
/* 날짜순으로 들어오고 나갈 돈. o = { mode: 'limit' 남은 한도를 다 씀 | 'now' 지금까지 쓴 만큼만, unsure: 미확정 수입도 넣음 } */
function events(ctx, fromM, toM, o) {
  const out = [], insts = instList(ctx), add = (key, date, name, amount, kind, x) => { if (amount) out.push(Object.assign({ key, date, name, amount, kind }, x)); };
  for (let m = fromM; m <= toM; m = addMonth(m, 1)) {
    for (const p of ofType(ctx, 'inc')) { if (!p.v.sure && !o.unsure) continue; const x = monthly(p.v, m); if (x) add(`${p.id}:${m}`, x.date, p.v.name, x.amount, 'inc', { id: p.id, m, unsure: !p.v.sure }); }
    for (const p of ofType(ctx, 'fix')) { if (p.v.pay !== 'bank') continue; const x = monthly(p.v, m); if (x) add(`${p.id}:${m}`, x.date, p.v.name, -x.amount, 'fix', { id: p.id, m }); }
    for (const c of CARDS) { const b = bill(ctx, c.id, m, insts); add(`bill-${c.id}-${m}`, b.date, `${c.name} 카드값`, -b.total, 'bill', { k: c.id, m, sure: b.sure }); }
    const b = bill(ctx, '', m); add(`bill--${m}`, firstPay(ctx, m), '카드를 정하지 않은 고정비', -b.total, 'nocard', { m });
  }
  for (const r of receivables(ctx, toM)) if (r.due && !r.got) add(r.key, r.due, r.name, r.amount, 'recv', { rid: r.id || '', m: r.m });
  for (const i of insts) { const p = prepayOf(i, cardOf(ctx, i.pay)); if (p) add('pre-' + i.id, p.date, `${i.name} 선결제`, -p.amount, 'prepay', { id: i.id }); }
  if (o.mode !== 'now') for (let m = monthOf(ctx.today); addMonth(m, 1) <= toM; m = addMonth(m, 1)) { const s = summary(ctx.tx, ctx.limits, m, ctx.today); if (s.left > 0) add('left-' + m, firstPay(ctx, addMonth(m, 1)), `${+m.slice(5)}월에 더 쓸 생활비`, -s.left, 'left', { m }); }
  return out;
}
/* bal = { amount, date, c, open: { 이미 지났지만 아직인 것 }, done: { 그날 이미 끝난 것 } } */
function flow(ctx, bal, o) {
  const D = bal.date, toM = o.to || addMonth(monthOf(ctx.today), 2), end = dayIn(toM, 31), open = bal.open || {}, done = bal.done || {};
  const ev = events(ctx, addMonth(monthOf(D), -1), toM, o).filter(e => (e.date > D ? e.date <= end : e.date === D ? !done[e.key] : open[e.key])).map(e => (e.date < D ? Object.assign(e, { late: e.date, date: D }) : e));
  for (const t of ctx.tx) if (!t.deleted && !payOf(t.pay).card && (t.date > D || (t.date === D && t.c > bal.c)) && t.date <= end) ev.push({ key: 'tx-' + t.id, date: t.date, name: t.open === false ? '숨긴 내역' : t.shop || catName(t.cat), amount: -t.amount, kind: 'tx', tx: t.id });
  const by = {}; ev.forEach(e => { (by[e.date] = by[e.date] || []).push(e); });
  let cur = bal.amount, worst = { date: D, amount: cur }, neg = cur < 0 ? { date: D, amount: cur } : null; const days = [];
  for (const d of Object.keys(by).sort()) {
    const items = by[d].sort((a, b) => b.amount - a.amount); cur += items.reduce((s, e) => s + e.amount, 0);
    days.push({ date: d, items, end: cur }); if (cur < worst.amount) worst = { date: d, amount: cur }; if (!neg && cur < 0) neg = { date: d, amount: cur };
  }
  return { days, worst, neg, end: cur, until: end };
}
/* 잔액을 적을 때 물어볼 것: 최근 열흘과 오늘 오가기로 한 것 */
const around = (ctx, D) => events(ctx, addMonth(monthOf(D), -1), monthOf(D), { mode: 'now', unsure: true }).filter(e => e.date <= D && e.date >= addDay(D, -10)).sort((a, b) => a.date.localeCompare(b.date));
/* 카드 출금 3일 전부터: 그날까지 잔액이 모자라는지 */
function cardAlert(ctx, bal) {
  const m = monthOf(ctx.today), soon = [];
  for (const c of CARDS) for (const x of [m, addMonth(m, 1)]) { const b = bill(ctx, c.id, x), d = diffDay(ctx.today, b.date); if (b.total && d >= 0 && d <= 3) soon.push(b); }
  if (!soon.length) return null;
  soon.sort((a, b) => a.date.localeCompare(b.date)); if (!bal || diffDay(bal.date, ctx.today) > 3) return { ask: true, b: soon[0] };
  const f = flow(ctx, bal, { mode: 'now' }), last = soon[soon.length - 1].date, hit = f.days.find(x => x.date <= last && x.end < 0);
  return hit ? { short: -hit.end, date: hit.date, b: soon.find(b => b.date >= hit.date) || soon[0] } : null;
}
if (typeof module !== 'undefined') module.exports = { HOLIDAYS, CARDS, addDay, diffDay, diffMonth, isOff, shiftDay, dayIn, cardOf, billMonthOf, payDate, usageOf, instList, instOf, instDue, instState, prepayOf, monthly, bill, receivables, reserve, events, flow, around, cardAlert, firstPay };
