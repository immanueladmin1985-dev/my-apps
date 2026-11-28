extends TestCase
## 새 영웅: 음유시인(박자·노래 오라·침묵·앙코르)과 거신(성장·피해 미루기·땅 가르기·도약)


func _hero(id: String, pos: Vector2, team := Enums.Team.BLUE, rank := 1) -> Hero:
	var h := spawn_hero(id, team, pos)
	h.skill_caster.setup(h.data.skills, rank)
	h.mana.mp = h.mana.max_mp()
	return h


## 박자 판정이 원하는 상태가 될 때까지 기다린다.
func _wait_beat(h, want_on: bool) -> void:
	for i in 120:
		var off := absf(Beat.offset(h))
		if (want_on and off < 0.06) or (not want_on and off > 0.35):
			return
		await frames(1)


func test_beat_perfect_bonus() -> void:
	var b := _hero("bard", Vector2(400, 400))
	check(Beat.has_beat(b), "음유시인은 박자가 있음")
	var e := spawn_dummy(Enums.Team.RED, Vector2(650, 400), {"max_hp": 50000.0, "magic_resist": 0.0})
	await _wait_beat(b, false)
	var hp0 := e.health.hp
	eq(b.skill_caster.cast(2, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "불협화음 (박자 밖)")
	check(not b.skill_caster.last_perfect, "박자 밖")
	var off_dmg := hp0 - e.health.hp
	var off_left: float = e.status.active["silence"].remaining
	check(off_dmg > 0.0, "부채꼴 피해")
	e.status.clear_all()
	b.skill_caster.cooldowns[2] = 0.0
	b.mana.mp = b.mana.max_mp()
	await _wait_beat(b, true)
	hp0 = e.health.hp
	eq(b.skill_caster.cast(2, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "불협화음 (박자에 맞춰)")
	check(b.skill_caster.last_perfect, "완벽한 박자")
	var on_dmg := hp0 - e.health.hp
	near(on_dmg, off_dmg * 1.4, 1.0, "완벽한 박자면 피해 +40%% (%.0f / %.0f)" % [on_dmg, off_dmg])
	check(e.status.active["silence"].remaining > off_left * 1.3, "침묵 시간도 늘어남")


func test_song_switch_auras() -> void:
	var b := _hero("bard", Vector2(400, 900))
	var near_ally := spawn_dummy(Enums.Team.BLUE, Vector2(700, 900), {"max_hp": 5000.0, "attack_speed": 1.0})
	var far_ally := spawn_dummy(Enums.Team.BLUE, Vector2(1300, 900), {"max_hp": 5000.0})
	await _wait_beat(b, false)
	eq(b.skill_caster.cast(1, CastAim.new()), Enums.CastResult.OK, "노래 바꾸기")
	check(b.status.has("song_march"), "처음은 행진곡")
	await frames(3)
	check(near_ally.status.has("song_march_buff"), "가까운 아군은 행진곡 효과")
	check(not far_ally.status.has("song_march_buff"), "먼 아군은 받지 않음")
	near(near_ally.status.speed_multiplier(), 1.12, 0.01, "이동 속도 +12%")
	# 진혼곡: 행진곡은 사라지고 회복
	b.skill_caster.cooldowns[1] = 0.0
	await _wait_beat(b, false)
	b.skill_caster.cast(1, CastAim.new())
	check(b.status.has("song_requiem") and not b.status.has("song_march"), "노래는 하나만")
	near_ally.health.hp = 1000.0
	await frames(70)
	check(near_ally.health.hp > 1004.0, "진혼곡으로 체력 회복 (%.1f)" % near_ally.health.hp)
	# 전쟁가: 공격 속도
	b.skill_caster.cooldowns[1] = 0.0
	await _wait_beat(b, false)
	b.skill_caster.cast(1, CastAim.new())
	await frames(3)
	check(b.status.has("song_war"), "전쟁가")
	near(near_ally.stats.get_stat("attack_speed"), 1.12, 0.01, "공격 속도 +12%")
	eq(SongEffect.current_status(b).display_name, "전쟁가", "이름 표시용 노래")
	# 앙코르: 노래 3배, 주변 적 둔화
	var foe := spawn_dummy(Enums.Team.RED, Vector2(600, 1000), {"max_hp": 50000.0})
	b.skill_caster.ranks[3] = 1
	await _wait_beat(b, false)
	eq(b.skill_caster.cast(3, CastAim.new()), Enums.CastResult.OK, "앙코르")
	await frames(40)
	near(near_ally.stats.get_stat("attack_speed"), 1.36, 0.01, "앙코르: 전쟁가 3배 (+36%)")
	check(foe.status.has("encore_slow") and foe.status.is_slowed(), "주변 적 둔화")
	await frames(240)
	check(not b.status.has("encore"), "4초 뒤 앙코르 끝")
	await frames(70)
	near(near_ally.stats.get_stat("attack_speed"), 1.12, 0.01, "앙코르가 끝나면 원래 세기")
	# 죽었다 살아나도 같은 노래를 다시 부른다
	b.die(null)
	check(not b.status.has("song_war"), "죽으면 노래가 멈춤")
	b.respawn_at(Vector2(400, 900))
	await frames(80)
	check(b.status.has("song_war"), "되살아나면 같은 노래")


func test_silence_blocks_skills_not_attacks() -> void:
	var foe := _hero("blade_master", Vector2(400, 1500), Enums.Team.RED)
	var victim := spawn_dummy(Enums.Team.BLUE, Vector2(460, 1500), {"max_hp": 50000.0})
	foe.status.apply(load("res://data/status/silence.tres"), 2.0, 0.0, null)
	check(foe.status.is_silenced(), "침묵")
	eq(foe.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.DISABLED, "침묵이면 스킬을 못 씀")
	foe.attack_order = victim
	await frames(90)
	check(victim.health.hp < 50000.0, "기본 공격은 함")
	await frames(60)
	check(not foe.status.is_silenced(), "침묵이 풀림")
	eq(foe.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "다시 스킬을 씀")


func test_colossus_growth_persists() -> void:
	var c := _hero("colossus", Vector2(400, 1900))
	var hp0 := c.health.max_hp()
	var ar0 := c.stats.get_stat("armor")
	var r0 := c.radius
	var victim := _hero("blade_master", Vector2(700, 1900), Enums.Team.RED)
	EventBus.hero_killed.emit(victim, c, [])
	eq(c.gauge_stacks(), 1, "영웅 처치 성장 1")
	near(c.health.max_hp(), hp0 + 40.0, 0.01, "최대 체력 +40")
	near(c.stats.get_stat("armor"), ar0 + 2.0, 0.01, "방어력 +2")
	near(c.size_scale, 1.02, 0.001, "몸 +2%")
	check(c.radius > r0, "충돌 반지름도 커짐")
	near(c.health.hp, c.health.max_hp(), 0.5, "늘어난 체력만큼 채움")
	var other := _hero("saint", Vector2(1500, 1900))
	EventBus.hero_killed.emit(victim, other, [c])
	eq(c.gauge_stacks(), 2, "도움도 성장 1")
	# 몬스터 처치: 5마리면 1
	for i in 5:
		c._on_unit_died_gauge(_fake_monster(), c)
	eq(c.gauge_stacks(), 3, "몬스터 5마리 성장 1")
	c.die(null)
	eq(c.gauge_stacks(), 3, "죽어도 줄지 않음")
	c.respawn_at(Vector2(400, 1900))
	near(c.health.max_hp(), hp0 + 120.0, 0.01, "되살아나도 체력 그대로")
	c.set_gauge(20.0)
	near(c.size_scale, 1.35, 0.001, "몸 크기는 1.35배까지")
	near(c.get_node("Collision").scale.x, 1.0 + 0.35 * Unit.SIZE_COLLISION_PART, 0.001, "충돌 모양도 커짐")


var _monster_dummy: Monster = null


func _fake_monster() -> Monster:
	if _monster_dummy == null or not is_instance_valid(_monster_dummy):
		_monster_dummy = load("res://scenes/monsters/monster.tscn").instantiate()
		world.add_child(_monster_dummy)
		_monster_dummy.setup(DataRegistry.monster("wolf"), Vector2(2000, 2000))
	return _monster_dummy


func test_stone_skin_defers_damage() -> void:
	var c := _hero("colossus", Vector2(400, 2500))
	c.stats.add_modifiers("test", [StatModifier.make("hp_regen", -1000.0, 0.0)])
	c.health.hp = 600.0
	eq(c.skill_caster.cast(2, CastAim.new()), Enums.CastResult.OK, "바위 피부")
	check(c.status.has("stone_skin"), "바위 피부 상태")
	var info := DamageInfo.new(null, 300.0, Enums.DamageType.TRUE)
	CombatManager.apply_damage(c, info)
	near(c.health.hp, 600.0 - 210.0, 0.5, "바로 받는 피해는 70%")
	near(c.health.deferred_total(), 90.0, 0.5, "30% 는 미뤄 둠")
	await frames(90)
	check(c.health.hp < 390.0 - 30.0 and c.health.hp > 300.0, "나눠서 받는 중 (%.0f)" % c.health.hp)
	await frames(150)
	near(c.health.hp, 300.0, 1.0, "3초에 걸쳐 모두 받음")
	eq(c.health.deferred_total(), 0.0, "미룬 피해가 남지 않음")


func test_fissure_and_leap_knockback() -> void:
	var c := _hero("colossus", Vector2(400, 3000))
	var e := spawn_dummy(Enums.Team.RED, Vector2(650, 3000), {"max_hp": 50000.0})
	eq(c.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "땅 가르기")
	await frames(32)
	check(e.status.is_stunned(), "갈라진 곳의 적은 띄워짐(기절)")
	check(e.health.hp < 50000.0, "땅 가르기 피해")
	await frames(4)
	var walls := get_tree().get_nodes_in_group("temp_walls").filter(func(w): return not w.is_queued_for_deletion())
	eq(walls.size(), 1, "솟아오른 바위")
	if not walls.is_empty():
		near(absf(cos(walls[0].rotation)), 1.0, 0.01, "시전 방향을 따라 길게")
	# 거인의 도약
	c.set_gauge(10.0)
	c.global_position = Vector2(400, 3400)
	var a := spawn_dummy(Enums.Team.RED, Vector2(900, 3400), {"max_hp": 50000.0})
	var b := spawn_dummy(Enums.Team.RED, Vector2(800, 3470), {"max_hp": 50000.0})
	c.skill_caster.ranks[3] = 1
	c.mana.mp = c.mana.max_mp()
	var land := Vector2(850, 3420)
	eq(c.skill_caster.cast(3, CastAim.at_point(land)), Enums.CastResult.OK, "거인의 도약")
	var leap: LeapEffect = c.skill_caster.get_skill(3).effects[0]
	near(leap.land_radius(c), 270.0, 0.1, "범위는 성장만큼 넓어짐")
	await frames(20)
	check(not c.can_act(), "뛰는 동안은 다른 행동을 못 함")
	var da := a.global_position.distance_to(land)
	var db := b.global_position.distance_to(land)
	await frames(40)
	check(c.global_position.distance_to(land) < 5.0, "지정한 곳에 내려앉음")
	check(a.global_position.distance_to(land) > da + 100.0 and b.global_position.distance_to(land) > db + 100.0, "주변 적을 밖으로 밀쳐냄")
	check(a.status.is_stunned() and b.status.is_stunned(), "기절")
	check(a.health.hp < 50000.0, "내려앉을 때 피해")


func test_snapshot_carries_song_and_size() -> void:
	var c := _hero("colossus", Vector2(400, 4400))
	var ns := NetSync.new()
	var entry := [400, 4400, 1.0, 0.0, 800, 800, 280, 280, 0, false, 0.0, 1, 0.0, 0, false, PackedStringArray(), 0, 0, 0, 0.0, false,
		{"song": 3, "size": 1.2}]
	ns._apply_hero(c, entry)
	near(c.size_scale, 1.2, 0.001, "참가자 화면: 몸 크기를 스냅숏으로 맞춤")
	eq(SongEffect.current_index(c), 2, "참가자 화면: 노래 번호")
	ns.free()


func test_ai_song_choice_and_beat_cast() -> void:
	var b := _hero("bard", Vector2(400, 3900))
	var ai := AIController.new()
	b.set_controller(ai)
	ai.setup(DataRegistry.ai_profile("normal"), Vector2(100, 3900), Vector2(400, 3900), 7)
	ai.profile = ai.profile.duplicate()
	ai.profile.skill_use_chance = 1.0
	ai.state = AIController.State.CHASE
	eq(ai.desired_song(), 0, "이동·추격 중에는 행진곡")
	ai.state = AIController.State.ATTACK
	eq(ai.desired_song(), 2, "싸우는 중에는 전쟁가")
	var hurt1 := spawn_dummy(Enums.Team.BLUE, Vector2(500, 3900), {"max_hp": 1000.0})
	var hurt2 := spawn_dummy(Enums.Team.BLUE, Vector2(450, 3950), {"max_hp": 1000.0})
	hurt1.health.hp = 300.0
	hurt2.health.hp = 300.0
	eq(ai.desired_song(), 1, "아군이 많이 다쳤으면 진혼곡")
	# AI 는 박자에 맞춰 스킬을 쓴다
	var count := {"casts": 0, "perfect": 0}
	b.skill_caster.cast_done.connect(func(_s, _k):
		count.casts += 1
		if b.skill_caster.last_perfect:
			count.perfect += 1)
	spawn_dummy(Enums.Team.RED, Vector2(650, 3900), {"max_hp": 50000.0})
	await frames(400)
	check(count.casts >= 2, "AI 가 스킬을 씀 (%d)" % count.casts)
	eq(count.perfect, count.casts, "모두 완벽한 박자")
