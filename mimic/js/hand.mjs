/* 그림 캐릭터의 움직이는 손: 손가락 마디가 있는 손을 손목에 붙이고, 그림의 손에서 뽑은 색(장갑, 살)을 입힙니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { HAND } from './handmesh.mjs';

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/* 뼈 순서: 손, 엄지 셋, 검지 셋, 중지 셋, 약지 셋, 새끼 셋. 엄지 첫 마디는 영상에서 읽지 않아 그대로 둡니다. */
const FROM = [null, null, 'ThumbProximal', 'ThumbDistal']; for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const p of ['Proximal', 'Intermediate', 'Distal']) FROM.push(f + p);
const TIP = 0.162, WRIST = 0.029; let raw = null;
function shape() {
  if (raw) return raw;
  const p = Float32Array.from(new Int16Array(bytes(HAND.p).buffer), v => v / 1e5), n = Float32Array.from(new Int8Array(bytes(HAND.n).buffer), v => v / 127), i = new Uint16Array(bytes(HAND.i).buffer), j = bytes(HAND.j), w = Float32Array.from(bytes(HAND.w), v => v / 255), m = p.length / 3, B = HAND.bones.map(b => new THREE.Vector3(...b));
  for (let k = 0; k < m; k++) { let s = 0; for (let c = 0; c < 4; c++) s += w[k * 4 + c]; for (let c = 0; c < 4; c++) w[k * 4 + c] /= s || 1; }
  /* 손목 0, 가운뎃손가락 끝 1. 엄지는 엄지를 따라 잽니다. */
  let t = new Float32Array(m); const u = B[3].clone().sub(B[1]), l = u.length() + 0.03, v = new THREE.Vector3(); u.normalize();
  for (let k = 0; k < m; k++) { let th = 0; for (let c = 0; c < 4; c++) if (j[k * 4 + c] >= 1 && j[k * 4 + c] <= 3) th += w[k * 4 + c]; const e = Math.max(0, Math.min(1, (th - 0.15) / 0.6)), a = p[k * 3] / TIP, b = 0.3 + 0.62 * (v.set(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]).sub(B[1]).dot(u) / l); t[k] = a + (b - a) * e * e * (3 - 2 * e); }
  for (let r = 0; r < 6; r++) { const a = new Float32Array(m), c = new Float32Array(m); for (let k = 0; k < i.length; k += 3) for (let e = 0; e < 3; e++) { const x = i[k + e], y = i[k + ((e + 1) % 3)]; a[x] += t[y]; c[x]++; a[y] += t[x]; c[y]++; } t = t.map((x, k) => (c[k] ? (x + a[k] / c[k]) / 2 : x)); }
  return (raw = { p, n, i, j, w, t, B });
}

/* 그림의 손에서 손목부터 손끝까지의 색과 손 길이를 뽑습니다. 손을 못 찾으면 null */
export function palm(d, side, px) {
  const { D, M, w, h } = px, b = d.bones.find(o => o.name === side + 'LowerArm'), fore = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]), u = [(b.b[0] - b.a[0]) / fore, (b.b[1] - b.a[1]) / fore], { pos, uv } = d.front, sg = side === 'left' ? 1 : -1, pts = []; let reach = 0, wide = 0;
  for (let i = 0; i < d.armOf.length; i++) {
    if (!d.armOf[i] || pos[i * 3] * sg < 0) continue; const dx = pos[i * 3] - b.b[0], dy = pos[i * 3 + 1] - b.b[1], t = dx * u[0] + dy * u[1], o = Math.abs(dy * u[0] - dx * u[1]); if (t < -0.06 || o > 0.16) continue;
    const k = (Math.min(h - 1, Math.round((1 - uv[i * 2 + 1]) * h)) * w + Math.min(w - 1, Math.round(uv[i * 2] * w))) * 4; if (M[k] < 200) continue;
    pts.push([t, D[k], D[k + 1], D[k + 2], o]); if (t > 0) { reach = Math.max(reach, t); wide = Math.max(wide, o); }
  }
  if (pts.length < 12 || reach < 0.03) return null;
  const n = 48, bins = Array.from({ length: n }, () => []); for (const p of pts) { const k = Math.floor(((p[0] / reach) * 0.8 + 0.2) * n); if (k >= 0 && k < n) bins[k].push(p.slice(1, 4)); }
  /* 손목이 소매에 가려지지 않았으면(장갑이나 맨살) 손목 굵기도 그림에 맞춥니다. */
  const near = pts.filter(p => p[0] < 0.012), girth = near.length ? near.map(p => p[4]).sort((x, y) => x - y)[Math.floor(near.length * 0.92)] : 0;
  let last = null; const col = bins.map(b => { if (b.length > 1) { b.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2]); last = b[Math.floor(b.length * 0.6)]; } return last; }), first = col.find(Boolean) || [200, 170, 150]; col.forEach((c, i) => { if (!c) col[i] = first; });
  const c = parts(col), same = Math.hypot(...[0, 1, 2].map(k => c[3][k] - c[13][k])) < 40; return { col: c, reach, wide, fore, girth: same ? girth : 0 };
}
/* 장갑과 맨손처럼 색이 한 번 바뀌면 그 자리를 찾아 두 색으로 나눕니다. */
function parts(col) {
  const n = col.length, avg = (a, b) => [0, 1, 2].map(k => { const v = col.slice(a, b).map(x => x[k]).sort((p, q) => p - q); return v[v.length >> 1]; }), gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), err = (a, b, m) => { let e = 0; for (let i = a; i < b; i++) e += Math.min(120, gap(col[i], m)); return e; };
  let best = 1e9, at = 0; for (let i = 5; i < n - 5; i++) { const e = err(0, i, avg(0, i)) + err(i, n, avg(i, n)); if (e < best) { best = e; at = i; } }
  /* 손가락 없는 장갑은 손가락이 시작하는 자리에서 끝나게 맞춥니다. */
  const a = avg(0, at), b = avg(at, n), t0 = (at / n - 0.2) / 0.8, end = t0 > 0.26 && t0 < 0.62 ? Math.round((0.43 * 0.8 + 0.2) * n) : at; if (gap(a, b) < 60) { const c = avg(0, n); return col.map(() => c); } return col.map((_, i) => (i < end ? a : b));
}
function skin(ramp, line, size) {
  const m = new THREE.MeshLambertMaterial({ side: line ? THREE.BackSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.uniforms.ramp = { value: ramp }; s.uniforms.edge = { value: size };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float along; uniform float edge; varying float vT;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvT = along;'); if (line) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * edge;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D ramp; varying float vT;').replace('#include <map_fragment>', 'diffuseColor.rgb = texture2D(ramp, vec2(clamp(vT * 0.8 + 0.2, 0.01, 0.99), 0.5)).rgb;')
      .replace('#include <opaque_fragment>', (line ? 'outgoingLight = diffuseColor.rgb * vec3(0.40, 0.30, 0.33);' : 'outgoingLight = diffuseColor.rgb * (0.74 + 0.26 * smoothstep(0.1, 0.85, clamp(normal.z, 0.0, 1.0) * 0.7 + normal.y * 0.35 + 0.1));') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'palm' + (line ? 1 : 0); return m;
}
/* 손 하나를 만듭니다. at(손목 뼈의 자리)와 회전은 set 으로 넣습니다. */
export function makeHand(side, info) {
  /* 손이 팔보다 너무 크거나 작아 보이지 않게, 손목은 그림의 굵기로 */
  const S = shape(), scale = Math.min(info.fore * 0.95, Math.max(info.fore * 0.55, info.reach)) / TIP, fat = Math.max(1, Math.min(1.5, info.girth / (WRIST * scale))), P = S.p.slice(); for (let i = 0; i < P.length; i += 3) { const e = Math.max(0, Math.min(1, (0.045 - P[i]) / 0.05)), k = 1 + (fat - 1) * e * e * (3 - 2 * e); P[i + 1] *= k; P[i + 2] *= k; }
  const f = side === 'left' ? 1 : -1, flip = a => (f > 0 ? a : a.map((v, i) => (i % 3 ? v : -v))), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(flip(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(flip(S.n), 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(S.j, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(S.w, 4)); g.setAttribute('along', new THREE.BufferAttribute(S.t, 1));
  g.setIndex(new THREE.BufferAttribute(f > 0 ? S.i : S.i.map((v, i, a) => a[i - (i % 3) + [0, 2, 1][i % 3]]), 1));
  const root = new THREE.Group(), B = S.B.map(b => new THREE.Vector3(b.x * f, b.y, b.z)), bones = B.map((b, i) => { const o = new THREE.Bone(); return o; }); root.add(bones[0]);
  for (let i = 1; i < bones.length; i++) { const p = i % 3 === 1 ? 0 : i - 1; bones[i].position.copy(B[i]).sub(B[p]); bones[p].add(bones[i]); }
  root.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones), data = new Uint8Array(info.col.length * 4); info.col.forEach((c, i) => data.set([...c, 255], i * 4));
  const ramp = new THREE.DataTexture(data, info.col.length, 1); ramp.colorSpace = THREE.SRGBColorSpace; ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const mats = [skin(ramp, false, 0), skin(ramp, true, 0.0010 / scale)]; root.scale.setScalar(scale);
  for (const m of mats) { const mesh = new THREE.SkinnedMesh(g, m); mesh.frustumCulled = false; root.add(mesh); mesh.bind(sk, new THREE.Matrix4()); }
  return { root, scale, set(at, turn, local) { root.position.copy(at); bones[0].quaternion.copy(turn); FROM.forEach((n, i) => { if (n) bones[i].quaternion.copy(local(side + n)); }); }, free() { [g, ramp, sk, ...mats].forEach(o => o.dispose()); } };
}
