class_name RewindEffect
extends SkillEffect
## 되감기: 영웅이 seconds 초 전에 있던 자리로 돌아가고, 그때보다 잃은 체력의 hp_restore 비율을 되찾는다.
## 영웅은 지난 몇 초의 자리와 체력을 늘 기록한다 (Hero.history).
## 시간 역행(rewind_guard 상태)이 걸린 영웅이 쓰러질 피해를 받으면 쓰러지는 대신 한 번 되감긴다 (CombatManager 에서 부른다).

const GUARD_STATUS := "rewind_guard"
## 시간 역행으로 되살아날 때 체력 (최대 체력 비율): 3초 전 체력이지만 이 범위 안으로
const GUARD_MIN_HP := 0.25
const GUARD_MAX_HP := 0.6

@export var seconds: float = 3.0
@export var hp_restore: PackedFloat32Array = PackedFloat32Array([1.0])
## 기절·둔화를 푼다
@export var cleanse: bool = false
## false 면 대상(아군)을 되감는다
@export var to_caster: bool = true


func apply(ctx: SkillContext) -> void:
	var u = ctx.caster if to_caster else ctx.target_unit
	if u == null or not is_instance_valid(u) or u.is_dead:
		return
	var style := SkillFx.style_of(ctx.skill) if ctx.skill != null else "time"
	if Net.is_client():
		# 참가자: 자리는 방장이 보내 주므로 그림만
		var p = past_state(u, seconds)
		SkillFx.puff(u, u.global_position, 50.0, style)
		if p != null:
			SkillFx.line(u, u.global_position, p.pos, 20.0, style)
		return
	rewind(u, seconds, SkillData.at(hp_restore, ctx.rank), cleanse, style)


## seconds 초 전 기록 ({t, pos, hp}). 기록이 그만큼 길지 않으면 가장 오래된 것, 기록이 없으면 null.
static func past_state(u, seconds: float):
	var hist = u.get("history")
	if hist == null or hist.is_empty():
		return null
	var want := Unit.now() - seconds
	for e in hist:
		if e.t >= want:
			return e
	return hist.back()


## 되감는다. 되감았으면 true.
static func rewind(u, seconds: float, hp_ratio: float, cleanse_cc: bool, style := "time") -> bool:
	var p = past_state(u, seconds)
	if p == null:
		return false
	var from: Vector2 = u.global_position
	u.set("_dash", {})
	u.global_position = p.pos
	u.dash_count += 1  # 따라오던 기본 공격 투사체는 놓친다
	u.attack.cancel_windup()
	u.nav_goal = null
	if hp_ratio > 0.0 and p.hp > u.health.hp:
		CombatManager.heal(u, (p.hp - u.health.hp) * hp_ratio, u)
	if cleanse_cc:
		u.status.remove_kind(Enums.StatusKind.STUN)
		u.status.remove_kind(Enums.StatusKind.SLOW)
	SkillFx.line(u, from, p.pos, 22.0, style)
	SkillFx.puff(u, from, 55.0, style)
	SkillFx.burst(u, p.pos, 70.0, style)
	return true


## 쓰러질 피해를 받았을 때: 시간 역행이 걸려 있으면 되감고 true (쓰러지지 않음).
static func try_guard(u) -> bool:
	# (Hero 형을 직접 쓰지 않는다: CombatManager 가 이 파일을 불러서 생기는 순환 불러오기를 피함)
	if u == null or not is_instance_valid(u) or u.is_dead or u.get("history") == null or not u.status.has(GUARD_STATUS):
		return false
	u.status.remove(GUARD_STATUS)
	var p = past_state(u, 3.0)
	var mx: float = u.health.max_hp()
	var hp: float = clampf(p.hp if p != null else 0.0, mx * GUARD_MIN_HP, mx * GUARD_MAX_HP)
	if p != null:
		var from: Vector2 = u.global_position
		u.set("_dash", {})
		u.global_position = p.pos
		SkillFx.line(u, from, p.pos, 24.0, "time")
		SkillFx.puff(u, from, 60.0, "time")
	u.dash_count += 1
	u.attack.cancel_windup()
	u.nav_goal = null
	u.health.hp = hp
	u.health.changed.emit(u.health.hp, mx)
	u.status.remove_kind(Enums.StatusKind.STUN)
	u.status.remove_kind(Enums.StatusKind.DOT)
	SkillFx.burst(u, u.global_position, 90.0, "time")
	if u.controller != null and u.controller.has_method("try_cast"):
		EventBus.notice.emit("시간 역행! 쓰러지기 전으로 되돌아갔습니다")
	return true


## AI 판단용: 지금 되감으면 체력을 min_gain(최대 체력 비율) 넘게 되찾는지
static func worth_it(u, seconds: float, min_gain := 0.15) -> bool:
	var p = past_state(u, seconds)
	return p != null and (p.hp - u.health.hp) >= u.health.max_hp() * min_gain
