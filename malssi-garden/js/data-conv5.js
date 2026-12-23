// 회화 장면 일곱째 묶음 (말씨정원, 영어): 일터와 학교 장면 16개(A2~B1 수준).
// 앞 장면(data-conv.js~data-conv4.js)과 겹치지 않게 골라 직접 썼다. 형식은 data-conv.js 와 같다.
(function () {
  function C(title, dlg) { return { title: title, dlg: dlg }; }

  window.LANGS.en.units.push({ title: '회화 · 일터와 학교 장면', level: 'CV', stages: [
    C('첫 출근 인사하기', `
A|Good morning, everyone. I'm Jisu, the new designer.|안녕하세요, 여러분. 새로 온 디자이너 지수예요.
B|Welcome to the team, Jisu! I'm Tom from marketing.|팀에 온 걸 환영해요, 지수 씨! 저는 마케팅팀 톰이에요.
A|Nice to meet you, Tom. I'm still finding my way around.|반가워요, 톰. 아직 길을 익히는 중이에요.
B|The kitchen is on the left, and the meeting rooms are upstairs.|탕비실은 왼쪽에 있고 회의실은 위층이에요.
A*|Thanks. Where do people usually have lunch?|고마워요. 다들 점심은 보통 어디서 먹어요?
B|Come with us today. We'll show you.|오늘 같이 가요. 알려 줄게요.`),
    C('복사기가 고장 났을 때', `
A|Excuse me, do you know how to fix the copier?|실례지만 복사기 고칠 줄 아세요?
B|What's wrong with it?|뭐가 문제예요?
A|It says there's a paper jam, but I can't find it.|종이가 걸렸다는데 어디 있는지 못 찾겠어요.
B|Open this side door. Sometimes paper gets stuck in there.|이 옆문을 열어 봐요. 가끔 거기에 종이가 끼어요.
A*|Oh, there it is. Thank you!|아, 여기 있네요. 고마워요!
B|No problem. It happens all the time.|천만에요. 자주 그래요.`),
    C('휴가 신청하기', `
A|Do you have a minute? I'd like to ask about taking some time off.|잠깐 시간 있으세요? 휴가 내는 것 좀 여쭤보고 싶어서요.
B|Sure. When were you thinking?|그럼요. 언제쯤 생각해요?
A|The first week of August, if possible.|가능하면 8월 첫째 주요.
B|That should be fine. Just make sure someone can cover your work.|괜찮을 거예요. 누가 일을 대신 맡을 수 있게만 해 줘요.
A*|I've already asked Minho, and he agreed.|이미 민호 씨한테 부탁했고 해 준대요.
B|Great. Please send me the request by email.|좋아요. 신청서를 메일로 보내 줘요.`),
    C('고객 전화 받기', `
A|Good afternoon, Green Office Supplies. How can I help you?|안녕하세요, 그린 사무용품입니다. 무엇을 도와드릴까요?
B|Hi, I ordered some printer paper, but it hasn't arrived.|안녕하세요, 프린터 용지를 주문했는데 아직 안 왔어요.
A|I'm sorry about that. Could I have your order number?|불편을 드려 죄송합니다. 주문 번호를 알려 주시겠어요?
B|It's 4-5-8-2-1.|45821이에요.
A*|Thank you. It looks like it will be delivered tomorrow morning.|감사합니다. 내일 아침에 배송될 것 같아요.
B|Okay, thanks for checking.|네, 확인해 줘서 고마워요.`),
    C('점심 메뉴 정하기', `
A|Where should we go for lunch today?|오늘 점심 어디로 갈까요?
B|How about the new noodle place?|새로 생긴 국숫집 어때요?
A|I went there yesterday. Could we try something else?|어제 거기 갔어요. 다른 데 가 볼까요?
B|Sure. There's a salad bar near the bank.|그래요. 은행 근처에 샐러드 가게가 있어요.
A*|Perfect. I want something light.|좋아요. 가벼운 게 먹고 싶었어요.
B|Let's leave at twelve to beat the crowd.|사람 몰리기 전에 12시에 나가요.`),
    C('출장 일정 잡기', `
A|I need to visit our office in Daegu next week.|다음 주에 대구 사무실에 가야 해요.
B|Would you like me to book the train?|기차표 예매해 드릴까요?
A|Yes, please. I'd like to leave on Tuesday morning.|네, 부탁해요. 화요일 아침에 가고 싶어요.
B|There's a train at 7:30 that arrives at 9:20.|7시 30분에 출발해서 9시 20분에 도착하는 기차가 있어요.
A*|That's perfect. I'll come back the same evening.|딱 좋아요. 같은 날 저녁에 돌아올게요.
B|I'll book a return ticket at six, then.|그럼 6시 돌아오는 표도 끊을게요.`),
    C('컴퓨터 지원팀에 연락하기', `
A|Hi, this is IT support. You sent us a request?|안녕하세요, 전산 지원팀이에요. 요청 보내셨죠?
B|Yes. I can't log in to my email this morning.|네. 오늘 아침에 메일에 로그인이 안 돼요.
A|Did you change your password recently?|최근에 비밀번호 바꾸셨어요?
B|Yes, last Friday.|네, 지난 금요일에요.
A*|Your account might be locked. I'll reset it for you now.|계정이 잠겼을 수 있어요. 지금 초기화해 드릴게요.
B|Thanks. How long will it take?|고마워요. 얼마나 걸려요?`),
    C('수업에 늦었을 때', `
A|Sorry I'm late. The bus broke down on the way.|늦어서 죄송해요. 오는 길에 버스가 고장 났어요.
B|That's okay. Please take a seat quietly.|괜찮아요. 조용히 앉으세요.
A|What page are we on?|몇 쪽 하고 있어요?
B|Page forty-two. We're reading the second story.|42쪽이요. 두 번째 이야기를 읽고 있어요.
A*|Should I read the first story on my own later?|첫 번째 이야기는 나중에 혼자 읽어야 할까요?
B|Yes, and ask me after class if you have any questions.|네, 궁금한 게 있으면 수업 끝나고 물어보세요.`),
    C('과제 기한 미루기 부탁', `
A|Professor, could I talk to you about the essay?|교수님, 과제 글 때문에 잠깐 말씀드려도 될까요?
B|Of course. What's the matter?|물론이죠. 무슨 일이에요?
A|I was sick last week, and I couldn't finish it.|지난주에 아파서 다 못 끝냈어요.
B|I'm sorry to hear that. How much more time do you need?|저런, 안됐네요. 시간이 얼마나 더 필요해요?
A*|Could I hand it in next Monday?|다음 주 월요일에 내도 될까요?
B|That's fine. Please bring a note from your doctor.|괜찮아요. 진단서를 가져오세요.`),
    C('동아리 가입하기', `
A|Hi, is this the photography club?|안녕하세요, 여기가 사진 동아리예요?
B|Yes! Are you interested in joining?|네! 가입하고 싶어요?
A|I am, but I'm a complete beginner.|네, 그런데 완전 초보예요.
B|That's no problem. Half of our members started as beginners.|괜찮아요. 회원 절반이 초보로 시작했어요.
A*|Do I need my own camera?|제 카메라가 있어야 해요?
B|Not at first. You can use your phone or borrow one from us.|처음엔 아니에요. 휴대폰을 쓰거나 동아리 것을 빌리면 돼요.`),
    C('학생 식당에서', `
A|What's the special today?|오늘 특별 메뉴가 뭐예요?
B|Chicken curry with rice and salad.|닭고기 카레에 밥이랑 샐러드예요.
A|Is there a vegetarian option?|채식 메뉴도 있어요?
B|Yes, we have a vegetable curry too.|네, 채소 카레도 있어요.
A*|I'll have that, please. Can I get extra rice?|그걸로 주세요. 밥 더 줄 수 있어요?
B|Sure. That's four dollars with your student card.|그럼요. 학생증 있으면 4달러예요.`),
    C('기숙사 룸메이트와 규칙 정하기', `
A|Since we're sharing a room, should we make some rules?|방을 같이 쓰니까 규칙을 좀 정할까?
B|Good idea. What time do you usually go to bed?|좋은 생각이야. 너는 보통 몇 시에 자?
A|Around eleven. I have early classes.|11시쯤. 아침 수업이 있거든.
B|Okay, I'll use headphones after eleven.|알았어, 11시 넘으면 이어폰 쓸게.
A*|And let's take turns cleaning every weekend.|그리고 주말마다 번갈아 청소하자.
B|Sounds fair. I'll start this Saturday.|공평하네. 이번 토요일엔 내가 할게.`),
    C('수강 신청 문의하기', `
A|Hi, I'd like to sign up for the Spanish class, but it says it's full.|안녕하세요, 스페인어 수업을 신청하려는데 꽉 찼다고 나와요.
B|Yes, that class filled up quickly. You can join the waiting list.|네, 그 수업은 금방 찼어요. 대기 명단에 올릴 수 있어요.
A|How likely is it that I'll get a spot?|자리가 날 가능성이 얼마나 될까요?
B|Usually a few students drop out in the first week.|보통 첫 주에 몇 명이 빠져요.
A*|Then please add my name.|그럼 제 이름 올려 주세요.
B|Done. We'll email you if a spot opens up.|올렸어요. 자리가 나면 메일 드릴게요.`),
    C('스터디룸 예약하기', `
A|Can I book a study room for tomorrow afternoon?|내일 오후에 스터디룸 예약할 수 있어요?
B|How many people will be using it?|몇 명이 쓸 거예요?
A|Four of us, for about two hours.|네 명이고 두 시간쯤이요.
B|Room B is free from two to four.|B실이 2시부터 4시까지 비어 있어요.
A*|Great. Does it have a whiteboard?|좋아요. 화이트보드 있어요?
B|Yes, and a screen you can connect your laptop to.|네, 노트북을 연결할 수 있는 화면도 있어요.`),
    C('조별 과제 역할 나누기', `
A|Okay, how should we divide the work for our presentation?|자, 발표 준비 일을 어떻게 나눌까?
B|I can do the research if someone makes the slides.|누가 슬라이드를 만들면 내가 자료 조사를 할게.
A|I'm good at design, so I'll make the slides.|나 디자인 잘하니까 슬라이드 만들게.
B|Who wants to present?|발표는 누가 할래?
A*|I'll present. I need to practice speaking anyway.|내가 발표할게. 어차피 말하기 연습이 필요하거든.
B|Great. Let's meet again on Thursday to check our progress.|좋아. 목요일에 다시 만나서 얼마나 했는지 보자.`),
    C('졸업식에서', `
A|Congratulations on graduating!|졸업 축하해!
B|Thanks! I can't believe four years went by so fast.|고마워! 4년이 이렇게 빨리 지나가다니 믿기지 않아.
A|What are your plans now?|이제 계획이 뭐야?
B|I'm starting a job at a hospital next month.|다음 달부터 병원에서 일을 시작해.
A*|That's great news. Let's take a photo together.|정말 좋은 소식이다. 같이 사진 찍자.
B|Sure! Let's get one with our caps on.|좋아! 학사모 쓰고 찍자.`)
  ] });
})();
