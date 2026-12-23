// 영어 문법 B2 심화 (말씨정원). CEFR 문법 목록의 B2 끝·C1 첫 항목(혼합 가정법·도치·분사구문·강조 구문 등)을 직접 썼다.
// xf 한 줄: 문제|정답|오답;오답;오답|뜻
(function () {
  function G(title, rule, xf, sents) { return { title: title, rule: rule, xf: xf, sents: sents }; }
  window.LANGS.en.units.push({ title: '문법 · B2 심화', level: 'GR', stages: [
    G('혼합 가정법', '<p>과거 일이 지금에 영향을 줄 때: <b>If + had + p.p., would + 동사 원형</b>.</p><p>If I <b>had studied</b> medicine, I <b>would be</b> a doctor now. (의학을 공부했더라면 지금 의사일 텐데)</p>', `
(그때 공부했더라면 지금 의사일 텐데) If I had studied medicine, I ___ a doctor now|If I had studied medicine, I would be a doctor now|If I had studied medicine, I will be a doctor now;If I had studied medicine, I would have be a doctor now;If I had studied medicine, I am a doctor now|그때 의학을 공부했더라면 지금 의사일 텐데
(어젯밤 잤더라면 지금 안 피곤할 텐데) If I ___ last night, I wouldn't be tired now|If I had slept last night, I wouldn't be tired now|If I slept last night, I wouldn't be tired now then;If I have slept last night, I wouldn't be tired now;If I had sleep last night, I wouldn't be tired now|어젯밤 잤더라면 지금 피곤하지 않을 텐데
(그 버스를 탔더라면 지금 여기 있을 텐데) If she had caught the bus, she ___ here now|If she had caught the bus, she would be here now|If she had caught the bus, she will be here now;If she had caught the bus, she is here now;If she had caught the bus, she would been here now|그 버스를 탔더라면 그녀는 지금 여기 있을 텐데
(지도를 챙겼더라면 지금 길을 잃지 않았을 텐데) If we had brought a map, we ___ lost now|If we had brought a map, we wouldn't be lost now|If we had brought a map, we won't be lost now;If we had brought a map, we aren't lost now;If we had brought a map, we wouldn't been lost now|지도를 챙겼더라면 지금 길을 잃지 않았을 텐데
(돈을 모았더라면 지금 차가 있을 텐데) If he had saved money, he ___ a car now|If he had saved money, he would have a car now|If he had saved money, he will have a car now;If he had saved money, he has a car now;If he had saved money, he would had a car now|돈을 모았더라면 그는 지금 차가 있을 텐데
(그 일을 받아들였더라면 지금 런던에 살 텐데) If I had taken the job, I ___ in London now|If I had taken the job, I would live in London now|If I had taken the job, I will live in London now;If I had taken the job, I live in London now;If I had taken the job, I would lived in London now|그 일을 받아들였더라면 지금 런던에 살 텐데`, `
if/I/had/slept=잤다/more/I/would/feel=느끼다/better|더 잤더라면 지금 기분이 나을 텐데요
if/she/had/come=왔다/she/would/be/here/now|그녀가 왔더라면 지금 여기 있을 텐데요`),
    G('부정어 도치 Never have I', '<p>never, rarely, not only 같은 말을 문장 앞에 두면 강조가 되고, 뒤는 <b>질문 순서</b>가 돼요.</p><p>I have never seen it. → <b>Never have I seen</b> it.</p>', `
I have never seen such a view → 강조|Never have I seen such a view|Never I have seen such a view;Never seen I have such a view;Never have seen I such a view|이런 경치는 본 적이 없다
She rarely eats meat → 강조|Rarely does she eat meat|Rarely she eats meat;Rarely eats she meat;Rarely does she eats meat|그녀는 고기를 거의 먹지 않는다
I seldom go out at night → 강조|Seldom do I go out at night|Seldom I go out at night;Seldom go I out at night;Seldom do I going out at night|나는 밤에 좀처럼 나가지 않는다
It is not only cheap but also fast → 강조|Not only is it cheap, but it is also fast|Not only it is cheap, but it is also fast;Not only cheap is it, but it is also fast;Not only does it cheap, but it is also fast|싸기만 한 게 아니라 빠르기도 하다
I had hardly arrived when it rained → 강조|Hardly had I arrived when it rained|Hardly I had arrived when it rained;Hardly arrived I had when it rained;Hardly did I arrived when it rained|도착하자마자 비가 왔다
I will never do that again → 강조|Never will I do that again|Never I will do that again;Never will do I that again;Never do I will that again|다시는 그러지 않겠다`, `
never=결코/have/I/felt=느꼈다/so/happy|이렇게 행복한 적은 없었어요
rarely=드물게/do/we/see=보다/snow=눈/here|여기서는 눈을 보기 힘들어요`),
    G('분사구문 -ing로 시작하기', '<p>두 문장의 주어가 같으면 앞 문장을 <b>-ing</b>로 줄일 수 있어요.</p><p>When I walked home, I saw a fox. → <b>Walking</b> home, I saw a fox.</p>', `
When she opened the door, she saw a cat → 줄이기|Opening the door, she saw a cat|Opened the door, she saw a cat;To open the door, she saw a cat;Open the door, she saw a cat|문을 열자 그녀는 고양이를 보았다
Because I felt tired, I went to bed → 줄이기|Feeling tired, I went to bed|Felt tired, I went to bed;To feel tired, I went to bed;Feel tired, I went to bed|피곤해서 나는 잠자리에 들었다
While he listened to music, he cooked dinner → 줄이기|Listening to music, he cooked dinner|Listened to music, he cooked dinner;To listen to music, he cooked dinner;Listen to music, he cooked dinner|그는 음악을 들으며 저녁을 만들었다
Because I didn't know the way, I asked a police officer → 줄이기|Not knowing the way, I asked a police officer|Knowing not the way, I asked a police officer;Don't knowing the way, I asked a police officer;No knowing the way, I asked a police officer|길을 몰라서 경찰관에게 물었다
After we had finished lunch, we went for a walk → 줄이기|Having finished lunch, we went for a walk|Had finished lunch, we went for a walk;Have finished lunch, we went for a walk;Finished having lunch, we went for a walk|점심을 다 먹고 나서 우리는 산책하러 갔다
As she smiled at me, she said hello → 줄이기|Smiling at me, she said hello|Smiled at me, she said hello;To smile at me, she said hello;Smile at me, she said hello|그녀는 나에게 웃으며 인사했다`, `
feeling=느끼며/hungry=배고픈/I/made/a/sandwich=샌드위치|배가 고파서 샌드위치를 만들었어요
walking=걸으며/in/the/park=공원/I/met=만났다/Tom|공원을 걷다가 톰을 만났어요`),
    G('분사구문 p.p.로 시작하기', '<p>수동의 뜻이면 <b>p.p.</b>로 시작해요: The book was written in 1900. It is still popular. → <b>Written</b> in 1900, the book is still popular.</p>', `
The house was built in 1900. It is still strong → 줄이기|Built in 1900, the house is still strong|Building in 1900, the house is still strong;Build in 1900, the house is still strong;Was built in 1900, the house is still strong|1900년에 지어진 그 집은 아직 튼튼하다
The letter was written in English. It was hard to read → 줄이기|Written in English, the letter was hard to read|Writing in English, the letter was hard to read;Wrote in English, the letter was hard to read;Write in English, the letter was hard to read|영어로 쓰여서 그 편지는 읽기 어려웠다
He was surprised by the news. He couldn't speak → 줄이기|Surprised by the news, he couldn't speak|Surprising by the news, he couldn't speak;Surprise by the news, he couldn't speak;Was surprised by the news, he couldn't speak|그 소식에 놀라서 그는 말을 할 수 없었다
The cake was made with love. It tasted great → 줄이기|Made with love, the cake tasted great|Making with love, the cake tasted great;Make with love, the cake tasted great;Was made with love, the cake tasted great|정성으로 만든 그 케이크는 맛이 좋았다
She was tired from work. She fell asleep on the sofa → 줄이기|Tired from work, she fell asleep on the sofa|Tiring from work, she fell asleep on the sofa;Tire from work, she fell asleep on the sofa;Was tired from work, she fell asleep on the sofa|일에 지쳐서 그녀는 소파에서 잠들었다
The film was based on a true story. It moved everyone → 줄이기|Based on a true story, the film moved everyone|Basing on a true story, the film moved everyone;Base on a true story, the film moved everyone;Was based on a true story, the film moved everyone|실화를 바탕으로 한 그 영화는 모두를 감동시켰다`, `
made=만들어진/in/Korea=한국/this/car/is/popular=인기 있는|한국에서 만든 이 차는 인기가 많아요
tired=지친/from/the/trip=여행/we/slept=잤다/early|여행에 지쳐서 일찍 잤어요`),
    G('What … is (강조 구문)', '<p>"내가 필요한 것은 ~이다"처럼 강조할 때: <b>What + 주어 + 동사 + is/was</b> …</p><p>I need a holiday. → <b>What I need is</b> a holiday.</p>', `
I need a holiday → 강조|What I need is a holiday|That I need is a holiday;Which I need is a holiday;What I need it is a holiday|내게 필요한 건 휴가다
She wants a quiet life → 강조|What she wants is a quiet life|That she wants is a quiet life;What she want is a quiet life;What does she want is a quiet life|그녀가 원하는 건 조용한 삶이다
I love his smile → 강조|What I love is his smile|That I love is his smile;Which I love is his smile;What I love are his smile|내가 좋아하는 건 그의 미소다
The noise annoyed me → 강조|What annoyed me was the noise|That annoyed me was the noise;What annoyed me is was the noise;Which annoyed me was the noise|나를 짜증 나게 한 건 그 소음이었다
We should do it now → 강조|What we should do is do it now|That we should do is do it now;What should we do is do it now;What we should do it is now|우리가 해야 할 일은 지금 하는 것이다
I don't understand his reason → 강조|What I don't understand is his reason|That I don't understand is his reason;What don't I understand is his reason;Which I don't understand is his reason|내가 이해 못 하는 건 그의 이유다`, `
what/I/need=필요하다/is/sleep=잠|제게 필요한 건 잠이에요
what/I/love=좋아하다/is/the/view=경치|제가 좋아하는 건 그 경치예요`),
    G('should have · needn\'t have', '<p>했어야 했는데 안 한 일: <b>should have + p.p.</b></p><p>안 해도 됐는데 한 일: <b>needn\'t have + p.p.</b> / didn\'t need to (안 해서 다행).</p>', `
(더 일찍 떠났어야 했는데) We ___ earlier|We should have left earlier|We should left earlier;We should have leave earlier;We should has left earlier|우리는 더 일찍 떠났어야 했다
(너한테 말했어야 했는데) I ___ you the truth|I should have told you the truth|I should told you the truth;I should have tell you the truth;I should had told you the truth|너에게 사실을 말했어야 했다
(우산은 안 가져와도 됐는데, 비가 안 왔다) You ___ an umbrella. It didn't rain|You needn't have brought an umbrella. It didn't rain|You needn't brought an umbrella. It didn't rain;You needn't have bring an umbrella. It didn't rain;You need have not brought an umbrella. It didn't rain|우산은 안 가져와도 됐는데. 비가 안 왔어
(그걸 사지 말았어야 했는데) She ___ that dress|She shouldn't have bought that dress|She shouldn't bought that dress;She shouldn't have buy that dress;She shouldn't has bought that dress|그녀는 그 드레스를 사지 말았어야 했다
(공부를 더 했어야 했는데) He ___ harder for the test|He should have studied harder for the test|He should studied harder for the test;He should have study harder for the test;He should had studied harder for the test|그는 시험공부를 더 열심히 했어야 했다
(서두를 필요 없었는데) We ___. The train was late|We needn't have hurried. The train was late|We needn't hurried. The train was late;We needn't have hurry. The train was late;We need not hurried have. The train was late|서두를 필요가 없었는데. 기차가 늦었다`, `
you/should/have/called=전화했다/me|나한테 전화했어야지
I/should/have/listened=들었다|말을 들었어야 했어요`),
    G('관계대명사 + 전치사 (in which)', '<p>격식을 차린 글에서는 전치사를 관계대명사 앞으로 옮겨요: the house <b>in which</b> I grew up.</p><p>사람이면 <b>whom</b>: the man <b>to whom</b> I spoke.</p>', `
the house that I grew up in → 격식체|the house in which I grew up|the house in that I grew up;the house which in I grew up;the house in who I grew up|내가 자란 집
the man who I spoke to → 격식체|the man to whom I spoke|the man to who I spoke;the man whom to I spoke;the man to which I spoke|내가 말을 건 남자
the reason that he left for → 격식체|the reason for which he left|the reason for that he left;the reason which for he left;the reason for whom he left|그가 떠난 이유
the people who I work with → 격식체|the people with whom I work|the people with who I work;the people whom with I work;the people with which I work|내가 함께 일하는 사람들
the topic that we talked about → 격식체|the topic about which we talked|the topic about that we talked;the topic which about we talked;the topic about whom we talked|우리가 이야기한 주제
the friend who I rely on → 격식체|the friend on whom I rely|the friend on who I rely;the friend whom on I rely;the friend on which I rely|내가 의지하는 친구`, `
this/is/the/town=마을/in/which/I/was/born=태어났다|여기가 제가 태어난 마을이에요
she/is/someone=사람/on/whom/I/rely=의지하다|그녀는 제가 의지하는 사람이에요`),
    G('the + 비교급, the + 비교급', '<p>"~할수록 더 …하다": <b>The + 비교급 …, the + 비교급 …</b></p><p><b>The more</b> you practice, <b>the better</b> you get.</p>', `
(연습할수록 더 잘한다) The more you practice, ___ you get|The more you practice, the better you get|The more you practice, better you get;The more you practice, the more good you get;The more you practice, the best you get|연습할수록 더 잘하게 된다
(빠를수록 좋다) ___, the better|The sooner, the better|Sooner, the better;The soon, the better;The soonest, the better|빠를수록 좋다
(나이 들수록 더 현명해진다) The older we get, ___ we become|The older we get, the wiser we become|The older we get, wiser we become;The older we get, the more wise we become;The older we get, the wisest we become|나이가 들수록 우리는 더 현명해진다
(많이 먹을수록 더 살찐다) The more you eat, ___ you get|The more you eat, the heavier you get|The more you eat, heavier you get;The more you eat, the more heavy you get;The more you eat, the heaviest you get|많이 먹을수록 더 무거워진다
(높이 올라갈수록 더 추워진다) The higher you climb, ___ it gets|The higher you climb, the colder it gets|The higher you climb, colder it gets;The higher you climb, the more cold it gets;The higher you climb, the coldest it gets|높이 올라갈수록 더 추워진다
(알면 알수록 더 좋아진다) The more I know him, ___ I like him|The more I know him, the more I like him|The more I know him, more I like him;The more I know him, the most I like him;The more I know him, the much I like him|그를 알수록 더 좋아진다`, `
the/sooner=더 빨리/the/better=더 좋은|빠를수록 좋아요
the/more/the/merrier=더 즐거운|사람이 많을수록 더 즐거워요`),
    G('It\'s time · would rather', '<p><b>It\'s (high) time + 주어 + 과거형</b>: 이제 ~할 때다. It\'s time we <b>went</b> home.</p><p><b>would rather + 주어 + 과거형</b>: 남이 ~했으면 좋겠다.</p>', `
(이제 집에 갈 시간이다) It's time we ___ home|It's time we went home|It's time we go home now;It's time we going home;It's time we gone home|이제 우리가 집에 갈 시간이다
(이제 네가 일자리를 구할 때다) It's high time you ___ a job|It's high time you found a job|It's high time you find a job now;It's high time you finding a job;It's high time you founded a job|이제 정말 네가 일자리를 구할 때다
(네가 안 갔으면 좋겠어) I'd rather you ___ go|I'd rather you didn't go|I'd rather you don't go now;I'd rather you not go;I'd rather you won't go|네가 안 갔으면 좋겠어
(차라리 집에 있을래) I'd rather ___ home|I'd rather stay home|I'd rather to stay home;I'd rather staying home;I'd rather stayed home now|차라리 집에 있을래
(이제 잘 시간이야) It's time you ___ to bed|It's time you went to bed|It's time you go to bed now;It's time you going to bed;It's time you gone to bed|이제 잘 시간이야
(네가 거기 담배 안 피웠으면 해) I'd rather you ___ smoke there|I'd rather you didn't smoke there|I'd rather you don't smoke there now;I'd rather you not smoke there;I'd rather you won't smoke there|거기서 담배는 안 피웠으면 해`, `
it's/time/we/left=떠났다|이제 우리 갈 시간이에요
I'd/rather/walk=걷다|저는 차라리 걸을래요`),
    G('so that · in order to', '<p>목적을 말할 때: <b>so that + 주어 + can/could</b>, <b>in order to + 동사</b>, <b>so as not to</b> (~하지 않으려고).</p>', `
(들을 수 있게 크게 말했다) I spoke loudly ___ everyone could hear|I spoke loudly so that everyone could hear|I spoke loudly so everyone that could hear;I spoke loudly in order that to hear;I spoke loudly for that everyone could hear|모두가 들을 수 있게 크게 말했다
(돈을 모으려고 일한다) She works ___ save money|She works in order to save money|She works in order save money;She works in order for save money;She works so that save money|그녀는 돈을 모으려고 일한다
(늦지 않으려고 일찍 떠났다) We left early ___ be late|We left early so as not to be late|We left early so as to not late;We left early not so as to be late;We left early so not as to be late|늦지 않으려고 일찍 떠났다
(잊지 않게 적어 뒀다) I wrote it down ___ I wouldn't forget|I wrote it down so that I wouldn't forget|I wrote it down so as I wouldn't forget;I wrote it down in order I wouldn't forget;I wrote it down for that I wouldn't forget|잊지 않으려고 적어 두었다
(건강해지려고 운동한다) He exercises ___ stay healthy|He exercises in order to stay healthy|He exercises in order stay healthy;He exercises so that stay healthy;He exercises for to stay healthy|그는 건강을 지키려고 운동한다
(아기를 깨우지 않으려고 조용히 걸었다) I walked quietly ___ wake the baby|I walked quietly so as not to wake the baby|I walked quietly so as to not waking the baby;I walked quietly not so as to wake the baby;I walked quietly so not to wake the baby|아기를 깨우지 않으려고 조용히 걸었다`, `
I/saved=모았다/money/so/that/I/could/travel=여행하다|여행하려고 돈을 모았어요
she/left=떠났다/early/in/order/to/catch=타다/the/bus|버스를 타려고 그녀는 일찍 나갔어요`)
  ]});
})();
