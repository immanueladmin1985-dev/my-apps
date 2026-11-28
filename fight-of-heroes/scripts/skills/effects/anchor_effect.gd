class_name AnchorEffect
extends SkillEffect
## 닻을 내린다. 닻 둘레(radius) 안의 적은 사슬로 묶이고, duration 초 안에 둘레 밖으로 나가면
## 닻 쪽으로 홱 끌려오며 yank_effects(피해·기절 등)를 받는다. 처음 묶을 때 effects 를 실행한다.

@export var radius: float = 300.0
@export var duration: PackedFloat32Array = PackedFloat32Array([3.0])
## 지점형 스킬이면 지정한 곳, 아니면 시전자 자리
@export var at_point: bool = false
## 끌려올 때 둘레 안으로 이 비율만큼 들어온다
@export var yank_depth: float = 0.45
@export var yank_speed: float = 1500.0
@export var effects: Array[Resource] = []
@export var yank_effects: Array[Resource] = []


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid():
		return
	var pos: Vector2 = ctx.point if at_point else ctx.caster.global_position
	var a := Anchor.new()
	a.setup(self, ctx, SkillData.at(duration, ctx.rank))
	Targeting.effects_parent(ctx.caster).add_child(a)
	a.global_position = pos
	SkillFx.burst(ctx.caster, pos, radius, SkillFx.style_of(ctx.skill))
	if Net.is_client():
		return
	for u in Targeting.in_radius(ctx.caster.get_tree(), pos, radius, ctx.team(), Enums.TargetTeam.ENEMY, true):
		if u is Monster and u.is_boss():
			continue
		a.bound.append(u)
		SkillEffect.apply_list(effects, ctx.with_target(u))
