// 생활 회화 A2 코스 넷째 묶음 (말씨정원, 영어): 37~48과.
// A2에서 자주 배우는 문법(already·yet·just, would like, a few·a little, 관계대명사 who·which, enjoy + -ing, decide to,
// 구동사, 부가 의문문, 즉석 결정 will, myself·yourself, as … as, good at)을 마을 대화로 직접 지었다.
// 과마다 학습 포인트 하나와 "자주 쓰는 표현" 하나를 함께 배운다. 대화 줄 형식은 data-conv.js 와 같다.
(function () {
  function E(title, point, ex, dlg) {
    var rule = point + '<div class="ono"><span>자주 쓰는 표현</span><b class="lang-en">' + ex[0] + '</b><small>' + ex[1] + '</small></div>';
    return { title: title, rule: rule, dlg: dlg };
  }

  window.LANGS.en.units.push({ title: '생활 회화 A2 · 4 (37~48과)', level: 'CO', stages: [
    E('37과 · Have you finished yet?', '<p>현재완료와 함께 쓰는 말: <b>just</b> (방금), <b>already</b> (벌써), <b>yet</b> (아직, 질문·부정문 끝에).</p><p>Have you finished <b>yet</b>? / I\'ve <b>already</b> finished. / I haven\'t started <b>yet</b>.</p>', ['Not yet.', '아직요.'], `
A|Have you finished your homework yet?|숙제 다 했니?
B|Not yet. I've just started.|아직요. 방금 시작했어요.
A|Have you eaten dinner?|저녁은 먹었니?
B|Yes, I've already eaten.|네, 벌써 먹었어요.
A*|Good. Have you fed the cat yet?|잘했다. 고양이 밥은 줬니?
B|Oh no, I haven't! I'll do it now.|아, 안 줬어요! 지금 줄게요.`),
E('38과 · Would you like to join us?', '<p>함께하자고 권할 때: <b>Would you like to</b> + 동사원형?</p><p>대답: <b>I\'d love to.</b> / <b>I\'d like to, but</b> … (거절할 때)</p>', ['I\'d love to.', '정말 좋아요.'], `
A|We're playing badminton. Would you like to join us?|우리 배드민턴 치는데 같이 칠래요?
B|I'd love to, but I'm not very good.|좋아요. 그런데 잘 못 쳐요.
A|That's okay. We're all beginners.|괜찮아요. 우리 다 초보예요.
B|Would you like to play in teams?|팀을 나눠서 할래요?
A*|Good idea. Would you like to be on my team?|좋아요. 우리 팀 할래요?
B|Sure. Let's win!|그래요. 이겨 봐요!`),
    E('39과 · A few or a little?', '<p><b>a few</b> + 셀 수 있는 것: a few <b>apples</b>, a few <b>friends</b>.</p><p><b>a little</b> + 셀 수 없는 것: a little <b>water</b>, a little <b>time</b>.</p>', ['Just a little.', '조금만요.'], `
A|Can you help me make a salad?|샐러드 만드는 것 좀 도와줄래요?
B|Sure. What do we need?|그럼요. 뭐가 필요해요?
A|A few tomatoes and a little cheese.|토마토 몇 개랑 치즈 조금요.
B|How much olive oil should I add?|올리브유는 얼마나 넣을까요?
A*|Just a little. And a few olives on top.|조금만요. 그리고 위에 올리브 몇 개요.
B|It looks great already!|벌써 맛있어 보여요!`),
    E('40과 · The man who lives next door', '<p>사람을 꾸밀 때 <b>who</b>, 물건을 꾸밀 때 <b>which</b>, 둘 다 <b>that</b>도 써요.</p><p>the man <b>who</b> lives next door / the bag <b>which</b> I bought</p>', ['Do you know the man who …?', '~하는 남자분 알아요?'], `
A|Do you know the man who lives next door?|옆집에 사는 남자분 알아요?
B|Yes, he's the one who works at the post office.|네, 우체국에서 일하는 분이에요.
A|He gave me a book which he wrote himself.|자기가 직접 쓴 책을 저한테 줬어요.
B|Really? What's it about?|정말요? 무슨 내용이에요?
A*|It's about a cat that travels around the world.|세계를 여행하는 고양이 이야기예요.
B|That sounds fun. Can I borrow it after you?|재미있겠네요. 다 읽으면 빌려도 돼요?`),
    E('41과 · I enjoy cooking', '<p><b>like · love · enjoy · hate · don\'t mind</b> 뒤에는 <b>-ing</b>를 자주 써요.</p><p>I <b>enjoy cooking</b>. / I <b>don\'t mind washing</b> the dishes.</p>', ['I don\'t mind.', '저는 괜찮아요.'], `
A|What do you enjoy doing on weekends?|주말엔 뭐 하는 걸 좋아해요?
B|I enjoy cooking for my friends.|친구들한테 요리해 주는 걸 좋아해요.
A|I love eating, but I hate washing the dishes.|저는 먹는 건 정말 좋은데 설거지는 싫어요.
B|Then come to my place on Saturday!|그럼 토요일에 우리 집에 와요!
A*|Great. I don't mind bringing dessert.|좋아요. 디저트는 제가 가져갈게요.
B|Perfect. You bring dessert, and I'll cook.|좋아요. 디저트는 당신이, 요리는 제가 할게요.`),
    E('42과 · I decided to learn the guitar', '<p><b>decide · want · plan · hope · need</b> 뒤에는 <b>to + 동사원형</b>을 써요.</p><p>I <b>decided to</b> learn the guitar. / I <b>hope to</b> play in a band.</p>', ['I\'m planning to …', '~할 계획이에요'], `
A|I decided to learn the guitar this year.|올해 기타를 배우기로 했어요.
B|That's great! Why the guitar?|멋지네요! 왜 기타예요?
A|I want to play songs for my friends.|친구들한테 노래를 연주해 주고 싶어서요.
B|Do you need to buy one?|기타를 사야 해요?
A*|No, my uncle is planning to lend me his.|아니요, 삼촌이 자기 걸 빌려주실 거예요.
B|I hope to hear you play soon.|곧 연주하는 걸 듣고 싶네요.`),
    E('43과 · Turn off the light', '<p>동사 + 작은 말이 붙어 새 뜻이 되는 <b>구동사</b>: <b>turn on/off</b> (켜다/끄다), <b>put on/take off</b> (입다/벗다), <b>pick up</b> (줍다·데리러 가다).</p>', ['Don\'t forget to …', '~하는 거 잊지 마요'], `
A|It's cold. Put on your jacket.|추워. 재킷 입어.
B|Okay. Can you turn on the heater too?|알았어요. 난방기도 켜 줄래요?
A|Sure. And please take off your shoes inside.|그래. 그리고 안에서는 신발 벗으렴.
B|Sorry, I forgot.|죄송해요, 깜빡했어요.
A*|Don't forget to turn off the light when you go to bed.|자러 갈 때 불 끄는 거 잊지 마.
B|I won't. Good night!|안 잊을게요. 안녕히 주무세요!`),
    E('44과 · It\'s nice, isn\'t it?', '<p>말끝에 짧은 질문을 붙여 동의를 구해요: <b>부가 의문문</b>.</p><p>It\'s nice, <b>isn\'t it?</b> / You like coffee, <b>don\'t you?</b> / You can\'t swim, <b>can you?</b></p>', ['Isn\'t it?', '그렇죠?'], `
A|It's a beautiful day, isn't it?|날씨 정말 좋죠?
B|Yes, it is. Perfect for a walk.|네, 그래요. 산책하기 딱이에요.
A|You live near the park, don't you?|공원 근처에 살죠?
B|That's right. I walk my dog there every morning.|맞아요. 아침마다 거기서 개를 산책시켜요.
A*|You're coming to the picnic on Sunday, aren't you?|일요일 소풍 오는 거죠?
B|Of course. I wouldn't miss it.|물론이죠. 절대 안 빠져요.`),
    E('45과 · I\'ll get it!', '<p>말하는 순간 정한 일은 <b>will</b>로 말해요.</p><p>The phone is ringing. — <b>I\'ll get it!</b> / I\'m thirsty. — <b>I\'ll get</b> you some water.</p>', ['I\'ll get it!', '제가 받을게요!'], `
A|Someone's at the door.|누가 왔나 봐요.
B|I'll get it!|제가 나갈게요!
A|Thanks. Oh, and the phone is ringing too.|고마워요. 아, 전화도 오네요.
B|Don't worry, I'll answer it after this.|걱정 마요, 이거 하고 받을게요.
A*|I'm so thirsty.|목이 너무 말라요.
B|I'll get you some water.|물 좀 갖다줄게요.`),
E('46과 · I made it myself', '<p>"직접, 스스로"는 <b>myself · yourself · himself · herself · ourselves · themselves</b>.</p><p>I made it <b>myself</b>. / Did you paint it <b>yourself</b>?</p>', ['Did you make it yourself?', '직접 만들었어요?'], `
A|What a nice bookshelf! Did you buy it?|책장 정말 멋지네요! 산 거예요?
B|No, I made it myself.|아니요, 제가 직접 만들었어요.
A|Wow. Did you paint it yourself too?|와. 칠도 직접 했어요?
B|My kids helped, but they painted themselves more than the shelf!|아이들이 도왔는데 책장보다 자기들 몸에 더 칠했어요!
A*|That sounds like fun. Could you teach me?|재미있었겠네요. 저도 가르쳐 줄래요?
B|Sure. We can build one ourselves next weekend.|그럼요. 다음 주말에 우리끼리 하나 만들어 봐요.`),
    E('47과 · As tall as his dad', '<p>두 가지가 비슷할 때: <b>as + 형용사 + as</b>.</p><p>He\'s <b>as tall as</b> his dad. / It isn\'t <b>as cold as</b> yesterday.</p>', ['Not as … as …', '~만큼 ~하지 않아요'], `
A|Wow, your son has grown so much!|와, 아드님 정말 많이 컸네요!
B|I know. He's as tall as his dad now.|그러게요. 이제 아빠만큼 커요.
A|Is he as good at soccer as his dad?|아빠만큼 축구도 잘해요?
B|Not yet, but he's much faster.|아직은요. 그래도 훨씬 빨라요.
A*|It isn't as cold as yesterday. Let's sit outside.|어제만큼 춥지 않네요. 밖에 앉아요.
B|Good idea. I'll bring the coffee.|좋아요. 제가 커피 가져갈게요.`),
    E('48과 · I\'m good at drawing', '<p>잘하는 것을 말할 때: <b>be good at</b> + 명사 / -ing.</p><p>I\'m <b>good at drawing</b>. / I\'m <b>not very good at</b> singing.</p>', ['What are you good at?', '뭘 잘해요?'], `
A|We need people for the school festival. What are you good at?|학교 축제에 일손이 필요해. 넌 뭘 잘해?
B|I'm good at drawing. I can make posters.|저는 그림을 잘 그려요. 포스터를 만들 수 있어요.
A|Great. Can you sing too?|좋아. 노래도 할 수 있니?
B|I'm not very good at singing, but Mina is.|노래는 별로예요. 그래도 미나는 잘해요.
A*|Then she can sing, and you can make the posters.|그럼 미나는 노래하고 넌 포스터를 만들면 되겠다.
B|Sounds like a plan!|좋아요!`)
  ] });
})();
