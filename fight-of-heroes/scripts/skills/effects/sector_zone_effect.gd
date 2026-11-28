class_name SectorZoneEffect
extends SkillEffect
## 부채꼴 위험 지역. delay 동안 예고한 뒤 부채꼴 안(안쪽 반지름 inner_radius ~ 바깥 outer_radius)의 적마다 effects 를 실행한다.
## sweep 이 0 이 아니면 좁은 광선이 시전자를 중심으로 sweep 도만큼 sweep_time 초 동안 돌며,
## 광선에 닿은 적마다 hit_interval 초에 한 번씩 effects 를 실행한다 (서리 여왕의 서리 광선).
## need_sight 를 켜면 시전자와의 사이에 벽이 있는 적은 맞지 않는다 (공허의 눈의 응시: 벽 뒤에 숨으면 안전).
## 시전자를 따라 움직인다. 보이는 것만 만들므로 와이파이 대전 참가자도 실행한다(피해는 방장만).

@export var inner_radius: float = 0.0
@export var outer_radius: float = 600.0
## 부채꼴(또는 광선)의 반각(도)
@export var half_angle: float = 45.0
@export var delay: float = 1.2
## 도는 각도(도, 음수면 반대로). 0 이면 한 번만 때린다.
@export var sweep: float = 0.0
@export var sweep_time: float = 3.0
@export var hit_interval: float = 0.6
@export var need_sight: bool = false
@export var affects: Enums.TargetTeam = Enums.TargetTeam.ENEMY
@export var effects: Array[Resource] = []


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid():
		return
	var zone := SectorZone.new()
	zone.setup(self, ctx)
	Targeting.effects_parent(ctx.caster).add_child(zone)
	zone.global_position = ctx.caster.global_position
