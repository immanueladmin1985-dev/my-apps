/* 캐릭터 화면: VRM 인물을 불러와 관절 회전을 입히고, 돌려 보기와 키워 보기를 합니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '../vendor/three-vrm/three-vrm.module.min.js';
import { BONES, fit, patch } from './solve.mjs';
import { makeDoll } from './dollview.mjs';
import { open, make } from './model.mjs';
import { TALL, PAD } from './cutout.mjs';

export const CHARS = [
  { id: 'mina', name: '단발머리', file: 'chars/mina.vrm', tint: { Tops_01: '#5b7fa6' } },
  { id: 'jun', name: '후드티', file: 'chars/jun.vrm', tint: { Tops_01: '#6f9486' } }
];
const at = u => new URL('../' + u, import.meta.url).href;
const FOV = 26, tan = Math.tan((FOV * Math.PI) / 360);
const LOW = ['leftToes', 'rightToes', 'leftFoot', 'rightFoot', 'leftLowerLeg', 'rightLowerLeg', 'hips', 'leftHand', 'rightHand', 'leftLowerArm', 'rightLowerArm', 'upperChest', 'chest', 'head'];
/* 뼈에서 살갗까지의 두께(m). 눕거나 엎드릴 때 바닥에 묻히거나 뜨지 않게 합니다. */
const THICK = { hips: 0.1, leftLowerLeg: 0.03, rightLowerLeg: 0.03, leftLowerArm: 0.03, rightLowerArm: 0.03, upperChest: 0.1, chest: 0.1, head: 0.06 };

/* 읽는 점의 번호와 뼈 */
const JOINT = [[0, 'head'], [11, 'leftUpperArm'], [12, 'rightUpperArm'], [13, 'leftLowerArm'], [14, 'rightLowerArm'], [15, 'leftHand'], [16, 'rightHand'], [23, 'leftUpperLeg'], [24, 'rightUpperLeg'], [25, 'leftLowerLeg'], [26, 'rightLowerLeg'], [27, 'leftFoot'], [28, 'rightFoot']];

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
  if (!people.has(id)) people.set(id, (CHARS.some(c => c.id === id) ? build(id) : Stage.source(id).then(d => (d.buf ? fromFile(id, d) : makeDoll(id, d)))).catch(e => { people.delete(id); throw e; }));
  return people.get(id);
}
async function fromFile(id, d) { const m = await open(d.buf); return m.vrm ? vrmPerson(id, m.vrm, {}) : make(id, m, d); }
async function build(id) {
  const info = CHARS.find(c => c.id === id) || CHARS[0], l = new GLTFLoader();
  l.register(p => new VRMLoaderPlugin(p));
  const r = await fetch(at(info.file)); if (!r.ok) throw new Error(info.file + ' ' + r.status);
  const vrm = (await l.parseAsync(await r.arrayBuffer(), '')).userData.vrm;
  VRMUtils.rotateVRM0(vrm); return vrmPerson(id, vrm, info.tint);
}
function vrmPerson(id, vrm, tint) {
  vrm.scene.traverse(o => {
    if (!o.isMesh) return; o.frustumCulled = false;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const [k, c] of Object.entries(tint)) if ((m.name || '').includes(k) && !/Outline/.test(m.name)) { m.color.set(c); if (m.shadeColorFactor) m.shadeColorFactor.set(c).multiplyScalar(0.72); }
  });
  const h = vrm.humanoid, box = new THREE.Vector3(), old = vrm.meta.metaVersion === '0' ? -1 : 1;
  vrm.scene.updateMatrixWorld(true);
  const low = LOW.map(n => [n, h.getRawBoneNode(n)]).filter(x => x[1]);
  const rest = Math.min(...low.map(x => x[1].getWorldPosition(box).y)), top = h.getRawBoneNode('head').getWorldPosition(box).y + 0.24;
  const far = (a, b) => h.getRawBoneNode(a).getWorldPosition(new THREE.Vector3()).distanceTo(h.getRawBoneNode(b).getWorldPosition(box)), arm = [far('leftUpperArm', 'rightUpperArm') / 2, far('leftUpperArm', 'leftLowerArm'), far('leftLowerArm', 'leftHand')];
  const node = BONES.map(b => h.getNormalizedBoneNode(b)), hip = node[0], hipY = hip.position.y, tall = top / 1.6, e = vrm.expressionManager;
  return {
    id, root: vrm.scene, top, arm, tall, node: { hips: hip, neck: h.getRawBoneNode('neck') || h.getRawBoneNode('head'), ...Object.fromEntries(JOINT.map(([, b]) => [b, h.getRawBoneNode(b)])) },
    pose(clip, i, j, k) {
      const B = BONES.length, mix = (a, s, c) => a[i * s + c] * (1 - k) + a[j * s + c] * k;
      node.forEach((b, m) => { if (!b) return; qa.fromArray(clip.q, (i * B + m) * 4).slerp(qb.fromArray(clip.q, (j * B + m) * 4), k); b.quaternion.set(old * qa.x, qa.y, old * qa.z, qa.w); });
      hip.position.set(old * mix(clip.x, 1, 0) * tall, hipY, 0); h.update(); vrm.scene.updateMatrixWorld(true);
      let min = 9; for (const [n, b] of low) { const y = b.getWorldPosition(v).y - (THICK[n] || 0); if (y < min) min = y; }
      hip.position.y += rest - min + mix(clip.up, 1, 0) * tall;
      if (!e) return; const F = Math.round(clip.face.length / clip.n);
      const open = s => Math.min(1, Math.max(0, (s - 0.35) * 2.2)), joy = Math.min(0.7, Math.max(0, (mix(clip.face, F, 3) + mix(clip.face, F, 4)) / 2 - 0.25) * 1.4);
      e.setValue('blinkLeft', open(mix(clip.face, F, 0)) * (1 - joy)); e.setValue('blinkRight', open(mix(clip.face, F, 1)) * (1 - joy));
      e.setValue('aa', Math.min(0.9, Math.max(0, mix(clip.face, F, 2) - 0.04) * 1.8)); e.setValue('happy', joy * 0.6);
    },
    update(dt) { vrm.update(dt); }, wake() { if (vrm.springBoneManager) vrm.springBoneManager.reset(); }, free() { VRMUtils.deepDispose(vrm.scene); }
  };
}

/* ---------- 자세 ---------- */
let who = null, clip = null, dirty = true, worn = {};
/* 지금 인물의 팔 길이에 맞춘 동작. 동작이나 인물이 바뀔 때만 다시 셈합니다. */
const wear = () => { if (worn.clip !== clip || worn.who !== who) { const plain = fit(clip, who.arm); worn = { clip, who, plain, made: patch(plain, clip.fix) }; } return worn.made; };
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v = new THREE.Vector3();
function pose(t, dt) {
  const f = Math.max(0, Math.min(clip.n - 1, t * clip.fps)), i = Math.floor(f), j = Math.min(clip.n - 1, i + 1);
  who.pose(wear(), i, j, f - i); who.update(dt);
  who.node.hips.getWorldPosition(v); const hx = v.x; shade[0].position.x = hx; shade[0].position.z = v.z;
  ['leftFoot', 'rightFoot'].forEach((n, m) => { who.node[n].getWorldPosition(v); const s = shade[m + 1]; s.position.x = v.x; s.position.z = v.z + 0.04; s.material.opacity = Math.max(0.1, 1 - (v.y - 0.08) * 3); });
  follow = hx;
}

/* ---------- 보는 곳 ---------- */
let follow = 0, zoom = 1, snap = true, pan = [0, 0];
const cam = { yaw: 0, pitch: 0.04, dist: 5, x: 0 }, goal = { yaw: 0, pitch: 0.04 };
function look(dt) {
  const h = who.top + 0.5, w = Stage.tight ? 1.25 : 1.5, dist = Math.max(h / (2 * tan), w / (2 * tan * camera.aspect)) / zoom + 0.2;
  const s = snap ? 1 : 1 - Math.exp(-dt * 6), r = snap ? 1 : 1 - Math.exp(-dt * 12);
  cam.yaw += (goal.yaw - cam.yaw) * r; cam.pitch += (goal.pitch - cam.pitch) * r; cam.dist += (dist - cam.dist) * s; if (!Stage.steady) cam.x += (follow * 0.7 - cam.x) * (snap ? 1 : 1 - Math.exp(-dt * 2.5)); snap = false;
  const y = who.top * (zoom > 1 ? 0.5 + 0.25 * Math.min(1, zoom - 1) : 0.5), c = Math.cos(cam.pitch);
  camera.position.set(cam.x + Math.sin(cam.yaw) * c * cam.dist, Math.max(0.05, y + Math.sin(cam.pitch) * cam.dist), Math.cos(cam.yaw) * c * cam.dist); camera.lookAt(cam.x, y, 0); if (pan[0] || pan[1]) { camera.translateX(pan[0]); camera.translateY(pan[1]); }
  key.position.copy(camera.position).add(v.set(-1.5, 2.5, 0).applyQuaternion(camera.quaternion)); key.target.position.set(cam.x, y, 0);
  return Math.abs(goal.yaw - cam.yaw) + Math.abs(goal.pitch - cam.pitch) + Math.abs(dist - cam.dist) + (Stage.steady ? 0 : Math.abs(follow * 0.7 - cam.x)) > 0.003;
}
function bind() {
  const ptr = new Map(); let pinch = 0;
  const turn = (y, p) => { goal.yaw += y; goal.pitch = Math.min(1.3, Math.max(-0.12, goal.pitch + p)); dirty = true; if (Stage.onTurn) Stage.onTurn(); };
  const big = z => { zoom = Math.min(3.5, Math.max(0.7, z)); dirty = true; };
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch (x) {} ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    /* 직접 고칠 때는 두 손가락(PC 는 오른쪽 단추)으로 화면을 옮길 수 있습니다. */
    const slide = k => { if (!Stage.tight) return; const s = (2 * tan * cam.dist) / canvas.clientHeight * k, on = (v, a) => Math.max(-1, Math.min(1, v + a)); pan = [on(pan[0], -dx * s), on(pan[1], dy * s)]; dirty = true; };
    if (ptr.size === 1 && e.buttons & 2) slide(1); else if (ptr.size === 1) turn(-dx * 0.011, dy * 0.007);
    else { slide(0.5); const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) big((zoom * d) / pinch); pinch = d; }
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; });
  canvas.addEventListener('contextmenu', e => { if (Stage.tight) e.preventDefault(); });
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
  raf = requestAnimationFrame(frame); if (!who) return;
  const dt = Math.min(0.1, Math.max(0, (now - prev) / 1000)); prev = now;
  const t = Stage.clock(dt);
  if (t === last && !dirty) return;
  const jump = Math.abs(t - last) > 0.5; pose(t, jump ? 0 : dt); if (jump && who.wake) who.wake(); last = t; dirty = look(dt); if (who.seen && who.seen(camera, jump ? 0 : dt)) dirty = true; renderer.render(scene, camera); if (Stage.after) Stage.after();
}
export const Stage = {
  /* 직접 만든 캐릭터의 자료를 돌려주는 함수(app.mjs 가 정합니다) */
  source: async () => { throw new Error('no character'); },
  /* 고치거나 지운 캐릭터를 화면에서 뺍니다. */
  drop(id) { const p = people.get(id); people.delete(id); if (p) p.then(x => { if (who === x) { scene.remove(x.root); who = null; } x.free(); }).catch(() => {}); },
  clock: () => 0, onTurn: null, push: 0,
  /* 왼쪽 위 원본 영상에 캐릭터가 가리지 않게 오른쪽으로 조금 비켜 섭니다. */
  aside(px) { Stage.push = px; if (on) size(); },
  async use(id) { start(); const p = await person(id); if (who !== p) { if (who) scene.remove(who.root); who = p; scene.add(p.root); if (p.wake) p.wake(); } last = -1; snap = dirty = true; },
  show(box, c) { clip = c; box.prepend(canvas); ro.disconnect(); ro.observe(box); size(); Stage.view(0); cam.yaw = 0; zoom = 1; pan = [0, 0]; last = -1; on = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame); },
  /* 보는 각도는 그대로 두고 동작만 바꿉니다. */
  motion(c) { clip = c; last = -1; dirty = true; },
  /* 직접 고치기에서 씁니다. plain: 고치기 전, made: 고친 뒤의 동작 */
  get yaw() { return goal.yaw; }, after: null, tight: false, steady: false, get who() { return who; }, get camera() { return camera; }, get made() { return wear(); }, get plain() { wear(); return worn.plain; },
  refit(fix, root) { wear(); clip.fix = fix; worn.made = patch(worn.plain, fix, root); dirty = true; }, still(t) { pose(t, 0); }, touch() { dirty = true; },
  view(y) { const d = Math.atan2(Math.sin(y - goal.yaw), Math.cos(y - goal.yaw)); goal.yaw += d; goal.pitch = 0.04; zoom = 1; pan = [0, 0]; dirty = true; },
  /* 3D 모양을 앞에서 똑바로 본 그림. 관절 점을 찍는 데 씁니다. */
  photo(obj) {
    start(); const b = new THREE.Box3().setFromObject(obj), k = 1.6 / TALL, hw = Math.min(1.6, Math.max(Math.abs(b.min.x), b.max.x)), w = Math.round((hw * 2) / k) + PAD * 2, h = TALL + PAD * 2;
    const s = new THREE.Scene(), c = new THREE.OrthographicCamera((-w / 2) * k, (w / 2) * k, 1.6 + PAD * k, -PAD * k, 0.1, 20), l = new THREE.DirectionalLight(0xffffff, 1.7); s.add(new THREE.HemisphereLight(0xffffff, 0xd9d4cc, 1.5), l, l.target, obj); c.position.set(0, 0, 10); l.position.set(-1.5, 3, 10);
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.render(s, c); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d', { willReadFrequently: true }).drawImage(canvas, 0, 0); s.remove(obj); if (on) size(); return o;
  },
  /* 지금 인물의 얼굴 둘레 작은 그림 */
  face(px) {
    const r = who.top * 0.24, y = who.top - r * 0.95, c = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 20); pose(0, 0); c.position.set(follow, y, 8); shade.forEach(x => { x.visible = false; });
    renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.render(scene, c); const o = document.createElement('canvas'); o.width = o.height = px; o.getContext('2d').drawImage(canvas, 0, 0); shade.forEach(x => { x.visible = true; }); size(); return o.toDataURL('image/png');
  },
  /* 영상으로 만들기: 지금 보는 각도 그대로, 한 장면씩 그려 줍니다. */
  film(w, h, shadow, push) {
    on = false; renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.setViewOffset(w, h, -w * (push || 0), 0, w, h); snap = true; shade.forEach(x => { x.visible = shadow; });
    return { draw(t, dt) { pose(t, dt); look(dt); if (who.seen) who.seen(camera, dt); renderer.render(scene, camera); return canvas; }, end() { shade.forEach(x => { x.visible = true; }); } };
  },
  /* 영상 위에 겹쳐 놓을 멈춘 모습(먼저 use 로 인물을 부릅니다): 배경 없는 그림과 그 속의 엉덩이, 관절, 몸의 자리. rest 면 머리카락의 흔들림을 가라앉힙니다. */
  figure(c, rest) {
    const S = 720, R = 1.2, k = S / (R * 2), was = clip, o = document.createElement('canvas'); on = false; clip = c; who.pose(c, 0, 0, 0); if (rest && who.wake) who.wake(); for (let i = 0; i < (rest ? 6 : 1); i++) who.update(0.05);
    const a = who.node.leftUpperLeg.getWorldPosition(new THREE.Vector3()).add(who.node.rightUpperLeg.getWorldPosition(v)).multiplyScalar(0.5), cam2 = new THREE.OrthographicCamera(-R, R, R, -R, 0.1, 20); cam2.position.set(a.x, a.y, a.z + 10);
    key.position.set(a.x - 1.5, a.y + 3, a.z + 8); key.target.position.copy(a); shade.forEach(x => { x.visible = false; });
    renderer.setPixelRatio(1); renderer.setSize(S, S, false); renderer.render(scene, cam2); o.width = o.height = S; o.getContext('2d').drawImage(canvas, 0, 0); shade.forEach(x => { x.visible = true; }); clip = was; last = -1; snap = dirty = true;
    const joints = Object.fromEntries(JOINT.map(([j, b]) => { who.node[b].getWorldPosition(v); return [j, [S / 2 + (v.x - a.x) * k, S / 2 - (v.y - a.y) * k]]; })), X = Object.values(joints).map(q => q[0]), Y = Object.values(joints).map(q => q[1]), m = 0.22 * k;
    return { img: o, joints, at: [S / 2, S / 2], box: [Math.min(...X) - m, Math.min(...Y) - m, Math.max(...X) + m, Math.max(...Y) + m] };
  },
  /* 지금 화면에서 관절이 있는 곳(픽셀) */
  joints(W, H) { return Object.fromEntries(JOINT.map(([k, b]) => { who.node[b].getWorldPosition(v).project(camera); return [k, [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]]; })); },
  resume() { on = true; last = -1; dirty = snap = true; prev = performance.now(); size(); if (!raf) raf = requestAnimationFrame(frame); },
  hide() { on = false; ro.disconnect(); if (canvas) canvas.remove(); },
  /* 체형: shape.mjs 의 값. bust 는 가슴을 찾은 그림인지, form 은 체형을 바꿀 수 있는 캐릭터인지 */
  shape(o) { if (who && who.shape) who.shape(o); dirty = true; }, get bust() { return !!(who && who.bust); }, get flat() { return !!(who && who.flat); }, get form() { return !!(who && who.form); },
  get canvas() { return canvas; }, get moving() { return !!(who && who.moving); }
};
