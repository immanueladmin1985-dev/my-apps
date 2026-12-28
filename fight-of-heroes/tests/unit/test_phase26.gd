extends TestCase
## PHASE 26: 도트 그림 (영웅, 몬스터, 맵, 스킬 효과, 메뉴)과 설정에서 켜고 끄기

const BATTLE := preload("res://scenes/battlefield/battle.tscn")


func after_each() -> void:
	GameManager.match_config = null
	SaveManager.set_setting("dot_art", true)
	SaveManager.set_setting("tilt_view", true)
	PixelHero.refresh()
	await super.after_each()


func _battle(hero_id: String) -> Node:
	GameManager.match_config = GameManager.default_config(hero_id)
	var b: Node = BATTLE.instantiate()
	add_child(b)
	return b


func test_every_unit_has_dot_art() -> void:
	PixelHero.refresh()
	for id in DataRegistry.ids("heroes"):
		check(PixelHero.has_art(id), "영웅 도트 그림: %s" % id)
		var info: Dictionary = PixelPortrait.sheet(id)[1]
		for a in ["idle", "move", "q", "w", "e", "r", "hit", "death"]:
			check(info.anims.has(a), "%s 의 동작 %s" % [id, a])
	for id in DataRegistry.ids("monsters"):
		check(PixelHero.has_art(id), "몬스터 도트 그림: %s" % id)


func test_effect_sheets_exist() -> void:
	for id in PixelSkill.WARM:
		for n in PixelSkill.WARM[id]:
			var found := false
			for part in ["", "_l", "_h"]:
				found = found or not PixelFx.sheet(n + part).is_empty()
			check(found, "%s 의 효과 그림 %s" % [id, n])


func test_dots_on_in_battle() -> void:
	var b := _battle("saint")
	await frames(3)
	check(b.player_hero.get_node("Visual").pixel != null, "도트 영웅")
	check(not b.arena.find_children("*", "PixelMap", true, false).is_empty() or not b.find_children("*", "PixelMap", true, false).is_empty(), "도트 맵")
	b.queue_free()


func test_setting_brings_back_old_art() -> void:
	SaveManager.set_setting("dot_art", false)
	var b := _battle("saint")
	await frames(3)
	var v: UnitVisual = b.player_hero.get_node("Visual")
	check(v.pixel == null and v.art != null, "끄면 예전 영웅 그림")
	check(v.marks.is_empty(), "끄면 예전 고리")
	check(b.find_children("*", "PixelMap", true, false).is_empty(), "끄면 예전 맵")
	SaveManager.set_setting("dot_art", true)
	check(not PixelHero.enabled(), "경기 도중에는 바뀌지 않음")
	b.queue_free()


func test_flat_view_uses_old_art() -> void:
	SaveManager.set_setting("tilt_view", false)
	PixelHero.refresh()
	check(not PixelHero.enabled(), "기울어진 시점을 끄면 예전 그림")


func test_menu_has_no_trial_buttons() -> void:
	var m: Control = load("res://scenes/menu/main_menu.tscn").instantiate()
	add_child(m)
	await frames(2)
	for t in ["새 게임", "같은 와이파이 대전", "영웅 도감", "아이템 도감", "도전과 업적", "게임 기록", "설정"]:
		check(m.find_child(t, true, false) != null, "메뉴 단추: %s" % t)
	for t in ["몬스터 모두 만나기", "도트로 둥지 가기", "DotPicks"]:
		check(m.find_child(t, true, false) == null, "시험용 단추 없음: %s" % t)
	m.queue_free()
