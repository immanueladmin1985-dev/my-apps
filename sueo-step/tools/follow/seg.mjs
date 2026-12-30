// node seg.mjs 목록 k n : 손 모양이 바뀌는 때. 낱말, 손, 모양 차례, 바뀌는 장면, 활동 구간
import fs from 'node:fs';import * as M from './mocap.mjs';import {build,still,calm,apart,headTouch,WD} from './follow.mjs';import {bold} from './bold.mjs';import {FIX} from './fixes.mjs';const [,,L,k,n]=process.argv;
for(const id of fs.readFileSync(L,'utf8').trim().split('\n').filter((_,i)=>i%n==k)){try{const w=WD.get(id),b=await build(id,{});still(b.T);if(b.S.R&&b.S.L)apart(b.T,w);headTouch(b.T,w);calm(b.T,w);await bold(b,id,{});const o={id,w,m:b.T.marks,N:b.T.R.length,fix:!!FIX[w]};
const {keys}=await M.ask('read',{id:'mina',word:b.info.word,keys:b.WORDS||undefined}).catch(()=>({}));
for(const s of ['R','L'])if(b.info.log[s]){o[s]=b.info.log[s];o['t'+s]=b.info.log['때'+s];}console.log(JSON.stringify(o));}catch(e){console.log(JSON.stringify({id,err:e.message.slice(0,80)}));}}
