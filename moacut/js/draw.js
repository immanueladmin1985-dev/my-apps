'use strict';
/* 한 장면 그리기. 미리보기와 내보내기가 같은 함수를 씁니다. */
const blurCv = document.createElement('canvas');
/* fit: 'contain' 전체 보이기(남는 곳은 흐린 배경), 'cover' 꽉 채우기 */
function drawFrame(g, W, H, src, fit) {
  const sw = src && (src.videoWidth || src.width), sh = src && (src.videoHeight || src.height);
  if (!sw || !sh) return;
  const put = (c, w, h, s, iw, ih) => c.drawImage(s, (w - iw) / 2, (h - ih) / 2, iw, ih);
  const kIn = Math.min(W / sw, H / sh), kOut = Math.max(W / sw, H / sh);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  /* 비율이 거의 같으면(2% 안쪽) 띠를 남기지 않고 채움 */
  if (fit === 'cover' || kOut / kIn < 1.02) { put(g, W, H, src, sw * kOut, sh * kOut); return; }
  const bw = 32, bh = Math.max(2, Math.round(32 * H / W));
  blurCv.width = bw; blurCv.height = bh;
  const b = blurCv.getContext('2d'), k = Math.max(bw / sw, bh / sh);
  put(b, bw, bh, src, sw * k, sh * k);
  b.fillStyle = 'rgba(0,0,0,.5)'; b.fillRect(0, 0, bw, bh);
  g.drawImage(blurCv, 0, 0, W, H);
  put(g, W, H, src, sw * kIn, sh * kIn);
}
