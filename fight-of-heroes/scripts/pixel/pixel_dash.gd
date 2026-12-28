class_name PixelDash
extends Node
## 큰 몬스터가 돌진하는 동안 지나간 자리마다 작은 도트 자국을 남긴다.

var unit = null
var fam := ""
var _last := Vector2.INF
var _t := 0.0


static func follow(u, style: String) -> void:
	var f := PixelFx.family(style, u)
	if not PixelFx.enabled() or f == "" or not (u is Monster):
		return
	var d := PixelDash.new()
	d.unit = u
	d.fam = f
	u.get_parent().add_child(d)


func _physics_process(delta: float) -> void:
	_t += delta
	if not is_instance_valid(unit) or unit.is_dead or _t > 2.0 or (_t > 0.1 and not unit.is_dashing()):
		queue_free()
		return
	var p: Vector2 = unit.global_position
	if p.distance_to(_last) < 42.0:
		return
	var side := Vector2(0, unit.radius * 0.6)
	_last = p
	if PixelFx.sheet("d_" + fam + "_l").is_empty():
		PixelFx.play(get_tree(), "s_" + fam + "_h", p + side, true, 1.3)
	else:
		PixelFx.both(get_tree(), "d_" + fam, p + side + Vector2(0, 16.0 * (1.0 if get_child_count() % 2 == 0 else -1.0)))
