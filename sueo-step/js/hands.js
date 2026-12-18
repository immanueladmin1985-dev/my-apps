'use strict';
/* 카메라와 지문자 인식.
   카메라 화면은 이 기기 안에서만 쓰고 어디로도 보내지 않습니다.
   손 위치 찾기: MediaPipe 손 랜드마크(Apache 2.0, vendor/mediapipe/LICENSE).
   지문자 판단: 이 기기에서 찍은 견본(손 점 21개)과 가장 가까운 것을 고릅니다. */
const Cam = {
  stream: null,
  async start(video) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
    if (!Cam.stream) Cam.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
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
          const make = d => V.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: 'vendor/mediapipe/hand_landmarker.task', delegate: d }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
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
  /* 손 점 21개를 손목 기준, 손바닥 크기 1 로 맞춘 숫자 63개로 바꿉니다. 왼손은 좌우를 뒤집어 오른손과 같게 봅니다. */
  feature(raw, left, W, H) {
    const pts = raw.map(p => ({ x: p.x * W, y: p.y * H, z: p.z * W }));
    const w = pts[0], m = pts[9];
    const size = Math.hypot(m.x - w.x, m.y - w.y) || 1;
    const r3 = x => Math.round(x * 1000) / 1000;
    const f = [];
    for (let i = 0; i < 21; i++) {
      const p = pts[i];
      f.push(r3(((p.x - w.x) / size) * (left ? -1 : 1)), r3((p.y - w.y) / size), r3(((p.z - w.z) / size) * 0.5));
    }
    return f;
  },
  detect(video, ts) {
    if (!Hands.lm || video.readyState < 2) return null;
    const r = Hands.lm.detectForVideo(video, ts);
    if (!r || !r.landmarks || !r.landmarks.length) return null;
    const h = r.handedness && r.handedness[0] && r.handedness[0][0];
    const left = !!(h && h.categoryName === 'Left');
    return { pts: r.landmarks[0], f: Hands.feature(r.landmarks[0], left, video.videoWidth || 640, video.videoHeight || 480) };
  },
  draw(cv, video, res) {
    const w = video.videoWidth || 640, h = video.videoHeight || 480;
    if (cv.width !== w) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, w, h);
    if (!res) return;
    const P = res.pts;
    const lines = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
    g.lineWidth = Math.max(2, w / 200); g.strokeStyle = 'rgba(255,255,255,.85)';
    lines.forEach(([a, b]) => { g.beginPath(); g.moveTo(P[a].x * w, P[a].y * h); g.lineTo(P[b].x * w, P[b].y * h); g.stroke(); });
    g.fillStyle = '#2fd3a8';
    P.forEach(p => { g.beginPath(); g.arc(p.x * w, p.y * h, Math.max(3, w / 140), 0, Math.PI * 2); g.fill(); });
  }
};

/* 견본 (이 기기에만 저장). { 'ㄱ': [[63개], ...], ... } */
const SMK = 'sueo.samples';
const MAX_SAMPLES = 40;
const Samples = {
  data: (() => { try { return JSON.parse(localStorage.getItem(SMK) || '{}'); } catch (e) { return {}; } })(),
  save() { try { localStorage.setItem(SMK, JSON.stringify(Samples.data)); return true; } catch (e) { toast('견본을 저장하지 못했어요. 기기 저장 공간을 확인해 주세요.', 'err'); return false; } },
  /* 수어사전 영상에서 만든 견본은 따로 둡니다. 다시 만들면 그 글자 것만 바뀝니다. */
  dict: (() => { try { return JSON.parse(localStorage.getItem(SMK + '.dict') || '{}'); } catch (e) { return {}; } })(),
  saveDict() { try { localStorage.setItem(SMK + '.dict', JSON.stringify(Samples.dict)); return true; } catch (e) { return false; } },
  setDict(j, list) { if (list && list.length) Samples.dict[j] = list.slice(0, 12); else delete Samples.dict[j]; return Samples.saveDict(); },
  count(j) { return (Samples.data[j] || []).length + (Samples.dict[j] || []).length + ((typeof DEFAULT_SAMPLES !== 'undefined' && DEFAULT_SAMPLES[j]) || []).length; },
  has() { return Object.keys(Samples.data).length + Object.keys(Samples.dict).length > 0; },
  mine(j) { return (Samples.data[j] || []).length; },
  add(j, list) { const a = (Samples.data[j] || []).concat(list); Samples.data[j] = a.slice(-MAX_SAMPLES); return Samples.save(); },
  clear(j) { delete Samples.data[j]; Samples.save(); },
  all() {
    const out = [];
    const put = src => Object.keys(src || {}).forEach(j => (src[j] || []).forEach(f => { if (Array.isArray(f) && f.length === 63) out.push([j, f]); }));
    put(Samples.data);
    put(Samples.dict);
    if (typeof DEFAULT_SAMPLES !== 'undefined') put(DEFAULT_SAMPLES);
    return out;
  },
  exportFile() {
    const blob = new Blob([JSON.stringify({ app: 'sueo-step', kind: 'samples', v: 1, at: new Date().toISOString(), data: Samples.merged(), dict: Samples.dict })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `수어한걸음-견본-${dayStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  },
  merged() {
    const out = {};
    [Samples.data, Samples.dict].forEach(src => Object.keys(src).forEach(j => { out[j] = (out[j] || []).concat(src[j] || []); }));
    return out;
  },
  importText(txt) {
    let o; try { o = JSON.parse(txt); } catch (e) { return -1; }
    const d = o && o.kind === 'samples' && o.data; if (!d || typeof d !== 'object') return -1;
    let n = 0;
    Object.keys(d).forEach(j => {
      if (!BY_W[j] || BY_W[j].g !== 'letter' || !Array.isArray(d[j])) return;
      const ok = d[j].filter(f => Array.isArray(f) && f.length === 63 && f.every(x => typeof x === 'number' && isFinite(x)));
      if (ok.length) { Samples.data[j] = (Samples.data[j] || []).concat(ok).slice(-MAX_SAMPLES); n += ok.length; }
    });
    Samples.save();
    return n;
  }
};

/* 가장 가까운 견본 찾기. 손 점 하나가 평균 얼마나 벗어났는지(손바닥 크기 기준)로 잽니다. */
const SENS = [0.14, 0.2, 0.28];
function classify(f, only) {
  const all = Samples.all().filter(s => !only || only.includes(s[0]));
  if (!all.length) return null;
  const d = all.map(([j, g]) => { let s = 0; for (let i = 0; i < 63; i++) { const k = f[i] - g[i]; s += k * k; } return [j, Math.sqrt(s / 21)]; }).sort((a, b) => a[1] - b[1]);
  const top = d.slice(0, 5), votes = {};
  top.forEach(([j, x]) => { votes[j] = (votes[j] || 0) + 1 / (x + 0.02); });
  const best = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
  const near = d.find(x => x[0] === best)[1];
  return { j: best, dist: near, ok: near <= SENS[S.sens == null ? 1 : S.sens] };
}

/* 국립국어원 한국수어사전의 지문자 영상에서 손 모양을 읽어 견본을 만듭니다.
   영상은 이 기기에서만 읽고, 만든 숫자(손 점 위치)만 이 기기에 저장합니다.
   사전 사이트가 다른 사이트에서 영상 그림을 읽지 못하게 막아 두었다면 만들 수 없습니다. */
const DictBuild = {
  stop: false, ts: 0,
  stamp() { DictBuild.ts = Math.max(performance.now(), DictBuild.ts + 1); return DictBuild.ts; },
  openVideo(src, cors) {
    return new Promise(ok => {
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      if (cors) v.crossOrigin = 'anonymous';
      /* 아이폰은 화면에 붙어 있는 영상만 장면을 그려 주므로 보이지 않게 붙여 둡니다. */
      v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
      document.body.appendChild(v);
      let done = false;
      const end = r => { if (done) return; done = true; clearTimeout(t); ok(r); };
      const t = setTimeout(() => end({ v, err: 'timeout' }), 20000);
      v.addEventListener('loadeddata', () => end({ v }), { once: true });
      v.addEventListener('error', () => end({ v, err: 'error' }), { once: true });
      v.src = src; v.load();
    });
  },
  seek(v, t) {
    return new Promise(ok => {
      let done = false;
      const end = () => { if (done) return; done = true; clearTimeout(w); ok(); };
      const w = setTimeout(end, 6000);
      v.addEventListener('seeked', end, { once: true });
      try { v.currentTime = t; } catch (e) { end(); }
    });
  },
  /* 그림을 읽을 수 있는지 확인. 막혀 있으면 SecurityError 가 납니다. */
  readable(v) {
    try { const c = document.createElement('canvas'); c.width = 8; c.height = 8; const g = c.getContext('2d'); g.drawImage(v, 0, 0, 8, 8); g.getImageData(0, 0, 1, 1); return true; } catch (e) { return false; }
  },
  dist(a, b) { let s = 0; for (let i = 0; i < 63; i++) { const k = a[i] - b[i]; s += k * k; } return Math.sqrt(s / 21); },
  /* 영상 하나에서 손이 멈춰 있는 장면들의 손 모양을 고릅니다. */
  async one(it) {
    const { v, err } = await DictBuild.openVideo(Video.src(it), true);
    const drop = () => { v.removeAttribute('src'); try { v.load(); } catch (e) {} v.remove(); };
    if (err) { drop(); return { fail: err === 'timeout' ? 'timeout' : 'load' }; }
    if (!DictBuild.readable(v)) { drop(); return { fail: 'blocked' }; }
    const d = v.duration && isFinite(v.duration) ? v.duration : 3;
    const N = 22, got = [];
    for (let k = 0; k < N; k++) {
      if (DictBuild.stop) break;
      await DictBuild.seek(v, d * (0.08 + 0.86 * k / (N - 1)));
      let r = null;
      try { r = Hands.lm.detectForVideo(v, DictBuild.stamp()); } catch (e) { r = null; }
      if (r && r.landmarks && r.landmarks.length) {
        const h = r.handedness && r.handedness[0] && r.handedness[0][0];
        const left = !!(h && h.categoryName === 'Left');
        got.push({ k, y: r.landmarks[0][0].y, f: Hands.feature(r.landmarks[0], left, v.videoWidth || 700, v.videoHeight || 466) });
      }
    }
    drop();
    /* 앞뒤 장면과 손 모양이 거의 같은(멈춘) 장면만 남기고, 그 가운데 손을 가장 높이 든 장면들을 씁니다. */
    const still = got.filter((g, i) => {
      const nb = [got[i - 1], got[i + 1]].filter(x => x && Math.abs(x.k - g.k) <= 2);
      return nb.length && nb.every(x => DictBuild.dist(x.f, g.f) < 0.12);
    });
    if (still.length < 2) return { fail: 'hand', found: got.length };
    const top = Math.min(...still.map(g => g.y));
    const pick = still.filter(g => g.y <= top + 0.12).slice(0, 10).map(g => g.f);
    return pick.length >= 2 ? { list: pick } : { fail: 'hand', found: got.length };
  },
  /* 글자 전체. onStep(i, it) 로 진행을 알립니다. */
  async run(letters, onStep) {
    DictBuild.stop = false;
    await Hands.load();
    const res = { ok: [], miss: [], blocked: false, loadFail: 0 };
    for (let i = 0; i < letters.length; i++) {
      if (DictBuild.stop) break;
      const it = letters[i];
      onStep(i, it);
      const r = await DictBuild.one(it);
      if (r.list) { Samples.setDict(it.w, r.list); res.ok.push(it.w); continue; }
      if (r.fail === 'blocked') { res.blocked = true; break; }
      if (r.fail === 'load' || r.fail === 'timeout') {
        res.loadFail++;
        /* 첫 글자부터 못 열면, 막아 둔 것인지 확인합니다. 막지 않았다면 crossOrigin 없이는 열립니다. */
        if (!res.ok.length && res.loadFail >= 2) {
          const t = await DictBuild.openVideo(Video.src(it), false);
          t.v.removeAttribute('src'); t.v.remove();
          if (!t.err) { res.blocked = true; break; }
          res.offline = true; break;
        }
      }
      res.miss.push(it.w);
    }
    res.stopped = DictBuild.stop;
    return res;
  }
};
