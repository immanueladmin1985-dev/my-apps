class_name HarpoonEffect
extends SkillEffect
## 사슬 달린 작살을 직선으로 던진다. 처음 맞은 적에게 하위 효과(끌어당기기 등)를 실행한다.
## grapple 이면 적 대신 벽·기둥에 꽂혔을 때 시전자가 사슬을 당겨 그 자리까지 날아가고, 도착하면 wall_effects 를 시전자에게 실행한다.

@export var speed: float = 1500.0
## 0 이면 스킬 사거리
@export var max_range: float = 0.0
@export var width: float = 40.0
@export var effects: Array[Resource] = []
@export var grapple: bool = false
@export var grapple_speed: float = 1500.0
@export var wall_effects: Array[Resource] = []


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid():
		return
	var p := HarpoonProjectile.new()
	var dist := max_range if max_range > 0.0 else ctx.skill.cast_range
	var list := effects
	var caster = ctx.caster
	p.setup_line(caster, ctx.direction, speed, dist, width, false, func(u):
		SkillFx.line(caster, caster.global_position, u.global_position, 14.0, SkillFx.style_of(ctx.skill))
		SkillEffect.apply_list(list, ctx.with_target(u)))
	if grapple and not Net.is_client():
		var spd := grapple_speed
		var ends := wall_effects
		p.on_wall = func(at: Vector2, _dir: Vector2):
			if not is_instance_valid(caster) or caster.is_dead or not caster.can_move():
				return
			var to: Vector2 = at - caster.global_position
			var d: float = to.length() - caster.radius - 6.0
			if d < 40.0:
				return
			SkillFx.burst(caster, at, 40.0, "impact")
			caster.start_dash(to.normalized(), d, spd, 0.0, Callable(), func():
				if is_instance_valid(caster) and not caster.is_dead:
					SkillEffect.apply_list(ends, ctx.with_target(caster)))
	p.color = Color(0.75, 0.85, 0.9)
	p.style = SkillFx.style_of(ctx.skill)
	Targeting.effects_parent(caster).add_child(p)
	p.global_position = caster.global_position
