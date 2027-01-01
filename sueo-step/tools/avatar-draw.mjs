/* 브라우저(WebGL) 없이 아바타를 그림으로 그리는 작은 도구(개발용). 앱에서는 쓰지 않습니다.
   앱의 화면(avatar/view.js)과 같은 인물 파일과 동작 파일을 쓰고, 색과 그늘은 비슷하게만 흉내 냅니다.
   그림 읽고 쓰기에 ffmpeg 를 씁니다. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { ROOT } from './avatar-node.mjs';
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';

const ff = (args, input) => { const r = spawnSync('ffmpeg', ['-v', 'error', ...args], { input, maxBuffer: 1 << 28 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };
export const png = (rgb, W, H, file) => ff(['-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', '-frames:v', '1', file], Buffer.from(rgb.buffer, rgb.byteOffset, rgb.byteLength));

/* avatar/our/ 의 인물 하나(woman, man). 예전 이름 mina 로 불러도 여자가 나옵니다. */
async function part(file) {
  const raw = gunzipSync(fs.readFileSync(file)), n = raw.readUInt32LE(12), js = JSON.parse(raw.subarray(20, 20 + n).toString()), bin = raw.subarray(28 + n);
  const pix = i => { const v = js.bufferViews[js.images[i].bufferView], b = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); const S = 512; return new Uint8Array(ff(['-f', 'webp_pipe', '-i', '-', '-vf', `scale=${S}:${S}`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], b)); };
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'EXT_texture_webp', loadTexture: i => { const t = new THREE.DataTexture(pix(js.textures[i].extensions.EXT_texture_webp.source), 512, 512); t.flipY = false; return Promise.resolve(t); } }));
  return loader.parseAsync(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), '');
}
export async function person(id) {
  if (id !== 'man') id = 'woman';
  const at = f => path.join(ROOT, 'avatar/our', f), meta = JSON.parse(fs.readFileSync(at('rig.json'), 'utf8'));
  /* studio/work.js 가 Math.random 을 멈춰 두어, 그대로 읽으면 재질 이름표가 모두 같아집니다. */
  const still = Math.random; let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const head = await part(at(`head-${id}.bin`)), body = await part(at(`body-${id}.bin`)); Math.random = still;
  const root = new THREE.Group(), node = {}, more = [], mesh = []; root.scale.setScalar(meta.scale); root.add(head.scene);
  head.scene.traverse(o => { node[o.name] = o; }); body.scene.traverse(o => { if (o.isSkinnedMesh) more.push(o); });
  for (const o of more) { o.removeFromParent(); head.scene.add(o); node[o.name] = o; o.bind(new THREE.Skeleton(o.skeleton.bones.map(b => node[b.name]), o.skeleton.boneInverses), o.bindMatrix); }
  /* 표정 그림 여섯 칸 가운데 눈 뜬 얼굴(0), 이를 보인 입(2), 벌린 입(3)만 얹습니다. 앱(avatar/our/our.mjs)의 표정보다 훨씬 단순합니다. */
  const W = 768, H = 480, cells = new Uint8Array(ff(['-i', at(`face-${id}.webp`), '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']));
  const face = { lip: 0, at(x, y) { const u = x / 0.00113, v = (1.4086 - y) / 0.00113, eye = Math.hypot((Math.abs(u) - 36) / 26, (v + 1.5) / 21) < 1, lip = Math.hypot(u / 28, (v - 49) / 14) < 1; if (!eye && !lip) return -1; const c = eye ? 0 : face.lip, i = Math.floor((c % 3 + (u + 64) / 128) * W / 3), j = Math.floor((Math.floor(c / 3) + (v + 44) / 120) * H / 2); return (j * W + i) * 3; }, cells };
  head.scene.traverse(o => { if (!o.isMesh) return; const m = o.material, c = m.color.clone().convertLinearToSRGB(); mesh.push({ o, tex: m.map && m.map.image.data, c: [c.r, c.g, c.b], flat: /^(Head|Ear|Neck)/.test(m.name), cut: m.alphaTest || 0, two: m.side === THREE.DoubleSide, skin: /SKIN/.test(m.name), clear: false, face: /^Head/.test(m.name) ? face : null }); });
  /* 두 손을 한 덩어리로(follow/pen.mjs 가 손끼리 파묻히는 깊이를 잴 때 씀). 그리지는 않습니다. */
  const two = more.filter(o => /^Hand/.test(o.name)), g = new THREE.BufferGeometry(), index = []; let base = 0;
  for (const [k, n, T] of [['position', 3, Float32Array], ['skinIndex', 4, Uint16Array], ['skinWeight', 4, Float32Array]]) { const v = []; for (const o of two) { const t = o.geometry.attributes[k]; for (let i = 0; i < t.count; i++) for (let c = 0; c < n; c++) v.push(t.getComponent(i, c)); } g.setAttribute(k, new THREE.BufferAttribute(T.from(v), n)); }
  for (const o of two) { for (let i = 0; i < o.geometry.index.count; i++) index.push(o.geometry.index.getX(i) + base); base += o.geometry.attributes.position.count; }
  g.setIndex(index); const hands = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()); head.scene.add(hands); hands.bind(two[0].skeleton, two[0].bindMatrix);
  return { id, meta, root, node, mesh, face, hands, bones: meta.bones.map(b => node[b]) };
}
/* 동작의 f 번째 장면(소수도 됨)으로 자세를 잡습니다. avatar/view.js 의 pose() 와 같습니다. */
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ax = new THREE.Vector3(1, 0, 0);
export function pose(p, w, f) {
  const last = w.frames - 1, i = Math.max(0, Math.min(last, Math.floor(f))), j = Math.min(last, i + 1), k = Math.min(1, Math.max(0, f - i)), B = p.bones.length * 4, q = w.q;
  p.bones.forEach((b, n) => { const a = i * B + n * 4, c = j * B + n * 4; qa.set(q[a], q[a + 1], q[a + 2], q[a + 3]).normalize(); qb.set(q[c], q[c + 1], q[c + 2], q[c + 3]).normalize(); b.quaternion.copy(qa).slerp(qb, k); });
  for (const s of 'LR') { const u = p.node[s + '_UpperArm'].quaternion; let a = 2 * Math.atan2(u.x, u.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; if (p.node[s + '_UpperArmIn']) p.node[s + '_UpperArmIn'].quaternion.setFromAxisAngle(ax, -0.8 * a); }
  p.root.position.fromArray(w.p0.map((v, n) => v + w.p[i * 3 + n] * (1 - k) + w.p[j * 3 + n] * k));
  const F = w.fxNames.length, val = {}; w.fxNames.forEach((name, n) => { val[name] = (w.fx[i * F + n] * (1 - k) + w.fx[j * F + n] * k) / 150; });
  p.face.lip = val.TEETH > 0.4 ? 2 : (val.AA_VI_10_aa || 0) + (val.AA_VI_13_O || 0) > 0.3 ? 3 : 0;
  p.root.updateMatrixWorld(true);
}
/* 손 점 21개(MediaPipe 와 같은 차례)의 자리. 손끝은 마지막 마디를 조금 늘려 어림합니다. */
export function handPoints(p, s) {
  const at = n => p.node[`${s}_${n}`].getWorldPosition(new THREE.Vector3()).toArray(), out = [at('Hand')];
  for (let f = 0; f < 5; f++) { const a = at('Finger' + f), b = at(`Finger${f}1`), c = at(`Finger${f}2`), k = f ? 0.85 : 0.62; out.push(a, b, c, c.map((x, i) => x + (x - b[i]) * k)); }
  return out;
}
export const joint = (p, name) => p.node[name].getWorldPosition(new THREE.Vector3()).toArray();

/* 그리기: view = { yaw(도), at: [x, y, z], h: 화면에 담을 높이 } */
const va = new THREE.Vector3();
export function draw(p, W, H, view = {}) {
  const { yaw = 0, at = [0, 0.05, 0.12], h = 2.4, bg = [104, 122, 128] } = view, SS = 2, w2 = W * SS, h2 = H * SS;
  const col = new Float32Array(w2 * h2 * 3), dep = new Float32Array(w2 * h2).fill(1e9), kind = new Uint8Array(w2 * h2); for (let i = 0; i < w2 * h2; i++) { col[i * 3] = bg[0]; col[i * 3 + 1] = bg[1]; col[i * 3 + 2] = bg[2]; }
  const T = Math.tan(27 * Math.PI / 360), D = h / (2 * T) + 0.35, a = yaw * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), F = h2 / 2 / T;
  const L = [-0.42, 0.55, 0.72];
  /* 옆에서 볼 때의 얼굴 모양 */
  const side = Math.min(1, Math.abs(yaw) / 30) * (1 - Math.min(1, Math.max(0, (Math.abs(yaw) - 55) / 40)));
  p.mesh.forEach((M, mi) => {
    const D0 = M.o.morphTargetDictionary; if (D0) for (const k of ['TURN_L', 'TURN_R']) M.o.morphTargetInfluences[D0[k]] = (k === 'TURN_L') === (yaw > 0) ? side : 0;
    const { o } = M, g = o.geometry, n = g.attributes.position.count, uv = g.attributes.uv, ix = g.index, P = new Float32Array(n * 3);
    if (o.isSkinnedMesh) o.skeleton.update();
    for (let i = 0; i < n; i++) { o.getVertexPosition(i, va); va.applyMatrix4(o.matrixWorld); const x = va.x - at[0], y = va.y - at[1], z = va.z - at[2]; P[i * 3] = x * ca - z * sa; P[i * 3 + 1] = y; P[i * 3 + 2] = D - (x * sa + z * ca); }
    /* 부드러운 그늘을 위해 꼭짓점마다 면 방향을 더해 둡니다. */
    const N = new Float32Array(n * 3), tri = ix.count / 3;
    for (let t = 0; t < tri; t++) { const [i, j, k] = [ix.getX(t * 3) * 3, ix.getX(t * 3 + 1) * 3, ix.getX(t * 3 + 2) * 3], ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[i + 2] - P[j + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[i + 2] - P[k + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [i, j, k]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } }
    for (let t = 0; t < tri; t++) {
      const v = [ix.getX(t * 3), ix.getX(t * 3 + 1), ix.getX(t * 3 + 2)], z = v.map(i => P[i * 3 + 2]); if (z.some(q => q < 0.2)) continue;
      const X = v.map((i, q) => w2 / 2 + P[i * 3] / z[q] * F), Y = v.map((i, q) => h2 / 2 - P[i * 3 + 1] / z[q] * F), ar = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);
      if (Math.abs(ar) < 1e-6 || (!M.two && ar > 0)) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(...X) - 0.5)), x1 = Math.min(w2 - 1, Math.floor(Math.max(...X) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(...Y) - 0.5)), y1 = Math.min(h2 - 1, Math.floor(Math.max(...Y) - 0.5));
      if (x1 < x0 || y1 < y0) continue;
      const sh = v.map(i => { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; return Math.abs(N[i * 3 + 2] / l) < 0 ? 0 : (N[i * 3] * L[0] + N[i * 3 + 1] * L[1] + N[i * 3 + 2] * L[2]) / l; });
      const U = uv ? v.map(i => [uv.getX(i), uv.getY(i)]) : null, G = M.face && g.attributes.position.getZ(v[0]) > 0 ? v.map(i => [g.attributes.position.getX(i), g.attributes.position.getY(i)]) : null;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, b = ((px - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (py - Y[0])) / ar, c = ((X[1] - X[0]) * (py - Y[0]) - (px - X[0]) * (Y[1] - Y[0])) / ar, e = 1 - b - c;
        if (b < 0 || c < 0 || e < 0) continue;
        const iz = e / z[0] + b / z[1] + c / z[2], d = 1 / iz, at2 = y * w2 + x; if (d >= dep[at2] - (M.clear ? -0.004 : 0)) continue;
        let r = M.c[0], gg = M.c[1], bb = M.c[2], al = 1;
        if (M.tex && U) { const u = (e * U[0][0] / z[0] + b * U[1][0] / z[1] + c * U[2][0] / z[2]) * d, vv = (e * U[0][1] / z[0] + b * U[1][1] / z[1] + c * U[2][1] / z[2]) * d, q = ((Math.floor((vv - Math.floor(vv)) * 512) & 511) * 512 + (Math.floor((u - Math.floor(u)) * 512) & 511)) * 4; r *= M.tex[q] / 255; gg *= M.tex[q + 1] / 255; bb *= M.tex[q + 2] / 255; al = M.tex[q + 3] / 255; }
        if (al < Math.max(M.cut, 0.05)) continue;
        if (G) { const q = M.face.at(e * G[0][0] + b * G[1][0] + c * G[2][0], e * G[0][1] + b * G[1][1] + c * G[2][1]); if (q >= 0) { r = M.face.cells[q] / 255; gg = M.face.cells[q + 1] / 255; bb = M.face.cells[q + 2] / 255; } }
        const s = M.flat ? 1 : (() => { const q = e * sh[0] + b * sh[1] + c * sh[2]; return 0.74 + 0.26 * Math.min(1, Math.max(0, (q + 0.15) / 0.55)); })(), i3 = at2 * 3, k = M.clear ? al : 1;
        col[i3] = col[i3] * (1 - k) + r * 255 * s * k; col[i3 + 1] = col[i3 + 1] * (1 - k) + gg * 255 * s * k; col[i3 + 2] = col[i3 + 2] * (1 - k) + bb * 255 * s * k;
        if (!M.clear) { dep[at2] = d; kind[at2] = M.skin ? 1 : 2; }
      }
    }
  });
  /* 앞뒤가 갑자기 달라지는 곳에 가는 선을 그어 손가락이 또렷하게 보이게 합니다. */
  for (let y = 1; y < h2 - 1; y++) for (let x = 1; x < w2 - 1; x++) { const i = y * w2 + x; if (kind[i] !== 1) continue; if (Math.max(dep[i - 1], dep[i + 1], dep[i - w2], dep[i + w2]) - dep[i] > 0.025) { col[i * 3] *= 0.5; col[i * 3 + 1] *= 0.36; col[i * 3 + 2] *= 0.32; } }
  const out = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) s += col[((y * SS + j) * w2 + x * SS + i) * 3 + c]; out[(y * W + x) * 3 + c] = Math.min(255, s / SS / SS); }
  return out;
}
