/* 영상에서 몸, 손, 얼굴의 점을 읽습니다. 모두 이 기기 안에서 하고, 영상은 밖으로 보내지 않습니다. */
import { Input, BlobSource, ALL_FORMATS, CanvasSink } from '../vendor/mediabunny/mediabunny.min.mjs';

const at = u => new URL('../' + u, import.meta.url).href;
export const FILES = ['vendor/mediapipe/vision_bundle.mjs', 'vendor/mediapipe/wasm/vision_wasm_internal.js', 'vendor/mediapipe/wasm/vision_wasm_internal.wasm', ...[0, 1, 2].map(i => 'vendor/mediapipe/holistic_landmarker.task.part' + i)];
const SIDE = 960;
/* 얼굴에서 쓰는 값: 눈 감기 둘, 입 벌리기, 웃기 둘 */
/* 묶음은 평균을 씁니다. 앞의 다섯은 순서를 바꾸지 않습니다(이미 저장된 동작). */
const FACE = ['eyeBlinkLeft', 'eyeBlinkRight', 'jawOpen', 'mouthSmileLeft', 'mouthSmileRight', 'browInnerUp', ['browDownLeft', 'browDownRight'], ['mouthFrownLeft', 'mouthFrownRight'], ['eyeWideLeft', 'eyeWideRight']];

let kit = null;
/* 화면 밖을 대신 그려 줄 때 쓰는 값: 사람이 자리를 잡아 주었으므로, 잘 안 보여도 놓지 않고 따라갑니다. */
const HOLD = { minPoseDetectionConfidence: 0.3, minPosePresenceConfidence: 0 };
async function makeReader(still, more) {
  if (!kit) kit = import('../vendor/mediapipe/vision_bundle.mjs').catch(e => { kit = null; throw e; });
  const V = await kit;
  const fs = { wasmLoaderPath: at(FILES[1]), wasmBinaryPath: at(FILES[2]) };
  /* 모델 파일은 끊겨도 이어 받기 쉽게 셋으로 나눠 두었습니다. */
  const part = await Promise.all(FILES.slice(3).map(async u => { const r = await fetch(at(u)); if (!r.ok) throw new Error('fetch ' + r.status); return new Uint8Array(await r.arrayBuffer()); }));
  const model = new Uint8Array(part.reduce((n, a) => n + a.length, 0)); part.reduce((n, a) => { model.set(a, n); return n + a.length; }, 0);
  return V.HolisticLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: model, delegate: 'CPU' }, runningMode: still ? 'IMAGE' : 'VIDEO', outputFaceBlendshapes: !still, outputPoseSegmentationMasks: true, ...more });
}
/* 사진 한 장에서 몸의 점과 사람 자리(0~1)를 읽습니다. 다 쓰면 close() 를 부릅니다. */
export async function stillReader() {
  /* 앞 사진의 사람 자리가 다음 사진에 섞이지 않게, 사진마다 새로 만듭니다. */
  return {
    async see(canvas) {
      /* 너비가 4의 배수가 아니면 사람 자리를 읽다가 멈춥니다. */
      if (canvas.width % 4 || canvas.height % 4 || Math.max(canvas.width, canvas.height) > 1024) {
        const k = Math.min(1, 1024 / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas'); c.width = Math.max(4, Math.round((canvas.width * k) / 4) * 4); c.height = Math.max(4, Math.round((canvas.height * k) / 4) * 4);
        c.getContext('2d', { willReadFrequently: true }).drawImage(canvas, 0, 0, c.width, c.height); canvas = c;
      }
      const lm = await makeReader(true);
      try {
        const r = lm.detect(canvas), m = r.poseSegmentationMasks && r.poseSegmentationMasks[0];
        return { p: pts(r.poseLandmarks && r.poseLandmarks[0], 4), w: pts(r.poseWorldLandmarks && r.poseWorldLandmarks[0], 4), mask: m ? { w: m.width, h: m.height, a: Float32Array.from(m.getAsFloat32Array()) } : null };
      } finally { try { lm.close(); } catch (e) {} }
    }
  };
}

const evt = (el, name, ms) => new Promise((ok, no) => {
  const end = f => v => { clearTimeout(t); el.removeEventListener(name, a); el.removeEventListener('error', b); f(v); };
  const a = end(ok), b = end(() => no(new Error('video ' + name)));
  const t = setTimeout(b, ms); el.addEventListener(name, a); el.addEventListener('error', b);
});

/* 정한 시각의 장면을 차례로 꺼냅니다. 바로 풀 수 없는 영상은 <video>로 하나씩 찾아갑니다. */
export async function* pictures(blob, times) {
  let done = 0, input = null;
  try {
    if (typeof VideoDecoder === 'undefined') throw new Error('no VideoDecoder');
    input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
    const tr = await input.getPrimaryVideoTrack();
    if (!tr || !(await tr.canDecode())) throw new Error('cannot decode');
    const w = tr.displayWidth, h = tr.displayHeight, s = Math.min(1, SIDE / Math.max(w, h));
    const sink = new CanvasSink(tr, { width: Math.max(4, Math.round((w * s) / 4) * 4), height: Math.max(4, Math.round((h * s) / 4) * 4), fit: 'fill', poolSize: 2 });
    const t0 = await tr.getFirstTimestamp();
    let last = null;
    for await (const r of sink.canvasesAtTimestamps(times.map(t => Math.max(t, t0)))) { last = (r && r.canvas) || last; yield last; done++; }
    if (done >= times.length) return;
  } catch (e) { console.warn('영상 읽기: 다른 방법으로', e); } finally { try { if (input) input.dispose(); } catch (e) {} }
  const v = document.createElement('video'), url = URL.createObjectURL(blob);
  try {
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    if (v.readyState < 2) await evt(v, 'loadeddata', 20000);
    const s = Math.min(1, SIDE / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
    c.width = Math.max(4, Math.round((v.videoWidth * s) / 4) * 4); c.height = Math.max(4, Math.round((v.videoHeight * s) / 4) * 4);
    const g = c.getContext('2d', { willReadFrequently: true });
    for (; done < times.length; done++) {
      const t = Math.min(times[done], Math.max(0, v.duration - 0.05));
      if (Math.abs(v.currentTime - t) > 0.001) { const w = evt(v, 'seeked', 10000); v.currentTime = t; await w; }
      g.drawImage(v, 0, 0, c.width, c.height); yield c;
    }
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}

/* 얼굴 자리 다섯 곳(코, 두 눈, 입 양끝)의 색. 뒤돌면 얼굴빛 대신 머리카락이나 모자의 색이 됩니다. */
export function tints(c, p) {
  const g = c.getContext('2d', { willReadFrequently: true });
  return [0, 2, 5, 9, 10].map(k => { const x = Math.round(p[k][0] * c.width) - 1, y = Math.round(p[k][1] * c.height) - 1; if (x < 0 || y < 0 || x > c.width - 3 || y > c.height - 3) return null; const d = g.getImageData(x, y, 3, 3).data, s = [0, 0, 0]; for (let i = 0; i < 36; i += 4) for (let e = 0; e < 3; e++) s[e] += d[i + e] / 9; return s.map(Math.round); });
}
/* 몸의 테두리: 어깨에서 무릎까지 스물네 줄에서, 몸 가운데 줄로부터 왼쪽과 오른쪽 끝까지의 거리(몸통 길이 대비) */
export const ROWS = 24;
export function edge(m, p, aspect) {
  const a = m.getAsFloat32Array(), w = m.width, h = m.height, at = k => [p[k][0] * w, p[k][1] * h], mid = (i, j) => { const a = at(i), b = at(j); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }, S = mid(11, 12), H = mid(23, 24), K = mid(25, 26), T = Math.hypot(H[0] - S[0], H[1] - S[1]); if (T < 12) return null;
  const n = [-(H[1] - S[1]) / T, (H[0] - S[0]) / T], out = [], see = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < w && y < h && a[y * w + x] > 0.5; }, step = Math.max(1, T / 70);
  for (let r = 0; r < ROWS; r++) { const t = r / (ROWS / 2 - 1), A = t <= 1 ? S : H, B = t <= 1 ? H : K, u = t <= 1 ? t : ((r - ROWS / 2 + 1) / (ROWS / 2)), c = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
    for (const g of [-1, 1]) { let far = 0, gap = 0; for (let d = 0; d < T * 1.1; d += step) { if (see(c[0] + n[0] * d * g, c[1] + n[1] * d * g)) { far = d; gap = 0; } else if ((gap += step) > (t <= 1 ? T * 0.04 : T * 0.12)) break; } out.push(Math.round((far / T) * 1000) / 1000); } }
  return out;
}
/* 골반 둘레의 점: 허리, 골반 양쪽, 엉덩이 바깥 양쪽 (화면 자리 0~1). m 은 edge 의 값, mem 은 앞 장면의 폭.
   팔이 옆에 붙었거나 옆모습이거나 테두리가 없으면 앞 장면의 폭으로 어림하고 sure 를 false 로 둡니다. */
export function girdle(p, m, aspect, mem = {}) {
  if (!p || Math.min(p[23][3], p[24][3]) < 0.3) return null;
  const at = j => [p[j][0] * aspect, p[j][1]], mid = (a, b) => [(at(a)[0] + at(b)[0]) / 2, (at(a)[1] + at(b)[1]) / 2], S = mid(11, 12), H = mid(23, 24), T = Math.hypot(H[0] - S[0], H[1] - S[1]); if (T < 0.02) return null;
  const n = [(H[1] - S[1]) / T, -(H[0] - S[0]) / T], a = at(23), b = at(24), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1e-6; let u = [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; if (u[0] * n[0] + u[1] * n[1] < 0) u = [-u[0], -u[1]];
  /* 옆모습에서는 두 골반 점이 겹쳐 줄의 기울기를 믿을 수 없으므로 몸통에 직각으로 둡니다. */
  const front = Math.abs(at(11)[0] - at(12)[0]) / T > 0.4; if (!front || u[0] * n[0] + u[1] * n[1] < 0.5) u = n;
  const half = (l / T) / 2, near = (lo, hi, wide) => [13, 14, 15, 16].some(j => { const q = at(j), dx = q[0] - H[0], dy = q[1] - H[1], v = -(dx * n[1] - dy * n[0]) / T, h = Math.abs(dx * n[0] + dy * n[1]) / T; return p[j][3] > 0.3 && v > lo && v < hi && h > 0.22 && h < wide; }), med = v => v.sort((x, y) => x - y)[v.length >> 1], keep = (k, v, ok) => (mem[k] = ok && v != null ? (mem[k] == null ? v : mem[k] + (v - mem[k]) * 0.6) : mem[k] ?? null);
  const clear = !!m && !near(-0.35, 0.4, 0.9), trim = !!m && front && !near(-0.6, 0, 0.75), side = e => med((front ? [10, 11, 12, 13, 14] : [9, 10, 11]).map(j => m[j * 2 + e]));
  const R = keep('r', m && side(0), clear) ?? half * 1.9, L = keep('l', m && side(1), clear) ?? half * 1.9; let w = 7; if (m) for (let j = 6; j < 10; j++) if (m[j * 2] + m[j * 2 + 1] < m[w * 2] + m[w * 2 + 1]) w = j;
  const c = keep('c', m && (m[w * 2] - m[w * 2 + 1]) / 2, trim) ?? 0, out = q => [q[0] / aspect, q[1]], go = (e, k) => [H[0] + e[0] * k * T, H[1] + e[1] * k * T];
  return { waist: out([S[0] + ((H[0] - S[0]) * w) / 11 + n[0] * c * T, S[1] + ((H[1] - S[1]) * w) / 11 + n[1] * c * T]), hips: [p[23].slice(0, 2), p[24].slice(0, 2)], rims: [out(go(u, Math.max(half * 1.15, R))), out(go(u, -Math.max(half * 1.15, L)))], mid: out(H), sure: clear && front, trim, size: T };
}
const pts = (a, d) => (a && a.length ? a.map(p => [p.x, p.y, p.z, p.visibility == null ? 1 : p.visibility].slice(0, d)) : null);

/* 화면이 다른 장면으로 바뀌었는지 봅니다. 사람이 빨리 움직여도 그림 전체와 색이 한꺼번에 바뀌지는 않습니다. */
export function watcher() {
  const c = document.createElement('canvas'); c.width = 32; c.height = 18; const g = c.getContext('2d', { willReadFrequently: true }); let old = null, usual = [];
  return pic => {
    g.drawImage(pic, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data, now = { d: Uint8ClampedArray.from(d), h: new Float32Array(64) };
    for (let i = 0; i < d.length; i += 4) now.h[(d[i] >> 6) * 16 + (d[i + 1] >> 6) * 4 + (d[i + 2] >> 6)] += 1 / 576;
    const was = old; old = now; if (!was) return false;
    let far = 0, moved = 0; for (let i = 0; i < d.length; i += 4) { const v = (Math.abs(d[i] - was.d[i]) + Math.abs(d[i + 1] - was.d[i + 1]) + Math.abs(d[i + 2] - was.d[i + 2])) / 3; far += v / 576; if (v > 20) moved += 1 / 576; }
    let tone = 0; for (let k = 0; k < 64; k++) tone += Math.abs(now.h[k] - was.h[k]) / 2;
    const l = usual.slice().sort((a, b) => a - b), calm = l.length ? l[l.length >> 1] : 0, cut = far > 18 && far > calm * 4 && moved > 0.35 && tone + moved > 0.6;
    if (cut) usual = []; else { usual.push(far); if (usual.length > 12) usual.shift(); }
    return cut;
  };
}

/* 화면 밖에 있는 몸을 캐릭터로 대신 그려, 온몸이 나온 그림으로 만들어 줍니다.
   s = { img(배경 없는 그림), box(그림 속 몸의 자리), at(그림 속 엉덩이), k(그림 1px 이 화면 높이의 얼마인지), hip(화면 속 엉덩이 0~1), rot(그림을 돌릴 각도), tilt(몸이 기운 각도), yaw(보는 쪽) } */
function widen(s, W, h) {
  const c = Math.cos(s.rot), n = Math.sin(s.rot), k = s.k * h, xs = [], ys = [];
  for (const x of [s.box[0], s.box[2]]) for (const y of [s.box[1], s.box[3]]) { const a = (x - s.at[0]) * k, b = (y - s.at[1]) * k; xs.push(s.hip[0] + (a * c - b * n) / W); ys.push(s.hip[1] + (a * n + b * c) / h); }
  const pad = v => (v > 0 ? Math.min(1.5, v + 0.1) : 0.04), P = [pad(-Math.min(...ys)), pad(Math.max(...xs) - 1), pad(Math.max(...ys) - 1), pad(-Math.min(...xs))];
  const z = Math.min(1, 1280 / Math.max(W * (1 + P[1] + P[3]), h * (1 + P[0] + P[2]))), fit = v => Math.max(4, Math.round((v * z) / 4) * 4);
  const box = document.createElement('canvas'), cw = box.width = fit(W * (1 + P[1] + P[3])), ch = box.height = fit(h * (1 + P[0] + P[2])), x0 = Math.round(W * P[3] * z), y0 = Math.round(h * P[0] * z), w1 = Math.round(W * z), h1 = Math.round(h * z);
  const g = box.getContext('2d', { willReadFrequently: true }), hip = s.hip.slice();
  const body = () => { g.save(); g.translate(x0 + hip[0] * w1, y0 + hip[1] * h1); g.rotate(s.rot); g.scale(k * z, k * z); g.drawImage(s.img, -s.at[0], -s.at[1]); g.restore(); };
  const wipe = () => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, cw, ch); };
  return {
    /* 처음에는 온몸을 그려 어디를 볼지 알려 줍니다. */
    whole() { wipe(); body(); return box; },
    draw(pic) { wipe(); g.drawImage(pic, x0, y0, w1, h1); g.save(); g.beginPath(); g.rect(0, 0, cw, ch); g.rect(x0, y0, w1, h1); g.clip('evenodd'); body(); g.restore(); return box; },
    back: a => a && a.map(q => [(q[0] * cw - x0) / w1, (q[1] * ch - y0) / h1, (q[2] * cw) / w1, q[3]]),
    /* 대신 그린 몸은 앞 장면에서 읽은 엉덩이를 따라다닙니다. */
    follow(p) { if (!p || Math.min(p[23][3], p[24][3]) < 0.3) return; for (const e of [0, 1]) hip[e] += (Math.max(-0.6, Math.min(1.6, (p[23][e] + p[24][e]) / 2)) - hip[e]) * 0.7; }
  };
}

/* step(지금 몇 번째, 모두 몇 개, 장면 그림, 몸의 점, 몸의 테두리) 를 장면마다 부릅니다. stop.now 가 참이 되면 그만둡니다.
   spot(장면 그림) 을 주면 첫 장면과 화면이 바뀐 장면마다 불러, 사람이 잡아 준 자리(widen 의 s)와 짚은 관절(s.mark)을 받습니다. 없으면 그대로 읽습니다. */
export async function read(blob, from, to, fps, step, stop, spot) {
  const n = Math.max(2, Math.round((to - from) * fps)), times = Array.from({ length: n }, (_, i) => from + i / fps);
  const frames = [], cuts = [], marks = [], cut = watcher(); let lm = null, aspect = 1, thumb = null, wide = null, yaw = null, t = 0;
  const end = () => { try { if (lm) lm.close(); } catch (e) {} lm = null; };
  try {
    let i = 0;
    for await (const pic of pictures(blob, times)) {
      if (stop.now) return null;
      if (!pic) { frames.push({}); i++; continue; }
      aspect = pic.width / pic.height;
      const fresh = cut(pic); if (fresh) cuts.push(i);
      if (spot && (!lm || fresh)) {
        const s = await spot(pic); if (stop.now) return null;
        end(); t = 0; wide = s ? widen(s, pic.width, pic.height) : null; if (s && s.mark) marks.push({ i, ...s.mark }); const lie = s ? (s.tilt ?? s.rot) : 0; yaw = s && (Math.abs(Math.cos(lie)) > 0.7 || Math.abs(Math.sin(s.yaw)) > 0.7) ? -s.yaw : null; lm = await makeReader(false, s ? HOLD : null); if (stop.now) return null;
        if (wide) for (let k = 0; k < 3; k++) lm.detectForVideo(wide.whole(), ++t);
        /* 첫 장면을 몇 번 거듭 보며 실제 자세로 옮겨 갑니다. */
        if (wide) for (let k = 0; k < 5; k++) { const z = lm.detectForVideo(wide.draw(pic), (t += 40)); wide.follow(wide.back(pts(z.poseLandmarks && z.poseLandmarks[0], 4))); }
      } else if (!lm) lm = await makeReader();
      t += Math.round(1000 / fps);
      const r = lm.detectForVideo(wide ? wide.draw(pic) : pic, t), f = r.faceBlendshapes && r.faceBlendshapes[0], p = pts(r.poseLandmarks && r.poseLandmarks[0], 4);
      const o = { w: pts(r.poseWorldLandmarks && r.poseWorldLandmarks[0], 4), p: wide ? wide.back(p) : p, l: pts(r.leftHandWorldLandmarks && r.leftHandWorldLandmarks[0], 3), r: pts(r.rightHandWorldLandmarks && r.rightHandWorldLandmarks[0], 3), f: null };
      if (f && f.categories && f.categories.length) { const m = {}; f.categories.forEach(c => { m[c.categoryName] = c.score; }); o.f = FACE.map(k => (Array.isArray(k) ? k.reduce((a, x) => a + (m[x] || 0), 0) / k.length : m[k] || 0)); }
      if (o.p) try { o.t = tints(pic, o.p); } catch (e) {}
      const mk = r.poseSegmentationMasks && r.poseSegmentationMasks[0]; if (mk) { if (o.p && !wide) o.m = edge(mk, o.p, aspect); mk.close(); }
      if (wide) { wide.follow(o.p); o.yaw = yaw; }
      frames.push(o);
      if (!thumb && o.p && i >= n * 0.3) thumb = shrink(pic);
      step(++i, n, pic, o.p, o.m);
      await new Promise(ok => setTimeout(ok, 0));
    }
  } finally { end(); }
  return { fps, from, aspect, frames, thumb, cuts, marks };
}
function shrink(c) {
  const s = 240 / Math.max(c.width, c.height), t = document.createElement('canvas');
  t.width = Math.round(c.width * s); t.height = Math.round(c.height * s); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
  return t.toDataURL('image/jpeg', 0.8);
}
