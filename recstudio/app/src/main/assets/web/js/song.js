'use strict';
/* 곡의 내용과 편집. 화면이나 소리 장치와 상관없는 부분이라 node 로도 시험한다 (tools/song-test.js) */
const TRACK_COLORS = ['#f26b3a', '#12a594', '#d9466f', '#5da63a', '#4d73e8', '#b04fc4', '#d9a400', '#1e96d2'];
const MIN_CLIP = 2400;

function newSong(name) {
  return { v: 2, name, updated: Date.now(), length: 0, bpm: 100, beats: 4, key: 0, scale: 2, lyrics: '', nextId: 2, tracks: [newTrack(1, '트랙 1', 0)], marks: [], srcs: {}, proc: {}, master: { preset: '그대로', amount: 1, vol: 1 }, pending: null };
}
function newTrack(id, name, color) { return { id, name, color: color % TRACK_COLORS.length, vol: 1, pan: 0, mute: false, solo: false, pid: '', preset: '', mod: false, mix: 1, chain: [], clean: null, tune: null, autos: [], clips: [], takes: [] }; }

/* 첫 버전(v1)에서 만든 곡을 지금 모양으로 바꾼다. 소리는 그대로여야 한다 */
function upgrade(s) {
  // 2.0 까지는 표시와 여러 번 녹음한 것이 없었다
  s.marks = s.marks || []; for (const t of s.tracks) t.takes = t.takes || [];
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

/* 다른 트랙으로 간 조각은 그때 보이던 만큼만 가진 별개의 소리가 된다. lo, hi 밖의 소리는 끝을 끌어도 나오지 않는다 */
function freeze(c) { c.lo = c.off; c.hi = c.off + c.len; }
/* 복사해 둔 조각을 트랙의 f 자리에 놓는다. from: 복사한 트랙의 id */
function pasteClip(s, t, clip, from, f) {
  const n = Object.assign({}, clip, { id: s.nextId++, start: Math.max(0, Math.round(f)) }); delete n.tk;
  if (t.id !== from) freeze(n);
  t.clips.push(n); settle(s, t, n); return n;
}
/* 고른 조각들을 기억한다. 맨 위 트랙과 가장 앞 조각을 기준으로 자리를 적어 둔다 */
function copyOf(s, ids) {
  const l = []; s.tracks.forEach((t, i) => { for (const c of t.clips) if (ids.has(c.id)) l.push({ i, from: t.id, clip: Object.assign({}, c) }); });
  if (!l.length) return null;
  const a = Math.min(...l.map((x) => x.clip.start)), b = l[0].i; for (const x of l) { x.i -= b; x.at = x.clip.start - a; }
  return { items: l, len: Math.max(...l.map((x) => clipEnd(x.clip))) - a, srcs: Object.assign({}, s.srcs) };
}
/* 기억한 조각을 ti 번째 트랙의 f 자리부터 놓는다. 트랙이 모자라면 새로 만든다. 원래 조각을 지웠어도 소리 기록이 있어 붙는다 */
function pasteAll(s, copy, ti, f) {
  for (const k in copy.srcs) if (!s.srcs[k]) s.srcs[k] = copy.srcs[k];
  return copy.items.map((x) => { while (!s.tracks[ti + x.i]) s.tracks.push(newTrack(s.nextId++, '트랙 ' + (s.tracks.length + 1), s.tracks.length)); return pasteClip(s, s.tracks[ti + x.i], x.clip, x.from, Math.max(0, f) + x.at); });
}
/* 늘린 소리를 또 늘릴 때는 처음 소리에서 다시 만들어야 거칠어지지 않는다. 처음 소리의 어디인지 찾는다 */
function stretchFrom(s, c) {
  const q = s.srcs[c.src], o = q && q.st;
  if (!o || !s.srcs[o.src]) return { src: c.src, off: c.off, len: c.len };
  const r = o.len / q.frames; return { src: o.src, off: Math.round(o.off + c.off * r), len: Math.max(1, Math.round(c.len * r)) };
}
/* 끝을 at 까지 끌었을 때 놓일 자리. 처음 길이의 4분의 1에서 4배까지만 된다 */
function stretchSpan(s, c, front, at) {
  const o = stretchFrom(s, c), e = clipEnd(c), fit = (n) => clamp(Math.round(n), Math.max(480, Math.ceil(o.len / 4)), o.len * 4);
  if (!front) return { start: c.start, len: fit(at - c.start), org: o.len };
  const len = Math.min(fit(e - Math.max(0, at)), e); return { start: e - len, len, org: o.len };
}

function trimStart(s, c, at) {
  at = clamp(Math.round(at), c.start - c.off + (c.lo || 0), clipEnd(c) - MIN_CLIP);
  if (at < 0) at = 0;
  const d = at - c.start;
  c.start += d; c.off += d; c.len -= d;
  c.fi = Math.min(c.fi, c.len);
}
function trimEnd(s, c, at) {
  const max = s.srcs[c.src] ? Math.min(s.srcs[c.src].frames, c.hi || Infinity) - c.off : c.len;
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
/* 고른 조각을 트랙마다, 사이에 안 고른 조각이 끼지 않은 것끼리 묶는다. 두 개 넘게 이어진 묶음만 돌려준다 */
function runsOf(s, ids) {
  const out = [];
  for (const t of s.tracks) {
    let l = []; const end = () => { if (l.length > 1) out.push({ t, l }); l = []; };
    for (const c of t.clips.slice().sort((a, b) => a.start - b.start)) if (ids.has(c.id)) l.push(c); else end();
    end();
  }
  return out;
}
const gapOf = (l) => l.reduce((n, c, i) => n + (i ? Math.max(0, c.start - clipEnd(l[i - 1])) : 0), 0);
/* 묶음 안의 조각을 앞으로 당겨 틈을 없앤다 */
function closeGaps(l) { l.forEach((c, i) => { if (i) c.start = clipEnd(l[i - 1]); }); }
/* 앞으로 갈 자리: 지금 조각의 맨 앞. 거기서 near 안쪽이면 이미 맨 앞에 있는 것으로 보고 그 앞 조각으로 간다. also 는 함께 멈출 다른 자리 */
function prevStart(t, f, near, also) {
  const l = t.clips.map((c) => c.start).concat(also == null ? [] : also).filter((v) => v <= f).sort((a, b) => b - a), at = l[0];
  return at == null ? 0 : f - at > near ? at : l.find((v) => v < at) || 0;
}
/* f 자리의 빈칸: 앞 조각의 끝(없으면 곡 처음)부터 뒤 조각까지. 뒤에 조각이 없으면 null */
function gapAt(t, f) {
  let a = 0, next = null;
  for (const c of t.clips) { if (c.start <= f && clipEnd(c) > f) return null; if (clipEnd(c) <= f) a = Math.max(a, clipEnd(c)); else if (!next || c.start < next.start) next = c; }
  return next && next.start - a > 480 ? { a, b: next.start, next } : null;
}
/* 빈칸을 없애고 뒤를 당긴다. how: 'one' 바로 뒤 조각만, 'track' 이 트랙의 뒤 조각 모두, 'all' 모든 트랙에서 그 시간을 잘라 낸다 */
function closeGap(s, t, g, how) {
  const d = g.b - g.a, back = (v) => v >= g.b ? v - d : Math.min(v, g.a);
  if (how === 'one') { g.next.start -= d; return; }
  for (const q of how === 'all' ? s.tracks : [t]) {
    if (how === 'all') clearRange(s, q, g.a, g.b);
    for (const c of q.clips) if (c.start >= g.b) c.start -= d;
    // 골라 두지 않은 다른 녹음도 함께 당겨야 나중에 골라도 자리가 맞는다
    for (const k of q.takes || []) for (const x of k.list) for (const c of x.clips || []) if (c.start >= g.b) c.start -= d;
    q.autos = q.autos.filter((p) => p.t <= g.a || p.t >= g.b); for (const p of q.autos) p.t = back(p.t);
  }
  if (how === 'all') for (const m of s.marks) m.t = back(m.t);
}
/* 연주하는 곳만 [처음, 끝] 으로 찾는다. pk 는 1초에 100칸인 크기 표, level 이 클수록 작은 소리도 빈 곳으로 본다 (0, 1, 2) */
function playedSpans(pk, off, len, level) {
  const i0 = Math.floor(off / 480), i1 = Math.min(pk.length, Math.ceil((off + len) / 480)), v = [];
  for (let i = i0; i < i1; i++) v.push((pk[i] / 255) * (pk[i] / 255));
  if (v.length < 8) return null;
  const q = v.slice().sort((x, y) => x - y), top = q[Math.floor(q.length * 0.97)], low = q[Math.floor(q.length * 0.1)];
  if (top < 0.002) return null;
  const th = Math.max(top * [0.025, 0.06, 0.12][level], Math.min(low * 2.5, top * 0.12)), out = [];
  for (let i = 0; i < v.length; i++) {
    if (v[i] <= th) continue;
    let e = i; while (e + 1 < v.length && v[e + 1] > th) e++;
    // 0.06초보다 짧은 것은 부딪히는 소리로 보고 넘긴다. 사이가 0.7초보다 짧으면 이어진 연주다
    if (e - i >= 6) { const p = out[out.length - 1]; if (p && i - p[1] < 70) p[1] = e + 1; else out.push([i, e + 1]); }
    i = e;
  }
  // 음이 시작하기 조금 전부터, 여운이 사라질 때까지 넉넉히 남긴다
  const l = [];
  for (const [x, y] of out) { const a = Math.max(off, (i0 + x) * 480 - 4800), b = Math.min(off + len, (i0 + y) * 480 + 19200), p = l[l.length - 1]; if (p && a - p[1] < 4800) p[1] = b; else l.push([a, b]); }
  return l;
}
/* 연주하는 곳만 남기고 비운다. 남은 소리는 제자리에 있다. spans: 조각 id 마다 playedSpans 가 찾은 것 */
function keepSpans(s, t, spans) {
  let cut = 0;
  for (const c of t.clips.slice()) {
    const l = spans.get(c.id); if (!l || !l.length) continue;
    const kept = l.reduce((n, [a, b]) => n + b - a, 0); if (c.len - kept < 9600) continue;
    cut += c.len - kept;
    const put = l.map(([a, b], i) => Object.assign({}, c, { id: i ? s.nextId++ : c.id, start: c.start + a - c.off, off: a, len: b - a, fi: a === c.off ? c.fi : 960, fo: b === c.off + c.len ? c.fo : 4800 }));
    t.clips.splice(t.clips.indexOf(c), 1, ...put);
  }
  return cut;
}
/* 절을 찾은 결과(초)를 곡 표시로 바꾼다. c 는 그 소리를 쓰는 조각 */
function versesToMarks(r, c) {
  const at = (sec) => c.start + Math.round(sec * SR_) - c.off, out = [], put = (sec, name) => { const t = at(sec); if (t >= c.start - 4800 && t < clipEnd(c) - SR_) out.push({ t: Math.max(0, t), name }); };
  if (!r || !r.bounds.length) return out;
  const b = r.bounds, n = b.length - 1;
  if (b[0] - r.start > 3) put(r.start, '전주');
  for (let i = 0; i < n; i++) put(b[i], i + 1 + '절');
  if (r.end - b[n] > 4) put(b[n], '후주');
  return out;
}
/* 쓰지 않는 소리 파일 기록을 지운다 (파일은 다음에 곡을 열 때 치운다) */
function prune(s) {
  const src = new Set(), keys = new Set();
  for (const t of s.tracks) for (const c of t.clips) { src.add(c.src); const ck = cleanKey(t, c.src); if (ck) keys.add(ck); const tk = tuneKey(t, ck || c.src); if (tk) keys.add(tk); }
  if (s.pending) src.add(s.pending.file);
  for (const t of s.tracks) {
    t.takes = (t.takes || []).filter((g) => t.clips.some((c) => c.tk === g.id));
    for (const g of t.takes) for (const k of g.list) for (const c of k.clips || []) src.add(c.src);
  }
  // 다듬기 전의 소리도 되돌릴 수 있게 남겨 둔다
  for (const k of src) { const r = s.srcs[k]; if (r && r.raw) src.add(r.raw); if (r && r.st) src.add(r.st.src); }
  for (const k of Object.keys(s.srcs)) if (!src.has(k)) delete s.srcs[k];
  for (const k of Object.keys(s.proc)) if (!keys.has(k)) delete s.proc[k];
}

/* 엔진이 읽는 상태 글. hide: {track, a, b} 구간은 잠시 비운다 (다시 녹음할 때) */
function stateText(s, dir, hide, irDir) {
  const L = ['M ' + masterLine(s.master), 'B ' + s.bpm + ' ' + s.beats];
  for (const t of s.tracks) {
    L.push('T ' + [t.id, +t.vol.toFixed(4), +t.pan.toFixed(4), t.mute ? 1 : 0, t.solo ? 1 : 0, +(t.mix == null ? 1 : t.mix).toFixed(4)].join(' '));
    for (const x of t.chain) { const l = fxText(x, s.bpm, irDir || '/ir', s); if (l) L.push(l); }
    for (const a of t.autos) L.push('A ' + Math.round(a.t) + ' ' + (+a.v.toFixed(4)));
    let clips = t.clips;
    if (hide && hide.track === t.id) { const tmp = { nextId: 1e9 }, copy = { clips: t.clips.map((c) => Object.assign({}, c)) }; clearRange(tmp, copy, hide.a, hide.b); clips = copy.clips; }
    for (const c of clips) L.push('C ' + dir + '/' + procSteps(s, t, c.src).file + ' ' + [c.start, c.off, c.len, +c.gain.toFixed(4), Math.round(c.fi), Math.round(c.fo)].join(' '));
  }
  return L.join('\n') + '\n';
}

/* 다시 녹음하기 전에 앞부분을 들려준다. at 앞의 bars 마디에 들리는 소리가 있으면 그만큼 앞에서, 없으면 바로 at 에서 시작한다 */
function leadFrom(s, at, bars) {
  const from = Math.max(0, Math.round(at - bars * SR_ * 60 / s.bpm * s.beats)), solo = s.tracks.some((t) => t.solo);
  return s.tracks.some((t) => !t.mute && (!solo || t.solo) && t.clips.some((c) => c.start < at - 480 && clipEnd(c) > from + 480)) ? from : at;
}
/* 녹음이 끝난 파일로 조각을 만든다. rec: {file, track, from, countIn, a, b} (소리는 a 부터 b 까지만 쓴다. b 가 없으면 끝까지) */
function placeRecording(s, rec, frames, lat) {
  const t = track(s, rec.track) || s.tracks[0];
  const a = rec.a >= 0 ? rec.a : rec.from;
  const off = rec.countIn + lat + (a - rec.from);
  let len = frames - off;
  if (rec.b >= 0) len = Math.min(len, rec.b - rec.a);
  if (len < MIN_CLIP) return null;
  s.srcs[rec.file] = { frames, ch: 1, name: t.name, kind: 'rec' };
  const c = clipFor(s, rec.file, a, off, len), end = a + len, g = keepTake(s, t, a, end);
  // 끝부분만 조금 덜 녹음했으면, 전 녹음의 꼬리가 남아 들리지 않게 한다
  if (g && !(rec.b >= 0)) for (const o of t.clips.slice()) if (o.tk === g.id && o.start >= a - SR_ * 0.3 && o.start < end && clipEnd(o) > end && clipEnd(o) - end < o.len * 0.2) clearRange(s, t, end, clipEnd(o));
  if (g) c.tk = g.id;
  t.clips.push(c);
  settle(s, t, c);
  return c;
}

/* ───── 여러 번 녹음한 것. 묶음(takes)마다 고른 하나만 트랙에 놓이고, 나머지는 모양만 적어 둔다 */
const SR_ = 48000;
const copyClips = (l) => l.map((c) => Object.assign({}, c));
/* [a, b) 에 새로 녹음하기 전에, 지금 놓인 것을 한 벌로 남긴다. 겹치는 소리가 없으면 null */
function keepTake(s, t, a, b) {
  const old = t.clips.filter((c) => Math.min(b, clipEnd(c)) - Math.max(a, c.start) > MIN_CLIP);
  if (!old.length) return null;
  t.takes = t.takes || [];
  let g = t.takes.find((x) => old.some((c) => c.tk === x.id));
  if (!g) { g = { id: s.nextId++, cur: 0, list: [{ n: 1, clips: null }] }; t.takes.push(g); }
  for (const c of old) if (!t.takes.some((x) => x.id === c.tk)) c.tk = g.id;
  g.list[g.cur].clips = copyClips(t.clips.filter((c) => c.tk === g.id));
  g.list.push({ n: Math.max(...g.list.map((x) => x.n)) + 1, clips: null }); g.cur = g.list.length - 1;
  if (g.list.length > 20) { g.list.shift(); g.cur--; }
  return g;
}
const takeGroup = (t, c) => c && c.tk && (t.takes || []).find((g) => g.id === c.tk);
function pickTake(s, t, g, k) {
  if (k === g.cur || !g.list[k]) return null;
  g.list[g.cur].clips = copyClips(t.clips.filter((c) => c.tk === g.id));
  t.clips = t.clips.filter((c) => c.tk !== g.id);
  const put = copyClips(g.list[k].clips); put.forEach((c) => { c.id = s.nextId++; c.tk = g.id; });
  for (const c of put) { t.clips.push(c); settle(s, t, c); }
  g.list[k].clips = null; g.cur = k;
  return put[0] || null;
}
function dropTake(t, g, k) {
  if (k === g.cur) return;
  g.list.splice(k, 1); if (g.cur > k) g.cur--;
  if (g.list.length < 2) { t.takes.splice(t.takes.indexOf(g), 1); for (const c of t.clips) if (c.tk === g.id) delete c.tk; }
}

/* 조각을 n 번 되풀이해 이어 놓는다. 길이가 박자에 거의 맞으면 박자에 맞춰 놓아 어긋나지 않게 한다 */
function repeatClip(s, t, c, n, beat) {
  const k = Math.max(1, Math.round(c.len / beat)), step = Math.abs(k * beat - c.len) < beat * 0.2 ? k * beat : c.len, out = [];
  for (let i = 1; i < n; i++) { const x = Object.assign({}, c, { id: s.nextId++, start: Math.round(c.start + step * i) }); delete x.tk; if (c.len > step) x.len = Math.min(x.len, Math.round(step)); out.push(x); }
  for (const x of out) { t.clips.push(x); settle(s, t, x); }
  return out;
}
/* 소리가 시작하고 끝나는 곳. pk 는 1초에 100칸인 크기 표(제곱근으로 적혀 있다) */
function soundRange(pk, off, len) {
  const i0 = Math.floor(off / 480), i1 = Math.min(pk.length, Math.ceil((off + len) / 480)), v = [];
  for (let i = i0; i < i1; i++) v.push((pk[i] / 255) * (pk[i] / 255));
  if (v.length < 8) return null;
  const q = v.slice().sort((a, b) => a - b), top = q[Math.floor(q.length * 0.98)], low = q[Math.floor(q.length * 0.1)];
  if (top < 0.002) return null;
  const th = Math.max(top * 0.03, Math.min(low * 3, top * 0.2)), on = (i) => v[i] > th && v[i + 1] > th && v[i + 2] > th;
  let a = 0, b = v.length - 1; while (a < v.length && !on(a)) a++; while (b > 1 && !(v[b] > th && v[b - 1] > th && v[b - 2] > th)) b--;
  if (a >= b) return null;
  return [Math.max(off, (i0 + a) * 480 - 3840), Math.min(off + len, (i0 + b + 1) * 480 + 14400)];
}
/* 저장할 파일 이름. 따로 정하지 않았으면 곡 이름을 쓴다 */
const AUTO_NAMES = ['녹음', '곡', '리듬', '마스터링', '속도와 키'];
const autoName = (n) => new RegExp('^\\d{1,2}월 \\d{1,2}일 (' + AUTO_NAMES.join('|') + ')( 복사)*$').test(n);
const cleanName = (n) => n.replace(/[\\/:*?"<>|]|\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim().replace(/\.(mp3|m4a|wav|mp4|jpg)$/i, '').replace(/^[. ]+/, '').slice(0, 60).trim();
const fileName = (s) => s.file || cleanName(s.name) || '녹음';
/* 곡 이름이 날짜로 저절로 붙은 그대로면 곡 이름도 같이 바꾸고 true 를 돌려준다 */
function setFileName(s, text) {
  const n = cleanName(text);
  if (!n || n === cleanName(s.name)) { delete s.file; return false; }
  if (!autoName(s.name)) { s.file = n; return false; }
  if (s.cover && s.cover.title === s.name) s.cover.title = n;
  s.name = n; delete s.file; return true;
}

if (typeof module !== 'undefined') module.exports = { cleanName, autoName, fileName, setFileName, newSong, upgrade, trackKind, newTrack, clipFor, splitClip, clearRange, settle, freeze, pasteClip, copyOf, pasteAll, stretchFrom, stretchSpan, trimStart, trimEnd, procSteps, songNeeds, prune, keepTake, pickTake, dropTake, takeGroup, repeatClip, soundRange, prevStart, gapAt, closeGap, playedSpans, keepSpans, versesToMarks, stateText, placeRecording, songEnd, clipEnd };
