// 상황 회화 (말씨정원). 장면별 짧은 대화를 직접 지었다.
// 한 줄: 말하는 사람(A/B)|말|뜻|읽기(중국어 병음)
// 말하는 사람 뒤의 * 는 "앞 말에 대한 대답이 아님"(화제를 바꾸거나 이어서 말함) → 대답 고르기 문제로 내지 않는다
(function () {
  function C(title, dlg) { return { title: title, dlg: dlg }; }

  window.LANGS.ja.units.push({ title: '회화 · 생활 장면', level: 'CV', stages: [
    C('처음 만났을 때', `
A|はじめまして。キムです。|처음 뵙겠습니다. 김입니다.
B|はじめまして。田中です。|처음 뵙겠습니다. 다나카입니다.
A|田中さんは学生ですか。|다나카 씨는 학생이에요?
B|いいえ、会社員です。|아니요, 회사원이에요.
A*|よろしくお願いします。|잘 부탁합니다.
B|こちらこそ、よろしくお願いします。|저야말로 잘 부탁합니다.`),
    C('카페에서 주문', `
A|いらっしゃいませ。ご注文は？|어서 오세요. 주문하시겠어요?
B|アイスコーヒーをひとつください。|아이스커피 하나 주세요.
A|サイズはどうしますか。|사이즈는 어떻게 하시겠어요?
B|Mサイズでお願いします。|M 사이즈로 부탁해요.
A|店内でお召し上がりですか。|매장에서 드시고 가세요?
B|いいえ、持ち帰りで。|아니요, 포장이요.`),
    C('식당에서 주문하기', `
A|何名様ですか。|몇 분이세요?
B|二人です。|두 명이에요.
A|こちらへどうぞ。|이쪽으로 오세요.
B*|すみません、メニューをください。|저기요, 메뉴 주세요.
A*|お決まりですか。|정하셨어요?
B|ラーメンを二つお願いします。|라멘 두 개 부탁해요.`),
    C('가게에서 가격 묻기', `
A|すみません、これはいくらですか。|저기요, 이거 얼마예요?
B|三千円です。|3천 엔이에요.
A|ちょっと高いですね。|좀 비싸네요.
B|こちらは二千円です。|이건 2천 엔이에요.
A|じゃあ、これをください。|그럼 이걸로 주세요.
B|ありがとうございます。|감사합니다.`),
    C('길 묻기', `
A|すみません、駅はどこですか。|실례합니다, 역이 어디예요?
B|まっすぐ行って、右です。|쭉 가서 오른쪽이에요.
A|遠いですか。|멀어요?
B|いいえ、歩いて五分です。|아니요, 걸어서 5분이에요.
A|ありがとうございます。|고맙습니다.
B|どういたしまして。|천만에요.`),
    C('호텔 체크인', `
A|いらっしゃいませ。|어서 오세요.
B|予約したキムです。|예약한 김이에요.
A|パスポートをお願いします。|여권 부탁드립니다.
B|はい、どうぞ。|네, 여기요.
A*|お部屋は五階です。|방은 5층입니다.
B*|朝ごはんは何時からですか。|아침밥은 몇 시부터예요?`),
    C('약국·병원', `
A|どうしましたか。|어디가 불편하세요?
B|頭が痛いです。|머리가 아파요.
A|熱はありますか。|열은 있어요?
B|少しあります。|조금 있어요.
A|この薬を飲んでください。|이 약을 드세요.
B|一日に何回飲みますか。|하루에 몇 번 먹어요?`),
    C('약속 정하기', `
A|あした、ひまですか。|내일 시간 있어요?
B|はい、ひまです。|네, 한가해요.
A|いっしょに映画を見ませんか。|같이 영화 안 볼래요?
B|いいですね。何時にしますか。|좋아요. 몇 시로 할까요?
A|三時はどうですか。|3시 어때요?
B|じゃあ、三時に駅で会いましょう。|그럼 3시에 역에서 만나요.`),
    C('전철표 사기', `
A|東京駅まで、いくらですか。|도쿄역까지 얼마예요?
B|二百円です。|200엔이에요.
A|何番線ですか。|몇 번 승강장이에요?
B|三番線です。|3번 승강장이에요.
A|乗り換えはありますか。|갈아타야 해요?
B|いいえ、乗り換えはありません。|아니요, 안 갈아타도 돼요.`),
    C('날씨와 안부', `
A|おはようございます。今日は寒いですね。|안녕하세요. 오늘 춥네요.
B|そうですね。雪が降りそうです。|그러네요. 눈이 올 것 같아요.
A*|お元気ですか。|잘 지내세요?
B|はい、おかげさまで。|네, 덕분에요.
A*|週末は何をしますか。|주말에는 뭐 해요?
B|家でゆっくり休みます。|집에서 푹 쉴 거예요.`)
  ] });

  window.LANGS.zh.units.push({ title: '회화 · 생활 장면', level: 'CV', stages: [
    C('처음 만났을 때', `
A|你好！我叫美娜。|안녕하세요! 저는 미나예요.|nǐ hǎo! wǒ jiào Měinà.
B|你好！我叫王明。|안녕하세요! 저는 왕밍이에요.|nǐ hǎo! wǒ jiào Wáng Míng.
A|你是哪国人？|어느 나라 사람이에요?|nǐ shì nǎ guó rén?
B|我是中国人。|저는 중국 사람이에요.|wǒ shì Zhōngguó rén.
A*|认识你很高兴。|만나서 반가워요.|rènshi nǐ hěn gāoxìng.
B|我也很高兴。|저도 반가워요.|wǒ yě hěn gāoxìng.`),
    C('카페에서 주문', `
A|你好，要喝什么？|안녕하세요, 뭐 드시겠어요?|nǐ hǎo, yào hē shénme?
B|一杯冰美式，谢谢。|아이스 아메리카노 한 잔 주세요.|yì bēi bīng měishì, xièxie.
A|要大杯还是中杯？|큰 잔이요, 중간 잔이요?|yào dà bēi háishi zhōng bēi?
B|中杯。|중간 잔이요.|zhōng bēi.
A|在这儿喝还是带走？|여기서 드세요, 가져가세요?|zài zhèr hē háishi dàizǒu?
B|带走。|가져갈게요.|dàizǒu.`),
    C('식당에서 주문하기', `
A|欢迎光临！几位？|어서 오세요! 몇 분이세요?|huānyíng guānglín! jǐ wèi?
B|两位。|두 명이요.|liǎng wèi.
A|请坐，这是菜单。|앉으세요, 메뉴판이에요.|qǐng zuò, zhè shì càidān.
B|我要一个饺子和一碗面条。|만두 하나랑 국수 한 그릇 주세요.|wǒ yào yí ge jiǎozi hé yì wǎn miàntiáo.
A|要喝什么吗？|마실 건 필요하세요?|yào hē shénme ma?
B|两瓶水，谢谢。|물 두 병 주세요.|liǎng píng shuǐ, xièxie.`),
    C('가게에서 가격 묻기', `
A|这个多少钱？|이거 얼마예요?|zhège duōshao qián?
B|一百块。|100위안이에요.|yìbǎi kuài.
A|太贵了，便宜一点儿吧。|너무 비싸요, 좀 깎아 주세요.|tài guì le, piányi yìdiǎnr ba.
B|八十块，怎么样？|80위안 어때요?|bāshí kuài, zěnmeyàng?
A|好，我买了。|좋아요, 살게요.|hǎo, wǒ mǎi le.
B|谢谢，欢迎再来！|감사합니다, 또 오세요!|xièxie, huānyíng zài lái!`),
    C('길 묻기', `
A|请问，地铁站在哪儿？|실례지만, 지하철역이 어디예요?|qǐngwèn, dìtiězhàn zài nǎr?
B|一直走，然后往右拐。|쭉 가다가 오른쪽으로 도세요.|yìzhí zǒu, ránhòu wǎng yòu guǎi.
A|远吗？|멀어요?|yuǎn ma?
B|不远，走路五分钟。|안 멀어요, 걸어서 5분이에요.|bù yuǎn, zǒulù wǔ fēnzhōng.
A|谢谢你！|고마워요!|xièxie nǐ!
B|不客气。|천만에요.|bú kèqi.`),
    C('호텔 체크인', `
A|您好，有预订吗？|안녕하세요, 예약하셨어요?|nín hǎo, yǒu yùdìng ma?
B|有，我叫金美娜。|네, 김미나예요.|yǒu, wǒ jiào Jīn Měinà.
A|请给我您的护照。|여권 주세요.|qǐng gěi wǒ nín de hùzhào.
B|给您。|여기요.|gěi nín.
A*|您的房间在五楼。|방은 5층이에요.|nín de fángjiān zài wǔ lóu.
B*|早饭几点开始？|아침은 몇 시에 시작해요?|zǎofàn jǐ diǎn kāishǐ?`),
    C('약국·병원', `
A|你哪儿不舒服？|어디가 불편하세요?|nǐ nǎr bù shūfu?
B|我头疼。|머리가 아파요.|wǒ tóu téng.
A|发烧吗？|열 나요?|fāshāo ma?
B|有一点儿。|조금 나요.|yǒu yìdiǎnr.
A|这个药一天吃三次。|이 약은 하루에 세 번 드세요.|zhège yào yì tiān chī sān cì.
B|饭前吃还是饭后吃？|식전에 먹어요, 식후에 먹어요?|fàn qián chī háishi fàn hòu chī?`),
    C('약속 정하기', `
A|明天你有空儿吗？|내일 시간 있어?|míngtiān nǐ yǒu kòngr ma?
B|有空儿，怎么了？|있어, 왜?|yǒu kòngr, zěnme le?
A|我们一起去看电影吧。|우리 같이 영화 보러 가자.|wǒmen yìqǐ qù kàn diànyǐng ba.
B|好啊！几点见？|좋아! 몇 시에 만나?|hǎo a! jǐ diǎn jiàn?
A|下午三点怎么样？|오후 세 시 어때?|xiàwǔ sān diǎn zěnmeyàng?
B|行，三点在地铁站见。|좋아, 세 시에 지하철역에서 만나.|xíng, sān diǎn zài dìtiězhàn jiàn.`),
    C('기차표 사기', `
A|我要一张去上海的票。|상하이 가는 표 한 장 주세요.|wǒ yào yì zhāng qù Shànghǎi de piào.
B|几点的？|몇 시 거요?|jǐ diǎn de?
A|上午十点的。|오전 열 시 거요.|shàngwǔ shí diǎn de.
B|一共五百块。|모두 500위안이에요.|yígòng wǔbǎi kuài.
A|可以刷卡吗？|카드 돼요?|kěyǐ shuā kǎ ma?
B|可以。|돼요.|kěyǐ.`),
    C('날씨와 안부', `
A|最近怎么样？|요즘 어때?|zuìjìn zěnmeyàng?
B|挺好的，你呢？|잘 지내, 너는?|tǐng hǎo de, nǐ ne?
A|我也很好。今天真冷啊！|나도 잘 지내. 오늘 정말 춥다!|wǒ yě hěn hǎo. jīntiān zhēn lěng a!
B|是啊，明天会下雪。|그러게, 내일 눈 온대.|shì a, míngtiān huì xià xuě.
A*|周末你做什么？|주말에 뭐 해?|zhōumò nǐ zuò shénme?
B|在家休息。|집에서 쉬어.|zài jiā xiūxi.`)
  ] });

  window.LANGS.en.units.push({ title: '회화 · 생활 장면', level: 'CV', stages: [
    C('처음 만났을 때', `
A|Hi, I'm Mina. Nice to meet you.|안녕하세요, 미나예요. 반가워요.
B|Nice to meet you too. I'm Tom.|저도 반가워요. 저는 톰이에요.
A|Where are you from?|어디서 왔어요?
B|I'm from Canada.|캐나다에서 왔어요.
A*|What do you do?|무슨 일 하세요?
B|I'm a teacher.|선생님이에요.`),
    C('카페에서 주문', `
A|Hi, what can I get for you?|안녕하세요, 뭐 드릴까요?
B|Can I have an iced latte, please?|아이스 라테 한 잔 주시겠어요?
A|What size would you like?|사이즈는 어떻게 하시겠어요?
B|A medium, please.|중간 사이즈요.
A|For here or to go?|드시고 가세요, 가져가세요?
B|To go, please.|가져갈게요.`),
    C('식당에서 주문하기', `
A|How many people?|몇 분이세요?
B|Two, please.|두 명이요.
A*|Are you ready to order?|주문하시겠어요?
B|Yes, I'll have the pasta.|네, 파스타로 할게요.
A|Anything to drink?|마실 건요?
B|Just water, please.|물만 주세요.`),
    C('가게에서 가격 묻기', `
A|Excuse me, how much is this?|실례지만, 이거 얼마예요?
B|It's twenty dollars.|20달러예요.
A*|Do you have it in blue?|파란색도 있어요?
B|Yes, here you are.|네, 여기 있어요.
A*|Can I try it on?|입어 봐도 돼요?
B|Sure, the fitting room is over there.|그럼요, 탈의실은 저쪽이에요.`),
    C('길 묻기', `
A|Excuse me, where is the station?|실례합니다, 역이 어디예요?
B|Go straight and turn right.|쭉 가서 오른쪽으로 도세요.
A|Is it far from here?|여기서 멀어요?
B|No, it's a five-minute walk.|아니요, 걸어서 5분이에요.
A|Thank you so much.|정말 고마워요.
B|You're welcome.|천만에요.`),
    C('호텔 체크인', `
A|Good evening. Do you have a reservation?|안녕하세요. 예약하셨어요?
B|Yes, my name is Mina Kim.|네, 김미나예요.
A|Can I see your passport, please?|여권 좀 보여 주시겠어요?
B|Here it is.|여기 있어요.
A*|Your room is on the fifth floor.|방은 5층이에요.
B*|What time is breakfast?|아침은 몇 시예요?`),
    C('약국·병원', `
A|What's wrong?|어디가 안 좋으세요?
B|I have a headache.|머리가 아파요.
A|Do you have a fever?|열이 있어요?
B|Yes, a little.|네, 조금요.
A|Take this medicine three times a day.|이 약을 하루에 세 번 드세요.
B|Before or after meals?|식전에요, 식후에요?`),
    C('약속 정하기', `
A|Are you free tomorrow?|내일 시간 있어?
B|Yes, why?|응, 왜?
A|Let's go see a movie.|영화 보러 가자.
B|Sounds good! What time?|좋아! 몇 시에?
A|How about three o'clock?|3시 어때?
B|Okay, see you at the station.|좋아, 역에서 봐.`),
    C('버스·기차표 사기', `
A|One ticket to Boston, please.|보스턴 가는 표 한 장 주세요.
B|One way or round trip?|편도요, 왕복이요?
A|Round trip, please.|왕복이요.
B|That's forty dollars.|40달러예요.
A|Can I pay by card?|카드로 내도 돼요?
B|Of course.|물론이죠.`),
    C('날씨와 안부', `
A|How are you doing?|요즘 어때요?
B|I'm good, thanks. And you?|잘 지내요, 고마워요. 당신은요?
A|Pretty good. It's cold today, isn't it?|잘 지내요. 오늘 춥죠?
B|Yes, it might snow tonight.|네, 오늘 밤에 눈이 올지도 몰라요.
A|What are you doing this weekend?|이번 주말에 뭐 해요?
B|I'm just going to relax at home.|그냥 집에서 쉬려고요.`)
  ] });
  // 더 많은 장면: "B+" 는 갈림길(이렇게 말해도 되는 다른 대답). 다음 줄은 어느 대답에도 어울리게 지었다
  window.LANGS.ja.units.push({ title: '회화 · 더 많은 장면', level: 'CV', stages: [
    C('택시 타기', `
A|どちらまで？|어디까지 가세요?
B|東京駅までお願いします。|도쿄역까지 부탁해요.
B+|このホテルまでお願いします。|이 호텔까지 부탁해요.
A|はい、わかりました。|네, 알겠습니다.
B*|どのぐらいかかりますか。|얼마나 걸려요?
A|二十分ぐらいです。|20분쯤 걸려요.
A*|着きました。千五百円です。|도착했습니다. 1,500엔입니다.
B|カードでいいですか。|카드로 돼요?
A|はい、大丈夫です。|네, 괜찮아요.`),
    C('옷 교환하기', `
A|いらっしゃいませ。|어서 오세요.
B|すみません、これを交換したいです。|저기요, 이거 교환하고 싶어요.
A|どうしましたか。|무슨 문제가 있으세요?
B|ちょっと小さいです。|좀 작아요.
B+|色があまり好きじゃないです。|색이 별로 마음에 안 들어요.
A|レシートはありますか。|영수증 있으세요?
B|はい、これです。|네, 이거예요.
A|では、こちらから選んでください。|그럼 이쪽에서 골라 주세요.`),
    C('전화 받기', `
A|もしもし、キムさんですか。|여보세요, 김 씨예요?
B|はい、そうです。|네, 맞아요.
A|佐藤です。今、大丈夫ですか。|사토예요. 지금 괜찮아요?
B|はい、大丈夫ですよ。|네, 괜찮아요.
B+|すみません、今ちょっと忙しいです。|미안해요, 지금 좀 바빠요.
A*|じゃあ、明日は時間ありますか。|그럼 내일은 시간 있어요?
B|はい、明日はひまです。|네, 내일은 한가해요.
A|よかった。また電話しますね。|다행이다. 또 전화할게요.`),
    C('생일 축하', `
A|お誕生日おめでとう！|생일 축하해!
B|わあ、ありがとう！|와, 고마워!
A*|これ、プレゼント。|이거, 선물이야.
B|開けてもいい？|열어 봐도 돼?
A|うん、どうぞ。|응, 열어 봐.
A*|どう？|어때?
B|かわいい！大切にするね。|귀여워! 소중히 할게.
B+|すごい！ずっとほしかったの！|대박! 계속 갖고 싶었어!`),
    C('사진 부탁하기', `
A|すみません、写真を撮ってもらえますか。|저기요, 사진 좀 찍어 주실래요?
B|いいですよ。|좋아요.
B+|はい、もちろん。|네, 물론이죠.
A|このボタンを押してください。|이 버튼을 눌러 주세요.
B|わかりました。はい、チーズ！|알겠어요. 자, 치즈!
A|ありがとうございます！|감사합니다!
B|どういたしまして。|천만에요.`)
  ] });

  window.LANGS.zh.units.push({ title: '회화 · 더 많은 장면', level: 'CV', stages: [
    C('택시 타기', `
A|您去哪儿？|어디 가세요?|nín qù nǎr?
B|去北京站。|베이징역으로 가 주세요.|qù Běijīng zhàn.
B+|去这个酒店。|이 호텔로 가 주세요.|qù zhège jiǔdiàn.
A|好的。|네.|hǎo de.
B*|要多长时间？|얼마나 걸려요?|yào duō cháng shíjiān?
A|二十分钟左右。|20분 정도요.|èrshí fēnzhōng zuǒyòu.
A*|到了，三十五块。|도착했어요, 35위안이에요.|dào le, sānshíwǔ kuài.
B|可以用微信付吗？|위챗으로 내도 돼요?|kěyǐ yòng Wēixìn fù ma?
A|可以，扫这个吧。|돼요, 이걸 스캔하세요.|kěyǐ, sǎo zhège ba.`),
    C('옷 교환하기', `
A|你好，有什么事吗？|안녕하세요, 무슨 일이세요?|nǐ hǎo, yǒu shénme shì ma?
B|我想换这件衣服。|이 옷을 바꾸고 싶어요.|wǒ xiǎng huàn zhè jiàn yīfu.
A|怎么了？|왜 그러세요?|zěnme le?
B|有点儿小。|좀 작아요.|yǒudiǎnr xiǎo.
B+|我不太喜欢这个颜色。|이 색이 별로 마음에 안 들어요.|wǒ bú tài xǐhuan zhège yánsè.
A|有小票吗？|영수증 있어요?|yǒu xiǎopiào ma?
B|有，在这儿。|있어요, 여기요.|yǒu, zài zhèr.
A|好，您去那边选吧。|네, 저쪽에서 고르세요.|hǎo, nín qù nàbiān xuǎn ba.`),
    C('전화 받기', `
A|喂，是美娜吗？|여보세요, 미나야?|wéi, shì Měinà ma?
B|是我，你是哪位？|나야, 누구세요?|shì wǒ, nǐ shì nǎ wèi?
A|我是王明。你现在忙吗？|나 왕밍이야. 지금 바빠?|wǒ shì Wáng Míng. nǐ xiànzài máng ma?
B|不忙，怎么了？|안 바빠, 왜?|bù máng, zěnme le?
B+|有点儿忙，等会儿再说吧。|좀 바빠, 이따가 얘기하자.|yǒudiǎnr máng, děng huìr zài shuō ba.
A*|明天一起吃饭吧。|내일 같이 밥 먹자.|míngtiān yìqǐ chīfàn ba.
B|好啊，几点？|좋아, 몇 시에?|hǎo a, jǐ diǎn?
A|中午十二点怎么样？|낮 열두 시 어때?|zhōngwǔ shí'èr diǎn zěnmeyàng?`),
    C('생일 축하', `
A|生日快乐！|생일 축하해!|shēngrì kuàilè!
B|哇，谢谢！|와, 고마워!|wa, xièxie!
A*|这是给你的礼物。|이거 너 주는 선물이야.|zhè shì gěi nǐ de lǐwù.
B|我可以打开吗？|열어 봐도 돼?|wǒ kěyǐ dǎkāi ma?
A|当然可以。|당연하지.|dāngrán kěyǐ.
A*|喜欢吗？|마음에 들어?|xǐhuan ma?
B|太可爱了！我很喜欢。|너무 귀엽다! 정말 마음에 들어.|tài kě'ài le! wǒ hěn xǐhuan.
B+|我一直想要这个！|이거 계속 갖고 싶었어!|wǒ yìzhí xiǎng yào zhège!`),
    C('사진 부탁하기', `
A|你好，能帮我们拍张照吗？|안녕하세요, 사진 좀 찍어 주실 수 있어요?|nǐ hǎo, néng bāng wǒmen pāi zhāng zhào ma?
B|可以啊。|좋아요.|kěyǐ a.
B+|没问题。|문제없어요.|méi wèntí.
A|按这个就行。|이거 누르면 돼요.|àn zhège jiù xíng.
B|好的。一、二、三！|네. 하나, 둘, 셋!|hǎo de. yī, èr, sān!
A|谢谢你！|고마워요!|xièxie nǐ!
B|不客气。|천만에요.|bú kèqi.`)
  ] });

  window.LANGS.en.units.push({ title: '회화 · 더 많은 장면', level: 'CV', stages: [
    C('택시 타기', `
A|Where to?|어디로 가세요?
B|To the station, please.|역으로 가 주세요.
B+|To this hotel, please.|이 호텔로 가 주세요.
A|Sure.|네.
B*|How long will it take?|얼마나 걸려요?
A|About twenty minutes.|20분쯤 걸려요.
A*|Here we are. That's fifteen dollars.|다 왔어요. 15달러예요.
B|Do you take cards?|카드 받으세요?
A|Yes, we do.|네, 받아요.`),
    C('옷 교환하기', `
A|Hi, can I help you?|안녕하세요, 도와드릴까요?
B|I'd like to exchange this shirt.|이 셔츠를 교환하고 싶어요.
A|What's wrong with it?|무슨 문제가 있나요?
B|It's a little small.|좀 작아요.
B+|I don't really like the color.|색이 별로 마음에 안 들어요.
A|Do you have the receipt?|영수증 있으세요?
B|Yes, here you go.|네, 여기요.
A|Okay, you can choose another one.|네, 다른 걸로 고르셔도 돼요.`),
    C('전화 받기', `
A|Hello, is this Mina?|여보세요, 미나 씨예요?
B|Yes, speaking. Who's calling?|네, 전데요. 누구세요?
A|It's Tom. Do you have a minute?|톰이에요. 잠깐 시간 돼요?
B|Sure, what's up?|그럼요, 무슨 일이에요?
B+|Sorry, I'm a bit busy right now.|미안해요, 지금 좀 바빠요.
A*|Do you want to have dinner tomorrow?|내일 저녁 같이 먹을래요?
B|I'd love to! What time?|좋아요! 몇 시에요?
A|How about seven?|7시 어때요?`),
    C('생일 축하', `
A|Happy birthday!|생일 축하해!
B|Aww, thank you!|와, 고마워!
A*|This is for you.|이거 너 주는 선물이야.
B|Can I open it now?|지금 열어 봐도 돼?
A|Of course!|물론이지!
A*|Do you like it?|마음에 들어?
B|It's so cute! I love it.|너무 귀엽다! 정말 좋아.
B+|I've always wanted this!|이거 정말 갖고 싶었어!`),
    C('사진 부탁하기', `
A|Excuse me, could you take a picture of us?|실례지만, 저희 사진 좀 찍어 주시겠어요?
B|Sure.|그럼요.
B+|No problem.|문제없어요.
A|Just press this button.|이 버튼만 누르면 돼요.
B|Okay. Say cheese!|네. 치즈!
A|Thank you so much!|정말 고마워요!
B|You're welcome.|천만에요.`)
  ] });
  // 새로운 장면 8개 (2026-12): 형식은 위와 같다
  window.LANGS.ja.units.push({ title: '회화 · 새로운 장면', level: 'CV', stages: [
    C('편의점에서 계산하기', `
A|いらっしゃいませ。|어서 오세요.
A*|お弁当、温めますか。|도시락 데워 드릴까요?
B|はい、お願いします。|네, 부탁해요.
B+|いいえ、大丈夫です。|아니요, 괜찮아요.
A*|袋はご利用ですか。|봉투 필요하세요?
B|いいえ、いりません。|아니요, 필요 없어요.
A*|七百八十円です。|780엔입니다.
B|スマホで払えますか。|휴대폰으로 낼 수 있어요?
A|はい、こちらにどうぞ。|네, 여기에 대 주세요.`),
    C('빵집에서', `
A|いらっしゃいませ。焼きたてのパンがありますよ。|어서 오세요. 갓 구운 빵이 있어요.
B|このメロンパンをふたつください。|이 멜론빵 두 개 주세요.
B+|このクロワッサンをひとつください。|이 크루아상 하나 주세요.
A|はい。ほかにはよろしいですか。|네. 다른 건 괜찮으세요?
B|この中で何がいちばん人気ですか。|이 중에서 뭐가 제일 인기 있어요?
A|このカレーパンです。|이 카레빵이에요.
B|じゃあ、それもひとつください。|그럼 그것도 하나 주세요.
A|ありがとうございます。|감사합니다.`),
    C('도서관에서 책 빌리기', `
B|すみません、この本を借りたいです。|저기요, 이 책을 빌리고 싶어요.
A|はい。カードを見せてください。|네. 카드를 보여 주세요.
B|はい、これです。|네, 여기요.
B*|何冊まで借りられますか。|몇 권까지 빌릴 수 있어요?
A|五冊までです。|다섯 권까지예요.
A*|返すのは二週間後です。|반납은 2주 뒤예요.
B|わかりました。ありがとうございます。|알겠어요. 감사합니다.
B+|二週間後ですね。わかりました。|2주 뒤군요. 알겠어요.`),
    C('미용실에서', `
A|今日はどうしますか。|오늘은 어떻게 해 드릴까요?
B|少し短くしてください。|조금 짧게 해 주세요.
B+|前髪だけ切ってください。|앞머리만 잘라 주세요.
A|はい、わかりました。|네, 알겠습니다.
A*|このぐらいでいいですか。|이 정도면 될까요?
B|もう少し短くしてください。|조금 더 짧게 해 주세요.
B+|はい、ちょうどいいです。|네, 딱 좋아요.
A*|お疲れさまでした。どうですか。|수고하셨습니다. 어떠세요?
B|とても気に入りました。|아주 마음에 들어요.`),
    C('영화표 사기', `
B|すみません、七時の映画のチケットを二枚ください。|저기요, 7시 영화표 두 장 주세요.
A|お席はどこがいいですか。|자리는 어디가 좋으세요?
B|真ん中のほうがいいです。|가운데 쪽이 좋아요.
B+|後ろのほうがいいです。|뒤쪽이 좋아요.
A|では、この二つの席はいかがですか。|그럼 이 두 자리는 어떠세요?
B|はい、そこにします。|네, 거기로 할게요.
A*|四千円です。|4,000엔입니다.
B*|ポップコーンも買えますか。|팝콘도 살 수 있어요?
A|はい、あちらの売店でどうぞ。|네, 저쪽 매점에서 사세요.`),
    C('공항에서 체크인', `
A|パスポートを見せてください。|여권을 보여 주세요.
B|はい、どうぞ。|네, 여기요.
A|お荷物はいくつですか。|짐은 몇 개예요?
B|スーツケースがひとつです。|여행 가방 하나예요.
B+|ありません。これだけです。|없어요. 이것뿐이에요.
A*|窓側と通路側、どちらがいいですか。|창가랑 통로 쪽 중 어디가 좋으세요?
B|窓側をお願いします。|창가로 부탁해요.
A*|搭乗口は十二番です。|탑승구는 12번이에요.
B|ありがとうございます。|감사합니다.`),
    C('물건을 잃어버렸을 때', `
B|すみません、財布をなくしてしまいました。|저기요, 지갑을 잃어버렸어요.
A|どこでなくしましたか。|어디서 잃어버렸어요?
B|たぶん電車の中だと思います。|아마 전철 안인 것 같아요.
A|どんな財布ですか。|어떤 지갑이에요?
B|黒くて小さい財布です。|까맣고 작은 지갑이에요.
A*|ちょっと待ってください。これですか。|잠깐만 기다려 주세요. 이거예요?
B|あ、それです！よかった。|아, 그거예요! 다행이다.
A*|ここに名前を書いてください。|여기에 이름을 써 주세요.
B|はい、わかりました。|네, 알겠어요.`),
    C('친구 집에 놀러 갔을 때', `
A|いらっしゃい！どうぞ、入って。|어서 와! 들어와.
B|おじゃまします。|실례합니다.
B*|これ、ケーキを買ってきたよ。|이거, 케이크 사 왔어.
A|わあ、ありがとう！一緒に食べよう。|와, 고마워! 같이 먹자.
A*|何か飲む？|뭐 마실래?
B|うん、お茶をお願い。|응, 차 부탁해.
B+|じゃあ、ジュースをお願い。|그럼 주스 부탁해.
A*|ゆっくりしてね。|편하게 있어.
B|ありがとう。すてきな部屋だね。|고마워. 방이 멋지다.`)
  ] });

  window.LANGS.zh.units.push({ title: '회화 · 새로운 장면', level: 'CV', stages: [
    C('편의점에서 계산하기', `
A|欢迎光临！|어서 오세요!|huānyíng guānglín!
A*|这个要加热吗？|이거 데워 드릴까요?|zhège yào jiārè ma?
B|好的，谢谢。|네, 고마워요.|hǎo de, xièxie.
B+|不用了，谢谢。|괜찮아요, 고마워요.|bú yòng le, xièxie.
A*|要袋子吗？|봉투 필요하세요?|yào dàizi ma?
B|不要。|필요 없어요.|bú yào.
A*|一共二十八块。|모두 28위안이에요.|yígòng èrshíbā kuài.
B|可以用手机付吗？|휴대폰으로 내도 돼요?|kěyǐ yòng shǒujī fù ma?
A|可以，请扫这里。|돼요, 여기를 스캔하세요.|kěyǐ, qǐng sǎo zhèlǐ.`),
    C('빵집에서', `
A|欢迎光临！面包刚烤好。|어서 오세요! 빵이 막 구워졌어요.|huānyíng guānglín! miànbāo gāng kǎo hǎo.
B|我要两个菠萝包。|파인애플빵 두 개 주세요.|wǒ yào liǎng ge bōluóbāo.
B+|我要一个牛角包。|크루아상 하나 주세요.|wǒ yào yí ge niújiǎobāo.
A|好的。还要别的吗？|네. 다른 것도 필요하세요?|hǎo de. hái yào bié de ma?
B|哪个最受欢迎？|어느 게 제일 인기 있어요?|nǎge zuì shòu huānyíng?
A|这个红豆面包。|이 단팥빵이요.|zhège hóngdòu miànbāo.
B|那也要一个。|그럼 그것도 하나 주세요.|nà yě yào yí ge.
A|谢谢！|감사합니다!|xièxie!`),
    C('도서관에서 책 빌리기', `
B|你好，我想借这本书。|안녕하세요, 이 책을 빌리고 싶어요.|nǐ hǎo, wǒ xiǎng jiè zhè běn shū.
A|请给我看一下借书证。|도서관 카드를 보여 주세요.|qǐng gěi wǒ kàn yíxià jièshūzhèng.
B|给你。|여기요.|gěi nǐ.
B*|最多能借几本？|최대 몇 권 빌릴 수 있어요?|zuì duō néng jiè jǐ běn?
A|五本。|다섯 권이요.|wǔ běn.
A*|请两个星期以后还。|2주 뒤에 반납해 주세요.|qǐng liǎng ge xīngqī yǐhòu huán.
B|好的，谢谢。|네, 고마워요.|hǎo de, xièxie.
B+|两个星期，我知道了。|2주요, 알겠어요.|liǎng ge xīngqī, wǒ zhīdào le.`),
    C('미용실에서', `
A|今天想怎么剪？|오늘은 어떻게 자를까요?|jīntiān xiǎng zěnme jiǎn?
B|剪短一点儿。|조금 짧게 잘라 주세요.|jiǎn duǎn yìdiǎnr.
B+|只剪刘海儿。|앞머리만 잘라 주세요.|zhǐ jiǎn liúhǎir.
A|好的。|네.|hǎo de.
A*|这样可以吗？|이렇게 하면 될까요?|zhèyàng kěyǐ ma?
B|再短一点儿。|조금 더 짧게요.|zài duǎn yìdiǎnr.
B+|可以，正好。|네, 딱 좋아요.|kěyǐ, zhènghǎo.
A*|剪好了，您看怎么样？|다 됐어요, 어떠세요?|jiǎn hǎo le, nín kàn zěnmeyàng?
B|我很喜欢。|아주 마음에 들어요.|wǒ hěn xǐhuan.`),
    C('영화표 사기', `
B|你好，我要两张七点的电影票。|안녕하세요, 7시 영화표 두 장 주세요.|nǐ hǎo, wǒ yào liǎng zhāng qī diǎn de diànyǐng piào.
A|您想坐哪儿？|어디에 앉고 싶으세요?|nín xiǎng zuò nǎr?
B|中间的位子。|가운데 자리요.|zhōngjiān de wèizi.
B+|后面的位子。|뒤쪽 자리요.|hòumiàn de wèizi.
A|这两个位子怎么样？|이 두 자리는 어떠세요?|zhè liǎng ge wèizi zěnmeyàng?
B|好，就要这两个。|좋아요, 이 두 자리로 할게요.|hǎo, jiù yào zhè liǎng ge.
A*|一共八十块。|모두 80위안이에요.|yígòng bāshí kuài.
B*|这里能买爆米花吗？|여기서 팝콘 살 수 있어요?|zhèlǐ néng mǎi bàomǐhuā ma?
A|能，在那边买。|네, 저쪽에서 사세요.|néng, zài nàbiān mǎi.`),
    C('공항에서 체크인', `
A|请出示您的护照。|여권을 보여 주세요.|qǐng chūshì nín de hùzhào.
B|给您。|여기요.|gěi nín.
A|有几件行李？|짐은 몇 개예요?|yǒu jǐ jiàn xíngli?
B|一个行李箱。|여행 가방 하나예요.|yí ge xínglixiāng.
B+|没有，只有这个包。|없어요, 이 가방뿐이에요.|méiyǒu, zhǐ yǒu zhège bāo.
A*|您要靠窗还是靠过道？|창가로 하실래요, 통로 쪽으로 하실래요?|nín yào kào chuāng háishi kào guòdào?
B|靠窗，谢谢。|창가요, 고마워요.|kào chuāng, xièxie.
A*|登机口是十二号。|탑승구는 12번이에요.|dēngjīkǒu shì shí'èr hào.
B|谢谢！|고마워요!|xièxie!`),
    C('물건을 잃어버렸을 때', `
B|你好，我的钱包丢了。|안녕하세요, 지갑을 잃어버렸어요.|nǐ hǎo, wǒ de qiánbāo diū le.
A|在哪儿丢的？|어디서 잃어버렸어요?|zài nǎr diū de?
B|可能在地铁上。|아마 지하철에서요.|kěnéng zài dìtiě shang.
A|是什么样的钱包？|어떤 지갑이에요?|shì shénme yàng de qiánbāo?
B|黑色的，很小。|까만색이고 작아요.|hēisè de, hěn xiǎo.
A*|请等一下。是这个吗？|잠깐만 기다려 주세요. 이거예요?|qǐng děng yíxià. shì zhège ma?
B|对，就是这个！太好了。|맞아요, 바로 이거예요! 다행이다.|duì, jiù shì zhège! tài hǎo le.
A*|请在这儿写一下名字。|여기에 이름을 써 주세요.|qǐng zài zhèr xiě yíxià míngzi.
B|好的。|네.|hǎo de.`),
    C('친구 집에 놀러 갔을 때', `
A|欢迎欢迎！快进来。|어서 와! 얼른 들어와.|huānyíng huānyíng! kuài jìnlai.
B|打扰了。|실례할게.|dǎrǎo le.
B*|这是我买的蛋糕。|이거 내가 사 온 케이크야.|zhè shì wǒ mǎi de dàngāo.
A|哇，谢谢！一起吃吧。|와, 고마워! 같이 먹자.|wā, xièxie! yìqǐ chī ba.
A*|你想喝点儿什么？|뭐 마실래?|nǐ xiǎng hē diǎnr shénme?
B|我喝茶吧。|나 차 마실게.|wǒ hē chá ba.
B+|来杯果汁吧。|주스 한 잔 줘.|lái bēi guǒzhī ba.
A*|别客气，随便坐。|편하게 아무 데나 앉아.|bié kèqi, suíbiàn zuò.
B|谢谢。你家真漂亮！|고마워. 너희 집 정말 예쁘다!|xièxie. nǐ jiā zhēn piàoliang!`)
  ] });

  window.LANGS.en.units.push({ title: '회화 · 새로운 장면', level: 'CV', stages: [
    C('편의점에서 계산하기', `
A|Hi there!|안녕하세요!
A*|Would you like me to heat this up?|이거 데워 드릴까요?
B|Yes, please.|네, 부탁해요.
B+|No, thanks.|아니요, 괜찮아요.
A*|Do you need a bag?|봉투 필요하세요?
B|No, I have my own bag.|아니요, 가방 있어요.
A*|That's eight fifty.|8달러 50센트예요.
B|Can I pay with my phone?|휴대폰으로 내도 돼요?
A|Sure, just tap it here.|그럼요, 여기에 대 주세요.`),
    C('빵집에서', `
A|Good morning! The bread is fresh out of the oven.|좋은 아침이에요! 빵이 막 나왔어요.
B|Can I get two blueberry muffins?|블루베리 머핀 두 개 주시겠어요?
B+|I'll have one croissant, please.|크루아상 하나 주세요.
A|Sure. Anything else?|네. 다른 건요?
B|Which one is the most popular?|어느 게 제일 인기 있어요?
A|This cinnamon roll.|이 시나몬 롤이요.
B|Then I'll take one of those, too.|그럼 그것도 하나 주세요.
A|Thank you!|감사합니다!`),
    C('도서관에서 책 빌리기', `
B|Hi, I'd like to borrow this book.|안녕하세요, 이 책을 빌리고 싶어요.
A|Can I see your library card?|도서관 카드 보여 주시겠어요?
B|Here you go.|여기요.
B*|How many books can I borrow?|몇 권까지 빌릴 수 있어요?
A|Up to five.|다섯 권까지요.
A*|Please bring it back in two weeks.|2주 안에 돌려주세요.
B|Okay, thank you.|네, 고마워요.
B+|Two weeks. Got it.|2주요. 알겠어요.`),
    C('미용실에서', `
A|What would you like today?|오늘은 어떻게 해 드릴까요?
B|Could you cut it a bit shorter?|조금 짧게 잘라 주시겠어요?
B+|Just my bangs, please.|앞머리만 잘라 주세요.
A|Sure thing.|그럼요.
A*|How does this look?|이렇게 하면 어때요?
B|Could you take off a little more?|조금 더 잘라 주시겠어요?
B+|That's perfect.|딱 좋아요.
A*|All done. What do you think?|다 됐어요. 어떠세요?
B|I love it!|정말 마음에 들어요!`),
    C('영화표 사기', `
B|Hi, two tickets for the seven o'clock movie, please.|안녕하세요, 7시 영화표 두 장 주세요.
A|Where would you like to sit?|어디에 앉고 싶으세요?
B|Somewhere in the middle.|가운데쯤이요.
B+|Near the back, please.|뒤쪽으로 주세요.
A|How about these two seats?|이 두 자리는 어떠세요?
B|Great, we'll take them.|좋아요, 그걸로 할게요.
A*|That'll be twenty-four dollars.|24달러예요.
B*|Can I get popcorn here?|여기서 팝콘 살 수 있어요?
A|Yes, at the counter over there.|네, 저쪽 카운터에서요.`),
    C('공항에서 체크인', `
A|May I see your passport, please?|여권 좀 보여 주시겠어요?
B|Here it is.|여기 있어요.
A|How many bags are you checking?|부칠 짐이 몇 개예요?
B|Just one suitcase.|여행 가방 하나요.
B+|None. Just this carry-on.|없어요. 이 기내 가방뿐이에요.
A*|Would you like a window or an aisle seat?|창가 자리로 하실래요, 통로 자리로 하실래요?
B|A window seat, please.|창가 자리로 주세요.
A*|Your gate is number twelve.|탑승구는 12번이에요.
B|Thank you!|고마워요!`),
    C('물건을 잃어버렸을 때', `
B|Excuse me, I lost my wallet.|저기요, 지갑을 잃어버렸어요.
A|Where did you lose it?|어디서 잃어버렸어요?
B|I think it was on the subway.|지하철에서인 것 같아요.
A|What does it look like?|어떻게 생겼어요?
B|It's small and black.|작고 까만색이에요.
A*|Just a moment. Is this it?|잠깐만요. 이거예요?
B|Yes, that's it! What a relief.|네, 그거예요! 다행이다.
A*|Please write your name here.|여기에 이름을 써 주세요.
B|Sure.|네.`),
    C('친구 집에 놀러 갔을 때', `
A|Hey, come on in!|어서 와, 들어와!
B|Thanks for having me.|초대해 줘서 고마워.
B*|I brought some cake.|케이크 좀 사 왔어.
A|Oh, thank you! Let's have it together.|와, 고마워! 같이 먹자.
A*|What would you like to drink?|뭐 마실래?
B|Some tea, please.|차 줘.
B+|Juice would be great.|주스면 좋겠어.
A*|Make yourself at home.|편하게 있어.
B|Thanks. Your place is so nice!|고마워. 집 정말 예쁘다!`)
  ] });
})();
