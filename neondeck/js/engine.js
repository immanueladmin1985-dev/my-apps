/* 규칙: 무작위, 상태, 족보 판정, 점수 계산, 진행, 가게. 화면을 직접 건드리지 않습니다. */
'use strict';
let S=null,SAVED=null,shown=0;
/* 판마다 씨앗이 있어서 '오늘의 판'은 누구에게나 같은 카드가 나옵니다 */
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
function rnd(){if(!S)return Math.random();S.rs=(S.rs+0x6D2B79F5)|0;let t=S.rs;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const reseed=k=>{S.rs=hash(S.seed+'/'+k)|0};
const pick=a=>a[rnd()*a.length|0];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const sample=(a,n)=>shuffle(a.slice()).slice(0,n);
const wpick=o=>{let t=rnd()*Object.values(o).reduce((a,b)=>a+b,0);for(const k in o){t-=o[k];if(t<0)return k}return Object.keys(o)[0]};
const rS=()=>pick(['s','h','c','d']),rV=()=>2+(rnd()*13|0),rEnh=()=>pick(['bonus','mult','wild','glass','steel','gold','lucky']);
const mkCard=(v,s,o)=>Object.assign({id:'c'+(++S.nid),v,s},o||{}),cloneCard=c=>Object.assign({},c,{id:'c'+(++S.nid)});
/* 단골, 시작 덱이 주는 상시 능력을 더합니다 */
const stat=k=>S.jk.reduce((a,j)=>a+(!j.off&&JD[j.id].stat&&JD[j.id].stat[k]||0),0)+(DK[S.dk].stat&&DK[S.dk].stat[k]||0);
const jdesc=j=>{const d=JD[j.id].d;return typeof d==='function'?d(j):d};
const jslots=()=>5+(S.vo.seat?1:0)+(DK[S.dk].stat&&DK[S.dk].stat.seat||0)-(S.df>=5?1:0)+S.jk.filter(j=>j.ed==='neg').length,jroom=()=>S.jk.length<jslots();
const cslots=()=>2+(S.vo.pocket?1:0)+stat('cn'),croom=()=>S.cn.length<cslots();
const jcost=j=>JD[j.id].c+({foil:2,holo:3,poly:5,neg:5}[j.ed]||0),sv=j=>Math.max(1,Math.floor(jcost(j)/2))+(j.sv||0);
const chance=n=>rnd()*n<(stat('luck')?2:1);
const isFace=c=>ns(c)&&(!!stat('face')||(c.v>10&&c.v<14));
const su=(c,t)=>{if(!ns(c))return false;if(c.e==='wild'||c.s===t)return true;return !!stat('smear')&&!!RED[c.s]===!!RED[t]};
const isBoss=()=>S.bi===2,bossOn=()=>S.ph==='play'&&isBoss()&&!stat('nob'),bossIs=id=>bossOn()&&S.bossId===id;
function dbf(c){if(!bossOn())return false;const b=S.bossId;
 if(b==='umbrella')return S.hid.includes(c.id);
 if(b==='mirror')return ns(c)&&c.v>10&&c.v<14;
 if(b==='junk')return !!c.e;
 if(b==='twins')return ns(c)&&(c.v<11||c.v===14)&&(c.v===14?1:c.v%2)===(S.nhr%2);
 return false}
const lv=n=>S&&S.lv[n]||1,hb=(n,L)=>[HT[n][0]+HT[n][2]*(L-1),HT[n][1]+HT[n][3]*(L-1)],lvUp=(h,n)=>{S.lv[h]=Math.max(1,lv(h)+n)};
const route=()=>!isBoss()&&S.route?ROUTE[S.route]:ROUTE.main;
function goal(bi,rt){const B=bi===2;return Math.floor(base(S.ante)*(B?(BOSS[S.bossId].m||2)*(1+S.bup)*(S.df>=4?1.3:1):STG[bi].m*(rt&&ROUTE[rt].m||1))*(S.df>=1?1.15:1))}
const tgt=()=>Math.floor(goal(S.bi,S.route)*(bossIs('chair')?1+.08*S.nhr:1));
const hs=()=>Math.max(3,8+(S.vo.apron?1:0)+stat('hs')+S.hsMod+S.juggle+(S.ph==='play'&&route().hs||0)-(bossIs('mist')?S.mist:0));
const nEn=e=>S.full.filter(c=>e?c.e===e:c.e).length;
const gain=n=>{if(n)S.money+=n};
function topSet(){let m=0;HN.forEach(h=>{m=Math.max(m,S.hc[h]||0)});return m?HN.filter(h=>(S.hc[h]||0)===m):[]}
const mostOne=()=>{const t=S?topSet():[];return t[t.length-1]||null};
/* 단골 모두에게 일을 알립니다. 마지막 값은 항상 그 단골 자신입니다 */
function fire(h,...a){let sum=[];S.jk.slice().forEach(j=>{if(j.off||!S.jk.includes(j))return;const d=JD[j.id];if(d[h])sum.push([d,d[h](...a,j)])});return sum}
const gcount=()=>{const m={};S.jk.forEach(j=>{if(!j.off){const g=JD[j.id].g;m[g]=(m[g]||0)+1}});return m};
const glev=g=>{const n=gcount()[g]||0;return n>=4?2:n>=2?1:0};
const pairsOn=()=>{const s=new Set(S.jk.filter(j=>!j.off).map(j=>j.id));return PAIRS.filter(p=>s.has(p[0])&&s.has(p[1]))};
function destroy(c){const rm=a=>{const k=a?a.indexOf(c):-1;if(k>=0)a.splice(k,1)};rm(S.full);rm(S.hand);rm(S.deck);if(S.pack)rm(S.pack.hand);S.sel.delete(c.id)}
function addDeck(c,toHand){S.full.push(c);if(toHand){if(S.pack&&S.pack.hand)S.pack.hand.push(c);else if(S.ph==='play')S.hand.push(c)}}
function addJk(id,ed){if(!id||(!jroom()&&ed!=='neg'))return false;S.jk.push({id,ed:ed||null,u:++S.nid});seen(id,2);return true}
function mkCn(id){if(!id||!croom())return false;S.cn.push({id});return true}
function rGuest(rar,ex,g){ex=ex||[];const pool=Object.values(JD).filter(d=>(rar?d.r===rar:d.r!=='L')&&(!g||d.g===g)&&!S.jk.some(j=>j.id===d.id)&&!ex.includes(d.id));if(!pool.length)return null;if(rar)return pick(pool).id;const r=wpick({C:66,U:28,R:6}),p2=pool.filter(d=>d.r===r);return pick(p2.length?p2:pool).id}
function rEd(){const m=S.vo.light?2:1,r=rnd();return r<.005*m?'neg':r<.015*m?'poly':r<.04*m?'holo':r<.08*m?'foil':null}
const rFood=ex=>pick(Object.keys(FD).filter(k=>k!==ex)),signPool=()=>Object.keys(SG).filter(k=>!SECRET.includes(SG[k][1])||S.hc[SG[k][1]]),rSign=()=>pick(signPool());
const rBack=()=>{const ra=rnd()<.07;return pick(Object.keys(BK).filter(k=>!!BK[k].rare===ra))};
function chooseBoss(){const fin=S.ante%NIGHTS===0,all=Object.keys(BOSS).filter(k=>fin?BOSS[k].fin:!BOSS[k].fin&&BOSS[k].a<=S.ante);let p=all.filter(k=>!S.bused.includes(k));if(!p.length){S.bused=S.bused.filter(k=>!all.includes(k));p=all}const b=pick(p);S.bused.push(b);return b}
function mkCoupon(){const t={id:pick(Object.keys(CP).filter(k=>(CP[k].a||1)<=S.ante))};if(t.id==='level')t.h=pick(NORM);return t}
const rVoucher=not=>{const k=Object.keys(VO).filter(k=>!S.vo[k]&&k!==not);return k.length?pick(k):null};
function newAnte(){reseed('night'+S.ante);S.bossId=chooseBoss();S.vouch=rVoucher();S.bup=0;
 S.ways=[0,1].map(()=>['main',...sample(['busy','rich','side','dark'],2)]);S.cps=[mkCoupon(),mkCoupon()];
 const ev=Object.keys(EVT).filter(k=>!S.eused.includes(k));if(ev.length<2)S.eused=[];S.evs=sample(ev.length<2?Object.keys(EVT):ev,2)}
function newRun(o){o=o||{};const dk=DK[o.dk]?o.dk:'basic',D=DK[dk];
 S={v:2,ph:'title',seed:o.seed||String(Math.random()).slice(2),daily:o.daily||null,dk,df:o.df||0,rs:0,ante:1,bi:0,money:D.money!=null?D.money:4,nid:0,jk:[],cn:[],full:[],deck:[],hand:[],sel:new Set(),sort:'rank',score:0,hands:4,disc:3,lv:{},hc:{},pl:{},vo:{},
  st:{hands:0,food:0,sign:0,round:0,best:0,ev:0},bossId:null,bused:[],eused:[],evs:[],ways:[],cps:[],route:null,evt:null,bup:0,vouch:null,ptag:[],shop:null,pack:null,psel:0,
  lock:0,last:null,stage:null,tip:null,menu:0,rw:null,hsMod:0,endless:0,rid:Date.now(),nhr:0,dused:0,juggle:0,tired:0,mist:0,hid:[],prev:null,ssel:null,focus:null,pcs:-1};
 reseed('deck');for(const s in SU)for(let v=2;v<=14;v++)S.full.push(mkCard(v,s));
 if(D.mk){const r=D.mk(S.full);if(Array.isArray(r))S.full=r}if(D.go)D.go();
 newAnte();shown=0}

/* ---------- 족보 판정 ---------- */
function ev(cs){
 const rkd=cs.filter(ns),cnt={};rkd.forEach(c=>{(cnt[c.v]=cnt[c.v]||[]).push(c)});
 const gs=Object.values(cnt).sort((a,b)=>b.length-a.length||b[0].v-a[0].v),need=stat('four')?4:5;
 let fl=null;for(const t in SU){const m=rkd.filter(c=>su(c,t));if(m.length>=need&&(!fl||m.length>fl.length))fl=m}
 let run=null;
 if(rkd.length>=need){const gap=stat('gap')?2:1,by={};rkd.forEach(c=>{(by[c.v]=by[c.v]||[]).push(c);if(c.v===14)(by[1]=by[1]||[]).push(c)});
  const vs=Object.keys(by).map(Number).sort((a,b)=>a-b);let best=[],cur=[vs[0]];
  for(let i=1;i<vs.length;i++){if(vs[i]-vs[i-1]<=gap)cur.push(vs[i]);else{if(cur.length>best.length)best=cur;cur=[vs[i]]}}if(cur.length>best.length)best=cur;
  const set=new Set();best.forEach(v=>set.add(by[v][0]));if(set.size>=need)run=[...set]}
 const a=gs[0]?gs[0].length:0,b=gs[1]?gs[1].length:0;
 const name=a>=5&&fl?'ff':a===3&&b>=2&&fl?'fh':a>=5?'five':run&&fl?'sf':a===4?'four':a===3&&b>=2?'full':fl?'fl':run?'st':a===3?'three':a===2&&b===2?'two':a===2?'pair':'hi';
 const T=new Set();
 if(a>=2)gs.filter(g=>g.length>=2).forEach(g=>g.forEach(c=>T.add(c)));
 if(['fl','sf','fh','ff'].includes(name))fl.forEach(c=>T.add(c));
 if(['st','sf'].includes(name))run.forEach(c=>T.add(c));
 if(name==='hi'&&rkd.length)T.add(rkd.reduce((p,c)=>c.v>p.v?c:p));
 cs.forEach(c=>{if(!ns(c))T.add(c)});
 const con=new Set([name]);if(a>=2)con.add('pair');if(a>=3)con.add('three');if(a>=4)con.add('four');if(a>=2&&b>=2)con.add('two');if(run)con.add('st');if(fl)con.add('fl');if(a>=3&&b>=2)con.add('full');
 return{name,sc:cs.filter(c=>T.has(c)),con}}
function effJ(){return S.jk.map((j,i)=>({d:JD[j.id],j,i})).filter(e=>!e.j.off).map(e=>{if(!e.d.echo)return e;const l=S.jk[e.i-1];return l&&!l.off&&!JD[l.id].echo?{d:JD[l.id],j:l,i:e.i}:{d:{},j:e.j,i:e.i}})}
/* ---------- 점수 계산 ---------- */
function calc(cs,real){
 const E=ev(cs),name=E.name,L=lv(name),[bc,bm]=hb(name,L);
 const x={name,cs,con:E.con,scAll:E.sc,real,g:0,rnd:0,log:[],zero:0,tg:'',L,chips:bc,mult:bm,b0:[bc,bm]};
 const push=(k,v)=>x.log.push([k,v,x.tg,x.chips,x.mult]);
 x.C=v=>{if(v){x.chips+=v;push('c',v)}};x.M=v=>{if(v){x.mult+=v;push('m',v)}};x.X=v=>{if(v!==1){x.mult*=v;push('x',v)}};x.G=v=>{if(v){x.g+=v;push('$',v)}};
 if(bossIs('ice')&&S.prev===name){x.zero=1;x.zr='얼어붙은 족보'}
 x.sc=E.sc.filter(c=>!dbf(c));x.held=S.hand.filter(c=>!cs.includes(c)&&!dbf(c));
 const ef=effJ(),cl=glev('craft');
 x.sc.forEach(c=>{let t=1+(c.sl==='red'?1:0);ef.forEach(e=>{if(e.d.rt)t+=e.d.rt(c,x,e.j)||0});
  for(let k=0;k<t;k++){x.tg='c:'+c.id;
   x.C(ns(c)?cv(c):50);
   if(c.e==='bonus')x.C(30);if(c.e==='mult')x.M(4);if(c.e==='glass')x.X(2);
   if(c.e==='lucky'){if(real){if(chance(5))x.M(20);if(chance(15))x.G(15)}else x.rnd=1}
   if(c.ed==='foil')x.C(50);if(c.ed==='holo')x.M(10);if(c.ed==='poly')x.X(1.5);if(c.sl==='gold')x.G(3);
   if(cl){x.tg='g:craft';GR.craft.oc(c,x,cl)}
   ef.forEach(e=>{if(e.d.oc){x.tg='j:'+e.i;e.d.oc(c,x,e.j)}})}});
 x.held.forEach(c=>{const t=1+(c.sl==='red'?1:0);for(let k=0;k<t;k++){x.tg='c:'+c.id;if(c.e==='steel')x.X(1.5);ef.forEach(e=>{if(e.d.oh){x.tg='j:'+e.i;e.d.oh(c,x,e.j)}})}});
 for(const g in GR){const l=glev(g);if(l&&GR[g].f){x.tg='g:'+g;GR[g].f(x,l)}}
 ef.forEach(e=>{const o=S.jk[e.i];x.tg='j:'+e.i;if(o.ed==='foil')x.C(50);if(o.ed==='holo')x.M(10);if(e.d.f)e.d.f(x,e.j);if(o.ed==='poly')x.X(1.5)});
 pairsOn().forEach(p=>{x.tg='j:'+S.jk.findIndex(j=>j.id===p[1]);ap(x,p[3],p[4])});
 if(bossIs('scale')&&cs.length===5){x.tg='foe';x.X(.5)}
 x.gain=x.zero?0:Math.floor(x.chips*x.mult);return x}

/* ---------- 진행 ---------- */
function sortH(){if(S.sort==='free')return;const o=c=>SU[c.s][1];S.hand.sort(S.sort==='rank'?(a,b)=>(ns(b)-ns(a))||b.v-a.v||o(a)-o(b):(a,b)=>(ns(b)-ns(a))||o(a)-o(b)||b.v-a.v)}
function draw(){while(S.hand.length<hs()&&S.deck.length)S.hand.push(S.deck.pop());sortH();S.hid=bossIs('umbrella')?sample(S.hand,2).map(c=>c.id):[]}
function sleep(){if(S.bossId==='lamp'&&isBoss()){S.jk.forEach(j=>{j.off=0});if(bossOn()&&S.jk.length>1)pick(S.jk).off=1}}
function choose(r){if(S.ph!=='road')return;S.route=isBoss()?null:r;if(r==='side'&&!isBoss()){S.evt=S.evs[S.bi];S.eused.push(S.evt);S.ph='event';sf('use');R();return}start()}
function answer(i){const E=EVT[S.evt],c=E&&E.c[i];if(!c||(c[3]&&!c[3]()))return;reseed('event'+S.ante+S.bi);S.evt=null;S.st.ev++;c[2]();start()}
function start(){
 reseed('play'+S.ante+'-'+S.bi);S.ph='play';S.st.round++;Object.assign(S,{deck:shuffle(S.full.slice()),hand:[],score:0,last:null,stage:null,pl:{},nhr:0,dused:0,mist:0,prev:null,hid:[],focus:null});shown=0;S.sel.clear();
 S.jk.forEach(j=>{j.off=0});
 if(bossIs('pawn')&&S.jk.length>1)S.jk.reduce((a,b)=>jcost(b)>jcost(a)?b:a).off=1;
 const ro=glev('road');
 S.hands=4+(S.vo.stool?1:0)+stat('hands')+(ro>1?1:0)-S.tired;S.disc=3+(S.vo.tray?1:0)+stat('disc')+(ro?1:0)-(S.df>=3?1:0);S.tired=0;
 if(bossIs('clock')){S.hands--;S.disc--}
 S.hands=Math.max(1,S.hands);S.disc=Math.max(0,S.disc);
 fire('st');sleep();draw();sf('deal');if(bossOn())setTimeout(()=>sf('boss'),250);R()}
const selArr=()=>S.hand.filter(c=>S.sel.has(c.id));
function play(){
 if(S.lock||S.ph!=='play'||!S.sel.size)return;
 const cs=selArr(),x=calc(cs,true),nm=x.name;
 S.hc[nm]=(S.hc[nm]||0)+1;S.st.hands++;S.focus=null;S.lock=1;S.last=x;S.stage=cs;S.hand=S.hand.filter(c=>!S.sel.has(c.id));S.sel.clear();
 sf('play');vib(10);R();runFx(x,()=>finishPlay(x,cs,nm))}
function finishPlay(x,cs,nm){
 S.score+=x.gain;gain(x.g);S.st.best=Math.max(S.st.best,x.gain);if(bossIs('landlord'))S.money=Math.max(Math.min(0,S.money),S.money-2);
 const won=S.score>=tgt();S.pl[nm]=1;S.prev=nm;
 fire('p',x);
 if(!stat('keep'))x.sc.forEach(c=>{if(c.e==='glass'&&S.full.includes(c)&&chance(4)){destroy(c);sf('brk');toast('얼음 카드가 녹았어요')}});
 S.hands--;S.stage=null;S.lock=0;
 if(won)return roundWin();
 S.nhr++;if(S.hands<=0)return roundLose();
 sleep();draw();if(!S.hand.length)return roundLose();
 R();animScore()}
function discard(){
 if(S.lock||S.ph!=='play'||!S.sel.size||S.disc<=0)return;
 const cs=selArr();fire('dx',cs);
 cs.forEach(c=>{if(c.sl==='purple'&&!dbf(c))mkCn(rFood())});
 S.focus=null;S.hand=S.hand.filter(c=>!cs.includes(c));S.sel.clear();S.disc--;S.dused=1;S.mist++;
 draw();sf('dis');if(!S.hand.length)return roundLose();R()}
function roundLose(){
 const k=S.jk.findIndex(j=>!j.off&&JD[j.id].save&&S.score>=tgt()*JD[j.id].save);
 if(k>=0){toast(`${JD[S.jk[k].id].n} 덕분에 살았어요`);S.jk.splice(k,1);return roundWin()}
 S.ph='over';S.lock=0;sf('fail');vib([30,40,30]);endRun(0);R()}
const interest=()=>stat('noint')?0:Math.min(S.vo.safe?10:5,Math.floor(Math.max(0,S.money)/5))*(stat('int')?2:1);
function roundWin(){
 const B=isBoss(),rt=S.route,rows=[];
 if(B)rows.push([BOSS[S.bossId].n,BOSS[S.bossId].fin?8:5]);else if(rt!=='side')rows.push([STG[S.bi].n,STG[S.bi].r]);
 if(!B&&route().g)rows.push([route().n,route().g]);
 if(S.hands>0)rows.push([`남은 내기 ${S.hands}번`,S.hands]);
 let gg=0;S.hand.forEach(c=>{if(c.e==='gold'&&!dbf(c))gg+=3*(c.sl==='red'?2:1);if(c.sl==='blue'&&!dbf(c)&&S.last)mkCn(signOf(S.last.name))});if(gg)rows.push(['금박 카드',gg]);
 fire('cl').forEach(([d,r])=>{if(r>0)rows.push([d.n,r])});if(B)fire('bw');
 const tl=glev('trade');if(tl)rows.push(['장사 무리',tl>1?6:2]);
 const it=interest();if(it)rows.push(['이자',it]);
 S.cpn=null;if(!B&&rt==='busy')S.cpn=S.cps[S.bi];if(!B&&rt==='dark'){const b=rBack();if(mkCn(b))toast(`${josa(CD(b).n,'을','를')} 얻었어요`);else{rows.push(['물건을 둘 칸이 없어 판 값',4])}}
 const tot=rows.reduce((a,r)=>a+r[1],0);S.rw={rows,tot,score:S.score,goal:tgt()};S.money+=tot;
 S.jk.forEach(j=>{j.off=0});Object.assign(S,{lock:0,juggle:0,stage:null,hid:[],ph:'clear'});sf('clear');vib(20);R()}
function toShop(){
 if(S.ph!=='clear')return;
 if(isBoss()&&S.ante===NIGHTS&&!S.endless){S.ph='win';sf('win');endRun(1);R();return}
 const t=S.cpn;let pk=null;S.cpn=null;
 if(t){const d=CP[t.id];if(d.now)d.now(t);else if(d.pk)pk=d.pk;else if(t.id==='wide')S.juggle=3;else S.ptag.push(t.id)}
 mkShop();S.ph='shop';if(pk)openPack({t:pk[0],z:pk[1]});else{sf('deal');R()}}
function leaveShop(){if(S.ph!=='shop'||S.pack)return;S.bi++;if(S.bi>2){S.bi=0;S.ante++;newAnte()}S.route=null;S.ph='road';S.shop=null;S.ssel=null;R()}
function goEndless(){S.endless=1;mkShop();S.ph='shop';R()}

/* ---------- 가게 ---------- */
function rItem(ex){const t=wpick({j:20,f:4*(S.vo.stove?2.5:1),s:4});if(t==='j'){const id=rGuest(null,ex);if(id){seen(id,1);return{k:'j',id,ed:rEd()}}}return t==='s'?{k:'s',id:rSign()}:{k:'f',id:rFood()}}
const rPack=()=>({t:wpick({food:4,sign:4,card:3.5,guest:1.6,back:.7}),z:wpick({n:4,j:2,m:.5})});
function fillCards(){const n=3+(S.vo.shelf?1:0),ex=[],a=[];for(let i=0;i<n;i++){const it=rItem(ex);if(it.k==='j')ex.push(it.id);a.push(it)}return a}
function mkShop(){
 reseed('shop'+S.ante+'-'+S.bi);S.shop={rr:0,fr:stat('fr'),cards:fillCards(),packs:[rPack(),rPack()],v:S.vouch,d6:0};
 const sh=S.shop;S.ptag.forEach(t=>{
  if(t==='free'){sh.cards.forEach(c=>{c.free=1});sh.packs.forEach(p=>{p.free=1})}
  else if(t==='roll')sh.d6=1;
  else if(t==='rare'){const id=rGuest('R',sh.cards.map(c=>c.id));if(id){seen(id,1);sh.cards.unshift({k:'j',id,free:1})}}
  else if(t==='glow'){let it=sh.cards.find(c=>c.k==='j');if(!it){it={k:'j',id:rGuest()};sh.cards.unshift(it)}it.ed=wpick({foil:5,holo:4,poly:2,neg:1});it.free=1}});
 S.ptag=[];S.ssel=null}
const off=p=>Math.max(1,Math.floor((p+(S.df>=2?1:0))*(S.vo.sale?.8:1)*(stat('half')?.5:1)));
const price=it=>it.free?0:off(it.k==='j'?jcost(it):3),ppack=p=>p.free?0:off(pinfo(p).price),pvo=()=>off(VP);
const rc=()=>S.shop.fr>0?0:Math.max(0,(S.shop.d6?0:5-(S.vo.bell?2:0))+S.shop.rr);
function pay(c){if(S.money<c){sf('err');toast('돈이 모자라요');return false}S.money-=c;return true}
function reroll(){const c=rc();if(!pay(c))return;if(S.shop.fr>0)S.shop.fr--;else S.shop.rr++;S.shop.cards=fillCards();S.ssel=null;sf('roll');R()}
function buyCard(i,useNow){const it=S.shop.cards[i];if(!it)return;const p=price(it);
 if(it.k==='j'){if(!jroom()&&it.ed!=='neg'){toast('단골 자리가 가득 찼어요');sf('err');return}if(!pay(p))return;addJk(it.id,it.ed)}
 else if(useNow){const[ok,msg]=canUse(it.id);if(!ok){toast(msg);sf('err');return}if(!pay(p))return;doUse(it.id)}
 else{if(!croom()){toast('소지품 칸이 가득 찼어요');sf('err');return}if(!pay(p))return;mkCn(it.id)}
 S.shop.cards[i]=null;S.ssel=null;sf('buy');R()}
function buyPack(i){const p=S.shop.packs[i];if(!p||!pay(ppack(p)))return;S.shop.packs[i]=null;S.ssel=null;openPack(p)}
function buyV(){const id=S.shop.v;if(!id||!pay(pvo()))return;S.vo[id]=1;S.shop.v=null;S.vouch=null;S.ssel=null;if(id==='shelf')S.shop.cards.push(rItem(S.shop.cards.filter(Boolean).map(c=>c.id)));toast(`${josa(VO[id][0],'을','를')} 들였어요`);sf('buy');R()}
function sellJ(i){const j=S.jk[i];if(!j||S.lock)return;gain(sv(j));S.jk.splice(i,1);fire('sell');S.tip=S.focus=S.ssel=null;sf('sell');R()}
function sellC(i){if(!S.cn[i]||S.lock)return;S.cn.splice(i,1);gain(1);fire('sell');S.tip=S.focus=S.ssel=null;sf('sell');R()}
function mvJ(v){const[i,d]=v.split(':').map(Number),k=i+d;if(S.lock||k<0||k>=S.jk.length)return;[S.jk[i],S.jk[k]]=[S.jk[k],S.jk[i]];['tip','focus','ssel'].forEach(f=>{if(S[f]&&S[f].startsWith('j:'))S[f]='j:'+k});sf('tap');R()}

/* ---------- 소지품 쓰기 ---------- */
function ctx(){if(S.pack&&S.pack.hand)return S.pack.hand;if(S.ph==='play'&&!S.lock)return S.hand;return null}
const selCards=()=>{const h=ctx();return h?h.filter(c=>S.sel.has(c.id)):[]};
function canUse(id){const d=CD(id);if(!d)return[false,''];if(d.k==='s')return[true,''];
 if((d.m||d.h)&&!ctx())return[false,'판을 하는 중에 쓸 수 있어요'];
 if(d.m){const n=selCards().length;if(n<1||n>d.m)return[false,d.m>1?`카드를 1~${d.m}장 고르세요`:'카드를 1장 고르세요']}
 if(d.ok&&!d.ok())return[false,d.nr||'지금은 쓸 수 없어요'];return[true,'']}
function canUseSlot(i){const it=S.cn.splice(i,1)[0],r=canUse(it.id);S.cn.splice(i,0,it);return r}
function doUse(id){const d=CD(id);
 if(d.k==='s'){lvUp(d.h,1);S.st.sign++;toast(`${hk(d.h)} 레벨 ${lv(d.h)}`)}else d.u(selCards(),ctx()||[]);
 if(d.k==='f')S.st.food++;fire('use',d.k);S.sel.clear();if(S.ph==='play'&&!S.pack)sortH();sf('use');vib(8)}
function useSlot(i){if(S.lock)return;const it=S.cn[i];if(!it)return;const[ok,msg]=canUseSlot(i);if(!ok){toast(msg);sf('err');return}S.cn.splice(i,1);doUse(it.id);S.tip=S.focus=S.ssel=null;S.pcs=-1;R()}

/* ---------- 보따리 ---------- */
function rStd(){const c=mkCard(rV(),rS());if(rnd()<.45)c.e=pick(Object.keys(EN));const r=rnd();if(r<.1)c.ed=r<.02?'poly':r<.05?'holo':'foil';if(rnd()<.15)c.sl=pick(Object.keys(SL));return c}
function openPack(p){
 const P=pinfo(p);let o=[];
 if(p.t==='food')o=sample(Object.keys(FD),P.n);
 else if(p.t==='sign'){o=sample(signPool(),P.n);const m=S.vo.scope&&mostOne();if(m&&!o.includes(signOf(m)))o[0]=signOf(m)}
 else if(p.t==='back'){for(let k=0;k<60&&o.length<P.n;k++){const id=rBack();if(!o.includes(id))o.push(id)}}
 else if(p.t==='guest'){const ex=[];for(let i=0;i<P.n;i++){const id=rGuest(null,ex);if(id){ex.push(id);seen(id,1);o.push({id,ed:rEd()})}}}
 else for(let i=0;i<P.n;i++)o.push(rStd());
 const hand=p.t==='food'||p.t==='back'?sample(S.full,Math.min(8,S.full.length)).sort((a,b)=>(ns(b)-ns(a))||b.v-a.v||SU[a.s][1]-SU[b.s][1]):null;
 S.pack={t:p.t,z:p.z,name:P.name,opts:o,left:P.k,hand};S.sel.clear();S.psel=-1;S.pcs=-1;sf('pack');R()}
function pickPack(){const P=S.pack,i=S.psel,o=P&&P.opts[i];if(o==null)return;
 if(P.t==='guest'){if(!addJk(o.id,o.ed)){toast('단골 자리가 가득 찼어요');sf('err');return}sf('buy')}
 else if(P.t==='card'){addDeck(o);sf('buy')}
 else{const[ok,msg]=canUse(o);if(!ok){toast(msg);sf('err');return}doUse(o)}
 P.opts.splice(i,1);P.left--;S.psel=-1;if(P.left<=0||!P.opts.length)closePack();else R()}
function closePack(){S.pack=null;S.sel.clear();R()}
