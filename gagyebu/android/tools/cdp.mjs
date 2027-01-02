// 앱 안 화면에서 자바스크립트를 실행하고 값을 찍는다: node cdp.mjs '식'
const l = await (await fetch('http://127.0.0.1:9222/json')).json();
const t = l.find(x => x.type === 'page' && /\/gagyebu\//.test(x.url));
if (!t) { console.log('null'); process.exit(0); }
const w = new WebSocket(t.webSocketDebuggerUrl);
setTimeout(() => { console.log('null'); process.exit(0); }, 15000);
w.onopen = () => w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2], awaitPromise: true, returnByValue: true, userGesture: true } }));
w.onmessage = e => { const m = JSON.parse(e.data); if (m.id !== 1) return; const r = m.result && m.result.result; if (m.result && m.result.exceptionDetails) console.error(JSON.stringify(m.result.exceptionDetails).slice(0, 400)); console.log(JSON.stringify(r && r.value !== undefined ? r.value : null)); process.exit(0); };
