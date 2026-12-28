/* 그림 인물 만들기(브라우저에서 부릅니다). 앞·옆·뒤가 한 줄로 선 그림과 표정 여섯 그림을 받아 avatar/cast/<이름>.bin 을 만듭니다.
   옷이 파란색이나 남색이면 배경과 함께 지워질 수 있으니, 배경을 미리 투명하게 만든 PNG 를 넣습니다(투명한 그림은 그대로 씁니다).
   입체는 따라쟁이(mimic/js)의 만들기를 그대로 쓰고, 여기서는 avatar/cast/cast.mjs 의 unpack 이 읽는 모양으로 묶기만 합니다.
   쓰는 법: 저장소를 서버로 연 페이지에서 const { pack } = await import('/sueo-step/tools/castpack.mjs'); const r = await pack(몸 그림 Blob, 표정 그림 Blob, { sex: 'f' }); r.bytes 를 저장 */
import { load, cut, fit, joints } from '../../mimic/js/cutout.mjs';
import { build } from '../../mimic/js/doll.mjs';
import { fitFaces } from '../../mimic/js/faces.mjs';
import { stillReader } from '../../mimic/js/read.mjs';

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const webp = (c, q) => new Promise(ok => c.toBlob(async b => ok(new Uint8Array(await b.arrayBuffer())), 'image/webp', q));
/* 표정 그림의 투명한 곳은 회색으로 채웁니다. */
const solid = c => { const o = mk(c.width, c.height), g = o.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0); return o; };

/* 그림 가장자리에 묻은 배경의 파란빛을, 같은 자리 안쪽 색에 견주어 남는 만큼 뺍니다. 보라색 옷처럼 안쪽부터 파란 곳은 그대로 둡니다. */
export function noBlue(c, wide = 9) {
  const w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, w, h), d = im.data, dep = new Int16Array(w * h).fill(-1), from = new Int32Array(w * h), q = [], out = i => i < 0 || i >= dep.length || d[i * 4 + 3] < 128, near = i => [i - 1, i + 1, i - w, i + w];
  for (let i = 0; i < dep.length; i++) if (!out(i) && near(i).some(out)) { dep[i] = 0; q.push(i); }
  for (let k = 0; k < q.length; k++) { const i = q[k]; if (dep[i] > wide) continue; for (const j of near(i)) if (!out(j) && dep[j] < 0) { dep[j] = dep[i] + 1; q.push(j); } }
  /* 안쪽 테두리 색을 바깥으로 되짚어 보냅니다. */
  const far = q.filter(i => dep[i] > wide), seen = new Uint8Array(w * h), run = far.slice(); for (const i of far) { from[i] = i; seen[i] = 1; }
  for (let k = 0; k < run.length; k++) for (const j of near(run[k])) if (j >= 0 && j < dep.length && dep[j] >= 0 && !seen[j]) { seen[j] = 1; from[j] = from[run[k]]; run.push(j); }
  const more = i => d[i * 4 + 2] - (d[i * 4] + d[i * 4 + 1]) / 2, old = d.slice(), was = i => old[i * 4 + 2] - (old[i * 4] + old[i * 4 + 1]) / 2;
  for (const i of q) if (dep[i] <= wide && seen[i]) { const x = more(i) - was(from[i]); if (x > 6) for (let c3 = 0; c3 < 3; c3++) { const t = Math.min(1, x / 30); d[i * 4 + c3] = d[i * 4 + c3] * (1 - t) + old[from[i] * 4 + c3] * t; } }
  g.putImageData(im, 0, 0); return c;
}

export async function pack(bodyBlob, faceBlob, { sex = '', at = null, tidy = noBlue, quality = 0.86 } = {}) {
  const rd = await stillReader(), body = await cut(await load(bodyBlob), async () => rd);
  if (body.figures.length !== 3) throw new Error('몸 그림에서 셋을 찾지 못함: ' + body.figures.length);
  const [F, S, B] = body.figures.map(f => fit(f.cut)); if (tidy) [F, S, B].forEach(tidy);
  const J = await joints(F, rd), K = await joints(B, rd, true), J1 = Object.assign({}, J.at, at || {});
  const list = (await cut(await load(faceBlob, 3000), async () => rd)).figures.map(f => f.cut); if (list.length !== 6) throw new Error('얼굴 여섯을 찾지 못함: ' + list.length);
  if (tidy) list.forEach(tidy);
  const face = await fitFaces(F, J1.neck, list); if (!face) throw new Error('표정을 앞모습에 맞추지 못함');
  const d = build({ front: F, side: S, back: B, joints: J1, backJoints: K && K.at, sideLeft: true, sex });

  /* 그림 자리(점) → 몸 자리: 만든 입체의 점에서 되짚어 셉니다. */
  const n = d.front.uv.length / 2, line = (c, size) => { let x = 0, y = 0, xx = 0, xy = 0; for (let i = 0; i < n; i++) { const t = d.front.uv[i * 2 + c] * size, p = d.front.pos[i * 3 + c]; x += t; y += p; xx += t * t; xy += t * p; } const k = (n * xy - x * y) / (n * xx - x * x); return { k, b: (y - k * x) / n }; };
  const lx = line(0, F.width), ly = line(1, F.height), flip = ly.k > 0, toY = py => (flip ? F.height - py : py) * ly.k + ly.b;
  const [, Y, E] = face.box, eye = toY(Y + face.eye.y * E), mouth = toY(Y + face.mouth.y * E); let top = -1e9; for (let i = 0; i < n; i++) top = Math.max(top, d.front.pos[i * 3 + 1]);
  const marks = { eyeX: face.eye.w * E * Math.abs(lx.k), eye, mouth, top, crown: Math.min(top, eye + (eye - mouth) * 2) };

  const arrays = [], parts = []; let off = 0;
  const T = { u1: Uint8Array, u2: Uint16Array, u4: Uint32Array };
  const put = (name, t, src, range) => {
    let a, lo, hi; if (range) { lo = Infinity; hi = -Infinity; for (const v of src) { if (v < lo) lo = v; if (v > hi) hi = v; } if (hi === lo) hi = lo + 1e-6; a = T[t].from(src, v => Math.round(((v - lo) / (hi - lo)) * 65535)); } else a = T[t].from(src);
    while (off % 4) { parts.push(new Uint8Array(1)); off++; }
    arrays.push(range ? [name, t, off, a.length, lo, hi] : [name, t, off, a.length]); parts.push(new Uint8Array(a.buffer)); off += a.byteLength;
  };
  const byte = a => Uint8Array.from(a, v => Math.round(Math.max(0, Math.min(1, v)) * 255));
  put('fpos', 'u2', d.front.pos, 1); put('fuv', 'u2', d.front.uv, 1); if (d.front.uvs) put('fuvs', 'u2', d.front.uvs, 1);
  put('bpos', 'u2', d.back.pos, 1); put('buv', 'u2', d.back.uv, 1); if (d.back.uvs) put('buvs', 'u2', d.back.uvs, 1);
  put('idx', n > 65535 ? 'u4' : 'u2', d.idx); put('ji', 'u1', d.ji); put('jw', 'u1', byte(d.jw));
  for (const k of ['sideW', 'fore', 'armOf', 'handOf']) if (d[k]) put(k, 'u1', byte(d[k]));
  const raw = new Uint8Array(off); { let o = 0; for (const p of parts) { raw.set(p, o); o += p.length; } }
  const mesh = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());

  const pics = {}, blobs = []; let at0 = mesh.length;
  const pic = async (k, c, q = quality) => { if (!c) return; const b = await webp(c, q); pics[k] = [at0, b.length]; blobs.push(b); at0 += b.length; };
  await pic('front', d.tex.front); await pic('back', d.tex.back); await pic('side', d.tex.side); await pic('frontArm', d.tex.frontArm); if (d.tex.backArm !== d.tex.frontArm) await pic('backArm', d.tex.backArm);
  await pic('mask', d.mask, 0.9); await pic('faceMap', solid(face.map), 0.9); await pic('faceMask', face.mask, 0.9);
  const head = { mesh: [0, mesh.length], arrays, pics, handZ: d.handZ, bones: d.bones, hands: true, marks, face: { box: face.box, size: face.size } };
  const js = new TextEncoder().encode(JSON.stringify(head)), bytes = new Uint8Array(4 + js.length + at0); new DataView(bytes.buffer).setUint32(0, js.length, true); bytes.set(js, 4);
  let o = 4 + js.length; for (const b of [mesh, ...blobs]) { bytes.set(b, o); o += b.length; }
  return { bytes, info: { stuck: d.stuck, bust: d.bust, marks, miss: face.miss, eye: face.eye, mouth: face.mouth, found: J.found, joints: J1, size: [F.width, F.height], n, flip }, pics: { F, S, B, list } };
}
