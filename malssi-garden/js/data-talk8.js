// 생활 회화 B1·B2 코스 다섯째 묶음 (말씨정원, 영어): 49~60과.
// 앞 과와 겹치지 않게, 낯선 사람에게 부탁·정식 불만·통화 문제·직업 이야기·늦음 알리기·제안에 끼기·설문·큰 결정·회의·확인·화제 바꾸기·건배를 직접 지었다.
// 과마다 학습 포인트 하나와 "자주 쓰는 표현" 하나를 함께 배운다. 대화 줄 형식은 data-conv.js 와 같다.
(function () {
  function E(title, point, ex, dlg) {
    var rule = point + '<div class="ono"><span>자주 쓰는 표현</span><b class="lang-en">' + ex[0] + '</b><small>' + ex[1] + '</small></div>';
    return { title: title, rule: rule, dlg: dlg };
  }

  window.LANGS.en.units.push({ title: '생활 회화 B1·B2 (49~60과)', level: 'CO', stages: [
    E('49과 · Is this seat taken?', '<p>낯선 사람에게 짧게 부탁할 때: <b>Is this seat taken?</b>, <b>Would you mind …ing?</b>, <b>Could you keep an eye on …?</b></p>', ['Could you keep an eye on my bag?', '제 가방 좀 봐 주시겠어요?'], `
A|Excuse me, is this seat taken?|실례지만 여기 자리 있어요?
B|No, go ahead.|아니요, 앉으세요.
A|Thanks. Would you mind moving your coat a little?|고마워요. 코트를 조금만 옮겨 주시겠어요?
B|Oh, sorry. Here you go.|아, 죄송해요. 여기요.
A*|Could you keep an eye on my bag? I need to grab a coffee.|가방 좀 봐 주시겠어요? 커피 좀 사 올게요.
B|Sure, no problem.|그럼요, 괜찮아요.`),
E('50과 · I\'d like to make a complaint', '<p>정식으로 불만을 말할 때: <b>I\'d like to make a complaint.</b>, <b>This isn\'t what I ordered.</b>, <b>What can you do about it?</b></p>', ['What can you do about it?', '어떻게 해 주실 수 있나요?'], `
A|Hello, I'd like to make a complaint about my order.|안녕하세요, 주문한 물건 때문에 불만을 말씀드리고 싶어요.
B|I'm sorry to hear that. What's the problem?|죄송합니다. 무슨 문제인가요?
A|I ordered a gray sofa, but you delivered a bright orange one.|회색 소파를 주문했는데 밝은 주황색이 왔어요.
B|I apologize for the mistake. Let me check your order.|실수해서 죄송합니다. 주문을 확인해 볼게요.
A*|This isn't what I ordered. What can you do about it?|제가 주문한 게 아니에요. 어떻게 해 주실 수 있나요?
B|We'll pick it up tomorrow and deliver the gray one on Friday at no extra cost.|내일 가져가고 금요일에 회색 소파를 추가 요금 없이 보내 드릴게요.`),
    E('51과 · Can you hear me?', '<p>통화가 잘 안될 때: <b>Can you hear me?</b>, <b>You\'re breaking up.</b>, <b>I\'ll call you back.</b></p>', ['You\'re breaking up.', '소리가 끊겨요.'], `
A|Hello? Can you hear me?|여보세요? 제 말 들려요?
B|Yes, but you're breaking up a little.|네, 그런데 소리가 조금 끊겨요.
A|Sorry, I'm on the train. Is this better?|미안해요, 기차 안이에요. 이제 괜찮아요?
B|Not really. I missed what you said about Friday.|별로요. 금요일 얘기를 못 들었어요.
A*|I'll call you back when I get off the train.|기차에서 내리면 다시 걸게요.
B|Okay, talk to you soon.|알았어요, 이따 통화해요.`),
    E('52과 · What do you do?', '<p>직업을 이야기할 때: <b>What do you do?</b>, <b>I work in …</b>, <b>What\'s the best part of your job?</b></p>', ['What\'s the best part of your job?', '일에서 제일 좋은 점이 뭐예요?'], `
A|So, what do you do?|그래서, 무슨 일 하세요?
B|I work in a children's hospital. I'm a nurse.|어린이 병원에서 일해요. 간호사예요.
A|That must be tiring.|힘들겠네요.
B|It is, but I love it.|힘들죠. 그래도 정말 좋아요.
A*|What's the best part of your job?|일에서 제일 좋은 점이 뭐예요?
B|Seeing kids go home healthy.|아이들이 건강해져서 집에 가는 걸 볼 때요.`),
    E('53과 · I\'m running late', '<p>늦는다고 알릴 때: <b>I\'m running late.</b>, <b>I\'ll be there in ten minutes.</b>, <b>Go ahead without me.</b></p>', ['Go ahead without me.', '저 없이 먼저 시작하세요.'], `
A|Hi, it's me. I'm running late, sorry.|여보세요, 저예요. 늦을 것 같아요, 미안해요.
B|No worries. What happened?|괜찮아요. 무슨 일이에요?
A|There's an accident on the highway, and traffic isn't moving.|고속도로에 사고가 나서 차가 안 움직여요.
B|How long do you think you'll be?|얼마나 걸릴 것 같아요?
A*|At least twenty minutes. Go ahead without me.|적어도 20분이요. 저 없이 먼저 시작하세요.
B|Okay. We'll save you a seat.|알았어요. 자리 맡아 둘게요.`),
E('54과 · Count me in!', '<p>제안에 낄 때와 빠질 때: <b>Count me in!</b>, <b>I\'m up for it.</b>, <b>I think I\'ll pass.</b></p>', ['I think I\'ll pass.', '저는 빠질게요.'], `
A|We're going to the flea market on Saturday. Want to come?|토요일에 벼룩시장 가는데 같이 갈래요?
B|Count me in! I need a new lamp.|저도 갈래요! 새 스탠드가 필요하거든요.
A|On Sunday, we're trying the new board game café.|일요일엔 새로 생긴 보드게임 카페에 가 볼 거예요.
B|I'm up for it. What time?|좋아요, 갈게요. 몇 시예요?
A*|Around two. Minji is coming too.|2시쯤이요. 민지도 와요.
B|Great. But I think I'll pass on dinner after. I'm trying to save money this week.|좋아요. 그런데 끝나고 저녁은 빠질게요. 이번 주엔 돈을 좀 아끼려고요.`),
E('55과 · Could I ask you a few questions?', '<p>설문이나 의견을 물을 때: <b>Could I ask you a few questions?</b>, <b>How often do you …?</b>, <b>On a scale of one to ten, …</b></p>', ['On a scale of one to ten, …', '1에서 10까지 점수로 매기면 ~'], `
A|Excuse me, could I ask you a few questions? I'm doing a survey about the park.|실례합니다, 몇 가지 여쭤봐도 될까요? 공원에 대해 설문을 하고 있어요.
B|Sure, go ahead.|네, 하세요.
A|How often do you come here?|여기 얼마나 자주 오세요?
B|About three times a week, usually in the morning.|일주일에 세 번쯤이요, 주로 아침에요.
A*|On a scale of one to ten, how happy are you with the park?|1에서 10까지 점수로 매기면 공원에 얼마나 만족하세요?
B|I'd say seven. It needs more benches.|7점이요. 벤치가 더 있어야 해요.`),
    E('56과 · On the one hand…', '<p>장단점을 따져 말할 때: <b>On the one hand, …</b>, <b>On the other hand, …</b>, <b>The thing is, …</b></p>', ['The thing is, …', '문제는 ~라는 거예요'], `
A|I'm thinking of quitting my job to study abroad.|일 그만두고 유학 갈까 생각 중이에요.
B|That's a big decision. How do you feel about it?|큰 결정이네요. 기분은 어때요?
A|On the one hand, it's a great chance to grow.|한편으로는 성장할 좋은 기회예요.
B|And on the other hand?|그럼 다른 한편으로는요?
A*|The thing is, I'd lose a stable income for two years.|문제는 2년 동안 안정된 수입이 없어진다는 거예요.
B|Maybe you could look for a scholarship first.|먼저 장학금을 알아보는 건 어때요?`),
    E('57과 · Let\'s get started', '<p>회의를 이끌 때: <b>Let\'s get started.</b>, <b>First on the agenda is …</b>, <b>To sum up, …</b></p>', ['To sum up, …', '정리하자면 ~'], `
A|Okay, everyone's here. Let's get started.|자, 다 오셨네요. 시작할게요.
B|What's first on the agenda?|첫 번째 안건이 뭐예요?
A|First on the agenda is the summer festival budget.|첫 안건은 여름 축제 예산이에요.
B|We spent too much on decorations last year.|작년엔 장식에 너무 많이 썼어요.
A*|To sum up, we'll cut decorations and spend more on food.|정리하자면 장식은 줄이고 음식에 더 쓰는 거예요.
B|Sounds good. Let's move on to the next item.|좋아요. 다음 안건으로 넘어가요.`),
    E('58과 · Just to clarify', '<p>내용을 한 번 더 확인할 때: <b>Just to clarify, …</b>, <b>So that\'s …, right?</b>, <b>Let me make sure I\'ve got this right.</b></p>', ['Just to clarify, …', '확실히 해 두자면 ~'], `
A|The training starts at nine in Room 3.|교육은 9시에 3번 방에서 시작해요.
B|Just to clarify, is that this Thursday or next Thursday?|확실히 해 두자면, 이번 목요일이에요, 다음 목요일이에요?
A|This Thursday.|이번 목요일이요.
B|And we need to bring our laptops, right?|그리고 노트북을 가져가야 하죠?
A*|Yes, fully charged.|네, 완전히 충전해서요.
B|Let me make sure I've got this right: Thursday, nine, Room 3, laptop.|제대로 알았는지 볼게요. 목요일, 9시, 3번 방, 노트북.`),
    E('59과 · That reminds me', '<p>화제를 바꿀 때: <b>That reminds me, …</b>, <b>By the way, …</b>, <b>Speaking of …</b></p>', ['That reminds me, …', '그러고 보니 ~'], `
A|I made kimchi stew last night. It was too spicy!|어젯밤에 김치찌개를 끓였는데 너무 매웠어요!
B|Speaking of food, have you tried the new Thai place?|음식 얘기가 나와서 말인데, 새 태국 식당 가 봤어요?
A|Not yet. Is it good?|아직요. 맛있어요?
B|It's amazing. That reminds me, it's Jun's birthday on Friday.|정말 맛있어요. 그러고 보니 금요일이 준이 생일이에요.
A*|Oh, we could take him there!|아, 거기 데려가면 되겠네요!
B|Perfect. Oh, by the way, Minji wants to come too.|딱이네요. 아, 그건 그렇고 민지도 오고 싶대요.`),
    E('60과 · Cheers to that!', '<p>축하 자리에서 건배할 때: <b>I\'d like to make a toast.</b>, <b>Here\'s to …!</b>, <b>Cheers!</b></p>', ['Here\'s to …!', '~를 위하여!'], `
A|Could I have everyone's attention, please?|잠시 주목해 주시겠어요?
B|Go ahead!|하세요!
A|I'd like to make a toast to Hana, who's retiring after thirty years.|삼십 년 만에 은퇴하는 하나 씨를 위해 건배를 제안하고 싶어요.
B|She's been the heart of this office.|하나 씨는 이 사무실의 중심이었죠.
A*|Here's to Hana and her next adventure!|하나 씨와 하나 씨의 새로운 도전을 위하여!
B|Cheers to that!|위하여!`)
  ] });
})();
