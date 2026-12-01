class_name UiKit
## 메뉴 화면들이 함께 쓰는 UI 도구: 테마, 배경, 제목 줄, 글자, 버튼, 확인 창.

const FONT := preload("res://assets/fonts/NotoSansKR-SemiBold-subset.ttf")
const BG := Color(0.07, 0.09, 0.11)
const PANEL := Color(0.11, 0.13, 0.16)
const ACCENT := Color(1, 0.84, 0.42)
const TEXT := Color(0.9, 0.92, 0.95)
const MUTED := Color(0.65, 0.7, 0.76)
const GOOD := Color(0.45, 0.9, 0.55)
const BAD := Color(1, 0.45, 0.4)


## 게임 전체에 쓰는 테마. 버튼을 둥글고 큼직하게 만든다.
static func make_theme() -> Theme:
	var t := Theme.new()
	t.default_font = FONT
	t.default_font_size = 20
	var states := {
		"normal": Color(0.17, 0.2, 0.25), "hover": Color(0.22, 0.26, 0.32), "pressed": Color(0.42, 0.34, 0.14),
		"disabled": Color(0.13, 0.14, 0.16), "focus": Color(0, 0, 0, 0),
	}
	for st in states:
		var sb := StyleBoxFlat.new()
		sb.bg_color = states[st]
		sb.set_corner_radius_all(12)
		sb.set_content_margin_all(10)
		if st == "pressed":
			sb.border_color = ACCENT
			sb.set_border_width_all(2)
		elif st == "focus":
			sb.draw_center = false
		else:
			sb.border_color = Color(1, 1, 1, 0.08)
			sb.set_border_width_all(1)
		t.set_stylebox(st, "Button", sb)
	t.set_stylebox("hover_pressed", "Button", t.get_stylebox("pressed", "Button"))
	t.set_color("font_color", "Button", TEXT)
	t.set_color("font_pressed_color", "Button", ACCENT)
	t.set_color("font_hover_pressed_color", "Button", ACCENT)
	# 버튼 판 그림이 있으면: 보통은 남색 판, 눌림(고른 상태)은 금색 판. 금색 판 위 글자는 어두운 색.
	var plate := _plate_texture("panel_button")
	var plate_on := _plate_texture("panel_button_active")
	if plate != null and plate_on != null:
		for st in ["normal", "hover", "disabled"]:
			var sbt := _plate_box(plate)
			sbt.modulate_color = Color(1.12, 1.12, 1.12) if st == "hover" else (Color(0.6, 0.6, 0.62) if st == "disabled" else Color.WHITE)
			t.set_stylebox(st, "Button", sbt)
		t.set_stylebox("pressed", "Button", _plate_box(plate_on))
		t.set_stylebox("hover_pressed", "Button", _plate_box(plate_on))
		t.set_color("font_pressed_color", "Button", Color(0.22, 0.12, 0.02))
		t.set_color("font_hover_pressed_color", "Button", Color(0.22, 0.12, 0.02))
		t.set_color("font_outline_color", "Button", Color(0, 0, 0, 0.55))
		t.set_constant("outline_size", "Button", 4)
	t.set_color("font_disabled_color", "Button", Color(0.5, 0.52, 0.55))
	t.set_color("font_color", "Label", TEXT)
	return t


## 버튼 판 그림을 반으로 줄여 쓴다 (늘려 그릴 때 테두리를 작은 버튼에도 맞게).
static func _plate_texture(id: String) -> Texture2D:
	var tex := Art.ui(id)
	if tex == null:
		return null
	var img := tex.get_image()
	if img == null:
		return null
	img = img.duplicate()
	if img.is_compressed():
		img.decompress()
	img.resize(maxi(8, img.get_width() / 2), maxi(8, img.get_height() / 2), Image.INTERPOLATE_LANCZOS)
	return ImageTexture.create_from_image(img)


static func _plate_box(tex: Texture2D) -> StyleBoxTexture:
	var sb := StyleBoxTexture.new()
	sb.texture = tex
	var m := float(mini(tex.get_height(), tex.get_width())) * 0.3
	for side in [SIDE_LEFT, SIDE_RIGHT, SIDE_TOP, SIDE_BOTTOM]:
		sb.set_texture_margin(side, m)
		sb.set_content_margin(side, 16.0 if side == SIDE_LEFT or side == SIDE_RIGHT else 6.0)
	return sb


static func background(parent: Control) -> void:
	var bg := MenuBackdrop.new()
	bg.name = "Backdrop"
	parent.add_child(bg)


## 화면 전체를 덮는 여백 + 세로 상자. 반환한 상자에 내용을 넣는다.
static func page(parent: Control, gap := 10) -> VBoxContainer:
	background(parent)
	var m := MarginContainer.new()
	m.set_anchors_preset(Control.PRESET_FULL_RECT)
	for side in ["left", "right"]:
		m.add_theme_constant_override("margin_" + side, 28)
	for side in ["top", "bottom"]:
		m.add_theme_constant_override("margin_" + side, 18)
	parent.add_child(m)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", gap)
	m.add_child(box)
	return box


## 제목 줄: "◀ 뒤로" 버튼과 제목
## 버튼에 UI 그림 아이콘을 붙인다 (그림이 없으면 그대로).
static func set_icon(b: Button, id: String, max_w := 30) -> void:
	var tex := Art.ui(id)
	if tex == null:
		return
	b.icon = tex
	b.expand_icon = false
	b.add_theme_constant_override("icon_max_width", max_w)
	b.add_theme_constant_override("h_separation", 8)


## UI 그림 아이콘 하나 (작은 크기). 그림이 없으면 fallback 글자.
static func icon(id: String, side := 24.0, fallback := "") -> Control:
	var tex := Art.ui(id)
	if tex == null:
		return label(fallback, int(side * 0.8), ACCENT)
	var r := TextureRect.new()
	r.texture = tex
	r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	r.custom_minimum_size = Vector2(side, side)
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	return r


static func header(box: Control, title: String, on_back: Callable) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 16)
	box.add_child(row)
	var back := button("뒤로" if Art.ui("icon_back") != null else "◀ 뒤로", Vector2(120, 52))
	set_icon(back, "icon_back", 34)
	back.pressed.connect(on_back)
	row.add_child(back)
	row.add_child(label(title, 30, ACCENT))
	return row


static func label(text: String, size := 20, color := TEXT) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	return l


static func wrap_label(text: String, size := 18, color := TEXT) -> Label:
	var l := label(text, size, color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return l


static func button(text: String, min_size := Vector2(160, 56), size := 20) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = min_size
	b.focus_mode = Control.FOCUS_NONE
	b.add_theme_font_size_override("font_size", size)
	return b


static func toggle(text: String, min_size := Vector2(110, 52), size := 19) -> Button:
	var b := button(text, min_size, size)
	b.toggle_mode = true
	return b


static func spacer(horizontal := true) -> Control:
	var c := Control.new()
	if horizontal:
		c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	else:
		c.size_flags_vertical = Control.SIZE_EXPAND_FILL
	return c


static func panel(min_size := Vector2.ZERO) -> PanelContainer:
	var p := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = PANEL
	sb.set_corner_radius_all(14)
	sb.set_content_margin_all(14)
	p.add_theme_stylebox_override("panel", sb)
	p.custom_minimum_size = min_size
	return p


static func scroll(min_size := Vector2.ZERO) -> ScrollContainer:
	var s := ScrollContainer.new()
	s.custom_minimum_size = min_size
	s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	s.size_flags_vertical = Control.SIZE_EXPAND_FILL
	s.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return s


## 화면 안의 확인 창 (alert/confirm 대신). 예를 누르면 on_yes 를 부른다.
static func confirm(parent: Control, text: String, yes_text: String, on_yes: Callable) -> Control:
	var shade := ColorRect.new()
	shade.color = Color(0, 0, 0, 0.6)
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter = Control.MOUSE_FILTER_STOP
	parent.add_child(shade)
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.add_child(center)
	var p := panel(Vector2(520, 0))
	center.add_child(p)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 18)
	p.add_child(box)
	var l := wrap_label(text, 22)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(l)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 16)
	box.add_child(row)
	var no := button("취소", Vector2(180, 58))
	no.pressed.connect(shade.queue_free)
	row.add_child(no)
	var yes := button(yes_text, Vector2(180, 58))
	yes.pressed.connect(func():
		shade.queue_free()
		on_yes.call())
	row.add_child(yes)
	return shade


## 버튼 글자를 왼쪽에서 px 만큼 띄운다 (왼쪽에 아이콘을 얹을 때).
static func indent_button(b: Button, px: float) -> void:
	for st in ["normal", "hover", "pressed", "disabled", "hover_pressed"]:
		var sb := b.get_theme_stylebox(st)
		if sb == null:
			continue
		var c := sb.duplicate()
		c.content_margin_left = px
		b.add_theme_stylebox_override(st, c)


## 영웅을 나타내는 작은 원 (색과 글자)
static func hero_badge(h: HeroData, size := 44.0) -> Control:
	var c := Control.new()
	c.custom_minimum_size = Vector2(size, size)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(func():
		var r := size * 0.5
		c.draw_circle(Vector2(r, r), r, Color(0, 0, 0, 0.5))
		c.draw_circle(Vector2(r, r), r - 3.0, h.color)
		if Art.draw_hero_face(c, h.id, Vector2(r, r), r - 3.0):
			return
		var fs := int(size * 0.45)
		var w := FONT.get_string_size(h.glyph, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		c.draw_string(FONT, Vector2(r - w * 0.5, r + fs * 0.36), h.glyph, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(0, 0, 0, 0.85)))
	return c


## 목표 킬 정하기: [−] 숫자 [+] (0~100, 0 은 무제한). 누를 때마다 설정에 저장한다.
static func kill_stepper(btn := Vector2(60, 54)) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.name = "KillStepper"
	row.add_theme_constant_override("separation", 4)
	var minus := button("−", btn, 26)
	minus.name = "Minus"
	var value := label("", 24)
	value.name = "Value"
	value.custom_minimum_size = Vector2(80, 0)
	value.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var plus := button("+", btn, 26)
	plus.name = "Plus"
	var show := func():
		var k := int(SaveManager.get_setting("kill_target", 15))
		value.text = str(k) if k > 0 else "무제한"
	var change := func(d: int):
		var k := clampi(int(SaveManager.get_setting("kill_target", 15)) + d, 0, 100)
		SaveManager.set_setting("kill_target", k)
		show.call()
	minus.pressed.connect(change.bind(-1))
	plus.pressed.connect(change.bind(1))
	row.add_child(minus)
	row.add_child(value)
	row.add_child(plus)
	show.call()
	return row


## 영웅 숙련도 메달: 단계 숫자를 넣은 작은 원. 색은 단계(동·은·금·보라)에 따라 다르다.
static func mastery_badge(level: int, size := 22.0) -> Control:
	var c := Control.new()
	c.name = "Mastery"
	c.custom_minimum_size = Vector2(size, size)
	c.size = Vector2(size, size)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var col := ProgressMeta.tier_color(level)
	var medal := "medal_bronze" if level <= 2 else ("medal_silver" if level <= 4 else ("medal_gold" if level <= 6 else "medal_master"))
	c.draw.connect(func():
		var r := size * 0.5
		if Art.draw_ui(c, medal, Vector2(r, r), size * 1.25):
			var fs2 := int(size * 0.5)
			var t2 := str(level)
			var w2 := FONT.get_string_size(t2, HORIZONTAL_ALIGNMENT_LEFT, -1, fs2).x
			var p2 := Vector2(r - w2 * 0.5, r + fs2 * 0.3)
			c.draw_string_outline(FONT, p2, t2, HORIZONTAL_ALIGNMENT_LEFT, -1, fs2, 3, Color(0, 0, 0, 0.9))
			c.draw_string(FONT, p2, t2, HORIZONTAL_ALIGNMENT_LEFT, -1, fs2, Color(1, 0.95, 0.8))
			return
		c.draw_circle(Vector2(r, r), r, Color(0.08, 0.06, 0.04, 0.9))
		c.draw_circle(Vector2(r, r), r - 2.0, col)
		c.draw_circle(Vector2(r, r), r - 4.0, col.darkened(0.2))
		var fs := int(size * 0.62)
		var t := str(level)
		var w := FONT.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		c.draw_string(FONT, Vector2(r - w * 0.5, r + fs * 0.36), t, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(0.1, 0.07, 0.03)))
	return c


## 가로 진행 막대 (0~1)
static func progress_bar(ratio: float, min_size := Vector2(200, 12), color := ACCENT) -> Control:
	var c := Control.new()
	c.custom_minimum_size = min_size
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	c.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var t := clampf(ratio, 0.0, 1.0)
	c.draw.connect(func():
		c.draw_rect(Rect2(Vector2.ZERO, c.size), Color(1, 1, 1, 0.12))
		if t > 0.0:
			c.draw_rect(Rect2(Vector2.ZERO, Vector2(c.size.x * t, c.size.y)), color))
	return c


## 화면 오른쪽 위에 잠깐 떴다 사라지는 알림 (업적 얻음 등). index 로 여러 개를 아래로 쌓는다.
static func toast(parent: Control, text: String, index := 0, color := ACCENT, delay := 0.0) -> PanelContainer:
	var p := PanelContainer.new()
	p.name = "Toast%d" % index
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.12, 0.1, 0.06, 0.95)
	sb.border_color = color
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(12)
	sb.content_margin_left = 18
	sb.content_margin_right = 18
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	p.add_theme_stylebox_override("panel", sb)
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(label(text, 20, color))
	p.modulate.a = 0.0
	parent.add_child(p)
	p.reset_size()
	var place := func():
		p.position = Vector2(parent.size.x - p.size.x - 24.0, 14.0 + index * 58.0)
	place.call()
	place.call_deferred()
	p.resized.connect(place)
	var tw := p.create_tween()
	tw.tween_interval(delay)
	tw.tween_property(p, "modulate:a", 1.0, 0.25)
	tw.tween_interval(4.0)
	tw.tween_property(p, "modulate:a", 0.0, 0.6)
	tw.tween_callback(p.queue_free)
	return p
