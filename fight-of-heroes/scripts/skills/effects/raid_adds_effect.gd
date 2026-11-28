class_name RaidAddsEffect
extends SkillEffect
## 보스가 졸개(얼음 파편, 거울 눈 등)를 부른다. 시전자 둘레 정해진 자리(겨눈 방향 기준으로 고르게 나눈 각도)에
## 먼저 위험 지역을 delay 초 동안 예고하고(닿으면 telegraph_effects), 그 뒤 그 자리에 몬스터를 만든다.
## 자리는 난수를 쓰지 않으므로 와이파이 대전 참가자 화면의 예고도 같은 곳에 나온다. 몬스터는 방장만 만들고 NetSync 가 보낸다.
## 졸개는 주인 보스가 쓰러지면 함께 사라지고, 주인의 피해 배율(레이드 난이도)을 물려받는다.
## link_hp 를 켜면 졸개가 받는 피해를 주인이 대신 받는다 (체력을 나눠 쓰는 거울).

const SCENE := preload("res://scenes/monsters/monster.tscn")

@export var monster_id: String = ""
@export var count: int = 3
@export var distance: float = 380.0
## 첫 졸개의 각도(도, 겨눈 방향 기준)
@export var angle_offset: float = 0.0
@export var delay: float = 1.5
@export var telegraph_radius: float = 90.0
@export var telegraph_effects: Array[Resource] = []
@export var color: Color = Color(0.6, 0.9, 1, 0.35)
## 이 주인의 같은 졸개가 이만큼 살아 있으면 더 부르지 않는다 (0 이면 제한 없음)
@export var max_alive: int = 0
@export var link_hp: bool = false
## 졸개가 주변 적을 먼저 공격하는 거리
@export var aggro_radius: float = 520.0


func positions(ctx: SkillContext) -> Array:
	var out: Array = []
	var c: Vector2 = ctx.caster.global_position
	var base := ctx.direction.angle() + deg_to_rad(angle_offset)
	for i in maxi(1, count):
		out.append(c + Vector2.from_angle(base + TAU * i / maxf(1, count)) * distance)
	return out


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid():
		return
	var zone_effect := AreaEffect.new()
	zone_effect.radius = telegraph_radius
	zone_effect.delay = delay
	zone_effect.color = color
	zone_effect.effects.assign(telegraph_effects)
	var pts := positions(ctx)
	for p in pts:
		var zone := AreaZone.new()
		zone.setup(zone_effect, ctx, p)
		Targeting.effects_parent(ctx.caster).add_child(zone)
		zone.global_position = p
	if Net.is_client():
		return
	var caster_id: int = ctx.caster.get_instance_id()
	ctx.caster.get_tree().create_timer(delay, false).timeout.connect(func():
		var c = instance_from_id(caster_id)
		if c != null and is_instance_valid(c):
			spawn(c, pts))


## 졸개를 만든다 (시험에서도 부른다). 만든 몬스터 목록을 돌려준다.
func spawn(caster, pts: Array) -> Array:
	var out: Array = []
	if caster == null or not is_instance_valid(caster) or caster.is_dead or not caster.is_inside_tree():
		return out
	var d := DataRegistry.monster(monster_id)
	if d == null:
		push_error("졸개 데이터가 없습니다: " + monster_id)
		return out
	var alive := alive_of(caster, monster_id).size()
	for p in pts:
		if max_alive > 0 and alive >= max_alive:
			break
		var m: Monster = SCENE.instantiate()
		m.name = "%s_%d" % [monster_id, m.get_instance_id()]
		caster.get_parent().add_child(m)
		m.setup(d, p)
		m.add_to_group("raid_adds")
		m.add_owner = caster
		m.heal_on_return = false
		m.aggro_radius = aggro_radius
		m.damage_mult = caster.damage_mult if caster.get("damage_mult") != null else 1.0
		if link_hp:
			m.hp_link = caster
		alive += 1
		out.append(m)
		SkillFx.puff(caster, p, 60.0, "ice" if d.shields_boss else "dark")
	for m in out:
		m.camp_mates = out
	return out


## 주인의 살아 있는 id 졸개
static func alive_of(owner, id: String) -> Array:
	var out: Array = []
	if owner == null or not is_instance_valid(owner) or not owner.is_inside_tree():
		return out
	for m in owner.get_tree().get_nodes_in_group("raid_adds"):
		if m.add_owner == owner and not m.is_dead and m.data != null and m.data.id == id and not m.is_queued_for_deletion():
			out.append(m)
	return out
