extends Control
## 영웅 도감: 영웅별 능력치(기본·레벨당), 패시브, 스킬(마나·쿨타임·사거리), 추천 아이템, 내 기록.

const ROLE_NAMES := {"fighter": "돌격", "hunter": "사냥꾼", "support": "지원"}
const STAT_ORDER := ["max_hp", "max_mp", "attack", "ability_power", "armor", "magic_resist", "attack_speed", "move_speed", "crit_chance", "hp_regen", "mp_regen"]

var list_buttons: Array = []
var detail: VBoxContainer
## 오른쪽 전신 그림 (그림이 없으면 숨김)
var art_rect: TextureRect


func _ready() -> void:
	var box := UiKit.page(self)
	UiKit.header(box, "영웅 도감", on_back)
	var body := HBoxContainer.new()
	body.add_theme_constant_override("separation", 14)
	body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	box.add_child(body)
	var ls := UiKit.scroll(Vector2(250, 0))
	ls.size_flags_horizontal = Control.SIZE_FILL
	body.add_child(ls)
	var list := VBoxContainer.new()
	list.add_theme_constant_override("separation", 6)
	ls.add_child(list)
	var heroes: Array = DataRegistry.get_all("heroes")
	heroes.sort_custom(func(a, b): return a.display_name < b.display_name)
	for h: HeroData in heroes:
		var b := UiKit.toggle(h.display_name, Vector2(230, 56), 19)
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		var badge := UiKit.hero_badge(h, 36.0)
		badge.position = Vector2(20, 10)
		b.add_child(badge)
		var mb := UiKit.mastery_badge(ProgressMeta.mastery_level(h.id), 16.0)
		mb.position = Vector2(44, 32)
		mb.visible = ProgressMeta.mastery_points(h.id) > 0  # 아직 안 해 본 영웅은 메달을 숨긴다
		b.add_child(mb)
		b.set_meta("id", h.id)
		b.pressed.connect(show_hero.bind(h.id))
		list.add_child(b)
		UiKit.indent_button(b, 66.0)
		b.clip_text = true
		list_buttons.append(b)
	var ds := UiKit.scroll()
	body.add_child(ds)
	detail = VBoxContainer.new()
	detail.add_theme_constant_override("separation", 8)
	detail.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ds.add_child(detail)
	art_rect = TextureRect.new()
	art_rect.name = "HeroArt"
	art_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	art_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	art_rect.custom_minimum_size = Vector2(380, 0)
	art_rect.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body.add_child(art_rect)
	show_hero(heroes[0].id)


func show_hero(id: String) -> void:
	for b in list_buttons:
		b.button_pressed = b.get_meta("id") == id
	for c in detail.get_children():
		c.queue_free()
	var h := DataRegistry.hero(id)
	art_rect.texture = Art.texture("heroes", h.id)
	art_rect.visible = art_rect.texture != null
	art_rect.flip_h = Art.is_flipped(h.id)
	PixelPortrait.over(art_rect, h.id)
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 14)
	detail.add_child(top)
	top.add_child(UiKit.hero_badge(h, 64.0))
	var tv := VBoxContainer.new()
	top.add_child(tv)
	tv.add_child(UiKit.label(h.display_name, 30, UiKit.ACCENT))
	tv.add_child(UiKit.label("%s · 난이도 %s · 기본 역할 %s · %s" % [h.role, "★".repeat(h.difficulty), ROLE_NAMES.get(h.preferred_role, ""), "원거리" if h.is_ranged else "근접"], 17, UiKit.MUTED))
	detail.add_child(_mastery_row(h.id))
	detail.add_child(UiKit.wrap_label(h.lore, 17))
	# 능력치 표
	var grid := GridContainer.new()
	grid.columns = 6
	grid.add_theme_constant_override("h_separation", 18)
	detail.add_child(grid)
	for k in STAT_ORDER:
		var base := float(h.base_stats.get(k, StatsComponent.DEFAULTS.get(k, 0.0)))
		var g := float(h.growth_stats.get(k, 0.0))
		var v := _fmt(k, base) + ("  (+%s)" % _fmt(k, g) if g != 0.0 else "")
		grid.add_child(UiKit.label(StatsComponent.NAMES.get(k, k), 15, UiKit.MUTED))
		grid.add_child(UiKit.label(v, 16))
	grid.add_child(UiKit.label("사거리", 15, UiKit.MUTED))
	grid.add_child(UiKit.label(str(roundi(h.attack_range)), 16))
	detail.add_child(UiKit.label("괄호 안은 레벨당 증가량입니다.", 14, UiKit.MUTED))
	detail.add_child(UiKit.label("패시브", 22, UiKit.ACCENT))
	detail.add_child(UiKit.wrap_label(h.passive_description, 17))
	detail.add_child(UiKit.label("스킬", 22, UiKit.ACCENT))
	for i in h.skills.size():
		var s: SkillData = h.skills[i]
		var line := "%s  %s  (최대 %d단계, 마나 %s, 쿨타임 %s초%s)" % [Enums.SLOT_KEYS[i], s.display_name, s.max_rank, _arr(s.mana_cost), _arr(s.cooldown), (", 사거리 %d" % roundi(s.cast_range)) if s.cast_range > 0.0 else ""]
		var icon := Art.skill_icon(s)
		if icon != null:
			var row := HBoxContainer.new()
			row.add_theme_constant_override("separation", 10)
			var tr := TextureRect.new()
			tr.texture = icon
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			tr.custom_minimum_size = Vector2(44, 44)
			row.add_child(tr)
			row.add_child(UiKit.label(line, 18, Color(0.75, 0.9, 1.0)))
			detail.add_child(row)
		else:
			detail.add_child(UiKit.label(line, 18, Color(0.75, 0.9, 1.0)))
		detail.add_child(UiKit.wrap_label(s.description, 16))
	if not h.alt_skills.is_empty():
		detail.add_child(UiKit.label("변신했을 때 바뀌는 스킬", 22, UiKit.ACCENT))
		for i in h.alt_skills.size():
			var a: SkillData = h.alt_skills[i]
			if a == null:
				continue
			detail.add_child(UiKit.label("%s  %s  (마나 %s, 쿨타임 %s초)" % [Enums.SLOT_KEYS[i], a.display_name, _arr(a.mana_cost), _arr(a.cooldown)], 18, Color(1, 0.75, 0.6)))
			detail.add_child(UiKit.wrap_label(a.description, 16))
	if h.gauge_name != "":
		detail.add_child(UiKit.wrap_label("고유 게이지: %s (최대 %d). 체력 막대 아래와 화면 아래 이름 옆에 보입니다." % [h.gauge_name, int(h.gauge_max)], 16, UiKit.MUTED))
	if art_rect.texture != null and not PixelHero.has_art(h.id):  # 도트 영웅은 모두 오른쪽을 본다
		var fb := UiKit.button("그림 좌우 바꾸기", Vector2(220, 50), 18)
		fb.name = "FlipArt"
		fb.pressed.connect(func():
			Art.toggle_flip(h.id)
			art_rect.flip_h = Art.is_flipped(h.id))
		detail.add_child(fb)
		detail.add_child(UiKit.wrap_label("게임은 영웅이 오른쪽을 보는 그림을 기준으로 씁니다. 왼쪽 그림처럼 오른쪽을 보고 있지 않으면 눌러 주세요. 전투에도 바로 적용됩니다.", 15, UiKit.MUTED))
	detail.add_child(UiKit.label("추천 아이템", 22, UiKit.ACCENT))
	var names := PackedStringArray()
	for iid in h.ai_build:
		var it := ItemManager.get_item(iid)
		if it != null:
			names.append(it.display_name)
	detail.add_child(UiKit.wrap_label(" → ".join(names), 16))
	var rec: Dictionary = SaveManager.records().heroes.get(id, {})
	if not rec.is_empty():
		var games := int(rec.games)
		detail.add_child(UiKit.label("내 기록", 22, UiKit.ACCENT))
		detail.add_child(UiKit.label("%d판 %d승 (승률 %d%%) · 평균 %.1f / %.1f / %.1f" % [games, int(rec.wins), roundi(100.0 * int(rec.wins) / maxf(1, games)), rec.kills / maxf(1, games), rec.deaths / maxf(1, games), rec.assists / maxf(1, games)], 17))


## 숙련도 메달, 단계, 다음 단계까지 남은 점수와 진행 막대
func _mastery_row(id: String) -> Control:
	var pts := ProgressMeta.mastery_points(id)
	var lv := ProgressMeta.level_for(pts)
	var row := HBoxContainer.new()
	row.name = "MasteryRow"
	row.add_theme_constant_override("separation", 10)
	row.add_child(UiKit.mastery_badge(lv, 30.0))
	var nxt := ProgressMeta.points_to_next(pts)
	var text := "숙련도 %d단계 · 다음 단계까지 %d" % [lv, nxt] if nxt > 0 else "숙련도 %d단계 · 최고 단계입니다" % lv
	row.add_child(UiKit.label(text, 18, ProgressMeta.tier_color(lv)))
	row.add_child(UiKit.progress_bar(ProgressMeta.level_progress(pts), Vector2(160, 10), ProgressMeta.tier_color(lv)))
	row.add_child(UiKit.label("누적 %d점" % pts, 15, UiKit.MUTED))
	return row


func _fmt(k: String, v: float) -> String:
	if StatsComponent.PERCENT_STATS.has(k):
		return "%d%%" % roundi(v * 100.0)
	if k == "attack_speed":
		return "%.2f" % v
	if absf(v - roundf(v)) > 0.01:
		return "%.1f" % v
	return str(roundi(v))


func _arr(a: PackedFloat32Array) -> String:
	var parts := PackedStringArray()
	for v in a:
		parts.append(str(roundi(v)) if absf(v - roundf(v)) < 0.01 else "%.1f" % v)
	return "/".join(parts)


func on_back() -> void:
	GameManager.go_main()
