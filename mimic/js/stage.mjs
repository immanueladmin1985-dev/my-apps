/* 캐릭터 화면: VRM 인물을 불러와 관절 회전을 입히고, 돌려 보기와 키워 보기를 합니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '../vendor/three-vrm/three-vrm.module.min.js';
import { BONES } from './solve.mjs';

export const CHARS = [
  { id: 'mina', name: '단발머리', file: 'chars/mina.vrm', tint: { Tops_01: '#5b7fa6' } },
  { id: 'jun', name: '후드티', file: 'chars/jun.vrm', tint: { Tops_01: '#6f9486' } }
];
const at = u => new URL('../' + u, import.meta.url).href;
const FOV = 26, tan = Math.tan((FOV * Math.PI) / 360);
const LOW = ['leftToes', 'rightToes', 'leftFoot', 'rightFoot', 'leftLowerLeg', 'rightLowerLeg', 'hips', 'leftHand', 'rightHand'];

let renderer = null, scene, camera, key, shade = [], canvas;
function start() {
  if (renderer) return;
  canvas = document.createElement('canvas'); canvas.className = 'st-cv'; canvas.tabIndex = 0; canvas.setAttribute('role', 'img');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4cc, 1.5)); key = new THREE.DirectionalLight(0xffffff, 1.7); scene.add(key, key.target);
  /* 발밑 그늘 */
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, 'rgba(20,20,18,.42)'); r.addColorStop(1, 'rgba(20,20,18,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c);
  for (const s of [0.9, 0.42, 0.42]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.002; scene.add(m); shade.push(m); }
  bind();
}

/* ---------- 인물 ---------- */
const people = new Map();
function person(id) {
  if (!people.has(id)) people.set(id, build(id).catch(e => { people.delete(id); throw e; }));
  return people.get(id);
}
async function build(id) {
  const info = CHARS.find(c => c.id === id) || CHARS[0], l = new GLTFLoader();
  l.register(p => new VRMLoaderPlugin(p));
  const r = await fetch(at(info.file)); if (!r.ok) throw new Error(info.file + ' ' + r.status);
  const vrm = (await l.parseAsync(await r.arrayBuffer(), '')).userData.vrm;
  VRMUtils.rotateVRM0(vrm);
  vrm.scene.traverse(o => {
    if (!o.isMesh) return; o.frustumCulled = false;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const [k, c] of Object.entries(info.tint)) if ((m.name || '').includes(k) && !/Outline/.test(m.name)) { m.color.set(c); if (m.shadeColorFactor) m.shadeColorFactor.set(c).multiplyScalar(0.72); }
  });
  const h = vrm.humanoid, box = new THREE.Vector3(), old = vrm.meta.metaVersion === '0' ? -1 : 1;
  vrm.scene.updateMatrixWorld(true);
  const low = LOW.map(n => [n, h.getRawBoneNode(n)]).filter(x => x[1]);
  const rest = Math.min(...low.map(x => x[1].getWorldPosition(box).y)), top = h.getRawBoneNode('head').getWorldPosition(box).y + 0.24;
  return { id, vrm, old, low, rest, top, hipY: h.getNormalizedBoneNode('hips').position.y, node: BONES.map(b => h.getNormalizedBoneNode(b)) };
}

/* ---------- 자세 ---------- */
let who = null, clip = null, dirty = true;
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v = new THREE.Vector3();
function pose(t, dt) {
  const f = Math.max(0, Math.min(clip.n - 1, t * clip.fps)), i = Math.floor(f), j = Math.min(clip.n - 1, i + 1), k = f - i, B = BONES.length, o = who.old;
  who.node.forEach((b, m) => {
    if (!b) return;
    qa.fromArray(clip.q, (i * B + m) * 4).slerp(qb.fromArray(clip.q, (j * B + m) * 4), k);
    b.quaternion.set(o * qa.x, qa.y, o * qa.z, qa.w);
  });
  const mix = (a, s, c) => a[i * s + c] * (1 - k) + a[j * s + c] * k, hip = who.node[0], tall = who.top / 1.6;
  hip.position.set(o * mix(clip.x, 1, 0) * tall, who.hipY, 0);
  who.vrm.humanoid.update(); who.vrm.scene.updateMatrixWorld(true);
  let min = 9; for (const [n, b] of who.low) { const y = b.getWorldPosition(v).y - (n === 'hips' ? 0.1 : /LowerLeg/.test(n) ? 0.03 : 0); if (y < min) min = y; }
  const up = mix(clip.up, 1, 0) * tall; hip.position.y += who.rest - min + up;
  const e = who.vrm.expressionManager;
  if (e) {
    const open = s => Math.min(1, Math.max(0, (s - 0.35) * 2.2));
    const joy = Math.min(0.7, Math.max(0, (mix(clip.face, 5, 3) + mix(clip.face, 5, 4)) / 2 - 0.25) * 1.4);
    e.setValue('blinkLeft', open(mix(clip.face, 5, 0)) * (1 - joy)); e.setValue('blinkRight', open(mix(clip.face, 5, 1)) * (1 - joy));
    e.setValue('aa', Math.min(0.9, Math.max(0, mix(clip.face, 5, 2) - 0.04) * 1.8)); e.setValue('happy', joy * 0.6);
  }
  who.vrm.update(dt);
  hip.getWorldPosition(v); const hx = v.x; shade[0].position.x = hx; shade[0].position.z = v.z;
  ['leftFoot', 'rightFoot'].forEach((n, m) => { who.vrm.humanoid.getRawBoneNode(n).getWorldPosition(v); const s = shade[m + 1]; s.position.x = v.x; s.position.z = v.z + 0.04; s.material.opacity = Math.max(0.1, 1 - (v.y - 0.08) * 3); });
  follow = hx;
}

/* ---------- 보는 곳 ---------- */
let follow = 0, zoom = 1, snap = true;
const cam = { yaw: 0, pitch: 0.04, dist: 5, x: 0 }, goal = { yaw: 0, pitch: 0.04 };
function look(dt) {
  const h = who.top + 0.5, w = 1.5, dist = Math.max(h / (2 * tan), w / (2 * tan * camera.aspect)) / zoom + 0.2;
  const s = snap ? 1 : 1 - Math.exp(-dt * 6), r = snap ? 1 : 1 - Math.exp(-dt * 12);
  cam.yaw += (goal.yaw - cam.yaw) * r; cam.pitch += (goal.pitch - cam.pitch) * r; cam.dist += (dist - cam.dist) * s; cam.x += (follow * 0.7 - cam.x) * (snap ? 1 : 1 - Math.exp(-dt * 2.5)); snap = false;
  const y = who.top * (zoom > 1 ? 0.5 + 0.25 * Math.min(1, zoom - 1) : 0.5), c = Math.cos(cam.pitch);
  camera.position.set(cam.x + Math.sin(cam.yaw) * c * cam.dist, Math.max(0.05, y + Math.sin(cam.pitch) * cam.dist), Math.cos(cam.yaw) * c * cam.dist); camera.lookAt(cam.x, y, 0);
  key.position.copy(camera.position).add(v.set(-1.5, 2.5, 0).applyQuaternion(camera.quaternion)); key.target.position.set(cam.x, y, 0);
  return Math.abs(goal.yaw - cam.yaw) + Math.abs(goal.pitch - cam.pitch) + Math.abs(dist - cam.dist) + Math.abs(follow * 0.7 - cam.x) > 0.003;
}
function bind() {
  const ptr = new Map(); let pinch = 0;
  const turn = (y, p) => { goal.yaw += y; goal.pitch = Math.min(1.3, Math.max(-0.12, goal.pitch + p)); dirty = true; if (Stage.onTurn) Stage.onTurn(); };
  const big = z => { zoom = Math.min(3.5, Math.max(0.7, z)); dirty = true; };
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (ptr.size === 1) turn(-dx * 0.011, dy * 0.007);
    else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) big((zoom * d) / pinch); pinch = d; }
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); big(zoom * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); turn(...k); } });
}

/* ---------- 돌리기 ---------- */
let on = false, raf = 0, prev = 0, last = -1;
const ro = new ResizeObserver(size);
function size() {
  const p = canvas.parentElement; if (!p || !p.clientWidth) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(p.clientWidth, p.clientHeight, false);
  const W = p.clientWidth, H = p.clientHeight, go = Math.min(Stage.push, W * 0.12); camera.aspect = W / H; camera.setViewOffset(W, H, -go, 0, W, H); snap = true; dirty = true;
}
function frame(now) {
  if (!on || !canvas.isConnected) { on = false; raf = 0; return; }
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - prev) / 1000)); prev = now;
  const t = Stage.clock(dt);
  if (t === last && !dirty) return;
  pose(t, Math.abs(t - last) > 0.5 ? 0 : dt); last = t; dirty = look(dt); renderer.render(scene, camera);
}
export const Stage = {
  clock: () => 0, onTurn: null, push: 0,
  /* 왼쪽 위 원본 영상에 캐릭터가 가리지 않게 오른쪽으로 조금 비켜 섭니다. */
  aside(px) { Stage.push = px; if (on) size(); },
  async use(id) { start(); const p = await person(id); if (who !== p) { if (who) scene.remove(who.vrm.scene); who = p; scene.add(p.vrm.scene); if (p.vrm.springBoneManager) p.vrm.springBoneManager.reset(); } last = -1; snap = dirty = true; },
  show(box, c) { clip = c; box.prepend(canvas); ro.disconnect(); ro.observe(box); size(); Stage.view(0); cam.yaw = 0; zoom = 1; last = -1; on = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame); },
  view(y) { const d = Math.atan2(Math.sin(y - goal.yaw), Math.cos(y - goal.yaw)); goal.yaw += d; goal.pitch = 0.04; zoom = 1; dirty = true; },
  hide() { on = false; ro.disconnect(); if (canvas) canvas.remove(); },
  get canvas() { return canvas; }
};
