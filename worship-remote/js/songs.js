'use strict';
/* 반주기 곡 목록. 셀라 회사가 주는 목록 파일(SQLite)을 사용자가 골라 넣으면 읽어서 찾아 줌.
   목록은 이 핸드폰에만 저장하고, 저장소에는 올리지 않습니다. */
const SelahSongs = (() => {
  const ADDRESS = 'https://www.elf.co.kr/pds/choice/new_sellasqldb.db';
  const GOSPEL = [[1001, 5800, 70000], [7801, 8000, 70000], [8921, 8928, 70000], [8941, 8943, 70000], [8951, 8954, 70000], [8961, 8965, 70000], [8001, 8009, 160000], [8101, 8139, 160000], [8151, 8164, 160000], [8301, 8364, 160000]];
  const NAMES = { new: '새찬송가', old: '통일찬송가', gospel: '복음성가' };
  const label = (book, n) => `${NAMES[book]} ${n}${book === 'new' || book === 'old' ? '장' : '번'}`;
  // 책에 적힌 번호를 반주기에 보내는 번호로. 없는 번호면 0
  function wire(book, n){
    if (!Number.isInteger(n)) return 0;
    if (book === 'new') return n >= 1 && n <= 645 ? 79000 + n : 0;
    if (book === 'old') return n >= 1 && n <= 558 ? 70000 + n : 0;
    const r = GOSPEL.find(g => n >= g[0] && n <= g[1]); return r ? n + r[2] : 0;
  }
  function read(w){
    if (w > 79000 && w <= 79645) return ['new', w - 79000];
    if (w > 70000 && w <= 70558) return ['old', w - 70000];
    const r = GOSPEL.find(g => w >= g[0] + g[2] && w <= g[1] + g[2]); return r ? ['gospel', w - r[2]] : null;
  }

  /* ---------- 파일 읽기 ---------- */
  const bad = t => { const e = new Error(t); e.name = 'SongFile'; return e; };
  function open(buf){
    const f = new Uint8Array(buf), v = new DataView(buf);
    if (f.length < 512 || String.fromCharCode(...f.subarray(0, 15)) !== 'SQLite format 3') throw bad('곡 목록 파일이 아님');
    let page = v.getUint16(16); if (page === 1) page = 65536; if (page < 512 || page & (page - 1)) throw bad('쪽 크기가 이상함');
    const usable = page - f[20], e = v.getUint32(56), dec = new TextDecoder(e === 2 ? 'utf-16le' : e === 3 ? 'utf-16be' : 'utf-8');
    // 길이가 바뀌는 숫자: [값, 다음 자리]
    const num = (d, p) => { let n = 0; for (let i = 0; i < 8; i++){ const b = d[p++]; n = n * 128 + (b & 127); if (b < 128) return [n, p]; } return [n * 256 + d[p++], p]; };
    function row(p){
      let size, id; [size, p] = num(f, p); [id, p] = num(f, p); if (!(size >= 0 && size <= f.length)) throw bad('줄 크기가 이상함');
      const max = usable - 35; let local = size;
      if (size > max){ const min = Math.floor((usable - 12) * 32 / 255) - 23, k = min + (size - min) % (usable - 4); local = k <= max ? k : min; }
      let d = f.subarray(p, p + local);
      if (local < size){
        const all = new Uint8Array(size); all.set(d); let got = local, next = v.getUint32(p + local);
        while (got < size){ if (next < 1 || next * page > f.length) throw bad('이어진 쪽이 이상함'); const a = (next - 1) * page, m = Math.min(usable - 4, size - got); next = v.getUint32(a); all.set(f.subarray(a + 4, a + 4 + m), got); got += m; }
        d = all;
      }
      let [head, q] = num(d, 0), at = head; const out = [];
      while (q < head){
        let t; [t, q] = num(d, q);
        if (t === 0) out.push(null);
        else if (t <= 6){ const w = t === 5 ? 6 : t === 6 ? 8 : t; let n = (d[at] << 24) >> 24; for (let i = 1; i < w; i++) n = n * 256 + d[at + i]; out.push(n); at += w; }
        else if (t === 7){ out.push(null); at += 8; }
        else if (t <= 9) out.push(t - 8);
        else { const w = (t - 12) >> 1; out.push(t & 1 ? dec.decode(d.subarray(at, at + w)) : null); at += w; }
      }
      return out;
    }
    function* rows(root){
      const todo = [root], seen = new Set();
      while (todo.length){
        const n = todo.pop(); if (n < 1 || n * page > f.length || seen.has(n)) throw bad('쪽 번호가 이상함'); seen.add(n);
        const at = (n - 1) * page, h = at + (n === 1 ? 100 : 0), type = f[h], cells = v.getUint16(h + 3);
        if (type === 5){ todo.push(v.getUint32(h + 8)); for (let i = cells - 1; i >= 0; i--) todo.push(v.getUint32(at + v.getUint16(h + 12 + i * 2))); }
        else if (type === 13) for (let i = 0; i < cells; i++) yield row(at + v.getUint16(h + 8 + i * 2));
        else throw bad('표가 아님');
      }
    }
    const tables = {}; for (const r of rows(1)) if (r[0] === 'table' && typeof r[1] === 'string' && typeof r[4] === 'string') tables[r[1].toLowerCase()] = { root: r[3], cols: columns(r[4]) };
    return { tables, *read(name){ const t = tables[name.toLowerCase()]; if (!t) return; const at = {}; t.cols.forEach((c, i) => { at[c.toLowerCase()] = i; }); for (const r of rows(t.root)) yield k => { const i = at[k]; return i === undefined || i >= r.length ? null : r[i]; }; } };
  }
  // 만들 때 적은 글에서 칸 이름을 순서대로
  function columns(sql){
    const parts = [], p = sql.indexOf('('); let depth = 0, from = p + 1;
    for (let i = p; p >= 0 && i < sql.length; i++){
      const c = sql[i];
      if ('\'"`['.includes(c)){ const j = sql.indexOf(c === '[' ? ']' : c, i + 1); if (j < 0) break; i = j; }
      else if (c === '(') depth++;
      else if (c === ')'){ if (!--depth){ parts.push(sql.slice(from, i)); break; } }
      else if (c === ',' && depth === 1){ parts.push(sql.slice(from, i)); from = i + 1; }
    }
    const out = [];
    for (let s of parts){
      s = s.trim(); if (!s) continue; const m = /^(?:\[([^\]]*)\]|"([^"]*)"|`([^`]*)`|'([^']*)'|([^\s(]+))/.exec(s); if (!m) continue;
      if (m[5] && /^(PRIMARY|UNIQUE|CHECK|FOREIGN|CONSTRAINT)$/i.test(m[5])) break; out.push(m[1] || m[2] || m[3] || m[4] || m[5] || '');
    }
    return out;
  }
  const str = o => o == null ? '' : String(o).replace(/\0/g, '').replace(/\s+/g, ' ').trim(), int = o => { const n = typeof o === 'number' ? o : parseInt(str(o), 10); return n > 0 && n < 1000000 ? Math.floor(n) : 0; };
  const rest = () => new Promise(r => setTimeout(r));
  // 한 곡: [보내는 번호, 책, 책의 번호, 제목, 첫 가사]
  async function parse(buf, tell){
    const db = open(buf), by = new Map(); let n = 0;
    for (const r of db.read('TB_Song')){
      if (++n % 4000 === 0){ if (tell) tell(n); await rest(); }
      // 파일에는 다른 기계의 곡도 모두 들어 있어서, 셀라가 쓰는 세 책의 번호만 남김
      const w = int(r('number')), k = read(w); if (!k) continue; const o = int(r('idxno')) || 1e9, had = by.get(w); if (had && had.o <= o) continue;
      const title = str(r('kortitle')) || str(r('title')), sub = str(r('subtitle'));
      by.set(w, { o, s: [w, k[0], k[1], (title || sub).slice(0, 120), str(r('main')).slice(0, 80)] });
    }
    for (const r of db.read('TB_FmList')){
      if (++n % 4000 === 0){ if (tell) tell(n); await rest(); }
      const had = by.get(int(r('number'))), t = str(r('title')).slice(0, 80); if (had && t && !had.s[4] && plain(t) !== plain(had.s[3])) had.s[4] = t;
    }
    const list = [...by.values()].map(x => x.s).filter(s => s[3] || s[4]); if (!list.length) throw bad('곡을 찾지 못함');
    const ko = new Intl.Collator('ko'); list.sort((a, b) => ko.compare(a[3] || a[4], b[3] || b[4]) || a[0] - b[0]); return list;
  }

  /* ---------- 찾기 ---------- */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', SOFT = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' };
  // 띄어쓰기와 기호를 빼고 견줌
  const plain = s => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const first = s => s.replace(/[가-힣]/g, c => CHO[Math.floor((c.charCodeAt(0) - 0xAC00) / 588)]);
  const X = { list: [], num: [], by: new Map(), ready: false }, ORDER = ['new', 'old', 'gospel'], ko = new Intl.Collator('ko');
  function use(list){
    X.list = list.filter(s => NAMES[s[1]]).map(s => { const t = plain(s[3] || s[4]), all = t + ' ' + plain(s[4]), c = first(t); return { w: s[0], book: s[1], n: s[2], title: s[3] || s[4], line: s[3] ? s[4] : '', t, all, c, h: SOFT[c[0]] || (/[ㄱ-ㅎ]/.test(c[0]) ? c[0] : '1') }; });
    X.list.sort((a, b) => ko.compare(a.title, b.title) || a.w - b.w); X.num = X.list.slice().sort((a, b) => ORDER.indexOf(a.book) - ORDER.indexOf(b.book) || a.n - b.n);
    X.by = new Map(X.list.map(s => [s.w, s])); X.ready = true;
  }
  // 번호, 제목, 첫 글자(ㄴㄱㅇ), 첫 가사로 찾음. sort 가 'num' 이면 숫자순, 'abc' 면 가나다순으로만 늘어놓고, 없으면 제목이 그 말로 시작하는 곡이 먼저. 번호로 찾으면 그 번호가 맨 앞
  function find(q, book, head, max, sort){
    const L = sort === 'num' ? X.num : X.list, out = [], low = [], ok = s => (!book || s.book === book) && (!head || s.h === head), num = /^\s*(\d{1,6})\s*(장|번)?\s*$/.exec(q), k = plain(q);
    if (!k){ let n = 0; for (const s of L) if (ok(s)){ if (out.length < max) out.push(s); n++; } return { list: out, n }; }
    if (num) for (const s of X.num) if (s.n === +num[1] && ok(s)) out.push(s);
    const cho = /^[ㄱ-ㅎ]+$/.test(k);
    for (const s of L){ if (!ok(s) || num && s.n === +num[1]) continue; const t = cho ? s.c : s.t, a = t.indexOf(k); if (!a) out.push(s); else if (a > 0 || !cho && s.all.includes(k)) (sort ? out : low).push(s); }
    const all = out.concat(low); return { list: all.slice(0, max), n: all.length };
  }

  /* ---------- 이 핸드폰에 저장 ---------- */
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('worshipRemote.selahSongs', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function save(list){ const d = await db(); await new Promise((ok, no) => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put(list, 'list'); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); d.close(); }
  async function load(){ if (X.ready) return true; try{ const d = await db(), list = await new Promise((ok, no) => { const r = d.transaction('s').objectStore('s').get('list'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); d.close(); if (list && list.length) use(list); }catch(e){} return X.ready; }
  // 다른 기기로 옮길 작은 목록 파일. 120MB 파일 대신 이것을 넣어도 됨
  const pack = () => JSON.stringify({ selahSongs: 1, list: X.list.map(s => [s.w, s.book, s.n, s.title, s.line]) });
  function unpack(buf){
    let j; try{ j = JSON.parse(new TextDecoder().decode(buf)); }catch(e){ throw bad('곡 목록 파일이 아님'); }
    if (!j || j.selahSongs !== 1 || !Array.isArray(j.list)) throw bad('곡 목록 파일이 아님');
    const list = j.list.filter(s => Array.isArray(s) && typeof s[3] === 'string' && read(s[0])).map(s => { const k = read(s[0]); return [s[0], k[0], k[1], s[3].slice(0, 120), String(s[4] || '').slice(0, 80)]; });
    if (!list.length) throw bad('곡을 찾지 못함'); return list;
  }
  // 교회 컴퓨터에서 나눠 받은 목록
  async function put(list){ const l = unpack(new TextEncoder().encode(JSON.stringify({ selahSongs: 1, list }))); use(l); try{ await save(l); }catch(e){} return l.length; }
  async function take(file, tell){ const buf = await file.arrayBuffer(), list = new Uint8Array(buf, 0, 1)[0] === 0x7b ? unpack(buf) : await parse(buf, tell); use(list); let kept = true; try{ await save(list); }catch(e){ kept = false; } return { n: list.length, kept }; }
  return { ADDRESS, NAMES, label, wire, read, load, take, put, pack, find, get: w => X.by.get(w), get ready(){ return X.ready; }, get count(){ return X.list.length; }, _: { parse, use, plain, first, X } };
})();
if (typeof window !== 'undefined') window.SelahSongs = SelahSongs;
