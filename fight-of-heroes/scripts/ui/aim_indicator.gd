class_name AimIndicator
extends Node2D
## 월드 위에 그리는 조준 표시: 선택한 공격 대상, 스킬 사거리와 범위, 방향.

var hero = null
var controller: PlayerController = null
## 도트 조준 띠
var _strip: ColorRect = null


func setup(h, c: PlayerController) -> void:
	hero = h
	controller = c


func _process(_delta: float) -> void:
	queue_redraw()


func _draw() -> void:
	if _strip != null:
		_strip.visible = false
	if hero == null or controller == null or hero.is_dead:
		return
	if PixelDraw.on():
		_draw_dots()
		return
	var t = controller.selected
	if t != null and is_instance_valid(t) and not t.is_dead:
		var tp: Vector2 = t.global_position
		draw_arc(tp, t.radius + 9.0, 0, TAU, 40, Color(1, 0.25, 0.2, 0.95), 3.0)
	if controller.attack_held:
		draw_arc(hero.global_position, hero.attack.attack_range + hero.radius, 0, TAU, 64, Color(1, 1, 1, 0.25), 2.0)
	var slot := controller.aiming_slot
	if slot < 0:
		return
	var s: SkillData = hero.skill_caster.get_skill(slot)
	if s == null:
		return
	var pos: Vector2 = hero.global_position
	var aim := controller.manual_aim(slot, controller.aim_vec) if controller.aim_dragged else controller.auto_aim(slot)
	var c := Color(s.color, 0.35)
	var edge := Color(s.color.lightened(0.3), 0.85)
	if s.cast_range > 0.0:
		draw_arc(pos, s.cast_range, 0, TAU, 72, Color(1, 1, 1, 0.3), 2.0)
	match s.target_mode:
		Enums.TargetMode.SELF:
			if s.radius > 0.0:
				draw_circle(pos, s.radius, c)
				draw_arc(pos, s.radius, 0, TAU, 48, edge, 2.0)
		Enums.TargetMode.DIRECTION:
			var dir: Vector2 = aim.direction.normalized() if aim != null and aim.direction.length() > 0.01 else hero.facing
			var w := maxf(s.width, 20.0)
			var end := pos + dir * s.cast_range
			draw_line(pos, end, c, w)
			draw_line(pos + dir.orthogonal() * w * 0.5, end + dir.orthogonal() * w * 0.5, edge, 2.0)
			draw_line(pos - dir.orthogonal() * w * 0.5, end - dir.orthogonal() * w * 0.5, edge, 2.0)
		Enums.TargetMode.POINT:
			var p: Vector2 = aim.point if aim != null and aim.has_point else pos
			p = pos + (p - pos).limit_length(s.cast_range)
			draw_circle(p, maxf(s.radius, 20.0), c)
			draw_arc(p, maxf(s.radius, 20.0), 0, TAU, 48, edge, 2.0)
		Enums.TargetMode.UNIT:
			if aim != null and aim.unit != null and is_instance_valid(aim.unit):
				draw_arc(aim.unit.global_position, aim.unit.radius + 12.0, 0, TAU, 40, edge, 4.0)


## 도트로: 자리와 크기는 원래 조준 표시와 같다.
const STRIP := """
shader_type canvas_item;
render_mode unshaded;
uniform vec2 dot_size;
uniform vec2 dir;
uniform vec2 from;
uniform float len = 100.0;
uniform float half_w = 20.0;
uniform float move = 0.0;
uniform vec4 edge : source_color;
uniform vec4 fill : source_color;
varying vec2 at;
void vertex() { at = VERTEX - from; }
void fragment() {
	vec2 p = (floor(at / dot_size) + 0.5) * dot_size;
	float x = dot(p, dir);
	float y = abs(dot(p, vec2(-dir.y, dir.x)));
	float tip = min(half_w * 0.9, len * 0.3);
	float w = min(half_w, (len - x) / tip * half_w);
	if (x < 0.0 || x > len || y > w) { discard; }
	float rim = w - y;
	float v = mod(x + y * 0.8 - move, 64.0);
	COLOR = rim < 3.4 ? edge : (v < 12.0 ? vec4(edge.rgb, fill.a * 1.5) : fill);
}
"""


func _draw_strip(pos: Vector2, dir: Vector2, far: float, w: float, fill: Color, edge: Color) -> void:
	if _strip == null:
		_strip = ColorRect.new()
		_strip.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var sh := Shader.new()
		sh.code = STRIP
		var m := ShaderMaterial.new()
		m.shader = sh
		_strip.material = m
		add_child(_strip)
	var dot := PixelMap.dots()
	var box := (Vector2(far, far) + Vector2(w, w)) / dot
	box = box.ceil() * dot
	_strip.visible = true
	_strip.position = (pos / dot).round() * dot - box
	_strip.size = box * 2.0
	var m2: ShaderMaterial = _strip.material
	m2.set_shader_parameter("dot_size", dot)
	m2.set_shader_parameter("dir", dir)
	m2.set_shader_parameter("from", box)
	m2.set_shader_parameter("len", far)
	m2.set_shader_parameter("half_w", w * 0.5)
	m2.set_shader_parameter("move", fmod(Unit.now() * 90.0, 64.0))
	m2.set_shader_parameter("edge", edge)
	m2.set_shader_parameter("fill", fill)


func _draw_dots() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var t = controller.selected
	if t != null and is_instance_valid(t) and not t.is_dead:
		_target(t, 9.0, Color(1, 0.25, 0.2, 0.95))
	if controller.attack_held:
		PixelDraw.ground(self, hero.global_position, hero.attack.attack_range + hero.radius, 1, Color(1, 1, 1, 0.35))
	var slot := controller.aiming_slot
	if slot < 0:
		return
	var s: SkillData = hero.skill_caster.get_skill(slot)
	if s == null:
		return
	var pos: Vector2 = hero.global_position
	var aim := controller.manual_aim(slot, controller.aim_vec) if controller.aim_dragged else controller.auto_aim(slot)
	var c := Color(s.color, 0.3)
	var edge := Color(s.color.lightened(0.3), 0.9)
	if s.cast_range > 0.0:
		PixelDraw.ground(self, pos, s.cast_range, 1, Color(1, 1, 1, 0.4))
	match s.target_mode:
		Enums.TargetMode.SELF:
			if s.radius > 0.0:
				_area(pos, s.radius, c, edge)
		Enums.TargetMode.DIRECTION:
			var dir: Vector2 = aim.direction.normalized() if aim != null and aim.direction.length() > 0.01 else hero.facing
			_draw_strip(pos, dir, s.cast_range, maxf(s.width, 20.0), c, edge)
		Enums.TargetMode.POINT:
			var p: Vector2 = aim.point if aim != null and aim.has_point else pos
			_area(pos + (p - pos).limit_length(s.cast_range), maxf(s.radius, 20.0), c, edge)
		Enums.TargetMode.UNIT:
			if aim != null and aim.unit != null and is_instance_valid(aim.unit):
				_target(aim.unit, 12.0, edge)


func _area(p: Vector2, r: float, c: Color, edge: Color) -> void:
	PixelDraw.ground(self, p, r, 0, c)
	PixelDraw.ground(self, p, r, 2, edge)
	PixelDraw.ground(self, p, r * 0.92, 1, Color(edge, 0.35))


## 고른 상대: 고리와, 바깥에서 안쪽을 가리키는 네 개의 화살촉
func _target(u, more: float, c: Color) -> void:
	var dot := PixelMap.dots()
	var r: float = u.radius + more
	PixelDraw.ground(self, u.global_position, r, 2, c)
	var out := r + 9.0 + 3.0 * roundf(sin(Unit.now() * 7.0))
	for i in 4:
		var d := Vector2.from_angle(PI * 0.25 + PI * 0.5 * i)
		for j in 3:
			PixelDraw.dotted(self, u.global_position + d * (out + j * 3.2), 1 + j, dot, c)
