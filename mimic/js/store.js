'use strict';
/* 저장: IndexedDB 'mimic'. 동작(clips), 원본 영상(videos), 직접 만든 캐릭터(chars)를 이 기기에만 둡니다. */
const Store = (() => {
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((ok, no) => {
      let r; try { r = indexedDB.open('mimic', 2); } catch (e) { no(e); return; }
      r.onupgradeneeded = e => { const d = r.result; if (e.oldVersion < 1) { d.createObjectStore('clips', { keyPath: 'id' }); d.createObjectStore('videos'); } if (e.oldVersion < 2) d.createObjectStore('chars', { keyPath: 'id' }); };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbP = null; }; ok(r.result); }; r.onerror = () => no(r.error);
    });
    dbP.catch(() => { dbP = null; });
    return dbP;
  }
  const tx = (store, mode, fn) => db().then(d => new Promise((ok, no) => {
    const t = d.transaction(store, mode), r = fn(t.objectStore(store));
    t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error);
  }));
  return {
    chars: () => tx('chars', 'readonly', s => s.getAll()).then(l => (l || []).sort((a, b) => b.made - a.made)).catch(() => []),
    char: id => tx('chars', 'readonly', s => s.get(id)),
    putChar: c => tx('chars', 'readwrite', s => s.put(c)),
    delChar: id => tx('chars', 'readwrite', s => s.delete(id)).catch(() => {}),
    list: () => tx('clips', 'readonly', s => s.getAll()).then(l => (l || []).sort((a, b) => b.made - a.made)).catch(() => []),
    put: c => tx('clips', 'readwrite', s => s.put(c)),
    putVideo: (id, b) => tx('videos', 'readwrite', s => s.put(b, id)),
    video: id => tx('videos', 'readonly', s => s.get(id)).catch(() => null),
    del: id => tx('clips', 'readwrite', s => s.delete(id)).then(() => tx('videos', 'readwrite', s => s.delete(id))).catch(() => {})
  };
})();
