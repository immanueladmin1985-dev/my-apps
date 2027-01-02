(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const cfg=Object.assign({sfx:1,vol:.7,vib:1,spd:1,bg:1,afs:1},LS.get('nd-cfg',{}));
const saveCfg=()=>LS.set('nd-cfg',cfg);
let REC=Object.assign({runs:[],seen:{}},LS.get('nd-rec',{}));
const saveRec=()=>LS.set('nd-rec',REC);

/* ---------- 효과음 (WebAudio로 직접 합성) ---------- */
let AC,MG,NB;
function ac(){if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();MG=AC.createGain();MG.connect(AC.destination);const n=AC.sampleRate*.6|0;NB=AC.createBuffer(1,n,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}
 if(AC.state==='suspended')AC.resume();MG.gain.value=cfg.vol;return AC}
function tn(f,d,ty='square',v=.2,at=0,f2){if(!cfg.sfx||!cfg.vol)return;const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),s=a.currentTime+at;o.type=ty;o.frequency.setValueAtTime(f,s);if(f2)o.frequency.exponentialRampToValueAtTime(f2,s+d);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+.008);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(g);g.connect(MG);o.start(s);o.stop(s+d+.05)}
function nz(d,v=.2,at=0,fq=2000,q=1,fq2){if(!cfg.sfx||!cfg.vol)return;const a=ac();if(!a)return;const s=a.currentTime+at,src=a.createBufferSource(),bf=a.createBiquadFilter(),g=a.createGain();src.buffer=NB;bf.type='bandpass';bf.frequency.setValueAtTime(fq,s);if(fq2)bf.frequency.exponentialRampToValueAtTime(fq2,s+d);bf.Q.value=q;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.0001,s+d);src.connect(bf);bf.connect(g);g.connect(MG);src.start(s);src.stop(s+d+.05)}
const P2=k=>Math.pow(2,Math.min(k,30)/12);
const SFX={
 tap:()=>tn(900,.04,'triangle',.1),
 sel:n=>tn(500+n*60,.07,'triangle',.16,0,680+n*80),
 un:()=>tn(480,.06,'triangle',.11,0,340),
 err:()=>{tn(190,.12,'square',.07);tn(150,.16,'square',.07,.08)},
 deal:()=>{for(let i=0;i<7;i++)nz(.05,.11,i*.04,3800,2)},
 chip:k=>tn(330*P2(k),.08,'square',.06),
 mult:k=>tn(523*P2(k),.12,'triangle',.15),
 xmult:()=>{tn(220,.28,'sawtooth',.08,0,440);tn(330,.28,'sawtooth',.06,0,660);nz(.2,.08,0,1200,1)},
 coin:()=>{tn(1319,.05,'square',.07);tn(1760,.16,'square',.07,.05)},
 score:()=>{nz(.5,.18,0,300,1,4500);tn(523,.3,'triangle',.13,.05);tn(784,.42,'triangle',.13,.16)},
 dis:()=>nz(.2,.18,0,2000,1.4,500),
 buy:()=>{tn(988,.07,'square',.08);tn(1319,.16,'square',.08,.07)},
 sell:()=>{tn(1319,.07,'square',.07);tn(880,.14,'square',.07,.07)},
 pack:()=>{nz(.35,.14,0,700,1,6500);[784,988,1175,1568].forEach((f,i)=>tn(f,.16,'triangle',.09,.1+i*.06))},
 use:()=>{tn(392,.32,'sine',.22,0,1300);nz(.3,.05,0,3000,4)},
 clear:()=>[523,659,784,1047].forEach((f,i)=>tn(f,.22,'square',.08,i*.1)),
 win:()=>[523,659,784,1047,784,1047,1319,1568].forEach((f,i)=>tn(f,.26,'square',.08,i*.12)),
 fail:()=>[392,330,262,196].forEach((f,i)=>tn(f,.32,'sawtooth',.07,i*.18)),
 boss:()=>{tn(98,.9,'sawtooth',.09,0,73);tn(147,.9,'sawtooth',.05,0,110)},
 roll:()=>{for(let i=0;i<4;i++)tn(600+i*160,.05,'square',.05,i*.04)},
 brk:()=>{nz(.3,.2,0,5200,.8,1800);tn(1900,.1,'triangle',.05)}
};
const sf=(n,a)=>{try{SFX[n]&&SFX[n](a)}catch(e){}};
const vib=ms=>{try{cfg.vib&&navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

/* ---------- 기본 데이터 ---------- */
const SU={s:['♠',0],h:['♥',1],c:['♣',2],d:['♦',3]},RED={h:1,d:1};
const rk=v=>({11:'J',12:'Q',13:'K',14:'A'}[v]||String(v));
const cv=c=>c.v===14?11:c.v>10?10:c.v;
const FACE={11:'♞',12:'♛',13:'♚'};
const HT={'High Card':[5,1,10,1,'하이 카드'],'Pair':[10,2,15,1,'페어'],'Two Pair':[20,2,20,1,'투 페어'],'Three of a Kind':[30,3,20,2,'트리플'],'Straight':[30,4,30,3,'스트레이트'],'Flush':[35,4,15,2,'플러시'],'Full House':[40,4,25,2,'풀 하우스'],'Four of a Kind':[60,7,30,3,'포카드'],'Straight Flush':[100,8,40,4,'스트레이트 플러시'],'Five of a Kind':[120,12,35,3,'파이브 카드'],'Flush House':[140,14,40,4,'플러시 하우스'],'Flush Five':[160,16,50,3,'플러시 파이브']};
const HN=Object.keys(HT),SECRET=['Five of a Kind','Flush House','Flush Five'],NORM=HN.filter(h=>!SECRET.includes(h));
const hk=n=>HT[n][4];
const BASE=[300,800,2000,5000,11000,20000,35000,50000],EXT=[110000,560000,7200000,3e8,4.7e10,2.9e13,7.7e16,8.6e20];
const base=a=>a<=8?BASE[Math.max(1,a)-1]:a-8<=EXT.length?EXT[a-9]:EXT[EXT.length-1]*Math.pow(1e4,a-8-EXT.length);
const BL=[{n:'스몰 블라인드',m:1,r:3,c:'#3d9cff',i:'S'},{n:'빅 블라인드',m:1.5,r:4,c:'#ffb02e',i:'B'}];
const BOSS={
 hook:{n:'The Hook',i:'🪝',c:'#c2532e',a:1,d:'플레이할 때마다 손패에서 무작위 카드 2장을 버려요'},
 club:{n:'The Club',i:'♣',c:'#8fb54a',a:1,suit:'c',d:'모든 ♣ 카드가 무효가 돼요'},
 goad:{n:'The Goad',i:'♠',c:'#b04aa8',a:1,suit:'s',d:'모든 ♠ 카드가 무효가 돼요'},
 window:{n:'The Window',i:'♦',c:'#b8a37f',a:1,suit:'d',d:'모든 ♦ 카드가 무효가 돼요'},
 head:{n:'The Head',i:'♥',c:'#b67a9e',a:1,suit:'h',d:'모든 ♥ 카드가 무효가 돼요'},
 psychic:{n:'The Psychic',i:'👁️',c:'#d4a20f',a:1,d:'반드시 5장을 플레이해야 점수가 들어와요'},
 manacle:{n:'The Manacle',i:'⛓️',c:'#7a7a8a',a:1,d:'손패 크기 -1'},
 wall:{n:'The Wall',i:'🧱',c:'#8a4fd1',a:2,m:4,d:'목표 점수가 아주 커요 (기본의 4배)'},
 arm:{n:'The Arm',i:'💪',c:'#6a5acd',a:2,d:'플레이한 족보의 레벨이 1씩 내려가요'},
 water:{n:'The Water',i:'💧',c:'#4ab3d6',a:2,d:'버리기 0회로 시작해요'},
 mouth:{n:'The Mouth',i:'👄',c:'#ae6f8f',a:2,d:'이번 라운드에는 처음 낸 족보만 낼 수 있어요'},
 needle:{n:'The Needle',i:'🪡',c:'#7d9134',a:2,m:1,d:'핸드가 1회뿐이에요 (대신 목표 점수가 낮아요)'},
 flint:{n:'The Flint',i:'🔥',c:'#e56a2f',a:2,d:'족보의 기본 칩와 배수가 절반이 돼요'},
 eye:{n:'The Eye',i:'🧿',c:'#4a6ad6',a:3,d:'이번 라운드에 같은 족보를 두 번 낼 수 없어요'},
 tooth:{n:'The Tooth',i:'🦷',c:'#c43a3a',a:3,d:'플레이한 카드 1장당 1G를 잃어요'},
 plant:{n:'The Plant',i:'🌿',c:'#5f9c6a',a:4,d:'모든 얼굴 카드(J·Q·K)가 무효가 돼요'},
 ox:{n:'The Ox',i:'🐂',c:'#c76b1f',a:6,d:()=>`가장 많이 낸 족보(${hk(S&&S.oxh||mostOne()||'High Card')})를 내면 G가 0이 돼요`},
 vessel:{n:'Violet Vessel',i:'🏺',c:'#8a71e1',fin:1,m:6,d:'목표 점수가 엄청나게 커요 (기본의 6배)'},
 heart:{n:'Crimson Heart',i:'❤️‍🔥',c:'#d03a3a',fin:1,d:'플레이할 때마다 무작위 조커 1개가 비활성화돼요'},
 leaf:{n:'Verdant Leaf',i:'🍃',c:'#4fb08a',fin:1,d:'조커를 1개 팔기 전까지 모든 카드가 무효예요'},
 acorn:{n:'Amber Acorn',i:'🌰',c:'#f0a000',fin:1,d:'라운드 시작 시 조커가 모두 뒤집히고 섞여요'}
};
const bdesc=b=>typeof b.d==='function'?b.d():b.d;
const EN={bonus:['보너스','+30 칩','+30'],mult:['배수','+4 배수','+4'],wild:['와일드','모든 문양으로 취급돼요','WILD'],glass:['글래스','×2 배수, 득점 후 1/4 확률로 깨져요','GLASS'],steel:['스틸','손패에 남아 있으면 ×1.5 배수','STEEL'],stone:['스톤','+50 칩, 숫자·문양이 없고 항상 득점해요','STONE'],gold:['골드','라운드가 끝날 때 손패에 있으면 +3G','GOLD'],lucky:['럭키','1/5 확률로 +20 배수, 1/15 확률로 +20G','LUCKY']};
const ED={foil:['호일','+50 칩'],holo:['홀로그래픽','+10 배수'],poly:['폴리크롬','×1.5 배수'],neg:['네거티브','칸을 차지하지 않아요 (칸 +1)']};
const SL={gold:['골드 씰','득점할 때 +3G'],red:['레드 씰','이 카드의 효과가 1번 더 발동해요'],blue:['블루 씰','라운드가 끝날 때 손패에 있으면 마지막에 낸 족보의 플래닛 카드를 만들어요'],purple:['퍼플 씰','버리면 타로 카드를 만들어요']};
const RN={C:'커먼',U:'언커먼',R:'레어',L:'전설'},RC={C:'var(--r1)',U:'var(--r2)',R:'var(--r3)',L:'var(--r4)'};

/* ---------- 조커 ---------- */
const ns=c=>c.e!=='stone';
const J=[
['joker','Joker','🤡','C',2,'+4 배수',{f:x=>x.M(4)}],
['greedy','Greedy Joker','💎','C',5,'♦ 카드가 득점할 때마다 +3 배수',{oc:(c,x)=>su(c,'d')&&x.M(3)}],
['lusty','Lusty Joker','💗','C',5,'♥ 카드가 득점할 때마다 +3 배수',{oc:(c,x)=>su(c,'h')&&x.M(3)}],
['wrath','Wrathful Joker','🗡️','C',5,'♠ 카드가 득점할 때마다 +3 배수',{oc:(c,x)=>su(c,'s')&&x.M(3)}],
['glut','Gluttonous Joker','🍖','C',5,'♣ 카드가 득점할 때마다 +3 배수',{oc:(c,x)=>su(c,'c')&&x.M(3)}],
['jolly','Jolly Joker','😄','C',3,'페어가 포함된 핸드에 +8 배수',{f:x=>x.con.has('Pair')&&x.M(8)}],
['zany','Zany Joker','🤪','C',4,'트리플이 포함된 핸드에 +12 배수',{f:x=>x.con.has('Three of a Kind')&&x.M(12)}],
['mad','Mad Joker','😡','C',4,'투 페어가 포함된 핸드에 +10 배수',{f:x=>x.con.has('Two Pair')&&x.M(10)}],
['crazy','Crazy Joker','🌀','C',4,'스트레이트가 포함된 핸드에 +12 배수',{f:x=>x.con.has('Straight')&&x.M(12)}],
['droll','Droll Joker','🎭','C',4,'플러시가 포함된 핸드에 +10 배수',{f:x=>x.con.has('Flush')&&x.M(10)}],
['sly','Sly Joker','🐍','C',3,'페어가 포함된 핸드에 +50 칩',{f:x=>x.con.has('Pair')&&x.C(50)}],
['wily','Wily Joker','🦊','C',4,'트리플이 포함된 핸드에 +100 칩',{f:x=>x.con.has('Three of a Kind')&&x.C(100)}],
['clever','Clever Joker','🦉','C',4,'투 페어가 포함된 핸드에 +80 칩',{f:x=>x.con.has('Two Pair')&&x.C(80)}],
['devious','Devious Joker','😈','C',4,'스트레이트가 포함된 핸드에 +100 칩',{f:x=>x.con.has('Straight')&&x.C(100)}],
['crafty','Crafty Joker','🛠️','C',4,'플러시가 포함된 핸드에 +80 칩',{f:x=>x.con.has('Flush')&&x.C(80)}],
['half','Half Joker','🌓','C',5,'3장 이하로 플레이하면 +20 배수',{f:x=>x.cs.length<=3&&x.M(20)}],
['banner','Banner','🚩','C',5,'남은 버리기 1회당 +30 칩',{f:x=>x.C(30*S.disc)}],
['summit','Mystic Summit','🏔️','C',5,'남은 버리기가 0회이면 +15 배수',{f:x=>!S.disc&&x.M(15)}],
['misprint','Misprint','🖨️','C',4,'+0 ~ +23 배수 (무작위)',{f:x=>{if(x.real)x.M(Math.random()*24|0);else x.rnd=1}}],
['fist','Raised Fist','✊','C',5,'손패에 남은 가장 낮은 카드 숫자의 2배만큼 +배수',{f:x=>{const h=x.held.filter(ns);if(h.length)x.M(2*cv(h.reduce((a,b)=>b.v<a.v?b:a)))}}],
['chaos','Chaos the Clown','🎪','C',4,'상점마다 새로고침 1회 무료',{}],
['gros','Gros Michel','🍌','C',5,'+15 배수 · 라운드가 끝날 때마다 1/6 확률로 멸종',{f:x=>x.M(15),cl:j=>{if(chance(6)){kill(j,'이(가) 멸종했어요');S.gx=1}}}],
['even','Even Steven','✌️','C',4,'짝수(10·8·6·4·2) 카드가 득점할 때마다 +4 배수',{oc:(c,x)=>ns(c)&&c.v<=10&&c.v%2===0&&x.M(4)}],
['odd','Odd Todd','☝️','C',4,'홀수(A·9·7·5·3) 카드가 득점할 때마다 +31 칩',{oc:(c,x)=>ns(c)&&(c.v===14||(c.v<10&&c.v%2===1))&&x.C(31)}],
['scholar','Scholar','🎓','C',4,'A가 득점할 때마다 +20 칩, +4 배수',{oc:(c,x)=>{if(ns(c)&&c.v===14){x.C(20);x.M(4)}}}],
['business','Business Card','💼','C',4,'얼굴 카드가 득점할 때마다 1/2 확률로 +2G',{oc:(c,x)=>{if(isFace(c)){if(x.real){if(chance(2))x.G(2)}else x.rnd=1}}}],
['supernova','Supernova','💥','C',5,'이번 런에서 그 족보를 플레이한 횟수만큼 +배수',{f:x=>x.M((S.hc[x.name]||0)+(x.real?0:1))}],
['bus','Ride the Bus','🚌','C',6,j=>`얼굴 카드가 득점하지 않는 핸드마다 +1 배수 누적, 얼굴 카드가 득점하면 초기화 (현재 +${j.v||0})`,{f:(x,j)=>x.M(x.sc.some(isFace)?0:(j.v||0)+1),p:(x,j)=>{j.v=x.sc.some(isFace)?0:(j.v||0)+1}}],
['blue','Blue Joker','🔵','C',5,'덱에 남은 카드 1장당 +2 칩',{f:x=>x.C(2*S.deck.length)}],
['faceless','Faceless Joker','😶','C',4,'얼굴 카드를 3장 이상 한 번에 버리면 +5G',{dx:cs=>{if(cs.filter(isFace).length>=3)gain(5)}}],
['square','Square Joker','🟥','C',4,j=>`정확히 4장으로 플레이할 때마다 +4 칩 누적 (현재 +${j.v||0})`,{f:(x,j)=>x.C((j.v||0)+(x.cs.length===4?4:0)),p:(x,j)=>{if(x.cs.length===4)j.v=(j.v||0)+4}}],
['runner','Runner','🏃','C',5,j=>`스트레이트가 포함된 핸드마다 +15 칩 누적 (현재 +${j.v||0})`,{f:(x,j)=>x.C((j.v||0)+(x.con.has('Straight')?15:0)),p:(x,j)=>{if(x.con.has('Straight'))j.v=(j.v||0)+15}}],
['icecream','Ice Cream','🍦','C',5,j=>`+${100-5*(j.v||0)} 칩, 플레이할 때마다 -5`,{f:(x,j)=>x.C(100-5*(j.v||0)),p:(x,j)=>{j.v=(j.v||0)+1;if(j.v>=20)kill(j,'이(가) 다 녹았어요')}}],
['splash','Splash','💦','C',3,'플레이한 모든 카드가 득점에 들어가요',{}],
['green','Green Joker','🥬','C',4,j=>`플레이마다 +1 배수, 버리기마다 -1 배수 누적 (현재 +${j.v||0})`,{f:(x,j)=>x.M((j.v||0)+1),p:(x,j)=>{j.v=(j.v||0)+1},dx:(cs,j)=>{j.v=Math.max(0,(j.v||0)-1)}}],
['redcard','Red Card','🧧','C',5,j=>`부스터 팩을 건너뛸 때마다 +3 배수 누적 (현재 +${j.v||0})`,{f:(x,j)=>x.M(j.v||0)}],
['egg','Egg','🥚','C',4,j=>`라운드가 끝날 때마다 판매가 +3G (현재 판매가 ${sv(j)}G)`,{cl:j=>{j.sv=(j.sv||0)+3}}],
['todo','To Do List','📝','C',4,j=>`${hk(j.t||'Pair')}을(를) 플레이하면 +4G (족보는 라운드마다 바뀌어요)`,{init:j=>{j.t=pick(NORM)},p:(x,j)=>{if(x.name===j.t)gain(4)},cl:j=>{j.t=pick(NORM)}}],
['delayed','Delayed Gratification','⌛','C',4,'버리기를 하나도 쓰지 않고 클리어하면 남은 버리기 1회당 +2G',{cl:()=>S.dused?0:2*S.disc}],
['walkie','Walkie Talkie','📻','C',4,'10이나 4가 득점할 때마다 +10 칩, +4 배수',{oc:(c,x)=>{if(ns(c)&&(c.v===10||c.v===4)){x.C(10);x.M(4)}}}],
['smiley','Smiley Face','😀','C',4,'얼굴 카드가 득점할 때마다 +5 배수',{oc:(c,x)=>isFace(c)&&x.M(5)}],
['scary','Scary Face','😱','C',4,'얼굴 카드가 득점할 때마다 +30 칩',{oc:(c,x)=>isFace(c)&&x.C(30)}],
['golden','Golden Joker','🏆','C',6,'라운드가 끝날 때마다 +4G',{cl:()=>4}],
['drunkard','Drunkard','🍺','C',4,'라운드마다 버리기 +1',{st:()=>{S.disc++}}],
['juggler','Juggler','🤹','C',4,'손패 크기 +1',{}],
['popcorn','Popcorn','🍿','C',5,j=>`+${20-4*(j.v||0)} 배수, 라운드마다 -4`,{f:(x,j)=>x.M(20-4*(j.v||0)),cl:j=>{j.v=(j.v||0)+1;if(j.v>=5)kill(j,'을(를) 다 먹었어요')}}],
['swash','Swashbuckler','🏴‍☠️','C',4,'다른 조커들의 판매가 합계만큼 +배수',{f:(x,j)=>x.M(S.jk.filter(o=>o!==j).reduce((a,o)=>a+sv(o),0))}],
['credit','Credit Card','💳','C',1,'G가 -20G가 될 때까지 빚을 내서 살 수 있어요',{}],
['eight','8 Ball','🎱','C',5,'8이 득점할 때마다 1/4 확률로 타로 카드 생성',{oc:(c,x)=>{if(ns(c)&&c.v===8){if(x.real){if(chance(4))x.mk.push(rTarot())}else x.rnd=1}}}],
['photo','Photograph','📷','C',5,'처음 득점하는 얼굴 카드에 ×2 배수',{oc:(c,x)=>c===x.sc.find(isFace)&&x.X(2)}],
['shootmoon','Shoot the Moon','🌕','C',5,'손패에 남은 Q마다 +13 배수',{oh:(c,x)=>ns(c)&&c.v===12&&x.M(13)}],
['parking','Reserved Parking','🅿️','C',6,'손패에 남은 얼굴 카드마다 1/2 확률로 +1G',{oh:(c,x)=>{if(isFace(c)){if(x.real){if(chance(2))x.G(1)}else x.rnd=1}}}],
['mailin','Mail-In Rebate','📮','C',4,j=>`${rk(j.t||11)}을(를) 버릴 때마다 +5G (숫자는 라운드마다 바뀌어요)`,{init:j=>{j.t=2+(Math.random()*13|0)},dx:(cs,j)=>gain(5*cs.filter(c=>ns(c)&&c.v===j.t).length),cl:j=>{j.t=2+(Math.random()*13|0)}}],
['hallu','Hallucination','🍄','C',4,'부스터 팩을 열 때마다 1/2 확률로 타로 카드 생성',{}],
['fortune','Fortune Teller','🔮','C',6,()=>`이번 런에서 사용한 타로 1장당 +1 배수 (현재 +${S?S.st.tarot:0})`,{f:x=>x.M(S.st.tarot)}],
['abstract','Abstract Joker','🎨','C',4,'보유한 조커 1개당 +3 배수',{f:x=>x.M(3*S.jk.length)}],
['superpos','Superposition','⚛️','C',4,'A가 득점하고 스트레이트가 포함되면 타로 카드 생성',{p:x=>{if(x.con.has('Straight')&&x.sc.some(c=>ns(c)&&c.v===14))mkCn(rTarot())}}],
['riff','Riff-raff','🐀','C',6,'블라인드 시작 시 커먼 조커 2개 생성 (빈 칸이 있어야 해요)',{st:()=>{for(let i=0;i<2;i++)if(jroom())addJk(rJoker('C'))}}],
['ticket','Golden Ticket','🎟️','C',5,'골드 카드가 득점할 때마다 +4G',{oc:(c,x)=>c.e==='gold'&&x.G(4)}],
['chad','Hanging Chad','🗳️','C',4,'첫 번째 득점 카드가 2번 더 발동',{rt:(c,x)=>c===x.sc[0]?2:0}],
['cavendish','Cavendish','🍏','C',4,'×3 배수 · 라운드마다 1/1000 확률로 멸종 (그로 미셸이 멸종해야 등장)',{f:x=>x.X(3),cl:j=>{if(chance(1000))kill(j,'이(가) 멸종했어요')}}],
['iron','Iron Chip','🔩','C',4,'+50 칩 (네온 덱 오리지널)',{f:x=>x.C(50)}],
['seven','Lucky Seven','7️⃣','C',5,'7이 득점할 때마다 +7 배수 (네온 덱 오리지널)',{oc:(c,x)=>ns(c)&&c.v===7&&x.M(7)}],
['coin','Coin Battery','🔋','C',5,'플레이할 때마다 +1G (네온 덱 오리지널)',{p:()=>gain(1)}],
['refund','Refund Token','↩️','C',4,'버리기를 할 때마다 +1G (네온 덱 오리지널)',{dx:()=>gain(1)}],
['stencil','Joker Stencil','🕳️','U',8,()=>`빈 조커 칸 1개당 ×1 배수, 스텐실 자신도 빈 칸으로 계산 (현재 ×${S?stencilX():1})`,{f:x=>x.X(stencilX())}],
['fourf','Four Fingers','✋','U',7,'플러시와 스트레이트를 4장으로 만들 수 있어요',{}],
['mime','Mime','🤐','U',5,'손패에 남은 카드의 능력이 1번 더 발동 (스틸·바론 등)',{}],
['dagger','Ceremonial Dagger','🔪','U',6,j=>`블라인드 시작 시 오른쪽 조커를 파괴하고, 그 판매가의 2배만큼 배수 영구 누적 (현재 +${j.v||0})`,{f:(x,j)=>x.M(j.v||0),st:j=>{const k=S.jk.indexOf(j),t=S.jk[k+1];if(t){j.v=(j.v||0)+2*sv(t);kill(t,'이(가) 제물이 됐어요')}}}],
['loyalty','Loyalty Card','🎫','U',5,j=>`6번째 플레이마다 ×4 배수 (${((j.v||0)%6)===5?'이번 플레이에 발동':`${5-((j.v||0)%6)}번 남음`})`,{f:(x,j)=>((j.v||0)+1)%6===0&&x.X(4),p:(x,j)=>{j.v=(j.v||0)+1}}],
['dusk','Dusk','🌆','U',5,'라운드 마지막 핸드에서 득점 카드가 1번 더 발동',{rt:()=>S.hands===1?1:0}],
['fib','Fibonacci','🐚','U',8,'A·2·3·5·8이 득점할 때마다 +8 배수',{oc:(c,x)=>ns(c)&&[14,2,3,5,8].includes(c.v)&&x.M(8)}],
['steelj','Steel Joker','⚙️','U',7,()=>`덱의 스틸 카드 1장당 ×0.2 배수 (현재 ×${S?r2(1+.2*nEn('steel')):1})`,{f:x=>x.X(1+.2*nEn('steel'))}],
['hack','Hack','💻','U',6,'2·3·4·5가 득점할 때 1번 더 발동',{rt:c=>ns(c)&&c.v>=2&&c.v<=5?1:0}],
['pareidolia','Pareidolia','👀','U',5,'모든 카드를 얼굴 카드로 취급해요',{}],
['space','Space Joker','🛸','U',5,'플레이할 때 1/4 확률로 그 족보 레벨 +1',{p:x=>{if(chance(4)){lvUp(x.name,1);toast(`🛸 ${hk(x.name)} 레벨 업!`)}}}],
['burglar','Burglar','🥷','U',6,'블라인드 시작 시 핸드 +3, 대신 버리기를 모두 잃어요',{st:()=>{S.hands+=3;S.disc=0}}],
['blackboard','Blackboard','⬛','U',6,'손패에 남은 카드가 모두 ♠ 또는 ♣이면 ×3 배수',{f:x=>x.held.every(c=>su(c,'s')||su(c,'c'))&&x.X(3)}],
['constellation','Constellation','🌌','U',6,()=>`플래닛 카드를 사용할 때마다 ×0.1 배수 누적 (현재 ×${S?r2(1+.1*S.st.planet):1})`,{f:x=>x.X(1+.1*S.st.planet)}],
['hiker','Hiker','🥾','U',5,'득점한 카드가 영구적으로 +5 칩를 얻어요',{oc:(c,x)=>{if(x.real)c.pc=(c.pc||0)+5}}],
['sharp','Card Sharp','🎴','U',6,'이번 라운드에 이미 플레이한 족보면 ×3 배수',{f:x=>S.pl[x.name]&&x.X(3)}],
['madness','Madness','🤯','U',7,j=>`스몰·빅 블라인드 시작 시 ×0.5 배수 누적하고 다른 조커 1개를 무작위로 파괴 (현재 ×${r2(1+.5*(j.v||0))})`,{f:(x,j)=>x.X(1+.5*(j.v||0)),st:j=>{if(S.bi<2){j.v=(j.v||0)+1;const o=S.jk.filter(t=>t!==j);if(o.length)kill(pick(o),'이(가) 광기에 휩쓸렸어요')}}}],
['seance','Séance','🔯','U',6,'스트레이트 플러시를 플레이하면 스펙트럴 카드 생성',{p:x=>{if(x.name==='Straight Flush')mkCn(rSpec())}}],
['vampire','Vampire','🧛','U',7,j=>`강화 카드가 득점하면 강화를 흡수해 ×0.1 배수 누적 (현재 ×${r2(1+.1*(j.v||0))})`,{f:(x,j)=>x.X(1+.1*(j.v||0)),p:(x,j)=>{const e=x.sc.filter(c=>c.e);j.v=(j.v||0)+e.length;e.forEach(c=>{delete c.e})}}],
['shortcut','Shortcut','↪️','U',7,'스트레이트를 한 칸씩 건너뛰어 만들 수 있어요 (예: 10 8 6 5 3)',{}],
['hologram','Hologram','🪩','U',7,j=>`덱에 카드가 추가될 때마다 ×0.25 배수 누적 (현재 ×${r2(1+.25*(j.v||0))})`,{f:(x,j)=>x.X(1+.25*(j.v||0))}],
['midas','Midas Mask','🥇','U',7,'득점한 얼굴 카드가 골드 카드로 바뀌어요',{p:x=>x.sc.filter(isFace).forEach(c=>{c.e='gold'})}],
['erosion','Erosion','🌊','U',6,()=>`덱이 52장보다 1장 적을 때마다 +4 배수 (현재 +${S?4*Math.max(0,52-S.full.length):0})`,{f:x=>x.M(4*Math.max(0,52-S.full.length))}],
['moon2','To the Moon','🌙','U',5,'라운드가 끝날 때 이자가 2배로 들어와요',{}],
['stonej','Stone Joker','🗻','U',6,()=>`덱의 스톤 카드 1장당 +25 칩 (현재 +${S?25*nEn('stone'):0})`,{f:x=>x.C(25*nEn('stone'))}],
['marble','Marble Joker','🪨','U',6,'블라인드 시작 시 덱에 스톤 카드 1장 추가',{st:()=>addDeck(mkCard(2+(Math.random()*13|0),rS(),{e:'stone'}),0)}],
['luckycat','Lucky Cat','🐈','U',6,j=>`럭키 카드가 발동할 때마다 ×0.25 배수 누적 (현재 ×${r2(1+.25*(j.v||0))})`,{f:(x,j)=>x.X(1+.25*((j.v||0)+(x.lucky||0))),p:(x,j)=>{j.v=(j.v||0)+(x.lucky||0)}}],
['bull','Bull','🐂','U',6,'보유 1G당 +2 칩',{f:x=>x.C(2*Math.max(0,S.money))}],
['ramen','Ramen','🍜','U',6,j=>`×${r2(2-.01*(j.v||0))} 배수, 카드를 1장 버릴 때마다 ×0.01씩 줄어요`,{f:(x,j)=>x.X(2-.01*(j.v||0)),dx:(cs,j)=>{j.v=(j.v||0)+cs.length;if(j.v>=100)kill(j,'을(를) 다 먹었어요')}}],
['seltzer','Seltzer','🥤','U',6,j=>`다음 ${10-(j.v||0)}핸드 동안 모든 득점 카드가 1번 더 발동`,{rt:()=>1,p:(x,j)=>{j.v=(j.v||0)+1;if(j.v>=10)kill(j,'을(를) 다 마셨어요')}}],
['castle','Castle','🏰','U',6,j=>`${SU[j.t||'s'][0]} 카드를 버릴 때마다 +3 칩 누적 (현재 +${j.v||0}, 문양은 라운드마다 바뀌어요)`,{init:j=>{j.t=rS()},f:(x,j)=>x.C(j.v||0),dx:(cs,j)=>{j.v=(j.v||0)+3*cs.filter(c=>su(c,j.t)).length},cl:j=>{j.t=rS()}}],
['mrbones','Mr. Bones','💀','U',5,'점수가 목표의 25% 이상이면 패배를 막아 주고 사라져요',{}],
['acrobat','Acrobat','🤸','U',6,'라운드 마지막 핸드에서 ×3 배수',{f:x=>S.hands===1&&x.X(3)}],
['sock','Sock and Buskin','🩰','U',6,'얼굴 카드가 득점할 때 1번 더 발동',{rt:c=>isFace(c)?1:0}],
['troubadour','Troubadour','🎻','U',6,'손패 크기 +2, 대신 라운드마다 핸드 -1',{st:()=>{S.hands--}}],
['certificate','Certificate','📜','U',6,'라운드 시작 시 무작위 씰이 붙은 카드 1장을 손패에 추가',{}],
['smeared','Smeared Joker','🖌️','U',7,'♥와 ♦, ♠와 ♣를 같은 문양으로 취급해요',{}],
['throwback','Throwback','📼','U',6,()=>`이번 런에서 스킵한 블라인드 1개당 ×0.25 배수 (현재 ×${S?r2(1+.25*S.st.skip):1})`,{f:x=>x.X(1+.25*S.st.skip)}],
['roughgem','Rough Gem','💠','U',7,'♦ 카드가 득점할 때마다 +1G',{oc:(c,x)=>su(c,'d')&&x.G(1)}],
['bloodstone','Bloodstone','🩸','U',7,'♥ 카드가 득점할 때마다 1/2 확률로 ×1.5 배수',{oc:(c,x)=>{if(su(c,'h')){if(x.real){if(chance(2))x.X(1.5)}else x.rnd=1}}}],
['arrowhead','Arrowhead','🏹','U',7,'♠ 카드가 득점할 때마다 +50 칩',{oc:(c,x)=>su(c,'s')&&x.C(50)}],
['onyx','Onyx Agate','🖤','U',7,'♣ 카드가 득점할 때마다 +7 배수',{oc:(c,x)=>su(c,'c')&&x.M(7)}],
['glassj','Glass Joker','🥃','U',6,j=>`글래스 카드가 깨질 때마다 ×0.75 배수 누적 (현재 ×${r2(1+.75*(j.v||0))})`,{f:(x,j)=>x.X(1+.75*(j.v||0))}],
['flowerpot','Flower Pot','🪴','U',6,'득점 카드에 ♦·♣·♥·♠가 모두 있으면 ×3 배수',{f:x=>['d','c','h','s'].every(t=>x.sc.some(c=>su(c,t)))&&x.X(3)}],
['merry','Merry Andy','🎈','U',7,'라운드마다 버리기 +3, 손패 크기 -1',{st:()=>{S.disc+=3}}],
['oops','Oops! All 6s','🎲','U',4,'모든 확률이 2배가 돼요 (1/4 → 2/4)',{}],
['idol','The Idol','🛐','U',6,j=>`${j.t?rk(j.t.v)+SU[j.t.s][0]:'지정 카드'}가 득점할 때마다 ×2 배수 (카드는 라운드마다 바뀌어요)`,{init:j=>{j.t=idolPick()},oc:(c,x,j)=>ns(c)&&j.t&&c.v===j.t.v&&su(c,j.t.s)&&x.X(2),cl:j=>{j.t=idolPick()}}],
['seeing','Seeing Double','👯','U',6,'득점 카드에 ♣ 카드와 다른 문양 카드가 함께 있으면 ×2 배수',{f:x=>x.sc.some(c=>su(c,'c'))&&x.sc.some(c=>ns(c)&&c.s!=='c'&&c.e!=='wild')&&x.X(2)}],
['matador','Matador','🎯','U',7,'보스 블라인드 능력이 발동한 핸드마다 +8G',{p:x=>{if(x.bt&&isBoss())gain(8)}}],
['satellite','Satellite','🛰️','U',6,()=>`사용한 플래닛 종류 1개당 라운드가 끝날 때 +1G (현재 ${S?S.st.pset.length:0}종)`,{cl:()=>S.st.pset.length}],
['cartomancer','Cartomancer','🧙','U',6,'블라인드 시작 시 타로 카드 1장 생성',{st:()=>{mkCn(rTarot())}}],
['astronomer','Astronomer','🔭','U',8,'상점의 플래닛 카드와 셀레스티얼 팩이 무료',{}],
['bootstraps','Bootstraps','👢','U',7,'보유 5G당 +2 배수',{f:x=>x.M(2*Math.floor(Math.max(0,S.money)/5))}],
['gift','Gift Card','🎁','U',6,'라운드가 끝날 때마다 모든 조커의 판매가 +1G',{cl:()=>{S.jk.forEach(o=>{o.sv=(o.sv||0)+1})}}],
['turtle','Turtle Bean','🫘','U',6,j=>`손패 크기 +${5-(j.v||0)}, 라운드마다 1씩 줄어요`,{cl:j=>{j.v=(j.v||0)+1;if(j.v>=5)kill(j,'을(를) 다 먹었어요')}}],
['trading','Trading Card','🔁','U',6,'라운드 첫 버리기가 1장이면 그 카드를 파괴하고 +3G',{dx:cs=>{if(!S.dused&&cs.length===1){destroy(cs[0]);gain(3)}}}],
['flash','Flash Card','⚡','U',5,j=>`상점을 새로고침할 때마다 +2 배수 누적 (현재 +${j.v||0})`,{f:(x,j)=>x.M(j.v||0)}],
['cloud9','Cloud 9','☁️','U',7,()=>`덱의 9 1장당 라운드가 끝날 때 +1G (현재 ${S?S.full.filter(c=>ns(c)&&c.v===9).length:4}장)`,{cl:()=>S.full.filter(c=>ns(c)&&c.v===9).length}],
['rocket','Rocket','🚀','U',6,j=>`라운드가 끝날 때 +${1+2*(j.v||0)}G, 보스를 깰 때마다 2G씩 늘어요`,{cl:j=>{const g=1+2*(j.v||0);if(isBoss())j.v=(j.v||0)+1;return g}}],
['luchador','Luchador','🤼','U',5,'판매하면 현재 보스 블라인드 능력을 해제해요',{sold:()=>{if(S.ph==='play'&&isBoss()){S.bossOff=1;toast('🤼 보스 능력이 해제됐어요!')}}}],
['sixth','Sixth Sense','6️⃣','U',6,'라운드 첫 핸드가 6 한 장이면 그 카드를 파괴하고 스펙트럴 카드 생성',{p:x=>{if(S.nhr===0&&x.cs.length===1&&ns(x.cs[0])&&x.cs[0].v===6){destroy(x.cs[0]);mkCn(rSpec())}}}],
['dna','DNA','🧬','R',8,'라운드 첫 핸드가 1장이면 그 카드의 영구 복사본을 덱과 손패에 추가',{p:x=>{if(S.nhr===0&&x.cs.length===1)addDeck(cloneCard(x.cs[0]),1)}}],
['vagabond','Vagabond','🎒','R',8,'4G 이하일 때 플레이하면 타로 카드 생성',{p:()=>{if(S.money<=4)mkCn(rTarot())}}],
['baron','Baron','🤴','R',8,'손패에 남은 K마다 ×1.5 배수',{oh:(c,x)=>ns(c)&&c.v===13&&x.X(1.5)}],
['obelisk','Obelisk','🗿','R',8,j=>`가장 많이 낸 족보가 아닌 핸드를 연속으로 낼 때마다 ×0.2 배수 누적, 가장 많이 낸 족보를 내면 초기화 (현재 ×${r2(1+.2*(j.v||0))})`,{f:(x,j)=>x.X(1+.2*(isTop(x)?0:(j.v||0)+1)),p:(x,j)=>{j.v=isTop(x)?0:(j.v||0)+1}}],
['campfire','Campfire','🏕️','R',9,j=>`카드를 판매할 때마다 ×0.25 배수 누적, 보스를 깨면 초기화 (현재 ×${r2(1+.25*(j.v||0))})`,{f:(x,j)=>x.X(1+.25*(j.v||0)),cl:j=>{if(isBoss())j.v=0}}],
['blueprint','Blueprint','📘','R',10,'오른쪽 조커의 능력을 복사해요',{}],
['brainstorm','Brainstorm','🧠','R',10,'맨 왼쪽 조커의 능력을 복사해요',{}],
['wee','Wee Joker','🐭','R',8,j=>`2가 득점할 때마다 +8 칩 누적 (현재 +${j.v||0})`,{f:(x,j)=>x.C((j.v||0)+(x.real?0:8*x.sc.filter(c=>ns(c)&&c.v===2).length)),oc:(c,x,j)=>{if(x.real&&ns(c)&&c.v===2)j.v=(j.v||0)+8}}],
['hitroad','Hit the Road','🛣️','R',8,j=>`이번 라운드에 버린 J 1장당 ×0.5 배수 (현재 ×${r2(1+.5*(j.v||0))})`,{f:(x,j)=>x.X(1+.5*(j.v||0)),dx:(cs,j)=>{j.v=(j.v||0)+cs.filter(c=>ns(c)&&c.v===11).length},cl:j=>{j.v=0}}],
['duo','The Duo','Ⅱ','R',8,'페어가 포함된 핸드에 ×2 배수',{f:x=>x.con.has('Pair')&&x.X(2)}],
['trio','The Trio','Ⅲ','R',8,'트리플이 포함된 핸드에 ×3 배수',{f:x=>x.con.has('Three of a Kind')&&x.X(3)}],
['family','The Family','Ⅳ','R',8,'포카드가 포함된 핸드에 ×4 배수',{f:x=>x.con.has('Four of a Kind')&&x.X(4)}],
['order','The Order','Ⅴ','R',8,'스트레이트가 포함된 핸드에 ×3 배수',{f:x=>x.con.has('Straight')&&x.X(3)}],
['tribe','The Tribe','Ⅵ','R',8,'플러시가 포함된 핸드에 ×2 배수',{f:x=>x.con.has('Flush')&&x.X(2)}],
['stuntman','Stuntman','🏍️','R',7,'+250 칩, 손패 크기 -2',{f:x=>x.C(250)}],
['driver','Driver\'s License','🪪','R',7,()=>`덱에 강화 카드가 16장 이상이면 ×3 배수 (현재 ${S?nEn():0}장)`,{f:x=>nEn()>=16&&x.X(3)}],
['burnt','Burnt Joker','♨️','R',8,'라운드 첫 버리기의 족보 레벨 +1',{dx:cs=>{if(!S.dused){const n=ev(cs).name;lvUp(n,1);toast(`♨️ ${hk(n)} 레벨 업!`)}}}],
['baseball','Baseball Card','⚾','R',8,'언커먼 조커마다 ×1.5 배수',{}],
['ancient','Ancient Joker','🏺','R',8,j=>`${SU[j.t||'h'][0]} 카드가 득점할 때마다 ×1.5 배수 (문양은 라운드마다 바뀌어요)`,{init:j=>{j.t=rS()},oc:(c,x,j)=>su(c,j.t)&&x.X(1.5),cl:j=>{j.t=rS()}}],
['echo','Echo Core','◈','R',9,'투 페어 이상의 족보에 ×1.5 배수 (네온 덱 오리지널)',{f:x=>!['High Card','Pair'].includes(x.name)&&x.X(1.5)}],
['glasscannon','Glass Cannon','✦','R',9,'×2.5 배수, 대신 라운드마다 핸드 -1 (네온 덱 오리지널)',{f:x=>x.X(2.5),st:()=>{S.hands--}}],
['canio','Canio','👹','L',20,j=>`얼굴 카드가 파괴될 때마다 ×1 배수 누적 (현재 ×${1+(j.v||0)})`,{f:(x,j)=>x.X(1+(j.v||0))}],
['triboulet','Triboulet','♛','L',20,'K와 Q가 득점할 때마다 ×2 배수',{oc:(c,x)=>ns(c)&&(c.v===12||c.v===13)&&x.X(2)}],
['yorick','Yorick','☠️','L',20,j=>`카드를 23장 버릴 때마다 ×1 배수 누적 (현재 ×${1+Math.floor((j.v||0)/23)}, ${23-(j.v||0)%23}장 남음)`,{f:(x,j)=>x.X(1+Math.floor((j.v||0)/23)),dx:(cs,j)=>{j.v=(j.v||0)+cs.length}}],
['chicot','Chicot','🎩','L',20,'모든 보스 블라인드 능력을 해제해요',{}],
['perkeo','Perkeo','🪞','L',20,'상점을 나갈 때 보유한 소모품 1장의 네거티브 복사본을 만들어요',{}]
];
const JD={};J.forEach(([id,n,i,r,c,d,h])=>{JD[id]=Object.assign({id,n,i,r,c,d},h)});
const JIDS=J.map(j=>j[0]);

/* ---------- 소모품 ---------- */
const en=e=>cs=>cs.forEach(c=>{c.e=e});
const suitTo=s=>cs=>cs.forEach(c=>{c.s=s});
const TA={
 fool:{n:'The Fool',kn:'바보',r:'0',i:'🎈',d:()=>`마지막으로 사용한 타로·플래닛 카드(${S&&S.lastC?cName(S.lastC):'없음'}) 1장을 생성`,ok:()=>S.lastC&&croom(),nr:'만들 카드가 없거나 소모품 칸이 가득 찼어요',u:()=>mkCn(S.lastC)},
 magician:{n:'The Magician',kn:'마법사',r:'I',i:'🪄',d:'선택한 카드 최대 2장을 럭키 카드로 강화',m:2,u:en('lucky')},
 priestess:{n:'The High Priestess',kn:'여사제',r:'II',i:'📿',d:'무작위 플래닛 카드를 최대 2장 생성',ok:()=>croom(),nr:'소모품 칸이 가득 찼어요',u:()=>{mkCn(rPlanet());mkCn(rPlanet())}},
 empress:{n:'The Empress',kn:'여황제',r:'III',i:'👸',d:'선택한 카드 최대 2장을 배수 카드로 강화 (+4 배수)',m:2,u:en('mult')},
 emperor:{n:'The Emperor',kn:'황제',r:'IV',i:'👑',d:'무작위 타로 카드를 최대 2장 생성',ok:()=>croom(),nr:'소모품 칸이 가득 찼어요',u:()=>{mkCn(rTarot('emperor'));mkCn(rTarot('emperor'))}},
 hiero:{n:'The Hierophant',kn:'교황',r:'V',i:'⛪',d:'선택한 카드 최대 2장을 보너스 카드로 강화 (+30 칩)',m:2,u:en('bonus')},
 lovers:{n:'The Lovers',kn:'연인',r:'VI',i:'💞',d:'선택한 카드 1장을 와일드 카드로 강화 (모든 문양으로 취급)',m:1,u:en('wild')},
 chariot:{n:'The Chariot',kn:'전차',r:'VII',i:'🛞',d:'선택한 카드 1장을 스틸 카드로 강화 (손패에 있으면 ×1.5 배수)',m:1,u:en('steel')},
 justice:{n:'Justice',kn:'정의',r:'VIII',i:'⚖️',d:'선택한 카드 1장을 글래스 카드로 강화 (×2 배수, 1/4 확률로 깨짐)',m:1,u:en('glass')},
 hermit:{n:'The Hermit',kn:'은둔자',r:'IX',i:'🏮',d:'보유 G를 2배로 (최대 +20G)',u:()=>gain(Math.max(0,Math.min(20,S.money)))},
 wheel:{n:'The Wheel of Fortune',kn:'운명의 수레바퀴',r:'X',i:'🎡',d:'1/4 확률로 에디션 없는 조커 1개에 호일·홀로·폴리크롬 중 하나를 부여',ok:()=>S.jk.some(j=>!j.ed),nr:'에디션을 받을 조커가 없어요',u:()=>{if(chance(4)){const j=pick(S.jk.filter(j=>!j.ed));j.ed=pick(['foil','holo','poly']);toast(`🎡 ${JD[j.id].n}에 ${ED[j.ed][0]}!`)}else toast('🎡 아쉽게도 꽝이에요')}},
 strength:{n:'Strength',kn:'힘',r:'XI',i:'💪',d:'선택한 카드 최대 2장의 숫자를 1 올려요 (K→A, A→2)',m:2,u:cs=>cs.forEach(c=>{if(ns(c))c.v=c.v===14?2:c.v+1})},
 hanged:{n:'The Hanged Man',kn:'매달린 남자',r:'XII',i:'🙃',d:'선택한 카드 최대 2장을 파괴',m:2,u:cs=>cs.forEach(destroy)},
 death:{n:'Death',kn:'죽음',r:'XIII',i:'🥀',d:'카드 2장을 고르면 왼쪽 카드가 오른쪽 카드와 똑같아져요',m:2,mn:2,u:cs=>{const[a,b]=cs;['v','s','e','ed','sl','pc'].forEach(k=>{a[k]=b[k]})}},
 temperance:{n:'Temperance',kn:'절제',r:'XIV',i:'🍷',d:()=>`보유 조커의 판매가 합계만큼 G 획득 (최대 50G, 지금 ${S?Math.min(50,S.jk.reduce((a,j)=>a+sv(j),0)):0}G)`,u:()=>gain(Math.min(50,S.jk.reduce((a,j)=>a+sv(j),0)))},
 devil:{n:'The Devil',kn:'악마',r:'XV',i:'😈',d:'선택한 카드 1장을 골드 카드로 강화 (라운드 끝에 손패에 있으면 +3G)',m:1,u:en('gold')},
 tower:{n:'The Tower',kn:'탑',r:'XVI',i:'🗼',d:'선택한 카드 1장을 스톤 카드로 강화 (+50 칩, 숫자·문양 없음)',m:1,u:en('stone')},
 star:{n:'The Star',kn:'별',r:'XVII',i:'⭐',d:'선택한 카드 최대 3장을 ♦로 바꿔요',m:3,u:suitTo('d')},
 moon:{n:'The Moon',kn:'달',r:'XVIII',i:'🌙',d:'선택한 카드 최대 3장을 ♣로 바꿔요',m:3,u:suitTo('c')},
 sun:{n:'The Sun',kn:'태양',r:'XIX',i:'☀️',d:'선택한 카드 최대 3장을 ♥로 바꿔요',m:3,u:suitTo('h')},
 judgement:{n:'Judgement',kn:'심판',r:'XX',i:'📯',d:'무작위 조커 1개 생성',ok:()=>jroom(),nr:'조커 칸이 가득 찼어요',u:()=>addJk(rJoker())},
 world:{n:'The World',kn:'세계',r:'XXI',i:'🌍',d:'선택한 카드 최대 3장을 ♠로 바꿔요',m:3,u:suitTo('s')}
};
const PL={pluto:['Pluto','High Card',265,'명왕성'],mercury:['Mercury','Pair',30,'수성'],uranus:['Uranus','Two Pair',180,'천왕성'],venus:['Venus','Three of a Kind',45,'금성'],saturn:['Saturn','Straight',38,'토성'],jupiter:['Jupiter','Flush',20,'목성'],earth:['Earth','Full House',205,'지구'],mars:['Mars','Four of a Kind',5,'화성'],neptune:['Neptune','Straight Flush',225,'해왕성'],planetx:['Planet X','Five of a Kind',300,'행성 X'],ceres:['Ceres','Flush House',120,'세레스'],eris:['Eris','Flush Five',340,'에리스']};
const planetOf=h=>Object.keys(PL).find(k=>PL[k][1]===h);
const rEnh=()=>pick(['bonus','mult','wild','glass','steel','gold','lucky']);
const SP={
 familiar:{n:'Familiar',kn:'사역마',i:'🐈‍⬛',d:'손패의 무작위 카드 1장을 파괴하고, 강화된 얼굴 카드 3장을 손패에 추가',h:1,u:(cs,H)=>{if(H.length)destroy(pick(H));for(let i=0;i<3;i++)addDeck(mkCard(pick([11,12,13]),rS(),{e:rEnh()}),1)}},
 grim:{n:'Grim',kn:'사신',i:'⚰️',d:'손패의 무작위 카드 1장을 파괴하고, 강화된 A 2장을 손패에 추가',h:1,u:(cs,H)=>{if(H.length)destroy(pick(H));for(let i=0;i<2;i++)addDeck(mkCard(14,rS(),{e:rEnh()}),1)}},
 incant:{n:'Incantation',kn:'주문',i:'🕯️',d:'손패의 무작위 카드 1장을 파괴하고, 강화된 숫자 카드(2~10) 4장을 손패에 추가',h:1,u:(cs,H)=>{if(H.length)destroy(pick(H));for(let i=0;i<4;i++)addDeck(mkCard(2+(Math.random()*9|0),rS(),{e:rEnh()}),1)}},
 talisman:{n:'Talisman',kn:'부적',i:'🔱',d:'선택한 카드 1장에 골드 씰 (득점할 때 +3G)',m:1,u:cs=>cs.forEach(c=>{c.sl='gold'})},
 aura:{n:'Aura',kn:'오라',i:'🌈',d:'선택한 카드 1장에 호일·홀로·폴리크롬 중 하나를 부여',m:1,u:cs=>cs.forEach(c=>{c.ed=pick(['foil','holo','poly'])})},
 wraith:{n:'Wraith',kn:'망령',i:'👻',d:'무작위 레어 조커 1개를 만들고 G가 0이 돼요',ok:()=>jroom(),nr:'조커 칸이 가득 찼어요',u:()=>{addJk(rJoker('R'));S.money=Math.min(S.money,0)}},
 sigil:{n:'Sigil',kn:'인장',i:'🔣',d:'손패의 모든 카드를 같은 무작위 문양으로 바꿔요',h:1,u:(cs,H)=>{const s=rS();H.forEach(c=>{c.s=s})}},
 ouija:{n:'Ouija',kn:'위자',i:'🔤',d:'손패의 모든 카드를 같은 무작위 숫자로 바꾸고, 손패 크기 -1',h:1,u:(cs,H)=>{const v=2+(Math.random()*13|0);H.forEach(c=>{if(ns(c))c.v=v});S.hsMod--}},
 ecto:{n:'Ectoplasm',kn:'엑토플라즘',i:'🫧',d:'에디션 없는 무작위 조커 1개를 네거티브로 만들고, 손패 크기 -1',ok:()=>S.jk.some(j=>!j.ed),nr:'에디션 없는 조커가 없어요',u:()=>{pick(S.jk.filter(j=>!j.ed)).ed='neg';S.hsMod--}},
 immolate:{n:'Immolate',kn:'분신',i:'🌋',d:'손패의 무작위 카드 최대 5장을 파괴하고 +20G',h:1,u:(cs,H)=>{shuffle(H.slice()).slice(0,5).forEach(destroy);gain(20)}},
 ankh:{n:'Ankh',kn:'앙크',i:'☥',d:'무작위 조커 1개를 복제하고 나머지 조커를 모두 파괴',ok:()=>S.jk.length>0,nr:'조커가 없어요',u:()=>{const k=pick(S.jk);const c=Object.assign({},k,{u:++S.nid});if(c.ed==='neg')c.ed=null;S.jk=[k,c]}},
 deja:{n:'Deja Vu',kn:'데자뷔',i:'♾️',d:'선택한 카드 1장에 레드 씰 (효과 1번 더 발동)',m:1,u:cs=>cs.forEach(c=>{c.sl='red'})},
 hex:{n:'Hex',kn:'저주',i:'☯️',d:'에디션 없는 무작위 조커 1개를 폴리크롬으로 만들고 나머지 조커를 모두 파괴',ok:()=>S.jk.some(j=>!j.ed),nr:'에디션 없는 조커가 없어요',u:()=>{const k=pick(S.jk.filter(j=>!j.ed));k.ed='poly';S.jk=[k]}},
 trance:{n:'Trance',kn:'무아지경',i:'💫',d:'선택한 카드 1장에 블루 씰',m:1,u:cs=>cs.forEach(c=>{c.sl='blue'})},
 medium:{n:'Medium',kn:'영매',i:'🪬',d:'선택한 카드 1장에 퍼플 씰',m:1,u:cs=>cs.forEach(c=>{c.sl='purple'})},
 cryptid:{n:'Cryptid',kn:'크립티드',i:'🦕',d:'선택한 카드 1장의 복사본 2장을 덱과 손패에 추가',m:1,u:cs=>{for(let i=0;i<2;i++)addDeck(cloneCard(cs[0]),1)}},
 soul:{n:'The Soul',kn:'영혼',i:'🌟',d:'전설 조커 1개 생성',ok:()=>jroom(),nr:'조커 칸이 가득 찼어요',u:()=>addJk(rJoker('L'))},
 blackhole:{n:'Black Hole',kn:'블랙홀',i:'⚫',d:'모든 족보의 레벨 +1',u:()=>HN.forEach(h=>lvUp(h,1))}
};
function CD(id){if(TA[id])return Object.assign({k:'t'},TA[id]);if(PL[id]){const p=PL[id];return{k:'p',n:p[0],kn:p[3],h:p[1],hu:p[2],d:()=>`${hk(p[1])} 레벨 +1 (지금 Lv.${S?lv(p[1]):1} → 레벨마다 +${HT[p[1]][2]} 칩, +${HT[p[1]][3]} 배수)`}}if(SP[id])return Object.assign({k:'s'},SP[id]);return null}
const cName=id=>{const d=CD(id);return d?d.kn||d.n:''};
const cdesc=id=>{const d=CD(id).d;return typeof d==='function'?d():d};
const csub=id=>{const d=CD(id);return({t:'타로 카드 · 3G',p:'플래닛 카드 · 3G',s:'스펙트럴 카드'})[d.k]+(d.n&&d.kn?' · '+d.n:'')};

/* ---------- 태그 · 바우처 · 팩 ---------- */
const TAG={
 econ:{kn:'경제 태그',i:'💰',d:'보유 G를 2배로 (최대 +40G)',now:()=>gain(Math.max(0,Math.min(40,S.money)))},
 handy:{kn:'핸디 태그',i:'🖐️',d:'이번 런에서 플레이한 핸드 1회당 +1G',now:()=>gain(S.st.hands)},
 garbage:{kn:'가비지 태그',i:'🗑️',d:'이번 런에서 쓰지 않고 남긴 버리기 1회당 +1G',now:()=>gain(S.st.udisc)},
 speed:{kn:'스피드 태그',i:'⏭️',d:'이번 런에서 스킵한 블라인드 1개당 +5G',now:()=>gain(5*S.st.skip)},
 invest:{kn:'투자 태그',i:'📈',d:'다음 보스 블라인드를 깨면 +25G'},
 coupon:{kn:'쿠폰 태그',i:'🎫',d:'다음 상점의 처음 카드와 부스터 팩이 모두 무료'},
 d6:{kn:'D6 태그',i:'🎲',d:'다음 상점의 새로고침이 0G부터 시작'},
 rare:{kn:'레어 태그',i:'❤️',d:'다음 상점에 무료 레어 조커가 등장'},
 uncommon:{kn:'언커먼 태그',i:'💚',d:'다음 상점에 무료 언커먼 조커가 등장'},
 foil:{kn:'호일 태그',i:'🔷',d:'다음 상점의 첫 조커가 무료 호일 에디션'},
 holo:{kn:'홀로 태그',i:'🌈',d:'다음 상점의 첫 조커가 무료 홀로그래픽 에디션'},
 poly:{kn:'폴리크롬 태그',i:'🎆',d:'다음 상점의 첫 조커가 무료 폴리크롬 에디션',a:2},
 neg:{kn:'네거티브 태그',i:'⬛',d:'다음 상점의 첫 조커가 무료 네거티브 에디션',a:2},
 charm:{kn:'참 태그',i:'🔮',d:'무료 메가 아르카나 팩을 바로 열어요',pk:['arcana','m']},
 meteor:{kn:'메테오 태그',i:'☄️',d:'무료 메가 셀레스티얼 팩을 바로 열어요',pk:['celestial','m']},
 buffoon:{kn:'버푼 태그',i:'🤡',d:'무료 메가 버푼 팩을 바로 열어요',pk:['buffoon','m']},
 standard:{kn:'스탠다드 태그',i:'🂡',d:'무료 메가 스탠다드 팩을 바로 열어요',pk:['standard','m']},
 ethereal:{kn:'에테리얼 태그',i:'👻',d:'무료 스펙트럴 팩을 바로 열어요',pk:['spectral','n'],a:2},
 topup:{kn:'충전 태그',i:'⬆️',d:'커먼 조커를 최대 2개 생성 (빈 칸 필요)',now:()=>{for(let i=0;i<2;i++)if(jroom())addJk(rJoker('C'))}},
 orbital:{kn:'궤도 태그',i:'🛰️',d:t=>`${hk(t.h||'Pair')} 레벨 +3`,now:t=>lvUp(t.h,3)},
 boss:{kn:'보스 태그',i:'👿',d:'이번 앤티의 보스 블라인드를 다시 뽑아요',now:()=>{S.bossId=chooseBoss(S.bossId)}},
 juggle:{kn:'저글 태그',i:'🤹',d:'다음 라운드에 손패 크기 +3'},
 voucher:{kn:'바우처 태그',i:'🎟️',d:'다음 상점에 바우처 1장 추가'}
};
const tagD=t=>{const d=TAG[t.id].d;return typeof d==='function'?d(t):d};
const VO={over:['Overstock','📦','상점의 카드 칸 +1'],clear:['Clearance Sale','🏷️','상점 가격 25% 할인'],hone:['Hone','💎','에디션 조커가 2배 더 자주 등장'],sur:['Reroll Surplus','🔄','새로고침 비용 -2G'],ball:['Crystal Ball','🔮','소모품 칸 +1'],tele:['Telescope','🔭','셀레스티얼 팩에 가장 많이 낸 족보의 플래닛이 항상 들어 있어요'],grab:['Grabber','✊','라운드마다 핸드 +1'],waste:['Wasteful','🗑️','라운드마다 버리기 +1'],seed:['Seed Money','🌱','이자 상한 5G → 10G'],brush:['Paint Brush','🖌️','손패 크기 +1'],tmerch:['Tarot Merchant','🃏','상점에 타로 카드가 더 자주 등장'],pmerch:['Planet Merchant','🪐','상점에 플래닛 카드가 더 자주 등장'],hiero:['Hieroglyph','🔺','앤티 -1, 대신 라운드마다 핸드 -1'],anti:['Antimatter','⚛️','조커 칸 +1']};
const PKD={arcana:['아르카나 팩','🔮','#7b4dff',3,'타로 카드'],celestial:['셀레스티얼 팩','🪐','#2a7bff',3,'플래닛 카드'],buffoon:['버푼 팩','🤡','#e8365a',2,'조커'],standard:['스탠다드 팩','🂡','#8a7f6a',3,'트럼프 카드'],spectral:['스펙트럴 팩','👻','#1fb3a3',2,'스펙트럴 카드']};
const PZ={n:['',0,1,4],j:['점보 ',2,1,6],m:['메가 ',2,2,8]};
const pinfo=p=>{const d=PKD[p.t],z=PZ[p.z];return{name:z[0]+d[0],n:d[3]+z[1],k:z[2],price:z[3],d:`${d[3]+z[1]}장 중 ${z[2]}장을 골라요 (${d[4]})`}};

/* ---------- 상태와 도우미 ---------- */
let S=null,SAVED=null,shown=0,LH=new Set(),LM=null,PF=null;
const pick=a=>a[Math.random()*a.length|0];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const sample=(a,n)=>shuffle(a.slice()).slice(0,n);
const wpick=o=>{let t=Math.random()*Object.values(o).reduce((a,b)=>a+b,0);for(const k in o){t-=o[k];if(t<0)return k}return Object.keys(o)[0]};
const rS=()=>pick(['s','h','c','d']);
const r2=n=>+(+n).toFixed(2);
const fm=n=>{n=Math.floor(n);return Math.abs(n)<1e11?n.toLocaleString('ko-KR'):n.toExponential(2).replace('e+','e')};
const fx=n=>n>=1e7?fm(n):String(+(+n).toFixed(n>=100?0:n>=10?1:2));
function mkCard(v,s,o){return Object.assign({id:'c'+(++S.nid),v,s},o||{})}
const cloneCard=c=>Object.assign({},c,{id:'c'+(++S.nid)});
const has=id=>S.jk.some(j=>j.id===id&&!j.off);
const cntJ=id=>S.jk.filter(j=>j.id===id&&!j.off).length;
const jdesc=j=>{const d=JD[j.id].d;return typeof d==='function'?d(j):d};
const jslots=()=>5+(S.vo.anti?1:0)+S.jk.filter(j=>j.ed==='neg').length;
const jroom=()=>S.jk.length<jslots();
const cslots=()=>2+(S.vo.ball?1:0)+S.cn.filter(c=>c.neg).length;
const croom=()=>S.cn.length<cslots();
const jcost=j=>JD[j.id].c+({foil:2,holo:3,poly:5,neg:5}[j.ed]||0);
const sv=j=>Math.max(1,Math.floor(jcost(j)/2))+(j.sv||0);
const chance=n=>Math.random()*n<Math.pow(2,cntJ('oops'));
const isFace=c=>ns(c)&&(has('pareidolia')||(c.v>10&&c.v<14));
const su=(c,t)=>{if(!ns(c))return false;if(c.e==='wild'||c.s===t)return true;return has('smeared')&&!!RED[c.s]===!!RED[t]};
const isBoss=()=>S.bi===2;
const bossOn=()=>S.ph==='play'&&isBoss()&&!S.bossOff&&!has('chicot');
const bossIs=id=>bossOn()&&S.bossId===id;
function dbf(c){if(!bossOn())return false;if(S.bossId==='leaf')return !S.leafOK;const b=BOSS[S.bossId];if(b.suit)return su(c,b.suit);if(S.bossId==='plant')return isFace(c);return false}
const lv=n=>S.lv[n]||1;
const hb=(n,L)=>[HT[n][0]+HT[n][2]*(L-1),HT[n][1]+HT[n][3]*(L-1)];
const lvUp=(h,n)=>{S.lv[h]=Math.max(1,lv(h)+n)};
const bmul=()=>isBoss()?(BOSS[S.bossId].m||2):BL[S.bi].m;
const tgt=()=>Math.floor(base(S.ante)*bmul());
const hs=()=>Math.max(1,8+(S.vo.brush?1:0)+cntJ('juggler')+2*cntJ('troubadour')+S.jk.filter(j=>j.id==='turtle'&&!j.off).reduce((a,j)=>a+5-(j.v||0),0)-cntJ('merry')-2*cntJ('stuntman')+S.hsMod-(bossIs('manacle')?1:0)+S.juggle);
const nEn=e=>S.full.filter(c=>e?c.e===e:c.e).length;
const stencilX=()=>Math.max(1,jslots()-S.jk.length+cntJ('stencil'));
const gain=n=>{if(n)S.money+=n};
const bump=(id,n)=>S.jk.forEach(j=>{if(j.id===id)j.v=(j.v||0)+n});
const idolPick=()=>{const c=S&&S.full.filter(ns);const t=c&&c.length?pick(c):{v:14,s:'s'};return{v:t.v,s:t.s}};
function topSet(){let m=0;HN.forEach(h=>{m=Math.max(m,S.hc[h]||0)});return m?HN.filter(h=>(S.hc[h]||0)===m):[]}
function mostOne(){if(!S)return null;const t=topSet();return t[t.length-1]||null}
const isTop=x=>(x.real?S.topH:topSet()).includes(x.name);
function seen(id,l){if((REC.seen[id]||0)<l){REC.seen[id]=l;saveRec()}}
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;$('#toasts').appendChild(t);setTimeout(()=>t.remove(),2700)}
function kill(j,msg){const k=S.jk.indexOf(j);if(k>=0){S.jk.splice(k,1);toast(`${JD[j.id].i} ${JD[j.id].n}${msg||'이(가) 파괴됐어요'}`)}}
function destroy(c){const rm=a=>{const k=a?a.indexOf(c):-1;if(k>=0)a.splice(k,1)};rm(S.full);rm(S.hand);rm(S.deck);if(S.pack)rm(S.pack.hand);S.sel.delete(c.id);if(isFace(c))bump('canio',1)}
function addDeck(c,toHand){S.full.push(c);if(toHand){if(S.pack&&S.pack.hand)S.pack.hand.push(c);else if(S.ph==='play')S.hand.push(c)}bump('hologram',1)}
function addJk(id,ed){if(!id)return false;if(!jroom()&&ed!=='neg')return false;const j={id,ed:ed||null,u:++S.nid};const d=JD[id];if(d.init)d.init(j);S.jk.push(j);seen(id,2);return true}
function mkCn(id,neg){if(!id)return false;if(!neg&&!croom())return false;S.cn.push({id,neg:!!neg});return true}
function rJoker(rar,ex){ex=ex||[];const pool=Object.values(JD).filter(d=>(rar?d.r===rar:d.r!=='L')&&!S.jk.some(j=>j.id===d.id)&&!ex.includes(d.id)&&!(d.id==='cavendish'&&!S.gx)&&!(d.id==='gros'&&S.gx));if(!pool.length)return null;if(rar)return pick(pool).id;const r=wpick({C:70,U:25,R:5});const p2=pool.filter(d=>d.r===r);return pick(p2.length?p2:pool).id}
function rEd(){const m=S.vo.hone?2:1,r=Math.random();return r<.004*m?'neg':r<.01*m?'poly':r<.03*m?'holo':r<.06*m?'foil':null}
const rTarot=ex=>pick(Object.keys(TA).filter(k=>k!==ex));
const rPlanet=()=>pick(Object.keys(PL).filter(k=>!SECRET.includes(PL[k][1])||S.hc[PL[k][1]]));
const rSpec=()=>{const r=Math.random();if(r<.03)return'soul';if(r<.06)return'blackhole';return pick(Object.keys(SP).filter(k=>k!=='soul'&&k!=='blackhole'))};
function chooseBoss(not){const fin=S.ante%8===0;let pool=Object.keys(BOSS).filter(k=>fin?BOSS[k].fin:!BOSS[k].fin&&BOSS[k].a<=S.ante);let p2=pool.filter(k=>!S.bused.includes(k)&&k!==not);if(!p2.length){S.bused=S.bused.filter(k=>!pool.includes(k));p2=pool.filter(k=>k!==not)}const b=pick(p2.length?p2:pool);S.bused.push(b);return b}
function mkTag(){const ks=Object.keys(TAG).filter(k=>(TAG[k].a||1)<=S.ante);const id=pick(ks);const t={id};if(id==='orbital')t.h=pick(NORM);return t}
const rVoucher=not=>{const ks=Object.keys(VO).filter(k=>!S.vo[k]&&k!==not);return ks.length?pick(ks):null};
function newAnte(){S.bossId=chooseBoss();S.vouch=rVoucher();S.tags=[mkTag(),mkTag()]}
function newRun(){
 S={ph:'title',ante:1,bi:0,money:4,nid:0,jk:[],cn:[],full:[],deck:[],hand:[],sel:new Set(),sort:'rank',score:0,hands:4,disc:3,lv:{},hc:{},pl:{},vo:{},
  st:{hands:0,tarot:0,planet:0,pset:[],skip:0,udisc:0,round:0,best:0},bossId:null,bused:[],vouch:null,tags:[],ptag:[],shop:null,pack:null,psel:0,
  lock:0,last:null,stage:null,tip:null,menu:0,rw:null,hsMod:0,gx:0,lastC:null,endless:0,rid:Date.now(),recd:0,bossOff:0,leafOK:0,nhr:0,dused:0,flip:0,juggle:0,mouth:null,oxh:null,topH:[],ssel:null,focus:null,pcs:-1};
 for(const s in SU)for(let v=2;v<=14;v++)S.full.push(mkCard(v,s));
 newAnte();shown=0;
}

/* ---------- 족보 판정 ---------- */
function ev(cs){
 const rkd=cs.filter(ns),cnt={};rkd.forEach(c=>{(cnt[c.v]=cnt[c.v]||[]).push(c)});
 const gs=Object.values(cnt).sort((a,b)=>b.length-a.length||b[0].v-a[0].v);
 const need=has('fourf')?4:5;
 let fl=null;for(const t of ['s','h','c','d']){const m=rkd.filter(c=>su(c,t));if(m.length>=need&&(!fl||m.length>fl.length))fl=m}
 let st=null;
 if(rkd.length>=need){const gap=has('shortcut')?2:1,byV={};rkd.forEach(c=>{(byV[c.v]=byV[c.v]||[]).push(c);if(c.v===14)(byV[1]=byV[1]||[]).push(c)});
  const vs=Object.keys(byV).map(Number).sort((a,b)=>a-b);let best=[],cur=[vs[0]];
  for(let i=1;i<vs.length;i++){if(vs[i]-vs[i-1]<=gap)cur.push(vs[i]);else{if(cur.length>best.length)best=cur;cur=[vs[i]]}}if(cur.length>best.length)best=cur;
  if(best.length>=need){const set=new Set();best.forEach(v=>set.add(byV[v][0]));if(set.size>=need)st=[...set]}}
 const g0=gs[0]?gs[0].length:0,g1=gs[1]?gs[1].length:0;let name;
 if(g0>=5&&fl)name='Flush Five';else if(g0===3&&g1>=2&&fl)name='Flush House';else if(g0>=5)name='Five of a Kind';
 else if(st&&fl)name='Straight Flush';else if(g0===4)name='Four of a Kind';else if(g0===3&&g1>=2)name='Full House';
 else if(fl)name='Flush';else if(st)name='Straight';else if(g0===3)name='Three of a Kind';
 else if(g0===2&&g1===2)name='Two Pair';else if(g0===2)name='Pair';else name='High Card';
 let sc;
 if(has('splash'))sc=cs.slice();
 else{const T=new Set();
  if(g0>=2)gs.filter(g=>g.length>=2).forEach(g=>g.forEach(c=>T.add(c)));
  if(name.includes('Flush')&&fl)fl.forEach(c=>T.add(c));
  if(name.includes('Straight')&&st)st.forEach(c=>T.add(c));
  if(name==='High Card'&&rkd.length)T.add(rkd.reduce((a,b)=>b.v>a.v?b:a));
  cs.forEach(c=>{if(!ns(c))T.add(c)});sc=cs.filter(c=>T.has(c))}
 const con=new Set([name]);
 if(g0>=2)con.add('Pair');if(g0>=3)con.add('Three of a Kind');if(g0>=4)con.add('Four of a Kind');if(g0>=2&&g1>=2)con.add('Two Pair');
 if(st)con.add('Straight');if(fl)con.add('Flush');if(g0>=3&&g1>=2)con.add('Full House');if(st&&fl)con.add('Straight Flush');
 return{name,sc,con}
}
function effJ(){const L=S.jk,out=[];L.forEach((Jj,i)=>{if(Jj.off)return;let d=JD[Jj.id],src=Jj,k=i,n=0;
 while(d&&(d.id==='blueprint'||d.id==='brainstorm')&&n++<8){const t=d.id==='blueprint'?k+1:0;if(t===k||!L[t]||L[t].off){d=null;break}k=t;src=L[t];d=JD[src.id]}
 out.push({d:d||{},j:src,i})});return out}
/* ---------- 점수 계산 ---------- */
function calc(cs,real){
 const E=ev(cs),name=E.name;
 const x={name,cs,con:E.con,scAll:E.sc,real,g:0,rnd:0,log:[],mk:[],lucky:0,bt:0,zero:0,tg:''};
 let L=lv(name);if(bossIs('arm')&&L>1){L--;x.arm=1;x.bt=1}
 let[bc,bm]=hb(name,L);if(bossIs('flint')){bc=Math.ceil(bc/2);bm=Math.ceil(bm/2);x.bt=1}
 x.L=L;x.chips=bc;x.mult=bm;x.b0=[bc,bm];
 const push=(k,v)=>x.log.push([k,v,x.tg,x.chips,x.mult]);
 x.C=v=>{if(v){x.chips+=v;push('c',v)}};x.M=v=>{if(v){x.mult+=v;push('m',v)}};x.X=v=>{if(v!==1){x.mult*=v;push('x',v)}};x.G=v=>{if(v){x.g+=v;push('$',v)}};
 if(bossIs('psychic')&&cs.length<5){x.zero=1;x.zr='5장을 내야 해요'}
 if(bossIs('eye')&&S.pl[name]){x.zero=1;x.zr='이미 낸 족보예요'}
 if(bossIs('mouth')&&S.mouth&&S.mouth!==name){x.zero=1;x.zr=hk(S.mouth)+'만 낼 수 있어요'}
 if(x.zero)x.bt=1;
 x.sc=E.sc.filter(c=>!dbf(c));if(x.sc.length<E.sc.length)x.bt=1;
 x.held=S.hand.filter(c=>!cs.includes(c)&&!dbf(c));
 const ef=effJ();
 x.sc.forEach(c=>{let t=1+(c.sl==='red'?1:0);ef.forEach(e=>{if(e.d.rt)t+=e.d.rt(c,x,e.j)||0});
  for(let k=0;k<t;k++){x.tg='c:'+c.id;
   x.C(ns(c)?cv(c):50);if(c.pc)x.C(c.pc);
   if(c.e==='bonus')x.C(30);if(c.e==='mult')x.M(4);if(c.e==='glass')x.X(2);
   if(c.e==='lucky'){if(real){if(chance(5)){x.M(20);x.lucky++}if(chance(15)){x.G(20);x.lucky++}}else x.rnd=1}
   if(c.ed==='foil')x.C(50);if(c.ed==='holo')x.M(10);if(c.ed==='poly')x.X(1.5);
   if(c.sl==='gold')x.G(3);
   ef.forEach(e=>{if(e.d.oc){x.tg='j:'+e.i;e.d.oc(c,x,e.j)}})}});
 x.held.forEach(c=>{const t=1+(c.sl==='red'?1:0)+cntJ('mime');for(let k=0;k<t;k++){x.tg='c:'+c.id;if(c.e==='steel')x.X(1.5);ef.forEach(e=>{if(e.d.oh){x.tg='j:'+e.i;e.d.oh(c,x,e.j)}})}});
 ef.forEach(e=>{const Jj=S.jk[e.i];x.tg='j:'+e.i;if(Jj.ed==='foil')x.C(50);if(Jj.ed==='holo')x.M(10);if(e.d.f)e.d.f(x,e.j);if(Jj.ed==='poly')x.X(1.5);
  if(JD[Jj.id].r==='U'){const n=cntJ('baseball');for(let k=0;k<n;k++)x.X(1.5)}});
 x.gain=x.zero?0:Math.floor(x.chips*x.mult);
 return x
}

/* ---------- 게임 흐름 ---------- */
function sortH(){if(S.sort==='free')return;const o=c=>SU[c.s][1];S.hand.sort(S.sort==='rank'?(a,b)=>(ns(b)-ns(a))||b.v-a.v||o(a)-o(b):(a,b)=>(ns(b)-ns(a))||o(a)-o(b)||b.v-a.v)}
function draw(){while(S.hand.length<hs()&&S.deck.length)S.hand.push(S.deck.pop());sortH()}
function heartRoll(){S.jk.forEach(j=>{j.off=0});if(bossIs('heart')&&S.jk.length>1)pick(S.jk).off=1}
function start(){
 S.ph='play';S.st.round++;S.deck=shuffle(S.full.slice());S.hand=[];S.sel.clear();S.score=0;shown=0;S.last=null;S.stage=null;S.pl={};S.mouth=null;S.nhr=0;S.dused=0;S.bossOff=0;S.leafOK=0;S.flip=0;S.focus=null;
 S.hands=4+(S.vo.grab?1:0)-(S.vo.hiero?1:0);S.disc=3+(S.vo.waste?1:0);
 const jg=S.ptag.indexOf('juggle');S.juggle=jg>=0?3:0;if(jg>=0)S.ptag.splice(jg,1);
 if(bossOn()){if(S.bossId==='needle')S.hands=1;if(S.bossId==='water')S.disc=0;if(S.bossId==='ox')S.oxh=mostOne()||'High Card'}
 S.jk.slice().forEach(j=>{const d=JD[j.id];if(d.st&&S.jk.includes(j))d.st(j)});
 S.hands=Math.max(1,S.hands);S.disc=Math.max(0,S.disc);
 if(bossIs('acorn')&&S.jk.length){shuffle(S.jk);S.flip=1}
 heartRoll();draw();
 S.jk.forEach(j=>{if(j.id==='certificate'&&!j.off){const c=mkCard(2+(Math.random()*13|0),rS(),{sl:pick(['gold','red','blue','purple'])});S.full.push(c);S.hand.push(c);bump('hologram',1)}});
 sortH();sf('deal');if(bossOn())setTimeout(()=>sf('boss'),250);R();
}
const selArr=()=>S.hand.filter(c=>S.sel.has(c.id));
function play(){
 if(S.lock||S.ph!=='play'||!S.sel.size)return;
 const cs=selArr(),nm=ev(cs).name;
 S.topH=topSet();S.hc[nm]=(S.hc[nm]||0)+1;S.st.hands++;
 const x=calc(cs,true);
 if(x.arm)S.lv[nm]=Math.max(1,lv(nm)-1);
 if(S.focus&&S.focus.startsWith('c:'))S.focus=null;S.lock=1;S.last=x;S.stage=cs;S.hand=S.hand.filter(c=>!S.sel.has(c.id));S.sel.clear();
 sf('play');vib(10);R();
 runFx(x,()=>finishPlay(x,cs,nm));
}
function finishPlay(x,cs,nm){
 S.score+=x.gain;gain(x.g);S.st.best=Math.max(S.st.best,x.gain);
 if(bossOn()){if(S.bossId==='mouth'&&!S.mouth)S.mouth=nm;if(S.bossId==='tooth'){S.money-=cs.length;x.bt=1}if(S.bossId==='ox'&&nm===S.oxh){S.money=Math.min(S.money,0);x.bt=1;toast('🐂 G가 0이 됐어요')}}
 S.pl[nm]=1;
 S.jk.slice().forEach(j=>{if(j.off||!S.jk.includes(j))return;const d=JD[j.id];if(d.p)d.p(x,j)});
 x.mk.forEach(id=>mkCn(id));
 x.sc.forEach(c=>{if(c.e==='glass'&&S.full.includes(c)&&chance(4)){destroy(c);bump('glassj',1);sf('brk');toast('🔷 글래스 카드가 깨졌어요')}});
 S.nhr++;S.hands--;S.stage=null;
 if(bossIs('hook')&&S.hand.length){sample(S.hand,2).forEach(c=>S.hand.splice(S.hand.indexOf(c),1));toast('🪝 손패에서 2장이 버려졌어요')}
 heartRoll();S.lock=0;
 if(S.score>=tgt())return roundWin();
 if(S.hands<=0)return roundLose();
 draw();if(!S.hand.length)return roundLose();
 R();animScore();
}
function discard(){
 if(S.lock||S.ph!=='play'||!S.sel.size||S.disc<=0)return;
 const cs=selArr();
 S.jk.slice().forEach(j=>{if(j.off||!S.jk.includes(j))return;const d=JD[j.id];if(d.dx)d.dx(cs,j)});
 cs.forEach(c=>{if(c.sl==='purple'&&!dbf(c))mkCn(rTarot())});
 if(S.focus&&S.focus.startsWith('c:'))S.focus=null;S.hand=S.hand.filter(c=>!cs.includes(c));S.sel.clear();S.disc--;S.dused=1;
 draw();sf('dis');
 if(!S.hand.length)return roundLose();
 R();
}
function roundLose(){
 const mb=S.jk.find(j=>j.id==='mrbones');
 if(mb&&S.score>=tgt()*.25){kill(mb,'이(가) 대신 쓰러졌어요');toast('💀 Mr. Bones 덕분에 살았어요!');return roundWin()}
 S.ph='over';S.lock=0;sf('fail');vib([30,40,30]);endRun(0);R();
}
function roundWin(){
 const B=isBoss(),rows=[];
 rows.push([B?BOSS[S.bossId].n:BL[S.bi].n,B?(BOSS[S.bossId].fin?8:5):BL[S.bi].r]);
 if(S.hands>0)rows.push([`남은 핸드 ${S.hands}개`,S.hands]);
 let gg=0;S.hand.forEach(c=>{if(c.e==='gold'&&!dbf(c))gg+=3*(1+(c.sl==='red'?1:0)+cntJ('mime'))});if(gg)rows.push(['손패의 골드 카드',gg]);
 S.hand.forEach(c=>{if(c.sl==='blue'&&!dbf(c)&&S.last)mkCn(planetOf(S.last.name))});
 S.jk.slice().forEach(j=>{if(j.off||!S.jk.includes(j))return;const d=JD[j.id];if(d.cl){const r=d.cl(j);if(r>0)rows.push([d.n,r])}});
 const per=1+cntJ('moon2'),it=Math.min((S.vo.seed?10:5)*per,Math.floor(Math.max(0,S.money)/5)*per);if(it)rows.push([`이자 (5G당 ${per}G)`,it]);
 const iv=S.ptag.indexOf('invest');if(B&&iv>=0){rows.push(['투자 태그',25]);S.ptag.splice(iv,1)}
 S.st.udisc+=S.disc;
 const tot=rows.reduce((a,r)=>a+r[1],0);S.rw={rows,tot};S.money+=tot;
 S.jk.forEach(j=>{j.off=0});S.flip=0;S.lock=0;S.juggle=0;S.stage=null;
 S.ph='clear';sf('clear');vib(20);R();
}
function toShop(){
 if(isBoss()&&S.ante===8&&!S.endless){S.ph='win';sf('win');endRun(1);R();return}
 mkShop();S.ph='shop';sf('deal');R();
}
function leaveShop(){
 S.jk.forEach(j=>{if(j.id==='perkeo'&&S.cn.length){const c=pick(S.cn);S.cn.push({id:c.id,neg:true});toast('🪞 Perkeo가 소모품을 복사했어요')}});
 S.bi++;if(S.bi>2){S.bi=0;S.ante++;newAnte()}
 S.ph='blinds';S.shop=null;S.ssel=null;R();
}
function skipBlind(){if(S.bi>1)return;const t=S.tags[S.bi];S.st.skip++;S.bi++;sf('use');const d=TAG[t.id];toast(`${d.i} ${d.kn} 획득!`);
 if(d.now){d.now(t);R()}else if(d.pk)openPack({t:d.pk[0],z:d.pk[1]},1);else{S.ptag.push(t.id);R()}}
function endRun(w){
 const e={id:S.rid,t:Date.now(),w:w||S.endless?1:0,a:S.ante,b:S.st.best,n:S.st.hands,j:S.jk.map(j=>j.id),mp:mostOne(),el:S.endless};
 const k=REC.runs.findIndex(r=>r.id===S.rid);if(k>=0)REC.runs[k]=e;else REC.runs.unshift(e);REC.runs=REC.runs.slice(0,60);saveRec();
 if(!w)LS.del('nd-save');
}

/* ---------- 상점 ---------- */
function rItem(ex){const t=wpick({j:20,t:4*(S.vo.tmerch?2.4:1),p:4*(S.vo.pmerch?2.4:1)});if(t==='j'){const id=rJoker(null,ex);if(id){seen(id,1);return{k:'j',id,ed:rEd()}}}if(t==='t')return{k:'t',id:rTarot()};return{k:'p',id:rPlanet()}}
function rPack(){return{t:wpick({arcana:4,celestial:4,standard:4,buffoon:1.2,spectral:.6}),z:wpick({n:4,j:2,m:.5})}}
function fillCards(){const n=3+(S.vo.over?1:0),ex=[],a=[];for(let i=0;i<n;i++){const it=rItem(ex);if(it.k==='j')ex.push(it.id);a.push(it)}return a}
function mkShop(){
 S.shop={rr:0,fr:cntJ('chaos'),cards:fillCards(),packs:[rPack(),rPack()],v:S.vouch,v2:null,d6:0};
 const keep=[];S.ptag.forEach(t=>{
  if(t==='coupon'){S.shop.cards.forEach(c=>{c.free=1});S.shop.packs.forEach(p=>{p.free=1})}
  else if(t==='d6')S.shop.d6=1;
  else if(t==='rare'||t==='uncommon'){const id=rJoker(t==='rare'?'R':'U',S.shop.cards.map(c=>c.id));if(id){seen(id,1);S.shop.cards.unshift({k:'j',id,free:1})}}
  else if(['foil','holo','poly','neg'].includes(t)){let it=S.shop.cards.find(c=>c.k==='j');if(!it){const id=rJoker();it={k:'j',id};S.shop.cards.unshift(it)}it.ed=t;it.free=1}
  else if(t==='voucher')S.shop.v2=rVoucher(S.shop.v);
  else keep.push(t)});
 S.ptag=keep;S.ssel='si:0';
}
const disc=p=>S.vo.clear?Math.floor(p*.75):p;
function price(it){if(it.free)return 0;if(it.k==='j')return disc(jcost(it));if(it.k==='p'&&has('astronomer'))return 0;return disc(3)}
const ppack=p=>p.free||(p.t==='celestial'&&has('astronomer'))?0:disc(pinfo(p).price);
const rc=()=>S.shop.fr>0?0:Math.max(0,(S.shop.d6?0:5-(S.vo.sur?2:0))+S.shop.rr);
function pay(c){if(S.money-c<(has('credit')?-20:0)){sf('err');toast('G가 부족해요');return false}S.money-=c;return true}
function reroll(){const c=rc();if(!pay(c))return;if(S.shop.fr>0)S.shop.fr--;else S.shop.rr++;S.shop.cards=fillCards();bump('flash',2);S.ssel='si:0';sf('roll');R()}
function buyCard(i,useNow){const it=S.shop.cards[i];if(!it)return;const p=price(it);
 if(it.k==='j'){if(!jroom()&&it.ed!=='neg'){toast('조커 칸이 가득 찼어요. 먼저 조커를 파세요');sf('err');return}if(!pay(p))return;addJk(it.id,it.ed)}
 else if(useNow){const[ok,msg]=canUse(it.id);if(!ok){toast(msg);sf('err');return}if(!pay(p))return;doUse(it.id)}
 else{if(!croom()){toast('소모품 칸이 가득 찼어요');sf('err');return}if(!pay(p))return;mkCn(it.id)}
 S.shop.cards[i]=null;sf('buy');nextSel();R()}
function buyPack(i){const p=S.shop.packs[i];if(!p)return;if(!pay(ppack(p)))return;S.shop.packs[i]=null;nextSel();openPack(p)}
function buyV(k){const id=S.shop[k];if(!id)return;if(!pay(disc(10)))return;S.vo[id]=1;S.shop[k]=null;if(k==='v')S.vouch=null;
 if(id==='over')S.shop.cards.push(rItem(S.shop.cards.filter(Boolean).map(c=>c.id)));if(id==='hiero'){S.ante=Math.max(1,S.ante-1)}
 toast(`🎟️ ${VO[id][0]} 적용!`);sf('buy');nextSel();R()}
function nextSel(){const sh=S.shop;if(!sh)return;const k=sh.cards.findIndex(Boolean);if(k>=0){S.ssel='si:'+k;return}const p=sh.packs.findIndex(Boolean);if(p>=0){S.ssel='sp:'+p;return}S.ssel=sh.v?'sv:v':sh.v2?'sv:v2':null}
function sellJ(i){const j=S.jk[i];if(!j||S.lock)return;gain(sv(j));S.jk.splice(i,1);const d=JD[j.id];if(d.sold)d.sold(j);bump('campfire',1);if(S.ph==='play'&&S.bossId==='leaf'&&isBoss())S.leafOK=1;S.tip=null;S.focus=null;if(S.ssel&&S.ssel.startsWith('j:'))nextSel();sf('sell');R()}
function sellC(i){if(!S.cn[i]||S.lock)return;S.cn.splice(i,1);gain(1);bump('campfire',1);S.tip=null;S.focus=null;if(S.ssel&&S.ssel.startsWith('cn:'))nextSel();sf('sell');R()}
function mvJ(v){const[i,d]=v.split(':').map(Number),k=i+d;if(k<0||k>=S.jk.length)return;[S.jk[i],S.jk[k]]=[S.jk[k],S.jk[i]];if(S.tip)S.tip='j:'+k;if(S.focus&&S.focus.startsWith('j:'))S.focus='j:'+k;if(S.ssel&&S.ssel.startsWith('j:'))S.ssel='j:'+k;sf('tap');R()}

/* ---------- 소모품 사용 ---------- */
function ctx(){if(S.pack&&S.pack.hand)return S.pack.hand;if(S.ph==='play'&&!S.lock)return S.hand;return null}
function selCards(){const h=ctx();return h?h.filter(c=>S.sel.has(c.id)):[]}
function canUse(id){const d=CD(id);if(!d)return[false,''];if(d.k==='p')return[true,''];
 if(d.m){if(!ctx())return[false,'플레이 중이거나 아르카나·스펙트럴 팩을 열었을 때, 카드를 골라서 써요'];const n=selCards().length,mn=d.mn||1;if(n<mn||n>d.m)return[false,mn===d.m?`카드를 ${d.m}장 고르세요`:`카드를 ${mn}~${d.m}장 고르세요`]}
 if(d.h&&!ctx())return[false,'플레이 중이거나 팩을 열었을 때만 쓸 수 있어요'];
 if(d.ok&&!d.ok())return[false,d.nr||'지금은 쓸 수 없어요'];
 return[true,'']}
function canUseSlot(i){const it=S.cn.splice(i,1)[0];const r=canUse(it.id);S.cn.splice(i,0,it);return r}
function doUse(id){const d=CD(id);
 if(d.k==='p'){lvUp(d.h,1);S.st.planet++;if(!S.st.pset.includes(id))S.st.pset.push(id);toast(`🪐 ${hk(d.h)} Lv.${lv(d.h)}`)}
 else d.u(selCards(),ctx()||[]);
 if(d.k==='t')S.st.tarot++;
 if(id!=='fool'&&d.k!=='s')S.lastC=id;
 S.sel.clear();if(S.ph==='play')sortH();sf('use');vib(8)}
function useSlot(i){if(S.lock)return;const it=S.cn[i];if(!it)return;const[ok,msg]=canUseSlot(i);if(!ok){toast(msg);sf('err');return}S.cn.splice(i,1);doUse(it.id);S.tip=null;S.focus=null;S.pcs=-1;if(S.ssel&&S.ssel.startsWith('cn:'))nextSel();R()}

/* ---------- 부스터 팩 ---------- */
function rStd(){const c=mkCard(2+(Math.random()*13|0),rS());if(Math.random()<.4)c.e=pick(['bonus','mult','wild','glass','steel','stone','gold','lucky']);const r=Math.random();if(r<.08)c.ed=r<.02?'poly':r<.05?'holo':'foil';if(Math.random()<.12)c.sl=pick(['gold','red','blue','purple']);return c}
function openPack(p,free){
 const P=pinfo(p);let opts=[];
 if(p.t==='arcana')opts=sample(Object.keys(TA),P.n);
 else if(p.t==='celestial'){opts=sample(Object.keys(PL).filter(k=>!SECRET.includes(PL[k][1])||S.hc[PL[k][1]]),P.n);if(S.vo.tele){const mp=mostOne();if(mp){const pid=planetOf(mp);if(!opts.includes(pid))opts[0]=pid}}}
 else if(p.t==='spectral'){while(opts.length<P.n){const id=rSpec();if(!opts.includes(id))opts.push(id)}}
 else if(p.t==='buffoon'){const ex=[];for(let i=0;i<P.n;i++){const id=rJoker(null,ex);if(id){ex.push(id);seen(id,1);opts.push({id,ed:rEd()})}}}
 else for(let i=0;i<P.n;i++)opts.push(rStd());
 const hand=p.t==='arcana'||p.t==='spectral'?sample(S.full,Math.min(8,S.full.length)).sort((a,b)=>(ns(b)-ns(a))||b.v-a.v||SU[a.s][1]-SU[b.s][1]):null;
 S.pack={t:p.t,z:p.z,name:P.name,opts,left:P.k,hand,free:!!free};S.sel.clear();S.psel=0;S.pcs=-1;
 for(let k=cntJ('hallu');k--;)if(chance(2)&&mkCn(rTarot()))toast('🍄 타로 카드가 생겼어요');
 sf('pack');R();
}
function pickPack(){const P=S.pack,i=S.psel,o=P.opts[i];if(o==null)return;
 if(P.t==='buffoon'){if(!addJk(o.id,o.ed)){toast('조커 칸이 가득 찼어요');sf('err');return}}
 else if(P.t==='standard')addDeck(o,0);
 else{const[ok,msg]=canUse(o);if(!ok){toast(msg);sf('err');return}doUse(o)}
 P.opts.splice(i,1);P.left--;S.psel=0;if(P.t==='buffoon'||P.t==='standard')sf('buy');
 if(P.left<=0||!P.opts.length)closePack();else R()}
function closePack(skip){if(skip)bump('redcard',3);S.pack=null;S.sel.clear();R()}

/* ---------- 점수 연출 ---------- */
function floatAt(tg,k,v){const el=document.querySelector(`#stage [data-tg="${tg}"]`)||document.querySelector(`[data-tg="${tg}"]`);if(!el)return;const r=el.getBoundingClientRect();const f=document.createElement('div');
 f.className='fl '+({c:'c',m:'m',x:'x','$':'g'}[k]);f.textContent=k==='c'?'+'+fm(v):k==='m'?'+'+fx(v)+' 배수':k==='x'?'×'+fx(v):'+'+v+'G';
 f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.top-4)+'px';$('#fx').appendChild(f);setTimeout(()=>f.remove(),800);
 el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
const heat=v=>{const t=tgt();return v>=t*3?4:v>=t?3:v>=t*.4?2:v>=t*.15?1:0};
function runFx(x,done){
 const sp=[1,1.8,3.2][cfg.spd]||1;let dl=Math.max(40,175/sp);if(x.log.length>24)dl=Math.max(28,Math.min(dl,4200/sp/x.log.length));
 let i=0,kc=0,lh=heat(x.b0[0]*x.b0[1]);const pc=$('#pc'),pm=$('#pm');
 const step=()=>{
  if(i>=x.log.length){const pg=$('#pg');if(pg){pg.textContent=x.zero?'0점 · '+x.zr:'+'+fm(x.gain);pg.classList.remove('pop');void pg.offsetWidth;pg.classList.add('pop')}
   sf('score');if(x.gain>=tgt()-S.score&&x.gain>0){vib(25);const ap=$('#app');ap.classList.remove('shake');void ap.offsetWidth;ap.classList.add('shake');setTimeout(()=>ap.classList.remove('shake'),450)}setTimeout(done,Math.max(320,720/sp));return}
  const[k,v,tg,ch,mu]=x.log[i++];
  if(pc)pc.textContent=fm(ch);if(pm)pm.textContent=fx(mu);{const h=heat(ch*mu);if(h!==lh){if(h>lh)nz(.4,.1,0,500,1,3500);lh=h;[pc,pm].forEach(q=>{if(q){if(h)q.dataset.h=h;else delete q.dataset.h}})}}
  const box=k==='c'?pc:k==='$'?null:pm;if(box){box.classList.remove('bump');void box.offsetWidth;box.classList.add('bump')}
  floatAt(tg,k,v);
  if(k==='c')sf('chip',kc++);else if(k==='m')sf('mult',kc++);else if(k==='x')sf('xmult');else sf('coin');
  setTimeout(step,dl)};
 setTimeout(step,Math.max(140,320/sp));
}
function animScore(){const from=shown,to=S.score,t0=performance.now(),T=tgt();(function f(t){const k=Math.min(1,(t-t0)/550);shown=Math.round(from+(to-from)*(1-Math.pow(1-k,3)));const e=$('#sc'),b=$('#bar');if(e)e.textContent=fm(shown);if(b){b.style.width=Math.min(100,shown/T*100)+'%';b.parentElement.classList.toggle('full',shown>=T)}if(k<1)requestAnimationFrame(f);else shown=to})(t0)}

/* ---------- 화면 그리기 ---------- */
function cardH(c,o){o=o||{};const st=!ns(c),R0=rk(c.v),Sy=SU[c.s][0],fc=c.v>10&&c.v<14;
 let h=st?'<span class="stn">STONE</span>':`<span class="cr">${R0}<i>${Sy}</i></span><span class="pip${fc?' fc':''}">${fc?FACE[c.v]:Sy}</span>`;
 if(!st)h+=c.e?`<em class="el">${EN[c.e][2]}</em>`:`<span class="cr b">${R0}<i>${Sy}</i></span>`;
 if(c.sl)h+=`<i class="seal s-${c.sl}"></i>`;
 return`<button class="card${RED[c.s]?' r':''}${c.e?' e-'+c.e:''}${c.ed?' ed-'+c.ed:''}${o.sel?' sel':''}${o.sc?' sc':''}${o.db?' db':''}${o.out?' out':''}${o.inn?' in':''}"${o.dl!=null?` style="animation-delay:${o.dl.toFixed(2)}s"`:''}${o.a?` data-a="${o.a}" data-i="${o.i||c.id}"`:''} data-tip="c:${c.id}" data-tg="c:${c.id}" aria-label="${st?'스톤 카드':R0+Sy}">${h}</button>`}
function jcH(j,o){o=o||{};const d=JD[j.id];
 return`<button class="jc${j.ed?' ed-'+j.ed:''}${o.on?' on':''}${j.off?' off':''}${o.fd?' fd':''}" style="--rc:${RC[d.r]}"${o.a?` data-a="${o.a}" data-i="${o.i}"`:''}${o.tg!=null?` data-tg="j:${o.tg}"`:''} aria-label="${d.n}"><span class="rib">JOKER</span><span class="ji">${d.i}</span><span class="jn">${d.n}</span>${j.ed?`<span class="edb">${ED[j.ed][0]}</span>`:''}</button>`}
function ccH(id,o){o=o||{};const d=CD(id),cl=d.k==='t'?'ta':d.k==='p'?'pl':'sp';
 return`<button class="jc cc ${cl}${o.neg?' ed-neg':''}${o.on?' on':''}"${o.a?` data-a="${o.a}" data-i="${o.i}"`:''} aria-label="${d.kn||d.n}"><span class="rib">${d.k==='t'?'TAROT '+d.r:d.k==='p'?'PLANET':'SPECTRAL'}</span>${d.k==='p'?`<span class="orb" style="--hu:${d.hu}"></span>`:`<span class="ji">${d.i}</span>`}<span class="jn">${d.kn||d.n}</span></button>`}
function packArt(p){const d=PKD[p.t],P=pinfo(p);return`<div class="pk" style="--pc:${d[2]}"><span class="pi">${d[1]}</span><span class="pn">${d[0]}</span><span class="pz">${PZ[p.z][0]?PZ[p.z][0].trim():'일반'} · ${P.k}/${P.n}</span></div>`}
function vArt(id){const v=VO[id];return`<div class="vo"><span class="pz">VOUCHER</span><span class="pi">${v[1]}</span><span class="pn">${v[0]}</span></div>`}
const jsub=j=>`${RN[JD[j.id].r]} 조커 · 판매가 ${sv(j)}G`;
const edLine=e=>e?`<br><b>${ED[e][0]}</b> ${ED[e][1]}`:'';
const cname=c=>ns(c)?rk(c.v)+SU[c.s][0]:'스톤 카드';
function findCard(id){return S.full.find(c=>c.id===id)||(S.stage||[]).find(c=>c.id===id)||(S.pack&&S.pack.t==='standard'?S.pack.opts.find(c=>c.id===id):null)}
function detail(k){if(!k||!S)return null;const p=k.indexOf(':'),t=p<0?k:k.slice(0,p),v=p<0?'':k.slice(p+1);
 if(t==='j'){const j=S.jk[+v];if(!j)return null;const d=JD[j.id];
  if(S.flip&&S.ph==='play')return{art:jcH(j,{fd:1}),n:'뒤집힌 조커',s:'Amber Acorn',d:'보스 때문에 조커가 뒤집혀 있어요. 효과는 그대로 적용돼요.'};
  return{rc:RC[d.r],art:jcH(j),n:d.n,s:jsub(j)+(+v===0?'':' · 왼쪽부터 차례로 적용'),d:jdesc(j)+edLine(j.ed)+(j.off?'<br><b class="warn">이번 핸드에서 비활성화됐어요</b>':''),
   act:`<div class="da"><button class="btn sm" data-a="mvj" data-i="${v}:-1"${+v===0?' disabled':''} aria-label="왼쪽으로">◀</button><button class="btn sm" data-a="mvj" data-i="${v}:1"${+v===S.jk.length-1?' disabled':''} aria-label="오른쪽으로">▶</button><button class="btn sm sell" data-a="sellj" data-i="${v}"${S.lock?' disabled':''}>판매 +${sv(j)}G</button></div>`}}
 if(t==='jd'){const d=JD[v];if(!d)return null;return{rc:RC[d.r],art:jcH({id:v}),n:d.n,s:`${RN[d.r]} 조커 · ${d.c}G`,d:jdesc({id:v})}}
 if(t==='cn'){const c=S.cn[+v];if(!c)return null;const d=CD(c.id),[ok,msg]=canUseSlot(+v);
  return{art:ccH(c.id,{neg:c.neg}),n:d.kn||d.n,s:csub(c.id),d:cdesc(c.id)+(ok?'':`<br><small class="warn">${msg}</small>`),act:`<div class="da"><button class="btn sm go" data-a="usec" data-i="${v}"${ok&&!S.lock?'':' disabled'}>사용</button><button class="btn sm sell" data-a="sellc" data-i="${v}"${S.lock?' disabled':''}>판매 +1G</button></div>`}}
 if(t==='si'){const it=S.shop&&S.shop.cards[+v];if(!it)return null;const pr=price(it);
  if(it.k==='j'){const d=JD[it.id];return{rc:RC[d.r],art:jcH(it),n:d.n,s:`${RN[d.r]} 조커`,d:jdesc(it)+edLine(it.ed),act:`<div class="da"><button class="btn sm buy" data-a="buy" data-i="${v}">구매 ${pr}G</button></div>`}}
  const[ok]=canUse(it.id),d=CD(it.id);return{art:ccH(it.id),n:d.kn||d.n,s:csub(it.id),d:cdesc(it.id),act:`<div class="da"><button class="btn sm buy" data-a="buy" data-i="${v}">구매 ${pr}G</button>${ok?`<button class="btn sm go" data-a="buyuse" data-i="${v}">구매하고 바로 사용</button>`:''}</div>`}}
 if(t==='sp'){const pk=S.shop&&S.shop.packs[+v];if(!pk)return null;const P=pinfo(pk);return{art:packArt(pk),n:P.name,s:'부스터 팩',d:P.d+'. 사면 바로 열려요.'+(pk.t==='arcana'||pk.t==='spectral'?' 열면 덱에서 뽑은 카드 8장이 보여서, 타로를 바로 쓸 수 있어요.':''),act:`<div class="da"><button class="btn sm buy" data-a="buyp" data-i="${v}">구매하고 열기 ${ppack(pk)}G</button></div>`}}
 if(t==='sv'){const id=S.shop&&S.shop[v];if(!id)return null;return{art:vArt(id),n:VO[id][0],s:'바우처 · 런이 끝날 때까지 영구 적용',d:VO[id][2],act:`<div class="da"><button class="btn sm buy" data-a="buyv" data-i="${v}">구매 ${disc(10)}G</button></div>`}}
 if(t==='c'){const c=findCard(v);if(!c)return null;const L=[`기본 칩 +${ns(c)?cv(c):50}${c.pc?` (영구 +${c.pc})`:''}`];if(c.e)L.push(`<b>${EN[c.e][0]} 카드</b> ${EN[c.e][1]}`);if(c.ed)L.push(`<b>${ED[c.ed][0]}</b> ${ED[c.ed][1]}`);if(c.sl)L.push(`<b>${SL[c.sl][0]}</b> ${SL[c.sl][1]}`);if(dbf(c))L.push('<b class="warn">보스 능력 때문에 무효 상태예요</b>');
  return{art:cardH(c),n:cname(c),s:c.e||c.ed||c.sl?'특수 카드':'일반 카드',d:L.join('<br>')}}
 if(t==='tag'){const tg=S.tags[+v];if(!tg)return null;const d=TAG[tg.id];return{n:d.i+' '+d.kn,s:'블라인드를 스킵하면 받아요',d:tagD(tg)}}
 if(t==='gold')return{n:'💰 골드 (G)',s:`지금 ${S.money}G`,d:`조커·팩·소모품을 사고 새로고침하는 돈이에요.<br>블라인드를 깨면 <b>기본 보상</b> + <b>남은 핸드 1개당 1G</b> + <b>이자</b>(보유 5G당 1G, 최대 ${S.vo.seed?10:5}G)를 받아요.<br>골드 씰·골드 카드·일부 조커로도 벌 수 있고, 조커를 팔면 판매가를 돌려받아요.`};
 if(t==='hands')return{n:'🖐 핸드',s:`이번 라운드 ${S.hands}회 남음`,d:'카드를 내서 점수를 얻을 수 있는 남은 횟수예요. 다 쓰기 전에 목표 점수를 넘기지 못하면 런이 끝나요. 남긴 핸드 1개당 클리어 보상 +1G.'};
 if(t==='disc')return{n:'♻️ 버리기',s:`이번 라운드 ${S.disc}회 남음`,d:'고른 카드를 버리고 새로 뽑아요. 점수는 들어오지 않지만 원하는 족보를 노릴 수 있어요.'};
 if(t==='blind'){const B=isBoss();return{n:B?BOSS[S.bossId].i+' '+BOSS[S.bossId].n:BL[S.bi].n,s:`목표 ${fm(tgt())}점`,d:B?(bossOn()?bdesc(BOSS[S.bossId]):'보스 능력이 해제됐어요'):'특수 능력이 없는 블라인드예요. 목표 점수를 넘기면 클리어!'}}
 if(t==='ante')return{n:'앤티',s:`앤티 ${S.ante}${S.endless?' · 엔드리스':' / 8'}`,d:'앤티마다 스몰·빅·보스 블라인드 3개가 있어요. 8번째 앤티의 보스를 깨면 승리! 앤티가 오를수록 목표 점수가 커져요.'};
 return null}
function top(){const fs=FS.button();
 return`<header class="top"><div class="logo">NEON DECK</div><div class="sp"></div><button class="pill" data-tip="ante">앤티 <b>${S.ante}</b>${S.endless?'':'/8'}</button><span class="pill">라운드 <b>${S.st.round}</b></span><button class="gold${S.money<0?' neg':''}" data-tip="gold" id="gold"><i>💰</i><b>${S.money}</b><small>G</small></button>${fs?`<button class="ib" data-a="fs" aria-label="${FS.on()?'전체화면 끄기':'전체화면 켜기'}">${FS.on()?'×':'⛶'}</button>`:''}<button class="ib" data-a="menu" aria-label="메뉴">☰</button></header>`}
function jkArea(mode){const n=jslots();let s='';S.jk.forEach((j,i)=>{s+=jcH(j,{i:'j:'+i,a:mode==='shop'?'ss':'fo',on:mode==='shop'&&S.ssel==='j:'+i,fd:S.flip&&S.ph==='play',tg:i})});for(let k=S.jk.length;k<n;k++)s+='<div class="slot"></div>';
 return`<section class="pnl jka"><div class="lb"><span>조커 · 왼쪽부터 적용</span><b>${S.jk.length}/${n}</b></div><div class="slots" data-n="${Math.max(n,S.jk.length)}">${s}</div></section>`}
function cnArea(mode){const n=cslots();let s='';S.cn.forEach((c,i)=>{s+=ccH(c.id,{neg:c.neg,i:'cn:'+i,a:mode==='shop'?'ss':'fo',on:mode==='shop'&&S.ssel==='cn:'+i})});for(let k=S.cn.length;k<n;k++)s+='<div class="slot"></div>';
 return`<section class="pnl cna" style="--k:${Math.max(n,S.cn.length)}"><div class="lb"><span>소모품</span><b>${S.cn.length}/${n}</b></div><div class="slots" data-n="${Math.max(n,S.cn.length)}">${s}</div></section>`}
function infoH(){const d=S.focus&&!S.stage?detail(S.focus):null;if(S.focus&&!d)S.focus=null;
 if(!d)return`<div class="info"><div class="ix"><small class="hint">카드를 누르면 고르면서 여기에 설명이 나와요. 조커·소모품을 누르면 효과와 판매·사용 버튼이 나와요.</small></div></div>`;
 const ic=S.focus.startsWith('j:')&&!S.flip?JD[S.jk[+S.focus.slice(2)].id].i+' ':'';
 return`<div class="info" style="--rc:${d.rc||'#ffffff2a'}"><div class="ix"><b>${ic}${d.n}</b><small>${d.s||''}</small><div>${d.d}</div></div>${d.act||''}</div>`}
function playH(){
 const pv=S.sel.size&&!S.lock?calc(selArr(),false):null,scSet=new Set(pv?pv.sc.map(c=>c.id):[]),B=isBoss(),bd=B?BOSS[S.bossId]:null,T=tgt(),r=S.lock?S.last:pv;
 const hh=r?heat(S.lock?r.b0[0]*r.b0[1]:r.chips*r.mult):0,HA=hh?` data-h="${hh}"`:'';let info;
 if(r)info=`<div class="hn" id="hn">${hk(r.name)}<small>Lv.${r.L}</small></div><div class="cm"><span class="c" id="pc"${HA}>${fm(S.lock?r.b0[0]:r.chips)}</span><span class="x">×</span><span class="m" id="pm"${HA}>${fx(S.lock?r.b0[1]:r.mult)}</span></div><div class="pg" id="pg">${S.lock?'':r.zero?'0점 · '+r.zr:'+'+fm(r.gain)+(r.rnd?' + 운':'')}</div>`;
 else info=`<div class="hn dim">족보</div><div class="cm dim"><span class="c">0</span><span class="x">×</span><span class="m">0</span></div><div class="pg"><small>카드를 1~5장 골라요 · 끌어서 순서 변경</small></div>`;
 const dis=S.lock||!S.sel.size;
 return`<div class="play"><div class="side">
<section class="pnl bl" style="--bc:${B?bd.c:BL[S.bi].c}" data-tip="blind"><div class="chipi">${B?bd.i:BL[S.bi].i}</div><div><div class="bn">${B?bd.n:BL[S.bi].n}</div><p>${B?(bossOn()?bdesc(bd):'능력 해제됨'):'목표 점수를 넘기면 클리어'}</p></div></section>
<section class="pnl sc"><div class="lb"><span>라운드 점수</span><span>목표 <b>${fm(T)}</b></span></div><div class="big" id="sc">${fm(shown)}</div><div class="bar${shown>=T?' full':''}"><i id="bar" style="width:${Math.min(100,shown/T*100)}%"></i></div></section>
<section class="pnl pv">${info}</section>
<section class="st"><button class="tile h" data-tip="hands"><b>${S.hands}</b>핸드</button><button class="tile d" data-tip="disc"><b>${S.disc}</b>버리기</button><button class="tile dkt" data-a="menu" data-i="deck"><b>${S.deck.length}</b>덱</button></section></div>
${jkArea('play')}${cnArea('play')}
<section class="tb"><div class="hand" id="hand">${(()=>{let k=0;return S.hand.map(c=>{const nw=!LH.has(c.id);return cardH(c,{a:'card',sel:S.sel.has(c.id),sc:scSet.has(c.id),db:dbf(c),inn:nw,dl:nw?(k++)*.05:null})}).join('')})()}</div>${S.stage?`<div class="stage" id="stage">${S.stage.map(c=>cardH(c,{sc:S.last.scAll.includes(c),db:dbf(c)})).join('')}</div>`:''}${!S.hand.length&&!S.stage?'<div class="empty">카드가 없어요</div>':''}</section>
<section class="ct"><button class="btn dis" data-a="disc"${dis||S.disc<=0?' disabled':''}>버리기 ${S.disc}</button><button class="btn" data-a="sort">${S.sort==='rank'?'숫자순':S.sort==='suit'?'문양순':'정렬하기'}</button><button class="btn play" data-a="play"${dis?' disabled':''}>플레이</button></section></div>`}
function blindsH(){return`<div class="bls">${[0,1,2].map(i=>{const cur=i===S.bi,done=i<S.bi,B=i===2,bd=B?BOSS[S.bossId]:null,t=Math.floor(base(S.ante)*(B?(bd.m||2):BL[i].m)),rew=B?(bd.fin?8:5):BL[i].r,tg=!B?S.tags[i]:null,td=tg&&TAG[tg.id];
 return`<section class="bc${cur?' cur':''}${done?' done':''}" style="--bc:${B?bd.c:BL[i].c}"><div class="bch"><div class="chipi">${B?bd.i:BL[i].i}</div><div><div class="bn">${B?bd.n:BL[i].n}</div><small>${B?'보스 블라인드':'특수 효과 없음'} · 보상 +${rew}G</small></div></div>
${B?`<p class="bd">${bdesc(bd)}</p>`:''}<div class="bt2"><small>목표 점수</small><div class="tg">${fm(t)}</div></div>
<div class="bx">${cur?`<div class="row"><button class="btn go" data-a="pick">도전</button>${!B?`<button class="btn" data-a="skip">스킵</button>`:''}</div>`:''}${done?'<small>완료</small>':''}${td&&!done?`<button class="tagd" data-a="tip" data-i="tag:${i}"><span class="ti">${td.i}</span><span><b>스킵 보상 · ${td.kn}</b><br>${tagD(tg)}</span></button>`:''}</div></section>`}).join('')}</div>`}
function shopH(){const sh=S.shop;
 const ci=sh.cards.map((it,i)=>it?`<div class="si${S.ssel==='si:'+i?' on':''}" data-a="ss" data-i="si:${i}">${it.k==='j'?jcH(it):ccH(it.id)}<span class="price${price(it)===0?' free':''}">${price(it)===0?'무료':price(it)+'G'}</span></div>`:'<div class="si sold"><div class="ph">SOLD</div><span class="price">-</span></div>').join('');
 const pi=sh.packs.map((p,i)=>p?`<div class="si${S.ssel==='sp:'+i?' on':''}" data-a="ss" data-i="sp:${i}">${packArt(p)}<span class="price${ppack(p)===0?' free':''}">${ppack(p)===0?'무료':ppack(p)+'G'}</span></div>`:'<div class="si sold"><div class="ph">SOLD</div><span class="price">-</span></div>').join('');
 const vk=['v','v2'].filter(k=>sh[k]),vi=vk.map(k=>`<div class="si${S.ssel==='sv:'+k?' on':''}" data-a="ss" data-i="sv:${k}">${vArt(sh[k])}<span class="price">${disc(10)}G</span></div>`).join('');
 const d=detail(S.ssel),per=1+cntJ('moon2'),it=Math.min((S.vo.seed?10:5)*per,Math.floor(Math.max(0,S.money)/5)*per);
 return`<div class="shop">
${jkArea('shop')}${cnArea('shop')}
<section class="ita"><div class="shelf" style="--n:${sh.cards.length}" data-n="${sh.cards.length}">${ci}</div><div class="shelf" style="--n:${sh.packs.length+vk.length}" data-n="${sh.packs.length+vk.length}">${pi}${vi}</div></section>
<section class="pnl dt"><div class="lb"><span>상점</span><span>다음 이자 <b>+${it}G</b></span></div>${d?`<div class="dh">${d.art||''}<div><div class="dn">${d.n}</div><div class="ds">${d.s||''}</div></div></div><div class="dd">${d.d}</div>${d.act||''}`:'<div class="dd">물건을 눌러 설명을 확인하세요.</div>'}</section>
<section class="bt"><button class="btn" data-a="rr">새로고침 ${rc()}G</button><button class="btn go" data-a="leave">다음 라운드</button></section></div>`}
function packH(){/*pack*/const P=S.pack,o=P.opts[S.psel];let dn='',dd='',ok=true,msg='',verb='가져가기';
 if(o!=null){if(P.t==='buffoon'){const d=JD[o.id];dn=d.n;dd=jdesc(o)+edLine(o.ed);if(!jroom()&&o.ed!=='neg'){ok=false;msg='조커 칸이 가득 찼어요'}}
  else if(P.t==='standard'){dn=cname(o);dd='덱에 추가돼요. '+(o.e?`<b>${EN[o.e][0]}</b> ${EN[o.e][1]} `:'')+(o.ed?`<b>${ED[o.ed][0]}</b> ${ED[o.ed][1]} `:'')+(o.sl?`<b>${SL[o.sl][0]}</b> ${SL[o.sl][1]}`:'');verb='덱에 추가'}
  else{const d=CD(o);dn=(d.kn||d.n)+(d.kn?` <small>${d.n}</small>`:'');dd=cdesc(o);[ok,msg]=canUse(o);verb='사용'}}
 const pc=S.pcs>=0&&S.cn[S.pcs];let act;if(pc){const d=CD(pc.id);[ok,msg]=canUseSlot(S.pcs);dn='보유 소모품 · '+(d.kn||d.n);dd=cdesc(pc.id);act=`<button class="btn go" data-a="usec" data-i="${S.pcs}"${ok?'':' disabled'}>보유 카드 사용</button>`}else act=`<button class="btn go" data-a="ppick"${ok?'':' disabled'}>${verb}</button>`;
 const items=P.opts.map((x,i)=>`<div class="si${i===S.psel&&!pc?' on':''}" data-a="psel" data-i="${i}">${P.t==='buffoon'?jcH(x):P.t==='standard'?cardH(x):ccH(x)}</div>`).join('');
 return`<div class="ov pko"><div class="pkp${P.hand?'':' nh'}"><div class="pkh"><div><span class="dsp">${P.name}</span><br><small>${P.left}장 더 고를 수 있어요</small></div>${S.cn.length?`<div class="pcn"><small>보유<br>소모품</small>${S.cn.map((c,i)=>ccH(c.id,{neg:c.neg,a:'pcs',i,on:S.pcs===i})).join('')}</div>`:''}</div>
${P.hand?`<div class="phand" id="phand">${P.hand.map(c=>cardH(c,{a:'pc',sel:S.sel.has(c.id)})).join('')}</div>`:''}
<div class="popts" id="popts">${items}</div>
<div class="pdet"><div class="dn">${dn}</div><div class="dd">${dd}${!ok&&msg?`<br><small class="warn">${msg}</small>`:''}</div></div>
<div class="pbt"><button class="btn" data-a="pskip">건너뛰기</button>${act}</div></div></div>`}
function sumH(){return`<div class="sum"><div><b>${S.ante}</b>도달 앤티</div><div><b>${S.st.round}</b>라운드</div><div><b>${fm(S.st.best)}</b>최고 한 방</div><div><b>${mostOne()?hk(mostOne()):'-'}</b>가장 많이 낸 족보</div></div><div class="jrow">${S.jk.map(j=>jcH(j)).join('')||'<small>조커 없음</small>'}</div>`}
const TABS=[['hands','족보'],['deck','덱'],['coll','도감'],['guide','가이드'],['rec','기록'],['set','설정']];
function handsTab(){return`<table>${HN.slice().reverse().map(n=>{const L=lv(n),[c,m]=hb(n,L),sec=SECRET.includes(n)&&!S.hc[n];return`<tr${sec?' class="dim"':''}><td><b>${sec?'???':hk(n)}</b><br><small>${n}</small></td><td>Lv.${L}</td><td><span class="cbx c">${c}</span> × <span class="cbx m">${m}</span></td><td><small>${S.hc[n]||0}회</small></td></tr>`}).join('')}</table><p><small>플래닛 카드로 족보 레벨을 올리면 칩와 배수가 함께 올라요. ???는 특수 카드로만 만들 수 있는 비밀 족보예요.</small></p>`}
function deckTab(){const play=S.ph==='play',left=new Set(S.deck.map(c=>c.id));const ens=S.full.filter(c=>c.e).length;
 return`<p><small>덱 ${S.full.length}장 · 강화 카드 ${ens}장${play?` · 남은 드로우 ${S.deck.length}장 (흐린 카드는 손패에 있거나 이미 사용)`:''} · 카드를 누르면 상세 정보</small></p>`+['s','h','c','d'].map(t=>`<div class="dk">${S.full.filter(c=>c.s===t&&ns(c)).sort((a,b)=>b.v-a.v).map(c=>cardH(c,{a:'tip',i:'c:'+c.id,out:play&&!left.has(c.id)})).join('')}</div>`).join('')+(S.full.some(c=>!ns(c))?`<div class="dk">${S.full.filter(c=>!ns(c)).map(c=>cardH(c,{a:'tip',i:'c:'+c.id,out:play&&!left.has(c.id)})).join('')}</div>`:'')}
function collTab(){const n=JIDS.filter(id=>REC.seen[id]).length,own=JIDS.filter(id=>REC.seen[id]===2).length;
 return`<p><small>발견한 조커 ${n} / ${JIDS.length} · 직접 가져 본 조커 ${own}개 · 상점이나 팩에서 보면 도감에 등록돼요</small></p><div class="coll">${JIDS.map(id=>REC.seen[id]?jcH({id},{a:'tip',i:'jd:'+id}):`<div class="jc unk"><span class="rib">JOKER</span><span class="ji">?</span><span class="jn">???</span></div>`).join('')}</div>`}
function guideTab(){const L=o=>Object.values(o).map(x=>`<p><b>${x[0]}</b> ${x[1]}</p>`).join('');
 return`<h3>기본 규칙</h3><p>손패에서 카드를 최대 5장 골라 포커 족보를 만들면 <b>칩 × 배수</b>만큼 점수를 얻어요. 금색 테두리가 생기는 카드가 실제로 점수에 들어가는 카드예요. 핸드를 다 쓰기 전에 목표 점수를 넘기면 블라인드 클리어!</p>
<p>앤티마다 스몰 → 빅 → 보스 블라인드를 차례로 깨고, 8번째 앤티의 보스를 이기면 승리예요. 이긴 뒤에는 엔드리스 모드로 계속할 수 있어요.</p>
<h3>조작</h3><p><b>탭</b> 카드를 고르면서 옆에 작은 설명 · <b>길게 누르기</b> 크게 보기 · <b>끌기</b> 손패·조커 순서 변경 (팩에서 뽑은 카드도 가능) · <b>조커/소모품 탭</b> 효과·판매·사용 · 상점은 물건을 누르면 설명 칸에 나와요.</p>
<h3>조커</h3><p>조커는 왼쪽부터 순서대로 효과가 적용돼요. 그래서 +배수 조커를 왼쪽에, ×배수 조커를 오른쪽에 두면 점수가 훨씬 커져요. 테두리 색은 등급이에요 (파랑 커먼, 초록 언커먼, 빨강 레어, 보라 전설).</p>
<h3>골드 (G)</h3><p>클리어 보상 + 남은 핸드 1개당 1G + 이자(보유 5G당 1G, 최대 5G)를 받아요. 돈을 모아 두면 이자가 커져요.</p>
<h3>카드 강화</h3>${L(EN)}<h3>에디션</h3>${L(ED)}<h3>씰</h3>${L(SL)}
<h3>소모품</h3><p><b>타로</b> 카드를 강화하거나 문양을 바꿔요. 손패에서 카드를 먼저 고른 뒤 사용하세요.<br><b>플래닛</b> 족보 레벨을 올려요.<br><b>스펙트럴</b> 강력하지만 대가가 있는 카드예요. 스펙트럴 팩에서만 나와요.</p>
<h3>블라인드 스킵</h3><p>스몰·빅 블라인드는 건너뛰고 태그 보상을 받을 수 있어요. 대신 그 라운드의 돈과 상점을 포기해요.</p>
<h3>보스 블라인드</h3>${Object.values(BOSS).map(b=>`<p><b>${b.i} ${b.n}</b> ${bdesc(b)}</p>`).join('')}
<h3>앱으로 설치하기</h3><p><b>안드로이드(크롬)</b> 메뉴 → 홈 화면에 추가 (또는 타이틀의 "앱으로 설치" 버튼)<br><b>아이폰(사파리)</b> 공유 버튼 → 홈 화면에 추가<br>설치하면 주소창 없이 전체 화면으로 실행되고, 인터넷 없이도 할 수 있어요.</p>`}
function recTab(){const r=REC.runs,w=r.filter(x=>x.w).length,mx=k=>r.reduce((a,x)=>Math.max(a,x[k]||0),0);
 return`<div class="sm4"><div><b>${r.length}</b>플레이</div><div><b>${w}</b>승리</div><div><b>${mx('a')}</b>최고 앤티</div><div><b>${fm(mx('b'))}</b>최고 한 방</div></div>${r.length?`<table class="rec">${r.slice(0,40).map(x=>`<tr><td>${new Date(x.t).toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'})}</td><td>${x.w?`<span class="win">${x.el?'엔드리스':'승리'}</span>`:'패배'}</td><td>앤티 ${x.a}</td><td>${fm(x.b)}</td><td>${(x.j||[]).map(i=>JD[i]?JD[i].i:'').join('')}</td></tr>`).join('')}</table><div class="srow"><span>기록과 도감 지우기</span><button class="btn" data-a="rclr">삭제</button></div>`:'<p>아직 기록이 없어요. 한 판을 끝내면 여기에 남아요.</p>'}`}
function setTab(){const sw=(k,l)=>`<div class="srow"><span>${l}</span><button class="btn${cfg[k]?' go':''}" data-a="tg" data-i="${k}">${cfg[k]?'켜짐':'꺼짐'}</button></div>`;
 return`${sw('sfx','🔊 효과음')}<div class="srow"><span>🎚 볼륨</span><input id="vol" type="range" min="0" max="100" value="${Math.round(cfg.vol*100)}" aria-label="볼륨"></div>${sw('vib','📳 진동')}
<div class="srow"><span>⏩ 점수 연출 속도</span><div class="seg">${['보통','빠름','매우 빠름'].map((l,i)=>`<button class="btn${cfg.spd===i?' on':''}" data-a="spd" data-i="${i}">${l}</button>`).join('')}</div></div>${sw('bg','🌀 배경 움직임')}${FS.button()?sw('afs','자동 전체화면')+`<div class="srow"><span>전체화면</span><button class="btn" data-a="fs">${FS.on()?'끄기':'켜기'}</button></div>`:''}${NDInstall.app()?'':'<div class="srow"><span>홈 화면에 설치하기</span><button class="btn" data-a="install">설치</button></div>'}
${S.ph!=='title'?'<div class="srow"><span>진행 중인 런 포기</span><button class="btn dis" data-a="quit">포기</button></div>':''}<p><small>설정, 기록, 진행 중인 런은 이 기기에 자동으로 저장돼요.</small></p>`}
function menuH(){const m=S.menu,c=m==='deck'?deckTab():m==='coll'?collTab():m==='guide'?guideTab():m==='rec'?recTab():m==='set'?setTab():handsTab();
 return`<div class="ov" data-a="close"><div class="md wide" data-a="nop"><div class="tabs">${TABS.map(([k,n])=>`<button class="tab${k===m?' on':''}" data-a="mt" data-i="${k}">${n}</button>`).join('')}</div><div class="mb">${c}</div><button class="btn go" data-a="close">닫기</button></div></div>`}
function tipH(){const d=detail(S.tip);if(!d){S.tip=null;return''}return`<div class="ov tipov" data-a="tx"><div class="md tp" data-a="nop" style="--rc:${d.rc||'#47428a'}">${d.art?`<div class="tart">${d.art}</div>`:''}<h2>${d.n}</h2><div class="tsub">${d.s||''}</div><p class="tdesc">${d.d}</p>${d.act||''}<button class="btn" data-a="tx">닫기</button></div></div>`}
function modalH(){let c='';
 if(S.ph==='clear'){const r=S.rw;c=`<h2 class="neon">클리어!</h2><p>${fm(S.score)} / ${fm(tgt())}점</p><div class="rw">${r.rows.map((x,i)=>`<div class="rr" style="--d:${i*.12}s"><span>${x[0]}</span><b>+${x[1]}G</b></div>`).join('')}<div class="rr tot" style="--d:${r.rows.length*.12}s"><span>합계</span><b>+${r.tot}G</b></div></div><button class="btn go" data-a="toshop">${isBoss()&&S.ante===8&&!S.endless?'결과 보기':'상점으로'}</button>`}
 else if(S.ph==='over')c=`<h2 class="neon red">게임 오버</h2><p>앤티 ${S.ante} · ${isBoss()?BOSS[S.bossId].n:BL[S.bi].n} · ${fm(S.score)} / ${fm(tgt())}점</p>${sumH()}<div class="mbt"><button class="btn go" data-a="newrun">새 런</button><button class="btn" data-a="menu" data-i="rec">기록</button><button class="btn" data-a="title">타이틀</button></div>`;
 else if(S.ph==='win')c=`<h2 class="neon gd">승리!</h2><p>8개의 앤티를 모두 돌파했어요. 기록에 남겨 뒀어요.</p>${sumH()}<div class="mbt"><button class="btn go" data-a="endless">엔드리스 계속</button><button class="btn" data-a="newrun">새 런</button></div>`;
 return c?`<div class="ov"><div class="md">${c}</div></div>`:''}
function titleH(){const ex=[{v:14,s:'s',id:'t1'},{v:13,s:'h',id:'t2'},{v:12,s:'d',id:'t3',e:'gold'},{v:7,s:'c',id:'t4',ed:'holo'}];
 const rot=[-24,-8,8,24,0];const fan=ex.map((c,i)=>`<div style="transform:translateX(-50%) rotate(${rot[i]}deg);animation-delay:${i*.08}s">${cardH(c)}</div>`).join('')+`<div style="transform:translateX(-50%) translateY(-10%) rotate(0deg);animation-delay:.4s">${jcH({id:'joker',ed:'poly'})}</div>`;
 return`<div class="title">${NDInstall.banner()}<h1>NEON <span>DECK</span></h1><div class="fan">${fan}</div><p>포커 족보로 점수를 쌓고, 조커로 판을 뒤집어 8개의 앤티를 돌파하세요.</p>
<div class="tbt">${SAVED?`<button class="btn go" data-a="cont">이어하기 · 앤티 ${SAVED.ante}</button><button class="btn" data-a="run">새 런 시작</button>`:'<button class="btn go" data-a="run">새 런 시작</button>'}<button class="btn" data-a="menu" data-i="guide">가이드 · 도감 · 기록 · 설정</button>${NDInstall.app()?'':'<button class="btn" data-a="install">홈 화면에 설치하기</button>'}</div></div>`}
function R(){
 if(!S)return;document.body.classList.toggle('calm',!cfg.bg);
 let h=S.ph==='title'?titleH():top()+`<div class="scr">${S.ph==='blinds'?blindsH():S.ph==='shop'||(S.ph==='win'&&S.shop)?shopH():S.ph==='play'||S.ph==='over'||S.ph==='clear'?playH():blindsH()}</div>`;
 h+=modalH()+(S.pack?packH():'')+(S.menu?menuH():'')+(S.tip?tipH():'');
 const tmp=document.createElement('div');tmp.innerHTML=h;morph($('#app'),tmp);fitAll();renderBub();moneyFx();LH=S.ph==='play'?new Set(S.hand.map(c=>c.id)):new Set();save();
}

function morph(a,b){const an=a.childNodes,bn=[...b.childNodes];
 for(let i=0;i<bn.length;i++){const x=an[i],y=bn[i];
  if(!x){a.appendChild(y);continue}
  if(x.nodeType!==y.nodeType||x.nodeName!==y.nodeName){a.replaceChild(y,x);continue}
  if(x.nodeType!==1){if(x.nodeValue!==y.nodeValue)x.nodeValue=y.nodeValue;continue}
  for(let k=x.attributes.length-1;k>=0;k--){const n=x.attributes[k].name;if(!y.hasAttribute(n))x.removeAttribute(n)}
  for(const at of y.attributes)if(x.getAttribute(at.name)!==at.value)x.setAttribute(at.name,at.value);
  if(x.tagName==='INPUT'&&document.activeElement!==x&&x.value!==y.value)x.value=y.value;
  morph(x,y)}
 while(an.length>bn.length)a.removeChild(a.lastChild)}
function renderBub(){const B=$('#bub'),k=S&&S.ph==='play'&&!S.stage&&!S.tip&&!S.menu&&!S.pack&&S.focus,d=k?detail(k):null;
 if(!d){if(B.firstChild)B.innerHTML='';return}
 const an=document.querySelector(k.startsWith('c:')?`#hand [data-tg="${k}"]`:k.startsWith('j:')?`.jka [data-tg="${k}"]`:`.cna [data-i="${k}"]`);if(!an){B.innerHTML='';return}
 const card=k.startsWith('c:'),ic=k.startsWith('j:')&&!S.flip&&S.jk[+k.slice(2)]?JD[S.jk[+k.slice(2)].id].i+' ':'';
 const t=document.createElement('div');t.innerHTML=`<div class="bub${card?' pe0':''}" style="--rc:${d.rc||'#5a54a8'}"><b class="bn2">${ic}${d.n}</b><small>${d.s||''}</small><div>${d.d}</div>${d.act||''}</div>`;morph(B,t);
 const bb=B.firstChild,r=an.getBoundingClientRect(),bw=bb.offsetWidth,bh=bb.offsetHeight;
 let top=card?r.top-bh-8:r.bottom+8;if(card&&top<4)top=r.bottom+8;if(!card&&top+bh>innerHeight-4)top=r.top-bh-8;top=Math.max(4,Math.min(innerHeight-bh-4,top));
 bb.style.left=Math.max(4,Math.min(innerWidth-bw-4,r.left+r.width/2-bw/2))+'px';bb.style.top=top+'px'}
function moneyFx(){if(S.ph==='title'){LM=null;return}if(LM!=null&&S.money!==LM){const g=$('#gold'),d=S.money-LM;if(g)floatEl(g,(d>0?'+':'')+d+'G',d>0?'g':'m');if(d>0)sf('coin')}LM=S.money}
function floatEl(el,txt,cls){const r=el.getBoundingClientRect(),f=document.createElement('div');f.className='fl dn '+cls;f.textContent=txt;f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.bottom-8)+'px';$('#fx').appendChild(f);setTimeout(()=>f.remove(),950);el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
/* ---------- 카드 크기 자동 맞춤 (스크롤 없이) ---------- */
function fitBox(el,n,o){if(!el||!n)return;o=o||{};const cs=getComputedStyle(el),W=el.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),H=el.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-(o.extra||0),g=o.gap||6,rows=o.rows||1,ratio=1.4+(o.raise||0);let best=0;
 for(let r=1;r<=Math.min(rows,n);r++){const c=Math.ceil(n/r);const w=Math.min((W-(c-1)*g)/c,(H-(r-1)*g)/r/ratio,o.max||130);if(w>best)best=w}
 let ov=null;if(o.ovl&&n>1){const wo=Math.min(H/ratio,o.max||130,W/(1+.58*(n-1)));if(wo>best*1.08){best=wo;ov=Math.min(g,(W-Math.floor(wo))/(n-1)-Math.floor(wo))}}
 el.classList.toggle('ovl',ov!=null);if(ov!=null)el.style.setProperty('--ov',Math.floor(ov)+'px');
 el.style.setProperty('--cw',Math.max(16,Math.floor(best))+'px')}
function fitAll(){
 $$('.slots').forEach(el=>{const n=+el.dataset.n||1,H=el.clientHeight,W=el.clientWidth;el.style.setProperty('--cw',Math.max(18,Math.floor(Math.min(H/1.4,(W-(n-1)*5)/n)))+'px')});
 fitBox($('#hand'),$('#hand')&&$('#hand').children.length,{rows:2,raise:.24,max:130,ovl:1});
 fitBox($('#stage'),$('#stage')&&$('#stage').children.length,{rows:1,max:130,gap:8});
 $$('.shelf').forEach(el=>fitBox(el,+el.dataset.n,{rows:1,extra:24,gap:8,max:120}));
 fitBox($('#phand'),$('#phand')&&$('#phand').children.length,{rows:2,raise:.24,max:100,ovl:1});
 fitBox($('#popts'),$('#popts')&&$('#popts').children.length,{rows:1,max:130,gap:10});
}

/* ---------- 저장 ---------- */
function save(){if(!S||S.ph==='title'||S.lock)return;if(S.ph==='over'){LS.del('nd-save');return}
 const o=Object.assign({},S,{sel:[...S.sel],deck:S.deck.map(c=>c.id),hand:S.hand.map(c=>c.id),last:null,stage:null,tip:null,menu:0,lock:0,pack:S.pack?Object.assign({},S.pack,{hand:S.pack.hand?S.pack.hand.map(c=>c.id):null}):null});
 LS.set('nd-save',o)}
function load(){const o=LS.get('nd-save',null);if(!o||!o.full||o.ph==='over'||o.ph==='title')return null;const M=new Map(o.full.map(c=>[c.id,c]));const g=ids=>(ids||[]).map(i=>M.get(i)).filter(Boolean);
 o.deck=g(o.deck);o.hand=g(o.hand);o.sel=new Set(o.sel||[]);if(o.pack&&o.pack.hand)o.pack.hand=g(o.pack.hand);o.jk=(o.jk||[]).filter(j=>JD[j.id]);o.cn=(o.cn||[]).filter(c=>CD(c.id));return o}

/* ---------- 조작 ---------- */
const A={
 run(){newRun();SAVED=null;S.ph='blinds';sf('deal');R()},
 cont(){if(!SAVED)return;S=SAVED;SAVED=null;S.lock=0;shown=S.score||0;sf('deal');R()},
 title(){SAVED=load();newRun();R()},
 newrun(){A.run()},
 pick:()=>start(),skip:()=>skipBlind(),
 card(id){if(S.lock||S.ph!=='play')return;if(S.sel.has(id)){S.sel.delete(id);sf('un');S.focus=null}else if(S.sel.size<5){S.sel.add(id);S.focus='c:'+id;sf('sel',S.sel.size)}else{sf('err');toast('최대 5장까지 고를 수 있어요')}R()},
 pc(id){if(S.sel.has(id)){S.sel.delete(id);sf('un')}else if(S.sel.size<5){S.sel.add(id);sf('sel',S.sel.size)}else sf('err');R()},
 play:()=>play(),disc:()=>discard(),
 sort(){S.sort=S.sort==='rank'?'suit':'rank';sortH();sf('tap');R()},
 tip(k){S.tip=k;sf('tap');R()},tx(){S.tip=null;R()},nop(){},
 menu(t){S.menu=t||'hands';sf('tap');R()},mt(t){S.menu=t;sf('tap');R()},close(){S.menu=0;R()},
 ss(k){S.ssel=k;sf('tap');R()},
 sellj:i=>sellJ(+i),mvj:v=>mvJ(v),usec:i=>useSlot(+i),sellc:i=>sellC(+i),
 buy:i=>buyCard(+i,0),buyuse:i=>buyCard(+i,1),buyp:i=>buyPack(+i),buyv:k=>buyV(k),
 rr:()=>reroll(),leave(){sf('tap');leaveShop()},toshop:()=>toShop(),
 psel(i){S.psel=+i;S.pcs=-1;sf('tap');R()},pcs(i){S.pcs=S.pcs===+i?-1:+i;sf('tap');R()},fo(k){S.focus=PF===k?null:k;sf('tap');R()},ppick:()=>pickPack(),pskip(){sf('tap');closePack(1)},
 endless(){S.endless=1;mkShop();S.ph='shop';R()},
 fs(){FS.toggle()},
 install(){NDInstall.go()},
 later(){NDInstall.later();R()},
 tg(k){cfg[k]=cfg[k]?0:1;saveCfg();if(k==='sfx'&&cfg.sfx)sf('tap');R()},
 spd(v){cfg.spd=+v;saveCfg();sf('tap');R()},
 quit(){ndAsk('지금 런을 포기할까요?','기록에는 패배로 남아요.','포기',()=>{endRun(0);LS.del('nd-save');SAVED=null;newRun();R()})},
 rclr(){ndAsk('기록과 도감을 모두 지울까요?','지우면 되돌릴 수 없어요.','삭제',()=>{REC={runs:[],seen:{}};saveRec();R()})}
};
let lpT=0,lpFired=0,sx=0,sy=0;
document.addEventListener('pointerdown',e=>{lpFired=0;clearTimeout(lpT);const t=e.target.closest('[data-tip]');if(!t||!S)return;sx=e.clientX;sy=e.clientY;lpT=setTimeout(()=>{lpFired=1;S.tip=t.dataset.tip;sf('tap');vib(12);R()},430)},{passive:true});
document.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>12)clearTimeout(lpT)},{passive:true});
['pointerup','pointercancel','pointerleave'].forEach(n=>document.addEventListener(n,()=>clearTimeout(lpT),{passive:true}));
document.addEventListener('click',e=>{if(lpFired||dgFired){lpFired=0;dgFired=0;e.preventDefault();e.stopPropagation();return}if(!S)return;
 PF=S.focus;if(!e.target.closest('#bub'))S.focus=null;
 const t=e.target.closest('[data-a]');if(t&&!t.disabled&&A[t.dataset.a]){A[t.dataset.a](t.dataset.i);return}
 const tp=e.target.closest('[data-tip]');if(tp){S.tip=tp.dataset.tip;sf('tap');R();return}
 if(PF&&!S.focus)R()},true);
let DG=null,dgFired=0;const DSEL='#hand>.card,#phand>.card,.jka .slots>.jc';
document.addEventListener('pointerdown',e=>{DG=null;dgFired=0;if(!S||S.lock||e.button>0)return;const el=e.target.closest(DSEL);if(!el||(S.flip&&el.classList.contains('jc')))return;DG={el,box:el.parentElement,x:e.clientX,y:e.clientY,on:0,id:e.pointerId}},{passive:true});
document.addEventListener('pointermove',e=>{if(!DG||e.pointerId!==DG.id)return;
 if(!DG.on){if(Math.hypot(e.clientX-DG.x,e.clientY-DG.y)<9)return;DG.on=1;clearTimeout(lpT);
  const el=DG.el,r=el.getBoundingClientRect(),g=el.cloneNode(true);g.classList.add('ghost');g.classList.remove('in');g.removeAttribute('data-tg');g.style.setProperty('--cw',getComputedStyle(el).getPropertyValue('--cw'));g.style.width=r.width+'px';g.style.height=r.height+'px';
  DG.ox=DG.x-r.left;DG.oy=DG.y-r.top;DG.g=g;$('#fx').appendChild(g);el.classList.add('dragsrc');S.focus=null;$('#bub').innerHTML='';sf('tap')}
 DG.g.style.left=(e.clientX-DG.ox)+'px';DG.g.style.top=(e.clientY-DG.oy)+'px';
 let best=null,bd=1e9;[...DG.box.children].forEach(c=>{if(c===DG.el||!c.dataset.tg)return;const rc=c.getBoundingClientRect(),d=Math.hypot(e.clientX-(rc.left+rc.width/2),e.clientY-(rc.top+rc.height/2));if(d<bd){bd=d;best=c}});
 if(best){const rc=best.getBoundingClientRect(),ref=e.clientX<rc.left+rc.width/2?best:best.nextSibling;if(ref!==DG.el&&DG.el.nextSibling!==ref)DG.box.insertBefore(DG.el,ref)}},{passive:true});
function endDrag(ok){const D=DG;DG=null;if(!D||!D.on)return;D.g.remove();D.el.classList.remove('dragsrc');dgFired=1;setTimeout(()=>{dgFired=0},350);if(!ok){R();return}
 const items=[...D.box.children].filter(c=>c.dataset&&c.dataset.tg);
 if(D.box.id==='hand'){const m=new Map(S.hand.map(c=>[c.id,c])),nh=items.map(c=>m.get(c.dataset.tg.slice(2))).filter(Boolean);if(nh.length===S.hand.length){S.hand=nh;S.sort='free'}}
 else if(D.box.id==='phand'&&S.pack){const m=new Map(S.pack.hand.map(c=>[c.id,c])),nh=items.map(c=>m.get(c.dataset.tg.slice(2))).filter(Boolean);if(nh.length===S.pack.hand.length)S.pack.hand=nh}
 else{const old=S.jk.slice(),idx=items.map(c=>+c.dataset.tg.slice(2));if(idx.length===old.length&&idx.every(i=>old[i])){S.jk=idx.map(i=>old[i]);if(S.ssel&&S.ssel.startsWith('j:'))S.ssel=null}}
 sf('tap');R()}
document.addEventListener('pointerup',()=>endDrag(1),{passive:true});document.addEventListener('pointercancel',()=>endDrag(0),{passive:true});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('input',e=>{if(e.target.id==='vol'){cfg.vol=e.target.value/100;saveCfg();if(MG)MG.gain.value=cfg.vol}});
document.addEventListener('change',e=>{if(e.target.id==='vol')sf('sel',3)});
document.addEventListener('keydown',e=>{if(!S)return;if(e.key==='Escape'){if(S.tip)A.tx();else if(S.menu)A.close()}else if(S.ph==='play'&&!S.tip&&!S.menu&&!S.pack){if(e.key==='Enter')play();else if(e.key==='Backspace'||e.key==='Delete')discard();else if(/^[1-9]$/.test(e.key)){const c=S.hand[+e.key-1];if(c)A.card(c.id)}}});
let rzT;const onRz=()=>{clearTimeout(rzT);rzT=setTimeout(fitAll,60)};
window.addEventListener('resize',onRz);window.addEventListener('orientationchange',()=>setTimeout(fitAll,250));
if(window.ResizeObserver)new ResizeObserver(onRz).observe(document.documentElement);
window.addEventListener('nd-shell',()=>{if(S&&!S.lock){R();setTimeout(fitAll,300)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>fitAll());
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
FS.auto=()=>cfg.afs;
window.ND={BASEV:n=>HT[n][0]*HT[n][1],get S(){return S},A,calc,ev,R,JD,TA,SP,PL,BOSS,start,mkShop,openPack,addJk,newRun,fitAll};
SAVED=load();newRun();R();
})();
