class_name Anchor
extends Node2D
## 닻 (AnchorEffect 가 내린다). 묶인 적이 둘레 밖으로 나가면 닻 쪽으로 끌어오고 yank_effects 를 건다.
## 참가자 화면: 닻과 둘레, 둘레 근처 적에게 이어진 사슬만 그린다.

var effect: AnchorEffect
var ctx: SkillContext
var team := 0
var radius := 300.0
var life := 3.0
## 묶인 적 (방장만)
var bound: Array = []
## 시험용: 끌어온 횟수
var yanks := 0
var _age := 0.0


func setup(e: AnchorEffect, c: SkillContext, seconds: float) -> void:
	effect = e
	ctx = c
	team = c.team()
	radius = e.radius
	life = seconds
	add_to_group("anchors")


func _physics_process(delta: float) -> void:
	_age += delta
	if _age >= life:
		queue_free()
		return
	queue_redraw()
	if Net.is_client():
		return
	for u in bound.duplicate():
		if not is_instance_valid(u) or u.is_dead:
			bound.erase(u)
			continue
		var off: Vector2 = u.global_position - global_position
		if off.length() <= radius + u.radius:
			continue
		# 둘레 밖으로 나갔다: 닻 쪽으로 홱 끌어온다.
		bound.erase(u)
		yanks += 1
		var pull: float = off.length() - radius * (1.0 - effect.yank_depth)
		u.start_dash(-off.normalized(), maxf(0.0, pull), effect.yank_speed, 0.0, Callable(), Callable())
		SkillFx.line(self, global_position, u.global_position, 18.0, SkillFx.style_of(ctx.skill))
		if ctx.caster_valid():
			SkillEffect.apply_list(effect.yank_effects, ctx.with_target(u))
	if bound.is_empty() and _age > 0.2 and life - _age > 0.4:
		life = _age + 0.4  # 묶인 적이 없으면 곧 사라진다


func _draw() -> void:
	var fade := clampf((life - _age) / 0.3, 0.0, 1.0)
	var c := SkillFx.colors("tide")
	draw_circle(Vector2.ZERO, radius, Color(c.c, 0.12 * fade))
	# 점선 둘레
	var n := 40
	for i in n:
		if i % 2 == 0:
			draw_arc(Vector2.ZERO, radius, TAU * i / n, TAU * (i + 1) / n, 4, Color(c.a, 0.8 * fade), 4.0)
	# 사슬
	var list: Array = bound
	if Net.is_client():
		list = Targeting.in_radius(get_tree(), global_position, radius * 1.3, team, Enums.TargetTeam.ENEMY, true)
	for u in list:
		if is_instance_valid(u) and not u.is_dead:
			var to: Vector2 = to_local(u.global_position)
			var tight := clampf(to.length() / radius, 0.0, 1.0)
			draw_line(Vector2.ZERO, to, Color(0.1, 0.12, 0.15, 0.6 * fade), 6.0)
			draw_line(Vector2.ZERO, to, Color(c.a.lerp(Color(1, 0.4, 0.3), tight * tight), 0.9 * fade), 3.0)
	# 닻 모양
	var col := Color(0.75, 0.8, 0.88, fade)
	var dark := Color(0.1, 0.1, 0.12, fade)
	draw_line(Vector2(0, -30), Vector2(0, 26), dark, 9.0)
	draw_line(Vector2(0, -30), Vector2(0, 26), col, 5.0)
	draw_line(Vector2(-16, -18), Vector2(16, -18), col, 5.0)
	draw_arc(Vector2(0, 6), 22.0, 0.15, PI - 0.15, 16, dark, 9.0)
	draw_arc(Vector2(0, 6), 22.0, 0.15, PI - 0.15, 16, col, 5.0)
	draw_circle(Vector2(0, -36), 7.0, dark)
	draw_circle(Vector2(0, -36), 4.5, col)
