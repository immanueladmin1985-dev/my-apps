/* 말소리로 자막 만들기: 영상 소리를 모아 30초 안쪽 조각으로 나눠 Whisper에 넣습니다 */
import { decodeRange, toMono16k } from './media.mjs';

const SR = 16000;
/* Whisper가 소리 없는 곳에서 지어내는 흔한 말 */
const JUNK = [/시청해\s*주셔서/, /구독\s*(과|와)?\s*좋아요/, /좋아요\s*(와|과)?\s*구독/, /다음\s*영상에서/, /자막\s*(제공|by)/i, /^\s*[.,!?…♪~\s-]*\s*$/, /MBC|KBS|SBS\s*뉴스/];
const MAXC = 16;

let worker = null;
function getWorker() {
  if (!worker) worker = new Worker(new URL('./asr-worker.mjs', import.meta.url), { type: 'module' });
  return worker;
}
function call(msg, onMsg, transfer) {
  return new Promise((ok, no) => {
    const w = getWorker();
    w.onmessage = e => { const d = e.data; if (d.type === 'err') no(new Error(d.msg)); else if (onMsg(d)) ok(d); };
    w.onerror = e => { e.preventDefault && e.preventDefault(); no(new Error(e.message || '음성 인식 프로그램을 불러오지 못했습니다 (인터넷 연결 또는 브라우저 문제)')); };
    w.postMessage(msg, transfer || []);
  });
}

/* 프로젝트 전체 시간에 맞춘 16kHz 소리 */
async function mixAudio(P, M, onP) {
  const lay = Render.layout(P), out = new Float32Array(Math.ceil(lay.dur * SR) + 1);
  let k = 0, tried = 0, got = 0, why = '';
  for (const s of lay.L) {
    k++; onP(k / lay.L.length);
    const m = M[s.c.mid];
    if (!m || m.kind !== 'video' || m.missing) continue;
    tried++;
    let r = null;
    try { r = await decodeRange(m, s.c.in, s.c.out); } catch (e) { why = String((e && e.message) || e); console.warn('소리 읽기', e); }
    if (!r) continue;
    got++;
    const mono = toMono16k(r), off = Math.round(s.start * SR);
    out.set(mono.subarray(0, Math.max(0, Math.min(mono.length, out.length - off))), off);
  }
  if (tried && !got) throw stageErr('sound', new Error(why || '영상에 소리가 없거나 이 브라우저가 소리를 풀지 못합니다'));
  return out;
}
function rms(a, s, e) { let v = 0; e = Math.min(a.length, e); for (let i = s; i < e; i++) v += a[i] * a[i]; return Math.sqrt(v / Math.max(1, e - s)); }
/* 28초 안팎에서 가장 조용한 곳을 골라 자름 */
function pieces(a) {
  const L = [], fr = SR * 0.02;
  let s = 0;
  while (s < a.length - SR * 0.3) {
    let e = Math.min(a.length, s + SR * 29);
    if (e < a.length) {
      let best = e, bv = Infinity;
      for (let x = s + SR * 22; x + fr < s + SR * 29; x += fr) { const v = rms(a, x, x + fr); if (v < bv) { bv = v; best = x + fr / 2; } }
      e = Math.round(best);
    }
    L.push([s, e]); s = e;
  }
  return L;
}
function splitText(t0, t1, text) {
  text = text.replace(/\s+/g, ' ').trim();
  if (text.replace(/\s/g, '').length <= MAXC) return [{ t0, t1, text }];
  const words = text.split(' '), parts = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (t.replace(/\s/g, '').length > MAXC && line) { parts.push(line); line = w; } else line = t;
  }
  if (line) parts.push(line);
  const total = parts.reduce((n, p) => n + p.length, 0);
  let t = t0;
  return parts.map(p => { const d = (t1 - t0) * p.length / total, r = { t0: t, t1: t + d, text: p }; t += d; return r; });
}

/* 어느 단계에서 실패했는지 붙여서 알려 줌 */
const STAGE = { sound: '영상 소리 읽기', load: '음성 인식 파일 받기', run: '말소리 알아듣기' };
function stageErr(stage, e) {
  const err = new Error(String((e && e.message) || e || '알 수 없는 오류'));
  err.stage = stage; err.stageLabel = STAGE[stage]; return err;
}
function resetWorker() { if (worker) { worker.terminate(); worker = null; } }
async function loadModel(model, onP) {
  await call({ type: 'load', model }, d => {
    if (d.type === 'dl') { const f = d.loaded / d.total; onP(0.06 + 0.3 * f, `음성 인식 파일 받는 중 ${Math.round(f * 100)}% (처음 한 번만)`); }
    return d.type === 'ready';
  });
}

export function transcribe(P, M, opts) {
  let stopped = false, fell = false;
  const onP = opts.onProgress || (() => {});
  const done = (async () => {
    onP(0.01, '영상 소리를 모으는 중');
    let audio;
    try { audio = await mixAudio(P, M, f => onP(0.05 * f, '영상 소리를 모으는 중')); }
    catch (e) { throw e.stage ? e : stageErr('sound', e); }
    if (stopped) return null;
    onP(0.06, '음성 인식 파일 받는 중');
    let model = opts.model || 'base';
    try { await loadModel(model, onP); }
    catch (e) {
      if (stopped) return null;
      if (model !== 'small' || /fetch|network|인터넷/i.test(String(e && e.message))) throw stageErr('load', e);
      /* '정확하게'가 휴대폰 메모리에 버거우면 '빠르게'로 다시 */
      console.warn('정확하게 실패, 빠르게로 다시', e);
      resetWorker(); model = 'base'; fell = true;
      try { await loadModel(model, onP); } catch (e2) { throw stageErr('load', e2); }
    }
    if (stopped) return null;
    const L = pieces(audio), out = [];
    for (let i = 0; i < L.length; i++) {
      if (stopped) return null;
      const [s, e] = L[i];
      onP(0.36 + 0.64 * (i / L.length), `말소리 알아듣는 중 ${i + 1}/${L.length}`);
      if (rms(audio, s, e) < 0.003) continue;
      const seg = audio.slice(s, e);
      const runPiece = a => call({ type: 'run', id: i, audio: a }, d => d.type === 'out' && d.id === i, [a.buffer]);
      let r;
      try { r = await runPiece(seg.slice()); }
      catch (e) {
        if (stopped) return null;
        resetWorker();
        if (model !== 'small') throw stageErr('run', e);
        console.warn('정확하게 실패, 빠르게로 다시', e);
        model = 'base'; fell = true;
        try { await loadModel(model, onP); r = await runPiece(seg.slice()); } catch (e2) { resetWorker(); throw stageErr('run', e2); }
      }
      for (const c of r.chunks) {
        const text = String(c.text || '').trim();
        if (!text || JUNK.some(re => re.test(text))) continue;
        const t0 = s / SR + Math.max(0, c.t0), t1 = s / SR + Math.min((e - s) / SR, Math.max(c.t1, c.t0 + 0.5));
        if (out.length && out[out.length - 1].text === text && out.length > 1 && out[out.length - 2].text === text) continue;
        out.push({ t0, t1, text });
      }
    }
    onP(1, '정리하는 중');
    let res = [];
    out.forEach(o => { res = res.concat(splitText(o.t0, o.t1, o.text)); });
    res.sort((a, b) => a.t0 - b.t0);
    for (let i = 0; i < res.length; i++) {
      const n = res[i + 1];
      if (n && res[i].t1 > n.t0) res[i].t1 = n.t0;
      if (res[i].t1 - res[i].t0 < 0.4) res[i].t1 = res[i].t0 + 0.4;
    }
    const fin = res.filter(r => r.text);
    fin.fellBack = fell;
    return fin;
  })();
  return {
    done,
    stop() { stopped = true; if (worker) { worker.terminate(); worker = null; } }
  };
}
