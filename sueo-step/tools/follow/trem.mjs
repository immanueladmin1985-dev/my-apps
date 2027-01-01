/* node trem.mjs 입력폴더 출력폴더 낱말=번호:처음:벌림,오므림,폭[,벌림,오므림,폭…][:늘릴 장수[:높이맞춤처음-끝[^올림]]]
   두 주먹을 안쪽으로 모았다가 다시 벌려 모으는 동작(춥다, 북도 등)을 다 만든 동작에 넣음.
   '처음'은 주먹이 처음 모인 장면, '벌림'과 '오므림'은 걸리는 장면 수, '폭'은 두 손 사이가 벌어지는 크기(100 = 1).
   사전 영상에서 잰 횟수와 폭을 그대로 씀. 잘게 떨게 하지 않음. '늘릴 장수'는 머무는 때가 짧은 낱말에서 처음 장면을 붙들어 둠.
   '높이맞춤'은 두 주먹의 높이가 영상과 달리 어긋난 장면에서 두 손을 가운데 높이로 맞춤(넣기 전 장면 번호). '^올림'은 두 손을 함께 올리는 크기(100 = 1). '벌림,오므림,폭' 자리에 - 를 적으면 높이만 맞춤 */
import fs from 'node:fs';const T=fs.existsSync('/home/user/my-apps/sueo-step/tools/avatar-draw.mjs')&&!import.meta.url.includes('/tools/follow/')?'/home/user/my-apps/sueo-step/tools/':new URL('../',import.meta.url).href;
const D=await import(T+'avatar-draw.mjs'),{unpack,pack}=await import(T+'avatar-node.mjs'),THREE=await import(new URL('../vendor/three/three.module.min.js',T.startsWith('file')?T:'file://'+T).href);const p=await D.person('mina');
const [,,IN,OUT,...L]=process.argv,V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
for(const x of L){const [w,id,a0,pat,ins=0,lev]=x.split(/[=:]/),a=+a0,P=pat==='-'?[]:pat.split(',').map(Number),m=unpack(fs.readFileSync(`${IN}/${id}.json`,'utf8'));
 const B=m.q.length/m.frames,F=m.fxNames.length,N=m.frames,W=[];
 /* 처음 장면 앞뒤로 아주 느리게 지나가게 해서 장수를 늘림 */
 for(let t=0;t<N;t++){W.push(t);if(t===a)for(let k=1;k<=+ins;k++)W.push(a+k/(+ins+1));}
 const n=W.length,q=new Int16Array(n*B),fx=new Uint8Array(n*F),pp=[],qa=Q(),qb=Q();
 W.forEach((t,i)=>{const f=Math.floor(t),h=Math.min(N-1,f+1),k=t-f;for(let c=0;c<B;c+=4){qa.set(m.q[f*B+c],m.q[f*B+c+1],m.q[f*B+c+2],m.q[f*B+c+3]).normalize();qb.set(m.q[h*B+c],m.q[h*B+c+1],m.q[h*B+c+2],m.q[h*B+c+3]).normalize();qa.slerp(qb,k);[qa.x,qa.y,qa.z,qa.w].forEach((v,e)=>{q[i*B+c+e]=Math.round(v*32767);});}
  for(let c=0;c<F;c++)fx[i*F+c]=Math.round(m.fx[f*F+c]*(1-k)+m.fx[h*F+c]*k);for(let c=0;c<3;c++)pp.push(+(m.p[f*3+c]*(1-k)+m.p[h*3+c]*k).toFixed(5));});
 const at=t=>{const j=W.findIndex(v=>v>=t);return j<0?n-1:j;},o={...m,frames:n,q,fx,p:pp,ab:m.ab&&m.ab.map(at)};
 const wd=new Float64Array(n);let t=a;for(let k=0;k<P.length;k+=3){const [u,d,g]=P.slice(k,k+3);for(let i=Math.ceil(t);i<=t+u+d&&i<n;i++){const e=i<=t+u?(i-t)/u:(t+u+d-i)/d;wd[i]=Math.max(wd[i],g/200*(.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,e)))));}t+=u+d;}
 /* 높이 맞춤: 앞뒤 8장에 걸쳐 서서히 */
 const lv=new Float64Array(n);const up=new Float64Array(n);if(lev){const rise=+(lev.split('^')[1]||0)/100,[u,v]=lev.split('^')[0].split('-').map(z=>at(+z)),ss=z=>{z=Math.max(0,Math.min(1,z));return z*z*(3-2*z);};for(let i=0;i<n;i++){const k=ss((i-u+8)/8)*ss((v+8-i)/8);if(k<1e-3)continue;D.pose(p,o,i);p.root.updateMatrixWorld(true);const [r,l]=['R','L'].map(z=>p.node[z+'_Finger2'].getWorldPosition(V()).y);lv[i]=(l-r)/2*k;up[i]=rise*k;}}
 const ix=s=>m.bones?m.bones.indexOf(s):p.bones.findIndex(z=>z.name===s);
 for(let i=0;i<n;i++){if(wd[i]<1e-4&&Math.abs(lv[i])<1e-4&&!up[i])continue;
  /* 반은 어깨에서, 반은 팔꿈치에서 벌림 */
  for(const [part,share] of [['UpperArm',.45],['Forearm',.55]]){D.pose(p,o,i);p.root.updateMatrixWorld(true);
   for(const s of 'RL'){const arm=p.node[`${s}_${part}`],va=arm.getWorldPosition(V()),vb=p.node[s+'_Finger2'].getWorldPosition(V()).sub(va),vc=vb.clone().add(new THREE.Vector3((s==='R'?-1:1)*wd[i]*share,((s==='R'?1:-1)*lv[i]+up[i])*share,0)).setLength(vb.length()),rq=Q().setFromUnitVectors(vb.clone().normalize(),vc.normalize()),wq=arm.parent.getWorldQuaternion(Q()),u=arm.quaternion.clone().premultiply(wq.clone().invert().multiply(rq).multiply(wq)).normalize(),c=ix(`${s}_${part}`)*4;
    [u.x,u.y,u.z,u.w].forEach((v,k)=>{q[i*B+c+k]=Math.round(v*32767);});}}}
 fs.writeFileSync(`${OUT}/${id}.json`,pack(o));if(process.env.INV)fs.writeFileSync(`${OUT}/${id}.inv`,JSON.stringify(Array.from({length:N},(_,t)=>at(t))));console.log(w,N,'→',n,'다시 벌리는 횟수',P.length/3,'ab',m.ab,o.ab);}
process.exit();
