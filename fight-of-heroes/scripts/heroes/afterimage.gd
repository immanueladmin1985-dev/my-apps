class_name Afterimage
extends Node2D
## 잔상 (시간술사): seconds 초 전에 영웅이 있던 자리에 흐릿한 모습을 그리고, 거기까지 지나온 길을 옅게 잇는다.
## 되감기로 돌아갈 곳을 보여 준다. 같은 팀(관전이면 모두)에게만 보인다.

var hero = null
var seconds := 3.0


func _ready() -> void:
	top_level = true


func _process(_delta: float) -> void:
	global_position = Vector2.ZERO
	queue_redraw()


func _shown() -> bool:
	if hero == null or not is_instance_valid(hero) or hero.is_dead or hero.history.size() < 3:
		return false
	var fog := FogOfWar.current
	return fog == null or fog.viewer_team < 0 or fog.viewer_team == hero.team


func _draw() -> void:
	if not _shown():
		return
	var p = RewindEffect.past_state(hero, seconds)
	if p == null or p.pos.distance_to(hero.global_position) < 24.0:
		return
	if PixelDraw.on() and PixelHero.has_art(hero.data.id):
		_draw_dots(p.pos, p.t)
		return
	var c := SkillFx.colors("time")
	# 지나온 길: 오래된 쪽일수록 옅게
	var pts: Array = []
	for e in hero.history:
		if e.t >= p.t:
			pts.append(e.pos)
	pts.append(hero.global_position)
	for i in range(1, pts.size()):
		var k := float(i) / pts.size()
		draw_line(pts[i - 1], pts[i], Color(c.b, 0.12 + 0.25 * k), 3.0)
	var r: float = hero.radius
	var pulse := 0.85 + 0.15 * sin(Time.get_ticks_msec() / 220.0)
	var tex := Art.texture("heroes", hero.data.id)
	if tex != null:
		var h := r * 5.2
		var w := h * tex.get_width() / maxf(1.0, tex.get_height())
		draw_texture_rect(tex, Rect2(p.pos - Vector2(w * 0.5, h * 0.78), Vector2(w, h)), false, Color(0.6, 0.95, 1.0, 0.32 * pulse))
	else:
		draw_circle(p.pos, r * 1.25, Color(c.b, 0.22 * pulse))
		draw_arc(p.pos, r * 1.25, 0, TAU, 28, Color(c.a, 0.55 * pulse), 2.0)
		draw_string(AttackIcon.FONT, p.pos + Vector2(-10, 8), hero.data.glyph, HORIZONTAL_ALIGNMENT_LEFT, -1, 22, Color(c.a, 0.6 * pulse))
	# 바닥 고리 (모래시계 무늬 대신 시계 눈금 4개)
	draw_arc(p.pos, r * 1.6, 0, TAU, 32, Color(c.a, 0.4 * pulse), 2.0)
	for i in 4:
		var d := Vector2.from_angle(TAU * i / 4.0 + Time.get_ticks_msec() / 2000.0)
		draw_line(p.pos + d * r * 1.35, p.pos + d * r * 1.85, Color(c.a, 0.6 * pulse), 2.0)


## 도트로: 지나온 길은 점 발자국으로, 돌아갈 자리는 시계 고리와 푸른 도트 모습으로
func _draw_dots(at: Vector2, since: float) -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var c := SkillFx.colors("time")
	var dot := PixelMap.dots()
	var foot := Vector2(0, hero.radius * 0.95 / View.tilt)
	var pulse := 0.8 + 0.2 * roundf(0.5 + 0.5 * sin(Unit.now() * 4.5))
	var last := at
	var walked := 0.0
	var pts: Array = hero.history.filter(func(e): return e.t >= since).map(func(e): return e.pos)
	pts.append(hero.global_position)
	var n := 0
	for q in pts:
		walked += last.distance_to(q)
		last = q
		if walked >= 16.0 and q.distance_to(at) > hero.radius * 1.5 and q.distance_to(hero.global_position) > hero.radius:
			walked = 0.0
			n += 1
			PixelDraw.dotted(self, q + foot, 3 if (n + int(Unit.now() * 8.0)) % 4 == 0 else 2, dot, Color(c.b, 0.75))
	var r: float = hero.radius * 1.45
	PixelDraw.ground(self, at + foot, r, 1, Color(c.a, 0.8 * pulse))
	PixelDraw.ground(self, at + foot, r * 0.8, 0, Color(c.b, 0.2 * pulse))
	for i in 12:
		var d := Vector2.from_angle(TAU * i / 12.0)
		PixelDraw.dotted(self, at + foot + d * r, 3 if i % 3 == 0 else 1, dot, Color(c.a.lightened(0.4), 0.9 * pulse))
	# 시곗바늘은 돌아가는 쪽으로 돈다
	var hand := Vector2.from_angle(-Unit.now() * 2.0)
	for j in 6:
		PixelDraw.dotted(self, at + foot + hand * r * 0.13 * j, 1, dot, Color(c.a.lightened(0.4), 0.9 * pulse))
	var s := PixelPortrait.sheet(hero.data.id)
	var a: Array = s[1].anims["idle"]
	var i2 := int(a[0]) + int(Unit.now() / float(a[2])) % int(a[1])
	var cols := int(s[1].cols)
	var size := Vector2(s[1].cell[0], s[1].cell[1])
	var flip: bool = hero.get_node("Visual").pixel != null and hero.get_node("Visual").pixel._flip
	draw_set_transform(((at + foot) / dot).round() * dot, 0.0, Vector2(-dot.x if flip else dot.x, dot.y))
	draw_texture_rect_region(s[0], Rect2(-Vector2(s[1].root[0], s[1].root[1]), size), Rect2(Vector2(i2 % cols, i2 / cols) * size, size), Color(0.45, 0.9, 1.0, 0.5 * pulse))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
