'use strict';
/* 계산 시험. 숫자는 모두 지어낸 값입니다. node gagyebu/tools/calc-test.js */
const C = require('../js/calc.js'); const A = require('assert');
const L = { '2030-01': { items: { dining: 100000, delivery: 50000, shopping: 200000, cvs: 20000, fuel: 100000, medical: 30000, etc: 100000 }, deliveryCount: 2 } };
const t = (date, amount, cat, o) => Object.assign({ date, amount, cat, pay: 'cash', inst: 0 }, o);
let s = C.summary([], L, '2030-01', '2030-01-01');
A.equal(s.limit, 600000); A.equal(s.left, 600000); A.equal(s.daysLeft, 31); A.equal(s.week, Math.floor(600000 / 31 * 7));
// 월말: 남은 날이 7일보다 적으면 남은 한도를 넘지 않음
s = C.summary([t('2030-01-05', 510000, 'etc')], L, '2030-01', '2030-01-29'); A.equal(s.daysLeft, 3); A.equal(s.left, 90000); A.equal(s.week, 90000);
s = C.summary([t('2030-01-05', 510000, 'etc')], L, '2030-01', '2030-01-25'); A.equal(s.daysLeft, 7); A.equal(s.week, 90000);
s = C.summary([t('2030-01-05', 700000, 'etc')], L, '2030-01', '2030-01-10'); A.equal(s.week, 0); A.equal(s.level, 'over');
// 80% 주황, 100% 는 아직 주황, 넘으면 빨강
const lv = a => C.summary([t('2030-01-02', a, 'dining')], L, '2030-01', '2030-01-02').cats[0].level;
A.equal(lv(79999), ''); A.equal(lv(80000), 'warn'); A.equal(lv(100000), 'warn'); A.equal(lv(100001), 'over');
// 배달 횟수: 금액이 남아도 횟수로 경고
const dv = n => C.summary(Array.from({ length: n }, () => t('2030-01-02', 1000, 'delivery')), L, '2030-01', '2030-01-02').cats[1];
A.equal(dv(1).level, ''); A.equal(dv(2).level, 'warn'); A.equal(dv(3).level, 'over'); A.equal(dv(3).n, 3);
// 할부는 산 달에 전체, 대신 결제와 지운 것은 제외
s = C.summary([t('2030-01-02', 90000, 'shopping', { inst: 3, pay: 'kb' }), t('2030-01-02', 40000, 'shopping', { proxy: true }), t('2030-01-02', 5000, 'shopping', { deleted: true })], L, '2030-01', '2030-01-02');
A.equal(s.used, 90000);
// 달이 바뀌면 새로 시작, 지난달 기록과 지난달 한도는 그대로
const L2 = Object.assign({ '2030-02': { items: { dining: 1 }, deliveryCount: 0 } }, L), tx = [t('2030-01-31', 30000, 'dining')];
A.equal(C.summary(tx, L2, '2030-02', '2030-02-01').used, 0); A.equal(C.summary(tx, L2, '2030-01', '2030-02-01').used, 30000);
A.equal(C.summary(tx, L2, '2030-01', '2030-02-01').limit, 600000); A.equal(C.summary(tx, L2, '2030-03', '2030-03-01').limit, 1);
A.equal(C.summary(tx, L, '2029-12', '2030-01-01').limit, null); A.equal(C.addMonth('2030-12', 1), '2031-01'); A.equal(C.daysIn('2028-02'), 29);
// 번호 지우기
const m = x => C.scrub(x).text;
A.equal(m('카드 1234-5678-9012-3456 끝'), `카드 ${C.MASK} 끝`); A.equal(m('1234 56** **** 3456'), C.MASK); A.equal(m('1234567890123456'), C.MASK);
A.equal(m('국민 123456-01-234567 로'), `국민 ${C.MASK} 로`); A.equal(m('12345678901'), C.MASK);
for (const keep of ['2030-01-02 모임', '2030-01-02~2030-01-05', '12,345,678원', '3-1호점 2000원', '오후 12:30 커피 2잔', '02-123-4567']) A.equal(m(keep), keep);
A.equal(C.filterTx([t('2030-01-02', 1, 'etc', { shop: '빵집', who: 'a' }), t('2030-01-03', 2, 'cvs', { who: 'b' })], { who: 'a', q: '빵' }).length, 1);
console.log('계산 시험 통과');
