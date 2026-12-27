'use strict';
/* 편집 내용. 시간은 모두 "전체 시간"(가장 먼저 찍기 시작한 순간이 0초)입니다.
   clips[i]: { id, name, blob, url, kind, dur, hasV, hasA, w, h, off, rate, ok, manual, fit, ... }
   cuts: [{ t, id }] t초부터 id 영상이 메인 */
const P = { clips: [], cuts: [], audio: null, in: 0, out: null, aspect: 'wide' };
const Model = {
  clip: id => P.clips.find(c => c.id === id),
  placed: c => c.ok || c.manual,
  local: (c, T) => (T - c.off) * c.rate,
  end: c => c.off + c.dur / c.rate,
  covers: (c, T) => !!c && Model.placed(c) && T >= c.off - 1e-6 && T < Model.end(c) - 1e-3,
  total: () => P.clips.filter(Model.placed).reduce((m, c) => Math.max(m, Model.end(c)), 0),
  outAt: () => Math.min(P.out == null ? Infinity : P.out, Model.total()),
  /* T초의 메인 영상. 고른 영상이 그때 안 찍히고 있으면 바로 전에 골랐던 것, 그것도 없으면 찍히고 있는 것 */
  mainAt(T) {
    const see = c => c && c.hasV && Model.covers(c, T);
    for (let i = P.cuts.length - 1; i >= 0; i--) if (P.cuts[i].t <= T + 1e-6) { const c = Model.clip(P.cuts[i].id); if (see(c)) return c; }
    return P.clips.find(see) || null;
  },
  audioAt(T) {
    const hear = c => c && c.hasA && Model.covers(c, T);
    const a = Model.clip(P.audio); if (hear(a)) return a;
    const m = Model.mainAt(T); if (hear(m)) return m;
    return P.clips.find(hear) || null;
  },
  /* a~b초를 같은 영상이 이어지는 토막 [{ a, b, c }] 으로 나눔 (c 가 null 이면 아무것도 안 찍힌 때) */
  segs(at, a, b) {
    const ts = new Set([a, b]);
    for (const k of P.cuts) ts.add(k.t);
    for (const c of P.clips) if (Model.placed(c)) { ts.add(c.off); ts.add(Model.end(c)); }
    const s = [...ts].filter(t => t >= a && t <= b).sort((p, q) => p - q), out = [];
    for (let i = 0; i + 1 < s.length; i++) {
      if (s[i + 1] - s[i] < 1e-6) continue;
      const c = at((s[i] + s[i + 1]) / 2), last = out[out.length - 1];
      if (last && last.c === c) last.b = s[i + 1]; else out.push({ a: s[i], b: s[i + 1], c });
    }
    return out;
  },
  /* T초부터 다음 장면이 바뀌는 곳까지 id 영상을 메인으로 */
  setMain(T, id) {
    const near = P.cuts.find(k => Math.abs(k.t - T) < 0.05);
    if (near) near.id = id;
    else {
      /* 첫 장면을 고르기 전에 뒤쪽부터 고르면 앞쪽은 지금 보이는 영상으로 남김 */
      if (!P.cuts.length) P.cuts = Model.segs(Model.mainAt, 0, T).filter(s => s.c).map(s => ({ t: s.a, id: s.c.id }));
      P.cuts.push({ t: T, id });
    }
    Model.tidy();
  },
  tidy() {
    P.cuts = P.cuts.filter(k => Model.clip(k.id)).sort((a, b) => a.t - b.t).filter((k, i, all) => !i || all[i - 1].id !== k.id);
  },
  /* T초가 들어 있는 장면을 앞 장면에 붙임 */
  joinPrev(T) {
    let i = P.cuts.length - 1;
    while (i > 0 && P.cuts[i].t > T + 1e-6) i--;
    if (i < 1) return false;
    P.cuts.splice(i, 1); Model.tidy(); return true;
  },
  dump: () => JSON.parse(JSON.stringify({ cuts: P.cuts, audio: P.audio, in: P.in, out: P.out, aspect: P.aspect, clips: P.clips.map(c => ({ id: c.id, off: c.off, rate: c.rate, ok: c.ok, manual: c.manual, fit: c.fit })) })),
  load(d) {
    for (const k of ['cuts', 'audio', 'in', 'out', 'aspect']) P[k] = d[k];
    for (const s of d.clips) { const c = Model.clip(s.id); if (c) Object.assign(c, s); }
    Model.tidy();
  }
};
if (typeof module !== 'undefined') module.exports = { P, Model };
