class_name PixelDraw
extends RefCounted
## 고리, 원판, 작은 표시를 도트로 그린다. 모양은 한 번 만들어 두고 다시 쓴다.
## 점 하나의 크기: 바닥에 누운 것은 PixelMap.dots(), 세워 그리는 쪽은 Vector2(DOT, DOT).

const STAR := ["...a...", "...a...", "..aba..", "aabbbaa", ".aabaa.", ".aa.aa.", "a.....a"]
const FROST := ["..a..", ".aba.", "abbba", "abbca", ".aca.", "..a.."]
const COLORS := {"star": [Color(0.95, 0.62, 0.1), Color(1.0, 0.95, 0.55), Color.WHITE], "frost": [Color(0.2, 0.45, 0.85), Color(0.75, 0.95, 1.0), Color(0.45, 0.75, 1.0)]}

static var _made := {}


static func on() -> bool:
	return PixelHero.enabled() and View.tilt < 1.0


static func _keep(key: String, img: Image) -> Texture2D:
	if _made.size() > 240:
		_made.clear()
	_made[key] = ImageTexture.create_from_image(img)
	return _made[key]


## 흰 타원 고리 (rx, ry 는 점 수, th 는 굵기). th 가 0 이면 속을 채운 원판.
static func ellipse(rx: int, ry: int, th: int) -> Texture2D:
	rx = maxi(1, rx)
	ry = maxi(1, ry)
	var key := "%d,%d,%d" % [rx, ry, th]
	if _made.has(key):
		return _made[key]
	var img := Image.create_empty(rx * 2, ry * 2, false, Image.FORMAT_LA8)
	for y in ry * 2:
		var d := y + 0.5 - ry
		var o := roundi(rx * sqrt(maxf(0.0, 1.0 - d * d / float(ry * ry))))
		var i := 0
		# 납작한 고리도 위아래가 끊기지 않게 세로 굵기는 가로보다 얇게
		if th > 0:
			var iy := ry - maxi(1, roundi(th * float(ry) / rx))
			if absf(d) < iy:
				i = mini(o - 1, roundi((rx - th) * sqrt(maxf(0.0, 1.0 - d * d / float(iy * iy)))))
		if o <= 0:
			continue
		if i <= 0:
			img.fill_rect(Rect2i(rx - o, y, o * 2, 1), Color.WHITE)
		else:
			img.fill_rect(Rect2i(rx - o, y, o - i, 1), Color.WHITE)
			img.fill_rect(Rect2i(rx + i, y, o - i, 1), Color.WHITE)
	return _keep(key, img)


## 토막 난 고리: n 토막이 천천히 돈다 (step 0~7)
static func dashes(rx: int, ry: int, n: int, step: int) -> Texture2D:
	var key := "d%d,%d,%d,%d" % [rx, ry, n, step]
	if _made.has(key):
		return _made[key]
	var img := Image.create_empty(rx * 2 + 2, ry * 2 + 2, false, Image.FORMAT_LA8)
	var all := rx * 8
	for i in all:
		var a := TAU * i / all
		if fmod(a * n / TAU + step / 8.0, 1.0) < 0.5:
			img.fill_rect(Rect2i(int(rx + (rx - 1) * cos(a)), int(ry + (ry - 1) * sin(a)), 2, 1), Color.WHITE)
	return _keep(key, img)


static func mark(id: String) -> Texture2D:
	if _made.has(id):
		return _made[id]
	var rows: Array = STAR if id == "star" else FROST
	var img := Image.create_empty(rows[0].length() + 2, rows.size() + 2, false, Image.FORMAT_RGBA8)
	var w: int = rows[0].length()
	for y in rows.size():
		for x in w:
			if rows[y][x] != ".":
				for o in [[0, 1], [2, 1], [1, 0], [1, 2]]:
					var p := Vector2i(x + o[0], y + o[1])
					if img.get_pixelv(p).a == 0.0:
						img.set_pixelv(p, Color(0.1, 0.08, 0.16))
	for y in rows.size():
		for x in w:
			if rows[y][x] != ".":
				img.set_pixel(x + 1, y + 1, COLORS[id][["a", "b", "c"].find(rows[y][x])])
	return _keep(id, img)


## 투명도를 몇 단계로만 바꾼다 (도트답게 뚝뚝 옅어진다)
static func step(c: Color, n := 6.0) -> Color:
	return Color(c, ceilf(c.a * n) / n)


## 바닥에 누운 원 (맵 단위 반지름)
static func ground(ci: CanvasItem, at: Vector2, r: float, th: int, c: Color) -> void:
	place(ci, ellipse(roundi(r / PixelHero.DOT), roundi(r * View.tilt / PixelHero.DOT), th), at, PixelMap.dots(), c)


## 가운데를 at 에 맞추고 점 자리에 붙여 놓는다
static func place(ci: CanvasItem, tex: Texture2D, at: Vector2, dot: Vector2, c := Color.WHITE) -> void:
	var size := tex.get_size() * dot
	ci.draw_texture_rect(tex, Rect2((at / dot).round() * dot - (tex.get_size() * 0.5).floor() * dot, size), false, c)


## 점 하나하나 (불꽃 부스러기)
static func dotted(ci: CanvasItem, at: Vector2, n: int, dot: Vector2, c: Color) -> void:
	ci.draw_rect(Rect2((at / dot).round() * dot - Vector2(n / 2, n / 2) * dot, dot * n), c)
