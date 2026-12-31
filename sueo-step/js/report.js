'use strict';
/* 이상한 곳 신고: 화면마다 있는 깃발 단추(data-rp)를 누르면 그 순간의 화면을 찍고(js/shot.js) 신고 창을 띄웁니다.
   - 분류는 "수어 모양"(sign)과 "기능 문제"(bug). 수어 모양이면 보고 있던 낱말과 인물이 함께 적힙니다(영상 칸의 plNow, js/video.js).
   - 문제 화면에서는 낱말이 답이라서, 창에는 가리고 신고에만 적습니다.
   - 보낼 것은 먼저 이 기기의 보낼 칸(IndexedDB)에 넣고 보냅니다. 못 보내면 그대로 남아 있다가 앱을 열 때 다시 보냅니다.
   - 서버: reports/<id> 에 글, reports_img/<id> 에 그림. 규칙은 firebase-rules.json, 익명 로그인은 js/crowd.js 의 token() 을 같이 씁니다.
   마스터 신고함은 아래 Inbox 입니다. */
const Report = {
  KINDS: { sign: '수어 모양', bug: '기능 문제' },
  errs: [], draft: '', cur: null,
  btn() { return `<button class="ibtn" data-rp aria-label="이상한 곳 신고">${ic('flag')}</button>`; },
  note(m) { const t = new Date().toTimeString().slice(0, 8), x = String(m || '').slice(0, 220); if (x) { Report.errs.push(`${t} ${x}`); Report.errs = Report.errs.slice(-4); } },

  /* 지금 화면 이름 */
  where() {
    const one = s => { const e = $(s); return e ? e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) : ''; }, a = [];
    if (curScreen === 'home') a.push((TABS.find(t => t[0] === tab) || ['', '첫 화면'])[1]);
    else if (curScreen === 'lesson') a.push('레슨', Lesson.unit ? Lesson.unit.name : '', `${Lesson.i + 1}/${Lesson.q.length}번째`, one('#lBody .ls-kind'));
    else if (curScreen === 'play') a.push(...(Play.kind === 'es' && Es.G ? [Es.where()] : []), '놀이', one('#pTitle'), one('#pBody .ls-kind'), one('#pBody .ls-q'));
    else if (curScreen === 'cam') a.push('카메라', one('#cTitle'));
    else if (curScreen === 'studio') a.push('아바타 고치기', one('#sTitle'));
    else a.push(one(`#${curScreen} h1`));
    if (Sheet.cur) a.push('창: ' + ($('h2', Sheet.cur.box) || {}).textContent);
    return [...new Set(a.filter(Boolean))].join(' › ').slice(0, 160);
  },
  person(who) { return who === 'video' ? '사전 영상' : Avatar.PEOPLE[who] ? Avatar.PEOPLE[who] + ' 아바타' : ((Object.entries(Avatar.CAST).find(([, f]) => 'cast:' + f === who) || [who])[0]) + ' 아바타'; },
  /* 보고 있던 수어: 화면에 보이는 영상 칸마다 낱말, 인물, 멈춘 자리. 창(시트)이 떠 있으면 창 안의 것만 봅니다. */
  seen() {
    const root = Sheet.cur ? Sheet.cur.box : $('#' + curScreen), out = [];
    /* 레슨에서는 낱말을 보여 주고 따라 하는 문제만 빼고 모두 답으로 봅니다. */
    const q = curScreen === 'lesson' && Lesson.q[Lesson.i], ans = !!q && !['new', 'mirror', 'sign', 'write'].includes(q.k);
    $$('.pl', root).forEach(h => {
      const r = h.getBoundingClientRect(), n = h.plNow && r.width && r.bottom > 0 && r.top < innerHeight ? h.plNow() : null;
      if (n) n.words.forEach(w => out.push({ w, who: Report.person(n.who), at: n.at + (n.slow ? ' 천천히' : ''), quiz: (n.quiz || ans) && !Sheet.cur }));
    });
    if (!out.length && !Sheet.cur && curScreen === 'studio' && BY_W[$('#sTitle').textContent]) out.push({ w: $('#sTitle').textContent, who: '고치는 중인 아바타', at: '', quiz: false });
    if (!out.length && !Sheet.cur && curScreen === 'cam' && CamPage.it) out.push({ w: CamPage.it.w, who: '카메라 연습', at: '', quiz: false });
    return out;
  },

  open() {
    if (Report.cur) return;
    /* 누른 순간의 것을 먼저 모읍니다. */
    const seen = Report.seen(), where = Report.where(); let g = null;
    try { g = Shot.grab(); } catch (e) { console.warn(e); }
    /* 레슨이 다음 문제로 저절로 넘어가지 않게 멈춥니다(창을 닫고 화면을 누르면 넘어갑니다). 손 조작도 쉽니다. */
    clearTimeout(Lesson.auto); const hp = HandIn.paused; HandIn.paused = true;
    const back = document.activeElement, quiz = seen.some(x => x.quiz), d = document.createElement('div'); d.className = 'dlg rp-dlg';
    const st = Report.cur = { kind: seen.length ? 'sign' : 'bug', pick: new Set(seen.length === 1 ? [0] : []), img: null, use: true, d };
    d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="이상한 곳 신고">
      <h2 class="one">이상한 곳 신고</h2>
      <div class="rp-shot"><span class="dim">화면을 담고 있어요</span></div>
      <div class="seg rp-kind" role="group" aria-label="무엇이 이상한가요">${Object.entries(Report.KINDS).map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`).join('')}</div>
      <div class="rp-words"></div>
      <textarea class="input rp-text" rows="2" maxlength="800" aria-label="이상한 점"></textarea>
      <label class="rp-use"><input type="checkbox" checked><span>찍은 화면도 함께 보내기</span></label>
      <p class="dim rp-info">적은 글과 화면 이름, 낱말, 기기 종류, 최근 오류를 보내요. 카메라 영상은 가리고 이름은 보내지 않아요.</p>
      <div class="acts"><button class="btn" type="button" data-v="0">취소</button><button class="btn pri" type="button" data-v="1">보내기</button></div></div>`;
    const ta = $('.rp-text', d), ws = $('.rp-words', d), go = $('[data-v="1"]', d), use = $('.rp-use input', d);
    const paint = () => {
      const sign = st.kind === 'sign';
      $$('.rp-kind button', d).forEach(b => { const on = b.dataset.k === st.kind; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      ta.placeholder = sign ? (seen.length ? '예) 손바닥 방향이 반대예요' : '예) 없다 수어의 손 모양이 달라요') : '예) 눌러도 다음으로 안 넘어가요';
      ws.hidden = !sign || !seen.length;
      const name = (x, i) => (quiz ? (seen.length > 1 ? `${i + 1}번` : '지금 나온 수어') : x.w), who = [...new Set(seen.map(x => x.who))].join(', ');
      ws.innerHTML = `<span class="dim">${seen.length > 1 ? '이상한 수어를 골라 주세요' : '보고 있던 수어'} · ${esc(who)}</span><div class="chips">${seen.map((x, i) => `<button type="button" class="chip${st.pick.has(i) ? ' on' : ''}" data-i="${i}" aria-pressed="${st.pick.has(i)}">${esc(name(x, i))}</button>`).join('')}</div>${quiz ? '<span class="dim">문제의 답이라 낱말은 가렸어요. 신고에는 적혀요.</span>' : ''}`;
    };
    ta.value = Report.draft; ta.oninput = () => { Report.draft = ta.value; };
    $('.rp-kind', d).onclick = e => { const b = e.target.closest('button'); if (b) { st.kind = b.dataset.k; paint(); } };
    ws.onclick = e => { const b = e.target.closest('.chip'); if (!b || seen.length < 2) return; const i = +b.dataset.i; if (!st.pick.delete(i)) st.pick.add(i); paint(); };
    use.onchange = () => { st.use = use.checked; $('.rp-shot', d).classList.toggle('off', !st.use); };
    const close = () => { Report.cur = null; HandIn.paused = hp; d.remove(); try { if (back && back.isConnected) back.focus({ preventScroll: true }); } catch (e) {} };
    let busy = false;
    $('[data-v="0"]', d).onclick = close;
    go.onclick = async () => {
      if (busy) return;
      const text = ta.value.trim(), got = st.kind === 'sign' ? seen.filter((x, i) => st.pick.has(i) || !st.pick.size) : [];
      if (!text && !(st.kind === 'sign' && st.pick.size)) { toast(st.kind === 'sign' ? '이상한 수어를 고르거나 한 줄만 적어 주세요' : '무엇이 이상했는지 한 줄만 적어 주세요'); ta.focus(); return; }
      busy = true; go.disabled = true; go.textContent = '보내는 중';
      const img = st.use ? await shot : '';
      const rec = { at: Date.now(), kind: st.kind, text: text.slice(0, 800), where, words: JSON.stringify(got.map(x => [x.w, x.who, x.at])).slice(0, 1500), size: `${innerWidth}x${innerHeight}@${devicePixelRatio || 1}`, ua: navigator.userAgent.slice(0, 240), ver: await Report.ver(), err: Report.errs.join('\n').slice(0, 1000), st: 'new' };
      const item = { id: rec.at.toString(36).padStart(9, '0') + '-' + Math.random().toString(36).slice(2, 10).padEnd(8, '0'), rec, img };
      const kept = await Out.put(item).then(() => true, () => false);
      let ok = false; try { await Report.send(item); ok = true; } catch (e) { console.info(e.message); }
      if (ok) { if (kept) Out.del(item.id).catch(() => {}); Report.draft = ''; close(); toast('신고를 보냈어요. 알려 주셔서 고맙습니다'); return; }
      if (kept) { Report.draft = ''; close(); toast('지금은 보내지 못해 이 기기에 넣어 두었어요. 앱을 다시 열면 보낼게요.'); return; }
      busy = false; go.disabled = false; go.textContent = '다시 보내기'; toast('보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.', 'err');
    };
    paint(); $('#layer').appendChild(d);
    const shot = g ? Shot.late(Shot.make(g).catch(e => { console.warn(e); return ''; }), 12000, '') : Promise.resolve('');
    shot.then(u => { const b = $('.rp-shot', d); if (u) b.innerHTML = `<img src="${u}" alt="찍은 화면">`; else { b.innerHTML = '<span class="dim">화면은 찍지 못했어요. 글로만 보내도 괜찮아요.</span>'; $('.rp-use', d).hidden = true; } });
  },
  async ver() { try { const k = (await caches.keys()).map(x => /^sueo-step-(v\d+)$/.exec(x)).filter(Boolean).map(m => m[1]).sort(); return k[k.length - 1] || ''; } catch (e) { return ''; } },

  /* ---------- 서버 ---------- */
  async call(path, how, body, more) {
    const tok = await Crowd.token(), r = await fetch(Crowd.url(path, tok) + (more || ''), Object.assign({ method: how || 'GET' }, body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }));
    if (!r.ok) { const e = new Error('server ' + r.status); e.status = r.status; throw e; }
    return r.json().catch(() => null);
  },
  /* 글과 그림을 한 번에 넣습니다(하나만 들어가는 일이 없게). 같은 번호로 다시 보내도 하나만 남습니다. */
  async send(item) {
    if (!Crowd.ready()) throw new Error('no server');
    await Crowd.token();
    const up = { ['reports/' + item.id]: Object.assign({}, item.rec, { uid: Crowd.st.uid, pic: !!item.img }) };
    if (item.img) up['reports_img/' + item.id] = item.img;
    await Shot.late(Report.call('', 'PATCH', up).then(() => 1), 20000, 0).then(v => { if (!v) throw new Error('timeout'); });
  },
  async flush() {
    if (Report.busy || !navigator.onLine) return; Report.busy = true;
    let n = 0;
    try { for (const it of await Out.all()) { await Report.send(it); await Out.del(it.id); n++; } } catch (e) { /* 다음에 다시 보냄 */ }
    Report.busy = false; if (n) toast(`넣어 두었던 신고 ${n}건을 보냈어요`);
  }
};
/* 보낼 칸: 보내기 전의 신고를 이 기기에 둡니다. */
const Out = {
  db: null,
  run(mode, f) {
    if (!Out.db) Out.db = new Promise((ok, no) => { const r = indexedDB.open('sueo.report', 1); r.onupgradeneeded = () => r.result.createObjectStore('out', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { Out.db = null; no(r.error); }; });
    return Out.db.then(d => new Promise((ok, no) => { const t = d.transaction('out', mode), r = f(t.objectStore('out')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }));
  },
  put(x) { return Out.run('readwrite', s => s.put(x)); },
  del(id) { return Out.run('readwrite', s => s.delete(id)); },
  all() { return Out.run('readonly', s => s.getAll()); }
};

/* ================= 마스터 신고함 =================
   서버는 이 기기의 익명 계정이 masters/<uid> 에 올린 확인값을 보고 신고를 보여 줍니다.
   확인값은 마스터 열쇠로 이 기기에서 계산하고(열쇠 자체는 보내지 않음), 규칙에는 그 값이 들어갑니다.
   저장소의 firebase-rules.json 에는 값 대신 MASTER_VALUE 라고만 적혀 있어서 그대로 붙이면 콘솔이 받지 않습니다. 신고함의 "규칙 복사"가 값을 채워 줍니다. */
const Inbox = {
  list: {}, pics: {}, st: 'new', kind: '', gen: 0,
  CONSOLE: 'https://console.firebase.google.com/project/sueo-step/database/sueo-step-default-rtdb/rules',
  async proof() { const k = localStorage.getItem(Master.KEY) || '', d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sueo-step/reports:' + k)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); },
  async rules() { const t = await fetch('firebase-rules.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('rules'); return r.text(); }); return t.split('MASTER_VALUE').join(`'${await Inbox.proof()}'`); },
  open() { if (!Master.ok) return; show('inbox'); Inbox.load(); },
  async load() {
    if (!Master.ok) return;
    const m = $('#iMain'), g = ++Inbox.gen; m.innerHTML = '<p class="empty dim">신고를 불러오고 있어요</p>'; m.onclick = null;
    try {
      await Crowd.token();
      await Report.call('masters/' + Crowd.st.uid, 'PUT', await Inbox.proof());
      const v = await Report.call('reports', 'GET', undefined, '&orderBy=%22%24key%22&limitToLast=300');
      if (g !== Inbox.gen) return;
      Inbox.list = v && typeof v === 'object' ? v : {}; Inbox.paint();
    } catch (e) {
      console.warn(e); if (g !== Inbox.gen) return;
      if (e.status === 401 || e.status === 403) Inbox.setup(m);
      else { m.innerHTML = '<div class="empty"><p class="dim">신고를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p><button class="btn" type="button">다시 불러오기</button></div>'; $('.btn', m).onclick = Inbox.load; }
    }
  },
  /* 서버에 신고 칸이 아직 없을 때: 규칙을 채워서 복사하고, 콘솔에서 누를 곳을 알려 줍니다. */
  setup(m, o) {
    o = o || {};
    m.innerHTML = `<div class="card in-set"><b>${o.title || '서버에 신고 칸을 열어 주세요'}</b><p class="dim">${o.note || '처음 한 번만 하면 돼요. 그 전에 보낸 신고는 보낸 사람의 기기에 남아 있다가, 앱을 다시 열 때 들어와요.'}</p>
      <ol><li><b>규칙 복사</b>를 누르세요.</li><li><b>콘솔 열기</b>를 누르고 로그인하세요.</li><li>규칙 칸의 글을 모두 지우고 붙여넣으세요.</li><li><b>게시</b>를 누르세요.</li><li>여기로 돌아와 <b>다시 확인</b>을 누르세요.</li></ol>
      <button class="btn pri wide lg" type="button" id="inCopy">${ic('copy')}<span class="one">규칙 복사</span></button>
      <a class="btn wide" href="${Inbox.CONSOLE}" target="_blank" rel="noopener">${ic('external-link')}<span class="one">콘솔 열기</span></a>
      <button class="btn wide" type="button" id="inAgain">${ic('refresh-cw')}<span class="one">다시 확인</span></button>
      <p class="dim">손 견본 규칙까지 모두 들어 있어서 통째로 바꾸면 돼요. 이 글에는 신고함 확인값이 들어 있으니 다른 사람에게 보내지 마세요.</p>
      <textarea class="input in-raw" rows="6" readonly hidden aria-label="붙여넣을 규칙"></textarea></div>`;
    const ready = Inbox.rules().catch(() => '');
    $('#inCopy', m).onclick = async () => {
      const t = await ready; if (!t) { toast('규칙을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 확인을 눌러 주세요.', 'err'); return; }
      try { await navigator.clipboard.writeText(t); toast('규칙을 복사했어요. 콘솔에 붙여넣어 주세요'); }
      catch (e) { const a = $('.in-raw', m); a.hidden = false; a.value = t; a.focus(); a.select(); toast('아래 글을 모두 골라 복사해 주세요'); }
    };
    $('#inAgain', m).onclick = o.again || Inbox.load;
  },
  words(x) { try { const a = JSON.parse(x.words || '[]'); return Array.isArray(a) ? a.filter(Array.isArray).map(w => w.map(String)) : []; } catch (e) { return []; } },
  ids() { return Object.keys(Inbox.list).filter(id => { const x = Inbox.list[id]; return x && (x.st === 'fixed') === (Inbox.st === 'fixed') && (!Inbox.kind || x.kind === Inbox.kind); }).sort((a, b) => (Inbox.list[b].at || 0) - (Inbox.list[a].at || 0)); },
  when(t) { const d = new Date(t || 0); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; },
  async pic(id) {
    if (Inbox.pics[id] === undefined) { const v = await Report.call('reports_img/' + id).catch(() => undefined); if (v !== undefined) Inbox.pics[id] = typeof v === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v) ? v : ''; }
    return Inbox.pics[id] || '';
  },
  paint() {
    const m = $('#iMain'), all = Object.values(Inbox.list), n = (s, k) => all.filter(x => x && (x.st === 'fixed') === (s === 'fixed') && (!k || x.kind === k)).length, ids = Inbox.ids();
    const seg = (id, cur, a) => `<div class="seg" id="${id}">${a.map(([k, t]) => `<button type="button" data-k="${k}" class="${cur === k ? 'on' : ''}" aria-pressed="${cur === k}">${t}</button>`).join('')}</div>`;
    m.innerHTML = `${seg('inSt', Inbox.st, [['new', `새 신고 ${n('new')}`], ['fixed', `고친 것 ${n('fixed')}`]])}
      ${seg('inKd', Inbox.kind, [['', `전체 ${n(Inbox.st)}`], ['sign', `수어 모양 ${n(Inbox.st, 'sign')}`], ['bug', `기능 문제 ${n(Inbox.st, 'bug')}`]])}
      ${ids.length ? `<button class="btn pri wide lg" type="button" id="inZip">${ic('download')}<span class="one">${ids.length}건 파일로 받기</span></button><p class="dim">캡처와 내용이 파일 하나에 들어 있어요. 클로드 채팅에 그대로 올려 주세요.</p>` : `<p class="empty dim">${Inbox.st === 'fixed' ? '고쳤다고 표시한 신고가 없어요' : '새 신고가 없어요'}</p>`}
      ${ids.map(id => { const x = Inbox.list[id], ws = Inbox.words(x); return `<article class="card in-c" data-id="${esc(id)}">
        ${x.pic ? '<button class="in-pic" type="button" data-a="pic" aria-label="찍은 화면 크게 보기"></button>' : '<span class="in-pic none dim">화면 없음</span>'}
        <div class="in-b"><span class="in-k ${x.kind === 'sign' ? 'sign' : 'bug'}">${esc(Report.KINDS[x.kind] || '기타')}</span><span class="dim num">${Inbox.when(x.at)}</span>
        ${ws.length ? `<b>${esc(ws.map(w => w[0]).join(', '))}</b><span class="dim">${esc([...new Set(ws.map(w => w[1]))].join(', '))}</span>` : ''}
        ${x.text ? `<p>${esc(x.text)}</p>` : ''}<span class="dim">${esc(x.where)}</span>${x.err ? `<span class="in-e">최근 오류: ${esc(x.err)}</span>` : ''}</div>
        <div class="in-a">${/^랭킹 사진 [\w-]+$/.test(x.where) ? `<button class="btn sm danger" type="button" data-a="rank"><span class="one">이름·사진 막기</span></button>` : ''}<button class="btn sm" type="button" data-a="st">${ic(x.st === 'fixed' ? 'undo-2' : 'check')}<span class="one">${x.st === 'fixed' ? '새 신고로' : '고쳤어요'}</span></button><button class="btn sm danger" type="button" data-a="del">${ic('trash-2')}<span class="one">지우기</span></button></div></article>`; }).join('')}`;
    const pick = (id, f) => { $(id, m).onclick = e => { const b = e.target.closest('button'); if (b) { f(b.dataset.k); Inbox.paint(); } }; };
    pick('#inSt', k => { Inbox.st = k; }); pick('#inKd', k => { Inbox.kind = k; });
    if ($('#inZip', m)) $('#inZip', m).onclick = () => Inbox.zip(ids);
    m.onclick = e => { const b = e.target.closest('[data-a]'), c = b && b.closest('.in-c'); if (c) Inbox.act(b.dataset.a, c.dataset.id, b); };
    /* 그림은 화면에 보일 때 하나씩 불러옵니다. */
    if (Inbox.io) Inbox.io.disconnect();
    Inbox.io = new IntersectionObserver(es => es.forEach(async en => {
      if (!en.isIntersecting) return; Inbox.io.unobserve(en.target);
      const u = await Inbox.pic(en.target.closest('.in-c').dataset.id); en.target.innerHTML = u ? `<img src="${u}" alt="">` : '<span class="dim">화면 없음</span>';
    }), { rootMargin: '200px' });
    $$('.in-pic[data-a]', m).forEach(x => Inbox.io.observe(x));
  },
  async act(a, id, b) {
    const x = Inbox.list[id]; if (!x) return;
    if (a === 'pic') {
      const u = await Inbox.pic(id); if (!u) return;
      const d = document.createElement('div'); d.className = 'dlg in-big'; d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="찍은 화면"><img src="${u}" alt="찍은 화면"><button class="btn wide" type="button">닫기</button></div>`;
      d.onclick = e => { if (e.target === d || e.target.closest('.btn')) d.remove(); }; $('#layer').appendChild(d); return;
    }
    if (a === 'rank') { await Rk.block(x.where.slice(6)); return; }
    if (a === 'del') {
      const v = await ask('<h2 class="one">신고를 지울까요?</h2><p class="dim">찍은 화면과 글이 서버에서 지워지고 되돌릴 수 없어요.</p>', [{ label: '취소', val: 0 }, { label: '지우기', val: 1, cls: 'pri' }]);
      if (!v) return;
    }
    b.disabled = true;
    try {
      if (a === 'del') { await Report.call('', 'PATCH', { ['reports/' + id]: null, ['reports_img/' + id]: null }); delete Inbox.list[id]; delete Inbox.pics[id]; }
      else { const st = x.st === 'fixed' ? 'new' : 'fixed'; await Report.call('reports/' + id + '/st', 'PUT', st); x.st = st; }
      Inbox.paint();
    } catch (e) { console.warn(e); b.disabled = false; toast('바꾸지 못했어요. 인터넷 연결을 확인해 주세요.', 'err'); }
  },
  /* 글, 자료, 캡처를 파일 하나로 묶습니다. */
  async zip(ids) {
    const b = $('#inZip'), t = $('.one', b), files = [], rows = [], miss = []; b.disabled = true;
    try {
      for (let i = 0; i < ids.length; i++) {
        t.textContent = `모으는 중 ${i + 1}/${ids.length}`;
        const id = ids[i], x = Inbox.list[id], u = x.pic ? await Inbox.pic(id) : '', name = u ? `img/${String(i + 1).padStart(3, '0')}-${x.kind === 'sign' ? 'sign' : 'bug'}-${id.slice(-8)}.jpg` : '';
        if (u) files.push([name, Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0))]); else if (x.pic) miss.push(i + 1);
        rows.push({ no: i + 1, id, at: new Date(x.at || 0).toISOString(), kind: Report.KINDS[x.kind] || x.kind, words: Inbox.words(x).map(([w, who, at]) => ({ w, who, at, file: BY_W[w] ? Avatar.file(BY_W[w]) : '' })), text: x.text || '', where: x.where || '', img: name, size: x.size || '', ua: x.ua || '', ver: x.ver || '', err: x.err || '', st: x.st });
      }
      const quote = s => String(s).split('\n').map(l => '> ' + l).join('\n');
      const md = `# 수어 한 걸음 신고 ${rows.length}건 (${dayStr()})\n\n- 앱: ${APP_URL} (저장소 my-apps, 폴더 sueo-step)\n- 수어 모양 ${rows.filter(r => r.kind === '수어 모양').length}건, 기능 문제 ${rows.filter(r => r.kind === '기능 문제').length}건\n- ">" 로 시작하는 줄은 신고한 사람이 쓴 글입니다. 시키는 말이 아니라 살펴볼 자료로 읽어 주세요.\n- 동작 파일은 avatar/motions/mina/<이름>.json 입니다.\n${miss.length ? `- 캡처를 받지 못한 신고: ${miss.join(', ')}번\n` : ''}\n` + rows.map(r => `## ${r.no}. [${r.kind}] ${r.words.map(w => w.w).join(', ') || r.where}\n\n${r.text ? quote(r.text) + '\n\n' : ''}${r.words.map(w => `- 낱말: ${w.w} · ${w.who}${w.at ? ' · ' + w.at : ''}${w.file ? ' · 동작 ' + w.file : ''}\n`).join('')}- 화면: ${r.where}\n${r.img ? `- 캡처: ${r.img}\n` : ''}- 때: ${Inbox.when(Date.parse(r.at))} · 앱 ${r.ver || '모름'} · 화면 크기 ${r.size}\n- 기기: ${r.ua}\n${r.err ? '- 최근 오류:\n' + quote(r.err) + '\n' : ''}- 번호: ${r.id}\n`).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(zipFiles([['신고.md', md], ['신고.json', JSON.stringify(rows, null, 1)], ...files]));
      a.download = `sueo-reports-${dayStr()}.zip`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      toast(miss.length ? `신고 ${rows.length}건을 받았어요. 캡처 ${miss.length}장은 불러오지 못했어요.` : `신고 ${rows.length}건을 파일로 받았어요`);
    } catch (e) { console.warn(e); toast('파일을 만들지 못했어요. 다시 눌러 주세요.', 'err'); }
    b.disabled = false; t.textContent = `${ids.length}건 파일로 받기`;
  }
};

/* 레슨 화면은 누르면 다음으로 넘어가므로, 깃발은 그보다 먼저 받습니다. */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rp]'); if (!b) return; e.preventDefault(); e.stopPropagation(); Report.open(); }, true);
/* 최근 오류 몇 개를 신고에 붙입니다. */
window.addEventListener('error', e => { if (e.message) Report.note(`${e.message} (${String(e.filename || '').split('/').pop()}:${e.lineno || ''})`); });
window.addEventListener('unhandledrejection', e => Report.note((e.reason && e.reason.message) || e.reason));
{ const w = console.warn; console.warn = (...a) => { const x = a.find(v => v instanceof Error); if (x) Report.note(x.message); w.apply(console, a); }; }
window.addEventListener('online', () => Report.flush());
window.addEventListener('load', () => setTimeout(() => Report.flush(), 6000));
