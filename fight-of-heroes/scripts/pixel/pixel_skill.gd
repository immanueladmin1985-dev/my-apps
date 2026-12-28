class_name PixelSkill
extends RefCounted
## 열네 영웅의 스킬마다 정해 둔 도트 그림을 제자리에 놓는다.
## 피해, 범위, 시간은 스킬 쪽 그대로이고 여기서는 보여 주기만 한다.

## 범위가 터질 때 놓을 그림: 스킬 id → [그림, 반지름(점)]
const BURST := {
	"dragon_knight_tail": ["tailsweep", 125.0], "gunslinger_w": ["flashbang", 81.0], "ninja_r": ["shadowdance", 106.0],
	"monk_r": ["quake112", 112.0], "reaper_q": ["reap119", 119.0], "colossus_w": ["earth150", 150.0], "colossus_r": ["crater137", 137.0],
	"harpooner_e": ["wave137", 137.0], "ki_master_q": ["ki62", 62.0], "mechanic_w": ["boom75", 75.0], "mechanic_r": ["orbital94", 94.0],
	"star_girl_r": ["star75", 75.0], "summoner_e": ["bonecage", 56.0],
	"blade_master_w": ["whirl81", 81.0], "fire_mage_q": ["fireburst56", 56.0], "fire_mage_w": ["pillar69", 69.0], "fire_mage_r": ["meteor137", 137.0],
	"frost_mage_r": ["zero156", 156.0], "elf_archer_w": ["thorns62", 62.0], "paladin_q": ["taunt162", 162.0],
}
## 소환하거나 자리를 옮길 때 놓을 그림
const PUFF := {"summoner_q": "summonbone", "summoner_r": "summongolem", "mechanic_q": "deploy",
	"ninja_w": "smoke", "ninja_e": "smoke", "ninja_r": "smoke", "assassin_q": "shadowstep", "assassin_r": "shadowstep"}
## 돌진한 길 위에 남는 그림: 스킬 id → [그림, 길이(맵 단위)]. 그림의 원점은 길의 한가운데다.
const PATH := {"blade_master_q": ["d_dashcut", 260.0], "blade_master_r": ["d_ilseom", 420.0], "paladin_e": ["d_charge", 300.0]}
## 소환수가 그림에 맞춰 나타나는 때(초)
const REVEAL := {"summoner_q": 0.45, "summoner_r": 0.8, "mechanic_q": 0.3}
## 상대나 자기에게 바로 거는 스킬: 맞은 자리의 작은 그림 ("" 이면 없음). 빛줄기와 덤 폭발은 쉰다.
const DIRECT := {"reaper_w": "s_soul_h", "ki_master_w": "s_ki_h", "star_girl_w": "s_star_h", "summoner_w": "s_void_h",
	"chronomancer_r": "", "saint_w": "", "star_girl_e": "s_star_h", "paladin_w": "", "assassin_r": ""}
## 따로 그린 그림이 있어 덤으로 붙던 그림을 쉬게 할 스킬
const QUIET := ["dragon_knight_e", "dragon_knight_r", "gunslinger_e", "chronomancer_e", "chronomancer_r", "chronomancer_w", "mechanic_e", "saint_e",
	"reaper_e", "ki_master_e", "colossus_e", "harpooner_w",
	"blade_master_e", "paladin_w", "assassin_e", "saint_w"]
## 투사체: 스킬 id → 그림
const SHOT := {"dragon_knight_q": "-", "dragon_knight_w": "p_breath", "gunslinger_r": "p_bullet_s", "ninja_q": "p_shuriken", "bard_q": "p_music",
	"chronomancer_q": "p_time", "harpooner_q": "p_harpoon", "harpooner_r": "p_harpoonbig", "ki_master_q": "p_ki", "mechanic_w": "p_rocket",
	"star_girl_q": "p_star", "saint_q": "p_lightarrow"}
## 투사체가 떠나는 자리 (발에서 점 단위, 오른쪽을 볼 때): [앞, 높이, 더 나아간 거리]
const LAUNCH := {
	"p_breath": [17, -24, 40], "p_bullet_s": [28, -26, 20], "p_bullet": [34, -30, 46], "p_shuriken": [34, -27, 20],
	"p_music_s": [18, -20, 20], "p_music": [14, -20, 40], "p_time_s": [38, -24, 22], "p_time": [30, -32, 48],
	"p_harpoon": [32, -20, 30], "p_harpoonbig": [34, -22, 50], "p_ki_s": [29, -24, 22], "p_ki": [34, -24, 42],
	"p_tech_s": [28, -28, 18], "p_rocket": [20, -20, 54], "p_star_s": [40, -25, 24], "p_star": [42, -24, 48],
	"p_ember_s": [38, -17, 18], "p_fireball": [36, -28, 44], "p_frost_s": [36, -18, 16], "p_icelance": [36, -29, 40],
	"p_arrow_s": [16, -26, 22], "p_windarrow": [16, -26, 46], "p_markdagger": [26, -20, 26], "p_poisondagger": [26, -20, 26],
	"p_lightarrow": [33, -36, 52], "p_light_s": [35, -28, 22], "p_wisp_s": [36, -20, 26],
}
## 맨손이나 무기로 바로 치는 기본 공격이 맞은 자리
const MELEE := {"blade_master": "s_sword_h", "paladin": "s_shield_h", "assassin": "s_slash_h", "monk": "s_fist_h", "reaper": "s_soul_h", "harpooner": "s_tide_h"}
## 영웅마다 미리 읽어 둘 그림
const WARM := {
	"dragon_knight": ["d_spear", "p_breath", "b_scale", "dragonrise", "tailsweep", "s_steel", "s_fire", "fire62a", "fire62b", "fire62c", "fire125"],
	"gunslinger": ["p_bullet_s", "p_bullet", "s_bullet", "flashbang", "rolldust"],
	"ninja": ["s_steel", "p_shuriken", "smoke", "shadowdance"],
	"monk": ["d_punch", "uppercut", "flurry", "s_fist", "quake112"],
	"reaper": ["reap119", "soulchain", "b_soul", "soulstorm", "s_soul"],
	"bard": ["p_music", "p_music_s", "s_music", "f_music", "chord60"],
	"chronomancer": ["p_time", "p_time_s", "s_time", "clock144", "rewind", "timeheal"],
	"colossus": ["w_rock", "earth150", "b_rock", "crater137", "s_earth", "u_earth", "earth94"],
	"harpooner": ["p_harpoon", "p_harpoonbig", "s_tide", "anchor", "wave137", "chainhold"],
	"ki_master": ["p_ki", "p_ki_s", "s_ki", "ki62", "d_palm", "b_ki", "kicharge"],
	"mechanic": ["p_rocket", "p_tech_s", "s_tech", "boom75", "deploy", "u_tech", "orbital94"],
	"saint": ["wings80", "b_ward", "p_lightarrow", "p_light_s", "s_light", "grace60", "u_holy", "u_heal"],
	"star_girl": ["p_star", "p_star_s", "s_star", "ribbonbind", "m_star", "star75"],
	"summoner": ["summonbone", "curse", "bonecage", "summongolem", "s_void", "p_wisp_s", "s_wisp"],
	"blade_master": ["d_dashcut", "whirl81", "b_parry", "counterflash", "d_ilseom", "s_sword"],
	"fire_mage": ["p_fireball", "p_ember_s", "fireburst56", "pillar69", "m_meteor", "meteor137", "s_ember", "f_fire", "s_fire"],
	"frost_mage": ["p_icelance", "p_frost_s", "frost100", "w_icewall", "zero156", "s_frost", "f_ice", "s_ice"],
	"elf_archer": ["p_windarrow", "p_arrow_s", "thorntrap", "thorns62", "leapleaf", "s_leaf", "f_wood", "s_wood", "wood66", "wood125"],
	"paladin": ["taunt162", "b_guardian", "d_charge", "bless75", "s_shield", "u_holy", "u_heal", "s_holy"],
	"assassin": ["p_markdagger", "p_poisondagger", "shadowstep", "execute44", "s_slash", "s_void", "s_poison"],
}

## 지금 효과를 실행하고 있는 스킬 id (SkillEffect.apply_list 가 적어 둔다)
static var now := ""


## 스킬 id 가 어느 영웅의 것인지
static func hero_of(id: String) -> String:
	return id.get_slice("_", 0) + "_" + id.get_slice("_", 1) if id.count("_") >= 2 else id.get_slice("_", 0)


## 돌진이 지나간 길. 벽에 막혀 짧게 갔으면 그림도 그만큼 짧다.
static func path(ctx, a: Vector2, b: Vector2) -> bool:
	if not PixelFx.enabled():
		return false
	if ctx.skill == null:
		return true  # 받아치기의 짧은 돌진: 검기 그림이 맡는다
	if not PATH.has(String(ctx.skill.id)):
		return false
	var own: Array = PATH[String(ctx.skill.id)]
	var far := a.distance_to(b)
	if far < 40.0:
		return true
	var foot: Vector2 = feet(ctx.caster) - ctx.caster.global_position
	var fx := PixelFx.aim(ctx.caster.get_tree(), own[0], (a + b) * 0.5 + foot, b - a)
	if fx != null:
		fx.scale *= clampf(far / float(own[1]), 0.5, 1.0)
	return fx != null


## 검성이 막아 낸 순간
static func counter(u) -> void:
	for fx in PixelFx.both(u.get_tree(), "counterflash", feet(u), 1.0, 0.05):
		fx._follow = u
		fx._off = feet(u) - u.global_position  # 바로 앞으로 뛰어들므로 처음부터 몸에 붙인다
		if u.facing.x < 0.0:
			fx.scale.x *= -1.0


static func warm(id: String) -> void:
	for n in WARM.get(id, []):
		for part in ["", "_l", "_h"]:
			PixelFx.sheet(n + part)


## 유닛의 발 자리 (맵 단위)
static func feet(u) -> Vector2:
	return u.global_position + Vector2(0, u.radius * 0.8 / View.tilt)


static func dir_of(ctx, caster) -> Vector2:
	if ctx != null and is_instance_valid(ctx.target_unit) and ctx.skill != null and ctx.skill.target_mode == Enums.TargetMode.UNIT:
		var d: Vector2 = ctx.target_unit.global_position - caster.global_position
		if d.length() > 1.0:
			return d.normalized()
	if ctx != null and ctx.direction.length() > 0.01:
		return ctx.direction.normalized()
	return caster.facing


## 스킬을 쓰는 순간. 방장과 참가자 화면이 모두 여기를 지난다. press 는 이어 누른 횟수(1부터).
static func cast(c, s, press: int) -> void:
	if not PixelFx.enabled() or s == null or not c.is_inside_tree():
		return
	var tree: SceneTree = c.get_tree()
	var ctx = c.skill_caster.last_ctx
	var dir := dir_of(ctx, c)
	var t = ctx.target_unit if ctx != null and is_instance_valid(ctx.target_unit) else null
	var id := String(s.id)
	match id:
		"blade_master_e":
			for fx in hold(c, "b_parry", 1.2, func(): return c.status.has("parry") or not c.is_inside_tree()):
				if c.facing.x < 0.0:
					fx.scale.x *= -1.0
		"elf_archer_e":
			PixelFx.both(tree, "leapleaf", feet(c))
		"paladin_w":
			hold(t if t != null else c, "b_guardian", 3.0, func(): return (t if t != null else c).health.shield_total() > 0.0)
		"paladin_r":
			PixelFx.on(c, "bless75")
		"assassin_e":
			PixelFx.both(tree, "shadowstep", feet(c))
		"assassin_r":
			if t != null:
				PixelFx.both(tree, "execute44", feet(t), 1.0, 0.05)
		"dragon_knight_q":
			PixelFx.aim(tree, "d_spear", feet(c), dir, 0.05)
		"dragon_knight_r":
			PixelFx.both(tree, "dragonrise", feet(c), 1.0, 0.3)
		"gunslinger_e":
			for fx in PixelFx.both(tree, "rolldust", feet(c)):
				if dir.x < 0.0:
					fx.scale.x *= -1.0
		"monk_q":
			if press >= 3:
				PixelFx.both(tree, "uppercut", feet(c) + dir * 90.0, 1.15, 0.04)
			else:
				PixelFx.aim(tree, "d_punch", feet(c), dir, 0.04)
		"ki_master_w":
			PixelFx.aim(tree, "d_palm", feet(c), dir, 0.04)
		"ki_master_r":
			for fx in PixelFx.both(tree, "kicharge", feet(c) + Vector2(-24.0 * signf(dir.x if dir.x != 0.0 else 1.0), 0)):
				if dir.x < 0.0:
					fx.scale.x *= -1.0
		"reaper_w":
			hold(t, "soulchain", 2.0, func(): return t.status.has("slow"))
		"star_girl_w":
			hold(t, "ribbonbind", 1.3, func(): return t.status.has("stun"))
		"summoner_w":
			hold(t, "curse", 8.0, func(): return t.status.has("curse"))
		"chronomancer_e":
			PixelFx.on(c, "rewind")
		"chronomancer_r":
			if t != null:
				PixelFx.on(t, "timeheal")
		"mechanic_e":
			for u in Targeting.in_radius(tree, c.global_position, 600.0, c.team, Enums.TargetTeam.ALLY, true):
				if u is Hero:
					PixelFx.on(u, "u_tech", 0.4)
		"saint_w":
			PixelFx.on(t if t != null else c, "grace60")
		"saint_e":
			for u in Targeting.in_radius(tree, c.global_position, 400.0, c.team, Enums.TargetTeam.ALLY, true):
				if u is Hero:
					hold(u, "b_ward", 2.5, func(): return u.health.shield_total() > 0.0)
		"bard_w":
			PixelField.scatter(tree, "f_music", c, 330.0, 1.6)
		"bard_r":
			PixelFx.both(tree, "chord60", feet(c))
			PixelField.scatter(tree, "f_music", c, 550.0, 2.0)
	# 참가자 화면에는 소환 효과가 실행되지 않으므로 여기서 놓는다
	if Net.is_client() and PUFF.has(id) and not id in ["ninja_r", "assassin_q", "assassin_r"] and ctx != null:
		var at: Vector2 = ctx.point if s.target_mode == Enums.TargetMode.POINT else c.global_position + (c.facing * 60.0 if id == "summoner_q" else Vector2.ZERO)
		if id == "summoner_q":
			for side in [-34.0, 34.0]:
				puff(tree, id, at + c.facing.orthogonal() * side, c)
		else:
			puff(tree, id, at, c)


## 소환하거나 자리를 옮긴 자리. 뼈 손은 소환술사를 가리지 않게 조금 앞에서 빠르게 솟는다.
static func puff(tree: SceneTree, id: String, at: Vector2, c) -> void:
	var bone := id == "summoner_q" and is_instance_valid(c)
	for fx in PixelFx.both(tree, PUFF[id], at + Vector2(0, 14) + (c.facing * 44.0 if bone else Vector2.ZERO), 0.8 if bone else 1.0):
		fx._rate = 1.7 if bone else 1.25 if id == "summoner_r" else 1.0


## 대상 몸에 감긴 그림. 조건이 이어지는 동안, 길어도 secs 초까지 되풀이한다.
static func hold(u, id: String, secs: float, cond := Callable()) -> Array:
	if u == null or not is_instance_valid(u) or u.is_dead or not PixelFx.enabled():
		return []
	var key := "pixel_" + id
	if u.has_meta(key):
		var alive := false
		for n in u.get_meta(key):
			if is_instance_valid(n):
				n.keep(secs, cond)
				alive = true
		if alive:
			return []
	var list: Array = []
	for fx in PixelFx.both(u.get_tree(), id, feet(u), clampf(roundf(u.radius / 22.0), 1.0, 2.0)):
		fx._follow = u
		fx.keep(secs, cond)
		list.append(fx)
	u.set_meta(key, list)
	return list


static func held(u, id: String) -> bool:
	var key := "pixel_" + id
	return u.has_meta(key) and u.get_meta(key).any(func(n): return is_instance_valid(n))


## 상대에게 바로 거는 스킬의 덤 그림(빛줄기와 폭발)을 대신한다
static func direct(s, ctx) -> bool:
	if not PixelFx.enabled() or not DIRECT.has(String(s.id)):
		return false
	var n: String = DIRECT[String(s.id)]
	if n != "":
		PixelFx.play(ctx.target_unit.get_tree(), n, feet(ctx.target_unit), true, 1.2)
	return true


## 이어지는 상대에게도 같은 그림을 감는다
static func chain(ctx, u) -> void:
	if ctx.skill != null and String(ctx.skill.id) == "star_girl_w":
		hold(u, "ribbonbind", 1.3, func(): return u.status.has("stun"))
	elif ctx.skill != null and String(ctx.skill.id) == "bard_q" and PixelFx.enabled():
		PixelFx.play(u.get_tree(), "s_music_h", feet(u), true, 1.1)


## 직선이 발동할 때. 여기서 다 그렸으면 true.
static func line(z: LineZone) -> bool:
	if not PixelFx.enabled() or z.ctx.skill == null:
		return false
	var id := String(z.ctx.skill.id)
	var c = z.ctx.caster
	var tree: SceneTree = c.get_tree()
	var spark: String = {"monk_q": "s_fist_h", "gunslinger_q": "s_bullet_h", "ki_master_r": "s_ki_h"}.get(id, "")
	if spark != "":
		for u in Targeting.on_segment(tree, z.from, z.end_point(), z.effect.width, z.ctx.team(), z.effect.affects):
			PixelFx.play(tree, spark, feet(u), true, 1.3)
	match id:
		"monk_q":
			return true
		"gunslinger_q":
			PixelZone.streak(c, z.from + z.dir * 60.0 + Vector2(0, -24), z.end_point() + Vector2(0, -24), 16.0, "bullet")
			PixelFx.fly(tree, "p_bullet", feet(c) + lift("p_bullet", z.dir), z.end_point() + Vector2(0, -24), 0.34)
			return true
		"ki_master_r":
			var a := feet(c) + Vector2(28.0 * (-1.0 if z.dir.x < 0.0 else 1.0), -25.0 / View.tilt) * PixelHero.DOT
			return PixelZone.beam(c, a, a + z.dir * (z.effect.length - 60.0), z.effect.width, "ki", 0.0)
		"colossus_q":
			# 땅이 앞으로 차례차례 갈라져 나간다
			for i in 7:
				var at := (i + 0.6) / 7.0
				PixelFx.both(tree, "earth94", z.from + z.dir * z.effect.length * at + z.dir.orthogonal() * (12.0 if i % 2 else -12.0), 0.38 + 0.03 * (i % 3), 0.035 * i)
			return true
		"dragon_knight_breath":
			_breath(tree, z)
			return true
	return false


## 용이 뿜는 불: 입에서 나온 불덩이들이 길을 따라 퍼지고, 닿은 땅에서 차례로 불길이 솟는다
static func _breath(tree: SceneTree, z: LineZone) -> void:
	var side := z.dir.orthogonal()
	var mouth: Vector2 = feet(z.ctx.caster) + Vector2(38.0 * signf(z.dir.x if z.dir.x != 0.0 else 1.0), -58.0 / View.tilt) * PixelHero.DOT
	var w: float = z.effect.width
	var len: float = z.effect.length
	for i in 11:
		var k := sin(i * 2.4) * 0.36
		PixelFx.fly(tree, "p_breath", mouth, z.from + z.dir * (len - 30.0) + side * w * k, 0.34, 0.035 * i, 0.8 + 0.12 * (i % 3))
	for i in 13:
		var along := (i + 0.9) / 13.0
		var across := sin(i * 2.4 + 0.8) * 0.3
		PixelFx.both(tree, ["fire62a", "fire62b", "fire62c"][i % 3], z.from + z.dir * len * along + side * w * across, 0.62 + 0.22 * along, 0.1 + 0.3 * along)


## 투사체가 떠나는 자리: 발에서 맵 단위로
static func lift(n: String, dir: Vector2) -> Vector2:
	var l: Array = LAUNCH[n]
	return Vector2(l[0] * (-1.0 if dir.x < 0.0 else 1.0), l[1] / View.tilt) * PixelHero.DOT + dir * float(l[2]) * PixelHero.DOT


## 한동안 남는 범위
static func zone(z: AreaZone) -> bool:
	if z.ctx.skill == null:
		return false
	match String(z.ctx.skill.id):
		"frost_mage_w":
			for fx in PixelFx.both(z.get_tree(), "frost100", z.global_position, z.effect.radius / PixelHero.DOT / 100.0):
				fx._follow = z
				fx._off = Vector2.ZERO
				fx.keep(z.effect.duration)
			PixelZone.shock(z.get_tree(), z.global_position, z.effect.radius, "ice")
			return true
		"monk_w":
			PixelFx.both(z.get_tree(), "flurry", z.global_position, z.effect.radius / PixelHero.DOT / 88.0)
			return true
		"reaper_r":
			for fx in PixelFx.both(z.get_tree(), "soulstorm", z.global_position, z.effect.radius / PixelHero.DOT / 144.0):
				fx._follow = z
				fx._off = Vector2.ZERO
				fx.keep(60.0)
			return true
	return false


## 부채꼴로 퍼지는 노래
static func cone(ctx, origin: Vector2, dir: Vector2, radius: float, angle: float) -> bool:
	if not PixelFx.enabled() or not PixelZone.gaze(ctx.caster, origin, dir.angle(), deg_to_rad(angle) * 0.5, radius, SkillFx.style_of(ctx.skill)):
		return false
	PixelField.scatter(ctx.caster.get_tree(), "f_music", ctx.caster, radius, 1.1, dir.angle(), deg_to_rad(angle) * 0.5, false)
	return true


## 소환수를 소환 그림이 피어오른 뒤에 나타나게 한다
static func reveal(m: Node, id: String) -> void:
	var v = m.get_node_or_null("Visual")
	if v == null or not PixelFx.enabled() or not REVEAL.has(id):
		return
	v.modulate.a = 0.0
	v.create_tween().tween_callback(func(): v.modulate.a = 1.0).set_delay(REVEAL[id])


## 고리에 걸린 길쭉한 쇠고리 하나. hole 은 고리 구멍의 가운데 (on 의 좌표). 그 고리의 바깥쪽 끝을 돌려준다.
static func hook(on: CanvasItem, hole: Vector2, to: Vector2) -> Vector2:
	var dots := PixelMap.dots()
	var c := (hole / dots).floor()
	var dir := ((to - hole) / dots).normalized()
	var a := dir * 0.5
	var b := dir * 8.5
	for y in range(-12, 13):
		for x in range(-12, 13):
			var p := Vector2(x, y)
			var d := p.distance_to(Geometry2D.get_closest_point_to_segment(p, a, b))
			if d > 3.3 or d < 0.8:
				continue
			var up := (p - Geometry2D.get_closest_point_to_segment(p, a, b)).dot(Vector2(-0.6, -0.8))
			on.draw_rect(Rect2((c + p) * dots, dots), Color(0.09, 0.11, 0.16) if d > 2.4 else Color(0.93, 0.96, 1.0) if up > 0.6 else Color(0.56, 0.62, 0.74))
	return (c + dir * 9.5) * dots


## 점으로 그린 쇠사슬: from 에서 to 까지 (on 의 좌표). hot 이 1 에 가까울수록 붉다.
static func links(on: CanvasItem, from: Vector2, to: Vector2, hot := 0.0, fade := 1.0, reach := INF) -> void:
	var dots := PixelMap.dots()
	var len := (to - from).length()
	var n := int(len / 9.6)
	var light := Color(0.82, 0.88, 0.94).lerp(Color(1, 0.62, 0.5), hot)
	var mid := Color(0.5, 0.58, 0.68).lerp(Color(0.85, 0.35, 0.28), hot)
	var dark := Color(0.13, 0.16, 0.22)
	var flat := absf((to - from).normalized().x) > 0.6
	for i in n:
		if fade < 1.0 and fmod(i * 0.618, 1.0) > fade:
			continue
		# 가운데가 살짝 처진 줄
		var k := (i + 0.5) / n
		if k * len > reach:
			break
		var p := (from.lerp(to, k) + Vector2(0, sin(k * PI) * minf(14.0, len * 0.05))).snapped(dots)
		if i % 2 == 0:
			var a := Vector2(4, 3) if flat else Vector2(3, 4)
			on.draw_rect(Rect2(p - (a * 0.5 + Vector2.ONE).floor() * dots, (a + Vector2(2, 2)) * dots), dark)
			on.draw_rect(Rect2(p - (a * 0.5).floor() * dots, a * dots), mid)
			on.draw_rect(Rect2(p - (a * 0.5).floor() * dots, Vector2(a.x, 1) * dots), light)
			on.draw_rect(Rect2(p, dots), dark)
		else:
			var a := Vector2(4, 1) if flat else Vector2(1, 4)
			on.draw_rect(Rect2(p - (a * 0.5 + Vector2.ONE).floor() * dots, (a + Vector2(2, 2)) * dots), dark)
			on.draw_rect(Rect2(p - (a * 0.5).floor() * dots, a * dots), light)
