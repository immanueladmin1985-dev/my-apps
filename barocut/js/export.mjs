/* 영상 파일 만들기: 미리 보기와 같은 그리기 함수로 장면을 한 장씩 그려 MP4로 묶습니다 (Mediabunny) */
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, canEncodeVideo, canEncodeAudio } from '../vendor/mediabunny/mediabunny.min.mjs';
import { decodeRange, frames, closeInputs } from './media.mjs?v=6';

const FPS = 30, ASR_ = 48000;
function userErr(msg, e) { const x = new Error(e ? String(e.message || e) : msg); x.userMsg = msg; return x; }

/* 소리 섞기: 클립 소리 + 말소리 다듬기 + 음악, 마지막에 크기 맞추기 */
async function mixAudio(P, M, dur, onP) {
  const len = Math.max(1, Math.ceil(dur * ASR_));
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new OAC(2, len, ASR_);
  const master = ctx.createGain(); master.connect(ctx.destination);
  let voiceIn = master;
  if (P.aud && P.aud.voice) {
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
    const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 3000; pk.gain.value = 3; pk.Q.value = 0.8;
    const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -24; cp.ratio.value = 3; cp.attack.value = 0.01; cp.release.value = 0.2;
    const mk = ctx.createGain(); mk.gain.value = 1.4;
    voiceIn = ctx.createGain(); voiceIn.connect(hp); hp.connect(pk); pk.connect(cp); cp.connect(mk); mk.connect(master);
  }
  let any = false;
  const place = (r, at, vol, fin, fout, dest, maxLen) => {
    const n = Math.min(r.ch[0].length, Math.floor(maxLen * r.sr));
    if (n <= 0) return;
    const b = ctx.createBuffer(r.ch.length, n, r.sr);
    r.ch.forEach((c, i) => b.getChannelData(i).set(c.subarray(0, n)));
    const s = ctx.createBufferSource(); s.buffer = b;
    const g = ctx.createGain(), d = n / r.sr, end = at + d;
    g.gain.setValueAtTime(fin > 0 ? 0 : vol, at);
    if (fin > 0) g.gain.linearRampToValueAtTime(vol, at + Math.min(fin, d / 2));
    if (fout > 0) { g.gain.setValueAtTime(vol, Math.max(at, end - Math.min(fout, d / 2))); g.gain.linearRampToValueAtTime(0, end); }
    s.connect(g); g.connect(dest); s.start(at); any = true;
  };
  const lay = Render.layout(P).L, music = P.music || [];
  const total = lay.length + music.length;
  let k = 0;
  for (const s of lay) {
    onP(++k / total);
    const c = s.c, m = M[c.mid];
    if (!m || m.kind !== 'video' || c.mute || !(c.vol > 0)) continue;
    const r = await decodeRange(m, c.in, c.out);
    if (r) place(r, s.start, c.vol, c.fin || 0, c.fout || 0, voiceIn, s.end - s.start);
  }
  for (const mu of music) {
    onP(++k / total);
    const m = M[mu.mid]; if (!m || !(mu.vol > 0) || mu.t0 >= dur) continue;
    const r = await decodeRange(m, mu.in, mu.out);
    if (r) place(r, mu.t0, mu.vol, mu.fin || 0, mu.fout || 0, master, dur - mu.t0);
  }
  if (!any) return null;
  const buf = await new Promise((ok, no) => {
    ctx.oncomplete = e => ok(e.renderedBuffer);
    const p = ctx.startRendering(); if (p && p.then) p.then(ok, no);
  });
  let peak = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; } }
  if (peak > 0) {
    const want = 0.89;
    const g = P.aud && P.aud.norm ? Math.min(4, want / peak) : (peak > 0.99 ? 0.99 / peak : 1);
    if (Math.abs(g - 1) > 0.01) for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= g; }
  }
  return buf;
}
function sliceBuf(buf, s, e) {
  const n = e - s, b = new AudioBuffer({ length: n, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate });
  for (let c = 0; c < buf.numberOfChannels; c++) b.copyToChannel(buf.getChannelData(c).subarray(s, e), c);
  return b;
}

export function exportVideo(P, M, opts) {
  let stopped = false, output = null;
  const onP = opts.onProgress || (() => {});
  const done = (async () => {
    await Render.fonts();
    const [W0, H0] = Render.size(P), q = opts.quality || 1080, k = Math.min(1, q / Math.min(W0, H0));
    const W = Math.round(W0 * k / 2) * 2, H = Math.round(H0 * k / 2) * 2;
    const dur = Render.duration(P), N = Math.max(1, Math.round(dur * FPS));
    const bitrate = q >= 1080 ? 8e6 : 4e6;
    if (typeof VideoEncoder === 'undefined') throw userErr('이 브라우저는 영상 만들기를 지원하지 않습니다. 크롬 최신판이나 iOS 17 이상의 사파리에서 열어 주세요.');
    let vcodec = null;
    for (const c of ['avc', 'vp9', 'av1']) { if (await canEncodeVideo(c, { width: W, height: H, bitrate })) { vcodec = c; break; } }
    if (!vcodec) throw userErr('이 기기에서는 이 크기의 영상을 만들 수 없습니다. 화질을 720p로 바꿔 보세요.');
    let acodec = null;
    if (typeof AudioEncoder !== 'undefined' && await canEncodeAudio('aac')) acodec = 'aac';
    if (!acodec) {
      try { const mod = await import('../vendor/mediabunny/mediabunny-aac-encoder.min.mjs'); mod.registerAacEncoder(); if (await canEncodeAudio('aac')) acodec = 'aac'; } catch (e) { console.warn(e); }
    }
    if (!acodec && typeof AudioEncoder !== 'undefined' && await canEncodeAudio('opus')) acodec = 'opus';

    onP(0.01, '소리를 섞는 중');
    let abuf = null;
    try { abuf = await mixAudio(P, M, dur, f => onP(0.01 + 0.12 * f, '소리를 섞는 중')); } catch (e) { console.warn('소리 섞기 실패', e); }
    if (stopped) return null;

    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { alpha: false });
    output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
    const vs = new CanvasSource(cv, { codec: vcodec, bitrate, keyFrameInterval: 2, latencyMode: 'quality' });
    output.addVideoTrack(vs, { frameRate: FPS });
    let as = null;
    if (abuf && acodec) { as = new AudioBufferSource({ codec: acodec, bitrate: 160e3 }); output.addAudioTrack(as); }
    await output.start();

    let aPos = 0;
    const feedAudio = async upto => {
      if (!as) return;
      const end = Math.min(abuf.length, Math.floor(upto * abuf.sampleRate));
      while (end - aPos >= abuf.sampleRate || (end === abuf.length && aPos < end)) {
        const e = Math.min(end, aPos + abuf.sampleRate);
        await as.add(sliceBuf(abuf, aPos, e)); aPos = e;
      }
    };
    const lay = Render.layout(P).L, maxSide = Math.max(W, H);
    let i = 0, t0 = performance.now();
    for (let si = 0; si < lay.length; si++) {
      const s = lay[si], c = s.c, m = M[c.mid];
      const iEnd = si === lay.length - 1 ? N : Math.min(N, Math.round(s.end * FPS));
      if (iEnd <= i) continue;
      const idx = [], times = [];
      for (let f = i; f < iEnd; f++) {
        idx.push(f);
        times.push(Math.min(Math.max(c.in, c.in + (f / FPS - s.start)), Math.max(c.in, c.out - 0.5 / FPS)));
      }
      let n = 0;
      for await (const src of frames(m, times, maxSide)) {
        if (stopped) break;
        const f = idx[n], t = f / FPS;
        Render.draw(g, P, t, src, { at: { c, i: si, start: s.start, end: s.end, local: times[n] } });
        await vs.add(t, 1 / FPS);
        await feedAudio(t + 1 / FPS);
        n++;
        if (f % 5 === 0) {
          const done1 = (f + 1) / N, el = (performance.now() - t0) / 1000, left = done1 > 0.03 ? el / done1 * (1 - done1) : 0;
          onP(0.14 + 0.84 * done1, `영상을 만드는 중 ${Math.round(done1 * 100)}%${left > 3 ? ` · 약 ${left > 90 ? Math.round(left / 60) + '분' : Math.round(left) + '초'} 남음` : ''}`);
        }
        if (n >= idx.length) break;
      }
      if (stopped) break;
      i = iEnd;
    }
    if (stopped) { try { await output.cancel(); } catch (e) {} closeInputs(); return null; }
    await feedAudio(dur + 1);
    onP(0.99, '마무리하는 중');
    vs.close(); if (as) as.close();
    await output.finalize();
    closeInputs();
    const blob = new Blob([output.target.buffer], { type: 'video/mp4' });
    if (abuf && !as) blob.noAudio = true;
    return blob;
  })();
  return { done, stop() { stopped = true; } };
}
