class_name IfStatusEffect
extends SkillEffect
## 대상에게 status_id 상태가 있을 때만 하위 효과를 실행한다. consume 이면 그 상태를 없앤다.
## (시간술사의 시간 균열 깨뜨리기, 작살 사냥꾼의 사냥감 추가 피해)

@export var status_id: String = ""
@export var consume: bool = false
@export var effects: Array[Resource] = []


func apply(ctx: SkillContext) -> void:
	var t = ctx.target_unit
	if t == null or not is_instance_valid(t) or t.is_dead or status_id == "" or not t.status.has(status_id):
		return
	if consume:
		t.status.remove(status_id)
		SkillFx.burst(t, t.global_position, 50.0, SkillFx.style_of(ctx.skill) if ctx.skill != null else "time")
	SkillEffect.apply_list(effects, ctx)
