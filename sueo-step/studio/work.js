/* 마스터 모드의 동작 만들기 일꾼(화면이 멈추지 않게 따로 돌립니다).
   낱말의 장면 목록(손 모양, 손바닥과 손끝 방향, 위치, 시간)을 인물의 뼈 회전으로 바꿉니다.
   앱에 들어 있는 동작을 만들 때 쓴 도구(kit/)를 그대로 써서, 고치지 않은 낱말은 앱의 동작과 똑같이 나옵니다. */
import * as THREE from '../vendor/three/three.module.min.js';
import { lerpFrame } from './kit/smoothing.js';
import { warp } from './kit/warp.js';

const at = u => new URL(u, import.meta.url).href;
const get = async u => { const r = await fetch(at(u)); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };
/* 고친 낱말도 앱의 다른 낱말처럼, 눈 깜빡임은 재생할 때 따로 넣습니다. */
Math.random = () => 0.5;

let kit = null;
const open = id => kit || (kit = (async () => {
  const [info, words, zip] = await Promise.all([get(`kit/${id}.json`).then(r => r.json()), get('words.json').then(r => r.json()), get(`kit/${id}.sdf`)]);
  const raw = new Uint8Array(await new Response(zip.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), N = raw.length / 2, row = info.body.grid.n[0], sdf = new Float32Array(N);
  for (let i = 0, p = 0, d = 0; i < N; i++) { if (i % row === 0) { p = 0; d = 0; } d += ((raw[i] | (raw[N + i] << 8)) << 16) >> 16; p += d; sdf[i] = p / 20000; }
  globalThis.몸자료 = { id, body: info.body, face: info.face, measured: info.measured, sdf };
  const [voc, eng, { loadAvatar }] = await Promise.all([import('./kit/vocab.js'), import('./kit/eng.js'), import('./kit/avatar.js')]);
  const av = await loadAvatar(at('kit/bones.gltf')), h = av.vrm.humanoid, names = Object.keys(h.humanBones).filter(k => !/Leg|Foot|Toes|Eye$/.test(k));
  return { id, info, words, voc, eng, av, h, names, raise: new Set(words.올림) };
})().catch(e => { kit = null; throw e; }));

/* 두 손을 한꺼번에 적은 장면이나 앞 장면을 이어받은 칸을, 손마다 다 적힌 장면으로 폅니다. 고치기 쉬운 꼴입니다. */
function spread(K, keys) {
  const { 뒤집기, 기본자세 } = K.voc, now = { 오른: null, 왼: null };
  return keys.map(k => {
    const o = { 시간: k.시간 ?? 8, 멈춤: k.멈춤 ?? 0 }; for (const n of ['지나감', '얼굴', '표정', '머리']) if (k[n] != null) o[n] = k[n];
    for (const h of ['오른', '왼']) {
      let g = k[h];
      if (k.양손) g = typeof k.양손 === 'string' ? k.양손 : { ...(h === '왼' ? 뒤집기(k.양손) : k.양손), ...(typeof g === 'object' ? g : {}) };
      if (g === '내림') now[h] = null;
      else if (g) {
        const s = { ...(now[h] || 기본자세), ...g };
        if (g.위치 != null) for (const f of ['닿음', '띄움', '옮김', '쪽']) if (g[f] == null) delete s[f];
        if (g.바닥 != null || g.등 != null || g.끝 != null) for (const f of ['기울임', '꺾음', '비틂']) if (g[f] == null) delete s[f];
        if (g.바닥 != null && g.등 == null) delete s.등; if (g.등 != null && g.바닥 == null) delete s.바닥;
        now[h] = s;
      }
      o[h] = now[h] ? structuredClone(now[h]) : '내림';
    }
    return o;
  });
}
/* 처음부터 끝까지 내리고 있는 손은 적지 않습니다(적으면 쉬는 자세로 옮기는 움직임이 생깁니다). */
function tidy(keys) {
  const on = h => keys.some(k => k[h] && k[h] !== '내림'), out = structuredClone(keys);
  for (const h of ['오른', '왼']) { if (!on(h)) out.forEach(k => { delete k[h]; }); else { let up = false; out.forEach(k => { if (k[h] === '내림' && !up) delete k[h]; else up = k[h] !== '내림' && k[h] != null; }); } }
  return out;
}
/* 손을 높이 올리는 낱말 몇 개는 가슴 앞을 거쳐 올립니다. */
function lift(k) {
  const by = [{ 바닥: '안', 끝: '중앙+0.8위', 위치: [-0.36, -0.16, 0.6] }, { 바닥: '안', 끝: '중앙+0.8위', 위치: [0.36, -0.16, 0.6] }], [a, ...r] = k, v = { 시간: 9, 지나감: true, 얼굴: a.얼굴 };
  for (const h of ['오른', '왼', '양손']) if (a[h] && a[h] !== '내림') v[h] = { 모양: a[h].모양, ...by[h === '왼' ? 1 : 0] };
  return [v, { ...a, 시간: 10 }, ...r];
}

const r4 = x => Math.round(x * 1e4) / 1e4;
function make(K, word, keys, plain, track) {
  const base = track ? [] : plain ? keys : tidy(keys), up = !track && K.raise.has(word), rows = [], quiet = console.warn; console.warn = () => {};
  let F, ab;
  try {
    /* 장면마다 손의 방향, 자리, 손목이 꺾인 정도를 적어 둡니다(고치는 화면에 씁니다). */
    globalThis.자세기록 = (w, k, side, r) => { const n = up ? k - 1 : k; if (n >= 0) (rows[n] = rows[n] || {})[side] = { n: r.eng.n.map(r4), f: r.eng.f.map(r4), p: r.eng.p.map(r4), bend: Math.round(r.bend) }; };
    if (track) { globalThis.WW = undefined; globalThis.팔꿈치 = track.팔꿈치; F = K.eng.follow(track, word); ab = F.marks; } else {
    globalThis.WW = undefined; const list = K.voc.동작풀기(up ? lift(base) : base, word);
    globalThis.WW = K.words.낮게[word]; globalThis.팔꿈치 = (K.words.팔꿈치 || {})[word]; F = K.eng.animate(list, word, { blinkChance: 0 }); ab = F.marks; }
  } finally { globalThis.WW = undefined; globalThis.자세기록 = null; console.warn = quiet; }
  const b = { names: K.names, q: [], p: [], fx: [] }, { av, h } = K;
  globalThis.영상팔 = track ? [0, 0] : null;
  av.setClip?.(); av._reset();
  for (let i = 0; i < 30; i++) av.update(F[0], 1 / 60);
  for (let f = 0; f < F.length; f++) {
    if (track) globalThis.영상팔 = F[f].elw || [0, 0];
    if (f) av.update(lerpFrame(F[f - 1], F[f], 0.5), 1 / 60);
    av.update(F[f], 1 / 60);
    const row = []; for (const k of K.names) { const q = h.getNormalizedBoneNode(k).quaternion; row.push(r4(q.x), r4(q.y), r4(q.z), r4(q.w)); }
    b.q.push(row); b.p.push(av.container.position.toArray().map(r4)); b.fx.push(Object.fromEntries(Object.entries(av._expr).filter(([, x]) => Math.abs(x) > 0.004).map(([k, x]) => [k, Math.round(x * 1000) / 1000])));
  }
  globalThis.영상팔 = null;
  const o = track ? warp(b, 30) : warp(b), map = o.map ? x => Math.round(o.map[x]) : x => x, fxNames = [...new Set(o.fx.flatMap(e => Object.keys(e)))];
  /* 손은 용수철처럼 목표를 조금 늦게 따라가므로 두 그림 뒤를 봅니다. */
  const last = F.length - 1, at = (up ? F.때.slice(1) : F.때).map(([a, z]) => [map(Math.min(last, a + 2)), map(Math.min(last, Math.max(a + 2, z)))]);
  return { rows, at, ...(track ? { map: F.map((_, i) => map(i)) } : {}), motion: { word, ab: ab.map(map), frames: o.q.length, p0: o.p[0], p: o.p.flatMap(v => v.map((x, i) => +(x - o.p[0][i]).toFixed(3))), q: Int16Array.from(o.q.flat().map(v => Math.round(v * 32767))), fxNames, fx: Uint8Array.from(o.fx.flatMap(e => fxNames.map(k => Math.min(255, Math.round((e[k] || 0) * 150))))) } };
}
/* 손 모양 이름마다 손 점 21개(손목 0, 손끝 위, 손바닥 앞, 손바닥 크기 1). 영상에서 본 손과 견줄 때 씁니다. */
function shapes(K) {
  const n = new Map(); for (const w of Object.values(K.words.낱말)) for (const k of w) for (const h of ['오른', '왼', '양손']) if (k[h] && k[h].모양) n.set(k[h].모양, (n.get(k[h].모양) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([name, uses]) => { const p = K.eng.buildHand('R', [0, 0, 0], [0, 0, 1], [0, 1, 0], K.voc.손모양(name)), s = Math.hypot(...p[9]); return { name, uses, pts: p.map(v => v.map(x => r4(x / s))) }; });
}

const jobs = {
  async open({ id }) { await open(id); return true; },
  async read({ id, word, keys }) { const K = await open(id), src = keys || K.words.낱말[word]; return src ? { keys: spread(K, src) } : { keys: null }; },
  async make({ id, word, keys, plain }) { const K = await open(id); return make(K, word, plain ? K.words.낱말[word] : keys, plain); },
  /* 영상에서 읽은 움직임(tools/follow.mjs)을 장면마다 그대로 옮깁니다. */
  async follow({ id, word, track }) { const K = await open(id); return make(K, word, null, true, track); },
  async shapes({ id }) { return shapes(await open(id)); }
};
let last = Promise.resolve();
self.onmessage = e => { const { no, job, arg } = e.data; last = last.then(() => jobs[job](arg)).then(v => self.postMessage({ no, v }), err => self.postMessage({ no, err: String((err && err.stack) || err) })); };
