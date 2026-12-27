'use strict';
/* 싱크 계산 시험: node moacut/tools/sync-test.js
   노래처럼 되풀이되는 소리를 만들고, 자리마다 다른 울림·잡음·음량으로 "각자 찍은 영상"을 흉내 냅니다. */
const assert = require('assert');
const { syncAll, SR } = require('../js/sync.js');

let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

/* 같은 가락이 4번 되풀이되고 그때마다 목소리(잡음 섞인 음)가 조금 다름 */
function song(sec) {
  const x = new Float32Array(sec * SR), tune = Array.from({ length: 32 }, () => 220 * Math.pow(2, Math.floor(rnd() * 14) / 12));
  const beat = 0.5;
  for (let k = 0; k * beat < sec; k++) {
    const f = tune[k % 32] * (1 + (rnd() - 0.5) * 0.01), t0 = k * beat + (rnd() - 0.5) * 0.06, amp = 0.2 + rnd() * 0.3;
    for (let i = 0; i < 0.45 * SR; i++) {
      const p = Math.floor(t0 * SR) + i; if (p < 0 || p >= x.length) continue;
      const t = i / SR;
      x[p] += amp * Math.exp(-5 * t) * (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(4 * Math.PI * f * t) + 0.3 * Math.sin(6 * Math.PI * f * t) + (i < 200 ? (rnd() - 0.5) : 0));
    }
  }
  return x;
}
/* start 초부터 len 초를 찍음. ppm: 시계 어긋남 */
function shoot(x, start, len, { noise = 0.02, gain = 1, ppm = 0, echo = 0.3 } = {}) {
  const y = new Float32Array(Math.floor(len * SR)), taps = Array.from({ length: 12 }, () => [Math.floor(200 + rnd() * 2500), (rnd() - 0.5) * echo]);
  for (let i = 0; i < y.length; i++) {
    const p = (start + i / SR * (1 + ppm * 1e-6)) * SR, j = Math.floor(p), f = p - j;
    let v = (x[j] || 0) * (1 - f) + (x[j + 1] || 0) * f;
    for (const [d, g] of taps) v += (x[j - d] || 0) * g;
    y[i] = gain * v + (rnd() - 0.5) * 2 * noise;
  }
  return y;
}
function check(name, x, shots, tol) {
  const xs = shots.map(s => s.x || shoot(x, s.at, s.len, s)), t = Date.now();
  const r = syncAll(xs, xs.map(v => v.length / SR));
  const good = shots.map((s, i) => i).filter(i => !shots[i].alone), base = r[good[0]].off - shots[good[0]].at;
  for (const i of good) {
    assert(r[i].ok, `${name}: ${i}번을 못 맞춤`);
    for (const at of [0, shots[i].len]) {
      const T = r[i].off + at / r[i].rate, want = shots[i].at + at * (1 + (shots[i].ppm || 0) * 1e-6) + base;
      assert(Math.abs(T - want) < tol, `${name}: ${i}번 ${at}초 지점 오차 ${((T - want) * 1000).toFixed(1)}ms`);
    }
  }
  shots.forEach((s, i) => { if (s.alone) assert(!r[i].ok, `${name}: ${i}번은 다른 소리인데 맞췄다고 함`); });
  console.log('통과', name, `${Date.now() - t}ms`, r.map(v => v.score ? `${v.score.toFixed(0)}/${v.agree.toFixed(2)}` : '-').join(' '));
}

const x = song(200);
check('시작이 제각각', x, [{ at: 5, len: 180 }, { at: 20, len: 150, noise: 0.08, gain: 0.3 }, { at: 0, len: 60, echo: 0.6 }], 0.01);
check('시끄러운 자리', x, [{ at: 0, len: 190 }, { at: 47.313, len: 90, noise: 0.25 }], 0.012);
check('앞뒤로 나눠 찍어 사슬로 이어짐', x, [{ at: 0, len: 80 }, { at: 60, len: 90 }, { at: 130, len: 65 }], 0.012);
check('짧은 영상', x, [{ at: 0, len: 190 }, { at: 101.7, len: 12 }], 0.01);
check('관계없는 영상과 소리 없는 영상', x, [{ at: 0, len: 150 }, { at: 30, len: 100 }, { alone: true, x: song(60) }, { alone: true, x: new Float32Array(0) }], 0.01);
check('긴 예배, 시계 어긋남', song(1500), [{ at: 0, len: 1490 }, { at: 100, len: 1390, ppm: 60, noise: 0.05 }], 0.015);
