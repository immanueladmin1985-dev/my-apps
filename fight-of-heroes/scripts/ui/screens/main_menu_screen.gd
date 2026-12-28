extends Control
## 메인 메뉴: 새 게임, 같은 와이파이 대전, 영웅 도감, 아이템 도감, 도전과 업적, 게임 기록, 설정, 게임 종료.
## 버튼이 8개라 720 높이(이어 하기 버튼이 있을 때 포함)에 들어가도록 버튼 높이를 낮춘다.

const MENU := [
	["새 게임", GameManager.NEW_GAME_SCENE],
	["같은 와이파이 대전", GameManager.LAN_SCENE],
	["영웅 도감", GameManager.HERO_CODEX_SCENE],
	["아이템 도감", GameManager.ITEM_CODEX_SCENE],
	["도전과 업적", GameManager.CHALLENGES_SCENE],
	["게임 기록", GameManager.RECORDS_SCENE],
	["설정", GameManager.SETTINGS_SCENE],
]


func _ready() -> void:
	if Net.is_online():
		Net.leave()
	PixelHero.refresh()
	UiKit.background(self)
	var row := HBoxContainer.new()
	row.set_anchors_preset(Control.PRESET_FULL_RECT)
	row.add_theme_constant_override("separation", 40)
	add_child(row)
	var left := MarginContainer.new()
	left.add_theme_constant_override("margin_left", 60)
	left.add_theme_constant_override("margin_top", 40)
	left.add_theme_constant_override("margin_bottom", 16)
	left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(left)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	left.add_child(box)
	var logo := Art.ui("logo")
	if logo != null:
		var lr := TextureRect.new()
		lr.name = "Logo"
		lr.texture = logo
		lr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		lr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT
		lr.custom_minimum_size = Vector2(520, 150)
		lr.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
		box.add_child(lr)
	else:
		box.add_child(UiKit.label("FIGHT OF HEROES", 56, UiKit.ACCENT))
		var title: Label = box.get_child(0)
		title.add_theme_constant_override("outline_size", 12)
		title.add_theme_color_override("font_outline_color", Color(0.35, 0.18, 0.05, 0.9))
	box.add_child(UiKit.label("3대3 영웅 대전 · 혼자 또는 같은 와이파이의 친구와", 22, UiKit.MUTED))
	box.add_child(_lineup())
	var r := SaveManager.records()
	var total := int(r.games)
	var rate := (100.0 * int(r.wins) / total) if total > 0 else 0.0
	box.add_child(UiKit.label("전적 %d승 %d패 (승률 %d%%) · 최고 킬 %d" % [int(r.wins), int(r.losses), roundi(rate), int(r.best_kills)], 20, UiKit.TEXT))
	var daily_done := 0
	for c in ProgressMeta.daily_for(ProgressMeta.today()):
		if ProgressMeta.challenge_done(c.id):
			daily_done += 1
	box.add_child(UiKit.label("오늘의 도전 과제 %d / 3 · ★ 별 %d개" % [daily_done, ProgressMeta.stars()], 18, UiKit.ACCENT))
	var last: String = SaveManager.get_setting("last_hero", "")
	var h := DataRegistry.hero(last)
	if h != null:
		box.add_child(UiKit.label("최근 영웅: %s" % h.display_name, 18, UiKit.MUTED))
	box.add_child(UiKit.label("버전 %s" % ProjectSettings.get_setting("application/config/version", ""), 15, UiKit.MUTED))
	var right := MarginContainer.new()
	right.add_theme_constant_override("margin_right", 60)
	right.add_theme_constant_override("margin_top", 40)
	right.add_theme_constant_override("margin_bottom", 40)
	row.add_child(right)
	var menu := VBoxContainer.new()
	menu.alignment = BoxContainer.ALIGNMENT_CENTER
	menu.add_theme_constant_override("separation", 8)
	right.add_child(menu)
	var snap := SaveManager.load_battle()
	if BattleSnapshot.make_config(snap) != null:
		var t := int(snap.get("elapsed", 0.0))
		var k: Array = snap.get("kills", [0, 0])
		var cont := UiKit.button("이어 하기", Vector2(340, 64), 26)
		cont.name = "이어 하기"
		cont.pressed.connect(resume)
		menu.add_child(cont)
		var info := UiKit.label("%d:%02d · 블루 %d : %d 레드" % [t / 60, t % 60, int(k[0]), int(k[1])], 17, UiKit.MUTED)
		info.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		menu.add_child(info)
	var icons := {"새 게임": "icon_kill", "같은 와이파이 대전": "icon_wifi", "영웅 도감": "icon_mvp", "아이템 도감": "icon_shop",
		"도전과 업적": "icon_trophy", "게임 기록": "icon_scoreboard", "설정": "icon_settings"}
	for m in MENU:
		var b := UiKit.button(m[0], Vector2(340, 54), 22)
		b.name = m[0]
		UiKit.set_icon(b, icons.get(m[0], ""), 34)
		b.pressed.connect(open.bind(m[1]))
		menu.add_child(b)
	var q := UiKit.button("게임 종료", Vector2(340, 54), 20)
	UiKit.set_icon(q, "icon_close", 34)
	q.pressed.connect(on_back)
	menu.add_child(q)


## 도트 영웅들이 저마다 숨 쉬고 가끔 대기 연기를 한다. 가운데(최근 영웅)는 한 단계 크고 앞에 선다.
func _draw_dot_lineup(c: Control, picks: Array) -> void:
	var n := picks.size()
	var s := c.get_viewport().get_screen_transform().get_scale().x
	# 다섯 명이 나란히 들어가는 폭과, 위의 글자를 가리지 않는 높이 안에서 가장 큰 배수
	var big := minf(PixelPortrait.dot(c, minf(c.size.y * 0.86, c.size.x * 0.42), picks[n / 2]), maxf(1.0, floorf(c.size.x * s / (n * 41.0 + 10.0)) + 1.0) / s)
	var small := maxf(1.0, big * s - 1.0) / s
	var step := minf(c.size.x / (n + 0.4), 46.0 * small * 0.95)
	for i in n:
		var order: int = [0, n - 1, 1, n - 2, n / 2][i] if n == 5 else i
		var center := order == n / 2 and n == 5
		var k := minf(big if center else small, PixelPortrait.dot(c, c.size.y - 24.0, picks[order]))
		var feet := Vector2(c.size.x * 0.5 + (order - (n - 1) * 0.5) * step, c.size.y - (8.0 if center else 20.0)).round()
		PixelPortrait.shadow(c, feet, k, 16)
		PixelPortrait.put(c, picks[order], feet, k, PixelPortrait.cell(picks[order], order * 5.3), Color.WHITE if center else Color(0.86, 0.86, 0.9))


## 영웅 그림 줄 세우기 (최근 영웅이 가운데, 그림이 없으면 빈 자리)
func _lineup() -> Control:
	var c := Control.new()
	c.name = "Lineup"
	c.size_flags_vertical = Control.SIZE_EXPAND_FILL
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var ids: Array = DataRegistry.ids("heroes").filter(func(id): return Art.has("heroes", id))
	var last: String = SaveManager.get_setting("last_hero", "")
	ids.erase(last)
	ids.shuffle()  # 들어올 때마다 다른 영웅들
	var picks: Array = ids.slice(0, 4)
	if Art.has("heroes", last):
		picks.insert(2 if picks.size() >= 2 else picks.size(), last)
	var dots := picks.all(func(id): return PixelHero.has_art(id))
	if dots:
		c.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	c.draw.connect(func():
		if picks.is_empty():
			return
		if dots:
			_draw_dot_lineup(c, picks)
			return
		var n := picks.size()
		# 높이는 남는 세로 공간과 가로 폭 중 작은 쪽에 맞춘다 (태블릿에서 메뉴 버튼을 가리지 않게).
		var base := minf(c.size.y, c.size.x * 0.42)
		var step := minf(c.size.x / (n + 0.6), base * 0.62)
		for i in n:
			# 가운데(최근 영웅)가 가장 크고 앞에 오도록, 바깥부터 그린다.
			var order: int = [0, n - 1, 1, n - 2, n / 2][i] if n == 5 else i
			var tex := Art.texture("heroes", picks[order])
			var center := order == n / 2 and n == 5
			var h := base * (0.98 if center else 0.8)
			var w := h * tex.get_width() / float(tex.get_height())
			var x := c.size.x * 0.5 + (order - (n - 1) * 0.5) * step - w * 0.5
			# 숨 쉬듯 살짝 들썩인다
			var y := c.size.y - h - absf(sin(Time.get_ticks_msec() / 600.0 + order * 1.3)) * 6.0
			c.draw_set_transform(Vector2(x + w * 0.5, c.size.y), 0.0, Vector2(1, 0.25))
			c.draw_circle(Vector2.ZERO, w * 0.35, Color(0, 0, 0, 0.35))
			c.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
			var flip := Art.is_flipped(picks[order])
			c.draw_texture_rect(tex, Rect2(x + (w if flip else 0.0), y, -w if flip else w, h), false, Color.WHITE if center else Color(0.82, 0.82, 0.85)))
	var t := Timer.new()
	t.wait_time = 0.05
	t.autostart = true
	t.timeout.connect(c.queue_redraw)
	c.add_child(t)
	return c


func resume() -> void:
	if not GameManager.resume_battle():
		UiKit.confirm(self, "저장한 전투를 불러오지 못했습니다.", "확인", func(): GameManager.go_main())


func open(path: String) -> void:
	GameManager.goto(path)


func on_back() -> void:
	UiKit.confirm(self, "게임을 종료할까요?", "종료", func(): get_tree().quit())
