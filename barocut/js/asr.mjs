/* 말소리로 자막 만들기: 영상 소리를 모아 30초 안쪽 조각으로 나눠 Whisper에 넣습니다 */
import * as media from './media.mjs?v=6';
const { decodeRange, toMono16k } = media;
const forget = m => { if (media.forget) media.forget(m); };

const SR = 16000;
/* Whisper가 소리 없는 곳에서 지어내는 흔한 말 */
const JUNK = [/시청해\s*주셔서/, /구독\s*(과|와)?\s*좋아요/, /좋아요\s*(와|과)?\s*구독/, /다음\s*영상에서/, /자막\s*(제공|by)/i, /^\s*[.,!?…♪~\s-]*\s*$/, /MBC|KBS|SBS\s*뉴스/];
const MAXC = 16;

let worker = null;
function getWorker() {
  if (!worker) worker = new Worker(new URL('./asr-worker.mjs?v=6', import.meta.url), { type: 'module' });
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
  const fails = [];
  for (const s of lay.L) {
    k++; onP(k / lay.L.length);
    const m = M[s.c.mid];
    if (!m || m.kind !== 'video' || m.missing) continue;
    tried++;
    let r = null, err = '';
    /* 휴대폰이 잠깐 바쁘면 실패할 수 있어 한 번 더 해 봄 */
    for (let a = 0; a < 2 && !r; a++) {
      if (a) { forget(m); await new Promise(ok => setTimeout(ok, 600)); }
      try { r = await decodeRange(m, s.c.in, s.c.out); err = r ? '' : '소리가 들어 있지 않습니다'; }
      catch (e) { err = String((e && e.message) || e); console.warn('소리 읽기', e); }
    }
    if (!r) { why = err; fails.push({ n: k, name: m.name || '', why: err }); continue; }
    got++;
    const mono = toMono16k(r), off = Math.round(s.start * SR);
    out.set(mono.subarray(0, Math.max(0, Math.min(mono.length, out.length - off))), off);
  }
  if (tried && !got) throw stageErr('sound', new Error(why || '영상에 소리가 없거나 이 브라우저가 소리를 풀지 못합니다'));
  out.fails = fails;
  return out;
}
/* 알아듣기 전에 소리 다듬기: 낮은 웅웅거림을 거르고, 작은 말소리는 키우고 큰 소리는 눌러 크기를 고르게 함.
   소리 없는 곳(잡음 바닥)은 키우지 않음. */
function cleanAudio(a) {
  const n = a.length; if (!n) return a;
  /* 1) 80Hz 아래 거르기 (2차 하이패스) */
  const f = 80, q = 0.707, w = 2 * Math.PI * f / SR, al = Math.sin(w) / (2 * q), cw = Math.cos(w);
  const b0 = (1 + cw) / 2, b1 = -(1 + cw), b2 = (1 + cw) / 2, a0 = 1 + al, a1 = -2 * cw, a2 = 1 - al;
  const B0 = b0 / a0, B1 = b1 / a0, B2 = b2 / a0, A1 = a1 / a0, A2 = a2 / a0;
  const y = new Float32Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n; i++) { const x = a[i], v = B0 * x + B1 * x1 + B2 * x2 - A1 * y1 - A2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = v; y[i] = v; }
  /* 2) 50ms 단위 크기 재기 */
  const fr = Math.round(SR * 0.05), nf = Math.ceil(n / fr), lv = new Float32Array(nf);
  for (let k = 0; k < nf; k++) lv[k] = rms(y, k * fr, (k + 1) * fr);
  const sorted = Array.from(lv).filter(v => v > 1e-6).sort((p, q2) => p - q2);
  if (!sorted.length) return y;
  const floor = Math.max(1e-4, sorted[Math.floor(sorted.length * 0.1)] * 2);
  /* 3) 칸마다 목표 크기로 맞출 배율 (최대 20배), 잡음 바닥 근처는 키우지 않음 */
  const TARGET = 0.08, gk = new Float32Array(nf);
  for (let k = 0; k < nf; k++) {
    const v = lv[k];
    if (v <= floor) { gk[k] = Math.min(1, TARGET / Math.max(v, 1e-6)); continue; }
    const g = Math.min(20, TARGET / v);
    const t = Math.min(1, (v - floor) / floor); /* 잡음 바닥에서 멀수록 다 적용 */
    gk[k] = 1 + (g - 1) * t;
  }
  /* 4) 배율을 0.3초쯤 부드럽게 이어서 소리가 울컥거리지 않게 */
  const sm = new Float32Array(nf), R = 3;
  for (let k = 0; k < nf; k++) { let s2 = 0, c = 0; for (let j = Math.max(0, k - R); j <= Math.min(nf - 1, k + R); j++) { s2 += gk[j]; c++; } sm[k] = s2 / c; }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = i / fr - 0.5, k = Math.max(0, Math.min(nf - 1, Math.floor(p))), k2 = Math.min(nf - 1, k + 1), t = Math.max(0, Math.min(1, p - k));
    const v = y[i] * (sm[k] * (1 - t) + sm[k2] * t);
    out[i] = v > 0.95 ? 0.95 : v < -0.95 ? -0.95 : v;
  }
  return out;
}
/* Whisper가 같은 말을 끝없이 되풀이할 때(예: '더욱더욱더욱…') 한 번만 남김 */
function unloop(t) {
  let prev;
  do { prev = t; t = t.replace(/(.{1,12}?)(?:\s*\1){3,}/gu, '$1'); } while (t !== prev);
  return t.trim();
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
    if (d.type === 'dl') { const f = d.loaded / d.total; onP(0.06 + 0.3 * f, d.cached ? `음성 인식 준비하는 중 ${Math.round(f * 100)}%` : `음성 인식 파일 받는 중 ${Math.round(f * 100)}% (처음 한 번만)`); }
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
    const fails = audio.fails || [];
    onP(0.055, '소리를 다듬는 중');
    await new Promise(r => setTimeout(r, 0));
    audio = cleanAudio(audio);
    if (stopped) return null;
    onP(0.06, '음성 인식 준비하는 중');
    let model = opts.model || 'base';
    /* 무거운 모델이 이 기기에서 안 되면 한 단계 가벼운 모델로 다시 */
    const lighter = { large: 'small', small: 'base' };
    for (;;) {
      try { await loadModel(model, onP); break; }
      catch (e) {
        if (stopped) return null;
        if (!lighter[model] || /fetch|network|인터넷/i.test(String(e && e.message))) throw stageErr('load', e);
        console.warn(model + ' 실패, 가벼운 모델로 다시', e);
        resetWorker(); model = lighter[model]; fell = true;
      }
    }
    if (stopped) return null;
    const L = pieces(audio), out = [];
    let rid = 0;
    /* a0~a1 구간을 한 번 알아듣기. 이 기기에서 안 되면 한 단계 가벼운 모델로 다시 */
    const runOnce = async (a0, a1) => {
      const id = ++rid, seg = audio.slice(a0, a1);
      const runPiece = a => call({ type: 'run', id, audio: a }, d => d.type === 'out' && d.id === id, [a.buffer]);
      try { return (await runPiece(seg.slice())).chunks; }
      catch (e) {
        if (stopped) return null;
        resetWorker();
        const lt = { large: 'small', small: 'base' }[model];
        if (!lt) throw stageErr('run', e);
        console.warn(model + ' 실패, 가벼운 모델로 다시', e);
        model = lt; fell = true;
        try { await loadModel(model, onP); return (await runPiece(seg.slice())).chunks; } catch (e2) { resetWorker(); throw stageErr('run', e2); }
      }
    };
    /* 알아들은 말을 목록에 넣고, 넣은 것이 있는지 알려 줌 */
    const add = (chunks, a0, a1) => {
      let any = false;
      for (const c of chunks) {
        const raw = String(c.text || '').trim(), text = unloop(raw);
        if (raw.length > 40 && text.length * 6 < raw.length) continue; /* 되풀이만 하다 끝난 조각은 버림 */
        if (!text || JUNK.some(re => re.test(text))) continue;
        const t0 = a0 / SR + Math.max(0, c.t0), t1 = a0 / SR + Math.min((a1 - a0) / SR, Math.max(c.t1, c.t0 + 0.5));
        const last = out[out.length - 1];
        if (last && last.text === text && t0 - last.t1 < 3) { last.t1 = Math.max(last.t1, t1); any = true; continue; }
        out.push({ t0, t1, text }); any = true;
      }
      return any;
    };
    for (let i = 0; i < L.length; i++) {
      if (stopped) return null;
      const [s, e] = L[i];
      onP(0.36 + 0.64 * (i / L.length), `말소리 알아듣는 중 ${i + 1}/${L.length}`);
      if (rms(audio, s, e) < 0.003) continue;
      /* Whisper는 말이 많은 구간에서 첫 문장만 내고 멈출 때가 있어서, 멈춘 곳부터 이어서 다시 알아듣게 함 */
      let p = s;
      for (let pass = 1; pass <= 8 && p < e - SR; pass++) {
        if (pass > 1 && rms(audio, p, e) < 0.004) break;
        if (pass > 1) onP(0.36 + 0.64 * ((i + (p - s) / (e - s)) / L.length), `말소리 알아듣는 중 ${i + 1}/${L.length}`);
        const chunks = await runOnce(p, e);
        if (!chunks || stopped) return null;
        const len = (e - p) / SR;
        const any = add(chunks, p, e);
        if (!any) {
          /* 아무 말도 못 찾았으면 10초씩 잘라서 한 번 더 */
          if (pass === 1 && len > 12) {
            for (let q = p; q < e - SR; q += SR * 10) {
              if (stopped) return null;
              const q2 = Math.min(e, q + SR * 10);
              if (rms(audio, q, q2) < 0.004) continue;
              const ch = await runOnce(q, q2); if (!ch) return null;
              add(ch, q, q2);
            }
          }
          break;
        }
        if (chunks.some(c => c.open)) break; /* 끝까지 알아들음 */
        const lastEnd = Math.max(0, ...chunks.map(c => Math.min(len, c.t1 || 0)));
        if (len - lastEnd < 2 || lastEnd < 1) break;
        p += Math.round(lastEnd * SR);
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
    fin.fellBack = fell; fin.used = model; fin.fails = fails;
    return fin;
  })();
  return {
    done,
    stop() { stopped = true; if (worker) { worker.terminate(); worker = null; } }
  };
}
