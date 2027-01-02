// 가상 폰 시험에서 가계부 화면을 띄운다. Firebase 대신 이 컴퓨터의 에뮬레이터에 붙인다. 이메일은 지어낸 것
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const R = path.resolve(import.meta.dirname, '../../..');
const W = process.argv[2];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const swap = {
  '/gagyebu/js/firebase-config.js': () => "window.GAGYEBU_FIREBASE = { apiKey: 'demo', authDomain: 'demo', projectId: 'demo-gagyebu', appId: 'demo', emulator: true };",
  '/gagyebu/js/store.js': s => s.replace(/st\.hook = \/.*?\$\/\.test/, 'st.hook = /^http:/.test')
};
const rules = fs.readFileSync(R + '/gagyebu/firestore.rules', 'utf8').replace('내이메일@gmail.com', 'husband@example.com').replace('배우자이메일@gmail.com', 'wife@example.com');
fs.writeFileSync(W + '/test.rules', rules);
fs.writeFileSync(W + '/firebase.json', JSON.stringify({ firestore: { rules: 'test.rules' }, emulators: { auth: { port: 9099, host: '127.0.0.1' }, firestore: { port: 8080, host: '127.0.0.1' }, ui: { enabled: false }, singleProjectMode: false } }));

http.createServer((q, s) => {
  let p = path.posix.normalize(decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  const f = R + p;
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { s.writeHead(404); s.end(); return; }
  s.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  s.end(swap[p] ? swap[p](fs.readFileSync(f, 'utf8')) : fs.readFileSync(f));
}).listen(5600, '127.0.0.1');
