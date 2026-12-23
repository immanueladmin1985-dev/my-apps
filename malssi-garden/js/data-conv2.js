// 회화 장면 넷째 묶음 (말씨정원, 영어): 어른이 실제로 자주 겪는 일과 생활 장면 16개(B1 수준).
// 형식은 data-conv.js 와 같다. 대화 줄: 사람|영어|뜻 (사람 뒤 * 는 듣기만 하는 줄)
(function () {
  function C(title, dlg) { return { title: title, dlg: dlg }; }

  window.LANGS.en.units.push({ title: '회화 · 일과 생활 장면', level: 'CV', stages: [
    C('은행 계좌 만들기', `
A|Good morning. How can I help you?|안녕하세요. 무엇을 도와드릴까요?
B|I'd like to open a bank account.|은행 계좌를 만들고 싶어요.
A|Sure. Can I see your ID, please?|네. 신분증 좀 보여 주시겠어요?
B|Here you are. Is there a monthly fee?|여기요. 매달 내는 수수료가 있나요?
A*|No, it's free for the first year.|아니요, 첫해는 무료예요.
B|Great. I'll also need a debit card.|좋네요. 체크카드도 필요해요.`),
    C('집 구하기', `
A|I'm calling about the apartment for rent.|세놓은 아파트 때문에 전화했어요.
B|Yes, it's still available. It has two bedrooms.|네, 아직 있어요. 방이 두 개예요.
A|How much is the rent?|월세가 얼마예요?
B|It's nine hundred dollars a month, including water.|수도 요금 포함해서 한 달에 900달러예요.
A*|Can I come and see it this weekend?|이번 주말에 보러 가도 될까요?
B|Of course. How about Saturday at eleven?|물론이죠. 토요일 11시 어때요?`),
    C('집에 고장 난 곳 알리기', `
A|Hello, this is Kim from apartment 302.|여보세요, 302호에 사는 김이에요.
B|Hi, what's the problem?|안녕하세요, 무슨 문제인가요?
A|The heater stopped working last night.|어젯밤에 난방기가 멈췄어요.
B|I'm sorry to hear that. I'll send someone tomorrow morning.|저런. 내일 아침에 사람을 보낼게요.
A*|Could they come before nine? I leave for work early.|9시 전에 올 수 있을까요? 일찍 출근해서요.
B|No problem. They'll be there at eight.|문제없어요. 8시에 갈 거예요.`),
    C('회의 시간 바꾸기', `
A|Hi Sara, can we move our meeting to Thursday?|사라, 회의를 목요일로 옮길 수 있을까요?
B|Sure. What time works for you?|그럼요. 몇 시가 좋아요?
A|Would two o'clock be okay?|2시 괜찮을까요?
B|I have another meeting then. How about three?|그때 다른 회의가 있어요. 3시 어때요?
A*|Three is perfect. I'll send you an invitation.|3시 좋아요. 초대장을 보낼게요.
B|Thanks. See you on Thursday.|고마워요. 목요일에 봐요.`),
    C('발표 시작하기', `
A|Good afternoon, everyone. Thank you for coming.|안녕하세요, 여러분. 와 주셔서 감사합니다.
B|Good afternoon. We're happy to be here.|안녕하세요. 오게 되어 기뻐요.
A|Today I'd like to talk about our new project.|오늘은 새 프로젝트에 대해 말씀드리려고 해요.
B|Will you show us the budget too?|예산도 보여 주실 건가요?
A*|Yes, after the plan. Please ask questions at the end.|네, 계획 다음에요. 질문은 끝에 해 주세요.
B|Could you speak a little louder, please?|조금만 크게 말씀해 주시겠어요?`),
    C('택배 보내기', `
A|I'd like to send this package to Canada.|이 소포를 캐나다로 보내고 싶어요.
B|Please put it on the scale. What's inside?|저울에 올려 주세요. 안에 뭐가 들었어요?
A|Just some books and clothes.|책이랑 옷이에요.
B|By air or by sea?|항공으로 보내세요, 배로 보내세요?
A*|How long does it take by sea?|배로 보내면 얼마나 걸려요?
B|About six weeks. Air takes one week.|6주쯤이요. 항공은 일주일 걸려요.`),
    C('자동차 정비소에서', `
A|My car is making a strange noise.|차에서 이상한 소리가 나요.
B|When did it start?|언제부터 그랬어요?
A|Two days ago, when I brake.|이틀 전부터요, 브레이크 밟을 때요.
B|We'll check it. It might be the brakes.|점검해 볼게요. 브레이크일 수도 있어요.
A*|How long will it take?|얼마나 걸릴까요?
B|About an hour. You can wait in the lounge.|한 시간쯤이요. 휴게실에서 기다리셔도 돼요.`),
    C('헬스장 등록하기', `
A|I'm interested in joining the gym.|헬스장에 등록하고 싶어요.
B|Great. We have monthly and yearly memberships.|좋아요. 한 달권과 일 년권이 있어요.
A|What's the difference in price?|가격 차이가 어떻게 돼요?
B|Monthly is fifty dollars. Yearly is five hundred.|한 달은 50달러, 일 년은 500달러예요.
A*|Can I try it for free first?|먼저 무료로 해 볼 수 있어요?
B|Yes, you get one free day. Here's your pass.|네, 하루 무료예요. 여기 출입증이요.`),
    C('긴급 전화하기', `
A|911, what's your emergency?|911입니다. 무슨 일이세요?
B|There's a fire in my neighbor's kitchen!|이웃집 부엌에 불이 났어요!
A|What's your address?|주소가 어떻게 되세요?
B|It's 25 Maple Street.|메이플가 25번지예요.
A*|Is anyone inside the house?|집 안에 누가 있나요?
B|I don't think so. Please hurry!|없는 것 같아요. 빨리 와 주세요!`),
    C('식당에서 불만 말하기', `
A|Excuse me, I think there's a mistake.|실례합니다. 뭔가 잘못된 것 같아요.
B|What's the problem?|무슨 문제인가요?
A|I ordered the chicken, but this is fish.|저는 닭고기를 시켰는데 이건 생선이에요.
B|I'm so sorry. I'll bring the right dish right away.|정말 죄송합니다. 바로 맞는 음식을 가져올게요.
A*|Also, my soup is a bit cold.|그리고 수프가 좀 식었어요.
B|I'll heat it up for you. The dessert is on us.|데워 드릴게요. 디저트는 저희가 대접할게요.`),
    C('기차가 늦을 때', `
A|Excuse me, is the train to Busan delayed?|실례지만 부산행 기차가 늦나요?
B|Yes, it's about thirty minutes late.|네, 30분쯤 늦어요.
A|Oh no. I have a connection in Daegu.|이런. 대구에서 갈아타야 하는데요.
B|Don't worry. The next train will wait for you.|걱정 마세요. 다음 기차가 기다려 줄 거예요.
A*|Will I get a refund for the delay?|늦은 것 때문에 환불받을 수 있나요?
B|Yes, you can ask at the ticket office.|네, 매표소에서 물어보시면 돼요.`),
    C('이웃에게 부탁하기', `
A|Hi, I'm going on a trip next week.|안녕하세요, 다음 주에 여행을 가요.
B|Oh, how nice! Where are you going?|와, 좋겠네요! 어디 가요?
A|To Japan. Could you water my plants while I'm away?|일본이요. 제가 없는 동안 화분에 물 좀 줄 수 있어요?
B|Sure, no problem. Just leave me the key.|그럼요. 열쇠만 맡겨 주세요.
A*|Thank you so much. I'll bring you a present.|정말 고마워요. 선물 사 올게요.
B|You don't have to. Have a great trip!|안 그래도 돼요. 즐거운 여행 하세요!`),
    C('면접 보러 가기', `
A|Hello, I have an interview at ten.|안녕하세요, 10시에 면접이 있어요.
B|May I have your name, please?|성함이 어떻게 되세요?
A|It's Mina Park.|박미나예요.
B|Please have a seat. The manager will be with you shortly.|앉으세요. 곧 팀장님이 오실 거예요.
A*|Should I fill out this form?|이 서류를 써야 하나요?
B|Yes, please. Just your contact details.|네. 연락처만 적어 주세요.`),
    C('전화로 예약 바꾸기', `
A|Hi, I have a reservation for tonight at seven.|안녕하세요, 오늘 저녁 7시에 예약했는데요.
B|Yes, under what name?|네, 어느 분 성함으로요?
A|Lee. Could I change it to eight?|이요. 8시로 바꿀 수 있을까요?
B|Let me check. Yes, eight o'clock is fine.|확인해 볼게요. 네, 8시 괜찮아요.
A*|And we'll be four people instead of two.|그리고 두 명이 아니라 네 명이 갈 거예요.
B|No problem. I've updated your booking.|문제없어요. 예약을 바꿔 드렸어요.`),
    C('동료에게 도움 청하기', `
A|Do you have a minute? I'm stuck on this report.|잠깐 시간 있어요? 이 보고서에서 막혔어요.
B|Sure. What's the problem?|그럼요. 뭐가 문제예요?
A|I can't figure out how to make this chart.|이 도표를 어떻게 만드는지 모르겠어요.
B|Oh, it's easy. Let me show you.|아, 쉬워요. 보여 줄게요.
A*|Thanks. You're a lifesaver.|고마워요. 덕분에 살았어요.
B|Anytime. Just ask if you need help again.|언제든지요. 또 필요하면 말해요.`),
    C('송별회에서', `
A|I can't believe it's your last day.|오늘이 마지막 날이라니 믿기지 않아요.
B|Me neither. I'll miss you all.|저도요. 다들 보고 싶을 거예요.
A|Where will you work next?|다음엔 어디서 일해요?
B|At a design company in Busan.|부산에 있는 디자인 회사요.
A*|Let's keep in touch.|계속 연락하고 지내요.
B|Definitely. Come visit me anytime.|물론이죠. 언제든 놀러 와요.`)
  ] });
})();
