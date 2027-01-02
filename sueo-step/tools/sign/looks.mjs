/* 괜찮다고 한 수어가 화면에서 그대로인지 봅니다. 동작 파일이 같아도 아바타의 몸, 손, 얼굴이 바뀌면 닿는 자리가 달라지므로,
   파일이 아니라 아바타의 살갗에서 잰 손끝 자리를 적어 두고 견줍니다.
   node looks.mjs                : 달라진 수어가 있으면 이름과 얼마나 달라졌는지 적고 1로 끝남
   node looks.mjs save [낱말…]   : 지금 모습을 괜찮은 모습으로 적어 둠(사용자가 보고 괜찮다고 한 뒤에만) */
import fs from 'node:fs';
import { ROOT, person, frame, unpack, at, hand, sub, len, Q } from './body.mjs';
const J = new URL('./looks.json', import.meta.url), KEEP = JSON.parse(fs.readFileSync(new URL('../follow/keep.json', import.meta.url), 'utf8')), DIR = process.env.MOT || ROOT + 'avatar/motions/mina/';
const PT = ['5지끝', '1지끝', '2지끝', '3지끝', '4지끝', '손바닥', '손등'], LIMIT = 0.5, b64 = a => Buffer.from(a.buffer).toString('base64'), un = t => { const b = Buffer.from(t, 'base64'); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
/* 손끝을 머리와 몸에서 본 자리로(0.1cm 단위). 두 손이 가까우면 그 사이가 어긋난 것도 드러남 */
export function trace(p, w) { const o = []; for (let f = w.ab[0]; f <= w.ab[1]; f += 4) { const B = frame(p, w, f), h = B[p.no.Head]; for (const s of 'RL') for (const n of PT) { const q = at(B, hand(p, s), n), v = Q.rot(Q.inv(h.q), sub(q, h.t)); o.push(...v.map(x => Math.round(x * 10))); } } return Int16Array.from(o); }
const P = ['woman', 'man'].map(person), old = fs.existsSync(J) ? JSON.parse(fs.readFileSync(J, 'utf8')) : {}, [, , cmd, ...L] = process.argv, now = id => { const w = unpack(fs.readFileSync(DIR + id + '.json', 'utf8')); return P.map(p => trace(p, w)); };
if (cmd === 'save') { for (const w of L.length ? L : Object.keys(KEEP)) old[w] = [KEEP[w][0], ...now(KEEP[w][0]).map(b64)]; fs.writeFileSync(J, '{\n' + Object.entries(old).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n'); console.log('모습을 적어 둔 수어', Object.keys(old).length); } else {
  const bad = [], miss = Object.keys(KEEP).filter(w => !old[w]); for (const [w, [id, ...T]] of Object.entries(old)) { const N = now(id); let m = 0, at1 = ''; N.forEach((a, i) => { const b = un(T[i]); if (a.length !== b.length) { m = 99; at1 = '길이가 다름'; return; } for (let k = 0; k < a.length; k += 3) { const d = Math.hypot(a[k] - b[k], a[k + 1] - b[k + 1], a[k + 2] - b[k + 2]) / 10; if (d > m) { m = d; const c = k / 3, r = PT.length * 2; at1 = `${P[i].who === 'man' ? '남자' : '여자'} ${c % r < PT.length ? '오른' : '왼'} ${PT[c % PT.length]}, ${Math.floor(c / r) * 4 + 1}번째 장면`; } } }); if (m > (+process.env.LIMIT || LIMIT)) bad.push([w, m, at1]); }
  console.log(`괜찮다고 한 수어 ${Object.keys(old).length}개 가운데 모습이 달라진 것 ${bad.length}개`); for (const [w, m, a] of bad.sort((x, y) => y[1] - x[1]).slice(0, 30)) console.log('  ', w, m.toFixed(1) + 'cm', a); if (miss.length) console.log('모습을 아직 안 적은 수어', miss.join(' ')); process.exitCode = bad.length || miss.length ? 1 : 0;
}
