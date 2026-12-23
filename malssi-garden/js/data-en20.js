// 영어 B2 핵심 낱말 보강 다섯째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 B2 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B2', [
  { title: "B2 · 생각과 판단 더 5", level: 'B2', stages: [
    { title: "B2 판단하는 형용사 더", items: `
desirable|디자이어러블|바람직한|👍
feasible|피저블|실현 가능한|✅
predictable|프리딕터블|예측할 수 있는|🔮
understandable|언더스탠더블|이해할 수 있는|🙆
unreasonable|언리저너블|불합리한|🙅
unacceptable|언억셉터블|받아들일 수 없는|🚫`, sents: `
his/anger=화/is/understandable=이해할 수 있는|그가 화내는 것도 이해가 돼요` },
    { title: "B2 확실함과 의심", items: `
undoubtedly|언다우티들리|의심할 여지 없이|💯
arguably|아규어블리|거의 틀림없이|🤔
ideally|아이디얼리|이상적으로는|🌟
alternatively|올터너티블리|그 대신에|🔀
firstly|퍼스틀리|첫째로|1️⃣
lastly|래스틀리|마지막으로|🏁`, sents: `
firstly=첫째로/let/me/thank/you/all|먼저 여러분께 감사드려요` },
    { title: "B2 생각의 말 더", items: `
straightforward|스트레이트포워드|간단한·솔직한|➡️
arbitrary|아비트레리|제멋대로의|🎲
obscure|업스큐어|잘 알려지지 않은|🌫️
literal|리터럴|글자 그대로의|🔤
symbolic|심발릭|상징적인|🔣
theoretical|씨어레티컬|이론적인|📚`, sents: `
the/instructions=설명/are/straightforward=간단한|설명이 간단해요` },
    { title: "B2 놀라운 정도", items: `
immense|이멘스|엄청난|🌌
splendid|스플렌디드|훌륭한|🌟
outrageous|아웃레이저스|터무니없는|😡
pointless|포인틀리스|의미 없는|🤷
worthless|워쓸리스|쓸모없는|🗑️
harmless|함리스|해가 없는|🕊️`, sents: `
don't/worry=걱정하다/the/dog/is/harmless=해가 없는|걱정 마세요, 그 개는 순해요` },
    { title: "B2 불확실함", items: `
unsure|언슈어|확신이 없는|🤷
unaware|언어웨어|모르는|🙈
uncommon|언카먼|흔하지 않은|🦄
unstable|언스테이블|불안정한|〰️
incomplete|인컴플리트|불완전한|🧩
insufficient|인서피션트|불충분한|📉`, sents: `
I'm/unsure=확신이 없는/about/the/date=날짜|날짜는 확실하지 않아요` }
  ] },
  { title: "B2 · 사회와 경제 더 5", level: 'B2', stages: [
    { title: "B2 경제 말 더", items: `
capitalism|캐피털리즘|자본주의|💹
communism|카뮤니즘|공산주의|🚩
commodity|커마더티|상품·원자재|📦
austerity|오스테러티|긴축|📉
royalty|로이얼티|저작권료·왕족|👑
millionaire|밀리어네어|백만장자|💰`, sents: `
he/became=되었다/a/millionaire=백만장자/at/thirty|그는 서른에 백만장자가 됐어요` },
    { title: "B2 정치 말 더", items: `
ideological|아이디얼라지컬|이념적인|💭
partisan|파티즌|당파적인|🚩
governmental|거번멘털|정부의|🏛️
judiciary|주디시에리|사법부|⚖️
tribunal|트라이뷰널|재판소|⚖️
nominee|나머니|지명된 사람|🗳️`, sents: `
the/judiciary=사법부/must/be/independent=독립적인|사법부는 독립적이어야 해요` },
    { title: "B2 범죄와 처벌 더", items: `
imprisonment|임프리즌먼트|투옥|⛓️
exploitation|엑스플로이테이션|착취|🩸
manipulation|머니퓰레이션|조작|🎭
confession|컨페션|자백·고백|🗣️
indictment|인다이트먼트|기소|📜
disguise|디스가이즈|변장·변장하다|🥸`, sents: `
he/made/a/full/confession=자백|그는 모두 자백했어요` },
    { title: "B2 사람과 모임 더 5", items: `
congregation|캉그리게이션|신도들|⛪
clergy|클러지|성직자들|⛪
fellowship|펠로우십|동료 의식·연구비|🤝
cooperative|코우아퍼러티브|협동의·협동조합|🤝
correspondent|코러스판던트|특파원|📰
investigator|인베스티게이터|조사관|🔍`, sents: `
she/works=일하다/as/a/foreign=외국의/correspondent=특파원|그녀는 해외 특파원으로 일해요` },
    { title: "B2 바뀌고 이어지는", items: `
transformation|트랜스퍼메이션|변화·변형|🦋
modification|마디피케이션|수정|✏️
adjustment|어저스트먼트|조정|🔧
progression|프러그레션|진행·발전|📈
emergence|이머전스|출현|🌅
disappearance|디서피어런스|사라짐|👻`, sents: `
we/need=필요하다/a/small/adjustment=조정|조금만 고치면 돼요` }
  ] },
  { title: "B2 · 몸과 과학 더 5", level: 'B2', stages: [
    { title: "B2 몸과 의학 더 5", items: `
respiratory|레스퍼러토리|호흡의|🫁
cardiac|카디액|심장의|❤️
spinal|스파이널|척추의|🦴
psychiatric|사이키애트릭|정신과의|🧠
therapeutic|쎄러퓨틱|치료의|💊
veterinary|베터러네리|수의의|🐾`, sents: `
she/took/her/dog/to/a/veterinary=수의의/clinic=병원|강아지를 동물 병원에 데려갔어요` },
    { title: "B2 과학 낱말 더 5", items: `
catalyst|캐털리스트|촉매|⚗️
compression|컴프레션|압축|🗜️
acceleration|억셀러레이션|가속|🏎️
friction|프릭션|마찰|🔥
gamma|개머|감마|☢️
radioactive|레이디오우액티브|방사성의|☢️`, sents: `
friction=마찰/makes=만들다/heat=열|마찰은 열을 만들어요` },
    { title: "B2 땅과 하늘 말", items: `
hemisphere|헤미스피어|반구|🌍
atmospheric|애트머스페릭|대기의|🌫️
geological|지얼라지컬|지질학의|🪨
evolutionary|에벌루셔네리|진화의|🐒
fertility|퍼틸러티|비옥함·생식력|🌾
forestry|포리스트리|임업|🌲`, sents: `
Korea=한국/is/in/the/northern=북쪽의/hemisphere=반구|한국은 북반구에 있어요` },
    { title: "B2 물건과 장치 더 5", items: `
ceramic|서래믹|도자기의|🏺
thermostat|써머스탯|온도 조절기|🌡️
boiler|보일러|보일러|🔥
bumper|범퍼|범퍼|🚗
gasoline|개설린|휘발유|⛽
broadband|브로드밴드|광대역 인터넷|📶`, sents: `
the/boiler=보일러/stopped=멈췄다/working=작동|보일러가 고장 났어요` },
    { title: "B2 빛과 냄새", items: `
blaze|블레이즈|불길·활활 타다|🔥
torch|토치|횃불·손전등|🔦
scent|센트|향기|🌸
stain|스테인|얼룩|🟤
mold|모울드|곰팡이·틀|🦠
decay|디케이|썩다·부패|🍂`, sents: `
there's/a/stain=얼룩/on/my/shirt|셔츠에 얼룩이 있어요` }
  ] },
  { title: "B2 · 자주 쓰는 동사 10", level: 'B2', stages: [
    { title: "B2 미리 보고 예상하다", items: `
anticipate|앤티서페이트|예상하다|🔮
perceive|퍼시브|인지하다|👁️
reckon|레컨|생각하다·추정하다|🤔
utilize|유털라이즈|활용하다|🛠️
retrieve|리트리브|되찾다|🔁
manipulate|머니퓰레이트|조작하다|🎭`, sents: `
I/reckon=생각하다/it/will/rain|비가 올 것 같아요` },
    { title: "B2 줄이고 피하다", items: `
underestimate|언더에스티메이트|과소평가하다|📉
overlap|오우버랩|겹치다|🔁
distract|디스트랙트|정신을 흩뜨리다|📱
compensate|캄펜세이트|보상하다|💵
violate|바이얼레이트|어기다|🚫
strive|스트라이브|애쓰다|💪`, sents: `
don't/distract=방해하다/the/driver=운전자|운전하는 사람을 방해하지 마세요` },
    { title: "B2 크게 움직이다", items: `
adore|어도어|아주 좋아하다|😍
gamble|갬블|도박하다|🎲
stab|스탭|찌르다|🔪
exile|에그자일|추방·망명|🏝️
disclose|디스클로우즈|밝히다|📢
dominate|다머네이트|지배하다|👑`, sents: `
I/adore=아주 좋아하다/this/song|이 노래 정말 좋아해요` },
    { title: "B2 이루고 나아가다", items: `
regulate|레귤레이트|규제하다·조절하다|🎚️
cooperate|코우아퍼레이트|협력하다|🤝
coordinate|코우오더네이트|조정하다|🧩
thrive|쓰라이브|번창하다|🌱
digest|다이제스트|소화하다|🍽️
flourish|플러리시|번성하다|🌸`, sents: `
it/takes=걸리다/time/to/digest=소화하다/food|음식을 소화하는 데 시간이 걸려요` },
    { title: "B2 방식과 정도 부사 더", items: `
sincerely|신시얼리|진심으로|💗
sharply|샤플리|급격히·날카롭게|📉
critically|크리티클리|비판적으로·위독하게|🧐
promptly|프람틀리|즉시·정각에|⏰
proudly|프라우들리|자랑스럽게|😊
comfortably|컴퍼터블리|편안하게|🛋️`, sents: `
prices=가격들/rose=올랐다/sharply=급격히|가격이 급격히 올랐어요` }
  ] }
  ]);
})();
