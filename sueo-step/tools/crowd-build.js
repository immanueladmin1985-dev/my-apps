/* 여러 사람이 보탠 손 견본 걸러 내기 (개발용, 앱에서는 쓰지 않음)
   쓰는 법: node tools/crowd-build.js <Firebase 에서 내보낸 JSON 파일> [--write] [--log 채점기록.json]
   - Firebase 콘솔 → Realtime Database → 데이터 → ⋮ → JSON 내보내기 로 받은 파일을 씁니다.
   - 낱말마다 서로 다른 기기 3대 이상의 동작이 서로 비슷할 때만 대표 견본(1~2개)을 고릅니다.
     기기마다 가장 가운데에 가까운 견본 하나만 쓰고, 가운데 견본에서 많이 떨어진 것은 버립니다.
     대표 견본이 사전 견본으로 봤을 때 다른 낱말에 훨씬 가까우면(0.8배 안) 그 낱말은 넣지 않습니다.
   - 못 알아봤다고 알려 준 동작(rank 4 이상)은 사전 견본과 다른 것이 당연하므로 그 검사를 느슨하게(0.5배) 합니다.
   - 지문자·지숫자('w:l:ㄱ', 'w:n:1')도 기기 3대 이상이 비슷할 때만 가운데에 가까운 것부터 5개까지 고릅니다.
     사전·기본 견본으로 봤을 때 다른 글자에 훨씬 가까운 것(0.5배 안)은 장난이나 잘못 찍은 것으로 보고 뺍니다.
   - --write 를 붙이면 대표 견본이 바뀌었을 때만 js/words-crowd.js 를 새로 쓰고 sw.js 의 CACHE 버전을 올립니다. 없으면 결과만 보여 줍니다.
   - 매일 자동으로 돕니다(.github/workflows/sueo-crowd.yml).
   - --log 를 붙이면 모인 견본 전부를 채점 기록 꼴로 저장해 tools/tune-grade.js 에 넣을 수 있습니다. */
'use strict';
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..', 'js');
const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--log');
if (!file) { console.log('쓰는 법: node tools/crowd-build.js <내보낸 JSON 파일> [--write] [--log 채점기록.json]'); process.exit(1); }
const logOut = args.includes('--log') ? args[args.indexOf('--log') + 1] : '';
const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const C = (raw && raw.c) || raw;
global.window = {};
global.localStorage = { getItem: () => null, setItem: () => {} };
let src = fs.readFileSync(path.join(D, 'words-default.js'), 'utf8').replace(/const WORD_TPL/, 'global.WORD_TPL');
src += '\n' + fs.readFileSync(path.join(D, 'grade.js'), 'utf8')
  .split('/* 내 손 견본')[0]
  .replace(/const (SG\w*|Face) =/g, 'global.$1 =').replace(/function (sg\w+)/g, 'global.$1 = function $1');
eval(src);
const ids = Object.keys(WORD_TPL);

/* 견본 하나가 맞는 꼴인지: 장면 3~12개, 장면마다 [숫자 23개, 숫자 23개 또는 0], 값은 -20~20. 2판(v: 2, 어깨 기준) 견본만 씁니다 */
function okHand(h, need) {
  if (h === 0 || h === null) return !need;
  return Array.isArray(h) && h.length === 23 && h.every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 20);
}
function parseQ(s) {
  try {
    const q = JSON.parse(s);
    if (!Array.isArray(q) || q.length < 3 || q.length > 12) return null;
    if (!q.every(f => Array.isArray(f) && f.length === 2 && okHand(f[0], true) && okHand(f[1], false))) return null;
    return q.map(f => [f[0], f[1] || 0]);
  } catch (e) { return null; }
}
const dist = (a, b) => sgDtw(a, b).d;
const dictD = (q, k) => Math.min(...sgVariants(k).map(t => dist(q, t)));

/* 지문자·지숫자: 기기마다 가장 가운데에 가까운 하나씩, 서로 비슷한 것만 */
const outHand = {}, HAND_LIM = 0.35;
const handD = (a, b) => { let s = 0; for (let i = 0; i < 63; i++) { const k = (a[i] - b[i]) * (i % 3 === 2 ? 0.5 : 1); s += k * k; } return Math.sqrt(s / 21); };
function parseHand(x) {
  try { const f = x && x.v === 3 && JSON.parse(x.q); return Array.isArray(f) && f.length === 63 && f.every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 20) ? f : null; } catch (e) { return null; }
}
const DS = new Function(fs.readFileSync(path.join(D, 'samples-default.js'), 'utf8') + '\nreturn DEFAULT_SAMPLES;')();
const isNum = j => /^\d+$/.test(j);
function oddHand(j, f) {
  const near = k => Math.min(...DS[k].map(g => handD(f, g))), me = near(j);
  return Object.keys(DS).some(k => k !== j && isNum(k) === isNum(j) && near(k) < me * 0.5);
}
function buildHand(key, byUid) {
  const j = key.slice(4);
  if (!DS[j]) return;
  const per = [];
  Object.keys(byUid).forEach(uid => Object.values(byUid[uid] || {}).forEach(x => { total++; const f = parseHand(x); if (!f) bad++; else if (oddHand(j, f)) far++; else per.push({ uid, f }); }));
  const uids = [...new Set(per.map(p => p.uid))];
  if (uids.length < 3) { report.push([key, uids.length, 0, '기기 3대 미만']); return; }
  const sum = p => per.reduce((s, q) => s + handD(p.f, q.f), 0);
  const pick = uids.map(u => per.filter(p => p.uid === u).sort((a, b) => sum(a) - sum(b))[0]);
  const near = p => pick.reduce((s, q) => s + handD(p.f, q.f), 0);
  const med = pick.slice().sort((a, b) => near(a) - near(b))[0];
  const inl = pick.filter(p => handD(p.f, med.f) <= HAND_LIM).sort((a, b) => handD(a.f, med.f) - handD(b.f, med.f));
  if (inl.length < 3) { report.push([key, uids.length, inl.length, '서로 비슷한 손 모양이 3개 미만']); return; }
  outHand[j] = inl.slice(0, 5).map(p => p.f);
  report.push([key, uids.length, inl.length, `대표 ${Math.min(5, inl.length)}개`]);
}

const out = {}, report = [], logList = [];
let total = 0, bad = 0, far = 0;
Object.keys(C || {}).forEach(w => {
  if (/^w:[ln]:/.test(w)) { buildHand(w, C[w] || {}); return; }
  if (!WORD_TPL[w]) return;
  const byUid = C[w] || {};
  const per = [];
  Object.keys(byUid).forEach(uid => {
    const slots = byUid[uid] || {};
    Object.keys(slots).forEach(sl => {
      total++;
      const q = slots[sl] && slots[sl].v === 2 ? parseQ(slots[sl].q) : null;
      if (!q) { bad++; return; }
      logList.push({ at: String(slots[sl].at || ''), id: w, q, saved: 1 });
      /* 사전 견본으로 봐서 다른 낱말에 훨씬 가까운 견본(0.8배 안)은 처음부터 뺍니다(장난이나 잘못 누른 것). */
      const me = dictD(q, w), lim = slots[sl].rank > 3 ? 0.5 : 0.8;
      if (ids.some(k => k !== w && dictD(q, k) < me * lim)) { far++; return; }
      per.push({ uid, q, lim });
    });
  });
  const uids = [...new Set(per.map(p => p.uid))];
  if (uids.length < 3) { report.push([w, uids.length, 0, '기기 3대 미만']); return; }
  /* 기기마다 다른 견본들과 가장 가까운 것 하나 */
  const M = per.map(a => per.map(b => (a === b ? 0 : dist(a.q, b.q))));
  const mean = i => M[i].reduce((s, v) => s + v, 0) / Math.max(1, per.length - 1);
  const pick = uids.map(u => per.map((p, i) => [p, i]).filter(([p]) => p.uid === u).sort((a, b) => mean(a[1]) - mean(b[1]))[0][1]);
  const sub = pick.map(i => pick.reduce((s, j) => s + M[i][j], 0));
  const med = pick[sub.indexOf(Math.min(...sub))];
  const dm = pick.map(i => M[med][i]).filter(v => v > 0).sort((a, b) => a - b);
  const lim = Math.max(0.3, (dm[Math.floor(dm.length / 2)] || 0) * 1.5);
  const inl = pick.filter(i => M[med][i] <= lim);
  if (inl.length < 3) { report.push([w, uids.length, inl.length, '서로 비슷한 동작이 3개 미만']); return; }
  /* 대표: 가운데 견본, 5개 넘게 모이면 가운데에 가장 가까운 것 하나 더 */
  const reps = [med].concat(inl.length >= 5 ? inl.filter(i => i !== med).sort((a, b) => M[med][a] - M[med][b]).slice(0, 1) : []);
  const keep = reps.filter(i => {
    const q = per[i].q, me = dictD(q, w);
    let other = Infinity, ok = '';
    ids.forEach(k => { if (k !== w) { const d = dictD(q, k); if (d < other) { other = d; ok = k; } } });
    return !(other < me * per[i].lim);
  });
  if (!keep.length) { report.push([w, uids.length, inl.length, '다른 낱말에 더 가까움']); return; }
  out[w] = keep.map(i => per[i].q);
  report.push([w, uids.length, inl.length, `대표 ${keep.length}개`]);
});

console.log(`받은 견본 ${total}개(꼴이 틀린 것 ${bad}개, 다른 낱말에 더 가까워 뺀 것 ${far}개), 낱말 ${Object.keys(C || {}).length}개`);
report.forEach(r => console.log(`${r[0]}  기기 ${r[1]}대, 비슷한 동작 ${r[2]}개 → ${r[3]}`));
console.log(`반영할 낱말 ${Object.keys(out).length}개, 지문자·지숫자 ${Object.keys(outHand).length}개`);
if (logOut) { fs.writeFileSync(logOut, JSON.stringify({ app: 'sueo-step', kind: 'gradelog', v: 2, at: new Date().toISOString(), list: logList })); console.log('채점 기록 꼴로 저장:', logOut); }
if (args.includes('--write')) {
  const body = `'use strict';
/* 여러 사람이 보탠 손 견본에서 고른 대표 견본 (tools/crowd-build.js 가 만듭니다. 손으로 고치지 않음).
   꼴: { 'w:낱말': [[장면, ...], ...] }. 장면 하나는 [주로 쓰는 손 숫자 23개, 다른 손 숫자 23개 또는 0] (2판, 어깨 기준).
   낱말마다 서로 다른 기기 3대 이상의 동작이 서로 비슷할 때만 넣습니다. 영상이나 그림은 들어 있지 않습니다. */
const CROWD_TPL = ${JSON.stringify(out)};
/* 지문자·지숫자: { 'ㄱ': [[숫자 63개], ...] } (samples-default.js 와 같은 꼴) */
const CROWD_SAMPLES = ${JSON.stringify(outHand)};
const CROWD_INFO = ${JSON.stringify({ built: new Date().toISOString().slice(0, 10), words: Object.keys(out).length, samples: total })};
`;
  const F = path.join(D, 'words-crowd.js'), SW = path.join(D, '..', 'sw.js');
  const tpl = s => s.split('\n').filter(l => /^const CROWD_(TPL|SAMPLES)/.test(l)).join('\n').replace(/\r/g, '');
  if (tpl(fs.readFileSync(F, 'utf8')) === tpl(body)) console.log('대표 견본이 그대로라 새로 쓰지 않았어요');
  else {
    fs.writeFileSync(F, body);
    fs.writeFileSync(SW, fs.readFileSync(SW, 'utf8').replace(/(sueo-step-v)(\d+)/, (m, a, n) => a + (+n + 1)));
    console.log('js/words-crowd.js 를 새로 쓰고 sw.js 의 CACHE 버전을 올렸어요');
  }
}
