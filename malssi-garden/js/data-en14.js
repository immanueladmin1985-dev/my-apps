// 영어 B2 핵심 낱말 보강 셋째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 B2 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B2', [
  { title: "B2 · 일과 기술 더 3", level: 'B2', stages: [
    { title: "B2 일의 단계", items: `
phase|페이즈|단계|🔢
completion|컴플리션|완성·완료|🏁
ongoing|안고잉|진행 중인|🔄
interim|인터림|임시의·중간의|⏸️
preliminary|프릴리미네리|예비의|📝
replacement|리플레이스먼트|교체·대체물|🔁`, sents: `
the/project=프로젝트/is/still/ongoing=진행 중인|프로젝트는 아직 진행 중이에요` },
    { title: "B2 일하는 도구", items: `
manual|매뉴얼|설명서·손으로 하는|📘
layout|레이아웃|배치·설계|📐
template|템플릿|틀·서식|🗒️
gauge|게이지|계기·측정하다|⏲️
lens|렌즈|렌즈|🔍
blade|블레이드|칼날|🔪`, sents: `
read=읽다/the/manual=설명서/first=먼저|먼저 설명서를 읽어요` },
    { title: "B2 탈것과 길", items: `
aircraft|에어크래프트|항공기|✈️
helicopter|헬리캅터|헬리콥터|🚁
rocket|라킷|로켓|🚀
route|루트|경로·노선|🗺️
junction|정크션|교차로·나들목|🔀
navigation|내버게이션|항해·길 찾기|🧭`, sents: `
which=어느/route=경로/is/faster=더 빠른|어느 길이 더 빨라요?` },
    { title: "B2 일하는 사람 더", items: `
conductor|컨덕터|지휘자·차장|🎼
operator|아퍼레이터|기사·운영자|🎧
trainer|트레이너|트레이너·훈련사|🏋️
advocate|애드버컷|옹호자·옹호하다|📣
observer|업저버|관찰자·참관인|👀
recipient|리시피언트|받는 사람|📬`, sents: `
the/crew=승무원/welcomed=맞이했다/us/on/board=탑승|승무원이 우리를 맞이했어요` },
    { title: "B2 정보와 글", items: `
reference|레퍼런스|참고·언급|📖
publication|퍼블리케이션|출판물·발표|📰
translation|트랜슬레이션|번역|🌐
editorial|에디토리얼|사설·편집의|🗞️
journalism|저널리즘|언론|🗞️
clause|클로즈|조항·절|📜`, sents: `
this/book=책/is/a/translation=번역|이 책은 번역서예요` }
  ] },
  { title: "B2 · 사람과 마음 더 3", level: 'B2', stages: [
    { title: "B2 마음과 행동", items: `
revenge|리벤지|복수|🗡️
mercy|머시|자비|🕊️
virtue|버추|미덕|😇
ego|이고우|자아·자존심|🪞
spite|스파이트|악의|😈
courtesy|커터시|예의·호의|🙇`, sents: `
it's/common=흔한/courtesy=예의/to/say=말하다/thank/you|고맙다고 말하는 건 기본 예의예요` },
    { title: "B2 사람을 꾸미는 말", items: `
wealthy|웰씨|부유한|💰
anonymous|어나니머스|익명의|🥸
suspicious|서스피셔스|의심스러운|🤨
mighty|마이티|강력한|💪
creepy|크리피|오싹한|👻
hilarious|힐레어리어스|아주 웃긴|🤣`, sents: `
that/movie=영화/was/hilarious=아주 웃긴|그 영화 정말 웃겼어요` },
    { title: "B2 사람의 역할 더", items: `
knight|나이트|기사(중세)|🛡️
pirate|파이럿|해적|🏴‍☠️
prophet|프라핏|예언자|📜
collector|컬렉터|수집가|🗃️
holder|호울더|보유자·받침|🏆
mate|메이트|친구·짝|🤝`, sents: `
he/is/a/stamp=우표/collector=수집가|그는 우표 수집가예요` },
    { title: "B2 하는 일과 노력", items: `
pursuit|퍼수트|추구·추적|🏃
quest|퀘스트|탐구·모험|🗺️
expedition|엑스퍼디션|탐험(대)|🧗
feat|피트|업적·묘기|🏅
discipline|디서플린|규율·훈련|📏
intent|인텐트|의도|🎯`, sents: `
climbing=오르기/Everest/is/an/amazing=놀라운/feat=업적|에베레스트 등반은 놀라운 업적이에요` },
    { title: "B2 말과 표현", items: `
rhetoric|레터릭|미사여구·수사|🗣️
verbal|버벌|말의·구두의|💬
hint|힌트|힌트·암시|💡
echo|에코우|메아리·울리다|🔊
buzz|버즈|윙윙거리다·소문|🐝
plea|플리|간청·항변|🙏`, sents: `
give=주다/me/a/hint=힌트|힌트 좀 주세요` }
  ] },
  { title: "B2 · 자연과 장소 더 3", level: 'B2', stages: [
    { title: "B2 농장과 들", items: `
barn|반|헛간|🛖
ranch|랜치|목장|🐎
wheat|윗|밀|🌾
grain|그레인|곡물·낟알|🌾
hay|헤이|건초|🌾
goat|고우트|염소|🐐`, sents: `
the/horses=말들/are/in/the/barn=헛간|말들은 헛간에 있어요` },
    { title: "B2 나무와 들풀", items: `
pine|파인|소나무|🌲
olive|알리브|올리브|🫒
cherry|체리|체리·벚나무|🍒
weed|위드|잡초|🌿
trunk|트렁크|나무줄기·트렁크|🌳
deer|디어|사슴|🦌`, sents: `
the/cherry=벚나무/trees/are/blooming=피는|벚꽃이 피고 있어요` },
    { title: "B2 산과 하늘", items: `
ridge|리지|산등성이|⛰️
dawn|돈|새벽|🌅
flame|플레임|불꽃|🔥
ash|애시|재|🌫️
glow|글로우|빛나다·불빛|🌟
frontier|프런티어|국경 지방·미개척 분야|🧭`, sents: `
we/woke=깼다/up/at/dawn=새벽|우리는 새벽에 일어났어요` },
    { title: "B2 건물과 장소", items: `
cathedral|커씨드럴|대성당|⛪
chapel|채플|예배당|⛪
mansion|맨션|대저택|🏰
cottage|카티지|오두막집|🏡
cemetery|세머테리|공동묘지|🪦
inn|인|여관|🏨`, sents: `
we/stayed=머물렀다/at/a/small/inn=여관|우리는 작은 여관에 묵었어요` },
    { title: "B2 건물의 부분", items: `
ceiling|실링|천장|⬆️
arch|아치|아치|🌉
exterior|익스티어리어|바깥쪽·외부의|🏠
dock|닥|부두|⚓
booth|부쓰|칸막이 방·부스|🗳️
shed|셰드|헛간·창고|🛖`, sents: `
the/ceiling=천장/is/very/high=높은|천장이 아주 높아요` }
  ] },
  { title: "B2 · 물건과 재료 더 2", level: 'B2', stages: [
    { title: "B2 옷과 재료", items: `
fabric|패브릭|천·직물|🧵
fiber|파이버|섬유|🧶
copper|카퍼|구리|🟤
pearl|펄|진주|🦪
canvas|캔버스|캔버스·화폭|🖼️
mask|매스크|가면·마스크|😷`, sents: `
this/fabric=천/is/very/soft=부드러운|이 천은 아주 부드러워요` },
    { title: "B2 작은 물건", items: `
chip|칩|조각·칩|🍟
bolt|보울트|볼트·번개|🔩
nut|넛|견과·너트|🥜
hook|훅|갈고리·걸다|🪝
patch|패치|조각·덧대다|🩹
pad|패드|받침·패드|📝`, sents: `
hang=걸다/your/coat=코트/on/the/hook=갈고리|코트를 고리에 걸어요` },
    { title: "B2 기념하고 상 주기", items: `
trophy|트로우피|트로피|🏆
memorial|머모리얼|기념비·추도의|🗿
banner|배너|현수막|🏳️
certificate|서티피킷|증명서·자격증|📜
icon|아이칸|아이콘·우상|⭐
exhibit|이그지빗|전시하다·전시품|🖼️`, sents: `
she/won=탔다/the/trophy=트로피|그녀가 트로피를 탔어요` },
    { title: "B2 크기와 줄", items: `
width|윗쓰|너비|↔️
span|스팬|기간·폭|📏
grid|그리드|격자·전력망|#️⃣
lap|랩|무릎·한 바퀴|🔄
oval|오우벌|타원형의|🥚
triple|트리플|세 배의·세 겹의|3️⃣`, sents: `
I/ran=달렸다/ten/laps=바퀴|열 바퀴 달렸어요` },
    { title: "B2 마시고 쉬는 것", items: `
cocktail|칵테일|칵테일|🍸
massage|머사지|마사지|💆
spa|스파|온천·스파|♨️
tattoo|태투|문신|🖋️
diesel|디즐|경유|⛽
trailer|트레일러|트레일러·예고편|🚛`, sents: `
I/booked=예약했다/a/massage=마사지|마사지를 예약했어요` }
  ] },
  { title: "B2 · 자주 쓰는 동사 8", level: 'B2', stages: [
    { title: "B2 잡고 돌리다", items: `
grip|그립|꽉 잡다·쥐는 힘|✊
spin|스핀|돌다·회전|🌀
flip|플립|뒤집다|🥞
snap|스냅|툭 부러지다·찰칵|🫰
swing|스윙|흔들다·그네|🎢
rub|러브|문지르다|🫳`, sents: `
flip=뒤집다/the/pancake=팬케이크|팬케이크를 뒤집어요` },
    { title: "B2 치고 부딪히다", items: `
slap|슬랩|찰싹 때리다|✋
tackle|태클|맞붙다·다루다|🏈
whip|윕|휘젓다·채찍|🥄
dash|대시|돌진하다|🏃
sprint|스프린트|전력 질주하다|🏃
wreck|렉|망가뜨리다·잔해|💥`, sents: `
I/had/to/dash=서둘러 가다/to/catch=타다/the/bus|버스를 타려고 뛰어가야 했어요` },
    { title: "B2 가리키고 보이다", items: `
pose|포우즈|자세를 취하다·제기하다|🤳
alert|얼러트|알리다·경계하는|🚨
ban|밴|금지하다·금지|🚫
seal|실|봉하다·도장|🦭
shield|실드|보호하다·방패|🛡️
reverse|리버스|뒤집다·반대의|🔄`, sents: `
smoking=흡연/is/banned=금지된/here|여기서는 흡연이 금지돼 있어요` },
    { title: "B2 나아지고 쌓다", items: `
elaborate|일래버릿|정교한·자세히 말하다|🧵
cluster|클러스터|무리·모이다|🍇
stroke|스트로우크|뇌졸중·쓰다듬다|🖌️
blast|블래스트|폭발·강한 바람|💥
pitch|피치|음높이·던지다|⚾
peak|피크|정상·절정|🏔️`, sents: `
traffic=교통/is/worst=가장 나쁜/at/peak=절정/hours|출퇴근 시간에 차가 가장 막혀요` },
    { title: "B2 어떻게 했는지 더", items: `
gently|젠틀리|부드럽게|🪶
readily|레딜리|기꺼이·쉽게|🙋
backwards|백워즈|뒤로|⏪
nationwide|네이션와이드|전국적으로|🗺️
meantime|민타임|그동안|⏳
lifetime|라이프타임|평생|♾️`, sents: `
she/walked=걸었다/backwards=뒤로|그녀는 뒷걸음질했어요` }
  ] },
  { title: "B2 · 사회와 생활 더 3", level: 'B2', stages: [
    { title: "B2 돈과 서비스", items: `
tuition|투이션|수업료|🎓
toll|토울|통행료·피해|🛣️
accommodation|어카머데이션|숙소|🏨
availability|어베일러빌러티|이용 가능성|✅
provision|프러비전|제공·대비|📦
disposal|디스포우절|처리·처분|🗑️`, sents: `
is/accommodation=숙소/included=포함된|숙소도 포함돼 있어요?` },
    { title: "B2 법과 사건 더", items: `
lawsuit|로수트|소송|⚖️
oath|오우쓰|맹세·선서|✋
denial|디나이얼|부인·거부|🙅
rejection|리젝션|거절|👎
collision|컬리전|충돌|💥
fracture|프랙처|골절|🦴`, sents: `
the/car=차/collision=충돌/was/serious=심각한|차 충돌 사고가 심각했어요` },
    { title: "B2 공공의 일", items: `
publicity|퍼블리서티|홍보·널리 알려짐|📣
recreation|레크리에이션|여가 활동|🎳
hospitality|하스피탤러티|환대|🤗
charitable|채러터블|자선의|🤲
postal|포우스틀|우편의|📮
refuge|레퓨지|피난처|⛺`, sents: `
thank/you/for/your/hospitality=환대|따뜻하게 맞아 주셔서 고마워요` },
    { title: "B2 일의 성질", items: `
functional|펑셔널|기능적인|⚙️
generic|저네릭|일반적인·상표 없는|🏷️
hybrid|하이브리드|혼합의·하이브리드|🔀
optional|압셔널|선택의|☑️
confidential|칸피덴셜|기밀의|🤫
adverse|애드버스|불리한·해로운|⚠️`, sents: `
this/document=문서/is/confidential=기밀의|이 문서는 기밀이에요` },
    { title: "B2 형태와 상태", items: `
intact|인택트|손상되지 않은|✅
foul|파울|더러운·반칙|🤢
petty|페티|사소한·옹졸한|🤏
spare|스페어|여분의·아끼다|🔧
rear|리어|뒤쪽·뒤의|🔙
aerial|에어리얼|공중의·항공의|🛩️`, sents: `
do/you/have/a/spare=여분의/key=열쇠|여분 열쇠 있어요?` }
  ] }
  ]);
})();
