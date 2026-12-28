class_name SectorZone
extends Node2D
## 부채꼴 위험 지역 예고와 발동 (SectorZoneEffect). 도는 광선이면 다 돌 때까지 "telegraphs" 그룹에 남아 AI 가 피한다.

var effect: SectorZoneEffect
var ctx: SkillContext
## 지금 가운데 방향(라디안)
var angle := 0.0
var _start := 0.0
var _left := 0.0
var _total := 0.0
var _sweep_left := 0.0
var _fired := false
var _hit_at: Dictionary = {}
var _t := 0.0
var _dotted := false


func setup(e: SectorZoneEffect, c: SkillContext) -> void:
	effect = e
	ctx = c
	_start = c.direction.angle() if c.direction.length() > 0.01 else 0.0
	angle = _start
	_left = e.delay
	_total = maxf(0.01, e.delay)
	_sweep_left = e.sweep_time


func _ready() -> void:
	add_to_group("telegraphs")


func is_sweep() -> bool:
	return absf(effect.sweep) > 0.1


## 앞으로 지나갈 각도 범위 (x 에서 y 까지, 라디안)
func _coming_range() -> Vector2:
	var half := deg_to_rad(effect.half_angle)
	if not is_sweep():
		return Vector2(angle - half, angle + half)
	var end := _start + deg_to_rad(effect.sweep)
	return Vector2(minf(angle, end) - half, maxf(angle, end) + half)


static func angle_in(a: float, lo: float, hi: float) -> bool:
	if hi - lo >= TAU:
		return true
	return lo + fposmod(a - lo, TAU) <= hi


func _in_ring(unit, margin: float) -> bool:
	var d: float = unit.global_position.distance_to(global_position)
	return d >= effect.inner_radius - unit.radius - margin and d <= effect.outer_radius + unit.radius + margin


func _blocked(unit) -> bool:
	return effect.need_sight and not Targeting.has_line_of_sight(self, global_position, unit.global_position)


func _in_angle(unit, lo: float, hi: float, margin: float) -> bool:
	var d: float = maxf(1.0, unit.global_position.distance_to(global_position))
	var pad := asin(clampf((unit.radius + margin) / d, 0.0, 1.0))
	return angle_in((unit.global_position - global_position).angle(), lo - pad, hi + pad)


## 아직 위험한지 (AI 가 피할 때 쓴다). 도는 광선은 앞으로 지나갈 범위 전체를 위험으로 본다.
func threatens(unit, margin := 0.0) -> bool:
	if not ctx.caster_valid() or not Enums.is_enemy(ctx.team(), unit.team):
		return false
	if _fired and not is_sweep():
		return false
	if not _in_ring(unit, margin) or _blocked(unit):
		return false
	var r := _coming_range()
	return _in_angle(unit, r.x, r.y, margin)


## 빠져나갈 방향: 도는 광선은 안쪽(시전자 발밑)이 안전하면 시전자 쪽으로, 아니면 부채꼴 옆으로.
func escape_dir(unit) -> Vector2:
	var to: Vector2 = unit.global_position - global_position
	if to.length() < 1.0:
		to = Vector2.from_angle(angle + PI * 0.5)
	if is_sweep() and effect.inner_radius > unit.radius * 2.0 and to.length() > effect.inner_radius * 0.5:
		return -to.normalized()
	var side := Vector2.from_angle(angle).orthogonal()
	var s := signf(to.dot(side))
	if s == 0.0:
		s = 1.0
	return (side * s + to.normalized() * 0.3).normalized()


func time_left() -> float:
	return _left


func elapsed() -> float:
	return _total - _left if not _fired else _total + _t


func _physics_process(delta: float) -> void:
	if not ctx.caster_valid() or ctx.caster.is_dead:
		queue_free()
		return
	if _t == 0.0:
		_dotted = PixelZone.watch(self)
	_t += delta
	global_position = ctx.caster.global_position
	queue_redraw()
	if not _fired:
		_left -= delta
		if _left > 0.0:
			return
		_fired = true
		if not is_sweep():
			remove_from_group("telegraphs")
			_hit_all()
			var mid := (effect.inner_radius + effect.outer_radius) * 0.5
			if not PixelZone.gaze(ctx.caster, global_position, angle, deg_to_rad(effect.half_angle), effect.outer_radius, SkillFx.style_of(ctx.skill)):
				SkillFx.burst(ctx.caster, global_position + Vector2.from_angle(angle) * mid, (effect.outer_radius - effect.inner_radius) * 0.5, SkillFx.style_of(ctx.skill))
			queue_free()
		return
	# 도는 광선
	_sweep_left -= delta
	var k := 1.0 - clampf(_sweep_left / maxf(0.01, effect.sweep_time), 0.0, 1.0)
	angle = _start + deg_to_rad(effect.sweep) * k
	_hit_all()
	if _sweep_left <= 0.0:
		queue_free()


func _hit_all() -> void:
	var half := deg_to_rad(effect.half_angle)
	var now := Unit.now()
	for u in Targeting.in_radius(get_tree(), global_position, effect.outer_radius, ctx.team(), effect.affects, true):
		if not _in_ring(u, 0.0) or _blocked(u) or not _in_angle(u, angle - half, angle + half, 0.0):
			continue
		if is_sweep():
			var id: int = u.get_instance_id()
			if now < float(_hit_at.get(id, -99.0)) + effect.hit_interval:
				continue
			_hit_at[id] = now
		SkillEffect.apply_list(effect.effects, ctx.with_target(u))


static func sector_points(center_angle: float, half: float, r0: float, r1: float) -> PackedVector2Array:
	var pts := PackedVector2Array()
	var n := clampi(int(half * 2.0 / 0.08), 4, 90)
	for i in n + 1:
		pts.append(Vector2.from_angle(center_angle - half + half * 2.0 * i / n) * r1)
	for i in n + 1:
		pts.append(Vector2.from_angle(center_angle + half - half * 2.0 * i / n) * maxf(r0, 0.5))
	return pts


func _draw() -> void:
	if _dotted:
		return
	var sc := SkillFx.colors(SkillFx.style_of(ctx.skill))
	var half := deg_to_rad(effect.half_angle)
	var r0 := effect.inner_radius
	var r1 := effect.outer_radius
	if not _fired:
		var t := 1.0 - clampf(_left / _total, 0.0, 1.0)
		if is_sweep():
			# 앞으로 광선이 지나갈 범위를 옅게, 처음 광선 자리는 진하게, 도는 쪽을 화살표로 보여 준다.
			var r := _coming_range()
			draw_colored_polygon(sector_points((r.x + r.y) * 0.5, minf(PI - 0.01, (r.y - r.x) * 0.5), r0, r1), Color(sc.c, 0.10))
			draw_colored_polygon(sector_points(angle, half, r0, r1), Color(sc.b, 0.25 + 0.3 * t))
			var dirv := signf(effect.sweep)
			var a0 := Vector2.from_angle(angle) * r1 * 0.75
			var tip := Vector2.from_angle(angle + dirv * (half + 0.3)) * r1 * 0.75
			draw_line(a0, tip, Color(1, 0.3, 0.25, 0.9), 5.0)
			draw_circle(tip, 8.0, Color(1, 0.3, 0.25, 0.9))
			if r0 > 0.0:
				draw_arc(Vector2.ZERO, r0, 0, TAU, 40, Color(0.5, 1, 0.6, 0.7), 3.0)  # 안쪽은 안전
		else:
			draw_colored_polygon(sector_points(angle, half, r0, r1), Color(sc.c, 0.18))
			draw_colored_polygon(sector_points(angle, half, r0, r0 + (r1 - r0) * maxf(0.02, t)), Color(sc.b, 0.4))
		var edge := sector_points(angle, half, r0, r1)
		edge.append(edge[0])
		draw_polyline(edge, Color(1, 0.25, 0.2, 0.75 + 0.25 * sin(_t * 14.0)), 3.0)
	else:
		# 도는 광선 자체
		draw_colored_polygon(sector_points(angle, half, r0, r1), Color(sc.a, 0.65))
		draw_colored_polygon(sector_points(angle, half * 0.4, r0, r1), Color(1, 1, 1, 0.55))
		if r0 > 0.0:
			draw_arc(Vector2.ZERO, r0, 0, TAU, 40, Color(0.5, 1, 0.6, 0.5), 2.0)
