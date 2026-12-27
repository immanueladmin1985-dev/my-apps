/* 마스터 모드: 찍은 영상에서 손과 팔의 점을 읽어 동작의 초안(장면 목록)을 만듭니다.
   모두 이 기기 안에서 하고, 영상은 어디로도 보내지 않습니다. 손 찾기와 몸 자세 찾기는 카메라 연습에 쓰는 것과 같습니다. */
const FPS = 15, SIDE = 1280;

/* ---------- 영상 읽기 ---------- */
const evt = (el, name, ms) => new Promise((ok, no) => {
  const end = f => () => { clearTimeout(t); el.removeEventListener(name, a); el.removeEventListener('error', b); f(); };
  const a = end(ok), b = end(() => no(new Error('video ' + name))), t = setTimeout(b, ms); el.addEventListener(name, a); el.addEventListener('error', b);
});
export async function openVideo(url) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  if (v.readyState < 2) await evt(v, 'loadeddata', 20000);
  /* 방금 찍은 영상은 길이가 적혀 있지 않은 때가 있어, 끝으로 한 번 보내서 길이를 알아냅니다. */
  if (!isFinite(v.duration)) { const w = evt(v, 'seeked', 10000); v.currentTime = 1e7; await w.catch(() => {}); if (!isFinite(v.duration)) throw new Error('length'); const z = evt(v, 'seeked', 10000); v.currentTime = 0; await z; }
  return v;
}
/* 한 번 준비한 것은 고치는 화면을 닫을 때까지 다시 씁니다(만들고 닫기를 되풀이하면 기기의 메모리가 모자라집니다). */
let eye = null, clock = 0;
export function closeEyes() { const e = eye; eye = null; if (e) e.then(x => x.close()).catch(() => {}); }
const eyes = () => eye || (eye = openEyes().catch(e => { eye = null; throw e; }));
async function openEyes() {
  await Hands.load(); /* 손 찾기 파일을 함께 씁니다 */
  const V = window.Vision, fs = await V.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm', location.href).href.replace(/\/$/, ''));
  const make = async (K, model, more) => { const o = d => ({ baseOptions: { modelAssetPath: 'vendor/mediapipe/' + model, delegate: d }, runningMode: 'VIDEO', ...more }); try { return await K.createFromOptions(fs, o('GPU')); } catch (e) { return K.createFromOptions(fs, o('CPU')); } };
  const hand = await make(V.HandLandmarker, 'hand_landmarker.task', { numHands: 2, minHandDetectionConfidence: 0.35, minHandPresenceConfidence: 0.35, minTrackingConfidence: 0.35 });
  const pose = await make(V.PoseLandmarker, 'pose_landmarker_lite.task', { numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4 });
  return { hand, pose, close() { for (const m of [hand, pose]) try { m.close(); } catch (e) {} } };
}
/* 손 찾기가 본 오른손·왼손과 그 자신 있는 정도 */
const sideOf = c => (c && c[0] ? [c[0].categoryName === 'Left' ? 'L' : 'R', Math.round(c[0].score * 100) / 100] : null);
const P3 = a => a.map(p => [p.x, p.y, p.z, p.visibility == null ? 1 : p.visibility]);
/* 영상 url 의 from~to 초를 읽습니다. step(몇 번째, 모두) 를 부르고, stop.now 가 참이 되면 그만둡니다. */
export async function scan(url, from, to, step, stop) {
  const v = await openVideo(url), out = [];
  try {
    const see = await eyes(), t0 = clock + 1000;
    const s = Math.min(1, SIDE / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
    const g = c.getContext('2d', { willReadFrequently: true }), n = Math.max(2, Math.round((Math.min(to, v.duration) - from) * FPS));
    for (let i = 0; i < n; i++) {
      if (stop && stop.now) return null;
      const t = Math.min(from + i / FPS, Math.max(0, v.duration - 0.04));
      if (Math.abs(v.currentTime - t) > 0.001) { const w = evt(v, 'seeked', 10000); v.currentTime = t; await w; }
      g.drawImage(v, 0, 0, c.width, c.height);
      const ts = clock = t0 + Math.round((i * 1000) / FPS), p = see.pose.detectForVideo(c, ts), h = see.hand.detectForVideo(c, ts);
      out.push({ p: p.landmarks && p.landmarks[0] ? P3(p.landmarks[0]) : null, w: p.worldLandmarks && p.worldLandmarks[0] ? P3(p.worldLandmarks[0]) : null, h: (h.landmarks || []).map((l, k) => ({ l: P3(l), w: P3(h.worldLandmarks[k]), s: sideOf((h.handedness || h.handednesses || [])[k]) })) });
      step(i + 1, n);
      await new Promise(ok => setTimeout(ok, 0));
    }
    return { aspect: c.width / c.height, frames: out };
  } finally { v.removeAttribute('src'); v.load(); }
}

/* ---------- 셈 ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u), mid = l => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), r2 = x => Math.round(x * 100) / 100;
/* 손가락 마디 열다섯 개의 방향(엄지 쪽, 손끝 쪽, 손바닥 쪽) */
const SEG = [0, 1, 2, 3, 4].flatMap(k => [1, 2, 3].map(j => [k * 4 + j, k * 4 + j + 1]));
const dirs = pts => SEG.map(([a, b]) => nrm(sub(pts[b], pts[a])));
const WEI = SEG.map((_, i) => (i < 3 ? [0.5, 0.8, 0.8][i] : [1.1, 1, 0.8][i % 3]));

/* 읽은 점을 손마다 자리, 손바닥 방향, 손끝 방향, 손가락 모양의 줄로 바꿉니다. 자리의 단위는 어깨 너비입니다. */
export function tracks(raw, swap) {
  const F = raw.frames, A = raw.aspect, ok = F.filter(f => f.p && f.p[11][3] > 0.5 && f.p[12][3] > 0.5);
  if (ok.length < Math.max(4, F.length * 0.4)) return null;
  const U = mid(ok.map(f => Math.hypot((f.p[11][0] - f.p[12][0]) * A, f.p[11][1] - f.p[12][1])));
  const at = (q, S) => [((q[0] - S[0]) * A) / U, (S[1] - q[1]) / U];
  /* 얼굴 높이: 사람마다 목과 얼굴 길이가 달라서 입, 코, 눈의 높이를 기준 인물에 맞춥니다. */
  const up = k => mid(ok.map(f => { const S = mix(f.p[11], f.p[12], 0.5); return k.reduce((s, i) => s + (S[1] - f.p[i][1]) / U, 0) / k.length; }));
  const my = up([9, 10]), ny = up([0]), ey = up([2, 5]), T = [[-1.2, -1.12], [0, 0.07], [my, 0.5], [Math.max(ny, my + 0.02), 0.605], [Math.max(ey, my + 0.05), 0.716], [ey + (ey - my) * 1.4, 1.02]];
  const high = y => { if (y <= T[0][0]) return y + 0.08; for (let i = 1; i < T.length; i++) if (y <= T[i][0] || i === T.length - 1) { const [a, b] = [T[i - 1], T[i]]; return a[1] + ((y - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return y; };
  let S0 = null;
  const rows = F.map(f => {
    const o = { R: null, L: null }; if (!f.p) return o;
    const S = mix(f.p[11], f.p[12], 0.5); S0 = S;
    const Uw = len(sub(f.w[11], f.w[12])) || 0.35, Sw = mix(f.w[11], f.w[12], 0.5);
    /* 손마다 어느 팔의 손인지: 팔목과 가까운 쪽 */
    const wr = { L: f.p[15], R: f.p[16] }, far = (h, s) => Math.hypot((h.l[0][0] - wr[s][0]) * A, h.l[0][1] - wr[s][1]) / U, hs = {};
    if (f.h.length === 2) { const a = far(f.h[0], 'R') + far(f.h[1], 'L'), b = far(f.h[1], 'R') + far(f.h[0], 'L'); hs.R = f.h[a <= b ? 0 : 1]; hs.L = f.h[a <= b ? 1 : 0]; } else if (f.h.length) hs[far(f.h[0], 'R') <= far(f.h[0], 'L') ? 'R' : 'L'] = f.h[0];
    for (const s of ['R', 'L']) if (hs[s] && far(hs[s], s) > 0.7) hs[s] = null;
    for (const [s, sh, el, wi] of [['R', 12, 14, 16], ['L', 11, 13, 15]]) {
      const h = hs[s], W = at(h ? h.l[0] : f.p[wi], S), y = high(W[1]);
      if (W[1] < -1.15 || (!h && f.p[wi][3] < 0.4) || f.p[wi][1] > 1.03) continue;
      /* 앞뒤 깊이: 짐작한 깊이와, 팔 길이가 늘 같다는 것으로 셈한 깊이를 섞습니다. */
      const zw = -(f.w[wi][2] - Sw[2]) / Uw, E = at(f.p[el], S), H = at(f.p[sh], S), ze = -(f.w[el][2] - Sw[2]) / Uw;
      const za = Math.sqrt(Math.max(0, 0.8 ** 2 - Math.hypot(E[0] - H[0], E[1] - H[1]) ** 2)) * Math.tanh(ze / 0.2), zb = za + Math.sqrt(Math.max(0, 0.72 ** 2 - Math.hypot(W[0] - E[0], W[1] - E[1]) ** 2)) * Math.tanh((zw - ze) / 0.15);
      const r = { p: [W[0], y, clamp((zw * 0.5 + zb * 0.5) * 0.7 + 0.24, 0.1, 1.15)], n: null, f: null, d: null, arm: nrm([W[0] - E[0], W[1] - E[1], 0.15]) };
      if (h) {
        const v = h.w.map(q => [q[0], -q[1], -q[2]]), fd = nrm(sub(v[9], v[0])), g = s === 'R' ? 1 : -1; let nd = crs(sub(v[5], v[0]), sub(v[17], v[0])).map(x => x * g); nd = nrm(sub(nd, fd.map(x => x * dot(nd, fd))));
        const sd = crs(fd, nd).map(x => x * g), C = at(mix(h.l[0], h.l[9], 0.55), S), loc = v.map(q => { const e = sub(q, v[0]); return [dot(e, sd), dot(e, fd), dot(e, nd)]; });
        r.p = [C[0], high(C[1]), clamp(r.p[2] + fd[2] * 0.1, 0.1, 1.2)];
        /* 팔과 다른 쪽 손으로 읽힌 장면은 손바닥이 뒤집혀 읽힌 것이라, 자리만 쓰고 방향과 모양은 앞뒤 장면에서 잇습니다. */
        const good = !h.s || h.s[0] === s || h.s[1] < 0.6, see = { n: nd, f: fd, d: dirs(loc) }; if (good) Object.assign(r, see); else r.odd = see;
      }
      o[s] = r;
    }
    return o;
  });
  if (swap) return rows.map(o => { const v = a => a && [-a[0], a[1], a[2]], m = r => r && { p: v(r.p), n: v(r.n), f: v(r.f), d: r.d, arm: v(r.arm), odd: r.odd && { n: v(r.odd.n), f: v(r.odd.f), d: r.odd.d } }; return { R: m(o.L), L: m(o.R) }; });
  return rows;
}
/* 잠깐 놓친 손을 앞뒤로 잇고 떨림을 줄입니다. */
function clean(rows, s, flat) {
  let seq = rows.map(r => r[s]); const ok = () => seq.filter(r => r && r.n).length, raised = seq.filter(r => r && r.p[1] > -0.85).length > rows.length * 0.4;
  /* 손이 거의 안 보였어도 팔을 들고 있었으면, 의심스러운 것이라도 쓰고, 그것도 없으면 팔 방향으로 뻗은 편 손으로 둡니다. */
  if (ok() < 3) seq = seq.map(r => (r && !r.n && r.odd ? { ...r, ...r.odd } : r));
  if (ok() < 3 && raised && flat) seq = seq.map(r => { if (!r || r.n) return r; const f = r.arm, n = [0, -0.45, -0.9]; return { ...r, f, n: nrm(sub(n, f.map(x => x * dot(n, f)))), d: flat }; });
  const seen = seq.map((r, i) => (r && r.n ? i : -1)).filter(i => i >= 0);
  if (seen.length < 3) return seq.map(() => null);
  const near = i => { let a = -1, b = -1; for (const k of seen) { if (k <= i) a = k; if (k >= i) { b = k; break; } } return [a, b]; };
  const full = seq.map((r, i) => {
    const [a, b] = near(i); if (!r && (a < 0 || b < 0 || b - a > 9)) return null;
    if (r && r.n) return r; if (a < 0 && b < 0) return null;
    const u = a < 0 ? 1 : b < 0 ? 0 : b === a ? 0 : (i - a) / (b - a), A = seq[a < 0 ? b : a], B = seq[b < 0 ? a : b];
    return { p: r ? r.p : mix(A.p, B.p, u), n: nrm(mix(A.n, B.n, u)), f: nrm(mix(A.f, B.f, u)), d: A.d.map((v, k) => nrm(mix(v, B.d[k], u))) };
  });
  const G = [0.25, 0.5, 0.25], G5 = [0.1, 0.22, 0.36, 0.22, 0.1];
  const soft = (get, w) => full.map((r, i) => { if (!r) return null; let s = 0, a = null; w.forEach((g, k) => { const q = full[i + k - (w.length >> 1)]; if (!q) return; const v = get(q); a = a ? a.map((x, j) => x + v[j] * g) : v.map(x => x * g); s += g; }); return a.map(x => x / s); });
  const p = soft(r => r.p, G), z = soft(r => r.p, G5), nn = soft(r => r.n, G5), ff = soft(r => r.f, G5), dd = soft(r => r.d.flat(), G5);
  return full.map((r, i) => r && { p: [p[i][0], p[i][1], z[i][2]], n: nrm(nn[i]), f: nrm(ff[i]), d: r.d.map((_, k) => nrm(dd[i].slice(k * 3, k * 3 + 3))) });
}
const ang = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));
const gap = (a, b) => (!a && !b ? 0 : !a || !b ? 0.6 : Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], (a.p[2] - b.p[2]) * 0.5) + 0.12 * Math.max(0, ang(a.n, b.n) - 0.15) + 0.12 * Math.max(0, ang(a.f, b.f) - 0.15) + 0.14 * Math.max(0, a.d.reduce((s, v, k) => s + (1 - dot(v, b.d[k])) * WEI[k], 0) / 3 - 0.15));
const lerp = (a, b, u) => (a && b ? { p: mix(a.p, b.p, u), n: nrm(mix(a.n, b.n, u)), f: nrm(mix(a.f, b.f, u)), d: a.d.map((v, k) => nrm(mix(v, b.d[k], u))) } : u < 0.5 ? a : b);

/* 손 찾기는 굽힌 손가락을 실제보다 덜 굽은 것으로 읽습니다(재어 보니 3분의 2쯤). 견줄 손 모양도 그만큼 덜 굽혀 놓고 견줍니다. */
const loose = d => { const o = d.slice(0, 3); for (let k = 1; k < 5; k++) { let was = 0; for (let j = 0; j < 3; j++) { const v = d[k * 3 + j]; let a = Math.atan2(v[2], v[1]); while (a < was - 0.8) a += 2 * Math.PI; was = a; const r = Math.hypot(v[1], v[2]), b = a * 0.72; o.push([v[0], Math.cos(b) * r, Math.sin(b) * r]); } } return o; };

/* 손가락 방향과 가장 가까운 손 모양 이름. 자주 쓰는 모양을 조금 먼저 칩니다. */
function match(d, list) { return list.map(s => ({ name: s.name, c: s.d.reduce((t, v, k) => t + (1 - dot(v, d[k])) * WEI[k], 0) - 0.2 * Math.log10(s.uses + 1) + (s.name.includes(' ') ? 0.12 : 0) })).sort((a, b) => a.c - b.c); }

/* 줄에서 꼭 필요한 장면만 골라 낱말의 장면 목록으로 만듭니다. shapes: 일꾼이 준 손 모양들 */
export function draft(raw, shapes, swap) {
  const rows = tracks(raw, swap); if (!rows) return { why: 'body' };
  const flat = dirs(shapes.find(x => x.name === '편손').pts), T = { R: clean(rows, 'R', flat), L: clean(rows, 'L', flat) }, n = rows.length, up = i => ['R', 'L'].some(s => T[s][i] && T[s][i].p[1] > -0.95);
  let a = 0, b = n - 1; while (a < n && !up(a)) a++; while (b > a && !up(b)) b--;
  if (b - a < 2) return { why: 'hand' };
  /* 거의 안 움직이고 아래에 있는 손은 쓰지 않은 손으로 봅니다. */
  for (const s of ['R', 'L']) { const l = T[s].slice(a, b + 1).filter(Boolean), best = Math.max(-9, ...l.map(r => r.p[1])); if (l.length < (b - a + 1) * 0.35 || best < -0.85) T[s] = T[s].map(() => null); }
  if (![...T.R, ...T.L].some(Boolean)) return { why: 'hand' };
  const dif = (i, j) => Math.max(gap(T.R[i], T.R[j]), gap(T.L[i], T.L[j])), sp = i => dif(Math.max(a, i - 1), Math.min(b, i + 1));
  /* 손을 올리는 동안과 내리는 동안은 뺍니다: 처음과 마지막으로 느려지는 곳까지 */
  const half = (b - a) >> 1; let x = a, y = b;
  for (let i = a + 1; i < a + half; i++) if (sp(i) < 0.1 || (sp(i) < sp(i - 1) && sp(i) <= sp(i + 1) && sp(i) < 0.25)) { x = i; break; }
  for (let i = b - 1; i > b - half; i--) if (sp(i) < 0.1 || (sp(i) < sp(i + 1) && sp(i) <= sp(i - 1) && sp(i) < 0.25)) { y = i; break; }
  if (y - x < 2) { x = a; y = b; }
  const keys = [x, y];
  while (keys.length < 14) {
    let best = 0.085, k = -1;
    for (let j = 1; j < keys.length; j++) for (let i = keys[j - 1] + 2; i < keys[j] - 1; i++) { const u = (i - keys[j - 1]) / (keys[j] - keys[j - 1]), e = Math.max(...['R', 'L'].map(s => gap(T[s][i], lerp(T[s][keys[j - 1]], T[s][keys[j]], u)))); if (e > best) { best = e; k = i; } }
    if (k < 0) break; keys.push(k); keys.sort((p, q) => p - q);
  }
  /* 가만히 있는 동안은 한 장면의 멈춤으로 묶습니다. */
  const list = []; for (const k of keys) { const z = list[list.length - 1]; if (z && dif(z.i, k) < 0.07) { z.e = k; continue; } let e = k; while (e < y && dif(k, e + 1) < 0.05) e++; list.push({ i: k, e }); }
  for (let j = 1; j < list.length; j++) if (list[j - 1].e >= list[j].i) list[j - 1].e = Math.max(list[j - 1].i, list[j].i - 1);
  /* 손 모양은 장면마다 따로 고르되, 비슷비슷하면 앞 장면의 모양을 이어 갑니다. */
  const near = list.map(() => ({ 오른: [], 왼: [] })), lib = shapes.map(s => ({ name: s.name, uses: s.uses, d: loose(dirs(s.pts)) })), pick = { R: [], L: [] };
  for (const s of ['R', 'L']) {
    let way = null;
    list.forEach(({ i, e }, j) => { const r = T[s][Math.min(e, i + 1)] || T[s][i]; if (!r) { pick[s][j] = null; return; } const m = match(r.d, lib).slice(0, 24); near[j][s === 'R' ? '오른' : '왼'] = m.slice(0, 8).map(o => o.name); way = m.map(o => { const from = way && way.map(w => ({ w, c: w.c + (w.name === o.name ? 0 : 0.35) })).sort((p, q) => p.c - q.c)[0]; return { name: o.name, c: o.c + (from ? from.c : 0), from: from && from.w, j }; }); pick[s][j] = way; });
    let w = way && way.slice().sort((p, q) => p.c - q.c)[0]; const names = {}; while (w) { names[w.j] = w.name; w = w.from; } pick[s] = list.map((_, j) => names[j]);
  }
  const hand = (r, name) => ({ 모양: name, 바닥: r.n.map(r2), 끝: r.f.map(r2), 위치: r.p.map(r2) });
  const out = list.map(({ i, e }, j) => {
    const k = { 시간: j ? Math.max(4, Math.round(((i - list[j - 1].e) * 30) / FPS)) : 16, 멈춤: Math.round(((e - i) * 30) / FPS) };
    if (j === list.length - 1) k.멈춤 = clamp(k.멈춤, 12, 20); else if (!k.멈춤) k.지나감 = true;
    for (const [h, s] of [['오른', 'R'], ['왼', 'L']]) k[h] = T[s][i] ? hand(T[s][i], pick[s][j]) : '내림';
    return k;
  });
  out[0].얼굴 = '보통'; out[out.length - 1].얼굴 = '밝음';
  return { keys: out, near };
}
