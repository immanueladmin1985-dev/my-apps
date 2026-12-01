class_name Art
extends RefCounted
## 그림 파일 찾기. assets/<종류>/<id>.png 가 있으면 그 그림을 쓰고, 없으면 null (호출한 쪽이 도형으로 그린다).
## 종류: heroes, monsters, items, map (map 은 assets/backgrounds 폴더).
## 그림을 넣는 방법은 tools/import_art.py 와 docs/ART_PROMPTS.md 를 본다.

const DIRS := {
	"heroes": "res://assets/heroes",
	"monsters": "res://assets/monsters",
	"items": "res://assets/items",
	"map": "res://assets/backgrounds",
	"skills": "res://assets/skills",
	"effects": "res://assets/effects",
}

static var _cache: Dictionary = {}
## 시험용: 파일 없이 그림을 끼워 넣는다 (kind/id -> Texture2D)
static var _override: Dictionary = {}


static func texture(kind: String, id: String) -> Texture2D:
	var key := kind + "/" + id
	if _override.has(key):
		return _override[key]
	if _cache.has(key):
		return _cache[key]
	var tex: Texture2D = null
	var path: String = DIRS.get(kind, "res://assets/" + kind) + "/" + id + ".png"
	if ResourceLoader.exists(path):
		tex = load(path) as Texture2D
	_cache[key] = tex
	return tex


## 화면(UI) 그림 (assets/ui). 없으면 null.
static func ui(id: String) -> Texture2D:
	return texture("ui", id)


## UI 그림을 가운데 c 에 한 변 side 로 그린다 (가로세로 비율 유지). 그림이 없으면 false.
static func draw_ui(ci: CanvasItem, id: String, c: Vector2, side: float, modulate := Color.WHITE) -> bool:
	var tex := ui(id)
	if tex == null:
		return false
	var s := Vector2(tex.get_width(), tex.get_height())
	var k := side / maxf(s.x, s.y)
	ci.draw_texture_rect(tex, Rect2(c - s * k * 0.5, s * k), false, modulate)
	return true


static func has(kind: String, id: String) -> bool:
	return texture(kind, id) != null


## 시험용: tex 가 null 이면 "그림 없음"으로 정한다. clear_overrides() 로 되돌린다.
static func set_override(kind: String, id: String, tex: Texture2D) -> void:
	_override[kind + "/" + id] = tex


static func clear_overrides() -> void:
	_override.clear()


## 영웅 얼굴을 동그란 칸 안에 그린다 (팀 현황, 영웅 선택 등).
## 얼굴 그림(<id>_face.png, 정리 도구가 만든다)이 있으면 그것을, 없으면 전신 그림의 위쪽 가운데를 잘라 쓴다.
static func draw_portrait(ci: CanvasItem, tex: Texture2D, center: Vector2, radius: float, modulate := Color.WHITE, face: Texture2D = null) -> void:
	var side := radius * 1.7
	var dst := Rect2(center - Vector2(side, side) * 0.5, Vector2(side, side))
	if face != null:
		ci.draw_texture_rect(face, dst, false, modulate)
		return
	var tw := float(tex.get_width())
	var th := float(tex.get_height())
	ci.draw_texture_rect_region(tex, dst, Rect2(tw * 0.22, th * 0.04, tw * 0.56, tw * 0.56), modulate)


## 영웅 얼굴 칸 그리기: 그림이 없으면 false
static func draw_hero_face(ci: CanvasItem, hero_id: String, center: Vector2, radius: float, modulate := Color.WHITE) -> bool:
	var tex := texture("heroes", hero_id)
	if tex == null:
		return false
	draw_portrait(ci, tex, center, radius, modulate, texture("heroes", hero_id + "_face"))
	return true


## 스킬 아이콘: 데이터에 넣은 icon, 없으면 assets/skills/<id>.png
## 사용자가 영웅 도감에서 "그림 좌우 바꾸기"를 누른 영웅 (그림이 반대로 들어갔을 때 직접 바로잡는다)
static func is_flipped(hero_id: String) -> bool:
	var d = SaveManager.get_setting("art_flip", {})
	return d is Dictionary and bool(d.get(hero_id, false))


static func toggle_flip(hero_id: String) -> void:
	var d = SaveManager.get_setting("art_flip", {})
	if not (d is Dictionary):
		d = {}
	d = d.duplicate()
	d[hero_id] = not bool(d.get(hero_id, false))
	SaveManager.set_setting("art_flip", d)


static func skill_icon(skill) -> Texture2D:
	if skill == null:
		return null
	if skill.icon != null:
		return skill.icon
	return texture("skills", skill.id)


## 원 안에 그림을 채워 그린다 (스킬 버튼 등)
static func draw_in_circle(ci: CanvasItem, tex: Texture2D, center: Vector2, radius: float, modulate := Color.WHITE) -> void:
	var pts := PackedVector2Array()
	var uvs := PackedVector2Array()
	for i in 40:
		var d := Vector2.from_angle(TAU * i / 40.0)
		pts.append(center + d * radius)
		uvs.append(Vector2(0.5, 0.5) + d * 0.5)
	ci.draw_colored_polygon(pts, modulate, uvs, tex)


## 아이템 아이콘: 데이터에 넣은 icon, 없으면 assets/items/<id>.png
static func item_icon(item) -> Texture2D:
	if item == null:
		return null
	if item.icon != null:
		return item.icon
	return texture("items", item.id)
