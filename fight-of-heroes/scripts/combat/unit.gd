class_name Unit
extends CharacterBody2D
## 영웅·몬스터·보스·소환수가 함께 쓰는 기반.
## 조작(플레이어 또는 AI)은 move_input, attack_order, nav_goal 만 정하고, 실제 행동은 여기서 한다.

signal died(killer)
signal respawned

@export var team: int = Enums.Team.NEUTRAL
@export var radius: float = 16.0

var display_name := ""
var is_dead := false
var targetable := true
var facing := Vector2.RIGHT

## 조작 명령
var move_input := Vector2.ZERO  # 길이 0~1
var attack_order = null  # 공격할 유닛
var nav_goal = null  # Vector2 또는 null

## 상태 기록 (AI 판단과 시험에 쓴다)
var last_damaged_time := -100.0
var recent_attackers: Dictionary = {}  # Unit -> 마지막으로 때린 시각
var stuck_time := 0.0
var max_stuck_time := 0.0
var wants_move := false

var _dash: Dictionary = {}
var _prune_left := 1.0
const ATTACKER_MEMORY := 15.0
## 시전 준비 동작으로 멈춰 있는 남은 시간
var cast_lock_left := 0.0
## 돌진할 때마다 1 씩 늘어난다. 따라가던 투사체가 이 값이 바뀌면 대상을 놓친다.
var dash_count := 0
## 와이파이 대전 번호와, 참가자 화면에서 따라갈 위치 (방장이 보낸 위치)
var net_id := -1
var net_pos = null
## 이 시각까지는 풀숲에 있어도 드러난다 (공격·스킬을 쓰면)
var revealed_until := -100.0
## 마지막 돌진(밀려남 포함)이 벽에 막혀 끝났는지
var last_dash_blocked := false
## 쌓기 (냉기·표식 등): key -> {"v": 값, "until": 사라지는 시각(0 이면 계속)}
var stacks: Dictionary = {}
## 몸 크기 배율 (거신의 성장). 그림은 이 배율로, 충돌 반지름은 조금만 커진다.
var size_scale := 1.0
var _base_radius := -1.0
const SIZE_COLLISION_PART := 0.6
## 받아치기로 막아 낸 횟수 (시험·기록용)
var parry_count := 0

@onready var stats: StatsComponent = $Stats
@onready var health: HealthComponent = $Health
@onready var mana: ManaComponent = $Mana
@onready var status: StatusEffectContainer = $Status
@onready var attack: AttackComponent = $Attack
@onready var nav: NavigationAgent2D = get_node_or_null("NavAgent")


func _ready() -> void:
	add_to_group("units")
	collision_layer = 2
	collision_mask = 1
	motion_mode = CharacterBody2D.MOTION_MODE_FLOATING


## 게임 시간(초). 물리 프레임 수로 세므로 시험을 빠르게 돌려도 게임 안의 시간과 맞는다.
static func now() -> float:
	return float(Engine.get_physics_frames()) / Engine.physics_ticks_per_second


func can_move() -> bool:
	return not is_dead and _dash.is_empty() and cast_lock_left <= 0.0 and not status.is_stunned()


func can_act() -> bool:
	return not is_dead and _dash.is_empty() and cast_lock_left <= 0.0 and not status.is_stunned()


func is_dashing() -> bool:
	return not _dash.is_empty()


func get_move_speed() -> float:
	return stats.get_stat("move_speed") * status.speed_multiplier()


func face_towards(pos: Vector2) -> void:
	var d := pos - global_position
	if d.length() > 1.0:
		facing = d.normalized()


func on_stunned() -> void:
	attack.cancel_windup()


func register_attacker(src) -> void:
	last_damaged_time = now()
	if src != null and is_instance_valid(src) and src != self:
		recent_attackers[src] = now()


## 지워진 유닛(처치된 몬스터 등)과 오래된 기록을 뺀다.
## 지워진 객체가 Dictionary 키로 남아 있으면 그 키로 값을 읽을 때 멈출 수 있다.
func prune_attackers() -> void:
	var old := now() - ATTACKER_MEMORY
	for u in recent_attackers.keys():
		if not is_instance_valid(u) or recent_attackers[u] < old:
			recent_attackers.erase(u)


## 유효한 공격자만 [유닛, 시각] 쌍으로 돌려준다.
func valid_attackers() -> Array:
	var out: Array = []
	for u in recent_attackers.keys():
		if is_instance_valid(u):
			out.append([u, recent_attackers[u]])
	return out


## 피해를 받은 뒤 불린다. 몬스터는 이것으로 위협(어그로)을 쌓는다.
func on_damaged(_src, _amount: float) -> void:
	pass


# ---- 쌓기 ----

func stack(key: String) -> float:
	var e = stacks.get(key)
	if e == null:
		return 0.0
	if e.until > 0.0 and now() > e.until:
		stacks.erase(key)
		return 0.0
	return e.v


## amount 만큼 쌓는다 (최대 max_v). duration 초 뒤 사라진다 (0 이면 계속). 쌓인 값을 돌려준다.
func add_stack(key: String, amount: float, max_v: float, duration := 0.0) -> float:
	var v := clampf(stack(key) + amount, 0.0, max_v if max_v > 0.0 else INF)
	set_stack(key, v, duration)
	return v


func set_stack(key: String, v: float, duration := 0.0) -> void:
	if v <= 0.0:
		stacks.erase(key)
	else:
		stacks[key] = {"v": v, "until": now() + duration if duration > 0.0 else 0.0}


## 몸 크기를 바꾼다: 그림은 k 배, 충돌 반지름은 1 + (k - 1) × 0.6 배.
func set_size_scale(k: float) -> void:
	if _base_radius < 0.0:
		_base_radius = radius
	size_scale = maxf(0.1, k)
	var c := 1.0 + (size_scale - 1.0) * SIZE_COLLISION_PART
	radius = _base_radius * c
	var shape := get_node_or_null("Collision") as Node2D
	if shape != null:
		shape.scale = Vector2(c, c)


func clear_orders() -> void:
	move_input = Vector2.ZERO
	attack_order = null
	nav_goal = null


func _physics_process(delta: float) -> void:
	if Net.is_client():
		# 참가자: 방장이 보낸 위치로 부드럽게 따라간다. 너무 멀면 바로 옮긴다.
		if net_pos != null:
			var d: float = global_position.distance_to(net_pos)
			wants_move = d > 3.0
			global_position = net_pos if d > 260.0 else global_position.lerp(net_pos, minf(1.0, delta * 14.0))
		return
	if is_dead:
		velocity = Vector2.ZERO
		wants_move = false
		return
	if cast_lock_left > 0.0:
		cast_lock_left -= delta
	_prune_left -= delta
	if _prune_left <= 0.0:
		_prune_left = 1.0
		prune_attackers()
	if not _dash.is_empty():
		_process_dash(delta)
		return
	var want := Vector2.ZERO
	# 도발: 도발한 적만 공격한다 (조작과 상관없이).
	var taunter = status.taunt_source()
	if taunter != null and Targeting.is_valid(taunter, team, Enums.TargetTeam.ENEMY):
		attack_order = taunter
	if attack_order != null and not Targeting.is_valid(attack_order, team, Enums.TargetTeam.ENEMY):
		attack_order = null
	if can_move():
		if attack_order != null:
			if attack.in_range(attack_order):
				attack.try_attack(attack_order)
			elif not attack.is_winding_up():
				want = _path_dir(attack_order.global_position)
		elif move_input.length() > 0.05:
			want = move_input.limit_length(1.0)
		elif nav_goal != null:
			if global_position.distance_to(nav_goal) <= 12.0:
				nav_goal = null
			else:
				want = _path_dir(nav_goal)
	if want != Vector2.ZERO:
		attack.cancel_windup()
		facing = want.normalized()
	wants_move = want.length() > 0.05
	velocity = want * get_move_speed()
	if can_move():
		velocity += _separation() * 90.0
	var before := global_position
	move_and_slide()
	_track_stuck(before, delta)


## 같은 팀 유닛끼리 겹치지 않도록 서로 살짝 밀어낸다.
func _separation() -> Vector2:
	var push := Vector2.ZERO
	for u in get_tree().get_nodes_in_group("units"):
		if u == self or u.is_dead or u.team != team:
			continue
		var d: Vector2 = global_position - u.global_position
		var min_d: float = (radius + u.radius) * 1.1
		var len := d.length()
		if len < min_d:
			if len < 0.01:
				d = Vector2.from_angle(float(get_instance_id() % 628) / 100.0)
				len = 0.01
			push += d / len * (1.0 - len / min_d)
	return push.limit_length(1.0)


func _track_stuck(before: Vector2, delta: float) -> void:
	if wants_move and global_position.distance_to(before) < get_move_speed() * delta * 0.15:
		stuck_time += delta
		max_stuck_time = maxf(max_stuck_time, stuck_time)
	else:
		stuck_time = 0.0


## 길찾기로 다음에 갈 방향을 구한다. 길찾기가 아직 준비되지 않았으면 곧장 간다.
func _path_dir(target: Vector2) -> Vector2:
	var direct := (target - global_position).normalized()
	if nav == null or NavigationServer2D.map_get_iteration_id(nav.get_navigation_map()) == 0:
		return direct
	if nav.target_position.distance_to(target) > 8.0:
		nav.target_position = target
	if nav.is_navigation_finished():
		return direct
	var next := nav.get_next_path_position()
	var d := next - global_position
	if d.length() < 1.0:
		return direct
	return d.normalized()


## 돌진: distance 만큼 빠르게 이동하며, 지나간 길 위의 유닛마다 on_pass 를 한 번 부른다.
func start_dash(dir: Vector2, distance: float, speed: float, width: float, on_pass: Callable, on_end: Callable) -> void:
	if is_dead:
		return
	attack.cancel_windup()
	facing = dir.normalized()
	dash_count += 1
	_dash = {
		"dir": dir.normalized(), "left": distance, "speed": speed, "width": width,
		"on_pass": on_pass, "on_end": on_end, "hit": {},
	}


func _process_dash(delta: float) -> void:
	var step: float = minf(_dash.speed * delta, _dash.left)
	var from := global_position
	velocity = _dash.dir * step / delta
	move_and_slide()
	var moved := global_position.distance_to(from)
	_dash.left -= step
	if _dash.on_pass.is_valid():
		for u in Targeting.on_segment(get_tree(), from, global_position, _dash.width, team, Enums.TargetTeam.ENEMY):
			if not _dash.hit.has(u):
				_dash.hit[u] = true
				_dash.on_pass.call(u)
	# 벽에 막혀 거의 움직이지 못하면 돌진을 끝낸다.
	if _dash.left <= 0.5 or moved < step * 0.2:
		last_dash_blocked = _dash.left > 0.5
		var end: Callable = _dash.on_end
		_dash = {}
		velocity = Vector2.ZERO
		if end.is_valid():
			end.call()


func die(killer = null) -> void:
	if is_dead:
		return
	is_dead = true
	health.hp = 0.0
	_dash = {}
	cast_lock_left = 0.0
	clear_orders()
	attack.cancel_windup()
	status.clear_all()
	health.shields.clear()
	health.deferred.clear()
	collision_layer = 0
	died.emit(killer)
	EventBus.unit_died.emit(self, killer)


func respawn_at(pos: Vector2) -> void:
	global_position = pos
	is_dead = false
	collision_layer = 2
	recent_attackers.clear()
	stuck_time = 0.0
	health.reset_full()
	mana.reset_full()
	respawned.emit()
