'use strict';
/* 바로컷 본체: 작업 열기·저장, 고르기, 되돌리기, 미리 보기 위 끌기, 아래 도구 막대 */
const App = { P: null, M: {}, sel: null };
const hist = { list: [], i: -1 };

/* ---------- 새 작업 ---------- */
function blankProject(name) {
  return {
    id: uid(), name: name || '새 쇼츠', created: Date.now(), updated: Date.now(), v: 1,
    fmt: '9:16', bg: 'blur',
    tpl: { on: false, title: '', church: S.church, foot: S.foot },
    clips: [], texts: [], blurs: [], music: [],
    cap: { style: 'outline', font: 'pre', size: 64, y: 0.74 },
    aud: { voice: false, norm: true }
  };
}

/* ---------- 원본 파일 읽기 ---------- */
function kindOf(f) {
  const t = (f.type || '').toLowerCase(), n = (f.name || '').toLowerCase();
  if (t.startsWith('video/') || /\.(mp4|mov|m4v|webm|mkv|3gp)$/.test(n)) return 'video';
  if (t.startsWith('image/') || /\.(jpe?g|png|webp|heic|gif|bmp)$/.test(n)) return 'image';
  if (t.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg|opus|flac)$/.test(n)) return 'audio';
  return '';
}
function probe(m) {
  return new Promise(ok => {
    if (m.kind === 'image') {
      const done = img => { m.img = img; m.w = img.width || img.naturalWidth; m.h = img.height || img.naturalHeight; ok(m); };
      if (window.createImageBitmap) createImageBitmap(m.blob, { imageOrientation: 'from-image' }).then(done).catch(() => viaImg());
      else viaImg();
      function viaImg() { const im = new Image(); im.onload = () => done(im); im.onerror = () => { m.bad = true; ok(m); }; im.src = m.url; }
      return;
    }
    const el = document.createElement(m.kind === 'audio' ? 'audio' : 'video');
    el.preload = 'metadata'; el.muted = true; if (el.playsInline !== undefined) el.playsInline = true;
    let fin = false;
    const end = () => { if (fin) return; fin = true; clearTimeout(to); m.dur = isFinite(el.duration) ? el.duration : (m.dur || 0); m.w = el.videoWidth || 0; m.h = el.videoHeight || 0; if (!m.dur) m.bad = true; el.removeAttribute('src'); try { el.load(); } catch (e) {} ok(m); };
    const to = setTimeout(end, 15000);
    el.onloadedmetadata = () => {
      if (isFinite(el.duration) && el.duration > 0) return end();
      el.ondurationchange = () => { if (isFinite(el.duration) && el.duration > 0) end(); };
      el.currentTime = 1e9;
    };
    el.onerror = () => { m.bad = true; end(); };
    el.src = m.url;
  });
}
async function addFiles(files, opts) {
  opts = opts || {};
  const P = App.P, out = [];
  const list = Array.from(files || []).filter(f => kindOf(f));
  if (!list.length) { toast('영상, 사진, 소리 파일만 넣을 수 있습니다.', 'err'); return out; }
  busy(true, '파일을 읽는 중');
  try {
    for (const f of list) {
      const kind = opts.audio ? (kindOf(f) === 'image' ? '' : 'audio') : kindOf(f);
      if (!kind) continue;
      const m = { id: uid(), name: f.name || '파일', kind, blob: f, url: URL.createObjectURL(f), size: f.size, type: f.type };
      await probe(m);
      if (m.bad) { toast(`'${f.name}'은 읽지 못했습니다. 다른 파일을 골라 주세요.`, 'err'); continue; }
      App.M[m.id] = m; out.push(m);
      Store.putMedia({ id: m.id, name: m.name, kind: m.kind, dur: m.dur || 0, w: m.w || 0, h: m.h || 0, type: m.type, blob: f })
        .catch(() => { m.unsaved = true; });
    }
    if (opts.audio) return out;
    const at = Render.clipAt(P, Player.t);
    let idx = P.clips.length;
    if (opts.afterCurrent && at && P.clips.length) idx = at.i + 1;
    const add = out.filter(m => m.kind !== 'audio').map(m => ({
      id: uid(), mid: m.id, in: 0, out: m.kind === 'image' ? 3 : m.dur, vol: 1, mute: false,
      fit: autoFit(m), zoom: 1, px: 0.5, py: 0.5, fin: 0, fout: 0
    }));
    out.filter(m => m.kind === 'audio').forEach(m => addMusicItem(m));
    P.clips.splice(idx, 0, ...add);
    if (P.clips.length && !P.texts.length && !P.name.trim()) P.name = '새 쇼츠';
  } finally { busy(false); }
  return out;
}
/* 세로 영상은 꽉 채우고, 가로 영상을 세로 화면에 넣으면 전체가 보이게 (위아래는 흐린 배경) */
function autoFit(m) {
  const [W, H] = Render.size(App.P); if (!m.w || !m.h) return 'cover';
  const a = m.w / m.h, b = W / H;
  return Math.abs(Math.log(a / b)) > 0.35 ? 'contain' : 'cover';
}
function addMusicItem(m) {
  const dur = Render.duration(App.P) || m.dur;
  App.P.music.push({ id: uid(), mid: m.id, t0: 0, in: 0, out: Math.min(m.dur, Math.max(1, dur)), vol: 0.35, fin: 1, fout: 2 });
}

/* ---------- 열기·저장 ---------- */
async function loadMedia(ids) {
  for (const id of ids) {
    if (App.M[id]) continue;
    const rec = await Store.getMedia(id);
    if (!rec || !rec.blob) { App.M[id] = { id, name: '찾을 수 없는 파일', kind: 'video', missing: true }; continue; }
    const m = { id, name: rec.name, kind: rec.kind, dur: rec.dur, w: rec.w, h: rec.h, type: rec.type, blob: rec.blob, url: URL.createObjectURL(rec.blob) };
    if (m.kind === 'image') await probe(m);
    App.M[id] = m;
  }
}
async function openProject(P) {
  busy(true, '작업을 여는 중');
  try {
    App.P = P; App.sel = null;
    const ids = new Set(); P.clips.forEach(c => ids.add(c.mid)); P.music.forEach(m => ids.add(m.mid));
    await loadMedia([...ids]);
    hist.list = [JSON.stringify(P)]; hist.i = 0;
    showEditor();
    Player.setProject(P, App.M);
    Timeline.fit(); layoutStage(); paintAll();
    const miss = P.clips.filter(c => App.M[c.mid] && App.M[c.mid].missing).length;
    if (miss) toast(`원본 파일 ${miss}개를 찾지 못했습니다. 그 클립을 골라 [바꾸기]로 다시 골라 주세요.`, 'err');
  } finally { busy(false); }
}
const saveSoon = debounce(() => { if (App.P) { App.P.updated = Date.now(); App.P.dur = Render.duration(App.P); Store.putProject(App.P); } }, 500);
function snapshotThumb() {
  try {
    const cv = Player.canvas(); if (!cv || !cv.width) return;
    const c = document.createElement('canvas'), s = 160 / Math.max(cv.width, cv.height);
    c.width = Math.round(cv.width * s); c.height = Math.round(cv.height * s);
    c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height);
    App.P.thumb = c.toDataURL('image/jpeg', 0.7);
  } catch (e) {}
}

/* ---------- 바꾸기·되돌리기 ---------- */
function commit() {
  const P = App.P; if (!P) return;
  const s = JSON.stringify(P);
  if (s !== hist.list[hist.i]) { hist.list.splice(hist.i + 1); hist.list.push(s); if (hist.list.length > 80) hist.list.shift(); hist.i = hist.list.length - 1; }
  saveSoon(); Player.refresh(); Timeline.render(); paintAll();
}
function live() { Player.kick(); paintTc(); }
function undoRedo(d) {
  const ni = hist.i + d; if (ni < 0 || ni >= hist.list.length) return;
  hist.i = ni; const np = JSON.parse(hist.list[ni]);
  App.P = np; Player.swap(np);
  if (App.sel && !findSel()) App.sel = null;
  Sheet.close(); saveSoon(); Timeline.render(); paintAll(); layoutStage();
  toast(d < 0 ? '되돌렸습니다' : '다시 했습니다');
}
function findSel() {
  const s = App.sel, P = App.P; if (!s || !P) return null;
  const L = { clip: P.clips, text: P.texts, blur: P.blurs, music: P.music }[s.type] || [];
  return L.find(x => x.id === s.id) || null;
}
function select(s) {
  if (s && App.sel && s.type === App.sel.type && s.id === App.sel.id) return;
  App.sel = s; Sheet.close(); Timeline.render(); paintAll(); Player.kick();
}

/* ---------- 화면 그리기 ---------- */
function showEditor() { $('#home').hidden = true; $('#ed').hidden = false; document.body.classList.add('editing'); }
async function showHome() {
  Player.pause(); Sheet.close();
  if (App.P) { snapshotThumb(); App.P.updated = Date.now(); App.P.dur = Render.duration(App.P); await Store.putProject(App.P); }
  App.P = null; App.sel = null;
  $('#ed').hidden = true; $('#home').hidden = false; document.body.classList.remove('editing');
  paintHome();
}
async function paintHome() {
  const L = await Store.listProjects();
  const box = $('#projList');
  if (!L.length) { box.innerHTML = '<p class="dim empty">아직 만든 작업이 없습니다.</p>'; return; }
  box.innerHTML = L.map(p => `<div class="proj" data-id="${p.id}">
      <button class="proj-open" data-open="${p.id}">
        <span class="proj-th fmt-${(p.fmt || '9:16').replace(':', '-')}">${p.thumb ? `<img src="${p.thumb}" alt="">` : ic('film')}</span>
        <span class="proj-t"><b class="one">${esc(p.name || '이름 없음')}</b><span class="dim one num">${tc(p.dur || 0, 0)} · ${new Date(p.updated || p.created).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}</span></span>
      </button>
      <button class="ibtn" data-more="${p.id}" aria-label="더 보기">${ic('ellipsis-vertical')}</button></div>`).join('');
}
function paintTc() {
  if (!App.P) return;
  $('#tcNow').textContent = tc(Player.t); $('#tcDur').textContent = tc(Render.duration(App.P));
}
function paintAll() {
  const P = App.P; if (!P) return;
  $('#eName').textContent = P.name || '이름 없음';
  $('#eUndo').disabled = hist.i <= 0; $('#eRedo').disabled = hist.i >= hist.list.length - 1;
  $('#eExport').disabled = !P.clips.length;
  paintTc(); paintTools(); paintOverlay();
  const msg = $('#stageMsg');
  if (!P.clips.length) { msg.hidden = false; msg.innerHTML = `<label class="btn pri lg"><input type="file" accept="video/*,image/*" multiple hidden data-add>${ic('plus')}<span>영상 넣기</span></label>`; }
  else msg.hidden = true;
}

/* 미리 보기 크기: 화면 비율에 맞춰 칸 안에 들어가게 */
function layoutStage() {
  const P = App.P; if (!P) return;
  const st = $('#stage'), [W, H] = Render.size(P);
  const bw = st.clientWidth - 16, bh = st.clientHeight - 16;
  if (bw <= 0 || bh <= 0) return;
  const s = Math.min(bw / W, bh / H), cw = Math.floor(W * s), ch = Math.floor(H * s);
  const inn = $('#stageIn'); inn.style.width = cw + 'px'; inn.style.height = ch + 'px';
  const dpr = Math.min(window.devicePixelRatio || 1, 2), cap = 1280 / Math.max(W, H);
  const k = Math.min(dpr * s, cap, 1);
  const cv = $('#cv'); const iw = Math.round(W * k), ih = Math.round(H * k);
  if (cv.width !== iw || cv.height !== ih) { cv.width = iw; cv.height = ih; }
  Player.kick();
}

/* ---------- 도구 막대 ---------- */
const TOOLS = {
  none: [['add', 'plus', '영상'], ['text', 'type', '글자'], ['cap', 'captions', '자막'], ['blur', 'eye-off', '가리기'], ['music', 'music', '음악'], ['frame', 'layout-template', '화면'], ['sound', 'sliders-horizontal', '소리']],
  clip: [['split', 'scissors', '자르기'], ['del', 'trash-2', '지우기'], ['cvol', 'volume-2', '소리'], ['cfit', 'maximize', '맞추기'], ['dup', 'copy', '복제'], ['order', 'arrow-left-right', '순서'], ['replace', 'folder-open', '바꾸기']],
  text: [['tedit', 'type', '고치기'], ['del', 'trash-2', '지우기'], ['split', 'scissors', '자르기'], ['tall', 'arrow-left-right', '끝까지'], ['dup', 'copy', '복제']],
  blur: [['bedit', 'sliders-horizontal', '세기'], ['del', 'trash-2', '지우기'], ['split', 'scissors', '자르기'], ['tall', 'arrow-left-right', '끝까지'], ['dup', 'copy', '복제']],
  music: [['medit', 'volume-2', '소리'], ['del', 'trash-2', '지우기'], ['split', 'scissors', '자르기']]
};
function paintTools() {
  const s = App.sel, kind = s ? s.type : 'none';
  const list = TOOLS[kind] || TOOLS.none;
  let h = '';
  if (s) h += `<button class="tool back" data-tool="desel" aria-label="고르기 끝내기">${ic('chevron-left')}<span>뒤로</span></button>`;
  h += list.map(([k, i, l]) => k === 'add' || k === 'replace'
    ? `<label class="tool" data-tool="${k}"><input type="file" accept="video/*,image/*" ${k === 'add' ? 'multiple' : ''} hidden data-${k}>${ic(i)}<span>${l}</span></label>`
    : `<button class="tool${k === 'del' ? ' danger' : ''}" data-tool="${k}">${ic(i)}<span>${l}</span></button>`).join('');
  $('#tools').innerHTML = h;
  $('#tools').classList.toggle('sel', !!s);
}

/* ---------- 편집 동작 ---------- */
/* 처음 한 번만: 꾹 누르기 안내 */
function hintOnce() {
  if (localStorage.getItem('barocut.hintLP')) return;
  localStorage.setItem('barocut.hintLP', '1');
  setTimeout(() => toast('영상을 꾹 누르면 옮기거나 지울 수 있습니다.'), 1200);
}
const Ops = {
  split() {
    const P = App.P, s = App.sel, t = Player.t, o = findSel(); if (!o) return;
    if (s.type === 'clip') {
      const at = Render.clipAt(P, t);
      if (!at || at.c.id !== o.id) return toast('가운데 선을 이 클립의 자를 곳에 맞춰 주세요.');
      if (at.local - o.in < 0.1 || o.out - at.local < 0.1) return toast('끝에 너무 가깝습니다. 조금 옮겨 주세요.');
      const b = Object.assign({}, o, { id: uid(), in: at.local, fin: 0 }); o.out = at.local; o.fout = 0;
      P.clips.splice(at.i + 1, 0, b);
      App.sel = { type: 'clip', id: b.id };
    } else if (s.type === 'music') {
      const len = o.out - o.in; if (!(t > o.t0 + 0.1 && t < o.t0 + len - 0.1)) return toast('가운데 선을 음악 위에 맞춰 주세요.');
      const cut = o.in + (t - o.t0);
      const b = Object.assign({}, o, { id: uid(), in: cut, t0: t, fin: 0 }); o.out = cut; o.fout = 0;
      P.music.push(b); App.sel = { type: 'music', id: b.id };
    } else {
      if (!(t > o.t0 + 0.1 && t < o.t1 - 0.1)) return toast('가운데 선을 이 항목 위에 맞춰 주세요.');
      const L = s.type === 'text' ? P.texts : P.blurs;
      const b = Object.assign({}, o, { id: uid(), t0: t }); o.t1 = t; L.push(b); App.sel = { type: s.type, id: b.id };
    }
    commit(); toast('잘랐습니다');
  },
  del() {
    const P = App.P, s = App.sel; if (!s) return;
    const key = { clip: 'clips', text: 'texts', blur: 'blurs', music: 'music' }[s.type];
    P[key] = P[key].filter(x => x.id !== s.id); App.sel = null; commit();
    toast('지웠습니다', '', { label: '되돌리기', fn: () => undoRedo(-1) });
  },
  dup() {
    const P = App.P, s = App.sel, o = findSel(); if (!o) return;
    const b = Object.assign({}, JSON.parse(JSON.stringify(o)), { id: uid() });
    if (s.type === 'clip') { const i = P.clips.indexOf(o); P.clips.splice(i + 1, 0, b); }
    else { const len = b.t1 - b.t0; b.t0 = o.t1; b.t1 = b.t0 + len; (s.type === 'text' ? P.texts : P.blurs).push(b); }
    App.sel = { type: s.type, id: b.id }; commit();
  },
  tall() {
    const o = findSel(); if (!o) return;
    o.t0 = 0; o.t1 = Math.max(0.5, Render.duration(App.P)); commit(); toast('처음부터 끝까지 보이게 했습니다');
  }
};

/* ---------- 미리 보기 위에서 끌기 ---------- */
function stageScale() { const cv = $('#cv'); return cv.clientWidth / cv.width; }
function paintOverlay() {
  const ov = $('#ovl'), P = App.P, s = App.sel, o = findSel();
  if (!P || !s || !o) { ov.innerHTML = ''; return; }
  const cv = $('#cv'), W = cv.width, H = cv.height, k = stageScale(), g = cv.getContext('2d');
  let box = null, hint = '';
  if (s.type === 'text') {
    const vis = Player.t >= o.t0 && Player.t < o.t1;
    if (vis) { const b = Render.textBox(g, P, o, W, H); box = [b.x - 8, b.y - 4, b.w + 16, b.h + 8]; }
    else hint = '가운데 선을 이 글자가 나오는 곳으로 옮기면 화면에서 끌어 옮길 수 있습니다';
  } else if (s.type === 'blur') {
    const vis = Player.t >= o.t0 && Player.t < o.t1;
    if (vis) box = [o.x * W, o.y * H, o.w * W, o.h * H];
    else hint = '가운데 선을 가리는 구간으로 옮기면 화면에서 옮기고 크기를 바꿀 수 있습니다';
  } else if (s.type === 'clip') {
    hint = '';
  }
  ov.innerHTML = (box ? `<div class="selbox ${s.type}" style="left:${box[0] * k}px;top:${box[1] * k}px;width:${box[2] * k}px;height:${box[3] * k}px">${s.type === 'blur' ? '<span class="rz" data-rz="1"></span>' : ''}</div>` : '')
    + (hint ? `<div class="ovl-hint">${esc(hint)}</div>` : '');
}
function initStageDrag() {
  const ov = $('#ovl');
  let d = null;
  ov.addEventListener('pointerdown', e => {
    const P = App.P; if (!P) return;
    const cv = $('#cv'), r = cv.getBoundingClientRect(), k = stageScale();
    const px = (e.clientX - r.left) / k, py = (e.clientY - r.top) / k, W = cv.width, H = cv.height, g = cv.getContext('2d');
    const t = Player.t, o = findSel();
    const hitText = it => { const b = Render.textBox(g, P, it, W, H); return px >= b.x - 12 && px <= b.x + b.w + 12 && py >= b.y - 12 && py <= b.y + b.h + 12; };
    const hitBlur = b => px >= b.x * W && px <= (b.x + b.w) * W && py >= b.y * H && py <= (b.y + b.h) * H;
    let target = null;
    if (o && App.sel.type === 'blur' && e.target.dataset.rz) target = { type: 'blur', id: o.id, rz: true };
    else if (o && App.sel.type === 'text' && t >= o.t0 && t < o.t1 && hitText(o)) target = { type: 'text', id: o.id };
    else if (o && App.sel.type === 'blur' && t >= o.t0 && t < o.t1 && hitBlur(o)) target = { type: 'blur', id: o.id };
    else if (o && App.sel.type === 'clip') target = { type: 'clip', id: o.id };
    else {
      const tx = [...P.texts].reverse().find(it => t >= it.t0 && t < it.t1 && hitText(it));
      const bl = !tx && [...P.blurs].reverse().find(b => t >= b.t0 && t < b.t1 && hitBlur(b));
      if (tx) target = { type: 'text', id: tx.id }; else if (bl) target = { type: 'blur', id: bl.id };
      if (target) { select({ type: target.type, id: target.id }); }
      else { if (App.sel) select(null); return; }
    }
    const item = (target.type === 'text' ? P.texts : target.type === 'blur' ? P.blurs : P.clips).find(x => x.id === target.id);
    d = { target, item, x0: e.clientX, y0: e.clientY, orig: JSON.parse(JSON.stringify(item)), cap: JSON.parse(JSON.stringify(P.cap)), W, H, k, moved: false };
    ov.setPointerCapture(e.pointerId); e.preventDefault();
  });
  ov.addEventListener('pointermove', e => {
    if (!d) return;
    const dx = (e.clientX - d.x0) / d.k, dy = (e.clientY - d.y0) / d.k;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    if (!d.moved) return;
    const P = App.P, it = d.item, o = d.orig;
    if (d.target.type === 'text') {
      if (it.kind === 'cap') P.cap.y = clamp(d.cap.y + dy / d.H, 0.05, 0.95);
      else { it.x = clamp(o.x + dx / d.W, 0.05, 0.95); it.y = clamp(o.y + dy / d.H, 0.04, 0.96); if (Math.abs(it.x - 0.5) < 0.015) it.x = 0.5; }
    } else if (d.target.type === 'blur') {
      if (d.target.rz) { it.w = clamp(o.w + dx / d.W, 0.04, 1 - o.x); it.h = clamp(o.h + dy / d.H, 0.03, 1 - o.y); }
      else { it.x = clamp(o.x + dx / d.W, 0, 1 - o.w); it.y = clamp(o.y + dy / d.H, 0, 1 - o.h); }
    } else if (d.target.type === 'clip') {
      const m = App.M[it.mid]; if (!m || !m.w) return;
      const [ax, ay, aw, ah] = P.tpl && P.tpl.on && P.fmt === '9:16' ? Render.tplArea(d.W, d.H) : [0, 0, d.W, d.H];
      const [, , dw, dh] = Render.placeRect(o, m.w, m.h, ax, ay, aw, ah);
      if (Math.abs(aw - dw) > 1) it.px = clamp(o.px + dx / (aw - dw), 0, 1);
      if (Math.abs(ah - dh) > 1) it.py = clamp(o.py + dy / (ah - dh), 0, 1);
    }
    live(); paintOverlay();
  });
  const up = () => { if (d && d.moved) commit(); else if (d && d.target.type === 'text' && App.sel && App.sel.id === d.target.id && d.wasSel) Panels.text(); d = null; };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', () => { d = null; });
  ov.addEventListener('dblclick', () => { if (App.sel && App.sel.type === 'text') Panels.text(); });
}

/* ---------- 바쁨 표시 ---------- */
function busy(on, msg) {
  let b = $('#busy');
  if (!on) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'busy'; b.className = 'busy'; document.body.appendChild(b); }
  b.innerHTML = `<div>${ic('loader-circle', 'spin')}<span>${esc(msg || '잠시만 기다려 주세요')}</span></div>`;
}

/* ---------- 시작 ---------- */
function boot() {
  if (!S.model) { S.model = isPC() ? 'small' : 'base'; saveS(); }
  $('#hSet').innerHTML = ic('settings');
  $('#eBack').innerHTML = ic('chevron-left'); $('#eUndo').innerHTML = ic('undo-2'); $('#eRedo').innerHTML = ic('redo-2');
  $('#tBack').innerHTML = ic('skip-back'); $('#tPlay').innerHTML = ic('play');
  $('#tZin').innerHTML = ic('zoom-in'); $('#tZout').innerHTML = ic('zoom-out');
  $('.ico-plus').outerHTML = ic('plus');
  Player.init($('#cv'));
  Player.on('time', t => { paintTc(); if (Player.playing) Timeline.setTime(t); if (App.sel && (App.sel.type === 'text' || App.sel.type === 'blur')) paintOverlay(); });
  Player.on('state', p => { const b = $('#tPlay'); b.innerHTML = ic(p ? 'pause' : 'play'); b.setAttribute('aria-label', p ? '멈춤' : '재생'); });
  Timeline.init({
    getP: () => App.P, getM: () => App.M, getSel: () => App.sel, time: () => Player.t,
    onScrub: t => { if (Player.playing) Player.pause(); Player.seek(t); },
    onSelect: s => select(s),
    onChange: fin => { if (fin) commit(); else live(); },
    onMenu: s => Panels.quick(s),
    onReorder: (id, to) => {
      const P = App.P, i = P.clips.findIndex(c => c.id === id); if (i < 0) return;
      if (to === i) { Timeline.render(); return; }
      const [c] = P.clips.splice(i, 1); P.clips.splice(clamp(to, 0, P.clips.length), 0, c);
      App.sel = { type: 'clip', id }; commit();
      const at = Render.layout(P).L.find(x => x.c.id === id);
      if (at) { Player.seek(at.start + 0.01); Timeline.setTime(Player.t, true); }
      toast('순서를 바꿨습니다', '', { label: '되돌리기', fn: () => undoRedo(-1) });
    }
  });
  initStageDrag();
  window.addEventListener('resize', debounce(() => { layoutStage(); paintOverlay(); }, 100));
  if (window.ResizeObserver) new ResizeObserver(debounce(() => { layoutStage(); paintOverlay(); }, 60)).observe($('#stage'));

  $('#newFile').onchange = async e => {
    const files = e.target.files; if (!files || !files.length) return;
    const P = blankProject(); App.P = P; App.M = App.M || {};
    showEditor(); Player.setProject(P, App.M); layoutStage();
    hist.list = [JSON.stringify(P)]; hist.i = 0;
    await addFiles(files); e.target.value = '';
    if (!P.clips.length) { showHome(); return; }
    Timeline.fit(); commit(); Player.seek(0);
    Render.fonts().then(() => Player.kick());
    if (P.clips.length > 1) hintOnce();
  };
  $('#projList').addEventListener('click', async e => {
    const o = e.target.closest('[data-open]'), m = e.target.closest('[data-more]');
    if (o) { const p = await Store.getProject(o.dataset.open); if (p) openProject(p); return; }
    if (m) Panels.projMenu(m.dataset.more);
  });
  $('#hSet').onclick = () => Panels.settings();
  $('#hFS').onclick = FS.toggle; $('#bFs').onclick = FS.toggle; $('#bInst').onclick = installSheet; $('#hInst2').onclick = installSheet;
  $('#bLater').onclick = () => { S.installDismissed = true; saveS(); paintInstall(); toast('설정에서 언제든 설치할 수 있습니다'); };
  $('#eBack').onclick = () => showHome();
  $('#eName').onclick = async () => { const v = await askText('작업 이름', App.P.name, { ok: '바꾸기' }); if (v) { App.P.name = v; commit(); } };
  $('#eUndo').onclick = () => undoRedo(-1); $('#eRedo').onclick = () => undoRedo(1);
  $('#eExport').onclick = () => { Player.pause(); Panels.exportSheet(); };
  $('#tPlay').onclick = () => { Player.audioCtx(); Player.toggle(); };
  $('#tBack').onclick = () => { Player.pause(); Player.seek(0); Timeline.setTime(0, true); };
  $('#tZin').onclick = () => Timeline.zoom(1.5); $('#tZout').onclick = () => Timeline.zoom(1 / 1.5);
  /* 도구 막대 */
  $('#tools').addEventListener('click', e => {
    const b = e.target.closest('[data-tool]'); if (!b || b.tagName === 'LABEL') return;
    const k = b.dataset.tool; Player.pause();
    if (k === 'desel') return select(null);
    if (Ops[k]) return Ops[k]();
    const fn = Panels[{ text: 'addText', cap: 'captions', blur: 'addBlur', music: 'addMusic', frame: 'frame', sound: 'sound', cvol: 'clipSound', cfit: 'clipFit', order: 'clipOrder', tedit: 'text', bedit: 'blur', medit: 'musicSound' }[k]];
    if (fn) fn();
  });
  document.addEventListener('change', async e => {
    const inp = e.target; if (!inp || inp.type !== 'file') return;
    if (inp.hasAttribute('data-add')) { Player.pause(); await addFiles(inp.files, { afterCurrent: true }); inp.value = ''; Timeline.fit(); commit(); hintOnce(); }
    else if (inp.hasAttribute('data-replace')) {
      const o = findSel(); const f = inp.files && inp.files[0]; inp.value = ''; if (!o || !f) return;
      const ms = await addFiles([f], { audio: false, noClip: true }).catch(() => []);
      /* addFiles가 클립을 하나 더 만들었으면 그 클립을 지우고 원래 클립의 원본만 바꿈 */
      const added = App.P.clips.filter(c => ms.some(m => m.id === c.mid) && c.id !== o.id);
      App.P.clips = App.P.clips.filter(c => !added.includes(c));
      if (ms[0]) { const m = ms[0]; o.mid = m.id; if (m.kind === 'image') { o.in = 0; o.out = Math.max(0.5, o.out - o.in); } else { o.in = Math.min(o.in, Math.max(0, m.dur - 0.5)); o.out = Math.min(m.dur, Math.max(o.in + 0.5, o.out)); } o.fit = autoFit(m); commit(); toast('원본을 바꿨습니다'); }
    }
  });
  document.addEventListener('keydown', e => {
    if ($('#ed').hidden || e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (e.code === 'Space') { e.preventDefault(); Player.toggle(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undoRedo(e.shiftKey ? 1 : -1); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); undoRedo(1); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && App.sel) { e.preventDefault(); Ops.del(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); Player.pause(); const t = Player.t + (e.key === 'ArrowLeft' ? -1 : 1) / 30 * (e.shiftKey ? 30 : 1); Player.seek(t); Timeline.setTime(Player.t, true); }
    else if (e.key === 's' && !e.ctrlKey && App.sel) Ops.split();
  });
  /* 브라우저 뒤로 가기: 시트 → 고르기 → 처음 화면 순서로 닫음 */
  window.addEventListener('popstate', () => {
    if (Sheet.cur) Sheet.close(); else if (App.sel) select(null); else if (!$('#ed').hidden) showHome();
    if (!$('#ed').hidden) history.pushState({ ed: 1 }, '');
  });
  paintInstall(); paintHome(); Render.fonts();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
boot();
