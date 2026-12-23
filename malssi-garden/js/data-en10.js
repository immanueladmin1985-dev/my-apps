// 영어 B1 핵심 낱말 보강 둘째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 B1 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B1', [
  { title: "B1 · 장소와 시설 더", level: 'B1', stages: [
    { title: "B1 방향과 경계", items: `
northern|노던|북쪽의|⬆️
southern|서던|남쪽의|⬇️
eastern|이스턴|동쪽의|➡️
border|보더|국경·경계|🚧
location|로우케이션|위치·장소|📍
nearby|니어바이|근처의·근처에|📍`, sents: `
we/live=살다/in/the/northern=북쪽의/part=부분/of/the/city|우리는 도시 북쪽에 살아요` },
    { title: "B1 길과 항구", items: `
avenue|애버뉴|대로|🛣️
railway|레일웨이|철도|🛤️
terminal|터미널|터미널·종점|🚏
port|포트|항구|⚓
harbor|하버|항구·항만|⛵
canal|커낼|운하|🛶`, sents: `
the/ship=배/arrived=도착했다/at/the/port=항구|배가 항구에 도착했어요` },
    { title: "B1 자연 속 장소", items: `
cave|케이브|동굴|🕳️
cliff|클리프|절벽|🧗
pond|판드|연못|🪷
tent|텐트|텐트|⛺
shelter|셸터|피난처·대피소|🛖
horizon|허라이즌|수평선·지평선|🌅`, sents: `
we/slept=잤다/in/a/tent=텐트|우리는 텐트에서 잤어요` },
    { title: "B1 사람이 모이는 곳", items: `
clinic|클리닉|진료소·병원|🏥
workshop|워크샵|작업장·연수회|🛠️
resort|리조트|휴양지|🏝️
lodge|라지|산장·오두막|🏕️
academy|어캐더미|학원·학교|🏫
institute|인스터튜트|연구소·협회|🏢`, sents: `
she/works=일하다/at/a/small/clinic=진료소|그녀는 작은 진료소에서 일해요` },
    { title: "B1 이동과 관광", items: `
transportation|트랜스퍼테이션|교통·수송|🚌
tourism|투어리즘|관광업|🧳
transit|트랜짓|대중교통·통과|🚇
cargo|카고|화물|📦
ferry|페리|여객선|⛴️
aboard|어보드|탑승한·배에|🚢`, sents: `
the/ferry=여객선/leaves=떠나다/at/nine|여객선은 9시에 떠나요` }
  ] },
  { title: "B1 · 공부와 학문 더", level: 'B1', stages: [
    { title: "B1 학교와 수업", items: `
professor|프러페서|교수|👨‍🏫
academic|애커데믹|학문의·학업의|🎓
instructor|인스트럭터|강사|🧑‍🏫
instruction|인스트럭션|지시·설명|📋
curriculum|커리큘럼|교육 과정|📚
graduation|그래주에이션|졸업|🎓`, sents: `
my/graduation=졸업/is/in/February=2월|제 졸업식은 2월이에요` },
    { title: "B1 여러 학문", items: `
biology|바이알러지|생물학|🧬
geography|지아그러피|지리학|🗺️
philosophy|필라서피|철학|🤔
economics|이커나믹스|경제학|💹
mathematics|매써매틱스|수학|➗
architecture|아키텍처|건축|🏛️`, sents: `
I'm/studying=공부하는/biology=생물학/at/university=대학|저는 대학에서 생물학을 공부해요` },
    { title: "B1 시험과 평가", items: `
examination|이그재미네이션|시험·검사|📝
introduction|인트러덕션|소개·도입|👋
definition|데피니션|정의(뜻)|📖
technique|테크닉|기술·기법|🛠️
observation|압저베이션|관찰|🔭
measurement|메저먼트|측정|📏`, sents: `
please=부디/read=읽다/the/instructions=설명/carefully|설명을 잘 읽어 주세요` },
    { title: "B1 글과 말", items: `
phrase|프레이즈|구절·표현|💬
dialogue|다이얼로그|대화|🗨️
narrative|내러티브|이야기·서술|📖
commentary|카먼테리|해설·논평|🎙️
caption|캡션|사진 설명·자막|🖼️
literary|리터레리|문학의|📚`, sents: `
this/phrase=표현/is/very/useful=유용한|이 표현은 아주 유용해요` },
    { title: "B1 생각을 나타내는 말", items: `
notion|노우션|개념·생각|💭
insight|인사이트|통찰력|💡
emphasis|엠퍼시스|강조|❗
significance|시그니피컨스|중요성|📌
consideration|컨시더레이션|고려·배려|🤔
preference|프레퍼런스|선호|❤️`, sents: `
do/you/have/a/preference=선호|따로 원하시는 게 있어요?` }
  ] },
  { title: "B1 · 몸과 건강 더", level: 'B1', stages: [
    { title: "B1 몸의 안쪽", items: `
liver|리버|간|🫀
lung|렁|폐|🫁
tongue|텅|혀|👅
tissue|티슈|조직·화장지|🧻
organ|오건|장기·오르간|🫀
breath|브레쓰|숨|😮‍💨`, sents: `
take=쉬다/a/deep=깊은/breath=숨|숨을 깊이 쉬세요` },
    { title: "B1 손과 발", items: `
wrist|리스트|손목|⌚
thumb|썸|엄지손가락|👍
heel|힐|발뒤꿈치|🦶
palm|팜|손바닥|🖐️
ankle|앵클|발목|🦶
knuckle|너클|손가락 마디|✊`, sents: `
I/hurt=다쳤다/my/wrist=손목|손목을 다쳤어요` },
    { title: "B1 아플 때 쓰는 말", items: `
flu|플루|독감|🤧
surgeon|서전|외과 의사|🩺
remedy|레머디|치료법·해결책|🌿
poison|포이즌|독|☠️
heal|힐|낫다·치유하다|🩹
blister|블리스터|물집|🫧`, sents: `
the/wound=상처/healed=나았다/quickly=빨리|상처가 빨리 나았어요` },
    { title: "B1 몸과 생활", items: `
pregnant|프레그넌트|임신한|🤰
calories|캘러리즈|열량(칼로리)|🍔
appetite|애퍼타이트|식욕|🍽️
alcohol|앨커홀|술·알코올|🍷
tobacco|터배코우|담배|🚬
hunger|헝거|배고픔·굶주림|🍽️`, sents: `
this/drink=음료/has/no/calories=칼로리|이 음료는 칼로리가 없어요` },
    { title: "B1 몸의 능력", items: `
deaf|데프|귀가 들리지 않는|🦻
blind|블라인드|눈이 보이지 않는|🦯
sight|사이트|시력·광경|👁️
vision|비전|시력·전망|👁️
stamina|스태미나|체력|🏃
reflex|리플렉스|반사 작용|⚡`, sents: `
she/lost=잃었다/her/hearing=청력|그녀는 청력을 잃었어요` }
  ] },
  { title: "B1 · 사람과 관계 더", level: 'B1', stages: [
    { title: "B1 가족과 결혼", items: `
marriage|매리지|결혼|💍
divorce|디보스|이혼·이혼하다|💔
nephew|네퓨|조카(남자)|👦
niece|니스|조카(여자)|👧
grandparent|그랜드페어런트|조부모|👴
companion|컴패니언|동반자·친구|🧑‍🤝‍🧑`, sents: `
my/nephew=조카/is/five/years/old|제 조카는 다섯 살이에요` },
    { title: "B1 이름난 사람", items: `
celebrity|설레브러티|유명 인사|🌟
actress|액트리스|여배우|🎬
poet|포우잇|시인|✒️
comedian|커미디언|코미디언|🤡
politician|팔러티션|정치인|🎙️
architect|아키텍트|건축가|📐`, sents: `
she/is/a/famous=유명한/actress=여배우|그녀는 유명한 여배우예요` },
    { title: "B1 역할을 말하는 말", items: `
guardian|가디언|보호자|🛡️
supporter|서포터|지지자·후원자|📣
buyer|바이어|구매자|🛍️
dealer|딜러|판매상·딜러|🤝
survivor|서바이버|생존자|🛟
prisoner|프리즈너|죄수·포로|⛓️`, sents: `
the/survivors=생존자들/were/rescued=구조된|생존자들이 구조됐어요` },
    { title: "B1 사회 속의 사람", items: `
inhabitant|인해비턴트|주민·거주자|🏘️
civilian|시빌리언|민간인|👥
minority|마이노러티|소수(집단)|👤
pioneer|파이어니어|개척자|🧭
priest|프리스트|사제·신부|⛪
enemy|에너미|적|⚔️`, sents: `
she/works=일하다/as/a/volunteer=자원봉사자|그녀는 자원봉사자로 일해요` },
    { title: "B1 함께 지내기", items: `
relation|릴레이션|관계|🔗
interaction|인터랙션|상호 작용|🔄
loyalty|로이얼티|충성·의리|🐕
unity|유너티|단결·통일|🤝
humanity|휴매너티|인류·인간애|🌍
diversity|다이버서티|다양성|🌈`, sents: `
we/need=필요하다/more/unity=단결|우리는 더 단결해야 해요` }
  ] },
  { title: "B1 · 마음의 말 더", level: 'B1', stages: [
    { title: "B1 기대와 실망", items: `
excitement|익사이트먼트|흥분·신남|🤩
enthusiasm|인쑤지애즘|열정·열의|🔥
disappointment|디서포인트먼트|실망|😞
frustration|프러스트레이션|좌절·답답함|😤
satisfaction|새티스팩션|만족|😌
confusion|컨퓨전|혼란|😵`, sents: `
the/kids=아이들/screamed=소리 질렀다/with/excitement=흥분|아이들이 신나서 소리를 질렀어요` },
    { title: "B1 좋은 마음씨", items: `
kindness|카인드니스|친절|💗
honesty|아니스티|정직|🤞
patience|페이션스|인내심|⏳
sympathy|심퍼씨|동정·공감|🤗
appreciation|어프리시에이션|감사·이해|🙏
curiosity|큐리아서티|호기심|🧐`, sents: `
thank/you/for/your/kindness=친절|친절하게 대해 주셔서 고마워요` },
    { title: "B1 무거운 마음", items: `
guilt|길트|죄책감|😔
hatred|헤이트리드|증오|😡
rage|레이지|분노|🤬
tension|텐션|긴장|😬
grief|그리프|큰 슬픔|😢
loneliness|로운리니스|외로움|🥀`, sents: `
there/was/tension=긴장/in/the/room|방 안에 긴장감이 돌았어요` },
    { title: "B1 뜻과 의지", items: `
intention|인텐션|의도|🎯
motivation|모우티베이션|동기·의욕|🚀
determination|디터미네이션|결심·투지|💪
emotion|이모우션|감정|🎭
laughter|래프터|웃음|😂
conscious|칸셔스|의식하는·의식 있는|💭`, sents: `
I/had/no/intention=의도/of/hurting=다치게 하기/you|당신을 아프게 할 생각은 없었어요` },
    { title: "B1 사람을 말하는 형용사", items: `
talented|탤런티드|재능 있는|🌟
eager|이거|간절히 바라는|🙋
supportive|서포티브|힘이 되어 주는|🤝
realistic|리얼리스틱|현실적인|📐
rational|래셔널|이성적인|🧠
awkward|오크워드|어색한|😅`, sents: `
my/parents=부모님/are/very/supportive=힘이 되어 주는|부모님이 큰 힘이 되어 주세요` }
  ] },
  { title: "B1 · 자주 쓰는 동사 7", level: 'B1', stages: [
    { title: "B1 참석하고 대답하다", items: `
attend|어텐드|참석하다·다니다|🙋
respond|리스판드|대답하다·반응하다|💬
react|리액트|반응하다|😮
announce|어나운스|발표하다|📢
declare|디클레어|선언하다|📣
propose|프러포우즈|제안하다·청혼하다|💍`, sents: `
he/proposed=청혼했다/to/her/last/night|그는 어젯밤 그녀에게 청혼했어요` },
    { title: "B1 끌고 보여 주다", items: `
attract|어트랙트|끌어당기다|🧲
demonstrate|데먼스트레이트|보여 주다·시위하다|👩‍🏫
promote|프러모우트|홍보하다·승진시키다|📣
inspire|인스파이어|영감을 주다|✨
expose|익스포우즈|드러내다·노출시키다|🔦
observe|업저브|관찰하다|🔭`, sents: `
his/story=이야기/inspired=영감을 주었다/me|그의 이야기는 제게 영감을 줬어요` },
    { title: "B1 받아들이고 거절하다", items: `
approve|어프루브|승인하다·찬성하다|👍
reject|리젝트|거절하다|👎
insist|인시스트|고집하다·주장하다|☝️
acknowledge|액날리지|인정하다|🙆
abandon|어밴던|버리다·포기하다|🚮
possess|퍼제스|소유하다|👜`, sents: `
they/rejected=거절했다/my/idea=생각|그들은 제 생각을 거절했어요` },
    { title: "B1 맞추고 이겨 내다", items: `
adapt|어댑트|적응하다·고치다|🦎
adopt|어답트|입양하다·채택하다|🏠
overcome|오우버컴|극복하다|🧗
accomplish|어캄플리시|해내다|🏅
qualify|콸러파이|자격을 얻다|🎫
arrange|어레인지|정리하다·마련하다|🗂️`, sents: `
she/overcame=극복했다/her/fear=두려움|그녀는 두려움을 이겨 냈어요` },
    { title: "B1 살피고 없애다", items: `
examine|이그재민|검사하다·살피다|🔍
monitor|마니터|감시하다·화면|🖥️
eliminate|일리미네이트|없애다|❌
collapse|컬랩스|무너지다|🏚️
commit|커밋|저지르다·약속하다|✍️
invest|인베스트|투자하다|📈`, sents: `
the/old/bridge=다리/collapsed=무너졌다|오래된 다리가 무너졌어요` }
  ] },
  { title: "B1 · 모습과 느낌 더 2", level: 'B1', stages: [
    { title: "B1 무섭고 끔찍한", items: `
horrible|호러블|끔찍한|😱
nasty|내스티|불쾌한·못된|🤢
deadly|데들리|치명적인|☠️
tragic|트래직|비극적인|🎭
urgent|어전트|급한|🚨
silent|사일런트|조용한·소리 없는|🤫`, sents: `
it/was/a/horrible=끔찍한/accident=사고|끔찍한 사고였어요` },
    { title: "B1 멋지고 훌륭한", items: `
impressive|임프레시브|인상적인|👏
gorgeous|고저스|아주 아름다운|😍
magical|매지컬|마법 같은|🪄
spectacular|스펙태큘러|장관인|🎆
magnificent|매그니피선트|웅장한|🏰
outstanding|아웃스탠딩|뛰어난|🏅`, sents: `
the/view=경치/was/spectacular=장관인|경치가 정말 장관이었어요` },
    { title: "B1 부드럽고 약한", items: `
mild|마일드|순한·온화한|🌤️
tender|텐더|부드러운·연한|🥩
delicate|델리킷|섬세한·연약한|🌸
shallow|섈로우|얕은|🏊
steep|스팁|가파른|⛰️
distant|디스턴트|먼|🔭`, sents: `
the/water=물/is/shallow=얕은/here|여기는 물이 얕아요` },
    { title: "B1 영원하고 끝없는", items: `
eternal|이터널|영원한|♾️
endless|엔들리스|끝없는|➰
continuous|컨티뉴어스|계속되는|🔁
sacred|세이크리드|신성한|⛩️
neutral|뉴트럴|중립의|⚪
tropical|트라피컬|열대의|🌴`, sents: `
we/visited=방문했다/a/tropical=열대의/island=섬|우리는 열대 섬에 갔어요` },
    { title: "B1 눈에 보이는", items: `
visible|비저블|눈에 보이는|👀
plain|플레인|평범한·쉬운|📄
bold|보울드|대담한·굵은|🅱️
outdoor|아웃도어|야외의|🌳
graphic|그래픽|그림의·생생한|🎨
visual|비주얼|시각의|👁️`, sents: `
the/stars=별들/are/visible=보이는/tonight=오늘 밤|오늘 밤엔 별이 보여요` }
  ] },
  { title: "B1 · 어떻게 했는지 말하는 부사", level: 'B1', stages: [
    { title: "B1 제대로 · 대략", items: `
properly|프라펄리|제대로|👌
approximately|어프락시머틀리|대략|≈
roughly|러플리|대략·거칠게|≈
equally|이퀄리|똑같이|🟰
similarly|시밀럴리|비슷하게|🔁
commonly|카먼리|흔히|👥`, sents: `
it/takes=걸리다/approximately=대략/two/hours|대략 두 시간 걸려요` },
    { title: "B1 빨리 · 잠깐", items: `
rapidly|래피들리|빠르게|⚡
briefly|브리플리|잠시·간단히|⏱️
abruptly|어브럽틀리|갑자기|⚡
temporarily|템퍼레럴리|일시적으로|⏳
permanently|퍼머넌틀리|영구히|♾️
annually|애뉴얼리|해마다|📅`, sents: `
the/shop=가게/is/temporarily=일시적으로/closed=닫힌|가게가 잠시 문을 닫았어요` },
    { title: "B1 몰래 · 우연히", items: `
secretly|시크리틀리|몰래|🤫
accidentally|액시덴털리|우연히·실수로|😬
somehow|섬하우|어떻게든|🤷
surprisingly|서프라이징리|놀랍게도|😲
incredibly|인크레더블리|믿을 수 없을 만큼|🤩
randomly|랜덤리|무작위로|🎲`, sents: `
I/accidentally=실수로/deleted=지웠다/the/file=파일|실수로 파일을 지웠어요` },
    { title: "B1 공개적으로 · 공식적으로", items: `
publicly|퍼블리클리|공개적으로|📢
officially|어피셜리|공식적으로|📜
formally|포멀리|정식으로|👔
legally|리걸리|법적으로|⚖️
freely|프릴리|자유롭게|🕊️
firmly|펌리|단호하게·단단히|✊`, sents: `
the/new/store=가게/officially=공식적으로/opens=열다/tomorrow|새 가게가 내일 정식으로 문을 열어요` },
    { title: "B1 마음과 몸으로", items: `
emotionally|이모우셔널리|감정적으로|🥹
mentally|멘털리|정신적으로|🧠
physically|피지클리|육체적으로|💪
safely|세이플리|안전하게|🦺
severely|시비얼리|심하게|🌪️
lightly|라이틀리|가볍게|🪶`, sents: `
we/arrived=도착했다/safely=안전하게|우리는 무사히 도착했어요` }
  ] },
  { title: "B1 · 물건과 재료 더", level: 'B1', stages: [
    { title: "B1 공구와 장비", items: `
equipment|이큅먼트|장비|🧰
hammer|해머|망치|🔨
ladder|래더|사다리|🪜
needle|니들|바늘|🪡
wire|와이어|철사·전선|➰
pipe|파이프|관·파이프|🪈`, sents: `
hand=건네다/me/the/hammer=망치/please|망치 좀 건네주세요` },
    { title: "B1 재료와 물질", items: `
rubber|러버|고무|🧽
brick|브릭|벽돌|🧱
powder|파우더|가루|🧂
straw|스트로|빨대·짚|🥤
tin|틴|주석·깡통|🥫
crystal|크리스털|수정·결정|💎`, sents: `
the/house=집/is/made/of/brick=벽돌|그 집은 벽돌로 지어졌어요` },
    { title: "B1 집 안의 물건", items: `
carpet|카핏|카펫|🟫
sheet|시트|(종이) 한 장·시트|📄
layer|레이어|층|🍰
barrel|배럴|통|🛢️
ink|잉크|잉크|🖋️
document|다큐먼트|문서|📄`, sents: `
please=부디/sign=서명하다/this/document=문서|이 서류에 서명해 주세요` },
    { title: "B1 기기와 화면", items: `
keyboard|키보드|자판|⌨️
tablet|태블릿|태블릿·알약|📱
antenna|앤테나|안테나|📡
gadget|개짓|기기·도구|📟
cable|케이블|선·케이블|🔌
remote|리모트|리모컨·먼|📺`, sents: `
my/battery=배터리/is/almost=거의/dead=다 된|배터리가 거의 다 됐어요` },
    { title: "B1 모양과 단위", items: `
quantity|콴터티|양·수량|🔢
diameter|다이애머터|지름|⭕
curve|커브|곡선|〰️
circle|서클|원·동그라미|⭕
dot|닷|점|⚫
graph|그래프|그래프|📈`, sents: `
draw=그리다/a/circle=원/on/the/paper=종이|종이에 동그라미를 그려요` }
  ] }
  ]);
})();
