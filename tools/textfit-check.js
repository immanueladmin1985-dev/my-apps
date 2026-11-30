// 말씨정원 글씨 넘침 점검: 모든 미니게임을 언어별 "가장 긴 낱말"로 열어, 글씨가 칸·그림·화면 밖으로 나가는지 찾는다.
// 쓰는 법: node tools/textfit-check.js [ja,en,zh]   (Playwright 가 설치된 환경. 서버 없이 파일을 바로 읽는다)
// 그림 위 이름표·표지판처럼 크기가 정해진 칸을 새로 만들면, core.js 의 FIT_SEL 에 그 칸을 넣고 이 점검을 돌린다.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/json', '.mp3': 'audio/mpeg' };
async function local(ctx) { await ctx.route('http://localhost:8765/**', r => { let u = new URL(r.request().url()).pathname; if (u.endsWith('/')) u += 'index.html'; const f = path.join(require('path').join(__dirname, '..'), decodeURIComponent(u)); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); }); }
async function open(b, vp, opt) { opt = opt || {}; const ctx = await b.newContext({ serviceWorkers: 'block', viewport: vp, hasTouch: true }); await local(ctx); if (opt.init) await ctx.addInitScript(opt.init); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' '))); await p.goto('http://localhost:8765/malssi-garden/' + (opt.q || '')); await p.waitForTimeout(700); return p; }
const PH = { width: 390, height: 844 }, TB = { width: 1180, height: 820 };
const SH = require('os').tmpdir() + '/';

const W8 = ms => new Promise(r => setTimeout(r, ms));
const LANGS = (process.argv[2] || 'ja,en,zh').split(','), VPS = { ph: PH, tb: TB };
(async () => { const b = await chromium.launch(); const all = [];
 for (const [vn, vp] of Object.entries(VPS)) {
  const p = await open(b, vp);
  await p.evaluate(() => { const M = window.__malssi; M.P.started = true; M.P.ui = { installDismissed: true }; M.save(); }); await p.reload(); await W8(700);
  const ids = await p.evaluate(() => { document.querySelectorAll('.dim').forEach(d => d.remove()); return ['acorn', 'song', 'memory', 'road', 'bamboo', 'riddle', 'dict', 'fish', 'cafe', 'yarn', 'fetch', 'shell', 'cloze', 'echo', 'spicy', 'bazaar', 'parade', 'banana', 'review']; });
  for (const lang of LANGS) {
   await p.evaluate((lang) => { const M = window.__malssi; M.P.lang = lang; M.say = () => {}; M.friendVisit = { name: '점검' };
     const L = window.LANGS[lang], items = []; L.stages.forEach(s => s.items.forEach(it => { if (it.k && it.t && it.t.length <= 12 && !it.kana) items.push(it); }));
     items.sort((a, b) => b.t.length - a.t.length || b.k.length - a.k.length); const longest = items.slice(0, 40);
     M.learnedItems = () => longest.slice(); }, lang);
   for (const id of ids) {
    const ok = await p.evaluate((id) => { const M = window.__malssi; document.querySelectorAll('.dim').forEach(d => d.remove()); const m = document.getElementById('mini'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; }
      M.miniIntro(id); return !!document.getElementById('mGo'); }, id);
    if (ok) { await W8(450); await p.evaluate(() => document.getElementById('mGo').click()); }
    if (!ok) { all.push(vn + ' ' + lang + ' ' + id + ': 열리지 않음'); continue; }
    await W8(1400);
    const bad = await p.evaluate(() => {
      const root = document.getElementById('mini'); if (!root) return ['no mini']; const out = [], seen = new Set();
      const txt = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      root.querySelectorAll('b,small,span,p,button,div,em,i,strong').forEach(el => {
        if (!txt(el)) return; const r = el.getBoundingClientRect(); if (r.width < 2 || getComputedStyle(el).visibility === 'hidden') return;
        const label = (el.className ? '.' + String(el.className).split(' ')[0] : el.tagName.toLowerCase()) + ' "' + el.textContent.trim().slice(0, 14) + '"';
        const cs = getComputedStyle(el);
        if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX !== 'visible' && el.clientWidth) out.push('잘림 ' + label);
        if ((r.right > innerWidth + 2 || r.left < -2) && !el.closest('.fishb')) out.push('화면 밖 ' + label);
        // 그림·칸 안에 써야 하는 글씨: 가장 가까운 상자(단추나 이름표)를 벗어나면 넘침
        const box = el.parentElement && el.parentElement.closest('button, .sw, .gplate, .gflagtxt, .fw, .balloon, .face, .rword, .card, .tile, .opt');
        if (box && box !== el) { const q = box.getBoundingClientRect(); if (q.width > 4 && (r.left < q.left - 3 || r.right > q.right + 3 || r.top < q.top - 3 || r.bottom > q.bottom + 3)) out.push('넘침 ' + label + ' ⊄ ' + (box.className ? '.' + String(box.className).split(' ')[0] : box.tagName.toLowerCase())); }
      });
      return [...new Set(out)];
    });
    if (bad.length) { all.push(vn + ' ' + lang + ' ' + id + ': ' + bad.slice(0, 6).join(' | ')); await p.screenshot({ path: SH + 'ov-' + vn + '-' + lang + '-' + id + '.png' }); }
   }
  }
  if (p.errs.length) all.push(vn + ' errs: ' + p.errs.slice(0, 3).join(' / '));
  await p.close();
 }
 console.log(all.length ? all.join('\n') + '\n(캡처: ' + SH + 'ov-*.png)' : '넘치는 곳 없음'); await b.close(); process.exit(all.filter(x => !/열리지 않음/.test(x)).length ? 1 : 0); })();
