/* 영상 파일 열기와 내보내기 (읽는 부분은 바로컷의 media.mjs를 같이 씀) */
import { AudioBufferSink, Output, Mp4OutputFormat, BufferTarget, StreamTarget, CanvasSource, AudioBufferSource, canEncodeVideo, canEncodeAudio } from '../../barocut/vendor/mediabunny/mediabunny.min.mjs';
import { inputOf, decodeRange, frames, closeInputs, forget } from '../../barocut/js/media.mjs';
export { closeInputs, forget };

const SR8 = 8000, FPS = 30, OUT_SR = 48000;

/* 길이, 크기, 소리가 있는지 */
export async function probe(c) {
  const inp = inputOf(c), v = await inp.getPrimaryVideoTrack(), a = await inp.getPrimaryAudioTrack();
  c.dur = await inp.computeDuration();
  c.hasA = !!a; c.hasV = false; c.blind = false;
  if (v) { c.w = v.displayWidth; c.h = v.displayHeight; c.hasV = typeof VideoDecoder !== 'undefined' && await v.canDecode(); c.blind = !c.hasV; }
  if (!(c.dur > 0) || (!v && !a)) throw new Error('영상이나 소리가 없습니다');
}

/* 전체 소리를 8kHz 한 줄로 (싱크와 파형용). 긴 영상도 조금씩 풀어서 메모리를 적게 씀 */
export async function sound8k(c, onP) {
  if (!c.hasA) return new Float32Array(0);
  const x = new Float32Array(Math.ceil(c.dur * SR8)), cnt = new Uint8Array(x.length);
  const put = (chs, sr, at) => {
    const n = chs[0].length, g = 1 / chs.length;
    for (let i = 0; i < n; i++) {
      const p = Math.floor((at + i / sr) * SR8);
      if (p < 0 || p >= x.length) continue;
      let v = 0;
      for (const d of chs) v += d[i];
      x[p] += v * g; cnt[p]++;
    }
  };
  const tr = await inputOf(c).getPrimaryAudioTrack();
  if (typeof AudioDecoder !== 'undefined' && await tr.canDecode()) {
    let last = 0;
    for await (const { buffer, timestamp } of new AudioBufferSink(tr).buffers()) {
      put(Array.from({ length: Math.min(2, buffer.numberOfChannels) }, (_, i) => buffer.getChannelData(i)), buffer.sampleRate, timestamp);
      if (timestamp - last > 5) { last = timestamp; onP(timestamp / c.dur); }
    }
  } else {
    const r = await decodeRange(c, 0, c.dur);
    if (r) put(r.ch, r.sr, 0);
  }
  for (let i = 0; i < x.length; i++) if (cnt[i] > 1) x[i] /= cnt[i];
  return x;
}

function userErr(msg) { const e = new Error(msg); e.userMsg = msg; return e; }

/* t0~t1초 소리를 섞어 48kHz AudioBuffer로 */
async function mixChunk(asegs, t0, t1) {
  const ctx = new OfflineAudioContext(2, Math.round((t1 - t0) * OUT_SR), OUT_SR);
  for (const s of asegs) {
    const a = Math.max(t0, s.a), b = Math.min(t1, s.b), c = s.c;
    if (!c || b - a < 1e-4) continue;
    const la = Math.max(0, (a - c.off) * c.rate), lb = (b - c.off) * c.rate, from = Math.max(0, la - 0.05);
    const r = await decodeRange(c, from, lb + 0.05);
    if (!r) continue;
    const buf = ctx.createBuffer(r.ch.length, r.ch[0].length, r.sr);
    r.ch.forEach((d, i) => buf.copyToChannel(d, i));
    const src = ctx.createBufferSource(), g = ctx.createGain(), v = s.gain;
    src.buffer = buf; src.playbackRate.value = c.rate;
    /* 소리가 다른 영상으로 넘어가는 자리에서만 딱 소리가 안 나게 짧게 줄이고 키움 */
    g.gain.setValueAtTime(v, 0);
    if (a === s.a) { g.gain.setValueAtTime(0, a - t0); g.gain.linearRampToValueAtTime(v, a - t0 + Math.min(0.01, (b - a) / 2)); }
    if (b === s.b) { g.gain.setValueAtTime(v, Math.max(a - t0, b - t0 - 0.01)); g.gain.linearRampToValueAtTime(0, b - t0); }
    src.connect(g); g.connect(ctx.destination);
    src.start(a - t0, la - from, (b - a) * c.rate);
  }
  return ctx.startRendering();
}

/* job: { segs, asegs, from, to, W, H, writable(없으면 메모리에), onP(비율, 글), stopped() }
   돌려주는 값: writable 이면 true, 아니면 Blob. 그만두면 null */
export async function makeVideo(job) {
  const { segs, asegs, from, to, W, H, onP } = job, dur = to - from, N = Math.max(1, Math.round(dur * FPS));
  if (typeof VideoEncoder === 'undefined') throw userErr('이 브라우저는 영상 만들기를 지원하지 않습니다. 크롬이나 엣지 최신판에서 열어 주세요.');
  const bitrate = Math.min(W, H) >= 1080 ? 10e6 : 5e6;
  let vcodec = null, acodec = null;
  for (const k of ['avc', 'vp9', 'av1']) if (!vcodec && await canEncodeVideo(k, { width: W, height: H, bitrate })) vcodec = k;
  if (!vcodec) throw userErr('이 기기에서는 이 크기로 만들 수 없습니다. 화질을 720으로 바꿔 보세요.');
  if (typeof AudioEncoder === 'undefined' || !await canEncodeAudio('aac')) {
    try { (await import('../../barocut/vendor/mediabunny/mediabunny-aac-encoder.min.mjs')).registerAacEncoder(); } catch (e) { console.warn(e); }
  }
  for (const k of ['aac', 'opus']) if (!acodec && await canEncodeAudio(k)) acodec = k;
  const hasSound = asegs.some(s => s.c);
  if (hasSound && !acodec) throw userErr('이 브라우저에서는 소리를 넣을 수 없습니다. 크롬이나 엣지 최신판에서 열어 주세요.');

  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { alpha: false });
  const target = job.writable ? new StreamTarget(job.writable, { chunked: true }) : new BufferTarget();
  const out = new Output({ format: new Mp4OutputFormat({ fastStart: job.writable ? false : 'in-memory' }), target });
  const vs = new CanvasSource(cv, { codec: vcodec, bitrate, keyFrameInterval: 2, latencyMode: 'quality' });
  out.addVideoTrack(vs, { frameRate: FPS });
  let as = null, aPos = 0;
  if (hasSound) { as = new AudioBufferSource({ codec: acodec, bitrate: 192e3 }); out.addAudioTrack(as); }
  /* 실제 길이는 그림 장 수에 맞춤 */
  const len = N / FPS;
  const feed = async upto => {
    while (as && aPos < len - 1e-6 && aPos < upto) {
      const e = Math.min(len, aPos + 10);
      await as.add(await mixChunk(asegs, from + aPos, from + e)); aPos = e;
    }
  };
  try {
    await out.start();
    const began = performance.now();
    let f = 0;
    for (const s of segs) {
      const end = s === segs[segs.length - 1] ? N : Math.min(N, Math.round((s.b - from) * FPS));
      if (end <= f) continue;
      const times = [];
      for (let i = f; i < end; i++) times.push(s.c ? Math.min(Math.max(0, (from + (i + 0.5) / FPS - s.c.off) * s.c.rate), s.c.dur - 0.01) : 0);
      const list = s.c ? frames(s.c, times, Math.max(W, H)) : times.map(() => null);
      if (!s.c) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
      for await (const src of list) {
        if (job.stopped()) break;
        await feed(f / FPS + 1);
        if (src) drawFrame(g, W, H, src, s.c.fit);
        await vs.add(f / FPS, 1 / FPS);
        if (++f % 10 === 0) {
          const p = f / N, left = (performance.now() - began) / 1000 / p * (1 - p);
          onP(p, `${Math.floor(p * 100)}%` + (p > 0.03 && left > 3 ? ` · ${left > 90 ? Math.round(left / 60) + '분' : Math.round(left) + '초'} 남음` : ''));
        }
        if (f >= end) break;
      }
      if (job.stopped()) { await out.cancel(); return null; }
    }
    await feed(len);
    onP(1, '마무리하는 중');
    vs.close(); if (as) as.close();
    await out.finalize();
    return job.writable ? true : new Blob([target.buffer], { type: 'video/mp4' });
  } catch (e) {
    try { await out.cancel(); } catch (e2) {}
    throw e;
  } finally { closeInputs(); }
}
