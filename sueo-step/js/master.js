'use strict';
/* 마스터 모드: 아바타의 수어를 이 기기에서 고쳐 저장합니다.
   고치는 화면은 studio/edit.js 가 맡고, 여기에는 저장, 목록, 파일로 주고받기만 있습니다.
   저장한 수어는 이 기기에서 그 낱말의 아바타가 나오는 모든 곳에 쓰입니다.
   전용 링크(주소 끝의 #master=열쇠)를 연 기기에서만 나옵니다. 여기에는 열쇠 자체가 아니라 확인하는 값(SHA-256)만 둡니다.
   이 저장소는 누구나 볼 수 있으니 열쇠를 코드나 커밋에 적지 마세요. 링크를 바꾸려면 LOCK 만 새 열쇠의 값으로 바꿉니다. */
const Master = {
  LOCK: '5c54e02d17b6c92c701b996c251ab62b0bfc5bdd390f9b018243dc61f9548ca6',
  KEY: 'sueo.masterKey',
  ok: false,
  async fits(k) { if (!k || !window.crypto || !crypto.subtle) return false; const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('') === Master.LOCK; },
  /* 앱을 열 때 이 기기에 열쇠가 있는지 확인합니다. 링크로 열었으면 열쇠를 저장하고 주소에서 지웁니다. */
  async unlock() {
    const m = /^#master=([\w-]+)$/.exec(location.hash); let k = ''; try { k = localStorage.getItem(Master.KEY) || ''; } catch (e) {}
    if (m) {
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
      if (await Master.fits(m[1]).catch(() => false)) {
        try { localStorage.setItem(Master.KEY, m[1]); } catch (e) {}
        Master.ok = true; S.master = true; saveS(); for (const w of Master.words) Master.fresh(w);
        toast('이 기기에서 마스터 모드를 쓸 수 있어요. 낱말장에서 낱말을 열어 보세요.'); return;
      }
      toast('마스터 모드 링크가 맞지 않아요. 가장 새로 받은 링크인지 확인해 주세요.', 'err');
    }
    Master.ok = await Master.fits(k).catch(() => false);
  },
  get on() { return Master.ok && !!S.master; },
  DB: 'sueo.master',
  /* 고친 낱말 이름(빨리 찾으려고 따로 적어 둠) */
  words: new Set((() => { try { return JSON.parse(localStorage.getItem('sueo.master') || '[]'); } catch (e) { return []; } })()),
  note() { try { localStorage.setItem('sueo.master', JSON.stringify([...Master.words])); } catch (e) {} },
  db: null,
  open() {
    if (!Master.db) Master.db = new Promise((ok, no) => {
      const r = indexedDB.open(Master.DB, 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('words', { keyPath: 'w' }); r.result.createObjectStore('drafts', { keyPath: 'w' }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => { Master.db = null; no(r.error); };
    });
    return Master.db;
  },
  async run(store, mode, f) { const d = await Master.open(); return new Promise((ok, no) => { const t = d.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); },
  get(w, store) { return Master.run(store || 'words', 'readonly', s => s.get(w)); },
  /* rec: { w, keys, mina, jun, at } */
  async save(rec) { await Master.run('words', 'readwrite', s => s.put(rec)); Master.words.add(rec.w); Master.note(); await Master.fresh(rec.w); },
  async remove(w) { await Master.run('words', 'readwrite', s => s.delete(w)); Master.words.delete(w); Master.note(); await Master.fresh(w); },
  draft(w, keys) { return Master.run('drafts', 'readwrite', s => (keys ? s.put({ w, keys }) : s.delete(w))).catch(() => {}); },
  async fresh(w) { if (BY_W[w]) for (const v of [Avatar.view, Avatar.view2]) { try { if (v) (await v).forget(Avatar.file(BY_W[w])); } catch (e) {} } },
  /* 아바타가 동작을 불러올 때 먼저 묻습니다: 고친 것이 있으면 그것을 씁니다. */
  FILE: null,
  async motion(id, file) {
    if (!Master.words.size) return null;
    await Master.ready; if (!Master.ok) return null;
    if (!Master.FILE) Master.FILE = new Map(ITEMS.map(it => [Avatar.file(it), it.w]));
    const w = Master.FILE.get(file); if (!Master.words.has(w)) return null;
    const r = await Master.get(w); return (r && r[id]) || null;
  },
  /* 고치는 화면 열기 */
  async edit(it) {
    if (!Master.ok) return;
    Sheet.close(); show('studio'); $('#sTitle').textContent = it.w;
    $('#sBody').innerHTML = '<div class="st-wait"><span class="st-spin"></span><p>고치는 도구를 불러오고 있어요</p></div>'; $('#sFoot').hidden = true;
    try {
      if (!Master.mod) Master.mod = import('../studio/edit.js' + (Master.tries ? '?r=' + Master.tries : '')).catch(e => { Master.mod = null; Master.tries = (Master.tries || 0) + 1; throw e; });
      const m = await Master.mod; if (curScreen !== 'studio') return;
      Master.page = m; await m.open(it);
    } catch (e) {
      console.warn(e); if (curScreen !== 'studio') return;
      $('#sBody').innerHTML = '<div class="st-wait"><p>고치는 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p><button class="btn" type="button">다시 불러오기</button></div>';
      $('#sBody .btn').onclick = () => Master.edit(it);
    }
  },
  page: null,
  cleanup() { if (Master.page) Master.page.close(); $('#sBody').innerHTML = ''; },
  close() { Master.cleanup(); show('home'); },
  /* ---------- 파일로 주고받기: 동작이 아니라 장면 목록만 담습니다 ---------- */
  async exportFile(ws) {
    const words = {}; for (const w of ws || [...Master.words]) { const r = await Master.get(w); if (r) words[w] = r.keys; }
    const n = Object.keys(words).length; if (!n) return 0;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'sueo-step', kind: 'master', ver: 1, words })], { type: 'application/json' }));
    a.download = `수어한걸음-고친수어-${dayStr()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    return n;
  },
  async importFile(file, step) {
    let d = null; try { d = JSON.parse(await file.text()); } catch (e) {}
    if (!d || d.app !== 'sueo-step' || d.kind !== 'master' || !d.words) throw new Error('file');
    const ws = Object.keys(d.words).filter(w => BY_W[w] && Avatar.has(BY_W[w]) && Array.isArray(d.words[w])), m = await import('../studio/maker.js');
    let n = 0; try { for (const w of ws) { step(n, ws.length); await Master.save(await m.build(w, d.words[w])); n++; } } finally { m.close(); }
    return n;
  },
  /* 고친 수어 목록 */
  sheet() {
    if (!Master.ok) return;
    const ws = [...Master.words].sort((a, b) => a.localeCompare(b, 'ko'));
    Sheet.open('고친 수어', `${ws.length ? `<div class="st-list">${ws.map(w => `<div class="st-li"><button class="btn quiet st-go" data-w="${esc(w)}">${esc(w)}</button><button class="ibtn" data-del="${esc(w)}" aria-label="${esc(w)} 처음 모습으로 되돌리기">${ic('trash-2')}</button></div>`).join('')}</div>` : '<p class="dim">아직 고친 수어가 없어요. 낱말장에서 낱말을 열고 <b class="one">아바타 고치기</b>를 눌러 보세요.</p>'}
      <div class="row2"><button class="btn" id="mExp"${ws.length ? '' : ' disabled'}>${ic('download')}<span class="one">내보내기</span></button><button class="btn" id="mImp">${ic('upload')}<span class="one">불러오기</span></button></div>
      <p class="dim">고친 수어는 이 기기에만 있어요. 내보낸 파일을 채팅으로 보내 주시면 모두가 보는 앱에 넣어 드려요.</p>
      <input type="file" id="mFile" accept="application/json,.json" hidden>`, box => {
      const list = $('.st-list', box); if (list) list.onclick = async e => {
        const g = e.target.closest('.st-go'), d = e.target.closest('[data-del]');
        if (g) { Master.edit(BY_W[g.dataset.w]); return; }
        if (!d) return;
        const v = await ask(`<h2 class="one">처음 모습으로 되돌릴까요?</h2><p class="dim">${esc(d.dataset.del)} 수어에서 고친 것이 이 기기에서 지워지고, 앱에 있던 동작이 다시 나와요.</p>`, [{ label: '취소', val: 0 }, { label: '되돌리기', val: 1, cls: 'pri' }]);
        if (v) { await Master.remove(d.dataset.del); await Master.draft(d.dataset.del); Master.sheet(); }
      };
      $('#mExp', box).onclick = async () => { const n = await Master.exportFile(); toast(n ? `고친 수어 ${n}개를 파일로 받았어요` : '파일을 만들지 못했어요', n ? '' : 'err'); };
      $('#mImp', box).onclick = () => $('#mFile', box).click();
      $('#mFile', box).onchange = async e => {
        const f = e.target.files[0]; if (!f) return; const b = $('#mImp', box), t = $('.one', b); b.disabled = true;
        try { const n = await Master.importFile(f, (i, all) => { t.textContent = `만드는 중 ${i + 1}/${all}`; }); toast(n ? `고친 수어 ${n}개를 불러왔어요` : '이 앱의 낱말이 들어 있지 않아요', n ? '' : 'err'); if (Sheet.cur && Sheet.cur.box === box) Master.sheet(); }
        catch (x) { console.warn(x); toast('수어 한 걸음에서 내보낸 파일인지 확인해 주세요', 'err'); b.disabled = false; t.textContent = '불러오기'; }
        e.target.value = '';
      };
    });
  }
};
Master.ready = Master.unlock();
window.addEventListener('hashchange', () => { if (/^#master=/.test(location.hash)) Master.ready = Master.unlock(); });
