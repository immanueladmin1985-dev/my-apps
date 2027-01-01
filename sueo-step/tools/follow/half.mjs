/* node half.mjs <동작 폴더> <새 폴더> [낱말…] : 중지를 세운 손(산, 형, 오빠…)에서 검지 뿌리만 세워 '반만 접은' 모양으로. 다른 뼈는 그대로 둠 */
import fs from 'node:fs';import * as THREE from '../../vendor/three/three.module.min.js';
import {pack,unpack} from '../avatar-node.mjs';
const [,,src,out,...L]=process.argv,ID=new Map(fs.readFileSync(process.env.IDS||'allids','utf8').split('\n').filter(l=>l.includes('=')).map(l=>[l.split('=')[0],l.split('/').pop().trim()]));
const B=JSON.parse(fs.readFileSync(new URL('../../avatar/our/rig.json',import.meta.url),'utf8')).bones,nb=B.length,Q=(m,i,n)=>{const a=(i*nb+B.indexOf(n))*4;return new THREE.Quaternion(m.q[a],m.q[a+1],m.q[a+2],m.q[a+3]).normalize();};
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/* 굽힌 만큼: 편 손가락의 둘째 마디는 거의 안 돌아가 있음 */
const bend=q=>2*Math.acos(Math.min(1,Math.abs(q.w)));
fs.mkdirSync(out,{recursive:true});
for(const w of L){const id=ID.get(w);if(!id){console.log('없음',w);continue;}const m=unpack(fs.readFileSync(`${src}/${id}.json`,'utf8')),s0=[];
 for(const s of 'RL'){const f=(i,k)=>bend(Q(m,i,`${s}_Finger${k}`));let W=Array.from({length:m.frames},(_,i)=>ss(.75,.35,f(i,21))*ss(.8,1.35,f(i,11))*ss(.8,1.35,f(i,31))*ss(.7,1.2,f(i,41))*ss(.7,1.1,f(i,1)));
  W=W.map((_,i)=>{let t=0,c=0;for(let j=-3;j<=3;j++){const g=4-Math.abs(j);t+=(W[Math.max(0,Math.min(m.frames-1,i+j))])*g;c+=g;}return t/c;});
  let n=0;const K=+(process.env.K||.1);for(let i=0;i<m.frames;i++){if(W[i]<.01)continue;n++;const q=Q(m,i,s+'_Finger1'),mid=Q(m,i,s+'_Finger2'),a=(i*nb+B.indexOf(s+'_Finger1'))*4,big=Math.max(...m.q.slice(i*nb*4,i*nb*4+4).map(Math.abs));
   /* 세운 중지의 뿌리 쪽으로 60% 돌림 */
   const t=q.clone().slerp(mid,(1-K)*W[i]),l=Math.hypot(m.q[a],m.q[a+1],m.q[a+2],m.q[a+3]);[t.x,t.y,t.z,t.w].forEach((v,c)=>{m.q[a+c]=Math.round(v*l);});}
  if(n)s0.push(s+n);}
 fs.writeFileSync(`${out}/${id}.json`,pack(m));if(src!==out&&fs.existsSync(`${src}/${id}.at`))fs.copyFileSync(`${src}/${id}.at`,`${out}/${id}.at`);console.log(w,id,s0.join(' ')||'해당 없음');}
process.exit()
