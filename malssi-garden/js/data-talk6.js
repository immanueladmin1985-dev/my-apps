// 생활 회화 B1·B2 코스 셋째 묶음 (말씨정원, 영어): 25~36과.
// 앞 과와 겹치지 않게, 대화를 이어 가고 마무리하는 기술(말 걸기·되묻기·끼어들기·동의와 반대·추천·놀람·칭찬·작별)을 직접 지었다.
// 과마다 학습 포인트 하나와 "자주 쓰는 표현" 하나를 함께 배운다. 대화 줄 형식은 data-conv.js 와 같다.
(function () {
  function E(title, point, ex, dlg) {
    var rule = point + '<div class="ono"><span>자주 쓰는 표현</span><b class="lang-en">' + ex[0] + '</b><small>' + ex[1] + '</small></div>';
    return { title: title, rule: rule, dlg: dlg };
  }

  window.LANGS.en.units.push({ title: '생활 회화 B1·B2 (25~36과)', level: 'CO', stages: [
    E('25과 · Have we met before?', '<p>모임에서 처음 말을 걸 때: <b>Have we met before?</b>, <b>How do you know …?</b>, <b>What brings you here?</b></p>', ['What brings you here?', '여긴 어떻게 오셨어요?'], `
A|Hi, have we met before? You look familiar.|안녕하세요, 전에 만난 적 있나요? 낯이 익어서요.
B|I don't think so. I'm Jin, by the way.|아닌 것 같아요. 저는 진이에요.
A|Nice to meet you, Jin. How do you know the host?|반가워요, 진. 주인은 어떻게 알아요?
B|We work together. What brings you here?|같이 일해요. 여긴 어떻게 오셨어요?
A*|I'm her neighbor. She makes the best cake on our street.|이웃이에요. 우리 동네에서 케이크를 제일 잘 만들어요.
B|Then I'd better try some before it's gone.|그럼 다 없어지기 전에 먹어 봐야겠네요.`),
    E('26과 · I\'m really into…', '<p>취미를 깊이 이야기할 때: <b>I\'m really into …</b>, <b>I got into it when …</b>, <b>What I like most is …</b></p>', ['How did you get into it?', '어떻게 시작하게 됐어요?'], `
A|What do you do in your free time?|쉬는 시간에 뭐 해요?
B|I'm really into rock climbing these days.|요즘 암벽 등반에 푹 빠졌어요.
A|Wow. How did you get into it?|와. 어떻게 시작하게 됐어요?
B|A friend took me to a climbing gym last year.|작년에 친구가 실내 암벽장에 데려갔어요.
A*|Isn't it scary?|무섭지 않아요?
B|A little, but what I like most is the feeling at the top.|조금요. 그래도 꼭대기에 올랐을 때 기분이 제일 좋아요.`),
    E('27과 · What do you mean by…?', '<p>잘 못 알아들었을 때: <b>Sorry, what do you mean by …?</b>, <b>Could you explain that again?</b>, <b>So you mean …?</b></p>', ['So you mean …?', '그러니까 ~라는 말이죠?'], `
A|The meeting has been pushed back.|회의가 미뤄졌어요.
B|Sorry, what do you mean by "pushed back"?|미안한데 "pushed back"이 무슨 뜻이에요?
A|It means it will happen later than planned.|계획보다 늦게 한다는 뜻이에요.
B|So you mean it's not at two anymore?|그러니까 이제 2시가 아니라는 말이죠?
A*|Exactly. It's at four now.|맞아요. 이제 4시예요.
B|Got it. Thanks for explaining.|알겠어요. 설명해 줘서 고마워요.`),
    E('28과 · Sorry to interrupt', '<p>공손하게 끼어들 때: <b>Sorry to interrupt, but …</b>, <b>Can I just add something?</b>, <b>Go ahead.</b></p>', ['Can I just add something?', '하나만 덧붙여도 될까요?'], `
A|So our plan is to finish the project by May.|그래서 5월까지 프로젝트를 끝낼 계획이에요.
B|Sorry to interrupt, but can I just add something?|끼어들어 미안한데, 하나만 덧붙여도 될까요?
A|Of course. Go ahead.|물론이죠. 말씀하세요.
B|The designer is on vacation for two weeks in April.|디자이너가 4월에 2주 동안 휴가예요.
A*|Good point. We may need more time, then.|좋은 지적이에요. 그럼 시간이 더 필요하겠네요.
B|Maybe we could aim for the middle of June.|6월 중순을 목표로 하면 어떨까요.`),
    E('29과 · I couldn\'t agree more', '<p>동의할 때: <b>I couldn\'t agree more.</b>, <b>That\'s a good point.</b> / 반대할 때: <b>I see it differently.</b>, <b>I\'m not sure about that.</b></p>', ['I see it differently.', '저는 좀 다르게 봐요.'], `
A|I think everyone should learn a second language.|누구나 외국어를 하나는 배워야 한다고 생각해요.
B|I couldn't agree more. It opens so many doors.|정말 그래요. 기회가 정말 많이 열려요.
A|Some people say it should start in kindergarten.|유치원 때부터 시작해야 한다는 사람도 있어요.
B|Hmm, I see it differently. Kids need time to play.|음, 저는 좀 다르게 봐요. 아이들은 놀 시간이 필요해요.
A*|That's a good point. Maybe through games, then?|좋은 지적이네요. 그럼 놀이로 하면 어때요?
B|That could work.|그건 괜찮을 것 같아요.`),
    E('30과 · I\'m more of a … person', '<p>취향을 말할 때: <b>I\'m more of a … person.</b>, <b>I\'d rather … than …</b>, <b>It\'s not really my thing.</b></p>', ['It\'s not really my thing.', '제 취향은 아니에요.'], `
A|Do you want to go to the beach this weekend?|이번 주말에 바다 갈래요?
B|To be honest, I'm more of a mountain person.|솔직히 저는 산을 더 좋아하는 편이에요.
A|Really? You don't like swimming?|정말요? 수영 안 좋아해요?
B|Not really. Lying in the sun isn't really my thing.|별로요. 햇볕 아래 누워 있는 건 제 취향이 아니에요.
A*|Then how about a hike with a lake at the top?|그럼 꼭대기에 호수가 있는 산은 어때요?
B|Now that sounds perfect.|그거 딱 좋네요.`),
    E('31과 · I remember when…', '<p>추억을 이야기할 때: <b>I remember when …</b>, <b>Back then, …</b>, <b>Do you remember …ing?</b></p>', ['Those were the days.', '그때가 좋았죠.'], `
A|Do you remember playing in this park as kids?|어렸을 때 이 공원에서 놀던 거 기억나요?
B|Of course! I remember when you fell off the swing.|그럼요! 당신이 그네에서 떨어졌던 거 기억나요.
A|Don't remind me. I cried for an hour.|그 얘긴 하지 마요. 한 시간이나 울었어요.
B|Back then, this park felt so big.|그때는 이 공원이 정말 커 보였어요.
A*|Those were the days.|그때가 좋았죠.
B|Let's bring our kids here next weekend.|다음 주말에 우리 아이들 데리고 와요.`),
    E('32과 · Can you recommend…?', '<p>추천을 부탁할 때: <b>Can you recommend …?</b>, <b>What would you suggest?</b> / 추천할 때: <b>You can\'t go wrong with …</b></p>', ['You can\'t go wrong with …', '~는 실패할 일이 없어요'], `
A|Can you recommend a good restaurant around here?|이 근처 괜찮은 식당 추천해 줄 수 있어요?
B|What kind of food do you like?|어떤 음식 좋아해요?
A|Anything, but nothing too spicy.|아무거나요. 너무 맵지만 않으면요.
B|You can't go wrong with the Italian place on the corner.|모퉁이 이탈리아 식당은 실패할 일이 없어요.
A*|Do I need a reservation?|예약해야 하나요?
B|On weekends, yes. It gets really busy.|주말엔 해야 해요. 정말 붐비거든요.`),
    E('33과 · You\'re kidding!', '<p>놀랐을 때: <b>You\'re kidding!</b>, <b>Are you serious?</b>, <b>I can\'t believe it!</b></p>', ['Are you serious?', '진짜예요?'], `
A|Guess who I saw at the supermarket today?|오늘 마트에서 누구 봤는지 맞혀 봐요.
B|Who?|누구요?
A|Our old teacher, Mr. Park. He's ninety now!|우리 옛날 선생님, 박 선생님이요. 이제 아흔이세요!
B|You're kidding! Is he still healthy?|말도 안 돼요! 아직 건강하세요?
A*|He told me he still swims every morning.|아직도 매일 아침 수영하신대요.
B|Are you serious? I can't believe it!|진짜요? 믿을 수가 없네요!`),
    E('34과 · My goal is to…', '<p>앞으로의 목표를 말할 때: <b>My goal is to …</b>, <b>I\'m hoping to …</b>, <b>I\'m planning on …ing</b></p>', ['Good luck with that!', '잘되길 바라요!'], `
A|What are your plans for next year?|내년 계획이 뭐예요?
B|My goal is to run a full marathon.|제 목표는 마라톤 완주예요.
A|That's ambitious! Have you run one before?|대단하네요! 전에 뛰어 본 적 있어요?
B|Only half marathons. I'm hoping to train with a club.|하프 마라톤만요. 동호회에서 훈련하고 싶어요.
A*|I'm planning on learning to cook properly.|저는 요리를 제대로 배울 계획이에요.
B|Good luck with that! Cook for me sometime.|잘되길 바라요! 언제 저한테도 해 줘요.`),
    E('35과 · That suits you', '<p>칭찬할 때: <b>I love your …</b>, <b>That color really suits you.</b> / 칭찬받을 때: <b>Thanks, that\'s kind of you.</b></p>', ['That\'s kind of you.', '그렇게 말해 줘서 고마워요.'], `
A|I love your new haircut!|새로 자른 머리 정말 예뻐요!
B|Thanks, that's kind of you.|고마워요, 그렇게 말해 줘서.
A|Short hair really suits you.|짧은 머리가 정말 잘 어울려요.
B|I was nervous about cutting it so short.|이렇게 짧게 자르는 게 걱정됐거든요.
A*|Where did you get it done?|어디서 잘랐어요?
B|At the small salon next to the bank.|은행 옆 작은 미용실에서요.`),
    E('36과 · I\'d better get going', '<p>대화를 자연스럽게 마칠 때: <b>I\'d better get going.</b>, <b>It was great talking to you.</b>, <b>Let\'s do this again soon.</b></p>', ['It was great talking to you.', '이야기 나눠서 즐거웠어요.'], `
A|Oh, look at the time. I'd better get going.|아, 시간 좀 봐요. 이제 가 봐야겠어요.
B|Already? Time flies when we talk.|벌써요? 이야기하면 시간이 금방 가네요.
A|I have an early meeting tomorrow.|내일 아침 일찍 회의가 있어요.
B|No problem. It was great talking to you.|괜찮아요. 이야기 나눠서 즐거웠어요.
A*|You too. Let's do this again soon.|저도요. 곧 또 만나요.
B|Definitely. Get home safely!|좋아요. 조심히 들어가요!`)
  ] });
})();
