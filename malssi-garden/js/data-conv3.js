// 회화 장면 다섯째 묶음 (말씨정원, 영어): 여행과 문제 해결 장면 16개(A2~B1 수준).
// 앞 장면(data-conv.js, data-conv2.js)과 겹치지 않게 골라 직접 썼다. 형식은 data-conv.js 와 같다.
(function () {
  function C(title, dlg) { return { title: title, dlg: dlg }; }

  window.LANGS.en.units.push({ title: '회화 · 여행과 문제 해결 장면', level: 'CV', stages: [
    C('기내에서', `
A|Excuse me, could I have a blanket, please?|실례합니다, 담요 좀 주시겠어요?
B|Of course. Would you like something to drink?|물론이죠. 마실 것도 드릴까요?
A|Just some water, please.|물만 주세요.
B|Here you are. We'll serve dinner in thirty minutes.|여기 있습니다. 30분 뒤에 저녁을 드려요.
A*|Is there a vegetarian meal?|채식 메뉴가 있나요?
B|Yes, I'll bring one for you.|네, 하나 가져다 드릴게요.`),
    C('입국 심사와 세관', `
A|What's the purpose of your visit?|방문 목적이 무엇인가요?
B|I'm here on vacation.|휴가로 왔어요.
A|How long will you be staying?|얼마나 머무르실 건가요?
B|Ten days. I'm staying at a hotel downtown.|열흘이요. 시내 호텔에 묵어요.
A*|Do you have anything to declare?|신고할 물건이 있나요?
B|No, nothing. Just clothes and gifts.|아니요, 없어요. 옷이랑 선물뿐이에요.`),
    C('환전하기', `
A|I'd like to exchange some money, please.|돈을 좀 바꾸고 싶어요.
B|Sure. Which currency?|네. 어느 나라 돈으로요?
A|Korean won to US dollars.|한국 원을 미국 달러로요.
B|How much would you like to change?|얼마나 바꾸시겠어요?
A*|Five hundred thousand won. What's the rate today?|50만 원이요. 오늘 환율이 어떻게 돼요?
B|It's on the screen. Here are your dollars and receipt.|화면에 나와 있어요. 여기 달러와 영수증이요.`),
    C('렌터카 빌리기', `
A|Hi, I booked a car online.|안녕하세요, 인터넷으로 차를 예약했어요.
B|May I see your driver's license and booking number?|운전면허증과 예약 번호 보여 주시겠어요?
A|Here you go. Is insurance included?|여기요. 보험이 포함돼 있나요?
B|Basic insurance is included. Full cover is extra.|기본 보험은 포함이고 종합 보험은 추가예요.
A*|I'll take the full cover, please.|종합 보험으로 할게요.
B|Great. Please return it with a full tank.|좋아요. 기름을 가득 채워서 돌려주세요.`),
    C('호텔 방에 문제가 있을 때', `
A|Hello, this is room 512.|여보세요, 512호예요.
B|Good evening. How can I help?|안녕하세요. 무엇을 도와드릴까요?
A|The air conditioner isn't working, and it's very hot.|에어컨이 안 돼서 너무 더워요.
B|I'm sorry about that. I'll send someone right away.|죄송합니다. 바로 사람을 보낼게요.
A*|If it can't be fixed, could I change rooms?|못 고치면 방을 바꿀 수 있을까요?
B|Certainly. We have another room ready if needed.|물론이죠. 필요하면 다른 방을 준비해 둘게요.`),
    C('길을 잃었을 때', `
A|Excuse me, I think I'm lost.|실례합니다, 길을 잃은 것 같아요.
B|Where are you trying to go?|어디 가시려고요?
A|I'm looking for the City Museum.|시립 박물관을 찾고 있어요.
B|You're quite close. Go straight and turn left at the bank.|아주 가까워요. 곧장 가다가 은행에서 왼쪽으로 도세요.
A*|Is it within walking distance?|걸어갈 만한 거리예요?
B|Yes, it's about five minutes on foot.|네, 걸어서 5분쯤이에요.`),
    C('분실물 센터에서', `
A|I left my bag on the train this morning.|오늘 아침 기차에 가방을 두고 내렸어요.
B|Which train were you on?|어느 기차를 타셨어요?
A|The 8:30 train from Busan.|부산에서 8시 30분에 출발한 기차요.
B|What does the bag look like?|가방이 어떻게 생겼어요?
A*|It's a small black backpack with a red key ring.|빨간 열쇠고리가 달린 작은 검은 배낭이에요.
B|Let me check. Yes, it's here. Please sign this form.|확인해 볼게요. 네, 여기 있네요. 이 서류에 서명해 주세요.`),
    C('비행기를 놓쳤을 때', `
A|I'm afraid I've missed my flight to Tokyo.|도쿄행 비행기를 놓친 것 같아요.
B|Let me see your ticket. The next flight is at four.|표 좀 볼게요. 다음 비행기는 4시예요.
A|Can I change my ticket to that flight?|그 비행기로 표를 바꿀 수 있나요?
B|Yes, but there's a change fee of fifty dollars.|네, 그런데 변경 수수료가 50달러 있어요.
A*|That's fine. Is there a window seat?|괜찮아요. 창가 자리 있나요?
B|Yes, I've given you seat 22A.|네, 22A 자리를 드렸어요.`),
    C('관광 안내소에서', `
A|Hi, could you recommend some places to visit?|안녕하세요, 가 볼 만한 곳 추천해 주시겠어요?
B|Sure. Are you interested in history or nature?|그럼요. 역사와 자연 중 어디에 관심 있으세요?
A|History, mostly.|주로 역사요.
B|Then you should see the old palace and the war museum.|그럼 옛 궁궐과 전쟁 박물관을 꼭 보세요.
A*|Do you have a free map?|무료 지도 있나요?
B|Here you are. There's also a free walking tour at ten.|여기요. 10시에 무료 걷기 투어도 있어요.`),
    C('박물관 표 사기', `
A|Two adult tickets, please.|어른 표 두 장 주세요.
B|That's thirty dollars. Do you have a student card?|30달러예요. 학생증 있으세요?
A|No, we don't. Is there an audio guide?|아니요. 음성 안내기가 있나요?
B|Yes, it's five dollars each, in six languages.|네, 하나에 5달러고 여섯 개 언어로 돼요.
A*|We'll take two in Korean, please.|한국어로 두 개 주세요.
B|Here you go. The museum closes at six.|여기 있어요. 박물관은 6시에 문을 닫아요.`),
    C('휴대폰 유심 사기', `
A|I need a SIM card for my phone.|휴대폰에 넣을 유심이 필요해요.
B|How long will you be here?|얼마나 계실 거예요?
A|About two weeks.|2주쯤이요.
B|This plan has unlimited data for fifteen days.|이 요금제는 15일 동안 데이터가 무제한이에요.
A*|How much is it?|얼마예요?
B|Twenty-five dollars. I'll set it up for you.|25달러예요. 제가 설정해 드릴게요.`),
    C('세탁소에서', `
A|I'd like to have this suit cleaned.|이 정장을 세탁하고 싶어요.
B|Sure. When do you need it?|네. 언제 필요하세요?
A|By Friday, if possible. I have a wedding.|가능하면 금요일까지요. 결혼식이 있어서요.
B|No problem. There's a small stain on the sleeve.|문제없어요. 소매에 작은 얼룩이 있네요.
A*|Can you remove it?|지울 수 있어요?
B|I'll try my best. It'll be ready Thursday afternoon.|최선을 다해 볼게요. 목요일 오후에 찾으러 오세요.`),
    C('동물 병원에서', `
A|My cat hasn't eaten anything since yesterday.|우리 고양이가 어제부터 아무것도 안 먹었어요.
B|Has she been throwing up or sleeping more than usual?|토하거나 평소보다 많이 자나요?
A|She's been sleeping a lot.|많이 자요.
B|Let me check her temperature.|체온을 재 볼게요.
A*|Is it something serious?|심각한 건가요?
B|She has a small fever. This medicine should help.|열이 조금 있어요. 이 약을 먹으면 나아질 거예요.`),
    C('학교 상담', `
A|Thank you for coming in, Mrs. Lee.|와 주셔서 감사합니다, 어머님.
B|Of course. How is my son doing?|당연하죠. 우리 아들은 어떻게 지내요?
A|He's doing well in math, but he's quiet in class.|수학은 잘하는데 수업 시간에 말이 없어요.
B|He's always been a bit shy.|원래 좀 수줍음을 타요.
A*|Maybe we could encourage him to join a club.|동아리에 들어가 보라고 권하면 좋을 것 같아요.
B|That's a good idea. I'll talk to him tonight.|좋은 생각이네요. 오늘 밤에 이야기해 볼게요.`),
    C('집들이에서', `
A|Welcome! Come on in.|어서 와요! 들어와요.
B|Thanks for inviting us. Your new place is lovely.|초대해 줘서 고마워요. 새집 정말 멋지네요.
A|Thanks. Let me show you around.|고마워요. 구경시켜 줄게요.
B|We brought you a small plant for the living room.|거실에 둘 작은 화분을 가져왔어요.
A*|How thoughtful! It's perfect for the window.|정말 마음 써 줬네요! 창가에 딱이에요.
B|I'm glad you like it.|마음에 든다니 기뻐요.`),
    C('캠핑장 예약하기', `
A|Hi, do you have any campsites available this weekend?|안녕하세요, 이번 주말에 빈 캠핑 자리 있나요?
B|Let me check. We have one near the lake.|확인해 볼게요. 호숫가 근처에 하나 있어요.
A|Great. Is there electricity at the site?|좋아요. 그 자리에 전기가 들어오나요?
B|Yes, and there are showers nearby.|네, 근처에 샤워실도 있어요.
A*|How much is it per night?|하룻밤에 얼마예요?
B|Thirty dollars. Fires are allowed only in the fire pits.|30달러예요. 불은 화로에서만 피울 수 있어요.`)
  ] });
})();
