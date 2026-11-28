class_name MarkTargetEffect
extends SkillEffect
## 시전자가 status_id 상태를 건 적(ally 면 아군) 가운데 가장 가까운 하나에게 하위 효과를 실행한다.
## consume 이면 그 상태를 없앤다. 재사용 스킬(작살 사냥꾼의 내리꽂기)에 쓴다.

@export var status_id: String = ""
@export var ally: bool = false
@export var consume: bool = true
@export var effects: Array[Resource] = []


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid() or status_id == "":
		return
	var t = TeleportEffect.marked_by(ctx.caster, status_id, ally)
	if t == null:
		return
	if consume:
		t.status.remove(status_id)
	var c := ctx.with_target(t)
	c.point = t.global_position
	c.direction = (t.global_position - ctx.caster.global_position).normalized()
	SkillFx.line(ctx.caster, ctx.caster.global_position, t.global_position, 16.0, SkillFx.style_of(ctx.skill))
	SkillEffect.apply_list(effects, c)
