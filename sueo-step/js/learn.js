'use strict';
/* 배우기 탭: 첫 화면은 스크롤 없이 이어서 배우기, 오늘 목표, 랭킹, 오늘의 수어, 네 과정만 보이고, 단원은 과정 안에 접어 둡니다.
   과정을 누르면 주제 칸이 나오고, 주제를 누르면 그 자리에서 단원이 펼쳐집니다(주제 칸은 js/wordbook.js 의 wbTopics 를 같이 씁니다). */
const LN = {
  /* c 열어 둔 과정, g 과정마다 고른 갈래(기초·심화), at 단원을 넘겨 보던 자리 */
  c: '', g: {}, at: {}, memo: {},
  PIC: { letter: ['m-spell', 'list-checks'], number: ['m-num', 'hash'], word: ['m-theme', 'library'], talk: ['', 'users'] },
  pic(c) { return c.id === 'talk' ? themeImg('상황별 대화', 'act-pic') : actPic(...(LN.PIC[c.id] || ['', 'library'])); },
  cur() { return COURSES.find(c => c.id === LN.c); },
  /* 과정의 주제들. 낱말장의 심화 주제는 여기서도 심화 칸에 둡니다. */
  topics(c) {
    if (LN.memo[c.id]) return LN.memo[c.id];
    const all = [], big = new Set(WB.topics().more.map(t => t.name));
    c.units.forEach(u => {
      if (!u.theme) return;
      let t = all.find(x => x.name === u.theme);
      if (!t) { t = { key: 'c:' + c.id + ':' + u.theme, name: u.theme, theme: u.theme, items: [] }; all.push(t); }
      t.items.push(u);
    });
    LN.memo[c.id] = { all, base: all.filter(t => !big.has(t.name)), more: all.filter(t => big.has(t.name)) };
    return LN.memo[c.id];
  },
  open(id) {
    LN.c = id; LN.at = {};
    ['base', 'more', 'all'].forEach(g => delete WB.open['ln-' + id + '-' + g]);
    delete LN.g[id];
    try { history.pushState({ s: 'course' }, ''); } catch (e) { /* 뒤로 가기 단추만 못 씀 */ }
    renderHome(); window.scrollTo(0, 0);
  },
  close() {
    LN.c = '';
    if (history.state && history.state.s === 'course') { try { history.back(); } catch (e) { /* 그대로 */ } }
    renderHome(); window.scrollTo(0, 0);
  }
};
const lnDone = l => l.filter(unitDone).length;
function renderLearn(m) {
  const c = LN.cur();
  if (c) renderCourse(m, c); else renderLearnTop(m);
}
function renderLearnTop(m) {
  const nx = nextUnit(), st = streak(), done = P.days.includes(dayStr()), full = todayCount() >= goal();
  const nc = nx && COURSES.find(c => c.units.includes(nx));
  const nIc = nx && (themeImg(nx.theme, 'hero-ic') || `<span class="hero-ic hero-gl">${esc(nx.spell ? nx.spell[0].slice(0, 1) : (nx.words || [nx.name.slice(0, 1)])[0])}</span>`);
  m.classList.add('ln');
  m.innerHTML = `<div class="ln-col">${nx ? `<div class="card hero">
      <div class="hero-h">${nIc}<div class="grow"><span class="hero-k one"><span class="hero-kx">이어서 배우기 · </span>${esc(nc.name)} ${nc.units.indexOf(nx) + 1}단원</span><b class="hero-t one">${esc(nx.name)}</b><span class="dim one">${esc(unitPreview(nx))}</span></div></div>
      <button class="btn pri lg" id="goNext">${ic('play')}<span class="one">시작하기</span></button>
    </div>` : '<div class="card hero"><b class="hero-t one">모든 단원을 마쳤어요</b><p class="dim">복습으로 익혀 두세요.</p></div>'}
    <div class="today card">
      <div class="today-h"><b class="one">오늘 목표 ${Math.min(todayCount(), goal())}/${goal()} 레슨</b><span class="dim one">${full ? `목표 달성 · 연속 ${st}일째` : done ? `연속 ${st}일째 공부하고 있어요` : st ? `연속 ${st}일째, 이어 가요` : '레슨을 마치면 채워져요'}</span></div>
      <div class="goal-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round((todayCount() / goal()) * 100))}%"></i></div>
      <div class="today-w"><div class="week">${weekDots()}</div><button class="btn sm" id="goRec">${ic('calendar-check')}<span class="one">내 기록</span></button></div>
    </div></div>
    <div class="ln-col"><div class="ln-duo">${Rk.card()}
      <button class="card act" id="goToday">${actPic('m-today', 'sparkles')}<span class="act-t"><span class="dim one">오늘의 수어</span><b class="one">${esc(todayWord().w)}</b></span><span class="tw-go one">영상 보기</span>${ic('chevron-right')}</button></div>
    <div class="ln-cs" id="lnCs">${COURSES.map(c => { const d = lnDone(c.units), n = c.units.length; return `<button class="card ln-c" data-c="${c.id}" aria-label="${esc(c.name)}, ${n}단원 가운데 ${d}단원 마침">${LN.pic(c)}<span class="ln-ct"><b class="one">${esc(c.name)}</b><small class="one num">${d === n ? ic('check') : ''}${d}/${n}단원</small><span class="goal-bar"><i style="width:${d ? Math.max(4, Math.round(d / n * 100)) : 0}%"></i></span></span></button>`; }).join('')}</div></div>`;
  if (nx) $('#goNext').onclick = () => Lesson.start(nx);
  $('#goRec').onclick = () => show('rec');
  $('#goToday').onclick = () => wordSheet(todayWord());
  $('#lnCs').onclick = e => { const b = e.target.closest('.ln-c'); if (b) LN.open(b.dataset.c); };
  Rk.bind(); Rk.probe(); Rk.peek();
}
/* 과정 하나: 주제 칸(접힘). 주제가 없는 과정(지문자, 지숫자)은 단원을 바로 놓습니다. 이 과정에서 다음에 할 단원과 그 주제에는 색 테두리를 둡니다. */
function renderCourse(m, c) {
  const T = LN.topics(c), nx = c.units.find(u => !unitDone(u)), two = T.base.length > 0 && T.more.length > 0;
  if (two && !LN.g[c.id]) LN.g[c.id] = nx && T.more.some(t => t.items.includes(nx)) ? 'more' : 'base';
  m.classList.add('lnc');
  m.innerHTML = `<div class="lnc-h"><button class="ibtn" id="lnBack" aria-label="배우기 첫 화면으로">${ic('chevron-left')}</button><h2 class="one">${esc(c.name)}</h2><small class="num one">${lnDone(c.units)}/${c.units.length}단원</small>${two ? `<div class="seg" id="lnSeg"><button data-g="base">기초</button><button data-g="more">심화</button></div>` : ''}</div><div id="lnList"></div>`;
  const box = $('#lnList');
  let redo = null;
  const draw = first => {
    const g = two ? LN.g[c.id] : 'all', L = T[g];
    if (two) $$('#lnSeg button').forEach(b => { const on = b.dataset.g === g; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    box.innerHTML = '<div></div>';
    const el = box.firstChild;
    if (!L.length) { redo = lnUnits(el, c, c.units, nx, 'all', () => wbView() - (box.getBoundingClientRect().top + window.scrollY) - wbNav() - 8); return; }
    const slot = 'ln-' + c.id + '-' + g;
    const t = wbTopics(el, L, slot, c.id === 'word' ? 'lnt' : 'find lnt', {
      cls: x => x.items.includes(nx) ? ' next' : '',
      say: x => `단원 ${x.items.length}개 가운데 ${lnDone(x.items)}개 마침${x.items.includes(nx) ? ', 다음에 할 주제' : ''}`,
      small: x => { const d = lnDone(x.items); return `${d === x.items.length ? ic('check') : ''}${d}/${x.items.length}`; },
      region: ' 단원',
      onOpen: x => { delete LN.at[x.key]; },
      panel: (p, x, room) => lnUnits(p, c, x.items, nx, x.key, room)
    });
    redo = t.repaint;
    if (first && WB.open[slot]) requestAnimationFrame(t.reveal);
  };
  draw(true);
  $('#lnBack').onclick = () => LN.close();
  if (two) $('#lnSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; LN.g[c.id] = b.dataset.g; draw(true); };
  WB.redo = () => { if (box.isConnected && redo) redo(); };
}
/* 단원 칸: 화면에 들어가는 만큼만 보이고 앞뒤 단추로 넘깁니다. 처음에는 아직 안 한 첫 단원이 있는 쪽을 엽니다. */
function lnUnits(el, c, list, nx, key, room) {
  const ROW = 55, HEAD = 48, GAP = 5;
  el.innerHTML = `<div class="wb-h"><small class="num">${lnDone(list)}/${list.length}단원 마침</small><span class="wb-pg"><button class="ibtn" data-p="-1" aria-label="앞 단원">${ic('chevron-left')}</button><span class="num" aria-live="polite"></span><button class="ibtn" data-p="1" aria-label="다음 단원">${ic('chevron-right')}</button></span></div><div class="ln-g"></div>`;
  const head = $('.wb-h', el), grid = $('.ln-g', el), no = new Map(c.units.map((u, i) => [u, i + 1]));
  let starts = [0];
  const pageOf = () => { const at = LN.at[key] === undefined ? Math.max(0, list.findIndex(u => !unitDone(u))) : LN.at[key]; let p = 0; starts.forEach((s, i) => { if (s <= at) p = i; }); return p; };
  const paint = () => {
    const W = grid.clientWidth || 310, cols = Math.max(2, Math.floor((W + GAP) / (140 + GAP))), cw = (W - GAP * (cols - 1)) / cols;
    const sp = list.map(u => Math.min(cols, Math.max(1, Math.ceil((wbLen(u.name) * 14 + 50 + GAP) / (cw + GAP)))));
    const split = rows => { const a = [0]; let r = 1, n = 0; sp.forEach((s, i) => { if (n + s > cols) { r++; n = 0; } if (r > rows) { a.push(i); r = 1; n = 0; } n += s; }); return a; };
    let rows = Math.max(2, Math.floor(room() / ROW));
    starts = split(rows);
    if (starts.length > 1) { rows = Math.max(2, Math.floor((room() - HEAD) / ROW)); starts = split(rows); }
    const p = pageOf(), end = p + 1 < starts.length ? starts[p + 1] : list.length;
    head.hidden = starts.length < 2;
    $('.wb-pg .num', head).textContent = `${p + 1}/${starts.length}`;
    $$('[data-p]', head).forEach(b => b.setAttribute('aria-disabled', String(+b.dataset.p < 0 ? p === 0 : p === starts.length - 1)));
    grid.style.setProperty('--c', cols);
    grid.innerHTML = list.slice(starts[p], end).map((u, i) => {
      const d = unitDone(u), s = sp[starts[p] + i], n = no.get(u);
      return `<button class="ln-u${d ? ' done' : ''}${u === nx ? ' next' : ''}"${s > 1 ? ` style="grid-column:span ${s}"` : ''} data-u="${u.id}" aria-label="${n}단원 ${esc(u.name)}${d ? ', 마침' : u === nx ? ', 다음에 할 단원' : ''}"><span class="ln-n num">${d ? ic('check') : n}</span><span class="ln-ut"><b class="one">${esc(u.name)}</b><small class="one">${esc(unitPreview(u))}</small></span></button>`;
    }).join('');
    grid.style.minHeight = starts.length > 1 ? rows * ROW - GAP + 'px' : '';
  };
  paint();
  head.onclick = e => {
    const b = e.target.closest('[data-p]'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    LN.at[key] = starts[Math.max(0, Math.min(starts.length - 1, pageOf() + +b.dataset.p))];
    paint();
  };
  grid.onclick = e => { const b = e.target.closest('.ln-u'); if (b) { delete LN.at[key]; Lesson.start(ALL_UNITS.find(u => u.id === b.dataset.u)); } };
  return paint;
}
