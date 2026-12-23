// 마을 이야기 읽기 다섯째 묶음 (말씨정원, 영어): B1 이야기 8편(27~34화). 조금 더 긴 글에 B1 낱말과 문법(현재완료·과거완료·수동태·조건문·간접 화법)을 섞어 직접 썼다.
// 형식은 data-read.js 와 같다. text 한 줄: 문장|뜻 / q 한 줄: 질문|정답|오답,오답,오답
(function () {
  function R(title, text, q) { return { title: title, text: text, q: q }; }

  window.LANGS.en.units.push({ title: '읽기 · B1 이야기', level: 'RD', stages: [
    R('27화 · The Village Library', `
Our village has had a small library for almost fifty years.|우리 마을에는 거의 50년 동안 작은 도서관이 있었어요.
Last year, the building was damaged by a storm.|작년에 그 건물은 폭풍으로 망가졌어요.
Everyone was worried that it would close forever.|모두 도서관이 영영 문을 닫을까 봐 걱정했어요.
So the residents decided to raise money together.|그래서 주민들은 함께 돈을 모으기로 했어요.
Bear sold honey, and Duck taught swimming lessons.|곰은 꿀을 팔았고 오리는 수영을 가르쳤어요.
In just three months, they collected enough money.|겨우 석 달 만에 충분한 돈을 모았어요.
The library was reopened last week, and it looks better than ever.|도서관은 지난주에 다시 문을 열었고, 그 어느 때보다 멋져 보여요.`, `
도서관은 무엇 때문에 망가졌나요?|폭풍|화재,지진,홍수
오리는 돈을 모으려고 무엇을 했나요?|수영을 가르쳤다|꿀을 팔았다,책을 팔았다,빵을 구웠다
돈을 모으는 데 얼마나 걸렸나요?|석 달|일주일,반년,일 년`),
    R('28화 · A Letter from Abroad', `
This morning I received a letter from my old friend Sara.|오늘 아침 오랜 친구 사라에게서 편지를 받았어요.
She moved to Canada five years ago to study nursing.|사라는 5년 전에 간호학을 공부하러 캐나다로 갔어요.
In the letter, she said that she had finally become a nurse.|편지에서 사라는 마침내 간호사가 되었다고 했어요.
She works at a hospital in a small town near the mountains.|산 근처 작은 마을의 병원에서 일한대요.
The winters are very cold, but the people are warm and friendly.|겨울은 아주 춥지만 사람들은 따뜻하고 친절하대요.
She asked if I could visit her next summer.|내년 여름에 놀러 올 수 있냐고 물었어요.
I have never been abroad, so I'm a little nervous, but I really want to go.|외국에 가 본 적이 없어서 조금 떨리지만 정말 가고 싶어요.`, `
사라는 왜 캐나다에 갔나요?|간호학을 공부하려고|일을 하려고,결혼하려고,여행하려고
사라가 일하는 곳은?|산 근처 작은 마을의 병원|대도시의 학교,바닷가의 호텔,시청
사라가 부탁한 것은?|내년 여름에 놀러 오기|편지를 자주 쓰기,책을 보내기,캐나다로 이사 오기`),
    R('29화 · The Lost Wallet', `
Yesterday, Fox found a wallet on a bench in the park.|어제 여우는 공원 벤치에서 지갑을 주웠어요.
There was a lot of money in it, and an ID card.|안에는 돈이 많이 있었고 신분증도 있었어요.
Fox thought for a moment. If he kept it, nobody would know.|여우는 잠깐 생각했어요. 갖고 있어도 아무도 모를 거예요.
But he imagined how worried the owner must be.|하지만 주인이 얼마나 걱정하고 있을지 떠올렸어요.
He took the wallet to the police station.|여우는 지갑을 경찰서에 가져갔어요.
An hour later, an old man came to thank him.|한 시간 뒤 할아버지 한 분이 고맙다고 찾아왔어요.
The money had been saved for his granddaughter's birthday.|그 돈은 손녀의 생일을 위해 모아 둔 것이었어요.`, `
여우는 지갑을 어디서 주웠나요?|공원 벤치|버스 안,가게 앞,학교 운동장
여우는 지갑을 어떻게 했나요?|경찰서에 가져갔다|자기가 가졌다,벤치에 다시 두었다,친구에게 주었다
그 돈은 무엇을 위한 돈이었나요?|손녀의 생일|새 집,병원비,여행`),
    R('30화 · Panda\'s New Job', `
Panda used to sleep until noon every day.|판다는 예전에 날마다 낮 12시까지 잤어요.
But last month he got a job at the village bakery.|그런데 지난달 마을 빵집에 일자리를 얻었어요.
Now he has to get up at five in the morning.|이제는 새벽 5시에 일어나야 해요.
At first it was very hard, and he was late three times.|처음에는 아주 힘들었고 세 번이나 지각했어요.
The baker told him that he would lose the job if he was late again.|빵집 주인은 한 번만 더 늦으면 그만둬야 한다고 했어요.
So Panda started going to bed at nine.|그래서 판다는 9시에 자기 시작했어요.
Now he is used to waking up early, and his bread is the best in town.|이제 일찍 일어나는 데 익숙해졌고, 판다가 만든 빵이 마을에서 제일 맛있어요.`, `
판다는 예전에 몇 시까지 잤나요?|낮 12시|아침 7시,새벽 5시,밤 9시
판다는 처음에 몇 번 지각했나요?|세 번|한 번,두 번,다섯 번
판다는 일찍 일어나려고 무엇을 했나요?|9시에 자기 시작했다|알람을 세 개 맞췄다,커피를 마셨다,빵집 옆으로 이사했다`),
    R('31화 · The Big Storm', `
Last night, a big storm hit our village.|어젯밤 큰 폭풍이 우리 마을을 덮쳤어요.
The wind was so strong that many trees fell down.|바람이 너무 세서 나무가 많이 쓰러졌어요.
The electricity went out, and we had to use candles.|전기가 나가서 촛불을 써야 했어요.
Duck's house was flooded, so she stayed at Bear's house.|오리네 집은 물에 잠겨서 오리는 곰네 집에 머물렀어요.
In the morning, everyone came out to help.|아침이 되자 모두 나와서 도왔어요.
Some people cleaned the roads, and others repaired the roofs.|어떤 사람들은 길을 치우고, 다른 사람들은 지붕을 고쳤어요.
Although the storm was terrible, it brought the village closer together.|폭풍은 끔찍했지만 마을 사람들을 더 가깝게 만들었어요.`, `
폭풍 때문에 일어나지 않은 일은?|학교가 무너졌다|나무가 쓰러졌다,전기가 나갔다,오리네 집이 물에 잠겼다
오리는 밤에 어디에 머물렀나요?|곰네 집|도서관,학교,호텔
글쓴이가 말한 폭풍의 좋은 점은?|마을 사람들이 더 가까워졌다|비가 많이 와서 농사가 잘됐다,새 길이 생겼다,전기 요금이 줄었다`),
    R('32화 · The Talent Show', `
Every winter, our village holds a talent show.|해마다 겨울이면 우리 마을은 장기 자랑을 열어요.
This year, Rabbit decided to sing for the first time.|올해 토끼는 처음으로 노래를 부르기로 했어요.
She had practiced every evening for two months.|토끼는 두 달 동안 저녁마다 연습했어요.
But when she stepped on the stage, her hands started to shake.|그런데 무대에 오르자 손이 떨리기 시작했어요.
She looked at the audience and saw her friends smiling.|관객을 보니 친구들이 웃고 있었어요.
She took a deep breath and began to sing.|토끼는 숨을 크게 쉬고 노래를 시작했어요.
She didn't win the prize, but she was proud of herself.|상은 못 받았지만 토끼는 자기 자신이 자랑스러웠어요.`, `
토끼는 얼마 동안 연습했나요?|두 달|일주일,한 달,일 년
무대에 올랐을 때 토끼는 어땠나요?|손이 떨렸다|울었다,노래 가사를 잊었다,무대에서 내려갔다
토끼가 장기 자랑에서 얻은 것은?|자신에 대한 자부심|1등 상,새 기타,노래 수업`),
    R('33화 · A Day without Phones', `
Last Saturday, our school tried a special experiment.|지난 토요일 우리 학교는 특별한 실험을 했어요.
All the students had to spend a whole day without their phones.|학생들은 모두 하루 종일 휴대폰 없이 지내야 했어요.
At first, many of us felt bored and didn't know what to do.|처음에는 많은 친구가 심심해하고 뭘 해야 할지 몰랐어요.
Then someone suggested a game of soccer in the field.|그러다 누군가 운동장에서 축구를 하자고 했어요.
Later, we cooked lunch together and talked for hours.|나중에는 함께 점심을 만들고 몇 시간 동안 이야기했어요.
I realized that I hadn't really talked with my classmates for a long time.|반 친구들과 제대로 이야기한 지 오래됐다는 걸 깨달았어요.
If we did it again, I would be happy to join.|또 한다면 기꺼이 참여할 거예요.`, `
학생들은 하루 동안 무엇 없이 지냈나요?|휴대폰|돈,교과서,텔레비전
누군가 제안한 놀이는?|축구|숨바꼭질,농구,카드놀이
글쓴이가 깨달은 것은?|친구들과 오래 이야기하지 않았다는 것|휴대폰이 꼭 필요하다는 것,요리가 어렵다는 것,축구를 못한다는 것`),
    R('34화 · The Old Clock Tower', `
In the middle of our village stands an old clock tower.|우리 마을 한가운데에는 오래된 시계탑이 있어요.
It was built more than a hundred years ago by the first villagers.|그 시계탑은 백 년도 더 전에 마을의 첫 주민들이 지었어요.
For many years, the clock had not worked properly.|여러 해 동안 그 시계는 제대로 움직이지 않았어요.
Last month, Eagle offered to fix it because she had studied engineering.|지난달 독수리가 공학을 공부했다며 고쳐 보겠다고 했어요.
She climbed to the top every day and repaired each part carefully.|독수리는 날마다 꼭대기에 올라가 부품을 하나하나 조심스럽게 고쳤어요.
On New Year's Eve, the bell rang for the first time in twenty years.|섣달그믐날, 종이 20년 만에 처음으로 울렸어요.
Everyone cheered, and some of the older residents even cried.|모두 환호했고, 나이 든 주민 몇 분은 눈물까지 흘렸어요.`, `
시계탑은 누가 지었나요?|마을의 첫 주민들|독수리,시장님,도시의 회사
독수리는 왜 시계를 고칠 수 있었나요?|공학을 공부했기 때문에|시계 가게를 했기 때문에,높이 날 수 있어서,설명서를 찾아서
종은 몇 년 만에 울렸나요?|20년|5년,50년,100년`)
  ] });
})();
