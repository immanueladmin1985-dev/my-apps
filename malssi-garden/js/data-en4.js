// 영어 B1 단어 (말씨정원). 생활 영어 2(A2) 다음 단계로, 의견을 말하고 일·관계·사회를 이야기할 때 쓰는 낱말을 주제별로 골라 직접 만들었다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻
(function () {
  var U = window.LANGS.en.units, units = [];
  function S(title, items, sent) { return { title: title, items: items.trim(), sents: sent.trim() }; }
  units.push({ title: 'B1 · 일과 직장', level: 'B1', stages: [
    S('B1 회사 생활', `
colleague|칼리그|동료|🧑‍💼
manager|매니저|관리자·팀장|👔
conference|칸퍼런스|회의·학회|🎤
shift|쉬프트|교대 근무·근무 시간|🔄
agenda|어젠다|회의 안건|📝
department|디파트먼트|부서|🏢`, `
I/work=일하다/the/night=밤/shift=교대 근무/this/week=이번 주|이번 주에는 야간 근무를 해요
my/colleague=동료/helped=도왔다/me=나를/a/lot=많이|동료가 저를 많이 도와줬어요`),
    S('B1 일자리 구하기', `
apply|어플라이|지원하다|📝
interview|인터뷰|면접|🤝
experience|익스피리언스|경험|🧭
skill|스킬|기술·능력|🛠️
wage|웨이지|임금·시급|💵
position|포지션|자리·직위|💺`, `
I/applied=지원했다/for/the/position=자리|그 자리에 지원했어요
do/you=너/have=있다/any=어떤/experience=경험|경험이 있으세요?`),
    S('B1 업무', `
task|태스크|할 일·업무|✅
schedule|스케줄|일정|📅
report|리포트|보고서·보고하다|📊
contract|컨트랙트|계약(서)|📜
client|클라이언트|고객·의뢰인|🙋
budget|버짓|예산|🧮`, `
I/need=필요하다/to/finish=끝내다/this/report=보고서|이 보고서를 끝내야 해요
the/client=고객/signed=서명했다/the/contract=계약서|고객이 계약서에 서명했어요`),
    S('B1 일하는 방식', `
responsible|리스판서블|책임이 있는|🧑‍✈️
organize|오거나이즈|정리하다·준비하다|🗂️
achieve|어치브|이루다·달성하다|🏆
improve|임프루브|나아지다·개선하다|📈
support|서포트|돕다·지원하다|🤲
focus|포커스|집중하다|🎯`, `
we/achieved=이뤘다/our/goal=목표/this/year=올해|올해 우리는 목표를 이뤘어요
I/can't=못하다/focus=집중하다/when/it's=~이다/noisy=시끄러운|시끄러우면 집중을 못 해요`),
    S('B1 그만두기와 쉬기', `
quit|퀴트|그만두다|🚪
retire|리타이어|은퇴하다|🏖️
promotion|프로모션|승진|⬆️
career|커리어|경력·직업 생활|🪜
part-time|파트타임|시간제의·아르바이트의|⏳
overtime|오버타임|야근·초과 근무|🌙`, `
she/got=받았다/a/promotion=승진|그녀는 승진했어요
I/worked=일했다/overtime=야근/again=또/yesterday=어제|어제 또 야근했어요`)
  ] });
  units.push({ title: 'B1 · 생각과 의견', level: 'B1', stages: [
    S('B1 생각하기', `
opinion|오피니언|의견|💬
assume|어숨|여기다·가정하다|💭
disagree|디스어그리|반대하다·생각이 다르다|👎
imagine|이매진|상상하다|🌈
suppose|서포즈|생각하다·추측하다|🤔
consider|컨시더|곰곰이 생각하다·고려하다|🧠`, `
in/my/opinion=의견|제 생각에는요
imagine=상상하다/living=사는 것/by/the/sea=바다|바닷가에 산다고 상상해 봐요`),
    S('B1 이유와 결과', `
reason|리즌|이유|❓
result|리절트|결과|📋
cause|코즈|원인·일으키다|💥
effect|이펙트|효과·영향|🌊
advantage|어드밴티지|장점|➕
disadvantage|디스어드밴티지|단점|➖`, `
what's=무엇이다/the/reason=이유|이유가 뭐예요?
it/has=있다/many=많은/advantages=장점|장점이 많아요`),
    S('B1 고르고 정하기', `
select|설렉트|고르다·선택하다|☑️
choice|초이스|선택|🔀
prefer|프리퍼|더 좋아하다|💗
suggest|서제스트|제안하다|💡
recommend|레커멘드|추천하다|⭐
compare|컴페어|비교하다|🆚`, `
I/prefer=더 좋아하다/tea=차/to/coffee=커피|저는 커피보다 차가 더 좋아요
can/you=너/recommend=추천하다/a/good=좋은/book=책|좋은 책 추천해 줄래요?`),
    S('B1 설명하기', `
clarify|클래러파이|분명히 밝히다|🔦
describe|디스크라이브|묘사하다·설명하다|🖼️
mention|멘션|언급하다|🗣️
instance|인스턴스|사례·경우|📌
define|디파인|뜻을 밝히다·정의하다|📖
detail|디테일|자세한 내용|🔬`, `
can/you=너/clarify=분명히 밝히다/that=그것/point=점|그 점을 분명히 말해 줄래요?
for/instance=사례/I/love=사랑하다/jazz=재즈|예를 들면 저는 재즈를 좋아해요`),
    S('B1 확신과 의심', `
definitely|데피니틀리|틀림없이·확실히|✔️
certain|서튼|확신하는·어떤|🔒
doubt|다웃|의심·의심하다|🤨
probably|프라버블리|아마|🌥️
possible|파서블|가능한|🚪
impossible|임파서블|불가능한|🚫`, `
I'll=나는 ~할 것이다/definitely=틀림없이/come=오다|꼭 갈게요
it's=그것은 ~이다/probably=아마/true=사실인|아마 사실일 거예요`)
  ] });
  units.push({ title: 'B1 · 감정과 관계', level: 'B1', stages: [
    S('B1 기분', `
grateful|그레이트풀|고마워하는|🙏
anxious|앵셔스|불안한|😰
upset|업셋|속상한|😣
relieved|릴리브드|안심한|😮‍💨
disappointed|디서포인티드|실망한|😞
embarrassed|임배러스트|창피한|😳`, `
I'm=나는 ~이다/grateful=고마워하는/for/your/help=도움|도와줘서 고마워요
I/feel=느끼다/anxious=불안한/about/tomorrow=내일|내일 일이 불안해요`),
    S('B1 마음 쓰기', `
comfort|컴퍼트|위로하다·편안함|🫂
appreciate|어프리시에이트|고마워하다·진가를 알다|💐
trust|트러스트|믿다·신뢰|🤝
forgive|퍼기브|용서하다|🕊️
admire|어드마이어|감탄하다·우러러보다|😍
respect|리스펙트|존중하다|🙇`, `
I/really=정말/appreciate=고마워하다/it|정말 고마워요
I/admire=우러러보다/my/teacher=선생님|저는 우리 선생님을 존경해요`),
    S('B1 사람 사이', `
relationship|릴레이션쉽|관계|🔗
partner|파트너|짝·동반자|👫
acquaintance|어퀘인턴스|아는 사람|🙂
stranger|스트레인저|낯선 사람|🕶️
guest|게스트|손님|🛎️
relative|렐러티브|친척|👪`, `
he's=그는 ~이다/just=그저/an/acquaintance=아는 사람|그는 그냥 아는 사람이에요
don't=~하지 마/talk=말하다/to/strangers=낯선 사람|낯선 사람과 말하지 마세요`),
    S('B1 다툼과 화해', `
argue|아규|말다툼하다|🗯️
fight|파이트|싸우다|🥊
complain|컴플레인|불평하다|😤
apologize|어팔러자이즈|사과하다|🙏
insult|인설트|모욕(하다)|💢
blame|블레임|탓하다|👉`, `
I'm=나는 ~이다/sorry=미안한/I/blamed=탓했다/you=너|당신을 탓해서 미안해요
that's=그것은 ~이다/an/insult=모욕|그건 모욕이에요`),
    S('B1 성격', `
modest|마디스트|겸손한|🌾
reliable|릴라이어블|믿을 만한|🛟
polite|펄라이트|예의 바른|🎩
selfish|셀피쉬|이기적인|🙄
generous|제너러스|너그러운·인심 좋은|🎁
confident|칸피던트|자신감 있는|💪`, `
she's=그녀는 ~이다/kind=친절한/and/reliable=믿을 만한|그녀는 친절하고 믿음직해요
be/confident=자신감 있는|자신감을 가지세요`)
  ] });
  units.push({ title: 'B1 · 미디어와 기술', level: 'B1', stages: [
    S('B1 인터넷', `
browser|브라우저|인터넷 창 (브라우저)|🧭
offline|오프라인|인터넷 없이·접속이 끊긴|📴
search engine|서치 엔진|검색 엔진|🔎
upload|업로드|올리다|⬆️
username|유저네임|사용자 이름|🪪
account|어카운트|계정·계좌|👤`, `
enter=넣다/your/username=사용자 이름/here=여기|여기에 아이디를 넣으세요
the/app=앱/works=작동하다/offline=인터넷 없이|그 앱은 인터넷 없이도 돼요`),
    S('B1 기기 쓰기', `
device|디바이스|기기|📱
screen|스크린|화면|🖥️
charge|차지|충전하다·요금|🔌
install|인스톨|설치하다|💽
update|업데이트|업데이트하다|🔄
delete|딜리트|지우다|🗑️`, `
my/phone=전화기/needs=필요하다/to/charge=충전하다|휴대폰을 충전해야 해요
please/delete=지우다/that/photo=사진|그 사진 지워 주세요`),
    S('B1 뉴스와 방송', `
news|뉴스|뉴스·소식|📰
article|아티클|기사|🗞️
headline|헤드라인|머리기사·제목|🔠
channel|채널|채널|📺
advertisement|애드버타이즈먼트|광고|📢
journalist|저널리스트|기자|🎙️`, `
did/you=너/watch=보다/the/news=뉴스|뉴스 봤어요?
I/read=읽었다/an/interesting=재미있는/article=기사|재미있는 기사를 읽었어요`),
    S('B1 소통', `
notification|노티피케이션|알림|🔔
reply|리플라이|답장하다|↩️
subscribe|서브스크라이브|구독하다|📬
post|포스트|게시하다·게시물|📌
comment|카멘트|댓글·의견|💭
contact|칸택트|연락하다|📇`, `
please/reply=답장하다/soon=곧|빨리 답장해 주세요
I'll=나는 ~할 것이다/contact=연락하다/you=너/tomorrow=내일|내일 연락할게요`),
    S('B1 문제와 해결', `
problem|프라블럼|문제|⚠️
solve|솔브|풀다·해결하다|🧩
error|에러|오류|❌
crash|크래쉬|멈추다·충돌하다|💥
restart|리스타트|다시 시작하다|🔁
connect|커넥트|연결하다|🔗`, `
try=해 보다/to/restart=다시 시작하다/the/computer=컴퓨터|컴퓨터를 다시 켜 보세요
I/can't=못하다/connect=연결하다/to/the/internet=인터넷|인터넷에 연결이 안 돼요`)
  ] });
  units.push({ title: 'B1 · 사회와 환경', level: 'B1', stages: [
    S('B1 환경', `
environment|인바이런먼트|환경|🌍
pollution|펄루션|오염|🏭
recycle|리사이클|재활용하다|♻️
plastic|플래스틱|플라스틱|🥤
energy|에너지|에너지|⚡
waste|웨이스트|쓰레기·낭비하다|🚮`, `
we/should=~해야 한다/recycle=재활용하다/more=더|우리는 더 재활용해야 해요
don't=~하지 마/waste=낭비하다/water=물|물을 낭비하지 마세요`),
    S('B1 기후와 자연', `
climate|클라이밋|기후|🌡️
drought|드라우트|가뭄|🏜️
wildlife|와일드라이프|야생 동물|🦊
ocean|오션|바다·대양|🌊
protect|프러텍트|보호하다|🛡️
disappear|디서피어|사라지다|🫥`, `
we/must=~해야 한다/protect=보호하다/the/forest=숲|우리는 숲을 지켜야 해요
many=많은/farms=농장/suffer=겪다/from/drought=가뭄|많은 농장이 가뭄을 겪어요`),
    S('B1 마을과 나라', `
community|커뮤니티|지역 사회·공동체|🏘️
government|거번먼트|정부|🏛️
citizen|시티즌|시민|🧑‍🤝‍🧑
law|로|법|⚖️
population|파퓰레이션|인구|👥
public|퍼블릭|공공의·대중|🚏`, `
this/is=~이다/a/public=공공의/library=도서관|여기는 공공 도서관이에요
everyone=모두/must=~해야 한다/follow=따르다/the/law=법|모두 법을 지켜야 해요`),
    S('B1 돕기와 참여', `
volunteer|발런티어|자원봉사(하다)|🙋
donate|도네이트|기부하다|💝
charity|채리티|자선 단체|🎗️
campaign|캠페인|캠페인·운동|📣
participate|파티서페이트|참여하다|🙌
event|이벤트|행사|🎪`, `
I/volunteer=자원봉사하다/every=매/weekend=주말|저는 주말마다 봉사해요
everyone=모두/can=~할 수 있다/participate=참여하다|누구나 참여할 수 있어요`),
    S('B1 문제와 변화', `
crime|크라임|범죄|🚨
poverty|파버티|가난|🥣
safety|세이프티|안전|🦺
increase|인크리스|늘다·늘리다|📈
decrease|디크리스|줄다·줄이다|📉
unemployment|언임플로이먼트|실업|🪧`, `
prices=물가/increased=올랐다/again=또|물가가 또 올랐어요
safety=안전/comes=오다/first=먼저|안전이 먼저예요`)
  ] });
  units.push({ title: 'B1 · 건강과 생활 습관', level: 'B1', stages: [
    S('B1 몸 돌보기', `
fitness|피트니스|체력·몸 관리|🏋️
workout|워크아웃|운동 (몸 단련)|🤸
nutrition|뉴트리션|영양|🍎
lifestyle|라이프스타일|생활 방식|🏡
posture|파스처|자세|🧍
energy drink|에너지 드링크|에너지 음료|🥫`, `
I/do=하다/a/short=짧은/workout=운동/every=매/morning=아침|매일 아침 짧게 운동해요
good=좋은/posture=자세/is=~이다/important=중요한|바른 자세가 중요해요`),
    S('B1 아플 때', `
symptom|심텀|증상|🤒
bruise|브루즈|멍|🟣
allergy|앨러지|알레르기|🤧
injury|인저리|부상|🩹
recover|리커버|회복하다|💪
prescription|프리스크립션|처방전|📄`, `
I/have=있다/an/allergy=알레르기/to/peanuts=땅콩|저는 땅콩 알레르기가 있어요
I/hope=바라다/you=너/recover=회복하다/soon=곧|빨리 낫기를 바라요`),
    S('B1 마음 건강', `
pressure|프레셔|압박·부담|🗜️
meditate|메디테이트|명상하다|🧘
exhausted|이그조스티드|기진맥진한|🥵
depressed|디프레스트|우울한|🌧️
calm|캄|차분한|🍃
mood|무드|기분|🎭`, `
I/feel=느끼다/a/lot=많이/of/pressure=압박|부담을 많이 느껴요
I/meditate=명상하다/for/ten=10/minutes=분|저는 10분 동안 명상해요`),
    S('B1 잠과 하루', `
asleep|어슬립|잠든|😴
awake|어웨이크|깨어 있는|👀
nap|냅|낮잠|💤
alarm|얼람|알람|⏰
routine|루틴|일과·늘 하는 순서|🔂
oversleep|오버슬립|늦잠 자다|🛌`, `
I/fell=빠졌다/asleep=잠든/on/the/sofa=소파|소파에서 잠들었어요
I/take=자다/a/short=짧은/nap=낮잠/after/lunch=점심|점심 먹고 잠깐 낮잠을 자요`),
    S('B1 음식 습관', `
protein|프로틴|단백질|🥚
organic|오개닉|유기농의|🌿
calorie|캘러리|칼로리|🔥
greasy|그리시|기름진|🍟
skip|스킵|거르다·건너뛰다|⏭️
portion|포션|1인분·몫|🍽️`, `
don't=~하지 마/skip=거르다/breakfast=아침밥|아침을 거르지 마세요
this/food=음식/is=~이다/too=너무/greasy=기름진|이 음식은 너무 기름져요`)
  ] });
  units.push({ title: 'B1 · 여행과 문제 해결', level: 'B1', stages: [
    S('B1 여행 준비', `
visa|비자|비자 (입국 허가)|🛂
itinerary|아이티너레리|여행 일정|🗓️
baggage claim|배기지 클레임|짐 찾는 곳|🛄
destination|데스티네이션|목적지|📍
journey|저니|여정·여행|🛤️
abroad|어브로드|해외로·해외에|✈️`, `
do/I/need=필요하다/a/visa=비자|비자가 필요해요?
have=가지다/a/safe=안전한/journey=여행|조심히 다녀오세요`),
    S('B1 공항과 길', `
departure|디파처|출발|🛫
arrival|어라이벌|도착|🛬
boarding pass|보딩 패스|탑승권|🎫
customs|커스텀즈|세관|🛃
direction|디렉션|방향|🧭
landmark|랜드마크|명소·눈에 띄는 건물|🗼`, `
show=보여 주다/me=나/your/boarding pass=탑승권|탑승권 보여 주세요
which=어느/direction=방향/is=~이다/the/station=역|역은 어느 쪽이에요?`),
    S('B1 숙소에서', `
hostel|하스텔|호스텔 (저렴한 숙소)|🛏️
lobby|라비|로비|🪑
room service|룸 서비스|룸서비스|🍱
key card|키 카드|카드 열쇠|💳
facilities|퍼실리티즈|시설|🏊
available|어베일러블|이용할 수 있는·빈|🟢`, `
let's=~하자/meet=만나다/in/the/lobby=로비|로비에서 만나요
is=~이다/a/room=방/available=빈|빈방 있어요?`),
    S('B1 곤란할 때', `
lost and found|로스트 앤 파운드|분실물 보관소|📦
steal|스틸|훔치다|🦹
emergency|이머전시|비상·응급|🚑
police|펄리스|경찰|👮
embassy|엠버시|대사관|🏳️
insurance|인슈어런스|보험|📑`, `
my/wallet=지갑/was=~였다/stolen=도둑맞은|지갑을 도둑맞았어요
call=부르다/the/police=경찰|경찰을 불러 주세요`),
    S('B1 부탁하기', `
favor|페이버|부탁·호의|🫶
permission|퍼미션|허락|✅
assist|어시스트|거들다·돕다|🧑‍🔧
currency|커런시|통화 (나라의 돈)|💱
warranty|워런티|품질 보증|🧾
postpone|포스트폰|미루다·연기하다|⏸️`, `
can=~할 수 있다/I/ask=부탁하다/a/favor=부탁|부탁 하나 해도 될까요?
we/have=~해야 한다/to/postpone=미루다/the/trip=여행|여행을 미뤄야 해요`)
  ] });
  units.push({ title: 'B1 · 자주 쓰는 동사 3', level: 'B1', stages: [
    S('B1 동사 ①', `
allow|얼라우|허락하다|🆗
avoid|어보이드|피하다|↪️
continue|컨티뉴|계속하다|▶️
expect|익스펙트|기대하다·예상하다|🔮
manage|매니지|해내다·관리하다|🧑‍💼
notice|노티스|알아차리다|👁️`, `
I/didn't=~하지 않았다/notice=알아차리다/it|그걸 못 알아챘어요
we/managed=해냈다/to/finish=끝내다/on/time=제때|우리는 제때 끝냈어요`),
    S('B1 동사 ②', `
offer|오퍼|권하다·제안하다|🤲
predict|프리딕트|예측하다|📡
prevent|프리벤트|막다·예방하다|🛑
reduce|리듀스|줄이다|🔽
remind|리마인드|다시 알려 주다|📌
require|리콰이어|필요로 하다|📎`, `
please=부디/remind=알려 주다/me=나/tomorrow=내일|내일 다시 알려 주세요
he/offered=권했다/me=나/a/drink=음료|그가 마실 것을 권했어요`),
    S('B1 동사 ③', `
deal with|딜 위드|처리하다·다루다|🧰
depend|디펜드|달려 있다·의지하다|🪢
develop|디벨럽|발전하다·개발하다|🌱
discover|디스커버|발견하다|🔍
encourage|인커리지|격려하다|📣
include|인클루드|포함하다|📦`, `
it/depends=달려 있다/on/the/weather=날씨|날씨에 따라 달라요
does=~하니/the/price=가격/include=포함하다/breakfast=아침밥|그 값에 아침 식사가 포함돼요?`),
    S('B1 동사 ④', `
mind|마인드|꺼리다·신경 쓰다|🤷
pretend|프리텐드|~인 척하다|🎭
realize|리얼라이즈|깨닫다|💡
refuse|리퓨즈|거절하다|🙅
regret|리그렛|후회하다|😔
succeed|석시드|성공하다|🏅`, `
do/you=너/mind=꺼리다/if/I/sit=앉다/here=여기|여기 앉아도 될까요?
I/don't=~하지 않다/regret=후회하다/it|그거 후회하지 않아요`),
    S('B1 동사 ⑤', `
belong|빌롱|~의 것이다·속하다|🏷️
squeeze|스퀴즈|짜다·꽉 쥐다|🍋
hang|행|걸다|🖼️
hide|하이드|숨기다·숨다|🙈
lie|라이|거짓말하다·눕다|🤥
shout|샤우트|소리치다|📢`, `
this/bag=가방/belongs=~의 것이다/to/me=나|이 가방은 제 거예요
please=부디/don't=~하지 마/shout=소리치다|소리 지르지 마세요`)
  ] });
  units.push({ title: 'B1 · 모습과 상태', level: 'B1', stages: [
    S('B1 모양과 크기', `
huge|휴지|거대한|🐘
tiny|타이니|아주 작은|🐜
narrow|내로우|좁은|↔️
wide|와이드|넓은|🛣️
round|라운드|둥근|⚪
flat|플랫|평평한|📄`, `
the/room=방/is=~이다/narrow=좁은|방이 좁아요
look=보다/at/that/huge=거대한/ship=배|저 큰 배 좀 봐요`),
    S('B1 느낌과 상태', `
smooth|스무드|매끄러운|🧈
rough|러프|거친|🪨
sharp|샤프|날카로운|🔪
loose|루스|헐거운|👖
tight|타이트|꽉 끼는|🩳
solid|살리드|단단한·고체의|🧱`, `
these=이것들/shoes=신발/are=~이다/too=너무/tight=꽉 끼는|이 신발은 너무 꽉 껴요
the/ice=얼음/is=~이다/solid=단단한/now=이제|얼음이 이제 단단해요`),
    S('B1 평가하는 말', `
amazing|어메이징|놀라운|🤩
terrible|테러블|끔찍한|😖
awful|오플|형편없는|🤢
excellent|엑설런트|훌륭한|💯
ordinary|오디너리|평범한|😐
unusual|언유주얼|특이한|🦄`, `
the/food=음식/was=~였다/excellent=훌륭한|음식이 훌륭했어요
it's=그것은 ~이다/an/unusual=특이한/name=이름|특이한 이름이네요`),
    S('B1 어렵고 쉬운 정도', `
simple|심플|간단한|🔹
complicated|캄플리케이티드|복잡한|🕸️
convenient|컨비니언트|편리한|🛒
useful|유스풀|쓸모 있는|🧰
useless|유슬리스|쓸모없는|🪫
necessary|네서세리|필요한|❗`, `
this/app=앱/is=~이다/really=정말/useful=쓸모 있는|이 앱 정말 유용해요
is=~이다/it/necessary=필요한|그게 꼭 필요해요?`),
    S('B1 사람의 모습', `
tall|톨|키가 큰|🦒
slim|슬림|날씬한|🧍
curly|컬리|곱슬곱슬한|➰
bald|볼드|대머리의|👨‍🦲
elderly|엘더리|나이가 지긋한|👵
attractive|어트랙티브|매력적인|✨`, `
she/has=가지다/curly=곱슬곱슬한/hair=머리카락|그녀는 곱슬머리예요
my/father=아버지/is=~이다/tall=키가 큰|우리 아버지는 키가 커요`)
  ] });
  units.push({ title: 'B1 · 이어 주는 말', level: 'B1', stages: [
    S('B1 이어 주는 말 ①', `
however|하우에버|하지만·그러나|🔀
although|올도|비록 ~이지만|🌗
unless|언레스|~하지 않으면|🚧
instead|인스테드|대신에|🔄
besides|비사이즈|게다가|➕
therefore|데어포어|그러므로|➡️`, `
let's=~하자/walk=걷다/instead=대신에|대신 걸어가요
although=~이지만/it/was=~였다/cold=추운/we/went=갔다/out=밖에|추웠지만 우리는 나갔어요`),
    S('B1 이어 주는 말 ②', `
finally|파이널리|마침내·마지막으로|🏁
actually|액추얼리|사실은|🫢
especially|이스페셜리|특히|🌟
recently|리슨틀리|최근에|🆕
suddenly|서든리|갑자기|⚡
eventually|이벤추얼리|결국|🔚`, `
I/finally=마침내/found=찾았다/my/keys=열쇠|드디어 열쇠를 찾았어요
actually=사실은/I/don't=~하지 않다/like=좋아하다/it|사실 그거 안 좋아해요`),
    S('B1 이어 주는 말 ③', `
almost|올모스트|거의|🔜
nearly|니얼리|거의|🤏
hardly|하들리|거의 ~않다|🫥
barely|베얼리|겨우·간신히|🪶
rather|래더|오히려·꽤|↩️
enough|이너프|충분한·충분히|🈵`, `
I'm=나는 ~이다/almost=거의/ready=준비된|거의 준비됐어요
is=~이다/this/enough=충분한|이거면 충분해요?`),
    S('B1 이어 주는 말 ④', `
during|듀어링|~ 동안|🕰️
since|신스|~ 이후로·~이니까|🔙
until|언틸|~까지|⏹️
while|와일|~하는 동안|⏯️
as soon as|애즈 순 애즈|~하자마자|🏃‍♂️
in case|인 케이스|~할 경우에 대비해|☂️`, `
call=전화하다/me=나/as soon as=~하자마자/you/arrive=도착하다|도착하자마자 전화해요
take=가져가다/an/umbrella=우산/in case=~할 경우에 대비해/it/rains=비가 오다|비 올지 모르니 우산 가져가요`),
    S('B1 이어 주는 말 ⑤', `
either|이더|둘 중 하나·~도 (아니다)|☯️
neither|니더|둘 다 아닌|🚫
both|보쓰|둘 다|✌️
whole|홀|전체의|🔵
each|이치|각각의|🔢
several|세버럴|몇몇의|🔣`, `
I/like=좋아하다/both=둘 다|둘 다 좋아요
I/read=읽었다/the/whole=전체의/book=책|책을 다 읽었어요`)
  ] });
  // 생활 영어 2(A2) 마지막 단원 뒤에 넣는다
  var at = -1;
  U.forEach(function (u, k) { if (u.level === 'A2') at = k; });
  if (at < 0) at = U.length - 1;
  U.splice.apply(U, [at + 1, 0].concat(units));
})();
