class_name PixelEnd
extends Node2D
## 큰 몬스터가 쓰러지는 장면. assets/pixel/end_<id>.png 의 그림을 차례로 보여 주고 스스로 사라진다.
## 게임 판정과는 상관없는 그림일 뿐이라, 싸움은 그대로 이어진다.

const DIR := "res://assets/pixel/end_"

var tex: Texture2D
var info: Dictionary
var t := 0.0
var flip := false
static var _shown := {}


static func has(id: String) -> bool:
	return PixelHero.enabled() and ResourceLoader.exists(DIR + id + ".png")


## 쓰러진 몬스터 자리에 한 번만 띄운다
static func show_for(u) -> void:
	var key: int = u.get_instance_id()
	if _shown.has(key):
		return
	_shown[key] = true
	if PixelFinale.owns(u) or not FogOfWar.can_see(u):
		return
	u.get_parent().add_child(PixelEnd.new().setup(u))


static func forget() -> void:
	_shown.clear()


func setup(u) -> PixelEnd:
	add_to_group("pixel_end")
	set_meta("unit", u.get_instance_id())
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var id: String = u.data.id
	tex = load(DIR + id + ".png")
	info = JSON.parse_string(FileAccess.get_file_as_string(DIR + id + ".json"))
	flip = u.get_node("Visual").pixel._flip if u.get_node("Visual").pixel != null else false
	position = u.position + Vector2(0, u.radius * 0.8 * View.upright())
	scale = PixelMap.dots()
	var m := CanvasItemMaterial.new()
	m.blend_mode = CanvasItemMaterial.BLEND_MODE_PREMULT_ALPHA
	material = m
	return self


func _process(delta: float) -> void:
	t += delta
	if int(t * float(info.fps)) >= info.frames.size():
		queue_free()
		return
	queue_redraw()


func _draw() -> void:
	var i := int(t * float(info.fps))
	if i >= info.frames.size():
		return
	var f: Array = info.frames[i]
	draw_set_transform(Vector2.ZERO, 0.0, Vector2(-1.0 if flip else 1.0, 1.0))
	draw_texture_rect_region(tex, Rect2(f[4], f[5], f[2], f[3]), Rect2(f[0], f[1], f[2], f[3]))
