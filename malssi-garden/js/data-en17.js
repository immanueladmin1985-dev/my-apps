// 영어 B1 핵심 낱말 보강 넷째 묶음 (말씨정원). CEFR-J 낱말 목록에서 아직 빠진 B1 낱말을 주제별로 채웠다.
// 줄 형식은 data-en3.js 와 같다: 낱말|한글 발음|뜻|그림 글자 / 문장: 낱말=뜻/…|한국어 뜻. 발음기호는 data-en-ipa.js 에 넣는다
(function () {
  var U = window.LANGS.en.units;
  function lastOf(lv) { var at = -1; U.forEach(function (u, k) { if (u.level === lv) at = k; }); return at; }
  function after(lv, list) { var at = lastOf(lv); if (at < 0) at = U.length - 1; U.splice.apply(U, [at + 1, 0].concat(list)); }
  after('B1', [
  { title: "B1 · 일과 과정 말", level: 'B1', stages: [
    { title: "B1 일이 되어 가는 과정", items: `
development|디벨럽먼트|발달·개발|📈
process|프라세스|과정|🔄
construction|컨스트럭션|건설|🏗️
movement|무브먼트|움직임·운동|🏃
advancement|어드밴스먼트|발전·승진|📈
preparation|프레퍼레이션|준비|🧺`, sents: `
the/new/school=학교/is/under/construction=건설|새 학교는 공사 중이에요` },
    { title: "B1 자리와 단계", items: `
term|텀|학기·용어|📅
session|세션|시간·회기|🕒
status|스테이터스|상태·지위|📶
setting|세팅|설정·배경|⚙️
entry|엔트리|입장·참가|🚪
access|액세스|접근·이용|🔑`, sents: `
you/need=필요하다/a/password=비밀번호/for/access=접근|들어가려면 비밀번호가 필요해요` },
    { title: "B1 연결과 관계", items: `
connection|커넥션|연결·관계|🔗
link|링크|연결·고리|🔗
network|네트워크|망·인맥|🕸️
agreement|어그리먼트|동의·합의|🤝
combination|캄비네이션|결합·조합|🧩
arrangement|어레인지먼트|배치·준비|🗂️`, sents: `
my/internet=인터넷/connection=연결/is/slow=느린|인터넷 연결이 느려요` },
    { title: "B1 조직과 단체", items: `
organization|오거니제이션|조직·단체|🏢
foundation|파운데이션|재단·토대|🧱
firm|펌|회사·단단한|🏢
mission|미션|임무|🎯
duty|듀티|의무·세금|📋
capacity|커패서티|수용량·능력|🧪`, sents: `
the/hall=홀/has/a/capacity=수용 인원/of/500|그 홀은 500명이 들어가요` },
    { title: "B1 돈과 수치", items: `
finance|파이낸스|금융·재정|🏦
property|프라퍼티|재산·부동산|🏠
total|토우털|합계·전체의|🧮
percent|퍼센트|퍼센트|💯
gain|게인|얻다·이익|📈
reward|리워드|보상|🎁`, sents: `
the/total=합계/is/fifty/dollars|합계는 50달러예요` }
  ] },
  { title: "B1 · 사람과 사회 더 4", level: 'B1', stages: [
    { title: "B1 사회 문제", items: `
violence|바이얼런스|폭력|👊
protection|프러텍션|보호|🛡️
assistance|어시스턴스|도움·지원|🤝
guidance|가이던스|안내·지도|🧭
sacrifice|새크러파이스|희생·희생하다|🕯️
existence|이그지스턴스|존재|🌍`, sents: `
they/need=필요하다/financial=재정의/assistance=지원|그들은 재정 지원이 필요해요` },
    { title: "B1 사람과 무리", items: `
individual|인디비주얼|개인·개인의|👤
mass|매스|대량·덩어리|👥
bunch|번치|송이·무리|💐
spectator|스펙테이터|관중|👀
teen|틴|십 대|🧑
buddy|버디|친구|🤝`, sents: `
a/bunch=송이/of/flowers=꽃|꽃 한 다발` },
    { title: "B1 역사와 종교 더", items: `
saint|세인트|성인(聖人)|😇
bishop|비숍|주교|⛪
gospel|가스펄|복음|📖
warrior|워리어|전사|⚔️
slavery|슬레이버리|노예 제도|⛓️
colony|칼러니|식민지·군체|🗺️`, sents: `
the/warrior=전사/carried=들고 다녔다/a/sword=검|전사는 검을 들고 다녔어요` },
    { title: "B1 땅과 동물 더", items: `
agriculture|애그리컬처|농업|🌾
bull|불|황소|🐂
buffalo|버펄로우|물소|🐃
horn|혼|뿔·경적|📯
mud|머드|진흙|🟫
dirt|더트|흙·먼지|🟤`, sents: `
the/bull=황소/has/big=큰/horns=뿔|황소는 뿔이 커요` },
    { title: "B1 무기와 싸움", items: `
sword|소드|검|🗡️
bomb|밤|폭탄|💣
bullet|불릿|총알|🔫
tank|탱크|탱크·물통|🛢️
combat|캄뱃|전투|⚔️
defeat|디피트|패배·이기다|🏳️`, sents: `
our/team=팀/suffered=겪었다/a/defeat=패배|우리 팀이 졌어요` }
  ] },
  { title: "B1 · 마음과 생각 더 4", level: 'B1', stages: [
    { title: "B1 마음가짐", items: `
reality|리앨러티|현실|🌍
impression|임프레션|인상|👀
fantasy|팬터시|환상|🦄
humor|휴머|유머|😄
charm|참|매력|✨
goodness|굿니스|선량함|😇`, sents: `
she/has/a/great/sense/of/humor=유머|그녀는 유머 감각이 좋아요` },
    { title: "B1 판단하는 형용사", items: `
positive|파저티브|긍정적인|➕
effective|이펙티브|효과적인|✅
potential|퍼텐셜|가능성 있는·잠재력|🌱
serious|시리어스|심각한·진지한|😐
stupid|스투피드|어리석은|🤦
insane|인세인|제정신이 아닌|🤪`, sents: `
stay=유지하다/positive=긍정적인|긍정적으로 지내요` },
    { title: "B1 몸과 정신", items: `
spiritual|스피리추얼|정신의·영적인|🕊️
psychological|사이컬라지컬|심리적인|🧠
cognitive|칵니티브|인지의|🧠
athletic|애쓸레틱|운동 신경이 좋은|🏃
pregnancy|프레그넌시|임신|🤰
syndrome|신드로움|증후군|🩺`, sents: `
he/is/very/athletic=운동 잘하는|그는 운동을 아주 잘해요` },
    { title: "B1 바람과 의지", items: `
intend|인텐드|~할 작정이다|🎯
aim|에임|목표·겨누다|🎯
urge|어지|촉구하다·충동|❗
dare|데어|감히 ~하다|😤
bless|블레스|축복하다|🙏
owe|오우|빚지다|💸`, sents: `
I/owe=빚지다/you/ten/dollars|너한테 10달러 빚졌어` },
    { title: "B1 놀라운 일", items: `
miracle|미러클|기적|✨
tragedy|트래저디|비극|🎭
chaos|케이아스|혼돈|🌀
paradise|패러다이스|낙원|🏝️
monster|몬스터|괴물|👹
beast|비스트|짐승|🐗`, sents: `
it/was/a/miracle=기적/that/no/one=아무도/was/hurt=다친|아무도 안 다친 건 기적이었어요` }
  ] },
  { title: "B1 · 물건과 기술 더 4", level: 'B1', stages: [
    { title: "B1 기기와 화면 더", items: `
app|앱|앱|📱
application|애플러케이션|지원서·앱|📝
server|서버|서버·종업원|🖥️
interface|인터페이스|화면 구성·접점|🖱️
filter|필터|거름망·걸러 내다|☕
logo|로우고우|로고|🔣`, sents: `
I/downloaded=내려받았다/a/new/app=앱|새 앱을 받았어요` },
    { title: "B1 공구와 물건 더", items: `
screw|스크루|나사·조이다|🔩
pump|펌프|펌프|⛽
hose|호우즈|호스|🚿
valve|밸브|밸브|🔧
pole|포울|막대기·극|🧭
cage|케이지|우리·새장|🦜`, sents: `
the/bird=새/is/in/the/cage=새장|새가 새장 안에 있어요` },
    { title: "B1 탈것과 이동", items: `
railroad|레일로우드|철도|🛤️
rail|레일|철도·난간|🛤️
motorcycle|모우터사이클|오토바이|🏍️
aviation|에이비에이션|항공|✈️
vessel|베설|배·혈관|🚢
exit|엑싯|출구·나가다|🚪`, sents: `
where/is/the/exit=출구|출구가 어디예요?` },
    { title: "B1 글과 기록", items: `
quotation|쿼우테이션|인용·견적|💬
signature|시그너처|서명|✍️
copyright|카피라이트|저작권|©️
recording|리코딩|녹음·녹화|🎙️
documentary|다큐멘터리|다큐멘터리|🎬
announcement|어나운스먼트|발표·안내 방송|📢`, sents: `
please=부디/listen=듣다/to/the/announcement=안내 방송|안내 방송을 잘 들어 주세요` },
    { title: "B1 모양과 공간 더", items: `
edge|에지|가장자리|📐
angle|앵글|각도|📐
gap|갭|틈·차이|↔️
loop|루프|고리·고리 모양|➰
outer|아우터|바깥의|⭕
upper|어퍼|위쪽의|⬆️`, sents: `
don't/stand=서다/near/the/edge=가장자리|가장자리에 서지 마세요` }
  ] },
  { title: "B1 · 자주 쓰는 동사·형용사 9", level: 'B1', stages: [
    { title: "B1 다루고 이끌다", items: `
treat|트리트|대하다·치료하다|🤲
conduct|컨덕트|실시하다·지휘하다|🎼
register|레지스터|등록하다|📝
proceed|프러시드|계속하다·나아가다|⏩
enable|이네이블|가능하게 하다|✅
encounter|인카운터|마주치다|👋`, sents: `
please=부디/register=등록하다/online=온라인으로|온라인으로 등록해 주세요` },
    { title: "B1 붙이고 터지다", items: `
stick|스틱|붙이다·막대기|🪵
slip|슬립|미끄러지다|🍌
burst|버스트|터지다|💥
crush|크러시|으깨다|🫳
scratch|스크래치|긁다|🐾
twist|트위스트|비틀다|🌀`, sents: `
be/careful=조심하는/don't/slip=미끄러지다|미끄러지지 않게 조심해요` },
    { title: "B1 크기와 정도 형용사", items: `
entire|인타이어|전체의|💯
various|베리어스|여러 가지의|🌈
numerous|뉴머러스|많은|🔢
considerable|컨시더러블|상당한|📈
substantial|서브스탠셜|상당한|📈
sufficient|서피션트|충분한|👌`, sents: `
I/spent=보냈다/the/entire=전체의/day/at/home|하루 종일 집에 있었어요` },
    { title: "B1 앞뒤와 처음", items: `
previous|프리비어스|이전의|⏪
initial|이니셜|처음의·머리글자|1️⃣
current|커런트|현재의·흐름|📍
former|포머|이전의·예전의|⏪
annual|애뉴얼|해마다의|📅
immediate|이미디어트|즉각적인|⚡`, sents: `
she/is/a/former=이전의/teacher|그녀는 예전에 선생님이었어요` },
    { title: "B1 생활 형용사 더", items: `
capable|케이퍼블|~할 수 있는|💪
unable|언에이블|~할 수 없는|🚫
unexpected|언익스펙티드|뜻밖의|😲
unfortunate|언포처넛|불운한|🍂
occasional|어케이저널|가끔의|🕰️
protective|프러텍티브|보호하는|🛡️`, sents: `
I'm/unable=할 수 없는/to/come/today|오늘은 갈 수 없어요` }
  ] }
  ]);
})();
