// 영어 A2 핵심 낱말 보강 둘째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 A2 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('A2', [
  { title: "A2 · 학교와 배움 더", level: 'A2', stages: [
    { title: "A2 학교생활", items: `
university|유니버서티|대학교|🎓
education|에주케이션|교육|🏫
campus|캠퍼스|캠퍼스·교정|🏫
degree|디그리|학위·(온도) 도|🎓
quiz|퀴즈|쪽지 시험·퀴즈|❓
essay|에세이|글·과제 작문|📝`, sents: `
she/goes/to/university=대학교/in/Seoul|그녀는 서울에 있는 대학에 다녀요` },
    { title: "A2 말과 글", items: `
verb|버브|동사|🔤
noun|나운|명사|🔤
symbol|심벌|상징·기호|🔣
description|디스크립션|묘사·설명|📝
statement|스테이트먼트|진술·성명|📢
script|스크립트|대본|📜`, sents: `
"run"=달리다/is/a/verb=동사|"run"은 동사예요` },
    { title: "A2 생각하는 힘", items: `
imagination|이매지네이션|상상력|🌈
wisdom|위즈덤|지혜|🦉
attention|어텐션|주의·관심|👀
attitude|애티튜드|태도|🙂
personality|퍼서낼러티|성격|🧑
influence|인플루언스|영향·영향을 주다|🌀`, sents: `
please=부디/pay=기울이다/attention=주의|집중해 주세요` },
    { title: "A2 방법과 이유", items: `
method|메써드|방법|🛠️
situation|시추에이션|상황|🧭
condition|컨디션|상태·조건|🌡️
background|백그라운드|배경|🖼️
feature|피처|특징|⭐
factor|팩터|요인|🧩`, sents: `
it's/a/difficult=어려운/situation=상황|어려운 상황이에요` },
    { title: "A2 반응과 관계", items: `
response|리스판스|대답·반응|💬
communication|커뮤니케이션|의사소통|📡
friendship|프렌드십|우정|🤝
association|어소시에이션|협회·연관|🏢
committee|커미티|위원회|🪑
concern|컨선|걱정·관심사|😟`, sents: `
thank/you/for/your/response=답|답해 주셔서 고마워요` }
  ] },
  { title: "A2 · 사람과 일 더", level: 'A2', stages: [
    { title: "A2 가게와 일터의 사람", items: `
clerk|클러크|점원·사무원|🧑‍💼
barber|바버|이발사|💈
painter|페인터|화가·페인트공|🎨
dancer|댄서|무용수|💃
policeman|펄리스먼|경찰관|👮
visitor|비지터|방문객|🧳`, sents: `
the/clerk=점원/helped=도왔다/me/find=찾다/a/size=치수|점원이 맞는 치수를 찾아 줬어요` },
    { title: "A2 낯선 사람과 손님", items: `
newcomer|뉴커머|새로 온 사람|🙋
tourist|투어리스트|관광객|📸
junior|주니어|후배·하급의|🧒
granddaughter|그랜도터|손녀|👧
grandson|그랜선|손자|👦
creature|크리처|생물·동물|🐾`, sents: `
don't=~하지 마/talk/to/strangers=낯선 사람들|낯선 사람과 이야기하지 마세요` },
    { title: "A2 몸과 얼굴", items: `
chin|친|턱(끝)|🙂
cheek|칙|뺨|😊
shadow|섀도우|그림자|👤
appearance|어피어런스|겉모습·등장|🪞
beauty|뷰티|아름다움|🌸
behavior|비헤이비어|행동|🙋`, sents: `
she/kissed=뽀뽀했다/his/cheek=뺨|그녀는 그의 뺨에 뽀뽀했어요` },
    { title: "A2 회사와 물건", items: `
product|프라덕트|제품|📦
material|머티어리얼|재료·자료|🧵
agency|에이전시|대리점·기관|🏢
software|소프트웨어|소프트웨어|💽
printer|프린터|프린터|🖨️
display|디스플레이|전시·화면·보여 주다|🖥️`, sents: `
this/product=제품/is/made/in/Korea=한국|이 제품은 한국에서 만들었어요` },
    { title: "A2 큰 숫자와 단위", items: `
thousand|싸우전드|천(1,000)|🔢
million|밀리언|백만|🔢
zero|지로우|영(0)|0️⃣
unit|유닛|단위·한 개|📏
scale|스케일|규모·저울|⚖️
chart|차트|도표·차트|📊`, sents: `
a/million=백만/people=사람들/live=살다/here|여기에 백만 명이 살아요` }
  ] },
  { title: "A2 · 음식과 물건 더 2", level: 'A2', stages: [
    { title: "A2 먹을거리", items: `
steak|스테이크|스테이크|🥩
toast|토우스트|토스트·건배|🍞
curry|커리|카레|🍛
pasta|파스타|파스타|🍝
sausage|소시지|소시지|🌭
cereal|시리얼|시리얼·곡물|🥣`, sents: `
I/had/toast=토스트/for/breakfast=아침|아침으로 토스트를 먹었어요` },
    { title: "A2 간식과 식사", items: `
jelly|젤리|젤리|🍮
supper|서퍼|저녁 식사|🍽️
roast|로우스트|굽다·구운|🍗
slice|슬라이스|조각·얇게 썰다|🍕
raw|로|날것의|🥩
spaghetti|스퍼게티|스파게티|🍝`, sents: `
can/I/have/a/slice=조각/of/pizza=피자|피자 한 조각 먹어도 돼요?` },
    { title: "A2 입는 것", items: `
glove|글러브|장갑|🧤
scarf|스카프|목도리·스카프|🧣
sock|삭|양말|🧦
sweater|스웨터|스웨터|🧶
sunglasses|선글래시즈|선글라스|🕶️
perfume|퍼퓸|향수|🌸`, sents: `
wear=입다/your/gloves=장갑/it's/cold=추운|추우니까 장갑을 끼세요` },
    { title: "A2 부엌과 방", items: `
mug|머그|머그잔|☕
stove|스토우브|가스레인지·난로|🔥
drawer|드로어|서랍|🗄️
folder|포울더|폴더·서류철|📁
refrigerator|리프리저레이터|냉장고|🧊
balloon|벌룬|풍선|🎈`, sents: `
the/milk=우유/is/in/the/refrigerator=냉장고|우유는 냉장고에 있어요` },
    { title: "A2 놀이와 취미", items: `
dice|다이스|주사위|🎲
dinosaur|다이너소어|공룡|🦕
diary|다이어리|일기|📔
lyric|리릭|가사|🎵
fashion|패션|유행·패션|👗
entertainment|엔터테인먼트|오락·연예|🎬`, sents: `
I/write=쓰다/in/my/diary=일기/every/night|저는 밤마다 일기를 써요` }
  ] },
  { title: "A2 · 자연과 장소 더 2", level: 'A2', stages: [
    { title: "A2 땅과 경치", items: `
landscape|랜드스케이프|풍경|🏞️
countryside|컨트리사이드|시골|🌾
scenery|시너리|경치|🌄
globe|글로우브|지구본·지구|🌍
oak|오우크|참나무|🌳
clay|클레이|점토·찰흙|🏺`, sents: `
the/countryside=시골/is/so/peaceful=평화로운|시골은 정말 평화로워요` },
    { title: "A2 날씨와 땅의 일", items: `
earthquake|어쓰퀘이크|지진|🌋
harvest|하비스트|수확·추수하다|🌾
breeze|브리즈|산들바람|🍃
sunlight|선라이트|햇빛|☀️
daylight|데이라이트|낮·햇빛|🌤️
dust|더스트|먼지|💨`, sents: `
a/cool=시원한/breeze=산들바람/came/in|시원한 바람이 들어왔어요` },
    { title: "A2 길과 건물", items: `
highway|하이웨이|고속도로|🛣️
elevator|엘러베이터|승강기|🛗
bench|벤치|벤치·긴 의자|🪑
statue|스태추|동상|🗽
locker|라커|사물함|🔐
branch|브랜치|나뭇가지·지점|🌿`, sents: `
let's/take=타다/the/elevator=승강기|승강기를 타요` },
    { title: "A2 보이는 모습", items: `
wet|웻|젖은|💧
pale|페일|창백한·연한|😶
colorful|컬러펄|다채로운|🌈
golden|고울던|금빛의|✨
indoor|인도어|실내의|🏠
overseas|오우버시즈|해외의·해외로|✈️`, sents: `
my/shoes=신발/are/wet=젖은|신발이 젖었어요` },
    { title: "A2 낯설고 신기한", items: `
mysterious|미스티어리어스|신비한|🔮
unknown|언노운|알려지지 않은|❓
wild|와일드|야생의·거친|🐺
royal|로이얼|왕실의|👑
noisy|노이지|시끄러운|🔊
lively|라이블리|활기찬|🎉`, sents: `
the/market=시장/was/very/lively=활기찬|시장이 아주 활기찼어요` }
  ] },
  { title: "A2 · 모습과 상태 더 3", level: 'A2', stages: [
    { title: "A2 같고 다른", items: `
similar|시밀러|비슷한|🔁
common|카먼|흔한·공통의|👥
opposite|아퍼짓|반대의·맞은편|↔️
usual|유주얼|보통의|📅
normal|노멀|정상의·보통의|👌
average|애버리지|평균·평균의|📊`, sents: `
my/house=집/is/opposite=맞은편/the/bank|우리 집은 은행 맞은편이에요` },
    { title: "A2 완전하고 원래의", items: `
perfect|퍼픽트|완벽한|💯
complete|컴플리트|완전한·끝내다|✅
original|어리지널|원래의·독창적인|🌱
natural|내처럴|자연의·자연스러운|🌿
basic|베이식|기본적인|🔤
regular|레귤러|규칙적인·보통의|🔁`, sents: `
this/is/the/original=원래의/painting=그림|이게 원본 그림이에요` },
    { title: "A2 좋고 나쁜", items: `
popular|파퓰러|인기 있는|⭐
powerful|파워펄|강력한|💪
negative|네거티브|부정적인|➖
harmful|함펄|해로운|☠️
suitable|수터블|알맞은|👌
unfair|언페어|불공평한|😠`, sents: `
smoking=흡연/is/harmful=해로운|흡연은 해로워요` },
    { title: "A2 생활 형용사", items: `
private|프라이빗|개인의·사적인|🔒
familiar|퍼밀리어|친숙한|🏡
recent|리슨트|최근의|🆕
electric|일렉트릭|전기의|⚡
unhealthy|언헬씨|건강에 나쁜|🍟
energetic|에너제틱|활기 넘치는|⚡`, sents: `
this/song=노래/sounds/familiar=친숙한|이 노래 어디서 들어 본 것 같아요` },
    { title: "A2 어떻게 했는지", items: `
fully|풀리|완전히|💯
truly|트룰리|진심으로·정말|💗
possibly|파서블리|아마·혹시|🤔
luckily|러킬리|다행히|🍀
loudly|라우들리|큰 소리로|🔊
softly|소프틀리|부드럽게·조용히|🪶`, sents: `
luckily=다행히/no/one=아무도/was/hurt=다친|다행히 아무도 다치지 않았어요` }
  ] },
  { title: "A2 · 자주 쓰는 동사 5", level: 'A2', stages: [
    { title: "A2 보여 주고 말하다", items: `
perform|퍼폼|공연하다·수행하다|🎭
represent|레프리젠트|대표하다·나타내다|🏳️
communicate|커뮤니케이트|소통하다|💬
advise|어드바이즈|조언하다|🗣️
pronounce|프러나운스|발음하다|👄
advertise|애드버타이즈|광고하다|📣`, sents: `
how/do/you/pronounce=발음하다/this/word=낱말|이 낱말은 어떻게 발음해요?` },
    { title: "A2 먹고 쏟다", items: `
swallow|스왈로우|삼키다·제비|🐦
spill|스필|쏟다|🥤
weigh|웨이|무게가 ~이다·무게를 재다|⚖️
float|플로우트|뜨다|🛟
bury|베리|묻다(땅에)|⛏️
wander|완더|돌아다니다|🚶`, sents: `
I/spilled=쏟았다/my/coffee=커피|커피를 쏟았어요` },
    { title: "A2 마음을 움직이다", items: `
impress|임프레스|감동시키다|👏
satisfy|새티스파이|만족시키다|😌
confuse|컨퓨즈|헷갈리게 하다|😵
bother|바더|귀찮게 하다|😒
dislike|디스라이크|싫어하다|👎
cope|코우프|대처하다|🧘`, sents: `
sorry=미안한/to/bother=귀찮게 하다/you|귀찮게 해서 죄송해요` },
    { title: "A2 열고 시작하다", items: `
unlock|언락|자물쇠를 열다|🔓
activate|액티베이트|작동시키다|▶️
release|릴리스|풀어 주다·출시하다|🕊️
reflect|리플렉트|비추다·반영하다|🪞
indicate|인디케이트|가리키다·나타내다|👉
refer|리퍼|가리키다·참고하다|📖`, sents: `
the/new/game=게임/was/released=출시된/today|새 게임이 오늘 나왔어요` },
    { title: "A2 하지 말라고 하다", items: `
forbid|퍼비드|금지하다|🚫
ruin|루인|망치다|💥
attack|어택|공격하다·공격|⚔️
strike|스트라이크|치다·파업|⚡
beg|베그|간청하다|🙏
remark|리마크|말하다·발언|💬`, sents: `
the/rain=비/ruined=망쳤다/our/picnic=소풍|비 때문에 소풍을 망쳤어요` }
  ] }
  ]);
})();
