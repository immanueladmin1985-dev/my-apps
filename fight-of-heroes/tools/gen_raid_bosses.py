#!/usr/bin/env python3
"""보스 레이드용 새 레이드 보스 두 마리(서리 여왕, 공허의 눈)와 졸개(얼음 파편, 거울 눈), 그 패턴 스킬을 만든다.
사용: python3 tools/gen_raid_bosses.py
모든 패턴은 위험 지역(원·직선·부채꼴)을 먼저 보여 준 뒤 발동한다. 피해 수치는 tests/sim/test_sim_raid.gd 로 맞췄다."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hero_gen  # noqa: E402
from hero_gen import ROOT, C, D, P, PI, build, dmg, skill, slow, status, monster  # noqa: E402

hero_gen.SCRIPTS["SectorZoneEffect"] = "res://scripts/skills/effects/sector_zone_effect.gd"
hero_gen.SCRIPTS["RaidAddsEffect"] = "res://scripts/skills/effects/raid_adds_effect.gd"

MAGIC = 1
SELF, UNIT, DIRECTION, POINT = 0, 1, 2, 3
CASTER, AT_POINT, TARGET, EACH_ENEMY = 0, 1, 2, 3


def sk(path_id):
    return "res://data/skills/%s.tres" % path_id


def boss_skill(id, name, glyph, desc, mode, cd, effects, rng=0.0, radius=0.0, width=0.0, ai_range=0.0, vfx="ice", sound="", lock=0.8):
    skill(id, name, glyph, desc, mode, (0,), (cd,), effects, rng=rng, radius=radius, width=width, ai_range=ai_range,
          max_rank=1, color=C(1, 0.5, 0.3, 1), vfx=vfx, sound=sound, cast_lock=float(lock))


def area(center, radius, effects, delay, color=C(0.6, 0.9, 1, 0.35)):
    return dict(cls="AreaEffect", center=center, radius=float(radius), delay=float(delay), color=color, effects=effects)


def line(length, width, delay, effects, offset=0.0, color=C(0.8, 0.3, 0.9, 0.35)):
    return dict(cls="LineZoneEffect", length=float(length), width=float(width), delay=float(delay), color=color, angle_offset=float(offset), effects=effects)


def sector(inner, outer, half, delay, effects, sweep=0.0, sweep_time=3.0, hit=0.6, sight=False):
    return dict(cls="SectorZoneEffect", inner_radius=float(inner), outer_radius=float(outer), half_angle=float(half), delay=float(delay),
                sweep=float(sweep), sweep_time=float(sweep_time), hit_interval=float(hit), need_sight=sight, effects=effects)


def adds(mid, count, distance, delay, tele_radius, tele_effects, max_alive=0, link=False, offset=0.0, color=C(0.6, 0.9, 1, 0.35)):
    return dict(cls="RaidAddsEffect", monster_id=mid, count=int(count), distance=float(distance), angle_offset=float(offset), delay=float(delay),
                telegraph_radius=float(tele_radius), telegraph_effects=tele_effects, color=color, max_alive=int(max_alive), link_hp=link)


def mod(stat, flat=0.0, pct=0.0):
    return dict(cls="StatModifier", stat=stat, flat=float(flat), percent=float(pct))


# ── 서리 여왕 ──
boss_skill("frost_prison", "얼음 감옥", "감", "주변 영웅마다 발밑에 위험 지역을 표시하고, 1.3초 뒤 피해를 주며 얼려 움직이지 못하게 합니다.",
           SELF, 8.0, [area(EACH_ENEMY, 95, [dmg((230,), MAGIC), status("freeze", (1.4,))], 1.3)], rng=760, lock=0.5, sound="ice_prison")
boss_skill("frost_beam", "서리 광선", "광", "여왕이 제자리에 서서 얼음 광선을 크게 한 바퀴 가까이 돌립니다. 광선은 여왕 발밑(초록 원 안)에는 닿지 않으니 가까이 붙으면 피할 수 있습니다.",
           DIRECTION, 16.0, [sector(190, 780, 7, 1.6, [dmg((150,), MAGIC), slow((1.5,), (0.4,))], sweep=300, sweep_time=3.6, hit=0.7)],
           rng=700, ai_range=760, lock=5.2, sound="ice_beam")
boss_skill("frost_shards", "빙결 파편", "편", "여왕 둘레 세 곳에 얼음 파편을 불러냅니다. 파편이 하나라도 남아 있으면 여왕은 얼음 보호막으로 받는 피해가 절반으로 줄어듭니다. 파편부터 부수세요.",
           SELF, 40.0, [adds("ice_shard", 3, 360, 1.6, 85, [dmg((120,), MAGIC)], max_alive=3)], ai_range=800, lock=1.0, sound="ice_shards")
boss_skill("frost_blizzard", "눈보라", "눈", "여왕 둘레 아주 넓은 곳에 눈보라를 예고하고 2.6초 뒤 큰 피해를 줍니다. 빨간 원 밖으로 멀리 달아나야 합니다.",
           SELF, 24.0, [area(CASTER, 470, [dmg((420,), MAGIC), slow((2.0,), (0.5,))], 2.6)], ai_range=470, lock=2.6, sound="blizzard")
boss_skill("frost_shards_enrage", "얼음 왕관", "왕", "분노하는 순간 둘레 네 곳에 얼음 파편을 한꺼번에 불러냅니다.",
           SELF, 1.0, [adds("ice_shard", 4, 380, 1.6, 85, [dmg((120,), MAGIC)], max_alive=4, offset=45)], lock=1.0, sound="freeze")

monster("frost_queen", display_name="서리 여왕", tier="final_boss", color=C(0.62, 0.85, 0.98, 1), glyph="빙", weapon="crown", radius=50.0,
        base_stats=D(max_hp=9500, armor=65, magic_resist=80, attack=150, attack_speed=0.85, move_speed=200),
        attack_range=380.0, is_ranged=True, projectile_speed=900.0, leash_radius=620.0,
        skills=[sk("frost_prison"), sk("frost_beam"), sk("frost_shards"), sk("frost_blizzard")], skill_min_phase=PI(0, 0, 0, 0),
        enrage_hp_ratio=0.4, enrage_modifiers=[mod("attack", 0, 0.25), mod("attack_speed", 0, 0.3)], enrage_skill=sk("frost_shards_enrage"),
        add_shield=0.5, skill_interval=2.8, xp=0.0, gold=0)
monster("ice_shard", display_name="얼음 파편", tier="elite", color=C(0.72, 0.93, 1.0, 1), glyph="편", weapon="crystal", radius=26.0,
        base_stats=D(max_hp=1000, armor=30, magic_resist=30, attack=60, attack_speed=0.6, move_speed=0),
        attack_range=450.0, is_ranged=True, projectile_speed=700.0, leash_radius=450.0, shields_boss=True, xp=40.0, gold=40)

# ── 공허의 눈 ──
LASER = [dmg((260,), MAGIC)]
boss_skill("void_laser", "공허 광선", "선", "바라보는 쪽으로 세 갈래 광선을 부채꼴로 표시하고, 1.1초 뒤 광선 위의 영웅에게 큰 마법 피해를 줍니다. 광선 사이로 피하세요.",
           DIRECTION, 7.0, [line(820, 70, 1.1, LASER, -28), line(820, 70, 1.1, LASER, 0), line(820, 70, 1.1, LASER, 28)],
           rng=800, lock=1.1, vfx="dark", sound="laser")
boss_skill("void_pull", "공허 흡입", "흡", "넓은 원을 표시하고 1.5초 뒤 그 안의 영웅을 눈 쪽으로 끌어당깁니다. 이어서 눈 가까이의 작은 원이 터집니다.",
           SELF, 15.0, [area(CASTER, 640, [dict(cls="KnockbackEffect", distance=-330.0, speed=1100.0)], 1.5, C(0.7, 0.3, 0.9, 0.3)),
                        area(CASTER, 230, [dmg((320,), MAGIC), slow((1.5,), (0.4,))], 2.4, C(0.7, 0.3, 0.9, 0.35))],
           ai_range=640, lock=2.4, vfx="dark", sound="void_pull")
boss_skill("void_gaze", "응시", "응", "한 영웅을 노려보며 넓은 부채꼴을 표시합니다. 1.6초 뒤 부채꼴 안에서 눈과 마주친 영웅은 피해를 입고 기절합니다. 눈 뒤로 돌아가거나 벽 뒤에 숨으면 피할 수 있습니다.",
           DIRECTION, 11.0, [sector(0, 780, 32, 1.6, [dmg((200,), MAGIC), status("stun", (1.6,))], sight=True)],
           rng=780, lock=1.6, vfx="dark", sound="gaze")
boss_skill("void_rain", "공허 낙하", "낙", "주변 영웅마다 발밑에 위험 지역을 표시하고 1.1초 뒤 공허 덩어리를 떨어뜨립니다. 분노한 뒤에만 씁니다.",
           SELF, 9.0, [area(EACH_ENEMY, 130, [dmg((240,), MAGIC)], 1.1, C(0.7, 0.3, 0.9, 0.35))], rng=800, lock=0.6, vfx="dark", sound="void_rain")
boss_skill("void_split", "거울 분열", "분", "체력이 절반 아래로 내려가는 순간 양옆에 거울 눈 둘을 만듭니다. 거울 눈은 본체와 체력을 나눠 써서, 어느 눈을 때려도 본체 체력이 줄어듭니다.",
           SELF, 1.0, [adds("void_mirror", 2, 420, 1.4, 100, [dmg((150,), MAGIC)], max_alive=2, link=True, offset=90, color=C(0.7, 0.3, 0.9, 0.35))],
           lock=1.4, vfx="dark", sound="mirror")
boss_skill("void_mirror_laser", "거울 광선", "거", "거울 눈이 영웅 하나를 향해 직선을 표시하고 1.2초 뒤 광선을 쏩니다.",
           DIRECTION, 6.0, [line(720, 60, 1.2, [dmg((180,), MAGIC)])], rng=700, lock=1.2, vfx="dark", sound="mirror_laser")

monster("void_eye", display_name="공허의 눈", tier="final_boss", color=C(0.42, 0.14, 0.52, 1), glyph="눈", weapon="eye", radius=54.0,
        base_stats=D(max_hp=17000, armor=60, magic_resist=75, attack=140, attack_speed=0.8, move_speed=170),
        attack_range=450.0, is_ranged=True, projectile_speed=850.0, leash_radius=620.0,
        skills=[sk("void_laser"), sk("void_pull"), sk("void_gaze"), sk("void_rain")], skill_min_phase=PI(0, 0, 0, 1),
        enrage_hp_ratio=0.5, enrage_modifiers=[mod("attack", 0, 0.2), mod("attack_speed", 0, 0.25)], enrage_skill=sk("void_split"),
        skill_interval=2.4, xp=0.0, gold=0)
monster("void_mirror", display_name="거울 눈", tier="elite", color=C(0.62, 0.32, 0.72, 1), glyph="거", weapon="eye", radius=34.0,
        base_stats=D(max_hp=15000, armor=0, magic_resist=0, attack=70, attack_speed=0.6, move_speed=0),
        attack_range=500.0, is_ranged=True, projectile_speed=800.0, leash_radius=560.0,
        skills=[sk("void_mirror_laser")], skill_interval=3.0, xp=0.0, gold=0)

print("레이드 보스 2마리, 졸개 2종, 패턴 11개")
