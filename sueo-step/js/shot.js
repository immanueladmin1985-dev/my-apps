'use strict';
/* 신고에 붙일 화면 찍기와, 신고를 묶어 받을 압축 파일(zip) 만들기.
   지금 화면의 모양(DOM)과 스타일을 그대로 그림(SVG)에 넣어 브라우저가 다시 그리게 합니다. 외부 도구는 쓰지 않습니다.
   - 찍는 일은 두 단계입니다. grab() 은 단추를 누른 순간의 모습을 그 자리에서 베끼고, make() 는 그림과 글꼴을 채워 jpeg 로 만듭니다.
   - 영상 칸(video)은 어떤 것도 베끼지 않습니다. 카메라는 "가렸어요" 칸으로, 수어사전 영상은 몇 초인지 적은 칸으로 바뀝니다.
   - 캔버스는 아바타와 손 점만 베낍니다. 그 밖의 캔버스는 회색 칸으로 바뀝니다(카메라 영상이 섞여 나가지 않게). */
const Shot = {
  MAX: 900000, WIDE: 1080,
  /* 손 점만 그리는 캔버스(Hands.draw). 카메라 영상은 그 뒤의 video 에 있습니다. */
  DOTS: '#cCv, .ph-cam canvas',
  cache: new Map(),
  views: [],
  NS: 'http://www.w3.org/1999/xhtml',

  /* ---------- 1단계: 지금 모습 베끼기(기다림 없이) ---------- */
  grab() {
    const W = innerWidth, H = innerHeight, imgs = [], moving = new Set();
    try { document.getAnimations().forEach(a => { const f = a.effect; if (f && f.target && !f.pseudoElement) moving.add(f.target); }); } catch (e) {}
    /* 붙어 있는 머리줄(sticky)이 원래 자리에서 얼마나 밀려 있는지 잽니다. */
    const stuck = new Map();
    $$('.top, .sheet-h').forEach(el => {
      if (getComputedStyle(el).position !== 'sticky') return;
      const a = el.getBoundingClientRect().top;
      el.style.position = 'relative'; el.style.top = '0'; const b = el.getBoundingClientRect().top;
      el.style.position = ''; el.style.top = '';
      stuck.set(el, a - b);
    });
    const box = (el, cs, extra) => {
      const d = document.createElement('div');
      d.setAttribute('style', `position:${cs.position === 'static' ? 'relative' : cs.position};left:${cs.left};top:${cs.top};width:${cs.width};height:${cs.height};margin:${cs.margin};opacity:${cs.opacity};visibility:${cs.visibility};z-index:${cs.zIndex};border-radius:${cs.borderRadius};${extra || ''}`);
      return d;
    };
    const copy = n => {
      if (n.nodeType === 3) return n.cloneNode();
      if (n.nodeType !== 1) return null;
      const tag = n.localName;
      if (/^(script|style|link|noscript|iframe|template|audio)$/.test(tag) || n.classList.contains('toast-wrap')) return null;
      if (n.hidden) return n.cloneNode(false);
      const r = n.getBoundingClientRect();
      if (r.width && r.height && (r.bottom < -40 || r.top > H + 40 || r.right < -40 || r.left > W + 40)) {
        /* 화면 밖: 자리만 남기고 속은 비웁니다. */
        const c = n.cloneNode(false); if (tag === 'svg' || tag === 'img' || tag === 'video' || tag === 'canvas') { const d = document.createElement('div'); d.setAttribute('style', `flex:none;width:${r.width}px;height:${r.height}px`); return d; }
        c.style.height = r.height + 'px'; c.style.minWidth = r.width + 'px'; c.style.flex = 'none'; return c;
      }
      const cs = getComputedStyle(n);
      if (cs.display === 'none') { const c = n.cloneNode(false); c.setAttribute('hidden', ''); return c; }
      if (n.namespaceURI !== Shot.NS) return n.cloneNode(true);
      if (tag === 'video') return Shot.film(n, box(n, cs, 'display:grid;place-items:center;overflow:hidden;background:#20262b;color:#fff;font-size:13px;font-weight:600;text-align:center;'));
      if (tag === 'canvas') {
        const pic = Shot.pixels(n);
        if (!pic) return box(n, cs, 'background:#20262b;');
        const im = document.createElement('img'); im.setAttribute('src', pic);
        im.setAttribute('style', box(n, cs, `object-fit:${cs.objectFit};transform:${cs.transform};`).getAttribute('style')); return im;
      }
      const c = n.cloneNode(false);
      if (tag === 'img') { c.removeAttribute('loading'); c.removeAttribute('srcset'); c.removeAttribute('src'); if (n.currentSrc || n.src) imgs.push([c, n.currentSrc || n.src]); return c; }
      if (tag === 'input') { if (n.type === 'checkbox' || n.type === 'radio') c.toggleAttribute('checked', n.checked); else if (n.type !== 'file') c.setAttribute('value', n.value); return c; }
      if (tag === 'textarea') { c.textContent = n.value; return c; }
      const bg = n.style.backgroundImage;
      if (bg && bg !== 'none') { const m = /url\("?([^")]+)"?\)/.exec(bg); if (m) { c.style.backgroundImage = 'none'; imgs.push([c, new URL(m[1], location.href).href, 'bg']); } }
      if (moving.has(n)) { c.style.opacity = cs.opacity; c.style.transform = cs.transform; }
      const roll = n !== document.body && (n.scrollTop || n.scrollLeft);
      /* PC 의 스크롤 막대는 그리지 않고 그 너비만 비워 둡니다. */
      const bar = n !== document.body && /auto|scroll/.test(cs.overflowY) ? n.offsetWidth - n.clientWidth - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) : 0;
      if (bar > 0) c.style.paddingRight = parseFloat(cs.paddingRight) + bar + 'px';
      for (const k of n.childNodes) {
        const x = copy(k); if (!x) continue;
        const up = stuck.get(k);
        if (x.nodeType === 1 && x.style && (roll || up !== undefined)) { x.style.translate = `${-n.scrollLeft * !!roll}px ${(roll ? -n.scrollTop : 0) + (up || 0)}px`; if (up !== undefined) { x.style.position = 'relative'; x.style.top = '0'; } }
        c.appendChild(x);
      }
      return c;
    };
    const body = copy(document.body);
    body.style.marginTop = -scrollY + 'px'; body.style.marginLeft = -scrollX + 'px';
    /* 노치와 홈 막대 자리는 그림 안에서 0 이 되므로 지금 값을 적어 둡니다. */
    const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;visibility:hidden;padding:var(--sat) var(--sar) var(--sab) var(--sal)'; document.body.appendChild(pr);
    const p = getComputedStyle(pr), safe = `--sat:${p.paddingTop};--sar:${p.paddingRight};--sab:${p.paddingBottom};--sal:${p.paddingLeft};`; pr.remove();
    return { W, H, body, imgs, safe, bg: getComputedStyle(document.body).backgroundColor, theme: document.documentElement.getAttribute('data-theme') || '' };
  },
  film(v, d) {
    const s = document.createElement('span'), src = v.currentSrc || v.src || '';
    const dict = !v.srcObject && (src.startsWith(SLDICT) || (typeof CENTER_VIDEOS !== 'undefined' && src.startsWith(new URL('videos/', location.href).href)));
    s.textContent = dict ? `수어 영상 ${v.currentTime.toFixed(1)}초` : '카메라 화면은 가렸어요';
    s.setAttribute('style', `padding:4px 8px 8px;align-self:${dict ? 'center' : 'end'}`); d.appendChild(s); return d;
  },
  pixels(cv) {
    try {
      const view = Shot.views.find(v => v.el === cv);
      if (view) return view.shot();
      if (cv.matches(Shot.DOTS) && cv.width && cv.height) return cv.toDataURL('image/png');
    } catch (e) { console.warn(e); }
    return '';
  },

  /* ---------- 2단계: 그림과 글꼴을 채워 jpeg 로 ---------- */
  data(url) {
    if (url.startsWith('data:')) return Promise.resolve(url);
    if (!Shot.cache.has(url)) Shot.cache.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.blob(); }).then(b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); })).catch(() => { Shot.cache.delete(url); return ''; }));
    return Shot.cache.get(url);
  },
  /* 앱의 스타일 글 전부와, 따로 불러온(다른 곳에 있는) 글꼴 스타일 주소 */
  css() {
    let out = ''; const far = [];
    const walk = (sheet, base) => {
      let rules; try { rules = sheet.cssRules; } catch (e) { if (sheet.href) far.push(sheet.href); return; }
      for (const r of rules) {
        if (r.type === 3) { const u = new URL(r.href, base).href; if (r.styleSheet) walk(r.styleSheet, u); else far.push(u); }
        else out += r.cssText.replace(/url\("?([^")]+)"?\)/g, (m, u) => (/^(data:|#)/.test(u) ? m : `url("${new URL(u, base).href}")`)) + '\n';
      }
    };
    for (const s of document.styleSheets) walk(s, s.href || location.href);
    return { out, far };
  },
  async fonts(far, text) {
    const used = new Set([...text].map(c => c.codePointAt(0)));
    let out = '';
    await Promise.all(far.map(async href => {
      const css = await fetch(href).then(r => (r.ok ? r.text() : '')).catch(() => '');
      await Promise.all((css.match(/@font-face\s*{[^}]*}/g) || []).map(async f => {
        const m = /unicode-range:\s*([^;}]+)/i.exec(f), hit = !m || m[1].split(',').some(x => { const [a, b] = x.trim().replace(/^u\+/i, '').split('-'), lo = parseInt(a.replace(/\?/g, '0'), 16), hi = parseInt(b || a.replace(/\?/g, 'F'), 16); for (const c of used) if (c >= lo && c <= hi) return true; return false; });
        if (!hit) return;
        const u = /url\(["']?([^"')]+\.woff2)["']?\)/.exec(f); if (!u) return;
        const d = await Shot.data(new URL(u[1], href).href); if (d) out += f.replace(/src:[^;}]+/, `src:url("${d}") format("woff2")`) + '\n';
      }));
    }));
    return out;
  },
  late(p, ms, or) { return Promise.race([p, new Promise(ok => setTimeout(() => ok(or), ms))]); },
  async make(g) {
    const { out, far } = Shot.css();
    let css = out;
    const urls = [...new Set([...css.matchAll(/url\("(https?:[^"]+)"\)/g)].map(m => m[1]))].filter(u => u.startsWith(location.origin));
    const [font] = await Promise.all([
      Shot.late(Shot.fonts(far, g.body.textContent + ' 0123456789'), 5000, ''),
      ...urls.map(async u => { const d = await Shot.late(Shot.data(u), 4000, ''); css = css.split(`url("${u}")`).join(d ? `url("${d}")` : 'none'); }),
      ...g.imgs.map(async ([el, u, bg]) => { const d = await Shot.late(Shot.data(u), 4000, ''); if (bg) el.style.backgroundImage = d ? `url("${d}")` : 'none'; else if (d) el.setAttribute('src', d); else el.style.visibility = 'hidden'; })
    ]);
    const SV = 'http://www.w3.org/2000/svg', svg = document.createElementNS(SV, 'svg'), st = document.createElementNS(SV, 'style'), fo = document.createElementNS(SV, 'foreignObject'), root = document.createElement('div');
    svg.setAttribute('width', g.W); svg.setAttribute('height', g.H); svg.setAttribute('viewBox', `0 0 ${g.W} ${g.H}`);
    if (g.theme) { svg.setAttribute('data-theme', g.theme); root.setAttribute('data-theme', g.theme); }
    st.textContent = font + css + `\n:root{${g.safe}}\n::-webkit-scrollbar{display:none}*{scrollbar-width:none!important;text-rendering:geometricPrecision}\n*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}`;
    fo.setAttribute('width', g.W); fo.setAttribute('height', g.H);
    root.setAttribute('style', `position:relative;width:${g.W}px;height:${g.H}px;overflow:hidden;background:${g.bg}`);
    root.appendChild(g.body); fo.appendChild(root); svg.append(st, fo);
    /* XML 에 쓸 수 없는 글자가 섞이면 그림이 열리지 않습니다. */
    const xml = new XMLSerializer().serializeToString(svg).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    await im.decode();
    /* 사파리는 안에 든 그림과 글꼴을 한 박자 늦게 그립니다. */
    if (/^((?!chrome|android|crios).)*safari/i.test(navigator.userAgent)) await new Promise(ok => setTimeout(ok, 350));
    const k = Math.min(devicePixelRatio || 1, 2, Shot.WIDE / Math.min(g.W, g.H)), c = document.createElement('canvas');
    c.width = Math.round(g.W * k); c.height = Math.round(g.H * k);
    const x = c.getContext('2d'); x.fillStyle = g.bg; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return Shot.jpeg(c);
  },
  jpeg(c) {
    for (const q of [0.82, 0.7, 0.55, 0.4]) { const u = c.toDataURL('image/jpeg', q); if (u.length <= Shot.MAX) return u; }
    const h = document.createElement('canvas'); h.width = c.width >> 1; h.height = c.height >> 1; h.getContext('2d').drawImage(c, 0, 0, h.width, h.height);
    const u = h.toDataURL('image/jpeg', 0.6); return u.length <= Shot.MAX ? u : '';
  }
};

/* 압축하지 않고 묶기만 하는 zip. files: [[이름, Uint8Array 또는 글], ...] */
function zipFiles(files) {
  const tab = zipFiles.tab || (zipFiles.tab = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }));
  const enc = new TextEncoder(), out = [], dir = [], d = new Date();
  const time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
  let at = 0;
  const head = (sig, n, f) => { const v = new DataView(new ArrayBuffer(n)); v.setUint32(0, sig, true); f(v); return new Uint8Array(v.buffer); };
  for (const [name, body] of files) {
    const nm = enc.encode(name), b = typeof body === 'string' ? enc.encode(body) : body;
    let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = tab[(c ^ b[i]) & 255] ^ (c >>> 8); c = (c ^ 0xffffffff) >>> 0;
    /* 0x800: 파일 이름이 UTF-8 */
    const same = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, nm.length, true); };
    out.push(head(0x04034b50, 30, v => same(v, 4)), nm, b);
    const from = at; dir.push(head(0x02014b50, 46, v => { v.setUint16(4, 20, true); same(v, 6); v.setUint32(42, from, true); }), nm);
    at += 30 + nm.length + b.length;
  }
  const size = dir.reduce((s, x) => s + x.length, 0);
  return new Blob([...out, ...dir, head(0x06054b50, 22, v => { v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); })], { type: 'application/zip' });
}
