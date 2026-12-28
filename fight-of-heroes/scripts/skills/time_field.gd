class_name TimeField
extends Node2D
## 정지 지대 (TimeFieldEffect 가 만든다). 시계 모양 장판. 안의 적은 느려지고, 적의 투사체도 느리게 날아간다.
## 와이파이 대전 참가자 화면에서는 그림과 투사체 느려짐만 (상태는 방장이 건다).

var effect: TimeFieldEffect
var ctx: SkillContext
var team := 0
var radius := 220.0
var life := 2.5
var _age := 0.0
var _tick_left := 0.0
var _dotted := false


func setup(e: TimeFieldEffect, c: SkillContext, seconds: float) -> void:
	effect = e
	ctx = c
	team = c.team()
	radius = e.radius
	life = seconds
	add_to_group("time_fields")


## 투사체 p 가 지금 날아갈 속도 배율 (적 팀의 정지 지대 안이면 느려진다)
static func factor_for(p: Node2D) -> float:
	var k := 1.0
	for f in p.get_tree().get_nodes_in_group("time_fields"):
		if f.team != p.team and f.global_position.distance_to(p.global_position) <= f.radius:
			k = minf(k, f.effect.projectile_mult)
	return k


func _process(_delta: float) -> void:
	if _dotted or not PixelFx.enabled():
		return
	for fx in PixelFx.both(get_tree(), "clock144", global_position, radius / PixelHero.DOT / 144.0):
		fx._follow = self
		fx.keep(maxf(0.1, life - _age - 0.15))
		_dotted = true


func _physics_process(delta: float) -> void:
	_age += delta
	if _age >= life:
		queue_free()
		return
	queue_redraw()
	if Net.is_client() or not ctx.caster_valid():
		return
	_tick_left -= delta
	if _tick_left <= 0.0:
		_tick_left += effect.tick_interval
		for u in Targeting.in_radius(get_tree(), global_position, radius, team, Enums.TargetTeam.ENEMY, true):
			SkillEffect.apply_list(effect.effects, ctx.with_target(u))


func _draw() -> void:
	if PixelFx.enabled():
		return
	var fade := clampf((life - _age) / 0.3, 0.0, 1.0) * clampf(_age / 0.15, 0.0, 1.0)
	var c := SkillFx.colors("time")
	SkillFx.draw_ground(self, radius, "time", 0.6 * fade, _age)
	draw_circle(Vector2.ZERO, radius, Color(c.c, 0.18 * fade))
	draw_arc(Vector2.ZERO, radius, 0, TAU, 64, Color(c.a, 0.85 * fade), 4.0)
	draw_arc(Vector2.ZERO, radius * 0.86, 0, TAU, 56, Color(c.b, 0.5 * fade), 2.0)
	# 시계 눈금 12개
	for i in 12:
		var a := TAU * i / 12.0
		var d := Vector2.from_angle(a)
		var inner := radius * (0.74 if i % 3 == 0 else 0.8)
		draw_line(d * inner, d * radius * 0.86, Color(c.a, 0.8 * fade), 4.0 if i % 3 == 0 else 2.0)
	# 아주 느리게 도는 시곗바늘 두 개 (남은 시간만큼 거꾸로 돈다)
	var left := 1.0 - _age / maxf(0.01, life)
	var big := -PI / 2.0 + TAU * left
	var small := -PI / 2.0 + TAU * left / 12.0 + 1.2
	draw_line(Vector2.ZERO, Vector2.from_angle(big) * radius * 0.7, Color(c.a, 0.9 * fade), 5.0)
	draw_line(Vector2.ZERO, Vector2.from_angle(small) * radius * 0.45, Color(c.b, 0.9 * fade), 7.0)
	draw_circle(Vector2.ZERO, 9.0, Color(c.a, fade))
	# 남은 시간 고리
	draw_arc(Vector2.ZERO, radius + 8.0, -PI / 2.0, -PI / 2.0 + TAU * left, 64, Color(c.b, 0.7 * fade), 3.0)
