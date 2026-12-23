// 영어 문법 더하기 (말씨정원). Cambridge·British Council의 CEFR 문법 목록(Core Inventory) 순서를 참고해 A1~A2 기초, B1, B2 문장을 직접 썼다.
// xf 한 줄: 문제|정답|오답;오답;오답|뜻
(function () {
  function G(title, rule, xf, sents) { return { title: title, rule: rule, xf: xf, sents: sents }; }
  window.LANGS.en.units.push({ title: '문법 · 기초 다지기 (A1~A2)', level: 'GR', stages: [
    G('명령문 · Don\'t', '<p>동사 원형으로 시작하면 "~해요"라는 부탁·지시가 돼요: <b>Open</b> the door.</p><p>"~하지 마요"는 앞에 <b>Don\'t</b>: <b>Don\'t</b> run. 부드럽게 말할 때는 please를 붙여요.</p>', `
(문을 열어요) ___ the door|Open the door|Opens the door;Opening the door;To open the door|문을 열어요
(뛰지 마요) ___ run|Don't run|Not run;No run;Doesn't run|뛰지 마요
(앉아요) Please ___ down|Please sit down|Please sits down;Please sitting down;Please to sit down|앉으세요
(만지지 마요) ___ touch it|Don't touch it|Not touch it;Doesn't touch it;No touching it|만지지 마세요
(조용히 해요) ___ quiet|Be quiet|Is quiet;Are quiet;Being quiet|조용히 해요
(늦지 마요) ___ late|Don't be late|Don't late;Not be late;Doesn't be late|늦지 마세요`, `
please=부디/close=닫다/the/window=창문|창문 좀 닫아 주세요
don't=~하지 마/worry=걱정하다|걱정하지 마세요`),
    G('목적격 me · him · her · us · them', '<table><tr><td>I → <b>me</b></td><td>he → <b>him</b></td><td>she → <b>her</b></td></tr><tr><td>we → <b>us</b></td><td>they → <b>them</b></td><td>you → <b>you</b></td></tr></table><p>동사나 전치사 뒤에는 목적격을 써요: Call <b>me</b>. I like <b>them</b>.</p>', `
(그를 알아요) I know ___|I know him|I know he;I know his;I know himself|나는 그를 안다
(나를 도와줘요) Help ___|Help me|Help I;Help my;Help mine|나를 도와줘
(그녀와 함께) I went with ___|I went with her|I went with she;I went with hers;I went with shes|나는 그녀와 함께 갔다
(우리에게 전화해요) Call ___ tonight|Call us tonight|Call we tonight;Call our tonight;Call ours tonight|오늘 밤 우리에게 전화해
(그들을 좋아해요) I like ___|I like them|I like they;I like their;I like theirs|나는 그들을 좋아한다
(그녀에게 말해요) Tell ___ the truth|Tell her the truth|Tell she the truth;Tell hers the truth;Tell herself the truth|그녀에게 사실을 말해`, `
can/you/help=돕다/me|저 좀 도와줄래요?
I/miss=그리워하다/them/a/lot=많이|그들이 많이 보고 싶어요`),
    G('this · that · these · those', '<p>가까이 하나 <b>this</b>, 멀리 하나 <b>that</b>.</p><p>가까이 여럿 <b>these</b>, 멀리 여럿 <b>those</b>: these shoes, those birds.</p>', `
(이 가방, 가까이 하나) ___ bag is new|This bag is new|These bag is new;Those bag is new;This bags is new|이 가방은 새것이다
(저 집, 멀리 하나) ___ house is big|That house is big|Those house is big;These house is big;That houses is big|저 집은 크다
(이 신발들, 가까이 여럿) ___ shoes are cheap|These shoes are cheap|This shoes are cheap;That shoes are cheap;These shoe are cheap|이 신발들은 싸다
(저 새들, 멀리 여럿) ___ birds are loud|Those birds are loud|That birds are loud;This birds are loud;Those bird are loud|저 새들은 시끄럽다
(이건 뭐예요?) What is ___?|What is this?|What is these?;What are this?;What is those?|이것은 뭐예요?
(저 사람들은 누구예요?) Who are ___ people?|Who are those people?|Who is those people?;Who are that people?;Who are this people?|저 사람들은 누구예요?`, `
these=이것들의/cookies=쿠키들/are/delicious=맛있는|이 쿠키들 맛있어요
who/is/that/man=남자|저 남자는 누구예요?`),
    G('소유격 \'s (~의)', '<p>사람이나 동물 이름 뒤에 <b>\'s</b>를 붙이면 "~의"가 돼요: <b>Mina\'s</b> bag.</p><p>-s로 끝나는 복수는 <b>\'</b>만: my parents\' house.</p>', `
(미나의 가방) This is ___ bag|This is Mina's bag|This is Mina bag;This is Minas bag;This is bag Mina's|이것은 미나의 가방이다
(아빠의 차) It's my ___ car|It's my dad's car|It's my dad car;It's my dads car;It's my car dad's|그건 아빠 차다
(고양이의 꼬리) The ___ tail is long|The cat's tail is long|The cat tail's is long;The cats tail is long;The tail cat's is long|고양이 꼬리가 길다
(부모님의 집) We visited my ___ house|We visited my parents' house|We visited my parent's house;We visited my parents house's;We visited my parentses house|우리는 부모님 댁에 갔다
(오늘의 날씨) ___ weather is nice|Today's weather is nice|Today weather's is nice;Todays' weather is nice;Weather today's is nice|오늘 날씨가 좋다
(톰의 생일) It's ___ birthday|It's Tom's birthday|It's Tom birthday;It's Toms birthday's;It's birthday Tom|톰의 생일이다`, `
this/is/my/sister's=언니의/room=방|여기가 언니 방이에요
where/is/Mina's=미나의/phone=전화기|미나 휴대폰 어디 있어요?`),
    G('장소 전치사 in · on · under · next to', '<p><b>in</b> 안에, <b>on</b> 위에(붙어서), <b>under</b> 아래에, <b>next to</b> 옆에, <b>between</b> 사이에, <b>behind</b> 뒤에.</p>', `
(상자 안에) The cat is ___ the box|The cat is in the box|The cat is on the box;The cat is at the box;The cat is under box|고양이가 상자 안에 있다
(책상 위에) The book is ___ the desk|The book is on the desk|The book is in the desk;The book is at desk;The book is between the desk|책이 책상 위에 있다
(침대 아래에) The shoes are ___ the bed|The shoes are under the bed|The shoes are on the bed;The shoes are in bed;The shoes are next the bed|신발이 침대 아래에 있다
(은행 옆에) The cafe is ___ the bank|The cafe is next to the bank|The cafe is next the bank;The cafe is near to the bank;The cafe is next of the bank|카페는 은행 옆에 있다
(둘 사이에) I sat ___ Tom and Mina|I sat between Tom and Mina|I sat among Tom and Mina;I sat next Tom and Mina;I sat in Tom and Mina|나는 톰과 미나 사이에 앉았다
(문 뒤에) The broom is ___ the door|The broom is behind the door|The broom is back the door;The broom is after the door;The broom is behind of the door|빗자루는 문 뒤에 있다`, `
my/keys=열쇠들/are/on/the/table=탁자|열쇠는 탁자 위에 있어요
the/dog=개/is/under/the/bed=침대|개가 침대 밑에 있어요`),
    G('과거 부정·질문 did · didn\'t', '<p>과거의 부정은 <b>didn\'t</b> + 동사 원형: I <b>didn\'t go</b>.</p><p>질문은 <b>Did</b> + 주어 + 동사 원형: <b>Did</b> you <b>see</b> it?</p>', `
I went home → 부정|I didn't go home|I didn't went home;I don't went home;I not went home|나는 집에 가지 않았다
She saw the movie → 질문|Did she see the movie?|Did she saw the movie?;Does she saw the movie?;She did see the movie?|그녀가 그 영화를 봤어?
They played tennis → 부정|They didn't play tennis|They didn't played tennis;They not played tennis;They doesn't play tennis|그들은 테니스를 치지 않았다
You called me → 질문|Did you call me?|Did you called me?;Do you called me?;You did call me?|나한테 전화했어?
He ate breakfast → 부정|He didn't eat breakfast|He didn't ate breakfast;He doesn't ate breakfast;He not ate breakfast|그는 아침을 먹지 않았다
We won the game → 질문|Did we win the game?|Did we won the game?;Do we won the game?;Did won we the game?|우리가 경기에서 이겼어?`, `
did/you/sleep=자다/well=잘|잘 잤어요?
I/didn't=~하지 않았다/see=보다/him|그를 못 봤어요`),
    G('Would you like · I\'d like', '<p>정중하게 권할 때 <b>Would you like</b> + 명사/to 동사?</p><p>원하는 것을 공손히 말할 때 <b>I\'d like</b> (= I would like) + 명사/to 동사.</p>', `
(차 드실래요?) ___ some tea?|Would you like some tea?|Do you like some tea?;Would you some tea?;Will you like some tea?|차 좀 드실래요?
(커피 주세요) ___ a coffee, please|I'd like a coffee, please|I like a coffee, please;I'd liking a coffee, please;I would a coffee, please|커피 한 잔 주세요
(가고 싶어요) I'd like ___ home|I'd like to go home|I'd like go home;I'd like going home;I'd like goes home|집에 가고 싶어요
(함께 가실래요?) Would you like ___ us?|Would you like to join us?|Would you like join us?;Would you like joining us?;Would you like joins us?|우리랑 같이 가실래요?
(예약하고 싶어요) I'd like ___ a table|I'd like to book a table|I'd like book a table;I'd like booking a table;I like to booking a table|자리를 예약하고 싶어요
(뭘 드시겠어요?) What ___ to eat?|What would you like to eat?|What do you like to eat now?;What would you like eat?;What you would like to eat?|뭘 드시겠어요?`, `
would/you/like=원하다/some/water=물|물 좀 드릴까요?
I'd/like=원하다/the/fish=생선|저는 생선으로 할게요`),
    G('Could you · Can I 부탁하기', '<p>부탁할 때 <b>Can you</b> ~? 보다 <b>Could you</b> ~?가 더 공손해요.</p><p>허락을 구할 때는 <b>Can I</b> ~? / <b>May I</b> ~?</p>', `
(도와주시겠어요?) ___ help me?|Could you help me?|Could you helping me?;Could you to help me?;Could helps you me?|저 좀 도와주시겠어요?
(창문 좀 열어 주실래요?) Could you ___ the window?|Could you open the window?|Could you opening the window?;Could you to open the window?;Could you opened the window?|창문 좀 열어 주시겠어요?
(들어가도 돼요?) ___ come in?|Can I come in?|Can I to come in?;Do I can come in?;Can I coming in?|들어가도 돼요?
(화장실 써도 될까요?) ___ use your bathroom?|May I use your bathroom?|May I to use your bathroom?;May I using your bathroom?;I may use your bathroom?|화장실 좀 써도 될까요?
(다시 말해 주시겠어요?) Could you ___ that again?|Could you say that again?|Could you says that again?;Could you saying that again?;Could you to say that again?|다시 말씀해 주시겠어요?
(천천히 말해 주실래요?) Could you speak ___?|Could you speak more slowly?|Could you speak more slow?;Could you speak slowlier?;Could you more speak slowly?|좀 더 천천히 말씀해 주시겠어요?`, `
could/you/pass=건네다/the/salt=소금|소금 좀 건네주시겠어요?
can/I/sit=앉다/here=여기|여기 앉아도 돼요?`),
    G('How many · How much', '<p>셀 수 있는 것(사과, 책): <b>How many</b> + 복수.</p><p>셀 수 없는 것(물, 돈, 시간): <b>How much</b>. 값을 물을 때도 How much.</p>', `
(사과 몇 개?) ___ apples do you want?|How many apples do you want?|How much apples do you want?;How many apple do you want?;How much apple do you want?|사과 몇 개 원해요?
(물 얼마나?) ___ water do you drink?|How much water do you drink?|How many water do you drink?;How many waters do you drink?;How much waters do you drink?|물을 얼마나 마셔요?
(이거 얼마예요?) ___ is this?|How much is this?|How many is this?;How much are this?;How many are this?|이거 얼마예요?
(몇 명?) ___ people came?|How many people came?|How much people came?;How many peoples came?;How much peoples came?|몇 명이 왔어요?
(시간 얼마나?) ___ time do we have?|How much time do we have?|How many time do we have?;How many times do we have now?;How much times do we have?|시간이 얼마나 있어요?
(형제가 몇 명?) ___ brothers do you have?|How many brothers do you have?|How much brothers do you have?;How many brother do you have?;How much brother do you have?|형제가 몇 명이에요?`, `
how/much=얼마/is/it|얼마예요?
how/many=몇/cats=고양이들/do/you/have=가지다|고양이 몇 마리 키워요?`),
    G('부사 -ly (어떻게)', '<p>형용사 끝에 <b>-ly</b>를 붙이면 "~하게"가 돼요: slow → <b>slowly</b>, quiet → <b>quietly</b>.</p><p>-y로 끝나면 -ily: happy → happily. 불규칙: good → <b>well</b>, fast → fast.</p>', `
(천천히) Please walk ___|Please walk slowly|Please walk slow;Please walk slowlly;Please walk slowing|천천히 걸어 주세요
(조용히) She spoke ___|She spoke quietly|She spoke quiet;She spoke quietely;She spoke quietness|그녀는 조용히 말했다
(잘) He sings ___|He sings well|He sings good;He sings goodly;He sings wells|그는 노래를 잘한다
(행복하게) They lived ___|They lived happily|They lived happy;They lived happyly;They lived happiness|그들은 행복하게 살았다
(빨리) She runs ___|She runs fast|She runs fastly;She runs fasting;She runs faster than|그녀는 빨리 달린다
(조심스럽게) Drive ___|Drive carefully|Drive careful;Drive carefuly;Drive carefulness|조심해서 운전해`, `
he/speaks=말하다/English=영어/very/well=잘|그는 영어를 아주 잘해요
please/speak=말하다/quietly=조용히|조용히 말해 주세요`),
    G('현재형과 현재진행형', '<p>늘 하는 일·습관은 현재형: I <b>drink</b> coffee every day.</p><p>지금 하고 있는 일은 현재진행형 <b>am/is/are + -ing</b>: I <b>am drinking</b> coffee now.</p>', `
(매일 걸어요) I ___ to work every day|I walk to work every day|I am walking to work every day;I walks to work every day;I walking to work every day|나는 매일 걸어서 출근한다
(지금 비가 와요) It ___ now|It is raining now|It rains now;It raining now;It is rain now|지금 비가 오고 있다
(그녀는 보통 7시에 일어나요) She usually ___ up at seven|She usually gets up at seven|She usually is getting up at seven;She usually get up at seven;She usually getting up at seven|그녀는 보통 7시에 일어난다
(그는 지금 요리하고 있어요) He ___ dinner right now|He is cooking dinner right now|He cooks dinner right now;He cooking dinner right now;He is cook dinner right now|그는 지금 저녁을 만들고 있다
(뭐 하고 있어요?) What ___ you doing?|What are you doing?|What do you doing?;What is you doing?;What you are doing?|뭐 하고 있어요?
(주말마다 뭐 해요?) What ___ you do on weekends?|What do you do on weekends?|What are you do on weekends?;What does you do on weekends?;What you do on weekends?|주말마다 뭐 해요?`, `
I'm/reading=읽고 있는/a/book=책/now=지금|지금 책 읽고 있어요
I/read=읽다/every/night=밤|저는 밤마다 책을 읽어요`),
    G('as … as (~만큼)', '<p><b>as + 형용사 + as</b>: "~만큼 …한": I\'m <b>as tall as</b> my dad.</p><p>부정은 <b>not as … as</b>: "~만큼 …하지 않은".</p>', `
(아빠만큼 키 커요) I'm ___ my dad|I'm as tall as my dad|I'm as taller as my dad;I'm tall as my dad;I'm as tall than my dad|나는 아빠만큼 키가 크다
(어제만큼 춥지 않아요) It's not ___ yesterday|It's not as cold as yesterday|It's not as colder as yesterday;It's not cold as yesterday;It's not as cold than yesterday|어제만큼 춥지 않다
(언니만큼 빨라요) She runs ___ her sister|She runs as fast as her sister|She runs as faster as her sister;She runs fast as her sister;She runs as fast than her sister|그녀는 언니만큼 빨리 달린다
(생각만큼 어렵지 않아요) It's not ___ I thought|It's not as hard as I thought|It's not as harder as I thought;It's not hard as I thought;It's not as hard than I thought|생각만큼 어렵지 않다
(최대한 빨리) Come ___ possible|Come as soon as possible|Come as sooner as possible;Come soon as possible;Come as soon than possible|가능한 한 빨리 와
(예전만큼 바쁘지 않아요) I'm not ___ before|I'm not as busy as before|I'm not as busier as before;I'm not busy as before;I'm not as busy than before|예전만큼 바쁘지 않다`, `
call=전화하다/me/as/soon/as/possible=가능한|가능한 한 빨리 전화 주세요
it's/not/as/hard=어려운/as/it/looks=보이다|보기만큼 어렵지 않아요`)
  ]});
  window.LANGS.en.units.push({ title: '문법 · B1 문장', level: 'GR', stages: [
    G('현재완료 for · since', '<p>과거부터 지금까지 이어진 일: <b>have/has + p.p.</b></p><p>기간은 <b>for</b> (for two years), 시작점은 <b>since</b> (since 2020).</p>', `
(3년 동안 살았어요) I have lived here ___ three years|I have lived here for three years|I have lived here since three years;I have lived here during three years;I have lived here from three years|나는 3년 동안 여기 살았다
(2020년부터 일했어요) She has worked here ___ 2020|She has worked here since 2020|She has worked here for 2020;She has worked here from 2020 to;She has worked here during 2020|그녀는 2020년부터 여기서 일했다
(어릴 때부터 알았어요) We have known each other ___ we were kids|We have known each other since we were kids|We have known each other for we were kids;We have knew each other since we were kids;We know each other since we were kids|우리는 어릴 때부터 서로 알았다
(얼마나 오래 기다렸어요?) How long ___ waiting?|How long have you been waiting?|How long are you waiting?;How long did you been waiting?;How long have you waiting?|얼마나 오래 기다렸어요?
(일주일째 아파요) He has been sick ___ a week|He has been sick for a week|He has been sick since a week;He is sick since a week;He has been sick from a week|그는 일주일째 아프다
(월요일부터 못 봤어요) I haven't seen her ___ Monday|I haven't seen her since Monday|I haven't seen her for Monday;I didn't see her since Monday;I haven't saw her since Monday|월요일부터 그녀를 못 봤다`, `
I've=나는 ~해 왔다/lived=살았다/here/for/ten=10/years=년|저는 여기서 10년 살았어요
we've=우리는 ~해 왔다/been/friends=친구들/since/school=학교|우리는 학교 때부터 친구예요`),
    G('현재완료와 과거형', '<p>언제인지 말하면 과거형: I <b>saw</b> it <b>yesterday</b>.</p><p>언제인지 말하지 않고 경험·결과만 말하면 현재완료: I <b>have seen</b> it.</p>', `
(어제 봤어요) I ___ that movie yesterday|I saw that movie yesterday|I have seen that movie yesterday;I have saw that movie yesterday;I seen that movie yesterday|나는 어제 그 영화를 봤다
(본 적 있어요) I ___ that movie before|I have seen that movie before|I saw that movie before already;I have saw that movie before;I seen that movie before|나는 그 영화를 전에 본 적 있다
(작년에 갔어요) We ___ to Japan last year|We went to Japan last year|We have gone to Japan last year;We have been to Japan last year;We go to Japan last year|우리는 작년에 일본에 갔다
(방금 끝냈어요) I ___ just finished|I have just finished|I just have finish;I did just finished;I have just finish|방금 끝냈다
(언제 왔어요?) When ___ arrive?|When did you arrive?|When have you arrived?;When did you arrived?;When you arrived?|언제 도착했어요?
(아직 못 먹었어요) I ___ eaten yet|I haven't eaten yet|I didn't eaten yet;I haven't ate yet;I don't eaten yet|아직 안 먹었다`, `
have/you/ever=한 번이라도/tried=먹어 보았다/kimchi=김치|김치 먹어 본 적 있어요?
I/went=갔다/there/last=지난/summer=여름|작년 여름에 거기 갔어요`),
    G('현재완료진행 have been -ing', '<p>과거에 시작해서 지금까지 계속하고 있는 일: <b>have/has been + -ing</b>.</p><p>얼마나 오래 했는지 말할 때 자주 써요: I\'ve <b>been studying</b> for two hours.</p>', `
(두 시간째 공부하고 있어요) I ___ for two hours|I have been studying for two hours|I am studying for two hours;I have studying for two hours;I have been study for two hours|두 시간째 공부하고 있다
(아침부터 비가 와요) It ___ since morning|It has been raining since morning|It is raining since morning;It has raining since morning;It have been raining since morning|아침부터 비가 오고 있다
(오래 기다렸어요) We ___ for a long time|We have been waiting for a long time|We are waiting for a long time;We have waiting for a long time;We has been waiting for a long time|우리는 오래 기다리고 있다
(요즘 뭐 하고 지냈어요?) What ___ lately?|What have you been doing lately?|What are you been doing lately?;What did you been doing lately?;What have you doing lately?|요즘 뭐 하고 지냈어요?
(3년째 영어를 배우고 있어요) She ___ English for three years|She has been learning English for three years|She is learning English for three years;She has learning English for three years;She have been learning English for three years|그녀는 3년째 영어를 배우고 있다
(하루 종일 일했어요) He ___ all day|He has been working all day|He is working all day long ago;He has working all day;He have been working all day|그는 하루 종일 일하고 있다`, `
I've/been/learning=배우고 있는/English=영어/for/a/year=1년|1년째 영어를 배우고 있어요
it's/been/snowing=눈이 오는/all/day=하루 종일|하루 종일 눈이 와요`),
    G('과거완료 had + p.p.', '<p>과거의 어느 때보다 <b>더 먼저</b> 일어난 일: <b>had + p.p.</b></p><p>When I arrived, the bus <b>had left</b>. (내가 도착했을 때 버스는 이미 떠났다)</p>', `
(도착했을 때 버스가 떠났어요) When I arrived, the bus ___|When I arrived, the bus had left|When I arrived, the bus has left;When I arrived, the bus had leave;When I arrived, the bus leaves|내가 도착했을 때 버스는 이미 떠났다
(전에 만난 적이 있었어요) I ___ him before|I had met him before|I have met him before then;I had meet him before;I had meeting him before|나는 전에 그를 만난 적이 있었다
(집에 오니 이미 먹었어요) They ___ when I got home|They had already eaten when I got home|They have already eaten when I got home;They had already ate when I got home;They already eat when I got home|내가 집에 왔을 때 그들은 이미 먹었다
(잊어버린 걸 알았어요) I realized I ___ my keys|I realized I had forgotten my keys|I realized I have forgotten my keys;I realized I had forget my keys;I realized I forgetting my keys|열쇠를 잊어버린 걸 알았다
(그 영화를 본 적이 없었어요) She ___ the movie before|She had never seen the movie before|She has never seen the movie before then;She had never saw the movie before;She never had see the movie before|그녀는 그 영화를 전에 본 적이 없었다
(가게가 문을 닫았더라고요) The store ___ by the time we got there|The store had closed by the time we got there|The store has closed by the time we got there;The store had close by the time we got there;The store closes by the time we got there|우리가 갔을 때 가게는 문을 닫았다`, `
the/movie=영화/had/started=시작했다/when/we/arrived=도착했다|우리가 도착했을 때 영화는 이미 시작했어요
I/had/never=한 번도 ~않다/seen=보았다/snow=눈/before=전에|그 전에는 눈을 본 적이 없었어요`),
    G('used to (~하곤 했다)', '<p>예전에는 했지만 지금은 하지 않는 일: <b>used to + 동사 원형</b>.</p><p>부정 didn\'t use to, 질문 Did you use to ~?</p>', `
(예전에 담배를 피웠어요) I ___ smoke|I used to smoke|I use to smoke;I used to smoking;I am used to smoke|나는 예전에 담배를 피웠다
(예전엔 여기 살았어요) She ___ live here|She used to live here|She uses to live here;She used to living here;She was used to live here|그녀는 예전에 여기 살았다
(예전엔 커피를 안 마셨어요) I ___ drink coffee|I didn't use to drink coffee|I didn't used to drinking coffee;I don't used to drink coffee;I used to not drinking coffee|나는 예전엔 커피를 마시지 않았다
(어릴 때 피아노 쳤어요?) Did you ___ play the piano?|Did you use to play the piano?|Did you used to playing the piano?;Do you used to play the piano?;Did you use to playing the piano?|어릴 때 피아노를 쳤어요?
(여기 공원이 있었어요) There ___ be a park here|There used to be a park here|There use to be a park here;There used to being a park here;There was used to be a park here|여기에 공원이 있었다
(우리는 자주 놀러 갔어요) We ___ go there a lot|We used to go there a lot|We use to go there a lot;We used to going there a lot;We are used to go there a lot|우리는 거기 자주 가곤 했다`, `
I/used/to=~하곤 했다/live=살다/in/Busan=부산|예전에 부산에 살았어요
there/used/to=~하곤 했다/be/a/school=학교/here|여기에 학교가 있었어요`),
    G('will과 be going to', '<p>말하는 순간 정한 일·예측은 <b>will</b>: I\'ll get it!</p><p>이미 정해 둔 계획·눈앞의 징조는 <b>be going to</b>: I\'m going to visit Paris. Look at the clouds, it\'s going to rain.</p>', `
(전화 왔어요, 내가 받을게요) The phone is ringing. I ___ it|The phone is ringing. I'll get it|The phone is ringing. I'm going to get it next year;The phone is ringing. I get it tomorrow;The phone is ringing. I will to get it|전화 온다. 내가 받을게
(다음 달에 이사할 거예요, 정해 둔 계획) We ___ move next month|We're going to move next month|We going to move next month;We're go to move next month;We're going move next month|우리는 다음 달에 이사할 예정이다
(구름 봐요, 비가 오겠어요) Look at the clouds. It ___ rain|Look at the clouds. It's going to rain|Look at the clouds. It going to rain;Look at the clouds. It's going rain;Look at the clouds. It goes to rain|구름 좀 봐. 비가 오겠다
(아마 늦을 거예요) I think he ___ be late|I think he will be late|I think he wills be late;I think he will is late;I think he will being late|그는 아마 늦을 것 같다
(뭐 할 거예요?) What ___ do this weekend?|What are you going to do this weekend?|What are you go to do this weekend?;What you are going to do this weekend?;What are you going do this weekend?|이번 주말에 뭐 할 거예요?
(도와줄게요) Don't worry, I ___ help you|Don't worry, I'll help you|Don't worry, I help you tomorrow;Don't worry, I'll helping you;Don't worry, I'll to help you|걱정 마, 내가 도와줄게`, `
I'll=나는 ~할 것이다/call=전화하다/you/later=나중에|나중에 전화할게요
we're/going/to=~할 예정이다/travel=여행하다/in/May=5월|우리는 5월에 여행 갈 거예요`),
    G('조건문 if + 현재, will', '<p>앞으로 있을 법한 일: <b>If + 현재형, will + 동사</b>.</p><p>If it <b>rains</b>, I <b>will</b> stay home. (if 쪽에는 will을 쓰지 않아요)</p>', `
(비가 오면 집에 있을게요) If it ___, I will stay home|If it rains, I will stay home|If it will rain, I will stay home;If it rain, I will stay home;If it rained, I will stay home|비가 오면 집에 있을 것이다
(서두르면 탈 수 있어요) If we hurry, we ___ the bus|If we hurry, we will catch the bus|If we hurry, we catch the bus yesterday;If we hurry, we caught the bus;If we hurry, we will catching the bus|서두르면 버스를 탈 것이다
(시간 있으면 전화해요) If you ___ time, call me|If you have time, call me|If you will have time, call me;If you had time, call me now;If you has time, call me|시간 있으면 전화해
(얼음을 데우면 녹아요) If you heat ice, it ___|If you heat ice, it melts|If you heat ice, it melted;If you heat ice, it melting;If you heat ice, it will melted|얼음을 데우면 녹는다
(늦으면 기다리지 마요) If I ___ late, don't wait for me|If I am late, don't wait for me|If I will be late, don't wait for me;If I be late, don't wait for me;If I late, don't wait for me|내가 늦으면 기다리지 마
(공부하면 합격할 거예요) If she studies, she ___|If she studies, she will pass|If she studies, she passes yesterday;If she studies, she will passes;If she studies, she will passing|그녀가 공부하면 합격할 것이다`, `
if/it/rains=비가 오다/we'll/stay=머무르다/home=집|비가 오면 집에 있을 거예요
if/you/need=필요하다/help=도움/call=전화하다/me|도움이 필요하면 전화해요`),
    G('가정법 If I were · would', '<p>지금 사실이 아닌 일을 상상할 때: <b>If + 과거형, would + 동사</b>.</p><p>If I <b>had</b> money, I <b>would</b> buy it. be동사는 주로 <b>were</b>: If I <b>were</b> you, ...</p>', `
(내가 너라면 갈 거야) If I ___ you, I would go|If I were you, I would go|If I am you, I would go;If I will be you, I would go;If I be you, I would go|내가 너라면 갈 텐데
(돈이 있다면 살 텐데) If I had money, I ___ it|If I had money, I would buy it|If I had money, I will buy it;If I had money, I would bought it;If I had money, I buy it|돈이 있다면 그걸 살 텐데
(차가 있다면 운전해 갈 텐데) If we ___ a car, we would drive|If we had a car, we would drive|If we have a car, we would drive;If we would have a car, we would drive;If we has a car, we would drive|차가 있다면 운전해서 갈 텐데
(날 수 있다면 어디로?) If you could fly, where ___ go?|If you could fly, where would you go?|If you could fly, where will you go?;If you could fly, where you would go?;If you could fly, where would you went?|날 수 있다면 어디로 갈래?
(시간이 더 있다면 배울 텐데) If I had more time, I ___ Spanish|If I had more time, I would learn Spanish|If I had more time, I will learn Spanish;If I had more time, I would learned Spanish;If I had more time, I learn Spanish|시간이 더 있다면 스페인어를 배울 텐데
(그가 여기 있다면 도와줄 텐데) If he ___ here, he would help|If he were here, he would help|If he is here, he would help;If he will be here, he would help;If he be here, he would help|그가 여기 있다면 도와줄 텐데`, `
if/I/were/you=너/I/would/rest=쉬다|내가 너라면 쉬겠어
if/I/won=이겼다/the/lottery=복권/I/would/travel=여행하다|복권에 당첨되면 여행을 다닐 거예요`),
    G('수동태 과거 was · were + p.p.', '<p>과거에 "~되었다·~당했다": <b>was/were + p.p.</b></p><p>누가 했는지는 <b>by</b>로: The bridge <b>was built by</b> the city.</p>', `
(다리가 지어졌어요) The bridge ___ in 1990|The bridge was built in 1990|The bridge built in 1990;The bridge was build in 1990;The bridge were built in 1990|그 다리는 1990년에 지어졌다
(창문들이 깨졌어요) The windows ___ by the storm|The windows were broken by the storm|The windows was broken by the storm;The windows broke by the storm;The windows were break by the storm|창문들이 폭풍에 깨졌다
(그 책은 그녀가 썼어요) The book ___ by her|The book was written by her|The book wrote by her;The book was wrote by her;The book is writing by her|그 책은 그녀가 썼다
(초대받았어요?) ___ invited to the party?|Were you invited to the party?|Did you invited to the party?;Was you invited to the party?;Were you invite to the party?|파티에 초대받았어요?
(도둑이 잡혔어요) The thief ___ by the police|The thief was caught by the police|The thief caught by the police;The thief was catch by the police;The thief were caught by the police|도둑이 경찰에게 잡혔다
(그 차는 일본에서 만들어졌어요) This car ___ in Japan|This car was made in Japan|This car made in Japan;This car was make in Japan;This car were made in Japan|이 차는 일본에서 만들어졌다`, `
this/house=집/was/built=지어진/in/1950|이 집은 1950년에 지어졌어요
we/were/invited=초대받은/to/the/wedding=결혼식|우리는 결혼식에 초대받았어요`),
    G('관계부사 where · 관계대명사 whose', '<p>장소를 설명할 때 <b>where</b>: the town <b>where</b> I grew up.</p><p>"누구의"를 이어 줄 때 <b>whose</b>: the man <b>whose</b> car was stolen.</p>', `
(내가 자란 마을) This is the town ___ I grew up|This is the town where I grew up|This is the town which I grew up;This is the town who I grew up;This is the town whose I grew up|여기가 내가 자란 마을이다
(차를 도둑맞은 남자) He is the man ___ car was stolen|He is the man whose car was stolen|He is the man who car was stolen;He is the man which car was stolen;He is the man where car was stolen|그는 차를 도둑맞은 남자다
(우리가 만난 식당) That's the restaurant ___ we met|That's the restaurant where we met|That's the restaurant who we met;That's the restaurant whose we met;That's the restaurant what we met|저기가 우리가 만난 식당이다
(아버지가 의사인 친구) I have a friend ___ father is a doctor|I have a friend whose father is a doctor|I have a friend who father is a doctor;I have a friend which father is a doctor;I have a friend where father is a doctor|나는 아버지가 의사인 친구가 있다
(내가 일하는 곳) The office ___ I work is small|The office where I work is small|The office which I work is small;The office whose I work is small;The office who I work is small|내가 일하는 사무실은 작다
(이름이 기억나지 않는 사람) The woman ___ name I forgot called me|The woman whose name I forgot called me|The woman who name I forgot called me;The woman which name I forgot called me;The woman where name I forgot called me|이름을 잊어버린 그 여자가 나에게 전화했다`, `
this/is/the/cafe=카페/where/we/first=처음/met=만났다|여기가 우리가 처음 만난 카페예요
I/know=알다/a/girl=소녀/whose/mother=어머니/is/a/singer=가수|어머니가 가수인 여자아이를 알아요`),
    G('간접 의문문 Do you know where …?', '<p>질문을 문장 속에 넣으면 순서가 <b>주어 + 동사</b>로 돌아와요.</p><p>Where is the station? → Do you know <b>where the station is</b>?</p>', `
Where is the station? → Do you know ...?|Do you know where the station is?|Do you know where is the station?;Do you know where the station?;Do you know where does the station is?|역이 어디 있는지 아세요?
What time is it? → Can you tell me ...?|Can you tell me what time it is?|Can you tell me what time is it?;Can you tell me what time does it is?;Can you tell me what is time it?|지금 몇 시인지 알려 줄래요?
Where does she live? → I don't know ...|I don't know where she lives|I don't know where does she live;I don't know where she live;I don't know where lives she|그녀가 어디 사는지 모른다
Why is he angry? → Do you know ...?|Do you know why he is angry?|Do you know why is he angry?;Do you know why he angry is?;Do you know why does he angry?|그가 왜 화났는지 아세요?
How much is it? → Could you tell me ...?|Could you tell me how much it is?|Could you tell me how much is it?;Could you tell me how much does it?;Could you tell me how is it much?|그게 얼마인지 알려 주시겠어요?
When does the movie start? → I wonder ...|I wonder when the movie starts|I wonder when does the movie start;I wonder when the movie start;I wonder when starts the movie|영화가 언제 시작하는지 궁금하다`, `
do/you/know=알다/where/the/bank=은행/is|은행이 어디 있는지 아세요?
I/don't/know=알다/what/time=시간/it/is|지금 몇 시인지 모르겠어요`),
    G('too · enough', '<p><b>too + 형용사</b>: 너무 ~해서 안 되는: too hot to drink.</p><p><b>형용사 + enough</b>: 충분히 ~한: old <b>enough</b>. 명사는 <b>enough + 명사</b>: enough money.</p>', `
(너무 뜨거워서 못 마셔요) The tea is ___ to drink|The tea is too hot to drink|The tea is hot too to drink;The tea is enough hot to drink;The tea is very hot to drink too|차가 너무 뜨거워서 마실 수 없다
(운전할 만큼 나이가 됐어요) She is ___ to drive|She is old enough to drive|She is enough old to drive;She is too old enough to drive;She is old too to drive|그녀는 운전할 만큼 나이가 됐다
(돈이 충분하지 않아요) I don't have ___|I don't have enough money|I don't have money enough now;I don't have too money;I don't have enough of money|돈이 충분하지 않다
(너무 피곤해서 못 가요) I'm ___ to go out|I'm too tired to go out|I'm tired too to go out;I'm enough tired to go out;I'm so tired to go out|너무 피곤해서 나갈 수 없다
(충분히 따뜻해요?) Is it ___ for you?|Is it warm enough for you?|Is it enough warm for you?;Is it too warm enough for you?;Is it warm too for you?|충분히 따뜻해요?
(너무 비싸요) This bag is ___ for me|This bag is too expensive for me|This bag is expensive too for me;This bag is enough expensive for me;This bag is too much expensive for me|이 가방은 나한테 너무 비싸다`, `
it's/too=너무/cold=추운/to/swim=수영하다|수영하기에 너무 추워요
we/have/enough=충분한/time=시간|시간은 충분해요`),
    G('so · such (아주 ~해서)', '<p><b>so + 형용사</b>: It was <b>so</b> cold.</p><p><b>such + (a) + 형용사 + 명사</b>: It was <b>such a</b> cold day. 뒤에 that을 붙이면 "그래서 ~했다".</p>', `
(너무 추웠어요) It was ___ cold that we stayed home|It was so cold that we stayed home|It was such cold that we stayed home;It was so a cold that we stayed home;It was very cold that we stayed home|너무 추워서 우리는 집에 있었다
(정말 멋진 날) It was ___ beautiful day|It was such a beautiful day|It was so a beautiful day;It was such beautiful day;It was so beautiful a day day|정말 아름다운 날이었다
(그는 정말 친절해요) He is ___ kind|He is so kind|He is such kind;He is such a kind;He is so a kind|그는 정말 친절하다
(정말 좋은 사람들) They are ___ nice people|They are such nice people|They are so nice people;They are such a nice people;They are so a nice people|그들은 정말 좋은 사람들이다
(너무 피곤해서 일찍 잤어요) I was ___ tired that I went to bed early|I was so tired that I went to bed early|I was such tired that I went to bed early;I was so a tired that I went to bed early;I was too tired that I went to bed early|너무 피곤해서 일찍 잤다
(정말 긴 영화였어요) It was ___ long movie|It was such a long movie|It was so a long movie;It was such long movie;It was so long movie|정말 긴 영화였다`, `
I'm/so/happy=행복한/for/you|정말 잘됐다, 축하해요
it/was/such/a/fun=재미있는/day=날|정말 재미있는 날이었어요`),
    G('동사 + -ing · to', '<p><b>enjoy, finish, mind, stop</b> 뒤에는 -ing: I enjoy <b>cooking</b>.</p><p><b>want, decide, hope, plan</b> 뒤에는 to + 동사: I want <b>to cook</b>.</p>', `
(요리하는 걸 즐겨요) I enjoy ___|I enjoy cooking|I enjoy to cook;I enjoy cook;I enjoy cooked|나는 요리하는 것을 즐긴다
(가기로 결정했어요) We decided ___|We decided to go|We decided going;We decided go;We decided gone|우리는 가기로 했다
(창문 좀 열어도 될까요?) Do you mind ___ the window?|Do you mind opening the window?|Do you mind to open the window?;Do you mind open the window?;Do you mind opened the window?|창문 좀 열어도 될까요?
(다시 만나길 바라요) I hope ___ you again|I hope to see you again|I hope seeing you again;I hope see you again;I hope saw you again|다시 만나길 바라요
(숙제를 끝냈어요) She finished ___ her homework|She finished doing her homework|She finished to do her homework;She finished do her homework;She finished done her homework|그녀는 숙제를 끝냈다
(이사할 계획이에요) They plan ___ next year|They plan to move next year|They plan moving next year;They plan move next year;They plan moved next year|그들은 내년에 이사할 계획이다`, `
I/enjoy=즐기다/reading=읽기/before/bed=잠|저는 자기 전에 책 읽는 걸 좋아해요
I/want=원하다/to/learn=배우다/French=프랑스어|프랑스어를 배우고 싶어요`),
    G('부가의문문 …, isn\'t it?', '<p>문장 끝에 짧은 질문을 붙여 "그렇죠?"라고 확인해요.</p><p>긍정문 → 부정 꼬리: It\'s cold, <b>isn\'t it</b>? 부정문 → 긍정 꼬리: You don\'t eat meat, <b>do you</b>?</p>', `
It's cold today → 확인|It's cold today, isn't it?|It's cold today, is it?;It's cold today, doesn't it?;It's cold today, isn't today?|오늘 춥죠?
You like coffee → 확인|You like coffee, don't you?|You like coffee, do you?;You like coffee, aren't you?;You like coffee, isn't it?|커피 좋아하죠?
She can swim → 확인|She can swim, can't she?|She can swim, can she?;She can swim, doesn't she?;She can swim, isn't she?|그녀는 수영할 수 있죠?
They aren't here → 확인|They aren't here, are they?|They aren't here, aren't they?;They aren't here, do they?;They aren't here, isn't it?|그들은 여기 없죠?
You didn't call → 확인|You didn't call, did you?|You didn't call, didn't you?;You didn't call, do you?;You didn't call, were you?|전화 안 했죠?
He will come → 확인|He will come, won't he?|He will come, will he?;He will come, doesn't he?;He will come, isn't he?|그는 올 거죠?`, `
it's/a/nice=좋은/day=날/isn't/it|날씨 좋죠?
you're/coming=오는/aren't/you|너 올 거지?`)
  ]});
  window.LANGS.en.units.push({ title: '문법 · B2 문장', level: 'GR', stages: [
    G('가정법 과거완료 If I had known', '<p>과거에 일어나지 않은 일을 상상할 때: <b>If + had + p.p., would have + p.p.</b></p><p>If I <b>had known</b>, I <b>would have</b> helped. (알았더라면 도와줬을 텐데)</p>', `
(알았더라면 도와줬을 텐데) If I had known, I ___ you|If I had known, I would have helped you|If I had known, I would help you yesterday;If I had known, I will have helped you;If I had known, I would have help you|알았더라면 너를 도와줬을 텐데
(일찍 떠났더라면 놓치지 않았을 텐데) If we ___ earlier, we wouldn't have missed it|If we had left earlier, we wouldn't have missed it|If we left earlier, we wouldn't have missed it;If we have left earlier, we wouldn't have missed it;If we had leave earlier, we wouldn't have missed it|일찍 떠났더라면 놓치지 않았을 텐데
(공부했더라면 합격했을 텐데) If she had studied, she ___|If she had studied, she would have passed|If she had studied, she would pass yesterday;If she had studied, she will have passed;If she had studied, she would have pass|공부했더라면 그녀는 합격했을 텐데
(네가 전화했더라면 갔을 텐데) If you ___ me, I would have come|If you had called me, I would have come|If you called me, I would have come;If you have called me, I would have come;If you had call me, I would have come|네가 전화했더라면 갔을 텐데
(비가 오지 않았더라면 소풍 갔을 텐데) If it hadn't rained, we ___ a picnic|If it hadn't rained, we would have had a picnic|If it hadn't rained, we would have a picnic yesterday;If it hadn't rained, we will have had a picnic;If it hadn't rained, we would had a picnic|비가 오지 않았더라면 소풍을 갔을 텐데
(그 말을 들었더라면 믿지 않았을 텐데) If I had heard that, I ___ it|If I had heard that, I wouldn't have believed it|If I had heard that, I won't have believed it;If I had heard that, I wouldn't believe it yesterday;If I had heard that, I wouldn't have believe it|그 말을 들었더라면 믿지 않았을 텐데`, `
if/I/had/known=알았다/I/would/have/come=왔다|알았더라면 왔을 텐데요
if/we/had/left=떠났다/earlier=더 일찍/we/would/have/made=맞췄다/it|더 일찍 출발했더라면 늦지 않았을 텐데요`),
    G('I wish (~라면 좋을 텐데)', '<p>지금 바라는 일: <b>I wish + 과거형</b>: I wish I <b>had</b> a car.</p><p>지나간 일을 아쉬워할 때: <b>I wish + had + p.p.</b>: I wish I <b>had studied</b>.</p>', `
(차가 있으면 좋을 텐데) I wish I ___ a car|I wish I had a car|I wish I have a car;I wish I will have a car;I wish I having a car|차가 있으면 좋을 텐데
(네가 여기 있으면 좋을 텐데) I wish you ___ here|I wish you were here|I wish you are here;I wish you will be here;I wish you be here|네가 여기 있으면 좋을 텐데
(더 공부했더라면 좋았을 텐데) I wish I ___ harder|I wish I had studied harder|I wish I studied harder yesterday then;I wish I have studied harder;I wish I had study harder|더 열심히 공부했더라면 좋았을 텐데
(노래를 잘하면 좋을 텐데) I wish I ___ sing well|I wish I could sing well|I wish I can sing well;I wish I will sing well;I wish I could singing well|노래를 잘할 수 있으면 좋을 텐데
(그 말을 안 했더라면) I wish I ___ that|I wish I hadn't said that|I wish I didn't say that yesterday;I wish I haven't said that;I wish I hadn't say that|그 말을 하지 않았더라면 좋았을 텐데
(덜 추우면 좋을 텐데) I wish it ___ so cold|I wish it weren't so cold|I wish it isn't so cold;I wish it won't be so cold;I wish it not so cold|이렇게 춥지 않으면 좋을 텐데`, `
I/wish=바라다/I/had/more/time=시간|시간이 더 있으면 좋을 텐데요
I/wish/you/were/here=여기|네가 여기 있으면 좋을 텐데`),
    G('간접 화법 said that', '<p>남의 말을 옮길 때 시제를 한 칸 뒤로: "I <b>am</b> tired." → She said (that) she <b>was</b> tired.</p><p>will → would, can → could, 현재완료 → had + p.p.</p>', `
"I am tired." → She said ...|She said she was tired|She said she is tired yesterday;She said I was tired;She said she were tired|그녀는 피곤하다고 말했다
"I will call you." → He said ...|He said he would call me|He said he will call you;He said I would call me;He said he would calls me|그는 나에게 전화하겠다고 했다
"We can help." → They said ...|They said they could help|They said they can helped;They said we could help;They said they could helping|그들은 도울 수 있다고 말했다
"I have finished." → She told me ...|She told me she had finished|She told me she has finished yesterday;She told me I had finished;She told me she had finish|그녀는 끝냈다고 나에게 말했다
"I like it." → He said ...|He said he liked it|He said he likes it yesterday;He said I liked it;He said he like it|그는 그게 좋다고 말했다
"I'm going home." → She said ...|She said she was going home|She said she is going home yesterday;She said I was going home;She said she was go home|그녀는 집에 간다고 말했다`, `
she/said=말했다/she/was/busy=바쁜|그녀는 바쁘다고 했어요
he/told=말했다/me/he/would/come=오다|그는 온다고 했어요`),
    G('간접 화법 asked if · told me to', '<p>질문을 옮길 때: Yes/No 질문은 <b>asked if</b> + 평서문 순서, 의문사 질문은 <b>asked where/what</b> + 주어 + 동사.</p><p>부탁·지시는 <b>told/asked + 사람 + to 동사</b>.</p>', `
"Are you hungry?" → She asked ...|She asked if I was hungry|She asked if was I hungry;She asked am I hungry;She asked if I am hungry yesterday|그녀는 내가 배고픈지 물었다
"Where do you live?" → He asked ...|He asked where I lived|He asked where did I live;He asked where do I live;He asked where I live did|그는 내가 어디 사는지 물었다
"Please wait." → She told me ...|She told me to wait|She told me wait;She told me waiting;She told to me wait|그녀는 나에게 기다리라고 했다
"Don't be late." → He told us ...|He told us not to be late|He told us don't be late;He told us to not late;He told us not be late|그는 우리에게 늦지 말라고 했다
"Can you help me?" → She asked ...|She asked if I could help her|She asked if could I help her;She asked can I help her;She asked if I can help me|그녀는 내가 도와줄 수 있는지 물었다
"What time is it?" → He asked ...|He asked what time it was|He asked what time was it;He asked what time is it;He asked what was time it|그는 몇 시인지 물었다`, `
she/asked=물었다/if/I/was/okay=괜찮은|그녀가 괜찮냐고 물었어요
the/doctor=의사/told=말했다/me/to/rest=쉬다|의사가 쉬라고 했어요`),
    G('추측 must · can\'t (분명 ~일 거야)', '<p>거의 확실한 추측: <b>must be</b> (분명 ~일 것이다).</p><p>확실히 아닐 때: <b>can\'t be</b> (~일 리 없다). 반반이면 might / could.</p>', `
(분명 피곤하겠다, 10시간 일했어) You worked ten hours. You ___ tired|You worked ten hours. You must be tired|You worked ten hours. You can't be tired;You worked ten hours. You must tired;You worked ten hours. You must being tired|10시간 일했으니 분명 피곤하겠다
(그럴 리 없어, 방금 먹었잖아) He ___ hungry. He just ate|He can't be hungry. He just ate|He must be hungry. He just ate;He can't hungry. He just ate;He mustn't being hungry. He just ate|그가 배고플 리 없다. 방금 먹었다
(불이 켜져 있으니 집에 있을 거야) The lights are on. She ___ home|The lights are on. She must be home|The lights are on. She can't be home;The lights are on. She must home;The lights are on. She must to be home|불이 켜져 있다. 그녀는 집에 있을 것이다
(농담이겠지) You ___ serious|You can't be serious|You must be serious now;You can't serious;You can't being serious|농담이겠지(진심일 리 없어)
(그 사람일지도 몰라) That ___ be Tom, but I'm not sure|That might be Tom, but I'm not sure|That must be Tom, but I'm not sure;That can't be Tom, but I'm not sure;That might is Tom, but I'm not sure|저 사람 톰일지도 모르지만 확실하지 않다
(분명 비쌌겠다) That car ___ expensive|That car must be expensive|That car can't be expensive at all;That car must expensive;That car must being expensive|저 차는 분명 비쌀 것이다`, `
you/must/be/tired=피곤한|분명 피곤하겠어요
it/can't/be/true=사실인|그럴 리가 없어요`),
    G('과거 추측 must have · might have', '<p>과거 일을 추측할 때: <b>must have + p.p.</b> (분명 ~했을 것이다), <b>might have + p.p.</b> (~했을지도 모른다), <b>can\'t have + p.p.</b> (~했을 리 없다).</p>', `
(분명 잊어버렸을 거야) She ___ forgotten|She must have forgotten|She must forgotten;She must have forget;She must had forgotten|그녀는 분명 잊어버렸을 것이다
(버스를 놓쳤을지도 몰라) He ___ missed the bus|He might have missed the bus|He might missed the bus;He might have miss the bus;He might has missed the bus|그는 버스를 놓쳤을지도 모른다
(그가 했을 리 없어) He ___ done it. He was with me|He can't have done it. He was with me|He must have done it. He was with me;He can't done it. He was with me;He can't have do it. He was with me|그가 했을 리 없다. 나랑 있었다
(밤새 비가 왔나 봐, 땅이 젖었어) The ground is wet. It ___ rained|The ground is wet. It must have rained|The ground is wet. It must rained;The ground is wet. It can't have rained at all;The ground is wet. It must have rain|땅이 젖었다. 비가 온 게 분명하다
(어딘가에 두고 왔을 거야) I ___ left my phone at the cafe|I might have left my phone at the cafe|I might left my phone at the cafe;I might have leave my phone at the cafe;I might has left my phone at the cafe|카페에 휴대폰을 두고 왔을지도 모른다
(분명 즐거웠겠다) You ___ had a great time|You must have had a great time|You must had a great time;You must have have a great time;You must having a great time|분명 즐거운 시간을 보냈겠다`, `
I/must/have/left=두고 왔다/it/at/home=집|분명 집에 두고 왔나 봐요
they/might/have/gone=갔다/out=밖에|그들은 나갔을지도 몰라요`),
    G('수동태 진행·완료', '<p>지금 되고 있는 중: <b>is being + p.p.</b> (The road <b>is being repaired</b>.)</p><p>이미 되어 있는: <b>has been + p.p.</b> (The work <b>has been finished</b>.)</p>', `
(길을 고치는 중이에요) The road ___ now|The road is being repaired now|The road is repairing now;The road is been repaired now;The road being repaired now|길을 지금 고치고 있다
(일이 끝났어요) The work ___|The work has been finished|The work has finished by me;The work has been finish;The work have been finished|일이 끝났다
(그 방은 청소 중이에요) The room ___|The room is being cleaned|The room is cleaning;The room is been cleaned;The room being cleaned|그 방은 청소 중이다
(편지가 보내졌어요) The letters ___|The letters have been sent|The letters has been sent;The letters have sent;The letters have been send|편지들이 보내졌다
(새 학교가 지어지는 중이에요) A new school ___ in our town|A new school is being built in our town|A new school is building in our town;A new school is been built in our town;A new school being built in our town|우리 동네에 새 학교가 지어지고 있다
(가격이 올랐어요) The price ___ raised|The price has been raised|The price has raised by;The price have been raised;The price has been raise|가격이 인상되었다`, `
the/elevator=승강기/is/being/fixed=고쳐지는|승강기를 고치는 중이에요
your/order=주문/has/been/sent=보내진|주문하신 물건이 발송됐어요`),
    G('have something done (~을 맡겨서 하다)', '<p>남에게 맡겨서 하는 일: <b>have/get + 물건 + p.p.</b></p><p>I <b>had my hair cut</b>. (머리를 잘랐다 · 미용사가 잘라 줌)</p>', `
(머리를 잘랐어요, 미용실에서) I ___ yesterday|I had my hair cut yesterday|I cut my hair by me yesterday;I had cut my hair yesterday;I had my hair cutting yesterday|어제 머리를 잘랐다
(차를 고쳤어요, 정비소에서) We ___ last week|We had our car repaired last week|We repaired our car by ourselves last week then;We had repaired our car last week;We had our car repair last week|지난주에 차를 수리했다
(사진을 찍어야 해요, 여권용) I need to ___ for my passport|I need to get my photo taken for my passport|I need to take me photo for my passport;I need to get my photo take for my passport;I need to got my photo taken for my passport|여권 사진을 찍어야 한다
(집을 칠했어요, 업체가) They ___|They had their house painted|They painted their house by them;They had painted house;They had their house paint|그들은 집을 칠했다(업체에 맡겨서)
(눈 검사를 받았어요) She ___ checked|She had her eyes checked|She checked her eyes by herself then;She had checked her eyes by;She had her eyes check|그녀는 눈 검사를 받았다
(피자를 배달시켰어요) We ___ to our house|We had a pizza delivered to our house|We delivered a pizza to our house ourselves;We had delivered a pizza to our house;We had a pizza deliver to our house|우리는 집으로 피자를 배달시켰다`, `
I/had/my/hair=머리/cut=잘린|머리 잘랐어요
I/need=필요하다/to/get/my/car=차/fixed=고쳐진|차를 고쳐야 해요`),
    G('미래진행·미래완료', '<p>미래 어느 때에 하고 있을 일: <b>will be + -ing</b>.</p><p>미래 어느 때까지 끝나 있을 일: <b>will have + p.p.</b></p>', `
(내일 이 시간엔 비행기 타고 있을 거예요) This time tomorrow, I ___|This time tomorrow, I will be flying|This time tomorrow, I will fly yesterday;This time tomorrow, I will flying;This time tomorrow, I am be flying|내일 이 시간에 나는 비행 중일 것이다
(6시까지는 끝낼 거예요) I ___ by six|I will have finished by six|I will finished by six;I will have finish by six;I have will finished by six|6시까지는 끝내 놓을 것이다
(그때 일하고 있을 거예요) Don't call at nine. I ___|Don't call at nine. I will be working|Don't call at nine. I will work yesterday;Don't call at nine. I will working;Don't call at nine. I be working|9시에 전화하지 마. 일하고 있을 거야
(내년이면 10년 살게 돼요) By next year, we ___ here for ten years|By next year, we will have lived here for ten years|By next year, we will live here for ten years ago;By next year, we will have live here for ten years;By next year, we have will lived here for ten years|내년이면 여기 산 지 10년이 된다
(도착할 때쯤엔 자고 있을 거예요) When you arrive, the kids ___|When you arrive, the kids will be sleeping|When you arrive, the kids will sleeping;When you arrive, the kids are be sleeping;When you arrive, the kids will slept|네가 도착할 때쯤 아이들은 자고 있을 것이다
(그때쯤이면 떠났을 거예요) By then, she ___|By then, she will have left|By then, she will left;By then, she will have leave;By then, she has will left|그때쯤이면 그녀는 떠났을 것이다`, `
I'll/be/waiting=기다리는/for/you|기다리고 있을게요
I'll/have/finished=끝낸/by/then=그때|그때쯤이면 다 끝냈을 거예요`),
    G('계속적 용법 , which', '<p>앞 말에 덧붙여 설명할 때는 쉼표 + <b>who/which</b>를 써요. 이때는 that을 쓰지 않아요.</p><p>My brother, <b>who</b> lives in Seoul, is a doctor. 문장 전체를 받을 때도 <b>, which</b>.</p>', `
(서울에 사는 내 형은 의사예요) My brother, ___ lives in Seoul, is a doctor|My brother, who lives in Seoul, is a doctor|My brother, that lives in Seoul, is a doctor;My brother, which lives in Seoul, is a doctor;My brother, whose lives in Seoul, is a doctor|서울에 사는 내 형은 의사다
(이 차는 오래됐는데 아직 잘 가요) This car, ___ is old, still runs well|This car, which is old, still runs well|This car, that is old, still runs well;This car, who is old, still runs well;This car, what is old, still runs well|이 차는 오래됐지만 아직 잘 달린다
(늦게 왔는데 그게 문제였어요) He came late, ___ was a problem|He came late, which was a problem|He came late, that was a problem;He came late, what was a problem;He came late, who was a problem|그는 늦게 왔는데 그것이 문제였다
(내가 좋아하는 미나는 오늘 안 와요) Mina, ___ I really like, isn't coming today|Mina, who I really like, isn't coming today|Mina, that I really like, isn't coming today;Mina, which I really like, isn't coming today;Mina, whose I really like, isn't coming today|내가 정말 좋아하는 미나는 오늘 안 온다
(시험에 붙었는데 놀라웠어요) She passed the test, ___ surprised everyone|She passed the test, which surprised everyone|She passed the test, that surprised everyone;She passed the test, what surprised everyone;She passed the test, who surprised everyone|그녀는 시험에 붙었고 모두가 놀랐다
(파리는 아름다운 도시인데 비싸요) Paris, ___ is a beautiful city, is expensive|Paris, which is a beautiful city, is expensive|Paris, that is a beautiful city, is expensive;Paris, who is a beautiful city, is expensive;Paris, where is a beautiful city, is expensive|파리는 아름다운 도시이지만 물가가 비싸다`, `
my/mother=어머니/who/is/seventy=70/still=여전히/works=일하다|어머니는 일흔이신데 아직 일하세요
it/rained=비가 왔다/all/day=하루 종일/which/was/sad=슬픈|하루 종일 비가 와서 아쉬웠어요`),
    G('강조 It is … that', '<p>강조하고 싶은 말을 <b>It is/was</b>와 <b>that</b> 사이에 넣어요.</p><p>Tom broke the window. → <b>It was Tom that</b> broke the window. (창문을 깬 건 바로 톰이었다)</p>', `
Tom broke the window → 톰을 강조|It was Tom that broke the window|It was Tom broke the window that;It is Tom what broke the window;That was Tom it broke the window|창문을 깬 건 바로 톰이었다
I met her in Paris → 파리를 강조|It was in Paris that I met her|It was Paris I met her that;It is in Paris what I met her;That was in Paris it I met her|내가 그녀를 만난 곳은 바로 파리였다
I need your help → 너의 도움을 강조|It is your help that I need|It is your help what I need;It your help is that I need;That is your help it I need|내게 필요한 건 바로 너의 도움이다
We left on Friday → 금요일을 강조|It was on Friday that we left|It was Friday on that we left;It is on Friday what we left;That was on Friday it we left|우리가 떠난 건 바로 금요일이었다
She called me → 그녀를 강조|It was she that called me|It was her called me that;It is she what called me;That was she it called me|나에게 전화한 건 바로 그녀였다
I love the music → 음악을 강조|It is the music that I love|It is the music what I love;It the music is that I love;That is the music it I love|내가 좋아하는 건 바로 그 음악이다`, `
it/was/you=너/that/helped=도왔다/me|저를 도와준 건 바로 당신이었어요
it's/the/price=값/that/worries=걱정시키다/me|걱정되는 건 바로 가격이에요`),
    G('although · despite (~에도 불구하고)', '<p><b>although / even though</b> + 주어 + 동사: <b>Although</b> it rained, we went out.</p><p><b>despite / in spite of</b> + 명사·-ing: <b>Despite</b> the rain, we went out.</p>', `
(비가 왔지만 나갔어요) ___ it rained, we went out|Although it rained, we went out|Despite it rained, we went out;In spite it rained, we went out;Although of it rained, we went out|비가 왔지만 우리는 나갔다
(비에도 불구하고 나갔어요) ___ the rain, we went out|Despite the rain, we went out|Although the rain, we went out;Despite of the rain, we went out;Even though the rain, we went out|비에도 불구하고 우리는 나갔다
(피곤했지만 일했어요) ___ she was tired, she kept working|Even though she was tired, she kept working|Despite she was tired, she kept working;In spite of she was tired, she kept working;Even she was tired, she kept working|피곤했지만 그녀는 계속 일했다
(나이에도 불구하고 건강해요) ___ his age, he is very healthy|In spite of his age, he is very healthy|Although his age, he is very healthy;In spite his age, he is very healthy;Even though his age, he is very healthy|나이에도 불구하고 그는 아주 건강하다
(연습했지만 졌어요) ___ practicing hard, we lost|Despite practicing hard, we lost|Although practicing hard, we lost;Despite of practicing hard, we lost;Even though practicing hard, we lost|열심히 연습했지만 우리는 졌다
(비쌌지만 샀어요) ___ it was expensive, I bought it|Although it was expensive, I bought it|Despite it was expensive, I bought it;In spite of it was expensive, I bought it;Although of it was expensive, I bought it|비쌌지만 나는 그것을 샀다`, `
although=비록 ~이지만/it/was/cold=추운/we/had/fun=재미|추웠지만 재미있었어요
despite=~에도 불구하고/the/traffic=교통/we/arrived=도착했다/on/time=제시간|차가 막혔는데도 제시간에 도착했어요`),
    G('both · either · neither', '<p><b>both A and B</b>: A와 B 둘 다.</p><p><b>either A or B</b>: A나 B 둘 중 하나. <b>neither A nor B</b>: A도 B도 아닌.</p>', `
(둘 다 좋아해요) I like ___ tea and coffee|I like both tea and coffee|I like either tea and coffee;I like neither tea and coffee;I like both tea or coffee|나는 차와 커피 둘 다 좋아한다
(월요일이나 화요일에) We can meet ___ Monday or Tuesday|We can meet either Monday or Tuesday|We can meet both Monday or Tuesday;We can meet neither Monday or Tuesday;We can meet either Monday nor Tuesday|우리는 월요일이나 화요일에 만날 수 있다
(둘 다 안 와요) ___ Tom nor Mina is coming|Neither Tom nor Mina is coming|Either Tom nor Mina is coming;Both Tom nor Mina is coming;Neither Tom or Mina is coming|톰도 미나도 오지 않는다
(둘 다 의사예요) ___ of my parents are doctors|Both of my parents are doctors|Either of my parents are doctors;Neither of my parents are doctors;Both my of parents are doctors|우리 부모님은 두 분 다 의사다
(둘 중 아무거나 괜찮아요) You can take ___ one|You can take either one|You can take both one;You can take neither one;You can take either ones|둘 중 아무거나 가져가도 된다
(나도 안 그래요) "I don't eat meat." "___ do I."|"I don't eat meat." "Neither do I."|"I don't eat meat." "Either do I.";"I don't eat meat." "So do I.";"I don't eat meat." "Neither I do."|"나는 고기를 안 먹어." "나도 안 먹어."`, `
both=둘 다/of/us/like=좋아하다/hiking=등산|우리 둘 다 등산을 좋아해요
neither=~도 아닌/of/us/eats=먹다/meat=고기|우리 둘 다 고기를 안 먹어요`),
    G('be used to -ing (~에 익숙하다)', '<p><b>be used to + 명사·-ing</b>: ~에 익숙하다. I\'m <b>used to getting</b> up early.</p><p><b>get used to</b>: 익숙해지다. used to + 동사 원형(~하곤 했다)과 헷갈리지 마세요.</p>', `
(일찍 일어나는 데 익숙해요) I'm ___ up early|I'm used to getting up early|I'm used to get up early;I used to getting up early;I'm use to getting up early|나는 일찍 일어나는 데 익숙하다
(매운 음식에 익숙하지 않아요) She isn't ___ spicy food|She isn't used to spicy food|She didn't use to spicy food;She isn't use to spicy food;She isn't used spicy food|그녀는 매운 음식에 익숙하지 않다
(곧 익숙해질 거예요) You'll soon ___ it|You'll soon get used to it|You'll soon used to it;You'll soon get use to it;You'll soon getting used to it|곧 익숙해질 거야
(혼자 사는 데 익숙해졌어요) I ___ living alone|I got used to living alone|I got used to live alone;I used to living alone;I get use to living alone|혼자 사는 데 익숙해졌다
(운전하는 데 익숙해요?) Are you ___ on the right?|Are you used to driving on the right?|Are you used to drive on the right?;Do you used to driving on the right?;Are you use to driving on the right?|오른쪽으로 운전하는 데 익숙해요?
(추운 날씨에 익숙해요) We're ___ cold weather|We're used to cold weather|We used to cold weather now;We're use to cold weather;We're used cold weather|우리는 추운 날씨에 익숙하다`, `
I'm/used/to=~에 익숙한/it/now=이제|이제 익숙해졌어요
you'll/get/used/to=~에 익숙해지다/it|곧 익숙해질 거예요`)
  ]});
})();
