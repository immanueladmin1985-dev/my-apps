'use strict';
/* 새 화면 모양 견본. 그리는 함수만 바꿔 끼운다 */
TRACK_COLORS.splice(0, 8, '#f26b3a', '#12a594', '#d9466f', '#5da63a', '#4d73e8', '#b04fc4', '#d9a400', '#1e96d2');
const MAP = { '#111': '#2b343c', '#111111': '#2b343c', '#232323': '#10151a', '#333': '#39454e', '#242424': '#2a343b', '#191919': '#232c32', '#343434': '#10151a', '#2f2f2f': '#435059', '#4a4a46': '#435059', '#f2a93b': '#ffffff', '#0c0c0c': '#1d242a' };
const FD = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'fillStyle'), FF = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font');
Object.defineProperty(cx, 'fillStyle', { get() { return FD.get.call(cx); }, set(v) { FD.set.call(cx, MAP[v] || v); } });
Object.defineProperty(cx, 'font', { get() { return FF.get.call(cx); }, set(v) { FF.set.call(cx, v.replace('600', '700').replace('"Pretendard Variable"', '"LINE Seed KR"')); } });
const imgOf = (id) => { const p = PRESETS.find((x) => x.id === id); return 'img/' + ((p && p.img) || id) + '.webp'; };
const headImg = (t, i) => t.pid ? imgOf(t.pid) : ['img/f-clear.webp', 'img/f-warm.webp', 'img/i-piano.webp', 'img/i-drum.webp'][i % 4];
drawClip = function (s, t, c, y, col, quiet) {
  const x0 = xOf(c.start), x1 = xOf(clipEnd(c)), yy = y + 2, hh = ROW - 5, on = app.clip === c.id; if (x1 < -4 || x0 > TL.w + 4) return;
  cx.save(); cx.globalAlpha = quiet ? 0.35 : 1; rr(x0, yy, Math.max(3, x1 - x0 - 1), hh, 4); cx.fillStyle = col; cx.fill();
  cx.clip(); cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(x0, yy, x1 - x0, 20); cx.fillStyle = 'rgba(255,255,255,.16)'; cx.fillRect(x0, yy, x1 - x0, 1.5);
  const pk = TL.peaks[c.src]; if (pk) { const a = Math.max(x0, -2), b = Math.min(x1, TL.w + 2); cx.fillStyle = 'rgba(255,255,255,.92)'; wave(pk, c.off + (a - x0) * TL.fpp, a, b, yy + 21, hh - 23, c.gain); } else loadPeaks(c.src);
  cx.font = '700 12px "LINE Seed KR"'; cx.fillStyle = '#fff'; cx.fillText((s.srcs[c.src] || {}).name || '', Math.max(x0, HEAD) + 7, yy + 11);
  cx.restore(); if (on) { cx.lineWidth = 3; cx.strokeStyle = '#fff'; rr(x0 + 1.5, yy + 1.5, x1 - x0 - 4, hh - 3, 3); cx.stroke(); }
};
renderHeads = function () {
  const s = app.song;
  $('heads').replaceChildren(...s.tracks.map((t, i) => h('button.head' + (t.id === app.sel ? '.on' : ''), { style: 'top:' + i * ROW + 'px', onclick: () => selectTrack(t.id) }, h('img', { src: headImg(t, i), alt: '' }), h('div.mt', { 'data-id': t.id }, h('i', { style: 'transform:scaleY(' + [0.7, 0.5, 0.62][i % 3] + ')' })))),
    h('button.addt', { style: 'top:' + (s.tracks.length * ROW + 12) + 'px', html: ic('plus') }));
};
showHome = function () {
  $('edit').hidden = true; $('home').hidden = false; document.body.classList.remove('editing', 'full'); $('homeBack').hidden = true;
  const l = JSON.parse(Nat.list()), a = l[0], pic = (cls, img, n) => h(cls, null, h('img', { src: 'img/' + img + '.webp', alt: '' }), h('b.one', null, n));
  $('homeBody').replaceChildren(
    h('button.hero', { onclick: () => openSong(a.id) }, h('img', { src: 'img/f-forest.webp', alt: '' }), h('span', null, h('span', null, h('b.one', null, a.name), h('small', null, mmss(a.length) + ' · 트랙 ' + a.tracks + '개 · ' + when(a.updated))), h('em', null, '이어서 하기'))),
    h('div.sec', null, h('h2', null, '새로 시작하기'), h('div.quad', null, pic('button', 'v-power', '녹음'), pic('button', 'm-tape', '음악 파일 열기'), pic('button', 'i-drum', '드럼 머신'), pic('button', 'p-room', '빈 곡'))),
    h('div.sec', null, h('h2', null, '내 곡'), h('div.shelf', null, l.slice(1).map((s, i) => h('button', { onclick: () => openSong(s.id) }, h('img', { src: 'img/song' + (i % 4 + 1) + '.webp', alt: '' }), h('b.one', null, s.name))))),
    h('div.sec', null, h('h2', null, '도구'), h('div.tl4', null, [['master', '마스터링'], ['speed', '속도와 키'], ['tuner', '조율기'], ['metro', '메트로놈']].map(([i, n]) => h('button', null, h('img', { src: 'img/t-' + i + '.webp', alt: '' }), n)))));
};
openFx = function () {
  const t = cur(), p = presetOf(t.pid); if (!FXP.tab) FXP.tab = 'flute';
  openPanel('fx', false, [
    h('div.banner', null, h('img', { src: headImg(t, 0), alt: '' }), h('div', null, h('span', null, t.name), h('b', null, p ? p.name : '이펙트 없음'), h('span.one', null, t.chain.map((x) => fxOf(x.id).name).join(' + '))), h('button.ibtn', { html: ic('x'), onclick: closePanel }), h('button.go', { onclick: () => openEditor() }, '값 바꾸기')),
    h('div.sw2', null, h('button.on', null, '추천 묶음 60'), h('button', null, '이펙트 115')),
    h('div.fxtabs', null, CATS.map(([k, n]) => h('button' + (FXP.tab === k ? '.on' : ''), { onclick: () => { FXP.tab = k; openFx(); } }, n))),
    h('div.pics', null, PRESETS.filter((q) => q.cat === FXP.tab).map((q) => h('button.pic' + (q.id === t.pid ? '.on' : ''), { onclick: () => { t.pid = q.id; t.chain = chainFrom(app.song, q.c); openFx(); } }, h('img', { src: imgOf(q.id), alt: '' }), h('b.one', null, q.name)))),
  ]);
};
const PC = { '울림': '#59b7e8', '메아리': '#b48bf0', '음색': '#f2c230', '음량': '#ef6b52', '움직임': '#4cc9a0', '거칠기': '#e08a3c', '소리 바꾸기': '#ee8ab8' };
openEditor = function () {
  const t = cur(); let x = t.chain.find((q) => q.u === FXP.cur) || t.chain[t.chain.length - 1]; FXP.cur = x.u; const f = fxOf(x.id);
  openPanel('edit', true, [
    h('div.top', null, h('button.ibtn', { html: ic('arrow-left'), onclick: () => openFx() }), h('div.title', null, h('b.one', null, t.preset), h('small', null, t.name)), h('button.ibtn', { html: ic('headphones') }), h('button.ibtn', { html: ic('ellipsis-vertical') })),
    h('div.pbody', null,
      h('div.board', null, t.chain.map((q) => h('button' + (q.u === x.u ? '.sel' : ''), { style: '--pc:' + PC[fxOf(q.id).g], onclick: () => { FXP.cur = q.u; openEditor(); } }, h('i'), h('span.one', null, fxOf(q.id).name))), h('button.add', null, h('i'), h('span', null, '더하기'))),
      h('div.pedal', { style: '--pc:' + PC[f.g] },
        h('div.kn', null, f.p.filter((q) => q.k && !q.opts && !q.beat).map((q) => { const v = x.v[q.k] == null ? q.def : x.v[q.k]; return h('div', null, h('div.dial', { style: '--a:' + ((v - q.min) / (q.max - q.min) * 270 - 135) + 'deg' }), h('b.one', null, q.name), h('span', null, q.fmt ? q.fmt(v) : String(v))); })),
        h('div.plate', null, h('b', null, f.name, h('small', null, f.hint)), h('i.led'), h('i.foot'))))]);
};
if (app.song) { renderHeads(); redraw(); } else showHome();
document.fonts.load('700 14px "LINE Seed KR"').then(() => redraw());
