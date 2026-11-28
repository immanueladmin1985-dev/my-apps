#!/usr/bin/env python3
"""영웅 밸런스 배율을 생성된 영웅 데이터(data/heroes/*.tres)에 덧씌운다.

영웅 생성기(gen_heroes2.py → gen_heroes3.py → gen_heroes4.py → gen_heroes5.py)를 돌린 뒤 마지막에 돌린다.
기본·성장 능력치의 체력·공격력·주문력에 아래 배율을 곱한다. 이미 적용한 파일은 표시(; balance)를 보고 건너뛴다.
밸런스 측정(tools/balance.sh) 결과를 보고 배율만 고친다.
"""
import os
import re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "heroes")
MARK = "; balance 1.20.0"

# 1.20.0 측정(80판): 닌자 75%, 소환술사 73%, 무투가 73%, 작살 63%, 총잡이 62%, 사신 62% /
# 성녀 20%, 암살자 23%, 마법소녀 25%, 검성 30%, 용기사 36%, 성기사 38%
BALANCE = {
    "ninja": {"max_hp": 0.92, "attack": 0.92},
    "summoner": {"max_hp": 0.92, "ability_power": 0.88},
    "monk": {"attack": 0.94},
    "harpooner": {"attack": 0.95},
    "gunslinger": {"attack": 0.96},
    "reaper": {"attack": 0.96},
    "saint": {"max_hp": 1.12, "ability_power": 1.12},
    "assassin": {"max_hp": 1.06, "attack": 1.10},
    "star_girl": {"max_hp": 1.10, "ability_power": 1.10},
    "blade_master": {"max_hp": 1.08, "attack": 1.06},
    "dragon_knight": {"max_hp": 1.06, "attack": 1.04},
    "paladin": {"max_hp": 1.06},
}


def scale_block(text: str, block: str, mults: dict) -> str:
    m = re.search(r"^%s = \{\n(.*?)\n\}" % block, text, re.S | re.M)
    if not m:
        return text
    body = m.group(1)
    for stat, k in mults.items():
        body = re.sub(r'("%s": )([0-9.]+)' % stat, lambda mm: "%s%s" % (mm.group(1), round(float(mm.group(2)) * k, 2)), body)
    return text[:m.start(1)] + body + text[m.end(1):]


def main() -> None:
    for hid, mults in BALANCE.items():
        path = os.path.join(ROOT, hid + ".tres")
        if not os.path.exists(path):
            print("없음:", hid)
            continue
        text = open(path, encoding="utf-8").read()
        if MARK in text:
            print("이미 적용:", hid)
            continue
        text = scale_block(text, "base_stats", mults)
        text = scale_block(text, "growth_stats", mults)
        lines = text.split("\n", 1)
        text = lines[0] + "\n" + MARK + "\n" + lines[1]
        open(path, "w", encoding="utf-8").write(text)
        print("적용:", hid, mults)


if __name__ == "__main__":
    main()
