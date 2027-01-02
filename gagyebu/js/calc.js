'use strict';
/* 가계부 계산 (화면과 저장소를 모르는 순수 함수). 시험: node gagyebu/tools/calc-test.js */
const CATS = [
  { id: 'dining', name: '외식·카페' }, { id: 'delivery', name: '배달', count: true }, { id: 'shopping', name: '쇼핑·장보기' },
  { id: 'cvs', name: '편의점' }, { id: 'fuel', name: '주유' }, { id: 'medical', name: '병원·약국' }, { id: 'etc', name: '기타' }
];
/* 생활비 한도와 따로 세는 항목 */
const RESERVE = { id: 'reserve', name: '비상금' };
const PAYS = [
  { id: 'cash', name: '현금' }, { id: 'transfer', name: '송금' },
  { id: 'kb', name: 'KB', card: true }, { id: 'samsung', name: '삼성', card: true }, { id: 'woori', name: '우리', card: true }
];
const catName = id => (id === RESERVE.id ? RESERVE : CATS.find(c => c.id === id) || { name: '기타' }).name;
const payOf = id => PAYS.find(p => p.id === id) || PAYS[0];

const pad2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const monthOf = date => String(date).slice(0, 7);
function addMonth(m, n) { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + n, 1); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; }
function daysIn(m) { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); }

/* 그 달에 쓰는 한도: 그 달에 적은 것이 없으면 가장 가까운 지난달 것을 이어 씀. 달마다 따로라서 나중에 바꿔도 지난달은 그대로 */
function limitFor(limits, m) {
  let best = null;
  for (const k of Object.keys(limits || {})) if (k <= m && (!best || k > best)) best = k;
  return best ? limits[best] : null;
}

/* 생활비 한도에서 빼는 내역인지. 대신 결제한 것, 비상금에서 쓴 것, 지운 것은 빼지 않음. 할부는 산 달에 전체 금액 */
const inLiving = t => !t.deleted && !t.proxy && t.cat !== RESERVE.id;

function level(used, limit) { if (!(limit > 0)) return used > 0 && limit === 0 ? 'over' : ''; if (used > limit) return 'over'; return used >= limit * 0.8 ? 'warn' : ''; }

function summary(list, limits, m, today) {
  const lim = limitFor(limits, m), items = (lim && lim.items) || {};
  const by = {}; CATS.forEach(c => { by[c.id] = { id: c.id, name: c.name, used: 0, n: 0, limit: lim ? (items[c.id] || 0) : null }; });
  let used = 0;
  for (const t of list) {
    if (monthOf(t.date) !== m || !inLiving(t)) continue;
    const b = by[t.cat] || by.etc; b.used += t.amount; b.n++; used += t.amount;
  }
  const cats = CATS.map(c => {
    const b = by[c.id]; b.left = b.limit == null ? null : b.limit - b.used; b.level = b.limit == null ? '' : level(b.used, b.limit);
    if (c.count) {
      b.maxN = lim ? (lim.deliveryCount || 0) : 0;
      if (b.maxN) { if (b.n > b.maxN) b.level = 'over'; else if (b.n >= b.maxN && b.level !== 'over') b.level = 'warn'; }
    }
    return b;
  });
  const limit = lim ? CATS.reduce((s, c) => s + (items[c.id] || 0), 0) : null;
  const left = limit == null ? null : limit - used;
  const cur = monthOf(today), isNow = m === cur;
  const daysLeft = isNow ? daysIn(m) - (+today.slice(8, 10)) + 1 : 0; // 오늘 포함
  /* 남은 한도 ÷ 남은 일수 × 7. 남은 날이 7일보다 적으면 남은 한도까지만 */
  const week = !isNow || left == null ? null : left <= 0 ? 0 : Math.floor(left / daysLeft * Math.min(7, daysLeft));
  return { month: m, isNow, used, limit, left, level: limit == null ? '' : level(used, limit), week, daysLeft, cats };
}

/* 카드번호·계좌번호로 보이는 숫자를 지움 (저장하기 전에) */
const MASK = '[번호 지움]';
function scrub(s) {
  let hit = false;
  const cut = (m) => { hit = true; return MASK; };
  const out = String(s || '')
    .replace(/\d{4}[- ]?[\d*xX]{4}[- ]?[\d*xX]{4}[- ]?[\d*]{1,7}/g, m => (m.replace(/[^\d*xX]/g, '').length >= 13 ? cut(m) : m))
    .replace(/\d{2,6}(?:-\d{1,7}){1,4}/g, m => (m.replace(/\D/g, '').length >= 10 ? cut(m) : m))
    .replace(/\d{10,}/g, cut);
  return { text: out, hit };
}

/* 가게 이름을 견줄 때 쓰는 모양 (backup/Alert.gs 도 씀) */
const shopKey = s => String(s || '').toLowerCase().replace(/주식회사|\(주\)|㈜|\(유\)|[\s().,·_\-\/&*]/g, '');

function filterTx(list, f) {
  const q = (f.q || '').trim().toLowerCase();
  return list.filter(t => (f.trash ? t.deleted : !t.deleted)
    && (!f.from || t.date >= f.from) && (!f.to || t.date <= f.to)
    && (!f.cat || t.cat === f.cat) && (!f.pay || t.pay === f.pay) && (!f.who || t.who === f.who)
    && (!f.proxy || t.proxy)
    && (!q || `${t.shop || ''} ${t.memo || ''} ${catName(t.cat)} ${t.amount}`.toLowerCase().includes(q)));
}
const sortTx = list => list.slice().sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')) || (b.c || 0) - (a.c || 0));

const won = n => `${Math.round(n || 0).toLocaleString('ko-KR')}원`;
if (typeof module !== 'undefined') module.exports = { CATS, RESERVE, pad2, PAYS, catName, payOf, ymd, monthOf, addMonth, daysIn, limitFor, inLiving, level, summary, scrub, MASK, shopKey, filterTx, sortTx, won };
