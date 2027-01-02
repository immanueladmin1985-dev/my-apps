/* 부부 가계부 자동 백업: 날마다 새벽에 Firebase 의 가계부를 이 시트에 사본으로 적습니다.
   시트에서 숫자를 고쳐도 가계부 앱은 바뀌지 않습니다. 숨긴 가게 이름은 적지 않습니다.
   처음 한 번: 위에서 start 를 고르고 실행. 그 뒤로는 저절로 돌아갑니다. */
var PROJECT = 'FIREBASE_PROJECT_ID';
var BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents';
var CAT = { dining: '외식·카페', delivery: '배달', shopping: '쇼핑·장보기', cvs: '편의점', fuel: '주유', medical: '병원·약국', etc: '기타', reserve: '비상금' };
var PAY = { cash: '현금', transfer: '송금', kb: 'KB', samsung: '삼성', woori: '우리', bank: '통장', card: '카드 미정' };
var TYPE = { inc: '수입', fix: '고정비', card: '카드 결제일', bill: '카드값', inst: '할부', recv: '받을 돈', bal: '통장 잔액', shop: '가게 분류' };
var ACT = { create: '적음', edit: '고침', 'delete': '지움', restore: '되살림', limit: '한도 정함' };

function start() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (['backup', 'daily'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
  backup();
  ScriptApp.newTrigger('backup').timeBased().everyDays(1).atHour(3).inTimezone('Asia/Seoul').create();
  if (typeof daily === 'function') ScriptApp.newTrigger('daily').timeBased().everyDays(1).atHour(9).inTimezone('Asia/Seoul').create();
  Logger.log('끝났습니다. 시트에 사본이 생겼고, 날마다 새벽 3시쯤 저절로 백업합니다.');
}
function onOpen() { try { SpreadsheetApp.getActiveSpreadsheet().addMenu('가계부', [{ name: '지금 백업하기', functionName: 'backup' }]); } catch (e) {} }

function backup() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return;
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), names = {};
    list_('members').forEach(function (d) { names[d.id] = d.name; });
    var who = function (u) { return names[u] || ''; };
    var tx = list_('tx'), limits = list_('limits'), plan = list_('plan');
    keep_('tx', tx.length); keep_('plan', plan.length); // 가계부는 완전히 지우는 일이 없으니, 줄었으면 잘못 읽은 것

    tx.sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time) || b.c - a.c; });
    write_(ss, '내역', ['날짜', '시각', '금액', '항목', '결제수단', '할부', '가게', '메모', '쓴 사람', '적은 사람', '대신 결제', '지움', '번호'], tx.map(function (t) {
      return [t.date, t.time, t.amount, CAT[t.cat] || t.cat, PAY[t.pay] || t.pay, t.inst > 1 ? t.inst + '개월' : '', t.hidden ? '숨김' : t.shop, t.hidden ? '숨김' : t.memo, who(t.who), who(t.by), t.proxy ? 'O' : '', t.deleted ? 'O' : '', t.id];
    }));

    var ids = Object.keys(CAT).filter(function (k) { return k !== 'reserve'; });
    limits.sort(function (a, b) { return a.id.localeCompare(b.id); });
    write_(ss, '한도', ['달'].concat(ids.map(function (k) { return CAT[k]; }), ['배달 횟수']), limits.map(function (l) { return [l.id].concat(ids.map(function (k) { return (l.items && l.items[k]) || 0; }), [l.deliveryCount]); }));

    plan.sort(function (a, b) { return a.type.localeCompare(b.type) || String(a.v.name || a.id).localeCompare(String(b.v.name || b.id)); });
    write_(ss, '예정', ['종류', '이름', '금액', '날짜', '나가는 곳', '시작', '끝', '지움', '모든 내용', '번호'], plan.map(function (p) {
      var v = p.v, pay = v.pay || v.k || (p.type === 'card' ? p.id.slice(5) : '');
      return [TYPE[p.type] || p.type, v.name || (v.m ? v.m + ' 카드값' : ''), num_(v.amount, v.principal, v.monthly), v.day ? (v.day === 31 ? '말일' : v.day + '일') : v.payDay ? v.payDay + '일' : v.date || v.due || '', PAY[pay] || pay, v.from || v.first || '', v.to || v.last || '', p.deleted ? 'O' : '', JSON.stringify(v), p.id];
    }));

    var added = logs_(ss, who);
    write_(ss, '안내', ['가계부 백업', ''], [['마지막 백업', Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm')], ['내역', tx.length + '건'], ['예정', plan.length + '건'], ['새로 더한 기록', added + '건'], ['알아 두실 것', '이 시트는 사본입니다. 여기서 고쳐도 가계부 앱은 바뀌지 않고, 다음 백업 때 앱 내용으로 다시 적힙니다.']]);
    ss.toast('백업했습니다');
  } finally { lock.releaseLock(); }
}

/* 바뀐 기록은 더하기만 되는 자료라서 새것만 이어 적음 */
function logs_(ss, who) {
  var head = ['시각', '누가', '한 일', '무엇', '바뀐 뒤 내용', '번호'], sh = ss.getSheetByName('바뀐 기록');
  if (!sh) { sh = ss.insertSheet('바뀐 기록'); sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
  var last = sh.getLastRow(), seen = {}, from = '1970-01-01T00:00:00Z';
  if (last > 1) { sh.getRange(2, 6, last - 1, 1).getValues().forEach(function (r) { seen[String(r[0]).split(' ')[0]] = true; }); from = String(sh.getRange(last, 6).getValue()).split(' ')[1] || from; }
  var n = 0;
  while (true) {
    var got = call_(BASE + ':runQuery', { structuredQuery: { from: [{ collectionId: 'logs' }], where: { fieldFilter: { field: { fieldPath: 'at' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: from } } }, orderBy: [{ field: { fieldPath: 'at' } }], limit: 1000 } })
      .filter(function (x) { return x.document; }).map(function (x) { return doc_(x.document); });
    var fresh = got.filter(function (l) { return !seen[l.id]; });
    if (!fresh.length) return n;
    var rows = fresh.map(function (l) {
      seen[l.id] = true; var a = l.after || {}, k = String(l.key), what = k.indexOf('limit:') === 0 ? '한도 ' + k.slice(6) : k.indexOf('plan:') === 0 ? (TYPE[a.type] || '예정') + ' ' + ((a.v && a.v.name) || '') : '내역 ' + (a.date || '') + ' ' + (CAT[a.cat] || '') + ' ' + (a.amount || '');
      return [Utilities.formatDate(new Date(l.at), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'), who(l.by), ACT[l.act] || l.act, what, JSON.stringify(a), l.id + ' ' + l.at].map(safe_);
    });
    room_(sh, sh.getLastRow() + rows.length, head.length);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, head.length).setNumberFormat('@').setValues(rows); n += rows.length;
    if (got.length < 1000) return n; from = got[got.length - 1].at;
  }
}
function num_() { for (var i = 0; i < arguments.length; i++) if (arguments[i]) return arguments[i]; return ''; }
/* 셀이 계산식이나 다른 날짜로 바뀌지 않게 */
function safe_(x) { if (x == null) return ''; return typeof x === 'string' && (/^[=+\-@]/.test(x) || /^\d{4}-\d{2}$/.test(x)) ? "'" + x : x; }
function room_(sh, rows, cols) { if (sh.getMaxRows() < rows) sh.insertRowsAfter(sh.getMaxRows(), rows - sh.getMaxRows()); if (sh.getMaxColumns() < cols) sh.insertColumnsAfter(sh.getMaxColumns(), cols - sh.getMaxColumns()); }
function write_(ss, name, head, rows) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name), all = [head].concat(rows).map(function (r) { return r.map(safe_); });
  room_(sh, all.length, head.length); sh.clearContents(); sh.getRange(1, 1, all.length, head.length).setValues(all);
  sh.getRange(1, 1, 1, head.length).setFontWeight('bold'); sh.setFrozenRows(1);
}
function keep_(k, n) {
  var p = PropertiesService.getScriptProperties(), old = +p.getProperty('n_' + k) || 0;
  if (n < old) throw new Error('읽은 ' + k + ' 자료가 지난번(' + old + '건)보다 적어서(' + n + '건) 백업을 멈췄습니다. 시트의 지난 사본은 그대로 있습니다.');
  p.setProperty('n_' + k, String(n));
}
function list_(name) {
  var out = [], token = '';
  do { var r = call_(BASE + '/' + name + '?pageSize=300' + (token ? '&pageToken=' + encodeURIComponent(token) : '')); (r.documents || []).forEach(function (d) { out.push(doc_(d)); }); token = r.nextPageToken || ''; } while (token);
  return out;
}
function call_(url, body) {
  var o = { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT }, muteHttpExceptions: true };
  if (body) { o.method = 'post'; o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch(url, o), code = r.getResponseCode();
  if (code !== 200) { var m = ''; try { var j = JSON.parse(r.getContentText()); m = ((j.length ? j[0] : j).error || {}).message || ''; } catch (e) {} throw new Error('가계부를 읽지 못했습니다 (' + code + '). ' + m); }
  return JSON.parse(r.getContentText());
}
function doc_(d) { var o = map_(d.fields || {}); o.id = d.name.split('/').pop(); return o; }
function map_(f) { var o = {}; for (var k in f) o[k] = val_(f[k]); return o; }
function val_(x) {
  if ('integerValue' in x) return Number(x.integerValue); if ('doubleValue' in x) return x.doubleValue; if ('mapValue' in x) return map_(x.mapValue.fields || {});
  if ('arrayValue' in x) return (x.arrayValue.values || []).map(val_); if ('nullValue' in x) return null;
  return 'stringValue' in x ? x.stringValue : 'booleanValue' in x ? x.booleanValue : x.timestampValue;
}
