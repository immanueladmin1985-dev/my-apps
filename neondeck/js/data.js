/* 게임 내용: 카드, 단골, 야식, 간판, 물건, 구역 주인, 사건, 시작 덱.
   설명 글은 효과 값에서 만들어지므로, 숫자를 고치면 글도 같이 바뀝니다. */
'use strict';
const bat=w=>{const c=w.charCodeAt(w.length-1)-44032;return c>=0&&c<11172?c%28:0};
const josa=(w,a,b)=>w+(bat(w)?a:b);
const SU={s:['♠',0,'스페이드'],h:['♥',1,'하트'],c:['♣',2,'클로버'],d:['♦',3,'다이아']},RED={h:1,d:1};
const rk=v=>({11:'J',12:'Q',13:'K',14:'A'}[v]||String(v));
const cv=c=>c.v===14?11:c.v>10?10:c.v;
/* 족보: 칩, 배수, 레벨마다 오르는 칩, 배수, 이름 */
const HT={hi:[5,1,10,1,'하이 카드'],pair:[12,2,15,1,'페어'],two:[24,2,20,1,'투 페어'],three:[32,3,22,2,'트리플'],st:[34,4,28,3,'스트레이트'],fl:[36,4,18,2,'플러시'],full:[45,4,26,2,'풀 하우스'],four:[60,7,32,3,'포카드'],sf:[100,9,40,4,'스트레이트 플러시'],five:[130,12,36,3,'파이브 카드'],fh:[150,14,42,4,'플러시 하우스'],ff:[170,16,50,4,'플러시 파이브']};
const HN=Object.keys(HT),SECRET=['five','fh','ff'],NORM=HN.filter(h=>!SECRET.includes(h)),hk=n=>HT[n][4];
const BASE=[250,700,1700,3900,8200,15500,27000,44000];
const base=a=>a<=8?BASE[Math.max(1,a)-1]:BASE[7]*Math.pow(2.6+.35*(a-8),a-8);
const NIGHTS=8;

const EN={bonus:['양념 카드','+30 칩','양념'],mult:['매운 카드','+4 배수','매운맛'],wild:['모둠 카드','모든 문양으로 쳐요','모둠'],glass:['얼음 카드','×2 배수, 득점 뒤 1/4 확률로 녹아 없어져요','얼음'],steel:['무쇠 카드','손에 남아 있으면 ×1.5 배수','무쇠'],stone:['조약돌 카드','+50 칩, 숫자와 문양 없이 항상 득점해요','조약돌'],gold:['금박 카드','이겼을 때 손에 있으면 +3냥','금박'],lucky:['뽑기 카드','1/5 확률로 +20 배수, 1/15 확률로 +15냥','뽑기']};
const ED={foil:['야광','+50 칩'],holo:['네온','+10 배수'],poly:['오로라','×1.5 배수'],neg:['그림자','자리를 차지하지 않아요']};
const SL={gold:['금 도장','득점할 때 +3냥'],red:['빨간 도장','이 카드의 효과가 한 번 더 나와요'],blue:['파란 도장','이겼을 때 손에 있으면 마지막 족보의 간판을 받아요'],purple:['보라 도장','바꾸면 야식을 받아요']};
const RN={C:'보통',U:'귀한',R:'희귀',L:'전설'};

/* ---------- 무리와 짝꿍 ---------- */
const GR={
 food:{n:'먹자',c:'#e9a23b',t:['+40 칩','+150 칩'],f:(x,l)=>x.C(l>1?150:40)},
 craft:{n:'장인',c:'#c9814f',t:['강화 카드가 득점할 때마다 +3 배수','강화 카드가 득점할 때마다 +8 배수'],oc:(c,x,l)=>c.e&&x.M(l>1?8:3)},
 road:{n:'길손',c:'#4f9fd0',t:['바꾸기 +1','바꾸기 +1, 내기 +1']},
 sound:{n:'소리',c:'#2fb5a5',t:['+6 배수','+6 배수, ×1.5 배수'],f:(x,l)=>{x.M(6);if(l>1)x.X(1.5)}},
 trade:{n:'장사',c:'#8fb04c',t:['이길 때마다 +2냥','이길 때마다 +6냥']},
 night:{n:'밤손',c:'#e5533d',t:['마지막 내기에 ×1.5 배수','마지막 내기에 ×2.5 배수'],f:(x,l)=>S.hands===1&&x.X(l>1?2.5:1.5)}
};
const PAIRS=[['skewer','cat','생선 한 점','m',12],['dumpling','tofu','뜨끈한 국물','c',80],['taxi','dj','심야 방송','x',1.5],['tailor','cloth','맞춤옷','x',1.5],['watch','metron','정확한 박자','x',1.5],['violin','piano','이중주','x',2],['rider','courier','새벽 배송','c',100],['fruit','flower','이웃 좌판','m',10],['boxer','insure','든든한 보험','m',15],['owl','janitor','밤 근무','x',1.5],['neon','paint','새 간판','c',120],['magic','mask','거리 공연','x',1.5]];

/* ---------- 단골 효과 만들기 ---------- */
const ns=c=>c.e!=='stone';
const r2=n=>+(+n).toFixed(2);
const et=(k,n)=>({c:`+${n} 칩`,m:`+${n} 배수`,x:`×${n} 배수`,g:`+${n}냥`})[k];
const ap=(x,k,n)=>{if(k==='c')x.C(n);else if(k==='m')x.M(n);else if(k==='x')x.X(n);else x.G(n)};
/* 조건: 낸 손 전체 */
const has5=h=>({t:`${josa(hk(h),'이','가')} 들어 있으면`,f:x=>x.con.has(h)}),always={t:'',f:()=>1};
/* 조건: 카드 한 장 */
const suit=s=>({t:`${SU[s][0]} 카드`,f:c=>su(c,s)}),num=(t,...v)=>({t:`${t}`,f:c=>ns(c)&&v.includes(c.v)}),pic={t:'그림 카드',f:c=>isFace(c)},anyc={t:'카드',f:()=>1};
const enh=e=>({t:e?EN[e][0]:'강화 카드',f:c=>e?c.e===e:!!c.e});
const on=(q,k,n)=>({d:`${q.t} ${et(k,n)}`.trim(),f:(x,j)=>{if(q.f(x,j))ap(x,k,n)}});
const per=(q,k,n)=>({d:`${josa(q.t,'이','가')} 득점할 때마다 ${et(k,n)}`,oc:(c,x)=>{if(q.f(c))ap(x,k,n)}});
const held=(q,k,n)=>({d:`손에 남은 ${q.t}마다 ${et(k,n)}`,oh:(c,x)=>{if(q.f(c))ap(x,k,n)}});
const each=(t,fn,k,n)=>({d:()=>`${t}마다 ${k==='x'?`×${n} 배수씩 커져요`:et(k,n)}${S?` (지금 ${k==='x'?'×'+r2(1+n*fn()):'+'+r2(n*fn())})`:''}`,f:x=>{const v=fn();if(k==='x')x.X(r2(1+n*v));else if(v)ap(x,k,n*v)}});
/* 쌓이는 효과: ev 가 일어날 때마다 j.v 가 1씩 늘어납니다 */
const grow=(t,ev,k,n,o)=>{const g=Object.assign({d:j=>`${t} ${k==='x'?`×${n} 배수`:et(k,n)}씩 쌓여요 (지금 ${k==='x'?'×'+r2(1+n*(j.v||0)):et(k,r2(n*(j.v||0)))})`,f:(x,j)=>{const v=j.v||0;if(k==='x')x.X(r2(1+n*v));else if(v)ap(x,k,r2(n*v))}},o);Object.keys(ev).forEach(h=>{g[h]=(...a)=>{const j=a[a.length-1];j.v=(j.v||0)+(+ev[h](...a)||0)}});return g};
const again=(t,f)=>({d:`${t} 한 번 더 나와요`,rt:(c,x)=>f(c,x)?1:0});
const luck=(q,n,k,v)=>({d:`${q?josa(q.t,'이','가')+' 득점할 때마다 ':''}1/${n} 확률로 ${et(k,v)}`,[q?'oc':'f']:(a,b)=>{const x=q?b:a;if(q&&!q.f(a))return;if(!x.real)x.rnd=1;else if(chance(n))ap(x,k,v)}});
const st=(o,d)=>({d,stat:o});
const end=(t,f)=>({d:t,cl:f});
const mix=(...p)=>{const r={d:j=>p.map(q=>typeof q.d==='function'?q.d(j):q.d).filter(Boolean).join(', ')};
 ['f','oc','oh','p','dx','st','init','use','sell','rr','bw'].forEach(h=>{const l=p.filter(q=>q[h]);if(l.length)r[h]=(...a)=>l.forEach(q=>q[h](...a))});
 ['rt','cl'].forEach(h=>{const l=p.filter(q=>q[h]);if(l.length)r[h]=(...a)=>l.reduce((s,q)=>s+(q[h](...a)||0),0)});
 p.forEach(q=>{if(q.stat)r.stat=Object.assign(r.stat||{},q.stat)});return r};
const colors=x=>{const w=x.sc.filter(c=>c.e==='wild').length;return Math.min(4,new Set(x.sc.filter(c=>ns(c)&&c.e!=='wild').map(c=>c.s)).size+w)};

/* ---------- 단골 96명: 아이디, 이름, 등급, 값, 효과 ---------- */
const ROST={
food:[
 ['skewer','꼬치 할멈','C',4,per(num('2~5 카드',2,3,4,5),'m',3)],
 ['dumpling','만두 삼촌','C',3,on(always,'c',40)],
 ['cookie','쿠키 이모','C',5,{d:'판을 시작할 때 1/2 확률로 야식 1개를 받아요',st:()=>{if(chance(2)&&mkCn(rFood()))toast('쿠키 이모가 야식을 줬어요')}}],
 ['noodle','국수 이모','C',4,on(has5('st'),'c',100)],
 ['hotteok','호떡 청년','C',4,on({t:'판의 첫 내기에',f:()=>S.nhr===0},'m',13)],
 ['tofu','두부 영감','C',4,on({t:'3장 이하로 내면',f:x=>x.cs.length<=3},'c',75)],
 ['eggbread','계란빵 형','C',4,{d:'처음 득점하는 카드에 +35 칩',oc:(c,x)=>{if(c===x.sc[0])x.C(35)}}],
 ['carp','붕어빵 군','C',5,per(num('짝수 카드',2,4,6,8,10),'c',22)],
 ['soup','국밥 사장','U',6,grow('이길 때마다',{cl:()=>1},'c',25)],
 ['tea','찻집 주인','U',6,each('이번 판에 먹은 야식',()=>S.st.food,'m',2)],
 ['grill','숯불 장인','U',6,per(enh(),'c',45)],
 ['rice','주먹밥 옹','U',6,mix(st({hs:1},'손패 +1'),on(always,'c',20))],
 ['knife','칼질 숙수','U',6,mix({d:'판의 첫 바꾸기가 1장이면 그 카드를 덱에서 없애요',dx:(cs)=>{if(!S.dused&&cs.length===1){destroy(cs[0]);toast('카드를 다듬어 없앴어요')}}},each('52장보다 적은 카드',()=>Math.max(0,52-S.full.length),'c',8))],
 ['critic','미식가','R',8,grow('야식을 먹을 때마다',{use:k=>k==='f'},'x',.15)],
 ['spice','향신료상','R',8,on({t:'카드 5장이 모두 득점하면',f:x=>x.sc.length>=5},'x',2)],
 ['chef','야식왕','L',14,mix({d:'판을 시작할 때 야식 2개를 받아요',st:()=>{mkCn(rFood());mkCn(rFood())}},on(always,'x',2))]],
craft:[
 ['tailor','재단사','U',6,on(has5('fl'),'x',2)],
 ['watch','시계 영감','U',6,again('처음과 마지막 득점 카드의 효과가',(c,x)=>c===x.sc[0]||c===x.sc[x.sc.length-1])],
 ['neon','네온 기사','C',5,{d:'구역 주인을 이기면 가장 많이 낸 족보 레벨 +2',bw:()=>{const h=mostOne();if(h)lvUp(h,2)}}],
 ['smith','대장장이','U',7,{d:'판을 시작할 때 덱의 보통 카드 1장이 무쇠 카드가 돼요',st:()=>{const c=pick(S.full.filter(c=>!c.e));if(c)c.e='steel'}}],
 ['potter','도공','C',5,each('덱의 강화 카드',()=>nEn(),'c',8)],
 ['cobbler','구두장이','C',4,per(num('홀수 카드',14,3,5,7,9),'c',26)],
 ['key','열쇠장이','C',4,on(has5('two'),'m',10)],
 ['glass','유리 장인','U',7,mix(st({keep:1},'얼음 카드가 녹지 않아요'),per(enh('glass'),'c',40))],
 ['paint','간판 화가','U',6,each('가장 높은 족보 레벨',()=>Math.max(1,...Object.values(S.lv)),'m',3)],
 ['stamp','도장 노인','U',7,per({t:'도장 찍힌 카드',f:c=>!!c.sl},'x',1.4)],
 ['mend','수선 자매','C',4,on(has5('pair'),'c',50)],
 ['umb','우산 장인','C',4,held(anyc,'c',10)],
 ['spring','태엽 장인','R',8,again('스트레이트를 내면 득점 카드의 효과가',(c,x)=>x.con.has('st'))],
 ['leafg','금박장이','C',5,mix(per(enh('gold'),'g',3),{d:'판을 시작할 때 1/3 확률로 덱의 카드 1장이 금박 카드가 돼요',st:()=>{if(chance(3)){const c=pick(S.full.filter(c=>!c.e));if(c)c.e='gold'}}})],
 ['press','인쇄공','R',8,mix({d:'이길 때마다 덱의 강화 카드 1장을 복사해요',cl:()=>{const c=pick(S.full.filter(c=>c.e));if(c)addDeck(cloneCard(c));return 0}},each('덱의 강화 카드',()=>nEn(),'m',1))],
 ['master','백년 장인','L',15,per(enh(),'x',1.4)]],
road:[
 ['taxi','졸린 기사','C',4,each('남은 내기',()=>S.hands,'m',3)],
 ['rider','라이더','C',5,st({disc:1},'바꾸기 +1')],
 ['sailor','선원','C',4,grow('바꾼 카드 한 장마다',{dx:cs=>cs.length},'c',2)],
 ['lastbus','막차 기사','C',5,on({t:'마지막 내기에',f:()=>S.hands===1},'m',18)],
 ['hiker','등산 할멈','C',4,on(has5('st'),'m',12)],
 ['rick','인력거꾼','C',4,each('남은 바꾸기',()=>S.disc,'c',25)],
 ['tour','여행자','C',3,{d:'+0~+20 배수 (낼 때마다 달라요)',f:x=>{if(x.real)x.M(rnd()*21|0);else x.rnd=1}}],
 ['courier','우체부','U',6,end('바꾸기를 안 쓰고 이기면 +6냥',()=>S.dused?0:6)],
 ['pilot','조종사','U',7,st({hands:1},'내기 +1')],
 ['ferry','뱃사공','U',6,grow('이번 판에 바꾼 카드 한 장마다',{dx:cs=>cs.length},'x',.1,{st:j=>{j.v=0}})],
 ['skate','스케이터','U',7,mix(st({gap:1},'한 칸 건너뛴 숫자도 스트레이트로 쳐요'),on(has5('st'),'c',40))],
 ['quick','퀵 기사','C',4,per(num('J 카드',11),'m',9)],
 ['truck','트럭 기사','U',6,st({hs:2,disc:-1},'손패 +2, 바꾸기 -1')],
 ['drifter','나그네','R',7,mix(on(always,'x',2.5),end('이길 때마다 여비 3냥이 들어요',()=>{gain(-Math.min(3,Math.max(0,S.money)));return 0}))],
 ['train','차장','R',8,on(has5('st'),'x',2.5)],
 ['explorer','탐험가','L',14,mix(on(always,'x',1.5),grow('구역 주인을 이길 때마다',{bw:()=>1},'x',.75))]],
sound:[
 ['violin','비옷 악사','U',6,per(suit('s'),'m',5)],
 ['drum','북재비','C',4,per(suit('c'),'m',3)],
 ['accord','풍금 영감','C',4,per(suit('h'),'m',3)],
 ['bell','방울 장수','C',4,per(suit('d'),'m',3)],
 ['busker','버스커','C',3,on(always,'m',5)],
 ['dj','심야 DJ','C',5,on(has5('three'),'m',14)],
 ['trumpet','나팔수','C',4,on(has5('fl'),'m',12)],
 ['karaoke','노래방 형','C',4,on(has5('pair'),'m',8)],
 ['panflute','팬플룻','C',5,on({t:'세 가지 문양이 득점하면',f:x=>colors(x)>=3},'m',12)],
 ['choir','합창단장','U',6,each('함께 있는 단골',()=>S.jk.length,'m',4)],
 ['piano','피아니스트','U',7,on({t:'네 가지 문양이 득점하면',f:x=>colors(x)>=4},'x',2.5)],
 ['echo','메아리','R',9,{d:'바로 왼쪽 단골의 효과를 한 번 더 내요',echo:1}],
 ['metron','박자 꼬마','U',6,{d:j=>`내기 네 번째마다 ×3 배수 (${(j.v||0)%4===3?'이번에 나와요':`${3-(j.v||0)%4}번 남음`})`,f:(x,j)=>{if((j.v||0)%4===3)x.X(3)},p:(x,j)=>{j.v=(j.v||0)+1}}],
 ['vinyl','음반 주인','U',6,on({t:'이번 판에 이미 낸 족보면',f:x=>!!S.pl[x.name]},'x',2)],
 ['tuner','조율사','R',8,on(has5('four'),'x',4)],
 ['diva','돌아온 별','L',15,per(pic,'x',1.5)]],
trade:[
 ['fruit','귤 장수','C',4,on(has5('three'),'g',4)],
 ['change','환전상','U',6,each('가진 돈 5냥',()=>Math.floor(Math.max(0,S.money)/5),'m',3)],
 ['antique','골동품상','C',4,mix({d:j=>`이길 때마다 내보내는 값 +3냥 (지금 ${sv(j)}냥)`,cl:j=>{j.sv=(j.sv||0)+3;return 0}})],
 ['balloon','풍선 장수','C',5,end('이길 때마다 +3냥',()=>3)],
 ['lotto','복권 장수','C',4,luck(null,3,'g',4)],
 ['flower','꽃 장수','C',4,luck(suit('h'),2,'g',1)],
 ['clam','조개 장수','C',4,{d:'한 번에 4장 넘게 바꾸면 +2냥',dx:cs=>{if(cs.length>=4)gain(2)}}],
 ['cloth','옷감 장수','C',4,on(has5('fl'),'c',90)],
 ['book','책 장수','C',4,mix(st({fr:1},'가게마다 새로고침 1번 무료'),on(always,'c',15))],
 ['toy','장난감상','C',5,per(pic,'c',28)],
 ['saver','계주','U',6,st({int:1},'이자를 두 배로 받아요')],
 ['bid','경매꾼','U',6,grow('무언가 팔 때마다',{sell:()=>1},'m',4)],
 ['insure','보험왕','U',5,{d:'목표의 40%를 넘기고 졌을 때 대신 떠나면서 한 번 살려 줘요',save:.4}],
 ['rich','은퇴 부자','R',8,on({t:'25냥 이상 가지고 있으면',f:()=>S.money>=25},'x',2.5)],
 ['jewel','보석상','R',8,each('가진 돈 10냥',()=>Math.floor(Math.max(0,S.money)/10),'x',.35)],
 ['mogul','큰손','L',14,mix(st({half:1},'가게 물건이 모두 반값'),on(always,'x',1.75))]],
night:[
 ['cat','가게 냥이','C',4,end('이길 때마다 1/2 확률로 5냥을 물어 와요',()=>chance(2)?5:0)],
 ['boxer','옛 복서','C',5,on({t:'구역 주인 앞에서',f:()=>isBoss()},'m',22)],
 ['owl','야경꾼','C',4,on({t:'마지막 내기에',f:()=>S.hands===1},'c',110)],
 ['magic','마술사','U',6,mix(st({luck:1},'모든 확률이 두 배'),on(always,'m',4))],
 ['thief','소매치기','C',5,{d:'낼 때마다 +1냥',p:()=>gain(1)}],
 ['fog','안개 신사','C',4,on({t:'카드 1장만 내면',f:x=>x.cs.length===1},'m',20)],
 ['crow','까마귀','C',4,per(num('A 카드',14),'m',8)],
 ['mask','탈춤꾼','U',6,mix(st({face:1},'모든 카드를 그림 카드로 쳐요'),on(always,'c',20))],
 ['shuffler','패꾼','U',7,st({four:1},'스트레이트와 플러시를 4장으로 만들어요')],
 ['detect','탐정','U',6,on({t:'이번 판에 처음 내는 족보면',f:x=>!S.pl[x.name]},'x',1.6)],
 ['moon','달맞이꾼','C',5,held(pic,'m',4)],
 ['shadow','쌍둥이','U',6,mix(st({smear:1},'♥와 ♦, ♠와 ♣를 같은 문양으로 쳐요'),on(always,'m',3))],
 ['janitor','청소부','U',6,each('52장보다 적은 카드',()=>Math.max(0,52-S.full.length),'m',3)],
 ['guard','새벽 수위','R',8,on({t:'마지막 내기에',f:()=>S.hands===1},'x',3)],
 ['signth','간판 도둑','R',8,mix(on(always,'x',3),st({hands:-1},'내기 -1'))],
 ['queen','밤의 여왕','L',15,mix(st({nob:1},'구역 주인의 능력이 통하지 않아요'),on({t:'구역 주인 앞에서',f:()=>isBoss()},'x',2))]]
};
const JD={};for(const g in ROST)ROST[g].forEach(([id,n,r,c,h])=>{JD[id]=Object.assign({id,n,g,r,c},h)});
const JIDS=Object.keys(JD);

/* ---------- 야식 · 간판 · 뒷골목 물건 ---------- */
const en=e=>cs=>cs.forEach(c=>{c.e=e}),suitTo=s=>cs=>cs.forEach(c=>{c.s=s});
const FD={
 fishcake:{n:'어묵 국물',d:'카드 2장까지 양념 카드로 (+30 칩)',m:2,u:en('bonus')},
 tteok:{n:'떡볶이',d:'카드 2장까지 매운 카드로 (+4 배수)',m:2,u:en('mult')},
 jeon:{n:'모둠전',d:'카드 1장을 모둠 카드로 (모든 문양)',m:1,u:en('wild')},
 nurung:{n:'무쇠 누룽지',d:'카드 1장을 무쇠 카드로 (손에 있으면 ×1.5 배수)',m:1,u:en('steel')},
 bingsu:{n:'얼음 빙수',d:'카드 1장을 얼음 카드로 (×2 배수, 녹을 수 있음)',m:1,u:en('glass')},
 eggroll:{n:'금빛 달걀',d:'카드 1장을 금박 카드로 (손에 있으면 +3냥)',m:1,u:en('gold')},
 candy:{n:'뽑기 사탕',d:'카드 2장까지 뽑기 카드로 (낮은 확률로 대박)',m:2,u:en('lucky')},
 gimmari:{n:'김말이',d:'카드 3장까지 ♠로 바꿔요',m:3,u:suitTo('s')},
 pajeon:{n:'파전',d:'카드 3장까지 ♣로 바꿔요',m:3,u:suitTo('c')},
 persim:{n:'홍시',d:'카드 3장까지 ♥로 바꿔요',m:3,u:suitTo('h')},
 tanger:{n:'귤 한 봉지',d:'카드 3장까지 ♦로 바꿔요',m:3,u:suitTo('d')},
 chicken:{n:'삼계탕',d:'카드 2장까지 숫자를 1 올려요',m:2,u:cs=>cs.forEach(c=>{if(ns(c))c.v=c.v===14?2:c.v+1})},
 sikhye:{n:'식혜',d:()=>`가진 돈만큼 더 받아요 (최대 15냥${S?`, 지금 +${Math.max(0,Math.min(15,S.money))}냥`:''})`,u:()=>gain(Math.max(0,Math.min(15,S.money)))},
 combo:{n:'야식 세트',d:'다른 야식을 2개까지 받아요',ok:()=>croom(),nr:'소지품 칸이 가득 찼어요',u:()=>{mkCn(rFood('combo'));mkCn(rFood('combo'))}},
 flyer:{n:'국수와 전단',d:'간판을 2개까지 받아요',ok:()=>croom(),nr:'소지품 칸이 가득 찼어요',u:()=>{mkCn(rSign());mkCn(rSign())}},
 table:{n:'합석 국밥',d:'단골 한 명이 찾아와요',ok:()=>jroom(),nr:'단골 자리가 가득 찼어요',u:()=>addJk(rGuest())}
};
const SG={candle:['촛불 간판','hi'],cups:['두 잔 간판','pair'],fishes:['물고기 간판','two'],clover:['세 잎 간판','three'],bridge:['다리 간판','st'],wave:['물결 간판','fl'],house:['기와집 간판','full'],wheel:['네 바퀴 간판','four'],bolt:['번개 간판','sf'],star:['별 간판','five'],flame:['불꽃 간판','fh'],sun:['해 간판','ff']};
const signOf=h=>Object.keys(SG).find(k=>SG[k][1]===h);
const BK={
 scissors:{n:'낡은 가위',d:'카드 3장까지 덱에서 없애고 2냥을 내요',m:3,u:cs=>{cs.forEach(destroy);gain(-Math.min(2,Math.max(0,S.money)))}},
 mirror:{n:'쌍둥이 거울',d:'카드 1장의 복사본 2장을 덱과 손에 넣어요',m:1,u:cs=>{addDeck(cloneCard(cs[0]),1);addDeck(cloneCard(cs[0]),1)}},
 ink:{n:'수상한 인주',d:'카드 2장까지 아무 도장이나 찍어요',m:2,u:cs=>cs.forEach(c=>{c.sl=pick(Object.keys(SL))})},
 redink:{n:'빨간 인주',d:'카드 1장에 빨간 도장 (효과 한 번 더)',m:1,u:cs=>cs.forEach(c=>{c.sl='red'})},
 glow:{n:'야광 물감',d:'카드 1장에 야광, 네온, 오로라 중 하나를 입혀요',m:1,u:cs=>cs.forEach(c=>{c.ed=pick(['foil','holo','poly'])})},
 letter:{n:'빈 소개장',d:'희귀 단골이 찾아오고 가진 돈이 0냥이 돼요',ok:()=>jroom(),nr:'단골 자리가 가득 찼어요',u:()=>{addJk(rGuest('R'));S.money=Math.min(0,S.money)}},
 dye:{n:'번지는 염료',d:'손의 모든 카드를 같은 문양으로 바꿔요 (문양은 무작위)',h:1,u:(cs,H)=>{const s=rS();H.forEach(c=>{c.s=s})}},
 potion:{n:'그림자 약',d:'단골 한 명이 그림자가 되고 손패가 1장 줄어요',ok:()=>S.jk.some(j=>!j.ed),nr:'빛이 없는 단골이 있어야 해요',u:()=>{pick(S.jk.filter(j=>!j.ed)).ed='neg';S.hsMod--}},
 speaker:{n:'헌 확성기',d:'모든 족보 레벨 +1',rare:1,u:()=>HN.forEach(h=>lvUp(h,1))},
 jar:{n:'금 간 항아리',d:'손의 카드 4장을 무작위로 없애고 +16냥',h:1,u:(cs,H)=>{sample(H,4).forEach(destroy);gain(16)}},
 invite:{n:'검은 초대장',d:'전설 단골이 찾아와요',rare:1,ok:()=>jroom(),nr:'단골 자리가 가득 찼어요',u:()=>addJk(rGuest('L'))},
 mold:{n:'만능 거푸집',d:'손의 보통 카드 3장을 무작위로 강화해요',h:1,u:(cs,H)=>sample(H.filter(c=>!c.e),3).forEach(c=>{c.e=pick(['bonus','mult','wild','glass','steel','gold','lucky'])})}
};
const KN={f:'야식',s:'간판',b:'뒷골목 물건'},KC={f:'#e9a23b',s:'#2fb5a5',b:'#a86fb8'};
function CD(id){if(FD[id])return Object.assign({k:'f'},FD[id]);if(SG[id]){const h=SG[id][1];return{k:'s',n:SG[id][0],h,d:()=>{const L=lv(h),[c,m]=hb(h,L+1);return`${hk(h)} 레벨 ${L} → ${L+1} (${c} × ${m})`}}}if(BK[id])return Object.assign({k:'b'},BK[id]);return null}
const cdesc=id=>{const d=CD(id).d;return typeof d==='function'?d():d};

/* ---------- 구역 주인 ---------- */
const BOSS={
 umbrella:{n:'우산 가게 주인',a:1,d:'낼 때마다 손패 2장이 우산에 가려 무효가 돼요'},
 ice:{n:'얼음 장수',a:1,d:'바로 앞에 낸 족보는 얼어붙어 점수가 없어요'},
 landlord:{n:'골목 집주인',a:1,d:'낼 때마다 자릿세 2냥을 걷어 가요'},
 mist:{n:'안개 파는 노인',a:1,d:'바꿀 때마다 이번 판의 손패가 1장씩 줄어요'},
 twins:{n:'생선 가게 형제',a:2,d:'홀수 번째 내기에는 짝수 카드가, 짝수 번째 내기에는 홀수 카드가 무효예요 (그림 카드는 괜찮아요)'},
 pawn:{n:'전당포 주인',a:2,d:'가장 비싼 단골 한 명을 이번 판 동안 맡아 둬요'},
 scale:{n:'저울 장수',a:2,d:'카드 5장을 내면 배수가 절반이 돼요'},
 mirror:{n:'거울 가게 주인',a:3,d:'그림 카드(J, Q, K)가 모두 무효예요'},
 junk:{n:'고물상 대장',a:3,d:'강화한 카드가 모두 무효예요'},
 clock:{n:'시계탑 관리인',a:4,d:'내기와 바꾸기가 1번씩 줄고, 목표가 조금 낮아요',m:1.75},
 chair:{n:'시장 회장',fin:1,m:2.4,d:'낼 때마다 목표 점수가 8%씩 올라요'},
 lamp:{n:'불 끄는 사람',fin:1,m:2.4,d:'낼 때마다 단골 한 명이 잠들어요'}
};
const STG=[{n:'골목 어귀',m:1,r:3},{n:'골목 안쪽',m:1.4,r:4}];

/* ---------- 갈림길 · 쿠폰 · 설비 · 보따리 ---------- */
const ROUTE={
 main:{n:'큰길',d:'보통 목표, 보통 보상'},
 busy:{n:'붐비는 길',d:'목표가 1.4배, 이기면 쿠폰을 받아요',m:1.4},
 rich:{n:'부자 동네',d:'목표가 1.25배, 이기면 5냥을 더 받아요',m:1.25,g:5},
 side:{n:'샛길',d:'사건을 먼저 만나요. 대신 이겨도 기본 보상이 없어요'},
 dark:{n:'어두운 길',d:'손패가 1장 줄어요. 이기면 뒷골목 물건을 받아요',hs:-1}
};
const CP={
 cash:{n:'용돈 봉투',d:'바로 +9냥',now:()=>gain(9)},
 free:{n:'공짜 쿠폰',d:'다음 가게의 처음 물건이 모두 무료'},
 rare:{n:'소개장',d:'다음 가게에 희귀 단골이 무료로 와요'},
 glow:{n:'빛나는 손님',d:'다음 가게의 첫 단골이 빛을 입고 무료로 와요'},
 roll:{n:'새로고침권',d:'다음 가게의 새로고침이 0냥부터 시작해요'},
 level:{n:'비법 쪽지',d:t=>`${hk(t.h||'pair')} 레벨 +2`,now:t=>lvUp(t.h,2)},
 wide:{n:'큰 쟁반',d:'다음 판에 손패 +3'},
 pfood:{n:'야식 보따리',d:'큰 야식 보따리를 무료로 열어요',pk:['food','j']},
 pguest:{n:'손님 보따리',d:'큰 손님 보따리를 무료로 열어요',pk:['guest','j']},
 pback:{n:'뒷골목 보따리',d:'뒷골목 보따리를 무료로 열어요',pk:['back','n'],a:2}
};
const cpD=t=>{const d=CP[t.id].d;return typeof d==='function'?d(t):d};
const VO={shelf:['넓은 진열대','가게 물건 칸 +1'],sale:['단골 할인','가게 값 20% 할인'],light:['색 조명','빛을 입은 단골이 두 배 자주 와요'],bell:['문 앞 종','새로고침 값 -2냥'],pocket:['깊은 주머니','소지품 칸 +1'],scope:['간판 장부','간판 보따리에 가장 많이 낸 족보가 항상 들어 있어요'],stool:['보조 의자','내기 +1'],tray:['넓은 쟁반','바꾸기 +1'],safe:['튼튼한 금고','이자를 10냥까지 받아요'],apron:['큰 앞치마','손패 +1'],seat:['자리 하나 더','단골 자리 +1'],stove:['야식 화덕','가게에 야식이 더 자주 나와요']};
const VP=10;
const PKD={food:['야식 보따리',3,'야식을 바로 먹어요','#e9a23b'],sign:['간판 보따리',3,'간판을 바로 켜요','#2fb5a5'],guest:['손님 보따리',2,'단골을 들여요','#e5533d'],card:['카드 보따리',3,'카드를 덱에 넣어요','#8c9bb0'],back:['뒷골목 보따리',2,'물건을 바로 써요','#a86fb8']};
const PZ={n:['',0,1,4],j:['큰 ',2,1,6],m:['특대 ',2,2,8]};
const pinfo=p=>{const d=PKD[p.t],z=PZ[p.z];return{name:z[0]+d[0],n:d[1]+z[1],k:z[2],price:z[3],d:`${d[1]+z[1]}개 중 ${z[2]}개를 골라 ${d[2]}`}};

/* ---------- 사건 ---------- */
const can=n=>()=>S.money>=n,poor='돈이 모자라요';
const EVT={
 wallet:{n:'떨어진 지갑',t:'빗물 고인 바닥에 두툼한 지갑이 떨어져 있어요.',c:[['주인을 찾아 준다','고맙다며 야식 1개를 줘요',()=>{mkCn(rFood())||gain(3)}],['챙긴다','+9냥, 이번 밤 구역 주인의 목표 +15%',()=>{gain(9);S.bup+=.15}]]},
 rain:{n:'비를 피하는 악사',t:'처마 밑에서 악사가 젖은 악기를 닦고 있어요.',c:[['따뜻한 차를 산다 (5냥)','소리 무리의 단골이 찾아와요',()=>{gain(-5);addJk(rGuest(null,[],'sound'))},()=>S.money>=5&&jroom(),'5냥과 빈 자리가 있어야 해요'],['한 곡 듣고 간다','+2냥',()=>gain(2)]]},
 claw:{n:'인형 뽑기 기계',t:'불이 깜빡이는 기계 안에 누군가의 소개장이 보여요.',c:[['한 번 해 본다 (3냥)','1/2 확률로 단골이 찾아와요',()=>{gain(-3);if(chance(2)&&addJk(rGuest()))toast('소개장을 뽑았어요');else toast('아깝게 놓쳤어요')},()=>S.money>=3&&jroom(),'3냥과 빈 자리가 있어야 해요'],['지나간다','아무 일도 없어요',()=>{}]]},
 dealer:{n:'카드 수집가',t:'낡은 가방을 든 사람이 덱을 좀 보자고 해요.',c:[['낮은 카드를 넘긴다','가장 낮은 카드 3장이 덱에서 사라져요',()=>{S.full.filter(ns).sort((a,b)=>a.v-b.v).slice(0,3).forEach(destroy)}],['희귀 카드를 받는다','강화 카드 2장이 덱에 들어와요',()=>{for(let i=0;i<2;i++)addDeck(mkCard(rV(),rS(),{e:rEnh()}))}]]},
 sign:{n:'고장 난 간판',t:'익숙한 간판이 지지직거리며 꺼져 가고 있어요.',c:[['고쳐 준다 (4냥)','가장 많이 낸 족보 레벨 +2',()=>{gain(-4);lvUp(mostOne()||'pair',2)},can(4),poor],['부품을 판다','+4냥',()=>gain(4)]]},
 cats:{n:'배고픈 고양이들',t:'골목 고양이 네 마리가 길을 막고 쳐다봐요.',c:[['소지품을 하나 준다','고마운지 10냥을 물어 와요',()=>{S.cn.splice(rnd()*S.cn.length|0,1);gain(10)},()=>S.cn.length>0,'소지품이 있어야 해요'],['쓰다듬는다','다음 판 손패 +1',()=>{S.juggle+=1}]]},
 rps:{n:'가위바위보 내기',t:'심심한 상인들이 가위바위보 한 판을 하자고 해요.',c:[['5냥을 건다','1/2 확률로 12냥을 받아요',()=>{gain(-5);if(chance(2)){gain(12);toast('이겼어요. +12냥')}else toast('졌어요')},can(5),poor],['구경만 한다','+1냥',()=>gain(1)]]},
 printer:{n:'밤샘 인쇄소',t:'인쇄기가 돌아가고 있어요. 견본을 공짜로 찍어 준대요.',c:[['카드를 복사한다','덱의 카드 2장이 복사돼요',()=>sample(S.full,2).forEach(c=>addDeck(cloneCard(c)))],['도장을 찍는다','덱의 카드 2장에 도장이 찍혀요',()=>sample(S.full.filter(c=>!c.sl),2).forEach(c=>{c.sl=pick(Object.keys(SL))})]]},
 help:{n:'일손이 모자란 노점',t:'손님이 몰린 노점에서 주인이 손짓해요.',c:[['설거지를 돕는다','+10냥, 다음 판 내기 -1',()=>{gain(10);S.tired=1}],['음식을 산다 (3냥)','야식 2개를 받아요',()=>{gain(-3);mkCn(rFood());mkCn(rFood())},()=>S.money>=3&&croom(),'3냥과 빈 칸이 있어야 해요']]},
 dark:{n:'갑작스러운 정전',t:'골목 불이 모두 꺼지고, 누군가 야광 물감을 쏟았어요.',c:[['단골을 부른다','빛이 없는 단골 한 명이 야광을 입어요',()=>{pick(S.jk.filter(j=>!j.ed)).ed='foil'},()=>S.jk.some(j=>!j.ed),'빛이 없는 단골이 있어야 해요'],['바닥을 더듬는다','+5냥',()=>gain(5)]]}
};

/* ---------- 시작 덱과 난이도 ---------- */
const DK={
 basic:{n:'기본 덱',d:'카드 52장, 4냥으로 시작해요'},
 purse:{n:'두둑한 지갑',d:'15냥으로 시작하지만 이자가 없어요',money:15,stat:{noint:1}},
 spicy:{n:'매운 덱',d:'매운 카드 5장이 섞여 있지만 2냥으로 시작해요',money:2,mk:F=>sample(F,5).forEach(c=>{c.e='mult'})},
 thin:{n:'얇은 덱',d:'2, 3, 4가 없는 40장이지만 바꾸기가 1번 적어요',lock:['a',3],stat:{disc:-1},mk:F=>F.filter(c=>c.v>4)},
 lantern:{n:'홍등 덱',d:'♥와 ♦만 있지만 내기가 1번 적어요',lock:['a',5],stat:{hands:-1},mk:F=>F.map(c=>{c.s=c.s==='s'?'h':c.s==='c'?'d':c.s;return c})},
 picnic:{n:'도시락 덱',d:'야식 2개와 소지품 칸 1개를 더 받지만 단골 자리가 1개 적어요',lock:['w',1],stat:{cn:1,seat:-1},go:()=>{mkCn(rFood());mkCn(rFood())}},
 court:{n:'그림 덱',d:'2, 3, 4 대신 J, Q, K가 들어 있지만 손패가 1장 적어요',lock:['w',2],stat:{hs:-1},mk:F=>F.map(c=>{if(c.v<5)c.v+=9;return c})},
 crowd:{n:'합석 덱',d:'단골 자리가 1개 많지만 내기가 1번 적어요',lock:['w',3],stat:{seat:1,hands:-1}}
};
const DF=[['보통 밤','기본 규칙이에요'],['쌀쌀한 밤','목표 점수 +15%'],['비싼 밤','가게 값이 1냥씩 비싸요'],['붐비는 밤','바꾸기 -1'],['사나운 밤','구역 주인의 목표 +30%'],['긴 밤','단골 자리 -1']];
