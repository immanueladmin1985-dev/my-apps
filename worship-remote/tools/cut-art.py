"""사용자가 만들어 준 그림 네 장을 오려 앱에서 쓰는 그림으로 만든다.
오른쪽 아래의 별 표시(흰색 30%)는 계산으로 걷어 내고, 금속판은 왼쪽 아래 귀퉁이를 뒤집어 메운다.
쓰기: python3 worship-remote/tools/cut-art.py 그림폴더"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'img')
ICONS = 'tv yt rocket mix up phone disc bell gear redo prev next moon loop loopsong nocap back grid lamp power cam air ok warn talk play pause stop list look keyup keydn metro pad book pray cross hymn ff mic head desk guitar bass drum piano choir spk mute layers'.split()

def icons(src):
    cell, n = 96, 10; sheet = Image.new('L', (cell * n, cell * 5), 0); k = 0
    for f in ('1_화면방송아이콘.png', '2_소리미가엘아이콘.png'):
        a = np.asarray(Image.open(os.path.join(src, f)).convert('L')).astype(np.float32)
        al = 255 - a
        # 별 표시가 있는 자리: 검은 곳이 77 로 밝아져 있으니 되돌린다
        b = al[876:934, 876:934]; al[876:934, 876:934] = np.clip(b * 255 / 176, 0, 255)
        im = Image.fromarray(al.astype(np.uint8))
        for r in range(5):
            for c in range(5):
                box = [round(c * 204.8), round(r * 204.8), round((c + 1) * 204.8), round((r + 1) * 204.8)]
                q = im.crop(box); bb = q.point(lambda v: 255 if v > 100 else 0).getbbox()
                cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2; h = 66
                t = q.transform((cell, cell), Image.EXTENT, (cx - h, cy - h, cx + h, cy + h), Image.BICUBIC)
                t = t.point(lambda v: 0 if v < 10 else v)
                sheet.paste(t, (k % n * cell, k // n * cell)); k += 1
    o = Image.new('RGBA', sheet.size, (255, 255, 255, 0)); o.putalpha(sheet)
    o.save(os.path.join(OUT, 'icons.webp'), lossless=True, method=6)

def parts(src):
    im = Image.open(os.path.join(src, '3_단추부품.png')).convert('RGB'); a = np.asarray(im).astype(np.float32)
    bg = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) > 90
    names = 'key key-on key-red key-green sq sq-on sq-red sq-green key-down key-amber glass plate'.split()
    for i, n in enumerate(names):
        y0, x0 = i // 4 * 242 + 70 + (i // 4 == 2) * 20, i % 4 * 272 + 32
        m = ~bg[y0:y0 + 242, x0:x0 + 272]; cols = np.where(m.sum(0) > 60)[0]; rows = np.where(m.sum(1) > 60)[0]
        x1, x2, y1, y2 = x0 + cols[0], x0 + cols[-1] + 1, y0 + rows[0], y0 + rows[-1] + 1
        if n == 'plate': y2 = y1 + PLATE
        c = im.crop((x1, y1, x2, y2)); w, h = c.size
        if n == 'glass': PL = h
        if n == 'plate':
            s = c.crop((0, h - 40, 110, h)).transpose(Image.FLIP_LEFT_RIGHT); v = Image.new('L', s.size, 0); ImageDraw.Draw(v).rectangle((10, 8, 110, 40), fill=255)
            c.paste(s, (w - 110, h - 40), v.filter(ImageFilter.GaussianBlur(4)).point(lambda p: p))
            e = c.crop((0, h - 14, 90, h)).transpose(Image.FLIP_LEFT_RIGHT); c.paste(e, (w - 90, h - 14))
        else: PLATE = h
        # 바탕색이 비친 가장자리는 한 겹 안쪽 색으로 바꾸고, 둥근 네모로 다시 오린다
        q = np.asarray(c).astype(np.float32).copy(); edge = (np.minimum(q[..., 0], q[..., 2]) - q[..., 1]) > 12
        col = np.median(q[3:6, w // 3:w // 2].reshape(-1, 3), 0); q[edge] = col
        k = 2; big = Image.fromarray(q.astype(np.uint8)).resize((w * k, h * k), Image.LANCZOS)
        r = 6 if n in ('glass', 'plate') else 13; z = 4
        ma = Image.new('L', (w * k * z, h * k * z), 0); j = 2.5 * k * z
        ImageDraw.Draw(ma).rounded_rectangle((j, j, w * k * z - j, h * k * z - j), r * k * z, fill=255)
        big.putalpha(ma.resize(big.size, Image.LANCZOS)); big = big.crop((5, 5, big.width - 5, big.height - 5))
        big.save(os.path.join(OUT, n + '.webp'), quality=90, method=6, alpha_quality=95); print(n, (x1, y1), big.size)

def appicon(src):
    im = Image.open(os.path.join(src, '4_앱아이콘.png')).convert('RGB')
    # 단추 바깥 여백에 있는 별 표시는 바로 위의 같은 금속면으로 덮는다
    p = im.crop((860, 760, 950, 850)); m = Image.new('L', p.size, 0); ImageDraw.Draw(m).ellipse((10, 10, 80, 80), fill=255)
    im.paste(p, (859, 859), m.filter(ImageFilter.GaussianBlur(5)))
    # 단추가 크게 보이게 여백을 조금 줄인다 (둥글게 잘려도 단추는 다 보인다)
    im = im.crop((92, 92, 932, 932)); im.resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, 'icon-512.png'), optimize=True)
    im.resize((192, 192), Image.LANCZOS).save(os.path.join(ROOT, 'icon-192.png'), optimize=True)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); icons(sys.argv[1]); parts(sys.argv[1]); appicon(sys.argv[1])
