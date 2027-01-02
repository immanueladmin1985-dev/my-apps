/* 화면 없이 규칙만 돌려 봅니다: 단골 모두의 효과 점검과 난이도 어림.
   쓰는 법: node neondeck/tools/sim.js [판 수] */
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['data','engine'].map(f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8')).join('\n');
const N=+process.argv[2]||60;
const code=src+`
const sf=()=>{},vib=()=>{},toast=()=>{},R=()=>{},animScore=()=>{},seen=()=>{},endRun=()=>{};const runFx=(x,d)=>d();
${fs.readFileSync(path.join(__dirname,'bot.js'),'utf8')}
;(()=>{
 /* 1. 단골, 물건, 사건을 하나씩 모두 써 봅니다 */
 const bad=[];
 for(const id of JIDS)for(const mate of ['busker','echo'])try{newRun({seed:'t'+id});S.money=30;addJk(id);addJk(mate);S.full.forEach((c,i)=>{if(i%3===0)c.e=Object.keys(EN)[i%8];if(i%5===0)c.sl=Object.keys(SL)[i%4]});
  S.bi=2;S.ph='road';start();const d=jdesc(S.jk[0]);if(!d||/undefined|NaN|object/.test(d))throw Error('설명: '+d);
  for(let k=0;k<3&&S.ph==='play';k++){S.sel=new Set(S.hand.slice(0,2).map(c=>c.id));discard();S.sel=new Set(S.hand.slice(0,5).map(c=>c.id));const a=calc(selArr(),false);if(!Number.isFinite(a.gain))throw Error('점수');play()}
  if(S.ph==='play'){S.score=1e9;S.sel=new Set([S.hand[0].id]);play()}
 }catch(e){bad.push(id+': '+e.message)}
 for(const id of [...Object.keys(FD),...Object.keys(SG),...Object.keys(BK)])try{newRun({seed:id});addJk('busker');S.ph='road';start();S.sel=new Set([S.hand[0].id]);const[ok,m]=canUse(id);if(!ok)throw Error(m);cdesc(id);doUse(id)}catch(e){bad.push(id+': '+e.message)}
 for(const id in EVT)EVT[id].c.forEach((c,i)=>{try{newRun({seed:id});S.money=20;addJk('busker');mkCn('tteok');S.ph='event';S.evt=id;answer(i);if(S.ph!=='play')throw Error('판이 시작되지 않음')}catch(e){bad.push(id+i+': '+e.message)}});
 for(const id in BOSS)try{newRun({seed:id});addJk('busker');addJk('cat');S.bossId=id;S.bi=2;S.ph='road';start();S.sel=new Set(S.hand.slice(0,5).map(c=>c.id));calc(selArr(),false);play()}catch(e){bad.push(id+': '+e.message)}
 PAIRS.forEach(p=>{if(!JD[p[0]]||!JD[p[1]])bad.push('짝꿍 '+p[2])});
 const long=JIDS.filter(i=>JD[i].n.length>5);if(long.length)bad.push('긴 이름 '+long);
 console.log('단골',JIDS.length,'| 문제',bad.length,bad.slice(0,20));
 /* 2. 컴퓨터가 끝까지 해 봅니다 */
 for(const df of [0,3]){const at=Array(10).fill(0);let win=0;const t0=Date.now();let n=0;
  for(;n<${N}&&Date.now()-t0<22000;n++){newRun({seed:'r'+n,df,dk:Object.keys(DK)[n%8]});S.ph='road';let g=0;while(S.ph!=='over'&&S.ph!=='win'&&g++<900)botStep();if(S.ph==='win')win++;else if(S.ph==='over')at[S.ante]++;else bad.push('멈춤 '+S.ph)}
  console.log(DF[df][0],n+'판 승리',win,'| 진 밤',at.slice(1,9).join(' '))}
 if(bad.length){console.log(bad);process.exitCode=1}
})();`;
vm.runInNewContext(code,{console,process,setTimeout:()=>0,Math,Date,Set,Object,Error});
