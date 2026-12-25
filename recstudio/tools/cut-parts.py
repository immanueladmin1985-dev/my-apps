"""초록(#00FF00) 바탕에 격자로 놓인 부품 그림을 한 칸씩 오려, 바탕을 지운 webp 로 만든다.
쓰기: python3 recstudio/tools/cut-parts.py 그림.png 가로칸 세로칸 크기 이름1 이름2 ...   (건너뛸 칸은 -)"""
import os, sys
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../app/src/main/assets/web/img/part')

def key(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # 초록이 다른 두 색보다 얼마나 센지가 곧 바탕의 양이다
    spill = np.clip(g - np.maximum(r, b), 0, 1)
    alpha = np.clip(1 - (spill - 0.06) / 0.5, 0, 1)
    out = np.dstack([r, np.minimum(g, np.maximum(r, b)), b])
    # 가장자리에 섞인 바탕색을 걷어 낸다
    safe = np.maximum(alpha, 0.05)[..., None]
    out = np.where(alpha[..., None] < 1, np.clip(out / np.maximum(safe, 0.35), 0, 1), out)
    return Image.fromarray((np.dstack([out, alpha]) * 255 + 0.5).astype(np.uint8), 'RGBA')

def main():
    f, nx, ny, size, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5:]
    im = Image.open(f); w, h = im.size; os.makedirs(OUT, exist_ok=True)
    for i, n in enumerate(names):
        if n == '-': continue
        x, y = i % nx, i // nx
        c = key(im.crop((round(x * w / nx), round(y * h / ny), round((x + 1) * w / nx), round((y + 1) * h / ny))))
        box = c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        if not box: print('빈 칸:', n); continue
        c = c.crop(box); k = size / max(c.size); c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS)
        c.save(os.path.join(OUT, n + '.webp'), quality=88, method=6); print(n, c.size)

if __name__ == '__main__': main()
