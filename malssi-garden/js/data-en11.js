// 영어 B2 핵심 낱말 보강 둘째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 B2 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B2', [
  { title: "B2 · 회사와 시장 더", level: 'B2', stages: [
    { title: "B2 회사의 종류", items: `
corporate|코퍼럿|기업의·회사의|🏢
franchise|프랜차이즈|가맹점·영업권|🍔
manufacturer|매뉴팩처러|제조업체|🏭
contractor|칸트랙터|도급업자·계약자|👷
warehouse|웨어하우스|창고|🏬
provider|프러바이더|제공자·공급업체|📶`, sents: `
the/manufacturer=제조업체/recalled=회수했다/the/cars=차들|제조업체가 차를 회수했어요` },
    { title: "B2 회사의 사람들", items: `
analyst|애널리스트|분석가|📊
entrepreneur|안트러프러너|기업가·창업가|🚀
supervisor|수퍼바이저|감독관·관리자|🧑‍💼
investor|인베스터|투자자|💼
mentor|멘토|조언자·스승|🧭
trainee|트레이니|수습 직원|🧑‍🎓`, sents: `
my/mentor=조언자/gave/me/great/advice=조언|제 멘토가 좋은 조언을 해 줬어요` },
    { title: "B2 회사가 커질 때", items: `
merger|머저|합병|🤝
acquisition|애퀴지션|인수·습득|🫴
recruitment|리크루트먼트|채용|📝
startup|스타트업|신생 기업|🚀
headquarters|헤드쿼터즈|본사|🏢
subsidiary|서브시디에리|자회사|🏬`, sents: `
the/company=회사/moved=옮겼다/its/headquarters=본사/to/Seoul|회사가 본사를 서울로 옮겼어요` },
    { title: "B2 나라의 돈", items: `
fiscal|피스컬|재정의·회계의|💹
deficit|데피싯|적자·부족|📉
bankruptcy|뱅크럽시|파산|💸
equity|에쿼티|자기 자본·공평|⚖️
audit|오딧|회계 감사|🧾
incentive|인센티브|장려책·유인|🎁`, sents: `
the/company=회사/went/into/bankruptcy=파산|그 회사는 파산했어요` },
    { title: "B2 사고팔기 더", items: `
merchandise|머천다이즈|상품|🛍️
catalog|캐털로그|목록·카탈로그|📒
rental|렌털|임대·대여|🔑
outlet|아웃렛|할인점·콘센트|🔌
seller|셀러|파는 사람|🧑‍💼
donation|도우네이션|기부|🤲`, sents: `
we/made=했다/a/donation=기부/to/the/hospital=병원|우리는 병원에 기부했어요` }
  ] },
  { title: "B2 · 나라와 역사 더", level: 'B2', stages: [
    { title: "B2 선거와 정당", items: `
presidential|프레지덴셜|대통령의|🏛️
ballot|밸럿|투표용지·투표|🗳️
voter|보우터|유권자|🧑‍🤝‍🧑
nomination|나머네이션|지명·후보 추천|📋
coalition|코우얼리션|연합·연립|🤝
convention|컨벤션|대회·관습|🎪`, sents: `
every=모든/voter=유권자/got/a/ballot=투표용지|유권자마다 투표용지를 받았어요` },
    { title: "B2 나라를 다스리는 말", items: `
governance|거버넌스|통치·관리|🏛️
legislature|레지슬레이처|입법부|📜
presidency|프레지던시|대통령직·임기|🎖️
ideology|아이디알러지|이념|💭
sovereign|사버린|주권을 가진·군주|👑
mandate|맨데이트|권한·위임|📜`, sents: `
the/presidency=대통령 임기/lasts=지속되다/five/years|대통령 임기는 5년이에요` },
    { title: "B2 옛 왕국", items: `
medieval|메디이벌|중세의|🏰
imperial|임피어리얼|제국의·황제의|👑
colonial|컬로우니얼|식민지의|🗺️
throne|쓰로운|왕좌|🪑
reign|레인|통치 기간·다스리다|👑
realm|렐름|왕국·영역|🏰`, sents: `
the/king=왕/sat/on/his/throne=왕좌|왕이 왕좌에 앉았어요` },
    { title: "B2 반란과 변화", items: `
rebel|레블|반역자·저항하다|✊
rebellion|리벨리언|반란|🔥
revolutionary|레벌루셔너리|혁명의·획기적인|💥
resistance|리지스턴스|저항|🛡️
surrender|서렌더|항복하다|🏳️
independence|인디펜던스|독립|🕊️`, sents: `
the/army=군대/finally=마침내/surrendered=항복했다|군대가 마침내 항복했어요` },
    { title: "B2 군대의 말", items: `
naval|네이벌|해군의|⚓
fleet|플릿|함대·무리|🚢
admiral|애드머럴|해군 대장|🎖️
sergeant|사전트|병장·경사|🪖
infantry|인펀트리|보병|🪖
warfare|워페어|전쟁·전투|⚔️`, sents: `
the/fleet=함대/left=떠났다/the/harbor=항구|함대가 항구를 떠났어요` }
  ] },
  { title: "B2 · 과학과 기술 더 2", level: 'B2', stages: [
    { title: "B2 물리와 수학", items: `
quantum|콴텀|양자|⚛️
particle|파티클|입자·조각|✨
equation|이퀘이전|방정식|➗
dimension|디멘션|차원·크기|📐
complexity|컴플렉서티|복잡성|🧩
axis|액시스|축|📈`, sents: `
solve=풀다/this/equation=방정식|이 방정식을 풀어요` },
    { title: "B2 기계와 장치", items: `
sensor|센서|감지기|📡
generator|제너레이터|발전기|⚡
console|칸소울|게임기·조종대|🎮
desktop|데스크탑|데스크톱 컴퓨터|🖥️
circuit|서킷|회로·순회|🔌
transmission|트랜스미션|전송·변속기|📶`, sents: `
the/sensor=감지기/turns/on/the/light=불|감지기가 불을 켜요` },
    { title: "B2 디지털 말", items: `
interactive|인터랙티브|쌍방향의|🔄
compatible|컴패터블|호환되는|🔗
synthetic|신쎄틱|합성의·인조의|🧪
silicon|실리컨|실리콘·규소|💽
archive|아카이브|기록 보관소|🗄️
encryption|인크립션|암호화|🔐`, sents: `
this/app=앱/is/compatible=호환되는/with/my/phone|이 앱은 제 휴대폰에서 돼요` },
    { title: "B2 지구와 땅", items: `
fossil|파슬|화석|🦴
altitude|앨티튜드|고도|🛫
polar|포울러|극지의|🐻‍❄️
arctic|악틱|북극의·몹시 추운|🧊
peninsula|퍼닌슐러|반도|🗾
canyon|캐니언|협곡|🏜️`, sents: `
Korea=한국/is/a/peninsula=반도|한국은 반도예요` },
    { title: "B2 자연과 생물", items: `
prey|프레이|먹이·사냥감|🐇
habitat|해비탯|서식지|🌲
wilderness|윌더니스|황야·자연 그대로의 땅|🏞️
grove|그로우브|작은 숲|🌳
nest|네스트|둥지|🪺
herd|허드|(동물의) 떼|🐄`, sents: `
the/eagle=독수리/caught=잡았다/its/prey=먹이|독수리가 먹이를 잡았어요` }
  ] },
  { title: "B2 · 몸과 의학 더 2", level: 'B2', stages: [
    { title: "B2 몸의 부분", items: `
kidney|키드니|콩팥|🫘
spine|스파인|척추|🦴
jaw|조|턱|😬
waist|웨이스트|허리|📏
skull|스컬|두개골|💀
nerve|너브|신경·용기|⚡`, sents: `
sit=앉다/up/straight=곧게/for/your/spine=척추|척추를 위해 바르게 앉으세요` },
    { title: "B2 병과 치료 더", items: `
outbreak|아웃브레이크|(병의) 발생|🦠
immunity|이뮤너티|면역|🛡️
injection|인젝션|주사|💉
tumor|투머|종양|🎗️
acute|어큐트|급성의·심한|🚨
pulse|펄스|맥박|💓`, sents: `
the/nurse=간호사/checked=확인했다/my/pulse=맥박|간호사가 제 맥박을 쟀어요` },
    { title: "B2 병원의 사람과 일", items: `
therapist|쎄러피스트|치료사|🛋️
paramedic|패러메딕|구급대원|🚑
anatomy|어내터미|해부학·몸의 구조|🫀
dental|덴털|치과의·이의|🦷
infant|인펀트|젖먹이 아기|👶
unconscious|언칸셔스|의식을 잃은|😵`, sents: `
I/have/a/dental=치과의/appointment=예약/today|오늘 치과 예약이 있어요` },
    { title: "B2 몸 상태를 말하는 말", items: `
fatigue|퍼티그|피로|😩
feverish|피버리시|열이 나는|🤒
swollen|스월런|부은|🎈
inflamed|인플레임드|염증이 난|🔥
nausea|노지어|메스꺼움|🤢
contagious|컨테이저스|전염성의|🦠`, sents: `
my/throat=목/is/inflamed=염증이 난|목에 염증이 생겼어요` },
    { title: "B2 건강한 생활", items: `
hygiene|하이진|위생|🧼
wellness|웰니스|건강·웰빙|🧘
supplement|서플러먼트|보충제|💊
sanitary|새니테리|위생의|🧻
metabolism|머태벌리즘|신진대사|🔥
endurance|인듀어런스|지구력·인내|🏃`, sents: `
wash=씻다/your/hands=손/for/good/hygiene=위생|위생을 위해 손을 씻으세요` }
  ] },
  { title: "B2 · 마음과 태도 더 2", level: 'B2', stages: [
    { title: "B2 깊은 마음", items: `
compassion|컴패션|연민·동정심|🤲
conscience|칸션스|양심|😇
dedication|데디케이션|헌신|💪
esteem|이스팀|존경·자부심|🌟
sentiment|센티먼트|정서·감정|💭
tolerance|탈러런스|관용·참을성|🤝`, sents: `
she/has/great/compassion=연민/for/others=다른 사람들|그녀는 남을 깊이 생각해요` },
    { title: "B2 괴로운 마음", items: `
distress|디스트레스|고통·괴로움|😣
obsession|업세션|집착|🌀
aggression|어그레션|공격성|😠
ignorance|이그너런스|무지|🙈
madness|매드니스|광기·미친 짓|🤪
despair|디스페어|절망|😞`, sents: `
it's/madness=미친 짓/to/drive=운전하다/in/this/storm=폭풍|이 폭풍에 운전하는 건 미친 짓이에요` },
    { title: "B2 사람의 성질", items: `
passionate|패셔닛|열정적인|🔥
persistent|퍼시스턴트|끈질긴|🐢
competent|캄피턴트|유능한|👍
sensible|센서블|분별 있는|🧠
influential|인플루엔셜|영향력 있는|📣
ignorant|이그너런트|무지한|🙈`, sents: `
she/is/very/persistent=끈질긴|그녀는 아주 끈질겨요` },
    { title: "B2 화나고 거친", items: `
furious|퓨어리어스|몹시 화난|🤬
savage|새비지|야만적인·사나운|🐺
fierce|피어스|사나운·격렬한|🐯
stern|스턴|엄한|😐
hostility|하스틸러티|적대감|⚔️
resentment|리젠트먼트|분개·원망|😒`, sents: `
he/was/furious=몹시 화난/about/the/mistake=실수|그는 그 실수에 몹시 화가 났어요` },
    { title: "B2 가까운 관계", items: `
intimate|인티밋|친밀한|💞
spouse|스파우스|배우자|💍
widow|위도우|과부|🖤
servant|서번트|하인·종|🧹
keeper|키퍼|지키는 사람·관리인|🗝️
messenger|메신저|전달자|✉️`, sents: `
please=부디/bring/your/spouse=배우자/to/the/party|파티에 배우자와 함께 오세요` }
  ] },
  { title: "B2 · 판단과 평가 말", level: 'B2', stages: [
    { title: "B2 평가하는 말", items: `
assessment|어세스먼트|평가|📝
evaluation|이밸류에이션|평가|📊
interpretation|인터프리테이션|해석|🗣️
recognition|레커그니션|인정·알아봄|🏅
classification|클래서피케이션|분류|🗂️
identification|아이덴터피케이션|신원 확인·신분증|🪪`, sents: `
please=부디/show=보여 주다/your/identification=신분증|신분증을 보여 주세요` },
    { title: "B2 예상과 가능성", items: `
expectation|익스펙테이션|기대|🌟
likelihood|라이클리후드|가능성|🎲
speculation|스페큘레이션|추측·투기|💭
necessity|너세서티|필요·필수품|❗
obligation|아블리게이션|의무|📜
exception|익셉션|예외|🚫`, sents: `
there/is/no/exception=예외/to/this/rule=규칙|이 규칙에는 예외가 없어요` },
    { title: "B2 놀람과 깨달음", items: `
coincidence|코우인시던스|우연의 일치|🎲
revelation|레벌레이션|폭로·깨달음|💡
recommendation|레커멘데이션|추천·권고|👍
clarity|클래러티|명확성|🔍
outlook|아웃룩|전망·관점|🔭
flexibility|플렉서빌러티|유연성|🤸`, sents: `
what/a/coincidence=우연의 일치|이런 우연이 다 있네요!` },
    { title: "B2 조금 · 상당히", items: `
considerably|컨시더러블리|상당히|📈
reasonably|리저너블리|합리적으로·꽤|👌
presumably|프리주머블리|아마도|🤔
inevitably|이네비터블리|어쩔 수 없이|⏳
utterly|어털리|완전히|💯
thoroughly|써로울리|철저히|🔍`, sents: `
the/house=집/was/thoroughly=철저히/cleaned=청소된|집이 구석구석 깨끗이 청소됐어요` },
    { title: "B2 따로 · 함께", items: `
separately|세퍼럿리|따로|➗
independently|인디펜던틀리|독립적으로|🚶
privately|프라이빗리|개인적으로·은밀히|🤫
individually|인디비주얼리|개별적으로|👤
accordingly|어코딩리|그에 맞게|➡️
likewise|라이크와이즈|마찬가지로|🔁`, sents: `
please=부디/pay=내다/separately=따로|따로 계산해 주세요` }
  ] },
  { title: "B2 · 자주 쓰는 동사 7", level: 'B2', stages: [
    { title: "B2 지키고 맞추다", items: `
assure|어슈어|장담하다·안심시키다|🤝
accommodate|어카머데이트|수용하다·맞추다|🏨
facilitate|퍼실리테이트|쉽게 하다·돕다|🛠️
enforce|인포스|시행하다·강요하다|👮
employ|임플로이|고용하다·쓰다|🧑‍💼
impose|임포우즈|부과하다·강요하다|⚖️`, sents: `
I/assure=장담하다/you/it's/safe=안전한|정말 안전하다고 장담해요` },
    { title: "B2 넘고 꺼내다", items: `
exceed|익시드|넘다·초과하다|📈
extract|익스트랙트|뽑아내다|🦷
execute|엑시큐트|실행하다·처형하다|▶️
grasp|그래스프|꽉 잡다·이해하다|✊
alter|올터|바꾸다·고치다|✂️
cease|시스|그치다·중단하다|⏹️`, sents: `
do/not/exceed=넘다/the/speed=속도/limit=제한|제한 속도를 넘지 마세요` },
    { title: "B2 닦고 쓸다", items: `
sweep|스윕|쓸다|🧹
wipe|와이프|닦다|🧽
drain|드레인|물을 빼다·배수관|🚰
smash|스매시|박살 내다|💥
sneak|스닉|살금살금 가다|🐈
slam|슬램|쾅 닫다|🚪`, sents: `
please=부디/wipe=닦다/the/table=탁자|탁자 좀 닦아 주세요` },
    { title: "B2 뽑고 바치다", items: `
elect|일렉트|선출하다|🗳️
nominate|나머네이트|지명하다·추천하다|📋
dedicate|데디케이트|바치다·헌신하다|💐
manufacture|매뉴팩처|제조하다|🏭
showcase|쇼우케이스|선보이다·진열장|🖼️
illustrate|일러스트레이트|설명하다·삽화를 넣다|🎨`, sents: `
they/elected=선출했다/a/new/leader=지도자|그들은 새 지도자를 뽑았어요` },
    { title: "B2 감시하고 조사하다", items: `
probe|프로우브|조사하다·탐사선|🔍
supervise|수퍼바이즈|감독하다|👀
intercept|인터셉트|가로채다|✋
enroll|인로울|등록하다|📝
mediate|미디에이트|중재하다|🤝
concede|컨시드|인정하다·내주다|🏳️`, sents: `
I/need=필요하다/to/withdraw=인출하다/some/money|돈을 좀 찾아야 해요` }
  ] },
  { title: "B2 · 꾸며 주는 말 더", level: 'B2', stages: [
    { title: "B2 훌륭하고 멋진", items: `
exceptional|익셉셔널|특출한|🌟
fabulous|패뷸러스|굉장한|🤩
superb|수퍼브|최고의|👌
elegant|엘리건트|우아한|🦢
authentic|오쎈틱|진짜의·정통의|✅
legendary|레전데리|전설적인|🏆`, sents: `
the/food=음식/was/superb=최고의|음식이 최고였어요` },
    { title: "B2 알맞고 쓸 만한", items: `
adequate|애디퀏|충분한·적절한|👌
viable|바이어블|실행 가능한|✅
optimal|압티멀|최적의|🎯
beneficial|베너피셜|이로운|🌱
profitable|프라피터블|수익성 있는|💰
transparent|트랜스페어런트|투명한|🪟`, sents: `
exercise=운동/is/beneficial=이로운/for/health=건강|운동은 건강에 이로워요` },
    { title: "B2 단단하고 빽빽한", items: `
stiff|스티프|뻣뻣한|🪵
dense|덴스|빽빽한·짙은|🌫️
hollow|할로우|속이 빈|🕳️
neat|니트|깔끔한|✨
rigid|리지드|단단한·엄격한|🧱
brittle|브리틀|부서지기 쉬운|🥨`, sents: `
my/neck=목/feels=느껴지다/stiff=뻣뻣한|목이 뻐근해요` },
    { title: "B2 이상하고 까다로운", items: `
absurd|업서드|터무니없는|🤪
bizarre|비자|기이한|👽
tricky|트리키|까다로운|🧩
risky|리스키|위험한|🎲
subtle|서틀|미묘한|🌫️
profound|프러파운드|깊은·심오한|🌊`, sents: `
this/question=질문/is/a/bit/tricky=까다로운|이 질문은 좀 까다로워요` },
    { title: "B2 보이지 않고 끝없는", items: `
invisible|인비저블|보이지 않는|👻
unlimited|언리미티드|무제한의|♾️
explicit|익스플리싯|분명한·노골적인|📢
exotic|이그자틱|이국적인|🌺
suburban|서버번|교외의|🏘️
seasonal|시저널|계절의|🍂`, sents: `
this/plan=요금제/has/unlimited=무제한의/data=데이터|이 요금제는 데이터가 무제한이에요` }
  ] }
  ]);
})();
