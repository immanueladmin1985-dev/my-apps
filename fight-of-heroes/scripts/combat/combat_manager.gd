class_name CombatManager
## 피해 계산 파이프라인: 치명타 → 관통 → 방어 감소 → 보호막 → 체력 → 사망 판정.
## 모든 피해와 회복은 여기를 거친다. 결과는 EventBus 신호로만 알린다.

static var rng := RandomNumberGenerator.new()


## 방어력(또는 마법 저항력)에 따른 피해 배율.
static func mitigation(resist: float, k := 100.0) -> float:
	if resist >= 0.0:
		return k / (k + resist)
	return 2.0 - k / (k - resist)


static func compute(target, info: DamageInfo) -> float:
	var amt := info.amount
	if info.deferred:
		return maxf(0.0, amt)
	var src = info.source if is_instance_valid(info.source) else null
	if info.can_crit and src != null:
		if rng.randf() < src.stats.get_stat("crit_chance"):
			info.is_crit = true
			amt *= src.stats.get_stat("crit_damage")
	# 뒤치기: 대상이 바라보는 방향의 뒤쪽에서 때리면 세진다 (암살자).
	if src != null and src != target:
		var bs: float = src.stats.get_stat("backstab")
		if bs > 0.0 and is_behind(src, target):
			amt *= 1.0 + bs
			info.is_backstab = true
	# 사슬에 묶인 대상은 묶은 유닛에게서 받는 피해가 늘어난다.
	if src != null and src != target:
		for e in target.status.active.values():
			if e.data.source_damage_amp > 0.0 and e.source == src:
				amt *= 1.0 + e.data.source_damage_amp
	var k := DataRegistry.combat_config().armor_constant
	match info.type:
		Enums.DamageType.PHYSICAL:
			amt *= mitigation(_effective_resist(target.stats.get_stat("armor"), src, "armor_pen"), k)
		Enums.DamageType.MAGIC:
			amt *= mitigation(_effective_resist(target.stats.get_stat("magic_resist"), src, "magic_pen"), k)
	return maxf(0.0, amt)


## src 가 target 의 뒤쪽(바라보는 방향의 반대편 120도)에 있는지
static func is_behind(src, target) -> bool:
	var to_src: Vector2 = src.global_position - target.global_position
	if to_src.length() < 1.0:
		return false
	return target.facing.dot(to_src.normalized()) < -0.5


static func _effective_resist(resist: float, src, pen_key: String) -> float:
	if src == null or resist <= 0.0:
		return resist
	return maxf(0.0, resist - src.stats.get_stat(pen_key))


## 피해를 적용하고 보호막을 포함한 총 피해량을 돌려준다.
static func apply_damage(target, info: DamageInfo) -> float:
	if target == null or not is_instance_valid(target) or target.is_dead:
		return 0.0
	# 와이파이 대전 참가자: 피해 계산은 방장만 한다 (참가자는 방장이 보낸 체력을 그린다).
	if Net.is_client():
		return 0.0
	# 체력을 나눠 쓰는 몬스터(거울 눈)는 주인이 대신 받는다.
	if target is Monster and target.hp_link != null and is_instance_valid(target.hp_link) and not target.hp_link.is_dead:
		target = target.hp_link
	if _try_parry(target, info):
		return 0.0
	var amt := compute(target, info)
	if target is Monster:
		amt *= target.damage_taken_scale()
	if is_instance_valid(info.source) and info.source is Monster:
		amt *= info.source.damage_mult
	# 수호: 이 피해의 일부를 상태를 건 아군(성기사)이 대신 받는다.
	for e in target.status.active.values():
		if e.data.redirect_ratio > 0.0 and e.source != null and is_instance_valid(e.source) and not e.source.is_dead and e.source != target:
			var part: float = amt * e.data.redirect_ratio
			amt -= part
			var g = e.source
			var left: float = g.health.absorb(part)
			g.health.take(left)
			EventBus.unit_damaged.emit(g, info, part)
			if g.health.hp <= 0.0 and not RewindEffect.try_guard(g):
				g.die(info.source if is_instance_valid(info.source) else null)
			break
	# 바위 피부: 이 피해의 일부를 미뤄 두었다가 몇 초에 걸쳐 나눠 받는다.
	if not info.deferred:
		var dr: Vector2 = target.status.defer_ratio()
		if dr.x > 0.0 and amt > 0.0:
			var later: float = amt * dr.x
			amt -= later
			target.health.defer(later, dr.y, info.source if is_instance_valid(info.source) else null)
	var rest: float = target.health.absorb(amt)
	info.absorbed = amt - rest
	target.health.take(rest)
	info.final_amount = amt
	target.register_attacker(info.source)
	target.on_damaged(info.source if is_instance_valid(info.source) else null, amt)
	EventBus.unit_damaged.emit(target, info, amt)
	_brand_heal(target, info, amt)
	# 시간 역행이 걸려 있으면 쓰러지는 대신 3초 전으로 되감긴다 (시간술사).
	if target.health.hp <= 0.0 and not RewindEffect.try_guard(target):
		target.die(info.source if is_instance_valid(info.source) else null)
	return amt


## 기본 공격이나 스킬로 맞은 것인지 (지속 피해 등은 아님)
static func _is_hit(info: DamageInfo) -> bool:
	return info.is_basic_attack or info.skill != null


## 받아치기: 상태가 있으면 이 피해를 막고, 때린 적에게 반격 효과를 실행한다.
## 반격 효과 실행은 scripts/skills/parry.gd 에 둔다 (여기서 스킬 효과 클래스를 직접 부르면 스크립트를 불러오는 순서가 꼬인다).
static var _parry_runner: Script = null


static func _try_parry(target, info: DamageInfo) -> bool:
	if not _is_hit(info) or target.status.active.is_empty():
		return false
	var src = info.source if is_instance_valid(info.source) else null
	if src == null or src == target or src.is_dead or src.team == target.team:
		return false
	for id in target.status.active.keys():
		var e = target.status.active[id]
		if e.data.parry_effects.is_empty():
			continue
		target.status.remove(id)
		target.parry_count += 1
		if _parry_runner == null:
			_parry_runner = load("res://scripts/skills/parry.gd")
		_parry_runner.counter(target, src, e.data, maxi(1, int(e.magnitude)))
		return true
	return false


## 낙인: 낙인이 걸린 적을 (낙인을 건 쪽) 영웅이 기본 공격·스킬로 때리면 회복한다.
static func _brand_heal(target, info: DamageInfo, amt: float) -> void:
	if amt <= 0.0 or not _is_hit(info) or not is_instance_valid(info.source) or not (info.source is Hero):
		return
	var src = info.source
	if src.team == target.team:
		return
	for e in target.status.active.values():
		if e.data.heal_attackers and e.source != null and is_instance_valid(e.source) and e.source.team == src.team:
			heal(src, e.magnitude, e.source)
			return


static func heal(target, amount: float, source = null) -> float:
	if target == null or not is_instance_valid(target) or target.is_dead or Net.is_client():
		return 0.0
	var healed: float = target.health.heal(amount)
	if healed > 0.0:
		EventBus.unit_healed.emit(target, healed, source)
	return healed
