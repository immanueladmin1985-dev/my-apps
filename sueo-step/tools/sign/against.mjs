/* 만든 동작을 사전 영상에서 읽은 점과 바로 견줍니다: 손 높이, 손가락마다 편 정도, 다섯 손끝이 모인 정도.
   node against.mjs <동작 폴더> [낱말...]     읽은 점(S30 폴더)이 있는 컴퓨터에서만 됩니다(저장소에 넣지 않음).
   읽은 점도 틀릴 때가 있으므로, 걸린 것은 영상을 눈으로 보고 정합니다. 괜찮으면 signs.mjs 의 '영상봄' 에 까닭을 적습니다. */
import fs from 'node:fs';
import path from 'node:path';
import { person, frame, unpack, at, hand, sub, len, clamp } from './body.mjs';
import { SIGNS } from './signs.mjs';
/* 영상에서 읽은 손은 실제보다 오므라져 나와서, 맞게 만든 23개로 맞춘 줄긋기(기울기, 더함)로 바꾸어 견줌 */
const FIT = [null, [0.487, 0.628], [0.558, 0.567], [0.544, 0.472], [0.503, 0.396]], FITG = [0.31, 0.464];
const NM = ['5지', '1지', '2지', '3지', '4지'], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
/* 영상 쪽: 장면 v 앞뒤 세 장면의 가운데 값 */
function read(raw, v, s) {
  const A = raw.aspect, F = raw.frames, o = [];
  for (let i = Math.round(v) - 2; i <= Math.round(v) + 2; i++) {
    const f = F[clamp(i, 0, F.length - 1)], p = f.p; if (!p || !f.h || !f.h.length) continue;
    const sh = (p[11][1] + p[12][1]) / 2, mo = (p[9][1] + p[10][1]) / 2, hip = (p[23][1] + p[24][1]) / 2, wr = p[s === 'R' ? 16 : 15], ot = p[s === 'R' ? 15 : 16], d = (l, q) => Math.hypot((l[0][0] - q[0]) * A, l[0][1] - q[1]);
    const h = f.h.filter(x => d(x.l, wr) < d(x.l, ot)).sort((x, y) => d(x.l, wr) - d(y.l, wr))[0]; if (!h) continue;
    const y = (h.l[0][1] + h.l[5][1] + h.l[17][1]) / 3, w = h.w, pal = dist(w[0], w[9]);
    o.push({ 높이: y < sh ? (sh - y) / (sh - mo) : -(y - sh) / (hip - sh), 편: [0, 1, 2, 3, 4].map(k => dist(w[k * 4 + 4], w[0]) / pal), 모음: Math.max(...[8, 12, 16, 20].map(k => dist(w[4], w[k]))) / pal });
  }
  if (!o.length) return null; const g = k => med(o.map(k)); return { 높이: g(x => x.높이), 편: NM.map((_, k) => g(x => x.편[k])), 모음: g(x => x.모음) };
}
/* 아바타 쪽: 같은 값을 뼈와 손끝에서 */
function mine(p, B, s) {
  const h = hand(p, s), q = n => at(B, h, n), j = k => B[p.no[`${s}_Finger${k}`]].t, sh = (B[p.no.L_UpperArm].t[1] + B[p.no.R_UpperArm].t[1]) / 2, c = [0, 1, 2].map(i => (q('손목')[i] + j(1)[i] + j(4)[i]) / 3)[1], pal = len(sub(j(2), q('손목'))), up = 10.7, dn = sh - B[p.no.Hips ?? p.no.Pelvis ?? 0].t[1];
  return { 높이: c > sh ? (c - sh) / up : -(sh - c) / dn, 편: NM.map(n => len(sub(q(n + '끝'), q('손목'))) / pal), 모음: Math.max(...[1, 2, 3, 4].map(k => len(sub(q('5지끝'), q(NM[k] + '끝'))))) / pal };
}
const [dir, ...only] = process.argv.slice(2), p = person(process.env.WHO || 'woman'), D = process.env.S30 || '/home/user/w/s30', words = only.length ? only : Object.keys(SIGNS); let bad = 0;
for (const w of words) {
  const S = SIGNS[w], f = path.join(D, S.영상 + '.json'); if (!fs.existsSync(f)) continue;
  const raw = JSON.parse(fs.readFileSync(f, 'utf8')), m = unpack(fs.readFileSync(path.join(dir, S.영상 + '.json'), 'utf8')), out = [];
  for (const [n, s] of [['오른', 'R'], ['왼', 'L']]) for (const K of S[n] || []) {
    const v = K.v + (K.멈춤 || 0) / 2, r = read(raw, v, s); if (!r) continue; const i = clamp(Math.round((S.앞 ?? 5) + (v - S.시작) / raw.fps * 30 / (S.빠르기 || 1)), 0, m.frames - 1), a = mine(p, frame(p, m, i), s), e = [];
    if (Math.abs(a.높이 - r.높이) > (r.높이 > 0 ? 0.33 : 0.18)) e.push(`높이 영상 ${r.높이.toFixed(2)}, 아바타 ${a.높이.toFixed(2)}`);
    NM.forEach((q, k) => { if (!k) return; const x = a.편[k] * FIT[k][0] + FIT[k][1]; if (Math.abs(x - r.편[k]) > 0.45) e.push(`${q} 편 정도 영상 ${r.편[k].toFixed(2)}, 아바타 ${x.toFixed(2)}`); });
    const g = a.모음 * FITG[0] + FITG[1]; if (Math.abs(g - r.모음) > 0.45) e.push(`엄지에서 먼 손끝 영상 ${r.모음.toFixed(2)}, 아바타 ${g.toFixed(2)}`);
    if (e.length) out.push(`    ${n} ${K.v}: ${e.join(' / ')}`);
  }
  if (out.length) { bad++; console.log(`${S.영상봄 ? '· ' : '✗ '}${w}${S.영상봄 ? ' (눈으로 봄: ' + S.영상봄 + ')' : ''}\n${out.join('\n')}`); }
}
console.log(`견준 수어 ${words.length}개, 다른 점이 있는 수어 ${bad}개`);
