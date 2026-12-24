'use strict';
/* 시작 화면 */
let homeAll = false;
const coverOf = (id) => { let n = 0; for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0; return 'img/song' + (n % 4 + 1) + '.webp'; };
function newName(tail) { const d = new Date(); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + (tail || '녹음'); }
async function createSong(name) { await openSong(Nat.create(JSON.stringify(newSong(name || newName())))); }

function showHome() {
  $('edit').hidden = true; $('home').hidden = false; document.body.classList.remove('editing', 'full');
  let l = []; try { l = JSON.parse(Nat.list()); } catch (e) { toast('곡 목록을 읽지 못했습니다.', { err: 1 }); }
  if (!l.length) homeAll = false;
  $('homeBack').hidden = !homeAll; $('homeSet').hidden = homeAll; $('homeTitle').textContent = homeAll ? '모든 곡' : '우리 녹음실';
  const img = (s) => h('img', { src: coverOf(s.id), alt: '', draggable: false });
  const row = (s) => h('div.song', null, h('button', { onclick: () => openSong(s.id) }, img(s), h('span', null, h('b.one', null, s.name), h('small.one', null, mmss(s.length) + ' · 트랙 ' + s.tracks + '개 · ' + when(s.updated)))), h('button.ibtn', { html: ic('ellipsis-vertical'), ariaLabel: s.name + ' 메뉴', onclick: () => songMenu(s) }));
  const B = $('homeBody'), y = B.scrollTop;
  if (homeAll) { B.replaceChildren(h('div.songs', null, l.map(row))); B.scrollTop = y; return; }
  const kind = (cls, icon, label, run) => h('button.kind.' + cls, { onclick: run }, h('i', { html: ic(icon) }), h('b.one', null, label));
  const tool = (id, label, run) => h('button.tool', { onclick: run }, h('span', null, h('img', { src: 'img/t-' + id + '.webp', alt: '', draggable: false })), h('b.one', null, label));
  B.replaceChildren(
    h('div.box', null, h('div.boxh', null, h('h2', null, '최근 곡'), l.length ? h('button.more', { onclick: () => { homeAll = true; showHome(); $('homeBody').scrollTop = 0; } }, '모두 보기') : null),
      l.length ? h('div.recent', null, l.slice(0, 4).map((s) => h('button', { onclick: () => openSong(s.id) }, img(s), h('span', null, h('b.one', null, s.name), h('small', null, when(s.updated)))))) : h('p.note', null, '아직 만든 곡이 없습니다. 아래에서 골라 시작해 보세요.')),
    h('div.box', null, h('h2', null, '트랙 종류'), h('div.kinds', null,
      kind('k1', 'music', '파일 불러오기', () => startWith(newName('곡'), async () => (await importFiles()) > 0)),
      kind('k2', 'mic', '녹음', () => createSong()),
      kind('k3', 'drum', '드럼 머신', () => startWith(newName('리듬'), async () => { await openDrum(); return !!drumSrc(cur()); })))),
    h('div.box', null, h('h2', null, '도구'), h('div.tools', null,
      tool('master', '마스터링', () => startWith(newName('마스터링'), async () => { if (!(await importFiles())) return false; masterSheet(); return true; })),
      tool('speed', '속도와 키', () => startWith(newName('속도와 키'), async () => { if (!(await importFiles())) return false; const t = cur(); speedSheet(t, t.clips[0], true); return true; })),
      tool('tuner', '조율기', openTuner), tool('metro', '메트로놈', openMetronome))));
}
/* 새 곡을 열고 첫 일을 시킨다. 아무것도 고르지 않고 돌아오면 빈 곡을 남기지 않는다 */
async function startWith(name, run) {
  await createSong(name); const id = app.id;
  let ok = false; try { ok = await run(); } catch (e) { toast(e.message, { err: 1 }); }
  if (!ok && app.song && app.id === id && !songEnd(app.song)) { closeSong(1); Nat.remove(id); showHome(); }
}
