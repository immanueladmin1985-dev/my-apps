'use strict';
/* 거울 연습 채점.
   손을 들면 찍기 시작해 내리면(최대 5초) 멈추고, 내 손 위치(두 어깨 가운데 기준)와 손 모양, 팔꿈치, 다른 팔에 닿았는지를
   사전 영상에서 뽑은 움직임 견본(WORD_TPL 2판, words-default.js)과 비교합니다.
   카메라 화면은 이 기기 안에서만 쓰고 어디로도 보내지 않습니다.
   얼굴 위치 찾기: MediaPipe 얼굴 찾기(blaze_face_short_range), 어깨·팔꿈치 찾기: MediaPipe 몸 자세(pose_landmarker_lite), 둘 다 Apache 2.0.
   얼굴은 손을 들었는지 가리는 데만 쓰고, 표정은 채점하지 않습니다. */

const Face = {
  fd: null, pd: null, loading: null, tried: false, found: null, foundAt: -1e9, findRun: -1e9, seenNow: null, huntK: 0, cv: null, pose: null, poseAt: -1e9, poseRun: -1e9, poseErr: 0,
  /* 얼굴 찾기: [가운데 x, y, 폭](픽셀) 또는 null. 얼굴 모델은 가까운 얼굴용이라, 멀면 화면을 나눠 키워 가며 찾고
     찾은 뒤에는 그 둘레만 봅니다. 여러 곳에서 불러도 0.06초에 한 번만 계산합니다. */
  find(v, t) {
    if (!Face.fd) return null;
    if (t - Face.findRun < 60) return Face.seenNow;
    Face.findRun = t;
    const W = v.videoWidth || 640, H = v.videoHeight || 480, L = Math.max(W, H);
    const old = t - Face.foundAt < 600 ? Face.found : null, k = Face.huntK++;
    let b = null;
    /* 뒤에 있는 작은 얼굴만 붙들지 않게, 키워 볼 때도 가끔 화면 전체를 봅니다. */
    const recheck = old && k % 10 === 0;
    if (old) { if (old[2] < 0.15 * L && !recheck) { const s = old[2] * 5; b = [old[0] - s / 2, old[1] - s / 2, s]; } }
    else { const w = Face.windows(W, H); b = w[k % w.length]; }
    let src = v;
    if (b) { const c = Face.cv || (Face.cv = document.createElement('canvas')); if (c.width !== 256) c.width = c.height = 256; src = Zoom.draw(c, v, b); }
    const r = Face.fd.detectForVideo(src, t), d = r && r.detections && r.detections[0], q = d && d.boundingBox;
    let f = null;
    if (q) { const m = b ? b[2] / 256 : 1, ox = b ? b[0] : 0, oy = b ? b[1] : 0; f = [ox + (q.originX + q.width / 2) * m, oy + (q.originY + q.height / 2) * m, q.width * m]; }
    if (recheck && old[2] < 0.15 * L && (!f || f[2] < old[2] * 1.3)) f = old;
    else if (f) { Face.found = f; Face.foundAt = t; }
    Face.seenNow = f;
    return f;
  },
  /* 얼굴을 놓쳤을 때 차례로 볼 칸: 화면 전체, 그다음 위쪽과 가운데를 크게 */
  windows(W, H) {
    const s = Math.min(W, H) * 0.55, out = [null];
    [H * 0.05, (H - s) / 2].forEach(y => [(W - s) / 2, 0, W - s].forEach(x => out.push([x, y, s])));
    return out;
  },
  /* 몸 자세(어깨·팔꿈치·손목)는 계산이 무거워 0.17초에 한 번만 찾고, 그 사이에는 앞서 찾은 값을 씁니다.
     이 기기에서 몸 자세 찾기가 계속 실패하면(그래픽 기능이 없는 경우 등) 끄고, 얼굴로 어깨 자리를 어림해 채점합니다. */
  body(v, t) {
    if (Face.pd && t - Face.poseRun >= 170) {
      Face.poseRun = t;
      try {
        const b = Zoom.box, W = v.videoWidth || 640, H = v.videoHeight || 480;
        const r = Face.pd.detectForVideo(Zoom.src(v, b), t), P0 = r && r.landmarks && r.landmarks[0], P = P0 && Zoom.back(P0, b, W, H);
        if (P) { Face.pose = P; Face.poseAt = t; }
        Face.poseErr = 0;
      } catch (e) { if (++Face.poseErr >= 5) Face.pd = null; }
    }
    return t - Face.poseAt < 600 ? Face.pose : null;
  },
  load() {
    if (Face.fd) return Promise.resolve(Face.fd);
    if (Face.loading) return Face.loading;
    Face.loading = Hands.load().then(async () => {
      const V = window.Vision;
      const fs = await V.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm', location.href).href.replace(/\/$/, ''));
      const make = d => V.FaceDetector.createFromOptions(fs, { baseOptions: { modelAssetPath: 'vendor/mediapipe/blaze_face_short_range.tflite', delegate: d }, runningMode: 'VIDEO', minDetectionConfidence: 0.4 });
      let fd;
      try { fd = await make('GPU'); } catch (e) { fd = await make('CPU'); }
      const makeP = d => V.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: 'vendor/mediapipe/pose_landmarker_lite.task', delegate: d }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4 });
      let pd;
      try { pd = await makeP('GPU'); } catch (e) { pd = await makeP('CPU').catch(() => null); }
      Face.fd = fd; Face.pd = pd;
      return fd;
    }).catch(e => { Face.loading = null; throw e; });
    return Face.loading;
  }
};

/* 손 하나를 숫자 23개로(견본 2판):
   손목 위치 2개(두 어깨 가운데 기준, 어깨 너비/1.7 단위 = 얼굴 폭쯤) + 손가락 점 9개 18개(손목 기준, 손바닥 크기 단위)
   + 같은 쪽 팔꿈치 위치 2개 + 다른 팔(어깨-팔꿈치-손목)에 손끝이 얼마나 가까운지 1개(닿으면 0, 최대 2).
   어깨 기준이라 고개를 돌리거나 숙여도 덜 흔들리고, 키와 팔 길이 차이도 덜 탑니다. */
const SG_KEY = [4, 5, 8, 9, 12, 13, 16, 17, 20];
const SG_ACT = 3.3;
const SG_U = 1.7;
/* 몸 자세 점(정규화 좌표)을 화면 픽셀로. 어깨가 너무 작게 잡히면 null */
function sgBody(PL, W, H, fl) {
  const pt = i => [(fl ? 1 - PL[i].x : PL[i].x) * W, PL[i].y * H];
  const L = pt(11), R = pt(12), sw = Math.hypot(L[0] - R[0], L[1] - R[1]);
  if (!(sw > 8)) return null;
  return { s: [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2], u: sw / SG_U, a: [L, pt(13), pt(15)], b: [R, pt(14), pt(16)] };
}
/* 점 p 에서 선분 a-b 까지 거리 */
function sgSeg(p, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy || 1e-9;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L));
  return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy);
}
function sgHand(P, W, H, fl, B) {
  const pt = i => [(fl ? 1 - P[i].x : P[i].x) * W, P[i].y * H];
  const w = pt(0), m = pt(9);
  const s = Math.hypot(m[0] - w[0], m[1] - w[1]) || 1;
  const v = [(w[0] - B.s[0]) / B.u, (w[1] - B.s[1]) / B.u];
  SG_KEY.forEach(i => { const p = pt(i); v.push((p[0] - w[0]) / s, (p[1] - w[1]) / s); });
  if (!B.a) return v;
  /* 이 손이 어느 팔 손인지는 몸 자세의 손목과 가까운 쪽으로 정합니다. */
  const da = Math.hypot(w[0] - B.a[2][0], w[1] - B.a[2][1]), db = Math.hypot(w[0] - B.b[2][0], w[1] - B.b[2][1]);
  const me = da <= db ? B.a : B.b, ot = da <= db ? B.b : B.a;
  let c = 1e9;
  [4, 8, 12, 9].forEach(i => { const p = pt(i); c = Math.min(c, sgSeg(p, ot[1], ot[2]), sgSeg(p, ot[0], ot[1])); });
  v.push((me[1][0] - B.s[0]) / B.u, (me[1][1] - B.s[1]) / B.u, Math.min(c / B.u, 2));
  return v;
}
/* 몸 자세가 없을 때: 얼굴로 어깨 가운데를 어림합니다(사전 영상에서 어깨 가운데는 얼굴 가운데보다 얼굴 폭 1.08배 아래).
   팔꿈치와 팔에 닿기는 모르므로 손 숫자는 20개만 만들고, 견줄 때도 그 둘은 빼고 봅니다. */
function sgFaceBody(face, W, fl) {
  return { s: [fl ? W - face[0] : face[0], face[1] + face[2] * 1.08], u: face[2] };
}
/* 한 장면: [주로 쓰는 손, 다른 손]. 내린 손(얼굴 아래로 멀리)은 뺍니다. 든 손이 없으면 null */
function sgFrame(hands, face, PL, W, H, fl) {
  const B = (PL && sgBody(PL, W, H, fl)) || sgFaceBody(face, W, fl);
  const hs = hands.filter(P => (P[0].y * H - face[1]) / face[2] < SG_ACT)
    .map(P => ({ x: fl ? 1 - P[0].x : P[0].x, v: sgHand(P, W, H, fl, B) }))
    .sort((a, b) => b.x - a.x);
  if (!hs.length) return null;
  return [hs[0].v, hs[1] ? hs[1].v : 0];
}

const SG = { WP: 0.5, WS: 1, P: 1.2, WN: 0.7, WE: 0.35, WC: 0.6 };
function sgHandDist(a, b) {
  if (!a && !b) return 0;
  if (!a || !b) return SG.P;
  const pos = Math.hypot(a[0] - b[0], a[1] - b[1]);
  let s = 0;
  for (let i = 2; i < 20; i++) { const k = a[i] - b[i]; s += k * k; }
  let d = SG.WP * pos + SG.WS * Math.sqrt(s / 9);
  /* 팔꿈치 위치와 다른 팔에 닿은 정도(2판 견본에만 있음) */
  if (a.length > 22 && b.length > 22) d += SG.WE * Math.hypot(a[20] - b[20], a[21] - b[21]) + SG.WC * Math.abs(a[22] - b[22]);
  return d;
}
function sgFrameDist(x, y) { return sgHandDist(x[0], y[0]) + SG.WN * sgHandDist(x[1], y[1]); }

/* 두 움직임을 시간 맞춰 비교(DTW). 평균 거리와 맞춘 짝을 돌려줍니다. */
function sgDtw(A, B) {
  const n = A.length, m = B.length, INF = 1e9;
  const D = [], L = [], F = [];
  for (let i = 0; i <= n; i++) { D.push(new Array(m + 1).fill(INF)); L.push(new Array(m + 1).fill(0)); F.push(new Array(m + 1).fill(0)); }
  D[0][0] = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const c = sgFrameDist(A[i - 1], B[j - 1]);
      let bi = i - 1, bj = j - 1, b = D[i - 1][j - 1];
      if (D[i - 1][j] < b) { b = D[i - 1][j]; bi = i - 1; bj = j; }
      if (D[i][j - 1] < b) { b = D[i][j - 1]; bi = i; bj = j - 1; }
      D[i][j] = b + c; L[i][j] = L[bi][bj] + 1; F[i][j] = bi * (m + 1) + bj;
    }
  }
  const path = [];
  let i = n, j = m, guard = n + m + 2;
  while (i > 0 && j > 0 && guard-- > 0) { path.push([i - 1, j - 1]); const f = F[i][j]; i = Math.floor(f / (m + 1)); j = f % (m + 1); }
  return { d: D[n][m] / (L[n][m] || 1), path: path.reverse() };
}

/* 카메라 각도 차이에 대비한 견본 변형 5가지: 그대로, 2도씩 좌우로 돌림, 위쪽·아래쪽을 좌우로 살짝 넓힘 */
function sgVariant(seq, kind) {
  const th = kind === 1 ? 0.035 : kind === 2 ? -0.035 : 0;
  const c = Math.cos(th), s = Math.sin(th);
  const clamp = v => Math.min(1, Math.max(0, v));
  /* y 는 어깨 가운데 기준(얼굴 가운데보다 1.1 아래) */
  const wid = y => (kind === 3 ? 1 + 0.06 * clamp((2.0 - y) / 4.6) : kind === 4 ? 1 + 0.06 * clamp((y + 2.6) / 4.6) : 1);
  const tr = h => {
    if (!h) return 0;
    const k = wid(h[1]), o = [], n = Math.min(h.length, 22) & ~1;
    for (let i = 0; i < n; i += 2) { const x = h[i] * k, y = h[i + 1]; o.push(x * c - y * s, x * s + y * c); }
    for (let i = n; i < h.length; i++) o.push(h[i]);
    return o;
  };
  return seq.map(f => [tr(f[0]), tr(f[1])]);
}
const sgVarCache = {};
function sgVariants(id) {
  if (!sgVarCache[id]) { const t = WORD_TPL[id]; sgVarCache[id] = [0, 1, 2, 3, 4].map(k => (k ? sgVariant(t, k) : t)); }
  return sgVarCache[id];
}

function sgResample(seq, n) {
  if (seq.length <= n) return seq;
  const out = [];
  for (let i = 0; i < n; i++) out.push(seq[Math.round((i * (seq.length - 1)) / (n - 1))]);
  return out;
}

/* 내 손 견본(add 는 저장한 12장면을 돌려주고, 못 하면 null): 거울 연습에서 "내 견본으로 저장"을 누른 동작을 낱말마다 2개까지 이 기기에 둡니다.
   사전 견본과 함께 견주어서, 사전 영상과 내 몸·카메라가 달라 생기는 차이를 줄입니다. */
/* 2판(어깨 기준)부터 새 열쇠에 둡니다. 1판 견본은 숫자 꼴이 달라 쓰지 않습니다. */
const MYTPL_KEY = 'sueo.mytpl2', MYTPL_MAX = 2;
const MyTpl = {
  d: (() => { try { const v = JSON.parse(localStorage.getItem(MYTPL_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })(),
  get(id) { const a = MyTpl.d[id]; return Array.isArray(a) ? a : []; },
  count() { return Object.keys(MyTpl.d).filter(k => MyTpl.get(k).length).length; },
  pack(act) {
    const rd = h => (h ? h.map(v => Math.round(v * 100) / 100) : 0);
    return sgResample(act, 12).map(f => [rd(f[0]), rd(f[1])]);
  },
  add(id, act) {
    const seq = MyTpl.pack(act);
    MyTpl.d[id] = MyTpl.get(id).concat([seq]).slice(-MYTPL_MAX);
    return MyTpl.save() ? seq : null;
  },
  clear(id) { if (id) delete MyTpl.d[id]; else MyTpl.d = {}; return MyTpl.save(); },
  save() { try { localStorage.setItem(MYTPL_KEY, JSON.stringify(MyTpl.d)); return true; } catch (e) { return false; } }
};

/* 채점 기록: 거울 연습에서 채점할 때마다 낱말, 순위, 손 점 숫자(12장면)를 이 기기에 남깁니다(최근 300번).
   설정의 "채점 기록 내보내기"로 파일을 받아 보내 주면, 그 기록으로 채점 기준 값을 다시 맞춥니다. 영상은 남기지 않습니다. */
const GLOG_KEY = 'sueo.gradelog2', GLOG_MAX = 300;
const GradeLog = {
  list: (() => { try { const v = JSON.parse(localStorage.getItem(GLOG_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } })(),
  count() { return GradeLog.list.length; },
  add(rec) { GradeLog.list.push(rec); if (GradeLog.list.length > GLOG_MAX) GradeLog.list.splice(0, GradeLog.list.length - GLOG_MAX); return GradeLog.save(); },
  mark(at, key, val) { const r = GradeLog.list.find(x => x.at === at); if (r) { r[key] = val === undefined ? 1 : val; GradeLog.save(); } },
  /* "채점이 틀렸어요"로 고른 것을 셉니다(설정의 채점 기록 칸에 보여 줌). */
  wrongCount() { return GradeLog.list.filter(x => x.fb).length; },
  clear() { GradeLog.list = []; return GradeLog.save(); },
  save() {
    for (let i = 0; i < 3; i++) {
      try { localStorage.setItem(GLOG_KEY, JSON.stringify(GradeLog.list)); return true; }
      catch (e) { if (GradeLog.list.length < 20) return false; GradeLog.list.splice(0, Math.ceil(GradeLog.list.length / 3)); }
    }
    return false;
  },
  exportFile() {
    try {
      const d = { app: 'sueo-step', kind: 'gradelog', v: 2, at: new Date().toISOString(), words: Object.keys(WORD_TPL).length, sg: SG, list: GradeLog.list };
      const blob = new Blob([JSON.stringify(d)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `수어채점기록-${d.at.slice(0, 10).replace(/-/g, '')}-${GradeLog.list.length}번.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      return true;
    } catch (e) { return false; }
  }
};

/* 채점 때 견줄 낱말: 이 낱말, 배운 낱말, 이 낱말과 같은 단원 낱말, 그리고 모자라면 첫 단원부터 채워 40개 넘게.
   낱말 수가 늘어도, 아직 배우지 않은 비슷한 낱말 때문에 맞게 한 동작이 밀려나지 않게 합니다. */
const SG_POOL_MIN = 40;
function sgPool(id) {
  const has = k => !!WORD_TPL[k];
  const set = new Set([id]);
  const addW = w => { const it = typeof BY_W !== 'undefined' && BY_W[w]; if (it && has(it.id)) set.add(it.id); };
  try { Object.keys(P.items).forEach(k => { if (has(k)) set.add(k); }); } catch (e) { /* 기록 없음 */ }
  const units = typeof ALL_UNITS !== 'undefined' ? ALL_UNITS : [];
  units.forEach(u => { if (u.words && u.words.some(w => BY_W[w] && BY_W[w].id === id)) u.words.forEach(addW); });
  for (let i = 0; i < units.length && set.size < SG_POOL_MIN; i++) (units[i].words || []).forEach(w => { if (set.size < SG_POOL_MIN) addW(w); });
  return [...set];
}

/* 채점. frames: 찍은 장면들(null 은 든 손 없음). 돌려줌: { grade: 0 잘했어요 / 1 거의 맞아요 / 2 다시 해 봐요, rank, tips, parts } 또는 { none: 까닭 } */
/* 낱말 견본(사전 견본, 내 견본, 여러 사람이 보탠 대표 견본)과 견주어 가까운 차례로 늘어놓습니다. pool 이 없으면 낱말 전부와 견줍니다. */
function sgRank(act, pool) {
  const q = sgResample(act, 12);
  const best = {};
  (pool || Object.keys(WORD_TPL)).forEach(k => {
    let b = null;
    sgVariants(k).forEach(t => { const r = sgDtw(q, t); if (!b || r.d < b.d) b = { d: r.d, path: r.path, t }; });
    MyTpl.get(k).forEach(t => { const r = sgDtw(q, t); if (r.d < b.d) b = { d: r.d, path: r.path, t, mine: true }; });
    if (typeof CROWD_TPL !== 'undefined' && CROWD_TPL[k]) CROWD_TPL[k].forEach(t => { const r = sgDtw(q, t); if (r.d < b.d) b = { d: r.d, path: r.path, t, crowd: true }; });
    best[k] = b;
  });
  return { q, best, order: Object.keys(best).sort((a, b) => best[a].d - best[b].d) };
}
function sgScore(frames, id) {
  if (typeof WORD_TPL === 'undefined' || !WORD_TPL[id]) return { none: 'notpl' };
  const act = frames.filter(Boolean);
  if (act.length < 3) return { none: 'nohand' };
  /* 낱말 전부와 한 번 견주고, 그 순서에서 견줄 범위만 골라 냅니다(전체 순위는 채점 기록에 남김). */
  const all = sgRank(act), pool = new Set(sgPool(id));
  const q = all.q, best = all.best, order = all.order.filter(k => pool.has(k));
  const rankAll = all.order.indexOf(id) + 1;
  const rank = order.indexOf(id) + 1;
  const me = best[id], top = best[order[0]].d || 1e-6, ratio = me.d / top;
  /* 1등이거나, 3등 안이면서 1등과 거리가 15% 안이면 잘했어요. 8등 안이거나 35% 안이면 거의 맞아요. */
  const grade = rank === 1 || (rank <= 3 && ratio <= 1.15) ? 0 : rank <= 8 || ratio <= 1.35 ? 1 : 2;
  const topList = order.slice(0, 5).map(k => [k, Math.round(best[k].d * 1000) / 1000]);
  return Object.assign({ grade, rank, rankAll, dist: me.d, top: topList, pool: order.length, mine: !!me.mine, q }, sgTips(q, me.t, me.path, grade));
}

/* 앞 동작·뒤 동작 중 어느 쪽이 영상과 더 다른지. 견본이 4장면보다 짧거나 두 쪽 차이가 작으면 null */
function sgPhase(q, t, path) {
  const m = t.length;
  if (m < 4 || !path || !path.length) return null;
  const half = [{ d: 0, sh: 0, pos: 0, n: 0, k: 0 }, { d: 0, sh: 0, pos: 0, n: 0, k: 0 }];
  path.forEach(([i, j]) => {
    const h = half[j < m / 2 ? 0 : 1];
    h.d += sgFrameDist(q[i], t[j]); h.n++;
    const a = q[i][0], b = t[j][0];
    if (a && b) {
      let s2 = 0;
      for (let k = 2; k < 20; k++) { const d = a[k] - b[k]; s2 += d * d; }
      h.sh += Math.sqrt(s2 / 9); h.pos += Math.hypot(a[0] - b[0], a[1] - b[1]); h.k++;
    }
  });
  if (!half[0].n || !half[1].n) return null;
  const A = half[0].d / half[0].n, B = half[1].d / half[1].n;
  const hi = Math.max(A, B), lo = Math.min(A, B);
  if (hi < 0.6 || hi < lo * 1.4) return null;
  const w = A > B ? 0 : 1, h = half[w], name = w ? '뒤 동작' : '앞 동작', other = w ? '앞 동작' : '뒤 동작';
  const sh = h.k ? h.sh / h.k : 0, pos = h.k ? h.pos / h.k : 0;
  const what = !h.k ? '손이' : sh * 1.6 >= pos ? '손 모양이' : '손 위치가';
  return { part: name, tip: `${other}은 비슷해요. ${name}의 ${what} 영상과 달라요.` };
}

/* 어디가 다른지: 두 손, 손 모양, 위치, 움직임 */
function sgTips(q, t, path, grade) {
  const tips = [], parts = [];
  /* 앞 동작과 뒤 동작: 견본을 시간으로 반씩 나눠, 한쪽이 훨씬 다르면 그쪽을 짚어 줍니다. */
  const ph = sgPhase(q, t, path);
  if (grade && ph) { parts.push(ph.part); tips.push(ph.tip); }
  const two = s => s.filter(f => f[1]).length / s.length;
  const tq = two(q), tt = two(t);
  if (tt >= 0.5 && tq < 0.2) { parts.push('두 손'); tips.push('두 손을 함께 쓰는 수어예요. 다른 손도 화면에 보이게 해 보세요.'); }
  else if (tt < 0.2 && tq >= 0.5) { parts.push('두 손'); tips.push('한 손으로 하는 수어예요. 다른 손은 내려 두세요.'); }
  let sh = 0, dx = 0, dy = 0, n = 0;
  path.forEach(([i, j]) => {
    const a = q[i][0], b = t[j][0];
    if (!a || !b) return;
    let s = 0;
    for (let k = 2; k < 20; k++) { const d = a[k] - b[k]; s += d * d; }
    sh += Math.sqrt(s / 9); dx += a[0] - b[0]; dy += a[1] - b[1]; n++;
  });
  if (n) {
    sh /= n; dx /= n; dy /= n;
    if (sh > 0.45) { parts.push('손 모양'); tips.push('손 모양이 영상과 달라요. 손가락을 어떻게 펴고 굽히는지 다시 봐 주세요.'); }
    if (Math.hypot(dx, dy) > 0.8) {
      parts.push('위치');
      if (Math.abs(dy) >= Math.abs(dx)) tips.push(dy > 0 ? '손 위치가 영상보다 낮아요. 조금 더 위에서 해 보세요.' : '손 위치가 영상보다 높아요. 조금 더 아래에서 해 보세요.');
      else tips.push(dx > 0 ? '손이 영상보다 몸 바깥쪽에 있어요. 조금 더 몸 가까이에서 해 보세요.' : '손이 영상보다 몸 안쪽에 있어요. 조금 더 바깥쪽에서 해 보세요.');
    }
  }
  const mv = s => { const a = s.find(f => f[0]), b = [...s].reverse().find(f => f[0]); return a && b ? [b[0][0] - a[0][0], b[0][1] - a[0][1]] : [0, 0]; };
  const mq = mv(q), mt = mv(t), lt = Math.hypot(mt[0], mt[1]), lq = Math.hypot(mq[0], mq[1]);
  if (lt > 0.7) {
    const cos = lq > 0.01 ? (mq[0] * mt[0] + mq[1] * mt[1]) / (lq * lt) : 0;
    if (lq < 0.35 * lt) { parts.push('움직임'); tips.push('움직임이 작아요. 영상처럼 손을 크게 움직여 보세요.'); }
    else if (cos < 0.3) { parts.push('움직임'); tips.push('손을 움직이는 방향이 영상과 달라요.'); }
  }
  return { tips: tips.slice(0, 2), parts };
}

const SG_LABEL = ['잘했어요', '거의 맞아요', '다시 해 봐요'];
/* 앞뒤로 손이 거의 멈춰 있던 장면을 덜어 냅니다(한쪽에서 30%까지, 적어도 6장면은 남김). */
function sgTrim(act) {
  if (act.length <= 8) return act;
  const mv = (a, b) => (a[0] && b[0] ? Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]) : 1);
  const cut = Math.floor(act.length * 0.3);
  let s = 0, e = act.length - 1;
  while (s < cut && e - s > 6 && mv(act[s], act[s + 1]) < 0.05) s++;
  while (act.length - 1 - e < cut && e - s > 6 && mv(act[e], act[e - 1]) < 0.05) e--;
  return act.slice(s, e + 1);
}
const r3 = x => Math.round(x * 1000) / 1000;
const Grader = {
  gen: 0, diag: null,
  stop() { Grader.gen++; },
  can(it) { return !!(it && typeof WORD_TPL !== 'undefined' && WORD_TPL[it.id]); },
  /* 진단 파일: 손 점 좌표와 채점 결과만 담습니다(영상은 담지 않음). */
  saveDiag() {
    const d = Grader.diag; if (!d) return;
    try {
      const blob = new Blob([JSON.stringify(d)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `수어채점-${d.word}-${d.at.slice(0, 16).replace(/[-:T]/g, '')}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { toast('진단 파일을 만들지 못했어요', 'err'); }
  },
  run(o) { Grader.busy = true; return Grader.go(o).finally(() => { Grader.busy = false; }); },
  async go(o) {
    const g = ++Grader.gen, box = o.box, btn = o.btn;
    const alive = () => g === Grader.gen && o.video.isConnected;
    const say = (html, cls) => { if (alive()) { box.className = 'cp-res col' + (cls ? ' ' + cls : ''); box.innerHTML = html; } };
    if (btn) btn.disabled = true;
    const done = () => { if (btn && alive()) { btn.disabled = false; btn.querySelector('span').textContent = '다시 채점 받기'; } };
    say('<span class="dim">채점을 준비하고 있어요. 처음에는 조금 걸려요.</span>');
    try { await Promise.all([Hands.load(), Face.load()]); }
    catch (e) { say('<span class="dim">채점 기능을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</span>'); if (btn) btn.disabled = false; return; }
    if (!alive()) return;
    const v = o.video, W = () => v.videoWidth || 640, H = () => v.videoHeight || 480;
    let face = null, faceAt = -1e9;
    /* 한 장면 읽기: 얼굴과 손을 찾고, 든 손이 있으면 장면 하나를 돌려줌 */
    const read = t => {
      const lms = Hands.find(v, t), d = Face.find(v, t);
      if (d) { face = d; faceAt = t; }
      Framer.hands(lms, t);
      if (o.canvas) Hands.draw(o.canvas, v, lms.length ? { raw: lms } : null);
      const seen = t - faceAt < 600, PL = Face.body(v, t);
      const f = face && lms.length ? sgFrame(lms, face, PL, W(), H(), Hands.flip()) : null;
      return { lms, seen, body: !!PL, PL, f };
    };
    const live = (el, x) => {
      if (!el) return;
      const hn = x.lms.length;
      el.className = 'sg-live' + (x.seen && hn ? ' on' : ' warn');
      el.textContent = (!x.seen ? '얼굴이 안 보여요' : x.body || !Face.pd ? '얼굴 보임' : '어깨가 안 보여요') + ' · ' + (hn ? `손 ${hn}개 보임` : '손이 안 보여요');
    };
    /* 1) 3, 2, 1 */
    for (let n = 3; n > 0; n--) {
      say(`<b class="cp-mid num">${n}</b><span class="dim">얼굴과 손이 함께 보이게 서 주세요</span><span class="sg-live"></span>`);
      const el = box.querySelector('.sg-live'), until = performance.now() + 700;
      while (performance.now() < until) {
        if (!alive()) return;
        if (v.readyState >= 2) { try { live(el, read(performance.now())); } catch (e) { /* 계속 */ } }
        await new Promise(r => setTimeout(r, 120));
      }
    }
    /* 2) 손을 들면 시작, 내리면 끝(최대 5초). 4초 안에 손을 들지 않으면 그만 */
    say('<b class="cp-mid">손을 들고 시작하세요</b><span class="sg-bar"><i></i></span><span class="sg-live"></span>');
    const bar = box.querySelector('.sg-bar i'), el = box.querySelector('.sg-live'), title = box.querySelector('.cp-mid');
    const frames = [], ticks = [];
    let t0 = performance.now(), start = 0, last = 0, down = 0, sawFace = false;
    /* 손 명령(시작 수어 등)으로 채점을 시작했으면, 명령하던 손이 찍히지 않게 손을 한 번 내린 뒤에 시작합니다. */
    let waitDown = typeof HandIn !== 'undefined' && t0 - HandIn.firedAt < 4000 ? 1 : 0;
    if (waitDown && title) title.textContent = '손을 내렸다가 들고 시작하세요';
    await new Promise(res => {
      const tick = () => {
        if (!alive()) { res(); return; }
        const t = performance.now();
        if (t - last >= 90 && v.readyState >= 2) {
          last = t;
          try {
            const x = read(t);
            live(el, x);
            if (x.seen) sawFace = true;
            if (waitDown) {
              /* 무릎이나 책상에 둔 손은 화면에 보여도 내린 것으로 봅니다. */
              waitDown = (x.f ? x.f[0][1] < 1.4 : x.lms.length && !x.seen) ? 1 : waitDown + 1;
              if (waitDown >= 3) { waitDown = 0; t0 = t; if (title) title.textContent = '손을 들고 시작하세요'; }
            } else if (!start && x.f) { start = t; if (title) title.textContent = '따라 하는 중'; }
            if (start) {
              frames.push(x.f);
              ticks.push({ t: Math.round(t - start), face: face ? face.map(r3) : null, pose: x.PL ? [11, 12, 13, 14, 15, 16].map(i => [r3(x.PL[i].x), r3(x.PL[i].y)]) : null, hands: x.lms.map(P => P.map(p => [r3(p.x), r3(p.y), r3(p.z || 0)])) });
              down = x.f ? 0 : down + 1;
            }
          } catch (e) { /* 한 장면을 못 읽어도 계속 */ }
        }
        if (start && bar) bar.style.width = Math.min(100, ((t - start) / 5000) * 100) + '%';
        if (!start && t - t0 > (waitDown ? 8000 : 4000)) { res(); return; }
        if (start && (t - start >= 5000 || (down >= 6 && frames.length - down >= 8))) { res(); return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (!alive()) return;
    if (o.canvas) Hands.draw(o.canvas, v, null);
    const act = sgTrim(frames.filter(Boolean));
    const r = start ? sgScore(act, o.it.id) : { none: 'nohand' };
    const logAt = new Date().toISOString();
    if (!r.none) {
      const rd = h => (h ? h.map(x => Math.round(x * 100) / 100) : 0);
      GradeLog.add({ at: logAt, id: o.it.id, grade: r.grade, rank: r.rank, rankAll: r.rankAll, pool: r.pool, dist: r3(r.dist), mine: r.mine ? 1 : 0, top: r.top.slice(0, 3), hand: (typeof S !== 'undefined' && S.hand) || '', q: r.q.map(f => [rd(f[0]), rd(f[1])]) });
    }
    Grader.diag = {
      app: 'sueo-step', kind: 'grade', word: o.it.w, id: o.it.id, at: new Date().toISOString(),
      size: [W(), H()], flip: !!Hands.flip(), hand: (typeof S !== 'undefined' && S.hand) || '',
      result: r.none ? { none: r.none } : { grade: r.grade, rank: r.rank, rankAll: r.rankAll, dist: r3(r.dist), top: r.top, pool: r.pool, mine: r.mine },
      frames: ticks
    };
    const diagBtn = `<button class="btn sm quiet sg-diag" type="button">${ic('download')}<span>진단 파일 받기</span></button>`;
    const wrongBtn = `<button class="btn sm quiet sg-wrong" type="button">${ic('circle-help')}<span>채점이 틀렸어요</span></button>`;
    if (r.none) {
      say(`<span class="dim">${r.none === 'nohand' ? (sawFace ? '손이 잘 보이지 않았어요. 손을 가슴 높이까지 들고 해 보세요.' : '얼굴이 화면에 보이지 않았어요. 얼굴과 손이 함께 보이게 해 주세요.') : '이 표현은 아직 채점할 수 없어요.'}</span>${r.none === 'nohand' ? diagBtn : ''}`);
    } else {
      const tip = r.tips.length ? r.tips.map(x => `<span class="dim">${esc(x)}</span>`).join('') : `<span class="dim">${r.grade === 0 ? '손 모양, 위치, 움직임이 영상과 비슷해요.' : '영상을 한 번 더 보고 따라 해 보세요.'}</span>`;
      const n = MyTpl.get(o.it.id).length;
      const myBtn = `<button class="btn sm quiet sg-mine" type="button">${ic('hand')}<span>${n ? '내 견본 바꾸기' : '이 동작을 내 견본으로'}</span></button>`;
      say(`<b class="cp-mid">${SG_LABEL[r.grade]}</b>${r.parts.length ? `<span class="sg-parts">다른 곳: ${esc(r.parts.join(', '))}</span>` : ''}${tip}<span class="sg-acts">${wrongBtn}${myBtn}${diagBtn}</span>`, r.grade === 0 ? 'ok' : '');
    }
    const db = box.querySelector('.sg-diag'); if (db) db.onclick = Grader.saveDiag;
    /* 함께 모으기: 동의한 사람의 동작 중 1~3위로 잘 맞은 것만 자동으로 보냅니다(한 낱말에 기기당 2개까지). */
    let shared = null, wrongFalse = false;
    if (!r.none && r.rank <= 3 && typeof Crowd !== 'undefined' && Crowd.on()) {
      shared = Crowd.send(o.it.id, MyTpl.pack(act), r.rank).then(slot => {
        if (!slot) return 0;
        /* 보내는 사이에 "틀리게 했는데 맞았대요"를 눌렀으면 바로 지웁니다. */
        if (wrongFalse) { Crowd.unsend(o.it.id, slot - 1); return 0; }
        GradeLog.mark(logAt, 'shared'); return slot;
      });
    }
    /* 채점이 틀렸어요: 두 가지 중 하나를 고르면 채점 기록에 남깁니다(이 기기에만). 내보낸 기록으로 채점 기준을 맞춥니다.
       잘못 맞았다고 한 동작이 견본 모으기로 이미 보내졌다면 서버에서 지웁니다. */
    const wb = box.querySelector('.sg-wrong');
    if (wb) wb.onclick = () => {
      const acts = wb.parentNode;
      acts.innerHTML = `<span class="sg-ask one">어떻게 틀렸나요?</span>
        <button class="btn sm sg-fb" type="button" data-fb="miss"><span>맞게 했는데 틀렸대요</span></button>
        <button class="btn sm sg-fb" type="button" data-fb="false"><span>틀리게 했는데 맞았대요</span></button>`;
      acts.onclick = e => {
        const b = e.target.closest('.sg-fb'); if (!b) return;
        GradeLog.mark(logAt, 'fb', b.dataset.fb);
        if (b.dataset.fb === 'false') {
          wrongFalse = true;
          if (shared) shared.then(slot => { if (slot) { Crowd.unsend(o.it.id, slot - 1); GradeLog.mark(logAt, 'shared', 0); } });
        }
        acts.onclick = null;
        acts.innerHTML = '<span class="sg-ask">알려 주셔서 고마워요. 채점 기록에 남겼어요.</span>';
        /* 1~3위로 맞은 동작은 이미 저절로 보냈으므로, 그 밖의 것만 보냅니다. */
        if (b.dataset.fb === 'miss' && r.rank > 3 && typeof Crowd !== 'undefined') {
          Crowd.send(o.it.id, MyTpl.pack(act), r.rank).then(slot => {
            if (!slot) return;
            GradeLog.mark(logAt, 'shared');
            const el = acts.querySelector('.sg-ask'); if (el) el.textContent = '알려 주셔서 고마워요. 이 동작을 견본으로 보냈어요.';
          });
        }
      };
    };
    /* 영상을 보고 제대로 했는데 점수가 낮을 때 누르면, 다음 채점부터 이 동작도 견본으로 씁니다. */
    const mb = box.querySelector('.sg-mine');
    if (mb) mb.onclick = () => {
      const seq = MyTpl.add(o.it.id, act);
      if (!seq) { toast('내 견본을 저장하지 못했어요', 'err'); return; }
      GradeLog.mark(logAt, 'saved');
      mb.disabled = true; mb.querySelector('span').textContent = '내 견본으로 저장함';
      toast(`${o.it.w} 내 견본을 저장했어요. 다음 채점부터 함께 써요.`);
    };
    done();
    return r;
  }
};

/* 수어 알아맞히기: 손을 들면 찍기 시작하고 내리면(최대 5초) 멈춰서, 낱말 견본 전부와 견주어 가장 비슷한 낱말을 알려 줍니다.
   손을 내렸다가 다시 들 때마다 되풀이합니다. 카메라 화면은 이 기기 안에서만 씁니다. */
const Guesser = {
  gen: 0,
  stop() { Guesser.gen++; },
  async start(o) {
    const g = ++Guesser.gen;
    const alive = () => g === Guesser.gen && o.video.isConnected;
    await Promise.all([Hands.load(), Face.load()]);
    if (!alive()) return;
    const v = o.video;
    let face = null, faceAt = -1e9, last = 0, rec = null, down = 0, needDown = false;
    const end = () => {
      const act = sgTrim(rec.frames.filter(Boolean));
      rec = null; down = 0;
      if (act.length < 4) { o.onState('short'); return; }
      const r = sgRank(act);
      o.onResult({ top: r.order.slice(0, 3).map(k => ({ id: k, d: r.best[k].d })) });
    };
    const tick = () => {
      if (!alive()) return;
      const t = performance.now();
      if (t - last >= 90 && v.readyState >= 2) {
        last = t;
        try {
          const lms = Hands.find(v, t), d = Face.find(v, t);
          if (d) { face = d; faceAt = t; }
          Framer.hands(lms, t);
          if (o.canvas) Hands.draw(o.canvas, v, lms.length ? { raw: lms } : null);
          const PL = Face.body(v, t);
          const f = face && lms.length ? sgFrame(lms, face, PL, v.videoWidth || 640, v.videoHeight || 480, Hands.flip()) : null;
          o.onLive({ seen: t - faceAt < 600, hands: lms.length });
          if (needDown) { down = f ? 0 : down + 1; if (down >= 3) { needDown = false; down = 0; } }
          else if (!rec) { if (f) { rec = { frames: [f], t0: t }; down = 0; o.onState('rec'); } }
          else {
            rec.frames.push(f);
            down = f ? 0 : down + 1;
            if (down >= 6) end();
            else if (t - rec.t0 >= 5000) { end(); needDown = true; down = 0; }
          }
        } catch (e) { /* 한 장면을 못 읽어도 계속 */ }
      }
      requestAnimationFrame(tick);
    };
    o.onState('idle');
    requestAnimationFrame(tick);
  }
};

/* 카메라 맞추기 안내: 몸을 틀에 맞추지 않아도 됩니다. 채점은 얼굴을 기준으로 손 위치를 재므로,
   얼굴이 안 보이거나 너무 멀고 가까울 때, 손이 화면 끝에 걸렸을 때만 짧게 알려 줍니다. */
function frameCheck(face, W, H) {
  if (!face) return { ok: false, msg: '얼굴이 화면에 보이게 해 주세요' };
  const w = face[2] / H, x = face[0] / W, y = face[1] / H;
  if (w > 0.3) return { ok: false, msg: '조금 뒤로 물러나 주세요' };
  if (w < 0.045) return { ok: false, msg: '조금 더 가까이 와 주세요' };
  if (x < 0.15 || x > 0.85) return { ok: false, msg: '화면 가운데 쪽으로 와 주세요' };
  if (y > 0.6) return { ok: false, msg: '얼굴이 화면 위쪽에 오게 해 주세요' };
  return { ok: true, msg: '얼굴이 보여요. 손을 들고 해 보세요' };
}
/* 손 점이 화면 끝에 닿았는지(손가락이 잘려 보이는지) */
function handsAtEdge(lms) {
  const m = 0.012;
  return (lms || []).some(P => P.some(p => p.x < m || p.x > 1 - m || p.y < m || p.y > 1 - m));
}
const Framer = {
  gen: 0, hint: '', edgeAt: -1e9,
  stop() { Framer.gen++; $$('.fg').forEach(x => x.remove()); },
  /* 채점·알아맞히기 쪽에서 찾은 손 점을 알려 주면, 손이 화면 끝에 걸렸을 때 안내합니다. */
  hands(lms, t) { if (handsAtEdge(lms)) Framer.edgeAt = t; },
  async start(video, host) {
    Framer.stop();
    const g = Framer.gen;
    Framer.edgeAt = -1e9;
    const el = document.createElement('div');
    el.className = 'fg';
    el.innerHTML = '<span class="fg-msg">카메라를 준비하고 있어요</span>';
    host.appendChild(el);
    const msg = el.querySelector('.fg-msg');
    try { await Face.load(); } catch (e) { el.remove(); return; }
    let face = null, at = -1e9;
    const tick = () => {
      if (g !== Framer.gen || !el.isConnected || !video.isConnected) { el.remove(); return; }
      if (video.readyState >= 2) {
        try {
          const t = performance.now(), d = Face.find(video, t);
          if (d) { face = d; at = t; }
          let r = frameCheck(t - at < 800 ? face : null, video.videoWidth || 640, video.videoHeight || 480);
          if (r.ok && t - Framer.edgeAt < 1200) r = { ok: false, msg: '손이 화면 밖으로 나갔어요' };
          el.classList.toggle('ok', r.ok);
          const m = r.ok && Framer.hint ? Framer.hint : r.msg;
          if (msg.textContent !== m) msg.textContent = m;
        } catch (e) { /* 계속 */ }
      }
      setTimeout(tick, 250);
    };
    tick();
  }
};
function cameraGuideSheet() {
  Sheet.open('카메라 맞추는 법', `<div class="how"><ol>
    <li>휴대폰을 가슴 높이에 세워 두세요. 손에 들지 말고 어딘가에 기대어 두면 좋아요.</li>
    <li>얼굴과 두 손이 함께 보이게 서세요. 팔을 옆으로 뻗어도 손이 화면 안에 있으면 충분해요.</li>
    <li>몸을 정해진 자리에 맞출 필요는 없어요. 채점은 얼굴을 기준으로 손 위치를 재요.</li>
    <li>밝은 곳에서 해 주세요. 뒤에 창문이 있으면 손이 어둡게 보여요.</li>
    <li>손이 화면 밖으로 나가거나 얼굴이 안 보이면 화면 위쪽에 알려 드려요.</li>
  </ol></div>`);
}
function firstCameraGuide() { if (!S.camGuide) { S.camGuide = true; saveS(); cameraGuideSheet(); } }
