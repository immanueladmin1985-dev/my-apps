// 손이 한 장면에 너무 많이 돌아가는 곳만 시간을 늘려 준다. b: 구운 동작 {names,q,p,fx}
const g=(p,q)=>2*Math.acos(Math.min(1,Math.abs(p.reduce((s,v,j)=>s+v*q[j],0))))*180/Math.PI;
export function warp(b,lim=19){const F=b.q.length,ks=['L_Forearm','R_Forearm','L_Hand','R_Hand'].map(k=>({L_Hand:'leftHand',R_Hand:'rightHand',L_Forearm:'leftLowerArm',R_Forearm:'rightLowerArm'}[k])).map(k=>b.names.indexOf(k)*4);if(ks.some(i=>i<0))throw 'bones';
 let c=[];for(let f=1;f<F;f++)c.push(Math.max(1,...ks.map(i=>g(b.q[f-1].slice(i,i+4),b.q[f].slice(i,i+4))/lim)));
 if(Math.max(...c)<=1)return b;
 // 앞뒤로 부드럽게: 이웃의 값이 천천히 줄어들게 하고 살짝 고른다
 for(let k=1;k<c.length;k++)c[k]=Math.max(c[k],1+(c[k-1]-1)*.6);for(let k=c.length-2;k>=0;k--)c[k]=Math.max(c[k],1+(c[k+1]-1)*.6);
 const t=[0];for(const x of c)t.push(t[t.length-1]+x);const T=t[F-1],N=Math.round(T);const o={...b,q:[],p:[],fx:[],map:t.map(x=>x*N/T)};let j=0;
 for(let n=0;n<=N;n++){const x=n*T/N;while(j<F-2&&t[j+1]<x)j++;const u=Math.min(1,Math.max(0,(x-t[j])/(t[j+1]-t[j]))),A=b.q[j],B=b.q[j+1],q=[];
  for(let i=0;i<A.length;i+=4){let d=0;for(let k=0;k<4;k++)d+=A[i+k]*B[i+k];const s=d<0?-1:1;const r=[0,1,2,3].map(k=>A[i+k]*(1-u)+s*B[i+k]*u),L=Math.hypot(...r);q.push(...r.map(v=>v/L))}
  o.q.push(q);o.p.push(b.p[j].map((v,i)=>+(v*(1-u)+b.p[j+1][i]*u).toFixed(4)));const e={};for(const k of new Set([...Object.keys(b.fx[j]),...Object.keys(b.fx[j+1])]))e[k]=(b.fx[j][k]||0)*(1-u)+(b.fx[j+1][k]||0)*u;o.fx.push(e)}
 return o}
