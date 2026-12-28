/* 채점용 움직임 견본(js/words-default.js 의 WORD_TPL)을 사전 영상의 점 json 에서 만듭니다(개발용).
   쓰는 법: node tools/dict-template.mjs <점 json 폴더> <낱말=영상 번호>...   → 붙여 넣을 줄을 내보냄
            node tools/dict-template.mjs <점 json 폴더> --test <낱말>...       → 이미 있는 견본과 견주어 봄
   앱의 채점 코드(js/grade.js)를 그대로 써서 숫자 23개를 만들고, 장면은 영상의 18%~88% 를 8등분한 것입니다(tools/frames.html 과 같음). */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, items } from './avatar-node.mjs';
globalThis.window = {}; globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const src = fs.readFileSync(path.join(ROOT, 'js/words-default.js'), 'utf8') + '\n' + fs.readFileSync(path.join(ROOT, 'js/grade.js'), 'utf8').split('/* 내 손 견본')[0];
const G = new Function(src + '\nreturn { WORD_TPL, sgBody, sgFrame, sgDtw, sgVariants };')();
const XY = a => a.map(p => ({ x: p[0], y: p[1], z: p[2] }));
export function template(raw) {
  const F = raw.frames, H = 466, W = Math.round(H * raw.aspect), out = [];
  for (let k = 0; k < 8; k++) {
    const f = F[Math.round((0.18 + 0.7 * k / 7) * (F.length - 1))]; if (!f || !f.p) continue;
    const P = XY(f.p), B = G.sgBody(P, W, H, true); if (!B) continue;
    const r = G.sgFrame(f.h.map(h => XY(h.l)), [B.s[0], B.s[1] - 1.08 * B.u, B.u], P, W, H, true); if (r) out.push(r.map(h => (h ? h.map(v => Math.round(v * 100) / 100) : 0)));
  }
  return out;
}
const arg = process.argv.slice(2), dir = arg.shift(), test = arg[0] === '--test'; if (test) arg.shift();
const by = new Map(items().map(i => [i.w, i])), read = v => JSON.parse(fs.readFileSync(path.join(dir, v.split('/').pop() + '.json'), 'utf8'));
for (const a of arg) {
  const [w, v] = a.split('='), t = template(read(v || by.get(w).v));
  const D = Object.keys(G.WORD_TPL).map(k => [k.slice(2), Math.min(...G.sgVariants(k).map(q => G.sgDtw(t, q).d))]).sort((x, y) => x[1] - y[1]);
  if (test) console.log(w, '장면', t.length, '앱 견본', G.WORD_TPL['w:' + w] && G.WORD_TPL['w:' + w].length, '순위', D.findIndex(x => x[0] === w) + 1, D.slice(0, 3).map(x => x[0] + ' ' + x[1].toFixed(2)).join(', '));
  else { console.log(`  ${JSON.stringify('w:' + w)}: ${JSON.stringify(t)},`); console.error(w, '장면', t.length, '가장 가까운 다른 낱말', D.slice(0, 3).map(x => x[0] + ' ' + x[1].toFixed(2)).join(', ')); }
}
