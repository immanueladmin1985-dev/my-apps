// 영어 B1 핵심 낱말 보강 다섯째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 B1 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B1', [
  { title: "B1 · 생활 낱말 더 5", level: 'B1', stages: [
    { title: "B1 여행과 짐", items: `
backpack|백팩|배낭|🎒
airline|에어라인|항공사|✈️
voyage|보이이지|항해·긴 여행|⛵
honeymoon|허니문|신혼여행|💑
parcel|파슬|소포|📦
checkout|체카웃|계산대·퇴실|🛒`, sents: `
we/went/to/Jeju/on/our/honeymoon=신혼여행|신혼여행으로 제주에 갔어요` },
    { title: "B1 동물과 음식 더", items: `
kitten|키튼|새끼 고양이|🐱
shrimp|슈림프|새우|🦐
tuna|투너|참치|🐟
mustard|머스터드|겨자|🌭
lime|라임|라임|🍋
juicy|주시|즙이 많은|🍑`, sents: `
this/peach=복숭아/is/so/juicy=즙이 많은|이 복숭아 정말 달고 즙이 많아요` },
    { title: "B1 집과 물건 더", items: `
freezer|프리저|냉동실|🧊
tile|타일|타일|🧱
razor|레이저|면도기|🪒
sticker|스티커|스티커|🏷️
jewel|주얼|보석|💎
pottery|파터리|도자기|🏺`, sents: `
put=넣다/the/ice/cream=아이스크림/in/the/freezer=냉동실|아이스크림을 냉동실에 넣어요` },
    { title: "B1 날씨와 땅", items: `
volcano|발케이노우|화산|🌋
greenhouse|그린하우스|온실|🏡
ecosystem|이코우시스템|생태계|🌿
erosion|이로우전|침식|🏞️
comet|카밋|혜성|☄️
tractor|트랙터|트랙터|🚜`, sents: `
the/volcano=화산/erupted=분출했다/last/year|그 화산은 작년에 분출했어요` },
    { title: "B1 몸과 건강 더 5", items: `
forehead|포헤드|이마|🙂
skeleton|스켈러턴|뼈대·해골|💀
vein|베인|정맥|🩸
heartbeat|하트비트|심장 박동|💓
allergic|얼러직|알레르기가 있는|🤧
newborn|뉴본|갓 태어난 아기|👶`, sents: `
I'm/allergic=알레르기가 있는/to/cats=고양이|저는 고양이 알레르기가 있어요` }
  ] },
  { title: "B1 · 마음과 행동 더 5", level: 'B1', stages: [
    { title: "B1 마음 말 더", items: `
sorrow|소로우|슬픔|😢
embarrassment|임배러스먼트|당황·창피|😳
devotion|디보우션|헌신|💗
discomfort|디스컴퍼트|불편함|😣
prejudice|프레주디스|편견|🙈
willingness|윌링니스|기꺼이 하는 마음|🙋`, sents: `
thank/you/for/your/devotion=헌신|헌신해 주셔서 고마워요` },
    { title: "B1 사람 말 더", items: `
liar|라이어|거짓말쟁이|🤥
pupil|퓨플|학생·눈동자|🧑‍🎓
freshman|프레시먼|신입생|🎒
salesman|세일즈먼|판매원|🧑‍💼
accountant|어카운턴트|회계사|🧮
philosopher|필라서퍼|철학자|🤔`, sents: `
my/sister=언니/is/an/accountant=회계사|언니는 회계사예요` },
    { title: "B1 형용사 더 5", items: `
delightful|딜라이트펄|정말 즐거운|😊
helpless|헬플리스|무력한|😟
hopeless|호웁리스|희망 없는|😞
stylish|스타일리시|멋진|👗
fashionable|패셔너블|유행하는|🕶️
vivid|비비드|생생한|🌈`, sents: `
I/have/a/vivid=생생한/memory/of/that/day|그날이 생생하게 기억나요` },
    { title: "B1 이상한 모습", items: `
peculiar|피큘리어|이상한|🤨
irregular|이레귤러|불규칙한|〰️
abnormal|앱노멀|비정상적인|⚠️
faint|페인트|희미한·기절하다|😵
dusty|더스티|먼지투성이의|💨
ripe|라이프|익은|🍌`, sents: `
these/bananas=바나나들/are/ripe=익은|이 바나나들은 다 익었어요` },
    { title: "B1 마음과 상황 부사", items: `
strangely|스트레인질리|이상하게|🤨
unexpectedly|언익스펙티들리|뜻밖에|😲
unusually|언유주얼리|평소와 달리|❗
evenly|이븐리|고르게|⚖️
tightly|타이틀리|꽉|✊
wildly|와일들리|격렬하게|🌪️`, sents: `
hold=잡다/my/hand=손/tightly=꽉|내 손을 꽉 잡아요` }
  ] },
  { title: "B1 · 사회와 과학 말 더 5", level: 'B1', stages: [
    { title: "B1 과학 낱말 더", items: `
molecule|말러큘|분자|⚛️
electron|일렉트란|전자|⚡
nitrogen|나이트러전|질소|💨
calcium|캘시엄|칼슘|🦴
oxide|악사이드|산화물|🧪
dioxide|다이악사이드|이산화물|🌫️`, sents: `
milk=우유/has/a/lot/of/calcium=칼슘|우유에는 칼슘이 많아요` },
    { title: "B1 연구와 계산", items: `
calculation|캘큘레이션|계산|🧮
probability|프라버빌러티|확률|🎲
diagram|다이어그램|도표·그림|📊
specimen|스페서먼|표본|🧪
genetics|제네틱스|유전학|🧬
ecology|이칼러지|생태학|🌿`, sents: `
look=보다/at/this/diagram=도표|이 도표를 보세요` },
    { title: "B1 사회 낱말 더 5", items: `
taxation|택세이션|과세|🧾
prohibition|프로우허비션|금지|🚫
negotiation|니고우시에이션|협상|🤝
cancellation|캔설레이션|취소|❌
objection|업젝션|반대·이의|🙅
disagreement|디서그리먼트|의견 차이|↔️`, sents: `
we/had/a/small/disagreement=의견 차이|우리는 의견이 조금 달랐어요` },
    { title: "B1 장애물과 한계", items: `
obstacle|압스터클|장애물|🚧
limitation|리미테이션|한계|🚫
deficiency|디피션시|부족·결핍|📉
hazard|해저드|위험 요소|⚠️
weakness|윅니스|약점|🩹
tendency|텐던시|경향|📈`, sents: `
everyone=모두/has/some/weakness=약점|누구나 약점이 있어요` },
    { title: "B1 모임과 순서", items: `
queue|큐|줄·줄 서다|🧍
interval|인터벌|간격·휴식 시간|⏱️
slogan|슬로우건|구호|📣
motto|마토우|좌우명|📜
alphabet|앨퍼벳|알파벳|🔤
monument|마뉴먼트|기념비|🗽`, sents: `
please=부디/wait=기다리다/in/the/queue=줄|줄 서서 기다려 주세요` }
  ] },
  { title: "B1 · 자주 쓰는 동사 10", level: 'B1', stages: [
    { title: "B1 붙이고 묶다", items: `
attach|어태치|붙이다·첨부하다|📎
bind|바인드|묶다|🪢
assign|어사인|맡기다|📋
appoint|어포인트|임명하다|👔
depart|디파트|떠나다|🛫
govern|거번|다스리다|🏛️`, sents: `
please=부디/attach=첨부하다/the/file=파일|파일을 첨부해 주세요` },
    { title: "B1 되찾고 새로 하다", items: `
regain|리게인|되찾다|🔁
renew|리뉴|갱신하다|🔄
resemble|리젬블|닮다|👯
conquer|컨커|정복하다|🏔️
undergo|언더고우|겪다|🧗
surround|서라운드|둘러싸다|⭕`, sents: `
you/resemble=닮다/your/mother|어머니를 닮았네요` },
    { title: "B1 지우고 가져오다", items: `
erase|이레이스|지우다|🧽
fetch|페치|가져오다|🐕
drown|드라운|물에 빠지다|🌊
choke|초우크|숨이 막히다|😵
render|렌더|만들다·표현하다|🎨
harness|하니스|이용하다·마구|🐎`, sents: `
the/dog=개/fetched=가져왔다/the/ball|개가 공을 물어 왔어요` },
    { title: "B1 아주 · 똑바로", items: `
positively|파저티블리|긍정적으로·확실히|➕
extensively|익스텐시블리|널리|🌐
systematic|시스터매틱|체계적인|🗂️
worthwhile|워쓰와일|할 만한 가치가 있는|🏅
lifelong|라이프롱|평생의|♾️
noticeable|노우티서블|눈에 띄는|👀`, sents: `
learning=배우기/English/is/worthwhile=가치 있는|영어 공부는 할 만한 가치가 있어요` },
    { title: "B1 위아래와 밖", items: `
upward|업워드|위쪽으로|⬆️
downward|다운워드|아래쪽으로|⬇️
outdoors|아웃도어즈|야외에서|🌳
beneath|비니쓰|~아래에|⬇️
underneath|언더니쓰|~밑에|⬇️
throughout|쓰루아웃|~내내·곳곳에|🔁`, sents: `
it/rained=비가 왔다/throughout=내내/the/day|하루 종일 비가 왔어요` }
  ] }
  ]);
})();
