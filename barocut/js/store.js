'use strict';
/* 저장: IndexedDB 'barocut' (작업 = projects, 원본 파일 = media). 모든 일은 실패해도 앱이 멈추지 않게 합니다. */
const Store = (() => {
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((ok, no) => {
      let r;
      try { r = indexedDB.open('barocut', 1); } catch (e) { no(e); return; }
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('media')) d.createObjectStore('media', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    dbP.catch(() => { dbP = null; });
    return dbP;
  }
  function tx(store, mode, fn) {
    return db().then(d => new Promise((ok, no) => {
      const t = d.transaction(store, mode), s = t.objectStore(store);
      let out; const r = fn(s);
      if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => ok(out); t.onerror = () => no(t.error); t.onabort = () => no(t.error);
    }));
  }
  const api = {
    listProjects: () => tx('projects', 'readonly', s => s.getAll()).then(l => (l || []).sort((a, b) => (b.updated || 0) - (a.updated || 0))).catch(() => []),
    getProject: id => tx('projects', 'readonly', s => s.get(id)).catch(() => null),
    putProject: p => tx('projects', 'readwrite', s => s.put(JSON.parse(JSON.stringify(p)))).catch(e => { console.warn('작업 저장 실패', e); }),
    delProject: id => tx('projects', 'readwrite', s => s.delete(id)).catch(() => {}),
    getMedia: id => tx('media', 'readonly', s => s.get(id)).catch(() => null),
    putMedia: m => tx('media', 'readwrite', s => s.put(m)),
    delMedia: id => tx('media', 'readwrite', s => s.delete(id)).catch(() => {}),
    get: k => tx('kv', 'readonly', s => s.get(k)).catch(() => null),
    set: (k, v) => tx('kv', 'readwrite', s => s.put(v, k)).catch(() => {}),
  };
  /* 어떤 작업에도 쓰이지 않는 원본 파일 지우기 */
  api.cleanMedia = async () => {
    try {
      const ps = await api.listProjects(); const used = new Set();
      ps.forEach(p => { (p.clips || []).forEach(c => used.add(c.mid)); (p.music || []).forEach(m => used.add(m.mid)); });
      const keys = await tx('media', 'readonly', s => s.getAllKeys());
      let n = 0;
      for (const k of keys || []) if (!used.has(k)) { await api.delMedia(k); n++; }
      return n;
    } catch (e) { return 0; }
  };
  return api;
})();
