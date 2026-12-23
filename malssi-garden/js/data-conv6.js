// 회화 장면 여덟째 묶음 (말씨정원, 영어): 건강과 돈 관리 장면 16개(A2~B1 수준).
// 앞 장면(data-conv.js~data-conv5.js)과 겹치지 않게 골라 직접 썼다. 형식은 data-conv.js 와 같다.
(function () {
  function C(title, dlg) { return { title: title, dlg: dlg }; }

  window.LANGS.en.units.push({ title: '회화 · 건강과 돈 관리 장면', level: 'CV', stages: [
    C('건강 검진 받기', `
A|Hi, I'm here for my annual check-up.|안녕하세요, 1년에 한 번 하는 건강 검진 받으러 왔어요.
B|Did you eat anything this morning?|오늘 아침에 뭐 드셨어요?
A|No, I haven't eaten since last night.|아니요, 어젯밤부터 아무것도 안 먹었어요.
B|Good. We'll start with a blood test.|좋아요. 피검사부터 할게요.
A*|When will I get the results?|결과는 언제 나와요?
B|In about a week. We'll send them by text.|일주일쯤 뒤에요. 문자로 보내 드릴게요.`),
    C('약 처방 받기', `
A|Hi, I have a prescription from Dr. Han.|안녕하세요, 한 선생님이 처방전을 써 주셨어요.
B|Thank you. It'll be ready in about ten minutes.|감사합니다. 10분쯤이면 준비돼요.
A|How often should I take it?|얼마나 자주 먹어야 해요?
B|Three times a day, after meals.|하루 세 번, 식사 후에요.
A*|Are there any side effects?|부작용이 있나요?
B|It might make you a little sleepy, so don't drive after taking it.|조금 졸릴 수 있으니 드신 뒤엔 운전하지 마세요.`),
    C('응급실에서', `
A|My son cut his hand, and it won't stop bleeding.|아들이 손을 베었는데 피가 안 멈춰요.
B|Please press this cloth on it firmly. How did it happen?|이 천으로 꽉 눌러 주세요. 어쩌다 그랬어요?
A|He was cutting an apple with a sharp knife.|날카로운 칼로 사과를 깎다가요.
B|The doctor will see him right away.|의사 선생님이 바로 봐 주실 거예요.
A*|Will he need stitches?|꿰매야 할까요?
B|Probably a few, but don't worry. It's a common injury.|아마 몇 바늘이요. 그래도 걱정 마세요. 흔한 상처예요.`),
    C('물리 치료 받기', `
A|How is your back feeling today?|오늘 허리는 좀 어때요?
B|A little better, but it still hurts when I bend down.|조금 나아졌는데 숙이면 아직 아파요.
A|Let's try some gentle stretches. Lie on your back, please.|부드러운 스트레칭을 해 볼게요. 누워 주세요.
B|Like this?|이렇게요?
A*|Yes. Now slowly bring your knee to your chest.|네. 이제 무릎을 천천히 가슴 쪽으로 당겨 보세요.
B|Oh, that feels good.|아, 시원하네요.`),
    C('헌혈하기', `
A|Hi, I'd like to donate blood.|안녕하세요, 헌혈하고 싶어요.
B|Thank you! Is this your first time?|고마워요! 처음이세요?
A|Yes. I'm a little nervous.|네. 조금 떨려요.
B|Don't worry. It only takes about ten minutes.|걱정 마세요. 10분쯤이면 끝나요.
A*|Should I do anything afterward?|끝나고 뭘 해야 하나요?
B|Drink plenty of water and avoid exercise today.|물을 많이 마시고 오늘은 운동하지 마세요.`),
    C('독감 예방 주사 맞기', `
A|I'd like to get a flu shot.|독감 예방 주사를 맞고 싶어요.
B|Sure. Do you have any allergies?|네. 알레르기 있으세요?
A|Not that I know of.|제가 알기론 없어요.
B|Please roll up your sleeve. You'll feel a little pinch.|소매를 걷어 주세요. 조금 따끔할 거예요.
A*|That wasn't so bad.|생각보다 괜찮네요.
B|Please wait here for fifteen minutes before you leave.|가시기 전에 여기서 15분 기다려 주세요.`),
    C('카드 분실 신고하기', `
A|Hello, I think I've lost my credit card.|여보세요, 신용카드를 잃어버린 것 같아요.
B|I'm sorry to hear that. When did you last use it?|저런. 마지막으로 언제 쓰셨어요?
A|Yesterday afternoon at a supermarket.|어제 오후에 마트에서요.
B|I've blocked the card now, so no one can use it.|지금 카드를 정지해서 아무도 못 써요.
A*|Thank you. How do I get a new one?|고마워요. 새 카드는 어떻게 받아요?
B|We'll mail it to your home within five days.|5일 안에 집으로 보내 드릴게요.`),
    C('인출기에 카드가 걸렸을 때', `
A|Excuse me, the ATM outside kept my card.|실례합니다, 밖에 있는 현금 인출기가 제 카드를 안 돌려줘요.
B|I'm sorry about that. Can I see your ID?|불편을 드려 죄송해요. 신분증 보여 주시겠어요?
A|Here you are.|여기 있어요.
B|Please wait a moment while I open the machine.|기계를 여는 동안 잠깐 기다려 주세요.
A*|Do you know why it happened?|왜 그랬는지 아세요?
B|The machine had a small error. Here's your card back.|기계에 작은 오류가 있었어요. 카드 여기 있어요.`),
    C('영수증이 잘못되었을 때', `
A|Excuse me, I think there's a mistake on my receipt.|실례합니다, 영수증이 잘못된 것 같아요.
B|Let me take a look.|한번 볼게요.
A|I was charged twice for the milk.|우유가 두 번 계산됐어요.
B|You're right. I'm sorry about that.|맞네요. 죄송합니다.
A*|It's okay. These things happen.|괜찮아요. 그럴 수 있죠.
B|Here's your refund of two dollars.|2달러 돌려드릴게요.`),
C('휴대폰 요금제 바꾸기', `
A|Hi, I'd like to change my phone plan.|안녕하세요, 휴대폰 요금제를 바꾸고 싶어요.
B|Sure. Is there a problem with your current plan?|네. 지금 요금제에 문제가 있으세요?
A|I'm paying too much. I only use my phone for calls and messages.|요금을 너무 많이 내요. 전화랑 문자만 쓰거든요.
B|Then this basic plan would save you fifteen dollars a month.|그럼 이 기본 요금제로 하면 한 달에 15달러를 아끼실 수 있어요.
A*|Is there a discount if my mother joins too?|어머니도 같이 가입하면 할인이 되나요?
B|Yes, family members get an extra ten percent off.|네, 가족은 10퍼센트 더 할인돼요.`),
    C('관리비 문의하기', `
A|Hello, I have a question about this month's bill.|안녕하세요, 이번 달 관리비 때문에 여쭤볼 게 있어요.
B|Of course. What seems to be the problem?|네. 무슨 문제인가요?
A|The water charge is almost twice as much as usual.|수도 요금이 평소의 거의 두 배예요.
B|Have you noticed any leaks in your apartment?|집에 물 새는 곳 보셨어요?
A*|Now that you mention it, the toilet keeps running.|말씀 듣고 보니 변기 물이 계속 흘러요.
B|That's probably it. I'll send someone to fix it.|아마 그거겠네요. 고칠 사람을 보내 드릴게요.`),
    C('집주인에게 월세 이야기하기', `
A|Hi, I wanted to talk about the rent.|안녕하세요, 월세 얘기를 좀 하고 싶어서요.
B|Sure. Is everything all right?|네. 무슨 일 있어요?
A|I'm a little short this month. Could I pay a week late?|이번 달에 돈이 조금 모자라요. 일주일 늦게 내도 될까요?
B|Well, you've always paid on time, so that's fine this once.|음, 늘 제때 내셨으니 이번 한 번은 괜찮아요.
A*|Thank you so much. I'll pay by next Friday.|정말 고마워요. 다음 주 금요일까지 낼게요.
B|No problem. Just let me know if anything changes.|괜찮아요. 혹시 바뀌는 게 있으면 알려 줘요.`),
    C('보험 회사에 전화하기', `
A|Hello, I'd like to make a claim for my car.|여보세요, 자동차 보험금을 청구하고 싶어요.
B|I'm sorry to hear that. What happened?|안됐네요. 무슨 일이 있었어요?
A|A tree branch fell on it during the storm.|폭풍 때 나뭇가지가 차 위로 떨어졌어요.
B|Was anyone hurt?|다친 사람은 있어요?
A*|No, the car was parked, and nobody was inside.|아니요, 주차돼 있었고 안에 아무도 없었어요.
B|Good. Please send us photos of the damage.|다행이네요. 부서진 곳 사진을 보내 주세요.`),
    C('마트 회원 카드 만들기', `
A|Would you like to sign up for our membership card?|저희 회원 카드 만드시겠어요?
B|What are the benefits?|어떤 혜택이 있어요?
A|You get points on every purchase and special discounts.|살 때마다 포인트가 쌓이고 특별 할인을 받아요.
B|Is there a fee?|가입비가 있어요?
A*|No, it's completely free.|아니요, 완전히 무료예요.
B|Okay, then I'll sign up.|그럼 만들게요.`),
    C('통장에 돈 모으기 상담', `
A|I'd like to start saving money every month.|매달 돈을 모으기 시작하고 싶어요.
B|We have a savings account with a higher interest rate.|이자가 더 높은 적금이 있어요.
A|How does it work?|어떻게 되는 건가요?
B|You put in the same amount every month for one year.|1년 동안 매달 같은 금액을 넣으시면 돼요.
A*|What if I need the money early?|돈이 일찍 필요하면요?
B|You can take it out, but you'll get less interest.|찾을 수는 있는데 이자를 덜 받아요.`),
C('해외 송금하기', `
A|I'd like to send money to my son in Australia.|호주에 있는 아들에게 돈을 보내고 싶어요.
B|Sure. Do you have his bank details?|네. 아드님 계좌 정보 있으세요?
A|Yes, here's his account number and the bank's name.|네, 여기 계좌 번호랑 은행 이름이요.
B|How much would you like to send?|얼마나 보내시겠어요?
A*|One thousand dollars. Is there a fee?|천 달러요. 수수료가 있어요?
B|It's twenty dollars, and the money will arrive in two or three days.|20달러고, 돈은 2~3일 뒤에 도착해요.`)
  ] });
})();
