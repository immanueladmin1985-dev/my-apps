// 만화풍 인물의 재질: 부드러운 두 단계 그늘
export function toon(scene, THREE, tint = {}) {
  const g = new Uint8Array([150, 150, 158, 180, 205, 215, 215, 215]);
  const grad = new THREE.DataTexture(g, g.length, 1, THREE.RedFormat); grad.minFilter = grad.magFilter = THREE.LinearFilter; grad.needsUpdate = true;
  const done = new Map(); const lines = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (!done.has(m)) {
      const n = m.name || ''; const flat = /EYE|FACE$|Eye|Mouth/.test(n) && !/SKIN/.test(n);
      const t = flat ? new THREE.MeshBasicMaterial() : new THREE.MeshToonMaterial({ gradientMap: grad });
      t.name = n; t.map = m.map; t.color.copy(m.color); for (const [k, c] of Object.entries(tint)) if (n.includes(k)) t.color.set(c); t.side = m.side;
      if (m.transparent) { t.transparent = true; t.depthWrite = false; t.alphaTest = 0.02; } else if (m.alphaTest) t.alphaTest = m.alphaTest;
      done.set(m, t);
    }
    o.material = done.get(m);
    if (/SKIN|CLOTH/.test(o.material.name) && !o.userData.line) lines.push(o);
    if (o.material.transparent) o.renderOrder = /Highlight/.test(o.material.name) ? 3 : 2;
  });
  // 가는 외곽선: 손이 옷 앞에 있어도 손가락 모양이 또렷하게 보인다
  for (const o of lines) {
    const skin = /SKIN/.test(o.material.name);
    const lm = new THREE.MeshBasicMaterial({ color: skin ? 0x7a4a3a : 0x1c2733, side: THREE.BackSide });
    if (o.material.alphaTest) { lm.map = o.material.map; lm.alphaTest = o.material.alphaTest; }
    lm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.0011;'); if (lm.map) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.rgb = diffuse;'); };
    const c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, lm) : new THREE.Mesh(o.geometry, lm);
    c.userData.line = true; c.frustumCulled = false; if (o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix);
    if (o.morphTargetInfluences) c.morphTargetInfluences = o.morphTargetInfluences;
    o.parent.add(c); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale);
  }
}
/* 이를 다문 모양("이")을 더합니다. 치아를 가리키는 수어에서 입을 벌려도 혀만 보이지 않게, 윗니와 아랫니를 입술 사이로 모읍니다.
   모양 이름은 TEETH 이고, 동작 파일의 표정 값에 이 이름이 있을 때만 움직입니다. */
export function teeth(o, THREE) {
  const g = o.geometry, uv = g.attributes.uv, ms = g.morphAttributes.position;
  if (!/Mouth/.test(o.name) || !o.morphTargetDictionary || !ms || o.morphTargetDictionary.TEETH !== undefined) return;
  const n = uv.count, d = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    if (u < 0.4 && v < 0.25) { d[i * 3 + 1] = -0.006; d[i * 3 + 2] = 0.003; } else if (u < 0.4 && v < 0.49) { d[i * 3 + 1] = 0.007; d[i * 3 + 2] = 0.004; } else d[i * 3 + 2] = -0.03;
  }
  g.morphAttributes.position = [...ms, new THREE.BufferAttribute(d, 3)];
  if (g.morphAttributes.normal) g.morphAttributes.normal = [...g.morphAttributes.normal, new THREE.BufferAttribute(new Float32Array(n * 3), 3)];
  o.morphTargetDictionary.TEETH = o.morphTargetInfluences.push(0) - 1;
  /* 이 사이와 맞물리는 자리에 옅은 줄을 넣어, 하얀 덩어리가 아니라 이로 보이게 합니다. */
  const t = o.material.map, im = t && t.image;
  if (!im || !im.width || im.data || typeof document === 'undefined') return;
  const c = document.createElement('canvas'), W = c.width = Math.max(512, im.width), H = c.height = Math.max(512, im.height), x = c.getContext('2d');
  x.drawImage(im, 0, 0, W, H); x.strokeStyle = '#b9aeb4'; x.lineWidth = W * 0.012;
  const line = (a, b, e, f) => { x.beginPath(); x.moveTo(a * W, b * H); x.lineTo(e * W, f * H); x.stroke(); };
  line(0.01, 0.112, 0.36, 0.112); line(0.01, 0.386, 0.36, 0.386); x.lineWidth = W * 0.009;
  for (const u of [0.019, 0.1, 0.185, 0.27]) { line(u, 0.01, u, 0.112); line(u, 0.386, u, 0.488); }
  const n2 = new THREE.CanvasTexture(c); n2.flipY = t.flipY; n2.colorSpace = t.colorSpace; n2.wrapS = t.wrapS; n2.wrapT = t.wrapT; o.material.map = n2; o.material.needsUpdate = true;
}
