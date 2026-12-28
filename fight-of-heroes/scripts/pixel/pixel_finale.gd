class_name PixelFinale
extends Node2D
## 최종 보스를 잡았을 때의 마지막 장면: 시점이 보스로 옮겨 가고, 보스가 빛으로 갈라져 크게 터지며 사라진다.
## 승패와 기록은 이 장면이 시작되기 전에 이미 정해져 있다. 폰마다 따로 보여 주며, 화면을 누르면 건너뛴다.

signal done

## 보스가 쓰러진 뒤 그림이 시작될 때까지: 마지막 일격이 보이고 시점이 옮겨 간다
const LEAD := {"ancient_dragon": 0.42}
const AFTER := 2.0
const LIGHT := """
shader_type canvas_item;
render_mode blend_premul_alpha, unshaded;
uniform float t = 0.0;
uniform float boom = 4.3;
uniform float over = 0.0;
uniform vec2 heart = vec2(0.0, -70.0);
uniform vec3 deep : source_color = vec3(0.62, 0.2, 1.0);
uniform vec3 pale : source_color = vec3(1.0, 0.62, 1.0);
uniform vec2 dots = vec2(1400.0, 800.0);
float seg(float x, float a, float b) { return clamp((x - a) / (b - a), 0.0, 1.0); }
float ring(vec2 p, float r, float w) { return clamp(1.0 - abs(length(p / vec2(1.0, 0.62)) - r) / w, 0.0, 1.0); }
float bayer(vec2 p) {
	vec2 a = mod(p, 2.0); vec2 b = mod(floor(p / 2.0), 2.0);
	float lo = a.x * 2.0 + a.y * 3.0 - 4.0 * a.x * a.y;
	float hi = b.x * 2.0 + b.y * 3.0 - 4.0 * b.x * b.y;
	return (lo * 4.0 + hi + 0.5) / 16.0;
}
void fragment() {
	vec2 p = floor(UV * dots) - dots * vec2(0.5, 0.6);
	float after = t - boom;
	float calm = smoothstep(0.0, 1.0, seg(t, 0.75, 1.7));
	float power = smoothstep(0.0, 1.0, seg(t, 1.5, boom - 0.4));
	float gone = after < 0.0 ? smoothstep(0.0, 1.0, seg(after, -0.35, -0.05)) : 0.0;
	vec2 h = p - heart;
	vec3 add = vec3(0.0);
	float dark = 0.0;
	if (over < 0.5) {
		dark = after < 0.0 ? 0.42 * calm + 0.18 * power + 0.2 * gone : 0.34 * (1.0 - smoothstep(0.5, 1.7, after));
		float glow = exp(-dot(h / vec2(1.0, 0.8), h / vec2(1.0, 0.8)) / (2.0 * pow(60.0 + 80.0 * power, 2.0)));
		add += deep * glow * (after < 0.0 ? 0.55 * power * (1.0 - gone) : 0.0);
		if (after >= 0.0) { add += (deep * 0.5 + pale * 0.35) * exp(-dot(p, p) / 26000.0) * exp(-after * 1.7); }
		float ci = after < 0.0 ? power * (1.0 - gone) : 1.4 * exp(-after * 1.5);
		add += deep * 1.1 * ci * max(ring(p, 56.0, 3.0), 0.7 * ring(p, 37.0, 2.5));
		if (after < 0.0) {
			for (int i = 0; i < 13; i++) {
				float n = float(i);
				float a = (mod(n * 7.0, 13.0) + 0.5) / 13.0 * 6.2832 + 0.12 * sin(t * 2.0 + n);
				float t0 = 1.6 + (boom - 2.4) * n / 13.0;
				float k = smoothstep(0.0, 1.0, seg(t, t0, t0 + 0.35)) * (1.0 - gone);
				float len = 170.0 + 130.0 * fract(n * 0.618);
				float u = dot(h, vec2(cos(a), sin(a)));
				float v = abs(dot(h, vec2(-sin(a), cos(a))));
				float w = 7.0 + 9.0 * fract(n * 0.37);
				float b = clamp(1.0 - v / (w * (0.25 + u / len)), 0.0, 1.0) * step(0.0, u) * clamp(1.15 - u / (len * k + 0.01), 0.0, 1.0);
				add += (pale * 0.75 + deep * 0.2) * b * (0.42 + 0.14 * sin(t * 17.0 + n * 5.0));
			}
		}
	} else if (after >= 0.0) {
		float w = 26.0 * exp(-after * 2.2) + 1.5;
		float up = clamp((6.0 - p.y - 0.02 * p.x * p.x) / 10.0, 0.0, 1.0);
		add += pale * 1.3 * clamp(1.3 - abs(p.x) / w, 0.0, 1.0) * up * exp(-after * 1.1);
		add += deep * 0.7 * clamp(1.0 - abs(p.x) / (w * 2.8), 0.0, 1.0) * up * exp(-after * 1.6);
		vec2 q = p + vec2(0.0, 4.0);
		add += vec3(1.0, 0.92, 1.0) * 1.2 * ring(q, 430.0 * (1.0 - exp(-after * 1.9)), 16.0 * (1.0 + after)) * exp(-after * 2.6);
		float u1 = after - 0.12;
		if (u1 > 0.0) { add += pale * 1.2 * ring(q, 300.0 * (1.0 - exp(-u1 * 1.9)), 10.0 * (1.0 + u1)) * exp(-u1 * 2.6); }
		float u2 = after - 0.3;
		if (u2 > 0.0) { add += vec3(1.0, 0.78, 0.35) * 1.2 * ring(q, 210.0 * (1.0 - exp(-u2 * 1.9)), 7.0 * (1.0 + u2)) * exp(-u2 * 2.6); }
		vec2 g = p + vec2(0.0, 20.0);
		add += vec3(1.0, 0.92, 1.0) * 1.8 * exp(-dot(g, g) / 7200.0) * exp(-after * 4.5);
	}
	float by = bayer(floor(UV * dots));
	add = floor(add * 7.0 + by) / 7.0;
	dark = floor(dark * 26.0 + by) / 26.0;
	COLOR = vec4(clamp(add, 0.0, 1.0), clamp(dark, 0.0, 1.0));
}
"""

static var current: PixelFinale = null

var battle
var boss_id := 0
var t := 0.0
var over := false
var resume := false
var lead := 1.0
var boom := 4.3
var body: PixelEnd
var _spot := Vector2.ZERO
var _from := Vector2.ZERO
var _zoom := Vector2.ONE
var _lights: Array = []
var _dusts: Array = []
var _hidden: Array = []
var _embers: CPUParticles2D
var _bars: Array = []
var _flash: ColorRect
var _layer: CanvasLayer
var _boomed := false
var _roared := false
var _heart := Vector2.ZERO


## 장면이 나오는 동안에는 체력 막대를 감춘다
static func playing() -> bool:
	return is_instance_valid(current) and not current.over


static func owns(u) -> bool:
	return is_instance_valid(current) and not current.over and current.boss_id == u.get_instance_id()


## 최종 보스가 쓰러졌을 때 부른다. go_on 이면 장면 뒤에 경기를 이어 간다 (몬스터 구경 화면).
static func start(boss, go_on := false) -> void:
	if is_instance_valid(current) and not current.over:
		return
	if boss == null or not is_instance_valid(boss) or not PixelEnd.has(boss.data.id) or not boss.is_inside_tree():
		return
	var scene = boss.get_tree().current_scene
	if scene == null or not ("camera" in scene) or not ("hud" in scene):
		return
	current = PixelFinale.new()
	current.resume = go_on
	current._begin(scene, boss)


## 와이파이 대전 참가자: 끝났다는 소식을 받으면 화면에 있는 최종 보스로 시작한다
static func start_for_guest(tree: SceneTree) -> void:
	for b in tree.get_nodes_in_group("bosses"):
		if b is Monster and b.is_final_boss():
			start(b)
			return


## 장면이 나오는 동안 결과 화면을 미룬다. 장면이 있었으면 true
static func wait() -> bool:
	if not is_instance_valid(current) or current.over:
		return false
	await current.done
	return true


func _begin(scene, boss) -> void:
	battle = scene
	boss_id = boss.get_instance_id()
	process_mode = Node.PROCESS_MODE_ALWAYS
	for e in scene.get_tree().get_nodes_in_group("pixel_end"):
		if e.get_meta("unit") == boss_id:
			e.queue_free()
	PixelEnd._shown[boss_id] = true
	body = PixelEnd.new().setup(boss)
	body.set_process(false)
	_spot = body.position
	boss.get_node("Visual").visible = false
	lead = float(LEAD.get(boss.data.id, 1.1))
	boom = lead + float(body.info.boom)
	_heart = Vector2(-body.info.heart[0] if body.flip else body.info.heart[0], body.info.heart[1])
	scene.add_child(self)
	scene.world.add_child(body)
	_lights = [_light(false), _light(true)]
	scene.add_child(_lights[0])
	scene.move_child(_lights[0], scene.world.get_index())
	scene.add_child(_lights[1])
	scene.move_child(_lights[1], scene.hud.get_index())
	_embers = _dust(150, 1.8, false)
	scene.add_child(_embers)
	scene.move_child(_embers, scene.hud.get_index())
	_layer = CanvasLayer.new()
	_layer.layer = 50
	_layer.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(_layer)
	for i in 2:
		var bar := ColorRect.new()
		bar.color = Color(0.02, 0.015, 0.045)
		bar.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE if i == 0 else Control.PRESET_BOTTOM_WIDE)
		_layer.add_child(bar)
		_bars.append(bar)
	_flash = ColorRect.new()
	_flash.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_flash.color = Color(1, 1, 1, 0)
	_flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_layer.add_child(_flash)
	_from = scene.camera.get_screen_center_position()
	_zoom = scene.camera.zoom
	scene.camera.process_mode = Node.PROCESS_MODE_ALWAYS
	scene.camera.position_smoothing_enabled = false
	scene.camera.global_position = _from
	if scene.fog != null:
		scene.fog.visible = false
	_hidden = [scene.get_node_or_null("Effects"), scene.get_node_or_null("FloatingText"), scene.get_node_or_null("AimIndicator"), scene.get_node_or_null("PixelHigh"), scene.get_node_or_null("PixelLow")].filter(func(n): return n != null and n.visible)
	for n in _hidden:
		n.visible = false
	for u in scene.get_tree().get_nodes_in_group("units"):
		u.velocity = Vector2.ZERO
		var v = u.get_node("Visual")
		v.queue_redraw()
		if v.pixel != null:
			v.pixel.process_mode = Node.PROCESS_MODE_ALWAYS
	scene.hud.visible = false
	scene.get_tree().paused = true


func _light(above: bool) -> Node2D:
	var r := Sprite2D.new()
	var img := Image.create(1, 1, false, Image.FORMAT_RGBA8)
	img.fill(Color.WHITE)
	r.texture = ImageTexture.create_from_image(img)
	var size := Vector2(1400, 800)
	r.scale = size * PixelMap.dots()
	r.centered = false
	r.position = _spot - size * Vector2(0.5, 0.6) * PixelMap.dots()
	var sh := Shader.new()
	sh.code = LIGHT
	var m := ShaderMaterial.new()
	m.shader = sh
	m.set_shader_parameter("over", 1.0 if above else 0.0)
	m.set_shader_parameter("boom", boom)
	m.set_shader_parameter("heart", _heart)
	m.set_shader_parameter("deep", Color(body.info.col[0], body.info.col[1], body.info.col[2]))
	m.set_shader_parameter("pale", Color(body.info.pale[0], body.info.pale[1], body.info.pale[2]))
	m.set_shader_parameter("dots", size)
	r.material = m
	return r


## 빛 알갱이: 터지기 전에는 바닥에서 떠오르고, 터질 때는 사방으로 흩어졌다가 천천히 내린다
func _dust(amount: int, life: float, burst: bool) -> CPUParticles2D:
	var p := CPUParticles2D.new()
	p.process_mode = Node.PROCESS_MODE_ALWAYS
	p.position = _spot + (_heart * PixelMap.dots() if burst else Vector2.ZERO)
	p.scale = PixelMap.dots()
	p.amount = amount
	p.lifetime = life
	p.lifetime_randomness = 0.6
	p.emitting = false
	var pale := Color(body.info.pale[0], body.info.pale[1], body.info.pale[2])
	var g := Gradient.new()
	if burst:
		p.one_shot = true
		p.explosiveness = 0.97
		p.spread = 180.0
		p.initial_velocity_min = 30.0
		p.initial_velocity_max = 330.0
		p.damping_min = 60.0
		p.damping_max = 110.0
		p.gravity = Vector2(0, 32)
		p.emission_shape = CPUParticles2D.EMISSION_SHAPE_SPHERE
		p.emission_sphere_radius = 14.0
		p.scale_amount_min = 1.0
		p.scale_amount_max = 2.6
		g.offsets = PackedFloat32Array([0.0, 0.2, 0.6, 1.0])
		g.colors = PackedColorArray([Color.WHITE, pale, Color(1.0, 0.8, 0.4), Color(0.7, 0.4, 0.5, 0.0)])
	else:
		p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
		p.emission_rect_extents = Vector2(260, 110)
		p.direction = Vector2.UP
		p.spread = 12.0
		p.gravity = Vector2.ZERO
		p.initial_velocity_min = 20.0
		p.initial_velocity_max = 60.0
		g.offsets = PackedFloat32Array([0.0, 0.2, 1.0])
		g.colors = PackedColorArray([Color(pale, 0.0), pale, Color(pale, 0.0)])
	p.color_ramp = g
	return p


static func _ease(x: float) -> float:
	x = clampf(x, 0.0, 1.0)
	return x * x * (3.0 - 2.0 * x)


func _process(delta: float) -> void:
	if over:
		return
	t += minf(delta, 0.1)
	body.t = maxf(0.0, t - lead)
	if int(body.t * float(body.info.fps)) >= body.info.frames.size():
		body.visible = false
	body.queue_redraw()
	for l in _lights:
		l.material.set_shader_parameter("t", t)
	var after := t - boom
	if t > 1.6 and not _roared:
		_roared = true
		AudioManager.play("roar", 0.0, 1.2)
	_embers.emitting = t > 1.5 and after < -0.5
	if after >= 0.0 and not _boomed:
		_boomed = true
		for i in 2:
			var p := _dust(620, 1.9 + i * 0.5, true)
			battle.add_child(p)
			battle.move_child(p, battle.hud.get_index())
			p.emitting = true
			_dusts.append(p)
		AudioManager.play("explosion", 0.0, 1.3)
	# 화면이 번쩍이는 것은 터질 때 한 번뿐이다
	_flash.color.a = 0.0 if after < 0.0 else 0.85 * pow(1.0 - clampf((after - 0.05) / 0.28, 0.0, 1.0), 1.5)
	var k := _ease((t - 0.45) / 0.95)
	var c: Vector2 = _from.lerp(_spot + Vector2(0, -58) * PixelMap.dots(), k)
	var z := 1.0 + 0.35 * k + 0.17 * _ease((t - 1.8) / maxf(0.5, boom - 1.9))
	if after >= 0.0:
		z = lerpf(1.52, 1.1, 1.0 - exp(-after * 3.2))
	var shake := 0.0
	if after >= 0.0:
		shake = 13.0 * exp(-after * 4.5)
	elif t > 1.5 and after < -0.3:
		shake = 3.6 * _ease((t - 1.5) / maxf(0.5, boom - 2.0))
	c += Vector2(randf_range(-shake, shake), randf_range(-shake, shake))
	battle.camera.global_position = c
	battle.camera.zoom = _zoom * z
	var view := get_viewport_rect().size
	var bar := view.y * 0.08 * _ease((t - 0.5) / 0.7) * (1.0 - _ease((after - 1.3) / 0.5))
	_bars[0].offset_bottom = bar
	_bars[1].offset_top = -bar
	if after >= AFTER:
		finish()


func _input(e: InputEvent) -> void:
	if over or t < 0.8:
		return
	if (e is InputEventScreenTouch or e is InputEventMouseButton) and e.pressed:
		get_viewport().set_input_as_handled()
		finish()


func finish() -> void:
	if over:
		return
	over = true
	_flash.color.a = 0.0
	for b in _bars:
		b.visible = false
	battle.hud.visible = true
	battle.get_tree().paused = false
	if is_instance_valid(body):
		body.queue_free()
	_embers.queue_free()
	for l in _lights:
		l.queue_free()
	for p in _dusts:
		battle.get_tree().create_timer(2.5).timeout.connect(p.queue_free)
	for u in battle.get_tree().get_nodes_in_group("units"):
		if u.get_node("Visual").pixel != null:
			u.get_node("Visual").pixel.process_mode = Node.PROCESS_MODE_INHERIT
	if resume:
		for n in _hidden:
			n.visible = true
		battle.camera.zoom = _zoom
		battle.camera.process_mode = Node.PROCESS_MODE_INHERIT
		battle.camera.position_smoothing_enabled = true
		if battle.fog != null:
			battle.fog.visible = true
	done.emit()
	queue_free()
