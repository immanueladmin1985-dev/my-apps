/* 엄지 끝마디를 짧게 (개발용, 한 번 돌림).  node thumb.mjs <cm> : 엄지 끝 관절에서 손끝까지를 이 길이로.
   뼈 자리는 그대로 두므로 동작 파일은 바뀌지 않습니다. 여러 번 돌려도 결과가 같습니다. */
import fs from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { ROOT, person, sub, dot, unit, len } from './body.mjs';
const want = +process.argv[2] || 1.85;
for (const who of ['woman', 'man']) {
  const file = `${ROOT}avatar/our/body-${who}.bin`, p = person(who), raw = Buffer.from(gunzipSync(fs.readFileSync(file))), n = raw.readUInt32LE(12), js = JSON.parse(raw.subarray(20, 20 + n).toString()), o0 = 28 + n;
  for (const s of 'LR') {
    const mi = js.meshes.findIndex(m => m.primitives.some(r => js.materials[r.material].name === `Hand${s}_SKIN`)), a = js.accessors[js.meshes[mi].primitives[0].attributes.POSITION], v = js.bufferViews[a.bufferView], st = v.byteStride || 12, o = o0 + (v.byteOffset || 0) + (a.byteOffset || 0), c = p.rest[p.no[s + '_Finger02']].t, d = unit(sub(c, p.rest[p.no[s + '_Finger01']].t)), get = i => [0, 1, 2].map(k => raw.readFloatLE(o + i * st + k * 4) * 100), L = [];
    for (let i = 0; i < a.count; i++) { const e = sub(get(i), c), t = dot(e, d), r = Math.hypot(...[0, 1, 2].map(k => e[k] - d[k] * t)); if (t > 0 && t < 4 && r < 1.6) L.push([i, t]); }
    const top = Math.max(...L.map(x => x[1])), k = want / top; for (const [i, t] of L) { const q = get(i); for (let x = 0; x < 3; x++) raw.writeFloatLE((q[x] + d[x] * t * (k - 1)) / 100, o + i * st + x * 4); }
    const all = Array.from({ length: a.count }, (_, i) => get(i).map(x => x / 100)); a.min = [0, 1, 2].map(x => Math.min(...all.map(q => q[x]))); a.max = [0, 1, 2].map(x => Math.max(...all.map(q => q[x])));
    console.log(who, s, '점', L.length, top.toFixed(2), '→', want);
  }
  /* 글자 부분의 길이가 달라질 수 있어 다시 묶음 */
  let t = Buffer.from(JSON.stringify(js)); while (t.length % 4) t = Buffer.concat([t, Buffer.from(' ')]); const bin = raw.subarray(20 + n), h = Buffer.alloc(20); raw.copy(h, 0, 0, 20); h.writeUInt32LE(20 + t.length + bin.length, 8); h.writeUInt32LE(t.length, 12); fs.writeFileSync(file, gzipSync(Buffer.concat([h, t, bin]), { level: 9 }));
}
