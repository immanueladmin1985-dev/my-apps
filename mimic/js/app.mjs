/* 따라쟁이 화면 흐름: 첫 화면 → 구간 고르기 → 읽기 → 보기. 모두 같은 창에서 바뀝니다. */
import { read, girdle, FILES } from './read.mjs';
import { solve, hips, swing } from './solve.mjs';
import { Stage, CHARS } from './stage.mjs';
import { Make } from './make.mjs';
import { film } from './film.mjs';
import { Spot } from './spot.mjs';
import { Fix } from './fix.mjs';

const MAX = 60, START = 30;
const go = id => { for (const s of ['home', 'cut', 'spot', 'busy', 'view', 'mk1', 'mkb', 'mk2', 'mk3']) $('#' + s).hidden = s !== id; window.scrollTo(0, 0); };
const seg = (el, v) => $$('button', el).forEach(b => { const on = b.dataset.v === String(v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
const sec = s => `${(Math.round(s * 10) / 10).toString()}초`;
let lock = null;
const awake = on => { try { if (on && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (lock) lock.release(); lock = l; }).catch(() => {}); else if (!on && lock) { lock.release(); lock = null; } } catch (e) {} };

/* ---------- 뒤로 가기: 폰의 뒤로 단추를 누르면 첫 화면으로 ---------- */
let back = null;
const enter = (id, fn) => { if (!back) history.pushState({ in: 1 }, ''); back = fn; go(id); };
const leave = () => { if (back) history.back(); };
window.addEventListener('popstate', e => { if (Fix.on) { if (Sheet.cur) { Sheet.close(); history.pushState({ fix: 1 }, ''); } else fixing(false); return; } if (Sheet.cur) Sheet.close(); if (filming) { const f = filming; filming = null; f.stop.now = true; if (now) { go('view'); if (!f.end) Stage.resume(); else f.end(); return; } } if (Make.back(e.state)) return; if (Spot.on) { const f = back, s = src; back = null; f(); Spot.close(); cut(s.file, s); return; } const f = back; back = null; if (f) f(); if (spare) { const g = spare; spare = null; g(); return; } go('home'); home(); });

/* ---------- 오프라인 파일 ---------- */
const NEED = [...FILES, 'vendor/mediabunny/mediabunny.min.mjs', 'vendor/mediabunny/mediabunny-aac-encoder.min.mjs', 'vendor/three/three.module.min.js', 'vendor/three/GLTFLoader.js', 'vendor/three/BufferGeometryUtils.js', 'vendor/three-vrm/three-vrm.module.min.js', ...CHARS.map(c => c.file)];
const BIG = 'mimic-big-1', full = u => new URL(u, document.baseURI).href;
let getting = null;
async function ready() { try { const c = await caches.open(BIG); for (const u of NEED) if (!(await c.match(full(u)))) return false; return true; } catch (e) { return false; } }
const nap = ms => new Promise(ok => setTimeout(ok, ms));
/* 한 파일을 받아 저장합니다. 주소 끝의 ?get 은 서비스 워커가 같은 파일을 한 번 더 저장하지 않게 하는 표시입니다. */
async function getOne(c, u) {
  for (let k = 0; ; k++) {
    try { const r = await fetch(full(u) + '?get'); if (!r.ok) throw new Error(r.status); await c.put(full(u), r); return; }
    catch (e) { if (k >= 2 || e.name === 'QuotaExceededError') { e.file = u.split('/').pop(); throw e; } await nap(800 * (k + 1)); }
  }
}
function getAll() {
  if (!getting) getting = (async () => {
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
    const c = await caches.open(BIG); let i = 0;
    for (const u of NEED) {
      if (!(await c.match(full(u)))) await getOne(c, u);
      i++; const e = $('#offN'); if (e) e.textContent = `받는 중 ${Math.round((i / NEED.length) * 100)}%`;
    }
  })().finally(() => { getting = null; });
  return getting;
}
async function paintOff() {
  const el = $('#off'), ok = await ready();
  if (!('caches' in window) || !('serviceWorker' in navigator)) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = ok ? `${ic('circle-check')}<span class="one grow">인터넷 없이 쓸 수 있습니다</span>`
    : `${ic('download')}<span class="one grow" id="offN">인터넷 없이 쓰기 (39MB)</span><button class="btn sm" id="offGo">받아 두기</button>`;
  el.classList.toggle('ok', ok);
  const b = $('#offGo'); if (!b) return;
  b.onclick = async () => { b.disabled = true; try { await getAll(); } catch (e) { console.warn(e); await ask(e.name === 'QuotaExceededError' ? '<h2>저장 공간이 모자랍니다</h2><p>기기의 저장 공간을 비우고 다시 받아 주세요.</p>' : `<h2>파일을 받지 못했습니다</h2><p>인터넷을 확인하고 다시 받아 주세요. 받은 파일은 남아 있어서 이어서 받습니다.</p><p class="dim">${esc(e.file || '')} ${esc(e.message || '')}</p>`, [{ label: '확인', cls: 'pri' }]); } paintOff(); };
  if (getting) { b.disabled = true; getting.then(paintOff, paintOff); }
}

/* ---------- 첫 화면 ---------- */
async function home() {
  const l = await Store.list(), box = $('#list');
  $('#listH').hidden = !l.length;
  box.innerHTML = l.map(c => `<div class="item"><button class="item-b" data-open="${esc(c.id)}"><img src="${esc(c.thumb || 'icon-192.png')}" alt=""><span class="item-t"><b class="one">${esc(c.name)}</b><span class="dim num one">${sec(c.clip.n / c.clip.fps)}</span></span></button><button class="ibtn" data-more="${esc(c.id)}" aria-label="${esc(c.name)} 더 보기">${ic('ellipsis-vertical')}</button></div>`).join('');
  $$('[data-open]', box).forEach(b => { b.onclick = () => open(l.find(c => c.id === b.dataset.open)); });
  $$('[data-more]', box).forEach(b => { b.onclick = () => more(l.find(c => c.id === b.dataset.more)); });
  paintOff();
  mine = await Store.chars();
  const cb = $('#chars');
  cb.innerHTML = mine.map(c => `<div class="item"><button class="item-b" data-id="${esc(c.id)}" aria-label="${esc(c.name)} 고치기"><img class="whole" src="${esc(c.thumb)}" alt=""><span class="item-t"><b class="one">${esc(c.name)}</b><span class="dim one">${c.file ? '3D 파일' : c.side && c.back ? '앞, 옆, 뒤' : c.side ? '앞, 옆' : c.back ? '앞, 뒤' : '앞모습 한 장'}</span></span></button><button class="ibtn" data-m="${esc(c.id)}" aria-label="${esc(c.name)} 더 보기">${ic('ellipsis-vertical')}</button></div>`).join('');
  $$('button', cb).forEach(b => { b.onclick = () => who(mine.find(c => c.id === (b.dataset.id || b.dataset.m))); });
}
let mine = [];
function who(c) {
  Sheet.open(c.name, `${c.file && !c.at ? '' : `<button class="btn wide" data-a="fix">${c.file ? '관절 고치기' : '사진과 관절 고치기'}</button>`}${c.file ? '' : '<button class="btn wide" data-a="body">체형 바꾸기</button>'}<button class="btn wide" data-a="name">이름 바꾸기</button><button class="btn wide danger" data-a="del">지우기</button>`, box => {
    const fx = $('[data-a=fix]', box); if (fx) fx.onclick = () => { Sheet.close(); Make.edit(c); }; const bd = $('[data-a=body]', box); if (bd) bd.onclick = () => { Sheet.close(); Make.edit(c, 'mk3'); };
    $('[data-a=name]', box).onclick = async () => { Sheet.close(); const n = await askText('이름 바꾸기', c.name, { max: 12, ok: '저장' }); if (n) { c.name = n; await Store.putChar(c).catch(() => {}); home(); } };
    $('[data-a=del]', box).onclick = async () => {
      Sheet.close(); await Store.delChar(c.id); Stage.drop(c.id); const was = S.who === c.id; if (was) { S.who = CHARS[0].id; saveS(); } home();
      toast('지웠습니다', '', { label: '되돌리기', fn: async () => { await Store.putChar(c).catch(() => {}); if (was) { S.who = c.id; saveS(); } home(); } });
    };
  });
}
$('#hMake').innerHTML = ic('image-plus') + '사진으로 캐릭터 만들기'; $('#hMake').onclick = () => Make.start(); $('#hModel .i').innerHTML = ic('box');
$('#hModelF').onchange = async e => { const f = e.target.files[0], t = $('#hModelT'); e.target.value = ''; if (!f) return; t.textContent = '여는 중'; e.target.disabled = true; await nap(50); await Make.file(f); t.textContent = '3D 파일 불러오기'; e.target.disabled = false; }; Make.init({ go }); Spot.init({ leave });
function more(c) {
  Sheet.open(c.name, `<button class="btn wide" data-a="name">이름 바꾸기</button><button class="btn wide danger" data-a="del">지우기</button>`, box => {
    $('[data-a=name]', box).onclick = async () => { Sheet.close(); const n = await askText('이름 바꾸기', c.name, { max: 30, ok: '저장' }); if (n) { c.name = n; await Store.put(c).catch(() => {}); home(); } };
    $('[data-a=del]', box).onclick = async () => {
      Sheet.close(); const v = await Store.video(c.id); await Store.del(c.id); home();
      toast('지웠습니다', '', { label: '되돌리기', fn: async () => { try { await Store.put(c); if (v) await Store.putVideo(c.id, v); } catch (e) {} home(); } });
    };
  });
}
$('#hFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) cut(f); };

/* ---------- 구간 고르기 ---------- */
let src = null;
function cut(file, old) {
  const v = $('#cV'), url = URL.createObjectURL(file);
  src = { file, url, a: 0, b: 0, fps: old ? old.fps : 15, part: !!old && old.part, dur: 0 };
  const bye = () => { v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); };
  $('#cGo').disabled = true; $('#cLen').textContent = ''; $('#cSpan').textContent = ''; seg($('#cHow'), src.fps); bodyOf();
  v.onerror = () => { if (!v.getAttribute('src')) return; toast('이 영상은 읽지 못했습니다. 다른 영상을 골라 주세요.', 'err'); leave(); };
  v.onloadedmetadata = async () => {
    /* 길이를 모르는 영상(바로 녹화한 것)은 끝으로 보내 길이를 알아냅니다. */
    if (!isFinite(v.duration)) { await new Promise(ok => { v.ondurationchange = () => { if (isFinite(v.duration)) ok(); }; setTimeout(ok, 4000); v.currentTime = 1e7; }); v.ondurationchange = null; v.currentTime = 0; }
    if (!isFinite(v.duration) || v.duration < 0.5) { toast('너무 짧거나 길이를 알 수 없는 영상입니다.', 'err'); leave(); return; }
    src.dur = v.duration; src.a = old ? old.a : 0; src.b = old ? old.b : Math.min(START, v.duration);
    for (const [k, val] of [['#cA', src.a], ['#cB', src.b]]) { $(k).max = v.duration; $(k).value = val; }
    $('#cGo').disabled = false; v.currentTime = src.a; span(); v.play().catch(() => {});
  };
  v.ontimeupdate = () => { if (v.currentTime > src.b || v.currentTime < src.a - 0.3) v.currentTime = src.a; };
  v.src = url; enter('cut', bye); src.bye = bye;
}
function span() {
  $('#cLen').textContent = sec(src.b - src.a); $('#cSpan').textContent = `${tc(src.a)} ~ ${tc(src.b)}`;
  $('#cHint').textContent = src.dur > MAX ? '한 번에 60초까지 읽을 수 있습니다.' : src.part ? '머리가 안 나오거나 뒤돌아 앉은 영상에 좋습니다.' : '짧을수록 빨리 끝납니다.';
}
$('#cA').oninput = e => { src.a = Math.min(+e.target.value, src.dur - 0.5); src.b = clamp(src.b, src.a + 0.5, Math.min(src.dur, src.a + MAX)); $('#cA').value = src.a; $('#cB').value = src.b; $('#cV').currentTime = src.a; span(); };
$('#cB').oninput = e => { src.b = Math.max(+e.target.value, 0.5); src.a = clamp(src.a, Math.max(0, src.b - MAX), src.b - 0.5); $('#cA').value = src.a; $('#cB').value = src.b; $('#cV').currentTime = Math.max(src.a, src.b - 1); span(); };
$('#cHow').onclick = e => { const b = e.target.closest('button'); if (b) { src.fps = +b.dataset.v; seg($('#cHow'), src.fps); } };
$('#cBody').onclick = e => { const b = e.target.closest('button'); if (b) { src.part = b.dataset.v === 'part'; bodyOf(); } };
/* 읽기 어려운 영상은 첫 장면과 바뀐 장면에서 관절을 직접 짚어 줍니다. */
function bodyOf() { seg($('#cBody'), src.part ? 'part' : 'full'); $('#cGo').textContent = src.part ? '자세 잡기' : '움직임 읽기'; if (src.dur) span(); }
$('#cBack').onclick = leave;

/* ---------- 읽기 ---------- */
const LINES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
/* 골반 둘레는 다른 색 점 다섯 개로 보여 줍니다. 팔에 가려지거나 옆모습이라 어림한 점은 흐리게 그립니다. */
function waistline(g, o, w, h) {
  const xy = q => [q[0] * w, q[1] * h], r = Math.max(3, Math.min(w / 85, o.size * h * 0.05)), hue = '#ffd400', edge = 'rgba(0,0,0,.75)', [a, b] = o.rims.map(xy), m = xy(o.mid), t = xy(o.waist);
  const line = (p, q, sure) => { g.globalAlpha = sure ? 1 : 0.4; for (const [c, k] of [[edge, r * 1.05], [hue, r * 0.55]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); } };
  const dot = (q, sure) => { g.globalAlpha = sure ? 1 : 0.4; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fillStyle = hue; g.fill(); g.strokeStyle = edge; g.lineWidth = r * 0.33; g.stroke(); };
  line(t, m, o.trim); line(a, b, o.sure); dot(t, o.trim); dot(a, o.sure); dot(b, o.sure); o.hips.forEach(q => dot(xy(q), true)); g.globalAlpha = 1;
}
function sketch(pic, p, o) {
  const c = $('#bC'), s = Math.min(1, 640 / Math.max(pic.width, pic.height)), w = Math.round(pic.width * s), h = Math.round(pic.height * s);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'); g.drawImage(pic, 0, 0, w, h); if (!p) return;
  g.lineWidth = Math.max(3, w / 110); g.lineCap = 'round'; g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#b8432f';
  for (const [a, b] of LINES) { if (p[a][3] < 0.4 || p[b][3] < 0.4) continue; g.beginPath(); g.moveTo(p[a][0] * w, p[a][1] * h); g.lineTo(p[b][0] * w, p[b][1] * h); g.stroke(); }
  if (o) waistline(g, o, w, h);
}
$('#cGo').onclick = async () => {
  const s = src, stop = { now: false }; s.bye();
  $('#bBar').style.width = '0'; $('#bMsg').textContent = (await ready()) ? '준비하는 중' : '처음 한 번만 필요한 파일을 받는 중';
  const g = $('#bC'); g.width = g.width;
  back = () => { stop.now = true; }; go('busy'); awake(true);
  $('#bStop').onclick = leave;
  let t0 = 0, spots = 0;
  /* 첫 장면과 화면이 바뀐 장면에서 자리를 잡아 줄 때까지 기다렸다가 이어 읽습니다. */
  const spot = async pic => { const w = performance.now(); go('spot'); const r = await Spot.ask(pic, spots++ > 0); if (stop.now) return null; go('busy'); if (t0) t0 += performance.now() - w; else $('#bMsg').textContent = (await ready()) ? '준비하는 중' : '처음 한 번만 필요한 파일을 받는 중'; return r; };
  try {
    const wide = {}, raw = await read(s.file, s.a, s.b, s.fps, (i, n, pic, p, m) => {
      if (stop.now) return;
      if (i === 1) t0 = performance.now();
      const left = i > 5 ? ((performance.now() - t0) / (i - 1)) * (n - i) / 1000 : 0;
      $('#bBar').style.width = `${(i / n) * 100}%`; sketch(pic, p, girdle(p, m, pic.width / pic.height, wide));
      $('#bMsg').textContent = `${Math.round((i / n) * 100)}%` + (left > 1 ? ` · ${left > 90 ? Math.round(left / 60) + '분' : Math.ceil(left / 5) * 5 + '초'}쯤 남았습니다` : '');
    }, stop, s.part ? spot : null);
    if (!raw || stop.now) return;
    const clip = solve(raw);
    if (!clip) {
      leave(); if (s.part) setTimeout(() => ask('<h2>사람을 찾지 못했습니다</h2><p>관절을 사람에 더 가깝게 맞춰 다시 해 주세요.</p>', [{ label: '확인', cls: 'pri' }]), 60);
      else setTimeout(async () => { if (await ask('<h2>사람을 찾지 못했습니다</h2><p>첫 화면에서 관절을 직접 짚어 주세요. 그러면 따라갈 수 있습니다.</p>', [{ label: '닫기' }, { label: '직접 짚기', cls: 'pri', val: 1 }])) again(s); }, 60);
      return;
    }
    const d = new Date(), name = `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    if (clip.legs) hips(raw, clip);
    const item = { id: uid(), name, made: Date.now(), from: s.a, clip, thumb: raw.thumb };
    let saved = true; try { await Store.put(item); if (s.file.size < 3e8) await Store.putVideo(item.id, s.file); } catch (e) { console.warn(e); saved = false; }
    await open(item, s.file);
    if (!saved) toast('저장 공간이 모자라 이번에만 볼 수 있습니다.', 'err');
    else if (s.part && !raw.marks.length) toast('화면 밖의 몸은 짐작한 자세입니다');
    else if (clip.body < 0.85) toast('놓친 장면이 많습니다', '', { label: '직접 짚기', fn: () => { if (now && now.c === item) { spare = () => again(s); leave(); } } });
    else if (!clip.legs) toast('다리가 화면 밖이라 서 있는 자세로 두었습니다');
    else if (clip.hands < 0.35) toast('손이 잘 안 보여서 손 모양은 짐작한 부분이 많습니다');
  } catch (e) {
    console.error(e); if (stop.now) return; leave();
    const net = !navigator.onLine || /fetch|import|40\d|50\d|network/i.test(String(e && e.message));
    setTimeout(() => ask(`<h2>움직임을 읽지 못했습니다</h2><p>${net ? '필요한 파일을 받지 못했습니다. 인터넷을 확인하고 다시 해 주세요.' : '다른 영상을 고르거나 구간을 줄여서 다시 해 주세요.'}</p>`, [{ label: '확인', cls: 'pri' }]), 60);
  } finally { awake(false); }
};

/* 같은 영상과 구간으로 구간 고르기를 다시 엽니다. */
function again(s) { cut(s.file, { ...s, part: true }); }
let spare = null;

/* ---------- 보기 ---------- */
const V = $('#vV'); let now = null;
async function open(c, file) {
  const me = now = { c, t: 0, playing: false, dur: (c.clip.n - 1) / c.clip.fps, url: null };
  const bye = () => { if (now === me) now = null; V.pause(); V.removeAttribute('src'); V.load(); if (me.url) URL.revokeObjectURL(me.url); Stage.hide(); awake(false); };
  if (back) { back = bye; go('view'); } else enter('view', bye);
  $('#vName').textContent = c.name; $('#vPos').max = me.dur; seg($('#vRate'), S.rate); seg($('#vYaw'), 0); $('#vHipL').hidden = !c.clip.hip; hip(c.hip ?? 1);
  mine = await Store.chars(); if (now !== me) return; if (![...CHARS, ...mine].some(c => c.id === S.who)) { S.who = CHARS[0].id; saveS(); }
  $('#vWho').innerHTML = [...CHARS, ...mine].map(c => `<button data-v="${esc(c.id)}">${esc(c.name)}</button>`).join(''); seg($('#vWho'), S.who); const on = $('#vWho .on'); if (on) $('#vWho').scrollLeft = on.offsetLeft - 40;
  const wait = document.createElement('p'); wait.className = 'wait dim'; wait.textContent = '캐릭터를 불러오는 중'; $('#stage').append(wait);
  const blob = file || (await Store.video(c.id)); if (now !== me) { wait.remove(); return; }
  me.has = !!blob; $('#vPip').hidden = $('#vSnd').hidden = !blob; pip();
  if (blob) { me.url = URL.createObjectURL(blob); V.src = me.url; V.muted = !!S.mute; V.playbackRate = S.rate; V.currentTime = c.from; V.onerror = () => { if (now === me && me.has) { me.has = false; pip(); } }; }
  snd();
  try { await Stage.use(S.who); } catch (e) { console.error(e); wait.textContent = '캐릭터를 불러오지 못했습니다. 인터넷을 확인해 주세요.'; return; }
  wait.remove(); if (now !== me) return;
  Stage.clock = tick; Stage.onTurn = () => seg($('#vYaw'), ''); Stage.show($('#sBox'), dress(c)); Stage.canvas.setAttribute('aria-label', '움직임을 따라 하는 캐릭터');
  play(true);
}
/* 골반 막대와 직접 고친 것을 입힌 동작 */
const dress = c => ({ ...swing(c.clip, c.hip ?? 1), fix: c.fix });
/* 직접 고치기: 보기 화면 안에서 켜고 끕니다. */
function fixing(on) {
  $('#view').classList.toggle('fixing', on); $('#view').classList.toggle('pair', on && now.has); $('#vName').textContent = on ? '고치기' : now.c.name;
  if (on) { history.pushState({ fix: 1 }, ''); $('#pip').classList.toggle('off', !now.has); Stage.aside(0); Fix.open(now); } else { Fix.close(); pip(); }
}
Fix.stop = () => { if (now && now.playing) play(false); }; Fix.seek = t => { $('#vPos').value = t; if (now.has) V.currentTime = now.c.from + t; };
$('#vFix').onclick = () => { if (now && Stage.canvas && Stage.canvas.isConnected) fixing(true); };
/* 소리와 움직임이 맞도록 영상의 시각을 기준으로 삼고, 영상이 없으면 스스로 셉니다. */
function tick(dt) {
  const m = now; if (!m) return 0;
  if (m.playing) {
    m.t += dt * S.rate;
    if (m.has && V.readyState >= 2 && !V.seeking) { const r = V.currentTime - m.c.from; if (Math.abs(r - m.t) > 0.12) m.t = r; else m.t += (r - m.t) * 0.12; }
    if (m.t >= m.dur) { m.t = 0; if (m.has) { V.currentTime = m.c.from; if (V.paused) V.play().catch(() => {}); } }
    if (m.t < 0) m.t = 0;
    if (document.activeElement !== $('#vPos') || !m.drag) $('#vPos').value = m.t;
  }
  $('#vT').textContent = `${tc(m.t)}`; if (Fix.on) Fix.view();
  return m.t;
}
function play(on) {
  const m = now; if (!m) return; const was = m.playing; m.playing = on; awake(on);
  if (m.has) { if (on) V.play().catch(() => { if (now === m && !V.muted) { V.muted = true; V.play().then(snd, () => { play(false); }); } }); else V.pause(); }
  if (Fix.on && was !== on) { if (!on) Fix.seek(m.t = Math.round(m.t * m.c.clip.fps) / m.c.clip.fps); Fix.tick(); }
  const b = $('#vPlay'); b.innerHTML = ic(on ? 'pause' : 'play'); b.setAttribute('aria-label', on ? '멈춤' : '재생');
}
function pip() { const on = !!(now && now.has && S.pip); $('#pip').classList.toggle('off', !on); const b = $('#vPip'); b.innerHTML = ic('film'); b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); aside(); }
const aside = () => { const e = $('#pip'), W = $('#stage').clientWidth; Stage.aside(e.classList.contains('off') || W > 700 ? 0 : e.offsetWidth * 0.45); };
V.addEventListener('loadedmetadata', () => { if (!Fix.on) aside(); });
function snd() { const b = $('#vSnd'); b.innerHTML = ic(V.muted ? 'volume-x' : 'volume-2'); b.setAttribute('aria-label', V.muted ? '소리 켜기' : '소리 끄기'); }
$('#vBack').onclick = () => { if (Fix.on) history.back(); else leave(); }; $('#vPlay').onclick = () => play(!now.playing);
$('#vPip').onclick = () => { S.pip = !S.pip; saveS(); pip(); };
$('#vSnd').onclick = () => { V.muted = !V.muted; S.mute = V.muted; saveS(); snd(); };
$('#vPos').onpointerdown = () => { if (now) now.drag = true; }; window.addEventListener('pointerup', () => { if (now) now.drag = false; });
$('#vPos').oninput = e => { const m = now; if (!m) return; play(false); m.t = +e.target.value; if (m.has) V.currentTime = m.c.from + m.t; Fix.tick(); };
$('#vRate').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.rate = +b.dataset.v; saveS(); V.playbackRate = S.rate; seg($('#vRate'), S.rate); };
$('#vYaw').onclick = e => { const b = e.target.closest('button'); if (!b) return; Stage.view(+b.dataset.v); seg($('#vYaw'), b.dataset.v); };
/* 골반 움직임: 100%가 영상대로입니다. 고른 값은 동작마다 남깁니다. */
const hip = v => { const e = $('#vHip'); e.value = v; $('#vHipN').textContent = `${Math.round(v * 100)}%`; e.style.setProperty('--from', Math.min(v, 1) * 50 + '%'); e.style.setProperty('--to', Math.max(v, 1) * 50 + '%'); };
$('#vHip').oninput = e => { if (!now) return; let v = +e.target.value; if (Math.abs(v - 1) < 0.04) v = 1; now.c.hip = v; hip(v); Stage.motion(dress(now.c)); };
$('#vHip').onchange = () => { if (now) Store.put(now.c).catch(() => {}); };
$('#vWho').onclick = async e => { const b = e.target.closest('button'); if (!b || b.dataset.v === S.who) return; const old = S.who; S.who = b.dataset.v; seg($('#vWho'), S.who); try { await Stage.use(S.who); saveS(); } catch (x) { S.who = old; seg($('#vWho'), old); toast('캐릭터를 불러오지 못했습니다.', 'err'); } };
document.addEventListener('visibilitychange', () => { if (document.hidden && now && now.playing) play(false); });
document.addEventListener('keydown', e => { if (e.code === 'Space' && now && !$('#view').hidden && !/BUTTON|INPUT/.test(e.target.tagName)) { e.preventDefault(); play(!now.playing); } });

/* ---------- 영상으로 저장 ---------- */
let filming = null;
$('#vFilm').innerHTML = ic('download') + '영상으로 저장';
$('#vFilm').onclick = () => {
  const m = now; if (!m || !Stage.canvas) return; play(false); const F = Object.assign({ shape: 'tall', back: 'floor', side: 1080, pip: false, audio: true }, S.film);
  const row = (id, t, l) => `<div class="field"><span>${t}</span><div class="seg" id="${id}">${l.map(([v, n]) => `<button data-v="${v}">${n}</button>`).join('')}</div></div>`, sw = (id, t, s, on) => `<div class="row-set"><div class="grow"><b class="one">${t}</b><span class="dim one">${s}</span></div><label class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} aria-label="${t}"><i></i></label></div>`;
  Sheet.open('영상으로 저장', row('fShape', '모양', [['tall', '세로'], ['square', '정사각형'], ['wide', '가로']]) + row('fBack', '배경', [['floor', '회색'], ['white', '흰색'], ['green', '초록색']]) + row('fSide', '화질', [[720, '보통'], [1080, '선명하게']])
    + (m.has ? sw('fPip', '원본 영상 넣기', '왼쪽 위에 작게 보입니다', F.pip) + sw('fSnd', '소리 넣기', '원본 영상의 소리를 씁니다', F.audio) : '') + '<p class="dim">지금 보고 있는 각도 그대로 저장합니다.</p><button class="btn pri lg wide" id="fGo">영상 만들기</button>', box => {
    for (const [id, k] of [['fShape', 'shape'], ['fBack', 'back'], ['fSide', 'side']]) { const s = $('#' + id, box); seg(s, F[k]); s.onclick = e => { const b = e.target.closest('button'); if (b) { F[k] = k === 'side' ? +b.dataset.v : b.dataset.v; seg(s, F[k]); } }; }
    $('#fGo', box).onclick = () => { if (m.has) { F.pip = $('#fPip', box).checked; F.audio = $('#fSnd', box).checked; } S.film = F; saveS(); Sheet.close(); shoot(m, F); };
  });
};
async function shoot(m, F) {
  const job = filming = { stop: { now: false }, end: null }, box = $('#bC'); history.pushState({ film: 1 }, ''); go('busy'); awake(true);
  $('#bT').textContent = '영상 만드는 중'; $('#bBar').style.width = '0'; $('#bMsg').textContent = '준비하는 중'; box.width = box.width; $('#bStop').onclick = () => history.back();
  let cam = null, t0 = 0, r = null, err = null;
  try {
    await nap(60); const blob = m.has ? await fetch(m.url).then(x => x.blob()) : null;
    r = await film({ dur: m.dur, from: m.c.from, blob, side: F.side, shape: F.shape, back: F.back, pip: F.pip && m.has, audio: F.audio && m.has, stop: job.stop,
      draw(t, dt, w, h) { if (!cam) cam = Stage.film(w, h, F.back !== 'green', F.pip && m.has && F.shape === 'tall' ? 0.08 : 0); return cam.draw(t, dt); },
      step(i, n, cv) {
        if (i === 1) t0 = performance.now(); if (i % 3 && i < n) return; const s = Math.min(1, 640 / Math.max(cv.width, cv.height)), w = Math.round(cv.width * s), h = Math.round(cv.height * s); if (box.width !== w || box.height !== h) { box.width = w; box.height = h; } box.getContext('2d').drawImage(cv, 0, 0, w, h);
        const left = i > 8 ? ((performance.now() - t0) / (i - 1)) * (n - i) / 1000 : 0; $('#bBar').style.width = `${(i / n) * 100}%`; $('#bMsg').textContent = `${Math.round((i / n) * 100)}%` + (left > 1 ? ` · ${left > 90 ? Math.round(left / 60) + '분' : Math.ceil(left / 5) * 5 + '초'}쯤 남았습니다` : '');
      } });
  } catch (e) { console.error(e); err = e; }
  if (cam) cam.end(); awake(false); $('#bT').textContent = '움직임 읽는 중';
  if (job.stop.now) { if (now === m) Stage.resume(); return; }
  job.end = () => { Stage.resume(); if (err) ask(`<h2>영상을 만들지 못했습니다</h2><p>${esc(err.say || '화질을 보통으로 바꾸거나 더 짧은 동작으로 다시 해 주세요.')}</p>`, [{ label: '확인', cls: 'pri' }]); else if (r) done(m, r); };
  history.back();
}
function done(m, r) {
  const name = `따라쟁이 ${m.c.name}`.replace(/[\\/:*?"<>|]/g, '.'), file = new File([r.blob], name + '.mp4', { type: 'video/mp4' }), url = URL.createObjectURL(r.blob), can = navigator.canShare && navigator.canShare({ files: [file] });
  Sheet.open('영상이 만들어졌습니다', `<video class="made-v" src="${url}" controls playsinline loop></video><button class="btn pri lg wide" id="dSave">${ic('download')}기기에 저장</button>${can ? `<button class="btn lg wide" id="dSend">${ic('share-2')}다른 앱으로 보내기</button>` : ''}${r.silent ? '<p class="dim">이 브라우저에서는 소리를 넣지 못했습니다.</p>' : ''}`, box => {
    $('#dSave', box).onclick = () => { const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove(); toast('다운로드 폴더에 저장했습니다'); };
    const s = $('#dSend', box); if (s) s.onclick = async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e && e.name !== 'AbortError') toast('보내지 못했습니다. 기기에 저장을 눌러 주세요.', 'err'); } };
  });
}

/* ---------- 설정 ---------- */
$('#hSet').onclick = () => Sheet.open('설정', `${isPC() || isStandalone() ? '' : `<div class="row-set"><div class="grow"><b class="one">자동 전체화면</b><span class="dim one">화면을 누르면 전체화면으로 바꿉니다</span></div><label class="switch"><input type="checkbox" id="sFS" ${S.autoFS ? 'checked' : ''} aria-label="자동 전체화면"><i></i></label></div>`}
  ${isStandalone() ? '' : '<button class="btn wide" id="sInst">홈 화면에 설치하기</button>'}
  <div class="info"><h3>영상과 사진</h3><p class="dim">영상은 이 기기 안에서만 읽고 저장하며, 밖으로 보내지 않습니다. 사진도 마찬가지입니다. 다른 사람이 나온 영상과 사진은 허락을 받고, 다른 사람이 만든 3D 캐릭터는 이용 조건을 확인하고 써 주세요.</p></div>
  <div class="info"><h3>쓰인 공개 자료</h3><p class="dim">캐릭터: pixiv VRoid Project의 AvatarSample_A, HairSample_Male을 고친 것<br>움직임 읽기: MediaPipe (Apache-2.0)<br>영상 풀기: Mediabunny (MPL-2.0)<br>3D 화면: three.js, three-vrm (MIT)<br>아이콘: Lucide (ISC)</p></div>`, box => {
  const f = $('#sFS', box); if (f) f.onchange = () => { S.autoFS = f.checked; saveS(); };
  const i = $('#sInst', box); if (i) i.onclick = () => { Sheet.close(); installSheet(); };
});
$('#hSet').innerHTML = ic('settings'); $('#cBack').innerHTML = $('#vBack').innerHTML = ic('chevron-left'); $('#hPick .i').innerHTML = ic('film');
$('#hFS').onclick = FS.toggle; $('#bFs').onclick = FS.toggle; $('#bInst').onclick = installSheet; $('#bLater').onclick = () => { S.installDismissed = true; saveS(); paintInstall(); };
paintInstall(); go('home'); home();
