extends TestCase
## 보스 레이드 난이도(보통·어려움·지옥)와 새 레이드 보스(서리 여왕, 공허의 눈): 배율, 보스 고르기, 패턴, 졸개·거울, 로비, 업적

const MONSTER_SCENE := preload("res://scenes/monsters/monster.tscn")
const BATTLE := preload("res://scenes/battlefield/battle.tscn")
const NEW_GAME := preload("res://scenes/selection/new_game.tscn")
const RESULTS := preload("res://scenes/results/results.tscn")

var _saved_path := ""
var _battle: Node = null


func before_each() -> void:
	super.before_each()
	_saved_path = SaveManager.save_path
	SaveManager.save_path = "user://test_raid2.json"
	SaveManager.load_data()
	ProgressMeta.reset()


func after_each() -> void:
	if _battle != null and is_instance_valid(_battle):
		_battle.queue_free()
		_battle = null
	get_tree().paused = false
	Net.leave()
	Net.role = Net.Role.OFFLINE
	Net.game_type = "normal"
	Net.raid_level = "normal"
	Net.raid_boss = "ancient_dragon"
	GameManager.match_config = null
	if FileAccess.file_exists(SaveManager.save_path):
		DirAccess.remove_absolute(SaveManager.save_path)
	SaveManager.save_path = _saved_path
	SaveManager.load_data()
	await super.after_each()


func _monster(id: String, pos: Vector2) -> Monster:
	var m: Monster = MONSTER_SCENE.instantiate()
	world.add_child(m)
	m.setup(DataRegistry.monster(id), pos)
	return m


func _raid_config(boss: String, level: String) -> MatchConfig:
	var c := MatchConfig.new()
	c.map_id = GameManager.DEFAULT_MAP
	c.blue_heroes = PackedStringArray(["blade_master", "saint", "elf_archer"])
	c.autoplay = true
	c.raid_boss = boss
	c.raid_level = level
	c.apply_game_type("raid")
	return c


# ---- 난이도 ----

func test_difficulty_multipliers() -> void:
	var n := _raid_config("ancient_dragon", "normal")
	near(n.raid_boss_hp_scale, 2.2, 0.001, "보통 체력 2.2배")
	near(n.raid_damage_scale, 1.0, 0.001, "보통 피해 그대로")
	near(n.raid_time_limit, 600.0, 0.01, "보통 10분")
	var h := _raid_config("ancient_dragon", "hard")
	near(h.raid_boss_hp_scale, 3.0, 0.001, "어려움 체력 3배")
	near(h.raid_damage_scale, 1.35, 0.001, "어려움 피해 1.35배")
	var x := _raid_config("frost_queen", "hell")
	near(x.raid_boss_hp_scale, 5.5, 0.001, "지옥 체력 5.5배")
	near(x.raid_damage_scale, 1.9, 0.001, "지옥 피해 1.9배")
	check(x.raid_enrage_bonus > 0.0, "지옥은 더 일찍 분노")
	near(x.raid_time_limit, 720.0, 0.01, "지옥 12분")
	x.set_raid("normal", "void_eye")
	near(x.raid_boss_hp_scale, 2.2, 0.001, "난이도를 바꾸면 규칙도 바뀜")
	eq(x.raid_boss, "void_eye", "보스 바꾸기")
	for i in 10:
		check(MatchConfig.RAID_BOSSES.has(MatchConfig.resolve_raid_boss("random")), "무작위는 레이드 보스 중 하나")
	var normal := MatchConfig.new()
	normal.apply_game_type("normal")
	near(normal.raid_damage_scale, 1.0, 0.001, "일반 경기는 배율 없음")


func test_damage_mult_and_enrage_bonus() -> void:
	var boss := _monster("frost_queen", Vector2(600, 500))
	var h := spawn_dummy(Enums.Team.BLUE, Vector2(700, 500), {"max_hp": 99999.0, "armor": 0.0, "magic_resist": 0.0})
	CombatManager.apply_damage(h, DamageInfo.new(boss, 100.0, Enums.DamageType.TRUE))
	near(h.health.hp, 99999.0 - 100.0, 0.5, "배율 1이면 그대로")
	boss.damage_mult = 1.7
	CombatManager.apply_damage(h, DamageInfo.new(boss, 100.0, Enums.DamageType.TRUE))
	near(h.health.hp, 99999.0 - 270.0, 0.5, "피해 배율 1.7")
	# 지옥: 분노 비율 0.4 + 0.15 → 55% 아래에서 분노
	boss.enrage_bonus = 0.15
	boss.threat[h] = 1.0
	CombatManager.apply_damage(boss, DamageInfo.new(h, boss.health.max_hp() * 0.5, Enums.DamageType.TRUE))
	boss._check_enrage()
	eq(boss.phase, 1, "체력 50% 에서 분노 (지옥은 더 일찍)")
	await frames(120)
	check(RaidAddsEffect.alive_of(boss, "ice_shard").size() == 4, "분노하면 얼음 파편 넷을 부름 (%d)" % RaidAddsEffect.alive_of(boss, "ice_shard").size())


# ---- 보스 고르기 ----

func test_boss_choice_spawns_right_boss() -> void:
	for id in ["frost_queen", "void_eye"]:
		GameManager.match_config = _raid_config(id, "hard")
		_battle = BATTLE.instantiate()
		add_child(_battle)
		await frames(2)
		var mm: MonsterManager = _battle.monster_manager
		for camp in mm.camps:
			if camp.data.is_final_boss and not camp.alive:
				mm.spawn_camp(camp)
		var boss = mm.final_boss()
		check(boss != null, "%s 레이드 보스가 나옴" % id)
		if boss != null:
			eq(boss.data.id, id, "고른 보스")
			near(boss.health.max_hp(), DataRegistry.monster(id).base_stats.max_hp * 3.0, 1.0, "어려움 체력 3배")
			near(boss.damage_mult, 1.35, 0.001, "어려움 피해 배율")
			check(boss.global_position.distance_to(_battle.map.size * 0.5) < 80.0, "맵 가운데")
			await frames(2)
			check(_battle.hud.boss_label.text.begins_with(boss.display_name), "보스 막대 이름 (%s)" % _battle.hud.boss_label.text)
			check(_battle.hud.score_label.text.contains("어려움"), "남은 시간 옆에 난이도 (%s)" % _battle.hud.score_label.text)
		var map_camp: CampData = null
		for c: CampData in _battle.map.camps:
			if c.is_final_boss:
				map_camp = c
		eq(map_camp.monsters[0], "ancient_dragon", "맵 자료는 그대로")
		_battle.queue_free()
		_battle = null
		await frames(2)


func test_new_game_raid_rows() -> void:
	var ng: Control = NEW_GAME.instantiate()
	add_child(ng)
	await frames(1)
	ng.set_game_type("normal")
	check(not ng.raid_row.visible, "일반이면 레이드 줄을 숨김")
	ng.set_game_type("raid")
	check(ng.raid_row.visible, "보스 레이드면 레이드 줄을 보임")
	check(ng.find_child("RaidBoss_frost_queen", true, false) != null and ng.find_child("RaidBoss_random", true, false) != null, "보스 고르기 버튼")
	check(ng.find_child("RaidLevel_hell", true, false) != null, "난이도 버튼")
	(ng.find_child("RaidBoss_void_eye", true, false) as Button).pressed.emit()
	(ng.find_child("RaidLevel_hell", true, false) as Button).pressed.emit()
	var c: MatchConfig = ng.build_config()
	eq(c.raid_boss, "void_eye", "고른 보스가 설정에 들어감")
	eq(c.raid_level, "hell", "고른 난이도")
	near(c.raid_time_limit, 720.0, 0.01, "지옥 12분")
	eq(SaveManager.get_setting("raid_level", ""), "hell", "난이도를 저장")
	check(ng.rule_label.text.contains("공허의 눈") and ng.rule_label.text.contains("지옥"), "규칙 설명 (%s)" % ng.rule_label.text)
	ng.set_raid_boss("random")
	check(MatchConfig.RAID_BOSSES.has(ng.build_config().raid_boss), "무작위는 시작할 때 정함")
	ng.set_raid_level("normal")
	ng.set_raid_boss("ancient_dragon")
	ng.set_game_type("normal")
	ng.queue_free()


# ---- 서리 여왕 ----

func test_frost_queen_patterns() -> void:
	var q := _monster("frost_queen", Vector2(800, 600))
	var near_h := spawn_dummy(Enums.Team.BLUE, Vector2(900, 600), {"max_hp": 99999.0})
	var far_h := spawn_dummy(Enums.Team.BLUE, Vector2(800, 1000), {"max_hp": 99999.0})
	# 얼음 감옥: 영웅마다 발밑
	eq(q.skill_caster.cast(0, CastAim.at_unit(near_h)), Enums.CastResult.OK, "얼음 감옥")
	await frames(90)
	check(near_h.health.hp < 99999.0 and far_h.health.hp < 99999.0, "두 영웅 모두 맞음")
	check(near_h.status.has("freeze"), "얼어붙음")
	near_h.health.reset_full()
	far_h.health.reset_full()
	await frames(100)
	# 서리 광선: 안쪽(190 안)은 안전, 바깥은 광선이 지나가며 맞음
	q.cast_lock_left = 0.0
	eq(q.skill_caster.cast(1, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "서리 광선")
	var zone: SectorZone = null
	for z in get_tree().get_nodes_in_group("telegraphs"):
		if z is SectorZone:
			zone = z
	check(zone != null, "광선 예고")
	if zone != null:
		check(zone.threatens(far_h), "바깥 영웅은 위험")
		check(not zone.threatens(near_h), "여왕 가까이(안쪽 원)는 안전")
		check(zone.escape_dir(far_h).dot((q.global_position - far_h.global_position).normalized()) > 0.9, "피하는 방향은 여왕 쪽")
	await frames(60 * 6)
	near(near_h.health.hp, 99999.0, 0.5, "안쪽 영웅은 광선에 맞지 않음")
	check(far_h.health.hp < 99999.0, "바깥 영웅은 광선에 맞음")
	# 눈보라: 넓은 원
	far_h.health.reset_full()
	q.cast_lock_left = 0.0
	eq(q.skill_caster.cast(3), Enums.CastResult.OK, "눈보라")
	await frames(60 * 3)
	check(near_h.health.hp < 99999.0, "원 안의 영웅은 맞음")
	check(far_h.health.hp < 99999.0, "400 떨어진 영웅도 눈보라 원(470) 안이라 맞음")
	var out_h := spawn_dummy(Enums.Team.BLUE, Vector2(800, 1200), {"max_hp": 99999.0})
	q.cast_lock_left = 0.0
	q.skill_caster.cooldowns[3] = 0.0
	eq(q.skill_caster.cast(3), Enums.CastResult.OK, "눈보라 다시")
	await frames(60 * 3)
	near(out_h.health.hp, 99999.0, 0.5, "원 밖(600)은 안전")


func test_frost_shards_shield_queen() -> void:
	var q := _monster("frost_queen", Vector2(800, 600))
	var h := spawn_dummy(Enums.Team.BLUE, Vector2(1400, 600), {"max_hp": 99999.0})
	eq(q.skill_caster.cast(2), Enums.CastResult.OK, "빙결 파편")
	await frames(30)
	eq(RaidAddsEffect.alive_of(q, "ice_shard").size(), 0, "예고 중에는 아직 없음")
	check(not q.is_shielded(), "보호막 없음")
	await frames(90)
	var shards := RaidAddsEffect.alive_of(q, "ice_shard")
	eq(shards.size(), 3, "파편 셋")
	check(q.is_shielded(), "파편이 있으면 얼음 보호막")
	var before := q.health.hp
	CombatManager.apply_damage(q, DamageInfo.new(h, 1000.0, Enums.DamageType.TRUE))
	near(before - q.health.hp, 500.0, 0.5, "보호막: 피해 절반으로 줄임")
	for s in shards:
		CombatManager.apply_damage(s, DamageInfo.new(h, 99999.0, Enums.DamageType.TRUE))
	check(not q.is_shielded(), "파편을 모두 부수면 보호막 없음")
	before = q.health.hp
	CombatManager.apply_damage(q, DamageInfo.new(h, 1000.0, Enums.DamageType.TRUE))
	near(before - q.health.hp, 1000.0, 0.5, "보호막이 없으면 다 받음")
	# 여왕이 쓰러지면 남은 파편도 사라진다
	q.skill_caster.cooldowns[2] = 0.0
	q.cast_lock_left = 0.0
	q.skill_caster.cast(2)
	await frames(110)
	check(RaidAddsEffect.alive_of(q, "ice_shard").size() > 0, "다시 부름")
	var am := AIManager.new()
	check(am.shield_add_for(q, Enums.Team.BLUE) == null, "영웅 관리자가 없으면 null")
	am.free()
	q.die(h)
	await frames(10)
	var left := 0
	for m in get_tree().get_nodes_in_group("raid_adds"):
		if is_instance_valid(m) and not m.is_dead:
			left += 1
	eq(left, 0, "주인이 쓰러지면 파편도 사라짐")


# ---- 공허의 눈 ----

func test_void_eye_patterns() -> void:
	var e := _monster("void_eye", Vector2(800, 600))
	var front := spawn_dummy(Enums.Team.BLUE, Vector2(1300, 600), {"max_hp": 99999.0})
	var back := spawn_dummy(Enums.Team.BLUE, Vector2(400, 600), {"max_hp": 99999.0})
	var side := spawn_dummy(Enums.Team.BLUE, Vector2(1100, 900), {"max_hp": 99999.0})
	# 세 갈래 광선 (가운데 갈래가 front)
	eq(e.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "공허 광선")
	var lines := get_tree().get_nodes_in_group("telegraphs").filter(func(z): return z is LineZone)
	eq(lines.size(), 3, "광선 세 갈래")
	await frames(80)
	check(front.health.hp < 99999.0, "가운데 갈래에 맞음")
	near(back.health.hp, 99999.0, 0.5, "뒤쪽은 안전")
	front.health.reset_full()
	await frames(80)
	# 응시: 앞쪽 부채꼴, 뒤쪽은 안전
	e.cast_lock_left = 0.0
	eq(e.skill_caster.cast(2, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "응시")
	await frames(110)
	check(front.status.has("stun"), "눈과 마주친 영웅은 기절")
	check(not back.status.has("stun"), "눈 뒤는 안전")
	# 흡입: 끌어당긴 뒤 가까이 터짐
	await frames(120)
	e.cast_lock_left = 0.0
	var d0 := side.global_position.distance_to(e.global_position)
	eq(e.skill_caster.cast(1), Enums.CastResult.OK, "공허 흡입")
	await frames(60 * 3)
	check(side.global_position.distance_to(e.global_position) < d0 - 150.0, "눈 쪽으로 끌려옴 (%.0f → %.0f)" % [d0, side.global_position.distance_to(e.global_position)])
	# 공허 낙하: 분노 뒤에만
	eq(e.data.skill_min_phase[3], 1, "공허 낙하는 분노 뒤")
	e.cast_lock_left = 0.0
	eq(e.skill_caster.cast(3), Enums.CastResult.OK, "공허 낙하 시전 가능")
	await frames(80)


func test_void_eye_mirrors_share_hp() -> void:
	var e := _monster("void_eye", Vector2(800, 600))
	var h := spawn_dummy(Enums.Team.BLUE, Vector2(900, 600), {"max_hp": 99999.0})
	e.threat[h] = 1.0
	CombatManager.apply_damage(e, DamageInfo.new(h, e.health.max_hp() * 0.55, Enums.DamageType.TRUE))
	e._check_enrage()
	eq(e.phase, 1, "절반 아래에서 분노")
	await frames(100)
	var mirrors := RaidAddsEffect.alive_of(e, "void_mirror")
	eq(mirrors.size(), 2, "거울 눈 둘")
	if mirrors.size() == 2:
		var m: Monster = mirrors[0]
		var before := e.health.hp
		CombatManager.apply_damage(m, DamageInfo.new(h, 500.0, Enums.DamageType.TRUE))
		near(before - e.health.hp, 500.0, 0.5, "거울을 때리면 본체 체력이 줄어듦")
		await frames(2)
		near(m.health.ratio(), e.health.ratio(), 0.01, "거울 체력 막대는 본체와 같음")
		check(not m.is_dead, "거울은 따로 쓰러지지 않음")
	CombatManager.apply_damage(e, DamageInfo.new(h, e.health.max_hp(), Enums.DamageType.TRUE))
	await frames(5)
	check(RaidAddsEffect.alive_of(e, "void_mirror").is_empty(), "본체가 쓰러지면 거울도 사라짐")


func test_all_new_patterns_cast_without_errors() -> void:
	for id in ["frost_queen", "void_eye", "ice_shard", "void_mirror"]:
		var m := _monster(id, Vector2(800, 600))
		var h := spawn_dummy(Enums.Team.BLUE, Vector2(1000, 650), {"max_hp": 99999.0})
		for slot in 4:
			var s := m.skill_caster.get_skill(slot)
			if s == null:
				continue
			m.cast_lock_left = 0.0
			eq(m.skill_caster.cast(slot, CastAim.at_unit(h) if s.target_mode == Enums.TargetMode.UNIT else CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "%s 패턴 %s" % [id, s.display_name])
			await frames(30)
		if m.data.enrage_skill != null:
			m.cast_phase_skill(m.data.enrage_skill)
		await frames(60 * 6)
		m.die(h)
		h.queue_free()
		await frames(30)


# ---- 결과·업적·와이파이 ----

func test_results_and_achievements() -> void:
	GameManager.match_config = _raid_config("frost_queen", "hell")
	_battle = BATTLE.instantiate()
	add_child(_battle)
	await frames(2)
	var bm: BattleManager = _battle.battle_manager
	bm.finish(Enums.Team.BLUE, "raid")
	var s := bm.summary()
	eq(s.raid_level, "hell", "요약에 난이도")
	eq(s.raid_boss, "frost_queen", "요약에 보스")
	var me := {"id": "blade_master", "team": Enums.Team.BLUE, "is_player": true, "kills": 0, "deaths": 0, "assists": 0}
	var got := ProgressMeta.check_achievements(s, me, true)
	check(got.has("raid_hard") and got.has("raid_hell"), "어려움·지옥 레이드 업적 (%s)" % str(got))
	s.raid_level = "normal"
	ProgressMeta.reset()
	got = ProgressMeta.check_achievements(s, me, true)
	check(not got.has("raid_hard") and not got.has("raid_hell"), "보통은 레이드 업적 없음")
	GameManager.last_summary = bm.summary()
	var r: Control = RESULTS.instantiate()
	add_child(r)
	await frames(1)
	var found := false
	for l in r.find_children("*", "Label", true, false):
		if l.text.contains("서리 여왕") and l.text.contains("지옥"):
			found = true
	check(found, "결과 화면에 보스와 난이도")
	r.queue_free()


func test_lan_raid_choice() -> void:
	Net.role = Net.Role.HOST
	Net.slots = {0: {"peer": 1, "name": "방장", "hero": "blade_master"}}
	Net.set_game_type("raid")
	Net.set_raid_level("hell")
	Net.set_raid_boss("void_eye")
	var ex := Net._extras()
	eq(ex.rl, "hell", "로비 상태에 난이도")
	eq(ex.rb, "void_eye", "로비 상태에 보스")
	var cfg := Net.build_start_cfg()
	eq(cfg.raid_level, "hell", "시작 설정에 난이도")
	eq(cfg.raid_boss, "void_eye", "시작 설정에 보스")
	Net.set_raid_boss("random")
	check(MatchConfig.RAID_BOSSES.has(Net.build_start_cfg().raid_boss), "무작위는 방장이 정해 보냄")
	# 참가자: 받은 로비 상태
	Net.role = Net.Role.CLIENT
	Net.set_raid_level("normal")
	eq(Net.raid_level, "hell", "참가자는 바꿀 수 없음")
	Net._lobby_state(Net._slots_to_array(), "방", {"gt": "raid", "rl": "hard", "rb": "frost_queen"})
	eq(Net.raid_level, "hard", "참가자가 난이도를 받음")
	eq(Net.raid_boss, "frost_queen", "참가자가 보스를 받음")
	Net.role = Net.Role.OFFLINE
	SaveManager.set_setting("lan_raid_level", "normal")
	SaveManager.set_setting("lan_raid_boss", "ancient_dragon")
	SaveManager.set_setting("lan_game_type", "normal")
