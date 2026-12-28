class_name PixelWall
extends Node2D
## 얼음벽과 덫. 벽은 길이를 따라 얼음 기둥을 늘어세우고, 끝날 때 하나씩 무너진다.

var wall: Node2D
var _tex: Texture2D
var _info: Dictionary
var _spots: Array = []
var _t := 0.0
var _down := 0
var _rock := false


static func raise(w: TempWall) -> bool:
	if not PixelFx.enabled() or not w.style in ["ice", "earth"] or PixelFx.sheet("w_ice").is_empty() or PixelFx.layer(w.get_tree(), true) == null:
		return false
	var n := PixelWall.new()
	n.wall = w
	n._rock = w.style == "earth"
	var s := PixelFx.sheet("w_rock" if n._rock else "w_icewall")
	n._tex = s[0]
	n._info = s[1]
	PixelShot.premult(n)
	PixelFx.layer(w.get_tree(), true).add_child(n)
	n.position = w.global_position
	var along := Vector2.from_angle(w.rotation)
	var side := along.orthogonal()
	var count := maxi(2, roundi(w.length / 26.0))
	for i in count:
		var v := (i + 0.5) / count - 0.5
		n._spots.append([along * v * w.length + side * (5.0 if i % 2 else -5.0), i * 3 % 8, absf(v) * 0.22 + randf() * 0.04, randf()])
	n._spots.sort_custom(func(p, q): return p[0].y < q[0].y)
	return true


func _process(delta: float) -> void:
	_t += delta
	if not is_instance_valid(wall) or wall.is_queued_for_deletion():
		queue_free()
		return
	var left: float = wall.life - wall._age
	for s in _spots:
		if s.size() == 4 and left < 0.1 + s[3] * 0.35:
			s.append(true)
			_down += 1
			if _down % 2 == 1:
				PixelFx.play(get_tree(), "s_earth_h" if _rock else "s_frost_h", position + s[0], true, 1.1)
	queue_redraw()


func _draw() -> void:
	var dots := PixelMap.dots()
	for s in _spots:
		var k := clampf((_t - s[2]) / 0.09, 0.0, 1.0)
		if k <= 0.0 or s.size() > 4:
			continue
		k += 0.16 * sin(clampf((_t - s[2] - 0.09) / 0.12, 0.0, 1.0) * PI)
		var f: Array = _info.frames[s[1]]
		draw_set_transform(s[0].snapped(dots), 0.0, Vector2(dots.x, dots.y * k))
		draw_texture_rect_region(_tex, Rect2(f[4], f[5], f[2], f[3]), Rect2(f[0], f[1], f[2], f[3]))
	draw_set_transform(Vector2.ZERO)


## 덫 그림: 같은 팀에게만 보인다 (Trap._draw 가 부른다)
static func trap(t: Trap, style: String, armed: bool, age: float) -> bool:
	var fam := PixelFx.family(style, null)
	var look := "thorntrap_l" if fam == "wood" and not PixelFx.sheet("thorntrap_l").is_empty() else "t_" + fam
	if not PixelFx.enabled() or PixelFx.sheet(look).is_empty():
		return false
	if t.material == null:
		PixelShot.premult(t)
	var s := PixelFx.sheet(look)
	t.draw_set_transform(Vector2.ZERO, 0.0, PixelMap.dots())
	PixelFx.cell(t, s[0], s[1], age if armed else 0.0, Color.WHITE if armed else Color(0.6, 0.6, 0.6, 0.6))
	t.draw_set_transform(Vector2.ZERO)
	return true
