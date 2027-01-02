'use strict';
/* 안드로이드 앱(android/) 안에서 열렸을 때의 연결. 브라우저에서는 아무 일도 하지 않음.
   화면 → 앱은 Native.call(이름, 값): 앱이 prompt 를 가로채 바로 답함. 앱 → 화면은 window.onNative(이름, 값) */
const APP_VER = (/ GagyebuApp\/([\d.]+)/.exec(navigator.userAgent) || [])[1] || '';
const Native = {
  on: !!APP_VER, st: {},
  call(cmd, data) {
    if (!APP_VER) return null;
    try { const r = prompt('gagyebu:' + cmd, data == null ? '' : typeof data === 'string' ? data : JSON.stringify(data)); return r ? JSON.parse(r) : null; } catch (e) { return null; }
  },
  read() { Native.st = Native.call('state') || {}; return Native.st; }
};
if (Native.on) { document.documentElement.dataset.app = '1'; if (Native.read().dark) document.documentElement.dataset.theme = 'dark'; }

/* 한도와 잔액 알림에 띄울 것. id 가 같으면 앱이 한 번만 띄움 */
function notices(ctx) {
  const m = monthOf(ctx.today), out = [], day = d => `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`;
  for (const c of summary(ctx.tx, ctx.limits, m, ctx.today).cats) {
    if (!c.level) continue;
    const count = c.maxN && level(c.used, c.limit) !== c.level;
    out.push({ id: `cat-${c.id}-${m}-${c.level}`, tag: 'cat-' + c.id, title: c.name + (c.level === 'over' ? ' 한도를 넘었습니다' : count ? ` ${c.maxN}회를 모두 썼습니다` : ' 한도의 80%를 썼습니다'), body: count ? `${c.n}회 주문했습니다.` : c.left < 0 ? `${won(-c.left)} 넘었습니다.` : `${won(c.left)} 남았습니다.` });
  }
  const bal = planOf(ctx, 'bal'), x = new Date().getHours() >= 9 ? cardAlert(ctx, bal && bal.v) : null;
  if (x) out.push(x.ask ? { id: 'card-' + ctx.today, tag: 'card', title: '통장 잔액을 적어 주세요', body: `${day(x.b.date)}에 ${payOf(x.b.k).name} 카드값 ${won(x.b.total)}이 나갑니다.` }
    : { id: 'card-' + ctx.today, tag: 'card', title: '통장 잔액이 모자랍니다', body: `${day(x.date)}에 ${won(x.short)}이 모자랍니다.` });
  return out;
}
/* 자료가 다 온 뒤(5초 동안 바뀌지 않으면) 앱에 넘김. 로그인이 풀렸으면 빈 목록 */
function watchNotices() {
  if (!Native.on) return; let t = 0;
  Store.on(st => {
    clearTimeout(t); if (!Native.st.push) return;
    if (st.phase === 'signedout' || st.phase === 'denied') { t = setTimeout(() => Native.call('notices', []), 1500); return; }
    if (st.phase !== 'ready' || st.planState === 'loading' || !navigator.onLine) return;
    t = setTimeout(() => Native.call('notices', notices(Store.ctx())), 5000);
  });
}
