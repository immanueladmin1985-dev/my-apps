'use strict';
// node worship-remote/tests/selah-kit.test.js  — 예배 준비 도우미에 넣을 반주기 부품 시험. mono 가 있으면 가짜 반주기로 끝까지 봄
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const { createSelah, readOrder, KEYS } = require('../pc-kit/selah/selah-kit.js');
let n = 0; const ok = async (t, f) => { await f(); n++; console.log('통과', t); };
const names = s => readOrder(s).map(o => o.name).join(', '), sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 8000) => { const t = Date.now(); while (!f()){ if (Date.now() - t > ms) throw new Error('기다리다 끝남'); await sleep(20); } };
(async () => {
  await ok('예배 순서에서 찬송과 교독문 찾기', () => {
    const t = [['찬송 305장', '새찬송가 305장'], ['찬송가 305장 나 같은 죄인 살리신', '새찬송가 305장'], ['새찬송가 79', '새찬송가 79장'], ['통일찬송가 405장', '통일찬송가 405장'],
      ['찬송 305장 (통일 405장)', '새찬송가 305장, 통일찬송가 405장'], ['찬송 1장, 8장', '새찬송가 1장, 새찬송가 8장'], ['복음성가 1234번', '복음성가 1234번'], ['교독문 12번', '교독문 12번'], ['성시교독 교독문 137번 (이사야 55장)', '교독문 137번'],
      ['주기도문', '주기도문'], ['사도신경', '사도신경'], ['신앙고백 (사도신경)', '사도신경'], ['찬송 700장', ''], ['교독문 138번', ''], ['요한복음 3장 16절', ''], ['시편 23편', ''], ['설교', ''], ['', ''], ['찬송 2026년', ''], ['찬송 305장 (요한복음 3장 16절)', '새찬송가 305장'], ['요한복음 3장 찬양', ''], ['제3장 찬송의 이유', '']];
    for (const [a, b] of t) assert.equal(names(a), b, a);
    assert.deepEqual(readOrder('찬송 305장')[0], { kind: 'song', book: 'new', no: 305, name: '새찬송가 305장' }); assert.deepEqual(readOrder(null), []);
  });
  let mono = true; try { execFileSync('mcs', ['--version'], { stdio: 'ignore' }); } catch { mono = false; }
  if (!mono){ console.log('mono 가 없어 프로그램 시험은 건너뜀'); return console.log(n + '개 통과'); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'selah-')), kit = path.join(__dirname, '../pc-kit/selah'), got = path.join(dir, 'got'), exe = path.join(dir, 'b.exe');
  execFileSync('mcs', ['-langversion:5', '-define:TEST', '-r:System.Core.dll', '-r:System.Web.Extensions.dll', '-out:' + exe, ...['Core.cs', 'Win.cs', 'Songs.cs', 'Bridge.cs'].map(f => path.join(kit, f)), path.join(__dirname, 'selah-fake.cs')]);
  fs.writeFileSync(got, ''); Object.assign(process.env, { GOT: got, XDG_DATA_HOME: dir, MODE: '' });
  const sent = () => fs.readFileSync(got, 'utf8').trim().split('\n').filter(Boolean).map(h => Buffer.from(h.replace(/-/g, ''), 'hex')), last = () => sent().pop().toString('latin1');
  let shots = 0; const seen = [], s = createSelah({ shot: async () => { shots++; return 'data:image/jpeg;base64,AAAA'; }, exe: 'mono', args: [exe], onState: x => seen.push(x), playGap: 150, retry: 200 });
  await ok('꺼져 있을 때는 거절', () => assert.rejects(s.press('start'), /꺼져/));
  s.start(); await until(() => s.state.run);
  await ok('연결 전에는 보내지 않음', async () => { assert.equal(s.state.state, 'off'); await assert.rejects(s.press('start'), /연결되어 있지/); });
  await ok('기기 찾기', async () => { const u = await s.units(); assert.equal(u[0].name, 'ELF_S202_0417'); assert(u[0].likely && !u[1].likely && u[1].name === '거실 TV'); });
  await ok('셀라로 보이는 기기에 저절로 연결하고 판을 읽음', async () => { await s.connect(); await until(() => s.state.state === 'ready'); assert.equal(s.state.version, '01.29s'); assert.equal(s.state.readings, 137); assert.equal(s.state.unit, 'ELF_S202_0417'); });
  await ok('단추가 폰 리모컨과 같은 신호를 보냄', async () => {
    const src = fs.readFileSync(path.join(__dirname, '../js/selah.js'), 'utf8');
    const want = { start: 'SONGSTART\n', pause: 'SNGPAUSE\n', stop: 'SONGSTOP\n', keyDown: 'SNGKEYDN\n', keyUp: 'SNGKEYUP\n', tempoDown: 'SNGTEMPODN\n', tempoOrg: 'SNGORGTEMPO\n', tempoUp: 'SNGTEMPOUP\n', repVerse: 'RPTJEL\n', repChorus: 'RPTREF\n', repOff: 'RPTCNL\n', worship: 'SNGSERVICE\n', invite1: 'SNGINDSERV1\n', invite2: 'SNGINDSERV2\n', lord: 'LORDPCURR', creed: 'SYMBOCURR' };
    const num = { verse1: [0x219, 0], verseNext: [0x19, 0], back: [1, 0], beatBack: [2, 0], beatNext: [4, 0], next: [5, 0], interAll: [0x437, 0], introShort: [0x437, 1], interShort: [0x437, 2], bothShort: [0x437, 3] };
    for (const k of KEYS){ if (k === 'keyOrg' || k === 'repSong') continue; const c = sent().length; await s.press(k); await until(() => sent().length > c);
      if (want[k]){ assert.equal(last(), want[k], k); assert(src.includes(want[k].trim()), k); } else { const b = sent().pop(); assert.equal(b.length, 18); assert.deepEqual([b.readInt32BE(6), b.readInt32BE(10), b.readInt32BE(14)], [...num[k], 0], k); } }
    await assert.rejects(s.press('reset'), /없는 단추/);
  });
  await ok('선곡, 예약, 우선예약, 교독문', async () => {
    const see = async (p, w) => { const c = sent().length, m = await p; await until(() => sent().length > c); assert.equal(last(), w); return m; };
    assert.equal((await see(s.pick({ book: 'new', no: 305 }), 'SONGCURR079305\n')).did, '선곡 새찬송가 305장'); await see(s.reserve({ book: 'old', no: 405 }), 'RESVSONG070405\n'); await see(s.first(168001), 'FIRSTSONG168001\n'); await see(s.reading(12), 'VERSCCURR011');
    await assert.rejects(s.pick({ book: 'new', no: 646 }), /없는 번호/); await assert.rejects(s.pick({ book: 'x', no: 1 }), /책/); await assert.rejects(s.reading(138), /교독문/);
  });
  await ok('바로 틀기: 선곡한 뒤 시작, 잇달아 누르면 마지막 곡만 시작', async () => {
    const c = sent().length; await s.play({ book: 'new', no: 1 }); await until(() => sent().length === c + 2); assert.deepEqual(sent().slice(c).map(String), ['SONGCURR079001\n', 'SONGSTART\n']);
    await Promise.all([s.play({ book: 'new', no: 2 }), s.play({ book: 'new', no: 3 })]); await sleep(200); assert.deepEqual(sent().slice(c + 2).map(String), ['SONGCURR079002\n', 'SONGCURR079003\n', 'SONGSTART\n']);
  });
  await ok('지금 상태를 세어 기억하고 폰에 줄 상태를 만듦', async () => {
    await s.pick({ book: 'new', no: 305 }); for (const k of ['keyUp', 'keyUp', 'tempoDown', 'repChorus', 'bothShort']) await s.press(k); let b = s.brief();
    assert.deepEqual([b.s, b.can, b.v, b.r, b.shot, b.list], ['ready', true, '01.29s', 137, true, 0]); assert.deepEqual([b.now.w, b.now.t, b.now.k, b.now.s, b.now.rep, b.now.int, b.now.did], [79305, '새찬송가 305장', 2, -1, 2, 3, '전간주 짧게']);
    await s.press('tempoOrg'); assert.equal(s.now.s, 0); await s.pick(168001); assert.deepEqual([s.now.w, s.now.k, s.now.rep], [168001, 0, 2]); await s.reading(12); assert.equal(s.now.t, '교독문 12번');
  });
  await ok('폰의 명령', async () => {
    assert.equal(s.phone('next', {}), undefined); assert.equal(s.phone('selah', {}), undefined); await sleep(700); let c = sent().length; assert.equal(await s.phone('selahDo', { k: 'keyUp' }), ''); await until(() => sent().length > c); assert.equal(last(), 'SNGKEYUP\n');
    c = sent().length; await s.phone('selahSong', { how: 'play', w: 79001 }); await until(() => sent().length === c + 2); await sleep(100); c = sent().length; await s.phone('selahSong', { how: 'reserve', w: 70405 }); await until(() => sent().length > c); assert.equal(last(), 'RESVSONG070405\n'); await s.phone('selahRead', { no: 1 });
    for (const [x, a] of [['selahDo', { k: 'reset' }], ['selahDo', null], ['selahSong', { how: 'play', w: 1234 }], ['selahSong', { how: 'constructor', w: 'x' }], ['selahRead', { no: 999 }], ['selahRead', {}], ['selahNope', {}]]) await assert.rejects(s.phone(x, a), x);
    const d = await Promise.all([1, 2, 3].map(() => s.phone('selahShot', {}))); assert.equal(d[2].d, 'data:image/jpeg;base64,AAAA'); assert.equal(shots, 1); assert.deepEqual(await s.phone('selahList', {}), { n: 0, list: [] });
  });
  await ok('목록 없이 번호로 찾기', async () => { const l = await s.find('23'); assert.equal(l.length, 2); assert.equal(l[0].wire, 79023); assert.equal((await s.find('은혜')).length, 0); });
  await ok('끊기면 저절로 다시 연결', async () => { const c = seen.length; await s.press('keyOrg'); await until(() => seen.slice(c).some(x => x.state === 'failed')); await until(() => s.state.state === 'ready'); });
  await ok('신호 기록', async () => assert((await s.log()).includes('SONGCURR079305')));
  await ok('부품이 죽으면 다시 띄우고 다시 연결', async () => { const c = seen.length; await s.press('repSong').catch(() => {}); await until(() => seen.slice(c).some(x => !x.run)); await until(() => s.state.state === 'ready'); });
  await ok('연결을 끊으면 다시 붙지 않음', async () => { await s.disconnect(); await until(() => s.state.state === 'off'); await sleep(2500); assert.equal(s.state.state, 'off'); });
  s.stop(); await until(() => !s.state.run);
  await ok('끄면 다시 안 뜸', async () => { await sleep(600); assert(!s.state.run); });
  const db = process.env.SELAH_DB;
  if (db){ fs.mkdirSync(path.join(dir, 'SelahRemote'), { recursive: true }); fs.copyFileSync(db, path.join(dir, 'SelahRemote/songs.db')); s.start(); await until(() => s.state.run && s.state.songs); await ok('곡 목록으로 제목, 첫 글자 찾기', async () => { assert.equal((await s.find('만복의근원'))[0].wire, 79001); assert.equal((await s.find('ㅁㅂㅇㄱㅇ', 'new'))[0].title, '만복의 근원 하나님'); const a = await s.phone('selahList', { from: 0 }), b = await s.phone('selahList', { from: 400 }); assert.equal(a.list.length, 400); assert.equal(a.n, s.brief().list); assert.deepEqual(a.list[0], [79001, 'new', 1, '만복의 근원 하나님', '온 백성 찬송 드리고']); assert.equal(b.list[0][0], 79401); }); s.stop(); await until(() => !s.state.run); }
  fs.rmSync(path.join(dir, 'SelahRemote/unit.txt'), { force: true }); process.env.MODE = 'none'; const z = createSelah({ exe: 'mono', args: [exe] }); z.start(); await until(() => z.state.run);
  await ok('블루투스가 없을 때', () => assert.rejects(z.connect(), /블루투스가 없음/)); z.stop(); await until(() => !z.state.run);
  process.env.MODE = 'away'; z.start(); await until(() => z.state.run); await ok('반주기가 꺼져 있을 때', () => assert.rejects(z.connect(), /찾지 못함/)); z.stop(); await until(() => !z.state.run);
  const no = createSelah({ exe: path.join(dir, 'none.exe'), retry: 99999 }); no.start(); await ok('부품 파일이 없을 때도 본체는 안 죽음', () => until(() => /꺼졌/.test(no.state.error))); no.stop();
  fs.rmSync(dir, { recursive: true, force: true }); console.log(n + '개 통과');
})().catch(e => { console.error('실패', e); process.exit(1); });
