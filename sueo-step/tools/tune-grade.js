/* 채점 기록 파일로 채점 값 맞추기 (개발용, 앱에서는 쓰지 않음)
   쓰는 법: node tools/tune-grade.js <수어채점기록-....json>
   기록마다 저장된 손 점 숫자(q)를 낱말 견본 전부와 다시 견주어, SG 값(위치·손 모양·다른 손·손 없음 벌점)을 바꿔 가며
   정답 낱말이 1등·3등 안에 드는 수를 셉니다. "내 견본으로" 누른 기록(saved)은 따로도 셉니다. */
'use strict';
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..', 'js');
const file = process.argv[2];
if (!file) { console.log('쓰는 법: node tools/tune-grade.js <채점 기록 파일>'); process.exit(1); }
const log = JSON.parse(fs.readFileSync(file, 'utf8'));
if (log.kind !== 'gradelog' || !Array.isArray(log.list)) { console.log('채점 기록 파일이 아니에요'); process.exit(1); }
if (log.v !== 2) { console.log('예전(1판, 얼굴 기준) 채점 기록이에요. 지금 견본(2판, 어깨 기준)과 맞지 않아 쓸 수 없어요'); process.exit(1); }
global.window = {};
const ctx = {};
let src = fs.readFileSync(path.join(D, 'words-default.js'), 'utf8').replace(/const WORD_TPL/, 'global.WORD_TPL');
src += '\n' + fs.readFileSync(path.join(D, 'grade.js'), 'utf8')
  .split('/* 내 손 견본')[0]
  .replace(/const (SG\w*|Face) =/g, 'global.$1 =').replace(/function (sg\w+)/g, 'global.$1 = function $1');
global.localStorage = { getItem: () => null, setItem: () => {} };
eval(src);
const ids = Object.keys(WORD_TPL);
const recs = log.list.filter(r => r.q && WORD_TPL[r.id]);
console.log(`기록 ${log.list.length}번 중 쓸 수 있는 것 ${recs.length}번, 낱말 견본 ${ids.length}개`);
function evalSG(o) {
  Object.assign(SG, o);
  let t1 = 0, t3 = 0, s1 = 0, sn = 0;
  const miss = {};
  recs.forEach(r => {
    const best = ids.map(k => { let b = 1e9; sgVariants(k).forEach(t => { const d = sgDtw(r.q, t).d; if (d < b) b = d; }); return [k, b]; }).sort((a, b) => a[1] - b[1]);
    const pos = best.findIndex(x => x[0] === r.id);
    if (pos === 0) t1++; if (pos < 3) t3++;
    if (r.saved) { sn++; if (pos === 0) s1++; }
    if (pos >= 3) miss[r.id] = (miss[r.id] || []).concat(best[0][0]);
  });
  return { t1, t3, s1, sn, miss };
}
const base = Object.assign({}, SG);
const grid = [];
[0.3, 0.5, 0.8].forEach(WP => [0.7, 1, 1.4].forEach(WS => [0.4, 0.7, 1].forEach(WN => [0.8, 1.2, 1.8].forEach(P => grid.push({ WP, WS, WN, P })))));
const res = grid.map(g => Object.assign({ g }, evalSG(g))).sort((a, b) => b.t1 - a.t1 || b.t3 - a.t3);
const now = Object.assign({ g: base }, evalSG(base));
const f = x => `1등 ${x.t1}/${recs.length}, 3등 안 ${x.t3}/${recs.length}` + (x.sn ? `, 내 견본 저장한 기록 1등 ${x.s1}/${x.sn}` : '');
console.log('지금 값', JSON.stringify(base), f(now));
res.slice(0, 5).forEach(x => console.log('후보', JSON.stringify(x.g), f(x)));
console.log('지금 값으로 3등 밖이던 낱말(→ 1등으로 나온 낱말):', JSON.stringify(now.miss));
