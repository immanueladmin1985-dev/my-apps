class_name PixelPortrait
extends Control
## 메뉴에서 영웅을 움직이는 도트로 보여 준다. 숨 쉬다가 가끔 대기 연기를 한다.

const ACTS := ["idle", "idle", "idle", "idle2", "idle", "idle", "idle", "idle3"]

static var _sheets := {}

var id := ""
var _cell := -1


## 원래 그림 자리에 덮어 놓는다. 원래 그림은 자리만 잡고 보이지 않는다.
static func over(rect: TextureRect, hero: String) -> void:
	var p: PixelPortrait = rect.get_node_or_null("Dot")
	if hero == "" or not PixelHero.has_art(hero):
		if p != null:
			p.id = ""
			p.queue_redraw()
			rect.self_modulate.a = 1.0
		return
	if p == null:
		p = PixelPortrait.new()
		p.name = "Dot"
		p.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		p.mouse_filter = Control.MOUSE_FILTER_IGNORE
		rect.add_child(p)
	rect.self_modulate.a = 0.0
	p.id = hero
	p.queue_redraw()


static func sheet(hero: String) -> Array:
	if not _sheets.has(hero):
		_sheets[hero] = [load(PixelHero.DIR + hero + ".png"), JSON.parse_string(FileAccess.get_file_as_string(PixelHero.DIR + hero + ".json"))]
	return _sheets[hero]


## 지금 보여 줄 칸. from 으로 영웅마다 때를 어긋나게 한다.
static func cell(hero: String, from := 0.0) -> int:
	var anims: Dictionary = sheet(hero)[1].anims
	var all := 0.0
	var list := []
	for n in ACTS:
		var a: Array = anims[n] if anims.has(n) else anims["idle"]
		var turns := 2 if n == "idle" else 1
		var secs := float(a[1]) * float(a[2]) * turns
		list.append([a, secs])
		all += secs
	var t := fmod(Time.get_ticks_msec() / 1000.0 + from, all)
	for l in list:
		if t < l[1]:
			return int(l[0][0]) + int(t / float(l[0][2])) % int(l[0][1])
		t -= l[1]
	return int(anims["idle"][0])


## 화면의 점이 고르게 보이도록, 점 하나를 화면 픽셀의 배수로 맞춘다
static func dot(on: CanvasItem, tall: float, hero: String) -> float:
	var s := on.get_viewport().get_screen_transform().get_scale().x if on.is_inside_tree() else 1.0
	return maxf(1.0, floorf(tall * s / float(sheet(hero)[1].tall) + 0.15)) / s


static func put(on: CanvasItem, hero: String, feet: Vector2, k: float, i: int, tint := Color.WHITE) -> void:
	var s := sheet(hero)
	var size := Vector2(s[1].cell[0], s[1].cell[1])
	var cols := int(s[1].cols)
	on.draw_texture_rect_region(s[0], Rect2(feet - Vector2(s[1].root[0], s[1].root[1]) * k, size * k), Rect2(Vector2(i % cols, i / cols) * size, size), tint)


static func shadow(on: CanvasItem, feet: Vector2, k: float, rx: int) -> void:
	PixelDraw.place(on, PixelDraw.ellipse(rx, roundi(rx * 0.3), 0), feet, Vector2(k, k), Color(0, 0, 0, 0.35))


func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST


func _process(_delta: float) -> void:
	if id != "" and is_visible_in_tree():
		var c := cell(id)
		if c != _cell:
			_cell = c
			queue_redraw()


func _draw() -> void:
	if id == "" or size.x < 8.0:
		return
	var k := dot(self, minf(size.y * 0.86, size.x * 1.05), id)
	var feet := Vector2(size.x * 0.5, size.y * 0.5 + float(sheet(id)[1].tall) * k * 0.5).round()
	shadow(self, feet, k, 17)
	put(self, id, feet, k, cell(id))
