extends Control
## 새 게임: 게임 모드·게임 방식(일반 / 짧은 판 / 보스 레이드) → 영웅 선택 → 팀 구성(무작위 / 직접) → 난이도·목표 킬 → 시작.
## 직접 구성: 아래 칸을 누른 뒤 영웅을 누르면 그 칸에 들어간다. 같은 영웅은 한 번만 쓸 수 있다.

const MODES := [["team", "3대3 대전"], ["practice", "1대1 연습"], ["watch", "AI끼리 관전"]]
const DIFFICULTIES := [["easy", "쉬움"], ["normal", "보통"], ["hard", "어려움"]]
const KILL_TARGETS := [10, 15, 20, 30]
const GAME_TYPES := [["normal", "일반"], ["quick", "짧은 판"], ["raid", "보스 레이드"]]
const GAME_TYPE_RULES := {
	"quick": "짧은 판: 6레벨·2500골드로 시작합니다. 먼저 5킬을 올리면 이기고, 부활과 몬스터 등장이 두 배 빠릅니다.",
	"raid": "보스 레이드: 8레벨·3000골드로 시작해, 아군 셋이 제한 시간 안에 맵 가운데의 레이드 보스를 쓰러뜨립니다.",
}
const RAID_LEVEL_RULES := {
	"normal": "보통: 보스 체력 2.2배, 제한 시간 10분.",
	"hard": "어려움: 보스 체력 3배, 보스 피해 1.35배, 제한 시간 10분.",
	"hell": "지옥: 보스 체력 5.5배, 보스 피해 1.9배, 더 일찍 분노, 제한 시간 12분.",
}
const ROLE_NAMES := {"fighter": "돌격", "hunter": "사냥꾼", "support": "지원"}

var mode := "team"
var game_type := "normal"
var team_mode := "random"
## 직접 구성 칸: 0 = 나, 1~2 = 아군, 3~5 = 적군 ("" = 무작위)
var slots: Array = ["", "", "", "", "", ""]
var selected_slot := 0
## 흐름 시험용
var kill_target_override := 0
var flow_autoplay := false

var hero_buttons: Array = []
var mode_buttons: Array = []
var team_buttons: Array = []
var slot_buttons: Array = []
var diff_buttons: Array = []
var kill_buttons: Array = []
var type_buttons: Array = []
## 보스 레이드: 레이드 보스("random" 포함)와 난이도 (설정에 저장)
var raid_boss := "ancient_dragon"
var raid_level := "normal"
var raid_row: HBoxContainer
var raid_boss_buttons: Array = []
var raid_level_buttons: Array = []
var kill_title: Label
var kill_stepper: Control
var rule_label: Label
var info: Label
var skills_label: Label
var art_rect: TextureRect
var slot_row: HBoxContainer

## 밴 단계: 시작을 누르면 먼저 블루(나)·레드(AI)가 번갈아 2명씩 금지하고, 다시 영웅을 고른 뒤 시작한다.
var ban_on := true
var bans: PackedStringArray = PackedStringArray()
var bans_done := false
var ban_phase: BanPhase = null
var ban_overlay: Control = null
var ban_board: BanBoard = null
var ban_button: Button
## 지금 차례의 남은 시간, AI 차례면 금지하기까지 남은 시간
var ban_left := 0.0
var _ai_wait := 0.0
var _ban_close_left := -1.0


func _ready() -> void:
	team_mode = SaveManager.get_setting("team_mode", "random")
	ban_on = bool(SaveManager.get_setting("ban_phase", true))
	game_type = str(SaveManager.get_setting("game_type", "normal"))
	if GameManager.dev_args.has("game_type"):
		game_type = str(GameManager.dev_args["game_type"])  # 개발용 화면 캡처
	if not MatchConfig.GAME_TYPES.has(game_type):
		game_type = "normal"
	raid_boss = str(SaveManager.get_setting("raid_boss", "ancient_dragon"))
	if not (MatchConfig.RAID_BOSSES.has(raid_boss) or raid_boss == "random"):
		raid_boss = "ancient_dragon"
	raid_level = str(SaveManager.get_setting("raid_level", "normal"))
	if not MatchConfig.RAID_LEVELS.has(raid_level):
		raid_level = "normal"
	var box := UiKit.page(self, 8)
	UiKit.header(box, "새 게임", on_back)
	var mrow := HBoxContainer.new()
	mrow.add_theme_constant_override("separation", 8)
	box.add_child(mrow)
	mrow.add_child(UiKit.label("게임 모드", 18, UiKit.MUTED))
	for m in MODES:
		var b := UiKit.toggle(m[1], Vector2(150, 48))
		b.set_meta("id", m[0])
		b.pressed.connect(_set_mode.bind(m[0]))
		mrow.add_child(b)
		mode_buttons.append(b)
	mrow.add_child(UiKit.label("  게임 방식", 18, UiKit.MUTED))
	for g in GAME_TYPES:
		var b := UiKit.toggle(g[1], Vector2(130, 48))
		b.name = "Type_" + g[0]
		b.set_meta("id", g[0])
		b.pressed.connect(set_game_type.bind(g[0]))
		mrow.add_child(b)
		type_buttons.append(b)

	# 보스 레이드일 때만: 레이드 보스와 레이드 난이도
	raid_row = HBoxContainer.new()
	raid_row.name = "RaidRow"
	raid_row.add_theme_constant_override("separation", 8)
	box.add_child(raid_row)
	raid_row.add_child(UiKit.label("레이드 보스", 18, UiKit.MUTED))
	for id in MatchConfig.RAID_BOSSES + ["random"]:
		var b := UiKit.toggle(MatchConfig.raid_boss_name(id), Vector2(120, 46), 16)
		b.name = "RaidBoss_" + id
		b.set_meta("id", id)
		b.pressed.connect(set_raid_boss.bind(id))
		raid_row.add_child(b)
		raid_boss_buttons.append(b)
	raid_row.add_child(UiKit.label("  레이드 난이도", 18, UiKit.MUTED))
	for id in MatchConfig.RAID_LEVEL_IDS:
		var b := UiKit.toggle(MatchConfig.RAID_LEVEL_NAMES[id], Vector2(96, 46), 16)
		b.name = "RaidLevel_" + id
		UiKit.set_icon(b, {"hard": "raid_hard", "hell": "raid_hell"}.get(id, ""), 28)
		b.set_meta("id", id)
		b.pressed.connect(set_raid_level.bind(id))
		raid_row.add_child(b)
		raid_level_buttons.append(b)

	var grid := GridContainer.new()
	grid.name = "HeroGrid"
	grid.columns = 6
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 6)
	box.add_child(grid)
	# 넓은 휴대폰에서는 한 줄에 더 많이 놓아 줄 수를 줄인다 (영웅 칸 폭 210 + 간격 8)
	var fit_cols := func(): grid.columns = clampi(int((get_viewport_rect().size.x - 56.0 + 8.0) / 218.0), 3, 10)
	fit_cols.call()
	get_viewport().size_changed.connect(fit_cols)
	var heroes: Array = DataRegistry.get_all("heroes")
	heroes.sort_custom(func(a, b): return a.display_name < b.display_name)
	for h: HeroData in heroes:
		var b := UiKit.toggle("", Vector2(210, 56), 14)
		b.clip_text = true
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.set_meta("id", h.id)
		b.pressed.connect(_on_hero.bind(h.id))
		var badge := UiKit.hero_badge(h, 40.0)
		badge.position = Vector2(10, 8)
		b.add_child(badge)
		var mb := UiKit.mastery_badge(ProgressMeta.mastery_level(h.id), 16.0)
		mb.position = Vector2(36, 34)
		mb.visible = ProgressMeta.mastery_points(h.id) > 0  # 아직 안 해 본 영웅은 메달을 숨긴다
		b.add_child(mb)
		b.text = h.display_name + "\n" + h.role
		grid.add_child(b)
		UiKit.indent_button(b, 56.0)
		hero_buttons.append(b)

	info = UiKit.wrap_label("", 16, UiKit.TEXT)
	info.custom_minimum_size = Vector2(0, 48)
	box.add_child(info)

	var trow := HBoxContainer.new()
	trow.add_theme_constant_override("separation", 8)
	box.add_child(trow)
	trow.add_child(UiKit.label("팀 구성", 18, UiKit.MUTED))
	for t in [["random", "무작위"], ["manual", "직접 구성"]]:
		var b := UiKit.toggle(t[1], Vector2(120, 48))
		b.set_meta("id", t[0])
		b.pressed.connect(_set_team_mode.bind(t[0]))
		trow.add_child(b)
		team_buttons.append(b)
	slot_row = HBoxContainer.new()
	slot_row.add_theme_constant_override("separation", 6)
	trow.add_child(slot_row)
	for i in 6:
		if i == 3:
			slot_row.add_child(UiKit.label(" 대 ", 18, UiKit.MUTED))
		var b := UiKit.toggle("", Vector2(112, 48), 15)
		b.pressed.connect(_select_slot.bind(i))
		slot_row.add_child(b)
		slot_buttons.append(b)

	# 남는 자리: 고른 영웅의 전신 그림과 스킬 목록 (그림이 없으면 스킬 목록만)
	var preview := HBoxContainer.new()
	preview.name = "Preview"
	preview.size_flags_vertical = Control.SIZE_EXPAND_FILL
	preview.add_theme_constant_override("separation", 20)
	box.add_child(preview)
	art_rect = TextureRect.new()
	art_rect.name = "HeroArt"
	art_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	art_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	art_rect.custom_minimum_size = Vector2(160, 0)
	art_rect.size_flags_vertical = Control.SIZE_EXPAND_FILL
	preview.add_child(art_rect)
	preview.custom_minimum_size = Vector2(0, 0)
	preview.clip_contents = true
	preview.resized.connect(func(): art_rect.custom_minimum_size.x = clampf(preview.size.y * 0.8, 100.0, 520.0))
	skills_label = UiKit.wrap_label("", 15, UiKit.MUTED)
	skills_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	skills_label.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	# 스킬 설명이 길어도 아래 줄(난이도·시작)을 밀어내지 않도록, 남는 높이 안에서 스크롤한다.
	var sk_scroll := UiKit.scroll()
	sk_scroll.name = "SkillScroll"
	sk_scroll.custom_minimum_size = Vector2(0, 0)
	sk_scroll.add_child(skills_label)
	preview.add_child(sk_scroll)
	var brow := HBoxContainer.new()
	brow.add_theme_constant_override("separation", 8)
	box.add_child(brow)
	brow.add_child(UiKit.label("AI 난이도", 18, UiKit.MUTED))
	for d in DIFFICULTIES:
		var b := UiKit.toggle(d[1], Vector2(100, 54))
		b.set_meta("id", d[0])
		b.pressed.connect(func(): SaveManager.set_setting("difficulty", d[0]); _refresh())
		brow.add_child(b)
		diff_buttons.append(b)
	kill_title = UiKit.label("  목표 킬", 18, UiKit.MUTED)
	brow.add_child(kill_title)
	kill_stepper = UiKit.kill_stepper()
	brow.add_child(kill_stepper)
	# 짧은 판·보스 레이드는 목표 킬을 고를 수 없으므로 그 자리에 규칙을 보여 준다.
	rule_label = UiKit.wrap_label("", 15, UiKit.ACCENT)
	rule_label.name = "RuleLabel"
	rule_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rule_label.size_flags_stretch_ratio = 6.0
	brow.add_child(rule_label)
	brow.add_child(UiKit.label("  밴", 18, UiKit.MUTED))
	ban_button = UiKit.toggle("", Vector2(96, 54))
	ban_button.name = "BanToggle"
	UiKit.set_icon(ban_button, "icon_ban", 26)
	ban_button.pressed.connect(func(): set_ban_on(not ban_on))
	brow.add_child(ban_button)
	brow.add_child(UiKit.spacer())
	var go := UiKit.button("시작", Vector2(200, 60), 26)
	go.name = "StartButton"
	go.pressed.connect(start_pressed)
	brow.add_child(go)

	var last: String = SaveManager.get_setting("last_hero", "blade_master")
	slots[0] = last if DataRegistry.hero(last) != null else heroes[0].id
	_refresh()
	if GameManager.dev_args.has("ban_demo"):
		# 개발용: 밴 화면 확인. 블루·레드가 한 명씩 금지한 상태로 연다.
		open_ban_phase()
		player_ban("ninja")
		ai_ban()


func select_hero(id: String) -> void:
	slots[0] = id
	_refresh()


func _on_hero(id: String) -> void:
	if bans.has(id):
		return
	if team_mode == "random" or mode == "watch":
		selected_slot = 0
	var idx := slots.find(id)
	if idx >= 0 and idx != selected_slot:
		slots[idx] = slots[selected_slot] if selected_slot != 0 or idx != 0 else ""
	slots[selected_slot] = id
	if team_mode == "manual" and selected_slot < 5:
		for i in range(selected_slot + 1, _used_slots()):
			if slots[i] == "":
				selected_slot = i
				break
	_refresh()


func _used_slots() -> int:
	return 6 if mode != "practice" else 4


func _select_slot(i: int) -> void:
	selected_slot = i
	_refresh()


func _set_mode(m: String) -> void:
	mode = m
	# 1대1 연습에서는 보스 레이드를 할 수 없다 (레이드는 아군 셋이 함께 한다).
	if mode == "practice" and game_type == "raid":
		game_type = "normal"
	selected_slot = 0
	_refresh()


func set_game_type(t: String) -> void:
	game_type = t
	SaveManager.set_setting("game_type", t)
	if game_type == "raid" and mode == "practice":
		mode = "team"
	# 보스 레이드에는 적 칸이 없다.
	if game_type == "raid" and selected_slot >= 3:
		selected_slot = 0
	_refresh()


func set_raid_boss(id: String) -> void:
	raid_boss = id
	SaveManager.set_setting("raid_boss", id)
	_refresh()


func set_raid_level(id: String) -> void:
	raid_level = id
	SaveManager.set_setting("raid_level", id)
	_refresh()


func _set_team_mode(t: String) -> void:
	team_mode = t
	SaveManager.set_setting("team_mode", t)
	selected_slot = 0
	_refresh()


func _visible_slot(i: int) -> bool:
	if game_type == "raid":
		return i < 3
	if mode == "practice":
		return i == 0 or i == 3
	return true


func _refresh() -> void:
	for b in mode_buttons:
		b.button_pressed = b.get_meta("id") == mode
	for b in team_buttons:
		b.button_pressed = b.get_meta("id") == team_mode
	for b in type_buttons:
		b.button_pressed = b.get_meta("id") == game_type
	var fixed_rules := game_type != "normal"
	kill_title.visible = not fixed_rules
	kill_stepper.visible = not fixed_rules
	rule_label.visible = fixed_rules
	rule_label.text = GAME_TYPE_RULES.get(game_type, "")
	raid_row.visible = game_type == "raid"
	for b in raid_boss_buttons:
		b.button_pressed = b.get_meta("id") == raid_boss
	for b in raid_level_buttons:
		b.button_pressed = b.get_meta("id") == raid_level
	if game_type == "raid":
		var bn := "무작위로 고른 보스" if raid_boss == "random" else MatchConfig.raid_boss_name(raid_boss)
		rule_label.text = "%s 을(를) 아군 셋이 쓰러뜨립니다(8레벨·3000골드로 시작). %s" % [bn, RAID_LEVEL_RULES.get(raid_level, "")]
	var shown_slot := selected_slot
	for b in hero_buttons:
		var id: String = b.get_meta("id")
		b.button_pressed = slots[shown_slot] == id
		b.disabled = bans.has(id) or (team_mode == "manual" and slots.has(id) and slots[shown_slot] != id and mode != "watch")
		b.modulate = Color(0.5, 0.5, 0.52) if bans.has(id) else Color.WHITE
	ban_button.button_pressed = ban_on
	ban_button.text = ("끝남" if bans_done else "켬") if ban_on else "끔"
	slot_row.visible = team_mode == "manual"
	for i in 6:
		var b: Button = slot_buttons[i]
		b.visible = _visible_slot(i)
		var h := DataRegistry.hero(slots[i]) if slots[i] != "" else null
		var who := "나" if i == 0 else ("아군" if i < 3 else "적")
		b.text = "%s\n%s" % [who, h.display_name if h != null else "무작위"]
		b.button_pressed = i == selected_slot
	var cur: String = SaveManager.get_setting("difficulty", "normal")
	for b in diff_buttons:
		b.button_pressed = b.get_meta("id") == cur
	var h := DataRegistry.hero(slots[shown_slot]) if slots[shown_slot] != "" else null
	if h == null:
		info.text = "이 칸은 무작위 영웅으로 채웁니다. 영웅을 누르면 이 칸에 넣습니다."
		art_rect.texture = null
		PixelPortrait.over(art_rect, "")
		skills_label.text = ""
	else:
		info.text = "%s · %s · 난이도 %s · 기본 역할 %s\n패시브 %s" % [h.display_name, h.role, "★".repeat(h.difficulty), ROLE_NAMES.get(h.preferred_role, ""), h.passive_description]
		art_rect.texture = Art.texture("heroes", h.id)
		art_rect.visible = art_rect.texture != null
		art_rect.flip_h = Art.is_flipped(h.id)
		PixelPortrait.over(art_rect, h.id)
		skills_label.text = _skill_lines(h)
	if bans_done and not bans.is_empty():
		info.text = "밴이 끝났습니다. 금지된 영웅: %s. 영웅을 고른 뒤 시작을 누르세요.\n" % _ban_names() + info.text


func _ban_names() -> String:
	var names: Array = []
	for id in bans:
		var d := DataRegistry.hero(id)
		names.append(d.display_name if d != null else id)
	return ", ".join(names)


func _skill_lines(h: HeroData) -> String:
	# 보스 레이드는 레이드 줄이 한 줄 더 있으므로, 화면 높이를 아끼려고 영웅 소개 글은 뺀다.
	var lines: Array = [] if game_type == "raid" else [h.lore, ""]
	var keys := ["Q", "W", "E", "R"]
	for i in mini(4, h.skills.size()):
		var sk: SkillData = h.skills[i]
		if sk == null:
			continue
		var d: String = sk.description if sk.get("description") != null else ""
		lines.append("%s  %s%s" % [keys[i], sk.display_name, (" · " + d) if d != "" else ""])
	return "\n".join(lines)


func build_config() -> MatchConfig:
	var size := 1 if mode == "practice" and game_type != "raid" else 3
	var use_bans: PackedStringArray = bans if ban_on and bans_done else PackedStringArray()
	var c := GameManager.default_config(slots[0], size, use_bans)
	if team_mode == "manual":
		var pool: Array = BanPhase.allowed(use_bans)
		for id in slots:
			pool.erase(id)
		pool.shuffle()
		var blue := [slots[0]]
		var red := []
		for i in range(1, size):
			blue.append(slots[i] if slots[i] != "" else pool.pop_back())
		for i in range(3, 3 + size):
			red.append(slots[i] if slots[i] != "" else pool.pop_back())
		c.blue_heroes = PackedStringArray(blue)
		c.red_heroes = PackedStringArray(red)
		c.random_teams = false
	c.mode = mode
	c.autoplay = mode == "watch" or flow_autoplay
	c.raid_level = raid_level
	c.raid_boss = MatchConfig.resolve_raid_boss(raid_boss)
	c.apply_game_type(game_type)
	if kill_target_override > 0:
		c.kill_target = kill_target_override
	return c


## 시작 버튼. 밴 단계가 켜져 있고 아직 안 했으면 밴 단계부터 한다.
## 이어 할 전투가 저장돼 있으면 사라진다고 먼저 묻는다.
func start_pressed() -> void:
	if ban_on and not bans_done and mode != "watch":
		open_ban_phase()
		return
	if SaveManager.has_battle():
		UiKit.confirm(self, "저장해 둔 전투가 있습니다. 새 게임을 시작하면 저장한 전투는 사라집니다.", "새 게임 시작", start)
	else:
		start()


func start() -> void:
	SaveManager.set_setting("last_hero", slots[0])
	GameManager.start_match(build_config())


func on_back() -> void:
	if ban_overlay != null:
		close_ban_phase(false)
		return
	GameManager.go_main()


func set_ban_on(on: bool) -> void:
	ban_on = on
	SaveManager.set_setting("ban_phase", on)
	bans = PackedStringArray()
	bans_done = false
	_refresh()


# ---- 밴 단계 (블루 = 나, 레드 = AI) ----

func open_ban_phase() -> void:
	close_ban_phase(false)
	ban_phase = BanPhase.new()
	ban_overlay = Control.new()
	ban_overlay.name = "BanOverlay"
	ban_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	ban_overlay.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(ban_overlay)
	var box := UiKit.page(ban_overlay, 10)
	UiKit.header(box, "밴 단계", on_back)
	ban_board = BanBoard.new()
	ban_board.ban_confirmed.connect(player_ban)
	box.add_child(ban_board)
	_start_turn()


## 밴 단계를 닫는다. finished 이면 금지한 영웅을 남기고 영웅 고르기로 돌아간다.
func close_ban_phase(finished: bool) -> void:
	if ban_overlay != null:
		ban_overlay.queue_free()
	ban_overlay = null
	ban_board = null
	_ban_close_left = -1.0
	if finished and ban_phase != null:
		bans = PackedStringArray(ban_phase.bans)
		bans_done = true
		# 금지된 영웅을 골라 두었으면 바꾼다: 내 영웅은 고를 수 있는 첫 영웅으로, 직접 구성 칸은 무작위로.
		var allowed := BanPhase.allowed(bans)
		if bans.has(slots[0]):
			for id in allowed:
				if not slots.has(id):
					slots[0] = id
					break
		for i in range(1, 6):
			if bans.has(slots[i]):
				slots[i] = ""
	ban_phase = null
	if is_inside_tree() and info != null:
		_refresh()


func _start_turn() -> void:
	ban_left = BanPhase.TURN_SECONDS
	_ai_wait = BanPhase.AI_DELAY
	_update_ban_board()


func _update_ban_board() -> void:
	if ban_board == null or ban_phase == null:
		return
	var mine := ban_phase.current_team() == Enums.Team.BLUE
	var who := ""
	if ban_phase.done():
		who = "밴이 끝났습니다. 잠시 뒤 영웅 고르기로 돌아갑니다."
	elif mine:
		who = "내 차례입니다. 상대가 쓰지 못하게 할 영웅을 고르고 밴하기를 누르세요. 시간이 지나면 무작위로 금지합니다."
	else:
		who = "상대 팀(AI)이 금지할 영웅을 고르고 있습니다."
	ban_board.show_state(ban_phase.bans, ban_phase.turn, mine and not ban_phase.done(), who)
	ban_board.set_time_left(ban_left if not ban_phase.done() else -1.0)


## 블루(나)의 금지. 내 차례가 아니거나 금지할 수 없는 영웅이면 false.
func player_ban(hero_id: String) -> bool:
	if ban_phase == null or ban_phase.current_team() != Enums.Team.BLUE:
		return false
	if not ban_phase.ban(hero_id):
		return false
	_after_ban()
	return true


## AI(또는 시간이 다 된 차례)의 금지
func ai_ban() -> String:
	if ban_phase == null or ban_phase.done():
		return ""
	var protect: Array = [slots[0]] if ban_phase.current_team() == Enums.Team.BLUE else []
	var id := ban_phase.ai_ban(protect)
	if id != "":
		_after_ban()
	return id


func _after_ban() -> void:
	if ban_phase.done():
		_ban_close_left = 1.0
	_start_turn()


func _process(delta: float) -> void:
	if ban_phase == null or ban_overlay == null:
		return
	if ban_phase.done():
		if _ban_close_left >= 0.0:
			_ban_close_left -= delta
			if _ban_close_left < 0.0:
				close_ban_phase(true)
		return
	if ban_phase.current_team() == Enums.Team.RED:
		_ai_wait -= delta
		if _ai_wait <= 0.0:
			ai_ban()
		return
	ban_left -= delta
	if ban_left <= 0.0:
		ai_ban()
	elif ban_board != null:
		ban_board.set_time_left(ban_left)
