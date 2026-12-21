// 말씨정원 푸시 알림 보내기 (GitHub Actions 예약 작업이 15분마다 실행한다)
// 필요한 것: 저장소 비밀값 MALSSI_FIREBASE_SA (Firebase 서비스 계정 키 JSON 전체)
// 폰이 올린 push/<uid> = { tk, on:{s,k,f}, at:'20:00', tz:540, day, streak, nm, fid, sent:{s,k,f} }
'use strict';
const admin = require('firebase-admin');

const DB_URL = 'https://speak-garden-default-rtdb.asia-southeast1.firebasedatabase.app';
const STREAK_AT = '21:00';          // 연속 기록 알림 시각
const QUIET_FROM = '23:00', QUIET_TO = '08:00';   // 친구 소식을 보내지 않는 밤 시간
const DRY = process.argv.includes('--dry');

function pad(n) { return (n < 10 ? '0' : '') + n; }
function localNow(tz) { const d = new Date(Date.now() + (tz || 540) * 60000); return { day: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()), hm: pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) }; }
function addDay(day, n) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function josa(w, a, b) { const c = String(w || '').slice(-1).charCodeAt(0); if (c < 0xac00 || c > 0xd7a3) return w + a + '(' + b + ')'; return w + ((c - 0xac00) % 28 ? a : b); }
function cut(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; }

// 친구 소식: finbox(친구 신청·목표 선물·배틀 결과), 채팅, 가족 선물
const FIN = { fok: n => josa(n, '과', '와') + ' 친구가 됐어요', greq: n => josa(n, '이', '가') + ' 목표 선물을 부탁했어요', gok: n => josa(n, '이', '가') + ' 목표 선물을 보내 줬어요', gdone: n => josa(n, '이', '가') + ' 선물 받기를 마쳤어요', bugres: n => n + ' 님과의 곤충 배틀 결과가 왔어요' };
async function friendNews(db, uid, p, since) {
  const items = [];
  const [fin, fr] = await Promise.all([db.ref('finbox/' + uid).once('value'), db.ref('friends/' + uid).once('value')]);
  Object.values(fin.val() || {}).forEach(m => { if (m && FIN[m.t] && m.at > since) items.push({ at: m.at, text: FIN[m.t](cut(m.fname || '친구', 10)) }); });
  const friends = Object.keys(fr.val() || {});
  await Promise.all(friends.map(async f => {
    const pair = [uid, f].sort().join('_');
    const c = (await db.ref('chats/' + pair).once('value')).val() || {};
    const read = (c.read && c.read[uid]) || 0;
    const msgs = Object.values(c.msgs || {}).filter(m => m && m.from === f && m.at > since && m.at > read);
    if (!msgs.length) return;
    const nm = (await db.ref('people/' + f + '/name').once('value')).val() || '친구';
    msgs.sort((a, b) => a.at - b.at);
    const last = msgs[msgs.length - 1];
    items.push({ at: last.at, text: cut(nm, 10) + ': ' + cut(last.t, 40) + (msgs.length > 1 ? ' (+' + (msgs.length - 1) + ')' : '') });
  }));
  if (p.fid) {
    const box = (await db.ref('families/' + p.fid + '/inbox/' + uid).once('value')).val() || {};
    Object.values(box).forEach(g => { if (g && g.at > since) items.push({ at: g.at, text: (g.k === 'photo' ? '📷 ' : '🎁 ') + josa(cut(g.from || '가족', 10), '이', '가') + (g.k === 'photo' ? ' 사진을 보냈어요' : ' 선물을 보냈어요') }); });
  }
  return items.sort((a, b) => b.at - a.at);
}

// 키 파일을 붙여 넣을 때 문자열 속 줄바꿈(\n)이 진짜 줄바꿈으로 바뀌는 일이 있어서, 문자열 안의 제어 문자만 되돌린 뒤 읽는다
function parseKey(raw) {
  try { return JSON.parse(raw); } catch (e) {}
  let out = '', inStr = false, esc = false;
  for (const ch of String(raw).trim()) {
    if (inStr) {
      if (esc) { esc = false; out += ch; continue; }
      if (ch === '\\') { esc = true; out += ch; continue; }
      if (ch === '"') { inStr = false; out += ch; continue; }
      if (ch === '\n') { out += '\\n'; continue; }
      if (ch === '\r') continue;
      if (ch < ' ') { out += ' '; continue; }
      out += ch;
    } else { if (ch === '"') inStr = true; out += ch; }
  }
  return JSON.parse(out);
}

async function main() {
  const sa = process.env.MALSSI_FIREBASE_SA;
  if (!sa) { console.log('MALSSI_FIREBASE_SA 비밀값이 없어서 건너뜀'); return; }
  admin.initializeApp({ credential: admin.credential.cert(parseKey(sa)), databaseURL: DB_URL });
  const db = admin.database(), msg = admin.messaging();
  const all = (await db.ref('push').once('value')).val() || {};
  let sent = 0, dropped = 0;
  for (const [uid, p] of Object.entries(all)) {
    if (!p || !p.tk) continue;
    const on = p.on || {}, done = p.sent || {}, L = localNow(p.tz), upd = {};
    const studied = p.day === L.day, out = [];
    // 1) 공부 알림: 고른 시간이 지났고, 오늘 공부 안 했고, 오늘 아직 안 보냈으면
    if (on.s && !studied && L.hm >= (p.at || '20:00') && L.hm < '23:30' && done.s !== L.day) {
      out.push({ title: '📖 오늘의 공부 시간이에요', body: '3분 레슨 한 판이면 정원에 물을 줄 수 있어요 🌱', tag: 'study' }); upd['sent/s'] = L.day;
    }
    // 2) 연속 기록 지키기: 밤 9시가 지났고, 어제까지 이어 왔는데 오늘 아직이면 (같은 차례에 공부 알림을 보냈으면 다음 차례에)
    else if (on.k && !studied && p.day === addDay(L.day, -1) && (p.streak || 0) >= 1 && L.hm >= STREAK_AT && L.hm < '23:50' && done.k !== L.day) {
      out.push({ title: '🔥 ' + (p.streak || 1) + '일 연속 기록이 끊기기 전이에요', body: '오늘 레슨 한 판으로 연속 기록을 이어 가요', tag: 'streak' }); upd['sent/k'] = L.day;
    }
    // 3) 친구 소식: 처음에는 지금부터 센다. 밤에는 모아 두었다가 아침에 보낸다
    if (on.f) {
      const since = done.f || 0;
      if (!since) upd['sent/f'] = Date.now();
      else if (!(L.hm >= QUIET_FROM || L.hm < QUIET_TO)) {
        const news = await friendNews(db, uid, p, since);
        if (news.length) {
          out.push({ title: '💌 친구 소식' + (news.length > 1 ? ' ' + news.length + '개' : ''), body: news.slice(0, 3).map(n => n.text).join('\n'), tag: 'friend' });
          upd['sent/f'] = news[0].at;
        }
      }
    }
    for (const o of out) {
      if (DRY) { console.log('[보낼 알림]', uid.slice(0, 6), o.title); continue; }
      try {
        await msg.send({ token: p.tk, data: { title: o.title, body: o.body, tag: o.tag, url: './' }, webpush: { headers: { Urgency: 'normal', TTL: '7200' } } });
        sent++;
      } catch (e) {
        const c = e && e.code || '';
        console.log('보내기 실패', uid.slice(0, 6), c);
        if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(c)) { await db.ref('push/' + uid + '/tk').remove(); dropped++; break; }
      }
    }
    if (Object.keys(upd).length && !DRY) await db.ref('push/' + uid).update(upd);
  }
  console.log('알림 ' + sent + '개 보냄 · 사용 안 하는 주소 ' + dropped + '개 정리 · 사람 ' + Object.keys(all).length + '명 확인');
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
