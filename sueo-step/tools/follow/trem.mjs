/* node trem.mjs 입력폴더 출력폴더 낱말=번호:처음-끝[:최소길이] ... : 두 주먹을 떠는 동작을 넣음. 다 만든 동작에서 위팔만 잘게 흔들고, 머무는 때가 짧으면 늘림 */
import fs from 'node:fs';const T=fs.existsSync('/home/user/my-apps/sueo-step/tools/avatar-draw.mjs')&&!import.meta.url.includes('/tools/follow/')?'/home/user/my-apps/sueo-step/tools/':new URL('../',import.meta.url).href;
const D=await import(T+'avatar-draw.mjs'),{unpack,pack}=await import(T+'avatar-node.mjs'),THREE=await import(new URL('../vendor/three/three.module.min.js',T.startsWith('file')?T:'file://'+T).href);const p=await D.person('mina');
const [,,IN,OUT,...L]=process.argv,PER=5,AMP=+(process.env.AMP||.05);
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
for(const x of L){const [w,id,r,len=18]=x.split(/[=:]/),[a,b]=r.split('-').map(Number),m=unpack(fs.readFileSync(`${IN}/${id}.json`,'utf8'));
 const B=m.q.length/m.frames,F=m.fxNames.length,N=m.frames,g=Math.max(1,len/(b-a)),W=[];
 for(let t=0;t<N-1;){W.push(t);const k=t>=a-1&&t<=b?1/g:1;t+=k;}W.push(N-1);
 const n=W.length,q=new Int16Array(n*B),fx=new Uint8Array(n*F),pp=[];const qa=Q(),qb=Q();
 W.forEach((t,i)=>{const f=Math.floor(t),h=Math.min(N-1,f+1),k=t-f;for(let c=0;c<B;c+=4){qa.set(m.q[f*B+c],m.q[f*B+c+1],m.q[f*B+c+2],m.q[f*B+c+3]).normalize();qb.set(m.q[h*B+c],m.q[h*B+c+1],m.q[h*B+c+2],m.q[h*B+c+3]).normalize();qa.slerp(qb,k);[qa.x,qa.y,qa.z,qa.w].forEach((v,e)=>{q[i*B+c+e]=Math.round(v*32767);});}
  for(let c=0;c<F;c++)fx[i*F+c]=Math.round(m.fx[f*F+c]*(1-k)+m.fx[h*F+c]*k);for(let c=0;c<3;c++)pp.push(+(m.p[f*3+c]*(1-k)+m.p[h*3+c]*k).toFixed(5));});
 const at=t=>{const j=W.findIndex(v=>v>=t);return j<0?n-1:j;},a1=at(a),b1=at(b),o={...m,frames:n,q,fx,p:pp,ab:m.ab&&m.ab.map(at)};
 const ix=s=>m.bones?m.bones.indexOf(s+'_UpperArm'):p.bones.findIndex(z=>z.name===s+'_UpperArm');
 for(let i=a1;i<=b1;i++){const e=Math.min(1,(i-a1+1)/3,(b1-i+1)/3),ph=Math.sin(2*Math.PI*(i-a1)/PER)*AMP*e;D.pose(p,o,i);p.root.updateMatrixWorld(true);
  for(const s of 'RL'){const arm=p.node[s+'_UpperArm'],va=arm.getWorldPosition(V()),vb=p.node[s+'_Finger2'].getWorldPosition(V()).sub(va),vc=vb.clone().add(new THREE.Vector3((s==='R'?-1:1)*ph,ph*.35,0)).setLength(vb.length()),rq=Q().setFromUnitVectors(vb.clone().normalize(),vc.normalize()),wq=arm.parent.getWorldQuaternion(Q()),u=arm.quaternion.clone().premultiply(wq.clone().invert().multiply(rq).multiply(wq)).normalize(),c=ix(s)*4;
   [u.x,u.y,u.z,u.w].forEach((v,k)=>{q[i*B+c+k]=Math.round(v*32767);});}}
 fs.writeFileSync(`${OUT}/${id}.json`,pack(o));if(process.env.INV)fs.writeFileSync(`${OUT}/${id}.inv`,JSON.stringify(Array.from({length:N},(_,t)=>at(t))));console.log(w,N,'→',n,'떠는 때',a1,b1,'ab',m.ab,o.ab);}
process.exit();
