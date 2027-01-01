# 말씨정원 작업 규칙 (루트 CLAUDE.md 와 함께 적용)

## 캐시 (sw.js)
- 코드만 고치면 `CODE` 버전만 올린다. 그림을 추가하면 `IMG` 버전을 올리고 `IMGS`에 넣는다. 같은 이름의 그림을 바꿨으면 `FRESH`에도 넣는다.

## 언어·과목
- 언어 목록은 `M.langList()`로 가져온다. 아이 모드 과목(`math`/`kor`/`ken`)은 일반 언어와 데이터 모양이 다르므로, 언어별 표(DECO, NUM, 소원, 주문 팁 등)를 새로 만들면 표에 없는 언어일 때의 기본값을 꼭 둔다.
- `kor`/`math`에서 아이템·물고기 이름은 한국어 이름을 쓴다(`nameOf()`, `nm()` 참고).
- 보기 만들기는 lesson.js `options()`와 `matchSet()`, 미니게임은 minigames.js `words()`를 거친다. 같은 소리(`snd()`)·같은 정답(k) 걸러 내기를 우회하지 않는다.

## 바로 채점 (lesson.js, 2027-01-01)
- 보기가 있는 문제(`q.opts`)는 누르면 바로 채점한다(설정 "누르면 바로 채점", `P.set.tapCheck`, 기본 켬). 이때 `#oCheck`(확인)는 만들지 않고 보기 소리도 내지 않는다. 끄면 고르고 확인을 누르는 방식이다. 문장 만들기·받아쓰기(`#bCheck`)는 늘 확인을 누른다.
- 맞으면 `autoNext()`가 정답 소리가 끝나고 글을 읽을 만큼 지난 뒤 넘긴다. 틀리면 '계속'을 눌러야 넘어간다. `S.wait`를 비우면 저절로 넘어가지 않는다(다시 듣기, 그만하기 창).
- 화면이 바뀌는 순간의 누르기는 `hush(ms)`로 막는다. 자동으로 넘어가는 화면을 더 만들면 같이 쓴다.

## 그림
- 화분 그림은 220×240 캔버스, 화분 너비 160에 맞춰 넣는다.
- 캐릭터·탈것 합성 그림 이름은 `rd-<탈것>-<캐릭터>-<방향>` 규칙을 따른다.
- 단추·상태 아이콘은 `img/ui/`의 그림을 쓴다(이름 목록은 `tools/icon-sheets.json`). 코드에서는 `M.ic('ic-…')`로 넣고, 화면 글자 속 이모지는 `core.js`의 `IC_ALL` 표에 있으면 자동으로 그림으로 바뀐다. 배우는 낱말 그림이 나오는 곳(`IC_LEARN`: 레슨·미니게임·배틀)은 단추 아이콘만 바꾸고, 바꾸면 안 되는 곳은 `data-noicon`을 붙인다. 마을 캔버스의 `emoji()`도 같은 표로 그림을 그린다.

## 마을 바닥과 나무 (`js/ground.js`, 2026-12-30)
- 바닥(풀밭·길·광장·물·모래·꽃밭)은 `M.paintGround`가 한 번에 그리고 world.js `drawGround()`가 부른다. 길을 깔 때마다 다시 그리므로, 배치와 상관없는 모양은 `keep()`으로 한 번만 계산한다. 예전 `tile-*.png`는 쓰지 않는다.
- 나무·과일나무·덤불은 world.js `seasonArt()`가 철마다 `img/w/n/` 그림을 고른다(`-w`는 눈 덮인 것, 과일나무는 겨울에도 열매가 보인다). 꽃 포기는 `fl-<이름>0·1`.
- 나무 그림은 원래 나무(`t-*`·`ft-*`·`d-bush*`)의 외곽선·색을 동물 캐릭터에 맞춘 것이다. 새 나무도 굵은 진갈색 외곽선, 큰 덩어리, 서너 단계 명암으로 맞춘다(잎을 한 장씩 그린 것과 하트·소용돌이 모양은 사용자가 싫어함). 바닥에는 둥근 알갱이가 빽빽한 무늬를 쓰지 않는다. 만드는 도구는 프로젝트 폴더 `malssi-garden/village-redraw/v4/src/`.

## 효과음
- 기본 분위기는 `garden`(정원, `sfx/garden/`, Stable Audio 3 로 만든 소리, 2026-12-22). 정원에는 ok·bad·win·coin·tap 만 있고(core.js `GARDEN_HAS`), 나머지 소리는 `sfx/cute/` 것을 쓴다. 예전 기본은 `cute`(아기자기, fastmotion SFX Kit CC0). `M.sfx(이름, 크기)`. 기본 이름(ok·bad·pop·merge·coin·win·tap) 말고 cast·splash·reel·catch·sparkle·whoosh·poof·bell·page·boing·step 은 cute 에만 있고, 다른 분위기에서는 core.js `SFX_MORE`의 대신할 소리로 난다. 새 소리 파일을 넣으면 sw.js 목록에도 넣는다.
- 배경음악: 곡은 `sfx/music/`에 두고 core.js `TRACKS`에 적는다. 정원 곡 3곡(`garden1` Stable Audio 3, 끝과 처음이 이어지는 50초라 `loop: true`로 두 번 돌고 3초 겹침 / `garden2`·`garden3` 제미나이 Lyria 3)과 제미나이 계절·행사 곡 9곡(밤 `night`, 비 `rain`, 설날 `newyear` lv3, 크리스마스 `xmas`(`xmasdeco`, 12월) lv2, 추석 `chuseok`(`songpyeon`) lv2, 겨울 `winter` lv1(눈 오는 날은 `wx: 'snow'`로도), 봄·여름·가을 lv1). 제미나이 곡은 원곡을 끝까지 한 번 틀고(사용자 요청 2027-01-01), 끝이 작아지기 시작하는 `tail`초 전에 다음 곡(같은 곡이면 처음부터)을 겹쳐 시작한다. 고르기: 밤 → 날씨 → 달력(겹치면 lv 큰 곡이 3번에 2번) 곡이 맞으면 4번에 3번, 나머지는 정원 곡. `M.bgmPick()`·`M.bgmState()`로 시험한다. 메모리 때문에 다음 곡은 넘어가기 30초 전에 32kHz로 풀고, 지금·다음 곡 말고는 버린다. 정원 곡은 sw.js `IMGS`에 넣어 미리 받고, 나머지는 처음 필요할 때 받는다(sw.js `isAsset`가 `sfx/music/`을 한 번만 받으므로, 곡 파일을 바꾸면 이름을 바꾼다). 배우기 지도(`learn`)와 마을(`garden`) 탭에서만 Web Audio 로 재생하고(`M.curTab()`), `in-lesson`·`in-mini`·`#fishing`·`#digGame`·`#bbattle` 중에는 끄며 돌아오면 듣던 자리부터. 주민이 말할 때(speechSynthesis)는 줄인다. 설정 `P.set.bgm`(기본 켬), `P.set.bgmVol`(0.1·0.2·0.35). 새 전체 화면 놀이를 만들면 `bgmWanted`에 넣는다. 곡 프롬프트와 원본은 프로젝트 폴더 `malssi-garden/audio/`.

## 게임 규칙
- 낚시: 화면 전체 장면(js/fishing.js scene)에서 왼쪽 단추로 장비·미끼를 고르고, 오른쪽 아래 큰 단추가 던지기 → 당기기 → 꾹 눌러 감기로 바뀐다. 줄 팽팽함은 단추 둘레 원. 잡은 뒤 주 버튼은 "가방에 넣고 계속 낚시하기"이고, 다시 던지는 것은 사용자가 직접 누른다(장비·미끼를 바꿀 수 있게 자동으로 던지지 않는다). 미끼로는 ★1, 값 60 이하, 많이 가진 물고기부터 쓰고, 다음에 쓸 물고기를 미끼 창에 보여 준다.
- 가게(garden.js): 가방(`g.bag`) 속 물건도 의뢰·작업대 재료로 센다(`count()`→`bagCount()`, `takeItems()`는 밭 → 보관함 → 가방 순). 가방에서 🔒 잠근 물건(`lk: 1`)은 쓰지 않는다. 가방에 있는 재료는 의뢰 카드에 작은 가방 표시가 붙는다. 의뢰 카드 이름줄에는 이름과 ♥숫자만 둔다(부탁은 손님 머리 위 ❗로 알린다).
- 가게 스타일(`AWNS`의 4·5번째 칸)마다 혜택이 있고, 지금 쓰는 스타일 것만 적용한다(`awnBoost`: 의뢰 보상, `sellBoost`: 팔기).
- 상점: 하루 목록은 `x.marketLine`에 저장하고(판매 표시 포함), 다시 뽑기는 하루 100×2^n.
- 희귀 의뢰: 가진 희귀 아이템만 요구하고(`ownedRares()`), 못 채우는 의뢰는 `ensureOrders()`가 바꾸며, ✕ 거절 버튼을 둔다.

## 클래스 이름
- 미니게임·기능마다 접두어를 쓴다(예: 연날리기 `gk…`, 퍼레이드 `gp…`, 카페 `wc…`). 새 클래스는 앱 전체에서 이름을 검색한 뒤 만든다.

## 관리자 모드
- `?admin`으로 열면 `M.adminOnly`가 켜지고 `M.save`가 동작하지 않는다. 관리 화면에서 게임 데이터를 바꾸는 코드를 넣지 않는다(가족 서버에 요청만 보낸다).

## 가족·마스터·친구 (서버: Firebase Realtime Database, 규칙은 `firebase-rules.json`)
- 권한 단계: 마스터(운영자, `masters/<uid>` 에 비밀번호를 올려 규칙이 `masterKey` 와 비교) > 관리자(가족의 `role: 'husband'`) > 배우는 사람(`role: 'wife'`, 한 가족에 여러 명).
- 관리자가 `families/<fid>/share`(`all`/`study`/`name`)로 마스터에게 보여 줄 범위를 정한다. `state`(선물·쿠폰·일기 포함)는 `all`일 때만, `pub`(공부 요약)는 `name`이 아닐 때만 마스터가 읽는다. 숨길 내용을 새로 올릴 때는 `pub` 에 넣지 않는다.
- 친구만 쓰는 사람은 관리자 없는 "혼자 가족"(`M.Family.createSolo`)을 만들어 마스터가 관리한다.
- 친구(`js/social.js`): `fpins` → `people/<uid>/freq` → `friends/<a>/<b>`, 알림은 `finbox/<받는 사람>`, 놀러 가기는 `visits/<주인>`(ok·pos·emote·game·vis), 채팅은 `chats/<uid_uid>`.
- 친구 마을 방문 중(`M.friendVisit`)에는 의뢰(부탁 보상·요리 주문·게시판)를 막고, 주민 놀이는 레벨과 상관없이 연습으로 연다. 얻은 것은 손님 자기 기록에 들어간다.
- 같이 놀기는 놀이 자리(`family/game` 또는 `visits/<주인>/game`)를 `M.Family.invite(type, {path, opp, name})` 로 고른다.
- 규칙을 고치면 `scratchpad/fbemu` 같은 곳에서 Firebase 에뮬레이터(`firebase emulators:start --only database`, 네임스페이스 `<project>-default-rtdb`)로 허용·거부 시험을 돌린다. 브라우저 시험은 `__FBMOCK` 을 에뮬레이터에 붙이고 Chromium 을 `--disable-features=BlockInsecurePrivateNetworkRequests,LocalNetworkAccessChecks` 로 띄운다.
- Firebase 를 거치면 빈 배열이 사라진다. 서버에서 받은 값의 배열은 항상 `|| []` 로 받는다.
- 서버 백업: 가족·친구를 쓰는 사람의 기록 전체를 `backups/<uid>`에 5분에 한 번(앱을 내릴 때는 바로) 올린다(`M.Family.backup`). 내용은 본인과 복구 중인 새 기기만 읽고, 마스터는 `people/<uid>/bk`(시각·크기)만 본다.
- 복구: 마스터 창 › 사람 › "복구 핀 만들기"가 `rpins/<핀>`(30분)을 만든다. 새 기기에서 "핀으로 기록 받기"에 넣으면 `restores/<새 uid>`에 핀을 적고 백업을 읽어 기록을 바꾼 뒤, 가족 자리(`members`)와 친구(`friends`)를 새 uid로 옮기고 예전 사람에 `people/<예전 uid>/moved`를 단다(`useTransfer`·`moveLinks`). 기록 옮기기 핀(`pins`, `same:1`)도 같은 길로 친구까지 옮긴다.
- 규칙에서 `'pins/' + 값` 처럼 값을 이어 붙일 때 그 값이 없으면 오류가 나서 규칙 전체가 거부된다. 반드시 `newData.child('pin').isString() &&` 처럼 먼저 확인한다.
- 핀을 다른 칸에 넣으면(`nopin`) `M.Family.pinHint`가 어떤 핀인지(기록·가족·친구) 찾아 넣을 곳을 알려 준다.
- 기록 조정: 마스터 창 › 사람 › 🛠️ 기록 조정(`M.Master.adjust`)에서 레벨(`t:'lv'`: 가게·펫·집·곤충), 강의 진도(`t:'prog'`: 과정별로 앞에서 n단계까지, `M.progTracks`·`M.progSet`), 우편 선물(`t:'mail'`)을 `families/<fid>/cmds/<uid>`에 `by:'master'`로 보낸다. 그 폰의 `apply`가 반영하고, 지금 값은 state 의 `glv·plv·hlv·blv·pg`로 보여 준다. 같은 요청이 두 번 와도 `cmdDone`이 한 번만 반영한다.
- 우체통(`extras.js`): 편지 `m.seen`(우체통을 열면 켜짐)으로 새 편지 표시를 끄고, 받지 않은 선물 상자(`kind:'gift'`)만 받을 때까지 표시를 남긴다. 편지마다 지우기 단추와 "읽은 편지 모두 지우기"가 있고, 받지 않은 선물 상자는 12통 정리에서 지우지 않는다. 선물 물건은 `M.giftInfo`·`M.giftGive`·`M.giftCatalog`(종류: `M.GIFT_KINDS`)로 다룬다.

## 신고하기 (`js/report.js`)
- 설정의 "🐞 이상한 곳 신고하기"와 미니게임·땅굴·같이 놀기 머리줄, 낚시·곤충 배틀 화면의 🐞 단추(`data-report`)가 화면을 찍어(`vendor/html2canvas`, 그림은 jpeg 55만 자 이하) 글과 함께 `reports/<push id>`에 올린다. 신고한 사람만 자기 신고를 읽고, 마스터는 전부 읽고 바꾼다.
- 보상: 보내면 30코인(하루 3번까지). 마스터가 "고쳤어요 · 선물 고르기"를 누르면 코인·꽃포인트·물과 물건(`M.giftCatalog`)을 골라 `reports/<id>`에 `st: 'fixed'`, `gift: { coins, fp, water, items:[{k,id,n}] }`로 적고, 다음 접속 때 `M.Report.check()`가 그 선물을 준다(`P.reports.mine`). `gift`가 없는 예전 신고는 100코인.
- 마스터 창 "🐞 신고" 탭에서 모아 보고, "모두 복사"(글)나 "파일로 받기"(그림 포함 JSON)로 Claude 에게 넘긴다. 작업 환경에서는 Firebase 에 직접 접속할 수 없으니 사용자가 붙여 넣은 글이나 파일로 정리한다.

## 마을 꾸미기·칭호·주간 목표·별자리 (`js/village2.js`)
- 마을 꾸미기: 장식 목록은 `DECO`(가게 코인 / 별 공방 별의 조각 / 대회 트로피 / 눈사람). 기록은 `P.vdeco {own, at:[{id,x,y}]}`. world.js `decoApply()`가 OBJ·SOLID 에 넣고, `decoCanPlace()`가 풀밭·광장 빈칸인지와 길이 막히지 않는지(마을 가운데에서 걸어갈 수 있는 칸 수 비교) 본다. 친구·배우자가 놀러 오면 `vis.deco`로 같은 장식을 본다.
- 꾸미기 모드(`M.decoStart`): `body.dcedit`로 위·아래 메뉴와 마을 단추를 숨긴다. 칸을 누르면 바로 놓지 않고 world.js `ghost`(반투명 미리보기, 초록·빨강 칸)를 띄우고, 막대의 "여기에 놓기"·화살표·같은 칸 한 번 더 누르기로 놓는다.
- 시설 모양 바꾸기: 광장 우체통·가로등·벤치·분수·우물·이정표와 주민 우체통(world.js OBJ 의 `skin` 자리 이름)은 장식 상자의 장식 하나로 모양만 바꾼다(`P.vdeco.skin`, `SKIN_GROUPS`, `M.decoSkinSheet`). 하는 일(우체통 열기 등)은 그대로. 친구에게는 `vis.skin`으로 보인다.
- 마을 오른쪽 알림 단추(루돌프·대회·생일·주간 목표·눈사람·별자리 등 `.wsb.chip`)와 부탁 있는 주민 얼굴은 events.js `newsFold()`가 "🔔 소식" 단추 하나로 모으고, 누르면 창에 모아 보여 준다. 새 알림 단추도 `.wsb.chip`으로 만들면 자동으로 모인다.
- 칭호: `TITLES`(도감 절반·전부, 대회, 별자리, 연속 공부, 눈사람, 주간 목표, 장식). 고른 칭호는 `people/<uid>/tt`, 방문 위치 `tt`로 친구에게 보인다.
- 주간 목표: 내 주간 레슨 수를 `people/<uid>/wk {w, l}`로 올리고, 친구 것과 더해 게이지를 채운다(목표 = 10×사람 수, 20~150). 선물은 각자 한 번(`P.wgoal`).
- 주말 대회: 친구 기록은 `people/<uid>/cup {now, last}`. 끝난 대회는 나·배우자·친구 순위로 1~3등에게 트로피 장식(`dc-trophy-*`)과 상금을 준다(`P.cupWins`).
- 날씨: 비 오는 날만 나오는 곤충은 `BUGS`의 네 번째 칸 `'rain'`(청개구리·민달팽이), 무지개 날만 나오는 물고기는 `FISH`의 `wx:'rainbow'`(무지개 물고기). 눈 오는 날 풀밭 눈뭉치 3개로 눈사람 장식을 만든다.
- 별자리: 밤(20~5시, 날씨 상관없음) 하룻밤 한 번. 별을 눌러 찾고 하늘 낱말 퀴즈(`SKYW`, 아이 과목은 그림 고르기)를 풀면 별의 조각을 준다. 수첩은 박물관 카드.
- 새 장식 그림은 `dc-<이름>.png`(img/w)로 넣고 `DECO`에 줄을 더한다(`cat`: nature·rest·play·light·build·stall·season, 그림 가로가 1.7칸을 넘으면 `w: 2`). 불빛 장식은 world.js 밤 불빛 목록에도 넣는다. 투명 그림판은 scratchpad 의 `slicea.sheet()`, 체크무늬 바탕은 `slice2.sheet()` + `despeck.py`로 자른다.

## 루돌프의 겨울 (`js/rudolph.js`, 12월 1일 ~ 1월 15일)
- `M.rudolphOpen()` 기간에 world.js `rudyBuild()`가 광장에서 가까운 빈 풀밭 3×2칸(둘레 한 칸도 비어 있고, 길을 막지 않고, 내가 놓은 장식 자리가 아닌 곳)에 루돌프의 집(`h-rudolph`)을 짓고, 루돌프(`npcs` 중 `ev: true`, 그림 `ch-rudolph-front/back/side/happy/sit/jump`)가 산책한다. 누르면 `M.rudolphShop()`.
- 방울(`P.rudolf.bell`)은 선물 배달(xmas.js, 듣기)·굴뚝 배달(`chimney`, 읽기)에서 점수 10점마다 1개(한 판 최대 8개) + 그날 첫 판 3개, 상점의 "오늘의 방울" 3개. 하루 최대 `DAY_MAX`(36). 친구 마을 방문 중에는 주지 않는다.
- 놀이는 `M.rudolphGame(id)`로 연다. minigames.js `finish`는 `m.who`(손님이 아닌 얼굴)·`m.face`·`m.after`(덧붙는 보상 글)를 받는다.
- 방울로 바꾸는 것: 크리스마스 가구(home.js `FURN`의 `xf-*`, 마지막 칸이 방울 값, 가구 분류 `xmas`), 겨울 장식(village2.js `DECO`의 `kind: 'bell'`), 크리스마스 음식(`M.XFOODS`, `P.rudolf.food`, 먹이 주기 창 아래), 벽지(`WALLS[6]`, `bell: 30`). 코인으로는 살 수 없고, 기간 밖에는 안내만 한다. 너구리 장터에는 `f.bell` 가구를 올리지 않는다.

## 네팔어와 "적게 쓰는 말" (`js/data-ne.js`)
- `window.LANGS.ne`는 `rare: 1`(처음 화면에서 '언어 더 보기'를 눌러야 보이고, 처음 고를 때 소리 들어 보기 창이 뜬다), `nospeak: 1`(따라 말하기 문제 없음)이다. 배우기 화면 위쪽 그림 `img/bg-map-<언어>.png`가 있으면 `scene: 1`(없으면 영어 그림이 나온다). 비슷한 말을 더 넣을 때도 이 두 값을 쓰고 `M.ADULT_LANGS`(roles.js)에 넣는다.
- 배우기 화면 위쪽 언어 줄은 `M.myLangs()`(고른 말 `P.set.langs`, 고른 적이 없으면 `M.MAIN_LANGS` 세 가지)만 보인다. 고르는 창은 app.js `langSheet()`, 소리 확인은 `soundCheck()`, 소리 없이 배우기는 `P.set.mute[언어]`(`M.ttsOK`가 거짓이 되어 듣기 문제가 빠진다).
- `data-ne.js`는 자동으로 만든 파일이다. 낱말·문장 원본과 만드는 코드(`draft-source.txt`, 둘째 묶음 `more-source.txt`, 교회 묶음 `church-source.txt`, `letters-source.txt`, `gen.py`)는 프로젝트 폴더 `malssi-garden/nepali/`에 있다. 한글 발음은 로마자 표기에서 규칙으로 바꾸므로 원본을 고치고 다시 만든다.
- 회화 단원은 제목이 `회화 · `로 시작한다. '바로 쓰는 인사' 단원이 회화 맨 앞에 온다. 대답 고르기 오답에서 어느 자리에나 맞는 안부말은 data.js `NE_ANY`로 뺀다(새 장면에 그런 말을 넣으면 여기에도 더한다).
- '교회' 칸(수준 `CH`, 단원 제목이 `교회 · `로 시작)은 네팔 분들께 전도할 때 쓰는 말이다. 네팔어를 고른 모두에게 보이고 앞 단계와 상관없이 시작한다(app.js `gr`). 교회 장면의 대답은 다른 회화 장면의 오답과, 배우지 않은 사람의 카페 놀이에는 나오지 않는다. 세배 놀이의 네팔어 새해 인사는 `window.NE.sebae`에 있다.
- `window.NE_R`: 문장 조각 → 한글 발음. `M.fz(글, 'ne')`가 낱말 아래에 발음을 단다(설정 `P.set.neRead`). 읽기를 따로 붙이지 않던 자리는 `M.tz`를 쓴다. 글자 단계에서는 `M.noRead`로 끈다.
- `window.NE`: 놀이·마을에서 쓰는 말(숫자, 시각, 주문, 날씨, 주민 인사, 반대말). 물고기·재료처럼 네팔어 이름이 없는 물건은 한국어로 나온다.
- 네팔 글자는 `Array.from`이나 `split('')`으로 나누지 말고 `M.chars(글, 언어)`로 나눈다(모음표가 떨어진다). 놀이에 쓸 조각은 `M.neUnits(낱말)`: 글자 단계를 10개 끝내기 전에는 한글 발음을, 그 뒤에는 네팔 글자를 쓴다.
- 네팔 글자(म)와 낱말(म 나)은 모양이 같아서 `M.itemKey`가 글자 단계 것에 `~`를 붙인다.

## 이번 주 주제 (`js/weektopic.js`, 2027-01-04부터)
- 광장 게시판 맨 위 칸이다. `TOPICS`의 첫 주제가 `START` 주에 열리고 월요일마다 하나씩 넘어가며, 끝까지 가면 처음부터 다시 돈다. 돌기 시작한 뒤에는 중간에 끼워 넣지 말고 맨 뒤에 더한다(길이가 바뀌면 `weekNo % 길이`가 달라지므로 첫 바퀴가 끝나는 2027-01-25 전에 더하는 것이 좋다).
- 새 주제에는 ja·zh·en·ken·ne를 모두 적는다(`has()`가 한 주제라도 빠진 과목은 칸을 감춘다). 네팔어 새 낱말의 한글 발음은 `NR`에 적는다. 일본어 문장은 `M.fz`로 후리가나를 확인한다(十一時·朝ご飯처럼 잘못 읽는 말이 있다).
- 레슨은 lesson.js를 그대로 쓰는 숨은 단계(`st.topic`)라서 `P.prog`·`P.last`에 적지 않는다. 기록은 `P.wtopic[주 시작일]`이고, 코인 150은 언어와 상관없이 한 주에 한 번이다(`paid`).
