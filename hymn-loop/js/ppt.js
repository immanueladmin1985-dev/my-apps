/* PPT 읽기: 찬송가 PPT(.ppt 옛 형식·.pptx)나 그림 파일들을 장마다 그림(JPEG)으로 바꾼다.
   21세기 새찬송가 PPT(.ppt)는 악보·가사가 그림으로 들어 있고, 절이 시작하는 장에는 파란 절 번호("1." "2.")가 있다.
   → 파란 점 개수로 절 시작 장을 찾는다(예배준비도우미와 같은 방법). pptx 는 글자 "1." "2절" 로도 찾는다. */
(function () {
  'use strict';
  const OUT_W = 1280;

  /* ---------- 옛 Office 파일(복합 문서) ---------- */
  function concat(parts) { let n = 0; for (const p of parts) n += p.length; const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; }
  class CFB {
    constructor(buf) {
      const d = this.d = new Uint8Array(buf); const v = new DataView(buf);
      if (v.getUint32(0, true) !== 0xE011CFD0) throw new Error('PowerPoint 파일 형식이 아니에요.');
      this.ss = 1 << v.getUint16(30, true); this.mss = 1 << v.getUint16(32, true);
      const nfat = v.getUint32(44, true), dirSt = v.getUint32(48, true); this.cut = v.getUint32(56, true);
      const mfSt = v.getUint32(60, true); let difSt = v.getUint32(68, true);
      const difat = []; for (let i = 0; i < 109; i++) difat.push(v.getUint32(76 + i * 4, true));
      const per = this.ss / 4; let guard = 0;
      while (difSt < 0xFFFFFFFA && guard++ < 10000) { const o = (difSt + 1) * this.ss; for (let i = 0; i < per - 1; i++) difat.push(v.getUint32(o + i * 4, true)); difSt = v.getUint32(o + (per - 1) * 4, true); }
      this.fat = [];
      for (const s of difat.slice(0, nfat)) { const o = (s + 1) * this.ss; for (let i = 0; i < per; i++) this.fat.push(v.getUint32(o + i * 4, true)); }
      const dir = this.chain(dirSt); const dv = new DataView(dir.buffer, dir.byteOffset, dir.byteLength);
      this.ents = [];
      for (let i = 0; i * 128 < dir.length; i++) {
        const o = i * 128, nl = dv.getUint16(o + 64, true); let name = '';
        for (let k = 0; k < Math.max(nl - 2, 0); k += 2) name += String.fromCharCode(dv.getUint16(o + k, true));
        this.ents.push({ name, l: dv.getUint32(o + 68, true), r: dv.getUint32(o + 72, true), c: dv.getUint32(o + 76, true), st: dv.getUint32(o + 116, true), sz: dv.getUint32(o + 120, true) });
      }
      const root = this.ents[0];
      this.mini = root.st < 0xFFFFFFFA ? this.chain(root.st) : new Uint8Array(0);
      this.mfat = [];
      if (mfSt < 0xFFFFFFFA) { const m = this.chain(mfSt); const mv = new DataView(m.buffer, m.byteOffset, m.byteLength); for (let i = 0; i < m.length / 4; i++) this.mfat.push(mv.getUint32(i * 4, true)); }
    }
    chain(st) { const parts = []; let n = 0; while (st < 0xFFFFFFFA && n++ < 1e6) { parts.push(this.d.subarray((st + 1) * this.ss, (st + 2) * this.ss)); st = this.fat[st]; } return concat(parts); }
    children(i) { const out = [], stack = [this.ents[i].c]; let n = 0; while (stack.length && n++ < 1e6) { const j = stack.pop(); if (j === 0xFFFFFFFF || j === undefined || !this.ents[j]) continue; out.push(j); stack.push(this.ents[j].l, this.ents[j].r); } return out; }
    find(path) { let i = 0; for (const p of path) { const j = this.children(i).find(k => this.ents[k].name === p); if (j === undefined) return -1; i = j; } return i; }
    read(path) {
      const i = this.find(path); if (i < 0) return null; const e = this.ents[i];
      if (e.sz < this.cut) { const parts = []; let st = e.st, n = 0; while (st < 0xFFFFFFFA && n++ < 1e6) { parts.push(this.mini.subarray(st * this.mss, (st + 1) * this.mss)); st = this.mfat[st]; } return concat(parts).subarray(0, e.sz); }
      return this.chain(e.st).subarray(0, e.sz);
    }
  }

  /* ---------- .ppt (옛 형식): 장마다 그림과 위치 ---------- */
  function readOldPpt(buf) {
    const f = new CFB(buf);
    const doc = f.read(['PowerPoint Document']), pics = f.read(['Pictures']) || new Uint8Array(0), cu = f.read(['Current User']);
    if (!doc || !cu) throw new Error('PowerPoint(.ppt) 파일이 아니에요.');
    const D = new DataView(doc.buffer, doc.byteOffset, doc.byteLength), P = new DataView(pics.buffer, pics.byteOffset, pics.byteLength);
    const C = new DataView(cu.buffer, cu.byteOffset, cu.byteLength);
    const recs = function* (dv, s, e) { let i = s; while (i + 8 <= e) { const vi = dv.getUint16(i, true), t = dv.getUint16(i + 2, true), l = dv.getUint32(i + 4, true); yield { ver: vi & 0xF, inst: vi >> 4, t, o: i + 8, l }; i += 8 + l; } };
    const find = (dv, s, e, typ) => { for (const r of recs(dv, s, e)) if (r.t === typ) return r; return null; };
    const persist = {}; let off = C.getUint32(16, true), docRef = null, guard = 0;
    while (guard++ < 100) {
      const o = off + 8;
      const offLast = D.getUint32(o + 8, true), offDir = D.getUint32(o + 12, true), dref = D.getUint32(o + 16, true);
      if (docRef == null) docRef = dref;
      const l = D.getUint32(offDir + 4, true); let p = offDir + 8; const e = p + l;
      while (p < e) { const w = D.getUint32(p, true); const pid = w & 0xFFFFF, c = w >>> 20; p += 4; for (let k = 0; k < c; k++) { if (!(pid + k in persist)) persist[pid + k] = D.getUint32(p, true); p += 4; } }
      if (!offLast) break; off = offLast;
    }
    const d = persist[docRef]; if (d == null || D.getUint16(d + 2, true) !== 0x03E8) throw new Error('PPT 문서 구조를 읽지 못했어요.');
    const ds = d + 8, de = ds + D.getUint32(d + 4, true);
    const da = find(D, ds, de, 0x03E9); const size = da ? [D.getInt32(da.o, true), D.getInt32(da.o + 4, true)] : [5760, 4320];
    const blips = [];
    const dg = find(D, ds, de, 0x040B);
    if (dg) { const dgg = find(D, dg.o, dg.o + dg.l, 0xF000); const bs = dgg && find(D, dgg.o, dgg.o + dgg.l, 0xF001); if (bs) for (const r of recs(D, bs.o, bs.o + bs.l)) if (r.t === 0xF007) blips.push(D.getUint32(r.o + 28, true)); }
    const slideIds = [];
    for (const r of recs(D, ds, de)) if (r.t === 0x0FF0 && r.inst === 0) for (const r2 of recs(D, r.o, r.o + r.l)) if (r2.t === 0x03F3) slideIds.push(D.getUint32(r2.o, true));
    const walk = (s, e, acc) => {
      for (const r of recs(D, s, e)) {
        if (r.t === 0xF004) {
          const sp = { pib: 0, rect: null };
          for (const r3 of recs(D, r.o, r.o + r.l)) {
            if (r3.t === 0xF00B) { let p = r3.o; for (let k = 0; k < r3.inst; k++) { const id = D.getUint16(p, true), val = D.getUint32(p + 2, true); p += 6; if ((id & 0x3FFF) === 0x0104) sp.pib = val; } }
            if (r3.t === 0xF010) sp.rect = r3.l === 8 ? [D.getInt16(r3.o, true), D.getInt16(r3.o + 2, true), D.getInt16(r3.o + 4, true), D.getInt16(r3.o + 6, true)] : [D.getInt32(r3.o, true), D.getInt32(r3.o + 4, true), D.getInt32(r3.o + 8, true), D.getInt32(r3.o + 12, true)];
          }
          if (sp.pib && sp.rect) acc.push(sp);
          walk(r.o, r.o + r.l, acc);
        } else if (r.ver === 0xF || r.t === 0x040C) walk(r.o, r.o + r.l, acc);
      }
    };
    const slides = slideIds.map(pid => {
      const so = persist[pid]; if (so == null) return [];
      const acc = []; walk(so + 8, so + 8 + D.getUint32(so + 4, true), acc);
      return acc.map(sp => {
        const fo = blips[sp.pib - 1]; if (fo == null || fo + 8 > pics.length) return null;
        const ln = P.getUint32(fo + 4, true); const data = pics.subarray(fo + 8, fo + 8 + ln);
        let k = -1, kind = 'png';
        for (let i = 0; i < Math.min(80, data.length - 4); i++) { if (data[i] === 0x89 && data[i + 1] === 0x50 && data[i + 2] === 0x4E && data[i + 3] === 0x47) { k = i; break; } if (data[i] === 0xFF && data[i + 1] === 0xD8 && data[i + 2] === 0xFF) { k = i; kind = 'jpeg'; break; } }
        if (k < 0) return null;
        // 단위: 1/576 인치 [위, 왼쪽, 오른쪽, 아래]
        const [top, left, right, bottom] = sp.rect;
        return { bytes: data.slice(k), kind, top, left, right, bottom };
      }).filter(Boolean);
    });
    return { size, slides };
  }

  /* ---------- 그림 ---------- */
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml' };
  async function bitmap(bytes, type) {
    const blob = new Blob([bytes], { type });
    if (type === 'image/svg+xml') {
      const u = URL.createObjectURL(blob);
      try { const im = new Image(); im.src = u; await im.decode(); return im; } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
    }
    return createImageBitmap(blob);
  }
  function newSlide(w, h, bg) {
    const c = document.createElement('canvas'); c.width = OUT_W; c.height = Math.max(1, Math.round(OUT_W * h / w));
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = bg || '#fff'; g.fillRect(0, 0, c.width, c.height);
    return { c, g, k: OUT_W / w };
  }

  async function fromOldPpt(buf) {
    const pp = readOldPpt(buf); const [W, H] = pp.size, out = [];
    for (const pics of pp.slides) {
      // 절 옮기기용 작은 단추 그림은 뺌
      const big = pics.filter(p => (p.right - p.left) * (p.bottom - p.top) > W * H * 0.08);
      if (!big.length) continue;
      const S = newSlide(W, H);
      for (const p of big) {
        try { const b = await bitmap(p.bytes, p.kind === 'jpeg' ? 'image/jpeg' : 'image/png'); S.g.drawImage(b, p.left * S.k, p.top * S.k, (p.right - p.left) * S.k, (p.bottom - p.top) * S.k); if (b.close) b.close(); } catch (e) {}
      }
      out.push({ c: S.c });
    }
    if (!out.length) throw new Error('이 PPT에서 그림으로 된 장을 찾지 못했어요. 글자로 된 옛 PPT(.ppt)라면 PowerPoint에서 "다른 이름으로 저장 → PowerPoint 프레젠테이션(.pptx)"으로 저장해서 넣어 주세요.');
    return out;
  }

  /* ---------- zip (pptx) ---------- */
  function unzip(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf);
    let e = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('pptx 파일을 읽지 못했어요.');
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const files = {}, td = new TextDecoder();
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      files[td.decode(u8.subarray(p + 46, p + 46 + nl)).replace(/^\//, '')] = { method, csize, lo };
      p += 46 + nl + xl + cl;
    }
    const cache = {};
    const get = name => {
      if (cache[name]) return cache[name];
      const f = files[name]; if (!f) return Promise.resolve(null);
      const s = f.lo + 30 + dv.getUint16(f.lo + 26, true) + dv.getUint16(f.lo + 28, true), d = u8.subarray(s, s + f.csize);
      if (f.method === 0) return (cache[name] = Promise.resolve(d));
      return (cache[name] = new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(b => new Uint8Array(b)));
    };
    return { files, get };
  }

  /* ---------- .pptx ---------- */
  const kids = (el, n) => el ? Array.from(el.children).filter(c => c.localName === n) : [];
  const kid = (el, n) => kids(el, n)[0] || null;
  const path = (el, ...ns) => { for (const n of ns) { el = kid(el, n); if (!el) return null; } return el; };
  const first = (el, n) => el ? el.getElementsByTagNameNS('*', n)[0] || null : null;
  const num = (v, d) => { const x = parseFloat(v); return isFinite(x) ? x : d; };
  const RNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const rid = (el, a) => el ? (el.getAttributeNS(RNS, a) || el.getAttribute('r:' + a)) : null;
  function resolve(base, target) {
    if (/^\//.test(target)) return target.slice(1);
    const parts = base.split('/'); parts.pop();
    for (const t of target.split('/')) { if (t === '..') parts.pop(); else if (t !== '.') parts.push(t); }
    return parts.join('/');
  }
  const PRST = { black: '000000', white: 'ffffff', red: 'ff0000', green: '008000', blue: '0000ff', yellow: 'ffff00', gray: '808080', grey: '808080' };

  async function fromPptx(buf) {
    const z = unzip(buf), xp = new DOMParser(), td = new TextDecoder();
    const parts = {};
    async function part(p) {
      if (p in parts) return parts[p];
      const b = await z.get(p); if (!b) return (parts[p] = null);
      const doc = xp.parseFromString(td.decode(b), 'application/xml');
      const rp = p.replace(/([^/]+)$/, '_rels/$1.rels'), rb = await z.get(rp), rels = {};
      if (rb) for (const r of xp.parseFromString(td.decode(rb), 'application/xml').getElementsByTagNameNS('*', 'Relationship')) {
        rels[r.getAttribute('Id')] = { type: (r.getAttribute('Type') || '').split('/').pop(), target: r.getAttribute('TargetMode') === 'External' ? null : resolve(p, r.getAttribute('Target')) };
      }
      return (parts[p] = { p, doc, rels, root: doc.documentElement });
    }
    const relOf = (P, type) => Object.values(P.rels).find(r => r.type === type);
    const pres = await part('ppt/presentation.xml');
    if (!pres) throw new Error('pptx 안에서 슬라이드를 찾지 못했어요.');
    const sz = first(pres.root, 'sldSz'), SW = num(sz && sz.getAttribute('cx'), 12192000), SH = num(sz && sz.getAttribute('cy'), 6858000);
    const ids = Array.from(pres.root.getElementsByTagNameNS('*', 'sldId')).map(e => pres.rels[rid(e, 'id')]).filter(r => r && r.target);
    const imgCache = {};
    const img = p => imgCache[p] || (imgCache[p] = (async () => {
      const ext = (p.split('.').pop() || '').toLowerCase(); if (!MIME[ext]) return null;
      const b = await z.get(p); if (!b) return null;
      try { return await bitmap(b, MIME[ext]); } catch (e) { return null; }
    })());
    const out = [];
    for (const r of ids) {
      const S = await part(r.target); if (!S) continue;
      // 숨긴 슬라이드는 뺌
      if (S.root.getAttribute('show') === '0') continue;
      const lr = relOf(S, 'slideLayout'), L = lr ? await part(lr.target) : null;
      const mr = L && relOf(L, 'slideMaster'), M = mr ? await part(mr.target) : null;
      const tr = M && relOf(M, 'theme'), T = tr ? await part(tr.target) : null;
      // 테마 색
      const scheme = {};
      const cs = T && first(T.root, 'clrScheme');
      if (cs) for (const c of cs.children) { const s = kid(c, 'srgbClr'), y = kid(c, 'sysClr'); scheme[c.localName] = s ? s.getAttribute('val') : y ? (y.getAttribute('lastClr') || '000000') : '000000'; }
      const cm = M && kid(M.root, 'clrMap'), map = n => { const m = cm && cm.getAttribute(n); return m || ({ bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2' }[n] || n); };
      const fonts = {};
      const fs = T && first(T.root, 'fontScheme');
      if (fs) for (const [k, n] of [['mj', 'majorFont'], ['mn', 'minorFont']]) { const f = kid(fs, n); fonts[k + '-lt'] = (kid(f, 'latin') || { getAttribute: () => '' }).getAttribute('typeface'); fonts[k + '-ea'] = (kid(f, 'ea') || { getAttribute: () => '' }).getAttribute('typeface'); }
      const color = el => {
        if (!el) return null;
        let hex = null, c = null;
        for (const x of el.children) { if (['srgbClr', 'schemeClr', 'sysClr', 'prstClr'].includes(x.localName)) { c = x; break; } }
        if (!c) return null;
        if (c.localName === 'srgbClr') hex = c.getAttribute('val');
        else if (c.localName === 'schemeClr') hex = scheme[map(c.getAttribute('val'))] || scheme[c.getAttribute('val')] || '000000';
        else if (c.localName === 'sysClr') hex = c.getAttribute('lastClr') || '000000';
        else hex = PRST[c.getAttribute('val')] || '000000';
        let R = parseInt(hex.slice(0, 2), 16) / 255, G = parseInt(hex.slice(2, 4), 16) / 255, B = parseInt(hex.slice(4, 6), 16) / 255, a = 1;
        const lm = kid(c, 'lumMod'), lo = kid(c, 'lumOff'), al = kid(c, 'alpha'), sh = kid(c, 'shade'), ti = kid(c, 'tint');
        if (lm || lo) {
          const mx = Math.max(R, G, B), mn = Math.min(R, G, B); let h = 0, s = 0, l = (mx + mn) / 2; const dd = mx - mn;
          if (dd) { s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn); h = mx === R ? (G - B) / dd + (G < B ? 6 : 0) : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4; h /= 6; }
          l = Math.max(0, Math.min(1, l * (lm ? num(lm.getAttribute('val'), 100000) / 100000 : 1) + (lo ? num(lo.getAttribute('val'), 0) / 100000 : 0)));
          const f2 = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
          if (!s) R = G = B = l; else { const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; R = f2(p, q, h + 1 / 3); G = f2(p, q, h); B = f2(p, q, h - 1 / 3); }
        }
        if (sh) { const k = num(sh.getAttribute('val'), 100000) / 100000; R *= k; G *= k; B *= k; }
        if (ti) { const k = num(ti.getAttribute('val'), 100000) / 100000; R = 1 - (1 - R) * k; G = 1 - (1 - G) * k; B = 1 - (1 - B) * k; }
        if (al) a = num(al.getAttribute('val'), 100000) / 100000;
        return `rgba(${Math.round(R * 255)},${Math.round(G * 255)},${Math.round(B * 255)},${a})`;
      };
      const C = newSlide(SW, SH, '#fff'), g = C.g, k = C.k;
      // 바탕: 슬라이드 → 레이아웃 → 마스터
      for (const P of [S, L, M]) {
        const bg = P && path(P.root, 'cSld', 'bg'); if (!bg) continue;
        const pr = kid(bg, 'bgPr'), ref = kid(bg, 'bgRef');
        if (pr) {
          const sf = kid(pr, 'solidFill'), bf = kid(pr, 'blipFill'), gf = kid(pr, 'gradFill');
          if (sf) { g.fillStyle = color(sf) || '#fff'; g.fillRect(0, 0, C.c.width, C.c.height); }
          else if (gf) { const gs = first(gf, 'gs'); g.fillStyle = color(gs) || '#fff'; g.fillRect(0, 0, C.c.width, C.c.height); }
          else if (bf) { const rr = P.rels[rid(first(bf, 'blip'), 'embed')], b = rr && rr.target && await img(rr.target); if (b) g.drawImage(b, 0, 0, C.c.width, C.c.height); }
        } else if (ref) { g.fillStyle = color(ref) || '#fff'; g.fillRect(0, 0, C.c.width, C.c.height); }
        break;
      }
      // 자리표시자(제목·본문) 위치·글자 모양은 레이아웃·마스터에서 물려받음
      const phOf = sp => first(path(sp, 'nvSpPr', 'nvPr') || path(sp, 'nvPicPr', 'nvPr'), 'ph');
      const phKey = ph => ({ type: ph.getAttribute('type') || 'body', idx: ph.getAttribute('idx') });
      const findPh = (P, key) => {
        if (!P) return null; const all = Array.from(P.root.getElementsByTagNameNS('*', 'sp'));
        const mType = t => ({ ctrTitle: 'title', subTitle: 'body', obj: 'body' }[t] || t);
        return all.find(s => { const h = phOf(s); return h && key.idx != null && h.getAttribute('idx') === key.idx; }) ||
          all.find(s => { const h = phOf(s); return h && (h.getAttribute('type') || 'body') === key.type; }) ||
          all.find(s => { const h = phOf(s); return h && mType(h.getAttribute('type') || 'body') === mType(key.type); }) || null;
      };
      const txStyle = key => { const t = M && first(M.root, 'txStyles'); if (!t) return null; return kid(t, /title/i.test(key.type) ? 'titleStyle' : key.type === 'body' || key.type === 'subTitle' || key.type === 'obj' ? 'bodyStyle' : 'otherStyle'); };
      const draw = async (P, tree, X, own) => {
        for (const el of tree.children) {
          const n = el.localName;
          if (n === 'grpSp') {
            const xf = path(el, 'grpSpPr', 'xfrm'); if (!xf) { await draw(P, el, X, own); continue; }
            const o = kid(xf, 'off'), e = kid(xf, 'ext'), co = kid(xf, 'chOff'), ce = kid(xf, 'chExt');
            const ox = num(o && o.getAttribute('x'), 0), oy = num(o && o.getAttribute('y'), 0), ex = num(e && e.getAttribute('cx'), 1), ey = num(e && e.getAttribute('cy'), 1);
            const cx0 = num(co && co.getAttribute('x'), ox), cy0 = num(co && co.getAttribute('y'), oy), cex = num(ce && ce.getAttribute('cx'), ex) || 1, cey = num(ce && ce.getAttribute('cy'), ey) || 1;
            await draw(P, el, (x, y, w, h) => X(ox + (x - cx0) * ex / cex, oy + (y - cy0) * ey / cey, w * ex / cex, h * ey / cey), own);
            continue;
          }
          if (n === 'AlternateContent') { const f = kid(el, 'Fallback'); if (f) await draw(P, f, X, own); continue; }
          if (n !== 'sp' && n !== 'pic') continue;
          const ph = phOf(el);
          // 레이아웃·마스터의 자리표시자는 그리지 않음
          if (ph && !own) continue;
          const key = ph ? phKey(ph) : null;
          const lph = key ? findPh(L, key) : null, mph = key ? findPh(M, key) : null;
          let xf = path(el, 'spPr', 'xfrm');
          if (!xf && lph) xf = path(lph, 'spPr', 'xfrm');
          if (!xf && mph) xf = path(mph, 'spPr', 'xfrm');
          if (!xf) continue;
          const o = kid(xf, 'off'), e = kid(xf, 'ext');
          const r = X(num(o && o.getAttribute('x'), 0), num(o && o.getAttribute('y'), 0), num(e && e.getAttribute('cx'), 0), num(e && e.getAttribute('cy'), 0));
          const bx = r[0] * k, by = r[1] * k, bw = r[2] * k, bh = r[3] * k;
          const spPr = kid(el, 'spPr');
          const blipEl = n === 'pic' ? kid(el, 'blipFill') : kid(spPr, 'blipFill');
          if (n === 'sp') { const sf = kid(spPr, 'solidFill'); if (sf) { g.fillStyle = color(sf) || 'transparent'; g.fillRect(bx, by, bw, bh); } }
          if (blipEl) {
            const rr = P.rels[rid(first(blipEl, 'blip'), 'embed')], b = rr && rr.target && await img(rr.target);
            if (b) {
              const sr = kid(blipEl, 'srcRect'), iw = b.width, ih = b.height;
              const cl = sr ? num(sr.getAttribute('l'), 0) / 1e5 : 0, ct = sr ? num(sr.getAttribute('t'), 0) / 1e5 : 0, crr = sr ? num(sr.getAttribute('r'), 0) / 1e5 : 0, cb = sr ? num(sr.getAttribute('b'), 0) / 1e5 : 0;
              try { g.drawImage(b, iw * cl, ih * ct, Math.max(1, iw * (1 - cl - crr)), Math.max(1, ih * (1 - ct - cb)), bx, by, bw, bh); } catch (x) {}
            }
          }
          if (n === 'sp') drawText(el, key, lph, mph, bx, by, bw, bh);
        }
      };
      const drawText = (sp, key, lph, mph, bx, by, bw, bh) => {
        const tb = kid(sp, 'txBody'); if (!tb) return;
        const paras = kids(tb, 'p'); if (!paras.some(p => first(p, 't'))) return;
        const lists = [kid(tb, 'lstStyle'), lph && path(lph, 'txBody', 'lstStyle'), mph && path(mph, 'txBody', 'lstStyle'), key ? txStyle(key) : (M && path(first(M.root, 'txStyles'), 'otherStyle'))].filter(Boolean);
        const bodies = [kid(tb, 'bodyPr'), lph && path(lph, 'txBody', 'bodyPr'), mph && path(mph, 'txBody', 'bodyPr')].filter(Boolean);
        const bAttr = (a, d) => { for (const b of bodies) if (b.hasAttribute(a)) return b.getAttribute(a); return d; };
        const fit = first(kid(tb, 'bodyPr'), 'normAutofit');
        const fScale = fit ? num(fit.getAttribute('fontScale'), 100000) / 100000 : 1, lnRed = fit ? num(fit.getAttribute('lnSpcReduction'), 0) / 100000 : 0;
        const E = v => num(v, 0) * k;
        const lI = E(bAttr('lIns', 91440)), rI = E(bAttr('rIns', 91440)), tI = E(bAttr('tIns', 45720)), bI = E(bAttr('bIns', 45720));
        const anchor = bAttr('anchor', 't'), wrap = bAttr('wrap', 'square') !== 'none';
        const maxW = Math.max(4, bw - lI - rI);
        const font = r => `${r.i ? 'italic ' : ''}${r.b ? 'bold ' : ''}${r.px}px ${r.face ? '"' + r.face + '",' : ''}"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
        const lines = [];
        for (const p of paras) {
          const pPr = kid(p, 'pPr'), lvl = num(pPr && pPr.getAttribute('lvl'), 0), lv = 'lvl' + (lvl + 1) + 'pPr';
          const chain = [pPr].concat(lists.map(l => kid(l, lv))).filter(Boolean);
          const pa = a => { for (const c of chain) if (c.hasAttribute(a)) return c.getAttribute(a); return null; };
          const pk = (...ns) => { for (const c of chain) { const x = path(c, ...ns); if (x) return x; } return null; };
          const algn = pa('algn') || 'l';
          const lsp = pk('lnSpc', 'spcPct'), lnPct = (lsp ? num(lsp.getAttribute('val'), 100000) / 100000 : 1) * (1 - lnRed);
          const sb = pk('spcBef', 'spcPts'), sa = pk('spcAft', 'spcPts');
          const runs = [];
          const rp = (rPr, a) => { if (rPr && rPr.hasAttribute(a)) return rPr.getAttribute(a); for (const c of chain) { const d = kid(c, 'defRPr'); if (d && d.hasAttribute(a)) return d.getAttribute(a); } return null; };
          const rk = (rPr, n2) => { const x = kid(rPr, n2); if (x) return x; for (const c of chain) { const d = kid(c, 'defRPr'), y = kid(d, n2); if (y) return y; } return null; };
          const runProps = rPr => {
            const szv = num(rp(rPr, 'sz'), 1800) / 100 * fScale, px = szv * 12700 * k;
            let face = ''; for (const fn of ['ea', 'latin']) { const f = rk(rPr, fn); const t = f && f.getAttribute('typeface'); if (t) { face = t; break; } }
            if (/^\+/.test(face)) face = fonts[face.slice(1)] || '';
            const fill = rk(rPr, 'solidFill'), ln = rk(rPr, 'ln');
            return { px, b: rp(rPr, 'b') === '1', i: rp(rPr, 'i') === '1', face, col: color(fill) || '#000', ln: ln && kid(ln, 'solidFill') ? { col: color(kid(ln, 'solidFill')), w: num(ln.getAttribute('w'), 12700) * k } : null, sh: !!first(rPr || rk(null, 'effectLst'), 'outerShdw') };
          };
          for (const r of p.children) {
            if (r.localName === 'r' || r.localName === 'fld') { const t = kid(r, 't'); if (t) runs.push(Object.assign({ t: t.textContent }, runProps(kid(r, 'rPr')))); }
            else if (r.localName === 'br') runs.push(Object.assign({ br: true }, runProps(kid(r, 'rPr'))));
          }
          const endPx = runProps(kid(p, 'endParaRPr')).px;
          // 줄 나누기: 낱말 단위, 너무 길면 글자 단위
          let cur = { items: [], w: 0, px: 0 }; const pl = [];
          const push = () => { pl.push(cur); cur = { items: [], w: 0, px: 0 }; };
          for (const r of runs) {
            if (r.br) { cur.px = Math.max(cur.px, r.px); push(); continue; }
            g.font = font(r);
            const toks = r.t.split(/(\s+)/).filter(s => s.length);
            for (const tk of toks) {
              const w = g.measureText(tk).width;
              if (wrap && cur.w + w > maxW && cur.items.length && !/^\s+$/.test(tk)) push();
              if (wrap && w > maxW) { for (const ch of tk) { const cw = g.measureText(ch).width; if (cur.w + cw > maxW && cur.items.length) push(); cur.items.push(Object.assign({}, r, { t: ch, w: cw })); cur.w += cw; cur.px = Math.max(cur.px, r.px); } continue; }
              if (!cur.items.length && /^\s+$/.test(tk)) continue;
              cur.items.push(Object.assign({}, r, { t: tk, w })); cur.w += w; cur.px = Math.max(cur.px, r.px);
            }
          }
          push();
          pl.forEach((l, i) => {
            while (l.items.length && /^\s+$/.test(l.items[l.items.length - 1].t)) l.w -= l.items.pop().w;
            l.px = l.px || endPx; l.h = l.px * 1.2 * lnPct; l.algn = algn;
            l.before = i === 0 && sb ? num(sb.getAttribute('val'), 0) / 100 * 12700 * k : 0;
            l.after = i === pl.length - 1 && sa ? num(sa.getAttribute('val'), 0) / 100 * 12700 * k : 0;
            lines.push(l);
          });
        }
        const total = lines.reduce((s, l) => s + l.before + l.h + l.after, 0);
        let y = anchor === 'ctr' ? by + tI + (bh - tI - bI - total) / 2 : anchor === 'b' ? by + bh - bI - total : by + tI;
        g.textBaseline = 'alphabetic';
        for (const l of lines) {
          y += l.before;
          let x = l.algn === 'ctr' || l.algn === 'dist' ? bx + lI + (maxW - l.w) / 2 : l.algn === 'r' ? bx + bw - rI - l.w : bx + lI;
          const base = y + l.h * 0.5 + l.px * 0.35;
          for (const it of l.items) {
            g.font = font(it);
            if (it.sh) { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = it.px * 0.08; g.shadowOffsetX = g.shadowOffsetY = it.px * 0.04; }
            if (it.ln && it.ln.w > 0) { g.lineJoin = 'round'; g.strokeStyle = it.ln.col; g.lineWidth = Math.max(1, it.ln.w * 2); g.strokeText(it.t, x, base); }
            g.fillStyle = it.col; g.fillText(it.t, x, base);
            g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0;
            x += it.w;
          }
          y += l.h + l.after;
        }
      };
      const ident = (x, y, w, h) => [x, y, w, h];
      const showMaster = S.root.getAttribute('showMasterSp') !== '0';
      if (showMaster && M && L && L.root.getAttribute('showMasterSp') !== '0') { const t = path(M.root, 'cSld', 'spTree'); if (t) await draw(M, t, ident, false); }
      if (showMaster && L) { const t = path(L.root, 'cSld', 'spTree'); if (t) await draw(L, t, ident, false); }
      const t = path(S.root, 'cSld', 'spTree'); if (t) await draw(S, t, ident, true);
      // 절 번호 글자 ("1." "1절" "1)")
      let vno = null;
      for (const p of S.root.getElementsByTagNameNS('*', 'p')) {
        const tx = Array.from(p.getElementsByTagNameNS('*', 't')).map(x => x.textContent).join('');
        const m = tx.match(/^\s*(\d{1,2})\s*(?:절|\.(?!\d)|\))/); if (m) { vno = +m[1]; break; }
      }
      out.push({ c: C.c, vno });
    }
    if (!out.length) throw new Error('pptx 안에서 슬라이드를 찾지 못했어요.');
    for (const b of Object.values(imgCache)) b.then(x => { if (x && x.close) x.close(); });
    return out;
  }

  async function fromImages(files) {
    const list = Array.from(files).sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true })), out = [];
    for (const f of list) {
      let b; try { b = await bitmap(await f.arrayBuffer(), f.type || MIME[(f.name.split('.').pop() || '').toLowerCase()] || 'image/png'); } catch (e) { continue; }
      const S = newSlide(b.width, b.height, '#000'); S.g.drawImage(b, 0, 0, S.c.width, S.c.height); if (b.close) b.close();
      out.push({ c: S.c });
    }
    if (!out.length) throw new Error('그림 파일을 읽지 못했어요.');
    return out;
  }

  // 파란 절 번호 점 세기 (21세기 새찬송가 PPT)
  function blueOf(c) {
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2]; if (b > 180 && r < 90 && g < 150 && b - r > 110) n++; }
    return n;
  }
  // 파란 점이 뚜렷하게 많은 장 = 절이 시작하는 장
  function startsFromCounts(c) {
    if (!c || c.length < 2) return null;
    const mn = Math.min(...c), mx = Math.max(...c); if (!(mx > mn * 1.4) || mx < 250) return null;
    const thr = (mn + mx) / 2, st = []; c.forEach((x, i) => { if (x >= thr) st.push(i); });
    return st.length ? st : null;
  }
  // 글자 절 번호가 1, 2, 3 … 차례로 나오면 그 장들이 절 시작
  function startsFromText(v) {
    const st = []; let want = 1;
    v.forEach((n, i) => { if (n === want) { st.push(i); want++; } });
    return st.length >= 2 ? st : null;
  }

  // 장마다 작은 흑백 그림 — 같은 악보(가락)가 절마다 되풀이되는지 보려고
  const TW = 64, TH = 36;
  function thumbOf(src) {
    const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); g.drawImage(src, 0, 0, TW, TH);
    const d = g.getImageData(0, 0, TW, TH).data, a = new Float32Array(TW * TH);
    for (let i = 0; i < a.length; i++) a[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3;
    return a;
  }
  async function thumbs(blobs) {
    const out = [];
    for (const b of blobs) { const bm = await createImageBitmap(b); out.push(thumbOf(bm)); if (bm.close) bm.close(); }
    return out;
  }
  // 절마다 장 수(per)가 같고 같은 자리 장끼리(1절 1장 ↔ 2절 1장 …) 악보가 같다고 보고 나눈다.
  // 앞에 남는 장은 제목(전주), 뒤에 남는 장은 끝맺음(tail). V를 주면 그 절 수로, 없으면 되풀이가 뚜렷할 때만.
  function structure(th, V) {
    const N = th.length; if (N < 2) return null;
    const D = new Map(), diff = (i, j) => {
      const k = i * N + j; let s = D.get(k);
      if (s == null) { s = 0; const p = th[i], q = th[j]; for (let x = 0; x < p.length; x++) s += Math.abs(p[x] - q[x]); s /= p.length; D.set(k, s); }
      return s;
    };
    const best = (per, v) => {
      let b = null;
      for (let off = 0; off + per * v <= N; off++) {
        let s = 0, n = 0; for (let i = 0; i < per * (v - 1); i++) { s += diff(off + i, off + i + per); n++; }
        s = n ? s / n : 1e9; if (!b || s < b.s - 1e-9) b = { per, off, v, s };
      }
      return b;
    };
    let r = null;
    if (V) {
      if (V < 2) return { st: [0], tail: -1 };
      const per = Math.floor(N / V); if (per < 1) return null;
      r = best(per, V);
    } else {
      const all = []; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) all.push(diff(i, j));
      all.sort((a, b) => a - b); const med = all[all.length >> 1];
      const cs = []; for (let per = 2; per * 2 <= N; per++) cs.push(best(per, Math.floor(N / per)));
      if (!cs.length) return null;
      const mn = Math.min(...cs.map(c => c.s));
      if (!(mn < med * 0.6)) return null;
      r = cs.find(c => c.s <= mn * 1.15 + 0.3);
    }
    const st = [...Array(r.v).keys()].map(i => r.off + i * r.per), end = r.off + r.per * r.v;
    return { st, tail: end < N ? end : -1 };
  }

  async function load(files) {
    files = Array.from(files); const f = files[0], ext = (f.name.split('.').pop() || '').toLowerCase();
    let sl, how = '';
    if (ext === 'pptx' || ext === 'ppsx') sl = await fromPptx(await f.arrayBuffer());
    else if (ext === 'ppt' || ext === 'pps') sl = await fromOldPpt(await f.arrayBuffer());
    else if (files.every(x => /^image\//.test(x.type) || MIME[(x.name.split('.').pop() || '').toLowerCase()])) sl = await fromImages(files);
    else throw new Error('PPT(.ppt·.pptx)나 그림 파일을 넣어 주세요.');
    const blue = sl.map(s => blueOf(s.c));
    let starts = startsFromText(sl.map(s => s.vno)), tail = -1;
    if (starts) how = 'text'; else { starts = startsFromCounts(blue); if (starts) how = 'blue'; }
    if (!starts) { const r = structure(sl.map(s => thumbOf(s.c))); if (r && r.st.length >= 2) { starts = r.st; tail = r.tail; how = 'same'; } }
    const slides = [];
    for (const s of sl) slides.push(await new Promise(ok => s.c.toBlob(ok, 'image/jpeg', 0.88)));
    const name = files.length > 1 && !/pptx?|pps/.test(ext) ? `그림 ${files.length}장` : f.name;
    return { name, w: sl[0].c.width, h: sl[0].c.height, slides, starts, how, tail };
  }

  /* ---------- 지금 보여 줄 장 (재생기·무한 반복 파일이 함께 씀: 바깥 변수를 쓰지 않는다) ----------
     P = { K: 반주 절 수, groups: PPT 절마다 [첫 장, 끝 장], fr: 절마다 장이 넘어가는 때(절 안에서 0~1), seq: 보여 줄 PPT 절 차례,
           follow: 반주 절 = PPT 절, first: 반주 첫 절, intro: 전주에 보일 장(-1이면 첫 절 첫 장) }
     S = { c: 지금까지 시작한 절 수 - 1, lastCv, lastP, lv: 마지막으로 나온 반주 절 } */
  function count(S, cv, p, K, B) {
    // 전주에 들어설 때만 처음부터(전주 동안 ◀ ▶ 로 고른 절은 그대로)
    if (cv < 0) { if (S.lastCv !== cv) S.c = -1; }
    else if (cv < K) {
      const lc = S.lastCv, lp = S.lastP, dp = p - lp;
      // 전주·후주에서 들어오면: 그대로 재생해 왔으면 다음 절, 재생바로 옮겼으면 그 반주 절에 맞춰
      if (lc == null || lc < 0 || lc >= K) { if (lc !== cv) S.c += lc != null && lc < 0 && dp > 1.5 ? 1 + cv : 1; }
      // 그대로 재생해서 다음 절로 넘어감
      else if (dp >= -0.05 && dp < 1.5) { if (lc !== cv) S.c++; }
      // 반복: 절 끝에서 (첫) 절 처음으로 돌아감
      else if (dp < 0 && p - B[cv] < 1 && B[lc + 1] - lp < 1) S.c++;
      // 재생바로 옮김: 같은 바퀴 안에서 옮긴 반주 절만큼만(1절↔2절을 오가도 PPT도 1절↔2절)
      else S.c += cv - lc;
      S.lv = cv;
    }
    S.lastCv = cv; S.lastP = p;
  }
  function pick(P, S, cv, f) {
    const n = P.seq.length; if (!n || !P.groups.length) return { s: 0, pv: -1 };
    const at = c => P.seq[((c % n) + n) % n];
    if (cv < 0) { if (P.intro >= 0) return { s: P.intro, pv: -1 }; const pv = P.follow ? Math.min(P.first, P.groups.length - 1) : at(S.c + 1); return { s: P.groups[pv][0], pv }; }
    const pv = P.follow ? Math.min(cv < P.K ? cv : (S.lv != null ? S.lv : P.K - 1), P.groups.length - 1) : at(Math.max(0, S.c));
    const g = P.groups[pv];
    if (cv >= P.K) {
      // 후주에 조를 바꾼 마지막 절들이 들어 있으면(nx절) 한 절 길이(per)마다 다음 PPT 절로. f = 후주 시작부터 지난 초
      if (P.nx && P.per > 0) {
        const j = Math.min(P.nx - 1, Math.floor(Math.max(0, f) / P.per)), q = f / P.per - j;
        const pv2 = P.follow ? Math.min(P.K + j, P.groups.length - 1) : at(S.c + 1 + j), g2 = P.groups[pv2];
        if (f >= P.nx * P.per) return { s: P.tail >= 0 ? P.tail : g2[1], pv: pv2 };
        const fr = P.fr[pv2] || [0]; let k = 0; for (let i = 1; i < fr.length; i++) if (q >= fr[i]) k = i;
        return { s: Math.min(g2[1], g2[0] + k), pv: pv2 };
      }
      // 후주: 끝맺음 장이 있으면 그것, 없으면 그 절 마지막 장
      return { s: P.tail >= 0 ? P.tail : g[1], pv };
    }
    const fr = P.fr[pv] || [0]; let j = 0; for (let i = 1; i < fr.length; i++) if (f >= fr[i]) j = i;
    return { s: Math.min(g[1], g[0] + j), pv };
  }

  window.HymnPpt = { load, count, pick, startsFromCounts, thumbs, structure };
})();
