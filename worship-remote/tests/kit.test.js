'use strict';
// node worship-remote/tests/kit.test.js  — PC용 부품(watch-kit.js)과 교회 밖 점검(away.gs)을 흉내 낸 자료로 시험. 인터넷을 쓰지 않음
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), path = require('path'), vm = require('vm');
process.env.TZ = 'Asia/Seoul';
const K = require('../pc-kit/watch-kit.js');
let n = 0; const ok = (t, f) => { f(); n++; console.log('통과', t); };
const T = (d, hms) => new Date(`2027-01-${String(d).padStart(2, '0')}T${hms}+09:00`).getTime();   // 2027-01-04 는 월요일

/* 키·서명·잠그기 */
const keys = K.makeKeys();
const phone = crypto.createECDH('prime256v1'); phone.generateKeys(); const auth = crypto.randomBytes(16);
const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: K.b64u(phone.getPublicKey()), auth: K.b64u(auth) } };
const verify = h => { const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(h), q = K.unb64u(m[4]); const pub = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: K.b64u(q.subarray(1, 33)), y: K.b64u(q.subarray(33)) } }); assert(crypto.verify('sha256', Buffer.from(m[1] + '.' + m[2]), { key: pub, dsaEncoding: 'ieee-p1363' }, K.unb64u(m[3]))); return JSON.parse(K.unb64u(m[2])); };
ok('RFC 8291 부록 A 예제와 같은 결과', () => {
  const s = { keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } };
  assert.equal(K.b64u(K.encrypt(s, 'When I grow up, I want to be a watermelon', { priv: K.unb64u('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'), salt: K.unb64u('DGv6ra1nlYgDCS1FRnbzlw') })), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
ok('PC 서명', () => { const j = verify(K.vapid(sub.endpoint, keys, K.SUBJECT)); assert.equal(j.aud, 'https://fcm.googleapis.com'); });
ok('이상한 폰 주소는 거절', () => { assert(K.okSub(sub)); assert(!K.okSub({ ...sub, endpoint: 'https://evil.example/x' })); assert(!K.okSub({ ...sub, endpoint: 'http://fcm.googleapis.com/x' })); assert(!K.okSub(null)); });

/* 시각 */
ok('기본 요일과 시각', () => {
  const w = t => !!K.windowAt(K.DEFAULT_SCHED, t);
  assert(w(T(4, '19:45:00'))); assert(!w(T(4, '19:44:59'))); assert(!w(T(4, '22:25:00'))); assert(w(T(5, '20:00:00'))); assert(!w(T(6, '20:00:00'))); assert(w(T(7, '20:00:00'))); assert(!w(T(8, '20:00:00'))); assert(w(T(9, '20:00:00'))); assert(!w(T(10, '20:00:00')));
  assert.throws(() => K.cleanSched([{ d: [], s: '10:00', e: '11:00' }])); assert.throws(() => K.cleanSched([{ d: [1], s: '12:00', e: '11:00' }]));
});

/* 카메라 그림 */
const img = f => { const b = Buffer.alloc(160 * 90 * 4); for (let i = 0; i < 160 * 90; i++){ const v = f(i % 160, i / 160 | 0); b[i * 4] = v[0]; b[i * 4 + 1] = v[1]; b[i * 4 + 2] = v[2]; b[i * 4 + 3] = 255; } return b; };
const rnd = m => Math.random() * m | 0;
ok('카메라 그림 가리기', () => {
  assert.equal(K.judgeFrame(img(() => [0, 0, 0])), 'black'); assert.equal(K.judgeFrame(img(() => [rnd(8), rnd(8), rnd(8)])), 'black'); assert.equal(K.judgeFrame(img(() => [120, 120, 120])), 'flat');
  // 불을 끈 예배당: 대부분 어둡고 화면과 십자가만 밝음
  assert.equal(K.judgeFrame(img((x, y) => x > 140 && y < 25 ? [180, 190, 200] : [rnd(10), rnd(10), rnd(10)])), 'ok');
  // 실제 화면처럼 십자가 불빛이 아주 작게(0.4%) 보이는 경우, 파란 화면(글자가 있거나 잡음이 있어도), 푸른 조명
  assert.equal(K.judgeFrame(img((x, y) => x >= 78 && x < 82 && y < 14 ? [250, 235, 230] : [rnd(6), rnd(4), rnd(4)])), 'ok');
  assert.equal(K.judgeFrame(img(() => [255, 0, 0])), 'blue'); assert.equal(K.judgeFrame(img((x, y) => x > 50 && x < 100 && y > 40 && y < 50 ? [255, 255, 255] : [190 + rnd(8), 20 + rnd(8), 10 + rnd(8)])), 'blue');
  assert.equal(K.judgeFrame(img(() => [0, 0, 255])), 'flat'); assert.equal(K.judgeFrame(img(() => [0, 0, 255]), { rgba: true }), 'blue');
  assert.equal(K.judgeFrame(img((x, y) => [90 + x, 20 + y, 10 + rnd(40)])), 'ok');
  const c = K.createCam(), still = img((x, y) => [x, y, 90]);
  assert.equal(c.look(still), 'ok'); assert.equal(c.look(still), 'frozen'); assert.equal(c.look(img((x, y) => [x + rnd(3), y, 90])), 'ok');
});

/* 점검 순서: 10초마다 불러서 나온 알림을 모음 */
function sim(from, to, probe, opt = {}){
  let mem = opt.mem || { tick: from - 10e3 }; const w = K.createWatch({ load: () => mem, save: s => { mem = JSON.parse(JSON.stringify(s)); }, sched: () => opt.sched || K.DEFAULT_SCHED }), out = [];
  for (let t = from; t < to; t += 10e3) for (const m of w.tick(probe(t), t).out) out.push(new Date(t).toTimeString().slice(0, 8) + ' ' + m.tag + ' ' + m.k);
  return out;
}
const good = { obs: true, live: true, yt: true, cam: 'ok' }, D = (a, b) => [T(4, a), T(4, b)];
ok('모두 정상이면 조용함', () => assert.deepEqual(sim(...D('19:40:00', '22:40:00'), t => t >= T(4, '22:30:00') ? { obs: false, live: false, yt: null, cam: 'unknown' } : good), []));
ok('점검하지 않는 요일은 조용함', () => assert.deepEqual(sim(T(6, '19:00:00'), T(6, '23:00:00'), () => ({ obs: false, live: false, yt: false, cam: 'black' })), []));
ok('OBS 꺼짐은 OBS만 알림', () => assert.deepEqual(sim(...D('19:40:00', '22:40:00'), () => ({ obs: false, live: false, yt: false, cam: 'black' })), ['19:46:00 wr-obs obs']));
ok('방송 안 나감, 해결되면 한 번', () => assert.deepEqual(sim(...D('19:40:00', '21:00:00'), t => t < T(4, '19:55:00') ? { ...good, live: false, yt: null } : good), ['19:46:00 wr-live live', '19:55:00 wr-live ok']));
ok('카메라 30초', () => assert.deepEqual(sim(...D('19:40:00', '21:00:00'), t => t < T(4, '19:50:00') ? { ...good, cam: 'black' } : good), ['19:45:30 wr-cam cam', '19:50:00 wr-cam ok']));
ok('파란 화면은 순차전원기 알림 하나만', () => assert.deepEqual(sim(...D('19:40:00', '21:00:00'), t => t < T(4, '19:50:00') ? { ...good, cam: 'blue' } : good), ['19:45:30 wr-pw pw', '19:50:00 wr-pw ok']));
ok('순차전원기를 켠 뒤 카메라가 꺼져 있으면 이어서 카메라 알림', () => assert.deepEqual(sim(...D('19:40:00', '20:00:00'), t => ({ ...good, cam: t < T(4, '19:50:00') ? 'blue' : 'black' })), ['19:45:30 wr-pw pw', '19:50:00 wr-pw ok', '19:50:30 wr-cam cam']));
ok('20초만 까만 것은 조용함', () => assert.deepEqual(sim(...D('19:40:00', '21:00:00'), t => t >= T(4, '20:00:00') && t < T(4, '20:00:20') ? { ...good, cam: 'black' } : good), []));
ok('깜빡거려도 두 번까지만', () => { const o = sim(...D('19:40:00', '22:00:00'), t => Math.floor((t - T(4, '19:40:00')) / 300e3) % 2 ? { ...good, cam: 'black' } : good); assert.equal(o.filter(x => x.endsWith(' cam')).length, 2); assert(o.length <= 4); });
ok('방송이 중간에 끊김', () => assert.deepEqual(sim(...D('19:40:00', '21:00:00'), t => t >= T(4, '20:10:00') && t < T(4, '20:15:00') ? { ...good, live: false } : good), ['20:11:00 wr-live cut', '20:15:00 wr-live ok']));
ok('끝나기 15분 전 종료는 조용함', () => assert.deepEqual(sim(...D('19:40:00', '22:25:00'), t => t >= T(4, '22:12:00') ? { ...good, live: false, cam: 'black' } : good), []));
ok('유튜브만 시작 안 됨', () => assert.deepEqual(sim(...D('19:40:00', '20:00:00'), t => ({ ...good, yt: false })), ['19:48:00 wr-yt yt']));
ok('프로그램이 늦게 켜지면 켜졌다고 알림', () => assert.deepEqual(sim(T(4, '20:05:00'), T(4, '20:30:00'), () => good, { mem: { tick: T(2, '22:30:00') } }), ['20:05:00 wr-pc ok']));
ok('잠깐 다시 켠 것은 조용함', () => assert.deepEqual(sim(T(4, '20:05:00'), T(4, '20:30:00'), () => good, { mem: { tick: T(4, '20:03:30') } }), []));
ok('다시 켜도 같은 문제를 또 알리지 않음', () => { let mem = { tick: T(4, '19:44:50') }; const mk = () => K.createWatch({ load: () => mem, save: s => { mem = JSON.parse(JSON.stringify(s)); }, sched: () => K.DEFAULT_SCHED }); let c = 0; for (let t = T(4, '19:45:00'), w = mk(); t < T(4, '20:30:00'); t += 10e3){ if (t === T(4, '20:00:00')) w = mk(); c += w.tick({ ...good, cam: 'flat' }, t).out.length; } assert.equal(c, 1); });
ok('알 수 없음은 알리지 않음', () => assert.deepEqual(sim(...D('19:40:00', '21:00:00'), () => ({ obs: true, live: null, yt: null, cam: 'unknown' })), []));

/* 교회 밖 점검: 구글 쪽 기능을 흉내 냄 */
function google(o){
  const S = { now: o.now, pcOn: o.pcOn, allow: true, watchBox: true, props: {}, trig: 0, req: null, pushes: [], calls: 0, slept: 0, res: {} };
  const sb = b => [...b].map(x => x > 127 ? x - 256 : x), ub = a => Buffer.from(a.map(x => x & 255));
  const R = (c, v) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(v) });
  class FDate extends Date { constructor(...a){ a.length ? super(...a) : super(S.now); } static now(){ return S.now; } }
  const ctx = { BigInt, JSON, Math, Date: FDate, console: { log: m => S.log = m }, Logger: { log: m => S.log = m },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => S.props[k] || null, setProperty: (k, v) => { S.props[k] = v; }, setProperties: v => Object.assign(S.props, v) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock(){} }) },
    ScriptApp: { getProjectTriggers: () => Array(S.trig).fill(0), deleteTrigger: () => { S.trig--; }, newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => { S.trig++; } }) }) }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, sleep: ms => { S.slept += ms; S.now += ms; if (S.onSleep) S.onSleep(); }, getUuid: () => crypto.randomUUID(), newBlob: s => ({ getBytes: () => sb(Buffer.from(s)) }),
      computeDigest: (a, s) => sb(crypto.createHash('sha256').update(s).digest()), computeHmacSha256Signature: (v, k) => sb(crypto.createHmac('sha256', ub(k)).update(ub(v)).digest()),
      base64EncodeWebSafe: v => Buffer.from(typeof v === 'string' ? v : ub(v)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), base64DecodeWebSafe: s => { assert.equal(s.length % 4, 0); return sb(K.unb64u(s)); } },
    UrlFetchApp: { fetch(u, q){
      S.calls++; const m = q.method;
      if (u.includes('accounts:signUp')) return R(200, { refreshToken: 'r1', localId: 'AwayUid1' });
      if (u.includes('securetoken')) return R(200, { id_token: 'tk', refresh_token: 'r2', user_id: 'AwayUid1' });
      if (!u.startsWith('https://db.test/')){ S.pushes.push({ u, h: q.headers, body: q.payload }); return R(201, null); }
      const p = new URL(u).pathname.replace('/wsr/ROOMROOMROOMROOMROOM1/', '').replace('.json', '');
      assert(u.includes('auth=tk'));
      if (p === 'allow/AwayUid1') return R(200, S.allow ? true : null);
      if (p.startsWith('req/')){ S.req = JSON.parse(q.payload); return R(200, {}); }
      if (p === 'pc') return R(200, { on: S.pcOn });
      if (p === 'cmd' && m === 'post'){ const c = JSON.parse(q.payload); assert.equal(c.by, 'AwayUid1'); S.cmd = c; S.res.k1 = S.watchBox ? { ok: true, m: JSON.stringify(o.box) } : { ok: false, m: '"모르는 명령"' }; return R(200, { name: 'k1' }); }
      if (p === 'res/AwayUid1/k1'){ if (m === 'delete'){ delete S.res.k1; return R(200, null); } return R(200, S.res.k1 || null); }
      throw new Error('모르는 요청 ' + p);
    } } };
  const src = K.fillAway(fs.readFileSync(path.join(__dirname, '../pc-kit/away.gs'), 'utf8'), { apiKey: 'AK', databaseURL: 'https://db.test' }, 'ROOMROOMROOMROOMROOM1');
  assert(!/'__/.test(src)); vm.createContext(ctx); vm.runInContext(src, ctx); S.f = ctx; return S;
}
const box = { pub: keys.pub, priv: keys.priv, subs: [sub.endpoint], sched: K.DEFAULT_SCHED };
ok('처음 설정: 허락 요청과 5분 예약', () => { const g = google({ now: T(4, '15:00:00'), pcOn: true, box }); g.allow = false; g.f.setup(); g.f.setup(); assert.equal(g.trig, 1); assert.equal(g.req.name, '교회 밖 점검'); g.f.tick(); assert(!g.props.box); g.allow = true; g.f.tick(); assert(g.props.box); assert.equal(g.cmd.c, 'watchBox'); });
const ready = (now, pcOn) => { const g = google({ now: T(4, '15:00:00'), pcOn: true, box }); g.f.setup(); g.now = now; g.pcOn = pcOn; g.calls = 0; return g; };
ok('꺼져 있으면 한 번만 알림, 서명 맞음', () => { const g = ready(T(4, '19:49:00'), false); for (let i = 0; i < 30; i++){ g.f.tick(); g.now += 300e3; } assert.equal(g.pushes.length, 1); assert.equal(g.pushes[0].body, undefined); assert.equal(verify(g.pushes[0].h.Authorization).aud, 'https://fcm.googleapis.com'); g.now = T(5, '19:50:00'); g.f.tick(); assert.equal(g.pushes.length, 2); });
ok('시작 3분 안, 끝 15분 안, 쉬는 날에는 조용함', () => { for (const t of [T(4, '19:46:00'), T(4, '22:15:00'), T(6, '20:00:00'), T(4, '12:00:00')]){ const g = ready(t, false); g.f.tick(); assert.equal(g.pushes.length, 0); } });
ok('기도회 쉬는 날(off)에는 조용함', () => { for (const same of [true, false]){ const t = T(4, '19:50:00'), d = new Date(t + 9 * 3600e3 + (same ? 0 : 864e5)).toISOString().slice(0, 10), g = google({ now: T(4, '15:00:00'), pcOn: true, box: Object.assign({ off: [d] }, box) }); g.f.setup(); g.now = t; g.pcOn = false; g.f.tick(); assert.equal(g.pushes.length, same ? 0 : 1); } });
ok('1분 안에 다시 켜지면 조용함', () => { const g = ready(T(4, '19:50:00'), false); g.onSleep = () => { g.pcOn = true; }; g.f.tick(); assert.equal(g.pushes.length, 0); });
ok('점검할 시간이 아니면 인터넷도 쓰지 않음', () => { const g = ready(T(4, '17:00:00'), false); g.f.tick(); assert.equal(g.calls, 0); });
ok('PC에 기능이 아직 없을 때', () => { const g = google({ now: T(4, '20:00:00'), pcOn: true, box }); g.watchBox = false; g.f.setup(); assert(!g.props.box); g.pcOn = false; g.f.tick(); assert.equal(g.pushes.length, 0); });
ok('서명 50번 모두 맞음', () => { const g = ready(T(4, '20:00:00'), false); for (let i = 0; i < 50; i++) g.f.push(sub.endpoint, box); g.pushes.forEach(p => verify(p.h.Authorization)); });
/* 폰의 알림 받는 쪽(sw.js) */
ok('폰에 뜨는 알림', () => {
  const on = {}, shown = [], self = { addEventListener: (k, f) => on[k] = f, registration: { scope: 'https://a.test/', showNotification: (t, o) => { if (o.silent && o.vibrate) throw new TypeError('silent+vibrate'); shown.push([t, o]); } }, location: { origin: 'https://a.test' } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8'), { self, caches: {}, URL, fetch: () => {} });
  const push = d => on.push({ data: d && { json: () => JSON.parse(d) }, waitUntil(){} });
  push(null); assert(/꺼져 있는 것 같습니다/.test(shown[0][0])); assert.equal(shown[0][1].tag, 'wr-pc');
  push(JSON.stringify({ k: 'cam', t: K.TXT.cam[0], b: K.TXT.cam[1], tag: 'wr-cam' })); assert.equal(shown[1][0], '카메라가 안 켜진 것 같습니다'); assert(shown[1][1].requireInteraction);
  push(JSON.stringify({ k: 'ok', t: '됨', b: '', tag: 'wr-cam' })); assert(shown[2][1].silent); push('{'); assert.equal(shown.length, 4);
});
console.log('모두 ' + n + '개 통과');
