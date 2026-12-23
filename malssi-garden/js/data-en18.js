// 영어 B2 핵심 낱말 보강 넷째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 B2 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B2', [
  { title: "B2 · 일과 공부 말 더 4", level: 'B2', stages: [
    { title: "B2 학교와 연구", items: `
faculty|패컬티|교수진·능력|👨‍🏫
undergraduate|언더그래주엇|대학생·학부의|🎓
seminar|세미나|세미나|🗣️
dissertation|디서테이션|학위 논문|📚
lecturer|렉처러|강사|🧑‍🏫
diploma|디플로우머|졸업장|📜`, sents: `
she/got/her/diploma=졸업장/last/year|그녀는 작년에 졸업장을 받았어요` },
    { title: "B2 학문 이름", items: `
geometry|지아머트리|기하학|📐
sociology|소우시알러지|사회학|👥
economist|이카너미스트|경제학자|💹
methodology|메써달러지|방법론|🧪
metaphor|메터포|은유|💬
analogy|어낼러지|비유·유사점|🔁`, sents: `
this/poem=시/uses=쓰다/a/metaphor=은유|이 시는 은유를 써요` },
    { title: "B2 일과 회사 말", items: `
paperwork|페이퍼워크|서류 작업|📄
payroll|페이로울|급여 명단|💵
supplier|서플라이어|공급업체|🚚
vendor|벤더|판매업체|🛒
retailer|리테일러|소매업자|🏪
turnover|턴오우버|매출·이직률|🔄`, sents: `
I/have/a/lot/of/paperwork=서류 작업/today|오늘 서류 일이 많아요` },
    { title: "B2 일의 성질 더", items: `
capability|케이퍼빌러티|능력|💪
effectiveness|이펙티브니스|효과|✅
simplicity|심플리서티|단순함|⚪
relevance|렐러번스|관련성|🔗
validity|벌리디티|타당성|✔️
continuity|칸티뉴어티|연속성|🔁`, sents: `
I/love=정말 좋아하다/the/simplicity=단순함/of/this/design|이 디자인의 단순함이 좋아요` },
    { title: "B2 기계와 기술 더", items: `
processor|프라세서|처리 장치|🖥️
module|마줄|모듈·구성 단위|🧩
microphone|마이크러포운|마이크|🎤
telescope|텔러스코우프|망원경|🔭
detector|디텍터|감지기|📡
microwave|마이크러웨이브|전자레인지|📟`, sents: `
heat=데우다/it/in/the/microwave=전자레인지|전자레인지에 데워요` }
  ] },
  { title: "B2 · 사람과 성격 더 4", level: 'B2', stages: [
    { title: "B2 사람을 말하는 말 더", items: `
optimistic|압티미스틱|낙관적인|🌞
thoughtful|쏘트펄|사려 깊은|💭
naughty|노티|버릇없는|😜
childish|차일디시|유치한|🧸
moody|무디|기분 변화가 심한|🌦️
idle|아이들|게으른·놀고 있는|💤`, sents: `
he/is/always/optimistic=낙관적인|그는 늘 낙관적이에요` },
    { title: "B2 좋은 사람과 나쁜 사람", items: `
patriot|페이트리엇|애국자|🏳️
traitor|트레이터|배신자|🐍
bully|불리|괴롭히는 사람·괴롭히다|😠
offender|어펜더|범죄자|🚨
explorer|익스플로러|탐험가|🧭
narrator|내레이터|해설자·이야기꾼|🎙️`, sents: `
the/explorer=탐험가/reached=도착했다/the/North/Pole=북극|탐험가가 북극에 도착했어요` },
    { title: "B2 일하는 사람 더 4", items: `
carpenter|카펀터|목수|🪚
banker|뱅커|은행가|🏦
spokesman|스포욱스먼|대변인|🎙️
presenter|프리젠터|발표자·진행자|🎤
psychiatrist|사이카이어트리스트|정신과 의사|🧠
diplomat|디플러맷|외교관|🌐`, sents: `
the/carpenter=목수/made=만들었다/this/table|목수가 이 탁자를 만들었어요` },
    { title: "B2 감정과 태도 더 4", items: `
contempt|컨템프트|경멸|😒
cruelty|크루얼티|잔인함|😈
vanity|배너티|허영심|🪞
temptation|템프테이션|유혹|🍰
betrayal|비트레이얼|배신|💔
anticipation|앤티서페이션|기대|⏳`, sents: `
she/couldn't/resist=참다/the/temptation=유혹|그녀는 유혹을 참지 못했어요` },
    { title: "B2 마음의 움직임", items: `
thrill|쓰릴|짜릿함|🎢
impulse|임펄스|충동|⚡
gaze|게이즈|응시·바라보다|👀
dilemma|딜레머|딜레마|⚖️
morality|머랠러티|도덕성|😇
maturity|머추어러티|성숙함|🌳`, sents: `
I/bought=샀다/it/on/impulse=충동|충동적으로 샀어요` }
  ] },
  { title: "B2 · 자연과 몸 더 4", level: 'B2', stages: [
    { title: "B2 몸의 부분 더", items: `
thigh|싸이|허벅지|🦵
limb|림|팔다리|💪
scar|스카|흉터|🩹
hormone|호어모운|호르몬|🧬
insulin|인설린|인슐린|💉
glucose|글루코우스|포도당|🍬`, sents: `
he/has/a/scar=흉터/on/his/arm|그는 팔에 흉터가 있어요` },
    { title: "B2 병과 치료 더 4", items: `
pneumonia|누모우니어|폐렴|🫁
inflammation|인플러메이션|염증|🔥
plague|플레이그|전염병|☠️
coma|코우머|혼수상태|😴
seizure|시저|발작·압수|⚡
infectious|인펙셔스|전염성의|🦠`, sents: `
wash=씻다/your/hands=손/to/stop/infectious=전염성의/diseases=병|전염병을 막으려면 손을 씻어요` },
    { title: "B2 자연 속 말", items: `
vegetation|베저테이션|초목|🌿
flora|플로러|식물군|🌸
lava|라버|용암|🌋
coral|코럴|산호|🪸
marsh|마쉬|습지|🦆
bark|바크|나무껍질·짖다|🐕`, sents: `
the/dog=개/barked=짖었다/all/night|개가 밤새 짖었어요` },
    { title: "B2 작은 동물과 먹거리", items: `
crab|크랩|게|🦀
trout|트라우트|송어|🐟
swan|스완|백조|🦢
herb|어브|허브·약초|🌿
coconut|코우커넛|코코넛|🥥
pumpkin|펌킨|호박|🎃`, sents: `
we/carved=새겼다/a/pumpkin=호박/for/Halloween|핼러윈에 호박을 조각했어요` },
    { title: "B2 땅과 물질 더", items: `
granite|그래닛|화강암|🪨
quartz|쿼츠|석영|💎
gravel|그래벌|자갈|🪨
nickel|니클|니켈|🪙
uranium|유레이니엄|우라늄|☢️
rust|러스트|녹·녹슬다|🟤`, sents: `
the/old/car=차/is/covered=덮인/in/rust=녹|그 낡은 차는 녹으로 덮여 있어요` }
  ] },
  { title: "B2 · 생활과 사회 더 4", level: 'B2', stages: [
    { title: "B2 집과 거리", items: `
backyard|백야드|뒷마당|🏡
porch|포치|현관|🚪
corridor|코리더|복도|🚶
terrace|테러스|테라스|🌇
suburb|서버브|교외|🏘️
pedestrian|퍼데스트리언|보행자|🚶`, sents: `
the/kids=아이들/are/playing/in/the/backyard=뒷마당|아이들이 뒷마당에서 놀고 있어요` },
    { title: "B2 놀이와 행사", items: `
carnival|카니벌|축제·카니발|🎡
audition|오디션|오디션|🎤
melody|멜러디|멜로디|🎵
soundtrack|사운드트랙|영화 음악|🎬
yacht|야트|요트|🛥️
antique|앤틱|골동품·골동품의|🏺`, sents: `
she/passed=통과했다/the/audition=오디션|그녀는 오디션에 붙었어요` },
    { title: "B2 사회의 일 더 4", items: `
recession|리세션|경기 침체|📉
monopoly|머나펄리|독점|🎩
inheritance|인헤리턴스|상속·유산|🏛️
restriction|리스트릭션|제한|🚫
evacuation|이배큐에이션|대피|🏃
renovation|레너베이션|보수 공사|🔨`, sents: `
the/store=가게/is/closed=닫힌/for/renovation=보수 공사|가게가 공사 때문에 문을 닫았어요` },
    { title: "B2 규칙과 권리 더", items: `
eligibility|엘리저빌러티|자격|✅
autonomy|오타너미|자율성|🗽
sovereignty|사버런티|주권|👑
hierarchy|하이어라키|계급·위계|🔺
precedent|프레시던트|선례|📜
compulsory|컴펄서리|의무적인|📋`, sents: `
school=학교/is/compulsory=의무적인/for/children|아이들은 학교에 꼭 다녀야 해요` },
    { title: "B2 시간과 정도 말", items: `
decade|데케이드|10년|🔟
midst|미드스트|한가운데|🎯
proximity|프락시머티|가까움|📍
radius|레이디어스|반지름·반경|⭕
ounce|아운스|온스|⚖️
hourly|아우얼리|한 시간마다의|⏰`, sents: `
I've/lived=살아왔다/here/for/a/decade=10년|여기 산 지 10년 됐어요` }
  ] },
  { title: "B2 · 자주 쓰는 동사 9", level: 'B2', stages: [
    { title: "B2 확인하고 따지다", items: `
verify|베리파이|확인하다|✔️
consult|컨설트|상의하다|🗣️
specify|스페서파이|명확히 말하다|📌
confront|컨프런트|맞서다|⚔️
condemn|컨뎀|비난하다|👎
testify|테스터파이|증언하다|⚖️`, sents: `
please=부디/verify=확인하다/your/email=이메일|이메일을 확인해 주세요` },
    { title: "B2 견디고 따르다", items: `
tolerate|탈러레이트|참다|🧘
obey|오우베이|따르다|🫡
neglect|니글렉트|소홀히 하다|🙈
dismiss|디스미스|무시하다·해고하다|👋
exclude|익스클루드|빼다·제외하다|🚫
interfere|인터피어|간섭하다|✋`, sents: `
please=부디/don't/interfere=간섭하다|간섭하지 마세요` },
    { title: "B2 움직이고 바뀌다", items: `
evolve|이발브|진화하다|🐒
explode|익스플로우드|폭발하다|💥
drift|드리프트|떠다니다|🛶
flee|플리|달아나다|🏃
crawl|크롤|기어가다|🐛
steer|스티어|조종하다|🛞`, sents: `
the/baby=아기/is/learning=배우는/to/crawl=기다|아기가 기는 법을 배우고 있어요` },
    { title: "B2 만들고 합치다", items: `
merge|머지|합병하다|🔀
integrate|인티그레이트|통합하다|🧩
incorporate|인코퍼레이트|포함하다|➕
initiate|이니시에이트|시작하다|▶️
fulfill|풀필|이루다|🎯
excel|익셀|뛰어나다|🌟`, sents: `
she/excels=뛰어나다/at/math=수학|그녀는 수학을 아주 잘해요` },
    { title: "B2 작은 동작", items: `
blink|블링크|깜빡이다|😉
peel|필|껍질을 벗기다|🍌
chop|찹|썰다·자르다|🔪
lick|릭|핥다|👅
sting|스팅|쏘다·따끔거리다|🐝
roar|로어|으르렁거리다|🦁`, sents: `
peel=벗기다/the/potatoes=감자|감자 껍질을 벗겨요` }
  ] }
  ]);
})();
