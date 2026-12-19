'use strict';
/* 거울 연습 채점.
   3초 동안 내 손과 얼굴 위치를 찍어, 사전 영상에서 뽑은 움직임 견본(WORD_TPL, words-default.js)과 비교합니다.
   카메라 화면은 이 기기 안에서만 쓰고 어디로도 보내지 않습니다.
   얼굴 위치 찾기: MediaPipe 얼굴 찾기(blaze_face_short_range, Apache 2.0). 표정은 채점하지 않습니다. */

const Face = {
  fd: null, loading: null,
  load() {
    if (Face.fd) return Promise.resolve(Face.fd);
    if (Face.loading) return Face.loading;
    Face.loading = Hands.load().then(async () => {
      const V = window.Vision;
      const fs = await V.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm', location.href).href.replace(/\/$/, ''));
      const make = d => V.FaceDetector.createFromOptions(fs, { baseOptions: { modelAssetPath: 'vendor/mediapipe/blaze_face_short_range.tflite', delegate: d }, runningMode: 'VIDEO', minDetectionConfidence: 0.4 });
      let fd;
      try { fd = await make('GPU'); } catch (e) { fd = await make('CPU'); }
      Face.fd = fd;
      return fd;
    }).catch(e => { Face.loading = null; throw e; });
    return Face.loading;
  }
};

/* 손 하나를 숫자 20개로: 손목 위치(얼굴 가운데 기준, 얼굴 폭 단위) 2개 + 손가락 점 9개(손목 기준, 손바닥 크기 단위) 18개 */
const SG_KEY = [4, 5, 8, 9, 12, 13, 16, 17, 20];
const SG_ACT = 3.3;
function sgHand(P, W, H, fl, f) {
  const pt = i => [(fl ? 1 - P[i].x : P[i].x) * W, P[i].y * H];
  const w = pt(0), m = pt(9);
  const s = Math.hypot(m[0] - w[0], m[1] - w[1]) || 1;
  const v = [(w[0] - f[0]) / f[2], (w[1] - f[1]) / f[2]];
  SG_KEY.forEach(i => { const p = pt(i); v.push((p[0] - w[0]) / s, (p[1] - w[1]) / s); });
  return v;
}
/* 한 장면: [주로 쓰는 손, 다른 손]. 내린 손(얼굴 아래로 멀리)은 뺍니다. 든 손이 없으면 null */
function sgFrame(hands, face, W, H, fl) {
  const f = [fl ? W - face[0] : face[0], face[1], face[2]];
  const hs = hands.map(P => ({ x: fl ? 1 - P[0].x : P[0].x, v: sgHand(P, W, H, fl, f) }))
    .filter(h => h.v[1] < SG_ACT).sort((a, b) => b.x - a.x);
  if (!hs.length) return null;
  return [hs[0].v, hs[1] ? hs[1].v : 0];
}

const SG = { WP: 0.5, WS: 1, P: 1.2, WN: 0.7 };
function sgHandDist(a, b) {
  if (!a && !b) return 0;
  if (!a || !b) return SG.P;
  const pos = Math.hypot(a[0] - b[0], a[1] - b[1]);
  let s = 0;
  for (let i = 2; i < 20; i++) { const k = a[i] - b[i]; s += k * k; }
  return SG.WP * pos + SG.WS * Math.sqrt(s / 9);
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
  const wid = y => (kind === 3 ? 1 + 0.06 * clamp((3.1 - y) / 4.6) : kind === 4 ? 1 + 0.06 * clamp((y + 1.5) / 4.6) : 1);
  const tr = h => {
    if (!h) return 0;
    const k = wid(h[1]), o = [];
    for (let i = 0; i < 20; i += 2) { const x = h[i] * k, y = h[i + 1]; o.push(x * c - y * s, x * s + y * c); }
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

/* 채점. frames: 찍은 장면들(null 은 든 손 없음). 돌려줌: { grade: 0 잘했어요 / 1 거의 맞아요 / 2 다시 해 봐요, rank, tips, parts } 또는 { none: 까닭 } */
function sgScore(frames, id) {
  if (typeof WORD_TPL === 'undefined' || !WORD_TPL[id]) return { none: 'notpl' };
  const act = frames.filter(Boolean);
  if (act.length < 3) return { none: 'nohand' };
  const q = sgResample(act, 12);
  const best = {};
  Object.keys(WORD_TPL).forEach(k => {
    let b = null;
    sgVariants(k).forEach(t => { const r = sgDtw(q, t); if (!b || r.d < b.d) b = { d: r.d, path: r.path, t }; });
    best[k] = b;
  });
  const order = Object.keys(best).sort((a, b) => best[a].d - best[b].d);
  const rank = order.indexOf(id) + 1;
  const grade = rank === 1 ? 0 : rank <= 3 ? 1 : 2;
  const me = best[id];
  return Object.assign({ grade, rank, dist: me.d }, sgTips(q, me.t, me.path, grade));
}

/* 어디가 다른지: 두 손, 손 모양, 위치, 움직임 */
function sgTips(q, t, path) {
  const tips = [], parts = [];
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
const Grader = {
  gen: 0,
  stop() { Grader.gen++; },
  can(it) { return !!(it && typeof WORD_TPL !== 'undefined' && WORD_TPL[it.id]); },
  async run(o) {
    const g = ++Grader.gen, box = o.box, btn = o.btn;
    const alive = () => g === Grader.gen && o.video.isConnected;
    const say = (html, cls) => { if (alive()) { box.className = 'cp-res col' + (cls ? ' ' + cls : ''); box.innerHTML = html; } };
    if (btn) btn.disabled = true;
    const done = () => { if (btn && alive()) { btn.disabled = false; btn.querySelector('span').textContent = '다시 채점 받기'; } };
    say('<span class="dim">채점을 준비하고 있어요. 처음에는 조금 걸려요.</span>');
    try { await Promise.all([Hands.load(), Face.load()]); }
    catch (e) { say('<span class="dim">채점 기능을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</span>'); if (btn) btn.disabled = false; return; }
    if (!alive()) return;
    for (let n = 3; n > 0; n--) {
      say(`<b class="cp-mid num">${n}</b><span class="dim">영상처럼 따라 할 준비를 하세요</span>`);
      await new Promise(r => setTimeout(r, 700));
      if (!alive()) return;
    }
    const frames = [], v = o.video, end = performance.now() + 3000;
    let last = 0, face = null;
    say('<b class="cp-mid">따라 하는 중</b><span class="sg-bar"><i></i></span>');
    const bar = box.querySelector('.sg-bar i');
    await new Promise(res => {
      const tick = () => {
        if (!alive()) { res(); return; }
        const t = performance.now();
        if (bar) bar.style.width = Math.min(100, 100 - ((end - t) / 3000) * 100) + '%';
        if (t - last >= 90 && v.readyState >= 2) {
          last = t;
          try {
            const r = Hands.lm.detectForVideo(v, t), fr = Face.fd.detectForVideo(v, t);
            const d = fr && fr.detections && fr.detections[0];
            if (d && d.boundingBox) { const b = d.boundingBox; face = [b.originX + b.width / 2, b.originY + b.height / 2, b.width]; }
            const W = v.videoWidth || 640, H = v.videoHeight || 480;
            if (o.canvas) Hands.draw(o.canvas, v, r && r.landmarks && r.landmarks.length ? { raw: r.landmarks } : null);
            if (face && r && r.landmarks) frames.push(r.landmarks.length ? sgFrame(r.landmarks, face, W, H, Hands.flip()) : null);
          } catch (e) { /* 한 장면을 못 읽어도 계속 */ }
        }
        if (t >= end) { res(); return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (!alive()) return;
    if (o.canvas) Hands.draw(o.canvas, v, null);
    const r = sgScore(frames, o.it.id);
    if (r.none) {
      say(`<span class="dim">${r.none === 'nohand' ? (face ? '손이 잘 보이지 않았어요. 손을 가슴 높이까지 들고 해 보세요.' : '얼굴이 화면에 보이지 않았어요. 얼굴과 손이 함께 보이게 해 주세요.') : '이 표현은 아직 채점할 수 없어요.'}</span>`);
      done();
      return;
    }
    const tip = r.tips.length ? r.tips.map(x => `<span class="dim">${esc(x)}</span>`).join('') : `<span class="dim">${r.grade === 0 ? '손 모양, 위치, 움직임이 영상과 비슷해요.' : '영상을 한 번 더 보고 따라 해 보세요.'}</span>`;
    say(`<b class="cp-mid">${SG_LABEL[r.grade]}</b>${r.parts.length ? `<span class="sg-parts">다른 곳: ${esc(r.parts.join(', '))}</span>` : ''}${tip}`, r.grade === 0 ? 'ok' : '');
    done();
  }
};
