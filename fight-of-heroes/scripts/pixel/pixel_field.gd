class_name PixelField
extends Node2D
## 한동안 남는 바닥 (불바다, 서리, 화살비 등). 범위 안 곳곳에 작은 그림을 되풀이해 보여 준다.
## 범위가 사라지면 같이 사라진다.

const LOOK := {"fire": "f_fire", "ice": "f_ice", "wood": "f_wood", "poison": "f_poison", "holy": "f_holy", "heal": "f_heal", "void": "f_void", "music": "f_music"}
## 그림 하나가 차지하는 간격(맵 단위)
const GAP := {"fire": 34.0, "ice": 40.0, "wood": 34.0, "poison": 36.0, "holy": 40.0, "heal": 40.0, "void": 38.0, "music": 44.0}

var zone: Node2D
## 범위 노드 없이 잠깐 흩뿌릴 때: 남은 초와 넓이, 따라갈 유닛
var _left := 0.0
var _wide := 0.0
var _host = null
var _tex: Texture2D
var _info: Dictionary
## [자리, 모양, 시작 때] 를 위에서 아래 차례로
var _spots: Array = []
var _t := 0.0


static func put(z: AreaZone, style: String) -> bool:
	if not PixelFx.enabled():
		return false
	if PixelSkill.zone(z):
		return true
	var fam := PixelFx.family(style, z.ctx.caster)
	var on := PixelFx.layer(z.get_tree(), fam == "wood")
	if on == null or not LOOK.has(fam) or PixelFx.sheet(LOOK[fam]).is_empty():
		return false
	PixelZone.ground(z, style)
	var f := PixelField.new()
	f.zone = z
	var s := PixelFx.sheet(LOOK[fam])
	f._tex = s[0]
	f._info = s[1]
	var r: float = z.effect.radius
	var gap: float = GAP[fam]
	var n := clampi(int(PI * r * r / (gap * gap * 1.35)), 4, 70)
	var turn := randf() * TAU
	for i in n:
		var a := i * 2.39996 + turn
		var d := sqrt((i + 0.6) / n) * maxf(4.0, r - 14.0)
		f._spots.append([(Vector2.from_angle(a) * d).snapped(PixelMap.dots()), i % int(f._info.kinds), randf()])
	f._spots.sort_custom(func(p, q): return p[0].y < q[0].y)
	PixelShot.premult(f)
	f.position = z.global_position
	on.add_child(f)
	return true


## 유닛 둘레(또는 부채꼴 half 안)에 secs 초 동안 흩뿌린다
static func scatter(tree: SceneTree, id: String, host: Node2D, radius: float, secs: float, a := 0.0, half := PI, follow := true) -> void:
	var on := PixelFx.layer(tree, true)
	var s := PixelFx.sheet(id)
	if on == null or s.is_empty():
		return
	var f := PixelField.new()
	f._tex = s[0]
	f._info = s[1]
	f._left = secs
	f._wide = radius
	f._host = host if follow else null
	var n := clampi(int(half * radius * radius / 9500.0), 7, 30)
	for i in n:
		var b := a + (fmod(i * 0.61803 + 0.3, 1.0) * 2.0 - 1.0) * half
		var d := sqrt((i + 1.0) / n) * maxf(20.0, radius - 24.0)
		f._spots.append([(Vector2.from_angle(b) * d).snapped(PixelMap.dots()), i % int(f._info.kinds), randf()])
	f._spots.sort_custom(func(p, q): return p[0].y < q[0].y)
	PixelShot.premult(f)
	f.position = host.global_position
	on.add_child(f)


func _process(delta: float) -> void:
	if _wide > 0.0:
		_left -= delta
		if _left <= 0.0:
			queue_free()
			return
		if _host != null and is_instance_valid(_host):
			position = _host.global_position
	elif not is_instance_valid(zone) or zone.is_queued_for_deletion():
		queue_free()
		return
	else:
		position = zone.global_position
	_t += delta
	queue_redraw()


func _draw() -> void:
	if _wide <= 0.0 and not is_instance_valid(zone):
		return
	var per := int(_info.per)
	# 처음에는 가운데부터 번지고, 끝날 때는 하나씩 사라진다
	var left := clampf((_left if _wide > 0.0 else zone._life_left) / 0.45, 0.0, 1.0)
	var out: float = _wide if _wide > 0.0 else maxf(1.0, zone.effect.radius)
	var dots := PixelMap.dots()
	for s in _spots:
		if s[2] > left or s[0].length() / out > _t * 6.0:
			continue
		var i: int = int(s[1]) * per + int(_t * float(_info.fps) + s[2] * per) % per
		var f: Array = _info.frames[i]
		draw_set_transform(s[0], 0.0, dots)
		draw_texture_rect_region(_tex, Rect2(f[4], f[5], f[2], f[3]), Rect2(f[0], f[1], f[2], f[3]))
	draw_set_transform(Vector2.ZERO)
