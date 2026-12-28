class_name Vfx
extends Node2D
## 임시 이펙트(원, 직선)가 잠깐 보였다가 사라진다. 실제 이펙트 에셋이 생기면 이 부분만 바꾼다.

var kind := "circle"
var radius := 50.0
var from := Vector2.ZERO
var to := Vector2.ZERO
var width := 20.0
var color := Color.WHITE
var life := 0.3
var _age := 0.0
var turn := 0.0


static func circle(parent_of: Node, pos: Vector2, r: float, c: Color, time := 0.3) -> void:
	var v := Vfx.new()
	v.kind = "circle"
	v.radius = r
	v.color = c
	v.life = time
	Targeting.effects_parent(parent_of).add_child(v)
	v.global_position = pos


## 바깥으로 퍼지는 고리 (레벨업·처치)
static func ring(parent_of: Node, pos: Vector2, r: float, c: Color, time := 0.5) -> void:
	var v := Vfx.new()
	v.kind = "ring"
	v.radius = r
	v.color = c
	v.life = time
	Targeting.effects_parent(parent_of).add_child(v)
	v.global_position = pos


## 짧게 튀는 불꽃 (타격)
static func spark(parent_of: Node, pos: Vector2, c: Color, size := 14.0) -> void:
	var v := Vfx.new()
	v.kind = "spark"
	v.radius = size
	v.color = c
	v.life = 0.18
	v.turn = randf() * TAU
	if not PixelDraw.on():
		v.rotation = v.turn
	Targeting.effects_parent(parent_of).add_child(v)
	v.global_position = pos


static func line(parent_of: Node, a: Vector2, b: Vector2, w: float, c: Color, time := 0.3) -> void:
	var v := Vfx.new()
	v.kind = "line"
	v.from = Vector2.ZERO
	v.to = b - a
	v.width = w
	v.color = c
	v.life = time
	Targeting.effects_parent(parent_of).add_child(v)
	v.global_position = a


func _process(delta: float) -> void:
	_age += delta
	if _age >= life:
		queue_free()
	queue_redraw()


## 도트로: 고리는 굵은 점 고리로, 불꽃은 튀는 점 부스러기로
func _draw_dots(t: float) -> bool:
	if not PixelDraw.on() or not (kind == "ring" or kind == "spark"):
		return false
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var c := PixelDraw.step(Color(color, minf(1.0, color.a * 1.6 * (1.0 - t))), 5.0)
	if kind == "ring":
		var r := radius * (0.3 + 0.9 * (1.0 - (1.0 - t) * (1.0 - t)))
		var feet := Vector2(0, 18.0)
		PixelDraw.ground(self, feet, r, 1 + ceili(4.0 * (1.0 - t)), c)
		PixelDraw.ground(self, feet, r * 0.78, 1, Color(c.lightened(0.5), c.a * 0.7))
		var dot := PixelMap.dots()
		for i in 10:
			var d := Vector2.from_angle(TAU * i / 10.0 + 0.3)
			PixelDraw.dotted(self, feet + d * r * 1.05 - Vector2(0, (20.0 + 14.0 * (i % 3)) * t), 2 if t < 0.6 else 1, dot, c.lightened(0.6))
		return true
	var dot2 := Vector2(PixelHero.DOT, PixelHero.DOT)
	var mid := Vector2(0, -12.0 / View.tilt)  # 발이 아니라 몸에서 튄다
	var bright := Color(1, 1, 1, minf(1.0, c.a * 1.3))
	if t < 0.5:
		for j in 4:
			for d3 in [Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1)]:
				PixelDraw.dotted(self, mid + d3 * radius * (0.12 + 0.24 * j), 3 - mini(j, 2), dot2, bright if j < 2 else c)
		PixelDraw.dotted(self, mid, 4, dot2, bright)
	for i in 6:
		var d2 := Vector2.from_angle(turn + TAU * i / 6.0)
		for j in 3:
			PixelDraw.dotted(self, mid + d2 * radius * (0.45 + 1.1 * t - j * 0.2), 3 - j, dot2, c if j > 0 else bright)
	return true


func _draw() -> void:
	var t := clampf(_age / life, 0.0, 1.0)
	if _draw_dots(t):
		return
	var c := Color(color, color.a * (1.0 - t))
	if kind == "circle":
		draw_circle(Vector2.ZERO, radius * (0.7 + 0.3 * t), c)
		draw_arc(Vector2.ZERO, radius, 0, TAU, 48, Color(color, 1.0 - t), 3.0)
	elif kind == "ring":
		draw_arc(Vector2.ZERO, radius * (0.3 + 0.9 * t), 0, TAU, 48, Color(color, 1.0 - t), 4.0 * (1.0 - t) + 1.0)
	elif kind == "spark":
		for i in 6:
			var d := Vector2.from_angle(TAU * i / 6.0)
			draw_line(d * radius * t * 0.6, d * radius * (0.4 + t), Color(color, 1.0 - t), 2.5)
	else:
		draw_line(from, to, c, width)
