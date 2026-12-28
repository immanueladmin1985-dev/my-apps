class_name PixelFx
extends Node2D
## 도트 스킬 효과. assets/pixel/fx_<이름>_l.png 는 유닛 밑에, _h.png 는 유닛 위에 차례로 보여 준다.
## 그림일 뿐이라 피해와 범위, 시간은 스킬 쪽 그대로다.

const DIR := "res://assets/pixel/fx_"
## 효과 종류 → 그림 갈래
const FAMILY := {"fire": "fire", "ice": "ice", "dark": "void", "nature": "wood", "impact": "earth", "earth": "earth",
	"shadow": "void", "holy": "holy", "heal": "heal", "poison": "poison", "steel": "steel",
	"star": "star", "ki": "ki", "bullet": "bullet", "soul": "soul", "tech": "tech", "time": "time", "tide": "tide", "music": "music"}
## 갈래마다 [그림 이름들, 반지름(점)] 을 작은 것부터
const SIZES := {
	"fire": [[["fire62a", "fire62b", "fire62c"], 62.0], [["fire125"], 125.0]],
	"void": [[["void69"], 69.0], [["void144"], 144.0]],
	"wood": [[["wood66"], 66.0], [["wood125"], 125.0]],
	"ice": [[["ice59a", "ice59b"], 59.0]],
	"earth": [[["earth94"], 94.0]],
	"holy": [[["holy60"], 60.0]],
	"heal": [[["heal60"], 60.0]],
	"poison": [[["poison60"], 60.0]],
	"steel": [[["steel60"], 60.0]],
	"star": [[["star75"], 75.0]], "ki": [[["ki62"], 62.0]], "bullet": [[["flashbang"], 81.0]], "soul": [[["reap119"], 119.0]],
	"tech": [[["boom75"], 75.0]], "time": [[["timeheal"], 46.0]], "tide": [[["wave137"], 137.0]], "music": [[["chord60"], 60.0]],
	"shade": [[["smoke"], 36.0]],
}
## 충격(impact) 스킬은 쓰는 몬스터에 맞는 갈래로 그린다
const OWNER := {"ancient_dragon": "void", "forest_guardian": "wood", "lava_giant": "fire", "frost_queen": "ice"}
## 보스가 나올 때 미리 읽어 둘 그림 (싸움 중에 멈칫하지 않게)
const WARM := {
	"ancient_dragon": ["void69", "void144", "fire62a", "fire62b", "fire62c", "m_fire", "s_void", "s_fire", "d_void"],
	"lava_giant": ["fire62a", "fire62b", "fire62c", "fire125", "m_fire", "s_fire", "d_fire"],
	"forest_guardian": ["wood66", "wood125", "m_wood", "s_wood", "d_wood"],
	"frost_queen": ["ice59a", "ice59b", "s_ice"],
	"void_eye": ["void69", "void144", "m_void", "s_void"],
	"stone_golem": ["earth94", "s_earth"],
}

## 영웅 스킬만의 그림: 스킬 id → [그림, 반지름(점)]
const SPECIAL := {}

## 영웅마다 맞은 자리에 튀는 그림. 엘프 궁수의 화살비는 전부터 있던 그림을 그대로 쓴다.
const HIT := {"fire_mage": "s_ember_h", "frost_mage": "s_frost_h", "elf_archer": "s_leaf_h", "assassin": "s_slash_h", "paladin": "s_shield_h", "blade_master": "s_sword_h", "saint": "s_light_h", "summoner": "s_wisp_h"}

## 이만큼(맵 단위)보다 좁게 터지면 작게 튀는 그림만 놓는 갈래
const SOFT := {"star": 90.0, "ki": 80.0, "bullet": 100.0, "soul": 130.0, "tech": 90.0, "time": 80.0, "tide": 130.0}
## 발 자리에 놓도록 그려 온 작은 그림
## 작게 튀는 그림을 다른 갈래에서 빌려 쓰는 것
const SPARK := {"shade": "steel"}
const AT_FEET := ["star", "ki", "bullet", "soul", "tech", "time", "tide", "music", "fist"]

static var _sheets := {}
static var _turn := 0

var _tex: Texture2D
var _info: Dictionary
var _wait := 0.0
var _t := 0.0
## 떨어지는 불덩이: 이만큼 떨어진 곳에서 시작해 _fall 초 뒤 제자리에 닿는다
var _from := Vector2.ZERO
var _fall := 0.0
var _at := Vector2.ZERO
var _follow = null
## 따라갈 때 유닛의 발까지 내려갈 거리 (없으면 INF)
var _off := Vector2.INF
## 되풀이 그림: 언제까지, 어떤 동안
var _until := 0.0
var _cond := Callable()
var _gone := 0.0
## 방향 있는 그림: 첫 칸과 칸 수
var _rate := 1.0
var _base := 0
var _count := 0
## 이 노드가 살아 있는 동안 지금 칸에 멈춰 둔다: [노드, 멈출 초]
var _pause: Array = []


static func enabled() -> bool:
	return PixelHero.enabled() and View.tilt < 1.0


static func sheet(id: String) -> Array:
	if not _sheets.has(id):
		var path := DIR + id + ".png"
		if ResourceLoader.exists(path):
			_sheets[id] = [load(path), JSON.parse_string(FileAccess.get_file_as_string(DIR + id + ".json"))]
		else:
			_sheets[id] = []
	return _sheets[id]


static func warm(id: String) -> void:
	if not enabled():
		return
	for n in WARM.get(id, []):
		for part in ["", "_l", "_h"]:
			sheet(n + part)


## 영웅이 나올 때 그 영웅의 스킬 그림을 미리 읽어 둔다
static func warm_hero(d) -> void:
	if not enabled():
		return
	var names: Array = []
	for s in d.skills:
		if s == null:
			continue
		var style := SkillFx.style_of(s)
		var f := family(style, null)
		if f == "" or PixelSkill.WARM.has(d.id):
			continue
		for group in SIZES[f]:
			names.append_array(group[0])
		names.append_array(["s_" + f, "u_" + f, "f_" + f, "p_" + f, "p_" + f + "_s"])
		names.append_array(PixelShot.OWN.get(d.id, {}).values())
		if SPECIAL.has(String(s.id)):
			names.append(SPECIAL[String(s.id)][0])
		if PixelHero.STRIKE.has(String(s.id)):
			names.append(PixelHero.STRIKE[String(s.id)])
		if String(s.id) == "fire_mage_r":
			names.append("m_firebig")
		if f == "ice":
			names.append("w_ice")
	for n in names:
		for part in ["", "_l", "_h"]:
			sheet(n + part)
	PixelSkill.warm(d.id)


static func layer(tree: SceneTree, high: bool) -> Node:
	return tree.get_first_node_in_group("pixel_high" if high else "pixel_low") if tree != null else null


## 전투 화면을 만들 때 유닛 밑과 위에 층을 하나씩 둔다
static func add_layers(scene: Node, world: Node, effects: Node) -> void:
	if not enabled():
		return
	for high in [false, true]:
		var n := Node2D.new()
		n.name = "PixelHigh" if high else "PixelLow"
		n.add_to_group("pixel_high" if high else "pixel_low")
		scene.add_child(n)
		scene.move_child(n, effects.get_index() + 1 if high else world.get_index())


static func play(tree: SceneTree, id: String, pos: Vector2, high: bool, size := 1.0, wait := 0.0) -> PixelFx:
	var on := layer(tree, high)
	var s := sheet(id)
	if on == null or s.is_empty():
		return null
	var fx := PixelFx.new()
	fx._tex = s[0]
	fx._info = s[1]
	fx._wait = wait
	fx._at = pos
	fx.position = pos
	fx.scale = PixelMap.dots() * size
	on.add_child(fx)
	return fx


static func both(tree: SceneTree, id: String, pos: Vector2, size := 1.0, wait := 0.0) -> Array:
	return [play(tree, id + "_l", pos, false, size, wait), play(tree, id + "_h", pos, true, size, wait)].filter(func(fx): return fx != null)


## 유닛의 발밑에서 따라다니며 한 번 보여 준다
static func on(unit: Node2D, id: String, wait := 0.0) -> void:
	for fx in both(unit.get_tree(), id, PixelSkill.feet(unit), 1.0, wait):
		fx._follow = unit


## 화면 속 방향에 맞는 줄을 고른다
static func _row(info: Dictionary, dir: Vector2) -> int:
	var dirs := int(info.dirs)
	return posmod(roundi(Vector2(dir.x, dir.y * View.tilt).angle() / TAU * dirs), dirs) * int(info.per)


## 겨눈 쪽으로 뻗는 그림 (16방향)
static func aim(tree: SceneTree, id: String, pos: Vector2, dir: Vector2, wait := 0.0) -> PixelFx:
	var fx := play(tree, id, pos, true, 1.0, wait)
	if fx != null:
		fx._base = _row(fx._info, dir)
		fx._count = int(fx._info.per)
	return fx


## 투사체 그림이 a 에서 b 까지 secs 초 동안 날아간다 (그림만)
static func fly(tree: SceneTree, id: String, a: Vector2, b: Vector2, secs: float, wait := 0.0, size := 1.0) -> PixelFx:
	var fx := aim(tree, id, a, b - a, wait)
	if fx != null:
		fx.scale *= size
		fx._at = b
		fx._from = a - b
		fx._fall = secs
	return fx


## 되풀이 그림을 secs 초까지, cond 가 참인 동안 보여 준다
func keep(secs: float, cond := Callable()) -> void:
	_until = _t + secs
	_cond = cond


static func family(style: String, caster) -> String:
	if style == "impact" and caster != null and is_instance_valid(caster) and caster.get("data") != null and OWNER.has(caster.data.id):
		return OWNER[caster.data.id]
	# 닌자의 그림자는 보라가 아니라 검푸른 빛이다
	if style == "shadow" and caster != null and is_instance_valid(caster) and caster.get("data") != null and caster.data.id in ["ninja", "shadow_clone", "decoy_log"]:
		return "shade"
	return FAMILY.get(style, "")


static func _owner_of(from: Node):
	# 쏜 유닛이 이미 사라졌을 수 있다
	if from is Projectile:
		return from.owner_unit if is_instance_valid(from.owner_unit) else null
	var c = from.get("ctx")
	if c == null:
		return from
	return c.caster if is_instance_valid(c.caster) else null


## 범위가 터질 때. 도트 그림이 있는 종류면 그리고 true 를 돌려준다.
static func burst(from: Node, pos: Vector2, radius: float, style: String) -> bool:
	if not enabled() or not from.is_inside_tree():
		return false
	var f := family(style, _owner_of(from))
	var tree := from.get_tree()
	if f == "" or layer(tree, true) == null:
		return false
	var c = from.get("ctx")
	var id: String = String(c.skill.id) if c != null and c.skill != null else PixelSkill.now
	if radius < 46.0:
		return small(from, pos, radius, style)
	var r := radius / PixelHero.DOT
	# 불타던 적이 더 아픈 때처럼 맞은 적에게서 터지는 것은 스킬의 큰 그림을 또 놓지 않는다
	if from is Unit and from.get("data") != null and HIT.has(PixelSkill.hero_of(id)) and not id.begins_with(String(from.data.id)):
		return PixelFx.play(tree, HIT[PixelSkill.hero_of(id)], pos + Vector2(0, 20), true, 1.2) != null
	if PixelSkill.BURST.has(id):
		var own: Array = PixelSkill.BURST[id]
		both(tree, own[0], pos, clampf(r / own[1], 0.7, 1.25))
		if not own[0] in ["tailsweep", "reap119", "wave137", "shadowdance", "earth150", "crater137", "quake112", "flashbang", "whirl81", "taunt162", "zero156", "meteor137", "thorns62"]:
			PixelZone.shock(tree, pos, radius, f)
		return true
	if id in PixelSkill.QUIET:
		return true
	if radius < float(SOFT.get(f, 0.0)):
		return small(from, pos, 34.0, style)
	if c != null and SPECIAL.has(id):
		both(tree, SPECIAL[id][0], pos, r / SPECIAL[id][1])
		PixelZone.shock(tree, pos, radius, f)
		return true
	var best: Array = SIZES[f][0]
	for s in SIZES[f]:
		if absf(s[1] - r) < absf(best[1] - r):
			best = s
	# 솟는 얼음벽: 벽 그림이 따로 있으니 퍼지는 고리만
	if from is TempWall and style == "earth":
		return true
	if from is TempWall and style == "ice":
		PixelZone.shock(tree, pos, radius * 0.6, f)
		return true
	# 넓은 축복: 가운데 빛기둥 하나와 바닥 무늬
	if f in ["holy", "heal"] and r > best[1] * 1.6:
		both(tree, best[0][0], pos, 1.0)
		return PixelZone.sigil(from, pos, radius, style)
	_turn += 1
	var names: Array = best[0]
	both(tree, names[_turn % names.size()], pos, clampf(r / best[1], 0.7, 1.2))
	PixelZone.shock(tree, pos, radius, f)
	# 아주 넓은 범위: 가운데 하나로는 비어 보이므로 안쪽 곳곳에 나누어 솟게 한다
	if r > best[1] * 1.6:
		var small: Array = SIZES[f][0]
		var n := clampi(int(pow(r / small[1], 2.0) * 0.62), 5, 14)
		for i in n:
			var a := i * 2.39996 + 0.6
			var d: float = sqrt((i + 1.6) / (n + 1.6)) * (radius - small[1] * PixelHero.DOT * 0.8)
			both(tree, small[0][i % small[0].size()], pos + Vector2.from_angle(a) * d, 0.85, 0.03 + 0.3 * d / radius)
	return true


## 투사체나 칼이 맞은 자리: 작게 튀는 그림만
static func small(from: Node, pos: Vector2, radius: float, style: String) -> bool:
	var f := family(style, _owner_of(from))
	if from is Hero and style == "impact":
		f = "fist" if from.data.id == "monk" else "steel"
	var off := Vector2(0, 20 if f in AT_FEET else -8)
	var who = _owner_of(from)
	if who is Hero and HIT.has(who.data.id) and PixelSkill.now != "elf_archer_r":
		return play(from.get_tree(), HIT[who.data.id], pos + Vector2(0, 20), true, clampf(radius / 34.0, 0.8, 1.2)) != null
	return f != "" and play(from.get_tree(), "s_" + SPARK.get(f, f) + "_h", pos + off, true, clampf(radius / 30.0, 0.8, 1.3)) != null


## 치유, 보호막, 강화를 받은 유닛 둘레로 빛이 오른다. big 이면 발밑에 무늬도 펼친다.
static func rise(unit: Node2D, style: String, big := false) -> bool:
	if not enabled():
		return false
	var f := family(style, unit)
	if f == "":
		return false
	if PixelSkill.now in PixelSkill.QUIET:
		return true
	var own := not sheet("u_" + f + "_h").is_empty()
	var fx := play(unit.get_tree(), ("u_" + f if own else "s_" + SPARK.get(f, f)) + "_h", unit.global_position, true, 1.35 if big and own else 1.0)
	if fx == null:
		return false
	fx._follow = unit
	if big:
		PixelZone.sigil(unit, unit.global_position, 84.0, style)
	return true


## 순간이동, 소환 자리: 금 없이 작게 퍼지는 그림만
static func puff(from: Node, pos: Vector2, radius: float, style: String) -> bool:
	if not enabled() or not from.is_inside_tree():
		return false
	# 처형: 떠난 자리에만 그림자를 남기고, 도착한 자리는 칼자국이 맡는다
	if PixelSkill.now == "assassin_r" and radius > 55.0:
		return true
	if PixelSkill.PUFF.has(PixelSkill.now):
		PixelSkill.puff(from.get_tree(), PixelSkill.now, pos, _owner_of(from))
		return true
	var f := family(style, _owner_of(from))
	return f != "" and play(from.get_tree(), "s_" + SPARK.get(f, f) + "_h", pos + Vector2(0, 20 if f in AT_FEET else 0), true, clampf(radius / 38.0, 0.9, 1.5)) != null


## 하늘에서 떨어지는 덩이. left 초 뒤 pos 에 닿는다.
static func falls(id: String) -> bool:
	return id.ends_with("rain") or id in ["fire_mage_r", "star_girl_r"]


static func fall(from: Node, pos: Vector2, style: String, left: float, radius := 100.0) -> void:
	if not enabled():
		return
	var fx := play(from.get_tree(), "m_meteor" if PixelFx.sheet("m_meteor").size() > 0 and _owner_of(from) is Hero and family(style, null) == "fire" else "m_firebig" if radius > 180.0 and family(style, null) == "fire" else "m_" + family(style, null), pos, true)
	if fx != null:
		fx._from = (Vector2(142, -182) if fx._info.has("star") or style == "star" else Vector2(95, -230)) * PixelMap.dots()
		fx._fall = maxf(0.05, left)
		fx.position = pos + fx._from


func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var m := CanvasItemMaterial.new()
	m.blend_mode = CanvasItemMaterial.BLEND_MODE_PREMULT_ALPHA
	material = m


func _process(delta: float) -> void:
	if _wait > 0.0:
		_wait -= delta
		return
	_t += delta * _rate
	if _pause.size() == 2 and _t > _pause[1] and is_instance_valid(_pause[0]) and _pause[0].life - _pause[0]._age > _info.frames.size() / float(_info.fps) - _pause[1]:
		_t = _pause[1]
	if _follow != null and is_instance_valid(_follow):
		if _off == Vector2.INF:
			_off = _at - _follow.global_position
		position = _follow.global_position + _off
	elif _until > 0.0:
		queue_free()
		return
	if _until > 0.0 and _fall <= 0.0:
		_keep(delta)
		return
	if _fall > 0.0:
		if _t >= _fall:
			queue_free()
			return
		position = (_at + _from * (1.0 - _t / _fall)).snapped(PixelMap.dots())
	elif _t * float(_info.fps) >= (_count if _count > 0 else _info.frames.size()):
		queue_free()
		return
	queue_redraw()


## 되풀이 그림: 조건이 끝나면 네 단계로 옅어지며 사라진다
func _keep(delta: float) -> void:
	var u = _follow
	var on := _t < _until
	if on and u is Unit:
		# 참가자 화면은 상태가 조금 늦게 오므로 처음 잠깐은 기다린다
		on = not u.is_dead and (_t < 0.6 or not _cond.is_valid() or _cond.call())
		visible = FogOfWar.can_see(u) and not u.status.is_stealthed()
	if not on:
		_until = minf(_until, _t)
		_gone += delta
		if _gone > 0.2:
			queue_free()
			return
	var a := minf(ceilf(_t / 0.05) * 0.25, 1.0 - floorf(_gone / 0.05) * 0.25)
	modulate = Color(a, a, a, a)
	queue_redraw()


func _draw() -> void:
	if _wait > 0.0:
		return
	if _count <= 0:
		cell(self, _tex, _info, _t)
		return
	var i := int(_t * float(_info.fps))
	var f: Array = _info.frames[_base + (i % _count if _fall > 0.0 else mini(i, _count - 1))]
	draw_texture_rect_region(_tex, Rect2(f[4], f[5], f[2], f[3]), Rect2(f[0], f[1], f[2], f[3]))


## 지금 칸을 on 의 원점에 그린다
static func cell(on: CanvasItem, tex: Texture2D, info: Dictionary, t: float, tint := Color.WHITE) -> void:
	var i := int(t * float(info.fps))
	var n: int = info.frames.size()
	if not info.loop and i >= n:
		return
	var f: Array = info.frames[i % n]
	on.draw_texture_rect_region(tex, Rect2(f[4], f[5], f[2], f[3]), Rect2(f[0], f[1], f[2], f[3]), tint)
