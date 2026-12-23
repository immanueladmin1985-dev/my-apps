// 마을 이야기 읽기 일곱째 묶음 (말씨정원, 영어): B1 이야기 8편(43~50화)과 B2 이야기 8편(51~58화).
// 앞 이야기(1~42화)와 겹치지 않는 주제로, 새로 넣은 B1·B2 낱말과 문법을 섞어 직접 썼다.
// 형식은 data-read.js 와 같다. text 한 줄: 문장|뜻 / q 한 줄: 질문|정답|오답,오답,오답
(function () {
  function R(title, text, q) { return { title: title, text: text, q: q }; }

  window.LANGS.en.units.push({ title: '읽기 · B1 이야기 더', level: 'RD', stages: [
    R('43화 · The Last Bus', `
Last Friday, I worked late and missed the last bus home.|지난 금요일 저는 늦게까지 일하다가 집에 가는 막차를 놓쳤어요.
My phone battery was almost dead, so I couldn't call a taxi.|휴대폰 배터리가 거의 다 돼서 택시를 부를 수 없었어요.
I started walking, even though it was cold and dark.|춥고 어두웠지만 걷기 시작했어요.
After twenty minutes, a car stopped next to me.|20분쯤 지나자 차 한 대가 제 옆에 섰어요.
It was Bear, who was driving home from his night shift.|야간 근무를 마치고 집에 가던 곰이었어요.
He offered me a ride and even shared his warm tea.|곰은 저를 태워 주고 따뜻한 차까지 나눠 줬어요.
Since that night, I always check the bus times before I leave work.|그날 밤 이후로 저는 퇴근 전에 늘 버스 시간을 확인해요.`, `
글쓴이는 왜 택시를 부를 수 없었나요?|휴대폰 배터리가 거의 다 돼서|돈이 없어서,택시가 없어서,길을 몰라서
글쓴이를 태워 준 것은?|곰|여우,판다,오리
그 뒤로 글쓴이가 하는 일은?|퇴근 전에 버스 시간 확인하기|일찍 퇴근하기,차 사기,걸어서 출근하기`),
    R('44화 · Clay and Patience', `
Panda signed up for a pottery class because he wanted a quiet hobby.|판다는 조용한 취미를 갖고 싶어서 도자기 수업에 등록했어요.
On the first day, his bowl collapsed three times.|첫날 판다가 만든 그릇은 세 번이나 무너졌어요.
The teacher told him that patience was more important than talent.|선생님은 재능보다 인내심이 더 중요하다고 했어요.
Every week, his bowls became a little rounder and stronger.|주마다 판다의 그릇은 조금씩 더 둥글고 튼튼해졌어요.
After two months, he made a set of cups for his friends.|두 달 뒤 판다는 친구들에게 줄 컵 한 세트를 만들었어요.
They weren't perfect, but everyone loved them.|완벽하지는 않았지만 모두가 정말 좋아했어요.
Now Panda says that pottery has taught him to slow down.|이제 판다는 도자기가 천천히 사는 법을 가르쳐 줬다고 말해요.`, `
판다가 도자기 수업에 등록한 까닭은?|조용한 취미를 갖고 싶어서|돈을 벌고 싶어서,친구가 권해서,선생님이 되고 싶어서
선생님이 중요하다고 한 것은?|인내심|재능,좋은 흙,빠른 손
판다가 친구들에게 만들어 준 것은?|컵 한 세트|접시,꽃병,그릇 하나`),
R('45화 · The Mixed-Up Parcel', `
One afternoon, a parcel arrived at Rabbit's door, but the name on it wasn't hers.|어느 날 오후 토끼네 집 앞에 소포가 왔는데 적힌 이름이 토끼 이름이 아니었어요.
The address was almost the same, except for the building number.|건물 번호만 빼고 주소가 거의 같았어요.
The box was marked "Medicine. Keep cool."|상자에는 "약. 서늘하게 보관"이라고 적혀 있었어요.
Rabbit worried that someone might need it soon, so she walked to the next building.|토끼는 누군가 곧 이 약이 필요할까 걱정돼서 옆 건물로 걸어갔어요.
An old man opened the door and looked very relieved.|할아버지 한 분이 문을 열더니 무척 안도한 얼굴을 했어요.
He had been waiting for his medicine all day and had called the delivery company twice.|할아버지는 온종일 약을 기다리며 택배 회사에 두 번이나 전화했대요.
The next morning, he left a jar of homemade jam at Rabbit's door to say thank you.|다음 날 아침 할아버지는 고맙다며 토끼네 문 앞에 손수 만든 잼 한 병을 두고 갔어요.`, `
소포가 잘못 온 까닭은?|건물 번호만 다르고 주소가 거의 같아서|이름이 같아서,택배 회사가 문을 닫아서,토끼가 잘못 주문해서
상자 안에 든 것은?|약|책,옷,과일
할아버지가 고맙다며 두고 간 것은?|손수 만든 잼 한 병|꽃 한 다발,편지 한 장,케이크`),
    R('46화 · Lost in the Big City', `
Last summer, Duck visited the city for the first time.|지난여름 오리는 처음으로 도시에 갔어요.
The streets were crowded, and all the buildings looked the same.|거리는 붐볐고 건물들은 다 똑같아 보였어요.
She wanted to visit a famous museum, but she got lost.|유명한 박물관에 가고 싶었지만 길을 잃었어요.
She asked a police officer, who drew a simple map for her.|경찰관에게 물었더니 간단한 지도를 그려 줬어요.
On the way, she found a small park with a beautiful fountain.|가는 길에 아름다운 분수가 있는 작은 공원을 발견했어요.
She enjoyed it so much that she almost forgot about the museum.|너무 좋아서 박물관을 잊어버릴 뻔했어요.
She says that getting lost was the best part of her trip.|오리는 길을 잃은 게 여행에서 가장 좋았다고 말해요.`, `
오리가 가고 싶었던 곳은?|유명한 박물관|동물원,시장,바닷가
경찰관이 도와준 방법은?|간단한 지도를 그려 줬다|같이 걸어갔다,택시를 불렀다,전화를 걸어 줬다
오리가 여행에서 가장 좋았다고 한 것은?|길을 잃은 것|박물관 구경,맛있는 음식,새 친구`),
    R('47화 · The Recycling Challenge', `
Our school started a recycling challenge this autumn.|올가을 우리 학교는 재활용 도전을 시작했어요.
Each class had to reduce its rubbish as much as possible for a month.|반마다 한 달 동안 쓰레기를 최대한 줄여야 했어요.
Our class brought lunch in boxes instead of plastic bags.|우리 반은 비닐봉지 대신 도시락통에 점심을 싸 왔어요.
We also used both sides of paper and fixed broken pencils.|종이를 양면으로 쓰고 부러진 연필도 고쳐 썼어요.
At the end of the month, our rubbish had dropped by half.|한 달이 끝날 무렵 우리 반 쓰레기는 절반으로 줄었어요.
We didn't win first place, but we were proud of the result.|1등은 못 했지만 결과가 자랑스러웠어요.
Many of us still keep these habits at home.|지금도 많은 친구가 집에서 이 습관을 지키고 있어요.`, `
도전은 얼마 동안 했나요?|한 달|일주일,석 달,일 년
우리 반이 비닐봉지 대신 쓴 것은?|도시락통|종이봉투,천 가방,유리병
쓰레기는 얼마나 줄었나요?|절반|4분의 1,거의 다,조금도 안 줄었다`),
    R('48화 · A Surprise for Grandpa', `
Grandpa Turtle's eightieth birthday was coming soon.|거북 할아버지의 여든 번째 생일이 다가왔어요.
His grandchildren decided to throw a surprise party.|손주들은 깜짝 파티를 열기로 했어요.
They secretly invited his old friends from the village.|마을에 사는 할아버지의 옛 친구들을 몰래 초대했어요.
For two weeks, they practiced a song he used to sing to them.|두 주 동안 할아버지가 불러 주던 노래를 연습했어요.
On the day, they asked him to go for a walk so they could decorate the house.|그날 집을 꾸미려고 할아버지께 산책을 다녀오시라고 했어요.
When he came back, everyone shouted, "Happy birthday!"|할아버지가 돌아오자 모두 "생신 축하드려요!"라고 외쳤어요.
Grandpa laughed and cried at the same time.|할아버지는 웃으면서 울었어요.`, `
할아버지는 몇 번째 생일이었나요?|여든 번째|일흔 번째,아흔 번째,예순 번째
손주들이 연습한 것은?|할아버지가 불러 주던 노래|춤,연극,피아노
손주들이 할아버지께 산책을 권한 까닭은?|집을 꾸미려고|건강을 위해,선물을 사러,친구를 만나시게`),
    R('49화 · Camping in the Rain', `
Last weekend, my family went camping by the lake.|지난 주말 우리 가족은 호숫가로 캠핑을 갔어요.
The forecast said it would be sunny, but it rained all night.|일기 예보는 맑다고 했지만 밤새 비가 왔어요.
Water came into our tent, and our sleeping bags got wet.|텐트에 물이 들어와 침낭이 젖었어요.
We moved into the car and tried to sleep there.|우리는 차로 옮겨서 거기서 자 보려고 했어요.
Nobody could sleep, so we told stories and played games.|아무도 잠을 못 자서 이야기를 하고 놀이를 했어요.
In the morning, a beautiful rainbow appeared over the lake.|아침이 되자 호수 위로 아름다운 무지개가 떴어요.
It wasn't the trip we planned, but it is the one we remember most.|계획한 여행은 아니었지만 가장 기억에 남는 여행이에요.`, `
일기 예보는 날씨를 어떻게 말했나요?|맑다|비가 온다,눈이 온다,바람이 분다
가족은 밤에 어디로 옮겼나요?|차|호텔,친구 집,오두막
아침에 호수 위로 나타난 것은?|무지개|안개,새 떼,배`),
    R('50화 · The New Neighbor\'s Garden', `
When Sea Lion moved next door, his yard was full of weeds.|바다사자가 옆집으로 이사 왔을 때 마당은 잡초투성이였어요.
He told me that he had never grown anything before.|바다사자는 한 번도 무언가를 길러 본 적이 없다고 했어요.
I offered to share some seeds and show him the basics.|저는 씨앗을 나눠 주고 기본을 알려 주겠다고 했어요.
We spent several Saturdays digging, planting, and watering together.|우리는 여러 토요일 동안 함께 땅을 파고, 심고, 물을 줬어요.
By summer, his garden was full of tomatoes and sunflowers.|여름이 되자 그의 마당은 토마토와 해바라기로 가득했어요.
Now he gives vegetables to the whole street.|이제 바다사자는 온 동네에 채소를 나눠 줘요.
A small offer of help turned a stranger into a close friend.|작은 도움 한마디가 낯선 이웃을 가까운 친구로 만들었어요.`, `
바다사자가 이사 왔을 때 마당은 어땠나요?|잡초투성이였다|꽃이 가득했다,텅 비어 있었다,채소가 자라고 있었다
글쓴이가 나눠 준 것은?|씨앗|도구,흙,화분
여름에 바다사자의 마당에 가득한 것은?|토마토와 해바라기|장미와 튤립,감자와 당근,사과나무`)
  ] });

  window.LANGS.en.units.push({ title: '읽기 · B2 이야기 더', level: 'RD', stages: [
    R('51화 · The Bridge Debate', `
For years, villagers had argued about building a bridge across the river.|여러 해 동안 마을 사람들은 강을 가로지르는 다리를 놓을지 다퉜어요.
Supporters claimed it would bring tourists and new businesses.|찬성하는 사람들은 다리가 관광객과 새 사업을 불러올 거라고 주장했어요.
Opponents feared that it would destroy the quiet atmosphere they loved.|반대하는 사람들은 자신들이 아끼는 조용한 분위기가 사라질까 봐 걱정했어요.
To settle the issue, the council organized an open meeting.|문제를 해결하려고 의회는 공개 회의를 열었어요.
Instead of shouting, people were asked to listen before responding.|사람들에게 소리치는 대신 먼저 듣고 나서 대답해 달라고 했어요.
Eventually, they agreed on a narrow footbridge for walkers and bicycles only.|결국 걷는 사람과 자전거만 다니는 좁은 다리를 놓기로 했어요.
Neither side got everything it wanted, but both felt they had been heard.|어느 쪽도 원하는 걸 다 얻지는 못했지만 모두 자기 말을 들어 줬다고 느꼈어요.`, `
다리를 찬성한 사람들의 주장은?|관광객과 새 사업을 불러온다|조용해진다,강이 깨끗해진다,학교가 가까워진다
회의에서 사람들에게 부탁한 것은?|먼저 듣고 나서 대답하기|투표 먼저 하기,짧게 말하기,글로 내기
결국 무엇을 짓기로 했나요?|걷는 사람과 자전거만 다니는 좁은 다리|큰 차도 다리,배 선착장,다리를 짓지 않기로 했다`),
    R('52화 · An Unexpected Letter', `
One morning, Fox received a letter from a lawyer in another city.|어느 날 아침 여우는 다른 도시의 변호사에게서 편지를 받았어요.
It said that a distant relative had left him a small house by the sea.|먼 친척이 바닷가의 작은 집을 여우에게 남겼다는 내용이었어요.
Fox had never met this relative and was suspicious at first.|여우는 그 친척을 만난 적이 없어서 처음엔 의심했어요.
After checking carefully, he discovered that the letter was genuine.|꼼꼼히 확인해 보니 편지는 진짜였어요.
Inside the house, he found boxes of old photographs and diaries.|집 안에서 낡은 사진과 일기장이 든 상자들을 찾았어요.
Reading them, he learned that his relative had been a sailor who traveled the world.|그것들을 읽으며 그 친척이 세계를 누빈 선원이었다는 걸 알게 됐어요.
Fox decided to keep the house as a place to remember a family he never knew.|여우는 알지 못했던 가족을 기억하는 곳으로 그 집을 간직하기로 했어요.`, `
여우가 물려받은 것은?|바닷가의 작은 집|큰 돈,낡은 배,농장
여우가 처음에 편지를 의심한 까닭은?|그 친척을 만난 적이 없어서|글씨가 이상해서,돈을 요구해서,주소가 틀려서
여우가 알게 된 친척의 직업은?|선원|변호사,화가,선생님`),
    R('53화 · The Helper Robot', `
Last spring, the village library bought a small robot to help visitors.|지난봄 마을 도서관은 방문객을 도울 작은 로봇을 샀어요.
It could find books, answer simple questions, and even tell jokes.|로봇은 책을 찾고, 간단한 질문에 답하고, 농담까지 했어요.
At first, the children adored it, while some older residents were uneasy.|처음에 아이들은 로봇을 정말 좋아했지만, 나이 든 주민 몇은 불편해했어요.
They worried that the librarian, Owl, might lose her job.|그들은 사서인 올빼미가 일자리를 잃을까 걱정했어요.
However, the robot actually gave Owl more time for the work she enjoyed.|하지만 로봇 덕분에 올빼미는 좋아하는 일에 더 많은 시간을 쓸 수 있었어요.
She started a reading club and wrote stories for the children.|올빼미는 독서 모임을 시작하고 아이들을 위해 이야기를 썼어요.
Now most people agree that the robot is a helper, not a replacement.|이제 대부분 로봇이 대신하는 존재가 아니라 돕는 존재라고 생각해요.`, `
로봇이 할 수 있었던 일은?|책 찾기|요리하기,청소하기,운전하기
나이 든 주민들이 걱정한 것은?|사서가 일자리를 잃는 것|로봇이 고장 나는 것,책이 없어지는 것,아이들이 시끄러워지는 것
올빼미가 새로 시작한 것은?|독서 모임|로봇 수업,도서관 카페,책 판매`),
    R('54화 · Words Across the Sea', `
Mina wanted to improve her English, so she joined an online language exchange.|미나는 영어를 늘리고 싶어서 온라인 언어 교환 모임에 들어갔어요.
Her partner, Emma, lived in London and was learning Korean.|짝인 에마는 런던에 살면서 한국어를 배우고 있었어요.
They talked twice a week, half in English and half in Korean.|둘은 일주일에 두 번, 반은 영어로 반은 한국어로 이야기했어요.
At first, they were embarrassed by their mistakes.|처음에는 실수할 때마다 창피해했어요.
But they soon realized that mistakes made their conversations funnier and more memorable.|하지만 곧 실수 덕분에 대화가 더 재미있고 기억에 남는다는 걸 깨달았어요.
After a year, Emma visited Seoul, and they finally met in person.|일 년 뒤 에마가 서울에 왔고, 둘은 마침내 직접 만났어요.
Mina says she gained not only better English but also a lifelong friend.|미나는 영어 실력뿐만 아니라 평생 친구까지 얻었다고 말해요.`, `
에마가 배우던 언어는?|한국어|영어,일본어,중국어
둘이 이야기한 횟수는?|일주일에 두 번|매일,한 달에 한 번,일주일에 한 번
미나가 얻었다고 한 것은?|더 나은 영어와 평생 친구|좋은 직장,런던 여행권,상장`),
    R('55화 · Cheetah\'s Comeback', `
Just before the national championship, Cheetah injured her ankle.|전국 대회 직전에 치타는 발목을 다쳤어요.
The doctor warned that she might never run as fast again.|의사는 다시는 그만큼 빨리 달리지 못할 수도 있다고 경고했어요.
For weeks, she struggled with frustration and doubt.|몇 주 동안 치타는 좌절과 의심에 시달렸어요.
Her coach suggested setting small goals instead of thinking about winning.|코치는 이기는 것보다 작은 목표를 세워 보자고 했어요.
First she walked without pain, then she jogged, and finally she sprinted.|처음엔 아프지 않게 걷고, 그다음 가볍게 뛰고, 마침내 전력으로 달렸어요.
A year later, she returned to the track and finished second.|일 년 뒤 치타는 경기장으로 돌아와 2등을 했어요.
She said that the silver medal meant more to her than any gold she had won.|치타는 그 은메달이 그동안 딴 어떤 금메달보다 소중하다고 말했어요.`, `
치타가 다친 곳은?|발목|무릎,어깨,손목
코치가 제안한 것은?|작은 목표를 세우기|대회를 그만두기,새 신발 사기,다른 운동 하기
치타는 복귀한 대회에서 몇 등을 했나요?|2등|1등,3등,꼴찌`),
    R('56화 · The Fake Reviews', `
When a new café opened, it quickly received dozens of five-star reviews online.|새 카페가 문을 열자 인터넷에 별 다섯 개 후기가 금세 수십 개 달렸어요.
Curious, Rabbit visited, but the coffee was cold and the cake was stale.|궁금해서 토끼가 가 봤지만 커피는 식었고 케이크는 딱딱했어요.
She noticed that many reviews used exactly the same words.|토끼는 많은 후기가 똑같은 말을 쓴다는 걸 알아챘어요.
Some even described dishes that weren't on the menu.|어떤 후기는 메뉴에 없는 음식까지 칭찬했어요.
She suspected that the owner had paid people to write them.|토끼는 주인이 돈을 주고 후기를 쓰게 했다고 의심했어요.
Instead of attacking him, she wrote an honest review and suggested improvements.|토끼는 주인을 공격하는 대신 솔직한 후기를 쓰고 고칠 점을 제안했어요.
A month later, the owner thanked her, and the café is now genuinely popular.|한 달 뒤 주인이 고맙다고 했고, 그 카페는 지금 진짜로 인기가 많아요.`, `
토끼가 이상하다고 느낀 점은?|많은 후기가 똑같은 말을 썼다|후기가 너무 적었다,별점이 낮았다,사진이 없었다
토끼가 한 행동은?|솔직한 후기를 쓰고 고칠 점을 제안했다|경찰에 신고했다,가게 앞에서 항의했다,친구들에게 가지 말라고 했다
한 달 뒤 카페는 어떻게 되었나요?|진짜로 인기가 많아졌다|문을 닫았다,이사했다,이름을 바꿨다`),
    R('57화 · Starting Over at Sixty', `
After working at a bank for thirty-five years, Mr. Kim retired at sixty.|은행에서 35년을 일한 김 씨는 예순에 은퇴했어요.
Everyone expected him to relax, but he felt restless and bored.|모두 그가 쉴 거라 생각했지만 그는 마음이 들뜨고 지루했어요.
He had always dreamed of becoming a chef, so he enrolled in a cooking school.|늘 요리사가 꿈이었던 그는 요리 학교에 등록했어요.
Most of his classmates were in their twenties, which made him nervous at first.|반 친구들 대부분이 이십 대라 처음엔 긴장했어요.
Yet his patience and attention to detail impressed the teachers.|하지만 그의 인내심과 꼼꼼함이 선생님들을 감동시켰어요.
Two years later, he opened a small restaurant in the village.|2년 뒤 그는 마을에 작은 식당을 열었어요.
He often tells young customers that it's never too late to pursue a dream.|그는 젊은 손님들에게 꿈을 좇기에 늦은 때는 없다고 자주 말해요.`, `
김 씨가 은퇴 전에 일한 곳은?|은행|학교,병원,우체국
김 씨가 처음에 긴장한 까닭은?|반 친구들 대부분이 이십 대라서|요리를 못 해서,학비가 비싸서,학교가 멀어서
김 씨가 젊은 손님들에게 하는 말은?|꿈을 좇기에 늦은 때는 없다|일찍 은퇴해라,돈을 모아라,요리를 배워라`),
    R('58화 · The Time Capsule', `
Twenty years ago, the students of our village school buried a time capsule.|20년 전 마을 학교 학생들은 타임캡슐을 묻었어요.
Last month, the former classmates gathered to open it.|지난달 그때 반 친구들이 모여 그것을 열었어요.
Inside were letters they had written to their future selves.|안에는 미래의 자신에게 쓴 편지들이 들어 있었어요.
Some had predicted they would become astronauts or famous singers.|어떤 친구들은 우주비행사나 유명한 가수가 될 거라고 적었어요.
Hardly anyone had become what they imagined, but nobody seemed disappointed.|상상한 대로 된 사람은 거의 없었지만 아무도 실망한 것 같지 않았어요.
One letter simply said, "I hope you are still kind."|어떤 편지에는 그저 "네가 아직도 친절하길 바라"라고 적혀 있었어요.
Before leaving, they buried a new capsule for the next twenty years.|떠나기 전 그들은 다음 20년을 위해 새 타임캡슐을 묻었어요.`, `
타임캡슐은 언제 묻었나요?|20년 전|10년 전,5년 전,30년 전
타임캡슐 안에 있던 것은?|미래의 자신에게 쓴 편지|사진첩,장난감,동전
모임이 끝나기 전에 한 일은?|새 타임캡슐을 묻었다|학교를 청소했다,선생님을 찾아갔다,편지를 태웠다`)
  ] });
})();
