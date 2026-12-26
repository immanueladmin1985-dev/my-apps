'use strict';
/* 손으로 조작하기: 폰에서 떨어져서도 손으로 답을 고르고, 넘기고, 다시 할 수 있게 합니다.
   보기 고르기는 지숫자 1~4, 6~9 를 잠깐 들고 있으면 됩니다.
   명령은 설정에서 두 방식 가운데 고릅니다.
   - 실제 수어(기본): 알다(또는 다음) = 알겠어요, 시작 = 채점 받기 같은 시작, 다시 = 영상 다시 보기와 다시 하기, 다음 = 넘기기와 건너뛰기, 아까 = 이전 낱말(카메라 탭)
   - 손 모양: 엄지 세우기 = 넘기기, 손바닥 펴기 = 시작, 주먹 쥐기 = 다시, 지숫자 2 = 이전 낱말(카메라 탭)
   잘못 잡히지 않게: 채점이 손을 기다리거나 찍는 동안에는 읽지 않고, 지금 화면에서 할 수 있는 명령만 읽으며,
   손 모양은 손을 거의 움직이지 않고 1초 넘게 들고 있어야 하고, 같은 명령을 다시 하려면 손을 한 번 내려야 합니다.
   실제 수어 방식은 손 명령마다 저장한 내 동작(CmdTpl)과 견주고, 저장하지 않은 명령만 사전 견본과 견줍니다.
   카메라 화면과 저장한 동작은 이 기기 안에서만 쓰고 어디로도 보내지 않습니다. */
const HAND_NUMS = ['1', '2', '3', '4', '6', '7', '8', '9'];
function handNum(k) { return HAND_NUMS[k] || ''; }
function hnBadge(k) { const n = handNum(k); return n ? `<i class="hn" aria-hidden="true">${n}</i>` : ''; }

const CMDS = ['know', 'start', 'again', 'next', 'prev'];
const CMD_NAME = { know: '알겠어요', start: '채점 받기, 시작', again: '다시 보기, 다시 하기', next: '다음, 건너뛰기', prev: '이전 낱말' };
const CMD_SHAPE = { next: '엄지 세우기', start: '손바닥 펴기', again: '주먹 쥐기', prev: '지숫자 2' };
const CMD_SIGN = { know: 'w:알다', start: 'w:시작', again: 'w:다시', next: 'w:다음', prev: 'w:아까' };
/* 처음에는 손 모양이 기본이라 S.cmdMode 에 남은 값은 쓰지 않습니다. */
function cmdMode() { return S.cmdWay === 'shape' ? 'shape' : 'sign'; }
/* 손 모양 방식에서는 '알겠어요'도 엄지로 넘깁니다. */
function cmdList() { return cmdMode() === 'sign' ? CMDS : CMDS.filter(c => CMD_SHAPE[c]); }
function signWord(c) { const it = BY_ID[CMD_SIGN[c]]; return it ? it.w : ''; }

/* 한 동작이 지금 쓸 수 있는 명령 수어(live) 가운데 무엇인지. { c: 명령 또는 '', near: 비슷하긴 했는지, top: 가장 가까운 낱말 }
   명령 수어 하나와 거리가 기준 안이고, 다른 명령보다 뚜렷이 가까우며, 낱말 전부 가운데 가장 가까운 것과 견주어도 크게 밀리지 않아야 합니다.
   낱말 전부 가운데 꼭 1등일 필요는 없게 해서, 사람마다 동작이 조금 달라도 알아봅니다. 두 손 수어(시작)는 거리가 크게 나와 기준도 큽니다.
   skip 은 지금 연습하는 낱말이고, 그 낱말에 더 가까우면 명령으로 보지 않습니다. */
const CMD_DIST = { know: 1.7, start: 2.5, again: 1.7, next: 1.7, prev: 1.7 };
function cmdSignMatch(act, live, skip) {
  const ids = live.map(c => CMD_SIGN[c]);
  const r = sgRank(act, ids), c = live[ids.indexOf(r.order[0])], d = r.best[r.order[0]].d;
  /* 지문자·지숫자를 연습할 때는 손 모양을 가만히 들고 있는 것이 명령으로 보이지 않게 더 엄격하게 봅니다. */
  const lim = CMD_DIST[c] * (skip && !WORD_TPL[skip] ? 0.65 : 1);
  if (d > lim) return { c: '', near: d <= lim * 1.35 };
  if (r.order[1] && r.best[r.order[1]].d < d * 1.12) return { c: '', near: true };
  const all = sgRank(act), top = all.order[0];
  if (d > all.best[top].d * 1.25) return { c: '', near: false, top };
  if (skip && all.best[skip] && all.best[skip].d < d * 1.05) return { c: '', near: false, top: skip };
  return { c, near: true, top };
}
/* 손을 들면 담기 시작하고, 내리거나 동작 끝에서 손이 멈추면 한 동작으로 돌려줍니다(최대 5초). 카메라 장면마다 부릅니다. */
function cmdCapture() {
  let sig = null, wait = 0, still = 0;
  const far = (a, b) => (a && b && a[0] && b[0] ? Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]) : 9);
  const act = x => { const a = sgTrim(x.filter(Boolean)); return a.length >= 4 ? a : null; };
  return {
    busy: () => !!sig,
    /* 명령을 하나 받은 뒤에는 손을 한 번 내려야 다음 동작을 봅니다. */
    rest() { sig = null; wait = 3; },
    push(f, t) {
      if (wait) { wait = f ? 3 : wait - 1; return null; }
      if (!sig) { if (f) { sig = { frames: [f], t0: t, down: 0 }; still = 0; } return null; }
      sig.frames.push(f);
      sig.down = f ? 0 : sig.down + 1;
      if (sig.down >= 4 || t - sig.t0 >= 5000) { const a = act(sig.frames); sig = null; return a ? { act: a, end: true } : null; }
      const n = sig.frames.length, last = sig.frames.slice(-7);
      const stop = f && n >= 12 && last.every(x => far(x, f) < 0.15);
      if (!stop) { still = 0; return null; }
      if (still) return null;
      still = 1;
      const a = act(sig.frames.slice(0, -4));
      return a ? { act: a, end: false } : null;
    }
  };
}

/* ---------- 내 동작으로 알아보기 ----------
   손 명령 연습에서 명령마다 세 번 저장한 내 동작(이 기기에만 둠)과 견줍니다. 사전 견본은 낱말마다 영상 하나뿐이라 사람마다 다른 버릇을 못 따라갑니다.
   카메라 장면이 올 때마다 견본의 처음부터 끝까지를 이어서 맞춰 보므로, 손을 화면 밖으로 내리지 않아도 동작이 끝나는 때를 알 수 있습니다. */
/* 손 하나끼리의 거리. 한쪽이 없으면 정해 둔 값 */
function cmHand(x, y) { return x && y ? sgFrameDist([x, 0], [y, 0]) : 1.2; }
/* 견본이 한 손 수어면 다른 손(무릎이나 책상에 둔 손)은 보지 않습니다. */
function cmFrame(x, t, two) {
  const d = cmHand(x[0], t[0]);
  return two && t[1] ? (d + 0.7 * cmHand(x[1], t[1])) / 1.35 : d;
}
function cmTwo(T) { return T.filter(q => q[1]).length >= T.length * 0.5; }
/* 두 손 가운데 하나만 보이는 장면에서, 앞 장면의 자리로 어느 손인지 가립니다. 다른 손만 보이면 { x, lone: true } */
function cmTidy() {
  let r = null, l = null, rt = -1e9, lt = -1e9;
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  return (x, t) => {
    if (!x) return null;
    const R = t - rt < 700 ? r : null, L = t - lt < 700 ? l : null;
    if (x[1]) { r = x[0]; l = x[1]; rt = lt = t; return { x, lone: false }; }
    if (L && D(x[0], L) < 0.6 && (!R || D(x[0], L) < D(x[0], R))) { l = x[0]; lt = t; return { x, lone: true }; }
    r = x[0]; rt = t; return { x, lone: false };
  };
}
/* 동작 둘을 처음부터 끝까지 견준 평균 거리 */
function cmDist(q, T) {
  const n = q.length, m = T.length, two = cmTwo(T), D = [], L = [];
  for (let i = 0; i <= n; i++) { D.push(new Array(m + 1).fill(1e9)); L.push(new Array(m + 1).fill(0)); }
  D[0][0] = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      let b = D[i - 1][j - 1], k = L[i - 1][j - 1];
      if (D[i - 1][j] < b) { b = D[i - 1][j]; k = L[i - 1][j]; }
      if (D[i][j - 1] < b) { b = D[i][j - 1]; k = L[i][j - 1]; }
      D[i][j] = b + cmFrame(q[i - 1], T[j - 1], two); L[i][j] = k + 1;
    }
  }
  return D[n][m] / L[n][m];
}
/* 견본 하나를 장면마다 이어서 맞춰 봅니다. 돌려줌: 지금 장면에서 끝나는 가장 비슷한 동작의 평균 거리와 길이(ms) */
function cmTrack(T) {
  const n = T.length, two = cmTwo(T);
  let D, L, S0;
  const reset = () => { D = new Array(n + 1).fill(1e9); L = new Array(n + 1).fill(0); S0 = new Array(n + 1).fill(0); D[0] = 0; };
  reset();
  return {
    reset,
    push(o, t) {
      if (o.lone && !two) return { d: 1e9, dur: -1 };
      const d2 = [0], l2 = [0], s2 = [t];
      for (let j = 1; j <= n; j++) {
        const c = cmFrame(o.x, T[j - 1], two);
        let v = 1e9, bd = 1e9, bl = 0, bs = t;
        const see = (d, l, s) => { if (d < 1e8 && (d + c) / (l + 1) < v) { v = (d + c) / (l + 1); bd = d + c; bl = l + 1; bs = s; } };
        see(D[j - 1], L[j - 1], j === 1 ? t : S0[j - 1]); see(D[j], L[j], S0[j]); see(d2[j - 1], l2[j - 1], s2[j - 1]);
        d2.push(bd); l2.push(bl); s2.push(bs);
      }
      D = d2; L = l2; S0 = s2;
      return { d: L[n] ? D[n] / L[n] : 1e9, dur: t - S0[n] };
    }
  };
}
/* 손목과 손가락 끝이 움직인 폭. 가만히 있는 손이 명령으로 잡히지 않게 합니다. */
function cmSpan(T) {
  const P = T.map(q => q[0]).filter(Boolean);
  if (!P.length) return 0;
  const w = k => { const y = P.map(q => q[k]).sort((a, b) => a - b), e = y.length - 1; return y[Math.ceil(e * 0.9)] - y[Math.floor(e * 0.1)]; };
  return Math.hypot(w(0), w(1)) + 0.5 * Math.hypot(w(6), w(7)) + 0.5 * Math.hypot(w(18), w(19));
}

/* 저장한 내 동작: { 명령: { f: 좌우 기준, s: [{ t: 장면들, r: 쉬는 자세 또는 0 }, ...] } } */
const CMDTPL_KEY = 'sueo.cmdtpl1', CMDTPL_N = 3, CMDTPL_TRY = 6, CMDTPL_SAME = 1.3;
const CmdTpl = {
  d: (() => { try { const v = JSON.parse(localStorage.getItem(CMDTPL_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })(),
  made: null,
  /* 주로 쓰는 손이나 카메라 좌우를 바꾼 뒤에는 그때 저장한 동작과 방향이 달라 쓰지 않습니다. */
  has(c) { const e = CmdTpl.d[c]; return !!(e && Array.isArray(e.s) && e.s.length >= 2 && e.f === Hands.flip()); },
  count() { return CMDS.filter(c => CmdTpl.has(c)).length; },
  put(c, list) {
    const rd = h => (h ? h.map(v => Math.round(v * 100) / 100) : 0), fr = f => (f ? [rd(f[0]), rd(f[1])] : 0);
    CmdTpl.d[c] = { f: Hands.flip(), s: list.map(x => ({ t: x.t.map(fr), r: fr(x.r) })) };
    return CmdTpl.save();
  },
  clear() { CmdTpl.d = {}; return CmdTpl.save(); },
  save() { CmdTpl.made = null; try { localStorage.setItem(CMDTPL_KEY, JSON.stringify(CmdTpl.d)); return true; } catch (e) { return false; } },
  /* 서로 비슷한 동작끼리 가장 크게 묶은 것 */
  group(all) {
    let best = [];
    all.forEach(m => { const g = all.filter(y => y === m || Math.max(cmDist(y.t, m.t), cmDist(m.t, y.t)) < CMDTPL_SAME); if (g.length > best.length) best = g; });
    return best;
  },
  /* 명령마다 기준: 내 동작끼리 다른 정도의 1.5배(0.55~1.0). 쉬는 자세와도 가까운 동작이면 그보다 좁게 잡습니다. */
  ready() {
    const cs = CMDS.filter(c => CmdTpl.has(c)), key = cs.join() + Hands.flip();
    if (CmdTpl.made && CmdTpl.made.key === key) return CmdTpl.made;
    const rests = cs.flatMap(c => CmdTpl.d[c].s.map(x => x.r).filter(Boolean)).slice(0, 8), m = {};
    cs.forEach(c => {
      const T = CmdTpl.d[c].s.map(x => x.t), dd = [];
      T.forEach(a => T.forEach(b => { if (a !== b) dd.push(cmDist(a, b)); }));
      dd.sort((a, b) => a - b);
      let lim = Math.min(1, Math.max(0.55, 1.5 * dd[dd.length >> 1]));
      rests.forEach(r => T.forEach(t => { lim = Math.min(lim, 0.8 * cmDist(new Array(6).fill(r), t)); }));
      m[c] = { T, lim, span: Math.min(...T.map(cmSpan)) };
    });
    return (CmdTpl.made = { key, cs, m });
  }
};

/* 카메라 장면을 이어 받다가 저장한 명령 동작이 끝나면 그 명령을 돌려줍니다.
   지금 쓸 수 없는 명령도 함께 견주어서, 그쪽이 더 가까우면 아무것도 누르지 않습니다. */
function cmdSpotter() {
  let set = null, tr = {}, hist = [], miss = 0, cand = null, tidy = cmTidy(), mute = -1e9;
  const reset = () => { Object.values(tr).forEach(a => a.forEach(z => z.reset())); hist = []; cand = null; tidy = cmTidy(); miss = 0; };
  return {
    rest(t) { reset(); mute = t + 700; },
    push(f, t, live) {
      const now = CmdTpl.ready();
      if (now !== set) { set = now; tr = {}; set.cs.forEach(c => { tr[c] = set.m[c].T.map(cmTrack); }); reset(); }
      if (!set.cs.length || t < mute) return '';
      const done = () => { const c = cand.c; cand = null; return live.includes(c) ? c : ''; };
      const o = tidy(f, t);
      if (!o) { if (++miss === 6) { const c = cand; reset(); miss = 6; cand = c; } return cand && miss >= 2 ? done() : ''; }
      miss = 0;
      if (!o.lone) hist.push([t, o.x]);
      while (hist.length && t - hist[0][0] > 4500) hist.shift();
      let c = '', d = 1e9, second = 1e9;
      set.cs.forEach(k => {
        const m = set.m[k];
        let b = 1e9;
        tr[k].forEach(z => {
          const q = z.push(o, t);
          if (q.dur < 300 || q.dur > 4500 || q.d >= b) return;
          if (q.d <= m.lim && cmSpan(hist.filter(h => h[0] >= t - q.dur - 1).map(h => h[1])) < 0.5 * m.span) return;
          b = q.d;
        });
        b /= m.lim;
        if (b < d) { second = d; d = b; c = k; } else if (b < second) second = b;
      });
      if (d < 1 && second > d * 1.12 && (!cand || cand.c !== c || d < cand.d - 1e-6)) cand = { c, d, t };
      /* 가장 비슷했던 때부터 0.25초 동안 더 비슷해지지 않으면 동작이 끝난 것으로 봅니다. */
      return cand && t - cand.t >= 250 ? done() : '';
    }
  };
}

/* 연습 화면에서 동작 하나를 담습니다: 손이 쉬는 것을 먼저 보고, 쉬는 자세에서 벗어났다가 돌아오면 끝.
   push 가 돌려주는 값: null(계속) 또는 { t, r }(담은 동작) 또는 { bad: true }(너무 작거나 짧음). state: 'rest' 쉬기를 기다림, 'go' 하면 됨, 'act' 하는 중 */
function cmdRecorder() {
  let st = 'rest', tidy = cmTidy(), quiet = [], none = 0, buf = [], rest = null, off = 0, back = 0, t0 = 0;
  const again = () => { st = 'rest'; quiet = []; none = 0; buf = []; off = back = 0; };
  const still = (x, t) => { if (quiet.length && cmHand(quiet[quiet.length - 1].x[0], x[0]) >= 0.45 && cmHand(quiet[0].x[0], x[0]) >= 0.45) quiet = []; quiet.push({ t, x }); if (quiet.length > 40) quiet.splice(1, 1); };
  const cutOut = () => {
    const F = buf.filter(Boolean);
    let i = 0, j = F.length - 1;
    if (F.length < 4) return null;
    if (rest) {
      const far = F.map(q => cmHand(q[0], rest[0])), so = far.slice().sort((a, b) => a - b), m = so[Math.floor(so.length * 0.9)];
      if (m < 0.7) return null;
      const cut = Math.min(0.5 * m, 0.8);
      while (i < j && !(far[i] >= cut && far[i + 1] >= cut)) i++;
      while (j > i && !(far[j] >= cut && far[j - 1] >= cut)) j--;
    } else {
      const y = F.map(q => q[0][1]), top = y.slice().sort((a, b) => a - b)[y.length >> 2];
      while (i < j && y[i] > top + 0.6) i++;
      while (j > i && y[j] > top + 0.6) j--;
    }
    const act = sgTrim(F.slice(i, j + 1));
    return act.length >= 3 ? { t: sgResample(act, 12), r: rest || 0 } : null;
  };
  return {
    state: () => st,
    again,
    push(f, t) {
      const o = tidy(f, t);
      if (o && o.lone) return null;
      const x = o && o.x;
      if (st === 'rest') {
        if (!x) { quiet = []; if (++none >= 4) { rest = null; st = 'go'; } return null; }
        none = 0;
        still(x, t);
        /* 수어 끝에서 잠깐 멈춘 손을 쉬는 손으로 보지 않게 0.8초를 기다립니다. */
        if (quiet.length >= 4 && t - quiet[0].t >= 800) { rest = quiet[quiet.length >> 1].x; st = 'go'; }
        return null;
      }
      const away = !!x && (!rest || cmHand(x[0], rest[0]) >= 0.6);
      if (st === 'go') {
        buf.push(x); if (buf.length > 4) buf.shift();
        off = away ? off + 1 : 0;
        if (off >= 2) { st = 'act'; t0 = t; back = 0; quiet = []; }
        /* 쉬던 손이 화면 밖으로 나가면 쉬는 자세를 새로 봅니다. */
        else if (rest && !x) { if (++none >= 6) { rest = null; none = 0; buf = []; } } else none = 0;
        return null;
      }
      buf.push(x);
      /* 쉬는 자세보다 아래에 손을 두고 가만히 있으면 쉬는 자세를 잘못 본 것이라 버립니다. */
      if (x) still(x, t);
      if (x && rest && t - quiet[0].t >= 800 && x[0][1] > rest[0][1] + 0.3) { again(); return { bad: true }; }
      if (t - t0 >= 5000) { again(); return { bad: true }; }
      back = away ? 0 : back + 1;
      if (back < 4) return null;
      const r = cutOut(); again();
      return r || { bad: true };
    }
  };
}

/* 손 모양 둘은 견본 대신 손가락 모양으로 가립니다(사전 견본에 없는 모양).
   손바닥 펴기: 네 손가락 끝이 손목에서 멀고 검지·중지·약지가 위를 향하며 엄지가 검지 뿌리에서 떨어져 있음.
   주먹 쥐기: 네 손가락 끝이 모두 손목 가까이 접혀 있고 엄지 끝이 검지·중지 마디에 붙어 있음.
   엄지 끝과 마디 사이 기준을 좁게 잡아, 엄지를 30%쯤 굽힌 지숫자 5까지는 주먹이 아니라 지숫자 5(넘기기)로 봅니다.
   지문자·지숫자 기본 견본 1,500여 개 가운데 어느 것도 이 두 모양으로 잡히지 않는 것을 확인했습니다(엄지를 편 지숫자 5, 엄지를 접은 4·ㅂ 포함). */
function handShape(f) {
  const P = i => [f[3 * i], f[3 * i + 1]], dd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), W = [0, 0];
  const tips = [8, 12, 16, 20].map(i => dd(P(i), W));
  const thumbOut = dd(P(4), P(5)), thumbIn = Math.min(dd(P(4), P(6)), dd(P(4), P(10)));
  const up = [[5, 8], [9, 12], [13, 16]].every(([a, b]) => { const dy = P(b)[1] - P(a)[1], dx = P(b)[0] - P(a)[0]; return dy <= -0.7 && Math.abs(dx) < -dy; });
  if (Math.min(...tips) >= 1.5 && up && thumbOut >= 0.8) return 'palm';
  if (Math.max(...tips) < 1.15 && thumbIn < 0.4) return 'fist';
  return '';
}

const HandIn = {
  on: false, run: false, paused: false, gen: 0, hold: null, lock: '', last: 0, firedAt: -1e9, cap: cmdCapture(), spot: cmdSpotter(), noteAt: -1e9, face: null, faceAt: -1e9,
  /* 지금 화면: 레슨이거나 카메라 탭 거울 연습일 때만 씁니다. */
  scr() {
    if (curScreen === 'lesson') return 'lesson';
    if (curScreen === 'cam' && typeof CamPage !== 'undefined' && CamPage.mode === 'mirror') return 'cam';
    return '';
  },
  video() { return HandIn.scr() === 'cam' ? $('#cVid') : $('#lHv'); },
  async start() {
    const g = ++HandIn.gen, scr = HandIn.scr();
    if (!scr) return;
    HandIn.on = true; HandIn.paint('준비 중');
    try {
      const v = HandIn.video();
      if (!(scr === 'cam' && Cam.stream)) await Cam.start(v);
      await Hands.load();
      if (cmdMode() === 'sign') await Face.load().catch(() => null);
    } catch (e) { if (g !== HandIn.gen) return; HandIn.on = false; S.handIn = false; saveS(); HandIn.paint(); toast(Cam.why(e), 'err'); return; }
    if (g !== HandIn.gen) return;
    HandIn.run = true; HandIn.lock = ''; HandIn.hold = null; HandIn.cap = cmdCapture(); HandIn.spot.rest(-1e9);
    HandIn.paint();
    HandIn.loop(g);
    if (!HandIn.practiced()) { if (cmdMode() === 'sign') cmdRecord(); else cmdPractice(); }
  },
  /* 내 동작 저장이 생긴 뒤에는 한 번 더 열어 저장하게 합니다. */
  practiced() { return cmdMode() === 'sign' ? !!S.cmdMineAsked : !!S.cmdPracticed; },
  stop() { HandIn.gen++; HandIn.on = false; HandIn.run = false; HandIn.cap = cmdCapture(); HandIn.clear(); HandIn.big(''); $$('[data-hc]').forEach(el => { delete el.dataset.hc; }); HandIn.paint(); },
  toggle() {
    S.handIn = !HandIn.on; saveS();
    if (S.handIn) {
      HandIn.start();
      if (HandIn.practiced()) toast(cmdMode() === 'sign' ? '보기는 지숫자로, 넘기기는 수어로 해요' : '보기는 지숫자로, 넘기기는 엄지로 해요');
    } else { HandIn.stop(); if (HandIn.scr() === 'lesson' && !document.querySelector('#lBody .cam-v')) Cam.stop(); }
  },
  paint(note) {
    const cam = HandIn.scr() === 'cam';
    [['#lHand', '#lesson'], ['#cHand', '#cam']].forEach(([b, sec]) => {
      const el = $(b); if (el) { el.classList.toggle('on', HandIn.on); el.setAttribute('aria-pressed', String(HandIn.on)); }
      const s = $(sec); if (s) s.classList.toggle('hand-on', HandIn.on && (sec === '#cam') === cam);
    });
    const box = $('#lHv') && $('#lHv').parentNode;
    if (box) box.hidden = !(HandIn.on && !cam);
    const t = $(cam ? '#cHt' : '#lHt'); if (t) t.textContent = HandIn.on ? (note || '') : '';
  },
  clear() { $$('.hn-hold').forEach(x => { x.classList.remove('hn-hold'); x.style.removeProperty('--hp'); }); },
  usable(el) { return !!el && !el.disabled && !el.hidden && !el.closest('[hidden]'); },
  /* 지금 화면에서 할 수 있는 일. 보이는 단추가 있을 때만 돌려줍니다. */
  target(k) {
    const scr = HandIn.scr(), ok = HandIn.usable;
    const click = el => (ok(el) ? { el, go: () => el.click() } : null);
    if (scr === 'lesson') {
      const body = $('#lBody'), sign = cmdMode() === 'sign', me = HandIn.practiceId();
      /* 연습하는 낱말이 명령 수어와 같으면 그 명령은 live() 에서 쉽니다. */
      if (k === 'know' || k === 'next') {
        if (Lesson.auto) return k === 'next' ? { el: null, go: () => Lesson.next() } : null;
        const st = Lesson.q[Lesson.i], fresh = !!(st && st.k === 'new');
        /* '다음'은 어디서나 넘기고, '알다'는 새 낱말 화면에서(다음을 연습할 때는 대신) 넘깁니다. */
        return k === 'next' || (sign && (fresh || me === CMD_SIGN.next)) ? click($('#lBtn')) || click($('#lSkip')) : null;
      }
      if (k === 'start') return click($('.mir-go', body)) || click($('.sg-again', body)) || click($('.cam-off .btn', body));
      if (k === 'again') return Lesson.cur && Lesson.cur.finish ? click($('.fin-again', body)) : click($('.pl-again', body));
      if (k === 'prev') return null;
      return click($$('[data-hn]', body).find(x => x.dataset.hn === k && ok(x)));
    }
    if (scr === 'cam') {
      if (k === 'next') return click($('#cMNext'));
      if (k === 'prev') return click($('#cMPrev'));
      if (k === 'start') return click($('#cGrade'));
      if (k === 'again') return click($('#cRef .pl-again'));
    }
    return null;
  },
  /* 지금 연습하는 낱말. 실제 수어 방식에서 명령 수어와 같으면 그 명령은 쉽니다. */
  practiceId() {
    if (HandIn.scr() === 'cam') return CamPage.it && CamPage.it.id;
    const s = Lesson.q && Lesson.q[Lesson.i];
    /* 손으로 따라 하는 단계에서만. 뜻 고르기에서 쉬면 그 단추 글씨가 사라져 답이 드러납니다. */
    return s && ['new', 'mirror', 'sign'].includes(s.k) && s.it ? s.it.id : '';
  },
  /* 지금 쓸 수 있는 명령. 연습하는 낱말과 같은 수어는 쉽니다. */
  live() {
    const sign = cmdMode() === 'sign', me = sign ? HandIn.practiceId() : '';
    return cmdList().filter(c => !(sign && (CMD_SIGN[c] === me || !WORD_TPL[CMD_SIGN[c]])) && HandIn.target(c));
  },
  /* 이 손이 뜻하는 것: 보기 번호, 'next' 같은 명령, 또는 '' */
  read(res) {
    const want = HAND_NUMS.filter(n => HandIn.target(n));
    const shape = cmdMode() === 'shape';
    const cmd = shape ? HandIn.live() : [];
    const set = want.slice();
    if (cmd.includes('next')) set.push('5');
    if (cmd.includes('prev') && !want.includes('2')) set.push('2');
    const r = set.length ? classify(res.f, set) : null;
    /* 손바닥·주먹은 그 명령을 지금 쓸 수 있을 때만 봅니다. 주먹은 엄지 끝이 손가락 마디에 붙었을 때만이라 엄지를 조금 굽힌 5는 주먹이 아닙니다. */
    const sh = cmd.length ? handShape(res.f) : '';
    if (sh === 'palm' && cmd.includes('start')) return 'start';
    if (sh === 'fist' && cmd.includes('again')) return 'again';
    /* 지숫자 5는 멀리서 조금 흐트러져도 받도록 너그러운 기준으로 봅니다(가장 비슷한 것이 5이고 주먹이 아닐 때). */
    if (r && r.j === '5' && r.loose && cmd.includes('next') && sh !== 'fist') return 'next';
    if (!r || !r.ok) return '';
    if (r.j === '5') return '';
    if (r.j === '2' && !want.includes('2')) return 'prev';
    return r.j;
  },
  how(n) { return !CMDS.includes(n) ? '지숫자 ' + n : cmdMode() === 'sign' ? signWord(n) : CMD_SHAPE[n]; },
  label(n) { return HandIn.how(n); },
  /* 이 명령이 누르는 단추의 글씨(큰 글씨로 무엇을 했는지 보여 줄 때) */
  does(n, tg) { const x = tg && tg.el && (tg.el.querySelector('span') || tg.el).textContent.trim(); return x || (tg && tg.el && tg.el.getAttribute('aria-label')) || '다음'; },
  fire(n, tg) {
    HandIn.lock = n; HandIn.hold = null; HandIn.cap.rest(); HandIn.spot.rest(performance.now()); HandIn.clear(); HandIn.firedAt = performance.now();
    buzz(true); HandIn.paint(HandIn.label(n)); HandIn.big(n, 1, true, tg); tg.go();
  },
  /* 멀리서도 보이게 화면 위쪽에 큰 글씨로: 알아본 동작 · 할 일, 그리고 차오르는 줄 */
  big(n, p, done, tg) {
    const sec = $(HandIn.scr() === 'cam' ? '#cam' : '#lesson'); if (!sec) return;
    let el = sec.querySelector('.hc-big');
    if (!n) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.className = 'hc-big'; el.setAttribute('aria-live', 'polite'); el.innerHTML = '<b></b><span class="hc-bar"><i></i></span>'; sec.appendChild(el); }
    el.hidden = false;
    el.classList.toggle('done', !!done);
    el.querySelector('b').textContent = CMDS.includes(n) ? `${HandIn.how(n)} · ${HandIn.does(n, tg || HandIn.target(n))}` : `${HandIn.how(n)} · 보기 고르기`;
    el.querySelector('i').style.width = Math.round((p || 0) * 100) + '%';
  },
  /* 손으로 조작하기를 켜 두면 명령을 받는 단추에 할 동작을 작게 보여 줍니다(보기 번호처럼). */
  badges() {
    const want = new Map();
    HandIn.live().forEach(c => {
      const tg = HandIn.target(c);
      if (tg && tg.el && !want.has(tg.el)) want.set(tg.el, cmdMode() === 'sign' ? signWord(c) : CMD_SHAPE[c].replace(' 세우기', '').replace(' 펴기', '').replace(' 쥐기', ''));
    });
    $$('[data-hc]').forEach(el => { if (!want.has(el)) delete el.dataset.hc; });
    want.forEach((txt, el) => { if (el.dataset.hc !== txt) el.dataset.hc = txt; });
  },
  loop(g) {
    if (g !== HandIn.gen || !HandIn.run) return;
    const t = performance.now(), scr = HandIn.scr(), v = HandIn.video();
    if (!scr) { HandIn.stop(); return; }
    if (t - HandIn.last >= 80 && v && v.readyState >= 2 && !Grader.busy && !HandIn.paused) {
      HandIn.last = t;
      let n = '', res = null;
      try {
        res = Hands.detect(v, t);
        n = res ? HandIn.read(res) : '';
        if (cmdMode() === 'sign') HandIn.signTick(res, v, t);
        if (!n && t - HandIn.noteAt > 1500) HandIn.paint(res ? '손 보임' : '');
      } catch (e) { n = ''; }
      if (!n) HandIn.lock = '';
      if (n && n === HandIn.lock) n = '';
      const tg = n ? HandIn.target(n) : null;
      HandIn.badges();
      if (!tg) { HandIn.hold = null; HandIn.clear(); if (performance.now() - HandIn.firedAt > 900) HandIn.big(''); }
      else {
        const w = res.pts[0];
        if (!HandIn.hold || HandIn.hold.n !== n) { HandIn.clear(); HandIn.hold = { n, t0: t, x: w.x, y: w.y }; }
        /* 손을 크게 옮기면(수어를 하는 중이면) 처음부터 다시 셉니다. 기준은 화면 크기라 멀리 있어도 손 떨림에는 다시 세지 않습니다. */
        else if (Math.hypot(w.x - HandIn.hold.x, w.y - HandIn.hold.y) > 0.12) HandIn.hold = { n, t0: t, x: w.x, y: w.y };
        const isCmd = CMDS.includes(n), practice = scr === 'cam' || !!$('#lBody .cam-v');
        const need = !isCmd ? 700 : practice ? 1300 : 1000;
        const p = Math.min(1, (t - HandIn.hold.t0) / need);
        if (tg.el) { tg.el.classList.add('hn-hold'); tg.el.style.setProperty('--hp', p.toFixed(2)); }
        HandIn.paint(HandIn.label(n));
        HandIn.big(n, p);
        if (p >= 1) HandIn.fire(n, tg);
      }
    }
    requestAnimationFrame(() => HandIn.loop(g));
  },
  /* 실제 수어 방식: 손을 들어 수어를 하고 내리거나 멈추면, 지금 쓸 수 있는 명령 수어인지 봅니다. */
  signTick(res, v, t) {
    if (!Face.fd) return;
    const d = Face.find(v, t);
    if (d) { HandIn.face = d; HandIn.faceAt = t; }
    const face = t - HandIn.faceAt < 600 ? HandIn.face : null;
    const PL = Face.body(v, t);
    const f = face && res ? sgFrame(res.raw, face, PL, v.videoWidth || 640, v.videoHeight || 480, Hands.flip()) : null;
    const all = HandIn.live(), mine = HandIn.spot.push(f, t, all), mt = mine && HandIn.target(mine);
    if (mt) { HandIn.fire(mine, mt); return; }
    const got = HandIn.cap.push(f, t);
    if (!got) return;
    /* 내 동작을 저장하지 않은 명령만 사전 견본과 견줍니다. */
    const live = all.filter(c => !CmdTpl.has(c));
    if (!live.length) return;
    const m = cmdSignMatch(got.act, live, HandIn.practiceId());
    const tg = m.c && HandIn.target(m.c);
    if (tg) HandIn.fire(m.c, tg);
    else if (m.near && got.end) { HandIn.noteAt = t; HandIn.paint('한 번 더 해 보세요'); }
  }
};

/* 손 명령 안내: 처음 켤 때 한 번, 설정에서 언제든 */
function cmdGuideSheet() {
  S.cmdGuideSeen = true; saveS();
  const sign = cmdMode() === 'sign';
  const rows = cmdList().map(c => `<div class="hg-row"><b class="one">${CMD_NAME[c]}</b>${sign
    ? `<button class="chip hg-v" data-id="${esc(CMD_SIGN[c])}">${esc(signWord(c))} 수어 보기</button>`
    : `<span class="dim one">${CMD_SHAPE[c]}</span>`}</div>`).join('');
  let pl = null;
  Sheet.open('손으로 조작하기', `<p class="dim">폰에서 떨어져서 손으로 답하고 넘길 수 있어요. ${sign ? '얼굴과 손이 카메라에 함께 보이게 해 주세요. 보기 번호는 1초쯤 들고 있으면 되고, 나머지는 단추에 적힌 수어를 하면 돼요. 내 동작을 저장해 두면 훨씬 잘 알아봐요.' : '손이 카메라에 보이게 하고, 손 모양을 움직이지 말고 1초쯤 들고 있으면 돼요. 단추 아래쪽 줄이 다 차면 눌려요.'}</p>
    <div class="hg-row"><b class="one">보기 고르기</b><span class="dim one">보기 위 번호의 지숫자</span></div>
    ${rows}
    <p class="dim">이전 낱말은 카메라 탭 거울 연습에서만 써요. 채점이 손을 기다리거나 찍는 동안에는 명령을 읽지 않아요.${sign ? '' : ' 같은 명령을 또 하려면 손을 한 번 내렸다가 들어 주세요.'}</p>
    ${sign ? '<p class="dim">연습하는 낱말이 명령 수어와 같으면 그 명령은 쉬어요.</p><div class="pv hg-pv" hidden></div>' : ''}
    <button class="btn pri wide" type="button" id="hgTry">${ic('hand')}<span class="one">${sign ? `내 동작 저장 · ${CmdTpl.count()}/${CMDS.length}` : '따라 해 보기'}</span></button>
    ${sign ? `<button class="btn wide" type="button" id="hgDel"${CmdTpl.count() ? '' : ' disabled'}>${ic('trash-2')}<span class="one">저장한 동작 지우기</span></button>` : ''}
    <div class="field"><span>명령 방식</span><div class="seg" id="hgMode"><button class="${sign ? 'on' : ''}" data-m="sign">실제 수어</button><button class="${sign ? '' : 'on'}" data-m="shape">손 모양</button></div></div>`, box => {
    const del = $('#hgDel', box);
    if (del) del.onclick = async () => {
      const v = await ask('<h2 class="one">저장한 동작을 지울까요?</h2><p class="dim">손 명령에 쓰는 내 동작이 지워지고, 사전 견본으로만 알아봐요.</p>', [{ label: '취소', val: 0 }, { label: '지우기', val: 1, cls: 'pri' }]);
      if (v !== 1) return;
      CmdTpl.clear(); Sheet.close(); cmdGuideSheet(); toast('저장한 동작을 지웠어요');
    };
    $('#hgTry', box).onclick = () => { Sheet.close(); cmdPractice(); };
    $('#hgMode', box).onclick = e => {
      const b = e.target.closest('button'); if (!b || b.dataset.m === cmdMode()) return;
      setCmdMode(b.dataset.m); Sheet.close(); cmdGuideSheet();
    };
    box.addEventListener('click', e => {
      const c = e.target.closest('.hg-v'); if (!c || !BY_ID[c.dataset.id]) return;
      const p = $('.hg-pv', box); p.hidden = false;
      if (!pl) pl = makePlayer(p);
      pl.play([BY_ID[c.dataset.id]]);
      try { p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (err) { /* 그대로 */ }
    });
  }, { onClose: () => { if (pl) pl.destroy(); } });
}
function setCmdMode(m) {
  S.cmdWay = m === 'shape' ? 'shape' : 'sign'; saveS();
  if (HandIn.on) { HandIn.stop(); HandIn.start(); }
}

/* 내 동작 저장(실제 수어 방식): 명령마다 세 번 해서 이 기기에 둡니다. 서로 비슷한 세 번이 모이면 다음 명령으로 넘어갑니다.
   목록에서 명령을 누르면 그것만 다시 저장합니다. 새로 다 모일 때까지는 예전에 저장한 것을 그대로 둡니다. */
function cmdRecord() {
  const list = CMDS;
  S.cmdMineAsked = true; S.cmdSignPracticed = true; S.cmdGuideSeen = true; saveS();
  const wasPaused = HandIn.paused; HandIn.paused = true;
  const first = list.findIndex(c => !CmdTpl.has(c));
  let k = Math.max(0, first), gen = 1, last = 0, rec = cmdRecorder(), all = [], noteAt = -1e9, face = null, faceAt = -1e9, pl = null;
  Sheet.open('내 동작 저장', `<p class="dim hp-in">폰을 세워 두고 얼굴과 손이 보이게 서 주세요.<br>평소처럼 수어를 하고 손을 내리면 한 번이에요.</p>
    <p class="hp-say one" role="status"></p>
    <div class="hp-top hp-rec"><div class="hp-cam"><video playsinline muted></video></div>
      <div class="hp-now"><span class="dim one hp-k"></span><b class="hp-t one"></b><span class="hp-n"></span><span class="dim hp-d"></span></div></div>
    <div class="pv hp-pv"></div>
    <div class="hp-list" role="group" aria-label="명령 고르기">${list.map(c => `<button type="button" class="hp-row" data-c="${c}"><b class="one">${signWord(c)}</b><span class="dim one">${CMD_NAME[c]}</span>${ic('circle-check')}</button>`).join('')}</div>
    <div class="row2"><button class="btn" type="button" id="hpSkip">다음 명령</button><button class="btn pri" type="button" id="hpDone">다 했어요</button></div>`, box => {
    const v = $('video', box), see = $('.hp-say', box), say = (t, x) => { see.textContent = x; noteAt = t; };
    const count = () => { const n = Math.min(CMDTPL_N, CmdTpl.group(all).length); $('.hp-n', box).innerHTML = Array.from({ length: CMDTPL_N }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); return n; };
    const paint = () => {
      const c = list[k];
      $$('.hp-row', box).forEach((b, i) => { b.classList.toggle('on', i === k); b.classList.toggle('ok', CmdTpl.has(list[i])); });
      $('#hpSkip', box).disabled = !c; $('.hp-pv', box).hidden = !c;
      if (!c) {
        const left = list.filter(x => !CmdTpl.has(x)).length;
        $('.hp-k', box).textContent = left ? `${left}개 남음` : '저장 끝';
        $('.hp-t', box).textContent = left ? '남았어요' : '다 됐어요';
        $('.hp-d', box).textContent = left ? '목록에서 눌러 저장할 수 있어요.' : '이제 내 동작으로 알아봐요.';
        $('.hp-n', box).innerHTML = '';
        if (pl) { pl.destroy(); pl = null; }
        return;
      }
      $('.hp-k', box).textContent = `${k + 1}/${list.length} · 세 번 하기`;
      $('.hp-t', box).textContent = signWord(c);
      $('.hp-d', box).textContent = PRACTICE_SIGN[c];
      count();
      const it = BY_ID[CMD_SIGN[c]];
      if (it) { if (!pl) pl = makePlayer($('.hp-pv', box), { avatar: true }); pl.play([it]); }
    };
    const go = i => { k = i; all = []; rec = cmdRecorder(); noteAt = -1e9; paint(); };
    /* 아직 저장하지 않은 다음 명령. 없으면 끝 */
    const nextTodo = () => { for (let i = 1; i < list.length; i++) { const j = (k + i) % list.length; if (!CmdTpl.has(list[j])) return j; } return list.length; };
    $('#hpSkip', box).onclick = () => go(k + 1);
    $('#hpDone', box).onclick = () => Sheet.close();
    $('.hp-list', box).onclick = e => { const b = e.target.closest('.hp-row'); if (b) go(list.indexOf(b.dataset.c)); };
    paint();
    const got = (g, t) => {
      if (g.bad) { say(t, '손을 내리고 다시 해 주세요'); return; }
      const before = CmdTpl.group(all).length;
      all.push(g);
      const best = CmdTpl.group(all), n = count();
      if (n >= CMDTPL_N || (all.length >= CMDTPL_TRY && n >= 2)) {
        if (!CmdTpl.put(list[k], best.slice(-CMDTPL_N))) { say(t, '저장하지 못했어요'); return; }
        buzz(true); const w = signWord(list[k]); go(nextTodo()); say(t, `${w} 저장했어요`);
      } else if (all.length >= CMDTPL_TRY) { all = []; count(); buzz(false); say(t, '처음부터 다시 할게요'); }
      else if (n > before) { buzz(true); say(t, `좋아요, ${CMDTPL_N - n}번 더`); }
      else { buzz(false); say(t, '앞 동작과 달라요'); }
    };
    const g = gen, alive = () => g === gen && v.isConnected;
    const tick = () => {
      if (!alive()) return;
      const t = performance.now();
      if (t - last >= 80 && v.readyState >= 2) {
        last = t;
        try {
          const res = Hands.detect(v, t), d = Face.find(v, t);
          if (d) { face = d; faceAt = t; }
          const fc = t - faceAt < 600 ? face : null, PL = Face.body(v, t);
          if (!list[k]) { /* 다 저장했으면 마지막 말을 그대로 둡니다. */ }
          else {
            /* 얼굴을 잠깐 놓친 장면은 손을 내린 것으로 보지 않게 건너뜁니다. */
            const f = fc && res ? sgFrame(res.raw, fc, PL, v.videoWidth || 640, v.videoHeight || 480, Hands.flip()) : null;
            const r = fc ? rec.push(f, t) : null;
            if (r) got(r, t);
            else if (t - noteAt > 1800) see.textContent = !fc ? '얼굴이 안 보여요' : { rest: '손을 내려 주세요', go: '지금 해 보세요', act: '보고 있어요' }[rec.state()];
          }
        } catch (e) { /* 한 장면을 못 읽어도 계속 */ }
      }
      requestAnimationFrame(tick);
    };
    see.textContent = '카메라 켜는 중';
    Cam.start(v).then(() => Hands.load()).then(() => Face.load()).then(() => { if (alive()) { see.textContent = ''; tick(); } })
      .catch(e => { see.textContent = '카메라를 못 켰어요'; toast(e && e.name ? Cam.why(e) : '손 인식을 불러오지 못했어요', 'err'); });
  }, {
    onClose: () => {
      gen++;
      HandIn.paused = wasPaused;
      if (pl) pl.destroy();
      const using = HandIn.on || document.querySelector('#lBody .cam-v') || curScreen === 'cam';
      if (!using) Cam.stop();
    }
  });
}

/* 손 명령 연습: 명령을 하나씩 따라 해 보고, 잡히면 다음으로 넘어갑니다.
   손으로 조작하기를 처음 켤 때(예전부터 켜 둔 사람은 다음에 레슨을 열 때) 한 번 나오고, 설정에서 언제든 다시 할 수 있습니다. */
const PRACTICE_TEST = {
  next: f => { const r = classify(f, ['5']); return !!(r && r.loose) && handShape(f) !== 'fist'; },
  start: f => handShape(f) === 'palm',
  again: f => handShape(f) === 'fist',
  prev: f => { const r = classify(f, ['2']); return !!(r && r.ok); }
};
const PRACTICE_HOW = {
  next: '엄지만 세우고 나머지 손가락은 접어요. 레슨에서 다음으로 넘어가요.',
  start: '다섯 손가락을 펴서 손바닥이 카메라를 보게 들어요. 채점을 시작해요.',
  again: '엄지로 손가락을 감싸 주먹을 쥐어요. 영상을 처음부터 다시 봐요.',
  prev: '검지와 중지만 펴요. 카메라 탭 거울 연습에서 이전 낱말로 가요.'
};
const PRACTICE_SIGN = {
  know: '새 낱말을 넘길 때 해요.',
  start: '채점을 시작할 때 해요.',
  again: '영상을 다시 볼 때 해요.',
  next: '넘기거나 건너뛸 때 해요.',
  prev: '이전 낱말로 갈 때 해요.'
};
function cmdPractice() {
  if (cmdMode() === 'sign') { cmdRecord(); return; }
  const list = cmdList();
  S.cmdPracticed = true; S.cmdGuideSeen = true; saveS();
  const wasPaused = HandIn.paused; HandIn.paused = true;
  let k = 0, gen = 1, hold = 0, last = 0;
  Sheet.open('손 명령 연습', `<p class="dim">폰을 세워 두고 손이 카메라에 보이게 서 주세요. 아래 동작을 하나씩 해 보면, 잡힐 때 다음으로 넘어가요.</p>
    <div class="hp-top"><div class="hp-cam"><video playsinline muted></video><span class="hp-see"></span></div>
      <div class="hp-now"><span class="dim one hp-k"></span><b class="hp-t"></b><span class="dim hp-d"></span><span class="hc-bar"><i class="hp-bar"></i></span></div></div>
    <ol class="hp-list">${list.map(c => `<li data-c="${c}"><b class="one">${CMD_NAME[c]}</b><span class="dim one">${CMD_SHAPE[c]}</span>${ic('circle-check')}</li>`).join('')}</ol>
    <div class="row2"><button class="btn" type="button" id="hpSkip">이 동작 넘기기</button><button class="btn pri" type="button" id="hpDone">다 했어요</button></div>`, box => {
    const v = $('video', box), see = $('.hp-see', box);
    const paint = () => {
      $$('.hp-list li', box).forEach((li, i) => { li.classList.toggle('on', i === k); li.classList.toggle('ok', i < k); });
      const c = list[k];
      if (!c) {
        $('.hp-k', box).textContent = '연습 끝';
        $('.hp-t', box).textContent = '모두 해 봤어요';
        $('.hp-d', box).textContent = '레슨과 거울 연습에서 그대로 쓰면 돼요. 설정에서 언제든 다시 연습할 수 있어요.';
        $('.hp-bar', box).style.width = '100%';
        $('#hpSkip', box).disabled = true;
        return;
      }
      $('.hp-k', box).textContent = `${k + 1}/${list.length} · ${CMD_NAME[c]}`;
      $('.hp-t', box).textContent = `${CMD_SHAPE[c]}를 해 보세요`;
      $('.hp-d', box).textContent = PRACTICE_HOW[c];
      $('.hp-bar', box).style.width = '0%';
    };
    const pass = () => { buzz(true); k++; hold = 0; paint(); };
    $('#hpSkip', box).onclick = () => { if (list[k]) { k++; hold = 0; paint(); } };
    $('#hpDone', box).onclick = () => Sheet.close();
    paint();
    const g = gen;
    const alive = () => g === gen && v.isConnected;
    const tick = () => {
      if (!alive()) return;
      const t = performance.now();
      if (t - last >= 80 && v.readyState >= 2 && list[k]) {
        const dt = last ? Math.min(200, t - last) : 0;
        last = t;
        try {
          const res = Hands.detect(v, t), c = list[k];
          const seen = !res ? '' : PRACTICE_TEST.next(res.f) ? '엄지' : handShape(res.f) === 'palm' ? '손바닥' : PRACTICE_TEST.again(res.f) ? '주먹' : PRACTICE_TEST.prev(res.f) ? '지숫자 2' : '손 보임';
          see.textContent = res ? '보이는 모양: ' + seen : '손이 안 보여요';
          hold = res && PRACTICE_TEST[c](res.f) ? hold + dt : 0;
          $('.hp-bar', box).style.width = Math.min(100, Math.round(hold / 7)) + '%';
          if (hold >= 700) pass();
        } catch (e) { /* 한 장면을 못 읽어도 계속 */ }
      }
      requestAnimationFrame(tick);
    };
    see.textContent = '카메라를 켜는 중이에요';
    Cam.start(v).then(() => Hands.load()).then(() => { if (alive()) { see.textContent = ''; tick(); } })
      .catch(e => { see.textContent = e && e.name ? Cam.why(e) : '손 인식을 불러오지 못했어요'; });
  }, {
    onClose: () => {
      gen++;
      HandIn.paused = wasPaused;
      /* 연습 화면만 카메라를 쓰고 있었으면 끕니다. */
      const using = HandIn.on || document.querySelector('#lBody .cam-v') || curScreen === 'cam';
      if (!using) Cam.stop();
    }
  });
}
