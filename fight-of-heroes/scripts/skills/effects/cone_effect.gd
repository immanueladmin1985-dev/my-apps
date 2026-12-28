class_name ConeEffect
extends SkillEffect
## 부채꼴 범위: 시전자 앞 angle 도, radius 거리 안의 유닛마다 하위 효과를 실행한다 (음유시인의 불협화음).
## 참가자 화면에서는 부채꼴 그림만 그린다.

@export var radius: float = 400.0
## 부채꼴 전체 각도 (도)
@export var angle: float = 70.0
@export var affects: Enums.TargetTeam = Enums.TargetTeam.ENEMY
@export var effects: Array[Resource] = []
@export var color: Color = Color(0.8, 0.5, 1.0, 0.45)


## u 가 origin 에서 dir 방향 부채꼴 안에 있는지
static func inside(origin: Vector2, dir: Vector2, radius_: float, angle_deg: float, u) -> bool:
	var d: Vector2 = u.global_position - origin
	if d.length() > radius_ + u.radius:
		return false
	if d.length() <= u.radius:
		return true
	return absf(dir.angle_to(d)) <= deg_to_rad(angle_deg) * 0.5 + asin(clampf(u.radius / d.length(), 0.0, 1.0))


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid():
		return
	var origin: Vector2 = ctx.caster.global_position
	var dir := ctx.direction.normalized() if ctx.direction.length() > 0.01 else Vector2.RIGHT
	if not PixelSkill.cone(ctx, origin, dir, radius, angle):
		var fx := ConeFx.new()
		fx.setup(radius, angle, color, SkillFx.style_of(ctx.skill))
		Targeting.effects_parent(ctx.caster).add_child(fx)
		fx.global_position = origin
		fx.rotation = dir.angle()
	if Net.is_client():
		return
	for u in Targeting.in_radius(ctx.caster.get_tree(), origin, radius, ctx.team(), affects, true):
		if u != ctx.caster and inside(origin, dir, radius, angle, u):
			SkillEffect.apply_list(effects, ctx.with_target(u))


## 퍼져 나가며 사라지는 부채꼴 그림 (음파 무늬)
class ConeFx extends Node2D:
	var radius := 400.0
	var angle := 70.0
	var color := Color.WHITE
	var style := "music"
	var age := 0.0
	const LIFE := 0.45

	func setup(r: float, a: float, c: Color, s: String) -> void:
		radius = r
		angle = a
		color = c
		style = s
		z_index = 1

	func _process(delta: float) -> void:
		age += delta
		if age >= LIFE:
			queue_free()
			return
		queue_redraw()

	func _draw() -> void:
		var t := age / LIFE
		var half := deg_to_rad(angle) * 0.5
		var fade := 1.0 - t
		var pts := PackedVector2Array([Vector2.ZERO])
		for i in 17:
			pts.append(Vector2.from_angle(-half + 2.0 * half * i / 16.0) * radius)
		draw_colored_polygon(pts, Color(color, color.a * 0.5 * fade))
		var c := SkillFx.colors(style)
		# 퍼져 나가는 음파 세 줄
		for k in 3:
			var rr := radius * fposmod(t * 1.4 + k / 3.0, 1.0)
			draw_arc(Vector2.ZERO, rr, -half, half, 20, Color(c.a, 0.85 * fade), 4.0)
		draw_arc(Vector2.ZERO, radius, -half, half, 24, Color(c.b, fade), 3.0)
