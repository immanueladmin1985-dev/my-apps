class_name StatusEffectContainer
extends Node
## 유닛에게 걸린 상태 효과. 같은 효과가 다시 걸리면 더 긴 지속시간과 더 큰 세기를 남긴다.

signal changed

var active: Dictionary = {}  # id -> {data, remaining, magnitude, source, tick_left}

@onready var unit = get_parent()


func apply(data: StatusEffectData, duration: float, magnitude: float, source = null) -> void:
	if unit.is_dead or data == null or duration <= 0.0 or Net.is_client():
		return
	var e = active.get(data.id)
	if e == null:
		e = {"data": data, "remaining": duration, "magnitude": magnitude, "source": source, "tick_left": data.tick_interval}
		active[data.id] = e
		if data.kind == Enums.StatusKind.STAT_BUFF:
			_add_mods(data, magnitude)
	else:
		e.remaining = maxf(e.remaining, duration)
		if magnitude > e.magnitude and data.mods_scale_by_magnitude and data.kind == Enums.StatusKind.STAT_BUFF:
			_add_mods(data, magnitude)
		e.magnitude = maxf(e.magnitude, magnitude)
		e.source = source
	if data.kind == Enums.StatusKind.STUN:
		unit.on_stunned()
	changed.emit()


func _add_mods(data: StatusEffectData, magnitude: float) -> void:
	if not data.mods_scale_by_magnitude:
		unit.stats.add_modifiers("status:" + data.id, data.stat_modifiers)
		return
	var mods: Array = []
	for m in data.stat_modifiers:
		if m is StatModifier:
			mods.append(StatModifier.make(m.stat, m.flat * magnitude, m.percent * magnitude))
	unit.stats.add_modifiers("status:" + data.id, mods)


## 오라(노래)가 거는 상태: 세기를 그대로 바꾼다 (오라가 약해지면 약해진 값으로). 지속시간은 더 긴 쪽을 남긴다.
func apply_aura(data: StatusEffectData, duration: float, magnitude: float, source = null) -> void:
	if unit.is_dead or data == null or Net.is_client():
		return
	var e = active.get(data.id)
	if e == null:
		apply(data, duration, magnitude, source)
		return
	e.remaining = maxf(e.remaining, duration)
	e.source = source
	if absf(e.magnitude - magnitude) > 0.0001:
		e.magnitude = magnitude
		if data.kind == Enums.StatusKind.STAT_BUFF and data.mods_scale_by_magnitude:
			_add_mods(data, magnitude)
		changed.emit()


func is_silenced() -> bool:
	for e in active.values():
		if e.data.kind == Enums.StatusKind.SILENCE:
			return true
	return false


## 피해 미루기 (바위 피부): [비율, 나눠 받는 시간]. 없으면 [0, 0]
func defer_ratio() -> Vector2:
	var best := Vector2.ZERO
	for e in active.values():
		if e.data.defer_time > 0.0 and e.magnitude > best.x:
			best = Vector2(clampf(e.magnitude, 0.0, 0.9), e.data.defer_time)
	return best


## 다른 상태(앙코르)가 주는 오라 배율
func aura_multiplier() -> float:
	var k := 1.0
	for e in active.values():
		k = maxf(k, e.data.aura_mult)
	return k


func _pulse_auras(delta: float) -> void:
	for id in active.keys():
		var e = active.get(id)
		if e == null or e.data.aura_status == null or e.data.aura_radius <= 0.0:
			continue
		e["aura_left"] = float(e.get("aura_left", 0.0)) - delta
		if e.aura_left > 0.0:
			continue
		var d: StatusEffectData = e.data
		e.aura_left = d.aura_interval
		var k := 1.0
		for o in active.values():
			if o != e:
				k = maxf(k, o.data.aura_mult)
		var mag: float = (d.aura_magnitude * (e.magnitude if e.magnitude > 0.0 else 1.0) + unit.stats.get_stat("ability_power") * d.aura_ap_ratio) * k
		for u in Targeting.in_radius(unit.get_tree(), unit.global_position, d.aura_radius, unit.team, d.aura_affects, true):
			u.status.apply_aura(d.aura_status, d.aura_interval * 2.2, mag, unit)


func has(id: String) -> bool:
	return active.has(id)


func remove(id: String) -> void:
	var e = active.get(id)
	if e == null:
		return
	active.erase(id)
	if e.data.kind == Enums.StatusKind.STAT_BUFF:
		unit.stats.remove_modifiers("status:" + id)
	changed.emit()


func clear_all() -> void:
	for id in active.keys():
		remove(id)


func is_stunned() -> bool:
	for e in active.values():
		if e.data.kind == Enums.StatusKind.STUN:
			return true
	return false


## 도발한 유닛 (없으면 null)
func taunt_source():
	for e in active.values():
		if e.data.kind == Enums.StatusKind.TAUNT and e.source != null and is_instance_valid(e.source) and not e.source.is_dead:
			return e.source
	return null


func is_stealthed() -> bool:
	for e in active.values():
		if e.data.kind == Enums.StatusKind.STEALTH:
			return true
	return false


func remove_kind(kind: int) -> void:
	for id in active.keys():
		if active[id].data.kind == kind:
			remove(id)


## 걸려 있는 효과 중 가장 큰 그림 배율과 섞을 색
func visual_scale() -> float:
	var k := 1.0
	for e in active.values():
		k = maxf(k, e.data.visual_scale)
	return k


func visual_tint() -> Color:
	for e in active.values():
		if e.data.visual_tint.a > 0.0:
			return e.data.visual_tint
	return Color(1, 1, 1, 0)


func is_slowed() -> bool:
	return _max_magnitude(Enums.StatusKind.SLOW) > 0.0


## 가장 강한 둔화 하나와 가장 강한 가속 하나만 적용한다.
func speed_multiplier() -> float:
	var slow := _max_magnitude(Enums.StatusKind.SLOW)
	var haste := _max_magnitude(Enums.StatusKind.HASTE)
	return maxf(0.1, (1.0 - clampf(slow, 0.0, 0.9)) * (1.0 + haste))


func _max_magnitude(kind: int) -> float:
	var m := 0.0
	for e in active.values():
		if e.data.kind == kind:
			m = maxf(m, e.magnitude)
	return m


## 와이파이 대전 참가자: 방장이 보낸 상태 목록대로 맞춘다 (그림·능력치 표시용).
func sync_ids(ids: PackedStringArray) -> void:
	for id in active.keys():
		if not ids.has(id):
			remove(id)
	for id in ids:
		if active.has(id):
			active[id].remaining = 999.0
			continue
		var data = DataRegistry.get_item("status", id)
		if data == null:
			continue
		active[id] = {"data": data, "remaining": 999.0, "magnitude": 0.0, "source": null, "tick_left": 999.0}
		if data.kind == Enums.StatusKind.STAT_BUFF and not data.mods_scale_by_magnitude:
			unit.stats.add_modifiers("status:" + id, data.stat_modifiers)
	changed.emit()


func _physics_process(delta: float) -> void:
	if Net.is_client():
		return
	if active.is_empty():
		return
	if not unit.is_dead:
		_pulse_auras(delta)
	var expired: Array = []
	for id in active:
		var e = active[id]
		e.remaining -= delta
		if e.data.kind == Enums.StatusKind.HEAL_OVER_TIME:
			unit.health.heal(e.magnitude * delta)
		elif e.data.kind == Enums.StatusKind.MANA_OVER_TIME:
			unit.mana.restore(e.magnitude * delta)
		if e.data.kind == Enums.StatusKind.DOT:
			e.tick_left -= delta
			while e.tick_left <= 0.0 and not unit.is_dead:
				e.tick_left += e.data.tick_interval
				var src = e.source if is_instance_valid(e.source) else null
				var info := DamageInfo.new(src, e.magnitude * e.data.tick_interval, e.data.damage_type)
				CombatManager.apply_damage(unit, info)
		if e.remaining <= 0.0:
			expired.append(id)
	for id in expired:
		remove(id)
