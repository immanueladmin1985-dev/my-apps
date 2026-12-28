class_name PixelMarks
extends Node2D
## 영웅과 몬스터의 발밑 고리, 그림자, 기절 별, 냉기 조각을 도트로 그린다.
## 하나는 몸 뒤(low), 하나는 몸 앞에 놓인다. 언제 무엇을 보일지는 UnitVisual 이 정한다.

const D := Vector2(PixelHero.DOT, PixelHero.DOT)

var visual: UnitVisual
var low := false
var alpha := 1.0


static func attach(v: UnitVisual) -> Array:
	var out := []
	for l in [true, false]:
		var m := PixelMarks.new()
		m.visual = v
		m.low = l
		m.show_behind_parent = l
		m.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		v.add_child(m)
		out.append(m)
	return out


func put(a: float) -> void:
	alpha = a
	visible = true
	queue_redraw()


func _flat(r: float, th: int, c: Color, at: Vector2) -> void:
	var rx := roundi(r / PixelHero.DOT)
	PixelDraw.place(self, PixelDraw.ellipse(rx, maxi(2, roundi(rx * 0.42)), th), at, D, PixelDraw.step(c, 10.0))


func _draw() -> void:
	var u = visual.unit
	if u == null or not is_instance_valid(u):
		return
	var r: float = u.radius
	if low:
		var feet := Vector2(0, r * 0.75)
		_flat(r * 1.15, 0, Color(0, 0, 0, 0.3 * alpha), feet + Vector2(r * 0.1, 0))
		_flat(r * 0.8, 0, Color(0, 0, 0, 0.3 * alpha), feet + Vector2(r * 0.05, 0))
		if u.status.is_slowed() and not u.is_dead:
			_flat(r * 1.25 - 5.0, 1, Color(0.55, 0.88, 1.0, 0.9 * alpha), feet)
		if u.team != Enums.Team.NEUTRAL:
			_flat(r * 1.25 + 2.0, 2, Color(Enums.team_color(u.team), 0.95 * alpha), feet)
		if visual.is_player:
			_flat(r * 1.25 + 8.0, 2, Color(1, 0.95, 0.4, 0.95 * alpha), feet)
		_song(r, feet)
		return
	if u.is_dead:
		return
	var head := Vector2(0, visual._head_y - 30.0)
	if u.status.is_stunned():
		var t := Unit.now()
		for i in 3:
			var a := t * 4.0 + i * TAU / 3.0
			PixelDraw.place(self, PixelDraw.mark("star"), head + Vector2(cos(a) * 17.0, sin(a) * 5.0), D, Color.WHITE if sin(a) > -0.3 else Color(0.72, 0.68, 0.8))
	var n := int(u.stack("frost"))
	for i in n:
		PixelDraw.place(self, PixelDraw.mark("frost"), head + Vector2((i - (n - 1) * 0.5) * 12.0, -3.0), D)


## 음유시인의 박자 고리와, 둘레를 돕는 스킬의 범위
func _song(r: float, feet: Vector2) -> void:
	var u = visual.unit
	if u.is_dead:
		return
	if Beat.has_beat(u):
		var p := Beat.pulse(u)
		var c := SkillFx.colors("music")
		_flat(r * (1.15 + 0.35 * p), 1 + roundi(p), Color(c.b, (0.25 + 0.6 * p) * alpha), feet)
		if visual._perfect > 0.0:
			_flat(r * (1.6 + 1.2 * (1.0 - visual._perfect)), 2, Color(c.a, visual._perfect * alpha), feet)
	for e in u.status.active.values():
		if e.data.aura_radius <= 0.0:
			continue
		var rx := roundi(e.data.aura_radius / maxf(0.01, visual.scale.x) / PixelHero.DOT)
		PixelDraw.place(self, PixelDraw.dashes(rx, roundi(rx * View.tilt), 12, 7 - int(Unit.now() * 6.0) % 8), Vector2.ZERO, D, Color(e.data.color, 0.45 * alpha))
