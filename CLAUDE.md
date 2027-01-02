# my-apps 저장소 작업 규칙

- 저장소: https://github.com/immanueladmin1985-dev/my-apps
- 주소: https://immanueladmin1985-dev.github.io/my-apps/
- 답변은 항상 한국어로.

## 작업 원칙 (사용자 요청, 모든 일에 적용)
- 사용자가 편하고 Claude가 번거로워야 한다. 사용자에게 넘기는 것(그림 프롬프트, 붙여넣을 글, 설정 순서, 명령)은 그대로 복사·붙여넣기 하면 끝나는 완성본으로 준다.
- 공통 부분을 따로 빼서 "이것 먼저 넣고 저것 넣기"처럼 두 번 하게 하지 않는다. 공통 내용은 각 항목 안에 합쳐서, 항목 하나만 붙여넣어도 되게 만든다.
- 그렇다고 대충 주지 않는다. 사용자가 가장 적은 단계로 끝낼 수 있게 순서·개수·형식을 Claude가 미리 정리한다.

이 저장소에는 빌드 없이 브라우저에서 바로 동작하는 웹 앱(게임, 연습 도구 등)을 앱마다 폴더 하나씩 만든다. 예: `bible-marble/`, `piano/`
- 작은 앱은 HTML 파일 하나로 만들어도 된다. 커지면 `bible-marble/`처럼 `index.html` + `css/` + `js/`(일반 `<script>`, 빌드 없음)로 나눈다.
- GitHub Pages(`main` 브랜치)로 배포한다. 주소: https://immanueladmin1985-dev.github.io/my-apps/<앱 폴더>/
- 채팅에서 새 HTML 앱을 만들 때도 따로 말하지 않아도 이 저장소에 새 앱 폴더로 만들어 `main`에 올리고, 루트 앱 목록(`index.html`)과 `README.md`에 추가한다(사용자 요청).
- 파일을 만들거나 고친 뒤에는 묻지 않고 바로 커밋하고 푸시한다 (`git add -A; git commit -m "<한국어 요약>"; git push`). 푸시 후 1~2분 뒤 주소에 반영된다.
- gh 경로: `C:\Program Files\GitHub CLI\gh.exe`
- 파일을 추가·변경하면 앱의 `sw.js` 캐시 목록과 캐시 이름(버전)도 함께 고친다.
  - 말씨정원(`malssi-garden/sw.js`)은 코드(`CODE`)와 그림(`IMG`) 저장소를 나눴다. 코드만 고치면 `CODE` 버전만 올리고, 그림을 추가할 때만 `IMG` 버전을 올리고 `IMGS` 목록에 넣는다(이미 받은 그림은 다시 받지 않는다). 같은 이름의 그림을 바꿨다면 `FRESH` 목록에도 넣는다.
- 외부 라이브러리는 `vendor/`에 넣고 라이선스 파일을 같이 둔다.
- 저작권이 있는 본문(예: 개역개정 성경)은 저장소에 넣지 않는다. 사용자가 자기 파일을 불러와 기기 안에만 저장하게 한다.

## 모든 웹 앱에 기본으로 넣을 기능 (사용자 요청 사항)

새 앱을 만들거나 기존 앱을 크게 고칠 때, 따로 말하지 않아도 아래 두 기능을 반드시 넣는다.

### 1. 홈 화면 설치
- 앱 폴더에 `manifest.webmanifest`, `icon-192.png`, `icon-512.png`를 둔다. 매니페스트에는 `display: "fullscreen"`, `display_override: ["fullscreen","standalone"]`, 한국어 `name`/`short_name`, 테마 색을 넣는다. `start_url`은 넣지 않는다(Artifact 주소에서도 동작하도록).
- `<head>`에 manifest, icon, apple-touch-icon, `mobile-web-app-capable`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-title` 태그를 넣는다. Artifact로 게시하면 태그가 body로 들어가므로, 스크립트에서 이 태그들을 `document.head`로 옮긴다.
- 첫 화면(처음 실행 화면) 위쪽에 "홈 화면에 설치" 안내 배너를 띄운다. 버튼: 설치하기 / 전체화면 / 다음에. "다음에"를 누르면 기억해서 다시 띄우지 않고, 첫 화면 아래와 설정 메뉴에는 "홈 화면에 설치하기" 버튼을 계속 둔다.
- `beforeinstallprompt`를 받았으면 바로 설치 창을 띄우고, 없으면 기기별 설치 방법(아이패드·아이폰 Safari 공유 버튼, 안드로이드 크롬 ⋮ 메뉴, 삼성 인터넷 ≡ 메뉴, PC 크롬·엣지 설치 아이콘)을 안내한다.
- 홈 화면 앱으로 열렸을 때(`display-mode: standalone/fullscreen`, `navigator.standalone`)는 설치 안내와 전체화면 버튼을 숨긴다. 단, 크롬은 브라우저에서 전체화면 버튼(Fullscreen API)으로 전체화면이 되어도 `display-mode: fullscreen`을 맞다고 하므로, 처음 열렸을 때의 값을 저장해 두고 `document.fullscreenElement`가 있는 동안에는 그 저장한 값으로 판단한다(안 그러면 설치하지 않았는데 ‘홈 화면 앱으로 실행 중’이라고 나옴).

### 2. 전체화면
- 헤더에 전체화면 버튼(켜기/끄기 아이콘 전환, `fullscreenchange`·`webkitfullscreenchange` 처리)을 둔다. 게임처럼 화면을 최대한 넓게 써야 하는 화면에서는 헤더를 숨기고 전체화면 켜기·끄기를 설정 메뉴(화면)에 둔다(사용자 요청).
- 설정에 "자동 전체화면"(기본 켬)을 두고, 켜져 있으면 화면을 처음 누를 때 전체화면으로 바꾼다. 사용자가 버튼으로 직접 끈 뒤에는 자동으로 다시 켜지 않는다.
- PC(마우스·트랙패드가 주 입력인 기기)에서는 전체화면을 쓰지 않는다(사용자 요청 2026-12-14). 전체화면 버튼, 설치 배너의 전체화면 버튼, "자동 전체화면" 설정을 숨기고 자동으로 켜지도 않는다. 판단은 `function isPC(){try{return !matchMedia('(pointer: coarse)').matches&&!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent))}catch(e){return false}}`로 하고, `FS.supported()`에 `!isPC() &&`를 넣는다. 예외: 확장 모니터(TV)용 게임 화면 창처럼 PC에서 전체화면이 꼭 필요한 화면은 그대로 둔다.
- 카카오톡 안에서 열리면 기본 브라우저로 바로 넘긴다(사용자 요청 2026-12-14). 모든 앱 HTML의 `<meta charset>` 바로 아래에 같은 인라인 스크립트를 둔다: UA에 `KAKAOTALK`이 있고 https일 때 `kakaotalk://web/openExternal?url=`+`encodeURIComponent(location.href)`로 이동하고(해시까지 넘김), 카카오톡 창에는 "기본 브라우저에서 열었어요" 덮개(브라우저로 다시 열기 / 여기서 계속 쓰기)를 띄운다. `sessionStorage`의 `kt-out`으로 세 번 넘게 되풀이하지 않는다. 새 앱을 만들 때도 넣는다.
- 전체화면이 막힌 환경(iframe, 아이폰 등)에서는 버튼을 눌렀을 때 홈 화면 설치 방법을 안내한다.
- 게임처럼 오래 켜 두는 앱은 Wake Lock으로 화면이 꺼지지 않게 한다(실패해도 조용히 넘어간다).
- 전체화면이 단추가 아닌 방법(옆에서 밀어 뒤로 가기 등)으로 풀리면, 그 뒤로는 자동으로 다시 켜지 않는다(`fullscreenchange`에서 `FS.userExit = true`). 누를 때마다 다시 전체화면이 되면 화면 크기가 바뀌어 터치가 씹힌다.
- 매니페스트에 `"orientation": "any"`를 넣지 않는다. 설치한 안드로이드 앱에서 기기의 화면 회전 잠금을 무시하고 돌아간다. 방향을 꼭 고정해야 하는 앱만 `portrait`·`landscape`를 쓰고, 나머지는 `orientation`을 빼서 기기 설정을 따르게 한다.

## 그 밖의 관례
- UI 문구는 한국어로 쓰고, 휴대폰·태블릿(가로 화면 포함)을 먼저 고려한다.
- 사용자 설정과 진행 상황은 localStorage에 저장하되, 모든 읽기·쓰기를 try/catch로 감싼다.
- `alert`/`confirm`/`prompt` 대신 페이지 안의 창(모달)을 쓴다.
- 여러 기기로 하는 앱은 화면 버튼만 숨기지 말고, 상태를 바꾸는 요청마다 보낸 기기의 권한을 검사한다. 정답처럼 공개하면 안 되는 정보는 그 정보를 볼 수 있는 기기에만 보낸다.
- 커밋하기 전에 Playwright(`/opt/pw-browsers/chromium`)로 휴대폰·태블릿 크기 화면을 확인하고, 게임이라면 컴퓨터끼리 끝까지 자동 진행해서 스크립트 오류가 없는지 확인한다.

## 화면 디자인 규칙 (사용자 요청 2026-12-14)
- 새 앱이나 화면을 크게 고칠 때는 먼저 `ui/GUIDE.md`를 읽고 따른다. 제목·이름표·버튼이 두 줄로 어색하게 넘어가지 않게 하고, 이모지 아이콘·그라데이션·직접 그린 그림 같은 "AI 티"를 내지 않는다.
- 새 앱은 `<link rel="stylesheet" href="../ui/base.css">`로 공통 버튼·입력칸·시트·알림 모양을 가져오고, 앱 색은 `--ac`만 바꾼다. 이때 `sw.js` 캐시 목록에 `../ui/base.css`를 넣는다. 첫 예: `barocut/`.

## 비공개 앱 (사용자 요청)
- 사용자만 보는 앱은 이 공개 저장소에 올리지 않는다. Claude 비공개 페이지(Artifact)에 게시하고, 앱 목록(`index.html`)과 `README.md`에도 넣지 않는다.
- 다이스바운드(DICEBOUND 운명의 주사위)가 여기에 해당한다. Artifact 목록에서 "DICEBOUND · 운명의 주사위"를 찾는다. 게임 파일과 함께 개발용 파일(README, tools, tests, 원래 index.html 은 `index.dev.html`)도 그 Artifact 에 들어 있다.
- 고칠 때: Artifact 를 read 해서 파일을 작업 폴더에 받고, `index.dev.html` 을 `index.html` 로 되돌려 고치고 점검한 뒤, `python3 tools/make_artifact.py <출력 폴더>` 로 묶어 같은 Artifact URL 에 다시 게시한다(한 번에 255개까지라 두 번에 나눠 올린다). 이 저장소에는 커밋하지 않는다.
- 개인용 안드로이드 앱(APK)도 만든다: `cd tools/apk && python3 build_apk.py ../.. <출력.apk> --version-code <이전+1>`. 서명 키는 Artifact 의 `tools/apk/dicebound-release.jks.b64.txt` 와 `keystore.txt` 로 보관한다(같은 키라야 기존 앱 위에 업데이트되고 저장 기록이 남는다). APK 는 어디에도 올리지 않고 사용자에게 파일로만 준다.

## 야구 중계 알림 (`baseball-relay/`, 개인용 안드로이드 앱)
- 사용자 요청으로 이 공개 저장소에 두되, 앱 목록(`index.html`)과 `README.md`에는 넣지 않는다.
- 폰 앱(`app/`)과 갤럭시 워치 앱(`wear/`, 타일·컴플리케이션)은 applicationId `kr.immanuel.relay` 와 서명 키가 같아야 한다.
- 빌드: `baseball-relay/**` 를 main 에 푸시하면 GitHub Actions(`baseball-relay-build.yml`)가 서명 전 APK 를 `baseball-relay-build` 브랜치에 올린다. 받기: `git fetch origin baseball-relay-build:refs/remotes/origin/baseball-relay-build && git archive origin/baseball-relay-build | tar -x -C <폴더>`.
- 서명: Artifact "야구 중계 알림 서명 키"(https://claude.ai/artifact/F8xwtcNRALfnEpCGmzkgrK)에서 `relay.jks.b64.txt`, `keystore.txt` 를 받아 `python3 baseball-relay/tools/sign_apk.py <입력> <출력> relay.jks <비밀번호>`. 키는 저장소에 넣지 않는다. APK 는 사용자에게 파일로만 준다.
- 네이버 중계 API(`api-gw.sports.naver.com`)는 해외 IP(GitHub, 작업 환경)를 막는다. 응답 구조 확인은 앱의 "진단 데이터 공유" 파일로 한다. JSON 구조 지식은 `Naver.kt`, 알림 판단은 `RelayEngine.kt`(단위 테스트 있음)에 모은다.

## 하루 도우미 안드로이드 앱 (`haru-helper/android/`, 개인용)
- 웹 앱(`haru-helper/index.html`)을 WebView 로 그대로 띄운다(빌드할 때 assets 로 복사). 화면을 고치면 웹과 앱이 같이 바뀐다. 웹은 `window.HaruNative` 가 있으면 요약을 `sync` 로 보내고, 위젯·워치·알림에서 누른 동작을 `takeActions` 로 가져와 반영한다. 동작 규칙은 웹의 `applyAction` 과 `shared/java/.../Snap.kt`(단위 테스트 있음)를 함께 맞춘다.
- 폰 앱(`app/`)과 워치 앱(`wear/`)은 applicationId `kr.immanuel.haru` 와 서명 키가 같아야 한다.
- 빌드: main 에 푸시하면 `haru-helper-build.yml` 이 서명 전 APK 를 `haru-helper-build` 브랜치에 올린다. 받기: `git fetch origin +haru-helper-build:refs/remotes/origin/haru-helper-build && git archive origin/haru-helper-build | tar -x -C <폴더>`.
- 서명: Artifact "하루 도우미 서명 키"에서 `haru.jks.b64.txt`, `keystore.txt` 를 받아 `python3 baseball-relay/tools/sign_apk.py <입력> <출력> haru.jks <비밀번호>`. 키는 저장소에 넣지 않는다. APK 는 사용자에게 파일로만 준다.

## TV 한번에 (`tv-remote/`, 개인용 안드로이드 앱)
- 구글 TV(안드로이드 TV 리모컨 v2 프로토콜, 6466/6467 포트)와 헤이홈 레시피(square.hej.so 웹 대시보드의 비공식 요청)를 "모드" 하나로 묶어 실행한다. 앱 목록(`index.html`)과 `README.md`에는 넣지 않는다.
- 화면은 `app/src/main/assets/web/index.html`(WebView, `window.TvNative`), 기기 제어는 Kotlin. 구글 TV 메시지 모양은 `shared/java/.../AtvWire.kt`(파이썬 androidtvremote2 로 만든 기대값 단위 테스트 있음), 헤이홈 요청은 `Hej.kt`.
- 입구: 모드 화면, 홈 화면 위젯(앞 4개), 앱 바로가기, 빠른 설정 타일, 런처 별칭 "티비 켜기"/"티비 끄기"(제미나이 음성용), 워치 타일·앱(폰이 대신 실행).
- 폰 앱(`app/`)과 워치 앱(`wear/`)은 applicationId `kr.immanuel.tvremote` 와 서명 키가 같아야 한다.
- 빌드: main 에 푸시하면 `tv-remote-build.yml` 이 서명 전 APK 를 `tv-remote-build` 브랜치에 올린다. 받기: `git fetch origin +tv-remote-build:refs/remotes/origin/tv-remote-build && git archive origin/tv-remote-build | tar -x -C <폴더>`.
- 서명: Artifact "TV 한번에 서명 키"(https://claude.ai/artifact/3KQgLZh7twWNaF2twLVMJp)에서 `tvremote.jks.b64.txt`, `keystore.txt` 를 받아 `python3 baseball-relay/tools/sign_apk.py <입력> <출력> tvremote.jks <비밀번호>`. 키는 저장소에 넣지 않는다. APK 는 사용자에게 파일로만 준다.

## 예배 리모컨 (`worship-remote/`, 교회에서 실제 예배 중에 씀)
- 교회 컴퓨터의 예배 준비 도우미(Electron, 이 저장소에 없음)를 Firebase `wsr/{방}` 을 거쳐 조작한다. 앱 목록(`index.html`)과 `README.md`에는 넣지 않는다. 방 이름, 폰의 알림 주소, 키는 저장소와 기록에 남기지 않는다.
- 모양(2027-01): 아래 탭은 화면, 소리, 미가엘, 더 보기 네 개이고 이 네 화면은 스크롤이 없다(`body.fit`, 소리 채널은 `sndRows`만큼씩 쪽 넘김). 나머지 화면은 더 보기 안에서 같은 창으로 연다. 관리자 폰은 더 보기가 없다. 단추 몸통(`img/key*.webp` 등)과 아이콘(`img/icons.webp`, `js/icons.js`의 `ic('이름')`)은 사용자가 만들어 준 그림이라 직접 그려 넣지 않는다. 없는 아이콘은 글자로 둔다. 그림 오리기는 `tools/cut-art.py`, 입히는 모양은 `css/look.css`.
- js나 css를 고치면 `index.html`과 `sw.js`의 `?v=` 숫자와 `sw.js`의 캐시 이름을 함께 올린다(새 화면에 옛 코드가 섞이지 않게). 눈으로 보기: `tests/preview.html?frames=look`(`&w=360`, `&w=land`, `&n=more`).
- 문제 알림: 폰 화면은 `js/watch.js`, 알림 표시는 `sw.js`, 교회 컴퓨터에 넣을 부품과 약속은 `pc-kit/`(`GUIDE.md`, `watch-kit.js`), 컴퓨터가 꺼져 있을 때 보는 구글 앱스스크립트는 `pc-kit/away.gs`. 약속(명령 `watch*`, `state.watch`)을 바꾸면 네 곳과 교회 컴퓨터를 함께 고친다.
- 반주기 탭(`js/selah.js`): 폰이 셀라 반주기(S-202)와 블루투스로 바로 이어짐(안드로이드 크롬의 Web Serial). PC의 `state.selah` 가 있으면 블루투스 대신 PC로 보내고, 곡 목록과 반주기 화면도 PC에서 받는다(약속은 `pc-kit/selah/GUIDE.md`). PC와 연결하지 않아도 쓰고, 주소 끝에 `#selah` 를 붙이면 바로 열린다. 반주기는 버전 말고는 답하지 않는다(숨은 신호 259개를 실제로 보내 봄, 다시 찾지 않는다). 시험: `node worship-remote/tests/selah.test.js <jsdom 이 있는 폴더>`. 한 페이지가 기본이고 설정에서 탭으로 바꾼다. 연결 표시는 머리 줄의 `#sePill`. 음정·템포·반복은 누른 것을 세어 기억한 값이다(`MOVE`, `pc-kit/selah/selah-kit.js` 와 같아야 함). 절 이동과 건너뛰기는 셀라 쪽이 아직 안 되어 숨겨 둠(`STEP = false`, 되면 `true`). 곡 찾기는 `js/songs.js`: 셀라 회사의 목록 파일을 사용자가 폰에 받아 넣으면 셀라 곡(새찬송가, 통일찬송가, 복음성가)만 그 폰에 저장한다. 다른 기기에는 설정의 '반주기 곡 목록 보내기'로 만든 작은 파일을 넣는다. 목록 자체는 저장소에 올리지 않는다. 눈으로 보기: `tests/preview.html?frames=selah`(눕힌 것은 `&w=land`).
- 반주기(교회 컴퓨터): 예배 준비 도우미에 넣을 부품과 약속은 `pc-kit/selah/`(`GUIDE.md`, `selah-kit.js`, C# 네 파일). 시험은 `node worship-remote/tests/selah-kit.test.js`(가짜 반주기 `tests/selah-fake.cs`, mono 필요). 신호를 고치면 `js/selah.js` 와 `pc-kit/selah/Core.cs` 를 함께 고친다.
- 소리 묶음: PC(예배 준비 도우미)에 저장하고 `x32List` 답의 `grps` 로 받는다. 만들기·고치기·지우기 `x32Grp {id,n,chs,del}`(마스터만), 켜고 끄기 `x32GrpSet {id,on}`(관리자도). `grps` 가 없으면 예전 PC라 묶음 탭을 숨긴다.
- 시험: `node worship-remote/tests/kit.test.js`, `node worship-remote/tests/app.test.js <jsdom 이 있는 폴더> <예전 worship-remote 폴더>`(예전과 화면·명령이 같은지), 눈으로 보기는 `worship-remote/tests/preview.html?frames=1`(가짜 자료). 실제 방으로 시험하지 않는다.
- GitHub 예약 작업은 15분마다로 적어도 실제로는 5~8시간에 한 번만 돈다(2026-12 기록). 시각이 중요한 알림에는 쓰지 않는다.

## 우리 녹음실 (`recstudio/`, 개인용 안드로이드 앱)
- 녹음·편집·이펙트·내보내기 앱. 앱 목록(`index.html`)과 `README.md`에는 넣지 않는다. 폰 앱만 있고 인터넷 권한이 없다.
- 소리: `app/src/main/cpp/core`(C++, 안드로이드와 무관) + `device.h`(Oboe). 화면: `app/src/main/assets/web`(WebView, `window.RecNative`). 곡 편집 규칙은 `js/song.js`, 이펙트는 트랙마다 이어 붙이는 줄(`t.chain`)이고, 값의 순서는 `js/fxdefs.js`의 `FXS`와 `core/fxlib.cpp`·`core/fxmore.cpp`가 같아야 한다. 새 이펙트를 넣으면 두 곳을 함께 고친다. 첫 버전 곡(`v:1`)은 `song.js`의 `upgrade`가 바꾼다.
- 받아 온 것: `cpp/vendor/airwindows`(MIT), `assets/ir`(실제 공간의 울림, `LICENSES.txt`의 출처 표시를 앱의 '쓰인 공개 프로그램'에도 함께 둔다). `assets/web/img`의 그림은 사용자가 만들어 준 것이다.
- 눕힌 화면은 `app.css` 맨 끝의 `@media`에 모아 두었다(단추는 오른쪽 세로줄, 창은 좌우로 나눔). 컴퓨터에서 볼 때는 `recstudio/tools/preview.html`. 화면을 고치면 세운 것과 눕힌 것을 함께 본다.
- 아내분은 팬플룻을 주로 녹음한다. 소리 다듬기와 글귀를 목소리 기준으로만 만들지 않는다.
- 시험: `sh recstudio/app/src/main/cpp/tests/run.sh`(소리 엔진), `node recstudio/tools/song-test.js`(편집), 가상 폰 `FlowTest`(녹음부터 저장까지, 화면 캡처).
- `css/base.css`는 `ui/base.css`에서 인터넷 글꼴 줄만 뺀 복사본이다. `ui/base.css`를 고치면 다시 복사한다.
- 빌드: main 에 푸시하면 `recstudio-build.yml` 이 서명 전 APK, 화면 캡처(`shots/`), 시험 기록을 `recstudio-build` 브랜치에 올린다. 받기: `git fetch origin +recstudio-build:refs/remotes/origin/recstudio-build && git archive origin/recstudio-build | tar -x -C <폴더>`.
- 서명: 듀엣 채널의 프로젝트 폴더 `recstudio/signing/` 에서 `recstudio.jks.b64.txt`, `keystore.txt` 를 받아 `python3 baseball-relay/tools/sign_apk.py <입력> <출력> recstudio.jks <비밀번호>`. 키는 저장소에 넣지 않는다. APK 는 사용자에게 파일로만 준다.

## 실수 방지 (지금까지 만들고 나서 고친 것들에서 정리, 모든 앱에 기본으로 적용)
커밋하기 전에 `python3 tools/check.py` (바뀐 파일만) 또는 `python3 tools/check.py <앱 폴더>`를 돌린다. 문제가 0개여야 커밋한다.

### 코드
- `//` 주석은 줄 끝에 두지 말고 따로 한 줄에 쓴다. 한 줄로 합친 코드 뒤에 주석이 붙으면 그 뒤 코드가 통째로 사라진다(4번이나 생겼던 버그).
- 배열 항목을 여러 줄로 쓸 때 줄 끝 쉼표를 확인한다. 빠지면 `[..] [..]`가 인덱스로 읽혀 앱 전체가 멈춘다.
- `while` 반복은 반드시 끝나는 조건이 있어야 한다. 무작위로 맞을 때까지 다시 뽑는 반복 대신, 횟수를 정하고 마지막에 값을 바로잡는다.
- 새 CSS 클래스를 만들기 전에 그 이름을 앱 전체(css·js)에서 검색한다. 다른 기능에 같은 이름이 있으면 게임·기능별 접두어를 붙여 새 이름을 쓴다(예: `.gline`이 연줄과 도감 줄로 겹쳐 도감이 비스듬해졌음).
- 언어·과목·모드 목록이나 호칭(남편/아이 등)을 코드에 직접 쓰지 않는다. 목록은 한 곳(데이터)에서 가져오고, 표에 없는 값이 오면 기본값으로 넘어가게 한다. 새 모드를 넣었을 때 `obj[lang]`이 없어 깨지는 일이 많았다.

### 화면
- 캐릭터·물건 그림은 `object-fit: contain`으로 비율을 지킨다. 같은 종류 그림(화분 등)은 캔버스 크기와 물체 크기를 맞춘 그림으로 넣는다.
- flex 세로 배치 안의 스크롤 목록·격자는 `flex: none` 또는 `min-height`를 줘서 0px로 찌그러지지 않게 한다.
- 문제·질문 글은 눌러야 할 버튼 바로 위에 두고, 그림과 말풍선이 버튼·다른 그림을 가리지 않게 한다. 손님·캐릭터는 내용 옆에 겹치지 않게 둔다.
- 한 줄에 놓는 카드·아이템은 휴대폰 기준 기본 5개까지로 한다.
- 그림 위 이름표·표지판·깃발·말풍선처럼 크기가 정해진 칸에 낱말을 쓸 때는 가장 긴 낱말(일본어 문장, 중국어+병음, 긴 영어 구)로 확인한다. 짧은 낱말로만 보면 놓친다. 말씨정원은 `core.js`의 `FIT_SEL`에 칸을 넣으면 글씨가 자동으로 줄고, `node tools/textfit-check.js`로 모든 미니게임을 점검한다.
- 관리·설정처럼 내용이 많은 화면은 작은 창 대신 화면 전체를 쓰는 탭 페이지로 만들어, 탭마다 창 크기가 들쭉날쭉하지 않게 한다.
- 등장 애니메이션 중에도 버튼이 제자리에서 눌리는지 확인한다.

### 문제·보기 품질 (학습 앱)
- 보기에 정답과 같은 뜻, 같은 읽기, 같은 소리(읽어 주는 소리가 같은 것)가 들어가지 않게 한다. 짝 맞추기도 같은 소리 두 개가 한 판에 나오지 않게 한다.
- 음성은 글자의 언어에 맞는 목소리로 읽는다(한국어 화면 속 영어 낱말은 영어 목소리).

### 게임 흐름
- 하루 단위 상점 목록·과제는 날짜로 고정해 저장한다. 다시 열 때마다 바뀌면 안 된다. 다시 뽑기는 값을 올려 가며 허용한다.
- 의뢰·과제는 지금 가진 것이나 얻을 수 있는 것만 요구하고, 거절(건너뛰기) 버튼을 반드시 둔다. 진행이 막히는 상황이 없어야 한다.
- 주 버튼(가장 크게 보이는 버튼)은 되돌릴 수 없는 손해가 없는 쪽으로 둔다(예: 잡은 물고기는 "가방에 넣고 한 번 더"가 기본).
- 자원이 자동으로 쓰이면(미끼 등) 무엇이 쓰일지 미리 보여 준다.
- 재료·아이템에는 어디서 얻는지, 어디에 쓰는지 힌트를 둔다.
- 무작위 이벤트(별똥별 등)는 빈도와 하루·하룻밤 최대 횟수를 정하고, 놓쳤을 때 대신할 길을 둔다. 너무 드문 아이템은 확률을 조정해 실제로 모일 수 있는지 계산해 본다.

### 저장
- 관리자·보기 전용 창은 게임 데이터를 저장하지 않는다(같은 기기에서 게임 창과 동시에 열려 덮어쓰는 일 방지).
- 서비스 워커 캐시 버전을 올려도 이미 받은 그림을 다시 받지 않게, 코드 캐시와 그림 캐시를 나눈다.

### 그림을 만들어 달라고 요청할 때
- 사용자에게 그림 생성을 부탁할 때는 예시 그림(현재 화면 캡처나 비슷한 그림)과 프롬프트를 같이 준다. 게임 안에서 실제로 쓰일 자세·방향·배경(투명)·크기를 적는다.
- 받은 그림은 장식으로만 두지 말고 실제 게임 요소로 쓰고, 얻은 아이템은 목적지(가방 등)로 날아가는 움직임을 넣는다.

### 확인
- Playwright 점검은 휴대폰(세로)과 태블릿(가로) 두 크기에서 하고, 바꾼 화면을 실제로 열어 캡처를 직접 본다. 모드가 여러 개면(아이 모드 등) 각 모드에서 한 번씩 연다.
- 테스트용 시계 조작이나 초기 스크립트는 브라우저 컨텍스트 단위로 걸어서, 새 창·새 페이지에서도 적용되게 한다.

## 부부 가계부 (`gagyebu/`, 부부 두 사람만 쓰는 앱)
- 코드만 이 공개 저장소에 둔다(사용자가 계획에서 확인). 앱 목록(`index.html`)과 `README.md`에는 넣지 않는다.
- 실제 금액, 수입, 고정비, 이름, 이메일, 카드번호는 코드·예시·시험·커밋 메시지에 적지 않는다. 시험 숫자는 지어낸 값만 쓴다.
- 저장소는 Firestore(무료 요금제). 규칙은 `firestore.rules`이고, 두 이메일 자리는 빈 예시로 둔다. 진짜 이메일은 사용자가 `setup.html`에서 적어 콘솔에 게시한다. 규칙을 고치면 사용자가 다시 게시해야 한다.
- 내역과 한도를 쓸 때는 `logs`에 같은 내용의 기록을 함께 남겨야 규칙을 통과한다. 숨긴 내역의 가게 이름과 메모는 `secret`, 옛 이름은 `logtext`에만 둔다.
- 2단계 '예정' 화면(현금 흐름, 카드값, 할부, 받을 돈)의 수입·고정비·카드·할부·잔액은 `plan` 문서함에 `{type, v, deleted}` 꼴로 둔다. 새 설정은 `v`에 칸을 더하면 규칙을 다시 게시하지 않아도 된다. 계산은 `js/plan.js`(시험: `node gagyebu/tools/plan-test.js`), 화면은 `js/plan-ui.js`. 공휴일 표 `HOLIDAYS`는 해마다 한국천문연구원 달력자료로 더한다(지금은 2027, 2028년).
- 카드 알림은 안드로이드 앱(`android/`) → `backup/Alert.gs`(사용자 시트의 Apps Script, `js/calc.js`·`js/plan.js`와 이어 붙여 복사) → Firestore `inbox`·`tx`. 화면은 `js/alert-ui.js`, 안내는 `alert.html`. 알림 형식은 `backup/formats.json`에만 더하고 `v`를 올리면 사용자가 다시 붙여 넣지 않아도 된다(실제로 받은 형식만, 번호와 이름은 지운 모양으로). 비밀키는 폰에만 있고 저장소에는 SHA-256만 있다. `vendor/firebase/firebase.js`는 메시징과 updateDoc·deleteDoc를 넣어 다시 묶음.
- `android/`(Kotlin, 라이브러리 없음)는 가계부 화면(사이트)을 WebView로 여는 '부부 가계부' 앱이고, 카드 알림도 여기서 읽는다. 화면만 고치면 앱을 다시 설치하지 않아도 된다. 화면과 앱의 약속은 `js/native.js`(화면 → 앱 `Native.call`, 앱 → 화면 `onNative`)와 `MainActivity.kt`의 `run`이고, 이름을 바꾸면 이미 깔린 앱이 못 알아들으니 더하기만 한다.
- 구글은 WebView 로그인을 막아서, 앱은 `login.html`을 크롬으로 열고 구글 로그인 표(idToken)를 `intent://login`으로 받아 온다. WebView에서는 웹 푸시가 안 되어, 한도와 잔액 알림은 `NoticeJob`이 3시간마다와 카드 알림 뒤에 화면을 보이지 않게 열어 `notices()`로 셈한다.
- `Filter.kt`가 알림을 고르고 번호를 지움(`Alert.gs`의 `pass_`·`mask_`와 같아야 함). KB Pay 앱(`com.kbcard.cxh.appcard`)은 실제 글을 몰라 넓게 받고, 서버가 못 읽으면 폰의 '읽지 못한 KB Pay 알림'에 남긴다. `Box.kt`는 쌓고 보냄(답에 GAGYEBU가 있어야 지움). 문자 권한은 쓰지 않는다.
- main에 푸시하면 `gagyebu-alert-build.yml`이 단위 시험과 가상 폰 시험(안드로이드 11, 14, Firebase 에뮬레이터)을 하고 서명 전 APK를 `gagyebu-alert-build` 브랜치에 올린다(11의 결과는 `gagyebu-alert-check`). 서명 키는 프로젝트 폴더 `gagyebu/signing/`에만 둔다. 설치 파일은 사용자에게 파일로만 준다.
- 시트 자동 백업은 `backup/Code.gs`(사용자 시트에 붙은 Apps Script, 날마다 새벽 3시쯤 Firestore를 읽어 사본을 적음)이고 안내는 `backup.html`. 고치면 사용자가 다시 붙여 넣어야 한다.
- 계산은 `js/calc.js`(시험: `node gagyebu/tools/calc-test.js`), 저장은 `js/store.js`, 화면은 `js/app.js`. Firebase는 모듈판에서 쓰는 것만 esbuild로 묶은 `vendor/firebase/firebase.js`(13.5.1, 전역 `FB`).
