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
  { id: 'verb', g: '울림', name: '리버브', hint: '방부터 성당까지', p: [amt('mix', '양', 0.3), P('width', '너비', 0, 1.5, 0.01, 1, pct), amt('size', '크기', 0.5), P('damp', '울림 어둡게', 800, 16000, 100, 6800, hz), pickOf('kind', '종류', [[0, '방'], [1, '홀'], [2, '성당'], [3, '판 울림']], 1)] },
  { id: 'space', g: '울림', name: '실제 공간', hint: '진짜 성당과 강당', ir: 1, p: [amt('mix', '양', 0.35), P('width', '너비', 0, 1.5, 0.01, 1, pct), P('damp', '울림 어둡게', 1000, 16000, 100, 16000, hz), P('pre', '늦게 시작', 0, 150, 1, 0, msf)] },
  { id: 'plate', g: '울림', name: '스튜디오 판 울림', hint: '매끈하고 화사한 울림', p: [fixed(1), amt('damp', '어둡게', 0.5), fixed(1), amt('pre', '늦게 시작', 0), amt('mix', '양', 0.25)] },
  { id: 'galaxy', g: '울림', name: '우주 울림', hint: '끝없이 퍼지는 울림', p: [amt('rep', '새 소리 섞이기', 0.5), amt('bright', '밝기', 0.5), amt('det', '일렁임', 0.4), fixed(1), amt('big', '크기', 0.6), amt('mix', '양', 0.3)] },
  { id: 'echo', g: '메아리', name: '에코', hint: '박자에 맞춘 메아리', p: [amt('mix', '양', 0.25), beat('beat', '간격', 0.5), P('fb', '되풀이', 0, 0.85, 0.01, 0.35, pct), P('tone', '밝기', 0.08, 1, 0.01, 0.42, pct), pickOf('mode', '방식', [[0, '좌우 번갈아'], [1, '제자리']], 0)] },
  { id: 'tapeecho', g: '메아리', name: '테이프 에코', hint: '낡고 따뜻한 메아리', p: [amt('time', '간격', 0.45), amt('fb', '되풀이', 0.35), amt('tone', '음색', 0.5), fixed(0), amt('flut', '흔들림', 0.1), amt('mix', '양', 0.25)] },
  { id: 'eq', g: '음색', name: '이퀄라이저', hint: '저음, 중음, 고음', p: [P('low', '저음', -12, 12, 0.5, 0, db), P('lmid', '중저음', -12, 12, 0.5, 0, db), P('mid', '중음', -12, 12, 0.5, 0, db), P('high', '고음', -12, 12, 0.5, 0, db)] },
  { id: 'eq8', g: '음색', name: '8칸 이퀄라이저', hint: '더 잘게 나눈 음색', bars: 1, p: eq8.map((n, i) => P('b' + i, n, -12, 12, 0.5, 0, db)) },
  { id: 'cut', g: '음색', name: '저음·고음 자르기', hint: '웅웅, 쉭쉭 없애기', p: [P('hpf', '이 아래 자르기', 0, 600, 5, 90, (v) => v < 16 ? '안 함' : hz(v)), P('lpf', '이 위 자르기', 1000, 20000, 100, 20000, (v) => v > 19800 ? '안 함' : hz(v))] },
  { id: 'air', g: '음색', name: '공기감', hint: '맑고 가까운 고음', p: [amt('air', '공기감', 0.65), fixed(0.5), fixed(0.52), fixed(0)] },
  { id: 'far', g: '음색', name: '멀리서', hint: '거리를 두고 들리게', p: [amt('atm', '거리', 0.6), amt('dark', '어둡게', 0.6), amt('mix', '양', 0.6)] },
  { id: 'wah', g: '음색', name: '와우', hint: '세게 불면 열리는 소리', p: [P('sens', '민감하게', 0.1, 3, 0.05, 1, (v) => v.toFixed(2)), P('base', '낮은 끝', 200, 1200, 10, 400, hz), P('res', '또렷함', 1, 10, 0.1, 4, (v) => v.toFixed(1)), amt('mix', '양', 0.8)] },
  { id: 'comp', g: '음량', name: '컴프레서', hint: '크기를 고르게', p: [amt('amt', '세기', 0.45)] },
  { id: 'comp2', g: '음량', name: '세밀한 컴프레서', hint: '값을 하나하나 정하기', p: [P('th', '누르기 시작', -48, 0, 1, -20, db), P('ratio', '비율', 1, 20, 0.1, 3, (v) => v.toFixed(1) + ':1'), P('att', '누르는 빠르기', 1, 100, 1, 12, msf), P('rel', '푸는 빠르기', 20, 800, 5, 160, msf), P('gain', '올리기', 0, 18, 0.5, 3, db)] },
  { id: 'soft', g: '음량', name: '부드러운 컴프레서', hint: '티 나지 않게 정돈', p: [amt('amt', '세기', 0.4), fixed(0.5), amt('mix', '양', 1)] },
  { id: 'press', g: '음량', name: '꽉 누르기', hint: '단단하고 가까운 소리', p: [amt('amt', '세기', 0.35), amt('speed', '빠르기', 0.25), fixed(1), fixed(0.5), fixed(0.5), amt('mix', '양', 1)] },
  { id: 'gate', g: '음량', name: '노이즈 게이트', hint: '쉴 때 조용하게', p: [P('th', '이보다 작으면 줄이기', -65, -20, 1, -46, db)] },
  { id: 'deess', g: '음량', name: '쉭 소리 줄이기', hint: '거친 숨소리와 스, 츠 소리', p: [amt('amt', '세기', 0.5)] },
  { id: 'limit', g: '음량', name: '리미터', hint: '찢어지지 않고 크게', p: [P('in', '올리기', 0, 18, 0.5, 4, db), P('ceil', '가장 큰 소리', -12, 0, 0.5, -1, db), P('rel', '푸는 빠르기', 20, 600, 5, 120, msf)] },
  { id: 'podcast', g: '음량', name: '방송용 정돈', hint: '말소리를 고르게', p: [amt('amt', '세기', 0.5), amt('mix', '양', 1)] },
  { id: 'chorus', g: '움직임', name: '코러스', hint: '여럿이 함께', p: [amt('mix', '양', 0.4), P('rate', '빠르기', 0.2, 4, 0.05, 1, (v) => v.toFixed(2) + '배')] },
  { id: 'ensemble', g: '움직임', name: '앙상블', hint: '넓게 퍼지는 합주 느낌', p: [amt('dep', '깊이', 0.4), amt('mix', '양', 0.5)] },
  { id: 'flanger', g: '움직임', name: '플랜저', hint: '비행기 지나가듯', p: [P('rate', '빠르기', 0.05, 3, 0.05, 0.2, (v) => v.toFixed(2) + 'Hz'), amt('dep', '깊이', 0.7), P('fb', '또렷함', 0, 0.9, 0.01, 0.5, pct), amt('mix', '양', 0.5)] },
  { id: 'phaser', g: '움직임', name: '페이저', hint: '천천히 도는 소리', p: [P('rate', '빠르기', 0.05, 4, 0.05, 0.4, (v) => v.toFixed(2) + 'Hz'), amt('dep', '깊이', 0.7), P('fb', '또렷함', 0, 0.9, 0.01, 0.35, pct), amt('mix', '양', 0.5)] },
  { id: 'trem', g: '움직임', name: '트레몰로', hint: '박자에 맞춘 떨림', p: [beat('beat', '간격', 0.25), amt('dep', '깊이', 0.5), amt('hard', '뚝뚝 끊기', 0)] },
  { id: 'vibrato', g: '움직임', name: '비브라토', hint: '음이 떨리게', p: [P('rate', '빠르기', 1, 10, 0.1, 5, (v) => v.toFixed(1) + 'Hz'), amt('dep', '깊이', 0.25)] },
  { id: 'autopan', g: '움직임', name: '좌우 오가기', hint: '왼쪽, 오른쪽 오가기', p: [beat('beat', '간격', 2), amt('dep', '깊이', 0.6), amt('hard', '뚝뚝 끊기', 0)] },
  { id: 'wide', g: '움직임', name: '좌우 넓히기', hint: '뭉친 소리 벌리기', p: [P('w', '너비', 0, 2, 0.01, 1.3, pct), amt('mono', '한쪽 녹음도 벌리기', 0.4)] },
  { id: 'tape', g: '거칠기', name: '테이프', hint: '녹음기의 따뜻한 느낌', p: [P('in', '세기', 0.3, 0.8, 0.01, 0.5, pct), fixed(0.5), fixed(0.5), amt('flut', '흔들림', 0.2), fixed(0.5), fixed(0.5), amt('bump', '저음 불룩하게', 0.4), fixed(0.5)] },
  { id: 'tube', g: '거칠기', name: '진공관', hint: '부드럽고 도톰하게', p: [P('in', '세기', 0.2, 0.9, 0.01, 0.5, pct), amt('tube', '진공관 느낌', 0.5)] },
  { id: 'dense', g: '거칠기', name: '두께 더하기', hint: '얇은 소리를 두껍게', p: [amt('amt', '두께', 0.35), amt('hp', '저음은 그대로', 0), fixed(1), amt('mix', '양', 0.7)] },
  { id: 'drive', g: '거칠기', name: '드라이브', hint: '조금 거칠게', p: [amt('amt', '세기', 0.2)] },
  { id: 'amp', g: '거칠기', name: '기타 앰프', hint: '전자 기타 소리', p: [amt('gain', '세기', 0.4), amt('tone', '음색', 0.5), fixed(0.8), amt('mix', '양', 1)] },
  { id: 'crush', g: '거칠기', name: '옛날 게임기', hint: '낮은 음질로 바꾸기', p: [P('bits', '거친 정도', 3, 14, 0.5, 8, (v) => v + '비트'), P('rate', '음질', 2000, 24000, 100, 11000, hz), amt('mix', '양', 1)] },
  { id: 'phone', g: '거칠기', name: '전화기', hint: '좁고 먼 소리', p: [P('lo', '낮은 끝', 100, 1000, 10, 420, hz), P('hi', '높은 끝', 1500, 8000, 50, 3200, hz), amt('drive', '거칠게', 0.25), amt('mix', '양', 1)] },
  { id: 'pitch', g: '소리 바꾸기', name: '높이와 화음', hint: '키 바꾸기, 화음', p: [P('a', '첫째 높이', -12, 12, 1, 4, semi), P('b', '둘째 높이', -12, 12, 1, 7, semi), P('bv', '둘째 크기', 0, 1, 0.01, 0, pct), P('dry', '원래 소리', 0, 1, 0.01, 1, pct), P('av', '첫째 크기', 0, 1, 0.01, 0.5, pct)] },
  { id: 'double', g: '소리 바꾸기', name: '겹쳐 내기', hint: '한 번 더 낸 듯이', p: [amt('mix', '양', 0.5), P('time', '벌어진 시간', 8, 60, 1, 20, msf), amt('det', '음정 차이', 0.4)] },
  { id: 'robot', g: '소리 바꾸기', name: '로봇', hint: '기계 같은 소리', p: [P('hz', '높이', 40, 400, 1, 90, hz), amt('metal', '금속 느낌', 0.5), amt('mix', '양', 1)] },
];
/* 두 번째 묶음. 값의 순서는 cpp/core/fxmore.cpp 와 같아야 한다 */
const NOTE = (v) => { const n = Math.round(v) + 57; return ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'][n % 12] + (Math.floor(n / 12) - 1); };
const sec = (v) => (v < 10 ? v.toFixed(1) : Math.round(v)) + '초';
const both = (k, name, def) => P(k, name, -1, 1, 0.01, def, (v) => (v > 0 ? '+' : '') + Math.round(v * 100) + '%');
const both2 = (k, name, def) => P(k, name, 0, 1, 0.01, def, (v) => { const n = Math.round((v - 0.5) * 200); return (n > 0 ? '+' : '') + n + '%'; });
const HARM = [[0, '없음'], [1, '위 3도'], [2, '위 5도'], [3, '위 6도'], [4, '옥타브'], [5, '아래 4도'], [6, '아래 3도']];
const FXS2 = [
  { id: 'cathedral', g: '울림', name: '대성당', hint: '자리까지 고르는 큰 울림', p: [amt('len', '길이', 0.55), fixed(0.5), amt('bright', '밝기', 0.35), amt('early', '첫 반사음', 0.4), amt('pos', '가까이', 0.6), amt('mix', '양', 0.3)] },
  { id: 'loudhall', g: '울림', name: '큰 공연장', hint: '관객석까지 꽉 차게', p: [amt('len', '길이', 0.5), amt('bright', '밝기', 0.5), amt('early', '첫 반사음', 0.5), amt('pos', '가까이', 0.6), amt('mix', '양', 0.3)] },
  { id: 'woodroom', g: '울림', name: '나무 방', hint: '작은 나무 공연장', p: [amt('len', '길이', 0.5), amt('bright', '밝기', 0.4), amt('early', '첫 반사음', 0.5), amt('pos', '가까이', 0.7), amt('mix', '양', 0.3)] },
  { id: 'station', g: '울림', name: '녹음실 방', hint: '짧고 도톰한 방', p: [amt('len', '길이', 0.5), amt('bright', '밝기', 0.5), amt('early', '첫 반사음', 0.5), amt('pos', '가까이', 0.85), amt('mix', '양', 0.35)] },
  { id: 'chamber', g: '울림', name: '울림 방', hint: '메아리와 울림 사이', p: [amt('delay', '크기', 0.34), amt('regen', '되풀이', 0.31), amt('thick', '촘촘하게', 0.4), amt('mix', '양', 0.25)] },
  { id: 'bigplate', g: '울림', name: '큰 판 울림', hint: '길고 비단 같은 울림', p: [amt('len', '길이', 0.55), fixed(1), amt('pre', '늦게 시작', 0.1), amt('mix', '양', 0.3)] },
  { id: 'tinyverb', g: '울림', name: '촘촘한 울림', hint: '소리에 스며드는 울림', p: [amt('rep', '새 소리 섞이기', 0.5), amt('bright', '밝기', 0.8), amt('wide', '넓게', 0.5), amt('mix', '양', 0.25)] },
  { id: 'cream', g: '울림', name: '옛 디지털 울림', hint: '80년대 음반 느낌', p: [amt('sel', '모양 고르기', 0.5), amt('regen', '길이', 0.5), amt('rez', '맑기', 0.6), amt('pre', '늦게 시작', 0.1), amt('mix', '양', 0.3)] },
  { id: 'spring', g: '울림', name: '용수철', hint: '또로롱 튀는 울림', p: [amt('mix', '양', 0.3), amt('fb', '길이', 0.6), amt('len', '용수철 크기', 0.35), amt('tone', '밝기', 0.5)] },
  { id: 'shimmer', g: '울림', name: '반짝이는 울림', hint: '울림이 높이 피어오름', p: [amt('mix', '양', 0.35), amt('size', '크기', 0.6), amt('up', '반짝임', 0.5), P('damp', '울림 어둡게', 1500, 16000, 100, 9000, hz), pickOf('kind', '더할 높이', [[0, '옥타브 위'], [1, '5도 위'], [2, '옥타브 아래']], 0)] },
  { id: 'bloom', g: '울림', name: '피었다 끊기는 울림', hint: '커지다 뚝 멎기', p: [amt('mix', '양', 0.4), P('len', '길이', 100, 1300, 10, 450, msf), P('tone', '밝기', 1500, 14000, 100, 7000, hz)] },
  { id: 'duckverb', g: '울림', name: '비켜 주는 울림', hint: '쉴 때만 퍼지는 울림', p: [amt('mix', '양', 0.45), amt('size', '크기', 0.6), amt('duck', '비키는 정도', 0.8), P('damp', '울림 어둡게', 800, 16000, 100, 8000, hz), pickOf('kind', '종류', [[0, '방'], [1, '홀'], [2, '성당'], [3, '판']], 1)] },
  { id: 'deep', g: '울림', name: '깊고 어두운 울림', hint: '깊은 골짜기처럼', p: [amt('size', '크기', 0.5), amt('len', '길이', 0.5), amt('dark', '어둡게', 0.5), amt('mix', '양', 0.25)] },
  { id: 'city', g: '울림', name: '도시의 밤', hint: '건물 사이의 울림', p: [amt('len', '길이', 0.45), amt('pos', '가까이', 0.8), amt('mix', '양', 0.25)] },
  { id: 'ship', g: '울림', name: '우주선', hint: '낯설고 매끈한 공간', p: [amt('len', '길이', 0.5), amt('rez', '맑기', 0.6), amt('bright', '밝기', 0.5), amt('early', '첫 반사음', 0.5), amt('pos', '가까이', 0.6), amt('mix', '양', 0.3)] },
  { id: 'cosmos', g: '울림', name: '끝없는 하늘', hint: '아주 길고 넓은 울림', p: [amt('len', '길이', 0.45), amt('bright', '밝기', 0.5), amt('early', '첫 반사음', 0.3), amt('pre', '늦게 시작', 0), amt('mix', '양', 0.25)] },
  { id: 'endless', g: '울림', name: '멈추지 않는 울림', hint: '배경처럼 계속 남기', p: [amt('bright', '밝기', 0.8), amt('size', '크기', 0.5), amt('damp', '잦아들기', 0.15), P('fb', '남는 정도', 0.3, 0.92, 0.01, 0.75, pct), amt('mix', '양', 0.2)] },
  { id: 'fourtap', g: '메아리', name: '짧은 메아리', hint: '바로 뒤에 붙는 소리', p: [amt('time', '간격', 0.6), amt('a', '첫째', 0.5), amt('b', '둘째', 0.3), amt('c', '셋째', 0.2), amt('d', '넷째', 0.1)] },
  { id: 'taps', g: '메아리', name: '리듬 메아리', hint: '박자를 만드는 메아리', p: [amt('mix', '양', 0.4), beat('beat', '한 칸', 0.25), pickOf('pat', '모양', [[0, '차례로'], [1, '셋씩'], [2, '춤추듯'], [3, '띄엄띄엄']], 0), amt('fb', '되풀이', 0.2), amt('tone', '밝기', 0.6), amt('wide', '넓게', 0.8)] },
  { id: 'duckecho', g: '메아리', name: '비켜 주는 메아리', hint: '쉴 때만 들리는 메아리', p: [amt('mix', '양', 0.45), beat('beat', '간격', 0.75), P('fb', '되풀이', 0, 0.85, 0.01, 0.45, pct), amt('duck', '비키는 정도', 0.8), amt('tone', '밝기', 0.5)] },
  { id: 'revecho', g: '메아리', name: '거꾸로 메아리', hint: '뒤집혀 돌아오는 소리', p: [amt('mix', '양', 0.4), beat('beat', '조각 길이', 1), P('fb', '되풀이', 0, 0.8, 0.01, 0.25, pct), amt('tone', '밝기', 0.7)] },
  { id: 'twoecho', g: '메아리', name: '좌우 다른 메아리', hint: '두 귀에 따로 오는 소리', p: [amt('det', '음정 차이', 0.2), amt('l', '왼쪽 간격', 0.35), amt('r', '오른쪽 간격', 0.55), amt('fb', '되풀이', 0.3), amt('mix', '양', 0.3)] },
  { id: 'pitchecho', g: '메아리', name: '음이 변하는 메아리', hint: '돌아올 때마다 달라짐', p: [amt('time', '간격', 0.6), amt('fb', '되풀이', 0.45), amt('tone', '음색', 0.5), fixed(0), P('pit', '음 변화', 0.3, 0.7, 0.01, 0.56, (v) => (v > 0.505 ? '위로 ' : v < 0.495 ? '아래로 ' : '') + Math.round(Math.abs(v - 0.5) * 500) + '%'), amt('mix', '양', 0.3)] },
  { id: 'jam', g: '메아리', name: '뭉게뭉게 메아리', hint: '울림처럼 번지는 메아리', p: [amt('sel', '모양 고르기', 0.5), amt('fb', '되풀이', 0.45), amt('speed', '빠르기', 0.5), amt('mix', '양', 0.3)] },
  { id: 'grain', g: '메아리', name: '알갱이 구름', hint: '잘게 부수어 흩뿌리기', p: [amt('mix', '양', 0.45), P('size', '알갱이 크기', 20, 400, 5, 120, msf), amt('far', '흩어짐', 0.4), pickOf('pit', '높이', [[0, '그대로'], [1, '위로'], [2, '아래로'], [3, '섞어서']], 1), amt('fb', '되풀이', 0.3)] },
  { id: 'tilt', g: '음색', name: '밝고 어둡게', hint: '손잡이 하나로 음색', p: [P('t', '어둡게, 밝게', -9, 9, 0.5, 2, db), P('hz', '가운데', 300, 3000, 10, 900, hz)] },
  { id: 'param', g: '음색', name: '세 곳 이퀄라이저', hint: '자리를 옮겨 다듬기', p: [amt('hf', '높은 자리', 0.5), both2('hg', '높은 소리', 0.5), amt('mf', '가운데 자리', 0.5), both2('mg', '가운데 소리', 0.5), amt('lf', '낮은 자리', 0.5), both2('lg', '낮은 소리', 0.5)] },
  { id: 'exciter', g: '음색', name: '반짝임', hint: '높은 배음 더하기', p: [P('f', '자리', 800, 8000, 50, 2500, hz), amt('amt', '반짝임', 0.35)] },
  { id: 'tame', g: '음색', name: '날카로움 덜기', hint: '귀 찌를 때만 누르기', p: [P('f', '자리', 800, 9000, 50, 2800, hz), amt('amt', '세기', 0.6)] },
  { id: 'weight', g: '음색', name: '낮은 무게', hint: '아주 낮은 소리 더하기', p: [amt('f', '자리', 0.5), amt('amt', '무게', 0.4)] },
  { id: 'isolate', g: '음색', name: '한쪽만 남기기', hint: '낮은 쪽이나 높은 쪽만', p: [P('iso', '낮게, 높게', 0, 1, 0.01, 0.35, (v) => v === 0.5 ? '그대로' : v < 0.5 ? '낮은 쪽' : '높은 쪽'), amt('q', '또렷함', 0.2)] },
  { id: 'synthfilter', g: '음색', name: '신시 필터', hint: '묵직하게 닫히는 필터', p: [fixed(0.1), amt('f', '열리는 정도', 0.55), amt('res', '또렷함', 0.4), amt('edge', '거칠기', 0.2), amt('mix', '양', 1)] },
  { id: 'autofilter', g: '음색', name: '움직이는 필터', hint: '박자에 맞춰 여닫기', p: [beat('beat', '한 바퀴', 2), P('lo', '낮은 끝', 100, 2000, 10, 350, hz), amt('dep', '움직임', 0.7), P('q', '또렷함', 0.7, 8, 0.1, 2.2, (v) => v.toFixed(1)), pickOf('type', '남길 소리', [[0, '낮은 쪽'], [1, '가운데'], [2, '높은 쪽']], 0)] },
  { id: 'vowel', g: '음색', name: '아에이오우', hint: '입 모양을 입힌 소리', p: [P('v', '모음', 0, 4, 0.05, 0, (v) => '아에이오우'[Math.round(v)]), amt('move', '움직임', 0.3), beat('beat', '한 바퀴', 2), amt('mix', '양', 0.7)] },
  { id: 'woodbox', g: '음색', name: '나무 통', hint: '악기 몸통의 울림', p: [amt('sel', '모양 고르기', 0.5), amt('res', '울리는 정도', 0.4), amt('mix', '깊이', 0.4)] },
  { id: 'pipe', g: '음색', name: '울리는 관', hint: '한 음에 함께 울리기', p: [P('n', '음', -12, 24, 1, 5, NOTE), amt('fb', '울리는 정도', 0.7), amt('tone', '밝기', 0.5), amt('mix', '양', 0.4)] },
  { id: 'cabinet', g: '음색', name: '스피커 통', hint: '앰프 스피커를 지난 소리', p: [amt('lp', '높은 소리', 0.55), amt('hp', '낮은 소리 덜기', 0.3)] },
  { id: 'level', g: '음량', name: '자동 크기', hint: '천천히 고르게 맞추기', p: [P('to', '맞출 크기', -30, -10, 1, -19, db), amt('amt', '세기', 0.7), P('ms', '빠르기', 200, 4000, 50, 1200, msf)] },
  { id: 'varimu', g: '음량', name: '옛날 컴프레서', hint: '진공관처럼 느긋하게', p: [amt('amt', '세기', 0.5), amt('speed', '빠르기', 0.5), fixed(1), amt('mix', '양', 1)] },
  { id: 'glue', g: '음량', name: '묶어 주는 컴프레서', hint: '여러 소리를 한 덩어리로', p: [P('th', '누르기 시작', 0.2, 0.8, 0.01, 0.38, pct), amt('ratio', '비율', 0.35), amt('speed', '빠르기', 0.3), fixed(0.5), amt('mix', '양', 1)] },
  { id: 'pop', g: '음량', name: '톡톡 튀는 컴프레서', hint: '앞소리를 살려 누르기', p: [amt('amt', '세기', 0.45), amt('att', '앞소리', 0.6), amt('rel', '푸는 빠르기', 0.5), amt('drive', '두께', 0.5), amt('mix', '양', 0.7)] },
  { id: 'bands3', g: '음량', name: '셋으로 나눈 컴프레서', hint: '낮고 높은 소리를 따로', p: [amt('amt', '세기', 0.5), P('lo', '낮은 소리', -9, 9, 0.5, 0, db), P('mi', '가운데 소리', -9, 9, 0.5, 0, db), P('hi', '높은 소리', -9, 9, 0.5, 0, db)] },
  { id: 'punch', g: '음량', name: '앞소리와 여운', hint: '첫소리와 끝소리 조절', p: [both('a', '앞소리', 0.4), both('s', '여운', 0), P('out', '크기', -12, 6, 0.5, 0, db)] },
  { id: 'swell', g: '음량', name: '서서히 들어오기', hint: '첫소리를 부드럽게', p: [amt('th', '민감하게', 0.7), amt('slow', '느리게', 0.4), amt('mix', '양', 1)] },
  { id: 'softgate', g: '음량', name: '부드러운 게이트', hint: '끝을 어둡게 사라지게', p: [amt('th', '줄이기 시작', 0.5), amt('dark', '어둡게', 0.5), amt('sil', '조용하게', 0.5)] },
  { id: 'tide', g: '음량', name: '밀물과 썰물', hint: '출렁이는 크기', p: [amt('amt', '세기', 0.5), amt('rate', '빠르기', 0.3), amt('mix', '양', 0.7)] },
  { id: 'rotary', g: '움직임', name: '회전 스피커', hint: '오르간 스피커가 돌듯', p: [pickOf('fast', '빠르기', [[0, '느리게'], [1, '빠르게']], 1), amt('dep', '깊이', 0.7), amt('drive', '거칠게', 0.1), amt('mix', '양', 0.9)] },
  { id: 'deepchorus', g: '움직임', name: '깊은 코러스', hint: '진하게 겹치는 소리', p: [amt('speed', '빠르기', 0.35), amt('range', '깊이', 0.4), amt('mix', '양', 0.5)] },
  { id: 'vibe', g: '움직임', name: '흐르는 떨림', hint: '두 귀가 따로 일렁이게', p: [amt('drift', '일렁임', 0.3), amt('mix', '양', 0.6)] },
  { id: 'melt', g: '움직임', name: '녹아내리기', hint: '흐물흐물 번지는 소리', p: [amt('dep', '깊이', 0.25), amt('range', '넓이', 0.5), amt('mix', '양', 0.5)] },
  { id: 'barber', g: '움직임', name: '끝없이 오르기', hint: '계속 올라가는 물결', p: [P('rate', '방향과 빠르기', -1.5, 1.5, 0.05, 0.3, (v) => (v < 0 ? '내려가기 ' : v > 0 ? '올라가기 ' : '멈춤 ') + Math.abs(v).toFixed(2)), P('fb', '또렷함', 0, 0.85, 0.01, 0.5, pct), amt('mix', '양', 0.5)] },
  { id: 'harmtrem', g: '움직임', name: '물결 트레몰로', hint: '낮고 높은 소리가 번갈아', p: [beat('beat', '간격', 0.5), amt('dep', '깊이', 0.7), P('hz', '나누는 자리', 300, 3000, 10, 900, hz)] },
  { id: 'slicer', g: '움직임', name: '리듬 자르기', hint: '박자대로 끊어 내기', p: [beat('beat', '한 칸', 0.25), pickOf('pat', '모양', [[0, '반반'], [1, '셋 하고 쉼'], [2, '엇박'], [3, '둘씩'], [4, '길게'], [5, '섞어서']], 1), amt('dep', '깊이', 0.85), amt('sm', '부드럽게', 0.4)] },
  { id: 'orbit', g: '움직임', name: '머리 둘레 돌기', hint: '이어폰으로 들어 보세요', p: [P('per', '한 바퀴', 1, 24, 0.5, 8, sec), amt('far', '뒤로 갈 때 멀게', 0.6), amt('mix', '양', 0.9)] },
  { id: 'flutter', g: '움직임', name: '늘어진 테이프', hint: '음이 살짝 흔들리게', p: [amt('amt', '흔들림', 0.35), amt('speed', '빠르기', 0.5), amt('mix', '양', 1)] },
  { id: 'solid', g: '움직임', name: '입체 소리', hint: '두 귀 바깥까지 넓게', p: [amt('cen', '가운데', 0.5), amt('space', '공간', 0.65), amt('q', '또렷함', 0.5), amt('mix', '양', 0.8)] },
  { id: 'vinyl', g: '거칠기', name: '레코드판', hint: '지직거림과 흔들림', p: [amt('wow', '흔들림', 0.25), amt('dust', '지직거림', 0.4), amt('old', '낡은 정도', 0.4)] },
  { id: 'reel', g: '거칠기', name: '방송국 테이프', hint: '진한 옛 녹음기 색', p: [amt('in', '세기', 0.45), P('hi', '높은 소리', 0.3, 0.8, 0.01, 0.56, pct), P('lo', '낮은 소리', 0.3, 0.8, 0.01, 0.56, pct), amt('flut', '흔들림', 0.3), amt('noise', '테이프 잡음', 0.1), amt('mix', '양', 1)] },
  { id: 'mixer', g: '거칠기', name: '낡은 믹서', hint: '작은 믹서의 거친 맛', p: [amt('in', '세기', 0.3), P('out', '크기', 0.2, 1, 0.01, 0.7, pct)] },
  { id: 'console', g: '거칠기', name: '큰 녹음실 믹서', hint: '비싼 장비의 은은한 색', p: [pickOf('type', '색', [[0.05, '1'], [0.24, '2'], [0.42, '3'], [0.6, '4'], [0.78, '5']], 0.05), amt('drive', '세기', 0.5), fixed(1)] },
  { id: 'hottube', g: '거칠기', name: '뜨거운 진공관', hint: '달아오른 듯 진하게', p: [amt('drive', '세기', 0.35), amt('warm', '따뜻함', 0.4), amt('aura', '반짝임', 0.2), amt('mix', '양', 0.8)] },
  { id: 'cleanamp', g: '거칠기', name: '맑은 앰프', hint: '찰랑이는 기타 앰프', p: [amt('comp', '고르게', 0.5), amt('pres', '또렷함', 0.7), amt('hi', '고음', 0.6), amt('mi', '중음', 0.5), amt('lo', '저음', 0.6), amt('sp', '스피커 밝기', 0.7), amt('body', '스피커 울림', 0.4)] },
  { id: 'grind', g: '거칠기', name: '센 앰프', hint: '록 기타처럼 으르렁', p: [amt('gain', '세기', 0.45), amt('tone', '음색', 0.5), amt('mix', '양', 1)] },
  { id: 'bassamp', g: '거칠기', name: '베이스 앰프', hint: '낮은 소리를 두둑하게', p: [amt('hi', '높은 소리', 0.6), amt('dry', '원래 소리', 0.6), amt('dub', '두둑하게', 0.4), amt('sub', '아주 낮은 소리', 0.1)] },
  { id: 'fuzz', g: '거칠기', name: '퍼즈', hint: '지글지글 뭉개진 소리', p: [amt('amt', '세기', 0.5), amt('tone', '밝기', 0.5), amt('mix', '양', 1)] },
  { id: 'octfuzz', g: '거칠기', name: '옥타브 퍼즈', hint: '한 옥타브 위가 섞임', p: [amt('amt', '세기', 0.45), amt('tone', '밝기', 0.55), amt('mix', '양', 1)] },
  { id: 'megaphone', g: '거칠기', name: '확성기', hint: '운동장 마이크처럼', p: [amt('drive', '세기', 0.4), amt('slap', '메아리', 0.3), amt('mix', '양', 1)] },
  { id: 'walkie', g: '거칠기', name: '무전기', hint: '치익 하고 끊기는 소리', p: [amt('drive', '세기', 0.4), amt('noise', '잡음', 0.4), amt('mix', '양', 1)] },
  { id: 'sampler', g: '거칠기', name: '옛날 샘플러', hint: '힙합 음반의 먹먹함', p: [amt('f', '음질 낮추기', 0.35), amt('rez', '거친 정도', 0.6), amt('mix', '양', 1)] },
  { id: 'glitter', g: '거칠기', name: '반짝 깨지기', hint: '유리처럼 부서지는 소리', p: [amt('in', '세기', 0.5), amt('gl', '깨짐', 0.3), amt('mix', '양', 0.8)] },
  { id: 'harmony', g: '소리 바꾸기', name: '조에 맞는 화음', hint: '곡의 조를 따라 화음', p: [pickOf('a', '첫째 화음', HARM, 1), pickOf('b', '둘째 화음', HARM, 0), amt('amt', '화음 크기', 0.55), amt('dry', '원래 소리', 1), { song: 'key' }, { song: 'scale' }, amt('wide', '넓게', 0.6)] },
  { id: 'octave', g: '소리 바꾸기', name: '옥타브 더하기', hint: '위아래로 겹치기', p: [amt('dn', '한 옥타브 아래', 0.45), amt('up', '한 옥타브 위', 0), amt('dry', '원래 소리', 1)] },
  { id: 'crowd', g: '소리 바꾸기', name: '여럿이 함께', hint: '여러 명이 부는 듯이', p: [pickOf('n', '사람 수', [[0, '둘'], [1, '넷'], [2, '여덟']], 1), amt('loose', '어긋남', 0.45), amt('wide', '넓게', 0.8), amt('mix', '양', 0.6)] },
  { id: 'synth', g: '소리 바꾸기', name: '신시사이저', hint: '부는 음을 전자음으로', p: [pickOf('w', '소리', [[0, '톱니'], [1, '네모'], [2, '부드럽게'], [3, '종']], 2), pickOf('o', '높이', [[0, '아래'], [1, '그대로'], [2, '위']], 1), amt('mix', '양', 0.6), amt('br', '밝기', 0.5), amt('det', '겹침', 0.35), amt('gl', '미끄러지기', 0.1)] },
  { id: 'wind', g: '소리 바꾸기', name: '바람 소리로', hint: '숨과 바람만 남기기', p: [amt('mix', '양', 0.6), amt('q', '음이 남는 정도', 0.6), P('pit', '높이', -12, 12, 1, 0, semi)] },
  { id: 'ringmod', g: '소리 바꾸기', name: '종소리처럼', hint: '금속을 두드린 듯이', p: [amt('fl', '왼쪽 높이', 0.45), amt('fr', '오른쪽 높이', 0.47), amt('soar', '세기', 0.3), amt('mix', '양', 0.4)] },
  { id: 'glitch', g: '소리 바꾸기', name: '삐끗한 높이', hint: '일부러 어긋나게', p: [amt('n', '높이', 0.6), amt('trim', '다듬기', 0.5), amt('tight', '촘촘하게', 0.5), amt('fb', '되풀이', 0.2), amt('mix', '양', 0.5)] },
];
FXS.push(...FXS2);
FXS.sort((a, b) => FX_GROUPS.indexOf(a.g) - FX_GROUPS.indexOf(b.g));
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
  { id: 'm-dream', cat: 'mood', name: '꿈속', c: [['cut', { hpf: 120 }], ['chorus', { mix: 0.4, rate: 0.7 }], ['echo', { mix: 0.22, beat: 0.75, fb: 0.45, tone: 0.35, mode: 0 }], ['galaxy', { big: 0.75, det: 0.5, mix: 0.3 }]] },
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
  { id: 'f-hall', cat: 'flute', name: '무대 위 팬플룻', img: 'p-hall', c: [['cut', { hpf: 160 }], ['eq', { low: 0, lmid: -1.5, mid: 0, high: 1 }], ['varimu', { amt: 0.4 }], ['loudhall', { len: 0.5, pos: 0.6, mix: 0.36 }]] },
  { id: 'f-high', cat: 'flute', name: '높은 천장', img: 'p-church', c: [['cut', { hpf: 170 }], ['tame', { f: 2600, amt: 0.5 }], ['cathedral', { len: 0.62, bright: 0.35, mix: 0.4 }]] },
  { id: 'f-duo', cat: 'flute', name: '둘이서 화음', img: 'song3', c: [['cut', { hpf: 160 }], ['harmony', { a: 1, amt: 0.5, wide: 0.7 }], ['verb', { mix: 0.28, size: 0.55, damp: 8000, kind: 1 }]] },
  { id: 'f-group', cat: 'flute', name: '여럿이 함께', img: 'song4', c: [['cut', { hpf: 160 }], ['crowd', { n: 1, loose: 0.4, mix: 0.6 }], ['bigplate', { len: 0.5, mix: 0.28 }]] },
  { id: 'f-sea', cat: 'flute', name: '바닷가', img: 'song2', c: [['cut', { hpf: 170 }], ['twoecho', { l: 0.4, r: 0.62, fb: 0.35, mix: 0.24 }], ['verb', { mix: 0.3, size: 0.65, damp: 6500, kind: 1, width: 1.4 }]] },
  { id: 'f-night', cat: 'flute', name: '고요한 밤', img: 'v-ballad', c: [['cut', { hpf: 140, lpf: 12000 }], ['tilt', { t: -2.5, hz: 1200 }], ['soft', { amt: 0.35 }], ['duckverb', { mix: 0.5, size: 0.68, duck: 0.6, damp: 5500 }]] },
  { id: 'f-drop', cat: 'flute', name: '물방울', img: 'v-clear', c: [['cut', { hpf: 190 }], ['taps', { mix: 0.3, pat: 1, fb: 0.25, tone: 0.7 }], ['bigplate', { len: 0.45, mix: 0.24 }]] },
  { id: 'f-dream', cat: 'flute', name: '꿈결 같은 팬플룻', img: 'm-dream', c: [['cut', { hpf: 180 }], ['vibe', { drift: 0.2, mix: 0.25 }], ['shimmer', { mix: 0.4, size: 0.7, up: 0.45, damp: 7500 }]] },
  { id: 'p-wood', cat: 'space', name: '나무 방', img: 'i-acoustic', c: [['woodroom', { len: 0.5, pos: 0.7, mix: 0.4 }]] },
  { id: 'p-plate', cat: 'space', name: '녹음실 판 울림', img: 'v-clear', c: [['cut', { hpf: 90 }], ['bigplate', { len: 0.55, mix: 0.36 }]] },
  { id: 'p-valley', cat: 'space', name: '깊은 골짜기', img: 'f-andes', c: [['cut', { hpf: 110 }], ['echo', { mix: 0.18, beat: 2, fb: 0.4, tone: 0.2, mode: 0 }], ['deep', { size: 0.6, len: 0.55, dark: 0.55, mix: 0.26 }]] },
  { id: 'p-city', cat: 'space', name: '도시의 밤', img: 'song3', c: [['cut', { hpf: 100 }], ['city', { len: 0.5, pos: 0.7, mix: 0.3 }]] },
  { id: 'p-sky', cat: 'space', name: '끝없는 하늘', img: 'm-dream', c: [['cut', { hpf: 130 }], ['cosmos', { len: 0.5, bright: 0.5, mix: 0.34 }]] },
  { id: 'm-vinyl', cat: 'mood', name: '레코드판', img: 'song1', c: [['vinyl', { wow: 0.3, dust: 0.5, old: 0.5 }], ['mixer', { in: 0.3, out: 0.7 }]] },
  { id: 'm-bloom', cat: 'mood', name: '피어나는 빛', img: 'v-ballad', c: [['cut', { hpf: 140 }], ['swell', { th: 0.7, slow: 0.35, mix: 0.7 }], ['shimmer', { mix: 0.45, size: 0.7, up: 0.6 }]] },
  { id: 'm-eighty', cat: 'mood', name: '80년대', img: 'song3', c: [['deepchorus', { speed: 0.35, range: 0.35, mix: 0.45 }], ['cream', { sel: 0.5, regen: 0.5, mix: 0.32 }]] },
  { id: 'm-back', cat: 'mood', name: '거꾸로 흐르는 시간', img: 'song2', c: [['cut', { hpf: 120 }], ['revecho', { mix: 0.5, beat: 1, fb: 0.3 }], ['verb', { mix: 0.26, size: 0.6, damp: 7000, kind: 1 }]] },
  { id: 'm-ship', cat: 'mood', name: '우주선 안', img: 'p-cave', c: [['barber', { rate: 0.2, fb: 0.45, mix: 0.35 }], ['ship', { len: 0.55, mix: 0.4 }]] },
  { id: 'm-game', cat: 'mood', name: '옛날 게임기', img: 's-robot', c: [['crush', { bits: 5, rate: 8000, mix: 0.9 }], ['cut', { hpf: 180, lpf: 9000 }]] },
  { id: 'i-clean', cat: 'inst', name: '맑은 전자 기타', img: 'm-radio', c: [['cleanamp', {}], ['deepchorus', { speed: 0.3, range: 0.25, mix: 0.3 }], ['spring', { mix: 0.24, fb: 0.55 }]] },
  { id: 'i-bass', cat: 'inst', name: '베이스', img: 'song2', c: [['comp2', { th: -24, ratio: 4, att: 12, rel: 160, gain: 3 }], ['bassamp', { hi: 0.6, dry: 0.7, dub: 0.35, sub: 0.05 }]] },
  { id: 'i-organ', cat: 'inst', name: '오르간', img: 'p-hall', c: [['rotary', { fast: 1, dep: 0.7, drive: 0.2, mix: 0.9 }], ['verb', { mix: 0.2, size: 0.5, damp: 6500, kind: 1 }]] },
  { id: 'i-strings', cat: 'inst', name: '현악기', img: 'v-warm', c: [['tame', { f: 3200, amt: 0.6 }], ['crowd', { n: 1, loose: 0.3, mix: 0.4 }], ['loudhall', { len: 0.5, mix: 0.34 }]] },
  { id: 'i-synth', cat: 'inst', name: '신시사이저로', img: 'song1', c: [['synth', { w: 0, o: 1, mix: 0.85, br: 0.45, det: 0.5, gl: 0.15 }], ['echo', { mix: 0.18, beat: 0.75, fb: 0.35, tone: 0.5, mode: 0 }], ['bigplate', { len: 0.5, mix: 0.26 }]] },
  { id: 'v-air', cat: 'voice', name: '귓가에 가까이', img: 's-whisper', c: [['cut', { hpf: 100 }], ['tame', { f: 3500, amt: 0.5 }], ['varimu', { amt: 0.55 }], ['exciter', { f: 5000, amt: 0.35 }], ['station', { len: 0.4, mix: 0.2 }]] },
  { id: 'v-hall', cat: 'voice', name: '공연장', img: 'p-hall', c: [['cut', { hpf: 100 }], ['eq', { low: 0, lmid: -2, mid: 2, high: 2 }], ['pop', { amt: 0.4, mix: 0.6 }], ['loudhall', { len: 0.55, mix: 0.36 }]] },
  { id: 'v-duo', cat: 'voice', name: '화음 넣기', img: 'song3', c: [['cut', { hpf: 100 }], ['comp', { amt: 0.4 }], ['harmony', { a: 1, b: 0, amt: 0.45, wide: 0.7 }], ['verb', { mix: 0.26, size: 0.5, damp: 7500, kind: 1 }]] },
  { id: 'v-many', cat: 'voice', name: '여러 명이 함께', img: 'song4', c: [['cut', { hpf: 110 }], ['comp', { amt: 0.4 }], ['crowd', { n: 2, loose: 0.55, mix: 0.75 }], ['verb', { mix: 0.3, size: 0.6, damp: 7000, kind: 1 }]] },
  { id: 'v-echo', cat: 'voice', name: '산에서 부르듯', img: 'f-andes', c: [['cut', { hpf: 110 }], ['comp', { amt: 0.4 }], ['duckecho', { mix: 0.5, beat: 1, fb: 0.5, duck: 0.6 }], ['verb', { mix: 0.24, size: 0.6, damp: 6000, kind: 1 }]] },
  { id: 'v-old', cat: 'voice', name: '옛 노래', img: 'm-radio', c: [['cut', { hpf: 160, lpf: 8500 }], ['reel', { in: 0.5, flut: 0.35, noise: 0.15 }], ['varimu', { amt: 0.6 }], ['spring', { mix: 0.2, fb: 0.5 }]] },
  { id: 's-story', cat: 'talk', name: '이야기 들려주기', img: 'v-warm', c: [['cut', { hpf: 75 }], ['eq', { low: 2, lmid: -1.5, mid: 0.5, high: 0 }], ['level', { to: -18, amt: 0.7 }], ['station', { len: 0.4, mix: 0.16 }]] },
  { id: 's-book', cat: 'talk', name: '책 읽기', img: 'p-room', c: [['cut', { hpf: 90 }], ['gate', { th: -52 }], ['level', { to: -18, amt: 0.85 }], ['tame', { f: 4500, amt: 0.5 }]] },
  { id: 's-letter', cat: 'talk', name: '라디오 사연', img: 'm-radio', c: [['cut', { hpf: 80 }], ['bands3', { amt: 0.6, lo: 1.5, mi: 0, hi: 1.5 }], ['limit', { in: 2, ceil: -1, rel: 150 }]] },
  { id: 's-mega', cat: 'talk', name: '확성기', img: 'v-power', c: [['megaphone', { drive: 0.45, slap: 0.35, mix: 1 }]] },
  { id: 's-walkie', cat: 'talk', name: '무전기', img: 'm-phone', c: [['walkie', { drive: 0.45, noise: 0.45, mix: 1 }]] },
  { id: 's-giant', cat: 'talk', name: '거인', img: 'p-cave', c: [['pitch', { a: -5, b: -12, bv: 0.35, dry: 0 }], ['cut', { hpf: 50, lpf: 9000 }], ['verb', { mix: 0.24, size: 0.6, damp: 4500, kind: 2 }]] },
];

function fxDefaults(id) { const o = {}; for (const q of fxOf(id).p) if (q.k) o[q.k] = q.def; return o; }
/* 새 이펙트 하나. s 는 번호를 받을 곡 */
function newFx(s, id, v, ir, irn) { const f = fxOf(id), x = { u: s.nextId++, id, on: true, v: Object.assign(fxDefaults(id), v) }; if (f.ir) { x.ir = ir || IRS[0][0]; if (irn) x.irn = irn; } return x; }
function chainFrom(s, c) { return c.filter((a) => fxOf(a[0])).map((a) => { const x = newFx(s, a[0], a[1], a[2], a[4]); if (a[3] === false) x.on = false; return x; }); }
/* 묶음으로 저장할 모양 */
function chainPack(chain) { return chain.map((x) => [x.id, Object.assign({}, x.v), x.ir || null, x.on, x.irn || null]); }

/* 엔진이 받는 한 줄 */
function fxText(x, bpm, irDir, song) {
  const f = fxOf(x.id); if (!f) return '';
  const v = f.p.map((q) => {
    if (q.song) return song ? song[q.song] : 0;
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
