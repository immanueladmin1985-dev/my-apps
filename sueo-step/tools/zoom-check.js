/* 멀리 있을 때 잘라 키우기(Zoom) 셈 점검 (개발용). 쓰는 법: node tools/zoom-check.js */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'hands.js'), 'utf8');
const Zoom = new Function(src.slice(src.indexOf('const Zoom ='), src.indexOf('const Hands =')) + 'return Zoom;')();
assert.strictEqual(Zoom.pick([640, 300, 300], 1280, 960), null, '가까우면 화면 전체');
assert.strictEqual(Zoom.pick(null, 1280, 960), null, '얼굴이 없으면 화면 전체');
const b = Zoom.pick([640, 300, 60], 1280, 960);
assert.deepStrictEqual(b.map(Math.round), [454, 180, 372]);
assert.strictEqual(Zoom.pick([645, 302, 61], 1280, 960), b, '조금 움직이면 칸은 그대로');
assert.notStrictEqual(Zoom.pick([760, 300, 60], 1280, 960), b, '많이 움직이면 다시 잡음');
const p = Zoom.back([{ x: 0.5, y: 0.5, z: 0.1 }], b, 1280, 960)[0];
assert.ok(Math.abs(p.x * 1280 - 640) < 1e-6 && Math.abs(p.y * 960 - 366) < 1e-6 && Math.abs(p.z * 1280 - 37.2) < 1e-6, '화면 좌표로 되돌리기');
console.log('정상');
