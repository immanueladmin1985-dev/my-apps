// 마을 이야기 읽기 아홉째 묶음 (말씨정원, 영어): A2·B1 이야기 8편(75~82화)과 B1·B2 이야기 8편(83~90화).
// 앞 이야기(1~74화)와 겹치지 않는 주제로 직접 썼다. 형식은 data-read.js 와 같다.
// text 한 줄: 문장|뜻 / q 한 줄: 질문|정답|오답,오답,오답
(function () {
  function R(title, text, q) { return { title: title, text: text, q: q }; }

  window.LANGS.en.units.push({ title: '읽기 · 하루하루 이야기', level: 'RD', stages: [
    R('75화 · The Power Outage', `
On Friday evening, all the lights in the village suddenly went out.|금요일 저녁 마을의 불이 갑자기 모두 꺼졌어요.
There was no TV, no internet, and the fridge was silent.|텔레비전도 인터넷도 안 되고 냉장고도 조용해졌어요.
My little brother was scared of the dark, so we lit some candles.|어두운 걸 무서워하는 남동생 때문에 우리는 초를 몇 개 켰어요.
Dad took out an old board game from the closet.|아빠는 벽장에서 오래된 보드게임을 꺼냈어요.
We played for hours and laughed more than we had in weeks.|우리는 몇 시간이나 놀았고 몇 주 만에 가장 많이 웃었어요.
When the power came back at ten, nobody wanted to stop.|10시에 전기가 다시 들어왔을 때 아무도 그만하고 싶어 하지 않았어요.
Now we have a game night every Friday, with the lights on.|이제 우리는 금요일마다 불을 켜고 게임하는 밤을 보내요.`, `
남동생을 위해 가족이 한 일은?|초를 몇 개 켰다|손전등을 샀다,이웃집에 갔다,노래를 불렀다
아빠가 벽장에서 꺼낸 것은?|오래된 보드게임|낡은 라디오,담요,사진첩
전기가 돌아온 시각은?|10시|8시,9시,자정`),
    R('76화 · First Day at Work', `
Today was Fox's first day at his new job in a design office.|오늘은 여우가 디자인 사무실에 새로 출근한 첫날이었어요.
He woke up very early and checked his clothes three times.|여우는 아주 일찍 일어나 옷을 세 번이나 확인했어요.
When he arrived, his manager gave him a short tour of the office.|도착하자 팀장이 사무실을 짧게 구경시켜 줬어요.
Everyone was friendly, but he forgot most of their names right away.|모두 친절했지만 여우는 이름을 대부분 금방 잊어버렸어요.
At lunch, a coworker named Dolphin invited him to eat with the team.|점심때 돌고래라는 동료가 팀과 같이 먹자고 불렀어요.
She told him that she had forgotten everyone's names on her first day, too.|돌고래는 자기도 첫날 모두의 이름을 잊었다고 말해 줬어요.
Fox went home tired but happy, already looking forward to tomorrow.|여우는 지쳤지만 행복하게 집에 갔고, 벌써 내일이 기다려졌어요.`, `
여우의 새 직장은?|디자인 사무실|빵집,병원,학교
여우가 금방 잊어버린 것은?|동료들의 이름|사무실 주소,점심 시간,비밀번호
돌고래가 여우에게 해 준 말은?|자기도 첫날 이름을 잊었다는 것|일찍 퇴근하라는 것,옷이 멋지다는 것,내일 쉬어도 된다는 것`),
    R('77화 · The Beekeeper', `
Turtle Grandpa has kept bees in his garden for over forty years.|거북이 할아버지는 사십 년 넘게 정원에서 벌을 길렀어요.
Last summer, he let me help him for the first time.|지난여름 할아버지가 처음으로 저를 도와주게 해 주셨어요.
I wore a white suit, a hat with a net, and thick gloves.|저는 하얀 옷에 그물 달린 모자를 쓰고 두꺼운 장갑을 꼈어요.
He moved slowly and calmly, and the bees didn't seem to mind.|할아버지가 천천히 차분하게 움직이자 벌들은 신경 쓰지 않는 것 같았어요.
"Bees can feel it when you're nervous," he explained.|"사람이 긴장하면 벌들이 알아챈단다." 할아버지가 설명해 주셨어요.
Together, we collected a whole jar of golden honey.|우리는 함께 황금빛 꿀을 한 병 가득 모았어요.
It was the sweetest honey I have ever tasted.|제가 먹어 본 꿀 중에 가장 달았어요.`, `
할아버지는 벌을 얼마나 오래 길렀나요?|사십 년 넘게|십 년,이십 년,오 년
할아버지가 벌에 대해 설명한 것은?|사람이 긴장하면 벌이 알아챈다|벌은 밤에만 일한다,벌은 꽃을 싫어한다,벌은 비를 좋아한다
둘이 함께 모은 것은?|꿀 한 병|꽃 한 다발,달걀 한 바구니,사과 한 상자`),
    R('78화 · Noise from Upstairs', `
Every night at eleven, I heard loud footsteps from the apartment upstairs.|매일 밤 11시면 위층 집에서 쿵쿵 발소리가 크게 들렸어요.
For weeks, I couldn't sleep well, and I started to feel angry.|몇 주 동안 잠을 잘 못 자서 화가 나기 시작했어요.
One morning, I finally went up to talk to my neighbor.|어느 날 아침 마침내 이웃과 이야기하러 올라갔어요.
A tired young man opened the door with a baby in his arms.|피곤한 얼굴의 젊은 남자가 아기를 안고 문을 열었어요.
He explained that he walked around every night to help the baby sleep.|아기를 재우려고 밤마다 걸어 다닌다고 설명했어요.
He apologized and promised to buy a thick rug.|그는 사과하고 두꺼운 깔개를 사겠다고 약속했어요.
Now the nights are quiet, and sometimes I bring them homemade soup.|이제 밤은 조용하고, 저는 가끔 직접 만든 수프를 가져다줘요.`, `
발소리는 언제 들렸나요?|매일 밤 11시|아침 7시,점심때,주말 오후
위층 남자가 밤에 걸어 다닌 까닭은?|아기를 재우려고|운동하려고,이사 준비 때문에,잠이 안 와서
남자가 사겠다고 약속한 것은?|두꺼운 깔개|새 신발,귀마개,커튼`),
    R('79화 · The Lemonade Stand', `
Last summer, my little sister and I wanted to buy a new soccer ball.|지난여름 여동생과 저는 새 축구공을 사고 싶었어요.
We decided to sell lemonade in front of our house.|우리는 집 앞에서 레모네이드를 팔기로 했어요.
On the first day, we made it too sour, and nobody came back for more.|첫날엔 너무 시게 만들어서 아무도 다시 사러 오지 않았어요.
The next day, we added more sugar and some fresh mint.|다음 날엔 설탕을 더 넣고 신선한 박하잎도 넣었어요.
We also made a colorful sign and gave free cookies to the first ten customers.|알록달록한 간판도 만들고 처음 온 손님 열 명에게 쿠키를 공짜로 줬어요.
By the end of the week, we had earned enough money for the ball.|주말이 되자 공을 살 만큼 돈을 벌었어요.
We even had some left over to buy ice cream.|아이스크림을 사 먹을 돈까지 남았어요.`, `
둘이 사고 싶었던 것은?|새 축구공|자전거,인형,책
첫날 레모네이드는 어땠나요?|너무 셨다|너무 달았다,너무 차가웠다,너무 비쌌다
처음 온 손님 열 명에게 준 것은?|공짜 쿠키|공짜 레모네이드,풍선,스티커`),
    R('80화 · The Lunch Box Swap', `
Rabbit always brought carrot sandwiches to school.|토끼는 늘 당근 샌드위치를 학교에 싸 왔어요.
Her classmate Panda always brought bamboo rice balls.|반 친구 판다는 늘 대나무 주먹밥을 싸 왔어요.
One day, Rabbit said, "I'm tired of carrots. Do you want to swap?"|어느 날 토끼가 "당근이 지겨워. 바꿔 먹을래?"라고 말했어요.
Panda agreed, and they traded their lunch boxes.|판다가 좋다고 해서 둘은 도시락을 바꿨어요.
Rabbit thought the rice balls were too chewy, and Panda found the carrots too crunchy.|토끼는 주먹밥이 너무 질기다고 느꼈고, 판다는 당근이 너무 아삭하다고 느꼈어요.
They looked at each other and burst out laughing.|둘은 서로 쳐다보다가 웃음을 터뜨렸어요.
Now they share half of each lunch, and they both say it's the best of both worlds.|이제 둘은 도시락을 반씩 나눠 먹고, 둘 다 양쪽 좋은 점만 누린다고 말해요.`, `
토끼가 늘 싸 온 것은?|당근 샌드위치|대나무 주먹밥,치즈 빵,과일 샐러드
판다는 당근이 어떻다고 느꼈나요?|너무 아삭했다|너무 짰다,너무 달았다,너무 질겼다
지금 둘은 점심을 어떻게 먹나요?|반씩 나눠 먹는다|다시 바꿔 먹는다,각자 먹는다,식당에서 사 먹는다`),
    R('81화 · The Night Market', `
On summer weekends, the village square turns into a night market.|여름 주말이면 마을 광장이 야시장으로 바뀌어요.
Strings of small lights hang above dozens of food stalls.|작은 전구 줄이 음식 노점 수십 곳 위로 걸려 있어요.
You can try grilled corn, fried noodles, and fruit on a stick.|구운 옥수수, 볶음국수, 꼬치에 꽂은 과일을 맛볼 수 있어요.
Last Saturday, I went there with my cousins who were visiting from abroad.|지난 토요일 외국에서 놀러 온 사촌들과 함께 갔어요.
They had never seen anything like it and wanted to try everything.|사촌들은 그런 걸 본 적이 없어서 다 먹어 보고 싶어 했어요.
We shared small plates so we could taste more dishes.|더 많은 음식을 맛보려고 작은 접시로 나눠 먹었어요.
By midnight, we were full, happy, and a little sleepy.|자정이 되자 우리는 배부르고 행복하고 조금 졸렸어요.`, `
야시장은 언제 열리나요?|여름 주말|겨울 평일,봄 아침,매일 낮
글쓴이는 누구와 갔나요?|외국에서 온 사촌들|학교 친구들,부모님,직장 동료
음식을 나눠 먹은 까닭은?|더 많은 음식을 맛보려고|돈이 없어서,배가 안 고파서,접시가 모자라서`),
    R('82화 · The Piano Lesson', `
Duck started piano lessons when she was ten.|오리는 열 살에 피아노를 배우기 시작했어요.
She loved music, but practicing every day felt boring.|음악은 좋았지만 매일 연습하는 건 지루했어요.
Her teacher noticed and asked which songs she liked best.|선생님은 그걸 알아채고 어떤 노래를 가장 좋아하는지 물었어요.
"Songs from cartoons," Duck answered shyly.|"만화 노래요." 오리가 수줍게 대답했어요.
The next week, the teacher brought sheet music for her favorite cartoon song.|다음 주에 선생님은 오리가 제일 좋아하는 만화 노래 악보를 가져왔어요.
Suddenly, Duck wanted to practice every evening.|갑자기 오리는 매일 저녁 연습하고 싶어졌어요.
At the end-of-year concert, she played it perfectly, and the audience sang along.|연말 발표회에서 오리가 그 곡을 완벽하게 치자 관객들이 따라 불렀어요.`, `
오리가 피아노를 시작한 나이는?|열 살|다섯 살,여덟 살,열두 살
선생님이 가져온 것은?|만화 노래 악보|새 피아노,연습 일정표,상장
연말 발표회에서 관객들은?|따라 불렀다|자리를 떴다,조용히 들었다,춤을 췄다`)
  ] });

  window.LANGS.en.units.push({ title: '읽기 · 생각해 볼 이야기', level: 'RD', stages: [
    R('83화 · The Extra Change', `
At the bakery, Bear paid with a ten-dollar bill for a loaf of bread.|빵집에서 곰은 빵 한 덩이 값을 10달러짜리 지폐로 냈어요.
The young cashier was busy and gave him change for fifty dollars.|바쁜 젊은 점원은 50달러를 낸 것처럼 거스름돈을 줬어요.
Bear only noticed when he got home and counted his money.|곰은 집에 와서 돈을 세어 보고 나서야 알아챘어요.
For a moment, he thought about keeping it. Nobody would ever know.|잠깐 그냥 가질까 생각했어요. 아무도 모를 테니까요.
But he remembered that cashiers sometimes have to pay for mistakes themselves.|하지만 점원이 실수한 돈을 직접 물어내야 할 때도 있다는 게 떠올랐어요.
He walked back and returned the forty dollars.|곰은 다시 걸어가서 40달러를 돌려줬어요.
The cashier almost cried with relief, and the owner gave Bear a free cake.|점원은 안도해서 울 뻔했고 주인은 곰에게 케이크를 공짜로 줬어요.`, `
곰이 낸 돈은?|10달러짜리 지폐|50달러짜리 지폐,카드,동전
곰이 돈을 돌려주기로 한 까닭은?|점원이 실수한 돈을 물어내야 할 수 있어서|경찰이 볼까 봐,주인이 전화해서,빵이 맛없어서
주인이 곰에게 준 것은?|공짜 케이크|할인 쿠폰,감사 편지,빵 한 봉지`),
    R('84화 · The Group Project', `
Fox, Rabbit, and Sea Lion were put together for a science project.|여우, 토끼, 바다사자는 과학 과제에서 한 조가 됐어요.
Fox liked to lead, Rabbit liked to plan, and Sea Lion preferred to stay quiet.|여우는 이끄는 걸, 토끼는 계획 세우는 걸 좋아했고, 바다사자는 조용히 있는 편이었어요.
At first, Fox and Rabbit argued about everything, and Sea Lion said nothing.|처음엔 여우와 토끼가 사사건건 다퉜고 바다사자는 아무 말도 안 했어요.
One afternoon, Sea Lion shyly showed them a model he had built at home.|어느 날 오후 바다사자가 집에서 만든 모형을 수줍게 보여 줬어요.
It was so clever that the other two stopped arguing immediately.|모형이 무척 잘 만들어져서 둘은 곧바로 다툼을 멈췄어요.
They decided that Sea Lion would build, Rabbit would plan, and Fox would present.|바다사자는 만들고, 토끼는 계획하고, 여우는 발표하기로 했어요.
Their project won first place, and they learned that quiet people often have great ideas.|그 과제는 1등을 했고, 셋은 조용한 사람에게도 좋은 생각이 많다는 걸 배웠어요.`, `
처음에 바다사자는 어땠나요?|아무 말도 하지 않았다|여우와 다퉜다,조를 바꾸려 했다,계획을 세웠다
바다사자가 보여 준 것은?|집에서 만든 모형|발표 자료,실험 결과표,그림
발표는 누가 맡았나요?|여우|토끼,바다사자,셋 모두`),
    R('85화 · The Island Ferry', `
For fifty years, a small ferry carried people between our village and the island.|오십 년 동안 작은 여객선이 우리 마을과 섬 사이로 사람들을 실어 날랐어요.
The island has a school, a clinic, and about two hundred residents.|섬에는 학교와 진료소가 있고 주민은 이백 명쯤 돼요.
Last year, the company announced that it would stop the service to save money.|작년에 회사는 돈을 아끼려고 운항을 멈추겠다고 발표했어요.
Islanders were worried about getting to work and to the hospital.|섬 주민들은 출근과 병원 가는 일을 걱정했어요.
Both villages held meetings and collected signatures from thousands of supporters.|두 마을은 회의를 열고 수천 명에게 서명을 받았어요.
In the end, the local government agreed to run the ferry itself.|결국 지방 정부가 직접 여객선을 운항하기로 했어요.
The ferry is a little slower now, but everyone is grateful it's still running.|여객선은 조금 느려졌지만 모두 아직 다닌다는 데 고마워해요.`, `
회사가 운항을 멈추려 한 까닭은?|돈을 아끼려고|배가 낡아서,손님이 싫어해서,날씨가 나빠서
두 마을 사람들이 한 일은?|회의를 열고 서명을 받았다|새 배를 샀다,다리를 놓았다,이사를 갔다
결국 누가 여객선을 운항하나요?|지방 정부|같은 회사,섬 주민들,학교`),
    R('86화 · The Street Musician', `
Every afternoon, an old man played the violin near the train station.|매일 오후 한 노인이 기차역 근처에서 바이올린을 켰어요.
Most people walked past him in a hurry without looking.|사람들은 대부분 쳐다보지도 않고 바쁘게 지나갔어요.
One rainy day, a little boy stopped and listened for a long time.|비 오던 어느 날 한 남자아이가 멈춰 서서 오랫동안 들었어요.
His mother waited patiently instead of pulling him away.|아이 엄마는 아이를 끌고 가지 않고 참을성 있게 기다렸어요.
The old man smiled and played a cheerful song just for him.|노인은 웃으며 아이만을 위해 경쾌한 곡을 연주했어요.
Later, the boy's mother learned that the man had once played in a famous orchestra.|나중에 아이 엄마는 그 노인이 한때 유명한 관현악단에서 연주했다는 걸 알았어요.
The story made her think about how often we miss beautiful things around us.|그 일로 그녀는 우리가 주변의 아름다운 것을 얼마나 자주 놓치는지 생각하게 됐어요.`, `
노인은 어디에서 연주했나요?|기차역 근처|공원,학교 앞,시장
아이 엄마가 한 일은?|참을성 있게 기다렸다|아이를 끌고 갔다,돈을 냈다,사진을 찍었다
노인은 한때 무엇을 했나요?|유명한 관현악단에서 연주했다|음악을 가르쳤다,악기를 만들었다,가수였다`),
    R('87화 · The Library of Things', `
Our library now lends more than books.|우리 도서관은 이제 책 말고도 여러 가지를 빌려줘요.
You can borrow a drill, a tent, a sewing machine, or even a projector.|드릴, 텐트, 재봉틀, 심지어 빔 프로젝터도 빌릴 수 있어요.
The idea came from a librarian who noticed how rarely people use some tools.|어떤 도구는 사람들이 거의 쓰지 않는다는 걸 알아챈 사서가 낸 생각이었어요.
"Why should every family buy a drill they use twice a year?" she asked.|"일 년에 두 번 쓰는 드릴을 왜 집집마다 사야 하죠?" 그녀가 물었어요.
Neighbors donated items they no longer needed, and volunteers repair broken ones.|이웃들은 더는 필요 없는 물건을 기증했고, 자원봉사자들이 고장 난 걸 고쳐요.
The program saves people money and keeps useful things out of the trash.|이 사업은 사람들의 돈을 아껴 주고 쓸 만한 물건이 버려지지 않게 해요.
Last month alone, over three hundred items were borrowed.|지난달에만 물건 삼백 개 넘게 빌려 갔어요.`, `
이 생각을 처음 낸 사람은?|사서|시장,학생,빵집 주인
고장 난 물건은 누가 고치나요?|자원봉사자들|사서 혼자,가게 주인,빌린 사람
지난달에 빌려 간 물건 수는?|삼백 개 넘게|백 개쯤,오십 개,천 개 넘게`),
    R('88화 · An Ordinary Hero', `
Mr. Jung has driven the number seven bus for twenty years.|정 씨는 이십 년 동안 7번 버스를 몰았어요.
He knows most of his passengers by name and always waits for anyone who is running.|승객 대부분의 이름을 알고, 뛰어오는 사람이 있으면 늘 기다려 줘요.
One winter morning, he noticed that an elderly woman wasn't at her usual stop.|어느 겨울 아침 그는 할머니 한 분이 늘 타던 정류장에 없다는 걸 알아챘어요.
She had taken his bus every day for years, so he felt something was wrong.|할머니는 몇 년 동안 날마다 그 버스를 탔기에 그는 뭔가 잘못됐다고 느꼈어요.
After his shift, he went to her house and found she had fallen and couldn't get up.|근무가 끝나고 할머니 집에 가 보니 할머니가 넘어져 일어나지 못하고 있었어요.
He called an ambulance, and the doctors said his visit had saved her life.|그가 구급차를 불렀고, 의사들은 그가 찾아가서 할머니가 살았다고 말했어요.
Mr. Jung says he did nothing special, but the whole village disagrees.|정 씨는 별일 아니었다고 하지만 온 마을은 그렇게 생각하지 않아요.`, `
정 씨가 버스를 몬 기간은?|이십 년|십 년,오 년,삼십 년
정 씨가 이상하다고 느낀 까닭은?|할머니가 늘 타던 정류장에 없어서|버스가 고장 나서,날씨가 추워서,승객이 너무 많아서
의사들이 한 말은?|그가 찾아가서 할머니가 살았다|할머니가 곧 퇴원한다,구급차가 늦었다,크게 다치지 않았다`),
    R('89화 · The Lighthouse Keeper', `
For thirty years, Dolphin's grandfather lived alone in a lighthouse on a rocky island.|돌고래의 할아버지는 삼십 년 동안 바위섬 등대에서 혼자 살았어요.
Every night, he made sure the light was shining so ships could pass safely.|밤마다 배들이 안전하게 지나가도록 불빛이 켜져 있는지 살폈어요.
When the lighthouse became automatic, his job was no longer needed.|등대가 자동으로 바뀌자 그의 일은 더 이상 필요 없게 됐어요.
At first, he felt lost, as if his life had lost its purpose.|처음엔 삶의 목적을 잃은 것처럼 허전했어요.
Then the village asked him to give tours and tell visitors about the sea.|그러다 마을이 그에게 방문객을 안내하고 바다 이야기를 들려 달라고 부탁했어요.
Now children listen to his stories of storms and shipwrecks with wide eyes.|이제 아이들이 눈을 동그랗게 뜨고 폭풍과 난파선 이야기를 들어요.
He says he is still keeping a light on, just a different kind.|할아버지는 지금도 불을 지키고 있다고, 다만 다른 종류의 불일 뿐이라고 말해요.`, `
할아버지가 등대에서 한 일은?|불빛이 켜져 있는지 살폈다|배를 고쳤다,물고기를 잡았다,날씨를 알렸다
할아버지의 일이 필요 없게 된 까닭은?|등대가 자동으로 바뀌어서|등대가 문을 닫아서,배가 다니지 않아서,할아버지가 아파서
지금 할아버지가 하는 일은?|방문객을 안내하고 이야기를 들려준다|새 등대를 짓는다,배를 몬다,책을 쓴다`),
    R('90화 · The Last Day of School', `
On the last day of school, Ms. Park's class gave her a surprise.|학기 마지막 날 박 선생님 반 아이들이 깜짝 선물을 준비했어요.
Each student had secretly written a letter about something she had taught them.|아이들은 저마다 선생님이 가르쳐 준 것에 대해 몰래 편지를 썼어요.
Some wrote about math, but most wrote about kindness and courage.|수학 이야기를 쓴 아이도 있었지만, 대부분은 친절과 용기에 대해 썼어요.
One boy wrote that she had helped him speak in front of the class for the first time.|한 남자아이는 선생님 덕분에 처음으로 반 앞에서 말할 수 있었다고 썼어요.
Ms. Park read every letter that evening and couldn't stop smiling.|박 선생님은 그날 저녁 편지를 하나하나 다 읽으며 웃음을 멈추지 못했어요.
She was retiring after thirty-five years, and this was her last class.|선생님은 삼십오 년 만에 은퇴를 앞두고 있었고, 이 반이 마지막 반이었어요.
She keeps the letters in a box by her bed and reads them when she misses teaching.|선생님은 편지를 침대 옆 상자에 두고, 가르치던 때가 그리울 때 읽어요.`, `
아이들이 몰래 쓴 것은?|선생님께 드리는 편지|시험 문제,노래 가사,연극 대본
대부분의 아이들이 쓴 내용은?|친절과 용기|수학,운동,음식
박 선생님은 편지를 어디에 두나요?|침대 옆 상자|교실 서랍,책장,부엌`)
  ] });
})();
