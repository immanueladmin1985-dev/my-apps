/* node onfit.mjs <동작 폴더> 낱말… : on 으로 적은 손끝이 실제로 닿은 자리를 재어 onfit.json 을 고침(FR=1 로 bold 를 돌린 뒤) */
import fs from 'node:fs';const D=await import('../avatar-draw.mjs');const{unpack}=await import('../avatar-node.mjs');const p=await D.person('mina');
import * as M from './mocap.mjs';import {FIX,ONFIT} from './fixes.mjs';const {E}=M;
const [,,d,...W]=process.argv,ID=Object.fromEntries(fs.readFileSync(process.env.IDS||'allids','utf8').trim().split('\n').map(l=>[l.split('=')[0],l.split('/').pop().trim()])),F=ONFIT;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),L=v=>Math.hypot(...v),un=v=>v.map(x=>x/L(v)),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/* 손바닥 쪽 방향의 부호 */
const sg={};for(const s of 'RL'){const P=E.buildHand(s,[0,0,0],[0,0,1],[0,1,0],M.Vc.손모양('편손'));sg[s]=Math.sign(dot(cr(sub(P[9],P[0]),sub(P[5],P[17])),[0,0,1]));}
const rel=(s,P,O,js)=>{const o=s==='R'?'L':'R',f=sub(O[9],O[0]),x=sub(O[5],O[17]),n=un(cr(f,x)).map(v=>v*sg[o]),t=[0,1,2].map(c=>js.reduce((a,j)=>a+P[j][c],0)/js.length),v=sub(t,O[0]);
 /* v = f*k + n*h + x*sx */const h=dot(v,n),ff=dot(f,f),fx=dot(f,x),xx=dot(x,x),a=dot(v,f),b=dot(v,x),q=ff*xx-fx*fx;return[(a*xx-b*fx)/q,h,(b*ff-a*fx)/q];};
for(const w of W){const m=unpack(fs.readFileSync(`${d}/${ID[w]}.json`,'utf8')),mp=JSON.parse(fs.readFileSync(`${d}/${ID[w]}.fr`,'utf8')),o=FIX[w],out=[];let worst=0;
 for(const s of 'RL')for(const [i,[t,k]] of (o.keys[s]||[]).entries()){if(!k.on)continue;let sh,j;for(let q=i;q>=0&&(!sh||!j);q--){sh=sh||o.keys[s][q][1].sh;j=j||o.keys[s][q][1].j;}
  const fr=mp[Math.min(mp.length-1,Math.round(t))];D.pose(p,m,fr);const P=D.handPoints(p,s),O=D.handPoints(p,s==='R'?'L':'R'),u=L(sub(E.buildHand('L',[0,0,0],[0,0,1],[0,1,0],M.Vc.손모양('편손'))[9],E.buildHand('L',[0,0,0],[0,0,1],[0,1,0],M.Vc.손모양('편손'))[0]))/L(sub(O[9],O[0])),r=rel(s,P,O,[].concat(j??8));r[1]*=u;
  const e=[0,1,2].map(c=>(k.on[c]||0)-r[c]);const old=((F[w]??={})[s]??={})[i]||[0,0,0],lim=[.7,.4,1.2];F[w][s][i]=old.map((v,c)=>+Math.max(-lim[c],Math.min(lim[c],v+e[c]*.8)).toFixed(3));worst=Math.max(worst,Math.abs(e[1]),Math.abs(e[0])*.3,Math.abs(e[2])*.25);out.push(t+':'+e.map(v=>v.toFixed(2)).join(','));}
 console.log(w,worst.toFixed(2),out.join(' '));}
fs.writeFileSync(new URL('onfit.json',import.meta.url),JSON.stringify(F));process.exit();
