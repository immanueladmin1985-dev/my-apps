class_name LeapEffect
extends SkillEffect
## 도약 (거신의 거인의 도약): duration 초 동안 벽을 넘어 지정한 곳(ctx.point)으로 뛰어올랐다가 내려앉는다.
## 내려앉으면 반지름 안의 적마다 land_effects 를 실행한다 (ctx.point 는 내려앉은 자리 → 밖으로 밀쳐내기).
## 반지름은 radius + 게이지 단계(성장) × radius_per_stack.
## 참가자 화면에서는 몸이 뜨는 모습과 내려앉는 자리 표시만 그린다 (위치는 방장이 보낸다).

@export var duration: float = 0.6
@export var height: float = 140.0
@export var radius: float = 220.0
@export var radius_per_stack: float = 0.0
@export var land_effects: Array[Resource] = []
@export var style: String = "earth"


func land_radius(caster) -> float:
	var n := 0
	if caster is Hero and caster.has_gauge():
		n = caster.gauge_stacks()
	return radius + radius_per_stack * n


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid():
		return
	var c = ctx.caster
	var to: Vector2 = ctx.point
	if not Net.is_client():
		var nav: NavigationAgent2D = c.get("nav")
		if nav != null and NavigationServer2D.map_get_iteration_id(nav.get_navigation_map()) > 0:
			var q := NavigationServer2D.map_get_closest_point(nav.get_navigation_map(), to)
			if q.distance_to(to) < 300.0:
				to = q
		c.cast_lock_left = maxf(c.cast_lock_left, duration)
		c.dash_count += 1
		c.attack.cancel_windup()
		c.nav_goal = null
	var r := LeapRunner.new()
	r.setup(self, ctx, c.global_position, to)
	Targeting.effects_parent(c).add_child(r)
	r.global_position = to


func land(ctx: SkillContext, at: Vector2) -> void:
	if not ctx.caster_valid():
		return
	var r := land_radius(ctx.caster)
	PixelSkill.now = String(ctx.skill.id) if ctx.skill != null else ""
	SkillFx.burst(ctx.caster, at, r, style)
	PixelSkill.now = ""
	if Net.is_client():
		return
	for u in Targeting.in_radius(ctx.caster.get_tree(), at, r, ctx.team(), Enums.TargetTeam.ENEMY, true):
		var c := ctx.with_target(u)
		c.point = at
		SkillEffect.apply_list(land_effects, c)


## 뛰어오르는 동안 시전자를 옮기고, 내려앉을 자리에 줄어드는 고리를 그린다.
class LeapRunner extends Node2D:
	var effect: LeapEffect
	var ctx: SkillContext
	var from := Vector2.ZERO
	var to := Vector2.ZERO
	var t := 0.0
	var ring := 200.0
	var _dotted := false

	func setup(e: LeapEffect, c: SkillContext, a: Vector2, b: Vector2) -> void:
		effect = e
		ctx = c
		from = a
		to = b
		ring = e.land_radius(c.caster)
		z_index = 1
		_dotted = PixelZone.landing(c.caster, b, ring, e.style, self)

	func _physics_process(delta: float) -> void:
		if not ctx.caster_valid():
			queue_free()
			return
		var c = ctx.caster
		t = minf(1.0, t + delta / maxf(0.05, effect.duration))
		if not Net.is_client():
			if c.is_dead:
				_lift(c, 0.0)
				queue_free()
				return
			c.global_position = from.lerp(to, t)
			c.velocity = Vector2.ZERO
		_lift(c, sin(t * PI) * effect.height)
		queue_redraw()
		if t >= 1.0:
			_lift(c, 0.0)
			effect.land(ctx, c.global_position if not Net.is_client() else to)
			queue_free()

	func _lift(c, h: float) -> void:
		var v = c.get_node_or_null("Visual")
		if v != null:
			v.position.y = -h

	func _draw() -> void:
		if _dotted:
			return
		var col := SkillFx.colors(effect.style)
		var k := 1.0 - t
		draw_circle(Vector2.ZERO, ring, Color(col.c, 0.18))
		draw_arc(Vector2.ZERO, ring, 0, TAU, 48, Color(col.b, 0.8), 4.0)
		draw_arc(Vector2.ZERO, ring * maxf(0.05, k), 0, TAU, 40, Color(col.a, 0.9), 3.0)
