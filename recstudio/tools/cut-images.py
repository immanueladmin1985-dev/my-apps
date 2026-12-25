"""사용자가 만들어 준 그림 시트(5x5)를 잘라 앱에 넣는다. 쓰는 법: python3 tools/cut-images.py <시트 폴더>
시트 폴더에는 1.png ~ 8.png 와 order.json(칸 순서)이 있어야 한다."""
import json, os, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]; WEB = os.path.join(os.path.dirname(__file__), '../app/src/main/assets/web')
order = json.load(open(os.path.join(SRC, 'order.json')))
SIZE = 264


def runs(line, n=60):
    out, s = [], None
    for i, v in enumerate(list(line) + [False]):
        if v and s is None: s = i
        if not v and s is not None:
            if i - s > n: out.append((s, i))
            s = None
    return out


# 1~6: 그림. 흰 줄을 찾아 칸을 나누고 가운데를 정사각형으로
for k in range(1, 7):
    im = Image.open(f'{SRC}/{k}.png').convert('RGB'); a = np.asarray(im).min(2) > 238
    xs, ys = runs(a.mean(0) < .93), runs(a.mean(1) < .93); assert len(xs) == len(ys) == 5, k
    for i, name in enumerate(order[str(k)]):
        (x0, x1), (y0, y1) = xs[i % 5], ys[i // 5]
        x0 += 4; x1 -= 4; y0 += 4; y1 -= 4; s = min(x1 - x0, y1 - y0); x0 += (x1 - x0 - s) // 2; y0 += (y1 - y0 - s) // 2
        d = 'fx' if name not in ('none', 'clean', 'tune', 'mine') and '-' not in name and not name.startswith('song') else '.'
        os.makedirs(f'{WEB}/img/{d}', exist_ok=True)
        im.crop((x0, y0, x0 + s, y0 + s)).resize((SIZE, SIZE), Image.LANCZOS).save(f'{WEB}/img/{d}/{name}.webp', quality=78, method=6)

# 7~8: 버튼 아이콘. 검은 정도를 투명도로 바꿔 어떤 색으로든 칠할 수 있게 하고, 한 장으로 이어 붙인다
CELL = 96; names = order['7'] + order['8']; sheet = Image.new('L', (CELL * 10, CELL * 5))
for n, name in enumerate(names):
    im = Image.open(f'{SRC}/{7 + n // 25}.png').convert('L'); W = im.width / 5; i = n % 25
    c = 255 - np.asarray(im.crop((round(i % 5 * W), round(i // 5 * W), round((i % 5 + 1) * W), round((i // 5 + 1) * W)))).astype(float)
    c = np.clip((c - 20) / 215 * 255, 0, 255).astype('uint8')
    if name == 'mute': c[:, round(W * .52):] = 0      # 소리 나는 물결을 빼면 소리 끈 스피커가 된다
    b = Image.fromarray(c); box = b.point(lambda v: 255 if v > 40 else 0).getbbox(); b = b.crop(box)
    # 모두 같은 크기로 보이게, 긴 쪽을 칸의 88%에 맞춘다
    z = CELL * .88 / max(b.size); b = b.resize((max(1, round(b.width * z)), max(1, round(b.height * z))), Image.LANCZOS)
    sheet.paste(b, (n % 10 * CELL + (CELL - b.width) // 2, n // 10 * CELL + (CELL - b.height) // 2))
o = Image.new('RGBA', sheet.size, (255, 255, 255, 0)); o.putalpha(sheet); o.save(f'{WEB}/img/icons.webp', lossless=True, method=6)
print(len(names), '아이콘', ' '.join(names))

# 앱 안(file://)에서는 바깥 파일로 마스크를 씌울 수 없어, 아이콘 그림을 css 안에 넣어 둔다
def icons_css():
    import base64, os
    web = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../app/src/main/assets/web')
    b = base64.b64encode(open(os.path.join(web, 'img/icons.webp'), 'rb').read()).decode()
    open(os.path.join(web, 'css/icons.css'), 'w').write('/* tools/cut-images.py 가 img/icons.webp 로 만든다 */\n.im u { -webkit-mask-image: url("data:image/webp;base64,' + b + '"); }\n')


icons_css()
