// 영어 B1 핵심 낱말 보강 셋째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 B1 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B1', [
  { title: "B1 · 집과 생활 더", level: 'B1', stages: [
    { title: "B1 방 안의 물건", items: `
curtain|커튼|커튼|🪟
wardrobe|워드로우브|옷장|🚪
candle|캔들|양초|🕯️
jar|자|병·단지|🫙
rubbish|러비시|쓰레기|🗑️
sleeve|슬리브|소매|👕`, sents: `
please=부디/close=치다/the/curtains=커튼|커튼 좀 쳐 주세요` },
    { title: "B1 동물 더", items: `
puppy|퍼피|강아지|🐶
turtle|터틀|거북|🐢
whale|웨일|고래|🐋
ant|앤트|개미|🐜
crow|크로우|까마귀|🐦‍⬛
lamb|램|새끼 양|🐑`, sents: `
the/puppy=강아지/is/sleeping=자는|강아지가 자고 있어요` },
    { title: "B1 맛과 재료", items: `
spice|스파이스|향신료|🌶️
ginger|진저|생강|🫚
peanut|피넛|땅콩|🥜
flavor|플레이버|맛·풍미|😋
dairy|데어리|유제품의|🥛
salmon|새먼|연어|🐟`, sents: `
I'm/allergic=알레르기가 있는/to/peanuts=땅콩|저는 땅콩 알레르기가 있어요` },
    { title: "B1 잔치와 모임", items: `
feast|피스트|잔치|🍗
invitation|인비테이션|초대·초대장|💌
farewell|페어웰|작별|👋
applause|어플로즈|박수|👏
choir|콰이어|합창단|🎶
circus|서커스|서커스|🎪`, sents: `
thank/you/for/the/invitation=초대|초대해 주셔서 고마워요` },
    { title: "B1 집안일과 상태", items: `
messy|메시|지저분한|🧺
shiny|샤이니|반짝이는|✨
sticky|스티키|끈적거리는|🍯
rotten|라튼|썩은|🍎
dull|덜|따분한·흐릿한|😑
handy|핸디|편리한·손재주 있는|🧰`, sents: `
my/room=방/is/so/messy=지저분한|제 방이 너무 지저분해요` }
  ] },
  { title: "B1 · 날씨와 자연 더", level: 'B1', stages: [
    { title: "B1 하늘과 날씨", items: `
thunder|썬더|천둥|⛈️
lightning|라이트닝|번개|⚡
frost|프로스트|서리|❄️
rainfall|레인폴|강우량|🌧️
tornado|토네이도우|회오리바람|🌪️
humidity|휴미더티|습도|💦`, sents: `
did/you/hear=들었다/the/thunder=천둥|천둥소리 들었어요?` },
    { title: "B1 물가와 산", items: `
tide|타이드|조수(밀물·썰물)|🌊
reef|리프|암초|🪸
fountain|파운틴|분수|⛲
slope|슬로우프|비탈·경사|⛷️
moss|모스|이끼|🌿
basin|베이선|대야·분지|🥣`, sents: `
the/tide=조수/is/coming/in=들어오는|밀물이 들어오고 있어요` },
    { title: "B1 나무와 광물", items: `
maple|메이플|단풍나무|🍁
timber|팀버|목재|🪵
mineral|미너럴|광물·무기질|💎
marble|마블|대리석·구슬|⚪
cattle|캐틀|소(떼)|🐄
crop|크랍|농작물|🌾`, sents: `
the/floor=바닥/is/made/of/marble=대리석|바닥이 대리석으로 되어 있어요` },
    { title: "B1 우주와 과학 말", items: `
orbit|오빗|궤도|🛰️
atomic|어타믹|원자의|⚛️
hydrogen|하이드러전|수소|💧
voltage|보울티지|전압|⚡
cylinder|실린더|원기둥·실린더|🛢️
sphere|스피어|구·영역|🔵`, sents: `
the/earth=지구/orbits=돌다/the/sun=해|지구는 해 주위를 돌아요` },
    { title: "B1 자연의 일", items: `
phenomenon|퍼나머넌|현상|🌈
destruction|디스트럭션|파괴|💥
explosion|익스플로우전|폭발|💥
abundance|어번던스|풍부함|🌾
moisture|모이스처|수분·습기|💧
darkness|다크니스|어둠|🌑`, sents: `
a/rainbow=무지개/is/a/natural/phenomenon=현상|무지개는 자연 현상이에요` }
  ] },
  { title: "B1 · 마음의 표현 더", level: 'B1', stages: [
    { title: "B1 따뜻한 마음", items: `
affection|어펙션|애정|💗
warmth|웜쓰|따뜻함|☀️
encouragement|인커리지먼트|격려|📣
forgiveness|퍼기브니스|용서|🕊️
compliment|캄플러먼트|칭찬|🌸
enjoyment|인조이먼트|즐거움|😊`, sents: `
thank/you/for/your/encouragement=격려|격려해 줘서 고마워요` },
    { title: "B1 슬프고 미운 마음", items: `
sadness|새드니스|슬픔|😢
misery|미저리|비참함|😞
envy|엔비|부러움·시기|😒
suspicion|서스피션|의심|🤨
sensation|센세이션|느낌·돌풍|⚡
temper|템퍼|성질·기분|😤`, sents: `
he/has/a/bad/temper=성질|그는 성질이 나빠요` },
    { title: "B1 몸짓과 소리", items: `
gesture|제스처|몸짓|🙌
glance|글랜스|흘끗 보다|👀
stare|스테어|빤히 보다|👁️
sigh|사이|한숨·한숨 쉬다|😮‍💨
yell|옐|소리치다|📢
whistle|위슬|휘파람·호루라기|🎵`, sents: `
don't=~하지 마/stare=빤히 보다/at/people|사람들을 빤히 쳐다보지 마세요` },
    { title: "B1 마음을 말하는 형용사", items: `
fond|판드|좋아하는|💗
foolish|풀리시|어리석은|🤪
thankful|쌩크펄|감사하는|🙏
hopeful|호웁펄|희망에 찬|🌱
enthusiastic|인쑤지애스틱|열정적인|🔥
stressful|스트레스펄|스트레스가 많은|😩`, sents: `
I'm/very/fond=좋아하는/of/my/teacher=선생님|저는 선생님을 아주 좋아해요` },
    { title: "B1 아주 좋은", items: `
extraordinary|익스트로더네리|비범한·대단한|🌟
tremendous|트리멘더스|엄청난|💥
terrific|터리픽|아주 좋은|👍
glorious|글로리어스|영광스러운·찬란한|🌅
adorable|어도러블|사랑스러운|🥰
memorable|메머러블|기억에 남는|📸`, sents: `
what/a/memorable=기억에 남는/trip=여행|정말 기억에 남는 여행이에요` }
  ] },
  { title: "B1 · 일과 직업 더", level: 'B1', stages: [
    { title: "B1 직업과 직장", items: `
profession|프러페션|직업(전문직)|👔
workplace|워크플레이스|직장|🏢
consultation|칸설테이션|상담|🗣️
advisor|어드바이저|조언자|🧭
researcher|리서처|연구원|🔬
administrator|어드미니스트레이터|관리자|🗂️`, sents: `
I/have/a/consultation=상담/at/three|3시에 상담이 있어요` },
    { title: "B1 글과 지식의 사람", items: `
publisher|퍼블리셔|출판사|📚
critic|크리틱|비평가|🧐
historian|히스토리언|역사가|📜
scholar|스칼러|학자|🎓
biography|바이아그러피|전기(사람의 일생)|📖
manuscript|매뉴스크립트|원고|📝`, sents: `
she/is/writing=쓰는/a/biography=전기|그녀는 전기를 쓰고 있어요` },
    { title: "B1 운동과 공연의 사람", items: `
performer|퍼포머|공연자|🎭
referee|레퍼리|심판|🧑‍⚖️
teammate|팀메이트|팀 동료|🤝
goalkeeper|골키퍼|골키퍼|🧤
sponsor|스판서|후원자·후원하다|💰
idol|아이들|우상·아이돌|🌟`, sents: `
the/referee=심판/blew=불었다/the/whistle=호루라기|심판이 호루라기를 불었어요` },
    { title: "B1 회사의 일 더", items: `
inventory|인벤토리|재고·목록|📦
logistics|로지스틱스|물류|🚚
documentation|다큐멘테이션|서류·문서화|🗂️
voucher|바우처|상품권·쿠폰|🎟️
shipment|십먼트|배송품·선적|🚢
handbook|핸드북|안내서|📘`, sents: `
I/made/a/booking=예약/for/two|두 사람 예약했어요` },
    { title: "B1 사회의 사람", items: `
taxpayer|택스페이어|납세자|🧾
unemployed|언임플로이드|실직한|😟
donor|도우너|기증자·기부자|🤲
builder|빌더|건축업자|👷
monk|멍크|수도승|🧘
wizard|위저드|마법사|🧙`, sents: `
my/uncle=삼촌/is/a/builder=건축업자|우리 삼촌은 건축업자예요` }
  ] },
  { title: "B1 · 사회와 규칙 더", level: 'B1', stages: [
    { title: "B1 나라에 들어가고 나가기", items: `
immigration|이미그레이션|이민·출입국 관리|🛂
citizenship|시티즌십|시민권|🪪
permit|퍼밋|허가증·허락하다|📄
declaration|데클러레이션|선언·신고|📣
requirement|리콰이어먼트|요구 조건|📋
approval|어프루벌|승인|✅`, sents: `
you/need=필요하다/a/permit=허가증/to/park=주차하다/here|여기 주차하려면 허가증이 있어야 해요` },
    { title: "B1 조사와 사건", items: `
inspection|인스펙션|검사·점검|🔍
theft|쎄프트|도둑질|🦹
prosecution|프라서큐션|기소·검찰|⚖️
detention|디텐션|구금·방과 후 남기|🔒
warning|워닝|경고|⚠️
caution|코션|조심·주의|⚠️`, sents: `
please=부디/drive=운전하다/with/caution=조심|조심해서 운전하세요` },
    { title: "B1 규칙과 윤리", items: `
ethics|에씩스|윤리|⚖️
ethical|에씨컬|윤리적인|🤝
moral|모럴|도덕의·교훈|📖
compliance|컴플라이언스|준수|✅
discretion|디스크레션|재량·신중함|🤫
liable|라이어블|책임이 있는·~하기 쉬운|📜`, sents: `
is/it/ethical=윤리적인/to/test=시험하다/on/animals=동물|동물실험은 윤리적인가요?` },
    { title: "B1 공동체와 연대", items: `
solidarity|살러대러티|연대|✊
brotherhood|브러더후드|형제애|🤝
liberation|리버레이션|해방|🕊️
prosperity|프라스페러티|번영|🌾
civilization|시빌러제이션|문명|🏛️
dynasty|다이너스티|왕조|👑`, sents: `
the/dynasty=왕조/lasted=지속되었다/five/hundred/years|그 왕조는 오백 년 동안 이어졌어요` },
    { title: "B1 수와 양", items: `
proportion|프러포션|비율·부분|📊
fraction|프랙션|분수·일부|➗
minimum|미니멈|최소|⬇️
maximum|맥시멈|최대|⬆️
surplus|서플러스|흑자·남는 것|➕
acre|에이커|에이커(넓이)|🌾`, sents: `
the/maximum=최대/speed=속도/is/100/km|최고 속도는 시속 100킬로미터예요` }
  ] },
  { title: "B1 · 자주 쓰는 동사 8", level: 'B1', stages: [
    { title: "B1 겨루고 붙잡다", items: `
compete|컴피트|경쟁하다|🏁
capture|캡처|붙잡다·포착하다|📸
seize|시즈|움켜잡다·장악하다|✊
occupy|아큐파이|차지하다|🪑
retain|리테인|유지하다|🔒
threaten|쓰레튼|위협하다|⚠️`, sents: `
the/photo=사진/captured=포착했다/the/moment=순간|사진이 그 순간을 담았어요` },
    { title: "B1 알리고 가르치다", items: `
warn|원|경고하다|⚠️
educate|에주케이트|교육하다|🏫
convey|컨베이|전달하다|📨
entertain|엔터테인|즐겁게 하다|🎭
distribute|디스트리뷰트|나누어 주다|📦
accompany|어컴퍼니|동행하다|👫`, sents: `
I'll/accompany=동행하다/you/to/the/station|역까지 같이 갈게요` },
    { title: "B1 구별하고 계산하다", items: `
distinguish|디스팅귀시|구별하다|🔍
calculate|캘큘레이트|계산하다|🧮
conclude|컨클루드|결론짓다·끝내다|🏁
differ|디퍼|다르다|↔️
relate|릴레이트|관련시키다·공감하다|🔗
locate|로우케이트|찾아내다·위치시키다|📍`, sents: `
can/you/distinguish=구별하다/the/twins=쌍둥이|쌍둥이를 구별할 수 있어요?` },
    { title: "B1 넣고 섞다", items: `
insert|인서트|끼워 넣다|📥
absorb|업소브|흡수하다|🧽
stir|스터|젓다|🥄
spoil|스포일|망치다·버릇없게 만들다|🙅
punish|퍼니시|벌주다|⛔
comply|컴플라이|따르다|✅`, sents: `
stir=젓다/the/soup=수프/slowly=천천히|수프를 천천히 저어요` },
    { title: "B1 생기고 사라지다", items: `
emerge|이머지|나타나다|🌅
arise|어라이즈|생기다|🌱
fade|페이드|희미해지다|🌫️
strengthen|스트렝쓴|강화하다|💪
minimize|미니마이즈|최소로 줄이다|📉
restrict|리스트릭트|제한하다|🚫`, sents: `
the/colors=색들/faded=바랬다/in/the/sun=햇빛|색이 햇빛에 바랬어요` }
  ] },
  { title: "B1 · 꾸미는 말 더", level: 'B1', stages: [
    { title: "B1 틀리고 흐린", items: `
incorrect|인커렉트|틀린|❌
unclear|언클리어|분명하지 않은|🌫️
vague|베이그|모호한|🌫️
evident|에버던트|분명한|👀
unbelievable|언빌리버블|믿기 어려운|😲
enjoyable|인조이어블|즐거운|😊`, sents: `
the/answer=답/was/incorrect=틀린|답이 틀렸어요` },
    { title: "B1 모양을 말하는 말", items: `
horizontal|호리잔털|가로의·수평의|➖
circular|서큘러|원형의|⭕
portable|포터블|휴대용의|🎒
abstract|앱스트랙트|추상적인|🎨
passive|패시브|수동적인|😶
primitive|프리머티브|원시적인|🪨`, sents: `
this/speaker=스피커/is/portable=휴대용의|이 스피커는 들고 다닐 수 있어요` },
    { title: "B1 오직 · 순전히", items: `
merely|미얼리|단지|☝️
solely|소울리|오로지|☝️
purely|퓨얼리|순전히|💧
altogether|올터게더|완전히·모두 합해|💯
partially|파셜리|부분적으로|🌗
substantially|서브스탠셜리|상당히|📈`, sents: `
it/was/merely=단지/a/mistake=실수|그건 단지 실수였어요` },
    { title: "B1 언제든 · 어디든", items: `
whenever|웬에버|~할 때마다|🔁
wherever|웨어에버|어디든|🗺️
whoever|후에버|누구든|👥
sometime|섬타임|언젠가|🗓️
overnight|오우버나이트|밤사이·하룻밤 동안|🌙
afterward|애프터워드|나중에|⏩`, sents: `
call=전화하다/me/whenever=언제든지/you/want|원할 때 언제든 전화해요` },
    { title: "B1 어떻게 했는지 더", items: `
steadily|스테딜리|꾸준히|📈
continually|컨티뉴얼리|계속해서|🔁
beautifully|뷰티펄리|아름답게|🌸
terribly|테러블리|몹시·지독하게|😖
intentionally|인텐셔널리|일부러|🎯
traditionally|트러디셔널리|전통적으로|🏮`, sents: `
prices=가격들/rose=올랐다/steadily=꾸준히|가격이 꾸준히 올랐어요` }
  ] }
  ]);
})();
