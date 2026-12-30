/* 밖에서 만든 3D 파일(VRM, GLB)을 이 앱의 움직임에 맞춥니다.
   뼈대가 있으면 뼈 이름을 알아보고, 없으면 관절 자리를 받아 뼈대를 새로 만듭니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '../vendor/three-vrm/three-vrm.module.min.js';
import { BONES } from './solve.mjs';
import { TALL, PAD } from './cutout.mjs';

const V = (x, y, z) => new THREE.Vector3(x, y, z), AT = Object.fromEntries(BONES.map((b, i) => [b, i]));
const says = m => Object.assign(new Error(m), { say: m });
export const TALLNESS = 1.6;

export async function open(buf) {
  const head = new DataView(buf, 0, Math.min(12, buf.byteLength));
  if (buf.byteLength < 20 || head.getUint32(0, true) !== 0x46546c67) throw says('VRM이나 GLB 파일이 아닙니다. 3D 프로그램에서 GLB로 내보내 주세요.');
  let json = {}; try { json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, head.byteLength >= 12 ? new DataView(buf).getUint32(12, true) : 0))); } catch (e) {}
  const need = json.extensionsRequired || [];
  if (need.some(x => /draco|meshopt|basisu/i.test(x))) throw says('압축된 GLB 파일은 열 수 없습니다. 압축(Draco, Meshopt, KTX2)을 끄고 다시 내보내 주세요.');
  const l = new GLTFLoader(); l.register(p => new VRMLoaderPlugin(p)); const gltf = await l.parseAsync(buf, '');
  let tris = 0; gltf.scene.traverse(o => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (!tris) throw says('파일 안에 3D 모양이 없습니다.');
  const vrm = gltf.userData.vrm; if (vrm && vrm.humanoid) { VRMUtils.rotateVRM0(vrm); return { vrm, scene: vrm.scene }; }
  return { scene: gltf.scene };
}

/* ---------- 뼈 이름 알아보기 ---------- */
const KEYS = [['UpperArm', /^(upperarm|uparm|armupper|arm|bicep)$/], ['LowerArm', /^(lowerarm|forearm|lowarm|armlower|elbow)$/], ['Hand', /^(hand|wrist|palm)$/], ['Shoulder', /^(shoulder|clavicle|collar|collarbone)$/], ['UpperLeg', /^(upperleg|upleg|thigh|legupper|hipjoint)$/], ['LowerLeg', /^(lowerleg|lowleg|leg|shin|calf|leglower|knee)$/], ['Foot', /^(foot|ankle)$/], ['Toes', /^(toes?|toebase|ball|foottoe)$/]];
const FINGER = [['Thumb', /thumb/], ['Index', /index|point/], ['Middle', /middle|mid(?!e)/], ['Ring', /ring/], ['Little', /pinky|little|small/]];
const real = o => (o.userData && o.userData.name) || o.name || '';
function read(name) {
  let s = name.replace(/^.*[:|]/, '').replace(/^(mixamorig\d*|cc_base_|bip0*\d*[ _]|valvebiped[._]?|def[-_]|org[-_]|armature[_.])/i, ''), side = '';
  const j = s.match(/^j_(?:bip|sec|adj)_([clr])_/i); if (j) { side = j[1].toLowerCase(); s = s.slice(j[0].length); }
  if (/left/i.test(s)) { side = 'l'; s = s.replace(/left/i, ''); } else if (/right/i.test(s)) { side = 'r'; s = s.replace(/right/i, ''); }
  else if (!side) { const m = s.match(/(?:^|[ _.\-])([lr])(?=$|[ _.\-])/i) || s.match(/^([LR])(?=[A-Z])/) || s.match(/[a-z\d]([LR])$/); if (m) { side = m[1].toLowerCase(); const k = m.index + m[0].lastIndexOf(m[1]); s = s.slice(0, k) + s.slice(k + 1); } }
  return { side: side === 'c' ? '' : side, key: s.toLowerCase().replace(/[^a-z\d]/g, '') };
}
export function names(scene) {
  const all = [], skin = new Set(); scene.traverse(o => { if (o.isSkinnedMesh) o.skeleton.bones.forEach(b => skin.add(b)); });
  if (!skin.size) return null;
  scene.traverse(o => { if (skin.has(o) || o.isBone) { const r = read(real(o)); if (!/twist|roll|helper|ik|pole|target|end$|meta/.test(r.key)) all.push({ o, ...r }); } });
  const map = {}, S = { l: 'left', r: 'right' };
  for (const s of ['l', 'r']) {
    const mine = all.filter(b => b.side === s);
    for (const [k, re] of KEYS) { const f = mine.find(b => re.test(b.key.replace(/0*1?$/, '')) || re.test(b.key)); if (f) map[S[s] + k] = f.o; }
    for (const [k, re] of FINGER) {
      const hand = map[S[s] + 'Hand'], under = o => { for (let p = o.parent; p; p = p.parent) if (p === hand) return true; return false; }, f = mine.filter(b => re.test(b.key) && under(b.o)), depth = o => { let n = 0; for (let p = o; p; p = p.parent) n++; return n; }; f.sort((a, b) => depth(a.o) - depth(b.o));
      const part = k === 'Thumb' ? (f.length > 2 ? [null, 'Proximal', 'Distal'] : ['Proximal', 'Distal']) : ['Proximal', 'Intermediate', 'Distal']; f.slice(0, 3).forEach((b, i) => { if (part[i]) map[S[s] + k + part[i]] = b.o; });
    }
  }
  if (!['UpperArm', 'LowerArm', 'UpperLeg', 'LowerLeg'].every(k => map['left' + k] && map['right' + k])) return null;
  /* 몸통은 이름 대신 이어진 모양으로 찾습니다. 두 다리가 만나는 곳이 골반입니다. */
  const up = o => { const l = []; for (let p = o; p; p = p.parent) l.push(p); return l; }, meet = (a, b) => { const s = new Set(up(a)); return up(b).find(x => s.has(x)); };
  map.hips = meet(map.leftUpperLeg, map.rightUpperLeg); const top = meet(map.leftUpperArm, map.rightUpperArm);
  if (!map.hips || !map.hips.parent) return null;
  const mid = up(top).filter(o => o !== map.hips); const cutAt = mid.findIndex(o => up(map.hips).includes(o)); const sp = (cutAt < 0 ? mid : mid.slice(0, cutAt)).reverse();
  if (sp.length > 1) { map.spine = sp[0]; map.chest = sp[sp.length - 1]; } else if (sp.length) map.chest = sp[0];
  const hd = all.find(b => /^head$/.test(b.key)) || all.find(b => /^head(?!.*(end|top|nub|tip))/.test(b.key)); if (hd) { map.head = hd.o; const n = up(hd.o).slice(1), k = n.indexOf(top); const nk = (k < 0 ? [] : n.slice(0, k)).pop(); if (nk) map.neck = nk; }
  return map;
}

/* 크기, 자리, 앞을 맞춘 겉틀에 넣습니다. yaw 는 앞을 보게 돌리는 각도입니다. */
function stand(scene, yaw) {
  const turn = new THREE.Group(), root = new THREE.Group(); turn.add(scene); root.add(turn); turn.rotation.y = yaw; root.updateMatrixWorld(true);
  const b = bounds(root), h = b.max.y - b.min.y, k = TALLNESS / h; turn.scale.setScalar(k); turn.position.set((-(b.min.x + b.max.x) / 2) * k, -b.min.y * k, (-(b.min.z + b.max.z) / 2) * k); root.updateMatrixWorld(true); return root;
}
function bounds(root) { const b = new THREE.Box3(), p = V(0, 0, 0); root.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position, s = Math.max(1, Math.floor(a.count / 20000)); for (let i = 0; i < a.count; i += s) { o.getVertexPosition(i, p); b.expandByPoint(p.applyMatrix4(o.matrixWorld)); } }); return b; }

const PAR = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' };
for (const s of ['left', 'right']) { Object.assign(PAR, { [s + 'Shoulder']: 'chest', [s + 'UpperArm']: s + 'Shoulder', [s + 'LowerArm']: s + 'UpperArm', [s + 'Hand']: s + 'LowerArm', [s + 'UpperLeg']: 'hips', [s + 'LowerLeg']: s + 'UpperLeg', [s + 'Foot']: s + 'LowerLeg' }); for (const f of BONES.filter(b => b.startsWith(s) && /Thumb|Index|Middle|Ring|Little/.test(b))) { const m = f.match(/^(.*?)(Proximal|Intermediate|Distal)$/), prev = m[2] === 'Proximal' ? null : m[2] === 'Intermediate' ? 'Proximal' : BONES.includes(m[1] + 'Intermediate') ? 'Intermediate' : 'Proximal'; PAR[f] = prev ? m[1] + prev : s + 'Hand'; } }
const ORDER = BONES.slice().sort((a, b) => { const d = n => { let k = 0; for (; PAR[n]; n = PAR[n]) k++; return k; }; return d(a) - d(b); });

/* 이름을 알아본 뼈대에 표준 회전을 입힙니다. soft 면 손가락이 없는 뼈대라 손이 팔을 많이 따라갑니다. */
export function person(id, scene, map, soft, yaw) {
  scene.updateMatrixWorld(true);
  const pos = n => map[n].getWorldPosition(V(0, 0, 0)), q = o => o.getWorldQuaternion(new THREE.Quaternion());
  const across = pos('leftUpperArm').sub(pos('rightUpperArm')), root = stand(scene, yaw == null ? Math.atan2(across.z, across.x) : yaw);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  /* 처음 자세(팔을 내린 각도)와 표준 자세(팔을 옆으로 뻗음)의 차이를 뼈마다 적어 둡니다. */
  const rest = {}, fix = {};
  const line = (n, a, b, base) => { const d = b.clone().sub(a); fix[n] = d.lengthSq() < 1e-8 ? new THREE.Quaternion() : new THREE.Quaternion().setFromUnitVectors(base, d.normalize()).invert(); };
  for (const [s, x] of [['left', 1], ['right', -1]]) {
    const A = V(x, 0, 0), D = V(0, -1, 0), g = k => map[s + k] && pos(s + k), ua = g('UpperArm'), la = g('LowerArm'), ha = g('Hand'), ul = g('UpperLeg'), ll = g('LowerLeg'), ft = g('Foot');
    line(s + 'UpperArm', ua, la, A); if (ha) line(s + 'LowerArm', la, ha, A); else fix[s + 'LowerArm'] = fix[s + 'UpperArm'];
    const mf = g('MiddleProximal') || g('IndexProximal'); if (ha && mf) line(s + 'Hand', ha, mf, A); else fix[s + 'Hand'] = fix[s + 'LowerArm'];
    for (const b of BONES) if (b.startsWith(s) && /Proximal|Intermediate|Distal/.test(b)) fix[b] = fix[s + 'Hand'];
    line(s + 'UpperLeg', ul, ll, D); if (ft) line(s + 'LowerLeg', ll, ft, D);
  }
  for (const n of BONES) if (map[n]) { const r = q(map[n]); rest[n] = fix[n] ? fix[n].clone().multiply(r) : r; }
  const seq = ORDER.filter(n => map[n]), W = Object.fromEntries(BONES.map(b => [b, new THREE.Quaternion()])), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v = V(0, 0, 0), hip = map.hips, hip0 = hip.getWorldPosition(V(0, 0, 0)), inv = new THREE.Matrix4();
  const lows = ['leftToes', 'rightToes', 'leftFoot', 'rightFoot', 'leftLowerLeg', 'rightLowerLeg', 'hips', 'leftHand', 'rightHand', 'leftLowerArm', 'rightLowerArm', 'upperChest', 'chest', 'head'].filter(n => map[n]), floor = Math.min(...lows.map(n => pos(n).y)), box = bounds(root);
  const place = w => { hip.parent.updateWorldMatrix(true, false); hip.position.copy(w.applyMatrix4(inv.copy(hip.parent.matrixWorld).invert())); };
  return {
    id, root, arm: map.leftUpperArm && map.rightUpperArm && map.leftLowerArm && map.leftHand ? [pos('leftUpperArm').distanceTo(pos('rightUpperArm')) / 2, pos('leftUpperArm').distanceTo(pos('leftLowerArm')), pos('leftLowerArm').distanceTo(pos('leftHand'))] : null, top: Math.max(1.2, box.max.y), tall: 1, node: { ...map, hips: hip, leftFoot: map.leftFoot || map.leftLowerLeg, rightFoot: map.rightFoot || map.rightLowerLeg },
    pose(clip, i, j, k) {
      const B = BONES.length, mix = (a, s) => a[i * s] * (1 - k) + a[j * s] * k;
      for (const n of ORDER) { const l = qa.fromArray(clip.q, (i * B + AT[n]) * 4).slerp(qb.fromArray(clip.q, (j * B + AT[n]) * 4), k); if (PAR[n]) W[n].copy(W[PAR[n]]).multiply(l); else W[n].copy(l); }
      if (soft) for (const s of ['left', 'right']) { W[s + 'Hand'].copy(qa.copy(W[s + 'LowerArm']).slerp(W[s + 'Hand'], 0.35)); W[s + 'Foot'].copy(qa.copy(W[s + 'LowerLeg']).slerp(W[s + 'Foot'], 0.6)); }
      for (const n of seq) { const o = map[n]; o.parent.updateWorldMatrix(true, false); o.parent.getWorldQuaternion(qa).invert(); o.quaternion.copy(qa.multiply(qb.copy(W[n]).multiply(rest[n]))); o.updateWorldMatrix(false, false); }
      place(v.set(hip0.x + mix(clip.x, 1), hip0.y, hip0.z)); hip.updateMatrixWorld(true);
      let min = 9; for (const n of lows) { const y = map[n].getWorldPosition(v).y - (/hips|hest/.test(n) ? 0.1 : n === 'head' ? 0.06 : /Lower/.test(n) ? 0.03 : 0); if (y < min) min = y; }
      place(v.set(hip0.x + mix(clip.x, 1), hip0.y + floor - min + mix(clip.up, 1), hip0.z)); hip.updateMatrixWorld(true);
    },
    update() {},
    free() { root.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const t of Object.values(m)) if (t && t.isTexture) t.dispose(); m.dispose(); } }); }
  };
}

/* ---------- 뼈대가 없는 파일 ---------- */
/* 보이는 모양 그대로 굳혀서 표준 크기로 맞춥니다. */
export function still(scene, yaw) {
  const root = stand(scene, yaw), out = new THREE.Group(), p = V(0, 0, 0), nm = new THREE.Matrix3();
  root.traverse(o => {
    if (!o.isMesh || !o.visible) return; const g = o.geometry, n = g.attributes.position.count, P = new Float32Array(n * 3), ng = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld).toArray(P, i * 3); }
    for (const k in g.attributes) if (/^(uv\d?|color)$/.test(k)) ng.setAttribute(k, g.attributes[k]);
    ng.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (g.index) ng.setIndex(g.index);
    if (g.attributes.normal && !o.isSkinnedMesh) { const N = new Float32Array(n * 3); nm.getNormalMatrix(o.matrixWorld); for (let i = 0; i < n; i++) p.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3); ng.setAttribute('normal', new THREE.BufferAttribute(N, 3)); } else ng.computeVertexNormals();
    ng.groups = g.groups; const mesh = new THREE.Mesh(ng, o.material); mesh.frustumCulled = false; out.add(mesh);
  });
  return out;
}
/* 사진(앞에서 본 그림)의 점을 3D 자리로 바꾸는 자 */
export const ruler = w => ({ x: px => ((px - w / 2) / TALL) * TALLNESS, y: py => TALLNESS - ((py - PAD) / TALL) * TALLNESS });

/* 팔과 몸, 두 다리가 붙어 이어진 면은 양쪽에 한 장씩 나눠 줍니다. 두면 움직일 때 막처럼 늘어나고, 빼면 구멍이 납니다. */
function split(g, pt, bad) {
  if (!pt.some(v => v)) return; const n = pt.length, I = g.index ? g.index.array : null, len = I ? I.length : n, at = t => (I ? I[t] : t), sets = g.groups.length ? g.groups : [{ start: 0, count: len, materialIndex: 0 }], idx = [], copy = [], from = [], groups = [];
  for (const s of sets) {
    const st = idx.length;
    for (let t = s.start; t < Math.min(len, s.start + s.count); t += 3) {
      const T = [at(t), at(t + 1), at(t + 2)]; if (!bad(T[0], T[1]) && !bad(T[1], T[2]) && !bad(T[0], T[2])) { idx.push(...T); continue; }
      const seen = []; for (const w of T) { if (seen.includes(pt[w])) continue; seen.push(pt[w]); for (const v of T) { if (pt[v] === pt[w]) idx.push(v); else { idx.push(n + copy.length); copy.push(v); from.push(w); } } }
    }
    groups.push({ start: st, count: idx.length - st, materialIndex: s.materialIndex });
  }
  if (!copy.length) return;
  for (const k of Object.keys(g.attributes)) {
    const a = g.attributes[k], z = a.itemSize, skin = /^skin/.test(k), T = k === 'skinIndex' ? Uint16Array : Float32Array, o = new T((n + copy.length) * z), get = ['getX', 'getY', 'getZ', 'getW'];
    for (let i = 0; i < n + copy.length; i++) { const f = i < n ? i : skin ? from[i - n] : copy[i - n]; for (let c = 0; c < z; c++) o[i * z + c] = a[get[c]](f); } g.setAttribute(k, new THREE.BufferAttribute(o, z));
  }
  g.setIndex(new THREE.BufferAttribute(Uint32Array.from(idx), 1)); if (g.groups.length) g.groups = groups;
}
const CELL = TALLNESS / 100;
export async function rig(group, J, width, breathe) {
  const R = ruler(width), b = new THREE.Box3(); group.children.forEach(m => { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); });
  const nx = Math.ceil((b.max.x - b.min.x) / CELL) + 3, ny = Math.ceil((b.max.y - b.min.y) / CELL) + 3, nz = Math.ceil((b.max.z - b.min.z) / CELL) + 3, N = nx * ny * nz, o = b.min.clone().subScalar(CELL * 1.5);
  const ix = (x, y, z) => Math.floor((x - o.x) / CELL) + nx * (Math.floor((y - o.y) / CELL) + ny * Math.floor((z - o.z) / CELL)), sol = new Uint8Array(N);
  /* 겉면을 칸으로 옮기고 속을 채웁니다. */
  for (const m of group.children) {
    const P = m.geometry.attributes.position.array, I = m.geometry.index ? m.geometry.index.array : null, n = I ? I.length : P.length / 3;
    for (let t = 0; t < n; t += 3) {
      const a = (I ? I[t] : t) * 3, c = (I ? I[t + 1] : t + 1) * 3, d = (I ? I[t + 2] : t + 2) * 3, L = Math.max(Math.hypot(P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]), Math.hypot(P[d] - P[a], P[d + 1] - P[a + 1], P[d + 2] - P[a + 2]), Math.hypot(P[d] - P[c], P[d + 1] - P[c + 1], P[d + 2] - P[c + 2])), s = Math.min(200, Math.ceil(L / (CELL * 0.6)));
      for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) { const u = s ? i / s : 0, w = s ? j / s : 0, r = 1 - u - w; sol[ix(P[a] * r + P[c] * u + P[d] * w, P[a + 1] * r + P[c + 1] * u + P[d + 1] * w, P[a + 2] * r + P[c + 2] * u + P[d + 2] * w)] = 1; }
    }
  }
  await breathe();
  const six = [1, -1, nx, -nx, nx * ny, -nx * ny], air = new Uint8Array(N), st = [0]; air[0] = 1;
  const inside = (i, d) => { const j = i + d; if (j < 0 || j >= N) return -1; if (d === 1 && i % nx === nx - 1) return -1; if (d === -1 && i % nx === 0) return -1; const y = Math.floor(i / nx) % ny; if (d === nx && y === ny - 1) return -1; if (d === -nx && y === 0) return -1; return j; };
  while (st.length) { const i = st.pop(); for (const d of six) { const j = inside(i, d); if (j >= 0 && !air[j] && !sol[j]) { air[j] = 1; st.push(j); } } }
  const cells = []; for (let i = 0; i < N; i++) if (!air[i]) { sol[i] = 1; cells.push(i); }
  const at = i => [o.x + ((i % nx) + 0.5) * CELL, o.y + ((Math.floor(i / nx) % ny) + 0.5) * CELL, o.z + (Math.floor(i / (nx * ny)) + 0.5) * CELL];
  /* 겉까지의 깊이 */
  const deep = new Uint8Array(N); let ring = cells.filter(i => six.some(d => { const j = inside(i, d); return j < 0 || !sol[j]; })), lv = 1; ring.forEach(i => { deep[i] = 1; });
  while (ring.length) { lv++; const nr = []; for (const i of ring) for (const d of six) { const j = inside(i, d); if (j >= 0 && sol[j] && !deep[j]) { deep[j] = Math.min(250, lv); nr.push(j); } } ring = nr; }
  /* 앞 그림의 점에서 앞뒤로 가장 깊은 칸을 찾아 관절의 앞뒤 자리를 정합니다. */
  const dot = k => {
    const x = R.x(J[k][0]), y = R.y(J[k][1]), cx = Math.floor((x - o.x) / CELL), cy = Math.floor((y - o.y) / CELL); let best = 0, sz = 0, c = 0;
    for (let r = 0; r < 8 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= nx || Y >= ny) continue; for (let z = 0; z < nz; z++) { const v = deep[X + nx * (Y + ny * z)]; if (v > best) { best = v; sz = c = 0; } if (v && v === best) { sz += z; c++; } } }
    return V(x, y, c ? o.z + (sz / c + 0.5) * CELL : (b.min.z + b.max.z) / 2);
  };
  const Q = {}; for (const k in J) Q[k] = dot(k); for (const s of ['l', 'r']) { Q[s + 'An'].y = Math.max(Q[s + 'An'].y, b.min.y + 0.03); }
  const mix = (p, q, t) => p.clone().lerp(q, t), hipC = mix(Q.lHip, Q.rHip, 0.5); hipC.z = (Q.lHip.z + Q.rHip.z) / 2; const top = V(Q.neck.x, b.max.y, Q.neck.z), wst = mix(hipC, Q.neck, 0.45);
  const L = [['hips', hipC, wst, -1], ['chest', wst, Q.neck, 0], ['head', Q.neck, top, 1]];
  for (const [n, s] of [['left', 'l'], ['right', 'r']]) { const a = L.length, foot = V(Q[s + 'An'].x, b.min.y, Q[s + 'An'].z + 0.09); L.push([n + 'UpperArm', Q[s + 'Sh'], Q[s + 'El'], 1], [n + 'LowerArm', Q[s + 'El'], Q[s + 'Wr'], a], [n + 'Hand', Q[s + 'Wr'], mix(Q[s + 'El'], Q[s + 'Wr'], 1.45), a + 1], [n + 'UpperLeg', Q[s + 'Hip'], Q[s + 'Kn'], 0], [n + 'LowerLeg', Q[s + 'Kn'], Q[s + 'An'], a + 3], [n + 'Foot', Q[s + 'An'], foot, a + 4]); }
  const M = L.length, arm = L.map(l => /Arm|Hand/.test(l[0])), segd = (p, l) => { const x = l[2].x - l[1].x, y = l[2].y - l[1].y, z = l[2].z - l[1].z, u = p[0] - l[1].x, v = p[1] - l[1].y, w = p[2] - l[1].z, t = Math.max(0, Math.min(1, (u * x + v * y + w * z) / (x * x + y * y + z * z || 1))); return Math.hypot(u - x * t, v - y * t, w - z * t); };
  const cellOf = p => { const X = Math.max(0, Math.min(nx - 1, Math.floor((p.x - o.x) / CELL))), Y = Math.max(0, Math.min(ny - 1, Math.floor((p.y - o.y) / CELL))), Z = Math.max(0, Math.min(nz - 1, Math.floor((p.z - o.z) / CELL))); let best = -1, m = 1e9; for (let r = 0; r <= 7 && best < 0; r++) for (let z = Math.max(0, Z - r); z <= Math.min(nz - 1, Z + r); z++) for (let y = Math.max(0, Y - r); y <= Math.min(ny - 1, Y + r); y++) for (let x = Math.max(0, X - r); x <= Math.min(nx - 1, X + r); x++) { const i = x + nx * (y + ny * z); if (!sol[i]) continue; const d = (x - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2; if (d < m) { m = d; best = i; } } return best; };
  const src = L.map(l => { const s = new Set(); for (let k = 0; k <= 16; k++) { const c = cellOf(mix(l[1], l[2], k / 16)); if (c >= 0) s.add(c); } return [...s]; });
  const rad = src.map(s => { const v = s.map(i => deep[i]).sort((x, y) => x - y); return Math.max(1.5, v[v.length >> 1] || 1.5) * CELL; });
  for (const s of ['left', 'right']) { const k = L.findIndex(l => l[0] === s + 'UpperArm'), r = Math.min(Math.max(rad[k], rad[k + 1]), L[k][1].distanceTo(L[k + 1][2]) * 0.6); for (const j of [k, k + 1, k + 2]) rad[j] = Math.min(rad[j], r * 1.15); }
  /* 몸에 닿은 팔을 갈라 둡니다. */
  const lg = ['left', 'right'].map(s => L.findIndex(l => l[0] === s + 'UpperLeg')), fork = Math.min(Q.lHip.y, Q.rHip.y) - Math.max(rad[lg[0]], CELL * 2) * 1.1;
  const part = new Uint8Array(N), li = L.findIndex(l => l[0] === 'leftUpperArm'), ri = L.findIndex(l => l[0] === 'rightUpperArm'), ar = [li, ri].map(k => Math.max(rad[k], rad[k + 1]) * 1.25), zone = [li, ri].map((k, s) => Math.max(ar[s] * 1.4, L[k][1].distanceTo(L[k][2]) * 0.5));
  /* 뼈에서 시작해 두꺼운 곳부터 번져 나가면, 경계가 팔과 몸 사이, 두 다리 사이의 얇은 골에 생깁니다. */
  {
    const tag = new Uint8Array(N), pile = Array.from({ length: 252 }, () => []), sow = (l, a, z, n) => { for (let k = 0; k <= 24; k++) { const c = cellOf(mix(l[1], l[2], a + ((z - a) * k) / 24)); if (c >= 0 && !tag[c]) { tag[c] = n; pile[deep[c]].push(c); } } };
    [li, ri].forEach((k, s) => { sow(L[k + 1], 0, 1, s + 1); sow(L[k + 2], 0, 1, s + 1); sow(L[k], 0.4, 1, s + 1); });
    lg.forEach((k, s) => { sow(L[k], 0.5, 1, s + 3); sow(L[k + 1], 0, 1, s + 3); sow(L[k + 2], 0, 0.8, s + 3); }); for (const m of [0, 1, 2]) sow(L[m], 0, 0.9, 5);
    for (let l = 251; l > 0; ) { if (!pile[l].length) { l--; continue; } const q = pile[l]; pile[l] = []; let up = l; for (const i of q) for (const d of six) { const j = inside(i, d); if (j < 0 || !sol[j] || tag[j]) continue; tag[j] = tag[i]; pile[deep[j]].push(j); if (deep[j] > up) up = deep[j]; } l = up; }
    for (const i of cells) part[i] = tag[i] === 5 || (tag[i] > 2 && o.y + ((Math.floor(i / nx) % ny) + 0.5) * CELL > fork) ? 0 : tag[i];
    /* 두 다리는 줄마다 가장 얇은 자리를 찾아 나눕니다. */
    const div = [], F = Math.min(ny, Math.max(0, Math.floor((fork - o.y) / CELL))), th = new Uint16Array(nx);
    for (let y = 0; y < F; y++) {
      th.fill(0); let a = -1, b = -1; for (let x = 0; x < nx; x++) { for (let z = 0; z < nz; z++) { const i = x + nx * (y + ny * z); if (sol[i] && (part[i] === 0 || part[i] > 2)) th[x]++; } if (th[x]) { if (a < 0) a = x; b = x; } }
      if (a < 0) { div.push(null); continue; } let m = 1e9, sx = 0, c = 0; for (let x = Math.ceil(a + (b - a) * 0.3); x <= b - (b - a) * 0.3; x++) { const v = th[x] + Math.abs(x - (a + b) / 2) * 0.8; if (v < m) { m = v; sx = c = 0; } if (v === m) { sx += x; c++; } } div.push(c ? sx / c : (a + b) / 2);
    }
    for (const i of cells) { const y = Math.floor(i / nx) % ny; if (y >= F || part[i] === 1 || part[i] === 2) continue; const w = div.slice(Math.max(0, y - 3), y + 4).filter(v => v != null).sort((p, q) => p - q), d = w[w.length >> 1]; if (d != null) part[i] = (i % nx) > d ? 3 : 4; }
  }
  const cutOff = (pa, pb, x, y, z) => { if (pa === pb) return false; const a = pa === 1 || pa === 2 ? pa : pb === 1 || pb === 2 ? pb : 0; if (!a) return !!(pa && pb); if (pa + pb !== a && pa < 3 && pb < 3) return true; const S = L[a === 2 ? ri : li][1]; return Math.hypot(x - S.x, y - S.y, z - S.z) > zone[a - 1]; };
  await breathe();
  const nb = []; for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x || y || z) nb.push([x + nx * (y + ny * z), Math.hypot(x, y, z)]);
  const wt = new Float32Array(N * M), dist = new Float32Array(N);
  for (let m = 0; m < M; m++) {
    dist.fill(1e6); let q = src[m].filter(i => !arm[m] || part[i] === 1 || part[i] === 2 || src[m].length < 3); if (!q.length) q = src[m].slice(); q.forEach(i => { dist[i] = 0; });
    while (q.length) { const nq = []; for (const i of q) { const p = part[i], c = at(i); for (const [d, w] of nb) { const j = i + d; if (j < 0 || j >= N || !sol[j] || dist[i] + w >= dist[j] - 1e-3) continue; if (p !== part[j] && cutOff(p, part[j], c[0], c[1], c[2])) continue; dist[j] = dist[i] + w; nq.push(j); } } q = nq; }
    for (const i of cells) wt[i * M + m] = 1 / Math.max((dist[i] * CELL) / rad[m], 0.25) ** 6; await breathe();
  }
  for (const i of cells) { const c = at(i); [li, ri].forEach((k, s) => { const S = L[k][1], f = Math.max(0, Math.min(1, (Math.hypot(c[0] - S.x, c[1] - S.y, c[2] - S.z) / zone[s] - 0.65) / 0.5)); if (!f) return; const own = part[i] === s + 1, keep = 1 - f * f * (3 - 2 * f); for (let m = 0; m < M; m++) if (own !== (m >= k && m <= k + 2)) wt[i * M + m] *= keep; });
    if (part[i] > 2) { const f = Math.max(0, 1 - (fork - c[1]) / (CELL * 6)), k = lg[4 - part[i]]; for (let m = k; m <= k + 2; m++) wt[i * M + m] *= f * f; }
    let t = 0; for (let m = 0; m < M; m++) t += wt[i * M + m]; for (let m = 0; m < M; m++) wt[i * M + m] /= t || 1; }
  for (let k = 0; k < 4; k++) { const src2 = wt.slice(); for (const i of cells) { const c = at(i); for (let m = 0; m < M; m++) { let s = src2[i * M + m] * 2, n = 2; for (const d of six) { const j = i + d; if (j >= 0 && j < N && sol[j] && (part[i] === part[j] || !cutOff(part[i], part[j], c[0], c[1], c[2]))) { s += src2[j * M + m]; n++; } } wt[i * M + m] = s / n; } } await breathe(); }

  const bones = L.map(l => { const n = new THREE.Bone(); n.name = l[0]; return n; }), out = new THREE.Group(); L.forEach((l, i) => { bones[i].position.copy(l[1]); if (l[3] >= 0) { bones[i].position.sub(L[l[3]][1]); bones[l[3]].add(bones[i]); } else out.add(bones[i]); }); out.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(bones), inn = new THREE.Vector3();
  for (const m of group.children) {
    const g = m.geometry, P = g.attributes.position.array, Nm = g.attributes.normal, n = P.length / 3, ji = new Uint16Array(n * 4), jw = new Float32Array(n * 4), pt = new Uint8Array(n), ac = new Float32Array(M);
    /* 겉면에서 살짝 안쪽 칸을 봅니다. 그래야 맞닿은 두 다리의 안쪽 면이 제 다리를 따라갑니다. */
    const own = new Int32Array(n), peek = (i, d) => { inn.fromBufferAttribute(Nm, i).multiplyScalar(-CELL * d); inn.x += P[i * 3]; inn.y += P[i * 3 + 1]; inn.z += P[i * 3 + 2]; return inn.x > o.x && inn.y > o.y && inn.z > o.z ? ix(inn.x, inn.y, inn.z) : -1; };
    for (let i = 0; i < n; i++) { let c = peek(i, 1.2); if (!(c >= 0 && c < N && sol[c])) c = peek(i, 0); own[i] = c; pt[i] = part[c]; }
    /* 혼자 떨어진 점은 둘레를 따라갑니다. */
    { const I = g.index ? g.index.array : null; if (I) for (let k = 0; k < 4; k++) { const same = new Uint16Array(n), diff = new Uint16Array(n), to = new Uint8Array(n); for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = I[t + e], c = I[t + ((e + 1) % 3)]; for (const [x, y] of [[a, c], [c, a]]) if (pt[x] === pt[y]) same[x]++; else { diff[x]++; to[x] = pt[y]; } } for (let i = 0; i < n; i++) if (diff[i] > same[i]) pt[i] = to[i]; } }
    for (let i = 0; i < n; i++) {
      const pp = pt[i]; inn.fromBufferAttribute(Nm, i).multiplyScalar(-CELL * 0.6);
      const x = (P[i * 3] + inn.x - o.x) / CELL - 0.5, y = (P[i * 3 + 1] + inn.y - o.y) / CELL - 0.5, z = (P[i * 3 + 2] + inn.z - o.z) / CELL - 0.5, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); ac.fill(0); let t = 0;
      for (let c = 0; c < 8; c++) { const a = c & 1, bb = (c >> 1) & 1, d = c >> 2, j = X + a + nx * (Y + bb + ny * (Z + d)); if (j < 0 || j >= N || !sol[j] || (part[j] !== pp && cutOff(pp, part[j], P[i * 3], P[i * 3 + 1], P[i * 3 + 2]))) continue; const w = (a ? x - X : 1 - x + X) * (bb ? y - Y : 1 - y + Y) * (d ? z - Z : 1 - z + Z); t += w; for (let q = 0; q < M; q++) ac[q] += wt[j * M + q] * w; }
      if (t < 1e-4) { let c = own[i], m = 1e9; if (part[c] !== pp) { const Xo = c % nx, Yo = Math.floor(c / nx) % ny, Zo = Math.floor(c / (nx * ny)); for (let dz = -3; dz <= 3; dz++) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const q = dx * dx + dy * dy + dz * dz, j = Xo + dx + nx * (Yo + dy + ny * (Zo + dz)); if (q < m && j >= 0 && j < N && sol[j] && part[j] === pp) { m = q; c = j; } } } for (let q = 0; q < M; q++) ac[q] = wt[c * M + q]; }
      let s = 0; for (let k = 0; k < 4; k++) { let bi = 0; for (let q = 1; q < M; q++) if (ac[q] > ac[bi]) bi = q; ji[i * 4 + k] = bi; jw[i * 4 + k] = ac[bi]; s += ac[bi]; ac[bi] = -1; } if (s <= 0) { ji[i * 4] = 0; jw[i * 4] = s = 1; } for (let k = 0; k < 4; k++) jw[i * 4 + k] = Math.max(0, jw[i * 4 + k]) / s;
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(ji, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(jw, 4));
    split(g, pt, (a, c) => pt[a] !== pt[c] && cutOff(pt[a], pt[c], P[a * 3], P[a * 3 + 1], P[a * 3 + 2]));
    const s = new THREE.SkinnedMesh(g, m.material); out.add(s); s.bind(sk, new THREE.Matrix4()); await breathe();
  }
  return { scene: out, map: Object.fromEntries(bones.map(x => [x.name, x])) };
}

/* 저장해 둔 파일을 무대에 올릴 인물로 바꿉니다. VRM 은 stage.mjs 가 맡습니다. */
export async function make(id, m, d) {
  const map = d.at ? null : names(m.scene); if (map) return person(id, m.scene, map, false);
  if (!d.at) throw says('뼈대를 알아보지 못했습니다.');
  const r = await rig(still(m.scene, d.yaw || 0), d.at, d.width, () => new Promise(ok => setTimeout(ok, 0))); return person(id, r.scene, r.map, true, 0);
}
