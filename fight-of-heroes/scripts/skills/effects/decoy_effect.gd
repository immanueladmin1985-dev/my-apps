class_name DecoyEffect
extends SkillEffect
## 미끼: 시전자 자리에 미끼 소환수(통나무 인형)를 lifetime 초 동안 세우고,
## 근처(radius)의 컴퓨터가 조작하는 적(영웅·몬스터)에게 미끼를 노리게 하는 도발(taunt)을 건다.
## 사람이 조작하는 영웅은 끌려가지 않는다. 시간이 다 되면 미끼는 연기를 내며 터진다.
## 순간이동보다 먼저 두면 출발 자리에 남는다. 방장만 실행한다 (소환수는 방장이 보낸다).

@export var monster_id: String = "decoy_log"
@export var lifetime: float = 1.5
@export var radius: float = 400.0
@export var taunt: StatusEffectData


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid() or Net.is_client():
		return
	var c = ctx.caster
	var pos: Vector2 = c.global_position
	var s := SummonEffect.new()
	s.monster_id = monster_id
	s.count = PackedInt32Array([1])
	s.duration = PackedFloat32Array([lifetime])
	s.at_context_point = true
	s.max_alive = 1
	s.hp_per_ap = 0.0
	s.attack_per_ap = 0.0
	s.per_rank = 0.0
	var sc := ctx.with_target(c)
	sc.point = pos
	s.apply(sc)
	var list := SummonEffect.alive_of(c, monster_id)
	if list.is_empty():
		return
	var decoy = list.back()
	decoy.facing = c.facing
	if taunt != null:
		for u in Targeting.in_radius(c.get_tree(), pos, radius, c.team, Enums.TargetTeam.ENEMY):
			if u is Hero and not (u.controller is AIController):
				continue
			if u is Monster and (u.is_boss() or u.is_summon()):
				continue
			u.status.apply(taunt, lifetime, 0.0, decoy)
	var style := SkillFx.style_of(ctx.skill)
	# 노드를 직접 잡아 두면 먼저 사라졌을 때 엔진이 오류를 내므로 번호로 찾는다.
	var decoy_id: int = decoy.get_instance_id()
	c.get_tree().create_timer(lifetime, false).timeout.connect(func():
		var d = instance_from_id(decoy_id)
		if d != null and is_instance_valid(d):
			PixelSkill.now = "ninja_e"
			SkillFx.puff(d, d.global_position, 70.0, style)
			PixelSkill.now = "")
