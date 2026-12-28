class_name PixelZone
extends Node2D
## 위험 표시, 퍼지는 고리, 광선처럼 크기와 방향이 그때그때 다른 효과를 점으로 그린다.
## 범위의 크기와 차오르는 시간은 스킬 값을 그대로 받아 쓴다.

const COLORS := {
	"fire": [Color(1, 0.97, 0.7), Color(1, 0.78, 0.25), Color(0.98, 0.42, 0.1), Color(0.62, 0.12, 0.06)],
	"ice": [Color(1, 1, 1), Color(0.75, 0.95, 1), Color(0.4, 0.75, 1), Color(0.15, 0.35, 0.75)],
	"void": [Color(1, 0.85, 1), Color(0.95, 0.5, 1), Color(0.6, 0.22, 0.95), Color(0.22, 0.06, 0.38)],
	"wood": [Color(0.95, 1, 0.65), Color(0.62, 0.92, 0.32), Color(0.3, 0.62, 0.2), Color(0.14, 0.32, 0.12)],
	"earth": [Color(0.98, 0.9, 0.72), Color(0.85, 0.7, 0.48), Color(0.58, 0.44, 0.3), Color(0.27, 0.2, 0.15)],
	"holy": [Color(1, 1, 0.9), Color(1, 0.9, 0.45), Color(0.95, 0.65, 0.15), Color(0.5, 0.3, 0.08)],
	"heal": [Color(0.95, 1, 0.85), Color(0.6, 1, 0.5), Color(0.2, 0.8, 0.35), Color(0.06, 0.35, 0.16)],
	"poison": [Color(0.95, 1, 0.6), Color(0.66, 0.95, 0.25), Color(0.34, 0.68, 0.16), Color(0.24, 0.12, 0.34)],
	"steel": [Color(1, 1, 1), Color(1, 0.93, 0.68), Color(0.86, 0.72, 0.42), Color(0.42, 0.34, 0.26)],
	"shade": [Color(0.94, 0.96, 1), Color(0.66, 0.74, 0.95), Color(0.32, 0.4, 0.72), Color(0.08, 0.1, 0.24)],
	"star": [Color(1, 1, 1), Color(1, 0.85, 0.95), Color(1, 0.55, 0.8), Color(0.55, 0.25, 0.62)],
	"ki": [Color(1, 1, 0.88), Color(1, 0.92, 0.45), Color(1, 0.7, 0.18), Color(0.62, 0.3, 0.06)],
	"bullet": [Color(1, 1, 0.92), Color(1, 0.86, 0.5), Color(0.95, 0.56, 0.2), Color(0.38, 0.28, 0.22)],
	"soul": [Color(0.95, 0.92, 1), Color(0.82, 0.62, 1), Color(0.52, 0.28, 0.85), Color(0.16, 0.06, 0.28)],
	"tech": [Color(0.94, 1, 1), Color(0.55, 0.96, 1), Color(0.18, 0.7, 0.85), Color(0.08, 0.26, 0.4)],
	"time": [Color(1, 0.97, 0.82), Color(0.6, 0.95, 0.9), Color(0.22, 0.68, 0.7), Color(0.1, 0.24, 0.38)],
	"tide": [Color(1, 1, 1), Color(0.68, 0.92, 1), Color(0.24, 0.6, 0.86), Color(0.07, 0.2, 0.4)],
	"music": [Color(1, 0.98, 0.92), Color(1, 0.76, 0.95), Color(0.72, 0.5, 1), Color(0.24, 0.24, 0.62)],
}
enum { CIRCLE, STRIP, SECTOR, SHOCK, BEAM, SWEEP, GAZE, SWIRL, SIGIL, GROUND, STREAK }
const CODE := """
shader_type canvas_item;
render_mode unshaded, blend_premul_alpha;
uniform int mode;
uniform vec2 dots = vec2(1.6, 2.16);
uniform float r = 100.0;
uniform float r0 = 0.0;
uniform float k = 0.0;
uniform float t = 0.0;
uniform float a = 0.0;
uniform float half_a = 0.3;
uniform float w = 50.0;
uniform float lift = 0.0;
uniform vec2 range_a = vec2(0.0);
uniform float turn = 0.0;
uniform float busy = 1.0;
uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3;
varying vec2 at;
void vertex() { at = VERTEX; }
float bayer(vec2 g) {
	ivec2 p = ivec2(mod(g, 4.0));
	int m[16] = int[](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
	return (float(m[p.y * 4 + p.x]) + 0.5) / 16.0;
}
void put(inout vec4 o, bool m, vec3 c, float al) { if (m) { o = vec4(mix(o.rgb, c, al), o.a + (1.0 - o.a) * al); } }
float wrap(float x) { return mod(x + PI, TAU) - PI; }
void fragment() {
	vec2 g = floor(at / dots);
	vec2 q = (g + 0.5) * dots;
	float b = bayer(g);
	float d = dots.x;
	float l = length(q);
	float an = atan(q.y, q.x);
	vec3 red = vec3(1.0, 0.22, 0.18);
	vec3 edge = (int(t * 9.0) % 2 == 1 || k < 0.6) ? red : vec3(1.0, 0.6, 0.45);
	vec4 o = vec4(0.0);
	if (mode == 0) {
		bool in_ = l < r;
		put(o, in_ && b < 0.55, c3, 0.55);
		put(o, in_ && l < r * k && b < 0.5, c2, 0.75);
		put(o, in_ && abs(l - r * k) < d * 1.2, c1, 0.9);
		put(o, abs(l - (r - d)) < d * 1.4, edge, 1.0);
		put(o, abs(l - r * 0.93) < d && sin(an * floor(r / d * 0.22) + t * 3.0) > 0.2, red, 0.8);
	} else if (mode == 1) {
		vec2 e = vec2(cos(a), sin(a));
		float u = dot(q, e);
		float v = abs(dot(q, vec2(-e.y, e.x)));
		bool in_ = u > 0.0 && u < r && v < w * 0.5;
		put(o, in_ && b < 0.55, c3, 0.55);
		put(o, in_ && u < r * k && b < 0.5, c2, 0.75);
		put(o, in_ && u < r * k && abs(mod((u + v) / d * 0.12 - t * 5.0, 4.0)) < 0.35, c1, 0.8);
		put(o, in_ && (v > w * 0.5 - d * 1.7 || u > r - d * 2.0 || u < d * 1.7), edge, 1.0);
	} else if (mode == 2) {
		float da = wrap(an - a);
		if (turn != 0.0) {
			float s = mod(an - range_a.x, TAU);
			bool come = l > r0 && l < r && s < range_a.y - range_a.x;
			put(o, come && b < 0.3, c3, 0.5);
			put(o, come && abs(mod(s * 6.0 * sign(turn) - t * 4.0 + abs(l - (r0 + r) * 0.5) / 90.0, 5.0)) < 0.28 && b < 0.8, c1, 0.7);
			put(o, abs(l - r0) < d * 1.3 && r0 > 0.0, vec3(0.5, 1.0, 0.6), 0.9);
		}
		bool in_ = l > r0 && l < r && abs(da) < half_a;
		put(o, in_ && b < 0.55, c3, 0.6);
		put(o, in_ && l < mix(r0, r, k) && b < 0.5, c2, 0.75);
		put(o, in_ && l < mix(r0, r, k) && abs(mod((l + abs(da) * l * 0.6) / d * 0.1 - t * 5.0, 4.0)) < 0.35, c1, 0.8);
		float side = l * sin(max(half_a - abs(da), 0.0));
		put(o, in_ && (side < d * 1.8 || l > r - d * 1.8 || (r0 > 0.0 && l < r0 + d * 1.8)), edge, 1.0);
	} else if (mode == 3) {
		for (int i = 0; i < 2; i++) {
			float v = t - float(i) * 0.09;
			float s = i == 0 ? 1.0 : 0.72;
			if (v > 0.0 && v < 0.6) {
				float R = r * (0.2 + 0.8 * (1.0 - exp(-v * 7.0))) * s;
				float f = 1.0 - v / 0.6;
				float ww = (3.4 * f + 0.6) * d * (1.0 + 0.5 * sin(an * 9.0 + r) + 0.35 * sin(an * 23.0));
				put(o, abs(l - R) < ww && b < f * 1.5, v < 0.2 ? c1 : c2, 1.0);
				put(o, abs(l - R) < ww * 0.4 && b < f * 1.25, c0, 1.0);
			}
		}
	} else if (mode == 4) {
		vec2 e = vec2(cos(a), sin(a));
		vec2 p = q;
		float u0 = dot(q, e);
		p.y += lift * (1.0 - clamp(u0 / r, 0.0, 1.0));
		float u = dot(p, e);
		float v = dot(p, vec2(-e.y, e.x));
		float f = 1.0 - smoothstep(0.42, 0.66, t);
		float ph = u / d;
		float ww = (w * 0.44 + d * (2.5 * sin(ph * 0.16 - t * 46.0) + 1.5 * sin(ph * 0.37 + t * 31.0))) * f * clamp(u / 50.0 + 0.35, 0.0, 1.0);
		bool in_ = u > 0.0 && u < r;
		float av = abs(v);
		float gl = in_ ? exp(-pow(v / (ww + 14.0), 2.0)) * 0.6 * f : 0.0;
		put(o, in_ && av < ww * 1.25, c3, 1.0);
		put(o, in_ && av < ww, c2, 1.0);
		put(o, in_ && av < ww * 0.68, c1, 1.0);
		put(o, in_ && av < ww * 0.36, vec3(1.0), 1.0);
		float hx = sin(ph * 0.13 - t * 30.0) * ww * 1.35;
		put(o, in_ && abs(v - hx) < d * 0.9 && f > 0.05, c0, 1.0);
		put(o, in_ && abs(v + hx) < d * 0.9 && f > 0.05, c1, 1.0);
		float tip = length(p - e * r) / (30.0 * f + 1.0);
		put(o, tip < 1.0 && b < 1.3 - tip && f > 0.05, tip < 0.6 ? vec3(1.0) : c1, 1.0);
		if (o.a < 0.5) { o.rgb += floor(gl * 7.0 + b) / 7.0 * c2; }
	} else if (mode == 5) {
		float da = wrap(an - a);
		float f = clamp((l - r0) / (r - r0), 0.0, 1.0);
		float ph = l / d;
		float z = abs(da) / half_a;
		float jag = 0.86 + 0.14 * sin(floor(ph / 7.0) * 2.4 - floor(t * 18.0) * 1.7);
		bool in_ = l > r0 && l < r;
		float grain = sin(ph * 0.21 - t * 38.0 + sin(floor(da * l / d / 3.0) * 1.9) * 2.0);
		put(o, in_ && z < jag, c3, 0.92);
		put(o, in_ && z < jag * 0.86, c2, 0.95);
		put(o, in_ && z < jag * 0.62 || (in_ && z < jag * 0.86 && grain > 0.55), c1, 1.0);
		put(o, in_ && z < jag * 0.3 || (in_ && z < jag * 0.6 && grain > 0.75), vec3(1.0), 1.0);
		vec2 cl = floor(vec2(ph - t * 260.0, da * l / d) / 4.0);
		float h = fract(sin(dot(cl, vec2(12.9898, 78.233))) * 43758.5453);
		vec2 in4 = mod(vec2(ph - t * 260.0, da * l / d), 4.0);
		put(o, in_ && z < 1.7 && z > jag * 0.9 && h > 0.82 && in4.x < 2.0 && in4.y < 2.0, h > 0.91 ? c0 : c1, 1.0);
		put(o, abs(l - r0) < d * 1.3 && r0 > 0.0 && b < 0.7, vec3(0.5, 1.0, 0.6), 0.9);
	} else if (mode == 6) {
		float da = wrap(an - a);
		float f = 1.0 - t / 0.7;
		bool in_ = l < r && abs(da) < half_a && f > 0.0;
		float wv = sin(l / d * 0.11 - t * 34.0 + cos(da / half_a * 1.4) * 3.0);
		float ray = 0.5 + 0.5 * sin(floor(da / half_a * 26.0) * 2.7 + floor(t * 20.0));
		put(o, in_ && b < f * (0.95 - 0.35 * l / r), c3, 0.85);
		put(o, in_ && wv > 0.35 + 0.4 * b && b < f * 1.2, c2, 1.0);
		put(o, in_ && wv > 0.72 + 0.25 * b && b < f * 1.3, c1, 1.0);
		put(o, in_ && wv > 0.93 && ray > 0.45 && b < f * 1.4, c0, 1.0);
		put(o, in_ && ray > 0.93 && b < f * 0.7, c1, 1.0);
		put(o, in_ && abs(half_a - abs(da)) * l < d * 1.5 && b < f * 1.4, c1, 1.0);
	} else if (mode == 7) {
		float f = 1.0 - t / 0.9;
		float e = l / r;
		float s = sin(an * 5.0 + log(e + 0.04) * 6.0 + t * 16.0);
		bool in_ = e < 1.0 && f > 0.0;
		float th = 0.35 + 0.35 * e;
		put(o, in_ && s > th && b < f * (1.1 - e * 0.55), c3, 0.85);
		put(o, in_ && s > th + 0.33 && b < f * (1.0 - e * 0.5), c2, 1.0);
		put(o, in_ && s > 0.97 && b < f * (1.1 - e * 0.5), c1, 1.0);
		float s2 = sin(an * 11.0 + log(e + 0.04) * 13.0 + t * 26.0);
		put(o, in_ && s2 > 0.985 && b < f * 0.9, c0, 1.0);
	} else if (mode == 8) {
		float f = 1.0 - smoothstep(0.45, 0.95, t);
		float R = r * (0.35 + 0.65 * (1.0 - exp(-t * 9.0)));
		float e = l / R;
		float n4 = TAU / 4.0;
		put(o, e < 1.0 && b < 0.32 * f * e, c2, 0.6);
		put(o, abs(l - R + d) < d * 1.5 && b < f * 1.2, c1, 1.0);
		put(o, abs(l - R * 0.86) < d * 0.8 && b < f * 1.2, c2, 1.0);
		put(o, abs(l - R * 0.93) < min(0.035 * R, d * 4.0) && sin(an * floor(6.0 + r / 13.0) - t * 3.0) > 0.4 && b < f * 1.2, c1, 1.0);
		put(o, abs(l - R * 0.4) < d && b < f * 1.2, c1, 1.0);
		for (int i = 0; i < 2; i++) {
			float z = mod(an + float(i) * PI / 4.0 + t * 0.6, n4) - n4 * 0.5;
			put(o, abs(l * cos(z) - R * 0.86 * cos(n4 * 0.5)) < d * 0.8 && l < R * 0.88 && b < f * 1.2, i == 0 ? c1 : c2, 1.0);
		}
		float ray = fract(e * 1.5 - t * 2.4);
		put(o, e < 1.0 && abs(sin(an * 8.0)) * l < d * 1.2 && ray > 0.72 && b < f, c0, 1.0);
	} else if (mode == 9) {
		float grow = clamp(t * 6.0, 0.0, 1.0);
		float rag = 1.0 - 0.035 * sin(an * 9.0 + r) - 0.025 * sin(an * 21.0 + 1.0);
		float e = l / (r * grow + 1.0) / rag;
		float n = sin(g.x * 0.23 + sin(g.y * 0.19) * 2.0 + t * 0.8) * sin(g.y * 0.27 + sin(g.x * 0.21) * 2.0 - t * 0.6);
		put(o, e < 1.0 && b < k * 1.1, c3, 0.5);
		put(o, e < 0.97 && n * busy > 0.25 && b < k * 0.75, c2, 0.7);
		put(o, e < 0.97 && n * busy > 0.62 && b < k * 0.9, c1, 0.7);
		put(o, r > 80.0 && abs(e - 0.985) < 1.6 * d / r && b < k * 1.1, c1, 1.0);
	} else if (mode == 10) {
		vec2 e = vec2(cos(a), sin(a));
		float u = dot(q, e);
		float v = dot(q, vec2(-e.y, e.x));
		float f = 1.0 - t / 0.42;
		float row = floor(v / d / 2.0);
		float h1 = fract(sin(row * 12.9898 + r) * 43758.5453);
		float h2 = fract(sin(row * 78.233 + 3.0) * 23421.631);
		float ww = w * 0.5 * (0.55 + 0.45 * clamp(u / r, 0.0, 1.0));
		float s0 = r * (h1 * 0.55 + t * 0.9);
		float s1 = r * min(1.0, 0.45 + h2 * 0.6);
		bool in_ = u > max(0.0, s0) && u < s1 && abs(v) < ww && h1 > 0.35 && f > 0.0;
		put(o, u > r * t * 2.0 && u < r && abs(v) < ww * f && b < f * 0.45, c2, 0.8);
		put(o, in_, h2 > 0.55 ? c1 : c2, 1.0);
		put(o, in_ && h2 > 0.55 && u > s1 - (s1 - s0) * 0.45, c0, 1.0);
		put(o, u > r * t * 1.6 && u < r && abs(v) < d * (0.6 + 2.0 * f), c0, 1.0);
	}
	COLOR = vec4(o.rgb * (o.a > 0.0 ? o.a : 1.0), o.a);
}
"""

static var _shader: Shader

## 따라 그릴 위험 지역 (AreaZone, LineZone, SectorZone) 이나 없음(한 번 보이고 사라지는 효과)
var zone = null
var mode := 0
var life := 0.0
var _t := 0.0
var _box := 100.0


static func _make(tree: SceneTree, high: bool, m: int, pos: Vector2, box: float, fam: String, style := "") -> PixelZone:
	var on := PixelFx.layer(tree, high)
	if on == null:
		return null
	if _shader == null:
		_shader = Shader.new()
		_shader.code = CODE
	var z := PixelZone.new()
	z.mode = m
	z._box = box
	var mat := ShaderMaterial.new()
	mat.shader = _shader
	z.material = mat
	z._par("mode", m)
	z._par("dots", PixelMap.dots())
	var c: Array = COLORS.get(fam, [])
	if c.is_empty():
		var s := SkillFx.colors(style)
		c = [s.a, s.a.lerp(s.b, 0.6), s.b, s.c]
	for i in 4:
		z._par("c%d" % i, Vector3(c[i].r, c[i].g, c[i].b))
	z.position = pos
	on.add_child(z)
	return z


func _par(k: String, v) -> void:
	material.set_shader_parameter(k, v)


## 위험 지역이 생길 때: 예고를 그린다. 그리게 되면 true (그러면 원래 그림은 쉬게 한다)
static func watch(z) -> bool:
	if not PixelFx.enabled():
		return false
	var style := SkillFx.style_of(z.ctx.skill)
	var fam := PixelFx.family(style, z.ctx.caster)
	var n: PixelZone
	if z is AreaZone:
		n = _make(z.get_tree(), false, CIRCLE, z.global_position, z.effect.radius, fam, style)
		if n != null:
			n._par("r", z.effect.radius)
	elif z is LineZone:
		n = _make(z.get_tree(), false, STRIP, z.from, z.effect.length + z.effect.width, fam, style)
		if n != null:
			n._par("r", z.effect.length)
			n._par("w", z.effect.width)
			n._par("a", z.dir.angle())
	else:
		n = _make(z.get_tree(), false, SECTOR, z.global_position, z.effect.outer_radius, fam, style)
		if n != null:
			n._par("r", z.effect.outer_radius)
			n._par("r0", z.effect.inner_radius)
			n._par("half_a", deg_to_rad(z.effect.half_angle))
			if z.is_sweep():
				n._par("turn", signf(z.effect.sweep))
	if n == null:
		return false
	n.zone = z
	n._follow()
	return true


## 뛰어내릴 자리의 예고. run 은 0 에서 1 로 차오르는 t 를 가진 노드.
static func landing(caster, pos: Vector2, radius: float, style: String, run: Node) -> bool:
	if not PixelFx.enabled() or not (caster is Node) or not caster.is_inside_tree():
		return false
	var n := _make(caster.get_tree(), false, CIRCLE, pos, radius, PixelFx.family(style, caster), style)
	if n == null:
		return false
	n.zone = run
	n._par("r", radius)
	return true


## 한동안 남는 둘레 (닻): 노드가 살아 있는 동안
static func ring(host: Node2D, pos: Vector2, radius: float, style: String) -> bool:
	if not PixelFx.enabled():
		return false
	var n := _make(host.get_tree(), false, GROUND, pos, radius, PixelFx.family(style, null), style)
	if n == null:
		return false
	n.zone = host
	n._par("r", radius)
	n._par("busy", 0.5)
	return true


static func shock(tree: SceneTree, pos: Vector2, radius: float, fam: String) -> void:
	var n := _make(tree, true, SHOCK, pos, radius * 1.05, fam)
	if n != null:
		n.life = 0.7
		n._par("r", radius)


static func beam(from: Node, a: Vector2, b: Vector2, width: float, style: String, up := 0.0) -> bool:
	var fam := PixelFx.family(style, from)
	if not PixelFx.enabled() or fam == "":
		return false
	var n := _make(from.get_tree(), true, BEAM, a, a.distance_to(b) + 60.0, fam)
	if n == null:
		return false
	n.life = 0.66
	n._par("r", a.distance_to(b))
	n._par("a", (b - a).angle())
	n._par("w", width)
	n._par("lift", up / View.tilt)
	return true


static func gaze(from: Node, pos: Vector2, angle: float, half: float, radius: float, style: String) -> bool:
	var fam := PixelFx.family(style, from)
	if not PixelFx.enabled() or fam == "":
		return false
	var n := _make(from.get_tree(), true, GAZE, pos, radius, fam)
	if n == null:
		return false
	n.life = 0.7
	n._par("r", radius)
	n._par("a", angle)
	n._par("half_a", half)
	return true


static func swirl(from: Node, pos: Vector2, radius: float, style: String) -> bool:
	var fam := PixelFx.family(style, null)
	if not PixelFx.enabled() or fam == "":
		return false
	var n := _make(from.get_tree(), false, SWIRL, pos, radius, fam)
	if n == null:
		return false
	n.life = 0.9
	n._par("r", radius)
	return true


## 넓은 축복, 강화: 바닥에 펼쳐지는 무늬 고리
static func sigil(from: Node, pos: Vector2, radius: float, style: String) -> bool:
	if not PixelFx.enabled() or not from.is_inside_tree():
		return false
	var n := _make(from.get_tree(), false, SIGIL, pos, radius, PixelFx.family(style, from), style)
	if n == null:
		return false
	n.life = 0.95
	n._par("r", radius)
	return true


## 한동안 남는 범위의 바닥 색과 테두리
static func ground(z: AreaZone, style: String) -> void:
	var n := _make(z.get_tree(), false, GROUND, z.global_position, z.effect.radius, PixelFx.family(style, z.ctx.caster), style)
	if n != null:
		n.zone = z
		n._par("r", z.effect.radius)
		n._par("k", 1.0)
		n._par("busy", {"wood": 0.0, "ice": 0.5}.get(PixelFx.family(style, z.ctx.caster), 1.0))


## 돌진하거나 잇는 자리에 남는 속도선
static func streak(from: Node, a: Vector2, b: Vector2, width: float, style: String) -> bool:
	if not PixelFx.enabled() or not from.is_inside_tree() or a.distance_to(b) < 4.0:
		return false
	var fam := PixelFx.family(style, from)
	if from is Hero and style == "impact":
		fam = "steel"
	var n := _make(from.get_tree(), true, STREAK, a, a.distance_to(b) + width, fam, style)
	if n == null:
		return false
	n.life = 0.42
	n._par("r", a.distance_to(b))
	n._par("a", (b - a).angle())
	n._par("w", maxf(18.0, width))
	return true


func _process(delta: float) -> void:
	_t += delta
	if life > 0.0:
		if _t >= life:
			queue_free()
			return
	elif not is_instance_valid(zone) or zone.is_queued_for_deletion():
		queue_free()
		return
	else:
		_follow()
	_par("t", _t)


func _follow() -> void:
	if mode == GROUND:
		if zone is AreaZone:
			position = zone.global_position
			_par("k", clampf(zone._life_left / 0.35, 0.0, 1.0))
		else:
			_par("k", clampf((zone.life - zone._age) / 0.35, 0.0, 1.0))
	elif zone is AreaZone:
		if zone._started:
			queue_free()
			return
		position = zone.global_position
		_par("k", 1.0 - clampf(zone._delay_left / maxf(0.01, zone.effect.delay), 0.0, 1.0))
	elif zone is LeapEffect.LeapRunner:
		_par("k", zone.t)
	elif zone is LineZone:
		if zone._fired:
			queue_free()
			return
		_par("k", 1.0 - clampf(zone._left / zone._total, 0.0, 1.0))
	else:
		position = zone.global_position
		_par("a", zone.angle)
		_par("k", 1.0 - clampf(zone._left / zone._total, 0.0, 1.0))
		_par("range_a", zone._coming_range())
		if zone._fired and mode != SWEEP:
			mode = SWEEP
			_par("mode", mode)
			var high := PixelFx.layer(get_tree(), true)
			if high != null:
				reparent.call_deferred(high)


func _draw() -> void:
	var b := _box + 8.0
	draw_rect(Rect2(-b, -b - 160.0, b * 2.0, b * 2.0 + 160.0), Color.WHITE)
