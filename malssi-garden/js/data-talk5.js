// 생활 회화 B1·B2 코스 둘째 묶음 (말씨정원, 영어): 13~24과.
// 앞 과(A2 1~24과, B1·B2 1~12과)와 겹치지 않는 장면으로, 사과·거절·설득·위로처럼 마음을 전하는 말을 직접 지었다.
// 과마다 학습 포인트 하나와 "자주 쓰는 표현" 하나를 함께 배운다. 대화 줄 형식은 data-conv.js 와 같다.
(function () {
  function E(title, point, ex, dlg) {
    var rule = point + '<div class="ono"><span>자주 쓰는 표현</span><b class="lang-en">' + ex[0] + '</b><small>' + ex[1] + '</small></div>';
    return { title: title, rule: rule, dlg: dlg };
  }

  window.LANGS.en.units.push({ title: '생활 회화 B1·B2 (13~24과)', level: 'CO', stages: [
    E('13과 · I\'m so sorry', '<p>진심으로 사과할 때: <b>I\'m so sorry for …ing</b> / <b>I shouldn\'t have …</b></p><p>받아 줄 때: <b>Don\'t worry about it.</b> / <b>It happens.</b></p>', ['It won\'t happen again.', '다시는 그러지 않을게요.'], `
A|I'm so sorry for being late again.|또 늦어서 정말 미안해요.
B|What happened this time?|이번엔 무슨 일이었어요?
A|I missed my bus. I should have left earlier.|버스를 놓쳤어요. 더 일찍 나왔어야 했는데요.
B|Well, the movie hasn't started yet.|뭐, 영화는 아직 시작 안 했어요.
A*|It won't happen again, I promise.|다시는 안 그럴게요, 약속해요.
B|Don't worry about it. Let's get some popcorn.|신경 쓰지 마요. 팝콘이나 사요.`),
    E('14과 · I\'m afraid I can\'t', '<p>부드럽게 거절할 때: <b>I\'m afraid I can\'t …</b>, <b>I\'d love to, but …</b></p><p>대신 다른 걸 제안하면 더 좋아요: <b>How about …?</b></p>', ['Maybe another time.', '다음에 해요.'], `
A|Would you like to come to my party on Saturday?|토요일 제 파티에 올래요?
B|I'd love to, but I'm afraid I can't.|정말 가고 싶은데 못 갈 것 같아요.
A|Oh, that's a shame. Are you busy?|아, 아쉽네요. 바빠요?
B|My parents are visiting this weekend.|이번 주말에 부모님이 오세요.
A*|No problem. Maybe another time.|괜찮아요. 다음에 해요.
B|How about lunch next week instead?|대신 다음 주에 점심 어때요?`),
    E('15과 · Have you heard the news?', '<p>소식을 전할 때: <b>Have you heard …?</b>, <b>Apparently, …</b> (듣자 하니), <b>According to …</b></p>', ['No way!', '말도 안 돼!'], `
A|Have you heard the news about the old cinema?|옛날 영화관 소식 들었어요?
B|No, what happened?|아니요, 무슨 일이에요?
A|Apparently, it's going to close next month.|듣자 하니 다음 달에 문을 닫는대요.
B|No way! I grew up watching movies there.|말도 안 돼요! 저는 거기서 영화 보면서 자랐는데요.
A*|According to the paper, they're building apartments.|신문에 따르면 아파트를 짓는대요.
B|That's really sad. We should go one last time.|정말 슬프네요. 마지막으로 한 번 가 봐요.`),
    E('16과 · What did you think of it?', '<p>영화·책 이야기할 때: <b>What did you think of …?</b> 대답은 <b>It was …</b> / <b>I found it …</b></p>', ['It\'s worth watching.', '볼 만해요.'], `
A|I saw the new movie last night.|어젯밤에 새 영화 봤어요.
B|What did you think of it?|어땠어요?
A|I found it a bit slow, but the ending was amazing.|조금 느렸는데 결말이 정말 놀라웠어요.
B|I heard the actors were great.|배우들이 훌륭하다고 들었어요.
A*|They were. It's definitely worth watching.|맞아요. 확실히 볼 만해요.
B|Then I'll see it this weekend.|그럼 이번 주말에 볼게요.`),
    E('17과 · You should really try it', '<p>설득할 때: <b>You should really …</b>, <b>Why not …?</b>, <b>Trust me, …</b></p><p>이유를 덧붙이면 더 설득력 있어요: <b>It\'s much … than …</b></p>', ['Trust me.', '믿어 봐요.'], `
A|You should really try yoga.|요가 꼭 해 봐요.
B|I don't know. I'm not very flexible.|글쎄요. 저는 몸이 별로 유연하지 않아요.
A|That's exactly why you should try it.|그래서 해 봐야 하는 거예요.
B|Isn't it boring?|지루하지 않아요?
A*|Trust me, it's much more fun than it looks.|믿어 봐요, 보기보다 훨씬 재미있어요.
B|Okay, I'll come to one class with you.|좋아요, 한 번만 같이 가 볼게요.`),
    E('18과 · Can you do better?', '<p>값을 깎을 때: <b>Can you do better than that?</b>, <b>Is that your best price?</b>, <b>If I buy two, …?</b></p>', ['It\'s a deal.', '그렇게 해요.'], `
A|How much is this lamp?|이 등은 얼마예요?
B|It's forty dollars.|40달러예요.
A|That's a bit expensive. Can you do better?|조금 비싸네요. 좀 깎아 줄 수 있어요?
B|I can give it to you for thirty-five.|35달러에 드릴게요.
A*|If I buy two, will you make it sixty?|두 개 사면 60달러에 해 줄래요?
B|All right, it's a deal.|좋아요, 그렇게 해요.`),
    E('19과 · Let\'s plan our trip', '<p>함께 계획 세울 때: <b>Why don\'t we …?</b>, <b>Shall we …?</b>, <b>It depends on …</b></p>', ['Sounds like a plan.', '좋은 계획이네요.'], `
A|Where shall we go for our summer trip?|여름 여행 어디로 갈까요?
B|Why don't we go to the mountains this time?|이번엔 산으로 가는 게 어때요?
A|Good idea. How long should we stay?|좋아요. 얼마나 있을까요?
B|It depends on the weather, but maybe four days.|날씨에 따라 다르겠지만 나흘쯤이요.
A*|I'll look for a cabin with a view.|경치 좋은 오두막을 찾아볼게요.
B|Sounds like a plan.|좋은 계획이네요.`),
    E('20과 · Could you do me a favor?', '<p>동료에게 부탁할 때: <b>Could you do me a favor?</b>, <b>Would it be possible to …?</b></p><p>고마움은 <b>I owe you one.</b></p>', ['I owe you one.', '신세 졌어요.'], `
A|Could you do me a favor?|부탁 하나 들어줄 수 있어요?
B|Sure, what is it?|그럼요, 뭔데요?
A|Would it be possible to cover my shift on Friday?|금요일 근무를 대신해 줄 수 있을까요?
B|I think so. What's the occasion?|될 것 같아요. 무슨 일 있어요?
A*|My younger sister is getting married.|여동생이 결혼해요.
B|Congratulations! Of course I'll do it.|축하해요! 당연히 해 줄게요.
A|Thank you so much. I owe you one.|정말 고마워요. 신세 졌어요.`),
    E('21과 · Can I give you some feedback?', '<p>조심스럽게 의견을 줄 때: <b>Can I give you some feedback?</b>, <b>Maybe you could …</b>, <b>Overall, …</b></p>', ['Thanks for the tip.', '조언 고마워요.'], `
A|Can I give you some feedback on your presentation?|발표에 대해 의견 좀 말해도 될까요?
B|Of course. Please be honest.|물론이죠. 솔직하게 말해 주세요.
A|Overall, it was very clear and well organized.|전체적으로 아주 분명하고 잘 짜여 있었어요.
B|Thanks. Was there anything I could improve?|고마워요. 고칠 점은 있었어요?
A*|Maybe you could speak a little more slowly.|조금만 더 천천히 말하면 좋겠어요.
B|Thanks for the tip. I'll practice that.|조언 고마워요. 연습해 볼게요.`),
    E('22과 · That must be hard', '<p>위로할 때: <b>That must be hard.</b>, <b>I\'m here for you.</b>, <b>Is there anything I can do?</b></p>', ['I\'m here for you.', '내가 곁에 있을게요.'], `
A|You look tired. Is everything okay?|피곤해 보여요. 괜찮아요?
B|Not really. My dog has been sick all week.|별로요. 우리 개가 일주일 내내 아팠어요.
A|Oh no. That must be hard.|저런. 정말 힘들겠어요.
B|The vet says he'll get better, but I'm worried.|수의사는 나을 거라는데 걱정돼요.
A*|I'm here for you. Is there anything I can do?|내가 곁에 있을게요. 뭐 도와줄 거 있어요?
B|Thanks. Just talking helps a lot.|고마워요. 이렇게 이야기만 해도 큰 힘이 돼요.`),
    E('23과 · Congratulations!', '<p>좋은 소식을 축하할 때: <b>Congratulations on …!</b>, <b>You deserve it.</b>, <b>I\'m so proud of you.</b></p>', ['You deserve it.', '그럴 자격이 있어요.'], `
A|Guess what? I got the job!|있잖아요, 저 합격했어요!
B|Congratulations on your new job!|새 직장 축하해요!
A|Thanks! I start next Monday.|고마워요! 다음 주 월요일부터 시작해요.
B|You worked so hard for this. You deserve it.|이것 때문에 정말 열심히 했잖아요. 그럴 자격이 있어요.
A*|Let's celebrate this weekend.|이번 주말에 축하하러 가요.
B|Great idea. Dinner is on me!|좋아요. 저녁은 제가 살게요!`),
    E('24과 · Let\'s keep in touch', '<p>오랜만에 만나거나 헤어질 때: <b>Long time no see!</b>, <b>What have you been up to?</b>, <b>Let\'s keep in touch.</b></p>', ['Long time no see!', '오랜만이에요!'], `
A|Long time no see! How have you been?|오랜만이에요! 어떻게 지냈어요?
B|Great! What have you been up to?|잘 지냈어요! 요즘 뭐 하고 지냈어요?
A|I've been busy with my new business.|새로 시작한 사업 때문에 바빴어요.
B|That's exciting. We should catch up properly.|멋지네요. 제대로 한번 만나서 이야기해요.
A*|Definitely. Here's my new number.|좋아요. 여기 제 새 번호예요.
B|Thanks. Let's keep in touch this time.|고마워요. 이번엔 꼭 연락하고 지내요.`)
  ] });
})();
