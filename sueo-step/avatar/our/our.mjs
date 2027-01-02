/* 이 앱의 두 아바타(여자, 남자). 직접 준비한 그림을 보고 모양을 새로 만든 것으로, 남의 인물 파일은 쓰지 않았습니다.
   머리(head), 몸과 옷과 손(body), 표정 그림(face)을 따로 나눠 두어, 나중에 머리나 옷을 바꿔 끼울 수 있습니다.
   뼈대와 크기가 둘 다 같아 동작 파일(motions/mina) 한 벌을 함께 씁니다. 만드는 도구는 저장소에 없습니다.
   얼굴은 눈·눈썹·입을 비운 살 바탕 위에, 표정 그림(여섯 칸)에서 지금 표정의 눈과 입을 얹고 눈썹은 그려 넣습니다.
   머리 모양에는 30도에서 그림처럼 보이게 하는 TURN_L, TURN_R 이 들어 있어, 보는 각도에 따라 섞습니다. */
import * as THREE from '../../vendor/three/three.module.min.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LOOK = {
  woman: { brow: [37, -30, 17, 3.6, 2.2], browC: [0.060, 0.026, 0.018], eye: [36, -1.5, 27, 21.5], lip: 48 },
  man: { brow: [31, -29.5, 17, 4.5, 2.2], browC: [0.032, 0.019, 0.014], eye: [35.5, -1.5, 27, 21], lip: 46.5 }
};
const FACE = `
uniform sampler2D parts; uniform vec4 partAt; uniform vec4 uEye; uniform vec4 uMouth; uniform vec4 uMouth2; uniform vec4 uBrow; uniform vec4 eyeAt; uniform vec4 browAt; uniform vec2 browK; uniform vec3 browC; uniform float lipY; varying vec3 vRest;
vec3 cell(float i, vec2 q) { vec2 f = clamp((q - partAt.xy) / partAt.zw, 0.004, 0.996); return texture2D(parts, vec2((mod(i, 3.0) + f.x) / 3.0, 1.0 - (floor(i / 3.0) + f.y) / 2.0)).rgb; }
varying vec3 vN0; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz;
/* 코 높이: 모양(머리 파일의 코)과 같은 식. 볼과 턱은 그늘만 조금 둥글게 */
float front = 1.0;
float noseH(vec2 p) { if (front < 0.5) return 0.0; float a = abs(p.x), v = p.y, d = v - 25.5, r = length(vec2(p.x / 9.6, d / (d < 0.0 ? 11.5 : 8.4))), up = smoothstep(-16.0, 25.0, v) * (1.0 - smoothstep(27.0, 40.0, v)), w = 6.5 + 2.0 * smoothstep(0.0, 24.0, v);
  return 6.0 * exp(-pow(r + 1e-4, 2.5)) + 4.4 * up * exp(-p.x * p.x / (w * w)) + 2.6 * smoothstep(-8.0, 22.0, v) * (1.0 - smoothstep(26.0, 46.0, v)) * exp(-p.x * p.x / 289.0) + 3.2 * exp(-pow((a - 7.8) / 3.6, 2.0) - pow((v - 28.6) / 4.2, 2.0)); }
float roundH(vec2 p) { if (front < 0.5) return 0.0; float a = abs(p.x) - 37.0; return 5.0 * exp(-a * a / 340.0 - pow((p.y - 32.0) / 17.0, 2.0)) + 2.6 * exp(-p.x * p.x / 150.0 - pow((p.y - 66.0) / 9.0, 2.0)); }
float blob(vec2 d, vec2 r, float s) { return 1.0 - smoothstep(s, 1.0, length(d / r)); }
`;
const PAINT = `#include <map_fragment>
{
  vec2 q = vec2(vRest.x / ${'0.00113'}, (1.4086 - vRest.y) / ${'0.00113'}); vec3 c = diffuseColor.rgb;
  front = step(0.0, vRest.z); { const vec3 LT = vec3(-0.40, 0.58, 0.71); vec2 e = vec2(0.35, 0.0); vec3 n0 = normalize(vN0);
    /* 코와 볼의 기울기는 그 둘레에서만 셈합니다. */
    vec2 gn = vec2(0.0), gr = vec2(0.0); if (front > 0.5 && abs(q.x) < 42.0 && q.y > -18.0 && q.y < 48.0) gn = vec2(noseH(q + e.xy) - noseH(q - e.xy), noseH(q + e.yx) - noseH(q - e.yx)) / 0.7;
    if (front > 0.5 && q.y > -14.0) gr = vec2(roundH(q + e.xy) - roundH(q - e.xy), roundH(q + e.yx) - roundH(q - e.yx)) / 0.7;
    vec3 b0 = normalize(vAx * n0.x + vAy * n0.y + vAz * n0.z), b1 = normalize(vAx * (n0.x - gn.x * 0.9) + vAy * (n0.y + gn.y * 1.0) + vAz * n0.z), b2 = normalize(vAx * (n0.x - gr.x) + vAy * (n0.y + gr.y) + vAz * n0.z);
    float s0 = dot(b0, LT), dn = dot(b1, LT) - s0, dr = dot(b2, LT) - s0;
    c *= mix(vec3(1.0), vec3(0.80, 0.52, 0.46), 0.88 * (1.0 - exp(-max(0.0, -dn) * 1.75))); c = mix(c, vec3(1.0, 0.86, 0.76), clamp(dn * 0.95, 0.0, 0.5));
    c *= mix(vec3(1.0), vec3(0.86, 0.64, 0.58), clamp(-dr * 1.1, 0.0, 0.6)); c = mix(c, vec3(1.0, 0.84, 0.74), clamp(dr * 0.8, 0.0, 0.35));
    float nz = max(0.0, b0.z); c *= mix(vec3(0.89, 0.71, 0.66), vec3(1.0), smoothstep(0.05, 0.75, nz) * 0.75 + 0.25 * smoothstep(-0.2, 0.55, s0));
    if (front > 0.5) { float a = abs(q.x); float nos = exp(-pow((a - 5.4) / 2.1, 2.0) - pow((q.y - 31.4 + 0.12 * (a - 5.4) * (a - 5.4)) / 1.0, 2.0)), und = exp(-pow(q.x / 8.5, 2.0) - pow((q.y - 35.0) / 2.2, 2.0)), ala = exp(-pow((a - 11.4) / 1.5, 2.0) - pow((q.y - 29.0) / 3.6, 2.0));
    c *= mix(vec3(1.0), vec3(0.50, 0.20, 0.17), 0.70 * nos); c *= mix(vec3(1.0), vec3(0.78, 0.50, 0.45), 0.42 * und); c *= mix(vec3(1.0), vec3(0.80, 0.54, 0.48), 0.30 * ala);
    vec2 hp = (q - vec2(-1.8, 22.0)) / vec2(3.2, 3.0); c = mix(c, vec3(1.0, 0.93, 0.87), 0.42 * exp(-dot(hp, hp))); } }
  if (vRest.z > 0.0) {
  vec3 skinC = c; float sd = q.x < 0.0 ? -1.0 : 1.0;
  /* 눈: uEye = 왼눈 감기, 오른눈 감기, 크게 뜨기. 감은 눈 그림의 눈꺼풀을 감는 만큼 위에서 내립니다. */
  float shut = sd > 0.0 ? uEye.x : uEye.y; vec2 ec = vec2(sd * eyeAt.x, eyeAt.y), ed = q - ec; float em = 1.0 - smoothstep(0.84, 1.0, pow(pow(abs(ed.x / eyeAt.z), 3.0) + pow(abs(ed.y / eyeAt.w), 3.0), 0.3333));
  if (em > 0.0) { vec2 eq = ec + ed / vec2(1.0 + 0.03 * uEye.z, 1.0 + 0.09 * uEye.z); vec3 open = cell(0.0, eq); float up = (1.0 - shut) * 23.0, dx = ed.x / 25.0, edge = 8.0 - 5.5 * dx * dx - up; vec3 lid = cell(1.0, vec2(q.x, q.y + up)); c = mix(c, mix(open, lid, (1.0 - smoothstep(edge - 1.2, edge + 1.2, q.y)) * smoothstep(0.02, 0.12, shut) * (1.0 - smoothstep(0.84, 0.98, shut)) + smoothstep(0.84, 0.98, shut)), em); }
  float ck = uMouth2.y; if (ck > 0.01 && em > 0.0) { vec2 ev = (ed - vec2(sd * 1.5, 1.0)) / vec2(17.0, 17.5); float ex = ev.x, ly = 18.5 - ck * 7.5 + 2.5 * ex * ex, k2 = smoothstep(-0.7, 0.7, ed.y - ly) * smoothstep(0.0, 0.25, ck); c = mix(c, skinC, k2 * em); c = mix(c, vec3(0.45, 0.17, 0.12), (1.0 - smoothstep(0.3, 1.1, abs(ed.y - ly))) * em * 0.5 * smoothstep(0.1, 0.5, ck) * (1.0 - smoothstep(0.82, 0.98, length(ev)))); }
  if (abs(q.x) < 40.0 && abs(q.y - lipY) < 30.0) {
  /* 입: uMouth = 벌림, 오므림, 휨(웃음 +, 처짐 -), 이 / uMouth2 = 다문 입의 세기 */
  vec2 m = q - vec2(0.0, lipY); float wide = (1.0 - 0.50 * uMouth.y) * (1.0 + 0.16 * max(0.0, uMouth.z)), op = uMouth.x, te = uMouth.w;
  vec2 mc = vec2(m.x / wide, m.y / (1.0 + 0.35 * uMouth.y) - (pow(min(abs(m.x), 24.0) / 17.0, 2.0) - 0.45) * uMouth.z * -3.6);
  float cm = blob(mc - vec2(0.0, 0.5), vec2(26.0, 9.5), 0.72); vec3 shutLip = cell(0.0, vec2(mc.x, mc.y + lipY));
  float ow = (0.80 + 0.28 * op) * (1.0 - 0.30 * uMouth.y) * (1.0 + 0.16 * max(0.0, uMouth.z)), oh = mix(0.30, 1.0, op); float lf = uMouth2.x; ow *= 1.0 + 0.42 * lf; oh *= 1.0 - 0.10 * lf; vec2 mo = vec2(m.x / ow, (m.y + 6.5 + lf * 5.5 * (pow(min(abs(m.x), 32.0) / 22.0, 2.0) - 0.25)) / oh - 6.5); float om = blob(mo - vec2(0.0, 2.5), vec2(21.0, 16.5), 0.74); vec3 openLip = cell(3.0, mo + vec2(0.0, lipY));
  vec2 mt = m / vec2(1.0, mix(0.55, 1.0, te)); float tm = blob(mt - vec2(0.0, 1.5), vec2(30.0, 14.5), 0.78); vec3 teeth = cell(2.0, mt + vec2(0.0, lipY));
  /* 활짝 웃는 입: 주신 GPT 그림의 웃는 얼굴 모양(윗니, 혀, 둥근 아래) */
  float lg = max(lf, op * smoothstep(0.1, 0.3, lf)), g = mix(0.18, 1.0, smoothstep(0.10, 0.78, lg)), lw = mix(17.5, 23.0, smoothstep(0.1, 0.8, lg)), lx = m.x / lw, ax = min(abs(lx), 1.0), top = -1.5 - 7.5 * g - (1.2 + 1.6 * g) * ax * ax, bot = -1.5 - 7.5 * g - (1.2 + 1.6 * g) + (2.0 + 19.5 * g) * pow(max(0.0, 1.0 - pow(ax, 2.3)), 0.62);
  float ind = min(m.y - top, bot - m.y) - 40.0 * max(0.0, abs(lx) - 1.0), fw = fwidth(m.y) * 0.7 + 0.25, isL = smoothstep(0.10, 0.20, lf) * (1.0 - smoothstep(0.25, 0.5, te));
  vec3 inC = mix(vec3(0.150, 0.022, 0.018), vec3(0.060, 0.008, 0.007), smoothstep(0.0, 7.0, m.y - top) * (1.0 - smoothstep(7.0, 13.0, m.y - top)));
  float tg = 1.0 - smoothstep(0.90, 1.04, length(vec2(m.x / 16.0, (m.y - (bot + 1.0)) / (10.5 * g)))); inC = mix(inC, mix(vec3(0.72, 0.17, 0.145), vec3(0.60, 0.115, 0.10), smoothstep(0.3, 1.0, length(vec2(m.x / 16.0, (m.y - bot) / (10.5 * g))))), tg);
  float tb = (1.4 + 4.0 * g) * (1.0 - 0.75 * ax * ax * ax), th2 = (1.0 - smoothstep(-fw, fw, m.y - top - tb)) * (1.0 - smoothstep(0.80, 0.88, ax)); inC = mix(inC, vec3(0.93, 0.87, 0.82) * mix(0.80, 1.0, smoothstep(0.0, 2.0, m.y - top)), th2);
  float lip = smoothstep(-2.6, -0.3, ind), low2 = smoothstep(0.0, 1.0, (m.y - bot + 1.5) / 2.0) * (1.0 - smoothstep(1.5, 5.5, m.y - bot)) * (1.0 - ax * ax);
  float isO = (1.0 - isL) * smoothstep(0.10, 0.22, op) * (1.0 - smoothstep(0.25, 0.5, te)), isT = smoothstep(0.25, 0.5, te);
  c = mix(c, shutLip, cm * (1.0 - isO) * (1.0 - isT) * (1.0 - isL)); c = mix(c, c * vec3(0.90, 0.62, 0.60), low2 * 0.55 * isL); c = mix(c, vec3(0.50, 0.135, 0.10), lip * 0.75 * isL); c = mix(c, inC, smoothstep(-fw, fw, ind) * isL); c = mix(c, openLip, om * isO); c = mix(c, teeth, tm * isT);
  }
  /* 눈썹: uBrow = 올림, 안쪽 기울기(+ 화남), 굵기 */
  if (q.y > -48.0 && q.y < -12.0) { vec2 b = vec2((q.x * sd - browAt.x), q.y - browAt.y + uBrow.x); float a = -uBrow.y; b = vec2(b.x * cos(a) + b.y * sin(a), b.y * cos(a) - b.x * sin(a)); float t = b.x / browAt.z, arc = -browK.y * (1.0 - t * t), th = browAt.w * mix(1.0, 0.45, smoothstep(0.0, 1.0, t)) * sqrt(max(0.0, 1.0 - pow(abs(t), 4.0)));
  float bw = fwidth(b.y) * 0.8 + 0.35, bm = (1.0 - smoothstep(-bw, bw, abs(b.y - arc) - th)) * step(abs(t), 1.0); c = mix(c, browC * (1.0 + 0.35 * clamp((b.y - arc) / browAt.w, -1.0, 1.0)), bm * 0.97); }
  }
  diffuseColor.rgb = c;
}`;
/* 손은 뼈 무게를 그냥 섞으면 굽힌 관절이 납작하게 꺼지므로, 돌림과 자리를 한 짝으로 묶어 섞습니다(두 짝 쿼터니언). 손마디가 둥글게 남습니다. */
const JOINT = `#include <skinbase_vertex>
mat4 hM[4]; hM[0] = bindMatrixInverse * boneMatX * bindMatrix; hM[1] = bindMatrixInverse * boneMatY * bindMatrix; hM[2] = bindMatrixInverse * boneMatZ * bindMatrix; hM[3] = bindMatrixInverse * boneMatW * bindMatrix;
vec4 hR = vec4(0.0), hD = vec4(0.0), hF = vec4(0.0);
for (int i = 0; i < 4; i++) { float w = skinWeight[i]; if (w <= 0.0) continue; mat4 m = hM[i]; vec4 q; float t = m[0][0] + m[1][1] + m[2][2];
  if (t > 0.0) q = vec4(m[1][2] - m[2][1], m[2][0] - m[0][2], m[0][1] - m[1][0], 1.0 + t); else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) q = vec4(1.0 + m[0][0] - m[1][1] - m[2][2], m[1][0] + m[0][1], m[2][0] + m[0][2], m[1][2] - m[2][1]); else if (m[1][1] > m[2][2]) q = vec4(m[1][0] + m[0][1], 1.0 + m[1][1] - m[0][0] - m[2][2], m[2][1] + m[1][2], m[2][0] - m[0][2]); else q = vec4(m[2][0] + m[0][2], m[2][1] + m[1][2], 1.0 + m[2][2] - m[0][0] - m[1][1], m[0][1] - m[1][0]);
  q = normalize(q); if (hF == vec4(0.0)) hF = q; if (dot(q, hF) < 0.0) q = -q; vec3 p = m[3].xyz; hR += w * q; hD += w * 0.5 * vec4(p * q.w + cross(p, q.xyz), -dot(p, q.xyz)); }
float hN = length(hR); hR /= hN; hD /= hN;`;
const TURN = v => `${v} += 2.0 * cross(hR.xyz, cross(hR.xyz, ${v}) + hR.w * ${v});`;
const handed = s => { s.vertexShader = s.vertexShader.replace('#include <skinbase_vertex>', JOINT).replace('#include <skinnormal_vertex>', TURN('objectNormal')).replace('#include <skinning_vertex>', TURN('transformed') + '\ntransformed += 2.0 * (hR.w * hD.xyz - hD.w * hR.xyz + cross(hR.xyz, hD.xyz));'); };
function dress(scene, who, parts) {
  const K = LOOK[who], U = { parts: { value: parts }, partAt: { value: new THREE.Vector4(-64, -44, 128, 120) }, uEye: { value: new THREE.Vector4() }, uMouth: { value: new THREE.Vector4() }, uMouth2: { value: new THREE.Vector4() }, uBrow: { value: new THREE.Vector4() }, eyeAt: { value: new THREE.Vector4(...K.eye) }, browAt: { value: new THREE.Vector4(...K.brow.slice(0, 4)) }, browK: { value: new THREE.Vector2(0, K.brow[4]) }, browC: { value: new THREE.Color(...K.browC) }, lipY: { value: K.lip } };
  parts.colorSpace = THREE.SRGBColorSpace; parts.anisotropy = 8;
  const turn = [], lines = [], soft = [];
  /* 몸과 손: 부드러운 그늘. 살은 붉은 그늘, 옷은 조금 어두운 그늘 */
  const shade = (r, g, b) => { const n = 64, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const t = ramp(0.30, 0.78, i / (n - 1)); a.set([r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t, 255], i * 4); } const x = new THREE.DataTexture(a, n, 1); x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; return x; };
  const SKIN = shade(214, 158, 146), CLOTH = shade(150, 150, 160);
  scene.traverse(o => {
    if (!o.isMesh || o.userData.line) return; const m = o.material, n = m.name; let t;
    if (/^(Head|Neck|Ear|Hair|Tail)/.test(n)) {
      t = new THREE.MeshBasicMaterial({ map: m.map, side: m.side }); if (/^Hair/.test(n)) { t.map.wrapT = THREE.ClampToEdgeWrapping; t.map.needsUpdate = true; t.alphaTest = 0.5; t.alphaToCoverage = true; t.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= mix(0.86, 0.34, smoothstep(0.29, 0.36, abs(vMapUv.x - 0.5)));'); }; t.customProgramCacheKey = () => 'our-hair'; }
      if (/^Head/.test(n)) { t.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; varying vec3 vN0; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz;').replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>\nvN0 = normal; vAx = normalMatrix * (skinMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz; vAy = normalMatrix * (skinMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; vAz = normalMatrix * (skinMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FACE).replace('#include <map_fragment>', PAINT); }; t.customProgramCacheKey = () => 'our-face'; }
    } else {
      const skin = /SKIN/.test(n), palm = /^Hand/.test(n); t = new THREE.MeshToonMaterial({ map: m.map, color: m.color, side: m.side, gradientMap: skin ? SKIN : CLOTH });
      t.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <gradientmap_pars_fragment>', 'uniform sampler2D gradientMap;\nvec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) { return texture2D(gradientMap, vec2(dot(normal, lightDirection) * 0.5 + 0.5, 0.5)).rgb; }'); if (palm) handed(s); }; t.customProgramCacheKey = () => 'our-body' + palm; if (skin || /^Top/.test(n)) lines.push([o, skin]);
    }
    if (/^Hair/.test(n)) soft.push(o);
    t.name = n; if (t.map) t.map.anisotropy = 8; o.material = t; o.frustumCulled = false; if (o.morphTargetDictionary && o.morphTargetDictionary.TURN_L !== undefined) turn.push(o);
  });
  /* 손가락이 겹쳐도 구별되게 가는 테두리 */
  /* 굽힌 관절의 안쪽(hN 이 작은 손바닥 쪽)은 살이 겹치는 곳이라 테두리를 그리지 않음 */
  for (const [o, skin] of lines) {
    const lm = new THREE.MeshBasicMaterial({ color: skin ? 0x96584a : 0x000000, side: THREE.BackSide }); if (!skin) lm.color.copy(o.userData.dark || new THREE.Color(0.02, 0.03, 0.035)); lm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${skin ? '0.0009 * (1.0 - smoothstep(0.008, 0.03, 1.0 - hN) * smoothstep(0.15, -0.35, normal.y))' : '0.00055'};`); if (skin) handed(s); }; lm.customProgramCacheKey = () => 'our-line' + skin;
    const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, lm) : new THREE.Mesh(o.geometry, lm); c.userData.line = true; c.frustumCulled = false; if (o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix); o.parent.add(c);
  }
  /* 머리카락 끝: 진한 곳을 먼저 그리고, 옅은 가장자리를 그 위에 비치게 한 번 더 그립니다. */
  for (const o of soft) {
    /* 옅은 가장자리는 앞머리와 귀 앞머리에만 있어, 그 둘레의 면만 다시 그립니다. */
    const g = new THREE.BufferGeometry(), ix = o.geometry.index, at = o.geometry.attributes, keepIx = []; Object.assign(g, { morphTargetsRelative: true }); g.morphAttributes = o.geometry.morphAttributes; for (const k in at) g.setAttribute(k, at[k]);
    for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); if (Math.abs(at.uv.getX(a) - 0.5) < 0.34 && at.uv.getY(a) > 0.2) keepIx.push(a, ix.getX(i + 1), ix.getX(i + 2)); } g.setIndex(keepIx);
    const t = o.material.clone(); t.onBeforeCompile = o.material.onBeforeCompile; t.customProgramCacheKey = o.material.customProgramCacheKey; t.alphaTest = 0.02; t.alphaToCoverage = false; t.transparent = true; t.depthWrite = false; t.side = THREE.FrontSide;
    const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(g, t) : new THREE.Mesh(g, t); c.userData.line = true; c.frustumCulled = false; c.renderOrder = 2; c.morphTargetInfluences = o.morphTargetInfluences; c.morphTargetDictionary = o.morphTargetDictionary; if (o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix); o.parent.add(c);
  }
  return {
    U,
    /* 동작 파일의 표정 값으로 눈, 눈썹, 입을 정합니다. */
    set(v, blink = 0) {
      const n = k => v[k] || 0;
      const laugh = n('HB_07_MouthSmile'), smile = Math.max(laugh, (n('AU_12_LipCornerPuller') - 0.25) * 0.9), down = Math.max(n('AU_15_LipCornerDepressor'), n('AU_17_ChinRaiser') * 0.55, n('SX_MouthAngry') * 0.55);
      /* 웃으면서 눈을 조금 좁힐 때는 윗눈꺼풀을 내리지 않고 아래 눈꺼풀을 올립니다. */
      const glad = clamp(smile * 1.6, 0, 1), nar = Math.max(n('AK_09_EyeBlinkLeft'), n('AK_10_EyeBlinkRight')), ease = x => x * (1 - 0.95 * glad * (1 - ramp(0.45, 0.75, x)));
      const lid = x => clamp(Math.max(blink, (ease(x) - 0.17) / 0.81) * 1.05, 0, 1), mad = Math.max(n('SX_BrowAngry'), n('SX_EyeAngry') * 0.8), up = n('AU_01_InnerBrowRaiser'), low = n('AU_04_BrowLowerer');
      U.uEye.value.set(lid(n('AK_09_EyeBlinkLeft')), lid(n('AK_10_EyeBlinkRight')), clamp(n('SX_EyeWide') + up * 0.35 - low * 0.4, -1, 1.2), 0);
      U.uMouth.value.set(clamp(n('AA_VI_10_aa') + 0.9 * n('AA_VI_13_O'), 0, 1.1), clamp(n('AU_18_LipPuckerer') + 0.6 * n('AA_VI_13_O'), 0, 1), clamp(smile - 1.25 * down, -1.8, 1.2) - 0.9 * clamp(n('AU_18_LipPuckerer'), 0, 1) * (1 - laugh), n('TEETH'));
      U.uMouth2.value.x = clamp(laugh, 0, 1); U.uMouth2.value.y = clamp(n('AU_06_CheekRaiser') * 0.8 + nar * 0.9, 0, 1.0) * glad; U.uBrow.value.set(up * 4.5 - low * 3 - mad * 2, clamp(mad * mad * 0.10 + low * 0.05 - up * 0.24 * (1 - Math.min(1, mad)), -0.35, 0.46), 0, 0);
    },
    /* 얼굴을 기준으로 본 카메라의 각도(라디안, 왼쪽 +). 90도를 넘으면 원래 모양으로 돌아갑니다. */
    look(yaw) { const d = yaw * 180 / Math.PI, k = a => ramp(0, 30, a) * (1 - ramp(55, 95, a)); for (const o of turn) { const D = o.morphTargetDictionary, I = o.morphTargetInfluences; I[D.TURN_L] = k(d); I[D.TURN_R] = k(-d); } }
  };
}

const DIR = new URL('./', import.meta.url).href;
const get = async u => { const r = await fetch(DIR + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };
const unzip = async u => new Response((await get(u)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
let rig = null;
/* 인물 하나를 불러옵니다. loader 는 view.js 의 GLTFLoader 입니다. */
export async function ourPerson(id, loader) {
  if (!LOOK[id]) id = 'woman';
  if (!rig) rig = get('rig.json').then(r => r.json()).catch(e => { rig = null; throw e; });
  const [R, head, body, parts] = await Promise.all([rig, ...[`head-${id}.bin`, `body-${id}.bin`].map(async u => loader.parseAsync(await unzip(u), '')), new THREE.TextureLoader().loadAsync(DIR + `face-${id}.webp`)]);
  /* 몸은 머리 파일의 뼈에 옮겨 붙입니다. */
  const bone = {}, more = []; head.scene.traverse(o => { bone[o.name] = o; }); body.scene.traverse(o => { if (o.isSkinnedMesh) more.push(o); });
  for (const o of more) { o.removeFromParent(); head.scene.add(o); o.bind(new THREE.Skeleton(o.skeleton.bones.map(b => bone[b.name]), o.skeleton.boneInverses), o.bindMatrix); }
  const face = dress(head.scene, id, parts), root = new THREE.Group(), node = {}; root.scale.setScalar(R.scale); root.add(head.scene);
  head.scene.traverse(o => { if (!o.userData.line) node[o.name] = o; });
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), c = new THREE.Vector3();
  return {
    id, motion: 'mina', fps: R.fps, top: R.top, root, node, morph: [], bones: R.bones.map(n => node[n]),
    after(val, blink) { face.set(val, blink); return false; },
    /* 얼굴에서 카메라가 어느 쪽에 있는지 재어 옆얼굴 모양을 섞습니다. */
    look(camera) { node.Head.getWorldQuaternion(q).invert(); v.copy(camera.position).sub(node.Head.getWorldPosition(c)).applyQuaternion(q); face.look(Math.atan2(v.x, v.z)); return false; }
  };
}
