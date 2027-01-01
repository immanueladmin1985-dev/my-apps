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

/* 수어 아바타(avatar/). 동작을 만들어 둔 낱말에서만, 단추를 누를 때 불러옵니다. */
const Avatar = {
  PEOPLE: { woman: '여자', man: '남자' },
  /* 설정에서 고른 아바타. 처음에는 여자입니다. 두 아바타는 뼈대와 크기가 같아 동작을 함께 씁니다. */
  who() { return S.person === 'man' ? 'man' : 'woman'; },
  /* 그림으로 만든 추리 게임과 여행 이야기 인물: 낱말 → avatar/cast/ 의 파일 이름 */
  /* 조수는 탐정 보조입니다. 쉬움 카드의 여덟 명은 카드 그림과 옷차림이 같고, 아저씨는 여행에만 나옵니다. 경찰 카드는 경찰관이 맡습니다. */
  CAST: { 조수: 'helper-1', 학생: 'student-1', 이웃: 'neighbor-1', 손님: 'granny-1', 아저씨: 'uncle-1', 선생님: 'teacher-1', 의사: 'doctor-1', 친구: 'friend-1', 환자: 'patient-1', 경찰: 'police-3', 요리사: 'cook-2', 화가: 'painter-2', 기자: 'reporter-2', 간호사: 'nurse-2', 사진사: 'photo-2', 미용사: 'hair-2', 가수: 'singer-2', 농부: 'farmer-2',
    '버스 기사': 'driver-3', '호텔 직원': 'hotel-3', 약사: 'pharm-3', 경찰관: 'police-3' },
  cast(w) { return Avatar.CAST[w] ? 'cast:' + Avatar.CAST[w] : ''; },
  has(it) { return !!it && typeof AVATAR_WORDS !== 'undefined' && AVATAR_WORDS.has(it.w); },
  file(it) { return it.v.split('/').pop(); },
  view: null,
  /* 보는 각도(도). 마지막에 고른 각도를 다음 낱말에도 쓰고, 앱을 다시 열면 앞에서부터 봅니다. */
  ANGLES: [[0, '앞', '', '앞에서 보기'], [-30, '오른쪽', ' 30°', '오른쪽 30도에서 보기'], [30, '왼쪽', ' 30°', '왼쪽 30도에서 보기']],
  angle: 0,
  /* 한 번 실패한 모듈 주소는 브라우저가 기억하므로, 다시 부를 때는 주소를 바꿉니다. */
  tries: 0,
  /* 두 칸을 나란히 볼 때 쓰는 둘째 화면(닮은 수어 찾기). 같은 파일을 주소만 달리해 한 벌 더 엽니다. */
  view2: null,
  load(slot) {
    if (slot) {
      if (!Avatar.view2) Avatar.view2 = import('../avatar/view.js?v=2' + (Avatar.tries ? '&r=' + Avatar.tries : '')).then(m => { if (typeof Master !== 'undefined') m.View.mine = Master.motion; Shot.views.push(m.View); return m.View; }).catch(e => { Avatar.view2 = null; Avatar.tries++; throw e; });
      return Avatar.view2;
    }
    if (!Avatar.view) Avatar.view = import('../avatar/view.js' + (Avatar.tries ? '?r=' + Avatar.tries : '')).then(m => { if (typeof Master !== 'undefined') m.View.mine = Master.motion; Shot.views.push(m.View); return m.View; }).catch(e => { Avatar.view = null; Avatar.tries++; throw e; });
    return Avatar.view;
  }
};

/* 영상 칸 하나. 한 낱말을 되풀이해서 보여 주거나, 여러 낱말을 차례로 이어서 보여 줍니다.
   opts.avatar 를 켠 칸에서는 아바타 동작이 있는 낱말에 영상·아바타를 바꿔 보는 단추가 나오고, 마지막에 고른 쪽을 다음 영상에도 씁니다.
   여러 낱말을 이어서 보여 줄 때는 낱말마다 모두 아바타 동작이 있을 때만 단추가 나옵니다(하나라도 없으면 영상으로만).
   opts.person 을 주면 고른 아바타 대신 그 인물이 나오고, 영상을 고른 적이 없으면 처음부터 아바타로 보여 줍니다(추리 게임의 증인).
   opts.first 를 켜면 고른 아바타라도 영상을 고른 적이 없을 때 처음부터 아바타로 보여 줍니다(여행 이야기).
   opts.slot 은 두 칸을 나란히 둘 때 둘째 칸에 1 을 줍니다.
   opts.bg 에 그림 주소를 주면 아바타 뒤에 흐릿하게 깝니다(여행 이야기의 장면).
   opts.quiz 는 문제 화면이라 아바타 설명 글에 낱말을 넣지 않습니다.
   opts.stay 는 지문자를 이어 할 때 글자마다 멈춰 보여 줄 장면 수입니다(1초에 30장면). 손이 잘 보이게 상반신만 크게 잡습니다. */
function makePlayer(host, opts) {
  opts = opts || {};
  host.classList.add('pl');
  host.innerHTML = `<div class="pl-box"><video class="pl-v" playsinline muted preload="auto"></video><video class="pl-v" playsinline muted preload="auto"></video>
    <span class="pl-load" hidden></span><span class="pl-credit"></span><div class="pl-msg" hidden><span>영상을 불러오지 못했어요</span><button class="btn sm" type="button">다시 불러오기</button></div>
    <div class="pl-steps" hidden></div>
    <div class="pl-kind" hidden role="group" aria-label="보는 방법"><button type="button" class="on" data-m="video" aria-pressed="true">영상</button><button type="button" data-m="avatar" aria-pressed="false">아바타</button></div>
    <button class="pl-near" type="button" aria-pressed="false" hidden>손 가까이</button>
    <div class="pl-ang" hidden role="group" aria-label="보는 각도">${Avatar.ANGLES.map(([d, n, x, l]) => `<button type="button" data-d="${d}" aria-label="${l}" aria-pressed="false">${n}<i>${x}</i></button>`).join('')}</div><span class="pl-tip" hidden>밀어서 돌리기</span></div>
    <div class="pl-bar"><button class="btn sm pl-again" type="button">${ic('rotate-ccw')}<span>다시 보기</span></button>
    <button class="btn sm pl-slow" type="button" aria-pressed="false">${ic('turtle')}<span>천천히</span></button></div>`;
  const vs = $$('video', host), msg = $('.pl-msg', host), steps = $('.pl-steps', host), credit = $('.pl-credit', host);
  const slowBtn = $('.pl-slow', host), spin = $('.pl-load', host);
  const kind = $('.pl-kind', host), near = $('.pl-near', host), tip = $('.pl-tip', host), ang = $('.pl-ang', host), box = $('.pl-box', host), me = {};
  if (opts.bg) { const g = document.createElement('i'); g.className = 'pl-bg'; g.style.backgroundImage = `url("${opts.bg}")`; box.append(g); }
  let av = false, view = null, avRun = 0, person = opts.person || '';
  /* 신고할 때(js/report.js) 지금 무엇을 보고 있었는지 묻습니다. */
  let shown = '';
  host.plNow = () => {
    if (dead || !list.length) return null;
    const i = av && view ? view.info : null;
    return { words: list.map(it => it.w), quiz: !!opts.quiz, who: av ? (shown || person || Avatar.who()) : 'video', at: i ? `${Math.round(i.t)}/${view.length}장면 ${Avatar.angle ? (Avatar.angle < 0 ? '오른쪽 30도' : '왼쪽 30도') : '앞'}` : `${vs[cur].currentTime.toFixed(1)}초`, slow };
  };
  me.back = () => { if (av && !dead) showAvatar(); };
  let list = [], seq = false, idx = 0, cur = 0, slow = !opts.noSlow && !!S.slow, onEnd = null, onStep = null, onDone = null, hold = null, dead = false, base = 1;
  const rate = () => (slow ? 0.6 : 1) * base;
  if (opts.noSlow) slowBtn.hidden = true;
  const paintAng = d => $$('button', ang).forEach(b => { const v = +b.dataset.d === d; b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); });
  function paintSlow() { slowBtn.classList.toggle('on', slow); slowBtn.setAttribute('aria-pressed', String(slow)); vs.forEach(v => { v.playbackRate = rate(); }); if (av && view) view.setSpeed(rate()); }
  /* 미리보기 그림(비율이 다름)은 쓰지 않고, 첫 장면이 준비되면 영상을 보여 줍니다. */
  function load(v, it) { v.classList.remove('rdy', 'old'); v.removeAttribute('poster'); v.src = Video.src(it); v.load(); }
  function paintLoad() { spin.hidden = dead || !msg.hidden || (av ? box.classList.contains('av-rdy') : vs[cur].classList.contains('rdy')); }
  function paintDots(i) { $$('i', steps).forEach((d, k) => { d.className = k < i ? 'done' : k === i ? 'cur' : ''; }); }
  /* 지금 몇째 낱말인지. onStep 을 받으면 낱말이 넘어갈 때마다, onDone 을 받으면 끝까지 다 했을 때 알려 줍니다. hold 는 끝난 뒤 잠깐 멈출 낱말들입니다. */
  function stepTo(i) { paintDots(i); if (i < list.length) { if (onStep) onStep(i); } else if (onDone) onDone(); }
  function show(i) {
    const it = list[i]; if (!it || av) return;
    const v = vs[cur], other = vs[1 - cur];
    if (v.dataset.w !== it.w) { load(v, it); v.dataset.w = it.w; } else if (seq) { try { v.currentTime = 0; } catch (e) {} }
    v.loop = !seq; v.playbackRate = rate(); v.classList.add('on');
    /* 다음 영상이 아직 준비 중이면 앞 영상을 잠깐 그대로 둬서 검은 화면이 번쩍이지 않게 합니다. */
    if (v.classList.contains('rdy')) other.classList.remove('on');
    credit.textContent = Video.credit(it);
    msg.hidden = true;
    paintLoad();
    const p = v.play(); if (p && p.catch) p.catch(() => {});
    if (seq) {
      stepTo(i);
      if (v.classList.contains('rdy')) preloadNext();
    }
  }
  /* 지금 영상이 준비된 뒤에 다음 영상을 미리 불러옵니다. */
  function preloadNext() {
    const nx = list[idx + 1], other = vs[1 - cur];
    if (seq && nx && other.dataset.w !== nx.w) { load(other, nx); other.dataset.w = nx.w; }
  }
  vs.forEach((v, k) => {
    v.addEventListener('ended', () => {
      if (dead || k !== cur || !seq) return;
      if (idx < list.length - 1) { idx++; cur = 1 - cur; show(idx); }
      else { stepTo(list.length); if (onEnd) onEnd(); }
    });
    const ready = () => { if (v.readyState >= 2) { v.classList.add('rdy'); if (k === cur && !dead) { vs[1 - k].classList.remove('on'); preloadNext(); } paintLoad(); } };
    v.addEventListener('loadeddata', ready);
    v.addEventListener('playing', ready);
    v.addEventListener('error', () => { if (k === cur && !dead && !av) fail('영상을'); });
    v.addEventListener('ratechange', () => { if (Math.abs(v.playbackRate - rate()) > 0.01) v.playbackRate = rate(); });
  });
  function fail(what) { $('span', msg).textContent = `${what} 불러오지 못했어요`; msg.hidden = false; paintLoad(); }
  $('.btn', msg).onclick = () => { if (av) { showAvatar(); return; } vs.forEach(v => { v.dataset.w = ''; }); start(); };
  /* ----- 아바타로 보기 ----- */
  function setKind(on) {
    if (on === av) return;
    av = on; avRun++; msg.hidden = true;
    $$('button', kind).forEach(b => { const v = (b.dataset.m === 'avatar') === av; b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); });
    box.classList.toggle('av', av); box.classList.toggle('cast', av && !!person); box.classList.remove('av-rdy');
    if (view) view.hide(me);
    near.hidden = true; near.classList.remove('on'); ang.hidden = true; tip.hidden = true;
    if (av) { vs.forEach(v => { try { v.pause(); } catch (e) {} }); credit.textContent = ''; showAvatar(); }
    else start();
  }
  async function showAvatar() {
    const n = ++avRun, its = list;
    msg.hidden = true; box.classList.remove('av-rdy'); paintLoad();
    try {
      const close = near.classList.contains('on');
      const v = await Avatar.load(opts.slot); if (n !== avRun || dead) return;
      view = v; view.setSpeed(rate()); view.setFlip(!!S.mirrorVid);
      const name = opts.quiz ? '수어를 하는 아바타' : `${its.map(x => x.w).join(' ')} 수어를 하는 아바타`, go = p => { shown = p; return view.show(box, me, p, its.map(Avatar.file), name, hold); };
      const mine = () => go(Avatar.who());
      /* 그림 인물을 열지 못하는 기기에서는 설정에서 고른 아바타가 대신 나옵니다. */
      const ok = await (person ? go(person).catch(e => { console.warn(e); person = ''; box.classList.remove('cast'); return n !== avRun || dead ? false : mine(); }) : mine());
      if (!ok || n !== avRun || dead) return;
      if (seq) { paintDots(0); view.onStep = k => { if (n !== avRun || dead) return; stepTo(k); if (k >= its.length && onEnd) onEnd(); }; }
      box.classList.toggle('cast', !!person);
      box.classList.add('av-rdy'); near.hidden = false; near.classList.toggle('on', close); near.setAttribute('aria-pressed', String(close)); if (close) view.setNear(true);
      ang.hidden = false; view.side(Avatar.angle); paintAng(Avatar.angle);
      tip.hidden = !!S.avTip; if (!S.avTip) setTimeout(() => { tip.hidden = true; }, 4000);
      view.onTurn = () => { paintAng(null); if (!S.avTip) { S.avTip = true; saveS(); } tip.hidden = true; };
      paintLoad();
    } catch (e) { if (n === avRun && !dead) fail('아바타를'); }
  }
  kind.onclick = e => { const b = e.target.closest('button'); if (!b) return; S.avView = b.dataset.m === 'avatar'; saveS(); setKind(S.avView); };
  near.onclick = () => { const v = !near.classList.contains('on'); near.classList.toggle('on', v); near.setAttribute('aria-pressed', String(v)); if (view) view.setNear(v); };
  ang.onclick = e => { const b = e.target.closest('button'); if (!b || !view) return; Avatar.angle = +b.dataset.d; view.side(Avatar.angle); paintAng(Avatar.angle); };
  /* keep: 앞 낱말의 영상이 나와 있으면, 새 영상이 준비될 때까지 그 장면을 흐리게 멈춰 두어 검은 화면이 번쩍이지 않게 합니다. */
  function start(keep) {
    idx = 0;
    if (keep === true && vs[cur].classList.contains('on') && vs[cur].classList.contains('rdy')) { vs[cur].classList.add('old'); try { vs[cur].pause(); } catch (e) {} cur = 1 - cur; vs[cur].classList.remove('old'); }
    else { cur = 0; vs[1].classList.remove('on'); vs.forEach(v => v.classList.remove('old')); }
    show(0);
  }
  $('.pl-again', host).onclick = () => { if (av) { if (view) { view.again(); view.side(Avatar.angle); paintAng(Avatar.angle); } } else start(); };
  slowBtn.onclick = () => { slow = !slow; paintSlow(); };
  paintSlow();
  return {
    play(items, o) {
      o = o || {}; const had = list.length > 0; if (o.person !== undefined) person = o.person;
      list = items.filter(Boolean); seq = list.length > 1 || !!o.seq; onEnd = o.onEnd || null; onStep = o.onStep || null; onDone = o.onDone || null; hold = o.hold || (opts.stay ? { stay: opts.stay } : null);
      steps.hidden = !seq || list.length < 2;
      steps.innerHTML = list.map(() => '<i></i>').join('');
      vs.forEach(v => { v.dataset.w = ''; });
      kind.hidden = !(opts.avatar && list.length && list.every(Avatar.has));
      box.classList.toggle('low', !kind.hidden && !steps.hidden);
      const want = !kind.hidden && (person || opts.first ? S.avView !== false : !!S.avView);
      if (want !== av) setKind(want);
      else if (av) showAvatar();
      else if (list.length) start(had);
    },
    pause() { vs.forEach(v => { try { v.pause(); } catch (e) {} }); },
    /* 여러 칸을 한 단추로 함께 움직일 때 씁니다. */
    mode(on) { if (!kind.hidden) setKind(on); },
    again() { $('.pl-again', host).click(); },
    slow(v) { slow = v; paintSlow(); },
    setRate(b) { base = b > 0 ? b : 1; paintSlow(); },
    destroy() { dead = true; avRun++; if (view) view.hide(me); vs.forEach(v => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }); host.plNow = null; host.innerHTML = ''; }
  };
}
