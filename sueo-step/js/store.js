'use strict';
/* 공부 기록 (이 기기에만 저장). 낱말마다 상자 번호(b)와 다음 복습 날(due)을 둡니다. */
const BY_W = {};
ITEMS.forEach(it => { BY_W[it.w] = it; });
const BY_ID = {};
ITEMS.forEach(it => { BY_ID[it.id] = it; });
const ALL_UNITS = [];
COURSES.forEach(c => c.units.forEach(u => { u.course = c.id; ALL_UNITS.push(u); }));
const INTERVALS = [0, 1, 2, 4, 7, 14, 30];

const PK = 'sueo.progress';
const P = Object.assign({ items: {}, units: {}, days: [] },
  (() => { try { return JSON.parse(localStorage.getItem(PK) || '{}'); } catch (e) { return {}; } })());
if (!P.log) P.log = {};
/* 레슨을 하나 마칠 때마다 그날 수를 셉니다(하루 목표와 기록 화면). */
function logLesson() { const t = dayStr(); P.log[t] = (P.log[t] || 0) + 1; P.lessons = (P.lessons || 0) + 1; const ks = Object.keys(P.log).sort(); if (ks.length > 120) ks.slice(0, ks.length - 120).forEach(k => delete P.log[k]); saveP(); }
function todayCount() { return (P.log && P.log[dayStr()]) || 0; }
function goal() { return [1, 2, 3, 5].includes(S.goal) ? S.goal : 1; }
function saveP() { try { localStorage.setItem(PK, JSON.stringify(P)); } catch (e) { toast('기록을 저장하지 못했어요', 'err'); } }

/* 단원에 나오는 낱말 */
function unitItems(u) {
  let ws = [];
  if (u.words) ws = u.words.concat(u.review || []);
  if (u.spell) u.spell.forEach(w => toJamo(w).forEach(j => { if (!ws.includes(j)) ws.push(j); }));
  if (u.sentences) u.sentences.forEach(i => SENTENCES[i].signs.forEach(w => { if (!ws.includes(w)) ws.push(w); }));
  if (u.dialog !== undefined && DIALOGS[u.dialog]) DIALOGS[u.dialog].lines.forEach(l => l.signs.forEach(w => { if (!ws.includes(w)) ws.push(w); }));
  return ws.map(w => BY_W[w]).filter(Boolean);
}

/* 한 문제를 풀었을 때 */
function mark(it, ok) {
  const r = P.items[it.id] || (P.items[it.id] = { b: 0, due: dayStr(), ok: 0, bad: 0 });
  const t = dayStr();
  if (ok) { r.ok++; if (r.due <= t) { r.b = Math.min(INTERVALS.length - 1, r.b + 1); r.due = addDays(t, INTERVALS[r.b]); } }
  else { r.bad++; r.b = 0; r.due = t; r.miss = t; }
  saveP();
}
function learned(it) { return !!P.items[it.id]; }
function dueItems() {
  const t = dayStr();
  return ITEMS.filter(it => { const r = P.items[it.id]; return r && r.due <= t; })
    .sort((a, b) => (P.items[a.id].b - P.items[b.id].b) || (P.items[a.id].due < P.items[b.id].due ? -1 : 1));
}
function studiedToday() { const t = dayStr(); if (!P.days.includes(t)) { P.days.push(t); P.days = P.days.slice(-120); saveP(); } }
function streak() {
  const set = new Set(P.days); let d = dayStr(), n = 0;
  if (!set.has(d)) d = addDays(d, -1);
  for (let i = 0; i < 400 && set.has(d); i++) { n++; d = addDays(d, -1); }
  return n;
}
/* 주제를 다시 묶으며 새로 만든 단원(re: 1)은, 낱말을 모두 이미 배웠으면 끝낸 단원으로 봅니다(예전 공부 기록이 이어지게). */
function unitDone(u) {
  if ((P.units[u.id] || 0) > 0) return true;
  return !!(u.re && u.words && u.words.every(w => BY_W[w] && P.items[BY_W[w].id]));
}
function finishUnit(u) { P.units[u.id] = (P.units[u.id] || 0) + 1; saveP(); }
function nextUnit() { return ALL_UNITS.find(u => !unitDone(u)) || null; }
