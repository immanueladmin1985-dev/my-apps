/* 음성 인식 일꾼: 화면이 멈추지 않게 따로 돌립니다 (Transformers.js + Whisper)
   Transformers.js는 저장소에 넣으면 GitHub 비밀 검사가 모델 이름을 열쇠로 잘못 알아 막으므로, 공식 jsDelivr 주소에서 판을 고정해 불러옵니다. */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';

env.allowLocalModels = false;
const ID = { base: 'onnx-community/whisper-base', small: 'onnx-community/whisper-small' };
let pipe = null, cur = '';

self.onmessage = async e => {
  const d = e.data;
  try {
    if (d.type === 'load') {
      if (!pipe || cur !== d.model) {
        const files = {};
        pipe = await pipeline('automatic-speech-recognition', ID[d.model] || ID.base, {
          device: 'wasm',
          dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' },
          progress_callback: p => {
            if (p.status !== 'progress' || !p.total) return;
            files[p.file] = [p.loaded || 0, p.total];
            let l = 0, t = 0;
            for (const k in files) { l += files[k][0]; t += files[k][1]; }
            self.postMessage({ type: 'dl', loaded: l, total: t });
          }
        });
        cur = d.model;
      }
      self.postMessage({ type: 'ready' });
    } else if (d.type === 'run') {
      const r = await pipe(d.audio, { language: 'korean', task: 'transcribe', return_timestamps: true });
      const len = d.audio.length / 16000;
      const chunks = (r && r.chunks && r.chunks.length) ? r.chunks : [{ timestamp: [0, len], text: (r && r.text) || '' }];
      self.postMessage({ type: 'out', id: d.id, chunks: chunks.map(c => ({ t0: c.timestamp[0] || 0, t1: c.timestamp[1] == null ? len : c.timestamp[1], text: c.text || '' })) });
    }
  } catch (err) {
    self.postMessage({ type: 'err', msg: String((err && err.message) || err) });
  }
};
