// 영어 더하기 (말씨정원): A2·B1 보강 묶음, B2(생활 영어 4) 묶음, 발음기호 읽는 법.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('A2', [
  { title: "A2 · 우리 동네", level: 'A2', stages: [
    { title: "A2 동네 가게", items: `
pharmacist|파머시스트|약사|🧑‍⚕️
hairdresser|헤어드레서|미용사|💇
butcher|부처|정육점 주인|🥩
florist|플로리스트|꽃집 주인|💐
laundromat|런드러맷|빨래방|🧺
convenience store|컨비니언스 스토어|편의점|🏪`, sents: `
the/florist=꽃집 주인/made=만들었다/a/beautiful=아름다운/bouquet=꽃다발|꽃집 주인이 예쁜 꽃다발을 만들었어요` },
    { title: "A2 공공장소", items: `
post office|포스트 오피스|우체국|🏤
city hall|시티 홀|시청|🏛️
playground|플레이그라운드|놀이터|🛝
parking lot|파킹 랏|주차장|🅿️
sidewalk|사이드워크|보도·인도|🚶
crosswalk|크로스워크|횡단보도|🚸`, sents: `
please=제발/wait=기다리다/at/the/crosswalk=횡단보도|횡단보도에서 기다려 주세요` },
    { title: "A2 동네 길 찾기", items: `
corner store|코너 스토어|모퉁이 가게|🏪
traffic light|트래픽 라이트|신호등|🚦
intersection|인터섹션|교차로|➕
bridge|브리지|다리(건너는)|🌉
tunnel|터널|터널|🚇
sign|사인|표지판|🪧`, sents: `
turn=돌다/right=오른쪽/at/the/traffic=교통/light=등|신호등에서 오른쪽으로 도세요` },
    { title: "A2 교통 더", items: `
passenger|패신저|승객|🧳
seat belt|시트 벨트|안전벨트|💺
traffic jam|트래픽 잼|교통 체증|🚗
bus driver|버스 드라이버|버스 기사|🚌
parking|파킹|주차|🅿️
helmet|헬멧|헬멧|⛑️`, sents: `
I/was=~였다/late=늦은/because/of/a/traffic=교통/jam=체증|차가 막혀서 늦었어요` },
    { title: "A2 이웃과 행사", items: `
festival|페스티벌|축제|🎪
parade|퍼레이드|행진|🎺
fireworks|파이어웍스|불꽃놀이|🎆
neighborhood|네이버후드|동네|🏘️
local|로컬|동네의·지역의|📍
celebrate|셀러브레이트|축하하다|🎉`, sents: `
we/watched=보았다/the/fireworks=불꽃놀이/together=함께|우리는 같이 불꽃놀이를 봤어요` }
  ] },
  { title: "A2 · 취미와 여가", level: 'A2', stages: [
    { title: "A2 운동 종목", items: `
soccer|사커|축구|⚽
baseball|베이스볼|야구|⚾
basketball|배스킷볼|농구|🏀
tennis|테니스|테니스|🎾
badminton|배드민턴|배드민턴|🏸
bowling|보울링|볼링|🎳`, sents: `
my/son=아들/plays=하다/soccer=축구/every/Saturday=토요일|아들은 토요일마다 축구를 해요` },
    { title: "A2 악기와 음악", items: `
piano|피애노|피아노|🎹
guitar|기타|기타|🎸
violin|바이올린|바이올린|🎻
drum|드럼|북·드럼|🥁
song|송|노래|🎵
concert|칸서트|음악회·콘서트|🎤`, sents: `
she/plays=연주하다/the/piano=피아노/very/well=잘|그녀는 피아노를 아주 잘 쳐요` },
    { title: "A2 영화와 공연", items: `
theater|씨어터|극장|🎭
ticket office|티킷 오피스|매표소|🎟️
actor|액터|배우|🎬
audience|오디언스|관객|👥
performance|퍼포먼스|공연|🎪
scene|씬|장면|🎞️`, sents: `
the/audience=관객/loved=아주 좋아했다/the/performance=공연|관객들이 공연을 정말 좋아했어요` },
    { title: "A2 만들고 모으기", items: `
hobby|하비|취미|🧩
collection|컬렉션|모음·수집품|🗃️
stamp|스탬프|우표·도장|📮
knit|닛|뜨개질하다|🧶
paint|페인트|칠하다·그림 그리다|🎨
photograph|포터그래프|사진|📷`, sents: `
I/have/a/big=큰/stamp=우표/collection=수집품|저는 우표를 많이 모았어요` },
    { title: "A2 주말 나들이", items: `
picnic|피크닉|소풍|🧺
camping|캠핑|캠핑|🏕️
hiking|하이킹|등산·하이킹|🥾
fishing|피싱|낚시|🎣
zoo|주|동물원|🦁
amusement park|어뮤즈먼트 파크|놀이공원|🎡`, sents: `
let's=~하자/go/on/a/picnic=소풍/this/weekend=주말|이번 주말에 소풍 가요` }
  ] },
  { title: "A2 · 몸과 동작", level: 'A2', stages: [
    { title: "A2 몸 더", items: `
shoulder|숄더|어깨|💪
knee|니|무릎|🦵
elbow|엘보우|팔꿈치|💪
finger|핑거|손가락|☝️
toe|토우|발가락|🦶
neck|넥|목|🧣`, sents: `
my/knee=무릎/hurts=아프다/when/I/run=달리다|뛸 때 무릎이 아파요` },
    { title: "A2 움직이는 동사", items: `
jump|점프|뛰다·점프하다|🦘
kick|킥|차다|🦵
catch|캐치|잡다|🧤
hold|홀드|들다·잡고 있다|🤲
touch|터치|만지다|👆
point|포인트|가리키다|👉`, sents: `
please/hold=잡다/my/hand=손|제 손을 잡아 주세요` },
    { title: "A2 표정과 몸짓", items: `
smile|스마일|미소 짓다|😊
laugh|래프|웃다|😂
cry|크라이|울다|😢
nod|나드|고개를 끄덕이다|🙂
shake|셰이크|흔들다|🤝
wave hello|웨이브 헬로|손을 흔들어 인사하다|👋`, sents: `
the/baby=아기/smiled=미소 지었다/at/me=나|아기가 저를 보고 웃었어요` },
    { title: "A2 감각", items: `
hear|히어|듣다·들리다|👂
smell good|스멜 굿|좋은 냄새가 나다|👃
soft|소프트|부드러운|🧸
hard|하드|딱딱한·어려운|🪨
loud|라우드|시끄러운·큰 소리의|📢
bright|브라이트|밝은|💡`, sents: `
this/blanket=담요/is/very/soft=부드러운|이 담요는 아주 부드러워요` },
    { title: "A2 몸 돌보기", items: `
brush my teeth|브러시 마이 티쓰|이를 닦다|🪥
haircut|헤어컷|머리 자르기|💇
shave|셰이브|면도하다|🪒
lotion|로션|로션|🧴
nail|네일|손톱·발톱|💅
comb|코움|빗·빗질하다|🪮`, sents: `
I/brush=닦다/my/teeth=이/after=~후에/every/meal=식사|저는 밥 먹고 나서 이를 닦아요` }
  ] },
  { title: "A2 · 물건과 재료", level: 'A2', stages: [
    { title: "A2 물건 재료", items: `
wood|우드|나무(재료)|🪵
metal|메틀|금속|🔩
paper|페이퍼|종이|📄
glass bottle|글래스 바틀|유리병|🍾
cotton|카튼|면·솜|🧶
leather|레더|가죽|👜`, sents: `
this/table=탁자/is/made=만들어진/of/wood=나무|이 탁자는 나무로 만들었어요` },
    { title: "A2 부엌 도구", items: `
pot|팟|냄비|🍲
kettle|케틀|주전자|🫖
cutting board|커팅 보드|도마|🔪
scissors|시저스|가위|✂️
tray|트레이|쟁반|🍽️
napkin|냅킨|냅킨|🧻`, sents: `
can/you/pass=건네다/me/the/scissors=가위|가위 좀 건네줄래요?` },
    { title: "A2 문구", items: `
pencil|펜슬|연필|✏️
eraser|이레이서|지우개|🧽
notebook|노트북|공책|📓
ruler|룰러|자|📏
glue|글루|풀·접착제|🧴
envelope|엔벌로프|봉투|✉️`, sents: `
I/need=필요하다/a/pencil=연필/and/an/eraser=지우개|연필하고 지우개가 필요해요` },
    { title: "A2 전자 제품", items: `
camera|캐머러|카메라|📷
headphones|헤드폰즈|헤드폰|🎧
charger|차저|충전기|🔌
speaker|스피커|스피커|🔊
remote control|리모트 컨트롤|리모컨|📺
laptop|랩탑|노트북 컴퓨터|💻`, sents: `
where/is/my/phone=전화기/charger=충전기|제 휴대폰 충전기 어디 있어요?` },
    { title: "A2 상자와 포장", items: `
package|패키지|소포·꾸러미|📦
deliver|딜리버|배달하다|🚚
wrap|랩|포장하다·싸다|🎁
ribbon|리번|리본|🎀
label|레이블|이름표·라벨|🏷️
tape|테이프|테이프|📼`, sents: `
the/package=소포/will/arrive=도착하다/tomorrow=내일|소포는 내일 도착할 거예요` }
  ] },
  { title: "A2 · 사람과 관계", level: 'A2', stages: [
    { title: "A2 가족 더", items: `
parents|페어런츠|부모님|👨‍👩‍👧
cousin|커즌|사촌|🧑‍🤝‍🧑
uncle|엉클|삼촌·고모부·이모부|👨
aunt|앤트|이모·고모·숙모|👩
grandchild|그랜드차일드|손주|👶
twins|트윈즈|쌍둥이|👯`, sents: `
my/cousin=사촌/lives=살다/in/Busan=부산|제 사촌은 부산에 살아요` },
    { title: "A2 사람 묘사", items: `
young|영|젊은·어린|🧒
middle-aged|미들 에이지드|중년의|🧑
heavy|헤비|무거운·뚱뚱한|🏋️
skinny|스키니|깡마른|🧍
blond|블론드|금발의|👱
beard|비어드|턱수염|🧔`, sents: `
my/uncle=삼촌/has/a/long=긴/beard=턱수염|삼촌은 수염이 길어요` },
    { title: "A2 예절", items: `
excuse|익스큐즈|용서하다·실례|🙇
manners|매너즈|예절|🎩
bow|바우|고개 숙여 인사하다|🙇
greet|그리트|인사하다|👋
introduce|인트로듀스|소개하다|🤝
welcome|웰컴|환영하다|🙌`, sents: `
let/me/introduce=소개하다/my/friend=친구|제 친구를 소개할게요` },
    { title: "A2 축하와 위로", items: `
congratulate|컨그래출레이트|축하하다|🎊
sorry to hear|쏘리 투 히어|안됐다(소식을 듣고)|😔
get well soon|겟 웰 순|빨리 나아|💐
best wishes|베스트 위시즈|행운을 빌어요|🍀
present|프레즌트|선물|🎁
greeting card|그리팅 카드|축하 카드|💌`, sents: `
I'm/sorry=유감스러운/to/hear=듣다/that|그 얘기를 들으니 마음이 아파요` },
    { title: "A2 약속 잡기", items: `
are you free|아 유 프리|시간 있어요?|📅
how about|하우 어바웃|~는 어때요?|🤔
sounds good|사운즈 굿|좋아요|👍
see you then|씨 유 덴|그때 봐요|👋
meet up|밋 업|만나다|🤝
make plans|메이크 플랜즈|약속을 정하다|🗓️`, sents: `
how/about=~는 어때/Friday=금요일/at/seven=일곱|금요일 7시 어때요?` }
  ] }
  ]);
  after('B1', [
  { title: "B1 · 돈과 경제생활", level: 'B1', stages: [
    { title: "B1 은행", items: `
account number|어카운트 넘버|계좌 번호|🔢
deposit|디파짓|예금하다·보증금|🏦
withdraw|위드드로|돈을 찾다·인출하다|🏧
transfer money|트랜스퍼 머니|송금하다|💸
balance|밸런스|잔액·균형|⚖️
interest|인터레스트|이자·관심|📈`, sents: `
I/need=필요하다/to/withdraw=찾다/some/cash=현금|현금을 좀 찾아야 해요` },
    { title: "B1 저축과 빚", items: `
save money|세이브 머니|돈을 모으다|🐷
debt|뎃|빚|📉
loan|론|대출|🏦
afford|어포드|(돈이) 있다·감당하다|💰
spend|스펜드|쓰다(돈·시간)|🛍️
waste money|웨이스트 머니|돈을 낭비하다|🗑️`, sents: `
I/can't=할 수 없다/afford=감당하다/a/new/car=차|새 차를 살 여유가 없어요` },
    { title: "B1 요금과 청구서", items: `
bill payment|빌 페이먼트|요금 납부|🧾
fee|피|요금·수수료|💵
tax|택스|세금|🏛️
invoice|인보이스|청구서|📄
subscription|섭스크립션|구독|🔁
monthly|먼슬리|매달의|📆`, sents: `
the/monthly=매달의/fee=요금/is/ten=10/dollars=달러|월 요금은 10달러예요` },
    { title: "B1 소비 생활", items: `
bargain|바긴|싸게 산 물건·흥정하다|🏷️
brand|브랜드|상표·브랜드|™️
quality|퀄리티|품질|🌟
second-hand|세컨드 핸드|중고의|♻️
compare prices|컴페어 프라이시즈|값을 비교하다|🔍
on sale|온 세일|할인 중인|🏷️`, sents: `
this/coat=코트/was/a/real=진짜/bargain=싼 물건|이 코트는 정말 싸게 샀어요` },
    { title: "B1 일과 돈", items: `
income|인컴|수입·소득|💵
earn|언|(돈을) 벌다|💰
raise|레이즈|올리다·임금 인상|📈
bonus|보너스|보너스·상여금|🎁
pension|펜션|연금|👴
expense|익스펜스|비용·지출|🧾`, sents: `
she/earns=벌다/more/than/me=나|그녀가 저보다 더 많이 벌어요` }
  ] },
  { title: "B1 · 집과 생활 문제", level: 'B1', stages: [
    { title: "B1 집 구하기", items: `
landlord|랜드로드|집주인|🏠
tenant|테넌트|세입자|🧑
lease|리스|임대 계약|📜
furnished|퍼니시트|가구가 딸린|🛋️
utilities|유틸리티즈|공과금(전기·물·가스)|💡
real estate agent|리얼 이스테이트 에이전트|부동산 중개인|🏘️`, sents: `
the/rent=집세/includes=포함하다/utilities=공과금|집세에 공과금이 포함돼 있어요` },
    { title: "B1 고장과 수리", items: `
repair|리페어|수리하다|🔧
plumber|플러머|배관공|🪠
electrician|일렉트리션|전기 기사|⚡
out of order|아웃 오브 오더|고장 난|🚫
heater|히터|난방기|🔥
air conditioner|에어 컨디셔너|에어컨|❄️`, sents: `
the/heater=난방기/is/out/of/order=고장 난|난방기가 고장 났어요` },
    { title: "B1 이웃 문제", items: `
noise|노이즈|소음|🔊
complaint|컴플레인트|불만·항의|😤
upstairs|업스테어즈|위층|⬆️
downstairs|다운스테어즈|아래층|⬇️
garbage|가비지|쓰레기|🗑️
pet owner|펫 오너|반려동물 주인|🐕`, sents: `
the/noise=소음/from/upstairs=위층/is/terrible=끔찍한|위층 소음이 너무 심해요` },
    { title: "B1 이사", items: `
pack|팩|짐을 싸다|📦
unpack|언팩|짐을 풀다|📭
moving truck|무빙 트럭|이삿짐 트럭|🚚
address|어드레스|주소|📍
settle in|세틀 인|자리를 잡다·적응하다|🏡
storage|스토리지|보관·창고|🗄️`, sents: `
we/finally=마침내/settled=자리 잡았다/in|우리는 드디어 새집에 적응했어요` },
    { title: "B1 집안 안전", items: `
smoke alarm|스모크 얼람|화재 경보기|🚨
fire extinguisher|파이어 익스팅귀셔|소화기|🧯
first aid kit|퍼스트 에이드 킷|구급상자|🩹
lock the door|락 더 도어|문을 잠그다|🔒
dangerous|데인저러스|위험한|⚠️
careful|케어풀|조심하는|🫣`, sents: `
always=항상/lock=잠그다/the/door=문/at/night=밤|밤에는 항상 문을 잠그세요` }
  ] },
  { title: "B1 · 공부와 배움", level: 'B1', stages: [
    { title: "B1 학교생활", items: `
semester|서메스터|학기|📆
classmate|클래스메이트|반 친구|🧑‍🤝‍🧑
principal|프린서펄|교장|👩‍🏫
uniform|유니폼|교복·제복|👔
graduate|그래주에이트|졸업하다|🎓
scholarship|스칼러십|장학금|🏅`, sents: `
she/got=받았다/a/scholarship=장학금|그녀는 장학금을 받았어요` },
    { title: "B1 시험", items: `
exam|이그잼|시험|📝
pass|패스|합격하다·지나가다|✅
fail|페일|떨어지다·실패하다|❌
score|스코어|점수|💯
cheat|치트|부정행위를 하다|🙈
review|리뷰|복습하다·검토|🔁`, sents: `
I/passed=합격했다/the/exam=시험|시험에 합격했어요` },
    { title: "B1 배우는 방법", items: `
memorize|메머라이즈|외우다|🧠
note-taking|노트 테이킹|필기|🗒️
summary|서머리|요약|📋
concentrate|칸센트레이트|집중하다|🎯
textbook|텍스트북|교과서|📘
tutor|튜터|개인 교사|🧑‍🏫`, sents: `
I/memorize=외우다/ten=열/words=낱말/a/day=하루|저는 하루에 낱말 열 개를 외워요` },
    { title: "B1 외국어 공부", items: `
fluent|플루언트|유창한|🗣️
accent|액센트|억양·말투|🎙️
grammar|그래머|문법|📐
vocabulary|보캐뷸레리|어휘|🔤
pronunciation|프러넌시에이션|발음|👄
translate|트랜슬레이트|번역하다|🔄`, sents: `
her/English=영어/pronunciation=발음/is/excellent=훌륭한|그녀의 영어 발음은 아주 좋아요` },
    { title: "B1 온라인 수업", items: `
lecture|렉처|강의|🎓
log in|로그 인|접속하다·로그인하다|🔑
assignment|어사인먼트|과제|📑
submit|서브밋|제출하다|📤
attendance|어텐던스|출석|🙋
due date|듀 데이트|마감일|⏰`, sents: `
please/submit=제출하다/your/assignment=과제/by/Friday=금요일|금요일까지 과제를 내세요` }
  ] },
  { title: "B1 · 문화와 여가", level: 'B1', stages: [
    { title: "B1 책과 이야기", items: `
novel|나블|소설|📖
author|오서|작가|✍️
chapter|챕터|(책의) 장|📑
character|캐릭터|등장인물·성격|🧑‍🎤
plot|플랏|줄거리|🧵
ending|엔딩|결말|🏁`, sents: `
I/didn't=~하지 않았다/like=좋아하다/the/ending=결말|결말이 마음에 안 들었어요` },
    { title: "B1 미술과 박물관", items: `
exhibition|엑서비션|전시회|🖼️
gallery|갤러리|미술관|🏛️
artist|아티스트|화가·예술가|🎨
sculpture|스컬프처|조각품|🗿
painting|페인팅|그림|🖼️
admission|어드미션|입장(료)|🎟️`, sents: `
admission=입장료/is/free=무료의/on/Sundays=일요일|일요일에는 입장료가 무료예요` },
    { title: "B1 명절과 전통", items: `
tradition|트래디션|전통|🏮
custom|커스텀|관습·풍습|🎎
holiday season|할러데이 시즌|연말연시|🎄
decorate|데커레이트|꾸미다|🎀
costume|카스튬|의상|🎭
ceremony|세러모니|의식·식|💒`, sents: `
we/decorate=꾸미다/the/house=집/for/the/holidays=명절|명절이 되면 집을 꾸며요` },
    { title: "B1 음식 문화", items: `
cuisine|퀴진|요리(나라·지역의)|🍜
ingredient|인그리디언트|재료|🧄
vegetarian|베저테리언|채식주의자|🥗
homemade|홈메이드|집에서 만든|🏠
traditional food|트래디셔널 푸드|전통 음식|🍲
portion size|포션 사이즈|1인분 양|🍽️`, sents: `
I/love=아주 좋아하다/Korean=한국의/cuisine=요리|저는 한국 요리를 아주 좋아해요` },
    { title: "B1 경기 보기", items: `
match|매치|경기|🏟️
score a goal|스코어 어 골|골을 넣다|⚽
win|윈|이기다|🏆
lose the game|루즈 더 게임|경기에서 지다|😞
fan club|팬 클럽|팬클럽|📣
stadium|스테이디엄|경기장|🏟️`, sents: `
our/team=팀/won=이겼다/the/match=경기|우리 팀이 경기에서 이겼어요` }
  ] },
  { title: "B1 · 자주 쓰는 구동사", level: 'B1', stages: [
    { title: "B1 구동사 · 시작과 끝", items: `
set up|셋 업|설치하다·세우다|🛠️
give up|기브 업|포기하다|🏳️
find out|파인드 아웃|알아내다|🔎
run out of|런 아웃 오브|다 떨어지다|🫙
end up|엔드 업|결국 ~하게 되다|🔚
carry on|캐리 온|계속하다|➡️`, sents: `
don't/give/up=포기하다|포기하지 마세요` },
    { title: "B1 구동사 · 사람 사이", items: `
get along|겟 얼롱|사이좋게 지내다|🤝
look after|룩 애프터|돌보다|🧸
count on|카운트 온|믿다·기대다|🙏
let down|렛 다운|실망시키다|😞
make up|메이크 업|화해하다·지어내다|🤗
call back|콜 백|다시 전화하다|📞`, sents: `
I/get/along=사이좋게 지내다/with/my/sister=언니·누나|저는 언니랑 사이가 좋아요` },
    { title: "B1 구동사 · 일과 계획", items: `
put off|풋 오프|미루다|⏳
figure out|피겨 아웃|알아내다·해결하다|🧩
fill out|필 아웃|(서류를) 작성하다|📝
hand in|핸드 인|제출하다|📤
look into|룩 인투|조사하다·알아보다|🔍
come up with|컴 업 위드|(생각을) 떠올리다|💡`, sents: `
please/fill/out=작성하다/this/form=서류|이 서류를 작성해 주세요` },
    { title: "B1 구동사 · 생활", items: `
throw away|쓰로 어웨이|버리다|🗑️
clean up|클린 업|치우다|🧹
put away|풋 어웨이|제자리에 두다|📦
try out|트라이 아웃|시험 삼아 해 보다|🧪
check out a book|첵 아웃 어 북|책을 빌리다|📚
show up|쇼 업|나타나다|🙋`, sents: `
please/put/away=제자리에 두다/your/toys=장난감|장난감을 제자리에 두렴` },
    { title: "B1 구동사 · 마음", items: `
calm down|캄 다운|진정하다|😌
cheer on|치어 온|응원하다|📣
look forward to|룩 포워드 투|기대하다|🤩
get over|겟 오버|이겨 내다·회복하다|🌈
freak out|프릭 아웃|기겁하다·크게 놀라다|😱
open up|오픈 업|마음을 열다|💬`, sents: `
I'm/looking/forward=기대하는/to/the/trip=여행|여행이 정말 기대돼요` }
  ] }
  ]);
  after('B1', [
  { title: "B2 · 생각을 깊게 말하기", level: 'B2', stages: [
    { title: "B2 생각의 재료", items: `
perspective|퍼스펙티브|관점|🔭
evidence|에비던스|증거|🔎
assumption|어섬션|가정·짐작|🤔
conclusion|컨클루전|결론|🏁
approach|어프로치|접근 방법·다가가다|🧭
aspect|애스펙트|측면|🔷`, sents: `
we/need=필요하다/more/evidence=증거|증거가 더 필요해요` },
    { title: "B2 논리", items: `
logical|라지컬|논리적인|🧠
reasonable|리즈너블|합리적인·적당한|⚖️
contradict|칸트러딕트|반박하다·모순되다|↔️
justify|저스티파이|정당화하다|✔️
valid|밸리드|타당한·유효한|✅
imply|임플라이|넌지시 뜻하다·암시하다|💭`, sents: `
that's/a/reasonable=합리적인/idea=생각|합리적인 생각이네요` },
    { title: "B2 의견 나누기", items: `
point of view|포인트 오브 뷰|관점|👁️
in my opinion|인 마이 어피니언|제 생각에는|💬
convince|컨빈스|납득시키다|🤝
persuade|퍼스웨이드|설득하다|🗣️
object to|어브젝트 투|~에 반대하다|🙅
debate|디베이트|토론·토론하다|🎙️`, sents: `
she/persuaded=설득했다/me/to/join=함께하다|그녀가 저를 설득해서 함께하게 됐어요` },
    { title: "B2 판단하기", items: `
estimate|에스티메이트|추정하다·견적|🧮
evaluate|이밸류에이트|평가하다|📊
analyze|애널라이즈|분석하다|🔬
criteria|크라이티리어|기준(복수)|📏
priority|프라이오러티|우선순위|🥇
judgment|저지먼트|판단|⚖️`, sents: `
what's/your/top=가장 높은/priority=우선순위|가장 먼저 할 일이 뭐예요?` },
    { title: "B2 확신과 의심", items: `
obvious|아비어스|분명한|💡
doubtful|다우트풀|의심스러운|🤨
likely|라이클리|~할 것 같은|📈
unlikely|언라이클리|~할 것 같지 않은|📉
certainly|서튼리|분명히·물론|💯
apparently|어패런틀리|듣자 하니·보아하니|👀`, sents: `
it's/unlikely=그럴 것 같지 않은/to/rain=비 오다/today=오늘|오늘은 비가 올 것 같지 않아요` }
  ] },
  { title: "B2 · 감정과 태도", level: 'B2', stages: [
    { title: "B2 복잡한 감정", items: `
frustrated|프러스트레이티드|답답한·좌절한|😣
overwhelmed|오버웰름드|벅찬·압도된|🌊
curious|큐리어스|궁금한·호기심 많은|🧐
jealous|젤러스|질투하는|😒
ashamed|어셰임드|부끄러운|🙈
grumpy|그럼피|심술 난·기분 나쁜|😠`, sents: `
I/feel=느끼다/a/bit/overwhelmed=벅찬|조금 벅차요` },
    { title: "B2 태도", items: `
determined|디터민드|굳게 결심한|💪
reluctant|릴럭턴트|마지못한·꺼리는|😕
sincere|신시어|진심의·성실한|🫶
patient person|페이션트 퍼슨|참을성 있는 사람|🧘
stubborn|스터번|고집 센|🐂
flexible|플렉서블|유연한|🤸`, sents: `
she/is/determined=굳게 결심한/to/win=이기다|그녀는 꼭 이기겠다고 마음먹었어요` },
    { title: "B2 마음 표현", items: `
appreciate it|어프리시에이트 잇|고맙게 생각해요|🙏
look up to|룩 업 투|존경하다|⭐
take it easy|테이크 잇 이지|마음 편히 해|😌
I mean it|아이 민 잇|진심이에요|💯
no offense|노 오펜스|기분 나쁘게 듣지 마|🙏
fair enough|페어 이너프|그럴 만하네요|👌`, sents: `
I/really/appreciate=고맙게 여기다/it|정말 고마워요` },
    { title: "B2 성격 더", items: `
ambitious|앰비셔스|야심 있는|🚀
cautious|코셔스|조심스러운|🐢
considerate|컨시더릿|배려심 있는|🤲
outgoing|아웃고잉|외향적인|🎉
introverted|인트러버티드|내향적인|📚
mature|머추어|성숙한|🌳`, sents: `
he's/very/considerate=배려심 있는/of/others=다른 사람들|그는 다른 사람을 잘 배려해요` },
    { title: "B2 관계 더", items: `
trustworthy|트러스트워디|믿을 만한|🛡️
loyal|로열|충실한·의리 있는|🐕
rumor|루머|소문|🗨️
gossip|가십|험담·남 이야기|🤫
betray|비트레이|배신하다|🗡️
reconcile|레컨사일|화해시키다·조화시키다|🕊️`, sents: `
don't/believe=믿다/every/rumor=소문|소문을 다 믿지는 마세요` }
  ] },
  { title: "B2 · 일과 경력", level: 'B2', stages: [
    { title: "B2 협상과 회의", items: `
negotiate|니고시에이트|협상하다|🤝
proposal|프러포절|제안(서)|📄
deadline extension|데드라인 익스텐션|마감 연장|⏳
consensus|컨센서스|합의·의견 일치|✅
minutes|미니츠|회의록|🗒️
postpone a meeting|포스트폰 어 미팅|회의를 미루다|📆`, sents: `
we/reached=이르렀다/a/consensus=합의|우리는 합의에 이르렀어요` },
    { title: "B2 경력 쌓기", items: `
resume|레주메이|이력서|📄
qualification|콸리피케이션|자격|🎓
internship|인턴십|인턴 근무|🧑‍💼
recruit|리크루트|채용하다|📢
resign|리자인|사직하다|🚪
freelance|프리랜스|프리랜서로 일하는|💻`, sents: `
she/resigned=사직했다/last/month=달|그녀는 지난달에 회사를 그만뒀어요` },
    { title: "B2 회사 운영", items: `
strategy|스트래티지|전략|♟️
profit|프라핏|이익|💹
loss|로스|손실·잃음|📉
competitor|컴페티터|경쟁자|🏁
customer service|커스터머 서비스|고객 서비스|☎️
launch|론치|출시하다·시작하다|🚀`, sents: `
the/company=회사/launched=출시했다/a/new/product=제품|회사가 새 제품을 출시했어요` },
    { title: "B2 일하는 태도", items: `
efficient|이피션트|효율적인|⚡
productive|프러덕티브|생산적인|📈
deadline pressure|데드라인 프레셔|마감 압박|⏰
multitask|멀티태스크|여러 일을 동시에 하다|🤹
delegate|델리게이트|맡기다·대표|🫱
prioritize|프라이오러타이즈|우선순위를 정하다|🥇`, sents: `
I/need=필요하다/to/prioritize=우선순위를 정하다/my/tasks=일들|할 일의 순서를 정해야겠어요` },
    { title: "B2 갈등과 해결", items: `
conflict|칸플릭트|갈등|⚡
compromise|캄프러마이즈|타협하다·타협|🤝
misunderstanding|미스언더스탠딩|오해|❓
feedback|피드백|의견·피드백|💬
criticize|크리티사이즈|비판하다|👎
resolve|리졸브|해결하다|🔑`, sents: `
it/was/just=그저/a/misunderstanding=오해|그냥 오해였어요` }
  ] },
  { title: "B2 · 사회와 이슈", level: 'B2', stages: [
    { title: "B2 사회 문제", items: `
inequality|이니콸러티|불평등|⚖️
discrimination|디스크리미네이션|차별|🚫
homeless|홈리스|노숙하는|🏚️
aging society|에이징 소사이어티|고령화 사회|👵
birth rate|버쓰 레이트|출생률|👶
welfare|웰페어|복지|🤲`, sents: `
welfare=복지/is/important=중요한/for/everyone=모두|복지는 모두에게 중요해요` },
    { title: "B2 정치와 제도", items: `
policy|팔러시|정책|📜
election|일렉션|선거|🗳️
vote for|보트 포|~에게 투표하다|☑️
candidate|캔디데이트|후보자|🧑‍💼
rights|라이츠|권리|✊
freedom|프리덤|자유|🕊️`, sents: `
who/will/you/vote=투표하다/for|누구에게 투표할 거예요?` },
    { title: "B2 법과 질서", items: `
illegal|일리걸|불법의|🚫
legal|리걸|합법의·법률의|⚖️
court|코트|법원|🏛️
judge|저지|판사·판단하다|👩‍⚖️
witness|위트니스|목격자·목격하다|👁️
punishment|퍼니시먼트|벌|⛓️`, sents: `
parking=주차/here/is/illegal=불법의|여기 주차하는 건 불법이에요` },
    { title: "B2 장애와 접근성", items: `
disability|디서빌러티|장애|♿
accessible|액세서블|이용하기 쉬운·접근할 수 있는|♿
wheelchair|휠체어|휠체어|🦽
sign language|사인 랭귀지|수어|🤟
braille|브레일|점자|⠿
barrier-free|배리어 프리|장벽 없는|🚪`, sents: `
is/this/building=건물/wheelchair=휠체어/accessible=이용할 수 있는|이 건물은 휠체어로 다닐 수 있나요?` },
    { title: "B2 미디어와 여론", items: `
public opinion|퍼블릭 어피니언|여론|📊
survey|서베이|설문 조사|📋
statistics|스터티스틱스|통계|📈
fake news|페이크 뉴스|가짜 뉴스|🧢
source|소스|출처·원천|🔗
reliable source|릴라이어블 소스|믿을 만한 출처|✅`, sents: `
check=확인하다/the/source=출처/before=~전에/you/share=공유하다|공유하기 전에 출처를 확인하세요` }
  ] },
  { title: "B2 · 과학과 기술", level: 'B2', stages: [
    { title: "B2 연구", items: `
research|리서치|연구·연구하다|🔬
experiment|익스페리먼트|실험|🧪
theory|씨어리|이론|📚
discovery|디스커버리|발견|💡
scientist|사이언티스트|과학자|👩‍🔬
laboratory|래버러토리|실험실|🧫`, sents: `
the/experiment=실험/was/a/success=성공|실험은 성공했어요` },
    { title: "B2 기술 발전", items: `
innovation|이노베이션|혁신|🚀
artificial intelligence|아티피셜 인텔리전스|인공 지능|🤖
robot|로봇|로봇|🤖
automatic|오토매틱|자동의|⚙️
digital|디지털|디지털의|💾
invention|인벤션|발명(품)|💡`, sents: `
artificial=인공의/intelligence=지능/is/changing=바꾸다/our/lives=삶|인공 지능이 우리 삶을 바꾸고 있어요` },
    { title: "B2 인터넷과 보안", items: `
privacy|프라이버시|사생활|🔒
security|시큐리티|보안·안전|🛡️
hacker|해커|해커|🕵️
data|데이터|자료·데이터|🗂️
backup|백업|백업|💾
scam|스캠|사기|🎣`, sents: `
be/careful=조심하는/of/online=온라인의/scams=사기|인터넷 사기를 조심하세요` },
    { title: "B2 우주와 지구", items: `
universe|유니버스|우주|🌌
planet|플래닛|행성|🪐
gravity|그래버티|중력|🍎
satellite|새털라이트|인공위성|🛰️
astronaut|애스트러노트|우주 비행사|👩‍🚀
oxygen|악시전|산소|🫧`, sents: `
the/astronaut=우주 비행사/floated=떠다녔다/in/space=우주|우주 비행사가 우주에서 떠다녔어요` },
    { title: "B2 몸과 의학", items: `
brain|브레인|뇌|🧠
heart rate|하트 레이트|심박수|❤️
blood|블러드|피|🩸
vaccine|백신|백신|💉
surgery|서저리|수술|🏥
treatment|트리트먼트|치료|🩺`, sents: `
the/treatment=치료/worked=효과가 있었다/well=잘|치료가 잘 들었어요` }
  ] },
  { title: "B2 · 건강과 마음", level: 'B2', stages: [
    { title: "B2 마음 건강", items: `
mental health|멘털 헬쓰|정신 건강|🧠
anxiety|앵자이어티|불안|😰
therapy|쎄러피|치료·상담 치료|🛋️
counselor|카운슬러|상담사|🧑‍⚕️
burnout|번아웃|번아웃·탈진|🔥
self-care|셀프 케어|자기 돌봄|🛀`, sents: `
self-care=자기 돌봄/is/not/selfish=이기적인|자기를 돌보는 건 이기적인 게 아니에요` },
    { title: "B2 몸 관리 더", items: `
balanced diet|밸런스드 다이어트|균형 잡힌 식단|🥗
hydrated|하이드레이티드|수분이 충분한|💧
posture habit|포스처 해빗|자세 습관|🧍
checkup|첵업|건강 검진|🩺
recovery|리커버리|회복|🌱
immune system|이뮨 시스템|면역 체계|🛡️`, sents: `
stay=유지하다/hydrated=수분이 충분한/during/the/day=하루|낮 동안 물을 충분히 드세요` },
    { title: "B2 병원 더", items: `
emergency room|이머전시 룸|응급실|🚑
ambulance|앰뷸런스|구급차|🚑
blood test|블러드 테스트|피 검사|🩸
side effect|사이드 이펙트|부작용|⚠️
dose|도우스|(약의) 1회 복용량|💊
chronic|크라닉|만성의|⏳`, sents: `
are/there/any/side/effects=부작용|부작용이 있나요?` },
    { title: "B2 잠과 휴식", items: `
insomnia|인삼니어|불면증|🌙
nightmare|나이트메어|악몽|😱
restless|레스틀리스|가만히 못 있는·뒤척이는|🔄
refreshed|리프레시트|상쾌한|🌅
take a break|테이크 어 브레이크|쉬다|☕
deep breath|딥 브레쓰|심호흡|🌬️`, sents: `
take=하다/a/deep=깊은/breath=숨|숨을 깊게 쉬어 보세요` },
    { title: "B2 생활 습관", items: `
addicted|어딕티드|중독된|📱
quit smoking|퀏 스모킹|담배를 끊다|🚭
moderate|마더럿|적당한|⚖️
sedentary|세든테리|주로 앉아서 지내는|🪑
routine change|루틴 체인지|습관 바꾸기|🔁
willpower|윌파워|의지력|💪`, sents: `
I'm/trying=노력하다/to/quit=끊다/smoking=흡연|담배를 끊으려고 노력하고 있어요` }
  ] },
  { title: "B2 · 환경과 미래", level: 'B2', stages: [
    { title: "B2 환경 보호", items: `
sustainable|서스테이너블|지속 가능한|♻️
renewable|리뉴어블|재생 가능한|☀️
carbon|카번|탄소|🏭
emission|이미션|배출(가스)|💨
conserve|컨서브|아끼다·보존하다|💡
eco-friendly|에코 프렌들리|친환경의|🌿`, sents: `
we/should=~해야 한다/conserve=아끼다/energy=에너지|에너지를 아껴야 해요` },
    { title: "B2 기후 위기", items: `
global warming|글로벌 워밍|지구 온난화|🌡️
flood|플러드|홍수|🌊
heat wave|히트 웨이브|폭염|🥵
melt|멜트|녹다|🧊
extinct|익스팅트|멸종한|🦤
disaster|디재스터|재난|🌪️`, sents: `
the/ice=얼음/is/melting=녹고 있는/fast=빨리|얼음이 빨리 녹고 있어요` },
    { title: "B2 자원", items: `
resource|리소스|자원|⛏️
fuel|퓨얼|연료|⛽
electricity|일렉트리시티|전기|⚡
solar panel|솔러 패널|태양광 판|☀️
shortage|쇼티지|부족|📉
consume|컨숨|소비하다|🍽️`, sents: `
we/consume=소비하다/too=너무/much/electricity=전기|우리는 전기를 너무 많이 써요` },
    { title: "B2 도시와 미래", items: `
urban|어번|도시의|🏙️
rural|루럴|시골의|🌾
infrastructure|인프러스트럭처|기반 시설|🏗️
public transport|퍼블릭 트랜스포트|대중교통|🚇
crowded city|크라우디드 시티|붐비는 도시|🏙️
smart home|스마트 홈|스마트 홈|🏠`, sents: `
I/take=타다/public/transport=대중교통/to/work=일|저는 대중교통으로 출근해요` },
    { title: "B2 앞날 이야기", items: `
predict the future|프리딕트 더 퓨처|미래를 예측하다|🔮
generation|제너레이션|세대|👨‍👩‍👧
possibility|파서빌러티|가능성|🎲
challenge|챌린지|도전·어려운 일|🧗
opportunity|아퍼튜니티|기회|🚪
progress|프라그레스|발전·진행|📈`, sents: `
this/is/a/great=큰/opportunity=기회|이건 아주 좋은 기회예요` }
  ] },
  { title: "B2 · 말과 소통", level: 'B2', stages: [
    { title: "B2 대화 기술", items: `
interrupt|인터럽트|끼어들다·방해하다|✋
clarify a point|클래러파이 어 포인트|요점을 분명히 하다|🔍
emphasize|엠퍼사이즈|강조하다|❗
hesitate|헤저테이트|망설이다|😶
whisper|위스퍼|속삭이다|🤫
exaggerate|이그재저레이트|과장하다|🎈`, sents: `
sorry=미안한/to/interrupt=끼어들다|말씀 중에 죄송해요` },
    { title: "B2 글쓰기", items: `
paragraph|패러그래프|문단|📃
draft|드래프트|초안|📝
edit|에딧|고치다·편집하다|✏️
quote|쿼트|인용(하다)|❝
summarize|서머라이즈|요약하다|📋
headline news|헤드라인 뉴스|주요 뉴스|📰`, sents: `
can/you/summarize=요약하다/the/article=기사|기사를 요약해 줄 수 있어요?` },
    { title: "B2 발표", items: `
presentation|프레젠테이션|발표|📽️
audience question|오디언스 퀘스천|청중 질문|🙋
slide|슬라이드|슬라이드|🖼️
outline|아웃라인|개요|🗂️
confidently|칸피던틀리|자신 있게|💪
nervous habit|너버스 해빗|긴장할 때 버릇|😬`, sents: `
she/gave=했다/a/great/presentation=발표|그녀는 발표를 아주 잘했어요` },
    { title: "B2 부탁과 거절", items: `
favor to ask|페이버 투 애스크|부탁할 일|🙏
turn down|턴 다운|거절하다·소리를 줄이다|🙅
politely|펄라이틀리|정중하게|🎩
unfortunately|언포추너틀리|아쉽게도|😔
appreciate your help|어프리시에이트 유어 헬프|도와주셔서 감사해요|🙏
let me know|렛 미 노우|알려 주세요|📩`, sents: `
unfortunately=아쉽게도/I/can't/come=오다|아쉽지만 갈 수 없어요` },
    { title: "B2 사과와 해명", items: `
apology|어팔러지|사과|🙇
explanation|익스플러네이션|설명·해명|💬
on purpose|온 퍼퍼스|일부러|🎯
by accident|바이 액시던트|우연히·실수로|😅
my fault|마이 폴트|내 잘못|🙋
take responsibility|테이크 리스판서빌러티|책임을 지다|🧑‍✈️`, sents: `
it/was/my/fault=잘못|제 잘못이었어요` }
  ] },
  { title: "B2 · 여행과 문화 차이", level: 'B2', stages: [
    { title: "B2 문화 차이", items: `
culture shock|컬처 쇼크|문화 충격|😲
etiquette|에티켓|예절|🎩
respectful|리스펙트풀|공손한·존중하는|🙇
rude|루드|무례한|😤
behave|비헤이브|행동하다|🧍
foreigner|포리너|외국인|🌏`, sents: `
it's/rude=무례한/to/be/late=늦은|늦는 건 무례한 일이에요` },
    { title: "B2 여행 준비", items: `
book a flight|북 어 플라이트|비행기를 예약하다|✈️
travel insurance|트래블 인슈어런스|여행자 보험|🛡️
exchange rate|익스체인지 레이트|환율|💱
pack light|팩 라이트|짐을 가볍게 싸다|🎒
local guide|로컬 가이드|현지 안내인|🧭
jet lag|젯 래그|시차 피로|😵`, sents: `
I/have/terrible=끔찍한/jet/lag=시차 피로|시차 때문에 너무 힘들어요` },
    { title: "B2 여행 중 일", items: `
sightseeing|사이트시잉|관광|📸
reservation number|레저베이션 넘버|예약 번호|🔢
cancel a booking|캔슬 어 부킹|예약을 취소하다|❌
upgrade|업그레이드|등급을 올리다|⬆️
complimentary|캄플러멘터리|무료로 주는|🎁
check-out time|첵 아웃 타임|퇴실 시간|⏰`, sents: `
breakfast=아침밥/is/complimentary=무료로 주는|아침 식사는 무료예요` },
    { title: "B2 길 위의 문제", items: `
lost luggage|로스트 러기지|잃어버린 짐|🧳
missed flight|미스트 플라이트|놓친 비행기|✈️
pickpocket|픽파킷|소매치기|👛
overbooked|오버북트|초과 예약된|📛
detour|디투어|돌아가는 길|↪️
stranded|스트랜디드|오도 가도 못하는|🏝️`, sents: `
watch=조심하다/out/for/pickpockets=소매치기|소매치기를 조심하세요` },
    { title: "B2 나라와 언어", items: `
native speaker|네이티브 스피커|원어민|🗣️
bilingual|바이링구얼|두 언어를 하는|🌐
dialect|다이얼렉트|사투리|🗺️
abroad study|어브로드 스터디|해외 유학|🎓
immigrant|이미그런트|이민자|🧳
nationality|내셔낼러티|국적|🛂`, sents: `
she/is/bilingual=두 언어를 하는|그녀는 두 언어를 해요` }
  ] },
  { title: "B2 · 고급 연결 말", level: 'B2', stages: [
    { title: "B2 대조하기", items: `
nevertheless|네버더레스|그럼에도 불구하고|↔️
whereas|웨어애즈|~인 반면|⚖️
on the other hand|온 디 아더 핸드|반면에|🤲
despite|디스파이트|~에도 불구하고|💪
in contrast|인 칸트래스트|대조적으로|🌗
even though|이븐 도우|비록 ~이지만|🌧️`, sents: `
even/though=비록 ~이지만/it/rained=비가 왔다/we/had=보냈다/fun=재미|비가 왔지만 재미있었어요` },
    { title: "B2 덧붙이기", items: `
moreover|모어오버|게다가|➕
furthermore|퍼더모어|더욱이|➕
in addition|인 어디션|그에 더해|➕
as well as|애즈 웰 애즈|~뿐만 아니라|🔗
not only|낫 온리|~뿐만 아니라|🔗
apart from|어파트 프럼|~ 외에도·~을 빼고|✂️`, sents: `
apart=외에/from/that=그것/everything=모든 것/is/fine=괜찮은|그거 말고는 다 괜찮아요` },
    { title: "B2 이유와 결과", items: `
consequently|칸시퀀틀리|그 결과|➡️
as a result|애즈 어 리절트|결과적으로|🏁
due to|듀 투|~ 때문에|🔗
thanks to|땡스 투|~ 덕분에|🙏
so that|쏘 댓|~하도록|🎯
in order to|인 오더 투|~하기 위해|🎯`, sents: `
thanks/to=덕분에/you/I/passed=합격했다|덕분에 합격했어요` },
    { title: "B2 정리하고 예를 들기", items: `
for instance|포 인스턴스|예를 들면|👉
in other words|인 아더 워즈|다시 말하면|🔁
overall|오버롤|전반적으로|🌐
in short|인 쇼트|요컨대|✂️
to sum up|투 섬 업|정리하면|📋
in general|인 제너럴|대체로|🌍`, sents: `
overall=전반적으로/it/was/a/good=좋은/trip=여행|전반적으로 좋은 여행이었어요` },
    { title: "B2 정도와 시간 부사", items: `
gradually|그래주얼리|점점|📈
immediately|이미디어틀리|즉시|⚡
occasionally|어케이저널리|가끔|🌙
constantly|칸스턴틀리|끊임없이|🔁
fairly|페얼리|꽤|👌
extremely|익스트림리|극도로·아주|🔥`, sents: `
it's/getting=되다/gradually=점점/colder=더 추운|날씨가 점점 추워지고 있어요` }
  ] }
  ]);
  U.push(
  { title: "발음 · 발음기호 읽는 법", level: 'PR', stages: [
    { title: "발음기호 1 · 강세와 길이", tip: "발음기호는 /  / 사이에 적어요. ˈ 표시 바로 뒤 소리를 세고 높게, ː 표시가 붙은 모음은 길게 말해요. banana /bəˈnænə/ 는 가운데 '내'를 세게 말해요.", items: `
banana|버내너 · 가운데 '내'를 세게|바나나|🍌
computer|컴퓨터 · '퓨'를 세게|컴퓨터|💻
hotel|호우텔 · 뒤의 '텔'을 세게|호텔|🏨
photo|포우토우 · 앞의 '포'를 세게|사진|📷
together|투게더 · '게'를 세게|함께|🤝
important|임포턴트 · '포'를 세게|중요한|❗`, sents: `
it's/very=아주/important=중요한|아주 중요해요` },
    { title: "발음기호 2 · 긴 iː 와 짧은 ɪ", tip: "iː 는 입을 옆으로 당기고 길게 '이-', ɪ 는 힘을 빼고 짧게 '이'와 '에' 사이로 말해요.", items: `
feet|iː 길게 '피-트'|발(여럿)|🦶
fit|ɪ 짧게 '핏'|맞다|👕
seat|iː 길게 '시-트'|자리|💺
sit|ɪ 짧게 '싯'|앉다|🪑
team|iː 길게 '티-임'|팀|👥
him|ɪ 짧게 '힘'|그를|🧑`, sents: `
please/sit=앉다/in/this/seat=자리|이 자리에 앉으세요` },
    { title: "발음기호 3 · 긴 uː 와 짧은 ʊ", tip: "uː 는 입술을 둥글게 내밀고 길게 '우-', ʊ 는 입술 힘을 빼고 짧게 '우'예요.", items: `
food|uː 길게 '푸-드'|음식|🍲
foot|ʊ 짧게 '풋'|발|🦶
pool|uː 길게 '푸-울'|수영장|🏊
pull|ʊ 짧게 '풀'|당기다|🫸
moon|uː 길게 '무-운'|달|🌙
could|ʊ 짧게 '쿳'|~할 수 있었다|💭`, sents: `
the/food=음식/is/good=좋은|음식이 맛있어요` },
    { title: "발음기호 4 · æ, e, ʌ", tip: "æ 는 입을 크게 벌린 '애', e 는 작게 '에', ʌ 는 입을 조금만 벌리고 짧게 '어'예요.", items: `
cat|æ 입을 크게 '캣'|고양이|🐱
bed|e 작게 '베드'|침대|🛏️
cup|ʌ 짧게 '컵'|컵|☕
hat|æ 입을 크게 '햇'|모자|👒
pen|e 작게 '펜'|펜|🖊️
sun|ʌ 짧게 '선'|해|☀️`, sents: `
the/cat=고양이/is/on/the/bed=침대|고양이가 침대 위에 있어요` },
    { title: "발음기호 5 · ɑː, ɔː, oʊ", tip: "ɑː 는 입을 크게 벌린 '아-', ɔː 는 입술을 둥글게 한 '오-', oʊ 는 '오우'처럼 끝을 살짝 '우'로 닫아요.", items: `
hot|ɑː 입을 크게 '하-트'|뜨거운|🔥
father|ɑː '파-더'|아버지|👨
ball|ɔː 둥글게 '보-올'|공|⚽
talk|ɔː 둥글게 '토-크'|말하다|🗣️
go|oʊ '고우'|가다|🚶
boat|oʊ '보우트'|배|⛵`, sents: `
let's=~하자/go/by/boat=배|배 타고 가요` },
    { title: "발음기호 6 · 약한 소리 ə 와 ər", tip: "ə 는 힘을 빼고 아주 짧게 내는 '어'로, 세게 말하지 않는 자리에 자주 나와요. ər 는 ə 를 내며 혀끝을 살짝 말아요.", items: `
about|ə 앞을 약하게 '어바웃'|~에 대해|💬
sofa|ə 끝을 약하게 '소우퍼'|소파|🛋️
lemon|ə 뒤를 약하게 '레먼'|레몬|🍋
teacher|ər 끝에 혀를 말아 '티-처r'|선생님|👩‍🏫
water|ər '워-터r'|물|💧
again|ə 앞을 약하게 '어겐'|다시|🔁`, sents: `
can/you/say=말하다/that/again=다시|다시 말해 줄래요?` },
    { title: "발음기호 7 · θ ð ʃ ʒ tʃ dʒ", tip: "θ 는 혀를 이 사이에 두고 바람 '쓰', ð 는 같은 자리에서 목을 울린 '드', ʃ 는 '쉬', ʒ 는 목을 울린 '쥐', tʃ 는 '치', dʒ 는 '쥐'에 가까워요.", items: `
thank|θ 혀를 이 사이로 '쌩크'|고마워하다|🙏
mother|ð 혀를 이 사이로 울리며 '머더'|어머니|👩
shoe|ʃ '슈-'|신발|👟
television|ʒ 목을 울린 '텔레비전'|텔레비전|📺
chair|tʃ '체어'|의자|🪑
juice|dʒ '주-스'|주스|🧃`, sents: `
thank/you/mother=어머니|고마워요, 엄마` },
    { title: "발음기호 8 · 두 소리가 이어지는 모음", tip: "aɪ 는 '아이', aʊ 는 '아우', ɔɪ 는 '오이', eɪ 는 '에이'처럼 앞 소리에서 뒤 소리로 미끄러지듯 이어요.", items: `
time|aɪ '타임'|시간|⏰
house|aʊ '하우스'|집|🏠
boy|ɔɪ '보이'|소년|👦
rain|eɪ '레인'|비|🌧️
coin|ɔɪ '코인'|동전|🪙
mouse|aʊ '마우스'|쥐|🐭`, sents: `
it's/time=시간/to/go/home=집|집에 갈 시간이에요` }
  ] }
  );
})();
