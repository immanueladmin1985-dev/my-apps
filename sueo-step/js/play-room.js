'use strict';
/* 수어 방 탈출의 방 그림. 그림 파일 없이 선 그림을 코드로 그립니다(viewBox 360 x 344).
   문제 규칙(js/play-escape-logic.js)과 나눠 두었습니다. 규칙은 물건 이름만 알고, 물건의 자리와 모습은 모두 여기에 있습니다.
   나중에 그림 파일로 바꿀 때는 ROOM_ART 의 그 방에서 물건마다 s 자리에 <image> 를 넣으면 됩니다(hit 은 누르는 자리, 그대로 씀).
   o: { room, n: {물건: 개수}, hour, pose, tint, tone, dark, open: {이름: 1}, lock: {이름: 1}, plain }
   plain 을 켜면 누르는 자리와 이름표를 빼고 그림만 그립니다(첫 화면의 방 고르기). */
const ROOM_INK = '#21504a';
const ROOM_TONES = {
  granny: [['#fae7c3', '#f3d9a8', '#e9c892', '#d9a871', '#c08e58', '#8fc3b0'], ['#dcebe3', '#cbdfd5', '#b8d2c6', '#d3a06a', '#b98654', '#eab086'], ['#f7dccb', '#f0cbb5', '#e3b59a', '#cfa077', '#b3835a', '#9fbfcf']],
  school: [['#e6eed8', '#d9e4c6', '#c5d3ae', '#d6b183', '#bd9565', '#f0c98b'], ['#dbe8ef', '#cbdce6', '#b4cad7', '#d2ab7c', '#b88f60', '#f2b9a0'], ['#fbeccb', '#f4dfb2', '#e4cb95', '#cda47a', '#b1875c', '#9ccab9']],
  bakery: [['#fdeed8', '#f7e0bf', '#e7c79c', '#cfd8d2', '#aebcb5', '#e9a98e'], ['#e3efe9', '#d2e4db', '#bbd3c8', '#e2cba8', '#c7ac83', '#f0c98b'], ['#fbe0d6', '#f4cfc1', '#e5b8a6', '#d8d2c4', '#b8b09e', '#9ccab9']],
  hotel: [['#dfe6ee', '#cfd9e4', '#b9c6d4', '#b98a62', '#9c7050', '#c9d6c4'], ['#f1e3d3', '#e7d4be', '#d6bf9f', '#a97c5a', '#8d6446', '#a9c3cf'], ['#dcebe3', '#cbdfd5', '#b8d2c6', '#b08562', '#946b4a', '#e6bfa4']],
  magic: [['#d8d6ea', '#c9c6e0', '#b3afd0', '#a77f6b', '#8b6453', '#e9b95f'], ['#d3e3e6', '#c1d6da', '#a9c2c7', '#a77f6b', '#8b6453', '#e59a86'], ['#ecd6dc', '#e1c5cd', '#cfadb7', '#a17a68', '#866151', '#8fc3b0']]
};
const ROOM_PETS = [['#f2a55a', '#c9783f'], ['#a9b4b5', '#6f7f82'], ['#fff4e2', '#d8b98f']];

/* 그리는 도구. 방마다 같이 쓰는 물건도 여기에 있습니다. */
function roomKit(o) {
  const L = ROOM_INK, open = o.open || {}, lock = o.lock || {}, n = o.n || {};
  const R = (x, y, w, h, f, r, more) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r === undefined ? 3 : r}" fill="${f}" ${more || ''}/>`;
  const D = (d, f, more) => `<path d="${d}" fill="${f || 'none'}" ${more || ''}/>`;
  const C = (x, y, r, f, more) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more || ''}/>`;
  const at = (x, y, s) => `<g transform="translate(${x} ${y})">${s}</g>`;
  /* 물건 하나. hit 은 손가락으로 누르기 좋게 넓힌 투명한 자리입니다. */
  const g = (id, s, hit, name) => o.plain ? `<g>${s}</g>` : `<g class="es-o" data-o="${id}" role="button" tabindex="0" aria-label="${name || id}">${s}${R(hit[0], hit[1], hit[2], hit[3], 'transparent', 4, 'stroke="none" class="es-hit"')}</g>`;
  const pad = (x, y) => `<g class="es-pad">${D(`M${x - 6} ${y}V${y - 5}C${x - 6} ${y - 14} ${x + 6} ${y - 14} ${x + 6} ${y - 5}V${y}`, 'none', 'stroke-width="4.5"')}${D(`M${x - 6} ${y}V${y - 5}C${x - 6} ${y - 14} ${x + 6} ${y - 14} ${x + 6} ${y - 5}V${y}`, 'none', 'stroke="#d9e3e0" stroke-width="1.8"')}${R(x - 10, y - 1, 20, 16, '#f2b84b', 3)}${C(x, y + 5.5, 2, L, 'stroke="none"')}${D(`M${x} ${y + 6}v4`)}</g>`;
  const flower = (x, y, c) => `<g>${[0, 72, 144, 216, 288].map(q => { const t = q * Math.PI / 180; return C((x + 4.8 * Math.cos(t)).toFixed(1), (y + 4.8 * Math.sin(t)).toFixed(1), 4, c, 'stroke-width="1.300"'); }).join('')}${C(x, y, 3, '#ffe08a', 'stroke-width="1.200"')}</g>`;
  const k = { L, R, D, C, at, g, pad, open, lock, n, flower };
  k.wall = T => {
    let v = ''; for (let x = 18; x < 360; x += 36) v += `M${x} 0V222`;
    return R(0, 0, 360, 224, T[0], 0, 'stroke="none"') + D(v, 'none', `stroke="${T[1]}" stroke-width="6"`) + R(0, 222, 360, 12, T[2], 0, 'stroke="none"') + D('M0 222H360M0 234H360')
      + R(0, 234, 360, 112, T[3], 0, 'stroke="none"') + D('M0 262H360M0 296H360M0 330H360M70 234V262M190 234V262M300 234V262M30 262V296M150 262V296M265 262V296M95 296V330M215 296V330M330 296V330', 'none', `stroke="${T[4]}" stroke-width="1.5"`);
  };
  k.rug = T => `<ellipse cx="200" cy="296" rx="112" ry="37" fill="${T[5]}"/><ellipse cx="200" cy="296" rx="96" ry="29" fill="none" stroke="#fdf3dc" stroke-dasharray="7 6"/>`;
  k.door = c => g('문', R(286, 56, 70, 192, '#a9622f', 3) + (open['문'] ? R(292, 62, 58, 186, '#fff6cf', 2) + D('M292 248V214L350 226V248Z', '#e9c892') + D('M292 62L308 74V246L292 248Z', c || '#dd6b4d')
    : R(292, 62, 58, 186, c || '#dd6b4d', 2) + R(300, 72, 42, 58, '#fff', 2, 'fill-opacity=".2"') + R(300, 176, 42, 60, '#fff', 2, 'fill-opacity=".2"')
    + D('M334 146V139C334 128 318 128 318 139V146', 'none', 'stroke-width="5.500"') + D('M334 146V139C334 128 318 128 318 139V146', 'none', 'stroke="#d9e3e0"') + R(311, 145, 30, 25, '#f2b84b', 4) + [316, 323, 330].map(x => R(x, 152, 6, 11, '#fffaf0', 1, 'stroke-width="1.300"')).join('')), [284, 56, 74, 194], '나가는 문') + D('M280 249H360', 'none', 'stroke-width="3"');
  /* 시침은 정각, 분침은 12 */
  k.clock = c => {
    const a = (o.hour || 4) * Math.PI / 6, hx = (43 + 11.5 * Math.sin(a)).toFixed(1), hy = (47 - 11.5 * Math.cos(a)).toFixed(1);
    let tk = ''; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, q = i % 3 ? 20.5 : 18.5; tk += `M${(43 + q * Math.sin(t)).toFixed(1)} ${(47 - q * Math.cos(t)).toFixed(1)}L${(43 + 22.5 * Math.sin(t)).toFixed(1)} ${(47 - 22.5 * Math.cos(t)).toFixed(1)}`; }
    return g('시계', C(43, 47, 32, c || '#c9783f') + C(43, 47, 25.5, '#fffaf0') + D(tk, 'none', 'stroke-width="1.6"') + D('M43 47V29.500', 'none', 'stroke-width="2.4"') + D(`M43 47L${hx} ${hy}`, 'none', 'stroke="#dd6b4d" stroke-width="4"') + C(43, 47, 2.6, L), [9, 13, 68, 68]);
  };
  k.picture = () => {
    const pic = R(92, 12, 78, 56, '#b86d3c', 4) + R(99, 19, 64, 42, '#cfe6df', 1) + `<g stroke="none">${D('M99 61V49L117 35L133 48L145 40L163 53V61Z', '#7fb39d')}${D('M99 61V56C121 50 141 56 163 52V61Z', '#5f9c86')}${C(149, 29, 5.5, '#f2a541')}</g>` + R(99, 19, 64, 42, 'none', 1);
    const safe = R(96, 14, 70, 52, '#8d9c9d', 4) + R(103, 20, 40, 40, '#3c4a4c', 2) + D('M143 20L162 14V68L143 60Z', '#b9c6c6') + C(154, 41, 4, '#f2b84b');
    return g('그림', open['그림'] ? safe : pic + (lock['그림'] ? pad(131, 42) : ''), [88, 8, 86, 64]);
  };
  k.mirror = c => g('거울', `<ellipse cx="211" cy="62" rx="28" ry="40" fill="${c || '#c9783f'}"/><ellipse cx="211" cy="62" rx="21.500" ry="33" fill="#d9eef0"/>${D('M200 56L213 39M202 69L223 44', 'none', 'stroke="#fff" stroke-width="3.500"')}`, [181, 20, 60, 82]);
  k.drawers = (a, b, c) => {
    const dr = [170, 194, 218].map((y, i) => open['서랍'] && i === 1 ? R(192, y - 1, 80, 9, '#5a3a22', 1) + R(189, y + 6, 86, 21, c, 3) + C(232, y + 16, 3, '#fbe6b5') : R(195, y, 74, 19, i === 1 ? c : b, 2) + C(i === 1 && lock['서랍'] ? 208 : 232, y + 9.5, 3, '#fbe6b5'));
    return g('서랍', R(188, 160, 88, 84, a, 4) + R(184, 154, 96, 9, b, 3) + (open['서랍'] ? dr[0] + dr[2] + dr[1] : dr.join('')) + D('M194 244v5M270 244v5', 'none', 'stroke-width="5"') + (lock['서랍'] ? pad(240, 200) : ''), [184, 160, 96, 90]);
  };
  k.vase = (x, y) => {
    const fp = [[0, -49], [20, -38], [-16, -35], [18, -58], [-17, -54], [1, -68]].slice(0, n['꽃'] || 4), fc = ['#e5674b', '#fff7ea', '#f2b84b'];
    return g('꽃', D(fp.map(([a, b]) => `M${x + 3} ${y - 18}L${x + a} ${y + b}`).join(''), 'none', 'stroke="#4d8f75" stroke-width="2.500"') + D(`M${x - 4} ${y - 21}h15l-2 8c5 5 4 13-1 13h-9c-5 0-6-8-1-13z`, '#6aa593') + fp.map(([a, b], i) => flower(x + a, y + b, fc[i % 3])).join(''), [x - 25, y - 76, 56, 76]);
  };
  k.bed = (wood, sheet) => g('침대', R(4, 150, 12, 98, wood, 4) + R(8, 206, 124, 28, wood, 3) + D('M14 206V190C14 183 20 180 26 180H124C130 180 133 184 133 190V206Z', '#fffaf0') + D('M52 206V183C52 179 55 177 59 177H126C132 177 136 181 136 187V222H60C55 222 52 219 52 214Z', sheet) + D('M52 190V183C52 179 55 177 59 177H70V222H60C55 222 52 219 52 214Z', '#fdf3dc') + R(18, 168, 32, 16, '#f2c9b4', 7) + R(126, 196, 12, 52, wood, 4) + D('M12 234v14M132 248v2', 'none', 'stroke-width="5"') + D('M84 192l6 6-6 6-6-6zM109 192l6 6-6 6-6-6z', '#fdf3dc', 'stroke-width="1.200"'), [2, 150, 138, 100]);
  k.carton = (deco) => g('상자', open['상자'] ? D('M92 284L82 266L102 262L112 280ZM152 284L164 266L146 262L134 280Z', deco ? '#8d84c2' : '#f0c68b') + D('M92 284L104 276H142L152 284L142 290H102Z', '#5a3a22') + D('M92 284L102 290H142L152 284V328H92Z', deco ? '#6f66ab' : '#e2b06f') + (deco || D('M98 316h12M98 321h8', 'none', 'stroke-width="1.800"'))
    : D('M92 284H152V328H92Z', deco ? '#6f66ab' : '#e2b06f') + D('M92 284L82 272H142L152 284Z', deco ? '#8d84c2' : '#f0c68b') + (deco || D('M116 284H128V300L122 296L116 300Z', '#fdf3dc') + D('M106 272L116 284M118 272L128 284', 'none', 'stroke-width="1.500"') + D('M98 316h12M98 321h8', 'none', 'stroke-width="1.800"')) + (lock['상자'] ? pad(122, 303) : ''), [80, 262, 76, 70]);
  k.bag = (a, b, dark) => g('가방', D('M302 278V270C302 262 324 262 324 270V278', 'none', 'stroke-width="3.500"') + (open['가방'] ? D('M290 292C290 276 336 276 336 292Z', dark) + D('M288 290H338V324C338 329 335 331 330 331H296C291 331 288 329 288 324Z', a) + R(296, 303, 34, 21, b, 4) : D('M288 288C288 280 293 277 299 277H327C333 277 338 280 338 288V324C338 329 335 331 330 331H296C291 331 288 329 288 324Z', a) + R(296, 300, 34, 23, b, 4) + D('M288 293H338M313 293V303') + (lock['가방'] ? pad(313, 304) : R(309, 297, 8, 8, '#f2b84b', 2))), [284, 262, 58, 72]);
  /* 문 위에 매달린 등. 할머니 방만 탁자 위에 놓인 등을 씁니다. */
  k.pendant = c => g('등', D('M320 0V14', 'none', 'stroke-width="3"') + D('M302 36C302 22 310 14 320 14C330 14 338 22 338 36Z', o.dark ? '#8f8a78' : c || '#e5674b') + D('M313 36C313 44 327 44 327 36Z', o.dark ? '#6d6a60' : '#ffe08a'), [292, 0, 56, 52], '등불');
  k.ball = (x, y, r, c) => C(x, y, r, c) + D(`M${x - r} ${y}C${x - r / 2} ${y + r / 2} ${x + r / 2} ${y + r / 2} ${x + r} ${y}`, 'none', 'stroke-width="1.500"');
  return k;
}

const ROOM_ART = {
  granny(k, o) {
    const { R, D, C, g } = k, n = k.n, T = ROOM_TONES.granny[o.tone || 0], bc = ['#5d9f8d', '#dd6b4d', '#f2b84b', '#7f93b8', '#c9783f', '#6aa593', '#e08a6b'], bh = [27, 31, 25, 30, 27, 31, 26];
    let bk = ''; for (let i = 0; i < (n['책'] || 5); i++) { const x = 97 + i * 10; bk += R(x, 113 - bh[i], 9.5, bh[i], bc[i], 1.5) + D(`M${x + 2.5} ${113 - bh[i] + 6}h4.500`, 'none', 'stroke-width="1.400"'); }
    const um = (x, y, f, hook) => [hook ? `M${x} 306V${y - 8}C${x} ${y - 17} ${x + 10} ${y - 17} ${x + 10} ${y - 9}` : `M${x} 306V${y - 14}`, `M${x - 5.5} ${y}H${x + 5.5}L${x + 3.5} 312H${x - 3.5}Z`, f];
    const us = [um(22, 276, '#5d9f8d', 1), um(37, 270, '#dd6b4d', 0), um(50, 276, '#f2b84b', 0), um(62, 270, '#7f93b8', 0)].slice(0, n['우산'] || 2);
    const [cx, cy] = [[222, 0], [190, 8], [246, 4]][o.pose || 0], [cf, cd] = ROOM_PETS[o.tint || 0];
    return k.wall(T) + k.rug(T) + k.clock() + k.picture() + g('책', bk + R(88, 113, 88, 7, '#b86d3c', 2) + D('M100 120v6M164 120v6', 'none', 'stroke-width="3"'), [88, 78, 88, 50]) + k.mirror() + k.drawers('#c07a45', '#d08a52', '#d9955c') + k.vase(247, 154) + k.bed('#b46c38', '#7fb8a4')
      + R(145, 188, 34, 60, '#b86d3c', 3) + R(142, 182, 40, 8, '#d08a52', 2) + R(150, 197, 24, 18, '#d08a52', 2) + C(162, 206, 2.4, '#fbe6b5') + R(150, 221, 24, 18, '#d08a52', 2) + C(162, 230, 2.4, '#fbe6b5')
      + g('등', D('M162 182V156', 'none', 'stroke-width="4"') + D('M153 182H171', 'none', 'stroke-width="5"') + D('M146 158L153 135H171L178 158Z', o.dark ? '#8f8a78' : '#ffd479'), [139, 131, 46, 58], '등불') + k.door()
      + g('우산', us.slice().reverse().map(([h, c, f]) => D(h, 'none', 'stroke-width="3.500"') + D(c, f)).join('') + D('M14 298H68L62 338H20Z', '#e9c892') + D('M16 308H66M18 326H64'), [10, 252, 62, 88], '우산통')
      + k.carton() + k.bag('#6aa593', '#8fc3b0', '#3f7263')
      + g('고양이', k.at(cx - 222, cy, D('M226 316C206 316 202 294 214 280C218 275 232 275 238 282C250 294 248 316 232 316Z', cf) + D('M236 314C252 318 262 306 256 294', 'none', 'stroke-width="7.500"') + D('M236 314C252 318 262 306 256 294', 'none', `stroke="${cf}" stroke-width="4"`) + D('M208 262L207 248L217 254H227L237 248L236 262C238 274 230 280 222 280C214 280 206 274 208 262Z', cf) + D('M216 265v2.500M228 265v2.500', 'none', 'stroke-width="2.800"') + D('M222 270.500v1M218 274c2 1.500 4 0 4-2c0 2 2 3.500 4 2', 'none', 'stroke-width="1.500"') + D('M219 254v5M222 254v6M225 254v5', 'none', `stroke="${cd}"`) + D('M215 316v-9M229 316v-9', 'none', 'stroke-width="1.600"') + D('M212 279C218 283 226 283 232 279L232 284C226 288 218 288 212 284Z', '#dd6b4d', 'stroke-width="1.500"') + C(222, 287, 2.8, '#f2b84b', 'stroke-width="1.300"')), [cx - 22, 244 + cy, 62, 78]);
  },
  school(k, o) {
    const { R, D, C, g, open, lock, pad } = k, n = k.n, T = ROOM_TONES.school[o.tone || 0], bc = ['#5d9f8d', '#dd6b4d', '#f2b84b', '#7f93b8', '#c9783f', '#6aa593', '#e08a6b'], bh = [33, 37, 30, 36, 33, 37, 31];
    let bk = ''; for (let i = 0; i < (n['책'] || 5); i++) { const x = 12 + i * 10; bk += R(x, 189 - bh[i], 9.5, bh[i], bc[i], 1.5) + D(`M${x + 2.5} ${189 - bh[i] + 7}h4.500`, 'none', 'stroke-width="1.400"'); }
    const pc = ['#f2b84b', '#dd6b4d', '#5d9f8d', '#7f93b8', '#e08a6b', '#8d84c2'];
    let pe = ''; for (let i = 0; i < (n['연필'] || 4); i++) { const a = -20 + i * 8 + (6 - (n['연필'] || 4)) * 4, x = 252 + a; pe += D(`M${x - 3} 140L${x - 3 + a / 5} 112L${x + a / 5} 104L${x + 3 + a / 5} 112L${x + 3} 140Z`, pc[i], 'stroke-width="1.500"'); }
    const bp = [[196, 310], [226, 318], [256, 308], [211, 288], [241, 287]], bcl = ['#e5674b', '#f2b84b', '#7f93b8', '#6aa593', '#fff7ea'];
    const pcx = 108;
    return k.wall(T) + k.rug(T) + k.clock('#5d9f8d')
      /* 칠판은 꾸밈이라 누를 수 없습니다(수어가 없는 물건). */
      + R(88, 12, 104, 70, '#b86d3c', 3) + R(94, 18, 92, 56, '#3f6f60', 1) + D('M104 32h34M104 44h52M104 56h22', 'none', 'stroke="#dfeee8" stroke-width="2.500"') + D('M150 58l8 8 14-18', 'none', 'stroke="#f7d98a" stroke-width="3"') + R(100, 80, 80, 5, '#d08a52', 1)
      + g('사진', R(208, 20, 58, 46, '#d08a52', 3) + R(214, 26, 46, 34, '#cfe6df', 1) + [225, 237, 249].map((x, i) => C(x, 42 - (i % 2) * 3, 5, '#f6cfae', 'stroke-width="1.500"') + D(`M${x - 7} 60C${x - 7} ${50 - (i % 2) * 3} ${x + 7} ${50 - (i % 2) * 3} ${x + 7} 60Z`, ['#e5674b', '#f2b84b', '#7f93b8'][i], 'stroke-width="1.500"')).join(''), [204, 16, 66, 54])
      + g('책', R(6, 146, 82, 102, '#c07a45', 3) + R(11, 152, 72, 38, '#8a5630', 1) + bk + R(11, 196, 72, 22, '#8a5630', 1) + D('M18 203H76L72 218H22Z', '#f0c68b') + D('M22 208H73M24 213H71', 'none', 'stroke-width="1.300"') + R(11, 224, 72, 18, '#8a5630', 1) + D('M18 228H76L72 242H22Z', '#f0c68b') + D('M22 233H73M24 238H71', 'none', 'stroke-width="1.300"'), [4, 144, 86, 106])
      + g('컴퓨터', R(96, 188, 78, 8, '#d08a52', 2) + D('M102 196V248M168 196V248', 'none', 'stroke-width="6"') + D(`M${pcx + 20} 188l3-10h8l3 10z`, '#aebcb5') + R(pcx, 134, 54, 44, '#5c6b6d', 4) + R(pcx + 5, 139, 44, 34, open['컴퓨터'] ? '#ffe9a8' : '#cfe6df', 1) + (open['컴퓨터'] ? D(`M${pcx + 17} 156l7 7 13-15`, 'none', 'stroke="#0d7a63" stroke-width="4"') : lock['컴퓨터'] ? pad(pcx + 27, 154) : D(`M${pcx + 11} 150h20M${pcx + 11} 158h28`, 'none', 'stroke-width="1.800"')) + R(pcx + 2, 182, 50, 6, '#fff7ea', 2), [94, 130, 82, 68])
      + g('책상', R(182, 154, 98, 9, '#e2b06f', 3) + (open['책상'] ? R(190, 163, 82, 9, '#5a3a22', 1) + R(186, 169, 90, 22, '#e6b878', 3) + C(231, 180, 3, '#fbe6b5') : R(190, 163, 82, 24, '#d9a05e', 2) + C(lock['책상'] ? 208 : 231, 175, 3, '#fbe6b5')) + D('M192 188V248M270 188V248', 'none', 'stroke-width="6"') + (lock['책상'] ? pad(236, 174) : ''), [182, 154, 100, 94])
      + g('의자', D('M211 214V250M249 214V250M213 202V180M247 202V180', 'none', 'stroke-width="4"') + R(207, 200, 46, 12, '#7fb8a4', 3) + '', [204, 196, 54, 52])
      + g('연필', pe + D('M230 128H274L270 154H234Z', '#7f93b8') + D('M231 136H273', 'none', 'stroke-width="1.500"'), [226, 100, 54, 52]) + k.pendant('#5d9f8d') + k.door('#5d9f8d')
      + k.carton() + k.bag('#dd6b4d', '#ee9a80', '#8f3f2a')
      + g('공', bp.slice(0, n['공'] || 3).slice().reverse().map(([x, y], i, a) => k.ball(x, y, 15, bcl[a.length - 1 - i])).join(''), [180, 270, 92, 66]);
  },
  bakery(k, o) {
    const { R, D, C, g, open, lock, pad } = k, n = k.n, T = ROOM_TONES.bakery[o.tone || 0];
    const loaf = (x, y) => D(`M${x} ${y}V${y - 9}C${x - 4} ${y - 20} ${x + 26} ${y - 20} ${x + 22} ${y - 9}V${y}Z`, '#e0a05a') + D(`M${x + 6} ${y - 13}l3 6M${x + 13} ${y - 13}l3 6`, 'none', 'stroke-width="1.500"');
    let br = ''; for (let i = 0; i < (n['빵'] || 5); i++) br += loaf(94 + (i % 4) * 26 - (i > 3 ? -12 : 0), i > 3 ? 90 : 46);
    let cu = ''; for (let i = 0; i < (n['컵'] || 3); i++) { const x = 212 + (i % 3) * 21 + (i > 2 ? 10 : 0), y = i > 2 ? 84 : 44; cu += D(`M${x} ${y}V${y - 15}H${x + 13}V${y}Z`, ['#e5674b', '#fff7ea', '#7fb8a4', '#f2b84b', '#7f93b8'][i]) + D(`M${x + 13} ${y - 12}c6 0 6 8 0 8`, 'none', 'stroke-width="2.200"'); }
    const ep = [[196, 145], [212, 146], [228, 145], [204, 134], [220, 134], [212, 124]];
    const ap = [[24, 290], [42, 288], [60, 291], [33, 276], [51, 275]];
    return k.wall(T) + k.rug(T) + k.clock('#dd6b4d')
      + g('빵', br + R(88, 46, 112, 6, '#b86d3c', 2) + R(88, 90, 112, 6, '#b86d3c', 2) + D('M96 96v7M192 96v7', 'none', 'stroke-width="3"'), [86, 22, 116, 78])
      + g('컵', cu + R(206, 44, 72, 6, '#b86d3c', 2) + R(206, 84, 72, 6, '#b86d3c', 2), [204, 24, 76, 68])
      + g('냉장고', R(6, 100, 70, 148, '#cfdfe0', 7) + (open['냉장고'] ? R(12, 152, 58, 88, '#f4fbfb', 2) + D('M12 182H70M12 210H70', 'none', 'stroke-width="1.800"') + R(20, 166, 12, 16, '#e5674b', 2) + R(40, 170, 20, 12, '#f2b84b', 2) + C(28, 203, 7, '#6aa593') : D('M6 146H76') + D('M66 118V136M66 158V186', 'none', 'stroke-width="4"') + (lock['냉장고'] ? pad(36, 190) : '')), [4, 98, 74, 150])
      /* 조리대: 냄비, 우유, 계란이 놓이고 오른쪽에 서랍이 있습니다. */
      + R(84, 162, 98, 86, '#e9c892', 2) + D('M133 162V248', 'none', 'stroke-width="1.800"') + C(126, 206, 2.6, k.L) + C(140, 206, 2.6, k.L) + R(80, 154, 206, 9, '#fff7ea', 2)
      + g('서랍', R(182, 163, 100, 85, '#dcb67c', 2) + [168, 194, 220].map((y, i) => open['서랍'] && i === 1 ? R(188, y - 2, 88, 9, '#5a3a22', 1) + R(185, y + 5, 94, 20, '#f0d09a', 3) + C(232, y + 15, 3, '#c9783f') : R(188, y, 88, 21, '#e9c892', 2) + C(i === 1 && lock['서랍'] ? 204 : 232, y + 10.5, 3, '#c9783f')).join('') + (lock['서랍'] ? pad(242, 201) : ''), [184, 164, 98, 84])
      + g('냄비', D('M92 128H138V146C138 151 135 154 130 154H100C95 154 92 151 92 146Z', '#7f93b8') + D('M88 128H142', 'none', 'stroke-width="4"') + D('M96 128C96 116 134 116 134 128Z', '#9fb0cc') + C(115, 116, 3.5, '#f2b84b') + D('M92 136h-6M138 136h6', 'none', 'stroke-width="4"'), [82, 106, 66, 48])
      + g('우유', D('M152 154V128L158 118H174L180 128V154Z', '#fff') + D('M152 128H180M158 118V112H174V118', 'none') + R(152, 136, 28, 10, '#7fb8d8', 0), [148, 106, 36, 48])
      + g('계란', ep.slice(0, n['계란'] || 4).slice().reverse().map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7.500" ry="9" fill="#fbe3c8"/>`).join('') + D('M184 145H240L234 156H190Z', '#d08a52') + D('M196 146v9M212 146v9M228 146v9', 'none', 'stroke-width="1.500"'), [184, 110, 58, 46]) + k.pendant('#f2b84b') + k.door('#c9783f')
      + g('사과', ap.slice(0, n['사과'] || 3).slice().reverse().map(([x, y]) => C(x, y, 11, '#e5674b') + D(`M${x} ${y - 9}c0-5 3-6 5-6`, 'none', 'stroke-width="2.200"')).join('') + D('M8 294H76V336H8Z', '#e2b06f') + D('M8 308H76M8 322H76', 'none'), [6, 258, 72, 80])
      + k.carton() + k.bag('#f2b84b', '#f7d38a', '#a8741f');
  },
  hotel(k, o) {
    const { R, D, C, g, open, lock, pad } = k, n = k.n, T = ROOM_TONES.hotel[o.tone || 0];
    let tw = ''; const tc = ['#fff7ea', '#e5a08a', '#9fc7cf', '#f2d08a', '#b9cfae'], tn = n['수건'] || 3; for (let i = 0; i < tn; i++) { const x = 94 + i * 16; tw += R(x, 88, 14, 36, tc[i], 1.5) + D(`M${x} 117h14`, 'none', 'stroke-width="1.500"'); }
    let cu = ''; for (let i = 0; i < (n['컵'] || 3); i++) { const x = 172 + i * 14; cu += D(`M${x} 264H${x + 11}L${x + 9.5} 280H${x + 1.5}Z`, '#e6f3f5'); }
    let ha = ''; for (let i = 0; i < (n['모자'] || 3); i++) { const x = 16 + i * 21; ha += D(`M${x - 5} 112C${x - 5} 98 ${x + 7} 98 ${x + 7} 112Z`, ['#d8a94e', '#7f93b8', '#dd6b4d', '#6aa593'][i]) + `<ellipse cx="${x + 1}" cy="113" rx="9.500" ry="3" fill="${['#d8a94e', '#7f93b8', '#dd6b4d', '#6aa593'][i]}"/>`; }
    return k.wall(T) + k.rug(T) + k.clock('#7f93b8') + k.picture()
      + g('모자', D('M6 96H86', 'none', 'stroke-width="5"') + [17, 38, 59, 80].map(x => D(`M${x} 96v5`, 'none', 'stroke-width="3"')).join('') + ha, [2, 86, 84, 44])
      + g('수건', D('M90 86H178', 'none', 'stroke-width="5"') + tw, [88, 78, 92, 50]) + k.mirror('#d8a94e')
      + k.drawers('#8d6446', '#a87a56', '#b88a64')
      + g('텔레비전', R(190, 106, 84, 44, '#3c4a4c', 4) + R(195, 111, 74, 34, o.dark ? '#57666a' : '#9fc7cf', 1) + D('M204 120L212 113M208 128L224 113', 'none', 'stroke="#fff" stroke-width="3"') + D('M222 150h20v4h-20z', '#5c6b6d'), [186, 104, 92, 50])
      + k.bed('#8d6446', '#7f93b8')
      + R(145, 188, 34, 60, '#a87a56', 3) + R(142, 182, 40, 8, '#b88a64', 2) + R(150, 197, 24, 18, '#b88a64', 2) + C(162, 206, 2.4, '#fbe6b5')
      + g('전화', D('M146 182C146 170 150 166 162 166C174 166 178 170 178 182Z', '#dd6b4d') + C(162, 175, 4.5, '#fff7ea') + D('M144 166C144 156 180 156 180 166L173 168L171 163H153L151 168Z', '#c4543a'), [139, 144, 46, 44]) + k.pendant('#f7e3b5') + k.door('#7f93b8')
      + g('신발', [18, 46].map(x => D(`M${x} 326V306C${x} 300 ${x + 10} 300 ${x + 10} 306V314C${x + 16} 316 ${x + 24} 318 ${x + 24} 326Z`, '#8d6446') + D(`M${x} 326h24`, 'none', 'stroke-width="4"')).join(''), [12, 292, 62, 44])
      + g('냉장고', R(88, 264, 60, 68, '#e9eef0', 5) + (open['냉장고'] ? R(93, 269, 50, 58, '#f9ffff', 2) + D('M93 298H143', 'none', 'stroke-width="1.800"') + R(100, 283, 9, 15, '#6aa593', 2) + R(116, 286, 9, 12, '#e5674b', 2) + D('M88 266L76 274V336L88 331Z', '#cfdfe0') : D('M138 280V304', 'none', 'stroke-width="4"') + (lock['냉장고'] ? pad(114, 296) : '')), [78, 262, 72, 72])
      + g('컵', `<ellipse cx="212" cy="284" rx="50" ry="9" fill="#d08a52"/>` + D('M212 293V322M194 326H230', 'none', 'stroke-width="6"') + cu, [160, 256, 104, 74])
      + g('가방', D('M302 268V260H324V268', 'none', 'stroke-width="3.500"') + (open['가방'] ? D('M282 292L290 268H336L344 292Z', '#c4886a') + R(282, 292, 62, 38, '#dd6b4d', 5) + D('M288 292H338', 'none', 'stroke="#5a3a22" stroke-width="5"') : R(282, 268, 62, 62, '#dd6b4d', 6) + D('M294 268V330M332 268V330', 'none') + (lock['가방'] ? pad(313, 298) : R(306, 292, 14, 9, '#f2b84b', 2))), [278, 254, 70, 80]);
  },
  magic(k, o) {
    const { R, D, C, g, open, lock, pad } = k, n = k.n, T = ROOM_TONES.magic[o.tone || 0];
    const star = (x, y, r, f) => { let p = ''; for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; p += (i ? 'L' : 'M') + (x + q * Math.cos(t)).toFixed(1) + ' ' + (y + q * Math.sin(t)).toFixed(1); } return D(p + 'Z', f, 'stroke-width="1.200"'); };
    const cn = n['카드'] || 5; let cs = ''; for (let i = 0; i < cn; i++) { const x = 86 + i * 13; cs += R(x, 20 + (i % 2) * 8, 18, 28, '#fffaf0', 2.5) + (i % 2 ? D(`M${x + 6} ${37 + 8 - 8}l0 0`, 'none') + C(x + 6, 36, 2.6, '#21504a', 'stroke="none"') : D(`M${x + 6} 25l3.500 5-3.500 5-3.500-5z`, '#e5674b', 'stroke="none"')); }
    let bd = ''; for (let i = 0; i < (n['새'] || 3); i++) { const x = 92 + i * 23; bd += D(`M${x} 112C${x} 102 ${x + 6} 97 ${x + 11} 98C${x + 17} 99 ${x + 18} 106 ${x + 17} 112C${x + 14} 116 ${x + 4} 116 ${x} 112Z`, ['#7fb8d8', '#f2b84b', '#e08a6b', '#fff7ea'][i]) + D(`M${x + 17} 104l5 2-5 2z`, '#f2a541', 'stroke-width="1.300"') + C(x + 13, 103.5, 1.3, ROOM_INK, 'stroke="none"') + D(`M${x + 3} 108c3 2 6 2 8 0`, 'none', 'stroke-width="1.300"'); }
    const bp = [[20, 318], [44, 324], [64, 314], [32, 298], [54, 296], [43, 278]], bcl = ['#e5674b', '#f2b84b', '#7fb8a4', '#7f93b8', '#fff7ea', '#e08a6b'];
    const [rx, ry] = [[222, 0], [194, 6], [246, 2]][o.pose || 0], rf = ['#fffaf0', '#d8c6b4', '#c3c9cf'][o.tint || 0];
    return k.wall(T) + k.rug(T) + k.clock('#d8a94e')
      + g('카드', cs + D('M82 60H182', 'none', 'stroke-width="3"') + '', [80, 14, 104, 48]) + g('새', bd + D('M84 117H186M84 117v7M186 117v7', 'none', 'stroke="#8b6453" stroke-width="4"'), [80, 90, 108, 38])
      + k.mirror('#d8a94e') + k.drawers('#6d5a86', '#80699c', '#8f78ac') + k.vase(247, 154)
      + g('의자', D('M18 200V160C18 140 62 140 62 160V200Z', '#c4543a') + D('M26 196V164C26 150 54 150 54 164V196', 'none', 'stroke-width="1.500"') + R(12, 198, 56, 14, '#dd6b4d', 4) + D('M18 212V248M62 212V248', 'none', 'stroke-width="5"'), [8, 142, 64, 106])
      + g('책상', D('M84 176H178L172 248H90Z', '#4f7f8a') + star(108, 212, 7, '#f2d08a') + star(154, 206, 6, '#f2d08a') + star(140, 232, 5, '#f2d08a') + (open['책상'] ? R(100, 184, 62, 9, '#5a3a22', 1) + R(96, 190, 70, 17, '#e6b878', 3) + C(131, 199, 2.6, '#fbe6b5') : lock['책상'] ? pad(131, 200) : '') + R(80, 170, 102, 8, '#d8a94e', 3), [80, 172, 102, 76])
      + g('모자', D('M112 168V136C112 131 150 131 150 136V168Z', '#3c4a4c') + D('M112 156H150V165H112Z', '#dd6b4d') + `<ellipse cx="131" cy="168" rx="31" ry="5" fill="#3c4a4c"/>`, [98, 128, 68, 44]) + k.pendant('#8d84c2') + k.door('#6f66ab')
      + g('공', bp.slice(0, n['공'] || 4).slice().reverse().map(([x, y], i, a) => k.ball(x, y, 12, bcl[a.length - 1 - i])).join(''), [6, 264, 72, 74])
      + k.carton(star(100, 296, 5, '#f2d08a') + star(143, 318, 5, '#f2d08a')) + k.bag('#3c4a4c', '#5c6b6d', '#1f2a2c')
      + g('토끼', k.at(rx - 222, ry, D('M212 264C204 240 208 232 213 233C218 234 219 246 219 260ZM232 264C240 240 236 232 231 233C226 234 225 246 225 260Z', rf) + `<ellipse cx="222" cy="302" rx="18" ry="16" fill="${rf}"/>` + C(241, 304, 6, '#fff') + `<ellipse cx="222" cy="272" rx="15" ry="13" fill="${rf}"/>` + D('M216 270v2.500M228 270v2.500', 'none', 'stroke-width="2.800"') + D('M222 276v2M218 281c2 1.500 4 0 4-2c0 2 2 3.500 4 2', 'none', 'stroke-width="1.500"') + D('M212 316h8M224 316h8', 'none', 'stroke-width="3"') + D('M214 288L222 291L230 288V296L222 292L214 296Z', '#dd6b4d', 'stroke-width="1.500"')), [rx - 22, 238 + ry, 52, 84]);
  }
};
/* 벽에서 별이 빛나는 자리: 방마다 물건이 없는 곳 */
const ROOM_STARS = {
  granny: [[40, 108], [82, 142], [262, 30], [318, 26], [20, 134], [288, 44], [206, 126]],
  school: [[40, 108], [82, 124], [272, 84], [206, 96], [20, 130], [276, 20], [186, 118]],
  bakery: [[44, 92], [246, 108], [262, 134], [272, 112], [78, 12], [230, 14], [196, 12]],
  hotel: [[262, 30], [126, 140], [262, 76], [96, 142], [272, 52], [180, 136], [80, 16]],
  magic: [[40, 108], [70, 128], [262, 30], [268, 60], [20, 132], [206, 126], [190, 16]]
};
function roomSVG(o) {
  const id = ROOM_ART[o.room] ? o.room : 'granny', k = roomKit(o); let s = ROOM_ART[id](k, o);
  /* 불을 껐을 때: 어두운 막은 누르기를 막지 않고, 벽에 별이 빛납니다. */
  if (o.dark) {
    const st = (x, y) => { let p = ''; for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 4.2 : 9.5; p += (i ? 'L' : 'M') + (x + q * Math.cos(t)).toFixed(1) + ' ' + (y + q * Math.sin(t)).toFixed(1); } return k.D(p + 'Z', '#fff3a6', 'stroke="none"'); };
    s += `<g pointer-events="none">${k.R(0, 0, 360, 346, '#0d1f33', 0, 'opacity=".72" stroke="none"')}<g class="es-stars">${ROOM_STARS[id].slice(0, k.n['별'] || 5).map(p => st(p[0], p[1])).join('')}</g></g>`;
  }
  return `<svg class="es-svg" viewBox="0 0 360 344" preserveAspectRatio="xMidYMid meet" stroke="${ROOM_INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${o.plain ? ' aria-hidden="true"' : ' role="group" aria-label="방"'}>${s}</svg>`;
}
