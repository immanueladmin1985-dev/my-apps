'use strict';
/* 분식집, 과일 가게, 피자 가게: 넣은 재료를 그릇, 바구니, 도우 위에 그대로 그립니다. 누르는 화면은 play-cafe.js, 규칙은 play-shop.js 에 있습니다.
   그림을 바꾸려면 img/k-이름.webp 를 넣고 js/play.js 의 PLAY_IMGS 에 'k-이름'을 더하면 아래 선 그림 대신 그 그림이 나옵니다. 이름은 ST_ART 의 이름과 같고, [가로, 세로, 가운데 높이]가 놓이는 자리입니다. */
const ST_L = `stroke="${CUP_INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const stRep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const stAt = (n, r, k = 2.39996) => i => { const d = r * Math.sqrt((i + 0.5) / n), a = i * k; return [Math.cos(a) * d, Math.sin(a) * d]; };
/* 물결치는 면 */
const stNoodle = (c, d) => `<g fill="none" stroke-linecap="round">${[[d, 7.5], [c, 4.6]].map(([k, w]) => `<g stroke="${k}" stroke-width="${w}">${[[-62, -14], [-70, -2], [-66, 10], [-52, 21]].map(([x, y], i) => `<path d="M${x} ${y}q10 -11 20 0t20 0t20 0t20 0t20 0${i === 1 || i === 2 ? 't18 0' : ''}"/>`).join('')}<path d="M-34 -25q14 -9 26 0t26 -1t16 1"/></g>`).join('')}</g>`;
const stSoup = (c, d) => `<ellipse rx="93" ry="42" fill="${c}"/><ellipse cy="3" rx="82" ry="34" fill="${d}" opacity=".5"/>`;
const stBowl = (c, d) => `<path d="M-104 0C-102 58 -66 92 -40 96H40C66 92 102 58 104 0Z" fill="${c}" ${ST_L} stroke-width="4.5"/><path d="M-96 24C-86 60 -62 84 -40 92H-8C-46 78 -74 54 -84 22Z" fill="#fff" opacity=".35"/><path d="M-99 26Q0 74 99 26" fill="none" stroke="${d}" stroke-width="7"/><ellipse rx="104" ry="51" fill="${c}" ${ST_L} stroke-width="4.5"/><ellipse rx="94" ry="43" fill="#fffdf6" stroke="${CUP_INK}" stroke-width="2"/>`;
const ST_ART = {
  /* ----- 분식: 그릇과 바탕 음식 ----- */
  'bowl-ramen': [214, 152, 22, () => stBowl('#8fc7b5', '#d9694a') + stSoup('#e58b45', '#f0a75e') + stNoodle('#f6cf6d', '#b9812d')],
  'bowl-noodle': [214, 152, 22, () => stBowl('#f1e6cf', '#4f8f86') + stSoup('#ecd9a4', '#f6e8bf') + stNoodle('#fffaf0', '#c9b68c')],
  'bowl-bibimbap': [214, 152, 22, () => stBowl('#4b5656', '#2d3535') + `<ellipse rx="93" ry="42" fill="#fbf7ea"/>${stRep(26, i => { const [x, y] = stAt(26, 1)(i); return `<ellipse cx="${(x * 84).toFixed(1)}" cy="${(y * 36).toFixed(1)}" rx="4" ry="2.2" transform="rotate(${i * 50} ${(x * 84).toFixed(1)} ${(y * 36).toFixed(1)})" fill="#fff" stroke="#d8ccad" stroke-width="1.2"/>`; })}
    ${[['#6f9f4a', -58, -14], ['#e58a34', 54, -17], ['#8a5f3f', 58, 14], ['#e9d9a2', -56, 16]].map(([c, x, y]) => stRep(5, i => `<path d="M${x - 17 + i * 3} ${y - 7 + i * 4}q16 -7 32 ${i % 2 ? 2 : -2}" fill="none" stroke="${CUP_INK}" stroke-width="6.4" stroke-linecap="round"/><path d="M${x - 17 + i * 3} ${y - 7 + i * 4}q16 -7 32 ${i % 2 ? 2 : -2}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`)).join('')}`],
  'bowl-naengmyeon': [214, 152, 22, () => stBowl('#d3dcdf', '#9fb0b6') + stSoup('#dcd2bb', '#eee7d6') + stNoodle('#a58f7c', '#6d5a4c')],
  icecubes: [180, 70, 0, () => [[-66, 3], [64, -9], [40, 24]].map(([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${i * 25})"><rect x="-10" y="-9" width="20" height="18" rx="4" fill="#d8eef4" ${ST_L} stroke-width="1.8"/><path d="M-5 -4h6" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`).join('')],
  egg: [44, 34, 0, () => `<ellipse rx="21" ry="15.5" fill="#fffdf6" ${ST_L}/><ellipse cx="1" cy="1" rx="10.5" ry="8.5" fill="#f4a92c"/><path d="M-4 -2q3 -4 7 -3" fill="none" stroke="#ffd98a" stroke-width="2.4" stroke-linecap="round"/>`],
  leek: [18, 13, 0, () => `<ellipse rx="7.6" ry="5.2" fill="#a9d071" stroke="#3f6b2c" stroke-width="2"/><ellipse rx="3" ry="1.8" fill="#eef7d5" stroke="#6f9f4a" stroke-width="1"/>`],
  spice: [10, 8, 0, () => `<path d="M-4 -1l5 -3 3 4 -5 3z" fill="#c8281c"/>`],
  tteok: [40, 24, 0, () => `<path d="M-13 -7H11a5 7 0 0 1 0 14H-13z" fill="#fffaf0" ${ST_L} stroke-width="2.2"/><ellipse cx="-13" rx="5" ry="7" fill="#fff" ${ST_L} stroke-width="2.2"/><path d="M-4 -3H8" stroke="#e8dcc4" stroke-width="2" stroke-linecap="round"/>`],
  kimchi: [38, 28, 0, () => `<path d="M-16 5C-19 -5 -9 -12 -2 -9C4 -14 16 -9 16 0C19 8 8 12 1 9C-5 13 -13 12 -16 5Z" fill="#d9482b" ${ST_L} stroke-width="2.2"/><path d="M-11 3C-6 -4 0 -5 4 -1M-2 7C2 1 8 -2 12 1" fill="none" stroke="#f9e3c3" stroke-width="3" stroke-linecap="round"/>`],
  mushroom: [36, 34, 0, () => `<path d="M-5 0H5L7 13Q0 17 -7 13Z" fill="#f7ead2" ${ST_L} stroke-width="2.2"/><path d="M-15 2C-17 -10 -7 -15 0 -15S17 -10 15 2Q8 6 5 1Q0 -4 -5 1Q-8 6 -15 2Z" fill="#dcbb91" ${ST_L} stroke-width="2.2"/><path d="M-9 -5Q-6 -11 0 -11" fill="none" stroke="#f7ead2" stroke-width="2.4" stroke-linecap="round"/>`],
  meat: [38, 28, 0, () => `<path d="M-16 -2C-15 -11 -4 -12 4 -10S18 -5 15 4S1 12 -7 10S-17 6 -16 -2Z" fill="#96513a" ${ST_L} stroke-width="2.2"/><path d="M-9 -3L-2 -7M-6 4L5 -4M2 7L10 0" stroke="#5f2d20" stroke-width="2.4" stroke-linecap="round"/><path d="M-12 1q0 -4 3 -6" fill="none" stroke="#cf8b6c" stroke-width="2.2" stroke-linecap="round"/>`],
  /* ----- 피자 ----- */
  dough: [232, 232, 0, () => `<circle r="113" fill="#e9b368" ${ST_L} stroke-width="5"/><circle r="107" fill="none" stroke="#f6cf8e" stroke-width="6" stroke-dasharray="46 22" stroke-linecap="round"/><circle r="94" fill="#f0c98a"/>`],
  sauce: [190, 190, 0, () => `<path d="M93 2C95 30 80 60 58 74S10 96 -20 91S-80 60 -90 30S-90 -36 -68 -64S-14 -95 18 -92S91 -40 93 2Z" fill="#cf4a2c"/><path d="M60 -48C40 -72 0 -80 -30 -70M-72 -8C-74 26 -50 60 -14 70" fill="none" stroke="#e56a45" stroke-width="7" stroke-linecap="round"/>`],
  cheese: [180, 180, 0, () => `<path d="M82 -8C92 10 74 24 78 42S52 62 44 76S16 74 2 84S-28 72 -44 74S-60 48 -76 38S-74 10 -84 -4S-68 -32 -66 -48S-36 -60 -26 -76S4 -72 20 -82S46 -62 60 -56S72 -28 82 -8Z" fill="#fbdc83"/>${stRep(14, i => { const [x, y] = stAt(14, 66)(i); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${7 + i % 3 * 3}" ry="${5 + i % 2 * 3}" transform="rotate(${i * 40} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#fdeeb4"/>`; })}`],
  baked: [190, 190, 0, () => stRep(20, i => { const [x, y] = stAt(20, 82, 2.6)(i); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${5 + i % 4 * 2}" ry="${4 + i % 3 * 2}" transform="rotate(${i * 33} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#b8641f"/>`; }) + '<circle r="102" fill="none" stroke="#a85a1e" stroke-width="11" stroke-dasharray="30 26 12 40"/>'],
  onion: [36, 32, 0, () => `<ellipse rx="14" ry="11.5" fill="none" stroke="${CUP_INK}" stroke-width="8.4"/><ellipse rx="14" ry="11.5" fill="none" stroke="#e9d6ec" stroke-width="4.6"/><path d="M-11 -7Q-4 -13 5 -11" fill="none" stroke="#a96bb0" stroke-width="2" stroke-linecap="round"/>`],
  tomato: [38, 38, 0, () => `<circle r="16.5" fill="#df3f2f" ${ST_L} stroke-width="2.2"/><circle r="12.5" fill="#f5775c"/>${stRep(3, i => `<path d="M0 -3C5 -5 6 -11 0 -11S-5 -5 0 -3Z" transform="rotate(${i * 120})" fill="#fbd08a" stroke="#c22f22" stroke-width="1.4"/>`)}`],
  shrimp: [38, 36, 0, () => `<path d="M11 -9A13 12 0 1 0 9 10" fill="none" stroke="${CUP_INK}" stroke-width="13" stroke-linecap="round"/><path d="M11 -9A13 12 0 1 0 9 10" fill="none" stroke="#f59a7e" stroke-width="8.6" stroke-linecap="round"/><path d="M-1 -15L1 -8M-13 -9L-7 -5M-15 3L-8 2M-7 13L-4 7" stroke="#fde0d2" stroke-width="2.6" stroke-linecap="round"/><path d="M9 10L18 7L17 16Z" fill="#dd5e45" ${ST_L} stroke-width="2"/>`],
  corn: [34, 28, 0, () => [[-8, 3, -20], [7, -5, 25], [6, 8, 80]].map(([x, y, r]) => `<path d="M-6 -5Q0 -9 6 -5L3 6Q0 8 -3 6Z" transform="translate(${x} ${y}) rotate(${r})" fill="#fbc52f" ${ST_L} stroke-width="2"/>`).join('')],
  potato: [38, 30, 0, () => `<ellipse rx="16.5" ry="12" fill="#f8e29a" ${ST_L} stroke-width="2.2"/><ellipse rx="16.5" ry="12" fill="none" stroke="#c98f3c" stroke-width="1.6" transform="scale(.9)"/><path d="M-6 -2h1M4 3h1M3 -5h1" stroke="#c98f3c" stroke-width="3" stroke-linecap="round"/>`],
  chili: [26, 22, 0, () => `<ellipse rx="10" ry="8" fill="#d92d20" ${ST_L} stroke-width="2.2"/><ellipse rx="5.6" ry="4" fill="#fbe3b8"/><path d="M-2 0h.5M2 1h.5" stroke="#d9a441" stroke-width="2.4" stroke-linecap="round"/>`],
  /* ----- 과일 ----- */
  'basket-back': [230, 122, -32, () => `<path d="M-84 4C-84 -110 84 -110 84 4" fill="none" stroke="${CUP_INK}" stroke-width="15"/><path d="M-84 4C-84 -110 84 -110 84 4" fill="none" stroke="#c98d4e" stroke-width="9.5"/><ellipse rx="112" ry="26" fill="#9c6632" ${ST_L} stroke-width="4.5"/>`],
  'basket-front': [240, 116, 46, () => `<path d="M-112 0Q0 44 112 0L92 78Q0 106 -92 78Z" fill="#d79c5c" ${ST_L} stroke-width="4.5"/><g fill="none" stroke="#a46a34" stroke-width="3.4"><path d="M-105 26Q0 70 105 26M-99 50Q0 90 99 50"/><path d="M-76 13L-66 86M-38 22L-34 92M0 24V95M38 22L34 92M76 13L66 86"/></g><path d="M-112 0Q0 44 112 0" fill="none" stroke="${CUP_INK}" stroke-width="15" stroke-linecap="round"/><path d="M-112 0Q0 44 112 0" fill="none" stroke="#e8b877" stroke-width="9.5" stroke-linecap="round"/>`],
  'box-back': [222, 58, -3, () => `<path d="M-108 0L-88 -26H88L108 0L88 20H-88Z" fill="#b98850" ${ST_L} stroke-width="4.5"/>`],
  'box-front': [250, 98, 46, () => `<path d="M-108 0H108V92H-108Z" fill="#dcb077" ${ST_L} stroke-width="4.5"/><path d="M-108 0L-122 22H-14L0 0Z M108 0L122 22H14L0 0Z" fill="#e9c492" ${ST_L} stroke-width="3.6"/><path d="M-14 34H14V92H-14Z" fill="#c2504a" opacity=".9"/>`],
  wrap: [246, 300, -43, () => `<path d="M-92 96C-112 60 -122 20 -120 -14C-114 -80 -66 -150 -14 -166L-34 -190H34L14 -166C66 -150 114 -80 120 -14C122 20 112 60 92 96Q0 112 -92 96Z" fill="#dff1f4" fill-opacity=".34" stroke="#7fa9b3" stroke-width="3.6" stroke-linejoin="round"/><path d="M-82 -40C-74 -84 -52 -116 -30 -132" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/><g fill="#d9574a" ${ST_L} stroke-width="3"><path d="M0 -166C-16 -190 -44 -180 -40 -164S-14 -152 0 -166Z"/><path d="M0 -166C16 -190 44 -180 40 -164S14 -152 0 -166Z"/><circle cy="-166" r="8"/></g>`]
};
/* 그림 하나. x y 자리에 s 배로, 새 그림이 있으면 그 그림을 씁니다. */
function stArt(name, x, y, s = 1, rot = 0) {
  const a = ST_ART[name], im = PLAY_IMGS.includes('k-' + name) ? `<image href="img/k-${name}.webp" x="${-a[0] / 2}" y="${a[2] - a[1] / 2}" width="${a[0]}" height="${a[1]}"/>` : a[3]();
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${s})">${im}</g>`;
}
const ST_W = { 버섯: 'mushroom', 양파: 'onion', 고기: 'meat', 토마토: 'tomato', 새우: 'shrimp', 옥수수: 'corn', 감자: 'potato', 고추: 'chili', 떡: 'tteok', 김치: 'kimchi' };
const ST_DISH = { 라면: 'bowl-ramen', 국수: 'bowl-noodle', 비빔밥: 'bowl-bibimbap', 냉면: 'bowl-naengmyeon' };
/* 넣은 차례 → 겹쳐 그릴 조각들 [이름표, 그림]. 이름표가 새로 생긴 조각만 떨어지는 모습으로 나옵니다. */
const Stall = {
  pizza(log, day) {
    const st = shRead('pizza', log, day, {}), out = [], KS = SH_SHOPS.pizza.parts[1].keys.map(x => x.w), R = SH_AMT_N.pizza;
    if (!st.size) return [['board', '<circle r="104" fill="none" stroke="#a9763f" stroke-width="4" stroke-dasharray="14 12" opacity=".7"/>']];
    out.push(['dough', stArt('dough', 0, 0)], ['sauce', stArt('sauce', 0, 0)], ['cheese', stArt('cheese', 0, 0)]);
    if (st.bake > 0) out.push([`baked${st.bake}`, `<g opacity="${[0, 0.28, 0.62, 1][st.bake]}">${stArt('baked', 0, 0)}</g>`]);
    /* 토핑마다 다른 자리를 골라, 여러 토핑을 얹어도 같은 자리에 겹치지 않습니다. */
    const at = (j, i) => stAt(72, 82)(i * 8 + (j + 3 * i) % 8);
    KS.forEach((w, j) => {
      for (let i = 0; i < R[st['tp:' + w]]; i++) { const [x, y] = at(j, i); out.push([`${w}${i}`, stArt(ST_W[w], x, y, 0.92, i % 2 ? i * 13 % 40 : -(i * 17 % 40))]); }
    });
    log.filter(k => k.startsWith('half:')).forEach((k, n) => {
      const w = k.slice(5), side = n ? 1 : -1;
      [[34, -58], [62, -22], [30, -14], [64, 22], [36, 34], [22, 68]].forEach(([x, y], i) => out.push([`h${n}${w}${i}`, stArt(ST_W[w], side * x, y, 0.92, i * 23 % 40)]));
    });
    if (st.h1 || st.h2) out.push(['mid', '<path d="M0 -88V88" stroke="#8a3f22" stroke-width="2.4" stroke-dasharray="5 7" opacity=".6"/>']);
    if (+st.cut) out.push([`cut${st.cut}`, stRep(st.cut / 2, i => `<path d="M0 -112V112" transform="rotate(${i * 360 / st.cut})" stroke="#6b3a1c" stroke-width="6"/><path d="M0 -112V112" transform="rotate(${i * 360 / st.cut})" stroke="#f7e2bd" stroke-width="2.6"/>`)]);
    if (st.bake > 0) out.push(['steam', stSteam(-104)]);
    return out;
  },
  bunsik(log, day) {
    const st = shRead('bunsik', log, day, {}), out = [], R = SH_AMT_N.bunsik;
    if (!st.base) return [['tray', '<ellipse rx="96" ry="42" cy="6" fill="none" stroke="#a9763f" stroke-width="4" stroke-dasharray="14 12" opacity=".7"/>']];
    out.push([st.base, stArt(ST_DISH[st.base], 0, 0)]);
    const hot = +st.spicy;
    if (hot) out.push([`red${hot}`, `<ellipse rx="92" ry="41" fill="#c8281c" opacity="${0.1 + hot * 0.1}"/>`]);
    if (st.base === '냉면') out.push(['ice', stArt('icecubes', 0, 0)]);
    for (let i = 0; i < hot * 12; i++) { const [x, y] = stAt(36, 1, 2.39996)((i * 5) % 36); out.push([`s${i}`, stArt('spice', x * 84, y * 36, 1, i * 50)]); }
    /* 재료마다 그릇 안에 놓이는 자리: 뒤쪽부터 그립니다. */
    [['떡', -46, -22], ['버섯', 4, -28], ['고기', 50, -20], ['김치', 62, 8]].forEach(([w, x, y]) => {
      for (let i = 0; i < R[st['add:' + w]]; i++) { const [dx, dy] = [[0, 0], [16, 8], [-16, 7], [2, 15], [20, -7], [-18, -5]][i]; out.push([w + i, stArt(ST_W[w], x + dx, y + dy, 0.92, [0, 20, -18, 8, -26, 30][i])]); }
    });
    for (let i = 0; i < [0, 5, 10, 18][st.leek]; i++) { const [x, y] = stAt(18, 1, 2.39996)((i * 7) % 18); out.push([`파${i}`, stArt('leek', x * 62 - 8, y * 25 + 8, 1, i * 40)]); }
    [[-46, 16], [-6, 24], [-70, -2], [32, 20]].slice(0, st.egg).forEach(([x, y], i) => out.push([`계란${i}`, stArt('egg', x, y, 1, [-10, 6, -24, 14][i])]));
    if (st.base === '라면' || st.base === '국수') out.push(['steam', stSteam(-46, '#d9b48a')]);
    return out;
  },
  /* 과일은 아래 줄부터 쌓습니다. */
  fruit(log) {
    const box = log.includes('pack:box'), out = [['back' + (box ? 1 : 0), stArt(box ? 'box-back' : 'basket-back', 0, 0)]], fr = log.filter(x => x.startsWith('fr:')), img = Object.fromEntries(CF_FRUIT), up = [];
    const cap = [5, 6, 5, 4, 3, 2, 2, 2, 2, 2, 2], seen = {};
    let n = 0;
    cap.forEach((c, row) => {
      const m = Math.min(c, fr.length - n), y = 4 - row * 27, one = [];
      for (let i = 0; i < m; i++) { const w = fr[n++].slice(3), x = (i - (Math.max(m, c - 1) - 1) / 2) * (row > 3 ? 40 : 38), id = (seen[w] = (seen[w] || 0) + 1); one.push([`${w}${id}@${n}`, `<image href="img/${img[w]}.webp" x="${(x - 27).toFixed(1)}" y="${y - 40}" width="54" height="54"/>`]); }
      up.unshift(...one);
    });
    out.push(...up, ['front' + (box ? 1 : 0), stArt(box ? 'box-front' : 'basket-front', 0, 0)]);
    if (log.includes('pack:yes')) out.push(['wrap', stArt('wrap', 0, 0)]);
    return out;
  },
  /* 그 가게의 그림 칸 크기 */
  box: { pizza: '-120 -120 240 240', bunsik: '-112 -84 224 186', fruit: '-128 -196 256 300' },
  svg(shop, xs) { return `<svg class="st-pic" viewBox="${Stall.box[shop]}" aria-hidden="true">${xs.map(([, h]) => `<g>${h}</g>`).join('')}</svg>`; },
  /* 바뀐 조각만 갈아 끼웁니다. 새 조각은 조금씩 늦게 떨어집니다. */
  put(el, shop, log, day, fall) {
    let g = el.firstElementChild;
    if (!g || g.dataset.shop !== shop) { el.innerHTML = Stall.svg(shop, []); g = el.firstElementChild; g.dataset.shop = shop; }
    const xs = Stall[shop](log, day), old = new Map([...g.children].map(c => [c.dataset.id, c]));
    let k = 0, at = g.firstElementChild;
    xs.forEach(([id, h]) => {
      let c = old.get(id);
      if (c) { old.delete(id); if (c._h !== h) { c.innerHTML = h; c._h = h; } c.removeAttribute('class'); }
      else { c = document.createElementNS('http://www.w3.org/2000/svg', 'g'); c.dataset.id = id; c.innerHTML = h; c._h = h; if (fall) { c.setAttribute('class', /^(sauce|cheese|baked|red|steam|cut|mid|wrap)/.test(id) ? 'st-in' : 'st-fall'); c.style.animationDelay = `${id === 'cheese' ? 420 : id === 'sauce' ? 220 : Math.min(k++ * 45, 500)}ms`; } }
      if (c === at) at = at.nextElementSibling; else g.insertBefore(c, at);
    });
    old.forEach(c => c.remove());
  }
};
/* 조금, 보통, 많이의 조각 수 */
const SH_AMT_N = { pizza: [0, 3, 6, 9], bunsik: [0, 2, 4, 6] };
const CF_FRUIT = [['사과', 'f-apple'], ['딸기', 'f-strawberry'], ['포도', 'f-grape'], ['바나나', 'f-banana'], ['수박', 'f-watermelon'], ['토마토', 'f-tomato'], ['복숭아', 'f-peach']];
const stSteam = (y, c = '#fff') => `<g class="st-steam" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".85"><path d="M-30 ${y}c-9 -9 8 -15 0 -26"/><path d="M2 ${y - 4}c-10 -11 9 -18 0 -31"/><path d="M34 ${y}c-9 -9 8 -15 0 -26"/></g>`;
/* 작은 단추 그림: 굽기와 자르기, 절반 */
const stMini = (bake, cut, half) => `<svg viewBox="-120 -120 240 240" aria-hidden="true">${stArt('dough', 0, 0)}${stArt('sauce', 0, 0)}${stArt('cheese', 0, 0)}${bake ? `<g opacity="${[0, 0.28, 0.62, 1][bake]}">${stArt('baked', 0, 0)}</g>` : ''}${cut ? stRep(cut / 2, i => `<path d="M0 -112V112" transform="rotate(${i * 360 / cut})" stroke="${CUP_INK}" stroke-width="9"/>`) : ''}${half ? `<path d="M0 -112A112 112 0 0 0 0 112Z" fill="#fff" opacity=".75"/><path d="M0 -112V112" stroke="${CUP_INK}" stroke-width="8"/>` : ''}</svg>`;
const ST_ROWS = {
  bunsik: [
    ['음식', 1, [['라면', 'f-ramen'], ['국수', 'f-noodle'], ['비빔밥', 'f-bibimbap'], ['냉면', 'f-naengmyeon']].map(([n, im]) => ({ k: 'base:' + n, im, n }))],
    ['넣기', 1, [{ k: 'spicy', im: 'i-chili', n: '맵게', a: '고추, 맵게' }, { k: 'egg', im: 'f-egg', n: '계란', day: 2 }, { k: 'leek', im: 'i-leek', n: '파', day: 3 }]],
    ['더', 4, [['떡', 'f-tteok'], ['김치', 'f-kimchi'], ['버섯', 'i-mushroom'], ['고기', 'i-meat']].map(([n, im]) => ({ k: 'add:' + n, im, n }))],
    ['함께', 6, [['만두', 'f-mandu'], ['물', 'f-water'], ['우유', 'f-milk']].map(([n, im]) => ({ k: 'side:' + n, im, n, a: '함께 ' + n }))]
  ],
  fruit: [
    ['과일', 1, CF_FRUIT.map(([n, im], i) => ({ k: 'fr:' + n, im, n, day: i > 4 ? 2 : 1 }))],
    ['담기', 3, [{ k: 'pack:yes', im: 'k-pack-yes', n: '포장' }, { k: 'pack:box', im: 'k-pack-box', n: '상자' }]]
  ],
  pizza: [
    ['크기', 1, [1, 2, 3].map(z => ({ k: `size:${z}`, im: 'i-pizza', n: ['작은 것', '보통', '큰 것'][z - 1], a: ['작은 피자', '보통 피자', '큰 피자'][z - 1], z }))],
    ['토핑', 1, [['버섯', 'i-mushroom'], ['양파', 'i-onion'], ['고기', 'i-meat'], ['토마토', 'f-tomato'], ['새우', 'i-shrimp'], ['옥수수', 'i-corn'], ['감자', 'i-potato'], ['고추', 'i-chili']].map(([n, im], i) => ({ k: 'tp:' + n, im, n, day: i > 3 ? 3 : 1 })).concat({ k: 'halves', sv: () => stMini(0, 0, 1), n: '절반씩', day: 5 })],
    ['굽기', 6, [1, 2, 3].map(z => ({ k: `bake:${z}`, sv: () => stMini(z, 0), n: ['조금', '보통', '많이'][z - 1], a: ['조금 굽기', '보통 굽기', '많이 굽기'][z - 1] }))],
    ['조각', 2, [4, 6, 8].map(z => ({ k: `cut:${z}`, sv: () => stMini(0, z), n: `${z}조각`, a: `${SH_NUM[z]} 조각` }))]
  ]
};
