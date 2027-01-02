/* 점검이 진짜로 잡는지 시험: 맞게 적은 수어를 일부러 틀리게 만들어 check.mjs 에 걸리는지 봅니다.  node trip.mjs */
import { SIGNS } from './signs.mjs';
import { make, pack } from './make.mjs';
import { look, test, common } from './check.mjs';
import { person, unpack } from './body.mjs';
import { shape } from './pose.mjs';
const p = person('woman'), cp = o => JSON.parse(JSON.stringify(o)), each = (S, f) => { for (const h of ['오른', '왼']) (S[h] || []).forEach(f); return S; };
const caught = (word, S, hurt) => { const w = unpack(pack(make(word, S, p).motion)); if (hurt) hurt(w); const L = look(p, w), K = [S.오른, S.왼].filter(Boolean).flat(), v0 = Math.min(...K.map(k => k.v)), v1 = Math.max(...K.map(k => k.v + (k.멈춤 || 0))), F = v => (S.앞 ?? 5) + (v - S.시작) * (w.ab[1] - w.ab[0]) / (v1 - v0); if (S.확인.some(c => !test(L, c, F).ok)) return true; const g = common(L, ['R', 'L'].filter(s => S[s === 'R' ? '오른' : '왼'])); return g.떨림 > 1 || g.얼굴속 > 1.3 || g.몸속 > 1.5 || g.손속 > 1.2 || g.빠르기 > 9 || g.손목꺾임 > 63; };
const T = {
  '닿는 곳에서 3cm 뗌': [w => SIGNS[w].확인.some(c => c.닿음 && c.얼굴), S => each(S, k => { if (k.자리?.얼굴) k.자리.띄움 = (k.자리.띄움 || 0) + 3; })],
  '닿는 곳을 아래로 4cm': [w => SIGNS[w].확인.some(c => (c.닿음 || c.스침) && c.얼굴), S => each(S, k => { if (k.자리?.얼굴) k.자리.옮김 = [0, 1, 2].map(i => (k.자리.옮김 || [0, 0, 0])[i] + (i === 1 ? -4 : 0)); })],
  '굽힘을 반으로': [w => SIGNS[w].확인.some(c => c.굽힘 || c.펴기), S => each(S, k => { if (k.손) { const s = shape(k.손); k.손 = { 손가락: s.손가락.map(a => a.map(x => x * 0.4)), 벌림: s.벌림, 엄지: { ...s.엄지, 굽힘: s.엄지.굽힘.map(x => x * 0.4) } }; } })],
  '손바닥을 뒤집음': [w => SIGNS[w].확인.some(c => c.바닥), S => each(S, k => { if (k.바닥) k.바닥 = k.바닥.map(x => -x); })],
  '되풀이를 한 번 더': [w => ['질투', '우유', '공', '무엇', '토끼', '별', '배우다', '의사'].includes(w), S => { for (const h of ['오른', '왼']) { const K = S[h]; if (!K || K.length < 4) continue; const a = K.at(-2), b = K.at(-1), full = {}; K.forEach(k => Object.assign(full, k)); const dt = b.v - a.v, pa = { ...(K.slice(0, -1).reduce((o, k) => Object.assign(o, k), {})), 멈춤: 0 }; K.push({ ...pa, v: b.v + (b.멈춤 || 0) + dt }, { ...full, v: b.v + (b.멈춤 || 0) + dt * 2, 멈춤: 1 }); S.끝 += dt * 2 + 4; } return S; }],
  '손을 7cm 낮춤': [w => SIGNS[w].확인.some(c => c.높이), S => each(S, k => { if (k.자리?.몸) k.자리.몸 = [k.자리.몸[0], k.자리.몸[1] - 7, k.자리.몸[2]]; })],
  '모은 손끝을 벌림': [w => SIGNS[w].확인.some(c => c.모음), S => each(S, k => { if (k.손 === '손끝모음') k.손 = '뾰족손'; })],
  '쥐는 손을 덜 쥠': [w => SIGNS[w].확인.some(c => c.쥠), S => each(S, k => { if (k.손 === '쥔손') k.손 = '모은주먹'; })],
  '살짝 굽힐 손을 꽉 쥠': [w => SIGNS[w].확인.some(c => c.안쥠), S => each(S, k => { const s = k.손 && shape(k.손); if (s && s.손가락[1][1] > 40) k.손 = '주먹'; })],
  '세울 엄지를 접고 새끼를 세움': [w => w === '사진사', S => each(S, k => { if (k.v === 73) { k.바닥 = k.바닥.map(x => -x); } })],
  '손목을 크게 꺾음': [w => ['토끼', 'ㅕ', '무엇', '있다', '6', '사진사'].includes(w), S => each(S, k => { if (k.끝) k.끝 = [-k.끝[0], -k.끝[1], k.끝[2]]; })],
  '잘게 떨게 함': [() => true, S => S, w => { const n = w.q.length / w.frames / 4, k = 0; for (let f = 0; f < w.frames; f++) for (const b of BONES) { const i = (f * n + b) * 4, a = 0.035 * Math.sin(f * 1.6), c = Math.cos(a / 2), s = Math.sin(a / 2), q = [w.q[i], w.q[i + 1], w.q[i + 2], w.q[i + 3]]; w.q[i] = q[0] * c + q[1] * s; w.q[i + 1] = q[1] * c - q[0] * s; w.q[i + 2] = q[2] * c + q[3] * s; w.q[i + 3] = q[3] * c - q[2] * s; } }]
};
const BONES = ['L_UpperArm', 'R_UpperArm'].map(b => p.rig.bones.indexOf(b)); let miss = 0;
for (const [name, [pick, hurt, late]] of Object.entries(T)) { const W = Object.keys(SIGNS).filter(pick), no = W.filter(w => { try { return !caught(w, hurt(cp(SIGNS[w])), late); } catch (e) { console.log('  만들지 못함:', w, e.message); return true; } }); miss += no.length; console.log(`${name}: ${W.length}개 가운데 ${W.length - no.length}개 잡음${no.length ? ' (놓침: ' + no.join(', ') + ')' : ''}`); }
process.exitCode = miss ? 1 : 0;
