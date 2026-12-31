// elb.mjs 폴더 목록 k n : 위팔이 얼마나 들렸는지(도, 0=아래로 늘어뜨림, 90=수평)를 영상과 견줌
import fs from 'node:fs';const T=new URL('../',import.meta.url).href;const D=await import(T+'avatar-draw.mjs');const{unpack}=await import(T+'avatar-node.mjs');const p=await D.person('mina');
import {load} from './follow.mjs';
const [,,d,L,k,n]=process.argv,nm=Object.fromEntries(fs.readFileSync('allids','utf8').trim().split('\n').map(l=>[l.split('/').pop(),l.split('=')[0]]));
const DS=[d,'d17','d16','d15','d14','d13b','d13','d12','cur9','d9','c10','c9','c8','c5','c7','c3','b7','b6','fin'];
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:NaN;};
for(const id of fs.readFileSync(L,'utf8').trim().split('\n').filter((_,i)=>i%n==k)){try{
 const m=unpack(fs.readFileSync(`${d}/${id}.json`,'utf8'));let at=null;for(const q of DS){const f=`${q}/${id}.at`;if(fs.existsSync(f)){at=JSON.parse(fs.readFileSync(f,'utf8'));if(Math.abs(at.N-m.frames)<=1)break;}}
 if(!at){console.log(JSON.stringify({id,err:'at'}));continue;}
 const r=load(id),A=r.w&&r.h?r.w/r.h:(r.width/r.height||16/9),mp=at.map;const inv=j=>{let i=0;while(i<mp.length-1&&mp[i]<j)i++;return i;};
 const o={id,w:nm[id]};
 for(const s of 'RL'){const S=s==='R'?12:11,E=s==='R'?14:13;const P=r.frames.map(f=>f.pose||f.p);const len=P.map(q=>q?Math.hypot((q[E][0]-q[S][0])*A,q[E][1]-q[S][1]):0).sort((a,b)=>a-b),L1=len[Math.floor(len.length*.93)];
  const X=[];for(let i=m.ab[0];i<=m.ab[1];i+=3){const f=Math.round(at.a+inv(i)),q=P[Math.max(0,Math.min(P.length-1,f))];if(!q||(q[E][3]??1)<.5)continue;D.pose(p,m,i);const w=D.joint(p,s+'_Hand'),sh=D.joint(p,s+'_UpperArm'),e=D.joint(p,s+'_Forearm');if(w[1]<-.75)continue;const l=Math.hypot(...e.map((v,c)=>v-sh[c]));
   const va=Math.acos(Math.max(-1,Math.min(1,(q[E][1]-q[S][1])/L1)))*57.3,aa=Math.acos((sh[1]-e[1])/l)*57.3;X.push([aa,va,w[1]]);}
  if(X.length>2){const df=X.map(x=>x[0]-x[1]);o[s]=[Math.round(med(X.map(x=>x[0]))),Math.round(med(X.map(x=>x[1]))),Math.round(med(df)),Math.round(Math.max(...df)),Math.round(Math.min(...df)),X.length];}}
 console.log(JSON.stringify(o));}catch(e){console.log(JSON.stringify({id,err:e.message.slice(0,80)}));}}
process.exit()
