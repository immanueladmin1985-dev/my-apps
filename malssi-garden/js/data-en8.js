// 영어 B1 핵심 낱말 보강 (말씨정원). CEFR-J 낱말 목록과 맞춰 보고 빠진 B1 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B1', [
  { title: "B1 · 나라와 사회 제도", level: 'B1', stages: [
    { title: "B1 나라를 움직이는 곳", items: `
president|프레지던트|대통령·회장|🧑‍💼
politics|팔러틱스|정치|🏛️
council|카운슬|의회·위원회|🪑
mayor|메어러|시장(도시의 장)|🏙️
governor|거버너|주지사·도지사|🏛️
authority|어쏘러티|권한·당국|📜`, sents: `
the/mayor=시장/opened=열었다/the/new/library=도서관|시장이 새 도서관을 열었어요` },
    { title: "B1 선거와 민주주의", items: `
democracy|디마크러시|민주주의|🗳️
democratic|데머크래틱|민주적인|🗳️
conservative|컨서버티브|보수적인|🏛️
opposition|아퍼지션|반대·야당|🙅
commission|커미션|위원회·수수료|📋
majority|머조러티|대다수·과반|👥`, sents: `
most=대부분/people=사람들/voted=투표했다/in/the/election=선거|대부분의 사람이 선거에서 투표했어요` },
    { title: "B1 법과 정의", items: `
justice|저스티스|정의·사법|⚖️
constitution|칸스터튜션|헌법|📜
regulation|레규레이션|규정·규제|📋
guilty|길티|유죄의·죄책감 드는|😔
innocent|이너선트|무죄의·순진한|😇
prove|프루브|증명하다|🔍`, sents: `
he/was/found=판명되었다/innocent=무죄인|그는 무죄로 밝혀졌어요` },
    { title: "B1 범죄와 사건", items: `
criminal|크리미널|범죄자·범죄의|🦹
victim|빅팀|피해자|🩹
arrest|어레스트|체포하다·체포|🚓
prison|프리즌|교도소|🔒
investigation|인베스티게이션|조사·수사|🕵️
incident|인시던트|사건·일|📰`, sents: `
the/police=경찰/arrested=체포했다/the/thief=도둑|경찰이 도둑을 체포했어요` },
    { title: "B1 지역과 공동체", items: `
district|디스트릭트|지구·구역|🗺️
region|리전|지역·지방|🌏
resident|레지던트|주민|🏘️
civil|시빌|시민의|👥
household|하우스호울드|가구·가정의|🏠
union|유니언|조합·연합|✊`, sents: `
our/community=공동체/is/very/friendly=친절한|우리 동네 사람들은 아주 친절해요` }
  ] },
  { title: "B1 · 회사와 경제 더", level: 'B1', stages: [
    { title: "B1 회사의 일", items: `
management|매니지먼트|경영·관리|📊
administration|어드미니스트레이션|행정·관리|🗂️
operation|아퍼레이션|운영·수술|⚙️
production|프러덕션|생산·제작|🏭
delivery|딜리버리|배달·전달|🚚
supply|서플라이|공급·공급하다|📦`, sents: `
the/delivery=배달/will/arrive=도착하다/tomorrow=내일|배달은 내일 와요` },
    { title: "B1 돈의 흐름", items: `
economy|이카너미|경제|💹
economic|이커나믹|경제의|💹
financial|파이낸셜|재정의·금융의|🏦
fund|펀드|기금·자금을 대다|💰
benefit|베너핏|이익·혜택|🎁
amount|어마운트|양·액수|🔢`, sents: `
a/large=많은/amount=양/of/money=돈|많은 액수의 돈` },
    { title: "B1 일과 고용", items: `
employment|임플로이먼트|고용·일자리|💼
membership|멤버십|회원 자격|🪪
professional|프러페셔널|전문적인·전문가|👔
labor|레이버|노동|🛠️
registration|레지스트레이션|등록|📝
hire|하이어|고용하다·빌리다|🤝`, sents: `
she/wants=원하다/a/career=직업/in/music=음악|그녀는 음악 쪽 일을 하고 싶어 해요` },
    { title: "B1 사업과 시장", items: `
industry|인더스트리|산업|🏭
commercial|커머셜|상업의·광고|🛒
consumer|컨수머|소비자|🛍️
retail|리테일|소매|🏪
demand|디맨드|수요·요구하다|📈
growth|그로우쓰|성장|🌱`, sents: `
there/is/high=높은/demand=수요/for/cars=차|차에 대한 수요가 높아요` },
    { title: "B1 회사 안의 사람", items: `
chief|치프|우두머리·주요한|👑
leadership|리더십|지도력|🧭
representative|레프리젠터티브|대표자·대표하는|🎙️
specialist|스페셜리스트|전문가|🔬
associate|어소시에이트|동료·연관 짓다|🤝
producer|프러듀서|생산자·제작자|🎬`, sents: `
my/colleague=동료/helped=도왔다/me/today=오늘|오늘 동료가 저를 도와줬어요` }
  ] },
  { title: "B1 · 과학과 자연 더", level: 'B1', stages: [
    { title: "B1 과학 연구", items: `
analysis|어낼러시스|분석|📊
hypothesis|하이파써시스|가설|💡
measure|메저|재다·조치|📏
sample|샘플|표본·견본|🧪
chemical|케미컬|화학의·화학 물질|⚗️
chemistry|케미스트리|화학|⚗️`, sents: `
they/did/an/experiment=실험/in/the/lab=실험실|그들은 실험실에서 실험을 했어요` },
    { title: "B1 몸과 병", items: `
disease|디지즈|병·질병|🦠
cancer|캔서|암|🎗️
virus|바이러스|바이러스|🦠
infection|인펙션|감염|🤒
illness|일니스|병·아픔|🤧
cell|셀|세포·휴대폰|🧫`, sents: `
wash=씻다/your/hands=손/to/stop/infection=감염|감염을 막으려면 손을 씻으세요` },
    { title: "B1 땅과 물질", items: `
surface|서피스|표면|🪨
iron|아이언|철·다리미|🧲
steel|스틸|강철|🔩
coal|코울|석탄|⚫
liquid|리퀴드|액체·액체의|💧
soil|소일|흙·토양|🌱`, sents: `
the/surface=표면/of/the/moon=달/is/dusty=먼지투성이인|달의 표면은 먼지투성이예요` },
    { title: "B1 크기와 거리", items: `
length|렝쓰|길이|📏
distance|디스턴스|거리|🛣️
depth|뎁쓰|깊이|🌊
volume|발륨|부피·음량|🔊
mile|마일|마일|🛣️
inch|인치|인치|📐`, sents: `
what/is/the/distance=거리/to/the/station=역|역까지 거리가 얼마나 돼요?` },
    { title: "B1 기술과 기계", items: `
technology|테크날러지|기술|💻
electronic|일렉트라닉|전자의|📟
mechanical|머캐니컬|기계의|⚙️
engine|엔진|엔진|🚂
vehicle|비어클|차량·탈것|🚗
motor|모우터|모터·자동차의|🛵`, sents: `
this/vehicle=차량/uses=쓰다/electric=전기의/power=힘|이 차는 전기로 움직여요` }
  ] },
  { title: "B1 · 생각과 판단 더", level: 'B1', stages: [
    { title: "B1 판단하는 말", items: `
decision|디시전|결정|✅
option|압션|선택지|🔀
alternative|올터너티브|대안·다른|🔁
concept|칸셉트|개념|💡
logic|라직|논리|🧩
principle|프린서플|원칙·원리|📏`, sents: `
we/need=필요하다/another=다른/option=선택지|다른 선택지가 필요해요` },
    { title: "B1 확실함의 정도", items: `
probable|프라버블|있음직한|🤔
obviously|아비어슬리|분명히|👀
apparent|어패런트|명백한·~인 것 같은|🔎
uncertain|언서튼|불확실한|❓
absolute|앱설루트|완전한·절대적인|💯
surely|슈얼리|틀림없이·설마|🙆`, sents: `
she/is/obviously=분명히/tired=피곤한|그녀는 분명 피곤해 보여요` },
    { title: "B1 아는 것과 모르는 것", items: `
aware|어웨어|알고 있는|💡
awareness|어웨어니스|인식·의식|🧠
recognize|레커그나이즈|알아보다·인정하다|👁️
confirm|컨펌|확인하다|✅
ignore|이그노어|무시하다|🙉
recall|리콜|기억해 내다|🧠`, sents: `
I/didn't/recognize=알아보다/you|못 알아봤어요` },
    { title: "B1 비교와 종류", items: `
comparison|컴패리슨|비교|⚖️
variety|버라이어티|다양함·종류|🌈
category|캐터고리|범주·종류|🗂️
pattern|패턴|무늬·양식|🔁
element|엘리먼트|요소|🧩
equal|이퀄|같은·평등한|🟰`, sents: `
there/is/a/variety=다양함/of/food=음식|음식이 다양하게 있어요` },
    { title: "B1 결과를 말하는 말", items: `
outcome|아웃컴|결과|🎯
affect|어펙트|영향을 주다|🌀
failure|페일리어|실패|❌
victory|빅토리|승리|🏆
improvement|임프루브먼트|개선·향상|📈
achievement|어치브먼트|업적·성취|🥇`, sents: `
the/weather=날씨/affects=영향을 주다/my/mood=기분|날씨가 제 기분에 영향을 줘요` }
  ] },
  { title: "B1 · 정도와 빈도 말", level: 'B1', stages: [
    { title: "B1 완전히 · 꽤", items: `
completely|컴플리틀리|완전히|💯
totally|토우털리|완전히·전적으로|💯
entirely|인타이얼리|전적으로|💯
absolutely|앱설루틀리|절대적으로·물론|🙌
relatively|렐러티블리|비교적|⚖️
slightly|슬라이틀리|약간|🤏`, sents: `
I/completely=완전히/forgot=잊었다|완전히 잊어버렸어요` },
    { title: "B1 자주 · 대체로", items: `
frequently|프리퀀틀리|자주|🔁
generally|제너럴리|일반적으로|🌐
typically|티피클리|보통·전형적으로|📌
normally|노멀리|보통은|📌
repeatedly|리피티들리|되풀이해서|🔁
seldom|셀덤|좀처럼 ~않는|🐢`, sents: `
I/rarely=드물게/eat=먹다/fast/food|저는 패스트푸드를 거의 안 먹어요` },
    { title: "B1 특히 · 주로", items: `
particularly|퍼티큘럴리|특히|⭐
notably|노우터블리|특히·눈에 띄게|⭐
closely|클로우슬리|가까이·면밀히|🔍
largely|라지리|대부분·주로|🧱
primarily|프라이메럴리|주로·첫째로|🥇
directly|디렉틀리|곧바로·직접|➡️`, sents: `
I/love=좋아하다/fruit=과일/especially=특히/apples=사과|과일 좋아해요, 특히 사과요` },
    { title: "B1 아마 · 솔직히", items: `
honestly|아니스틀리|솔직히|🙋
hopefully|호웁펄리|바라건대|🤞
frankly|프랭클리|솔직히|🙋
personally|퍼스널리|개인적으로|🙋
naturally|내처럴리|자연스럽게·당연히|🌿
thankfully|쌩크펄리|다행히|😌`, sents: `
hopefully=바라건대/it/won't/rain=비가 오다|비가 안 오면 좋겠어요` },
    { title: "B1 그동안 · 곧", items: `
meanwhile|민와일|그동안|⏳
shortly|쇼틀리|곧·짧게|⏱️
currently|커런틀리|현재|📍
previously|프리비어슬리|이전에|⏪
initially|이니셜리|처음에|1️⃣
afterwards|애프터워즈|나중에|⏩`, sents: `
the/train=기차/will/arrive=도착하다/shortly=곧|기차가 곧 도착합니다` }
  ] },
  { title: "B1 · 마음과 성격 더", level: 'B1', stages: [
    { title: "B1 좋은 마음", items: `
confidence|칸피던스|자신감·신뢰|💪
courage|커리지|용기|🦁
passion|패션|열정|🔥
gratitude|그래터튜드|감사|🙏
dignity|디그너티|존엄·품위|👑
faithful|페이쓰펄|충실한|🐕`, sents: `
she/has/a/lot/of/courage=용기|그녀는 용기가 많아요` },
    { title: "B1 힘든 마음", items: `
depression|디프레션|우울·불황|🌧️
desperate|데스퍼릿|절박한|😰
shame|셰임|부끄러움·유감|😳
painful|페인펄|고통스러운|😣
emotional|이모우셔널|감정적인|🥹
miserable|미저러블|비참한|😞`, sents: `
it/was/a/painful=고통스러운/memory|아픈 기억이었어요` },
    { title: "B1 사람의 성격", items: `
aggressive|어그레시브|공격적인|😠
sensitive|센서티브|예민한·세심한|🌸
arrogant|애러건트|거만한|😤
humble|험블|겸손한|🙇
cheerful|치어펄|쾌활한|😄
greedy|그리디|욕심 많은|🤑`, sents: `
my/cat=고양이/is/very/curious=호기심 많은|우리 고양이는 호기심이 아주 많아요` },
    { title: "B1 이상하고 놀라운", items: `
weird|위어드|이상한|🤨
odd|아드|이상한·홀수의|🤨
incredible|인크레더블|믿을 수 없는|🤩
awesome|오섬|굉장한|🤩
remarkable|리마커블|놀라운|✨
ridiculous|리디큘러스|터무니없는|🤪`, sents: `
that/movie=영화/was/awesome=굉장한|그 영화 굉장했어요` },
    { title: "B1 정말 힘든 상황", items: `
crisis|크라이시스|위기|🚨
threat|쓰렛|위협|⚠️
struggle|스트러글|애쓰다·투쟁|💪
suffer|서퍼|고통받다|😖
survival|서바이벌|생존|🛟
hardship|하드십|어려움|🪨`, sents: `
many/people=사람들/struggle=애쓰다/with/stress|많은 사람이 스트레스로 힘들어해요` }
  ] },
  { title: "B1 · 역사와 문화 더", level: 'B1', stages: [
    { title: "B1 옛날 이야기", items: `
historical|히스토리컬|역사의|📜
historic|히스토릭|역사적으로 중요한|🏰
era|이어러|시대|⏳
emperor|엠퍼러|황제|👑
empire|엠파이어|제국|🏯
battle|배틀|전투|⚔️`, sents: `
this/is/a/historic=역사적인/day|오늘은 역사적인 날이에요` },
    { title: "B1 종교와 믿음", items: `
religion|릴리전|종교|🛐
religious|릴리저스|종교의·독실한|🛐
spirit|스피릿|정신·영혼|👻
soul|소울|영혼|🕊️
prayer|프레어|기도|🙏
holy|호울리|신성한|✨`, sents: `
she/is/very/religious=독실한|그녀는 아주 독실해요` },
    { title: "B1 글과 예술", items: `
literature|리터러처|문학|📚
poetry|포우어트리|시(문학)|📜
journal|저널|일지·학술지|📓
edition|이디션|판(책)|📕
masterpiece|매스터피스|걸작|🖼️
studio|스튜디오우|작업실·방송실|🎙️`, sents: `
I/study=공부하다/English=영어/literature=문학|저는 영문학을 공부해요` },
    { title: "B1 문화와 정체성", items: `
cultural|컬처럴|문화의|🎎
identity|아이덴터티|정체성·신원|🪪
heritage|헤리티지|유산|🏯
ritual|리추얼|의식·관례|🕯️
origin|오리진|기원·출신|🌱
foreign|포린|외국의|🌐`, sents: `
each/country=나라/has/its/own=자신의/customs=관습|나라마다 관습이 있어요` },
    { title: "B1 행사와 기념", items: `
banquet|뱅킷|연회|🍽️
celebration|셀러브레이션|축하·기념 행사|🎉
occasion|어케이전|때·행사|🎊
funeral|퓨너럴|장례식|⚱️
tournament|투어너먼트|토너먼트·대회|🏆
championship|챔피언십|선수권 대회|🏆`, sents: `
today/is/our/wedding/anniversary=기념일|오늘은 우리 결혼기념일이에요` }
  ] },
  { title: "B1 · 자주 쓰는 동사 5", level: 'B1', stages: [
    { title: "B1 지키고 막다", items: `
preserve|프리저브|보존하다|🫙
defend|디펜드|방어하다|🛡️
secure|시큐어|안전한·확보하다|🔐
maintain|메인테인|유지하다|🔧
ensure|인슈어|확실히 하다|✅
guarantee|개런티|보장하다·보증|📜`, sents: `
wear=입다/a/helmet=헬멧/to/protect=보호하다/your/head|머리를 보호하려면 헬멧을 쓰세요` },
    { title: "B1 늘리고 줄이다", items: `
expand|익스팬드|넓히다·확장하다|↔️
extend|익스텐드|늘이다·연장하다|➡️
shrink|슈링크|줄어들다|📉
decline|디클라인|줄어들다·거절하다|📉
remove|리무브|없애다·치우다|🧹
limit|리밋|제한·제한하다|🚫`, sents: `
please=부디/remove=벗다/your/shoes=신발|신발을 벗어 주세요` },
    { title: "B1 주고받다", items: `
contribute|컨트리뷰트|기여하다·기부하다|🤲
obtain|업테인|얻다|🫴
deserve|디저브|받을 자격이 있다|🏅
deny|디나이|부인하다·거부하다|🙅
grant|그랜트|주다·허락하다|🎁
acquire|어콰이어|얻다·습득하다|🫴`, sents: `
you/deserve=받을 만하다/a/rest=휴식|당신은 쉴 자격이 있어요` },
    { title: "B1 일이 생기다", items: `
occur|어커|일어나다|💥
involve|인발브|포함하다·관련시키다|🔗
contain|컨테인|들어 있다|📦
tend|텐드|경향이 있다|📈
vary|베리|다르다·바뀌다|🔀
rely|릴라이|의지하다|🤝`, sents: `
prices=가격들/vary=다르다/from/shop=가게/to/shop|가게마다 값이 달라요` },
    { title: "B1 움직이고 잡다", items: `
grab|그랩|움켜잡다|✊
lift|리프트|들어 올리다|🏋️
toss|토스|던지다|🪙
drag|드래그|끌다|🧲
swear|스웨어|맹세하다·욕하다|🤞
hunt|헌트|사냥하다·찾다|🏹`, sents: `
can/you/lift=들다/this/box=상자|이 상자 좀 들어 줄래요?` }
  ] },
  { title: "B1 · 모습과 성질 더", level: 'B1', stages: [
    { title: "B1 크고 작은", items: `
massive|매시브|거대한|🏔️
giant|자이언트|거인·거대한|🗿
vast|배스트|광대한|🌌
broad|브로드|넓은|↔️
minor|마이너|작은·사소한|🤏
compact|컴팩트|작고 알찬|📦`, sents: `
the/ocean=바다/is/vast=광대한|바다는 정말 넓어요` },
    { title: "B1 오래가고 잠깐인", items: `
permanent|퍼머넌트|영구적인|♾️
temporary|템퍼레리|임시의|⏳
stable|스테이블|안정된|⚖️
steady|스테디|꾸준한·안정된|📈
constant|칸스턴트|끊임없는|🔁
sudden|서든|갑작스러운|⚡`, sents: `
this/is/a/temporary=임시의/job=일|이건 임시로 하는 일이에요` },
    { title: "B1 중요하고 필요한", items: `
essential|이센셜|꼭 필요한|❗
critical|크리티컬|중대한·비판적인|🚨
significant|시그니피컨트|중요한·상당한|📌
valuable|밸류어블|귀중한|💎
precious|프레셔스|소중한|💎
worthy|워디|~할 가치가 있는|🏅`, sents: `
water=물/is/essential=꼭 필요한/for/life=생명|물은 생명에 꼭 필요해요` },
    { title: "B1 정확하고 알맞은", items: `
accurate|애큐럿|정확한|🎯
exact|이그잭트|정확한|🎯
proper|프라퍼|알맞은·제대로 된|👌
practical|프랙티컬|실용적인|🧰
formal|포멀|격식을 차린|👔
casual|캐주얼|편한·격식 없는|👕`, sents: `
please=부디/give/me/the/exact=정확한/time|정확한 시간을 알려 주세요` },
    { title: "B1 특별하고 흔한", items: `
unique|유니크|독특한·하나뿐인|🦄
typical|티피컬|전형적인|📌
rare|레어|드문|💎
extreme|익스트림|극단적인|🌋
severe|시비어|심한|🌪️
intense|인텐스|강렬한|🔥`, sents: `
this/flower=꽃/is/very/rare=드문|이 꽃은 아주 드물어요` }
  ] }
  ]);
})();
