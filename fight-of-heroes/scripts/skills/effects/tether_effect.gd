class_name TetherEffect
extends SkillEffect
## 시전자와 대상을 사슬로 잇는다. duration 초 동안 대상은 시전자에게서 max_distance 보다 멀어질 수 없다
## (시전자가 멀어지면 끌려온다). status_id 를 주면 그 상태가 대상에게서 사라질 때 사슬도 끊긴다. 보스는 묶이지 않는다.

@export var max_distance: float = 300.0
@export var duration: PackedFloat32Array = PackedFloat32Array([4.0])
@export var status_id: String = ""


func apply(ctx: SkillContext) -> void:
	var t = ctx.target_unit
	if not ctx.caster_valid() or t == null or not is_instance_valid(t) or t.is_dead or t == ctx.caster:
		return
	if t is Monster and t.is_boss():
		return
	var n := Tether.new()
	n.setup(ctx.caster, t, max_distance, SkillData.at(duration, ctx.rank), status_id)
	Targeting.effects_parent(ctx.caster).add_child(n)
	n.global_position = Vector2.ZERO
