class_name SkillButton
extends Control
## 둥근 스킬 버튼. 짧게 누르면 자동 조준, 끌면 직접 조준, 취소 영역에서 떼면 취소한다.
## 끌지 않고 꾹 누르고 있으면(HOLD_INFO 초) 스킬 설명을 보여 주고, 그대로 떼면 쓰지 않는다.
## slot 이 -1 이면 기본 공격 버튼(누르고 있는 동안 공격)으로 동작한다.

signal pressed_down(slot: int)
signal aim_changed(slot: int, vec: Vector2)
signal released(slot: int, vec: Vector2, dragged: bool, cancelled: bool)
signal learn_pressed(slot: int)
signal info_requested(slot: int, show: bool)

const FONT := preload("res://assets/fonts/NotoSansKR-SemiBold-subset.ttf")
const DEADZONE := 24.0
const DRAG_MAX := 110.0
const HOLD_INFO := 0.45

var slot := 0
var key_label := "Q"
var glyph := ""
var button_radius := 46.0
var base_color := Color(0.3, 0.35, 0.45)
var hero = null
var cancel_zone: Control = null
## 스킬 포인트가 있을 때 "+" 표시를 보여 준다 (플레이어 버튼만)
var show_learn := false

var touch_index := -1
var press_pos := Vector2.ZERO
var drag_vec := Vector2.ZERO
var dragged := false
var info_shown := false
var _held := 0.0


func configure(s: int, label: String, glyph_text: String, r: float, color: Color) -> void:
	slot = s
	key_label = label
	glyph = glyph_text
	button_radius = r
	base_color = color
	custom_minimum_size = Vector2(r, r) * 2.0
	size = custom_minimum_size
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func center_global() -> Vector2:
	return global_position + size * 0.5


func is_held() -> bool:
	return touch_index >= 0


func learn_center_global() -> Vector2:
	return center_global() + Vector2(-button_radius * 0.78, -button_radius * 0.78)


func _can_learn() -> bool:
	return show_learn and hero != null and slot >= 0 and hero.can_learn(slot)


func _input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		return
	if event is InputEventScreenTouch:
		if event.pressed and _can_learn() and event.position.distance_to(learn_center_global()) <= 28.0:
			learn_pressed.emit(slot)
			get_viewport().set_input_as_handled()
			return
		if event.pressed and touch_index < 0 and event.position.distance_to(center_global()) <= button_radius * 1.15:
			touch_index = event.index
			press_pos = event.position
			drag_vec = Vector2.ZERO
			dragged = false
			info_shown = false
			_held = 0.0
			pressed_down.emit(slot)
			get_viewport().set_input_as_handled()
		elif not event.pressed and event.index == touch_index:
			var cancelled := dragged and cancel_zone != null and cancel_zone.visible and cancel_zone.get_global_rect().has_point(event.position)
			# 설명만 보고 끌지 않고 뗐으면 쓰지 않는다.
			if info_shown and not dragged:
				cancelled = true
			if info_shown:
				info_shown = false
				info_requested.emit(slot, false)
			touch_index = -1
			released.emit(slot, drag_vec, dragged, cancelled)
			get_viewport().set_input_as_handled()
	elif event is InputEventScreenDrag and event.index == touch_index:
		var off: Vector2 = event.position - press_pos
		if off.length() > DEADZONE:
			dragged = true
			if info_shown:
				info_shown = false
				info_requested.emit(slot, false)
		if dragged:
			drag_vec = (off / DRAG_MAX).limit_length(1.0)
			aim_changed.emit(slot, drag_vec)
		get_viewport().set_input_as_handled()


func _process(delta: float) -> void:
	if touch_index >= 0:
		_held += delta
	if touch_index >= 0 and not dragged and not info_shown and slot >= 0 and _held >= HOLD_INFO:
		info_shown = true
		info_requested.emit(slot, true)
	queue_redraw()


func _draw() -> void:
	var c := size * 0.5
	var r := button_radius
	var caster = hero.skill_caster if hero != null else null
	var s: SkillData = caster.get_skill(slot) if caster != null and slot >= 0 else null
	var col := base_color
	if s != null:
		col = s.color.darkened(0.35)
	draw_circle(c, r, Color(0, 0, 0, 0.5))
	draw_circle(c, r - 3.0, Color(col, 0.92))
	if slot < 0 and hero is Hero and hero.data != null:
		# 공격 버튼: 영웅 색 바탕에 영웅마다 다른 무기 그림 (총잡이는 리볼버 탄창), 둘레에 고유 게이지
		draw_circle(c, r - 3.0, Color(hero.data.color.darkened(0.55), 0.95))
		draw_circle(c, r - 10.0, Color(hero.data.color.darkened(0.35), 0.6))
		AttackIcon.draw(self, hero, c, r)
		if hero.is_dead or hero.status.is_stunned():
			draw_circle(c, r - 3.0, Color(0.15, 0.15, 0.15, 0.6))
		if not Art.draw_ui(self, "frame_attack", c, r * 2.36, Color(1.25, 1.2, 1.1) if is_held() else Color.WHITE):
			draw_arc(c, r - 1.5, 0, TAU, 48, Color(1, 1, 1, 0.9 if is_held() else 0.35), 3.0 if is_held() else 2.0)
		_draw_beat_glow(c, r * 1.12)
		return
	var text := glyph
	var fs := int(r * 0.62)
	if s != null and s.glyph != "":
		text = s.glyph
	var icon := Art.skill_icon(s)
	if icon != null:
		# 아직 배우지 않은 스킬은 어둡게
		var learned: bool = caster != null and caster.ranks[slot] > 0
		Art.draw_in_circle(self, icon, c, r - 4.0, Color.WHITE if learned else Color(0.6, 0.6, 0.6))
	else:
		var tw := FONT.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		draw_string(FONT, c + Vector2(-tw * 0.5, fs * 0.35), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(1, 1, 1, 0.95))
	if s != null and hero != null:
		if not hero.mana.has(caster.mana_cost(slot)):
			draw_circle(c, r - 3.0, Color(0.1, 0.2, 0.6, 0.55))
		var ratio: float = caster.cooldown_ratio(slot)
		if ratio > 0.0:
			var pts := PackedVector2Array([c])
			var steps := 32
			for i in steps + 1:
				var a := -PI / 2.0 + TAU * ratio * float(i) / steps
				pts.append(c + Vector2.from_angle(a) * (r - 3.0))
			draw_colored_polygon(pts, Color(0, 0, 0, 0.6))
			var secs := "%d" % ceili(caster.cooldowns[slot]) if caster.cooldowns[slot] >= 1.0 else "%.1f" % caster.cooldowns[slot]
			var sw := FONT.get_string_size(secs, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
			draw_string_outline(FONT, c + Vector2(-sw * 0.5, fs * 0.35), secs, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, 4, Color(0, 0, 0, 0.8))
			draw_string(FONT, c + Vector2(-sw * 0.5, fs * 0.35), secs, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(1, 1, 1))
		if hero.is_dead or hero.status.is_stunned() or caster.ranks[slot] == 0:
			draw_circle(c, r - 3.0, Color(0.15, 0.15, 0.15, 0.6))
		# 게이지가 모자라 아직 못 쓰는 스킬 (용 변신의 분노 등): 차오르는 만큼 밝아지는 고리
		if s.requires_gauge > 0.0 and hero is Hero and hero.has_gauge() and hero.gauge < s.requires_gauge:
			draw_circle(c, r - 3.0, Color(0.1, 0.05, 0.05, 0.55))
			draw_arc(c, r - 5.0, -PI / 2.0, -PI / 2.0 + TAU * hero.gauge / s.requires_gauge, 40, hero.data.gauge_color, 5.0)
		# 재사용을 기다리는 중: 반짝이는 테두리와 남은 시간 고리
		if caster.is_recasting(slot):
			var pulse := 0.6 + 0.4 * sin(Time.get_ticks_msec() / 100.0)
			draw_arc(c, r + 2.0, 0, TAU, 48, Color(1, 0.95, 0.4, pulse), 5.0)
			var left: float = caster.recast_left[slot] / maxf(0.1, s.recast_window)
			draw_arc(c, r - 8.0, -PI / 2.0, -PI / 2.0 + TAU * left, 40, Color(1, 1, 1, 0.8), 3.0)
			var rs := int(maxf(12.0, r * 0.3))
			var rw := FONT.get_string_size("재사용", HORIZONTAL_ALIGNMENT_LEFT, -1, rs).x
			draw_string_outline(FONT, c + Vector2(-rw * 0.5, -r * 0.35), "재사용", HORIZONTAL_ALIGNMENT_LEFT, -1, rs, 4, Color(0, 0, 0, 0.9))
			draw_string(FONT, c + Vector2(-rw * 0.5, -r * 0.35), "재사용", HORIZONTAL_ALIGNMENT_LEFT, -1, rs, Color(1, 0.95, 0.5))
		# 단계 점
		var n: int = s.max_rank
		for i in n:
			var a := PI / 2.0 + (float(i) - (n - 1) / 2.0) * 0.32
			var p := c + Vector2(-cos(a), sin(a)) * (r + 7.0)
			draw_circle(p, 4.0, Color(0, 0, 0, 0.7))
			draw_circle(p, 3.0, Color(1, 0.85, 0.3) if i < caster.ranks[slot] else Color(0.4, 0.4, 0.4))
		if _can_learn():
			var lc := learn_center_global() - global_position
			var pulse := 0.85 + 0.15 * sin(Time.get_ticks_msec() / 150.0)
			if not Art.draw_ui(self, "icon_plus", lc, 40.0 * pulse):
				draw_circle(lc, 18.0 * pulse, Color(0.2, 0.75, 0.3))
				draw_arc(lc, 18.0 * pulse, 0, TAU, 24, Color(1, 1, 1, 0.9), 2.0)
				draw_line(lc - Vector2(8, 0), lc + Vector2(8, 0), Color.WHITE, 3.5)
				draw_line(lc - Vector2(0, 8), lc + Vector2(0, 8), Color.WHITE, 3.5)
	if key_label != "":
		var ks := int(maxf(11.0, r * 0.28))
		var kw := FONT.get_string_size(key_label, HORIZONTAL_ALIGNMENT_LEFT, -1, ks).x
		draw_string(FONT, c + Vector2(-kw * 0.5, r - 6.0), key_label, HORIZONTAL_ALIGNMENT_LEFT, -1, ks, Color(1, 1, 1, 0.7))
	if not Art.draw_ui(self, "frame_skill", c, r * 2.3, Color(1.25, 1.2, 1.1) if is_held() else Color.WHITE):
		draw_arc(c, r - 1.5, 0, TAU, 48, Color(1, 1, 1, 0.9 if is_held() else 0.35), 3.0 if is_held() else 2.0)
	_draw_song_ring(c, r, s)
	_draw_beat_glow(c, r * 1.12)
	if dragged and is_held():
		draw_circle(c + drag_vec * r * 0.6, r * 0.22, Color(1, 1, 1, 0.8))


## 박자가 있는 영웅(음유시인): 박자가 다가올수록 버튼 둘레가 금빛으로 밝아지고, 완벽한 박자 구간에는 두껍게 빛난다.
func _draw_beat_glow(c: Vector2, r: float) -> void:
	if not (hero is Hero) or not Beat.has_beat(hero) or hero.is_dead:
		return
	var p := Beat.pulse(hero)
	if p <= 0.01:
		return
	var on := Beat.on_beat(hero)
	draw_arc(c, r + 4.0, 0, TAU, 56, Color(1, 0.85, 0.3, 0.35 + 0.6 * p), 7.0 if on else 3.0, true)
	if on:
		draw_arc(c, r + 11.0, 0, TAU, 56, Color(1, 0.95, 0.6, 0.45), 3.0, true)


## 노래를 바꾸는 스킬(음유시인 W): 지금 부르는 노래의 색 고리와 이름을 버튼 아래에 보여 준다.
func _draw_song_ring(c: Vector2, r: float, s: SkillData) -> void:
	if s == null or not (hero is Hero):
		return
	var is_song := false
	for e in s.effects:
		if e is SongEffect:
			is_song = true
	if not is_song:
		return
	var song: StatusEffectData = SongEffect.current_status(hero)
	if song == null:
		return
	draw_arc(c, r - 4.0, 0, TAU, 56, Color(song.color, 0.95), 6.0, true)
	var t := "♪ " + song.display_name
	var fs := 15
	var tw := FONT.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
	var p := c + Vector2(-tw * 0.5 - r * 0.3, -r - 14.0)  # 버튼 위 (아래는 Q 버튼과 겹침)
	draw_string_outline(FONT, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, 5, Color(0, 0, 0, 0.9))
	draw_string(FONT, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, song.color.lightened(0.35))
