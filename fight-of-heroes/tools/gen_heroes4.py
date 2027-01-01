#!/usr/bin/env python3
"""새 영웅 2명: 시간술사(chronomancer), 작살 사냥꾼(harpooner) 과 그 상태 효과 데이터를 만든다.
다른 영웅 파일은 건드리지 않는다. 여러 번 돌려도 결과가 같다.
사용: python3 tools/gen_heroes4.py"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_gen import C, P, area, dmg, heal, hero, proj, slow, st, status, status_file, stun  # noqa: E402


def knock(distance, speed=1200.0, from_point=False):
    return dict(cls="KnockbackEffect", distance=float(distance), speed=float(speed), from_point=from_point)


def if_status(sid, effects, consume=False):
    return dict(cls="IfStatusEffect", status_id=sid, consume=consume, effects=list(effects))


# ── 상태 효과 ── kind: STUN0 SLOW1 DOT2 STAT_BUFF3 HASTE4 HOT5 MOT6 STEALTH7 TAUNT8
status_file("time_crack", "시간 균열", 3, (0.45, 0.9, 0.85, 1))
status_file("time_slow", "느려진 시간", 3, (0.5, 0.85, 0.95, 1), [("attack_speed", 0, -0.4)], tint=(0.5, 0.9, 1, 0.25))
status_file("rewind_guard", "시간 역행", 3, (1, 0.9, 0.55, 1), tint=(1, 0.95, 0.6, 0.22))
status_file("hunted", "사냥감", 3, (0.95, 0.45, 0.3, 1))
# 묶은 유닛(작살 사냥꾼)에게 받는 피해 +20%: 상태 파일에 source_damage_amp 를 넣는다 (status_file 에는 없는 항목)
status_file("deep_tether", "심해의 사슬", 3, (0.3, 0.6, 0.9, 1))
_p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "status", "deep_tether.tres")
_t = open(_p, encoding="utf-8").read().rstrip("\n") + "\nsource_damage_amp = 0.2\n"
open(_p, "w", encoding="utf-8").write(_t)

MAGE_G = dict(max_hp=72, max_mp=32, attack=2.5, ability_power=5, armor=2.8, magic_resist=1.5, attack_speed=0.015, hp_regen=0.25, mp_regen=0.2)
MELEE_G = dict(max_hp=88, max_mp=25, attack=4, armor=3.6, magic_resist=1.6, attack_speed=0.02, hp_regen=0.3, mp_regen=0.15)
AP = ["mage_boots", "chrono_scepter", "archmage_crown", "immortal_amulet", "spirit_king_robe", "dragon_shield"]
BRUISER = ["plated_boots", "blood_blade", "guardian_plate", "conqueror_axe", "spirit_king_robe", "hero_sword"]
TIME = C(0.5, 0.9, 0.85, 1)
TIDE = C(0.4, 0.65, 0.9, 1)

# target mode: 0 SELF 1 UNIT 2 DIRECTION 3 POINT / team: 0 ENEMY 1 ALLY / ai: 0 OFFENSE 1 ENGAGE 2 DEF 3 ESCAPE 4 SUPPORT 5 SUMMON
# area center: 0 CASTER 1 POINT 2 TARGET / damage type: 0 물리 1 마법

# ── 시간술사: 시간을 늦추고 되감아 아군을 살리는 지원 마법사 ──
hero("chronomancer", "시간술사", "시간 조작 지원 마법사", 3,
     "부서진 시계탑에서 깨어난 마지막 시간지기. 흐르는 시간을 늦추고, 되감고, 쓰러질 운명을 한 번 비껴가게 만든다.",
     (0.4, 0.78, 0.82), "시", "staff",
     dict(max_hp=630, max_mp=400, attack=46, ability_power=44, armor=22, magic_resist=30, attack_speed=0.75, move_speed=226, hp_regen=2.3, mp_regen=3.6),
     MAGE_G, 420, True, "support", AP,
     dict(id="afterimage", display_name="잔상",
          description="지나온 길과 3초 전 자리에 잔상이 남아 되감기로 돌아갈 곳을 보여 줍니다(같은 팀에게만 보임). 시간 균열이 남은 적을 기본 공격으로 맞히면 균열이 깨지며 추가 마법 피해를 주고 1초 동안 30% 둔화시킵니다.",
          trigger="attack_hit", every=1,
          effects=[if_status("time_crack", [dmg((40, 65, 90, 115), 1, ap=0.35), slow((1.0,), (0.3,))], consume=True)]),
     [dict(name="시간 탄환", glyph="탄", desc="천천히 날아가는 시간의 구슬을 쏩니다. 처음 맞은 적에게 마법 피해를 주고 1.5초 동안 30% 둔화시키며, 4초 동안 시간 균열을 남깁니다.",
           mode=2, mana_cost=(50,), cd=(7, 6.5, 6, 5.5), rng=800, width=56,
           effects=[proj([dmg((70, 110, 150, 190), 1, ap=0.6), slow((1.5,), (0.3,)), status("time_crack", (4,))], speed=700, width=56)],
           ai_range=760, vfx="time", sound="time_bolt", color=TIME),
      dict(name="정지 지대", glyph="정",
           desc="지정한 곳에 2.5초 동안 시간이 느리게 흐르는 지대를 만듭니다. 펼칠 때 마법 피해를 주고(시간 균열이 남은 적은 50% 더), 지대 안의 적은 이동 속도가 55%, 공격 속도가 40% 느려집니다. 적이 쏜 투사체도 지대 안에서는 아주 느리게 날아갑니다.",
           mode=3, mana_cost=(80,), cd=(15, 14, 13, 12), rng=650, radius=230,
           effects=[area(1, 230, [dmg((50, 80, 110, 140), 1, ap=0.4) | dict(status_bonus_id="time_crack", status_bonus=0.5)]),
                    dict(cls="TimeFieldEffect", radius=230.0, duration=P(2.5), tick_interval=0.25, at_point=True, projectile_mult=0.3,
                         effects=[slow((0.4,), (0.55,)), status("time_slow", (0.4,))])],
           vfx="time", sound="time_field", color=TIME),
      dict(name="되감기", glyph="되",
           desc="3초 전에 있던 자리로 되돌아가고, 그때보다 잃은 체력의 50/60/70/80%를 되찾습니다. 몸에 걸린 둔화가 풀리고, 따라오던 기본 공격은 빗나갑니다.",
           mode=0, mana_cost=(60,), cd=(18, 16.5, 15, 13.5),
           effects=[dict(cls="RewindEffect", seconds=3.0, hp_restore=P(0.5, 0.6, 0.7, 0.8), cleanse=True, to_caster=True)],
           ai=2, vfx="time", sound="rewind", color=TIME),
      dict(name="시간 역행", glyph="역",
           desc="아군 한 명(자신 포함)의 체력을 회복시키고 5초 동안 시간을 붙잡아 둡니다. 그동안 쓰러질 피해를 받으면 한 번 쓰러지지 않고 3초 전의 자리와 체력으로 되돌아갑니다(되돌아간 체력은 최대 체력의 25~60%).",
           mode=1, team=1, mana_cost=(100,), cd=(90, 75, 60), rng=700, max_rank=3,
           effects=[heal((80, 130, 180), ap=0.4), status("rewind_guard", (5,))],
           ai=4, vfx="time", sound="time_reverse", color=C(1, 0.9, 0.55, 1))],
     prio=(0, 1, 2), aggr=0.4, pspeed=950.0, avfx="time",
     extra=dict(afterimage_seconds=3.0))

# ── 작살 사냥꾼: 작살로 끌어오고 사슬로 묶어 놓아주지 않는 근접 전사 ──
hero("harpooner", "작살 사냥꾼", "끌어당기는 사슬 전사", 2,
     "폭풍 바다에서 괴물을 사냥하던 작살잡이. 사슬 작살로 먹잇감을 끌어오고, 닻으로 묶어 도망칠 길을 막는다.",
     (0.3, 0.55, 0.72), "작", "spear",
     dict(max_hp=690, max_mp=300, attack=58, armor=32, magic_resist=28, attack_speed=0.82, move_speed=232, hp_regen=3.1, mp_regen=2.5),
     MELEE_G, 90, False, "fighter", BRUISER,
     dict(id="quarry", display_name="사냥감",
          description="작살 던지기·심해의 포획에 맞은 적은 4초 동안 사냥감이 됩니다. 사냥감을 기본 공격으로 맞히면 대상 최대 체력의 3~6%(레벨에 따라)만큼 추가 물리 피해를 줍니다(몬스터에게는 최대 120).",
          trigger="attack_hit", every=1,
          effects=[if_status("hunted", [dmg((10, 15, 20, 25), 0) | dict(target_max_hp=P(0.03, 0.04, 0.05, 0.06), max_hp_cap=120.0)])]),
     [dict(name="작살 던지기", glyph="작",
           desc="사슬 작살을 던져 처음 맞은 적에게 물리 피해를 주고 사냥꾼 앞까지 끌어당기며 4초 동안 사냥감으로 만듭니다. 적 대신 벽이나 기둥에 꽂히면 사슬을 당겨 그곳까지 날아갑니다.",
           mode=2, mana_cost=(55,), cd=(12, 11, 10, 9), rng=750, width=40,
           effects=[dict(cls="HarpoonEffect", speed=1500.0, width=40.0, grapple=True, grapple_speed=1600.0,
                         effects=[dmg((70, 110, 150, 190), 0, ad=0.8), status("hunted", (4,)), knock(-700, speed=1500), slow((1.0,), (0.3,))], wall_effects=[])],
           ai_range=700, vfx="tide", sound="harpoon", color=TIDE),
      dict(name="닻 내리기", glyph="닻",
           desc="발밑에 닻을 내려 주변 적에게 물리 피해를 주고 사슬로 묶습니다. 묶인 적이 3초 안에 닻 둘레 밖으로 나가면 닻 쪽으로 홱 끌려오며 물리 피해를 받고 0.8초 동안 기절합니다.",
           mode=0, mana_cost=(65,), cd=(14, 13, 12, 11), radius=300,
           effects=[dict(cls="AnchorEffect", radius=300.0, duration=P(3.0), at_point=False, yank_depth=0.45, yank_speed=1500.0,
                         effects=[dmg((50, 80, 110, 140), 0, ad=0.5)],
                         yank_effects=[dmg((60, 90, 120, 150), 0, ad=0.5), stun((0.8,))])],
           ai_range=250, vfx="tide", sound="anchor", color=TIDE),
      dict(name="갈고리 회전", glyph="회",
           desc="사슬을 크게 휘돌려 주변 적에게 물리 피해를 주고 1초 동안 35% 둔화시킵니다. 맞힌 적 하나마다 작살 던지기의 재사용 대기시간이 1초(영웅이면 2초) 줄어듭니다.",
           mode=0, mana_cost=(40,), cd=(8, 7.5, 7, 6.5), radius=220,
           effects=[area(0, 220, [dmg((60, 90, 120, 150), 0, ad=0.6), slow((1.0,), (0.35,)), dict(cls="CooldownEffect", slot=0, amount=1.0, hero_mult=2.0)])],
           ai_range=200, vfx="tide", sound="chain_spin", color=TIDE),
      dict(name="심해의 포획", glyph="포",
           desc="아주 멀리 거대한 작살을 던져 처음 맞은 적에게 큰 물리 피해를 주고 4초 동안 사슬로 묶습니다. 묶인 적은 사냥꾼에게서 300보다 멀어질 수 없고 사냥꾼에게 받는 피해가 20% 늘어납니다. 4초 안에 다시 누르면 사슬을 잡아당겨 적을 땅에 내리꽂아 물리 피해를 주고 1~1.4초 동안 기절시킵니다.",
           mode=2, mana_cost=(100,), cd=(80, 65, 50), rng=1100, width=54, max_rank=3,
           effects=[dict(cls="HarpoonEffect", speed=1800.0, width=54.0, grapple=False,
                         effects=[dmg((150, 230, 310), 0, ad=0.9), status("hunted", (4,)), status("deep_tether", (4,)),
                                  dict(cls="TetherEffect", max_distance=300.0, duration=P(4.0), status_id="deep_tether")])],
           recast_effects=[dict(cls="MarkTargetEffect", status_id="deep_tether", ally=False, consume=True,
                                effects=[knock(-400, speed=1600), dmg((100, 160, 220), 0, ad=0.6), stun((1.0, 1.2, 1.4))])],
           recast_window=4.0, recast_requires="mark:deep_tether",
           ai_range=1000, vfx="tide", sound="harpoon_big", color=C(0.3, 0.55, 0.85, 1))],
     prio=(0, 2, 1), aggr=0.65)

print("만든 영웅: chronomancer, harpooner")
