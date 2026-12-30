/* 영상의 손, 팔꿈치, 머리, 몸, 표정을 장면마다 따라가는 동작 만들기.  node follow.mjs <만들 폴더> 낱말|번호... */
import fs from 'node:fs';import * as M from './mocap.mjs';const {util:u,E,smoothQ}=M;
const T0=new URL('../../',import.meta.url).pathname,DIR=process.env.WORK||process.cwd();const SC=await import(T0+'tools/sign-check.mjs'),D=await import(T0+'tools/avatar-draw.mjs');const person=await D.person('mina');
export {D,person,SC};
const {qr,qd,smooth,clamp,mix,lin,FACEK,pct,med}=u,SD=['R','L'];
export const WORDS=JSON.parse(fs.readFileSync(T0+'studio/words.json','utf8')).낱말;
export const ID=new Map(fs.readFileSync(DIR+'/allids','utf8').trim().split('\n').map(l=>[l.split('=')[0],l.split('/').pop()])),WD=new Map([...ID].map(([w,v])=>[v,w]));
const OLD=process.env.OLD||T0+'avatar/motions/mina';
const orientOf=M.orientOf,ne=t=>{t=clamp(t,0,1);return t*t*t*(10-15*t+6*t*t);},ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
/* 자리 옮기기: 어깨 가운데가 0, 사람 단위 → 아바타 단위 */
const mapY=(V,y)=>y<0.02?(y-0.02)*0.7+0.02*0.58:lin(FACEK.y,V.high(y));
const mapX=(x,y)=>{const c=.74,o=.77,f=FACEK.faceX;const face=ss(.3,.5,y)*(1-ss(.35,.6,Math.abs(x)));const k=c+(o-c)*ss(.08,.25,Math.abs(x));return x*(k+(f*.8-k)*face*.6);};
export function priorOf(id,V,H){ // 예전 동작과 시간 맞추기
 const f=OLD+'/'+id+'.json';if(!fs.existsSync(f))return null;const w=M.unpack(fs.readFileSync(f,'utf8')),A=SC.fromAvatar(person,w);
 const n=V.n,m=A.length,up=s=>A.map(a=>a[s].up?{p:a[s].p,z:a[s].w[2],q:orientOf(a[s].n,a[s].f),g:a[s]}:null),AU={R:up('R'),L:up('L')};
 const pv={};for(const s of SD)pv[s]=V.H[s].map(h=>h&&h.m[1]>-1.15?[h.m[0],V.high(h.m[1])]:null);
 const q0=s=>V.H[s].map(h=>h?M.palmQ(h.world,s):null),Q={R:q0('R'),L:q0('L')};
 const c1=(i,j,s)=>{const a=pv[s][i],b=AU[s][j];if(!a&&!b)return 0;if(!a||!b)return .55;return Math.hypot(a[0]-b.p[0],a[1]-b.p[1])*1.2+(Q[s][i]?qd(Q[s][i],b.q)/Math.PI*.4:.2);};
 let P=new Float64Array(m).fill(0).map((_,j)=>c1(0,j,'R')+c1(0,j,'L')+j*.02);const B=[];for(let i=1;i<n;i++){const N=new Float64Array(m).fill(1e9),b=new Int32Array(m);for(let j=0;j<m;j++){const c=c1(i,j,'R')+c1(i,j,'L');for(let k=0;k<=4&&k<=j;k++){const v=P[j-k]+c+Math.abs(k-1)*.03;if(v<N[j]){N[j]=v;b[j]=j-k;}}}P=N;B.push(b);}
 let j=0;for(let q=0;q<m;q++)if(P[q]+(m-1-q)*.01<P[j]+(m-1-j)*.01)j=q;const at=new Array(n);for(let i=n-1;i>=0;i--){at[i]=j;if(i)j=B[i-1][j];}
 const o={at,A};for(const s of SD){o[s]=at.map((j,i)=>{const b=AU[s][j],a=pv[s][i];if(!b)return null;const d=a?Math.hypot(a[0]-b.p[0],a[1]-b.p[1]):.3;let touch=9;for(const k of [4,8,12,16,20,5,17,9,0]){const x=E.bodyDist(b.g.P[k]).d;if(x<touch)touch=x;}return{q:b.q,z:b.z,d,touch,g:b.g};});}
 return o;}
export function load(id,src){const r=JSON.parse(fs.readFileSync((src||DIR+'/s30')+'/'+id+'.json','utf8'));if(r.fps>45){r.frames=r.frames.filter((_,i)=>i%2===0);r.skip=[];r.fps/=2;}return r;}
const TIP=[4,8,12,16,20,9,0,6,18];
const elAim=(V,s,f)=>{const e=V.P[f].p[s==='R'?14:13];return[((e[0]-V.Sh[f][0])*V.A)/V.U,(V.Sh[f][1]-e[1])/V.U*.95,clamp((e[3]-.3)/.5,0,1)];};
// 팔목의 화면 자리 W(장면 F마다)와 영상 속 팔꿈치로 팔목 깊이와 팔꿈치 자리를 어림
export function armPath(V,s,F,W,pz,we=9){const L1=E.BODY.L1,L2=E.BODY.L2,ZC=Array.from({length:24},(_,i)=>.05+i*.05),g=s==='R'?-1:1,sh=[g*.5,0,0],C=[],EL=[];
 F.forEach((f,i)=>{const [ex,ey,vis]=elAim(V,s,f),el=[];C.push(ZC.map(z=>{const wr=[W[i][0],W[i][1],z],d=E.sub(wr,sh);let D=E.len(d),c=.25*((z-pz[i])/.25)**2+40*Math.max(0,.11-E.bodyDist(wr).d)**2;if(D>L1+L2-.01){el.push(E.add(sh,E.mul(d,.5)));return c+30*(D-L1-L2+.01)+3;}if(D<Math.abs(L1-L2)+.05){el.push([ex,ey,0]);return c+9;}const ax=E.mul(d,1/D),x=(L1*L1-L2*L2+D*D)/(2*D),h=Math.sqrt(Math.max(0,L1*L1-x*x)),b=E.add(sh,E.mul(ax,x)),r=Math.abs(ax[1])<.9?[0,-1,0]:[0,0,-1],u0=E.norm(E.sub(r,E.mul(ax,E.dot(r,ax)))),v0=E.cross(ax,u0);let m=9,bq=b;for(let k=0;k<36;k++){const t=k*Math.PI/18,q=E.add(b,E.add(E.mul(u0,Math.cos(t)*h),E.mul(v0,Math.sin(t)*h)));if(q[2]<-.6)continue;const mm=(q[0]-ex)**2+(q[1]-ey)**2+.15*Math.max(0,-q[2]-.1);if(mm<m){m=mm;bq=q;}}el.push(bq);return c+we*m*vis;}));EL.push(el);});
 const nz=ZC.length,n=F.length;let A=C[0].slice();const B=[];for(let i=1;i<n;i++){const N=[],b=[],st=3*Math.max(1,F[i]-F[i-1]);for(let j=0;j<nz;j++){let m=1e9,k0=0;for(let k=Math.max(0,j-st);k<=Math.min(nz-1,j+st);k++){const v=A[k]+30*((j-k)*.05)**2;if(v<m){m=v;k0=k;}}N.push(m+C[i][j]);b.push(k0);}A=N;B.push(b);}
 let k=A.indexOf(Math.min(...A));const z=new Array(n),el=new Array(n);for(let i=n-1;i>=0;i--){z[i]=ZC[k];el[i]=EL[i][k];if(i)k=B[i-1][k];}return{z:smooth(z,2.5),el};}
/* 설명의 오른손과 왼손이 영상과 뒤바뀐 낱말: 모양 이름을 서로 바꿔 읽고, 예전 동작은 보지 않음 */
export const SWAP=new Set(['칭찬','참다','뿌리']);export const swapped=(word,keys)=>SWAP.has(word)?keys.map(k=>({...k,오른:k.왼,왼:k.오른})):keys;
/* 낱말마다 따로 맞춘 것 (scene: 적힌 손 모양과 순서를 믿음, free: 0 이면 손가락을 그대로 읽지 않음) */
const OPT=fs.existsSync((process.env.OPT||new URL('opt.json',import.meta.url).pathname))?JSON.parse(fs.readFileSync((process.env.OPT||new URL('opt.json',import.meta.url).pathname),'utf8')):{};
export async function build(id,o={}){ o={...(OPT[WD.get(id)]||{}),...o};if(o.scene)o={free:0,extra:0,sig:.16,...o};
 const raw=load(id,o.src),w0=WD.get(id),word=[w0,w0.replace(/_/g,' '),'본_적 없다'].find(x=>WORDS[x]),V=M.read(raw);if(!V)return{why:'몸을 못 읽음'};
 V.free=o.free!==0;V.trust=o.trust;V.face=h=>{const y=V.high(h.m[1]);return Math.abs(h.m[0])<.3&&y>.3&&y<1.05;};const n=V.n,names={R:new Set,L:new Set};const keys=swapped(word,(await M.ask('read',{id:'mina',word,keys:WORDS[word]})).keys);if(SWAP.has(word))o.noPrior=1;for(const k of keys)for(const [s,h] of [['R','오른'],['L','왼']])if(k[h]&&k[h]!=='내림')names[s].add(k[h].모양);
 const pri=o.noPrior?null:priorOf(id,V),k0=M.handSize(V),G={},info={word,k:k0};
 for(const s of SD){const nm=[...names[s]];if(!nm.length)continue;const Fr=[],Ws=[],Pz=[];V.H[s].forEach((h,i)=>{if(h&&h.m[1]>-1.2){Fr.push(i);Ws.push([mapX(h.w[0],V.high(h.w[1])),mapY(V,h.w[1])]);const p=pri&&pri[s][i];Pz.push(p&&p.d<.25?p.z*.5+V.Z[s][i]*.5:V.Z[s][i]);}});let arm=null;if(Fr.length>4&&o.anat!==0){const a=armPath(V,s,Fr,Ws,Pz,o.we);arm=[];Fr.forEach((f,i)=>{if(V.P[f].p[s==='R'?14:13][3]>.4)arm[f]={sh:[s==='R'?-.5:.5,0,0],el:a.el[i],wr:[Ws[i][0],Ws[i][1],a.z[i]]};});}
  const pq=pri&&pri[s].map(x=>x&&x.q),sp=N=>pri&&nm.length>1&&pri[s].map(x=>x&&[M.shapeOf(s,nm,x.g.P),(o.scene?.7:.2)*Math.exp(-x.d*x.d/(o.scene?.6:.12))]);let h=M.hands(V,s,nm,pq,k0,arm,sp());if(h&&o.extra!==0){const ad=M.extra(V,s,nm,h);if(ad.length){(info.add=info.add||{})[s]=ad;h=M.hands(V,s,[...nm,...ad],pq,k0,arm,sp(),nm.length);}}if(h)G[s]=h;}
 const ok=(s,i)=>G[s]&&G[s].track[i]&&V.H[s][i].m[1]>-1.2;const span={};
 for(const s of SD){if(!G[s])continue;let I=[];for(let i=0;i<n;i++)if(ok(s,i))I.push(i);if(I.length<5){delete G[s];continue;}
  // 잠깐 나온 외딴 점은 뺌
  let a=I[0],b=I.at(-1);while(I.length>4&&I[1]-I[0]>6){I.shift();a=I[0];}while(I.length>4&&I.at(-1)-I.at(-2)>6){I.pop();b=I.at(-1);}span[s]=[a,b];}
 if(!Object.keys(span).length)return{why:'손을 못 읽음'};
 const a0=Math.min(...Object.values(span).map(x=>x[0])),b0=Math.max(...Object.values(span).map(x=>x[1])),S={};
 const F=raw.frames,e=F.map(f=>{if(!f.m)return null;const R=f.m,fz=[R[0][2],R[1][2],R[2][2]],up=[R[0][1],R[1][1],R[2][1]];return[-Math.atan2(fz[1],fz[2]),Math.atan2(fz[0],fz[2]),-Math.atan2(up[0],up[1])];});let le=e.find(Boolean)||[0,0,0];
 const q0=Math.max(4,Math.min(12,a0-4)),ee=smooth(e.map(x=>x?(le=x):le),1.2),r0=[0,1,2].map(k=>med(ee.slice(0,q0).map(x=>x[k]))),s0=[0,1].map(k=>med(V.Sh.slice(0,q0).map(x=>x[k])));
 const bd=smooth(V.P.map((f,i)=>{const w=Math.hypot((f.p[11][0]-f.p[12][0])*V.A,f.p[11][1]-f.p[12][1])/V.U,zz=f.w[11][2]-f.w[12][2];return[(V.Sh[i][0]-s0[0])*V.A/V.U,(s0[1]-V.Sh[i][1])/V.U,Math.sign(zz)*Math.acos(clamp(w,0,1))*clamp(Math.abs(zz)/.08,0,1),(f.p[12][1]-f.p[11][1])/V.U];}),2.5),rl0=med(bd.slice(0,q0).map(x=>x[3])),yw0=med(bd.slice(0,q0).map(x=>x[2]));
 /* 얼굴이 숙거나 기운 만큼: 영상 속 얼굴이 옮겨진 거리(FO)와 아바타 얼굴이 옮겨질 거리(FA) */
 const lead=12,tail=14,NT=lead+(b0-a0+1)+tail,wt=f=>{const i=f-a0+lead;return ne(i/8)*ne((NT-1-i)/8);},hdA=f=>{const w=wt(f);return[clamp((ee[f][0]-r0[0])*.9,-.4,.5)*w,clamp((ee[f][1]-r0[1])*.9,-.6,.6)*w,clamp((ee[f][2]-r0[2])*.9,-.4,.4)*w];},bdA=f=>{const w=wt(f);return{x:clamp(bd[f][0],-.35,.35)*.6*w,y:clamp(bd[f][1],-.15,.15)*.5*w,yaw:clamp((bd[f][2]-yw0)*.6,-.35,.35)*w,roll:clamp(bd[f][3]-rl0,-.25,.25)*w};};
 const fc=smooth(V.P.map((f,i)=>[0,2,5,9,10].reduce((o,j)=>[o[0]+(f.p[j][0]-V.Sh[i][0])*V.A/V.U/5,o[1]+(V.Sh[i][1]-f.p[j][1])/V.U/5],[0,0])),1.2),fm=[0,1].map(k=>med(fc.slice(0,q0).map(x=>x[k]))),FO=fc.map(c=>[c[0]-fm[0],c[1]-fm[1]]);
 const FA=V.P.map((_,f)=>{const h=hdA(f),c=[0,.42,.3];const q=E.headTransform(c,{nod:h[0],shake:h[1],tilt:h[2]});return[q[0]-c[0],q[1]-c[1]];});
 for(const s of Object.keys(span)){const [a,b]=span[s],L=b-a+1,Q=[],O=[],h=[],bad=[];let gap=0,g1=0;
  for(let i=a;i<=b;i++){const t=ok(s,i)?G[s].track[i]:null;if(!t){Q.push(null);O.push(null);h.push(null);bad.push(1);g1++;gap=Math.max(gap,g1);continue;}g1=0;
   const H=V.H[s][i],h0=t.h||M.Vc.손모양(G[s].names[t.m]),rl=G[s].rel[i],f=o.noFinger||t.h||rl<.3||t.fit>.3?{h:h0,q:t.q}:M.finger(s,h0,t.q,H.o,k0,(o.sig??.42)*Math.sqrt(rl)*clamp(1-(t.fit-.14)/.16,.3,1));Q.push(f.q);h.push(f.h);O.push({m:H.m,w:H.w,o:H.o});bad.push(0);}
  for(let i=0;i<L;i++)if(!Q[i]){let j=i;while(j<L&&!Q[j])j++;const p=i-1;for(let k=i;k<j;k++){const w=(k-p)/(j-p),e=j<L?j:p;Q[k]=u.slerp(Q[p],Q[e],w);h[k]=mix(h[p],h[e],w);
    // 손을 못 본 동안은 팔목으로 자리를 이음
    const W=V.Wp[s],dv=q=>[W[a+q][0]-O[q].m[0],W[a+q][1]-O[q].m[1]],dp=dv(p),de=dv(e),dd=mix(dp,de,w),lp=mix(O[p].m,O[e].m,w),wp=[W[a+k][0]-dd[0],W[a+k][1]-dd[1]],near=Math.hypot(wp[0]-lp[0],wp[1]-lp[1])<.6;O[k]={m:near?mix(lp,wp,.6):lp,o:O[w<.5?p:e].o,w:lp};}i=j;}
  S[s]={a,b,L,gap,miss:bad.reduce((x,y)=>x+y,0)/L,q:smoothQ(Q,o.sq??1.4),h:smooth(h,1.3),O};
  /* 화면 속 손의 기준점: 얼굴이나 다른 손과 가까운 손끝일수록 그 점의 자리를 지킴 */
  const pr=pri&&pri[s];S[s].z=[];S[s].t=[];S[s].P=[];
  const oth=s==='R'?'L':'R';
  for(let i=0;i<L;i++){const f=a+i,ob=O[i],M3=E.buildHand(s,[0,0,0],qr(S[s].q[i],[0,0,1]),qr(S[s].q[i],[0,1,0]),S[s].h[i]),pr1=pr&&pr[f],at=j=>[ob.w[0]+ob.o[j][0],ob.w[1]+ob.o[j][1]];
   // 기준점마다 무게: 얼굴에 가까울수록
   let W=[[-1,1]];if(ob.o)for(const j of TIP){const q=[at(j)[0]-FO[f][0],at(j)[1]-FO[f][1]],y=V.high(q[1]);const d=Math.hypot(Math.max(0,Math.abs(q[0])-.16),Math.max(0,.32-y,y-.95));const tp=j%4===0&&j>0,ex=tp?ss(.55,1,Math.hypot(ob.o[j][0],ob.o[j][1],ob.o[j][2]*.7)/k0/.62):0;W.push([j,3*Math.exp(-d*d/.008)*(tp?.8+2.2*ex:.6)]);}{let t=0;for(const x of W)t+=x[1];W[0][1]=1/(1+Math.max(0,t-1)*.6);}
   let x=0,y=0,t=0;for(const [j,w] of W){const q=j<0?ob.m:[at(j)[0]-FO[f][0],at(j)[1]-FO[f][1]],X=mapX(q[0],V.high(q[1]))+(j<0?0:FA[f][0]),Y=mapY(V,q[1])+(j<0?0:FA[f][1]),c=j<0?mix(M3[0],M3[9],.55):M3[j];x+=(X-c[0])*w;y+=(Y-c[1])*w;t+=w;}
   const zf=qr(S[s].q[i],[0,1,0])[2],zg=(V.Z[s][f]+zf*.1),w=pr1?.7*Math.exp(-pr1.d*pr1.d/.09):0;const bo=bdA(f);S[s].P.push([x/t+bo.x,y/t+bo.y]);S[s].z.push(zg*(1-w)+(pr1?pr1.z:0)*w);let tc=0;if(pr)for(let e=-4;e<=4;e++){const p=pr[clamp(f+e,0,n-1)];if(p&&p.touch<.05&&p.d<.32)tc=Math.max(tc,1-Math.max(0,Math.abs(e)-2)*.3);}S[s].t.push(tc);}
  // 영상에서 손끝이 머리 둘레(옆머리, 관자놀이, 정수리)에 붙어 천천히 움직이는 때도 닿은 것으로 봄
  if(o.hd!==0){const hf=O.map((ob,i)=>{if(!ob.o)return[9,0,0];const f=a+i,p=V.P[f].p,q=e=>[(p[e][0]-V.Sh[f][0])*V.A/V.U,(V.Sh[f][1]-p[e][1])/V.U],r=q(8),l=q(7),c=[(r[0]+l[0])/2,(r[1]+l[1])/2+.06],th=clamp(Math.atan2(l[1]-r[1],Math.max(.12,l[0]-r[0])),-.6,.6),C=Math.cos(th),N0=Math.sin(th);const no=q(0);for(let j=0;j<21;j++)if(Math.hypot(ob.w[0]+ob.o[j][0]-no[0],ob.w[1]+ob.o[j][1]-no[1]+.03)<.15)return[9,0,0];let m=[9,0,0];for(const j of [4,8,12,16,20]){const x=ob.w[0]+ob.o[j][0]-c[0],y=ob.w[1]+ob.o[j][1]-c[1],u0=x*C+y*N0,v0=-x*N0+y*C,g=Math.hypot(u0/.27,v0/.4);if(v0>-.12&&(Math.abs(u0)>.15||v0>.26)&&g<m[0])m=[g,x+c[0],y+c[1],j];}return m;});
   const tv=hf.map((m,i)=>{if(m[0]>1.4)return 0;const q=hf[Math.min(L-1,i+1)],r=hf[Math.max(0,i-1)];if(q[0]>8||r[0]>8)return 0;const vv=Math.hypot(q[1]-r[1],q[2]-r[2])/2;return ss(1.38,1.2,m[0])*ss(.05,.02,vv);});
   // 두세 장면 스치는 것은 빼고 앞뒤로 넓힘
   const tw=tv.map((_,i)=>{let g=0,c=0;for(let e=-3;e<=3;e++){g+=tv[clamp(i+e,0,L-1)];c++;}return g/c>.4?1:0;}).map((x,i,A)=>{let m=0;for(let e=-2;e<=2;e++)m=Math.max(m,A[clamp(i+e,0,L-1)]);return m;});if(process.env.DT)console.log('hf',s,hf.map((m,i)=>i%4?'':m[0].toFixed(2)+':'+(m[3]||0)+':'+tw[i]).join(' '));S[s].th=tw;S[s].tj=hf.map(m=>m[3]||0);
   // 손끝이 코나 입 앞에서 천천히 움직이는 때: 얼굴 가까이. 원래 장면이 분명히 떼어 놓은 낱말은 그대로
   const nf=O.map((ob,i)=>{if(!ob.o)return null;const f=a+i,p=V.P[f].p,X=e=>[(p[e][0]-V.Sh[f][0])*V.A/V.U,(V.Sh[f][1]-p[e][1])/V.U],q0=X(0),m0=mix(X(9),X(10),.5);let m=null,d0=.15;for(const j of [4,8,12,16,20]){const x=ob.w[0]+ob.o[j][0],y=ob.w[1]+ob.o[j][1],d=Math.min(Math.hypot(x-q0[0],y-q0[1]),Math.hypot(x-m0[0],y-m0[1]));if(d<d0){d0=d;const e=Math.hypot(x-q0[0],y-q0[1])<Math.hypot(x-m0[0],y-m0[1])?q0:m0;m=[x,y,j,e===q0?0:1,x-e[0],y-e[1]];}}const w=pr&&pr[f];return m&&!(w&&w.d<.25&&w.touch>.2)?m:null;});
   const nv=nf.map((m,i)=>{const q=nf[Math.min(L-1,i+1)],r=nf[Math.max(0,i-1)];return m&&q&&r?ss(.06,.025,Math.hypot(q[0]-r[0],q[1]-r[1])/2):0;}),nw=nv.map((_,i)=>{let g=0;for(let e=-3;e<=3;e++)g+=nv[clamp(i+e,0,L-1)];return g/7>.4?.85:0;});if(process.env.DT)console.log('nw',s,nw.filter((_,i)=>i%4==0).join(' '));
   S[s].nw=nw;S[s].nf=nf;S[s].t=S[s].t.map((t,i)=>Math.max(t,tw[i],nw[i]));}
  S[s].P=smooth(S[s].P,o.sp??1.05);S[s].z=smooth(S[s].z,2.2);S[s].t=smooth(S[s].t,S[s].th&&(S[s].th.some(Boolean)||S[s].nw.some(Boolean))?3.6:1.5);}
 /* 두 손이 닿거나 스치는 때: 가장 가까운 두 점의 사이를 영상과 같게 */
 let near=null;if(S.R&&S.L){const a=Math.max(S.R.a,S.L.a),b=Math.min(S.R.b,S.L.b),C=[];for(let f=a;f<=b;f++){const r=S.R.O[f-S.R.a],l=S.L.O[f-S.L.a];let bw=0,dx=0,dy=0;const Mr=E.buildHand('R',[0,0,0],qr(S.R.q[f-S.R.a],[0,0,1]),qr(S.R.q[f-S.R.a],[0,1,0]),S.R.h[f-S.R.a]),Ml=E.buildHand('L',[0,0,0],qr(S.L.q[f-S.L.a],[0,0,1]),qr(S.L.q[f-S.L.a],[0,1,0]),S.L.h[f-S.L.a]);let mn=9;
   for(const i of TIP)for(const j of TIP){const vx=r.w[0]+r.o[i][0]-l.w[0]-l.o[j][0],vy=r.w[1]+r.o[i][1]-l.w[1]-l.o[j][1],d=Math.hypot(vx,vy);if(d<mn)mn=d;const w=Math.exp(-d*d/.02);dx+=(vx/k0*1.15-Mr[i][0]+Ml[j][0])*w;dy+=(vy/k0*1.15-Mr[i][1]+Ml[j][1])*w;bw+=w;}
   const g=ss(.45,.12,mn);C.push(bw>1e-6?[dx/bw,dy/bw,g]:[0,0,0]);}
  const D2=smooth(C.map((c,i)=>{const f=a+i,p=S.R.P[f-S.R.a],q=S.L.P[f-S.L.a];return[(c[0]-(p[0]-q[0]))*c[2],(c[1]-(p[1]-q[1]))*c[2]];}),1.5);
  // 얼굴에 닿아 있는 손은 두고 다른 손을 옮김
  D2.forEach((d,i)=>{const f=a+i,r=S.R.P[f-S.R.a],l=S.L.P[f-S.L.a],hr=ss(.2,.5,r[1]),hl=ss(.2,.5,l[1]),wr=clamp(.5+(hl-hr)*.5,0,1);r[0]+=d[0]*wr;r[1]+=d[1]*wr;l[0]-=d[0]*(1-wr);l[1]-=d[1]*(1-wr);});near={a,G2:C.map(c=>c[2])};}
 /* 앞뒤 깊이: 영상 속 팔꿈치 자리에 팔이 닿는 깊이를 시간 순서대로 고름 */
 if(o.dz!==0){
  // 고개를 숙이거나 돌린 만큼 되돌려서 머리까지의 거리를 잼
  const HI=new Map(),BD=(f,q)=>{if(q[1]<.25||o.hd===0)return E.bodyDist(q);let h=HI.get(f);if(!h){const a=hdA(f),T0=c=>E.headTransform(c,{nod:a[0],shake:a[1],tilt:a[2]}),t=T0([0,0,0]),bo=bdA(f);h={t:[t[0]+bo.x,t[1]+bo.y,t[2]],m:[[1,0,0],[0,1,0],[0,0,1]].map(e=>T0(e).map((x,k)=>x-t[k]))};HI.set(f,h);}const d=q.map((x,k)=>x-h.t[k]);return E.bodyDist(h.m.map(e=>e[0]*d[0]+e[1]*d[1]+e[2]*d[2]));};
  for(const s of Object.keys(S)){const X=S[s],W=[],off=[],F=[];for(let i=0;i<X.L;i++){const w0=E.buildHand(s,[0,0,0],qr(X.q[i],[0,0,1]),qr(X.q[i],[0,1,0]),X.h[i])[0];W.push([X.P[i][0]+w0[0],X.P[i][1]+w0[1]]);off.push(w0[2]);F.push(X.a+i);}const zp=X.z,zo=armPath(V,s,F,W,X.z.map((z,i)=>z+off[i]),o.we).z.map((z,i)=>z-off[i]);
   // 몸이나 얼굴에 닿는 때는 살갗에 닿을 때까지 뒤로 붙임
   const sh=zo.map(()=>[0,0]);const zt=zo.map((z,i)=>{const t=X.t[i];if(t<.05)return z;const M3=E.buildHand(s,[X.P[i][0],X.P[i][1],0],qr(X.q[i],[0,0,1]),qr(X.q[i],[0,1,0]),X.h[i]),gap=v=>{let m=9;for(let j=0;j<21;j++){const d=BD(X.a+i,[M3[j][0],M3[j][1],M3[j][2]+v]).d;if(d<m)m=d;}return m;};
    const v00=Math.max(z,zp[i])+.15,J=X.th&&X.th[i]&&X.tj[i]?[X.tj[i]]:null,gj=v=>{let m=9;for(const j of J||[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]){const d=BD(X.a+i,[M3[j][0],M3[j][1],M3[j][2]+v]).d;if(d<m)m=d;}return m;};let v=v00,k=0;while(!J&&gap(v)>.012&&v>-.1&&k++<60)v-=.02;if(J||v<=-.1||v<Math.min(z,zp[i])-.3){
     // 옆머리나 관자놀이처럼 뒤로 붙여도 살갗에 닿지 않는 때: 가장 가까워지는 깊이로 보내고 남은 틈은 옆으로 붙임
     if(X.P[i][1]<.1||o.hd===0)return z;let bv=z,bg=9;for(let q=v00;q>-.35;q-=.02){const g=gj(q);if(g<bg-.004){bg=g;bv=q;if(g<.012||(!J&&g<.012)||gap(q)<-.03)break;}}if(bg>.2)return z;let bj=0,bd=9;for(let j=0;j<21;j++){if(J&&!J.includes(j))continue;const d=BD(X.a+i,[M3[j][0],M3[j][1],M3[j][2]+bv]).d;if(d<bd){bd=d;bj=j;}}
     const c=[M3[bj][0],M3[bj][1],M3[bj][2]+bv],e=.02,D=q=>BD(X.a+i,q).d,g=[0,1].map(a=>{const q=c.slice();q[a]+=e;return(D(q)-bd)/e;}),l=Math.hypot(...g)||1,m=Math.min(.14,Math.max(0,bg-.012));sh[i]=[-g[0]/l*m*t,-g[1]/l*m*t];return z*(1-t)+bv*t;}return z*(1-t)+v*t;});X.z=smooth(zt,X.th&&(X.th.some(Boolean)||X.nw.some(Boolean))?2.6:1.2);{const h2=smooth(sh,3.5);X.P=X.P.map((p,i)=>[p[0]+h2[i][0],p[1]+h2[i][1]]);}}
  // 두 손이 거울처럼 움직이는 때는 앞뒤 깊이도 같게
  if(S.R&&S.L){const a=Math.max(S.R.a,S.L.a),b=Math.min(S.R.b,S.L.b),I=[];for(let f=a;f<=b;f++){const r=S.R.P[f-S.R.a],l=S.L.P[f-S.L.a];I.push(Math.exp(-((r[0]+l[0])**2*.5+(r[1]-l[1])**2)/.02));}const w=smooth(I,4),mm=w.reduce((x,y)=>x+y,0)/(w.length||1),c0=ss(.45,.8,mm);w.forEach((v,i)=>{const f=a+i,i1=f-S.R.a,i2=f-S.L.a,t=v*c0,z=(S.R.z[i1]+S.L.z[i2])/2;S.R.z[i1]+=(z-S.R.z[i1])*t;S.L.z[i2]+=(z-S.L.z[i2])*t;});}
  if(S.R&&S.L&&near){const {a,G2}=near;const D3=smooth(G2.map((w,i)=>{const f=a+i,i1=f-S.R.a,i2=f-S.L.a,p1=pri&&pri.R[f],p2=pri&&pri.L[f],want=p1&&p2?p1.z-p2.z:0;return[(clamp(want,-.3,.3)-(S.R.z[i1]-S.L.z[i2]))*w];}),1.5);D3.forEach((d,i)=>{const f=a+i;S.R.z[f-S.R.a]+=d[0]/2;S.L.z[f-S.L.a]-=d[0]/2;});}}

 const N=lead+(b0-a0+1)+tail,T={R:[],L:[],head:[],body:[],fx:[],el:{R:[],L:[]}};const nz=q=>({n:qr(q,[0,0,1]),f:qr(q,[0,1,0])});
 for(const s of SD){const X=S[s];if(!X){for(let i=0;i<N;i++){T[s].push(null);T.el[s].push(null);}continue;}
  const NU=E.NEUTRAL[s],nq=orientOf(NU.n,NU.f),nh=E.SHAPES.relaxed,L=X.L,st=lead+X.a-a0,p3=i=>[X.P[i][0],X.P[i][1],X.z[i]],hm=E.HAND_MARGIN;
  // 손을 올리고 내리는 길이 영상의 빠르기와 이어지게 (이음매에서 멈칫하지 않게)
  const ve=(a,b)=>[0,1,2].map(c=>(p3(b)[c]-p3(a)[c])/Math.max(1,b-a)),v0=ve(0,Math.min(3,L-1)),v1=ve(Math.max(0,L-4),L-1);
  for(let i=0;i<N;i++){const k=i-st;let p,q,h,m=hm;if(k<0){const w=ne((k+lead)/lead),c=4*(1-Math.exp(k/4));p=mix(NU.p,p3(0).map((x,e)=>x-v0[e]*c),w);q=u.slerp(nq,X.q[0],w);h=mix(nh,X.h[0],w);}else if(k>=L){const w=ne((k-L+1)/tail),c=4*(1-Math.exp(-(k-L+1)/4));p=mix(p3(L-1).map((x,e)=>x+v1[e]*c),NU.p,w);q=u.slerp(X.q[L-1],nq,w);h=mix(X.h[L-1],nh,w);}else{p=p3(k);q=X.q[k];h=X.h[k];m=hm+(.006-hm)*clamp(X.t[k],0,1);}
   T[s].push({p,...nz(q),s:h,m});
   const f=clamp(a0-lead+i,0,n-1),e=V.P[f].p[s==='R'?14:13],g=s==='R'?-1:1;if(k<0||k>=L||e[3]<.3)T.el[s].push(null);else{const [ex,ey]=elAim(V,s,f);T.el[s].push([ex,ey,(o.el??9)*Math.min(1,k/6,(L-1-k)/6)]);}}
  const ok2=T.el[s].map(x=>x||null);T.el[s]=ok2;}
 const bn=raw.bs||[],bi=k=>bn.indexOf(k),BL=F.map(f=>f.b);let lb=BL.find(Boolean);const bb=lb?smooth(BL.map(x=>x?(lb=x):lb),1):null,b1=bb?bn.map((_,k)=>med(bb.slice(0,q0).map(x=>x[k]))):null,df=(j,k)=>bb?Math.max(0,bb[j][bi(k)]-b1[bi(k)]):0;
 const af=[];{const q=await 0;void q;}
 for(let i=0;i<N;i++){const j=clamp(a0-lead+i,0,n-1),w=ne(i/8)*ne((N-1-i)/8);T.head.push(hdA(j));
  T.body.push(bdA(j));
  const x={AU_12_LipCornerPuller:.25,AU_06_CheekRaiser:.1};if(bb){const p=(k,v,mx=1.2)=>{v=Math.min(mx,v*w);if(v>.03)x[k]=(x[k]||0)+Math.round(v*100)/100;},m2=(a,b)=>(df(j,a)+df(j,b))/2;
   const puck=Math.max(df(j,'mouthPucker'),df(j,'mouthFunnel')*1.2),smile=m2('mouthSmileLeft','mouthSmileRight'),jaw=df(j,'jawOpen');p('AA_VI_10_aa',jaw*1.1*(1-Math.min(.7,puck)),.8);p('AU_18_LipPuckerer',puck*.9,1);p('AU_12_LipCornerPuller',smile*1.1,1.1);p('AU_06_CheekRaiser',smile*.5,.6);p('AU_15_LipCornerDepressor',m2('mouthFrownLeft','mouthFrownRight')*2+m2('mouthShrugLower','mouthShrugUpper')*.4,1.2);p('AU_17_ChinRaiser',df(j,'mouthShrugLower')*.8,.6);p('AU_01_InnerBrowRaiser',Math.max(df(j,'browInnerUp'),m2('browOuterUpLeft','browOuterUpRight'))*1.6,1.8);p('AU_04_BrowLowerer',m2('browDownLeft','browDownRight')*1.8,1.2);p('AK_09_EyeBlinkLeft',ss(.3,.62,df(j,'eyeBlinkLeft')-.8*df(j,'eyeLookDownLeft')),1);p('AK_10_EyeBlinkRight',ss(.3,.62,df(j,'eyeBlinkRight')-.8*df(j,'eyeLookDownRight')),1);
   if(smile<.05)x.AU_12_LipCornerPuller=Math.max(0,.25-.25*Math.min(1,(puck+jaw)*2));}T.fx.push(x);}
 /* 첫 자세(손을 올려 자리를 잡은 때)와 끝 자세 */
 const spd=f=>{let v=0;for(const s of Object.keys(S)){const i=f-S[s].a;if(i<1||i>=S[s].L-1){v=9;continue;}v=Math.max(v,Math.hypot(S[s].P[i+1][0]-S[s].P[i-1][0],S[s].P[i+1][1]-S[s].P[i-1][1])/2);}return v;};
 const hi=f=>Math.max(...Object.keys(S).map(s=>{const i=f-S[s].a;return i<0||i>=S[s].L?-2:S[s].P[i][1];}));let f1=a0,f2=b0;const top=Math.max(...Array.from({length:b0-a0+1},(_,i)=>hi(a0+i)));void top;
 for(let f=a0+2;f<(a0+b0)/2;f++)if(hi(f)>-.75&&(spd(f)<.03||(spd(f)<=spd(f-1)&&spd(f)<=spd(f+1)&&spd(f)<.07))){f1=f;break;}for(let f=b0-2;f>(a0+b0)/2;f--)if(hi(f)>-.75&&(spd(f)<.03||(spd(f)<=spd(f-1)&&spd(f)<=spd(f+1)&&spd(f)<.07))){f2=f;break;}
 T.hd={};T.nf={};for(const s of SD){const X=S[s];T.nf[s]=T[s].map((_,i)=>{const k=i-lead-(X?X.a-a0:0);return X&&X.nf&&k>=0&&k<X.L&&X.nw[k]?X.nf[k]:null;});T.hd[s]=T[s].map((_,i)=>{const k=i-lead-(X?X.a-a0:0);return X&&X.th&&k>=0&&k<X.L&&X.th[k]?X.tj[k]:0;});}T.marks=[lead+f1-a0,Math.min(N-tail-1,lead+f2-a0+2)];Object.assign(info,{a:a0-lead,N,err:Object.fromEntries(Object.entries(G).map(([s,h])=>[s,+h.err.toFixed(3)])),gap:Object.fromEntries(Object.entries(S).map(([s,h])=>[s,[h.gap,+h.miss.toFixed(2)]])),use:SD.map(s=>names[s].size?1:0),pd:pri?SD.map(s=>S[s]?+pct(pri[s].slice(S[s].a,S[s].b).filter(Boolean).map(x=>x.d),.6).toFixed(2):0):null});
 if(process.env.DT)console.log(Object.keys(S).map(k=>k+' '+S[k].t.map((t,i)=>i%4?'':t.toFixed(1)+'/'+S[k].z[i].toFixed(2)).join(' ')).join('\n'));return{T,info,V,S,G};}
/* 손이 거의 멈춘 때는 영상 읽기의 잔떨림을 더 고르게, 빠르게 움직일 때는 그대로 */
export function still(T){const N=T.R.length;for(const s of SD){const Z=T[s];if(!Z.some(Boolean))continue;const NU=E.NEUTRAL[s],X=Z.map(x=>x||{p:NU.p,n:NU.n,f:NU.f,s:E.SHAPES.relaxed}),q=X.map(x=>orientOf(x.n,x.f)),P=X.map(x=>x.p),H=X.map(x=>x.s),p1=smooth(P,1.5),q1=smoothQ(q,1.8),v=smooth(P.map((_,i)=>{const a=Math.max(0,i-1),b=Math.min(N-1,i+1);return(Math.hypot(...[0,1,2].map(c=>p1[b][c]-p1[a][c]))+qd(q1[a],q1[b])*.1)/2;}),1.5),p3=smooth(P,3),q3=smoothQ(q,3),h3=smooth(H,2.6);
  for(let i=0;i<N;i++)if(Z[i]){const w=ss(.028,.01,v[i]),q0=u.slerp(q[i],q3[i],w);Z[i]={...Z[i],p:mix(P[i],p3[i],w),s:mix(H[i],h3[i],Math.max(.35,w)),n:qr(q0,[0,0,1]),f:qr(q0,[0,1,0])};}}
 for(const s of SD){const e=T.el[s],ok=e.map((x,i)=>x?i:-1).filter(i=>i>=0);if(ok.length<4)continue;const a=ok[0],b=ok.at(-1),G=[];let l=e[a];for(let i=a;i<=b;i++)G.push(l=e[i]||l);const g=smooth(G,2);for(let i=a;i<=b;i++)if(e[i])e[i]=[g[i-a][0],g[i-a][1],e[i][2]];}}
/* 두 손이 서로 뚫고 지나가지 않게 떼어 놓음: 만들어 본 결과에서 겹친 곳을 찾아 가장 짧은 쪽으로 옮김 */
const BN=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
const sgd=(p1,q1,p2,q2)=>{const d1=E.sub(q1,p1),d2=E.sub(q2,p2),r=E.sub(p1,p2),a=E.dot(d1,d1),e=E.dot(d2,d2),f=E.dot(d2,r),c=E.dot(d1,r),b=E.dot(d1,d2),dn=a*e-b*b;let s=dn>1e-9?clamp((b*f-c*e)/dn,0,1):0,t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a,0,1);}else if(t>1){t=1;s=clamp((b-c)/a,0,1);}return E.len(E.sub(E.add(p1,E.mul(d1,s)),E.add(p2,E.mul(d2,t))));};
const gapOf=(A,B,v)=>{let m=9;const P=A.map(x=>E.add(x,v));for(const [a,b] of BN)for(const [c,d] of BN){if(Math.abs(P[a][0]-B[c][0])>.3||Math.abs(P[a][1]-B[c][1])>.3)continue;const x=sgd(P[a],P[b],B[c],B[d]);if(x<m)m=x;}return m;};
export function apart(T,word,need=.036){let worst=0;for(let it=0;it<2;it++){const F=E.follow(T,word),N=T.R.length,g=new Array(N).fill(9);for(let i=8;i<N-8;i++)if(T.R[i]&&T.L[i]){const a=F[i].right,b=F[i].left;if(E.len(E.sub(a[9],b[9]))<.6)g[i]=gapOf(a,b,[0,0,0]);}
  const mv=Array.from({length:N},()=>[0,0,0]);let any=0;for(let i=0;i<N;i++){if(g[i]>=need-.006)continue;let j=i;while(j<N-1&&(g[j+1]<need-.006||(j+2<N&&g[j+2]<need-.006)))j++;
    const fr=[];const st=Math.max(1,Math.floor((j-i+1)/8));for(let f=i;f<=j;f+=st)fr.push(f);const pc=f=>{const a=F[f].right,b=F[f].left;return E.norm(E.sub(E.mix(a[0],a[9],.6),E.mix(b[0],b[9],.6)));},c0=pc(Math.max(8,i-2));const nr=f=>{const a=F[f].right;return E.norm(E.cross(E.sub(a[5],a[0]),E.sub(a[17],a[0])));},nl=f=>{const a=F[f].left;return E.norm(E.cross(E.sub(a[5],a[0]),E.sub(a[17],a[0])));};
    let best=null;for(const D of [f=>c0,pc,nr,f=>E.mul(nr(f),-1),nl,f=>E.mul(nl(f),-1)]){const S=[];let t=0;for(const f of fr){const d=D(f);let s=0;while(s<.24&&gapOf(F[f].right,F[f].left,E.mul(d,s))<need)s+=.02;S.push([f,s,d]);t+=s;}t/=fr.length;if(!best||t<best.t-.004)best={t,S};}
    if(best.t<.17){any=1;const S=best.S;for(let f=i;f<=j;f++){let k=0;while(k<S.length-1&&S[k+1][0]<=f)k++;const a=S[k],b=S[Math.min(k+1,S.length-1)],w=b[0]>a[0]?(f-a[0])/(b[0]-a[0]):0;mv[f]=E.mix(E.mul(a[2],a[1]),E.mul(b[2],b[1]),w);}}worst=Math.max(worst,best.t);i=j;}
  if(!any)break;const ms=smooth(mv,2).map((v,i)=>E.len(v)>E.len(mv[i])?v:mv[i]),m2=smooth(ms,1);for(let i=0;i<N;i++)if(E.len(m2[i])>1e-3&&T.R[i]&&T.L[i]){const hi=x=>ss(.15,.35,x.p[1]),wr=clamp(.5+(hi(T.L[i])-hi(T.R[i]))*.5,0,1);T.R[i]={...T.R[i],p:E.add(T.R[i].p,E.mul(m2[i],wr))};T.L[i]={...T.L[i],p:E.sub(T.L[i].p,E.mul(m2[i],1-wr))};}}
 return worst;}
const palmQ2=(h,s)=>{const f=E.norm(E.sub(h[9],h[0]));let n=E.cross(E.sub(h[5],h[0]),E.sub(h[17],h[0]));if(s==='L')n=E.mul(n,-1);return orientOf(E.norm(E.sub(n,E.mul(f,E.dot(n,f)))),f);};
/* 머리에 닿는 손끝: 만들어 본 손끝이 머리에서 떠 있으면 그만큼 다가가게 */
export function headTouch(T,word){const N=T.R.length,P0={R:T.R.map(x=>x&&x.p),L:T.L.map(x=>x&&x.p)};let out=0;if(!T.hd||!SD.some(s=>T.hd[s].some(Boolean)||T.nf[s].some(Boolean)))return 0;const A2=[.605,.5].map(h=>{const y=lin(FACEK.y,h);return[0,y,E.frontZ(0,y)];});
 for(let it=0;it<3;it++){const F=E.follow(T,word);out=0;for(const [s,k] of [['R','right'],['L','left']]){if(!T.hd[s].some(Boolean)&&!T.nf[s].some(Boolean))continue;
   const mv=T.hd[s].map((j,i)=>{const nn=T.nf[s][i];if(!j&&nn){const a=T.head[i],b=T.body[i],c=E.headTransform(A2[nn[3]],{nod:a[0],shake:a[1],tilt:a[2]}),q=F[i][k][nn[2]],dx=c[0]+b.x+nn[4]*.74-q[0],dy=0,zz=Math.max(0,q[2]-c[2]-.05);out=Math.max(out,Math.hypot(dx,dy));return[clamp(dx,-.12,.12),clamp(dy,-.12,.12),-Math.min(.12,zz)*.6,1];}if(!j)return[0,0,0,0];const a=T.head[i],b=T.body[i],T0=c=>E.headTransform(c,{nod:a[0],shake:a[1],tilt:a[2]}),t0=T0([0,0,0]),t=[t0[0]+b.x,t0[1]+b.y,t0[2]],m=[[1,0,0],[0,1,0],[0,0,1]].map(e=>T0(e).map((x,c)=>x-t0[c])),q=F[i][k][j],d=q.map((x,c)=>x-t[c]),l=m.map(e=>e[0]*d[0]+e[1]*d[1]+e[2]*d[2]),r=E.bodyDist(l,false);out=Math.max(out,r.d);const z=clamp(r.d-.01,-.05,.2);return[...[0,1,2].map(c=>-(m[0][c]*r.g[0]+m[1][c]*r.g[1]+m[2][c]*r.g[2])*z),1];});
   const g=smooth(mv,4);for(let i=0;i<N;i++)if(T[s][i]&&g[i][3]>.02){const w=ss(0,.75,g[i][3])/g[i][3];T[s][i]={...T[s][i],p:T[s][i].p.map((x,c)=>{const p0=P0[s][i][c],y=x+g[i][c]*w,m=c<2?.1:T.deep||.3;return clamp(y,p0-m,p0+m);})};}}
  if(out<.03)break;}
 return out;}
/* 만들어 본 손이 한 장면에 홱 튀는 곳은 그 앞뒤의 방향과 자리를 더 부드럽게 */
export function calm(T,word,lim=.11){let left=0;for(let it=0;it<7;it++){const F=E.follow(T,word),N=T.R.length;let any=0;left=0;for(const [s,k] of [['R','right'],['L','left']]){const w=new Array(N).fill(0);for(let i=1;i<N-1;i++){let a=0;for(const j of [0,9,12])a=Math.max(a,Math.hypot(...[0,1,2].map(c=>F[i+1][k][j][c]-2*F[i][k][j][c]+F[i-1][k][j][c])));if(a>lim){any=1;left=Math.max(left,a);for(let e=-7;e<=7;e++)if(w[i+e]!==undefined)w[i+e]=Math.max(w[i+e],Math.min(1,(8-Math.abs(e))/4));}}
   if(!w.some(Boolean))continue;const NU=E.NEUTRAL[s],Z=T[s].map(x=>x||{p:NU.p,n:NU.n,f:NU.f,s:E.SHAPES.relaxed,m:E.HAND_MARGIN}),q=Z.map(x=>orientOf(x.n,x.f)),sg=1.8+it*.6,q2=smoothQ(q,sg),p2=smooth(Z.map(x=>x.p),1.2+it*.3),h2=smooth(Z.map(x=>x.s),1.5);
   if(it>=2){let mx=0,c=0;for(let i=1;i<N-1;i++){let a=0;for(const j of [0,9,12])a=Math.max(a,Math.hypot(...[0,1,2].map(e=>F[i+1][k][j][e]-2*F[i][k][j][e]+F[i-1][k][j][e])));if(a>mx){mx=a;c=i;}}
    // 할 수 없는 방향을 지나가다 뒤집힌 곳: 앞뒤의 편한 방향 사이를 곧장 이음
    const g=5+it,a0=Math.max(0,c-g),b0=Math.min(N-1,c+g),rq=f=>palmQ2(F[f][k],s),A=rq(a0),B=rq(b0);for(let i=a0;i<=b0;i++)if(T[s][i]){const z=(i-a0)/(b0-a0),e=u.slerp(A,B,z*z*(3-2*z)),v=Math.min(1,Math.min(i-a0,b0-i)/2),qq=u.slerp(q[i],e,v);T[s][i]={...T[s][i],p:mix(Z[i].p,p2[i],w[i]),n:qr(qq,[0,0,1]),f:qr(qq,[0,1,0])};}continue;}
   for(let i=2;i<N-2;i++)if(w[i]&&T[s][i]){const qq=u.slerp(q[i],q2[i],w[i]);T[s][i]={...T[s][i],p:mix(Z[i].p,p2[i],w[i]),s:mix(Z[i].s,h2[i],w[i]),n:qr(qq,[0,0,1]),f:qr(qq,[0,1,0])};}}
  if(!any)break;}return left;}
export async function make(id,out,o){const b=await build(id,o);if(!b.T)return b;const word=b.info.word;if(o?.still!==0)still(b.T);if(b.S.R&&b.S.L)b.info.ap=+apart(b.T,word).toFixed(2);if(o?.hd!==0)b.info.hd=+headTouch(b.T,word).toFixed(2);b.info.cm=+calm(b.T,word).toFixed(2);const r=await M.ask('follow',{id:'mina',word,track:b.T});if(!r.motion.frames)throw new Error('빈 동작');fs.writeFileSync(out+'/'+id+'.json',M.pack(r.motion));b.info.f=r.motion.frames;b.info.map=r.map;return b;}
if(process.argv[1].endsWith('follow.mjs')){const [,,out,...L]=process.argv;fs.mkdirSync(out,{recursive:true});for(const x of L){const id=ID.get(x)||x;try{const b=await make(id,out);fs.writeFileSync(out+'/'+id+'.at',JSON.stringify(b.info?b.info:{why:b.why}));console.log(WD.get(id),b.why||JSON.stringify({...b.info,map:undefined}));}catch(e){console.log(WD.get(id),'실패',e.stack.split('\n').slice(0,3).join(' '));}}}
