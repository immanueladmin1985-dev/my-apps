/* 음성 인식 일꾼: 화면이 멈추지 않게 따로 돌립니다 (Transformers.js + Whisper)
   Transformers.js는 저장소에 넣으면 GitHub 비밀 검사가 모델 이름을 열쇠로 잘못 알아 막으므로, 공식 jsDelivr 주소에서 판을 고정해 불러옵니다. */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';

env.allowLocalModels = false;
const ID = { base: 'onnx-community/whisper-base', small: 'onnx-community/whisper-small', large: 'onnx-community/whisper-large-v3-turbo' };
const Q8 = { encoder_model: 'q8', decoder_model_merged: 'q8' };
/* '가장 정확하게'는 그래픽카드(WebGPU)로 돌립니다. 그래픽카드를 못 쓰면 한 단계 가벼운 모델로 넘깁니다. */
async function how(model) {
  if (model === 'large') {
    let ad = null;
    try { ad = self.navigator && navigator.gpu ? await navigator.gpu.requestAdapter() : null; } catch (e) { ad = null; }
    /* 4비트로 줄인 모델(약 750MB). 계산은 32비트로 해서 그래픽카드 종류를 덜 탐 */
    if (ad) return { device: 'webgpu', dtype: { encoder_model: 'q4', decoder_model_merged: 'q4' } };
    /* 그래픽카드 없이 큰 모델은 1GB 넘게 받고 아주 느려서, 한 단계 가벼운 모델로 넘김 */
    throw new Error('이 기기에서는 그래픽카드(WebGPU)를 쓸 수 없습니다');
  }
  return { device: 'wasm', dtype: Q8 };
}
let pipe = null, cur = '', dev = '';

self.onmessage = async e => {
  const d = e.data;
  try {
    if (d.type === 'load') {
      if (!pipe || cur !== d.model) {
        const files = {};
        const h = await how(d.model);
        /* 이미 받아 둔 파일이면 '받는 중' 대신 '준비하는 중'으로 보여 줌 */
        let cached = false;
        try {
          const keys = await (await caches.open(env.cacheKey || 'transformers-cache')).keys();
          const id = (ID[d.model] || ID.base) + '/';
          cached = keys.filter(r => r.url.includes(id) && /\.onnx$/.test(r.url)).length >= 2;
        } catch (e) { cached = false; }
        if (pipe && pipe.dispose) { try { await pipe.dispose(); } catch (e) {} }
        pipe = null;
        pipe = await pipeline('automatic-speech-recognition', ID[d.model] || ID.base, {
          device: h.device,
          dtype: h.dtype,
          progress_callback: p => {
            if (p.status !== 'progress' || !p.total) return;
            files[p.file] = [p.loaded || 0, p.total];
            let l = 0, t = 0;
            for (const k in files) { l += files[k][0]; t += files[k][1]; }
            self.postMessage({ type: 'dl', loaded: l, total: t, cached });
          }
        });
        cur = d.model; dev = h.device;
      }
      self.postMessage({ type: 'ready', device: dev });
    } else if (d.type === 'run') {
      const r = await pipe(d.audio, { language: 'korean', task: 'transcribe', return_timestamps: true });
      const len = d.audio.length / 16000;
      const chunks = (r && r.chunks && r.chunks.length) ? r.chunks : [{ timestamp: [0, len], text: (r && r.text) || '' }];
      self.postMessage({ type: 'out', id: d.id, chunks: chunks.map(c => ({ t0: c.timestamp[0] || 0, t1: c.timestamp[1] == null ? len : c.timestamp[1], open: c.timestamp[1] == null, text: c.text || '' })) });
    }
  } catch (err) {
    self.postMessage({ type: 'err', msg: String((err && err.message) || err) });
  }
};
