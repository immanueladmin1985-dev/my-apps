"""python scan30.py <저장 폴더> <영상번호>... : 30장면/초로 손(팔목 둘레를 잘라 크게 봄), 몸, 얼굴 표정과 머리 방향을 읽음"""
import sys,os,json,time,numpy as np,cv2,mediapipe as mp
from mediapipe.tasks.python import vision as V, BaseOptions as B
import os
M=os.environ.get('MDL','mdl').rstrip('/')+'/'
POSE=os.environ.get('POSE','full')
def img(a):return mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(a[:,:,::-1]))
hv=V.HandLandmarker.create_from_options(V.HandLandmarkerOptions(base_options=B(model_asset_path=M+'hand_landmarker.task'),running_mode=V.RunningMode.IMAGE,num_hands=2,min_hand_detection_confidence=.3,min_hand_presence_confidence=.3))
r=lambda x:round(float(x),4)
P=lambda a:[[r(q.x),r(q.y),r(q.z),r(q.visibility or 0)] for q in a]
out=sys.argv[1];os.makedirs(out,exist_ok=True)
T=[0,0,0,0]
BS=None
for v in sys.argv[2:]:
    if os.path.exists(f'{out}/{v}.json'):continue
    vm=V.RunningMode.VIDEO
    ps=V.PoseLandmarker.create_from_options(V.PoseLandmarkerOptions(base_options=B(model_asset_path=M+f'pose_landmarker_{POSE}.task'),running_mode=vm,num_poses=1))
    fc=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=B(model_asset_path=M+'face_landmarker.task'),running_mode=vm,num_faces=1,output_face_blendshapes=True,output_facial_transformation_matrixes=True))
    c=cv2.VideoCapture(f'v/{v}.mp4');fps=c.get(5) or 30;F=[]
    I=[]
    while True:
        ok,im=c.read()
        if not ok:break
        I.append(im)
    if fps>45:I=I[::2];fps/=2 # 60장면 영상은 30장면으로
    n=len(I);H,W=I[0].shape[:2];Q=[None]*n
    # 몸과 얼굴은 한 장면 걸러 읽고 사이를 이음
    for i in list(range(0,n,2))+([n-1] if n%2==0 else []):
        im=I[i];ts=int(i*1000/fps);t0=time.time();a=ps.detect_for_video(img(im),ts);T[0]+=time.time()-t0
        o=dict(p=None,w=None,m=None,b=None);Q[i]=o
        if not a.pose_landmarks:continue
        L=a.pose_landmarks[0];o['p']=P(L);o['w']=P(a.pose_world_landmarks[0]);U=abs(L[11].x-L[12].x)*W;U=110 if U<40 else U;cx=(L[11].x+L[12].x)/2*W;sy=(L[11].y+L[12].y)/2*H
        if i%4 and i!=n-1:continue
        t0=time.time();S=int(U*1.1);y0=max(0,int(sy-U*1.15));x0=max(0,int(cx-S/2));fi=im[y0:y0+S,x0:x0+S]
        if fi.size:
            q=fc.detect_for_video(img(cv2.resize(fi,(320,320))),ts);T[1]+=time.time()-t0
            if q.face_landmarks:
                o['m']=[[r(x) for x in z] for z in q.facial_transformation_matrixes[0][:3]];BS=BS or [b.category_name for b in q.face_blendshapes[0]];o['b']=[round(float(b.score),2) for b in q.face_blendshapes[0]]
    mean=lambda x,y:None if x is None or y is None else np.round((np.array(x)+np.array(y))/2,4).tolist()
    for i in range(1,n-1):
        if Q[i] is None:Q[i]={k:mean(Q[i-1][k],Q[i+1][k]) for k in ('p','w','m','b')}
    G4=[i for i in range(n) if Q[i]['m'] is not None and i%4==0]
    for a_,b_ in zip(G4,G4[1:]):
        if b_-a_>8:continue
        for i in range(a_+1,b_):
            w=(i-a_)/(b_-a_)
            for k in ('m','b'):Q[i][k]=np.round(np.array(Q[a_][k])*(1-w)+np.array(Q[b_][k])*w,4).tolist()
    for i in range(n):F.append(dict(t=r(i/fps),h=[],**Q[i]))
    # 손: 한 장면 걸러 보고, 빨리 움직이거나 손을 놓친 곳은 모든 장면을 봄
    def fast(i):
        a,b=Q[i-1]['p'],Q[min(n-1,i+1)]['p']
        if a is None or b is None:return False
        U=abs(a[11][0]-a[12][0]) or .15
        if any(np.hypot(a[k][0]-b[k][0],(a[k][1]-b[k][1])*H/W)/U>.13 and min(a[k][1],b[k][1])<1.02 for k in (15,16)):return True
        x,y=F[i-1]['h'],F[min(n-1,i+1)]['h']
        if len(x)!=len(y) or (x and min(len(x),len(y))<sum(q[1]<1.0 and (a[11][1]-q[1])*H/W/U>-1.1 for q in (a[15],a[16]))):return True
        L=lambda z:sorted((h['l'][0][0],h['l'][0][1],h['l'][12][0],h['l'][12][1]) for h in z)
        return any(max(abs(p_-q_) for p_,q_ in zip(c_,d_))/U>.14 for c_,d_ in zip(L(x),L(y)))
    skip=[]
    for i in list(range(0,n,2))+list(range(1,n,2)):
        im=I[i];o=F[i];pp=o['p']
        if i%2 and not fast(i):skip.append(i);continue
        if pp is None:continue
        U=abs(pp[11][0]-pp[12][0])*W;U=110 if U<40 else U;sy=(pp[11][1]+pp[12][1])/2*H;t0=time.time()
        up=[k for k in (15,16) if pp[k][1]<1.02 and (sy-pp[k][1]*H)/U>-1.35];boxes=[]
        for k in up:
            e=pp[k-2];wx,wy=pp[k][0]*W,pp[k][1]*H;dx,dy=wx-e[0]*W,wy-e[1]*H;m_=(dx*dx+dy*dy)**.5 or 1;m=min(1,m_/(U*.35));boxes.append((wx+dx/m_*U*.16*m,wy+dy/m_*U*.16*m,U*.55))
        if len(boxes)==2 and ((boxes[0][0]-boxes[1][0])**2+(boxes[0][1]-boxes[1][1])**2)**.5<U*.6:
            a0,b0=boxes;boxes=[((a0[0]+b0[0])/2,(a0[1]+b0[1])/2,U*.78)]
        big=None
        for (x,y,s) in boxes:
            s=int(s);x1,y1=int(x)-s,int(y)-s;M2=2*s
            xa,ya,xb,yb=max(0,x1),max(0,y1),min(W,x1+M2),min(H,y1+M2)
            if xb-xa<10 or yb-ya<10:continue
            cr=cv2.copyMakeBorder(im[ya:yb,xa:xb],ya-y1,y1+M2-yb,xa-x1,x1+M2-xb,cv2.BORDER_REPLICATE)
            z=hv.detect(img(cv2.resize(cr,(448,448),interpolation=cv2.INTER_CUBIC)))
            for j,l in enumerate(z.hand_landmarks):
                h=z.handedness[j][0]
                o['h'].append(dict(l=[[r((x1+q.x*M2)/W),r((y1+q.y*M2)/H),r(q.z*M2/W)] for q in l],w=[[r(q.x),r(q.y),r(q.z)] for q in z.hand_world_landmarks[j]],s=['L' if h.category_name=='Left' else 'R',r(h.score)]))
        T[2]+=time.time()-t0;T[3]+=1
    ps.close();fc.close()
    json.dump(dict(id=v,fps=fps,aspect=W/H,bs=BS,skip=skip,frames=F),open(f'{out}/{v}.tmp{os.getpid()}','w'),separators=(',',':'));os.replace(f'{out}/{v}.tmp{os.getpid()}',f'{out}/{v}.json')
    print(v,len(F),'손',[sum(len(f['h'])>=k for f in F) for k in (1,2)],[round(x,1) for x in T],flush=True)
