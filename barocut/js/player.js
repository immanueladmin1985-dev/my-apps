'use strict';
/* 미리 보기 재생기: 클립마다 <video>를 번갈아 쓰며 캔버스에 그립니다. 소리는 Web Audio로 크기·서서히를 맞춥니다. */
const Player = (() => {
  let P = null, M = {}, cv = null, g = null;
  let t = 0, playing = false, baseT = 0, basePerf = 0, raf = 0, dirty = false;
  let actx = null, master = null, voiceIn = null, voiceOn = null;
  const pool = [];
  const mpool = {};
  let holder = null, lastSrc = null, lastCid = '';
  /* 멈춰 있을 때 보여 줄 그림: 휴대폰은 쉬고 있는 <video>를 검게 그릴 때가 있어서, 파일에서 그 장면을 직접 꺼내 둡니다. */
  let still = { key: '', img: null }, stillWant = '', stillTimer = 0, stillJob = 0, mediaMod = null;
  const listeners = { time: [], state: [], draw: [] };
  const emit = (k, v) => listeners[k].forEach(f => { try { f(v); } catch (e) { console.warn(e); } });

  function init(canvas) {
    cv = canvas; g = cv.getContext('2d');
    holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:0.01;pointer-events:none;z-index:-1';
    document.body.appendChild(holder);
    document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
  }
  function on(k, f) { listeners[k].push(f); }
  function setProject(p, m) {
    pause(); P = p; M = m; t = 0; lastSrc = null; lastCid = ''; still = { key: '', img: null }; stillWant = '';
    pool.forEach(e => { e.cid = ''; });
    Object.keys(mpool).forEach(k => { mpool[k].a.pause(); });
    kick();
  }
  function audioCtx() {
    if (actx) { if (actx.state === 'suspended') actx.resume().catch(() => {}); return actx; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      actx = new AC(); master = actx.createGain(); master.connect(actx.destination);
      voiceIn = actx.createGain();
      pool.forEach(connectEl); Object.values(mpool).forEach(connectMusic);
      applyVoice();
    } catch (e) { actx = null; }
    return actx;
  }
  /* 말소리 또렷하게: 낮은 웅웅거림을 자르고 큰 소리와 작은 소리 차이를 줄임 (내보내기와 같은 설정) */
  function applyVoice() {
    if (!actx) return;
    const want = !!(P && P.aud && P.aud.voice);
    if (voiceOn === want) return;
    try { voiceIn.disconnect(); } catch (e) {}
    if (want) {
      const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
      const pk = actx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 3000; pk.gain.value = 3; pk.Q.value = 0.8;
      const cp = actx.createDynamicsCompressor(); cp.threshold.value = -24; cp.ratio.value = 3; cp.attack.value = 0.01; cp.release.value = 0.2;
      const mk = actx.createGain(); mk.gain.value = 1.4;
      voiceIn.connect(hp); hp.connect(pk); pk.connect(cp); cp.connect(mk); mk.connect(master);
    } else voiceIn.connect(master);
    voiceOn = want;
  }
  function connectEl(e) {
    if (!actx || e.node) return;
    try { e.node = actx.createMediaElementSource(e.v); e.gain = actx.createGain(); e.node.connect(e.gain); e.gain.connect(voiceIn); } catch (err) { e.node = null; }
  }
  function connectMusic(e) {
    if (!actx || e.node) return;
    try { e.node = actx.createMediaElementSource(e.a); e.gain = actx.createGain(); e.node.connect(e.gain); e.gain.connect(master); } catch (err) { e.node = null; }
  }

  /* 클립용 영상 요소 고르기 (지금 것과 다음 것은 빼고 재활용) */
  function elFor(c, keep) {
    let e = pool.find(x => x.cid === c.id);
    if (e) return e;
    const m = M[c.mid]; if (!m || !m.url) return null;
    e = pool.find(x => !keep.includes(x.cid) && x.mid === c.mid) || pool.find(x => !keep.includes(x.cid));
    if (!e && pool.length < 3) {
      const v = document.createElement('video');
      v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.muted = false;
      holder.appendChild(v);
      e = { v, mid: '', cid: '', node: null, gain: null, want: -1 };
      v.addEventListener('seeked', () => { if (e.want >= 0 && Math.abs(v.currentTime - e.want) > 0.05 && !playing) { const w = e.want; e.want = -1; v.currentTime = w; return; } e.want = -1; kick(); });
      v.addEventListener('loadeddata', kick);
      v.addEventListener('loadedmetadata', () => { if (e.want >= 0) { v.currentTime = e.want; } });
      pool.push(e); connectEl(e);
    }
    if (!e) e = pool.find(x => x.cid !== keep[0]) || pool[0];
    try { e.v.pause(); } catch (err) {}
    if (e.mid !== c.mid || e.v.error || !e.v.getAttribute('src')) { e.v.src = m.url; e.mid = c.mid; }
    e.cid = c.id; e.want = -1;
    return e;
  }
  function seekEl(e, s) {
    const v = e.v;
    if (v.readyState < 1) { e.want = s; return; }
    if (v.seeking) { e.want = s; return; }
    if (Math.abs(v.currentTime - s) < 0.01 && v.readyState >= 2) { kick(); return; }
    e.want = -1; v.currentTime = s;
  }
  function clipGain(c, local) {
    if (c.mute) return 0;
    let k = c.vol == null ? 1 : c.vol;
    if (c.fin > 0) k *= clamp((local - c.in) / c.fin, 0, 1);
    if (c.fout > 0) k *= clamp((c.out - local) / c.fout, 0, 1);
    return k;
  }
  function setGain(e, k) {
    if (e.gain) { e.gain.gain.value = k; e.v.volume = 1; }
    else e.v.volume = clamp(k, 0, 1);
  }

  /* 배경 음악 맞추기 */
  function musicAt(time, run) {
    for (const mu of (P && P.music) || []) {
      const len = mu.out - mu.in, act = time >= mu.t0 && time < mu.t0 + len;
      let e = mpool[mu.id];
      if (!act) { if (e && !e.a.paused) e.a.pause(); continue; }
      const m = M[mu.mid]; if (!m || !m.url) continue;
      if (!e) {
        const a = new Audio(); a.preload = 'auto'; a.src = m.url;
        e = mpool[mu.id] = { a, node: null, gain: null, mid: mu.mid }; connectMusic(e);
      }
      const local = mu.in + (time - mu.t0);
      let k = mu.vol == null ? 0.5 : mu.vol;
      if (mu.fin > 0) k *= clamp((local - mu.in) / mu.fin, 0, 1);
      if (mu.fout > 0) k *= clamp((mu.out - local) / mu.fout, 0, 1);
      if (e.gain) e.gain.gain.value = k; else e.a.volume = clamp(k, 0, 1);
      if (run) {
        if (Math.abs(e.a.currentTime - local) > 0.3) e.a.currentTime = local;
        if (e.a.paused) e.a.play().catch(() => {});
      } else if (!e.a.paused) e.a.pause();
    }
    Object.keys(mpool).forEach(id => { if (!(P.music || []).some(x => x.id === id)) { mpool[id].a.pause(); } });
  }

  function cur() { return P ? Render.clipAt(P, t) : null; }
  const stillKey = at => at.c.mid + '@' + at.local.toFixed(2);
  function wantStill(at) {
    if (playing || !at) return;
    const m = M[at.c.mid]; if (!m || m.kind !== 'video' || m.missing || !m.blob) return;
    const key = stillKey(at);
    if (still.key === key || stillWant === key) return;
    stillWant = key; clearTimeout(stillTimer);
    const local = at.local;
    stillTimer = setTimeout(async () => {
      const job = ++stillJob;
      try {
        mediaMod = mediaMod || await import('./media.mjs?v=6');
        const side = Math.max(cv.width, cv.height) || 1280;
        for await (const f of mediaMod.frames(m, [local], side)) {
          if (job !== stillJob || !f) break;
          const w = f.videoWidth || f.width, h = f.videoHeight || f.height; if (!w || !h) break;
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          c.getContext('2d').drawImage(f, 0, 0, w, h);
          still = { key, img: c }; kick();
        }
      } catch (e) { console.warn('still', e); }
      if (stillWant === key) stillWant = '';
    }, 80);
  }
  function srcFor(at) {
    if (!at) return null;
    const m = M[at.c.mid]; if (!m) return null;
    if (m.kind === 'image') return m.img || null;
    if (!playing && still.img && still.key === stillKey(at)) return still.img;
    const e = pool.find(x => x.cid === at.c.id);
    if (e && e.v.readyState >= 2) return e.v;
    return at.c.id === lastCid ? lastSrc : null;
  }

  function step() {
    raf = 0;
    if (!P) return;
    const dur = Render.duration(P);
    const now = performance.now();
    if (playing) {
      let nt = baseT + (now - basePerf) / 1000;
      const at = Render.clipAt(P, Math.min(nt, dur));
      if (at && M[at.c.mid] && M[at.c.mid].kind === 'video') {
        const e = pool.find(x => x.cid === at.c.id);
        if (e && !e.v.paused && !e.v.seeking && e.v.readyState >= 3) {
          const vt = at.start + (e.v.currentTime - at.c.in) / (at.c.speed || 1);
          if (Math.abs(vt - nt) < 0.5 && vt >= at.start - 0.05) { nt = vt; baseT = nt; basePerf = now; }
        }
      }
      t = nt;
      if (t >= dur - 0.02) { t = dur; pause(); emit('time', t); return draw(); }
      drive(true);
      emit('time', t);
    }
    draw();
    if (playing) raf = requestAnimationFrame(step);
  }
  /* 지금 클립은 재생, 다음 클립은 미리 준비 */
  function drive(run) {
    const at = cur(); if (!at) return;
    const { L } = Render.layout(P), nx = L[at.i + 1];
    const keep = [at.c.id, nx ? nx.c.id : ''];
    const m = M[at.c.mid];
    if (m && m.kind === 'video') {
      const e = elFor(at.c, keep);
      if (e) {
        setGain(e, clipGain(at.c, at.local));
        e.v.playbackRate = at.c.speed || 1;
        if (run) {
          if (Math.abs(e.v.currentTime - at.local) > 0.35 && !e.v.seeking) e.v.currentTime = at.local;
          if (e.v.paused) e.v.play().catch(() => {});
        } else { if (!e.v.paused) e.v.pause(); seekEl(e, at.local); }
      }
    }
    pool.forEach(x => { if (x.cid !== at.c.id && !x.v.paused) x.v.pause(); });
    /* 다음 클립은 재생 중 1.5초 앞에서만 준비 (휴대폰은 동시에 풀 수 있는 영상 수가 적음) */
    if (run && nx && M[nx.c.mid] && M[nx.c.mid].kind === 'video' && nx.start - t < 1.5) {
      const e2 = elFor(nx.c, keep);
      if (e2 && e2.v.paused && Math.abs(e2.v.currentTime - nx.c.in) > 0.05 && !e2.v.seeking) seekEl(e2, nx.c.in);
    }
    musicAt(t, run);
  }
  function draw() {
    if (!g || !P) return;
    dirty = false;
    const at = cur();
    if (!playing) wantStill(at);
    const src = srcFor(at);
    if (src && at) { lastSrc = src; lastCid = at.c.id; }
    Render.draw(g, P, t, src, { at, still: !playing });
    emit('draw', t);
  }
  function kick() { dirty = true; if (!raf) raf = requestAnimationFrame(step); }

  function play() {
    if (!P || !P.clips.length) return;
    clearTimeout(idleT);
    const dur = Render.duration(P);
    if (t >= dur - 0.05) t = 0;
    audioCtx(); applyVoice();
    playing = true; baseT = t; basePerf = performance.now();
    drive(true); emit('state', true); kick();
  }
  /* 영상 요소를 모두 비워 휴대폰의 영상 풀기 장치를 돌려줌. 다시 필요하면 저절로 다시 엶 */
  let idleT = 0;
  function release() {
    clearTimeout(idleT);
    pool.forEach(e => {
      try { e.v.pause(); } catch (err) {}
      if (e.v.getAttribute('src')) { e.v.removeAttribute('src'); try { e.v.load(); } catch (err) {} }
      e.mid = ''; e.cid = ''; e.want = -1;
    });
    if (lastSrc && lastSrc.tagName === 'VIDEO') { lastSrc = null; lastCid = ''; }
  }
  /* 멈춘 채 2초가 지나고 멈춘 화면 그림이 준비되면 영상 요소를 비움 */
  function idleSoon() {
    clearTimeout(idleT);
    idleT = setTimeout(() => {
      if (playing || !P) return;
      const at = cur();
      if (!at || !M[at.c.mid] || M[at.c.mid].kind !== 'video' || (still.img && still.key === stillKey(at))) release();
      else idleSoon();
    }, 2000);
  }
  function pause() {
    playing = false; idleSoon();
    pool.forEach(x => { try { x.v.pause(); } catch (e) {} });
    Object.values(mpool).forEach(x => { try { x.a.pause(); } catch (e) {} });
    emit('state', false);
  }
  function seek(nt) {
    if (!P) return;
    t = clamp(nt, 0, Render.duration(P));
    if (playing) { baseT = t; basePerf = performance.now(); drive(true); }
    else { drive(false); idleSoon(); }
    emit('time', t); kick();
  }
  /* 원본 목록이 바뀌었을 때 (지운 클립 요소 비우기) */
  function refresh() {
    if (!P) return;
    pool.forEach(e => { if (e.cid && !P.clips.some(c => c.id === e.cid)) e.cid = ''; });
    applyVoice();
    if (!playing) drive(false);
    kick();
  }
  return {
    init, on, setProject, play, pause, seek, refresh, kick, audioCtx, release,
    swap(p) { P = p; refresh(); },
    toggle() { playing ? pause() : play(); },
    get t() { return t; }, get playing() { return playing; },
    canvas: () => cv
  };
})();
