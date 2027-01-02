/* 교회 밖 점검 (구글 앱스스크립트)
   교회 컴퓨터가 꺼져 있으면 컴퓨터가 스스로 알릴 수 없으므로, 구글이 5분마다 대신 봅니다.
   쓰는 법: 1) 이 글 전체를 붙여 넣고 저장  2) 위에서 setup 을 고르고 실행  3) 교회 컴퓨터에 뜨는 창에서 [허락]
   그만두려면 stop 을 실행합니다. 이 코드는 켜짐 여부만 읽고, 교회 컴퓨터를 조작하지 않습니다. */
var API_KEY = '__API_KEY__';
var DB = '__DB__';
var ROOM = '__ROOM__';
var NAME = '교회 밖 점검';
var SUBJECT = 'https://immanueladmin1985-dev.github.io/my-apps/worship-remote/';
var GRACE = 3 * 60000, END_EARLY = 15 * 60000, KST = 9 * 3600000;

function setup() {
  var P = props();
  if (!P.getProperty('rt')) {
    var r = call('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + API_KEY, 'post', { returnSecureToken: true });
    P.setProperties({ rt: r.refreshToken, uid: r.localId });
  }
  clearTriggers();
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(5).create();
  var A = login();
  if (db(A, 'allow/' + A.uid)) { tick(); Logger.log('이미 연결되어 있습니다. 점검을 켰습니다.'); return; }
  db(A, 'req/' + A.uid, 'put', { name: NAME, t: { '.sv': 'timestamp' } });
  Logger.log('교회 컴퓨터에 뜬 창에서 "' + NAME + '"의 [허락]을 눌러 주세요. 확인 번호는 ' + code4(A.uid) + ' 입니다.');
}
function stop() { clearTriggers(); Logger.log('점검을 껐습니다.'); }

// 5분마다 구글이 부른다
function tick() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return;
  try { look(); } catch (e) { console.log('이번 점검은 건너뜁니다: ' + String(e && e.message).split('\n')[0].slice(0, 80)); } finally { lock.releaseLock(); }
}
function look() {
  var P = props(), now = Date.now(), box = JSON.parse(P.getProperty('box') || 'null'), age = now - Number(P.getProperty('boxAt') || 0);
  // off: 기도회 쉬는 날(한국 날짜)에는 보지 않는다
  var w = box && (box.off || []).indexOf(new Date(now + KST).toISOString().slice(0, 10)) < 0 ? windowAt(box.sched, now) : null;
  // 점검할 시간이 아니면 여섯 시간에 한 번만 새 설정을 받으러 간다
  if (!w && box && age < 6 * 3600000) return;
  var A = login();
  if (!db(A, 'allow/' + A.uid)) { console.log('아직 허락받지 않았습니다.'); return; }
  if (isOn(A)) { if (!box || age > 3600000) fetchBox(A, P); return; }
  if (!w || now < w.s + GRACE || now >= w.e - END_EARLY || P.getProperty('sent') === w.id) return;
  // 잠깐 끊긴 것일 수 있으니 1분 뒤 다시 본다
  Utilities.sleep(60000);
  if (isOn(A)) return;
  var ok = 0;
  (box.subs || []).forEach(function (u) { if (push(u, box)) ok++; });
  if (ok) P.setProperty('sent', w.id);
  console.log('교회 컴퓨터 꺼짐 알림 ' + ok + '개 보냄');
}
function isOn(A) { var v = db(A, 'pc'); return !!(v && v.on); }

// 점검 시각과 알림 받을 폰 목록을 교회 컴퓨터에서 받아 둔다
function fetchBox(A, P) {
  var id = db(A, 'cmd', 'post', { by: A.uid, c: 'watchBox', a: '{}', t: { '.sv': 'timestamp' } }).name;
  for (var i = 0; i < 10; i++) {
    Utilities.sleep(2000);
    var v = db(A, 'res/' + A.uid + '/' + id);
    if (!v) continue;
    db(A, 'res/' + A.uid + '/' + id, 'delete');
    if (!v.ok) { console.log('교회 컴퓨터 프로그램에 아직 점검 기능이 없습니다.'); return; }
    var b = JSON.parse(v.m);
    if (b && b.pub && b.priv && b.sched) P.setProperties({ box: JSON.stringify({ pub: b.pub, priv: b.priv, subs: b.subs || [], sched: b.sched, off: b.off || [] }), boxAt: String(Date.now()) });
    return;
  }
}

/* ---------- 데이터베이스 ---------- */
function props() { return PropertiesService.getScriptProperties(); }
function call(url, method, body) {
  var o = { method: method || 'get', muteHttpExceptions: true };
  if (body !== undefined) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch(url, o), c = r.getResponseCode();
  if (c < 200 || c >= 300) throw new Error('응답 ' + c);
  return JSON.parse(r.getContentText() || 'null');
}
function login() {
  var P = props(), r = call('https://securetoken.googleapis.com/v1/token?key=' + API_KEY, 'post', { grant_type: 'refresh_token', refresh_token: P.getProperty('rt') });
  if (r.refresh_token) P.setProperty('rt', r.refresh_token);
  return { uid: r.user_id, tk: r.id_token };
}
function db(A, path, method, body) { return call(DB + '/wsr/' + ROOM + '/' + path + '.json?auth=' + A.tk, method, body); }
function code4(uid) { var h = 0; for (var i = 0; i < uid.length; i++) h = (h * 31 + uid.charCodeAt(i)) >>> 0; return ('000' + h % 10000).slice(-4); }
function clearTriggers() { ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); }); }

/* ---------- 점검할 시간 (한국 시각) ---------- */
function windowAt(sched, now) {
  var k = new Date(now + KST), day = k.getUTCDay(), base = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - KST;
  var at = function (hm) { var p = hm.split(':'); return base + (+p[0] * 60 + +p[1]) * 60000; };
  var L = sched.filter(function (r) { return r.d.indexOf(day) >= 0; }).map(function (r) { return { s: at(r.s), e: at(r.e) }; }).sort(function (a, b) { return a.s - b.s; });
  var M = [];
  L.forEach(function (w) { var p = M[M.length - 1]; if (p && w.s <= p.e) p.e = Math.max(p.e, w.e); else M.push(w); });
  for (var i = 0; i < M.length; i++) if (now >= M[i].s && now < M[i].e) return { id: String(M[i].s), s: M[i].s, e: M[i].e };
  return null;
}

/* ---------- 알림 (내용 없이 보내면 폰이 "교회 컴퓨터가 꺼져 있는 것 같습니다"로 보여 준다) ---------- */
function push(endpoint, box) {
  var m = /^(https:\/\/[^\/]+)\//.exec(endpoint); if (!m) return false;
  var jwt = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64(JSON.stringify({ aud: m[1], exp: Math.floor(Date.now() / 1000) + 43200, sub: SUBJECT }));
  jwt += '.' + b64(sign(jwt, box.priv));
  var c = UrlFetchApp.fetch(endpoint, { method: 'post', muteHttpExceptions: true, headers: { Authorization: 'vapid t=' + jwt + ', k=' + box.pub, TTL: '1800', Urgency: 'high' } }).getResponseCode();
  return c >= 200 && c < 300;
}
function b64(v) { return Utilities.base64EncodeWebSafe(v).replace(/=+$/, ''); }

/* ES256 서명: 앱스스크립트에는 이 서명이 없어서 P-256 계산을 직접 한다 */
var Pp = BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff');
var Nn = BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
var Gx = BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296');
var Gy = BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5');
function mod(a, m) { var r = a % m; return r < BigInt(0) ? r + m : r; }
function inv(a, m) { var x = mod(a, m), y = m, u = BigInt(1), v = BigInt(0), q, t; while (x > BigInt(1)) { q = y / x; t = y - q * x; y = x; x = t; t = v - q * u; v = u; u = t; } return mod(u, m); }
function add(a, b) {
  if (!a) return b; if (!b) return a;
  var l;
  if (a[0] === b[0]) { if (mod(a[1] + b[1], Pp) === BigInt(0)) return null; l = mod((BigInt(3) * a[0] * a[0] - BigInt(3)) * inv(BigInt(2) * a[1], Pp), Pp); }
  else l = mod((b[1] - a[1]) * inv(b[0] - a[0], Pp), Pp);
  var x = mod(l * l - a[0] - b[0], Pp);
  return [x, mod(l * (a[0] - x) - a[1], Pp)];
}
function mul(k, p) { var r = null; while (k > BigInt(0)) { if (k & BigInt(1)) r = add(r, p); p = add(p, p); k >>= BigInt(1); } return r; }
function toBig(bytes) { return BigInt('0x' + bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('')); }
function toBytes(n) { var h = ('0'.repeat(64) + n.toString(16)).slice(-64), o = []; for (var i = 0; i < 64; i += 2) { var b = parseInt(h.substr(i, 2), 16); o.push(b > 127 ? b - 256 : b); } return o; }
function sign(text, priv) {
  var key = Utilities.base64DecodeWebSafe(priv + '='), d = toBig(key);
  var hash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8), z = toBig(hash);
  for (var i = 0; i < 20; i++) {
    var seed = hash.concat(Utilities.newBlob(Utilities.getUuid() + Utilities.getUuid()).getBytes());
    var k = mod(toBig(Utilities.computeHmacSha256Signature(seed, key)), Nn); if (k === BigInt(0)) continue;
    var r = mod(mul(k, [Gx, Gy])[0], Nn); if (r === BigInt(0)) continue;
    var s = mod(inv(k, Nn) * (z + r * d), Nn); if (s === BigInt(0)) continue;
    return toBytes(r).concat(toBytes(s));
  }
  throw new Error('서명하지 못했습니다');
}
