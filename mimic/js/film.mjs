/* 캐릭터의 움직임을 영상 파일(MP4)로 만듭니다. 모두 이 기기 안에서 합니다. */
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, AudioBufferSink, Input, BlobSource, ALL_FORMATS, canEncodeVideo, canEncodeAudio } from '../vendor/mediabunny/mediabunny.min.mjs';
import { pictures } from './read.mjs';
const FPS = 30;
export const SHAPES = { tall: [9, 16], square: [1, 1], wide: [16, 9] };
export const BACKS = { floor: '#e9e9e4', white: '#ffffff', green: '#00b140' };
const says = (m, e) => Object.assign(e || new Error(m), { say: m });

/* 원본 영상에서 쓴 구간의 소리만 꺼냅니다. */
async function sound(blob, from, dur) {
  const cut = (parts, rate, ch) => {
    const n = Math.ceil(dur * rate), out = new AudioBuffer({ length: n, sampleRate: rate, numberOfChannels: ch });
    for (const [b, at] of parts) for (let c = 0; c < ch; c++) { const s = b.getChannelData(Math.min(c, b.numberOfChannels - 1)); let o = Math.round((at - from) * rate), i = 0; if (o < 0) { i = -o; o = 0; } const m = Math.min(s.length - i, n - o); if (m > 0) out.copyToChannel(s.subarray(i, i + m), c, o); }
    return out;
  };
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  try {
    const tr = await input.getPrimaryAudioTrack(); if (!tr) return null;
    if (await tr.canDecode()) { const parts = []; for await (const w of new AudioBufferSink(tr).buffers(from, from + dur)) parts.push([w.buffer, w.timestamp]); if (parts.length) return cut(parts, parts[0][0].sampleRate, Math.min(2, parts[0][0].numberOfChannels)); }
    const ac = new OfflineAudioContext(2, 48000, 48000), all = await ac.decodeAudioData(await blob.arrayBuffer()); return cut([[all, 0]], all.sampleRate, Math.min(2, all.numberOfChannels));
  } finally { input.dispose(); }
}
const slice = (b, a, z) => { const o = new AudioBuffer({ length: z - a, sampleRate: b.sampleRate, numberOfChannels: b.numberOfChannels }); for (let c = 0; c < b.numberOfChannels; c++) o.copyToChannel(b.getChannelData(c).subarray(a, z), c); return o; };

/* draw(t, dt, w, h) 는 그 순간의 캐릭터 그림(캔버스)을 돌려줍니다. */
export async function film({ dur, from, blob, side, shape, back, pip, audio, draw, step, stop }) {
  if (typeof VideoEncoder === 'undefined') throw says('이 브라우저에서는 영상을 만들 수 없습니다. 크롬 최신판으로 열어 주세요.');
  const size = s => { const [a, b] = SHAPES[shape], k = s / Math.min(a, b); return [Math.round((a * k) / 2) * 2, Math.round((b * k) / 2) * 2]; };
  let W, H, codec = null, bitrate;
  for (const s of side > 720 ? [side, 720] : [side]) { [W, H] = size(s); bitrate = s > 720 ? 9e6 : 5e6; for (const c of ['avc', 'vp9', 'av1']) if (await canEncodeVideo(c, { width: W, height: H, bitrate })) { codec = c; break; } if (codec) break; }
  if (!codec) throw says('이 기기에서는 영상을 만들 수 없습니다. 크롬 최신판에서 다시 해 주세요.');
  let snd = null, ac = null;
  if (audio && blob) { try { snd = await sound(blob, from, dur); } catch (e) { console.warn(e); } }
  if (snd) {
    const o = { numberOfChannels: snd.numberOfChannels, sampleRate: snd.sampleRate, bitrate: 160e3 };
    if (await canEncodeAudio('aac', o)) ac = 'aac';
    if (!ac) { try { (await import('../vendor/mediabunny/mediabunny-aac-encoder.min.mjs')).registerAacEncoder(); if (await canEncodeAudio('aac', o)) ac = 'aac'; } catch (e) { console.warn(e); } }
    if (!ac && (await canEncodeAudio('opus', o))) ac = 'opus';
  }
  if (stop.now) return null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { alpha: false });
  const out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const vs = new CanvasSource(cv, { codec, bitrate, keyFrameInterval: 2 }); out.addVideoTrack(vs, { frameRate: FPS });
  let as = null; if (snd && ac) { as = new AudioBufferSource({ codec: ac, bitrate: 160e3 }); out.addAudioTrack(as); }
  const N = Math.max(2, Math.round(dur * FPS)), times = Array.from({ length: N }, (_, i) => from + i / FPS);
  let it = pip && blob ? pictures(blob, times) : null, last = null, pos = 0;
  await out.start();
  try {
    for (let i = 0; i < N; i++) {
      if (stop.now) { await out.cancel(); return null; }
      const t = i / FPS; g.fillStyle = BACKS[back]; g.fillRect(0, 0, W, H); g.drawImage(draw(t, i ? 1 / FPS : 0, W, H), 0, 0, W, H);
      if (it) {
        try { const r = await it.next(); if (r.done) it = null; else if (r.value) last = r.value; } catch (e) { console.warn(e); it = null; }
        if (last) { const m = Math.min(W, H) * 0.035, k = Math.min((W * (shape === 'wide' ? 0.22 : 0.27)) / last.width, (H * (shape === 'tall' ? 0.27 : 0.42)) / last.height), w = last.width * k, h = last.height * k; g.save(); g.beginPath(); if (g.roundRect) g.roundRect(m, m, w, h, m * 0.5); else g.rect(m, m, w, h); g.clip(); g.drawImage(last, m, m, w, h); g.restore(); }
      }
      await vs.add(t, 1 / FPS);
      if (as) { const end = i === N - 1 ? snd.length : Math.min(snd.length, Math.floor((t + 1) * snd.sampleRate)); if (end - pos >= snd.sampleRate / 2 || i === N - 1) { if (end > pos) await as.add(slice(snd, pos, end)); pos = end; } }
      step(i + 1, N, cv);
      if (i % 4 === 3) await new Promise(ok => setTimeout(ok, 0));
    }
    vs.close(); if (as) as.close(); await out.finalize();
  } catch (e) { try { await out.cancel(); } catch (x) {} throw e; } finally { if (it && it.return) it.return().catch(() => {}); }
  return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }), silent: !!(audio && blob && snd && !as), codec, W, H };
}
