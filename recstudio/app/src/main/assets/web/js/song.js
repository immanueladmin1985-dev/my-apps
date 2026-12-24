'use strict';
/* 곡의 내용과 편집. 화면이나 소리 장치와 상관없는 부분이라 node 로도 시험한다 (tools/song-test.js) */
const TRACK_COLORS = ['#f2a93b', '#5fb3b3', '#e07a5f', '#8fb573', '#9a9ad6', '#d6a3c4', '#c9b458', '#7fa8d1'];
const MIN_CLIP = 2400;

function newSong(name) {
  return { v: 2, name, updated: Date.now(), length: 0, bpm: 100, beats: 4, key: 0, scale: 2, lyrics: '', nextId: 2, tracks: [newTrack(1, '트랙 1', 0)], srcs: {}, proc: {}, master: { preset: '그대로', amount: 1, vol: 1 }, pending: null };
}
function newTrack(id, name, color) { return { id, name, color: color % TRACK_COLORS.length, vol: 1, pan: 0, mute: false, solo: false, pid: '', preset: '', mod: false, mix: 1, chain: [], clean: null, tune: null, autos: [], clips: [] }; }

/* 첫 버전(v1)에서 만든 곡을 지금 모양으로 바꾼다. 소리는 그대로여야 한다 */
function upgrade(s) {
  if (s.v >= 2) return s;
  for (const t of s.tracks) {
    const o = t.fx || {}, on = (k) => o[k] && o[k].on ? o[k] : null, c = []; let x;
    if ((x = on('cut'))) c.push(['cut', { hpf: x.hpf, lpf: 20000 }]);
    if ((x = on('gate'))) c.push(['gate', { th: x.gate }]);
    if ((x = on('eq'))) c.push(['eq', { low: x.low, lmid: x.lmid, mid: x.mid, high: x.high }]);
    if ((x = on('deess'))) c.push(['deess', { amt: x.deess }]);
    if ((x = on('comp'))) c.push(['comp', { amt: x.comp }]);
    if ((x = on('drive'))) c.push(['drive', { amt: x.drive }]);
    if ((x = on('chorus'))) c.push(['chorus', { mix: x.chorus, rate: 1 }]);
    if ((x = on('echo'))) c.push(['echo', { mix: x.echo, beat: x.echoBeat, fb: x.echoFb, tone: 0.42, mode: 0 }]);
    if ((x = on('verb'))) c.push(['verb', { mix: x.verb, size: x.verbSize, width: 1, damp: Math.round(-Math.log(0.75 - 0.68 * x.verbTone) * 7639), kind: 1 }]);
    t.chain = chainFrom(s, c);
    t.pid = ''; t.preset = !c.length || t.preset === '원음' ? '' : t.preset; t.mod = false; t.mix = 1;
    delete t.fx;
  }
  s.v = 2; s.lyrics = s.lyrics || ''; s.key = s.key || 0; s.scale = s.scale == null ? 2 : s.scale;
  return s;
}
/* 트랙에 든 소리의 갈래: rec 녹음, file 불러온 음악, drum 드럼 */
function trackKind(s, t) { const c = t.clips[0]; if (!c) return 'rec'; const q = s.srcs[c.src]; if (q && q.drum) return 'drum'; return (q && q.kind) || (c.src[0] === 'a' ? 'file' : 'rec'); }

const clipEnd = (c) => c.start + c.len;
function songEnd(s) { let e = 0; for (const t of s.tracks) for (const c of t.clips) e = Math.max(e, clipEnd(c)); return e; }
function track(s, id) { return s.tracks.find((t) => t.id === id); }
function findClip(s, id) { for (const t of s.tracks) for (const c of t.clips) if (c.id === id) return [t, c]; return [null, null]; }
function clipFor(s, src, start, off, len) { return { id: s.nextId++, src, start: Math.round(start), off: Math.round(off), len: Math.round(len), gain: 1, fi: 0, fo: 0 }; }

/* 조각을 at 위치에서 둘로 나눈다 */
function splitClip(s, t, c, at) {
  at = Math.round(at);
  if (at <= c.start + 480 || at >= clipEnd(c) - 480) return null;
  const n = Object.assign({}, c, { id: s.nextId++, start: at, off: c.off + at - c.start, len: clipEnd(c) - at, fi: 0 });
  c.len = at - c.start;
  c.fo = 0;
  t.clips.splice(t.clips.indexOf(c) + 1, 0, n);
  return n;
}
/* [a, b) 구간의 소리를 비운다. 걸친 조각은 잘라 낸다 */
function clearRange(s, t, a, b, keep) {
  a = Math.round(a); b = Math.round(b);
  const out = [];
  for (const c of t.clips) {
    const e = clipEnd(c);
    if (c.id === keep || e <= a || c.start >= b) { out.push(c); continue; }
    if (c.start < a) out.push(Object.assign({}, c, { len: a - c.start, fo: 0 }));
    if (e > b) out.push(Object.assign({}, c, { id: c.start < a ? s.nextId++ : c.id, start: b, off: c.off + b - c.start, len: e - b, fi: 0 }));
  }
  t.clips = out.filter((c) => c.len > 480);
}
/* 옮기거나 붙인 조각이 아래 조각을 덮게 한다 */
function settle(s, t, c) { clearRange(s, t, c.start, clipEnd(c), c.id); t.clips.sort((x, y) => x.start - y.start); }

function trimStart(s, c, at) {
  at = clamp(Math.round(at), c.start - c.off, clipEnd(c) - MIN_CLIP);
  if (at < 0) at = 0;
  const d = at - c.start;
  c.start += d; c.off += d; c.len -= d;
  c.fi = Math.min(c.fi, c.len);
}
function trimEnd(s, c, at) {
  const max = s.srcs[c.src] ? s.srcs[c.src].frames - c.off : c.len;
  c.len = clamp(Math.round(at) - c.start, Math.min(MIN_CLIP, max), max);
  c.fo = Math.min(c.fo, c.len);
}

/* 트랙에 켜 둔 잡음 줄이기, 음정 보정이 적용된 파일을 찾는다. 아직 없으면 원래 소리 */
function cleanKey(t, src) { return t.clean && t.clean.on ? src + '|c' + t.clean.mode + '_' + t.clean.amount : null; }
function tuneKey(t, base) { return t.tune && t.tune.on ? base + '|t' + t.tune.key + '_' + t.tune.scale + '_' + t.tune.amount + '_' + (t.tune.robot ? 1 : 0) : null; }
function procSteps(s, t, src) {
  let cur = src; const need = [];
  const ck = cleanKey(t, src);
  if (ck) { if (s.proc[ck]) cur = s.proc[ck]; else need.push({ key: ck, src, job: { type: 'denoise', mode: t.clean.mode, amount: t.clean.amount } }); }
  const base = ck || src, tk = tuneKey(t, base);
  if (tk) { if (s.proc[tk]) cur = s.proc[tk]; else need.push({ key: tk, src: ck ? null : src, from: ck, job: { type: 'tune', key: t.tune.key, scale: t.tune.scale, amount: t.tune.amount, robot: !!t.tune.robot } }); }
  return { file: need.length ? (ck && s.proc[ck]) || src : cur, need };
}
function songNeeds(s) {
  const seen = {}, out = [];
  for (const t of s.tracks) for (const c of t.clips) for (const n of procSteps(s, t, c.src).need) if (!seen[n.key]) { seen[n.key] = 1; out.push(n); }
  return out;
}
/* 쓰지 않는 소리 파일 기록을 지운다 (파일은 다음에 곡을 열 때 치운다) */
function prune(s) {
  const src = new Set(), keys = new Set();
  for (const t of s.tracks) for (const c of t.clips) { src.add(c.src); const ck = cleanKey(t, c.src); if (ck) keys.add(ck); const tk = tuneKey(t, ck || c.src); if (tk) keys.add(tk); }
  if (s.pending) src.add(s.pending.file);
  for (const k of Object.keys(s.srcs)) if (!src.has(k)) delete s.srcs[k];
  for (const k of Object.keys(s.proc)) if (!keys.has(k)) delete s.proc[k];
}

/* 엔진이 읽는 상태 글. hide: {track, a, b} 구간은 잠시 비운다 (다시 녹음할 때) */
function stateText(s, dir, hide, irDir) {
  const L = ['M ' + masterLine(s.master), 'B ' + s.bpm + ' ' + s.beats];
  for (const t of s.tracks) {
    L.push('T ' + [t.id, +t.vol.toFixed(4), +t.pan.toFixed(4), t.mute ? 1 : 0, t.solo ? 1 : 0, +(t.mix == null ? 1 : t.mix).toFixed(4)].join(' '));
    for (const x of t.chain) { const l = fxText(x, s.bpm, irDir || '/ir'); if (l) L.push(l); }
    for (const a of t.autos) L.push('A ' + Math.round(a.t) + ' ' + (+a.v.toFixed(4)));
    let clips = t.clips;
    if (hide && hide.track === t.id) { const tmp = { nextId: 1e9 }, copy = { clips: t.clips.map((c) => Object.assign({}, c)) }; clearRange(tmp, copy, hide.a, hide.b); clips = copy.clips; }
    for (const c of clips) L.push('C ' + dir + '/' + procSteps(s, t, c.src).file + ' ' + [c.start, c.off, c.len, +c.gain.toFixed(4), Math.round(c.fi), Math.round(c.fo)].join(' '));
  }
  return L.join('\n') + '\n';
}

/* 녹음이 끝난 파일로 조각을 만든다. rec: {file, track, from, countIn, a, b} (a, b 는 구간 녹음) */
function placeRecording(s, rec, frames, lat) {
  const t = track(s, rec.track) || s.tracks[0];
  const a = rec.a >= 0 ? rec.a : rec.from;
  const off = rec.countIn + lat + (a - rec.from);
  let len = frames - off;
  if (rec.a >= 0) len = Math.min(len, rec.b - rec.a);
  if (len < MIN_CLIP) return null;
  s.srcs[rec.file] = { frames, ch: 1, name: t.name, kind: 'rec' };
  const c = clipFor(s, rec.file, a, off, len);
  t.clips.push(c);
  settle(s, t, c);
  return c;
}
if (typeof module !== 'undefined') module.exports = { newSong, upgrade, trackKind, newTrack, clipFor, splitClip, clearRange, settle, trimStart, trimEnd, procSteps, songNeeds, prune, stateText, placeRecording, songEnd, clipEnd };
