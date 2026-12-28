class_name PixelAura
extends Node2D
## 유닛을 따라다니는 도트 기운: 큰 몬스터의 오라와 분노, 강화 상태, 보호막.
## 몸 뒤와 앞 두 겹으로 나누어 그린다. 상태나 수치는 읽기만 한다.

## 몬스터 → [그림, 분노 그림 크기]
const AURAS := {
	"ancient_dragon": "void50", "void_eye": "void50", "frost_queen": "ice48", "lava_giant": "fire44",
	"forest_guardian": "wood46", "void_mirror": "void32", "ice_shard": "ice24", "stone_golem": "earth28",
}
## 강화 상태 → 그림. 여기 없으면 상태 색의 고리로 그린다.
const BUFFS := {
	"elixir_rage": "rage", "rune_power": "rage", "song_war_buff": "rage", "monk_flow": "rage", "ki_charge": "rage",
	"cheer": "rage", "dragon_form": "rage", "ribbon_link": "rage", "overdrive": "rage",
	"haste": "wind", "rune_haste": "wind", "song_march_buff": "wind",
	"potion_heal": "heal", "rune_regen": "heal", "song_requiem_buff": "heal", "potion_mana": "mana",
	"forest_blessing": "leaf", "lava_might": "ember",
	"elixir_iron": "guard", "frost_armor": "guard", "stone_skin": "guard", "devotion": "guard", "guarded": "guard",
	"monk_guard": "guard", "dragon_blood": "guard", "rewind_guard": "guard",
	"song_march": "music", "song_requiem": "music", "song_war": "music", "encore": "music",
}
## 스스로 거는 강화 가운데 따로 그려 온 것: 영웅 → {상태: 그림}
const OWN := {"reaper": {"haste": "soul"}, "colossus": {"stone_skin": "rock"}, "ki_master": {"ki_charge": "ki"}}
const MOST := 2

var unit = null
var front := false
var alpha := 1.0
var _aura := ""
var _rage := 0.0
var _t := 0.0


## 몸 뒤와 앞에 하나씩 붙인다
static func attach(visual: Node2D, u) -> Array:
	var out := []
	if not PixelFx.enabled():
		return out
	for f in [false, true]:
		var n := PixelAura.new()
		n.unit = u
		n.front = f
		n.show_behind_parent = not f
		n.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		var m := CanvasItemMaterial.new()
		m.blend_mode = CanvasItemMaterial.BLEND_MODE_PREMULT_ALPHA
		n.material = m
		if u is Monster:
			n._aura = AURAS.get(u.data.id, "")
		n._t = fmod(float(u.get_instance_id() % 97) * 0.37, 6.0)
		visual.add_child(n)
		out.append(n)
	return out


func _angry() -> bool:
	return unit is Monster and unit.data.enrage_hp_ratio > 0.0 and (unit.phase > 0 or unit.health.ratio() < unit.data.enrage_hp_ratio)


func _process(delta: float) -> void:
	_t += delta
	if _aura != "":
		var on := _angry()
		if on and _rage == 0.0 and not front and visible and _t > 0.5 and not unit.is_dead:
			PixelZone.shock(get_tree(), unit.global_position, unit.radius * 3.2, "fire")
		_rage = move_toward(_rage, 1.0 if on else 0.0, delta * 1.6)
	if visible:
		queue_redraw()


func _put(id: String, size := 1.0, tint := Color.WHITE) -> void:
	var s := PixelFx.sheet(id + ("_h" if front else "_l"))
	if s.is_empty():
		return
	var d := PixelHero.DOT * size
	draw_set_transform(Vector2(0, unit.radius * 0.8), 0.0, Vector2(d, d))
	var c := Color(tint.r * tint.a, tint.g * tint.a, tint.b * tint.a, tint.a)
	PixelFx.cell(self, s[0], s[1], _t, c)


func _draw() -> void:
	if unit == null or unit.is_dead:
		return
	var base := Color(1, 1, 1, alpha)
	if _aura != "":
		_put("a_" + _aura, 1.0, base)
		if _rage > 0.0:
			_put("a_rage52", 1.0, Color(1, 1, 1, snappedf(_rage, 0.25) * alpha))
	var big := clampf(roundf(unit.radius / 22.0), 1.0, 2.0)
	var seen := []
	for e in unit.status.active.values():
		if seen.size() >= MOST or not UnitVisual.BUFF_KINDS.has(e.data.kind):
			continue
		var id: String = BUFFS.get(e.data.id, "ring")
		if unit is Hero:
			id = OWN.get(unit.data.id, {}).get(e.data.id, id)
			if e.data.id == "dragon_form":
				continue
		if seen.has(id):
			continue
		seen.append(id)
		var c: Color = e.data.color
		_put("b_" + id, big, Color(c.r, c.g, c.b, alpha) if id == "ring" else base)
	if unit is Monster and unit.is_boss() and unit.is_shielded():
		_put("b_domeice", 1.0, base)
	elif unit.health.shield_total() > 0.0:
		if unit is Hero and unit.data.id == "dragon_knight" and not unit.status.has("dragon_form"):
			_put("b_scale", 1.0, base)
		elif not PixelSkill.held(unit, "b_ward"):
			_put("b_dome", big, base)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
