'use strict';
/* 수어 영상 불러오기.
   지금은 국립국어원 한국수어사전 영상을 그대로(바꾸지 않고) 보여 줍니다.
   나중에 센터에서 찍은 영상으로 바꿀 때는 js/center-videos.js 의 CENTER_VIDEOS 에 { '낱말': 'videos/파일.mp4' } 를 넣으면
   그 낱말만 센터 영상으로 나옵니다. */
const SLDICT = 'https://sldict.korean.go.kr/multimedia/multimedia_files/convert/';
const Video = {
  src(it) { return (typeof CENTER_VIDEOS !== 'undefined' && CENTER_VIDEOS[it.w]) || SLDICT + it.v + '_700X466.mp4'; },
  poster(it) { return (typeof CENTER_VIDEOS !== 'undefined' && CENTER_VIDEOS[it.w]) ? '' : SLDICT + it.v + '_215X161.jpg'; },
  credit(it) { return (typeof CENTER_VIDEOS !== 'undefined' && CENTER_VIDEOS[it.w]) ? '' : '국립국어원 한국수어사전'; }
};

/* 영상 칸 하나. 한 낱말을 되풀이해서 보여 주거나, 여러 낱말을 차례로 이어서 보여 줍니다. */
function makePlayer(host, opts) {
  opts = opts || {};
  host.classList.add('pl');
  host.innerHTML = `<div class="pl-box"><video class="pl-v" playsinline muted preload="auto"></video><video class="pl-v" playsinline muted preload="auto"></video>
    <span class="pl-credit"></span><div class="pl-msg" hidden><span>영상을 불러오지 못했어요</span><button class="btn sm" type="button">다시 불러오기</button></div>
    <div class="pl-steps" hidden></div></div>
    <div class="pl-bar"><button class="btn sm pl-again" type="button">${ic('rotate-ccw')}<span>다시 보기</span></button>
    <button class="btn sm pl-slow" type="button" aria-pressed="false">${ic('turtle')}<span>천천히</span></button></div>`;
  const vs = $$('video', host), msg = $('.pl-msg', host), steps = $('.pl-steps', host), credit = $('.pl-credit', host);
  const slowBtn = $('.pl-slow', host);
  let list = [], seq = false, idx = 0, cur = 0, slow = !!S.slow, onEnd = null, dead = false;
  const rate = () => (slow ? 0.6 : 1);
  function paintSlow() { slowBtn.classList.toggle('on', slow); slowBtn.setAttribute('aria-pressed', String(slow)); vs.forEach(v => { v.playbackRate = rate(); }); }
  function load(v, it) { v.poster = Video.poster(it); v.src = Video.src(it); v.load(); }
  function show(i) {
    const it = list[i]; if (!it) return;
    const v = vs[cur], other = vs[1 - cur];
    if (v.dataset.w !== it.w) { load(v, it); v.dataset.w = it.w; } else if (seq) { try { v.currentTime = 0; } catch (e) {} }
    v.loop = !seq; v.playbackRate = rate(); v.classList.add('on'); other.classList.remove('on');
    credit.textContent = Video.credit(it);
    msg.hidden = true;
    const p = v.play(); if (p && p.catch) p.catch(() => {});
    if (seq) {
      $$('i', steps).forEach((d, k) => { d.className = k < i ? 'done' : k === i ? 'cur' : ''; });
      const nx = list[i + 1];
      if (nx && other.dataset.w !== nx.w) { load(other, nx); other.dataset.w = nx.w; }
    }
  }
  vs.forEach((v, k) => {
    v.addEventListener('ended', () => {
      if (dead || k !== cur || !seq) return;
      if (idx < list.length - 1) { idx++; cur = 1 - cur; show(idx); }
      else { $$('i', steps).forEach(d => { d.className = 'done'; }); if (onEnd) onEnd(); }
    });
    v.addEventListener('error', () => { if (k === cur && !dead) msg.hidden = false; });
    v.addEventListener('ratechange', () => { if (Math.abs(v.playbackRate - rate()) > 0.01) v.playbackRate = rate(); });
  });
  $('.btn', msg).onclick = () => { vs.forEach(v => { v.dataset.w = ''; }); start(); };
  function start() { idx = 0; cur = 0; vs[1].classList.remove('on'); show(0); }
  $('.pl-again', host).onclick = start;
  slowBtn.onclick = () => { slow = !slow; paintSlow(); };
  paintSlow();
  return {
    play(items, o) {
      o = o || {}; list = items.filter(Boolean); seq = list.length > 1 || !!o.seq; onEnd = o.onEnd || null;
      steps.hidden = !seq || list.length < 2;
      steps.innerHTML = list.map(() => '<i></i>').join('');
      vs.forEach(v => { v.dataset.w = ''; });
      if (list.length) start();
    },
    pause() { vs.forEach(v => { try { v.pause(); } catch (e) {} }); },
    destroy() { dead = true; vs.forEach(v => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }); host.innerHTML = ''; }
  };
}
