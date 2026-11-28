class_name HealthComponent
extends Node
## 체력과 보호막. 피해는 보호막이 먼저 받고, 남은 피해만 체력에서 깎는다.

signal changed(hp: float, max_hp: float)

var hp: float = 1.0
var shields: Array = []  # [{amount, remaining}]
var net_max := 0.0  # 와이파이 대전 참가자: 방장이 보낸 최대 체력

@onready var unit = get_parent()


func max_hp() -> float:
	if net_max > 0.0:
		return net_max
	return unit.stats.get_stat("max_hp")


## 참가자: 방장이 보낸 체력·보호막으로 맞춘다.
func net_set(new_hp: float, new_max: float, shield: float) -> void:
	var changed_now := absf(new_hp - hp) > 0.5 or absf(new_max - net_max) > 0.5 or absf(shield - shield_total()) > 0.5
	net_max = new_max
	hp = new_hp
	shields = [{"amount": shield, "remaining": 1.0}] if shield > 0.0 else []
	if changed_now:
		changed.emit(hp, max_hp())


func ratio() -> float:
	return clampf(hp / max_hp(), 0.0, 1.0)


func reset_full() -> void:
	hp = max_hp()
	shields.clear()
	changed.emit(hp, max_hp())


func shield_total() -> float:
	var t := 0.0
	for s in shields:
		t += s.amount
	return t


func add_shield(amount: float, duration: float) -> void:
	if amount <= 0.0:
		return
	shields.append({"amount": amount, "remaining": duration})
	changed.emit(hp, max_hp())


## 보호막으로 막고 남은 피해를 돌려준다. 먼저 끝나는 보호막부터 쓴다.
func absorb(amount: float) -> float:
	if shields.is_empty():
		return amount
	shields.sort_custom(func(a, b): return a.remaining < b.remaining)
	var rest := amount
	for s in shields:
		var used: float = minf(s.amount, rest)
		s.amount -= used
		rest -= used
		if rest <= 0.0:
			break
	shields = shields.filter(func(s): return s.amount > 0.001)
	return rest


func take(amount: float) -> float:
	var before := hp
	hp = maxf(0.0, hp - amount)
	changed.emit(hp, max_hp())
	return before - hp


func heal(amount: float) -> float:
	if unit.is_dead or amount <= 0.0:
		return 0.0
	var before := hp
	hp = minf(max_hp(), hp + amount)
	if hp != before:
		changed.emit(hp, max_hp())
	return hp - before


## 미뤄 둔 피해 (바위 피부): [{left, rate, source}]
var deferred: Array = []
var _defer_tick := 0.0
const DEFER_TICK := 0.25


## amount 를 seconds 초 동안 나눠서 받는다 (방어력이 이미 계산된 값).
func defer(amount: float, seconds: float, source = null) -> void:
	if amount <= 0.0:
		return
	deferred.append({"left": amount, "rate": amount / maxf(0.1, seconds), "source": source})


func deferred_total() -> float:
	var t := 0.0
	for d in deferred:
		t += d.left
	return t


func _tick_deferred(delta: float) -> void:
	_defer_tick -= delta
	if _defer_tick > 0.0:
		return
	_defer_tick = DEFER_TICK
	var list := deferred
	deferred = []
	for d in list:
		var part: float = minf(d.left, d.rate * DEFER_TICK)
		d.left -= part
		if d.left > 0.01:
			deferred.append(d)
		var info := DamageInfo.new(d.source if is_instance_valid(d.source) else null, part, Enums.DamageType.TRUE)
		info.deferred = true
		CombatManager.apply_damage(unit, info)
		if unit.is_dead:
			deferred.clear()
			return


func _physics_process(delta: float) -> void:
	if net_max > 0.0 or unit.is_dead:
		deferred.clear()
		return
	if not deferred.is_empty():
		_tick_deferred(delta)
		if unit.is_dead:
			return
	var regen: float = unit.stats.get_stat("hp_regen")
	if regen > 0.0 and hp < max_hp():
		hp = minf(max_hp(), hp + regen * delta)
		changed.emit(hp, max_hp())
	elif hp > max_hp():
		hp = max_hp()
	if not shields.is_empty():
		for s in shields:
			s.remaining -= delta
		var before := shields.size()
		shields = shields.filter(func(s): return s.remaining > 0.0)
		if shields.size() != before:
			changed.emit(hp, max_hp())
