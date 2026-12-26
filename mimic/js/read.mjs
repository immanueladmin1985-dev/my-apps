/* 영상에서 몸, 손, 얼굴의 점을 읽습니다. 모두 이 기기 안에서 하고, 영상은 밖으로 보내지 않습니다. */
import { Input, BlobSource, ALL_FORMATS, CanvasSink } from '../vendor/mediabunny/mediabunny.min.mjs';

const at = u => new URL('../' + u, import.meta.url).href;
export const FILES = ['vendor/mediapipe/vision_bundle.mjs', 'vendor/mediapipe/wasm/vision_wasm_internal.js', 'vendor/mediapipe/wasm/vision_wasm_internal.wasm', ...[0, 1, 2].map(i => 'vendor/mediapipe/holistic_landmarker.task.part' + i)];
const SIDE = 960;
/* 얼굴에서 쓰는 값: 눈 감기 둘, 입 벌리기, 웃기 둘 */
/* 묶음은 평균을 씁니다. 앞의 다섯은 순서를 바꾸지 않습니다(이미 저장된 동작). */
const FACE = ['eyeBlinkLeft', 'eyeBlinkRight', 'jawOpen', 'mouthSmileLeft', 'mouthSmileRight', 'browInnerUp', ['browDownLeft', 'browDownRight'], ['mouthFrownLeft', 'mouthFrownRight'], ['eyeWideLeft', 'eyeWideRight']];

let kit = null;
async function makeReader(still) {
  if (!kit) kit = import('../vendor/mediapipe/vision_bundle.mjs').catch(e => { kit = null; throw e; });
  const V = await kit;
  const fs = { wasmLoaderPath: at(FILES[1]), wasmBinaryPath: at(FILES[2]) };
  /* 모델 파일은 끊겨도 이어 받기 쉽게 셋으로 나눠 두었습니다. */
  const part = await Promise.all(FILES.slice(3).map(async u => { const r = await fetch(at(u)); if (!r.ok) throw new Error('fetch ' + r.status); return new Uint8Array(await r.arrayBuffer()); }));
  const model = new Uint8Array(part.reduce((n, a) => n + a.length, 0)); part.reduce((n, a) => { model.set(a, n); return n + a.length; }, 0);
  return V.HolisticLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: model, delegate: 'CPU' }, runningMode: still ? 'IMAGE' : 'VIDEO', outputFaceBlendshapes: !still, outputPoseSegmentationMasks: !!still });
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
        return { p: pts(r.poseLandmarks && r.poseLandmarks[0], 4), mask: m ? { w: m.width, h: m.height, a: Float32Array.from(m.getAsFloat32Array()) } : null };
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
const pts = (a, d) => (a && a.length ? a.map(p => [p.x, p.y, p.z, p.visibility == null ? 1 : p.visibility].slice(0, d)) : null);

/* step(지금 몇 번째, 모두 몇 개, 장면 그림, 몸의 점) 을 장면마다 부릅니다. stop.now 가 참이 되면 그만둡니다. */
export async function read(blob, from, to, fps, step, stop) {
  const n = Math.max(2, Math.round((to - from) * fps)), times = Array.from({ length: n }, (_, i) => from + i / fps);
  const lm = await makeReader(), frames = [];
  let aspect = 1, thumb = null;
  try {
    let i = 0;
    for await (const pic of pictures(blob, times)) {
      if (stop.now) return null;
      if (!pic) { frames.push({}); i++; continue; }
      aspect = pic.width / pic.height;
      const r = lm.detectForVideo(pic, Math.round((i * 1000) / fps) + 1), f = r.faceBlendshapes && r.faceBlendshapes[0];
      const o = { w: pts(r.poseWorldLandmarks && r.poseWorldLandmarks[0], 4), p: pts(r.poseLandmarks && r.poseLandmarks[0], 4), l: pts(r.leftHandWorldLandmarks && r.leftHandWorldLandmarks[0], 3), r: pts(r.rightHandWorldLandmarks && r.rightHandWorldLandmarks[0], 3), f: null };
      if (f && f.categories && f.categories.length) { const m = {}; f.categories.forEach(c => { m[c.categoryName] = c.score; }); o.f = FACE.map(k => (Array.isArray(k) ? k.reduce((a, x) => a + (m[x] || 0), 0) / k.length : m[k] || 0)); }
      if (o.p) try { o.t = tints(pic, o.p); } catch (e) {}
      frames.push(o);
      if (!thumb && o.p && i >= n * 0.3) thumb = shrink(pic);
      step(++i, n, pic, o.p);
      await new Promise(ok => setTimeout(ok, 0));
    }
  } finally { try { lm.close(); } catch (e) {} }
  return { fps, from, aspect, frames, thumb };
}
function shrink(c) {
  const s = 240 / Math.max(c.width, c.height), t = document.createElement('canvas');
  t.width = Math.round(c.width * s); t.height = Math.round(c.height * s); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
  return t.toDataURL('image/jpeg', 0.8);
}
