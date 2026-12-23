// 생활 회화 A2 코스 셋째 묶음 (말씨정원, 영어): 25~36과.
// A2 1~24과에서 다루지 않은 기초 문법(borrow·lend, too·enough, for·since, 가까운 미래의 진행형, mine·yours, How many·How much,
// 생김새 묘사, -ed·-ing 형용사, must·mustn't, So do I, It takes, It's for)을 마을 대화로 직접 지었다.
// 과마다 학습 포인트 하나와 "자주 쓰는 표현" 하나를 함께 배운다. 대화 줄 형식은 data-conv.js 와 같다.
(function () {
  function E(title, point, ex, dlg) {
    var rule = point + '<div class="ono"><span>자주 쓰는 표현</span><b class="lang-en">' + ex[0] + '</b><small>' + ex[1] + '</small></div>';
    return { title: title, rule: rule, dlg: dlg };
  }

  window.LANGS.en.units.push({ title: '생활 회화 A2 · 3 (25~36과)', level: 'CO', stages: [
    E('25과 · Can I borrow your pen?', '<p><b>borrow</b>는 내가 빌리는 것, <b>lend</b>는 남에게 빌려주는 것이에요.</p><p>Can I <b>borrow</b> your pen? = Can you <b>lend</b> me your pen?</p>', ['Can I borrow …?', '~ 좀 빌려도 돼요?'], `
A|Can I borrow your pen? Mine doesn't work.|펜 좀 빌려도 돼요? 제 건 안 나와요.
B|Sure. Here you are.|그럼요. 여기요.
A|Thanks. Could you lend me some paper too?|고마워요. 종이도 좀 빌려줄 수 있어요?
B|Of course. How many pages do you need?|물론이죠. 몇 장 필요해요?
A*|Just two, please. I'll give your pen back after class.|두 장만요. 펜은 수업 끝나고 돌려줄게요.
B|No problem. Keep the paper.|괜찮아요. 종이는 그냥 가져요.`),
    E('26과 · It\'s too small', '<p><b>too + 형용사</b>: 너무 ~해서 안 될 때. It\'s <b>too</b> small.</p><p><b>형용사 + enough</b>: 충분히 ~할 때. It\'s big <b>enough</b>. / It isn\'t big <b>enough</b>.</p>', ['It\'s just right.', '딱 맞아요.'], `
A|How about this desk for your room?|네 방에 이 책상 어때?
B|Hmm, it's too small. My computer won't fit.|음, 너무 작아요. 제 컴퓨터가 안 들어가요.
A|What about that one by the window?|창가에 있는 저건?
B|It's big enough, but it's too expensive.|크기는 충분한데 너무 비싸요.
A*|This one is on sale. Is it big enough?|이건 할인 중이야. 크기는 괜찮니?
B|Yes! It's just right.|네! 딱 맞아요.`),
    E('27과 · How long have you lived here?', '<p><b>현재완료 + for / since</b>: 지금까지 계속된 일.</p><p><b>for</b> + 기간 (for five years), <b>since</b> + 시작한 때 (since 2020).</p>', ['How long have you …?', '~한 지 얼마나 됐어요?'], `
A|How long have you lived in this village?|이 마을에 산 지 얼마나 됐어요?
B|I've lived here for ten years.|여기 산 지 10년 됐어요.
A|Wow. Have you always worked at the bakery?|와. 계속 빵집에서 일했어요?
B|No. I've worked there since 2021.|아니요. 2021년부터 거기서 일했어요.
A*|I've only been here since last month.|저는 지난달부터 여기 살았어요.
B|Welcome! You'll love it here.|환영해요! 여기 정말 좋아하게 될 거예요.`),
    E('28과 · I\'m meeting Jin tomorrow', '<p>이미 정해 둔 약속은 <b>현재진행형</b>으로 말해요.</p><p>I\'m <b>meeting</b> Jin tomorrow. / What <b>are</b> you <b>doing</b> on Friday?</p>', ['Are you free on …?', '~에 시간 있어요?'], `
A|Are you free on Saturday?|토요일에 시간 있어요?
B|Sorry, I'm meeting Jin for lunch.|미안해요, 진이랑 점심 먹기로 했어요.
A|What are you doing in the evening?|저녁엔 뭐 해요?
B|Nothing yet. Why?|아직 아무 계획 없어요. 왜요?
A*|We're having a small barbecue. Do you want to come?|우리 작게 바비큐 해요. 올래요?
B|I'd love to. What time are you starting?|좋아요. 몇 시에 시작해요?`),
    E('29과 · Whose umbrella is this?', '<p><b>Whose</b> …? = 누구의 ~?</p><p>대답: <b>mine</b> (내 것), <b>yours</b> (네 것), <b>his</b>, <b>hers</b>, <b>ours</b>, <b>theirs</b>.</p>', ['It isn\'t mine.', '제 거 아니에요.'], `
A|Whose umbrella is this?|이거 누구 우산이에요?
B|It isn't mine. Mine is blue.|제 거 아니에요. 제 건 파란색이에요.
A|Is it Mina's?|미나 거예요?
B|No, hers is smaller. I think it's Tom's.|아니요, 미나 건 더 작아요. 톰 것 같아요.
A*|Is it his? I'll ask him. He sits next to me.|톰 거예요? 물어볼게요. 제 옆자리거든요.
B|Good idea. He was looking for it this morning.|좋아요. 오늘 아침에 우산을 찾고 있었어요.`),
E('30과 · How many eggs do we need?', '<p>셀 수 있는 것은 <b>How many</b> + 복수: How many <b>eggs</b>?</p><p>셀 수 없는 것은 <b>How much</b>: How much <b>milk</b>? 값도 How much로 물어요.</p>', ['How many do we need?', '몇 개 필요해요?'], `
A|Let's make pancakes for breakfast.|아침으로 팬케이크 만들어요.
B|Okay. How many eggs do we need?|좋아요. 달걀은 몇 개 필요해요?
A|Two eggs. And a cup of milk.|두 개요. 그리고 우유 한 컵이요.
B|How much flour should I use?|밀가루는 얼마나 넣어요?
A*|About two cups. How many pancakes do you want?|두 컵쯤이요. 팬케이크 몇 장 먹을래요?
B|At least five! I'm really hungry.|적어도 다섯 장이요! 정말 배고파요.`),
    E('31과 · What does he look like?', '<p>생김새를 물을 때: What does he <b>look like</b>?</p><p>대답: He\'s <b>tall</b>. He <b>has</b> short black hair. He\'s <b>wearing</b> a red jacket.</p>', ['What does … look like?', '~는 어떻게 생겼어요?'], `
A|Can you pick up my cousin at the station?|역에 가서 제 사촌 좀 데려와 줄래요?
B|Sure. What does he look like?|그럼요. 어떻게 생겼어요?
A|He's tall, and he has short black hair.|키가 크고 짧은 검은 머리예요.
B|Does he wear glasses?|안경 써요?
A*|Yes, and he's wearing a red jacket today.|네, 그리고 오늘은 빨간 재킷을 입었어요.
B|Okay. I'll find him.|알겠어요. 찾아볼게요.`),
    E('32과 · I\'m bored', '<p><b>-ed</b>는 내가 느끼는 기분: I\'m <b>bored</b>. (나는 지루해)</p><p><b>-ing</b>는 그것이 주는 느낌: The movie is <b>boring</b>. (영화가 지루해)</p>', ['It was so exciting!', '정말 신났어요!'], `
A|How was the movie?|영화 어땠어?
B|It was boring. I almost fell asleep.|지루했어. 거의 잠들 뻔했어.
A|Oh no. I was bored at home too.|저런. 나도 집에서 심심했어.
B|Let's do something interesting tomorrow.|내일은 재미있는 걸 하자.
A*|How about the new water park? I heard it's amazing.|새로 생긴 물놀이 공원 어때? 정말 멋지대.
B|Great! I'm so excited.|좋아! 정말 신난다.`),
    E('33과 · You must wear a helmet', '<p><b>must</b>: 꼭 해야 하는 규칙. You <b>must</b> wear a helmet.</p><p><b>mustn\'t</b>: 하면 안 되는 일. You <b>mustn\'t</b> ride on the sidewalk.</p>', ['Is it okay to …?', '~해도 괜찮아요?'], `
A|Welcome to the bike tour. Here are the rules.|자전거 여행에 오신 걸 환영해요. 규칙을 알려 드릴게요.
B|Okay. What do we need to know?|네. 뭘 알아야 해요?
A|You must wear a helmet at all times.|헬멧은 늘 쓰고 있어야 해요.
B|Is it okay to ride on the sidewalk?|인도에서 타도 괜찮아요?
A*|No, you mustn't ride on the sidewalk. Stay on the bike path.|아니요, 인도에서 타면 안 돼요. 자전거 길로만 가세요.
B|Got it. Let's go!|알겠어요. 출발해요!`),
    E('34과 · So do I!', '<p>상대 말에 "나도 그래"라고 할 때: 긍정문엔 <b>So do I.</b> / <b>So am I.</b></p><p>부정문엔 <b>Neither do I.</b> / <b>Neither am I.</b></p>', ['Me too!', '나도요!'], `
A|I love spicy food.|저는 매운 음식이 정말 좋아요.
B|So do I! Let's go to the Thai restaurant.|저도요! 태국 식당 가요.
A|But I don't like coriander.|그런데 고수는 안 좋아해요.
B|Neither do I. We can ask them not to add it.|저도 안 좋아해요. 빼 달라고 하면 돼요.
A*|I'm really hungry.|정말 배고파요.
B|So am I. Let's go now.|저도요. 지금 가요.`),
    E('35과 · How long does it take?', '<p>걸리는 시간을 물을 때: How long does it <b>take</b>?</p><p>대답: It <b>takes</b> about twenty minutes <b>by bus</b> / <b>on foot</b>.</p>', ['It takes about …', '~쯤 걸려요'], `
A|How do you get to work?|출근은 어떻게 해요?
B|I usually take the subway.|보통 지하철을 타요.
A|How long does it take?|얼마나 걸려요?
B|It takes about thirty minutes.|30분쯤 걸려요.
A*|I walk to work. It takes ten minutes on foot.|저는 걸어서 출근해요. 걸어서 10분 걸려요.
B|Lucky you!|좋겠네요!`),
    E('36과 · What\'s this for?', '<p>물건의 쓰임을 물을 때: What\'s this <b>for</b>?</p><p>대답: It\'s <b>for</b> + -ing. It\'s <b>for</b> opening cans. / You <b>use it to</b> open cans.</p>', ['What\'s this for?', '이건 뭐에 쓰는 거예요?'], `
A|Grandpa, what's this for?|할아버지, 이건 뭐에 쓰는 거예요?
B|It's for opening cans.|깡통 따는 거야.
A|And what's this?|그럼 이건요?
B|That's an old iron. You use it to make clothes smooth.|그건 옛날 다리미야. 옷을 매끈하게 펴는 데 쓰지.
A*|It's so heavy!|정말 무거워요!
B|Yes. Life was harder back then.|그렇지. 그땐 사는 게 더 힘들었단다.`)
  ] });
})();
