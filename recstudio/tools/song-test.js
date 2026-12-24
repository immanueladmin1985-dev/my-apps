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
// 처리 순서: 잡음 → 음정
t = s.tracks[0]; t.clean = { on: true, mode: 0, amount: 0.7 }; t.tune = { on: true, key: 0, scale: 0, amount: 1, robot: false };
let need = g('songNeeds')(s); assert.equal(need.length, 4); assert.equal(need[1].from, need[0].key);
assert.equal(g('procSteps')(s, t, 'r.wav').file, 'r.wav');
need.forEach((x, i) => { s.proc[x.key] = 'p' + i + '.wav'; });
assert.equal(g('procSteps')(s, t, 'r.wav').file, 'p1.wav'); assert.equal(g('songNeeds')(s).length, 0);
s.srcs['old.wav'] = { frames: 1 }; s.proc['old.wav|x'] = 'p9.wav'; g('prune')(s); assert.deepEqual([Object.keys(s.srcs).length, Object.keys(s.proc).length], [2, 4]);
const txt = g('stateText')(s, '/d', { track: 1, a: 0, b: S * 4 }); assert.equal(txt.split('\n').filter((l) => l[0] === 'C').length, 1); assert.equal(s.tracks[0].clips.length, 3);
for (const [name, p] of g('PRESETS')) { t.fx = g('presetFx')(p); const v = g('fxLine')(t, 100).split(' '); assert.equal(v.length, 16, name); assert(v.every((x) => isFinite(+x)), name); }
console.log('곡 편집 시험 통과');
