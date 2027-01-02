'use strict';
/* node worship-remote/tests/selah.test.js <jsdom 폴더>
   가짜 반주기를 블루투스 자리에 놓고 반주기 탭의 모든 단추, 다시 잇기, 작은 곡 목록을 시험함 */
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
  w.TextDecoder = TextDecoder; for (const f of ['songs', 'selah']) w.eval(fs.readFileSync(path.join(__dirname, `../js/${f}.js`), 'utf8').replace(/^'use strict';/, '')); const S = w.Selah; Object.assign(S._.T, { hello: 100, retry: 60, gap: 1, start: 30 });
  w.toasts = []; w.document.querySelector('main').innerHTML = S.html(); S.mount(w.document.querySelector('main'), t => w.toasts.push(t)); return w;
}
const $ = (w, s) => w.document.querySelector(s), type = (w, s, v) => { const e = $(w, s); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
// 곡 목록 파일을 만들어 넣고, 찾고, 눌러서 틀어 봄
async function songs(w, M, S, ok){
  const { DatabaseSync } = require('node:sqlite'), dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'selah-'));
  for (const enc of ['UTF-8', 'UTF-16le']){
    const f = path.join(dir, enc + '.db'), db = new DatabaseSync(f); db.exec(`PRAGMA page_size=1024; PRAGMA encoding='${enc}'; CREATE TABLE [TB_Song] ([Number] INTEGER, "DispNumber" INTEGER, IdxNO INTEGER, Title TEXT(200), SubTitle TEXT, KorTitle TEXT, Main TEXT, x REAL, PRIMARY KEY (Number, IdxNO)); CREATE TABLE TB_FmList (Number INTEGER, Title TEXT)`);
    const add = db.prepare('INSERT INTO TB_Song VALUES (?,?,?,?,?,?,?,?)'); db.exec('BEGIN'); for (let i = 1; i <= 645; i++) add.run(79000 + i, 79000 + i, 1, i === 305 ? '나 같은 죄인 살리신' : '시험 찬송 ' + i, '', '', i === 305 ? '주 은혜 놀라워' : '', 1.5);
    add.run(79305, 79305, 2, '다른 이름', '', '', '', null); add.run(74474, 74474, 1, '<b>은혜</b> 아니면', '', '', '', 0); add.run(168001, 168001, 1, '주의 은혜라', '', '', '', 0); add.run(1234, 1234, 1, '고향의 봄', '', '', 'ㄱ'.repeat(5000), 0); db.exec('COMMIT'); db.close();
    const raw = fs.readFileSync(f), file = { arrayBuffer: async () => raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length) }, inp = $(w, '#seFile'); Object.defineProperty(inp, 'files', { value: [file], configurable: true }); w.SelahSongs._.X.ready = false; w.toasts.length = 0;
    inp.onchange({ target: { files: [file], value: '' } }); await wait(() => w.toasts.length, '목록 읽기'); assert(/곡 647개/.test(w.toasts[0]), w.toasts[0]);
  }
  ok('곡 목록 파일 읽기'); const Q = (q, b, h) => w.SelahSongs.find(q, b || '', h || '', 20).list.map(x => x.w);
  assert.equal(Q('죄인')[0], 79305); assert.equal(Q('ㄴㄱㅇㅈㅇ')[0], 79305); assert.equal(Q('은혜 놀라워')[0], 79305); assert.deepEqual([...Q('305장')].slice(0, 1), [79305]); assert.equal(Q('은혜').length, 3); assert.equal(Q('은혜')[0], 74474); assert.equal(Q('', 'gospel').length, 2); assert.equal(Q('고향의 봄').length, 0); assert.equal(Q('1234').length, 0); assert.equal(Q('없는 노래').length, 0); ok('제목, 첫 글자, 가사, 번호, 책으로 찾기');
  $(w, '[data-pn=find]').click(); assert($(w, '#seLoad').classList.contains('hidden')); type(w, '#seQ', '은혜'); assert.equal(w.document.querySelectorAll('.se-i').length, 3); assert(!$(w, '.se-i b b')); let c = M.got.length; $(w, '[data-w="79305"]').click(); await wait(() => M.got.length > c + 1, '틀기'); assert.deepEqual(M.got.slice(c, c + 2), ['SONGCURR079305\n', 'SONGSTART\n']);
  c = M.got.length; $(w, '[data-rv="168001"]').click(); await wait(() => M.got.length > c, '예약'); assert.equal(M.got[c], 'RESVSONG168001\n'); c = M.got.length; $(w, '[data-w="74474"]').click(); $(w, '[data-sb=stop]').click(); await sleep(80); assert.deepEqual(M.got.slice(c), ['SONGCURR074474\n', 'SONGSTOP\n']); ok('찾은 곡을 누르면 바로 틀기, 예약, 바로 멈추기');
  // 다른 폰에서 작은 목록 파일만 넣기, 예전에 저장된 다른 기계의 곡은 안 보이기
  { const small = w.SelahSongs.pack(), w2 = page(null), put = t => { const b = Buffer.from(t); w2.toasts.length = 0; $(w2, '#seFile').onchange({ target: { files: [{ arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }], value: '' } }); return wait(() => w2.toasts.length, '작은 목록'); };
    for (const t of ['{', '{}', '{"selahSongs":1,"list":[]}', '{"selahSongs":1,"list":[[1234,"etc",1234,"고향의 봄",""],null,[79001]]}']){ await put(t); assert(!w2.SelahSongs.ready && !/넣었/.test(w2.toasts[0]), t); }
    await put(small); assert(/곡 647개/.test(w2.toasts[0])); assert.equal(w2.SelahSongs.find('죄인', '', '', 5).list[0].w, 79305); assert.equal(w2.SelahSongs.pack(), small);
    w2.SelahSongs._.use([[79001, 'new', 1, '만복의 근원 하나님', ''], [1234, 'etc', 1234, '고향의 봄', '']]); assert.equal(w2.SelahSongs.count, 1); ok('작은 목록 파일로 옮기기, 셀라 곡만'); }
  w.toasts.length = 0; $(w, '#seFile').onchange({ target: { files: [{ arrayBuffer: async () => new ArrayBuffer(900) }], value: '' } }); await wait(() => w.toasts.length, '다른 파일'); assert(/목록 파일이 아닙니다/.test(w.toasts[0]) && w.SelahSongs.count === 647); $(w, '[data-pn=num]').click(); $(w, '[data-bk=new]').click(); for (const k of 'C305') $(w, `[data-k="${k}"]`).click(); assert.equal($(w, '#seNm').textContent, '나 같은 죄인 살리신'); ok('다른 파일을 넣으면 그대로, 번호에 제목 표시');
}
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
  const dial = no => { $(w, '[data-k=C]').click(); for (const k of no) $(w, `[data-k="${k}"]`).click(); };
  const sg = async (book, no, word, out) => { $(w, `[data-bk=${book}]`).click(); dial(no); const c = M.got.length; $(w, `[data-sg=${word}]`).click(); await wait(() => M.got.length > c, out); assert.equal(M.got[c], out); };
  await sg('new', '23', 'SONGCURR', 'SONGCURR079023\n'); await sg('old', '558', 'RESVSONG', 'RESVSONG070558\n'); await sg('gospel', '8001', 'FIRSTSONG', 'FIRSTSONG168001\n'); await sg('gospel', '1001', 'SONGCURR', 'SONGCURR071001\n');
  $(w, '[data-bk=new]').click(); dial('646'); assert($(w, '[data-sg=SONGCURR]').disabled && /없는 번호/.test($(w, '#seNm').textContent)); dial('40'); $(w, '[data-k="<"]').click(); assert.equal($(w, '#seN').textContent, '4'); dial('12345'); assert.equal($(w, '#seN').textContent, '5'); ok('숫자판, 곡 번호와 없는 번호');
  for (const p of ['num', 'find', 'tune', 'move', 'svc']){ $(w, `[data-pn=${p}]`).click(); assert.deepEqual([...w.document.querySelectorAll('[data-pane]')].filter(x => !x.classList.contains('hidden')).map(x => x.dataset.pane), [p]); assert($(w, '.se-play [data-sb=stop]')); } ok('안쪽 탭 다섯 개');
  await songs(w, M, S, ok);
  type(w, '#seR', '137'); let c = M.got.length; $(w, '[data-se=read]').click(); await wait(() => M.got.length > c, '교독문'); assert.equal(M.got[c], 'VERSCCURR136'); type(w, '#seR', '138'); assert($(w, '[data-se=read]').disabled); ok('교독문');
  M.say('TEMPO132\n'); await wait(() => S.X.unknown === 1, '모르는 신호'); assert(/TEMPO132/.test(S.report())); ok('모르는 신호 기록');
  M.refuse = true; M.drop(); await wait(() => S.X.st === 'lost', '끊김'); assert($(w, '[data-sb=start]').disabled); M.refuse = false; await wait(() => S.X.st === 'ready' && M.opens === 2, '다시 연결'); assert.equal(M.asks, 1); ok('끊기면 묻지 않고 다시 연결');
  const o = M.opens; $(w, '#seConn').click(); await wait(() => S.X.st === 'off', '끊기'); await sleep(150); assert.equal(M.opens, o); ok('끊기');
  M = machine('MACHVERS150 1.0'); w = page(M); $(w, '#seConn').click(); await wait(() => w.Selah._.X.st === 'other', '다른 기종'); await sleep(150); assert.equal(M.opens, 1); assert($(w, '[data-sb=start]').disabled); ok('다른 기종이면 막음');
  M = machine(''); w = page(M); $(w, '#seConn').click(); await wait(() => w.Selah._.X.st === 'silent', '답 없음'); assert(!$(w, '[data-sb=start]').disabled); ok('답이 없을 때');
  M = machine(''); M.serial.requestPort = async () => { const e = new Error('x'); e.name = 'NotFoundError'; throw e; }; w = page(M); $(w, '#seConn').click(); await sleep(50); assert.equal(w.Selah._.X.st, 'off'); assert.equal(w.toasts.length, 0); assert(!$(w, '#seTip').classList.contains('hidden')); ok('고르지 않고 닫으면 안내만 나옴');
  M = machine('MACHVERS2021 1.0'); w = page(M); $(w, '#seConn').click(); await wait(() => w.Selah._.X.st === 'ready', '이어짐'); assert.equal(JSON.stringify(M.opt.allowedBluetoothServiceClassIds), JSON.stringify([M.opt.filters[0].bluetoothServiceClassId])); assert($(w, '#seTip').classList.contains('hidden')); ok('크롬이 근처 기기 권한을 물어보게 부름');
  M = machine('MACHVERS2021 1.0'); { const real = M.serial.requestPort; M.serial.requestPort = async o => { if (o.allowedBluetoothServiceClassIds){ const e = new Error('x'); e.name = 'TypeError'; throw e; } return real(o); }; } w = page(M); $(w, '#seConn').click(); await wait(() => w.Selah._.X.st === 'ready', '예전 방식'); ok('새 방식을 모르는 크롬에서도 이어짐');
  console.log(`모두 ${n}개 통과`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
