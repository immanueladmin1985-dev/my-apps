'use strict';
/* 곡 편집 규칙 시험: node recstudio/tools/song-test.js */
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const W = path.join(__dirname, '../app/src/main/assets/web/js/');
const ctx = vm.createContext({ console, module: undefined, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) });
for (const f of ['song.js', 'fxdefs.js']) vm.runInContext(fs.readFileSync(W + f, 'utf8').replace("'use strict';", ''), ctx);
const g = (n) => vm.runInContext(n, ctx), S = 48000;
let s = g('newSong')('곡'), t = s.tracks[0];
s.srcs['a.wav'] = { frames: S * 10, ch: 1 };
const c = g('clipFor')(s, 'a.wav', S, 0, S * 10); t.clips.push(c);
const n = g('splitClip')(s, t, c, S * 4);
assert.deepEqual([c.len, n.start, n.off, n.len], [S * 3, S * 4, S * 3, S * 7]);
g('clearRange')(s, t, S * 5, S * 6);
assert.deepEqual(t.clips.map((x) => [x.start / S, x.len / S, x.off / S]), [[1, 3, 0], [4, 1, 3], [6, 5, 5]]);
assert.equal(new Set(t.clips.map((x) => x.id)).size, 3);
g('trimStart')(s, c, 0); assert.deepEqual([c.start, c.off], [S, 0]);
g('trimStart')(s, c, S * 2); assert.deepEqual([c.start, c.off, c.len], [S * 2, S, S * 2]);
g('trimEnd')(s, c, S * 99); assert.equal(c.len, S * 9);
// 처음부터 녹음: 예비 박 2초, 지연 3000
s = g('newSong')('곡');
let r = g('placeRecording')(s, { file: 'r.wav', track: 1, from: 0, countIn: S * 2, a: -1, b: -1 }, S * 7, 3000);
assert.deepEqual([r.start, r.off, r.len], [0, S * 2 + 3000, S * 5 - 3000]);
// 1~3초만 다시 녹음 (0초부터 틀어 줌)
r = g('placeRecording')(s, { file: 'q.wav', track: 1, from: 0, countIn: 0, a: S, b: S * 3 }, S * 4, 3000);
assert.deepEqual([r.start, r.off, r.len], [S, S + 3000, S * 2]);
assert.deepEqual(s.tracks[0].clips.map((x) => [x.src, x.start, x.len]), [['r.wav', 0, S], ['q.wav', S, S * 2], ['r.wav', S * 3, S * 2 - 3000]]);
assert.equal(g('placeRecording')(s, { file: 'z.wav', track: 1, from: 0, countIn: S, a: -1, b: -1 }, S, 0), null);
// 앞부분을 들려준 뒤 흰 선부터 끝까지 녹음 (3초 자리, 2초 앞에서 시작)
{ const q = g('newSong')('곡'), u = q.tracks[0]; q.bpm = 120; u.clips.push(g('clipFor')(q, 'a.wav', 0, 0, S * 8));
  assert.equal(g('leadFrom')(q, S * 3, 1), S); assert.equal(g('leadFrom')(q, S * 3, 0), S * 3); assert.equal(g('leadFrom')(q, S, 2), 0); assert.equal(g('leadFrom')(q, 0, 1), 0); assert.equal(g('leadFrom')(q, S * 20, 1), S * 20);
  const k = g('placeRecording')(q, { file: 'k.wav', track: 1, from: S, countIn: S * 2, a: S * 3, b: -1 }, S * 7, 3000);
  assert.deepEqual([k.start, k.off, k.len], [S * 3, S * 4 + 3000, S * 3 - 3000]); assert.deepEqual([u.clips[0].src, u.clips[0].len], ['a.wav', S * 3]);
  u.mute = true; assert.equal(g('leadFrom')(q, S * 3, 1), S * 3); }
// 고른 조각 묶기와 틈 없애기
{ const q = g('newSong')('곡'), u = q.tracks[0], add = (at, len) => { const c = g('clipFor')(q, 'a.wav', at, 0, len); u.clips.push(c); return c; }, l = [add(0, S), add(S * 2, S), add(S * 4, S), add(S * 6, S), add(S * 8, S)];
  assert.deepEqual(g('runsOf')(q, new Set([l[0].id, l[1].id, l[3].id, l[4].id])).map((r) => r.l.map((c) => c.start / S)), [[0, 2], [6, 8]]);
  assert.deepEqual(g('runsOf')(q, new Set([l[0].id, l[2].id])), []); assert.equal(g('gapOf')(l), S * 4); g('closeGaps')(l); assert.deepEqual(l.map((c) => c.start / S), [0, 1, 2, 3, 4]); }
// 처리 순서: 잡음 → 음정
t = s.tracks[0]; t.clean = { on: true, mode: 0, amount: 0.7 }; t.tune = { on: true, key: 0, scale: 0, amount: 1, robot: false };
let need = g('songNeeds')(s); assert.equal(need.length, 4); assert.equal(need[1].from, need[0].key);
assert.equal(g('procSteps')(s, t, 'r.wav').file, 'r.wav');
need.forEach((x, i) => { s.proc[x.key] = 'p' + i + '.wav'; });
assert.equal(g('procSteps')(s, t, 'r.wav').file, 'p1.wav'); assert.equal(g('songNeeds')(s).length, 0);
s.srcs['old.wav'] = { frames: 1 }; s.proc['old.wav|x'] = 'p9.wav'; g('prune')(s); assert.deepEqual([Object.keys(s.srcs).length, Object.keys(s.proc).length], [2, 4]);
const txt = g('stateText')(s, '/d', { track: 1, a: 0, b: S * 4 }); assert.equal(txt.split('\n').filter((l) => l[0] === 'C').length, 1); assert.equal(s.tracks[0].clips.length, 3);
// 추천 묶음이 모두 엔진이 읽는 꼴로 나오는지
for (const p of g('PRESETS')) { t.chain = g('chainFrom')(s, p.c); assert(t.chain.length, p.name); const L = g('stateText')(s, '/d', null, '/ir').split('\n').filter((l) => l[0] === 'F'); assert.equal(L.length, p.c.length, p.name); for (const l of L) { const v = l.split(' '); assert.equal(v.length, 13, l); assert(v.slice(4, 12).every((x) => isFinite(+x)), l); } }
for (const f of g('FXS')) { assert(f.p.length <= 8, f.id); assert(g('FX_GROUPS').includes(f.g), f.id); }
for (const b of g('BEAT_SETS')) for (const r of b[2]) assert(!r || r.length === b[1] * 4, b[0]);
// 첫 버전에서 만든 곡 열기
const old = { v: 1, name: '옛 곡', bpm: 90, beats: 4, nextId: 9, srcs: {}, proc: {}, master: { preset: '그대로', amount: 1, vol: 1 }, tracks: [{ id: 1, name: '목소리', color: 0, vol: 1, pan: 0, preset: '발라드', autos: [], clips: [], clean: null, tune: null, fx: { eq: { on: true, low: 1, lmid: -2, mid: 0, high: 3 }, comp: { on: false, comp: 0.5 }, echo: { on: true, echo: 0.2, echoBeat: 0.5, echoFb: 0.3 }, verb: { on: true, verb: 0.3, verbSize: 0.6, verbTone: 0.5 } } }, { id: 2, name: '반주', color: 1, vol: 1, pan: 0, preset: '원음', autos: [], clips: [], fx: {} }] };
const up = g('upgrade')(old);
assert.deepEqual(up.tracks[0].chain.map((x) => x.id), ['eq', 'echo', 'verb']); assert.equal(up.tracks[1].preset, ''); assert.equal(up.v, 2);
assert(g('stateText')(up, '/d').includes('F 9 eq 1 1 -2 0 3'));
// 여러 번 녹음해서 고르기
s = g('newSong')('곡'); t = s.tracks[0]; const rec = (file, sec, from) => g('placeRecording')(s, { file, track: 1, from: from || 0, countIn: 0, a: -1, b: -1 }, S * sec, 0);
rec('t1.wav', 20); assert.equal(t.takes.length, 0);
rec('t2.wav', 18); assert.deepEqual([t.takes.length, t.takes[0].list.length, t.takes[0].cur], [1, 2, 1]);
// 조금 짧게 녹음하면 전 녹음의 꼬리는 남지 않는다
assert.deepEqual(t.clips.map((x) => x.src), ['t2.wav']);
rec('t3.wav', 5); assert.deepEqual(t.clips.map((x) => x.src), ['t3.wav', 't2.wav']); assert.equal(t.takes[0].list.length, 3);
g('pickTake')(s, t, t.takes[0], 0); assert.deepEqual(t.clips.map((x) => [x.src, x.start, x.len]), [['t1.wav', 0, S * 20]]);
g('pickTake')(s, t, t.takes[0], 2); assert.deepEqual(t.clips.map((x) => [x.src, x.start, x.len]), [['t3.wav', 0, S * 5], ['t2.wav', S * 5, S * 13]]);
g('prune')(s); assert.deepEqual(Object.keys(s.srcs).sort(), ['t1.wav', 't2.wav', 't3.wav']);
g('dropTake')(t, t.takes[0], 0); assert.equal(t.takes[0].cur, 1); g('dropTake')(t, t.takes[0], 0); assert.equal(t.takes.length, 0); assert(t.clips.every((x) => !x.tk));
rec('t4.wav', 3, S * 40); assert.equal(t.takes.length, 0);
// 되풀이: 거의 한 마디인 조각은 마디에 맞춘다
s = g('newSong')('곡'); t = s.tracks[0]; const rc = g('clipFor')(s, 'a.wav', S, 0, S * 1.98); t.clips.push(rc); g('repeatClip')(s, t, rc, 3, S / 2);
assert.deepEqual(t.clips.map((x) => x.start / S), [1, 3, 5]);
// 앞뒤 빈 곳
const pk = new Uint8Array(1000).fill(8); pk.fill(150, 200, 700); const sr = g('soundRange')(pk, 0, 480000); assert(Math.abs(sr[0] - (96000 - 3840)) < 1000 && Math.abs(sr[1] - (336000 + 14400)) < 1000, String(sr)); assert.equal(g('soundRange')(new Uint8Array(1000), 0, 480000), null);
// 다른 트랙으로 간 조각: 잘려 나간 소리는 끝을 끌어도 나오지 않는다. 같은 트랙에서는 다시 나온다
s = g('newSong')('곡'); s.tracks.push(g('newTrack')(9, '둘째', 1)); s.srcs['a.wav'] = { frames: S * 10, ch: 1 };
const [ta, tb] = s.tracks, w = g('clipFor')(s, 'a.wav', 0, 0, S * 10); ta.clips.push(w);
const mid = g('splitClip')(s, ta, w, S * 4); g('splitClip')(s, ta, mid, S * 6);
const before = JSON.stringify(ta.clips), p2 = g('pasteClip')(s, tb, mid, ta.id, S * 20.5);
assert.equal(JSON.stringify(ta.clips), before); assert.deepEqual([p2.start, p2.off, p2.len], [S * 20.5, S * 4, S * 2]);
g('trimEnd')(s, p2, S * 99); g('trimStart')(s, p2, 0); assert.deepEqual([p2.start, p2.off, p2.len], [S * 20.5, S * 4, S * 2]);
g('trimEnd')(s, p2, S * 21.5); assert.equal(p2.len, S); g('trimEnd')(s, p2, S * 99); assert.equal(p2.len, S * 2);
const p3 = g('pasteClip')(s, ta, mid, ta.id, S * 30); g('trimEnd')(s, p3, S * 99); assert.equal(p3.len, S * 6);
// 끌어서 늘리기: 4분의 1에서 4배까지, 또 늘릴 때는 처음 소리에서
assert.deepEqual({ ...g('stretchSpan')(s, mid, false, S * 7) }, { start: S * 4, len: S * 3, org: S * 2 });
assert.deepEqual({ ...g('stretchSpan')(s, mid, true, S * 3) }, { start: S * 3, len: S * 3, org: S * 2 });
assert.equal(g('stretchSpan')(s, mid, false, S * 99).len, S * 8); assert.equal(g('stretchSpan')(s, mid, false, 0).len, S / 2);
assert.deepEqual({ ...g('stretchSpan')(s, mid, true, -S * 9) }, { start: 0, len: S * 6, org: S * 2 });
s.srcs['p.wav'] = { frames: S * 3, ch: 1, st: { src: 'a.wav', off: S * 4, len: S * 2 } }; const sc = { id: 77, src: 'p.wav', start: 0, off: S * 1.5, len: S * 1.5 };
assert.deepEqual({ ...g('stretchFrom')(s, sc) }, { src: 'a.wav', off: S * 5, len: S });
ta.clips = [sc]; tb.clips = []; g('prune')(s); assert.deepEqual(Object.keys(s.srcs).sort(), ['a.wav', 'p.wav']);
// 여러 조각 복사: 서로의 자리와 트랙 차이를 지키고, 트랙이 모자라면 새로 만든다
s = g('newSong')('곡'); s.srcs['a.wav'] = { frames: S * 10, ch: 1 }; s.tracks.push(g('newTrack')(s.nextId++, '둘', 1));
const ma = g('clipFor')(s, 'a.wav', S * 3, 0, S * 2), mb = g('clipFor')(s, 'a.wav', S, S * 5, S * 4); s.tracks[0].clips.push(ma); s.tracks[1].clips.push(mb);
const cp = g('copyOf')(s, new Set([ma.id, mb.id])); assert.equal(cp.len, S * 4); assert.equal(g('copyOf')(s, new Set()), null);
s.tracks[0].clips = []; s.tracks[1].clips = []; g('prune')(s); // 잘라내어 원래 소리 기록이 없어져도
const got = g('pasteAll')(s, cp, 1, S * 20); assert.equal(s.tracks.length, 3);
assert.deepEqual([s.tracks[1].clips[0].start, s.tracks[1].clips[0].len, s.tracks[2].clips[0].start, s.tracks[2].clips[0].off], [S * 22, S * 2, S * 20, S * 5]);
assert.ok(s.srcs['a.wav']); assert.equal(new Set(got.map((x) => x.id).concat(ma.id, mb.id)).size, 4);
// 빈칸 지우기: 바로 뒤 조각만, 이 트랙만, 모든 트랙
{ const mk = () => { const q = g('newSong')('곡'); q.srcs['a.wav'] = { frames: S * 100, ch: 1 }; q.tracks.push(g('newTrack')(q.nextId++, '반주', 1)); q.tracks[0].clips.push(g('clipFor')(q, 'a.wav', S * 2, 0, S * 3), g('clipFor')(q, 'a.wav', S * 9, S * 9, S * 2), g('clipFor')(q, 'a.wav', S * 12, S * 12, S)); q.tracks[1].clips.push(g('clipFor')(q, 'a.wav', 0, 0, S * 30)); q.marks = [{ t: 0, name: '전주' }, { t: S * 7, name: '1절' }, { t: S * 12, name: '2절' }]; q.tracks[0].autos = [{ t: S, v: 1 }, { t: S * 6, v: 0.5 }, { t: S * 12, v: 1 }]; return q; };
  const at = (q, i) => q.tracks[i].clips.map((c) => [c.start / S, c.len / S, c.off / S]);
  let q = mk(), t0 = q.tracks[0], G = g('gapAt'); assert.deepEqual([G(t0, S).a, G(t0, S).b], [0, S * 2]); assert.equal(G(t0, S * 3), null); assert.equal(G(t0, S * 20), null); let h = G(t0, S * 7); assert.deepEqual([h.a, h.b], [S * 5, S * 9]);
  g('closeGap')(q, t0, h, 'one'); assert.deepEqual(at(q, 0), [[2, 3, 0], [5, 2, 9], [12, 1, 12]]);
  q = mk(); t0 = q.tracks[0]; g('closeGap')(q, t0, G(t0, S * 7), 'track'); assert.deepEqual(at(q, 0), [[2, 3, 0], [5, 2, 9], [8, 1, 12]]); assert.deepEqual(at(q, 1), [[0, 30, 0]]); assert.deepEqual(t0.autos.map((a) => a.t / S), [1, 8]); assert.equal(q.marks[2].t, S * 12);
  q = mk(); t0 = q.tracks[0]; g('closeGap')(q, t0, G(t0, S * 7), 'all'); assert.deepEqual(at(q, 0), [[2, 3, 0], [5, 2, 9], [8, 1, 12]]); assert.deepEqual(at(q, 1), [[0, 5, 0], [5, 21, 9]]); assert.deepEqual(q.marks.map((m) => m.t / S), [0, 5, 8]); }
// 연주 없는 곳 비우기: 크게 분 두 곳만 남고 자리는 그대로, 작은 숨소리와 짧게 부딪힌 소리는 사라진다
{ const q = g('newSong')('곡'), t0 = q.tracks[0], pv = new Uint8Array(2000).fill(6); pv.fill(150, 200, 600); pv.fill(120, 630, 700); pv.fill(140, 1200, 1500); pv.fill(24, 900, 960); pv.fill(200, 1000, 1003); q.srcs['a.wav'] = { frames: 960000, ch: 1 };
  const k = g('clipFor')(q, 'a.wav', S, 0, 960000); t0.clips.push(k); const l = g('playedSpans')(pv, 0, 960000, 1); assert.deepEqual([...l].map((x) => [...x]), [[96000 - 4800, 336000 + 19200], [576000 - 4800, 720000 + 19200]]);
  assert(g('keepSpans')(q, t0, new Map([[k.id, l]])) > 300000); assert.deepEqual(t0.clips.map((c) => [c.start - c.off, c.off]), [[S, 91200], [S, 571200]]); assert.equal(new Set(t0.clips.map((c) => c.id)).size, 2);
  assert.equal(g('playedSpans')(new Uint8Array(500).fill(3), 0, 240000, 1), null); assert.equal(g('playedSpans')(new Uint8Array(1000).fill(150), 0, 480000, 1).length, 1); }
// 한 조각씩 앞으로 가기
{ const q = { clips: [2, 9, 9.5, 20].map((v) => ({ start: S * v, len: S })) }, P = (f, near, also) => g('prevStart')(q, S * f, S * (near || 0), also == null ? null : S * also) / S;
  assert.deepEqual([P(21), P(20), P(9.5), P(9), P(5), P(2), P(1), P(0)], [20, 9.5, 9, 2, 2, 0, 0, 0]); assert.deepEqual([P(20.6, 1), P(9.8, 1), P(9.3, 1), P(21.5, 1)], [9.5, 9, 2, 20]); assert.deepEqual([P(19, 0, 15), P(15, 0, 15), P(20, 0, 20)], [15, 9.5, 9.5]); assert.equal(g('prevStart')({ clips: [] }, S * 5, 0, null), 0); }
// 절 표시
{ const k = { start: S * 2, off: S, len: S * 200 }, M = (r) => g('versesToMarks')(r, k).map((m) => m.name + m.t / S);
  assert.deepEqual(M({ start: 1, bounds: [12, 52, 92], end: 100 }), ['전주2', '1절13', '2절53', '후주93']); assert.deepEqual(M({ start: 1, bounds: [2, 42], end: 43 }), ['1절3']); assert.deepEqual(M({ start: 0, bounds: [], end: 9 }), []); }
// 저장할 파일 이름: 저절로 붙은 곡 이름만 같이 바뀐다
{ const F = g('fileName'), N = g('setFileName'), q = g('newSong')('1월 3일 녹음'); q.cover = { title: '1월 3일 녹음' }; assert.equal(F(q), '1월 3일 녹음'); assert.equal(N(q, ' '), false); assert.equal(q.name, '1월 3일 녹음');
  assert.equal(N(q, ' 겨울/숲길.MP3 '), true); assert.deepEqual([q.name, q.file, F(q), q.cover.title], ['겨울 숲길', undefined, '겨울 숲길', '겨울 숲길']);
  assert.equal(N(q, '겨울 숲길 2'), false); assert.deepEqual([q.name, F(q)], ['겨울 숲길', '겨울 숲길 2']); N(q, ''); assert.equal(F(q), '겨울 숲길'); N(q, '가'); N(q, '겨울 숲길'); assert.equal(q.file, undefined);
  q.name = 'A/B: 연습'; assert.equal(F(q), 'A B 연습'); N(q, F(q)); assert.equal(q.file, undefined); q.name = '???'; assert.equal(F(q), '녹음');
  const A = g('autoName'); assert.deepEqual(['12월 31일 속도와 키', '1월 1일 곡 복사', '1월 3일 연습', '녹음', '1월 3일 녹음 좋은 것'].map((x) => A(x)), [true, true, false, false, false]); }
console.log('곡 편집 시험 통과');
