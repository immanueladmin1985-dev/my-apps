// 마을 이야기 읽기 열셋째 묶음 (말씨정원, 영어): B2 이야기 8편(139~146화).
// 앞 이야기(1~138화)와 겹치지 않는 사회·생활 주제로 직접 썼다. 형식은 data-read.js 와 같다.
// text 한 줄: 문장|뜻 / q 한 줄: 질문|정답|오답,오답,오답
(function () {
  function R(title, text, q) { return { title: title, text: text, q: q }; }

  window.LANGS.en.units.push({ title: '읽기 · B2 깊이 읽기', level: 'RD', stages: [
    R('139화 · Too Many Visitors', `
After a travel blogger praised our village, tourists began arriving by the busload.|한 여행 블로거가 우리 마을을 칭찬한 뒤로 관광객이 버스로 몰려오기 시작했어요.
At first, shop owners were delighted by the sudden rise in business.|처음엔 가게 주인들이 갑자기 늘어난 장사에 무척 기뻐했어요.
Soon, however, residents struggled to find parking, and the narrow streets were blocked.|하지만 곧 주민들은 주차할 곳을 찾기 힘들어졌고 좁은 길은 꽉 막혔어요.
Some visitors walked into private gardens to take photos.|어떤 방문객은 사진을 찍으려고 남의 정원에 들어가기도 했어요.
The village council decided not to ban tourists but to manage them better.|마을 의회는 관광객을 막는 대신 더 잘 관리하기로 했어요.
They introduced a reservation system and built a parking area outside the village.|예약 제도를 도입하고 마을 밖에 주차장을 지었어요.
Now there are fewer visitors at once, and both residents and tourists seem happier.|이제 한꺼번에 오는 방문객이 줄었고, 주민과 관광객 모두 더 만족하는 듯해요.`, `
관광객이 늘어난 계기는?|여행 블로거의 칭찬|텔레비전 광고,새 기차역,축제
의회가 내린 결정은?|관광객을 막지 않고 더 잘 관리하기|관광객을 모두 막기,입장료를 크게 올리기,가게 문을 닫기
의회가 새로 만든 것은?|예약 제도와 마을 밖 주차장|새 호텔,관광 안내소,기념품 가게`),
    R('140화 · The Happy Accident', `
Dr. Lee had spent two years trying to create a stronger glue.|이 박사는 더 강한 접착제를 만들려고 2년을 보냈어요.
Her latest mixture was a complete failure: it barely stuck to anything.|최근 만든 혼합물은 완전히 실패였어요. 거의 아무 데도 붙지 않았거든요.
Frustrated, she left a sample on her desk and went home.|실망한 그녀는 견본을 책상에 두고 집에 갔어요.
The next morning, her assistant used it to stick a note to the wall.|다음 날 아침 조수가 그걸로 쪽지를 벽에 붙였어요.
The note stayed in place, yet it came off easily without leaving a mark.|쪽지는 잘 붙어 있었지만 자국 없이 쉽게 떨어졌어요.
Dr. Lee realized that her "failure" might be useful for removable labels.|이 박사는 자신의 "실패작"이 떼었다 붙이는 이름표에 쓸모 있을지도 모른다는 걸 깨달았어요.
The product became a bestseller, and she now encourages students to look closely at their mistakes.|그 제품은 큰 인기를 얻었고, 그녀는 이제 학생들에게 실수를 자세히 들여다보라고 권해요.`, `
이 박사가 만들려던 것은?|더 강한 접착제|새 종이,튼튼한 상자,빠른 잉크
실패한 혼합물의 특징은?|잘 붙지만 자국 없이 쉽게 떨어진다|아주 세게 붙는다,물에 녹는다,색이 변한다
이 박사가 학생들에게 권하는 것은?|실수를 자세히 들여다보기|실험을 빨리 끝내기,실수를 숨기기,혼자 연구하기`),
    R('141화 · Coming Home', `
For decades, young people left our village for jobs in the city.|수십 년 동안 젊은이들은 일자리를 찾아 마을을 떠나 도시로 갔어요.
By last year, the school had only twelve students, and many houses stood empty.|작년에는 학교에 학생이 열두 명뿐이었고 빈집도 많았어요.
Then a few people in their thirties decided to move back.|그러다 삼십 대 몇 명이 돌아오기로 했어요.
They could work remotely, and they wanted a quieter life for their children.|그들은 원격으로 일할 수 있었고, 아이들에게 더 조용한 삶을 주고 싶었어요.
One couple turned an old house into a bakery, and another opened a small design studio.|한 부부는 낡은 집을 빵집으로 바꿨고, 다른 사람은 작은 디자인 작업실을 열었어요.
Their success encouraged others, and the school now has thirty students.|그들이 잘되자 다른 사람들도 용기를 냈고, 이제 학교에는 학생이 서른 명이에요.
The older residents say the village feels alive again.|나이 든 주민들은 마을이 다시 살아난 것 같다고 말해요.`, `
작년 학교의 학생 수는?|열두 명|서른 명,다섯 명,백 명
젊은 사람들이 돌아올 수 있었던 까닭은?|원격으로 일할 수 있어서|마을에 공장이 생겨서,집값이 올라서,학교가 새로 지어져서
지금 학교의 학생 수는?|서른 명|열두 명,스무 명,쉰 명`),
    R('142화 · Lost in Translation', `
Our village has a sister city in Spain, and last spring its mayor came to visit.|우리 마을은 스페인에 자매도시가 있는데, 지난봄 그 도시 시장이 방문했어요.
Our mayor, who doesn't speak Spanish, decided to use a translation app for his welcome speech.|스페인어를 못 하는 우리 시장은 환영 연설에 번역 앱을 쓰기로 했어요.
He meant to say, "We are proud to welcome you to our humble village."|그는 "누추한 우리 마을에 모시게 되어 자랑스럽습니다."라고 말하려 했어요.
Unfortunately, the app turned it into something like "We are proud of our poor, small cows."|안타깝게도 앱은 그걸 "우리의 가난하고 작은 소들이 자랑스럽습니다" 비슷하게 바꿔 버렸어요.
The Spanish guests looked confused for a moment and then burst out laughing.|스페인 손님들은 잠시 어리둥절해하다가 웃음을 터뜨렸어요.
Fortunately, the visiting mayor had a great sense of humor and asked to meet the cows.|다행히 방문한 시장은 유머 감각이 뛰어나서 그 소들을 만나 보고 싶다고 했어요.
Since then, the two villages have exchanged a photo of a cow every year as a friendly joke.|그 뒤로 두 마을은 다정한 농담으로 해마다 소 사진을 주고받아요.`, `
자매도시는 어느 나라에 있나요?|스페인|멕시코,이탈리아,프랑스
번역 앱이 바꾼 문장에 나온 동물은?|소|양,말,닭
그 뒤로 두 마을이 해마다 주고받는 것은?|소 사진|편지,치즈,선물 상자`),
    R('143화 · A Week of Silence', `
Fox signed up for a retreat where guests don't speak for seven days.|여우는 손님들이 이레 동안 말을 하지 않는 수련 모임에 등록했어요.
He talked a lot in daily life, so his friends bet he would quit by the second day.|여우는 평소 말이 많아서 친구들은 그가 이틀째에 그만둘 거라고 내기를 했어요.
The first days were difficult; he kept wanting to comment on everything.|처음 며칠은 힘들었어요. 무슨 일이든 한마디씩 하고 싶어졌거든요.
Gradually, he began to notice sounds he usually ignored, like wind and distant birds.|차츰 바람 소리나 먼 새소리처럼 평소 흘려듣던 소리가 들리기 시작했어요.
He also realized how often he spoke without really listening to others.|자기가 얼마나 자주 남의 말을 제대로 듣지 않고 말했는지도 깨달았어요.
When the week ended, his first words were a quiet "thank you" to the cook.|한 주가 끝나자 그의 첫마디는 요리사에게 건넨 조용한 "고맙습니다"였어요.
His friends say he still talks a lot, but now he listens much better.|친구들은 그가 여전히 말이 많지만 이제 훨씬 잘 들어 준다고 해요.`, `
수련 모임에서 지켜야 하는 것은?|이레 동안 말하지 않기|이레 동안 굶기,휴대폰 쓰지 않기,잠을 줄이기
친구들이 내기한 내용은?|여우가 이틀째에 그만둘 것|여우가 끝까지 해낼 것,여우가 살이 빠질 것,여우가 다시 갈 것
여우가 깨달은 것은?|남의 말을 제대로 듣지 않고 말했다는 것|말을 너무 적게 했다는 것,요리를 못한다는 것,새소리를 싫어한다는 것`),
    R('144화 · Saving the Village Records', `
Last summer, heavy rain flooded the basement of the old town hall.|지난여름 폭우로 옛 마을 회관 지하실이 물에 잠겼어요.
Down there were boxes of village records going back two hundred years.|그곳에는 이백 년 전까지 거슬러 올라가는 마을 기록 상자들이 있었어요.
Birth certificates, old maps, and letters were soaked and starting to fall apart.|출생 기록, 옛 지도, 편지들이 흠뻑 젖어 부서지기 시작했어요.
Volunteers worked day and night, carefully drying each page with fans and paper towels.|자원봉사자들은 밤낮으로 선풍기와 종이 수건으로 한 장씩 조심스럽게 말렸어요.
A university sent experts who showed them how to freeze the wettest documents to prevent mold.|한 대학은 전문가를 보내 가장 젖은 문서는 곰팡이가 피지 않게 얼리는 법을 알려 줬어요.
In the end, they saved more than ninety percent of the records.|결국 그들은 기록의 90퍼센트 넘게 살려 냈어요.
Every page has now been scanned, so the village's history will never be lost again.|이제 모든 장을 스캔해 두어서 마을의 역사는 다시는 사라지지 않을 거예요.`, `
기록이 있던 곳은?|옛 마을 회관 지하실|도서관 창고,학교 교실,교회 다락방
전문가들이 알려 준 방법은?|가장 젖은 문서를 얼리기|햇볕에 말리기,새로 복사하기,버리기
구해 낸 기록은 얼마나 되나요?|90퍼센트 넘게|절반쯤,10퍼센트,하나도 없었다`),
    R('145화 · The Gap Year', `
After high school, Rabbit decided to take a year off before starting university.|고등학교를 마친 토끼는 대학에 가기 전에 한 해를 쉬기로 했어요.
Her parents worried that she would lose motivation and never go back to studying.|부모님은 토끼가 의욕을 잃고 다시는 공부하지 않을까 걱정했어요.
She spent six months working on farms in New Zealand in exchange for food and a bed.|토끼는 먹을 것과 잠자리를 받는 대신 여섯 달 동안 뉴질랜드 농장에서 일했어요.
Then she volunteered at a school in Vietnam, teaching English to young children.|그다음엔 베트남의 한 학교에서 어린아이들에게 영어를 가르치는 자원봉사를 했어요.
She learned to solve problems on her own and discovered how much she enjoyed teaching.|혼자 문제를 해결하는 법을 배웠고 자기가 가르치는 일을 얼마나 좋아하는지 알게 됐어요.
When she returned, she changed her major from business to education.|돌아온 뒤 토끼는 전공을 경영학에서 교육학으로 바꿨어요.
Her parents now admit that the year away helped her find her direction.|부모님은 이제 그 한 해가 토끼가 방향을 찾는 데 도움이 됐다고 인정해요.`, `
부모님이 걱정한 것은?|토끼가 의욕을 잃고 공부를 다시 안 할 것|토끼가 다칠 것,돈이 많이 들 것,토끼가 외국에 살 것
토끼가 베트남에서 한 일은?|어린아이들에게 영어 가르치기|농장에서 일하기,식당에서 일하기,여행 안내하기
토끼가 바꾼 전공은?|경영학에서 교육학으로|교육학에서 경영학으로,영어에서 수학으로,농업에서 교육학으로`),
    R('146화 · My Grandmother\'s Words', `
My grandmother grew up on a small island and speaks a dialect that few people understand today.|할머니는 작은 섬에서 자라셔서 지금은 알아듣는 사람이 거의 없는 사투리를 쓰세요.
When I was little, I thought her words sounded strange and old-fashioned.|어릴 땐 할머니 말씀이 이상하고 옛날식으로 들렸어요.
Last year, I learned in class that many local dialects are disappearing.|작년에 수업에서 많은 지역 사투리가 사라지고 있다는 걸 배웠어요.
So I began recording my grandmother as she told stories from her childhood.|그래서 할머니가 어린 시절 이야기를 들려주실 때 녹음하기 시작했어요.
Some words had no exact translation, like a word for the smell of the sea after rain.|비 온 뒤 바다 냄새를 뜻하는 말처럼 딱 맞게 옮길 수 없는 낱말도 있었어요.
With her help, I made a small dictionary of over three hundred words.|할머니의 도움으로 낱말 삼백 개가 넘는 작은 사전을 만들었어요.
I gave a copy to the island library, and now teachers there use it in their classes.|섬 도서관에 한 부를 드렸고, 이제 그곳 선생님들이 수업에 쓰고 있어요.`, `
글쓴이가 할머니를 녹음한 까닭은?|지역 사투리가 사라지고 있다는 걸 알아서|숙제를 내야 해서,할머니가 부탁해서,노래를 배우려고
딱 맞게 옮길 수 없던 낱말의 예는?|비 온 뒤 바다 냄새를 뜻하는 말|섬 이름,할머니 이름,생선 이름
글쓴이가 만든 사전의 낱말 수는?|삼백 개가 넘는다|백 개쯤,오십 개,천 개가 넘는다`)
  ] });
})();
