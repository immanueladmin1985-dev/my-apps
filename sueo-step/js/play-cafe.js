'use strict';
/* 수어 가게: 재료를 누르면 그대로 들어가는 화면입니다(네 가게가 같이 씀). 주문과 채점 규칙은 play-shop.js, 분식·과일·피자의 재료와 그림은 play-stall.js 에 있습니다.
   컵은 넣은 차례(log)만 보고 그립니다. 재료 그림은 img 폴더의 그림이고, 컵과 얼음, 티백은 여기에서 선으로 그립니다. */
const CUP_INK = '#5d6f66';
const Cup = {
  n: 0,
  mix(a, b, t) { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), y = h(b); return '#' + h(a).map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); },
  /* 넣은 것 → 높이와 색. m 은 우유가 섞인 정도(0 물, 1 우유)입니다. */
  look(log) {
    const mix = Cup.mix, wat = shN(log, 'water', 'hotwater'), milk = shN(log, 'milk', 'hotmilk'), hot = log.some(x => x.startsWith('hot')) && !log.some(x => x === 'water'), ice = hot ? 0 : shN(log, 'ice');
    const shot = shN(log, 'shot'), tea = shN(log, 'tea'), choco = shN(log, 'choco'), m = wat ? Math.min(0.75, milk * 0.25) : 1;
    const fill = wat + milk ? Math.min(0.77, 0.52 + (wat ? milk * 0.06 : 0) + shot * 0.04 + choco * 0.02 + ice * 0.025) : 0;
    let top = mix('#cfe8ee', '#faf6e8', m), bot = top;
    if (tea) { top = mix('#5f9a55', '#a9c08a', m); bot = mix('#8dbb7c', '#c9d6ab', m); }
    if (choco) { top = mix('#5a3122', '#7a4630', m); bot = mix('#7b4a35', '#a87455', m); }
    if (shot) {
      const k = 0.35 + shot * 0.16;
      top = mix(mix('#8a5a3c', '#2f1911', k), mix('#c08a5c', '#6d3f27', k), m);
      bot = mix(mix('#a0704e', '#4a2a1d', k), hot ? mix('#e3c39c', '#a06a43', k) : mix('#fbf4e4', '#ead0ac', k), m);
    }
    return { fill, top, bot, hot, ice, tea, honey: shN(log, 'honey'), wet: wat + milk > 0 };
  },
  /* k : 0 이면 from, 1 이면 log 의 모습. 그 사이는 붓는 중입니다. stream 은 붓는 색, y 는 물줄기가 시작하는 높이입니다. */
  draw(log, o = {}) {
    const T = 58, B = 214, C = 127.5, mix = Cup.mix, S = Cup.look(log), F = o.from ? Object.assign({}, Cup.look(o.from)) : S, k = o.from ? o.k : 1, id = `cup${++Cup.n}`;
    const lx = y => 48 + (y - T) / (B - T) * 19, rx = y => 208 - (y - T) / (B - T) * 21, ry = y => 28 - (y - T) / (B - T) * 12, L = (a, b) => a + (b - a) * k;
    if (!F.fill) { F.top = S.top; F.bot = S.bot; }
    const fill = L(F.fill, S.fill), top = mix(F.top, S.top, k), bot = mix(F.bot, S.bot, k), honey = L(F.honey, S.honey), y0 = B - fill * (B - T), w0 = (rx(y0) - lx(y0)) / 2;
    const ice = Math.max(F.ice, S.ice), had = F.ice * 3, cubes = ice * 3, melt = S.ice < F.ice ? 1 - k : 1;
    const cube = (x, y, s, r, op) => `<use href="#${id}i" transform="translate(${x} ${y.toFixed(1)}) rotate(${r}) scale(${(s / 47).toFixed(2)})" opacity="${(op * melt).toFixed(2)}"/>`;
    let g = `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".45" stop-color="${mix(top, bot, 0.55)}"/><stop offset="1" stop-color="${bot}"/></linearGradient>
      <linearGradient id="cupsh"><stop offset=".1" stop-color="#3a1f0c" stop-opacity=".22"/><stop offset=".3" stop-color="#fff4d8" stop-opacity=".2"/><stop offset=".55" stop-color="#fff4d8" stop-opacity="0"/><stop offset=".92" stop-color="#3a1f0c" stop-opacity=".3"/></linearGradient>
      <clipPath id="${id}c"><path d="M${lx(20)} 20 L${lx(B)} ${B} Q${C} ${B + 22} ${rx(B)} ${B} L${rx(20)} 20Z"/></clipPath>
      <g id="${id}i" stroke="#6b95a0" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M0 -23 20 -14 20 11 0 22 -20 11 -20 -14Z" fill="#cfe7ec"/><path d="M-20 -14 0 -23 20 -14 0 -4Z" fill="#e9f6f8" stroke="none"/><path d="M0 -4 20 -14 20 11 0 22Z" fill="#b5d8e0" stroke="none"/><path d="M0 -23 20 -14 20 11 0 22 -20 11 -20 -14Z" fill="none"/><path d="M-19 -13 0 -4 19 -13M0 -4V20" fill="none" stroke-width="1.6"/><path d="M-14 -5V5" stroke="#fff" stroke-width="3.4"/></g></defs>`;
    if (S.hot && k > 0.4) g += '<g fill="none" stroke="#d9b48a" stroke-width="5" stroke-linecap="round" opacity=".9"><path d="M96 8c-9-9 8-15 0-26"/><path d="M127 4c-10-11 9-18 0-31"/><path d="M158 8c-9-9 8-15 0-26"/></g>';
    g += `<path d="M37 47 L60 226 Q${C} 254 195 226 L218 47Z" fill="#c3d8d2" opacity=".6"/><path d="M${lx(47)} 47 L${lx(B)} ${B} Q${C} ${B + 22} ${rx(B)} ${B} L${rx(47)} 47Z" fill="#f1f3e6" opacity=".55"/><ellipse cx="${C}" cy="47" rx="82" ry="29" fill="#e8efe2" opacity=".6"/><g clip-path="url(#${id}c)">`;
    if (fill) g += `<path d="M20 ${y0} H236 V256 H20Z" fill="url(#${id}g)"/>`;
    if (honey > 0.05) { const h = 6 + honey * 7; g += `<path d="M20 ${B - h + 6} Q${C} ${B - h + 20} 236 ${B - h + 6} V256 H20Z" fill="#e59a1f" opacity=".88"/>`; }
    [[88, 194, 6], [128, 200, -10], [166, 193, 12], [106, 166, -14], [148, 168, 8], [86, 140, 10], [128, 136, -6], [168, 141, 14], [108, 112, 8]].slice(0, cubes).forEach(([x, y, r], i) => {
      g += cube(x, (fill ? Math.max(y0 + 20, y - 26 - (9 - cubes) * 5) : y) - (i >= had ? (1 - k) * 170 : 0), 47, r, fill ? 0.5 : 1);
    });
    if (fill) g += `<path d="M20 ${y0} H236 V256 H20Z" fill="url(#cupsh)"/>`;
    if (o.stream) g += `<ellipse cx="127" cy="${y0 + 4}" rx="20" ry="6" fill="${o.stream}" opacity=".8"/>`;
    g += '</g>';
    if (fill) {
      g += `<ellipse cx="${C}" cy="${y0}" rx="${w0}" ry="${ry(y0)}" fill="${mix(top, '#ffffff', 0.1)}" stroke="${mix(top, '#3a2a1a', 0.35)}" stroke-width="2.2"/>`;
      if (cubes) {
        [[92, -4, 8], [130, 6, -8], [165, -3, 12]].slice(0, ice).forEach(([x, d, r]) => { g += cube(x, y0 + d, 42, r, 0.95); });
        g += `<path d="M${lx(y0)} ${y0} A${w0} ${ry(y0)} 0 0 0 ${rx(y0)} ${y0} L${rx(y0 + 26)} ${y0 + 26} H${lx(y0 + 26)}Z" fill="${top}" opacity=".45"/>`;
      }
      if (log.includes('top:꿀')) { const d = `M78 ${y0 + 2} q12 -20 22 -2 t22 0 t22 0 t22 0 t14 -4`; g += `<path d="${d}" fill="none" stroke="#c97e12" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f0ad38" stroke-width="4.5" stroke-linecap="round"/>`; }
      if (log.includes('top:가루')) for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46); g += `<circle cx="${(C + Math.cos(a) * r * 60).toFixed(1)}" cy="${(y0 + Math.sin(a) * r * 17).toFixed(1)}" r="${2 + i % 3 * 0.7}" fill="${i % 3 ? '#c99a63' : '#a87440'}"/>`; }
      if (log.includes('top:땅콩')) [[92, 4], [118, -9], [140, 8], [164, -4], [112, 12], [150, -12]].forEach(([x, d], i) => { g += `<ellipse cx="${x}" cy="${y0 + d}" rx="8.5" ry="5.5" transform="rotate(${i * 47} ${x} ${y0 + d})" fill="#e6b877" stroke="#8a5a2c" stroke-width="2"/>`; });
    }
    const str = 'C124 90 150 70 186 34 C200 24 214 34 220 60';
    if (S.tea) { const y = Math.max(y0 + 34, 120) - (F.tea ? 0 : (1 - k) * 130); g += `<g opacity=".8"><path d="M104 ${y} h42 l4 8 v40 h-50 v-40z" fill="${mix('#b9d39f', '#dfe5c6', shN(log, 'milk', 'hotmilk') ? 1 : 0)}" stroke="#4c6b45" stroke-width="3" stroke-linejoin="round"/><path d="M106 ${y + 24} h38 v18 h-38z" fill="#4f7d3f"/></g><path d="M125 ${y} ${str}" fill="none" stroke="#f7f1df" stroke-width="5"/><path d="M125 ${y} ${str}" fill="none" stroke="#6d7f74" stroke-width="2"/>`; }
    g += `<path d="M58 78 L74 206" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/><path d="M37 47 L60 226 Q${C} 254 195 226 L218 47" fill="none" stroke="${CUP_INK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="${C}" cy="47" rx="90.5" ry="36" fill="none" stroke="${CUP_INK}" stroke-width="3"/><ellipse cx="${C}" cy="47" rx="85" ry="31.5" fill="none" stroke="#f2f6ea" stroke-width="7" opacity=".8"/><ellipse cx="${C}" cy="47" rx="80.5" ry="28" fill="none" stroke="${CUP_INK}" stroke-width="1.6"/>`;
    if (S.tea) g += `<path d="M206 58 h28 v36 h-28z" fill="#7fae66" stroke="${CUP_INK}" stroke-width="4" stroke-linejoin="round"/><path d="M220 66c8 6 6 16 0 20c-7-5-7-14 0-20z" fill="#eaf3dc"/>`;
    if (o.stream) { const y = Math.min(-10, o.y || -34); g += `<path d="M121 ${y} h13 l-1 ${y0 - y + 4} h-11z" fill="${o.stream}" stroke="${CUP_INK}" stroke-opacity=".25" stroke-width="2"/>`; }
    return `<svg class="cf-cup" viewBox="0 -34 256 290" aria-hidden="true">${g}</svg>`;
  }
};
/* 재료: k 넣는 이름, n 보이는 이름, a 화면 읽기 이름, im 그림, t 뜨거움·차가움 표시, s 붓는 색 */
const CF_ROWS = [
  ['컵', 5, [1, 2, 3].map(z => ({ k: `cup:${z}`, im: 'i-cupice', n: ['작은 컵', '보통 컵', '큰 컵'][z - 1], z }))],
  ['붓기', 1, [{ k: 'ice', im: 'i-ice', n: '얼음', day: 2 }, { k: 'hotwater', im: 'f-water', n: '물', a: '뜨거운 물', t: 'hot', s: '#cfe8ee' }, { k: 'water', im: 'f-water', n: '물', a: '찬물', t: 'cold', s: '#cfe8ee', day: 2 }, { k: 'hotmilk', im: 'f-milk', n: '우유', a: '뜨거운 우유', t: 'hot', s: '#fbf7ea', day: 3 }, { k: 'milk', im: 'f-milk', n: '우유', a: '찬 우유', t: 'cold', s: '#fbf7ea', day: 3 }]],
  ['넣기', 1, [{ k: 'shot', im: 'i-shot', n: '커피', s: '#3a2016' }, { k: 'tea', im: 'i-tea', n: '녹차', a: '녹차 티백' }, { k: 'choco', im: 'i-choco', n: '초코', a: '초코 가루', s: '#7a4630', day: 4 }, { k: 'honey', im: 'i-honey', n: '꿀', s: '#e59a1f', day: 7 }]],
  ['위에', 8, [{ k: 'top:꿀', im: 'i-honey', n: '꿀', a: '위에 꿀' }, { k: 'top:땅콩', im: 'i-peanut', n: '땅콩', a: '위에 땅콩' }, { k: 'top:가루', im: 'i-powder', n: '가루', a: '위에 가루' }]],
  ['함께', 9, [['빵', 'f-bread'], ['케이크', 'o-cake'], ['과자', 'f-chips'], ['사탕', 'f-candy'], ['물', 'f-water']].map(([n, im]) => ({ k: `side:${n}`, im, n, a: `함께 ${n}` }))]
];
/* 손님과 만드는 자리를 한 그림에 놓는 가게. 배경 그림 아래쪽의 계산대(그림 높이의 85%부터)가 손님 앞을 가립니다. */
const CF_ONE = ['cafe', 'bunsik', 'fruit'];
const cfRows = shop => (shop === 'cafe' ? CF_ROWS : ST_ROWS[shop]);
const cfItem = (shop, k) => cfRows(shop).flatMap(r => r[2]).find(x => x.k === k);
const Cafe = {
  raf: 0,
  pic(x) { return (x.sv ? `<span class="cf-mi">${x.sv()}</span>` : x.ic ? `<span class="cf-mi cf-ic">${ic(x.ic)}</span>` : playPic(x.im, `cf-mi${x.z ? ' z' + x.z : ''}`, 'package')) + (x.t ? `<i class="cf-t ${x.t}">${mark1(x.t)}</i>` : ''); },
  /* 만드는 차례를 작은 그림으로 */
  rec(ks, shop) { return `<div class="cf-rec">${ks.map(k => { const x = cfItem(shop, k); return `<span class="cf-ri">${Cafe.pic(x)}<small class="one">${x.a || x.n}</small></span>`; }).join(ic('chevron-right'))}</div>`; },
  html(o, back, shop) {
    const one = CF_ONE.includes(shop), st = one ? `style="background-image:url('${playBg(SH_SHOPS[shop].img)}')"` : '';
    return `<div class="sh cf cf-${shop}${one ? ' cf-one' : ''}">
      <div class="sh-top">${one ? `<i class="cf-bg" ${st}></i><i class="cf-fg"><b ${st}></b></i>` : ''}<div class="sh-cust"><div class="pv"></div><p class="sh-bub" id="shBub" hidden></p><p class="sh-bub sh-mean" id="shMean" hidden></p></div>
        <div class="sh-tray cf-tray card" role="img" id="cfTray"><div class="cf-wrap" id="cfCup"></div><div id="cfPour"></div><div class="cf-side" id="cfSide"></div></div>${back ? `<button class="btn sm cf-prevb" type="button" id="shPrev">${ic('history')}<span class="one">앞 손님</span></button>` : ''}</div>
      <div class="cf-say"><button class="btn sm" type="button" id="shAll" aria-label="처음부터 다시 보기">${ic('rotate-ccw')}</button><div class="sh-lines" id="shLines" role="group" aria-label="그 부분만 다시 보기"></div><button class="btn sm" type="button" id="shHint" aria-label="뜻 보기">${ic('circle-help')}</button><button class="btn sm sh-slow" type="button" id="shSlow" aria-label="천천히 보기">${ic('turtle')}</button></div>
      <div class="cf-make"><div class="seg sh-its" id="shIts"${o.items.length < 2 ? ' hidden' : ''}></div><div class="cf-shelf" id="cfShelf"></div></div>
    </div>`;
  },
  /* 얼음 양을 고르기 전 날에는 한 번에 보통만큼 넣으므로 그림에도 그만큼 보입니다. */
  vis: log => (Sh.G.day < SH_AMT_DAY && log.includes('ice') ? log.concat('ice') : log),
  /* 지금 만들고 있는 음료 */
  cur() { const G = Sh.G; return G.mk[G.it]; },
  made(i, pack) { const G = Sh.G, m = G.mk[i]; return shRead(G.shop, m.log, G.day, { size: m.size, pack: pack || G.pack }); },
  sync() { const G = Sh.G; G.made = G.mk.map((_, i) => Cafe.made(i)); },
  open(G) {
    G.mk = G.o.items.map(() => ({ log: [], size: 2 })); G.pack = 'no'; Cafe.sync();
    $('#shAll', G.b).onclick = Sh.tell;
    $('#cfShelf', G.b).onclick = e => { const x = e.target.closest('button'); if (x && !G.done) Cafe.tap(x.dataset.k); };
  },
  tap(k) {
    const G = Sh.G, m = Cafe.cur(), from = m.log;
    if (k === 'halves') { Cafe.halves(m); return; }
    if (k === 'undo') { if (!from.length) return; m.log = from.slice(0, -1); m.half = 0; }
    else if (k === 'clear') { m.log = []; m.half = 0; }
    else if (k.startsWith('cup:')) m.size = +k.slice(4);
    else {
      /* 절반씩을 누른 다음의 토핑 두 가지는 한쪽씩 얹습니다. */
      const key = m.half && k.startsWith('tp:') ? 'half:' + k.slice(3) : k, x = shPut(G.shop, from, key, G.day);
      if (x.why) { toast(x.why); return; }
      m.log = x.log;
      if (key !== k) m.half = m.half === 1 ? 2 : 0; else if (!k.startsWith('tp:')) m.half = 0;
      if (G.shop === 'cafe' && !/^(top|side):/.test(k)) {
        Cafe.sync(); Cafe.shelf(); Cafe.side();
        if (k.startsWith('hot') && from.includes('ice') && !shN(from, 'water', 'hotwater', 'milk', 'hotmilk')) toast('뜨거워서 얼음이 녹았어요');
        Cafe.pour(from, m.log, cfItem('cafe', k));
        return;
      }
    }
    Cafe.sync(); Sh.paint();
  },
  halves(m) {
    const G = Sh.G, had = m.log.some(x => x.startsWith('half:'));
    if (m.half || had) { m.half = 0; if (had) m.log = m.log.filter(x => !x.startsWith('half:')); }
    else {
      const x = shPut(G.shop, m.log, 'half:', G.day);
      if (x.why && !/벌써/.test(x.why)) { toast(x.why); return; }
      m.half = 1; toast('절반에 얹을 토핑 두 가지를 차례로 누르세요');
    }
    Cafe.sync(); Sh.paint();
  },
  /* 붓는 모습. 새로 누르면 앞의 것은 바로 끝납니다. */
  pour(from, log, x) {
    cancelAnimationFrame(Cafe.raf);
    const G = Sh.G, cup = $('#cfCup', G.b), top = $('#cfPour', G.b);
    let still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { still = false; }
    if (still) { Cafe.cup(); return; }
    const ms = x.k === 'ice' ? 380 : x.k === 'tea' ? 600 : 750, t0 = performance.now(), r = cup.getBoundingClientRect(), tr = $('#cfTray', G.b).getBoundingClientRect();
    const y = (tr.top + 30 - r.top) / (r.width / 256) - 34;
    top.innerHTML = x.k === 'ice' || x.k === 'tea' ? '' : `<span class="cf-pour${x.k === 'choco' ? ' low' : ''}">${playPic(x.im, 'cf-mi', 'package')}</span>`;
    let last = 0;
    const step = t => {
      if (Sh.G !== G || !cup.isConnected) return;
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      if (k >= 1) { Cafe.cup(); return; }
      if (t - last > 30) { last = t; cup.innerHTML = Cup.draw(Cafe.vis(log), { from: Cafe.vis(from), k, y, stream: x.s && k < 0.92 ? x.s : '' }); }
      Cafe.raf = requestAnimationFrame(step);
    };
    Cafe.raf = requestAnimationFrame(step);
  },
  cup() {
    cancelAnimationFrame(Cafe.raf);
    const G = Sh.G, m = Cafe.cur(), c = $('#cfCup', G.b);
    if (G.shop !== 'cafe') {
      /* 다른 그릇으로 넘겨 볼 때는 떨어지는 모습 없이 바로 보입니다. */
      const size = +(shHas(m.log, 'size:') || 'size:2').slice(5), fall = Cafe.shown === m; Cafe.shown = m;
      c.className = `cf-wrap st-wrap c${size}`; Stall.put(c, G.shop, m.log, G.day, fall);
      return;
    }
    $('#cfPour', G.b).innerHTML = ''; c.className = `cf-wrap c${m.size}`; c.innerHTML = Cup.draw(Cafe.vis(m.log));
  },
  side() {
    const G = Sh.G, m = Cafe.cur(), xs = m.log.filter(k => k.startsWith('side:')).sort(), name = k => { const x = cfItem(G.shop, k.replace('half:', 'tp:')); return (k.startsWith('half:') ? '절반 ' : '') + (x.a || x.n); };
    $('#cfSide', G.b).innerHTML = xs.map(k => playPic(cfItem(G.shop, k).im, 'cf-si', 'package')).join('');
    $('#cfTray', G.b).setAttribute('aria-label', `만드는 ${SH_SHOPS[G.shop].item}. ${m.log.length ? m.log.map(name).join(', ') : '아직 비었어요'}`);
  },
  badge(k, n) {
    const G = Sh.G, day = G.day, log = Cafe.cur().log;
    if (G.shop !== 'cafe') {
      if (k.startsWith('tp:') && log.includes('half:' + k.slice(3))) return '절반';
      if (!n) return '';
      if (/^(base|size|bake|cut|pack):/.test(k)) return ic('check');
      const p = shPartOf(G.shop, k); return k === 'spicy' ? SH_AMT[n] : p.amt ? (shAmtOn(G.shop, day) ? SH_AMT[n] : ic('check')) : String(n);
    }
    if (!n) return '';
    if (k === 'ice') return day < SH_AMT_DAY ? ic('check') : SH_AMT[n];
    if (/milk$/.test(k)) return shN(log, 'water', 'hotwater') ? SH_AMT[shN(log, 'milk', 'hotmilk')] : ic('check');
    return /^(water|hotwater|tea|choco|top:.*)$/.test(k) || k === 'shot' && day < SH_SHOT_DAY ? ic('check') : String(n);
  },
  shelf() {
    const G = Sh.G, m = Cafe.cur(), rows = cfRows(G.shop).filter(r => r[1] <= G.day).map(([t, , xs]) => [t, xs.filter(x => (x.day || 1) <= G.day)]).filter(r => r[1].length);
    /* 한 줄에 다섯 개까지. 하나 빼기와 비우기는 오른쪽 두 칸이 비는 첫 줄에 둡니다. */
    const gap = r => { const n = r[1].length % 5; return n > 0 && n <= 3; }, at = rows.findIndex(gap), lines = rows.reduce((a, r) => a + Math.ceil(r[1].length / 5), 0) + (at < 0 ? 1 : 0);
    const tool = `<button type="button" class="cf-b tl" data-k="undo" style="grid-column:5"${m.log.length ? '' : ' disabled'}>${ic('undo-2')}<span class="one">하나 빼기</span></button><button type="button" class="cf-b tl" data-k="clear" style="grid-column:6"${m.log.length ? '' : ' disabled'}>${ic('trash-2')}<span class="one">비우기</span></button>`;
    const box = $('#cfShelf', G.b); box.className = `cf-shelf r${lines}`;
    box.innerHTML = rows.map(([t, xs], i) => `<div class="cf-row" role="group" aria-label="${t}"><em class="one"${xs.length > 5 ? ' style="grid-row:span 2"' : ''}>${t}</em>${xs.map(x => {
      const cup = x.k.startsWith('cup:'), n = cup ? 0 : shN(m.log, x.k), on = cup ? m.size === x.z : x.k === 'halves' ? !!m.half || m.log.some(k => k.startsWith('half:')) : n > 0 || m.log.includes('half:' + x.k.slice(3)), bd = Cafe.badge(x.k, n);
      return `<button type="button" class="cf-b${on ? ' on' : ''}${x.k === 'halves' && m.half ? ' wait' : ''}" data-k="${x.k}" aria-label="${x.a || x.n}${n ? `, ${n}번 넣음` : ''}"${cup || x.k === 'halves' ? ` aria-pressed="${on}"` : ''}>${Cafe.pic(x)}<span class="one">${x.n}</span>${bd ? `<b class="cf-n">${bd}</b>` : ''}</button>`;
    }).join('')}${i === at ? tool : ''}</div>`).join('') + (at < 0 ? `<div class="cf-row">${tool}</div>` : '');
  },
  paint() { Cafe.shelf(); Cafe.cup(); Cafe.side(); },
  foot(o = {}) {
    const G = Sh.G, bad = !!o.state, go = p => () => { G.pack = p; Cafe.sync(); Sh.give(); };
    const pack = !SH_SHOPS[G.shop].packIn && G.day >= SH_SHOPS[G.shop].parts.find(p => p.k === 'pack').day, give = pack ? [{ label: '여기서 주기', cls: 'pri', on: go('no') }, { label: '포장해 주기', cls: 'pri', on: go('yes') }] : [{ label: bad ? '고쳐서 내주기' : '내주기', cls: 'pri', on: go('no') }];
    Play.foot({ state: o.state, msg: o.msg || '', btns: (bad ? [{ label: pack ? '정답' : '정답 보기', on: () => Sh.finish(false) }] : []).concat(give) });
  },
  lack(i) { const G = Sh.G; return shLack(G.shop, G.mk[i].log, G.made[i], G.day); },
  /* 말하지 않았는데 다른 칸을 알기 쉬운 말로 */
  extra(k, s) {
    if (Sh.G.shop !== 'cafe') return `손님이 말하지 않았어요: ${shSay(Sh.G.shop, k, s[k])}`;
    return k === 'size' ? '컵은 말하지 않으면 보통이에요' : k === 'base' ? '커피, 녹차, 초코를 넣어 달라는 말은 없었어요' : k === 'shot' ? '커피를 넣어 달라는 말은 없었어요' : `손님이 말하지 않았어요: ${shSay(Sh.G.shop, k, s[k])}`;
  },
  /* 앞 손님이 받은 것 그림 */
  still(shop, st, day) { const L = shWant(shop, st, day); return shop === 'cafe' ? Cup.draw(L) : Stall.svg(shop, Stall[shop](L, day)); },
  answer(G) { G.mk = G.o.items.map(x => ({ log: shWant(G.shop, x.st, G.day), size: +x.st.size })); G.pack = G.o.items[0].st.pack; }
};
