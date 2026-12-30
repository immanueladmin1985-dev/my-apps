/* 영상만 따라가서는 또렷하지 않은 낱말에 손으로 적은 자세. 적은 때는 새 장면 번호(1초에 30장면)입니다.
   tl: [원래 장면, 새 장면] 시간 바꾸기.  keys: 손마다 [때, {p 손목 자리 | tip 손끝 자리(j 는 어느 손끝), n 손바닥이 보는 쪽, f 손끝이 향하는 쪽, sh 손 모양, face 고개를 따라감}].
   {tr:1} 은 그때의 영상 자세를 그대로 씀.  sh: 손 모양만 정할 때.  fx: [시작, 끝, 표정].  head: 고개 움직임 크기 */
import * as M from './mocap.mjs';
const {util:u,E}=M,{clamp,smooth}=u,ss=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const SAD={AU_01_InnerBrowRaiser:1.5,AU_04_BrowLowerer:.8,AU_15_LipCornerDepressor:1.0,AU_17_ChinRaiser:0,AK_09_EyeBlinkLeft:.3,AK_10_EyeBlinkRight:.3};
const un=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};
/* 되풀이: 처음 때, 한 번 오가는 장면 수, 횟수, 닿은 자세, 뗀 자세 */
const rep=(t0,per,n,on,off)=>{const K=[];for(let i=0;i<n;i++){K.push([t0+per*i,on]);if(i<n-1)K.push([t0+per*i+per/2,off]);}return K;};
export function author(b,o,warp){const T=b.T;if(o.tl){const N=T.R.length,P=[[0,0],...o.tl],e=P[P.length-1];P.push([N-1,e[1]+N-1-e[0]]);const M1=P[P.length-1][1],W=[];let k=0;for(let j=0;j<=M1;j++){while(k<P.length-2&&j>P[k+1][1])k++;W.push(P[k][0]+(P[k+1][0]-P[k][0])*(j-P[k][1])/Math.max(1e-6,P[k+1][1]-P[k][1]));}
  /* 빠르기가 갑자기 바뀌지 않게 */
  const S=smooth(W.map((x,i)=>[x-(N-1)*i/M1]),3).map((x,i)=>clamp(x[0]+(N-1)*i/M1,0,N-1));S[0]=0;S[S.length-1]=N-1;warp(b,S);}
 else warp(b,T.R.map((_,i)=>i));
 const N=T.R.length;
 if(o.head!=null){T.head=T.head.map(h=>h.map(x=>x*o.head));}
 const place=(s,q,i)=>{const H=E.buildHand(s,[0,0,0],q.n,q.f,q.s),js=[].concat(q.j??8);let t=q.tip;if(q.on){const y=T[s==='R'?'L':'R'][i],P=E.buildHand(s==='R'?'L':'R',y.p,y.n,y.f,y.s),[k,h=0,sx=0]=q.on;t=[0,1,2].map(c=>P[0][c]+(P[9][c]-P[0][c])*k+y.n[c]*h+(P[5][c]-P[17][c])*sx);}if(q.face){const a=T.head[i],c=T.body[i];t=E.headTransform(t,{nod:a[0],shake:a[1],tilt:a[2]}).map((v,k)=>v+(k===0?c.x:k===1?c.y:0));}const m=[0,1,2].map(k=>js.reduce((z,j)=>z+H[j][k],0)/js.length);return t.map((v,k)=>v-m[k]);};
 for(const s of ['L','R']){const K0=o.keys&&o.keys[s];if(K0){let last={};const K=K0.map(([t,k])=>{if(t<0)t=N-1;const x=T[s][Math.round(t)];if(k.tr)last={p:x.p,n:x.n,f:x.f,s:x.s};else{const q={...last,...k};if(k.p){delete q.tip;delete q.on;}if(k.tip||k.on){delete q.p;q.tip=k.tip||[0,0,0];if(k.tip)delete q.on;}if(k.n)q.n=un(k.n);if(k.f){const n=q.n,f=un(k.f),d=f.reduce((a,v,e)=>a+v*n[e],0);q.f=un(f.map((v,e)=>v-n[e]*d));}if(k.sh)q.s=M.Vc.손모양(k.sh);last=q;}return{t,...last,q:M.orientOf(last.n,last.f)};});
   K.forEach(k=>{if(k.tip)k.P=place(s,k,Math.round(k.t));else k.P=k.p;});
   const D=c=>K.map((k,i)=>{if(!i||i===K.length-1)return 0;const a=(k.P[c]-K[i-1].P[c])/(k.t-K[i-1].t),e=(K[i+1].P[c]-k.P[c])/(K[i+1].t-k.t);return a*e<=0?0:2*a*e/(a+e);}),V=[0,1,2].map(D);
   const F=[];for(let i=Math.ceil(K[0].t);i<=K[K.length-1].t;i++){let k=0;while(k<K.length-2&&i>K[k+1].t)k++;const A=K[k],B=K[k+1],h=B.t-A.t,x=(i-A.t)/h,x2=x*x,x3=x2*x,e=ss(x);F.push([i,{p:[0,1,2].map(c=>A.P[c]*(2*x3-3*x2+1)+V[c][k]*h*(x3-2*x2+x)+B.P[c]*(3*x2-2*x3)+V[c][k+1]*h*(x3-x2)),q:u.slerp(A.q,B.q,e),s:A.s.map((v,c)=>v+(B.s[c]-v)*e)}]);}
   for(const [i,x] of F)T[s][i]={...(T[s][i]||{m:1}),p:x.p,s:x.s,n:u.qr(x.q,[0,0,1]),f:u.qr(x.q,[0,1,0])};
   T.seg=T.seg||{};const g=T.seg[s]||new Array(N).fill(0);let id=100;K.forEach((k,i)=>{if(i&&K0[i][1].sh)id++;const e=i<K.length-1?K[i+1].t:k.t;for(let j=Math.ceil(k.t);j<=e&&!(K0[i][1].tr);j++)g[j]=id;});T.seg[s]=g;}
  const S0=o.sh&&o.sh[s];if(S0){const S=S0.map(([t,n])=>[t,M.Vc.손모양(n)]);T[s]=T[s].map((x,i)=>{if(!x)return x;let k=0;while(k<S.length-1&&i>=S[k+1][0])k++;const A=S[k],B=S[k+1],e=B?ss((i-(B[0]-(o.turn||7)))/(o.turn||7)):0;return{...x,s:A[1].map((v,c)=>v+((B?B[1][c]:v)-v)*e)};});}
  if(K0)T[s]=(()=>{const a=T[s],i0=K0[0][0],i1=K0[K0.length-1][0]<0?N-1:K0[K0.length-1][0],P=a.map(x=>x?x.p:[0,0,0]);return a.map((x,i)=>{if(!x||i<i0-4||i>i1+4||!a[i-1]||!a[i+1])return x;return{...x,p:x.p.map((v,c)=>v*.5+(P[i-1][c]+P[i+1][c])*.25)};});})();}
 if(o.fx)for(const [a,e,v] of o.fx)T.fx=T.fx.map((f,i)=>mood(f,v,ss((i-a)/8)*ss((e-i)/8)));
 return b;}
/* 표정을 k 만큼 바꿔 넣음 */
export function mood(f,v,k){if(k<.01)return f;const r={};for(const q of new Set([...Object.keys(f),...Object.keys(v)])){const lips=/^(AA_|AU_18|AU_12|AU_06|AU_15|AU_17|HB_)/.test(q),talk=/^(AA_|AU_18)/.test(q);r[q]=(f[q]||0)*(1-k*(talk?.95:1))+(v[q]||0)*k;}return r;}
const O=(n,f,x={})=>({n,f,...x});
/* 되풀이 더하기: 자세는 맞는데 두드리거나 흔드는 움직임이 거의 안 보이는 낱말.
   가만히 머무는 구간을 찾아 자세를 고르게 잡고, 그 위에 v(옮김), r([축, 각]), sh([모양, 모양, 섞는 양])를 n번 오감.  sway 는 양쪽으로 흔들기, piv 는 제자리에 둘 손끝, b 는 머무는 자리 옮기기, win 은 구간(0~1) */
export function wave(b,o,warp){const T=b.T,sd=[...(o.s||'R')],per=o.per||(o.sway?13:15),n=o.n||1;let [m0,m1]=T.marks;const P=()=>T[sd[0]].map(x=>x?x.p:[9,9,9]);let a,e;
 const find=()=>{[m0,m1]=T.marks;if(o.win){a=Math.round(m0+(m1-m0)*o.win[0]);e=Math.round(m0+(m1-m0)*o.win[1]);return;}const p=P();let best=[0,0];for(let i=m0-4;i<m1+4;i++){let k=i;while(k<m1+4&&Math.hypot(...p[k+1].map((v,c)=>v-p[i][c]))<.1)k++;if(k-i>best[1]-best[0])best=[i,k];}[a,e]=best;};
 find();const need=Math.round(n*per+10);if(e-a<need){const N=T.R.length,g=need/(e-a),W=[];let t=0;const rate=i=>1/(1+(g-1)*ss((i-a+2)/4)*ss((e+2-i)/4));while(t<N-1){W.push(t);t+=rate(t);}W.push(N-1);const at=x=>{let j=W.findIndex(t=>t>=x);return j<0?W.length-1:j;};const na=at(a),ne=at(e);warp(b,W);a=na;e=ne;}
 const t0=a+Math.max(3,Math.min(8,(e-a-n*per)/2));
 sd.forEach((s,si)=>{const X=T[s];const mid=[];for(let i=a+2;i<=e-2;i++)if(X[i])mid.push(i);const med=c=>{const v=mid.map(c).sort((x,y)=>x-y);return v[v.length>>1];};const c=[0,1,2].map(k=>med(i=>X[i].p[k])+((o.b&&o.b[k])||0));let q0=M.orientOf(X[mid[0]].n,X[mid[0]].f);mid.forEach((i,j)=>{q0=u.slerp(q0,M.orientOf(X[i].n,X[i].f),1/(j+1));});
  const sg=si&&o.anti?-1:1,V=(o.v||[0,0,0]).map((v,k)=>v*sg*(si&&!o.anti&&k===0?-1:1)),S=o.sh&&o.sh.slice(0,2).map(x=>M.Vc.손모양(x)),amt=o.sh?(o.sh[2]??1):1;
  T[s]=X.map((x,i)=>{if(!x||i<a-6||i>e+6)return x;const k=ss((i-a+6)/7)*ss((e+6-i)/7),t=(i-t0)/per,on=t>0&&t<n;let w=on?(o.sway?Math.sin(2*Math.PI*t):(1-Math.cos(2*Math.PI*t))/2):0;if(o.sway&&on)w*=Math.min(1,t*4,(n-t)*4);
   let h=o.free?0:k,p=x.p.map((v,j)=>v+(c[j]-v)*h),q=u.slerp(M.orientOf(x.n,x.f),q0,h),sh=x.s;if(S){const base=S[0],g=S[0].map((v,j)=>v+(S[1][j]-v)*w*amt);sh=x.s.map((v,j)=>v+(g[j]-v)*k);}
   const dir=y=>[u.qr(y,[0,0,1]),u.qr(y,[0,1,0])];let [nn,ff]=dir(q);if(o.r){const an=o.r[1]*w*sg*(si&&!o.anti&&o.r[2]?-1:1),r1=v=>E.rotate?E.rotate(v,o.r[0],an):rot(v,o.r[0],an),n1=r1(nn),f1=r1(ff);if(o.piv){const A=E.buildHand(s,[0,0,0],nn,ff,sh)[o.piv],B=E.buildHand(s,[0,0,0],n1,f1,sh)[o.piv];p=p.map((v,j)=>v+A[j]-B[j]);}nn=n1;ff=f1;}
   p=p.map((v,j)=>v+V[j]*w);return{...x,p,n:nn,f:ff,s:sh};});});
 return b;}
const rot=(v,ax,an)=>{const a=un(ax),c=Math.cos(an),s=Math.sin(an),d=v[0]*a[0]+v[1]*a[1]+v[2]*a[2],x=[a[1]*v[2]-a[2]*v[1],a[2]*v[0]-a[0]*v[2],a[0]*v[1]-a[1]*v[0]];return v.map((z,i)=>z*c+x[i]*s+a[i]*d*(1-c));};
/* 붉은색으로 시작하는 낱말: 1지 옆면으로 입술 밑을 오른쪽으로 스쳐 냄 */
const RED=(x={})=>[[10,{tr:1}],[20,{tip:[.13,.3,.46],j:[7,8],face:1,n:[.02,-.55,-.83],f:[.97,.2,-.05],sh:'1지'}],[24,{}],[38,{tip:[-.13,.3,.44],j:[7,8],face:1}]];
/* 얼굴만 바꿀 낱말 */
const MAD={SX_BrowAngry:1.5,SX_EyeAngry:.9,AU_04_BrowLowerer:1,AU_15_LipCornerDepressor:1.4,AK_09_EyeBlinkLeft:.4,AK_10_EyeBlinkRight:.4},HATE={SX_BrowAngry:1.1,SX_EyeAngry:.6,AU_04_BrowLowerer:.8,AU_15_LipCornerDepressor:1.4,AK_09_EyeBlinkLeft:.3,AK_10_EyeBlinkRight:.3};
export const FACE={섭섭하다:SAD,걱정:SAD,힘들다:SAD,미안합니다:SAD,짜증:MAD,싫다:HATE,아프다:HATE};
export const WAVE={
 레몬:{v:[-.11,-.02,.07]},요일:{sh:['떨림1','떨림2'],n:3,per:12},양파:{v:[0,.055,0],sway:1,n:2},월요일:{r:[[0,0,1],-1],piv:4,n:2,per:18},
 무엇:{v:[.07,0,0],r:[[0,0,1],-.25],sway:1,n:2},파:{sh:['1·2·5지 벌림','1·2·5지 맞댐'],n:2},핀란드:{v:[-.03,-.08,.1]},듣다:{v:[-.1,0,.02],n:2},과자:{v:[-.12,-.02,.06]},
 은행:{v:[0,.12,0]},반지:{v:[-.1,.07,.03],n:2,per:16},농담:{v:[-.08,-.02,.1]},콩:{v:[0,-.06,.03],n:2},자르다:{v:[0,.12,0],sh:['1·2지 붙임','1·2지 벌림'],n:2,per:16},아프다:{v:[.07,0,0],sway:1,n:2},
 은:{sh:['오므린손','편손벌림'],n:2},계란:{sh:['약간구부린손','둥글게쥔손'],n:2},시골:{sh:['편손','꺾은손',.4],n:3,per:12},싫다:{v:[-.02,-.01,.13]},먹다:{b:[.06,.04,0],v:[-.14,-.07,.06]},
 괜찮다:{v:[-.1,-.02,.05]},위험:{v:[0,0,.13]},생각:{r:[[0,1,0],.5],piv:8,sway:1,n:2},독일:{v:[0,-.11,.05]},같다:{s:'RL',sh:['1·5지','1·5지 맞댐'],n:2,per:16},연인:{s:'RL',v:[.07,0,0],anti:1,sway:1,n:2},누구:{v:[0,.07,0],sway:1,n:2},
 폐:{v:[-.1,-.03,.08]},엉덩이:{v:[0,-.1,.01],n:2},호두:{v:[0,.05,0],r:[[0,1,0],.3],sway:1,n:2},비닐:{v:[-.05,-.04,.12],n:3,per:11},아깝다:{v:[-.1,-.02,.05]},데이트:{r:[[0,0,1],.35],sway:1,n:2,free:1,win:[.15,.9]},
 깜깜하다:{v:[0,.09,0],sway:1,n:2},자랑:{s:'RL',r:[[1,0,0],.35],piv:4,sway:1,n:2},무뚝뚝하다:{v:[-.05,-.08,.07]},요르단:{v:[-.09,0,.07]},위로:{v:[-.14,0,.02]},문장:{s:'RL',v:[-.09,0,0]},나이:{sh:['떨림1','떨림2'],n:3,per:12},
 글:{r:[[0,1,0],.5],piv:8,sway:1,n:2},설레다:{v:[0,.03,.13],sway:1,n:2},간절:{s:'RL',v:[0,.06,.1],sway:1,n:2},거행:{v:[0,.12,0]},필리핀:{v:[.07,0,0],sway:1,n:2},우즈베키스탄:{v:[0,-.08,.05],sway:1,n:2},콩고:{v:[-.1,0,0],n:2},
 예의:{v:[0,-.09,.02],n:2},불평:{sh:['오므린손','편손벌림'],n:2},회원:{v:[-.1,-.02,.08]},최씨:{v:[-.08,0,.08]},깨:{s:'RL',v:[0,.07,0],sway:1,n:2},소나무:{v:[-.1,-.02,.05]},면도:{v:[0,-.11,.01],n:2},씻다:{s:'RL',v:[0,-.12,0],n:2},
 지식:{v:[-.1,0,.05]},설사:{v:[0,.07,0],sway:1,n:2},껌:{v:[-.09,-.02,.05]},광화문:{v:[0,.1,0]},다오:{v:[0,.08,0],sway:1,n:2},깜박대다:{sh:['1·5지','1·5지 맞댐'],n:2,per:16},
 짜증:{v:[0,-.09,0],n:2},만들다:{v:[0,.15,0]},닭:{r:[[0,0,1],.3],piv:4,sway:1,n:2}
};
/* 손바닥을 손끝으로 긁어 들임: on 은 [손목(0)에서 손가락 뿌리(1) 쪽으로 간 자리, 손바닥에서 뜬 높이, 옆] */
export const FIX={
 있다:{tl:[[21,21],[57,60]],head:.6,keys:{R:[[12,{tr:1}],[23,{tip:[.02,.465,.49],j:4,face:1,n:[.45,-.35,.8],f:[-.36,.88,.28],sh:'4·5지'}],[58,{tip:[.02,.465,.49],j:4,face:1}],[72,{tr:1}]]}},
 주차장:{tl:[[16,16],[25,33],[34,48],[58,74]],keys:{L:[[14,{tr:1}],[22,{p:[.3,-.28,.6],n:[0,1,.1],f:[-.6,.05,.8],sh:'편손'}],[40,{}],[52,{tr:1}]],R:[[12,{tr:1}],[21,{on:[.55,.3],j:0,n:[.93,-.05,-.3],f:[.45,.3,.84],sh:'1·2·5지 약간벌림'}],[28,{on:[.35,.09],j:0}],[36,{}],[48,{p:[-.02,.1,.74],n:[.1,-.93,-.3],f:[.75,-.2,.62],sh:'구부린손'}],[58,{p:[-.02,-.04,.78]}],[70,{}],[84,{tr:1}]]}},
 비밀:{tl:[[19,19],[48,80]],keys:{L:[[10,{tr:1}],[20,{p:[.22,-.2,.62],n:[-.88,.05,.47],f:[.2,.9,.38],sh:'편손'}],[78,{}],[92,{tr:1}]],R:[[8,{tr:1}],[22,{on:[1.45,.05],j:[8,12,16],n:[.55,-.25,-.8],f:[.72,.68,.1],sh:'약간구부린손'}],[27,{on:[1.4,.03],j:[8,12,16]}],[41,{on:[.35,.03],j:[8,12,16],sh:'구부린손'}],[44,{}],[53,{on:[1.4,.1],j:[8,12,16],sh:'약간구부린손'}],[57,{on:[1.4,.03],j:[8,12,16]}],[71,{on:[.35,.03],j:[8,12,16],sh:'구부린손'}],[78,{}],[92,{tr:1}]]}},
 토마토:{tl:[[12,12],[36,52],[57,88]],keys:{R:[...RED(),[52,{tr:1}]]}},
 딸기:{tl:[[19,19],[55,62],[77,92]],keys:{R:[...RED(),[62,{tr:1}]]}},
 고추:{tl:[[17,17],[43,58],[56,84]],keys:{R:[...RED(),[56,{tr:1}]]}},
 고추장:{tl:[[17,17],[38,54],[58,96]],keys:{R:[...RED(),[54,{tr:1}]]}},
 일요일:{tl:[[17,17],[28,50],[57,84]],keys:{R:[...RED(),[52,{p:[-.6,-.22,.6],n:[0,-1,.1],f:[.1,0,1],sh:'편손'}],[66,{p:[-.13,-.3,.74],n:[0,-1,.1],f:[0,0,1]}],[82,{}],[94,{tr:1}]],L:[[34,{tr:1}],[52,{p:[.6,-.22,.6],n:[0,-1,.1],f:[-.1,0,1],sh:'편손'}],[66,{p:[.13,-.3,.74],n:[0,-1,.1],f:[0,0,1]}],[82,{}],[94,{tr:1}]]}},
 짜다:{fx:[[16,68,{HB_07_MouthSmile:.85,AU_12_LipCornerPuller:.7,TEETH:1,AU_04_BrowLowerer:.8}]],keys:{R:[[12,{tr:1}],[22,{tip:[.1,.32,.47],face:1,n:[.02,-.3,-.95],f:[.95,.3,-.05],sh:'1지'}],[29,{tip:[-.03,.32,.47],face:1}],[36,{tip:[.1,.32,.47],face:1}],[43,{tip:[-.03,.32,.47],face:1}],[50,{tip:[.1,.32,.47],face:1}],[57,{}],[70,{tr:1}]]}},
 우유:{tl:[[17,17],[49,81]],keys:{R:[[8,{tr:1}],[20,{p:[-.24,-.36,.74],n:[.15,.8,-.58],f:[.82,.35,.45],sh:'편손벌림'}],[26,{}],[34,{p:[-.24,-.34,.74],sh:'가볍게쥔주먹'}],[38,{}],[46,{p:[-.24,-.36,.74],sh:'편손벌림'}],[51,{}],[59,{p:[-.24,-.34,.74],sh:'가볍게쥔주먹'}],[63,{}],[71,{p:[-.24,-.36,.74],sh:'편손벌림'}],[80,{}],[92,{tr:1}]]}},
 질투:{tl:[[20,20],[54,72]],keys:{R:[[12,{tr:1}],...rep(22,13,4,{tip:[-.015,.53,.42],face:1,n:[.91,-.35,.22],f:[.28,.92,.26],sh:'1·2지 붙임'},{tip:[-.075,.385,.45],face:1}).flatMap(k=>[k]),[69,{tip:[-.015,.53,.42],face:1}],[80,{tr:1}]]}},
 배우다:{tl:[[21,21],[56,76]],head:.45,keys:{R:[[14,{tr:1}],[22,{tip:[-.13,.42,.64],face:1,n:[.6,.1,-.78],f:[.15,.88,.45],sh:'1지 구부림'}],...rep(29,14,3,{tip:[.08,.37,.5],face:1},{tip:[-.13,.42,.64],face:1}),[66,{tip:[.08,.37,.5],face:1}],[80,{tr:1}]]}},
 왼쪽:{tl:[[18,18],[59,72]],keys:{R:[[18,{tr:1}],[26,{p:[.27,-.3,.72],n:[.72,-.35,-.6],f:[.69,.46,.56],sh:'편손'}],[34,{p:[.42,-.45,.54]}],[37,{}],[46,{p:[.25,-.28,.74]}],[54,{p:[.42,-.45,.54]}],[66,{}],[76,{tr:1}]]}},
 빵집:{tl:[[17,17],[34,48],[55,82]],keys:{L:[[10,{tr:1}],[20,{p:[.02,-.42,.76],n:[.05,.97,.2],f:[-.72,.02,.69],sh:'편손'}],[44,{}],[60,{tr:1}]],R:[[10,{tr:1}],[18,{tip:[-.08,-.2,.86],j:[8,12],n:[-.35,-.5,-.79],f:[.25,-.93,.26],sh:'오므린손'}],[25,{tip:[-.08,-.36,.88],j:[8,12]}],[30,{}],[42,{tip:[-.08,.02,.88],j:[8,12],sh:'편손벌림'}],[45,{}],[56,{tr:1}]]}},
 오후:{tl:[[20,20],[57,70]],head:.35,keys:{R:[[12,{tr:1}],[23,{p:[-.07,.44,.36],n:[.93,-.05,.36],f:[.02,.97,.22],sh:'2지 1지 반구부림'}],[36,{}],[52,{p:[-.24,.41,.37],n:[.7,.68,.2],f:[-.72,.62,.3]}],[68,{}],[82,{tr:1}]]}},
 콧물:{tl:[[19,19],[54,74]],head:.5,keys:{R:[[12,{tr:1}],...rep(23,20,2,{tip:[-.01,.4,.45],j:[8,12],face:1,n:[.12,.38,-.92],f:[.16,.9,.4],sh:'1·2지 벌림'},{tip:[-.01,.19,.52],j:[8,12],face:1}),[53,{tip:[-.01,.19,.52],j:[8,12],face:1}],[62,{tip:[-.01,.4,.45],j:[8,12],face:1}],[72,{tip:[-.01,.17,.52],j:[8,12],face:1}],[86,{tr:1}]]}},
 마스크:{tl:[[47,56],[88,108]],keys:{L:[[40,{tr:1}],[55,{tip:[.03,.37,.55],j:[4,8],n:[-.8,-.1,.5],f:[-.35,.93,.05],sh:'1·5지 약간구부림'}],[63,{}],[80,{tip:[.3,.37,.46],j:[4,8]}],[87,{}],[97,{sh:'1·5지 맞댐'}],[106,{}],[116,{tr:1}]],R:[[42,{tr:1}],[55,{tip:[-.03,.37,.55],j:[4,8],n:[.8,-.1,.5],f:[.35,.93,.05],sh:'1·5지 약간구부림'}],[63,{}],[80,{tip:[-.3,.37,.46],j:[4,8]}],[87,{}],[97,{sh:'1·5지 맞댐'}],[106,{}],[116,{tr:1}]]}},
 사과:{tl:[[12,12],[37,46],[72,96]],head:.6,keys:{R:[[12,{tr:1}],[22,{tip:[.13,.3,.46],j:[7,8],face:1,n:[.02,-.55,-.83],f:[.97,.2,-.05],sh:'1지'}],[26,{}],[40,{tip:[-.13,.3,.44],j:[7,8],face:1}],[56,{p:[.06,.02,.82],n:[.3,-.12,-.94],f:[.75,.66,.02],sh:'약간구부린손'}],[68,{p:[.06,-.24,.82]}],[78,{p:[.06,.02,.84]}],[90,{p:[.06,-.24,.82]}],[96,{}],[106,{tr:1}]],L:[[44,{tr:1}],[56,{p:[.24,-.12,.62],n:[-.35,.05,-.93],f:[-.93,.05,.36],sh:'주먹'}],[96,{}],[106,{tr:1}]]}},
 주세요:{tl:[[19,19],[48,70]],keys:{L:[[10,{tr:1}],[20,{p:[.08,-.5,.74],n:[-.05,.98,.18],f:[-.55,.02,.83],sh:'편손'}],[68,{}],[78,{tr:1}]],R:[[10,{tr:1}],[21,{p:[-.08,-.23,.8],n:[.05,.9,.05],f:[.5,.2,.84],sh:'편손'}],[29,{p:[-.06,-.42,.8],n:[.05,.98,.18],f:[.5,.0,.86]}],[33,{}],[42,{p:[-.08,-.21,.8],n:[.05,.9,.05],f:[.5,.2,.84]}],[50,{p:[-.06,-.42,.8],n:[.05,.98,.18],f:[.5,.0,.86]}],[66,{}],[78,{tr:1}]]}},
 녹차:{tl:[[20,20],[71,86]],keys:{L:[[10,{tr:1}],[22,{p:[.14,-.16,.7],n:[-.95,.05,-.3],f:[-.12,.72,.68],sh:'편손'}],[84,{}],[96,{tr:1}]],R:[[10,{tr:1}],[24,{tip:[.13,-.1,.82],j:[4,8,12],n:[.2,.95,.05],f:[.8,-.1,.58],sh:'둥근손'}],[30,{}],[44,{tip:[.09,-.44,.84],j:[4,8,12],sh:'1·2·3·4·5지 맞댐'}],[56,{tip:[.13,-.1,.82],j:[4,8,12],sh:'둥근손'}],[61,{}],[75,{tip:[.09,-.44,.84],j:[4,8,12],sh:'1·2·3·4·5지 맞댐'}],[84,{}],[96,{tr:1}]]}},
 묻다:{tl:[[20,20],[57,66]],sh:{R:[[0,'1지'],[48,'편손벌림']]},turn:11,keys:{}},
 슬프다:{tl:[[21,21],[74,88]],head:1,fx:[[8,100,SAD]],keys:{R:[[14,{tr:1}],[23,{tip:[-.13,.42,.44],face:1,n:[.75,.4,-.5],f:[-.02,.8,.6],sh:'1·5지 맞댐'}],[28,{}],[38,{tip:[-.13,.24,.5],face:1}],[50,{tr:1}]]},also:b=>{const T=b.T;T.R=T.R.map((x,i)=>{if(!x)return x;const k=ss((i-40)/8)*ss((92-i)/6);if(k<.01)return x;const q=u.slerp(M.orientOf(x.n,x.f),M.orientOf(un([.08,.12,-.99]),un([.86,.5,.13])),k);const A=M.Vc.손모양('편손벌림'),B=M.Vc.손모양('구부린손');return{...x,n:u.qr(q,[0,0,1]),f:u.qr(q,[0,1,0]),s:x.s.map((v,c)=>v+(A[c]*.5+B[c]*.5-v)*k)};});T.head=T.head.map((h,i)=>{const k=ss((i-16)/10)*ss((94-i)/8);return[h[0]+.1*k,h[1],h[2]+.05*k];});}},
};

/* 설명에 적힌 손가락 끝이 적힌 얼굴 자리에서 조금 떨어져 있으면 그 자리에 닿게 함(가까이 머무는 동안만). 돌려주는 값은 [처음 떨어진 거리, 옮긴 거리] */
const SPOT={코끝:[0,.4],코:[0,.4],콧등:[0,.43],코밑:[0,.365],'턱 밑':[0,.2],턱:[0,.23],입술:[0,.33],'입 앞':[0,.33],입가:[.07,.33],입:[0,.33],볼:[.14,.39],뺨:[.15,.39],이마:[0,.63],관자놀이:[.21,.56],'눈 밑':[.115,.45],눈:[.115,.5],눈썹:[.115,.57],귀:[.25,.48]};
const TOUCH=/(오른|왼)[^,]{0,24}?([1-5])지(?![·‧0-9])[^,]{0,26}?(코끝|콧등|코밑|코|턱 밑|턱|입술|입가|입 앞|입|볼|뺨|이마|관자놀이|눈썹|눈 밑|눈|귀)(?:에|를|을| 중앙에| 중앙을| 옆에)[^,]{0,10}?(댄|대고|댔|두드|짚|찌르|누르|눌러)/;
export function snap(b,desc,max=.45){const T=b.T,m=TOUCH.exec(desc||'');if(!m||/[1-5][·‧]$/.test(desc.slice(0,desc.indexOf(m[2]+'지',m.index))))return 0;const s=m[1]==='왼'?'L':'R',j=[0,8,12,16,20,4][+m[2]],sp=SPOT[m[3]],N=T[s].length;
 const tip=i=>{const x=T[s][i];return x&&E.buildHand(s,x.p,x.n,x.f,x.s)[j];},at=i=>{const x=sp[0]*(s==='R'?-1:1),a=T.head[i],c=T.body[i],p=[x,sp[1],E.frontZ(x,sp[1])+.02];return E.headTransform(p,{nod:a[0],shake:a[1],tilt:a[2]}).map((v,k)=>v+(k===0?c.x:k===1?c.y:0));};
 let bi=-1,bd=9;const D=[];for(let i=8;i<N-8;i++){const t=tip(i);if(!t)continue;const q=at(i);D[i]=[0,1,2].map(k=>q[k]-t[k]);const d=Math.hypot(D[i][0],D[i][1])+Math.max(0,Math.abs(D[i][2])-.1)*.5;if(d<bd){bd=d;bi=i;}}
 if(bi<0||bd<.07||bd>max)return[+bd.toFixed(2),0];const t0=tip(bi);let a=bi,e=bi;const near=i=>{const t=tip(i);return t&&Math.hypot(...t.map((v,k)=>v-t0[k]))<.1;};while(a>8&&near(a-1))a--;while(e<N-9&&near(e+1))e++;
 const mv=D[bi].slice();mv[2]=Math.max(-.15,Math.min(.2,mv[2]));T[s]=T[s].map((x,i)=>{if(!x)return x;const w=ss((i-a+9)/9)*ss((e+9-i)/9);return w<.01?x:{...x,p:x.p.map((v,k)=>v+mv[k]*w)};});return[+bd.toFixed(2),+Math.hypot(...mv).toFixed(2)];}
