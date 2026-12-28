'use strict';
/* 이펙트: 묶음 고르기와 하나씩 고치기 */
const FXP = { view: '', tab: '', group: '', cur: 0, q: null };
/* 이펙트 갈래마다 페달 색이 다르다 */
const PEDAL = { '울림': 'blue', '메아리': 'purple', '음색': 'yellow', '음량': 'red', '움직임': 'teal', '거칠기': 'orange', '소리 바꾸기': 'pink' };
const mine = () => prefGet('mine', []);
const favs = () => prefGet('fav', []);
const presetOf = (id) => PRESETS.find((p) => p.id === id) || mine().find((p) => p.id === id);

/* 트랙 화면을 덮는 창. full 이면 위쪽 탭과 아래 단추 줄도 가린다 */
function openPanel(kind, full, body) {
  setTab('track'); $('mixer').hidden = true; $('mixBtn').classList.remove('on'); if (app.mode) setMode('');
  app.clip = 0; app.panel = kind;
  const p = $('panel'); p.hidden = false; p.className = 'p-' + kind; p.replaceChildren(...body.filter(Boolean));
  document.body.classList.toggle('full', !!full); $('trackFx').classList.toggle('on', kind === 'fx'); showClipbar();
}
function closePanel() {
  if (!app.panel) return;
  app.panel = ''; $('panel').hidden = true; $('panel').replaceChildren(); document.body.classList.remove('full'); $('trackFx').classList.remove('on');
  if (app.song) { showClipbar(); renderHeads(); redraw(); }
}
function refreshPanel() { if (app.panel === 'fx') openFx(1); else if (app.panel === 'edit') openEditor(1); else if (app.panel === 'drum') openDrum(1); }

function cover(p, on, pick) {
  const fav = favs().includes(p.id);
  return h('div.cv' + (on ? '.on' : ''), null, h('button.pic' + (on ? '.on' : ''), { ariaLabel: p.name, ariaPressed: on, onclick: pick }, h('img', { src: presetImg(p), alt: '', draggable: false, loading: 'lazy' }), h('b.one', null, p.name)),
    h('button.cvs' + (fav ? '.on' : ''), { html: ic('star'), ariaLabel: p.name + ' 즐겨찾기', ariaPressed: fav, onclick: () => { const f = favs(); prefSet('fav', fav ? f.filter((x) => x !== p.id) : f.concat(p.id)); openFx(1); } }),
    p.mine ? h('button.cvm', { html: ic('ellipsis-vertical'), ariaLabel: p.name + ' 메뉴', onclick: () => mineSheet(p) }) : null);
}
/* 이펙트 하나. 누르면 지금 걸린 것 뒤에 더하고, 걸려 있는 것을 다시 누르면 뺀다 */
function fxTile(f) {
  const t = cur(), on = t.chain.some((x) => x.id === f.id);
  return picBtn('fx/' + f.id, f.name, () => {
    if (on) { t.chain = t.chain.filter((x) => x.id !== f.id); touched(t); commit(); toast(f.name + ' 이펙트를 뺐습니다.', { act: '되돌리기', run: () => travel(-1) }); }
    else { addFx(f.id); if (!app.playing && !app.rec && t.clips.length) startPlay(); }
    openFx(1);
  }, on);
}
function applyPreset(p) {
  const t = cur();
  t.chain = chainFrom(app.song, p.c); t.mix = p.mix == null ? 1 : p.mix; t.pid = p.id; t.preset = p.name; t.mod = false;
  commit(); openFx(1);
  if (!app.playing && !app.rec && t.clips.length) startPlay();
}
function mineSheet(p) {
  const put = (l) => { prefSet('mine', l); openFx(1); };
  sheet(p.name, h('div.list', null,
    rowBtn('pencil', '이름 바꾸기', '', async () => { closeSheet(); const n = await ask('묶음 이름', p.name); if (n) put(mine().map((x) => x.id === p.id ? Object.assign(x, { name: n }) : x)); }),
    rowBtn('trash-2', '묶음 지우기', '', () => { closeSheet(); const l = mine(); put(l.filter((x) => x.id !== p.id)); toast('묶음을 지웠습니다.', { act: '되돌리기', run: () => put(l) }); }, 'danger')));
}

function openFx(keep) {
  const t = cur(), box = document.querySelector('.p-fx .fxgrid'), y = keep && box ? box.scrollTop : 0, tx = keep && document.querySelector('.fxtabs') ? document.querySelector('.fxtabs').scrollLeft : null;
  if (!FXP.view) FXP.view = prefGet('fxview', 'sets'); if (!FXP.tab) FXP.tab = prefGet('fxtab', 'flute'); if (!FXP.group) FXP.group = FX_GROUPS[0];
  if (!keep) FXP.q = null;
  const sets = FXP.view === 'sets', clear = () => { t.chain = []; t.pid = t.preset = ''; t.mod = false; commit(); openFx(1); };
  const cards = (l) => l.map((p) => cover(p, t.pid === p.id && t.chain.length > 0, () => applyPreset(p)));
  let body;
  if (FXP.q != null) body = h('div.fxgrid');
  else if (!sets) body = h('div.fxgrid', null, h('div.pics.p3', null, FXS.filter((f) => f.g === FXP.group).map(fxTile)));
  else {
    const l = FXP.tab === 'fav' ? favs().map(presetOf).filter(Boolean) : FXP.tab === 'mine' ? mine() : PRESETS.filter((p) => p.cat === FXP.tab);
    body = l.length || !['fav', 'mine'].includes(FXP.tab) ? h('div.fxgrid', null, h('div.pics', null, cards(l), h('div.cv', null, picBtn('none', '이펙트 없음', clear, !t.chain.length))))
      : h('div.fxgrid.void', null, h('p', null, FXP.tab === 'fav' ? '묶음 그림의 별을 누르면 여기에 모입니다.' : '이펙트를 고른 뒤 값 바꾸기의 메뉴에서 저장하면 여기에 모입니다.'));
  }
  const view = (id, label) => h('button' + (FXP.view === id ? '.on' : ''), { ariaPressed: FXP.view === id, onclick: () => { FXP.view = id; FXP.q = null; prefSet('fxview', id); openFx(1); } }, label);
  const tab = (id, label) => h('button' + (FXP.tab === id ? '.on' : ''), { ariaLabel: id === 'fav' ? '즐겨찾기' : label, onclick: () => { FXP.tab = id; prefSet('fxtab', id); openFx(1); } }, id === 'fav' ? h('i', { html: ic('star') }) : label);
  const find = h('button.ibtn', { html: ic(FXP.q == null ? 'search' : 'x'), ariaLabel: FXP.q == null ? '이름으로 찾기' : '찾기 닫기', onclick: () => { FXP.q = FXP.q == null ? '' : null; openFx(1); const i = $('fxq'); if (i) i.focus(); } });
  const tabs = sets ? [CATS.map(([k, n]) => tab(k, n)), tab('mine', '내 묶음'), tab('fav')] : FX_GROUPS.map((g) => h('button' + (FXP.group === g ? '.on' : ''), { onclick: () => { FXP.group = g; openFx(1); } }, g));
  openPanel('fx', false, [
    h('div.banner', null, h('img.bk', { src: trackImg(t), alt: '' }), h('img', { src: trackImg(t), alt: '', draggable: false }),
      h('div', null, h('span.one', null, t.name), h('b.one', null, t.preset || (t.chain.length ? '내가 고른 이펙트' : '이펙트 없음')), h('span.one', null, t.chain.length ? t.chain.map((x) => fxOf(x.id).name).join(' + ') : '아래에서 골라 보세요'),
        t.chain.length ? h('div.bgo', null, h('button.btn.sm.pri', { onclick: () => openEditor() }, '값 바꾸기'), h('button.btn.sm', { onclick: () => { clear(); toast('이펙트를 모두 뺐습니다.', { act: '되돌리기', run: () => travel(-1) }); } }, '모두 빼기')) : null),
      h('button.ibtn.bx', { html: ic('x'), ariaLabel: '닫기', onclick: closePanel })),
    h('div.sw2', null, view('sets', '추천 묶음 ' + PRESETS.length), view('all', '이펙트 ' + FXS.length)),
    FXP.q == null ? h('div.tabrow', null, h('div.fxtabs', null, tabs), find) : h('div.tabrow', null, searchBar(body, cards), find), body,
  ]);
  const nb = document.querySelector('.p-fx .fxgrid'); if (nb) nb.scrollTop = y;
  const tb = document.querySelector('.fxtabs'); if (tb) { if (tx != null) tb.scrollLeft = tx; const o = tb.querySelector('.on'); if (o) o.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }
}
function searchBar(body, cards) {
  const run = () => {
    const q = i.value.trim(); FXP.q = q; const hit = (...a) => !q || a.some((x) => x && x.replace(/\s/g, '').includes(q.replace(/\s/g, '')));
    const ps = PRESETS.concat(mine()).filter((p) => hit(p.name, p.cat && CATS.find((c) => c[0] === p.cat)[1])), fs = FXS.filter((f) => hit(f.name, f.hint, f.g));
    body.replaceChildren(ps.length ? h('div.pics', null, cards(ps)) : '', fs.length ? h('h3', null, '이펙트 하나씩') : '', fs.length ? h('div.pics.p3', null, fs.map(fxTile)) : '', ps.length || fs.length ? '' : h('p.note', null, '찾는 이름이 없습니다. 울림, 메아리, 라디오처럼 짧게 적어 보세요.'));
  };
  const i = h('input.input', { id: 'fxq', value: FXP.q || '', placeholder: '이름으로 찾기', enterKeyHint: 'search', oninput: run });
  setTimeout(run, 0); return h('div.fxq', null, i);
}

function touched(t) { t.mod = true; if (!t.preset) t.preset = ''; }
function addFx(id) { const t = cur(), x = newFx(app.song, id); t.chain.push(x); FXP.cur = x.u; touched(t); commit(); }
function addFxSheet() {
  const go = h('div.chips.jump', null, FX_GROUPS.map((g, i) => h('button.chip', { onclick: () => document.querySelectorAll('.sheet .fxg')[i].scrollIntoView({ block: 'start' }) }, g)));
  sheet('이펙트 더하기', [go].concat(FX_GROUPS.map((g) => h('div.fxg', null, h('h3', null, g), h('div.pics.p3', null, FXS.filter((f) => f.g === g).map((f) => picBtn('fx/' + f.id, f.name, () => { closeSheet(); addFx(f.id); openEditor(1); const t = document.querySelector('.tiles'); if (t) t.scrollLeft = 1e5; if (!app.playing && !app.rec && cur().clips.length) startPlay(); })))))));
}
const irName = (x) => (IRS.find((i) => i[0] === x.ir) || [])[1] || x.irn || '불러온 울림';

/* 이펙트를 이은 줄과 값 */
function openEditor(keep) {
  const t = cur(), old = keep && document.querySelector('.p-edit .pbody'), y = old ? old.scrollTop : 0, tl = keep && document.querySelector('.tiles') ? document.querySelector('.tiles').scrollLeft : 0;
  let x = t.chain.find((q) => q.u === FXP.cur); if (!x && !['clean', 'tune'].includes(FXP.cur)) { x = t.chain[0]; FXP.cur = x ? x.u : 0; }
  const tile = (id, name, on, col) => h('button.tile' + (FXP.cur === id ? '.sel' : '') + (on ? '' : '.off'), { onclick: () => { FXP.cur = id; openEditor(1); } }, h('i', null, h('img', { src: 'img/part/pedal-' + col + '.webp', alt: '', draggable: false }), h('u')), h('span.one', null, name));
  const c = t.clean && t.clean.on, u = t.tune && t.tune.on;
  let card;
  if (FXP.cur === 'clean') card = cleanCard(t); else if (FXP.cur === 'tune') card = tuneCard(t);
  else if (x) card = fxCard(t, x); else card = h('p.note.mid', null, '더하기를 눌러 이펙트를 이어 보세요. 왼쪽에서 오른쪽 순서로 소리가 지나갑니다.');
  const mv = h('b.vb', null, pct(t.mix));
  openPanel('edit', true, [
    h('div.top', null, h('button.ibtn', { html: ic('arrow-left'), ariaLabel: '뒤로', onclick: () => openFx() }), h('div.title', null, h('b.one', null, t.preset || '새 이펙트'), h('small.one', null, t.name + (t.mod && t.preset ? ' · 고침' : ''))),
      h('button.ibtn' + (app.set.monitor ? '.hot' : ''), { html: ic('headphones'), ariaLabel: '듣기', onclick: async () => { await toggleListen(); openEditor(1); } }), h('button.ibtn', { html: ic('ellipsis-vertical'), ariaLabel: '메뉴', onclick: editMenu })),
    h('div.pbody', null,
      h('div.mixrow', null, h('span', null, '섞는 정도'), bareRange({ min: 0, max: 1, step: 0.01, value: t.mix, label: '섞는 정도', input: (v) => { t.mix = v; mv.textContent = pct(v); pushSoon(); }, change: () => { touched(t); commit(1); } }), mv),
      h('div.tilerow', null, h('div.tiles', null, tile('clean', '잡음 줄이기', c, 'white'), tile('tune', '음정 보정', u, 'black'), t.chain.map((q) => tile(q.u, fxOf(q.id).name, q.on, PEDAL[fxOf(q.id).g])), h('button.tile.tadd', { ariaLabel: '이펙트 더하기', onclick: addFxSheet }, h('i', { html: ic('plus') }), h('span.one', null, '더하기')))),
      card),
  ]);
  document.querySelector('.p-edit .pbody').scrollTop = y;
  // 페달은 꾹 누른 채 끌어 순서를 바꾼다. 앞의 잡음 줄이기와 음정 보정은 늘 먼저 지난다
  const PD = [...document.querySelectorAll('.tiles .tile')].slice(2, -1), row = document.querySelector('.tiles');
  PD.forEach((el) => dragSort(el, el, () => PD, () => row.scrollWidth > row.clientWidth ? row : row.parentNode, (i, j) => { const q = t.chain[i]; if (cur() !== t || !q) return; t.chain.splice(i, 1); t.chain.splice(j, 0, q); FXP.cur = q.u; touched(t); commit(); openEditor(1); }));
  if (PD.length > 1) tip('pedal', '페달을 꾹 누른 채 끌면 순서가 바뀝니다.');
  const T = document.querySelector('.tiles'); T.scrollLeft = tl; const s = T.querySelector('.sel'); if (s) { const a = s.offsetLeft - T.offsetLeft, b = a + s.offsetWidth; if (a < T.scrollLeft) T.scrollLeft = a - 8; else if (b > T.scrollLeft + T.clientWidth) T.scrollLeft = b - T.clientWidth + 8; const R = T.parentNode; R.scrollTop = Math.max(0, s.offsetTop - R.offsetTop + s.offsetHeight + 8 - R.clientHeight); }
}
function editMenu() {
  const t = cur(), m = mine().find((p) => p.id === t.pid), base = t.pid && presetOf(t.pid);
  const save = async (over) => {
    closeSheet();
    if (over) { prefSet('mine', mine().map((p) => p.id === m.id ? Object.assign(p, { mix: t.mix, c: chainPack(t.chain) }) : p)); t.mod = false; commit(1); openEditor(1); toast('묶음에 저장했습니다.'); return; }
    const n = await ask('묶음 이름', t.preset ? t.preset + ' 2' : '내 이펙트', '저장'); if (!n) return;
    const p = { id: 'm' + Date.now().toString(36), name: n, mine: 1, mix: t.mix, c: chainPack(t.chain) };
    prefSet('mine', mine().concat(p)); t.pid = p.id; t.preset = n; t.mod = false; commit(1); openEditor(1); toast('내 묶음에 저장했습니다.');
  };
  sheet('이펙트 묶음', h('div.list', null,
    m && t.mod ? rowBtn('save', '저장', m.name, () => save(true)) : null,
    t.chain.length ? rowBtn('copy', '새 이름으로 저장', '', () => save(false)) : null,
    base && t.mod ? rowBtn('rotate-ccw', '고치기 전으로', '', () => { closeSheet(); t.chain = chainFrom(app.song, base.c); t.mix = base.mix == null ? 1 : base.mix; t.mod = false; commit(); openEditor(1); }) : null,
    t.chain.length ? rowBtn('trash-2', '이펙트 모두 빼기', '', () => { closeSheet(); t.chain = []; t.pid = t.preset = ''; t.mod = false; commit(); openEditor(1); toast('이펙트를 모두 뺐습니다.', { act: '되돌리기', run: () => travel(-1) }); }, 'danger') : null));
}
function fxCard(t, x) {
  const f = fxOf(x.id), i = t.chain.indexOf(x);
  const move = (d) => { t.chain.splice(i, 1); t.chain.splice(i + d, 0, x); touched(t); commit(); openEditor(1); };
  const set = (k) => (v) => { x.v[k] = v; pushSoon(); }, done = () => { touched(t); commit(1); };
  const val = (q) => x.v[q.k] == null ? q.def : x.v[q.k], ps = f.p.filter((q) => q.k);
  const picks = ps.filter((q) => q.beat || q.opts).map((q) => h('div.field', null, h('span', null, q.name + (q.beat ? ' (박자에 맞춤)' : '')), seg(q.beat ? BEATS : q.opts, val(q), (v) => { x.v[q.k] = v; done(); })));
  const dials = ps.filter((q) => !q.beat && !q.opts).map((q) => dial(q.name, { min: q.min, max: q.max, step: q.step, value: val(q), def: q.def, fmt: q.fmt, input: set(q.k), change: done }));
  return h('div.pedal.' + PEDAL[f.g] + (x.on ? '' : '.off'), { style: 'border-image-source:url("img/part/body-' + PEDAL[f.g] + '.webp")' },
    h('div.ptop', null, h('button.ibtn', { html: ic('arrow-left'), ariaLabel: '앞으로 옮기기', disabled: i === 0, onclick: () => move(-1) }), h('button.ibtn.flip', { html: ic('arrow-left'), ariaLabel: '뒤로 옮기기', disabled: i === t.chain.length - 1, onclick: () => move(1) }), h('i.grow'),
      h('button.ibtn', { html: ic('trash-2'), ariaLabel: f.name + ' 빼기', onclick: () => { t.chain.splice(i, 1); FXP.cur = (t.chain[i] || t.chain[i - 1] || { u: 0 }).u; touched(t); commit(); openEditor(1); toast(f.name + ' 이펙트를 뺐습니다.', { act: '되돌리기', run: () => travel(-1) }); } })),
    f.ir ? h('button.pickrow', { onclick: () => irSheet(t, x) }, h('span', null, '공간'), h('b.one', null, irName(x)), h('i', { html: ic('chevron-right') })) : null,
    f.bars ? eqBars(f, x, done) : [dials.length ? h('div.dials' + (dials.length === 4 || dials.length === 2 ? '.d2' : ''), null, dials) : null, picks],
    h('div.plate', null, h('div.grow', null, h('b.one', null, f.name), h('small', null, f.hint)), h('i.led' + (x.on ? '.on' : '')),
      h('button.foot', { ariaLabel: f.name + (x.on ? ' 끄기' : ' 켜기'), ariaPressed: x.on, onclick: () => { x.on = !x.on; touched(t); commit(); openEditor(1); } })));
}
/* 돌리는 손잡이. 위아래나 옆으로 밀고, 두 번 누르면 처음 값으로 돌아간다 */
function dial(name, o) {
  let v = o.value, st = null, tap = 0; const out = h('span.num'), k = h('i'), el = h('button.dial', { ariaLabel: name, role: 'slider' }, k);
  const show = () => { const p = (v - o.min) / (o.max - o.min); el.style.setProperty('--a', p * 270 - 135 + 'deg'); el.style.setProperty('--p', p); out.textContent = o.fmt ? o.fmt(v) : String(v); el.setAttribute('aria-valuetext', out.textContent); };
  const put = (n) => { n = clamp(o.min + Math.round((n - o.min) / o.step) * o.step, o.min, o.max); n = +n.toFixed(4); if (n === v) return; v = n; show(); o.input(v); };
  el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); st = { x: e.clientX, y: e.clientY, v }; const n = performance.now(); if (n - tap < 320 && o.def != null) { put(o.def); o.change(); st = null; } tap = n; };
  el.onpointermove = (e) => { if (!st) return; const d = e.clientX - st.x - (e.clientY - st.y); if (Math.abs(d) > 3) st.m = 1; if (!st.m) return; tap = 0; put(st.v + d / 200 * (o.max - o.min)); };
  el.onpointerup = el.onpointercancel = () => { if (st && st.m) o.change(); st = null; };
  el.onkeydown = (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); put(v + d * o.step); o.change(); } };
  show(); return h('div.dl', null, el, h('b.one', null, name), out);
}
/* 세로 막대 여덟 개로 고치는 이퀄라이저 */
function eqBars(f, x, done) {
  return h('div.eqb', null, f.p.map((q) => {
    let v = x.v[q.k] || 0; const n = h('b.num'), i = h('i'), bar = h('div.eqt', { role: 'slider', ariaLabel: q.name + 'Hz' }, i);
    const show = () => { n.textContent = (v > 0 ? '+' : '') + v; i.style.bottom = (v + 12) / 24 * 100 + '%'; bar.style.setProperty('--b', Math.min(v, 0) / 24 * 100 + 50 + '%'); bar.style.setProperty('--h', Math.abs(v) / 24 * 100 + '%'); };
    const at = (e) => { const r = bar.getBoundingClientRect(); v = clamp(Math.round(((1 - (e.clientY - r.top) / r.height) * 24 - 12) * 2) / 2, -12, 12); if (Math.abs(v) < 0.8) v = 0; x.v[q.k] = v; show(); pushSoon(); };
    bar.onpointerdown = (e) => { bar.setPointerCapture(e.pointerId); at(e); }; bar.onpointermove = (e) => { if (e.buttons) at(e); }; bar.onpointerup = done;
    show(); return h('div', null, n, bar, h('span', null, q.name));
  }));
}

/* 실제 공간의 울림 고르기와 불러오기 */
function irSheet(t, x) {
  const own = prefGet('irs', []);
  const pick = (ir, irn) => { x.ir = ir; if (irn) x.irn = irn; else delete x.irn; touched(t); commit(); openEditor(1); closeSheet(); if (!app.playing && !app.rec && t.clips.length) startPlay(); };
  const row = (ir, n, irn) => h('div.irr', null, h('button.one' + (x.ir === ir ? '.on' : ''), { onclick: () => pick(ir, irn) }, n), irn ? h('button.ibtn', { html: ic('trash-2'), ariaLabel: n + ' 지우기', onclick: () => { prefSet('irs', own.filter((o) => o.file !== ir)); if (x.ir === ir) { x.ir = IRS[0][0]; delete x.irn; commit(); openEditor(1); } irSheet(t, x); } }) : x.ir === ir ? h('i', { html: ic('check') }) : null);
  sheet('공간 고르기', [
    own.length ? h('div.list', null, h('h3', null, '불러온 울림'), own.map((o) => row(o.file, o.name, o.name))) : null,
    h('div.list', null, h('h3', null, '실제로 재어 온 공간'), IRS.map(([f, n]) => row(f, n))),
    h('div.two', null, h('button.btn', { html: ic('folder-open') + '파일 불러오기', onclick: async () => {
      let r; try { r = await call('pickIr'); } catch (e) { toast(e.message, { err: 1 }); return; }
      const ok = (r || []).filter((o) => o.file); if (ok.length) { prefSet('irs', prefGet('irs', []).concat(ok.map((o) => ({ file: o.file, name: o.name })))); toast('울림 ' + ok.length + '개를 불러왔습니다.'); pick(ok[0].file, ok[0].name); } else if (r && r.length) toast('울림 파일로 읽지 못했습니다. wav 파일이나 zip 파일을 골라 주세요.', { err: 1, ms: 5000 });
    } }), h('button.btn', { html: ic('external-link') + '더 찾아보기', onclick: () => Nat.openLibrary() })),
    h('p.note', null, '더 찾아보기를 누르면 영국 요크 대학교의 무료 울림 자료실이 열립니다. 내려받은 파일을 여기서 불러오면 됩니다.'),
  ]);
}

/* 시간이 걸리는 두 가지: 값을 고르고 적용을 누르면 새 소리를 만들어 바꿔 끼운다. 원래 녹음은 그대로 남는다 */
async function applySlow() { closeSheet(); commit(); const ok = await runNeeds(); if (!ok) travel(-1); else if (!app.playing && !app.rec && cur().clips.length) startPlay(); refreshPanel(); }
function cleanCard(t) {
  const c = Object.assign({ on: false, mode: 0, amount: 0.7 }, t.clean);
  return h('div.card', null,
    h('div.cardh', null, h('b.one', null, '잡음 줄이기'), c.on ? h('button.btn.sm', { onclick: () => { t.clean = Object.assign(c, { on: false }); commit(); runNeeds(); refreshPanel(); } }, '끄기') : null),
    h('p.note', null, '웅 하는 소리, 선풍기 소리처럼 계속 나는 배경 소리를 줄입니다. 원래 녹음은 그대로 남습니다.'),
    h('div.field', null, h('span', null, '어떤 소리인가요'), seg([[0, '악기·노래'], [1, '사람 말소리']], c.mode, (v) => { c.mode = v; })),
    slider('세기', { min: 0.2, max: 1, step: 0.1, value: c.amount, fmt: pct, input: (v) => { c.amount = v; } }),
    h('button.btn.pri.wide', { onclick: () => { if (!t.clips.length) { toast('먼저 이 트랙에 녹음해 주세요.'); return; } t.clean = Object.assign(c, { on: true }); applySlow(); } }, c.on ? '다시 적용' : '적용'));
}
function tuneCard(t) {
  const s = app.song, u = Object.assign({ on: false, key: s.key, scale: s.scale, amount: 0.7, robot: false }, t.tune);
  return h('div.card', null,
    h('div.cardh', null, h('b.one', null, '음정 보정'), u.on ? h('button.btn.sm', { onclick: () => { t.tune = Object.assign(u, { on: false }); commit(); runNeeds(); closeSheet(); refreshPanel(); } }, '끄기') : null),
    h('p.note', null, '어긋난 음을 가까운 음으로 당깁니다. 떨림과 꺾는 음은 남깁니다. 한 번에 한 음만 나는 소리(팬플룻, 노래)에 맞습니다.'),
    h('div.field', null, h('span', null, '곡의 조'), keyGrid(u, () => {})),
    seg(SCALE_NAMES, u.scale, (v) => { u.scale = v; }),
    seg([[false, '자연스럽게'], [true, '로봇처럼']], u.robot, (v) => { u.robot = v; }),
    slider('세기', { min: 0.2, max: 1, step: 0.05, value: u.amount, fmt: pct, input: (v) => { u.amount = v; } }),
    h('button.btn.pri.wide', { onclick: () => { if (!t.clips.length) { toast('먼저 이 트랙에 녹음해 주세요.'); return; } t.tune = Object.assign(u, { on: true }); applySlow(); } }, u.on ? '다시 적용' : '적용'));
}
function tuneSheet() { sheet(cur().name, tuneCard(cur())); }
function keyGrid(u, done) {
  const g = h('div.keys');
  KEYS_EN.forEach((k, i) => g.append(h('button.chip' + (u.key === i ? '.on' : ''), { onclick: (e) => { u.key = i; for (const b of g.children) b.classList.remove('on'); e.currentTarget.classList.add('on'); done(); } }, k)));
  return g;
}
