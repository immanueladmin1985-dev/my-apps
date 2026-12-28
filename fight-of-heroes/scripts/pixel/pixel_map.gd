class_name PixelMap
extends Node2D
## 도트 맵. 바닥은 그림 한 장, 서 있는 물건(나무, 풀숲, 상점, 분수, 횃불)은 조각 그림으로 얹어 조금씩 움직인다.
## assets/pixel/map_<id>.png 가 바닥과 벽, _things.png 가 물건, _walls.png 가 보스 둥지 위를 덮는 벽이다.

const DIR := "res://assets/pixel/map_"
const STEP := 0.15

static var _props := {}

var _things: Texture2D
var _list: Array = []
var _frame := -1
var _draw_node: Node2D


static func usable(map: MapData) -> bool:
	return PixelHero.enabled() and View.tilt < 1.0 and ResourceLoader.exists(DIR + map.id + ".png")


static func dots() -> Vector2:
	return Vector2(PixelHero.DOT, PixelHero.DOT / View.tilt)


## 룬, 금화, 와드처럼 맵 위에 놓이는 작은 물건. at 은 그림 가운데의 자리 (위로 올리려면 y 를 줄인다). 그림이 없으면 false
static func prop(on: Node2D, id: String, at: Vector2, tint := Color.WHITE) -> bool:
	if not PixelHero.enabled() or View.tilt >= 1.0 or not ResourceLoader.exists("res://assets/pixel/prop_" + id + ".png"):
		return false
	# 읽은 그림을 들고 있어야 한다. 놓아 버리면 흰 네모로 보인다.
	if not _props.has(id):
		_props[id] = load("res://assets/pixel/prop_" + id + ".png")
	var tex: Texture2D = _props[id]
	on.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	on.draw_set_transform(at, 0.0, dots())
	on.draw_texture(tex, -(tex.get_size() * 0.5).floor(), tint)
	on.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	return true


func build(map: MapData) -> PixelMap:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var info: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(DIR + map.id + ".json"))
	_sheet(DIR + map.id + ".png", Vector2.ZERO, map.size / Vector2(info.size[0], info.size[1]))
	if PixelLair.usable(map):
		add_child(PixelLair.new().place(map.lava_areas[0]))
	_things = load(DIR + map.id + "_things.png")
	_list = info.things
	_draw_node = Node2D.new()
	_draw_node.scale = dots()
	_draw_node.draw.connect(_draw_things)
	add_child(_draw_node)
	PixelBush.place(self, map, false)
	if info.walls != null:
		_sheet(DIR + map.id + "_walls.png", Vector2(info.walls[0], info.walls[1]) * dots(), dots())
	return self


func _sheet(path: String, pos: Vector2, size: Vector2) -> void:
	var s := Sprite2D.new()
	s.texture = load(path)
	s.centered = false
	s.position = pos
	s.scale = size
	add_child(s)


func _process(_delta: float) -> void:
	var f := int(Unit.now() / STEP)
	if f != _frame:
		_frame = f
		_draw_node.queue_redraw()


func _draw_things() -> void:
	for i in _list.size():
		var t: Array = _list[i]
		var cells: Array = t[0]
		var c: Array = cells[(_frame + i * 7) % cells.size()]
		var size := Vector2(t[1][0], t[1][1])
		_draw_node.draw_texture_rect_region(_things, Rect2(Vector2(t[2], t[3]), size), Rect2(Vector2(c[0], c[1]), size))
