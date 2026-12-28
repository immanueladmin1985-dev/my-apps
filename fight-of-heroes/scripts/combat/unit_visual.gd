class_name UnitVisual
extends Node2D
## 유닛 그림. 실제 스프라이트(SpriteFrames)가 있으면 그것을 쓰고, 그다음으로 그림 한 장(assets/heroes·monsters/<id>.png)을,
## 둘 다 없으면 도형으로 임시 그림을 그린다.
## 머리 위 체력·마나 막대, 보호막, 기절·둔화 표시도 여기서 그린다.

const FONT := preload("res://assets/fonts/NotoSansKR-SemiBold-subset.ttf")

var unit = null
var body_color := Color.WHITE
var glyph := "?"
var weapon := "sword"
var is_player := false
var sprite: AnimatedSprite2D = null
## 도트 그림: 있으면 그림 한 장 대신 이것을 쓴다
var pixel: PixelHero = null
## 도트 기운: 몸 뒤와 앞. 비어 있으면 원래 고리를 그린다.
var glows: Array = []
## 도트로 그린 발밑 고리와 머리 위 표시
var marks: Array = []
var _swing := 0.0
var _hit_flash := 0.0
## 용기사만: 사람 모습과 용 모습
var pixel_man: PixelHero = null
var pixel_form: PixelHero = null
## 그림 한 장 방식: 기본 그림과 변신했을 때 그림 (없으면 null)
var art: Texture2D = null
var art_alt: Texture2D = null
var art_alt_status := ""
var _flip := false
## 도감에서 "그림 좌우 바꾸기"를 눌러 둔 영웅
var _user_flip := false
## 머리 위치 (체력 막대·상태 표시 기준). 도형이면 -radius, 그림이면 그림 위쪽.
var _head_y := 0.0
## 그림 높이 = 반지름 × 이 값
const HERO_ART_SCALE := 4.2
const MONSTER_ART_SCALE := 3.4


func setup(u) -> void:
	unit = u
	if u.get("data") != null:
		var d = u.data
		body_color = d.color
		glyph = d.glyph
		weapon = d.weapon
		if d.sprite_frames != null:
			sprite = AnimatedSprite2D.new()
			sprite.sprite_frames = d.sprite_frames
			add_child(sprite)
		elif PixelHero.has_art(d.id):
			pixel = PixelHero.new()
			add_child(pixel)
			pixel.setup(u, d.id)
			# 변신한 모습은 따로 그린 도트 그림으로 움직인다
			if d.id == "dragon_knight" and u is Hero:
				pixel_man = pixel
				pixel_form = PixelHero.new()
				add_child(pixel_form)
				pixel_form.setup(u, "dragon_knight_dragon")
				pixel_form.form = true
				pixel_form.awake = false
				pixel_form.visible = false
		else:
			var kind := "heroes" if u is Hero else "monsters"
			art = Art.texture(kind, d.id)
			if u is Hero:
				_user_flip = Art.is_flipped(d.id)
				art_alt = Art.texture(kind, d.id + "_dragon")
				art_alt_status = "dragon_form"
	glows = PixelAura.attach(self, u)
	if pixel != null:
		marks = PixelMarks.attach(self)
	if u is Monster:
		PixelFx.warm(u.data.id)
	u.attack.attack_started.connect(func(_t): _swing = 1.0)
	u.health.changed.connect(_on_health_changed)
	if Beat.has_beat(u):
		EventBus.skill_cast.connect(_on_skill_cast_beat)


## 음유시인: 완벽한 박자에 쓴 스킬은 발밑에 음표 고리가 터진다 (참가자 화면도 같은 경기 시계로 판정).
var _perfect := 0.0


func _on_skill_cast_beat(caster, _slot, _s) -> void:
	if caster == unit and is_instance_valid(unit) and Beat.on_beat(unit):
		_perfect = 1.0
		SkillFx.burst(unit, unit.global_position, unit.radius * 3.0, "music")


var _last_hp := -1.0


func _on_health_changed(hp: float, _max: float) -> void:
	if _last_hp >= 0.0 and hp < _last_hp - 0.5:
		_hit_flash = 1.0
	_last_hp = hp


func _process(delta: float) -> void:
	_swing = maxf(0.0, _swing - delta * 4.0)
	_hit_flash = maxf(0.0, _hit_flash - delta * 5.0)
	_perfect = maxf(0.0, _perfect - delta * 2.5)
	if sprite != null:
		_update_sprite()
	if unit != null and unit.is_dead and pixel != null and pixel.ending != null:
		visible = false
		PixelEnd.show_for(unit)
	queue_redraw()


func _update_sprite() -> void:
	var anim := "idle"
	if unit.is_dead:
		anim = "death"
	elif _swing > 0.0:
		anim = "attack"
	elif unit.velocity.length() > 5.0:
		anim = "move"
	if sprite.sprite_frames.has_animation(anim) and sprite.animation != anim:
		sprite.play(anim)
	sprite.flip_h = unit.facing.x < 0.0


## 화면을 보는 플레이어의 팀 (은신한 적은 보이지 않게 그린다)
static var viewer_team := Enums.Team.BLUE


func _draw() -> void:
	if unit == null:
		return
	var vs: float = unit.status.visual_scale() * unit.size_scale
	scale = Vector2(vs, vs * View.upright())
	# 전장의 안개: 보이지 않는 곳의 적·몬스터는 그리지 않는다.
	var seen := FogOfWar.can_see(unit)
	if pixel_form != null:
		_pick_form(unit.status.visual_scale())
	if pixel != null:
		pixel.visible = seen
	for g in glows + marks:
		g.visible = false
	if not seen:
		return
	var r: float = unit.radius
	var team_c := Enums.team_color(unit.team)
	var alpha := 0.35 if unit.is_dead else 1.0
	# 풀숲 안에 숨은 우리 편은 반투명하게 (적에게 안 보인다는 표시)
	if not unit.is_dead and Bushes.index_at(unit.global_position) >= 0 and unit.revealed_until < Unit.now():
		alpha = 0.55
	if unit.status.is_stealthed():
		if Enums.is_enemy(viewer_team, unit.team):
			if pixel != null:
				pixel.visible = false
			return
		alpha = 0.4
	# 발밑 그림자: 가장자리가 흐린 타원. 기둥 그림자처럼 오른쪽 아래로 살짝 비켜 있어 바닥에 서 있어 보인다.
	if marks.is_empty():
		draw_set_transform(Vector2(r * 0.15, r * 0.8), 0.0, Vector2(1.0, 0.4))
		draw_texture_rect(SkillFx.tex("dot"), Rect2(-Vector2(r, r) * 1.6, Vector2(r, r) * 3.2), false, Color(0, 0, 0, 0.6 * alpha))
		draw_circle(Vector2.ZERO, r * 0.8, Color(0, 0, 0, 0.18 * alpha))
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	for m in marks:
		m.put(alpha)
	for g in glows:
		g.visible = true
		g.alpha = alpha
	if not unit.is_dead:
		if glows.is_empty():
			_draw_buff_ground(r, alpha)
		if marks.is_empty():
			_draw_song_ground(r, alpha)
	_head_y = -r
	var tex := _current_art()
	if pixel != null:
		_draw_pixel_ground(r, alpha)
	elif tex != null and sprite == null:
		_draw_art(tex, r, team_c, alpha)
	else:
		if is_player:
			draw_arc(Vector2.ZERO, r + 7.0, 0, TAU, 40, Color(1, 0.95, 0.4, 0.9 * alpha), 2.0)
		if sprite == null:
			_draw_placeholder(r, team_c, alpha)
	if unit.is_dead:
		_draw_dead_label(r)
		return
	if glows.is_empty() and unit is Monster and unit.is_boss() and unit.is_shielded():
		# 얼음 보호막: 졸개가 살아 있는 동안 보스 둘레에 육각 얼음 벽을 그린다.
		var hex := PackedVector2Array()
		for i in 7:
			hex.append(Vector2.from_angle(TAU * i / 6.0 + Unit.now() * 0.4) * (r + 26.0))
		draw_polyline(hex, Color(0.6, 0.95, 1.0, 0.85), 5.0)
		draw_circle(Vector2.ZERO, r + 22.0, Color(0.6, 0.9, 1.0, 0.12))
	if marks.is_empty():
		_draw_status(r)
	if not PixelFinale.playing():
		_draw_bars(r, team_c)


## 도트 영웅: 발밑 고리는 PixelMarks 가, 몸은 PixelHero 가 그린다.
func _draw_pixel_ground(r: float, alpha: float) -> void:
	var feet := r * 0.75
	var m := Color(1, 1, 1, 1.0 if unit.is_dead else alpha)
	var tint: Color = unit.status.visual_tint()
	if tint.a > 0.0 and pixel_form == null:
		m = Color(m.lerp(Color(tint, 1.0), tint.a * 0.6), m.a)
	if _hit_flash > 0.0:
		m = Color(1.0, 1.0 - _hit_flash * 0.55, 1.0 - _hit_flash * 0.55, m.a)
	pixel.tint = m
	_head_y = feet - pixel.tall() * 0.96 * pixel.scale.y


## 용기사: 변신하는 동작이 끝나면 용으로, 변신이 풀리면 사람으로 바꾼다. 커지는 배율은 그림에 이미 들어 있다.
func _pick_form(vs: float) -> void:
	var on: bool = not unit.is_dead and unit.status.has("dragon_form")
	var want: PixelHero = pixel_form if on and not (pixel_man.anim == "r" and pixel_man._t < 0.85) else pixel_man
	if want != pixel:
		pixel.visible = false
		pixel.awake = false
		pixel = want
		pixel.awake = true
		pixel.play("idle")
		if want == pixel_man:
			PixelFx.play(get_tree(), "s_fire_h", unit.global_position, true, 1.6)
	var k := 1.0 / maxf(0.1, vs)
	pixel.scale = Vector2(k, k)
	pixel.position.y = unit.radius * 0.8 * (1.0 - k)


func _current_art() -> Texture2D:
	if art_alt != null and unit.status.has(art_alt_status):
		return art_alt
	return art


## 그림 한 장 방식: 발밑에 팀 고리, 그 위에 그림. 바라보는 방향에 따라 좌우를 뒤집고, 움직이면 살짝 튀고, 공격하면 기울인다.
func _draw_art(tex: Texture2D, r: float, team_c: Color, alpha: float) -> void:
	var feet := r * 0.75
	draw_set_transform(Vector2(0, feet), 0.0, Vector2(1.0, 0.42))
	if unit.team != Enums.Team.NEUTRAL:
		draw_arc(Vector2.ZERO, r * 1.25, 0, TAU, 40, Color(team_c, 0.95 * alpha), 4.0)
	if is_player:
		draw_arc(Vector2.ZERO, r * 1.25 + 7.0, 0, TAU, 40, Color(1, 0.95, 0.4, 0.9 * alpha), 3.0)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	if unit.facing.x < -0.15:
		_flip = true
	elif unit.facing.x > 0.15:
		_flip = false
	var h := r * (HERO_ART_SCALE if unit is Hero else MONSTER_ART_SCALE)
	if pixel != null:
		h = tex.get_height() * PixelHero.DOT / maxf(0.1, unit.status.visual_scale())
	var w := h * tex.get_width() / maxf(1.0, tex.get_height())
	var bob := 0.0
	if not unit.is_dead and unit.velocity.length() > 5.0:
		bob = absf(sin(Time.get_ticks_msec() / 1000.0 * 11.0)) * h * 0.04
	var lean := (_swing * 0.22) * (-1.0 if _flip else 1.0)
	if unit.is_dead:
		lean = PI * 0.5 * (-1.0 if _flip else 1.0)
	var m := Color(1, 1, 1, alpha)
	var tint: Color = unit.status.visual_tint()
	if tint.a > 0.0:
		m = Color(m.lerp(Color(tint, 1.0), tint.a * 0.6), alpha)
	if _hit_flash > 0.0:
		m = Color(1.0, 1.0 - _hit_flash * 0.55, 1.0 - _hit_flash * 0.55, alpha)
	var sx := -1.0 if _flip else 1.0
	if unit is Hero and _user_flip:
		sx = -sx
	draw_set_transform(Vector2(0, feet - bob), lean, Vector2(sx, 1.0))
	draw_texture_rect(tex, Rect2(-w * 0.5, -h, w, h), false, m)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	_head_y = feet - h * 0.92


func _draw_placeholder(r: float, team_c: Color, alpha: float) -> void:
	var f: Vector2 = unit.facing
	var swing_angle := f.angle() + (_swing - 0.5) * 1.6 if _swing > 0.0 else f.angle()
	var wdir := Vector2.from_angle(swing_angle)
	# 무기
	match weapon:
		"bow":
			var c := wdir * (r + 4.0)
			draw_arc(c, r * 0.9, wdir.angle() - 1.2, wdir.angle() + 1.2, 16, Color(0.75, 0.55, 0.3, alpha), 3.0)
		"staff":
			draw_line(wdir * r * 0.4, wdir * (r + 16.0), Color(0.6, 0.45, 0.3, alpha), 3.0)
			draw_circle(wdir * (r + 16.0), 4.5, Color(body_color.lightened(0.5), alpha))
		"dagger":
			for side in [-1.0, 1.0]:
				var o: Vector2 = wdir.orthogonal() * side * 9.0
				draw_line(o + wdir * r * 0.6, o + wdir * (r + 11.0), Color(0.85, 0.85, 0.95, alpha), 3.0)
		"shield":
			draw_line(wdir * r * 0.5, wdir * (r + 18.0), Color(0.9, 0.92, 1.0, alpha), 4.0)
			var sp := wdir.orthogonal() * -(r * 0.9)
			draw_circle(sp, r * 0.55, Color(0.85, 0.75, 0.35, alpha))
			draw_arc(sp, r * 0.55, 0, TAU, 20, Color(1, 1, 1, alpha * 0.7), 2.0)
		"fist":
			for side in [-1.0, 1.0]:
				draw_circle(wdir * (r + 4.0) + wdir.orthogonal() * side * 8.0, 5.0, Color(0.95, 0.8, 0.6, alpha))
		"spear":
			draw_line(-wdir * r * 0.6, wdir * (r + 30.0), Color(0.7, 0.55, 0.35, alpha), 3.0)
			draw_colored_polygon(PackedVector2Array([wdir * (r + 38.0), wdir * (r + 28.0) + wdir.orthogonal() * 5.0, wdir * (r + 28.0) - wdir.orthogonal() * 5.0]), Color(0.9, 0.9, 1.0, alpha))
		"book":
			var bp := wdir * (r + 8.0)
			draw_rect(Rect2(bp - Vector2(7, 9), Vector2(14, 18)), Color(0.55, 0.3, 0.6, alpha))
			draw_rect(Rect2(bp - Vector2(7, 9), Vector2(14, 18)), Color(1, 0.9, 0.5, alpha), false, 1.5)
		"crown":
			# 서리 여왕: 둘레를 도는 얼음 조각과 머리 위 얼음 왕관
			var tq := Unit.now()
			for i in 6:
				var a := tq * 0.8 + TAU * i / 6.0
				var p := Vector2.from_angle(a) * (r + 14.0)
				var q := Vector2.from_angle(a).orthogonal() * 5.0
				draw_colored_polygon(PackedVector2Array([p + Vector2.from_angle(a) * 10.0, p + q, p - Vector2.from_angle(a) * 6.0, p - q]), Color(0.75, 0.95, 1.0, 0.85 * alpha))
		"eye":
			_draw_eye(r, alpha)
			return
		"crystal":
			var pts := PackedVector2Array([Vector2(0, -r * 1.5), Vector2(r * 0.8, -r * 0.2), Vector2(r * 0.5, r * 0.9), Vector2(-r * 0.5, r * 0.9), Vector2(-r * 0.8, -r * 0.2)])
			var cc := body_color.lerp(Color.WHITE, _hit_flash * 0.7)
			draw_colored_polygon(pts, Color(cc, alpha))
			pts.append(pts[0])
			draw_polyline(pts, Color(1, 1, 1, 0.8 * alpha), 2.0)
			draw_line(Vector2(0, -r * 1.5), Vector2(0, r * 0.9), Color(1, 1, 1, 0.4 * alpha), 2.0)
			return
		_:
			draw_line(wdir * r * 0.5, wdir * (r + 22.0), Color(0.9, 0.92, 1.0, alpha), 4.0)
			draw_line(wdir.orthogonal() * 6.0 + wdir * r * 0.8, -wdir.orthogonal() * 6.0 + wdir * r * 0.8, Color(0.7, 0.6, 0.3, alpha), 3.0)
	# 몸
	var bc := body_color.lerp(Color.WHITE, _hit_flash * 0.7)
	var tint: Color = unit.status.visual_tint()
	if tint.a > 0.0:
		bc = bc.lerp(Color(tint, 1.0), tint.a)
	draw_circle(Vector2.ZERO, r, Color(bc, alpha))
	draw_arc(Vector2.ZERO, r, 0, TAU, 32, Color(team_c, alpha), 3.0)
	var fs := int(r * 1.05)
	var size := FONT.get_string_size(glyph, HORIZONTAL_ALIGNMENT_LEFT, -1, fs)
	draw_string(FONT, Vector2(-size.x * 0.5, fs * 0.36), glyph, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(0, 0, 0, 0.8 * alpha))
	if weapon == "crown":
		var crown := PackedVector2Array()
		for i in 7:
			var h := 1.55 if i == 3 else (1.25 if i % 2 == 1 else 0.95)
			crown.append(Vector2(-r * 0.6 + r * 1.2 * i / 6.0, -r * h))
		crown.append(Vector2(r * 0.6, -r * 0.8))
		crown.append(Vector2(-r * 0.6, -r * 0.8))
		draw_colored_polygon(crown, Color(0.85, 0.97, 1.0, alpha))
		draw_circle(Vector2(0, -r * 1.05), r * 0.09, Color(0.3, 0.7, 1.0, alpha))


## 공허의 눈·거울 눈: 떠 있는 큰 눈알. 눈동자가 바라보는 쪽으로 움직이고, 둘레에 촉수 같은 그림자가 일렁인다.
func _draw_eye(r: float, alpha: float) -> void:
	var t := Unit.now()
	var bob := Vector2(0, sin(t * 2.2 + float(unit.get_instance_id() % 7)) * r * 0.12 - r * 0.25)
	for i in 8:
		var a := TAU * i / 8.0 + sin(t * 1.5 + i) * 0.25
		var tip := bob + Vector2.from_angle(a) * (r * 1.45 + sin(t * 3.0 + i * 1.7) * 6.0)
		draw_line(bob + Vector2.from_angle(a) * r * 0.8, tip, Color(body_color.darkened(0.3), 0.8 * alpha), 6.0)
	var bc := body_color.lerp(Color.WHITE, _hit_flash * 0.7)
	draw_circle(bob, r, Color(bc, alpha))
	draw_circle(bob, r * 0.78, Color(0.95, 0.9, 1.0, alpha))
	var look: Vector2 = unit.facing.normalized() * r * 0.3 if unit.facing.length() > 0.1 else Vector2.ZERO
	draw_circle(bob + look, r * 0.42, Color(0.75, 0.1, 0.55, alpha))
	draw_circle(bob + look, r * 0.2, Color(0.05, 0.0, 0.08, alpha))
	draw_circle(bob + look + Vector2(-r * 0.1, -r * 0.1), r * 0.07, Color(1, 1, 1, 0.9 * alpha))
	draw_arc(bob, r, 0, TAU, 40, Color(0.9, 0.4, 1.0, 0.8 * alpha), 3.0)


func _draw_bars(r: float, team_c: Color) -> void:
	var w := maxf(52.0, r * 3.2)
	var y := _head_y - 20.0
	var hp_ratio: float = unit.health.ratio()
	var shield: float = unit.health.shield_total()
	var max_hp: float = unit.health.max_hp()
	draw_rect(Rect2(-w * 0.5 - 1, y - 1, w + 2, 9), Color(0, 0, 0, 0.75))
	draw_rect(Rect2(-w * 0.5, y, w * hp_ratio, 7), team_c if not is_player else Color(0.35, 0.9, 0.4))
	if shield > 0.0:
		var sw := minf(w * shield / max_hp, w)
		var sx := minf(-w * 0.5 + w * hp_ratio, w * 0.5 - sw)
		draw_rect(Rect2(sx, y, sw, 7), Color(0.95, 0.95, 0.95, 0.85))
	if unit.get("mana") != null and unit.mana.max_mp() > 0.0:
		draw_rect(Rect2(-w * 0.5, y + 8, w * clampf(unit.mana.mp / unit.mana.max_mp(), 0, 1), 3), Color(0.35, 0.55, 1.0))
	if unit.get("level") != null and unit is Hero:
		draw_string(FONT, Vector2(-w * 0.5 - 16, y + 8), str(unit.level), HORIZONTAL_ALIGNMENT_LEFT, -1, 11, Color(1, 1, 1, 0.9))
		_draw_gauge(unit, w, y + 13)


## 영웅 고유 게이지(검기·기·분노·영혼)와 탄창을 체력 막대 아래에 그린다.
func _draw_gauge(h, w: float, y: float) -> void:
	if h.has_gauge():
		var col: Color = h.data.gauge_color
		if h.data.gauge_pips:
			var n := int(h.data.gauge_max)
			var gap := w / n
			for i in n:
				var on := i < int(floorf(h.gauge))
				draw_rect(Rect2(-w * 0.5 + i * gap + 1, y, gap - 2, 4), col if on else Color(0, 0, 0, 0.6))
		else:
			draw_rect(Rect2(-w * 0.5 - 1, y - 1, w + 2, 6), Color(0, 0, 0, 0.7))
			var ratio: float = h.gauge_ratio()
			var full := ratio >= 0.999
			var c2 := col.lightened(0.35 * (0.5 + 0.5 * sin(Time.get_ticks_msec() / 120.0))) if full else col
			draw_rect(Rect2(-w * 0.5, y, w * ratio, 4), c2)
		y += 7.0
	var a = h.attack
	if a.magazine > 0:
		var gap2: float = w / a.magazine
		for i in a.magazine:
			var loaded: bool = not a.reloading and i < a.ammo
			draw_rect(Rect2(-w * 0.5 + i * gap2 + 1, y, gap2 - 2, 4), Color(1, 0.8, 0.35) if loaded else Color(0, 0, 0, 0.6))


func _draw_status(r: float) -> void:
	if unit.status.is_stunned():
		var t := Time.get_ticks_msec() / 1000.0
		for i in 3:
			var a := t * 4.0 + i * TAU / 3.0
			draw_circle(Vector2(cos(a) * 14.0, _head_y - 30.0 + sin(a) * 4.0), 3.5, Color(1, 0.9, 0.2))
	if unit.status.is_slowed():
		draw_arc(Vector2.ZERO, r + 3.0, 0, TAU, 32, Color(0.4, 0.8, 1.0, 0.8), 2.0)
	# 냉기 쌓기: 머리 위 얼음 점
	var frost: float = unit.stack("frost")
	if frost > 0.0:
		for i in int(frost):
			draw_circle(Vector2(-10 + i * 10, _head_y - 32.0), 4.0, Color(0.6, 0.9, 1.0))
			draw_arc(Vector2(-10 + i * 10, _head_y - 32.0), 4.0, 0, TAU, 12, Color(1, 1, 1, 0.9), 1.5)
	# 침묵: 머리 위에 빗금 친 음표 풍선
	if unit.status.is_silenced():
		var sp := Vector2(0, _head_y - 34.0)
		draw_circle(sp, 10.0, Color(0.15, 0.1, 0.25, 0.85))
		draw_line(sp + Vector2(2, -6), sp + Vector2(2, 4), Color(0.85, 0.7, 1.0), 2.5)
		draw_circle(sp + Vector2(-1, 4), 3.0, Color(0.85, 0.7, 1.0))
		draw_arc(sp, 10.0, 0, TAU, 20, Color(1, 0.4, 0.5), 2.0)
		draw_line(sp + Vector2(-7, -7), sp + Vector2(7, 7), Color(1, 0.4, 0.5), 2.5)
	# 도발: 머리 위 느낌표
	if unit.status.taunt_source() != null:
		draw_string_outline(FONT, Vector2(-5, _head_y - 26.0), "!", HORIZONTAL_ALIGNMENT_LEFT, -1, 22, 4, Color(0, 0, 0, 0.8))
		draw_string(FONT, Vector2(-5, _head_y - 26.0), "!", HORIZONTAL_ALIGNMENT_LEFT, -1, 22, Color(1, 0.5, 0.2))


## 강화 상태가 걸려 있는 동안 발밑에 그 상태 색의 고리가 은은하게 돈다 (여러 개면 바깥으로 겹친다).
const BUFF_KINDS := [Enums.StatusKind.STAT_BUFF, Enums.StatusKind.HASTE, Enums.StatusKind.HEAL_OVER_TIME, Enums.StatusKind.MANA_OVER_TIME]


func _draw_buff_ground(r: float, alpha: float) -> void:
	var t := Time.get_ticks_msec() / 1000.0
	var n := 0
	for e in unit.status.active.values():
		if n >= 3 or not BUFF_KINDS.has(e.data.kind):
			continue
		var c: Color = e.data.color
		var rr := r * (1.25 + 0.22 * n)
		var pulse := 0.5 + 0.5 * sin(t * 5.0 + n)
		draw_set_transform(Vector2(0, r * 0.75), 0.0, Vector2(1.0, 0.42))
		draw_circle(Vector2.ZERO, rr, Color(c, 0.12 * alpha))
		var a0 := t * 2.2 + n
		draw_arc(Vector2.ZERO, rr, a0, a0 + PI * 0.75, 20, Color(c, (0.55 + 0.3 * pulse) * alpha), 3.0)
		draw_arc(Vector2.ZERO, rr, a0 + PI, a0 + PI * 1.75, 20, Color(c, (0.55 + 0.3 * pulse) * alpha), 3.0)
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
		n += 1


## 음유시인: 발밑에 박자마다 부풀었다 줄어드는 고리, 노래·앙코르를 부르는 동안 오라 범위를 옅은 고리로 그린다.
func _draw_song_ground(r: float, alpha: float) -> void:
	if Beat.has_beat(unit):
		var p := Beat.pulse(unit)
		var c := SkillFx.colors("music")
		draw_set_transform(Vector2(0, r * 0.75), 0.0, Vector2(1.0, 0.42))
		draw_arc(Vector2.ZERO, r * (1.15 + 0.35 * p), 0, TAU, 32, Color(c.b, (0.25 + 0.6 * p) * alpha), 2.0 + 2.0 * p)
		if _perfect > 0.0:
			draw_arc(Vector2.ZERO, r * (1.6 + 1.2 * (1.0 - _perfect)), 0, TAU, 40, Color(c.a, _perfect * alpha), 4.0)
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	var k: float = maxf(0.01, scale.x)
	for e in unit.status.active.values():
		var d = e.data
		if d.aura_radius <= 0.0:
			continue
		var rr: float = d.aura_radius / k
		var t := Time.get_ticks_msec() / 1000.0
		draw_set_transform(Vector2.ZERO, 0.0, Vector2(1.0, 1.0 / View.upright()))
		var n := 24
		for i in n:
			if i % 2 == 0:
				var a0 := t * 0.4 + TAU * i / n
				draw_arc(Vector2.ZERO, rr, a0, a0 + TAU / n, 4, Color(d.color, 0.35 * alpha), 2.0)
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)


func _draw_dead_label(r: float) -> void:
	var left = unit.get("respawn_left")
	if left != null and left > 0.0:
		var s := "%d" % ceili(left)
		draw_string(FONT, Vector2(-6, _head_y - 8), s, HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color(1, 1, 1, 0.9))
