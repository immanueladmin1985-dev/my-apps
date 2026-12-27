/* 위치 잡기: 영상의 한 장면 위에 캐릭터를 겹쳐 놓고, 끌고 키우고 돌려서 사람에 맞춥니다. */
import { Stage } from './stage.mjs';

const RAD = Math.PI / 180, wrap = d => ((((d + 180) % 360) + 360) % 360) - 180;
const START = { x: 0.5, y: 0.35, len: 0.8, tilt: 0, yaw: 0 };
let pic = null, done = null, at = { ...START }, body = null, view = null, want = null, raf = 0, turn = 0;
const shapes = new Map(), cv = $('#pC'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* 화면에 보일 범위(장면의 픽셀): 장면과 캐릭터가 모두 들어오게 */
function room() {
  const W = pic.width, H = pic.height, r = cv.getBoundingClientRect(); let a = 0, b = 0, c = W, d = H;
  if (body) {
    const k = (at.len * H) / body.leg, s = Math.sin(at.tilt * RAD), o = Math.cos(at.tilt * RAD);
    for (const x of [body.box[0], body.box[2]]) for (const y of [body.box[1], body.box[3]]) { const u = (x - body.at[0]) * k, v = (y - body.at[1]) * k, X = at.x * W + u * o - v * s, Y = at.y * H + u * s + v * o; a = Math.min(a, X); c = Math.max(c, X); b = Math.min(b, Y); d = Math.max(d, Y); }
  }
  const z = Math.max(Math.min((r.width - 24) / (c - a), (r.height - 24) / (d - b)), Math.min((r.width - 24) / W, (r.height - 24) / H) * 0.3);
  return { z, x: r.width / 2 - ((a + c) / 2) * z, y: r.height / 2 - ((b + d) / 2) * z };
}
function draw() {
  if (!pic) return; const r = cv.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * q), h = Math.round(r.height * q); if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  if (!view) view = room(); const g = cv.getContext('2d'), W = pic.width, H = pic.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  g.setTransform(q * view.z, 0, 0, q * view.z, q * view.x, q * view.y); g.drawImage(pic, 0, 0);
  if (body) {
    const k = (at.len * H) / body.leg, put = (a, inside) => { g.save(); g.beginPath(); if (!inside) g.rect(-9 * W, -9 * H, 19 * W, 19 * H); g.rect(0, 0, W, H); g.clip('evenodd'); g.globalAlpha = a; g.translate(at.x * W, at.y * H); g.rotate(at.tilt * RAD); g.scale(k, k); g.drawImage(body.img, -body.at[0], -body.at[1]); g.restore(); };
    put(0.55, true); put(1, false);
  }
  g.strokeStyle = css('--ac') || '#b8432f'; g.lineWidth = 2 / view.z; g.strokeRect(0, 0, W, H);
}
/* 손을 떼면 장면과 캐릭터가 다 보이게 천천히 맞춥니다. */
function settle(now) {
  if (!pic) return; want = room(); if (now || calm.matches || !view) { view = want; draw(); return; }
  cancelAnimationFrame(raf); const from = view, t0 = performance.now(), run = t => { if (!pic) return; const u = Math.min(1, Math.max(0, (t - t0) / 220)), e = u * (2 - u); view = { z: from.z + (want.z - from.z) * e, x: from.x + (want.x - from.x) * e, y: from.y + (want.y - from.y) * e }; draw(); if (u < 1) raf = requestAnimationFrame(run); }; raf = requestAnimationFrame(run);
}
function knobs() { $('#pSize').value = Math.log(at.len / 0.8); $('#pTilt').value = at.tilt; $('#pTilt').setAttribute('aria-valuetext', Math.round(at.tilt) + '도'); $$('#pSide button').forEach(b => { const on = +b.dataset.v === at.yaw; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
async function side(yaw) {
  const me = ++turn; at.yaw = yaw; knobs();
  if (!shapes.has(yaw)) shapes.set(yaw, await Stage.stand(yaw)); if (me !== turn) return;
  body = shapes.get(yaw); $('#pOk').disabled = false; settle();
}
const size = v => Math.max(0.16, Math.min(3.24, v)), keep = v => Math.max(-0.8, Math.min(1.8, v));

/* 끌기, 두 손가락, 휠, 화살표 */
const ptr = new Map(); let pinch = null;
const two = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
cv.addEventListener('pointerdown', e => { if (!pic) return; cancelAnimationFrame(raf); try { cv.setPointerCapture(e.pointerId); } catch (x) {} ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = ptr.size === 2 ? two() : null; });
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p || !pic) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; const W = pic.width * view.z, H = pic.height * view.z;
  if (ptr.size === 1) { at.x = keep(at.x + dx / W); at.y = keep(at.y + dy / H); }
  else if (pinch && ptr.size === 2) {
    /* 두 손가락 가운데를 중심으로 키우고 돌립니다. */
    const n = two(), r = cv.getBoundingClientRect(), old = at.len, k = (at.len = size(at.len * (n.d / pinch.d))) / old, t = Math.atan2(Math.sin(n.a - pinch.a), Math.cos(n.a - pinch.a)), hx = at.x * W + view.x + r.left - pinch.x, hy = at.y * H + view.y + r.top - pinch.y;
    at.x = keep((n.x + k * (hx * Math.cos(t) - hy * Math.sin(t)) - r.left - view.x) / W); at.y = keep((n.y + k * (hx * Math.sin(t) + hy * Math.cos(t)) - r.top - view.y) / H); at.tilt = wrap(at.tilt + t / RAD); pinch = n; knobs();
  }
  draw();
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (!ptr.delete(e.pointerId)) return; pinch = null; if (!ptr.size) settle(); });
let rest = 0; const later = () => { clearTimeout(rest); rest = setTimeout(() => settle(), 260); };
cv.addEventListener('wheel', e => { if (!pic) return; e.preventDefault(); if (e.shiftKey) at.tilt = wrap(at.tilt + (e.deltaY || e.deltaX) * 0.05); else at.len = size(at.len * Math.exp(-e.deltaY * 0.001)); knobs(); draw(); later(); }, { passive: false });
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k || !pic) return; e.preventDefault(); at.x = keep(at.x + k[0] * 0.02); at.y = keep(at.y + k[1] * 0.02); draw(); later(); });
$('#pSize').oninput = e => { at.len = size(0.8 * Math.exp(+e.target.value)); draw(); }; $('#pSize').onchange = () => settle();
$('#pTilt').oninput = e => { const v = +e.target.value; at.tilt = [-90, 0, 90].find(a => Math.abs(a - v) < 3) ?? v; e.target.setAttribute('aria-valuetext', at.tilt + '도'); draw(); }; $('#pTilt').onchange = () => { knobs(); settle(); };
$('#pSide').onclick = e => { const b = e.target.closest('button'); if (b) side(+b.dataset.v).catch(fail); };
$('#pReset').onclick = () => { at = { ...START, yaw: at.yaw }; knobs(); settle(); };
new ResizeObserver(() => { if (pic) { view = room(); draw(); } }).observe(cv.parentElement);
const fail = e => { console.error(e); toast('캐릭터를 불러오지 못했습니다. 인터넷을 확인해 주세요.', 'err'); };
const end = v => { const f = done; done = pic = null; turn++; ptr.clear(); if (f) f(v); };

$('#pOk').onclick = () => { if (body) end({ img: body.img, box: body.box, at: body.at, k: at.len / body.leg, hip: [at.x, at.y], rot: at.tilt * RAD, yaw: at.yaw }); };
$('#pSkip').onclick = () => end(null);

export const Spot = {
  get on() { return !!done; },
  init({ leave }) { $('#spot [data-back]').innerHTML = ic('chevron-left'); $('#spot [data-back]').onclick = leave; $('#pReset').innerHTML = ic('rotate-ccw'); },
  /* 자리를 잡으면 read.mjs 의 widen 이 쓰는 값을, 맞추지 않기를 누르면 null 을 돌려줍니다. */
  ask(p, more) {
    /* 읽는 동안 장면 그림이 바뀔 수 있어 옮겨 둡니다. */
    const c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); pic = c; view = null;
    if (!more) at = { ...START }; $('#pT').textContent = more ? '위치 다시 잡기' : '위치 잡기'; $('#pSkip').hidden = !more;
    $('#pMsg').textContent = more ? '화면이 바뀌었습니다. 다시 맞춰 주세요.' : '캐릭터를 끌어서 영상 속 사람에 겹쳐 주세요.';
    $('#pOk').disabled = !shapes.has(at.yaw); body = shapes.get(at.yaw) || null; knobs(); draw(); side(at.yaw).catch(fail);
    return new Promise(ok => { done = ok; });
  },
  close() { end(null); }
};
