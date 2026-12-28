class_name PixelBush
extends Node2D
## 통째로 그린 큰 수풀. 뒤쪽과 가운데 잎은 바닥에, 앞줄 잎은 유닛들 사이에 놓아
## 수풀 안에 선 유닛의 다리만 가린다. 숨는 규칙과 넓이는 Bushes 그대로다.

const KINDS := ["a", "b", "c"]
## 유닛과 앞뒤를 가르는 줄 (원점에서 아래로 점 단위): 이보다 아래에 선 유닛은 잎 앞에 보인다. 몸이 반 넘게 가려지지 않는 곳으로 정했다
const FRONT := 24.0

var _low: Array = []
var _s: Array = []
var _at := Vector2.ZERO
var _shift := 0.0
var _frame := -1


static func usable() -> bool:
	return PixelFx.enabled() and not PixelFx.sheet("bush_a_l").is_empty()


## 수풀마다 한 층씩. front 면 앞줄 잎.
static func place(on: Node, map: MapData, front: bool) -> void:
	if not usable():
		return
	for i in map.bushes.size():
		var b: Vector3 = map.bushes[i]
		var n := PixelBush.new()
		n._s = PixelFx.sheet("bush_%s_%s" % [KINDS[i % KINDS.size()], "h" if front else "l"])
		n._shift = i * 0.7
		n.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		var down := Vector2(0, FRONT if front else 0.0) * PixelMap.dots()
		n._at = -Vector2(0, FRONT if front else 0.0)
		n.position = Vector2(b.x, b.y).snapped(PixelMap.dots()) + down
		n.scale = PixelMap.dots()
		on.add_child(n)


func _process(_delta: float) -> void:
	var f := int((Unit.now() + _shift) * float(_s[1].fps))
	if f != _frame:
		_frame = f
		queue_redraw()


func _draw() -> void:
	var f: Array = _s[1].frames[_frame % _s[1].frames.size()] if _frame >= 0 else _s[1].frames[0]
	draw_texture_rect_region(_s[0], Rect2(_at + Vector2(f[4], f[5]), Vector2(f[2], f[3])), Rect2(f[0], f[1], f[2], f[3]))
