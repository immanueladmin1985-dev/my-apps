'use strict';
/* 카메라와 지문자 인식.
   카메라 화면은 이 기기 안에서만 쓰고 어디로도 보내지 않습니다.
   손 위치 찾기: MediaPipe 손 랜드마크(Apache 2.0, vendor/mediapipe/LICENSE).
   지문자 판단: 이 기기에서 찍은 견본(손 점 21개)과 가장 가까운 것을 고릅니다. */
const Cam = {
  stream: null,
  async start(video) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
    if (!Cam.stream) Cam.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    video.srcObject = Cam.stream; video.muted = true; video.playsInline = true;
    const p = video.play(); if (p && p.catch) p.catch(() => {});
    return Cam.stream;
  },
  stop() { if (Cam.stream) { Cam.stream.getTracks().forEach(t => t.stop()); Cam.stream = null; } },
  why(e) {
    const n = e && e.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') return '카메라를 쓸 수 없게 되어 있어요. 브라우저 주소창의 자물쇠 표시에서 카메라를 허용해 주세요.';
    if (n === 'NotFoundError' || (e && e.message === 'nocam')) return '이 기기에서 카메라를 찾지 못했어요.';
    if (n === 'NotReadableError') return '다른 앱이 카메라를 쓰고 있어요. 그 앱을 닫고 다시 해 주세요.';
    return '카메라를 켜지 못했어요.';
  }
};

/* 멀리 있을 때 사람 둘레만 잘라 키워서 봅니다.
   손 찾기 모델은 화면 전체를 작게 줄여 보므로, 2m 넘게 떨어지면 손이 너무 작아 거의 찾지 못합니다.
   얼굴(Face.find)이 작게 보이면 그 둘레 정사각형만 잘라 모델에 넣고, 찾은 점은 화면 전체 좌표로 되돌립니다. */
const Zoom = {
  FAR: 0.17, OUT: 640, box: null, cv: null,
  /* 얼굴 [가운데 x, y, 폭](픽셀)으로 자를 칸 [x, y, 한 변]. 가까우면 null(화면 전체).
     칸이 자꾸 움직이면 손을 따라가던 것이 끊기므로, 얼굴이 꽤 움직이거나 크기가 달라질 때만 다시 잡습니다. */
  pick(face, W, H) {
    const L = Math.max(W, H), b = Zoom.box;
    if (!face || face[2] >= (b ? Zoom.FAR * 1.15 : Zoom.FAR) * L) { Zoom.box = null; return null; }
    const s = face[2] * 6.2, x = face[0] - s / 2, y = face[1] - face[2] * 2;
    if (!b || Math.hypot(b[0] + b[2] / 2 - face[0], b[1] + b[2] * 2 / 6.2 - face[1]) > face[2] * 0.6 || Math.abs(b[2] / s - 1) > 0.25) Zoom.box = [x, y, s];
    return Zoom.box;
  },
  /* 잘라 키운 그림. 칸이 없으면 영상 그대로 */
  src(v, b) {
    if (!b) return v;
    const c = Zoom.cv || (Zoom.cv = document.createElement('canvas'));
    if (c.width !== Zoom.OUT) c.width = c.height = Zoom.OUT;
    return Zoom.draw(c, v, b);
  },
  draw(c, v, b) {
    const g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(v, b[0], b[1], b[2], b[2], 0, 0, c.width, c.height);
    return c;
  },
  /* 칸 안의 점(0~1)을 화면 전체의 점(0~1)으로 */
  back(P, b, W, H) { return b ? P.map(p => ({ x: (b[0] + p.x * b[2]) / W, y: (b[1] + p.y * b[2]) / H, z: (p.z || 0) * b[2] / W })) : P; }
};

const Hands = {
  lm: null, loading: null,
  load() {
    if (Hands.lm) return Promise.resolve(Hands.lm);
    if (Hands.loading) return Hands.loading;
    Hands.loading = new Promise((ok, no) => {
      const go = async () => {
        try {
          const V = window.Vision;
          const fs = await V.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm', location.href).href.replace(/\/$/, ''));
          const make = d => V.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: 'vendor/mediapipe/hand_landmarker.task', delegate: d }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
          let lm;
          try { lm = await make('GPU'); } catch (e) { lm = await make('CPU'); }
          Hands.lm = lm; ok(lm);
        } catch (e) { Hands.loading = null; no(e); }
      };
      if (window.Vision) { go(); return; }
      const s = document.createElement('script'); s.src = 'vendor/mediapipe/vision_bundle.js';
      s.onload = go; s.onerror = () => { Hands.loading = null; no(new Error('load')); };
      document.head.appendChild(s);
    });
    return Hands.loading;
  },
  /* 좌우를 뒤집을지. 앞카메라가 보내는 화면은 거울처럼 뒤집혀 있지 않아 사전 영상과 방향이 같고,
     기본 견본은 사전 장면을 뒤집어 만들었으므로 오른손이면 뒤집어서 견본과 맞춥니다.
     왼손이면 그대로 두고, 카메라 좌우 바꾸기를 켜면 한 번 더 뒤집습니다.
     기기가 짐작한 왼손·오른손은 쓰지 않습니다(손 모양에 따라 짐작이 흔들림). */
  flip() { return (S.hand !== 'left') !== !!S.camFlip; },
  /* 손 점 21개를 손목 기준, 손바닥 크기 1 로 맞춘 숫자 63개로 바꿉니다. pts 는 이미 좌우를 맞춘 점입니다. */
  feature(pts0, W, H) {
    const pts = pts0.map(p => ({ x: p.x * W, y: p.y * H, z: p.z * W }));
    const w = pts[0], m = pts[9];
    const size = Math.hypot(m.x - w.x, m.y - w.y) || 1;
    const r3 = x => Math.round(x * 1000) / 1000;
    const f = [];
    for (let i = 0; i < 21; i++) {
      const p = pts[i];
      f.push(r3((p.x - w.x) / size), r3((p.y - w.y) / size), r3(((p.z - w.z) / size) * 0.5));
    }
    return f;
  },
  /* 손 점 찾기. 멀리 있으면 사람 둘레를 키워서 찾습니다. 돌려줌: 손마다 점 21개(화면 전체 기준 0~1) */
  find(video, ts) {
    /* 얼굴 찾기는 있으면 쓰고, 불러오지 못하면 화면 전체에서 찾습니다. */
    if (!Face.fd && !Face.tried) { Face.tried = true; Face.load().catch(() => {}); }
    const W = video.videoWidth || 640, H = video.videoHeight || 480;
    Face.find(video, ts);
    const b = Zoom.pick(ts - Face.foundAt < 1500 ? Face.found : null, W, H);
    const r = Hands.lm.detectForVideo(Zoom.src(video, b), ts);
    return ((r && r.landmarks) || []).map(P => Zoom.back(P, b, W, H));
  },
  /* 손을 찾아 주로 쓰는 손(좌우를 맞춘 뒤 화면 오른쪽에 있는 손)의 숫자 63개를 돌려줍니다. */
  detect(video, ts) {
    if (!Hands.lm || video.readyState < 2) return null;
    const lms = Hands.find(video, ts);
    if (!lms.length) return null;
    const fl = Hands.flip();
    const hands = lms.map(raw => fl ? raw.map(p => ({ x: 1 - p.x, y: p.y, z: p.z })) : raw);
    let k = 0;
    hands.forEach((h, i) => { if (h[0].x > hands[k][0].x) k = i; });
    const wr = hands[k][0];
    const edge = wr.x < 0.04 || wr.x > 0.96 || wr.y > 0.96;
    return { raw: lms, pts: hands[k], hands, edge, f: Hands.feature(hands[k], video.videoWidth || 640, video.videoHeight || 480) };
  },
  draw(cv, video, res) {
    const w = video.videoWidth || 640, h = video.videoHeight || 480;
    if (cv.width !== w) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, w, h);
    if (!res) return;
    const lines = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
    g.lineWidth = Math.max(2, w / 200);
    res.raw.forEach(P => {
      g.strokeStyle = 'rgba(255,255,255,.85)';
      lines.forEach(([a, b]) => { g.beginPath(); g.moveTo(P[a].x * w, P[a].y * h); g.lineTo(P[b].x * w, P[b].y * h); g.stroke(); });
      g.fillStyle = '#2fd3a8';
      P.forEach(p => { g.beginPath(); g.arc(p.x * w, p.y * h, Math.max(3, w / 140), 0, Math.PI * 2); g.fill(); });
    });
  }
};

/* 견본 (이 기기에만 저장). { 'ㄱ': [[63개], ...], ... }
   2026-12-19 좌우 기준을 바꾸면서 저장 이름을 바꿨습니다. 예전 견본(sueo.samples)은 지우지 않고 쓰지만 않습니다.
   같은 날 좌우 기준을 한 번 더 바로잡았습니다. 그 전에 찍은 견본(sueo.samples2)은 좌우를 뒤집어 sueo.samples3 으로 옮깁니다. */
const SMK = 'sueo.samples3';
const PREV_SMK = 'sueo.samples2';
function flipX(f) { return f.map((v, i) => (i % 3 === 0 ? Math.round(-v * 1000) / 1000 : v)); }
function flipSet(d) { const o = {}; Object.keys(d || {}).forEach(j => { if (Array.isArray(d[j])) o[j] = d[j].filter(f => Array.isArray(f) && f.length === 63).map(flipX); }); return o; }
function loadSamples() {
  try {
    const cur = localStorage.getItem(SMK);
    if (cur) return JSON.parse(cur);
    const prev = localStorage.getItem(PREV_SMK);
    if (!prev) return {};
    const moved = flipSet(JSON.parse(prev));
    localStorage.setItem(SMK, JSON.stringify(moved));
    return moved;
  } catch (e) { return {}; }
}
const OLD_SMK = 'sueo.samples';
function hadOldSamples() { try { const o = JSON.parse(localStorage.getItem(OLD_SMK) || '{}'); return Object.keys(o).some(k => Array.isArray(o[k]) && o[k].length); } catch (e) { return false; } }
const MAX_SAMPLES = 40;
const Samples = {
  data: loadSamples(),
  save() { try { localStorage.setItem(SMK, JSON.stringify(Samples.data)); return true; } catch (e) { toast('견본을 저장하지 못했어요. 기기 저장 공간을 확인해 주세요.', 'err'); return false; } },
  count(j) { return (Samples.data[j] || []).length + ((typeof DEFAULT_SAMPLES !== 'undefined' && DEFAULT_SAMPLES[j]) || []).length; },
  mine(j) { return (Samples.data[j] || []).length; },
  add(j, list) { const a = (Samples.data[j] || []).concat(list); Samples.data[j] = a.slice(-MAX_SAMPLES); return Samples.save(); },
  clear(j) { delete Samples.data[j]; Samples.save(); },
  all() {
    const out = [];
    const put = src => Object.keys(src || {}).forEach(j => (src[j] || []).forEach(f => { if (Array.isArray(f) && f.length === 63) out.push([j, f]); }));
    put(Samples.data);
    if (typeof DEFAULT_SAMPLES !== 'undefined') put(DEFAULT_SAMPLES);
    if (typeof CROWD_SAMPLES !== 'undefined') put(CROWD_SAMPLES);
    return out;
  },
  exportFile() {
    const blob = new Blob([JSON.stringify({ app: 'sueo-step', kind: 'samples', v: 3, at: new Date().toISOString(), data: Samples.data })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `수어한걸음-견본-${dayStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  },
  importText(txt) {
    let o; try { o = JSON.parse(txt); } catch (e) { return -1; }
    let d = o && o.kind === 'samples' && o.data; if (!d || typeof d !== 'object') return -1;
    if (o.v !== 2 && o.v !== 3) return -2;
    if (o.v === 2) d = flipSet(d);
    let n = 0;
    Object.keys(d).forEach(j => {
      if (!BY_W[j] || (BY_W[j].g !== 'letter' && BY_W[j].g !== 'number') || !Array.isArray(d[j])) return;
      const ok = d[j].filter(f => Array.isArray(f) && f.length === 63 && f.every(x => typeof x === 'number' && isFinite(x)));
      if (ok.length) { Samples.data[j] = (Samples.data[j] || []).concat(ok).slice(-MAX_SAMPLES); n += ok.length; }
    });
    Samples.save();
    return n;
  }
};

/* 가장 가까운 견본 찾기. 손 점 하나가 평균 얼마나 벗어났는지(손바닥 크기 기준)로 잽니다.
   깊이(z)는 카메라마다 차이가 커서 반만 따집니다.
   SENS: 어떤 글자인지 말할 때의 기준. LOOSE: 맞히기에서 문제 글자가 가장 비슷하게 나왔을 때 정답으로 치는 기준. */
const SENS = [0.18, 0.26, 0.36];
const LOOSE = [0.35, 0.5, 0.7];
function classify(f, only) {
  const all = Samples.all().filter(s => !only || only.includes(s[0]));
  if (!all.length) return null;
  const d = all.map(([j, g]) => { let s = 0; for (let i = 0; i < 63; i++) { const k = (f[i] - g[i]) * (i % 3 === 2 ? 0.5 : 1); s += k * k; } return [j, Math.sqrt(s / 21)]; }).sort((a, b) => a[1] - b[1]);
  const top = d.slice(0, 5), votes = {};
  top.forEach(([j, x]) => { votes[j] = (votes[j] || 0) + 1 / (x + 0.02); });
  const best = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
  const near = d.find(x => x[0] === best)[1];
  const lv = S.sens == null ? 1 : S.sens;
  return { j: best, dist: near, ok: near <= SENS[lv], loose: near <= LOOSE[lv] };
}
