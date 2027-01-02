/* 사전 영상에서 읽어 둔 점(저장소에 넣지 않음, 환경 변수 S30 폴더의 <번호>.json)에서 고개, 몸, 표정을 가져옵니다. 없으면 가만히 둡니다. */
import fs from 'node:fs';
import path from 'node:path';
import { clamp, ss } from './body.mjs';
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1] || 0; };
const smooth = (A, g) => A.map((_, i) => { const n = A[0].length, o = new Array(n).fill(0); let w = 0; const r = Math.ceil(g * 3); for (let e = -r; e <= r; e++) { const k = Math.exp(-e * e / 2 / g / g), a = A[clamp(i + e, 0, A.length - 1)]; for (let c = 0; c < n; c++) o[c] += a[c] * k; w += k; } return o.map(x => x / w); });
export function video(id) {
  const f = path.join(process.env.S30 || '/home/user/w/s30', id + '.json'); if (!fs.existsSync(f)) return null; const raw = JSON.parse(fs.readFileSync(f, 'utf8')), F = raw.frames, g = raw.fps / 30, fill = (k, z) => { let l = F.map(k).find(Boolean) || z; return F.map(x => (l = k(x) || l)); }, D = 180 / Math.PI;
  const ang = fill(f => { if (!f.m) return null; const R = f.m, z = [R[0][2], R[1][2], R[2][2]], u = [R[0][1], R[1][1], R[2][1]]; return [-Math.atan2(z[1], z[2]) * D, Math.atan2(z[0], z[2]) * D, -Math.atan2(u[0], u[1]) * D]; }, [0, 0, 0]), q0 = Math.round(8 * g), a0 = [0, 1, 2].map(c => med(ang.slice(0, q0).map(x => x[c]))), H = smooth(ang, 2 * g).map(a => a.map((x, c) => clamp(x - a0[c], -30, 30)));
  const sh = fill(f => (f.w && f.p ? [Math.atan2(f.w[11][2] - f.w[12][2], Math.abs(f.w[11][0] - f.w[12][0])) * D, Math.atan2(f.p[12][1] - f.p[11][1], (Math.abs(f.p[11][0] - f.p[12][0])) * raw.aspect) * D] : null), [0, 0]), s0 = [0, 1].map(c => med(sh.slice(0, q0).map(x => x[c]))), B = smooth(sh, 4 * g).map(a => a.map((x, c) => clamp(x - s0[c], -22, 22)));
  const bs = raw.bs || [], bb = bs.length ? smooth(fill(f => f.b, bs.map(() => 0)), 1.2 * g) : null, b0 = bb && bs.map((_, c) => med(bb.slice(0, q0).map(x => x[c]))), df = (v, k) => { const c = bs.indexOf(k); return bb && c >= 0 ? Math.max(0, bb[clamp(Math.round(v), 0, F.length - 1)][c] - b0[c]) : 0; };
  const pick = A => v => { const i = clamp(Math.floor(v), 0, A.length - 1), j = Math.min(A.length - 1, i + 1), k = clamp(v - i, 0, 1); return A[i].map((x, c) => x + (A[j][c] - x) * k); };
  return { raw, fps: raw.fps, n: F.length, head: pick(H), body: pick(B),
    /* 얼굴 표정: 영상 읽기 값을 아바타의 표정 이름으로 */
    face(vf, N, on, S) { return Array.from({ length: N }, (_, i) => { const v = vf(i), w = on(i), x = { AU_12_LipCornerPuller: 0.25, AU_06_CheekRaiser: 0.1 }; if (!bb) return x; const p = (k, y, mx = 1.2) => { y = Math.min(mx, y * w); if (y > 0.03) x[k] = (x[k] || 0) + Math.round(y * 100) / 100; }, m2 = (a, b) => (df(v, a) + df(v, b)) / 2, puck = Math.max(df(v, 'mouthPucker'), df(v, 'mouthFunnel') * 1.2), smile = m2('mouthSmileLeft', 'mouthSmileRight'), jaw = df(v, 'jawOpen');
      p('AA_VI_10_aa', jaw * 1.1 * (1 - Math.min(0.7, puck)), 0.8); p('AU_18_LipPuckerer', puck * 0.9, 1); p('AU_12_LipCornerPuller', smile * 1.1, 1.1); p('AU_06_CheekRaiser', smile * 0.5, 0.6); p('AU_01_InnerBrowRaiser', Math.max(df(v, 'browInnerUp'), m2('browOuterUpLeft', 'browOuterUpRight')) * 1.4, 1.5); p('AU_04_BrowLowerer', m2('browDownLeft', 'browDownRight') * 1.5, 1); if (smile < 0.05) x.AU_12_LipCornerPuller = Math.max(0, 0.25 - 0.25 * Math.min(1, (puck + jaw) * 2));
      for (const [a, e, m] of S.표정 || []) { const k = ss(a - 6, a, v) * ss(e + 6, e, v); for (const n in m) x[n] = (x[n] || 0) * (1 - k) + m[n] * k; } return x; }); } };
}
