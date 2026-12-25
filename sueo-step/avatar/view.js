/* 수어 아바타 화면. js/video.js 의 영상 칸에서 "아바타"를 처음 누를 때만 불러옵니다.
   미리 계산해 둔 관절 회전(motions/)을 인물(mina.glb, jun.glb)에 입혀 재생하는 일만 합니다.
   3D 화면은 하나만 만들어 두고, 쓰는 영상 칸으로 옮겨 붙입니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { toon } from './toon.js';

const DIR = new URL('./', import.meta.url).href;
const TOP = { mina: 1.24, jun: 1.42 }; // 머리 위 여백을 맞추는 높이
const REST = 0.6; // 한 번 끝나고 쉬는 시간(초)

const canvas = document.createElement('canvas');
canvas.className = 'pl-cv'; canvas.tabIndex = 0; canvas.setAttribute('role', 'img');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0xc9c4bd, 1.6));
const key = new THREE.DirectionalLight(0xfff6ec, 2.05); scene.add(key, key.target);
const camera = new THREE.PerspectiveCamera(27, 1.5, 0.1, 40);

/* ---------- 불러오기 ---------- */
const loader = new GLTFLoader();
/* 그림을 <img> 로 읽어, blob 주소 fetch 를 막는 곳에서도 옷과 얼굴 그림이 나오게 합니다. */
loader.register(parser => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'img-textures' }; });
const get = async (u, how) => { const r = await fetch(DIR + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r[how](); };
const unpack = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const keep = (map, k, make) => { if (!map.has(k)) map.set(k, make().catch(e => { map.delete(k); throw e; })); return map.get(k); };
const people = new Map(), motions = new Map();
const loadPerson = id => keep(people, id, async () => {
  const [meta, buf] = await Promise.all([get(id + '.json', 'json'), get(id + '.glb', 'arrayBuffer')]);
  const gltf = await loader.parseAsync(buf, '');
  const root = new THREE.Group(); root.scale.setScalar(meta.scale); root.add(gltf.scene);
  toon(gltf.scene, THREE, meta.tint);
  const node = {}, morph = [];
  gltf.scene.traverse(o => {
    if (o.userData.line) return;
    node[o.name] = o;
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (o.morphTargetDictionary) morph.push(o);
    if (o.material.map) o.material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  });
  return { id, fps: meta.fps, root, node, morph, bones: meta.bones.map(n => node[n]) };
});
const loadMotion = (id, file) => keep(motions, id + '/' + file, async () => {
  const w = await get(`motions/${id}/${file}.json`, 'json');
  w.q = new Int16Array(unpack(w.q).buffer); w.fx = unpack(w.fx);
  return w;
});

/* ---------- 자세 ---------- */
let who = null, word = null, t = 0, rest = 0, speed = 1, on = false, dirty = true, flip = false;
let blinkAt = 1.5, blinkT = -1;
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
const pa = new THREE.Vector3(), pb = new THREE.Vector3(), want = new THREE.Vector3();
function pose(f, blink) {
  const last = word.frames - 1, i = Math.min(last, Math.floor(f)), j = Math.min(last, i + 1), k = f - i, q = word.q;
  const B = who.bones.length * 4;
  who.bones.forEach((b, n) => {
    const a = i * B + n * 4, c = j * B + n * 4;
    qa.set(q[a], q[a + 1], q[a + 2], q[a + 3]).normalize(); qb.set(q[c], q[c + 1], q[c + 2], q[c + 3]).normalize();
    b.quaternion.copy(qa).slerp(qb, k);
  });
  /* 어깨 쪽 소매는 위팔이 비틀린 만큼 다 따라 돌지 않게 합니다(어깨가 앞으로 말려 보이지 않게). */
  for (const s of 'LR') {
    const u = who.node[s + '_UpperArm'].quaternion;
    let a = 2 * Math.atan2(u.x, u.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
    who.node[s + '_UpperArmIn'].quaternion.setFromAxisAngle(pa.set(1, 0, 0), -0.8 * a);
  }
  who.root.position.fromArray(word.p0.map((v, n) => v + word.p[i * 3 + n] * (1 - k) + word.p[j * 3 + n] * k));
  const F = word.fxNames.length, val = {};
  word.fxNames.forEach((name, n) => { val[name] = (word.fx[i * F + n] * (1 - k) + word.fx[j * F + n] * k) / 150; });
  for (const m of who.morph) for (const [name, ix] of Object.entries(m.morphTargetDictionary)) {
    const v = val[name] || 0;
    m.morphTargetInfluences[ix] = /^AK_(09|10)/.test(name) ? Math.max(v, blink) : v;
  }
  who.root.updateMatrixWorld(true);
}

/* 이 낱말에서 손이 가장 낮게 내려가는 높이. 그 손까지 화면에 들어오게 잡습니다(팔을 내리고 쉬는 때는 뺌). */
function lowest() {
  if (word.low === undefined) {
    let low = -0.3;
    for (let f = 0; f < word.frames; f += 2) {
      pose(f, 0);
      for (const n of ['R_Finger2', 'L_Finger2', 'R_Finger22', 'L_Finger22']) { const y = who.node[n].getWorldPosition(pa).y; if (y > -1.12 && y < low) low = y; }
    }
    word.low = low;
  }
  return word.low;
}

/* ---------- 카메라: 한 손가락은 돌리기, 두 손가락은 확대 ---------- */
let near = false, zoom = 1, snap = true, low = -0.7;
const cam = { yaw: 0, pitch: 0.03, dist: 6, at: new THREE.Vector3() }, goal = { yaw: 0, pitch: 0.03 };
const tan = Math.tan((27 * Math.PI) / 360);
function aim(dt) {
  let w = 2.3, h = Math.max(1.95, TOP[who.id] - low + 0.16);
  want.set(0, TOP[who.id] - Math.max(h, w / camera.aspect) / 2, 0.12);
  if (near) {
    who.node.R_Finger2.getWorldPosition(pa); who.node.L_Finger2.getWorldPosition(pb);
    if (pb.y > -1.45 && pa.distanceTo(pb) < 1.6) { want.addVectors(pa, pb).multiplyScalar(0.5); w = Math.max(1.05, Math.abs(pa.x - pb.x) + 0.8); h = Math.max(1, Math.abs(pa.y - pb.y) + 0.8); }
    else { want.copy(pa); w = h = 1.05; }
  }
  const dist = Math.max(h / (2 * tan), w / (2 * tan * camera.aspect)) / zoom + 0.35;
  const s = snap ? 1 : 1 - Math.exp(-dt * 7), r = snap ? 1 : 1 - Math.exp(-dt * 14);
  cam.yaw += (goal.yaw - cam.yaw) * r; cam.pitch += (goal.pitch - cam.pitch) * r;
  cam.dist += (dist - cam.dist) * s; cam.at.lerp(want, s); snap = false;
  const cp = Math.cos(cam.pitch);
  camera.position.set(cam.at.x + Math.sin(cam.yaw) * cp * cam.dist, cam.at.y + Math.sin(cam.pitch) * cam.dist, cam.at.z + Math.cos(cam.yaw) * cp * cam.dist);
  camera.lookAt(cam.at);
  key.position.copy(camera.position).add(pa.set(-1.6, 2.4, 0).applyQuaternion(camera.quaternion)); key.target.position.copy(cam.at);
  return Math.abs(goal.yaw - cam.yaw) + Math.abs(goal.pitch - cam.pitch) + Math.abs(dist - cam.dist) + cam.at.distanceTo(want) > 0.002;
}
const ptr = new Map(); let pinch = 0;
const turn = (y, p) => { goal.yaw += flip ? -y : y; goal.pitch = Math.min(1.35, Math.max(-0.5, goal.pitch + p)); dirty = true; if (View.onTurn) View.onTurn(); };
const setZoom = z => { zoom = Math.min(3, Math.max(0.75, z)); dirty = true; };
canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
  if (ptr.size === 1) turn(-dx * 0.011, dy * 0.008);
  else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setZoom(zoom * d / pinch); pinch = d; }
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; });
canvas.addEventListener('wheel', e => { if (!e.ctrlKey && Math.abs(e.deltaY) < 1) return; e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
canvas.addEventListener('keydown', e => {
  const k = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[e.key];
  if (k) { e.preventDefault(); e.stopPropagation(); turn(...k); }
});

/* ---------- 그리기 ---------- */
const ro = new ResizeObserver(resize);
function resize() {
  const p = canvas.parentElement; if (!p || !p.clientWidth) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(p.clientWidth, p.clientHeight, false);
  camera.aspect = p.clientWidth / p.clientHeight; camera.updateProjectionMatrix(); dirty = true;
}
let raf = 0, prev = 0;
function frame(now) {
  if (!on || !canvas.isConnected) { on = false; raf = 0; return; }
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
  if (rest > 0) { rest -= dt; if (rest <= 0) t = 0; }
  else { t += dt * who.fps * speed; if (t >= word.frames - 1) { t = word.frames - 1; rest = REST; } dirty = true; }
  blinkAt -= dt; if (blinkAt <= 0) { blinkT = 0; blinkAt = 2.4 + Math.random() * 3; }
  if (blinkT >= 0) { blinkT += dt; dirty = true; if (blinkT > 0.2) blinkT = -1; }
  if (!dirty) return;
  pose(t, blinkT < 0 ? 0 : Math.sin((blinkT / 0.2) * Math.PI));
  dirty = aim(dt);
  renderer.render(scene, camera);
}

export const View = {
  onTurn: null, owner: null,
  /* 인물과 동작을 불러온 뒤 box 에 붙여 재생합니다. 그사이 다른 칸이 쓰거나 그만뒀으면 false */
  async show(box, owner, id, file, label) {
    View.owner = owner;
    const [p, m] = await Promise.all([loadPerson(id), loadMotion(id, file)]);
    if (View.owner !== owner) return false;
    if (who) scene.remove(who.root);
    who = p; word = m; scene.add(who.root);
    canvas.setAttribute('aria-label', label); box.prepend(canvas); ro.disconnect(); ro.observe(box);
    low = lowest(); near = false; View.front(); snap = true; resize(); View.again();
    on = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame);
    return true;
  },
  again() { t = 0; rest = 0; dirty = true; },
  front() { goal.yaw = 0; goal.pitch = 0.03; cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)); zoom = 1; dirty = true; },
  setNear(v) { near = v; zoom = 1; dirty = true; },
  setSpeed(v) { speed = v; },
  setFlip(v) { flip = v; },
  hide(owner) { if (View.owner !== owner) return; View.owner = null; View.onTurn = null; on = false; ro.disconnect(); canvas.remove(); },
  get info() { return { t, on, id: who && who.id, word: word && word.word, frames: renderer.info.render.frame }; },
  seek(f) { t = f; rest = 1e9; dirty = true; }
};
