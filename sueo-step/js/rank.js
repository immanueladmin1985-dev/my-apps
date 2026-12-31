'use strict';
/* 이번 주 랭킹: 레슨과 놀이로 모은 "걸음"을 한 주 동안 겨룹니다(월요일 0시, 한국 시간에 새로 시작).
   - 걸음은 누구나 이 기기에서 세고, 참여하기를 누른 사람만 서버로 보냅니다. 보내는 것은 고른 그림, 쓴 이름(10자까지), 요일별 걸음 수, 모임 코드, 넣은 사진뿐입니다.
   - 이름을 직접 쓰지 않으면 꾸밈말(RK_ADJ)과 그림 이름(RK_PIC)의 짝이 이름이 됩니다. RK_ADJ 의 차례는 서버에 번호로 남으니 바꾸지 말고 뒤에만 더합니다(더하면 규칙의 40도 고침).
   - 서버: rank/w<주>/<uid> 모두, rankg/<모임 코드>/w<주>/<uid> 모임, rankp/<uid> 사진(모두에게 보임), rankb/<uid> 마스터가 이름과 사진을 막은 사람.
     규칙은 firebase-rules.json, 익명 로그인은 js/crowd.js 의 token() 을 같이 씁니다. 하루 걸음 상한(RK.CAP)은 규칙에도 있습니다.
   - 규칙이 게시되기 전에는 랭킹 줄이 마스터에게만 보입니다(OPEN 자리를 로그인 없이 읽어 확인). 규칙이 바뀌어 다시 게시해야 하면 규칙과 여기의 OPEN 이름을 함께 새로 짓습니다. */
const RK = { T0: 313200000, W: 604800000, D: 86400000, CAP: 150, LESSON: 10, STAR: 5, TRIP: 10, FAST: 15, TOP: 100, NAME: 10, OPEN: 'rankopen2', KEY: 'sueo.rank' };
const RK_PIC = { cook: '요리사', doctor: '의사', farmer: '농부', hair: '미용사', nurse: '간호사', painter: '화가', photo: '사진사', reporter: '기자', singer: '가수', student: '학생', teacher: '선생님', neighbor: '이웃', dog: '강아지', cat: '고양이', rabbit: '토끼', bird: '파랑새', duck: '오리', pig: '돼지', rooster: '수탉', squirrel: '다람쥐' };
const RK_AN = ['dog', 'cat', 'rabbit', 'bird', 'duck', 'pig', 'rooster', 'squirrel'];
const RK_ADJ = ['꾸준한', '부지런한', '씩씩한', '느긋한', '반짝이는', '신나는', '다정한', '든든한', '발빠른', '웃는', '포근한', '산뜻한', '용감한', '행복한', '새벽의', '봄날의', '여름의', '가을의', '겨울의', '숲속의', '바닷가의', '별빛', '햇살', '노을', '상냥한', '똑똑한', '차분한', '즐거운', '당당한', '슬기로운', '싱그러운', '따뜻한', '기운찬', '재빠른', '야무진', '해맑은', '빛나는', '정다운', '늠름한', '활기찬'];

const Rk = {
  st: (() => { try { const v = JSON.parse(localStorage.getItem(RK.KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })(),
  tab: 'all', page: 0, view: '', gen: 0, data: {}, pics: {}, edit: null,
  save() { try { localStorage.setItem(RK.KEY, JSON.stringify(Rk.st)); } catch (e) { /* 저장 못 해도 계속 */ } },
  /* 한국 시간 월요일 0시부터 센 주 번호와 요일(월요일이 0) */
  now() { const t = Date.now() - RK.T0, w = Math.floor(t / RK.W); return { w, k: Math.floor((t - w * RK.W) / RK.D) }; },
  /* 주가 바뀌었으면 걸음을 0부터 다시 셉니다. */
  week() {
    const n = Rk.now(), s = Rk.st;
    if (s.w !== n.w || !Array.isArray(s.d) || s.d.length !== 7) { s.w = n.w; s.d = [0, 0, 0, 0, 0, 0, 0]; s.last = null; Rk.save(); }
    return n;
  },
  sum() { Rk.week(); return Rk.st.d.reduce((a, b) => a + b, 0); },
  on() { return !!Rk.st.on && Crowd.ready(); },
  /* 레슨이나 놀이를 마칠 때 걸음을 더합니다. */
  add(n) {
    n = Math.round(n) || 0; if (n <= 0) return 0;
    const { k } = Rk.week(), d = Rk.st.d, was = d[k] || 0; d[k] = Math.min(RK.CAP, was + n);
    const got = d[k] - was; Rk.save();
    if (Rk.on()) {
      if (got) toast(`+${got}걸음 · 이번 주 ${Rk.sum()}걸음`); else if (Rk.st.full !== dayStr()) { Rk.st.full = dayStr(); Rk.save(); toast(`오늘 모을 수 있는 ${RK.CAP}걸음을 다 모았어요`); }
      if (got) Rk.later();
    }
    return got;
  },

  /* ---------- 서버 ---------- */
  row() { const s = Rk.st, r = { w: s.w, a: s.a, p: s.p, s: Rk.sum(), d: Object.assign({}, s.d) }; if (s.f) r.f = s.f; if (s.nm) r.n = s.nm; return r; },
  /* 이름 다듬기: 줄바꿈이나 안 보이는 글자, 꺾쇠와 따옴표를 빼고 10자까지 */
  clean(v) { return typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\u3164<>&"'`/\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, RK.NAME).replace(/[\ud800-\udbff]$/, '').trim() : ''; },
  timer: 0,
  later(ms) { clearTimeout(Rk.timer); Rk.timer = setTimeout(() => Rk.sync().catch(e => console.info(e.message)), ms === undefined ? 2500 : ms); },
  /* 지금 걸음을 올립니다. 두 번 겹쳐 부르면 차례로 합니다. */
  sync() { Rk.job = (Rk.job || Promise.resolve()).catch(() => {}).then(() => (Rk.on() ? Rk.push() : 0)); return Rk.job; },
  async push() {
    await Crowd.token();
    const s = Rk.st, u = Crowd.st.uid, r = Rk.row(), w = 'w' + r.w, up = {}, put = [`rank/${w}/${u}`];
    if (s.g) put.push(`rankg/${s.g}/${w}/${u}`);
    put.forEach(p => { up[p] = r; });
    /* 지난 주의 내 줄과 나온 모임의 내 줄은 함께 지웁니다. */
    const old = (Array.isArray(s.put) ? s.put : []).filter(p => !put.includes(p));
    old.forEach(p => { up[p] = null; });
    if (s.f && s.fw !== r.w) up[`rankp/${u}/t`] = { '.sv': 'timestamp' };
    try { await Report.call('', 'PATCH', up); }
    catch (e) {
      /* 마스터가 막았으면 쓴 이름과 사진 없이 다시 올립니다. */
      if (!(s.f || s.nm) || (e.status !== 401 && e.status !== 403)) throw e;
      delete up[`rankp/${u}/t`]; put.forEach(p => { up[p] = Object.assign({}, r); delete up[p].f; delete up[p].n; });
      await Report.call('', 'PATCH', up); delete s.f; delete s.fw; delete s.nm; await Rk.keep(u, null);
    }
    s.put = put; if (s.f) s.fw = r.w; Rk.save();
    if (s.swept !== r.w) { s.swept = r.w; Rk.save(); Rk.sweep(r.w - 3).catch(() => {}); }
    if (curScreen === 'home') Rk.peek();
    return 1;
  },
  /* 석 주 지난 줄을 치웁니다. 그 뒤로 쉬고 있는 사람의 사진도 함께(규칙이 오래된 것만 지우게 해 줌). */
  async sweep(w) {
    const v = await Report.call(`rank/w${w}`, 'GET', undefined, '&orderBy=%22$key%22&limitToFirst=20'), ids = v && typeof v === 'object' ? Object.keys(v) : [];
    for (const id of ids) {
      if (v[id] && v[id].f) {
        let live = false; for (let k = 1; k <= 3 && !live; k++) live = !!(await Report.call(`rank/w${w + k}/${id}/w`));
        if (!live) await Report.call('rankp/' + id, 'DELETE').catch(() => {});
      }
      await Report.call(`rank/w${w}/${id}`, 'DELETE');
    }
    const g = Rk.st.g, o = g ? await Report.call(`rankg/${g}/w${w}`, 'GET', undefined, '&orderBy=%22$key%22&limitToFirst=20') : null;
    for (const id of o && typeof o === 'object' ? Object.keys(o) : []) await Report.call(`rankg/${g}/w${w}/${id}`, 'DELETE');
  },
  /* 순위 한 판 받기. 모르는 값이 든 줄은 버립니다. */
  async load(tab) {
    const { w } = Rk.week(), g = Rk.st.g, path = tab === 'grp' ? `rankg/${g}/w${w}` : `rank/w${w}`;
    await Crowd.token();
    const v = await Report.call(path, 'GET', undefined, `&orderBy=%22s%22&limitToLast=${RK.TOP}`), me = Crowd.st.uid;
    const L = Object.entries(v && typeof v === 'object' ? v : {}).map(([id, x]) => ({ id, s: x && +x.s, a: x && +x.a, p: x && x.p, f: (x && +x.f) || 0, nm: Rk.clean(x && x.n), me: id === me })).map(x => { if (x.nm && Rk.st.hideN && Rk.st.hideN[x.id] === x.nm) x.nm = ''; return x; })
      .filter(x => Number.isFinite(x.s) && Object.prototype.hasOwnProperty.call(RK_PIC, x.p) && RK_ADJ[x.a]).sort((a, b) => b.s - a.s || (b.me - a.me) || (a.id < b.id ? -1 : 1));
    L.forEach((x, i) => { x.n = i && L[i - 1].s === x.s ? L[i - 1].n : i + 1; });
    Rk.data[tab] = { L, w, g, at: Date.now() };
    if (tab === 'all') { const m = L.find(x => x.me); Rk.st.last = m ? m.n : L.length >= RK.TOP ? -1 : 0; Rk.save(); }
    return Rk.data[tab];
  },
  /* 첫 화면의 등수만 새로 (1분에 한 번까지) */
  async peek() {
    const d = Rk.data.all; if (!Rk.on() || (d && Date.now() - d.at < 60000)) return;
    try { await Rk.load('all'); if (curScreen === 'home' && tab === 'learn') Rk.home(); } catch (e) { console.info(e.message); }
  },
  open2() { return Rk.st.open === RK.OPEN; },
  /* 서버에 랭킹 칸이 열렸는지(규칙 게시) 로그인 없이 확인합니다. 열린 뒤에는 다시 묻지 않습니다. */
  async probe() {
    if (Rk.open2() || !Crowd.ready() || !navigator.onLine || Rk.asked > Date.now() - 600000) return;
    Rk.asked = Date.now();
    try { const r = await fetch(CROWD_CFG.databaseURL.replace(/\/$/, '') + `/${RK.OPEN}.json`); if (r.ok) { Rk.st.open = RK.OPEN; Rk.save(); if (curScreen === 'home' && tab === 'learn') renderHome(); } } catch (e) { /* 다음에 다시 */ }
  },

  /* ---------- 사진 ---------- */
  /* 받은 사진은 이 기기에 넣어 두고, 번호(f)가 바뀔 때만 다시 받습니다. */
  async keep(id, u, f) {
    try {
      const c = await caches.open('sueo-rank-1'), key = 'https://rank.local/' + encodeURIComponent(id);
      if (u === undefined) { const r = await c.match(key); if (!r) return null; const v = await r.json(); return v.f === f ? v.u : null; }
      if (u === null) { await c.delete(key); return null; }
      const ks = await c.keys(); if (ks.length > 240) for (const k of ks.slice(0, 80)) await c.delete(k);
      await c.put(key, new Response(JSON.stringify({ f, u })));
    } catch (e) { /* 넣어 두지 못해도 계속 */ }
    return u;
  },
  okPic(u) { return typeof u === 'string' && u.length <= 24000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u) ? u : ''; },
  async pic(x) {
    const key = x.id + ':' + x.f;
    if (Rk.pics[key] === undefined) {
      let u = Rk.okPic(await Rk.keep(x.id, undefined, x.f));
      if (!u) { const v = await Report.call(`rankp/${x.id}/i`).catch(() => undefined); if (v === undefined) return ''; u = Rk.okPic(v); if (u) await Rk.keep(x.id, u, x.f); }
      Rk.pics[key] = u;
    }
    return Rk.pics[key];
  },
  hid(x) { return !!(Rk.st.hide && Rk.st.hide[x.id] === x.f); },
  face(x, cls) { const has = x.f && !Rk.hid(x), u = has ? Rk.pics[x.id + ':' + x.f] : ''; return `<img class="${cls}${u ? ' ph' : RK_AN.includes(x.p) ? ' an' : ''}" src="${u || Rk.src(x.p)}" alt=""${has && !u ? ` data-ph="${esc(x.id)}"` : ''}>`; },
  src(p) { return `img/${RK_AN.includes(p) ? 'a' : 'p'}-${p}.webp`; },
  auto(x) { return `${RK_ADJ[x.a]} ${RK_PIC[x.p]}`; },
  name(x) { return x.nm || Rk.auto(x); },
  /* 그림으로 먼저 보여 주고, 사진이 오면 바꿉니다. */
  fill(box, L) { $$('[data-ph]', box).forEach(async im => { const x = L.find(y => y.id === im.dataset.ph); if (!x) return; const u = await Rk.pic(x); if (u && im.isConnected) { im.src = u; im.classList.remove('an'); im.classList.add('ph'); } }); },

  /* ---------- 첫 화면의 줄 ---------- */
  card() {
    if (!Crowd.ready() || (!Rk.open2() && !Master.ok)) return '';
    const on = Rk.on(), n = Rk.st.last, sum = Rk.sum();
    return `<button class="card act" id="goRank"><img class="act-pic" src="img/m-rank.webp" alt="" width="52" height="52" decoding="async"><span class="act-t"><span class="dim one">이번 주 랭킹</span><b class="one">${!on ? '함께 걸어요' : n > 0 ? `${n}등` : n < 0 ? `${RK.TOP}등 밖` : '오늘도 한 걸음'}</b></span><span class="tw-go one num">${on ? `${sum}걸음` : '참여하기'}</span>${ic('chevron-right')}</button>`;
  },
  home() { const b = $('#goRank'); if (!b) return; b.outerHTML = Rk.card(); Rk.bind(); },
  bind() { const b = $('#goRank'); if (b) b.onclick = Rk.open; },

  /* ---------- 화면 ---------- */
  open() { show('rank'); Rk.page = 0; if (Master.ok && !Rk.open2()) { Rk.setup(); return; } if (Rk.on()) Rk.board(); else Rk.join(); },
  back() { if (Rk.view === 'crop') Rk.join(true); else if (Rk.view === 'join' && Rk.on()) { Rk.edit = null; Rk.board(); } else { Rk.gen++; Rk.edit = null; show('home'); } },
  frame(view, title, html, cls) {
    Rk.view = view; Rk.gen++;
    $('#kTitle').textContent = title; $('#kSet').hidden = view !== 'board';
    const b = $('#kBody'); b.className = 'rk-b' + (cls ? ' ' + cls : ''); b.innerHTML = html; b.scrollTop = 0; return b;
  },
  async board(tab) {
    if (tab) { Rk.tab = tab; Rk.page = 0; }
    const t = Rk.tab, grp = t === 'grp', noGrp = grp && !Rk.st.g, d = Rk.data[t], fresh = d && d.w === Rk.now().w && d.g === Rk.st.g;
    const b = Rk.frame('board', '이번 주 랭킹', `<div class="seg" id="kSeg"><button class="${grp ? '' : 'on'}" data-t="all">모두</button><button class="${grp ? 'on' : ''}" data-t="grp">우리 모임</button></div><div class="rk-main" id="kMain"></div>`, 'rk-board');
    $('#kSeg', b).onclick = e => { const x = e.target.closest('button'); if (x && x.dataset.t !== Rk.tab) Rk.board(x.dataset.t); };
    if (noGrp) { Rk.group(); return; }
    if (fresh) Rk.paint(); else $('#kMain', b).innerHTML = '<p class="empty dim">순위를 불러오고 있어요</p>';
    const g = Rk.gen;
    try { await Rk.sync(); await Rk.load(t); if (g === Rk.gen) Rk.paint(); }
    catch (e) {
      console.warn(e); if (g !== Rk.gen) return;
      if (fresh) { toast('새 순위를 불러오지 못했어요', 'err'); return; }
      const m = $('#kMain', b), no = e.status === 401 || e.status === 403;
      if (no && Master.ok) { Rk.setup(); return; }
      m.innerHTML = `<div class="empty"><p class="dim">${no ? '걸음을 올리지 못했어요. 기기의 날짜와 시간이 맞는지 확인해 주세요.' : '순위를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'}</p><button class="btn" type="button">다시 불러오기</button></div>`; $('.btn', m).onclick = () => Rk.board();
    }
  },
  /* 한 쪽에 들어갈 줄 수: 남은 높이를 줄 높이로 나눕니다(스크롤 없이 보이게). */
  paint() {
    const m = $('#kMain'), d = Rk.data[Rk.tab]; if (!m || !d) return;
    const L = d.L, grp = Rk.tab === 'grp', at = L.findIndex(x => x.me), me = L[at] || { id: '', a: Rk.st.a, p: Rk.st.p, nm: Rk.st.nm || '', s: Rk.sum(), f: 0, n: 0 }, up = at > 0 ? [...L.slice(0, at)].reverse().find(x => x.s > me.s) : null;
    const pod = [1, 0, 2];
    m.innerHTML = `<div class="rk-when dim">${grp ? `<button class="rk-code one" id="kCode" type="button">모임 코드 <b>${esc(d.g)}</b>${ic('copy')}</button>` : `<span class="one">함께 걷는 사람 ${L.length >= RK.TOP ? RK.TOP + '명 넘게' : L.length + '명'}</span>`}<span class="one">월요일에 새로 시작해요</span></div>
      <div class="rk-top"><div class="rk-sc"><div class="rk-in">${pod.map(i => (L[i] ? `<button class="rk-pb k${i + 1}" type="button" data-i="${i}" aria-label="${L[i].n}등 ${esc(Rk.name(L[i]))}">${Rk.face(L[i], 'rk-p')}</button>` : '') + `<span class="rk-n k${i + 1} num">${L[i] ? L[i].n : i + 1}</span>`).join('')}</div></div>
        <div class="rk-3">${pod.map(i => (L[i] ? `<div${L[i].me ? ' class="me"' : ''}><b class="one">${esc(Rk.name(L[i]))}</b><span class="num">${L[i].s}걸음</span></div>` : '<div><span class="dim">아직 없어요</span></div>')).join('')}</div></div>
      <div class="rk-l"><div class="rk-rows"></div><div class="rk-pg"><button class="ibtn" type="button" data-pg="-1" aria-label="앞 등수">${ic('chevron-left')}</button><span class="dim num one"></span><button class="ibtn" type="button" data-pg="1" aria-label="다음 등수">${ic('chevron-right')}</button></div></div>
      <button class="rk-me" id="kMe" type="button"><i class="num">${me.n ? `${me.n}등` : `${RK.TOP}등 밖`}</i>${Rk.face(me, 'rk-f')}<span class="grow"><b class="one">${esc(Rk.name(me))}</b><span class="dim one">${up ? `${up.n}등까지 ${up.s - me.s}걸음` : me.n === 1 && me.s ? '맨 앞에서 걷고 있어요' : '레슨과 놀이로 걸음을 모아요'}</span></span><em class="num">${me.s}걸음</em></button>`;
    const rows = $('.rk-rows', m), pg = $('.rk-pg', m), rest = L.slice(3);
    const draw = () => {
      const fit = Math.max(2, Math.floor((rows.parentNode.clientHeight - 42) / 46)), N = Math.max(1, Math.ceil(rest.length / fit)); Rk.fit = fit; Rk.page = Math.max(0, Math.min(N - 1, Rk.page));
      const f = Rk.page * fit, part = rest.slice(f, f + fit);
      rows.innerHTML = part.length ? part.map((x, i) => `<button class="rk-r${x.me ? ' me' : ''}" type="button" data-i="${f + i + 3}"><i class="num">${x.n}</i>${Rk.face(x, 'rk-f')}<b class="one">${esc(Rk.name(x))}</b><em class="num">${x.s}<small>걸음</small></em></button>`).join('') + '<span class="rk-r none"></span>'.repeat(fit - part.length) : `<p class="empty dim">${grp ? '모임 코드를 알려 주면 함께 걸을 수 있어요' : '4등부터는 여기에 나와요'}</p>`;
      pg.hidden = N < 2; $('.dim', pg).textContent = part.length ? `${f + 4}~${f + 3 + part.length}번째` : '';
      $('[data-pg="-1"]', pg).disabled = Rk.page === 0; $('[data-pg="1"]', pg).disabled = Rk.page >= N - 1;
      Rk.fill(m, L);
    };
    Rk.draw = draw; draw();
    m.onclick = e => {
      const p = e.target.closest('[data-pg]'), x = e.target.closest('[data-i]');
      if (p) { Rk.page += +p.dataset.pg; draw(); } else if (x) Rk.person(L[+x.dataset.i]);
      else if (e.target.closest('#kMe')) { if (at >= 3) { Rk.page = Math.floor((at - 3) / Rk.fit); draw(); } }
      else if (e.target.closest('#kCode')) Rk.share();
    };
  },
  async share() { const g = Rk.st.g; try { await navigator.clipboard.writeText(g); toast(`모임 코드 ${g}를 복사했어요. 함께할 사람에게 보내 주세요`); } catch (e) { toast(`모임 코드는 ${g}예요. 함께할 사람에게 알려 주세요`); } },

  /* ---------- 모임 ---------- */
  CODE: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  group() {
    const m = $('#kMain');
    m.innerHTML = `<div class="card rk-g"><b class="one">모임 코드로 들어가기</b><p class="dim">받은 여섯 글자를 넣으면 그 모임의 순위가 보여요.</p><div class="rk-in6"><input class="input" id="kCin" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="예: K7M2QP" aria-label="모임 코드"><button class="btn pri" type="button" id="kGo">들어가기</button></div></div>
      <div class="card rk-g"><b class="one">새 모임 만들기</b><p class="dim">코드를 만들어 함께할 사람에게 알려 주세요. 코드를 아는 사람은 누구나 들어올 수 있어요.</p><button class="btn wide" type="button" id="kNew">${ic('plus')}<span class="one">모임 만들기</span></button></div>`;
    m.onclick = null;
    const set = async g => { Rk.st.g = g; Rk.save(); delete Rk.data.grp; await Rk.board('grp'); };
    $('#kCin', m).oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    $('#kCin', m).onkeydown = e => { if (e.key === 'Enter') $('#kGo', m).click(); };
    $('#kGo', m).onclick = async () => {
      const g = $('#kCin', m).value.trim(); if (!/^[A-HJ-NP-Z2-9]{6}$/.test(g)) { toast('여섯 글자 코드를 확인해 주세요. I, O, 0, 1은 쓰지 않아요.'); return; }
      const b = $('#kGo', m); b.disabled = true;
      try {
        await Crowd.token(); const w = Rk.now().w; let any = false;
        for (const k of [w, w - 1]) any = any || !!(await Report.call(`rankg/${g}/w${k}`, 'GET', undefined, '&orderBy=%22s%22&limitToLast=1'));
        if (!any) { const v = await ask(`<h2 class="one">${g} 모임이 비어 있어요</h2><p class="dim">코드가 맞는지 확인해 주세요. 맞으면 첫 번째로 들어가요.</p>`, [{ label: '다시 보기', val: 0 }, { label: '들어가기', val: 1, cls: 'pri' }]); if (!v) { b.disabled = false; return; } }
        await set(g);
      } catch (e) { b.disabled = false; toast('모임을 확인하지 못했어요. 인터넷 연결을 확인해 주세요.', 'err'); }
    };
    $('#kNew', m).onclick = async () => { const r = crypto.getRandomValues(new Uint8Array(6)); await set([...r].map(n => Rk.CODE[n % 32]).join('')); };
  },

  /* ---------- 참여하기, 이름과 그림 바꾸기 ---------- */
  join(keep) {
    if (!keep || !Rk.edit) { const s = Rk.st; Rk.edit = { p: s.p || pick(Object.keys(RK_PIC)), a: Number.isInteger(s.a) ? s.a : Math.floor(Math.random() * RK_ADJ.length), nm: s.nm || '', f: s.f || 0, u: '', on: Rk.on() }; if (s.f) Rk.pic({ id: Crowd.st.uid, f: s.f }).then(u => { if (Rk.edit && !Rk.edit.u && Rk.edit.f) { Rk.edit.u = u; if (Rk.view === 'join') paint(); } }); }
    const E = Rk.edit;
    const b = Rk.frame('join', E.on ? '이름과 사진' : '랭킹 참여하기', `<div class="card rk-name"><img class="rk-f" alt=""><label class="grow"><span class="dim one">랭킹에 보일 이름 · ${RK.NAME}자까지</span><input class="input" id="kNm" type="text" maxlength="${RK.NAME}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label><button class="btn sm" type="button" id="kDice" aria-label="이름과 그림 랜덤으로 바꾸기">${ic('shuffle')}<span class="one">랜덤</span></button></div>
      <button class="card act rk-mine" type="button" id="kPh"><span class="rk-phb"></span><span class="act-t"><b class="one">내 사진</b><span class="dim one"></span></span><span class="tw-go one"></span>${ic('chevron-right')}</button>
      <input type="file" id="kFile" accept="image/*" hidden>
      <div class="rk-pick" role="group" aria-label="그림 고르기">${Object.keys(RK_PIC).map(k => `<button type="button" class="${RK_AN.includes(k) ? 'an' : ''}" data-p="${k}" aria-label="${RK_PIC[k]}"><img src="${Rk.src(k)}" alt=""></button>`).join('')}</div>
      ${E.on ? '' : `<div class="card rk-ok"><b class="one">앱을 쓰는 누구나 보는 것</b><ul><li>이름과 그림, 이번 주 걸음 수, 넣은 사진</li><li>진짜 이름이나 연락처는 쓰지 않는 게 좋아요</li><li>그만두면 서버에서 바로 지워요</li></ul>
      <label class="cs-chk"><input type="checkbox" id="kChk"><span>모두에게 보이는 것에 동의합니다</span></label></div>`}
      <span class="rk-sp"></span><button class="btn pri wide lg" type="button" id="kOk"${E.on ? '' : ' disabled'}>${E.on ? '저장' : '참여하기'}</button>`, 'rk-join');
    const paint = () => {
      const f = $('.rk-name .rk-f', b); f.src = E.u || Rk.src(E.p); f.className = 'rk-f' + (E.u ? ' ph' : RK_AN.includes(E.p) ? ' an' : '');
      const nm = $('#kNm', b); if (document.activeElement !== nm) nm.value = Rk.name(E); nm.placeholder = Rk.auto(E);
      $('.rk-phb', b).innerHTML = E.u ? `<img class="rk-f ph" src="${E.u}" alt="">` : `<span class="rk-f rk-cam">${ic('camera')}</span>`;
      $('#kPh .dim', b).textContent = E.u ? '그림 대신 보여요' : '안 넣어도 돼요'; $('#kPh .tw-go', b).textContent = E.u ? '바꾸기' : '넣기';
      $$('.rk-pick button', b).forEach(x => { const on = x.dataset.p === E.p; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    };
    paint();
    $('.rk-pick', b).onclick = e => { const x = e.target.closest('button'); if (x) { E.p = x.dataset.p; paint(); } };
    $('#kNm', b).oninput = e => { const v = Rk.clean(e.target.value); E.nm = v === Rk.auto(E) ? '' : v; };
    $('#kNm', b).onblur = () => paint();
    $('#kNm', b).onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); };
    /* 이름과 그림을 함께 새로 뽑습니다(둘 다 바로 앞과 다르게). 넣은 사진은 그대로 둡니다. */
    $('#kDice', b).onclick = () => { E.nm = ''; E.p = pick(Object.keys(RK_PIC).filter(k => k !== E.p)); E.a = (E.a + 1 + Math.floor(Math.random() * (RK_ADJ.length - 1))) % RK_ADJ.length; paint(); };
    $('#kPh', b).onclick = async () => {
      if (E.u) { const v = await ask('<h2 class="one">내 사진</h2>', [{ label: '사진 빼기', val: 'del', cls: 'danger' }, { label: '다른 사진', val: 'new', cls: 'pri' }]); if (v === 'del') { E.u = ''; E.f = 0; E.cut = true; paint(); } if (v !== 'new') return; }
      $('#kFile', b).click();
    };
    $('#kFile', b).onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      const chk = $('#kChk', b); E.chk = !!(chk && chk.checked);
      const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => Rk.crop(im, url); im.onerror = () => { URL.revokeObjectURL(url); toast('이 사진은 열지 못했어요. 다른 사진을 골라 주세요.', 'err'); }; im.src = url;
    };
    const chk = $('#kChk', b), ok = $('#kOk', b);
    if (chk) { chk.checked = !!E.chk; ok.disabled = !chk.checked; chk.onchange = () => { E.chk = chk.checked; ok.disabled = !chk.checked; }; }
    ok.onclick = async () => {
      ok.disabled = true; ok.textContent = E.on ? '저장하는 중' : '참여하는 중';
      const s = Rk.st, was = JSON.stringify([s.on, s.a, s.p, s.nm || '']);
      try {
        await Crowd.token(); Rk.week();
        if (E.fresh) { const f = Date.now(); await Report.call('rankp/' + Crowd.st.uid, 'PUT', { t: { '.sv': 'timestamp' }, i: E.u }); s.f = f; s.fw = s.w; Rk.pics[Crowd.st.uid + ':' + f] = E.u; await Rk.keep(Crowd.st.uid, E.u, f); }
        else if (E.cut && s.f) { await Report.call('rankp/' + Crowd.st.uid, 'DELETE'); delete s.f; delete s.fw; await Rk.keep(Crowd.st.uid, null); }
        s.a = E.a; s.p = E.p; s.nm = Rk.clean(E.nm); s.on = 1; s.agreed = dayStr(); Rk.save();
        await Rk.sync(); Rk.edit = null; Rk.data = {}; if (E.on) toast('바꿨어요'); Rk.board();
      } catch (e) {
        console.warn(e); const o = JSON.parse(was); [s.on, s.a, s.p, s.nm] = o; Rk.save();
        ok.disabled = false; ok.textContent = E.on ? '저장' : '참여하기';
        const no = e.status === 401 || e.status === 403;
        if (no && Master.ok && !Rk.open2()) { Rk.setup(); return; }
        toast(no ? (E.fresh ? '이 사진은 넣을 수 없어요. 사진을 빼고 다시 눌러 주세요.' : '참여하지 못했어요. 기기의 날짜와 시간이 맞는지 확인해 주세요.') : '서버에 닿지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', 'err');
      }
    };
  },

  /* 사진 자르기: 밀어서 옮기고, 막대나 두 손가락(마우스 바퀴)으로 크기를 맞춥니다. */
  crop(im, url) {
    const b = Rk.frame('crop', '내 사진', `<div class="rk-crop" id="kCrop"><img alt="" draggable="false"><i></i></div>
      <label class="rk-zoom">${ic('minus')}<input type="range" min="0" max="100" value="0" aria-label="사진 크기">${ic('plus')}</label>
      <div class="card rk-ok"><b class="one">사진을 넣기 전에</b><ul><li>동그라미 안만 작게 줄여서 보내요</li><li>앱을 쓰는 누구나 볼 수 있어요</li><li>다른 사람이 나온 사진은 허락을 받아 주세요</li><li>빼거나 그만두면 서버에서 바로 지워요</li></ul></div>
      <span class="rk-sp"></span><button class="btn pri wide lg" type="button" id="kUse">이 사진 쓰기</button>`, 'rk-cropv');
    const box = $('#kCrop', b), pic = $('img', box), z = $('input', b); pic.src = url;
    const w = im.naturalWidth, h = im.naturalHeight, V = { x: w / 2, y: h / 2, k: 0 };
    /* 동그라미 지름 R(화면 px)이 사진의 S(사진 px)를 담습니다. */
    const R = () => $('i', box).clientWidth, S = () => Math.min(w, h) / Math.pow(4, V.k);
    const put = () => { const s = S(), q = R() / s; V.x = Math.max(s / 2, Math.min(w - s / 2, V.x)); V.y = Math.max(s / 2, Math.min(h - s / 2, V.y)); pic.style.width = w * q + 'px'; pic.style.height = h * q + 'px'; pic.style.transform = `translate(${box.clientWidth / 2 - V.x * q}px, ${box.clientHeight / 2 - V.y * q}px)`; z.value = V.k * 100; };
    const zoom = k => { V.k = Math.max(0, Math.min(1, k)); put(); };
    z.oninput = () => zoom(z.value / 100);
    box.addEventListener('wheel', e => { e.preventDefault(); zoom(V.k - e.deltaY * .0012); }, { passive: false });
    const P_ = new Map(); let gap = 0;
    const dist = () => { const [p, q] = [...P_.values()]; return Math.hypot(p.x - q.x, p.y - q.y); };
    box.onpointerdown = e => { try { box.setPointerCapture(e.pointerId); } catch (x) {} P_.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P_.size === 2) gap = dist(); };
    box.onpointermove = e => {
      const p = P_.get(e.pointerId); if (!p) return; const q = S() / R();
      if (P_.size === 1) { V.x -= (e.clientX - p.x) * q; V.y -= (e.clientY - p.y) * q; }
      p.x = e.clientX; p.y = e.clientY;
      if (P_.size === 2) { const g = dist(); if (gap > 0 && g > 0) zoom(V.k + Math.log(g / gap) / Math.log(4)); gap = g; } else put();
    };
    box.onpointerup = box.onpointercancel = e => { P_.delete(e.pointerId); gap = 0; };
    Rk.put = put; put(); requestAnimationFrame(put);
    $('#kUse', b).onclick = () => {
      const s = S(), c = document.createElement('canvas'); let u = '';
      for (const [n, q] of [[192, .82], [192, .7], [160, .7], [128, .7], [96, .6]]) { c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.imageSmoothingQuality = 'high'; g.drawImage(im, V.x - s / 2, V.y - s / 2, s, s, 0, 0, n, n); u = c.toDataURL('image/jpeg', q); if (u.length <= 23000) break; }
      URL.revokeObjectURL(url);
      if (!Rk.okPic(u)) { toast('사진을 줄이지 못했어요. 다른 사진을 골라 주세요.', 'err'); return; }
      Object.assign(Rk.edit, { u, f: 1, fresh: true, cut: false }); Rk.join(true);
    };
  },

  /* ---------- 한 사람 보기: 사진 신고, 마스터가 지우기 ---------- */
  person(x) {
    if (!x) return;
    const ph = x.f && !Rk.hid(x);
    Sheet.open(Rk.name(x), `<div class="rk-who">${Rk.face(x, 'rk-big')}<b class="num">${x.n}등 · ${x.s}걸음</b></div>
      ${x.me ? `<button class="btn wide" type="button" id="wEdit">${ic('user')}<span class="one">이름과 사진 바꾸기</span></button>` : ph || x.nm ? `<button class="btn wide danger" type="button" id="wRep">${ic('flag')}<span class="one">${ph ? (x.nm ? '이름이나 사진' : '사진') : '이름'} 신고하기</span></button>` : ''}
      ${Master.ok && !x.me ? `<div class="row2">${x.f || x.nm ? `<button class="btn danger" type="button" id="wPh">${ic('trash-2')}<span class="one">이름·사진 막기</span></button>` : ''}<button class="btn danger" type="button" id="wRow">${ic('trash-2')}<span class="one">순위에서 빼기</span></button></div>` : ''}`, box => {
      Rk.fill(box, [x]);
      const on = (id, f) => { const b = $(id, box); if (b) b.onclick = f; };
      on('#wEdit', () => { Sheet.close(); Rk.join(); });
      on('#wRep', async () => {
        const v = await ask('<h2 class="one">이 사람을 신고할까요?</h2><p class="dim">쓴 이름과 사진을 이 기기에서 바로 가리고, 앱을 만든 사람이 보고 막을 수 있게 보내요.</p>', [{ label: '취소', val: 0 }, { label: '신고하기', val: 1, cls: 'pri' }]); if (!v) return;
        const u = x.f ? await Rk.pic(x) : '', at = Date.now(), item = { id: at.toString(36).padStart(9, '0') + '-' + Math.random().toString(36).slice(2, 10).padEnd(8, '0'), rec: { at, kind: 'bug', text: `랭킹 ${x.f ? '이름과 사진' : '이름'} 신고: ${Rk.name(x)}`, where: '랭킹 사진 ' + x.id, st: 'new' }, img: u };
        Rk.st.hide = Object.assign({}, Rk.st.hide, { [x.id]: x.f || 1 });
        if (x.nm) Rk.st.hideN = Object.assign({}, Rk.st.hideN, { [x.id]: x.nm }); x.nm = ''; Rk.save(); Sheet.close(); Rk.paint();
        await Out.put(item).catch(() => {});
        try { await Report.send(item); Out.del(item.id).catch(() => {}); toast('신고를 보냈어요. 알려 주셔서 고맙습니다'); } catch (e) { toast('지금은 보내지 못해 이 기기에 넣어 두었어요. 앱을 다시 열면 보낼게요.'); }
      });
      on('#wPh', () => Rk.block(x.id).then(ok => { if (ok) { Sheet.close(); Rk.board(); } }));
      on('#wRow', async () => {
        const v = await ask(`<h2 class="one">순위에서 뺄까요?</h2><p class="dim">${esc(Rk.name(x))}의 이번 주 줄을 지워요. 그 사람이 다시 걸으면 또 올라올 수 있어요.</p>`, [{ label: '취소', val: 0 }, { label: '빼기', val: 1, cls: 'pri' }]); if (!v) return;
        try { await Rk.master(); const d = Rk.data[Rk.tab]; await Report.call(Rk.tab === 'grp' ? `rankg/${d.g}/w${d.w}/${x.id}` : `rank/w${d.w}/${x.id}`, 'DELETE'); Sheet.close(); toast('순위에서 뺐어요'); Rk.board(); } catch (e) { toast('빼지 못했어요. 인터넷 연결을 확인해 주세요.', 'err'); }
      });
    });
  },
  async master() { await Crowd.token(); await Report.call('masters/' + Crowd.st.uid, 'PUT', await Inbox.proof()); },
  /* 쓴 이름과 사진을 지우고, 그 사람이 다시 넣지 못하게 합니다(신고함에서도 부름). */
  async block(id) {
    /* 신고에 붙은 내용이 아니라 지금 서버에 있는 것을 보여 줍니다(엉뚱한 사람을 막지 않게). */
    const { w } = Rk.now(), path = `rank/w${w}/${id}`; let u = '', r = null;
    try { u = Rk.okPic(await Report.call(`rankp/${id}/i`)); r = await Report.call(path); } catch (e) { toast('서버에서 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', 'err'); return false; }
    const nm = Rk.clean(r && r.n); if (!u && !nm) { toast('이 사람이 직접 쓴 이름이나 사진이 지금은 없어요'); return false; }
    const v = await ask(`<h2 class="one">이름과 사진을 막을까요?</h2>${u ? `<img class="rk-big ph" src="${u}" alt="지금 올라와 있는 사진">` : ''}${nm ? `<b class="rk-bn one">${esc(nm)}</b>` : ''}<p class="dim">서버에서 지워지고, 이 사람은 추천 이름과 앱의 그림만 쓸 수 있어요.</p>`, [{ label: '취소', val: 0 }, { label: '막기', val: 1, cls: 'pri' }]); if (!v) return false;
    try {
      await Rk.master(); const up = { ['rankb/' + id]: true, ['rankp/' + id]: null, [path]: null }, d = Rk.data.grp; if (d && d.g) up[`rankg/${d.g}/w${w}/${id}`] = null;
      await Report.call('', 'PATCH', up); await Rk.keep(id, null); Object.keys(Rk.pics).forEach(k => { if (k.startsWith(id + ':')) Rk.pics[k] = ''; }); toast('막았어요. 이 사람이 다시 걸으면 추천 이름으로 나와요'); return true;
    } catch (e) { console.warn(e); toast('막지 못했어요. 인터넷 연결을 확인해 주세요.', 'err'); return false; }
  },

  /* ---------- 설정 ---------- */
  menu() {
    Sheet.open('랭킹 설정', `<div class="rk-how"><b class="one">걸음 모으기</b><ul><li>레슨 한 번 <b class="num">${RK.LESSON}걸음</b></li><li>놀이 별 하나 <b class="num">${RK.STAR}걸음</b></li><li>여행 이야기 한 번 <b class="num">${RK.TRIP}걸음</b></li><li>빨리 읽기 1점 <b class="num">1걸음</b> (한 판에 ${RK.FAST}걸음까지)</li></ul><p class="dim">하루 ${RK.CAP}걸음까지, 이 기기에서 모은 것만 세요.</p></div>
      <button class="btn wide" type="button" id="uEdit">${ic('user')}<span class="one">이름과 사진 바꾸기</span></button>
      ${Rk.st.g ? `<button class="btn wide" type="button" id="uOut">${ic('x')}<span class="one">모임 ${esc(Rk.st.g)}에서 나가기</span></button>` : ''}
      <button class="btn wide danger" type="button" id="uQuit">${ic('trash-2')}<span class="one">랭킹 그만두기</span></button>`, box => {
      $('#uEdit', box).onclick = () => { Sheet.close(); Rk.join(); };
      if ($('#uOut', box)) $('#uOut', box).onclick = async () => {
        const v = await ask('<h2 class="one">모임에서 나갈까요?</h2><p class="dim">모임 순위에서 내 줄이 지워져요. 코드를 넣으면 다시 들어갈 수 있어요.</p>', [{ label: '취소', val: 0 }, { label: '나가기', val: 1, cls: 'pri' }]); if (!v) return;
        const g = Rk.st.g; Rk.st.g = ''; Rk.save();
        try { await Rk.sync(); delete Rk.data.grp; Sheet.close(); toast('모임에서 나왔어요'); Rk.board('all'); } catch (e) { Rk.st.g = g; Rk.save(); toast('나가지 못했어요. 인터넷 연결을 확인해 주세요.', 'err'); }
      };
      $('#uQuit', box).onclick = async () => {
        const v = await ask('<h2 class="one">랭킹을 그만둘까요?</h2><p class="dim">서버에 있는 내 이름과 걸음, 사진이 바로 지워져요. 공부 기록은 그대로예요.</p>', [{ label: '취소', val: 0 }, { label: '그만두기', val: 1, cls: 'pri' }]); if (!v) return;
        if (await Rk.quit()) { Sheet.close(); toast('랭킹에서 나왔어요'); show('home'); } else toast('다 지우지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', 'err');
      };
    });
  },
  async quit() {
    clearTimeout(Rk.timer);
    try {
      await (Rk.job || Promise.resolve()).catch(() => {}); await Crowd.token();
      const s = Rk.st, u = Crowd.st.uid, up = { ['rankp/' + u]: null }; (s.put || []).forEach(p => { up[p] = null; });
      await Report.call('', 'PATCH', up); await Rk.keep(u, null);
      Rk.st = { w: s.w, d: s.d, open: s.open, hide: s.hide, hideN: s.hideN, a: s.a, p: s.p, nm: s.nm }; Rk.save(); Rk.data = {}; return true;
    } catch (e) { console.warn(e); return false; }
  },
  /* 규칙을 아직 게시하지 않았을 때 마스터에게만 */
  setup() { const b = Rk.frame('setup', '랭킹 열기', '<div id="kSetup"></div>', 'rk-set'); Inbox.setup($('#kSetup', b), { title: Rk.st.open ? '규칙을 한 번 더 게시해 주세요' : '서버에 랭킹 칸을 열어 주세요', note: Rk.st.open ? '이름을 직접 쓸 수 있게 되면서 서버 규칙이 바뀌었어요. 게시할 때까지 다른 사람에게는 랭킹이 보이지 않아요.' : '처음 한 번만 하면 돼요. 신고함 규칙도 함께 들어 있어요. 게시하면 다른 사람에게도 랭킹이 보여요.', again: async () => { Rk.asked = 0; await Rk.probe(); if (Rk.open2()) { toast('랭킹이 열렸어요'); Rk.open(); } else toast('아직 열리지 않았어요. 게시를 눌렀는지 확인해 주세요.', 'err'); } }); }
};
window.addEventListener('resize', () => { if (typeof curScreen === 'undefined' || curScreen !== 'rank') return; if (Rk.view === 'crop' && Rk.put) Rk.put(); else if (Rk.view === 'board' && Rk.draw && $('.rk-rows')) Rk.draw(); });
window.addEventListener('online', () => { if (Rk.on()) Rk.later(); });
window.addEventListener('load', () => setTimeout(() => { Rk.probe(); if (Rk.on()) Rk.later(0); }, 3000));
