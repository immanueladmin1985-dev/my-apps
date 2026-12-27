/* 체형: 만든 캐릭터의 가슴, 엉덩이, 허벅지를 막대로 키우고 줄입니다. 점마다 움직일 방향을 한 번 셈해 두고, 막대 값만큼 더합니다. */
export const PARTS = [['chest', '가슴'], ['seat', '엉덩이'], ['thigh', '허벅지']];
/* 크기 막대의 끝. 1 이 그림대로입니다. */
export const RANGE = { chest: [0, 2], seat: [0.5, 2], thigh: [0.5, 2] };
export const PLAIN = { chest: 1, chestSway: 0, seat: 1, seatSway: 0, thigh: 1, thighSway: 0 };
/* 예전에 저장한 캐릭터는 가슴 크기(size)와 흔들림(sway 0~2)만 있습니다. */
export const figureOf = f => { const o = { ...PLAIN }; if (!f) return o; if ('chest' in f) { for (const k in o) if (isFinite(f[k])) o[k] = +f[k]; return o; } if (f.size !== undefined) o.chest = f.size; o.chestSway = [0, 0.3, 0.6][f.sway || 0] || 0; return o; };

const clip = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (v, a, b) => { const t = clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* 막대 끝(2)에서 가운데가 커지는 비율 */
const CHEST = 0.34, SEAT = 0.3, THIGH = 0.26, SMOOTH = 14;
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

  /* 한 점을 밀어내면 뾰족해집니다. 부위를 둥근 덩어리로 보고 그 가운데에서 모든 쪽으로 고르게 부풀린 다음, 둘레로 갈수록 천천히 줄여 몸에 잇습니다.
     앞판과 뒤판이 만나는 옆선은 두 판의 자리가 같으므로 늘 함께 움직입니다. */
  const swell = (key, balls, core, reach, keep) => { for (const m of ['front', 'back']) { const p = P[m], o = out[m][key]; for (let i = 0; i < n; i++) {
    const s = keep(i, m); if (s < 0.004) continue; const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; let sum = 0, vx = 0, vy = 0, vz = 0, near = 9;
    for (const [c, r] of balls) { const dx = x - c[0], dy = y - c[1], dz = z - c[2], q = Math.hypot(dx / r[0], dy / r[1], dz / r[2]), w = Math.exp(-3 * q * q) + 1e-9; near = Math.min(near, q); sum += w; vx += dx * w; vy += dy * w; vz += dz * w; }
    const g = (1 - ease(near, core, reach)) * s; o[i * 3] += (vx / sum) * g; o[i * 3 + 1] += (vy / sum) * g; o[i * 3 + 2] += (vz / sum) * g; } } };
  const across = y => { const r = row(y) || { a: -0.14 * S, b: 0.14 * S, f: 0.08 * S, k: -0.08 * S }; return { x: cx + (r.a + r.b) / 2, w: (r.b - r.a) / 2, f: r.f, k: r.k }; };

  /* 가슴: 줄일 때는 나온 만큼을 덜면서 덩어리도 작게 하고(less), 키울 때는 두 덩어리를 통째로 부풀립니다. */
  const less = new Float32Array(n * 3);
  if (d.bust) {
    const { y, out: far, span } = d.bust, r = across(y), tall = Math.max(span[0] - y, y - span[1]), back = d.bust.z - far * 1.15;
    for (let i = 0; i < n; i++) { const own = d.bust.own[i], s = skin(i); if ((own || d.bust.trim[i]) && s) { less[i * 3 + 2] = own + d.bust.trim[i] * 1.4; less[i * 3 + 1] = -own * 0.12; out.sway[i * 4] = d.bust.lobe[i * 2] + d.bust.lobe[i * 2 + 1]; } }
    /* 그림의 모양을 그대로 키웁니다. 위쪽은 빗장뼈까지 천천히 잇고, 아래는 밑선에서 딱 끊어 배는 그대로 두므로 커져도 밑선이 살아 있습니다. */
    const low1 = Math.max(0.01, y - d.bust.fold), top = Math.max(span[0] - y, 0.04), cy = y + top * 0.3, R = [r.w * 0.7, top + 0.02 * S, far * 1.3], rim = r.w * 0.56;
    const under = i => { const x = P.front[i * 3] - r.x, dy = y - P.front[i * 3 + 1]; if (dy <= 0) return 1; const dx = Math.max(0, Math.abs(x) - r.w * 0.46) / rim, line = low1 * Math.sqrt(Math.max(0, 1 - dx * dx)); return 1 - ease(dy, line - 0.02 * S, line + 0.012 * S); };
    /* 범위를 정해 준 캐릭터는 그 동그라미 둘을 그대로 덩어리로 씁니다. */
    const z0 = d.bust.zone; if (z0) R.splice(0, 2, z0.rx, z0.ry); const [bx, bc, by] = z0 ? [z0.x, z0.c, z0.y] : [r.x, r.w * 0.3, cy];
    swell('chest', [[[bx + bc, by, back], R], [[bx - bc, by, back], R]], z0 ? 0.8 : 1.05, z0 ? 1.45 : 1.9, (i, m) => skin(i) * under(i) * (1 - ease(P.front[i * 3 + 1], span[0] - 0.01 * S, span[0] + 0.05 * S)) * ease(P[m][i * 3 + 2], back - 0.1 * S, back - 0.01 * S));
    /* 옷은 두 가슴 사이를 건너질러 당겨지므로, 가운데 골이 그림보다 깊어지지 않게 조금 더 내밉니다. */
    for (const m of ['front', 'back']) for (let i = 0; i < n; i++) out[m].chest[i * 3 + 2] *= 1 + 0.3 * Math.exp(-(((P.front[i * 3] - r.x) / (r.w * 0.22)) ** 2));
    /* 그림에 가슴이 안 보이는 캐릭터는 자리만 어림잡은 것이라, 막대 끝에서 알맞게 나오도록 크기를 따로 맞춥니다. */
    let gain = CHEST; if (d.bust.flat) { let far1 = 0; for (let i = 0; i < n; i++) far1 = Math.max(far1, out.front.chest[i * 3 + 2]); gain = far1 ? (0.055 * S) / far1 : 0; }
    for (const m of ['front', 'back']) for (let i = 0; i < n * 3; i++) out[m].chest[i] *= gain;
  }
  /* 옆선 둘레에서는 이웃한 점끼리 움직임을 고르게 나눠, 테두리가 물결치지 않게 합니다. 앞뒤 판이 붙은 점은 둘을 같게 둡니다. */
  if (d.bust) {
    const r = across(d.bust.y), sum = new Float32Array(n * 3), cnt = new Float32Array(n), side = i => ease(Math.abs(P.front[i * 3] - r.x) / r.w, 0.55, 0.8) * (d.armOf[i] > 0.5 ? 0 : 1) * ease(P.front[i * 3 + 1], d.bust.span[1] - 0.08 * S, d.bust.span[1]);
    const rim = []; for (let i = 0; i < n; i++) if (Math.abs(P.front[i * 3 + 2] - P.back[i * 3 + 2]) < 1e-4) rim.push(i); const w = Array.from({ length: n }, (_, i) => side(i));
    for (let t = 0; t < SMOOTH; t++) { for (const m of ['front', 'back']) { const o = out[m].chest; sum.fill(0); cnt.fill(0); for (let e = 0; e < d.idx.length; e += 3) for (let c = 0; c < 3; c++) { const a = d.idx[e + c], b = d.idx[e + ((c + 1) % 3)]; if (d.armOf[a] > 0.5 || d.armOf[b] > 0.5) continue; for (let q = 0; q < 3; q++) { sum[a * 3 + q] += o[b * 3 + q]; sum[b * 3 + q] += o[a * 3 + q]; } cnt[a]++; cnt[b]++; } for (let i = 0; i < n; i++) if (w[i] && cnt[i]) for (let q = 0; q < 3; q++) o[i * 3 + q] += (sum[i * 3 + q] / cnt[i] - o[i * 3 + q]) * 0.6 * w[i]; }
      for (const i of rim) for (let q = 0; q < 3; q++) out.front.chest[i * 3 + q] = out.back.chest[i * 3 + q] = (out.front.chest[i * 3 + q] + out.back.chest[i * 3 + q]) / 2; }
  }
  out.front.less = less; out.back.less = new Float32Array(n * 3); for (const m of ['front', 'back']) for (let i = 0; i < n * 3; i++) out[m].less[i] = out[m].less[i] * 0.72 + out[m].chest[i] * (i % 3 === 1 ? 0.3 : 0.75);
  /* 이미 크게 그려진 가슴은 막대 끝에서도 조금만 더 커집니다. */
  const most = { chest: d.bust && !d.bust.flat ? clip((0.17 * S / d.bust.out - 1) / CHEST, 0.45, 1) : 1 }; out.front.most = out.back.most = most;

  /* 엉덩이: 뒤로 가장 나온 높이를 찾아 좌우 두 덩어리를 부풀립니다. 배 쪽은 그대로 둡니다. */
  let mid = hy - len * 0.1, deep = 9; for (let y = hy + len * 0.12; y > hy - len * 0.42; y -= H) { const r = row(y); if (r && r.k < deep - 0.0015) { deep = r.k; mid = y; } }
  const seat = across(mid), thick = Math.max(0.1 * S, seat.f - seat.k), hz = seat.k + thick * 0.42, hr = [seat.w * 0.56, len * 0.34, thick * 0.46];
  const rear = (i, m) => { const z = P[m][i * 3 + 2]; return 1 - ease(z, hz, hz + thick * 0.45); };
  swell('seat', [[[seat.x + seat.w * 0.42, mid, hz], hr], [[seat.x - seat.w * 0.42, mid, hz], hr]], 0.8, 1.7, (i, m) => skin(i) * (1 - low[i]) * rear(i, m));
  for (let i = 0; i < n; i++) { const x = (P.back[i * 3] - seat.x) / hr[0], y = (P.back[i * 3 + 1] - mid) / hr[1]; out.sway[i * 4 + 1] = (1 - ease(Math.hypot(Math.max(0, Math.abs(x) - 0.75), y), 0.4, 1.5)) * skin(i) * (1 - low[i]) * ease(P.front[i * 3 + 2] - P.back[i * 3 + 2], 0, 0.07 * S); }

  /* 허벅지: 엉덩이 옆에서 무릎 위까지 다리 전체를 다리 가운데 선에서 둥글게. 두 다리가 맞닿는 안쪽은 서로 넘지 않게 덜 */
  for (const [b, c, g] of [[L, 2, 1], [R, 3, -1]]) {
    const leg = g > 0 ? lw : rw, dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], l2 = dx * dx + dy * dy; let zs = 0, zc = 0; for (let i = 0; i < n; i++) if (leg[i] > 0.6) { zs += P.front[i * 3 + 2] + P.back[i * 3 + 2]; zc += 2; } const az = zc ? zs / zc : b.a[2];
    for (const m of ['front', 'back']) for (let i = 0; i < n; i++) {
      const x = P[m][i * 3], y = P[m][i * 3 + 1], t = ((x - b.a[0]) * dx + (y - b.a[1]) * dy) / l2; if (t < -0.55 || t > 1.05) continue;
      const far = (x - cx) * g, own = Math.max(leg[i], ease(far, 0, 0.05 * S) * (1 - ease(t, 0.1, 0.4))), prof = ease(t, -0.5, 0.22) * (1 - ease(t, 0.42, 1.04)), v = own * prof * skin(i) * (1 - low[i] * ease(t, 0.8, 1)); if (v < 0.004) continue;
      const o = x - b.a[0] - dx * Math.max(0, t), k = THIGH * v, inn = o * g < 0 ? 0.35 * clip(far / (0.05 * S), 0, 1) : 1; out[m].thigh[i * 3] += o * k * inn; out[m].thigh[i * 3 + 2] += (P[m][i * 3 + 2] - az) * k;
      if (m === 'front') out.sway[i * 4 + c] = v;
    }
  }
  for (const m of ['front', 'back']) for (let i = 0; i < n * 3; i++) out[m].seat[i] *= SEAT * (i % 3 ? 1 : 0.7);
  out.at = { seat: [seat.x, mid, seat.k], left: L.a.map((v, i) => v + (L.b[i] - v) * 0.35), right: R.a.map((v, i) => v + (R.b[i] - v) * 0.35) }; out.big = S; return out;
}
/* 막대 값을 넣은 점의 자리 */
export function shaped(base, push, f) { const o = base.slice(); for (const [k] of PARTS) { const d = f[k] - 1, v = k === 'chest' && d < 0 ? push.less : push[k], e = d > 0 ? d * (push.most[k] ?? 1) : d; if (e) for (let i = 0; i < o.length; i++) o[i] += v[i] * e; } return o; }
