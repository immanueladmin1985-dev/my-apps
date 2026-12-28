"""사전 영상(또는 그림 묶음)에서 손, 팔, 얼굴 점을 읽어 studio/draft.js 의 scan() 과 같은 꼴로 저장합니다(개발용).
쓰는 법: python3 tools/dict-scan.py <저장 폴더> <낱말=영상 번호>...   (번호는 js/items.js 의 v)
         python3 tools/dict-scan.py --files <영상.mp4>...              (sign-check.mjs --render 가 그린 아바타 영상을 읽을 때)
필요한 것: pip install mediapipe (손과 몸 모델은 앱에 든 vendor/mediapipe 것을 씀). 영상은 저장 폴더에만 두고 저장소에는 넣지 않습니다."""
import os, sys, json, subprocess
import numpy as np, cv2, mediapipe as mp
from mediapipe.tasks.python import vision as V, BaseOptions as B
M = os.environ.get('MP_DIR') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'vendor', 'mediapipe')
URL = 'https://sldict.korean.go.kr/multimedia/multimedia_files/convert/%s_700X466.mp4'
FPS = 15
def eyes():
    v = V.RunningMode.VIDEO
    h = V.HandLandmarker.create_from_options(V.HandLandmarkerOptions(base_options=B(model_asset_path=M + '/hand_landmarker.task'), running_mode=v, num_hands=2, min_hand_detection_confidence=.35, min_hand_presence_confidence=.35, min_tracking_confidence=.35))
    p = V.PoseLandmarker.create_from_options(V.PoseLandmarkerOptions(base_options=B(model_asset_path=M + '/pose_landmarker_lite.task'), running_mode=v, num_poses=1, min_pose_detection_confidence=.4, min_pose_presence_confidence=.4))
    return h, p
P3 = lambda a: [[round(q.x, 5), round(q.y, 5), round(q.z, 5), round(q.visibility, 3) if q.visibility is not None else 1] for q in a]
def read(frames):
    """frames: [(초, BGR 그림)]"""
    h, p = eyes(); out = []
    for t, im in frames:
        g = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(im[:, :, ::-1])); ts = int(round(t * 1000))
        a, b = p.detect_for_video(g, ts), h.detect_for_video(g, ts)
        out.append(dict(t=round(t, 3), p=P3(a.pose_landmarks[0]) if a.pose_landmarks else None, w=P3(a.pose_world_landmarks[0]) if a.pose_world_landmarks else None,
            h=[dict(l=P3(l), w=P3(b.hand_world_landmarks[k]), s=['L' if b.handedness[k][0].category_name == 'Left' else 'R', round(b.handedness[k][0].score, 2)]) for k, l in enumerate(b.hand_landmarks)]))
    h.close(); p.close(); return out
def video(path, fps=FPS):
    c = cv2.VideoCapture(path); r = c.get(cv2.CAP_PROP_FPS) or 30; out = []; i = 0; k = 0
    while True:
        ok, im = c.read()
        if not ok: break
        if i / r >= k / fps - 1e-6: out.append((i / r, im)); k += 1
        i += 1
    return out
def fetch(d, v):
    f = os.path.join(d, v.split('/')[-1] + '.mp4')
    if not os.path.exists(f) or os.path.getsize(f) < 5000: subprocess.run(['curl', '-s', '--fail', '--retry', '4', '--retry-all-errors', '--max-time', '60', '-o', f, URL % v], check=True)
    return f
if __name__ == '__main__':
    here = sys.argv[1] == '--files'; d = '' if here else sys.argv[1]
    if d: os.makedirs(d, exist_ok=True)
    for a in sys.argv[2:]:
        if here: w = os.path.basename(a)[:-4]; f = a
        else: w, v = a.split('='); f = fetch(d, v)
        fr = video(f); o = f[:-4] + '.json'
        H, W = fr[0][1].shape[:2]; json.dump(dict(word=w, aspect=W / H, frames=read(fr)), open(o, 'w'))
        print(w, len(fr), '장면', W, H, '손', sum(len(x['h']) > 0 for x in json.load(open(o))['frames']))
