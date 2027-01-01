# 예배 준비 도우미(PC)에 문제 알림 넣기

폰 리모컨(`worship-remote/`) 쪽은 만들어져 있습니다. 이 문서는 교회 컴퓨터의 **예배 준비 도우미(Electron)** 에 넣을 부분의 약속입니다.
사용자가 확인한 계획(2027-01-01): 방송 점검, 카메라 점검, 요일과 시각은 리모컨에서 정하기, 컴퓨터가 꺼져 있을 때는 밖에서 점검하기.

## 지킬 것

- 점검은 **보기만** 합니다. OBS의 장면, 소스, 설정, 방송 상태를 바꾸는 요청(`Set…`, `Start…`, `Stop…`, `Toggle…`, `Create…`)을 보내지 않습니다.
- 지금 되는 것(폰 연결, 명령, 요일 예약, 끄기 막기)은 그대로 둡니다. 예배 중에는 설치하거나 다시 켜지 않습니다.
- `tools/remote-rules.json`(Firebase 규칙)은 바꾸지 않아도 되게 만들었습니다. 먼저 규칙을 읽고 아래 약속이 모두 통과하는지 확인합니다(특히 `cmd` 의 `a` 길이 1,000자 안팎, `res` 의 `m`, `state` 의 `j` 길이 제한). 막히는 것이 있으면 사용자에게 무엇이 막히는지 먼저 말합니다.
- 비밀 키(`priv`), 방 이름, 폰의 알림 주소는 로그, 저장소, `state` 에 남기지 않습니다.

## 1. 부품 가져오기

같은 폴더의 두 파일을 PC 프로그램의 `lib/` 에 그대로 복사합니다. 다른 라이브러리는 필요 없습니다.

- `watch-kit.js`: 알림 보내기, 카메라 그림 판단, 점검 순서
- `away.gs`: 컴퓨터가 꺼져 있을 때 구글이 대신 보는 코드(사용자가 붙여 넣을 것). 설치 파일에 함께 묶이는지 확인합니다.

## 2. PC에 저장할 것 (프로그램 설정 폴더, 파일 하나)

`{ keys, sched, phones: { [uid]: { name, sub } }, mem, awayAt }`

- `keys`: 없을 때만 `makeKeys()` 로 한 번 만듭니다. 다시 만들면 모든 폰이 알림을 새로 켜야 합니다. 설정 백업 파일에는 넣지 않습니다.
- `sched`: 없으면 `DEFAULT_SCHED`(월·화·목·토 19:45~22:25). 이미 있는 기도회 요일 예약과 시각이 다르면 그 예약에 맞춰 첫 값을 정합니다(OBS 방송 시작 5분쯤 뒤부터, 방송을 끝내는 시각 5분 전까지).
- `mem`: `createWatch` 의 `load`·`save` 가 쓰는 값. 프로그램을 다시 켜도 같은 알림이 또 가지 않게 파일에 둡니다.

## 3. 폰에서 오는 명령 (지금 있는 `cmd` → `res` 방식 그대로)

허락받은 폰인지는 지금처럼 검사합니다. `by` 는 보낸 폰의 uid 입니다.

| 명령 | a | 할 일 | 답 |
|---|---|---|---|
| `watchOn` | `{ sub, name }` | `okSub(sub)` 이면 `phones[by]` 에 저장. 아니면 실패로 답함 | 짧은 글 |
| `watchOff` | `{}` | `phones[by]` 지움 | 짧은 글 |
| `watchSet` | `{ sched }` | `cleanSched(sched)` 결과를 저장. 오류면 그 글로 실패 답 | 짧은 글 |
| `watchTest` | `{}` | 보낸 폰에만 `{ k:'test', t:'시험 알림입니다', b:'교회 컴퓨터가 보낸 알림이 잘 도착했습니다.', tag:'wr-test' }` 를 `sendPush`. 실패면 실패로 답함 | 짧은 글 |
| `watchBox` | `{}` | **허락할 때 이름이 `교회 밖 점검` 이었던 기기에만** `{ pub, priv, subs:[endpoint…], sched }` 를 답하고 `awayAt` 을 지금으로 적음. 다른 기기에는 실패로 답함 | 객체 |

폰 연결을 빼면(`allow` 삭제) `phones` 에서도 지웁니다.

## 4. 폰에 보여 줄 상태

지금 보내는 `state` 의 JSON 안에 `watch` 를 더합니다. **점검이 실제로 돌 때만** 넣습니다. 이 값이 없으면 폰에는 "아직 준비 전"으로 보입니다.

```js
watch: { v: 1, pub: keys.pub, sched, ph: Object.keys(phones).map(u => u.slice(0, 8)),
  now: { at, obs, live, yt, cam },   // 마지막 점검. 점검한 적이 없으면 뺀다
  away: { at: awayAt || 0 } }        // 교회 밖 점검이 마지막으로 다녀간 시각
```

`now` 는 값이 바뀌었을 때와 1분에 한 번만 새로 보냅니다.

## 5. 점검 (10초마다)

점검할 시간이 아닐 때도 `tick` 은 부르되, OBS와 유튜브는 보지 않습니다. 시각은 `windowAt(sched, Date.now())` 로 압니다.

- `obs`: obs-websocket 에 연결되면 `true`. 연결이 안 되면 `obs64.exe` 가 있는지 봅니다. 프로세스도 없으면 `false`, 프로세스는 있는데 연결만 안 되면 `null`.
- `live`: `GetStreamStatus` 의 `outputActive` 가 참이고 `outputBytes` 가 지난번보다 늘었으면 `true`. `outputActive` 가 거짓이거나 `outputBytes` 가 그대로면 `false`. 처음 한 번은 `outputActive` 만 봅니다.
- `yt`: 오늘 유튜브 방송 목록(지금의 `ytList`)에 라이브 중인 것이 있으면 `true`, 예정된 방송만 있으면 `false`, 방송이 없거나 못 읽으면 `null`. 사용량 제한이 있으므로 `live` 가 참인데 아직 라이브를 못 봤을 때만 1분에 한 번 읽고, 한 번 `true` 가 되면 그 예배에서는 더 읽지 않습니다.
- `cam`: 아래 6번.

돌아온 `out` 의 알림을 `phones` 모두에 `sendPush(sub, 알림, keys)` 로 보냅니다. 답의 `gone` 이 참이면 그 폰을 `phones` 에서 지웁니다. 실패했고 `gone` 이 아니면 10초 뒤 한 번만 다시 보냅니다.
언제 알리고 언제 조용히 하는지는 `createWatch` 안에 있으니 PC 쪽에서 따로 정하지 않습니다.

## 6. 카메라

**강대상 확대…** 장면(이름이 화면에서 잘려 보임)에 있는 **비디오 캡쳐 장치** 소스 하나만 봅니다.

1. `GetSceneList`, `GetSceneItemList` 로 이름이 "강대상"과 "확대"를 모두 담은 장면을 찾고, 그 안에서 `inputKind` 가 `dshow_input` 인 소스의 정확한 이름을 얻습니다. 여러 개이거나 없으면 사용자에게 묻고, 고른 이름을 설정에 둡니다.
2. `GetSourceScreenshot` `{ sourceName, imageFormat: 'png', imageWidth: 160, imageHeight: 90 }` 로 그 소스만 작게 받습니다. 방송 화면은 바뀌지 않습니다.
3. `nativeImage.createFromDataURL(imageData).toBitmap()` 을 `createCam()` 의 `look()` 에 넣은 답이 `cam` 입니다.
4. 다음은 알 수 없음이므로 `'unknown'` 으로 합니다: 요청이 실패함, 소스에 "표시하지 않을 때 비활성화"(`GetInputSettings` 의 `deactivate_when_not_showing`)가 켜져 있는데 `GetSourceActive` 의 `videoShowing` 이 거짓임.

기준값은 실제 카메라로 맞춥니다. 카메라를 켠 그림, 전원을 끈 그림, 예배당 불을 끄고 카메라는 켠 그림을 하나씩 받아 `judgeFrame` 답이 각각 `ok`, `black` 또는 `flat`(멈춘 그림이면 `frozen`), `ok` 인지 봅니다. 다르면 `createCam({ darkMean, darkTop, flatSpread })` 로 고칩니다. 불을 끈 예배당이 "카메라 꺼짐"이 되지 않는 것이 더 중요합니다.

## 7. 컴퓨터가 꺼져 있을 때

- `wsr/{방}/pc` 의 `on` 이, 컴퓨터가 갑자기 꺼지거나 절전이 될 때도 `false` 로 바뀌는지 봅니다(`onDisconnect`). 안 되면 그것부터 넣습니다.
- PC의 [핸드폰] 창에 **[교회 밖 점검 켜기]** 단추를 둡니다. 누르면 `fillAway(away.gs 내용, Firebase 설정, 방 이름)` 결과를 복사하고 `https://script.google.com/create` 를 엽니다. 창에는 이 순서를 적습니다.
  1. 열린 화면의 글을 모두 지우고 붙여 넣은 뒤 저장을 누릅니다.
  2. 위쪽에서 `setup` 을 고르고 **실행**을 누릅니다. 구글이 권한을 물으면 본인 계정을 골라 허용합니다.
  3. 이 컴퓨터에 뜨는 창에서 **교회 밖 점검**의 [허락]을 누릅니다.
- 권한 허용과 [허락]은 사용자가 직접 누릅니다.

## 8. 확인

- `node worship-remote/tests/kit.test.js` 가 모두 통과하는 것을 먼저 봅니다.
- 예배가 없는 시간에: 리모컨에서 알림을 켜고 **시험 알림 받기**, 점검 시각을 지금으로 바꿔 OBS를 끈 채 1분, 카메라를 끈 채 30초, 카메라를 켠 뒤 "나오고 있습니다" 알림까지 사용자와 함께 봅니다. 끝나면 시각을 되돌립니다.
- 시험하지 못한 것은 못 했다고 말합니다.
