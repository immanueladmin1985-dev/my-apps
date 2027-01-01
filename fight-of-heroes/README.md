# Fight of Heroes (가칭)

오프라인 3대3 2D 모바일 AOS 게임입니다. Godot 4.7, GDScript, 안드로이드 가로 화면용입니다.

- 설계: [docs/DESIGN.md](docs/DESIGN.md)
- PHASE 보고서: [PHASE 1](docs/PHASE1_REPORT.md), [PHASE 2](docs/PHASE2_REPORT.md), [PHASE 3](docs/PHASE3_REPORT.md), [PHASE 3 보완](docs/PHASE3B_REPORT.md), [PHASE 4](docs/PHASE4_REPORT.md), [PHASE 5](docs/PHASE5_REPORT.md), [PHASE 6](docs/PHASE6_REPORT.md), [PHASE 7](docs/PHASE7_REPORT.md), [PHASE 8](docs/PHASE8_REPORT.md), [PHASE 9](docs/PHASE9_REPORT.md), [PHASE 10](docs/PHASE10_REPORT.md), [PHASE 11](docs/PHASE11_REPORT.md), [PHASE 12](docs/PHASE12_REPORT.md), [PHASE 13](docs/PHASE13_REPORT.md), [PHASE 14](docs/PHASE14_REPORT.md)
- 영웅·맵 데이터 만들기: `python3 tools/gen_heroes2.py`(새 영웅 묶음, `tools/hero_gen.py` 를 씀), `python3 tools/gen_map2.py`(큰 맵 valley_02)

## 실행과 시험

```bash
# Godot 4.7.2 실행 파일 경로를 GODOT 에 넣는다
GODOT=/경로/godot tools/run_tests.sh            # 전체 자동 시험 (시뮬레이션과 전체 흐름 시험 포함)
GODOT=/경로/godot tools/run_tests.sh --balance --games=40   # 밸런스 측정 (영웅별 승률)
GODOT=/경로/godot tools/balance.sh 120 4       # 밸런스 측정을 프로세스 4개로 나눠 120판
GODOT=/경로/godot tools/run_tests.sh --fast     # 시뮬레이션 빼고
GODOT=/경로/godot tools/run_tests.sh --only=test_skills

# 화면 캡처 (Xvfb)
xvfb-run -a -s "-screen 0 2400x1080x24" godot --path . --rendering-driver opengl3 --windowed --resolution 2400x1080 \
  -- --screenshot=/tmp/shot.png --wait=7 --battle=blade_master [--autoplay] [--seed=3] [--size=3] [--boss_time=3 --follow_boss] [--overview] [--look=x,y] [--ping=attack]
```

시험 실행기는 20초 동안 프레임이 진행되지 않으면 멈춘 것으로 보고 실패로 끝냅니다.

전체 흐름 시험(`-- --flow_test --save_path=user://flow_test.json`)은 메인 메뉴 → 새 게임 → 경기 → 결과 → 다시 하기 → 경기 → 결과 → 메인 메뉴 → 도감·기록·설정을 실제로 진행합니다. 메뉴 화면 캡처는 `--scene=res://scenes/menu/main_menu.tscn` 처럼 화면을 지정합니다.

컴퓨터에서 실행하면 마우스로 터치를 흉내 낼 수 있고, WASD·방향키(이동), 스페이스(공격), Q/W/E/R(스킬), Ctrl+Q/W/E/R(스킬 올리기), G(모여), B(상점), 1~6(아이템 칸) 키도 쓸 수 있습니다.

내보낸 패키지 점검: `godot --headless --path . --export-pack "Linux" build/check.pck && godot --headless --main-pack build/check.pck -- --selfcheck`

## APK

`fight-of-heroes/**` 를 푸시하면 GitHub Actions(`fight-of-heroes-build.yml`)가 시험을 실행하고, 서명 전 APK 를 `fight-of-heroes-build` 브랜치에 올립니다. 서명 키는 저장소에 넣지 않고 Artifact "Fight of Heroes 서명 키"에 보관합니다.

```bash
git fetch origin +fight-of-heroes-build:refs/remotes/origin/fight-of-heroes-build
git archive origin/fight-of-heroes-build | tar -x -C <폴더>
python3 baseball-relay/tools/sign_apk.py <폴더>/fight-of-heroes-unsigned.apk <출력.apk> foh.jks <비밀번호>
```

## 데이터 추가

- 영웅: `data/heroes/<id>.tres` (HeroData) + `data/skills/<id>_q~r.tres` (SkillData). 전투 코드는 고치지 않습니다.
- 몬스터·보스: `data/monsters/<id>.tres` (MonsterData, 보스 패턴은 SkillData), 캠프 위치는 맵의 `camps` (CampData).
- 아이템: `data/items/<id>.tres` (ItemData, 재료는 `components`, 능력치는 StatModifier). AI 가 사는 순서는 HeroData 의 `ai_build`.
- 성장·경제 수치: `data/config/progression.tres`, 전투·부활: `data/config/combat.tres`.
- 스킬 효과는 `scripts/skills/effects/` 의 효과(피해, 회복, 보호막, 마나, 상태 효과, 범위, 직선 위험 지역, 투사체, 돌진, 순간이동, 소환)를 조합합니다.
- 패시브는 HeroData 의 `passive`(PassiveData: 발동 시점·조건·효과)로 적습니다.
- 임시 그림은 코드로 그립니다(`scripts/combat/unit_visual.gd`). 실제 스프라이트는 `assets/heroes/` 에 넣고 HeroData 의 `sprite_frames` 에 연결합니다.

## 그림 넣기

- 요청 프롬프트와 파일 이름: `docs/ART_PROMPTS.md`
- 받은 그림 폴더를 정리해 넣기: `python3 tools/import_art.py <그림 폴더> [--missing]` (마젠타 배경 제거, 여백 자르기, 크기 줄이기, `assets/heroes|monsters|items|backgrounds/<id>.png` 로 저장)
- 그림이 있으면 그림을, 없으면 지금처럼 도형을 그립니다 (`scripts/core/art.gd`). 코드나 데이터는 고치지 않아도 됩니다.

## 소리 만들기

- `python3 tools/gen_audio.py` 가 효과음(`assets/sounds/sfx/`)과 배경 음악(`assets/sounds/music/`)을 합성합니다. 전투와 보스 음악(`battle.ogg`, `boss.ogg`)은 사용자가 만든 곡이라 합성하지 않고, 이 스크립트를 다시 돌려도 그대로 남습니다. 스킬 소리 이름은 `data/skills/*.tres` 의 `sound` 값입니다.
- 자주 듣는 효과음 열한 개(`swing`, `bow`, `gun`, `magic`, `hit`, `fire`, `ice`, `explosion`, `slash`, `heal`, `click`)는 CC0 녹음 소리를 겹쳐 다듬은 것입니다. 만드는 법과 쓴 소리는 `tools/mix_sfx.py` 에 있고, `gen_audio.py` 는 이 파일들을 건드리지 않습니다.

## 라이선스

- 글꼴: Noto Sans KR (SIL Open Font License 1.1, `assets/fonts/OFL-NotoSansKR.txt`). 자주 쓰는 한글 2350자로 줄여서 넣었습니다.
- 녹음 효과음: CC0 1.0 (Kenney, OpenGameArt, Freesound 의 여러 제작자). https://github.com/ChrisWu132/game-sfx 에 모인 파일을 썼고, 파일별 출처는 그 저장소의 `more-sounds.json` 에 있습니다.
