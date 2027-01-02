/* 화면: 그리기, 누르기, 저장, 소리 */
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const cfg=Object.assign({sfx:1,vol:.7,vib:1,spd:1,bg:1,afs:1,dk:'basic',df:0},LS.get('nd-cfg',{})),saveCfg=()=>LS.set('nd-cfg',cfg);
let REC=Object.assign({runs:[],seen:{},win:0,best:0,df:0,day:{}},LS.get('nd2-rec',{}));const saveRec=()=>LS.set('nd2-rec',REC);
/* 아이콘: Lucide (ISC), vendor/LUCIDE-LICENSE */
const IC={
 'menu':'<path d="M4 5h16" /> <path d="M4 12h16" /> <path d="M4 19h16" />',
 'maximize':'<path d="M8 3H5a2 2 0 0 0-2 2v3" /> <path d="M21 8V5a2 2 0 0 0-2-2h-3" /> <path d="M3 16v3a2 2 0 0 0 2 2h3" /> <path d="M16 21h3a2 2 0 0 0 2-2v-3" />',
 'minimize':'<path d="M8 3v3a2 2 0 0 1-2 2H3" /> <path d="M21 8h-3a2 2 0 0 1-2-2V3" /> <path d="M3 16h3a2 2 0 0 1 2 2v3" /> <path d="M16 21v-3a2 2 0 0 1 2-2h3" />',
 'coins':'<path d="M13.744 17.736a6 6 0 1 1-7.48-7.48" /> <path d="M15 6h1v4" /> <path d="m6.134 14.768.866-.5 2 3.464" /> <circle cx="16" cy="8" r="6" />',
 'x':'<path d="M18 6 6 18" /> <path d="m6 6 12 12" />',
 'chevron-left':'<path d="m15 18-6-6 6-6" />',
 'chevron-right':'<path d="m9 18 6-6-6-6" />',
 'arrow-down-up':'<path d="m3 16 4 4 4-4" /> <path d="M7 20V4" /> <path d="m21 8-4-4-4 4" /> <path d="M17 4v16" />',
 'layers':'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /> <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" /> <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />',
 'refresh-cw':'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /> <path d="M21 3v5h-5" /> <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /> <path d="M8 16H3v5" />',
 'hand':'<path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" /> <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" /> <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" /> <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />',
 'lock':'<rect width="18" height="11" x="3" y="11" rx="2" ry="2" /> <path d="M7 11V7a5 5 0 0 1 10 0v4" />',
 'calendar-days':'<path d="M8 2v3" /> <path d="M16 2v3" /> <rect x="3" y="3" width="18" height="18" rx="2" /> <path d="M3 9h18" /> <path d="M8 13h.01" /> <path d="M12 13h.01" /> <path d="M16 13h.01" /> <path d="M8 17h.01" /> <path d="M12 17h.01" /> <path d="M16 17h.01" />',
 'book-open':'<path d="M12 5v16" /> <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />',
 'settings':'<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /> <circle cx="12" cy="12" r="3" />'
};
const ic=(n,z)=>`<svg class="ic" width="${z||20}" height="${z||20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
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
let lpT=0,lpFired=0,sx=0,sy=0;
document.addEventListener('pointerdown',e=>{lpFired=0;clearTimeout(lpT);const t=e.target.closest('[data-tip]');if(!t||!S)return;sx=e.clientX;sy=e.clientY;lpT=setTimeout(()=>{lpFired=1;S.tip=t.dataset.tip;sf('tap');vib(12);R()},430)},{passive:true});
document.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>12)clearTimeout(lpT)},{passive:true});
['pointerup','pointercancel','pointerleave'].forEach(n=>document.addEventListener(n,()=>clearTimeout(lpT),{passive:true}));
document.addEventListener('click',e=>{if(lpFired||dgFired){lpFired=0;dgFired=0;e.preventDefault();e.stopPropagation();return}if(!S)return;
 PF=S.focus;if(!e.target.closest('#bub'))S.focus=null;
 const t=e.target.closest('[data-a]');if(t&&!t.disabled&&A[t.dataset.a]){A[t.dataset.a](t.dataset.i);return}
 const tp=e.target.closest('[data-tip]');if(tp){S.tip=tp.dataset.tip;sf('tap');R();return}
 if(PF&&!S.focus)R()},true);
let DG=null,dgFired=0;const DSEL='#hand>.card,#phand>.card,.jka .slots>.rg';
document.addEventListener('pointerdown',e=>{DG=null;dgFired=0;if(!S||S.lock||e.button>0)return;const el=e.target.closest(DSEL);if(!el||false)return;DG={el,box:el.parentElement,x:e.clientX,y:e.clientY,on:0,id:e.pointerId}},{passive:true});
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
