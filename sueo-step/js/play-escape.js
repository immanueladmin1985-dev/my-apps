'use strict';
/* 놀이: 수어 방 탈출. 규칙과 자료는 js/play-escape-logic.js, 둘러보는 방은 js/play-room3.js, 그 그림을 쓸 수 없는 기기의 선 그림은 js/play-room.js.
   화면은 둘입니다. 방(방 그림, 조수의 단서, 가방)과 자물쇠. 하던 판은 자물쇠를 열 때마다 저장해서 이어 할 수 있습니다. */
function esRec() {
  const R = playRec();
  if (!R.es || typeof R.es !== 'object') R.es = { n: 0, stars: 0 };
  R.es.n = R.es.n || 0; R.es.stars = R.es.stars || 0;
  return R.es;
}
/* 가방에 들어오는 것의 그림(img/e-*.webp): 편지는 봉인 색으로 가리고, 차례 편지는 네 색이 모두 있는 카드 */
const ES_INK = { 빨강: 'e-red', 노랑: 'e-yellow', 파랑: 'e-blue', 초록: 'e-green' };
const esPic = n => `<img src="img/${n}.webp" alt="" width="96" height="96" decoding="async" draggable="false">`;
const ES_KEY = esPic('e-key');
const esEnvelope = ink => esPic(ES_INK[ink] || 'e-plan');
const esRoom = C => ES.ROOMS[C.room.room];
const ES_PLACE = { 그림: '그림 뒤 금고', 등: '등불', 문: '문' };
/* 편지나 물음의 답을 우리말로 */
const esTell = q => q.type === 'n1' ? q.ko : q.type === 'sub' ? `${q.ko} = ${q.ans}` : q.type === 'clock' ? `${q.ans}시니까 ${q.ans}` : `${q.s[0]} ${q.ans}`;
const esPlace = w => ES_PLACE[w] || w;

/* 한 판에 찍어 둘 수 있는 사진 */
const ES_SHOTS = 5;

const Es = {
  G: null, level: 'easy', pick0: 'granny',
  /* 느리게 보기: 한 번 켜면 방과 자물쇠에서 이어집니다. 안 눌렀으면 앱 설정을 따릅니다. */
  slowOn: null,
  slow() { return Es.slowOn === null ? !!S.slow : Es.slowOn; },
  show(host, words, who, onStep, quiz) {
    Play.play(host, words, { avatar: true, quiz: quiz !== false, first: true, person: Avatar.cast(who || '조수'), onStep });
    Play.player.slow(Es.slow());
  },
  slowHTML() { return `<button class="btn sm es-ib es-slow${Es.slow() ? ' on' : ''}" type="button" aria-label="느리게 보기" aria-pressed="${Es.slow()}">${ic('turtle')}</button>`; },
  slowBind(b) { const x = $('.es-slow', b); if (x) x.onclick = () => { Es.slowOn = !Es.slow(); if (Play.player) Play.player.slow(Es.slowOn); x.classList.toggle('on', Es.slowOn); x.setAttribute('aria-pressed', String(Es.slowOn)); }; },
  busy() { return !!Es.G && !Es.G.over; },
  cleanup() { const G = Es.G; if (G) clearTimeout(G.capT); Es.G = null; R3.close(); },
  /* 신고에 적을 말: 같은 판을 다시 만들 수 있게 씨앗을 함께 적습니다. */
  where() { const G = Es.G; return G ? `${G.at ? esPlace(G.at) + ' 자물쇠' : '방'} (${G.C.room.room} ${G.C.level} ${G.C.start}${G.avoid.length ? ' ' + G.avoid.join('.') : ''}, 연 것 ${[...G.done].join('.') || '없음'})` : ''; },

  /* ----- 첫 화면 ----- */
  saved() {
    const V = esRec().save;
    if (!V || V.rev !== ES.REV || !ES.LEVELS[V.level] || !Array.isArray(V.done) || !Array.isArray(V.miss)) return null;
    if (!ES.ROOMS[V.room]) return null;
    const C = esMake(V.level, V.seed, V.avoid || [], V.room);
    return C && V.done.every(i => C.stages[i]) ? { V, C } : null;
  },
  menu() {
    Es.G = null; R3.close();
    const R = esRec(), sv = Es.saved();
    if (ES.LEVELS[R.level]) Es.level = R.level;
    if (R.room === 'today' || ES.ROOMS[R.room]) Es.pick0 = R.room;
    const day = dayStr(), today = esToday(day, 'easy').id, out = R.rooms || {};
    /* 방 여섯 칸: 방 다섯과 오늘의 방. 나와 본 방에는 표시가 붙습니다. */
    const tile = (k, id, name, ok) => `<button type="button" data-r="${k}" aria-label="${name}${ok ? ', 나와 본 방' : ''}"><span class="es-th"><img class="es-svg" src="img/room/${id}/th.webp" alt="" width="360" height="344" decoding="async">${ok ? `<i class="es-ok">${ic('check')}</i>` : ''}${k === 'today' ? `<i class="es-day num">${+day.slice(8)}</i>` : ''}</span><b class="one">${name}</b></button>`;
    const b = Play.frame('방 탈출', `<div class="pg-wrap pm es-menu">
      <div class="card pg-hero mx-hero">${playPic('g-escape', 'pg-hero-ic', 'lock')}<div class="grow"><b class="pg-hero-t one">탈출 ${R.n}번</b><span class="dim pg-sub">별 ${R.stars}개</span></div><button class="btn sm" id="esHow">${ic('circle-help')}<span class="one">방법</span></button></div>
      <div class="es-pick" role="group" aria-label="방 고르기">${Object.keys(ES.ROOMS).map(k => tile(k, k, ES.ROOMS[k].label, out[k])).join('')}${tile('today', today, '오늘의 방', R.day === day)}</div>
      ${sv ? `<button class="card act" id="esGoOn">${actPic('g-escape', 'play')}<span class="act-t"><span class="dim one">하던 방 · ${esRoom(sv.C).label} · ${ES.LEVELS[sv.V.level].label}</span><b class="one">이어하기 · 자물쇠 ${sv.V.done.length}/${sv.C.stages.length + 1}</b></span>${ic('chevron-right')}</button>` : ''}
      <div class="card pg-new">
        <div class="seg" id="esLv" role="group" aria-label="난이도">${Object.keys(ES.LEVELS).map(k => `<button type="button" data-k="${k}">${ES.LEVELS[k].label}</button>`).join('')}</div>
        <p class="dim pg-note" id="esNote"></p>
        <button class="btn pri wide lg" id="esGo">${ic('lock')}<span class="one"></span></button></div>
    </div>`);
    const paint = () => {
      $$('#esLv button', b).forEach(x => { const on = x.dataset.k === Es.level; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      $$('.es-pick button', b).forEach(x => { const on = x.dataset.r === Es.pick0; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      $('#esNote', b).textContent = ES.LEVELS[Es.level].note;
      $('#esGo span', b).textContent = `${Es.pick0 === 'today' ? '오늘의 방' : ES.ROOMS[Es.pick0].label}에 들어가기`;
    };
    paint(); Play.fit(b);
    $('#esLv', b).onclick = e => { const x = e.target.closest('button'); if (!x) return; Es.level = R.level = x.dataset.k; saveP(); paint(); };
    $('.es-pick', b).onclick = e => { const x = e.target.closest('button'); if (!x) return; Es.pick0 = R.room = x.dataset.r; saveP(); paint(); };
    $('#esHow', b).onclick = Es.how;
    $('#esGo', b).onclick = async () => {
      if (sv) { const v = await ask('<h2 class="one">새로 들어갈까요?</h2><p class="dim">하던 방은 지워져요.</p>', [{ label: '아니요', val: 0 }, { label: '새로 시작', val: 1, cls: 'pri' }]); if (!v) return; }
      if (Es.pick0 === 'today') { const t = esToday(day, Es.level); Es.start(Es.level, t.seed, t.id, day); } else Es.start(Es.level, undefined, Es.pick0);
    };
    if (sv) $('#esGoOn', b).onclick = () => Es.enter(sv.C, sv.V);
  },
  how() {
    Sheet.open('방 탈출 놀이 방법', `<div class="pg-how"><ol>
      <li>방을 옆으로 밀어서 둘러봐요. 물건을 누르면 다가가고, 다시 밀면 물러나요.</li>
      <li>카메라를 누르면 보이는 모습이 사진으로 남아요. 다섯 장까지 찍을 수 있고, 자물쇠를 풀 때도 꺼내 볼 수 있어요.</li>
      <li>조수가 수어로 단서를 알려 줘요. 말한 곳을 방에서 찾아 눌러 보세요.</li>
      <li>자물쇠가 달린 물건은 누르면 문제가 나와요. 맞히면 열리고, 안에 든 것은 가방으로 들어가요.</li>
      <li>편지에는 문 번호가 한 자리씩 수어로 들어 있어요. 가방의 편지를 누르면 다시 볼 수 있어요.</li>
      <li>편지를 다 모으면 문을 눌러요. 편지의 수어가 이어서 나오고, 편지 색을 누르면 그 편지만 다시 볼 수 있어요. 번호를 맞추면 나가요.</li></ol>
      <p><b>힌트</b>를 누르면 수어마다 뜻을 볼 수 있어요. 별은 그대로이고, 본 낱말은 복습에 들어가요. 그래도 모르겠으면 답을 볼 수 있는데, 볼 때마다 별이 하나 줄어요.</p>
      <p><b>오늘의 방</b>은 날마다 하나씩 바뀌고, 같은 날 같은 난이도라면 누구에게나 똑같은 방이 나와요.</p>
      <p class="dim">시간 제한은 없고, 틀려도 다시 할 수 있어요. 하던 방은 저장돼요. 방과 문제는 할 때마다 달라요. 문장은 사전의 낱말을 이어 붙인 것이라 실제 수어 문법과 표정은 담지 못해요.</p></div>`);
  },
  /* day 가 있으면 오늘의 방입니다. */
  start(level, seed, id, day) {
    const R = esRec(), avoid = !day && Array.isArray(R.ks) ? R.ks : [];
    const C = esMake(level, seed === undefined ? (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0 : seed, avoid, id);
    if (!C) { toast('방을 만들지 못했어요. 다시 눌러 주세요.', 'err'); return; }
    R.ks = C.kinds;
    Es.enter(C, { avoid, day, done: [], miss: [], spot: 0, dark: false });
    Es.save();
  },
  enter(C, V) {
    R3.close();
    Es.G = { C, day: V.day || '', avoid: V.avoid || [], done: new Set(V.done), miss: new Set(V.miss), seen: new Set(V.seen || []), spot: V.spot || 0, dark: !!V.dark, at: '', sel: null, tap: [], over: false, dial: {}, capT: 0,
      shots: (Array.isArray(V.shots) ? V.shots : []).filter(v => v && Array.isArray(v.on) && v.q > 0).slice(0, ES_SHOTS).map(v => ({ v, u: '' })) };
    Es.room();
  },
  save() {
    const G = Es.G, C = G.C;
    esRec().save = { rev: ES.REV, level: C.level, room: C.room.room, day: G.day, seed: C.start, avoid: G.avoid, done: [...G.done], miss: [...G.miss], seen: [...G.seen], spot: G.spot, dark: G.dark, shots: G.shots.map(x => x.v) };
    saveP();
  },

  /* ----- 지금 가진 것 ----- */
  open() { return esOpen(Es.G.C, Es.G.done); },
  letters() { const G = Es.G; return G.C.stages.filter(x => G.done.has(x.i) && x.letter !== undefined).map(x => x.letter).sort((a, b) => a - b); },
  plan() { const G = Es.G; return G.C.door.plan && G.C.stages.some(x => x.plan && G.done.has(x.i)); },
  hasKey() { const G = Es.G, f = G.C.stages.find(x => x.k === 'find'), k = G.C.stages.find(x => x.k === 'key'); return !!k && G.done.has(f.i) && !G.done.has(k.i); },
  /* 고른 것(sel): { c: 자물쇠 번호 } 단서, { l: 편지 번호 } 편지, { p: 1 } 차례 편지, { d: 1 } 문만 남음 */
  selOk() {
    const G = Es.G, s = G.sel, op = Es.open();
    if (s && (s.l !== undefined || s.p || (s.c !== undefined && op.some(x => x.i === s.c)))) return s;
    return G.sel = op.length ? { c: op[op.length - 1].i } : { d: 1 };
  },
  /* 지금 보여 줄 수어 */
  now() {
    const G = Es.G, C = G.C;
    if (G.out) return { s: ['축하'], ko: '축하해요', who: esRoom(C).who, t: '문이 열렸어요', d: '편지를 모두 풀었어요.', a: '' };
    const s = Es.selOk();
    if (s.l !== undefined) { const q = C.letters[s.l]; return { s: q.s, ko: q.ko, who: esRoom(C).who, t: `${q.ink} 편지`, d: q.s[0] === '별' ? '문 번호의 한 자리예요. 별은 불을 꺼야 보여요.' : '문 번호의 한 자리예요.', a: esTell(q) }; }
    if (s.p) return { s: C.door.plan.s, ko: C.door.plan.ko, who: esRoom(C).who, t: '차례 편지', d: '문 번호의 색 차례예요. 빠진 색은 가짜예요.', a: C.door.plan.ko };
    if (s.d) return { s: ['열다'], ko: '문을 여세요.', who: '조수', t: '이제 문만 남았어요', d: '문을 눌러 편지의 번호를 맞춰 보세요.', a: '문을 눌러요', goal: '문' };
    const x = C.stages[s.c];
    const d = { find: '알려 준 곳을 방에서 눌러 보세요.', key: '이 열쇠가 맞는 곳을 눌러 보세요.', lamp: '수어대로 해 보세요.', order: `나온 차례대로 눌러 보세요. ${G.tap.length}/${(x.ans || []).length}` }[x.k]
      || (ES.INSIDE.includes(x.k) || C.level === 'hard' ? '알려 준 자물쇠를 눌러서 풀어요.' : `${esPlace(x.obj)}의 단서예요. 자물쇠를 눌러서 풀어요.`);
    return { s: x.s, ko: x.ko, who: '조수', t: '조수의 단서', d, a: x.k === 'order' ? x.ans.join(', ') : ES.INSIDE.includes(x.k) || !esIs(x.k) || x.k === 'key' ? x.ko : `${esPlace(x.obj)}: ${Es.ansText(x)}`, goal: x.k === 'order' ? x.ans[G.tap.length] : x.obj, x };
  },
  ansText(x) { return x.k === 'spell' ? `${x.ans.join(' ')} (${x.word})` : [].concat(x.ans).join(', '); },

  /* ----- 방 ----- */
  room(after) {
    const G = Es.G, L = ES.LEVELS[G.C.level];
    G.at = '';
    const b = Play.frame(`${G.day ? '오늘의 방' : esRoom(G.C).label} · ${L.label}`, `<div class="es">
      <div class="es-top"><span class="es-prog" role="img"></span><span class="sp"></span><button class="btn sm" id="esHint" type="button">${ic('circle-help')}<span class="one">힌트</span></button></div>
      <div class="es-room"><div class="es-pic"></div><p class="es-cap one" role="status" hidden></p></div>
      <div class="es-say"><div class="pv"></div><div class="es-r"><div class="seg es-tabs" role="group" aria-label="단서 고르기" hidden></div><b class="one es-t"></b><p class="es-d"></p>
        <div class="es-acts"><button class="btn" id="esAgain" type="button" aria-label="다시 보기">${ic('rotate-ccw')}</button>${Es.slowHTML()}<button class="btn" id="esBig" type="button" aria-label="크게 보기">${ic('maximize')}</button></div></div></div>
      <div class="es-bag" role="group" aria-label="가방"></div>
    </div>`);
    $('#esHint', b).onclick = () => Es.hint(true);
    $('#esBig', b).onclick = () => Es.hint(false);
    $('#esAgain', b).onclick = () => { if (Play.player) Play.player.again(); };
    Es.slowBind(b);
    /* 둘러보는 방에서는 물건 앞으로 다가간 뒤에 눌립니다. 차례대로 누를 때는 바로 눌립니다. */
    const hit = e => {
      const x = e.target.closest('.es-o'), w = x && x.dataset.o; if (!x) return;
      const s = G.sel && G.sel.c !== undefined ? G.C.stages[G.sel.c] : null;
      if (!Es.r3 || (s && s.k === 'order' && !G.done.has(s.i) && w !== '문')) { Es.touch(w); return; }
      R3.step(w, () => { if (Es.G === G && !G.at) Es.touch(w); });
    };
    $('.es-pic', b).addEventListener('click', hit);
    $('.es-pic', b).addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.es-o')) { e.preventDefault(); hit(e); } });
    $('.es-tabs', b).onclick = e => { const x = e.target.closest('button'); if (x) { G.sel = { c: +x.dataset.i }; G.tap = []; Es.paint(); Es.sign(); } };
    $('.es-bag', b).onclick = e => {
      const x = e.target.closest('button'); if (!x) return;
      if (x.dataset.k) { const k = G.C.stages.find(y => y.k === 'key'); G.sel = { c: k.i }; } else G.sel = x.dataset.p ? { p: 1 } : { l: +x.dataset.l };
      G.tap = []; Es.paint(); Es.sign();
    };
    Es.paint();
    if (Es.r3) R3.onFail = () => { if (Es.G === G && !G.at && $('.es-pic', b)) Es.paint(); };
    if (!G.came) { G.came = 1; Es.come(); }
    if (after) after(); else Es.sign();
  },
  /* 방 그림, 자물쇠 수, 단서 글, 가방을 지금 상태로 그립니다(아바타 칸은 그대로 둡니다). */
  paint() {
    const G = Es.G, C = G.C, b = $('#pBody'), q = Es.now(), op = Es.open(), n = C.stages.length + 1, dn = G.done.size + (G.out ? 1 : 0);
    const lock = {}, open = {};
    C.stages.forEach(x => { if (esIs(x.k)) { if (G.done.has(x.i)) open[x.obj] = 1; else if (x.k !== 'key') lock[x.obj] = 1; } });
    if (G.out) open['문'] = 1;
    Es.r3 = R3.use(C.room.room);
    if (Es.r3) { R3.mount($('.es-pic', b)); R3.set(Object.assign({ dark: G.dark, lock: Object.assign({ 문: 1 }, lock), open }, C.room)).then(Es.develop); Es.cams(); }
    else $('.es-pic', b).innerHTML = roomSVG(Object.assign({ dark: G.dark, lock, open }, C.room));
    const pr = $('.es-prog', b); pr.setAttribute('aria-label', `자물쇠 ${n}개 가운데 ${dn}개 열었어요`);
    pr.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < dn ? 'on' : ''}">${ic(i < dn ? 'check' : 'lock')}</i>`).join('');
    const tabs = $('.es-tabs', b); tabs.hidden = op.length < 2;
    tabs.innerHTML = op.map((x, i) => { const on = G.sel.c === x.i; return `<button type="button" data-i="${x.i}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="단서 ${i + 1}">${i + 1}</button>`; }).join('');
    $('.es-t', b).textContent = q.t; $('.es-d', b).textContent = q.d;
    /* 가방: 편지, 차례 편지, 열쇠 */
    const got = Es.letters().map(i => { const y = C.letters[i], on = G.sel.l === i; return `<button type="button" data-l="${i}" class="${on ? 'sel' : ''}" aria-pressed="${on}" aria-label="${y.ink} 편지">${esEnvelope(y.ink)}</button>`; });
    if (Es.plan()) got.push(`<button type="button" data-p="1" class="${G.sel.p ? 'sel' : ''}" aria-pressed="${!!G.sel.p}" aria-label="차례 편지">${esEnvelope('')}</button>`);
    if (Es.hasKey()) got.push(`<button type="button" data-k="1" class="${q.x && q.x.k === 'key' ? 'sel' : ''}" aria-label="열쇠">${ES_KEY}</button>`);
    $('.es-bag', b).innerHTML = got.length ? got.join('') + '<i></i>'.repeat(Math.max(0, 6 - got.length)) : '<span class="dim one">찾은 편지와 열쇠가 여기 들어와요</span>' + '<i class="z"></i>';
    /* 차례대로 누르기: 누른 물건에 번호 */
    if (Es.r3) {
      $$('.r3-n', b).forEach(e => e.remove());
      G.tap.forEach((w, i) => { const h = $(`.es-o[data-o="${w}"]`, b); if (h) h.insertAdjacentHTML('beforeend', `<b class="r3-n num">${i + 1}</b>`); });
      return;
    }
    const svg = $('.es-svg', b);
    G.tap.forEach((w, i) => { const h = $(`.es-o[data-o="${w}"] .es-hit`, svg); if (!h) return; const x = +h.getAttribute('x') + h.getAttribute('width') / 2, y = +h.getAttribute('y') + h.getAttribute('height') / 2; svg.insertAdjacentHTML('beforeend', `<g pointer-events="none"><circle cx="${x}" cy="${y}" r="13" fill="#0d7a63" stroke="#fff" stroke-width="2.500"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff" stroke="none">${i + 1}</text></g>`); });
  },
  /* 처음 들어왔을 때: 고개를 조금 돌려, 둘러볼 수 있는 방이라는 것을 보여 줍니다. */
  come() {
    if (!Es.r3) return;
    if (!R3.still()) { R3.yaw = -.9; R3.pit = -.09; R3.size(); R3.look(0, -.09, 1900); }
    if (!esRec().turn) Es.cap('방을 옆으로 밀어서 둘러보세요', 5000);
    else if (!esRec().cam) Es.cap('카메라로 찍어 두면 자물쇠 앞에서도 볼 수 있어요', 6000);
  },
  sign() { const q = Es.now(); Es.show($('#pBody .es-say .pv'), q.s, q.who); },
  /* 방 아래쪽에 잠깐 보이는 말 */
  cap(t, ms) { const G = Es.G, c = $('#pBody .es-cap'); if (!c) return; clearTimeout(G.capT); c.textContent = t; c.hidden = false; G.capT = setTimeout(() => { c.hidden = true; }, ms || 2600); },
  shake(w) { const x = $(`#pBody .es-o[data-o="${w}"]`); if (x) { x.classList.remove('no'); void x.getBoundingClientRect(); x.classList.add('no'); } },
  touch(w) {
    const G = Es.G; if (!G || G.over || G.out) return;
    const C = G.C, op = Es.open(), sel = G.sel && G.sel.c !== undefined ? C.stages[G.sel.c] : null;
    if (w === '문') { Es.door(); return; }
    const own = C.stages.find(x => x.obj === w && esIs(x.k)), lampDone = C.stages.some(x => x.k === 'lamp' && G.done.has(x.i));
    /* 자물쇠가 달린 물건 */
    if (own && own.k !== 'key' && !G.done.has(own.i)) {
      if (op.includes(own)) { G.sel = { c: own.i }; Es.lock(own); } else { Es.shake(w); Es.cap(`${esPlace(w)}의 단서가 아직 없어요`); }
      return;
    }
    if (w === '등' && lampDone) { G.dark = !G.dark; Es.paint(); if (Es.r3 && G.dark) R3.sky(); Es.save(); Es.cap(G.dark ? '불을 껐어요' : '불을 켰어요'); return; }
    /* 차례대로 누르기. 받은 열쇠가 맞는 곳이나 끄라고 한 등을 누르면 그 단서를 먼저 풉니다. */
    const other = op.find(y => ['key', 'lamp'].includes(y.k) && y.obj === w);
    if (sel && sel.k === 'order' && !other) {
      if (G.tap.includes(w)) return;
      G.tap.push(w); Es.paint();
      if (G.tap.length < sel.ans.length) return;
      if (G.tap.join() === sel.ans.join()) { G.tap = []; Es.solved(sel); return; }
      const bad = sel.ans.filter((x, i) => x !== G.tap[i]); G.tap = [];
      setTimeout(() => { if (Es.G === G && !G.at && !G.over) Es.paint(); }, 500);
      Es.miss(bad); Es.cap('차례가 달라요. 수어를 다시 보세요.'); return;
    }
    const x = op.find(y => ['find', 'key', 'lamp'].includes(y.k) && y.obj === w);
    if (x) { Es.solved(x); return; }
    if (own && G.done.has(own.i)) { Es.cap('벌써 열었어요'); return; }
    if (sel && sel.k === 'key' && esRoom(C).box.includes(w)) { Es.shake(w); Es.miss([sel.obj]); Es.cap('열쇠가 맞지 않아요'); return; }
    if (sel && sel.k === 'find') { Es.shake(w); Es.miss([sel.obj]); Es.cap(`${esPlace(w) === w ? w : '그림'} ${esRoom(C).hide[w] || '근처'}에는 없어요`); return; }
    if (own) { Es.cap('작은 열쇠 구멍이 있어요. 열쇠가 필요해요.'); return; }
    Es.cap(esRoom(C).box.includes(w) && w !== '그림' ? '비어 있어요' : '지금은 볼 것이 없어요');
  },
  miss(ws) { const G = Es.G; buzz(false); playMarkBad(ws.filter(w => BY_W[w]), G.miss); Es.save(); },
  /* 자물쇠 하나를 풀었을 때(방 화면에서 부릅니다) */
  solved(x) {
    const G = Es.G, C = G.C;
    if (G.done.has(x.i)) return;
    G.done.add(x.i); buzz(true);
    const ok = x.s.concat(x.word && x.k !== 'spell' ? [x.word] : [], ...(x.parts || []).map(q => q.s)).filter(w => !G.seen.has(w) && !(BY_W[w] && G.miss.has(BY_W[w].id)));
    playMarkOk([...new Set(ok)]);
    if (x.k === 'lamp') G.dark = true;
    const nx = C.stages.filter(y => y.from === x.i);
    /* 새 단서가 있으면 그것부터, 없으면 새로 얻은 편지를 보여 줍니다. */
    G.sel = nx.length ? { c: nx[0].i } : Es.open().length ? { c: Es.open()[0].i } : x.letter !== undefined ? { l: x.letter } : x.plan ? { p: 1 } : null;
    G.tap = [];
    Es.save(); Es.paint(); Es.sign();
    if (Es.r3 && x.k === 'lamp') R3.sky();
    const it = [x.letter !== undefined ? `${C.letters[x.letter].ink} 편지` : '', x.plan ? '차례 편지' : '', nx.some(y => y.k === 'key') ? '열쇠' : '', nx.some(y => y.k !== 'key') ? '새 단서' : ''].filter(Boolean);
    const head = x.k === 'find' ? '찾았어요' : x.k === 'order' ? '차례가 맞았어요' : `${jo(esPlace(x.obj), '이')} ${x.obj === '컴퓨터' ? '켜졌어요' : '열렸어요'}`;
    Es.cap(x.k === 'lamp' ? '벽에 별이 보여요. 등불을 누르면 다시 켜져요.' : `${head}. ${it.join(', ')}`, x.k === 'lamp' ? 5000 : 3600);
    const sl = [x.letter !== undefined ? `[data-l="${x.letter}"]` : '', x.plan ? '[data-p]' : '', nx.some(y => y.k === 'key') ? '[data-k]' : ''].filter(Boolean);
    sl.forEach((s, i) => Es.fly(x.k === 'order' ? x.ans[x.ans.length - 1] : x.obj, $('#pBody .es-bag ' + s), i));
  },
  /* 얻은 것이 물건에서 가방으로 날아갑니다. */
  fly(w, to, i) {
    const from = $(`#pBody .es-o[data-o="${w}"] .es-hit`);
    if (!from || !to || !to.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = from.getBoundingClientRect(), z = to.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'es-fly'; d.innerHTML = $('img', to).outerHTML; d.style.left = z.left + 'px'; d.style.top = z.top + 'px'; d.style.width = z.width + 'px'; d.style.height = z.height + 'px';
    $('#layer').appendChild(d); $('img', to).style.opacity = '0';
    const dx = a.left + a.width / 2 - z.left - z.width / 2, dy = a.top + a.height / 2 - z.top - z.height / 2;
    const end = () => { d.remove(); const s = $('img', to); if (s) s.style.opacity = ''; };
    const an = d.animate([{ transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: 0 }, { transform: `translate(${dx}px,${dy - 26}px) scale(1.5)`, opacity: 1, offset: .35 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], { duration: 900, delay: i * 180, easing: 'ease-in-out', fill: 'backwards' });
    an.onfinish = end; setTimeout(end, 1400 + i * 180);
  },

  /* ----- 사진 -----
     방에서 카메라로 다섯 장까지 찍어 두고, 방과 자물쇠 화면에서 꺼내 봅니다. */
  albHTML(n) { return `<img src="img/o-photo.webp" alt="" width="96" height="96" draggable="false">${n ? `<i class="num">${n}</i>` : ''}`; },
  cams() {
    const G = Es.G, a = $('.r3-alb', R3.el), n = G.shots.length;
    $('.r3-cams', R3.el).hidden = !!G.out;
    a.hidden = !n; a.innerHTML = Es.albHTML(n); a.setAttribute('aria-label', `찍은 사진 ${n}장 보기`);
    a.onclick = () => Es.album();
    $('.r3-cam', R3.el).onclick = () => Es.snap();
  },
  snap() {
    const G = Es.G; if (!G || G.out || G.over) return;
    if (G.shots.length >= ES_SHOTS) { Es.album('사진은 다섯 장까지예요. 지우면 새로 찍을 수 있어요.'); return; }
    const x = R3.snap(); if (!x) return;
    G.shots.push(x); esRec().cam = 1; Es.save(); Es.cams();
    Es.cap(`사진을 찍었어요. ${G.shots.length}/${ES_SHOTS}`);
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    /* 찰칵: 화면이 잠깐 밝아지고 사진이 사진첩으로 들어갑니다. */
    const a = $('.r3-alb', R3.el);
    if (!a.animate || R3.still() || !x.u) return;
    const f = document.createElement('i'), im = new Image(); f.className = 'r3-flash'; im.className = 'r3-shot'; im.src = x.u; im.alt = '';
    R3.el.append(im, f);
    const r = R3.el.getBoundingClientRect(), z = a.getBoundingClientRect(), k = z.width / r.width;
    f.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
    im.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.86)', opacity: 1, offset: .35 }, { transform: `translate(${z.left - r.left}px,${z.top - r.top}px) scale(${k})`, opacity: .3 }], { duration: 640, easing: 'ease-in-out', fill: 'forwards' });
    setTimeout(() => { f.remove(); im.remove(); }, 660);
  },
  /* 이어 할 때 사진을 다시 뽑습니다. */
  async develop() {
    const G = Es.G; if (!G || G.dev || !R3.ready || !G.shots.some(x => !x.u)) return;
    G.dev = 1;
    for (const x of G.shots.slice()) { if (Es.G !== G || !R3.ready) break; if (!x.u) try { x.u = await R3.develop(x.v); } catch (e) {} }
    G.dev = 0; if (Es.G === G && Es.albumPaint) Es.albumPaint();
  },
  album(msg) {
    const G = Es.G; let at = G.shots.length - 1;
    Sheet.open('찍은 사진', `<div class="es-alb"><div class="es-ph"></div><div class="es-als"></div><div class="es-alf"><p class="dim" role="status"></p><button class="btn sm" type="button">${ic('trash-2')}<span class="one">지우기</span></button></div></div>`, box => {
      const ph = $('.es-ph', box), row = $('.es-als', box), p = $('.es-alf p', box), del = $('.es-alf .btn', box);
      const paint = () => {
        const x = G.shots[at]; ph.classList.remove('big');
        ph.innerHTML = x && x.u ? `<img src="${x.u}" alt="${at + 1}번째 사진" draggable="false">` : `<span class="dim">${x ? '사진을 준비하고 있어요' : Es.r3 ? '방에서 카메라를 누르면 사진을 다섯 장까지 찍어 둘 수 있어요' : '이 기기에서는 사진을 찍을 수 없어요'}</span>`;
        row.innerHTML = Array.from({ length: ES_SHOTS }, (_, i) => { const y = G.shots[i]; return y ? `<button type="button" data-i="${i}" class="${i === at ? 'on' : ''}" aria-pressed="${i === at}" aria-label="${i + 1}번째 사진">${y.u ? `<img src="${y.u}" alt="" draggable="false">` : ''}</button>` : '<i></i>'; }).join('');
        del.hidden = !x; p.textContent = msg || (x ? '사진을 누르면 더 크게 보여요' : '');
      };
      ph.onclick = e => {
        const im = $('img', ph); if (!im) return;
        const r = im.getBoundingClientRect(), on = ph.classList.toggle('big');
        if (on) im.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
      };
      row.onclick = e => { const y = e.target.closest('button'); if (y) { at = +y.dataset.i; msg = ''; paint(); } };
      del.onclick = () => { G.shots.splice(at, 1); at = Math.min(at, G.shots.length - 1); msg = ''; Es.save(); paint(); Es.camSync(); };
      Es.albumPaint = paint; paint();
    }, { onClose: () => { Es.albumPaint = null; } });
  },
  /* 사진 수가 바뀌면 방과 자물쇠의 단추를 맞춥니다. */
  camSync() {
    const n = Es.G.shots.length, x = $('#pBody .es-top .es-pb');
    if (Es.r3) Es.cams();
    if (x) x.innerHTML = Es.albHTML(n);
  },

  /* ----- 힌트와 크게 보기 -----
     q 를 주면 자물쇠 화면의 물음입니다. meaning 은 뜻 칸을 처음부터 펼칠지 */
  hint(meaning, q0) {
    const G = Es.G, q = q0 || Es.now(), its = q.s.filter(w => BY_W[w]), open = new Set(its.map((w, i) => i).filter(i => G.seen.has(its[i])));
    if (!open.size && !meaning) open.clear();
    let pl = null, cur = -1;
    Sheet.open(q.t, `<div class="pv"></div>
      <div class="mx-hws n${its.length}" id="esHws"${meaning ? '' : ' hidden'}>${its.map((w, i) => `<button class="mx-hw" type="button" data-i="${i}"><small class="num">${i + 1}번째</small><b class="one"></b></button>`).join('')}</div>
      <p class="dim pg-note" id="esHn"${meaning ? '' : ' hidden'}>누르면 그 수어와 뜻이 나와요. 본 낱말은 복습에 넣어요.</p>
      <button class="btn wide" type="button" id="esMean"${meaning ? ' hidden' : ''}>${ic('circle-help')}<span class="one">낱말 뜻 보기</span></button>
      <button class="btn wide" type="button" id="esSpot">${ic('eye')}<span class="one">답 보기 · 별 1개 줄어요</span></button><p class="es-ans" id="esAns" hidden></p>`, box => {
      pl = makePlayer($('.pv', box), { avatar: true, quiz: true, first: true, person: Avatar.cast(q.who) });
      const all = () => { cur = -1; paint(); pl.play(its.map(w => BY_W[w]), { seq: true }); };
      const paint = () => $$('.mx-hw', box).forEach((x, i) => { x.classList.toggle('seen', open.has(i)); x.classList.toggle('on', i === cur); $('b', x).textContent = open.has(i) ? its[i] : '뜻 보기'; });
      all();
      $('#esMean', box).onclick = e => { e.currentTarget.hidden = true; $('#esHws', box).hidden = $('#esHn', box).hidden = false; };
      $('#esHws', box).onclick = e => {
        const x = e.target.closest('.mx-hw'); if (!x) return;
        const i = +x.dataset.i, w = its[i];
        if (!G.seen.has(w)) { G.seen.add(w); playMarkBad([w], G.miss); Es.save(); }
        open.add(i); cur = i; paint(); pl.play([BY_W[w]]);
      };
      $('.pl-again', box).addEventListener('click', e => { if (cur >= 0) { e.stopImmediatePropagation(); all(); } }, true);
      $('#esSpot', box).onclick = async () => {
        const v = await ask('<h2 class="one">답을 볼까요?</h2><p class="dim">별이 하나 줄어요. 별은 적어도 하나는 받아요.</p>', [{ label: '아니요', val: 0 }, { label: '답 보기', val: 1, cls: 'pri' }]);
        if (!v || Es.G !== G || !box.isConnected) return;
        G.spot++; playMarkBad(q.s, G.miss); q.s.forEach(w => G.seen.add(w)); Es.save();
        $('#esSpot', box).hidden = true; const a = $('#esAns', box); a.hidden = false; a.innerHTML = `<b>답</b> ${esc(q.a)}`;
        its.forEach((w, i) => open.add(i)); paint(); G.glow = q.goal || '';
      };
    }, { onClose: () => {
      if (pl) pl.destroy();
      if (Es.G !== G) return;
      if (q0) { if (q0.back) q0.back(); return; }
      if (!$('#pBody .es-say')) return;
      Es.sign();
      if (G.glow) { const x = $(`#pBody .es-o[data-o="${G.glow}"]`); if (x) x.classList.add('glow'); if (Es.r3) R3.face(G.glow); G.glow = ''; }
    } });
  },

  /* ----- 자물쇠 화면의 틀 ----- */
  /* o: { t 이름, d 할 일, body, foot, again 처음부터 다시 보기 } */
  sheet(o) {
    const b = Play.frame(o.title, `<div class="es ek ${o.cls || ''}"><div class="es-top"><b class="one es-lk">${esc(o.t)}</b><span class="sp"></span>${o.again ? `<button class="btn sm es-ib es-re" type="button" aria-label="처음부터 다시 보기">${ic('rotate-ccw')}</button>${Es.slowHTML()}` : ''}${Es.r3 ? `<button class="btn sm es-ib es-pb" type="button" aria-label="찍은 사진 보기">${Es.albHTML(Es.G.shots.length)}</button>` : ''}<button class="btn sm" id="esHint" type="button">${ic('circle-help')}<span class="one">힌트</span></button></div><p class="ek-h">${esc(o.d)}</p>${o.body}</div>`, { btns: o.btns });
    const ab = $('.es-pb', b); if (ab) ab.onclick = () => Es.album();
    if (o.again) { $('.es-re', b).onclick = () => o.again(); Es.slowBind(b); }
    return b;
  },
  back() { return { label: '방 보기', on: () => Es.room() }; },
  win(x, msg) {
    const go = () => Es.room(() => Es.solved(x));
    $$('#pBody .ek button').forEach(b => { b.disabled = true; });
    buzz(true);
    Play.foot({ state: 'ok', msg: `<b>열렸어요</b><span>${esc(msg)}</span>`, btns: [{ label: '방으로', cls: 'pri', on: go }] });
  },
  /* 틀렸을 때 아래에 잠깐 알려 줍니다. */
  no(words, msg, btns) { Es.miss(words); const k = $('#pBody .ek-in'); if (k) { k.classList.remove('no'); void k.offsetWidth; k.classList.add('no'); } Play.foot({ state: 'bad', msg: `<b>${esc(msg)}</b>`, btns }); },
  lock(x) {
    const G = Es.G; G.at = x.obj;
    if (x.k === 'twin') { Es.twin(x, x.word, x.alt); return; }
    if (x.k === 'hand') { Es.hand(x); return; }
    if (x.k === 'num' || x.parts) { Es.code(x); return; }
    Es.pick(x);
  },
  /* 번호판: 번호 자물쇠와 문이 같이 씁니다.
     tabs: [{ s, ko, t, ink, off }] 물음, dials: [{ ink, tab }] 번호판
     열면 받은 물음을 처음부터 끝까지 이어서 보여 주고, 지금 나오는 물음의 단추에 표시가 옮겨 갑니다. 단추를 누르면 그 물음만 다시 나옵니다. */
  panel(o) {
    const G = Es.G, val = G.dial[o.id] = G.dial[o.id] || o.dials.map(() => 0); let tab = Math.max(0, o.tabs.findIndex(t => !t.off));
    const dot = ink => ink ? `<i class="es-ink" style="background:${ES.COLORS[ink]}"></i>` : '';
    const btns = () => [Es.back(), { label: '열기', cls: 'pri', off: val.some(v => !v), on: () => check() }];
    const b = Es.sheet({ title: o.title, t: o.t, d: o.d, cls: 'code', again: () => all(), btns: btns(), body: `
      ${o.tabs.length > 1 ? `<div class="ek-t n${o.tabs.length}" role="group" aria-label="물음">${o.tabs.map((t, i) => `<button type="button" data-i="${i}"${t.off ? ' disabled' : ''}>${dot(t.ink)}<span class="one">${esc(t.t)}</span></button>`).join('')}</div>` : ''}
      <div class="ek-st"><div class="pv"></div></div>
      <div class="ek-in ek-lock n${o.dials.length}"><i class="ek-hook" aria-hidden="true"></i><div class="ek-ds">${o.dials.map((d, i) => `<div class="ek-d" data-i="${i}">${d.ink ? `<span class="ek-dn one">${dot(d.ink)}${d.ink}</span>` : ''}<button type="button" data-v="1" aria-label="${i + 1}번째 번호 올리기">${ic('chevron-left')}</button><b class="num" aria-live="polite"></b><button type="button" data-v="-1" aria-label="${i + 1}번째 번호 내리기">${ic('chevron-left')}</button></div>`).join('')}</div></div>` });
    const paint = () => {
      $$('.ek-t button', b).forEach((x, i) => { x.classList.toggle('on', i === tab); x.setAttribute('aria-pressed', String(i === tab)); });
      $$('.ek-d', b).forEach((x, i) => { $('b', x).textContent = val[i] || '–'; x.classList.toggle('z', !val[i]); x.classList.toggle('on', o.tabs.length > 1 && o.dials[i].tab === tab); });
    };
    const sign = () => Es.show($('.pv', b), o.tabs[tab].s, o.who);
    const all = () => {
      /* 낱말마다 몇째 물음의 것인지 */
      const at = [], ws = []; o.tabs.forEach((t, i) => { if (!t.off) t.s.forEach(w => { if (BY_W[w]) { ws.push(w); at.push(i); } }); });
      Es.show($('.pv', b), ws, o.who, k => { if (b.isConnected && at[k] !== tab) { tab = at[k]; paint(); } });
    };
    const check = () => {
      const ok = o.ans.map((v, i) => v === val[i]), n = ok.filter(Boolean).length;
      if (n === ok.length) { o.win(); return; }
      const ws = [...new Set([].concat(...ok.map((v, i) => v ? [] : o.words(i))))];
      Es.no(ws, n && ok.length > 1 ? `${ok.length}자리 가운데 ${n}자리가 맞았어요` : '번호가 달라요', btns());
    };
    const tb = $('.ek-t', b); if (tb) tb.onclick = e => { const x = e.target.closest('button'); if (x && !x.disabled) { tab = +x.dataset.i; paint(); sign(); } };
    $('.ek-ds', b).onclick = e => {
      const x = e.target.closest('button'), d = e.target.closest('.ek-d'); if (!d) return;
      const i = +d.dataset.i, v = x ? +x.dataset.v : 0;
      if (v) val[i] = val[i] ? (val[i] - 1 + v + 9) % 9 + 1 : v > 0 ? 1 : 9;
      paint(); Play.foot({ btns: btns() });
    };
    $('#esHint', b).onclick = () => { const t = o.tabs[tab]; Es.hint(true, { s: t.s, who: o.who || '조수', t: t.name || t.t, a: t.a, back: sign }); };
    paint(); all();
  },
  code(x) {
    const nm = ES.LOCKS[x.k], place = esPlace(x.obj);
    const tabs = x.parts ? x.parts.map((q, i) => ({ s: q.s, t: `물음 ${i + 1}`, a: esTell(q) })) : [{ s: x.s, t: '조수의 단서', a: x.ans.join(', ') }];
    Es.panel({ id: 'k' + x.i, title: place, t: nm[0], d: nm[1], tabs, dials: x.ans.map((_, i) => ({ tab: x.parts ? i : 0 })), ans: x.ans,
      words: i => x.parts ? x.parts[i].s : [String(x.ans[i])],
      win: () => Es.win(x, x.parts ? x.parts.map(esTell).join(', ') : `번호는 ${x.ans.join(', ')}`) });
  },
  door() {
    const G = Es.G, C = G.C, got = new Set(Es.letters()), plan = C.door.plan, ds = C.door.dials;
    if (!got.size) { Es.shake('문'); Es.cap('문이 잠겨 있어요. 편지를 찾아 번호를 알아내요.'); return; }
    G.at = '문';
    /* 어려움이 아니면 번호판마다 편지 색이 적혀 있습니다. */
    const list = plan ? C.letters.map((_, i) => i) : ds;
    const tabs = list.map(i => { const q = C.letters[i]; return { s: q.s, t: q.ink, name: `${q.ink} 편지`, ink: q.ink, off: !got.has(i), a: esTell(q) }; });
    /* 차례 편지를 먼저 보여 줍니다. */
    if (plan) tabs.unshift({ s: plan.s, t: '차례', name: '차례 편지', off: !Es.plan(), a: plan.ko });
    const left = list.length - got.size + (plan && !Es.plan() ? 1 : 0);
    Es.panel({ id: 'door', title: '나가는 문', t: '문 자물쇠', who: esRoom(C).who, d: left ? `아직 못 찾은 편지가 ${left}장 있어요.` : plan ? '차례 편지의 색 차례대로 번호를 맞춰 주세요.' : '편지의 수어를 읽고 번호를 맞춰 주세요.',
      tabs, dials: ds.map((i, k) => plan ? { ink: '' } : { ink: C.letters[i].ink, tab: k }), ans: C.door.ans,
      words: k => C.letters[ds[k]].s.concat(plan ? [C.letters[ds[k]].ink] : []), win: Es.out });
  },
  /* 단추를 차례로 누르는 자물쇠: 색, 글자, 요일, 수수께끼 */
  pick(x) {
    const nm = ES.LOCKS[x.k], many = Array.isArray(x.ans), opts = x.k === 'day' ? ES.DAYS : x.opts; let got = [];
    const face = w => x.k === 'color' ? `<i class="es-ink" style="background:${ES.COLORS[w]}"></i><span class="one">${w}</span>` : `<span class="one">${esc(w)}</span>`;
    const btns = () => many ? [Es.back(), { label: '지우기', off: !got.length, on: () => { got.pop(); paint(); } }] : [Es.back()];
    const b = Es.sheet({ title: esPlace(x.obj), t: nm[0], d: nm[1], cls: 'pick ' + x.k, again: () => sign(), btns: btns(), body: `<div class="ek-st"><div class="pv"></div></div>
      <div class="ek-in">${many ? '<div class="ek-s" aria-live="polite"></div>' : ''}<div class="ek-o">${opts.map(w => `<button type="button" data-w="${esc(w)}">${face(w)}</button>`).join('')}</div></div>` });
    const paint = () => { if (many) $('.ek-s', b).innerHTML = x.ans.map((_, i) => `<span class="${got[i] ? 'on' : ''}">${got[i] ? face(got[i]) : ''}</span>`).join(''); Play.foot({ btns: btns() }); };
    const sign = () => Es.show($('.pv', b), x.s);
    $('.ek-o', b).onclick = e => {
      const y = e.target.closest('button'); if (!y || y.disabled) return;
      const w = y.dataset.w;
      if (!many) { if (w === x.ans) { y.classList.add('ok'); Es.win(x, `${x.ko.replace(/^[^:]*: /, '')} ${x.k === 'day' && x.ko === x.ans ? '' : jo(x.ans, '이에요')}`.trim()); } else { y.classList.add('bad'); y.disabled = true; Es.no(x.s.filter(v => v !== x.obj), `${jo(w, '은')} 아니에요`, btns()); } return; }
      if (got.length >= x.ans.length) return;
      got.push(w); paint();
      if (got.length < x.ans.length) return;
      if (got.join() === x.ans.join()) { Es.win(x, x.k === 'spell' ? `${x.ans.join(' ')}, ${x.word}` : x.ans.join(', ')); return; }
      const bad = x.ans.filter((v, i) => v !== got[i]); got = [];
      Es.no(bad, x.k === 'spell' ? '글자가 달라요' : '색 차례가 달라요', btns());
      setTimeout(() => { if (b.isConnected && !got.length) $$('.ek-s span', b).forEach(s => { s.className = ''; s.innerHTML = ''; }); }, 500);
    };
    $('#esHint', b).onclick = () => Es.hint(true, { s: x.s, who: '조수', t: nm[0], a: Es.ansText(x), back: sign });
    paint(); sign();
  },
  /* 두 수어 가운데 고르기: 닮은 수어, 그리고 손 자물쇠를 눌러서 풀 때 */
  twin(x, word, other, far) {
    const side = Math.random() < .5 ? 0 : 1, words = side ? [other, word] : [word, other];
    const b = Es.sheet({ title: esPlace(x.obj), t: ES.LOCKS[x.k][0], d: far ? `어느 쪽이 ‘${word}’ 수어일까요?` : `둘이 닮았어요. ‘${word}’ 수어는 몇 번일까요?`, cls: 'twin', body: `${Nr.barHTML()}<div class="ek-in">${Nr.duoHTML(2)}</div>`,
      btns: [Es.back(), { label: '1번', cls: 'pri', on: () => go(0) }, { label: '2번', cls: 'pri', on: () => go(1) }] });
    const go = k => {
      if (k === side) { $$('.nr-c', b).forEach((c, i) => Nr.tag(c, words[i], i === side ? 'ok' : '')); Es.win(x, `${side + 1}번이 ‘${word}’ 수어예요`); return; }
      /* 틀리면 다른 짝으로 바꿔서, 남은 하나를 찍어서는 열리지 않게 합니다. */
      $$('.nr-c', b).forEach((c, i) => Nr.tag(c, words[i], i === side ? 'ok' : 'bad'));
      const again = () => { if (far) { const l = x.far.filter(w => w !== other); Es.twin(x, word, l[0] || other, true); } else { const l = ES.TWIN.filter(t => t[0] !== word), t = pick(l); Es.twin(x, t[0], t[1]); } };
      Es.no([word], `${k + 1}번은 ‘${other}’ 수어예요`, [Es.back(), { label: '다시 풀기', cls: 'pri', on: again }]);
    };
    const p = NR.PAIRS.find(q => q.includes(word) && q.includes(other)), tip = p ? `${word}: ${p[4 + p.indexOf(word)]}` : '';
    $('#esHint', b).onclick = () => { Play.dropPlayer(); Es.hint(true, { s: [word], who: '조수', t: `‘${word}’ 수어`, a: `${side + 1}번이에요. ${tip}`, back: () => Nr.players(b, words) }); };
    Nr.players(b, words);
  },
  /* 손으로 여는 자물쇠: 카메라 앞에서 그 수어를 하면 열립니다. */
  hand(x) {
    const easy = Es.G.C.level === 'easy';
    const tap = () => Es.twin(x, x.word, pick(x.far), true);
    const b = Es.sheet({ title: esPlace(x.obj), t: ES.LOCKS.hand[0], d: easy ? '조수를 따라 이 수어를 하면 열려요.' : '카메라 앞에서 이 수어를 하면 열려요.', cls: 'hand', body: `<p class="ek-w">${esc(x.word)}</p><div class="ek-st"${easy ? '' : ' hidden'}><div class="pv"></div></div><div class="ek-cam" hidden></div>${easy ? '' : `<p class="dim pg-note ek-n">수어가 생각나지 않으면 힌트를 눌러 보세요. 카메라 화면은 이 기기 안에서만 써요.</p>`}`,
      btns: [Es.back(), { label: '눌러 풀기', on: tap }, { label: '카메라', cls: 'pri', ic: 'camera', on: () => cam() }] });
    const sign = () => { if (easy && $('.ek-cam', b).hidden) Es.show($('.pv', b), [x.word], '조수', null, false); };
    $('#esHint', b).onclick = () => { Play.dropPlayer(); const on = !$('.ek-cam', b).hidden; if (on) Play.dropPane(); Es.hint(true, { s: [x.word], who: '조수', t: `‘${x.word}’ 수어`, a: '‘눌러 풀기’를 누르면 둘 가운데 골라서 열 수 있어요.', back: () => { if (on) cam(); else sign(); } }); };
    sign();
    const cam = () => {
      Play.dropPlayer(); Play.dropPane();
      const h = $('.ek-cam', b); h.hidden = false; $('.ek-st', b).hidden = true; const n = $('.ek-n', b); if (n) n.hidden = true;
      Play.foot({ btns: [Es.back(), { label: '눌러 풀기', on: tap }] });
      let fails = 0; const ids = [x.word].concat(x.far).map(w => BY_W[w].id);
      const pane = Play.pane = handPane(h, {
        judge: (act, end) => {
          const r = hdWord(act, ids);
          if (r.i === 0) { pane.say(x.word, 'ok'); setTimeout(() => { if (Play.pane === pane) { Play.dropPane(); Es.win(x, `‘${x.word}’ 수어를 알아봤어요`); } }, 700); return true; }
          if (!end) return false;
          buzz(false); fails++;
          if (fails < 2) { pane.say('한 번 더 해 보세요', 'warn'); return false; }
          toast('잘 안 보여서, 눌러서 풀게요'); setTimeout(() => { if (Play.pane === pane) tap(); }, 60);
          return true;
        },
        onFail: why => { Play.pane = null; toast(why, 'err'); tap(); }
      });
    };
  },

  /* ----- 탈출 ----- */
  out() {
    const G = Es.G; G.out = true; G.dark = false; G.sel = { d: 1 };
    delete esRec().save;
    const R = esRec(), stars = Math.max(1, 3 - G.spot);
    R.n++; R.stars += stars; Rk.add(stars * RK.STAR); R.rooms = R.rooms || {}; R.rooms[G.C.room.room] = (R.rooms[G.C.room.room] || 0) + 1; if (G.day) R.day = G.day; saveP(); studiedToday(); buzz(true);
    playMarkOk([...new Set([].concat(...Es.letters().map(i => G.C.letters[i].s)))].filter(w => !G.seen.has(w) && !(BY_W[w] && G.miss.has(BY_W[w].id))));
    Es.room(() => { if (Es.r3) R3.step('문'); Es.cap('문이 열렸어요', 4000); Es.sign(); });
    Play.auto = setTimeout(() => { if (Es.G === G) Es.end(stars); }, 1900);
  },
  end(stars) {
    const G = Es.G, C = G.C, R = esRec(); G.over = true;
    const miss = [...G.miss].map(id => BY_ID[id]).filter(Boolean).map(it => it.w);
    const all = [...new Set([].concat(...C.stages.map(x => x.s.concat(x.word && x.k !== 'spell' ? [x.word] : [], ...(x.parts || []).map(q => q.s))), ...C.letters.map(q => q.s)))].filter(w => BY_W[w] && BY_W[w].g === 'word' && !miss.includes(w));
    const b = Play.frame('방 탈출', `<div class="pg-wrap es-end">
      <div class="fin pg-fin"><div class="fin-ic">${ic('circle-check')}</div>
      <h2 class="one">${esRoom(C).label}에서 나왔어요</h2>
      <div class="pg-stars" aria-label="별 ${stars}개">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}">${ic('star')}</i>`).join('')}</div>
      <p class="dim one">${ES.LEVELS[C.level].label} · 자물쇠 ${C.stages.length + 1}개 · 별 ${R.stars}개</p></div>
      ${miss.length ? `<h3 class="sec-h one">복습에 넣은 낱말 ${miss.length}개</h3>${playChips(miss.slice(0, 8))}` : '<p class="dim pg-note es-clean">모르는 낱말 없이 모두 읽었어요.</p>'}
      ${all.length || miss.length > 8 ? `<button class="btn wide" id="esAll" type="button">${ic('book-open')}<span class="one">이번 방의 수어 모두 보기</span></button>` : ''}
    </div>`, { btns: [{ label: '처음으로', on: Es.menu }, { label: '한 판 더', cls: 'pri', on: () => Es.start(C.level, undefined, C.room.room) }] });
    playChipClick(b);
    const al = $('#esAll', b); if (al) al.onclick = () => Sheet.open('이번 방의 수어', `<p class="dim pg-note">눌러서 영상을 볼 수 있어요.</p>${playChips(miss.concat(all))}`, playChipClick);
  }
};
