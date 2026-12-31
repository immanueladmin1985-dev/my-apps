/* 수어 아바타 화면. js/video.js 의 영상 칸에서 "아바타"를 처음 누를 때만 불러옵니다.
   미리 계산해 둔 관절 회전(motions/)을 인물(mina.glb)에 입혀 재생하는 일만 합니다.
   3D 화면은 하나만 만들어 두고, 쓰는 영상 칸으로 옮겨 붙입니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { toon, teeth } from './toon.js';

const DIR = new URL('./', import.meta.url).href;
const TOP = { mina: 1.24 }; // 머리 위 여백을 맞추는 높이
const REST = 0.6; // 한 번 끝나고 쉬는 시간(초)

const canvas = document.createElement('canvas');
canvas.className = 'pl-cv'; canvas.tabIndex = 0; canvas.setAttribute('role', 'img');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0xc9c4bd, 1.6));
const key = new THREE.DirectionalLight(0xfff6ec, 2.05); scene.add(key, key.target);
const camera = new THREE.PerspectiveCamera(27, 1.5, 0.1, 40);

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();

/* ---------- 불러오기 ---------- */
const loader = new GLTFLoader();
/* 그림을 <img> 로 읽어, blob 주소 fetch 를 막는 곳에서도 옷과 얼굴 그림이 나오게 합니다. */
loader.register(parser => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'img-textures' }; });
const get = async (u, how) => { const r = await fetch(DIR + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r[how](); };
const unpack = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const keep = (map, k, make) => { if (!map.has(k)) map.set(k, make().catch(e => { map.delete(k); throw e; })); return map.get(k); };
const people = new Map(), motions = new Map();
/* 그림으로 만든 인물(추리 게임의 증인)은 따로 불러옵니다. 동작은 단발머리의 것을 옮겨 씁니다. */
const CASTS = 'cast:';
const loadPerson = id => keep(people, id, async () => {
  if (id.startsWith(CASTS)) return (await import('./cast/cast.mjs')).castPerson(id.slice(CASTS.length));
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
    if (o.morphTargetDictionary) { teeth(o, THREE); morph.push(o); }
    if (o.material.map) o.material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  });
  return { id, fps: meta.fps, root, node, morph, bones: meta.bones.map(n => node[n]) };
});
const loadMotion = (id, file) => keep(motions, id + '/' + file, async () => {
  const mine = View.mine && await View.mine(id, file).catch(() => null); if (mine) return mine; // 이 기기에서 고친 수어(마스터 모드)
  const w = await get(`motions/${id}/${file}.json`, 'json');
  w.q = new Int16Array(unpack(w.q).buffer); w.fx = unpack(w.fx);
  return w;
});

/* ---------- 낱말 여러 개를 한 문장으로 잇기 ----------
   낱말마다 팔을 내렸다가 다시 올리지 않고, 앞 낱말의 마지막 자세에서 다음 낱말의 첫 자세로 바로 넘어가게 새 동작 하나로 묶습니다.
   ab[0] 은 첫 자세에 닿는 장면, ab[1] 은 마지막 자세를 보여 준 장면입니다. */
const DIP = 0.3; // 같은 글자가 잇달아 나올 때 손을 내리는 깊이
const JOINTS = ['L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand'];
const ease = u => u * u * u * (10 - 15 * u + 6 * u * u);
const quat = (out, w, i) => out.set(w.q[i], w.q[i + 1], w.q[i + 2], w.q[i + 3]).normalize();
/* 뼈 회전 한 벌(배열)을 인물에 입히고 두 손의 자리를 잽니다. */
const put = (p, a, i, pos) => { p.bones.forEach((b, n) => b.quaternion.set(a[i + n * 4], a[i + n * 4 + 1], a[i + n * 4 + 2], a[i + n * 4 + 3]).normalize()); p.root.position.fromArray(pos); p.root.updateMatrixWorld(true); };
const hands = p => ['R', 'L'].map(s => p.node[s + '_Finger2'].getWorldPosition(new THREE.Vector3()));
const wq = new THREE.Quaternion(), rq = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
/* 위팔을 어깨에서 돌려 손을 move 만큼 옮깁니다. */
function swing(p, side, move) {
  const arm = p.node[side + '_UpperArm'];
  arm.getWorldPosition(va); p.node[side + '_Finger2'].getWorldPosition(vb).sub(va);
  vc.copy(vb).add(move).setLength(vb.length());
  rq.setFromUnitVectors(vb.normalize(), vc.normalize());
  arm.parent.getWorldQuaternion(wq);
  arm.quaternion.premultiply(wq.clone().invert().multiply(rq).multiply(wq)).normalize();
  p.root.updateMatrixWorld(true);
}
/* hold 에 든 낱말(차례 번호)은 끝 자세로 잠깐 머문 뒤 다음으로 넘어갑니다. 여러 말을 이어 할 때 말과 말 사이를 띄웁니다.
   hold 가 { stay: 장면 수 } 이면 지문자로 봅니다. 글자마다 그만큼 멈춰 손 모양을 읽을 수 있게 하고, 같은 글자가 잇달아 나오면(학교의 ㄱㄱ) 손을 살짝 내렸다가 다시 듭니다. */
function stitch(p, ws, hold) {
  const stay = hold && !Array.isArray(hold) ? hold.stay : 0;
  const B = p.bones.length * 4, names = [...new Set(ws.flatMap(w => w.fxNames))], q = [], pos = [], fx = [], at = [0];
  const jt = JOINTS.map(n => p.bones.indexOf(p.node[n]) * 4);
  const ab = ws.map(w => { const a = w.ab || [Math.min(18, w.frames >> 2), Math.max(w.frames - 26, w.frames >> 1)]; return [Math.min(a[0], a[1]), a[1]]; });
  const val = (w, f, n) => { const k = w.fxNames.indexOf(n); return k < 0 ? 0 : w.fx[f * w.fxNames.length + k]; };
  ws.forEach((w, n) => {
    const from = n ? ab[n][0] : 0, to = n < ws.length - 1 ? ab[n][1] : w.frames - 1;
    if (n) {
      const v = ws[n - 1], e = ab[n - 1][1];
      /* 팔이 멀리 돌아갈수록 넘어가는 시간을 길게 잡습니다. */
      const far = Math.max(...jt.map(j => quat(qa, v, e * B + j).angleTo(quat(qb, w, from * B + j)))) * 180 / Math.PI;
      put(p, v.q, e * B, [0, 1, 2].map(i => v.p0[i] + v.p[e * 3 + i])); const A = hands(p);
      put(p, w.q, from * B, [0, 1, 2].map(i => w.p0[i] + w.p[from * 3 + i])); const Z = hands(p);
      const go = Math.max(A[0].distanceTo(Z[0]), A[1].distanceTo(Z[1]));
      const twice = !!stay && w === v;
      const N = twice ? 18 : Math.round(Math.min(28, Math.max(8, 4 + far * 0.13, 5 + go * 12))), one = new Array(B);
      for (let k = 1; k < N; k++) {
        const u = ease(k / N), f = Math.max(0, from - (N - k) * 0.35), g = Math.min(v.frames - 1, e + k * 0.2);
        /* 장면 사이의 자리도 섞어서 읽습니다. 가까운 장면으로 맞추면 손이 한 칸씩 튀어 떨려 보입니다. */
        const f0 = Math.floor(f), f1 = Math.min(w.frames - 1, f0 + 1), g0 = Math.floor(g), g1 = Math.min(v.frames - 1, g0 + 1), mix = (m, a, b, r) => m(a) * (1 - r) + m(b) * r;
        for (let b = 0; b < B; b += 4) {
          quat(qa, v, g0 * B + b).slerp(quat(qb, v, g1 * B + b), g - g0); quat(qb, w, f0 * B + b).slerp(quat(qc, w, f1 * B + b), f - f0); qa.slerp(qb, u);
          one[b] = qa.x; one[b + 1] = qa.y; one[b + 2] = qa.z; one[b + 3] = qa.w;
        }
        const at3 = [0, 1, 2].map(i => (v.p0[i] + mix(n => v.p[n * 3 + i], g0, g1, g - g0)) * (1 - u) + (w.p0[i] + mix(n => w.p[n * 3 + i], f0, f1, f - f0)) * u);
        /* 관절만 섞으면 손이 가슴이나 얼굴 안쪽으로 돌아갈 수 있어, 앞뒤 자세를 곧게 잇는 길보다 안쪽이면 앞으로 밉니다. 두 손이 겹치면 오른손을 더 앞으로 보냅니다. */
        put(p, one, 0, at3); const bump = Math.sin(Math.PI * u), fix = [0, 0];
        for (let r = 0; r < 3; r++) hands(p).forEach((h, i) => {
          const need = A[i].z + (Z[i].z - A[i].z) * u + 0.07 * bump - h.z;
          if (need > 0.004) { swing(p, 'RL'[i], new THREE.Vector3(0, 0, need)); fix[i] = 1; }
        });
        for (let r = 0; r < 2; r++) {
          const [R, L] = hands(p), gap = R.distanceTo(L), keepOff = Math.min(0.16, A[0].distanceTo(A[1]) * (1 - u) + Z[0].distanceTo(Z[1]) * u);
          if (gap < keepOff - 0.004) { R.sub(L); R.z += 0.03; swing(p, 'R', R.setLength(keepOff - gap)); fix[0] = 1; }
        }
        if (twice) { swing(p, 'R', new THREE.Vector3(0, -DIP * bump, 0)); fix[0] = 1; }
        'RL'.split('').forEach((s, i) => { if (fix[i]) { const b = p.bones.indexOf(p.node[s + '_UpperArm']) * 4, x = p.node[s + '_UpperArm'].quaternion; one[b] = x.x; one[b + 1] = x.y; one[b + 2] = x.z; one[b + 3] = x.w; } });
        for (let i = 0; i < B; i++) q.push(Math.round(one[i] * 32767));
        pos.push(...at3);
        names.forEach(m => fx.push(Math.round(mix(n => val(v, n, m), g0, g1, g - g0) * (1 - u) + mix(n => val(w, n, m), f0, f1, f - f0) * u)));
        if (k === N >> 1) at.push(q.length / B);
      }
    }
    /* 첫 자세에서 바로 빠르게 움직이는 낱말(다시, 닫다)은 이어서 하면 첫 자세가 안 보입니다. 첫 자세에 잠깐 머물렀다가 서서히 움직입니다. */
    let next = from;
    if (n && to - from > 12) {
      const go = [from, from + 7].map(f => { put(p, w.q, f * B, [0, 1, 2].map(i => w.p0[i] + w.p[f * 3 + i])); return hands(p); });
      if (Math.max(go[0][0].distanceTo(go[1][0]), go[0][1].distanceTo(go[1][1])) > 0.28) {
        const D = 7, M = 15;
        for (let k = 1; k < M; k++) {
          const f = from + D * Math.pow(Math.max(0, k - 3) / (M - 3), 1.7), f0 = Math.floor(f), f1 = Math.min(to, f0 + 1), r = f - f0;
          for (let b = 0; b < B; b += 4) { quat(qa, w, f0 * B + b).slerp(quat(qb, w, f1 * B + b), r); q.push(...[qa.x, qa.y, qa.z, qa.w].map(v => Math.round(v * 32767))); }
          for (let i = 0; i < 3; i++) pos.push(w.p0[i] + w.p[f0 * 3 + i] * (1 - r) + w.p[f1 * 3 + i] * r);
          names.forEach(m => fx.push(Math.round(val(w, f0, m) * (1 - r) + val(w, f1, m) * r)));
        }
        next = from + D;
      }
    }
    let held = 0;
    for (let f = next; f <= to; f++) {
      for (let i = 0; i < B; i++) q.push(w.q[f * B + i]);
      for (let i = 0; i < 3; i++) pos.push(w.p0[i] + w.p[f * 3 + i]);
      names.forEach(m => fx.push(val(w, f, m)));
      if (!held && (stay ? f === ab[n][1] : f === to && hold && hold.includes(n))) held = stay || 10;
      if (held > 0) { held--; if (held) f--; }
    }
  });
  return { word: ws.map(w => w.word).join(' '), frames: q.length / B, p0: [0, 0, 0], p: pos, q: Int16Array.from(q), fxNames: names, fx: Uint8Array.from(fx), at };
}

/* ---------- 자세 ---------- */
let who = null, word = null, t = 0, rest = 0, speed = 1, on = false, dirty = true, flip = false;
let quick = false; // 자리만 잴 때는 그림 인물의 몸까지 셈하지 않음
let blinkAt = 1.5, blinkT = -1, step = 0, once = false, till = 0;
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
  return who.after && !quick ? who.after(val, blink, f) : false;
}

/* 이 낱말에서 손이 가장 낮게 내려가는 높이. 그 손까지 화면에 들어오게 잡습니다(팔을 내리고 쉬는 때는 뺌). */
function lowest() {
  if (who.plan) { quick = true; who.plan(word, f => { pose(f, 0); }); quick = false; }
  if (word.low === undefined) {
    quick = true; pose(0, 0); let low = who.level ? who.level(-0.3) : -0.3;
    for (let f = 0; f < word.frames; f += 2) {
      pose(f, 0);
      for (const n of ['R_Finger2', 'L_Finger2', 'R_Finger22', 'L_Finger22']) { const y = who.node[n].getWorldPosition(pa).y; if (y > -1.12) low = Math.min(low, who.level ? who.level(y) : y); }
    }
    word.low = low; quick = false;
  }
  return word.low;
}

/* ---------- 카메라: 한 손가락은 돌리기, 두 손가락은 확대 ---------- */
let near = false, zoom = 1, snap = true, low = -0.7;
let tight = false; // 지문자·지숫자: 한 손을 가슴 앞에서만 움직이므로 몸통까지만 크게 잡음
const CHEST = [1.16, -0.74]; // 위(머리 끝)와 아래(손끝이 가장 낮은 자리)
const cam = { yaw: 0, pitch: 0.03, dist: 6, at: new THREE.Vector3() }, goal = { yaw: 0, pitch: 0.03 };
const tan = Math.tan((27 * Math.PI) / 360);
function aim(dt) {
  const top = who.top || TOP[who.id];
  let w = 2.3, h = Math.max(who.level ? top - who.level(-0.75) : 1.95, top - low + (who.level ? 0.32 : 0.16));
  const up = tight && !who.level ? CHEST[0] : top; if (up !== top) { w = 1.7; h = up - CHEST[1]; }
  want.set(0, up - Math.max(h, w / camera.aspect) / 2, 0.12);
  if (near) {
    if (who.spot) { who.spot('R', pa); who.spot('L', pb); } else { who.node.R_Finger2.getWorldPosition(pa); who.node.L_Finger2.getWorldPosition(pb); }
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
  const dt = Math.min(0.1, Math.max(0, now - prev) / 1000); prev = now;
  if (rest > 0) { rest -= dt; if (rest <= 0) t = 0; }
  else { t += dt * who.fps * speed; if (till && t >= till) { t = till; rest = 1e9; } if (t >= word.frames - 1) { t = word.frames - 1; rest = once ? 1e9 : REST; if (once && View.onStep) View.onStep(word.at.length); } dirty = true; }
  if (once && rest <= 0) { let k = 0; while (k + 1 < word.at.length && t >= word.at[k + 1]) k++; if (k !== step) { step = k; if (View.onStep) View.onStep(k); } }
  blinkAt -= dt; if (blinkAt <= 0) { blinkT = 0; blinkAt = 2.4 + Math.random() * 3; }
  if (blinkT >= 0) { blinkT += dt; dirty = true; if (blinkT > 0.2) blinkT = -1; }
  if (!dirty) return;
  const busy = pose(t, blinkT < 0 ? 0 : Math.sin((blinkT / 0.2) * Math.PI));
  const jump = snap; dirty = aim(dt) || busy; if (who.look && who.look(camera, jump ? 0 : dt)) dirty = true;
  renderer.render(scene, camera);
  if (View.onDraw) View.onDraw(t);
}

let waiting = [];
export const View = {
  onTurn: null, onStep: null, onDraw: null, mine: null, owner: null,
  /* 인물과 동작을 불러온 뒤 box 에 붙여 재생합니다. 그사이 다른 칸이 쓰거나 그만뒀으면 false
     files 가 여럿이면 한 문장으로 이어서 한 번 보여 주고 멈춥니다. 낱말이 넘어갈 때마다 onStep(몇째), 끝나면 onStep(개수)을 부릅니다. */
  async show(box, owner, id, files, label, hold) {
    /* 다른 칸이 쓰고 있었으면 기억해 두었다가, 새 칸(시트 등)이 닫히면 돌려줍니다. */
    if (View.owner && View.owner !== owner) waiting.push(View.owner);
    View.owner = owner; View.onTurn = null; View.onStep = null; View.onDraw = null;
    /* 파일 이름 대신 동작 자체를 줄 수도 있습니다(마스터 모드에서 고치는 중인 동작). */
    const from = id.startsWith(CASTS) ? 'mina' : id, [p, ...ws] = await Promise.all([loadPerson(id), ...[].concat(files).map(f => (typeof f === 'string' ? loadMotion(from, f) : f))]);
    if (View.owner !== owner) return false;
    if (who) scene.remove(who.root);
    who = p; once = ws.length > 1; word = once ? stitch(p, ws, hold) : ws[0]; scene.add(who.root);
    tight = !!(hold && hold.stay);
    canvas.setAttribute('aria-label', label); box.prepend(canvas); ro.disconnect(); ro.observe(box);
    low = lowest(); near = false; View.front(); snap = true; resize(); View.again();
    on = true; prev = performance.now(); if (!raf) raf = requestAnimationFrame(frame);
    return true;
  },
  /* 고치는 중인 동작으로 바꿔 끼웁니다. 보는 각도와 크기는 그대로 둡니다. at 은 멈춰 보여 줄 장면, 없으면 처음부터 재생합니다. */
  put(motion, at) { if (!who || !on) return; word = motion; low = lowest(); once = false; if (at == null) View.again(); else View.seek(at); },
  /* 한 구간만 보여 주고 끝에서 멈춥니다. */
  play(from, to) { t = from; rest = 0; till = to; dirty = true; },
  /* 고친 수어를 저장하거나 지웠을 때 불러 둔 동작을 잊습니다. */
  forget(file) { for (const k of [...motions.keys()]) if (k.endsWith('/' + file)) motions.delete(k); },
  world(side) { return who.node[side + '_Finger2'].getWorldPosition(pa).toArray(); },
  /* 손('R','L')이 화면 칸에서 보이는 자리(픽셀). 거울처럼 볼 때는 쓰는 쪽에서 뒤집습니다. */
  spot(side) { who.node[side + '_Finger2'].getWorldPosition(pa).lerp(who.node[side + '_Hand'].getWorldPosition(pb), 0.35).project(camera); return [(pa.x + 1) / 2 * canvas.clientWidth, (1 - pa.y) / 2 * canvas.clientHeight]; },
  /* 화면에서 px 만큼 끈 거리를, 그 손이 있는 깊이에서 몸 기준 거리(어깨 너비 1)로 바꿉니다. */
  span(side, dx, dy) {
    who.node[side + '_Finger2'].getWorldPosition(pa); const k = 2 * tan * pb.copy(pa).sub(camera.position).dot(camera.getWorldDirection(vc)) / canvas.clientHeight;
    return va.set(dx * k, -dy * k, 0).applyQuaternion(camera.quaternion).toArray();
  },
  again() { t = 0; till = 0; rest = 0; step = 0; dirty = true; if (once && View.onStep) View.onStep(0); },
  front() { View.side(0); },
  /* 옆에서 보기(도). 음수는 인물의 오른쪽, 양수는 인물의 왼쪽에서 봅니다. 거울처럼 볼 때도 화면에서 같은 쪽을 보게 합니다. */
  side(deg) { goal.yaw = (flip ? -1 : 1) * deg * Math.PI / 180; goal.pitch = 0.03; cam.yaw = Math.atan2(Math.sin(cam.yaw), Math.cos(cam.yaw)); zoom = 1; dirty = true; },
  setNear(v, z) { near = v; zoom = z || 1; dirty = true; },
  setSpeed(v) { speed = v; },
  setFlip(v) { flip = v; },
  hide(owner) {
    waiting = waiting.filter(o => o !== owner);
    if (View.owner !== owner) return;
    View.owner = null; View.onTurn = null; View.onStep = null; View.onDraw = null; on = false; ro.disconnect(); canvas.remove();
    const back = waiting.pop(); if (back && back.back) back.back();
  },
  /* 신고에 붙일 화면 찍기(js/shot.js): 지금 자세를 다시 그려 그 자리에서 그림으로 베낍니다. */
  el: canvas,
  shot() { if (!on || !who) return ''; renderer.render(scene, camera); return canvas.toDataURL('image/png'); },
  get length() { return word ? word.frames : 0; },
  get info() { return { t, on, id: who && who.id, word: word && word.word, frames: renderer.info.render.frame }; },
  seek(f) { t = f; till = 0; rest = 1e9; dirty = true; }
};
