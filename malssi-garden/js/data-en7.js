// 영어 A2 핵심 낱말 보강 (말씨정원). CEFR-J 낱말 목록과 맞춰 보고 빠진 A2 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('A2', [
  { title: "A2 · 나라와 세계", level: 'A2', stages: [
    { title: "A2 동서남북", items: `
north|노쓰|북쪽|⬆️
south|사우쓰|남쪽|⬇️
east|이스트|동쪽|➡️
west|웨스트|서쪽|⬅️
area|에어리어|지역|🗺️
coast|코우스트|해안|🏖️`, sents: `
the/sun=해/rises=뜨다/in/the/east=동쪽|해는 동쪽에서 떠요` },
    { title: "A2 나라와 도시", items: `
country|컨트리|나라·시골|🌏
capital|캐피털|수도·대문자|🏛️
village|빌리지|마을|🏡
continent|칸티넌트|대륙|🌍
nation|네이션|국가·국민|🏳️
international|인터내셔널|국제적인|🌐`, sents: `
Seoul=서울/is/the/capital=수도/of/Korea=한국|서울은 한국의 수도예요` },
    { title: "A2 땅의 모습", items: `
desert|데저트|사막|🏜️
valley|밸리|골짜기|🏞️
land|랜드|땅·육지|🌄
shore|쇼어|물가·해안|🌊
path|패쓰|오솔길·길|🥾
nature|네이처|자연|🌿`, sents: `
we/walked=걸었다/along/a/narrow=좁은/path=길|우리는 좁은 길을 따라 걸었어요` },
    { title: "A2 왕과 성", items: `
king|킹|왕|🤴
queen|퀸|여왕·왕비|👸
prince|프린스|왕자|🤴
princess|프린세스|공주|👸
castle|캐슬|성|🏰
kingdom|킹덤|왕국|👑`, sents: `
the/princess=공주/lived=살았다/in/a/castle=성|공주는 성에서 살았어요` },
    { title: "A2 옛날과 지금", items: `
ancient|에인션트|아주 오래된·고대의|🏺
modern|마던|현대의|🏙️
history|히스터리|역사|📜
century|센추리|100년·세기|💯
hero|히어로우|영웅|🦸
silver|실버|은·은색|🥈`, sents: `
this/temple=절/is/very/ancient=오래된|이 절은 아주 오래됐어요` }
  ] },
  { title: "A2 · 일하는 사람과 일", level: 'A2', stages: [
    { title: "A2 회사 사람들", items: `
company|컴퍼니|회사|🏢
staff|스태프|직원들|👥
secretary|세크러테리|비서|📋
director|디렉터|책임자·감독|🎬
assistant|어시스턴트|조수·보조|🤝
office worker|오피스 워커|회사원|💼`, sents: `
my/sister=언니·누나/works=일하다/for/a/big/company=회사|언니는 큰 회사에 다녀요` },
    { title: "A2 전문가", items: `
lawyer|로이어|변호사|⚖️
expert|엑스퍼트|전문가|🎓
editor|에디터|편집자|✏️
photographer|퍼타그러퍼|사진작가|📷
athlete|애쓸리트|운동선수|🏃
designer|디자이너|디자이너|🎨`, sents: `
he/is/a/famous=유명한/photographer=사진작가|그는 유명한 사진작가예요` },
    { title: "A2 지키는 사람", items: `
soldier|솔저|군인|🪖
guard|가드|경비원·지키다|💂
captain|캡틴|선장·주장|🧑‍✈️
hunter|헌터|사냥꾼|🏹
army|아미|군대|🪖
rescue|레스큐|구하다·구조|🛟`, sents: `
the/captain=선장/saved=구했다/everyone=모두|선장이 모두를 구했어요` },
    { title: "A2 일을 해내는 동사", items: `
provide|프러바이드|주다·제공하다|🎁
produce|프러듀스|만들어 내다·생산하다|🏭
create|크리에이트|만들다·창조하다|✨
handle|핸들|다루다·손잡이|✋
serve|서브|(음식을) 내다·봉사하다|🍽️
operate|아퍼레이트|작동하다·수술하다|⚙️`, sents: `
the/restaurant=식당/serves=내다/great=훌륭한/food=음식|그 식당은 음식이 맛있어요` },
    { title: "A2 잘하는 힘", items: `
success|석세스|성공|🏆
effort|에퍼트|노력|💪
ability|어빌러티|능력|🧠
talent|탤런트|재능|🌟
knowledge|날리지|지식|📚
chance|챈스|기회·가능성|🍀`, sents: `
thank/you/for/your/effort=노력|애써 줘서 고마워요` }
  ] },
  { title: "A2 · 생각과 말 더", level: 'A2', stages: [
    { title: "A2 생각과 사실", items: `
idea|아이디어|생각·아이디어|💡
belief|빌리프|믿음|🙏
fact|팩트|사실|📌
truth|트루쓰|진실|✅
secret|시크릿|비밀|🤫
purpose|퍼퍼스|목적|🎯`, sents: `
that's/a/great=좋은/idea=생각|좋은 생각이에요` },
    { title: "A2 말로 나타내기", items: `
express|익스프레스|나타내다·표현하다|💬
admit|어드밋|인정하다|🙋
accept|억셉트|받아들이다|🤝
chat|챗|수다 떨다·채팅|💬
joke|조우크|농담|😂
wonder|원더|궁금해하다|🤔`, sents: `
I/wonder=궁금하다/why|왜 그런지 궁금해요` },
    { title: "A2 아마도·바로", items: `
perhaps|퍼햅스|아마·어쩌면|🤷
seem|심|~처럼 보이다|👀
appear|어피어|나타나다·~인 것 같다|✨
indeed|인디드|정말로·실제로|💯
exactly|이그잭틀리|정확히·바로 그거예요|🎯
simply|심플리|그냥·간단히|👌`, sents: `
you/seem=~처럼 보이다/tired=피곤한|피곤해 보여요` },
    { title: "A2 이야기 나누기", items: `
advice|어드바이스|조언·충고|🗨️
discussion|디스커션|토론·의논|🗣️
argument|아규먼트|말다툼·주장|😤
conversation|칸버세이션|대화|💬
suggestion|서제스천|제안|💡
expression|익스프레션|표현·표정|😊`, sents: `
can/I/give=주다/you/some/advice=조언|조언 하나 해도 될까요?` }
  ] },
  { title: "A2 · 마음과 느낌 더", level: 'A2', stages: [
    { title: "A2 감정 이름", items: `
fear|피어|두려움|😨
joy|조이|기쁨|😄
happiness|해피니스|행복|😊
pride|프라이드|자부심·자랑|🦁
silence|사일런스|조용함·침묵|🤫
anger|앵거|화·분노|😡`, sents: `
she/cried=울었다/with/joy=기쁨|그녀는 기뻐서 울었어요` },
    { title: "A2 좋은 느낌", items: `
pleasant|플레즌트|기분 좋은·쾌적한|🌤️
comfortable|컴퍼터블|편안한|🛋️
fantastic|팬태스틱|환상적인|🤩
brilliant|브릴리언트|아주 뛰어난·눈부신|💎
romantic|로우맨틱|낭만적인|🌹
peaceful|피스풀|평화로운|🕊️`, sents: `
this/sofa=소파/is/very/comfortable=편안한|이 소파는 아주 편해요` },
    { title: "A2 안 좋은 느낌", items: `
uncomfortable|언컴퍼터블|불편한|😣
unhappy|언해피|불행한·불만인|😞
silly|실리|어리석은·우스운|🤪
crazy|크레이지|미친·말도 안 되는|🤯
mad|매드|화난·미친|😠
scary|스케어리|무서운|👻`, sents: `
that/movie=영화/was/really=정말/scary=무서운|그 영화 정말 무서웠어요` },
    { title: "A2 사람 됨됨이", items: `
wise|와이즈|지혜로운|🦉
gentle|젠틀|다정한·부드러운|🤗
intelligent|인텔리전트|똑똑한|🧠
creative|크리에이티브|창의적인|🎨
independent|인디펜던트|독립적인|🧍
helpful|헬프풀|도움이 되는|🤝`, sents: `
thank/you/you've/been/very/helpful=도움이 되는|정말 많이 도와주셨어요` },
    { title: "A2 위험과 안전", items: `
danger|데인저|위험|⚠️
safe|세이프|안전한|🛡️
trouble|트러블|문제·곤란|😓
harm|함|해·해치다|🩹
escape|이스케이프|달아나다·탈출|🏃
survive|서바이브|살아남다|🌱`, sents: `
are/you/in/trouble=곤란|곤란한 일 있어요?` }
  ] },
  { title: "A2 · 몸과 운동 더", level: 'A2', stages: [
    { title: "A2 몸 안팎", items: `
stomach|스터먹|배·위|🫃
chest|체스트|가슴|🫁
lip|립|입술|👄
skin|스킨|피부|🖐️
bone|보운|뼈|🦴
muscle|머슬|근육|💪`, sents: `
I/have/dry=건조한/skin=피부|저는 피부가 건조해요` },
    { title: "A2 아플 때 더", items: `
ill|일|아픈|🤒
pill|필|알약|💊
medical|메디컬|의학의·의료의|🏥
injured|인저드|다친|🩹
cure|큐어|낫게 하다·치료법|💉
bleed|블리드|피가 나다|🩸`, sents: `
take=먹다/one/pill=알약/after/each=각각의/meal=식사|식사 후에 한 알씩 드세요` },
    { title: "A2 몸의 상태", items: `
weight|웨이트|무게·몸무게|⚖️
height|하이트|키·높이|📏
strength|스트렝쓰|힘|💪
physical|피지컬|몸의·신체의|🏋️
sleepy|슬리피|졸린|😪
thirsty|써스티|목마른|🥤`, sents: `
I'm/so/thirsty=목마른|목이 너무 말라요` },
    { title: "A2 경기와 상", items: `
golf|골프|골프|⛳
hockey|하키|하키|🏒
medal|메들|메달|🏅
champion|챔피언|우승자|🏆
competition|캄퍼티션|대회·경쟁|🏁
winner|위너|이긴 사람|🥇`, sents: `
she/won=땄다/a/gold=금/medal=메달|그녀가 금메달을 땄어요` }
  ] },
  { title: "A2 · 집과 살림 더", level: 'A2', stages: [
    { title: "A2 집 바깥", items: `
roof|루프|지붕|🏠
garage|거라지|차고|🚗
fence|펜스|울타리|🚧
entrance|엔트런스|입구|🚪
balcony|밸커니|발코니|🏢
basement|베이스먼트|지하실|🔦`, sents: `
the/cat=고양이/is/on/the/roof=지붕|고양이가 지붕 위에 있어요` },
    { title: "A2 살림살이", items: `
furniture|퍼니처|가구|🪑
basket|배스킷|바구니|🧺
rope|로우프|밧줄|🪢
soap|소우프|비누|🧼
container|컨테이너|그릇·용기|🫙
bucket|버킷|양동이|🪣`, sents: `
wash=씻다/your/hands=손/with/soap=비누|비누로 손을 씻으세요` },
    { title: "A2 지갑과 장신구", items: `
wallet|월릿|지갑|👛
purse|퍼스|(작은) 지갑·핸드백|👜
diamond|다이어먼드|다이아몬드|💎
necklace|넥클러스|목걸이|📿
bracelet|브레이슬릿|팔찌|📿
earring|이어링|귀걸이|💎`, sents: `
I/lost=잃어버렸다/my/wallet=지갑|지갑을 잃어버렸어요` },
    { title: "A2 먹고 마실 것 더", items: `
honey|허니|꿀|🍯
sauce|소스|소스|🥫
soda|소우더|탄산음료|🥤
wine|와인|포도주|🍷
ham|햄|햄|🍖
jam|잼|잼|🍓`, sents: `
I/put=바르다/honey=꿀/on/my/toast=토스트|토스트에 꿀을 발라요` },
    { title: "A2 모양과 재료 더", items: `
shape|셰이프|모양|🔷
square|스퀘어|정사각형·광장|⬛
triangle|트라이앵글|삼각형|🔺
wooden|우든|나무로 된|🪵
silk|실크|비단|🧣
wool|울|털실·양모|🧶`, sents: `
this/scarf=목도리/is/made/of/wool=양모|이 목도리는 양모로 만들었어요` }
  ] },
  { title: "A2 · 얼마나·어떻게", level: 'A2', stages: [
    { title: "A2 얼마나 자주 더", items: `
ever|에버|한 번이라도·언제든|❓
regularly|레귤러리|규칙적으로|🔁
nowadays|나우어데이즈|요즘|📱
forever|퍼레버|영원히|♾️
anymore|애니모어|더 이상|🚫
lately|레이틀리|최근에|🆕`, sents: `
have/you/ever=한 번이라도/been/to/Japan=일본|일본에 가 본 적 있어요?` },
    { title: "A2 어떻게 하나 1", items: `
slowly|슬로울리|천천히|🐢
quickly|퀵클리|빨리|⚡
easily|이질리|쉽게|👌
clearly|클리얼리|분명하게|🔍
quietly|콰이어틀리|조용히|🤫
happily|해필리|행복하게|😊`, sents: `
please/speak=말하다/slowly=천천히|천천히 말해 주세요` },
    { title: "A2 어떻게 하나 2", items: `
badly|배들리|나쁘게·몹시|👎
sadly|새들리|슬프게·안타깝게도|😢
seriously|시리어슬리|진지하게·심하게|🧐
correctly|커렉틀리|바르게·정확하게|✅
perfectly|퍼펙틀리|완벽하게|💯
carefully|케어펄리|조심스럽게|🫳`, sents: `
drive=운전하다/carefully=조심해서|조심해서 운전하세요` },
    { title: "A2 많고 적음", items: `
few|퓨|거의 없는·몇몇의|🤏
less|레스|더 적은|➖
plenty|플렌티|많음·충분함|🫘
double|더블|두 배의|✌️
mostly|모우스틀리|대부분|📊
mainly|메인리|주로|🎯`, sents: `
we/have/plenty=충분함/of/time=시간|시간은 충분해요` },
    { title: "A2 사이와 너머", items: `
among|어멍|~ 사이에서(여럿)|👥
within|위딘|~ 안에|📦
without|위다웃|~ 없이|🚫
against|어겐스트|~에 반대하여·기대어|🙅
beyond|비얀드|~ 너머에|🌄
toward|토드|~ 쪽으로|➡️`, sents: `
I/can't=할 수 없다/live=살다/without=~ 없이/coffee=커피|커피 없이는 못 살아요` }
  ] },
  { title: "A2 · 이야기와 놀이 더", level: 'A2', stages: [
    { title: "A2 영화와 드라마 더", items: `
film|필름|영화|🎞️
episode|에피소드|(드라마의) 한 회|📺
title|타이틀|제목|🏷️
horror|호러|공포|😱
comedy|카머디|코미디|🤣
mystery|미스터리|수수께끼·추리물|🕵️`, sents: `
I/watched=보았다/the/last=마지막의/episode=회|마지막 회를 봤어요` },
    { title: "A2 이야기 종류", items: `
fiction|픽션|소설·지어낸 이야기|📖
adventure|어드벤처|모험|🧭
romance|로우맨스|연애·로맨스|💕
comic|카믹|만화책·웃기는|📚
fairy tale|페어리 테일|동화|🧚
legend|레전드|전설|🐉`, sents: `
my/daughter=딸/loves=아주 좋아하다/fairy=요정/tales=이야기|딸은 동화를 정말 좋아해요` },
    { title: "A2 신기한 것", items: `
magic|매직|마술·마법|🪄
trick|트릭|속임수·재주|🃏
puzzle|퍼즐|퍼즐|🧩
treasure|트레저|보물|💰
riddle|리들|수수께끼|❓
game show|게임 쇼|게임 쇼·퀴즈 쇼|🎤`, sents: `
can/you/solve=풀다/this/riddle=수수께끼|이 수수께끼 풀 수 있어요?` },
    { title: "A2 사진과 그림 더", items: `
photography|퍼타그러피|사진 찍기|📸
portrait|포트릿|초상화·인물 사진|🖼️
sketch|스케치|스케치·대충 그리다|✏️
image|이미지|이미지·모습|🖼️
frame|프레임|틀·액자|🖼️
print|프린트|인쇄하다|🖨️`, sents: `
can/you/print=인쇄하다/this/photo=사진|이 사진 인쇄해 줄 수 있어요?` },
    { title: "A2 음악 더", items: `
musical|뮤지컬|뮤지컬·음악의|🎭
classical|클래시컬|고전의·클래식의|🎻
rhythm|리듬|박자·리듬|🥁
instrument|인스트러먼트|악기·도구|🎺
tune|튠|곡조·가락|🎶
chorus|코러스|합창·후렴|🎤`, sents: `
do/you/play=연주하다/any/instruments=악기|악기 연주하는 거 있어요?` }
  ] },
  { title: "A2 · 사람과 사회 더", level: 'A2', stages: [
    { title: "A2 결혼과 가족 더", items: `
engaged|인게이지드|약혼한|💍
marry|매리|결혼하다|💍
married|매리드|결혼한|💑
bride|브라이드|신부|👰
groom|그룸|신랑|🤵
single|싱글|혼자인·하나의|🧍`, sents: `
they/got/married=결혼한/last/year=해|그들은 작년에 결혼했어요` },
    { title: "A2 나이와 때", items: `
childhood|차일드후드|어린 시절|🧒
youth|유쓰|젊은 시절·청년|🧑
teenager|틴에이저|십 대|🧑‍🎓
senior|시니어|어르신·상급의|👴
age|에이지|나이|🎂
birth|버쓰|탄생|👶`, sents: `
I/spent=보냈다/my/childhood=어린 시절/in/Busan=부산|저는 부산에서 어린 시절을 보냈어요` },
    { title: "A2 사람을 나누는 말", items: `
male|메일|남성의·수컷|♂️
female|피메일|여성의·암컷|♀️
human|휴먼|인간·사람의|🧑
nobody|노우바디|아무도 ~ 않다|🫥
somebody|섬바디|누군가|🕵️
anybody|애니바디|누구든·아무도|❔`, sents: `
nobody=아무도/was/at/home=집|집에 아무도 없었어요` },
    { title: "A2 나라 말", items: `
English|잉글리시|영어·영국의|🇬🇧
French|프렌치|프랑스어·프랑스의|🇫🇷
Chinese|차이니즈|중국어·중국의|🇨🇳
Japanese|재퍼니즈|일본어·일본의|🇯🇵
German|저먼|독일어·독일의|🇩🇪
Spanish|스패니시|스페인어·스페인의|🇪🇸`, sents: `
I'm/learning=배우는/Japanese=일본어|저는 일본어를 배우고 있어요` },
    { title: "A2 생활 속 문제", items: `
lack|랙|부족·모자라다|📉
damage|대미지|피해·손상|💥
mess|메스|엉망·어질러진 것|🌀
accident|액시던트|사고|🚑
risk|리스크|위험·모험|🎲
solution|설루션|해결책|🔑`, sents: `
sorry=미안한/about/the/mess=어질러진 것|어질러져 있어서 미안해요` }
  ] },
  { title: "A2 · 자주 쓰는 동사 4", level: 'A2', stages: [
    { title: "A2 움직이는 동사 더", items: `
hit|힛|치다·때리다|👊
reach|리치|닿다·도착하다|🙌
enter|엔터|들어가다|🚪
roll|로울|굴리다·구르다|🎳
spread|스프레드|펼치다·퍼지다|🧈
rush|러시|서두르다|🏃`, sents: `
don't/rush=서두르다/take=가지다/your/time=시간|서두르지 말고 천천히 하세요` },
    { title: "A2 손으로 하는 동사", items: `
shut|셧|닫다|🚪
burn|번|타다·태우다|🔥
knock|낙|두드리다|🚪
tear|테어|찢다|📄
bend|벤드|구부리다|🦵
hug|허그|껴안다|🤗`, sents: `
please/knock=두드리다/before/you/come=오다/in|들어오기 전에 노크해 주세요` },
    { title: "A2 생기고 사라지는 동사", items: `
exist|이그지스트|존재하다|🌌
remain|리메인|남다·계속 ~이다|📌
destroy|디스트로이|부수다·파괴하다|💣
receive|리시브|받다|📬
gather|개더|모으다·모이다|🫂
divide|디바이드|나누다|➗`, sents: `
did/you/receive=받다/my/email=이메일|제 이메일 받았어요?` },
    { title: "A2 찾고 알리는 동사", items: `
explore|익스플로어|탐험하다|🧭
publish|퍼블리시|출판하다·게시하다|📚
inform|인폼|알리다|📢
reveal|리빌|드러내다·밝히다|🎭
seek|식|찾다·구하다|🔍
search|서치|찾다·검색하다|🔎`, sents: `
let's=~하자/explore=탐험하다/the/old/town=마을|옛 마을을 둘러봐요` },
    { title: "A2 바꾸고 맞추는 동사", items: `
adjust|어저스트|조절하다·맞추다|🎚️
transform|트랜스폼|완전히 바꾸다|🦋
separate|세퍼레이트|나누다·분리하다|✂️
combine|컴바인|합치다|🔗
sort|소트|분류하다·종류|🗂️
shine|샤인|빛나다|✨`, sents: `
sort=분류하다/the/trash=쓰레기/before/you/throw=버리다/it/away|버리기 전에 쓰레기를 분류하세요` }
  ] }
  ]);
})();
