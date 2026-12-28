/* 낱말의 장면 목록으로 아바타 동작 파일을 만듭니다(개발용).
   쓰는 법: node tools/avatar-make.mjs <장면 목록.json> <만들 폴더> [--who mina] [낱말...]
     장면 목록 = { '낱말': [장면, ...] } (studio/words.json 의 '낱말' 과 같은 꼴, 쓰는 말은 studio/kit/vocab.js 참고)
     파일 이름은 js/items.js 의 영상 번호, 없으면 --ids 낱말=번호 줄이 적힌 파일에서 찾습니다. */
import fs from 'node:fs';
import path from 'node:path';
import { ask, pack, items } from './avatar-node.mjs';
const arg = process.argv.slice(2), opt = n => { const i = arg.indexOf(n); return i < 0 ? '' : arg.splice(i, 2)[1]; };
const id = opt('--who') || 'mina', ids = opt('--ids'), [src, out, ...only] = arg, words = JSON.parse(fs.readFileSync(src, 'utf8')), by = new Map(items().map(i => [i.w, i.v.split('/').pop()]));
if (ids) fs.readFileSync(ids, 'utf8').trim().split('\n').forEach(l => { const [w, v] = l.split('='); by.set(w, v.split('/').pop()); });
fs.mkdirSync(out, { recursive: true }); await ask('open', { id });
for (const w of only.length ? only : Object.keys(words)) {
  try {
    const { keys } = await ask('read', { id, word: w, keys: words[w] }), { motion, rows } = await ask('make', { id, word: w, keys }); fs.writeFileSync(path.join(out, by.get(w) + '.json'), pack(motion));
    console.log(w, by.get(w), motion.frames + '장면', '손목', rows.map(r => Math.max(...Object.values(r).map(h => h.bend))).join(','));
  } catch (e) { console.log(w, '만들지 못함', String(e.message).split('\n')[0]); process.exitCode = 1; }
}
