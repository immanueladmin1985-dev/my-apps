/* 카드 알림 받기: 폰의 '가계부 카드 알림' 앱(android/)이 보낸 카드 알림을 가계부에 적습니다. (js/calc.js, js/plan.js 와 함께 붙여 넣습니다)
   - 비밀키는 폰에만 있고, 가계부에는 확인용 지문(SHA-256)만 있습니다.
   - 카드번호와 이름은 저장하기 전에 지웁니다. 인증번호가 든 글은 읽지 않고 버립니다.
   - 형식을 아는 알림만 적고, 나머지는 '확인 필요'로 보냅니다. 형식은 SITE 의 backup/formats.json */
var SITE = 'https://immanueladmin1985-dev.github.io/my-apps/gagyebu/';
var KAKAO = 'com.kakao.talk';

function out_(t) { return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.TEXT); }
/* 배포한 주소를 한 번 열면, 그 주소를 가계부에 알려 줌 */
function doGet() {
  var u = ScriptApp.getService().getUrl(), old = get_('conf/hook');
  if (/\/exec$/.test(u || '') && (!old || old.url !== u)) commit_([set_('conf/hook', { url: u, v: 1, at: now_() })]);
  return out_(/\/exec$/.test(u || '') ? '준비됐습니다. 이제 폰에서 가계부를 열고 설정의 카드 알림으로 가 주세요.' : '웹 앱으로 배포한 주소로 열어 주세요.');
}
/* 답에 GAGYEBU 가 있으면 폰이 그만 보내고, 없으면 나중에 다시 보냄 */
function doPost(e) {
  var a = parsePost_((e && e.postData && e.postData.contents) || ''); if (!a) return out_('GAGYEBU NO');
  var dev = get_('devices/' + a.hash); if (!dev || !dev.on) return out_('GAGYEBU NO');
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return out_('WAIT');
  try {
    if (a.text === '연결 시험') { commit_([patch_('devices/' + a.hash, { test: now_() })]); return out_('GAGYEBU OK'); }
    if (!pass_(a)) { commit_([patch_('devices/' + a.hash, { drop: (dev.drop || 0) + 1 })]); return out_('GAGYEBU SKIP'); }
    take_(a, dev); commit_([patch_('devices/' + a.hash, { last: now_(), n: (dev.n || 0) + 1 })]);
    return out_('GAGYEBU OK');
  } catch (x) { console.error('알림을 적지 못했습니다: ' + x.message); return out_('WAIT'); } finally { lock.releaseLock(); }
}
function parsePost_(s) {
  if (s.length > 12000) return null; s = s.replace(/\r/g, '');
  var m = /^K:([\w-]{30,80})\nA:(.*)\nW:(.*)\nT:([\s\S]*?)\n-----\n([\s\S]*?)\n-----\n([\s\S]*)$/.exec(s); if (!m) return null;
  var x = m[5].trim(), y = m[6].trim(); if (/^\{not_/.test(y)) y = '';
  return { hash: hex_(m[1]), app: m[2].trim(), when: m[3].trim(), title: m[4].trim().slice(0, 80), text: (y.length > x.length ? y : x).slice(0, 2000) };
}
function hex_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { return ((b + 256) % 256).toString(16).padStart(2, '0'); }).join(''); }

/* 폰에서 거른 것을 여기서 한 번 더 거름. 통과하지 못하면 글을 어디에도 남기지 않음 */
var NAMES = [['samsung', /삼성/], ['kb', /KB|국민/i], ['woori', /우리/]];
function pass_(a) {
  var t = a.title + '\n' + a.text;
  if (/인증\s*(번호|코드)|비밀\s*번호|보안\s*코드|OTP/i.test(t) || !/승인|취소|자동결제/.test(t) || !/\d\s*(원|USD|달러)|\$\s*\d/.test(t)) return false;
  if (a.app === KAKAO && !/카드|KB국민/.test(a.title)) return false;
  return !!card_(a);
}
function card_(a) {
  var t = NAMES.filter(function (n) { return n[1].test(a.title); })[0]; if (t) return t[0];
  var best = '', at = 1e9; NAMES.forEach(function (n) { var i = a.text.search(n[1]); if (i >= 0 && i < at) { at = i; best = n[0]; } }); return best;
}
function mask_(s) {
  return scrub(String(s).replace(/\[Web발신\]\s*/g, '')).text
    .replace(/((?:카드|국민|KB|삼성|우리|비씨|BC)[\s\]\[()]*)\d[\d*]{3}(?![\d,]|\s?원)/g, '$1####').replace(/\((\d[\d*]{3})\)/g, '(####)')
    .replace(/[가-힣]\*[가-힣]{0,2}(?=님|\s|$)/g, '이름').replace(/[ \t]+/g, ' ').trim();
}

/* ---------- 읽기 ---------- */
function book_() {
  var c = CacheService.getScriptCache(), p = PropertiesService.getScriptProperties(), s = c.get('formats');
  if (!s) {
    try { var r = UrlFetchApp.fetch(SITE + 'backup/formats.json', { muteHttpExceptions: true }); if (r.getResponseCode() === 200 && JSON.parse(r.getContentText()).formats) { s = r.getContentText(); c.put('formats', s, 3600); p.setProperty('formats', s); } } catch (x) {}
    s = s || p.getProperty('formats') || '{"v":0,"formats":[],"unknown":[],"shops":{}}';
  }
  return JSON.parse(s);
}
/* 형식에 맞으면 { kind, card, amount, date, time, shop, inst }, 아니면 null */
function parse_(text, card, book, today) {
  for (var i = 0; i < book.formats.length; i++) {
    var f = book.formats[i]; if (f.card !== card) continue;
    var m = new RegExp(f.re).exec(text); if (!m) continue;
    var g = m.groups, amount = parseInt(g.amount.replace(/\D/g, ''), 10); if (!(amount > 0)) continue;
    var y = +today.slice(0, 4), md = '-' + pad2(+g.mo) + '-' + pad2(+g.d); if (!/^-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(md)) continue;
    var date = y + md; if (date > addDay(today, 2)) date = (y - 1) + md;
    return { kind: f.kind, card: card, amount: amount, date: date, time: g.h ? pad2(+g.h) + ':' + g.mi : '', shop: (g.shop || '').trim().slice(0, 60), inst: g.inst ? +g.inst : 0 };
  }
  return null;
}
function norm_(s) { return shopKey(s); }
function like_(a, b) { a = norm_(a); b = norm_(b); return a.length > 1 && b.length > 1 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0); }
/* 가장 길게 맞는 낱말의 항목. 고치신 것(plan 의 shop)이 기본보다 먼저 */
function classify_(shop, book, plan) {
  var n = norm_(shop), best = null, put = function (key, o, own) { var k = norm_(key); if (k.length > 1 && n.indexOf(k) >= 0 && (!best || k.length > best.len || (k.length === best.len && own))) best = Object.assign({ len: k.length }, o); };
  Object.keys(book.shops).forEach(function (c) { book.shops[c].forEach(function (k) { put(k, { cat: c }, false); }); });
  (book.unknown || []).forEach(function (k) { put(k, { pay: true }, false); });
  plan.forEach(function (p) { if (p.type === 'shop' && !p.deleted) put(p.v.name, p.v.fix ? { fix: p.v.fix } : { cat: p.v.cat }, true); });
  return best || {};
}
/* 카드로 나가는 고정비인지. 이번 달에 아직 알림으로 맞추지 않은 것 가운데 금액이 가장 가까운 것 */
function fixFor_(p, hit, plan) {
  var m = monthOf(p.date), l = plan.filter(function (f) { return f.type === 'fix' && !f.deleted && (f.v.pay === p.card || f.v.pay === 'card') && monthly(f.v, m) && !((f.v.over || {})[m] || {}).t; });
  var near = function (x) { return Math.abs(monthly(x.v, m).amount - p.amount); }, sort = function (x) { return x.sort(function (a, b) { return near(a) - near(b); }); };
  var by = sort(l.filter(function (f) { return hit.fix ? f.id === hit.fix : like_(f.v.name, p.shop); }))[0];
  return { sure: by || null, maybe: by ? null : l.filter(function (f) { return near(f) === 0; })[0] || null };
}

/* ---------- 적기 ---------- */
function take_(a, dev) {
  var card = card_(a), text = mask_(a.text), id = hex_([a.hash, a.app, a.when, a.title, a.text].join('\n')).slice(0, 24);
  if (get_('inbox/' + id)) return; // 다시 보낸 것
  var it = { id: id, owner: dev.owner, at: now_(), c: Date.now(), app: a.app === KAKAO ? 'kakao' : 'sms', card: card, text: text, state: 'new', what: '', why: '', tx: '', p: null };
  judge_(it, load_(), book_());
}
function load_() {
  var today = ymd(new Date()), from = addDay(today, -70);
  return { today: today, tx: find_('tx', 'date', from), plan: list_('plan'), limits: list_('limits'), inbox: find_('inbox', 'c', Date.now() - 5 * 864e5) };
}
/* 알림 하나를 보고 어디에 적을지 정함 */
function judge_(it, D, book) {
  var p = it.p = parse_(it.text, it.card, book, D.today), w = [], ask = function (why, x) { it.state = 'new'; it.why = why; if (x) it.tx = x; w.push(inbox_(it)); commit_(w); return it; }, end = function (what, x) { it.state = 'ok'; it.what = what; it.why = ''; it.tx = x || ''; w.push(inbox_(it)); commit_(w); return it; };
  if (!p) return ask('read');
  var mins = function (q) { return q.time ? Date.parse(q.date + 'T' + q.time + ':00+09:00') / 6e4 : null; };
  var twin = D.inbox.filter(function (o) { var q = o.p; return o.id !== it.id && q && q.card === p.card && q.amount === p.amount && (q.kind === 'cancel') === (p.kind === 'cancel') && o.what !== 'same' && like_(q.shop, p.shop) && (mins(q) != null && mins(p) != null ? Math.abs(mins(q) - mins(p)) <= 3 : q.date === p.date); })[0];
  if (twin) { if (twin.app !== it.app && twin.p.kind === p.kind) return end('same', twin.tx); return ask('twice', twin.tx || ''); }
  if (p.kind === 'cancel') return cancel_(it, D, w, ask, end);
  var hit = classify_(p.shop, book, D.plan), fx = fixFor_(p, hit, D.plan);
  var hand = D.tx.filter(function (t) { return !t.deleted && !t.src && t.pay === p.card && t.amount === p.amount && t.date === p.date; })[0];
  if (hand) return ask('hand', hand.id);
  if (p.inst > 1) return ask('inst');
  if (fx.sure) { w.push.apply(w, fixWrites_(fx.sure, p, it)); return end('fix', fx.sure.id); }
  if (fx.maybe) { it.fix = fx.maybe.id; return ask('fix'); }
  if (hit.pay) return ask('pay');
  if (!hit.cat) return ask('cat');
  var t = { date: p.date, time: p.time, amount: p.amount, cat: hit.cat, pay: p.card, inst: 0, shop: p.shop, memo: '', who: it.owner, by: it.owner, proxy: false, hidden: false, deleted: false, c: it.c, updatedAt: now_(), updatedBy: it.owner, src: 'a:' + it.id };
  w.push.apply(w, txWrites_('a' + it.id, t, 'create', true)); end('tx', 'a' + it.id);
  try { crossed_(D, Object.assign({ id: 'a' + it.id }, t)); } catch (x) { console.error('한도 알림: ' + x.message); }
  return it;
}
/* 취소: 가게와 금액이 같은 원래 결제를 지움. 금액이 다르거나 못 찾으면 물어봄 */
function cancel_(it, D, w, ask, end) {
  var p = it.p, dt = function (x) { return x.date + (x.time || '99:99'); };
  var shop = function (t) { if (!t.hidden) return t.shop; var s = get_('secret/' + t.id); return (s && s.shop) || ''; };
  var l = D.tx.filter(function (t) { return !t.deleted && t.pay === p.card && t.amount === p.amount && dt(t) <= dt(p) && like_(shop(t), p.shop); }).sort(function (a, b) { return dt(b).localeCompare(dt(a)) || b.c - a.c; });
  if (l[0]) { var t = Object.assign({}, l[0], { deleted: true, updatedAt: now_(), updatedBy: it.owner }), id = t.id; delete t.id; w.push.apply(w, txWrites_(id, t, 'delete', false)); return end('cancel', id); }
  var q = D.inbox.filter(function (o) { return o.state === 'new' && o.p && o.p.kind !== 'cancel' && o.p.card === p.card && o.p.amount === p.amount && dt(o.p) <= dt(p) && like_(o.p.shop, p.shop); })[0];
  if (q) { w.push(patch_('inbox/' + q.id, { state: 'skip', what: 'cancel' })); return end('cancel', ''); }
  return ask('cancel');
}
function txWrites_(id, t, act, isNew) {
  var lid = Utilities.getUuid().replace(/-/g, ''), after = {}; Object.keys(t).forEach(function (k) { if (['shop', 'memo', 'updatedAt', 'log'].indexOf(k) < 0) after[k] = t[k]; });
  var text = !t.hidden, d = Object.assign({}, t, { log: lid }), w = [set_('tx/' + id, d, isNew), set_('logs/' + lid, { key: id, by: t.updatedBy, at: now_(), c: Date.now(), act: act, after: after, text: text }, true)];
  if (text) w.push(set_('logtext/' + lid, { key: id, by: t.updatedBy, shop: t.shop, memo: t.memo }, true));
  return w;
}
/* 고정비는 생활비에서 빼지 않고 그달 금액만 실제 금액으로 */
function fixWrites_(f, p, it) {
  var v = JSON.parse(JSON.stringify(f.v)), m = monthOf(p.date), lid = Utilities.getUuid().replace(/-/g, ''); v.over = v.over || {}; v.over[m] = { a: p.amount, d: p.date, t: it.id }; if (v.pay === 'card') v.pay = p.card;
  var d = { type: 'fix', v: v, deleted: false, c: f.c, updatedBy: it.owner, updatedAt: now_(), log: lid };
  return [set_('plan/' + f.id, d), set_('logs/' + lid, { key: 'plan:' + f.id, by: it.owner, at: now_(), c: Date.now(), act: 'edit', after: { type: 'fix', v: v, deleted: false, c: f.c, updatedBy: it.owner }, text: false }, true)];
}
function inbox_(it) { var d = Object.assign({}, it); delete d.id; return set_('inbox/' + it.id, d); }
/* 형식을 새로 배웠으면, 읽지 못해 남아 있던 알림을 다시 읽음 */
function again_() {
  var b = book_(), p = PropertiesService.getScriptProperties(); if (p.getProperty('formats_v') === String(b.v)) return 0;
  var n = 0; find_('inbox', 'c', 0).filter(function (x) { return x.state === 'new' && x.why === 'read'; }).sort(function (x, y) { return x.c - y.c; }).forEach(function (x) { var D = load_(); if (parse_(x.text, x.card, b, D.today)) { judge_(x, D, b); n++; } });
  p.setProperty('formats_v', String(b.v)); return n;
}

/* ---------- 폰 알림 ---------- */
function crossed_(D, t) {
  var m = monthOf(t.date); if (m !== monthOf(D.today)) return; var lim = {}; D.limits.forEach(function (l) { lim[l.id] = l; });
  var a = summary(D.tx, lim, m, D.today), b = summary(D.tx.concat([t]), lim, m, D.today), rank = { '': 0, warn: 1, over: 2 };
  b.cats.forEach(function (c, i) {
    if (rank[c.level] <= rank[a.cats[i].level]) return; var count = c.maxN && level(c.used, c.limit) !== c.level;
    push_(c.name + (c.level === 'over' ? ' 한도를 넘었습니다' : count ? ' ' + c.maxN + '회를 모두 썼습니다' : ' 한도의 80%를 썼습니다'), count ? c.n + '회 주문했습니다.' : c.left < 0 ? won(-c.left) + ' 넘었습니다.' : won(c.left) + ' 남았습니다.', 'cat-' + c.id);
  });
}
/* 날마다 아침: 카드 출금 3일 전부터 잔액이 모자라면 알림 */
function daily() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return;
  try {
    again_(); var lim = {}; list_('limits').forEach(function (l) { lim[l.id] = l; });
    var ctx = { tx: list_('tx'), limits: lim, plan: list_('plan'), today: ymd(new Date()) }, bal = planOf(ctx, 'bal'), x = cardAlert(ctx, bal && bal.v); if (!x) return;
    var day = function (d) { return (+d.slice(5, 7)) + '월 ' + (+d.slice(8, 10)) + '일'; };
    if (x.ask) push_('통장 잔액을 적어 주세요', day(x.b.date) + '에 ' + payOf(x.b.k).name + ' 카드값 ' + won(x.b.total) + '이 나갑니다.', 'card');
    else push_('통장 잔액이 모자랍니다', day(x.date) + '에 ' + won(x.short) + '이 모자랍니다.', 'card');
  } finally { lock.releaseLock(); }
}
function push_(title, body, tag) {
  list_('push').forEach(function (d) {
    var r = UrlFetchApp.fetch('https://fcm.googleapis.com/v1/projects/' + PROJECT + '/messages:send', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT }, payload: JSON.stringify({ message: { token: d.token, data: { title: title, body: body, tag: tag }, webpush: { headers: { Urgency: 'high', TTL: '43200' } } } }) });
    var code = r.getResponseCode(); if (code === 404) commit_([{ delete: full_('push/' + d.id) }]); else commit_([patch_('push/' + d.id, { sent: now_(), code: code })]);
  });
}
/* 폰 알림이 되는지 보는 시험. 함수 목록에서 골라 실행 */
function testPush() { push_('가계부 알림 시험', '이 알림이 보이면 폰 알림이 됩니다.', 'test'); }

/* ---------- Firestore 쓰기 ---------- */
function now_() { return { ts: new Date().toISOString() }; }
function full_(path) { return 'projects/' + PROJECT + '/databases/(default)/documents/' + path; }
function enc_(x) {
  if (x === null || x === undefined) return { nullValue: null }; if (typeof x === 'string') return { stringValue: x }; if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x }; if (Array.isArray(x)) return { arrayValue: { values: x.map(enc_) } };
  if (x.ts) return { timestampValue: x.ts }; return { mapValue: { fields: fields_(x) } };
}
function fields_(o) { var f = {}; Object.keys(o).forEach(function (k) { f[k] = enc_(o[k]); }); return f; }
function set_(path, o, isNew) { var w = { update: { name: full_(path), fields: fields_(o) } }; if (isNew) w.currentDocument = { exists: false }; return w; }
function patch_(path, o) { return { update: { name: full_(path), fields: fields_(o) }, updateMask: { fieldPaths: Object.keys(o) }, currentDocument: { exists: true } }; }
function commit_(w) { call_(BASE + ':commit', { writes: w }); }
function get_(path) {
  var r = UrlFetchApp.fetch(BASE + '/' + path, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT }, muteHttpExceptions: true }), c = r.getResponseCode();
  if (c === 404) return null; if (c !== 200) throw new Error('가계부를 읽지 못했습니다 (' + c + ')'); return doc_(JSON.parse(r.getContentText()));
}
function find_(name, field, from) {
  return call_(BASE + ':runQuery', { structuredQuery: { from: [{ collectionId: name }], where: { fieldFilter: { field: { fieldPath: field }, op: 'GREATER_THAN_OR_EQUAL', value: enc_(from) } } } }).filter(function (x) { return x.document; }).map(function (x) { return doc_(x.document); });
}
