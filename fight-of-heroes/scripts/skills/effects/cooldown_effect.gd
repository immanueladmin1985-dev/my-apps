class_name CooldownEffect
extends SkillEffect
## 시전자의 slot 스킬 재사용 대기시간을 amount 초 줄인다. 범위 안의 적마다 실행하면 맞힌 수만큼 줄어든다.
## 영웅을 맞히면 hero_mult 배로 줄인다.

@export var slot: int = 0
@export var amount: float = 1.0
@export var hero_mult: float = 1.0


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid() or ctx.caster.get("skill_caster") == null:
		return
	var sc: SkillCaster = ctx.caster.skill_caster
	if slot < 0 or slot >= 4 or sc.cooldowns[slot] <= 0.0:
		return
	var a := amount * (hero_mult if ctx.target_unit is Hero and ctx.target_unit != ctx.caster else 1.0)
	sc.cooldowns[slot] = maxf(0.0, sc.cooldowns[slot] - a)
