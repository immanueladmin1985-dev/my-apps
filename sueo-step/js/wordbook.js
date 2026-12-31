'use strict';
/* 낱말장: 주제별로 접어 두고, 누르면 그 자리에서 펼쳐집니다. 한 번에 한 주제만 펼치고, 낱말이 많으면 화면에 들어가는 만큼씩 쪽을 나눠 스크롤을 줄입니다.
   찾기는 낱말, 주제 이름(음식, 직업), 배우기의 작은 묶음 이름(과일, 방향)에서 함께 찾습니다. */
const WB = {
  /* 화면을 다시 그려도 남는 것: 고른 갈래, 펼친 주제, 보던 자리, 찾던 말 */
  g: 'base', open: {}, at: {}, q: '', all: false,
  SEG: [['base', '기초'], ['more', '심화'], ['letter', '지문자'], ['number', '지숫자'], ['star', '별표']],
  SMALL: 40, /* 낱말이 이보다 적은 주제는 기초, 많은 주제는 심화 칸에 놓습니다 */
  memo: null,
  topics() {
    if (WB.memo) return WB.memo;
    const themes = [], units = [], used = new Set(), c = COURSES.find(x => x.id === 'word');
    (c ? c.units : []).forEach(u => {
      if (!u.theme || !u.words) return;
      const its = u.words.map(w => BY_W[w]).filter(Boolean);
      let t = themes.find(x => x.name === u.theme);
      if (!t) { t = { key: 't:' + u.theme, name: u.theme, theme: u.theme, items: [] }; themes.push(t); }
      its.forEach(it => { if (!used.has(it.id)) { used.add(it.id); t.items.push(it); } });
      const name = u.name.replace(/\s*\d+$/, '');
      if (name === u.theme || !its.length) return;
      let s = units.find(x => x.name === name && x.theme === u.theme);
      if (!s) { s = { key: 'u:' + u.theme + ':' + name, name, theme: u.theme, sub: true, items: [] }; units.push(s); }
      its.forEach(it => { if (!s.items.includes(it)) s.items.push(it); });
    });
    const rest = ITEMS.filter(it => it.g === 'word' && !used.has(it.id));
    if (rest.length) themes.push({ key: 't:rest', name: '그 밖의 낱말', theme: '', items: rest, rest: true });
    const full = themes.filter(t => t.items.length);
    const signs = [['letter', '지문자', 'list-checks'], ['number', '지숫자', 'hash']].map(([g, name, icn]) => ({ key: 'g:' + g, name, icn, items: ITEMS.filter(it => it.g === g) }));
    WB.memo = { base: full.filter(t => t.items.length < WB.SMALL && !t.rest), more: full.filter(t => t.items.length >= WB.SMALL || t.rest), signs, units };
    return WB.memo;
  },
  /* 주제 찾기: 이름이 같은 것, 앞이 같은 것, 들어 있는 것 차례. 큰 주제가 작은 묶음보다 먼저입니다. */
  find(q) {
    const n = x => String(x).replace(/\s+/g, ''), k = n(q), T = WB.topics();
    if (!k) return [];
    const cho = /^[ㄱ-ㅎ]+$/.test(k) && k.length >= 2;
    return T.base.concat(T.more, T.signs, T.units).map((t, i) => {
      const w = n(t.name), r = w === k ? 0 : w.startsWith(k) ? 1 : t.name.includes(q) || (k.length >= 4 && w.includes(k)) ? 2 : cho && choOf(w).startsWith(k) ? 3 : -1;
      return { t, i, r: r < 0 ? r : r + (t.sub ? 10 : 0) };
    }).filter(x => x.r >= 0).sort((a, b) => a.r - b.r || a.i - b.i).map(x => x.t);
  }
};
/* 글자 폭 어림(1 = 한글 한 글자). 낱말 단추가 몇 칸을 쓸지 정할 때 씁니다. */
function wbLen(s) { let n = 0; for (const c of String(s)) n += c === ' ' ? 0.3 : /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/.test(c) ? 0.9 : 0.6; return n; }
function wbCell(it, via, span) {
  const st = isStar(it), ok = learned(it), say = it.w + (via ? ', ' + via : '') + (st ? ', 별표' : '') + (ok ? ', 배운 낱말' : '');
  return `<button class="wb-c"${span > 1 ? ` style="grid-column:span ${span}"` : ''} data-id="${esc(it.id)}"${st || ok || via ? ` aria-label="${esc(say)}"` : ''}><b class="one">${esc(it.w)}</b>${via ? `<small class="one">${esc(via)}</small>` : ''}${st ? `<i class="wb-st">${ic('star')}</i>` : ''}${ok ? `<i class="wb-ok">${ic('check')}</i>` : ''}</button>`;
}
/* 낱말 칸: 화면에 들어가는 줄 수만큼만 보여 주고 나머지는 앞뒤 단추로 넘깁니다.
   o: { key 보던 자리 이름, title 늘 보일 제목, min 칸의 가장 좁은 폭, via 낱말마다 덧붙일 글, room() 쓸 수 있는 높이 } */
function wbList(el, list, o) {
  const ROW = 45, HEAD = 48, GAP = 5;
  el.innerHTML = `<div class="wb-h"><b class="one">${esc(o.title || '')}</b><small class="num">${list.length}개</small><span class="wb-pg"><button class="ibtn" data-p="-1" aria-label="앞 낱말">${ic('chevron-left')}</button><span class="num" aria-live="polite"></span><button class="ibtn" data-p="1" aria-label="다음 낱말">${ic('chevron-right')}</button></span></div><div class="wb-g"></div>`;
  const head = $('.wb-h', el), grid = $('.wb-g', el), min = o.min || 88;
  let starts = [0];
  const paint = () => {
    const W = grid.clientWidth || 320, cols = Math.max(2, Math.floor((W + GAP) / (min + GAP))), cw = (W - GAP * (cols - 1)) / cols, room = o.room();
    const span = it => { const v = o.via ? o.via(it) : ''; return Math.min(cols, Math.max(1, Math.ceil((wbLen(it.w) * 15 + (v ? wbLen(v) * 12 + 6 : 0) + (isStar(it) ? 18 : 0) + (learned(it) ? 18 : 0) + 18 + GAP) / (cw + GAP)))); };
    const sp = list.map(span);
    const split = rows => { const a = [0]; let r = 1, c = 0; sp.forEach((s, i) => { if (c + s > cols) { r++; c = 0; } if (r > rows) { a.push(i); r = 1; c = 0; } c += s; }); return a; };
    /* 제목 줄이 없어도 되면(한 쪽에 다 들어가면) 그만큼 줄을 더 씁니다. */
    let rows = Math.max(3, Math.floor((o.title ? room - HEAD : room) / ROW));
    starts = split(rows);
    if (!o.title && starts.length > 1) { rows = Math.max(3, Math.floor((room - HEAD) / ROW)); starts = split(rows); }
    const at = WB.at[o.key] || 0;
    let p = 0;
    starts.forEach((s, i) => { if (s <= at) p = i; });
    const end = p + 1 < starts.length ? starts[p + 1] : list.length;
    head.hidden = !o.title && starts.length < 2;
    $('.wb-pg', head).hidden = starts.length < 2;
    $('.wb-pg .num', head).textContent = `${p + 1}/${starts.length}`;
    $$('[data-p]', head).forEach(b => b.setAttribute('aria-disabled', String(+b.dataset.p < 0 ? p === 0 : p === starts.length - 1)));
    grid.style.setProperty('--c', cols);
    grid.innerHTML = list.slice(starts[p], end).map((it, i) => wbCell(it, o.via ? o.via(it) : '', sp[starts[p] + i])).join('');
    /* 마지막 쪽이 짧아도 아래 칸이 올라오지 않게 높이를 지킵니다. */
    grid.style.minHeight = starts.length > 1 ? rows * ROW - GAP + 'px' : '';
  };
  paint();
  head.onclick = e => {
    const b = e.target.closest('[data-p]'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    const at = WB.at[o.key] || 0; let p = 0;
    starts.forEach((s, i) => { if (s <= at) p = i; });
    WB.at[o.key] = starts[Math.max(0, Math.min(starts.length - 1, p + +b.dataset.p))];
    paint();
  };
  grid.onclick = e => { const c = e.target.closest('.wb-c'); if (c) wordSheet(BY_ID[c.dataset.id]); };
  return paint;
}
const wbNav = () => { const n = $('#nav'); return n ? n.offsetHeight : 65; };
const wbTop = () => { const t = $('#home .top'); return t ? t.offsetHeight : 56; };
const wbView = () => document.documentElement.clientHeight || window.innerHeight;
/* 주제 칸들: 누르면 바로 아래에 낱말이 펼쳐집니다. slot 은 펼친 주제를 기억할 자리(기초, 심화, 찾기)
   o: 배우기 탭처럼 낱말 대신 다른 것을 펼칠 때 { small 작은 글, say 읽어 줄 말, cls, region, onOpen, panel(칸, 주제, 쓸 높이) } */
function wbTopics(el, topics, slot, cls, o) {
  const tile = (t, i) => {
    const pic = t.icn ? `<span class="wt-i wt-gl">${ic(t.icn)}</span>` : themeImg(t.theme, 'wt-i') || `<span class="wt-i wt-gl">${ic('library')}</span>`;
    return `<button class="wt${!t.sub && wbLen(t.name) > 5.6 ? ' long' : ''}${o ? o.cls(t) : ''}" data-k="${esc(t.key)}" id="wt-${slot}-${i}" aria-expanded="false" aria-label="${esc(t.name)}, ${o ? o.say(t) : `낱말 ${t.items.length}개`}">${pic}<span class="wt-t"><b class="one">${esc(t.name)}</b><small class="one num">${o ? o.small(t) : `${t.sub ? esc(t.theme) + ' · ' : ''}${t.items.length}개`}</small></span></button>`;
  };
  el.className = 'wts ' + (cls || '');
  el.innerHTML = topics.map(tile).join('');
  let repaint = null;
  const close = () => { const b = $('.wt[aria-expanded="true"]', el); if (b) { b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-controls'); } const p = $('.wt-p', el); if (p) p.remove(); repaint = null; };
  const openAt = (b, move) => {
    const t = topics.find(x => x.key === b.dataset.k); if (!t) return;
    b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-controls', b.id + 'p');
    const p = document.createElement('div');
    p.className = 'wt-p'; p.id = b.id + 'p'; p.setAttribute('role', 'region'); p.setAttribute('aria-label', t.name + (o ? o.region : ' 낱말'));
    b.after(p);
    const room = () => wbView() - wbTop() - wbNav() - b.offsetHeight - 40;
    repaint = o ? o.panel(p, t, room) : wbList(p, t.items, { key: slot + t.key, min: t.key === 'g:letter' ? 48 : 0, via: t.key === 'g:number' ? wbNum : null, room });
    if (move) reveal(b, p);
  };
  /* 펼친 칸이 아래로 넘칠 때만, 누른 주제가 화면 위에 오도록 옮겨 줍니다. */
  const reveal = (b, p) => {
    const top = wbTop() + 6, bot = wbView() - wbNav() - 6, r1 = b.getBoundingClientRect(), r2 = p.getBoundingClientRect();
    let d = 0;
    if (r1.top < top) d = r1.top - top; else if (r2.bottom > bot) d = Math.min(r2.bottom - bot, r1.top - top);
    if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  el.onclick = e => {
    const b = e.target.closest('.wt'); if (!b) return;
    const was = b.getAttribute('aria-expanded') === 'true';
    close();
    if (was) { delete WB.open[slot]; return; }
    WB.open[slot] = b.dataset.k;
    delete WB.at[slot + b.dataset.k];
    if (o) o.onOpen(topics.find(x => x.key === b.dataset.k));
    openAt(b, true);
  };
  const b0 = WB.open[slot] && $$('.wt', el).find(b => b.dataset.k === WB.open[slot]);
  if (b0) openAt(b0, false);
  return { repaint: () => { if (repaint) repaint(); }, reveal: () => { const b = $('.wt[aria-expanded="true"]', el), p = $('.wt-p', el); if (b && p) reveal(b, p); } };
}
const wbNum = it => it.t.filter(x => x !== it.w).slice(0, 2).join(', ');

function renderWords(m) {
  const wide = (id, key, icn, label) => `<button class="wtl" id="${id}" aria-label="${label}">${actPic(key, icn)}<b class="one">${label}</b></button>`;
  m.innerHTML = `<div class="wbar"><input class="input" id="wQ" type="search" placeholder="낱말이나 주제 찾기" aria-label="낱말이나 주제 찾기" autocomplete="off" enterkeyhint="search">
      <div class="seg" id="wSeg">${WB.SEG.map(([k, t]) => `<button data-g="${k}">${t}</button>`).join('')}</div></div>
    <div id="wList"></div>
    <div class="wtls">${wide('wSpell', 'm-spell', 'list-checks', '지문자로 풀어 보기')}${wide('wNms', 'm-face', 'eye', '표정과 몸짓')}</div>`;
  const box = $('#wList'), qel = $('#wQ');
  let redo = [], lastQ = WB.q;
  const under = el => () => wbView() - (el.getBoundingClientRect().top + window.scrollY) - wbNav() - 8;
  const draw = () => {
    const q = qel.value.trim(), T = WB.topics();
    redo = [];
    if (q !== lastQ) { delete WB.open.find; WB.at.find = 0; WB.all = false; lastQ = q; }
    WB.q = q;
    m.classList.toggle('wb-find', !!q);
    $$('#wSeg button').forEach(b => { const on = b.dataset.g === WB.g; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    if (q) { drawFind(q); return; }
    box.innerHTML = '<div></div>';
    const el = box.firstChild;
    if (WB.g === 'base' || WB.g === 'more') {
      const t = wbTopics(el, T[WB.g], WB.g);
      redo.push(t.repaint);
      if (WB.open[WB.g]) requestAnimationFrame(t.reveal);
      return;
    }
    const list = WB.g === 'star' ? starList() : ITEMS.filter(it => it.g === WB.g);
    if (WB.g === 'star') redo = [draw];
    if (!list.length) { box.innerHTML = '<p class="empty dim">별표 해 둔 낱말이 없어요. 낱말을 열고 별을 누르면 여기에 모여요.</p>'; return; }
    const f = wbList(el, list, { key: 'g:' + WB.g, min: WB.g === 'letter' ? 48 : 0, via: WB.g === 'number' ? wbNum : null, room: under(box) });
    if (WB.g !== 'star') redo.push(f);
  };
  const drawFind = q => {
    const all = WB.find(q), CAP = 6, top = WB.all || all.length <= CAP ? all : all.slice(0, CAP);
    const via = {}, hits = wordSearch(ITEMS, q).map(h => { if (h.via) via[h.it.id] = h.via; return h.it; });
    if (!all.length && !hits.length) {
      const spell = spellOutJamo(q).list.length > 0;
      box.innerHTML = `<div class="empty"><p class="dim">'${esc(q)}' 낱말이나 주제는 아직 없어요.</p>${spell ? `<button class="btn" id="wSpellQ">${ic('list-checks')}<span class="one">지문자로 보기</span></button>` : ''}</div>`;
      if (spell) $('#wSpellQ').onclick = () => spellOutSheet(q);
      return;
    }
    /* 맞는 낱말이 없으면 가장 가까운 주제를 바로 펼쳐 줍니다. */
    if (!hits.length && WB.open.find === undefined) WB.open.find = all[0].key;
    box.innerHTML = `${all.length ? `<div class="wb-h"><b class="one">주제</b><small class="num">${all.length}개</small>${top.length < all.length ? '<button class="btn sm quiet" id="wAll">모두 보기</button>' : ''}</div><div></div>` : ''}${hits.length ? '<div class="wb-hits"></div>' : ''}`;
    if (all.length) redo.push(wbTopics(box.children[1], top, 'find', 'find').repaint);
    if ($('#wAll')) $('#wAll').onclick = () => { WB.all = true; draw(); const b = $$('.wt', box)[CAP]; if (b) b.focus(); };
    if (hits.length) {
      const el = $('.wb-hits', box);
      redo.push(wbList(el, hits, { key: 'find', title: '낱말', via: it => via[it.id] || (it.g === 'number' ? wbNum(it) : ''), room: under(el) }));
    }
  };
  qel.value = WB.q;
  draw();
  qel.oninput = draw;
  $('#wSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; WB.g = b.dataset.g; draw(); };
  $('#wSpell').onclick = () => spellOutSheet();
  $('#wNms').onclick = () => nmsSheet();
  WB.redo = () => { if (box.isConnected) redo.forEach(f => f()); };
}
/* 화면을 돌리거나 창 크기를 바꾸면 한 쪽에 들어가는 낱말과 단원 수를 다시 셉니다. */
window.addEventListener('resize', () => { if (WB.redo && curScreen === 'home' && (tab === 'words' || tab === 'learn')) { cancelAnimationFrame(WB.raf); WB.raf = requestAnimationFrame(WB.redo); } });
