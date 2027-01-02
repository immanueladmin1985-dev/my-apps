'use strict';
/* 셀라 반주기(S-202)를 이 핸드폰에서 블루투스로 바로 조작합니다. 교회 컴퓨터가 반주기와 이어져 있으면 컴퓨터를 거쳐 조작합니다.
   안드로이드 크롬의 Web Serial(블루투스 시리얼)을 씁니다. 신호는 글자 그대로 보냅니다.
   이어진 상태는 이 안에 남아 있어서, 다른 탭에 다녀와도 끊기지 않습니다. */
const Selah = (() => {
  const SPP = '00001101-0000-1000-8000-00805f9b34fb', KEY = 'worshipRemote.selah';
  const O = Object.assign({ book: 'new', pane: 'tune', num: '', view: 'one', pad: false, tap: 'play', shot: true, sort: 'num' }, (() => { try{ return JSON.parse(localStorage.getItem(KEY) || '{}'); }catch(e){ return {}; } })());
  const save = () => { try{ localStorage.setItem(KEY, JSON.stringify({ book: O.book, pane: O.pane, view: O.view, pad: O.pad, tap: O.tap, shot: O.shot, sort: O.sort })); }catch(e){} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const T = { hello: 1500, retry: 3000, gap: 20, start: 700, shot: 2500 };

  /* ---------- 신호 ---------- */
  const text = s => Uint8Array.from(s, c => c.charCodeAt(0));
  const pad = (n, w) => String(n).padStart(w, '0');
  // "RMTCMD" 뒤에 네 바이트 숫자 셋: 번호, 값, 0
  function key(id, value){ const b = new Uint8Array(18), v = new DataView(b.buffer); b.set(text('RMTCMD')); v.setUint32(6, id); v.setUint32(10, value || 0); return b; }
  const song = (word, wire) => text(word + pad(wire, 6) + '\n');
  const B = {
    start: ['시작', 'SONGSTART\n'], pause: ['일시정지', 'SNGPAUSE\n'], stop: ['정지', 'SONGSTOP\n'],
    keyDn: ['내리기', 'SNGKEYDN\n', '음정 내리기'], keyOrg: ['원래 음정', 'SNGORGKEY\n'], keyUp: ['올리기', 'SNGKEYUP\n', '음정 올리기'],
    tmpDn: ['느리게', 'SNGTEMPODN\n', '템포 느리게'], tmpOrg: ['원래 템포', 'SNGORGTEMPO\n'], tmpUp: ['빠르게', 'SNGTEMPOUP\n', '템포 빠르게'],
    v1: ['1절로', [0x219]], vNext: ['다음 절', [0x19]],
    rVerse: ['절', 'RPTJEL\n', '절 반복'], rChorus: ['후렴', 'RPTREF\n', '후렴 반복'], rOne: ['한 곡', 'RPTONE\n', '한 곡 반복'], rOff: ['풀기', 'RPTCNL\n', '반복 풀기'],
    preS: ['전주 짧게', [0x437, 1]], intS: ['간주 짧게', [0x437, 2]], allS: ['둘 다', [0x437, 3], '전간주 짧게'], allP: ['모두 연주', [0x437, 0], '전간주 연주'],
    back: ['뒤로', [1], '뒤로 건너뛰기'], beatB: ['한 박 뒤', [2], '한 박 뒤로'], beatN: ['한 박 앞', [4], '한 박 앞으로'], fwd: ['앞으로', [5], '앞으로 건너뛰기'],
    svc: ['예배찬송', 'SNGSERVICE\n'], in1: ['인도찬송 1', 'SNGINDSERV1\n'], in2: ['인도찬송 2', 'SNGINDSERV2\n'],
    lord: ['주기도문', 'LORDPCURR'], creed: ['사도신경', 'SYMBOCURR']
  };
  const bytesOf = d => typeof d === 'string' ? text(d) : key(d[0], d[1]);

  /* ---------- 상태와 기록 ---------- */
  // off 안 이어짐 · opening · waiting 인사 보냄 · ready · silent 답 없음 · other 다른 기종 · lost 끊겨서 다시 잇는 중
  const X = { st: 'off', port: null, want: false, turn: 0, wr: null, rd: null, fw: '', kind: -1, head: '', why: '', got: 0, unknown: 0, q: Promise.resolve(), wl: null, tip: false };
  const LOG = [];
  const hex = d => Array.from(d, b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
  const asc = d => Array.from(d, b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join('');
  function add(e){ e.at = new Date(); LOG.push(e); if (LOG.length > 20000) LOG.splice(0, 5000); }
  const note = s => add({ n: s });
  const canSend = () => X.st === 'ready' || X.st === 'silent';
  const readings = () => X.kind === 0 || X.kind === 2 ? 76 : 137;
  const supported = () => typeof navigator !== 'undefined' && 'serial' in navigator;
  function set(st){ X.st = st; paint(); }

  /* ---------- 연결 ---------- */
  // 단추를 누른 순간에만 크롬이 기기 고르는 창을 띄워 줌.
  // allowedBluetoothServiceClassIds가 같이 있어야 크롬이 블루투스만 찾는 것으로 알고 근처 기기 권한을 물어봄. 없으면 권한이 없어도 말없이 빈 목록만 나옴
  // 크롬은 켜진 뒤 등록된 기기를 한 번만 읽어서, 나중에 등록한 반주기는 크롬을 강제 중지했다가 열어야 나옴
  async function choose(){
    let port, err; const filters = [{ bluetoothServiceClassId: SPP }]; X.tip = false; paint();
    for (const o of [{ filters, allowedBluetoothServiceClassIds: [SPP] }, { filters }, {}]){
      try{ port = await navigator.serial.requestPort(o); break; }
      catch(e){ err = e; if (e && e.name === 'NotFoundError') break; note('기기 고르는 창을 열지 못함: ' + (e && e.name) + ' ' + (e && e.message)); }
    }
    if (!port){ if (err && err.name === 'NotFoundError') note('기기를 고르지 않음'); else say('기기 고르는 창을 열지 못했습니다.', 'err'); X.tip = true; paint(); return; }
    await use(port);
  }
  async function use(port){ await close(); X.port = port; X.want = true; keep(port, ++X.turn); }
  async function close(){
    const was = X.want; X.want = false; X.turn++;
    const p = X.port, rd = X.rd; X.port = null; X.wr = null;
    try{ if (rd) await rd.cancel(); }catch(e){}
    try{ if (p) await p.close(); }catch(e){}
    if (was) note('연결을 끊음');
    X.why = ''; lock(false); set('off');
  }
  async function keep(port, me){
    const mine = () => X.want && X.turn === me; let first = true;
    while (mine()){
      set(first ? 'opening' : 'lost');
      try{ await port.open({ baudRate: 9600 }); }
      catch(e){ if (!(e && e.name === 'InvalidStateError' && port.readable)){ if (!mine()) return; if (first || X.why !== e.message) note('연결하지 못함: ' + e.name + ' ' + e.message); X.why = e.message; first = false; set('lost'); await sleep(T.retry); continue; } }
      if (!mine()){ try{ await port.close(); }catch(e){} return; }
      first = false; X.why = ''; X.fw = ''; X.kind = -1; X.head = ''; X.q = Promise.resolve(); note('연결됨');
      let wr = null; try{ wr = port.writable.getWriter(); }catch(e){ note('보내는 길을 열지 못함: ' + e.message); }
      X.wr = wr; set('waiting'); lock(true); greet(wr);
      await pump(port, me);
      if (X.wr === wr) X.wr = null;
      try{ if (wr) wr.releaseLock(); }catch(e){}
      try{ await port.close(); }catch(e){}
      if (!mine()) return;
      if (X.st === 'other'){ X.want = false; lock(false); return; }
      note('연결이 끊김'); set('lost'); await sleep(Math.min(T.retry, 1500));
    }
  }
  async function greet(wr){
    for (let i = 0; i < 5; i++){
      if (X.wr !== wr || !wr || (X.st !== 'waiting' && X.st !== 'silent')) return;
      push(text('VERSIONREQ'), '인사');
      for (let t = 0; t < T.hello; t += 50){ await sleep(50); if (X.wr !== wr || X.st === 'ready' || X.st === 'other') return; }
      if (i === 2 && X.st === 'waiting'){ note('반주기가 인사에 답하지 않음'); set('silent'); }
    }
  }
  async function pump(port, me){
    while (port.readable && X.want && X.turn === me){
      const rd = port.readable.getReader(); X.rd = rd; let end = false;
      try{
        while (true){
          const { value, done } = await rd.read(); if (done){ end = true; break; }
          if (!value || !value.length) continue;
          X.got++; add({ d: value }); parse(value);
          if (X.st === 'other'){ end = true; break; }
          paint();
        }
      }catch(e){ note('읽다가 끊김: ' + e.name); if (e.name === 'NetworkError' || !port.readable) end = true; }
      try{ rd.releaseLock(); }catch(e){}
      if (X.rd === rd) X.rd = null;
      if (end) return;
    }
  }
  function parse(d){
    const s = X.head + asc(d.filter(b => b !== 0 && b !== 10 && b !== 13)); X.head = ''; if (!s) return;
    if (s.length < 11 && 'MACHVERS'.startsWith(s.slice(0, 8))){ X.head = s; return; }
    if (!s.startsWith('MACHVERS')){ X.unknown++; return; }
    if (s.slice(8, 11) !== '202'){ note('S-202가 아닌 반주기: ' + s); set('other'); return; }
    let r = s.slice(11).trim(); if (/^\d/.test(r)){ X.kind = +r[0]; r = r.slice(1).trim(); }
    if (r || !X.fw) X.fw = r;
    set('ready');
  }
  // 차례로 하나씩, 사이를 조금 두고 보냄
  function push(data, what){
    const wr = X.wr; if (!wr) return;
    X.q = X.q.then(async () => { if (X.wr !== wr) return; add({ out: true, d: data, n: what }); await wr.write(data); await sleep(T.gap); }).catch(e => { note('보내지 못함: ' + what + ' ' + (e && e.name)); });
  }
  function send(data, what){ if (!canSend()) return false; push(data, what); return true; }
  async function lock(on){
    try{
      if (on && !X.wl && 'wakeLock' in navigator && document.visibilityState === 'visible'){ X.wl = await navigator.wakeLock.request('screen'); X.wl.addEventListener('release', () => { X.wl = null; }); }
      else if (!on && X.wl){ const w = X.wl; X.wl = null; await w.release(); }
    }catch(e){}
  }

  function report(){
    const p2 = n => pad(n, 2), now = new Date(), day = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())} ${p2(now.getHours())}:${p2(now.getMinutes())}`;
    const ver = (/(Chrome|SamsungBrowser)\/[\d.]+/.exec(navigator.userAgent) || [''])[0], os = (/Android [\d.]+/.exec(navigator.userAgent) || [''])[0];
    return ['셀라 반주기 신호 기록 (예배 리모컨)', `${day}, ${os} ${ver}`, `반주기 버전 ${X.fw || '모름'}, 교독문 종류 ${X.kind}`, `받은 신호 ${X.got}개, 그 가운데 모르는 신호 ${X.unknown}개`, '']
      .concat(LOG.map(e => { const t = e.at, h = `${p2(t.getHours())}:${p2(t.getMinutes())}:${p2(t.getSeconds())}.${pad(t.getMilliseconds(), 3)}  `; return h + (e.d ? `${e.out ? '보냄  ' + e.n : '받음'}  ${hex(e.d)}  |${asc(e.d)}|` : '* ' + e.n); })).join('\r\n') + '\r\n';
  }
  const share = () => { const d = new Date(); return give(`셀라 신호 기록 ${pad(d.getMonth() + 1, 2)}${pad(d.getDate(), 2)}-${pad(d.getHours(), 2)}${pad(d.getMinutes(), 2)}.txt`, '\ufeff' + report()); };
  // 다른 기기로 옮길 작은 곡 목록
  const sendList = () => give('셀라 곡 목록.txt', SelahSongs.pack());
  async function give(name, body){
    const f = new File([body], name, { type: 'text/plain' });
    try{ if (navigator.canShare && navigator.canShare({ files: [f] })){ await navigator.share({ files: [f], title: name }); return; } }
    catch(e){ if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); say('내려받기 폴더에 저장했습니다.', 'ok');
  }

  /* ---------- 지금 상태 ---------- */
  // 반주기는 버전 말고는 답하지 않아서, 보낸 것을 세어 기억함. 선곡하면 음정과 템포는 처음으로.
  // w 번호 · t 제목 · l 책과 번호 · k 음정 · s 템포 · rep 반복(0 없음 1 절 2 후렴 3 한 곡) · int 전간주(0 모두 1 전주 2 간주 3 둘 다) · did 마지막으로 보낸 것
  const NEW = { w: 0, t: '', l: '', k: 0, s: 0, rep: 0, int: 0, did: '', at: 0, q: [] }, NKEY = 'worshipRemote.selahNow';
  const NOW = Object.assign({}, NEW, (() => { try{ const n = JSON.parse(localStorage.getItem(NKEY) || '{}'); return Date.now() - n.at < 6 * 3600000 ? n : {}; }catch(e){ return {}; } })());
  // 보낸 예약 { w 번호, at 보낸 때, f 우선예약이면 1 }. 반주기가 답하지 않아 나온 곡도 남으므로 사람이 지우고, 6시간이 지나면 저절로 빠짐
  const queue = (w, f) => n => { const e = { w, at: Math.max(Date.now(), ...n.q.map(x => x.at + 1)), f }; n.q = f ? [e, ...n.q] : [...n.q, e]; };
  const booked = () => now().q.filter(x => Date.now() - x.at < 6 * 3600000);
  function unbook(at){ if (viaPc()) byPc('selahQ', at ? { at } : {}); else { NOW.q = at ? NOW.q.filter(x => x.at !== at) : []; try{ localStorage.setItem(NKEY, JSON.stringify(NOW)); }catch(e){} } paint(); }
  const MOVE = { keyDn: n => { n.k--; }, keyUp: n => { n.k++; }, keyOrg: n => { n.k = 0; }, tmpDn: n => { n.s--; }, tmpUp: n => { n.s++; }, tmpOrg: n => { n.s = 0; },
    rOff: n => { n.rep = 0; }, rVerse: n => { n.rep = 1; }, rChorus: n => { n.rep = 2; }, rOne: n => { n.rep = 3; }, allP: n => { n.int = 0; }, preS: n => { n.int = 1; }, intS: n => { n.int = 2; }, allS: n => { n.int = 3; } };
  for (const [k, t, l] of [['svc', '예배찬송', '찬송'], ['in1', '인도찬송 1', '찬송'], ['in2', '인도찬송 2', '찬송'], ['lord', '주기도문', '낭독'], ['creed', '사도신경', '낭독']]) MOVE[k] = n => Object.assign(n, { w: 0, t, l, k: 0, s: 0 });
  function did(what, f){ if (f) f(NOW); NOW.did = what; NOW.at = Date.now(); try{ localStorage.setItem(NKEY, JSON.stringify(NOW)); }catch(e){} }

  /* ---------- 보내는 길: 이 폰의 블루투스, 아니면 교회 컴퓨터 ---------- */
  // 교회 컴퓨터가 반주기와 이어져 있으면 state.selah = { s, can, v, r, shot, list, now } 가 옴 (약속은 pc-kit/selah/GUIDE.md)
  let H = { st: () => null, pic: () => false, send: () => Promise.reject(new Error('PC와 연결되어 있지 않습니다.')), ask: async () => true };
  const PK = { start: 'start', pause: 'pause', stop: 'stop', keyDn: 'keyDown', keyOrg: 'keyOrg', keyUp: 'keyUp', tmpDn: 'tempoDown', tmpOrg: 'tempoOrg', tmpUp: 'tempoUp', v1: 'verse1', vNext: 'verseNext', rVerse: 'repVerse', rChorus: 'repChorus', rOne: 'repSong', rOff: 'repOff', preS: 'introShort', intS: 'interShort', allS: 'bothShort', allP: 'interAll', back: 'back', beatB: 'beatBack', beatN: 'beatNext', fwd: 'next', svc: 'worship', in1: 'invite1', in2: 'invite2', lord: 'lord', creed: 'creed' };
  const HOW = { pick: ['SONGCURR', '선곡'], reserve: ['RESVSONG', '예약'], first: ['FIRSTSONG', '우선예약'] };
  const viaPc = () => { const p = H.st(); return !X.want && p ? p : null; };
  const ready = () => { const p = viaPc(); return p ? !!p.can : canSend(); };
  const verses = () => { const p = viaPc(); return p ? p.r || 137 : readings(); };
  const now = () => { const p = viaPc(); return p && p.now ? Object.assign({}, NEW, p.now) : NOW; };
  const buzz = () => { if (navigator.vibrate) try{ navigator.vibrate(12); }catch(e){} };
  const byPc = (c, a, ms) => H.send(c, a, ms || 8000).catch(e => say(e.message, 'err'));
  function press(k){ if (!ready()) return; buzz(); const b = B[k], name = b[2] || b[0]; if (viaPc()) byPc('selahDo', { k: PK[k] }); else if (send(bytesOf(b[1]), name)) did(name, MOVE[k]); paint(); }
  function sing(how, w){
    const k = SelahSongs.read(w); if (!k) return false; if (!ready()){ say('반주기를 먼저 연결해 주세요.', 'err'); return false; }
    const s = SelahSongs.get(w), l = SelahSongs.label(k[0], k[1]), t = s ? s.title : l, h = how === 'play' ? 'pick' : how; buzz(); clearTimeout(later);
    if (viaPc()) byPc('selahSong', { how, w });
    else { send(song(HOW[h][0], w), `${how === 'play' ? '틀기' : HOW[h][1]}: ${t}`); did(HOW[h][1], h === 'pick' ? n => Object.assign(n, { w, t, l: s ? l : '', k: 0, s: 0 }) : queue(w, h === 'first' ? 1 : 0)); if (how === 'play') later = setTimeout(() => { if (send(text('SONGSTART\n'), '시작')) did('시작'); paint(); }, T.start); }
    if (h !== 'pick') say(`${HOW[h][1]}했습니다: ${t}`, 'ok'); paint(); return true;
  }
  function recite(n){ if (!(n >= 1 && n <= verses())) return; if (!ready()){ say('반주기를 먼저 연결해 주세요.', 'err'); return; } buzz(); const t = `교독문 ${n}번`; if (viaPc()) byPc('selahRead', { no: n }); else if (send(text('VERSCCURR' + pad(n - 1, 3)), t)) did(t, m => Object.assign(m, { w: 0, t, l: '낭독', k: 0, s: 0 })); panel(''); }

  /* ---------- 화면 ---------- */
  // 맨 위 곡 찾기, 지금 상태, 시작·정지, 나머지 단추. 한 화면에 맞춰 스크롤이 없음. 연결 표시는 머리의 PC 표시 옆(#sePill)
  let root = null, say = () => {}, later = 0;
  const PANES = { tune: '조절', move: '진행', svc: '예배' }, HEADS = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ', '1'];
  const F = { at: '', q: '', book: '', head: '', max: 60, busy: '', renew: false };
  const btn = (k, cls, t) => `<button class="btn ${cls || ''}" data-sb="${k}"${t || B[k][2] ? ` aria-label="${B[k][2] || B[k][0]}"` : ''}>${t || B[k][0]}</button>`;
  const step = (t, id, a, o, b) => `<div class="se-st"><button data-sb="${a}" aria-label="${B[a][2]}">−</button><button data-sb="${o}" aria-label="${B[o][0]}"><span>${t}</span><b id="${id}"></b></button><button data-sb="${b}" aria-label="${B[b][2]}">+</button></div>`;
  const seg = (n, L) => `<div class="se-seg" data-seg="${n}">${L.map(([k, t]) => `<button data-sb="${k}"${B[k][2] ? ` aria-label="${B[k][2]}"` : ''}>${t}</button>`).join('')}</div>`;
  const row = (n, L) => `<div class="se-r se-${n}">${L.join('')}</div>`;
  const grp = (t, h) => `<div class="se-g"><h3>${t}</h3>${h}</div>`;
  const REP = () => seg('rep', [['rOff', '반복 없음'], ['rVerse', '절'], ['rChorus', '후렴'], ['rOne', '한 곡']]), INT = () => seg('int', [['allP', '모두 연주'], ['preS', '전주 짧게'], ['intS', '간주 짧게'], ['allS', '둘 다']]);
  const TUNE = () => row(2, [step('음정', 'seK', 'keyDn', 'keyOrg', 'keyUp'), step('템포', 'seS', 'tmpDn', 'tmpOrg', 'tmpUp')]);
  // 절 이동과 건너뛰기(v1 vNext back beatB beatN fwd)는 셀라리모컨에도 아직 구현되지 않았다고 나와서 숨겨 둠. 되면 STEP 을 true 로
  const STEP = false;
  const one = () => (STEP ? row(6, [btn('v1', '', '1절'), ...['back', 'beatB', 'beatN', 'fwd'].map(k => btn(k)), btn('vNext')]) : '') + grp('반복', REP()) + grp('전주와 간주', INT()) + grp('예배', row(5, [btn('svc'), btn('in1', '', '인도 1'), btn('in2', '', '인도 2'), btn('lord'), btn('creed')]));
  const tabs = () => `<div class="se-tabs">${Object.keys(PANES).map(k => `<button data-pn="${k}">${PANES[k]}</button>`).join('')}</div>
    <div class="se-pane" data-pane="tune">${grp('음정과 템포', TUNE())}${STEP ? grp('절', row(2, [btn('v1'), btn('vNext')])) : ''}</div>
    <div class="se-pane" data-pane="move">${STEP ? grp('건너뛰기', row(4, ['back', 'beatB', 'beatN', 'fwd'].map(k => btn(k)))) : ''}${grp('반복', REP())}${grp('전주와 간주', INT())}</div>
    <div class="se-pane" data-pane="svc">${grp('찬송', row(3, ['svc', 'in1', 'in2'].map(k => btn(k))))}${grp('낭독', row(2, ['lord', 'creed'].map(k => btn(k))))}</div>`;
  const ICON = { look: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', pad: '<path d="M6 5h.01M12 5h.01M18 5h.01M6 11h.01M12 11h.01M18 11h.01M6 17h.01M12 17h.01M18 17h.01"/>' };
  const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k === 'pad' ? 3.4 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  function html(){
    return `<div id="se-root" class="se-v-${O.view}">
  <div class="se-q"><label>${ico('look')}<input type="search" id="seQ" placeholder="제목, 번호, 첫 글자로 곡 찾기" autocomplete="off" enterkeyhint="search" aria-label="곡 찾기"></label>${O.pad ? `<button class="se-i2" data-se="pad" id="sePadB" aria-label="번호판">${ico('pad')}</button>` : ''}<button class="se-i2 se-rb hidden" data-se="res" id="seResB"></button><button class="se-i2 hidden" data-se="x" id="seX" aria-label="닫기">${ico('x')}</button></div>
  <div id="seTip" class="card hidden"><h2>목록에 반주기가 없을 때</h2><ol class="se-ol"><li>반주기의 리모컨을 켠 채 휴대폰에 등록하세요.</li><li>휴대폰 설정의 앱에서 Chrome을 누르세요.</li><li>권한에서 근처 기기를 허용하세요.</li><li>강제 중지를 누르고 크롬을 다시 여세요.</li></ol><button class="btn wide" data-se="tip">알겠습니다</button></div>
  <div id="seMain"><div class="se-a">
    <div class="se-now"><img id="sePic" class="hidden" alt="반주기 화면"><div class="se-ti"><b id="seT"></b><span id="seL"></span><span id="seD"></span></div><button class="btn pri hidden" data-se="conn" id="seConn">연결하기</button></div>
    <div class="se-play">${btn('start', 'pri')}${btn('pause')}${btn('stop', 'red')}</div>${O.view === 'one' ? TUNE() : ''}</div>
    <div class="se-b">${O.view === 'one' ? one() : tabs()}</div></div>
  <div id="seFind" class="se-find hidden">
    <div class="se-seg" id="seB">${[['', '전체'], ['new', '새찬송가'], ['old', '통일'], ['gospel', '복음성가']].map(([k, t]) => `<button data-fb="${k}">${t}</button>`).join('')}</div>
    <div class="se-seg" id="seO">${[['num', '숫자순'], ['abc', '가나다순']].map(([k, t]) => `<button data-so="${k}">${t}</button>`).join('')}</div>
    <div class="se-heads" id="seH">${HEADS.map(h => `<button data-hd="${h}">${h === '1' ? 'A1' : h}</button>`).join('')}</div>
    <div class="se-rows" id="seRows"></div>
    <div id="seLoad" class="se-load"><b>제목으로 찾으려면 곡 목록이 필요합니다</b><p>처음 한 번만 하시면 됩니다.</p>
      <a class="btn pri wide" href="${SelahSongs.ADDRESS}" id="seGet">1. 셀라 홈페이지에서 목록 받기</a><button class="btn wide" data-se="file">2. 받은 파일 넣기</button><p>다른 폰에서 보낸 작은 목록 파일도 됩니다.</p><p id="seBusy"></p></div></div>
  <div id="seRes" class="se-find hidden"><div class="se-rows" id="seResL"></div><p class="se-none se-wrap">반주기가 알려 주지 않아 이미 나온 곡도 남아 있습니다. 여기서 지워도 반주기의 예약은 그대로입니다.</p><button class="btn wide" data-se="resx">목록 모두 지우기</button></div>
  <div id="sePad" class="se-pad hidden">
    <div class="se-seg">${['new', 'old', 'gospel'].map(k => `<button data-bk="${k}">${SelahSongs.NAMES[k]}</button>`).join('')}</div>
    <div class="se-show"><b id="seN"></b><span id="seNm"></span></div>
    <div class="se-keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '<'].map(k => `<button data-k="${k}"${k > '9' || k === '<' ? ` class="t" aria-label="${k === 'C' ? '모두 지우기' : '하나 지우기'}"` : ''}>${k === 'C' ? '모두 지움' : k === '<' ? '지움' : k}</button>`).join('')}</div>
    ${row(4, [['play', '틀기', 'pri'], ['pick', '선곡'], ['reserve', '예약'], ['first', '우선예약']].map(([k, t, c]) => `<button class="btn ${c || ''}" data-sg="${k}">${t}</button>`))}</div>
  <input type="file" id="seFile" hidden>
</div>`;
  }
  // 머리와 아래 탭 사이에 꼭 맞춤. 찾는 중에는 자판 위까지만
  function fit(){
    if (!root || !root.isConnected) return; const m = root.parentElement, top = root.getBoundingClientRect().top + (window.scrollY || 0) + m.scrollTop, pad = parseFloat(getComputedStyle(m).paddingBottom) || 0, vv = window.visualViewport;
    let h = window.innerHeight - top - pad; if (F.at === 'find' && vv && vv.height < window.innerHeight - 80) h = vv.height - top - 8;
    root.style.setProperty('--se-h', Math.max(window.innerWidth > window.innerHeight || F.at === 'find' ? 200 : 380, Math.floor(h)) + 'px'); root.classList.toggle('tall', h >= 620);
  }
  // '' 평소 · find 곡 찾기 · pad 번호판
  function panel(at){ if (F.at === at) return; F.at = at; if (at !== 'find' && root){ const q = root.querySelector('#seQ'); q.value = F.q = ''; q.blur(); F.head = ''; F.renew = false; } paint(); if (at === 'find') rows(true); window.scrollTo(0, 0); }
  function redraw(){ if (!root || !root.isConnected) return; const m = root.parentElement; F.at = ''; m.innerHTML = html(); mount(m); }
  function mount(el, toast, hook){
    root = el.querySelector('#se-root'); if (toast) say = toast; if (hook) H = hook;
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.sb){ clearTimeout(later); press(d.sb); }
      else if (d.pn){ O.pane = d.pn; save(); paint(); }
      else if (d.k){ O.num = d.k === 'C' ? '' : d.k === '<' ? O.num.slice(0, -1) : (O.num === '0' ? '' : O.num) + d.k; if (O.num.length > 4) O.num = d.k; paint(); }
      else if (d.sg){ const w = SelahSongs.wire(O.book, +O.num); if (w && sing(d.sg, w) && d.sg === 'play') panel(''); }
      else if (d.bk){ O.book = d.bk; save(); paint(); }
      else if (d.so){ O.sort = d.so; save(); F.max = 60; rows(true); }
      else if ('fb' in d){ F.book = d.fb; F.max = 60; rows(true); }
      else if (d.hd){ F.head = F.head === d.hd ? '' : d.hd; F.max = 60; rows(true); }
      else if (d.w){ if (sing(O.tap, +d.w)) panel(''); }
      else if (d.rv) sing('reserve', +d.rv);
      else if (d.vs) recite(+d.vs);
      else if (d.more){ F.max += 200; rows(); }
      else if (d.rx) unbook(+d.rx);
      else if (d.se === 'res') panel('res');
      else if (d.se === 'resx'){ unbook(); panel(''); }
      else if (d.se === 'x') panel('');
      else if (d.se === 'pad') panel(F.at === 'pad' ? '' : 'pad');
      else if (d.se === 'conn') connect();
      else if (d.se === 'tip'){ X.tip = false; paint(); }
      else if (d.se === 'file') root.querySelector('#seFile').click();
    };
    const q = root.querySelector('#seQ'); q.onfocus = () => panel('find');
    q.oninput = () => { F.q = q.value; F.head = ''; F.max = 60; panel('find'); rows(true); };
    q.onkeydown = e => { if (e.key === 'Enter') q.blur(); };
    root.querySelector('#seFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) take(f); };
    if (!PANES[O.pane]) O.pane = 'tune'; O.num = O.num || ''; Object.assign(F, { at: '', q: '', head: '', book: '', max: 60, renew: false }); paint(); SelahSongs.load().then(ok => { if (ok) paint(); else pull(); }); shoot();
  }
  function connect(){ const p = H.st(); if (p && !X.want) { say('교회 컴퓨터가 반주기를 찾는 중입니다.'); byPc('selahLink', { on: true }, 45000); } else if (!supported() && /Android/.test(navigator.userAgent)) location.href = `intent://${location.host}${location.pathname}?selah#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent('https://play.google.com/store/apps/details?id=com.android.chrome')};end`; else if (supported()) choose(); }
  async function take(f){
    F.busy = '목록을 읽는 중입니다'; paint();
    try{ const r = await SelahSongs.take(f, n => { F.busy = `목록을 읽는 중입니다, ${n.toLocaleString()}줄`; paint(); }); F.renew = false; say(r.kept ? `곡 ${r.n.toLocaleString()}개를 넣었습니다.` : `곡 ${r.n.toLocaleString()}개를 넣었지만 저장하지 못했습니다.`, r.kept ? 'ok' : 'err'); }
    catch(e){ say(e && e.name === 'SongFile' && /파일이 아님/.test(e.message) ? '셀라 곡 목록 파일이 아닙니다.' : '곡 목록을 읽지 못했습니다.', 'err'); note('곡 목록을 읽지 못함: ' + (e && e.message)); }
    F.busy = ''; paint(); rows(true);
  }
  // 교회 컴퓨터에 곡 목록이 있으면 나눠서 받아 이 폰에 둠. 다른 분들은 파일을 넣지 않아도 됨
  let pulling = false;
  async function pull(){
    const p = H.st(); if (pulling || SelahSongs.ready || !p || !(p.list > 0)) return; pulling = true; const all = [];
    try{ while (all.length < p.list){ F.busy = `교회 컴퓨터에서 곡 목록을 받는 중입니다, ${Math.round(all.length / p.list * 100)}%`; paint(); const r = await H.send('selahList', { from: all.length }, 15000); if (!r || !Array.isArray(r.list) || !r.list.length) break; all.push(...r.list); } if (all.length && !SelahSongs.ready) await SelahSongs.put(all); }
    catch(e){ note('곡 목록을 받지 못함: ' + e.message); }
    F.busy = ''; paint(); if (F.at === 'find') rows(true); setTimeout(() => { pulling = false; }, 20000);
  }
  // 교회 컴퓨터가 보내 주는 반주기 화면. 이 탭을 보고 있을 때만 받음. 컴퓨터가 반주기와 이어져 있지 않아도 state.mgShot 이 있으면 받음
  let shooting = false, bad = 0;
  async function shoot(){
    if (shooting) return; shooting = true;
    while (root && root.isConnected){
      const can = H.pic(), want = O.shot && can && document.visibilityState === 'visible' && !F.at; let ok = false;
      if (want) try{ const r = await H.send('selahShot', {}, 8000); const im = root.querySelector('#sePic'); if (r && typeof r.d === 'string' && r.d.length < 200000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.d)){ im.src = r.d; im.classList.remove('hidden'); ok = true; } }catch(e){}
      if (want) bad = ok ? 0 : bad + 1;
      if (!O.shot || !can || bad > 2){ const im = root && root.querySelector('#sePic'); if (im) im.classList.add('hidden'); }
      await sleep(bad > 2 ? 10 * T.shot : want ? T.shot : 500);
    }
    shooting = false;
  }
  function rows(top){
    if (!root || !root.isConnected) return; const box = root.querySelector('#seRows'), q = F.q.trim(), on = SelahSongs.ready, v = /^교독문?\s*(\d{1,3})\s*번?$/.exec(q); let h = '', n = 0, L = [];
    if (v && +v[1] >= 1 && +v[1] <= verses()) h = `<div class="se-i"><button data-vs="${+v[1]}"><b>교독문 ${+v[1]}번</b><span>누르면 바로 나옵니다</span></button></div>`;
    else if (on){ const r = SelahSongs.find(F.q, F.book, F.head, F.max, O.sort); L = r.list; n = r.n; }
    // 목록이 없어도 번호로는 찾음
    else { const m = /^(\d{1,4})\s*(장|번)?$/.exec(q); if (m) L = ['new', 'old', 'gospel'].filter(b => !F.book || b === F.book).map(b => SelahSongs.wire(b, +m[1])).filter(Boolean).map(w => { const k = SelahSongs.read(w); return { w, book: k[0], n: k[1], title: SelahSongs.label(k[0], k[1]), line: '', bare: true }; }); n = L.length; }
    const cur = now().w;
    h += L.map(s => `<div class="se-i${s.w === cur ? ' on' : ''}"><button data-w="${s.w}"><b>${esc(s.title)}</b>${s.bare ? '' : `<span>${esc(SelahSongs.label(s.book, s.n))}${s.line ? ', ' + esc(s.line) : ''}</span>`}</button><button class="btn sm" data-rv="${s.w}">예약</button></div>`).join('');
    if (n > L.length) h += `<button class="btn wide" data-more="1">더 보기 (모두 ${n.toLocaleString()}곡)</button>`;
    else if (!h && q && on) h = '<p class="se-none">찾는 곡이 없습니다.</p>';
    if (!q && on && !F.head) h = '<p class="se-none">교독문은 "교독문 12"처럼 적어 주세요.</p>' + h;
    box.innerHTML = h; box.classList.toggle('hidden', !h);
    root.querySelector('#seH').classList.toggle('hidden', !!q || !on); root.querySelector('#seB').classList.toggle('hidden', !on && !h); root.querySelector('#seO').classList.toggle('hidden', !on);
    root.querySelectorAll('[data-so]').forEach(b => { const a = b.dataset.so === O.sort; b.classList.toggle('on', a); b.setAttribute('aria-pressed', a); });
    root.querySelectorAll('[data-hd]').forEach(b => b.classList.toggle('on', b.dataset.hd === F.head)); root.querySelectorAll('[data-fb]').forEach(b => b.classList.toggle('on', b.dataset.fb === F.book));
    if (top) box.scrollTop = 0;
  }
  const ST = { off: ['반주기를 연결해 주세요', '반주기의 리모컨과 블루투스를 켜 주세요'], opening: ['연결하는 중입니다', '셀라리모컨 앱은 닫아 주세요'], waiting: ['반주기의 답을 기다립니다', ''], other: ['S-202가 아닙니다', '이 반주기는 조작하지 않습니다'], lost: ['다시 연결하는 중입니다', '셀라리모컨 앱이 켜져 있으면 닫아 주세요'] };
  // 머리에 있는 연결 표시
  function pill(){
    const e = document.getElementById('sePill'); if (!e) return; const here = !!(root && root.isConnected), on = ready(), p = viaPc();
    e.classList.toggle('hidden', !here && !X.want); e.querySelector('.dot').className = 'dot ' + (on ? 'on' : X.st === 'off' && !p ? '' : 'off'); document.body.classList.toggle('se-on', here);
    e.onclick = async () => { if (X.want){ if (await H.ask('반주기 연결을 끊을까요?', '끊기')) close(); } else if (!ready()) connect(); else if (viaPc()) say('교회 컴퓨터가 반주기와 연결되어 있습니다.', 'ok'); };
  }
  function paint(){
    pill(); if (!root || !root.isConnected) return; const q = s => root.querySelector(s), put = (s, t) => { const e = q(s); if (e && e.textContent !== t) e.textContent = t; }, hide = (s, h) => { const e = q(s); if (e) e.classList.toggle('hidden', !!h); };
    const on = ready(), p = viaPc(), n = now(), ok = supported() || !!p, tip = X.tip && !X.want && !p, s = p ? ['교회 컴퓨터가 연결하지 않았습니다', '반주기의 리모컨과 블루투스를 켜 주세요'] : ok ? ST[X.st] || ST.off : ['크롬에서 열어 주세요', '안드로이드폰의 크롬에서만 됩니다'];
    put('#seT', on ? n.t || '곡을 골라 주세요' : s[0]); put('#seL', on ? n.l || (n.t ? '' : '위에서 찾아 누르면 됩니다') : s[1]); put('#seD', on && n.did ? '보낸 것  ' + n.did : on && !p && X.st === 'silent' ? '반주기가 답하지 않지만 눌러 보실 수 있습니다' : ''); q('.se-now').classList.toggle('no', !on);
    hide('#seConn', on || X.want || !ok && !/Android/.test(navigator.userAgent)); put('#seConn', ok ? '연결하기' : '크롬으로 열기');
    hide('#seTip', !tip); hide('#seMain', tip || F.at); hide('#seFind', F.at !== 'find'); hide('#sePad', F.at !== 'pad'); hide('#seRes', F.at !== 'res');
    const bk = booked(); hide('#seResB', F.at || !bk.length); put('#seResB', '예약 ' + bk.length);
    if (F.at === 'res') q('#seResL').innerHTML = bk.map((x, i) => { const k = SelahSongs.read(x.w), s = SelahSongs.get(x.w), l = k ? SelahSongs.label(k[0], k[1]) : '', d = new Date(x.at); return `<div class="se-i"><button disabled><b>${i + 1}. ${esc(s ? s.title : l)}</b><span>${esc(s ? l + ', ' : '')}${d.getHours()}:${pad(d.getMinutes(), 2)}에 보냄${x.f ? ', 우선예약' : ''}</span></button><button class="btn sm" data-rx="${x.at}">지우기</button></div>`; }).join('') || '<p class="se-none">보낸 예약이 없습니다.</p>'; hide('#seX', !F.at); hide('#sePadB', F.at);
    root.querySelectorAll('[data-sb]').forEach(b => { b.disabled = !on; });
    const sg = v => v ? (v > 0 ? '+' : '−') + Math.abs(v) : '원래'; put('#seK', sg(n.k)); put('#seS', sg(n.s));
    for (const [k, ids] of [['rep', ['rOff', 'rVerse', 'rChorus', 'rOne']], ['int', ['allP', 'preS', 'intS', 'allS']]]) root.querySelectorAll(`[data-seg=${k}] button`).forEach(b => { const a = ids.indexOf(b.dataset.sb) === n[k]; b.classList.toggle('on', a); b.setAttribute('aria-pressed', a); });
    root.querySelectorAll('[data-pn]').forEach(b => { const a = b.dataset.pn === O.pane; b.classList.toggle('on', a); b.setAttribute('aria-pressed', a); });
    root.querySelectorAll('[data-pane]').forEach(x => x.classList.toggle('hidden', x.dataset.pane !== O.pane));
    root.querySelectorAll('[data-bk]').forEach(b => b.classList.toggle('on', b.dataset.bk === O.book));
    const w = SelahSongs.wire(O.book, +O.num), t = w && SelahSongs.get(w); root.querySelectorAll('[data-sg]').forEach(b => { b.disabled = !on || !w; });
    put('#seN', O.num || '번호'); q('#seN').classList.toggle('no', !O.num); put('#seNm', !O.num ? '' : !w ? '없는 번호입니다' : t ? t.title : O.book === 'gospel' ? '번' : '장');
    hide('#seLoad', SelahSongs.ready && !F.renew || !F.renew && /^(\d|교독)/.test(F.q.trim())); put('#seBusy', F.busy); q('[data-se=file]').disabled = !!F.busy;
    fit();
  }
  // PC 상태가 바뀌었을 때
  function refresh(){ if (root && root.isConnected){ paint(); pull(); shoot(); } else pill(); }

  /* ---------- 설정 창에 넣을 것 ---------- */
  const SETS = [['view', '화면', [['one', '한 페이지'], ['tabs', '탭']]], ['pad', '번호판', [[true, '보이기'], [false, '숨기기']]], ['tap', '곡을 누르면', [['play', '바로 틀기'], ['pick', '선곡만']]], ['shot', '반주기 화면', [[true, '보이기'], [false, '숨기기']]]];
  const settings = {
    html: () => `<div class="se-set"><h4>반주기</h4>${SETS.filter(s => s[0] !== 'shot' || H.pic()).map(([k, t, L]) => `<div><span>${t}</span><div class="se-seg">${L.map(([v, x], i) => `<button data-set="${k}" data-i="${i}" class="${O[k] === v ? 'on' : ''}">${x}</button>`).join('')}</div></div>`).join('')}
      ${H.st() && !X.want && supported() ? '<button class="btn sm" data-tool="direct">이 폰을 반주기와 바로 연결하기</button>' : ''}${SelahSongs.ready ? '<button class="btn sm" data-tool="sendList">곡 목록 보내기</button><button class="btn sm" data-tool="renew">곡 목록 바꾸기</button>' : ''}<button class="btn sm" data-tool="share">신호 기록 보내기</button></div>`,
    bind(box, shut){
      box.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { const k = b.dataset.set; O[k] = SETS.find(s => s[0] === k)[2][+b.dataset.i][0]; save(); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); redraw(); });
      box.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { shut(); ({ share, sendList, direct: choose, renew(){ F.renew = true; F.at = ''; panel('find'); F.renew = true; paint(); } })[b.dataset.tool](); });
    }
  };
  if (typeof window !== 'undefined'){ window.addEventListener('resize', fit); if (window.visualViewport) window.visualViewport.addEventListener('resize', fit); }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && canSend()) lock(true); });
  return { html, mount, refresh, settings, _: { X, T, B, LOG, O, F, NOW, MOVE, PK, key, bytesOf, report, use, close } };
})();
if (typeof window !== 'undefined') window.Selah = Selah;
