extends CanvasGroup
## 스킬 효과를 도트로 바꿔 보이는 층: 효과를 모두 그린 뒤 화면에서 같은 크기의 점으로 묶는다.

const DOTS := """
shader_type canvas_item;
render_mode unshaded;
uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_nearest;
uniform float dot_px = 3.0;
void fragment() {
	vec2 px = floor(FRAGCOORD.xy / dot_px);
	vec4 c = textureLod(screen_texture, (px + 0.5) * dot_px * SCREEN_PIXEL_SIZE, 0.0);
	if (c.a > 0.0001) { c.rgb /= c.a; }
	float odd = mod(px.x + px.y, 2.0) * 0.5 - 0.25;
	float a = floor(c.a * 12.0 + 0.5) / 12.0;
	COLOR = vec4(floor(c.rgb * 7.0 + 0.5) / 7.0, clamp(a, 0.0, 1.0));
}
"""


func _ready() -> void:
	if not PixelHero.enabled():
		# 예전 그림일 때는 묶지 않고 하나씩 그린다
		RenderingServer.canvas_item_set_canvas_group_mode(get_canvas_item(), RenderingServer.CANVAS_GROUP_MODE_DISABLED)
		return
	var sh := Shader.new()
	sh.code = DOTS
	var mat := ShaderMaterial.new()
	mat.shader = sh
	material = mat


func _process(_delta: float) -> void:
	if material != null:
		var k := get_viewport().get_screen_transform().get_scale().x * get_canvas_transform().get_scale().x
		material.set_shader_parameter("dot_px", maxf(1.0, roundf(PixelHero.DOT * k)))
