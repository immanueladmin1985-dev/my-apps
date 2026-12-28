class_name DashEffect
extends SkillEffect
## 돌진. 지나가는 길 위의 적에게 path_effects 를 한 번씩, 도착하면 end_effects 를 시전자에게 실행한다.
## reverse 가 켜져 있으면 조준한 방향의 반대쪽으로 물러난다.

@export var distance: float = 250.0
@export var speed: float = 900.0
@export var width: float = 50.0
@export var reverse: bool = false
@export var path_effects: Array[Resource] = []
@export var end_effects: Array[Resource] = []
@export var trail_color: Color = Color(1, 1, 1, 0.5)


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid():
		return
	var dir := -ctx.direction if reverse else ctx.direction
	var start: Vector2 = ctx.caster.global_position
	if Net.is_client():
		# 참가자: 움직임은 방장이 보낸 위치로 보이고, 여기서는 지나간 자리 효과만 그린다.
		if not PixelSkill.path(ctx, start, start + dir * distance):
			SkillFx.line(ctx.caster, start, start + dir * distance, width * 0.6, SkillFx.style_of(ctx.skill))
		# 도착한 뒤의 보이는 효과(후퇴 도약의 화살 등)는 돌진이 끝날 즈음 그린다.
		if not end_effects.is_empty():
			var c0_id: int = ctx.caster.get_instance_id()
			var ends0 := end_effects
			ctx.caster.get_tree().create_timer(distance / maxf(1.0, speed) + 0.05, false).timeout.connect(func():
				var c0 = instance_from_id(c0_id)
				if c0 != null and is_instance_valid(c0):
					SkillEffect.apply_list(ends0, ctx.with_target(c0)))
		return
	var caster = ctx.caster
	var path := path_effects
	var ends := end_effects
	var on_pass := func(u): SkillEffect.apply_list(path, ctx.with_target(u))
	var on_end := func():
		if is_instance_valid(caster):
			if not PixelSkill.path(ctx, start, caster.global_position):
				SkillFx.line(caster, start, caster.global_position, width * 0.6, SkillFx.style_of(ctx.skill))
			SkillEffect.apply_list(ends, ctx.with_target(caster))
	ctx.caster.start_dash(dir, distance, speed, width, on_pass, on_end)
