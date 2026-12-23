// 마을 이야기 읽기 열째 묶음 (말씨정원, 영어): A2·B1 이야기 8편(91~98화)과 B1·B2 이야기 8편(99~106화).
// 앞 이야기(1~90화)와 겹치지 않는 주제로 직접 썼다. 형식은 data-read.js 와 같다.
// text 한 줄: 문장|뜻 / q 한 줄: 질문|정답|오답,오답,오답
(function () {
  function R(title, text, q) { return { title: title, text: text, q: q }; }

  window.LANGS.en.units.push({ title: '읽기 · 작은 모험 이야기', level: 'RD', stages: [
    R('91화 · The Bird\'s Nest', `
One spring morning, I found a small nest in the flower pot on our balcony.|어느 봄날 아침 베란다 화분에서 작은 둥지를 발견했어요.
There were three tiny blue eggs inside it.|안에는 작고 파란 알이 세 개 있었어요.
My mother said we shouldn't touch it or the mother bird might leave.|엄마는 만지면 어미 새가 떠날지도 모르니 만지지 말라고 했어요.
So we watched quietly from behind the window every day.|그래서 우리는 날마다 창문 뒤에서 조용히 지켜봤어요.
After two weeks, the eggs hatched, and three hungry babies appeared.|2주 뒤 알이 깨어나 배고픈 새끼 세 마리가 나왔어요.
The parents flew back and forth all day, bringing them worms.|어미와 아비 새는 온종일 오가며 벌레를 날라 줬어요.
One morning, the nest was empty, and I felt both sad and proud.|어느 날 아침 둥지가 비어 있었고, 저는 슬프면서도 뿌듯했어요.`, `
둥지는 어디에 있었나요?|베란다 화분|나무 위,지붕,우편함
엄마가 둥지를 만지지 말라고 한 까닭은?|어미 새가 떠날지도 몰라서|알이 깨질까 봐,새가 물까 봐,더러워서
알은 얼마 만에 깨어났나요?|2주|하루,일주일,한 달`),
    R('92화 · The School Play', `
Our class performed a play about a brave little mouse.|우리 반은 용감한 작은 생쥐에 관한 연극을 했어요.
I wanted to be the mouse, but I was chosen to be a tree.|저는 생쥐가 되고 싶었지만 나무 역할을 맡았어요.
At first, I was disappointed because trees don't say anything.|나무는 대사가 하나도 없어서 처음엔 실망했어요.
Our teacher said every part matters, even the quiet ones.|선생님은 조용한 역할까지 모든 역할이 중요하다고 했어요.
On the night of the play, the mouse forgot her lines.|공연 날 밤 생쥐 역할 친구가 대사를 잊어버렸어요.
I whispered the words to her from behind my branches.|저는 나뭇가지 뒤에서 대사를 속삭여 줬어요.
After the show, she hugged me and called me the most helpful tree ever.|공연이 끝나자 친구는 저를 안아 주며 세상에서 제일 도움 되는 나무라고 했어요.`, `
글쓴이가 맡은 역할은?|나무|생쥐,고양이,해
글쓴이가 처음에 실망한 까닭은?|나무는 대사가 없어서|옷이 불편해서,친구와 다퉈서,무대가 작아서
공연 날 글쓴이가 한 일은?|생쥐 친구에게 대사를 속삭여 줬다|생쥐 역할을 대신했다,노래를 불렀다,무대에서 넘어졌다`),
    R('93화 · Up in a Balloon', `
For his seventieth birthday, my grandfather wanted to ride in a hot-air balloon.|할아버지는 일흔 번째 생신에 열기구를 타 보고 싶어 하셨어요.
We woke up at four in the morning and drove to a wide field.|우리는 새벽 4시에 일어나 넓은 들판으로 차를 몰고 갔어요.
The balloon slowly filled with hot air until it stood tall above us.|열기구는 뜨거운 공기로 천천히 부풀어 우리 머리 위로 높이 섰어요.
As we rose into the sky, the houses below looked like toys.|하늘로 올라가자 아래 집들이 장난감처럼 보였어요.
It was so quiet up there that we could hear dogs barking far away.|위는 아주 조용해서 멀리서 개 짖는 소리까지 들렸어요.
Grandpa held my hand and said it was a dream come true.|할아버지는 제 손을 잡고 꿈이 이루어졌다고 말씀하셨어요.
We landed gently in a farmer's field, and the farmer brought us fresh milk.|우리는 한 농부의 밭에 살며시 내렸고, 농부가 신선한 우유를 가져다줬어요.`, `
열기구를 타고 싶어 한 사람은?|할아버지|글쓴이,아빠,할머니
하늘에서 집들은 어떻게 보였나요?|장난감처럼|개미처럼,구름처럼,별처럼
열기구가 내린 곳은?|농부의 밭|강가,학교 운동장,공원`),
    R('94화 · Locked Out', `
After school, Panda reached into his bag and realized his house key was missing.|학교가 끝나고 판다는 가방에 손을 넣었다가 집 열쇠가 없다는 걸 알았어요.
His parents wouldn't be home until seven, and it was only four.|부모님은 7시나 돼야 오시는데 이제 겨우 4시였어요.
He checked his pockets, his desk, and the path to school, but found nothing.|주머니, 책상, 학교 가는 길까지 찾아봤지만 아무것도 없었어요.
Then the neighbor, Mrs. Owl, saw him sitting on the steps.|그때 이웃 올빼미 아주머니가 계단에 앉아 있는 판다를 봤어요.
She invited him in for cookies and let him do his homework at her table.|아주머니는 쿠키를 먹으라며 판다를 들이고 식탁에서 숙제를 하게 해 줬어요.
When his mother arrived, she laughed and pulled the key out of her own bag.|엄마가 도착하자 웃으며 자기 가방에서 열쇠를 꺼냈어요.
Panda had left it on the kitchen table that morning.|판다가 아침에 부엌 식탁에 두고 나왔던 거예요.`, `
부모님은 몇 시에 오시나요?|7시|4시,5시,9시
올빼미 아주머니가 해 준 일은?|쿠키를 주고 숙제를 하게 해 줬다|열쇠공을 불러 줬다,엄마에게 데려다줬다,새 열쇠를 줬다
열쇠는 어디에 있었나요?|엄마 가방 속|판다 주머니,학교 책상,길가`),
    R('95화 · My Broken Arm', `
During a soccer game, I fell badly and broke my right arm.|축구 경기 중에 크게 넘어져서 오른팔이 부러졌어요.
The doctor put it in a cast and said I would need it for six weeks.|의사 선생님은 깁스를 해 주며 6주 동안 해야 한다고 했어요.
At first, everything was difficult, even brushing my teeth.|처음엔 이 닦는 것까지 모든 게 힘들었어요.
I had to learn to write with my left hand.|왼손으로 글씨 쓰는 법을 배워야 했어요.
My handwriting looked like a little child's, and my friends teased me kindly.|제 글씨는 어린아이 글씨 같았고 친구들은 다정하게 놀렸어요.
They all signed my cast and drew funny pictures on it.|친구들은 모두 제 깁스에 이름을 쓰고 웃긴 그림을 그려 줬어요.
When the cast came off, I could write with both hands.|깁스를 풀었을 때 저는 양손으로 글씨를 쓸 수 있게 됐어요.`, `
글쓴이는 어떻게 다쳤나요?|축구 경기 중에 넘어졌다|계단에서 굴렀다,자전거를 타다 넘어졌다,나무에서 떨어졌다
깁스는 얼마 동안 해야 했나요?|6주|2주,3주,석 달
깁스를 푼 뒤 생긴 일은?|양손으로 글씨를 쓸 수 있게 됐다|축구를 그만뒀다,의사가 되고 싶어졌다,깁스를 간직했다`),
R('96화 · The Giant Pumpkin', `
Every autumn, the village holds a contest for the biggest pumpkin.|해마다 가을이면 마을에서 가장 큰 호박 대회가 열려요.
Bear had won it five years in a row, and he was very proud of it.|곰은 5년 연속 우승해서 무척 자랑스러워했어요.
This year, a shy young farmer from the next village entered for the first time.|올해는 옆 마을의 수줍음 많은 젊은 농부가 처음으로 나왔어요.
She watered her pumpkin every morning and covered it with a blanket on cold nights.|그 농부는 아침마다 호박에 물을 주고 추운 밤엔 담요를 덮어 줬어요.
On contest day, her pumpkin was ten kilograms heavier than Bear's.|대회 날 그 농부의 호박은 곰의 호박보다 10킬로그램 더 무거웠어요.
Everyone expected Bear to be upset, but he walked over and shook her hand.|모두 곰이 속상해할 거라 생각했지만, 곰은 다가가 악수를 청했어요.
"Can you tell me your secret for next year?" he asked with a smile.|"내년을 위해 비법 좀 알려 줄래요?" 곰이 웃으며 물었어요.
Now the two of them grow pumpkins side by side and share their tips.|이제 둘은 나란히 호박을 기르며 요령을 나눠요.`, `
곰은 몇 년 연속 우승했나요?|5년|2년,3년,10년
새 농부가 추운 밤에 한 일은?|호박에 담요를 덮어 줬다|호박을 집 안에 들였다,불을 피웠다,호박을 땄다
대회 뒤 곰이 한 일은?|악수를 청하고 비법을 물었다|화를 내고 떠났다,대회를 그만뒀다,호박을 팔았다`),
    R('97화 · My First Sleepover', `
Last Friday, I stayed overnight at my best friend Mia's house.|지난 금요일 단짝 미아네 집에서 하룻밤 잤어요.
It was the first time I had slept away from home.|집 밖에서 자 본 건 처음이었어요.
We made pizza, built a tent out of blankets, and told ghost stories.|피자를 만들고, 담요로 텐트를 짓고, 무서운 이야기를 했어요.
When the lights went off, I suddenly missed my own bed.|불이 꺼지자 갑자기 제 침대가 그리워졌어요.
Mia's mom noticed and brought me a cup of warm cocoa.|미아 엄마가 알아채고 따뜻한 코코아를 가져다주셨어요.
We talked quietly until we both fell asleep.|우리는 둘 다 잠들 때까지 조용히 이야기했어요.
In the morning, I couldn't wait to invite Mia to my house next time.|아침이 되자 다음엔 미아를 우리 집에 빨리 초대하고 싶었어요.`, `
글쓴이는 어디에서 잤나요?|단짝 미아네 집|할머니 댁,캠핑장,호텔
불이 꺼지자 글쓴이는 어땠나요?|자기 침대가 그리워졌다|바로 잠들었다,배가 고팠다,무서워서 울었다
미아 엄마가 가져다준 것은?|따뜻한 코코아|우유,담요,인형`),
    R('98화 · The Rescue Dog', `
Our family decided to adopt a dog from the animal shelter.|우리 가족은 동물 보호소에서 개를 입양하기로 했어요.
Most dogs barked and jumped, but one old dog sat quietly in the corner.|대부분은 짖고 뛰었지만 늙은 개 한 마리는 구석에 조용히 앉아 있었어요.
The staff said his name was Biscuit and nobody had chosen him for a year.|직원은 그 개의 이름이 비스킷이고 일 년 동안 아무도 데려가지 않았다고 했어요.
When I put my hand through the fence, he gently licked it.|제가 울타리 사이로 손을 넣자 비스킷이 살며시 핥았어요.
We knew right away that he was the one.|우리는 바로 그 개라는 걸 알았어요.
At home, he was shy for a few days and hid under the table.|집에 와서 며칠은 수줍어서 식탁 밑에 숨었어요.
Now he follows me everywhere and sleeps at the end of my bed.|이제는 저를 어디든 따라다니고 제 침대 끝에서 자요.`, `
가족이 개를 데려온 곳은?|동물 보호소|애완동물 가게,이웃집,친척 집
비스킷은 보호소에서 어떻게 있었나요?|구석에 조용히 앉아 있었다|크게 짖었다,뛰어다녔다,잠을 자고 있었다
집에 온 처음 며칠 동안 비스킷은?|식탁 밑에 숨었다|밥을 안 먹었다,밤새 짖었다,밖으로 도망쳤다`)
  ] });

  window.LANGS.en.units.push({ title: '읽기 · 세상 이야기', level: 'RD', stages: [
    R('99화 · The Four-Day Week', `
Last year, the small company where Fox works tried a four-day work week.|작년에 여우가 다니는 작은 회사는 주 4일 근무를 시도했어요.
Employees kept the same salary but had every Friday off.|직원들은 월급은 그대로 받고 금요일마다 쉬었어요.
Some managers worried that less work would get done.|일부 관리자들은 일이 덜 될까 걱정했어요.
To their surprise, productivity actually went up slightly.|뜻밖에도 생산성은 오히려 조금 올랐어요.
People had fewer meetings, focused better, and took fewer sick days.|회의가 줄고 집중이 잘됐으며 병가도 줄었어요.
Not everything was perfect: customers sometimes complained they couldn't reach anyone on Fridays.|모든 게 완벽하진 않았어요. 금요일엔 아무와도 연락이 안 된다고 손님들이 가끔 불평했어요.
The company solved this by having a small team take turns working on Fridays.|회사는 작은 팀이 금요일에 돌아가며 일하게 해서 이 문제를 풀었어요.`, `
직원들의 월급은 어떻게 됐나요?|그대로였다|줄었다,늘었다,없어졌다
생산성은 어떻게 됐나요?|오히려 조금 올랐다|크게 떨어졌다,그대로였다,알 수 없었다
손님들의 불평을 회사는 어떻게 풀었나요?|작은 팀이 금요일에 돌아가며 일하게 했다|금요일 근무를 되살렸다,자동 응답을 만들었다,손님에게 할인을 줬다`),
    R('100화 · The Night Shift', `
While most of the village sleeps, Rabbit begins her shift as a nurse.|마을 사람 대부분이 잠든 사이 토끼는 간호사로 근무를 시작해요.
From ten at night to seven in the morning, she cares for patients in the hospital.|밤 10시부터 아침 7시까지 병원에서 환자들을 돌봐요.
The hallways are quiet, but there is always something to do.|복도는 조용하지만 할 일은 늘 있어요.
She checks medicine, comforts patients who can't sleep, and handles emergencies.|약을 확인하고, 잠 못 드는 환자를 달래고, 응급 상황을 처리해요.
Working at night has made it hard for her to see her friends.|밤에 일하다 보니 친구들을 만나기 어려워졌어요.
Still, she says there is something special about the calm hours before sunrise.|그래도 해 뜨기 전 고요한 시간에는 특별한 무언가가 있다고 말해요.
Last week, an elderly patient told her, "You're the reason I'm not afraid of the night anymore."|지난주 한 할머니 환자는 "당신 덕분에 이제 밤이 무섭지 않아요."라고 말했어요.`, `
토끼의 근무 시간은?|밤 10시부터 아침 7시까지|아침 7시부터 오후 3시까지,오후 3시부터 밤 11시까지,하루 종일
밤에 일하면서 어려워진 일은?|친구들을 만나는 것|밥 먹는 것,운전하는 것,잠드는 것
할머니 환자가 한 말의 뜻은?|토끼 덕분에 밤이 무섭지 않다|병원이 너무 조용하다,빨리 집에 가고 싶다,약이 너무 쓰다`),
R('101화 · The Great Bird Count', `
Every January, scientists ask ordinary people to count the birds they see in one hour.|해마다 1월이면 과학자들은 평범한 사람들에게 한 시간 동안 본 새를 세어 달라고 부탁해요.
This year, Eagle convinced half the village to take part.|올해는 독수리가 마을 사람 절반을 설득해 참여하게 했어요.
People sat by their windows or in the park with notebooks and binoculars.|사람들은 공책과 쌍안경을 들고 창가나 공원에 앉았어요.
Some could only name sparrows and pigeons, so Eagle printed simple picture guides.|참새와 비둘기밖에 모르는 사람도 있어서 독수리는 쉬운 그림 안내서를 뽑아 줬어요.
Together, they recorded forty different kinds of birds.|사람들은 함께 마흔 가지 새를 기록했어요.
Later, the scientists reported that a rare owl had returned to the area after twenty years.|나중에 과학자들은 희귀한 올빼미가 이십 년 만에 이 지역에 돌아왔다고 알렸어요.
Now many villagers keep a bird notebook all year round, not just in January.|이제 많은 마을 사람이 1월만이 아니라 일 년 내내 새 공책을 써요.`, `
과학자들이 부탁한 일은?|한 시간 동안 본 새 세기|새 먹이 주기,새집 만들기,새 사진 찍기
독수리가 뽑아 준 것은?|쉬운 그림 안내서|지도,참가 신청서,새 달력
과학자들이 알린 소식은?|희귀한 올빼미가 이십 년 만에 돌아왔다|새가 크게 줄었다,처음 보는 새가 발견됐다,공원이 넓어졌다`),
    R('102화 · The Suspicious Call', `
One afternoon, Bear's phone rang, and a man said he was calling from the bank.|어느 날 오후 곰에게 전화가 왔고, 한 남자가 은행에서 전화했다고 말했어요.
He said someone was trying to steal money from Bear's account.|그는 누군가 곰의 계좌에서 돈을 빼 가려 한다고 했어요.
To protect it, Bear needed to move all his money to a "safe account" right away.|돈을 지키려면 곧바로 모든 돈을 "안전한 계좌"로 옮겨야 한다고 했어요.
The man sounded professional, but Bear felt pressured and uneasy.|남자는 전문가처럼 말했지만 곰은 압박감을 느끼고 불안했어요.
He remembered his daughter's advice: real banks never ask you to move money over the phone.|곰은 딸의 조언을 떠올렸어요. 진짜 은행은 전화로 돈을 옮기라고 하지 않는다고요.
He hung up and called the number on the back of his bank card instead.|곰은 전화를 끊고 대신 은행 카드 뒷면에 있는 번호로 전화했어요.
The bank confirmed it had been a scam, and his account was perfectly safe.|은행은 그게 사기였고 곰의 계좌는 아무 문제 없다고 확인해 줬어요.`, `
남자는 어디에서 전화했다고 했나요?|은행|경찰서,병원,우체국
곰이 떠올린 딸의 조언은?|진짜 은행은 전화로 돈을 옮기라고 하지 않는다|모르는 번호는 받지 마라,돈은 집에 두어라,비밀번호를 자주 바꿔라
곰이 전화를 끊고 한 일은?|은행 카드 뒷면의 번호로 전화했다|돈을 옮겼다,딸 집에 갔다,경찰서에 갔다`),
    R('103화 · The Last Chapter of a Bookshop', `
For forty years, Mr. Lee's tiny bookshop stood on the corner of Market Street.|사십 년 동안 이 씨의 작은 책방은 시장 거리 모퉁이에 있었어요.
Generations of children had bought their first comic books there.|여러 세대의 아이들이 그곳에서 처음 만화책을 샀어요.
But as more people bought books online, his sales slowly fell.|하지만 사람들이 인터넷으로 책을 더 많이 사면서 매출이 서서히 줄었어요.
When he announced he would close, the neighborhood was heartbroken.|그가 문을 닫겠다고 하자 동네 사람들은 몹시 마음 아파했어요.
A group of former customers came up with a plan to keep the shop open together.|옛 손님 몇 명이 함께 책방을 이어 가자는 계획을 세웠어요.
They formed a cooperative, shared the costs, and took turns working at the counter.|협동조합을 만들어 비용을 나누고 번갈아 계산대를 지켰어요.
Mr. Lee still comes in every morning to recommend books to anyone who asks.|이 씨는 지금도 아침마다 나와서 묻는 사람에게 책을 추천해 줘요.`, `
책방의 매출이 줄어든 까닭은?|사람들이 인터넷으로 책을 사서|가게 월세가 올라서,책값이 비싸서,손님이 이사해서
옛 손님들이 만든 것은?|협동조합|새 책방,누리집,독서 모임
이 씨가 지금 아침마다 하는 일은?|책을 추천해 준다|계산대를 지킨다,책을 배달한다,가게를 청소한다`),
    R('104화 · The Apprentice', `
After finishing high school, Sea Lion decided not to go to university.|고등학교를 마친 뒤 바다사자는 대학에 가지 않기로 했어요.
Instead, he became an apprentice to an old carpenter in the village.|대신 마을의 나이 든 목수 밑에서 견습생이 됐어요.
His friends thought he was making a mistake, and he sometimes wondered too.|친구들은 그가 실수하는 거라고 생각했고, 그도 가끔은 그렇게 생각했어요.
The first months were hard: he mostly swept floors and sanded wood.|처음 몇 달은 힘들었어요. 주로 바닥을 쓸고 나무를 사포로 문질렀어요.
Slowly, the carpenter taught him to measure, cut, and join pieces without nails.|목수는 천천히 재고, 자르고, 못 없이 나무를 잇는 법을 가르쳐 줬어요.
Three years later, Sea Lion built his first table entirely on his own.|3년 뒤 바다사자는 처음으로 혼자 힘으로 탁자를 만들었어요.
Today, people order furniture from him, and he is proud of the path he chose.|지금은 사람들이 그에게 가구를 주문하고, 그는 자기가 고른 길을 자랑스러워해요.`, `
바다사자가 고등학교 뒤에 한 선택은?|목수의 견습생이 됐다|대학에 갔다,외국으로 떠났다,가게를 열었다
처음 몇 달 동안 주로 한 일은?|바닥을 쓸고 나무를 문질렀다|탁자를 만들었다,가구를 팔았다,손님을 맞았다
3년 뒤 바다사자가 혼자 만든 것은?|탁자|의자,배,집`),
    R('105화 · The Pacer', `
In every marathon, some runners carry balloons showing a finishing time.|마라톤마다 완주 시간이 적힌 풍선을 단 주자들이 있어요.
They are called pacers, and their job is to run at a steady speed.|그들을 페이스메이커라고 하는데, 일정한 속도로 달리는 게 일이에요.
Cheetah could run much faster, but this year she volunteered as the four-hour pacer.|치타는 훨씬 빨리 달릴 수 있지만 올해는 4시간 페이스메이커로 자원했어요.
For the whole race, she encouraged the runners around her and kept them on time.|경기 내내 주변 주자들을 격려하며 시간을 맞춰 줬어요.
Near the end, a tired man wanted to stop, so she ran beside him and talked to him.|끝 무렵 지친 남자가 멈추려 하자 치타는 옆에서 달리며 말을 걸었어요.
They crossed the finish line together at three hours and fifty-nine minutes.|둘은 3시간 59분에 함께 결승선을 넘었어요.
Cheetah says helping others reach their goal felt better than any medal she has won.|치타는 다른 사람이 목표를 이루도록 돕는 게 어떤 메달보다 기뻤다고 말해요.`, `
페이스메이커가 하는 일은?|일정한 속도로 달린다|가장 빨리 달린다,물을 나눠 준다,길을 안내한다
치타가 맡은 완주 시간은?|4시간|3시간,3시간 30분,5시간
치타와 남자의 기록은?|3시간 59분|4시간 1분,3시간 30분,4시간 30분`),
    R('106화 · A Year Without New Clothes', `
Last January, Fox made an unusual promise: he wouldn't buy any new clothes for a year.|지난 1월 여우는 특이한 약속을 했어요. 일 년 동안 새 옷을 하나도 사지 않겠다고요.
He had realized his closet was full of things he had worn only once or twice.|옷장이 한두 번밖에 안 입은 옷으로 가득하다는 걸 깨달았거든요.
At first, he missed the excitement of shopping.|처음엔 쇼핑하는 설렘이 그리웠어요.
He learned to repair holes, swap clothes with friends, and mix old pieces in new ways.|구멍 난 데를 꿰매고, 친구들과 옷을 바꿔 입고, 옛 옷을 새롭게 맞춰 입는 법을 배웠어요.
By the end of the year, he had saved a surprising amount of money.|한 해가 끝날 무렵 그는 놀랄 만큼 많은 돈을 모았어요.
More importantly, he had stopped buying things just because they were on sale.|더 중요한 건 할인한다는 이유만으로 물건을 사지 않게 됐다는 거예요.
He says he still enjoys clothes, but now he chooses them much more carefully.|여우는 지금도 옷을 좋아하지만 이제는 훨씬 신중하게 고른다고 말해요.`, `
여우가 한 약속은?|일 년 동안 새 옷을 사지 않기|매일 운동하기,옷을 모두 버리기,옷 가게를 열기
여우가 배운 것이 아닌 것은?|옷을 직접 만드는 법|구멍 꿰매기,친구와 옷 바꾸기,옛 옷을 새롭게 맞춰 입기
여우에게 생긴 더 중요한 변화는?|할인한다는 이유만으로 사지 않게 됐다|옷을 싫어하게 됐다,옷장을 버렸다,패션을 공부했다`)
  ] });
})();
