// 영어 A2 핵심 낱말 보강 셋째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 A2 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('A2', [
  { title: "A2 · 나라와 사회 말", level: 'A2', stages: [
    { title: "A2 나라를 말하는 말", items: `
state|스테이트|주(州)·상태|🗺️
national|내셔널|국가의·전국의|🏳️
political|펄리티컬|정치의|🏛️
military|밀러테리|군대·군의|🪖
official|어피셜|공식적인·공무원|📜
liberty|리버티|자유|🗽`, sents: `
Korea=한국/has/a/national=국가의/flag=깃발|한국에는 국기가 있어요` },
    { title: "A2 힘과 일", items: `
power|파워|힘·전력|⚡
force|포스|힘·강요하다|💪
issue|이슈|문제·쟁점|❗
affair|어페어|일·사건|📰
trade|트레이드|무역·교환하다|🔁
award|어워드|상·수여하다|🏆`, sents: `
she/won=탔다/an/award=상/for/her/book|그녀는 책으로 상을 받았어요` },
    { title: "A2 사람과 직업 더", items: `
host|호우스트|주인·진행자|🎤
fighter|파이터|싸우는 사람·전투기|🥊
runner|러너|달리는 사람|🏃
developer|디벨러퍼|개발자|💻
businessman|비즈니스맨|사업가|💼
composer|컴포우저|작곡가|🎼`, sents: `
the/host=진행자/welcomed=맞이했다/the/guests=손님들|진행자가 손님들을 맞았어요` },
    { title: "A2 사람 이야기", items: `
lover|러버|연인·애호가|💞
pal|팰|친구|🤝
granny|그래니|할머니|👵
angel|에인절|천사|👼
clown|클라운|광대|🤡
superhero|수퍼히어로우|슈퍼히어로|🦸`, sents: `
my/granny=할머니/makes=만들다/the/best=가장 좋은/cookies|우리 할머니 쿠키가 최고예요` },
    { title: "A2 사회의 일", items: `
occupation|아큐페이션|직업·점령|💼
ownership|오우너십|소유|🔑
fairness|페어니스|공정함|⚖️
literacy|리터러시|읽고 쓰는 능력|📖
robbery|라버리|강도 사건|🦹
commitment|커밋먼트|약속·헌신|🤝`, sents: `
what/is/your/occupation=직업|직업이 무엇인가요?` }
  ] },
  { title: "A2 · 공간과 모양 말", level: 'A2', stages: [
    { title: "A2 공간", items: `
space|스페이스|공간·우주|🌌
zone|조운|구역|🗺️
center|센터|중심·센터|🎯
base|베이스|기초·기지|🏕️
level|레벌|수준·층|📶
range|레인지|범위|📏`, sents: `
there/is/no/space=공간/in/my/bag|가방에 자리가 없어요` },
    { title: "A2 길과 줄", items: `
track|트랙|길·선로·추적하다|🛤️
lane|레인|좁은 길·차선|🛣️
column|칼럼|기둥·세로줄|🏛️
chain|체인|사슬·체인점|⛓️
string|스트링|끈·줄|🧵
mark|마크|표시·점수|✔️`, sents: `
stay=머무르다/in/your/lane=차선|차선을 지키세요` },
    { title: "A2 큰 것과 높은 것", items: `
crown|크라운|왕관|👑
pillar|필러|기둥|🏛️
fort|포트|요새|🏰
dam|댐|댐|🌊
mall|몰|쇼핑몰|🛍️
aisle|아일|통로|🛒`, sents: `
the/milk=우유/is/in/aisle=통로/three|우유는 3번 통로에 있어요` },
    { title: "A2 모양과 위치", items: `
vertical|버티컬|세로의·수직의|↕️
parallel|패럴렐|평행한|🟰
inner|이너|안쪽의|🎯
bare|베어|벗은·텅 빈|🦶
shade|셰이드|그늘·색조|🌳
pile|파일|더미·쌓다|📚`, sents: `
let's/sit=앉다/in/the/shade=그늘|그늘에 앉아요` },
    { title: "A2 소리와 빛", items: `
voice|보이스|목소리|🗣️
tone|토운|어조·음색|🎵
audio|오디오우|음성·오디오|🔈
scream|스크림|비명·소리 지르다|😱
harmony|하모니|조화·화음|🎶
symphony|심퍼니|교향곡|🎻`, sents: `
she/has/a/beautiful=아름다운/voice=목소리|그녀는 목소리가 아름다워요` }
  ] },
  { title: "A2 · 생각과 말 더 2", level: 'A2', stages: [
    { title: "A2 뜻과 까닭", items: `
sense|센스|감각·뜻|👃
value|밸류|가치|💎
importance|임포턴스|중요성|❗
consequence|칸서퀀스|결과|➡️
difficulty|디피컬티|어려움|🧗
context|칸텍스트|문맥·상황|📖`, sents: `
it/doesn't/make/sense=말이 되다|말이 안 돼요` },
    { title: "A2 생각과 꿈", items: `
ambition|앰비션|야망|🚀
inspiration|인스퍼레이션|영감|✨
creativity|크리에이티비티|창의력|🎨
prediction|프리딕션|예측|🔮
illusion|일루전|착각·환상|🪄
perfection|퍼펙션|완벽|💯`, sents: `
she/has/big/ambitions=야망|그녀는 꿈이 커요` },
    { title: "A2 일과 방법 더", items: `
model|마들|모형·모델|🧍
style|스타일|방식·스타일|👗
structure|스트럭처|구조|🏗️
function|펑크션|기능|⚙️
mechanism|메커니즘|구조·장치|⚙️
framework|프레임워크|틀·뼈대|🧱`, sents: `
I/like=좋아하다/your/style=스타일|당신 스타일이 좋아요` },
    { title: "A2 기분 말", items: `
delight|딜라이트|큰 기쁨|😊
pity|피티|연민·유감|😢
panic|패닉|공포·당황하다|😱
thirst|써스트|목마름|💧
fate|페이트|운명|🌠
fortune|포천|운·재산|🍀`, sents: `
what/a/pity=유감|정말 안됐네요` },
    { title: "A2 새로 생긴 말", items: `
click|클릭|누르다·딸깍|🖱️
web|웹|웹·거미줄|🕸️
text|텍스트|글·문자를 보내다|💬
reset|리셋|다시 맞추다|🔄
paste|페이스트|붙여 넣다·반죽|📋
timer|타이머|타이머|⏲️`, sents: `
text=문자를 보내다/me/when/you/arrive=도착하다|도착하면 문자 줘요` }
  ] },
  { title: "A2 · 생활과 여가 더", level: 'A2', stages: [
    { title: "A2 쉬는 시간", items: `
leisure|레저|여가|🏖️
cruise|크루즈|유람선 여행|🛳️
reunion|리유니언|모임·재회|🤗
barbecue|바비큐|바비큐|🍖
grill|그릴|석쇠·굽다|🔥
sailing|세일링|배 타기·항해|⛵`, sents: `
we/had/a/barbecue=바비큐/in/the/garden|정원에서 바비큐를 했어요` },
    { title: "A2 운동과 놀이", items: `
footballer|풋볼러|축구 선수|⚽
superstar|수퍼스타|대스타|🌟
cricket|크리킷|크리켓·귀뚜라미|🏏
rugby|럭비|럭비|🏉
splash|스플래시|첨벙·튀기다|💦
sail|세일|돛·항해하다|⛵`, sents: `
the/kids=아이들/splashed=첨벙거렸다/in/the/pool=수영장|아이들이 수영장에서 물장구를 쳤어요` },
    { title: "A2 탈것과 길에서", items: `
speed|스피드|속도|🏎️
brake|브레이크|브레이크|🛑
cab|캡|택시|🚕
gas|개스|기름·가스|⛽
noon|눈|정오|🕛
underwater|언더워터|물속의|🤿`, sents: `
the/car=차/needs=필요하다/gas=기름|차에 기름을 넣어야 해요` },
    { title: "A2 작은 물건 더", items: `
bulb|벌브|전구·알뿌리|💡
feather|페더|깃털|🪶
penny|페니|페니·1센트|🪙
junk|정크|잡동사니|🗑️
shell|셸|껍데기·조개|🐚
atom|애텀|원자|⚛️`, sents: `
I/collected=모았다/shells=조개껍데기/at/the/beach|해변에서 조개껍데기를 주웠어요` },
    { title: "A2 느낌과 질감", items: `
texture|텍스처|질감|🧶
fancy|팬시|멋진·고급의|🎩
classic|클래식|고전적인·대표적인|🎻
heroic|히로우익|영웅적인|🦸
teenage|틴에이지|십 대의|🧑
unpleasant|언플레전트|불쾌한|😖`, sents: `
we/went/to/a/fancy=고급의/restaurant|고급 식당에 갔어요` }
  ] },
  { title: "A2 · 정도와 방법 부사", level: 'A2', stages: [
    { title: "A2 많이 · 널리", items: `
heavily|헤빌리|심하게·많이|🌧️
widely|와이들리|널리|🌐
greatly|그레이틀리|크게|📈
deeply|디플리|깊이|🌊
strongly|스트롱리|강하게|💪
partly|파틀리|부분적으로|🌗`, sents: `
it/rained=비가 왔다/heavily=심하게/last/night|어젯밤 비가 많이 왔어요` },
    { title: "A2 자동으로 · 성공적으로", items: `
automatically|오터매티클리|자동으로|🤖
successfully|석세스펄리|성공적으로|🏅
differently|디퍼런틀리|다르게|↔️
locally|로우컬리|지역에서|📍
worldwide|월드와이드|전 세계에|🌍
elsewhere|엘스웨어|다른 곳에서|🗺️`, sents: `
the/door=문/opens=열리다/automatically=자동으로|문이 자동으로 열려요` },
    { title: "A2 다행히 · 친절하게", items: `
fortunately|포처너틀리|다행히|🍀
kindly|카인들리|친절하게|💗
wisely|와이즐리|현명하게|🦉
freshly|프레실리|갓·신선하게|🥐
basically|베이시클리|기본적으로|🧱
importantly|임포턴틀리|중요하게|❗`, sents: `
the/bread=빵/is/freshly=갓/baked=구운|빵을 막 구웠어요` },
    { title: "A2 어디든 · 무엇이든", items: `
anywhere|애니웨어|어디든|🗺️
whatever|왓에버|무엇이든|🤷
herself|허셀프|그녀 자신|🙋‍♀️
himself|힘셀프|그 자신|🙋‍♂️
themselves|뎀셀브즈|그들 자신|👥
ourselves|아워셀브즈|우리 자신|👥`, sents: `
she/made/it/herself=그녀 자신|그녀가 직접 만들었어요` },
    { title: "A2 연결하는 말 더", items: `
except|익셉트|~을 빼고|➖
unlike|언라이크|~와 달리|↔️
towards|터워즈|~쪽으로|➡️
upon|어판|~위에|⬆️
ahead|어헤드|앞에·미리|⏩
till|틸|~까지|⏳`, sents: `
everyone=모두/came/except=빼고/Tom|톰만 빼고 모두 왔어요` }
  ] },
  { title: "A2 · 자주 쓰는 동사·형용사 6", level: 'A2', stages: [
    { title: "A2 노리고 시도하다", items: `
attempt|어템프트|시도하다·시도|🎯
target|타깃|목표·겨냥하다|🎯
request|리퀘스트|요청·요청하다|🙋
advance|어드밴스|나아가다·발전|⏩
unite|유나이트|하나로 합치다|🤝
interact|인터랙트|서로 작용하다|🔄`, sents: `
I/made/a/request=요청|요청을 했어요` },
    { title: "A2 나누고 묶다", items: `
split|스플릿|나누다·쪼개다|✂️
tie|타이|묶다·넥타이|👔
tap|탭|가볍게 두드리다·수도꼭지|🚰
trap|트랩|덫·가두다|🪤
drill|드릴|드릴·훈련|🔩
invade|인베이드|침입하다|⚔️`, sents: `
let's/split=나누다/the/bill=계산서|계산은 나눠서 해요` },
    { title: "A2 꼭 맞는 말", items: `
specific|스퍼시픽|구체적인|📌
appropriate|어프로우프리엇|적절한|👌
precise|프리사이스|정확한|🎯
acceptable|억셉터블|받아들일 수 있는|✅
unnecessary|언네서세리|불필요한|🚫
costly|코스틀리|값비싼|💸`, sents: `
please=부디/be/more/specific=구체적인|좀 더 구체적으로 말해 주세요` },
    { title: "A2 크고 놀라운", items: `
enormous|이노머스|거대한|🐘
major|메이저|주요한|⭐
final|파이널|마지막의|🏁
instant|인스턴트|즉각적인|⚡
quick|퀵|빠른|⚡
distinct|디스팅트|뚜렷한|🔍`, sents: `
it/was/a/major=주요한/problem|큰 문제였어요` },
    { title: "A2 과학과 학교 말", items: `
scientific|사이언티픽|과학의|🔬
educational|에주케이셔널|교육의|🏫
magnetic|매그네틱|자석의|🧲
violent|바이얼런트|폭력적인|👊
dead|데드|죽은·다 된|💀
clear|클리어|맑은·분명한|🔍`, sents: `
the/sky=하늘/is/clear=맑은/today|오늘은 하늘이 맑아요` }
  ] }
  ]);
})();
