'use strict';
/* 컴퓨터 브라우저에서 화면만 볼 때 쓰는 흉내. 앱 안에서는 읽지 않는다 */
window.RecNative = (function () {
  const st = {}, S = { play: false, rec: false, pos: 0, t: 0, from: 0, a: -1, b: -1, stopAt: -1, count: 0 };
  const cb = (id, v, ms) => setTimeout(() => window.natCb(id, true, v), ms || 30);
  const pk = (n) => { let s = ''; for (let i = 0; i < n; i++) { const e = Math.max(0, Math.sin(i / 70) * 0.5 + 0.5) * (0.4 + 0.6 * Math.abs(Math.sin(i / 7.3) * Math.cos(i / 3.1))); s += String.fromCharCode(Math.round(30 + e * 170)); } return btoa(s); };
  const songs = {};
  const mk = (id, name, min) => { songs[id] = JSON.stringify({ v: 2, lyrics: '', key: 7, scale: 0, name, updated: Date.now() - min * 6e4, length: SR0 * 62, bpm: 92, beats: 4, nextId: 90, pending: null, proc: {}, master: { preset: '고르게', amount: 1, vol: 1 },
    srcs: { 'a1.wav': { frames: SR0 * 62, ch: 2, name: '반주' }, 'r1.wav': { frames: SR0 * 30, ch: 1, name: '팬플룻' }, 'r2.wav': { frames: SR0 * 16, ch: 1, name: '팬플룻 둘째' } },
    tracks: [{ id: 1, name: '팬플룻', color: 0, vol: 1, pan: 0, mute: false, solo: false, preset: '맑은 팬플룻', pid: 'f-clear', mix: 1, mod: false, chain: [{ u: 50, id: 'cut', on: true, v: { hpf: 170 } }, { u: 51, id: 'eq', on: true, v: { low: -1, lmid: -1.5, mid: 0.5, high: 1.5 } }, { u: 52, id: 'comp2', on: true, v: { th: -22 } }, { u: 53, id: 'verb', on: true, v: { mix: 0.24, kind: 1 } }], clean: null, tune: null, autos: [], clips: [{ id: 11, src: 'r1.wav', start: SR0 * 5, off: SR0, len: SR0 * 14, gain: 1, fi: 0, fo: SR0 * 2 }, { id: 12, src: 'r1.wav', start: SR0 * 22, off: SR0 * 16, len: SR0 * 13, gain: 1.2, fi: 0, fo: 0 }] },
      { id: 2, name: '팬플룻 둘째', color: 1, vol: 0.7, pan: -0.3, mute: false, solo: false, preset: '', pid: '', mix: 1, mod: false, chain: [], clean: null, tune: null, autos: [], clips: [{ id: 13, src: 'r2.wav', start: SR0 * 20, off: 0, len: SR0 * 16, gain: 1, fi: 0, fo: 0 }] },
      { id: 3, name: '겨울 연주 반주 음원 피아노', color: 2, vol: 0.8, pan: 0, mute: false, solo: false, preset: '', pid: '', mix: 1, mod: false, chain: [], clean: null, tune: null, autos: [], clips: [{ id: 14, src: 'a1.wav', start: 0, off: 0, len: SR0 * 62, gain: 1, fi: 0, fo: 0 }] }] }); };
  const SR0 = 48000;
  mk('s1', '팬플룻 연습', 40); mk('s2', '12월 20일 녹음', 6000); mk('s3', '겨울 연주회 첫 곡', 12000); mk('s4', '새 반주 맞춰 보기', 30000); mk('s5', '긴 이름을 가진 곡은 이렇게 한 줄로 잘립니다', 90000);
  const adv = () => { const now = performance.now(); if (S.play) { S.pos += (now - S.t) * 48; if (S.b > S.a && S.pos >= S.b) S.pos = S.a; if (S.stopAt > 0 && S.pos > S.stopAt) { S.play = S.rec = false; } } S.t = now; };
  return {
    updLook: (c) => cb(c, window.__noUpd ? null : { code: 99, name: '3.0.99', size: 19.9e6, sha256: '', notes: ['앱 안에서 새 버전을 바로 받을 수 있습니다.', '버튼과 조율기 화면을 다듬었습니다.'] }), updAllowed: () => !!st.allow, updAskAllow: (c) => { st.allow = 1; cb(c, null); setTimeout(() => onShow(), 1500); }, updCancel: () => {}, updInstall: (c) => cb(c, null),
    updFetch: (c) => { let p = 0; const t = setInterval(() => { p += 4; if (window.onUpd) onUpd(p); if (p >= 100) { clearInterval(t); cb(c, true); } }, 120); },
    about: () => JSON.stringify({ version: '3.0.46', code: 46, mic: true, raw: true, free: 4.2e10 }), getPref: (k) => st[k] || '', setPref: (k, v) => { st[k] = v; },
    list: () => JSON.stringify(Object.keys(songs).map((id) => { const j = JSON.parse(songs[id]); return { id, name: j.name, updated: j.updated, length: j.length, tracks: j.tracks.length, size: 48e6 }; }).sort((a, b) => b.updated - a.updated)),
    create: (j) => { const id = 's' + Date.now(); songs[id] = j; return id; }, load: (id) => songs[id] || '', save: (id, j) => { songs[id] = j; return ''; }, remove: (id) => { st['x' + id] = songs[id]; delete songs[id]; }, restore: (id) => { songs[id] = st['x' + id]; },
    copy: (c, id, n) => { const j = JSON.parse(songs[id]); j.name = n; j.updated = Date.now(); songs['s' + Date.now()] = JSON.stringify(j); cb(c, 1); }, audioPath: () => '/x', closeSong: () => { S.play = false; },
    open: () => '', closeAudio: () => {}, info: () => '', estimate: () => 1800, look: () => 192, irPath: () => '/ir', inputs: () => '[{"id":3,"type":15,"name":"폰 마이크"},{"id":9,"type":3,"name":"유선 이어폰 마이크"}]', tuner: () => 587.3 * Math.pow(2, Math.sin(performance.now() / 900) * 12 / 1200), loudness: (c, t, ids) => cb(c, ids.split(',').map((x, i) => -24 + i * 5), 500), pickIr: (c) => cb(c, [{ file: 'u1.wav', name: '빈 창고' }]), removeIr: () => {}, openLibrary: () => {}, setState: (t) => { window.lastState = t; return ''; },
    play: (f, a, b, s) => { S.play = true; S.rec = false; S.pos = f; S.a = a; S.b = b; S.stopAt = s; S.count = 0; S.t = performance.now(); },
    startRec: (id, f, c, s) => { S.play = S.rec = true; S.pos = f - c; S.from = f; S.a = S.b = -1; S.stopAt = s; S.r0 = performance.now(); S.t = S.r0; return 'r' + Date.now() + '.wav'; },
    stop: () => { S.play = S.rec = false; }, stopRec: (c) => { S.play = S.rec = false; cb(c, [Math.round((performance.now() - S.r0) * 48) + 4000, 0, 0]); }, idle: () => {},
    status: () => { adv(); const p = S.play ? Math.abs(Math.sin(performance.now() / 300)) * 0.5 : 0; return [S.play ? 1 : 0, S.rec ? 1 : 0, S.rec ? Math.max(0, (S.from - S.pos) / 48000) : 0, p, p, p, 1, 0, Math.round(S.pos)].join(','); },
    trackPeaks: (ids) => ids.split(',').map(() => S.play ? Math.random() * 0.5 : 0).join(','), recPeaks: (from) => { const n = Math.floor((performance.now() - S.r0) / 10); return n > from ? atobSlice(from, n) : ''; },
    options: () => {}, route: () => JSON.stringify({ type: 'wired', name: '' }), calibrate: (c) => cb(c, 2400, 1500), repair: () => '', topLevel: (c) => cb(c, 0.31), peaks: (c, id, f) => cb(c, pk(6300)),
    pickAudio: (c) => cb(c, [{ file: 'a' + Date.now() + '.wav', name: '새 반주', frames: SR0 * 40, ch: 2 }]), pickBackup: (c) => cb(c, []), job: (c, id, j) => { const o = JSON.parse(j); cb(c, { file: 'p' + Date.now() + '.wav', frames: o.type === 'drums' ? Math.round(SR0 * 60 / o.bpm * o.beats * o.bars) : o.type === 'stretch' ? Math.round(o.len / o.speed) : SR0 * 11, ch: 1 }, o.type === 'drums' ? 60 : 900); }, jobProgress: () => (performance.now() / 900) % 1, jobCancel: () => {},
    export: (c) => cb(c, { uris: ['x'], mime: 'audio/mpeg' }, 900), backup: (c) => cb(c, { uris: ['x'], mime: 'application/zip' }, 900), share: () => {}, askMic: (c) => cb(c, true), appSettings: () => {}, awake: () => {}, buzz: () => {},
  };
  function atobSlice(a, b) { return btoa(atob(pk(b)).slice(a)); }
})();
