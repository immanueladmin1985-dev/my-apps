// 마을 이야기 읽기 열한째 묶음 (말씨정원, 영어): A2 쉬운 이야기 16편(107~122화).
// 짧은 문장과 현재·과거 시제 위주로, 앞 이야기(Easy 1~6, 1~106화)와 겹치지 않는 주제를 직접 썼다.
// 형식은 data-read.js 와 같다. text 한 줄: 문장|뜻 / q 한 줄: 질문|정답|오답,오답,오답
(function () {
  function R(title, text, q) { return { title: title, text: text, q: q }; }

  window.LANGS.en.units.push({ title: '읽기 · A2 쉬운 이야기', level: 'RD', stages: [
    R('107화 · The Red Balloon', `
At the fair, Dad bought me a big red balloon.|장터에서 아빠가 크고 빨간 풍선을 사 주셨어요.
I held the string very tightly.|저는 줄을 아주 꽉 잡았어요.
Then a strong wind came, and the balloon flew away.|그때 센 바람이 불어서 풍선이 날아가 버렸어요.
I watched it go up over the trees.|저는 풍선이 나무 위로 올라가는 걸 바라봤어요.
I was sad, but Dad said, "Maybe a bird will find it."|슬펐지만 아빠가 "새가 찾을지도 몰라."라고 하셨어요.
That made me laugh.|그 말에 웃음이 났어요.
On the way home, we drew a balloon on paper together.|집에 오는 길에 우리는 함께 종이에 풍선을 그렸어요.`, `
풍선은 무슨 색이었나요?|빨간색|파란색,노란색,초록색
풍선이 날아간 까닭은?|센 바람이 불어서|줄이 끊어져서,동생이 놓아서,새가 물고 가서
집에 오는 길에 한 일은?|종이에 풍선을 그렸다|새 풍선을 샀다,풍선을 찾았다,아이스크림을 먹었다`),
    R('108화 · New Shoes', `
My old shoes had a hole, so Mom took me to a shoe store.|헌 신발에 구멍이 나서 엄마가 신발 가게에 데려가셨어요.
I wanted bright yellow shoes with stars on them.|저는 별이 그려진 샛노란 신발을 갖고 싶었어요.
But they were too small for my feet.|하지만 제 발에는 너무 작았어요.
The store had only blue ones in my size.|가게에는 제 치수로는 파란 신발밖에 없었어요.
I didn't like them at first.|처음엔 마음에 들지 않았어요.
Then I ran in them, and they were very fast and soft.|그런데 신고 뛰어 보니 아주 빠르고 푹신했어요.
Now blue is my favorite color.|이제 파란색이 제일 좋아하는 색이에요.`, `
신발 가게에 간 까닭은?|헌 신발에 구멍이 나서|생일 선물을 사러,신발을 잃어버려서,학교에서 필요해서
노란 신발을 사지 못한 까닭은?|너무 작아서|너무 비싸서,다 팔려서,엄마가 싫어해서
지금 글쓴이가 제일 좋아하는 색은?|파란색|노란색,빨간색,하얀색`),
    R('109화 · The Ice Cream Truck', `
Every summer afternoon, an ice cream truck comes down our street.|여름날 오후마다 아이스크림 트럭이 우리 동네에 와요.
It plays a happy song, so we always know when it's coming.|신나는 노래가 나와서 트럭이 오는 걸 늘 알 수 있어요.
Yesterday, I heard the song and ran outside.|어제도 노래가 들려서 밖으로 뛰어나갔어요.
But I forgot my money at home!|그런데 돈을 집에 두고 왔어요!
My friend Jun shared his chocolate ice cream with me.|친구 준이 초콜릿 아이스크림을 나눠 줬어요.
Today, I bought two ice creams, one for me and one for Jun.|오늘은 제가 아이스크림 두 개를 샀어요. 하나는 제 것, 하나는 준의 것이에요.
Sharing makes ice cream taste even better.|나눠 먹으면 아이스크림이 더 맛있어요.`, `
트럭이 오는 걸 어떻게 알 수 있나요?|신나는 노래가 나와서|종이 울려서,엄마가 알려 줘서,문자가 와서
어제 글쓴이에게 생긴 일은?|돈을 집에 두고 왔다|아이스크림을 떨어뜨렸다,트럭이 안 왔다,넘어졌다
오늘 글쓴이가 한 일은?|아이스크림을 두 개 사서 준과 나눴다|혼자 두 개를 먹었다,준에게 돈을 빌렸다,트럭을 놓쳤다`),
    R('110화 · Our Class Hamster', `
Our class has a little hamster named Peanut.|우리 반에는 땅콩이라는 작은 햄스터가 있어요.
Every Friday, one student takes him home for the weekend.|금요일마다 학생 한 명이 주말 동안 집에 데려가요.
Last Friday, it was my turn.|지난 금요일엔 제 차례였어요.
I gave Peanut fresh water and sunflower seeds.|저는 땅콩에게 깨끗한 물과 해바라기씨를 줬어요.
At night, he ran on his wheel for hours.|밤에는 몇 시간 동안 쳇바퀴를 돌렸어요.
The noise kept my little sister awake, so we moved his cage to the kitchen.|그 소리에 여동생이 잠을 못 자서 우리는 햄스터 집을 부엌으로 옮겼어요.
On Monday, I brought him back to school safe and happy.|월요일에 저는 땅콩을 건강하고 즐겁게 학교로 데려왔어요.`, `
햄스터의 이름은?|땅콩|콩이,구름이,초코
글쓴이가 햄스터에게 준 것은?|깨끗한 물과 해바라기씨|당근과 사과,우유,빵 조각
햄스터 집을 부엌으로 옮긴 까닭은?|쳇바퀴 소리에 여동생이 잠을 못 자서|햄스터가 추워해서,부엌이 넓어서,엄마가 시켜서`),
    R('111화 · Fishing with Dad', `
On Sunday morning, Dad and I went fishing at the lake.|일요일 아침 아빠와 저는 호수로 낚시를 갔어요.
We sat quietly on the dock for a long time.|우리는 오랫동안 선착장에 조용히 앉아 있었어요.
I was bored, and I wanted to go home.|저는 심심해서 집에 가고 싶었어요.
Suddenly, my fishing line moved!|갑자기 제 낚싯줄이 움직였어요!
I pulled and pulled, and I caught a big silver fish.|당기고 또 당겨서 커다란 은빛 물고기를 잡았어요.
Dad took a photo, and then we put the fish back in the water.|아빠가 사진을 찍고 나서 우리는 물고기를 다시 물에 놓아줬어요.
I can't wait to go fishing again.|빨리 또 낚시하러 가고 싶어요.`, `
처음에 글쓴이는 어땠나요?|심심해서 집에 가고 싶었다|무척 신났다,물이 무서웠다,배가 고팠다
글쓴이가 잡은 것은?|커다란 은빛 물고기|작은 게,낡은 신발,거북이
물고기는 어떻게 했나요?|사진을 찍고 다시 놓아줬다|집에 가져갔다,요리해 먹었다,어항에 넣었다`),
    R('112화 · The Lost Glove', `
On a cold morning, I found a small pink glove on the sidewalk.|추운 아침 저는 길에서 작은 분홍 장갑 한 짝을 주웠어요.
It probably belonged to a child.|아마 어린아이 것 같았어요.
I didn't want the child's hand to get cold.|그 아이 손이 시리면 안 될 것 같았어요.
So I put the glove on top of the fence where people could see it.|그래서 사람들이 볼 수 있게 울타리 위에 장갑을 올려 두었어요.
In the afternoon, I walked by again.|오후에 그 길을 다시 지나갔어요.
The glove was gone, and there was a small note: "Thank you!"|장갑은 없어졌고, 작은 쪽지가 있었어요. "고마워요!"
It made my whole day warm.|그 덕분에 하루 종일 마음이 따뜻했어요.`, `
글쓴이가 주운 것은?|분홍 장갑 한 짝|빨간 모자,파란 목도리,작은 인형
글쓴이는 장갑을 어디에 두었나요?|울타리 위|경찰서,우체통 안,자기 가방
오후에 그 자리에 있던 것은?|"고마워요"라고 적힌 쪽지|다른 장갑 한 짝,사탕,꽃`),
    R('113화 · My Brother\'s First Day', `
Today was my little brother's first day at kindergarten.|오늘은 남동생이 유치원에 처음 가는 날이었어요.
He held Mom's hand very tightly at the gate.|동생은 문 앞에서 엄마 손을 아주 꽉 잡았어요.
He didn't want to go inside, and he started to cry.|들어가기 싫다고 울기 시작했어요.
I told him, "I was scared on my first day too, but it was fun."|저는 "나도 첫날엔 무서웠는데 재미있었어."라고 말해 줬어요.
A kind teacher showed him a box full of toy trains.|친절한 선생님이 장난감 기차가 가득한 상자를 보여 줬어요.
He stopped crying and walked in with her.|동생은 울음을 그치고 선생님과 함께 들어갔어요.
In the afternoon, he said he wanted to go back tomorrow.|오후에 동생은 내일 또 가고 싶다고 했어요.`, `
동생이 처음 간 곳은?|유치원|병원,수영장,할머니 댁
선생님이 보여 준 것은?|장난감 기차 상자|그림책,강아지,과자
오후에 동생이 한 말은?|내일 또 가고 싶다|다시는 안 가겠다,배가 고프다,엄마가 보고 싶었다`),
    R('114화 · The Park Clean-Up', `
Last Saturday, our neighborhood had a park clean-up day.|지난 토요일 우리 동네는 공원 청소하는 날이었어요.
About thirty people came with gloves and big bags.|서른 명쯤이 장갑과 큰 봉투를 들고 왔어요.
We picked up cans, bottles, and lots of candy wrappers.|우리는 캔, 병, 그리고 사탕 껍질을 잔뜩 주웠어요.
My friend found an old bicycle under the bushes!|제 친구는 덤불 밑에서 낡은 자전거를 찾았어요!
After two hours, the park looked clean and beautiful.|두 시간이 지나자 공원이 깨끗하고 아름다워졌어요.
The mayor brought sandwiches and juice for everyone.|시장님이 모두에게 샌드위치와 주스를 가져다주셨어요.
Now I always put my trash in the bin.|이제 저는 늘 쓰레기를 쓰레기통에 버려요.`, `
청소하러 온 사람은 몇 명쯤이었나요?|서른 명쯤|열 명쯤,백 명쯤,다섯 명쯤
친구가 덤불 밑에서 찾은 것은?|낡은 자전거|지갑,고양이,공
시장님이 가져온 것은?|샌드위치와 주스|피자와 콜라,꽃,상장`)
  ] });

  window.LANGS.en.units.push({ title: '읽기 · A2 쉬운 이야기 둘째', level: 'RD', stages: [
    R('115화 · The Paper Airplane', `
On a rainy afternoon, Grandpa taught me how to make paper airplanes.|비 오는 오후 할아버지가 종이비행기 접는 법을 가르쳐 주셨어요.
My first airplane fell straight to the floor.|제 첫 비행기는 바닥으로 곧장 떨어졌어요.
Grandpa showed me how to fold the wings more carefully.|할아버지는 날개를 더 꼼꼼히 접는 법을 보여 주셨어요.
My second airplane flew across the whole living room!|두 번째 비행기는 거실 끝까지 날아갔어요!
We made ten more and wrote our names on them.|우리는 열 개를 더 접고 이름을 썼어요.
Then we had a contest to see whose plane flew the farthest.|그다음 누구 비행기가 가장 멀리 나는지 시합했어요.
Grandpa won, but I'm going to practice and beat him next time.|할아버지가 이겼지만 저는 연습해서 다음엔 이길 거예요.`, `
종이비행기 접는 법을 가르쳐 준 사람은?|할아버지|아빠,선생님,친구
두 번째 비행기는 어땠나요?|거실 끝까지 날아갔다|바닥으로 떨어졌다,찢어졌다,창밖으로 나갔다
시합에서 이긴 사람은?|할아버지|글쓴이,무승부,동생`),
    R('116화 · At the Zoo', `
For my birthday, my family took me to the zoo.|생일에 가족이 저를 동물원에 데려갔어요.
First, we saw the giraffes eating leaves from tall trees.|먼저 기린들이 높은 나무의 잎을 먹는 걸 봤어요.
Then we watched the monkeys jump and play.|그다음 원숭이들이 뛰고 노는 걸 구경했어요.
One monkey made a funny face at me, and I made one back.|원숭이 한 마리가 저한테 웃긴 표정을 지어서 저도 따라 했어요.
The lions were sleeping in the sun, so they didn't do anything.|사자들은 햇볕 아래에서 자고 있어서 아무것도 안 했어요.
My favorite animal was the baby elephant.|제가 제일 좋아한 동물은 아기 코끼리였어요.
It sprayed water with its trunk and made everyone laugh.|아기 코끼리가 코로 물을 뿌려서 모두 웃었어요.`, `
가족이 동물원에 간 날은?|글쓴이의 생일|어린이날,방학 첫날,주말 아무 날
사자들은 무엇을 하고 있었나요?|햇볕 아래에서 자고 있었다|고기를 먹고 있었다,뛰어다니고 있었다,물을 마시고 있었다
글쓴이가 제일 좋아한 동물은?|아기 코끼리|기린,원숭이,사자`),
    R('117화 · A Card for Mom', `
Next Sunday is Mother's Day.|다음 일요일은 어머니날이에요.
I don't have much money, so I decided to make a card.|돈이 많지 않아서 카드를 만들기로 했어요.
I drew flowers on the front with my best crayons.|저는 제일 좋은 크레용으로 앞면에 꽃을 그렸어요.
Inside, I wrote, "Thank you for making breakfast every day."|안에는 "날마다 아침을 만들어 주셔서 고마워요."라고 썼어요.
I hid the card under my bed so Mom wouldn't see it.|엄마가 못 보게 카드를 침대 밑에 숨겼어요.
On Sunday morning, I gave it to her with a cup of tea.|일요일 아침에 차 한 잔과 함께 카드를 드렸어요.
She hugged me and put the card on the fridge.|엄마는 저를 안아 주시고 카드를 냉장고에 붙이셨어요.`, `
글쓴이가 카드를 만든 까닭은?|돈이 많지 않아서|학교 숙제라서,엄마가 부탁해서,카드를 좋아해서
카드 안에 쓴 고마운 일은?|날마다 아침을 만들어 주는 것|숙제를 도와주는 것,선물을 사 주는 것,학교에 데려다주는 것
엄마는 카드를 어디에 붙였나요?|냉장고|현관문,책상,거울`),
    R('118화 · The Big Puddle', `
After the rain, there was a big puddle in front of our school.|비가 온 뒤 학교 앞에 커다란 물웅덩이가 생겼어요.
Everyone walked around it carefully.|모두 조심조심 돌아서 걸어갔어요.
But my friend Leo wanted to jump over it.|그런데 친구 레오는 그 위를 뛰어넘고 싶어 했어요.
He ran, jumped, and landed right in the middle!|레오는 달려와서 뛰었는데 한가운데에 떨어졌어요!
Water splashed everywhere, and his pants were completely wet.|물이 사방으로 튀고 레오의 바지가 흠뻑 젖었어요.
Leo started laughing, so we all laughed too.|레오가 웃기 시작해서 우리도 다 같이 웃었어요.
The school nurse gave him some dry clothes to wear.|보건 선생님이 레오에게 갈아입을 마른 옷을 주셨어요.`, `
물웅덩이는 어디에 있었나요?|학교 앞|공원 안,집 앞,버스 정류장
레오는 어떻게 됐나요?|웅덩이 한가운데에 떨어졌다|웅덩이를 넘었다,돌아서 갔다,넘어져 다쳤다
레오에게 마른 옷을 준 사람은?|보건 선생님|담임 선생님,엄마,친구`),
    R('119화 · Dumplings with Grandma', `
Every New Year, my grandma makes dumplings for the whole family.|해마다 설날이면 할머니는 온 가족을 위해 만두를 빚으세요.
This year, she let me help her for the first time.|올해는 처음으로 저도 돕게 해 주셨어요.
We mixed meat, tofu, and vegetables in a big bowl.|우리는 큰 그릇에 고기와 두부, 채소를 섞었어요.
Then I put a spoonful of filling in each wrapper.|그다음 만두피마다 소를 한 숟가락씩 넣었어요.
My dumplings were not pretty, and some of them broke.|제 만두는 예쁘지 않았고 몇 개는 터졌어요.
Grandma said, "It doesn't matter. They will still taste good."|할머니는 "괜찮아. 그래도 맛있을 거야."라고 하셨어요.
She was right. They were the best dumplings I've ever eaten.|할머니 말씀이 맞았어요. 제가 먹어 본 만두 중에 제일 맛있었어요.`, `
할머니는 언제 만두를 빚나요?|해마다 설날|생일마다,주말마다,추석에만
만두소에 들어간 것이 아닌 것은?|김치|고기,두부,채소
글쓴이의 만두는 어땠나요?|예쁘지 않았고 몇 개는 터졌다|아주 예뻤다,너무 짰다,크기가 다 같았다`),
    R('120화 · My Favorite Tree', `
There is a big old tree near my house.|우리 집 근처에 크고 오래된 나무가 있어요.
In spring, it has small white flowers.|봄에는 작고 하얀 꽃이 피어요.
In summer, I read books in its cool shade.|여름에는 시원한 그늘에서 책을 읽어요.
In autumn, its leaves turn bright orange.|가을에는 잎이 밝은 주황색으로 물들어요.
In winter, birds sit on its bare branches.|겨울에는 앙상한 가지에 새들이 앉아요.
Last week, I measured it with my arms, and it took three of us to hug it.|지난주 팔로 재 보니 세 사람이 손을 잡아야 안을 수 있었어요.
I hope it stays there forever.|그 나무가 언제까지나 그 자리에 있으면 좋겠어요.`, `
봄에 나무에는 무엇이 피나요?|작고 하얀 꽃|빨간 열매,노란 꽃,분홍 꽃
여름에 글쓴이가 나무 그늘에서 하는 일은?|책 읽기|낮잠 자기,그림 그리기,공놀이
나무를 안으려면 몇 사람이 필요했나요?|세 사람|두 사람,다섯 사람,한 사람`),
    R('121화 · The Magic Trick', `
My uncle can do amazing magic tricks.|우리 삼촌은 놀라운 마술을 할 수 있어요.
At my cousin's party, he showed us a coin.|사촌 생일 파티에서 삼촌이 동전 하나를 보여 줬어요.
He closed his hand, and the coin disappeared!|손을 쥐었더니 동전이 사라졌어요!
Then he took it out of my ear.|그러고는 제 귀에서 동전을 꺼냈어요.
Everyone clapped, and I asked him to teach me.|모두 손뼉을 쳤고 저는 가르쳐 달라고 했어요.
He said, "A magician never tells his secrets."|삼촌은 "마술사는 비밀을 절대 말하지 않아."라고 했어요.
But later, he quietly showed me how to do it.|하지만 나중에 몰래 방법을 보여 줬어요.`, `
삼촌이 보여 준 것은?|동전|카드,꽃,토끼
동전은 어디에서 다시 나왔나요?|글쓴이의 귀|삼촌 주머니,모자 속,케이크 안
나중에 삼촌이 한 일은?|몰래 방법을 보여 줬다|다른 마술을 했다,집에 갔다,동전을 줬다`),
    R('122화 · The Funny Hat', `
For the school costume day, I wanted to wear something special.|학교 분장의 날에 저는 특별한 걸 입고 싶었어요.
I didn't have a costume, so I made a hat out of a cardboard box.|분장 옷이 없어서 종이 상자로 모자를 만들었어요.
I painted it green and added two paper eyes on top.|모자를 초록색으로 칠하고 위에 종이 눈 두 개를 붙였어요.
It looked like a frog, but my little brother said it looked like a cucumber.|개구리처럼 보였는데 남동생은 오이 같다고 했어요.
At school, everyone wanted to try it on.|학교에서는 모두 한 번씩 써 보고 싶어 했어요.
My teacher gave me a prize for the most creative costume.|선생님은 가장 창의적인 분장상을 주셨어요.
Now the frog hat sits on my shelf, and I smile every time I see it.|이제 개구리 모자는 제 선반 위에 있고, 볼 때마다 웃음이 나요.`, `
모자는 무엇으로 만들었나요?|종이 상자|천,플라스틱,나뭇잎
남동생은 모자가 무엇 같다고 했나요?|오이|개구리,나무,버섯
글쓴이가 받은 상은?|가장 창의적인 분장상|1등상,인기상,개근상`)
  ] });
})();
