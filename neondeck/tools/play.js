/* 휴대폰·태블릿 크기에서 게임을 자동으로 진행하며 오류를 찾고 화면을 저장합니다.
   쓰는 법: node neondeck/tools/play.js <화면 저장 폴더> [초] */
const {chromium}=require('playwright'),path=require('path'),http=require('http'),fs=require('fs');
const out=process.argv[2]||'.',SEC=+process.argv[3]||35,root=path.join(__dirname,'..','..');
const T={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',webmanifest:'application/json',webp:'image/webp'};
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
 fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'Content-Type':T[f.split('.').pop()]||'text/plain'});r.end(d||'')})});
/* 화면 밖으로 나가거나 두 줄이 된 단추와 이름을 찾습니다 */
const look=()=>{const bad=[];document.querySelectorAll('.btn,.rn,.tk,.ft b,.hn,.goal b,.steps li,.tabs button,h1,.syn').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||e.closest('.syns'))return;
 if(e.scrollWidth>e.clientWidth+2&&!['B','LI'].includes(e.tagName))bad.push('넘침 '+e.textContent.slice(0,16));if(r.right>innerWidth+1||r.left<-1)bad.push('밖 '+e.textContent.slice(0,16));
 if(e.classList.contains('btn')&&!e.closest('.pb,.road,.md')&&r.bottom>innerHeight+1)bad.push('아래로 밖 '+e.textContent.slice(0,16))});return bad};
async function run(b,name,vp,seed){
 const c=await b.newContext({viewport:vp,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 await c.route(/googleapis|gstatic|jsdelivr/,r=>r.abort());
 const p=await c.newPage(),err=[],lay=new Set(),seenS=new Set();p.on('pageerror',e=>err.push(e.message));p.on('response',r=>{if(r.status()===404)err.push('없음 '+r.url())});
 const shot=async n=>{if(seenS.has(n))return;seenS.add(n);await p.waitForTimeout(330);(await p.evaluate(look)).forEach(x=>lay.add(n+': '+x));await p.screenshot({path:`${out}/${name}-${n}.png`})};
 await p.goto(`http://127.0.0.1:${srv.address().port}/neondeck/`);await p.addScriptTag({path:path.join(__dirname,'bot.js')});await shot('title');
 await p.evaluate(()=>{FS.auto=()=>0;NDInstall.later();A.setup()});await shot('setup');
 await p.evaluate(s=>{A.spd(2);begin({seed:s});S.money=40;['skewer','tailor','dumpling','watch'].forEach(i=>addJk(i));mkCn('tteok');R()},seed);
 const end=Date.now()+SEC*1000;let last='';
 while(Date.now()<end){
  const s=await p.evaluate(()=>({ph:S.ph,lock:!!S.lock,pack:S.pack&&S.pack.t,b:S.bi===2,ante:S.ante}));last=`${s.ante}번째 밤 ${s.ph}`;
  if(s.lock){await p.waitForTimeout(50);continue}
  await shot(s.pack?'pack-'+s.pack:s.ph+(s.b&&['road','play'].includes(s.ph)?'-boss':''));
  if(s.ph==='over'||s.ph==='win')break;
  if(s.ph==='play'&&!seenS.has('sel')){await p.evaluate(()=>{S.hand.slice(0,3).forEach(c=>A.card(c.id))});await shot('sel');await p.evaluate(()=>{S.sel.clear();R()});await p.tap('.jka .rg');await shot('bubble');await p.evaluate(()=>{S.focus=null;R()})}
  if(s.ph==='shop'&&!s.pack&&!seenS.has('shop-sel')){await p.tap('.si');await shot('shop-sel')}
  await p.evaluate(()=>botStep());await p.waitForTimeout(20)}
 for(const m of ['hands','deck','coll','guide','rec','set']){await p.evaluate(m=>{S.tip=null;A.menu(m)},m);await shot('m-'+m)}
 console.log(`${name}: ${last} | 오류 ${err.length} | 배치 ${lay.size}`,err.slice(0,4),[...lay].slice(0,12));await c.close();return err.length}
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch();
 const n=await Promise.all([run(b,'small',{width:360,height:740},'a'),run(b,'tablet',{width:1180,height:820},'b'),run(b,'land',{width:780,height:360},'c')]);
 await b.close();srv.close();process.exit(n.some(x=>x)?1:0)})();
