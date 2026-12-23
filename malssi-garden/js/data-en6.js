// 영어 A1 핵심 낱말 보강 (말씨정원). CEFR-J 낱말 목록과 맞춰 보고 빠진 기초 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('A1', [
  { title: "A1 · 나와 너 (사람을 가리키는 말)", level: 'A1', stages: [
    { title: "A1 우리·그·그녀", items: `
we|위|우리|👨‍👩‍👧
he|히|그(남자)|👨
she|쉬|그녀|👩
they|데이|그들|👥
it|잇|그것|👉
people|피플|사람들|👥`, sents: `
they/are=~이다/my/friends=친구들|그들은 제 친구들이에요` },
    { title: "A1 그녀를·우리를·나 자신", items: `
myself|마이셀프|나 자신|🙋
her|허|그녀를·그녀의|👩
them|뎀|그들을|👥
us|어스|우리를|👨‍👩‍👧
me|미|나를|🙋
yourself|유어셀프|너 자신|🫵`, sents: `
please/call=전화하다/me/tomorrow=내일|내일 저한테 전화해 주세요` },
    { title: "A1 누구의 것", items: `
his|히즈|그의|👨
their|데어|그들의|👥
our|아워|우리의|🏠
its|잇츠|그것의|🐶
mine|마인|내 것|🙋
yours|유어즈|너의 것|🫵`, sents: `
this/bag=가방/is/mine=내 것|이 가방은 제 거예요` },
    { title: "A1 이것·저것", items: `
these|디즈|이것들|👇
those|도우즈|저것들|👉
this one|디스 원|이것(하나)|☝️
that one|댓 원|저것(하나)|👉
here it is|히어 잇 이즈|여기 있어요|🤲
over there|오버 데어|저기에|📍`, sents: `
these/apples=사과들/are/sweet=달콤한|이 사과들은 달아요` },
    { title: "A1 모두·몇몇", items: `
all|올|모든·모두|💯
some|섬|조금·몇몇|🤏
any|애니|어떤·아무|❓
many|매니|많은(셀 수 있는)|🔢
every|에브리|모든·매~|🔁
another|어나더|또 하나의·다른|➕`, sents: `
can/I/have=가지다/another=또 하나의/cookie=쿠키|쿠키 하나 더 먹어도 돼요?` },
    { title: "A1 누군가·무언가", items: `
someone|섬원|누군가|🕵️
something|섬띵|무언가|🎁
everyone|에브리원|모두·모든 사람|👨‍👩‍👧‍👦
everything|에브리띵|모든 것|🌐
nothing|낫띵|아무것도 ~ 아닌|🫙
anything|애니띵|무엇이든·아무것|❔`, sents: `
is/everything=모든 것/okay=괜찮은|다 괜찮아요?` }
  ] },
  { title: "A1 · 숫자와 달 더", level: 'A1', stages: [
    { title: "A1 숫자 13 ~ 19", items: `
fourteen|포틴|14|
sixteen|식스틴|16|
seventeen|세븐틴|17|
eighteen|에이틴|18|
nineteen|나인틴|19|
number|넘버|숫자·번호|🔢`, sents: `
my/son=아들/is/sixteen=16|제 아들은 열여섯 살이에요` },
    { title: "A1 숫자 30 ~ 90", items: `
thirty|써티|30|
forty|포티|40|
fifty|피프티|50|
sixty|식스티|60|
seventy|세븐티|70|
ninety|나인티|90|`, sents: `
it/costs=값이 들다/fifty=50/dollars=달러|50달러예요` },
    { title: "A1 몇 번째", items: `
first|퍼스트|첫 번째의|🥇
second|세컨드|두 번째의·초|🥈
third|써드|세 번째의|🥉
fourth|포쓰|네 번째의|4️⃣
fifth|피프쓰|다섯 번째의|5️⃣
tenth|텐쓰|열 번째의|🔟`, sents: `
this/is/my/first=첫 번째의/visit=방문|이번이 처음 와 봐요` },
    { title: "A1 1월 ~ 6월", items: `
January|재뉴어리|1월|❄️
February|페뷰어리|2월|💝
March|마치|3월|🌱
April|에이프릴|4월|🌸
May|메이|5월|🌷
June|준|6월|☔`, sents: `
my/birthday=생일/is/in/April=4월|제 생일은 4월이에요` },
    { title: "A1 7월 ~ 12월", items: `
July|줄라이|7월|🏖️
August|오거스트|8월|🍉
September|셉템버|9월|🍁
October|악토버|10월|🎃
November|노벰버|11월|🍂
December|디셈버|12월|🎄`, sents: `
school=학교/starts=시작하다/in/September=9월|학교는 9월에 시작해요` },
    { title: "A1 요일 더", items: `
Saturday|새터데이|토요일|🛍️
Sunday|선데이|일요일|⛪
weekday|위크데이|평일|💼
Friday night|프라이데이 나잇|금요일 밤|🌃
tonight|투나잇|오늘 밤|🌙
midnight|미드나잇|자정·한밤중|🕛`, sents: `
see/you/on/Sunday=일요일|일요일에 봐요` }
  ] },
  { title: "A1 · 사람과 직업 더", level: 'A1', stages: [
    { title: "A1 가족 부르기", items: `
mom|맘|엄마|👩
dad|대드|아빠|👨
grandmother|그랜드마더|할머니|👵
grandfather|그랜드파더|할아버지|👴
kid|키드|아이|🧒
lady|레이디|숙녀·여성분|👩`, sents: `
my/mom=엄마/is/a/nurse=간호사|우리 엄마는 간호사예요` },
    { title: "A1 남자 친구·여자 친구", items: `
boyfriend|보이프렌드|남자 친구|💑
girlfriend|걸프렌드|여자 친구|💑
roommate|룸메이트|룸메이트|🛏️
family member|패밀리 멤버|가족 구성원|👪
best friend|베스트 프렌드|가장 친한 친구|🫶
adult|어덜트|어른|🧑`, sents: `
she/is/my/best=가장 좋은/friend=친구|그녀는 제 가장 친한 친구예요` },
    { title: "A1 일하는 사람", items: `
writer|라이터|작가|✍️
singer|싱어|가수|🎤
engineer|엔지니어|기술자·엔지니어|👷
farmer|파머|농부|👨‍🌾
worker|워커|일하는 사람·노동자|👷
musician|뮤지션|음악가|🎼`, sents: `
my/uncle=삼촌/is/a/farmer=농부|제 삼촌은 농부예요` },
    { title: "A1 일하는 사람 2", items: `
police officer|폴리스 오피서|경찰관|👮
firefighter|파이어파이터|소방관|🚒
pilot|파일럿|조종사|🧑‍✈️
waitress|웨이트리스|(여자) 종업원|🍽️
mechanic|머캐닉|정비사|🔧
reporter|리포터|기자|🎙️`, sents: `
the/pilot=조종사/flies=날다/a/big/plane=비행기|조종사가 큰 비행기를 몰아요` }
  ] },
  { title: "A1 · 자주 쓰는 동사 더", level: 'A1', stages: [
    { title: "A1 말하는 동사", items: `
tell|텔|말하다·알려 주다|🗣️
speak|스픽|말하다(언어)|💬
talk to|토크 투|~와 이야기하다|💬
teach|티치|가르치다|👩‍🏫
repeat after me|리피트 애프터 미|따라 말해 보세요|🔁
say hello|세이 헬로|인사하다|👋`, sents: `
can/you/speak=말하다/English=영어|영어 할 줄 알아요?` },
    { title: "A1 시작과 끝", items: `
begin|비긴|시작하다|🏁
start over|스타트 오버|처음부터 다시 하다|🔁
happen|해픈|일어나다·생기다|💥
grow up|그로우 업|자라다|🌱
try|트라이|해 보다·노력하다|💪
stay|스테이|머무르다|🏨`, sents: `
what/happened=일어났다|무슨 일이에요?` },
    { title: "A1 좋아하고 싫어하기", items: `
enjoy|인조이|즐기다|😄
hate|헤이트|아주 싫어하다|😖
choose|추즈|고르다|👆
follow|팔로우|따라가다|👣
visit|비짓|방문하다|🏡
add|애드|더하다|➕`, sents: `
I/enjoy=즐기다/cooking=요리하기|저는 요리하는 걸 좋아해요` },
    { title: "A1 몸으로 하는 일", items: `
wear|웨어|입다·쓰다|👕
build|빌드|짓다·만들다|🏗️
feed|피드|먹이를 주다|🍼
breathe|브리드|숨 쉬다|🌬️
dig|디그|파다|⛏️
kiss|키스|입 맞추다|💋`, sents: `
wear=입다/a/warm=따뜻한/coat=코트|따뜻한 코트를 입어요` },
    { title: "A1 생각하는 동사", items: `
think about|띵크 어바웃|~에 대해 생각하다|💭
forget it|퍼겟 잇|잊어버려|🫥
hope so|호프 쏘|그러길 바라요|🤞
know how|노우 하우|~하는 법을 알다|🧠
believe me|빌리브 미|내 말 믿어|🫶
I think so|아이 띵크 쏘|그런 것 같아요|🤔`, sents: `
I/hope=바라다/so=그렇게|그러면 좋겠어요` }
  ] },
  { title: "A1 · 물건과 장소 더", level: 'A1', stages: [
    { title: "A1 교실", items: `
classroom|클래스룸|교실|🏫
dictionary|딕셔너리|사전|📖
page|페이지|쪽·페이지|📄
letter|레터|편지·글자|✉️
desk|데스크|책상|🪑
board|보드|칠판·판|🧑‍🏫`, sents: `
open=펴다/your/book=책/to/page=쪽/ten=10|책 10쪽을 펴세요` },
    { title: "A1 장난감과 옷", items: `
toy|토이|장난감|🧸
doll|돌|인형|🪆
jacket|재킷|재킷|🧥
cap|캡|모자(챙 달린)|🧢
pocket|파킷|주머니|👖
button|버튼|단추·버튼|🔘`, sents: `
the/keys=열쇠들/are/in/my/pocket=주머니|열쇠는 제 주머니에 있어요` },
    { title: "A1 집 안", items: `
couch|카우치|소파|🛋️
shelf|셸프|선반|📚
bath|배쓰|목욕·욕조|🛁
toilet|토일럿|변기·화장실|🚽
telephone|텔러폰|전화기|☎️
yard|야드|마당|🌳`, sents: `
the/children=아이들/play=놀다/in/the/yard=마당|아이들이 마당에서 놀아요` },
    { title: "A1 탈것과 길", items: `
bicycle|바이시클|자전거|🚲
airplane|에어플레인|비행기|✈️
wheel|윌|바퀴|🛞
tower|타워|탑|🗼
factory|팩토리|공장|🏭
farm|팜|농장|🚜`, sents: `
I/ride=타다/my/bicycle=자전거/to/school=학교|저는 자전거를 타고 학교에 가요` },
    { title: "A1 동네 장소", items: `
restaurant|레스토랑|식당|🍽️
cinema|시네마|영화관|🎬
supermarket|수퍼마켓|슈퍼마켓|🛒
palace|팰리스|궁전|🏰
temple|템플|절·사원|🛕
town|타운|마을·소도시|🏘️`, sents: `
let's=~하자/meet=만나다/at/the/cinema=영화관|영화관에서 만나요` }
  ] },
  { title: "A1 · 모양과 느낌 더", level: 'A1', stages: [
    { title: "A1 색깔 더", items: `
color|컬러|색깔|🎨
pink|핑크|분홍색|🩷
purple|퍼플|보라색|💜
brown|브라운|갈색|🤎
gray|그레이|회색|🩶
gold|골드|금·금색|🥇`, sents: `
my/favorite=가장 좋아하는/color=색깔/is/purple=보라색|제가 제일 좋아하는 색은 보라색이에요` },
    { title: "A1 기분 형용사", items: `
glad|글래드|기쁜|😊
lucky|러키|운이 좋은|🍀
afraid|어프레이드|무서워하는|😨
ready|레디|준비된|✅
alone|얼론|혼자|🧍
true|트루|사실인·진짜의|✔️`, sents: `
are/you/ready=준비된|준비됐어요?` },
    { title: "A1 모습 형용사", items: `
strong|스트롱|힘센·강한|💪
rich|리치|부유한|💰
poor|푸어|가난한·불쌍한|🥺
dark|다크|어두운|🌑
dry|드라이|마른·건조한|🏜️
ugly|어글리|못생긴|👹`, sents: `
the/room=방/is/too=너무/dark=어두운|방이 너무 어두워요` },
    { title: "A1 칭찬 형용사", items: `
wonderful|원더풀|아주 멋진|🌟
lovely|러블리|사랑스러운·멋진|💗
handsome|핸섬|잘생긴|😎
clever|클레버|영리한|🧠
cool|쿨|멋진·시원한|😎
favorite|페이버릿|가장 좋아하는|⭐`, sents: `
what/a/lovely=멋진/day=날|정말 좋은 날이네요` },
    { title: "A1 같고 다른", items: `
same|세임|같은|🟰
different|디퍼런트|다른|↔️
special|스페셜|특별한|✨
own|오운|자기 자신의|🙋
high|하이|높은|⬆️
low|로우|낮은|⬇️`, sents: `
we/have/the/same=같은/bag=가방|우리 가방이 똑같아요` }
  ] },
  { title: "A1 · 장소와 시간 말", level: 'A1', stages: [
    { title: "A1 어디에", items: `
around|어라운드|주위에·대략|🔄
between|비트윈|~ 사이에|↔️
above|어버브|~ 위에|⬆️
below|빌로우|~ 아래에|⬇️
inside|인사이드|안에|📥
outside|아웃사이드|밖에|📤`, sents: `
the/cat=고양이/is/outside=밖에|고양이가 밖에 있어요` },
    { title: "A1 언제", items: `
before|비포|~ 전에|⏮️
past|패스트|지나서·과거|⏪
moment|모먼트|순간·잠깐|⏱️
everyday life|에브리데이 라이프|일상생활|🏠
at night|앳 나잇|밤에|🌙
in the morning|인 더 모닝|아침에|🌅`, sents: `
I/run=달리다/in/the/morning=아침|저는 아침에 달려요` },
    { title: "A1 방향과 길", items: `
through|쓰루|~을 지나서·통과해|🚇
along|얼롱|~을 따라|➡️
everywhere|에브리웨어|어디에나|🌍
somewhere|섬웨어|어딘가에|📍
up|업|위로|⬆️
down|다운|아래로|⬇️`, sents: `
walk=걷다/along=따라/the/river=강|강을 따라 걸어요` }
  ] },
  { title: "A1 · 놀이와 하루 더", level: 'A1', stages: [
    { title: "A1 운동 더", items: `
sport|스포트|운동·스포츠|🏅
football|풋볼|축구·미식축구|🏈
volleyball|발리볼|배구|🏐
ski|스키|스키를 타다|⛷️
surf|서프|파도타기를 하다|🏄
skate|스케이트|스케이트를 타다|⛸️`, sents: `
do/you/like=좋아하다/sports=운동|운동 좋아해요?` },
    { title: "A1 보고 듣는 것", items: `
radio|레이디오|라디오|📻
magazine|매거진|잡지|📰
newspaper|뉴스페이퍼|신문|🗞️
cartoon|카툰|만화|📺
story|스토리|이야기|📖
poem|포엄|시|📜`, sents: `
my/son=아들/loves=아주 좋아하다/cartoons=만화|아들은 만화를 정말 좋아해요` },
    { title: "A1 짧은 인사말", items: `
okay|오우케이|좋아·괜찮아|👌
bye|바이|잘 가·안녕|👋
dear|디어|~에게·사랑하는|💌
sir|서|(남자 어른께) 손님·선생님|🎩
pardon|파든|뭐라고요?·죄송해요|🙇
cheers|치어즈|건배·고마워|🥂`, sents: `
pardon=뭐라고요/could/you/say/that/again=다시|죄송하지만 다시 말해 줄래요?` },
    { title: "A1 하루 일과", items: `
breakfast time|브렉퍼스트 타임|아침 먹는 시간|🍳
lunch break|런치 브레이크|점심시간|🥪
homework time|홈워크 타임|숙제 시간|📚
bath time|배쓰 타임|목욕 시간|🛁
bedtime|베드타임|잘 시간|🛏️
weekend plan|위켄드 플랜|주말 계획|🗓️`, sents: `
it's/bedtime=잘 시간|잘 시간이에요` }
  ] }
  ]);
})();
