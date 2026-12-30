/* 사용자가 직접 보고 괜찮다고 한 수어(keep.json)가 그 뒤에 바뀌지 않았는지 봅니다. 동작을 올리기 전에 꼭 돌립니다.
   node keep.mjs            : 바뀐 낱말이 있으면 이름을 적고 1로 끝남
   node keep.mjs add 낱말=번호... : 새로 괜찮다고 한 낱말을 지금 모습으로 적어 둠 */
import fs from 'node:fs';import crypto from 'node:crypto';
const J=new URL('./keep.json',import.meta.url),dir=new URL('../../avatar/motions/mina/',import.meta.url);
const K=fs.existsSync(J)?JSON.parse(fs.readFileSync(J,'utf8')):{},sum=id=>crypto.createHash('sha1').update(fs.readFileSync(new URL(id+'.json',dir))).digest('hex').slice(0,12);
const [,,cmd,...L]=process.argv;
if(cmd==='add'){for(const x of L){const [w,id]=x.split('=');K[w]=[id,sum(id)];}fs.writeFileSync(J,JSON.stringify(K,null,1)+'\n');}
const bad=Object.entries(K).filter(([,[id,s]])=>sum(id)!==s).map(x=>x[0]);
console.log('괜찮다고 한 수어',Object.keys(K).length,'개,',bad.length?'바뀜: '+bad.join(' '):'바뀐 것 없음');process.exit(bad.length?1:0);
