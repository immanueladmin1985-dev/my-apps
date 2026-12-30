// 말씨정원 학습 내용 (초급)
// 단어 한 줄: 글자|읽기|뜻|그림(이모지)|말하기 인정 답(쉼표로 구분, 생략 가능)
// 문장 한 줄: 낱말/낱말/낱말|뜻
// 단어 줄의 6번째 칸은 읽어 줄 글자(병음 대신 한자를 읽게 할 때), 문장 줄의 3번째 칸도 같다.
// 단계에 kana:1 이 있으면 글자·소리 익히기 단계(문장 대신 글자로 단어 만들기), nospeak:1 이면 말하기 문제를 내지 않는다.
// ear:1 은 소리 구별 단계(듣기 문제를 많이 낸다), sep 는 그 단계 문장의 띄어쓰기.
window.LANGS = {
  ja: {
    name: '일본어', flag: '🇯🇵', voice: 'ja-JP', sep: '', hello: 'こんにちは',
    units: [
      { title: '히라가나 청음', stages: [
        { title: 'あ행', kana: 1, nospeak: 1, items: `
あ|a|아
い|i|이
う|u|우
え|e|에
お|o|오`, sents: `
あ/い|사랑 (아이)
い/え|집 (이에)
う/え|위 (우에)
あ/お|파랑 (아오)` },
        { title: 'か행', kana: 1, nospeak: 1, items: `
か|ka|카
き|ki|키
く|ku|쿠
け|ke|케
こ|ko|코`, sents: `
か/お|얼굴 (카오)
え/き|역 (에키)
い/け|연못 (이케)
こ/い|잉어 (코이)` },
        { title: 'さ행', kana: 1, nospeak: 1, items: `
さ|sa|사
し|shi|시
す|su|스
せ|se|세
そ|so|소`, sents: `
す/し|초밥 (스시)
い/す|의자 (이스)
あ/さ|아침 (아사)
か/さ|우산 (카사)` },
        { title: 'た행', kana: 1, nospeak: 1, items: `
た|ta|타
ち|chi|치
つ|tsu|츠
て|te|테
と|to|토`, sents: `
た/こ|문어 (타코)
く/つ|신발 (쿠츠)
そ/と|바깥 (소토)
ち/か/て/つ|지하철 (치카테츠)` },
        { title: 'な행', kana: 1, nospeak: 1, items: `
な|na|나
に|ni|니
ぬ|nu|누
ね|ne|네
の|no|노`, sents: `
い/ぬ|개 (이누)
ね/こ|고양이 (네코)
な/つ|여름 (나츠)
に/く|고기 (니쿠)` },
        { title: 'は행', kana: 1, nospeak: 1, items: `
は|ha|하
ひ|hi|히
ふ|fu|후
へ|he|헤
ほ|ho|호`, sents: `
は/な|꽃 (하나)
ほ/し|별 (호시)
ふ/ね|배 (후네)
ひ/と|사람 (히토)` },
        { title: 'ま행', kana: 1, nospeak: 1, items: `
ま|ma|마
み|mi|미
む|mu|무
め|me|메
も|mo|모`, sents: `
み/み|귀 (미미)
も/も|복숭아 (모모)
む/し|벌레 (무시)
う/み|바다 (우미)` },
        { title: 'や행', kana: 1, nospeak: 1, items: `
や|ya|야
ゆ|yu|유
よ|yo|요`, sents: `
や/ま|산 (야마)
ゆ/め|꿈 (유메)
ゆ/き|눈 (유키)
よ/む|읽다 (요무)` },
        { title: 'ら행', kana: 1, nospeak: 1, items: `
ら|ra|라
り|ri|리
る|ru|루
れ|re|레
ろ|ro|로`, sents: `
そ/ら|하늘 (소라)
さ/る|원숭이 (사루)
く/る/ま|자동차 (쿠루마)
は/れ|맑음 (하레)` },
        { title: 'わ·を·ん', kana: 1, nospeak: 1, items: `
わ|wa|와
を|wo|오 (조사)
ん|n|응 (받침 ㄴ·ㅇ)`, sents: `
ほ/ん|책 (혼)
み/か/ん|귤 (미캉)
わ/た/し|나 (와타시)
て/ん/き|날씨 (텐키)` }
      ] },
      { title: '탁음·요음·작은 っ', stages: [
        { title: 'が행 (탁음)', kana: 1, nospeak: 1, items: `
が|ga|가
ぎ|gi|기
ぐ|gu|구
げ|ge|게
ご|go|고`, sents: `
か/ぎ|열쇠 (카기)
ご/ご|오후 (고고)
め/が/ね|안경 (메가네)
か/ぐ|가구 (카구)` },
        { title: 'ざ행 (탁음)', kana: 1, nospeak: 1, items: `
ざ|za|자
じ|ji|지
ず|zu|즈
ぜ|ze|제
ぞ|zo|조`, sents: `
か/ぜ|바람 (카제)
ち/ず|지도 (치즈)
ゆ/ず|유자 (유즈)
な/ぞ|수수께끼 (나조)` },
        { title: 'だ행 (탁음)', kana: 1, nospeak: 1, items: `
だ|da|다
ぢ|ji|지 (거의 안 써요)
づ|zu|즈 (거의 안 써요)
で|de|데
ど|do|도`, sents: `
ま/ど|창문 (마도)
か/ど|모퉁이 (카도)
そ/で|소매 (소데)
か/ら/だ|몸 (카라다)` },
        { title: 'ば행 (탁음)', kana: 1, nospeak: 1, items: `
ば|ba|바
び|bi|비
ぶ|bu|부
べ|be|베
ぼ|bo|보`, sents: `
そ/ば|메밀국수 (소바)
へ/び|뱀 (헤비)
か/べ|벽 (카베)
ぶ/た|돼지 (부타)` },
        { title: 'ぱ행 (반탁음)', kana: 1, nospeak: 1, items: `
ぱ|pa|파
ぴ|pi|피
ぷ|pu|푸
ぺ|pe|페
ぽ|po|포`, sents: `
さ/ん/ぽ|산책 (산포)
た/ん/ぽ/ぽ|민들레 (탄포포)
え/ん/ぴ/つ|연필 (엔피츠)` },
        { title: '요음 ① (きゃ·しゃ)', kana: 1, nospeak: 1, items: `
きゃ|kya|캬
きゅ|kyu|큐
きょ|kyo|쿄
しゃ|sha|샤
しゅ|shu|슈
しょ|sho|쇼`, sents: `
お/きゃ/く|손님 (오캬쿠)
きょ/う|오늘 (쿄-)
しゃ/し/ん|사진 (샤신)` },
        { title: '요음 ② (ちゃ·じゃ)', kana: 1, nospeak: 1, items: `
ちゃ|cha|차
ちゅ|chu|추
ちょ|cho|초
じゃ|ja|자
じゅ|ju|주
じょ|jo|조`, sents: `
お/ちゃ|차 (오챠)
ちゃ/わ/ん|밥공기 (차왕)
じゅ/う|열, 10 (주-)` },
        { title: '요음 ③ (りゃ·びょ)', kana: 1, nospeak: 1, items: `
りゃ|rya|랴
りゅ|ryu|류
りょ|ryo|료
ぎょ|gyo|교
びょ|byo|뵤
ぴょ|pyo|표`, sents: `
りょ/こ/う|여행 (료코-)
きん/ぎょ|금붕어 (킹교)
びょ/う/き|병 (뵤-키)` },
        { title: '작은 っ와 긴소리', kana: 1, nospeak: 1, items: `
っ|작은 つ · 다음 소리 앞에서 한 박자 멈춰요|받침처럼 멈추는 소리 (っ)||| きって
きって|kitte|우표 (킷테)|✉️
がっこう|gakkō|학교 (각코-)|🏫
おかあさん|okāsan|어머니 (오카-상)|👩
おとうさん|otōsan|아버지 (오토-상)|👨
せんせい|sensei|선생님 (센세-)|🧑‍🏫`, sents: `
き/っ/て|우표 (킷테)
が/っ/こ/う|학교 (각코-)
せ/ん/せ/い|선생님 (센세-)` },
      ] },
      { title: '가타카나', stages: [
        { title: 'ア행', kana: 1, nospeak: 1, items: `
ア|a|아 (あ)
イ|i|이 (い)
ウ|u|우 (う)
エ|e|에 (え)
オ|o|오 (お)`, sents: `
` },
        { title: 'カ행', kana: 1, nospeak: 1, items: `
カ|ka|카 (か)
キ|ki|키 (き)
ク|ku|쿠 (く)
ケ|ke|케 (け)
コ|ko|코 (こ)`, sents: `
コ/コ/ア|코코아
カ/カ/オ|카카오
イ/カ|오징어 (이카)` },
        { title: 'サ행', kana: 1, nospeak: 1, items: `
サ|sa|사 (さ)
シ|shi|시 (し)
ス|su|스 (す)
セ|se|세 (せ)
ソ|so|소 (そ)`, sents: `
ア/イ/ス|아이스크림 (아이스)
キ/ス|뽀뽀 (키스)` },
        { title: 'タ행', kana: 1, nospeak: 1, items: `
タ|ta|타 (た)
チ|chi|치 (ち)
ツ|tsu|츠 (つ)
テ|te|테 (て)
ト|to|토 (と)`, sents: `
テ/ス/ト|시험 (테스토)
タ/コ/ス|타코스` },
        { title: 'ナ행', kana: 1, nospeak: 1, items: `
ナ|na|나 (な)
ニ|ni|니 (に)
ヌ|nu|누 (ぬ)
ネ|ne|네 (ね)
ノ|no|노 (の)`, sents: `
テ/ニ/ス|테니스
ネ/ク/タ/イ|넥타이` },
        { title: 'ハ행', kana: 1, nospeak: 1, items: `
ハ|ha|하 (は)
ヒ|hi|히 (ひ)
フ|fu|후 (ふ)
ヘ|he|헤 (へ)
ホ|ho|호 (ほ)`, sents: `
ナ/イ/フ|칼 (나이후)
ヘ/ア|머리 (헤아)` },
        { title: 'マ행', kana: 1, nospeak: 1, items: `
マ|ma|마 (ま)
ミ|mi|미 (み)
ム|mu|무 (む)
メ|me|메 (め)
モ|mo|모 (も)`, sents: `
ト/マ/ト|토마토
メ/モ|메모
キ/ム|김 (성)` },
        { title: 'ヤ행', kana: 1, nospeak: 1, items: `
ヤ|ya|야 (や)
ユ|yu|유 (ゆ)
ヨ|yo|요 (よ)`, sents: `
タ/イ/ヤ|타이어 (타이야)` },
        { title: 'ラ행', kana: 1, nospeak: 1, items: `
ラ|ra|라 (ら)
リ|ri|리 (り)
ル|ru|루 (る)
レ|re|레 (れ)
ロ|ro|로 (ろ)`, sents: `
カ/メ/ラ|카메라
ホ/テ/ル|호텔
ト/イ/レ|화장실 (토이레)` },
        { title: 'ワ·ヲ·ン', kana: 1, nospeak: 1, items: `
ワ|wa|와 (わ)
ヲ|wo|오 (を)
ン|n|응 (ん)`, sents: `
レ/モ/ン|레몬
メ/ロ/ン|멜론
ワ/イ/ン|와인` },
        { title: '탁음과 긴소리 ー', kana: 1, nospeak: 1, items: `
ガ|ga|가 (が)
ダ|da|다 (だ)
バ|ba|바 (ば)
パ|pa|파 (ぱ)
ー|길게 · 앞 소리를 한 박자 길게|긴소리 표시 (ー)||| コーヒー`, sents: `
パ/ン|빵 (팡)
コ/ー/ヒ/ー|커피 (코-히-)
ラ/ー/メ/ン|라멘 (라-멘)
ケ/ー/キ|케이크 (케-키)` },
      ] },
      { title: '기본 인사', stages: [
        { title: '하루 인사', items: `
おはよう ございます|오하요- 고자이마스|안녕하세요 (아침)|🌅|おはようございます,お早うございます
こんにちは|곤니치와|안녕하세요 (낮)|☀️|今日は
こんばんは|곰방와|안녕하세요 (저녁)|🌙|今晩は
さようなら|사요-나라|안녕히 가세요|👋
おやすみなさい|오야스미나사이|안녕히 주무세요|😴|お休みなさい
またね|마타네|또 봐|🙌|また ね`, sents: `
おはよう/ございます|안녕하세요 (아침 인사)
では/また/あした|그럼 내일 또 봐요
みなさん/こんにちは|여러분 안녕하세요` },
        { title: '고마워요·미안해요', items: `
ありがとう ございます|아리가토- 고자이마스|고맙습니다|🙏|ありがとうございます,有難うございます
どういたしまして|도-이타시마시테|천만에요|😊
すみません|스미마센|실례합니다·죄송합니다|🙇
ごめんなさい|고멘나사이|미안해요|😢
だいじょうぶ|다이조-부|괜찮아요|👌|大丈夫
おねがいします|오네가이시마스|부탁합니다|🤲|お願いします`, sents: `
ほんとうに/ありがとう/ございます|정말 고맙습니다
だいじょうぶ/です|괜찮습니다
すみません/おねがいします|저기요, 부탁합니다` },
        { title: '네·아니요', items: `
はい|하이|네|⭕
いいえ|이-에|아니요|❌
そうです|소-데스|그렇습니다|👍
ちがいます|치가이마스|아닙니다 (틀려요)|🙅|違います
わかりました|와카리마시타|알겠습니다|💡|分かりました
わかりません|와카리마센|모르겠습니다|🤔|分かりません`, sents: `
はい/そうです|네, 그렇습니다
いいえ/ちがいます|아니요, 아닙니다
すみません/わかりません|죄송해요, 모르겠어요` },
        { title: '이것·저것', items: `
わたし|와타시|나·저|🙋|私
あなた|아나타|당신|👉|貴方
これ|고레|이것|👇
それ|소레|그것|👉
なん|난|무엇|❓|何
どこ|도코|어디|🗺️`, sents: `
これ/は/なん/ですか|이것은 무엇입니까?
トイレ/は/どこ/ですか|화장실은 어디입니까?
わたし/は/キム/です|저는 김입니다` }
      ] },
      { title: '숫자와 음식', stages: [
        { title: '숫자 1 ~ 5', nospeak: 1, items: `
いち|이치|1 (하나)|1️⃣
に|니|2 (둘)|2️⃣
さん|산|3 (셋)|3️⃣
よん|욘|4 (넷)|4️⃣
ご|고|5 (다섯)|5️⃣`, sents: `
いくら/ですか|얼마입니까?
ひとつ/ください|하나 주세요` },
        { title: '숫자 6 ~ 10', nospeak: 1, items: `
ろく|로쿠|6 (여섯)|6️⃣
なな|나나|7 (일곱)|7️⃣
はち|하치|8 (여덟)|8️⃣
きゅう|큐-|9 (아홉)|9️⃣
じゅう|주-|10 (열)|🔟`, sents: `
ふたつ/ください|두 개 주세요
ぜんぶで/いくら/ですか|전부 얼마입니까?` },
        { title: '먹고 마시기', items: `
みず|미즈|물|💧|水
おちゃ|오챠|차|🍵|お茶
ごはん|고항|밥|🍚|ご飯
パン|팡|빵|🍞
すし|스시|초밥|🍣|寿司,鮨
ラーメン|라-멘|라멘|🍜
コーヒー|코-히-|커피|☕`, sents: `
みず/を/ください|물 주세요
コーヒー/を/ください|커피 주세요
ラーメン/が/すき/です|라멘을 좋아합니다` },
        { title: '식당에서', items: `
おいしい|오이시-|맛있다|😋|美味しい
いただきます|이타다키마스|잘 먹겠습니다|🙏|頂きます
ごちそうさまでした|고치소-사마데시타|잘 먹었습니다|😊|ご馳走様でした,ごちそうさま でした
はし|하시|젓가락|🥢|箸
おかいけい|오카이케-|계산|💳|お会計
ひとつ|히토츠|한 개|☝️|一つ,1つ`, sents: `
これ/を/ひとつ/ください|이것을 하나 주세요
とても/おいしい/です|아주 맛있어요
おかいけい/おねがいします|계산 부탁합니다` }
      ] },
      { title: '나와 가족', stages: [
        { title: '자기소개', items: `
はじめまして|하지메마시테|처음 뵙겠습니다|🤝|初めまして
よろしく おねがいします|요로시쿠 오네가이시마스|잘 부탁합니다|🙇|よろしくお願いします
なまえ|나마에|이름|📛|名前
かんこくじん|캉코쿠진|한국 사람|🇰🇷|韓国人
にほんじん|니혼진|일본 사람|🇯🇵|日本人
しゅふ|슈후|주부|🏡|主婦`, sents: `
わたし/は/かんこくじん/です|저는 한국 사람입니다
わたし/の/なまえ/は/キム/です|제 이름은 김입니다
よろしく/おねがいします|잘 부탁합니다` },
        { title: '우리 가족', items: `
かぞく|카조쿠|가족|👨‍👩‍👧|家族
おっと|옷토|남편|👨|夫
つま|츠마|아내|👩|妻
こども|코도모|아이|🧒|子供,子ども
はは|하하|(나의) 어머니|👩‍🦳|母
ちち|치치|(나의) 아버지|👨‍🦳|父`, sents: `
これ/は/わたし/の/おっと/です|이 사람은 제 남편입니다
こども/が/ふたり/います|아이가 두 명 있습니다
かぞく/が/すき/です|가족을 좋아합니다` },
        { title: '좋아하는 것', items: `
すき|스키|좋아함|❤️|好き
きらい|키라이|싫어함|💔|嫌い
えいが|에-가|영화|🎬|映画
おんがく|옹가쿠|음악|🎵|音楽
りょうり|료-리|요리|🍳|料理
りょこう|료코-|여행|✈️|旅行`, sents: `
りょうり/が/すき/です|요리를 좋아합니다
えいが/が/すき/ですか|영화를 좋아합니까?
りょこう/に/いきたい/です|여행을 가고 싶습니다` },
        { title: '어디에 있어요?', items: `
いえ|이에|집|🏠|家
えき|에키|역|🚉|駅
みせ|미세|가게|🏪|店
トイレ|토이레|화장실|🚻
びょういん|뵤-인|병원|🏥|病院
ここ|코코|여기|📍`, sents: `
えき/は/どこ/ですか|역은 어디입니까?
ここ/は/わたし/の/いえ/です|여기는 제 집입니다
びょういん/に/いきます|병원에 갑니다` }
      ] }
    ]
  },

  en: {
    name: '영어', flag: '🇺🇸', voice: 'en-US', sep: ' ', hello: 'Hello',
    units: [
      { title: '헷갈리는 소리', stages: [
        { title: 'f 와 p', ear: 1, items: `
fan|[f] 팬 · 윗니를 아랫입술에 대고|부채|🪭
pan|[p] 팬 · 입술을 붙였다 터뜨리며|프라이팬|🍳
fork|[f] 포크|포크 (식기)|🍴
pork|[p] 포크|돼지고기|🥓
coffee|[f] 커피|커피|☕
copy|[p] 카피|복사|📄`, sents: `
a/fork/and/a/pan|포크와 프라이팬
I/like/coffee|저는 커피를 좋아해요` },
        { title: 'r 과 l', ear: 1, items: `
rice|[r] 라이스 · 혀를 말고 입천장에 닿지 않게|쌀·밥|🍚|rise
lice|[l] 라이스 · 혀끝을 윗니 뒤에 대고|머릿니|🐜
right|[r] 라잇|오른쪽|➡️|write
light|[l] 라잇|불빛|💡|lite
road|[r] 로드|길|🛣️|rode
load|[l] 로드|짐|📦`, sents: `
turn/right|오른쪽으로 도세요
turn/on/the/light|불을 켜세요
I/like/rice|저는 밥을 좋아해요` },
        { title: 'b · v · th', ear: 1, items: `
berry|[b] 베리|딸기 같은 열매|🫐|bury
very|[v] 베리 · 윗니를 아랫입술에 대고|아주|💯
boat|[b] 보트|배|🚤
vote|[v] 보트|투표|🗳️
think|[th] 씽크 · 혀를 이 사이에 살짝|생각하다|🤔
sink|[s] 씽크|싱크대|🚰|sync`, sents: `
a/very/big/boat|아주 큰 배
I/think/so|그렇게 생각해요` }
      ] },
      { title: 'L과 R 집중 연습', stages: [
        { title: 'L·R ① 첫소리', ear: 2, items: `
rice|[R] 혀끝을 어디에도 대지 않고 살짝 말아요|쌀·밥|🍚|rise
lice|[L] 혀끝을 윗니 뒤 잇몸에 꼭 대요|머릿니|🐜
right|[R] 입술을 “우” 하듯 동그랗게 하고 시작|오른쪽|➡️|write
light|[L] 혀끝을 붙였다 떼며 시작|불빛|💡|lite
road|[R] “우로드”처럼 입술을 오므리고|길|🛣️|rode
load|[L] 혀끝을 대고 “을로드”|짐|📦
red|[R] 혀끝이 입천장에 닿지 않게|빨간색|🔴|read
led|[L] 혀끝을 대고|이끌었다·LED|🔦|lead`, sents: `` },
        { title: 'L·R ② 자음 뒤에서', ear: 2, items: `
grass|[R] g 뒤에 혀를 말아서|잔디|🌱
glass|[L] g 뒤에 혀끝을 대고|유리컵|🥛
fry|[R] f 뒤에 혀를 말아서|튀기다|🍳
fly|[L] f 뒤에 혀끝을 대고|날다|🦋
pray|[R] p 뒤에 혀를 말아서|기도하다|🙏|prey
play|[L] p 뒤에 혀끝을 대고|놀다|⚽
crowd|[R] k 뒤에 혀를 말아서|군중|👥
cloud|[L] k 뒤에 혀끝을 대고|구름|☁️`, sents: `` },
        { title: 'L·R ③ 가운데와 끝', ear: 2, items: `
correct|[R] 가운데에서 혀를 말아요|맞는|✅
collect|[L] 가운데에서 혀끝을 대요|모으다|🧺
arrive|[R] 혀를 말며 이어서|도착하다|🛬
alive|[L] 혀끝을 대며 이어서|살아 있는|🌿
berry|[R] 혀끝이 닿지 않게|열매|🫐|bury
belly|[L] 혀끝을 대고|배(몸)|🤰
fire|[R] 끝에서 혀를 말아요|불|🔥
file|[L] 끝에서 혀끝을 윗니 뒤에|파일·서류철|📁`, sents: `` }
      ] },
      { title: '첫인사', stages: [
        { title: '만나고 헤어질 때', items: `
hello|헬로|안녕하세요|👋
hi|하이|안녕|🙋
good morning|굿 모닝|좋은 아침이에요|🌅
good night|굿 나잇|잘 자요|🌙|goodnight
goodbye|굿바이|안녕히 가세요|🚶|good bye,bye
see you|씨 유|또 봐요|🙌|see ya`, sents: `
good/morning|좋은 아침이에요
see/you/tomorrow|내일 봐요
hello,/nice/to/meet/you|안녕하세요, 만나서 반가워요` },
        { title: '고마워요·미안해요', items: `
thank you|땡큐|고맙습니다|🙏|thanks,thank you very much
sorry|쏘리|미안해요|😢|i'm sorry
excuse me|익스큐즈 미|실례합니다|🙇
please|플리즈|부탁해요|🤲
you're welcome|유어 웰컴|천만에요|😊|your welcome,you are welcome
it's okay|잇츠 오케이|괜찮아요|👌|it's ok,its okay,it is okay`, sents: `
thank/you/very/much|정말 고맙습니다
I'm/so/sorry|정말 미안해요
excuse/me,/please|실례지만, 부탁해요` },
        { title: '네·아니요', items: `
yes|예스|네|⭕|yeah
no|노|아니요|❌
I|아이|나|🙋|eye,hi
you|유|너·당신|👉
this|디스|이것|👇
what|왓|무엇|❓`, sents: `
what/is/this|이것은 무엇인가요?
I/don't/know|모르겠어요
yes,/please|네, 부탁해요` },
        { title: '안부 묻기', items: `
how are you|하우 아 유|잘 지내요?|🙂
I'm fine|아임 파인|잘 지내요|😄|i am fine
nice to meet you|나이스 투 밋 유|만나서 반가워요|🤝
my name is|마이 네임 이즈|제 이름은 ~예요|📛
good|굿|좋은|👍
great|그레잇|아주 좋은|🌟`, sents: `
how/are/you|잘 지내요?
I'm/fine,/thank/you|잘 지내요, 고마워요
my/name/is/Mina|제 이름은 미나예요` }
      ] },
      { title: '숫자와 색깔', stages: [
        { title: '숫자 1 ~ 5', nospeak: 1, items: `
one|원|1 (하나)|1️⃣
two|투|2 (둘)|2️⃣
three|쓰리|3 (셋)|3️⃣
four|포|4 (넷)|4️⃣
five|파이브|5 (다섯)|5️⃣`, sents: `
I/have/two/cats|고양이가 두 마리 있어요
one/coffee,/please|커피 한 잔 주세요` },
        { title: '숫자 6 ~ 10', nospeak: 1, items: `
six|식스|6 (여섯)|6️⃣
seven|세븐|7 (일곱)|7️⃣
eight|에잇|8 (여덟)|8️⃣
nine|나인|9 (아홉)|9️⃣
ten|텐|10 (열)|🔟`, sents: `
how/much/is/it|얼마예요?
it's/ten/dollars|10달러예요` },
        { title: '색깔', items: `
red|레드|빨간색|🔴|read
blue|블루|파란색|🔵|blew
yellow|옐로|노란색|🟡
green|그린|초록색|🟢
white|화이트|흰색|⚪
black|블랙|검은색|⚫`, sents: `
I/like/blue|파란색을 좋아해요
the/apple/is/red|사과는 빨간색이에요
my/bag/is/black|제 가방은 검은색이에요` },
        { title: '동물과 자연', items: `
cat|캣|고양이|🐈
dog|도그|개|🐕
rabbit|래빗|토끼|🐰
flower|플라워|꽃|🌸|flour
tree|트리|나무|🌳
apple|애플|사과|🍎`, sents: `
I/have/a/rabbit|저는 토끼가 있어요
this/is/a/flower|이것은 꽃이에요
the/dog/is/cute|그 개는 귀여워요` }
      ] },
      { title: '음식과 카페', stages: [
        { title: '마실 것', items: `
water|워터|물|💧
coffee|커피|커피|☕
tea|티|차|🍵|t
milk|밀크|우유|🥛
juice|주스|주스|🧃
bread|브레드|빵|🍞|bred`, sents: `
water,/please|물 주세요
I/want/coffee|커피를 원해요
a/cup/of/tea|차 한 잔` },
        { title: '먹을 것', items: `
rice|라이스|밥|🍚
egg|에그|달걀|🥚
chicken|치킨|닭고기|🍗
cake|케이크|케이크|🍰
salad|샐러드|샐러드|🥗
pizza|피자|피자|🍕`, sents: `
I/like/cake|케이크를 좋아해요
I/don't/like/eggs|달걀을 좋아하지 않아요
pizza/for/dinner|저녁으로 피자` },
        { title: '카페에서', items: `
I'd like|아이드 라이크|~로 주세요|🙋|i would like
hot|핫|뜨거운|🔥
iced|아이스트|차가운 (아이스)|🧊|ice
small|스몰|작은|🤏
large|라지|큰|🥤
for here|포 히어|여기서 먹을게요|🪑`, sents: `
I'd/like/an/iced/coffee|아이스 커피로 주세요
a/large/latte,/please|큰 라테 주세요
for/here,/please|여기서 먹을게요` },
        { title: '식당에서', items: `
delicious|딜리셔스|맛있는|😋
hungry|헝그리|배고픈|🤤
full|풀|배부른|😌
menu|메뉴|메뉴|📋
bill|빌|계산서|🧾
to go|투 고|포장|🛍️|togo`, sents: `
I'm/hungry|배고파요
it's/delicious|맛있어요
can/I/get/the/bill|계산서 주시겠어요?` }
      ] },
      { title: '가족과 일상', stages: [
        { title: '가족', items: `
family|패밀리|가족|👨‍👩‍👧
husband|허즈번드|남편|👨
wife|와이프|아내|👩
mother|마더|어머니|👩‍🦳|mom
father|파더|아버지|👨‍🦳|dad
child|차일드|아이|🧒`, sents: `
this/is/my/husband|이 사람은 제 남편이에요
I/love/my/family|저는 우리 가족을 사랑해요
she/is/my/mother|그분은 제 어머니예요` },
        { title: '우리 집', items: `
house|하우스|집 (건물)|🏠
room|룸|방|🚪
kitchen|키친|부엌|🍳
window|윈도|창문|🪟
bed|베드|침대|🛏️|bad
sofa|소파|소파|🛋️`, sents: `
the/kitchen/is/big|부엌이 커요
open/the/window|창문을 열어 주세요
my/room/is/clean|제 방은 깨끗해요` },
        { title: '하는 일', items: `
eat|잇|먹다|🍽️
drink|드링크|마시다|🥤
sleep|슬립|자다|😴
go|고|가다|🚶
like|라이크|좋아하다|❤️
cook|쿡|요리하다|👩‍🍳`, sents: `
I/eat/bread|저는 빵을 먹어요
I/like/to/cook|저는 요리하는 걸 좋아해요
let's/go/home|집에 가자` },
        { title: '어디에 있어요?', items: `
home|홈|집 (가정)|🏡
school|스쿨|학교|🏫
hospital|하스피털|병원|🏥
store|스토어|가게|🏪
station|스테이션|역|🚉
restroom|레스트룸|화장실|🚻|rest room`, sents: `
where/is/the/restroom|화장실이 어디예요?
I/go/to/school|저는 학교에 가요
I'm/at/home|저는 집에 있어요` }
      ] }
    ]
  },

  zh: {
    name: '중국어', flag: '🇨🇳', voice: 'zh-CN', sep: '', hello: '你好',
    units: [
      { title: '병음과 성조', stages: [
        { title: '네 가지 성조', kana: 1, sep: ' ', items: `
mā|妈 · 1성: 높고 평평하게 ➡️|1성 · 엄마|||妈
má|麻 · 2성: 아래에서 위로 ↗️|2성 · 삼베|||麻
mǎ|马 · 3성: 내려갔다가 올라가게 ↘️↗️|3성 · 말|🐴||马
mà|骂 · 4성: 위에서 뚝 떨어지게 ↘️|4성 · 꾸짖다|||骂
ma|吗 · 경성: 앞 글자 뒤에 가볍고 짧게 (소리는 妈妈의 뒤 ma)|경성 · ~까? (질문)|❓||~妈妈`, sents: `
mā/ma|엄마 (妈妈) · 뒤의 ma는 가볍게|妈妈
mǎ/ma|말이에요? (马吗)|马吗` },
        { title: '기본 모음 (단운모)', kana: 1, sep: ' ', items: `
ā|阿 · 모음 a: 입을 크게 벌려 아 (1성)|아|😮||阿
ō|噢 · 모음 o: 입을 둥글게 오 (1성)|오 (입술 둥글게)|⭕||噢
è|饿 · 모음 e: 으와 어 사이 (4성)|으어|😐||饿
yī|一 · 모음 i: 혼자 쓸 때는 yi로 적어요 (1성)|이|😁||一
wǔ|五 · 모음 u: 혼자 쓸 때는 wu로 적어요 (3성)|우|😗||五
yú|鱼 · 모음 ü: 혼자 쓸 때는 yu로 적어요 (2성)|위 (입술 모으고 이)|🐟||鱼`, sents: `` },
        { title: '성조 연습', kana: 1, sep: ' ', items: `
bā|八 · 1성 (높고 평평)|1성 · 여덟|8️⃣||八
bá|拔 · 2성 (올라가게)|2성 · 뽑다|||拔
bǎ|把 · 3성 (내렸다 올리게)|3성 · 손잡이|||把
bà|爸 · 4성 (뚝 떨어지게)|4성 · 아빠|👨||爸
yī|一 · 1성 (높고 평평)|1성 · 하나|1️⃣||一
yì|亿 · 4성 (뚝 떨어지게)|4성 · 억 (숫자)|||亿`, sents: `
bà/ba|아빠 (爸爸) · 뒤의 ba는 가볍게|爸爸
bà/ba/mā/ma|아빠 엄마 (爸爸妈妈)|爸爸妈妈` },
        { title: '병음 읽기 ①', kana: 1, sep: ' ', items: `
pà|怕 · p는 ㅍ처럼|파 · 무서워하다|😨||怕
fàn|饭 · f는 윗니를 아랫입술에|판 · 밥|🍚||饭
dà|大 · d는 ㄸ처럼|따 · 크다|🐘||大
tā|他 · t는 ㅌ처럼|타 · 그 (남자)|👨||他
nǐ|你 · n은 ㄴ|니 · 너|👉||你
lái|来 · l은 ㄹ|라이 · 오다|🚶||来`, sents: `
tā/lái|그가 와요 (他来)|他来
nǐ/lái/ma|너 와? (你来吗)|你来吗` },
        { title: '병음 읽기 ②', kana: 1, sep: ' ', items: `
gē|哥 · g는 ㄲ처럼|꺼 · 형·오빠|👦||哥
kàn|看 · k는 ㅋ처럼|칸 · 보다|👀||看
hē|喝 · h는 목 안쪽에서 ㅎ|허 · 마시다|🥤||喝
jiā|家 · j는 ㅈ|쟈 · 집|🏠||家
qù|去 · q는 ㅊ|취 · 가다|🚶||去
xiè|谢 · x는 ㅅ (이 모양 입)|셰 · 고맙다|🙏||谢`, sents: `
xiè/xie|고마워요 (谢谢)|谢谢
gē/ge|오빠·형 (哥哥)|哥哥` },
        { title: '병음 읽기 ③', kana: 1, sep: ' ', items: `
zhè|这 · zh는 혀를 말아 ㅉ|쩌 · 이것|👇||这
chī|吃 · ch는 혀를 말아 ㅊ|츠 · 먹다|🍽️||吃
shū|书 · sh는 혀를 말아 ㅅ|수 · 책|📖||书
rè|热 · r은 혀를 말아 ㄹ과 ㅈ 사이|러 · 덥다|🥵||热
zài|在 · z는 ㅉ (혀를 말지 않고)|짜이 · ~에 있다|📍||在
cài|菜 · c는 ㅊ (혀를 말지 않고)|차이 · 요리·채소|🥬||菜`, sents: `
chī/fàn|밥 먹다 (吃饭)|吃饭
chī/cài|요리를 먹다 (吃菜)|吃菜` }
      ] },
      { title: '첫인사', stages: [
        { title: '만나고 헤어질 때', items: `
你好|nǐ hǎo · 니하오|안녕하세요|👋
您好|nín hǎo · 닌하오|안녕하세요 (높임)|🙇
早上好|zǎoshang hǎo · 자오샹 하오|좋은 아침이에요|🌅
晚安|wǎn'ān · 완안|잘 자요|🌙
再见|zàijiàn · 짜이찌엔|안녕히 가세요|🚶
明天见|míngtiān jiàn · 밍톈 찌엔|내일 봐요|🙌`, sents: `
你/好/吗|잘 지내요?
我/很/好|저는 잘 지내요
明天/见|내일 봐요` },
        { title: '고마워요·미안해요', items: `
谢谢|xièxie · 씨에시에|고맙습니다|🙏
不客气|bú kèqi · 부커치|천만에요|😊
对不起|duìbuqǐ · 뚜이부치|미안합니다|😢
没关系|méi guānxi · 메이꽌시|괜찮아요|👌
请|qǐng · 칭|~해 주세요 (부탁)|🤲
不好意思|bù hǎoyìsi · 뿌하오이쓰|실례합니다|🙇`, sents: `
谢谢/你|고마워요
对不起，/没关系|미안해요. 괜찮아요
请/喝/茶|차 드세요` },
        { title: '나·너·그', items: `
是|shì · 스|~이다 (네)|⭕
不是|bú shì · 부스|~가 아니다|❌
我|wǒ · 워|나·저|🙋
你|nǐ · 니|너·당신|👉
他|tā · 타|그 (남자)|👨
她|tā · 타|그녀 (여자)|👩`, sents: `
我/是/韩国人|저는 한국 사람이에요
他/不是/中国人|그는 중국 사람이 아니에요
你/是/学生/吗|당신은 학생이에요?` },
        { title: '이것·저것', items: `
好|hǎo · 하오|좋다|👍
很|hěn · 헌|아주|💯
吗|ma · 마|~까? (질문)|❓
什么|shénme · 션머|무엇|🤔
这|zhè · 쩌|이 (이것)|👇
那|nà · 나|저 (저것)|👉`, sents: `
这/是/什么|이것은 무엇이에요?
很/好|아주 좋아요
那/是/我的|저것은 제 거예요` }
      ] },
      { title: '숫자와 쇼핑', stages: [
        { title: '숫자 1 ~ 5', nospeak: 1, items: `
一|yī · 이|1 (하나)|1️⃣
二|èr · 얼|2 (둘)|2️⃣
三|sān · 싼|3 (셋)|3️⃣
四|sì · 쓰|4 (넷)|4️⃣
五|wǔ · 우|5 (다섯)|5️⃣`, sents: `
一/个/人|한 사람
我/有/两/个/孩子|저는 아이가 둘 있어요` },
        { title: '숫자 6 ~ 10', nospeak: 1, items: `
六|liù · 리우|6 (여섯)|6️⃣
七|qī · 치|7 (일곱)|7️⃣
八|bā · 빠|8 (여덟)|8️⃣
九|jiǔ · 지우|9 (아홉)|9️⃣
十|shí · 스|10 (열)|🔟`, sents: `
多少/钱|얼마예요?
十/块/钱|10위안이에요` },
        { title: '오늘·내일', items: `
今天|jīntiān · 진톈|오늘|📅
明天|míngtiān · 밍톈|내일|➡️
昨天|zuótiān · 쭤톈|어제|⬅️
星期|xīngqī · 싱치|요일·주|🗓️
几|jǐ · 지|몇|🔢
点|diǎn · 디엔|~시 (시각)|🕐`, sents: `
今天/星期/几|오늘 무슨 요일이에요?
现在/几/点|지금 몇 시예요?
明天/见|내일 봐요` },
        { title: '물건 사기', items: `
钱|qián · 치엔|돈|💰
块|kuài · 콰이|위안 (돈 단위)|💴
多少|duōshao · 뚜어샤오|얼마|💬
买|mǎi · 마이|사다|🛍️
贵|guì · 꾸이|비싸다|💸
便宜|piányi · 피엔이|싸다|🏷️`, sents: `
这个/多少/钱|이거 얼마예요?
太/贵/了|너무 비싸요
我/要/买/这个|이거 살게요` }
      ] },
      { title: '음식', stages: [
        { title: '마실 것·먹을 것', items: `
水|shuǐ · 슈이|물|💧
茶|chá · 차|차|🍵
咖啡|kāfēi · 카페이|커피|☕
牛奶|niúnǎi · 니우나이|우유|🥛
米饭|mǐfàn · 미판|밥|🍚
面条|miàntiáo · 미엔탸오|국수|🍜`, sents: `
我/要/咖啡|커피 주세요
请/给/我/水|물 좀 주세요
我/喝/牛奶|저는 우유를 마셔요` },
        { title: '먹고 마시기', items: `
吃|chī · 츠|먹다|🍽️
喝|hē · 허|마시다|🥤
好吃|hǎochī · 하오츠|맛있다|😋
饿|è · 어|배고프다|🤤
饱|bǎo · 바오|배부르다|😌
菜单|càidān · 차이딴|메뉴|📋`, sents: `
我/饿/了|배고파요
很/好吃|아주 맛있어요
我/想/吃/面条|국수 먹고 싶어요` },
        { title: '좋아하는 음식', items: `
苹果|píngguǒ · 핑궈|사과|🍎
鸡蛋|jīdàn · 지딴|달걀|🥚
饺子|jiǎozi · 쟈오즈|만두|🥟
蛋糕|dàngāo · 딴까오|케이크|🍰
鱼|yú · 위|생선|🐟
肉|ròu · 러우|고기|🥩`, sents: `
我/喜欢/饺子|저는 만두를 좋아해요
我/不/吃/肉|저는 고기를 안 먹어요
我/要/一/个/蛋糕|케이크 하나 주세요` },
        { title: '식당에서', items: `
服务员|fúwùyuán · 푸우위엔|종업원 (여기요)|🧑‍🍳
买单|mǎidān · 마이딴|계산해 주세요|🧾
打包|dǎbāo · 다빠오|포장하다|🛍️
要|yào · 야오|원하다 (주세요)|🙋
一个|yí ge · 이거|한 개|☝️
这个|zhège · 쩌거|이것|👇`, sents: `
服务员，/买单|여기요, 계산할게요
我/要/这个|이걸로 할게요
请/打包|포장해 주세요` }
      ] },
      { title: '나와 가족', stages: [
        { title: '자기소개', items: `
叫|jiào · 쨔오|(이름을) ~라고 하다|📛
名字|míngzi · 밍쯔|이름|🏷️
韩国人|Hánguórén · 한궈런|한국 사람|🇰🇷
中国人|Zhōngguórén · 쭝궈런|중국 사람|🇨🇳
认识|rènshi · 런스|알다 (알게 되다)|🤝
高兴|gāoxìng · 까오싱|기쁘다|😄`, sents: `
我/叫/美娜|제 이름은 미나예요
认识/你/很/高兴|만나서 반가워요
你/叫/什么/名字|이름이 뭐예요?` },
        { title: '우리 가족', items: `
家|jiā · 쨔|집·가족|🏠
爸爸|bàba · 빠바|아빠|👨‍🦳
妈妈|māma · 마마|엄마|👩‍🦳
老公|lǎogōng · 라오꽁|남편|👨
老婆|lǎopo · 라오포|아내|👩
孩子|háizi · 하이즈|아이|🧒`, sents: `
这/是/我/老公|이 사람은 제 남편이에요
我/家/有/四/口/人|우리 가족은 네 명이에요
我/爱/妈妈|저는 엄마를 사랑해요` },
        { title: '좋아하는 것', items: `
喜欢|xǐhuan · 시환|좋아하다|❤️
爱|ài · 아이|사랑하다|💕
看|kàn · 칸|보다|👀
电影|diànyǐng · 띠엔잉|영화|🎬
音乐|yīnyuè · 인위에|음악|🎵
做饭|zuòfàn · 쭤판|밥하다 (요리하다)|🍳`, sents: `
我/喜欢/看/电影|저는 영화 보는 걸 좋아해요
我/爱/你|사랑해요
我/喜欢/做饭|저는 요리하는 걸 좋아해요` },
        { title: '어디에 있어요?', items: `
哪里|nǎli · 나리|어디|🗺️
这里|zhèli · 쩌리|여기|📍
洗手间|xǐshǒujiān · 시서우지엔|화장실|🚻
医院|yīyuàn · 이위엔|병원|🏥
商店|shāngdiàn · 샹디엔|가게|🏪
去|qù · 취|가다|🚶`, sents: `
洗手间/在/哪里|화장실이 어디예요?
我/去/医院|저는 병원에 가요
商店/在/这里|가게는 여기 있어요` }
      ] }
    ]
  }
};

// 문자열로 적은 내용을 객체로 바꾸고, 단계마다 고유 번호를 붙인다.
// 단어장 추가 파일(data-n5.js 등)을 다 읽은 뒤 core.js 가 한 번 부른다.
window.parseLangs = function () {
  if (window.LANGS_PARSED) return; window.LANGS_PARSED = true;
  (function () {
  // 예문 파일(data-sents.js)의 "단계 이름 ⇥ 예문" 을 단계에 붙인다
  var SM = {};
  Object.keys(window.SENTS || {}).forEach(function (code) {
    SM[code] = {};
    window.SENTS[code].trim().split('\n').forEach(function (line) { var k = line.indexOf('\t'); if (k > 0) { var t = line.slice(0, k); SM[code][t] = (SM[code][t] ? SM[code][t] + '\n' : '') + line.slice(k + 1); } });
  });
  Object.keys(window.LANGS).forEach(function (code) {
    var L = window.LANGS[code]; L.code = code; L.stages = [];
    L.units.forEach(function (u, ui) {
      u.stages.forEach(function (s, si) {
        s.id = code + ':' + s.title;   // 단계를 끼워 넣어도 기록이 섞이지 않게 이름으로 구분한다
        s.unit = ui; s.idx = L.stages.length; s.lang = code;
        if (s.dlg) {   // 회화 단계: "A|말|뜻|읽기" 줄들. 앞사람 말 다음 줄이 대답 문제가 된다
          s.gram = true; s.conv = true;
          var dl = [];   // "B+" 줄은 바로 앞 줄 대신 말해도 되는 다른 대답(갈림길)
          s.dlg.trim().split('\n').forEach(function (line) { var f = line.split('|'), d = { who: f[0].charAt(0), nr: f[0].indexOf('*') > 0, t: f[1], k: f[2] || '', r: f[3] || '', alts: [] }; if (f[0].indexOf('+') > 0 && dl.length) dl[dl.length - 1].alts.push(d); else dl.push(d); });
          s.dlg = dl;
          var xs = []; s.dli = [];
          s.dlg.forEach(function (d, i) { if (i > 0 && !d.nr && d.who !== s.dlg[i - 1].who) { xs.push(s.dlg[i - 1].t + '|' + d.t + '|-,-,-|' + d.k); s.dli.push(i); } });   // 앞 말에 진짜로 대답하는 줄만
          s.xf = xs.join('\n');
        }
        if (s.text) {   // 읽기 단계: "문장|뜻|읽기" 줄들과 내용 문제 "질문|정답|오답,오답"
          s.read = true;
          s.lines = s.text.trim().split('\n').map(function (line) { var f = line.split('|'); return { t: f[0], k: f[1] || '', r: f[2] || '' }; });
          s.rq = s.q.trim().split('\n').map(function (line) { var f = line.split('|'); return { q: f[0], a: f[1], w: f[2].split(f[2].indexOf(';') >= 0 ? ';' : ',').filter(function (w) { return w.trim(); }) }; });
          s.items = s.items || '';
        }
        if (s.xf) {   // 문법 단계: "바꾸기 전 → 형태|정답|오답,오답,오답|뜻" (오답에 쉼표가 들어가면 오답;오답;오답)
          s.gram = true;
          s.xf = s.xf.trim().split('\n').map(function (line) { var f = line.split('|'); return { p: f[0], a: f[1], w: f[2].split(f[2].indexOf(';') >= 0 ? ';' : ',').filter(function (w) { return w.trim(); }), k: f[3] || '' }; });
          s.items = s.xf.map(function (x) { return x.a + '||' + x.k + '|||' + x.a; }).join('\n');
        }
        s.items = s.items.trim().split('\n').filter(Boolean).map(function (line) {
          var f = line.split('|');
          var o = { t: f[0], r: f[1] || '', k: f[2] || '', e: f[3] || '', alt: f[4] ? f[4].split(',') : [], say: f[5] || f[0], lang: code, sid: s.id, kana: !!s.kana };
          if (o.say.charAt(0) === '~') { o.say = o.say.slice(1); o.nol = true; }   // ~: 낱말 하나만으로는 소리가 바르게 나지 않아 예로 든 말을 들려준다 (듣고 고르기 문제에서는 뺀다)
          if (code === 'en' && window.EN_IPA && window.EN_IPA[f[0]] && /[가-힣]/.test(o.r)) { o.rk = o.r; o.ip = window.EN_IPA[f[0]]; }   // 영어: 한글 발음과 발음기호 (M.enPron 이 r 을 고른다)
          return o;
        });
        if (s.gram) s.xf.forEach(function (x, i) { x.item = s.items[i]; });
        if (s.conv) s.xf.forEach(function (x, i) { var ai = s.dli[i], pv = s.dlg[ai - 1]; x.di = ai; x.alts = s.dlg[ai].alts; x.pw = pv.who; x.aw = s.dlg[ai].who; x.pk = pv.k; x.pr = pv.r; x.item.r = s.dlg[ai].r || ''; });
        // 단계 안 예문과 예문 파일(data-sents*.js)의 예문을 합친다
        if (SM[code] && SM[code][s.title]) s.sents = ((s.sents || '').trim() ? s.sents.trim() + '\n' : '') + SM[code][s.title];
        s.sents = (s.sents || '').trim().split('\n').filter(Boolean).map(function (line) {
          var f = line.split('|'), toks = f[0].split('/'), sep = s.sep != null ? s.sep : L.sep;
          var w = toks.map(function (x) { return x.split('=')[0]; }), g = toks.map(function (x) { return x.split('=')[1] || ''; });
          var t = w.join(sep);
          return { w: w, g: g, t: t, k: f[1], say: f[2] || t, lang: code, sid: s.id };
        });
        if (L.stages.some(function (x) { return x.id === s.id; })) console.warn('같은 이름의 단계:', s.id);
        L.stages.push(s);
      });
    });
    // 회화 대답 문제의 오답: 다른 장면의 대답 중에서 고른다.
    // 같은 장면의 대사는 흐름상 그럴듯해서 헷갈리므로 넣지 않는다. 첫머리가 같은 대답(아니요…, 네…)을 먼저 골라 너무 쉽지 않게 한다.
    // 고맙다·여기 있어요 같은 말은 어느 자리에서나 말이 되므로 오답으로 쓰지 않는다
    var GENERIC = /감사|고마|고맙|여기 있|여기요|이거예요|천만에|물론|당연|^돼요|^좋아|^그럼요|^네\.?$|^네, 조금|알겠|괜찮아요|맞아요|문제없/;
    // "네, ~" 하고 긍정하는 대답은 다른 예/아니요 질문에도 들어맞기 쉬우므로 오답으로 쓰지 않는다 (예: 지금 괜찮아요? ← 네, 한가해요)
    var YES = /^(हो[ ।]|हुन्छ|はい|ええ|うん|いいですよ|いいですね|是|对|有|可以|好|行|没问题|yes|sure|okay|of course|no problem|i'd love)/i;
    // 네팔어: 어느 자리에서나 할 수 있는 안부·인사말은 오답으로 쓰지 않는다. 물음이 아닌 말 뒤에는 되묻는 말도 어울리기 쉬워서 뺀다.
    var NE_ANY = /^(무슨 일을 하세요|만나서 반가워요|말씀을 잘하시네요|몸 잘 챙기세요|어디에서 오셨어요|내일 우리 집에|정말 기뻐요|한국말이|쉬는 날에 뭐|저도 잘 지내요|잘 지내요|내일 또|약|더 드세요|가족에게|네, 또|네, 안녕히|같이 밥|멀지|안녕하세요|오늘은 일이|아주 맛있어요|이 점퍼|따뜻한 옷|잘 다녀오|쭉 가|이건 |한국 음식|제 남편|제가 기도|좋은 말씀|저는 교회|하나님이|그럼요|주님|모르시면|아멘|마음이|함께|여기에서|네, 같이)/;
    var isQ = function (t) { return /[?？]\s*$|か[。？]?\s*$|吗[？?]?\s*$/.test(t); };
    var allB = [];
    L.stages.forEach(function (s) { if (s.conv) s.xf.forEach(function (x) { allB.push({ a: x.a, k: x.k, sid: s.id, ch: L.units[s.unit].level === 'CH' }); }); });
    L.stages.forEach(function (s, si) {
      if (!s.conv) return;
      var lines = []; s.dlg.forEach(function (d) { lines.push(d.t); d.alts.forEach(function (a) { lines.push(a.t); }); });
      s.xf.forEach(function (x, xi) {
        var head = x.a.replace(/^[¿¡]/, '').slice(0, 2).toLowerCase();
        // 정답이 내가 묻는 말이면 다른 질문은 오답으로 쓰지 않는다(그 자리에서 물어도 말이 되므로)
        var cand = allB.filter(function (b) { return b.sid !== s.id && lines.indexOf(b.a) < 0 && b.k !== x.k && b.a !== x.a && (!b.ch || L.units[s.unit].level === 'CH') && !(isQ(x.a) && isQ(b.a)) && !GENERIC.test(b.k) && !YES.test(b.a) && !(L === window.LANGS.ne && (NE_ANY.test(b.k) || (isQ(b.a) && !isQ(x.p)))); });
        cand.forEach(function (b, bi) { b.sc = (b.a.slice(0, 2).toLowerCase() === head ? 0 : 10) + Math.abs(b.a.length - x.a.length) / 4 + ((bi * 13 + si * 7 + xi * 5) % 11) / 2; });
        cand.sort(function (p, q) { return p.sc - q.sc; });
        var w = [];
        cand.forEach(function (b) { if (w.length < 3 && w.indexOf(b.a) < 0) w.push(b.a); });
        x.w = w;
      });
    });
  });
})();
  // 그림이 없는 일본어·중국어 낱말에 뜻으로 그림을 붙인다 (data-emoji.js)
  if (window.fillEmoji) window.fillEmoji();
};

// 배우기 카드에 붙이는 도움말
window.TIPS = {
  'あ': 'お와 비슷해요. あ는 십자(十)가 있어요', 'お': 'あ와 비슷해요. お는 오른쪽 위에 점이 있어요',
  'い': 'り와 비슷해요. い는 두 획이 짧아요', 'り': 'い와 비슷해요. り는 오른쪽 획이 길게 내려와요',
  'き': 'さ와 비슷해요. き는 가로줄이 두 개예요', 'さ': 'き와 비슷해요. さ는 가로줄이 하나예요', 'ち': 'さ를 뒤집은 모양이에요',
  'ぬ': 'め와 비슷해요. ぬ는 끝이 동그랗게 말려요', 'め': 'ぬ와 비슷해요. め는 끝이 말리지 않아요',
  'ね': 'れ·わ와 비슷해요. ね는 끝이 동그랗게 말려요', 'れ': 'ね·わ와 비슷해요. れ는 끝이 바깥으로 뻗어요', 'わ': 'ね·れ와 비슷해요. わ는 끝이 둥글게 닫혀요',
  'る': 'ろ와 비슷해요. る는 끝이 동그랗게 말려요', 'ろ': 'る와 비슷해요. ろ는 끝이 말리지 않아요',
'ほ': 'は와 비슷해요. ほ는 가로줄이 두 개예요',
  'は': 'ほ와 비슷해요. 조사(~은/는)로 쓸 때는 "와"로 읽어요', 'へ': '조사(~에/로)로 쓸 때는 "에"로 읽어요',
  'ん': '받침처럼 써요. 뒤 글자에 따라 ㄴ·ㅇ·ㅁ 소리가 나요', 'を': '"~을/를"이라는 조사로만 써요', 'つ': '"츠"와 "쓰" 사이 소리예요',
  'し': '"시"보다 "쉬"에 가까워요', 'シ': 'ツ와 헷갈려요. シ는 점이 왼쪽에 나란히, 아래에서 위로 긋는 획이에요', 'ツ': 'シ와 헷갈려요. ツ는 점이 위에 나란히, 위에서 아래로 긋는 획이에요', 'ソ': 'ン과 헷갈려요. ソ는 점이 위에 두 개', 'ン': 'ソ와 헷갈려요. ン은 점이 왼쪽에 하나, 획은 아래에서 위로', 'っ': '작게 써요. "킷테"처럼 다음 소리 앞에서 짧게 멈춰요', 'ー': '가타카나에서 앞 글자를 길게 읽으라는 표시예요', 'ふ': '"후"를 입술을 덜 모으고 바람 내듯 말해요'
};

// 문장 배우기 카드에서 낱말 뜻을 보여 줄 때 쓰는 풀이 (배운 단어는 단어 뜻을 먼저 쓴다)
window.GLOSS = {
  en: { i: '나는', "i'm": '나는 ~이다', "it's": '그것은 ~이다', "i'd": '나는 ~하고 싶다', "don't": '~하지 않다', "let's": '~하자', you: '너', a: '하나의', an: '하나의', the: '그 (정해진 것)', is: '~이다', are: '~이다', am: '~이다', my: '나의', to: '~에 / ~하는 것', of: '~의', and: '그리고', on: '켜다·위에', at: '~에', so: '그렇게', very: '아주', much: '많이', what: '무엇', where: '어디', how: '어떻게', can: '~할 수 있다', get: '받다', turn: '돌다·돌리다', open: '열다', have: '가지고 있다', want: '원하다', love: '사랑하다', think: '생각하다', tomorrow: '내일', nice: '좋은', meet: '만나다', thank: '고마워하다', know: '알다', for: '~를 위해', she: '그녀는', dollars: '달러', dinner: '저녁', big: '큰', clean: '깨끗한', cute: '귀여운', bag: '가방', cats: '고양이들', eggs: '달걀들', cup: '잔', latte: '라테', mina: '미나 (이름)', fine: '잘 지내는', sorry: '미안한', excuse: '용서하다', me: '나를', good: '좋은', morning: '아침', see: '보다', hello: '안녕하세요', it: '그것', this: '이것', two: '2', one: '1', ten: '10', yes: '네', please: '부탁해요', name: '이름', here: '여기' },
  ja: { 'は': '~은/는 (주제)', 'が': '~이/가', 'を': '~을/를', 'の': '~의', 'に': '~에', 'です': '~입니다', 'ですか': '~입니까?', 'ください': '주세요', 'キム': '김 (성)', 'あした': '내일', 'また': '또', 'では': '그럼', 'みなさん': '여러분', 'ほんとうに': '정말로', 'ありがとう': '고마워요', 'ございます': '(높임)', 'おはよう': '안녕 (아침)', 'いくら': '얼마', 'ふたつ': '두 개', 'ぜんぶで': '전부 해서', 'とても': '아주', 'よろしく': '잘', 'ふたり': '두 명', 'います': '있습니다', 'いきたい': '가고 싶다', 'いきます': '갑니다', 'トイレ': '화장실', 'わたし': '나' },
  zh: { '吗': '~까? (질문)', '好': '좋다', '很': '아주', '见': '보다·만나다', '你': '너', '我': '나', '学生': '학생', '我的': '나의 것', '一': '하나', '个': '개 (세는 말)', '人': '사람', '有': '있다', '两': '둘', '钱': '돈', '块': '위안', '现在': '지금', '太': '너무', '了': '(변화·완료)', '给': '주다', '想': '~하고 싶다', '不': '안 ~ (부정)', '美娜': '미나 (이름)', '口': '식구 (세는 말)', '在': '~에 있다', '四': '넷', '十': '열', 'ma': '경성 (가볍게)', 'ba': '경성 (가볍게)', 'xie': '경성 (가볍게)' }
};
window.ORDER_TIP = {
  ja: '일본어는 한국어와 어순이 같아요. "나는 + 김 + 입니다"처럼 그대로 이어 붙여요. 다만 조사가 다른 말도 있어요. バスに乗る = 버스를 타다',
  en: '영어는 "누가 + 한다 + 무엇을" 순서예요. 동사가 앞쪽에 와요.',
  zh: '중국어도 영어처럼 "누가 + 한다 + 무엇을" 순서예요. 질문은 끝에 吗를 붙여요.'
};
