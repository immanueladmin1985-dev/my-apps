/* 휴대폰·태블릿 크기에서 게임을 자동으로 진행하며 오류를 찾고 화면을 저장합니다.
   쓰는 법: node neondeck/tools/play.js <화면 저장 폴더> */
const {chromium}=require('playwright'),path=require('path'),http=require('http'),fs=require('fs');
const out=process.argv[2]||'.',root=path.join(__dirname,'..','..');
const T={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',webmanifest:'application/json',webp:'image/webp'};
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';
 fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'Content-Type':T[f.split('.').pop()]||'text/plain'});r.end(d||'')})});
async function run(b,name,vp,touch){
 const c=await b.newContext({viewport:vp,hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
 await c.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
 const p=await c.newPage(),err=[],seen=new Set();p.on('pageerror',e=>err.push(e.message));
 const shot=async n=>{if(!seen.has(n)){seen.add(n);await p.screenshot({path:`${out}/${name}-${n}.png`})}};
 await p.goto(`http://127.0.0.1:${srv.address().port}/neondeck/`);await p.waitForTimeout(400);await shot('title');
 await p.evaluate(()=>{ND.A.spd(2);FS.auto=()=>0;ND.A.run()});
 const end=Date.now()+38000;let last='';
 while(Date.now()<end){
  const s=await p.evaluate(()=>({ph:ND.S.ph,lock:!!ND.S.lock,pack:!!ND.S.pack,ante:ND.S.ante,round:ND.S.st.round}));last=`앤티 ${s.ante}, 라운드 ${s.round}, ${s.ph}`;
  if(s.ph==='over'||s.ph==='win'){await shot(s.ph);break}
  if(s.lock){await p.waitForTimeout(60);continue}
  await p.waitForTimeout(80);await shot(s.pack?'pack':s.ph);
  await p.evaluate(()=>{const S=ND.S,A=ND.A;
   if(S.pack)return A.pskip();
   if(S.ph==='blinds')return A.pick();
   if(S.ph==='clear')return A.toshop();
   if(S.ph==='shop'){if(!S._t){S._t=1;for(let i=0;i<2;i++){const b=document.querySelector('[data-a="ss"][data-i^="b"],[data-a="ss"][data-i^="s"]');if(b)b.click();const g=document.querySelector('[data-a="buy"]:not(:disabled)');if(g)g.click()}return}S._t=0;return A.leave()}
   if(S.ph==='play'){
    /* 다섯 장 조합을 모두 셈해 가장 높은 것을 냅니다 */
    const h=S.hand,n=h.length;let best=null,bv=-1;
    for(let m=1;m<1<<n;m++){const cs=h.filter((_,i)=>m>>i&1);if(cs.length>5)continue;const r=ND.ev(cs);const v=ND.BASEV(r.name)*1000+cs.length;if(v>bv){bv=v;best=cs}}
    S.sel=new Set(best.map(c=>c.id));A.play()}
  });
 }
 await p.evaluate(()=>{if(!ND.S.lock){ND.A.menu('set')}});await p.waitForTimeout(200);await shot('set');
 console.log(`${name}: ${last}, 오류 ${err.length}`,err.slice(0,3));await c.close();return err.length}
(async()=>{await new Promise(r=>srv.listen(0,r));const b=await chromium.launch();
 const n=await Promise.all([run(b,'phone',{width:390,height:844},true),run(b,'small',{width:360,height:740},true),run(b,'tablet',{width:1180,height:820},true)]);
 await b.close();srv.close();process.exit(n.some(x=>x)?1:0)})();
