class_name StatusEffectData
extends Resource
## 상태 효과의 종류. 지속시간과 세기(magnitude)는 스킬이 정한다.
## STUN: 이동·공격·시전 불가, SLOW: 이동 속도 magnitude 비율 감소,
## DOT: 초당 magnitude 피해, HASTE: 이동 속도 magnitude 비율 증가, STAT_BUFF: stat_modifiers 적용

@export var id: String = ""
@export var display_name: String = ""
@export var kind: Enums.StatusKind = Enums.StatusKind.STUN
@export var tick_interval: float = 0.5
@export var damage_type: Enums.DamageType = Enums.DamageType.MAGIC
@export var stat_modifiers: Array[Resource] = []
@export var color: Color = Color.WHITE
## 걸려 있는 동안 유닛 그림의 크기 배율 (변신 등). 1 이면 그대로
@export var visual_scale: float = 1.0
## 걸려 있는 동안 유닛 그림에 섞는 색 (알파 0 이면 섞지 않음)
@export var visual_tint: Color = Color(1, 1, 1, 0)

## 이 상태가 걸린 유닛이 받는 피해의 이 비율을 상태를 건 유닛(source)이 대신 받는다 (성기사의 수호)
@export var redirect_ratio: float = 0.0
## 받아치기 (검성): 이 상태인 동안 처음 맞는 적의 기본 공격·스킬 피해를 막고 상태를 없앤 뒤,
## 때린 적을 대상으로 이 효과들을 실행한다. 효과의 단계는 상태의 세기(magnitude)로 정한다.
@export var parry_effects: Array[Resource] = []
## 낙인 (성기사): 이 상태가 걸린 적을 상태를 건 쪽 팀의 영웅이 기본 공격·스킬로 때리면 세기(magnitude)만큼 회복한다.
@export var heal_attackers: bool = false
