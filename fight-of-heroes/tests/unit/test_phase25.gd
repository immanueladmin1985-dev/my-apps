extends TestCase
## PHASE 25: 상태가 바뀌는 스킬을 눈에 띄게 (상태 칸, 바뀜 알림, 박자 막대, 노래 고리)

const BATTLE := preload("res://scenes/battlefield/battle.tscn")


func _battle(hero_id: String) -> Node:
	var cfg := GameManager.default_config(hero_id)
	GameManager.match_config = cfg
	var b: Node = BATTLE.instantiate()
	add_child(b)
	return b


func after_each() -> void:
	GameManager.match_config = null
	await super.after_each()


func test_state_chips_and_announcement() -> void:
	var b := _battle("blade_master")
	await frames(2)
	var sd: StateDisplay = b.hud.state_display
	check(sd != null, "상태 표시")
	var h: Hero = b.player_hero
	h.status.apply(DataRegistry.get_item("status", "parry"), 1.0, 1.0, h)
	await frames(2)
	var ids := sd.entries().map(func(e): return e.id)
	check(ids.has("parry"), "상태 칸에 받아치기")
	check(sd._ann_left > 0.0 and sd._ann_text.contains("받아치기"), "새로 켜진 상태를 크게 알림: %s" % sd._ann_text)
	h.status.apply(DataRegistry.get_item("status", "slow"), 2.0, 0.3, null)
	await frames(1)
	var bad := sd.entries().filter(func(e): return e.id == "slow")
	check(not bad.is_empty() and sd._is_bad(bad[0]), "둔화는 해로운 상태로 표시")
	b.queue_free()


func test_bard_beat_meter_and_song() -> void:
	var b := _battle("bard")
	await frames(3)
	var sd: StateDisplay = b.hud.state_display
	check(sd.meter != null and sd.meter.visible, "음유시인은 박자 막대가 보임")
	var h: Hero = b.player_hero
	h.skill_caster.level_up(1)  # W 노래 바꾸기를 배우고 쓴다
	h.mana.mp = h.mana.max_mp()
	h.skill_caster.cast(1, CastAim.new())
	await frames(5)
	var song := SongEffect.current_status(h)
	check(song != null, "노래를 부름")
	check(sd._ann_left > 0.0 and sd._ann_text.begins_with("♪"), "노래를 바꾸면 크게 알림: %s" % sd._ann_text)
	if song == null:
		b.queue_free()
		return
	var ids := sd.entries().map(func(e): return e.id)
	check(ids.has(song.id), "상태 칸에 지금 노래")
	check(not ids.has(song.id + "_buff"), "자기 노래의 강화는 따로 보이지 않음")
	b.queue_free()
	var b2 := _battle("blade_master")
	await frames(3)
	check(not b2.hud.state_display.meter.visible, "박자가 없는 영웅은 박자 막대가 없음")
	b2.queue_free()
