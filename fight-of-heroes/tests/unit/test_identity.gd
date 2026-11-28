extends TestCase
## 영웅 개성 다듬기: 겹치던 도망기(화염 도약·후퇴 도약·바꿔치기), 사신의 영혼, 기공사 기폭장,
## 검성 받아치기, 성기사 성스러운 낙인, 무투가 붕권 연타가 저마다 다르게 동작하는지


func _hero(id: String, pos: Vector2, team := Enums.Team.BLUE, rank := 1) -> Hero:
	var h := spawn_hero(id, team, pos)
	h.skill_caster.setup(h.data.skills, rank)
	h.mana.mp = h.mana.max_mp()
	return h


func _hit(target, src, amount := 100.0) -> float:
	var info := DamageInfo.new(src, amount, Enums.DamageType.TRUE)
	info.is_basic_attack = true
	return CombatManager.apply_damage(target, info)


func test_fire_leap_leaves_burning_trail() -> void:
	var f := _hero("fire_mage", Vector2(400, 300))
	var e := spawn_dummy(Enums.Team.RED, Vector2(560, 300), {"max_hp": 50000.0})
	eq(f.skill_caster.cast(2, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "화염 도약")
	check(f.global_position.x > 700.0, "순간이동 (%.0f)" % f.global_position.x)
	var zones := world.get_children().filter(func(n): return n is AreaZone) + get_tree().get_nodes_in_group("effects_layer")[0].get_children().filter(func(n): return n is AreaZone)
	eq(zones.size(), 4, "지나온 길에 불길 4곳")
	await frames(45)
	check(e.health.hp < 50000.0, "불길을 밟은 적이 피해를 입음 (%.0f)" % e.health.hp)
	check(e.status.has("burn"), "불길이 적을 불태움")
	var hp1 := e.health.hp
	await frames(60)
	check(e.health.hp < hp1, "불길이 계속 피해를 줌")
	await frames(120)
	var left := get_tree().get_nodes_in_group("effects_layer")[0].get_children().filter(func(n): return n is AreaZone)
	eq(left.size(), 0, "2.5초 뒤 불길이 사라짐")


func test_elf_leap_fires_arrows_at_nearest() -> void:
	var el := _hero("elf_archer", Vector2(800, 700))
	var e := spawn_dummy(Enums.Team.RED, Vector2(900, 700), {"max_hp": 50000.0})
	var pc := PlayerController.new()
	el.set_controller(pc)
	var aim := pc.auto_aim(2)
	check(aim.direction.x < 0.0, "빠르게 누르면 적의 반대쪽으로")
	eq(el.skill_caster.cast(2, aim), Enums.CastResult.OK, "후퇴 도약")
	await frames(45)
	check(el.global_position.x < 560.0, "뒤로 뜀 (%.0f)" % el.global_position.x)
	await frames(30)
	check(e.health.hp < 50000.0, "내려앉으며 쏜 화살이 가장 가까운 적을 맞힘 (%.0f)" % e.health.hp)
	check(e.status.is_slowed(), "화살이 둔화시킴")
	check(el.status.has("haste"), "가속")


func test_ninja_substitution_leaves_decoy() -> void:
	var n := _hero("ninja", Vector2(400, 1100))
	var ai_foe := spawn_dummy(Enums.Team.RED, Vector2(520, 1100), {"max_hp": 50000.0})
	ai_foe.set_controller(AIController.new())
	var human := spawn_dummy(Enums.Team.RED, Vector2(520, 1180), {"max_hp": 50000.0})
	human.set_controller(PlayerController.new())
	var start := n.global_position
	eq(n.skill_caster.cast(2, CastAim.toward(Vector2.LEFT)), Enums.CastResult.OK, "바꿔치기")
	await frames(1)
	var logs := SummonEffect.alive_of(n, "decoy_log")
	eq(logs.size(), 1, "통나무 인형")
	var log: Monster = logs[0]
	check(log.global_position.distance_to(start) < 5.0, "출발 자리에 남음")
	check(n.global_position.distance_to(start) > 300.0, "닌자는 순간이동")
	check(n.status.is_stealthed(), "은신")
	eq(ai_foe.status.taunt_source(), log, "컴퓨터 적은 통나무를 노림")
	await frames(2)
	eq(ai_foe.attack_order, log, "통나무를 공격")
	eq(human.status.taunt_source(), null, "사람이 조작하는 영웅은 끌려가지 않음")
	await frames(100)
	eq(SummonEffect.alive_of(n, "decoy_log").size(), 0, "1.5초 뒤 터짐")
	eq(ai_foe.status.taunt_source(), null, "도발도 끝남")


func test_reaper_souls_and_scythe_storm() -> void:
	var r := _hero("reaper", Vector2(400, 1500))
	var atk0 := r.stats.get_stat("attack")
	var ls0 := r.stats.get_stat("life_steal")
	var victim := _hero("blade_master", Vector2(600, 1500), Enums.Team.RED)
	EventBus.hero_killed.emit(victim, r, [])
	eq(r.gauge, 2.0, "처치하면 영혼 2개")
	var other := spawn_hero("monk", Enums.Team.BLUE, Vector2(300, 1500))
	EventBus.hero_killed.emit(victim, other, [])
	eq(r.gauge, 3.0, "근처에서 적 영웅이 쓰러지기만 해도 영혼 1개")
	var far_victim := _hero("monk", Vector2(3000, 1500), Enums.Team.RED)
	EventBus.hero_killed.emit(far_victim, other, [])
	eq(r.gauge, 3.0, "멀리서 쓰러지면 영혼 없음")
	near(r.stats.get_stat("attack"), atk0 + 6.0, 0.01, "영혼 하나당 공격력 +2")
	near(r.stats.get_stat("life_steal"), ls0 + 0.015, 0.0001, "영혼 하나당 흡혈 +0.5%")
	victim.queue_free()
	far_victim.queue_free()
	other.queue_free()
	await frames(2)
	# 영혼의 낫 폭풍: 순간이동 없이 주변을 휘몰아치고, 사신을 따라 움직이며, 피해의 일부를 회복
	r.skill_caster.ranks[3] = 1
	var e := spawn_dummy(Enums.Team.RED, Vector2(560, 1500), {"max_hp": 50000.0, "armor": 0.0})
	r.health.hp = 300.0
	var pos0 := r.global_position
	eq(r.skill_caster.cast(3, CastAim.new()), Enums.CastResult.OK, "영혼의 낫 폭풍")
	check(r.global_position.distance_to(pos0) < 1.0, "순간이동하지 않음")
	var storm: AreaZone = get_tree().get_nodes_in_group("effects_layer")[0].get_children().filter(func(n): return n is AreaZone)[0]
	check(storm.effect.follow_caster, "폭풍이 사신을 따라감")
	await frames(40)
	check(e.health.hp < 50000.0, "폭풍이 주변 적에게 피해")
	check(r.health.hp > 300.0, "준 피해만큼 회복 (%.0f)" % r.health.hp)
	r.global_position = Vector2(900, 1500)
	await frames(2)
	check(storm.global_position.distance_to(r.global_position) < 1.0, "움직이면 폭풍도 움직임")
	await frames(200)
	check(not is_instance_valid(storm) or storm.is_queued_for_deletion(), "3초 뒤 끝남")


func test_reaper_storm_scales_with_souls() -> void:
	var dealt := []
	for souls in [0.0, 20.0]:
		var r := _hero("reaper", Vector2(400, 1900))
		r.set_gauge(souls)
		r.skill_caster.ranks[3] = 1
		var e := spawn_dummy(Enums.Team.RED, Vector2(500, 1900), {"max_hp": 50000.0, "armor": 0.0})
		r.stats.add_modifiers("test", [StatModifier.make("attack", -float(souls) * 2.0, 0.0)])
		r.skill_caster.cast(3, CastAim.new())
		await frames(3)
		dealt.append(50000.0 - e.health.hp)
		r.queue_free()
		e.queue_free()
		await frames(2)
	near(dealt[1] / maxf(1.0, dealt[0]), 1.4, 0.02, "영혼 20개면 피해 +40%% (%.0f → %.0f)" % [dealt[0], dealt[1]])


func test_ki_palm_knocks_back_and_gains_ki() -> void:
	var wall := StaticBody2D.new()
	var cs := CollisionShape2D.new()
	var rs := RectangleShape2D.new()
	rs.size = Vector2(40, 400)
	cs.shape = rs
	wall.add_child(cs)
	world.add_child(wall)
	wall.global_position = Vector2(800, 2300)
	await frames(2)
	var k := _hero("ki_master", Vector2(400, 2300))
	var e := spawn_dummy(Enums.Team.RED, Vector2(540, 2300), {"max_hp": 50000.0})
	var g0 := k.gauge
	eq(k.skill_caster.get_skill(1).target_mode, Enums.TargetMode.UNIT, "기폭장은 대상 지정")
	eq(k.skill_caster.cast(1, CastAim.at_unit(e)), Enums.CastResult.OK, "기폭장")
	check(k.global_position.distance_to(Vector2(400, 2300)) < 1.0, "순간이동하지 않음")
	near(k.gauge - g0, 20.0, 0.01, "맞히면 기 20")
	await frames(30)
	check(e.global_position.x > 700.0, "멀리 밀려남 (%.0f)" % e.global_position.x)
	check(e.status.is_stunned(), "벽에 부딪혀 기절")
	# 벽이 없으면 기절하지 않고 밀려나기만 한다
	var e2 := spawn_dummy(Enums.Team.RED, Vector2(400, 2650), {"max_hp": 50000.0})
	k.global_position = Vector2(260, 2650)
	k.skill_caster.cooldowns[1] = 0.0
	k.mana.mp = k.mana.max_mp()
	eq(k.skill_caster.cast(1, CastAim.at_unit(e2)), Enums.CastResult.OK, "기폭장 (벽 없음)")
	await frames(30)
	check(e2.global_position.x > 650.0, "멀리 밀려남 (%.0f)" % e2.global_position.x)
	check(not e2.status.is_stunned(), "벽이 없으면 기절하지 않음")
	var far := spawn_dummy(Enums.Team.RED, Vector2(260, 3100), {"max_hp": 50000.0})
	k.global_position = Vector2(0, 3100)
	k.skill_caster.cooldowns[1] = 0.0
	eq(k.skill_caster.cast(1, CastAim.at_unit(far)), Enums.CastResult.OUT_OF_RANGE, "짧은 사거리")


func test_blade_master_parry() -> void:
	var b := _hero("blade_master", Vector2(400, 3500), Enums.Team.BLUE, 2)
	var foe := spawn_dummy(Enums.Team.RED, Vector2(470, 3500), {"max_hp": 50000.0})
	eq(b.skill_caster.cast(2, CastAim.new()), Enums.CastResult.OK, "받아치기")
	check(b.health.shield_total() <= 0.0, "보호막이 아님")
	check(b.status.has("parry"), "받아치기 자세")
	var hp0 := b.health.hp
	var g0 := b.gauge
	# 지속 피해는 막지 않는다
	CombatManager.apply_damage(b, DamageInfo.new(foe, 10.0, Enums.DamageType.TRUE))
	check(b.health.hp < hp0, "지속 피해는 그대로 받음")
	check(b.status.has("parry"), "지속 피해로는 자세가 풀리지 않음")
	hp0 = b.health.hp
	eq(_hit(b, foe, 300.0), 0.0, "기본 공격을 막음")
	near(b.health.hp, hp0, 0.01, "피해 없음")
	check(not b.status.has("parry"), "한 번 막으면 자세가 끝남")
	check(foe.health.hp < 50000.0, "때린 적에게 반격 피해")
	check(foe.status.is_stunned(), "반격으로 기절")
	near(b.gauge - g0, 2.0, 0.01, "받아치면 검기 2")
	eq(b.parry_count, 1, "막은 횟수")
	check(_hit(b, foe, 100.0) > 0.0, "두 번째 공격은 맞음")
	# 1초가 지나면 자세가 풀린다
	b.skill_caster.cooldowns[2] = 0.0
	b.mana.mp = b.mana.max_mp()
	b.skill_caster.cast(2, CastAim.new())
	await frames(70)
	check(not b.status.has("parry"), "1초 뒤 자세가 풀림")
	# AI 는 적이 때리려 할 때 쓴다
	check(AIController._is_parry(b.skill_caster.get_skill(2)), "AI 가 받아치기 스킬을 알아봄")


func test_paladin_holy_brand_heals_allies() -> void:
	var p := _hero("paladin", Vector2(400, 3900))
	check(p.data.passive.id == "holy_brand", "성기사 패시브: 성스러운 낙인")
	var foe := spawn_dummy(Enums.Team.RED, Vector2(500, 3900), {"max_hp": 50000.0})
	eq(p.skill_caster.cast(0, CastAim.new()), Enums.CastResult.OK, "도발")
	check(foe.status.has("holy_brand"), "스킬이 낙인을 찍음")
	var ally := _hero("monk", Vector2(450, 3980))
	ally.health.hp = 200.0
	_hit(foe, ally, 50.0)
	near(ally.health.hp, 215.0, 0.5, "낙인 찍힌 적을 때린 아군이 회복 (15)")
	var info := DamageInfo.new(ally, 50.0, Enums.DamageType.TRUE)
	CombatManager.apply_damage(foe, info)
	near(ally.health.hp, 215.0, 0.5, "지속 피해·장치 피해로는 회복하지 않음")
	var enemy_ally := _hero("monk", Vector2(550, 3980), Enums.Team.RED)
	var plain := spawn_dummy(Enums.Team.BLUE, Vector2(600, 3900), {"max_hp": 5000.0})
	enemy_ally.health.hp = 200.0
	_hit(plain, enemy_ally, 50.0)
	near(enemy_ally.health.hp, 200.0, 0.5, "낙인 없는 대상은 회복 없음")
	# 세 번째 기본 공격마다 낙인
	var foe2 := spawn_dummy(Enums.Team.RED, Vector2(400, 4300), {"max_hp": 50000.0})
	p.global_position = Vector2(350, 4300)
	p.attack_order = foe2
	await frames(320)
	check(foe2.status.has("holy_brand"), "세 번째 기본 공격이 낙인을 찍음")


func test_monk_three_hit_combo() -> void:
	var mk := _hero("monk", Vector2(400, 4700))
	var e := spawn_dummy(Enums.Team.RED, Vector2(500, 4700), {"max_hp": 50000.0})
	var hits := [0]
	var counter := func(t, _i, _a): if t == e: hits[0] += 1
	EventBus.unit_damaged.connect(counter)
	eq(mk.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "붕권 1타")
	await frames(3)
	check(mk.global_position.distance_to(Vector2(400, 4700)) < 1.0, "돌진하지 않음")
	eq(hits[0], 1, "1타")
	check(mk.skill_caster.is_recasting(0), "다시 누를 수 있음")
	check(not e.status.is_stunned(), "1타는 기절 없음")
	await frames(20)
	eq(mk.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "붕권 2타")
	await frames(3)
	eq(hits[0], 2, "2타")
	check(mk.skill_caster.is_recasting(0), "한 번 더 누를 수 있음")
	check(not e.status.is_stunned(), "2타도 기절 없음")
	await frames(20)
	eq(mk.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "붕권 3타 (올려치기)")
	await frames(3)
	eq(hits[0], 3, "3타")
	check(e.status.is_stunned(), "올려치기로 띄워 기절")
	check(not mk.skill_caster.is_recasting(0), "세 번 치면 끝")
	check(mk.skill_caster.cooldowns[0] > 4.0, "재사용 대기시간 시작 (%.1f)" % mk.skill_caster.cooldowns[0])
	EventBus.unit_damaged.disconnect(counter)
	# 1.5초 안에 다시 누르지 않으면 끝나고 재사용 대기시간이 돈다
	mk.skill_caster.cooldowns[0] = 0.0
	mk.mana.mp = mk.mana.max_mp()
	mk.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT))
	await frames(100)
	check(not mk.skill_caster.is_recasting(0), "1.5초가 지나면 연타 끝")
	check(mk.skill_caster.cooldowns[0] > 3.0, "재사용 대기시간")


func test_escapes_are_distinct() -> void:
	# 네 도망기는 모두 "빠르게 누르면 반대쪽" 을 지키면서 저마다 다른 효과를 가진다.
	var kinds := {}
	for sid in ["fire_mage_e", "gunslinger_e", "elf_archer_e", "ninja_e"]:
		var s: SkillData = DataRegistry.get_item("skills", sid)
		check(s.auto_aim_away, sid + ": 빠르게 누르면 가장 가까운 적의 반대쪽")
		eq(s.ai_use, Enums.AIUse.ESCAPE, sid + ": AI 는 도망칠 때 씀")
		var names: Array = []
		for e in s.effects:
			names.append(e.get_script().get_global_name())
		kinds[sid] = names
	check(kinds["fire_mage_e"].has("TrailEffect"), "화염 도약: 불길")
	check(kinds["ninja_e"].has("DecoyEffect"), "바꿔치기: 통나무")
	check(kinds["gunslinger_e"].has("ReloadEffect"), "구르기: 재장전")
	var elf: SkillData = DataRegistry.get_item("skills", "elf_archer_e")
	var volley := false
	for e in elf.effects[0].end_effects:
		if e is BarrageEffect and e.aim_nearest > 0.0:
			volley = true
	check(volley, "후퇴 도약: 화살 세례")
	# 사신·기공사는 더 이상 대상에게 순간이동하지 않는다
	for sid in ["reaper_r", "ki_master_w"]:
		var s2: SkillData = DataRegistry.get_item("skills", sid)
		for e in s2.effects:
			check(not (e is TeleportEffect), sid + ": 순간이동 없음")
