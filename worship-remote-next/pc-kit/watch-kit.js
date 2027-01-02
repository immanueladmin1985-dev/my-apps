'use strict';
/* 예배 준비 도우미(PC)용 점검·알림 부품. 다른 라이브러리가 필요 없습니다 (Node 16 이상, Electron main).
   - 알림 보내기: PC가 스스로 만든 키로 폰에 바로 보냅니다 (표준 Web Push: RFC 8291·8292).
   - 카메라 그림 판단: 까만 화면, 한 가지 색, 멈춘 화면을 가립니다.
   - 점검 순서: 언제 알리고 언제 조용히 할지 정합니다.
   쓰는 법과 약속은 GUIDE.md 에 있습니다. */
const crypto = require('crypto');
const https = require('https');

const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');

/* ---------- 키 ---------- */
// 처음 한 번만 만들고 PC 설정에 보관한다. priv 는 폰(state)이나 저장소, 로그에 남기지 않는다.
function makeKeys(){
  const e = crypto.createECDH('prime256v1'); e.generateKeys();
  const priv = Buffer.alloc(32); const p = e.getPrivateKey(); p.copy(priv, 32 - p.length);
  return { pub: b64u(e.getPublicKey()), priv: b64u(priv) };
}
function signKey(keys){
  const q = unb64u(keys.pub);
  return crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64u(q.subarray(1, 33)), y: b64u(q.subarray(33, 65)), d: keys.priv } });
}
function vapid(endpoint, keys, subject, now){
  const head = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const body = b64u(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor((now || Date.now()) / 1000) + 12 * 3600, sub: subject }));
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key: signKey(keys), dsaEncoding: 'ieee-p1363' });
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${keys.pub}`;
}

/* ---------- 알림 내용 잠그기 (aes128gcm) ---------- */
const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
function encrypt(sub, text, opt){
  const o = opt || {}, ua = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const e = crypto.createECDH('prime256v1'); if (o.priv) e.setPrivateKey(o.priv); else e.generateKeys();
  const as = e.getPublicKey(), salt = o.salt || crypto.randomBytes(16);
  const ikm = hmac(hmac(auth, e.computeSecret(ua)), Buffer.concat([Buffer.from('WebPush: info\0'), ua, as, Buffer.from([1])]));
  const prk = hmac(salt, ikm);
  const cek = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16);
  const nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12);
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const enc = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([as.length]), as, enc]);
}

/* 폰 하나에 보낸다. 답: { ok, gone, status }
   gone 이 true 면 그 폰은 알림을 껐거나 앱을 지운 것이므로 등록을 지운다. */
const PUSH_HOST = /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const okSub = s => { try{ const u = new URL(s.endpoint); return u.protocol === 'https:' && PUSH_HOST.test(u.hostname) && unb64u(s.keys.p256dh).length === 65 && unb64u(s.keys.auth).length === 16; }catch(e){ return false; } };
function sendPush(sub, msg, keys, opt){
  const o = opt || {};
  return new Promise(res => {
    let body, auth;
    try{ body = encrypt(sub, JSON.stringify(msg)); auth = vapid(sub.endpoint, keys, o.subject || SUBJECT); }catch(e){ return res({ ok: false, gone: false, status: 0, why: 'bad-sub' }); }
    const r = (o.request || https.request)(sub.endpoint, { method: 'POST', timeout: 15000, headers: { Authorization: auth, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'Content-Length': body.length, TTL: String(o.ttl || 1800), Urgency: 'high' } }, a => {
      a.resume(); a.on('end', () => res({ ok: a.statusCode >= 200 && a.statusCode < 300, gone: a.statusCode === 404 || a.statusCode === 410, status: a.statusCode }));
    });
    r.on('timeout', () => r.destroy()); r.on('error', () => res({ ok: false, gone: false, status: 0, why: 'net' }));
    r.end(body);
  });
}
const SUBJECT = 'https://immanueladmin1985-dev.github.io/my-apps/worship-remote/';

/* ---------- 요일과 시각 ---------- */
// 기본값: 월·화·목·토 기도회. d 는 요일(0=일 … 6=토), s·e 는 점검을 시작하고 끝내는 시각
const DEFAULT_SCHED = [{ d: [1, 2, 4, 6], s: '19:45', e: '22:25' }];
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
function cleanSched(list){
  if (!Array.isArray(list) || list.length > 14) throw new Error('점검 시각을 읽지 못했습니다.');
  return list.map(r => {
    const d = [...new Set((r && r.d) || [])].filter(x => Number.isInteger(x) && x >= 0 && x <= 6).sort();
    if (!d.length) throw new Error('요일을 하나 이상 골라 주세요.');
    if (!HM.test(r.s) || !HM.test(r.e) || r.s >= r.e) throw new Error('끝 시각은 시작 시각보다 늦어야 합니다.');
    return { d, s: r.s, e: r.e };
  });
}
const atHM = (now, hm) => { const d = new Date(now), p = hm.split(':'); d.setHours(+p[0], +p[1], 0, 0); return d.getTime(); };
// 지금 점검할 시간이면 { id, s, e } 아니면 null. 겹치는 줄은 하나로 잇는다.
function windowAt(sched, now){
  const day = new Date(now).getDay();
  const L = sched.filter(r => r.d.includes(day)).map(r => ({ s: atHM(now, r.s), e: atHM(now, r.e) })).sort((a, b) => a.s - b.s);
  const M = []; for (const w of L){ const p = M[M.length - 1]; if (p && w.s <= p.e) p.e = Math.max(p.e, w.e); else M.push(w); }
  const w = M.find(x => now >= x.s && now < x.e);
  return w ? { id: String(w.s), s: w.s, e: w.e } : null;
}

/* ---------- 카메라 그림 판단 ---------- */
/* px: 픽셀 값(BGRA, 4바이트씩). Windows 의 Electron 이면 nativeImage 의 toBitmap() 을 그대로 넣는다. RGBA 면 lim.rgba 를 true 로 준다.
   답: 'black' 까만 화면(카메라 꺼짐) · 'blue' 파란 화면(순차전원기 꺼짐) · 'flat' 그 밖의 한 가지 색 · 'ok'
   불 꺼진 예배당은 십자가 불빛만 조금 보이므로(실제 화면에서 밝은 점이 1% 남짓), 가장 밝은 0.1% 까지 어두울 때만 까만 화면으로 본다.
   파란 화면은 "신호 없음" 같은 글자가 있어도 알아보게, 점의 85% 이상이 같은 파란색이면 그렇게 본다. */
const LIM = { darkTop: 20, flatSpread: 6, blueShare: 0.85, blueNear: 24 };
function judgeFrame(px, lim){
  const k = Object.assign({}, LIM, lim), n = Math.floor(px.length / 4); if (!n) return 'unknown';
  const h = new Uint32Array(256), H = [0, 1, 2].map(() => new Uint32Array(256));
  const mn = [255, 255, 255], mx = [0, 0, 0];
  for (let i = 0; i < n * 4; i += 4){
    const y = (px[i] + px[i + 1] * 2 + px[i + 2]) >> 2; h[y]++;
    for (let c = 0; c < 3; c++){ const v = px[i + c]; H[c][v]++; if (v < mn[c]) mn[c] = v; if (v > mx[c]) mx[c] = v; }
  }
  let left = Math.floor(n * 0.001), top = 255; while (top > 0 && (left -= h[top]) >= 0) top--;
  if (top <= k.darkTop) return 'black';
  const mid = H.map(a => { let s = 0, v = 0; while ((s += a[v]) < n / 2) v++; return v; });
  const B = k.rgba ? mid[2] : mid[0], G = mid[1], R = k.rgba ? mid[0] : mid[2];
  if (B >= 70 && B - R >= 50 && B - G >= 30){
    let near = 0; for (let i = 0; i < n * 4; i += 4) if (Math.abs(px[i] - mid[0]) <= k.blueNear && Math.abs(px[i + 1] - mid[1]) <= k.blueNear && Math.abs(px[i + 2] - mid[2]) <= k.blueNear) near++;
    if (near / n >= k.blueShare) return 'blue';
  }
  if (Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) <= k.flatSpread) return 'flat';
  return 'ok';
}
/* 그림을 차례로 넣으면 상태를 알려 준다. 살아 있는 카메라는 잡음 때문에 두 그림이 완전히 같을 수 없으므로,
   완전히 같은 그림이 이어지면 'frozen'(신호가 끊긴 채 멈춘 화면)으로 본다. */
function createCam(lim){
  let last = '';
  return { look(px){
    const k = judgeFrame(px, lim), h = crypto.createHash('sha1').update(px).digest('hex'), same = h === last; last = h;
    return k === 'ok' && same ? 'frozen' : k;
  } };
}

/* ---------- 점검 순서 ---------- */
const WAIT = { obs: 60e3, live: 60e3, yt: 180e3, pw: 30e3, cam: 30e3 };
const TXT = {
  obs: ['OBS가 꺼져 있습니다', '교회 컴퓨터는 켜져 있습니다. 리모컨의 세팅에서 OBS를 다시 실행해 보세요.', 'OBS가 켜졌습니다'],
  live: ['방송이 안 나가고 있습니다', 'OBS는 켜져 있는데 방송이 시작되지 않았습니다.', '방송이 나가고 있습니다'],
  cut: ['방송이 끊겼습니다', '나가던 방송이 멈췄습니다. OBS를 확인해 주세요.', '방송이 다시 나가고 있습니다'],
  yt: ['유튜브 라이브가 시작되지 않았습니다', 'OBS는 보내고 있는데 유튜브가 아직 라이브가 아닙니다. 리모컨의 유튜브에서 시작해 주세요.', '유튜브 라이브가 시작됐습니다'],
  pw: ['순차전원기가 안 켜진 것 같습니다', '카메라 화면이 파랗게 나옵니다. 앰프도 꺼져 있을 수 있으니 순차전원기를 확인해 주세요.', '순차전원기가 켜졌습니다', '이어서 카메라가 켜졌는지 봅니다.'],
  cam: ['카메라가 안 켜진 것 같습니다', '강대상 카메라 화면이 30초 넘게 나오지 않습니다. 카메라 전원을 확인해 주세요.', '카메라 화면이 나오고 있습니다']
};
const END_EARLY = 15 * 60e3;   // 끝나기 15분 전부터 방송이 멈추면 예배가 끝난 것으로 본다
const MAX_EACH = 2;            // 같은 문제는 한 번의 예배에 많아야 두 번 알린다

/* o.load() → 지난 상태(객체 또는 null), o.save(상태), o.sched() → 점검 시각 목록
   tick({ obs, live, yt, cam }, now) 을 10초마다 부른다. 돌려주는 알림 목록을 켜진 폰 모두에 보낸다.
     obs, live, yt: true 됨 · false 안 됨 · null 알 수 없음
     cam: 'ok' · 'black' · 'blue' · 'flat' · 'frozen' · 'unknown'. 'blue' 면 카메라 대신 순차전원기 알림 하나만 나간다 */
function createWatch(o){
  let S = Object.assign({ win: '', k: {}, lived: false, done: false, tick: 0 }, o.load ? o.load() : null);
  const msg = (k, i) => ({ k: i ? 'ok' : k, t: TXT[k][i ? 2 : 0], b: i ? TXT[k][3] || '더 하실 일은 없습니다.' : TXT[k][1], tag: 'wr-' + (k === 'cut' ? 'live' : k) });
  let savedAt = 0;
  const keep = (now, must) => { if (o.save && (must || now - savedAt >= 60e3)){ savedAt = now; o.save(S); } };
  function tick(p, at){
    const now = at || Date.now(), w = windowAt(o.sched(), now), out = [];
    const was = S.tick; S.tick = now;
    if (!w){ keep(now); return { on: false, done: false, out }; }
    if (S.win !== w.id) S = { win: w.id, k: {}, lived: false, done: false, tick: now };
    // 점검할 시간인데 프로그램이 5분 넘게 꺼져 있었다면, 켜졌다고 한 번 알린다 (꺼짐 알림을 이 알림이 덮는다)
    if (now - Math.max(was, w.s) > 5 * 60e3) out.push({ k: 'ok', t: '교회 컴퓨터가 켜졌습니다', b: '이제 방송과 카메라를 점검합니다.', tag: 'wr-pc' });
    if (p.live === true) S.lived = true;
    if (S.lived && now >= w.e - END_EARLY && (p.live === false || p.obs === false)) S.done = true;
    if (!S.done){
      const liveK = S.lived ? 'cut' : 'live', obsOn = p.obs === true, camOn = obsOn && p.cam != null && p.cam !== 'unknown';
      const cond = { obs: p.obs, pw: camOn ? p.cam !== 'blue' : null, cam: camOn && p.cam !== 'blue' ? p.cam === 'ok' : null, yt: obsOn && p.live === true ? p.yt : null };
      cond[liveK] = obsOn ? p.live : null;
      for (const k of ['obs', 'live', 'cut', 'yt', 'pw', 'cam']){
        const v = cond[k], r = S.k[k] || (S.k[k] = { bad: 0, told: false, n: 0 });
        if (v === true || (k === 'live' && S.lived)){ if (r.told) out.push(msg(k, 1)); r.bad = 0; r.told = false; continue; }
        if (v !== false){ r.bad = 0; continue; }
        if (!r.bad) r.bad = now;
        if (!r.told && r.n < MAX_EACH && now - r.bad >= WAIT[k === 'cut' ? 'live' : k]){ r.told = true; r.n++; out.push(msg(k, 0)); }
      }
    }
    keep(now, out.length);
    return { on: true, done: S.done, out };
  }
  return { tick };
}

/* ---------- 교회 밖 점검 코드 ---------- */
// away.gs 의 빈칸을 채워 구글 앱스스크립트에 붙여 넣을 코드를 만든다. fb 는 Firebase 웹 설정(apiKey, databaseURL).
function fillAway(src, fb, room){
  const j = v => JSON.stringify(String(v));
  return src.replace("'__API_KEY__'", j(fb.apiKey)).replace("'__DB__'", j(fb.databaseURL)).replace("'__ROOM__'", j(room));
}

module.exports = { makeKeys, vapid, encrypt, sendPush, okSub, DEFAULT_SCHED, cleanSched, windowAt, judgeFrame, createCam, createWatch, fillAway, b64u, unb64u, SUBJECT, TXT };
