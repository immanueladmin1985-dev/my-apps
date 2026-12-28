'use strict';
/* 시작 화면 */
let homeAll = false;
const coverOf = (id) => { let n = 0; for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0; return 'img/song' + (n % 12 + 1) + '.webp'; };
function newName(tail) { const d = new Date(); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + (tail || '녹음'); }
async function createSong(name) { await openSong(Nat.create(JSON.stringify(newSong(name || newName())))); }

function showHome() {
  $('edit').hidden = true; $('home').hidden = false; document.body.classList.remove('editing', 'full');
  let l = []; try { l = JSON.parse(Nat.list()); } catch (e) { toast('곡 목록을 읽지 못했습니다.', { err: 1 }); }
  if (!l.length) homeAll = false;
  $('home').classList.toggle('all', homeAll); $('homeBack').hidden = !homeAll; $('homeSet').hidden = homeAll; $('homeTitle').textContent = homeAll ? '모든 곡' : '우리 녹음실';
  const img = (s) => h('img', { src: coverOf(s.id), alt: '', draggable: false });
  const menu = (el, s) => longPress(el, () => songMenu(s));
  const row = (s) => h('div.song', null, menu(h('button', { onclick: () => openSong(s.id) }, img(s), h('span', null, h('b.one', null, s.name), h('small.one', null, mmss(s.length) + ' · 트랙 ' + s.tracks + '개 · ' + when(s.updated)))), s), h('button.ibtn', { html: ic('ellipsis-vertical'), ariaLabel: s.name + ' 메뉴', onclick: () => songMenu(s) }));
  const B = $('homeBody'), y = B.scrollTop;
  if (homeAll) { B.replaceChildren(h('div.songs', null, l.map(row))); B.scrollTop = y; return; }
  const tool = (id, label, run) => h('button', { onclick: run }, h('img', { src: 'img/t-' + id + '.webp', alt: '', draggable: false }), label), a = l[0];
  B.replaceChildren(...[
    // 맨 위에는 마지막에 만지던 곡, 아직 없으면 시작하는 그림
    a ? menu(h('button.hero', { onclick: () => openSong(a.id) }, img(a), h('span', null, h('span', null, h('b.one', null, a.name), h('small.one', null, mmss(a.length) + ' · 트랙 ' + a.tracks + '개 · ' + when(a.updated))), h('em', null, '이어서 하기'))), a)
      : h('button.hero', { onclick: () => createSong() }, h('img', { src: 'img/f-forest.webp', alt: '', draggable: false }), h('span', null, h('span', null, h('b.one', null, '첫 곡을 만들어 보세요')), h('em', null, '녹음하기'))),
    h('div.sec', null, h('div.sech', null, h('h2', null, '새로 시작하기')), h('div.quad', null,
      picBtn('k-mic', '녹음', () => createSong()),
      picBtn('k-file', '음악 파일 열기', () => startWith(newName('곡'), async () => (await importFiles()) > 0)),
      picBtn('k-drum', '드럼 머신', () => startWith(newName('리듬'), async () => { await openDrum(); return !!drumSrc(cur()); })),
      picBtn('k-empty', '빈 곡', () => createSong(newName('곡'))))),
    l.length > 1 ? h('div.sec', null, h('div.sech', null, h('h2', null, '내 곡'), h('button.more', { onclick: () => { homeAll = true; showHome(); $('homeBody').scrollTop = 0; } }, '모두 보기')),
      h('div.shelf', null, l.slice(1, 9).map((s) => menu(h('button', { onclick: () => openSong(s.id) }, img(s), h('b.one', null, s.name), h('small.one', null, when(s.updated))), s)))) : a ? h('div.sec', null, h('div.sech', null, h('h2', null, '내 곡'), h('button.more', { onclick: () => { homeAll = true; showHome(); } }, '모두 보기'))) : null,
    h('div.sec', null, h('div.sech', null, h('h2', null, '도구')), h('div.tl4', null,
      tool('master', '마스터링', () => startWith(newName('마스터링'), async () => { if (!(await importFiles())) return false; masterSheet(); return true; })),
      tool('speed', '속도와 키', () => startWith(newName('속도와 키'), async () => { if (!(await importFiles())) return false; const t = cur(); speedSheet(t, t.clips[0], true); return true; })),
      tool('tuner', '조율기', openTuner), tool('metro', '메트로놈', openMetronome)))].filter(Boolean));
  // 곡을 닫고 돌아왔을 때 기다리던 새 버전 소식이 있으면 알린다
  setTimeout(offerUpdate, 700);
  if (a) setTimeout(() => { if (!app.song) tip('song', '곡 그림을 꾹 누르면 이름을 바꾸거나 지울 수 있습니다.'); }, 1500);
}
/* 새 곡을 열고 첫 일을 시킨다. 아무것도 고르지 않고 돌아오면 빈 곡을 남기지 않는다 */
async function startWith(name, run) {
  await createSong(name); const id = app.id;
  let ok = false; try { ok = await run(); } catch (e) { toast(e.message, { err: 1 }); }
  if (!ok && app.song && app.id === id && !songEnd(app.song)) { closeSong(1); Nat.remove(id); showHome(); }
}
