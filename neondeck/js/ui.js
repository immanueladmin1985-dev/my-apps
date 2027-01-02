/* 화면 그리기와 누르기 */
'use strict';
let LH=new Set(),LM=null,PF=null;
/* 그림이 있는 단골과 주인. 새 그림을 넣으면 여기에 아이디를 더합니다 */
const ART=new Set('skewer taxi tailor dumpling rider watch violin fruit neon cat boxer cookie'.split(' ')),BART=new Set('umbrella ice pawn landlord twins chair'.split(' '));
const fm=n=>{n=Math.floor(n);return Math.abs(n)<1e9?n.toLocaleString('ko-KR'):n<1e12?r2(n/1e8).toLocaleString('ko-KR')+'억':n<1e16?r2(n/1e12).toLocaleString('ko-KR')+'조':n.toExponential(2).replace('e+','e')};
const fx=n=>n>=1e7?fm(n):String(+(+n).toFixed(n>=100?0:n>=10?1:2));
function seen(id,l){if((REC.seen[id]||0)<l){REC.seen[id]=l;saveRec()}}
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;$('#toasts').appendChild(t);setTimeout(()=>t.remove(),2700)}
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function endRun(w){
 const e={id:S.rid,t:Date.now(),w:w||S.endless?1:0,a:S.ante,b:S.st.best,j:S.jk.map(j=>j.id),dk:S.dk,df:S.df,day:S.daily,el:S.endless};
 const k=REC.runs.findIndex(r=>r.id===S.rid);if(k>=0)REC.runs[k]=e;else REC.runs.unshift(e);REC.runs=REC.runs.slice(0,60);
 REC.best=Math.max(REC.best,S.ante);if(w&&k<0){REC.win++;if(!S.daily)REC.df=Math.max(REC.df,Math.min(DF.length-1,S.df+1))}
 if(S.daily){const o=REC.day[S.daily]||{a:0,b:0};REC.day={[S.daily]:{a:Math.max(o.a,w?NIGHTS+1:S.ante),b:Math.max(o.b,S.st.best)}}}
 saveRec();if(!w)LS.del('nd2-save')}

/* ---------- 점수 연출 ---------- */
function floatAt(tg,k,v){const el=document.querySelector(`#stage [data-tg="${tg}"]`)||document.querySelector(`[data-tg="${tg}"]`);if(!el)return;
 floatEl(el,k==='c'?'+'+fm(v):k==='m'?'+'+fx(v)+' 배수':k==='x'?'×'+fx(v):'+'+v+'냥',k==='c'?'c':k==='$'?'g':'m',1)}
function floatEl(el,txt,cls,up){const r=el.getBoundingClientRect(),f=document.createElement('div');f.className='fl '+cls+(up?'':' dn');f.textContent=txt;f.style.left=Math.max(34,Math.min(innerWidth-34,r.left+r.width/2))+'px';f.style.top=(up?r.top-4:r.bottom-8)+'px';$('#fx').appendChild(f);setTimeout(()=>f.remove(),850);el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
const heat=v=>{const t=tgt();return v>=t*2?3:v>=t?2:v>=t*.35?1:0};
function runFx(x,done){
 const sp=[1,1.8,3.2][cfg.spd]||1;let dl=Math.max(40,175/sp);if(x.log.length>24)dl=Math.max(28,Math.min(dl,4200/sp/x.log.length));let i=0,kc=0;const pc=$('#pc'),pm=$('#pm');
 const step=()=>{
  if(i>=x.log.length){const pg=$('#pg');if(pg){pg.textContent=x.zero?'0점 · '+x.zr:'+'+fm(x.gain);pg.classList.remove('pop');void pg.offsetWidth;pg.classList.add('pop')}
   sf('score');if(x.gain>=tgt()-S.score&&x.gain>0){vib(25);const a=$('#app');a.classList.remove('shake');void a.offsetWidth;a.classList.add('shake');setTimeout(()=>a.classList.remove('shake'),450)}setTimeout(done,Math.max(320,720/sp));return}
  const[k,v,tg,ch,mu]=x.log[i++];if(pc)pc.textContent=fm(ch);if(pm)pm.textContent=fx(mu);
  const cm=$('#cm');if(cm)cm.dataset.h=heat(ch*mu);
  const box=k==='c'?pc:k==='$'?null:pm;if(box){box.classList.remove('bump');void box.offsetWidth;box.classList.add('bump')}
  floatAt(tg,k,v);if(k==='c')sf('chip',kc++);else if(k==='m')sf('mult',kc++);else if(k==='x')sf('xmult');else sf('coin');setTimeout(step,dl)};
 setTimeout(step,Math.max(140,320/sp))}
function animScore(){const from=shown,to=S.score,t0=performance.now(),T=tgt();(function f(t){const k=Math.max(0,Math.min(1,(t-t0)/550));shown=Math.round(from+(to-from)*(1-Math.pow(1-k,3)));const e=$('#sc'),b=$('#bar');if(e)e.textContent=fm(shown);if(b)b.style.width=Math.min(100,shown/T*100)+'%';if(k<1)requestAnimationFrame(f);else shown=to})(t0)}

/* ---------- 카드 ---------- */
const VS='\uFE0E',suy=s=>SU[s][0]+VS;
function cardH(c,o){o=o||{};const s=!ns(c),f=c.v>10&&c.v<14,h=s?'<span class="stn">조약돌</span>':`<span class="cr">${rk(c.v)}<i>${suy(c.s)}</i></span><span class="pip${f?' fc':''}">${f?rk(c.v):suy(c.s)}</span>`;
 return`<button class="card${RED[c.s]?' r':''}${c.e?' e-'+c.e:''}${c.ed?' ed ed-'+c.ed:''}${o.sel?' sel':''}${o.sc?' sc':''}${o.db?' db':''}${o.out?' out':''}${o.inn?' in':''}"${o.dl!=null?` style="animation-delay:${o.dl.toFixed(2)}s"`:''}${o.a?` data-a="${o.a}" data-i="${o.i||c.id}"`:''} data-tip="c:${c.id}" data-tg="c:${c.id}" aria-label="${cname(c)}">${h}${c.e&&!s?`<em class="el">${EN[c.e][2]}</em>`:''}${c.sl?`<i class="seal s-${c.sl}"></i>`:''}</button>`}
function rgH(j,o){o=o||{};const d=JD[j.id],g=GR[d.g];
 return`<button class="rg r-${d.r}${j.ed?' ed ed-'+j.ed:''}${o.on?' on':''}${j.off?' off':''}" style="--g:${g.c}"${o.a?` data-a="${o.a}" data-i="${o.i}"`:''}${o.tg!=null?` data-tg="j:${o.tg}"`:''} aria-label="${d.n}">${ART.has(j.id)?`<img src="img/reg/${j.id}.webp" alt="" draggable="false">`:`<span class="noart">${g.n}</span>`}<span class="rn">${d.n}</span></button>`}
function itH(id,o){o=o||{};const d=CD(id);return`<button class="rg it${o.on?' on':''}" style="--g:${KC[d.k]}"${o.a?` data-a="${o.a}" data-i="${o.i}"`:''} aria-label="${d.n}"><span class="noart">${KN[d.k].split(' ').pop()}</span><span class="rn">${d.n}</span></button>`}
const pkH=p=>`<div class="rg it bag" style="--g:${PKD[p.t][3]}"><span class="noart">${pinfo(p).n}개 중<br>${pinfo(p).k}개</span><span class="rn">${PZ[p.z][0]}${PKD[p.t][0].replace(' 보따리','')}</span></div>`;
const voH=id=>`<div class="rg it" style="--g:#d8cba8"><span class="noart">설비</span><span class="rn">${VO[id][0]}</span></div>`;
const edL=e=>e?`<br><b>${ED[e][0]}</b> ${ED[e][1]}`:'',cname=c=>ns(c)?suy(c.s)+' '+rk(c.v):'조약돌 카드';
const findCard=id=>S.full.find(c=>c.id===id)||(S.stage||[]).find(c=>c.id===id)||(S.pack&&S.pack.t==='card'?S.pack.opts.find(c=>c.id===id):null);
const jsub=id=>`${RN[JD[id].r]} 단골 · ${GR[JD[id].g].n} 무리`;
const jpair=id=>{const p=PAIRS.filter(p=>p[0]===id||p[1]===id);return p.length?p.map(p=>`<br><span class="pr">짝꿍 ${JD[p[0]===id?p[1]:p[0]].n}: ${et(p[3],p[4])}</span>`).join(''):''};
const B=(a,i,t,c,x)=>`<button class="btn sm ${c||''}" data-a="${a}" data-i="${i}"${x?' disabled':''}>${t}</button>`;
function detail(k){if(!k||!S)return null;const p=k.indexOf(':'),t=p<0?k:k.slice(0,p),v=p<0?'':k.slice(p+1);
 if(t==='j'){const j=S.jk[+v];if(!j)return null;
  return{art:rgH(j),n:JD[j.id].n,s:jsub(j.id),d:jdesc(j)+edL(j.ed)+jpair(j.id)+(j.off?'<br><b class="warn">지금은 효과가 없어요</b>':''),
   act:`<button class="btn sm sq" data-a="mvj" data-i="${v}:-1"${+v===0||S.lock?' disabled':''} aria-label="왼쪽으로">${ic('chevron-left')}</button><button class="btn sm sq" data-a="mvj" data-i="${v}:1"${+v===S.jk.length-1||S.lock?' disabled':''} aria-label="오른쪽으로">${ic('chevron-right')}</button>${B('sellj',v,`보내기 +${sv(j)}냥`,'',S.lock)}`}}
 if(t==='jd'){if(!JD[v])return null;return{art:rgH({id:v}),n:JD[v].n,s:`${jsub(v)} · ${JD[v].c}냥`,d:jdesc({id:v})+jpair(v)}}
 if(t==='g'){const g=GR[v],n=gcount()[v]||0;return{n:g.n+' 무리',s:`지금 ${n}명`,d:`<b class="${n>=2&&n<4?'hit':''}">2명</b> ${g.t[0]}<br><b class="${n>=4?'hit':''}">4명</b> ${g.t[1]}`}}
 if(t==='pp'){const q=PAIRS[+v];return{n:q[2],s:`${JD[q[0]].n}, ${JD[q[1]].n}`,d:et(q[3],q[4])}}
 if(t==='cn'){const c=S.cn[+v];if(!c)return null;const d=CD(c.id),[ok,msg]=canUseSlot(+v);return{art:itH(c.id),n:d.n,s:KN[d.k],d:cdesc(c.id)+(ok?'':`<br><span class="warn">${msg}</span>`),act:B('sellc',v,'팔기 +1냥','',S.lock)+B('usec',v,'쓰기','go',!ok||S.lock)}}
 if(t==='si'){const it=S.shop&&S.shop.cards[+v];if(!it)return null;const pr=price(it),w=pr?`사기 ${pr}냥`:'받기';
  if(it.k==='j')return{art:rgH(it),n:JD[it.id].n,s:jsub(it.id),d:jdesc(it)+edL(it.ed)+jpair(it.id),act:B('buy',v,w,'go')};
  const[ok]=canUse(it.id),d=CD(it.id);return{art:itH(it.id),n:d.n,s:KN[d.k],d:cdesc(it.id),act:(ok?B('buyuse',v,'바로 쓰기'):'')+B('buy',v,w,'go')}}
 if(t==='sp'){const q=S.shop&&S.shop.packs[+v];if(!q)return null;const P=pinfo(q),pr=ppack(q);return{art:pkH(q),n:P.name,s:'보따리',d:P.d,act:B('buyp',v,pr?`열기 ${pr}냥`:'무료로 열기','go')}}
 if(t==='sv'){const id=S.shop&&S.shop.v;if(!id)return null;return{art:voH(id),n:VO[id][0],s:'설비 · 끝날 때까지 유지돼요',d:VO[id][1],act:B('buyv','v',`들이기 ${pvo()}냥`,'go')}}
 if(t==='c'){const c=findCard(v);if(!c)return null;const L=[`기본 +${ns(c)?cv(c):50} 칩`];if(c.e)L.push(`<b>${EN[c.e][0]}</b> ${EN[c.e][1]}`);if(c.ed)L.push(`<b>${ED[c.ed][0]}</b> ${ED[c.ed][1]}`);if(c.sl)L.push(`<b>${SL[c.sl][0]}</b> ${SL[c.sl][1]}`);if(dbf(c))L.push('<b class="warn">구역 주인 때문에 무효예요</b>');return{art:cardH(c),n:cname(c),s:c.e||c.ed||c.sl?'특수 카드':'보통 카드',d:L.join('<br>')}}
 if(t==='gold')return{n:`${S.money}냥`,s:`다음 이자 +${interest()}냥`,d:`이기면 기본 보상과 남은 내기 1번당 1냥, 가진 돈 5냥당 이자 1냥(최대 ${S.vo.safe?10:5}냥)을 받아요.`};
 if(t==='foe')return{n:isBoss()?BOSS[S.bossId].n:STG[S.bi].n,s:`목표 ${fm(tgt())}점`,d:isBoss()?(bossOn()||S.ph!=='play'?BOSS[S.bossId].d:'능력이 통하지 않아요'):route().n+': '+route().d};
 return null}

/* ---------- 화면 ---------- */
const placeH=()=>`<b>${S.ante}</b>${S.endless?'':'/'+NIGHTS}번째 밤`;
const topH=()=>`<header class="top"><span class="night">${placeH()}</span><span class="sp">${S.daily?'오늘의 판':''}</span><button class="gold" data-tip="gold" id="gold">${ic('coins',18)}<b>${S.money}</b>냥</button><button class="ib" data-a="menu" aria-label="메뉴">${ic('menu',22)}</button></header>`;
function jkH(m){const n=Math.max(jslots(),S.jk.length);let s='';S.jk.forEach((j,i)=>{s+=rgH(j,{i:'j:'+i,a:m==='shop'?'ss':'fo',on:(m==='shop'?S.ssel:S.focus)==='j:'+i,tg:i})});for(let k=S.jk.length;k<n;k++)s+='<div class="slot"></div>';return`<section class="jka"><div class="slots" data-n="${n}">${s}</div></section>`}
function synH(){const m=gcount();let s=Object.keys(GR).filter(g=>m[g]).sort((a,b)=>m[b]-m[a]).map(g=>`<button class="syn${m[g]>=2?' hit':''}" style="--g:${GR[g].c}" data-a="tip" data-i="g:${g}" data-tg="g:${g}">${GR[g].n}<b>${m[g]}/${m[g]>=2?4:2}</b></button>`).join('');PAIRS.forEach((p,i)=>{if(pairsOn().includes(p))s+=`<button class="syn hit pp" data-a="tip" data-i="pp:${i}">${p[2]}</button>`});return`<div class="syns">${s||'<span class="none">같은 무리 단골을 모으면 인연이 생겨요</span>'}</div>`}
function cnH(m){const n=Math.max(cslots(),S.cn.length);let s='';S.cn.forEach((c,i)=>{const d=CD(c.id);s+=`<button class="tk${(m==='shop'?S.ssel:S.focus)==='cn:'+i?' on':''}" style="--g:${KC[d.k]}" data-a="${m==='shop'?'ss':'fo'}" data-i="cn:${i}">${d.n}</button>`});for(let k=S.cn.length;k<n;k++)s+='<span class="tk no">빈 칸</span>';return`<div class="cna">${s}</div>`}
const faceH=(id,c)=>BART.has(id)?`<img class="${c}" src="img/boss/${id}.webp" alt="" draggable="false">`:'';
function playH(){
 const pv=S.sel.size&&!S.lock?calc(selArr(),false):null,hit=new Set(pv?pv.sc.map(c=>c.id):[]),b=isBoss(),T=tgt(),r=S.lock?S.last:pv,no=S.lock||!S.sel.size;let k=0;
 return`<div class="play${b?' boss':''}"><div class="side">
<button class="foe" data-tip="foe" data-tg="foe">${b?faceH(S.bossId,'fface'):''}<span class="ft"><b>${b?BOSS[S.bossId].n:STG[S.bi].n}</b><small>${b?(bossOn()?BOSS[S.bossId].d:'능력이 통하지 않아요'):S.route&&S.route!=='main'?route().n:'목표 점수를 넘기세요'}</small></span><span class="goal"><small>목표</small><b>${fm(T)}</b></span></button>
<div class="score"><b id="sc">${fm(shown)}</b><div class="bar"><i id="bar" style="width:${Math.min(100,shown/T*100)}%"></i></div></div>
<div class="calc"><div class="hn">${r?`${hk(r.name)}<small>레벨 ${r.L}</small>`:'<span class="none">카드를 5장까지 고르세요</span>'}</div><div class="cm" id="cm" data-h="${r?heat(S.lock?r.b0[0]*r.b0[1]:r.chips*r.mult):0}"><span class="c" id="pc">${r?fm(S.lock?r.b0[0]:r.chips):0}</span><i>×</i><span class="m" id="pm">${r?fx(S.lock?r.b0[1]:r.mult):0}</span></div><div class="pg" id="pg">${!r||S.lock?'':r.zero?'0점 · '+r.zr:'+'+fm(r.gain)+(r.rnd?' 이상':'')}</div></div></div>
${jkH('play')}<div class="mid">${synH()}${cnH('play')}</div>
<section class="tb"><div class="hand" id="hand">${S.hand.map(c=>{const nw=!LH.has(c.id);return cardH(c,{a:'card',sel:S.sel.has(c.id),sc:hit.has(c.id),db:dbf(c),inn:nw,dl:nw?(k++)*.04:null})}).join('')}</div>${S.stage?`<div class="stage" id="stage">${S.stage.map(c=>cardH(c,{sc:S.last.scAll.includes(c),db:dbf(c)})).join('')}</div>`:''}</section>
<section class="ct"><button class="btn" data-a="disc"${no||S.disc<=0?' disabled':''}>바꾸기 <b>${S.disc}</b></button><button class="btn sort" data-a="sort">${ic('arrow-down-up',18)}${S.sort==='rank'?'숫자':S.sort==='suit'?'문양':'정렬'}</button><button class="btn go" data-a="play"${no?' disabled':''}>내기 <b>${S.hands}</b></button></section></div>`}
function roadH(){const b=isBoss(),bd=BOSS[S.bossId];
 const steps=[0,1,2].map(i=>`<li class="${i===S.bi?'cur':i<S.bi?'done':''}">${i===2?bd.n:STG[i].n}</li>`).join('');
 const face=`<div class="bossc${b?' now':''}">${faceH(S.bossId,'bface')}<div><small>${b?'이번 상대':'이번 밤의 구역 주인'}</small><b>${bd.n}</b><p>${bd.d}</p>${b?`<div class="wg"><span>목표 <b>${fm(goal(2))}</b></span><span>보상 <b>${bd.fin?8:5}냥</b></span></div>`:''}</div></div>`;
 const ways=b?'':`<h2>어느 길로 갈까요?</h2><div class="ways">${S.ways[S.bi].map(r=>{const w=ROUTE[r];return`<button class="way" data-a="way" data-i="${r}"><b>${w.n}</b><p>${w.d}</p>${r==='busy'?`<p class="cp">${CP[S.cps[S.bi].id].n}: ${cpD(S.cps[S.bi])}</p>`:''}<div class="wg"><span>목표 <b>${fm(goal(S.bi,r))}</b></span><span>보상 <b>${r==='side'?'없음':STG[S.bi].r+(w.g||0)+'냥'}</b></span></div></button>`}).join('')}</div>`;
 return`<div class="road"><ol class="steps">${steps}</ol>${b?face+`<button class="btn go big" data-a="way" data-i="main">판 시작</button>`:ways+face}</div>`}
function eventH(){const E=EVT[S.evt];return`<div class="road evt"><small>샛길에서 만난 일</small><h2>${E.n}</h2><p class="et">${E.t}</p><div class="ways">${E.c.map((c,i)=>{const ok=!c[3]||c[3]();return`<button class="way" data-a="ans" data-i="${i}"${ok?'':' disabled'}><b>${c[0]}</b><p>${c[1]}</p>${ok?'':`<p class="warn">${c[4]}</p>`}</button>`}).join('')}</div></div>`}
const selBox=(d,hint)=>`<section class="dt">${d?`<div class="dx"><b>${d.n}</b><small>${d.s||''}</small><p>${d.d}</p></div><div class="da">${d.act||''}</div>`:`<p class="none">${hint}</p>`}</section>`;
function shopH(){const sh=S.shop,si=(k,h,p,free)=>`<div class="si${S.ssel===k?' on':''}" data-a="ss" data-i="${k}">${h}<span class="price">${p?p+'냥':free||'무료'}</span></div>`,gone='<div class="si"><div class="rg gone">팔림</div><span class="price">&nbsp;</span></div>';
 const n2=sh.packs.length+1;
 return`<div class="shop">${jkH('shop')}<div class="mid">${synH()}${cnH('shop')}</div>
<section class="ita"><div class="shelf" data-n="${sh.cards.length}">${sh.cards.map((it,i)=>it?si('si:'+i,it.k==='j'?rgH(it):itH(it.id),price(it)):gone).join('')}</div><div class="shelf" data-n="${n2}">${sh.packs.map((p,i)=>p?si('sp:'+i,pkH(p),ppack(p)):gone).join('')}${sh.v?si('sv:v',voH(sh.v),pvo()):gone}</div></section>
${selBox(detail(S.ssel),`물건을 눌러 보세요. 다음 이자는 +${interest()}냥이에요.`)}
<section class="ct"><button class="btn" data-a="rr"${S.money<rc()?' disabled':''}>${ic('refresh-cw',18)}${rc()?`새로고침 ${rc()}냥`:'무료 새로고침'}</button><button class="btn${S.ssel?'':' go'}" data-a="leave">다음 골목</button></section></div>`}
function packH(){const P=S.pack,o=P.opts[S.psel];let d=null,ok=false,msg='',verb={food:'먹기',sign:'켜기',guest:'들이기',card:'덱에 넣기',back:'쓰기'}[P.t];
 if(S.pcs>=0&&S.cn[S.pcs]){const c=S.cn[S.pcs],q=CD(c.id);[ok,msg]=canUseSlot(S.pcs);d={n:q.n,s:'가진 '+KN[q.k],d:cdesc(c.id)}}
 else if(o!=null){if(P.t==='guest'){d={n:JD[o.id].n,s:jsub(o.id),d:jdesc(o)+edL(o.ed)+jpair(o.id)};ok=jroom()||o.ed==='neg';msg='단골 자리가 가득 찼어요'}
  else if(P.t==='card'){const L=[];if(o.e)L.push(EN[o.e][0]+' '+EN[o.e][1]);if(o.ed)L.push(ED[o.ed][0]+' '+ED[o.ed][1]);if(o.sl)L.push(SL[o.sl][0]+' '+SL[o.sl][1]);d={n:cname(o),s:'',d:L.join('<br>')||'보통 카드예요'};ok=true}
  else{const q=CD(o);d={n:q.n,s:KN[q.k],d:cdesc(o)};[ok,msg]=canUse(o)}}
 if(d&&!ok)d.d+=`<br><span class="warn">${msg}</span>`;
 return`<div class="ov pko"><div class="pkp"><div class="pkh"><div><h2>${P.name}</h2><small>${P.left}개 고를 수 있어요</small></div>${S.cn.length?`<div class="cna">${S.cn.map((c,i)=>`<button class="tk${S.pcs===i?' on':''}" style="--g:${KC[CD(c.id).k]}" data-a="pcs" data-i="${i}">${CD(c.id).n}</button>`).join('')}</div>`:''}</div>
${P.hand?`<div class="hand" id="phand">${P.hand.map(c=>cardH(c,{a:'pc',sel:S.sel.has(c.id)})).join('')}</div>`:''}
<div class="popts" id="popts">${P.opts.map((x,i)=>`<div class="si${i===S.psel&&S.pcs<0?' on':''}" data-a="psel" data-i="${i}">${P.t==='guest'?rgH(x):P.t==='card'?cardH(x):itH(x)}</div>`).join('')}</div>
${selBox(d,P.hand?'하나를 고르고, 위에서 바꿀 카드를 고르세요.':'하나를 골라 보세요.')}
<div class="ct"><button class="btn" data-a="pskip">그만 받기</button>${S.pcs>=0?`<button class="btn go" data-a="usec" data-i="${S.pcs}"${ok?'':' disabled'}>쓰기</button>`:`<button class="btn go" data-a="ppick"${ok?'':' disabled'}>${verb}</button>`}</div></div></div>`}
const sumH=()=>`<div class="sum"><div><b>${S.ante}</b>번째 밤</div><div><b>${S.st.round}</b>판</div><div><b>${fm(S.st.best)}</b>최고 한 방</div></div><div class="jrow">${S.jk.map(j=>rgH(j)).join('')}</div>`;
function modalH(){let c='';
 if(S.ph==='clear'){const r=S.rw;c=`<h2>${isBoss()?'구역 주인을 이겼어요':'이겼어요'}</h2><p>${fm(r.score)}점 / 목표 ${fm(r.goal)}점</p><div class="rw">${r.rows.map(x=>`<div><span>${x[0]}</span><b>+${x[1]}냥</b></div>`).join('')}${S.cpn?`<div><span>${CP[S.cpn.id].n}</span><small>${cpD(S.cpn)}</small></div>`:''}<div class="tot"><span>합계</span><b>+${r.tot}냥</b></div></div><button class="btn go" data-a="toshop">${isBoss()&&S.ante===NIGHTS&&!S.endless?'결과 보기':'가게로'}</button>`}
 else if(S.ph==='over')c=`<h2>오늘은 여기까지</h2><p>${isBoss()?BOSS[S.bossId].n:STG[S.bi].n} · ${fm(S.score)}점 / 목표 ${fm(tgt())}점</p>${sumH()}<div class="mbt"><button class="btn" data-a="title">첫 화면</button><button class="btn go" data-a="again">다시 하기</button></div>`;
 else if(S.ph==='win')c=`<h2>야시장의 새 주인</h2><p>여덟 밤을 모두 이겨 냈어요.</p>${sumH()}<div class="mbt"><button class="btn" data-a="title">첫 화면</button><button class="btn go" data-a="endless">계속하기</button></div>`;
 return c?`<div class="ov"><div class="md">${c}</div></div>`:''}
const okDeck=k=>{const l=DK[k].lock;return !l||(l[0]==='a'?REC.best:REC.win)>=l[1]},lockT=l=>l[0]==='a'?`${l[1]}번째 밤에 도착하면 열려요`:`${l[1]}번 이기면 열려요`;
function titleH(){
 if(S.setup)return`<div class="page"><header class="ph"><button class="ib" data-a="title" aria-label="뒤로">${ic('chevron-left',22)}</button><h1>새 판</h1><span class="ib"></span></header><div class="pb"><h3>시작 덱</h3><div class="dks">${Object.keys(DK).map(k=>{const ok=okDeck(k);return`<button class="way${cfg.dk===k?' on':''}" data-a="dk" data-i="${k}"${ok?'':' disabled'}><b>${ok?'':ic('lock',14)}${DK[k].n}</b><p>${ok?DK[k].d:lockT(DK[k].lock)}</p></button>`}).join('')}</div><h3>난이도</h3><div class="dfs">${DF.map((d,i)=>`<button class="way${cfg.df===i?' on':''}" data-a="df" data-i="${i}"${i<=REC.df?'':' disabled'}>${i<=REC.df?'':ic('lock',14)}<b>${d[0]}</b></button>`).join('')}</div><p class="dfd">${DF.slice(0,cfg.df+1).slice(cfg.df?1:0).map(d=>d[1]).join(', ')}${REC.df<DF.length-1?'. 이기면 다음 난이도가 열려요.':''}</p></div><footer class="ct"><button class="btn go" data-a="run">시작</button></footer></div>`;
 const t=REC.day[today()];
 return`<div class="title"><img class="tbg" src="img/title.webp" alt=""><div class="tl">${NDInstall.banner()}<h1>네온덱</h1></div><div class="tbt">${SAVED?`<button class="btn go" data-a="cont">이어하기 · ${SAVED.ante}번째 밤</button><button class="btn" data-a="setup">새 판</button>`:'<button class="btn go" data-a="setup">새 판</button>'}<button class="btn" data-a="daily">${ic('calendar-days',18)}오늘의 판${t?` · ${t.a>NIGHTS?'완주':t.a+'번째 밤'}`:''}</button><div class="row"><button class="btn" data-a="menu" data-i="coll">${ic('book-open',18)}도감</button><button class="btn" data-a="menu" data-i="set">${ic('settings',18)}설정</button></div>${NDInstall.app()?'':'<button class="txt" data-a="install">홈 화면에 설치하기</button>'}</div></div>`}

/* ---------- 메뉴 ---------- */
const TABS=[['hands','족보'],['deck','덱'],['coll','도감'],['guide','안내'],['rec','기록'],['set','설정']];
const TB={
 hands:()=>`<table>${HN.slice().reverse().map(n=>{const L=lv(n),[c,m]=hb(n,L),sec=SECRET.includes(n)&&!S.hc[n];return`<tr><td><b>${sec?'숨은 족보':hk(n)}</b><small>레벨 ${L} · ${S.hc[n]||0}번</small></td><td class="cx"><span class="c">${c}</span><i>×</i><span class="m">${m}</span></td></tr>`}).join('')}</table>`,
 deck(){const on=S.ph==='play',left=new Set(S.deck.map(c=>c.id)),row=f=>S.full.filter(f).sort((a,b)=>b.v-a.v).map(c=>cardH(c,{a:'tip',i:'c:'+c.id,out:on&&!left.has(c.id)})).join('');return`<p>모두 ${S.full.length}장${on?`, 아직 안 나온 카드 ${S.deck.length}장`:''}</p>${Object.keys(SU).map(t=>`<div class="dk">${row(c=>c.s===t&&ns(c))}</div>`).join('')}<div class="dk">${row(c=>!ns(c))}</div>${Object.keys(S.vo).length?`<h3>설비</h3>${Object.keys(S.vo).map(k=>`<p><b>${VO[k][0]}</b> ${VO[k][1]}</p>`).join('')}`:''}`},
 coll(){const n=JIDS.filter(i=>REC.seen[i]).length;return`<p>만난 단골 ${n} / ${JIDS.length}</p>${Object.keys(GR).map(g=>`<h3 style="color:${GR[g].c}">${GR[g].n} 무리</h3><p>2명: ${GR[g].t[0]}<br>4명: ${GR[g].t[1]}</p><div class="coll">${ROST[g].map(([id])=>REC.seen[id]?rgH({id},{a:'tip',i:'jd:'+id}):`<div class="rg gone">?</div>`).join('')}</div>`).join('')}<h3>짝꿍</h3>${PAIRS.map(p=>REC.seen[p[0]]||REC.seen[p[1]]?`<p><b>${p[2]}</b> ${REC.seen[p[0]]?JD[p[0]].n:'?'}, ${REC.seen[p[1]]?JD[p[1]].n:'?'}: ${et(p[3],p[4])}</p>`:'').join('')}`},
 guide(){const L=o=>Object.values(o).map(x=>`<p><b>${x[0]}</b> ${x[1]}</p>`).join('');return`<h3>하는 법</h3><p>카드를 5장까지 골라 내면 족보에 따라 <b>칩 × 배수</b>만큼 점수를 얻어요. 내기를 다 쓰기 전에 목표 점수를 넘기면 이겨요.</p><p>하룻밤에 골목 두 곳과 구역 주인을 차례로 이겨야 해요. 여덟 밤을 모두 이기면 끝나요.</p><p>카드를 길게 누르면 설명이 나오고, 끌면 순서가 바뀌어요.</p><h3>단골</h3><p>효과는 왼쪽부터 차례로 나와요. 더하는 단골을 왼쪽, 곱하는 단골을 오른쪽에 두면 점수가 커져요.</p><p>같은 무리가 2명, 4명 모이거나 짝꿍이 만나면 인연 효과가 생겨요.</p><h3>갈림길</h3>${Object.values(ROUTE).map(r=>`<p><b>${r.n}</b> ${r.d}</p>`).join('')}<h3>소지품</h3><p><b>야식</b> 카드를 강화하거나 바꿔요.</p><p><b>간판</b> 족보 레벨을 올려요.</p><p><b>뒷골목 물건</b> 강력하지만 대가가 있기도 해요.</p><h3>강화 카드</h3>${L(EN)}<h3>빛</h3>${L(ED)}<h3>도장</h3>${L(SL)}<h3>구역 주인</h3>${Object.values(BOSS).map(b=>`<p><b>${b.n}</b> ${b.d}</p>`).join('')}`},
 rec(){const r=REC.runs;return`<div class="sum"><div><b>${r.length}</b>최근 판</div><div><b>${REC.win}</b>이긴 판</div><div><b>${REC.best}</b>최고 밤</div></div>${r.length?`<table>${r.slice(0,40).map(x=>`<tr><td><b>${x.w?'승리':x.a+'번째 밤'}</b><small>${new Date(x.t).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})} · ${x.day?'오늘의 판':DK[x.dk]?DK[x.dk].n:''} · ${DF[x.df||0][0]}</small></td><td class="cx">${fm(x.b)}</td></tr>`).join('')}</table><button class="txt warn" data-a="rclr">기록과 도감 지우기</button>`:'<p>아직 기록이 없어요.</p>'}`},
 set(){const sw=(k,l)=>`<div class="srow"><span>${l}</span><button class="tg${cfg[k]?' on':''}" data-a="tg" data-i="${k}" role="switch" aria-checked="${!!cfg[k]}" aria-label="${l}"><i></i></button></div>`,bt=(l,a,t,c)=>`<div class="srow"><span>${l}</span><button class="btn sm ${c||''}" data-a="${a}">${t}</button></div>`;
  return`${sw('sfx','효과음')}<div class="srow"><span>소리 크기</span><input id="vol" type="range" min="0" max="100" value="${Math.round(cfg.vol*100)}" aria-label="소리 크기"></div>${sw('vib','진동')}<div class="srow"><span>점수 속도</span><div class="seg">${['보통','빠름','아주 빠름'].map((l,i)=>`<button class="${cfg.spd===i?'on':''}" data-a="spd" data-i="${i}">${l}</button>`).join('')}</div></div>${FS.button()?sw('afs','자동 전체화면')+bt('전체화면','fs',FS.on()?'끄기':'켜기'):''}${NDInstall.app()?'':bt('홈 화면에 설치하기','install','설치')}${S.ph!=='title'?bt('이번 판 그만두기','quit','그만두기','bad'):''}<p>설정과 기록, 하던 판은 이 기기에 저장돼요.</p>`}};
function menuH(){const m=S.menu,T=S.ph==='title'?TABS.slice(2):TABS;return`<div class="page over"><header class="ph"><span class="ib"></span><h1>${TABS.find(t=>t[0]===m)[1]}</h1><button class="ib" data-a="close" aria-label="닫기">${ic('x',22)}</button></header><nav class="tabs">${T.map(([k,n])=>`<button class="${k===m?'on':''}" data-a="mt" data-i="${k}">${n}</button>`).join('')}</nav><div class="pb" data-tab="${m}">${TB[m]()}</div></div>`}
function tipH(){const d=detail(S.tip);if(!d){S.tip=null;return''}return`<div class="ov tipov" data-a="tx"><div class="md tp" data-a="nop">${d.art?`<div class="tart">${d.art}</div>`:''}<h2>${d.n}</h2><small>${d.s||''}</small><p class="td">${d.d}</p>${d.act?`<div class="da">${d.act}</div>`:''}<button class="btn" data-a="tx">닫기</button></div></div>`}
function R(){if(!S)return;
 const scr=S.ph==='road'?roadH():S.ph==='event'?eventH():S.shop&&['shop','win'].includes(S.ph)?shopH():playH();
 const h=(S.ph==='title'?titleH():topH()+`<main class="scr">${scr}</main>`)+modalH()+(S.pack?packH():'')+(S.menu?menuH():'')+(S.tip?tipH():'');
 const pb=$('.page.over .pb'),tab=pb&&pb.dataset.tab;
 document.body.classList.toggle('alley',['road','event'].includes(S.ph));const t=document.createElement('div');t.innerHTML=h;morph($('#app'),t);fitAll();bubR();moneyFx();
 if(S.menu&&tab!==S.menu){const p=$('.page.over .pb');if(p)p.scrollTop=0}
 LH=S.ph==='play'?new Set(S.hand.map(c=>c.id)):new Set();save()}
function bubR(){const b=$('#bub'),k=S.ph==='play'&&!S.stage&&!S.tip&&!S.menu&&!S.pack&&S.focus,d=k?detail(k):null;if(!d){if(b.firstChild)b.innerHTML='';return}
 const an=document.querySelector(k.startsWith('j:')?`.jka [data-tg="${k}"]`:`.cna [data-i="${k}"]`);if(!an){b.innerHTML='';return}
 const t=document.createElement('div');t.innerHTML=`<div class="bub"><b>${d.n}</b><small>${d.s||''}</small><p>${d.d}</p>${d.act?`<div class="da">${d.act}</div>`:''}</div>`;morph(b,t);
 const e=b.firstChild,r=an.getBoundingClientRect();e.style.left=Math.max(8,Math.min(innerWidth-e.offsetWidth-8,r.left+r.width/2-e.offsetWidth/2))+'px';e.style.top=Math.max(8,Math.min(innerHeight-e.offsetHeight-8,r.bottom+8))+'px'}
function moneyFx(){if(S.ph==='title'){LM=null;return}if(LM!=null&&S.money!==LM){const g=$('#gold'),d=S.money-LM;if(g)floatEl(g,(d>0?'+':'')+d+'냥',d>0?'g':'m');if(d>0)sf('coin')}LM=S.money}

/* ---------- 카드 크기 맞춤 ---------- */
function fitBox(el,n,o){if(!el||!n)return;const cs=getComputedStyle(el),W=el.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),H=el.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-(o.extra||0),g=o.gap||6,q=(o.q||1.4)+(o.raise||0);let w=0;
 for(let r=1;r<=Math.min(o.rows||1,n);r++){const c=Math.ceil(n/r);w=Math.max(w,Math.min((W-(c-1)*g)/c,(H-(r-1)*g)/r/q,o.max||130))}
 let ov=null;if(o.ovl&&n>1){const wo=Math.min(H/q,o.max||130,W/(1+.56*(n-1)));if(wo>w*1.1){w=wo;ov=Math.min(g,(W-Math.floor(wo))/(n-1)-Math.floor(wo))}}
 el.classList.toggle('ovl',ov!=null);if(ov!=null)el.style.setProperty('--ov',Math.floor(ov)+'px');el.style.setProperty('--cw',Math.max(20,Math.floor(w))+'px')}
const RQ=1.36;
function fitAll(){
 $$('.slots').forEach(el=>fitBox(el,+el.dataset.n,{q:RQ,max:112,gap:6}));
 const h=$('#hand'),s=$('#stage'),p=$('#phand'),o=$('#popts');
 if(h)fitBox(h,h.children.length,{rows:2,raise:.2,max:132,ovl:1});if(s)fitBox(s,s.children.length,{max:124,gap:8});
 $$('.shelf').forEach(el=>fitBox(el,+el.dataset.n,{q:RQ,extra:26,gap:10,max:122}));
 if(p)fitBox(p,p.children.length,{rows:2,raise:.2,max:100,ovl:1});if(o)fitBox(o,o.children.length,{gap:10,max:130,rows:S.pack&&S.pack.hand?1:2})}

/* ---------- 저장 ---------- */
function save(){if(S.ph==='title'||S.lock)return;if(S.ph==='over'){LS.del('nd2-save');return}
 const ids=a=>a.map(c=>c.id);LS.set('nd2-save',Object.assign({},S,{sel:[...S.sel],deck:ids(S.deck),hand:ids(S.hand),last:null,stage:null,tip:null,menu:0,lock:0,pack:S.pack?Object.assign({},S.pack,{hand:S.pack.hand?ids(S.pack.hand):null}):null}))}
function load(){const o=LS.get('nd2-save',null);if(!o||o.v!==2||!o.full||['over','title'].includes(o.ph))return null;const M=new Map(o.full.map(c=>[c.id,c])),g=a=>(a||[]).map(i=>M.get(i)).filter(Boolean);
 o.deck=g(o.deck);o.hand=g(o.hand);o.sel=new Set(o.sel||[]);if(o.pack&&o.pack.hand)o.pack.hand=g(o.pack.hand);o.jk=(o.jk||[]).filter(j=>JD[j.id]);o.cn=(o.cn||[]).filter(c=>CD(c.id));return o}

/* ---------- 누르기 ---------- */
const begin=o=>{newRun(o);SAVED=null;S.ph='road';LM=null;sf('deal');R()};
const guard=f=>SAVED?ndAsk('새로 시작할까요?','하던 판은 사라져요.','새로 시작',f):f();
const A={
 setup(){S.setup=1;if(!okDeck(cfg.dk))cfg.dk='basic';cfg.df=Math.min(cfg.df,REC.df);sf('tap');R()},dk(k){cfg.dk=k;saveCfg();sf('tap');R()},df(i){cfg.df=+i;saveCfg();sf('tap');R()},
 run:()=>guard(()=>begin({dk:cfg.dk,df:cfg.df})),again:()=>begin({dk:S.dk,df:S.df,daily:S.daily,seed:S.daily?S.seed:null}),
 daily:()=>guard(()=>begin({daily:today(),seed:'day'+today()})),
 cont(){if(!SAVED)return;S=SAVED;SAVED=null;S.lock=0;shown=S.score||0;LM=null;sf('deal');R()},
 title(){SAVED=load();newRun();R()},way:r=>choose(r),ans:i=>answer(+i),
 card(id){if(S.lock||S.ph!=='play')return;S.focus=null;if(S.sel.has(id)){S.sel.delete(id);sf('un')}else if(S.sel.size<5){S.sel.add(id);sf('sel',S.sel.size)}else{sf('err');toast('5장까지 고를 수 있어요')}R()},
 pc(id){if(S.sel.has(id)){S.sel.delete(id);sf('un')}else if(S.sel.size<3){S.sel.add(id);sf('sel',S.sel.size)}else sf('err');R()},
 play:()=>play(),disc:()=>discard(),sort(){S.sort=S.sort==='rank'?'suit':'rank';sortH();sf('tap');R()},
 tip(k){S.tip=k;sf('tap');R()},tx(){S.tip=null;R()},nop(){},menu(t){S.menu=t||'hands';sf('tap');R()},mt(t){S.menu=t;sf('tap');R()},close(){S.menu=0;R()},
 ss(k){S.ssel=S.ssel===k?null:k;sf('tap');R()},fo(k){S.focus=PF===k?null:k;sf('tap');R()},
 sellj:i=>sellJ(+i),mvj:v=>mvJ(v),usec:i=>useSlot(+i),sellc:i=>sellC(+i),buy:i=>buyCard(+i,0),buyuse:i=>buyCard(+i,1),buyp:i=>buyPack(+i),buyv:()=>buyV(),
 rr:()=>reroll(),leave(){sf('tap');leaveShop()},toshop:()=>toShop(),psel(i){S.psel=+i;S.pcs=-1;sf('tap');R()},pcs(i){S.pcs=S.pcs===+i?-1:+i;sf('tap');R()},ppick:()=>pickPack(),pskip(){sf('tap');closePack()},
 endless:()=>goEndless(),fs(){FS.toggle()},install(){NDInstall.go()},later(){NDInstall.later();R()},
 tg(k){cfg[k]=cfg[k]?0:1;saveCfg();if(k==='sfx'&&cfg.sfx)sf('tap');R()},spd(v){cfg.spd=+v;saveCfg();sf('tap');R()},
 quit(){if(S.lock)return;ndAsk('이번 판을 그만둘까요?','지금까지 온 밤은 기록에 남아요.','그만두기',()=>{endRun(0);SAVED=null;newRun();R()})},
 rclr(){ndAsk('기록과 도감을 지울까요?','열린 덱과 난이도도 다시 잠겨요. 되돌릴 수 없어요.','지우기',()=>{REC={runs:[],seen:{},win:0,best:0,df:0,day:{}};saveRec();R()})}};
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('input',e=>{if(e.target.id==='vol'){cfg.vol=e.target.value/100;saveCfg();if(MG)MG.gain.value=cfg.vol}});
document.addEventListener('change',e=>{if(e.target.id==='vol')sf('sel',3)});
document.addEventListener('keydown',e=>{if(!S||$('#ndbox'))return;if(e.key==='Escape'){if(S.tip)A.tx();else if(S.menu)A.close()}else if(S.ph==='play'&&!S.tip&&!S.menu&&!S.pack){if(e.key==='Enter'){e.preventDefault();play()}else if(e.key==='Backspace'||e.key==='Delete')discard();else if(/^[1-9]$/.test(e.key)){const c=S.hand[+e.key-1];if(c)A.card(c.id)}}});
let rzT;const onRz=()=>{clearTimeout(rzT);rzT=setTimeout(()=>{fitAll();if(S)bubR()},60)};
window.addEventListener('resize',onRz);window.addEventListener('nd-shell',()=>{if(S&&!S.lock){R();onRz()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S)save()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(onRz);
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
FS.auto=()=>cfg.afs;
SAVED=load();newRun();R();
