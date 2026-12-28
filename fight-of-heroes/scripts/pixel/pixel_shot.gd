class_name PixelShot
extends RefCounted
## 날아가는 스킬과 기본 공격 투사체. 16방향으로 구운 그림에서 화면 속 방향에 맞는 칸을 고른다.
## 날아가는 길, 빠르기, 맞는 폭은 투사체 쪽 그대로다.

## 효과 종류 → 그림 이름 (없으면 원래 그림)
const LOOK := {"fire": "p_fire", "ice": "p_ice", "nature": "p_wood", "dark": "p_void", "holy": "p_holy", "poison": "p_poison", "shadow": "p_void",
	"star": "p_star", "ki": "p_ki", "bullet": "p_bullet", "time": "p_time", "music": "p_music", "tech": "p_tech"}
## 영웅마다 다른 그림을 쓰는 스킬 투사체
const OWN := {"assassin": {"shadow": "p_markdagger", "dark": "p_markdagger", "poison": "p_poisondagger"},
	"fire_mage": {"fire": "p_fireball"}, "frost_mage": {"ice": "p_icelance"}, "elf_archer": {"nature": "p_windarrow"}}
## 영웅마다 다른 기본 공격 그림
const BASIC := {"fire_mage": "p_ember_s", "frost_mage": "p_frost_s", "elf_archer": "p_arrow_s", "saint": "p_light_s", "summoner": "p_wisp_s"}


static func look(p: Projectile) -> String:
	if not PixelFx.enabled():
		return ""
	# 용으로 변신한 용기사의 기본 공격은 불덩이다
	if p.style == "" and p.basic_attack and p.owner_unit is Hero and p.owner_unit.data.id == "dragon_knight" and p.owner_unit.status.has("dragon_form"):
		p.style = "fire"
		return "p_breath"
	if p.style == "":
		return ""
	if not p.basic_attack and PixelSkill.SHOT.has(PixelSkill.now):
		return PixelSkill.SHOT[PixelSkill.now]
	var own = null
	if p.owner_unit != null and is_instance_valid(p.owner_unit) and p.owner_unit.get("data") != null:
		own = p.owner_unit.data.id
	if p.basic_attack and BASIC.has(own):
		return BASIC[own]
	var n: String = OWN.get(own, {}).get(p.style, LOOK.get(p.style, "")) if not p.basic_attack else LOOK.get(p.style, "")
	if n != "" and p.basic_attack:
		n += "_s"
	return n if n != "" and not PixelFx.sheet(n).is_empty() else ""


## 투사체 노드는 나아가는 쪽으로 돌아가 있으므로, 도로 세워서 그린다
static func draw(p: Projectile, n: String, age: float) -> void:
	if n == "-":
		return
	var s := PixelFx.sheet(n)
	var up := Vector2(0, -16.0 / View.tilt)
	var hidden := 40.0
	if PixelSkill.LAUNCH.has(n) and is_instance_valid(p.owner_unit):
		var l: Array = PixelSkill.LAUNCH[n]
		if p.basic_attack and n == "p_breath":
			l = [38, -58, 35]
		if p.owner_unit is Hero:
			up = Vector2(0, (l[1] * PixelHero.DOT + p.owner_unit.radius * 0.8) / View.tilt)
			hidden = (l[0] * absf(p.direction.x) + l[2] * 0.6) * PixelHero.DOT
	var info: Dictionary = s[1]
	# 영웅이 쏜 것은 무기 끝을 지나면서 보이기 시작한다
	if is_instance_valid(p.owner_unit) and p.owner_unit is Hero and p._traveled < hidden:
		return
	var dirs := int(info.dirs)
	var on_screen := Vector2(p.direction.x, p.direction.y * View.tilt).angle()
	var k := posmod(roundi(on_screen / TAU * dirs), dirs)
	var f: Array = info.frames[k * int(info.per) + int(age * float(info.fps)) % int(info.per)]
	var size: float = (0.6 if n == "p_breath" else 1.0) if p.basic_attack else 1.0 if PixelSkill.LAUNCH.has(n) else clampf(p.width / 38.0, 0.9, 2.2)
	p.draw_set_transform_matrix(Transform2D(-p.rotation, Vector2.ZERO) * Transform2D(0.0, PixelMap.dots() * size, 0.0, up))
	p.draw_texture_rect_region(s[0], Rect2(f[4], f[5], f[2], f[3]), Rect2(f[0], f[1], f[2], f[3]))
	p.draw_set_transform_matrix(Transform2D.IDENTITY)


static func premult(on: CanvasItem) -> void:
	on.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var m := CanvasItemMaterial.new()
	m.blend_mode = CanvasItemMaterial.BLEND_MODE_PREMULT_ALPHA
	on.material = m
