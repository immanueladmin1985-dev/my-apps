class_name TrailEffect
extends SkillEffect
## 지나온 길: 시전자 자리에서 조준한 방향으로 length 만큼 count 개 지점을 고르고,
## 지점마다 하위 효과(보통 지점 중심의 지속 범위 AreaEffect)를 실행한다.
## 순간이동보다 먼저 두면 출발 자리부터 도착 자리까지 길이 생긴다 (화염 도약의 불길).

## 0 이면 스킬 사거리
@export var length: float = 0.0
@export var count: int = 4
@export var effects: Array[Resource] = []


func points(ctx: SkillContext) -> Array:
	var out: Array = []
	if not ctx.caster_valid():
		return out
	var dist := length if length > 0.0 else (ctx.skill.cast_range if ctx.skill != null else 300.0)
	var start: Vector2 = ctx.caster.global_position
	var n := maxi(1, count)
	for i in n:
		out.append(start + ctx.direction * dist * (float(i) + 0.5) / float(n))
	return out


func apply(ctx: SkillContext) -> void:
	for p in points(ctx):
		var c := ctx.with_target(null)
		c.point = p
		SkillEffect.apply_list(effects, c)
