'use strict';
/* node worship-remote/tests/selah.test.js <jsdom 폴더>
   가짜 반주기를 블루투스 자리에 놓고 반주기 탭의 모든 단추, 다시 잇기, 숨은 신호 찾기를 시험함 */
const fs = require('fs'), path = require('path'), assert = require('assert');
const { JSDOM } = require(require.resolve('jsdom', { paths: [process.argv[2]] }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const wait = async (f, t) => { for (let i = 0; i < 400; i++){ if (f()) return; await sleep(10); } assert.fail('기다렸지만 안 됨: ' + t); };
function machine(reply, split){
  const M = { got: [], opens: 0, asks: 0, refuse: false, reply };
  const port = { readable: null, writable: null,
    async open(){ if (M.refuse){ const e = new Error('Failed to open'); e.name = 'NetworkError'; throw e; } M.opens++;
      let c; M.say = s => c.enqueue(Uint8Array.from(s, x => x.charCodeAt(0))); M.drop = () => { const e = new Error('lost'); e.name = 'NetworkError'; try{ c.error(e); }catch(x){} port.readable = null; };
      port.readable = new ReadableStream({ start(k){ c = k; } });
      port.writable = new WritableStream({ write(d){ const s = Buffer.from(d).toString('latin1'); M.got.push(s); if (s === 'VERSIONREQ' && M.reply){ if (split){ M.say(M.reply.slice(0, 5)); setTimeout(() => M.say(M.reply.slice(5)), 20); } else M.say(M.reply); } if (s === 'TEMPOREQ\n') M.say('TEMPO120\n'); } }); },
    async close(){ port.readable = port.writable = null; } };
  M.serial = { async requestPort(o){ M.asks++; M.opt = o; return port; } }; return M;
}
function page(M){
  const d = new JSDOM('<main></main><div id="t"></div>', { url: 'https://app.test/', runScripts: 'outside-only', pretendToBeVisual: true }), w = d.window;
  if (M) Object.defineProperty(w.navigator, 'serial', { value: M.serial }); w.scrollTo = () => {}; w.ReadableStream = ReadableStream; w.Uint8Array = Uint8Array; w.DataView = DataView;
  w.eval(fs.readFileSync(path.join(__dirname, '../js/selah.js'), 'utf8').replace(/^'use strict';/, '')); const S = w.Selah; Object.assign(S._.T, { hello: 100, retry: 60, gap: 1, speed: 0.01 });
  w.toasts = []; w.document.querySelector('main').innerHTML = S.html(); S.mount(w.document.querySelector('main'), t => w.toasts.push(t)); return w;
}
const $ = (w, s) => w.document.querySelector(s), type = (w, s, v) => { const e = $(w, s); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
(async () => {
  let n = 0; const ok = t => { n++; console.log('통과', t); };
  let w = page(null); assert(/크롬에서 열어 주세요/.test($(w, '#seSt').textContent) && $(w, '#seMain').classList.contains('hidden')); ok('지원하지 않는 브라우저 안내');
  let M = machine('MACHVERS2021 01.05\r\n', true); w = page(M); const S = w.Selah._;
  assert([...w.document.querySelectorAll('[data-sb]')].every(b => b.disabled)); $(w, '#seConn').click(); await wait(() => S.X.st === 'ready', '연결');
  assert.equal(M.got[0], 'VERSIONREQ'); assert.equal(S.X.fw, '01.05'); assert.equal(S.X.kind, 1); assert.equal(M.opt.filters[0].bluetoothServiceClassId, '00001101-0000-1000-8000-00805f9b34fb'); ok('연결하고 나뉘어 온 답 읽기');
  const key = (i, v) => { const b = Buffer.alloc(18); b.write('RMTCMD'); b.writeUInt32BE(i, 6); b.writeUInt32BE(v || 0, 10); return b.toString('latin1'); };
  const want = { start: 'SONGSTART\n', pause: 'SNGPAUSE\n', stop: 'SONGSTOP\n', keyDn: 'SNGKEYDN\n', keyOrg: 'SNGORGKEY\n', keyUp: 'SNGKEYUP\n', tmpDn: 'SNGTEMPODN\n', tmpOrg: 'SNGORGTEMPO\n', tmpUp: 'SNGTEMPOUP\n', v1: key(0x219), vNext: key(0x19), rVerse: 'RPTJEL\n', rChorus: 'RPTREF\n', rOne: 'RPTONE\n', rOff: 'RPTCNL\n', preS: key(0x437, 1), intS: key(0x437, 2), allS: key(0x437, 3), allP: key(0x437, 0), back: key(1), beatB: key(2), beatN: key(4), fwd: key(5), svc: 'SNGSERVICE\n', in1: 'SNGINDSERV1\n', in2: 'SNGINDSERV2\n', lord: 'LORDPCURR', creed: 'SYMBOCURR' };
  const bs = [...w.document.querySelectorAll('[data-sb]')]; assert.deepEqual(bs.map(b => b.dataset.sb).sort(), Object.keys(want).sort());
  for (const b of bs){ const c = M.got.length; b.click(); await wait(() => M.got.length > c, b.dataset.sb); assert.equal(M.got[c], want[b.dataset.sb], b.textContent); } ok(`단추 ${bs.length}개가 보내는 신호`);
  const sg = async (book, no, word, out) => { $(w, `[data-bk=${book}]`).click(); type(w, '#seN', no); const c = M.got.length; $(w, `[data-sg=${word}]`).click(); await wait(() => M.got.length > c, out); assert.equal(M.got[c], out); };
  await sg('new', '23', 'SONGCURR', 'SONGCURR079023\n'); await sg('old', '558', 'RESVSONG', 'RESVSONG070558\n'); await sg('gospel', '8001', 'FIRSTSONG', 'FIRSTSONG168001\n'); await sg('gospel', '1001', 'SONGCURR', 'SONGCURR071001\n');
  $(w, '[data-bk=new]').click(); type(w, '#seN', '646'); assert($(w, '[data-sg=SONGCURR]').disabled && /없는 번호/.test($(w, '#seNm').textContent)); ok('곡 번호와 없는 번호');
  type(w, '#seR', '137'); let c = M.got.length; $(w, '[data-se=read]').click(); await wait(() => M.got.length > c, '교독문'); assert.equal(M.got[c], 'VERSCCURR136'); type(w, '#seR', '138'); assert($(w, '[data-se=read]').disabled); ok('교독문');
  M.say('TEMPO132\n'); await wait(() => S.X.unknown === 1, '모르는 신호'); assert(/TEMPO132/.test(S.report())); ok('모르는 신호 기록');
  M.refuse = true; M.drop(); await wait(() => S.X.st === 'lost', '끊김'); assert($(w, '[data-sb=start]').disabled); M.refuse = false; await wait(() => S.X.st === 'ready' && M.opens === 2, '다시 연결'); assert.equal(M.asks, 1); ok('끊기면 묻지 않고 다시 연결');
  $(w, '[data-se=finder]').click(); c = M.got.length; $(w, '#seGo').click(); await wait(() => S.X.at >= 15, '찾기'); $(w, '[data-se=mark]').click(); $(w, '#seGo').click(); const at = S.X.at; await sleep(60); assert.equal(S.X.at, at); assert.equal($(w, '#seGo').textContent, '이어서 찾기'); $(w, '#seGo').click(); await wait(() => !S.X.running && S.X.at === S.TRY.length - 1, '끝'); await wait(() => M.got.length - c >= S.TRY.length, '모두 보냄');
  assert(S.TRY.find(t => t.n === 'TEMPOREQ').ans); assert.equal(S.TRY.filter(t => t.mv).length, 1); assert(!S.TRY.some(t => t.n !== 'MODELREQ' && /DEL|ERASE|FORMAT|RESET|INIT|UPDATE|UPGRADE|FIRM|POWER|OFF|REMOVE|CLEAR/.test(t.n))); assert(/답이 온 것: .*TEMPOREQ/.test(S.report())); ok(`숨은 신호 ${S.TRY.length}개, 멈추고 이어 하기, 표시`);
  const o = M.opens; $(w, '#seConn').click(); await wait(() => S.X.st === 'off', '끊기'); await sleep(150); assert.equal(M.opens, o); ok('끊기');
  M = machine('MACHVERS150 1.0'); w = page(M); $(w, '#seConn').click(); await wait(() => w.Selah._.X.st === 'other', '다른 기종'); await sleep(150); assert.equal(M.opens, 1); assert($(w, '[data-sb=start]').disabled); ok('다른 기종이면 막음');
  M = machine(''); w = page(M); $(w, '#seConn').click(); await wait(() => w.Selah._.X.st === 'silent', '답 없음'); assert(!$(w, '[data-sb=start]').disabled); ok('답이 없을 때');
  M = machine(''); M.serial.requestPort = async () => { const e = new Error('x'); e.name = 'NotFoundError'; throw e; }; w = page(M); $(w, '#seConn').click(); await sleep(50); assert.equal(w.Selah._.X.st, 'off'); assert.equal(w.toasts.length, 0); assert(!$(w, '#seTip').classList.contains('hidden')); ok('고르지 않고 닫으면 안내만 나옴');
  M = machine('MACHVERS2021 1.0'); w = page(M); $(w, '#seConn').click(); await wait(() => w.Selah._.X.st === 'ready', '이어짐'); assert.equal(JSON.stringify(M.opt.allowedBluetoothServiceClassIds), JSON.stringify([M.opt.filters[0].bluetoothServiceClassId])); assert($(w, '#seTip').classList.contains('hidden')); ok('크롬이 근처 기기 권한을 물어보게 부름');
  M = machine('MACHVERS2021 1.0'); { const real = M.serial.requestPort; M.serial.requestPort = async o => { if (o.allowedBluetoothServiceClassIds){ const e = new Error('x'); e.name = 'TypeError'; throw e; } return real(o); }; } w = page(M); $(w, '#seConn').click(); await wait(() => w.Selah._.X.st === 'ready', '예전 방식'); ok('새 방식을 모르는 크롬에서도 이어짐');
  console.log(`모두 ${n}개 통과`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
