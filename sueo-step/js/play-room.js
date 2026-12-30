'use strict';
/* 수어 방 탈출의 방 그림. 사진이나 그림 파일 없이 선 그림을 코드로 그립니다(viewBox 360 x 344).
   누를 수 있는 물건은 <g class="es-o" data-o="이름"> 이고, 이름은 js/play-escape-logic.js 의 물건 이름과 같습니다.
   o: { flowers, books, umb, stars, hour, cat, tone, dark, open: {이름: 1}, lock: {이름: 1}, plain }
   plain 을 켜면 누르는 자리와 이름표를 빼고 그림만 그립니다(첫 화면의 미리보기). */
const ROOM_TONES = [
  { wall: '#fae7c3', line: '#f3d9a8', base: '#e9c892', floor: '#d9a871', plank: '#c08e58', rug: '#8fc3b0' },
  { wall: '#dcebe3', line: '#cbdfd5', base: '#b8d2c6', floor: '#d3a06a', plank: '#b98654', rug: '#eab086' },
  { wall: '#f7dccb', line: '#f0cbb5', base: '#e3b59a', floor: '#cfa077', plank: '#b3835a', rug: '#9fbfcf' }
];
const ROOM_CATS = [['#f2a55a', '#c9783f'], ['#a9b4b5', '#6f7f82'], ['#fff4e2', '#d8b98f']];
/* 고양이가 앉는 자리: [x, y, 색] */
const ROOM_CAT_AT = [[222, 0], [190, 8], [246, 4]];
function roomSVG(o) {
  const T = ROOM_TONES[(o.tone || 0) % ROOM_TONES.length], L = '#21504a', open = o.open || {}, lock = o.lock || {};
  const R = (x, y, w, h, f, r, more) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r === undefined ? 3 : r}" fill="${f}" ${more || ''}/>`;
  const D = (d, f, more) => `<path d="${d}" fill="${f || 'none'}" ${more || ''}/>`;
  /* 물건 하나. hit 은 손가락으로 누르기 좋게 넓힌 투명한 자리입니다. */
  const g = (id, s, hit, name) => o.plain ? `<g>${s}</g>` : `<g class="es-o" data-o="${id}" role="button" tabindex="0" aria-label="${name || id}">${s}${R(hit[0], hit[1], hit[2], hit[3], 'transparent', 4, 'stroke="none" class="es-hit"')}</g>`;
  const pad = (x, y) => `<g class="es-pad">${D(`M${x - 6} ${y}V${y - 5}C${x - 6} ${y - 14} ${x + 6} ${y - 14} ${x + 6} ${y - 5}V${y}`, 'none', 'stroke-width="4.5"')}${D(`M${x - 6} ${y}V${y - 5}C${x - 6} ${y - 14} ${x + 6} ${y - 14} ${x + 6} ${y - 5}V${y}`, 'none', 'stroke="#d9e3e0" stroke-width="1.8"')}${R(x - 10, y - 1, 20, 16, '#f2b84b', 3)}<circle cx="${x}" cy="${y + 5.5}" r="2" fill="${L}" stroke="none"/>${D(`M${x} ${y + 6}v4`)}</g>`;
  let s = '';
  /* 벽과 바닥 */
  s += R(0, 0, 360, 224, T.wall, 0, 'stroke="none"');
  let v = ''; for (let x = 18; x < 360; x += 36) v += `M${x} 0V222`;
  s += D(v, 'none', `stroke="${T.line}" stroke-width="6"`) + R(0, 222, 360, 12, T.base, 0, 'stroke="none"') + D('M0 222H360M0 234H360');
  s += R(0, 234, 360, 112, T.floor, 0, 'stroke="none"') + D('M0 262H360M0 296H360M0 330H360M70 234V262M190 234V262M300 234V262M30 262V296M150 262V296M265 262V296M95 296V330M215 296V330M330 296V330', 'none', `stroke="${T.plank}" stroke-width="1.5"`);
  s += `<ellipse cx="200" cy="296" rx="112" ry="37" fill="${T.rug}"/><ellipse cx="200" cy="296" rx="96" ry="29" fill="none" stroke="#fdf3dc" stroke-dasharray="7 6"/>`;
  /* 시계: 시침은 정각, 분침은 12 */
  const a = (o.hour || 4) * Math.PI / 6, hx = (43 + 11.5 * Math.sin(a)).toFixed(1), hy = (47 - 11.5 * Math.cos(a)).toFixed(1);
  let tk = ''; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, k = i % 3 ? 20.5 : 18.5; tk += `M${(43 + k * Math.sin(t)).toFixed(1)} ${(47 - k * Math.cos(t)).toFixed(1)}L${(43 + 22.5 * Math.sin(t)).toFixed(1)} ${(47 - 22.5 * Math.cos(t)).toFixed(1)}`; }
  s += g('시계', `<circle cx="43" cy="47" r="32" fill="#c9783f"/><circle cx="43" cy="47" r="25.500" fill="#fffaf0"/>${D(tk, 'none', 'stroke-width="1.6"')}${D(`M43 47V29.500`, 'none', 'stroke-width="2.4"')}${D(`M43 47L${hx} ${hy}`, 'none', 'stroke="#dd6b4d" stroke-width="4"')}<circle cx="43" cy="47" r="2.600" fill="${L}"/>`, [9, 13, 68, 68]);
  /* 그림. 열리면 뒤의 금고가 보입니다. */
  const pic = R(92, 12, 78, 56, '#b86d3c', 4) + R(99, 19, 64, 42, '#cfe6df', 1) + `<g stroke="none">${D('M99 61V49L117 35L133 48L145 40L163 53V61Z', '#7fb39d')}${D('M99 61V56C121 50 141 56 163 52V61Z', '#5f9c86')}<circle cx="149" cy="29" r="5.500" fill="#f2a541"/></g>` + R(99, 19, 64, 42, 'none', 1);
  const safe = R(96, 14, 70, 52, '#8d9c9d', 4) + R(103, 20, 40, 40, '#3c4a4c', 2) + D('M143 20L162 14V68L143 60Z', '#b9c6c6') + '<circle cx="154" cy="41" r="4" fill="#f2b84b"/>';
  s += g('그림', open['그림'] ? safe : pic + (lock['그림'] ? pad(131, 42) : ''), [88, 8, 86, 64]);
  /* 책 선반 */
  const bc = ['#5d9f8d', '#dd6b4d', '#f2b84b', '#7f93b8', '#c9783f', '#6aa593', '#e08a6b'], bh = [27, 31, 25, 30, 27, 31, 26], nb = o.books || 5;
  let bk = ''; for (let i = 0; i < nb; i++) { const x = 97 + i * 10; bk += R(x, 113 - bh[i], 9.500, bh[i], bc[i], 1.500) + D(`M${x + 2.500} ${113 - bh[i] + 6}h4.500`, 'none', 'stroke-width="1.400"'); }
  s += g('책', bk + R(88, 113, 88, 7, '#b86d3c', 2) + D('M100 120v6M164 120v6', 'none', 'stroke-width="3"'), [88, 78, 88, 50]);
  /* 거울 */
  s += g('거울', `<ellipse cx="211" cy="62" rx="28" ry="40" fill="#c9783f"/><ellipse cx="211" cy="62" rx="21.500" ry="33" fill="#d9eef0"/>${D('M200 56L213 39M202 69L223 44', 'none', 'stroke="#fff" stroke-width="3.500"')}`, [181, 20, 60, 86]);
  /* 서랍장 */
  const dr = [170, 194, 218].map((y, i) => open['서랍'] && i === 1 ? R(192, y - 1, 80, 9, '#5a3a22', 1) + R(189, y + 6, 86, 21, '#e0a266', 3) + `<circle cx="232" cy="${y + 16}" r="3" fill="#fbe6b5"/>` : R(195, y, 74, 19, i === 1 ? '#d9955c' : '#d08a52', 2) + `<circle cx="${i === 1 && lock['서랍'] ? 208 : 232}" cy="${y + 9.500}" r="3" fill="#fbe6b5"/>`);
  s += g('서랍', R(188, 160, 88, 84, '#c07a45', 4) + R(184, 154, 96, 9, '#d08a52', 3) + (open['서랍'] ? dr[0] + dr[2] + dr[1] : dr.join('')) + D('M194 244v5M270 244v5', 'none', 'stroke-width="5"') + (lock['서랍'] ? pad(240, 200) : ''), [184, 160, 96, 90]);
  /* 꽃병 */
  const fl = (x, y, c) => `<g>${[0, 72, 144, 216, 288].map(q => { const t = q * Math.PI / 180; return `<circle cx="${(x + 4.8 * Math.cos(t)).toFixed(1)}" cy="${(y + 4.8 * Math.sin(t)).toFixed(1)}" r="4" fill="${c}" stroke-width="1.300"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="3" fill="#ffe08a" stroke-width="1.200"/></g>`;
  const fp = [[247, 105], [267, 116], [231, 119], [265, 96], [230, 100], [248, 86]].slice(0, o.flowers || 4), fc = ['#e5674b', '#fff7ea', '#f2b84b'];
  s += g('꽃', D(fp.map(([x, y]) => `M250 136L${x} ${y}`).join(''), 'none', 'stroke="#4d8f75" stroke-width="2.500"') + D('M243 133H258L256 141C261 146 260 154 255 154H246C241 154 240 146 245 141Z', '#6aa593') + fp.map(([x, y], i) => fl(x, y, fc[i % 3])).join(''), [222, 78, 56, 76]);
  /* 침대 */
  s += g('침대', R(4, 150, 12, 98, '#a9622f', 4) + R(8, 206, 124, 28, '#c07a45', 3) + D('M14 206V190C14 183 20 180 26 180H124C130 180 133 184 133 190V206Z', '#fffaf0') + D('M52 206V183C52 179 55 177 59 177H126C132 177 136 181 136 187V222H60C55 222 52 219 52 214Z', '#7fb8a4') + D('M52 190V183C52 179 55 177 59 177H70V222H60C55 222 52 219 52 214Z', '#fdf3dc') + R(18, 168, 32, 16, '#f2c9b4', 7) + R(126, 196, 12, 52, '#a9622f', 4) + D('M12 234v14M132 248v2', 'none', 'stroke-width="5"') + D('M84 192l6 6-6 6-6-6zM109 192l6 6-6 6-6-6z', '#fdf3dc', 'stroke-width="1.200"'), [2, 150, 138, 100]);
  /* 협탁과 등 */
  s += R(145, 188, 34, 60, '#b86d3c', 3) + R(142, 182, 40, 8, '#d08a52', 2) + R(150, 197, 24, 18, '#d08a52', 2) + '<circle cx="162" cy="206" r="2.400" fill="#fbe6b5"/>' + R(150, 221, 24, 18, '#d08a52', 2) + '<circle cx="162" cy="230" r="2.400" fill="#fbe6b5"/>';
  s += g('등', D('M162 182V156', 'none', 'stroke-width="4"') + D('M153 182H171', 'none', 'stroke-width="5"') + D('M146 158L153 135H171L178 158Z', o.dark ? '#8f8a78' : '#ffd479'), [139, 131, 46, 58], '등불');
  /* 문 */
  s += g('문', R(286, 56, 70, 192, '#a9622f', 3) + (open['문'] ? R(292, 62, 58, 186, '#fff6cf', 2) + D('M292 248V214L350 226V248Z', '#e9c892') + D('M292 62L308 74V246L292 248Z', '#dd6b4d') : R(292, 62, 58, 186, '#dd6b4d', 2) + R(300, 72, 42, 58, '#e98567', 2) + R(300, 176, 42, 60, '#e98567', 2)
    + D('M334 146V139C334 128 318 128 318 139V146', 'none', 'stroke-width="5.500"') + D('M334 146V139C334 128 318 128 318 139V146', 'none', 'stroke="#d9e3e0"') + R(311, 145, 30, 25, '#f2b84b', 4) + [316, 323, 330].map(x => R(x, 152, 6, 11, '#fffaf0', 1, 'stroke-width="1.300"')).join('')), [284, 56, 74, 194], '나가는 문') + D('M280 249H360', 'none', 'stroke-width="3"');
  /* 우산통 */
  const um = (x, y, f, hook) => [hook ? `M${x} 306V${y - 8}C${x} ${y - 17} ${x + 10} ${y - 17} ${x + 10} ${y - 9}` : `M${x} 306V${y - 14}`, `M${x - 5.5} ${y}H${x + 5.5}L${x + 3.5} 312H${x - 3.5}Z`, f];
  const us = [um(22, 276, '#5d9f8d', 1), um(37, 270, '#dd6b4d', 0), um(50, 276, '#f2b84b', 0), um(62, 270, '#7f93b8', 0)].slice(0, o.umb || 2);
  s += g('우산', us.slice().reverse().map(([h, c, f]) => D(h, 'none', 'stroke-width="3.500"') + D(c, f)).join('') + D('M14 298H68L62 338H20Z', '#e9c892') + D('M16 308H66M18 326H64'), [10, 252, 62, 88], '우산통');
  /* 상자 */
  s += g('상자', open['상자'] ? D('M92 284L82 266L102 262L112 280ZM152 284L164 266L146 262L134 280Z', '#f0c68b') + D('M92 284L104 276H142L152 284L142 290H102Z', '#5a3a22') + D('M92 284L102 290H142L152 284V328H92Z', '#e2b06f') + D('M98 316h12M98 321h8', 'none', 'stroke-width="1.800"') : D('M92 284H152V328H92Z', '#e2b06f') + D('M92 284L82 272H142L152 284Z', '#f0c68b') + D('M116 284H128V300L122 296L116 300Z', '#fdf3dc') + D('M106 272L116 284M118 272L128 284', 'none', 'stroke-width="1.500"') + D('M98 316h12M98 321h8', 'none', 'stroke-width="1.800"') + (lock['상자'] ? pad(122, 303) : ''), [80, 262, 76, 70]);
  /* 가방 */
  s += g('가방', D('M302 278V270C302 262 324 262 324 270V278', 'none', 'stroke-width="3.500"') + (open['가방'] ? D('M290 292C290 276 336 276 336 292Z', '#3f7263') + D('M288 290H338V324C338 329 335 331 330 331H296C291 331 288 329 288 324Z', '#6aa593') + R(296, 303, 34, 21, '#8fc3b0', 4) : D('M288 288C288 280 293 277 299 277H327C333 277 338 280 338 288V324C338 329 335 331 330 331H296C291 331 288 329 288 324Z', '#6aa593') + R(296, 300, 34, 23, '#8fc3b0', 4) + D('M288 293H338M313 293V303') + (lock['가방'] ? pad(313, 304) : R(309, 297, 8, 8, '#f2b84b', 2))), [284, 262, 58, 72]);
  /* 고양이 */
  const [cx, cy] = ROOM_CAT_AT[(o.cat || 0) % 3], [cf, cd] = ROOM_CATS[(o.catTone || 0) % 3];
  s += g('고양이', `<g transform="translate(${cx - 222} ${cy})">` + D('M226 316C206 316 202 294 214 280C218 275 232 275 238 282C250 294 248 316 232 316Z', cf) + D('M236 314C252 318 262 306 256 294', 'none', 'stroke-width="7.500"') + D('M236 314C252 318 262 306 256 294', 'none', `stroke="${cf}" stroke-width="4"`) + D('M208 262L207 248L217 254H227L237 248L236 262C238 274 230 280 222 280C214 280 206 274 208 262Z', cf) + D('M216 265v2.500M228 265v2.500', 'none', `stroke-width="2.800"${o.dark ? ' stroke="#c9f27a"' : ''}`) + D('M222 270.500v1M218 274c2 1.500 4 0 4-2c0 2 2 3.500 4 2', 'none', 'stroke-width="1.500"') + D('M219 254v5M222 254v6M225 254v5', 'none', `stroke="${cd}"`) + D('M215 316v-9M229 316v-9', 'none', 'stroke-width="1.600"') + D('M212 279C218 283 226 283 232 279L232 284C226 288 218 288 212 284Z', '#dd6b4d', 'stroke-width="1.500"') + '<circle cx="222" cy="287" r="2.800" fill="#f2b84b" stroke-width="1.300"/></g>', [cx - 22, 244 + cy, 62, 78]);
  /* 불을 껐을 때: 어두운 막은 누르기를 막지 않고, 벽에 별이 빛납니다. */
  if (o.dark) {
    const st = (x, y) => { let p = ''; for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 4.2 : 9.5; p += (i ? 'L' : 'M') + (x + q * Math.cos(t)).toFixed(1) + ' ' + (y + q * Math.sin(t)).toFixed(1); } return D(p + 'Z', '#fff3a6', 'stroke="none"'); };
    s += `<g pointer-events="none">${R(0, 0, 360, 346, '#0d1f33', 0, 'opacity=".72" stroke="none"')}<g class="es-stars">${[[40, 108], [82, 142], [262, 30], [318, 26], [20, 134], [288, 44], [206, 126]].slice(0, o.stars || 5).map(p => st(p[0], p[1])).join('')}</g></g>`;
  }
  return `<svg class="es-svg" viewBox="0 0 360 344" preserveAspectRatio="xMidYMid meet" stroke="${L}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${o.plain ? ' aria-hidden="true"' : ' role="group" aria-label="할머니 방"'}>${s}</svg>`;
}
