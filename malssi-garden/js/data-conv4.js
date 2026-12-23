// 회화 장면 여섯째 묶음 (말씨정원, 영어): 동네와 생활 일 장면 16개(A2~B1 수준).
// 앞 장면(data-conv.js~data-conv3.js)과 겹치지 않게 골라 직접 썼다. 형식은 data-conv.js 와 같다.
(function () {
  function C(title, dlg) { return { title: title, dlg: dlg }; }

  window.LANGS.en.units.push({ title: '회화 · 동네와 생활 장면', level: 'CV', stages: [
    C('안경점에서', `
A|Hi, I think I need new glasses.|안녕하세요, 새 안경이 필요한 것 같아요.
B|Are you having trouble seeing?|잘 안 보이세요?
A|Yes, things far away look blurry.|네, 멀리 있는 게 흐릿하게 보여요.
B|Let's do an eye test first. Please read the letters on the wall.|먼저 시력 검사를 할게요. 벽에 있는 글자를 읽어 보세요.
A*|How long will the glasses take?|안경은 얼마나 걸려요?
B|About three days. Would you like to choose a frame?|사흘쯤이요. 테를 골라 보시겠어요?`),
    C('서점에서 책 찾기', `
A|Excuse me, I'm looking for a book by Han Kang.|실례합니다, 한강 작가의 책을 찾고 있어요.
B|Her books are in the fiction section, on the second floor.|그 작가 책은 2층 소설 코너에 있어요.
A|Do you have it in English?|영어판도 있나요?
B|Let me check. Yes, we have two copies left.|확인해 볼게요. 네, 두 권 남았어요.
A*|Great. Could you gift wrap it?|좋아요. 선물 포장해 주실 수 있어요?
B|Of course. It's free for members.|물론이죠. 회원은 무료예요.`),
    C('꽃집에서', `
A|I'd like some flowers for my mother's birthday.|어머니 생신 선물로 꽃을 사고 싶어요.
B|How lovely. Does she have a favorite color?|좋네요. 좋아하시는 색이 있나요?
A|She loves yellow.|노란색을 정말 좋아하세요.
B|How about sunflowers with some white roses?|해바라기에 흰 장미를 섞으면 어때요?
A*|Perfect. Can I add a card?|딱 좋아요. 카드도 넣을 수 있어요?
B|Sure. You can write your message here.|그럼요. 여기에 글을 쓰시면 돼요.`),
    C('중고 물건 사고팔기', `
A|Hi, I'm here about the bike you posted online.|안녕하세요, 인터넷에 올리신 자전거 보러 왔어요.
B|Oh, yes. Here it is. It's only two years old.|아, 네. 여기 있어요. 산 지 2년밖에 안 됐어요.
A|It looks good. Are there any problems with it?|좋아 보이네요. 문제는 없나요?
B|The brakes are new, but there's a small scratch here.|브레이크는 새것인데 여기 작은 흠집이 있어요.
A*|Would you take eighty dollars?|80달러에 주실래요?
B|Let's make it ninety, and it's yours.|90달러로 하면 가져가세요.`),
    C('수리 기사가 왔을 때', `
A|Hi, I'm from the repair company. You called about the washing machine?|안녕하세요, 수리 업체에서 왔어요. 세탁기 때문에 전화하셨죠?
B|Yes, thanks for coming. It won't drain the water.|네, 와 주셔서 고마워요. 물이 안 빠져요.
A|Let me take a look. When did it start?|한번 볼게요. 언제부터 그랬어요?
B|Yesterday, in the middle of a wash.|어제 빨래하는 도중에요.
A*|A sock is stuck in the pipe. That's the problem.|양말 하나가 배수관에 끼었네요. 그게 문제예요.
B|Really? I'm so glad it was something simple.|정말요? 간단한 거라서 다행이에요.`),
    C('자전거 빌리기', `
A|How much is it to rent a bike?|자전거 빌리는 데 얼마예요?
B|It's five dollars an hour or fifteen for the whole day.|한 시간에 5달러, 하루 종일은 15달러예요.
A|I'll take it for the whole day.|하루 종일로 할게요.
B|Here's your helmet and lock. Please return it by seven.|여기 헬멧이랑 자물쇠요. 7시까지 돌려주세요.
A*|Is there a bike path along the river?|강을 따라 자전거 길이 있나요?
B|Yes, just follow the green signs.|네, 초록색 표지판을 따라가세요.`),
    C('시장에서 장보기', `
A|How much are these apples?|이 사과 얼마예요?
B|Three dollars for five. They're very sweet today.|다섯 개에 3달러예요. 오늘 아주 달아요.
A|I'll take ten, please. Are the strawberries fresh?|열 개 주세요. 딸기는 신선해요?
B|They came in this morning. Try one.|오늘 아침에 들어왔어요. 하나 먹어 봐요.
A*|Delicious! I'll take a box of those too.|맛있네요! 그것도 한 상자 주세요.
B|That's ten dollars altogether. Here's an extra apple for you.|모두 10달러예요. 사과 하나 덤으로 드릴게요.`),
C('열쇠 수리공 부르기', `
A|Hello, I'm locked out of my apartment.|여보세요, 열쇠가 없어서 집에 못 들어가고 있어요.
B|I'm sorry to hear that. What's your address?|저런. 주소가 어떻게 되세요?
A|It's 18 Oak Road, apartment 7.|오크로 18번지 7호예요.
B|I can be there in about thirty minutes.|30분쯤이면 갈 수 있어요.
A*|How much will it cost?|비용이 얼마나 들어요?
B|Sixty dollars to open the door. A new lock is extra.|문 여는 데 60달러예요. 새 자물쇠는 따로예요.`),
    C('결혼식에서', `
A|Congratulations! You both look wonderful.|축하해요! 두 분 다 정말 멋져요.
B|Thank you so much for coming.|와 줘서 정말 고마워요.
A|The ceremony was beautiful. I almost cried.|식이 정말 아름다웠어요. 울 뻔했어요.
B|Me too! Please enjoy the food and the music.|저도요! 음식이랑 음악 즐기세요.
A*|Where are you going for your honeymoon?|신혼여행은 어디로 가요?
B|To Portugal for two weeks.|포르투갈에 2주 동안 가요.`),
    C('치과 예약 전화', `
A|Hello, I'd like to make an appointment with the dentist.|여보세요, 치과 예약을 하고 싶어요.
B|Sure. Is it for a check-up or a problem?|네. 정기 검진이세요, 아니면 아픈 데가 있으세요?
A|One of my teeth hurts when I drink cold water.|찬물을 마시면 이 하나가 아파요.
B|We have an opening tomorrow at ten thirty.|내일 10시 30분에 자리가 있어요.
A*|That works for me.|그 시간 괜찮아요.
B|Great. Please arrive ten minutes early.|좋아요. 10분 일찍 와 주세요.`),
    C('주민 센터에서', `
A|Hi, I need a copy of my family certificate.|안녕하세요, 가족관계증명서 한 통이 필요해요.
B|Please fill out this form and show me your ID.|이 서류를 쓰시고 신분증을 보여 주세요.
A|Here you are. How long does it take?|여기 있어요. 얼마나 걸려요?
B|Just a few minutes. Is one copy enough?|몇 분이면 돼요. 한 통이면 되세요?
A*|Could I have two, please?|두 통 주시겠어요?
B|Sure. That's two thousand won.|네. 2천 원이에요.`),
    C('이사 견적 받기', `
A|I'm moving next month and need a quote.|다음 달에 이사해서 견적을 받고 싶어요.
B|How big is your current apartment?|지금 집이 얼마나 커요?
A|It has two bedrooms, and I have a piano.|방이 두 개고 피아노가 있어요.
B|A piano needs special care. Which floor are you moving to?|피아노는 따로 신경 써야 해요. 몇 층으로 가세요?
A*|The fifth floor, and there's an elevator.|5층이고 승강기가 있어요.
B|Then it will be around eight hundred dollars.|그럼 800달러쯤 될 거예요.`),
    C('주차 문제로 이웃과 이야기하기', `
A|Excuse me, is this your car?|실례지만 이 차 주인이세요?
B|Yes, it is. Is there a problem?|네, 맞아요. 무슨 문제 있나요?
A|It's blocking my garage, and I need to leave for work.|차가 제 차고를 막고 있어서 출근을 못 하고 있어요.
B|Oh, I'm so sorry. I didn't notice.|아, 정말 죄송해요. 몰랐어요.
A*|No problem. It happens.|괜찮아요. 그럴 수 있죠.
B|I'll move it right now. It won't happen again.|지금 바로 옮길게요. 다시는 안 그럴게요.`),
    C('놀이터에서 다른 부모와', `
A|Is that your son on the slide?|미끄럼틀에 있는 아이가 아드님이에요?
B|Yes, that's Leo. He's four.|네, 레오예요. 네 살이에요.
A|My daughter is four too. They seem to get along well.|우리 딸도 네 살이에요. 둘이 잘 노네요.
B|They do! Do you come here often?|그러네요! 여기 자주 와요?
A*|Almost every afternoon after kindergarten.|유치원 끝나고 거의 매일 오후에요.
B|Maybe we could arrange a play date sometime.|언제 한번 같이 놀게 약속 잡아요.`),
    C('피자 배달 주문하기', `
A|Hi, I'd like to order a pizza for delivery.|안녕하세요, 피자 배달을 시키고 싶어요.
B|Sure. What would you like?|네. 뭘로 드릴까요?
A|One large pepperoni and a small cheese pizza.|페퍼로니 라지 하나랑 치즈 스몰 하나요.
B|Anything to drink? What's your address?|마실 것도요? 주소가 어떻게 되세요?
A*|A bottle of cola. It's 12 Pine Street, apartment 3.|콜라 한 병이요. 파인가 12번지 3호예요.
B|It'll arrive in about forty minutes.|40분쯤 뒤에 도착할 거예요.`),
    C('사진관에서', `
A|I need passport photos, please.|여권 사진을 찍고 싶어요.
B|Sure. Please sit here and look at the camera.|네. 여기 앉으셔서 카메라를 보세요.
A|Should I smile?|웃어야 하나요?
B|No, keep a natural face, and don't show your teeth.|아니요, 자연스러운 표정으로, 이는 보이지 마세요.
A*|Can I see the photo before you print it?|뽑기 전에 사진 볼 수 있어요?
B|Of course. Here are three to choose from.|물론이죠. 여기 세 장 중에 고르세요.`)
  ] });
})();
