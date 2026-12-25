'use strict';
/* 저장: IndexedDB 'mimic'. 동작(clips)과 원본 영상(videos)을 이 기기에만 둡니다. */
const Store = (() => {
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((ok, no) => {
      let r; try { r = indexedDB.open('mimic', 1); } catch (e) { no(e); return; }
      r.onupgradeneeded = () => { r.result.createObjectStore('clips', { keyPath: 'id' }); r.result.createObjectStore('videos'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
    dbP.catch(() => { dbP = null; });
    return dbP;
  }
  const tx = (store, mode, fn) => db().then(d => new Promise((ok, no) => {
    const t = d.transaction(store, mode), r = fn(t.objectStore(store));
    t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error);
  }));
  return {
    list: () => tx('clips', 'readonly', s => s.getAll()).then(l => (l || []).sort((a, b) => b.made - a.made)).catch(() => []),
    put: c => tx('clips', 'readwrite', s => s.put(c)),
    putVideo: (id, b) => tx('videos', 'readwrite', s => s.put(b, id)),
    video: id => tx('videos', 'readonly', s => s.get(id)).catch(() => null),
    del: id => tx('clips', 'readwrite', s => s.delete(id)).then(() => tx('videos', 'readwrite', s => s.delete(id))).catch(() => {})
  };
})();
