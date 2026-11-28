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
