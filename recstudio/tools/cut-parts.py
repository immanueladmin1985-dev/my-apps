"""받은 부품 그림 다섯 장(09~13)을 오려 앱에서 쓰는 webp 로 만든다.
초록(#00FF00) 바탕은 지우고, 글자나 표시가 들어간 칸은 쓰지 않는다.
쓰기: python3 recstudio/tools/cut-parts.py 그림폴더"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../app/src/main/assets/web/img/part')

def key(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; top = np.maximum(r, b)
    # 초록이 다른 두 색보다 얼마나 센지가 곧 바탕의 양이다
    spill = np.clip(g - top, 0, 1)
    alpha = np.clip(1 - (spill - 0.06) / 0.5, 0, 1)
    out = np.dstack([r, np.minimum(g, top), b])
    # 가장자리에 섞인 바탕색을 걷어 낸다
    safe = np.maximum(alpha, 0.35)[..., None]
    out = np.where(alpha[..., None] < 1, np.clip(out / safe, 0, 1), out)
    return Image.fromarray((np.dstack([out, alpha]) * 255 + 0.5).astype(np.uint8), 'RGBA')

def trim(c):
    return c.crop(c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())

def save(c, n, q=90):
    c.save(os.path.join(OUT, n + '.webp'), quality=q, method=6, alpha_quality=95)

# 두 배로 키우고, 테두리를 매끈한 동그라미나 둥근 네모로 다시 오려 거친 가장자리를 없앤다
def fine(c, r=None, inset=1.6, pad=2, k=2):
    w, h = c.size; big = c.convert('RGBA'); a = np.asarray(big).copy()
    # 바탕이 비친 가장자리 색이 번지지 않게 안쪽 색으로 메운다
    rgb = Image.fromarray(a[..., :3]); al = Image.fromarray(a[..., 3]).point(lambda v: 255 if v > 250 else 0)
    fill = rgb.copy(); soft = al
    for _ in range(4):
        bl = Image.composite(fill, Image.new('RGB', c.size), soft).filter(ImageFilter.BoxBlur(1)); wt = np.asarray(soft.filter(ImageFilter.BoxBlur(1))).astype(np.float32)[..., None] / 255
        b = np.clip(np.asarray(bl).astype(np.float32) / np.maximum(wt, .01), 0, 255).astype(np.uint8)
        fill = Image.composite(fill, Image.fromarray(b), soft); soft = Image.fromarray(((wt[..., 0] > .05) * 255).astype(np.uint8))
    out = fill.resize((w * k, h * k), Image.LANCZOS); q = 4
    m = Image.new('L', (w * k * q, h * k * q), 0); d = ImageDraw.Draw(m); i = inset * k * q; box = (i, i, w * k * q - i, h * k * q - i)
    if r is None: d.ellipse(box, fill=255)
    else: d.rounded_rectangle(box, r * k * q, fill=255)
    out.putalpha(m.resize(out.size, Image.LANCZOS))
    # 늘여 쓰는 그림은 가장자리에 빈틈을 남기지 않는다
    if not pad: j = int(inset * k); return out.crop((j, j, out.width - j, out.height - j))
    o = Image.new('RGBA', (w * k + 2 * pad, h * k + 2 * pad)); o.paste(out, (pad, pad)); return o

def grow(c, k=2):
    return c.resize((c.width * k, c.height * k), Image.LANCZOS)

def cells(im, box, nx, ny, names):
    x0, y0, x1, y1 = box; w, h = (x1 - x0) / nx, (y1 - y0) / ny; got = {}
    for i, n in enumerate(names):
        if n == '-': continue
        x, y = x0 + i % nx * w, y0 + i // nx * h
        got[n] = trim(key(im.crop((round(x), round(y), round(x + w), round(y + h)))))
    return got

def times(c, k):
    a = np.asarray(c.convert('RGBA')).astype(np.float32); a[..., :3] = np.clip(a[..., :3] * k, 0, 255)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

# 페달 몸통에 입힐 색. 작은 페달 그림의 색을 그대로 읽어 온다
def tint(body, col):
    a = np.asarray(body).astype(np.float32); g = a[..., :3].mean(-1, keepdims=True) / 200
    out = np.clip(np.array(col, np.float32) * g + np.clip(g - 1.02, 0, 1) * 160, 0, 255)
    # 네 귀퉁이 나사는 쇠 색 그대로 둔다
    m = Image.new('L', body.size, 0); d = ImageDraw.Draw(m); w, h = body.size
    for x in (39, w - 41):
        for y in (39, h - 40): d.ellipse((x - 26, y - 26, x + 26, y + 26), fill=255)
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)[..., None] / 255
    a[..., :3] = a[..., :3] * m + out * (1 - m)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')

def main():
    src = sys.argv[1]; pic = lambda n: Image.open(os.path.join(src, n)).convert('RGB'); os.makedirs(OUT, exist_ok=True)
    full = lambda im: (0, 0) + im.size

    im = pic('09-parts.png')
    p = cells(im, full(im), 5, 5, ['knob', '-', 'knob-cream', 'knob-small', '-', '-', '-', 'lamp-blue', 'lamp-blue0', '-', 'foot', 'foot-on', '-', '-', '-', '-', 'fader', '-', 'cap', '-', '-', '-', 'vu', 'needle', '-'])
    lamps = cells(im, full(im), 5, 5, ['-'] * 5 + ['lamp-red', 'lamp-red0'])
    p.update(lamps); p['fader-h'] = p['fader'].transpose(Image.ROTATE_270)
    p['vu'] = fine(p['vu'], k=4); p['needle'] = grow(p['needle'], 3)
    for n in p:
        if n.startswith(('knob', 'lamp', 'cap', 'foot')): p[n] = fine(p[n])
        elif n.startswith('fader'): p[n] = fine(p[n], 5, 1, 0)
    for n, c in p.items(): save(c, n)

    im = pic('10-pedals.png'); g = ['blue', 'purple', 'yellow', 'red', 'teal', 'orange', 'pink', 'white', 'black', 'gray']
    small = cells(im, (275, 44, 1218, 596), 5, 2, g)
    im = pic('11-body.png'); body = trim(key(im.crop((90, 160, 666, 1186))))
    # 몸통은 늘여 쓰므로 가운데는 짧게 이어 붙여 가볍게 만든다
    w, h = body.size; b2 = Image.new('RGBA', (w, 640)); b2.paste(body.crop((0, 0, w, 320)), (0, 0)); b2.paste(body.crop((0, h - 320, w, h)), (0, 320))
    low = np.asarray(b2).astype(np.float32); f = np.linspace(0, 1, 120)[:, None, None]
    up = np.asarray(body.crop((0, 260, w, 380))).astype(np.float32); dn = np.asarray(body.crop((0, h - 380, w, h - 260))).astype(np.float32)
    low = low.copy(); low[260:380] = up * (1 - f) + dn * f; b2 = Image.fromarray(low.astype(np.uint8), 'RGBA')
    for n, c in small.items():
        save(grow(c), 'pedal-' + n); q = np.asarray(c)
        col = np.median(q[int(q.shape[0] * .42):int(q.shape[0] * .6), int(q.shape[1] * .2):int(q.shape[1] * .3), :3].reshape(-1, 3), axis=0)
        if n != 'gray': save(tint(b2, col), 'body-' + n, 82)
        print(n, c.size, [int(v) for v in col])

    im = pic('12-surfaces.png'); at = lambda x, y: im.crop((51 + 314 * x + 2, 51 + 314 * y + 2, 51 + 314 * x + 292, 51 + 314 * y + 292))
    sq = lambda x, y: im.crop((51 + 314 * x + 62, 51 + 314 * y + 62, 51 + 314 * x + 234, 51 + 314 * y + 234))
    save(times(sq(0, 0), .8), 'sq'); save(times(sq(0, 0), .56), 'sq-dim'); save(sq(0, 1), 'sq-red'); save(sq(1, 1), 'sq-lit'); save(fine(im.crop((758, 130, 894, 266)), 13, 1.2, 0), 'sq-on')
    save(times(at(2, 1), .62), 'metal', 84); save(times(at(2, 1), .84), 'metal-on', 84); save(at(1, 2), 'wood', 84)

    im = pic('13-buttons.png')
    p = cells(im, full(im), 2, 5, ['key-on', 'key', 'key-red', 'key-down', 'pill', 'pill-on', 'sw0', 'sw1', 'screen', 'slot'])
    # 스위치는 가운데 홈을 줄여 짧게 이어 붙인다
    def short(c, a, b):
        w, h = c.size; o = Image.new('RGBA', (a + b, h)); o.paste(c.crop((0, 0, a, h)), (0, 0)); o.paste(c.crop((w - b, 0, w, h)), (a, 0)); return o
    p['sw0'] = short(p['sw0'], 142, 46); p['sw1'] = short(p['sw1'], 46, 142)
    # 홈은 왼쪽 끝을 뒤집어 오른쪽 끝으로 쓴다
    c = p['slot'].crop((0, 0, 100, p['slot'].height)); w, h = c.size; o = Image.new('RGBA', (w * 2, h)); o.paste(c, (0, 0)); o.paste(c.transpose(Image.FLIP_LEFT_RIGHT), (w, 0)); p['slot'] = o; p['slot-v'] = o.transpose(Image.ROTATE_90)
    # 흰 글자가 또렷하게 읽히도록 회색 단추만 조금 어둡게 한다
    for n in ('key', 'pill'): p[n] = times(p[n], .74)
    R = {'key': 15, 'key-on': 15, 'key-red': 15, 'key-down': 15, 'pill': 44, 'pill-on': 44, 'sw0': 31, 'sw1': 31, 'screen': 9, 'slot': 7, 'slot-v': 7}
    for n, c in p.items(): c = fine(c, R[n], 3.4 if n[0] == 'k' else 2.2 if n[0] in 'p' or n[:4] == 'slot' else 1.2, 0); save(c, n); print(n, c.size)

if __name__ == '__main__': main()
