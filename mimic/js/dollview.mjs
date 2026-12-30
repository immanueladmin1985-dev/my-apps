/* 사진으로 만든 인형을 화면에 올리고, 영상에서 읽은 관절 회전을 입힙니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { BONES } from './solve.mjs';
import { makeHand, palm } from './hand.mjs';
import { faceTrack } from './faces.mjs';
import { PARTS, shapeOf, shaped, figureOf } from './shape.mjs';

const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' };
for (const s of ['left', 'right']) Object.assign(PARENT, { [s + 'Shoulder']: 'chest', [s + 'UpperArm']: s + 'Shoulder', [s + 'LowerArm']: s + 'UpperArm', [s + 'Hand']: s + 'LowerArm', [s + 'UpperLeg']: 'hips', [s + 'LowerLeg']: s + 'UpperLeg', [s + 'Foot']: s + 'LowerLeg' });
const LIFT = 0.55, SIDE = [0.2, 0.36], CHAIN = Object.keys(PARENT), AT = Object.fromEntries(BONES.map((b, i) => [b, i]));

function paint(tex, side, arm, hand, face, tone, keep, sway) {
  const m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    if (hand) {
      /* 손 덩어리 속으로 눈길을 조금씩 따라 들어가, 그림에서 손인 곳을 만나면 그 색을 칠합니다. 손가락 사이는 비고, 옆에서 보아도 속이 찹니다. */
      Object.assign(s.uniforms, { handMap: { value: hand.map }, handCut: { value: hand.cut }, handZ: { value: new THREE.Vector3(hand.at.mid, hand.at.half, hand.at.step) }, handUv: { value: new THREE.Vector2(...hand.at.uv) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uvHand; attribute float handOf; varying vec2 vHu; varying vec3 vHr; varying float vHz; varying float vHd;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvHu = uvHand; vHd = handOf; vHz = position.z;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec3 hr = mvPosition.xyz * mat3(modelViewMatrix);\n#ifdef USE_SKINNING\nhr = hr * mat3(skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW);\n#endif\nvHr = hr;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D handMap; uniform sampler2D handCut; uniform vec3 handZ; uniform vec2 handUv; varying vec2 vHu; varying vec3 vHr; varying float vHz; varying float vHd;')
        .replace('#include <map_fragment>', `#include <map_fragment>
if (vHd > 0.01) {
  vec2 hu = vHu;
  if (vHd > 0.5) {
    vec3 st = normalize(vHr) * handZ.z * 1.5; float hz = vHz; bool hit = false;
    for (int i = 0; i < 36; i++) { if (textureLod(handCut, hu, 0.0).r > 0.45) { hit = true; break; } hu += st.xy * handUv; hz += st.z; if (abs(hz - handZ.x) > handZ.y) break; }
    if (!hit) discard;
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, textureLod(handMap, hu, 0.0).rgb, smoothstep(0.3, 0.9, vHd));
}`);
    }
    if (arm) {
      s.uniforms.armMap = { value: arm };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float armOf; varying float vA;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvA = armOf;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D armMap; varying float vA;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, texture2D(armMap, vMapUv).rgb, clamp(vA, 0.0, 1.0));');
    }
    if (side) {
      /* 귀가 머리카락에 가린 인물은, 비스듬히 볼 때 옆 그림의 귀가 하나 더 나오지 않게 옆 그림을 감춥니다. */
      s.uniforms.sideMap = { value: side }; s.uniforms.sideKeep = keep; s.uniforms.sideNow = keep.now;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uvSide; attribute float sideMix; attribute vec4 blendOf; varying vec2 vS; varying float vM; varying vec4 vBl; varying vec3 vRay;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvS = uvSide; vM = sideMix; vBl = blendOf;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec3 sr = mvPosition.xyz * mat3(modelViewMatrix);\n#ifdef USE_SKINNING\nsr = sr * mat3(skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW);\n#endif\nvRay = sr;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D sideMap; uniform float sideKeep; uniform float sideNow; varying vec2 vS; varying float vM; varying vec4 vBl; varying vec3 vRay; float sideHow = 0.0;').replace('#include <map_fragment>', `#include <map_fragment>
{
  /* 머리를 옆에서 보면 옆 그림으로 녹아들 듯 바뀝니다(sideNow 가 0에서 1로). 늘어난 눈 대신 옆 그림의 눈과 코가 보입니다. */
  float turn = asin(clamp(abs(vRay.x) / max(0.001, length(vRay.xz)), 0.0, 1.0)), go = sideNow * smoothstep(-0.03, 0.0, -vBl.z * sign(vRay.x)) * vBl.w, cut = mix(0.34, 0.14, smoothstep(1.0, 1.35, turn));
  float kept = max(mix(1.0, sideKeep, vBl.w), smoothstep(0.0, 0.35, vRay.z / max(0.001, length(vRay)))), m0 = clamp(vM, 0.0, 1.0), w0 = clamp(vBl.y, 0.0, 1.0);
  float hard = mix(m0 * kept, max(m0, smoothstep(cut - 0.1, cut + 0.1, vBl.x)), go), wide = mix(w0 * kept, max(w0, smoothstep(cut - 0.5, cut + 0.5, vBl.x)), go);
  float blur = mix(3.0, 4.5, vBl.w); vec3 sideAt = texture2D(sideMap, vS).rgb, la = textureLod(map, vMapUv, blur).rgb, lb = textureLod(sideMap, vS, blur).rgb, gap = lb - la; sideHow = hard; float other = mix(smoothstep(0.07, 0.2, length(gap)), smoothstep(0.25, 0.7, length(gap) / (0.04 + max(max(la.r + lb.r, la.g + lb.g), la.b + lb.b) * 0.5)), vBl.w);
  /* 두 그림의 밝기와 색 차이는 넓게 번지게 풀어 주고, 눈썹이나 머리카락 같은 또렷한 무늬는 한 자리에서 바꿉니다. 색이 아주 다르면 다른 물건이니 건드리지 않습니다. */
  vec3 soft = gap * (wide - hard) * (1.0 - other), most = mix(la, diffuseColor.rgb * 0.45, vBl.w) + 0.006; diffuseColor.rgb = mix(diffuseColor.rgb, sideAt, hard) + clamp(soft, -most, most);
}`);
    }
    if (face) {
      /* 얼굴 자리에 표정 그림을 끼웁니다: 바탕 얼굴 위에 눈, 입을 앞 표정에서 지금 표정으로 섞습니다. */
      Object.assign(s.uniforms, { faceMap: { value: face.map }, faceMask: { value: face.mask }, faceAt: { value: face.at }, faceEye: face.eye, faceLip: face.lip, faceJaw: face.jaw });
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D faceMap; uniform sampler2D faceMask; uniform vec4 faceAt; uniform vec3 faceEye; uniform vec3 faceLip; uniform float faceJaw;
vec3 faceCell(float i, vec2 f) { return texture2D(faceMap, vec2((mod(i, 3.0) + f.x) / 3.0, 1.0 - (floor(i / 3.0) + f.y) / 2.0)).rgb; }`).replace('#include <map_fragment>', `#include <map_fragment>
vec2 ff = (vec2(vMapUv.x, 1.0 - vMapUv.y) - faceAt.xy) / faceAt.zw;
if (ff.x > 0.01 && ff.y > 0.01 && ff.x < 0.99 && ff.y < 0.99) {
  vec3 fm = texture2D(faceMask, vec2(ff.x, 1.0 - ff.y)).rgb;
  /* faceJaw 가 1이면, 표정 그림의 머리카락이나 그늘이 앞모습의 턱을 어둡게 덮는 곳은 앞모습을 그대로 둡니다. */
  vec3 f0 = faceCell(0.0, ff); float jaw = faceJaw * smoothstep(0.03, 0.09, dot(diffuseColor.rgb - f0, vec3(0.333))) * smoothstep(0.75, 0.8, ff.y); fm.b *= 1.0 - jaw; fm.g *= 1.0 - jaw * (1.0 - smoothstep(0.6, 0.95, fm.g));
  diffuseColor.rgb = mix(diffuseColor.rgb, f0, fm.b);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(faceCell(faceEye.x, ff), faceCell(faceEye.y, ff), faceEye.z), fm.r);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(faceCell(faceLip.x, ff), faceCell(faceLip.y, ff), faceLip.z), fm.g);
}`);
    }
    if (tone) {
      s.uniforms.toneAt = { value: tone.at }; s.uniforms.toneBy = { value: tone.by };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float bareOf; varying float vB;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvB = clamp(bareOf, 0.0, 1.0);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 toneAt; uniform vec3 toneBy; varying float vB;');
    }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 meetOf; varying vec3 vMeet;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMeet = meetOf;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMeet;').replace('#include <opaque_fragment>', `${side ? 'vec3 mt = vMeet * (1.0 - sideHow);' : 'vec3 mt = vMeet;'} diffuseColor.rgb = max(vec3(0.0), diffuseColor.rgb + clamp(mt, -diffuseColor.rgb * 0.5, diffuseColor.rgb * 0.5 + 0.01));\n#include <opaque_fragment>`);
    if (sway) { s.uniforms.swayBy = { value: sway }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 swayOf; uniform vec3 swayBy[4];').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += swayBy[0] * swayOf.x + swayBy[1] * swayOf.y + swayBy[2] * swayOf.z + swayBy[3] * swayOf.w;'); }
    /* 사진에 이미 빛이 들어 있으므로, 둥근 느낌만 살짝 더합니다. */
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', (tone ? 'vec3 sk = toneAt / dot(toneAt, vec3(1.0)); diffuseColor.rgb *= mix(vec3(1.0), toneBy, vB * (1.0 - smoothstep(0.12, 0.22, distance(diffuseColor.rgb / max(0.001, dot(diffuseColor.rgb, vec3(1.0))), sk))));\n' : '') + 'outgoingLight = diffuseColor.rgb * (0.80 + 0.20 * clamp(normal.z, 0.0, 1.0)) * (gl_FrontFacing ? 1.0 : 0.7);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'doll' + (side ? 1 : 0) + (arm ? 1 : 0) + (hand ? 1 : 0) + (face ? 1 : 0) + (tone ? 1 : 0) + (sway ? 1 : 0); return m;
}
/* 옆 그림과 앞뒤 그림이 바뀌는 선이 톱니처럼 되지 않게 이웃 점끼리 고릅니다. */
function smooth(v, idx, n, times) {
  for (let t = 0; t < times; t++) { const s = v.slice(), c = new Float32Array(n).fill(1); for (let i = 0; i < idx.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = idx[i + a], q = idx[i + b]; s[p] += v[q]; s[q] += v[p]; c[p]++; c[q]++; } for (let i = 0; i < n; i++) v[i] = s[i] / c[i]; }
}
const picture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };

/* 움직이는 손을 붙일 캐릭터인지, 손 색은 무엇인지. 뭉툭한 손(동물 발, 장난감)은 그림의 손을 그대로 씁니다. */
export function handsOf(d) {
  if (!d.handZ) return null; const c = d.tex.frontArm || d.tex.front, get = o => o.getContext('2d').getImageData(0, 0, o.width, o.height).data, px = { D: get(c), M: get(d.mask), w: c.width, h: c.height }, l = palm(d, 'left', px), r = palm(d, 'right', px);
  if (!l && !r) return null; const turn = o => ({ ...o, mid: [-o.mid[0], o.mid[1], o.mid[2]] }), at = { left: l || turn(r), right: r || turn(l) }; 
  /* 그림의 빛 때문에 두 손의 색이 조금 다르면 가운데 색으로 맞춥니다. */
  if (l && r) l.col = r.col = l.col.map((c, i) => { const e = r.col[i]; return Math.hypot(c[0] - e[0], c[1] - e[1], c[2] - e[2]) < 70 ? c.map((v, k) => Math.round((v + e[k]) / 2)) : c; }); at.blunt = Math.max(...[l, r].filter(Boolean).map(o => o.wide / o.reach)); return at;
}
/* 소매와 팔의 가장자리: 그림 맨 바깥 줄이 옆으로 길게 늘어나 얼룩지지 않게, 조금 안쪽의 색을 씁니다. */
function tuck(d) {
  const out = {}, L = ['leftUpperArm', 'leftLowerArm', 'rightUpperArm', 'rightLowerArm'].map(k => d.bones.find(b => b.name === k)), P = d.front.pos, n = d.armOf.length, near = new Array(n), wide = L.map(() => new Float32Array(16));
  const rate = (uv, c) => { let x = 0, y = 0, xx = 0, xy = 0; for (let i = 0; i < n; i++) { const u = P[i * 3 + c], t = uv[i * 2 + c]; x += u; y += t; xx += u * u; xy += u * t; } return (n * xy - x * y) / (n * xx - x * x); };
  for (let i = 0; i < n; i++) {
    if (d.armOf[i] < 0.5 || d.handOf[i] > 0.3) continue; let best = null; const x = P[i * 3], y = P[i * 3 + 1];
    L.forEach((b, m) => { if ((b.name[0] === 'l') !== x > 0) return; const dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], l = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x - b.a[0]) * dx + (y - b.a[1]) * dy) / l)), ox = x - b.a[0] - dx * t, oy = y - b.a[1] - dy * t, o = Math.hypot(ox, oy); if (!best || o < best.o) best = { m, k: Math.min(15, Math.floor(t * 16)), o, ox, oy, end: t === 1 && m % 2 === 1 }; });
    if (best && !best.end) { near[i] = best; wide[best.m][best.k] = Math.max(wide[best.m][best.k], best.o); }
  }
  for (const k of ['front', 'back']) { const uv = d[k].uv.slice(), ku = rate(uv, 0), kv = rate(uv, 1); near.forEach((b, i) => { const w = wide[b.m][b.k]; if (!w) return; const e = 0.34 * Math.max(0, (b.o / w - 0.5) / 0.5) ** 2 * (w / (b.o || 1)); uv[i * 2] -= b.ox * e * ku; uv[i * 2 + 1] -= b.oy * e * kv; }); out[k] = { ...d[k], uv }; }
  return { ...d, ...out };
}
/* 머리에서 앞 그림과 옆 그림을 잇는 자리. 섞으면 앞 그림의 머리카락 위에 옆 그림의 볼과 귀가 비쳐 보이므로,
   줄마다 두 그림의 색이 가장 비슷한 곳을 골라 거기서 한 번에 바꿉니다. 비슷하면 앞 그림이 길게 늘어나기 바로 전을 고릅니다. */
const PULL = 0.16;
function seam(d, N, m, toe) {
  const n = d.sideW.length, P = d.front.pos, of = d.bones.map(b => (/^(head|neck)$/.test(b.name) ? 1 : 0)), H = new Float32Array(n); for (let i = 0; i < n * 4; i++) H[i >> 2] += of[d.ji[i]] * d.jw[i];
  const L = []; for (let i = 0; i < Math.min(d.idx.length, 3000); i += 3) { const a = d.idx[i] * 3, b = d.idx[i + 1] * 3; L.push(Math.abs(P[a + 1] - P[b + 1])); } const cell = L.filter(v => v > 1e-5).sort((a, b) => a - b)[L.length >> 2] || 0.01;
  const read = (c, uv) => { const D = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return i => { const x = Math.max(0, Math.min(c.width - 1, Math.round(uv[i * 2] * c.width))), y = Math.max(0, Math.min(c.height - 1, Math.round((1 - uv[i * 2 + 1]) * c.height))), o = (y * c.width + x) * 4; return [D[o], D[o + 1], D[o + 2]]; }; };
  let x = 0, y = 0, xx = 0, xy = 0; for (let i = 0; i < n; i++) { const u = P[i * 3], t = d.front.uv[i * 2]; x += u; y += t; xx += u * u; xy += u * t; } const rate = (n * xy - x * y) / (n * xx - x * x);
  const A = read(d.tex.front, d.front.uv), B = read(d.tex.side, d.front.uvs), K = 24;
  /* 몸통: 앞에서 잘 보이는 곳에 옆 그림의 다른 색(스카프, 옷깃)이 비치면 앞 그림을 씁니다. */
  const keep = new Float32Array(n).fill(1); for (let i = 0; i < n; i++) if (H[i] < 0.7 && m[i] > 0.01 && toe[i] < 0.5) { const a = A(i), b = B(i), e = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 255, face = Math.max(0, Math.min(1, (0.93 - Math.abs(N.getX(i))) / 0.12)); keep[i] = 1 - face * Math.max(0, Math.min(1, (e - 0.12) / 0.12)); }
  for (let r = 0; r < 2; r++) { const q = keep.slice(); for (let k = 0; k < d.idx.length; k += 3) { const v = Math.min(q[d.idx[k]], q[d.idx[k + 1]], q[d.idx[k + 2]]); for (let e = 0; e < 3; e++) keep[d.idx[k + e]] = Math.min(keep[d.idx[k + e]], v + 0.25); } } for (let i = 0; i < n; i++) m[i] *= keep[i];
  let ears = 0; for (const s of [1, -1]) {
    const rows = new Map(); for (let i = 0; i < n; i++) if (H[i] > 0.3 && P[i * 3] * s > 0) { const y = Math.round(P[i * 3 + 1] / cell); rows.has(y) ? rows.get(y).push(i) : rows.set(y, [i]); }
    /* 머리 둘레의 맨 바깥 줄은 배경과 섞인 색이라, 조금 안쪽의 색을 씁니다. */
    for (const l of rows.values()) { l.sort((a, b) => (P[b * 3] - P[a * 3]) * s); if (l.length > 8) [1.5, 0.9, 0.4].forEach((v, q) => { d.front.uv[l[q] * 2] -= s * v * cell * rate; }); }
    const ys = [...rows.keys()].sort((a, b) => a - b), cost = [], from = [];
    /* 귀 높이의 맨 바깥이 얼굴빛이면(귀가 드러난 머리) 늘어난 귀가 안 보이게 이음줄을 앞으로 당깁니다. 긴 머리면 앞 그림을 그대로 씁니다. */
    const face = ys.filter((_, r) => r > ys.length * 0.12 && r < ys.length * 0.5), tone = ys => { const v = ys.map(y => { const l = rows.get(y); return A(l.reduce((a, b) => (Math.abs(P[b * 3]) < Math.abs(P[a * 3]) ? b : a))); }); return [0, 1, 2].map(k => v.map(c => c[k]).sort((a, b) => a - b)[v.length >> 1]); }, skin = face.length ? tone(face) : [0, 0, 0], rim = y => { const l = rows.get(y).slice().sort((a, b) => (P[b * 3] - P[a * 3]) * s); return [2, 4].some(q => { const c = A(l[Math.min(q, l.length - 1)]); return Math.hypot(c[0] - skin[0], c[1] - skin[1], c[2] - skin[2]) < 70; }); }, near = face.filter(rim).length, bare = d.flat ? 0 : near > face.length * 0.15 && ++ears, [low, tall] = (() => { let at = 1e9, miss = 0, hi = -1e9; if (bare) for (let r = Math.floor(ys.length * 0.5); r >= 0; r--) { if (rim(ys[r])) { if (at === 1e9) hi = ys[r]; at = ys[r]; miss = 0; } else if (at < 1e9 && ++miss > 4) break; } return [at, hi + ys.length * 0.13]; })();
    
    ys.forEach((y, r) => {
      const l = rows.get(y).sort((a, b) => (P[b * 3] - P[a * 3]) * s), e = l.slice(0, K + 2).map(i => { const a = A(i), b = B(i); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 255; }), c = new Float32Array(K).fill(9), f = new Int8Array(K);
      /* 앞 그림은 옆면에서, 옆 그림은 앞면에서 길게 늘어납니다. 늘어난 줄이 가장 적게 보이는 자리를 좋아합니다. */
      const tan = q => { const a = Math.abs(N.getX(l[q])), b = Math.max(0.08, Math.abs(N.getZ(l[q]))); return [Math.min(4, Math.max(0, a / b - 1)), Math.min(4, Math.max(0, b / Math.max(0.08, a) - 1))]; }, end = Math.min(l.length, K + 2), pull = []; { let f = 0, s = 0; const T = []; for (let q = 0; q < end; q++) { T.push(tan(q)); f += T[q][0]; } for (let q = 0; q < end; q++) { pull.push(f + s); f -= T[q][0]; s += T[q][1]; } }
      /* 바깥쪽 색이 크게 다르면(머리카락 자리에 옆 그림의 귀) 앞 그림만 씁니다. */
      /* 귀에서 멀리 위쪽과, 귀 아래로 머리카락이 바깥인 줄(묶은 머리)은 앞 그림대로 */
      const bareEar = bare && y <= tall && (y >= low || rim(y)); let odd = 0, k0 = 0; while (k0 < K - 1 && k0 < l.length - 1 && Math.abs(N.getX(l[k0])) > 0.78) k0++;
      for (let k = 0; k < K && k < l.length; k++) { if (k && (Math.abs(N.getX(l[k])) < (bareEar ? 0.25 : 0.42) || d.fore[l[k - 1]] < 0.25)) break; c[k] = (e[k] * 2 + (e[k - 1] ?? e[k]) + (e[k + 1] ?? e[k])) / 4 + (bareEar ? (pull[k] || 0) * PULL : Math.abs(k - k0) * 0.03) + odd * 0.35; odd += Math.max(0, (e[k] || 0) - 0.3); }
      if (r) for (let k = 0; k < K; k++) { let b = 1e9; for (let j = 0; j < K; j++) { const v = cost[r - 1][j] + Math.abs(j - k) * 0.12; if (v < b) { b = v; f[k] = j; } } c[k] += b; }
      cost.push(c); from.push(f);
    });
    if (!ys.length) continue; let k = cost.at(-1).indexOf(Math.min(...cost.at(-1))); const way = new Array(ys.length); for (let r = ys.length - 1; r >= 0; r--) { way[r] = k; k = from[r][k]; }
    /* 이음줄이 톱니처럼 들쭉날쭉하지 않게 위아래로 고릅니다. */
    ys.forEach((y, r) => { let a = 0, c = 0; for (let e = -4; e <= 4; e++) if (way[r + e] !== undefined && Math.abs(ys[r + e] - y) <= 5) { const g = 5 - Math.abs(e); a += way[r + e] * g; c += g; } const e = a / c; rows.get(y).forEach((i, q) => { const h = Math.min(1, (H[i] - 0.3) / 0.4), v = Math.max(0, Math.min(1, (e - q) / 1.6 + 0.2 * Math.min(1, e))); m[i] = m[i] * (1 - h) + v * h; }); });
  }
  return d.flat || ears > 0;
}
/* 앞 그림과 뒤 그림이 만나는 옆선: 색이 조금 다르면 반씩 양보하고, 안쪽으로 갈수록 풀어 줍니다. 아주 다른 색이면(옷의 무늬) 그대로 둡니다. */
/* 맨팔이면 뒷모습 그림의 팔 살빛을 앞모습의 살빛에 맞출 값. 팔을 들면 팔 뒤쪽이 앞에 보입니다. */
function meet(d, warm) {
  const n = d.jw.length / 4, pa = d.front.pos, pb = d.back.pos, small = c => { const k = document.createElement('canvas'), w = (k.width = Math.max(8, Math.round(c.width / 6))), h = (k.height = Math.max(8, Math.round(c.height / 6))), g = k.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; let z = c; while (z.width > w * 2) { const m = document.createElement('canvas'); m.width = Math.max(w, z.width >> 1); m.height = Math.max(h, z.height >> 1); m.getContext('2d').drawImage(z, 0, 0, m.width, m.height); z = m; } g.drawImage(z, 0, 0, w, h); const D = g.getImageData(0, 0, w, h).data; return (u, v) => { const x = Math.max(0, Math.min(w - 1.001, u * w - 0.5)), y = Math.max(0, Math.min(h - 1.001, (1 - v) * h - 0.5)), i = x | 0, j = y | 0, p = x - i, q = y - j; return [0, 1, 2].map(e => { const at = (a, b) => (D[((j + b) * w + i + a) * 4 + e] / 255) ** 2.2; return (at(0, 0) * (1 - p) + at(1, 0) * p) * (1 - q) + (at(0, 1) * (1 - p) + at(1, 1) * p) * q; }); }; };
  const T = Object.fromEntries(Object.entries(d.tex).filter(([, c]) => c).map(([k, c]) => [k, small(c)])), of = d.bones.map(b => (/Arm|Hand/.test(b.name) ? 1 : 0)), rim = [], out = { front: new Float32Array(n * 3), back: new Float32Array(n * 3) }; let v = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    if (Math.abs(pa[i * 3 + 2] - pb[i * 3 + 2]) > 1e-5) continue; const arm = d.armOf[i] > 0.5, get = k => T[arm && T[k + 'Arm'] ? k + 'Arm' : k](d[k].uv[i * 2], d[k].uv[i * 2 + 1]), a = get('front'), b = get('back'); let w = 0; for (let k = i * 4; k < i * 4 + 4; k++) w += of[d.ji[k]] * d.jw[k]; if (warm && w > 0.5) { const s = b[0] + b[1] + b[2], t = warm.at.x + warm.at.y + warm.at.z; if (Math.hypot(b[0] / s - warm.at.x / t, b[1] / s - warm.at.y / t, b[2] / s - warm.at.z / t) < 0.17) ['x', 'y', 'z'].forEach((e, k) => { b[k] *= warm.by[e]; }); }
    const g = a.map((c, k) => (b[k] - c) / 2), far = Math.hypot(...g.map(c => c * 2)) / (0.05 + Math.max(...a, ...b)), keep = Math.max(0, Math.min(1, (0.75 - far) / 0.3)); rim.push([i, ...g.map(c => c * keep)]);
  }
  /* 옆선을 따라 이웃끼리 고르게: 솔기나 무늬 한 점 때문에 얼룩지지 않게 합니다. */
  { const at = new Map(rim.map((r, k) => [r[0], k])), near = rim.map(() => []); for (let k = 0; k < d.idx.length; k += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = at.get(d.idx[k + a]), q = at.get(d.idx[k + b]); if (p !== undefined && q !== undefined) { near[p].push(q); near[q].push(p); } } for (let t = 0; t < 8; t++) { const o = rim.map(r => r.slice()); rim.forEach((r, k) => { for (let e = 1; e < 4; e++) { let z = o[k][e] * 2, c = 2; for (const q of near[k]) { z += o[q][e]; c++; } r[e] = z / c; } }); } }
  for (let t = 0; t < 12; t++) { for (const [i, ...g] of rim) { v[i * 4] = g[0]; v[i * 4 + 1] = g[1]; v[i * 4 + 2] = g[2]; } const s = v.slice(), c = new Float32Array(n).fill(1); for (let k = 0; k < d.idx.length; k += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = d.idx[k + a], q = d.idx[k + b]; for (let e = 0; e < 3; e++) { s[p * 4 + e] += v[q * 4 + e]; s[q * 4 + e] += v[p * 4 + e]; } c[p]++; c[q]++; } for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) v[i * 4 + e] = s[i * 4 + e] / c[i]; }
  for (const [i, ...g] of rim) for (let e = 0; e < 3; e++) v[i * 4 + e] = g[e];
  for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) { out.front[i * 3 + e] = v[i * 4 + e]; out.back[i * 3 + e] = -v[i * 4 + e]; } return out;
}
function toneOf(d, info) {
  const c = d.tex.backArm || d.tex.back, w = c.width, h = c.height, P = d.front.pos, uv = d.back.uv, l = []; let hue = null, X = null;
  for (const s of ['left', 'right']) { const { bare, far, end, u } = info[s]; if (!bare) continue; if (!X) { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); X = g.getImageData(0, 0, w, h).data; } hue = hue ? hue.map((v, i) => (v + far.hue[i]) / 2) : far.hue;
    for (let i = 0; i < d.armOf.length; i++) { const x = P[i * 3] - end[0], y = P[i * 3 + 1] - end[1], t = x * u[0] + y * u[1], o = y * u[0] - x * u[1]; if (t > -bare * 0.4 || t < -bare || Math.abs(o) > 0.03) continue; const k = (Math.min(h - 1, Math.round((1 - uv[i * 2 + 1]) * h)) * w + Math.min(w - 1, Math.round(uv[i * 2] * w))) * 4; l.push([X[k], X[k + 1], X[k + 2]]); } }
  if (l.length < 8) return null; const mid = [0, 1, 2].map(k => l.map(c => c[k]).sort((a, b) => a - b)[l.length >> 1]), lin = a => new THREE.Vector3(...a.map(v => (v / 255) ** 2.2)), at = lin(mid), to = lin(hue); if (Math.hypot(...mid.map((v, k) => v - hue[k])) > 110) return null;
  return { at, by: new THREE.Vector3(...['x', 'y', 'z'].map(k => Math.max(0.6, Math.min(1.8, to[k] / Math.max(0.01, at[k]))))) };
}
const blank = () => { const c = document.createElement('canvas'); c.width = c.height = 8; c.getContext('2d').fillRect(0, 0, 8, 8); return c; };

/* 움직이는 손을 붙일 때 그림의 손을 지웁니다. 손목(소매가 있으면 소매 끝)을 지난 곳은 팔에서 떨어져 나온 손가락까지 모두 */
function bareWrist(d, info) {
  const n = d.handOf.length, was = info.was || info, P = was.pos || d.front.pos, handOf = d.handOf.slice(), of = {}; for (const s of ['left', 'right']) of[s] = d.bones.map(b => (b.name === s + 'Hand' || b.name === s + 'LowerArm' ? 1 : 0));
  for (const s of ['left', 'right']) { const { hem, u, end, bare } = was[s]; if (!end || (end[0] > 0) !== (s === 'left')) continue; for (let i = 0; i < n; i++) { let v = 0; for (let k = i * 4; k < i * 4 + 4; k++) v += of[s][d.ji[k]] * d.jw[k]; if (v < 0.35) continue; const x = P[i * 3] - end[0], y = P[i * 3 + 1] - end[1], t = x * u[0] + y * u[1], o = y * u[0] - x * u[1], e = Math.max(0, Math.min(1, 0.5 + (t - (hem ? hem.at(o) - 0.003 : 0.004 - bare * 0.42)) / 0.03)); handOf[i] = hem || bare ? e : Math.max(handOf[i], e); } }
  return { ...d, handOf };
}

export function makeDoll(id, d) {
  const info = d.hands === false ? null : d.info || handsOf(d), moving = !!info && (d.hands === true || (info.blunt < (info.left.hem && info.right.hem ? 0.75 : 0.55) && info.left.reach < info.left.fore)); d = tuck(d); const tone = moving ? toneOf(d, info) : null; if (moving) d = bareWrist({ ...d, mask: blank() }, info);
  const root = new THREE.Group(), body = new THREE.Group(), bones = d.bones.map(b => { const o = new THREE.Bone(); o.name = b.name; return o; }), node = Object.fromEntries(bones.map(b => [b.name, b]));
  d.bones.forEach((b, i) => { const p = b.par < 0 ? [0, 0, 0] : d.bones[b.par].a; bones[i].position.set(b.a[0] - p[0], b.a[1] - p[1], b.a[2] - p[2]); (b.par < 0 ? body : bones[b.par]).add(bones[i]); });
    root.add(body); body.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(bones), sideTex = d.tex.side ? picture(d.tex.side) : null, trash = [sk, sideTex];
  const n = d.jw.length / 4, normals = [], met = meet(d, tone);
  for (const k of ['front', 'back']) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d[k].pos, 3)); g.setIndex(k === 'front' ? d.idx : d.idx.map((v, i, a) => a[i - (i % 3) + [0, 2, 1][i % 3]])); g.computeVertexNormals(); normals.push(g); }
  /* 앞뒤가 만나는 테두리에서 법선을 이어 이음새가 덜 보이게 합니다. */
  const na = normals[0].attributes.normal, nb = normals[1].attributes.normal, pa = d.front.pos, pb = d.back.pos, v = new THREE.Vector3(), u = new THREE.Vector3();
  for (let i = 0; i < n; i++) if (Math.abs(pa[i * 3 + 2] - pb[i * 3 + 2]) < 1e-5) { v.fromBufferAttribute(na, i).add(u.fromBufferAttribute(nb, i)).normalize(); na.setXYZ(i, v.x, v.y, v.z); nb.setXYZ(i, v.x, v.y, v.z); }
  const hand = d.handZ ? { at: d.handZ, map: picture(d.tex.frontArm || d.tex.front), cut: picture(d.mask) } : null; if (hand) { hand.cut.colorSpace = THREE.NoColorSpace; trash.push(hand.map, hand.cut); }
  let face = null; if (d.face) { const [x, y, s] = d.face.box, [w, h] = d.face.size, mask = picture(d.face.mask); mask.colorSpace = THREE.NoColorSpace; mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter; face = { map: picture(d.face.map), mask, at: new THREE.Vector4(x / w, y / h, s / w, s / h), eye: { value: new THREE.Vector3() }, lip: { value: new THREE.Vector3() }, jaw: { value: 0 } }; trash.push(face.map, mask); }
  const shape = figureOf(d.figure), form = shapeOf(d), base0 = { front: d.front.pos.slice(), back: d.back.pos.slice() }, sway = form ? [0, 1, 2, 3].map(() => new THREE.Vector3()) : null; const now = { value: 0 }, keep = { value: 1, now }; ['front', 'back'].forEach((k, w) => {
    const g = normals[w], t = picture(d.tex[k]); g.setAttribute('uv', new THREE.BufferAttribute(d[k].uv, 2)); g.setAttribute('meetOf', new THREE.BufferAttribute(met[k], 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(d.ji, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(d.jw, 4));
    if (sideTex) { const m = new Float32Array(n), N = g.attributes.normal, toe = new Float32Array(n); { const of = d.bones.map(b => (/Foot/.test(b.name) ? 1 : 0)); for (let i = 0; i < n * 4; i++) toe[i >> 2] += of[d.ji[i]] * d.jw[i]; }  for (let i = 0; i < n; i++) { const a = Math.abs(N.getX(i)), e = Math.max(0, Math.min(1, toe[i] > 0.5 ? (a / (a + Math.abs(N.getZ(i)) + 0.02) - 0.52) / 0.1 : (a - 0.48) / 0.16)); m[i] = Math.abs(pa[i * 3 + 2] - pb[i * 3 + 2]) < 1e-5 && a > 0.4 ? 1 : e * e * (3 - 2 * e); } smooth(m, d.idx, n, 4); for (let i = 0; i < n; i++) { const e = Math.max(0, Math.min(1, (m[i] - 0.3) / 0.35)); m[i] = e * e * (3 - 2 * e); } for (let i = 0; i < n; i++) m[i] *= d.sideW[i] * (w ? 1 : d.fore[i]); if (!w) keep.value = seam(d, N, m, toe) ? 1 : 0; g.setAttribute('uvSide', new THREE.BufferAttribute(d[k].uvs, 2)); g.setAttribute('sideMix', new THREE.BufferAttribute(m, 1));
      /* x 옆 그림이 넘어오는 차례(옆을 보는 곳부터), y 넓게 번진 이음, z 얼굴 가운데에서 떨어진 거리 */
      const of = d.bones.map(b => (/^(head|neck)$/.test(b.name) ? 1 : 0)), q = new Float32Array(n), far = m.slice(), hx = d.bones.find(b => b.name === 'head').a[0], bl = new Float32Array(n * 4); const H = new Float32Array(n), T = new Float32Array(n), tr = d.bones.map(b => (/^(hips|chest)$|Flank/.test(b.name) ? 1 : 0)); for (let i = 0; i < n * 4; i++) { H[i >> 2] += of[d.ji[i]] * d.jw[i]; T[i >> 2] += tr[d.ji[i]] * d.jw[i]; }
      for (let i = 0; i < n; i++) { const a = Math.abs(N.getX(i)); q[i] = Math.atan2(a, Math.abs(N.getZ(i))); } smooth(q, d.idx, n, 4); smooth(far, d.idx, n, 14); for (let i = 0; i < n; i++) { const h = Math.max(0, Math.min(1, (H[i] - 0.6) / 0.3)); bl[i * 4] = q[i]; bl[i * 4 + 1] = far[i] * (1 - 0.85 * T[i]); /* 몸통은 무늬만 옆 그림에서, 밝기와 색은 앞뒤 그림에서 */ bl[i * 4 + 2] = pa[i * 3] - hx; bl[i * 4 + 3] = h; } g.setAttribute('blendOf', new THREE.BufferAttribute(bl, 4)); }
    /* 앞판에는 가슴과 허벅지, 뒤판에는 엉덩이와 허벅지의 흔들림 */
    if (sway) { const b = form.sway.slice(); for (let i = 0; i < n; i++) b[i * 4 + (w ? 0 : 1)] = 0; g.setAttribute('swayOf', new THREE.BufferAttribute(b, 4)); }
    if (hand) { g.setAttribute('uvHand', new THREE.BufferAttribute(d.front.uv, 2)); g.setAttribute('handOf', new THREE.BufferAttribute(d.handOf, 1)); }
    if (w && tone) { const of = d.bones.map(b => (/Arm|Hand/.test(b.name) ? 1 : 0)), m = new Float32Array(n); for (let i = 0; i < n * 4; i++) m[i >> 2] += of[d.ji[i]] * d.jw[i]; g.setAttribute('bareOf', new THREE.BufferAttribute(m, 1)); }
    const at = d.tex[k + 'Arm'] ? picture(d.tex[k + 'Arm']) : null; if (at) g.setAttribute('armOf', new THREE.BufferAttribute(d.armOf, 1)); const mat = paint(t, sideTex, at, hand, w ? null : face, w ? tone : null, keep, sway), mesh = new THREE.SkinnedMesh(g, mat); mesh.frustumCulled = false; body.add(mesh); mesh.bind(sk, new THREE.Matrix4()); trash.push(g, t, at, mat);
  });
  /* 사진 속 자세(팔을 벌린 각도)를 표준 자세와 이어 주는 값 */
  const rest = {}; d.bones.forEach(b => { const w = new THREE.Vector3(b.b[0] - b.a[0], b.b[1] - b.a[1], 0).normalize(), q = new THREE.Quaternion(); if (/Arm|Hand/.test(b.name)) q.setFromUnitVectors(u.set(b.name[0] === 'l' ? 1 : -1, 0, 0), w); else if (/UpperLeg|LowerLeg/.test(b.name)) q.setFromUnitVectors(u.set(0, -1, 0), w); rest[b.name] = q.invert(); });
  let top = 0, floor = 9; for (let i = 0; i < n; i++) { top = Math.max(top, pa[i * 3 + 1]); floor = Math.min(floor, pa[i * 3 + 1]); }
  const low = [['leftFoot', 1], ['rightFoot', 1], ['leftLowerLeg', 0], ['rightLowerLeg', 0], ['hips', 0], ['leftHand', 0], ['rightHand', 0], ['leftLowerArm', 0], ['rightLowerArm', 0], ['chest', 0], ['head', 0]].filter(([k]) => node[k]).map(([k, foot]) => ({ o: node[k], b: d.bones.find(b => b.name === k), foot }));
  const W = Object.fromEntries(['hips', ...CHAIN].map(k => [k, new THREE.Quaternion()])), G = {}, q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), hipY = bones[0].position.y;
  /* 팔을 얼마나 높이 들었는지: 0 내림, 1 머리 위 */
  const high = (b, quat, shoulder) => { const up = v.set(b.b[0] - b.a[0], b.b[1] - b.a[1], 0).normalize().applyQuaternion(quat).y, e = Math.max(0, Math.min(1, shoulder ? (up + 0.25) / 1.1 : (up + 0.35) / 1.2)); return e * e * (3 - 2 * e); };
  /* 팔을 들면 겨드랑이 쪽 옷이 팔에 붙어, 자루처럼 부풀지 않게 합니다. */
  const one = new THREE.Vector3(1, 1, 1), C = new THREE.Matrix4(), slim = (b, quat) => {
    const e = high(b, quat, 0), l = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) || 1, sx = Math.sign(b.b[0] - b.a[0]) || 1, nx = (-(b.b[1] - b.a[1]) / l) * sx, ny = ((b.b[0] - b.a[0]) / l) * sx, c = -b.slim * e, E = C.identity().elements;
    E[0] += c * nx * nx; E[1] = E[4] = c * nx * ny; E[5] += c * ny * ny; E[10] += c * 0.35; return C;
  };
  /* 움직이는 손 */
  const hands = moving ? ['left', 'right'].map(s => { const h = makeHand(s, info[s]), b = d.bones.find(o => o.name === s + 'LowerArm'); node[s + 'Hand'].scale.setScalar(1); body.add(h.root); trash.push({ dispose: () => h.free() }); return { h, s, arm: node[s + 'LowerArm'], tip: new THREE.Vector3(info[s].mid[0] - b.a[0], info[s].mid[1] - b.a[1], info[s].mid[2] - b.a[2]) }; }) : [];
  /* 막대로 고른 크기를 점의 자리에 넣고, 빛이 맞게 겉면의 방향을 다시 셈합니다. */
  const same = () => PARTS.every(([k]) => shape[k] === 1), blendN = [na, nb].map(a => a.array.slice()), rim = []; for (let i = 0; i < n; i++) if (Math.abs(pa[i * 3 + 2] - pb[i * 3 + 2]) < 1e-5) rim.push(i);
  let plain = true; function mold() {
    if (!form || (same() && plain)) return; plain = same();
    ['front', 'back'].forEach((k, w) => { const g = normals[w], p = g.attributes.position; p.array.set(plain ? base0[k] : shaped(base0[k], form[k], shape)); p.needsUpdate = true; if (plain) g.attributes.normal.array.set(blendN[w]); else g.computeVertexNormals(); g.attributes.normal.needsUpdate = true; });
    if (!plain) for (const i of rim) { v.fromBufferAttribute(na, i).add(u.fromBufferAttribute(nb, i)).normalize(); na.setXYZ(i, v.x, v.y, v.z); nb.setXYZ(i, v.x, v.y, v.z); }
  }
  mold();
  /* 몸이 움직이면 살집이 있는 곳이 조금 늦게 따라옵니다. 영상 전체를 한 번 미리 셈해 두어, 되감거나 저장해도 늘 같습니다. */
  let track = null, still = false, aside = false; const spot = (k, p, most, hz, soft, on) => { const c = d.bones.findIndex(b => b.name === k); return { c, p: new THREE.Vector3(...p).sub(new THREE.Vector3(...d.bones[c].a)), most, hz, soft, on }; };
  const SOFT = !form ? [] : [d.bust ? spot('chest', [d.bones.find(b => b.name === 'chest').a[0], d.bust.y, d.bust.z], Math.min(0.034, d.bust.out * 0.6), 2.6, 0.3, 'chest') : null, spot('hips', form.at.seat, 0.019, 3.2, 0.34, 'seat'), spot('leftUpperLeg', form.at.left, 0.014, 3.8, 0.38, 'thigh'), spot('rightUpperLeg', form.at.right, 0.014, 3.8, 0.38, 'thigh')];
  function follow(clip, self) {
    const m = clip.n, at = SOFT.map(() => new Float32Array(m * 3)), turn = SOFT.map(() => []), g = new THREE.Vector3(), r = new THREE.Quaternion(); still = true;
    for (let f = 0; f < m; f++) { self.pose(clip, f, f, 0); SOFT.forEach((o, e) => { if (!o) return; g.copy(o.p); bones[o.c].localToWorld(g); root.worldToLocal(g); g.toArray(at[e], f * 3); turn[e].push(bones[o.c].getWorldQuaternion(new THREE.Quaternion())); }); } still = false;
    return { clip: clip.root || clip, out: SOFT.map((o, i) => {
      if (!o) return null; const P = at[i];
      /* 영상에서 읽은 떨림에 반응하지 않게 먼저 고르고, 용수철처럼 따라오게 합니다. */
      for (let t = 0; t < 2; t++) { const c = P.slice(); for (let f = 1; f < m - 1; f++) for (let e = 0; e < 3; e++) P[f * 3 + e] = (c[f * 3 - 3 + e] + c[f * 3 + e] * 2 + c[f * 3 + 3 + e]) / 4; }
      const out = new Float32Array(m * 3), x = [0, 0, 0], v = [0, 0, 0], N = 6, h = 1 / clip.fps / N, w = 2 * Math.PI * o.hz, z = o.soft;
      for (let f = 0; f < m; f++) { const a = [0, 1, 2].map(e => { const i = Math.max(1, Math.min(m - 2, f)); return m < 3 ? 0 : (P[i * 3 + 3 + e] - 2 * P[i * 3 + e] + P[i * 3 - 3 + e]) * clip.fps * clip.fps; }); for (let t = 0; t < N; t++) for (let e = 0; e < 3; e++) { v[e] += (-w * w * x[e] - 2 * z * w * v[e] - a[e] * (e === 1 ? 1 : 0.5)) * h; x[e] += v[e] * h; }
        const l = Math.hypot(...x) * 1.6, k = l > 1e-6 ? (o.most * Math.tanh(l / o.most)) / l * 1.6 : 0; g.set(x[0] * k, x[1] * k, x[2] * k).applyQuaternion(r.copy(turn[i][f]).invert()); g.toArray(out, f * 3); }
      return out;
    }) };
  }
  return {
    id, root, top, arm: (() => { const g = k => d.bones.find(b => b.name === k).a, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), l = ['left', 'right'].map(s => [far(g(s + 'UpperArm'), g(s + 'LowerArm')), far(g(s + 'LowerArm'), g(s + 'Hand'))]); return [far(g('leftUpperArm'), g('rightUpperArm')) / 2, (l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2]; })(), node, moving, bust: !!d.bust, flat: !!(d.bust && d.bust.flat), form: !!form, shape(o) { Object.assign(shape, o); if (PARTS.some(([k]) => k in o)) mold(); },
    pose(clip, i, j, k) {
      if (form && !still) { const on = SOFT.some(o => o && shape[o.on + 'Sway'] > 0); if (on && (!track || track.clip !== (clip.root || clip))) track = follow(clip, this); SOFT.forEach((o, e) => { const s = o ? shape[o.on + 'Sway'] * Math.min(1.5, 0.4 + 0.6 * shape[o.on]) : 0; if (!s) { sway[e].set(0, 0, 0); return; } const t = track.out[e], at = q => (t[i * 3 + q] * (1 - k) + t[j * 3 + q] * k) * s; sway[e].set(at(0), at(1), at(2)); }); }
      const B = BONES.length, local = name => q.fromArray(clip.q, (i * B + AT[name]) * 4).slerp(q2.fromArray(clip.q, (j * B + AT[name]) * 4), k);
      W.hips.copy(local('hips')); for (const c of CHAIN) W[c].copy(W[PARENT[c]]).multiply(local(c));
      d.bones.forEach((b, m) => {
        const t = (G[b.name] = G[b.name] || new THREE.Quaternion()), par = b.par < 0 ? null : G[d.bones[b.par].name];
        if (b.flank) { const p = d.bones[b.par].a, e = high(b, node[b.of].quaternion, 0) * b.lift, x = Math.sign(b.b[0] - b.a[0]); bones[m].position.set(b.a[0] - p[0] + x * e * SIDE[0], b.a[1] - p[1] + e * SIDE[1], b.a[2] - p[2]); return; }
        if (b.sleeve) { bones[m].matrixAutoUpdate = false; bones[m].matrix.copy(slim(b, node[b.of].quaternion)); bones[m].matrixWorldNeedsUpdate = true; return; }
        if (b.frac) t.copy(par).slerp(G[b.of], b.frac); else t.copy(W[b.name]).multiply(rest[b.name]);
        /* 그림의 손은 손가락이 없으니 팔을 많이 따라가게, 발도 너무 꺾이지 않게 합니다. */
        if (/Hand/.test(b.name)) t.copy(q.copy(par).slerp(t, moving ? 0.5 : 0.35)); else if (/Foot/.test(b.name)) t.copy(q.copy(par).slerp(t, 0.6));
        bones[m].quaternion.copy(par ? q.copy(par).invert().multiply(t) : t);
        /* 팔을 어깨보다 높이 들면 어깨도 조금 따라 올라갑니다. */
        if (b.lift) { const p = d.bones[b.par].a, e = high(b, b.frac ? node[b.of].quaternion : bones[m].quaternion, 1) * b.lift * LIFT; bones[m].position.set(b.a[0] - p[0], b.a[1] - p[1] + e, b.a[2] - p[2]); }
        if (b.frac && b.slim) { bones[m].matrixAutoUpdate = false; bones[m].matrix.compose(bones[m].position, bones[m].quaternion, one).multiply(slim(b, node[b.of].quaternion)); bones[m].matrixWorldNeedsUpdate = true; }
      });
      if (face) { const T = faceTrack(clip), p = i + k, put = (u, r) => u.value.set(r[0], r[1], Math.max(0, Math.min(1, (p - r[2] + 0.5) / (clip.fps * 0.07)))); put(face.eye, T.eyes[i]); put(face.lip, T.lips[i]); }
      const mix = (a, s, c) => a[i * s + c] * (1 - k) + a[j * s + c] * k, hip = bones[0]; hip.position.set(d.bones[0].a[0] + mix(clip.x, 1, 0), hipY, d.bones[0].a[2]); body.updateMatrixWorld(true);
      let min = 9; for (const l of low) { const r = l.foot ? Math.max(0.01, l.b.a[1] - floor) : 0.05; const y = l.o.getWorldPosition(v).y - r; if (y < min) min = y; if (l.foot) { const e = l.o.localToWorld(u.set(l.b.b[0] - l.b.a[0], l.b.b[1] - l.b.a[1], 0)).y; if (e < min) min = e; } }
      hip.position.y += -min + mix(clip.up, 1, 0); body.updateMatrixWorld(true);
      /* 손은 몸이 자리를 다 잡은 뒤에 붙입니다. 먼저 붙이면 뛸 때 한 장면씩 늦어 팔목이 끊겨 보입니다. */
      if (moving) { for (const o of hands) o.h.set(body.worldToLocal(o.arm.localToWorld(v.copy(o.tip))), W[o.s + 'Hand'], local, W[o.s + 'LowerArm']); body.updateMatrixWorld(true); }
    },
    /* 머리를 옆에서 보게 되면 옆 그림으로, 돌아오면 앞뒤 그림으로 짧게 디졸브합니다. 각도로 섞으면 비스듬히 멈췄을 때 눈이 둘로 겹쳐 보여, 시간으로 섞습니다. 아직 섞는 중이면 true */
    seen(camera, dt) {
      if (!sideTex) return false; const h = node.head; h.getWorldPosition(v); u.copy(camera.position).sub(v).applyQuaternion(h.getWorldQuaternion(q).invert()); const turn = Math.asin(Math.min(1, Math.abs(u.x) / (Math.hypot(u.x, u.z) || 1)));
      aside = turn > (aside ? 0.86 : 0.98); const to = aside ? 1 : 0, step = dt > 0 ? dt / 0.16 : 1; now.value = to > now.value ? Math.min(to, now.value + step) : Math.max(to, now.value - step); return now.value !== to;
    },
    update() {}, free() { trash.forEach(t => t && t.dispose && t.dispose()); }
  };
}
