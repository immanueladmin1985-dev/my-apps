/* 짚어 준 관절에서 입체 자세를 세우고, 그 자세를 다음 장면들로 이어 갑니다.
   좌표: x 오른쪽, y 위, z 보는 사람 쪽. 길이는 키 1.6m 쯤인 몸의 m 입니다. */
export const LEN = { trunk: 0.47, chest: 0.33, hips: 0.2, up: 0.27, fore: 0.25, thigh: 0.41, shin: 0.41 };
/* 팔다리: [뿌리, 가운데, 끝, 윗길이, 아랫길이, 왼쪽이면 1, 다리인지] */
const LIMB = [[11, 13, 15, LEN.up, LEN.fore, 1, 0], [12, 14, 16, LEN.up, LEN.fore, -1, 0], [23, 25, 27, LEN.thigh, LEN.shin, 1, 1], [24, 26, 28, LEN.thigh, LEN.shin, -1, 1]];
const TIPS = { 15: [17, 19, 21], 16: [18, 20, 22] };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const size = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = size(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, clip = (v, a, b) => Math.max(a, Math.min(b, v)), over = v => (v > 0 ? v * v : 0), mix = (a, b, u) => add(a, sub(b, a), u);
/* a 를 b 로 보내는 가장 짧은 회전으로 v 를 u 만큼 돌립니다. */
function swing(a, b, v, u = 1) {
  const n = cross(a, b), s = size(n), c = dot(a, b); if (s < 1e-6) return c > 0 ? v : (() => { const o = unit(cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return about(o, Math.PI * u, v); })();
  return about(unit(n), Math.atan2(s, c) * u, v);
}
export function about(k, t, v) { const c = Math.cos(t), s = Math.sin(t), d = dot(k, v) * (1 - c), x = cross(k, v); return [0, 1, 2].map(i => v[i] * c + x[i] * s + k[i] * d); }
/* 몸의 축 셋: 왼쪽, 위, 앞 */
const axes = (x, y) => { const u = unit(y), l = unit(add(x, u, -dot(x, u))); return [l, u, cross(l, u)]; };

/* 사람 관절이 꺾일 수 있는 쪽인지. 클수록 어색합니다. g: 왼쪽 1, 오른쪽 -1 */
function odd(a, b, [X, U, F], g, leg, low = 0) {
  const h = cross(a, b), bend = size(h), way = leg ? swing([-U[0], -U[1], -U[2]], a, X) : swing([X[0] * g, X[1] * g, X[2] * g], a, [-U[0] * g, -U[1] * g, -U[2] * g]), hinge = bend > 1e-4 ? dot(h, way) / bend : 1, f = dot(a, F), out = dot(a, X) * g;
  return leg ? 1.6 * bend * over(0.6 - hinge) + 3 * over(-f - 0.45) + 2 * over(-out - 0.4) + 1 * over(dot(a, U) - 0.75) + 0.5 * over(-0.75 - dot(a, b)) - 0.03 * f + 0.3 * low * over(Math.abs(f + dot(b, F)) - 0.35)
    : 0.25 * bend * over(0.2 - hinge) + 2 * over(-f - 0.6) + 1.5 * over(-out - 0.45) + 0.5 * over(-0.8 - dot(a, b)) - 0.02 * f;
}
/* 화면에 보이는 자리(mid, end: 뿌리에서 잰 [x, y])에 맞으면서 사람답고 앞 장면과 이어지는 두 뼈의 방향을 찾습니다. */
function fit(o) {
  const { L1, L2, wm, we, ax, g, leg, was, keep = 0, like, trust = 0, side, low = 0, ease = 1.05 } = o;
  /* 거의 다 펴 보이는 뼈는 편 것으로 봅니다. 사람마다 뼈 길이가 조금씩 다릅니다. */
  const near = (v, L) => { const l = Math.hypot(...v) || 1e-6, k = clip(L / l, 1, ease); return [v[0] * k, v[1] * k]; }, mid = near(o.mid, L1), rest = near([o.end[0] - o.mid[0], o.end[1] - o.mid[1]], L2), end = [mid[0] + rest[0], mid[1] + rest[1]];
  const cost = (a, b) => {
    const x = a[0] * L1, y = a[1] * L1; let e = wm * 30 * ((x - mid[0]) ** 2 + (y - mid[1]) ** 2) + we * 30 * ((x + b[0] * L2 - end[0]) ** 2 + (y + b[1] * L2 - end[1]) ** 2) + odd(a, b, ax, g, leg, low);
    if (was) e += keep * (size(sub(a, was[0])) ** 2 + size(sub(b, was[1])) ** 2);
    if (like) e += trust * (size(sub(a, like[0])) ** 2 + size(sub(b, like[1])) ** 2);
    if (side) { if (side[0]) e += 6 * over(0.15 - a[2] * side[0]); if (side[1]) e += 6 * over(0.15 - b[2] * side[1]); }
    return e;
  };
  const flat = (v, L) => { const l = Math.hypot(...v) || 1e-6, k = Math.min(1, L / l); return [(v[0] * k) / L, (v[1] * k) / L, Math.sqrt(Math.max(0, 1 - ((l * k) / L) ** 2))]; };
  const A = flat(mid, L1), B = flat([end[0] - mid[0], end[1] - mid[1]], L2), seeds = [];
  for (const s of [1, -1]) for (const t of [1, -1]) seeds.push([[A[0], A[1], A[2] * s], [B[0], B[1], B[2] * t]]);
  if (was) seeds.push(was); if (like) seeds.push(like);
  let best = null, least = Infinity;
  for (const s of seeds) {
    let a = unit(s[0]), b = unit(s[1]), e = cost(a, b);
    for (let h = 0.3; h > 0.008; h *= 0.5) for (let r = 0; r < 6; r++) {
      let moved = false;
      for (let k = 0; k < 3; k++) for (const q of [h, -h]) {
        const d = [0, 0, 0]; d[k] = q; const a2 = unit(add(a, d)), b2 = unit(add(b, d)); let v = cost(a2, b); if (v < e - 1e-7) { a = a2; e = v; moved = true; }
        v = cost(a, b2); if (v < e - 1e-7) { b = b2; e = v; moved = true; }
      }
      if (!moved) break;
    }
    if (e < least) { least = e; best = [a, b]; }
  }
  return best;
}

/* 몸통이 짧게 보이면 그만큼 앞뒤로 기운 것입니다. 사람마다 몸통 길이가 달라 조금은 봐줍니다. */
const leanOf = (r, low = 0) => { const c = clip(r * (1.07 - 0.1 * low), 0.05, 1); return Math.sqrt(1 - c * c); };
/* 얼마나 낮게 앉았는지(0~1). 쭈그려 앉으면 몸통은 앞으로 숙습니다. h: 발목에서 엉덩이까지의 높이(m) */
const sunk = h => clip((0.62 - h) / 0.25, 0, 1);

/* 짚은 점 m = { p: { 11: [x, y] ... } (화면 높이를 1 로 잰 자리, y 는 아래로), yaw, tilt, near: { 관절: 1 가까이, -1 멀리 }, k: 화면 높이 1 이 몇 m 인지의 역수 }
   → { s(1m 의 화면 길이), pel, chest(축 셋), bone[뿌리] = [윗방향, 아랫방향] } */
export function build(m) {
  const P = m.p, near = m.near || {}, mid2 = (a, b) => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2], d2 = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  const S = mid2(11, 12), H = mid2(23, 24), tr = [S[0] - H[0], S[1] - H[1]], tl = Math.hypot(...tr);
  /* 어떤 뼈도 제 길이보다 길게 보일 수는 없으므로, 가장 길게 보이는 뼈로 크기를 정합니다. */
  const least = Math.max(tl / LEN.trunk, d2(11, 12) / LEN.chest, ...LIMB.flatMap(([a, b, c, l1, l2]) => [(d2(a, b) / l1) * 0.93, (d2(b, c) / l2) * 0.93])), s = clip(m.k || least, least, least * 1.1);
  const tilt = tl / s > LEN.trunk * 0.5 ? Math.atan2(tr[0], -tr[1]) : m.tilt || 0, co = Math.cos(tilt), si = Math.sin(tilt);
  /* 기운 만큼 되돌려 놓은 자리(m, y 위) */
  const at = q => { const x = q[0] / s, y = q[1] / s; return [x * co + y * si, -(y * co - x * si)]; }, rel = (a, b) => { const p = at(P[a]), q = at(P[b]); return [q[0] - p[0], q[1] - p[1]]; };
  const yaw = m.yaw || 0, sh = rel(12, 11), c0 = clip(sh[0] / LEN.chest, -1, 1); let c = Math.cos(yaw), z = Math.sin(yaw); const low = sunk(at(mid2(23, 24))[1] - at(mid2(27, 28))[1]);
  const turnSign = near[11] || (near[12] ? -near[12] : 0) || (Math.abs(z) > 0.3 ? Math.sign(z) : 0);
  const said = near[11] || near[12]; if (turnSign && (said || Math.abs(z) > 0.3)) { c = said ? clip(c0, -0.92, 0.92) : c0; z = turnSign * Math.sqrt(1 - c * c); } else { c = Math.sign(c) || 1; z = 0; }
  const x = [c, 0, z], fw = cross(x, [0, 1, 0]), up = clip(tl / s / LEN.trunk, 0.05, 1), lean = Math.abs(fw[2]) > 0.35 ? Math.sign(fw[2]) * leanOf(up, low) : 0;
  const chest = axes(x, [0, Math.sqrt(1 - lean * lean), lean]), pel = axes(x, unit([0, 1, lean * 0.7])), bone = {};
  for (const [a, b, e, l1, l2, g, leg] of LIMB) bone[a] = fit({ L1: l1, L2: l2, mid: rel(a, b), end: rel(a, e), wm: 3, we: 3, ax: leg ? pel : chest, g, leg, low, ease: 1.1, side: [near[b], near[e]] });
  /* 다시 기울입니다. */
  const back = v => [v[0] * co + v[1] * si, v[1] * co - v[0] * si, v[2]];
  return { s, roll: rollOf(j => P[j], s) * (1 - low), low, pel: pel.map(back), chest: chest.map(back), bone: Object.fromEntries(Object.entries(bone).map(([k, v]) => [k, v.map(back)])) };
}

/* 화면에서 두 골반 점이 기운 만큼(라디안). 비스듬하거나 옆을 보고 있으면 믿을 수 없어 0 입니다. + 는 왼쪽 골반이 올라간 것 */
function rollOf(at, s) { const a = at(23), b = at(24), dx = Math.abs(a[0] - b[0]), wide = clip((dx / s / LEN.hips - 0.8) / 0.15, 0, 1); return -clip(Math.atan2(a[1] - b[1], dx || 1e-6) * 1.3, -0.45, 0.45) * wide; }
/* 골반만 돌립니다. r: 좌우 기울기(+ 왼쪽이 위로), t: 돌리기(+ 왼쪽으로). 발은 제자리에 두고 무릎이 굽거나 펴집니다. 읽은 점(33개)을 받아 새로 돌려줍니다. */
export function pelvis(w, { r = 0, t = 0 }) {
  if (Math.abs(r) + Math.abs(t) < 1e-3) return w; const o = w.map(q => q.slice()), V = i => [w[i][0], -w[i][1], -w[i][2]], put = (i, v) => { o[i][0] = v[0]; o[i][1] = -v[1]; o[i][2] = -v[2]; };
  const M = mix(V(23), V(24), 0.5), half = size(sub(V(23), V(24))) / 2, [X, U, F] = axes(sub(V(23), V(24)), sub(mix(V(11), V(12), 0.5), M)), side = about(F, r, about(U, t, X));
  const legs = [[23, 1], [24, -1]].map(([h, g]) => { const k = V(h + 2), a = V(h + 4), H = add(M, side, half * g); return { h, H, k, a, A: size(sub(k, V(h))), B: size(sub(a, k)) }; });
  /* 올라간 쪽 다리가 바닥에 안 닿으면 그만큼 몸을 낮춥니다. */
  const low = Math.max(0, ...legs.map(l => { const L = (l.A + l.B) * 0.9995, d = sub(l.a, l.H), over1 = d[0] * d[0] + d[2] * d[2]; return over1 < L * L ? -d[1] - Math.sqrt(L * L - over1) : 0; }));
  for (const l of legs) {
    const d = sub(add(l.a, [0, 1, 0], low), l.H), m = size(d) || 1, u = d.map(v => v / m), D = clip(m, Math.abs(l.A - l.B) + 0.02, (l.A + l.B) * 0.9995), x = (l.A * l.A - l.B * l.B + D * D) / (2 * D), off = Math.sqrt(Math.max(0, l.A * l.A - x * x));
    let b = add(sub(l.k, mix(V(l.h), l.a, 0.5)), F, 0.05); b = unit(add(b, u, -dot(b, u))); put(l.h, l.H); put(l.h + 2, add(add(l.H, u, x), b, off)); const a = add(l.H, u, D), mv = sub(a, l.a); for (const j of [4, 6, 8]) put(l.h + j, add(V(l.h + j), mv));
  }
  return o;
}

/* 자세를 읽은 점(33개, y 아래, z 뒤가 +)의 꼴로 씁니다. w 가 있으면 손끝과 발, 머리는 거기에서 가져옵니다. */
export function points(o, w) {
  const O = Array.from({ length: 33 }, () => [0, 0, 0, 1]), put = (i, v) => { O[i] = [v[0], -v[1], -v[2], w ? w[i][3] : 1]; };
  const [px] = o.pel, [cx, cu, cf] = o.chest, C = o.chest[1].map(v => v * LEN.trunk), J = { 23: px.map(v => v * LEN.hips / 2), 24: px.map(v => -v * LEN.hips / 2), 11: add(C, cx, LEN.chest / 2), 12: add(C, cx, -LEN.chest / 2) };
  for (const [a, b, e, l1, l2] of LIMB) { J[b] = add(J[a], o.bone[a][0], l1); J[e] = add(J[b], o.bone[a][1], l2); }
  for (const k in J) put(k, J[k]);
  for (const [e, t] of Object.entries(TIPS)) for (const j of t) put(j, add(J[e], w ? [w[j][0] - w[e][0], w[e][1] - w[j][1], w[e][2] - w[j][2]] : o.bone[e - 4][1], w ? 1 : 0.08));
  for (const [a, e, he, to] of [[23, 27, 29, 31], [24, 28, 30, 32]]) { const f = o.foot && o.foot[a], d = f || foot(o, a); put(he, add(J[e], [d[0], d[1], d[2]], -0.05)); put(to, add(J[e], d, 0.13)); }
  const h = add(C, cu, 0.2), [hx, , hf] = o.head || o.chest; put(7, add(h, hx, 0.07)); put(8, add(h, hx, -0.07)); const nose = add(add(h, hf, 0.1), o.head ? o.head[1] : cu, -0.02);
  for (const j of [0, 1, 2, 3, 4, 5, 6, 9, 10]) put(j, nose);
  return O;
}
/* 짚지 않은 발은 무릎이 향한 쪽으로, 바닥과 나란히 둡니다. 뒤꿈치 점은 발끝 점보다 조금 높습니다. */
function foot(o, a) { const [X, U, F] = o.pel, [t, c] = o.bone[a], k = add(F, t, 0.4), low = U[1] > 0.4 ? [0, 1, 0] : c.map(v => -v); let f = add(k, low, -dot(k, low)); if (size(f) < 0.2) f = add(F, low, -dot(F, low)); return size(f) < 1e-3 ? F : unit(add(unit(f), low, -0.35)); }

/* 읽은 몸(w)에서 같은 꼴의 자세를 꺼냅니다. */
export function take(w) {
  const v = (a, b) => [w[b][0] - w[a][0], w[a][1] - w[b][1], w[a][2] - w[b][2]], mid = (a, b) => [0, 1, 2].map(k => (w[a][k] + w[b][k]) / 2), S = mid(11, 12), H = mid(23, 24), up = [S[0] - H[0], H[1] - S[1], H[2] - S[2]];
  const o = { pel: axes(v(24, 23), up), chest: axes(v(12, 11), up), bone: {}, foot: {} }; for (const [a, b, e] of LIMB) o.bone[a] = [unit(v(a, b)), unit(v(b, e))];
  o.foot[23] = unit(v(29, 31)); o.foot[24] = unit(v(30, 32)); const ex = unit(v(8, 7)), M = mid(7, 8), f = [w[0][0] - M[0], M[1] - w[0][1], M[2] - w[0][2]], hf = unit(add(f, ex, -dot(f, ex))); o.head = [ex, cross(hf, ex), hf];
  return o;
}

/* 축 셋을 회전(사원수)으로. r = 왼쪽·위·앞을 열로 둔 행렬 */
const quat = ([x, y, z]) => { const m = [x, y, z], t = x[0] + y[1] + z[2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } else { const i = x[0] > y[1] && x[0] > z[2] ? 0 : y[1] > z[2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(Math.max(1e-9, 1 + m[i][i] - m[j][j] - m[k][k])) * 2; q = [0, 0, 0, 0]; q[i] = s / 4; q[j] = (m[i][j] + m[j][i]) / s; q[k] = (m[i][k] + m[k][i]) / s; q[3] = (m[j][k] - m[k][j]) / s; } return q; };
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], inv = q => [-q[0], -q[1], -q[2], q[3]];
const part = (q, u) => { const s = q[3] < 0 ? -1 : 1, w = clip(q[3] * s, -1, 1), a = Math.acos(w) * u, l = Math.hypot(q[0], q[1], q[2]); if (l < 1e-6) return [0, 0, 0, 1]; const k = (Math.sin(a) * s) / l; return [q[0] * k, q[1] * k, q[2] * k, Math.cos(a)]; }, turnBy = (q, v) => { const u = [q[0], q[1], q[2]], t = cross(u, v).map(x => x * 2), c = cross(u, t); return [0, 1, 2].map(i => v[i] + q[3] * t[i] + c[i]); };

/* body(입체 점), pic(화면 점): 장면마다. marks: [{ i: 장면 번호, ...build 의 m }]. 짚은 장면부터 다음 짚은 장면이나 끝(cuts)까지 이어 갑니다.
   읽는 모델이 짚은 장면에서 어떻게 틀렸는지를 배워, 모델이 비슷하게 읽은 장면마다 같은 만큼 바로잡습니다. */
export function follow(body, pic, aspect, fps, marks, cuts) {
  const n = body.length, own = new Uint8Array(n), hip = Array.from({ length: n }, () => [0, 0, 0]), out = body.slice(), stops = [...(cuts || []), ...marks.map(m => m.i), n].sort((a, b) => a - b);
  for (const m of marks) {
    const to = stops.find(v => v > m.i), T = build(m), M = take(body[m.i]), q0 = quat(M.chest), h0 = quat(M.pel), fc = mul(quat(T.chest), inv(q0)), fp = mul(quat(T.pel), inv(h0));
    const flat = (p, a, b) => [(p[b][0] - p[a][0]) * aspect, p[b][1] - p[a][1]], first = pic[m.i];
    /* 화면에서의 몸 크기는 짚은 장면의 크기에서 시작해, 몸통과 어깨가 커지고 작아지는 만큼만 바꿉니다. */
    const gauge = i => { const p = pic[i], l = [[11, 12, LEN.chest], [23, 11, LEN.trunk], [24, 12, LEN.trunk], ...LIMB.flatMap(([a, b, e, u, v]) => [[a, b, u], [b, e, v]])].map(([a, b, L]) => Math.hypot(...flat(p, a, b)) / L).sort((a, b) => b - a); return (l[0] + l[1] + l[2]) / 3; };
    const h = m.hip || {}, dr = T.roll - rollOf(j => [first[j][0] * aspect, first[j][1]], T.s) * (1 - T.low), tip = [(h.r || 0) + (Math.abs(dr) > 0.05 ? dr : 0), h.t || 0, h.p || 0], g0 = gauge(m.i), win = Math.round(fps * 0.8), G = []; for (let i = m.i; i < to; i++) G.push(gauge(i));
    /* 이 사람의 팔과 다리 길이: 가장 곧게 펴 보인 장면들에서 잽니다. */
    const own1 = LIMB.map(([a, b, e, u, v]) => { const l = []; for (let i = m.i; i < to; i++) l.push((Math.hypot(...flat(pic[i], a, b)) + Math.hypot(...flat(pic[i], b, e))) / (u + v) / T.s); l.sort((x, y) => x - y); return l[Math.floor((l.length - 1) * 0.92)]; }), reach = [0, 0, 2, 2].map(k => clip(Math.max(own1[k], own1[k + 1]), 0.86, 1.08));
    const trunkOf = q => [((q[11][0] + q[12][0] - q[23][0] - q[24][0]) / 2) * aspect, (q[23][1] + q[24][1] - q[11][1] - q[12][1]) / 2], tr0 = trunkOf(first), T0 = [(m.p[11][0] + m.p[12][0] - m.p[23][0] - m.p[24][0]) / 2, (m.p[23][1] + m.p[24][1] - m.p[11][1] - m.p[12][1]) / 2];
    let was = null, side0 = T.chest, sc = T.s;
    for (let i = m.i; i < to; i++) {
      const p = pic[i], R = take(body[i]), top = Math.max(...G.slice(Math.max(0, i - m.i - win), i - m.i + win + 1)); sc += (clip(top, T.s * 0.75, T.s * 1.35) - sc) * (i === m.i ? 0 : 0.06); const s = sc;
      /* 몸통: 짚은 장면에서 어긋난 만큼 돌립니다. 모델이 다르게 읽기 시작하면 그만큼 덜 돌립니다. */
      const away = (a, b) => 2 * Math.acos(clip(Math.abs(dot(a, b) + a[3] * b[3]), 0, 1)), qc = quat(R.chest), qp = quat(R.pel), legsOff = Math.hypot(...[25, 26, 27, 28].flatMap(j => { const a = flat(p, j % 2 ? 23 : 24, j), b = flat(first, j % 2 ? 23 : 24, j); return [a[0] - b[0], a[1] - b[1]]; })) / T.s, hid = [11, 12].filter(j => p[j][1] < 0 || p[j][1] > 1 || p[j][0] < 0 || p[j][0] > 1).length / 2;
      /* 어깨가 안 보이면, 다리 자세가 짚은 장면과 달라진 만큼 몸통도 덜 고집합니다. */
      const kc = Math.exp(-((away(qc, q0) / 0.9) ** 2) - hid * (legsOff / 0.8) ** 2);
      const cq = part(fc, kc), pq = part(fp, kc), read = R.chest.map(v => turnBy(cq, v)), bone = {}, fo = {};
      /* 어깨가 화면 밖이면 그쪽은 대신 그린 몸을 읽은 것이라, 몸 방향은 앞 장면을 거의 그대로 둡니다. */
      const turned = hid ? axes(mix(side0[0], read[0], 1 - hid * 0.9), mix(side0[1], read[1], 1 - hid * 0.9)) : read;
      const tr = trunkOf(p).map((v, k) => v + (T0[k] - tr0[k]) * kc), tl = Math.hypot(...tr) || 1e-6, low = sunk(((p[27][1] + p[28][1] - p[23][1] - p[24][1]) / 2) / s), z = leanOf(tl / s / LEN.trunk, low) * Math.sign((side0 ? side0[1][2] * 2 : 0) + turned[1][2] + 0.3 * turned[2][2]), fl = Math.sqrt(1 - z * z) / tl;
      const chest = axes(turned[0], mix(turned[1], [tr[0] * fl, tr[1] * fl, z], 0.75)), pel = R.pel.map(v => turnBy(pq, v)).map(v => swing(turned[1], chest[1], v, 0.7)); side0 = chest;
      for (const [li, [a, b, e, o1, o2, g, leg]] of LIMB.entries()) {
        const l1 = o1 * reach[li], l2 = o2 * reach[li], r = flat(p, a, b), z = flat(p, a, e), r0 = flat(first, a, b), z0 = flat(first, a, e), d = Math.hypot(r[0] - r0[0], r[1] - r0[1], z[0] - z0[0], z[1] - z0[1]) / (T.s * (l1 + l2)), dir = (size(sub(R.bone[a][0], M.bone[a][0])) + size(sub(R.bone[a][1], M.bone[a][1]))) / 2;
        const u = Math.exp(-((d / 0.35) ** 2) - (dir / 1.1) ** 2), t0 = [(m.p[b][0] - m.p[a][0]), (m.p[b][1] - m.p[a][1])], t1 = [(m.p[e][0] - m.p[a][0]), (m.p[e][1] - m.p[a][1])];
        const M1 = [(r[0] + (t0[0] - r0[0]) * u) / s, -(r[1] + (t0[1] - r0[1]) * u) / s], E1 = [(z[0] + (t1[0] - z0[0]) * u) / s, -(z[1] + (t1[1] - z0[1]) * u) / s];
        const like = [0, 1].map(k => unit(swing(M.bone[a][k], T.bone[a][k], R.bone[a][k], u))), vm = clip((p[b][3] - 0.2) / 0.5, 0, 1), ve = clip((p[e][3] - 0.2) / 0.5, 0, 1);
        const got = i === m.i ? T.bone[a] : fit({ L1: l1, L2: l2, mid: M1, end: E1, wm: (0.25 + 0.75 * u) * Math.max(vm, u * 0.8), we: Math.max(ve, u * 0.8), ax: leg ? pel : chest, g, leg, was: was && was[a], keep: 0.5, like, low, trust: 0.2 + 0.5 * u });
        bone[a] = got; if (leg) fo[a] = unit(mix(R.foot[a], foot({ pel, bone }, a), 0.35 + 0.5 * u));
      }
      /* 막대로 맞춘 골반은 읽는 모델이 거의 못 보는 것이라, 몸 방향이 달라져도 절반은 남깁니다. */
      hip[i] = tip.map(v => v * (0.5 + 0.5 * kc));
      was = bone; out[i] = points({ s, pel, chest, bone, foot: fo, head: Math.abs(chest[2][2]) > 0.2 && chest[2][2] < 0 ? null : R.head }, body[i]); own[i] = 1;
    }
  }
  return { body: out, own, hip };
}

/* 팔을 내리고 선 자세 */
export function upright(yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw), X = [c, 0, s], U = [0, 1, 0], F = [-s, 0, c], arm = g => { const v = [X[0] * 0.3 * g, -0.95, X[2] * 0.3 * g]; return [v, v]; }, leg = g => { const v = [X[0] * 0.06 * g, -1, X[2] * 0.06 * g]; return [v, v]; };
  return { pel: [X, U, F], chest: [X, U, F], bone: { 11: arm(1), 12: arm(-1), 23: leg(1), 24: leg(-1) } };
}
