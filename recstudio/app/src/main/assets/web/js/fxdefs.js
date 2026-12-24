'use strict';
/* 엔진에 보내는 값의 순서. cpp/core/fx.h 의 enum P 와 같아야 한다 */
const FXP = ['hpf', 'gate', 'low', 'lmid', 'mid', 'high', 'comp', 'deess', 'drive', 'chorus', 'echo', 'echoMs', 'echoFb', 'verb', 'verbSize', 'verbTone'];
const pct = (v) => Math.round(v * 100) + '%';
const db = (v) => (v > 0 ? '+' : '') + v + 'dB';

/* 바로 들리는 이펙트. k: 값 이름, on: 켤 때 처음 값 */
const FX = [
  { id: 'cut', name: '로우컷', hint: '웅웅거림 자르기', sub: [{ k: 'hpf', name: '이 높이 아래를 자르기', min: 40, max: 300, step: 5, def: 90, fmt: (v) => v + 'Hz' }], off: { hpf: 0 } },
  { id: 'gate', name: '노이즈 게이트', hint: '쉴 때 조용하게', sub: [{ k: 'gate', name: '이보다 작은 소리 줄이기', min: -60, max: -20, step: 1, def: -42, fmt: (v) => v + 'dB' }], off: { gate: -100 } },
  { id: 'eq', name: '이퀄라이저', hint: '음색 고르기', sub: [
    { k: 'low', name: '저음', min: -12, max: 12, step: 0.5, def: 0, fmt: db }, { k: 'lmid', name: '중저음', min: -12, max: 12, step: 0.5, def: -2, fmt: db },
    { k: 'mid', name: '중음', min: -12, max: 12, step: 0.5, def: 2, fmt: db }, { k: 'high', name: '고음', min: -12, max: 12, step: 0.5, def: 3, fmt: db }], off: { low: 0, lmid: 0, mid: 0, high: 0 } },
  { id: 'comp', name: '컴프레서', hint: '음량 고르게', sub: [{ k: 'comp', name: '세기', min: 0.05, max: 1, step: 0.05, def: 0.45, fmt: pct }], off: { comp: 0 } },
  { id: 'deess', name: '치찰음 줄이기', hint: '스, 츠 소리', sub: [{ k: 'deess', name: '세기', min: 0.05, max: 1, step: 0.05, def: 0.5, fmt: pct }], off: { deess: 0 } },
  { id: 'drive', name: '드라이브', hint: '따뜻하고 거칠게', sub: [{ k: 'drive', name: '세기', min: 0.05, max: 1, step: 0.05, def: 0.2, fmt: pct }], off: { drive: 0 } },
  { id: 'chorus', name: '코러스', hint: '여럿이 부른 듯이', sub: [{ k: 'chorus', name: '세기', min: 0.05, max: 1, step: 0.05, def: 0.4, fmt: pct }], off: { chorus: 0 } },
  { id: 'echo', name: '에코', hint: '메아리', sub: [{ k: 'echo', name: '세기', min: 0.05, max: 1, step: 0.05, def: 0.25, fmt: pct }, { k: 'echoBeat', name: '간격', beat: 1, def: 0.5 }, { k: 'echoFb', name: '되풀이', min: 0, max: 0.75, step: 0.05, def: 0.35, fmt: pct }], off: { echo: 0 } },
  { id: 'verb', name: '리버브', hint: '공간의 울림', sub: [{ k: 'verb', name: '세기', min: 0.05, max: 1, step: 0.05, def: 0.3, fmt: pct }, { k: 'verbSize', name: '공간 크기', min: 0, max: 1, step: 0.05, def: 0.5, fmt: pct }, { k: 'verbTone', name: '밝기', min: 0, max: 1, step: 0.05, def: 0.5, fmt: pct }], off: { verb: 0 } },
];
const BEATS = [[0.25, '1/16'], [0.5, '1/8'], [0.75, '점 1/8'], [1, '1/4'], [2, '1/2']];

/* 묶음 설정: 켤 이펙트와 값 */
const PRESETS = [
  ['원음', {}],
  ['맑은 노래', { cut: { hpf: 95 }, eq: { low: -1, lmid: -3, mid: 2, high: 4 }, comp: { comp: 0.45 }, deess: { deess: 0.45 }, verb: { verb: 0.22, verbSize: 0.45, verbTone: 0.6 } }],
  ['따뜻한 노래', { cut: { hpf: 80 }, eq: { low: 2, lmid: -1.5, mid: 0.5, high: 1 }, comp: { comp: 0.4 }, drive: { drive: 0.15 }, verb: { verb: 0.25, verbSize: 0.5, verbTone: 0.35 } }],
  ['발라드', { cut: { hpf: 90 }, eq: { low: 0, lmid: -3, mid: 2, high: 4.5 }, comp: { comp: 0.55 }, deess: { deess: 0.5 }, echo: { echo: 0.14, echoBeat: 1, echoFb: 0.3 }, verb: { verb: 0.38, verbSize: 0.75, verbTone: 0.55 } }],
  ['말소리', { cut: { hpf: 100 }, gate: { gate: -46 }, eq: { low: -2, lmid: -2, mid: 3, high: 2 }, comp: { comp: 0.65 }, deess: { deess: 0.4 } }],
  ['큰 홀', { cut: { hpf: 100 }, eq: { low: 0, lmid: -2, mid: 1, high: 2 }, comp: { comp: 0.35 }, verb: { verb: 0.55, verbSize: 0.95, verbTone: 0.45 } }],
  ['겹친 목소리', { cut: { hpf: 110 }, comp: { comp: 0.45 }, chorus: { chorus: 0.6 }, verb: { verb: 0.25, verbSize: 0.5, verbTone: 0.5 } }],
  ['악기', { cut: { hpf: 60 }, eq: { low: 0, lmid: -2, mid: 1, high: 2.5 }, comp: { comp: 0.3 }, verb: { verb: 0.18, verbSize: 0.35, verbTone: 0.55 } }],
  ['라디오', { cut: { hpf: 300 }, eq: { low: -12, lmid: 2, mid: 8, high: -10 }, comp: { comp: 0.8 }, drive: { drive: 0.45 } }],
];

function fxDefaults(id) { const o = {}; for (const s of FX.find((f) => f.id === id).sub) o[s.k] = s.def; return o; }
function presetFx(p) { const fx = {}; for (const id in p) fx[id] = Object.assign({ on: true }, fxDefaults(id), p[id]); return fx; }

/* 트랙의 이펙트 설정을 엔진이 받는 숫자 줄로 바꾼다 */
function fxLine(t, bpm) {
  const v = { hpf: 0, gate: -100, low: 0, lmid: 0, mid: 0, high: 0, comp: 0, deess: 0, drive: 0, chorus: 0, echo: 0, echoMs: 350, echoFb: 0.35, verb: 0, verbSize: 0.5, verbTone: 0.5 };
  for (const f of FX) { const x = t.fx[f.id]; if (x && x.on) for (const s of f.sub) if (x[s.k] != null) v[s.k] = x[s.k]; }
  if (t.fx.echo && t.fx.echo.on) v.echoMs = clamp(60000 / bpm * (t.fx.echo.echoBeat || 0.5), 20, 1900);
  return FXP.map((k) => +v[k].toFixed(4)).join(' ');
}

/* 전체 소리 다듬기 */
const MASTERS = [
  ['그대로', { low: 0, mid: 0, high: 0, comp: 0, loud: 0 }],
  ['고르게', { low: 0.5, mid: 0, high: 1, comp: 0.5, loud: 3 }],
  ['따뜻하게', { low: 2.5, mid: -0.5, high: -1, comp: 0.4, loud: 2.5 }],
  ['또렷하게', { low: 0, mid: 1, high: 3.5, comp: 0.4, loud: 3 }],
  ['크게', { low: 1.5, mid: 0, high: 2, comp: 0.8, loud: 7 }],
];
function masterLine(m) {
  const p = (MASTERS.find((x) => x[0] === m.preset) || MASTERS[0])[1], a = m.amount;
  return [m.vol, p.low * a, p.mid * a, p.high * a, p.comp * a, p.loud * a].map((v) => +v.toFixed(4)).join(' ');
}
const KEYS = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'];
const KEYS_EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SCALE_NAMES = [[0, '장조'], [1, '단조'], [2, '모든 음']];
