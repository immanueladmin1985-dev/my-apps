extends TestCase
## 새 영웅: 시간술사(되감기·시간 역행·정지 지대)와 작살 사냥꾼(작살 끌어오기·벽 갈고리·닻·사슬)


func _hero(id: String, pos: Vector2, team := Enums.Team.BLUE, rank := 1) -> Hero:
	var h := spawn_hero(id, team, pos)
	h.skill_caster.setup(h.data.skills, rank)
	h.mana.mp = h.mana.max_mp()
	return h


func test_rewind_restores_position_and_hp() -> void:
	var c := _hero("chronomancer", Vector2(400, 400), Enums.Team.BLUE, 4)
	await frames(60)
	var full := c.health.hp
	c.global_position = Vector2(900, 400)
	c.health.hp = 200.0
	await frames(150)
	check(RewindEffect.worth_it(c, 3.0, 0.2), "AI 판단: 되감을 만함")
	var before := c.health.hp
	eq(c.skill_caster.cast(2, CastAim.new()), Enums.CastResult.OK, "되감기")
	check(c.global_position.distance_to(Vector2(400, 400)) < 5.0, "3초 전 자리로 (%s)" % str(c.global_position))
	check(c.health.hp >= before + (full - before) * 0.75, "잃은 체력의 80%%를 되찾음 (%.0f → %.0f, 3초 전 %.0f)" % [before, c.health.hp, full])
	# 기록이 없으면(방금 되살아남) 아무 일도 없다
	c.history.clear()
	check(not RewindEffect.rewind(c, 3.0, 1.0, false), "기록이 없으면 되감지 않음")


func test_rewind_guard_prevents_death_once() -> void:
	var c := _hero("chronomancer", Vector2(300, 400), Enums.Team.BLUE, 3)
	var ally := spawn_dummy(Enums.Team.BLUE, Vector2(500, 400), {"max_hp": 1000.0})
	var enemy := spawn_dummy(Enums.Team.RED, Vector2(900, 900), {"attack": 50.0})
	await frames(60)
	eq(c.skill_caster.cast(3, CastAim.at_unit(ally)), Enums.CastResult.OK, "시간 역행")
	check(ally.status.has(RewindEffect.GUARD_STATUS), "시간 역행 상태")
	ally.global_position = Vector2(700, 400)
	await frames(20)
	CombatManager.apply_damage(ally, DamageInfo.new(enemy, 99999.0, Enums.DamageType.TRUE))
	check(not ally.is_dead, "쓰러지지 않음")
	check(not ally.status.has(RewindEffect.GUARD_STATUS), "한 번 쓰고 사라짐")
	check(ally.global_position.distance_to(Vector2(500, 400)) < 5.0, "3초 전 자리로 되돌아감 (%s)" % str(ally.global_position))
	check(ally.health.ratio() >= 0.25 - 0.001 and ally.health.ratio() <= 0.6 + 0.001, "체력 25~60%% (%.2f)" % ally.health.ratio())
	CombatManager.apply_damage(ally, DamageInfo.new(enemy, 99999.0, Enums.DamageType.TRUE))
	check(ally.is_dead, "두 번째는 쓰러짐")


func test_time_field_slows_move_attack_and_projectiles() -> void:
	var c := _hero("chronomancer", Vector2(400, 400), Enums.Team.BLUE, 1)
	var e := spawn_dummy(Enums.Team.RED, Vector2(800, 400), {"max_hp": 5000.0, "attack_speed": 1.0, "move_speed": 300.0})
	var as0: float = e.stats.get_stat("attack_speed")
	eq(c.skill_caster.cast(1, CastAim.at_point(Vector2(800, 400))), Enums.CastResult.OK, "정지 지대")
	await frames(5)
	check(e.health.hp < 5000.0, "펼칠 때 피해")
	near(e.get_move_speed(), 300.0 * 0.45, 1.0, "이동 속도 55% 감소")
	near(e.stats.get_stat("attack_speed"), as0 * 0.6, 0.01, "공격 속도 40% 감소")
	check(not e.status.is_stunned(), "기절은 아님")
	var p := Projectile.new()
	p.team = Enums.Team.RED
	world.add_child(p)
	p.global_position = Vector2(820, 400)
	near(TimeField.factor_for(p), 0.3, 0.001, "적 투사체는 지대 안에서 느려짐")
	p.team = Enums.Team.BLUE
	near(TimeField.factor_for(p), 1.0, 0.001, "우리 편 투사체는 그대로")
	p.queue_free()
	await frames(200)
	near(e.get_move_speed(), 300.0, 1.0, "지대가 사라지면 원래대로")
	near(e.stats.get_stat("attack_speed"), as0, 0.01, "공격 속도도 원래대로")


func test_harpoon_pulls_enemy() -> void:
	var h := _hero("harpooner", Vector2(400, 400), Enums.Team.BLUE, 1)
	var e := spawn_dummy(Enums.Team.RED, Vector2(900, 400), {"max_hp": 5000.0})
	eq(h.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "작살 던지기")
	await frames(70)
	check(e.global_position.x < 520.0, "적을 사냥꾼 앞까지 끌어옴 (%.0f)" % e.global_position.x)
	check(e.status.has("hunted"), "사냥감")
	check(h.global_position.distance_to(Vector2(400, 400)) < 5.0, "사냥꾼은 그대로")
	# 사냥감에게 기본 공격: 최대 체력 비례 추가 피해
	var hp0 := e.health.hp
	h.attack._hit(e)
	var plain := CombatManager.compute(e, DamageInfo.new(h, h.stats.get_stat("attack"), Enums.DamageType.PHYSICAL))
	check(hp0 - e.health.hp > plain + 5000.0 * 0.03 * 0.5, "사냥감 추가 피해 (%.0f, 기본 %.0f)" % [hp0 - e.health.hp, plain])


func test_harpoon_into_wall_pulls_hunter() -> void:
	var wall := StaticBody2D.new()
	var cs := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = Vector2(60, 400)
	cs.shape = rect
	wall.add_child(cs)
	world.add_child(wall)
	wall.global_position = Vector2(900, 400)
	await frames(2)
	var h := _hero("harpooner", Vector2(400, 400), Enums.Team.BLUE, 1)
	eq(h.skill_caster.cast(0, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "벽으로 작살")
	await frames(80)
	check(h.global_position.x > 780.0 and h.global_position.x < 875.0, "벽까지 날아감 (%.0f)" % h.global_position.x)


func test_anchor_yanks_escaping_enemy() -> void:
	var h := _hero("harpooner", Vector2(400, 400), Enums.Team.BLUE, 1)
	var e := spawn_dummy(Enums.Team.RED, Vector2(560, 400), {"max_hp": 5000.0})
	var far := spawn_dummy(Enums.Team.RED, Vector2(1200, 400), {"max_hp": 5000.0})
	eq(h.skill_caster.cast(1, CastAim.new()), Enums.CastResult.OK, "닻 내리기")
	await frames(2)
	var anchors := get_tree().get_nodes_in_group("anchors")
	eq(anchors.size(), 1, "닻")
	var a: Anchor = anchors[0]
	check(a.bound.has(e) and not a.bound.has(far), "둘레 안의 적만 묶음")
	check(e.health.hp < 5000.0, "묶을 때 피해")
	await frames(30)
	check(not e.status.is_stunned(), "둘레 안에 있으면 그대로")
	e.global_position = Vector2(780, 400)
	await frames(15)
	eq(a.yanks, 1, "둘레 밖으로 나가자 끌어옴")
	check(e.global_position.distance_to(a.global_position) < 300.0, "닻 쪽으로 끌려옴 (%.0f)" % e.global_position.distance_to(a.global_position))
	check(e.status.is_stunned(), "기절")
	check(not a.bound.has(e), "한 번만")


func test_deep_tether_limits_distance_and_slam() -> void:
	var h := _hero("harpooner", Vector2(400, 400), Enums.Team.BLUE, 3)
	var e := spawn_dummy(Enums.Team.RED, Vector2(800, 400), {"max_hp": 8000.0})
	var other := spawn_dummy(Enums.Team.RED, Vector2(400, 900), {"max_hp": 8000.0})
	eq(h.skill_caster.cast(3, CastAim.toward(Vector2.RIGHT)), Enums.CastResult.OK, "심해의 포획")
	await frames(30)
	check(e.status.has("deep_tether"), "사슬로 묶임")
	check(Tether.of(get_tree(), e) != null, "사슬")
	e.global_position = Vector2(1300, 400)
	await frames(3)
	check(e.global_position.distance_to(h.global_position) <= 305.0, "300보다 멀어질 수 없음 (%.0f)" % e.global_position.distance_to(h.global_position))
	h.global_position = Vector2(200, 400)
	await frames(3)
	check(e.global_position.distance_to(h.global_position) <= 305.0, "사냥꾼이 멀어지면 끌려옴")
	# 사냥꾼에게 받는 피해만 20% 늘어난다
	var from_h := CombatManager.compute(e, DamageInfo.new(h, 100.0, Enums.DamageType.TRUE))
	var from_o := CombatManager.compute(e, DamageInfo.new(other, 100.0, Enums.DamageType.TRUE))
	near(from_h, 120.0, 0.01, "사냥꾼 피해 +20%")
	near(from_o, 100.0, 0.01, "다른 유닛 피해는 그대로")
	check(h.skill_caster.is_recasting(3), "재사용 대기")
	eq(h.skill_caster.cast(3, CastAim.new()), Enums.CastResult.OK, "내리꽂기")
	await frames(2)
	check(e.status.is_stunned(), "기절")
	check(not e.status.has("deep_tether"), "사슬이 풀림")
	await frames(3)
	check(Tether.of(get_tree(), e) == null, "사슬 그림도 사라짐")


func test_new_heroes_listed_and_ai_plays() -> void:
	for id in ["chronomancer", "harpooner"]:
		var d := DataRegistry.hero(id)
		check(d != null and d.skills.size() == 4 and d.passive is PassiveData, id + " 데이터")
		for s in d.skills:
			check(s.description.ends_with("."), "%s 설명이 문장으로 끝남" % s.id)
	check(DataRegistry.validate().is_empty(), "데이터 검사 %s" % str(DataRegistry.validate()))
	check(AttackIcon.kind_of(spawn_hero("chronomancer", Enums.Team.BLUE, Vector2(100, 100))) == "hourglass", "시간술사 공격 버튼: 모래시계")
	check(AttackIcon.kind_of(spawn_hero("harpooner", Enums.Team.BLUE, Vector2(100, 200))) == "harpoon", "작살 사냥꾼 공격 버튼: 작살")
