'use strict';
/* 2단계 계산 시험. 숫자는 모두 지어낸 값입니다. node gagyebu/tools/plan-test.js */
const P = require('../js/plan.js'); const A = require('assert');
const L = { '2027-01': { items: { dining: 100000, delivery: 50000, shopping: 200000, cvs: 20000, fuel: 100000, medical: 30000, etc: 100000 }, deliveryCount: 2 } };
const card = (k, payDay, start) => ({ id: 'card-' + k, type: 'card', v: { payDay, start } });
const C3 = [card('kb', 14, 1), card('samsung', 13, 1), card('woori', 15, 2)];
const ctx = (today, plan, tx) => ({ today, limits: L, plan: C3.concat(plan || []), tx: (tx || []).map((t, i) => Object.assign({ id: 't' + i, c: 1, cat: 'etc', pay: 'cash', inst: 0, shop: '' }, t)) });
const it = (id, type, v) => ({ id, type, v });
// 쉬는 날: 급여는 앞 평일, 출금은 다음 평일
A.equal(P.shiftDay('2027-04-25', 'prev'), '2027-04-23'); A.equal(P.shiftDay('2027-02-13', 'next'), '2027-02-15'); A.equal(P.shiftDay('2027-02-06', 'next'), '2027-02-10');
A.equal(P.shiftDay('2027-12-25', 'prev'), '2027-12-24'); A.equal(P.shiftDay('2027-02-07', ''), '2027-02-07'); A.equal(P.dayIn('2027-02', 31), '2027-02-28');
// 사용 기간
let c = ctx('2027-01-10');
A.equal(P.billMonthOf(P.cardOf(c, 'kb'), '2027-01-01'), '2027-02'); A.equal(P.billMonthOf(P.cardOf(c, 'kb'), '2027-01-31'), '2027-02');
A.equal(P.billMonthOf(P.cardOf(c, 'woori'), '2027-01-01'), '2027-01'); A.equal(P.billMonthOf(P.cardOf(c, 'woori'), '2027-01-02'), '2027-02');
A.deepEqual(P.usageOf(P.cardOf(c, 'kb'), '2027-02'), ['2027-01-01', '2027-01-31']); A.deepEqual(P.usageOf(P.cardOf(c, 'woori'), '2027-02'), ['2027-01-02', '2027-02-01']);
{ const x = { payDay: 1, start: 18 }; A.equal(P.billMonthOf(x, '2027-01-17'), '2027-02'); A.equal(P.billMonthOf(x, '2027-01-18'), '2027-03'); A.deepEqual(P.usageOf(x, '2027-03'), ['2027-01-18', '2027-02-17']); }
// 9만 원 3개월: 한도에서 9만 원, 다음 달 카드값 3만 원, 세 달 뒤 끝
c = ctx('2027-01-10', [], [{ date: '2027-01-05', amount: 90000, pay: 'kb', inst: 3, cat: 'shopping' }, { date: '2027-01-06', amount: 7000, pay: 'kb' }]);
A.equal(summary(c.tx, L, '2027-01', c.today).used, 97000); A.equal(P.bill(c, 'kb', '2027-01').total, 0);
A.equal(P.bill(c, 'kb', '2027-02').total, 37000); A.equal(P.bill(c, 'kb', '2027-03').total, 30000); A.equal(P.bill(c, 'kb', '2027-04').total, 30000); A.equal(P.bill(c, 'kb', '2027-05').total, 0);
{ const i = P.instOf('a', { pay: 'kb', principal: 100000, months: 3, first: '2027-02' }), k = P.cardOf(c, 'kb'); A.deepEqual(['2027-02', '2027-03', '2027-04'].map(m => P.instDue(i, k, m).amount), [33334, 33333, 33333]); }
// 수수료: 남은 원금 × 율 × 날짜 수 ÷ 365
{ const k = P.cardOf(c, 'kb'), v = { pay: 'kb', principal: 1200000, months: 6, first: '2027-01', rate: 10 }, i = P.instOf('a', v);
  A.equal(P.instDue(i, k, '2027-01').fee, Math.floor(1200000 * 0.1 * 31 / 365)); A.equal(P.instDue(i, k, '2027-02').amount, 200000 + Math.floor(1000000 * 0.1 * 31 / 365)); A.equal(P.instDue(i, k, '2027-07'), null);
  A.deepEqual(P.instState(i, k, '2027-01-10'), { done: false, left: 1200000, n: 1, next: '2027-01', due: P.instDue(i, k, '2027-01') });
  const s = P.instState(i, k, '2027-01-14'); A.equal(s.n, 2); A.equal(s.left, 1000000); A.equal(P.instState(i, k, '2027-06-14').done, true);
  // 선결제: 이후 회차가 사라지고 남은 원금과 그날까지 수수료가 한 번 나감
  const q = P.instOf('a', Object.assign({ prepay: '2027-02-05' }, v)); A.ok(P.instDue(q, k, '2027-01')); A.equal(P.instDue(q, k, '2027-02'), null);
  A.deepEqual(P.prepayOf(q, k), { date: '2027-02-05', prin: 1000000, fee: Math.floor(1000000 * 0.1 * 22 / 365), amount: 1000000 + Math.floor(1000000 * 0.1 * 22 / 365) });
  // 1회차가 2월이면 선결제 원금은 전체
  const r = P.instOf('a', Object.assign({}, v, { first: '2027-02', prepay: '2027-02-05' })); A.equal(P.prepayOf(r, k).prin, 1200000); A.equal(P.instDue(r, k, '2027-02'), null);
  A.equal(P.instState(q, k, '2027-02-05').prepaid, true); }
// 끝나는 달만 아는 할부, 회차를 모르는 할부
{ const k = P.cardOf(c, 'kb'), a = P.instOf('a', { pay: 'kb', monthly: 8000, last: '2027-03' }), s = P.instState(a, k, '2027-01-10'); A.equal(s.left, 24000); A.equal(s.n, 0); A.equal(P.instDue(a, k, '2027-04'), null);
  const u = P.instOf('b', { pay: 'samsung', monthly: 50000, months: 7 }); A.equal(u.unknown, true); A.equal(P.instState(u, k, '2027-01-10').left, null); A.equal(P.instDue(u, k, '2027-09').amount, 50000);
  const w = P.instOf('b', { pay: 'samsung', monthly: 50000, months: 7, first: '2026-11' }); A.equal(w.last, '2027-05'); A.equal(P.instState(w, k, '2027-01-10').n, 3); A.equal(P.instState(w, k, '2027-01-10').left, 250000); }
// 카드 고정비는 카드값에, 통장 고정비는 현금 흐름에. 달마다 다른 금액, 끝나는 달
c = ctx('2027-01-10', [it('f1', 'fix', { name: '통신', amount: 50000, day: 10, pay: 'samsung', from: '2027-01', over: { '2027-02': { a: 61000 } } }), it('f2', 'fix', { name: '보험', amount: 30000, day: 31, pay: 'bank', shift: 'next', from: '2027-01', to: '2027-02' }), it('f3', 'fix', { name: '구독', amount: 9000, pay: 'card', from: '2027-01' })]);
A.equal(P.bill(c, 'samsung', '2027-01').total, 0); A.equal(P.bill(c, 'samsung', '2027-02').total, 50000); A.equal(P.bill(c, 'samsung', '2027-03').total, 61000); A.equal(P.bill(c, 'samsung', '2027-04').total, 50000);
A.equal(summary(c.tx, L, '2027-01', c.today).used, 0);
// 확정액이 계산보다 먼저, 할인은 계산에서 뺌
c.plan.push(it('bill-samsung-2027-02', 'bill', { amount: 44000, sure: true })); A.equal(P.bill(c, 'samsung', '2027-02').total, 44000); A.equal(P.bill(c, 'samsung', '2027-02').sure, true);
c.plan.push(it('bill-samsung-2027-03', 'bill', { discount: 1000 })); A.equal(P.bill(c, 'samsung', '2027-03').total, 60000);
// 현금 흐름
const F = (o) => Object.assign({ mode: 'now' }, o);
{ const r = P.flow(c, { amount: 100000, date: '2027-01-10', c: 5 }, F()), at = d => r.days.find(x => x.date === d);
  A.equal(at('2027-02-01').items[0].name, '보험'); A.equal(at('2027-02-01').end, 70000); // 1월 31일은 일요일이라 다음 날
  A.equal(at('2027-02-15').end, 70000 - 44000 - 9000); A.equal(r.neg.date, '2027-03-02'); } // 2월 말일은 일요일, 3월 1일은 삼일절
// 남은 한도를 다 쓴다고 보면 다음 달 가장 이른 카드 출금일에 나감
{ const r = P.flow(c, { amount: 9000000, date: '2027-01-10', c: 5 }, F({ mode: 'limit' })), e = r.days.flatMap(x => x.items).filter(x => x.kind === 'left'); A.deepEqual(e.map(x => [x.date, x.amount]), [['2027-02-15', -600000], ['2027-03-15', -600000]]); }
// 미확정 수입, 적은 날과 겹친 것, 지났지만 아직 안 나간 것
c = ctx('2027-01-25', [it('i1', 'inc', { name: '급여', amount: 1000000, day: 25, shift: 'prev', sure: true, from: '2027-01' }), it('i2', 'inc', { name: '보너스', amount: 500000, day: 5, from: '2027-02', to: '2027-02' }), it('f', 'fix', { name: '이체', amount: 20000, day: 20, pay: 'bank', shift: 'next', from: '2027-01' })], [{ date: '2027-01-25', amount: 3000, c: 9 }, { date: '2027-01-25', amount: 4000, c: 3 }, { date: '2027-01-26', amount: 5000, pay: 'transfer', c: 9 }, { date: '2027-01-26', amount: 6000, pay: 'kb', c: 9 }]);
{ const bal = { amount: 10000, date: '2027-01-25', c: 5 }; const r = P.flow(c, bal, F());
  A.equal(r.days[0].end, 10000 + 1000000 - 3000); A.equal(P.flow(c, Object.assign({ done: { 'i1:2027-01': true }, open: { 'f:2027-01': true } }, bal), F()).days[0].end, 10000 - 20000 - 3000);
  A.ok(!r.days.some(d => d.items.some(x => x.name === '보너스'))); A.ok(P.flow(c, bal, F({ unsure: true })).days.some(d => d.date === '2027-02-05'));
  A.equal(r.days.find(d => d.date === '2027-01-26').end, 1007000 - 5000); A.deepEqual(P.around(c, '2027-01-25').map(x => x.key), ['f:2027-01', 'i1:2027-01']); A.ok(r.neg === null); }
// 대신 결제: 생활비에서 빠지고 받을 돈에 생기고 카드값에는 들어감. 받을 날을 적으면 현금 흐름에도
c = ctx('2027-01-10', [], [{ date: '2027-01-05', amount: 40000, pay: 'kb', proxy: true, shop: '대신' }]);
A.equal(summary(c.tx, L, '2027-01', c.today).used, 0); A.equal(P.receivables(c).length, 1); A.equal(P.receivables(c)[0].amount, 40000); A.equal(P.bill(c, 'kb', '2027-02').total, 40000);
A.ok(!P.events(c, '2027-01', '2027-03', F()).some(e => e.kind === 'recv')); c.plan.push(it('recv-t0', 'recv', { tx: 't0', due: '2027-01-20' })); A.equal(P.events(c, '2027-01', '2027-03', F()).filter(e => e.kind === 'recv').length, 1);
c.plan.pop(); c.plan.push(it('recv-t0', 'recv', { tx: 't0', due: '2027-01-20', got: '2027-01-12' })); A.equal(P.receivables(c)[0].got, '2027-01-12'); A.ok(!P.events(c, '2027-01', '2027-03', F()).some(e => e.kind === 'recv'));
// 할부에 이어진 매달 받을 돈은 할부가 끝나면 끝, 수입에는 더하지 않음
c = ctx('2027-01-10', [it('n', 'inst', { name: '할부 대금', pay: 'samsung', monthly: 50000, months: 7, last: '2027-02' }), it('r', 'recv', { name: '받을 대금', amount: 50000, day: 25, shift: 'next', from: '2027-01', inst: 'n' })]);
A.deepEqual(P.receivables(c, '2027-05').map(x => x.key), ['r:2027-01', 'r:2027-02']); A.equal(P.events(c, '2027-01', '2027-04', F()).filter(e => e.amount === 50000).length, 2);
// 비상금
c = ctx('2027-02-26', [it('s', 'fix', { name: '비상금', amount: 100000, day: 25, pay: 'bank', shift: 'prev', from: '2027-01', save: true })], [{ date: '2027-02-10', amount: 30000, cat: 'reserve' }]);
A.deepEqual(P.reserve(c), { put: 200000, used: 30000, left: 170000, nextDate: '2027-03-25', next: 100000 }); A.equal(summary(c.tx, L, '2027-02', c.today).used, 0);
// 카드 출금 3일 전 경고
c = ctx('2027-02-12', [it('bill-kb-2027-02', 'bill', { amount: 80000 })]);
A.equal(P.cardAlert(c, { amount: 50000, date: '2027-02-12', c: 1 }).short, 30000); A.equal(P.cardAlert(c, { amount: 90000, date: '2027-02-12', c: 1 }), null); A.equal(P.cardAlert(c, { amount: 90000, date: '2027-02-01', c: 1 }).ask, true); A.equal(P.cardAlert(ctx('2027-02-11', c.plan), null), null);
console.log('2단계 계산 시험 통과');
