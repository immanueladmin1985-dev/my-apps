/* 배우기 좋게 또렷하게(놀이 수어에 쓴 방법). node bold.mjs <만들 폴더> 낱말|번호... 손 모양은 적힌 모양으로, 동작은 영상만큼 크게, 중요한 자세는 조금 더 머묾 */
/* 시험: 배우기 좋게 또렷하게. 손 모양은 적힌 모양으로, 동작은 영상만큼 크게, 중요한 자세는 조금 더 머묾 */
import fs from 'node:fs';import * as M from './mocap.mjs';import {build,make,still,calm,apart,headTouch,priorOf,load,ID,WD,WORDS,SWAP,swapped} from './follow.mjs';
const DESC=(()=>{const t=fs.readFileSync(new URL('../../js/shape-desc.js',import.meta.url),'utf8');return Object.fromEntries([...t.matchAll(/"w:([^"]+)": "([^"]*)"/g)].map(m=>[m[1],m[2]]));})();
const {util:u,E}=M,{smooth,clamp,mix}=u,SD=['R','L'],ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const feat=P=>{const k=E.len(E.sub(P[9],P[0]));return[...[5,9,13,17].map(j=>E.len(E.sub(P[j+3],P[j]))/(E.len(E.sub(P[j+1],P[j]))+E.len(E.sub(P[j+2],P[j+1]))+E.len(E.sub(P[j+3],P[j+2])))),E.len(E.sub(P[4],P[5]))/k*.7,E.len(E.sub(P[4],P[8]))/k*.35,E.len(E.sub(P[8],P[12]))/k*.6];};
const VAR={'편손':'1·2·3·4지 붙임 5지','1·5지 맞댐':'동그라미','1지 2지 맞댐':'2지 맞댐 1·3·4지 벌림'};
const fd=(a,b)=>Math.sqrt(a.reduce((t,x,i)=>t+(x-b[i])**2,0));
/* m 에서 q 로 가는 돌림을 t 배(1 보다 클 수 있음) */
const ex=(m,q,t)=>{let d=m.reduce((a,x,i)=>a+x*q[i],0);const s=d<0?-1:1;d=Math.min(1,Math.abs(d));const a=Math.acos(d);if(a<1e-4)return q;const k0=Math.sin((1-t)*a)/Math.sin(a),k1=Math.sin(t*a)/Math.sin(a);const r=m.map((x,i)=>x*k0+q[i]*s*k1),l=Math.hypot(...r);return r.map(x=>x/l);};
/* 느린 자리(중요한 자세)에서 더 머묾. 빠르게 지나가는 곳은 그대로 */
export function dwell(b,o={}){const T=b.T,N=T.R.length,lo=o.lo??.55,v=smooth(T.R.map((_,i)=>{let m=0;for(const s of SD){const a=T[s][Math.max(0,i-1)],c=T[s][Math.min(N-1,i+1)];if(a&&c)m=Math.max(m,Math.hypot(...[0,1,2].map(k=>c.p[k]-a.p[k]))/2+u.qd(M.orientOf(a.n,a.f),M.orientOf(c.n,c.f))*.06);}return m;}),1.5),[m0,m1]=T.marks;
 const rate=smooth(v.map((x,i)=>1-(1-lo)*ss(.035,.008,x)*ss(m0-4,m0,i)*ss(m1+4,m1,i)),2),W=[];let t=0;while(t<N-1){W.push(t);const i=Math.floor(t);t+=rate[i]+(rate[Math.min(N-1,i+1)]-rate[i])*(t-i);}W.push(N-1);
 return warp(b,W);}
/* 시간 바꾸기: W[새 장면] = 원래 장면(소수도 됨) */
export function warp(b,W){const T=b.T,N=T.R.length;
 const L=(a,c,k)=>a.map((x,i)=>x+(c[i]-x)*k),pt=(A,t,f)=>{const i=Math.floor(t),j=Math.min(N-1,i+1),k=t-i,a=A[i],c=A[j];if(!a||!c)return k<.5?a:c;return f(a,c,k);};
 for(const s of SD){const A=T[s],e=T.el[s];T[s]=W.map(t=>pt(A,t,(a,c,k)=>{const q=u.slerp(M.orientOf(a.n,a.f),M.orientOf(c.n,c.f),k);return{...a,p:L(a.p,c.p,k),s:L(a.s,c.s,k),m:a.m+(c.m-a.m)*k,n:u.qr(q,[0,0,1]),f:u.qr(q,[0,1,0])};}));T.el[s]=W.map(t=>pt(e,t,(a,c,k)=>L(a,c,k)));if(T.hd)T.hd[s]=W.map(t=>T.hd[s][Math.round(t)]);if(T.nf)T.nf[s]=W.map(t=>T.nf[s][Math.round(t)]);}
 const h=T.head,bo=T.body,fx=T.fx;T.head=W.map(t=>pt(h,t,(a,c,k)=>L(a,c,k)));T.body=W.map(t=>pt(bo,t,(a,c,k)=>Object.fromEntries(Object.keys(a).map(q=>[q,a[q]+(c[q]-a[q])*k]))));if(T.seg)for(const s in T.seg)T.seg[s]=W.map(t=>T.seg[s][Math.round(t)]);T.fx=W.map(t=>pt(fx,t,(a,c,k)=>{const r={};for(const q of new Set([...Object.keys(a),...Object.keys(c)]))r[q]=(a[q]||0)*(1-k)+(c[q]||0)*k;return r;}));
 const inv=x=>{let j=W.findIndex(t=>t>=x);return j<0?W.length-1:j;};T.marks=T.marks.map(inv);if(b.info.W){const A=b.info.W;b.info.W=W.map(t=>{const i=Math.floor(t),j=Math.min(A.length-1,i+1);return A[i]+(A[j]-A[i])*(t-i);});}else{b.info.W=W;b.info.N0=N;}b.info.N1=W.length;return b;}
/* 치아를 가리키는 수어: 손끝이 입 가까이 있는 동안 입을 벌려 이를 보임 */
export function bare(T){const N=T.R.length,mo=[0,.335,.4];let W=null;
 for(const s of SD){if(!T[s].some(Boolean))continue;const g=T.seg&&T.seg[s],r=T[s].map((x,i)=>{if(!x)return[9];const a=T.head[i],b=T.body[i],m=E.headTransform(mo,{nod:a[0],shake:a[1],tilt:a[2]}).map((v,k)=>v+(k===0?b.x:k===1?b.y:0)),H=E.buildHand(s,x.p,x.n,x.f,x.s);let d=9,q=null;for(const j of [8,12,4]){const e=Math.hypot(H[j][0]-m[0],H[j][1]-m[1],(H[j][2]-m[2])*.5);if(e<d-.03){d=e;q=[0,1,2].map(k=>m[k]-H[j][k]);}}return[d,q];});
  // 처음 가까이 온 때를 찾아, 손 모양이 바뀌기 전까지만
  const f=r.findIndex(x=>x[0]<.34);if(f<0)continue;const w=r.map((x,i)=>(!g||g[i]===g[f])&&i>=0?ss(.55,.3,x[0]):0);let e=f;while(e<N&&w[e]>.1)e++;for(let i=e;i<N;i++)w[i]=0;
  const w2=smooth(w.map(v=>[v]),2.5).map(x=>x[0]),mv=smooth(r.map((x,i)=>x[1]&&w[i]>.5?[...x[1].map((v,k)=>clamp(v,-.16,.16)),1]:[0,0,0,0]),3);
  T[s]=T[s].map((x,i)=>x&&({...x,p:x.p.map((v,k)=>v+(mv[i][3]>.02?mv[i][k]/mv[i][3]*ss(0,.8,mv[i][3]):0))}));if(!W||f<W.f)W={f,w:w2};}
 if(!W)return 0;T.fx=T.fx.map((f,i)=>{const k=W.w[i];if(k<.02)return f;const r={...f};for(const q of ['AA_VI_10_aa','AU_18_LipPuckerer','AU_15_LipCornerDepressor','AU_17_ChinRaiser'])if(r[q])r[q]*=1-k;r.HB_07_MouthSmile=.85*k;r.AU_12_LipCornerPuller=(r.AU_12_LipCornerPuller||0)*(1-k)+.7*k;r.TEETH=k;return r;});return Math.max(...W.w);}
/* 영상에서 엄지와 검지가 벌어진 각(가운데 값). 화면 그림과 세 방향 점 가운데 작은 쪽 */
function thumbOut(b,s,pick,j){const l=[],an=(P,z)=>{const v=(a,e)=>[P[e][0]-P[a][0],P[e][1]-P[a][1],(P[e][2]-P[a][2])*z],p=v(2,4),q=v(5,8);return Math.acos(clamp((p[0]*q[0]+p[1]*q[1]+p[2]*q[2])/Math.max(1e-6,Math.hypot(...p)*Math.hypot(...q)),-1,1));};pick.forEach((x,i)=>{const h=b.V.H[s][b.info.a+i];if(x!==j||!h||i<b.T.marks[0]||i>b.T.marks[1])return;l.push(Math.min(an(h.world,1),an(h.o,1)));});l.sort((a,c)=>a-c);return l.length>5?l[l.length>>1]:0;}
/* 두 손이 거울처럼 움직이는 낱말: 영상에서도 예전 장면에서도 거울일 때만, 두 손의 자리와 방향을 서로의 가운데로 맞춤 */
export function mirror(b,id,keys){const T=b.T,V=b.V,N=T.R.length;if(!T.R.some(Boolean)||!T.L.some(Boolean))return null;const nm=h=>keys.map(k=>k[h]&&k[h]!=='내림'?k[h].모양:0).filter(Boolean).filter((x,i,a)=>!i||x!==a[i-1]).join('>');const ks=h=>[...new Set(nm(h).split('>'))].sort().join();if(ks('오른')!==ks('왼'))return null;
 const pr=priorOf(id,V);if(!pr)return null;const ev=Array.from({length:N},(_,i)=>{const f=clamp(b.info.a+i,0,V.n-1),r=V.H.R[f],l=V.H.L[f];let e=.3;if(r&&l){e=0;for(let j=0;j<21;j++)e+=Math.hypot(r.w[0]+r.o[j][0]+l.w[0]+l.o[j][0],r.w[1]+r.o[j][1]-l.w[1]-l.o[j][1])/21;}
  const A=pr.A[pr.at[f]];let q=.3;if(A.R.up&&A.L.up){q=0;for(let j=0;j<21;j++)q+=Math.hypot(A.R.P[j][0]+A.L.P[j][0],A.R.P[j][1]-A.L.P[j][1],A.R.P[j][2]-A.L.P[j][2])/21;}return[e,q];});
 const [m0,m1]=T.marks,on=ev.filter((_,i)=>i>=m0&&i<=m1),md=k=>{const v=on.map(x=>x[k]).sort((a,c)=>a-c);return v[v.length>>1];},p8=k=>{const v=on.map(x=>x[k]).sort((a,c)=>a-c);return v[Math.floor(v.length*.85)];};
 const r={영상:[+md(0).toFixed(2),+p8(0).toFixed(2)],장면:[+md(1).toFixed(2),+p8(1).toFixed(2)]};if(md(0)>.17||p8(0)>.25||md(1)>.1||p8(1)>.16)return r;
 const mx=v=>[-v[0],v[1],v[2]],Q=x=>M.orientOf(x.n,x.f),ang=[];let dp=0,c=0;for(let i=m0;i<=m1;i++){const a=T.R[i],l=T.L[i];if(!a||!l)continue;ang.push(u.qd(Q(a),M.orientOf(mx(l.n),mx(l.f))));dp+=Math.hypot(a.p[0]+l.p[0],a.p[1]-l.p[1],a.p[2]-l.p[2]);c++;}ang.sort((a,b)=>a-b);const A=ang[ang.length>>1]||0;r.각=Math.round(A*57.3);r.자리=+(dp/Math.max(1,c)).toFixed(2);
 // 두 손의 방향이 많이 다르면 예전 장면과 더 가까운 손을 믿음
 let wR=.5;if(A>.6){let eR=0,eL=0;for(let i=m0;i<=m1;i++){const f=clamp(b.info.a+i,0,V.n-1),k=pr.R[f],h=pr.L[f];if(k&&T.R[i])eR+=u.qd(Q(T.R[i]),k.q);if(h&&T.L[i])eL+=u.qd(Q(T.L[i]),h.q);}wR=eR<eL?1:0;r.믿음=wR?'R':'L';}
 const w=smooth(ev.map((x,i)=>[i<m0-8||i>m1+8?0:1]),3).map(x=>x[0]);
 for(let i=0;i<N;i++){const a=T.R[i],l=T.L[i];if(!a||!l||w[i]<.01)continue;const ml={p:mx(l.p),q:M.orientOf(mx(l.n),mx(l.f))},qa=Q(a),p=a.p.map((v,k)=>v*.5+ml.p[k]*.5),q=u.slerp(ml.q,qa,wR),qr1=u.slerp(qa,q,w[i]),ql1=u.slerp(ml.q,q,w[i]),n1=u.qr(ql1,[0,0,1]),f1=u.qr(ql1,[0,1,0]),ss2=a.s.map((v,k)=>(v+l.s[k])/2);
  T.R[i]={...a,p:a.p.map((v,k)=>v+(p[k]-v)*w[i]),n:u.qr(qr1,[0,0,1]),f:u.qr(qr1,[0,1,0]),s:a.s.map((v,k)=>v+(ss2[k]-v)*w[i])};T.L[i]={...l,p:l.p.map((v,k)=>v+((k?p[k]:-p[k])-v)*w[i]),n:mx(n1),f:mx(f1),s:l.s.map((v,k)=>v+(ss2[k]-v)*w[i])};}
 // 팔꿈치도 같게
 if(T.el)for(let i=0;i<N;i++){const a=T.el.R[i],l=T.el.L[i];if(a&&l&&w[i]>.5){const x=(a[0]-l[0])/2,y=(a[1]+l[1])/2;T.el.R[i]=[x,y,a[2]];T.el.L[i]=[-x,y,l[2]];}}
 r.함=1;return r;}
export async function bold(b,id,o={}){const T=b.T,N=T.R.length,word=b.info.word,keys=swapped(word,(await M.ask('read',{id:'mina',word,keys:WORDS[word]})).keys),pr=SWAP.has(word)?null:priorOf(id,b.V),log={};
 const HP=()=>({R:T.R.map(x=>x&&E.buildHand('R',x.p,x.n,x.f,x.s)),L:T.L.map(x=>x&&E.buildHand('L',x.p,x.n,x.f,x.s))}),H0=HP();
 const PK={};for(const [s,h,dry] of [['R','오른',1],['L','왼',1],['R','오른'],['L','왼']]){const nm=keys.map(k=>k[h]&&k[h]!=='내림'?k[h].모양:null).filter(Boolean).filter((x,i,a)=>!i||x!==a[i-1]);if(!nm.length||!T[s].some(Boolean))continue;const H=nm.map(n=>M.Vc.손모양(n)),FN=H.map(x=>feat(E.buildHand(s,[0,0,0],[0,0,1],[0,1,0],x)));
  // 예전 동작(적힌 차례대로 만든 것)에서 모양이 바뀌는 때를 찾아 영상 시간으로 옮김
  const pull=f=>f.map((x,i)=>i<4&&x<.9?x+(1-x)*.42:x),dp=(C,n,sk=1.2)=>{let A=C[0].map((c,j)=>c+j*sk);const B=[];for(let i=1;i<C.length;i++){const q=[],k=[];for(let j=0;j<n;j++){let m=A[j],e=j;if(j&&A[j-1]+.15<m){m=A[j-1]+.15;e=j-1;}if(j>1&&A[j-2]+sk+.15<m){m=A[j-2]+sk+.15;e=j-2;}q.push(m+C[i][j]);k.push(e);}A=q;B.push(k);}let j=0;A.forEach((v,e)=>{if(v+(n-1-e)*sk<A[j]+(n-1-j)*sk)j=e;});const o=new Array(C.length);for(let i=C.length-1;i>=0;i--){o[i]=j;if(i)j=B[i-1][j];}return o;};
  let pick;const vf=T[s].map(x=>x?feat(E.buildHand(s,[0,0,0],[0,0,1],[0,1,0],x.s)):null);
  if(pr&&nm.length>1){const O=dp(pr.A.map(a=>FN.map(f=>a[s].up?fd(pull(f),feat(a[s].P)):0)),nm.length),ph=T[s].map((_,i)=>O[pr.at[clamp(b.info.a+i,0,b.V.n-1)]]);pick=dp(T[s].map((x,i)=>FN.map((f,j)=>(x?fd(f,vf[i])*.8:0)+Math.min(1.2,Math.abs(j-ph[i])*.5))),nm.length);}
  else pick=nm.length>1?dp(T[s].map((x,i)=>FN.map(f=>x?fd(f,vf[i]):0)),nm.length):new Array(N).fill(0);
  /* 적힌 모양 가운데 화면에 거의 안 나오는 것이 있으면(두 동작을 이은 낱말의 뒤 동작이 앞 모양 그대로 끝나는 일), 모양마다 꼭 보이게 나누되 손이 크게 옮겨 가는 때에 바꿈 */
  if(nm.length>1&&o.force!==0){const hi=i=>T[s][i]&&T[s][i].p[1]>-.45;let a0=T.marks[0],a1=T.marks[1];for(let i=10;i<a0;i++)if(hi(i)&&hi(i+1)&&hi(i+2)){a0=i+2;break;}for(let i=N-8;i>a1;i--)if(hi(i)&&hi(i-1)&&hi(i-2)){a1=i-2;break;}const seen=nm.map(()=>0);pick.forEach((j,i)=>{if(i>=a0-2&&i<=a1)nm.forEach((x,e)=>{if(x===nm[j])seen[e]++;});});
   const least=Math.min(7,Math.floor((a1-a0)*.2));if(Math.min(...seen)<(new Set(nm).size<nm.length?3:least)&&!nm.some(x=>/떨림/.test(x))){const A=Math.min(a0,T.marks[0]-3),n=nm.length,Z=Math.max(a1,T.marks[1]-1),md=Math.max(3,Math.min(8,Math.floor((Z-A)/n*.55)));
    if(Z-A>=md*n){const c=FN.map(f=>{const v=[];for(let i=A;i<=Z;i++)v.push(vf[i]?fd(f,vf[i]):0);const m=v.reduce((x,y)=>x+y,0)/v.length;return v.map(x=>x-m);});
     const sp=[];for(let i=A;i<=Z;i++){const x=T[s][i-2],y=T[s][i+2];sp.push(x&&y?Math.hypot(...x.p.map((v,k)=>v-y.p[k]))+.25*Math.hypot(...x.n.map((v,k)=>v-y.n[k]),...x.f.map((v,k)=>v-y.f[k])):0);}
     const mx=Math.max(...sp,.05),L=Z-A+1,inf=1e9;let D=[c[0].reduce((q,v)=>{q.push((q.at(-1)||0)+v);return q;},[])];const S=c.map(r=>r.reduce((q,v)=>{q.push(q.at(-1)+v);return q;},[0]));const bk=[];
     D=[Array.from({length:L+1},(_,e)=>e>=md?S[0][e]:inf)];for(let j=1;j<n;j++){const d=new Array(L+1).fill(inf),b=new Array(L+1).fill(0);for(let e=md*(j+1);e<=L;e++)for(let t=md*j;t<=e-md;t++){const v=D[j-1][t]-3.5*sp[Math.min(L-1,t)]/mx+S[j][e]-S[j][t];if(v<d[e]){d[e]=v;b[e]=t;}}D.push(d);bk.push(b);}
     let e=L;const cut=[];for(let j=n-1;j>0;j--){e=bk[j-1][e];cut.unshift(A+e);}pick=pick.map((_,i)=>cut.filter(t=>i>=t).length);PK['f'+s]=cut.reduce((t,c)=>t+sp[c-A]/mx,0)/cut.length+.01;log['나눔'+s]=[seen,cut,cut.map(t=>+(sp[t-A]/mx).toFixed(2))];}}}
  /* 두 손이 같은 모양 차례면 함께 바뀌어야 함: 한쪽만 억지로 나눈 때는 다른 쪽을 따름 */
  if(dry){PK[s]={nm:nm.join('>'),pick};continue;}{const O=PK[s==='R'?'L':'R'];if(O&&O.nm===nm.join('>')&&nm.length>1&&(PK.fR||PK.fL)){const q=PK.fR&&!PK.fL?'L':PK.fR&&PK.fL?(PK.fL>PK.fR?'L':'R'):'R';pick=PK[q].pick.slice();}}
  // 설명은 "1·5지 끝을 맞대"로만 적혀 있어도 영상에서 나머지 손가락을 펴고 있으면 편 채로
  {const df=F=>{let t=0,c=0;return j=>{t=0;c=0;pick.forEach((x,i)=>{if(x===j&&vf[i]&&i>=T.marks[0]&&i<=T.marks[1]){t+=fd(F,vf[i]);c++;}});return c?t/c:0;};};let sw=0;const go=(j,n)=>{H[j]=M.Vc.손모양(n);FN[j]=feat(E.buildHand(s,[0,0,0],[0,0,1],[0,1,0],H[j]));nm[j]=n;sw=1;};
   nm.forEach((x,j)=>{const n=VAR[x];if(!n)return;const f=feat(E.buildHand(s,[0,0,0],[0,0,1],[0,1,0],M.Vc.손모양(n)));if(x==='편손'){if(o.thumb===0)return;const th=thumbOut(b,s,pick,j),k=th>=1.4||(o.thumb&&th>=1)?clamp((th-.45)/1.15,0,1):0;(log.엄지=log.엄지||{})[s+j]=+th.toFixed(2);if(k>.25){H[j]=mix(H[j],M.Vc.손모양(n),k);FN[j]=feat(E.buildHand(s,[0,0,0],[0,0,1],[0,1,0],H[j]));log.엄지폄=1;}return;}if(df(f)(j)<df(FN[j])(j)-.25)go(j,n);});
   if(sw)nm.forEach((x,j)=>{if(x==='1·5지'&&df(FN[j])(j)>.9)go(j,'편손벌림');});}
  if(process.env.TIMES&&nm.length>1){const q=dp(T[s].map((x,i)=>FN.map(f=>x?fd(f,vf[i]):0)),nm.length);const tr=z=>z.map((x,i)=>i&&x!==z[i-1]?i:0).filter(Boolean);log['때'+s]=[tr(pick),tr(q)];}
  T.seg=T.seg||{};T.seg[s]=pick;log[s]=pick.map((x,i)=>[nm[x],i]).filter((x,i,a)=>!i||x[0]!==a[i-1][0]).map(x=>x.join('@')).join('>');
  {const by={};pick.forEach((x,i)=>{if(!vf[i]||i<T.marks[0]||i>T.marks[1])return;(by[x]??=[]).push(fd(FN[x],vf[i]));});log['차이'+s]=Object.entries(by).map(([x,l])=>nm[x]+' '+(l.reduce((a,b)=>a+b,0)/l.length).toFixed(2)+'/'+l.length);}
  const S2=smooth(pick.map(j=>H[j]),1.8),wt=o.sw??.88;T[s]=T[s].map((x,i)=>x&&({...x,s:mix(x.s,S2[i],wt)}));}
 /* 손 모양이 바뀌어도 얼굴에 닿던 손끝과 맞닿던 두 손의 자리는 그대로 */
 {const H1=HP(),sh={R:[],L:[]};for(let i=0;i<N;i++){for(const s of SD){const j=(T.hd&&T.hd[s][i])||(T.nf&&T.nf[s][i]&&T.nf[s][i][2])||0;sh[s].push(j&&H1[s][i]?[0,1,2].map(k=>H0[s][i][j][k]-H1[s][i][j][k]):[0,0,0]);}
   const a=H0.R[i],c=H0.L[i];if(a&&c){let bd=.3,q=null;for(const j of [4,8,12,16,20,0,5,9,17])for(const k of [4,8,12,16,20,0,5,9,17]){const d=Math.hypot(...[0,1,2].map(e=>a[j][e]-c[k][e]));if(d<bd){bd=d;q=[j,k];}}if(q){const w=ss(.3,.12,bd),D=[0,1,2].map(e=>((a[q[0]][e]-c[q[1]][e])-(H1.R[i][q[0]][e]-H1.L[i][q[1]][e]))*w/2);sh.R[i]=sh.R[i].map((v,e)=>v+D[e]);sh.L[i]=sh.L[i].map((v,e)=>v-D[e]);}}}
  for(const s of SD){const g=smooth(sh[s],2);T[s]=T[s].map((x,i)=>x&&({...x,p:x.p.map((v,k)=>v+(k===2?clamp(g[i][k],-.02,.1):clamp(g[i][k],-.08,.08)))}));}}
 /* 크기 */
 const [m0,m1]=T.marks,on=i=>i>=m0-2&&i<=m1+2,near=(i)=>{const a=T.R[i],c=T.L[i];return a&&c?ss(.75,.35,Math.hypot(...[0,1].map(e=>a.p[e]-c.p[e]))):0;};
 const P={R:T.R.map(x=>x&&x.p.slice()),L:T.L.map(x=>x&&x.p.slice())},two=T.R.some(Boolean)&&T.L.some(Boolean);
 const ctr=Q=>{const v=Q.filter((x,i)=>x&&on(i));return[0,1,2].map(c=>{const s=v.map(x=>x[c]).sort((a,b)=>a-b);return(s[Math.floor(s.length*.05)]+s[Math.floor(s.length*.95)])/2;});},rg=Q=>{const v=Q.filter((x,i)=>x&&on(i));return Math.hypot(...[0,1].map(c=>{const s=v.map(x=>x[c]).sort((a,b)=>a-b);return s[Math.floor(s.length*.95)]-s[Math.floor(s.length*.05)];}));};
 const HF=HP();const face=s=>smooth(T[s].map((x,i)=>[x&&((T.hd&&T.hd[s][i])||(T.nf&&T.nf[s][i])||x.p[1]>.2||[4,8,12,16,20].some(j=>{const q=HF[s][i][j];return q[1]>.24&&Math.abs(q[0])<.42;}))?1:0]),4).map(x=>x[0]);const fc={R:face('R'),L:face('L')};
 for(const s of SD){if(!T[s].some(Boolean))continue;const c=ctr(P[s]),r=rg(P[s]),g=o.g||clamp(.3/Math.max(.05,r),1.25,1.6);log['g'+s]=+g.toFixed(2);const O=s==='R'?'L':'R';
  // 짧게 되풀이하는 움직임(오르내리기, 두드리기)은 조금 더 크게
  let last=P[s].find(Boolean);const Lo=smooth(P[s].map(x=>x?(last=x):last),7);
  // 다른 손이 가만히 있고 가까이 오면, 닿는 자리를 두고 그 밖으로 크게. 둘 다 움직이며 붙어 있으면 함께 움직인 만큼만
  const Ot=P[O],ro=two&&Ot.some(Boolean)?rg(Ot):9,co=two&&Ot.some(Boolean)?ctr(Ot):null;let C=c;if(two&&ro<r*.45){let bi=-1,bd=.5;P[s].forEach((x,i)=>{if(!x||!Ot[i]||!on(i))return;const d=Math.hypot(...[0,1,2].map(e=>x[e]-Ot[i][e]));if(d<bd){bd=d;bi=i;}});if(bi>=0)C=P[s][bi].map((v,k)=>v*.5+c[k]*.5);}
  T[s]=T[s].map((x,i)=>{if(!x)return x;const d=x.p.map((v,k)=>(v-C[k])*(g-1)*(k===2?.5:1));let k=1-fc[s][i],D=d;const n=two&&ro>=r*.45?near(i):0;if(n>0&&Ot[i]){const go=log['g'+O]||g,e=Ot[i].map((v,k)=>(v-co[k])*(go-1)*(k===2?.5:1));D=d.map((v,k)=>v*(1-n)+(v+e[k])/2*n);k*=1-fc[O][i]*n;}
   const w=ss(m0-10,m0,i)*ss(m1+10,m1,i);const lo=Lo[i],p=x.p.map((v,q)=>v+(D[q]+(v-lo[q])*.4*(q===2?.5:1))*k*w);p[0]=clamp(p[0],-1.05,1.05);if(o.low&&p[1]<-.6&&w>0){const y0=p[1],y1=Math.max(y0,Math.min(-.6,x.p[1])),y2=y1<-.66?-.66-.2*(1-Math.exp(-(-.66-y1)/.2)):y1;p[1]=y0+(y1-y0+(y2-y1)*ss(-1.08,-.9,x.p[1]))*w;if(on(i))log.낮음=Math.max(log.낮음||0,+(p[1]-y0).toFixed(2));}return{...x,p};});
  // 손목의 꺾임도 조금 크게
  const Q=T[s].map(x=>x?M.orientOf(x.n,x.f):null),mv=Q.filter((x,i)=>x&&on(i));if(mv.length>6){let m=mv[0];for(let it=0;it<4;it++)mv.forEach((q,i)=>{m=u.slerp(m,q,1/(i+2));});const gq=(o.gq??1.2)-1;T[s]=T[s].map((x,i)=>{if(!x)return x;const w=ss(m0-10,m0,i)*ss(m1+10,m1,i)*(1-fc[s][i])*gq;if(w<.01)return x;const a=u.qd(m,Q[i]),lim=Math.min(1,.35/Math.max(.01,a*gq)),q=ex(m,Q[i],1+w*lim);return{...x,n:u.qr(q,[0,0,1]),f:u.qr(q,[0,1,0])};});}}
 b.info.log=log;return b;}
if(process.argv[1].endsWith('bold.mjs')){const [,,out,...L]=process.argv;const {FIX,author,WAVE,wave,FACE,mood,snap}=await import('./fixes.mjs');fs.mkdirSync(out,{recursive:true});for(const x of L){const id=ID.get(x)||x;try{const b=await build(id,{});still(b.T);const w=b.info.word;if(b.S.R&&b.S.L)apart(b.T,w);headTouch(b.T,w);calm(b.T,w);const fx=FIX[w];await bold(b,id,fx&&fx.bold||{});if(!(fx&&fx.keys)&&!WAVE[w]?.anti){const mi=mirror(b,id,swapped(w,(await M.ask('read',{id:'mina',word:w,keys:WORDS[w]})).keys));if(mi)b.info.log.거울=mi;}if(fx&&fx.keys)author(b,fx,warp);else dwell(b,fx&&fx.dwell||{});if(fx&&fx.also)fx.also(b);if(/(^|[^가-힣])치아/.test(DESC[w]||''))b.info.log.teeth=+bare(b.T).toFixed(2);if(b.S.R&&b.S.L&&!(fx&&fx.keys))apart(b.T,w);if(!(fx&&fx.keys))calm(b.T,w);if(process.env.SNAP&&!(fx&&fx.keys))b.info.log.닿음=snap(b,DESC[w]);if(WAVE[w])wave(b,WAVE[w],warp);if(FACE[w]){const N=b.T.fx.length,q=t=>Math.max(0,Math.min(1,t));b.T.fx=b.T.fx.map((f,i)=>mood(f,FACE[w],q((i-6)/12)*q((N-6-i)/12)));}const r=await M.ask('follow',{id:'mina',word:w,track:b.T});fs.writeFileSync(out+'/'+id+'.json',M.pack(r.motion));{const W=b.info.W;delete b.info.W;b.info.map=Array.from({length:b.info.N0},(_,i)=>{let j=W.findIndex(t=>t>=i);if(j<0)j=W.length-1;return r.map[j];});b.info.N=b.info.N0;}fs.writeFileSync(out+'/'+id+'.at',JSON.stringify(b.info));console.log(w,JSON.stringify(b.info.log));}catch(e){console.log(x,e.stack.slice(0,300));}}}
