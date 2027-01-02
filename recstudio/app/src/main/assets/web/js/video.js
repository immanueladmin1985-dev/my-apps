'use strict';
/* 유튜브에 올릴 썸네일과 그림 한 장 영상. 고른 사진 위에 곡 제목을 쓰고, 완성곡을 입혀 영상으로 만든다 */
const COVER_BG = ['#1d242a', '#f4ead7'].concat(TRACK_COLORS.slice(0, 7));
const COVER_INK = { white: ['#fff', '0,0,0'], yellow: ['#ffd84a', '0,0,0'], black: ['#16191c', '255,255,255'] };
const newCover = (s) => ({ shape: 'wide', photo: false, bg: COVER_BG[0], wide: { x: 0, y: 0, z: 1 }, tall: { x: 0, y: 0, z: 1 }, title: s.name, sub: prefGet('coverSub', ''), at: 'low', size: 1, ink: 'white' });

/* 제목이 길면 낱말 사이에서 두 줄로 나누고, 그래도 넘치면 줄인다 */
function fitTitle(g, text, size, w) {
  const wide = (t, n) => { g.font = '700 ' + n + 'px "LINE Seed KR", sans-serif'; return g.measureText(t).width; };
  let best = { lines: [text], n: Math.min(size, size * w / wide(text, size)) }; const q = text.split(' ');
  if (best.n < size * 0.8 && q.length > 1) {
    // 두 줄의 길이가 가장 비슷해지는 곳에서 나눈다
    const cut = q.slice(1).map((_, i) => { const l = [q.slice(0, i + 1).join(' '), q.slice(i + 1).join(' ')]; return [Math.max(...l.map((t) => wide(t, size))), l]; }).sort((a, b) => a[0] - b[0])[0], n = Math.min(size, size * w / cut[0]);
    if (n > best.n * 1.15) best = { lines: cut[1], n };
  }
  return best;
}
function drawCover(cv2, c, img) {
  const wide = c.shape === 'wide', W = wide ? 1920 : 1080, H = wide ? 1080 : 1920, g = cv2.getContext('2d');
  if (cv2.width !== W || cv2.height !== H) { cv2.width = W; cv2.height = H; }
  g.fillStyle = c.bg; g.fillRect(0, 0, W, H);
  if (c.photo && img) { const v = c[c.shape], k = Math.max(W / img.naturalWidth, H / img.naturalHeight) * v.z, w = img.naturalWidth * k, hh = img.naturalHeight * k; g.imageSmoothingQuality = 'high'; g.drawImage(img, (W - w) * (0.5 + v.x / 2), (H - hh) * (0.5 + v.y / 2), w, hh); }
  if (!c.title && !c.sub) return;
  const [ink, shade] = COVER_INK[c.ink], m = wide ? 110 : 90, mid = c.at === 'mid', f = fitTitle(g, c.title || ' ', (wide ? 190 : 140) * c.size, W - m * 2), lh = f.n * 1.18, sn = Math.min((wide ? 68 : 58) * Math.sqrt(c.size), f.n * 0.62);
  const th = (c.title ? lh * f.lines.length : 0) + (c.sub ? sn * 1.9 : 0);
  // 쇼츠는 아래쪽과 맨 위를 유튜브 단추가 가리므로 그만큼 안쪽에 쓴다
  const top = mid ? (H - th) / 2 : c.at === 'high' ? (wide ? m * 0.85 : 230) : H - th - (wide ? m * 0.8 : 480);
  // 사진 위에서도 글자가 읽히게 글자 있는 쪽을 부드럽게 눌러 준다
  if (c.photo && img) {
    const a = top - f.n, b = top + th + f.n, l = g.createLinearGradient(0, a, 0, b), s = 'rgba(' + shade + ',';
    if (c.at === 'high' && wide) { l.addColorStop(0, s + '.6)'); l.addColorStop(0.55, s + '.5)'); l.addColorStop(1, s + '0)'); } else if (c.at === 'low' && wide) { l.addColorStop(0, s + '0)'); l.addColorStop(0.45, s + '.5)'); l.addColorStop(1, s + '.65)'); } else { l.addColorStop(0, s + '0)'); l.addColorStop(0.3, s + '.48)'); l.addColorStop(0.7, s + '.48)'); l.addColorStop(1, s + '0)'); }
    g.fillStyle = l; g.fillRect(0, a, W, b - a); if (wide && c.at === 'low') { g.fillStyle = s + '.65)'; g.fillRect(0, b, W, H); } if (wide && c.at === 'high') { g.fillStyle = s + '.6)'; g.fillRect(0, 0, W, a); }
  }
  g.fillStyle = ink; g.textAlign = mid ? 'center' : 'left'; g.textBaseline = 'alphabetic'; const x = mid ? W / 2 : m; let y = top;
  if (c.title) { g.font = '700 ' + f.n + 'px "LINE Seed KR", sans-serif'; for (const t of f.lines) { y += lh; g.fillText(t, x, y - f.n * 0.24); } }
  if (c.sub) { g.font = '400 ' + sn + 'px "LINE Seed KR", sans-serif'; const k = Math.min(1, (W - m * 2) / g.measureText(c.sub).width); if (k < 1) g.font = '400 ' + sn * k + 'px "LINE Seed KR", sans-serif'; g.fillText(c.sub, x, y + sn * 1.45); }
}
/* 유튜브 앱은 썸네일을 2MB 까지 받는다 */
function coverJpg(cv2) { for (const q of [0.93, 0.85, 0.75, 0.6]) { const s = cv2.toDataURL('image/jpeg', q).split(',')[1]; if (s.length * 0.75 < 1.9e6 || q === 0.6) return s; } }

let coverImg = null;
async function loadCover() {
  const b = await call('cover', app.id); if (!b) return null;
  return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/jpeg;base64,' + b; });
}
async function coverSheet() {
  const s = app.song, id = app.id; if (!songEnd(s)) { toast('아직 영상에 넣을 소리가 없습니다.'); return; }
  const c = s.cover = s.cover || newCover(s), o = prefGet('video', { lufs: -14 }); o.part = false;
  if (c.photo) { coverImg = await loadCover(); if (!coverImg) c.photo = false; } else coverImg = null;
  await Promise.all(['700', '400'].map((w) => document.fonts.load(w + ' 60px "LINE Seed KR"', '가a').catch(() => 0)));
  if (app.id !== id || app.rec) return;
  const pic = h('canvas.cover', { role: 'img', ariaLabel: '영상에 들어갈 그림. 끌어서 사진을 옮깁니다.' }), low = h('div.sheet-b', { style: 'padding:0' });
  let wait = 0; const draw = () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(() => { pic.classList.toggle('tall', c.shape === 'tall'); drawCover(pic, c, coverImg); }); saveSoon(); };
  const photo = async () => { let r; try { r = await call('pickCover', id); } catch (e) { toast(e.message, { err: 1 }); return; } if (r !== true || app.id !== id) return; coverImg = await loadCover(); c.photo = !!coverImg; for (const k of ['wide', 'tall']) c[k] = { x: 0, y: 0, z: 1 }; show(); };
  let titleRow = null; const nm = nameField('.mp4', () => { if (titleRow) titleRow.querySelector('small').textContent = c.title || '없음'; draw(); });
  const show = () => {
    const v = c[c.shape], end = o.part && app.range ? app.range.b - app.range.a : songEnd(s);
    low.replaceChildren(...[
      h('button.btn.wide' + (c.photo ? '' : '.pri'), { html: ic('image') + (c.photo ? '사진 바꾸기' : '사진 고르기'), onclick: photo }),
      c.photo ? slider('사진 크기', { min: 1, max: 3, step: 0.02, value: v.z, fmt: (q) => Math.round(q * 100) + '%', input: (q) => { v.z = q; draw(); } })
        : h('div.field', null, h('span', null, '바탕색'), h('div.colors.small', null, COVER_BG.map((b, i) => h('button' + (c.bg === b ? '.on' : ''), { style: 'background:' + b, ariaLabel: '바탕 ' + (i + 1), onclick: () => { c.bg = b; if (c.ink !== 'yellow') c.ink = i === 1 ? 'black' : 'white'; show(); } })))),
      h('div.list', null, titleRow = rowBtn('pencil', '제목', c.title || '없음', () => words('title')), rowBtn('pencil', '작은 글씨', c.sub || '없음', () => words('sub'))),
      h('div.field', null, h('span', null, '글자 자리'), seg([['low', '왼쪽 아래'], ['mid', '가운데'], ['high', '왼쪽 위']], c.at, (q) => { c.at = q; draw(); })),
      slider('글자 크기', { min: 0.6, max: 1.5, step: 0.05, value: c.size, fmt: (q) => Math.round(q * 100) + '%', input: (q) => { c.size = q; draw(); } }),
      h('div.field', null, h('span', null, '글자 색'), seg([['white', '흰색'], ['yellow', '노란색'], ['black', '검은색']], c.ink, (q) => { c.ink = q; draw(); })),
      app.range ? h('div.field', null, h('span', null, '넣을 곳'), seg([[false, '곡 전체'], [true, '고른 구간만']], o.part, (q) => { o.part = q; show(); })) : null,
      loudField(o),
      c.shape === 'tall' && end > SR * 180 ? h('p.note', null, '쇼츠는 3분까지입니다. 구간을 정해 주세요.') : null,
      nm.box,
      h('div.two', null, h('button.btn.lg', { html: ic('download') + '그림 저장', onclick: savePic }), h('button.btn.pri.lg', { html: ic('film') + '영상 만들기', onclick: () => { nm.take(); makeVideo(c, o, pic); } }))].filter(Boolean));
    draw();
  };
  const words = async (k) => { const t = await ask(k === 'title' ? '제목' : '작은 글씨', c[k]); if (t == null) return; c[k] = t; if (k === 'sub') prefSet('coverSub', t); show(); };
  const savePic = async () => { nm.take(); try { const r = await call('savePicture', coverJpg(pic), fileName(s) + (c.shape === 'wide' ? ' 썸네일' : ' 쇼츠')); toast('갤러리의 우리 녹음실에 저장했습니다.', { act: '공유', run: () => Nat.share(JSON.stringify(r.uris), r.mime) }); } catch (e) { toast('저장하지 못했습니다. 남은 공간을 확인해 주세요.', { err: 1 }); } };
  // 사진을 끌어 자리를 맞춘다
  let p = null; pic.onpointerdown = (e) => { if (!c.photo) return; const v = c[c.shape]; p = [e.clientX, e.clientY, v.x, v.y]; pic.setPointerCapture(e.pointerId); };
  pic.onpointermove = (e) => { if (!p) return; const v = c[c.shape], k = pic.width / pic.getBoundingClientRect().width, z = Math.max(pic.width / coverImg.naturalWidth, pic.height / coverImg.naturalHeight) * v.z, dx = coverImg.naturalWidth * z - pic.width, dy = coverImg.naturalHeight * z - pic.height;
    if (dx > 1) v.x = clamp(p[2] - 2 * (e.clientX - p[0]) * k / dx, -1, 1); if (dy > 1) v.y = clamp(p[3] - 2 * (e.clientY - p[1]) * k / dy, -1, 1); draw(); };
  pic.onpointerup = pic.onpointercancel = () => { p = null; };
  sheet('유튜브 영상 만들기', [seg([['wide', '가로 영상'], ['tall', '세로 쇼츠']], c.shape, (q) => { c.shape = q; show(); }), pic, low], () => { nm.take(); saveNow(); });
  show();
}
async function makeVideo(c, o, pic) {
  const s = app.song, wide = c.shape === 'wide'; prefSet('video', { lufs: o.lufs });
  drawCover(pic, c, coverImg); const picture = coverJpg(pic), part = o.part && app.range ? { from: Math.round(app.range.a), to: Math.round(app.range.b) } : {};
  closeSheet(); if (app.playing) { Nat.stop(); stopped(); }
  if (!(await runNeeds())) return;
  Nat.awake(true);
  const r = await withProgress('영상을 만드는 중', async (say, stop) => {
    say('완성곡을 만들고 있습니다.'); window.onImport = (n) => say('영상으로 묶고 있습니다. ' + n + '%');
    const x = await call('video', JSON.stringify(Object.assign({ name: fileName(s) + (wide ? '' : ' 쇼츠'), state: stateText(s, dir, null, irDir), lufs: o.lufs, wide, picture }, part)));
    return stop() ? null : x;
  });
  Nat.awake(false); if (!r) return;
  window.onNoYoutube = () => toast('유튜브 앱을 찾지 못했습니다.');
  sheet('영상을 만들었습니다', [h('p.note', null, '갤러리의 우리 녹음실에 저장했습니다.'), h('button.btn.pri.lg.wide', { html: ic('upload') + '유튜브로 보내기', onclick: () => Nat.toYoutube(r.uris[0], c.title || s.name) }),
    h('div.list', null, wide ? rowBtn('image', '썸네일도 저장', '유튜브에서 고르기', async (e) => { const b = e.currentTarget; b.disabled = true; try { await call('savePicture', picture, fileName(s) + ' 썸네일'); b.querySelector('small').textContent = '저장됨'; } catch (x) { b.disabled = false; toast('저장하지 못했습니다.', { err: 1 }); } }) : null,
      rowBtn('share', '다른 앱으로 보내기', '', () => Nat.share(JSON.stringify(r.uris), r.mime)), rowBtn('pencil', '다시 고치기', '', coverSheet))]);
}
