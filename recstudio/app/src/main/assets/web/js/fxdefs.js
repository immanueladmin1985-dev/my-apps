'use strict';
/* 이펙트 목록. 값(p)의 순서는 cpp/core/fxlib.cpp 가 받는 순서와 같아야 한다. 여덟 개까지 */
const pct = (v) => Math.round(v * 100) + '%';
const db = (v) => (v > 0 ? '+' : '') + Math.round(v * 10) / 10 + 'dB';
const hz = (v) => v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'kHz' : Math.round(v) + 'Hz';
const msf = (v) => Math.round(v) + 'ms';
const semi = (v) => (v > 0 ? '+' : '') + v + '반음';
const P = (k, name, min, max, step, def, fmt) => ({ k, name, min, max, step, def, fmt });
const amt = (k, name, def) => P(k, name, 0, 1, 0.01, def, pct);
const fixed = (v) => ({ fix: v });
const beat = (k, name, def) => ({ k, name, beat: 1, def });
const pickOf = (k, name, opts, def) => ({ k, name, opts, def });
const BEATS = [[0.25, '1/16'], [0.5, '1/8'], [0.75, '점 1/8'], [1, '1/4'], [2, '1/2']];
const FX_GROUPS = ['울림', '메아리', '음색', '음량', '움직임', '거칠기', '소리 바꾸기'];
const eq8 = ['70', '160', '350', '800', '1.8k', '4k', '8k', '13k'];

const FXS = [
  { id: 'verb', g: '울림', name: '리버브', hint: '방부터 성당까지 공간의 울림', p: [amt('mix', '양', 0.3), P('width', '너비', 0, 1.5, 0.01, 1, pct), amt('size', '크기', 0.5), P('damp', '울림 어둡게', 800, 16000, 100, 6800, hz), pickOf('kind', '종류', [[0, '방'], [1, '홀'], [2, '성당'], [3, '판 울림']], 1)] },
  { id: 'space', g: '울림', name: '실제 공간', hint: '진짜 성당과 강당에서 잰 울림', ir: 1, p: [amt('mix', '양', 0.35), P('width', '너비', 0, 1.5, 0.01, 1, pct), P('damp', '울림 어둡게', 1000, 16000, 100, 16000, hz), P('pre', '늦게 시작', 0, 150, 1, 0, msf)] },
  { id: 'plate', g: '울림', name: '스튜디오 판 울림', hint: '매끈하고 화사한 울림', p: [fixed(1), amt('damp', '어둡게', 0.5), fixed(1), amt('pre', '늦게 시작', 0), amt('mix', '양', 0.25)] },
  { id: 'galaxy', g: '울림', name: '우주 울림', hint: '끝없이 퍼지는 울림', p: [amt('rep', '새 소리 섞이기', 0.5), amt('bright', '밝기', 0.5), amt('det', '일렁임', 0.4), fixed(1), amt('big', '크기', 0.6), amt('mix', '양', 0.3)] },
  { id: 'echo', g: '메아리', name: '에코', hint: '박자에 맞춘 메아리', p: [amt('mix', '양', 0.25), beat('beat', '간격', 0.5), P('fb', '되풀이', 0, 0.85, 0.01, 0.35, pct), P('tone', '밝기', 0.08, 1, 0.01, 0.42, pct), pickOf('mode', '방식', [[0, '좌우 번갈아'], [1, '제자리']], 0)] },
  { id: 'tapeecho', g: '메아리', name: '테이프 에코', hint: '낡은 기계의 따뜻한 메아리', p: [amt('time', '간격', 0.45), amt('fb', '되풀이', 0.35), amt('tone', '음색', 0.5), fixed(0), amt('flut', '흔들림', 0.1), amt('mix', '양', 0.25)] },
  { id: 'eq', g: '음색', name: '이퀄라이저', hint: '저음, 중음, 고음', p: [P('low', '저음', -12, 12, 0.5, 0, db), P('lmid', '중저음', -12, 12, 0.5, 0, db), P('mid', '중음', -12, 12, 0.5, 0, db), P('high', '고음', -12, 12, 0.5, 0, db)] },
  { id: 'eq8', g: '음색', name: '8칸 이퀄라이저', hint: '더 잘게 나눈 음색', bars: 1, p: eq8.map((n, i) => P('b' + i, n, -12, 12, 0.5, 0, db)) },
  { id: 'cut', g: '음색', name: '저음·고음 자르기', hint: '웅웅거림과 쉭쉭거림 없애기', p: [P('hpf', '이 아래 자르기', 0, 600, 5, 90, (v) => v < 16 ? '안 함' : hz(v)), P('lpf', '이 위 자르기', 1000, 20000, 100, 20000, (v) => v > 19800 ? '안 함' : hz(v))] },
  { id: 'air', g: '음색', name: '공기감', hint: '맑고 가까운 높은 소리', p: [amt('air', '공기감', 0.65), fixed(0.5), fixed(0.52), fixed(0)] },
  { id: 'far', g: '음색', name: '멀리서', hint: '거리를 두고 들리게', p: [amt('atm', '거리', 0.6), amt('dark', '어둡게', 0.6), amt('mix', '양', 0.6)] },
  { id: 'wah', g: '음색', name: '와우', hint: '세게 불면 열리는 소리', p: [P('sens', '민감하게', 0.1, 3, 0.05, 1, (v) => v.toFixed(2)), P('base', '낮은 끝', 200, 1200, 10, 400, hz), P('res', '또렷함', 1, 10, 0.1, 4, (v) => v.toFixed(1)), amt('mix', '양', 0.8)] },
  { id: 'comp', g: '음량', name: '컴프레서', hint: '크고 작은 소리를 고르게', p: [amt('amt', '세기', 0.45)] },
  { id: 'comp2', g: '음량', name: '세밀한 컴프레서', hint: '값을 하나하나 정하기', p: [P('th', '누르기 시작', -48, 0, 1, -20, db), P('ratio', '비율', 1, 20, 0.1, 3, (v) => v.toFixed(1) + ':1'), P('att', '누르는 빠르기', 1, 100, 1, 12, msf), P('rel', '푸는 빠르기', 20, 800, 5, 160, msf), P('gain', '올리기', 0, 18, 0.5, 3, db)] },
  { id: 'soft', g: '음량', name: '부드러운 컴프레서', hint: '티 나지 않게 정돈', p: [amt('amt', '세기', 0.4), fixed(0.5), amt('mix', '양', 1)] },
  { id: 'press', g: '음량', name: '꽉 누르기', hint: '단단하고 가까운 소리', p: [amt('amt', '세기', 0.35), amt('speed', '빠르기', 0.25), fixed(1), fixed(0.5), fixed(0.5), amt('mix', '양', 1)] },
  { id: 'gate', g: '음량', name: '노이즈 게이트', hint: '쉴 때 조용하게', p: [P('th', '이보다 작으면 줄이기', -65, -20, 1, -46, db)] },
  { id: 'deess', g: '음량', name: '쉭 소리 줄이기', hint: '거친 숨소리와 스, 츠 소리', p: [amt('amt', '세기', 0.5)] },
  { id: 'limit', g: '음량', name: '리미터', hint: '크게 하되 찢어지지 않게', p: [P('in', '올리기', 0, 18, 0.5, 4, db), P('ceil', '가장 큰 소리', -12, 0, 0.5, -1, db), P('rel', '푸는 빠르기', 20, 600, 5, 120, msf)] },
  { id: 'podcast', g: '음량', name: '방송용 정돈', hint: '말소리를 한 번에 고르게', p: [amt('amt', '세기', 0.5), amt('mix', '양', 1)] },
  { id: 'chorus', g: '움직임', name: '코러스', hint: '여럿이 함께 내는 듯이', p: [amt('mix', '양', 0.4), P('rate', '빠르기', 0.2, 4, 0.05, 1, (v) => v.toFixed(2) + '배')] },
  { id: 'ensemble', g: '움직임', name: '앙상블', hint: '넓게 퍼지는 합주 느낌', p: [amt('dep', '깊이', 0.4), amt('mix', '양', 0.5)] },
  { id: 'flanger', g: '움직임', name: '플랜저', hint: '비행기가 지나가는 듯이', p: [P('rate', '빠르기', 0.05, 3, 0.05, 0.2, (v) => v.toFixed(2) + 'Hz'), amt('dep', '깊이', 0.7), P('fb', '또렷함', 0, 0.9, 0.01, 0.5, pct), amt('mix', '양', 0.5)] },
  { id: 'phaser', g: '움직임', name: '페이저', hint: '천천히 도는 소리', p: [P('rate', '빠르기', 0.05, 4, 0.05, 0.4, (v) => v.toFixed(2) + 'Hz'), amt('dep', '깊이', 0.7), P('fb', '또렷함', 0, 0.9, 0.01, 0.35, pct), amt('mix', '양', 0.5)] },
  { id: 'trem', g: '움직임', name: '트레몰로', hint: '음량이 박자에 맞춰 떨리게', p: [beat('beat', '간격', 0.25), amt('dep', '깊이', 0.5), amt('hard', '뚝뚝 끊기', 0)] },
  { id: 'vibrato', g: '움직임', name: '비브라토', hint: '음이 떨리게', p: [P('rate', '빠르기', 1, 10, 0.1, 5, (v) => v.toFixed(1) + 'Hz'), amt('dep', '깊이', 0.25)] },
  { id: 'autopan', g: '움직임', name: '좌우 오가기', hint: '왼쪽과 오른쪽을 오가게', p: [beat('beat', '간격', 2), amt('dep', '깊이', 0.6), amt('hard', '뚝뚝 끊기', 0)] },
  { id: 'wide', g: '움직임', name: '좌우 넓히기', hint: '가운데 뭉친 소리를 벌리기', p: [P('w', '너비', 0, 2, 0.01, 1.3, pct), amt('mono', '한쪽 녹음도 벌리기', 0.4)] },
  { id: 'tape', g: '거칠기', name: '테이프', hint: '녹음기의 따뜻한 느낌', p: [P('in', '세기', 0.3, 0.8, 0.01, 0.5, pct), fixed(0.5), fixed(0.5), amt('flut', '흔들림', 0.2), fixed(0.5), fixed(0.5), amt('bump', '저음 불룩하게', 0.4), fixed(0.5)] },
  { id: 'tube', g: '거칠기', name: '진공관', hint: '부드럽고 도톰하게', p: [P('in', '세기', 0.2, 0.9, 0.01, 0.5, pct), amt('tube', '진공관 느낌', 0.5)] },
  { id: 'dense', g: '거칠기', name: '두께 더하기', hint: '얇은 소리를 두껍게', p: [amt('amt', '두께', 0.35), amt('hp', '저음은 그대로', 0), fixed(1), amt('mix', '양', 0.7)] },
  { id: 'drive', g: '거칠기', name: '드라이브', hint: '조금 거칠게', p: [amt('amt', '세기', 0.2)] },
  { id: 'amp', g: '거칠기', name: '기타 앰프', hint: '전자 기타를 앰프에 꽂은 듯이', p: [amt('gain', '세기', 0.4), amt('tone', '음색', 0.5), fixed(0.8), amt('mix', '양', 1)] },
  { id: 'crush', g: '거칠기', name: '옛날 게임기', hint: '낮은 음질로 바꾸기', p: [P('bits', '거친 정도', 3, 14, 0.5, 8, (v) => v + '비트'), P('rate', '음질', 2000, 24000, 100, 11000, hz), amt('mix', '양', 1)] },
  { id: 'phone', g: '거칠기', name: '전화기', hint: '좁고 멀리서 들리는 소리', p: [P('lo', '낮은 끝', 100, 1000, 10, 420, hz), P('hi', '높은 끝', 1500, 8000, 50, 3200, hz), amt('drive', '거칠게', 0.25), amt('mix', '양', 1)] },
  { id: 'pitch', g: '소리 바꾸기', name: '높이와 화음', hint: '높이를 바꾸거나 화음 더하기', p: [P('a', '첫째 높이', -12, 12, 1, 4, semi), P('b', '둘째 높이', -12, 12, 1, 7, semi), P('bv', '둘째 크기', 0, 1, 0.01, 0, pct), P('dry', '원래 소리', 0, 1, 0.01, 1, pct), P('av', '첫째 크기', 0, 1, 0.01, 0.5, pct)] },
  { id: 'double', g: '소리 바꾸기', name: '겹쳐 내기', hint: '한 번 더 연주한 듯이', p: [amt('mix', '양', 0.5), P('time', '벌어진 시간', 8, 60, 1, 20, msf), amt('det', '음정 차이', 0.4)] },
  { id: 'robot', g: '소리 바꾸기', name: '로봇', hint: '기계 같은 소리', p: [P('hz', '높이', 40, 400, 1, 90, hz), amt('metal', '금속 느낌', 0.5), amt('mix', '양', 1)] },
];
const fxOf = (id) => FXS.find((f) => f.id === id);

/* 앱에 들어 있는 실제 공간의 울림 (assets/ir, 출처는 LICENSES.txt) */
const IRS = [['minster.wav', '큰 대성당'], ['mausoleum.wav', '돔 건물'], ['chapel.wav', '대성당 옆방'], ['stpatrick.wav', '시골 성당'], ['standrew.wav', '돌로 지은 성당'], ['stlawrence.wav', '작은 성당'], ['clubhall.wav', '강당'],
  ['office.wav', '넓은 사무실'], ['parking.wav', '지하 주차장'], ['bedroom.wav', '빈 방'], ['stairs.wav', '계단'], ['cairn.wav', '돌방'], ['piano.wav', '피아노 속']];

/* 추천 묶음. c: [이펙트, 값] 을 이을 차례대로. 그림은 사용자가 만든 것 (img/) */
const CATS = [['flute', '팬플룻'], ['space', '공간'], ['mood', '느낌'], ['inst', '악기'], ['voice', '노래'], ['talk', '말소리']];
const PRESETS = [
  { id: 'f-clear', cat: 'flute', name: '맑은 팬플룻', c: [['cut', { hpf: 170 }], ['eq', { low: -1, lmid: -1.5, mid: 0.5, high: 1.5 }], ['comp2', { th: -22, ratio: 2.2, att: 18, rel: 200, gain: 2 }], ['verb', { mix: 0.24, size: 0.5, damp: 9000, kind: 1 }]] },
  { id: 'f-warm', cat: 'flute', name: '따뜻한 팬플룻', c: [['cut', { hpf: 130, lpf: 13000 }], ['eq', { low: 1, lmid: 2, mid: -1.5, high: -2.5 }], ['tape', { in: 0.48, flut: 0.1, bump: 0.3 }], ['comp2', { th: -22, ratio: 2, att: 25, rel: 240, gain: 1.5 }], ['plate', { damp: 0.65, pre: 0.08, mix: 0.2 }]] },
  { id: 'f-forest', cat: 'flute', name: '숲속 팬플룻', c: [['cut', { hpf: 170 }], ['eq', { low: 0, lmid: -1, mid: -1, high: 1 }], ['double', { mix: 0.25, time: 24, det: 0.25 }], ['echo', { mix: 0.16, beat: 1, fb: 0.3, tone: 0.3, mode: 0 }], ['verb', { mix: 0.34, size: 0.45, damp: 6000, kind: 2, width: 1.2 }]] },
  { id: 'f-andes', cat: 'flute', name: '산골 메아리', c: [['cut', { hpf: 190 }], ['comp2', { th: -20, ratio: 2, att: 20, rel: 220, gain: 1.5 }], ['echo', { mix: 0.26, beat: 2, fb: 0.42, tone: 0.2, mode: 0 }], ['space', { mix: 0.24, damp: 9000, pre: 30 }, 'mausoleum.wav']] },
  { id: 'p-room', cat: 'space', name: '작은 방', c: [['verb', { mix: 0.3, size: 0.45, damp: 6500, kind: 0 }]] },
  { id: 'p-hall', cat: 'space', name: '콘서트홀', c: [['cut', { hpf: 70 }], ['space', { mix: 0.34, damp: 14000, pre: 12 }, 'clubhall.wav'], ['verb', { mix: 0.14, size: 0.6, damp: 8000, kind: 1 }]] },
  { id: 'p-church', cat: 'space', name: '대성당', c: [['cut', { hpf: 90 }], ['space', { mix: 0.38, damp: 12000, pre: 24 }, 'minster.wav']] },
  { id: 'p-cave', cat: 'space', name: '동굴', c: [['cut', { hpf: 90 }], ['echo', { mix: 0.2, beat: 0.5, fb: 0.45, tone: 0.15, mode: 0 }], ['verb', { mix: 0.48, size: 0.75, damp: 2600, kind: 2, width: 1.3 }]] },
  { id: 'm-radio', cat: 'mood', name: '옛날 라디오', c: [['phone', { lo: 300, hi: 4200, drive: 0.3, mix: 1 }], ['press', { amt: 0.4 }], ['verb', { mix: 0.08, size: 0.3, damp: 3000, kind: 0 }]] },
  { id: 'm-tape', cat: 'mood', name: '카세트테이프', c: [['tape', { in: 0.6, flut: 0.45, bump: 0.6 }], ['cut', { hpf: 60, lpf: 9500 }], ['soft', { amt: 0.4 }]] },
  { id: 'm-phone', cat: 'mood', name: '전화기', c: [['phone', { lo: 450, hi: 3000, drive: 0.35, mix: 1 }], ['crush', { bits: 10, rate: 9000, mix: 0.5 }]] },
  { id: 'm-dream', cat: 'mood', name: '꿈속', c: [['cut', { hpf: 120 }], ['ensemble', { dep: 0.45, mix: 0.45 }], ['echo', { mix: 0.22, beat: 0.75, fb: 0.45, tone: 0.35, mode: 0 }], ['galaxy', { big: 0.75, det: 0.5, mix: 0.36 }]] },
  { id: 'i-acoustic', cat: 'inst', name: '통기타', c: [['cut', { hpf: 75 }], ['eq', { low: 0, lmid: -2.5, mid: 1, high: 2.5 }], ['soft', { amt: 0.4 }], ['verb', { mix: 0.18, size: 0.4, damp: 8000, kind: 0 }]] },
  { id: 'i-piano', cat: 'inst', name: '피아노', c: [['eq', { low: 1, lmid: -1.5, mid: 0.5, high: 1.5 }], ['soft', { amt: 0.3 }], ['verb', { mix: 0.22, size: 0.5, damp: 8500, kind: 1 }]] },
  { id: 'i-electric', cat: 'inst', name: '전자 기타', c: [['amp', { gain: 0.45, tone: 0.5 }], ['eq', { low: 0, lmid: -1, mid: 1.5, high: 0 }], ['echo', { mix: 0.14, beat: 0.75, fb: 0.3, tone: 0.4, mode: 0 }], ['plate', { mix: 0.16, damp: 0.5, pre: 0 }]] },
  { id: 'i-drum', cat: 'inst', name: '드럼', c: [['eq', { low: 2.5, lmid: -3, mid: 1, high: 2 }], ['press', { amt: 0.35, speed: 0.4, mix: 0.6 }], ['verb', { mix: 0.12, size: 0.3, damp: 9000, kind: 0 }]] },
  { id: 'v-clear', cat: 'voice', name: '맑은 노래', c: [['cut', { hpf: 95 }], ['eq', { low: -1, lmid: -3, mid: 2, high: 3 }], ['deess', { amt: 0.45 }], ['comp', { amt: 0.45 }], ['air', { air: 0.62 }], ['verb', { mix: 0.22, size: 0.45, damp: 8500, kind: 1 }]] },
  { id: 'v-warm', cat: 'voice', name: '따뜻한 노래', c: [['cut', { hpf: 80 }], ['eq', { low: 2, lmid: -1.5, mid: 0.5, high: 1 }], ['tube', { in: 0.5, tube: 0.5 }], ['comp', { amt: 0.4 }], ['verb', { mix: 0.25, size: 0.5, damp: 5000, kind: 1 }]] },
  { id: 'v-ballad', cat: 'voice', name: '발라드', c: [['cut', { hpf: 90 }], ['eq', { low: 0, lmid: -3, mid: 2, high: 4 }], ['deess', { amt: 0.5 }], ['comp', { amt: 0.55 }], ['echo', { mix: 0.14, beat: 1, fb: 0.3, tone: 0.42, mode: 0 }], ['verb', { mix: 0.36, size: 0.72, damp: 7500, kind: 1 }]] },
  { id: 'v-power', cat: 'voice', name: '힘 있는 노래', c: [['cut', { hpf: 100 }], ['eq', { low: 0, lmid: -2, mid: 3, high: 2.5 }], ['press', { amt: 0.45 }], ['dense', { amt: 0.3, mix: 0.5 }], ['double', { mix: 0.25, time: 18, det: 0.3 }], ['plate', { mix: 0.18, damp: 0.45, pre: 0.1 }]] },
  { id: 's-clear', cat: 'talk', name: '또렷한 말', c: [['cut', { hpf: 100 }], ['gate', { th: -50 }], ['eq', { low: -2, lmid: -2, mid: 3, high: 2 }], ['deess', { amt: 0.4 }], ['podcast', { amt: 0.5 }]] },
  { id: 's-whisper', cat: 'talk', name: '속삭임', c: [['cut', { hpf: 130 }], ['comp', { amt: 0.8 }], ['air', { air: 0.7 }], ['deess', { amt: 0.6 }], ['verb', { mix: 0.12, size: 0.3, damp: 9000, kind: 0 }]] },
  { id: 's-cast', cat: 'talk', name: '방송 진행', c: [['cut', { hpf: 80 }], ['eq', { low: 2.5, lmid: -3, mid: 2, high: 2 }], ['podcast', { amt: 0.65 }], ['limit', { in: 3, ceil: -1, rel: 120 }]] },
  { id: 's-robot', cat: 'talk', name: '로봇', c: [['robot', { hz: 95, metal: 0.55, mix: 0.9 }], ['comp', { amt: 0.5 }], ['verb', { mix: 0.12, size: 0.3, damp: 7000, kind: 3 }]] },
];

function fxDefaults(id) { const o = {}; for (const q of fxOf(id).p) if (q.k) o[q.k] = q.def; return o; }
/* 새 이펙트 하나. s 는 번호를 받을 곡 */
function newFx(s, id, v, ir, irn) { const f = fxOf(id), x = { u: s.nextId++, id, on: true, v: Object.assign(fxDefaults(id), v) }; if (f.ir) { x.ir = ir || IRS[0][0]; if (irn) x.irn = irn; } return x; }
function chainFrom(s, c) { return c.filter((a) => fxOf(a[0])).map((a) => { const x = newFx(s, a[0], a[1], a[2], a[4]); if (a[3] === false) x.on = false; return x; }); }
/* 묶음으로 저장할 모양 */
function chainPack(chain) { return chain.map((x) => [x.id, Object.assign({}, x.v), x.ir || null, x.on, x.irn || null]); }

/* 엔진이 받는 한 줄 */
function fxText(x, bpm, irDir) {
  const f = fxOf(x.id); if (!f) return '';
  const v = f.p.map((q) => {
    if (!q.k) return q.fix;
    const n = x.v[q.k] == null ? q.def : x.v[q.k];
    return q.beat ? clamp(60000 / bpm * n, 20, 2600) : n;
  });
  while (v.length < 8) v.push(0);
  return 'F ' + x.u + ' ' + x.id + ' ' + (x.on ? 1 : 0) + ' ' + v.map((n) => +(+n).toFixed(4)).join(' ') + ' ' + (f.ir ? irDir + '/' + x.ir : '-');
}

/* 전체 소리 다듬기 */
const MASTERS = [
  ['그대로', { low: 0, mid: 0, high: 0, comp: 0, loud: 0 }, '손대지 않습니다'],
  ['고르게', { low: 0.5, mid: 0, high: 1, comp: 0.5, loud: 3 }, '크고 작은 곳을 고르게'],
  ['따뜻하게', { low: 2.5, mid: -0.5, high: -1, comp: 0.4, loud: 2.5 }, '낮은 소리를 도톰하게'],
  ['또렷하게', { low: 0, mid: 1, high: 3.5, comp: 0.4, loud: 3 }, '높은 소리를 맑게'],
  ['부드럽게', { low: 1, mid: -1.5, high: -2, comp: 0.3, loud: 2 }, '날카로운 소리를 줄여서'],
  ['넉넉하게', { low: 3, mid: -1, high: 2, comp: 0.5, loud: 3.5 }, '낮고 높은 소리를 함께'],
  ['크게', { low: 1.5, mid: 0, high: 2, comp: 0.8, loud: 7 }, '다른 음악만큼 크게'],
];
function masterLine(m) {
  const p = (MASTERS.find((x) => x[0] === m.preset) || MASTERS[0])[1], a = m.amount;
  return [m.vol, p.low * a, p.mid * a, p.high * a, p.comp * a, p.loud * a].map((v) => +v.toFixed(4)).join(' ');
}
const KEYS = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'];
const KEYS_EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SCALE_NAMES = [[0, '장조'], [1, '단조'], [2, '모든 음']];
const keyName = (k, sc) => sc === 2 ? '정하지 않음' : KEYS_EN[k] + ' ' + (sc ? '단조' : '장조');

/* 드럼 머신 */
const DRUMS = ['킥', '스네어', '박수', '하이햇', '열린 햇', '탐', '림', '셰이커'];
const KITS = [[0, '어쿠스틱'], [1, '전자'], [2, '부드럽게']];
/* 한 줄에 악기 하나, 한 박에 네 칸. 0 없음 1 여리게 2 세게 */
const BEAT_SETS = [
  ['기본 8비트', 4, ['2000000020000000', '0000200000002000', '', '2010201020102010']],
  ['발라드', 4, ['2000000000200000', '0000200000002000', '', '1010101010101010', '', '', '', '']],
  ['신나는 4박', 4, ['2000200020002000', '0000200000002000', '0000100000001000', '0010001000100010', '0020002000200020']],
  ['16비트', 4, ['2000001000200000', '0000200000002001', '', '2111211121112111']],
  ['힙합', 4, ['2000000100200000', '0000200000002000', '', '2020202020202020', '0000000000000010']],
  ['보사노바', 4, ['2000002020000020', '', '', '1010101010101010', '', '', '2000002000200200', '1111111111111111']],
  ['왈츠', 3, ['200000000000', '', '', '200010001000', '', '', '000010001000']],
  ['행진', 4, ['2000000020000000', '2000200220002222', '', '', '2000000000000000']],
  ['6박 발라드', 6, ['200000000000200000000000', '000000000000200000000000', '', '201010201010201010201010']],
];
