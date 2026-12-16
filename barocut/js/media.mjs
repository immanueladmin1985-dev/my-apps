/* 원본 파일에서 소리·그림 꺼내기 (Mediabunny, 안 되면 브라우저 기본 기능) */
import { Input, BlobSource, ALL_FORMATS, AudioBufferSink, CanvasSink } from '../vendor/mediabunny/mediabunny.min.mjs';

const inputs = new Map();
export function inputOf(m) {
  let i = inputs.get(m.id);
  if (!i) { i = new Input({ source: new BlobSource(m.blob), formats: ALL_FORMATS }); inputs.set(m.id, i); }
  return i;
}
/* 한 파일의 읽기 도구를 버려서 다음에 새로 만들게 함 (실패한 뒤 다시 해 볼 때) */
export function forget(m) {
  const i = inputs.get(m.id); inputs.delete(m.id); whole.delete(m.id);
  try { if (i && i.dispose) i.dispose(); } catch (e) {}
}
export function closeInputs() {
  inputs.forEach(i => { try { if (i.dispose) i.dispose(); } catch (e) {} });
  inputs.clear(); whole.clear();
}

/* 파일 전체를 한 번에 풀기 (예전 브라우저용) */
const whole = new Map();
let actx = null;
async function decodeWhole(m) {
  if (whole.has(m.id)) return whole.get(m.id);
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!actx) actx = new AC();
  const ab = await m.blob.arrayBuffer();
  const buf = await new Promise(ok => {
    try { const r = actx.decodeAudioData(ab, ok, () => ok(null)); if (r && r.catch) r.catch(() => ok(null)); } catch (e) { ok(null); }
  });
  whole.set(m.id, buf);
  return buf;
}

/* a~b초 구간의 소리를 { sr, ch:[Float32Array] } 로 */
export async function decodeRange(m, a, b) {
  if (!m || m.missing || !m.blob || b <= a) return null;
  try {
    if (typeof AudioDecoder === 'undefined') throw new Error('no AudioDecoder');
    const tr = await inputOf(m).getPrimaryAudioTrack();
    if (!tr) return null;
    if (!(await tr.canDecode())) throw new Error('cannot decode');
    const sink = new AudioBufferSink(tr);
    let sr = 0, out = null, len = 0;
    for await (const { buffer, timestamp } of sink.buffers(a, b)) {
      if (!out) { sr = buffer.sampleRate; len = Math.ceil((b - a) * sr); out = [0, 1].slice(0, Math.min(2, buffer.numberOfChannels)).map(() => new Float32Array(len)); }
      const off = Math.round((timestamp - a) * sr);
      for (let c = 0; c < out.length; c++) {
        const d = buffer.getChannelData(Math.min(c, buffer.numberOfChannels - 1));
        const s0 = Math.max(0, -off), n = Math.min(d.length - s0, len - (off + s0));
        if (n > 0) out[c].set(d.subarray(s0, s0 + n), off + s0);
      }
    }
    return out ? { sr, ch: out } : null;
  } catch (e) {
    console.warn('소리 풀기: 브라우저 기본 기능으로', e);
    const first = (e && e.message) || String(e);
    let buf = null;
    try { buf = await decodeWhole(m); } catch (e2) { throw new Error('소리를 풀지 못했습니다 (' + first + ' / ' + ((e2 && e2.message) || e2) + ')'); }
    if (!buf) throw new Error('소리를 풀지 못했습니다 (' + first + ')');
    const sr = buf.sampleRate, s = Math.max(0, Math.floor(a * sr)), n = Math.max(0, Math.min(buf.length, Math.ceil(b * sr)) - s);
    if (!n) return null;
    const ch = [];
    for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) ch.push(buf.getChannelData(c).slice(s, s + n));
    return { sr, ch };
  }
}

/* 16kHz 한 줄 소리로 바꾸기 (음성 인식용) */
export function toMono16k(r) {
  const { sr, ch } = r, n = ch[0].length, k = sr / 16000, len = Math.floor(n / k), out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const x = i * k, j = Math.floor(x), f = x - j, j2 = Math.min(n - 1, j + 1);
    let v = 0;
    for (const c of ch) v += c[j] * (1 - f) + c[j2] * f;
    out[i] = v / ch.length;
  }
  return out;
}

/* 영상에서 정한 시각들의 그림을 차례로 꺼냄. 안 되면 <video>로 하나씩 찾아감 */
export async function* frames(m, times, maxSide) {
  if (!m || m.missing) { for (const t of times) yield null; return; }
  if (m.kind === 'image') { for (const t of times) yield m.img || null; return; }
  let sink = null;
  try {
    if (typeof VideoDecoder === 'undefined') throw new Error('no VideoDecoder');
    const tr = await inputOf(m).getPrimaryVideoTrack();
    if (!tr || !(await tr.canDecode())) throw new Error('cannot decode');
    const dw = tr.displayWidth, dh = tr.displayHeight, s = Math.min(1, maxSide / Math.max(dw, dh));
    sink = new CanvasSink(tr, { width: Math.max(2, Math.round(dw * s)), height: Math.max(2, Math.round(dh * s)), fit: 'fill', poolSize: 2 });
  } catch (e) { sink = null; }
  let n = 0;
  if (sink) {
    let last = null;
    try {
      for await (const w of sink.canvasesAtTimestamps(times)) { if (w) last = w.canvas; n++; yield last; }
      return;
    } catch (e) { console.warn('그림 꺼내기: 브라우저 기본 기능으로', e); }
  }
  yield* elemFrames(m, times.slice(n));
}
async function* elemFrames(m, times) {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';
  document.body.appendChild(v);
  try {
    v.src = m.url;
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('영상을 열지 못했습니다')); setTimeout(ok, 8000); });
    for (const t of times) {
      if (Math.abs(v.currentTime - t) > 0.0005) {
        await new Promise(ok => { const done = () => { v.removeEventListener('seeked', done); clearTimeout(to); ok(); }; const to = setTimeout(done, 3000); v.addEventListener('seeked', done); v.currentTime = t; });
      }
      yield v;
    }
  } finally { v.removeAttribute('src'); try { v.load(); } catch (e) {} v.remove(); }
}
