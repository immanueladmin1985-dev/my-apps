class_name AIController
extends HeroController
## AI 조작. 상태 머신으로 행동을 고르고, 판단은 난이도의 반응 간격마다 한 번씩 한다.
## IDLE: 대기, FOLLOW: 아군 곁으로 이동(지원 역할, "모여"), MOVE: 적을 찾아 이동, CHASE/ATTACK: 추격·공격,
## RETREAT: 우물로 후퇴, DEAD/RESPAWN: 사망·부활. FARM, BUY_ITEM, BOSS_FIGHT 는 PHASE 3~4 에서 채운다.

enum State { IDLE, FOLLOW, MOVE, ATTACK, CHASE, RETREAT, FARM, BUY_ITEM, BOSS_FIGHT, DEAD, RESPAWN }

var profile: AIProfile
var state: int = State.IDLE
var target = null
var home := Vector2.ZERO
var rally_point := Vector2.ZERO
var rng := RandomNumberGenerator.new()
var state_log: Dictionary = {}  # 시험용: 상태별 진입 횟수
var manager = null  # AIManager (팀 정보)
## 역할: "hunter"(사냥꾼), "fighter"(돌격), "support"(지원)
var role := "hunter"

const FOLLOW_DISTANCE := 200.0
## 플레이어 팀의 AI 는 플레이어에게서 이 거리보다 먼 적은 쫓지 않는다 (아군을 공격 중인 적은 예외).
## 지원 역할은 이 거리 안에서 공격받는 아군에게 달려간다.
const SUPPORT_HELP_RANGE := 2000.0
const DODGE_MARGIN := 40.0
const COMMIT_RANGE := 450.0
## 이만큼 골드가 모이면 싸움이 없을 때 기지로 쇼핑하러 간다.
const SHOP_GOLD_TRIGGER := 1100
## 체력 비율이 이보다 낮으면 물약을 마신다.
const POTION_HP := 0.45
const POTION_LEVEL_LIMIT := 9
## 지원 스킬은 체력이 이 비율보다 낮은 아군에게 쓴다.
const SUPPORT_HP := 0.85

var _think_left := 0.0
var _unstick_left := 0.0
var _unstick_dir := Vector2.ZERO
var _dodging := false
var objective = null  # 지금 노리는 몬스터·보스 (FARM / BOSS_FIGHT)
var dodge_count := 0  # 시험용
var bought: Array = []  # 시험용: 산 아이템 id
## 음유시인: 박자를 기다리는 동안 쓸 적 목록과, 마지막으로 스킬을 시도한 박자 번호
var _beat_enemies: Array = []
var _beat_tried := -1


func setup(p: AIProfile, home_pos: Vector2, rally: Vector2, seed_value := 0) -> void:
	profile = p
	home = home_pos
	rally_point = rally
	if seed_value != 0:
		rng.seed = seed_value
	else:
		rng.randomize()


func _ready() -> void:
	if hero != null:
		hero.skill_points_changed.connect(func(_p): auto_learn())
		auto_learn()


func auto_learn() -> void:
	learn_all(hero)


## 스킬 포인트를 모두 쓴다: R 이 열리면 R, 아니면 데이터의 우선순위대로.
## 짧은 판·보스 레이드에서 높은 레벨로 시작할 때 플레이어 영웅에도 쓴다.
static func learn_all(hero) -> void:
	var order: Array = [Enums.Slot.R]
	for i in hero.data.ai_skill_priority:
		order.append(i)
	for i in [0, 1, 2]:
		if not order.has(i):
			order.append(i)
	var guard := 0
	while hero.skill_points > 0 and guard < 20:
		guard += 1
		var learned := false
		# 아직 배우지 않은 기본 스킬이 있으면 먼저 하나씩 배운다.
		for slot in order:
			if slot != Enums.Slot.R and hero.skill_caster.ranks[slot] == 0 and hero.learn(slot):
				learned = true
				break
		if not learned:
			for slot in order:
				if hero.learn(slot):
					learned = true
					break
		if not learned:
			break


## 위험 지역 안에 있으면 경계보다 조금 더 멀리 피하고, 발동할 때까지 근처에서 기다린다.
## 반응 간격만큼 늦게 알아챈다.
func _dodge() -> bool:
	if not profile.dodge_telegraphs:
		return false
	var hold := false
	for z in get_tree().get_nodes_in_group("telegraphs"):
		var from_hero: bool = z.ctx != null and z.ctx.caster_valid() and z.ctx.caster is Hero
		if z.elapsed() < profile.reaction_time + (profile.hero_dodge_delay if from_hero else 0.0):
			continue
		if from_hero and not _will_dodge(z):
			continue
		if z.threatens(hero, DODGE_MARGIN):
			if not _dodging:
				dodge_count += 1
			_dodging = true
			hero.attack_order = null
			hero.nav_goal = null
			hero.move_input = z.escape_dir(hero)
			return true
		if z.threatens(hero, DODGE_MARGIN * 3.0):
			hold = true
	if hold:
		# 다시 걸어 들어가지 않도록 멈춰 기다린다. 원거리라면 그 자리에서 공격은 한다.
		_dodging = true
		hero.nav_goal = null
		hero.move_input = Vector2.ZERO
		if hero.attack_order != null and not hero.attack.in_range(hero.attack_order):
			hero.attack_order = null
		return true
	if _dodging:
		_dodging = false
		hero.move_input = Vector2.ZERO
		_think_left = 0.0
	return false


## 영웅이 쓴 스킬 예고는 사람처럼 일부만 알아채고 피한다 (예고 하나마다 한 번 정함).
var _dodge_choice: Dictionary = {}


func _will_dodge(z) -> bool:
	var id: int = z.get_instance_id()
	if not _dodge_choice.has(id):
		if _dodge_choice.size() > 64:
			_dodge_choice.clear()
		_dodge_choice[id] = rng.randf() < profile.hero_dodge_chance
	return _dodge_choice[id]


func _set_state(s: int) -> void:
	if state != s:
		state = s
		state_log[s] = state_log.get(s, 0) + 1


func _physics_process(delta: float) -> void:
	if hero == null or profile == null:
		return
	if hero.is_dead:
		if state != State.DEAD:
			_set_state(State.DEAD)
			target = null
		return
	if state == State.DEAD:
		_set_state(State.RESPAWN)
		_think_left = 0.0
	if _dodge():
		return
	# 벽에 끼면 옆으로 비켜 선다.
	if _unstick_left > 0.0:
		_unstick_left -= delta
		hero.move_input = _unstick_dir
		if _unstick_left <= 0.0:
			hero.move_input = Vector2.ZERO
			_think_left = 0.0
		return
	if hero.stuck_time > 0.5:
		_unstick_left = 0.45
		var side := 1.0 if rng.randf() < 0.5 else -1.0
		_unstick_dir = (hero.facing.orthogonal() * side - hero.facing * 0.3).normalized()
		hero.attack_order = null
		hero.nav_goal = null
		hero.move_input = _unstick_dir
		return
	_think_left -= delta
	if _think_left <= 0.0:
		_think_left = profile.reaction_time * rng.randf_range(0.8, 1.25)
		think()
	# 음유시인: 판단과 상관없이 박자가 오는 순간에 스킬을 쓴다 (완벽한 박자).
	if Beat.has_beat(hero) and Beat.on_beat(hero, 0.06) and Beat.index(hero) != _beat_tried:
		_beat_tried = Beat.index(hero)
		_use_skills(_beat_enemies.filter(func(e): return is_instance_valid(e)), true)


func think() -> void:
	# 죽어서 사라진 소환수·몬스터를 가리키고 있으면 비운다.
	if target != null and not is_instance_valid(target):
		target = null
	# 안개: 시야에서 사라진 적은 더 쫓지 않는다.
	if target != null and not FogOfWar.team_can_see(hero.team, target):
		target = null
	if objective != null and typeof(objective) == TYPE_OBJECT and not is_instance_valid(objective):
		objective = null
	var pos: Vector2 = hero.global_position
	var hp: float = hero.health.ratio()
	_shop_if_possible()
	_drink_if_needed(hp)
	var enemies := Targeting.in_radius(get_tree(), pos, profile.sight_range, hero.team, Enums.TargetTeam.ENEMY).filter(func(e): return FogOfWar.team_can_see(hero.team, e))
	var help_target = manager.attacker_of_allies(hero) if manager != null else null
	if help_target != null and not is_instance_valid(help_target):
		help_target = null
	if help_target != null and pos.distance_to(help_target.global_position) > _help_range():
		help_target = null
	# 사람이 하는 아군이 적 영웅에게 맞고 있으면 하던 사냥을 멈추고 도우러 간다.
	var rescue = _player_in_danger()
	if rescue != null and hp > 0.35 and state != State.RETREAT:
		var ph = rescue[0]
		var attacker = rescue[1]
		if attacker != null and pos.distance_to(attacker.global_position) <= profile.sight_range and FogOfWar.team_can_see(hero.team, attacker):
			help_target = attacker
		elif pos.distance_to(ph.global_position) > 300.0:
			objective = _reachable(ph.global_position)
			target = null
			_set_state(State.FOLLOW)
			_use_skills(enemies)
			_apply_orders()
			return
	if state == State.RETREAT:
		# 회복했거나, 쫓아온 적을 잡을 수 있으면 다시 싸운다.
		if hp >= profile.retreat_recover or _can_finish(enemies, hp):
			_set_state(State.IDLE)
	elif profile.can_retreat and not enemies.is_empty():
		var threshold: float = profile.retreat_hp * (1.2 - hero.data.ai_aggression * 0.4)
		# 근처 아군이 적보다 많으면 조금 더 버틴다.
		if _nearby_allies(500.0) >= enemies.size():
			threshold *= 0.75
		if hp < threshold and not _can_finish(enemies, hp):
			_set_state(State.RETREAT)
	# 팀이 "후퇴하자" 로 물러나는 중이면 우물로 간다.
	if manager != null and manager.plan_for(hero.team).get("kind", "") == "retreat" and not _can_finish(enemies, hp):
		target = null
		_set_state(State.RETREAT)
	if state != State.RETREAT:
		if help_target != null and not enemies.has(help_target):
			enemies.append(help_target)
		var plan: Dictionary = manager.plan_for(hero.team) if manager != null else {}
		# 팀이 보스에 도전 중이면 가까이 온 적 영웅이나 우리를 공격 중인 적에게만 대응한다.
		var committed: bool = plan.get("kind", "") == "boss"
		var hero_enemies: Array = []
		for e in enemies:
			if e is Hero and (not committed or e == help_target or pos.distance_to(e.global_position) < COMMIT_RANGE):
				hero_enemies.append(e)
		# 주변 적 영웅이 우리 쪽보다 훨씬 강하면(레벨·체력) 싸움을 피한다. 거의 다 잡은 적은 예외.
		if not hero_enemies.is_empty() and _outmatched(hero_enemies) and not _can_finish(hero_enemies, hp):
			var close := hero_enemies.filter(func(e): return pos.distance_to(e.global_position) < 420.0)
			hero_enemies = []
			if not close.is_empty() and profile.can_retreat:
				_set_state(State.RETREAT)
				return
		objective = null
		# 위험 신호 근처의 적은 쫓지 않고, 그 근처에 있으면 빠져나온다 (바로 옆에서 싸우는 중이면 예외).
		var danger = _ping_near("danger", 700.0)
		if danger != null:
			hero_enemies = hero_enemies.filter(func(e): return pos.distance_to(e.global_position) < 260.0 or e == help_target)
			if hero_enemies.is_empty():
				var away: Vector2 = pos - danger.pos
				if away.length() < 40.0:
					away = home - pos
				objective = _reachable(pos + away.normalized() * 600.0 + (home - pos).normalized() * 200.0)
				_set_state(State.FOLLOW)
				_use_skills(enemies)
				_apply_orders()
				return
		target = _choose_target(hero_enemies, help_target)
		if target == null and not committed:
			# 공격·모여 신호: 따르기로 했으면 사냥보다 먼저 신호 자리로 간다.
			var ping = _accepted_ping(hp)
			if ping != null and pos.distance_to(ping.pos) > 260.0:
				objective = _reachable(ping.pos)
				_set_state(State.FOLLOW)
				_use_skills(enemies)
				_apply_orders()
				return
			# 가까운 룬이 있으면 먹으러 간다.
			var rune = _nearby_rune(1300.0)
			if rune != null and hp > 0.4:
				objective = rune
				_set_state(State.FOLLOW)
				_use_skills(enemies)
				_apply_orders()
				return
		if target == null:
			target = _monster_target(enemies, help_target, plan)
		if target is Monster and target.is_boss():
			objective = target
			_set_state(State.BOSS_FIGHT)
		elif target != null:
			_set_state(State.ATTACK if hero.attack.in_range(target) else State.CHASE)
		elif committed:
			objective = plan.target
			_set_state(State.BOSS_FIGHT)
		elif _wants_to_shop():
			_set_state(State.BUY_ITEM)
		elif plan.get("kind", "") == "gather":
			objective = plan.pos
			_set_state(State.FOLLOW if pos.distance_to(plan.pos) > FOLLOW_DISTANCE else State.IDLE)
		else:
			_role_think()
	_use_skills(enemies)
	_place_ward(enemies)
	_apply_orders()


func _nearby_rune(dist: float):
	var best = null
	var best_d := dist
	# 떨어진 금화도 가까우면 줍는다.
	for c in get_tree().get_nodes_in_group("coins"):
		var dc: float = hero.global_position.distance_to(c.global_position)
		if dc < minf(dist, 450.0) and dc < best_d:
			best_d = dc
			best = c.global_position
	var rm = get_tree().get_first_node_in_group("runes")
	if rm == null:
		return best
	for s in rm.active():
		var d: float = hero.global_position.distance_to(s.pos)
		if d < best_d:
			best_d = d
			best = s.pos
	return best


# ---- 사람이 하는 아군 돕기 ----

const RESCUE_RANGE := 2600.0


## [사람 아군, 때리는 적 영웅] 또는 null. 최근 2.5초 안에 적 영웅에게 맞았고 가까이 있을 때.
func _player_in_danger():
	if manager == null:
		return null
	var ph = manager.player_heroes.get(hero.team)
	if ph == null or not is_instance_valid(ph) or ph == hero or ph.is_dead:
		return null
	if hero.global_position.distance_to(ph.global_position) > RESCUE_RANGE:
		return null
	var now := Unit.now()
	var best = null
	var best_t := now - 2.5
	for pair in ph.valid_attackers():
		var u = pair[0]
		if u is Hero and pair[1] > best_t and Targeting.is_valid(u, hero.team, Enums.TargetTeam.ENEMY):
			best_t = pair[1]
			best = u
	if best == null:
		return null
	return [ph, best]


# ---- 신호(핑) ----

## 신호마다 한 번만 따를지 정한다 (id -> bool).
var _ping_choice: Dictionary = {}


func _ping_near(kind: String, dist: float):
	if manager == null:
		return null
	for p in manager.pings_for(hero.team):
		if p.kind == kind and hero.global_position.distance_to(p.pos) < dist:
			return p
	return null


## 따르기로 한 공격·모여 신호 (없으면 null). 멀수록, 체력이 낮을수록, 겁이 많을수록 덜 따른다.
func _accepted_ping(hp: float):
	if manager == null:
		return null
	for p in manager.pings_for(hero.team):
		if p.kind == "danger":
			continue
		if not _ping_choice.has(p.id):
			var d: float = hero.global_position.distance_to(p.pos)
			var chance: float = (0.85 if p.kind == "gather" else 0.7) * (0.6 + 0.6 * hero.data.ai_aggression)
			chance *= clampf(1.3 - d / 3500.0, 0.2, 1.0)
			if hp < 0.4:
				chance *= 0.3
			_ping_choice[p.id] = rng.randf() < chance
		if _ping_choice[p.id] and hp >= 0.3:
			return p
	return null


func follows_ping(id: int) -> bool:
	return _ping_choice.get(id, false)


## 와드가 있으면 지나가는 풀숲에 꽂는다 (이미 우리 와드가 근처에 있으면 빼고).
func _place_ward(enemies: Array) -> void:
	var slot: int = hero.inventory.find("ward")
	if slot < 0 or not enemies.filter(func(e): return e is Hero).is_empty():
		return
	if Bushes.index_at(hero.global_position) < 0:
		return
	for w in get_tree().get_nodes_in_group("wards"):
		if w.team == hero.team and w.global_position.distance_to(hero.global_position) < 500.0:
			return
	var shop := _shop()
	if shop != null:
		shop.use_item(hero, slot)


# ---- 아이템 ----

func _shop() -> ShopManager:
	return manager.shop if manager != null else null


## 기지에 있거나 죽어 있으면 정해 둔 순서대로 산다.
func _shop_if_possible() -> void:
	var shop := _shop()
	if shop == null or not shop.can_shop(hero):
		return
	for i in 12:
		var next := next_purchase()
		if next == null:
			break
		var r := shop.buy(hero, next.id)
		if r == ShopManager.Result.NO_SPACE and _sell_a_potion():
			r = shop.buy(hero, next.id)
		if r != ShopManager.Result.OK:
			break
		bought.append(next.id)
	if hero.level < POTION_LEVEL_LIMIT:
		while hero.inventory.count_of("health_potion") < 2 and shop.buy(hero, "health_potion") == ShopManager.Result.OK:
			bought.append("health_potion")
	# 지원 역할은 감시 와드를 챙긴다.
	if role == "support" and hero.inventory.count_of("ward") == 0 and shop.buy(hero, "ward") == ShopManager.Result.OK:
		bought.append("ward")


func _sell_a_potion() -> bool:
	for i in InventoryComponent.SIZE:
		var it: ItemData = hero.inventory.item_at(i)
		if it != null and it.consumable:
			return _shop().sell(hero, i) == ShopManager.Result.OK
	return false


## 지금 살 아이템: 순서상 아직 없는 첫 완성품을 바로 살 수 있으면 그것, 아니면 살 수 있는 재료.
func next_purchase() -> ItemData:
	var shop := _shop()
	if shop == null:
		return null
	for fid in hero.data.ai_build:
		var f := ItemManager.get_item(fid)
		if f == null or hero.inventory.count_of(fid) > 0:
			continue
		var step = _step_toward(f, 0)
		if step != null:
			return step
		return null
	# 아이템을 다 갖췄으면 남는 골드로 영구 비약을 마신다 (공격형은 힘·마력, 번갈아 생명).
	return _next_elixir()


func _next_elixir() -> ItemData:
	var drunk := 0
	for n in hero.elixirs.values():
		drunk += int(n)
	var main := "arcane_elixir" if hero.stats.get_stat("ability_power") > hero.stats.get_stat("attack") else "strength_elixir"
	var ids := [main, "vitality_elixir", main, "guard_elixir"]
	return ItemManager.get_item(ids[drunk % ids.size()])


func _step_toward(item: ItemData, depth: int):
	if depth > 4:
		return null
	var plan := _shop().check_buy(hero, item)
	if plan.result == ShopManager.Result.OK:
		return item
	if plan.result == ShopManager.Result.LIMIT or plan.result == ShopManager.Result.NOT_IN_SHOP:
		return null
	for cid in item.components:
		if hero.inventory.count_of(cid) >= item.components.count(cid):
			continue
		var c := ItemManager.get_item(cid)
		if c == null:
			continue
		var step = _step_toward(c, depth + 1)
		if step != null:
			return step
	return null


## 싸움이 없고 골드가 충분히 모였으면 기지로 쇼핑하러 간다.
func _wants_to_shop() -> bool:
	if hero.gold < SHOP_GOLD_TRIGGER or _shop() == null:
		return false
	for fid in hero.data.ai_build:
		if hero.inventory.count_of(fid) == 0:
			return true
	# 다 갖췄으면 비약 값만큼 모였을 때 기지로 간다.
	var e := _next_elixir()
	return e != null and _shop().check_buy(hero, e).price <= hero.gold and not _shop().can_shop(hero)


func _drink_if_needed(hp: float) -> void:
	var shop := _shop()
	if shop == null or hp >= POTION_HP or hero.status.has("potion_heal") or shop.can_shop(hero):
		return
	var slot: int = hero.inventory.find("health_potion")
	if slot >= 0:
		shop.use_item(hero, slot)


## 역할에 따라 할 일을 정한다 (적 영웅·몬스터가 눈앞에 없을 때).
## 사냥꾼: 자기 진영 던전, 돌격: 중앙 → 강하면 상대 진영 던전, 지원: 돌격(없으면 체력이 낮은 아군) 곁.
func _role_think() -> void:
	match role:
		"support":
			var buddy = _buddy()
			if buddy != null:
				objective = buddy
				_set_state(State.FOLLOW if hero.global_position.distance_to(buddy.global_position) > FOLLOW_DISTANCE else State.IDLE)
				return
		"fighter":
			var spot = _pick_camp(["center", "enemy" if _stronger_than_enemy() else "own", "own"])
			if spot != null:
				objective = spot
				_set_state(State.FARM)
				return
		_:
			var spot = _pick_camp(["own", "center"])
			if spot != null:
				objective = spot
				_set_state(State.FARM)
				return
	# 초반에 갈 사냥터가 없으면(아직 안 나왔거나 다 잡음) 상대 진영을 돌아다니지 말고 우리 쪽 캠프 옆에서 기다린다.
	if hero.level < 6:
		var wait = _nearest_own_camp()
		if wait != null:
			objective = wait
			_set_state(State.FOLLOW if hero.global_position.distance_to(wait) > 220.0 else State.IDLE)
			return
	objective = null
	_set_state(State.MOVE)


func _nearest_own_camp():
	var mm = manager.monster_manager if manager != null else null
	if mm == null:
		return null
	var best = null
	var best_d := INF
	for camp in mm.camps:
		var c: CampData = camp.data
		if c.wave_interval > 0.0 or c.power_tier > 1 or c.is_final_boss or mm.is_boss_camp(camp):
			continue
		if _camp_side({"position": c.position, "wave": false}) != "own":
			continue
		var d: float = hero.global_position.distance_to(c.position)
		if d < best_d:
			best_d = d
			best = c.position + (home - c.position).normalized() * 120.0
	return best


## 진영별 사냥터 중 가까운 곳. order 는 "own"(자기 진영), "center"(중앙), "enemy"(상대 진영) 순서의 우선순위.
func _pick_camp(order: Array):
	var mm = manager.monster_manager if manager != null else null
	if mm == null:
		return null
	for side in order:
		var best = null
		var best_d := INF
		for c in mm.farm_camps():
			if _camp_side(c) != side:
				continue
			# 센 던전(용의 둥지)은 레벨이 충분할 때만 사냥하러 간다.
			if int(c.get("tier", 1)) > 1 and hero.level < 3 + int(c.tier) * 2:
				continue
			var d: float = hero.global_position.distance_to(c.position)
			if d < best_d:
				best_d = d
				best = c.position
		if best != null:
			return best
	return null


func _camp_side(c: Dictionary) -> String:
	if c.wave:
		return "center"
	var mine: float = c.position.distance_to(home)
	var enemy_home: Vector2 = rally_point * 2.0 - home
	var theirs: float = c.position.distance_to(enemy_home)
	if absf(mine - theirs) < 200.0:
		return "center"
	return "own" if mine < theirs else "enemy"


func _stronger_than_enemy() -> bool:
	if manager == null or manager.hero_manager == null:
		return false
	var mine := 0.0
	var theirs := 0.0
	var n1 := 0
	var n2 := 0
	for h in manager.hero_manager.heroes:
		if h.team == hero.team:
			mine += h.level
			n1 += 1
		else:
			theirs += h.level
			n2 += 1
	# 평균 레벨이 1 이상 높을 때만 상대 진영으로 쳐들어간다.
	return n2 == 0 or mine / maxf(1, n1) >= theirs / maxf(1, n2) + 1.0


## 지원 역할이 곁을 지킬 아군: 체력이 절반 아래인 아군이 있으면 그 아군, 아니면 돌격 역할 AI.
func _buddy():
	if manager == null:
		return null
	var allies: Array = manager.allies_of(hero)
	var weakest = null
	for a in allies:
		if a.health.ratio() < 0.5 and (weakest == null or a.health.ratio() < weakest.health.ratio()):
			weakest = a
	if weakest != null:
		return weakest
	for a in allies:
		if a.controller is AIController and a.controller.role == "fighter":
			return a
	return allies[0] if not allies.is_empty() else null


func _help_range() -> float:
	return SUPPORT_HELP_RANGE if role == "support" else profile.sight_range * 1.3


## 적 영웅이 없을 때 공격할 몬스터: 우리 팀을 공격 중인 몬스터, 팀 계획의 보스,
## 그 밖에 눈에 보이는 보스가 아닌 몬스터. 체력이 적은 것부터.
func _monster_target(enemies: Array, help_target, plan: Dictionary):
	if help_target is Monster:
		return help_target
	var plan_boss = plan.get("target") if plan.get("kind", "") == "boss" else null
	var best = null
	var best_score := INF
	for e in enemies:
		if not (e is Monster):
			continue
		var aggro_on_us: bool = e.target != null and is_instance_valid(e.target) and e.target.team == hero.team
		if e.is_boss() and not aggro_on_us and e != plan_boss:
			continue
		# 지원 역할은 곁을 지키는 아군 근처의 몬스터만 잡는다.
		if role == "support" and not aggro_on_us:
			var buddy = _buddy()
			if buddy != null and buddy.global_position.distance_to(e.global_position) > 500.0:
				continue
		var score: float = e.health.hp + hero.global_position.distance_to(e.global_position)
		if aggro_on_us:
			score -= 5000.0
		if e == plan_boss:
			score -= 10000.0
		if score < best_score:
			best_score = score
			best = e
	return best


func _nearby_allies(dist: float) -> int:
	if manager == null:
		return 0
	var n := 0
	for a in manager.allies_of(hero):
		if a.global_position.distance_to(hero.global_position) <= dist:
			n += 1
	return n


## 싸움 힘: 레벨 × (체력 비율의 절반 + 0.5)
static func _power(u) -> float:
	return float(u.level) * (0.5 + 0.5 * u.health.ratio())


## 보이는 적 영웅의 힘이 나와 가까운 아군(600 안)의 힘보다 1.5배 넘게 크면 true.
func _outmatched(hero_enemies: Array) -> bool:
	var theirs := 0.0
	for e in hero_enemies:
		if e is Hero:
			theirs += _power(e)
	var mine := _power(hero)
	if manager != null:
		for a in manager.allies_of(hero):
			if a.global_position.distance_to(hero.global_position) <= 600.0:
				mine += _power(a)
	return theirs > mine * 1.5


## 가까운 적이 나보다 체력 비율이 낮으면(이기고 있으면) 물러나지 않는다.
func _can_finish(enemies: Array, my_hp: float) -> bool:
	for e in enemies:
		if e.health.ratio() < my_hp * 0.85 and hero.global_position.distance_to(e.global_position) < hero.attack.attack_range + 200.0:
			return true
	return false


func _choose_target(enemies: Array, help_target = null):
	var best = null
	var best_score := INF
	var focus = manager.focus_target(hero.team) if manager != null and profile.focus_fire else null
	var hm = manager.hero_manager if manager != null else null
	var enemy_home: Vector2 = rally_point * 2.0 - home
	for e in enemies:
		# 상대 우물 안의 적은 쫓지 않는다. 우물 근처(600)도 거의 다 잡은 적이 아니면 쫓지 않는다.
		if hm != null and hm.in_enemy_fountain(hero, e.global_position, 40.0):
			continue
		if hm != null and hm.in_enemy_fountain(hero, e.global_position, 600.0) and e.health.ratio() > 0.3 and e != help_target:
			continue
		# 초반(4레벨 전)에는 상대 진영 깊숙이 있는 적을 쫓아가지 않고 사냥에 집중한다.
		if hero.level < 4 and e != help_target and e.health.ratio() > 0.4 and e.global_position.distance_to(enemy_home) < e.global_position.distance_to(home) * 0.7:
			continue
		var score: float = hero.global_position.distance_to(e.global_position) + e.health.ratio() * 300.0
		if e == target:
			score -= 120.0
		if e == help_target:
			score -= 150.0
		if e == focus:
			score -= 250.0
		if score < best_score:
			best_score = score
			best = e
	return best


func _apply_orders() -> void:
	match state:
		State.RETREAT:
			hero.attack_order = null
			hero.move_input = Vector2.ZERO
			hero.nav_goal = home
		State.CHASE, State.ATTACK:
			hero.nav_goal = null
			hero.move_input = Vector2.ZERO
			hero.attack_order = target
		State.MOVE:
			hero.attack_order = null
			hero.move_input = Vector2.ZERO
			if hero.nav_goal == null:
				hero.nav_goal = _roam_point()
		State.FOLLOW:
			hero.attack_order = null
			hero.move_input = Vector2.ZERO
			var p: Vector2 = objective.global_position + _side_offset(objective) if objective is Node2D else objective
			var goal: Vector2 = _reachable(p)
			if hero.nav_goal == null or hero.nav_goal.distance_to(goal) > 60.0:
				hero.nav_goal = goal
		State.IDLE:
			hero.attack_order = null
			hero.move_input = Vector2.ZERO
			hero.nav_goal = null
		State.FARM:
			hero.attack_order = null
			hero.move_input = Vector2.ZERO
			hero.nav_goal = _reachable(objective)
		State.BOSS_FIGHT:
			hero.move_input = Vector2.ZERO
			hero.nav_goal = null
			hero.attack_order = objective
		State.BUY_ITEM:
			hero.attack_order = null
			hero.move_input = Vector2.ZERO
			hero.nav_goal = home


## 따라가는 아군의 뒤쪽 옆에 선다.
func _side_offset(buddy) -> Vector2:
	var back: Vector2 = (home - buddy.global_position).normalized() * 80.0
	return back + back.orthogonal().normalized() * 70.0


## 할 일이 없으면 맵 중앙을 거쳐 상대 진영 쪽을 돌아다니며 적을 찾는다.
func _roam_point() -> Vector2:
	if hero.global_position.distance_to(rally_point) > 300.0:
		return _reachable(rally_point + Vector2(rng.randf_range(-150, 150), rng.randf_range(-150, 150)))
	var toward_enemy: Vector2 = (rally_point - home).normalized()
	return _reachable(rally_point + toward_enemy * rng.randf_range(100, 500) + Vector2(0, rng.randf_range(-450, 450)))


## 장애물 안이나 맵 밖의 지점은 걸어갈 수 있는 가장 가까운 곳으로 옮긴다.
func _reachable(p: Vector2) -> Vector2:
	var nav: NavigationAgent2D = hero.nav
	if nav == null or NavigationServer2D.map_get_iteration_id(nav.get_navigation_map()) == 0:
		return p
	var q := NavigationServer2D.map_get_closest_point(nav.get_navigation_map(), p)
	# 길찾기 맵이 덜 준비되면 엉뚱한 곳(원점 근처)이 나올 수 있다.
	if q.distance_to(p) > 600.0:
		return p
	return q


func _use_skills(enemies: Array, on_beat := false) -> void:
	var caster: SkillCaster = hero.skill_caster
	if Beat.has_beat(hero) and not on_beat:
		# 박자가 오면 그때 쓴다.
		_beat_enemies = enemies
		return
	for slot in 4:
		var s := caster.get_skill(slot)
		if s == null or caster.cooldowns[slot] > 0.0:
			continue
		if caster.is_recasting(slot):
			# 연타(조건 없는 재사용)는 대상을 향해 쓴다.
			var raim := CastAim.new()
			if s.recast_requires == "" and s.target_mode == Enums.TargetMode.DIRECTION and is_instance_valid(target) and not target.is_dead:
				raim = _aim_at(s, target)
			if _wants_recast(s) and caster.cast(slot, raim) == Enums.CastResult.OK:
				return
			continue
		if not hero.mana.has(caster.mana_cost(slot)):
			continue
		if s.requires_gauge > 0.0 and hero.gauge < s.requires_gauge:
			continue
		if _revive_skill(s):
			if ReviveEffect.candidate(hero, 0.0) != null and caster.cast(slot, CastAim.new()) == Enums.CastResult.OK:
				return
			continue
		if not _special_ok(s):
			continue
		var aim := _aim_for(s, enemies)
		if aim == null:
			continue
		if rng.randf() > profile.skill_use_chance:
			continue
		if caster.cast(slot, aim) == Enums.CastResult.OK:
			return


func _revive_skill(s: SkillData) -> bool:
	for e in s.effects:
		if e is ReviveEffect:
			return true
	return false


## 특별한 효과가 있는 스킬을 지금 써도 되는지: 되감기는 3초 전보다 체력이 크게 줄었을 때만 (도망칠 때는 조금만 줄어도).
func _special_ok(s: SkillData) -> bool:
	for e in s.effects:
		if e is RewindEffect and e.to_caster:
			return RewindEffect.worth_it(hero, e.seconds, 0.1 if state == State.RETREAT else 0.2)
	return true


## 시간 역행처럼 쓰러짐을 막아 주는 스킬인지
static func _is_guard_skill(s: SkillData) -> bool:
	for e in s.effects:
		if e is ApplyStatusEffect and e.status != null and e.status.id == RewindEffect.GUARD_STATUS:
			return true
	return false


## 재사용을 쓸지: 표식 이동은 싸우는 중에, 분신·연결 이동은 도망칠 때. 사슬 내리꽂기는 싸우는 중이면 바로.
func _wants_recast(s: SkillData) -> bool:
	var d = TeleportEffect.find_destination(hero, s.recast_requires) if s.recast_requires != "" else null
	for e in s.recast_effects:
		if e is MarkTargetEffect:
			return d != null and (state == State.ATTACK or state == State.CHASE or hero.global_position.distance_to(d.global_position) < 260.0)
	if s.recast_requires.begins_with("mark:"):
		return d != null and (state == State.ATTACK or state == State.CHASE) and d.health.ratio() < 0.75
	if s.recast_requires.begins_with("summon:") or s.recast_requires.begins_with("link:"):
		return d != null and state == State.RETREAT and d.global_position.distance_to(home) < hero.global_position.distance_to(home)
	# 연타: 싸우는 중이고 대상이 닿는 거리에 있을 때
	if not (state == State.ATTACK or state == State.CHASE) or not is_instance_valid(target) or target.is_dead:
		return false
	return hero.global_position.distance_to(target.global_position) <= s.reach() + target.radius + 30.0


## 받아치기 스킬인지 (자신에게 parry_effects 가 있는 상태를 건다)
static func _is_parry(s: SkillData) -> bool:
	for e in s.effects:
		if e is ApplyStatusEffect and e.to_caster and e.status != null and not e.status.parry_effects.is_empty():
			return true
	return false


## 받아치기: 가까운 적이 나를 때리려는 중일 때 쓴다.
func _parry_aim() -> CastAim:
	for e in Targeting.in_radius(get_tree(), hero.global_position, 320.0, hero.team, Enums.TargetTeam.ENEMY):
		if e.attack_order == hero and (e.attack.is_winding_up() or Unit.now() - hero.last_damaged_time < 0.6):
			return CastAim.new()
	return null


func _aim_for(s: SkillData, enemies: Array) -> CastAim:
	var pos: Vector2 = hero.global_position
	var hp: float = hero.health.ratio()
	var nearest = null
	var nd0 := INF
	for e in Targeting.in_radius(get_tree(), pos, 2000.0, hero.team, Enums.TargetTeam.ENEMY):
		var d0: float = pos.distance_to(e.global_position)
		if d0 < nd0 and FogOfWar.team_can_see(hero.team, e):
			nd0 = d0
			nearest = e
	var nd: float = pos.distance_to(nearest.global_position) if nearest != null else INF
	if _is_parry(s):
		return _parry_aim()
	match s.ai_use:
		Enums.AIUse.SONG:
			return CastAim.new() if _wants_song_change(s) else null
		Enums.AIUse.ESCAPE:
			var danger := state == State.RETREAT and nd < 450.0
			var too_close: bool = hero.attack.is_ranged and nd < 170.0
			if not (danger or too_close):
				return null
			var away: Vector2 = (pos - nearest.global_position).normalized()
			var to_home := (home - pos).normalized()
			return CastAim.toward((away * 0.7 + to_home * 0.3).normalized())
		Enums.AIUse.SUPPORT:
			var ally = _ally_in_need(s)
			if ally == null:
				return null
			if _is_guard_skill(s):
				# 시간 역행: 막 맞고 있는, 곧 쓰러질 것 같은 아군에게만
				if ally.health.ratio() > 0.4 or ally.status.has(RewindEffect.GUARD_STATUS) or Unit.now() - ally.last_damaged_time > 1.5:
					return null
			if s.target_mode == Enums.TargetMode.UNIT:
				return CastAim.at_unit(ally)
			if s.target_mode == Enums.TargetMode.POINT:
				return CastAim.at_point(ally.global_position)
			return CastAim.new()
		Enums.AIUse.SUMMON:
			if nd > 700.0 and not (is_instance_valid(target) and target is Monster):
				return null
			if s.target_mode == Enums.TargetMode.POINT and nearest != null:
				return CastAim.at_point(pos + (nearest.global_position - pos).limit_length(s.cast_range))
			return CastAim.new()
		Enums.AIUse.DEFENSE:
			var hurt_now: bool = Unit.now() - hero.last_damaged_time < 1.0
			if (hp < 0.75 and nd < 450.0) or (hurt_now and hp < 0.9 and nd < 300.0):
				return CastAim.new()
			return null
	if target == null or not is_instance_valid(target) or target.is_dead:
		return null
	var d: float = pos.distance_to(target.global_position)
	if d > s.reach() + target.radius:
		return null
	if s.ai_use == Enums.AIUse.ENGAGE and d < hero.attack.attack_range * 0.8:
		return null
	# 도약(거인의 도약)은 적 영웅에게 뛰어들어 싸움을 연다.
	var leap := _has_leap(s)
	if leap and not (target is Hero):
		return null
	if s.max_rank <= 3 and profile.smart_ultimate and not leap:
		# 궁극기: 상대 체력이 줄었거나 내가 위험할 때 쓴다.
		if target.health.ratio() > 0.65 and hp > 0.4:
			return null
	return _aim_at(s, target)


func _has_leap(s: SkillData) -> bool:
	for e in s.effects:
		if e is LeapEffect:
			return true
	return false


## 노래 바꾸기: 다친 아군이 있으면 진혼곡, 싸우는 중이면 전쟁가, 그 밖에(이동·추격) 행진곡.
func desired_song() -> int:
	var hurt := 0
	for u in Targeting.in_radius(get_tree(), hero.global_position, 550.0, hero.team, Enums.TargetTeam.ALLY):
		if u is Hero and u.health.ratio() < 0.55:
			hurt += 1
	if hurt > 0 and (state == State.RETREAT or hero.health.ratio() < 0.55 or hurt >= 2):
		return 1
	if state == State.ATTACK or state == State.BOSS_FIGHT:
		return 2
	if target != null and is_instance_valid(target) and target is Hero and hero.global_position.distance_to(target.global_position) < 500.0:
		return 2
	if hurt > 0:
		return 1
	return 0


func _wants_song_change(s: SkillData) -> bool:
	for e in s.effects:
		if e is SongEffect:
			return SongEffect.current_index(hero) != desired_song()
	return false


## 지원 스킬을 줄 아군(자신 포함): 사거리 안에서 체력 비율이 가장 낮고 70% 아래인 아군.
## 자신을 중심으로 퍼지는 스킬은 범위 안 아군 중에서 고른다.
func _ally_in_need(s: SkillData):
	var reach: float = s.cast_range if s.target_mode != Enums.TargetMode.SELF else maxf(s.radius, 1.0)
	var best = null
	for u in Targeting.in_radius(get_tree(), hero.global_position, reach, hero.team, Enums.TargetTeam.ALLY):
		if not (u is Hero) or u.health.ratio() >= SUPPORT_HP:
			continue
		if best == null or u.health.ratio() < best.health.ratio():
			best = u
	return best


func _aim_at(s: SkillData, t) -> CastAim:
	var pos: Vector2 = hero.global_position
	var err := deg_to_rad(rng.randf_range(-profile.aim_error_deg, profile.aim_error_deg))
	match s.target_mode:
		Enums.TargetMode.UNIT:
			return CastAim.at_unit(t)
		Enums.TargetMode.DIRECTION:
			return CastAim.toward((t.global_position - pos).rotated(err))
		Enums.TargetMode.POINT:
			var lead: Vector2 = t.velocity * 0.35
			var p: Vector2 = t.global_position + lead
			return CastAim.at_point(pos + (p - pos).rotated(err))
	return CastAim.new()
