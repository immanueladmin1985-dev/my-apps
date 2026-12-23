// 회화 장면 열째 묶음 (말씨정원, 영어): 취미와 여가 장면 16개(A2~B1 수준).
// 앞 장면(data-conv.js~data-conv7.js)과 겹치지 않게 골라 직접 썼다. 형식은 data-conv.js 와 같다.
(function () {
  function C(title, dlg) { return { title: title, dlg: dlg }; }

  window.LANGS.en.units.push({ title: '회화 · 취미와 여가 장면', level: 'CV', stages: [
    C('요가 수업 등록하기', `
A|Hi, I'd like to sign up for a yoga class.|안녕하세요, 요가 수업에 등록하고 싶어요.
B|Great. Have you done yoga before?|좋아요. 요가 해 본 적 있으세요?
A|No, this is my first time.|아니요, 처음이에요.
B|Then I recommend the beginner class on Tuesday and Thursday evenings.|그럼 화요일과 목요일 저녁 초급반을 추천해요.
A*|Do I need to bring a mat?|매트를 가져와야 해요?
B|You can borrow one here for the first month.|첫 달은 여기서 빌려 쓰시면 돼요.`),
    C('볼링장에서', `
A|Hi, can we get a lane for four people?|안녕하세요, 네 명이 칠 레인 하나 주세요.
B|Sure. How many games would you like?|네. 몇 게임 하시겠어요?
A|Two games, please.|두 게임이요.
B|What shoe sizes do you need?|신발은 몇 사이즈 드릴까요?
A*|Two 250s, a 270, and a 280.|250 두 켤레, 270 하나, 280 하나요.
B|Here you go. You're on lane six.|여기 있어요. 6번 레인이에요.`),
    C('노래방에서', `
A|What song are you going to sing?|무슨 노래 부를 거야?
B|I'm not sure. You go first!|잘 모르겠어. 너 먼저 해!
A|Okay, I'll sing something easy. Can you pass me the microphone?|알았어, 쉬운 거 부를게. 마이크 좀 줄래?
B|Here. Do you want to sing a duet after that?|여기. 그다음에 같이 부를래?
A*|Sure! Let's pick an old song everyone knows.|좋아! 다들 아는 옛날 노래로 고르자.
B|We have twenty minutes left, so let's choose quickly.|20분 남았으니까 빨리 고르자.`),
    C('미술관에서', `
A|What do you think of this painting?|이 그림 어떻게 생각해?
B|I like the colors. They're so bright and warm.|색이 좋아. 정말 밝고 따뜻해.
A|The guide said the artist painted it in just one day.|안내원이 그러는데 화가가 하루 만에 그렸대.
B|Really? It looks so detailed.|정말? 정말 꼼꼼해 보이는데.
A*|Can we take photos here?|여기서 사진 찍어도 돼?
B|Yes, but no flash. Let's check the gift shop later.|응, 그런데 플래시는 안 돼. 이따 기념품 가게도 가 보자.`),
    C('스키 장비 빌리기', `
A|Hi, I'd like to rent skis for the day.|안녕하세요, 하루 동안 스키를 빌리고 싶어요.
B|Sure. Have you skied before?|네. 스키 타 보셨어요?
A|Only once, a long time ago.|오래전에 한 번이요.
B|Then these shorter skis will be easier for you.|그럼 이 짧은 스키가 더 쉬울 거예요.
A*|Do I need a helmet too?|헬멧도 필요해요?
B|Yes, it's included. Let me check your boot size.|네, 포함돼 있어요. 부츠 사이즈 볼게요.`),
    C('요리 교실 신청하기', `
A|I saw a poster about cooking classes. Can I sign up here?|요리 교실 포스터를 봤는데요, 여기서 신청할 수 있어요?
B|Yes. We have Italian and Korean classes this month.|네. 이번 달엔 이탈리아 요리와 한식 수업이 있어요.
A|I'd like the Italian one. What will we make?|이탈리아 요리로 할게요. 뭘 만들어요?
B|Fresh pasta and tomato sauce.|생파스타랑 토마토소스요.
A*|Do I need to bring anything?|뭘 가져가야 하나요?
B|Just an apron. We provide all the ingredients.|앞치마만요. 재료는 저희가 다 준비해요.`),
    C('낚시 장비 빌리기', `
A|Do you rent fishing rods here?|여기서 낚싯대 빌려주세요?
B|Yes. It's ten dollars for half a day.|네. 반나절에 10달러예요.
A|Do I need a license to fish in this lake?|이 호수에서 낚시하려면 허가증이 필요해요?
B|Yes, but you can buy a one-day license here.|네, 그런데 여기서 하루 허가증을 사실 수 있어요.
A*|Great. Where's the best spot?|좋아요. 어디가 제일 좋아요?
B|Try the north side. The fish like the shade there.|북쪽으로 가 보세요. 물고기들이 거기 그늘을 좋아해요.`),
    C('탁구 치기', `
A|Do you want to play table tennis?|탁구 칠래?
B|Sure, but I haven't played in years.|좋아. 그런데 몇 년 동안 안 쳤어.
A|That's okay. Let's just hit the ball for a while first.|괜찮아. 일단 잠깐 공만 주고받자.
B|Oops, sorry! That one went over the fence.|어이쿠, 미안! 그건 담장 너머로 갔네.
A*|No problem. I'll get it. Ready to keep score?|괜찮아. 내가 가져올게. 점수 셀까?
B|Okay. The first to eleven wins.|좋아. 11점 먼저 내는 사람이 이기는 거야.`),
    C('악기 가게에서', `
A|Hi, I'm looking for a guitar for my daughter.|안녕하세요, 딸에게 줄 기타를 찾고 있어요.
B|How old is she?|몇 살이에요?
A|She's eight, and she's a complete beginner.|여덟 살이고 완전 초보예요.
B|This smaller guitar is perfect for children.|이 작은 기타가 아이들한테 딱이에요.
A*|How much is it?|얼마예요?
B|It's ninety dollars, and it comes with a free lesson.|90달러고 무료 수업 한 번이 포함돼요.`),
    C('도자기 공방 체험', `
A|Welcome! Is this your first time making pottery?|어서 오세요! 도자기 만들기 처음이세요?
B|Yes, it is. I'm a little nervous.|네, 처음이에요. 조금 떨려요.
A|Don't worry. Today we'll make a simple cup.|걱정 마세요. 오늘은 간단한 컵을 만들 거예요.
B|My hands are covered in clay already!|벌써 손이 흙투성이예요!
A*|That's part of the fun. Keep your hands wet.|그게 재미예요. 손에 물을 계속 묻히세요.
B|It's harder than it looks, but I love it!|보기보다 어렵지만 정말 좋아요!`),
    C('공연장에서 자리 찾기', `
A|Excuse me, I think you're in my seat.|실례지만 제 자리에 앉으신 것 같아요.
B|Oh, really? My ticket says row F, seat twelve.|아, 그래요? 제 표엔 F열 12번이라고 돼 있어요.
A|This is row E. Row F is just behind us.|여긴 E열이에요. F열은 바로 뒤예요.
B|I'm so sorry. I'll move right away.|정말 죄송해요. 바로 옮길게요.
A*|No problem. It's easy to get confused in the dark.|괜찮아요. 어두워서 헷갈리기 쉬워요.
B|Enjoy the show!|공연 즐겁게 보세요!`),
    C('보드게임 규칙 설명하기', `
A|Have you played this game before?|이 게임 해 봤어?
B|No. How do you play?|아니. 어떻게 하는 거야?
A|Each player rolls the dice and moves around the board.|돌아가면서 주사위를 굴려서 판 위를 움직여.
B|What happens if I land on a red square?|빨간 칸에 걸리면 어떻게 돼?
A*|You lose a turn. And if you land on a gold square, you get a bonus card.|한 번 쉬어. 그리고 금색 칸에 걸리면 보너스 카드를 받아.
B|Got it. Let's start!|알겠어. 시작하자!`),
    C('축구 경기 보러 가기', `
A|Our seats are in section C. Let's hurry, the game starts soon.|우리 자리는 C구역이야. 서두르자, 곧 경기 시작해.
B|Do you want to get some snacks first?|먼저 간식 살래?
A|Good idea. I'll get hot dogs, and you get drinks.|좋아. 나는 핫도그 살 테니까 너는 음료 사.
B|Which team are you cheering for?|넌 어느 팀 응원해?
A*|The blue team, of course. My cousin plays for them.|당연히 파란 팀이지. 내 사촌이 거기 선수야.
B|Then I'll cheer for them too!|그럼 나도 거기 응원할래!`),
    C('찜질방에서', `
A|Is this your first time at a jjimjilbang?|찜질방은 처음이에요?
B|Yes. What should I do first?|네. 뭐부터 해야 해요?
A|First, change into these clothes. Then try the hot room.|먼저 이 옷으로 갈아입어요. 그다음에 뜨거운 방에 들어가 봐요.
B|Wow, it's really hot in here!|와, 여기 정말 뜨겁네요!
A*|Don't stay too long. Let's get some cold sweet rice drink after.|너무 오래 있지 마요. 끝나고 시원한 식혜 마셔요.
B|And maybe some baked eggs too!|구운 달걀도요!`),
    C('서핑 강습 받기', `
A|Welcome to surf school! Can everyone swim?|서핑 학교에 온 걸 환영해요! 다들 수영할 줄 알죠?
B|Yes, but I've never surfed before.|네, 그런데 서핑은 처음이에요.
A|No problem. First, we'll practice standing up on the sand.|괜찮아요. 먼저 모래 위에서 일어서는 연습을 할 거예요.
B|That looks easy here. I'm sure it's harder in the water.|여기선 쉬워 보이네요. 물에서는 분명 더 어렵겠죠.
A*|It is. You'll probably fall a lot today, and that's normal.|맞아요. 오늘 많이 넘어질 텐데 그게 정상이에요.
B|Okay. I'm ready to get wet!|알겠어요. 물에 젖을 준비 됐어요!`),
C('뜨개질 재료 사기', `
A|Hi, I want to start knitting. What do I need?|안녕하세요, 뜨개질을 시작하고 싶어요. 뭐가 필요해요?
B|For beginners, I recommend thick yarn and large needles.|초보자는 굵은 실이랑 굵은 바늘을 추천해요.
A|What can I make first?|처음엔 뭘 만들 수 있어요?
B|A simple scarf is a good first project.|간단한 목도리가 첫 작품으로 좋아요.
A*|How much yarn do I need for a scarf?|목도리 하나에 실이 얼마나 필요해요?
B|About three balls. We also have a free class on Saturdays.|세 뭉치쯤이요. 토요일마다 무료 수업도 있어요.`)
  ] });
})();
