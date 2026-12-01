extends Control
## 결과 화면: 승패, 사유, 경기 시간, 영웅별 레벨·킬/데스/도움·골드·준 피해·아이템, MVP.

const REASONS := {"kills": "목표 킬 달성", "boss": "최종 보스 처치", "raid": "레이드 보스 처치", "timeout": "제한 시간 초과", "wiped": "모두 쓰러짐"}


func _ready() -> void:
	var s: Dictionary = GameManager.last_summary
	var box := UiKit.page(self, 10)
	if s.is_empty():
		box.add_child(UiKit.label("결과가 없습니다.", 24))
		var b := UiKit.button("메인 메뉴", Vector2(200, 60))
		b.pressed.connect(on_back)
		box.add_child(b)
		return
	var me = null
	for h in s.heroes:
		if h.is_player:
			me = h
	var my_team: int = me.team if me != null else Enums.Team.BLUE
	var won: bool = s.winner == my_team
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 24)
	box.add_child(top)
	# AI 끼리 관전이나 와이파이 대전 관전(내 영웅이 없음)은 이긴 팀을 보여 준다.
	var watching: bool = s.mode == "watch" or me == null
	var raid: bool = s.get("game_type", "normal") == "raid"
	var title := ("승리!" if won else "패배") if not watching else "%s 팀 승리" % Enums.team_name(s.winner)
	var t := int(s.time)
	var detail := "%s 팀 %s · 블루 %d : %d 레드 · %02d:%02d" % [Enums.team_name(s.winner), REASONS.get(s.reason, ""), s.blue_kills, s.red_kills, t / 60, t % 60]
	if raid:
		won = s.winner == Enums.Team.BLUE
		title = "레이드 성공!" if won else "레이드 실패"
		detail = ("클리어 시간 %02d:%02d" % [t / 60, t % 60]) if won else ("%s · %02d:%02d 동안 버텼습니다" % [REASONS.get(s.reason, ""), t / 60, t % 60])
		var rinfo := "%s · 난이도 %s" % [MatchConfig.raid_boss_name(str(s.get("raid_boss", "ancient_dragon"))), MatchConfig.RAID_LEVEL_NAMES.get(str(s.get("raid_level", "normal")), "보통")]
		detail += "  ·  " + rinfo
	elif s.get("game_type", "normal") == "quick":
		detail += " · 짧은 판"
	top.add_child(UiKit.label(title, 52, UiKit.GOOD if won or (watching and not raid) else UiKit.BAD))
	top.add_child(UiKit.label(detail, 20, UiKit.MUTED))
	var teams := [my_team, Enums.Team.BLUE + Enums.Team.RED - my_team]
	if raid:
		teams = [Enums.Team.BLUE]
	_progress_row(box)
	for team in teams:
		var p := UiKit.panel()
		box.add_child(p)
		var grid := GridContainer.new()
		grid.columns = 7
		grid.add_theme_constant_override("h_separation", 22)
		grid.add_theme_constant_override("v_separation", 4)
		p.add_child(grid)
		var tc := Enums.team_color(team)
		for head in ["%s 팀" % Enums.team_name(team), "레벨", "킬/데스/도움", "골드", "준 피해" if raid else "영웅 피해", "아이템", ""]:
			grid.add_child(UiKit.label(head, 15, tc if head.ends_with("팀") else UiKit.MUTED))
		for h in s.heroes:
			if h.team != team:
				continue
			var hd := DataRegistry.hero(h.id)
			var name_row := HBoxContainer.new()
			name_row.add_theme_constant_override("separation", 8)
			name_row.add_child(UiKit.hero_badge(hd, 34.0))
			name_row.add_child(UiKit.label(h.name + (" (나)" if h.is_player else ""), 18, UiKit.ACCENT if h.is_player else UiKit.TEXT))
			grid.add_child(name_row)
			grid.add_child(UiKit.label(str(h.level), 18))
			grid.add_child(UiKit.label("%d / %d / %d" % [h.kills, h.deaths, h.assists], 18))
			grid.add_child(UiKit.label(str(h.gold), 18))
			grid.add_child(UiKit.label(str(h.get("damage_total", 0) if raid else h.damage), 18))
			var items := HBoxContainer.new()
			items.add_theme_constant_override("separation", 3)
			for iid in h.items:
				var it := ItemManager.get_item(iid)
				if it != null:
					var tile := ItemTile.new()
					tile.custom_minimum_size = Vector2(34, 34)
					tile.disabled = true
					tile.set_item(it)
					items.add_child(tile)
			grid.add_child(items)
			if h.id == s.mvp and Art.ui("icon_mvp") != null:
				var mvp := HBoxContainer.new()
				mvp.add_child(UiKit.icon("icon_mvp", 26.0))
				mvp.add_child(UiKit.label("MVP", 18, UiKit.ACCENT))
				grid.add_child(mvp)
			else:
				grid.add_child(UiKit.label("MVP" if h.id == s.mvp else "", 18, UiKit.ACCENT))
	box.add_child(UiKit.spacer(false))
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_END
	row.add_theme_constant_override("separation", 12)
	box.add_child(row)
	var lan: bool = GameManager.match_config != null and GameManager.match_config.mode == "lan"
	var again := UiKit.button("로비로" if lan else "다시 하기", Vector2(200, 62), 22)
	again.pressed.connect(replay)
	row.add_child(again)
	var change := UiKit.button("영웅 바꾸기", Vector2(200, 62), 22)
	change.pressed.connect(func(): GameManager.goto(GameManager.NEW_GAME_SCENE))
	if not lan:
		row.add_child(change)
	var home := UiKit.button("메인 메뉴", Vector2(200, 62), 22)
	home.pressed.connect(on_back)
	row.add_child(home)
	AudioManager.play("victory" if won else "defeat")


## 숙련도·오늘의 도전 과제 한 줄, 새 업적은 화면 위 알림으로 (관전·자동 진행 경기는 없음)
func _progress_row(box: VBoxContainer) -> void:
	var pr: Dictionary = GameManager.last_progress
	if pr.is_empty():
		return
	var row := HBoxContainer.new()
	row.name = "ProgressRow"
	row.add_theme_constant_override("separation", 12)
	box.add_child(row)
	var lv := int(pr.get("level_after", 1))
	row.add_child(UiKit.mastery_badge(lv, 30.0))
	var hd := DataRegistry.hero(str(pr.get("hero", "")))
	row.add_child(UiKit.label("숙련도 +%d" % int(pr.get("gain", 0)), 20, UiKit.ACCENT))
	var lv_text := "%s %d단계" % [hd.display_name if hd != null else "", lv]
	if lv > int(pr.get("level_before", lv)):
		lv_text = "%s 숙련도가 %d단계로 올랐습니다!" % [hd.display_name if hd != null else "", lv]
	row.add_child(UiKit.label(lv_text, 18, ProgressMeta.tier_color(lv)))
	var done: Array = pr.get("challenges", [])
	if not done.is_empty():
		var names := PackedStringArray()
		for c in done:
			names.append(str(c.text).trim_suffix("."))
		var cl := UiKit.label("· 도전 과제 완료: %s (별 +%d)" % [", ".join(names), int(pr.get("stars", 0))], 17, UiKit.GOOD)
		cl.clip_text = true
		cl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		cl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		row.add_child(cl)
	var n := 0
	for id in pr.get("achievements", []):
		var a := ProgressMeta.achievement(str(id))
		if not a.is_empty():
			UiKit.toast(self, "업적 달성: %s" % a.name, n, UiKit.ACCENT, 0.6 + n * 0.5)
			n += 1


## 같은 설정으로 다시 한다 (무작위 팀은 새로 섞는다).
func replay() -> void:
	if GameManager.match_config != null and GameManager.match_config.mode == "lan":
		GameManager.goto(GameManager.LAN_SCENE)
		return
	GameManager.restart_match()


func on_back() -> void:
	Net.leave()
	GameManager.go_main()
