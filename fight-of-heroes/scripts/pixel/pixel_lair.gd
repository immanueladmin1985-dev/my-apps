class_name PixelLair
extends Sprite2D
## 도트 보스 둥지. 어두울 때와 밝을 때 그림 두 장 사이를 몇 단계로 오가며 용암과 룬이 숨 쉬듯 빛난다.

const DIM := "res://assets/pixel/lair_dim.png"
const LIT := "res://assets/pixel/lair_lit.png"
## 횃불 불꽃: 6장씩 네 가지. 둥지 바닥은 가만히 있고 불꽃만 흔들린다
const FIRE := "res://assets/pixel/lair_fire.png"
const FIRE_CELL := Vector2(16, 20)
const TORCHES: Array[Vector2i] = [Vector2i(199, 102), Vector2i(263, 102), Vector2i(924, 102), Vector2i(988, 102), Vector2i(549, 107), Vector2i(639, 107), Vector2i(199, 148), Vector2i(263, 148), Vector2i(924, 148), Vector2i(988, 148), Vector2i(549, 171), Vector2i(639, 171), Vector2i(356, 315), Vector2i(420, 315), Vector2i(768, 315), Vector2i(832, 315), Vector2i(356, 361), Vector2i(420, 361), Vector2i(768, 361), Vector2i(832, 361), Vector2i(162, 417), Vector2i(226, 417), Vector2i(962, 417), Vector2i(1026, 417), Vector2i(162, 463), Vector2i(226, 463), Vector2i(962, 463), Vector2i(1026, 463)]
const GLOW := """
shader_type canvas_item;
uniform sampler2D lit : filter_nearest;
uniform vec2 dots;
void fragment() {
	vec2 d = floor(UV * dots);
	float t = floor(TIME * 10.0) / 10.0;
	float altar = step(length((d - vec2(594.0, 460.0)) / vec2(100.0, 64.0)), 1.0);
	float phase = 0.35 * (sin(d.x * 0.031 + d.y * 0.017) + sin(d.y * 0.053 - d.x * 0.012 + 1.7));
	float w = 0.5 + 0.5 * sin(6.2832 * mix(t / 4.0 + phase, t / 2.0, altar));
	w = floor(w * 4.0 + 0.5) / 4.0;
	vec4 a = texture(TEXTURE, UV);
	COLOR = vec4(mix(a.rgb, texture(lit, UV).rgb, w), a.a);
}
"""


static func usable(map: MapData) -> bool:
	return PixelHero.enabled() and map.id == "valley_02" and not map.lava_areas.is_empty() and ResourceLoader.exists(DIM)


func place(area: Rect2) -> PixelLair:
	texture = load(DIM)
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	centered = false
	position = area.position
	scale = area.size / texture.get_size()
	var sh := Shader.new()
	sh.code = GLOW
	var mat := ShaderMaterial.new()
	mat.shader = sh
	mat.set_shader_parameter("lit", load(LIT))
	mat.set_shader_parameter("dots", texture.get_size())
	material = mat
	# 용암에서 떠오르는 불티
	var p := CPUParticles2D.new()
	p.amount = 220
	p.lifetime = 2.4
	p.preprocess = 2.4
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.position = texture.get_size() * 0.5
	p.emission_rect_extents = texture.get_size() * 0.5
	p.direction = Vector2.UP
	p.spread = 35.0
	p.gravity = Vector2.ZERO
	p.initial_velocity_min = 8.0
	p.initial_velocity_max = 22.0
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(1, 0.85, 0.4, 0), Color(1, 0.75, 0.25), Color(0.95, 0.35, 0.1), Color(0.6, 0.1, 0.05, 0)])
	g.offsets = PackedFloat32Array([0.0, 0.15, 0.6, 1.0])
	p.color_ramp = g
	add_child(p)
	if ResourceLoader.exists(FIRE):
		var fire := Node2D.new()
		fire.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		fire.draw.connect(_draw_fire.bind(fire, load(FIRE)))
		add_child(fire)
		var beat := Timer.new()
		beat.wait_time = 0.11
		beat.autostart = true
		beat.timeout.connect(fire.queue_redraw)
		add_child(beat)
	return self


func _draw_fire(on: Node2D, tex: Texture2D) -> void:
	var beat := int(Time.get_ticks_msec() / 110.0)
	for i in TORCHES.size():
		var at := Vector2(TORCHES[i]) - Vector2(8, 19)
		var cell := Vector2((beat + i * 5) % 6, i % 4)
		on.draw_texture_rect_region(tex, Rect2(at, FIRE_CELL), Rect2(cell * FIRE_CELL, FIRE_CELL))
