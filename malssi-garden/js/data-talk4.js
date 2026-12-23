// 생활 회화 B2 코스 (말씨정원, 영어).
// CEFR B2 문법 순서(가정법 과거완료·wish·간접 화법·추측·수동 진행·미래완료·양보 등)에 맞춰 마을 주민과 나누는 대화를 직접 지었다.
// 과마다 학습 포인트 하나와 "자주 쓰는 표현" 하나를 함께 배운다. 대화 줄 형식은 data-conv.js 와 같다.
(function () {
  function E(title, point, ex, dlg) {
    var rule = point + '<div class="ono"><span>자주 쓰는 표현</span><b class="lang-en">' + ex[0] + '</b><small>' + ex[1] + '</small></div>';
    return { title: title, rule: rule, dlg: dlg };
  }

  window.LANGS.en.units.push({ title: '생활 회화 B2 (1~12과)', level: 'CO', stages: [
    E('B2 1과 · If only I had known', '<p>지난 일을 아쉬워할 때: <b>If + had + p.p., would have + p.p.</b></p><p>If I <b>had known</b>, I <b>would have</b> come earlier.</p>', ['What a shame!', '정말 아쉽네요!'], `
A|You missed a great party last night.|어젯밤 멋진 파티를 놓쳤어요.
B|Oh no. If I had known, I would have come.|아, 이런. 알았더라면 갔을 텐데요.
A|Didn't you get my message?|제 메시지 못 받았어요?
B|My phone was off all day. What a shame!|하루 종일 휴대폰이 꺼져 있었어요. 정말 아쉽네요!
A*|Don't worry. We're having another one next month.|걱정 마요. 다음 달에 또 해요.
B|Great. This time I won't miss it.|좋아요. 이번엔 안 놓칠게요.`),
    E('B2 2과 · I wish I could…', '<p>지금 바라는 일: <b>I wish + 과거형</b>. 지난 일을 아쉬워할 때: <b>I wish + had + p.p.</b></p>', ['I could kick myself.', '내가 너무 한심해요.'], `
A|How was your job interview?|면접은 어땠어요?
B|Not great. I wish I had prepared more.|별로였어요. 더 준비했더라면 좋았을 텐데요.
A|What went wrong?|뭐가 잘못됐어요?
B|I forgot the company's name for a second. I could kick myself.|회사 이름을 잠깐 잊어버렸어요. 제가 너무 한심해요.
A*|Everyone makes mistakes. I wish I could help.|누구나 실수해요. 제가 도울 수 있으면 좋겠네요.
B|Thanks. Next time I'll be ready.|고마워요. 다음엔 준비할게요.`),
    E('B2 3과 · She must have…', '<p>지난 일을 추측할 때: <b>must have</b> (분명 ~했을 것), <b>might have</b> (~했을지도), <b>can\'t have</b> (~했을 리 없어).</p>', ['That explains it.', '그래서 그랬구나.'], `
A|Mina didn't answer my calls all day.|미나가 하루 종일 전화를 안 받았어요.
B|She must have been busy at work.|분명 일하느라 바빴을 거예요.
A|But she always answers in the evening.|그런데 저녁엔 늘 받거든요.
B|Or she might have lost her phone.|아니면 휴대폰을 잃어버렸을지도 몰라요.
A*|Oh, she said she was going hiking today.|아, 오늘 등산 간다고 했었어요.
B|That explains it. There's no signal on the mountain.|그래서 그랬구나. 산에서는 신호가 안 잡혀요.`),
    E('B2 4과 · It\'s being repaired', '<p>지금 되고 있는 중: <b>is being + p.p.</b> / 이미 되어 있는: <b>has been + p.p.</b></p>', ['How long will it take?', '얼마나 걸릴까요?'], `
A|Is the elevator working again?|승강기 다시 돼요?
B|Not yet. It's being repaired right now.|아직이요. 지금 고치는 중이에요.
A|How long will it take?|얼마나 걸릴까요?
B|They said it will have been fixed by tonight.|오늘 밤까지는 고쳐 놓는대요.
A*|Then I'll have to take the stairs.|그럼 계단으로 가야겠네요.
B|Me too. Ten floors is a lot!|저도요. 10층은 꽤 높아요!`),
    E('B2 5과 · I\'d rather…', '<p>더 좋아하는 쪽을 고를 때: <b>I\'d rather + 동사</b> (than …).</p><p>남에게 바랄 때: I\'d rather you <b>didn\'t</b> … (과거형).</p>', ['I\'d rather not.', '안 하는 게 좋겠어요.'], `
A|Shall we eat out tonight?|오늘 밤 외식할까요?
B|I'd rather stay in. I'm really tired.|집에 있는 게 좋겠어요. 정말 피곤해요.
A|Then shall I order a pizza?|그럼 피자 시킬까요?
B|I'd rather have something healthy.|건강한 걸 먹고 싶어요.
A*|How about I cook some soup?|제가 수프를 끓이면 어때요?
B|Perfect. I'd rather you didn't make it too spicy, though.|딱 좋아요. 그래도 너무 맵게는 안 했으면 해요.`),
    E('B2 6과 · Although it was hard…', '<p>양보할 때: <b>although / even though</b> + 문장, <b>despite / in spite of</b> + 명사·-ing.</p>', ['It was worth it.', '그럴 만한 가치가 있었어요.'], `
A|I heard you finished the marathon!|마라톤 완주했다면서요!
B|Yes! Although it was really hard, I didn't give up.|네! 정말 힘들었지만 포기하지 않았어요.
A|Despite the rain, too?|비가 왔는데도요?
B|Yes. My legs still hurt, but it was worth it.|네. 아직 다리가 아프지만 그럴 만한 가치가 있었어요.
A*|Even though I can't run, I'd love to try one day.|저는 못 뛰지만 언젠가 해 보고 싶어요.
B|You should start with a short race.|짧은 대회부터 시작해 봐요.`),
    E('B2 7과 · Having said that…', '<p>의견을 조심스럽게 말할 때: <b>To be honest</b>, <b>Having said that</b>, <b>On the other hand</b>.</p>', ['I see your point, but…', '무슨 말인지 알지만…'], `
A|I think we should build a new parking lot.|새 주차장을 지어야 한다고 생각해요.
B|I see your point, but we'd lose the park.|무슨 말인지 알지만 공원이 없어져요.
A|True. Having said that, parking is a real problem.|맞아요. 그렇긴 해도 주차는 정말 문제예요.
B|On the other hand, more people could take the bus.|한편으로는 더 많은 사람이 버스를 탈 수도 있어요.
A*|To be honest, I hadn't thought of that.|솔직히 그건 생각 못 했어요.
B|Let's bring both ideas to the meeting.|두 의견 모두 회의에 가져가요.`),
    E('B2 8과 · Not only… but also', '<p>둘 다 강조할 때: <b>not only A but also B</b>.</p><p>문장 앞에 Not only가 오면 순서가 바뀌어요: <b>Not only is it</b> cheap, but it\'s also fast.</p>', ['It\'s a no-brainer.', '고민할 필요도 없어요.'], `
A|Why did you choose this phone?|왜 이 휴대폰을 골랐어요?
B|Not only is it cheap, but it's also very fast.|쌀 뿐만 아니라 아주 빨라요.
A|What about the camera?|카메라는요?
B|It takes great photos, not only in the day but also at night.|낮뿐만 아니라 밤에도 사진이 잘 나와요.
A*|Sounds like a good deal.|좋은 거래 같네요.
B|It's a no-brainer. I'd buy it again.|고민할 필요도 없어요. 또 사라면 살 거예요.`),
    E('B2 9과 · You\'re supposed to…', '<p>규칙이나 예정: <b>be supposed to + 동사</b> (~하기로 되어 있다).</p><p>과거형 was supposed to는 "하기로 했는데 안 했다"는 뜻이 돼요.</p>', ['My bad.', '내 잘못이에요.'], `
A|You're not supposed to park here.|여기 주차하시면 안 돼요.
B|Oh, sorry. I didn't see the sign.|아, 죄송해요. 표지판을 못 봤어요.
A|It's for delivery trucks only.|배달 트럭 전용이에요.
B|My bad. I'll move it right away.|제 잘못이에요. 바로 옮길게요.
A*|Weren't you supposed to meet someone at noon?|12시에 누구 만나기로 하지 않았어요?
B|Yes! I'm going to be late. Thanks for reminding me.|맞아요! 늦겠네요. 알려 줘서 고마워요.`),
    E('B2 10과 · Could you possibly…?', '<p>아주 공손하게 부탁할 때: <b>Could you possibly…?</b>, <b>Would you mind …ing?</b>, <b>I was wondering if…</b></p>', ['I\'d really appreciate it.', '정말 고맙겠어요.'], `
A|I was wondering if you could help me move on Saturday.|토요일에 이사하는 거 도와줄 수 있을까 해서요.
B|Sure. What time?|그럼요. 몇 시에요?
A|Would you mind coming at eight?|8시에 와 줄 수 있어요?
B|That's a bit early, but OK.|좀 이르지만 괜찮아요.
A*|I'd really appreciate it. I'll buy you lunch.|정말 고마워요. 점심 살게요.
B|Deal. Could you possibly get some boxes too?|좋아요. 상자도 좀 구해 줄 수 있어요?`),
    E('B2 11과 · Looking back…', '<p>지난 일을 돌아볼 때: <b>Looking back</b>, <b>At the time</b>, <b>used to</b> / <b>would</b> (~하곤 했다).</p>', ['Time flies.', '시간 정말 빠르네요.'], `
A|Is that you in the photo?|사진 속 사람이 당신이에요?
B|Yes, that was twenty years ago. Time flies.|네, 20년 전이에요. 시간 정말 빠르네요.
A|Where was it taken?|어디서 찍었어요?
B|At my grandmother's farm. We would go there every summer.|할머니 농장에서요. 여름마다 거기 가곤 했어요.
A*|Looking back, do you miss those days?|돌아보면 그때가 그리워요?
B|Very much. At the time, I didn't realize how happy I was.|아주 많이요. 그때는 내가 얼마나 행복한지 몰랐어요.`),
    E('B2 12과 · By the time…', '<p>미래의 어느 때까지 끝나 있을 일: <b>will have + p.p.</b></p><p>그때 하고 있을 일: <b>will be + -ing</b>.</p>', ['Fingers crossed!', '잘되길 빌어요!'], `
A|When does your new restaurant open?|새 식당은 언제 열어요?
B|Next Friday. By then, we'll have finished the kitchen.|다음 주 금요일이요. 그때까지는 주방을 다 마칠 거예요.
A|You must be excited.|정말 설레겠어요.
B|And nervous! This time next week, I'll be cooking for a hundred people.|떨리기도 해요! 다음 주 이맘때면 백 명을 위해 요리하고 있을 거예요.
A*|I'm sure it'll be a big success.|분명 크게 성공할 거예요.
B|Fingers crossed! I'll save you a table.|잘되길 빌어 줘요! 자리 하나 맡아 둘게요.`)
  ] });
})();
