extends RefCounted
## 받아치기(검성) 반격: CombatManager 가 피해를 막은 뒤 부른다.
## 상태 데이터의 parry_effects 를 막은 유닛(caster)에서 때린 적(target)에게 실행한다.


static func counter(unit, attacker, data: StatusEffectData, rank: int) -> void:
	var ctx := SkillContext.new()
	ctx.caster = unit
	ctx.rank = rank
	ctx.target_unit = attacker
	ctx.point = attacker.global_position
	var to: Vector2 = attacker.global_position - unit.global_position
	ctx.direction = to.normalized() if to.length() > 1.0 else unit.facing
	unit.facing = ctx.direction
	if not PixelFx.enabled():
		SkillFx.line(unit, unit.global_position, attacker.global_position, 26.0, "steel")
		SkillFx.burst(unit, unit.global_position, 60.0, "steel")
	if unit is Hero and unit.controller is PlayerController:
		EventBus.notice.emit("받아치기!")
	SkillEffect.apply_list(data.parry_effects, ctx)
