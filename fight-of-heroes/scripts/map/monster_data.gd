class_name MonsterData
extends Resource
## 몬스터(일반·정예·보스) 데이터.

@export var id: String = ""
@export var display_name: String = ""
@export_enum("normal", "elite", "boss", "final_boss") var tier: String = "normal"
@export_group("외형")
@export var color: Color = Color(0.7, 0.6, 0.5)
@export var glyph: String = "?"
@export var weapon: String = "claw"
@export var radius: float = 18.0
@export var sprite_frames: SpriteFrames
@export_group("능력치")
@export var base_stats: Dictionary = {}
@export var attack_range: float = 50.0
@export var is_ranged: bool = false
@export var projectile_speed: float = 800.0
@export_group("행동")
## 캠프에서 이 거리보다 멀어지면 돌아가 체력을 회복한다.
@export var leash_radius: float = 380.0
## 특수 공격(정예) 또는 보스 패턴. Q, W, E, R 칸에 들어간다.
@export var skills: Array[Resource] = []
## 보스: 각 스킬을 쓸 수 있는 최소 단계(0 = 처음부터, 1 = 분노 후)
@export var skill_min_phase: PackedInt32Array = PackedInt32Array()
## 보스: 체력이 이 비율 아래로 내려가면 분노(2단계)한다. 0 이면 없음.
@export var enrage_hp_ratio: float = 0.0
@export var enrage_modifiers: Array[Resource] = []
## 보스: 분노하는 순간 한 번 쓰는 패턴 (거울 눈 나누기, 파편 부르기 등). 없으면 null.
@export var enrage_skill: SkillData
## 보스가 부른 졸개(얼음 파편 등): 이 졸개가 살아 있으면 주인 보스가 받는 피해가 줄어든다.
@export var shields_boss: bool = false
## 보스: shields_boss 졸개가 하나라도 살아 있을 때 받는 피해를 이 비율만큼 줄인다 (0.75 = 75% 덜 받음).
@export var add_shield: float = 0.0
## 패턴 사이 최소 간격(초)
@export var skill_interval: float = 3.0
@export_group("보상")
@export var xp: float = 40.0
@export var gold: int = 30
## 처치한 팀 전원에게 거는 버프
@export var team_buff: StatusEffectData
@export var team_buff_duration: float = 90.0
