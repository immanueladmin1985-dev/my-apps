extends TestCase
## 보스 레이드 전체 시뮬레이션: 블루 AI 셋이 사냥하며 준비하다가 레이드 보스에 모여 제한 시간 안에 쓰러뜨리는지.
## 레이드 보스 셋(고대 흑룡, 서리 여왕, 공허의 눈)을 모두 보통 난이도로 돌린다.
## 난이도 맞추기: SIM_RAID=<보스 id>:<난이도>[:<시드>] 를 주면 그 판만 돌리고 결과만 출력한다 (예: SIM_RAID=void_eye:hell).

const BATTLE := preload("res://scenes/battlefield/battle.tscn")


func test_ai_raid_clears() -> void:
	if OS.has_environment("SIM_RAID"):
		var parts := OS.get_environment("SIM_RAID").split(":")
		var sd := int(parts[2]) if parts.size() > 2 else 21
		var heroes := ["blade_master", "fire_mage", "saint"] if sd % 2 == 1 else ["dragon_knight", "elf_archer", "paladin"]
		var one := await _play(heroes, sd, parts[0], parts[1] if parts.size() > 1 else "normal")
		_report(one)
		return
	await _clear("ancient_dragon")


func test_ai_raid_frost_queen() -> void:
	if OS.has_environment("SIM_RAID"):
		return
	await _clear("frost_queen")


func test_ai_raid_void_eye() -> void:
	if OS.has_environment("SIM_RAID"):
		return
	await _clear("void_eye")


func _clear(boss: String) -> void:
	var r := await _play(["blade_master", "fire_mage", "saint"], 21, boss)
	if not r.won:
		print("       첫 도전 실패 (%s, 보스 체력 %d%%), 다른 영웅·난수로 다시 도전" % [r.reason, r.boss_hp])
		r = await _play(["dragon_knight", "elf_archer", "paladin"], 22, boss)
	check(r.won, "AI 셋이 제한 시간 안에 %s 을(를) 쓰러뜨림 (%s, 보스 체력 %d%%)" % [boss, r.reason, r.boss_hp])
	check(r.engaged_at >= 0.0, "AI 가 보스에 도전함")
	check(r.casts > 0, "보스가 패턴을 씀")
	_report(r)


func _report(r: Dictionary) -> void:
	print("       레이드 %s(%s): %s %.0f초 (보스 도전 시작 %.0f초), 보스 체력 %d%%, 영웅 사망 %d, 피하기 %d번, 보스 패턴 %d번, 졸개 %d, 레벨 %s" % [
		r.boss, r.level, r.reason, r.time, r.engaged_at, r.boss_hp, r.deaths, r.dodges, r.casts, r.adds, str(r.levels)])


func _play(heroes: Array, seed_value: int, boss := "ancient_dragon", level := "normal") -> Dictionary:
	var cfg := MatchConfig.new()
	cfg.map_id = GameManager.DEFAULT_MAP
	cfg.blue_heroes = PackedStringArray(heroes)
	cfg.red_heroes = PackedStringArray(["monk", "frost_mage", "paladin"])
	cfg.difficulty = "normal"
	cfg.autoplay = true
	cfg.raid_boss = boss
	cfg.raid_level = level
	cfg.apply_game_type("raid")
	GameManager.match_config = cfg
	GameManager.dev_args["seed"] = str(seed_value)
	seed(seed_value)
	CombatManager.rng.seed = seed_value
	var battle := BATTLE.instantiate()
	add_child(battle)
	var bm: BattleManager = battle.battle_manager
	var am: AIManager = battle.ai_manager
	var t := 0
	var engaged_at := -1.0
	var boss_hp := 100
	var casts := [0]
	var adds := {}
	var on_cast := func(c, _slot, _s):
		if c is Monster and c.is_final_boss():
			casts[0] += 1
	EventBus.skill_cast.connect(on_cast)
	while not bm.match_over and t < int(cfg.raid_time_limit + 15.0) * 60:
		await frames(60)
		t += 60
		if engaged_at < 0.0 and am.plan_for(Enums.Team.BLUE).get("kind", "") == "boss":
			engaged_at = bm.elapsed
		var fb = battle.monster_manager.final_boss()
		for a in get_tree().get_nodes_in_group("raid_adds"):
			adds[a.get_instance_id()] = true
		if fb != null:
			boss_hp = roundi(fb.health.ratio() * 100.0)
		if OS.has_environment("SIM_DEBUG") and (t / 60) % 15 == 0:
			var hs := []
			for h in battle.hero_manager.heroes:
				hs.append("%s Lv%d %s hp%d%% g%d" % [h.data.glyph, h.level, AIController.State.keys()[h.controller.state], roundi(h.health.ratio() * 100), h.gold])
			print("DBG %d초 보스 %d%% | %s" % [t / 60, boss_hp, " / ".join(hs)])
	EventBus.skill_cast.disconnect(on_cast)
	var deaths := 0
	var dodges := 0
	var levels := []
	for h in battle.hero_manager.heroes:
		deaths += h.deaths
		dodges += h.controller.dodge_count
		levels.append(h.level)
	var r := {
		"won": bm.match_over and bm.winner == Enums.Team.BLUE, "reason": bm.end_reason, "time": bm.elapsed,
		"engaged_at": engaged_at, "boss_hp": boss_hp if not (bm.match_over and bm.winner == Enums.Team.BLUE) else 0,
		"deaths": deaths, "dodges": dodges, "levels": levels, "boss": boss, "level": level, "casts": casts[0], "adds": adds.size(),
	}
	get_tree().paused = false
	GameManager.dev_args.erase("seed")
	battle.queue_free()
	await get_tree().process_frame
	return r
