/* 체형: 만든 캐릭터의 가슴, 엉덩이, 허벅지를 막대로 키우고 줄입니다. 점마다 움직일 방향을 한 번 셈해 두고, 막대 값만큼 더합니다. */
export const PARTS = [['chest', '가슴'], ['seat', '엉덩이'], ['thigh', '허벅지']];
/* 크기 막대의 끝. 1 이 그림대로입니다. */
export const RANGE = { chest: [0, 2], seat: [0.5, 2], thigh: [0.5, 2] };
export const PLAIN = { chest: 1, chestSway: 0, seat: 1, seatSway: 0, thigh: 1, thighSway: 0 };
/* 예전에 저장한 캐릭터는 가슴 크기(size)와 흔들림(sway 0~2)만 있습니다. */
export const figureOf = f => { const o = { ...PLAIN }; if (!f) return o; if ('chest' in f) { for (const k in o) if (isFinite(f[k])) o[k] = +f[k]; return o; } if (f.size !== undefined) o.chest = f.size; o.chestSway = [0, 0.3, 0.6][f.sway || 0] || 0; return o; };

const clip = (v, a, b) => Math.max(a, Math.min(b, v)), dome = v => (Math.abs(v) >= 1 ? 0 : (0.5 + 0.5 * Math.cos(Math.PI * v))), ease = (v, a, b) => { const t = clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* d = doll.mjs 의 build() 결과 → { front, back: 부위마다 점의 방향(m), sway: 점마다 [가슴, 엉덩이, 왼 허벅지, 오른 허벅지], seat, thigh: 흔들릴 자리 } */
export function shapeOf(d) {
  const n = d.jw.length / 4, bone = k => d.bones.find(b => b.name === k), L = bone('leftUpperLeg'), R = bone('rightUpperLeg'); if (!L || !R) return null;
  const P = { front: d.front.pos, back: d.back.pos }, w = (re) => { const of = d.bones.map(b => (re.test(b.name) ? 1 : 0)), o = new Float32Array(n); for (let i = 0; i < n * 4; i++) o[i >> 2] += of[d.ji[i]] * d.jw[i]; return o; };
  const headW = w(/^(head|neck)$/), armW = w(/Arm|Hand/), lw = w(/^leftUpperLeg$/), rw = w(/^rightUpperLeg$/), low = w(/LowerLeg|Foot/), skin = i => (d.armOf[i] > 0.5 ? 0 : (1 - clip(armW[i] * 1.6, 0, 1)) * (1 - clip(headW[i] * 2, 0, 1)));
  const cx = (L.a[0] + R.a[0]) / 2, hy = (L.a[1] + R.a[1]) / 2, len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), S = len / 0.4;
  /* 높이마다 몸통의 너비와 앞뒤 */
  const H = 0.012, rows = new Map(), row = y => rows.get(Math.round(y / H));
  for (let i = 0; i < n; i++) { if (skin(i) < 0.6 || low[i] > 0.5) continue; const x = P.front[i * 3] - cx, y = Math.round(P.front[i * 3 + 1] / H), r = rows.get(y) || rows.set(y, { a: 9, b: -9, f: -9, k: 9 }).get(y); r.a = Math.min(r.a, x); r.b = Math.max(r.b, x); r.f = Math.max(r.f, P.front[i * 3 + 2]); r.k = Math.min(r.k, P.back[i * 3 + 2]); }
  const out = { front: {}, back: {}, sway: new Float32Array(n * 4) }; for (const k of ['front', 'back']) for (const [p] of PARTS) out[k][p] = new Float32Array(n * 3);

  /* 가슴: 앞으로 나온 만큼을 키우고, 어깨와 허리를 잇는 선보다 넓은 만큼만 옆으로도 넓힙니다. */
  if (d.bust) {
    const [y1, y0] = d.bust.span, wide = y => { const r = row(y); return r ? (r.b - r.a) / 2 : 0; }, w0 = wide(y0) || 0.12, w1 = wide(y1) || w0;
    for (let i = 0; i < n; i++) {
      const own = d.bust.own[i], y = P.front[i * 3 + 1], s = skin(i); if (!s) continue; const f = out.front.chest, b = out.back.chest;
      if (own > 0) { f[i * 3 + 2] += own; f[i * 3 + 1] -= own * 0.12; out.sway[i * 4] = d.bust.lobe[i * 2] + d.bust.lobe[i * 2 + 1]; }
      if (y > y0 && y < y1) { const r = row(y); if (!r) continue; const h = (r.b - r.a) / 2 || 1, x = P.front[i * 3] - cx - (r.a + r.b) / 2, u = clip(x / h, -1, 1), t = (y - y0) / (y1 - y0), more = clip(h - (w0 + (w1 - w0) * t), 0, 0.03 * S) * 0.7 + 0.006 * S * dome(t * 2 - 1), v = u * more * s; f[i * 3] += v; b[i * 3] += P.front[i * 3 + 2] - P.back[i * 3 + 2] < 1e-5 ? v : v * Math.abs(u); }
    }
  }
  /* 이미 크게 그려진 가슴은 막대 끝에서도 17cm 를 넘지 않습니다. */
  const most = { chest: d.bust ? clip((0.17 * S) / d.bust.out - 1, 0.25, 1) : 1 }; out.front.most = out.back.most = most;
  /* 엉덩이: 뒤로 둥근 두 덩어리, 옆으로는 조금. 앞판과 뒤판이 만나는 옆선은 벌어지지 않게 그대로 둡니다. */
  const mid = hy - len * 0.02, hr = row(mid) || { a: -0.16 * S, b: 0.16 * S }, hw = (hr.b - hr.a) / 2, hx = cx + (hr.a + hr.b) / 2, A = clip(hw * 0.26, 0.026, 0.05);
  for (let i = 0; i < n; i++) {
    const s = skin(i) * (1 - low[i]); if (!s) continue; const x = (P.front[i * 3] - hx) / hw, y = (P.front[i * 3 + 1] - mid) / len, tall = dome(y > 0 ? y / 0.46 : y / 0.4) ** 0.8; if (!tall) continue;
    const lobe = Math.max(dome((x - 0.45) / 0.62), dome((x + 0.45) / 0.62), 0.72 * dome(x / 0.7)), k = lobe * tall * s * ease(P.front[i * 3 + 2] - P.back[i * 3 + 2], 0, 0.07 * S); out.back.seat[i * 3 + 2] -= A * k; out.back.seat[i * 3 + 1] += A * 0.1 * k; out.sway[i * 4 + 1] = k;
    const side = clip(x, -1, 1) * hw * 0.09 * tall * s; out.front.seat[i * 3] += side; out.back.seat[i * 3] += side;
  }
  /* 허벅지: 다리 가운데 선에서 둥글게. 안쪽은 서로 닿으므로 덜 */
  for (const [b, leg, c, g] of [[L, lw, 2, 1], [R, rw, 3, -1]]) {
    const dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], l2 = dx * dx + dy * dy; let zs = 0, zc = 0; for (let i = 0; i < n; i++) if (leg[i] > 0.6) { zs += P.front[i * 3 + 2] + P.back[i * 3 + 2]; zc += 2; } const az = zc ? zs / zc : b.a[2];
    for (let i = 0; i < n; i++) {
      const v = leg[i] * skin(i); if (v < 0.01) continue; const x = P.front[i * 3] - b.a[0], t = (x * dx + (P.front[i * 3 + 1] - b.a[1]) * dy) / l2, prof = t < 0.28 ? 0.45 + 0.55 * ease(t, -0.1, 0.28) : 1 - ease(t, 0.3, 1.02), o = x - dx * t, k = 0.3 * v * prof;
      for (const m of ['front', 'back']) { out[m].thigh[i * 3] += o * k * (o * g < 0 ? 0.4 : 1); out[m].thigh[i * 3 + 2] += (P[m][i * 3 + 2] - az) * k; }
      out.sway[i * 4 + c] = v * prof;
    }
  }
  out.at = { seat: [hx, mid, (row(mid) || { k: -0.1 }).k], left: L.a.map((v, i) => v + (L.b[i] - v) * 0.35), right: R.a.map((v, i) => v + (R.b[i] - v) * 0.35) }; out.big = S; return out;
}
/* 막대 값을 넣은 점의 자리 */
export function shaped(base, push, f) { const o = base.slice(); for (const [k] of PARTS) { const v = push[k], e = f[k] > 1 && push.most ? (f[k] - 1) * (push.most[k] ?? 1) : f[k] - 1; if (e) for (let i = 0; i < o.length; i++) o[i] += v[i] * e; } return o; }
