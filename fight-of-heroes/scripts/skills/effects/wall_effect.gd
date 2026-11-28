class_name WallEffect
extends SkillEffect
## 지정한 곳에 시전 방향과 직각으로 잠시 길을 막는 벽(얼음벽 등)을 세운다.
## along 이면 시전 방향을 따라 길게 세운다 (거신의 땅 가르기: 갈라진 땅이 솟아 길을 막음).

@export var length: float = 260.0
@export var thickness: float = 36.0
@export var duration: PackedFloat32Array = PackedFloat32Array([3.0])
@export var style: String = "ice"
@export var along: bool = false
## 지점형 스킬이 아닐 때 시전자 앞 이 거리에 벽 가운데를 둔다
@export var forward: float = 150.0
## 이 시간(초) 뒤에 솟아오른다
@export var delay: float = 0.0


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid():
		return
	var p: Vector2 = ctx.point if ctx.skill != null and ctx.skill.target_mode == Enums.TargetMode.POINT else ctx.caster.global_position + ctx.direction * forward
	var dir: Vector2 = p - ctx.caster.global_position
	if dir.length() < 1.0 or along:
		dir = ctx.direction
	var rot := dir.angle() + (0.0 if along else PI * 0.5)
	var parent := Targeting.effects_parent(ctx.caster)
	var dur := SkillData.at(duration, ctx.rank)
	if delay > 0.0:
		var parent_id: int = parent.get_instance_id()
		ctx.caster.get_tree().create_timer(delay, false, true).timeout.connect(func():
			var par = instance_from_id(parent_id)
			if par != null and is_instance_valid(par):
				_spawn(par, p, rot, dur))
		return
	_spawn(parent, p, rot, dur)


func _spawn(parent: Node, p: Vector2, rot: float, dur: float) -> void:
	var w := TempWall.new()
	w.setup(length, thickness, dur, style)
	parent.add_child(w)
	w.global_position = p
	w.rotation = rot
	SkillFx.burst(w, p, length * 0.5, style)
