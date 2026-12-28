/* 아바타 동작 만들기 도구(studio/work.js)를 브라우저 없이 node 에서 돌리기 위한 준비(개발용).
   화면이 없는 곳에서 낱말을 여러 개 만들고 점검할 때 씁니다. 앱에서는 쓰지 않습니다. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = globalThis.fetch;
globalThis.fetch = async (u, o) => { u = String(u); if (!u.startsWith('file:')) return web(u, o); const f = fileURLToPath(u.split('?')[0]); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); };
globalThis.self = globalThis;
let no = 0; const wait = new Map();
globalThis.postMessage = m => { const p = wait.get(m.no); wait.delete(m.no); if (m.err) p[1](new Error(m.err)); else p[0](m.v); };
await import(pathToFileURL(path.join(ROOT, 'studio/work.js')));
const run = globalThis.onmessage; delete globalThis.onmessage;
/* job: 'read' | 'make' | 'shapes' (studio/work.js 의 jobs 와 같음). 한 프로세스에서는 인물 하나만 씁니다. */
export const ask = (job, arg) => new Promise((ok, bad) => { wait.set(++no, [ok, bad]); run({ data: { no, job, arg } }); });
export const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
/* 앱의 동작 파일(avatar/motions/<인물>/*.json)과 같은 꼴의 글자로 */
export const pack = m => JSON.stringify({ ...m, q: b64(m.q), fx: b64(m.fx) });
export const unpack = t => { const w = typeof t === 'string' ? JSON.parse(t) : t, by = s => { const b = Buffer.from(s, 'base64'); return new Uint8Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }; w.q = new Int16Array(by(w.q).buffer); w.fx = by(w.fx); return w; };
export function items() { const s = fs.readFileSync(path.join(ROOT, 'js/items.js'), 'utf8'); return new Function(s + '\nreturn ITEMS;')(); }
