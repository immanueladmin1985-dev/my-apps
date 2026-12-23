// 마을 이야기 읽기 여덟째 묶음 (말씨정원, 영어): A2·B1 이야기 8편(59~66화)과 B1·B2 이야기 8편(67~74화).
// 앞 이야기(1~58화)와 겹치지 않는 주제로 직접 썼다. 형식은 data-read.js 와 같다.
// text 한 줄: 문장|뜻 / q 한 줄: 질문|정답|오답,오답,오답
(function () {
  function R(title, text, q) { return { title: title, text: text, q: q }; }

  window.LANGS.en.units.push({ title: '읽기 · 동네 이야기', level: 'RD', stages: [
    R('59화 · The Kite Contest', `
Every spring, the village holds a kite contest on the hill.|해마다 봄이면 마을은 언덕에서 연날리기 대회를 열어요.
This year, Duck made her own kite out of paper and bamboo.|올해 오리는 종이와 대나무로 직접 연을 만들었어요.
It was small and plain, but it was very light.|작고 수수했지만 아주 가벼웠어요.
The other kites were big and colorful, and they cost a lot of money.|다른 연들은 크고 화려했고 값도 비쌌어요.
When the wind got stronger, many big kites crashed.|바람이 세지자 큰 연들이 많이 떨어졌어요.
Duck's little kite kept flying higher and higher.|오리의 작은 연은 점점 더 높이 날았어요.
She won first prize, and now everyone wants to learn how to make one.|오리는 1등을 했고, 이제 모두 연 만드는 법을 배우고 싶어 해요.`, `
오리는 연을 무엇으로 만들었나요?|종이와 대나무|천과 나무,비닐과 철사,가죽과 끈
오리의 연은 어땠나요?|작고 아주 가벼웠다|크고 화려했다,무겁고 튼튼했다,비쌌다
지금 모두가 배우고 싶어 하는 것은?|연 만드는 법|연 날리는 법,그림 그리는 법,바람 읽는 법`),
    R('60화 · Moving Day', `
Last Saturday, my family moved to a new apartment.|지난 토요일 우리 가족은 새 아파트로 이사했어요.
We packed everything into boxes the night before.|전날 밤에 모든 걸 상자에 쌌어요.
In the morning, two friends came with a big truck to help.|아침에 친구 두 명이 큰 트럭을 몰고 도와주러 왔어요.
Carrying the sofa up the stairs was the hardest part.|소파를 계단으로 옮기는 게 가장 힘들었어요.
By evening, the new place was full of boxes, and we were exhausted.|저녁이 되자 새집은 상자로 가득했고 우리는 녹초가 됐어요.
We ordered pizza and ate it on the floor because the table was still packed.|탁자가 아직 상자 안에 있어서 바닥에 앉아 피자를 시켜 먹었어요.
It was messy, but it already felt like home.|어수선했지만 벌써 우리 집 같았어요.`, `
친구들은 무엇을 가지고 왔나요?|큰 트럭|상자,음식,새 소파
가장 힘들었던 일은?|소파를 계단으로 옮기기|상자 싸기,청소하기,짐 풀기
저녁은 어떻게 먹었나요?|바닥에 앉아 피자를 먹었다|식당에 갔다,요리를 했다,친구 집에서 먹었다`),
    R('61화 · The Wrong Umbrella', `
On a rainy morning, Fox took a black umbrella from the stand at the café.|비 오는 아침 여우는 카페 우산꽂이에서 검은 우산을 가져갔어요.
When he opened it outside, he saw that it was covered in pink hearts.|밖에서 펼치자 우산에 분홍 하트가 가득했어요.
It wasn't his umbrella at all!|여우 우산이 전혀 아니었어요!
He hurried back to the café to return it.|여우는 우산을 돌려주려고 서둘러 카페로 돌아갔어요.
There, a little girl was crying because she couldn't find her umbrella.|거기서 한 여자아이가 우산을 못 찾아서 울고 있었어요.
Fox gave it back and apologized, and she smiled through her tears.|여우가 우산을 돌려주며 사과하자 아이는 눈물을 글썽이며 웃었어요.
Then he noticed his own umbrella was still in the stand.|그제야 여우는 자기 우산이 아직 우산꽂이에 있는 걸 봤어요.`, `
여우가 펼친 우산에는 무엇이 있었나요?|분홍 하트|노란 별,파란 줄무늬,초록 나뭇잎
카페에서 울고 있던 것은?|여자아이|할머니,강아지,직원
여우의 우산은 어디에 있었나요?|아직 우산꽂이에|집에,버스 안에,잃어버렸다`),
    R('62화 · Never Too Old to Swim', `
Bear had always been afraid of deep water.|곰은 늘 깊은 물을 무서워했어요.
At the age of fifty, he finally decided to take swimming lessons.|쉰 살에 곰은 마침내 수영을 배우기로 했어요.
His classmates were all children, and some of them laughed at first.|반 친구들은 모두 아이들이었고, 처음엔 몇몇이 웃었어요.
But Bear came to every class and never gave up.|하지만 곰은 수업마다 빠지지 않았고 포기하지 않았어요.
Soon the children started cheering for him.|곧 아이들은 곰을 응원하기 시작했어요.
After three months, he swam across the pool for the first time.|석 달 뒤 곰은 처음으로 수영장을 끝까지 헤엄쳐 건넜어요.
The children clapped louder than anyone.|아이들이 누구보다 크게 손뼉을 쳤어요.`, `
곰이 수영을 배우기 시작한 나이는?|쉰 살|서른 살,마흔 살,예순 살
곰의 반 친구들은?|모두 아이들|모두 어른들,곰의 가족,같은 회사 사람들
석 달 뒤 곰이 해낸 일은?|수영장을 끝까지 헤엄쳐 건넜다|대회에서 이겼다,선생님이 됐다,바다에서 수영했다`),
    R('63화 · Grandma\'s First Video Call', `
My grandmother lives far away, and she has never used a smartphone.|할머니는 멀리 사시는데 스마트폰을 써 본 적이 없어요.
For her birthday, my parents gave her a new phone.|생신 선물로 부모님이 새 휴대폰을 드렸어요.
I visited her and taught her how to make a video call.|저는 할머니 댁에 가서 영상 통화하는 법을 알려 드렸어요.
At first, she kept pressing the wrong buttons and laughing.|처음엔 엉뚱한 버튼을 계속 누르시며 웃으셨어요.
I wrote the steps on a card in big letters.|저는 순서를 카드에 큰 글씨로 적어 드렸어요.
The next day, my phone rang. It was Grandma, waving at the screen.|다음 날 제 휴대폰이 울렸어요. 화면 속 할머니가 손을 흔들고 계셨어요.
Now she calls us every Sunday to show us her garden.|이제 할머니는 일요일마다 전화해서 텃밭을 보여 주세요.`, `
휴대폰은 누가 드렸나요?|부모님|글쓴이,할아버지,이웃
글쓴이가 할머니를 도우려고 한 일은?|순서를 카드에 큰 글씨로 적었다|휴대폰을 바꿔 드렸다,매일 찾아갔다,설명서를 읽어 드렸다
할머니는 일요일마다 무엇을 보여 주나요?|텃밭|새 옷,강아지,요리`),
    R('64화 · A Day on the Farm', `
Our class visited a dairy farm outside the village.|우리 반은 마을 밖에 있는 젖소 농장에 갔어요.
The farmer showed us how cows are milked every morning.|농부는 아침마다 소젖을 어떻게 짜는지 보여 줬어요.
We also fed the goats and collected eggs from the chickens.|염소에게 먹이도 주고 닭이 낳은 달걀도 모았어요.
One goat ate my friend's paper map!|염소 한 마리가 제 친구의 종이 지도를 먹어 버렸어요!
At lunchtime, we tried fresh milk and cheese made on the farm.|점심때 농장에서 만든 신선한 우유와 치즈를 먹어 봤어요.
I never knew how much work goes into a glass of milk.|우유 한 잔에 얼마나 많은 일이 들어가는지 몰랐어요.
Now I never leave any milk in my cup.|이제 저는 컵에 우유를 남기지 않아요.`, `
반 친구들이 간 곳은?|젖소 농장|과수원,동물원,치즈 공장
염소가 먹어 버린 것은?|종이 지도|도시락,모자,연필
글쓴이가 깨달은 것은?|우유 한 잔에 많은 일이 들어간다는 것|염소가 위험하다는 것,농장이 멀다는 것,치즈가 비싸다는 것`),
    R('65화 · The Big Exam', `
Rabbit had an important English exam on Monday.|토끼는 월요일에 중요한 영어 시험이 있었어요.
She studied hard all week, but on Sunday night she couldn't sleep.|일주일 내내 열심히 공부했지만 일요일 밤엔 잠을 이룰 수 없었어요.
Her heart was beating fast, and she kept thinking about failing.|가슴이 두근거렸고 떨어질 생각만 계속 났어요.
Her mother made her a cup of warm milk and sat with her.|어머니가 따뜻한 우유를 한 잔 타 주고 곁에 앉아 있었어요.
"You've prepared well," she said. "Just do your best."|"준비 잘했잖아. 그냥 최선을 다하렴."이라고 말했어요.
In the exam room, Rabbit took a deep breath and read each question slowly.|시험장에서 토끼는 숨을 깊이 쉬고 문제를 하나씩 천천히 읽었어요.
Two weeks later, she found out she had passed with a high score.|2주 뒤 토끼는 높은 점수로 합격했다는 걸 알았어요.`, `
토끼의 시험은 무슨 과목이었나요?|영어|수학,과학,음악
어머니가 해 준 것은?|따뜻한 우유를 타 주고 곁에 있었다|문제를 대신 풀어 줬다,학원에 보냈다,시험을 미뤘다
시험 결과는?|높은 점수로 합격했다|떨어졌다,다시 봐야 한다,아직 모른다`),
    R('66화 · The Charity Run', `
Last month, our village organized a five-kilometer charity run.|지난달 우리 마을은 5킬로미터 자선 달리기를 열었어요.
The money was for the children's hospital in the city.|모은 돈은 도시의 어린이 병원을 위한 것이었어요.
More than two hundred people joined, young and old.|어린이부터 어르신까지 이백 명이 넘게 참가했어요.
Some ran fast, some walked, and some even wore funny costumes.|어떤 사람은 빨리 뛰고, 어떤 사람은 걷고, 재미있는 옷을 입은 사람도 있었어요.
Panda ran the whole way dressed as a giant carrot.|판다는 커다란 당근 옷을 입고 끝까지 달렸어요.
Together, we raised over three thousand dollars.|우리는 함께 삼천 달러 넘게 모았어요.
The hospital sent us a thank-you letter drawn by the children.|병원은 아이들이 그린 감사 편지를 보내 줬어요.`, `
모은 돈은 어디에 쓰였나요?|어린이 병원|학교 도서관,마을 공원,동물 보호소
판다는 무슨 옷을 입었나요?|커다란 당근 옷|곰 옷,슈퍼히어로 옷,우비
병원이 보내 준 것은?|아이들이 그린 감사 편지|메달,사진첩,초대장`)
  ] });

  window.LANGS.en.units.push({ title: '읽기 · 마을 사람들 이야기', level: 'RD', stages: [
    R('67화 · The Volunteer Firefighters', `
Our village is too small to have a full-time fire department.|우리 마을은 너무 작아서 상근 소방서가 없어요.
Instead, a group of volunteers trains every Thursday evening.|대신 자원봉사자 무리가 목요일 저녁마다 훈련을 해요.
They include a teacher, a baker, and even a retired dentist.|그중엔 선생님, 빵집 주인, 은퇴한 치과 의사까지 있어요.
Last winter, a fire broke out in an old barn at midnight.|지난겨울 한밤중에 낡은 헛간에서 불이 났어요.
Within ten minutes, the volunteers had arrived with the fire truck.|10분도 안 돼 자원봉사자들이 소방차를 몰고 도착했어요.
Thanks to their quick response, the fire didn't spread to the nearby houses.|빠르게 대응한 덕분에 불은 근처 집들로 번지지 않았어요.
Since then, more young people have signed up to join them.|그 뒤로 더 많은 젊은이가 함께하겠다고 신청했어요.`, `
자원봉사자들은 언제 훈련하나요?|목요일 저녁마다|매일 아침,주말마다,한 달에 한 번
자원봉사자로 나오지 않은 사람은?|경찰관|선생님,빵집 주인,은퇴한 치과 의사
그 뒤로 생긴 변화는?|더 많은 젊은이가 신청했다|소방서가 생겼다,헛간을 새로 지었다,훈련을 그만뒀다`),
    R('68화 · The Missing Painting', `
One morning, the most famous painting in the village gallery had disappeared.|어느 날 아침 마을 미술관에서 가장 유명한 그림이 사라졌어요.
The doors were locked, and nothing else had been touched.|문은 잠겨 있었고 다른 것은 아무것도 손대지 않았어요.
Detective Owl noticed tiny drops of paint on the floor near the storage room.|올빼미 탐정은 창고 근처 바닥에서 작은 물감 방울을 발견했어요.
Inside, she found the painting leaning against the wall.|안에서 벽에 기대 놓인 그림을 찾았어요.
It turned out the gallery manager had moved it to repair a small crack.|알고 보니 미술관 관리자가 작은 금을 고치려고 그림을 옮겨 둔 거였어요.
He had forgotten to tell anyone before going on vacation.|그는 휴가를 떠나기 전에 아무에게도 말하는 걸 잊었어요.
Now the gallery keeps a notebook where staff write down every change.|이제 미술관은 직원들이 바뀌는 모든 일을 적는 공책을 둬요.`, `
올빼미 탐정이 찾은 단서는?|바닥의 작은 물감 방울|발자국,깨진 유리,장갑
그림은 왜 사라졌나요?|관리자가 고치려고 옮겨 두었다|도둑이 훔쳤다,팔렸다,다른 미술관에 빌려줬다
미술관이 새로 둔 것은?|바뀌는 일을 적는 공책|감시 카메라,경비원,새 자물쇠`),
    R('69화 · An Eagle Afraid of Heights', `
Everyone assumed that Eagle loved flying high above the mountains.|모두 독수리가 산 위를 높이 나는 걸 좋아할 거라고 생각했어요.
In fact, she had secretly been afraid of heights since she was young.|사실 독수리는 어릴 때부터 몰래 높은 곳을 무서워했어요.
She always flew close to the ground and made excuses when friends invited her higher.|늘 땅 가까이 날았고, 친구들이 더 높이 가자고 하면 핑계를 댔어요.
One day, she finally admitted her fear to her best friend, Duck.|어느 날 독수리는 마침내 가장 친한 친구 오리에게 두려움을 털어놓았어요.
Duck didn't laugh. Instead, she suggested flying a little higher each day.|오리는 웃지 않았어요. 대신 날마다 조금씩 더 높이 날아 보자고 했어요.
Week by week, Eagle's confidence grew.|주가 지날수록 독수리의 자신감은 자랐어요.
Last month, she flew over the highest peak, and Duck was waiting there with a cake.|지난달 독수리는 가장 높은 봉우리 위를 날았고, 오리가 케이크를 들고 기다리고 있었어요.`, `
독수리가 몰래 무서워한 것은?|높은 곳|물,어둠,큰 소리
오리가 제안한 방법은?|날마다 조금씩 더 높이 날기|의사에게 가기,비행기 타기,날지 않기
독수리가 가장 높은 봉우리 위를 날았을 때 오리는?|케이크를 들고 기다렸다|같이 날았다,사진을 찍었다,집에 있었다`),
    R('70화 · The Village Radio', `
Sea Lion had always loved talking, so he started a small radio show.|바다사자는 늘 말하는 걸 좋아해서 작은 라디오 방송을 시작했어요.
Every Saturday morning, he played music and shared village news.|토요일 아침마다 음악을 틀고 마을 소식을 전했어요.
At first, only his mother listened.|처음엔 어머니만 들었어요.
Then he began inviting neighbors to tell their own stories on air.|그러다 이웃들을 불러 방송에서 자기 이야기를 하게 했어요.
A farmer explained how to grow pumpkins, and a child read a poem she had written.|농부는 호박 기르는 법을 설명했고, 한 아이는 자기가 쓴 시를 읽었어요.
Soon, people were gathering in the café to listen together.|곧 사람들이 함께 들으려고 카페에 모이기 시작했어요.
Sea Lion says the best part is hearing voices he had never heard before.|바다사자는 처음 듣는 목소리를 듣는 게 가장 좋다고 말해요.`, `
바다사자의 방송은 언제 하나요?|토요일 아침마다|매일 밤,일요일 저녁,평일 점심
처음에 방송을 들은 사람은?|어머니만|온 마을,친구들,아이들
농부가 방송에서 설명한 것은?|호박 기르는 법|소 기르는 법,날씨 보는 법,빵 굽는 법`),
    R('71화 · Two Sides of a Story', `
Fox and Rabbit had been best friends for years, until one small misunderstanding.|여우와 토끼는 여러 해 동안 단짝이었는데, 작은 오해 하나가 생겼어요.
Rabbit saw Fox having lunch with someone she didn't like and felt betrayed.|토끼는 여우가 자기가 싫어하는 사람과 점심 먹는 걸 보고 배신감을 느꼈어요.
She stopped answering his messages without explaining why.|토끼는 이유도 말하지 않고 여우의 메시지에 답하지 않았어요.
Fox was confused and hurt, but he didn't want to give up on their friendship.|여우는 당황스럽고 마음이 아팠지만 우정을 포기하고 싶지 않았어요.
He finally knocked on her door and asked what had gone wrong.|마침내 토끼 집 문을 두드리고 무엇이 잘못됐는지 물었어요.
It turned out the lunch had been a job interview, not a friendly meeting.|알고 보니 그 점심은 친구 모임이 아니라 면접이었어요.
They both laughed, and Rabbit promised to ask questions before jumping to conclusions.|둘은 함께 웃었고, 토끼는 섣불리 단정하기 전에 먼저 묻겠다고 약속했어요.`, `
토끼가 화가 난 까닭은?|여우가 싫어하는 사람과 점심 먹는 걸 봐서|여우가 약속을 잊어서,여우가 돈을 안 갚아서,여우가 이사를 가서
여우가 한 일은?|토끼 집에 찾아가 무엇이 잘못됐는지 물었다|편지를 썼다,다른 친구에게 부탁했다,기다리기만 했다
그 점심은 사실 무엇이었나요?|면접|생일 파티,가족 모임,데이트`),
    R('72화 · The Map in the Attic', `
While cleaning the attic, Panda found a yellowed map in an old wooden box.|다락방을 치우다가 판다는 낡은 나무 상자에서 누렇게 바랜 지도를 찾았어요.
It showed the village as it was a hundred years ago, with an X marked near the river.|지도에는 백 년 전 마을 모습과 강가 근처의 X 표시가 그려져 있었어요.
Excited, he and his friends spent the weekend searching along the riverbank.|들뜬 판다와 친구들은 주말 내내 강둑을 따라 찾아다녔어요.
They didn't find gold, but they discovered the ruins of an old stone mill.|금은 못 찾았지만 오래된 돌 방앗간 터를 발견했어요.
Local historians were thrilled, as the mill had been mentioned in old records.|그 방앗간은 옛 기록에 나와 있던 곳이라 지역 역사가들이 무척 기뻐했어요.
The site is now being restored and will open to visitors next spring.|그곳은 지금 복원 중이고 내년 봄에 방문객에게 문을 열 거예요.
Panda says it's the best treasure he could have imagined.|판다는 상상할 수 있는 가장 좋은 보물이라고 말해요.`, `
지도는 어디에서 찾았나요?|다락방의 낡은 나무 상자|도서관,지하실 서랍,강가
판다와 친구들이 발견한 것은?|오래된 돌 방앗간 터|금화,낡은 배,동굴
그곳은 앞으로 어떻게 되나요?|복원해서 내년 봄에 문을 연다|팔릴 것이다,다시 묻을 것이다,그대로 둔다`),
    R('73화 · Working from Home', `
When Duck's company allowed her to work from home, she was delighted at first.|오리의 회사가 재택근무를 허락하자 처음에 오리는 무척 기뻤어요.
No more crowded buses, and she could work in her pajamas.|더 이상 붐비는 버스를 타지 않아도 되고 잠옷을 입고 일할 수도 있었어요.
But after a few weeks, she felt lonely and found it hard to concentrate.|하지만 몇 주가 지나자 외롭고 집중하기 어려웠어요.
The line between work and rest had started to disappear.|일과 쉼 사이의 경계가 사라지기 시작했어요.
So she set clear rules: start at nine, take a walk at lunch, and stop at six.|그래서 9시에 시작하고, 점심엔 산책하고, 6시에 멈춘다는 분명한 규칙을 세웠어요.
She also joined a weekly coffee meeting with other remote workers.|또 재택근무를 하는 다른 사람들과 매주 커피 모임에 나갔어요.
Now she enjoys the freedom without losing her balance.|이제 오리는 균형을 잃지 않으면서 자유를 즐겨요.`, `
재택근무를 하며 오리가 겪은 어려움은?|외롭고 집중하기 어려웠다|컴퓨터가 고장 났다,월급이 줄었다,이웃이 시끄러웠다
오리가 세운 규칙이 아닌 것은?|밤늦게까지 일하기|9시에 시작하기,점심에 산책하기,6시에 멈추기
오리가 새로 나간 모임은?|재택근무하는 사람들의 커피 모임|요가 모임,독서 모임,요리 모임`),
    R('74화 · Words in Our Hands', `
When a deaf family moved into the village, Duck wanted to welcome them properly.|청각장애인 가족이 마을로 이사 오자 오리는 제대로 환영하고 싶었어요.
She realized she had no idea how to communicate with them.|하지만 그들과 어떻게 대화해야 할지 전혀 몰랐어요.
So she signed up for a sign language class at the community center.|그래서 주민 센터의 수어 수업에 등록했어요.
At first, her hands felt clumsy, and she mixed up many signs.|처음엔 손이 서툴렀고 많은 수어를 헷갈렸어요.
The family's daughter patiently corrected her and taught her new words.|그 집 딸이 참을성 있게 고쳐 주고 새 낱말을 가르쳐 줬어요.
Before long, several neighbors joined the class too.|머지않아 여러 이웃도 수업에 함께했어요.
Now the village café has a sign that says, "We sign here."|이제 마을 카페에는 "여기서는 수어로 이야기해요"라는 안내판이 걸려 있어요.`, `
오리가 등록한 수업은?|수어 수업|영어 수업,요리 수업,그림 수업
오리에게 새 낱말을 가르쳐 준 사람은?|그 집 딸|선생님만,오리의 엄마,카페 주인
마을 카페에 걸린 안내판의 뜻은?|여기서는 수어로 이야기해요|새로 문을 열었어요,오늘은 쉬어요,조용히 해 주세요`)
  ] });
})();
