// 마을 이야기 읽기 여섯째 묶음 (말씨정원, 영어): B2 이야기 8편(35~42화). 가정법 과거완료·wish·간접 화법·수동 진행·양보 구문과 B2 낱말을 섞어 직접 썼다.
// 형식은 data-read.js 와 같다. text 한 줄: 문장|뜻 / q 한 줄: 질문|정답|오답,오답,오답
(function () {
  function R(title, text, q) { return { title: title, text: text, q: q }; }

  window.LANGS.en.units.push({ title: '읽기 · B2 이야기', level: 'RD', stages: [
    R('35화 · The Village Election', `
This spring, our village held its first election for a new council.|올봄 우리 마을은 새 의회를 뽑는 첫 선거를 열었어요.
Two candidates competed: Bear, who had run the bakery for years, and Eagle, a young engineer.|두 후보가 겨뤘어요. 오랫동안 빵집을 운영한 곰과 젊은 기술자 독수리였어요.
Bear promised to protect the traditions that made the village special.|곰은 마을을 특별하게 만든 전통을 지키겠다고 약속했어요.
Eagle, on the other hand, argued that the village needed better roads and faster internet.|반면 독수리는 마을에 더 좋은 길과 더 빠른 인터넷이 필요하다고 주장했어요.
The debate was heated, but both of them stayed polite and respectful.|토론은 뜨거웠지만 둘 다 예의를 지켰어요.
In the end, Eagle won by only twelve votes.|결국 독수리가 겨우 12표 차이로 이겼어요.
The next day, Eagle invited Bear to join her team, and he gladly accepted.|다음 날 독수리는 곰에게 함께 일하자고 했고, 곰은 기꺼이 받아들였어요.`, `
곰이 선거에서 약속한 것은?|마을의 전통을 지키기|새 길을 만들기,인터넷을 빠르게 하기,빵값을 내리기
독수리는 몇 표 차이로 이겼나요?|12표|2표,20표,120표
선거 다음 날 일어난 일은?|독수리가 곰에게 함께 일하자고 했다|곰이 마을을 떠났다,선거를 다시 했다,독수리가 사과했다`),
    R('36화 · If Only I Had Listened', `
Last winter, Fox decided to cross the frozen lake to save time.|지난겨울 여우는 시간을 아끼려고 얼어붙은 호수를 건너기로 했어요.
Duck had warned him that the ice was too thin in the middle.|오리는 가운데 얼음이 너무 얇다고 경고했었어요.
Fox laughed and said he had done it many times before.|여우는 웃으며 전에도 여러 번 건넜다고 했어요.
Halfway across, he heard a loud crack under his feet.|중간쯤 왔을 때 발밑에서 쩍 하는 큰 소리가 들렸어요.
Luckily, Sea Lion was nearby and pulled him out of the freezing water.|다행히 근처에 있던 바다사자가 얼음물에서 여우를 끌어냈어요.
Wrapped in a blanket, Fox kept saying, "If only I had listened to Duck."|담요를 두른 여우는 "오리 말을 들었더라면" 하고 계속 말했어요.
Since then, he has always taken the long way around the lake.|그 뒤로 여우는 늘 호수를 빙 돌아서 가요.`, `
오리가 경고한 것은?|호수 가운데 얼음이 얇다는 것|길이 미끄럽다는 것,눈이 많이 온다는 것,호수에 물고기가 없다는 것
여우를 구한 것은?|바다사자|오리,곰,독수리
그 뒤로 여우는 어떻게 하나요?|호수를 빙 돌아서 간다|스케이트를 배운다,호수 근처에 가지 않는다,오리와 함께 건넌다`),
    R('37화 · The Secret Recipe', `
For decades, Grandma Rabbit's carrot cake had been famous throughout the region.|수십 년 동안 토끼 할머니의 당근 케이크는 그 지역 전체에서 유명했어요.
People traveled for hours just to taste it, but nobody knew the recipe.|사람들은 맛보려고 몇 시간씩 찾아왔지만 아무도 조리법을 몰랐어요.
Many bakers had tried to copy it, but none of them had succeeded.|많은 제빵사가 따라 하려 했지만 아무도 성공하지 못했어요.
When she turned ninety, she finally decided to reveal her secret.|할머니는 아흔 살이 되자 마침내 비밀을 밝히기로 했어요.
To everyone's surprise, the special ingredient was simply a pinch of black pepper.|모두가 놀랍게도 특별한 재료는 그저 후추 한 꼬집이었어요.
"The real secret," she added, "is baking it for someone you love."|할머니는 "진짜 비결은 사랑하는 사람을 위해 굽는 거예요"라고 덧붙였어요.
Now the recipe is being taught at the village cooking class every Saturday.|지금 그 조리법은 토요일마다 마을 요리 교실에서 가르치고 있어요.`, `
케이크의 특별한 재료는?|후추 한 꼬집|꿀 한 숟가락,소금 한 컵,계피 가루
할머니가 비밀을 밝힌 때는?|아흔 살이 되었을 때|가게를 닫을 때,손녀가 태어났을 때,대회에서 이겼을 때
지금 그 조리법은 어디서 배울 수 있나요?|마을 요리 교실|도서관 책,인터넷 영상,할머니 가게`),
    R('38화 · A Difficult Decision', `
Cheetah had always dreamed of becoming a professional runner.|치타는 늘 프로 달리기 선수가 되는 꿈을 꿨어요.
Last month, she was offered a place on a famous team in the city.|지난달 치타는 도시의 유명한 팀에 들어오라는 제안을 받았어요.
However, accepting it would mean leaving her family and friends behind.|하지만 그 제안을 받아들이면 가족과 친구들을 두고 떠나야 했어요.
She couldn't sleep for days because she couldn't make up her mind.|마음을 정하지 못해 며칠 동안 잠을 못 잤어요.
Her mother told her that she would regret it if she didn't try.|어머니는 해 보지 않으면 후회할 거라고 말했어요.
Despite her fears, Cheetah decided to take the chance.|두려웠지만 치타는 그 기회를 잡기로 했어요.
She promised to come home every holiday, and so far she has kept her word.|명절마다 집에 오겠다고 약속했고, 지금까지 그 약속을 지키고 있어요.`, `
치타가 받은 제안은?|도시의 유명한 달리기 팀에 들어오기|마을 선생님이 되기,대회 심판이 되기,가게를 맡기
치타가 망설인 까닭은?|가족과 친구들을 떠나야 해서|돈이 부족해서,다리를 다쳐서,팀이 마음에 안 들어서
치타가 지키고 있는 약속은?|명절마다 집에 오기|매일 전화하기,1등 하기,편지 쓰기`),
    R('39화 · The Mysterious Footprints', `
One snowy morning, strange footprints were discovered around the village well.|눈 내린 어느 아침, 마을 우물 주변에서 이상한 발자국이 발견됐어요.
They were much larger than any animal living in the village.|그 발자국은 마을에 사는 어떤 동물의 것보다 훨씬 컸어요.
Rumors spread quickly. Some said it must have been a bear from the mountains.|소문이 빠르게 퍼졌어요. 산에서 내려온 곰이 분명하다는 말도 있었어요.
Others insisted it couldn't have been a bear, because bears sleep in winter.|다른 사람들은 곰은 겨울잠을 자니 곰일 리 없다고 우겼어요.
Detective Owl examined the prints carefully and followed them to the old barn.|올빼미 탐정은 발자국을 꼼꼼히 살피고 낡은 헛간까지 따라갔어요.
Inside, she found Panda wearing a pair of enormous snow boots.|안에서 거대한 눈 장화를 신은 판다를 찾았어요.
He had ordered them online and was too embarrassed to admit they were far too big.|판다는 인터넷으로 장화를 샀는데 너무 커서 말하기 창피했던 거예요.`, `
발자국은 어디에서 발견됐나요?|마을 우물 주변|학교 앞,호숫가,빵집 뒤
곰일 리 없다고 한 까닭은?|곰은 겨울잠을 자서|곰은 마을에 안 와서,발자국이 너무 작아서,눈이 안 와서
발자국의 주인은?|큰 장화를 신은 판다|산에서 온 곰,올빼미 탐정,길 잃은 사슴`),
    R('40화 · Saving the Old Tree', `
Next to the school stands an oak tree that is said to be three hundred years old.|학교 옆에는 삼백 살이라고 하는 참나무가 있어요.
Last year, a company proposed cutting it down to build a shopping center.|작년에 한 회사가 쇼핑센터를 지으려고 그 나무를 베자고 했어요.
The students were heartbroken, and they decided to do something about it.|학생들은 마음이 아팠고, 무언가 하기로 했어요.
They collected over two thousand signatures and wrote letters to the mayor.|그들은 서명을 이천 개 넘게 모으고 시장님께 편지를 썼어요.
Their campaign was even reported on the national news.|그들의 운동은 전국 뉴스에도 나왔어요.
Eventually, the company agreed to change its plans and build around the tree.|결국 회사는 계획을 바꿔 나무를 피해서 짓기로 했어요.
Today, the tree is protected by law, and a small sign tells the students' story.|지금 그 나무는 법으로 보호받고, 작은 안내판에 학생들의 이야기가 적혀 있어요.`, `
회사가 나무를 베려고 한 까닭은?|쇼핑센터를 지으려고|길을 넓히려고,학교를 넓히려고,나무가 병들어서
학생들이 모은 서명은 몇 개 넘게였나요?|이천 개|이백 개,오천 개,만 개
지금 그 나무는 어떻게 되었나요?|법으로 보호받는다|다른 곳에 옮겨 심었다,쇼핑센터 안에 있다,베어졌다`),
    R('41화 · Learning to Let Go', `
When Duck's daughter left for university, the house suddenly felt empty.|오리의 딸이 대학에 가자 집이 갑자기 텅 빈 것 같았어요.
For weeks, Duck kept setting the table for two out of habit.|몇 주 동안 오리는 버릇처럼 식탁에 두 사람 몫을 차렸어요.
She called her daughter every evening, sometimes twice a day.|매일 저녁, 때로는 하루에 두 번 딸에게 전화했어요.
One night, her daughter gently asked her to call a little less often.|어느 날 밤 딸이 조금만 덜 자주 전화해 달라고 부드럽게 말했어요.
At first Duck felt hurt, but she realized that her daughter needed space to grow.|처음엔 서운했지만, 오리는 딸이 자라려면 자기만의 공간이 필요하다는 걸 깨달았어요.
So she joined a painting class and started volunteering at the library.|그래서 그림 교실에 다니고 도서관에서 봉사를 시작했어요.
Now, when they talk on Sundays, they both have plenty of stories to share.|지금은 일요일마다 통화할 때 둘 다 나눌 이야기가 넘쳐요.`, `
딸이 떠난 뒤 오리가 버릇처럼 한 일은?|식탁에 두 사람 몫을 차렸다|딸의 방을 청소했다,일찍 잠들었다,편지를 썼다
딸이 부탁한 것은?|조금 덜 자주 전화하기|매일 전화하기,학교에 찾아오기,돈 보내기
지금 두 사람은 언제 통화하나요?|일요일마다|매일 저녁,한 달에 한 번,명절에만`),
    R('42화 · The Festival of Lights', `
Every December, the village is decorated with thousands of tiny lights.|해마다 12월이면 마을은 수천 개의 작은 불빛으로 꾸며져요.
The tradition is believed to have started more than a century ago.|그 전통은 백 년도 더 전에 시작됐다고 해요.
According to legend, a lost traveler found his way home by following candles in the windows.|전설에 따르면 길 잃은 나그네가 창가의 촛불을 따라 집으로 돌아왔대요.
Since then, every family has placed a light in their window on the longest night of the year.|그 뒤로 모든 집이 일 년 중 가장 긴 밤에 창가에 불을 켜 둬요.
This year, the festival attracted visitors from all over the country.|올해 축제에는 전국에서 방문객이 찾아왔어요.
Although the night was bitterly cold, the streets were full of music and laughter.|밤은 몹시 추웠지만 거리는 음악과 웃음으로 가득했어요.
As the lights went on one by one, everyone felt that they belonged to something bigger.|불이 하나씩 켜질 때 모두가 더 큰 무언가에 속해 있다고 느꼈어요.`, `
전설 속 나그네는 어떻게 집을 찾았나요?|창가의 촛불을 따라서|별을 보고,강을 따라,개를 따라
집집마다 불을 켜 두는 날은?|일 년 중 가장 긴 밤|새해 첫날,추석,가장 짧은 밤
올해 축제에 대한 설명으로 맞는 것은?|전국에서 방문객이 왔다|눈이 많이 와서 취소됐다,불빛이 백 개뿐이었다,날씨가 따뜻했다`)
  ] });
})();
