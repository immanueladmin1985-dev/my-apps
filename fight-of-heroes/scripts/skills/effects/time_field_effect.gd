class_name TimeFieldEffect
extends SkillEffect
## 시간이 느리게 흐르는 지대를 만든다 (시간술사의 정지 지대).
## 지대 안의 적에게 tick_interval 마다 하위 효과(둔화·공격 속도 감소 등)를 걸고,
## 적이 쏜 투사체는 지대 안에서 projectile_mult 배 속도로 날아간다. 기절은 아니다.

@export var radius: float = 220.0
@export var duration: PackedFloat32Array = PackedFloat32Array([2.5])
@export var tick_interval: float = 0.25
## 지점형 스킬이면 지정한 곳, 아니면 시전자 자리
@export var at_point: bool = true
@export var projectile_mult: float = 0.35
@export var effects: Array[Resource] = []


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid():
		return
	var f := TimeField.new()
	f.setup(self, ctx, SkillData.at(duration, ctx.rank))
	Targeting.effects_parent(ctx.caster).add_child(f)
	f.global_position = ctx.point if at_point else ctx.caster.global_position
	SkillFx.burst(ctx.caster, f.global_position, radius, SkillFx.style_of(ctx.skill))
