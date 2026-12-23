// 영어 A1 기초 낱말 보강 둘째 묶음 (말씨정원). 기본 낱말 목록과 맞춰 보고 아직 없던 동물·하루·세상 낱말을 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('A1', [
  { title: "A1 · 동물 친구들", level: 'A1', stages: [
    { title: "A1 숲속 동물", items: `
wolf|울프|늑대|🐺
fox|팍스|여우|🦊
tiger|타이거|호랑이|🐯
snake|스네이크|뱀|🐍
rat|랫|쥐|🐀
animal|애니멀|동물|🐾`, sents: `
the/fox=여우/lives=살다/in/the/forest=숲|여우는 숲에 살아요` },
    { title: "A1 동물원 동물", items: `
zebra|지브러|얼룩말|🦓
giraffe|저래프|기린|🦒
kangaroo|캥거루|캥거루|🦘
koala|코우알러|코알라|🐨
camel|캐멀|낙타|🐫
penguin|펭귄|펭귄|🐧`, sents: `
the/giraffe=기린/has/a/long/neck=목|기린은 목이 길어요` },
    { title: "A1 바다와 하늘 동물", items: `
shark|샤크|상어|🦈
dolphin|달핀|돌고래|🐬
octopus|악터퍼스|문어|🐙
eagle|이글|독수리|🦅
parrot|패럿|앵무새|🦜
bat|뱃|박쥐·방망이|🦇`, sents: `
dolphins=돌고래들/are/very/smart=똑똑한|돌고래는 아주 똑똑해요` },
    { title: "A1 작은 동물", items: `
spider|스파이더|거미|🕷️
worm|웜|벌레·지렁이|🪱
turkey|터키|칠면조|🦃
beef|비프|소고기|🥩
bean|빈|콩|🫘
fig|피그|무화과|🫐`, sents: `
I/don't/like=좋아하다/spiders=거미들|저는 거미가 싫어요` }
  ] },
  { title: "A1 · 하루와 몸", level: 'A1', stages: [
    { title: "A1 낮과 밤", items: `
day|데이|날·낮|☀️
night|나이트|밤|🌙
autumn|오텀|가을|🍂
season|시즌|계절|🍁
vacation|베이케이션|방학·휴가|🏖️
sunshine|선샤인|햇빛|🌞`, sents: `
what's/your/favorite=가장 좋아하는/season=계절|가장 좋아하는 계절이 뭐예요?` },
    { title: "A1 몸과 마음", items: `
body|바디|몸|🧍
heart|하트|심장·마음|❤️
tooth|투쓰|이(이빨 하나)|🦷
teeth|티쓰|이(여러 개)|🦷
memory|메머리|기억|🧠
pleasure|플레저|기쁨|😊`, sents: `
brush=닦다/your/teeth=이/after/meals=식사|식사 후에 이를 닦아요` },
    { title: "A1 먹을거리 더", items: `
watermelon|워터멜런|수박|🍉
pear|페어|배(과일)|🍐
hamburger|햄버거|햄버거|🍔
yogurt|요우거트|요구르트|🥛
kite|카이트|연|🪁
item|아이텀|물건·항목|📦`, sents: `
I/love=정말 좋아하다/watermelon=수박/in/summer|여름엔 수박이 최고예요` },
    { title: "A1 놀이와 학교", items: `
class|클래스|수업·반|🏫
math|매쓰|수학|➗
science|사이언스|과학|🔬
art|아트|미술·예술|🎨
drama|드라마|연극·드라마|🎭
elementary|엘러멘터리|초등의·기초의|🏫`, sents: `
my/favorite=가장 좋아하는/subject=과목/is/art=미술|제일 좋아하는 과목은 미술이에요` }
  ] },
  { title: "A1 · 세상과 사람", level: 'A1', stages: [
    { title: "A1 세상", items: `
world|월드|세상·세계|🌍
place|플레이스|곳·장소|📍
ground|그라운드|땅·바닥|🟫
stone|스토운|돌|🪨
hole|호울|구멍|🕳️
peace|피스|평화|🕊️`, sents: `
the/world=세계/is/big=큰|세상은 넓어요` },
    { title: "A1 사람과 모임", items: `
group|그룹|무리·모둠|👥
leader|리더|지도자·대장|🧑‍✈️
player|플레이어|선수|⚽
coach|코우치|코치|📣
band|밴드|밴드·악단|🎸
everybody|에브리바디|모두|👥`, sents: `
everybody=모두/loves=정말 좋아하다/music=음악|모두 음악을 좋아해요` },
    { title: "A1 직업과 일", items: `
business|비즈니스|사업·일|💼
sailor|세일러|선원|⚓
drummer|드러머|드럼 연주자|🥁
reader|리더|독자|📖
spy|스파이|간첩·스파이|🕵️
ghost|고우스트|유령|👻`, sents: `
my/dad=아빠/has/a/small/business=사업|아빠는 작은 사업을 해요` },
    { title: "A1 물건", items: `
tool|툴|도구|🔧
bell|벨|종·초인종|🔔
flag|플래그|깃발|🚩
poster|포우스터|포스터|🖼️
badge|배지|배지|📛
cloth|클로쓰|천|🧵`, sents: `
ring=울리다/the/bell=초인종|초인종을 눌러요` },
    { title: "A1 돈과 숫자", items: `
dollar|달러|달러|💵
quarter|쿼터|4분의 1·15분|🕒
sixth|식스쓰|여섯째|6️⃣
seventh|세븐쓰|일곱째|7️⃣
eighty|에이티|팔십|8️⃣
row|로우|줄·열|🪑`, sents: `
it/costs=값이 ~이다/ten/dollars=달러|10달러예요` }
  ] },
  { title: "A1 · 자주 쓰는 말 더", level: 'A1', stages: [
    { title: "A1 공부와 글", items: `
subject|서브직트|과목·주제|📚
topic|타픽|주제|💬
list|리스트|목록|📋
piece|피스|조각|🧩
section|섹션|부분|📑
form|폼|형태·서류|📝`, sents: `
make=만들다/a/shopping=쇼핑/list=목록|장 볼 목록을 만들어요` },
    { title: "A1 컴퓨터와 미디어", items: `
internet|인터넷|인터넷|🌐
video|비디오우|영상|🎞️
album|앨범|앨범|💿
program|프로우그램|프로그램|🖥️
mobile|모우블|휴대용의·휴대폰|📱
mail|메일|우편·메일|📬`, sents: `
I/watched=보았다/a/funny=웃긴/video=영상|웃긴 영상을 봤어요` },
    { title: "A1 하는 일", items: `
trip|트립|여행|🧳
activity|액티버티|활동|🏃
step|스텝|걸음·단계|👣
speech|스피치|연설·말|🎤
contest|칸테스트|대회|🏆
action|액션|행동|🎬`, sents: `
we/went/on/a/school=학교/trip=여행|학교에서 여행을 갔어요` },
    { title: "A1 생김새와 차이", items: `
type|타이프|종류·타자 치다|🔤
design|디자인|디자인·설계하다|✏️
difference|디퍼런스|차이|↔️
line|라인|선·줄|➖
bottom|바텀|바닥·맨 아래|⬇️
blank|블랭크|빈칸·빈|⬜`, sents: `
fill=채우다/in/the/blank=빈칸|빈칸을 채우세요` },
    { title: "A1 쉬운 동사와 형용사", items: `
discuss|디스커스|의논하다|💬
blow|블로우|불다|🌬️
cover|커버|덮다·표지|📕
drive|드라이브|운전하다|🚗
strict|스트릭트|엄격한|📏
successful|석세스펄|성공한|🏅`, sents: `
please=부디/blow=불다/out/the/candles=촛불|촛불을 불어 꺼요` }
  ] }
  ]);
})();
