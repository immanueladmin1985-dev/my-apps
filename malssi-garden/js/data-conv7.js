// 회화 장면 아홉째 묶음 (말씨정원, 영어): A2 쉬운 생활 장면 16개.
// 짧고 자주 쓰는 문장 위주로, 앞 장면(data-conv.js~data-conv6.js)과 겹치지 않게 골라 직접 썼다. 형식은 data-conv.js 와 같다.
(function () {
  function C(title, dlg) { return { title: title, dlg: dlg }; }

  window.LANGS.en.units.push({ title: '회화 · A2 쉬운 생활 장면', level: 'CV', stages: [
    C('아이스크림 가게에서', `
A|Hi! What flavors do you have?|안녕하세요! 무슨 맛이 있어요?
B|We have vanilla, chocolate, strawberry, and mint.|바닐라, 초콜릿, 딸기, 민트가 있어요.
A|Can I try the mint, please?|민트 맛 좀 봐도 될까요?
B|Sure. Here you go.|그럼요. 여기요.
A*|Mmm, I'll have one scoop of mint in a cone.|음, 민트 한 스쿱을 콘에 주세요.
B|That's three dollars.|3달러예요.`),
    C('신발 가게에서', `
A|Excuse me, do you have these shoes in size 250?|실례합니다, 이 신발 250 사이즈 있어요?
B|Let me check. Yes, here they are.|확인해 볼게요. 네, 여기 있어요.
A|Can I try them on?|신어 봐도 돼요?
B|Of course. How do they feel?|물론이죠. 어떠세요?
A*|They're a little tight. Do you have a bigger size?|조금 꽉 끼네요. 한 치수 큰 거 있어요?
B|Here's a 255. Try these.|255 여기 있어요. 이걸 신어 보세요.`),
    C('수영장에서', `
A|Hi, how much is it to swim here?|안녕하세요, 여기 수영하려면 얼마예요?
B|It's five dollars for adults and three for children.|어른은 5달러, 어린이는 3달러예요.
A|One adult and one child, please.|어른 하나, 어린이 하나요.
B|That's eight dollars. Do you have swimming caps?|8달러예요. 수영모 있으세요?
A*|No, we forgot them.|아니요, 깜빡했어요.
B|You can buy them here for two dollars each.|여기서 하나에 2달러에 사실 수 있어요.`),
    C('놀이공원에서', `
A|Which ride do you want to go on first?|어떤 놀이기구부터 탈래?
B|The roller coaster! It looks so fun.|롤러코스터! 정말 재밌어 보여.
A|I'm a little scared of it.|난 좀 무서워.
B|Then let's start with the Ferris wheel.|그럼 대관람차부터 타자.
A*|Good idea. The line is shorter too.|좋아. 줄도 더 짧네.
B|After that, let's get some popcorn.|그다음엔 팝콘 사 먹자.`),
    C('주유소에서', `
A|Hi, could you fill it up, please?|안녕하세요, 가득 채워 주시겠어요?
B|Sure. Regular or diesel?|네. 휘발유요, 경유요?
A|Regular, please.|휘발유요.
B|Would you like me to check the tires too?|타이어도 봐 드릴까요?
A*|Yes, please. Thank you.|네, 부탁해요. 고마워요.
B|Everything looks fine. That's fifty dollars.|다 괜찮네요. 50달러예요.`),
    C('버스에서 내릴 곳 묻기', `
A|Excuse me, does this bus go to the City Library?|실례합니다, 이 버스 시립 도서관에 가요?
B|Yes, it does.|네, 가요.
A|Could you tell me when to get off?|언제 내려야 하는지 알려 주실래요?
B|Sure. It's about six stops from here.|그럼요. 여기서 여섯 정거장쯤이에요.
A*|Thank you so much.|정말 고마워요.
B|This is your stop. The library is across the street.|여기서 내리시면 돼요. 도서관은 길 건너편이에요.`),
    C('문구점에서', `
A|Hi, I need some things for school.|안녕하세요, 학교에서 쓸 게 좀 필요해요.
B|What are you looking for?|뭘 찾으세요?
A|Two notebooks, an eraser, and some colored pencils.|공책 두 권, 지우개 하나, 색연필이요.
B|The colored pencils come in sets of twelve or twenty-four.|색연필은 열두 색이나 스물네 색 세트로 있어요.
A*|I'll take the set of twelve.|열두 색으로 할게요.
B|Okay. That's seven dollars altogether.|네. 모두 7달러예요.`),
    C('햄버거 가게에서 주문하기', `
A|Hi, can I have a cheeseburger, please?|안녕하세요, 치즈버거 하나 주세요.
B|Would you like a meal with fries and a drink?|감자튀김이랑 음료 세트로 드릴까요?
A|Yes, please. Can I have an orange juice?|네. 오렌지 주스로 주세요.
B|For here or to go?|드시고 가세요, 가져가세요?
A*|For here, please.|먹고 갈게요.
B|That's seven fifty. Your number is twenty-three.|7달러 50센트예요. 주문 번호는 23번이에요.`),
    C('엘리베이터에서 이웃과', `
A|Good morning! Which floor?|안녕하세요! 몇 층 가세요?
B|Eight, please. Thank you.|8층이요. 고마워요.
A|Are you new here? I haven't seen you before.|새로 이사 오셨어요? 처음 뵙는 것 같아요.
B|Yes, I moved in last week. I'm in 805.|네, 지난주에 이사 왔어요. 805호예요.
A*|Welcome! I'm in 1002. Let me know if you need anything.|환영해요! 저는 1002호예요. 필요한 거 있으면 말해요.
B|That's very kind. Have a nice day!|정말 친절하시네요. 좋은 하루 보내세요!`),
    C('강아지 산책하다 만났을 때', `
A|Your dog is so cute! What's her name?|강아지 정말 귀엽네요! 이름이 뭐예요?
B|Thanks! Her name is Coco.|고마워요! 코코예요.
A|How old is she?|몇 살이에요?
B|She's two. Can your dog play with her?|두 살이에요. 그쪽 강아지랑 같이 놀아도 될까요?
A*|Sure. He loves other dogs.|그럼요. 우리 강아지는 다른 개를 정말 좋아해요.
B|Look, they're already friends!|보세요, 벌써 친구가 됐네요!`),
    C('선물 고르기', `
A|I'm looking for a gift for my friend.|친구 선물을 찾고 있어요.
B|What does your friend like?|친구분이 뭘 좋아해요?
A|She likes reading and drinking tea.|친구는 책 읽고 차 마시는 걸 좋아해요.
B|How about this cute mug and a box of tea?|이 귀여운 머그잔이랑 차 한 상자는 어때요?
A*|That's perfect. Can you wrap it?|딱 좋아요. 포장해 주실 수 있어요?
B|Of course. Which color ribbon would you like?|물론이죠. 리본은 무슨 색으로 할까요?`),
    C('장난감 가게에서', `
A|Excuse me, where are the puzzles?|실례합니다, 퍼즐은 어디 있어요?
B|They're in aisle three, next to the board games.|3번 통로 보드게임 옆에 있어요.
A|Do you have one for a five-year-old?|다섯 살 아이한테 맞는 거 있어요?
B|This one has big pieces. It's good for small children.|이건 조각이 커서 어린아이한테 좋아요.
A*|Great. Can I return it if he already has it?|좋아요. 아이가 이미 갖고 있으면 반품할 수 있어요?
B|Yes, within two weeks with the receipt.|네, 영수증이 있으면 2주 안에 돼요.`),
    C('예약 없이 식당 가기', `
A|Hi, do you have a table for three?|안녕하세요, 세 명 자리 있어요?
B|Do you have a reservation?|예약하셨어요?
A|No, we don't.|아니요.
B|There's a fifteen-minute wait. Is that okay?|15분 기다리셔야 하는데 괜찮으세요?
A*|That's fine. Can we sit by the window?|괜찮아요. 창가에 앉을 수 있어요?
B|I'll try. Please wait here, and I'll call you.|그렇게 해 볼게요. 여기서 기다리시면 불러 드릴게요.`),
    C('화장실 찾기', `
A|Excuse me, where's the restroom?|실례합니다, 화장실이 어디예요?
B|Go down this hall and turn right.|이 복도를 따라가다가 오른쪽으로 도세요.
A|Is it next to the elevator?|엘리베이터 옆이에요?
B|Not next to it. It's right across from it.|옆은 아니고 바로 맞은편이에요.
A*|Thank you.|고맙습니다.
B|You're welcome.|천만에요.`),
    C('우산 빌리기', `
A|Oh no, it's raining, and I don't have an umbrella.|이런, 비가 오는데 우산이 없어요.
B|You can borrow mine. I have two.|제 거 빌려 가세요. 두 개 있어요.
A|Are you sure? I can bring it back tomorrow.|정말요? 내일 돌려드릴게요.
B|No rush. Just give it back when you see me.|급하지 않아요. 저 볼 때 돌려주시면 돼요.
A*|Thanks a lot. You saved me.|정말 고마워요. 덕분에 살았어요.
B|No problem. Stay dry!|천만에요. 비 맞지 마세요!`),
    C('친구에게 전화번호 묻기', `
A|It was fun today. Can I have your phone number?|오늘 재밌었어. 전화번호 알려 줄래?
B|Sure. It's 010-2345-6789.|그래. 010-2345-6789야.
A|Let me call you so you have mine too.|내 번호도 있게 전화 걸어 볼게.
B|Okay, my phone is ringing. Got it!|응, 전화 온다. 저장했어!
A*|Let's meet again next week.|다음 주에 또 만나자.
B|Sounds good. Text me anytime!|좋아. 언제든 문자해!`)
  ] });
})();
