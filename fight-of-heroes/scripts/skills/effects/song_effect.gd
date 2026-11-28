class_name SongEffect
extends SkillEffect
## 노래 (음유시인): 시전자에게 songs 중 하나만 건다. 노래 상태는 오라(StatusEffectData.aura_*)로 주변 아군에게 효과를 준다.
## cycle 이면 다음 노래로 바꾸고(W 노래 바꾸기), 아니면 지금 노래를 다시 건다(패시브: 되살아난 뒤, 단계가 오른 뒤).
## 노래의 세기는 slot 칸 스킬의 단계(rank_power)이고, 완벽한 박자에 바꾸면 그만큼(ctx.boost) 더 세다.
## 지금 노래 번호는 시전자의 쌓기 "song" (번호 + 1) 에 남겨 두어 죽어도 잊지 않는다.

const KEY := "song"

@export var songs: Array[Resource] = []
@export var cycle: bool = true
@export var slot: int = 1
@export var rank_power: PackedFloat32Array = PackedFloat32Array([1.0, 1.25, 1.5, 1.75])


## 지금 노래 번호 (없으면 -1)
static func current_index(u) -> int:
	if u == null or not is_instance_valid(u):
		return -1
	return int(roundf(u.stack(KEY))) - 1


## 지금 걸려 있는 노래 상태 (이름 표시용). 참가자 화면에서도 상태 목록으로 알 수 있다.
static func current_status(u) -> StatusEffectData:
	if u == null or not is_instance_valid(u):
		return null
	for e in u.status.active.values():
		if e.data.id.begins_with("song_") and e.data.aura_radius > 0.0:
			return e.data
	return null


func apply(ctx: SkillContext) -> void:
	if not ctx.caster_valid() or songs.is_empty():
		return
	var c = ctx.caster
	if c.is_dead:
		return
	var idx := current_index(c)
	if cycle:
		idx = (idx + 1) % songs.size()
	elif idx < 0 or idx >= songs.size():
		idx = 0
	var song: StatusEffectData = songs[idx]
	if Net.is_client():
		if cycle and song != null:
			SkillFx.aura(c, c.global_position, song.aura_radius, "music")
		return
	var rank: int = ctx.rank
	if not cycle:
		var sc = c.get("skill_caster")
		rank = sc.ranks[slot] if sc != null else 0
	if rank <= 0 or song == null:
		return
	var power := SkillData.at(rank_power, rank)
	if cycle:
		for s in songs:
			if s != null and s != song:
				c.status.remove(s.id)
		c.set_stack(KEY, idx + 1)
		c.status.remove(song.id)
		c.status.apply(song, 3600.0, power * ctx.boost, c)
		SkillFx.aura(c, c.global_position, song.aura_radius, "music")
		SkillFx.power_up(c, "music")
	else:
		if current_index(c) < 0:
			c.set_stack(KEY, idx + 1)
		# 이미 걸려 있으면 더 센 쪽을 남긴다 (완벽한 박자로 바꾼 세기는 그대로).
		c.status.apply(song, 3600.0, power, c)
