class_name PixelHero
extends Node2D
## 도트 영웅과 몬스터. assets/pixel/<id>.png 한 장에 모든 동작이 칸칸이 들어 있고,
## <id>.json 이 동작마다 [첫 칸, 칸 수, 한 칸 시간] 을 적어 둔다.
## 점 하나 = 맵 단위 1.6 (세로 1080 화면에서 정확히 3px).

const DOT := 1.6
const DIR := "res://assets/pixel/"
const LOOPS := ["idle", "move"]
const STRIKES := ["attack1", "attack2", "attack3"]
## 칼이 맞는 순간(초): 실제 피해가 들어가는 순간과 맞춘다
const HIT_AT := {"attack1": 0.2, "attack2": 0.2, "attack3": 0.4, "attack": 0.34}

## 대상에게 바로 꽂히는 스킬: 맞은 자리에 보여 줄 그림
const STRIKE := {}

## 오래 쏘거나 휘두르는 스킬: [되풀이할 첫 장, 끝 장, 스킬이 이어지는 초]
const HOLD := {"gunslinger_r": [2, 14, 2.4], "reaper_r": [2, 14, 3.0]}
## 효과가 누르자마자 나가는 스킬: 그림에서 효과가 나가는 때(초). 여기까지의 준비 동작을 0.12초에 빠르게 보여 준다
const LEAD := {"blade_master_r": 0.35, "blade_master_w": 0.15, "dragon_knight_w": 0.35, "ninja_w": 0.45, "monk_r": 0.6, "chronomancer_r": 0.6, "harpooner_w": 0.25, "mechanic_w": 0.3,
	"summoner_q": 0.35, "summoner_r": 0.76, "star_girl_w": 0.25, "star_girl_e": 0.35, "dragon_knight_tail": 0.2, "dragon_knight_q": 0.15,
	"ninja_q": 0.15, "monk_q": 0.2, "reaper_q": 0.2, "reaper_w": 0.2, "bard_q": 0.15, "chronomancer_q": 0.2, "colossus_w": 0.35,
	"harpooner_q": 0.2, "harpooner_e": 0.3, "harpooner_r": 0.5, "ki_master_q": 0.3, "ki_master_w": 0.2, "star_girl_q": 0.2, "summoner_w": 0.2}
## 변신한 모습의 스킬이 몇 번째 동작인지
const FORM := {"dragon_knight_tail": 0, "dragon_knight_breath": 1, "dragon_knight_soar": 2}
const QUICK := 0.12
## 가만히 서 있으면 가끔 나오는 대기 연기
const ACTS := ["idle2", "idle3"]

var unit = null
var tint := Color.WHITE
var tex: Texture2D
## 큰 몬스터만: 쓰러지는 장면의 그림 (미리 읽어 두어 쓰러지는 순간 멈칫하지 않게)
var ending: Texture2D = null
var info: Dictionary
var anim := "idle"
var _t := 0.0
var _speed := 1.0
var _combo := 0
var _combo_until := 0.0
var _parries := 0
## 검성만: E 자세를 받아치기가 끝날 때까지 이어 간다
var parry := false
var glow := Color(0.35, 0.8, 1.0)
var _hp := -1.0
var _hurt_wait := 0.0
var _hold: Array = []
var _still := 0.0
var _lead := 0.0
var _act_at := randf_range(6.0, 10.0)
var _act := randi() % 2
## 변신한 모습인지, 지금 보이는 모습인지 (변신한 그림과 원래 그림이 번갈아 쉰다)
var form := false
var awake := true
var _press := 0
var _press_id := ""
var _press_at := -9.0
var _flip := false
## 돌진 잔상: [자리, 칸, 좌우, 남은 시간]
var _ghosts: Array = []


## 설정의 "도트 그림". 경기 도중에 바뀌어 그림이 섞이지 않도록, 경기와 메뉴 화면을 열 때만 다시 읽는다.
static var _on := true


static func refresh() -> void:
	_on = bool(SaveManager.get_setting("dot_art", true)) and bool(SaveManager.get_setting("tilt_view", true))


static func enabled() -> bool:
	return _on


static func has_art(id: String) -> bool:
	return enabled() and ResourceLoader.exists(DIR + id + ".png")


func setup(u, id: String) -> void:
	unit = u
	_t = randf() * 2.0
	tex = load(DIR + id + ".png")
	info = JSON.parse_string(FileAccess.get_file_as_string(DIR + id + ".json"))
	parry = info.anims.has("counter")
	if info.has("glow"):
		glow = Color(info.glow[0], info.glow[1], info.glow[2])
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	if u is Monster and PixelEnd.has(id):
		ending = load(PixelEnd.DIR + id + ".png")
	if u is Hero:
		PixelFx.warm_hero(u.data)
	u.attack.attack_started.connect(_on_attack)
	u.health.changed.connect(_on_health)
	EventBus.skill_cast.connect(_on_skill)


func play(a: String, speed := 1.0) -> void:
	anim = a
	_hold = []
	_lead = 0.0
	_t = 0.0
	_speed = speed


func _on_attack(_target) -> void:
	if Unit.now() > _combo_until:
		_combo = 0
	if awake and unit is Hero and PixelSkill.MELEE.has(unit.data.id) and is_instance_valid(_target):
		PixelFx.play(get_tree(), PixelSkill.MELEE[unit.data.id], PixelSkill.feet(_target), true, 1.0, maxf(0.0, unit.attack.windup_left))
	var a: String = "attack" if info.anims.has("attack") else STRIKES[_combo % (3 if info.anims.has("attack3") else 2)]
	_combo += 1
	_combo_until = Unit.now() + 2.0
	play(a, clampf(HIT_AT[a] / maxf(0.05, unit.attack.windup_left), 0.4, 3.0))


func _on_skill(caster, slot: int, _s) -> void:
	if caster != unit:
		return
	# 와이파이 참가자 화면에는 몇 번째 스킬인지가 오지 않으므로 영웅의 스킬 목록에서 찾는다
	if slot < 0 and unit is Hero:
		slot = unit.skill_caster.skills.find(_s)
	if slot < 0 and _s != null:
		slot = FORM.get(String(_s.id), -1)
	if _s != null and form == FORM.has(String(_s.id)):
		_cast_fx(_s)
	_parries = unit.parry_count
	var ctx = unit.skill_caster.last_ctx
	if _s != null and STRIKE.has(String(_s.id)) and ctx != null and is_instance_valid(ctx.target_unit):
		PixelFx.play(get_tree(), STRIKE[String(_s.id)] + "_h", ctx.target_unit.global_position, true)
	var a: String = ["q", "w", "e", "r"][slot] if slot >= 0 else "cast"
	if _s != null and String(_s.id) == "monk_q" and _press >= 3:
		a = "attack3"
	for name in [a, "cast", "q"]:
		if info.anims.has(name):
			play(name)
			if _s != null and name == a:
				_hold = HOLD.get(String(_s.id), [])
				_lead = maxf(0.0, float(LEAD.get(String(_s.id), 0.0)) - QUICK)
				if a == "attack3":
					_lead = 0.35 - QUICK
				if String(_s.id) == "mechanic_e":
					PixelDrone.send(unit)
			return


## 스킬에 맞춘 그림을 놓는다. 이어 누르는 스킬은 몇 번째인지 센다.
func _cast_fx(s) -> void:
	var again := String(s.id) == _press_id and Unit.now() - _press_at < 1.8 and _press < 3
	_press = _press + 1 if again else 1
	_press_id = String(s.id)
	_press_at = Unit.now()
	if unit is Hero:
		PixelSkill.cast(unit, s, _press)


func _on_health(hp: float, _max: float) -> void:
	if _hp >= 0.0 and hp < _hp - 0.5 and (anim == "idle" or anim in ACTS) and _hurt_wait <= 0.0 and info.anims.has("hit"):
		_hurt_wait = 1.2
		play("hit")
	_hp = hp


func _length(a: String) -> float:
	var one := float(info.anims[a][2])
	return float(info.anims[a][1]) * one + (_held(one) - _lead if a == anim else 0.0)


## 되풀이하느라 늘어난 시간 (되풀이 한 바퀴의 배수)
func _held(one: float) -> float:
	if _hold.is_empty():
		return 0.0
	var turn := float(_hold[1] - _hold[0] + 1) * one
	return maxf(0.0, roundf((float(_hold[2]) - float(_hold[1] + 1) * one) / turn)) * turn


func _process(delta: float) -> void:
	_t += delta * _speed
	_hurt_wait -= delta
	var moving: bool = unit.velocity.length() > 5.0 and not unit.is_dashing()
	if unit.is_dead:
		if anim != "death":
			play("death")
	elif anim == "death":
		play("idle")
	elif parry and anim == "e" and unit.parry_count != _parries:
		play("counter")
		PixelSkill.counter(unit)
	elif parry and anim == "e" and not unit.status.has("parry") and _t > 0.2:
		play("idle")
	elif anim in ACTS:
		if moving or _t >= _length(anim):
			play("move" if moving else "idle")
	elif LOOPS.has(anim) or anim == "hit":
		var want := "move" if moving else "idle"
		if (anim != "hit" or moving or _t >= _length("hit")) and anim != want:
			play(want, clampf(unit.velocity.length() / 200.0, 1.0, 1.6) if moving else 1.0)
	elif not (parry and anim == "e") and (_t >= _length(anim) or (moving and _hold.is_empty() and _t > _length(anim) * 0.55)):
		play("move" if moving else "idle")
	_rest(delta)
	if unit.facing.x < -0.15:
		_flip = true
	elif unit.facing.x > 0.15:
		_flip = false
	for g in _ghosts:
		g[3] -= delta
	_ghosts = _ghosts.filter(func(g): return g[3] > 0.0)
	if unit.is_dashing() and (_ghosts.is_empty() or unit.global_position.distance_to(_ghosts[-1][0]) > 42.0):
		_ghosts.append([unit.global_position, _cell(), _flip, 0.22])
	queue_redraw()


## 6초에서 10초쯤 가만히 서 있으면 대기 연기를 한 번 한다. 움직이거나 싸우면 바로 그친다.
func _rest(delta: float) -> void:
	if anim != "idle" or not info.anims.has("idle2"):
		_still = 0.0
		return
	_still += delta
	if _still >= _act_at:
		_act = 1 - _act if info.anims.has("idle3") else 0
		_act_at = randf_range(6.0, 10.0)
		play(ACTS[_act])


func _cell() -> int:
	var a: Array = info.anims[anim]
	var t := _t
	if _lead > 0.0:
		t = t * (_lead + QUICK) / QUICK if t < QUICK else t + _lead
	if not _hold.is_empty():
		var one := float(a[2])
		var from := float(_hold[0]) * one
		var turn := float(_hold[1] - _hold[0] + 1) * one
		if t > from:
			t = from + fmod(t - from, turn) if t < from + turn + _held(one) else t - _held(one)
	var i := int(t / float(a[2]))
	return int(a[0]) + (i % int(a[1]) if LOOPS.has(anim) else mini(i, int(a[1]) - 1))


func _draw() -> void:
	if unit == null:
		return
	for g in _ghosts:
		var off: Vector2 = (g[0] - unit.global_position) * Vector2(1.0, View.tilt)
		_draw_cell(g[1], g[2], off, Color(glow, 0.25 + 0.25 * snappedf(g[3] / 0.22, 0.34)))
	_draw_cell(_cell(), _flip, Vector2.ZERO, tint)


func _draw_cell(i: int, flip: bool, off: Vector2, c: Color) -> void:
	var cell := Vector2(info.cell[0], info.cell[1])
	var cols := int(info.cols)
	draw_set_transform(off + Vector2(0, unit.radius * float(info.get("foot", 0.8))), 0.0, Vector2(-DOT if flip else DOT, DOT))
	draw_texture_rect_region(tex, Rect2(-Vector2(info.root[0], info.root[1]), cell), Rect2(Vector2(i % cols, i / cols) * cell, cell), c)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


## 그림의 키 (맵 단위): 체력 막대를 머리 위에 놓을 때 쓴다
func tall() -> float:
	return float(info.tall) * DOT
