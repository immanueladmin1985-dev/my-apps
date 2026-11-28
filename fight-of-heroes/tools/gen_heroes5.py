#!/usr/bin/env python3
"""새 영웅 2명: 음유시인(bard, 노래·박자 지원)과 거신(colossus, 커지는 탱커), 그리고 그 상태 효과 데이터를 만든다.
새 효과: SongEffect(노래), ConeEffect(부채꼴), LeapEffect(도약). 새 상태: 침묵(SILENCE), 오라(aura_*), 피해 미루기(defer_time).
사용: python3 tools/gen_heroes5.py   (여러 번 돌려도 결과가 같다. 만든 뒤에는 data/*.tres 를 직접 고쳐도 된다.)"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_gen import ROOT, C, P, area, build, dmg, hero, proj, slow, st, status, stun  # noqa: E402

# kind: STUN0 SLOW1 DOT2 STAT_BUFF3 HASTE4 HOT5 MOT6 STEALTH7 TAUNT8 SILENCE9 / affects: 0 ENEMY 1 ALLY


def sfile(id, name, kind, color, mods=(), **more):
    f = dict(id=id, display_name=name, kind=kind, color=C(*color), tick_interval=0.5, damage_type=1)
    if mods:
        f["stat_modifiers"] = [dict(cls="StatModifier", stat=a, flat=float(b), percent=float(c)) for a, b, c in mods]
    f.update(more)
    build(os.path.join(ROOT, "status", id + ".tres"), "StatusEffectData", f)


def song(id, name, color, buff, magnitude, ap=0.0):
    sfile(id, name, 3, color, aura_status=st(buff), aura_radius=550.0, aura_affects=1, aura_magnitude=float(magnitude),
          aura_ap_ratio=float(ap), aura_interval=0.5)


MARCH = (0.45, 0.85, 1.0, 1)
REQUIEM = (0.5, 1.0, 0.6, 1)
WAR = (1.0, 0.45, 0.35, 1)

# ── 노래가 아군에게 거는 효과 (오라 세기가 그대로 세기가 된다) ──
sfile("song_march_buff", "행진곡", 4, MARCH)
sfile("song_requiem_buff", "진혼곡", 5, REQUIEM)
sfile("song_war_buff", "전쟁가", 3, WAR, [("attack_speed", 0, 1.0)], mods_scale_by_magnitude=True)
# ── 음유시인에게 걸리는 노래 (한 번에 하나) ──
song("song_march", "행진곡", MARCH, "song_march_buff", 0.12)
song("song_requiem", "진혼곡", REQUIEM, "song_requiem_buff", 8.0, ap=0.03)
song("song_war", "전쟁가", WAR, "song_war_buff", 0.12)
# ── 앙코르: 노래 세기 3배 + 주변 적 둔화 ──
sfile("encore_slow", "앙코르 둔화", 1, (0.75, 0.5, 1.0, 1))
sfile("encore", "앙코르", 3, (1.0, 0.85, 0.4, 1), aura_mult=3.0, aura_status=st("encore_slow"), aura_radius=550.0, aura_affects=0,
      aura_magnitude=0.3, aura_interval=0.5, visual_tint=C(1.0, 0.9, 0.5, 0.25))
# ── 침묵 / 바위 피부 ──
sfile("silence", "침묵", 9, (0.7, 0.45, 1.0, 1))
sfile("stone_skin", "바위 피부", 3, (0.7, 0.62, 0.5, 1), [("armor", 15, 0), ("magic_resist", 15, 0)], defer_time=3.0,
      visual_tint=C(0.62, 0.56, 0.5, 0.55))

SONGS = [st("song_march"), st("song_requiem"), st("song_war")]
MAGE_G = dict(max_hp=72, max_mp=32, attack=2.5, ability_power=5, armor=2.8, magic_resist=1.5, attack_speed=0.015, hp_regen=0.25, mp_regen=0.2)
TANK_G = dict(max_hp=90, max_mp=25, attack=3.5, armor=3.8, magic_resist=1.8, attack_speed=0.015, hp_regen=0.35, mp_regen=0.15)
AP = ["mage_boots", "chrono_scepter", "spirit_king_robe", "immortal_amulet", "archmage_crown", "dragon_shield"]
TANK = ["plated_boots", "guardian_plate", "spirit_king_robe", "dragon_shield", "conqueror_axe", "immortal_amulet"]

# target mode: 0 SELF 1 UNIT 2 DIRECTION 3 POINT / team: 0 ENEMY 1 ALLY / ai: 0 OFFENSE 1 ENGAGE 2 DEFENSE 3 ESCAPE 4 SUPPORT 5 SUMMON 6 SONG
# area center: 0 CASTER 1 POINT 2 TARGET / damage type: 0 물리 1 마법

# ── 음유시인: 박자에 맞춰 노래를 바꿔 부르며 아군을 북돋우는 원거리 지원형 ──
hero("bard", "음유시인", "노래 오라 지원", 3, "떠돌이 악사. 류트 한 대로 행진곡·진혼곡·전쟁가를 바꿔 부르며 아군의 발걸음과 숨과 칼끝을 박자에 맞춘다.",
     (0.85, 0.55, 0.95), "음", "staff",
     dict(max_hp=650, max_mp=400, attack=48, ability_power=40, armor=24, magic_resist=30, attack_speed=0.75, move_speed=232, hp_regen=2.4, mp_regen=3.6),
     MAGE_G, 450, True, "support", AP,
     dict(id="rhythm", display_name="박자",
          description="1초마다 박자가 옵니다(발밑 고리와 공격 버튼이 박자에 맞춰 부풉니다). 박자 0.2초 안에 쓴 스킬은 완벽한 박자가 되어 피해·지속시간·회복이 40% 늘어납니다. 노래는 죽어도 잊지 않고, 되살아나면 다시 부릅니다.",
          trigger="periodic", interval=1.0,
          effects=[dict(cls="SongEffect", songs=SONGS, cycle=False, slot=1, rank_power=P(1.0, 1.25, 1.5, 1.75))]),
     [dict(name="음표 화살", glyph="음", desc="음표를 쏴 처음 맞은 적에게 마법 피해를 줍니다. 음표는 근처의 다른 적에게 두 번까지 튕겨 가며 피해를 줍니다.",
           mode=2, mana_cost=(45,), cd=(7, 6.5, 6, 5.5), rng=700, width=40,
           effects=[proj([dmg((75, 110, 145, 180), 1, ap=0.5),
                          dict(cls="ChainEffect", radius=380.0, bounces=2, effects=[dmg((55, 80, 105, 130), 1, ap=0.35)])], speed=1300, width=40, color=C(0.95, 0.75, 1, 1))],
           vfx="music", sound="holy", color=C(0.9, 0.65, 1, 1)),
      dict(name="노래 바꾸기", glyph="노", desc="부르는 노래를 행진곡 → 진혼곡 → 전쟁가 순서로 바꿉니다. 주변(550) 아군은 행진곡이면 이동 속도가 12~21%, 진혼곡이면 초당 체력 8~14(주문력 비례 추가), 전쟁가면 공격 속도가 12~21% 오릅니다. 완벽한 박자에 바꾸면 그 노래가 40% 더 셉니다.",
           mode=0, mana_cost=(0,), cd=(2,), radius=550,
           effects=[dict(cls="SongEffect", songs=SONGS, cycle=True, slot=1, rank_power=P(1.0, 1.25, 1.5, 1.75))],
           ai=6, vfx="music", sound="heal", color=C(0.8, 0.7, 1, 1)),
      dict(name="불협화음", glyph="불", desc="앞쪽 부채꼴로 귀를 찢는 불협화음을 내 마법 피해를 주고, 1.2초 동안 침묵시켜 스킬을 못 쓰게 하며(기본 공격은 할 수 있음) 둔화시킵니다.",
           mode=2, mana_cost=(60,), cd=(12, 11.5, 11, 10.5), rng=420, width=120, ai_range=400,
           effects=[dict(cls="ConeEffect", radius=420.0, angle=70.0, affects=0, color=C(0.75, 0.45, 1.0, 0.4),
                         effects=[dmg((60, 95, 130, 165), 1, ap=0.45), status("silence", (1.2,)), slow((1.2,), (0.2,))])],
           vfx="music", sound="dark", color=C(0.75, 0.45, 1, 1)),
      dict(name="앙코르", glyph="앙", desc="주변(550) 적에게 음파로 마법 피해를 주고, 4초 동안 지금 부르는 노래의 효과를 3배로 키우며 주변 적을 30% 둔화시킵니다. 완벽한 박자에 쓰면 5.6초 동안 이어집니다.",
           mode=0, mana_cost=(100,), cd=(75, 65, 55), radius=550, max_rank=3, ai_range=500,
           effects=[area(0, 550, [dmg((100, 160, 220), 1, ap=0.5)], color=C(1, 0.85, 0.5, 0.25)), status("encore", (4.0,), to_caster=True)],
           vfx="music", sound="holy", color=C(1, 0.85, 0.45, 1))],
     prio=(0, 2, 1), aggr=0.4, avfx="music",
     extra=dict(beat_interval=1.0, beat_window=0.2, beat_bonus=0.4))

# ── 거신: 싸울수록 몸이 커지는 바위 거인 탱커 ──
hero("colossus", "거신", "성장형 탱커", 2, "산이 깨어나 걸어 나온 바위 거인. 쓰러뜨린 적과 짐승의 힘을 받아 싸울수록 몸집이 불어나고, 땅을 갈라 길을 막는다.",
     (0.65, 0.58, 0.48), "거", "fist",
     dict(max_hp=800, max_mp=280, attack=60, armor=38, magic_resist=32, attack_speed=0.78, move_speed=222, hp_regen=3.6, mp_regen=2.5),
     TANK_G, 70, False, "fighter", TANK,
     dict(id="growth", display_name="성장",
          description="적 영웅을 처치하거나 도우면 1, 몬스터 5마리를 잡으면 1 성장합니다(최대 20). 성장 1 마다 최대 체력 +40, 방어력 +2, 몸 크기 +2%(최대 1.35배)이고, 거인의 도약 범위가 넓어집니다. 죽어도 줄지 않습니다.",
          trigger="always", effects=[]),
     [dict(name="땅 가르기", glyph="땅", desc="앞으로 땅을 길게 가릅니다. 0.4초 뒤 갈라진 곳의 적에게 물리 피해를 주고 0.6초 동안 띄워 올리며(기절), 솟아오른 바위가 1.5초 동안 길을 막습니다.",
           mode=2, mana_cost=(50,), cd=(10, 9.5, 9, 8.5), rng=650, width=100, ai_range=600,
           effects=[dict(cls="LineZoneEffect", length=650.0, width=100.0, delay=0.4, affects=0, color=C(0.75, 0.55, 0.3, 0.4),
                         effects=[dmg((70, 105, 140, 175), 0, ad=0.6), stun((0.6,))]),
                    dict(cls="WallEffect", length=520.0, thickness=26.0, duration=P(1.5), style="earth", along=True, forward=340.0, delay=0.45)],
           vfx="earth", sound="slam", color=C(0.8, 0.62, 0.4, 1)),
      dict(name="짓밟기", glyph="짓", desc="땅을 세게 짓밟아 주변 적에게 물리 피해를 주고 1.5초 동안 35% 둔화시킵니다. 피해는 거신의 최대 체력의 4%만큼 더해집니다.",
           mode=0, mana_cost=(45,), cd=(7, 6.5, 6, 5.5), radius=240, ai_range=220,
           effects=[area(0, 240, [dmg((40, 65, 90, 115), 0, ad=0.3) | dict(max_hp_ratio=0.04), slow((1.5,), (0.35,))])],
           vfx="earth", sound="punch", color=C(0.75, 0.6, 0.45, 1)),
      dict(name="바위 피부", glyph="바", desc="3초 동안 몸을 바위로 덮어 방어력·마법 저항력이 15 오르고, 받는 피해의 30/35/40/45%를 바로 받지 않고 3초에 걸쳐 나눠 받습니다.",
           mode=0, mana_cost=(50,), cd=(15, 14, 13, 12),
           effects=[status("stone_skin", (3.0,), (0.3, 0.35, 0.4, 0.45), to_caster=True)],
           ai=2, vfx="earth", sound="shield", color=C(0.7, 0.62, 0.5, 1)),
      dict(name="거인의 도약", glyph="도", desc="벽을 넘어 지정한 곳으로 크게 뛰어올라 내려앉으며, 주변 적에게 물리 피해를 주고 바깥으로 밀쳐낸 뒤 1초 동안 기절시킵니다. 범위는 성장 1 마다 넓어집니다(220 + 성장 × 5).",
           mode=3, mana_cost=(100,), cd=(80, 70, 60), rng=650, radius=220, max_rank=3,
           effects=[dict(cls="LeapEffect", duration=0.6, height=140.0, radius=220.0, radius_per_stack=5.0, style="earth",
                         land_effects=[dmg((120, 190, 260), 0, ad=0.5) | dict(max_hp_ratio=0.05),
                                       dict(cls="KnockbackEffect", distance=220.0, speed=1100.0, from_point=True), stun((1.0,))])],
           ai=1, ai_range=650, vfx="earth", sound="explosion", color=C(0.8, 0.6, 0.4, 1))],
     prio=(1, 0, 2), aggr=0.7,
     extra=dict(gauge_name="성장", gauge_max=20.0, gauge_on_kill=1.0, gauge_on_assist=1.0, gauge_on_monster_kill=0.2, gauge_decay=0.0,
                gauge_keep_on_death=1.0, gauge_color=C(0.55, 0.85, 0.55, 1), gauge_scale_per=0.02, gauge_scale_max=1.35,
                gauge_mods=[dict(cls="StatModifier", stat="max_hp", flat=40.0, percent=0.0), dict(cls="StatModifier", stat="armor", flat=2.0, percent=0.0)]))

print("만든 영웅: bard, colossus")
