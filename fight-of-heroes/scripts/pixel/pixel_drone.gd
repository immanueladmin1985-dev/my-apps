class_name PixelDrone
extends Node2D
## 기계공의 정비 드론: 3초 동안 기계공 둘레를 돌다가 두 번 멈춰 수리 빛을 비춘다. 그림일 뿐이라 회복은 스킬 쪽 그대로다.

const LIFE := 3.4
const WAIT := 0.4
var _unit: Node2D
var _tex: Texture2D
var _info: Dictionary
var _t := 0.0


static func send(u: Node2D) -> void:
	var on := PixelFx.layer(u.get_tree(), true)
	if on == null or not PixelHero.has_art("mechanic_drone"):
		return
	var d := PixelDrone.new()
	d._unit = u
	d._tex = load(PixelHero.DIR + "mechanic_drone.png")
	d._info = JSON.parse_string(FileAccess.get_file_as_string(PixelHero.DIR + "mechanic_drone.json"))
	d.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	on.add_child(d)


func _process(delta: float) -> void:
	_t += delta
	if _t > WAIT + LIFE or not is_instance_valid(_unit):
		queue_free()
		return
	queue_redraw()


func _draw() -> void:
	if _t < WAIT:
		return
	var k := (_t - WAIT) / LIFE
	# 도는 동안과 멈춘 동안이 번갈아 온다
	var turn := k * 3.0
	var part := fmod(turn, 1.5)
	var still := part > 0.8
	var a := (floorf(turn / 1.5) + smoothstep(0.0, 1.0, minf(1.0, part / 0.8))) * PI
	var near := minf(1.0, minf(k, 1.0 - k) * 9.0)
	position = (_unit.global_position + Vector2(cos(a) * 120.0, sin(a) * 90.0) * near).snapped(PixelMap.dots())
	var an: Array = _info.anims["repair" if still else "hover"]
	var i: int = int(an[0]) + int(_t / float(an[2])) % int(an[1])
	var cell := Vector2(_info.cell[0], _info.cell[1])
	draw_set_transform(Vector2(0, -34.0 / View.tilt), 0.0, PixelMap.dots())
	draw_texture_rect_region(_tex, Rect2(-cell * Vector2(0.5, 0.6), cell), Rect2(Vector2(i % int(_info.cols), i / int(_info.cols)) * cell, cell))
	draw_set_transform(Vector2.ZERO)
