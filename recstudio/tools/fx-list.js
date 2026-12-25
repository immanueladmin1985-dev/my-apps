// 화면의 이펙트 목록을 소리 엔진 시험이 읽을 모양으로 적는다: 기본값, 가장 작은 값, 가장 큰 값, 아무 값 셋
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../app/src/main/assets/web/js');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const src = fs.readFileSync(path.join(dir, 'fxdefs.js'), 'utf8');
const { FXS, PRESETS, CATS, IRS, FX_GROUPS, fxText, fxDefaults, chainFrom } = new Function('clamp', src + ';return { FXS, PRESETS, CATS, IRS, FX_GROUPS, fxText, fxDefaults, chainFrom };')(clamp);
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const bad = []; const seen = new Set();
for (const f of FXS) {
  for (const k of [f.id, f.name]) { if (seen.has(k)) bad.push('겹침: ' + k); seen.add(k); }
  if (f.p.length > 8) bad.push('값이 여덟 개를 넘음: ' + f.id);
  if (!fs.existsSync(path.join(dir, '../img/fx', f.id + '.webp'))) bad.push('그림 없음: ' + f.id);
  if (!FX_GROUPS.includes(f.g)) bad.push('모르는 갈래: ' + f.id);
}
for (const p of PRESETS) {
  if (seen.has(p.id)) bad.push('겹침: ' + p.id); seen.add(p.id);
  if (!CATS.some((c) => c[0] === p.cat)) bad.push('모르는 묶음 갈래: ' + p.id);
  if (!fs.existsSync(path.join(dir, '../img', (p.img || p.id) + '.webp'))) bad.push('그림 없음: ' + p.id);
  for (const [id, v, ir] of p.c) {
    const f = FXS.find((x) => x.id === id); if (!f) { bad.push(p.id + ': 모르는 이펙트 ' + id); continue; }
    if (ir && !IRS.some((i) => i[0] === ir)) bad.push(p.id + ': 모르는 공간 ' + ir);
    for (const k in v || {}) { const q = f.p.find((x) => x.k === k); if (!q) bad.push(p.id + ': ' + id + ' 에 없는 값 ' + k); else if (!q.beat && !q.opts && (v[k] < q.min || v[k] > q.max)) bad.push(p.id + ': ' + id + ' ' + k + ' 범위 밖'); else if (q.opts && !q.opts.some((o) => o[0] === v[k])) bad.push(p.id + ': ' + id + ' ' + k + ' 고를 수 없는 값'); }
  }
}
// 화면 모양이 쓰는 부품 그림이 모두 있는지 본다
const css = fs.readFileSync(path.join(dir, '../css/app.css'), 'utf8'), fx = fs.readFileSync(path.join(dir, 'fx.js'), 'utf8');
for (const m of css.matchAll(/url\("(\.\.\/[^"]+)"\)/g)) if (!fs.existsSync(path.join(dir, '../css', m[1]))) bad.push('부품 그림 없음: ' + m[1]);
for (const c of new Function(fx.match(/const PEDAL = .*/)[0] + ';return Object.values(PEDAL);')()) for (const k of ['pedal-', 'body-']) if (!fs.existsSync(path.join(dir, '../img/part', k + c + '.webp'))) bad.push('페달 그림 없음: ' + k + c);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
const song = { nextId: 1, key: 2, scale: 0 }, ir = process.argv[2] || '/ir';
const at = (f, how) => { const v = fxDefaults(f.id); if (how) for (const q of f.p) if (q.k) { const t = how === 1 ? 0 : how === 2 ? 1 : rnd(); if (q.beat) v[q.k] = [0.25, 0.5, 0.75, 1, 2][Math.min(4, Math.floor(t * 5))]; else if (q.opts) v[q.k] = q.opts[Math.min(q.opts.length - 1, Math.floor(t * q.opts.length))][0]; else v[q.k] = q.min + (q.max - q.min) * t; } return v; };
const out = [];
for (const f of FXS) for (let how = 0; how < 6; how++) out.push('X ' + f.id + '/' + how + ' 1\n' + fxText({ u: 1, id: f.id, on: true, v: at(f, how), ir: IRS[0][0] }, 100, ir, song));
for (const p of PRESETS) { const c = chainFrom(song, p.c); out.push('X ' + p.id + '/p ' + c.length + '\n' + c.map((x) => fxText(x, 100, ir, song)).join('\n')); }
console.log(out.join('\n'));
