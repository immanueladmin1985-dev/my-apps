class_name ChainEffect
extends SkillEffect
## 대상 주변(radius)에서 가장 가까운 다른 적 하나에게 하위 효과를 실행한다.
## 하위 효과의 ctx.point 는 바로 앞 대상의 위치다 (서로 끌어당기기 등).
## bounces 가 2 이상이면 그 적에게서 다시 가장 가까운, 아직 맞지 않은 적에게 튕겨 간다 (음표 화살).

@export var radius: float = 350.0
@export var effects: Array[Resource] = []
@export var bounces: int = 1


func apply(ctx: SkillContext) -> void:
	var first = ctx.target_unit
	if first == null or not is_instance_valid(first) or not ctx.caster_valid():
		return
	var hit := {first: true}
	var cur = first
	for i in maxi(1, bounces):
		var best = null
		var best_d := radius
		for u in Targeting.in_radius(ctx.caster.get_tree(), cur.global_position, radius, ctx.team(), Enums.TargetTeam.ENEMY):
			if hit.has(u):
				continue
			var d: float = u.global_position.distance_to(cur.global_position)
			if d < best_d:
				best_d = d
				best = u
		if best == null:
			return
		hit[best] = true
		var c := ctx.with_target(best)
		c.point = cur.global_position
		SkillFx.line(ctx.caster, cur.global_position, best.global_position, 18.0, SkillFx.style_of(ctx.skill))
		PixelSkill.chain(ctx, best)
		SkillEffect.apply_list(effects, c)
		cur = best
