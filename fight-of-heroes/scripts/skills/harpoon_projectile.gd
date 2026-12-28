class_name HarpoonProjectile
extends Projectile
## 작살: 던진 유닛에서 작살 머리까지 사슬을 그린다.


func _ready() -> void:
	_dot = PixelShot.look(self)  # 입자 꼬리 대신 사슬을 그린다
	if _dot != "":
		PixelShot.premult(self)


func _draw() -> void:
	if _dot != "":
		if is_instance_valid(owner_unit) and _traveled > 50.0:
			# 사슬은 손에서 작살 끝 고리까지
			var up := Vector2(0, (PixelSkill.LAUNCH[_dot][1] * PixelHero.DOT + owner_unit.radius * 0.8) / View.tilt)
			draw_set_transform_matrix(Transform2D(-rotation, Vector2.ZERO))
			var hand: Vector2 = owner_unit.global_position - global_position + up + Vector2(26.0 * signf(direction.x if direction.x != 0.0 else 1.0), 0)
			PixelSkill.links(self, hand, up - direction * (34.0 if _dot == "p_harpoon" else 56.0))
			draw_set_transform_matrix(Transform2D.IDENTITY)
		PixelShot.draw(self, _dot, _age)
		return
	var back := Vector2(-40, 0)
	if owner_unit != null and is_instance_valid(owner_unit):
		back = to_local(owner_unit.global_position)
	var len := back.length()
	var dir := back / maxf(1.0, len)
	# 사슬: 고리를 번갈아 그린다
	var n := int(len / 14.0)
	draw_line(Vector2.ZERO, back, Color(0.1, 0.12, 0.15, 0.7), 5.0)
	for i in n:
		var p := dir * (i * 14.0 + 7.0)
		if i % 2 == 0:
			draw_circle(p, 4.0, Color(0.72, 0.78, 0.85))
		else:
			draw_line(p - dir * 5.0, p + dir * 5.0, Color(0.55, 0.62, 0.7), 3.0)
	# 작살 머리 (오른쪽을 향함)
	var w := maxf(10.0, width * 0.35)
	var head := PackedVector2Array([Vector2(22, 0), Vector2(0, -w), Vector2(6, 0), Vector2(0, w)])
	draw_colored_polygon(head, Color(0.85, 0.9, 0.95))
	head.append(head[0])
	draw_polyline(head, Color(0.1, 0.1, 0.12), 2.0)
	draw_line(Vector2(-12, 0), Vector2(4, 0), Color(0.45, 0.32, 0.2), 5.0)
	# 미늘
	draw_line(Vector2(2, -w * 0.6), Vector2(-6, -w * 1.1), Color(0.85, 0.9, 0.95), 3.0)
	draw_line(Vector2(2, w * 0.6), Vector2(-6, w * 1.1), Color(0.85, 0.9, 0.95), 3.0)
