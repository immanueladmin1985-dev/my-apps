// 영어 B2 핵심 낱말 보강 (말씨정원). CEFR-J 낱말 목록과 맞춰 보고 빠진 B2 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B2', [
  { title: "B2 · 정치와 제도 더", level: 'B2', stages: [
    { title: "B2 나라를 이끄는 사람", items: `
minister|미니스터|장관·목사|🧑‍💼
parliament|팔러먼트|의회·국회|🏛️
senator|세너터|상원 의원|🎙️
ambassador|앰배서더|대사(외교관)|🌐
cabinet|캐비닛|내각·장식장|🗄️
deputy|데퓨티|부(副)·대리|🪪`, sents: `
the/minister=장관/gave/a/speech=연설|장관이 연설을 했어요` },
    { title: "B2 정치의 말", items: `
federal|페더럴|연방의|🏛️
liberal|리버럴|진보적인·자유로운|🕊️
legislation|레지슬레이션|법률·입법|📜
reform|리폼|개혁·개혁하다|🔧
electoral|일렉터럴|선거의|🗳️
regime|레이짐|정권·체제|🏰`, sents: `
the/government=정부/plans=계획하다/a/tax=세금/reform=개혁|정부가 세금 개혁을 계획하고 있어요` },
    { title: "B2 나라와 나라 사이", items: `
treaty|트리티|조약|🤝
alliance|얼라이언스|동맹|🤝
diplomatic|디플러매틱|외교의|🌐
territory|테러토리|영토·구역|🗺️
province|프라빈스|주·지방|🗾
revolution|레벌루션|혁명|✊`, sents: `
the/two/countries=나라들/signed=서명했다/a/treaty=조약|두 나라가 조약을 맺었어요` },
    { title: "B2 시위와 여론", items: `
protest|프로우테스트|항의·시위|📢
rally|랠리|집회·회복하다|📣
criticism|크리티시즘|비판|🗯️
controversy|칸트러버시|논란|🔥
scandal|스캔들|추문|📰
propaganda|프라퍼갠더|선전(정치)|📯`, sents: `
there/was/a/big=큰/protest=시위/downtown=시내에|시내에서 큰 시위가 있었어요` },
    { title: "B2 군대와 안보", items: `
navy|네이비|해군|⚓
missile|미설|미사일|🚀
weapon|웨펀|무기|🗡️
troops|트룹스|군대·병력|🪖
commander|커맨더|지휘관|🎖️
veteran|베터런|퇴역 군인·베테랑|🎖️`, sents: `
my/grandfather=할아버지/was/in/the/navy=해군|할아버지는 해군에 계셨어요` }
  ] },
  { title: "B2 · 경제와 기업 더", level: 'B2', stages: [
    { title: "B2 돈을 다루는 말", items: `
investment|인베스트먼트|투자|📈
revenue|레버뉴|수입·세입|💵
earnings|어닝즈|소득·수익|💵
inflation|인플레이션|물가 상승|🎈
mortgage|모기지|주택 담보 대출|🏠
savings|세이빙즈|저축·예금|🐖`, sents: `
prices=가격들/rise=오르다/because/of/inflation=물가 상승|물가 상승 때문에 값이 올라요` },
    { title: "B2 회사의 구조", items: `
corporation|코퍼레이션|기업·법인|🏢
enterprise|엔터프라이즈|기업·사업|🏢
executive|이그제큐티브|경영진·간부|👔
employee|임플로이이|직원|🧑‍💻
employer|임플로이어|고용주|🧑‍💼
sector|섹터|분야·부문|🧩`, sents: `
she/is/a/senior=상급의/executive=간부|그녀는 고위 간부예요` },
    { title: "B2 사고팔기", items: `
purchase|퍼처스|구매·구입하다|🛒
auction|옥션|경매|🔨
export|엑스포트|수출·수출하다|🚢
commerce|카머스|상업·무역|🛳️
merchant|머천트|상인|🧑‍🌾
affordable|어포더블|살 만한 가격의|🏷️`, sents: `
this/phone=전화기/is/very/affordable=값이 적당한|이 휴대폰은 값이 아주 적당해요` },
    { title: "B2 계획과 성과", items: `
scheme|스킴|계획·책략|🗺️
initiative|이니셔티브|계획·주도권|🚀
venture|벤처|모험적 사업|🧗
output|아웃풋|생산량·출력|📤
efficiency|이피션시|효율|⚡
productivity|프로우덕티버티|생산성|📊`, sents: `
we/need=필요하다/a/new/strategy=전략|새 전략이 필요해요` },
    { title: "B2 일과 보상", items: `
retirement|리타이어먼트|은퇴|🏖️
compensation|캄펜세이션|보상·보수|💵
dividend|디비덴드|배당금|💹
personnel|퍼스넬|직원·인사 부서|👥
consultant|컨설턴트|자문가|🗣️
founder|파운더|창립자|🏗️`, sents: `
he/got/a/promotion=승진/last/month=달|그는 지난달에 승진했어요` }
  ] },
  { title: "B2 · 법과 재판", level: 'B2', stages: [
    { title: "B2 법정에서", items: `
trial|트라이얼|재판·시험|⚖️
jury|주어리|배심원단|👥
testimony|테스터모우니|증언|🗣️
verdict|버딕트|평결·판단|🔨
penalty|페널티|처벌·벌금|💸
custody|커스터디|보호·구금|🔒`, sents: `
the/jury=배심원단/found=판정했다/him/guilty=유죄의|배심원단은 그에게 유죄를 내렸어요` },
    { title: "B2 나쁜 일", items: `
fraud|프로드|사기|🎭
corruption|커럽션|부패|🕳️
abuse|어뷰스|남용·학대|🚫
assault|어솔트|폭행·공격|👊
conspiracy|컨스피러시|음모|🕵️
surveillance|서베일런스|감시|📹`, sents: `
the/company=회사/was/accused=고발된/of/fraud=사기|그 회사는 사기로 고발당했어요` },
    { title: "B2 규칙과 권리", items: `
legislative|레지슬레이티브|입법의|📜
eligible|엘리저블|자격이 있는|✅
legitimate|리지터밋|정당한·합법적인|✅
privilege|프리빌리지|특권·영광|👑
consent|컨센트|동의·동의하다|✍️
procedure|프러시저|절차|📋`, sents: `
you/need=필요하다/their/consent=동의|그들의 동의가 필요해요` },
    { title: "B2 조사와 증거", items: `
investigate|인베스티게이트|조사하다|🔍
forensic|퍼렌식|법의학의|🔬
prosecutor|프라서큐터|검사(법)|⚖️
suspect|서스펙트|용의자·의심하다|🕵️
inspector|인스펙터|감독관·경감|🕵️
detective|디텍티브|형사·탐정|🔎`, sents: `
the/police=경찰/are/investigating=조사하는/the/case=사건|경찰이 그 사건을 조사하고 있어요` },
    { title: "B2 사회의 약자", items: `
vulnerable|벌너러블|취약한|🩹
victimize|빅티마이즈|괴롭히다·희생시키다|😢
segregation|세그리게이션|분리·차별|🚧
racism|레이시즘|인종 차별|✋
equality|이콸러티|평등|⚖️
relief|릴리프|구호·안도|🤲`, sents: `
children=아이들/are/the/most/vulnerable=취약한|아이들이 가장 취약해요` }
  ] },
  { title: "B2 · 과학과 의학 더", level: 'B2', stages: [
    { title: "B2 생명 과학", items: `
species|스피시즈|(생물의) 종|🐾
evolution|에벌루션|진화|🐒
biological|바이얼라지컬|생물학의|🧬
genetic|제네틱|유전의|🧬
organism|오거니즘|생물·유기체|🦠
fertile|퍼틀|비옥한·생식력 있는|🌾`, sents: `
there/are/many=많은/species=종/of/birds=새|새의 종류는 아주 많아요` },
    { title: "B2 병원과 치료", items: `
physician|피지션|내과 의사|🩺
medication|메디케이션|약·약물 치료|💊
diabetes|다이어비티즈|당뇨병|🩸
disorder|디소더|장애·혼란|🧠
addiction|어딕션|중독|🚬
trauma|트로머|정신적 충격·외상|💔`, sents: `
she/takes=먹다/medication=약/every/day|그녀는 매일 약을 먹어요` },
    { title: "B2 마음의 과학", items: `
psychology|사이칼러지|심리학|🧠
consciousness|칸셔스니스|의식|💭
perception|퍼셉션|인식·지각|👁️
intellectual|인털렉추얼|지적인·지식인|🎓
instinct|인스팅트|본능|🐾
bias|바이어스|편견·치우침|⚖️`, sents: `
everyone=모두/has/some/bias=편견|누구나 조금은 편견이 있어요` },
    { title: "B2 기술 용어", items: `
hardware|하드웨어|하드웨어·철물|🖥️
database|데이터베이스|데이터베이스|🗄️
wireless|와이어리스|무선의|📶
laser|레이저|레이저|🔦
radar|레이다|레이더|📡
component|컴포우넌트|부품·구성 요소|🔩`, sents: `
the/office=사무실/has/wireless=무선의/internet|사무실에 무선 인터넷이 있어요` },
    { title: "B2 물질과 에너지", items: `
acid|애시드|산(화학)·신|🧪
fluid|플루이드|액체·유체|💧
substance|서브스턴스|물질|⚗️
toxic|탁식|독성의|☠️
radiation|레이디에이션|방사선|☢️
mixture|믹스처|혼합물|🥣`, sents: `
this/chemical=화학 물질/is/toxic=독성의|이 화학 물질은 독성이 있어요` }
  ] },
  { title: "B2 · 정확히 말하는 부사", level: 'B2', stages: [
    { title: "B2 사실상 · 본질적으로", items: `
essentially|이센셜리|본질적으로|🧩
virtually|버추얼리|사실상|💯
practically|프랙티클리|거의·실제로|💯
literally|리터럴리|문자 그대로|🔤
genuinely|제뉴인리|진심으로|💗
precisely|프리사이슬리|정확히|🎯`, sents: `
the/work=일/is/virtually=사실상/finished=끝난|일은 사실상 끝났어요` },
    { title: "B2 결국 · 마침내", items: `
ultimately|얼티멋리|궁극적으로|🏁
effectively|이펙티블리|효과적으로·사실상|✅
necessarily|네서세럴리|반드시|❗
specifically|스퍼시피클리|구체적으로·특별히|📌
significantly|시그니피컨틀리|상당히|📈
somewhat|섬왓|어느 정도|🤏`, sents: `
prices=가격들/rose=올랐다/significantly=상당히|가격이 상당히 올랐어요` },
    { title: "B2 원래 · 이전에", items: `
originally|어리지널리|원래|🌱
formerly|포멀리|이전에|⏪
potentially|퍼텐셜리|잠재적으로|🌱
increasingly|인크리싱리|점점 더|📈
exclusively|익스클루시블리|오로지|🔒
additionally|어디셔널리|게다가|➕`, sents: `
I'm/originally=원래/from/Busan=부산|저는 원래 부산 출신이에요` },
    { title: "B2 바로 · 엄격히", items: `
instantly|인스턴틀리|즉시|⚡
strictly|스트릭틀리|엄격히|📏
openly|오우펀리|드러내 놓고|🗣️
actively|액티블리|적극적으로|🏃
deliberately|딜리버럿리|일부러|🎯
simultaneously|사이멀테이니어슬리|동시에|⏱️`, sents: `
the/pain=통증/gradually=점차/went/away=사라지다|통증이 점차 사라졌어요` },
    { title: "B2 ~에 관계없이", items: `
regardless|리가들리스|~에 관계없이|🤷
alongside|얼롱사이드|~와 함께·나란히|👫
amongst|어멍스트|~사이에|👥
versus|버서스|~대(對)|🆚
nonetheless|넌덜레스|그렇지만|💪
thereby|데어바이|그렇게 함으로써|➡️`, sents: `
we/went/out/regardless=관계없이/of/the/rain=비|비와 관계없이 우리는 나갔어요` }
  ] },
  { title: "B2 · 사람과 태도 더", level: 'B2', stages: [
    { title: "B2 좋은 사람", items: `
decent|디슨트|괜찮은·예의 바른|👍
genuine|제뉴인|진짜의·진실한|💎
noble|노우블|고귀한|👑
keen|킨|열심인·예리한|🔥
dependable|디펜더블|믿을 만한|🤝
courteous|커티어스|예의 바른|🙇`, sents: `
he/is/a/decent=괜찮은/man|그는 괜찮은 사람이에요` },
    { title: "B2 거친 태도", items: `
harsh|하쉬|가혹한·거친|🥶
tough|터프|힘든·강인한|💪
cruel|크루얼|잔인한|😈
ruthless|루쓸리스|무자비한|😈
hostile|하스틀|적대적인|⚔️
cynical|시니컬|냉소적인|🙄`, sents: `
the/winter=겨울/was/very/harsh=혹독한|겨울이 아주 혹독했어요` },
    { title: "B2 사람을 부르는 말", items: `
fellow|펠로우|동료·녀석|🧑‍🤝‍🧑
peer|피어|또래·동료|👥
rival|라이벌|경쟁자|🥊
opponent|어포우넌트|상대·반대자|🤺
ally|앨라이|동맹국·협력자|🤝
genius|지니어스|천재|🧠`, sents: `
she/is/my/biggest=가장 큰/rival=경쟁자|그녀는 저의 가장 큰 경쟁자예요` },
    { title: "B2 관계와 협력", items: `
cooperation|코우아퍼레이션|협력|🤝
collaboration|컬래버레이션|공동 작업|👐
partnership|파트너십|동업·협력 관계|🤝
involvement|인발브먼트|관여·참여|🔗
participation|파티시페이션|참여|🙋
engagement|인게이지먼트|약혼·참여|💍`, sents: `
thank/you/for/your/cooperation=협력|협조해 주셔서 감사합니다` },
    { title: "B2 운명과 명성", items: `
fame|페임|명성|🌟
destiny|데스티니|운명|🌠
legacy|레거시|유산·물려준 것|🏛️
reputation|레퓨테이션|평판|⭐
popularity|파퓰래러티|인기|📈
tribute|트리뷰트|헌사·찬사|💐`, sents: `
fame=명성/does/not/bring=가져오다/happiness=행복|명성이 행복을 가져다주진 않아요` }
  ] },
  { title: "B2 · 사회의 변화", level: 'B2', stages: [
    { title: "B2 사람의 이동", items: `
migration|마이그레이션|이주·이동|🧳
emigrate|에미그레이트|이민 가다|🧳
refugee|레퓨지|난민|⛺
indigenous|인디저너스|토착의|🌿
ethnic|에쓰닉|민족의|🌍
tribe|트라이브|부족|🛖`, sents: `
many=많은/birds=새들/migrate=이동하다/in/winter|많은 새가 겨울에 이동해요` },
    { title: "B2 변화를 말하는 말", items: `
transition|트랜지션|전환·과도기|🔄
expansion|익스팬션|확장|↔️
conversion|컨버전|전환·개조|🔄
breakdown|브레이크다운|고장·붕괴|💥
revival|리바이벌|부활·재개|🌱
overhaul|오우버홀|점검·정비|🔧`, sents: `
the/economy=경제/is/in/recovery=회복|경제가 회복 중이에요` },
    { title: "B2 미래를 보는 말", items: `
prospect|프라스펙트|전망|🔭
scenario|서내리오우|시나리오·상황|🎬
trend|트렌드|경향·유행|📈
breakthrough|브레이크쓰루|돌파구|💥
innovative|이너베이티브|혁신적인|💡
projection|프러젝션|예상·투영|📽️`, sents: `
what/is/the/weather=날씨/forecast=예보|일기 예보가 어때요?` },
    { title: "B2 짐과 부담", items: `
burden|버든|짐·부담|🎒
strain|스트레인|부담·긴장|🗜️
crack|크랙|금·깨지다|💔
odds|아즈|가능성·확률|🎲
margin|마진|여백·차이|📏
stake|스테이크|지분·위험 부담|🎯`, sents: `
the/odds=가능성/are/against=불리한/us|우리에게 불리한 상황이에요` },
    { title: "B2 공공 생활", items: `
institution|인스터튜션|기관·제도|🏛️
premises|프레미시즈|구내·건물|🏢
municipal|뮤니서펄|시의·지방 자치의|🏙️
metropolitan|메트러팔리턴|대도시의|🏙️
residence|레지던스|주거지·거주|🏠
venue|베뉴|장소·개최지|🏟️`, sents: `
the/concert=공연/venue=장소/was/full|공연장이 꽉 찼어요` }
  ] },
  { title: "B2 · 자주 쓰는 동사 6", level: 'B2', stages: [
    { title: "B2 알아내고 밝히다", items: `
identify|아이덴터파이|알아보다·밝히다|🪪
unveil|언베일|공개하다|🎭
detect|디텍트|감지하다|📡
interpret|인터프리트|해석하다·통역하다|🗣️
diagnose|다이어그노우스|진단하다|🩺
assess|어세스|평가하다|📝`, sents: `
can/you/identify=알아보다/this/bird=새|이 새가 뭔지 알아보겠어요?` },
    { title: "B2 만들고 실행하다", items: `
implement|임플러먼트|실행하다|⚙️
establish|이스태블리시|세우다·설립하다|🏗️
generate|제너레이트|만들어 내다|⚡
construct|컨스트럭트|건설하다|🏗️
pursue|퍼수|추구하다·뒤쫓다|🏃
undertake|언더테이크|맡다·착수하다|🛠️`, sents: `
she/wants=원하다/to/pursue=추구하다/her/dream=꿈|그녀는 꿈을 좇고 싶어 해요` },
    { title: "B2 감싸고 버티다", items: `
embrace|임브레이스|껴안다·받아들이다|🤗
endure|인듀어|견디다|🧱
withstand|위드스탠드|견뎌 내다|🛡️
retreat|리트리트|물러나다·후퇴|🔙
yield|일드|내주다·생산하다|🌾
sustain|서스테인|지속시키다|♾️`, sents: `
she/embraced=껴안았다/her/son=아들|그녀는 아들을 꼭 껴안았어요` },
    { title: "B2 바꾸고 고치다", items: `
convert|컨버트|바꾸다·전환하다|🔄
modify|마디파이|수정하다|✏️
renovate|레너베이트|개조하다|🔨
restore|리스토어|복원하다|🧰
enhance|인핸스|높이다·향상시키다|📈
boost|부스트|북돋우다·높이다|🚀`, sents: `
we/need=필요하다/to/replace=교체하다/the/battery=배터리|배터리를 바꿔야 해요` },
    { title: "B2 다투고 고발하다", items: `
sue|수|고소하다|⚖️
accuse|어큐즈|고발하다·비난하다|👉
oppose|어포우즈|반대하다|🙅
resist|리지스트|저항하다·참다|✋
chase|체이스|뒤쫓다|🏃
punch|펀치|주먹으로 치다|👊`, sents: `
the/dog=개/chased=쫓았다/the/cat=고양이|개가 고양이를 쫓아갔어요` }
  ] },
  { title: "B2 · 성질을 말하는 말 더", level: 'B2', stages: [
    { title: "B2 아주 중요한", items: `
crucial|크루셜|아주 중요한|❗
vital|바이틀|필수적인·생명의|❤️
fundamental|펀더멘틀|근본적인|🧱
mandatory|맨더토리|의무적인|📋
relevant|렐러번트|관련 있는|🔗
ultimate|얼티멋|궁극적인·최고의|🏆`, sents: `
sleep=잠/is/vital=필수적인/for/health=건강|잠은 건강에 꼭 필요해요` },
    { title: "B2 범위가 넓은", items: `
comprehensive|캄프리헨시브|포괄적인|📚
extensive|익스텐시브|광범위한|🌐
universal|유니버설|보편적인|🌍
infinite|인피닛|무한한|♾️
excessive|익섹시브|지나친|⚠️
minimal|미니멀|최소한의|🤏`, sents: `
music=음악/is/a/universal=보편적인/language=언어|음악은 세계 공통의 언어예요` },
    { title: "B2 안과 밖", items: `
internal|인터널|내부의|⬅️
external|익스터널|외부의|➡️
domestic|더메스틱|국내의·가정의|🏠
interior|인티어리어|내부·실내의|🛋️
underground|언더그라운드|지하의|🚇
secondary|세컨데리|이차적인·중등의|2️⃣`, sents: `
I/took/a/domestic=국내의/flight=비행|국내선을 탔어요` },
    { title: "B2 같고 다른", items: `
identical|아이덴티컬|똑같은|👯
consistent|컨시스턴트|한결같은|📏
conventional|컨벤셔널|관습적인·평범한|📏
contemporary|컨템퍼레리|현대의·동시대의|🏙️
radical|래디컬|급진적인·근본적인|🌋
dynamic|다이내믹|역동적인|⚡`, sents: `
the/twins=쌍둥이/look/identical=똑같은|쌍둥이가 똑같이 생겼어요` },
    { title: "B2 위험하고 치명적인", items: `
fatal|페이틀|치명적인|☠️
lethal|리쏠|치사의·치명적인|☠️
hazardous|해저더스|위험한|⚠️
fragile|프래절|깨지기 쉬운|🥚
chaotic|케이아틱|혼란스러운|🌀
bloody|블러디|피투성이의|🩸`, sents: `
be/careful=조심하는/it's/fragile=깨지기 쉬운|조심해요, 깨지기 쉬워요` }
  ] }
  ]);
})();
