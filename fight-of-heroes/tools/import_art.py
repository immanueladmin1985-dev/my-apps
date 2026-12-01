#!/usr/bin/env python3
"""받은 그림 파일을 게임 폴더에 맞게 정리한다.

사용:
  python3 tools/import_art.py <그림 폴더> [--dry-run] [--missing]
  python3 tools/import_art.py sheet <그림 파일> <열>x<행> <id> <id> ...   (여러 개를 한 장에 그린 그림, 왼쪽 위부터 줄 순서, 건너뛸 칸은 -)
  python3 tools/import_art.py tile <그림 파일> <id> [--quarter]          (바닥 무늬. --quarter 는 2x2 로 반복된 그림의 왼쪽 위 1/4 만 쓴다)

- 파일 이름(확장자 뺀 것)이 id 나 한국어 이름과 같으면 그 자리로 보낸다
  (예: blade_master.png 또는 검성.png → assets/heroes/blade_master.png). 공백·하이픈·대소문자는 무시한다.
- 배경 지우기: 그림 가장자리에 닿아 있는 배경색(마젠타, 흰색, 그려진 회색 체크무늬 등)을 가장자리부터 지운다.
  캐릭터의 진한 외곽선에서 멈추므로 캐릭터 안쪽 색은 지우지 않는다.
- 배경 위에 떨어져 있는 작은 조각(워터마크 반짝이, 파일 이름 글자 등)은 지운다.
- 투명한 여백을 자르고 크기를 줄인다 (캐릭터 384px, 아이템 128px, 맵 물건 512px, 바닥 무늬 512px).
"""
import re
import sys
from collections import deque
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent

MAP_TILES = ["ground_grass", "ground_dirt", "ground_stone", "ground_dungeon", "ground_lava", "ground_forest", "wall_rock"]
MAP_OBJECTS = ["base_fountain", "shop", "center_stage", "camp_ring", "boss_altar",
               "tree_1", "tree_2", "bush", "rock_1", "rock_2", "crystal", "torch", "pillar", "barrel", "crate"]

# 게임은 캐릭터가 오른쪽을 본다고 보고 왼쪽으로 갈 때 뒤집는다. 왼쪽을 보고 그려진 그림은 넣을 때 뒤집는다.
FACING_LEFT = {"saint", "frost_mage"}

KINDS = {
    "heroes": ("assets/heroes", 384),
    "monsters": ("assets/monsters", 384),
    "items": ("assets/items", 128),
    "map_tile": ("assets/backgrounds", 512),
    "map_object": ("assets/backgrounds", 512),
    "skills": ("assets/skills", 128),
    "effects": ("assets/effects", 256),
    "attack": ("assets/attack", 192),
    "ui_icon": ("assets/ui", 128),
    "ui_frame": ("assets/ui", 256),
    "ui_panel": ("assets/ui", 256),
}

# 화면(UI) 그림 묶음: 파일 이름 -> (격자, 칸마다 id). `python3 tools/import_art.py sheet <파일> <격자> <id...>` 로 자르거나,
# 폴더째 넣으면 파일 이름을 보고 알아서 자른다 (docs/ART_PROMPTS.md 14번).
UI_SHEETS = {
    "ui_icons_a": ("4x4", ["icon_pause", "icon_scoreboard", "icon_gather", "icon_ping", "icon_chat", "icon_shop", "icon_fullscreen", "icon_fullscreen_exit",
                           "icon_settings", "icon_back", "icon_home", "icon_lock", "icon_check", "icon_close", "icon_plus", "icon_replay"]),
    "ui_icons_b": ("4x4", ["icon_gold", "icon_star", "icon_kill", "icon_death", "icon_assist", "icon_clock", "icon_mvp", "icon_trophy",
                           "icon_armor", "icon_hp", "icon_mana", "icon_levelup", "icon_wifi", "icon_spectate", "icon_ban", "icon_random"]),
    "ui_marks": ("4x2", ["ping_attack", "ping_danger", "ping_gather", "star_empty", "rune_power", "rune_haste", "rune_regen", "rune_gold"]),
    "ui_medals": ("4x2", ["medal_bronze", "medal_silver", "medal_gold", "medal_master", "badge_locked", "badge_unlocked", "raid_hard", "raid_hell"]),
    "ui_frames": ("3x2", ["frame_skill", "frame_attack", "frame_small", "joystick_base", "joystick_knob", "frame_minimap"]),
    "ui_panels": ("2x2", ["panel_button", "panel_button_active", "panel_dialog", "panel_banner"]),
}
UI_KIND_OF = {"ui_frames": "ui_frame", "ui_panels": "ui_panel"}

# 스킬 효과 그림 묶음 (효과 종류마다 가로 3칸: 바닥 무늬, 터짐, 투사체)
FX_STYLES = {"fire": "불", "ice": "얼음", "holy": "빛", "heal": "치유", "poison": "독", "dark": "어둠",
             "nature": "자연", "steel": "칼날", "impact": "충격", "arcane": "기본",
             "star": "별빛", "ki": "기공", "bullet": "총알", "shadow": "그림자", "soul": "영혼", "tech": "기계",
             "time": "시간", "tide": "심해"}
# ---- 음유시인·거신 (tools/gen_heroes5.py) 의 효과 종류 ----
FX_STYLES.update({"music": "음표", "earth": "바위"})
FX_PARTS = ["ground", "burst", "projectile"]

# 스킬 아이콘 묶음 그림 (영웅 한 명당 3x2): 윗줄 Q·W·E, 아랫줄 R·패시브·빈칸
SKILL_SHEET_ORDER = ["q", "w", "e", "r", "passive", "-"]


def norm(name: str) -> str:
    return re.sub(r"[\s\-_]+", "", name.strip().lower())


def data_entries(folder: str) -> list:
    out = []
    for f in sorted((ROOT / "data" / folder).glob("*.tres")):
        text = f.read_text(encoding="utf-8")
        # 하위 리소스(패시브 등)가 아니라 [resource] 부분의 id·이름을 읽는다.
        text = text[text.find("[resource]"):] if "[resource]" in text else text
        m = re.search(r'^id = "([^"]+)"', text, re.M)
        n = re.search(r'^display_name = "([^"]+)"', text, re.M)
        if m:
            out.append((m.group(1), n.group(1) if n else ""))
    return out


def hero_skill_entries() -> list:
    """(영웅 id, 영웅 이름, 패시브 id)"""
    out = []
    for f in sorted((ROOT / "data" / "heroes").glob("*.tres")):
        text = f.read_text(encoding="utf-8")
        res = text[text.find("[resource]"):]
        hid = re.search(r'^id = "([^"]+)"', res, re.M)
        name = re.search(r'^display_name = "([^"]+)"', res, re.M)
        # 패시브는 영웅 파일 앞쪽(하위 리소스)에 있다: 처음 나오는 id 가 패시브 id.
        sub = text[:text.find("[resource]")]
        m = re.search(r'^id = "([^"]+)"', sub, re.M) if "passive_data.gd" in sub else None
        pid = m.group(1) if m else None
        # PHASE 17 부터는 패시브를 data/passives/<영웅>.tres 로 따로 둔 영웅도 있다.
        if hid and 'path="res://data/passives/' in text:
            pf = ROOT / "data" / "passives" / (hid.group(1) + ".tres")
            if pf.exists():
                pm = re.search(r'^id = "([^"]+)"', pf.read_text(encoding="utf-8"), re.M)
                pid = pm.group(1) if pm else pid
        if hid:
            out.append((hid.group(1), name.group(1) if name else "", pid))
    return out


def import_skill_sheet(path: Path, hid: str, passive: str) -> list:
    """영웅 스킬 아이콘 묶음 그림을 칸별로 잘라 넣는다."""
    sheet = Image.open(path).convert("RGBA")
    cw, ch = sheet.width / 3, sheet.height / 2
    done = []
    for n, k in enumerate(SKILL_SHEET_ORDER):
        if k == "-" or (k == "passive" and not passive):
            continue
        sid = passive if k == "passive" else f"{hid}_{k}"
        c, r = n % 3, n // 3
        cell = sheet.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
        out = save(process(cell, "skills", True, sid), "skills", sid)
        done.append(f"{path.name} [{r + 1}줄 {c + 1}칸] -> {out.relative_to(ROOT)}")
    return done


def catalog() -> dict:
    """정규화한 이름 → (종류, id)"""
    cat = {}
    for kind, folder in (("heroes", "heroes"), ("monsters", "monsters"), ("items", "items")):
        for i, name in data_entries(folder):
            cat[norm(i)] = (kind, i)
            if name:
                cat[norm(name)] = (kind, i)
            if kind == "heroes":
                cat[norm(i + "_dragon")] = (kind, i + "_dragon")
                if name:
                    cat[norm(name + "(변신)")] = (kind, i + "_dragon")
                    cat[norm(name + "변신")] = (kind, i + "_dragon")
    for hid, hname, passive in hero_skill_entries():
        for k in ("q", "w", "e", "r"):
            cat[norm(f"{hid}_{k}")] = ("skills", f"{hid}_{k}")
        if passive:
            cat[norm(passive)] = ("skills", passive)
        cat[norm(hid + "_skills")] = ("skill_sheet", hid)
        if hname:
            cat[norm(hname + " 스킬")] = ("skill_sheet", hid)
    # 공격 버튼 그림: attack_<영웅 id>, 총잡이 탄창은 revolver_cylinder · revolver_bullet
    for hid, _hname, _p in hero_skill_entries():
        cat[norm("attack_" + hid)] = ("attack", hid)
    for i in ("revolver_cylinder", "revolver_bullet"):
        cat[norm(i)] = ("attack", i)
    # 변신 스킬처럼 Q/W/E/R 칸 밖에 있는 스킬도 스킬 id 로 넣을 수 있다.
    for f in sorted((ROOT / "data" / "skills").glob("*.tres")):
        cat.setdefault(norm(f.stem), ("skills", f.stem))
    for st, ko in FX_STYLES.items():
        cat[norm(st + "_fx")] = ("fx_sheet", st)
        cat[norm(ko + " 효과")] = ("fx_sheet", st)
        for part in FX_PARTS:
            cat[norm(f"{st}_{part}")] = ("effects", f"{st}_{part}")
    for sheet, (_grid, ids) in UI_SHEETS.items():
        cat[norm(sheet)] = ("ui_sheet", sheet)
        for i in ids:
            cat[norm(i)] = (UI_KIND_OF.get(sheet, "ui_icon"), i)
    cat[norm("logo")] = ("ui_panel", "logo")
    for i in MAP_TILES:
        cat[norm(i)] = ("map_tile", i)
    for i in MAP_OBJECTS:
        cat[norm(i)] = ("map_object", i)
    return cat


# ---- 배경 지우기 ----

def _border_colors(img: Image.Image) -> list:
    """가장자리 픽셀에서 자주 나오는 색 (배경 후보)"""
    w, h = img.size
    px = img.load()
    counts = {}
    pts = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    for p in pts[::2]:
        r, g, b, a = px[p]
        if a < 16:
            continue
        key = (r // 12, g // 12, b // 12)
        counts[key] = counts.get(key, 0) + 1
    total = max(1, sum(counts.values()))
    return [(k[0] * 12 + 6, k[1] * 12 + 6, k[2] * 12 + 6) for k, c in counts.items() if c / total > 0.01]


def remove_background(img: Image.Image, tol: int = 42, cell: bool = False) -> Image.Image:
    """가장자리에 닿은 배경을 지우고, 떨어진 작은 조각을 지운다. 작업은 작게 줄인 그림으로 하고 결과를 원래 크기에 적용한다."""
    img = img.convert("RGBA")
    W, H = img.size
    scale = 512 / max(W, H)
    small = img.resize((max(1, round(W * scale)), max(1, round(H * scale))), Image.NEAREST) if scale < 1 else img.copy()
    w, h = small.size
    px = small.load()
    bgs = _border_colors(small)
    # 배경 종류: 이미 투명 / 무채색(흰색·회색 체크무늬) / 유채색(마젠타 등)
    border = [px[x, y] for x in range(0, w, 2) for y in (0, h - 1)] + [px[x, y] for y in range(0, h, 2) for x in (0, w - 1)]
    transparent = sum(1 for c in border if c[3] < 16) > len(border) * 0.5
    neutral = not transparent and all(max(b) - min(b) < 30 for b in bgs)
    vivid = not transparent and not neutral and all(max(b) - min(b) > 100 for b in bgs)

    def is_bg(c) -> bool:
        if c[3] < 16:
            return True
        if transparent:
            return False
        if neutral:
            # 흰 배경, 그려진 체크무늬, 그 위에 비친 빛: 채도가 낮고 너무 어둡지 않은 색 (진한 외곽선에서 멈춘다)
            return max(c[:3]) - min(c[:3]) < 45 and max(c[:3]) > 58
        for b in bgs:
            if abs(c[0] - b[0]) + abs(c[1] - b[1]) + abs(c[2] - b[2]) < tol:
                return True
        return False

    def is_strong_bg(c) -> bool:
        """둘러싸인 구멍(팔과 몸 사이 등)도 지울 만큼 배경색과 확실히 같은 색 (유채색 배경만)"""
        if not vivid:
            return False
        for b in bgs:
            if abs(c[0] - b[0]) + abs(c[1] - b[1]) + abs(c[2] - b[2]) < tol * 0.8:
                return True
        return False

    bg = bytearray(w * h)  # 1 = 배경
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            q.append((x, y))
    while q:
        x, y = q.popleft()
        i = y * w + x
        if bg[i] or not is_bg(px[x, y]):
            continue
        bg[i] = 1
        if x > 0: q.append((x - 1, y))
        if x < w - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < h - 1: q.append((x, y + 1))
    for i in range(w * h):
        if not bg[i] and is_strong_bg(px[i % w, i // w]):
            bg[i] = 1
    if neutral and len(bgs) >= 2:
        _fill_checker_holes(px, w, h, bg, is_bg, bgs)
    # 남은 부분의 덩어리를 찾아 큰 것만 남긴다.
    # 가늘게 이어진 곳(글자와 그림이 닿은 곳 등)을 끊으려고 2픽셀 깎은 모양으로 덩어리를 나누고, 나중에 원래 모양으로 되돌린다.
    fg_img = Image.frombytes("L", (w, h), bytes(0 if v else 255 for v in bg))
    core = fg_img.filter(ImageFilter.MinFilter(5)).tobytes()
    bg = bytearray(0 if core[i] else 1 for i in range(w * h))
    label = [0] * (w * h)
    sizes = [0]
    for start in range(w * h):
        if bg[start] or label[start]:
            continue
        n = len(sizes)
        sizes.append(0)
        label[start] = n
        st = [start]
        while st:
            i = st.pop()
            sizes[n] += 1
            x, y = i % w, i // w
            for j in ((i - 1) if x > 0 else -1, (i + 1) if x < w - 1 else -1, (i - w) if y > 0 else -1, (i + w) if y < h - 1 else -1):
                if j >= 0 and not bg[j] and not label[j]:
                    label[j] = n
                    st.append(j)
    biggest = max(sizes) if len(sizes) > 1 else 0
    big_n = sizes.index(biggest) if biggest else 0
    boxes = {}
    for i in range(w * h):
        n = label[i]
        if n:
            x, y = i % w, i // w
            b = boxes.get(n)
            boxes[n] = [x, y, x, y] if b is None else [min(b[0], x), min(b[1], y), max(b[2], x), max(b[3], y)]
    keep = set()
    for n in range(1, len(sizes)):
        if sizes[n] < biggest * 0.12:
            continue
        if n != big_n:
            bx = boxes[n]
            bw, bh = bx[2] - bx[0] + 1, bx[3] - bx[1] + 1
            # 글자 줄(파일 이름 등): 가로로 길고 낮은 조각
            if bw > bh * 4 and bh < h * 0.1:
                continue
            # 여러 개를 한 장에 그린 그림에서 잘라 낸 칸: 칸 가장자리에 걸친 조각은 이웃 칸의 것
            if cell and (bx[0] == 0 or bx[1] == 0 or bx[2] == w - 1 or bx[3] == h - 1):
                continue
            # 칸 위·아래 띠에 있는 낮은 조각 (파일 이름 글자의 일부)
            if cell and bh < h * 0.06 and (bx[3] < h * 0.15 or bx[1] > h * 0.85):
                continue
        keep.add(n)
    kept = Image.frombytes("L", (w, h), bytes(255 if label[i] in keep else 0 for i in range(w * h)))
    mask_small = ImageChops.darker(kept.filter(ImageFilter.MaxFilter(7)), fg_img)
    mask = mask_small.resize((W, H), Image.BILINEAR) if (w, h) != (W, H) else mask_small
    # 경계를 1픽셀 깎고 부드럽게
    mask = mask.point(lambda v: 255 if v > 140 else 0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = img.copy()
    out.putalpha(ImageChops.darker(img.split()[3], mask))
    return _defringe(out, bgs)


def _fill_checker_holes(px, w, h, bg, is_bg, bgs) -> None:
    """그려진 체크무늬가 둘러싸인 곳(후광 고리 안쪽 등)에 남았으면 지운다.
    흰 옷처럼 밝은 부분과 구별하려고, 체크무늬의 어두운 칸 색이 충분히 섞인 곳만 지운다."""
    dark = min(bgs, key=lambda b: sum(b))
    light = max(bgs, key=lambda b: sum(b))
    if sum(light) - sum(dark) < 45:
        return
    seen = bytearray(w * h)
    for start in range(w * h):
        if bg[start] or seen[start] or not is_bg(px[start % w, start // w]):
            continue
        region = []
        st = [start]
        seen[start] = 1
        while st:
            i = st.pop()
            region.append(i)
            x, y = i % w, i // w
            for j in ((i - 1) if x > 0 else -1, (i + 1) if x < w - 1 else -1, (i - w) if y > 0 else -1, (i + w) if y < h - 1 else -1):
                if j >= 0 and not bg[j] and not seen[j] and is_bg(px[j % w, j // w]):
                    seen[j] = 1
                    st.append(j)
        near_dark = sum(1 for i in region if sum(abs(a - b) for a, b in zip(px[i % w, i // w][:3], dark)) < 40)
        if len(region) >= 20 and near_dark > len(region) * 0.2:
            for i in region:
                bg[i] = 1


def _defringe(img: Image.Image, bgs: list) -> Image.Image:
    """반투명 경계에 남은 배경색(분홍빛 등)을 줄인다: 경계 픽셀을 안쪽 이웃 색에 가깝게."""
    raw = bytearray(img.tobytes())
    w, h = img.size
    magenta = any(b[0] > 150 and b[2] > 150 and b[1] < 110 for b in bgs)
    for i in range(0, len(raw), 4):
        a = raw[i + 3]
        if a == 0 or a == 255:
            continue
        r, g, b = raw[i], raw[i + 1], raw[i + 2]
        if magenta and min(r, b) - g > 25:
            raw[i] = min(r, g + 25)
            raw[i + 2] = min(b, g + 25)
    return Image.frombytes("RGBA", (w, h), bytes(raw))


# 배경(마젠타)과 색이 가까운 효과
FX_FLOOD = {"dark", "star", "soul", "shadow", "earth", "tide"}
# 단단한 물체(바위·물보라)와 빛 번짐이 섞인 효과: 바깥 배경은 지우고, 분홍빛으로 물든 빛 번짐만 흐리게 한다.
FX_DESPILL = {"earth", "tide"}


def despill_magenta(img: Image.Image) -> Image.Image:
    """빨강·파랑이 초록보다 훨씬 큰(마젠타에 물든) 픽셀만, 물든 정도만큼 투명하게 하고 색을 되돌린다."""
    import numpy as np
    a = np.array(img.convert("RGBA")).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = np.clip((np.minimum(r, b) - g) / 255.0, 0.0, 1.0)
    spill = np.where(spill > 0.25, spill, 0.0)
    a[..., 3] = a[..., 3] * (1.0 - spill)
    m = np.minimum(r, b)
    a[..., 0] = np.where(spill > 0, r - (m - g) * spill, r)
    a[..., 2] = np.where(spill > 0, b - (m - g) * spill, b)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


def clear_key_color(img: Image.Image, tol: int = 70) -> Image.Image:
    """바깥과 이어지지 않은 안쪽 배경(마젠타)만 지운다. 그림 자체의 불투명도는 그대로 둔다."""
    import numpy as np
    a = np.array(img.convert("RGBA")).astype(np.int32)
    d = np.abs(a[..., 0] - 255) + a[..., 1] + np.abs(a[..., 2] - 255)
    a[..., 3] = np.where(d < tol, 0, a[..., 3])
    # 마젠타가 조금 섞인 가장자리는 반쯤 투명하게
    edge = (d >= tol) & (d < tol * 2)
    a[..., 3] = np.where(edge, (a[..., 3] * (d - tol) / tol).astype(np.int32), a[..., 3])
    return Image.fromarray(a.astype(np.uint8), "RGBA")


def color_to_alpha(img: Image.Image) -> Image.Image:
    """빛나는 효과 그림용: 배경색(가장자리 색, 보통 마젠타)이 섞인 만큼 정확히 투명하게 만든다 (GIMP 의 color to alpha).
    부드러운 빛 번짐이 분홍빛 없이 반투명으로 남는다. 이미 투명한 그림은 그대로 둔다."""
    import numpy as np
    a = np.asarray(img.convert("RGBA"), dtype=np.float32) / 255.0
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    if (border[:, 3] < 0.06).mean() > 0.5:
        return img.convert("RGBA")
    m = np.median(border[:, :3], axis=0)
    c = a[..., :3]
    alpha = np.zeros(c.shape[:2], dtype=np.float32)
    for k in range(3):
        mk = m[k]
        up = np.where(c[..., k] > mk, (c[..., k] - mk) / max(1e-4, 1.0 - mk), 0.0)
        down = np.where(c[..., k] < mk, (mk - c[..., k]) / max(1e-4, mk), 0.0)
        alpha = np.maximum(alpha, np.maximum(up, down))
    alpha = np.clip(alpha, 0.0, 1.0)
    safe = np.maximum(alpha, 1e-4)[..., None]
    fg = np.clip((c - m) / safe + m, 0.0, 1.0)
    # 배경색이 고르지 않아 남는 옅은 값(바탕의 네모)을 지운다: 가장자리에서 잰 잡음보다 약한 값은 0, 나머지는 다시 펼친다.
    edge = np.concatenate([alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1]])
    floor = float(min(0.35, np.percentile(edge, 99.7) + 0.07))
    alpha = np.clip((alpha - floor) / (1.0 - floor), 0.0, 1.0)
    out = np.dstack([fg, alpha * a[..., 3]])
    return Image.fromarray((out * 255).astype(np.uint8), "RGBA")


def trim(img: Image.Image) -> Image.Image:
    box = img.split()[-1].point(lambda v: 255 if v > 8 else 0).getbbox()
    return img.crop(box) if box else img


def fit(img: Image.Image, longest: int) -> Image.Image:
    w, h = img.size
    s = longest / max(w, h)
    if s < 1.0:
        img = img.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    return img


def square(img: Image.Image, side: int, margin: float = 0.06) -> Image.Image:
    img = fit(img, int(side * (1.0 - margin * 2)))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(img, ((side - img.width) // 2, (side - img.height) // 2), img)
    return canvas


def process(img: Image.Image, kind: str, cell: bool = False, id_: str = "") -> Image.Image:
    size = KINDS[kind][1]
    if kind == "map_tile":
        return img.convert("RGB").resize((size, size), Image.LANCZOS)
    if kind == "effects":
        style = id_.split("_")[0]
        # 보라·분홍처럼 배경색에 가까운 효과는 가장자리에서부터 배경만 지운다 (color to alpha 는 너무 옅어진다).
        # 단, 초록 배경으로 만든 그림은 색이 겹치지 않으므로 color to alpha 를 쓴다.
        r0, g0, b0 = img.convert("RGB").getpixel((2, 2))
        green_bg = g0 > 150 and r0 < 110 and b0 < 110
        img = trim(remove_background(img, cell=cell) if style in FX_FLOOD and not green_bg else color_to_alpha(img))
        if style in FX_DESPILL:
            img = despill_magenta(img)
    elif kind == "ui_frame":
        # 고리·테두리는 가운데 배경이 바깥과 이어지지 않으므로, 배경색(마젠타)을 모두 지운다.
        img = trim(clear_key_color(remove_background(img, cell=cell)))
    else:
        img = trim(remove_background(img, cell=cell))
    if kind in ("heroes", "monsters") and id_ in FACING_LEFT:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    if kind in ("heroes", "monsters"):
        return fit(img, size)
    if kind == "skills":
        return square(img, size, 0.0)
    if kind == "ui_panel":
        # 늘려 쓰는 판(9칸 나누기)은 가로세로 비율을 그대로 두고 긴 쪽만 맞춘다.
        k = size * 2 / max(img.width, img.height)
        return img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
    return square(img, size)


# 자세가 넓어 머리를 자동으로 못 찾는 영웅의 얼굴 가운데 (그림 너비·높이에 대한 비율, 뒤집은 뒤 기준)
FACE_CENTER = {"ninja": (0.36, 0.27), "reaper": (0.4, 0.3), "ki_master": (0.42, 0.2), "gunslinger": (0.42, 0.24),
               "mechanic": (0.6, 0.22), "star_girl": (0.47, 0.27), "colossus": (0.6, 0.17)}


def make_face(img: Image.Image, side: int = 128, hero_id: str = "") -> Image.Image:
    """전신 그림에서 머리 부분을 찾아 정사각형 얼굴 그림을 만든다 (팀 현황·영웅 선택 칸용).
    위쪽 25% 줄에서 불투명한 픽셀의 가운데를 머리 가운데로 본다."""
    w, h = img.size
    a = img.split()[3].load()
    xs = [x for y in range(int(h * 0.04), int(h * 0.25), 2) for x in range(0, w, 2) if a[x, y] > 128]
    xs.sort()
    cx = xs[len(xs) // 2] if xs else w // 2
    size = int(h * 0.42)
    cy = int(h * 0.2)
    if hero_id in FACE_CENTER:
        cx, cy = int(w * FACE_CENTER[hero_id][0]), int(h * FACE_CENTER[hero_id][1])
    box = (cx - size // 2, max(0, cy - size // 2), cx + size // 2, max(0, cy - size // 2) + size)
    face = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    face.paste(img.crop(box), (0, 0))
    return face.resize((side, side), Image.LANCZOS)


def save(img: Image.Image, kind: str, id_: str) -> Path:
    out = ROOT / KINDS[kind][0] / (id_ + ".png")
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, optimize=True)
    if kind == "heroes" and not id_.endswith("_dragon"):
        make_face(img, hero_id=id_).save(out.with_name(id_ + "_face.png"), optimize=True)
    return out


def find_items(sheet: Image.Image, want: int) -> list:
    """묶음 그림에서 그림 하나하나의 자리(상자)를 찾는다. 배경(가장자리 색)과 다른 픽셀 덩어리를 이어 붙여 센다.
    그림 생성기는 칸을 고르게 나누지 않으므로, 격자로 자르면 그림이 잘린다. 읽는 순서(위→아래, 왼→오른)로 돌려준다.
    want 개를 찾지 못하면 빈 목록."""
    import numpy as np
    from collections import deque
    a = np.array(sheet.convert("RGB")).astype(np.int32)
    bg = a[2, 2]
    d = np.abs(a - bg).sum(axis=2)
    k = 4
    H, W = a.shape[0] // k, a.shape[1] // k
    m = (d[:H * k, :W * k] > 120).reshape(H, k, W, k).mean(axis=(1, 3)) > 0.25
    for dil in (1, 2, 3, 5, 8):
        mm = m.copy()
        for dy in range(-dil, dil + 1):
            for dx in range(-dil, dil + 1):
                mm |= np.roll(np.roll(m, dy, 0), dx, 1)
        lab = np.zeros((H, W), np.int32)
        boxes = []
        n = 0
        for y in range(H):
            for x in range(W):
                if mm[y, x] and not lab[y, x]:
                    n += 1
                    q = deque([(y, x)])
                    lab[y, x] = n
                    x0 = x1 = x
                    y0 = y1 = y
                    cnt = 0
                    while q:
                        cy, cx = q.popleft()
                        cnt += 1
                        x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                        for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                            if 0 <= ny < H and 0 <= nx < W and mm[ny, nx] and not lab[ny, nx]:
                                lab[ny, nx] = n
                                q.append((ny, nx))
                    boxes.append((cnt, (x0 * k, y0 * k, (x1 + 1) * k, (y1 + 1) * k)))
        if not boxes:
            continue
        big = max(c for c, _b in boxes)
        main = [b for c, b in boxes if c >= big * 0.08]
        if len(main) == want:
            # 줄 나누기: 위쪽 끝이 비슷하면 같은 줄
            main.sort(key=lambda b: (b[1] + b[3]) / 2)
            rows, cur = [], [main[0]]
            for b in main[1:]:
                ref = cur[0]
                if (b[1] + b[3]) / 2 - (ref[1] + ref[3]) / 2 < (ref[3] - ref[1]) * 0.5:
                    cur.append(b)
                else:
                    rows.append(cur)
                    cur = [b]
            rows.append(cur)
            out = []
            for r in rows:
                out += sorted(r, key=lambda b: b[0])
            pad = 6
            return [(max(0, b[0] - pad), max(0, b[1] - pad), min(sheet.width, b[2] + pad), min(sheet.height, b[3] + pad)) for b in out]
    return []


def split_by_nearest_cell(sheet: Image.Image, cols: int, rows: int) -> list:
    """칸마다 그 칸에 가장 가까운 그림 픽셀만 남긴 조각(배경색으로 채움)을 돌려준다. 그림이 없는 칸은 None."""
    import numpy as np
    a = np.array(sheet.convert("RGBA"))
    rgb = a[..., :3].astype(np.int32)
    bg = rgb[2, 2]
    fg = np.abs(rgb - bg).sum(axis=2) > 60
    H, W = fg.shape
    ys, xs = np.mgrid[0:H, 0:W]
    cw, ch = W / cols, H / rows
    # 가장 가까운 칸 가운데 (가로세로 비율을 고려해 칸 크기로 나눈 거리)
    cx = np.clip(np.floor(xs / cw), 0, cols - 1)
    cy = np.clip(np.floor(ys / ch), 0, rows - 1)
    best = None
    owner = np.zeros((H, W), np.int32)
    for r in range(rows):
        for c in range(cols):
            dist = ((xs - (c + 0.5) * cw) / cw) ** 2 + ((ys - (r + 0.5) * ch) / ch) ** 2
            if best is None:
                best = dist
                owner[:] = 0
            else:
                sel = dist < best
                best = np.where(sel, dist, best)
                owner = np.where(sel, r * cols + c, owner)
    # 이어진 덩어리는 통째로 (덩어리 가운데에 가까운 칸에) 준다. 큰 그림의 가장자리가 옆 칸에 더 가깝더라도 잘리지 않게.
    # 두 칸 이상에 걸친 덩어리(빛 번짐으로 붙은 두 그림)만 픽셀마다 가까운 칸으로 나눈다.
    from collections import deque
    k = 4
    h4, w4 = H // k, W // k
    small = fg[:h4 * k, :w4 * k].reshape(h4, k, w4, k).any(axis=(1, 3))
    lab = np.zeros((h4, w4), np.int32)
    n = 0
    comps = []
    for y in range(h4):
        for x in range(w4):
            if small[y, x] and not lab[y, x]:
                n += 1
                q = deque([(y, x)])
                lab[y, x] = n
                pts = []
                while q:
                    cy0, cx0 = q.popleft()
                    pts.append((cy0, cx0))
                    for ny, nx in ((cy0 + 1, cx0), (cy0 - 1, cx0), (cy0, cx0 + 1), (cy0, cx0 - 1)):
                        if 0 <= ny < h4 and 0 <= nx < w4 and small[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = n
                            q.append((ny, nx))
                comps.append(pts)
    big_lab = np.kron(lab, np.ones((k, k), np.int32))
    full_lab = np.zeros((H, W), np.int32)
    full_lab[:h4 * k, :w4 * k] = big_lab
    for idx, pts in enumerate(comps, start=1):
        ys_, xs_ = np.array([p[0] for p in pts]) * k, np.array([p[1] for p in pts]) * k
        span_x = (xs_.max() - xs_.min()) / cw
        span_y = (ys_.max() - ys_.min()) / ch
        if span_x > 1.25 or span_y > 1.25:
            continue  # 붙은 그림: 픽셀마다 나눈 것을 그대로 둔다
        c_ = int(np.clip(xs_.mean() // cw, 0, cols - 1))
        r_ = int(np.clip(ys_.mean() // ch, 0, rows - 1))
        owner = np.where(full_lab == idx, r_ * cols + c_, owner)
    out = []
    for i in range(cols * rows):
        mask = fg & (owner == i)
        if mask.sum() < 200:
            out.append(None)
            continue
        yy, xx = np.nonzero(mask)
        pad = 8
        x0, x1 = max(0, xx.min() - pad), min(W, xx.max() + 1 + pad)
        y0, y1 = max(0, yy.min() - pad), min(H, yy.max() + 1 + pad)
        piece = a[y0:y1, x0:x1].copy()
        keep = mask[y0:y1, x0:x1]
        # 다른 칸의 픽셀은 배경색으로 덮는다 (자기 칸 픽셀 둘레의 번짐은 남긴다)
        near = keep.copy()
        for _ in range(6):
            near = near | np.roll(near, 1, 0) | np.roll(near, -1, 0) | np.roll(near, 1, 1) | np.roll(near, -1, 1)
        other = (owner[y0:y1, x0:x1] != i) & ~near
        piece[other, 0] = bg[0]
        piece[other, 1] = bg[1]
        piece[other, 2] = bg[2]
        out.append(Image.fromarray(piece, "RGBA"))
    return out


def cmd_sheet(args: list) -> int:
    path, grid, ids = Path(args[0]), args[1], args[2:]
    cols, rows = (int(v) for v in grid.lower().split("x"))
    sheet = Image.open(path).convert("RGBA")
    cw, ch = sheet.width / cols, sheet.height / rows
    cat = catalog()
    # 빈칸("-")을 빼고 그림 수만큼 덩어리를 찾는다. 찾으면 그 상자로, 못 찾으면 격자로 자른다.
    # (빈칸이 끝에만 있을 때만 덩어리 순서와 id 순서가 맞는다.)
    # 그림 생성기는 칸을 고르게 나누지 않으므로 격자로 그냥 자르면 그림이 잘리거나 옆 그림이 섞인다.
    # 배경이 아닌 픽셀마다 가장 가까운 칸(가운데 기준)에 주고, 칸마다 자기 픽셀만 남겨 그 범위를 자른다.
    # 그림이 서로 떨어져 있어 칸 수만큼 정확히 찾으면 그 상자를 쓰고(크기가 제각각인 판 등), 아니면 가까운 칸으로 나눈다.
    found = find_items(sheet, len(ids))
    real_ids = [i for i in ids if i != "-"]
    if not found and ids[:len(real_ids)] == real_ids:
        found = find_items(sheet, len(real_ids))
    owned = [sheet.crop(b) for b in found] + [None] * (len(ids) - len(found)) if found else split_by_nearest_cell(sheet, cols, rows)
    for n, id_ in enumerate(ids):
        if id_ == "-":
            continue
        kind, real = cat.get(norm(id_), ("items", id_))
        c, r = n % cols, n // cols
        cell = owned[n] if owned[n] is not None else sheet.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
        out = save(process(cell, kind, True, real), kind, real)
        print("넣음:", f"{path.name} [{r + 1}줄 {c + 1}칸] -> {out.relative_to(ROOT)}")
    return 0


def cmd_tile(args: list) -> int:
    path, id_ = Path(args[0]), args[1]
    img = Image.open(path).convert("RGB")
    if "--quarter" in args:
        img = img.crop((0, 0, img.width // 2, img.height // 2))
    out = save(process(img, "map_tile"), "map_tile", id_)
    print("넣음:", f"{path.name} -> {out.relative_to(ROOT)}")
    return 0


def main() -> int:
    argv = sys.argv[1:]
    if argv and argv[0] == "sheet":
        return cmd_sheet(argv[1:])
    if argv and argv[0] == "tile":
        return cmd_tile(argv[1:])
    args = [a for a in argv if not a.startswith("--")]
    if not args:
        print(__doc__)
        return 1
    dry = "--dry-run" in argv
    src = Path(args[0])
    cat = catalog()
    done, unknown = [], []
    for p in sorted(p for p in src.rglob("*") if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")):
        hit = cat.get(norm(p.stem))
        if hit is None:
            unknown.append(p.name)
            continue
        kind, id_ = hit
        if kind == "fx_sheet":
            if not dry:
                sheet = Image.open(p).convert("RGBA")
                cw = sheet.width / 3
                for n, part in enumerate(FX_PARTS):
                    cell = sheet.crop((round(n * cw), 0, round((n + 1) * cw), sheet.height))
                    out = save(process(cell, "effects", True, f"{id_}_{part}"), "effects", f"{id_}_{part}")
                    done.append(f"{p.name} [{n + 1}칸] -> {out.relative_to(ROOT)}")
            continue
        if kind == "ui_sheet":
            grid, ids = UI_SHEETS[id_]
            if not dry:
                cmd_sheet([str(p), grid] + ids)
            done.append(f"{p.name} -> assets/ui ({grid}, {len(ids)}개)")
            continue
        if kind == "skill_sheet":
            if not dry:
                passive = {h: p for h, _n, p in hero_skill_entries()}.get(id_)
                done += import_skill_sheet(p, id_, passive)
            continue
        if dry:
            done.append(f"{p.name} -> {KINDS[kind][0]}/{id_}.png")
            continue
        out = save(process(Image.open(p), kind, id_=id_), kind, id_)
        done.append(f"{p.name} -> {out.relative_to(ROOT)}")
    for d in done:
        print("넣음:", d)
    if unknown:
        print("어디에 쓸지 모르는 파일 (이름을 확인해 주세요):", ", ".join(unknown))
    ids = sorted({v for v in cat.values() if not v[1].endswith("_dragon") and v[0] not in ("skill_sheet", "fx_sheet", "effects", "ui_sheet")})
    missing = [i for k, i in ids if not (ROOT / KINDS[k][0] / (i + ".png")).exists()]
    print(f"넣은 파일 {len(done)}개, 아직 없는 그림 {len(missing)}개")
    if missing and "--missing" in argv:
        print("없는 그림:", ", ".join(missing))
    return 0


if __name__ == "__main__":
    sys.exit(main())
