'use strict';
/* 설정 창(시트)들: 글자, 자막, 가리기, 음악, 클립, 화면, 소리, 내보내기, 처음 화면 설정 */

/* ---------- 작은 부품 ---------- */
function segH(name, opts, cur) {
  return `<div class="seg" data-seg="${name}">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}" class="${String(v) === String(cur) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
}
function onSeg(box, name, fn) {
  const s = box.querySelector(`[data-seg="${name}"]`); if (!s) return;
  s.addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); fn(b.dataset.v);
  });
}
function rangeH(name, label, min, max, step, val, fmt) {
  return `<label class="field rng"><span class="rng-h"><span class="one">${esc(label)}</span><output class="num" data-out="${name}">${fmt(val)}</output></span>
    <input class="range" type="range" data-r="${name}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
}
function onRange(box, name, fmt, live1, done) {
  const r = box.querySelector(`[data-r="${name}"]`), o = box.querySelector(`[data-out="${name}"]`); if (!r) return;
  r.addEventListener('input', () => { const v = parseFloat(r.value); o.textContent = fmt(v); live1(v); live(); });
  r.addEventListener('change', () => { if (done) done(); commit(); });
}
function swH(name, label, on, sub) {
  return `<label class="row-set"><span class="grow"><b class="one">${esc(label)}</b>${sub ? `<span class="dim sub">${esc(sub)}</span>` : ''}</span>
    <span class="switch"><input type="checkbox" data-sw="${name}" ${on ? 'checked' : ''}><i></i></span></label>`;
}
function onSw(box, name, fn) { const s = box.querySelector(`[data-sw="${name}"]`); if (s) s.addEventListener('change', () => fn(s.checked)); }
const pct = v => Math.round(v * 100) + '%';
const sec = v => (Math.round(v * 10) / 10).toFixed(1) + '초';
/* 음성 인식 모델: '가장 정확하게'는 그래픽카드가 있는 PC에서만 보여 줌 */
const ASR_NAME = { base: '빠르게', small: '정확하게', large: '가장 정확하게' };
const ASR_NOTE = {
  base: '처음 한 번 약 80MB를 받습니다. 휴대폰에 알맞지만 틀리는 글자가 많습니다.',
  small: '처음 한 번 약 250MB를 받습니다. 휴대폰에서도 되지만 느립니다. 와이파이에서 쓰세요.',
  large: '처음 한 번 약 750MB를 받습니다. PC 그래픽카드로 돌려서 한국어를 가장 잘 알아듣습니다.'
};
function asrModels() {
  const L = [['base', ASR_NAME.base], ['small', ASR_NAME.small]];
  if (isPC() && 'gpu' in navigator) L.push(['large', ASR_NAME.large]);
  return L;
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e) { return false; }
}
function fileSize(n) { return n > 1e9 ? (n / 1e9).toFixed(1) + 'GB' : n > 1e6 ? Math.round(n / 1e6) + 'MB' : Math.max(1, Math.round(n / 1e3)) + 'KB'; }

const Panels = {};

/* ---------- 글자 ---------- */
Panels.addText = () => {
  const P = App.P, t = Player.t, dur = Render.duration(P);
  const at = Render.clipAt(P, t);
  const t1 = Math.min(dur, at ? Math.max(at.end, t + 2) : t + 3);
  const it = { id: uid(), t0: t, t1: t1 > t + 0.3 ? t1 : Math.min(dur, t + 3), text: '', kind: 'title', style: 'outline', font: 'pre', size: 84, x: 0.5, y: 0.2 };
  if (P.tpl && P.tpl.on && P.fmt === '9:16') it.y = 0.66;
  P.texts.push(it); App.sel = { type: 'text', id: it.id }; Timeline.render(); paintAll();
  Panels.text(true);
};
Panels.text = isNew => {
  const P = App.P, it = findSel(); if (!it) return;
  const cap = it.kind === 'cap', st = cap ? P.cap : it;
  const html = `<label class="field"><span>${cap ? '자막 글' : '넣을 글'}</span><textarea class="input ta" rows="2" data-t placeholder="${cap ? '자막' : '예) 여름성경학교 첫날'}">${esc(it.text)}</textarea></label>
    ${cap ? '<p class="dim">아래 모양은 모든 자막에 같이 적용됩니다.</p>' : ''}
    <div class="field"><span>모양</span>${segH('style', [['outline', '테두리'], ['yellow', '노랑'], ['box', '검은 띠'], ['white', '흰 띠'], ['shadow', '그림자']], st.style)}</div>
    <div class="field"><span>글꼴</span>${segH('font', Object.entries(FONTS).map(([k, f]) => [k, f.label]), st.font)}</div>
    ${rangeH('size', '크기', 32, 160, 2, st.size, v => Math.round(v))}
    <p class="dim">화면에서 글자를 끌어 옮길 수 있습니다. 나오는 시간은 아래 줄에서 양 끝을 끌어 바꾸세요.</p>
    <button class="btn pri wide" data-done>${ic('check')}<span>다 했어요</span></button>`;
  const box = Sheet.open(cap ? '자막 고치기' : '글자', html, b => {
    const ta = b.querySelector('[data-t]');
    ta.addEventListener('input', () => { it.text = ta.value; live(); paintOverlay(); });
    ta.addEventListener('change', () => commit());
    onSeg(b, 'style', v => { st.style = v; commit(); });
    onSeg(b, 'font', v => { st.font = v; Render.fonts().then(() => Player.kick()); commit(); });
    onRange(b, 'size', v => Math.round(v), v => { st.size = v; paintOverlay(); });
    b.querySelector('[data-done]').onclick = () => Sheet.close();
    if (isNew) setTimeout(() => ta.focus(), 60);
  }, {
    light: true,
    onClose: () => {
      const cur = App.P && App.P.texts.find(x => x.id === it.id);
      if (cur && !String(cur.text || '').trim()) { App.P.texts = App.P.texts.filter(x => x !== cur); App.sel = null; }
      commit();
    }
  });
  return box;
};

/* ---------- 자막 (음성 인식) ---------- */
let asrRun = null;
Panels.captions = () => {
  const P = App.P;
  const caps = () => App.P.texts.filter(x => x.kind === 'cap').sort((a, b) => a.t0 - b.t0);
  const listH = () => {
    const L = caps();
    if (!L.length) return '<p class="dim">아직 자막이 없습니다.</p>';
    return L.map(c => `<div class="cap-row" data-id="${c.id}"><button class="cap-t num" data-seek="${c.t0}">${tc(c.t0, 0)}</button><input class="input" data-cap="${c.id}" value="${esc(c.text)}"><button class="ibtn" data-cdel="${c.id}" aria-label="지우기">${ic('x')}</button></div>`).join('');
  };
  const html = `<div class="asr">
      <div class="field"><span>음성 인식</span>${segH('model', asrModels(), S.model)}</div>
      <p class="dim" data-mnote></p>
      <button class="btn pri wide" data-run>${ic('mic')}<span>말소리로 자막 만들기</span></button>
      <div class="prog" data-prog hidden><div class="bar"><i></i></div><span class="dim one" data-plabel></span><button class="btn sm quiet" data-stop>멈추기</button></div>
    </div>
    <div class="field"><span>자막 모양</span>${segH('style', [['outline', '테두리'], ['yellow', '노랑'], ['box', '검은 띠'], ['white', '흰 띠'], ['shadow', '그림자']], P.cap.style)}</div>
    <div class="field"><span>글꼴</span>${segH('font', Object.entries(FONTS).map(([k, f]) => [k, f.label]), P.cap.font)}</div>
    ${rangeH('size', '크기', 36, 120, 2, P.cap.size, v => Math.round(v))}
    ${rangeH('y', '높이', 0.1, 0.92, 0.01, P.cap.y, v => Math.round((1 - v) * 100) + '%')}
    <div class="cap-h"><b class="one">자막 목록</b><button class="btn sm" data-addcap>${ic('plus')}<span>여기에 넣기</span></button></div>
    <div class="cap-list" data-list>${listH()}</div>`;
  Sheet.open('자막', html, b => {
    const note = () => { b.querySelector('[data-mnote]').textContent = ASR_NOTE[S.model] || ASR_NOTE.base; };
    note();
    onSeg(b, 'model', v => { S.model = v; saveS(); note(); });
    onSeg(b, 'style', v => { App.P.cap.style = v; commit(); });
    onSeg(b, 'font', v => { App.P.cap.font = v; Render.fonts().then(() => Player.kick()); commit(); });
    onRange(b, 'size', v => Math.round(v), v => { App.P.cap.size = v; });
    onRange(b, 'y', v => Math.round((1 - v) * 100) + '%', v => { App.P.cap.y = v; });
    const repaint = () => { b.querySelector('[data-list]').innerHTML = listH(); };
    b.querySelector('[data-list]').addEventListener('input', e => {
      const id = e.target.dataset.cap; if (!id) return; const c = App.P.texts.find(x => x.id === id); if (c) { c.text = e.target.value; live(); }
    });
    b.querySelector('[data-list]').addEventListener('change', e => { if (e.target.dataset.cap) commit(); });
    b.querySelector('[data-list]').addEventListener('click', e => {
      const s = e.target.closest('[data-seek]'), d = e.target.closest('[data-cdel]');
      if (s) { Player.pause(); Player.seek(parseFloat(s.dataset.seek) + 0.01); Timeline.setTime(Player.t, true); }
      if (d) { App.P.texts = App.P.texts.filter(x => x.id !== d.dataset.cdel); commit(); repaint(); }
    });
    b.querySelector('[data-addcap]').onclick = () => {
      const t = Player.t, c = { id: uid(), t0: t, t1: Math.min(Render.duration(App.P), t + 2), text: '', kind: 'cap' };
      App.P.texts.push(c); App.sel = { type: 'text', id: c.id }; Timeline.render(); paintAll(); Panels.text(true);
    };
    const prog = b.querySelector('[data-prog]'), bar = prog.querySelector('i'), lab = b.querySelector('[data-plabel]'), run = b.querySelector('[data-run]');
    const show = (f, l) => { prog.hidden = false; run.hidden = true; bar.style.width = Math.round(clamp(f, 0, 1) * 100) + '%'; lab.textContent = l; };
    const end = () => { prog.hidden = true; run.hidden = false; asrRun = null; };
    b.querySelector('[data-stop]').onclick = () => { if (asrRun) asrRun.stop(); end(); toast('음성 인식을 멈췄습니다'); };
    run.onclick = async () => {
      if (!App.P.clips.length) return toast('먼저 영상을 넣어 주세요.');
      if (caps().length) {
        const v = await ask('<h2 class="one">자막을 새로 만들까요?</h2><p>지금 있는 자막은 지워집니다.</p>', [{ label: '그만두기', val: 0, cls: 'quiet' }, { label: '새로 만들기', val: 1, cls: 'pri' }]);
        if (!v) return;
      }
      Player.pause(); Player.release();
      /* 받아 둔 음성 인식 파일을 휴대폰이 지우지 않게 부탁 */
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
      show(0, '준비하는 중');
      try {
        const mod = await import('./asr.mjs?v=6');
        asrRun = mod.transcribe(App.P, App.M, { model: S.model, onProgress: show });
        const segs = await asrRun.done;
        if (!segs) return;
        App.P.texts = App.P.texts.filter(x => x.kind !== 'cap').concat(segs.map(s => ({ id: uid(), t0: s.t0, t1: s.t1, text: s.text, kind: 'cap' })));
        commit(); repaint();
        const asked = S.model;
        if (segs.fellBack) { S.model = segs.used; saveS(); note(); b.querySelectorAll('[data-seg="model"] [data-v]').forEach(x => x.classList.toggle('on', x.dataset.v === segs.used)); }
        const fb = segs.fellBack ? ` 이 기기에서는 '${ASR_NAME[asked]}'가 안 돼서 '${ASR_NAME[segs.used]}'로 했습니다.` : '';
        if (segs.fails && segs.fails.length) soundFail(segs.fails, segs.length);
        else toast(segs.length ? `자막 ${segs.length}개를 만들었습니다.${fb} 틀린 글자는 목록에서 고치세요.` : '알아들은 말이 없습니다.' + fb);
      } catch (e) {
        console.warn(e);
        asrFail(e);
      } finally { end(); }
    };
    if (asrRun) show(0, '작업 중');
  });
};

/* 일부 영상의 소리를 못 읽었을 때: 몇 번째 영상인지 알려 줌 */
function soundFail(fails, n) {
  const nums = fails.map(f => f.n + '번째').join(', ');
  const detail = `바로컷 음성 인식: 소리를 읽지 못한 영상\n${fails.map(f => `${f.n}번째 (${f.name}): ${f.why}`).join('\n')}\n브라우저: ${navigator.userAgent}`;
  ask(`<h2 class="one">못 읽은 영상이 있습니다</h2><p>${n ? `자막 ${n}개를 만들었지만 ` : ''}${esc(nums)} 영상의 소리는 읽지 못해서 그 부분은 자막이 없습니다. 한 번 더 해 보고, 그래도 안 되면 아래 내용을 복사해 Claude에게 보내 주세요.</p><pre class="err-detail">${esc(detail)}</pre>`,
    [{ label: '내용 복사', val: 'copy', cls: 'quiet' }, { label: '닫기', val: 0, cls: 'pri' }]).then(async v => { if (v === 'copy') toast((await copyText(detail)) ? '복사했습니다. Claude에게 붙여 넣어 보내 주세요.' : '복사하지 못했습니다.'); });
}

/* 음성 인식이 안 될 때: 어느 단계에서 왜 안 됐는지 보여 주고 복사할 수 있게 */
function asrFail(e) {
  const msg = String((e && e.message) || e || '알 수 없는 오류');
  const net = /fetch|network|인터넷|load failed/i.test(msg);
  const mem = /memory|메모리|allocation|out of/i.test(msg);
  const hint = net ? '인터넷 연결을 확인한 뒤 다시 해 보세요. 와이파이에서 하면 더 잘 됩니다.'
    : mem ? "휴대폰 메모리가 모자랍니다. 다른 앱을 닫고 '빠르게'로 다시 해 보세요."
    : e && e.stage === 'sound' ? '영상의 소리를 읽지 못했습니다. 영상에 소리가 있는지 확인해 주세요.'
    : '한 번 더 해 보고, 그래도 안 되면 아래 내용을 복사해 Claude에게 보내 주세요.';
  const detail = `바로컷 음성 인식 오류\n단계: ${(e && e.stageLabel) || '알 수 없음'}\n모델: ${S.model}\n내용: ${msg}\n브라우저: ${navigator.userAgent}`;
  ask(`<h2 class="one">음성 인식이 되지 않았습니다</h2><p>${esc(hint)}</p><pre class="err-detail">${esc(detail)}</pre>`,
    [{ label: '내용 복사', val: 'copy', cls: 'quiet' }, { label: '닫기', val: 0, cls: 'pri' }]).then(async v => { if (v === 'copy') toast((await copyText(detail)) ? '복사했습니다. Claude에게 붙여 넣어 보내 주세요.' : '복사하지 못했습니다.'); });
}

/* ---------- 꾹 눌렀을 때 메뉴 ---------- */
Panels.quick = s => {
  const o = findSel(); if (!o || !s) return;
  const P = App.P, t = Player.t;
  const name = { clip: '영상', text: o.kind === 'cap' ? '자막' : '글자', blur: '가리기', music: '음악' }[s.type];
  let on;
  if (s.type === 'clip') { const at = Render.clipAt(P, t); on = !!(at && at.c.id === o.id && at.local - o.in > 0.1 && o.out - at.local > 0.1); }
  else if (s.type === 'music') on = t > o.t0 + 0.1 && t < o.t0 + (o.out - o.in) - 0.1;
  else on = t > o.t0 + 0.1 && t < o.t1 - 0.1;
  const L = [];
  if (s.type === 'text') L.push(['tedit', 'type', '글자 고치기']);
  if (s.type === 'blur') L.push(['bedit', 'sliders-horizontal', '흐린 정도']);
  if (s.type === 'clip') L.push(['cvol', 'volume-2', '소리 크기']);
  if (s.type === 'music') L.push(['medit', 'volume-2', '소리 크기']);
  if (on) L.push(['split', 'scissors', '가운데 선에서 자르기']);
  if (s.type !== 'music') L.push(['dup', 'copy', '복제하기']);
  if (s.type === 'clip' && P.clips.length > 1) {
    const i = P.clips.indexOf(o);
    if (i > 0) L.push(['first', 'arrow-left-to-line', '맨 앞으로']);
    if (i < P.clips.length - 1) L.push(['last', 'arrow-right-to-line', '맨 뒤로']);
  }
  L.push(['del', 'trash-2', '지우기']);
  const tip = s.type === 'clip' ? '꾹 누른 채로 끌면 순서를 바꿉니다.' : '꾹 누른 채로 끌면 나오는 때를 옮깁니다.';
  Sheet.open(name, `<div class="quick">${L.map(([k, i, l]) => `<button class="btn wide${k === 'del' ? ' danger' : ''}" data-q="${k}">${ic(i)}<span class="one">${l}</span></button>`).join('')}</div><p class="dim">${tip}</p>`, b => {
    b.querySelector('.quick').onclick = e => {
      const k = (e.target.closest('[data-q]') || {}).dataset; if (!k) return;
      const q = k.q;
      Sheet.close();
      if (q === 'first' || q === 'last') {
        const i = P.clips.indexOf(o); if (i < 0) return;
        P.clips.splice(i, 1); if (q === 'first') P.clips.unshift(o); else P.clips.push(o);
        commit(); const at = Render.layout(P).L.find(x => x.c.id === o.id);
        if (at) { Player.seek(at.start + 0.01); Timeline.setTime(Player.t, true); }
        toast(q === 'first' ? '맨 앞으로 옮겼습니다' : '맨 뒤로 옮겼습니다', '', { label: '되돌리기', fn: () => undoRedo(-1) });
        return;
      }
      if (Ops[q]) return Ops[q]();
      const fn = { tedit: Panels.text, bedit: Panels.blur, cvol: Panels.clipSound, medit: Panels.musicSound }[q];
      if (fn) setTimeout(() => fn(), 0);
    };
  }, { light: true });
};

/* ---------- 가리기 ---------- */
Panels.addBlur = () => {
  const P = App.P, t = Player.t, at = Render.clipAt(P, t), dur = Render.duration(P);
  if (!P.clips.length) return toast('먼저 영상을 넣어 주세요.');
  const t1 = at ? Math.max(at.end, Math.min(dur, t + 1)) : Math.min(dur, t + 3);
  const b = { id: uid(), t0: t, t1: t1 > t + 0.2 ? t1 : dur, x: 0.3, y: 0.38, w: 0.4, h: 0.16, amt: 0.6, shape: 'rect' };
  P.blurs.push(b); App.sel = { type: 'blur', id: b.id }; commit();
  toast('화면에서 상자를 끌어 가릴 곳에 맞추세요. 오른쪽 아래 점으로 크기를 바꿉니다.');
};
Panels.blur = () => {
  const o = findSel(); if (!o) return;
  Sheet.open('가리기', `${rangeH('amt', '흐린 정도', 0.1, 1, 0.05, o.amt == null ? 0.6 : o.amt, pct)}
    <div class="field"><span>모양</span>${segH('shape', [['rect', '네모'], ['round', '동그라미']], o.shape || 'rect')}</div>
    <p class="dim">얼굴이나 이름표처럼 보이면 안 되는 곳을 흐리게 합니다. 화면에서 상자를 끌어 옮기세요.</p>`, b => {
    onRange(b, 'amt', pct, v => { o.amt = v; });
    onSeg(b, 'shape', v => { o.shape = v; commit(); });
  }, { light: true });
};

/* ---------- 음악 ---------- */
Panels.addMusic = () => {
  const P = App.P;
  const list = () => P.music.length ? P.music.map(m => `<div class="row-set"><span class="grow one">${esc((App.M[m.mid] || {}).name || '음악')}</span><button class="btn sm" data-msel="${m.id}">고르기</button></div>`).join('') : '<p class="dim">휴대폰에 있는 음악 파일(mp3, m4a)을 넣을 수 있습니다. 유튜브에 올릴 때는 저작권이 괜찮은 음악만 쓰세요.</p>';
  Sheet.open('음악', `<label class="btn pri wide"><input type="file" accept="audio/*,.mp3,.m4a,.wav,.aac" hidden data-mfile>${ic('music')}<span>음악 파일 고르기</span></label><div class="stack" data-ml>${list()}</div>`, b => {
    b.querySelector('[data-mfile]').onchange = async e => {
      const f = e.target.files; if (!f || !f.length) return;
      const ms = await addFiles(f, { audio: true }); e.target.value = '';
      ms.forEach(m => addMusicItem(m));
      if (ms.length) { const last = App.P.music[App.P.music.length - 1]; App.sel = { type: 'music', id: last.id }; commit(); Sheet.close(); toast('음악을 넣었습니다. 소리 크기는 [소리]에서 바꿉니다.'); }
    };
    b.querySelector('[data-ml]').addEventListener('click', e => { const s = e.target.closest('[data-msel]'); if (s) { Sheet.close(); select({ type: 'music', id: s.dataset.msel }); } });
  });
};
Panels.musicSound = () => {
  const o = findSel(); if (!o) return;
  Sheet.open('음악 소리', `${rangeH('vol', '크기', 0, 1.5, 0.05, o.vol, pct)}${rangeH('fin', '서서히 커지기', 0, 5, 0.5, o.fin || 0, sec)}${rangeH('fout', '서서히 작아지기', 0, 5, 0.5, o.fout || 0, sec)}`, b => {
    onRange(b, 'vol', pct, v => { o.vol = v; });
    onRange(b, 'fin', sec, v => { o.fin = v; });
    onRange(b, 'fout', sec, v => { o.fout = v; });
  }, { light: true });
};

/* ---------- 클립 ---------- */
Panels.clipSound = () => {
  const o = findSel(); if (!o) return;
  Sheet.open('클립 소리', `${swH('mute', '소리 끄기', o.mute)}${rangeH('vol', '크기', 0, 2, 0.05, o.vol == null ? 1 : o.vol, pct)}
    ${rangeH('fin', '서서히 커지기', 0, 3, 0.25, o.fin || 0, sec)}${rangeH('fout', '서서히 작아지기', 0, 3, 0.25, o.fout || 0, sec)}
    <button class="btn wide" data-all>${ic('volume-2')}<span>모든 클립에 같은 크기</span></button>`, b => {
    onSw(b, 'mute', v => { o.mute = v; commit(); });
    onRange(b, 'vol', pct, v => { o.vol = v; });
    onRange(b, 'fin', sec, v => { o.fin = v; });
    onRange(b, 'fout', sec, v => { o.fout = v; });
    b.querySelector('[data-all]').onclick = () => { App.P.clips.forEach(c => { c.vol = o.vol; c.mute = o.mute; }); commit(); toast('모든 클립의 소리 크기를 맞췄습니다'); };
  }, { light: true });
};
Panels.clipFit = () => {
  const o = findSel(); if (!o) return;
  Sheet.open('화면 맞추기', `<div class="field"><span>맞추는 방법</span>${segH('fit', [['cover', '꽉 채우기'], ['contain', '전체 보이기']], o.fit)}</div>
    ${rangeH('zoom', '확대', 1, 3, 0.05, o.zoom || 1, v => v.toFixed(2) + '배')}
    <p class="dim">화면을 끌어 보이는 곳을 옮길 수 있습니다.</p>
    <button class="btn wide" data-center>${ic('maximize')}<span>가운데로 되돌리기</span></button>`, b => {
    onSeg(b, 'fit', v => { o.fit = v; commit(); });
    onRange(b, 'zoom', v => v.toFixed(2) + '배', v => { o.zoom = v; });
    b.querySelector('[data-center]').onclick = () => { o.px = 0.5; o.py = 0.5; o.zoom = 1; b.querySelector('[data-r="zoom"]').value = 1; b.querySelector('[data-out="zoom"]').textContent = '1.00배'; commit(); };
  }, { light: true });
};
Panels.clipOrder = () => {
  const o = findSel(); if (!o) return;
  const move = d => {
    const L = App.P.clips, i = L.indexOf(o), j = i + d; if (j < 0 || j >= L.length) return toast(d < 0 ? '이미 맨 앞입니다' : '이미 맨 뒤입니다');
    L.splice(i, 1); L.splice(j, 0, o); commit();
    const s = Render.layout(App.P).L.find(x => x.c === o); if (s) { Player.seek(s.start + 0.01); Timeline.setTime(Player.t, true); }
  };
  Sheet.open('순서 바꾸기', `<div class="two"><button class="btn lg" data-m="-1">${ic('chevron-left')}<span>앞으로</span></button><button class="btn lg" data-m="1"><span>뒤로</span>${ic('chevron-right')}</button></div>`, b => {
    b.querySelectorAll('[data-m]').forEach(x => { x.onclick = () => move(parseInt(x.dataset.m, 10)); });
  }, { light: true });
};

/* ---------- 화면 ---------- */
Panels.frame = () => {
  const P = App.P;
  const tplH = () => P.fmt !== '9:16' ? '<p class="dim">교회 쇼츠 틀은 세로 화면에서만 씁니다.</p>' : `${swH('tpl', '교회 쇼츠 틀', P.tpl.on, '위에 제목, 아래에 설교자가 들어가는 틀')}
      <div class="tpl-f stack" ${P.tpl.on ? '' : 'hidden'}>
        <label class="field"><span>제목</span><input class="input" data-tp="title" value="${esc(P.tpl.title)}" placeholder="예) 하나님의 사랑"></label>
        <label class="field"><span>교회 이름 (오른쪽 위)</span><textarea class="input ta" rows="2" data-tp="church">${esc(P.tpl.church)}</textarea></label>
        <label class="field"><span>아래 글</span><textarea class="input ta" rows="2" data-tp="foot">${esc(P.tpl.foot)}</textarea></label>
      </div>`;
  Sheet.open('화면', `<div class="field"><span>화면 비율</span>${segH('fmt', [['9:16', '9:16 쇼츠'], ['1:1', '1:1'], ['4:5', '4:5'], ['16:9', '16:9']], P.fmt)}</div>
    <div class="field"><span>남는 칸</span>${segH('bg', [['blur', '흐린 화면'], ['black', '검정']], P.bg)}</div>
    <div class="stack" data-tpl>${tplH()}</div>`, b => {
    const bindTpl = () => {
      onSw(b, 'tpl', v => { P.tpl.on = v; if (v && !P.tpl.title) P.tpl.title = P.name === '새 쇼츠' ? '' : P.name; b.querySelector('.tpl-f').hidden = !v; Render.fonts().then(() => Player.kick()); commit(); });
      b.querySelectorAll('[data-tp]').forEach(x => {
        x.addEventListener('input', () => { P.tpl[x.dataset.tp] = x.value; live(); });
        x.addEventListener('change', () => {
          if (x.dataset.tp !== 'title') { S[x.dataset.tp] = x.value; saveS(); }
          else if (x.value.trim() && P.name === '새 쇼츠') P.name = x.value.trim();
          commit();
        });
      });
    };
    onSeg(b, 'fmt', v => { P.fmt = v; b.querySelector('[data-tpl]').innerHTML = tplH(); bindTpl(); layoutStage(); commit(); });
    onSeg(b, 'bg', v => { P.bg = v; commit(); });
    bindTpl();
  });
};
Panels.sound = () => {
  const P = App.P;
  Sheet.open('소리', `${swH('voice', '말소리 또렷하게', P.aud.voice, '웅웅거림을 줄이고 작은 말소리를 키웁니다')}
    ${swH('norm', '소리 크기 맞추기', P.aud.norm, '내보낼 때 전체 소리를 알맞게 키웁니다')}
    <p class="dim">클립 하나의 소리는 그 클립을 고른 뒤 [소리]에서 바꿉니다.</p>`, b => {
    Player.audioCtx();
    onSw(b, 'voice', v => { P.aud.voice = v; commit(); });
    onSw(b, 'norm', v => { P.aud.norm = v; commit(); });
  });
};

/* ---------- 내보내기 ---------- */
let outDir = null;
async function getOutDir() {
  if (outDir) return outDir;
  try { outDir = await Store.get('outDir'); } catch (e) { outDir = null; }
  return outDir;
}
async function pickOutDir() {
  try { const h = await window.showDirectoryPicker({ id: 'barocut-out', mode: 'readwrite' }); outDir = h; await Store.set('outDir', h); return h; }
  catch (e) { return null; }
}
async function canWrite(h) {
  try {
    if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
    return (await h.requestPermission({ mode: 'readwrite' })) === 'granted';
  } catch (e) { return false; }
}
function outName(P, o) {
  const parts = [String(o.title || '').trim() || P.name || '바로컷'];
  if (o.date) parts.push(today());
  if (String(o.suffix || '').trim()) parts.push(o.suffix.trim());
  return safeName(parts.join(' '));
}
Panels.exportSheet = () => {
  const P = App.P;
  if (!P.clips.length) return toast('먼저 영상을 넣어 주세요.');
  const canDir = !!window.showDirectoryPicker && !inFrame;
  const o = { title: P.tpl && P.tpl.title ? P.tpl.title : (P.name === '새 쇼츠' ? '' : P.name), date: S.addDate !== false, suffix: S.suffix || '', q: S.quality || 1080 };
  const html = `<div class="stack" data-form>
      <label class="field"><span>제목 (파일 이름, 유튜브 제목)</span><input class="input" data-o="title" value="${esc(o.title)}" placeholder="예) 여름성경학교 첫날"></label>
      <label class="field"><span>덧붙일 말</span><input class="input" data-o="suffix" value="${esc(o.suffix)}" placeholder="예) 수요예배"></label>
      ${swH('date', '오늘 날짜 넣기', o.date)}
      <p class="dim one" data-fname></p>
      <div class="field"><span>화질</span>${segH('q', [[1080, '1080p'], [720, '720p 빠르게']], o.q)}</div>
      <button class="btn pri wide lg" data-go>${ic('download')}<span>영상 만들기</span></button>
    </div>
    <div class="prog big" data-prog hidden><div class="bar"><i></i></div><span class="dim one" data-plabel></span><p class="dim">만드는 동안 화면을 끄거나 다른 앱으로 가면 멈출 수 있습니다.</p><button class="btn quiet" data-stop>멈추기</button></div>
    <div class="stack" data-done hidden></div>`;
  let job = null, made = null;
  Sheet.open('내보내기', html, b => {
    const fname = () => { b.querySelector('[data-fname]').textContent = outName(P, o) + '.mp4'; };
    fname();
    b.querySelectorAll('[data-o]').forEach(x => x.addEventListener('input', () => { o[x.dataset.o] = x.value; fname(); }));
    onSw(b, 'date', v => { o.date = v; fname(); });
    onSeg(b, 'q', v => { o.q = parseInt(v, 10); });
    const prog = b.querySelector('[data-prog]'), bar = prog.querySelector('i'), lab = b.querySelector('[data-plabel]');
    b.querySelector('[data-stop]').onclick = () => { if (job) job.stop(); };
    b.querySelector('[data-go]').onclick = async () => {
      S.addDate = o.date; S.suffix = o.suffix; S.quality = o.q; saveS();
      if (o.title && P.tpl && !P.tpl.title && P.tpl.on) P.tpl.title = o.title;
      if (String(o.title || '').trim() && P.name === '새 쇼츠') { P.name = o.title.trim(); commit(); }
      b.querySelector('[data-form]').hidden = true; prog.hidden = false;
      const show = (f, l) => { bar.style.width = Math.round(clamp(f, 0, 1) * 100) + '%'; lab.textContent = l; };
      show(0, '준비하는 중');
      try {
        Player.release();
        const mod = await import('./export.mjs?v=6');
        job = mod.exportVideo(P, App.M, { quality: o.q, onProgress: show });
        const blob = await job.done;
        job = null;
        if (!blob) { prog.hidden = true; b.querySelector('[data-form]').hidden = false; toast('만들기를 멈췄습니다'); return; }
        made = { blob, name: outName(P, o), title: [String(o.title || '').trim() || P.name, o.date ? today() : '', String(o.suffix || '').trim()].filter(Boolean).join(' ') };
        prog.hidden = true; doneView();
        if (blob.noAudio) toast('이 브라우저에서는 소리를 넣지 못했습니다. 크롬에서 다시 만들어 보세요.', 'err');
      } catch (e) {
        console.warn(e); job = null;
        prog.hidden = true; b.querySelector('[data-form]').hidden = false;
        ask(`<h2 class="one">영상을 만들지 못했습니다</h2><p>${esc(e && e.userMsg || '이 브라우저에서 영상 만들기가 실패했습니다. 크롬이나 사파리 최신판에서 다시 해 보세요.')}</p><p class="dim">${esc(String(e && e.message || e).slice(0, 160))}</p>`, [{ label: '확인', val: 1, cls: 'pri' }]);
      }
    };
    async function doneView() {
      const d = b.querySelector('[data-done]'); d.hidden = false;
      const file = new File([made.blob], made.name + '.mp4', { type: 'video/mp4' });
      const canShare = navigator.canShare && navigator.canShare({ files: [file] });
      const dir = canDir ? await getOutDir() : null;
      d.innerHTML = `<div class="done-h">${ic('check')}<b class="one">${esc(made.name)}.mp4</b><span class="dim num">${fileSize(made.blob.size)}</span></div>
        <video class="done-v" controls playsinline src="${URL.createObjectURL(made.blob)}"></video>
        ${canDir ? `<button class="btn pri wide lg" data-dir>${ic('folder-open')}<span class="one">${dir ? '예배도우미 폴더에 저장' : '예배도우미 폴더 고르고 저장'}</span></button>` : ''}
        ${canShare ? `<button class="btn ${canDir ? '' : 'pri'} wide lg" data-share>${ic('share-2')}<span>유튜브 등으로 보내기</span></button>` : ''}
        <button class="btn wide lg ${!canDir && !canShare ? 'pri' : ''}" data-dl>${ic('download')}<span>기기에 저장</span></button>
        ${canDir ? '<p class="dim">예배도우미가 이 폴더를 지켜보다가 영상 관리로 가져가 올립니다. 처음 한 번은 설정에서 안내 글을 PC 클로드에 붙여 넣어 주세요.</p>' : '<p class="dim">보내기를 누르고 YouTube를 고르면 바로 쇼츠로 올릴 수 있습니다.</p>'}`;
      const dl = d.querySelector('[data-dl]');
      dl.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(made.blob); a.download = made.name + '.mp4'; document.body.appendChild(a); a.click(); a.remove(); toast('저장을 시작했습니다. 다운로드 폴더를 확인하세요.'); };
      const sh = d.querySelector('[data-share]');
      if (sh) sh.onclick = async () => { try { await navigator.share({ files: [file], title: made.title }); } catch (e) { if (e && e.name !== 'AbortError') toast('보내기를 하지 못했습니다. [기기에 저장]을 써 주세요.', 'err'); } };
      const db = d.querySelector('[data-dir]');
      if (db) db.onclick = async () => {
        let h = await getOutDir(); if (!h) h = await pickOutDir(); if (!h) return;
        if (!(await canWrite(h))) { h = await pickOutDir(); if (!h || !(await canWrite(h))) return toast('폴더에 저장할 권한이 없습니다.', 'err'); }
        try {
          let name = made.name, n = 2;
          for (;;) { try { await h.getFileHandle(name + '.mp4'); name = `${made.name} (${n++})`; } catch (e) { break; } }
          const json = { app: 'barocut', title: made.title, kind: P.fmt === '9:16' ? 'shorts' : 'video', made: new Date().toISOString() };
          const jw = await (await h.getFileHandle(name + '.json', { create: true })).createWritable(); await jw.write(JSON.stringify(json, null, 2)); await jw.close();
          const vw = await (await h.getFileHandle(name + '.mp4', { create: true })).createWritable(); await vw.write(made.blob); await vw.close();
          toast(`'${h.name}' 폴더에 저장했습니다`);
          db.disabled = true; db.querySelector('span').textContent = '폴더에 저장했습니다';
        } catch (e) { console.warn(e); toast('폴더에 저장하지 못했습니다. 폴더를 다시 골라 주세요.', 'err'); outDir = null; Store.set('outDir', null); }
      };
    }
  }, { onClose: () => { if (job) job.stop(); } });
};

/* ---------- 처음 화면: 작업 메뉴 ---------- */
Panels.projMenu = async id => {
  const p = await Store.getProject(id); if (!p) return;
  const v = await ask(`<h2 class="one">${esc(p.name || '이름 없음')}</h2>`, [{ label: '지우기', val: 'del', cls: 'quiet danger' }, { label: '복제', val: 'dup', cls: 'quiet' }, { label: '이름 바꾸기', val: 'ren', cls: 'pri' }]);
  if (v === 'ren') { const n = await askText('작업 이름', p.name, { ok: '바꾸기' }); if (n) { p.name = n; await Store.putProject(p); paintHome(); } }
  else if (v === 'dup') { const q = JSON.parse(JSON.stringify(p)); q.id = uid(); q.name = p.name + ' 사본'; q.created = q.updated = Date.now(); await Store.putProject(q); paintHome(); toast('복제했습니다'); }
  else if (v === 'del') {
    const ok = await ask(`<h2 class="one">이 작업을 지울까요?</h2><p>되살릴 수 없습니다. 원래 찍은 영상 파일은 휴대폰에 그대로 있습니다.</p>`, [{ label: '그만두기', val: 0, cls: 'quiet' }, { label: '지우기', val: 1, cls: 'pri danger-bg' }]);
    if (ok) { await Store.delProject(id); await Store.cleanMedia(); paintHome(); toast('지웠습니다'); }
  }
};

/* ---------- 처음 화면: 설정 ---------- */
function pcPrompt(dirName) {
  return `예배 준비 도우미의 [영상 관리]에 '바로컷 폴더 지켜보기' 기능을 넣어 주세요.

1. 설정에 지켜볼 폴더를 고르는 칸을 만들어 주세요. 바로컷이 영상을 저장하는 폴더입니다${dirName ? ` (지금 폴더 이름: ${dirName})` : ''}.
2. 그 폴더에 .mp4 파일이 새로 생기면, 파일 크기가 2초 넘게 그대로일 때(다 저장된 뒤)만 다뤄 주세요.
3. 같은 이름의 .json 파일이 있으면 그 안의 title을 유튜브 제목으로 쓰고, 없으면 파일 이름(확장자 뺀 것)을 제목으로 써 주세요.
4. kind가 "shorts"이면 쇼츠로, 아니면 일반 영상으로, 지금 쓰는 요일별 예약 설정에 맞춰 업로드 대기열에 넣어 주세요.
5. 다 올린 영상과 json은 그 폴더 안의 '올림' 폴더로 옮겨 주세요. 실패하면 그대로 두고 영상 관리 화면에 이유를 보여 주세요.
6. 휴대폰 예배 리모컨의 영상 탭에서도 이 대기열이 보이고, 멈추기·지우기가 되게 해 주세요.

json 모양 예:
{"app":"barocut","title":"여름성경학교 첫날 2026-08-26 수요예배","kind":"shorts","made":"2026-08-26T12:00:00.000Z"}`;
}
Panels.settings = async () => {
  const canDir = !!window.showDirectoryPicker && !inFrame;
  const dir = canDir ? await getOutDir() : null;
  let est = '';
  try { const e = await navigator.storage.estimate(); est = `${fileSize(e.usage || 0)} 사용 중`; } catch (e) {}
  const html = `<section class="set-sec"><h3>예배도우미 연결</h3>
      ${canDir ? `<div class="row-set"><span class="grow"><b class="one">저장 폴더</b><span class="dim sub one" data-dname>${dir ? esc(dir.name) : '아직 고르지 않음'}</span></span><button class="btn sm" data-pick>${dir ? '바꾸기' : '고르기'}</button></div>`
      : '<p class="dim">폴더 저장은 PC의 크롬·엣지에서 됩니다. 휴대폰에서는 내보낸 뒤 [유튜브 등으로 보내기]를 쓰세요.</p>'}
      <p class="dim">처음 한 번, 아래 글을 교회 PC의 클로드에 붙여 넣으면 예배도우미가 이 폴더의 영상을 알아서 올립니다.</p>
      <button class="btn wide" data-copy>${ic('copy')}<span>PC 클로드에 붙여 넣을 글 복사</span></button></section>
    <section class="set-sec"><h3>자막</h3><div class="field"><span>음성 인식</span>${segH('model', asrModels(), S.model)}</div><p class="dim" data-mnote2>${esc(ASR_NOTE[S.model] || ASR_NOTE.base)}</p></section>
    <section class="set-sec"><h3>교회 쇼츠 틀 기본값</h3>
      <label class="field"><span>교회 이름</span><textarea class="input ta" rows="2" data-s="church">${esc(S.church)}</textarea></label>
      <label class="field"><span>아래 글</span><textarea class="input ta" rows="2" data-s="foot">${esc(S.foot)}</textarea></label></section>
    <section class="set-sec"><h3>앱</h3>
      ${isPC() ? '' : swH('autoFS', '자동 전체화면', S.autoFS, '화면을 누르면 전체화면으로 바꿉니다')}
      <div class="row-set"><span class="grow"><b class="one">홈 화면에 설치</b></span><button class="btn sm" data-inst>방법 보기</button></div>
      <div class="row-set"><span class="grow"><b class="one">저장 공간</b><span class="dim sub one">${esc(est)}</span></span><button class="btn sm" data-clean>정리</button></div></section>
    <section class="set-sec"><h3>오픈소스</h3><p class="dim">Mediabunny (MPL-2.0), Transformers.js와 Whisper (Apache-2.0, MIT), Lucide 아이콘 (ISC), Pretendard·마루부리 (OFL), 여기어때 잘난체. 모두 무료로 쓸 수 있는 공개 소프트웨어입니다.</p></section>`;
  Sheet.open('설정', html, b => {
    const pk = b.querySelector('[data-pick]');
    if (pk) pk.onclick = async () => { const h = await pickOutDir(); if (h) { b.querySelector('[data-dname]').textContent = h.name; pk.textContent = '바꾸기'; toast(`'${h.name}' 폴더로 정했습니다`); } };
    b.querySelector('[data-copy]').onclick = async () => { const d = canDir ? await getOutDir() : null; toast((await copyText(pcPrompt(d && d.name))) ? '복사했습니다. 교회 PC의 클로드에 붙여 넣으세요.' : '복사하지 못했습니다.', 'ok'); };
    onSeg(b, 'model', v => { S.model = v; saveS(); b.querySelector('[data-mnote2]').textContent = ASR_NOTE[v] || ASR_NOTE.base; });
    b.querySelectorAll('[data-s]').forEach(x => x.addEventListener('change', () => { S[x.dataset.s] = x.value; saveS(); toast('저장했습니다'); }));
    onSw(b, 'autoFS', v => { S.autoFS = v; saveS(); });
    b.querySelector('[data-inst]').onclick = () => { Sheet.close(); installSheet(); };
    b.querySelector('[data-clean]').onclick = async () => { const n = await Store.cleanMedia(); toast(n ? `안 쓰는 원본 ${n}개를 지웠습니다` : '지울 것이 없습니다'); };
  });
};
