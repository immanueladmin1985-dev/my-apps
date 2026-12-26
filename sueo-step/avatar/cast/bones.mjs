/* 그림 캐릭터(dollview.mjs)가 쓰는 관절 이름. 엄지는 세 마디 모두 씁니다. */
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head'];
for (const s of ['left', 'right']) {
  for (const n of ['Shoulder', 'UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot', 'ThumbMetacarpal', 'ThumbProximal', 'ThumbDistal']) BONES.push(s + n);
  for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const p of ['Proximal', 'Intermediate', 'Distal']) BONES.push(s + f + p);
}
