class_name SkillEffect
extends Resource
## 스킬 효과 하나. apply(ctx) 는 ctx.target_unit 에게 적용된다.
## 범위·투사체·돌진 효과는 맞은 유닛마다 하위 효과 목록을 실행한다.


func apply(_ctx: SkillContext) -> void:
	pass


static func apply_list(effects: Array, ctx: SkillContext) -> void:
	var client := Net.is_client()
	var was := PixelSkill.now
	PixelSkill.now = String(ctx.skill.id) if ctx.skill != null else ""
	for e in effects:
		if e is SkillEffect:
			# 와이파이 대전 참가자는 보이는 것(범위·투사체·직선·난사·벽·돌진·순간이동·작살·정지 지대·닻·사슬·되감기·지나온 길·노래·부채꼴·도약·보스 부채꼴·졸개 예고 효과)만 실행한다.
			# 그 효과들도 참가자 화면에서는 그림만 그리고, 피해·상태·자리는 방장이 정한다.
			if client and not (e is AreaEffect or e is ProjectileEffect or e is LineZoneEffect or e is BarrageEffect or e is WallEffect or e is DashEffect or e is TeleportEffect
					or e is HarpoonEffect or e is TimeFieldEffect or e is AnchorEffect or e is TetherEffect or e is RewindEffect or e is TrailEffect or e is SectorZoneEffect or e is RaidAddsEffect or _client_visual(e)):
				continue
			e.apply(ctx)
	PixelSkill.now = was


## 음유시인·거신의 효과 중 참가자 화면에서도 그림만 그리는 것 (상태 변화는 방장만 한다)
static func _client_visual(e) -> bool:
	return e is ChainEffect or e is ConeEffect or e is SongEffect or e is LeapEffect


static func scaled(ctx: SkillContext, base: PackedFloat32Array, ad_ratio: float, ap_ratio: float) -> float:
	var v := SkillData.at(base, ctx.rank)
	if ctx.caster_valid():
		v += ad_ratio * ctx.caster.stats.get_stat("attack") + ap_ratio * ctx.caster.stats.get_stat("ability_power")
	return v
