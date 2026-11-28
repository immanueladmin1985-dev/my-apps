class_name AIManager
extends Node
## AI 조작기를 만들고 난이도를 적용한다. 팀 단위 판단(역할 배정, 집중 공격 대상, 보스 도전, "모여")도 여기서 한다.
## 각 AI 는 자기 판단을 하되, 팀 정보와 팀 계획은 이 매니저에게 묻는다.

const FOCUS_REFRESH := 0.5
const PLAN_REFRESH := 1.0
const ROLES := ["fighter", "hunter", "support"]
const GATHER_SECONDS := 15.0

var profile: AIProfile
var controllers: Array = []
var hero_manager: HeroManager
var monster_manager: MonsterManager
var shop: ShopManager
## 팀마다 플레이어가 조작하는 영웅 (없으면 null)
var player_heroes: Dictionary = {}
## 보스 레이드: 블루 팀 AI 는 준비가 되면(평균 9레벨 또는 2분 뒤) 플레이어와 상관없이 레이드 보스에 모인다.
var raid := false

var _focus: Dictionary = {}  # team -> Unit
var _focus_left := 0.0
var _plan_left := 0.0
## 팀 계획: team -> {kind: "none" | "boss" | "gather", target, pos, until}
var plans: Dictionary = {}

## 신호(핑). 명령이 아니라 참고 정보다: 아군 AI 가 각자 상황(체력·거리·성향)을 보고 따를지 정한다.
## kind: "attack"(공격) "danger"(위험·후퇴) "gather"(모여)
const PING_SECONDS := 10.0
const PING_KINDS := {"attack": "공격", "danger": "위험", "gather": "모여"}
var pings: Array = []  # {id, team, kind, pos, until}
var _ping_id := 0


func add_ping(team: int, kind: String, pos: Vector2) -> Dictionary:
	_ping_id += 1
	# 같은 팀의 같은 종류 신호는 새 것으로 바꾼다.
	pings = pings.filter(func(p): return not (p.team == team and p.kind == kind))
	var p := {"id": _ping_id, "team": team, "kind": kind, "pos": pos, "until": Unit.now() + PING_SECONDS}
	pings.append(p)
	return p


## 아직 살아 있는 우리 팀 신호
func pings_for(team: int) -> Array:
	var now := Unit.now()
	pings = pings.filter(func(p): return p.until > now)
	return pings.filter(func(p): return p.team == team)


func setup(difficulty: String, hm: HeroManager = null) -> void:
	profile = DataRegistry.ai_profile(difficulty)
	hero_manager = hm


func attach(hero, home: Vector2, rally: Vector2, seed_value := 0) -> AIController:
	var c := AIController.new()
	c.name = "AIController"
	hero.set_controller(c)
	c.setup(profile, home, rally, seed_value)
	c.manager = self
	controllers.append(c)
	return c


func set_player(team: int, hero) -> void:
	player_heroes[team] = hero


func allies_of(hero) -> Array:
	if hero_manager == null:
		return []
	return hero_manager.heroes.filter(func(h): return h != hero and h.team == hero.team and not h.is_dead)


func alive_count(team: int) -> int:
	if hero_manager == null:
		return 0
	return hero_manager.heroes.filter(func(h): return h.team == team and not h.is_dead).size()


## 팀의 집중 공격 대상: 아군 근처에서 처치하기 쉬운 적 영웅.
func focus_target(team: int):
	var t = _focus.get(team)
	if t != null and Targeting.is_valid(t, team, Enums.TargetTeam.ENEMY) and FogOfWar.team_can_see(team, t):
		return t
	return null


## 팀 안의 AI 에게 역할을 나눠 준다. 플레이어가 있으면 플레이어 영웅의 선호 역할을 먼저 뺀다.
func assign_roles(team: int) -> void:
	var free: Array = ROLES.duplicate()
	var player = player_heroes.get(team)
	if player != null and free.has(player.data.preferred_role):
		free.erase(player.data.preferred_role)
	var ais: Array = controllers.filter(func(c): return c.hero.team == team)
	var unassigned: Array = []
	for c in ais:
		var pref: String = c.hero.data.preferred_role
		if free.has(pref):
			c.role = pref
			free.erase(pref)
		else:
			unassigned.append(c)
	for c in unassigned:
		c.role = free.pop_front() if not free.is_empty() else c.hero.data.preferred_role


func plan_for(team: int) -> Dictionary:
	var p: Dictionary = plans.get(team, {})
	if p.get("kind", "") in ["gather", "retreat"] and Unit.now() > p.until:
		plans[team] = {"kind": "none"}
		return plans[team]
	if p.get("kind", "") == "boss" and (not is_instance_valid(p.target) or p.target.is_dead):
		plans[team] = {"kind": "none"}
		return plans[team]
	return p


## "모여!": 팀 AI 가 GATHER_SECONDS 동안 pos 로 모인다.
func request_gather(team: int, pos: Vector2) -> void:
	plans[team] = {"kind": "gather", "pos": pos, "until": Unit.now() + GATHER_SECONDS}


## "후퇴하자"(빠른 대화): 팀 AI 가 seconds 동안 우물 쪽으로 물러난다 (거의 다 잡은 적이 있으면 마무리한다).
func request_retreat(team: int, seconds: float) -> void:
	plans[team] = {"kind": "retreat", "until": Unit.now() + seconds}


## 팀이 보스에 도전할 준비가 됐는지: 2명 이상 살아 있고 평균 체력 50% 이상.
## 중립 보스는 평균 6레벨, 최종 보스는 평균 8레벨 이상. 상대 팀이 1명 이하만 살아 있으면 레벨과 상관없이 도전한다.
func team_boss_ready(team: int, boss) -> bool:
	if hero_manager == null:
		return false
	var mates: Array = []
	for h in hero_manager.heroes:
		if h.team == team and not h.is_dead:
			mates.append(h)
	if mates.size() < 2:
		return false
	var hp := 0.0
	var lv := 0.0
	for m in mates:
		hp += m.health.ratio()
		lv += m.level
	hp /= mates.size()
	lv /= mates.size()
	if hp < 0.5:
		return false
	var enemy_team: int = Enums.Team.RED if team == Enums.Team.BLUE else Enums.Team.BLUE
	if alive_count(enemy_team) <= 1:
		return true
	return lv >= (8.0 if boss.is_final_boss() else 6.0)


func _update_plan(team: int) -> void:
	var p := plan_for(team)
	if p.get("kind", "") in ["gather", "retreat"]:
		return
	if monster_manager == null:
		plans[team] = {"kind": "none"}
		return
	if raid:
		_update_raid_plan(team, p)
		return
	# 플레이어 팀은 플레이어가 보스를 공격하기 시작하면 함께 도전한다.
	var player = player_heroes.get(team)
	if player != null and is_instance_valid(player) and not player.is_dead:
		var t = player.attack_order
		if t is Monster and t.is_boss() and not t.is_dead:
			plans[team] = {"kind": "boss", "target": t}
		elif p.get("kind", "") == "boss" and player.global_position.distance_to(p.target.global_position) < 900.0:
			pass
		else:
			plans[team] = {"kind": "none"}
		return
	if p.get("kind", "") == "boss" and team_boss_ready_keep(team):
		return
	var fb = monster_manager.final_boss()
	if fb != null and team_boss_ready(team, fb):
		plans[team] = {"kind": "boss", "target": fb}
		return
	for b in monster_manager.bosses():
		if not b.is_final_boss() and team_boss_ready(team, b):
			plans[team] = {"kind": "boss", "target": b}
			return
	plans[team] = {"kind": "none"}


## 보스 레이드의 팀 계획: 레이드 보스가 나왔고 준비가 됐거나 플레이어가 보스를 공격 중이면 보스, 아니면 사냥.
func _update_raid_plan(team: int, p: Dictionary) -> void:
	var fb = monster_manager.final_boss()
	if fb == null:
		plans[team] = {"kind": "none"}
		return
	var player = player_heroes.get(team)
	var player_on_boss: bool = player != null and is_instance_valid(player) and not player.is_dead and player.attack_order == fb
	if player_on_boss or raid_ready(team) or (p.get("kind", "") == "boss" and team_boss_ready_keep(team)):
		# 보스를 지키는 졸개(얼음 파편)가 있으면 그것부터 부순다.
		var add = shield_add_for(fb, team)
		plans[team] = {"kind": "boss", "target": add if add != null else fb}
		return
	plans[team] = {"kind": "none"}


## 보스를 지키는 졸개 중 우리 팀에서 가장 가까운 것 (없으면 null)
func shield_add_for(boss, team: int):
	if boss == null or not is_instance_valid(boss) or not boss.is_shielded() or hero_manager == null:
		return null
	var mates: Array = hero_manager.team_heroes(team).filter(func(h): return not h.is_dead)
	var best = null
	var bd := INF
	for m in get_tree().get_nodes_in_group("raid_adds"):
		if m.is_dead or m.data == null or not m.data.shields_boss or m.add_owner != boss:
			continue
		var d := INF
		for h in mates:
			d = minf(d, h.global_position.distance_to(m.global_position))
		if d < bd:
			bd = d
			best = m
	return best


## 보스 레이드에서 보스에 도전할 준비: 2명 이상 살아 있고, 평균 레벨이 9 이상이거나 2분이 지났다.
func raid_ready(team: int) -> bool:
	if alive_count(team) < 2 or hero_manager == null:
		return false
	var elapsed: float = monster_manager.elapsed if monster_manager != null else 0.0
	if elapsed >= MatchConfig.RAID_ENGAGE_TIME:
		return true
	var lv := 0.0
	var n := 0
	for h in hero_manager.team_heroes(team):
		lv += h.level
		n += 1
	return n > 0 and lv / n >= MatchConfig.RAID_ENGAGE_LEVEL


## 이미 도전 중이면 2명 이상 살아 있는 동안 계속한다.
func team_boss_ready_keep(team: int) -> bool:
	return alive_count(team) >= 2


func _physics_process(delta: float) -> void:
	if Net.is_client():
		return
	_plan_left -= delta
	if _plan_left <= 0.0:
		_plan_left = PLAN_REFRESH
		for team in [Enums.Team.BLUE, Enums.Team.RED]:
			_update_plan(team)
	_focus_left -= delta
	if _focus_left > 0.0 or hero_manager == null:
		return
	_focus_left = FOCUS_REFRESH
	for team in [Enums.Team.BLUE, Enums.Team.RED]:
		_focus[team] = _pick_focus(team)


func _pick_focus(team: int):
	var best = null
	var best_score := INF
	var mates: Array = hero_manager.heroes.filter(func(h): return h.team == team and not h.is_dead)
	if mates.is_empty():
		return null
	for e in hero_manager.heroes:
		if not Targeting.is_valid(e, team, Enums.TargetTeam.ENEMY) or not FogOfWar.team_can_see(team, e):
			continue
		var near := INF
		for m in mates:
			near = minf(near, m.global_position.distance_to(e.global_position))
		if near > 700.0:
			continue
		# 체력이 적고 아군과 가까운 적일수록 점수가 낮다(우선).
		var score: float = e.health.hp + near * 0.8
		if score < best_score:
			best_score = score
			best = e
	return best


## 최근에 아군 영웅을 때린 적. 아군 지원에 쓴다.
func attacker_of_allies(hero, window := 2.0):
	var now := Unit.now()
	var best = null
	var best_t := now - window
	for a in allies_of(hero):
		for pair in a.valid_attackers():
			var u = pair[0]
			var t: float = pair[1]
			if t > best_t and Targeting.is_valid(u, hero.team, Enums.TargetTeam.ENEMY) and FogOfWar.team_can_see(hero.team, u):
				best_t = t
				best = u
	return best
