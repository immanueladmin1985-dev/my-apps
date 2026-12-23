// 생활 회화 B1·B2 코스 넷째 묶음 (말씨정원, 영어): 37~48과.
// 앞 과와 겹치지 않게, 묘사·순서 설명·생각할 시간 벌기·계산·허락·병가·기기 문제·도움 건네기·여행 이야기·조건 달기·확신 정도·감사를 직접 지었다.
// 과마다 학습 포인트 하나와 "자주 쓰는 표현" 하나를 함께 배운다. 대화 줄 형식은 data-conv.js 와 같다.
(function () {
  function E(title, point, ex, dlg) {
    var rule = point + '<div class="ono"><span>자주 쓰는 표현</span><b class="lang-en">' + ex[0] + '</b><small>' + ex[1] + '</small></div>';
    return { title: title, rule: rule, dlg: dlg };
  }

  window.LANGS.en.units.push({ title: '생활 회화 B1·B2 (37~48과)', level: 'CO', stages: [
    E('37과 · What\'s it like?', '<p>장소나 사람이 어떤지 물을 때: <b>What\'s it like?</b>, <b>What is he like?</b> / 대답: <b>It\'s quiet but a bit expensive.</b></p>', ['What\'s it like?', '거긴 어때요?'], `
A|I heard you moved to Busan. What's it like?|부산으로 이사했다면서요. 거긴 어때요?
B|It's lively, and the beaches are amazing.|활기차고 바다가 정말 멋져요.
A|What are your neighbors like?|이웃들은 어때요?
B|They're friendly, but a bit noisy on weekends.|친절한데 주말엔 좀 시끄러워요.
A*|Do you miss Seoul?|서울이 그리워요?
B|Sometimes, but I don't miss the traffic.|가끔요. 그래도 막히는 길은 안 그리워요.`),
    E('38과 · First, you…', '<p>순서대로 설명할 때: <b>First, …</b>, <b>Then …</b>, <b>After that, …</b>, <b>Finally, …</b></p>', ['That\'s all there is to it.', '그게 전부예요.'], `
A|Your kimchi pancakes are delicious. How do you make them?|김치전 정말 맛있어요. 어떻게 만들어요?
B|First, you chop the kimchi into small pieces.|먼저 김치를 잘게 썰어요.
A|Then you mix it with flour and water?|그다음에 밀가루랑 물이랑 섞어요?
B|Right. After that, you fry it in a hot pan with oil.|맞아요. 그다음 기름 두른 뜨거운 팬에 부쳐요.
A*|How long do you cook each side?|한 면을 얼마나 익혀요?
B|About three minutes, until it's golden. That's all there is to it.|노릇해질 때까지 3분쯤이요. 그게 전부예요.`),
    E('39과 · Let me think about it', '<p>바로 답하기 어려울 때: <b>Let me think about it.</b>, <b>Can I get back to you?</b>, <b>That\'s a good question.</b></p>', ['Can I get back to you?', '나중에 다시 말씀드려도 될까요?'], `
A|Would you like to lead the new project?|새 프로젝트를 맡아 볼래요?
B|Wow, that's a big offer. Let me think about it.|와, 큰 제안이네요. 생각해 볼게요.
A|Of course. Is there anything you're worried about?|물론이죠. 걱정되는 거 있어요?
B|That's a good question. I'm not sure I have enough time.|좋은 질문이에요. 시간이 충분할지 모르겠어요.
A*|We could give you some help with your other tasks.|다른 일은 도와줄 수 있어요.
B|That helps. Can I get back to you by Friday?|그럼 좋겠네요. 금요일까지 다시 말씀드려도 될까요?`),
    E('40과 · It\'s on me', '<p>계산할 때: <b>It\'s on me.</b>, <b>Let\'s split the bill.</b>, <b>You got it last time.</b></p>', ['Let\'s split the bill.', '반씩 내요.'], `
A|That was a great dinner. Let's split the bill.|저녁 정말 맛있었어요. 반씩 내요.
B|No, it's on me tonight.|아니에요, 오늘은 제가 살게요.
A|Are you sure? You paid last time too.|정말요? 지난번에도 냈잖아요.
B|It's fine. You helped me move last weekend.|괜찮아요. 지난 주말에 이사 도와줬잖아요.
A*|Then the coffee is on me.|그럼 커피는 제가 살게요.
B|Deal!|좋아요!`),
    E('41과 · Do you mind if…?', '<p>허락을 구할 때: <b>Do you mind if I …?</b>, <b>Is it okay if I …?</b> / 대답: <b>Not at all.</b> (괜찮다는 뜻)</p>', ['Not at all.', '전혀요, 괜찮아요.'], `
A|Do you mind if I open the window?|창문 좀 열어도 될까요?
B|Not at all. It's a bit stuffy in here.|전혀요. 여기 좀 답답하네요.
A|Is it okay if I charge my phone here too?|여기서 휴대폰 충전해도 될까요?
B|Sure, the outlet is behind the sofa.|그럼요, 콘센트가 소파 뒤에 있어요.
A*|Thanks. You're very kind.|고마워요. 정말 친절하시네요.
B|Make yourself at home.|편하게 계세요.`),
    E('42과 · I\'m not feeling well', '<p>몸이 안 좋아 연락할 때: <b>I\'m not feeling well.</b>, <b>I won\'t be able to come in today.</b>, <b>I\'ll keep you posted.</b></p>', ['I\'ll keep you posted.', '상황 계속 알려 드릴게요.'], `
A|Hi, it's Mina. I'm sorry, but I'm not feeling well.|안녕하세요, 미나예요. 죄송한데 몸이 안 좋아요.
B|Oh no. What's wrong?|저런. 어디가 안 좋아요?
A|I have a high fever. I won't be able to come in today.|열이 많이 나요. 오늘 출근을 못 할 것 같아요.
B|Don't worry. Just rest and see a doctor.|걱정 말고 쉬면서 병원에 가 봐요.
A*|I'll keep you posted about tomorrow.|내일은 어떨지 계속 알려 드릴게요.
B|Thanks. Get well soon.|고마워요. 빨리 나아요.`),
    E('43과 · It\'s not working', '<p>기기가 고장 났을 때: <b>It\'s not working.</b>, <b>It keeps …ing</b>, <b>Have you tried …ing?</b></p>', ['Have you tried turning it off and on?', '껐다 켜 봤어요?'], `
A|My laptop isn't working properly.|노트북이 제대로 안 돼요.
B|What's the problem?|뭐가 문제예요?
A|It keeps freezing when I open a video.|영상을 열면 자꾸 멈춰요.
B|Have you tried turning it off and on?|껐다 켜 봤어요?
A*|Yes, twice, but nothing changed.|네, 두 번이나요. 그래도 그대로예요.
B|Then let me check if it needs an update.|그럼 업데이트가 필요한지 볼게요.`),
E('44과 · Do you need a hand?', '<p>도움을 건넬 때: <b>Do you need a hand?</b>, <b>Let me get the door for you.</b> / 괜찮다고 할 때: <b>I\'ve got it, thanks.</b></p>', ['Let me get the door for you.', '문 열어 드릴게요.'], `
A|Those boxes look heavy. Do you need a hand?|상자들이 무거워 보이네요. 좀 도와줄까요?
B|That would be great. They're full of books.|그러면 정말 좋죠. 책이 가득 들었어요.
A|Let me get the door for you first.|먼저 문 열어 드릴게요.
B|Thanks. Could you take the small one?|고마워요. 작은 거 들어 줄 수 있어요?
A*|Sure. Where should I put it?|그럼요. 어디에 둘까요?
B|On the desk, please. I've got the rest, thanks.|책상 위에요. 나머진 제가 할게요, 고마워요.`),
    E('45과 · How was your trip?', '<p>여행 이야기를 할 때: <b>How was your trip?</b>, <b>The highlight was …</b>, <b>If you ever go, …</b></p>', ['The highlight was …', '가장 좋았던 건 ~예요'], `
A|Welcome back! How was your trip to Jeju?|돌아왔네요! 제주 여행 어땠어요?
B|It was wonderful. The highlight was climbing Hallasan.|정말 좋았어요. 한라산 오른 게 제일 좋았어요.
A|How long did it take?|얼마나 걸렸어요?
B|About nine hours there and back. My legs still hurt.|오가는 데 아홉 시간쯤이요. 아직 다리가 아파요.
A*|I've always wanted to go.|저도 늘 가 보고 싶었어요.
B|If you ever go, start early in the morning.|혹시 가게 되면 아침 일찍 출발해요.`),
E('46과 · It depends', '<p>조건에 따라 답할 때: <b>It depends on …</b>, <b>If …, then …</b>, <b>Either way, …</b></p>', ['Either way, …', '어느 쪽이든 ~'], `
A|Are you going to take the job in Busan?|부산에 있는 그 일자리 갈 거예요?
B|It depends on the salary.|월급에 달렸어요.
A|What if they offer you more than you make now?|지금보다 더 준다고 하면요?
B|If they do, then I'll probably say yes.|그러면 아마 하겠다고 할 거예요.
A*|But you'd have to move away from your family.|그래도 가족과 떨어져 이사해야 하잖아요.
B|True. Either way, I'll decide by the end of the month.|맞아요. 어느 쪽이든 이달 말까지 정할 거예요.`),
    E('47과 · As far as I know', '<p>확실한 정도를 말할 때: <b>I\'m sure …</b>, <b>As far as I know, …</b>, <b>I\'m not a hundred percent sure.</b></p>', ['As far as I know, …', '제가 알기로는 ~'], `
A|Is the museum open on Mondays?|박물관이 월요일에도 여나요?
B|As far as I know, it's closed on Mondays.|제가 알기로는 월요일엔 쉬어요.
A|Are you sure? I want to go tomorrow.|확실해요? 내일 가고 싶거든요.
B|I'm not a hundred percent sure. Let's check online.|백 퍼센트 확실하진 않아요. 인터넷으로 확인해 봐요.
A*|Here it is. You're right, it's closed.|여기 있네요. 맞아요, 쉬어요.
B|Then how about going on Tuesday?|그럼 화요일에 가면 어때요?`),
    E('48과 · I can\'t thank you enough', '<p>깊이 감사할 때: <b>I can\'t thank you enough.</b>, <b>I really appreciate it.</b>, <b>It means a lot to me.</b></p>', ['I can\'t thank you enough.', '뭐라고 감사해야 할지 모르겠어요.'], `
A|Thank you for looking after my cat while I was away.|제가 없는 동안 고양이 돌봐 줘서 고마워요.
B|It was my pleasure. She's very sweet.|제가 좋았어요. 정말 순하더라고요.
A|I can't thank you enough. I brought you something.|정말 뭐라고 감사해야 할지요. 뭘 좀 사 왔어요.
B|You didn't have to do that!|그러지 않아도 됐는데!
A*|I really appreciate it. It means a lot to me.|정말 고마워요. 저한테는 정말 큰일이었어요.
B|Anytime. That's what neighbors are for.|언제든지요. 이웃 좋다는 게 그거죠.`)
  ] });
})();
