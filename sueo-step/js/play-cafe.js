'use strict';
/* 카페: 재료를 누르면 컵에 그대로 들어가는 화면입니다. 주문과 채점 규칙은 play-shop.js 에 있습니다.
   컵은 넣은 차례(log)만 보고 그립니다. 재료 그림은 img 폴더의 그림이고, 컵과 얼음, 티백은 여기에서 선으로 그립니다. */
const CUP_INK = '#12302f';
const CUP_TEA = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 22h24l5 7v28H15V29z" fill="#eef0da" stroke="${CUP_INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M19 38h26v15H19z" fill="#5f9a55"/><path d="M32 22C30 12 40 14 46 9" fill="none" stroke="${CUP_INK}" stroke-width="2"/><path d="M44 3h14v14H44z" fill="#7fae66" stroke="${CUP_INK}" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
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
      <clipPath id="${id}c"><path d="M${lx(20)} 20 L${lx(B)} ${B} Q${C} ${B + 22} ${rx(B)} ${B} L${rx(20)} 20Z"/></clipPath>
      <g id="${id}i" stroke="#6b95a0" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M0 -23 20 -14 20 11 0 22 -20 11 -20 -14Z" fill="#cfe7ec"/><path d="M-20 -14 0 -23 20 -14 0 -4Z" fill="#e9f6f8" stroke="none"/><path d="M0 -4 20 -14 20 11 0 22Z" fill="#b5d8e0" stroke="none"/><path d="M0 -23 20 -14 20 11 0 22 -20 11 -20 -14Z" fill="none"/><path d="M-19 -13 0 -4 19 -13M0 -4V20" fill="none" stroke-width="1.6"/><path d="M-14 -5V5" stroke="#fff" stroke-width="3.4"/></g></defs>`;
    if (S.hot && k > 0.4) g += '<g fill="none" stroke="#d9b48a" stroke-width="5" stroke-linecap="round" opacity=".9"><path d="M96 8c-9-9 8-15 0-26"/><path d="M127 4c-10-11 9-18 0-31"/><path d="M158 8c-9-9 8-15 0-26"/></g>';
    g += `<path d="M37 47 L60 226 Q${C} 254 195 226 L218 47Z" fill="#cfe3dd"/><path d="M${lx(47)} 47 L${lx(B)} ${B} Q${C} ${B + 22} ${rx(B)} ${B} L${rx(47)} 47Z" fill="#eef6f3"/><ellipse cx="${C}" cy="47" rx="82" ry="29" fill="#e3f0ec"/><g clip-path="url(#${id}c)">`;
    if (fill) g += `<path d="M20 ${y0} H236 V256 H20Z" fill="url(#${id}g)"/>`;
    if (honey > 0.05) { const h = 6 + honey * 7; g += `<path d="M20 ${B - h + 6} Q${C} ${B - h + 20} 236 ${B - h + 6} V256 H20Z" fill="#e59a1f" opacity=".88"/>`; }
    [[88, 194, 6], [128, 200, -10], [166, 193, 12], [106, 166, -14], [148, 168, 8], [86, 140, 10], [128, 136, -6], [168, 141, 14], [108, 112, 8]].slice(0, cubes).forEach(([x, y, r], i) => {
      g += cube(x, (fill ? Math.max(y0 + 20, y - 26 - (9 - cubes) * 5) : y) - (i >= had ? (1 - k) * 170 : 0), 47, r, fill ? 0.5 : 1);
    });
    if (fill) g += `<path d="M166 ${y0 + 8} H236 V256 H158Z" fill="#000" opacity=".06"/>`;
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
    g += `<path d="M58 78 L74 206" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/><path d="M37 47 L60 226 Q${C} 254 195 226 L218 47" fill="none" stroke="${CUP_INK}" stroke-width="5.5" stroke-linejoin="round"/><ellipse cx="${C}" cy="47" rx="90.5" ry="36" fill="none" stroke="${CUP_INK}" stroke-width="5.5"/><ellipse cx="${C}" cy="47" rx="85" ry="31.5" fill="none" stroke="#dcebe6" stroke-width="5"/><ellipse cx="${C}" cy="47" rx="80.5" ry="28" fill="none" stroke="${CUP_INK}" stroke-width="2.5"/>`;
    if (S.tea) g += `<path d="M206 58 h28 v36 h-28z" fill="#7fae66" stroke="${CUP_INK}" stroke-width="4" stroke-linejoin="round"/><path d="M220 66c8 6 6 16 0 20c-7-5-7-14 0-20z" fill="#eaf3dc"/>`;
    if (o.stream) { const y = Math.min(-10, o.y || -34); g += `<path d="M121 ${y} h13 l-1 ${y0 - y + 4} h-11z" fill="${o.stream}" stroke="${CUP_INK}" stroke-opacity=".25" stroke-width="2"/>`; }
    return `<svg class="cf-cup" viewBox="0 -34 256 290" aria-hidden="true">${g}</svg>`;
  }
};
/* 재료: k 넣는 이름, n 보이는 이름, a 화면 읽기 이름, im 그림, t 뜨거움·차가움 표시, s 붓는 색 */
const CF_ROWS = [
  ['컵', 5, [1, 2, 3].map(z => ({ k: `cup:${z}`, im: 'i-cupice', n: ['작은 컵', '보통 컵', '큰 컵'][z - 1], z }))],
  ['붓기', 1, [{ k: 'ice', im: 'i-ice', n: '얼음', day: 2 }, { k: 'hotwater', im: 'f-water', n: '물', a: '뜨거운 물', t: 'hot', s: '#cfe8ee' }, { k: 'water', im: 'f-water', n: '물', a: '찬물', t: 'cold', s: '#cfe8ee', day: 2 }, { k: 'hotmilk', im: 'f-milk', n: '우유', a: '뜨거운 우유', t: 'hot', s: '#fbf7ea', day: 3 }, { k: 'milk', im: 'f-milk', n: '우유', a: '찬 우유', t: 'cold', s: '#fbf7ea', day: 3 }]],
  ['넣기', 1, [{ k: 'shot', im: 'i-shot', n: '커피', s: '#3a2016' }, { k: 'tea', n: '녹차', a: '녹차 티백' }, { k: 'choco', im: 'i-choco', n: '초코', a: '초코 가루', s: '#7a4630', day: 4 }, { k: 'honey', im: 'i-honey', n: '꿀', s: '#e59a1f', day: 7 }]],
  ['위에', 8, [{ k: 'top:꿀', im: 'i-honey', n: '꿀', a: '위에 꿀' }, { k: 'top:땅콩', im: 'i-peanut', n: '땅콩', a: '위에 땅콩' }, { k: 'top:가루', im: 'i-powder', n: '가루', a: '위에 가루' }]],
  ['함께', 9, [['빵', 'f-bread'], ['케이크', 'o-cake'], ['과자', 'f-chips'], ['사탕', 'f-candy'], ['물', 'f-water']].map(([n, im]) => ({ k: `side:${n}`, im, n, a: `함께 ${n}` }))]
];
const CF_ITEM = Object.fromEntries(CF_ROWS.flatMap(r => r[2]).map(x => [x.k, x]));
const Cafe = {
  raf: 0,
  pic(x) { return (x.k === 'tea' ? `<span class="cf-mi">${CUP_TEA}</span>` : playPic(x.im, `cf-mi${x.z ? ' z' + x.z : ''}`, 'package')) + (x.t ? `<i class="cf-t ${x.t}">${mark1(x.t)}</i>` : ''); },
  /* 만드는 차례를 작은 그림으로 */
  rec(ks) { return `<div class="cf-rec">${ks.map(k => { const x = CF_ITEM[k]; return `<span class="cf-ri">${Cafe.pic(x)}<small class="one">${x.a || x.n}</small></span>`; }).join(ic('chevron-right'))}</div>`; },
  html(o, back) {
    return `<div class="sh cf">
      <div class="sh-top"><div class="sh-cust"><div class="pv"></div><p class="sh-bub" id="shBub" hidden></p><p class="sh-bub sh-mean" id="shMean" hidden></p></div>
        <div class="sh-tray cf-tray card" role="img" id="cfTray"><div class="cf-wrap" id="cfCup"></div><div id="cfPour"></div><div class="cf-side" id="cfSide"></div></div>${back ? `<button class="btn sm cf-prevb" type="button" id="shPrev">${ic('history')}<span class="one">앞 손님</span></button>` : ''}</div>
      <div class="cf-say"><button class="btn sm" type="button" id="shAll" aria-label="처음부터 다시 보기">${ic('rotate-ccw')}</button><div class="sh-lines" id="shLines" role="group" aria-label="그 부분만 다시 보기"></div><button class="btn sm" type="button" id="shHint" aria-label="뜻 보기">${ic('circle-help')}</button><button class="btn sm sh-slow" type="button" id="shSlow" aria-label="천천히 보기">${ic('turtle')}</button></div>
      <div class="cf-make"><div class="seg sh-its" id="shIts"${o.items.length < 2 ? ' hidden' : ''}></div><div class="cf-shelf" id="cfShelf"></div></div>
    </div>`;
  },
  /* 얼음 양을 고르기 전 날에는 한 번에 보통만큼 넣으므로 그림에도 그만큼 보입니다. */
  vis: log => (Sh.G.day < SH_AMT_DAY && log.includes('ice') ? log.concat('ice') : log),
  /* 지금 만들고 있는 음료 */
  cur() { const G = Sh.G; return G.mk[G.it]; },
  made(i, pack) { const G = Sh.G, m = G.mk[i]; return shBrew(G.shop, m.log, m.size, pack || G.pack, G.day); },
  sync() { const G = Sh.G; G.made = G.mk.map((_, i) => Cafe.made(i)); },
  open(G) {
    G.mk = G.o.items.map(() => ({ log: [], size: 2 })); G.pack = 'no'; Cafe.sync();
    $('#shAll', G.b).onclick = Sh.tell;
    $('#cfShelf', G.b).onclick = e => { const x = e.target.closest('button'); if (x && !G.done) Cafe.tap(x.dataset.k); };
  },
  tap(k) {
    const G = Sh.G, m = Cafe.cur();
    if (k === 'undo') { if (!m.log.length) return; m.log = m.log.slice(0, -1); }
    else if (k === 'clear') m.log = [];
    else if (k.startsWith('cup:')) m.size = +k.slice(4);
    else if (/^(top|side):/.test(k)) {
      const p = shPartOf(G.shop, k), max = p.keys.find(x => x.k === k).max, why = shCan(m.log, k, G.day);
      if (why) { toast(why); return; }
      m.log = shN(m.log, k) >= max ? m.log.filter(x => x !== k) : m.log.concat(k);
    } else {
      const why = shCan(m.log, k, G.day);
      if (why) { toast(why); return; }
      const from = m.log; m.log = from.concat(k); Cafe.sync(); Cafe.shelf(); Cafe.side();
      if (k.startsWith('hot') && from.includes('ice') && !shN(from, 'water', 'hotwater', 'milk', 'hotmilk')) toast('뜨거워서 얼음이 녹았어요');
      Cafe.pour(from, m.log, CF_ITEM[k]);
      return;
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
    $('#cfPour', G.b).innerHTML = ''; c.className = `cf-wrap c${m.size}`; c.innerHTML = Cup.draw(Cafe.vis(m.log));
  },
  side() {
    const G = Sh.G, m = Cafe.cur(), xs = m.log.filter(k => k.startsWith('side:')).sort();
    $('#cfSide', G.b).innerHTML = xs.map(k => playPic(CF_ITEM[k].im, 'cf-si', 'package')).join('');
    $('#cfTray', G.b).setAttribute('aria-label', `만드는 음료. ${m.log.length ? m.log.map(k => CF_ITEM[k].a || CF_ITEM[k].n).join(', ') : '아직 비었어요'}`);
  },
  badge(k, n) {
    const day = Sh.G.day;
    if (!n) return '';
    if (k === 'ice') return day < SH_AMT_DAY ? ic('check') : SH_AMT[n];
    if (/milk$/.test(k)) return shN(Cafe.cur().log, 'water', 'hotwater') ? SH_AMT[shN(Cafe.cur().log, 'milk', 'hotmilk')] : ic('check');
    return /^(water|hotwater|tea|choco|top:.*)$/.test(k) || k === 'shot' && day < SH_SHOT_DAY ? ic('check') : String(n);
  },
  shelf() {
    const G = Sh.G, m = Cafe.cur(), rows = CF_ROWS.filter(r => r[1] <= G.day).map(([t, , xs]) => [t, xs.filter(x => (x.day || 1) <= G.day)]);
    const at = rows.findIndex(r => r[1].length <= 3), tool = `<button type="button" class="cf-b tl" data-k="undo" style="grid-column:5"${m.log.length ? '' : ' disabled'}>${ic('undo-2')}<span class="one">하나 빼기</span></button><button type="button" class="cf-b tl" data-k="clear" style="grid-column:6"${m.log.length ? '' : ' disabled'}>${ic('trash-2')}<span class="one">비우기</span></button>`;
    const box = $('#cfShelf', G.b); box.className = `cf-shelf r${rows.length}`;
    box.innerHTML = rows.map(([t, xs], i) => `<div class="cf-row" role="group" aria-label="${t}"><em class="one">${t}</em>${xs.map(x => {
      const cup = x.k.startsWith('cup:'), n = cup ? 0 : shN(m.log, x.k), on = cup ? m.size === x.z : n > 0, bd = Cafe.badge(x.k, n);
      return `<button type="button" class="cf-b${on ? ' on' : ''}" data-k="${x.k}" aria-label="${x.a || x.n}${n ? `, ${n}번 넣음` : ''}"${cup ? ` aria-pressed="${on}"` : ''}>${Cafe.pic(x)}<span class="one">${x.n}</span>${bd ? `<b class="cf-n">${bd}</b>` : ''}</button>`;
    }).join('')}${i === at ? tool : ''}</div>`).join('');
  },
  paint() { Cafe.shelf(); Cafe.cup(); Cafe.side(); },
  foot(o = {}) {
    const G = Sh.G, bad = !!o.state, go = p => () => { G.pack = p; Cafe.sync(); Sh.give(); };
    const give = G.day >= 9 ? [{ label: '여기서 주기', cls: 'pri', on: go('no') }, { label: '포장해 주기', cls: 'pri', on: go('yes') }] : [{ label: bad ? '고쳐서 내주기' : '내주기', cls: 'pri', on: go('no') }];
    Play.foot({ state: o.state, msg: o.msg || '', btns: (bad ? [{ label: G.day >= 9 ? '정답' : '정답 보기', on: () => Sh.finish(false) }] : []).concat(give) });
  },
  /* 아직 음료가 아니면 무엇이 빠졌는지 */
  lack(i) {
    const m = Sh.G.mk[i], s = Sh.G.made[i];
    return !m.log.length ? '컵이 비었어요' : !s.temp ? '물이나 우유를 부어 주세요' : !s.base ? '커피나 녹차처럼 맛을 내는 것을 넣어 주세요' : '';
  },
  /* 말하지 않았는데 다른 칸을 알기 쉬운 말로 */
  extra(k, s) {
    return k === 'size' ? '컵은 말하지 않으면 보통이에요' : k === 'base' ? '커피, 녹차, 초코를 넣어 달라는 말은 없었어요' : k === 'shot' ? '커피를 넣어 달라는 말은 없었어요' : `손님이 말하지 않았어요: ${shSay(Sh.G.shop, k, s[k])}`;
  },
  answer(G) { G.mk = G.o.items.map(x => ({ log: shLog(G.shop, x.st, G.day), size: +x.st.size })); G.pack = G.o.items[0].st.pack; }
};
