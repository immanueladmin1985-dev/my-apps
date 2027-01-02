'use strict';
/* 시험용 가짜 Firebase 와 가짜 PC. 실제 방이나 교회 컴퓨터에 아무것도 보내지 않음.
   window.FAKE = { watch: 교회 컴퓨터에 점검 기능이 있는지, pc: 켜짐 여부 } */
(() => {
  const F = window.FAKE = Object.assign({ watch: true, pc: true, log: [], allow: true }, window.FAKE || {});
  const ROOM = 'FAKEROOMFAKEROOMFAKEROOM', UID = 'FakePhone0123456789abcdefgh';
  // 같은 주소의 진짜 리모컨 설정(방 이름)을 건드리지 않게, 저장 이름을 시험용으로 바꿔 둠
  const SP = Storage.prototype, gi = SP.getItem, si = SP.setItem, nm = k => k === 'worshipRemote' ? 'worshipRemote-fake' : k;
  SP.getItem = function(k){ return gi.call(this, nm(k)); }; SP.setItem = function(k, v){ return si.call(this, nm(k), v); };
  try{ localStorage.setItem('worshipRemote', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('worshipRemote') || '{}'), { room: ROOM, installDismissed: true }))); }catch(e){}
  const tree = {}, L = [];
  const snap = (k, v) => ({ key: k, val: () => v === undefined ? null : v });
  const fire = p => L.slice().forEach(l => { if (l.ev === 'value' && l.p === p) l.f(snap('', tree[p])); if (l.ev === 'child_added' && p.startsWith(l.p + '/') && tree[p] !== undefined) l.f(snap(p.slice(l.p.length + 1), tree[p])); });
  const put = (p, v) => { if (v === null || v === undefined) delete tree[p]; else tree[p] = v; fire(p); };
  let n = 0;
  const ref = p => ({ key: p.split('/').pop(),
    on(ev, f){ const l = { p, ev, f }; L.push(l); if (ev === 'value') setTimeout(() => L.includes(l) && f(snap('', tree[p])), 0); return f; },
    off(ev, f){ const i = L.findIndex(l => l.p === p && l.f === f); if (i >= 0) L.splice(i, 1); },
    push: () => ref(p + '/k' + (++n)),
    set: async v => { put(p, v); if (/\/cmd\//.test(p)) setTimeout(() => pc(p, v), 30); },
    remove: async () => put(p, null) });
  const auth = { currentUser: { uid: UID }, onAuthStateChanged: f => { setTimeout(f, 0); return () => {}; }, signInAnonymously: async () => {} };
  const app = { name: 'wr', auth: () => auth, database: () => ({ ref }) };
  window.firebase = { apps: [app], initializeApp: () => app, database: { ServerValue: { TIMESTAMP: 1 } } };

  /* 가짜 PC */
  const B = 'wsr/' + ROOM + '/', now = Date.now();
  const W = { v: 1, pub: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', sched: [{ d: [1, 2, 4, 6], s: '19:45', e: '22:25' }], ph: [], now: { at: now - 60000, obs: true, live: true, yt: null, cam: F.cam || 'black' }, away: { at: 0 } };
  const ST = { show: { showing: true, on: true, idx: 1, n: 3, cur: '찬양', sec: '경배와 찬양', next: '기도', nsec: '대표기도', title: '주일예배', black: false, rep: 0, song: true, obs: true, mute: false }, yt: { autoLive: true, cmtAfter: true, pin: false },
    setup: { groups: [{ id: 'g1', name: '기도회', n: 2, its: [['a', 'OBS', 1], ['b', '크롬', 0]] }], res: { a: 'err' }, lastG: 'g1', cur: 'g1', busy: false, log: [['ok', '켰습니다']], next: { name: '기도회', at: now + 3600000, what: 'OBS 실행' } },
    power: { pending: 0, offAt: 0, offUntil: 0 }, up: [{ id: 'u1', title: '쇼츠 하나', st: 'paused', pct: 40, at: '' }], notes: [], vm: { busy: false, results: [], n: 0 } };
  // 반주기: FAKE.selah 이면 교회 컴퓨터가 반주기와 이어진 것처럼 답함
  const SE = { s: 'ready', can: true, v: '01.29s', r: 137, shot: true, list: 1, now: { w: 79305, t: '나 같은 죄인 살리신', l: '새찬송가 305장', k: 1, s: -2, rep: 0, int: 0, did: '시작' } };
  const shot = () => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 320; c.height = 180; g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, 320, 180); g.fillStyle = '#fff'; g.font = '700 22px sans-serif'; g.textAlign = 'center'; g.fillText('가짜 반주기 화면', 160, 98); return c.toDataURL('image/jpeg', .7); };
  const pub = () => { const s = JSON.parse(JSON.stringify(ST)); if (F.watch) s.watch = W; if (F.selah) s.selah = SE; put(B + 'state', { j: JSON.stringify(s) }); };
  function pc(p, v){
    const a = JSON.parse(v.a); F.log.push({ c: v.c, a }); put(p, null); if (!F.pc) return;
    let m = '했습니다', ok = true; const me = UID.slice(0, 8);
    if (v.c === 'x32List' && window.__x32) m = window.__x32;
    else if (v.c === 'x32List') m = { ok: true, list: [{ n: '설교', k: '채널', cat: '마이크', on: true, v: -5 }, { n: 'PC', k: 'PC', cat: 'PC', on: false, v: 70, pc: true }] };
    else if (v.c === 'ytList') m = [{ id: 'y1', title: '기도회', live: false, at: new Date(now).toISOString() }];
    else if (v.c === 'thumbs') m = { list: [] };
    else if (v.c === 'vmRsPlan') m = { id: 'p1', channel: '교회', perDay: 1, times: ['18:00'], fixed: 0, changes: 1, items: [{ title: '쇼츠', kind: 'yt', from: '2027-01-05T09:00:00Z', to: '2027-01-06T09:00:00Z', change: true }] };
    else if (v.c === 'vmQList') m = { init: true, days: 7, waiting: 1, items: [{ title: '쇼츠', at: '2027-01-05T09:00:00Z' }] };
    else if (v.c === 'vmQPlan') m = { id: 'q1', init: true, fill: 1, move: 0, release: 0, waiting: 0, changes: 1, items: [{ title: '쇼츠', action: 'fill', to: '2027-01-05T09:00:00Z' }] };
    else if (v.c === 'vmTargets') m = { list: [{ key: 'k', label: '주일예배' }] };
    else if (/^selah/.test(v.c)){
      if (!F.selah){ ok = false; m = '모르는 명령입니다.'; }
      else if (v.c === 'selahList') m = { n: 1, list: [[79305, 'new', 305, '나 같은 죄인 살리신', '']] }; else if (v.c === 'selahShot') m = { d: shot() };
      else { m = ''; if (a.k === 'keyUp') SE.now.k++; if (a.k === 'keyDown') SE.now.k--; setTimeout(pub, 20); }
    }
    else if (/^watch/.test(v.c)){
      if (!F.watch){ ok = false; m = '모르는 명령입니다.'; }
      else if (v.c === 'watchOn') W.ph = [me]; else if (v.c === 'watchOff') W.ph = []; else if (v.c === 'watchSet') W.sched = a.sched;
      setTimeout(pub, 20);
    }
    put(B + 'res/' + UID + '/' + p.split('/').pop(), { ok, m: JSON.stringify(m) });
  }
  F.pub = pub; F.W = W; F.setPc = on => { F.pc = on; put(B + 'pc', { on }); };
  tree[B + 'allow/' + UID] = true; tree[B + 'pc'] = { on: F.pc }; tree[B + 'pages'] = { j: JSON.stringify([['인도', '시작', ''], ['찬양', '경배와 찬양', '주 은혜로'], ['기도', '대표기도', '']]) }; tree[B + 'thumb'] = null;
  pub();
})();
