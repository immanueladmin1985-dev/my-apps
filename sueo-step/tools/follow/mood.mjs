/* node mood.mjs <전 폴더> <새 폴더> <표정목록.json> : 손 움직임은 그대로 두고 얼굴 표정만 덧입힘. 목록 = {낱말: 표정이름 또는 [이름,세기]} */
import fs from 'node:fs';import {MOODS,mood} from './fixes.mjs';
const {pack,unpack}=await import('../avatar-node.mjs');
const [,,src,out,list]=process.argv,ID=new Map(fs.readFileSync('allids','utf8').split('\n').filter(l=>l.includes('=')).map(l=>[l.split('=')[0],l.split('/').pop().trim()]));fs.mkdirSync(out,{recursive:true});
const q=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};let n=0;
for(const [w,v] of Object.entries(JSON.parse(fs.readFileSync(list,'utf8')))){const id=ID.get(w.replace(/ /g,'_'));if(!id){console.log('없음',w);continue;}const m=unpack(fs.readFileSync(`${src}/${id}.json`,'utf8')),N=m.frames,F=m.fxNames.length,[k,s=1]=[].concat(v),M=MOODS[k];if(!M){console.log('표정?',w,k);continue;}
 const R=Array.from({length:N},(_,i)=>{const f={};m.fxNames.forEach((a,j)=>{f[a]=m.fx[i*F+j]/150;});return mood(f,M,s*q((i-5)/11)*q((N-4-i)/11));});
 const S=[...new Set(R.flatMap(r=>Object.keys(r)))].filter(a=>R.some(r=>(r[a]||0)>.01)),X=new Uint8Array(N*S.length);R.forEach((r,i)=>S.forEach((a,j)=>{X[i*S.length+j]=Math.max(0,Math.min(255,Math.round((r[a]||0)*150)));}));m.fxNames=S;m.fx=X;fs.writeFileSync(`${out}/${id}.json`,pack(m));if(src!==out&&fs.existsSync(`${src}/${id}.at`))fs.copyFileSync(`${src}/${id}.at`,`${out}/${id}.at`);n++;}
console.log(n,'개');
