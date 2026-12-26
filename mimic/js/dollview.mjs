/* 사진으로 만든 인형을 화면에 올리고, 영상에서 읽은 관절 회전을 입힙니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { BONES } from './solve.mjs';

const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' };
for (const s of ['left', 'right']) Object.assign(PARENT, { [s + 'Shoulder']: 'chest', [s + 'UpperArm']: s + 'Shoulder', [s + 'LowerArm']: s + 'UpperArm', [s + 'Hand']: s + 'LowerArm', [s + 'UpperLeg']: 'hips', [s + 'LowerLeg']: s + 'UpperLeg', [s + 'Foot']: s + 'LowerLeg' });
const CHAIN = Object.keys(PARENT), AT = Object.fromEntries(BONES.map((b, i) => [b, i]));

function paint(tex, side, arm) {
  const m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    if (arm) {
      s.uniforms.armMap = { value: arm };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float armOf; varying float vA;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvA = armOf;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D armMap; varying float vA;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, texture2D(armMap, vMapUv).rgb, clamp(vA, 0.0, 1.0));');
    }
    if (side) {
      s.uniforms.sideMap = { value: side };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uvSide; attribute float sideMix; varying vec2 vS; varying float vM;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvS = uvSide; vM = sideMix;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D sideMap; varying vec2 vS; varying float vM;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, texture2D(sideMap, vS).rgb, clamp(vM, 0.0, 1.0));');
    }
    /* 사진에 이미 빛이 들어 있으므로, 둥근 느낌만 살짝 더합니다. */
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = diffuseColor.rgb * (0.80 + 0.20 * clamp(normal.z, 0.0, 1.0));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'doll' + (side ? 1 : 0) + (arm ? 1 : 0); return m;
}
const picture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };

export function makeDoll(id, d) {
  const root = new THREE.Group(), body = new THREE.Group(), bones = d.bones.map(b => { const o = new THREE.Bone(); o.name = b.name; return o; }), node = Object.fromEntries(bones.map(b => [b.name, b]));
  d.bones.forEach((b, i) => { const p = b.par < 0 ? [0, 0, 0] : d.bones[b.par].a; bones[i].position.set(b.a[0] - p[0], b.a[1] - p[1], b.a[2] - p[2]); (b.par < 0 ? body : bones[b.par]).add(bones[i]); });
  root.add(body); body.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(bones), sideTex = d.tex.side ? picture(d.tex.side) : null, trash = [sk, sideTex];
  const n = d.jw.length / 4, normals = [];
  for (const k of ['front', 'back']) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d[k].pos, 3)); g.setIndex(k === 'front' ? d.idx : d.idx.map((v, i, a) => a[i - (i % 3) + [0, 2, 1][i % 3]])); g.computeVertexNormals(); normals.push(g); }
  /* 앞뒤가 만나는 테두리에서 법선을 이어 이음새가 덜 보이게 합니다. */
  const na = normals[0].attributes.normal, nb = normals[1].attributes.normal, pa = d.front.pos, pb = d.back.pos, v = new THREE.Vector3(), u = new THREE.Vector3();
  for (let i = 0; i < n; i++) if (Math.abs(pa[i * 3 + 2] - pb[i * 3 + 2]) < 1e-5) { v.fromBufferAttribute(na, i).add(u.fromBufferAttribute(nb, i)).normalize(); na.setXYZ(i, v.x, v.y, v.z); nb.setXYZ(i, v.x, v.y, v.z); }
  ['front', 'back'].forEach((k, w) => {
    const g = normals[w], t = picture(d.tex[k]); g.setAttribute('uv', new THREE.BufferAttribute(d[k].uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(d.ji, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(d.jw, 4));
    if (sideTex) { const m = new Float32Array(n), N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = Math.abs(N.getX(i)), e = Math.max(0, Math.min(1, (a - 0.72) / 0.2)); m[i] = e * e * (3 - 2 * e) * d.sideW[i] * (w ? 1 : d.fore[i]); } g.setAttribute('uvSide', new THREE.BufferAttribute(d[k].uvs, 2)); g.setAttribute('sideMix', new THREE.BufferAttribute(m, 1)); }
    const at = d.tex[k + 'Arm'] ? picture(d.tex[k + 'Arm']) : null; if (at) g.setAttribute('armOf', new THREE.BufferAttribute(d.armOf, 1)); const mat = paint(t, sideTex, at), mesh = new THREE.SkinnedMesh(g, mat); mesh.frustumCulled = false; body.add(mesh); mesh.bind(sk, new THREE.Matrix4()); trash.push(g, t, at, mat);
  });
  /* 사진 속 자세(팔을 벌린 각도)를 표준 자세와 이어 주는 값 */
  const rest = {}; d.bones.forEach(b => { const w = new THREE.Vector3(b.b[0] - b.a[0], b.b[1] - b.a[1], 0).normalize(), q = new THREE.Quaternion(); if (/Arm|Hand/.test(b.name)) q.setFromUnitVectors(u.set(b.name[0] === 'l' ? 1 : -1, 0, 0), w); else if (/UpperLeg|LowerLeg/.test(b.name)) q.setFromUnitVectors(u.set(0, -1, 0), w); rest[b.name] = q.invert(); });
  let top = 0, floor = 9; for (let i = 0; i < n; i++) { top = Math.max(top, pa[i * 3 + 1]); floor = Math.min(floor, pa[i * 3 + 1]); }
  const low = [['leftFoot', 1], ['rightFoot', 1], ['leftLowerLeg', 0], ['rightLowerLeg', 0], ['hips', 0], ['leftHand', 0], ['rightHand', 0]].map(([k, foot]) => ({ o: node[k], b: d.bones.find(b => b.name === k), foot }));
  const W = Object.fromEntries(['hips', ...CHAIN].map(k => [k, new THREE.Quaternion()])), G = {}, q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), hipY = bones[0].position.y;
  return {
    id, root, top, node,
    pose(clip, i, j, k) {
      const B = BONES.length, local = name => q.fromArray(clip.q, (i * B + AT[name]) * 4).slerp(q2.fromArray(clip.q, (j * B + AT[name]) * 4), k);
      W.hips.copy(local('hips')); for (const c of CHAIN) W[c].copy(W[PARENT[c]]).multiply(local(c));
      d.bones.forEach((b, m) => {
        const t = (G[b.name] = G[b.name] || new THREE.Quaternion()).copy(W[b.name]).multiply(rest[b.name]), par = b.par < 0 ? null : G[d.bones[b.par].name];
        /* 손가락이 없으니 손은 팔을 많이 따라가게, 발도 너무 꺾이지 않게 합니다. */
        if (/Hand/.test(b.name)) t.copy(q.copy(par).slerp(t, 0.35)); else if (/Foot/.test(b.name)) t.copy(q.copy(par).slerp(t, 0.6));
        bones[m].quaternion.copy(par ? q.copy(par).invert().multiply(t) : t);
      });
      const mix = (a, s, c) => a[i * s + c] * (1 - k) + a[j * s + c] * k, hip = bones[0]; hip.position.set(d.bones[0].a[0] + mix(clip.x, 1, 0), hipY, d.bones[0].a[2]); body.updateMatrixWorld(true);
      let min = 9; for (const l of low) { const r = l.foot ? Math.max(0.01, l.b.a[1] - floor) : 0.05; const y = l.o.getWorldPosition(v).y - r; if (y < min) min = y; if (l.foot) { const e = l.o.localToWorld(u.set(l.b.b[0] - l.b.a[0], l.b.b[1] - l.b.a[1], 0)).y; if (e < min) min = e; } }
      hip.position.y += -min + mix(clip.up, 1, 0); body.updateMatrixWorld(true);
    },
    update() {}, free() { trash.forEach(t => t && t.dispose && t.dispose()); }
  };
}
