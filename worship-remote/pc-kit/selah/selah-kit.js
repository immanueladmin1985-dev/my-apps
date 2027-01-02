'use strict';
/* 예배 준비 도우미(Electron 메인)에서 셀라 반주기를 쓰는 부품. 약속은 GUIDE.md
   - createSelah: selah-bridge.exe 를 띄우고, 명령을 보내고, 상태를 받습니다. 죽으면 다시 띄웁니다.
   - phone, brief: 폰 리모컨의 명령을 처리하고, 폰에 보여 줄 상태를 만듭니다.
   - readOrder: 예배 순서의 글에서 찬송, 교독문, 주기도문, 사도신경을 찾습니다. */
const { spawn } = require('child_process');

const KEYS = ['start', 'pause', 'stop', 'keyDown', 'keyOrg', 'keyUp', 'tempoDown', 'tempoOrg', 'tempoUp', 'verse1', 'verseNext', 'back', 'beatBack', 'beatNext', 'next',
  'repVerse', 'repChorus', 'repSong', 'repOff', 'introShort', 'interShort', 'bothShort', 'interAll', 'worship', 'invite1', 'invite2', 'lord', 'creed'];
const wait = ms => new Promise(r => setTimeout(r, ms));
// 반주기는 버전 말고는 답하지 않아서, 보낸 것을 세어 지금 상태를 기억함. 폰의 js/selah.js 와 같은 모양
// w 번호 · t 제목 · l 책과 번호 · k 음정 · s 템포 · rep 반복(0 없음 1 절 2 후렴 3 한 곡) · int 전간주(0 모두 1 전주 2 간주 3 둘 다) · did 마지막으로 보낸 것
const NOW = { w: 0, t: '', l: '', k: 0, s: 0, rep: 0, int: 0, did: '', at: 0, q: [] };
// 보낸 예약 { w 번호, at 보낸 때, f 우선예약이면 1 }. 반주기가 답하지 않아 나온 곡도 남으므로 사람이 지우고, 6시간이 지나면 저절로 빠짐
const queue = (w, f) => n => { const e = { w, at: Math.max(Date.now(), ...n.q.map(x => x.at + 1)), f }; n.q = f ? [e, ...n.q] : [...n.q, e]; };
const recent = n => ({ ...n, q: n.q.filter(x => Date.now() - x.at < 6 * 3600000) });
const fresh = (t, l, w) => n => Object.assign(n, { w: w || 0, t, l, k: 0, s: 0 });
const MOVE = { keyDown: n => { n.k--; }, keyUp: n => { n.k++; }, keyOrg: n => { n.k = 0; }, tempoDown: n => { n.s--; }, tempoUp: n => { n.s++; }, tempoOrg: n => { n.s = 0; },
  repOff: n => { n.rep = 0; }, repVerse: n => { n.rep = 1; }, repChorus: n => { n.rep = 2; }, repSong: n => { n.rep = 3; }, interAll: n => { n.int = 0; }, introShort: n => { n.int = 1; }, interShort: n => { n.int = 2; }, bothShort: n => { n.int = 3; },
  worship: fresh('예배찬송', '찬송'), invite1: fresh('인도찬송 1', '찬송'), invite2: fresh('인도찬송 2', '찬송'), lord: fresh('주기도문', '낭독'), creed: fresh('사도신경', '낭독') };
const OFF = { state: 'off', can: false, unit: '', version: '', readings: 137, error: '', songs: 0 };

function createSelah({ exe, args = [], onState = () => {}, shot = null, playGap = 700, retry = 2000 }){
  let child = null, want = false, linked = false, no = 0, left = '', state = { ...OFF, run: false }, soon = null, fails = 0, lastPlay = 0, now = { ...NOW }, pic = null;
  const asks = new Map();
  const set = s => { state = s; try { onState({ ...s }); } catch {} };

  function open(){
    if (!want || child) return;
    left = '';
    const c = spawn(exe, args, { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    child = c;
    c.stdout.setEncoding('utf8');
    c.stdout.on('data', t => { left += t; const l = left.split('\n'); left = l.pop(); l.forEach(one); });
    c.stdin.on('error', () => {});
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      if (child === c) child = null;
      for (const a of asks.values()) if (a.c === c){ clearTimeout(a.t); a.bad(new Error('반주기 부품이 꺼졌습니다.')); }
      for (const [k, a] of asks) if (a.c === c) asks.delete(k);
      set({ ...OFF, run: false, error: want ? '반주기 부품이 꺼졌습니다.' : '' });
      // 잇달아 죽으면 차츰 늦게 다시 띄운다
      if (want) soon = setTimeout(open, Math.min(retry * 2 ** fails++, 60000));
    };
    c.on('error', end);
    c.on('close', end);
  }
  function one(line){
    let m;
    try { m = JSON.parse(line); } catch { return; }
    if (m.ev === 'hello'){ if (linked) call('connect', {}, 40000).catch(() => {}); return; }
    if (m.ev === 'state'){ const { ev, ...s } = m; if (s.state === 'ready') fails = 0; set({ ...s, run: true }); return; }
    const a = asks.get(m.id);
    if (!a) return;
    asks.delete(m.id);
    clearTimeout(a.t);
    if (m.ok) a.good(m); else a.bad(new Error(m.error || '처리하지 못했습니다.'));
  }
  function call(c, more = {}, ms = 5000){
    return new Promise((good, bad) => {
      if (!child) return bad(new Error('반주기 부품이 꺼져 있습니다.'));
      const id = ++no;
      const t = setTimeout(() => { asks.delete(id); bad(new Error('반주기 부품이 답하지 않습니다.')); }, ms);
      asks.set(id, { good, bad, t, c: child });
      child.stdin.write(JSON.stringify({ ...more, id, c }) + '\n');
    });
  }
  // 보낸 것을 적고 상태를 다시 알린다
  const did = (what, f) => { if (f) f(now); now.did = what; now.at = Date.now(); set(state); };
  async function press(k){ if (!KEYS.includes(k)) throw new Error('없는 단추입니다.'); const m = await call('do', { k }); did(m.did, MOVE[k]); return m; }
  async function pick(s){ const m = await call('pick', song(s)), name = m.did.replace(/^선곡 /, ''); did('선곡', fresh(m.title || name, m.title ? name : '', m.wire)); return m; }
  async function put(c, s){ const m = await call(c, song(s)); did(c === 'first' ? '우선예약' : '예약', queue(m.wire, c === 'first' ? 1 : 0)); return m; }
  async function reading(n){ const m = await call('reading', { no: n }); did(m.did, fresh(m.did + '번', '낭독')); return m; }
  // 선곡한 다음 바로 시작. 그사이 다른 곡을 누르면 앞의 시작은 보내지 않는다
  async function play(s){ const me = ++lastPlay, m = await pick(s); await wait(playGap); if (me === lastPlay) await press('start'); return m; }
  const song = s => typeof s === 'number' ? { wire: s } : s.wire ? { wire: s.wire } : { book: s.book, no: s.no };

  return {
    get state(){ return { ...state }; },
    start(){ want = true; clearTimeout(soon); open(); },
    stop(){ want = linked = false; clearTimeout(soon); const c = child; if (c){ c.stdin.end(); setTimeout(() => { if (child === c) c.kill(); }, 1500).unref(); } },
    connect(addr){ linked = true; return call('connect', addr ? { addr } : {}, 40000).catch(e => { linked = false; throw e; }); },
    disconnect(){ linked = false; return call('disconnect'); },
    units: () => call('units', {}, 40000).then(m => m.units),
    get now(){ return recent(now); },
    press, pick, reading, play,
    reserve: s => put('reserve', s),
    first: s => put('first', s),
    find: (q, book, max) => call('find', { q, book: book || '', max: max || 50 }).then(m => m.songs),
    getSongs: () => call('songs', {}, 180000).then(m => m.count),
    log: () => call('log').then(m => m.text),
    // 폰의 state 에 넣을 것. 부품이 안 떠 있으면 undefined 라서 폰은 블루투스만 씀
    brief(){ return state.run ? { s: state.state, can: state.can, v: state.version, r: state.readings, shot: !!shot, list: state.songs, now: recent(now) } : undefined; },
    // 폰의 명령. selah 로 시작하지 않으면 undefined 를 돌려주므로 지금 있는 명령 처리 앞에 둠. 실패하면 한국어 오류를 냄
    phone(c, a){
      if (!/^selah[A-Z]/.test(c)) return undefined;
      a = a && typeof a === 'object' ? a : {};
      return (async () => {
        const w = Number.isInteger(a.w) ? a.w : 0;
        if (c === 'selahDo'){ await press(String(a.k)); return ''; }
        if (c === 'selahSong'){ const f = { play, pick, reserve: s => put('reserve', s), first: s => put('first', s) }[['play', 'pick', 'reserve', 'first'].includes(a.how) ? a.how : 'pick']; await f({ wire: w || -1 }); return ''; }
        if (c === 'selahRead'){ await reading(Number.isInteger(a.no) ? a.no : 0); return ''; }
        // 보낸 예약 목록에서만 지움 (반주기의 예약은 그대로). at 이 없으면 모두
        if (c === 'selahQ'){ now.q = a.at ? now.q.filter(x => x.at !== a.at) : []; set(state); return ''; }
        if (c === 'selahLink'){ if (a.on) await this.connect(); else await this.disconnect(); return ''; }
        if (c === 'selahList'){ const m = await call('list', { from: Number.isInteger(a.from) && a.from > 0 ? a.from : 0, max: 400 }); return { n: m.n, list: m.list }; }
        if (c === 'selahShot'){
          if (!shot) throw new Error('반주기 화면이 준비되지 않았습니다.');
          // 폰이 여러 대여도 그림은 1.5초에 한 번만 새로 만든다
          if (!pic || Date.now() - pic.at > 1500) pic = { at: Date.now(), p: Promise.resolve().then(shot) };
          const d = await pic.p; if (typeof d !== 'string' || !d.startsWith('data:image/')) throw new Error('반주기 화면을 읽지 못했습니다.'); return { d };
        }
        throw new Error('알 수 없는 명령입니다.');
      })();
    },
  };
}

// "찬송 305장", "통일찬송가 405장", "복음성가 1234번", "교독문 12번", "주기도문", "사도신경"
function readOrder(text){
  const t = String(text || '').normalize('NFC'), out = [], used = [];
  const add = (m, o) => { const a = m.index, b = a + m[0].length; if (used.some(u => a < u[1] && b > u[0])) return; used.push([a, b]); if (o) out.push({ at: a, ...o }); };
  const all = (re, f) => { for (const m of t.matchAll(re)) add(m, f(m)); };
  const ok = { new: n => n >= 1 && n <= 645, old: n => n >= 1 && n <= 558, gospel: n => n >= 1001 && n <= 8965 };
  const sing = book => m => ok[book](+m[1]) ? { kind: 'song', book, no: +m[1], name: (book === 'new' ? '새찬송가 ' : book === 'old' ? '통일찬송가 ' : '복음성가 ') + +m[1] + (book === 'gospel' ? '번' : '장') } : null;
  all(/교독문?\s*[:.]?\s*(?:제\s*)?(\d{1,3})(?!\d)\s*번?/g, m => +m[1] >= 1 && +m[1] <= 137 ? { kind: 'reading', no: +m[1], name: '교독문 ' + +m[1] + '번' } : null);
  all(/통일\s*(?:찬송가?)?\s*[:.]?\s*(\d{1,3})(?!\d)\s*장?/g, sing('old'));
  all(/복음성가\s*[:.]?\s*(\d{4})(?!\d)\s*번?/g, sing('gospel'));
  all(/(?:새\s*)?찬송가?\s*[:.]?\s*(\d{1,3})(?!\d)\s*장?/g, sing('new'));
  // "찬송 1장, 8장" 처럼 이어 적은 번호
  all(/(?<=찬송가?[^가-힣]*(?:장[^가-힣]*)+)(?<!\d)(\d{1,3})\s*장/g, sing('new'));
  all(/주기도문?/g, () => ({ kind: 'key', k: 'lord', name: '주기도문' }));
  all(/사도신경|신앙\s*고백/g, () => ({ kind: 'key', k: 'creed', name: '사도신경' }));
  return out.sort((a, b) => a.at - b.at).filter((o, i) => out.findIndex(x => x.name === o.name) === i).map(({ at, ...o }) => o);
}

module.exports = { createSelah, readOrder, KEYS, MOVE };
