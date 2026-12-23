// 생활 회화 B1 코스 (말씨정원, 영어).
// CEFR B1 문법 순서(현재완료·used to·조건문·수동태·간접 화법 등)에 맞춰 마을 주민과 나누는 대화를 직접 지었다.
// 과마다 학습 포인트 하나와 "자주 쓰는 표현" 하나를 함께 배운다. 대화 줄 형식은 data-conv.js 와 같다.
(function () {
  function E(title, point, ex, dlg) {
    var rule = point + '<div class="ono"><span>자주 쓰는 표현</span><b class="lang-en">' + ex[0] + '</b><small>' + ex[1] + '</small></div>';
    return { title: title, rule: rule, dlg: dlg };
  }

  window.LANGS.en.units.push({ title: '생활 회화 B1 (1~12과)', level: 'CO', stages: [
    E('B1 1과 · Have you ever…?', '<p>경험을 물을 때 <b>Have you ever + p.p.</b>? 대답은 Yes, I have. / No, I haven\'t.</p><p>언제였는지 말할 때는 과거형으로 바꿔요: I went there last year.</p>', ['Have you ever been to…?', '~에 가 본 적 있어요?'], `
A|Have you ever been to Jeju Island?|제주도에 가 본 적 있어요?
B|Yes, I have. I went there last spring.|네, 있어요. 작년 봄에 갔어요.
A|What did you do there?|거기서 뭘 했어요?
B|I climbed Hallasan and ate a lot of oranges.|한라산에 오르고 귤을 잔뜩 먹었어요.
A*|I've never been there. I'd love to go.|저는 한 번도 안 가 봤어요. 정말 가 보고 싶어요.
B|You should go in May. The weather is perfect.|5월에 가 보세요. 날씨가 딱 좋아요.`),
    E('B1 2과 · I used to…', '<p>예전에 하던 일: <b>used to + 동사 원형</b>. 지금은 하지 않는다는 뜻이 들어 있어요.</p>', ['When I was a kid, …', '어렸을 때는 …'], `
A|You play the guitar really well.|기타 정말 잘 치네요.
B|Thanks. I used to play in a band.|고마워요. 예전에 밴드에서 연주했어요.
A|Really? Why did you stop?|정말요? 왜 그만뒀어요?
B|I got busy with work.|일이 바빠졌어요.
A*|When I was a kid, I used to play the piano.|저는 어렸을 때 피아노를 쳤어요.
B|You should start again!|다시 시작해 봐요!`),
    E('B1 3과 · What are you going to do?', '<p>정해 둔 계획은 <b>be going to</b>, 지금 막 정한 일은 <b>will</b>.</p><p>가까운 약속은 현재진행형으로도 말해요: I\'m meeting Tom tonight.</p>', ['I\'m thinking of …ing', '~할까 생각 중이에요'], `
A|What are you going to do this weekend?|이번 주말에 뭐 할 거예요?
B|I'm going to visit my parents.|부모님 댁에 갈 거예요.
A|That sounds nice. How will you get there?|좋네요. 거기까지 어떻게 가요?
B|I'm thinking of taking the train.|기차를 탈까 생각 중이에요.
A*|I'll drive you to the station if you want.|원하면 역까지 태워 줄게요.
B|That's so kind of you. Thanks!|정말 친절하네요. 고마워요!`),
    E('B1 4과 · If it rains…', '<p>있을 법한 일: <b>If + 현재형, will + 동사</b>.</p><p>if 쪽에는 will을 쓰지 않아요: If it <b>rains</b> (O) / If it will rain (X).</p>', ['Just in case, …', '혹시 모르니까 …'], `
A|Are we still going on a picnic tomorrow?|내일 소풍 그대로 가는 거죠?
B|Yes, but if it rains, we'll go to the museum instead.|네, 그런데 비가 오면 대신 박물관에 가요.
A|Good idea. Should I bring anything?|좋은 생각이에요. 뭐 가져갈까요?
B|If you have a big blanket, bring it.|큰 돗자리가 있으면 가져와요.
A*|Just in case, I'll bring an umbrella too.|혹시 모르니까 우산도 가져갈게요.
B|Great. See you at ten.|좋아요. 10시에 봐요.`),
    E('B1 5과 · If I won the lottery…', '<p>지금 사실이 아닌 상상: <b>If + 과거형, would + 동사</b>.</p><p>be동사는 주로 were: If I <b>were</b> you, …</p>', ['If I were you, I would…', '내가 너라면 ~할 거야'], `
A|What would you do if you won the lottery?|복권에 당첨되면 뭘 할 거예요?
B|I would buy a small house by the sea.|바닷가에 작은 집을 살 거예요.
A|Would you quit your job?|일은 그만둘 거예요?
B|No, I wouldn't. I like my job.|아니요, 안 그만둘 거예요. 제 일이 좋아요.
A*|If I were you, I would travel around the world.|제가 당신이라면 세계 여행을 할 거예요.
B|That would be amazing too.|그것도 정말 멋지겠네요.`),
    E('B1 6과 · What were you doing?', '<p>과거 어느 순간에 하고 있던 일은 <b>was/were + -ing</b>, 그 사이에 끼어든 일은 과거형.</p><p>I <b>was cooking</b> when the phone <b>rang</b>.</p>', ['You won\'t believe what happened.', '무슨 일이 있었는지 못 믿을걸요.'], `
A|You won't believe what happened last night.|어젯밤에 무슨 일이 있었는지 못 믿을걸요.
B|What happened?|무슨 일인데요?
A|I was walking home when I saw a fox.|집에 걸어가고 있었는데 여우를 봤어요.
B|A fox? What was it doing?|여우요? 뭘 하고 있었어요?
A*|It was eating from a trash can!|쓰레기통을 뒤져 먹고 있었어요!
B|Wow, I've never seen a fox in town.|와, 저는 동네에서 여우를 본 적이 없어요.`),
    E('B1 7과 · It was made in…', '<p>무엇이 "되었다"고 말할 때 수동태 <b>was/were + p.p.</b>.</p><p>누가 했는지는 by로: It was painted <b>by</b> my grandmother.</p>', ['It means a lot to me.', '저한테 아주 소중해요.'], `
A|What a beautiful bowl! Where did you get it?|그릇 정말 예쁘네요! 어디서 샀어요?
B|It was made by my grandfather.|할아버지가 만드셨어요.
A|Really? It looks very old.|정말요? 아주 오래돼 보여요.
B|It was made about fifty years ago.|한 50년 전에 만들어졌어요.
A*|It means a lot to me.|저한테 아주 소중해요.
B|I can see why. It's lovely.|왜 그런지 알겠어요. 정말 예뻐요.`),
    E('B1 8과 · He said that…', '<p>남의 말을 옮길 때 시제를 한 칸 뒤로: "I\'m busy." → She said she <b>was</b> busy.</p><p>부탁은 asked/told + 사람 + to 동사.</p>', ['He said (that) …', '그가 ~래요'], `
A|Mina, Tom called while you were out.|미나야, 너 없을 때 톰이 전화했어.
B|Oh, what did he say?|아, 뭐래?
A|He said he would be late tomorrow.|내일 늦을 거래.
B|Did he say why?|왜 그런지 말했어?
A*|He said he had a doctor's appointment.|병원 예약이 있대.
B|I see. Thanks for telling me.|그렇구나. 말해 줘서 고마워.`),
    E('B1 9과 · You should…', '<p>충고할 때 <b>should / ought to</b> + 동사. 더 부드럽게는 <b>Why don\'t you…?</b></p><p>강한 충고는 <b>had better</b>: You\'d better hurry.</p>', ['Why don\'t you…?', '~하는 게 어때요?'], `
A|I can't sleep well these days.|요즘 잠을 잘 못 자요.
B|You should stop drinking coffee in the afternoon.|오후에는 커피를 그만 마시는 게 좋아요.
A|But I really need it at work.|그런데 일할 때 정말 필요해요.
B|Why don't you try tea instead?|대신 차를 마셔 보는 게 어때요?
A*|Maybe I ought to go to bed earlier too.|저도 좀 더 일찍 자야 할 것 같아요.
B|Yes, and you'd better put your phone away.|네, 그리고 휴대폰은 치워 두는 게 좋겠어요.`),
    E('B1 10과 · I\'d like to return this', '<p>공손하게 불만을 말할 때: <b>I\'m afraid…</b>, <b>I\'d like to…</b>, <b>Could you…?</b></p>', ['I\'m afraid there\'s a problem with…', '죄송하지만 ~에 문제가 있어요'], `
A|Excuse me. I'm afraid there's a problem with this jacket.|실례합니다. 죄송하지만 이 재킷에 문제가 있어요.
B|Oh, I'm sorry. What's wrong with it?|아, 죄송합니다. 무엇이 문제인가요?
A|The zipper is broken. I'd like to return it.|지퍼가 고장 났어요. 반품하고 싶어요.
B|Do you have the receipt?|영수증 있으세요?
A*|Yes, here it is. I bought it on Monday.|네, 여기요. 월요일에 샀어요.
B|No problem. Would you like a refund or an exchange?|문제없습니다. 환불해 드릴까요, 교환해 드릴까요?`),
    E('B1 11과 · Tell me about yourself', '<p>면접에서는 현재완료로 경력을 말해요: I <b>have worked</b> as a designer for three years.</p><p>장점은 <b>I\'m good at…</b>, <b>I\'m used to…</b></p>', ['I\'m good at …ing', '~하는 걸 잘해요'], `
A|So, tell me about yourself.|그럼 자기소개를 해 주세요.
B|I've worked as a designer for three years.|3년 동안 디자이너로 일했어요.
A|Why do you want to work here?|왜 여기서 일하고 싶어요?
B|I love your products, and I want to learn more.|여기 제품을 정말 좋아하고 더 배우고 싶어요.
A*|What are you good at?|무엇을 잘해요?
B|I'm good at working with people, and I'm used to tight deadlines.|사람들과 함께 일하는 걸 잘하고, 빠듯한 마감에도 익숙해요.`),
    E('B1 12과 · At the doctor\'s', '<p>증상을 말할 때 <b>I\'ve had … for</b> (기간): I\'ve had a cough for a week.</p><p>얼마나 오래인지 물을 때 <b>How long have you…?</b></p>', ['How long have you had…?', '~한 지 얼마나 됐어요?'], `
A|What seems to be the problem?|어디가 불편하세요?
B|I've had a sore throat for three days.|사흘째 목이 아파요.
A|Do you have a fever?|열이 있나요?
B|Yes, a little. And I feel tired all the time.|네, 조금요. 그리고 계속 피곤해요.
A*|It's probably a cold. Drink lots of water and get some rest.|아마 감기일 거예요. 물을 많이 마시고 푹 쉬세요.
B|Thank you, doctor. Should I come back next week?|고맙습니다, 선생님. 다음 주에 다시 와야 하나요?`)
  ] });
})();
