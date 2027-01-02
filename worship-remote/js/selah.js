'use strict';
/* 셀라 반주기(S-202)를 이 핸드폰에서 블루투스로 바로 조작합니다. PC를 거치지 않습니다.
   안드로이드 크롬의 Web Serial(블루투스 시리얼)을 씁니다. 신호는 글자 그대로 보냅니다.
   이어진 상태는 이 안에 남아 있어서, 다른 탭에 다녀와도 끊기지 않습니다. */
const Selah = (() => {
  const SPP = '00001101-0000-1000-8000-00805f9b34fb', KEY = 'worshipRemote.selah';
  const O = Object.assign({ book: 'new', pane: 'num', num: '' }, (() => { try{ return JSON.parse(localStorage.getItem(KEY) || '{}'); }catch(e){ return {}; } })());
  const save = () => { try{ localStorage.setItem(KEY, JSON.stringify({ book: O.book, pane: O.pane })); }catch(e){} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const T = { hello: 1500, retry: 3000, gap: 20, start: 700 };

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
  const X = { st: 'off', port: null, want: false, turn: 0, wr: null, rd: null, fw: '', kind: -1, head: '', why: '', got: 0, unknown: 0, last: '', q: Promise.resolve(), wl: null, tip: false };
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

  /* ---------- 화면 ---------- */
  // 안쪽 탭: 번호 · 찾기 · 조절 · 진행 · 예배. 시작과 정지는 늘 아래에 있고, 한 화면에 맞춰 스크롤이 없음
  let root = null, say = () => {}, later = 0, flash = 0;
  const PANES = { num: '번호', find: '찾기', tune: '조절', move: '진행', svc: '예배' };
  const HEADS = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ', '1'];
  const F = { q: '', book: '', head: '', max: 60, cur: 0, busy: '' };
  const btn = (k, cls) => `<button class="btn ${cls || ''}" data-sb="${k}"${B[k][2] ? ` aria-label="${B[k][2]}"` : ''}>${B[k][0]}</button>`;
  const grp = (t, n, ks) => `<div class="se-g"><h3>${t}</h3><div class="se-r se-${n}">${ks.map(k => btn(k)).join('')}</div></div>`;
  function html(){
    return `<div id="se-root">
  <div class="se-top"><span class="dot" id="seDot"></span><div class="se-st"><b id="seSt"></b><span id="seSub"></span></div><button class="btn sm" data-se="conn" id="seConn"></button></div>
  <div id="seNo" class="card hidden"></div>
  <div id="seTip" class="card hidden"><h2>목록에 반주기가 없을 때</h2><ol class="se-ol"><li>반주기의 리모컨을 켠 채 휴대폰에 등록하세요.</li><li>휴대폰 설정의 앱에서 Chrome을 누르세요.</li><li>권한에서 근처 기기를 허용하세요.</li><li>강제 중지를 누르고 크롬을 다시 여세요.</li></ol><button class="btn wide" data-se="tip">알겠습니다</button></div>
  <div id="seMain">
    <div class="se-tabs">${Object.keys(PANES).map(k => `<button data-pn="${k}">${PANES[k]}</button>`).join('')}</div>
    <div class="se-pane" data-pane="num">
      <div class="se-pick"><div class="se-seg">${['new', 'old', 'gospel'].map(k => `<button data-bk="${k}">${SelahSongs.NAMES[k]}</button>`).join('')}</div>
      <div class="se-show"><b id="seN"></b><span id="seNm"></span></div></div>
      <div class="se-keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '<'].map(k => `<button data-k="${k}"${k > '9' || k === '<' ? ` class="t" aria-label="${k === 'C' ? '모두 지우기' : '하나 지우기'}"` : ''}>${k === 'C' ? '모두 지움' : k === '<' ? '지움' : k}</button>`).join('')}</div>
      <div class="se-r se-3 se-act"><button class="btn pri" data-sg="SONGCURR">선곡</button><button class="btn" data-sg="RESVSONG">예약</button><button class="btn" data-sg="FIRSTSONG">우선예약</button></div>
    </div>
    <div class="se-pane hidden" data-pane="find">
      <div id="seLoad" class="se-load"><b>제목으로 찾으려면 곡 목록이 필요합니다</b><p>처음 한 번만 하시면 됩니다.</p>
        <a class="btn pri wide" href="${SelahSongs.ADDRESS}" id="seGet">1. 셀라 홈페이지에서 목록 받기</a><button class="btn wide" data-se="file">2. 받은 파일 넣기</button><p>다른 폰에서 보낸 작은 목록 파일도 됩니다.</p><p id="seBusy"></p></div>
      <div id="seList" class="se-find"><div class="se-q"><input type="search" id="seQ" placeholder="제목, 가사, 번호, ㄴㄱㅇ" autocomplete="off" enterkeyhint="search" aria-label="곡 찾기"><select id="seB" aria-label="책">${[['', '전체'], ...Object.entries(SelahSongs.NAMES)].map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div>
        <div class="se-heads" id="seH">${HEADS.map(h => `<button data-hd="${h}">${h === '1' ? 'A1' : h}</button>`).join('')}</div>
        <div class="se-rows" id="seRows"></div></div>
      <input type="file" id="seFile" hidden>
    </div>
    <div class="se-pane hidden" data-pane="tune">${grp('음정', 3, ['keyDn', 'keyOrg', 'keyUp'])}${grp('템포', 3, ['tmpDn', 'tmpOrg', 'tmpUp'])}${grp('절', 2, ['v1', 'vNext'])}</div>
    <div class="se-pane hidden" data-pane="move">${grp('건너뛰기', 4, ['back', 'beatB', 'beatN', 'fwd'])}${grp('반복', 4, ['rVerse', 'rChorus', 'rOne', 'rOff'])}${grp('전주와 간주', 4, ['preS', 'intS', 'allS', 'allP'])}</div>
    <div class="se-pane hidden" data-pane="svc">${grp('찬송', 3, ['svc', 'in1', 'in2'])}${grp('낭독', 2, ['lord', 'creed'])}<div class="se-g"><h3>교독문</h3><div class="se-r se-2"><input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" id="seR" placeholder="번호" autocomplete="off" aria-label="교독문 번호"><button class="btn" data-se="read">교독문</button></div></div></div>
    <div class="se-play">${btn('start', 'pri')}${btn('pause')}${btn('stop', 'red')}</div>
  </div>
</div>`;
  }
  // 머리와 아래 탭 사이에 꼭 맞춤
  function fit(){
    if (!root || !root.isConnected) return; const m = root.parentElement, top = root.getBoundingClientRect().top + (window.scrollY || 0) + m.scrollTop, pad = parseFloat(getComputedStyle(m).paddingBottom) || 0;
    root.style.setProperty('--se-h', Math.max(window.innerWidth > window.innerHeight ? 200 : 330, Math.floor(window.innerHeight - top - pad)) + 'px');
  }
  function go(pane){ O.pane = pane; save(); paint(); if (pane === 'find') rows(); window.scrollTo(0, 0); }
  function mount(el, toast){
    root = el.querySelector('#se-root'); if (toast) say = toast;
    root.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.sb){ const k = B[d.sb]; clearTimeout(later); fire(bytesOf(k[1]), k[2] || k[0]); }
      else if (d.pn) go(d.pn);
      else if (d.k){ O.num = d.k === 'C' ? '' : d.k === '<' ? O.num.slice(0, -1) : (O.num === '0' ? '' : O.num) + d.k; if (O.num.length > 4) O.num = d.k; paint(); }
      else if (d.sg){ const n = +O.num, w = SelahSongs.wire(O.book, n); clearTimeout(later); if (w) fire(song(d.sg, w), `${b.textContent}: ${SelahSongs.label(O.book, n)}`); }
      else if (d.bk){ O.book = d.bk; save(); paint(); }
      else if (d.hd){ F.head = F.head === d.hd ? '' : d.hd; F.max = 60; rows(true); }
      else if (d.w) play(+d.w);
      else if (d.rv){ const s = SelahSongs.get(+d.rv); if (!canSend()) say('반주기를 먼저 연결해 주세요.', 'err'); else if (fire(song('RESVSONG', s.w), '예약: ' + s.title)) say('예약했습니다: ' + s.title, 'ok'); }
      else if (d.more){ F.max += 200; rows(); }
      else if (d.se === 'conn'){ if (X.want) close(); else choose(); }
      else if (d.se === 'tip'){ X.tip = false; paint(); }
      else if (d.se === 'read'){ const n = num('#seR'); if (n >= 1 && n <= readings()) fire(text('VERSCCURR' + pad(n - 1, 3)), `교독문 ${n}번`); }
      else if (d.se === 'file') root.querySelector('#seFile').click();
      else if (d.se === 'chrome') location.href = `intent://${location.host}${location.pathname}?selah#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent('https://play.google.com/store/apps/details?id=com.android.chrome')};end`;
    };
    root.oninput = e => {
      if (e.target.id === 'seR'){ const v = e.target.value.replace(/\D/g, ''); if (v !== e.target.value) e.target.value = v; paint(); }
      else if (e.target.id === 'seQ'){ F.q = e.target.value; F.head = ''; F.max = 60; rows(true); }
      else if (e.target.id === 'seB'){ F.book = e.target.value; F.max = 60; rows(true); }
    };
    root.onkeydown = e => { if (e.target.id === 'seQ' && e.key === 'Enter') e.target.blur(); };
    root.querySelector('#seFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) take(f); };
    if (!PANES[O.pane]) O.pane = 'num'; O.num = O.num || ''; F.q = ''; F.head = ''; F.book = ''; F.max = 60; F.renew = false; paint(); rows(true); SelahSongs.load().then(ok => { if (ok){ paint(); rows(true); } });
  }
  const num = s => { const e = root && root.querySelector(s); return e && /^\d+$/.test(e.value) ? +e.value : 0; };
  function fire(data, what){ if (navigator.vibrate) try{ navigator.vibrate(12); }catch(e){} if (!send(data, what)) return false; X.last = what; clearTimeout(flash); flash = setTimeout(() => { X.last = ''; paint(); }, 4000); paint(); return true; }
  // 찾은 곡을 누르면 고르고 바로 시작
  function play(w){
    const s = SelahSongs.get(w); if (!s) return; if (!canSend()){ say('반주기를 먼저 연결해 주세요.', 'err'); return; }
    clearTimeout(later); F.cur = w; fire(song('SONGCURR', w), '틀기: ' + s.title); later = setTimeout(() => send(text('SONGSTART\n'), '시작'), T.start); rows();
  }
  async function take(f){
    F.busy = '목록을 읽는 중입니다'; paint();
    try{ const r = await SelahSongs.take(f, n => { F.busy = `목록을 읽는 중입니다, ${n.toLocaleString()}줄`; paint(); }); F.renew = false; say(r.kept ? `곡 ${r.n.toLocaleString()}개를 넣었습니다.` : `곡 ${r.n.toLocaleString()}개를 넣었지만 저장하지 못했습니다.`, r.kept ? 'ok' : 'err'); }
    catch(e){ say(e && e.name === 'SongFile' && /파일이 아님/.test(e.message) ? '셀라 곡 목록 파일이 아닙니다.' : '곡 목록을 읽지 못했습니다.', 'err'); note('곡 목록을 읽지 못함: ' + (e && e.message)); }
    F.busy = ''; paint(); rows(true);
  }
  function rows(top){
    if (!root || !root.isConnected || !SelahSongs.ready) return; const box = root.querySelector('#seRows'), r = SelahSongs.find(F.q, F.book, F.head, F.max);
    root.querySelector('#seH').classList.toggle('hidden', !!F.q.trim()); root.querySelectorAll('[data-hd]').forEach(b => b.classList.toggle('on', b.dataset.hd === F.head));
    box.innerHTML = r.list.map(s => `<div class="se-i${s.w === F.cur ? ' on' : ''}"><button data-w="${s.w}"><b>${esc(s.title)}</b><span>${esc(SelahSongs.label(s.book, s.n))}${s.line ? ', ' + esc(s.line) : ''}</span></button><button class="btn sm" data-rv="${s.w}">예약</button></div>`).join('') + (r.n > r.list.length ? `<button class="btn wide" data-more="1">더 보기 (모두 ${r.n.toLocaleString()}곡)</button>` : r.n ? '' : '<p class="se-none">찾는 곡이 없습니다.</p>');
    if (top) box.scrollTop = 0;
  }
  const ST = {
    off: ['', '반주기를 연결해 주세요', '리모컨과 블루투스를 켜 주세요'], opening: ['', '연결하는 중입니다', '셀라리모컨 앱은 닫아 주세요'], waiting: ['', '반주기의 답을 기다립니다', ''],
    ready: ['on', '반주기와 연결됐습니다', ''], silent: ['off', '연결됐지만 답이 없습니다', '단추는 눌러 보실 수 있습니다'], other: ['off', 'S-202가 아닙니다', '신호 기록을 보내 주세요'], lost: ['off', '다시 연결하는 중입니다', '셀라리모컨 앱이 켜져 있으면 닫아 주세요']
  };
  function paint(){
    if (!root || !root.isConnected) return; const q = s => root.querySelector(s), put = (s, t) => { const e = q(s); if (e.textContent !== t) e.textContent = t; }, hide = (s, h) => q(s).classList.toggle('hidden', !!h);
    const ok = supported(), s = ST[X.st], on = canSend(), last = on && X.last;
    q('#seDot').className = 'dot ' + s[0]; put('#seSt', ok ? s[1] : '크롬에서 열어 주세요'); put('#seSub', !ok ? '이 브라우저는 반주기와 바로 이을 수 없습니다' : last ? '보냄  ' + last : X.st === 'ready' ? (X.fw ? '버전 ' + X.fw : '') : s[2]); q('#seSub').classList.toggle('sent', !!last);
    const c = q('#seConn'); c.textContent = X.want ? '끊기' : '연결하기'; c.classList.toggle('pri', !X.want); c.classList.toggle('hidden', !ok);
    const no = q('#seNo'), and = /Android/.test(navigator.userAgent); no.classList.toggle('hidden', ok);
    if (!ok && !no.firstChild) no.innerHTML = and ? '<p class="dim" style="margin-top:0">안드로이드폰의 크롬에서만 됩니다. 크롬이 오래됐으면 업데이트해 주세요.</p><button class="btn pri wide" data-se="chrome">크롬으로 열기</button>' : '<p class="dim" style="margin:0">안드로이드폰의 크롬에서만 됩니다.</p>';
    const tip = ok && X.tip && !X.want; hide('#seTip', !tip); hide('#seMain', !ok || tip);
    root.querySelectorAll('[data-pn]').forEach(b => { const a = b.dataset.pn === O.pane; b.classList.toggle('on', a); b.setAttribute('aria-pressed', a); });
    root.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== O.pane));
    root.querySelectorAll('[data-sb]').forEach(b => { b.disabled = !on; });
    root.querySelectorAll('[data-bk]').forEach(b => b.classList.toggle('on', b.dataset.bk === O.book));
    const n = +O.num, w = SelahSongs.wire(O.book, n), t = w && SelahSongs.get(w); root.querySelectorAll('[data-sg]').forEach(b => { b.disabled = !on || !w; });
    put('#seN', O.num || '번호'); q('#seN').classList.toggle('no', !O.num); put('#seNm', !O.num ? '' : !w ? '없는 번호입니다' : t ? t.title : O.book === 'gospel' ? '번' : '장');
    const r = num('#seR'); q('[data-se=read]').disabled = !on || !(r >= 1 && r <= readings());
    const need = !SelahSongs.ready || F.renew; hide('#seLoad', !need); hide('#seList', need); put('#seBusy', F.busy); q('[data-se=file]').disabled = !!F.busy;
    fit();
  }
  if (typeof window !== 'undefined') window.addEventListener('resize', fit);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && canSend()) lock(true); });
  // 설정 창에 넣을 것. 다른 탭으로 가도 연결은 그대로 둠
  const tools = { share, sendList, renew(){ F.renew = true; go('find'); }, get songs(){ return SelahSongs.count; } };
  return { html, mount, tools, _: { X, T, B, LOG, O, F, key, bytesOf, report, use, close } };
})();
if (typeof window !== 'undefined') window.Selah = Selah;
