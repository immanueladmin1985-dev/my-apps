// 문법 단원 2 (말씨정원). 기본 문장 다음에 배우는 문형을 직접 썼다.
// xf 한 줄: 문제(바꾸기 전 → 바꿀 형태)|정답|오답;오답;오답|뜻  (오답은 ; 로 나눈다)
(function () {
  function G(title, rule, xf, sents) { return { title: title, rule: rule, xf: xf, sents: sents }; }

  window.LANGS.ja.units.push({ title: '문법 · 이어 가는 문장', level: 'GR', stages: [
    G('～ましょう・～ませんか (권유)', '<p><b>ます형에서 ます를 빼고 ましょう</b> = ~합시다. <b>ませんか</b> = ~하지 않을래요? (부드러운 권유)</p><p>行きます → 行きましょう / 行きませんか</p>', `
行きます → ~합시다|行きましょう|行きましょうか;行くましょう;行きませう|갑시다
食べます → ~하지 않을래요?|食べませんか|食べましょうか;食べるませんか;食べないか|먹지 않을래요?
帰ります → ~합시다|帰りましょう|帰るましょう;帰りませう;帰りまして|돌아갑시다
見ます → ~하지 않을래요?|見ませんか|見ないませんか;見るませんか;見ましょうか|보지 않을래요?
休みます → ~합시다|休みましょう|休むましょう;休みませんでした;休みまして|쉽시다
飲みます → ~하지 않을래요?|飲みませんか|飲むませんか;飲みましたか;飲まないか|마시지 않을래요?`, `
いっしょに=같이/映画=영화/を=~을/見ませんか=보지 않을래요|같이 영화 보지 않을래요?
少し=조금/休みましょう=쉽시다|조금 쉽시다`),
    G('～から (이유)', '<p><b>문장 + から</b> = ~니까, ~해서. 이유를 앞에, 결과를 뒤에 말해요.</p><p>雨ですから、行きません。(비가 오니까 안 가요)</p>', `
雨です + 行きません → ~니까|雨ですから、行きません|雨ですので行きません;雨から、行きません;雨ですのに、行きません|비가 오니까 안 갑니다
忙しいです + 休みません → ~니까|忙しいですから、休みません|忙しいからです、休みません;忙しいでから、休みません;忙しくから、休みません|바쁘니까 쉬지 않습니다
寒いです + コートを着ます → ~니까|寒いですから、コートを着ます|寒いでから、コートを着ます;寒くから、コートを着ます;寒いのに、コートを着ます|추우니까 코트를 입습니다
時間がありません + タクシーで行きます → ~니까|時間がありませんから、タクシーで行きます|時間がないでから、タクシーで行きます;時間がありませんのに、タクシーで行きます;時間がありませんけど、タクシーで行きます|시간이 없으니까 택시로 갑니다
おいしいです + また来ます → ~니까|おいしいですから、また来ます|おいしいでから、また来ます;おいしくから、また来ます;おいしいけど、また来ます|맛있으니까 또 올게요
暑いです + 窓を開けます → ~니까|暑いですから、窓を開けます|暑いでから、窓を開けます;暑くから、窓を開けます;暑いのに、窓を開けます|더우니까 창문을 엽니다`, `
雨=비/ですから=~이니까/行きません=가지 않습니다|비가 오니까 안 가요
疲れました=지쳤습니다/から=~니까/寝ます=잡니다|피곤하니까 잘게요`),
    G('～と思います (~라고 생각합니다)', '<p><b>보통형 + と思います</b> = ~라고 생각합니다. 명사·な형용사는 <b>だ</b>를 붙여요: 雨<b>だ</b>と思います.</p>', `
明日は雨です → ~라고 생각합니다|明日は雨だと思います|明日は雨と思います;明日は雨ですと思います;明日は雨のと思います|내일은 비가 올 것 같아요
彼は来ます → ~라고 생각합니다|彼は来ると思います|彼は来ますと思います;彼は来と思います;彼は来るだと思います|그는 올 거라고 생각해요
この本はおもしろいです → ~라고 생각합니다|この本はおもしろいと思います|この本はおもしろいだと思います;この本はおもしろいですと思います;この本はおもしろくと思います|이 책은 재미있다고 생각해요
日本語は簡単です → ~라고 생각합니다|日本語は簡単だと思います|日本語は簡単と思います;日本語は簡単なと思います;日本語は簡単ですと思います|일본어는 쉽다고 생각해요
もう帰りました → ~라고 생각합니다|もう帰ったと思います|もう帰りましたと思います;もう帰るだと思います;もう帰りと思います|벌써 돌아갔다고 생각해요
あの店は高くないです → ~라고 생각합니다|あの店は高くないと思います|あの店は高くないですと思います;あの店は高いないと思います;あの店は高くないだと思います|저 가게는 비싸지 않다고 생각해요`, `
明日=내일/は=~은/晴れる=맑다/と思います=~라고 생각합니다|내일은 맑을 것 같아요
これ=이것/は=~은/いい=좋다/と思います=~라고 생각합니다|이게 좋다고 생각해요`),
    G('～てもいいです・～てはいけません', '<p><b>て형 + もいいです</b> = ~해도 됩니다. <b>て형 + はいけません</b> = ~하면 안 됩니다.</p>', `
入ります → ~해도 됩니다|入ってもいいです|入りてもいいです;入るもいいです;入ってはいいです|들어가도 됩니다
写真を撮ります → ~하면 안 됩니다|写真を撮ってはいけません|写真を撮りてはいけません;写真を撮ってもいけません;写真を撮るはいけません|사진을 찍으면 안 됩니다
窓を開けます → ~해도 됩니까?|窓を開けてもいいですか|窓を開けりてもいいですか;窓を開けるもいいですか;窓を開けてはいいですか|창문을 열어도 됩니까?
ここで食べます → ~하면 안 됩니다|ここで食べてはいけません|ここで食べりてはいけません;ここで食べるはいけません;ここで食べてもいけません|여기서 먹으면 안 됩니다
これを使います → ~해도 됩니다|これを使ってもいいです|これを使いてもいいです;これを使ってはいいです;これを使うもいいです|이것을 써도 됩니다
たばこを吸います → ~하면 안 됩니다|たばこを吸ってはいけません|たばこを吸いてはいけません;たばこを吸うはいけません;たばこを吸ってもいけません|담배를 피우면 안 됩니다`, `
ここ=여기/に=~에/座っても いいですか=앉아도 됩니까|여기 앉아도 돼요?
ここ=여기/で=~에서/走っては いけません=뛰면 안 됩니다|여기서 뛰면 안 돼요`),
    G('～なければなりません (해야 합니다)', '<p><b>ない형에서 い를 빼고 ければなりません</b> = ~해야 합니다.</p><p>行かない → 行かなければなりません. 편하게는 <b>～なきゃ</b>.</p>', `
行きます → ~해야 합니다|行かなければなりません|行きなければなりません;行くなければなりません;行かないければなりません|가야 합니다
薬を飲みます → ~해야 합니다|薬を飲まなければなりません|薬を飲みなければなりません;薬を飲むなければなりません;薬を飲まないなりません|약을 먹어야 합니다
早く起きます → ~해야 합니다|早く起きなければなりません|早く起きらなければなりません;早く起くなければなりません;早く起きないければなりません|일찍 일어나야 합니다
宿題をします → ~해야 합니다|宿題をしなければなりません|宿題をさなければなりません;宿題をするなければなりません;宿題をしないければなりません|숙제를 해야 합니다
病院へ来ます → ~해야 합니다|病院へ来なければなりません|病院へ来らなければなりません;病院へ来るなければなりません;病院へ来ないければなりません|병원에 와야 합니다
お金を払います → ~해야 합니다|お金を払わなければなりません|お金を払あなければなりません;お金を払いなければなりません;お金を払うなければなりません|돈을 내야 합니다`, `
もう=이제/帰らなければ なりません=돌아가야 합니다|이제 돌아가야 해요
明日=내일/は=~은/早く=일찍/起きなければ なりません=일어나야 합니다|내일은 일찍 일어나야 해요`),
    G('～前に・～た後で', '<p><b>사전형 + 前に</b> = ~하기 전에. <b>た형 + 後で</b> = ~한 후에. 명사는 <b>の前に / の後で</b>.</p>', `
寝ます → ~하기 전에|寝る前に|寝た前に;寝ます前に;寝て前に|자기 전에
食べます → ~한 후에|食べた後で|食べる後で;食べて後で;食べます後で|먹은 후에
食事 → ~ 전에|食事の前に|食事前にの;食事な前に;食事を前に|식사 전에
仕事 → ~ 후에|仕事の後で|仕事な後で;仕事を後で;仕事た後で|일 끝난 후에
出かけます → ~하기 전에|出かける前に|出かけた前に;出かけて前に;出かけます前に|외출하기 전에
宿題をします → ~한 후에|宿題をした後で|宿題をする後で;宿題をして後で;宿題をします後で|숙제를 한 후에`, `
寝る=자다/前に=~하기 전에/歯=이/を=~을/みがきます=닦습니다|자기 전에 이를 닦아요
ご飯=밥/を=~을/食べた=먹었다/後で=~한 후에/散歩します=산책합니다|밥 먹은 후에 산책해요`),
    G('～ながら (~하면서)', '<p><b>ます형에서 ます를 빼고 ながら</b> = ~하면서. 뒤에 오는 동작이 중심이에요.</p>', `
音楽を聞きます + 勉強します → ~하면서|音楽を聞きながら勉強します|音楽を聞くながら勉強します;音楽を聞いてながら勉強します;音楽を聞きますながら勉強します|음악을 들으면서 공부합니다
歩きます + 話します → ~하면서|歩きながら話します|歩くながら話します;歩いてながら話します;歩かながら話します|걸으면서 이야기합니다
テレビを見ます + ご飯を食べます → ~하면서|テレビを見ながらご飯を食べます|テレビを見るながらご飯を食べます;テレビを見てながらご飯を食べます;テレビを見ますながらご飯を食べます|텔레비전을 보면서 밥을 먹습니다
歌います + 料理します → ~하면서|歌いながら料理します|歌うながら料理します;歌ってながら料理します;歌わながら料理します|노래하면서 요리합니다
コーヒーを飲みます + 新聞を読みます → ~하면서|コーヒーを飲みながら新聞を読みます|コーヒーを飲むながら新聞を読みます;コーヒーを飲んでながら新聞を読みます;コーヒーを飲まながら新聞を読みます|커피를 마시면서 신문을 읽습니다
働きます + 学校に通います → ~하면서|働きながら学校に通います|働くながら学校に通います;働いてながら学校に通います;働かながら学校に通います|일하면서 학교에 다닙니다`, `
音楽=음악/を=~을/聞きながら=들으면서/走ります=달립니다|음악을 들으면서 달려요
スマホ=휴대폰/を=~을/見ながら=보면서/歩かないで=걷지 말고|휴대폰 보면서 걷지 마세요`),
    G('비교 ～より・～のほうが', '<p><b>A は B より ~</b> = A는 B보다 ~. <b>A と B と どちらが ~か</b> = 어느 쪽이 ~? 대답은 <b>A のほうが ~</b>.</p>', `
電車 / バス → 電車가 더 빠르다|電車はバスより速いです|電車はバスのほう速いです;電車よりバスは速いです;電車はバスから速いです|전철이 버스보다 빠릅니다
夏 / 冬 → 어느 쪽이 좋아요?|夏と冬とどちらが好きですか|夏と冬となにが好きですか;夏より冬とどちらが好きですか;夏と冬はどちら好きですか|여름과 겨울 중 어느 쪽을 좋아합니까?
夏 → ~ 쪽이 좋아요|夏のほうが好きです|夏よりが好きです;夏ほうが好きです;夏のほうを好きです|여름 쪽을 좋아합니다
兄 / わたし → 형이 더 크다|兄はわたしより背が高いです|兄はわたしのほう背が高いです;兄よりわたしは背が高いです;兄はわたしまで背が高いです|형은 나보다 키가 큽니다
この部屋 / あの部屋 → 이 방이 더 넓다|この部屋はあの部屋より広いです|この部屋よりあの部屋は広いです;この部屋はあの部屋ほう広いです;この部屋はあの部屋から広いです|이 방이 저 방보다 넓습니다
コーヒー → ~ 쪽이 좋아요|コーヒーのほうがいいです|コーヒーよりがいいです;コーヒーほうがいいです;コーヒーのほうをいいです|커피 쪽이 좋아요`, `
今日=오늘/は=~은/昨日=어제/より=~보다/暑い=덥다/です=~입니다|오늘은 어제보다 더워요
わたしは=나는/犬=개/の ほうが=~쪽이/好きです=좋아합니다|저는 개 쪽을 더 좋아해요`),
    G('가능형 (할 수 있다)', '<table><tr><th>그룹</th><th>사전형</th><th>가능형</th></tr><tr><td>1그룹 (う단 → え단 + る)</td><td>書く</td><td>書ける</td></tr><tr><td>2그룹 (る → られる)</td><td>食べる</td><td>食べられる</td></tr><tr><td>3그룹</td><td>する / 来る</td><td>できる / 来られる</td></tr></table>', `
書く → 가능형|書ける|書かれる;書きる;書くれる|쓸 수 있다
食べる → 가능형|食べられる|食べれる;食べける;食べさせる|먹을 수 있다
話す → 가능형|話せる|話される;話しる;話すれる|말할 수 있다
する → 가능형|できる|しれる;される;すれる|할 수 있다
来る → 가능형|来られる|来れるる;来させる;来ける|올 수 있다
泳ぐ → 가능형|泳げる|泳がれる;泳ぎる;泳ぐれる|헤엄칠 수 있다`, `
漢字=한자/が=~을/読めます=읽을 수 있습니다|한자를 읽을 수 있어요
明日=내일/は=~은/来られません=올 수 없습니다|내일은 못 와요`),
    G('의지형 ～(よ)う (~하자·~하려고)', '<p>1그룹: う단 → お단 + う (行く → 行こう). 2그룹: る → よう (食べる → 食べよう). する → しよう, 来る → 来よう.</p><p><b>의지형 + と思います</b> = ~하려고 합니다.</p>', `
行く → 의지형|行こう|行きよう;行くよう;行かう|가자
食べる → 의지형|食べよう|食べろう;食べこう;食べるよう|먹자
する → 의지형|しよう|すよう;さよう;するう|하자
来る → 의지형|来よう|来ろう;来るよう;来こう|오자
帰る → ~하려고 합니다|帰ろうと思います|帰りようと思います;帰るようと思います;帰らうと思います|돌아가려고 합니다
買う → ~하려고 합니다|買おうと思います|買いようと思います;買うようと思います;買わうと思います|사려고 합니다`, `
いっしょに=같이/帰ろう=돌아가자|같이 집에 가자
来年=내년/日本=일본/へ=~으로/行こうと 思います=가려고 합니다|내년에 일본에 가려고 해요`),
    G('～たり～たりします (~하기도 하고)', '<p><b>た형 + り, た형 + り + します</b> = ~하기도 하고 ~하기도 합니다. 여러 일 중 몇 가지를 예로 들어요.</p>', `
読みます / 書きます → ~하기도 하고|読んだり書いたりします|読みたり書きたりします;読んで書いてします;読むたり書くたりします|읽기도 하고 쓰기도 합니다
歌います / 踊ります → ~하기도 하고|歌ったり踊ったりします|歌いたり踊りたりします;歌うたり踊るたりします;歌って踊ってします|노래하기도 하고 춤추기도 합니다
見ます / 買います → ~하기도 하고|見たり買ったりします|見りたり買いたりします;見るたり買うたりします;見て買ってします|구경하기도 하고 사기도 합니다
掃除します / 洗濯します → ~하기도 하고|掃除したり洗濯したりします|掃除しりたり洗濯しりたりします;掃除するたり洗濯するたりします;掃除して洗濯してします|청소하기도 하고 빨래하기도 합니다
泳ぎます / 寝ます → ~하기도 하고|泳いだり寝たりします|泳ぎたり寝りたりします;泳ぐたり寝るたりします;泳いで寝てします|헤엄치기도 하고 자기도 합니다
遊びます / 休みます → ~하기도 하고|遊んだり休んだりします|遊びたり休みたりします;遊ぶたり休むたりします;遊んで休んでします|놀기도 하고 쉬기도 합니다`, `
休みの日=쉬는 날/は=~은/本を 読んだり=책을 읽기도 하고/寝たり します=자기도 합니다|쉬는 날에는 책을 읽거나 자요
公園=공원/で=~에서/走ったり=달리기도 하고/遊んだり します=놀기도 합니다|공원에서 뛰기도 하고 놀기도 해요`),
    G('～とき (~할 때)', '<p><b>보통형 + とき</b> = ~할 때. 명사는 <b>の</b>, な형용사는 <b>な</b>를 붙여요: 子どもの時, ひまな時.</p>', `
子ども → ~일 때|子どものとき|子どもなとき;子どもだとき;子どもとき|어렸을 때
ひまです → ~할 때|ひまなとき|ひまのとき;ひまだとき;ひまですとき|한가할 때
寒いです → ~할 때|寒いとき|寒いなとき;寒いのとき;寒いですとき|추울 때
寝ます → ~할 때|寝るとき|寝ますとき;寝てとき;寝のとき|잘 때
日本へ行きました → ~했을 때|日本へ行ったとき|日本へ行きましたとき;日本へ行くのとき;日本へ行ってとき|일본에 갔을 때
休み → ~일 때|休みのとき|休みなとき;休みだとき;休むのとき|쉬는 날일 때`, `
子どもの とき=어렸을 때/よく=자주/海=바다/へ=~으로/行きました=갔습니다|어렸을 때 자주 바다에 갔어요
ひまな とき=한가할 때/何を=무엇을/しますか=합니까|한가할 때 뭐 해요?`),
    G('조건 ～たら (~하면)', '<p><b>た형 + ら</b> = ~하면, ~하고 나서. 명사·な형용사는 <b>だったら</b>.</p>', `
雨が降ります → ~하면|雨が降ったら|雨が降るたら;雨が降りたら;雨が降ってら|비가 오면
駅に着きます → ~하면|駅に着いたら|駅に着きたら;駅に着くたら;駅に着けたら|역에 도착하면
安いです → ~하면|安かったら|安いたら;安いだったら;安くたら|싸면
ひまです → ~하면|ひまだったら|ひまたら;ひまなったら;ひまかったら|한가하면
お金があります → ~하면|お金があったら|お金がありたら;お金があるたら;お金があてたら|돈이 있으면
終わります → ~하면|終わったら|終わりたら;終わるたら;終わてたら|끝나면`, `
駅=역/に=~에/着いたら=도착하면/電話して ください=전화해 주세요|역에 도착하면 전화해 주세요
雨=비/が=~이/降ったら=내리면/行きません=가지 않습니다|비 오면 안 갈 거예요`),
    G('조건 ～ば (~하면)', '<p>1그룹: う단 → え단 + ば (行く → 行けば). 2그룹: る → れば (見る → 見れば). い형용사: い → <b>ければ</b> (安い → 安ければ). する → すれば, 来る → 来れば.</p>', `
行く → ~하면|行けば|行かば;行きば;行くれば|가면
見る → ~하면|見れば|見ば;見らば;見けば|보면
安い → ~하면|安ければ|安いれば;安くば;安いば|싸면
する → ~하면|すれば|しれば;さば;するば|하면
来る → ~하면|来れば|来るば;来らば;来いば|오면
読む → ~하면|読めば|読まば;読みば;読むれば|읽으면`, `
急げば=서두르면/間に合います=제시간에 갑니다|서두르면 늦지 않아요
練習すれば=연습하면/上手に なります=잘하게 됩니다|연습하면 잘하게 돼요`),
    G('수동 ～られる (~당하다)', '<p>1그룹: う단 → あ단 + れる (書く → 書かれる). 2그룹: る → られる (見る → 見られる). する → される, 来る → 来られる.</p><p><b>A は B に + 수동</b> = A는 B에게 ~당하다.</p>', `
しかる → 수동형|しかられる|しかりれる;しかれる;しかるられる|혼나다
ほめる → 수동형|ほめられる|ほめれる;ほめかれる;ほめさせる|칭찬받다
かむ → 수동형|かまれる|かみれる;かめる;かむられる|물리다
する → 수동형|される|しられる;すられる;させる|당하다 (하게 되다)
先生が わたしを しかりました → 수동문|わたしは先生にしかられました|わたしは先生がしかられました;わたしを先生にしかられました;わたしは先生にしかりました|저는 선생님께 혼났습니다
犬が 弟を かみました → 수동문|弟は犬にかまれました|弟は犬がかまれました;弟を犬にかまれました;弟は犬にかみました|남동생은 개에게 물렸습니다`, `
母=엄마/に=~에게/しかられました=혼났습니다|엄마한테 혼났어요
先生=선생님/に=~에게/ほめられました=칭찬받았습니다|선생님께 칭찬받았어요`),
    G('주고받기 あげる・もらう・くれる', '<table><tr><td><b>あげる</b></td><td>내가(우리가) 남에게 주다</td></tr><tr><td><b>もらう</b></td><td>받다 (A は B に もらう)</td></tr><tr><td><b>くれる</b></td><td>남이 나(우리)에게 주다</td></tr></table>', `
わたし → 友だち (花) : 주다|わたしは友だちに花をあげました|わたしは友だちに花をくれました;わたしは友だちに花をもらいました;わたしは友だちが花をあげました|저는 친구에게 꽃을 주었습니다
友だち → わたし (本) : 주다|友だちはわたしに本をくれました|友だちはわたしに本をあげました;友だちはわたしに本をもらいました;友だちをわたしに本をくれました|친구가 저에게 책을 주었습니다
わたし ← 母 (時計) : 받다|わたしは母に時計をもらいました|わたしは母に時計をくれました;わたしは母に時計をあげました;わたしを母に時計をもらいました|저는 엄마에게 시계를 받았습니다
兄 → 妹 (ケーキ) : 주다|兄は妹にケーキをあげました|兄は妹にケーキをくれました;兄は妹にケーキをもらいました;兄を妹にケーキをあげました|형은 여동생에게 케이크를 주었습니다
先生 → わたし (手紙) : 주다|先生はわたしに手紙をくれました|先生はわたしに手紙をあげました;先生はわたしに手紙をもらいました;先生をわたしに手紙をくれました|선생님이 저에게 편지를 주셨습니다
わたし ← 父 (お金) : 받다|わたしは父にお金をもらいました|わたしは父にお金をくれました;わたしは父にお金をあげました;わたしを父にお金をもらいました|저는 아빠에게 돈을 받았습니다`, `
友だち=친구/に=~에게/プレゼント=선물/を=~을/もらいました=받았습니다|친구한테 선물을 받았어요
姉=누나·언니/が=~이/ケーキ=케이크/を=~을/くれました=주었습니다|언니가 케이크를 줬어요`),
    G('～そうです (~해 보입니다)', '<p>눈으로 보고 짐작할 때: <b>ます형 / 형용사 어간 + そうです</b>.</p><p>おいしい → おいし<b>そう</b>, 元気 → 元気<b>そう</b>, 降ります → 降り<b>そう</b>. 예외: いい → <b>よさそう</b>.</p>', `
おいしい → ~해 보입니다|おいしそうです|おいしいそうです;おいしくそうです;おいしさそうです|맛있어 보입니다
元気 → ~해 보입니다|元気そうです|元気なそうです;元気だそうです;元気のそうです|건강해 보입니다
雨が降ります → ~할 것 같습니다|雨が降りそうです|雨が降るそうです;雨が降ってそうです;雨が降らそうです|비가 올 것 같습니다
いい → ~해 보입니다|よさそうです|いいそうです;いそうです;よいそうです|좋아 보입니다
高い → ~해 보입니다|高そうです|高いそうです;高くそうです;高さそうです|비싸 보입니다
ひま → ~해 보입니다|ひまそうです|ひまなそうです;ひまだそうです;ひまのそうです|한가해 보입니다`, `
この=이/ケーキ=케이크/おいしそう=맛있어 보이는/ですね=~네요|이 케이크 맛있어 보이네요
今にも=당장이라도/雨=비/が=~이/降りそうです=올 것 같습니다|당장이라도 비가 올 것 같아요`),
    G('～かもしれません (~일지도 모릅니다)', '<p><b>보통형 + かもしれません</b> = ~일지도 모릅니다. 명사·な형용사는 だ 없이 바로 붙여요: 雨<b>かもしれません</b>.</p>', `
明日は雨です → ~일지도 모릅니다|明日は雨かもしれません|明日は雨だかもしれません;明日は雨ですかもしれません;明日は雨のかもしれません|내일은 비가 올지도 모릅니다
彼は来ません → ~일지도 모릅니다|彼は来ないかもしれません|彼は来ませんかもしれません;彼は来ないだかもしれません;彼は来なくかもしれません|그는 안 올지도 모릅니다
この店は高いです → ~일지도 모릅니다|この店は高いかもしれません|この店は高いだかもしれません;この店は高いですかもしれません;この店は高くかもしれません|이 가게는 비쌀지도 모릅니다
もう寝ました → ~일지도 모릅니다|もう寝たかもしれません|もう寝ましたかもしれません;もう寝るだかもしれません;もう寝てかもしれません|벌써 잤을지도 모릅니다
道が込んでいます → ~일지도 모릅니다|道が込んでいるかもしれません|道が込んでいますかもしれません;道が込んでいるだかもしれません;道が込みかもしれません|길이 막힐지도 모릅니다
それは本当です → ~일지도 모릅니다|それは本当かもしれません|それは本当だかもしれません;それは本当ですかもしれません;それは本当なかもしれません|그건 사실일지도 모릅니다`, `
午後=오후/は=~은/雨=비/かも しれません=~일지도 모릅니다|오후에는 비가 올지도 몰라요
少し=조금/遅れる=늦다/かも しれません=~일지도 모릅니다|조금 늦을지도 몰라요`)
  ] });

  window.LANGS.zh.units.push({ title: '문법 · 이어 가는 문장', level: 'GR', stages: [
    G('正在…呢 (~하고 있다)', '<p><b>正在 / 在 + 동사 (+ 呢)</b> = 지금 ~하고 있다. 부정은 <b>没(在)</b>.</p>', `
我 ( ) 吃饭 → ~하고 있다|我正在吃饭|我正吃饭在;我了吃饭;我在吃饭了|나는 밥을 먹고 있다
他 ( ) 看书呢 → ~하고 있다|他在看书呢|他是看书呢;他有看书呢;他看在书呢|그는 책을 보고 있다
妈妈 ( ) 做饭 → ~하고 있다|妈妈正在做饭|妈妈正是做饭;妈妈做饭在;妈妈有在做饭|엄마는 밥을 하고 계신다
我 ( ) 睡觉 → 자고 있지 않다|我没在睡觉|我不在睡觉了;我没是睡觉;我在不睡觉|나는 자고 있지 않다
他们 ( ) 开会 → ~하고 있다|他们正在开会|他们正开会在;他们是在开会;他们开在会|그들은 회의를 하고 있다
你 ( ) 做什么呢? → ~하고 있니?|你在做什么呢|你是做什么呢;你有做什么呢;你做在什么呢|너 뭐 하고 있어?`, `
我=wǒ 나/正在=zhèngzài 지금 ~하고 있다/吃饭=chīfàn 밥을 먹다|저 지금 밥 먹고 있어요
你=nǐ 너/在=zài ~하고 있다/做=zuò 하다/什么=shénme 무엇/呢=ne ~니|뭐 하고 있어요?`),
    G('着 (~한 채로·~해 있다)', '<p><b>동사 + 着</b> = ~한 상태로 있다. 문이 열려 있다 = 门开<b>着</b>.</p><p>두 동작이 함께: 坐<b>着</b>看书 (앉아서 책을 보다).</p>', `
门 ( ) 开 → ~해 있다|门开着|门着开;门开了着;门在开着了|문이 열려 있다
他 ( ) 坐 + 看书 → ~한 채로|他坐着看书|他着坐看书;他坐看着书;他坐了看书着|그는 앉아서 책을 본다
灯 ( ) 亮 → ~해 있다|灯亮着|灯着亮;灯亮过;灯在亮着了|불이 켜져 있다
她 ( ) 笑 + 说 → ~하면서|她笑着说|她着笑说;她笑说着;她笑了说着|그녀는 웃으면서 말했다
墙上 ( ) 挂 + 一张画 → ~해 있다|墙上挂着一张画|墙上着挂一张画;墙上挂一张画着;墙上挂过着一张画|벽에 그림이 하나 걸려 있다
他 ( ) 穿 + 红衣服 → ~하고 있다|他穿着红衣服|他着穿红衣服;他穿红衣服着;他穿了着红衣服|그는 빨간 옷을 입고 있다`, `
门=mén 문/开着=kāizhe 열려 있다|문이 열려 있어요
他=tā 그/站着=zhànzhe 서서/听=tīng 듣다/音乐=yīnyuè 음악|그는 서서 음악을 들어요`),
    G('得 (정도·상태 보어)', '<p><b>동사 + 得 + 형용사</b> = ~하는 정도가 ~하다. 跑<b>得</b>很快 (빨리 달린다).</p><p>목적어가 있으면 동사를 한 번 더: 说汉语说<b>得</b>很好.</p>', `
他 ( ) 跑 + 很快 → 정도 보어|他跑得很快|他跑的很快;他很快跑得;他跑地很快|그는 아주 빨리 달린다
她 ( ) 唱 + 很好听 → 정도 보어|她唱得很好听|她唱的很好听;她很好听唱得;她得唱很好听|그녀는 노래를 아주 잘 부른다
你 ( ) 说汉语 + 很好 → 정도 보어|你说汉语说得很好|你说汉语得很好;你说得汉语很好;你说汉语的很好|너는 중국어를 아주 잘한다
我 ( ) 睡 + 不好 → 정도 보어|我睡得不好|我不睡得好;我睡的不好;我得睡不好|나는 잠을 잘 못 잤다
他 ( ) 写字 + 很漂亮 → 정도 보어|他写字写得很漂亮|他写字得很漂亮;他写得字很漂亮;他写字的很漂亮|그는 글씨를 아주 예쁘게 쓴다
我们 ( ) 玩 + 很开心 → 정도 보어|我们玩得很开心|我们玩的很开心;我们很开心玩得;我们玩地很开心|우리는 아주 즐겁게 놀았다`, `
你=nǐ 너/汉语=Hànyǔ 중국어/说得=shuō de 말하는 게/很好=hěn hǎo 아주 좋다|중국어를 정말 잘하시네요
他=tā 그/跑得=pǎo de 달리는 게/很快=hěn kuài 아주 빠르다|그는 정말 빨리 달려요`),
    G('결과보어 完·到·懂·好', '<p>동사 뒤에 결과를 붙여요. <b>完</b> = 다 ~하다, <b>到</b> = ~해 내다 (찾다·보다), <b>懂</b> = 알아듣다, <b>好</b> = 잘 끝내다.</p><p>부정은 <b>没</b>: 没听懂.</p>', `
作业 ( ) 做 + 完 → 다 하다|我做完作业了|我做作业完了;我完做作业了;我做了完作业|나는 숙제를 다 했다
钥匙 ( ) 找 + 到 → 찾아내다|我找到钥匙了|我找钥匙到了;我到找钥匙了;我找了到钥匙|나는 열쇠를 찾았다
你说的话 → 알아듣지 못했다|我没听懂|我不听懂了;我听没懂;我没懂听|나는 못 알아들었다
饭 ( ) 吃 + 完 → 다 먹었다|我吃完饭了|我吃饭完了;我完吃饭了;我吃了完饭|나는 밥을 다 먹었다
准备 + 好 → 준비가 다 되었다|我准备好了|我好准备了;我准备了好;我准备得好了|나는 준비가 다 됐다
老师的话 → 알아들었다|我听懂了老师的话|我听老师的话懂了;我懂听了老师的话;我听了懂老师的话|나는 선생님 말씀을 알아들었다`, `
你=nǐ 너/听懂了=tīngdǒng le 알아들었다/吗=ma ~니|알아들었어요?
我=wǒ 나/找到=zhǎodào 찾아냈다/了=le ~했다|찾았어요`),
    G('방향보어 来·去', '<p><b>동사 + 来</b> = 말하는 사람 쪽으로, <b>동사 + 去</b> = 멀어지는 쪽으로. 장소는 가운데: 回<b>家</b>去.</p>', `
上 + (나에게로) → 올라와|上来|来上;上去来;上了来|올라와
进 + (저쪽으로) → 들어가|进去|去进;进来去;进了去|들어가
他 ( ) 回 + 家 + (저쪽으로) → 집에 돌아갔다|他回家去了|他回去家了;他去回家了;他回家来去了|그는 집으로 돌아갔다
你 ( ) 下 + (나에게로) → 내려와|你下来吧|你来下吧;你下去来吧;你下了来吧|내려와
拿 + (나에게로) → 가져와|拿来|来拿;拿去来;拿了来|가져와
出 + (저쪽으로) → 나가|出去|去出;出来去;出了去|나가`, `
快=kuài 빨리/进来=jìnlai 들어와/吧=ba ~해|어서 들어와요
他=tā 그/出去=chūqu 나갔다/了=le ~했다|그는 나갔어요`),
    G('因为…所以… (~때문에 그래서)', '<p><b>因为 + 이유, 所以 + 결과</b> = ~때문에 그래서 ~하다. 둘 중 하나만 써도 돼요.</p>', `
下雨 / 不去了 → 이유와 결과|因为下雨，所以不去了|所以下雨，因为不去了;因为下雨，但是不去了;虽然下雨，所以不去了|비가 와서 안 가기로 했다
他病了 / 没来 → 이유와 결과|因为他病了，所以没来|所以他病了，因为没来;因为他病了，但是没来;如果他病了，所以没来|그가 아파서 오지 않았다
太累了 / 想休息 → 이유와 결과|因为太累了，所以想休息|所以太累了，因为想休息;因为太累了，可是想休息;虽然太累了，所以想休息|너무 피곤해서 쉬고 싶다
没有钱 / 不买了 → 이유와 결과|因为没有钱，所以不买了|所以没有钱，因为不买了;因为没有钱，但是不买了;如果没有钱，所以不买了|돈이 없어서 안 사기로 했다
天气很好 / 去公园 → 이유와 결과|因为天气很好，所以去公园|所以天气很好，因为去公园;因为天气很好，但是去公园;虽然天气很好，所以去公园|날씨가 좋아서 공원에 간다
你为什么不来? → 이유 대답|因为我很忙|所以我很忙;但是我很忙;如果我很忙|왜냐하면 나는 바빠서`, `
因为=yīnwèi ~때문에/下雨=xiàyǔ 비가 오다/所以=suǒyǐ 그래서/不去了=bú qù le 안 가기로 했다|비가 와서 안 가기로 했어요
你=nǐ 너/为什么=wèishénme 왜/不=bù 안/来=lái 오다|왜 안 와요?`),
    G('虽然…但是… (~지만)', '<p><b>虽然 A，但是(可是) B</b> = 비록 A이지만 B이다.</p>', `
很贵 / 很好吃 → ~지만|虽然很贵，但是很好吃|但是很贵，虽然很好吃;虽然很贵，所以很好吃;因为很贵，但是很好吃|비싸지만 맛있다
汉语很难 / 很有意思 → ~지만|虽然汉语很难，但是很有意思|但是汉语很难，虽然很有意思;虽然汉语很难，所以很有意思;如果汉语很难，但是很有意思|중국어는 어렵지만 재미있다
他很累 / 还在工作 → ~지만|虽然他很累，但是还在工作|但是他很累，虽然还在工作;虽然他很累，所以还在工作;因为他很累，但是还在工作|그는 피곤하지만 아직 일하고 있다
下雨了 / 我们去吧 → ~지만|虽然下雨了，但是我们去吧|但是下雨了，虽然我们去吧;虽然下雨了，所以我们去吧;因为下雨了，但是我们去吧|비가 오지만 우리 가자
房子很小 / 很干净 → ~지만|虽然房子很小，但是很干净|但是房子很小，虽然很干净;虽然房子很小，所以很干净;如果房子很小，但是很干净|집은 작지만 깨끗하다
我想去 / 没有时间 → ~지만|虽然我想去，可是没有时间|可是我想去，虽然没有时间;虽然我想去，所以没有时间;因为我想去，可是没有时间|가고 싶지만 시간이 없다`, `
虽然=suīrán 비록/很贵=hěn guì 비싸다/但是=dànshì 하지만/很好吃=hěn hǎochī 맛있다|비싸지만 맛있어요
汉语=Hànyǔ 중국어/虽然=suīrán 비록/难=nán 어렵다/可是=kěshì 하지만/有意思=yǒu yìsi 재미있다|중국어는 어렵지만 재미있어요`),
    G('如果…就… (만약 ~하면)', '<p><b>如果 A，就 B</b> = 만약 A하면 B한다. 就는 주어 뒤에 와요.</p>', `
明天下雨 / 我不去 → 만약 ~하면|如果明天下雨，我就不去|就明天下雨，我如果不去;如果明天下雨，就我不去;因为明天下雨，我就不去|내일 비가 오면 나는 안 간다
你有时间 / 来我家 → 만약 ~하면|如果你有时间，就来我家|就你有时间，如果来我家;如果你有时间，所以来我家;虽然你有时间，就来我家|시간 있으면 우리 집에 와
太贵 / 我们不买 → 만약 ~하면|如果太贵，我们就不买|如果太贵，就我们不买;就太贵，我们如果不买;因为太贵，我们就不买|너무 비싸면 우리는 안 산다
你累了 / 休息吧 → 만약 ~하면|如果你累了，就休息吧|就你累了，如果休息吧;如果你累了，所以休息吧;虽然你累了，就休息吧|피곤하면 쉬어
不懂 / 问老师 → 만약 ~하면|如果不懂，就问老师|就不懂，如果问老师;如果不懂，但是问老师;因为不懂，就问老师|모르면 선생님께 물어봐
天气好 / 我们去爬山 → 만약 ~하면|如果天气好，我们就去爬山|如果天气好，就我们去爬山;就天气好，我们如果去爬山;虽然天气好，我们就去爬山|날씨가 좋으면 우리는 등산 간다`, `
如果=rúguǒ 만약/你=nǐ 너/累了=lèi le 피곤하다/就=jiù 그러면/休息吧=xiūxi ba 쉬어|피곤하면 쉬어요
如果=rúguǒ 만약/有=yǒu 있다/时间=shíjiān 시간/就=jiù 그러면/来吧=lái ba 와|시간 있으면 와요`),
    G('一…就… (~하자마자)', '<p><b>一 A 就 B</b> = A하자마자 B한다, A하기만 하면 B한다.</p>', `
到家 / 睡觉 → ~하자마자|我一到家就睡觉|我就到家一睡觉;我一到家才睡觉;一我到家就睡觉|나는 집에 오자마자 잔다
下课 / 回家 → ~하자마자|他一下课就回家|他就下课一回家;他一下课才回家;一他下课就回家|그는 수업이 끝나자마자 집에 간다
看 / 懂了 → ~하자마자|我一看就懂了|我就看一懂了;我一看才懂了;一我看就懂了|나는 보자마자 알았다
喝酒 / 脸红 → ~하기만 하면|他一喝酒就脸红|他就喝酒一脸红;他一喝酒才脸红;一他喝酒就脸红|그는 술만 마시면 얼굴이 빨개진다
天黑 / 开灯 → ~하자마자|天一黑就开灯|天就黑一开灯;一天黑就开灯了才;天一黑才开灯|날이 어두워지자마자 불을 켠다
听 / 笑了 → ~하자마자|她一听就笑了|她就听一笑了;她一听才笑了;一她听就笑了|그녀는 듣자마자 웃었다`, `
我=wǒ 나/一=yī ~하자마자/到家=dào jiā 집에 도착하다/就=jiù 바로/睡觉=shuìjiào 자다|저는 집에 오자마자 자요
这个=zhège 이것/一=yī ~하자마자/看=kàn 보다/就=jiù 바로/懂=dǒng 알다|이건 보면 바로 알아요`),
    G('越来越 (점점 ~해지다)', '<p><b>越来越 + 형용사</b> = 점점 더 ~해진다. 끝에 了를 자주 붙여요.</p><p><b>越 A 越 B</b> = A할수록 B하다.</p>', `
天气 ( ) 冷 → 점점|天气越来越冷了|天气越冷越来了;天气越来冷越了;天气越越来冷了|날씨가 점점 추워진다
他的汉语 ( ) 好 → 점점|他的汉语越来越好了|他的汉语越好越来了;他的汉语越来好越了;他的汉语来越来好了|그의 중국어가 점점 좋아진다
孩子 ( ) 高 → 점점|孩子越来越高了|孩子越高越来了;孩子来越来高了;孩子越来高越了|아이가 점점 커진다
人 ( ) 多 → 점점|人越来越多了|人越多越来了;人来越来多了;人越来多越了|사람이 점점 많아진다
吃 / 想吃 → ~할수록|越吃越想吃|越来越吃想吃;吃越想越吃;越吃想越吃|먹을수록 더 먹고 싶다
学 / 有意思 → ~할수록|越学越有意思|越来越学有意思;学越有意思越;越学有越意思|배울수록 재미있다`, `
天气=tiānqì 날씨/越来越=yuèláiyuè 점점/冷了=lěng le 추워졌다|날씨가 점점 추워져요
你=nǐ 너/越来越=yuèláiyuè 점점/漂亮了=piàoliang le 예뻐졌다|점점 예뻐지네요`),
    G('还是·或者 (아니면·또는)', '<p>물을 때 "A 아니면 B?" 는 <b>还是</b>. 평서문의 "A 또는 B" 는 <b>或者</b>.</p>', `
你喝茶 ( ) 咖啡? → 아니면 (질문)|你喝茶还是咖啡|你喝茶或者咖啡吗还是;你喝茶和咖啡还是;你喝茶或是咖啡呢吗|차 마실래, 아니면 커피?
你去 ( ) 我去? → 아니면 (질문)|你去还是我去|你去或者我去还是;你去和我去;你去还是我去吗|네가 갈래, 아니면 내가 갈까?
我们坐公交车 ( ) 打车 → 또는 (평서문)|我们坐公交车或者打车|我们坐公交车还是打车吗;我们坐公交车和打车还是;我们坐公交车还是打车呢|우리는 버스를 타거나 택시를 탄다
周六 ( ) 周日都可以 → 또는 (평서문)|周六或者周日都可以|周六还是周日都可以吗;周六还是周日都可以呢;周六和还是周日都可以|토요일이나 일요일 다 된다
这是你的 ( ) 他的? → 아니면 (질문)|这是你的还是他的|这是你的或者他的吗;这是你的和他的;这是你的还是他的吗|이거 네 거야, 아니면 그의 거야?
我喝水 ( ) 果汁 → 또는 (평서문)|我喝水或者果汁|我喝水还是果汁吗;我喝水还是果汁呢;我喝水和还是果汁|나는 물이나 주스를 마신다`, `
你=nǐ 너/喝=hē 마시다/茶=chá 차/还是=háishi 아니면/咖啡=kāfēi 커피|차 마실래요, 커피 마실래요?
星期六=xīngqīliù 토요일/或者=huòzhě 또는/星期天=xīngqītiān 일요일/都=dōu 모두/可以=kěyǐ 괜찮다|토요일이나 일요일 다 괜찮아요`),
    G('要…了 (곧 ~하려 하다)', '<p><b>要 / 快要 / 就要 + 동사 + 了</b> = 곧 ~하려 한다. 시간 말이 있으면 <b>就要</b>를 써요.</p>', `
下雨 → 곧 ~하려 하다|要下雨了|下雨要了;了要下雨;要了下雨|곧 비가 오려 한다
火车 ( ) 开 → 곧|火车快要开了|火车开快要了;火车快开要了;火车了快要开|기차가 곧 출발한다
我 ( ) 毕业 → 곧|我快要毕业了|我毕业快要了;我快毕业要了;我了快要毕业|나는 곧 졸업한다
电影 ( ) 开始 → 곧|电影要开始了|电影开始要了;电影了要开始;电影要了开始|영화가 곧 시작한다
明天他 ( ) 回国 → 곧 (시간 말 있음)|明天他就要回国了|明天他快要回国了;明天他回国就要了;明天他要了回国|내일 그는 곧 귀국한다
新年 ( ) 到 → 곧|新年快要到了|新年到快要了;新年快到要了;新年了快要到|곧 새해가 온다`, `
快要=kuàiyào 곧/下雨了=xiàyǔ le 비가 온다|곧 비 올 것 같아요
电影=diànyǐng 영화/要=yào 곧/开始了=kāishǐ le 시작한다|영화 곧 시작해요`),
    G('是…的 (언제·어디서·어떻게 했는지)', '<p>이미 한 일의 <b>시간·장소·방법</b>을 강조할 때 <b>是 + 강조할 말 + 동사 + 的</b>.</p>', `
你 ( ) 什么时候来 ( )? → 강조|你是什么时候来的|你什么时候是来的;你是什么时候的来;你是什么时候来了|너 언제 온 거야?
我 ( ) 昨天来 ( ) → 강조|我是昨天来的|我昨天是来的;我是昨天的来;我是昨天来了|나는 어제 왔다
他 ( ) 坐飞机去 ( ) → 강조|他是坐飞机去的|他坐飞机是去的;他是坐飞机的去;他是坐飞机去了|그는 비행기를 타고 갔다
这件衣服 ( ) 在哪儿买 ( )? → 강조|这件衣服是在哪儿买的|这件衣服在哪儿是买的;这件衣服是在哪儿的买;这件衣服是在哪儿买了|이 옷 어디서 산 거야?
我们 ( ) 在北京认识 ( ) → 강조|我们是在北京认识的|我们在北京是认识的;我们是在北京的认识;我们是在北京认识了|우리는 베이징에서 알게 되었다
我 ( ) 一个人来 ( ) → 강조|我是一个人来的|我一个人是来的;我是一个人的来;我是一个人来了|나는 혼자 왔다`, `
你=nǐ 너/是=shì 강조/怎么=zěnme 어떻게/来的=lái de 온 거|어떻게 왔어요?
我=wǒ 나/是=shì 강조/坐地铁=zuò dìtiě 지하철을 타고/来的=lái de 온 거|지하철 타고 왔어요`),
    G('시간의 길이 (了 + 기간)', '<p>얼마 동안 했는지는 동사 뒤에: 学<b>了两年</b> (2년 동안 배웠다). 목적어가 있으면 동사를 한 번 더 쓰거나 기간을 목적어 앞에: 学汉语学了两年 / 学了两年汉语.</p>', `
我 ( ) 学 + 两年 → 기간|我学了两年|我两年学了;我学两年了了;我了学两年|나는 2년 동안 배웠다
他 ( ) 睡 + 八个小时 → 기간|他睡了八个小时|他八个小时睡了;他睡八个小时了了;他了睡八个小时|그는 8시간 잤다
我 ( ) 等 + 半个小时 → 기간|我等了半个小时|我半个小时等了;我等半个小时了了;我了等半个小时|나는 30분 기다렸다
我 ( ) 学 + 一年 + 汉语 → 기간|我学了一年汉语|我学汉语了一年;我一年学了汉语;我学了汉语一年了了|나는 중국어를 1년 배웠다
她 ( ) 住 + 三天 → 기간|她住了三天|她三天住了;她住三天了了;她了住三天|그녀는 3일 묵었다
我们 ( ) 走 + 二十分钟 → 기간|我们走了二十分钟|我们二十分钟走了;我们走二十分钟了了;我们了走二十分钟|우리는 20분 걸었다`, `
我=wǒ 나/学了=xué le 배웠다/两年=liǎng nián 2년/汉语=Hànyǔ 중국어|중국어를 2년 배웠어요
我=wǒ 나/等了=děng le 기다렸다/半个小时=bàn ge xiǎoshí 30분|30분 기다렸어요`),
    G('把 구문 (~을 ~해 버리다)', '<p><b>주어 + 把 + 목적어 + 동사 + 나머지</b> = 목적어를 어떻게 처리했는지 말해요. 동사 뒤에 了·完·好 같은 말이 꼭 와요.</p>', `
我吃了蛋糕 → 把 구문|我把蛋糕吃了|我把吃了蛋糕;把我蛋糕吃了;我蛋糕把吃了|나는 케이크를 먹어 버렸다
请关门 → 把 구문|请把门关上|请把关上门;把请门关上;请门把关上|문을 닫아 주세요
他做完作业了 → 把 구문|他把作业做完了|他把做完作业了;把他作业做完了;他作业把做完了|그는 숙제를 다 했다
你放书在桌子上 → 把 구문|你把书放在桌子上|你把放书在桌子上;把你书放在桌子上;你书把放在桌子上|책을 책상 위에 놓아
我忘了钥匙 → 把 구문|我把钥匙忘了|我把忘了钥匙;把我钥匙忘了;我钥匙把忘了|나는 열쇠를 깜빡했다
妈妈洗干净了衣服 → 把 구문|妈妈把衣服洗干净了|妈妈把洗干净了衣服;把妈妈衣服洗干净了;妈妈衣服把洗干净了|엄마가 옷을 깨끗이 빨았다`, `
请=qǐng ~해 주세요/把=bǎ ~을/门=mén 문/关上=guānshang 닫다|문 좀 닫아 주세요
我=wǒ 나/把=bǎ ~을/钥匙=yàoshi 열쇠/忘了=wàng le 잊었다|열쇠를 깜빡했어요`),
    G('被 구문 (~에게 ~당하다)', '<p><b>A + 被 + B + 동사 + 나머지</b> = A가 B에게 ~당했다. B는 빼도 돼요: 我的钱包被偷了.</p>', `
弟弟吃了蛋糕 → 被 구문|蛋糕被弟弟吃了|弟弟被蛋糕吃了;蛋糕弟弟被吃了;被蛋糕弟弟吃了|케이크를 남동생이 먹어 버렸다
小偷偷了我的钱包 → 被 구문|我的钱包被小偷偷了|小偷被我的钱包偷了;我的钱包小偷被偷了;被我的钱包小偷偷了|내 지갑을 도둑맞았다
风吹开了门 → 被 구문|门被风吹开了|风被门吹开了;门风被吹开了;被门风吹开了|문이 바람에 열렸다
老师批评了他 → 被 구문|他被老师批评了|老师被他批评了;他老师被批评了;被他老师批评了|그는 선생님께 꾸중을 들었다
妹妹打破了杯子 → 被 구문|杯子被妹妹打破了|妹妹被杯子打破了;杯子妹妹被打破了;被杯子妹妹打破了|컵이 여동생 때문에 깨졌다
雨淋湿了衣服 → 被 구문|衣服被雨淋湿了|雨被衣服淋湿了;衣服雨被淋湿了;被衣服雨淋湿了|옷이 비에 젖었다`, `
我的=wǒ de 나의/钱包=qiánbāo 지갑/被=bèi ~당하다/偷了=tōu le 훔쳤다|지갑을 도둑맞았어요
蛋糕=dàngāo 케이크/被=bèi ~당하다/弟弟=dìdi 남동생/吃了=chī le 먹었다|케이크를 남동생이 먹었어요`),
    G('除了…以外 (~말고도·~빼고)', '<p><b>除了 A 以外，还 / 也 ~</b> = A 말고도 또 ~. <b>除了 A 以外，都 ~</b> = A를 빼고 모두 ~.</p>', `
汉语 / 还学日语 → ~말고도|除了汉语以外，我还学日语|除了汉语以外，我都学日语;以外汉语除了，我还学日语;除了汉语，以外我还学日语|중국어 말고도 일본어도 배운다
他 / 大家都来了 → ~빼고|除了他以外，大家都来了|除了他以外，大家还来了;以外他除了，大家都来了;除了他，以外大家都来了|그를 빼고 모두 왔다
苹果 / 也喜欢香蕉 → ~말고도|除了苹果以外，我也喜欢香蕉|除了苹果以外，我都喜欢香蕉;以外苹果除了，我也喜欢香蕉;除了苹果，以外我也喜欢香蕉|사과 말고도 바나나도 좋아한다
星期天 / 每天都上班 → ~빼고|除了星期天以外，我每天都上班|除了星期天以外，我每天还上班;以外星期天除了，我每天都上班;除了星期天，以外我每天都上班|일요일 빼고 매일 출근한다
唱歌 / 还会跳舞 → ~말고도|除了唱歌以外，她还会跳舞|除了唱歌以外，她都会跳舞;以外唱歌除了，她还会跳舞;除了唱歌，以外她还会跳舞|노래 말고도 그녀는 춤도 출 줄 안다
这个 / 都很贵 → ~빼고|除了这个以外，都很贵|除了这个以外，还很贵;以外这个除了，都很贵;除了这个，以外都很贵|이것 빼고 다 비싸다`, `
除了=chúle ~말고/汉语=Hànyǔ 중국어/以外=yǐwài ~외에/我=wǒ 나/还=hái 또/学=xué 배우다/日语=Rìyǔ 일본어|중국어 말고도 일본어도 배워요
除了=chúle ~빼고/他=tā 그/大家=dàjiā 모두/都=dōu 다/来了=lái le 왔다|그 사람 빼고 다 왔어요`),
    G('不但…而且… (~뿐만 아니라)', '<p><b>不但 A，而且 B</b> = A할 뿐만 아니라 B하기도 하다. 뒤에 也·还를 같이 쓰기도 해요.</p>', `
便宜 / 好吃 → ~뿐만 아니라|这家饭馆不但便宜，而且好吃|这家饭馆而且便宜，不但好吃;这家饭馆不但便宜，但是好吃;这家饭馆虽然便宜，而且好吃|이 식당은 쌀 뿐만 아니라 맛있다
会说汉语 / 会说日语 → ~뿐만 아니라|他不但会说汉语，而且会说日语|他而且会说汉语，不但会说日语;他不但会说汉语，所以会说日语;他因为会说汉语，而且会说日语|그는 중국어뿐 아니라 일본어도 할 줄 안다
漂亮 / 聪明 → ~뿐만 아니라|她不但漂亮，而且聪明|她而且漂亮，不但聪明;她不但漂亮，可是聪明;她虽然漂亮，而且聪明|그녀는 예쁠 뿐 아니라 똑똑하다
下雨 / 刮风 → ~뿐만 아니라|今天不但下雨，而且刮风|今天而且下雨，不但刮风;今天不但下雨，所以刮风;今天如果下雨，而且刮风|오늘은 비가 올 뿐 아니라 바람도 분다
大 / 干净 → ~뿐만 아니라|房间不但大，而且很干净|房间而且大，不但很干净;房间不但大，但是很干净;房间虽然大，而且很干净|방은 클 뿐 아니라 깨끗하다
好看 / 很便宜 → ~뿐만 아니라|这件衣服不但好看，而且很便宜|这件衣服而且好看，不但很便宜;这件衣服不但好看，所以很便宜;这件衣服因为好看，而且很便宜|이 옷은 예쁠 뿐 아니라 싸다`, `
这里=zhèli 여기/不但=búdàn ~뿐만 아니라/便宜=piányi 싸다/而且=érqiě 게다가/好吃=hǎochī 맛있다|여기는 쌀 뿐만 아니라 맛있어요
他=tā 그/不但=búdàn ~뿐만 아니라/聪明=cōngming 똑똑하다/而且=érqiě 게다가/很=hěn 매우/努力=nǔlì 열심히 하다|그는 똑똑할 뿐 아니라 노력도 해요`)
  ] });

  window.LANGS.en.units.push({ title: '문법 · 이어 가는 문장', level: 'GR', stages: [
    G('비교급 -er · more', '<p>짧은 형용사는 <b>-er + than</b> (tall → taller than). 긴 형용사는 <b>more + 형용사 + than</b> (more beautiful than).</p><p>불규칙: good → <b>better</b>, bad → <b>worse</b>.</p>', `
Tom is (tall) than me|Tom is taller than me|Tom is more tall than me;Tom is tallest than me;Tom is tall than me|톰은 나보다 키가 크다
This book is (interesting) than that one|This book is more interesting than that one|This book is interestinger than that one;This book is most interesting than that one;This book is interesting than that one|이 책이 저 책보다 재미있다
My bag is (big) than yours|My bag is bigger than yours|My bag is biger than yours;My bag is more big than yours;My bag is biggest than yours|내 가방이 네 것보다 크다
Today is (good) than yesterday|Today is better than yesterday|Today is gooder than yesterday;Today is more good than yesterday;Today is best than yesterday|오늘이 어제보다 낫다
This car is (expensive) than that car|This car is more expensive than that car|This car is expensiver than that car;This car is most expensive than that car;This car is expensive than that car|이 차가 저 차보다 비싸다
The weather is (bad) than last week|The weather is worse than last week|The weather is badder than last week;The weather is more bad than last week;The weather is worst than last week|날씨가 지난주보다 나쁘다`, `
my brother=내 형/is=~이다/taller than=~보다 키가 큰/me=나|형이 나보다 키가 커요
this one=이것/is=~이다/better=더 좋은|이게 더 나아요`),
    G('최상급 -est · most', '<p><b>the + -est</b> (the tallest), 긴 형용사는 <b>the most + 형용사</b>. 불규칙: good → <b>the best</b>, bad → <b>the worst</b>.</p>', `
He is (tall) boy in my class|He is the tallest boy in my class|He is the taller boy in my class;He is the most tall boy in my class;He is tallest boy in my class|그는 우리 반에서 가장 키가 큰 아이다
This is (beautiful) place|This is the most beautiful place|This is the beautifulest place;This is the more beautiful place;This is most beautiful place|여기가 가장 아름다운 곳이다
It is (good) day of my life|It is the best day of my life|It is the goodest day of my life;It is the better day of my life;It is the most good day of my life|내 인생 최고의 날이다
Winter is (cold) season|Winter is the coldest season|Winter is the colder season;Winter is the most cold season;Winter is coldest season|겨울이 가장 추운 계절이다
That was (bad) movie|That was the worst movie|That was the baddest movie;That was the worse movie;That was the most bad movie|그건 최악의 영화였다
She is (famous) singer in Korea|She is the most famous singer in Korea|She is the famousest singer in Korea;She is the more famous singer in Korea;She is most famous singer in Korea|그녀는 한국에서 가장 유명한 가수다`, `
this=이것/is=~이다/the best=가장 좋은/pizza=피자|이게 최고의 피자예요
she is=그녀는/the youngest=가장 어린/in my family=우리 가족에서|그녀가 우리 집 막내예요`),
    G('현재완료 have + p.p.', '<p><b>have / has + 과거분사</b> = ~한 적 있다 (경험), ~해 버렸다 (완료). 질문: <b>Have you ever ~?</b></p><p>go → gone/been, eat → eaten, see → seen, do → done</p>', `
I (be) to Japan → 경험|I have been to Japan|I has been to Japan;I have went to Japan;I am been to Japan|나는 일본에 가 본 적 있다
She (finish) her homework → 완료|She has finished her homework|She have finished her homework;She has finish her homework;She is finished her homework|그녀는 숙제를 끝냈다
(you) ever (eat) sushi? → 질문|Have you ever eaten sushi?|Has you ever eaten sushi?;Have you ever ate sushi?;Did you ever eaten sushi?|초밥 먹어 본 적 있어?
I (never / see) snow|I have never seen snow|I have never saw snow;I never have seen snow;I has never seen snow|나는 눈을 본 적이 없다
He (lose) his key|He has lost his key|He have lost his key;He has lose his key;He has losted his key|그는 열쇠를 잃어버렸다
We (live) here for five years|We have lived here for five years|We has lived here for five years;We are lived here for five years;We have live here for five years|우리는 여기서 5년째 살고 있다`, `
have you=너는 ~한 적 있니/ever=한 번이라도/been to=가 본/Korea=한국|한국에 가 본 적 있어요?
I have=나는 ~했다/already=벌써/eaten=먹은|저는 벌써 먹었어요`),
    G('과거진행 was · were -ing', '<p><b>was / were + 동사-ing</b> = (그때) ~하고 있었다. I·he·she·it → was, you·we·they → were.</p>', `
I (sleep) at 10 last night|I was sleeping at 10 last night|I were sleeping at 10 last night;I was sleep at 10 last night;I am sleeping at 10 last night|어젯밤 10시에 나는 자고 있었다
They (play) soccer|They were playing soccer|They was playing soccer;They were play soccer;They are played soccer|그들은 축구를 하고 있었다
What (you / do) then?|What were you doing then?|What was you doing then?;What did you doing then?;What were you do then?|그때 뭐 하고 있었어?
She (cook) when I came|She was cooking when I came|She were cooking when I came;She was cook when I came;She cooking when I came|내가 왔을 때 그녀는 요리하고 있었다
We (watch) TV|We were watching TV|We was watching TV;We were watch TV;We watching TV|우리는 TV를 보고 있었다
It (rain) in the morning|It was raining in the morning|It were raining in the morning;It was rain in the morning;It is rained in the morning|아침에 비가 오고 있었다`, `
I was=나는 ~하고 있었다/reading=읽는 중/a book=책|저는 책을 읽고 있었어요
what were you=너는 무엇을 ~하고 있었니/doing=하는 중|뭐 하고 있었어요?`),
    G('be going to (~할 예정이다)', '<p><b>be동사 + going to + 동사원형</b> = ~할 거다 (이미 정한 계획).</p>', `
I (visit) my grandma tomorrow|I am going to visit my grandma tomorrow|I going to visit my grandma tomorrow;I am going to visiting my grandma tomorrow;I am go to visit my grandma tomorrow|나는 내일 할머니 댁에 갈 거다
She (buy) a new phone|She is going to buy a new phone|She are going to buy a new phone;She is going to bought a new phone;She is going buy a new phone|그녀는 새 휴대폰을 살 거다
We (have) a party|We are going to have a party|We is going to have a party;We are going to having a party;We going to have a party|우리는 파티를 열 거다
(you) study tonight?|Are you going to study tonight?|Do you going to study tonight?;Are you going study tonight?;Is you going to study tonight?|오늘 밤 공부할 거야?
It (rain) soon|It is going to rain soon|It are going to rain soon;It is going to rains soon;It going to rain soon|곧 비가 올 거다
They (not / come)|They are not going to come|They not going to come;They are going not to come;They don't going to come|그들은 오지 않을 거다`, `
I am=나는/going to=~할 것이다/learn=배우다/English=영어|영어를 배울 거예요
what are you=너는 무엇을/going to=~할 것이니/do=하다/tomorrow=내일|내일 뭐 할 거예요?`),
    G('must · have to (~해야 한다)', '<p><b>must / have to + 동사원형</b> = ~해야 한다. he·she → <b>has to</b>. <b>don\'t have to</b> = ~할 필요 없다, <b>must not</b> = ~하면 안 된다.</p>', `
I (study) for the test → ~해야 한다|I have to study for the test|I has to study for the test;I have to studying for the test;I have study for the test|나는 시험공부를 해야 한다
She (go) to work → ~해야 한다|She has to go to work|She have to go to work;She has to goes to work;She has go to work|그녀는 출근해야 한다
You (not / run) here → 금지|You must not run here|You must not to run here;You not must run here;You don't must run here|여기서 뛰면 안 된다
You (not / pay) → 필요 없음|You don't have to pay|You don't must pay;You haven't to pay;You don't have to paying|돈 낼 필요 없다
We (wear) a seat belt → ~해야 한다|We must wear a seat belt|We must to wear a seat belt;We must wearing a seat belt;We musts wear a seat belt|안전벨트를 매야 한다
(he) leave now? → 질문|Does he have to leave now?|Do he have to leave now?;Does he has to leave now?;Has he to leave now?|그는 지금 떠나야 해?`, `
I have to=나는 ~해야 한다/go=가다/now=지금|이제 가야 해요
you don't have to=너는 ~할 필요 없다/worry=걱정하다|걱정 안 해도 돼요`),
    G('should (~하는 게 좋다)', '<p><b>should + 동사원형</b> = ~하는 게 좋겠다 (충고). 부정 <b>shouldn\'t</b>.</p>', `
You (see) a doctor|You should see a doctor|You should to see a doctor;You should seeing a doctor;You shoulds see a doctor|병원에 가 보는 게 좋겠다
We (leave) early|We should leave early|We should to leave early;We should left early;We should leaving early|우리는 일찍 떠나는 게 좋겠다
You (not / eat) too much|You shouldn't eat too much|You shouldn't to eat too much;You don't should eat too much;You shouldn't eating too much|너무 많이 먹지 않는 게 좋다
(I) call her?|Should I call her?|Do I should call her?;Should I to call her?;Should I calling her?|그녀한테 전화하는 게 좋을까?
He (rest) at home|He should rest at home|He shoulds rest at home;He should rests at home;He should to rest at home|그는 집에서 쉬는 게 좋겠다
You (not / be) late|You shouldn't be late|You shouldn't to be late;You don't should be late;You shouldn't are late|늦지 않는 게 좋다`, `
you should=너는 ~하는 게 좋다/get=취하다/some rest=약간의 휴식|좀 쉬는 게 좋겠어요
what should I=나는 무엇을 ~해야 할까/do=하다|어떻게 하면 좋을까요?`),
    G('may · might (~일지도 모른다)', '<p><b>may / might + 동사원형</b> = ~일지도 모른다. <b>May I ~?</b> = ~해도 될까요? (정중한 부탁)</p>', `
It (rain) later → ~일지도|It may rain later|It may rains later;It may to rain later;It mays rain later|나중에 비가 올지도 모른다
She (be) busy → ~일지도|She might be busy|She might is busy;She might to be busy;She mights be busy|그녀는 바쁠지도 모른다
(I) come in? → 정중한 부탁|May I come in?|Do I may come in?;May I to come in?;May I coming in?|들어가도 될까요?
I (not / go) → ~안 할지도|I might not go|I might don't go;I don't might go;I might not to go|나는 안 갈지도 모른다
He (know) the answer → ~일지도|He may know the answer|He may knows the answer;He may to know the answer;He may knew the answer|그는 답을 알지도 모른다
(I) use your pen? → 정중한 부탁|May I use your pen?|Do I may use your pen?;May I to use your pen?;May I using your pen?|펜 좀 써도 될까요?`, `
may I=제가 ~해도 될까요/sit=앉다/here=여기|여기 앉아도 될까요?
it might=그것은 ~일지도 모른다/snow=눈이 오다/tomorrow=내일|내일 눈이 올지도 몰라요`),
    G('수동태 be + p.p.', '<p><b>be동사 + 과거분사</b> = ~되다, ~받다. 한 사람은 <b>by</b>로: The cake was made <b>by</b> Mom.</p>', `
English (speak) in many countries|English is spoken in many countries|English is speak in many countries;English speaks in many countries;English is spoke in many countries|영어는 많은 나라에서 쓰인다
This house (build) in 1990|This house was built in 1990|This house was build in 1990;This house built in 1990;This house is builded in 1990|이 집은 1990년에 지어졌다
The cake (make) by Mom|The cake was made by Mom|The cake was make by Mom;The cake made by Mom;The cake is maked by Mom|케이크는 엄마가 만드셨다
The window (break) yesterday|The window was broken yesterday|The window was broke yesterday;The window broken yesterday;The window is breaked yesterday|창문이 어제 깨졌다
These cars (make) in Korea|These cars are made in Korea|These cars is made in Korea;These cars are make in Korea;These cars made in Korea|이 차들은 한국에서 만들어진다
The letter (write) by Tom|The letter was written by Tom|The letter was wrote by Tom;The letter written by Tom;The letter was writed by Tom|편지는 톰이 썼다`, `
this=이것/was made=만들어졌다/in Korea=한국에서|이건 한국에서 만들어졌어요
the door=문/is locked=잠겨 있다|문이 잠겨 있어요`),
    G('to부정사 · 동명사', '<p><b>want / hope / decide + to 동사</b>, <b>enjoy / finish / stop + 동사-ing</b>. like·love·start는 둘 다 돼요.</p>', `
I want (eat) pizza|I want to eat pizza|I want eating pizza;I want eat pizza;I want to eating pizza|나는 피자를 먹고 싶다
She enjoys (read)|She enjoys reading|She enjoys to read;She enjoys read;She enjoys to reading|그녀는 독서를 즐긴다
He finished (clean) his room|He finished cleaning his room|He finished to clean his room;He finished clean his room;He finished to cleaning his room|그는 방 청소를 끝냈다
We decided (go) home|We decided to go home|We decided going home;We decided go home;We decided to going home|우리는 집에 가기로 했다
Stop (talk), please|Stop talking, please|Stop to talking, please;Stop talk, please;Stops talking, please|이야기 좀 그만해 주세요
I hope (see) you soon|I hope to see you soon|I hope seeing you soon;I hope see you soon;I hope to seeing you soon|곧 보길 바란다`, `
I want=나는 원한다/to travel=여행하는 것을|여행 가고 싶어요
I enjoy=나는 즐긴다/cooking=요리하는 것을|저는 요리하는 걸 좋아해요`),
    G('관계대명사 who · which · that', '<p>사람을 꾸밀 때 <b>who</b>, 물건·동물을 꾸밀 때 <b>which</b>, 둘 다 <b>that</b>도 돼요.</p><p>the man <b>who</b> lives next door (옆집에 사는 남자)</p>', `
the man ( ) lives next door → 사람|the man who lives next door|the man which lives next door;the man who live next door;the man whom lives next door|옆집에 사는 남자
the book ( ) is on the desk → 물건|the book which is on the desk|the book who is on the desk;the book which are on the desk;the book where is on the desk|책상 위에 있는 책
the girl ( ) sings well → 사람|the girl who sings well|the girl which sings well;the girl who sing well;the girl where sings well|노래를 잘하는 소녀
the cat ( ) has blue eyes → 동물|the cat which has blue eyes|the cat who have blue eyes;the cat which have blue eyes;the cat where has blue eyes|파란 눈을 가진 고양이
I have a friend ( ) speaks Chinese|I have a friend who speaks Chinese|I have a friend which speaks Chinese;I have a friend who speak Chinese;I have a friend what speaks Chinese|나는 중국어를 하는 친구가 있다
This is the bag ( ) I bought|This is the bag that I bought|This is the bag who I bought;This is the bag what I bought;This is the bag where I bought|이게 내가 산 가방이다`, `
she is=그녀는 ~이다/the teacher=선생님/who helped me=나를 도와준|그분이 저를 도와준 선생님이에요
this is=이것은 ~이다/the movie=영화/that I like=내가 좋아하는|이게 제가 좋아하는 영화예요`),
    G('조건문 if (~하면)', '<p><b>If + 현재, will + 동사원형</b> = ~하면 ~할 것이다. if 문장 안에서는 will을 쓰지 않아요.</p>', `
If it (rain), I will stay home|If it rains, I will stay home|If it will rain, I will stay home;If it rain, I will stay home;If it rained, I will stay home|비가 오면 나는 집에 있을 거다
If you (hurry), you will catch the bus|If you hurry, you will catch the bus|If you will hurry, you will catch the bus;If you hurries, you will catch the bus;If you hurried, you will catch the bus|서두르면 버스를 탈 거다
If she (come), we (go) together|If she comes, we will go together|If she will come, we will go together;If she comes, we go will together;If she come, we will go together|그녀가 오면 우리는 같이 갈 거다
I will call you if I (have) time|I will call you if I have time|I will call you if I will have time;I will call you if I has time;I will call you if I had time|시간 있으면 전화할게
If you (not / study), you will fail|If you don't study, you will fail|If you won't study, you will fail;If you not study, you will fail;If you doesn't study, you will fail|공부 안 하면 떨어질 거다
If it (be) sunny, we will go to the beach|If it is sunny, we will go to the beach|If it will be sunny, we will go to the beach;If it be sunny, we will go to the beach;If it are sunny, we will go to the beach|날씨가 맑으면 우리는 해변에 갈 거다`, `
if you are=네가 ~이면/tired=피곤한/go to bed=자러 가|피곤하면 자요
if it rains=비가 오면/I will=나는 ~할 것이다/stay home=집에 있다|비 오면 집에 있을게요`),
    G('빈도부사 always · usually · never', '<p>얼마나 자주: <b>always</b> (항상) > <b>usually</b> (보통) > <b>often</b> (자주) > <b>sometimes</b> (가끔) > <b>never</b> (절대 안).</p><p>자리: 일반동사 <b>앞</b>, be동사 <b>뒤</b>.</p>', `
I (always) get up at 7|I always get up at 7|I get always up at 7;Always I get up at 7 always;I get up always at 7|나는 항상 7시에 일어난다
She is (never) late|She is never late|She never is late;Never she is late;She is late never|그녀는 절대 늦지 않는다
He (usually) walks to school|He usually walks to school|He walks usually to school;Usually he walks to school usually;He walks to usually school|그는 보통 학교에 걸어간다
We (sometimes) eat out|We sometimes eat out|We eat sometimes out;We eat out sometimes sometimes;Sometimes we eat sometimes out|우리는 가끔 외식한다
They are (often) busy|They are often busy|They often are busy;Often they are often busy;They are busy often often|그들은 자주 바쁘다
I (never) drink coffee|I never drink coffee|I drink never coffee;I don't never drink coffee;Never I drink coffee never|나는 커피를 절대 안 마신다`, `
I always=나는 항상/drink=마시다/milk=우유/in the morning=아침에|저는 아침에 항상 우유를 마셔요
she is never=그녀는 절대 ~하지 않다/late=늦은|그녀는 절대 안 늦어요`),
    G('시간 전치사 in · on · at', '<p><b>at</b> + 시각 (at 7), <b>on</b> + 요일·날짜 (on Monday), <b>in</b> + 달·계절·해·하루의 때 (in May, in the morning).</p>', `
( ) 7 o'clock|at 7 o'clock|in 7 o'clock;on 7 o'clock;by 7 o'clock|7시에
( ) Monday|on Monday|in Monday;at Monday;by Monday|월요일에
( ) May|in May|on May;at May;by May|5월에
( ) the morning|in the morning|on the morning;at the morning;by the morning|아침에
( ) my birthday|on my birthday|in my birthday;at my birthday;by my birthday|내 생일에
( ) night|at night|in night;on night;by night|밤에`, `
see you=보자/on Friday=금요일에|금요일에 봐요
the class=수업/starts=시작한다/at nine=9시에|수업은 9시에 시작해요`),
    G('some · any', '<p><b>some</b> = 약간 (긍정문, 권할 때). <b>any</b> = 조금도 (부정문), 좀 (질문).</p>', `
I have (   ) money → 긍정|I have some money|I have any money;I have a money;I have many money|나는 돈이 좀 있다
I don't have (   ) money → 부정|I don't have any money|I don't have some money;I don't have a money;I don't have no money|나는 돈이 하나도 없다
Do you have (   ) questions? → 질문|Do you have any questions?|Do you have some question?;Do you have a questions?;Do you have no questions?|질문 있어요?
Would you like (   ) tea? → 권할 때|Would you like some tea?|Would you like any teas?;Would you like a tea some?;Would you like many tea?|차 좀 드실래요?
There aren't (   ) eggs → 부정|There aren't any eggs|There aren't some eggs;There aren't a eggs;There aren't no eggs|달걀이 하나도 없다
There is (   ) milk in the fridge → 긍정|There is some milk in the fridge|There is any milk in the fridge;There is a milk in the fridge;There is many milk in the fridge|냉장고에 우유가 좀 있다`, `
would you like=드시겠어요/some water=물 좀|물 좀 드릴까요?
I don't have=나는 없다/any time=시간이 조금도|시간이 하나도 없어요`),
    G('much · many · a lot of', '<p>셀 수 있는 것 <b>many</b> (many books), 셀 수 없는 것 <b>much</b> (much water). <b>a lot of</b>는 둘 다. 질문: <b>How many ~? / How much ~?</b></p>', `
How (   ) apples do you want?|How many apples do you want?|How much apples do you want?;How lot apples do you want?;How many apple do you want?|사과 몇 개 원해?
How (   ) is this?|How much is this?|How many is this?;How lot is this?;How much are this?|이거 얼마예요?
I don't drink (   ) water|I don't drink much water|I don't drink many water;I don't drink many waters;I don't drink a lot water|나는 물을 많이 안 마신다
She has (   ) friends|She has many friends|She has much friends;She has many friend;She has a lot friends|그녀는 친구가 많다
We have (   ) time|We have a lot of time|We have many time;We have a lot times;We have lot of time|우리는 시간이 많다
There are (   ) people here|There are a lot of people here|There are much people here;There is a lot people here;There are lot of peoples here|여기 사람이 많다`, `
how much=얼마/is it=그것은 ~이니|얼마예요?
I have=나는 있다/a lot of=많은/homework=숙제|숙제가 많아요`),
    G('because · so (왜냐하면 · 그래서)', '<p><b>because</b> 뒤에는 이유, <b>so</b> 뒤에는 결과가 와요.</p><p>I stayed home <b>because</b> I was sick. = I was sick, <b>so</b> I stayed home.</p>', `
I stayed home ( ) I was sick → 이유|I stayed home because I was sick|I stayed home so I was sick;I stayed home but I was sick;I stayed home if I was sick|아파서 집에 있었다
I was sick, ( ) I stayed home → 결과|I was sick, so I stayed home|I was sick, because I stayed home;I was sick, if I stayed home;I was sick, or I stayed home|아파서 집에 있었다
It was cold, ( ) I wore a coat → 결과|It was cold, so I wore a coat|It was cold, because I wore a coat;It was cold, if I wore a coat;It was cold, or I wore a coat|추워서 코트를 입었다
She is happy ( ) she passed the test → 이유|She is happy because she passed the test|She is happy so she passed the test;She is happy but she passed the test;She is happy if she passed the test|그녀는 시험에 붙어서 기쁘다
I was tired, ( ) I went to bed early → 결과|I was tired, so I went to bed early|I was tired, because I went to bed early;I was tired, if I went to bed early;I was tired, or I went to bed early|피곤해서 일찍 잤다
Why are you late? ( ) the bus was late → 이유|Because the bus was late|So the bus was late;But the bus was late;If the bus was late|왜 늦었어? 버스가 늦게 와서`, `
I am late=나는 늦었다/because=왜냐하면/of traffic=교통 때문|차가 막혀서 늦었어요
it was raining=비가 오고 있었다/so=그래서/we stayed in=우리는 안에 있었다|비가 와서 안에 있었어요`),
    G('의문사 what · where · when · why · how', '<table><tr><td><b>what</b> 무엇</td><td><b>where</b> 어디</td><td><b>when</b> 언제</td></tr><tr><td><b>who</b> 누구</td><td><b>why</b> 왜</td><td><b>how</b> 어떻게</td></tr></table><p>의문사 + 조동사 + 주어: <b>Where do you live?</b></p>', `
(   ) do you live? → 장소|Where do you live?|What do you live?;When do you live?;Where you do live?|어디 살아?
(   ) is your birthday? → 때|When is your birthday?|Where is your birthday?;What is your birthday when?;When your birthday is?|생일이 언제야?
(   ) are you sad? → 이유|Why are you sad?|How are you sad?;What are you sad?;Why you are sad?|왜 슬퍼?
(   ) do you go to school? → 방법|How do you go to school?|What do you go to school?;Why do you go to school how?;How you go to school?|학교에 어떻게 가?
(   ) is that man? → 사람|Who is that man?|What is that man who?;Where is that man who?;Who that man is?|저 남자는 누구야?
(   ) do you want for lunch? → 무엇|What do you want for lunch?|Who do you want for lunch?;Where do you want for lunch?;What you want for lunch?|점심으로 뭐 먹고 싶어?`, `
where do you=너는 어디서 ~하니/work=일하다|어디서 일하세요?
how do you=너는 어떻게 ~하니/say=말하다/this=이것/in English=영어로|이거 영어로 어떻게 말해요?`)
  ] });
})();
