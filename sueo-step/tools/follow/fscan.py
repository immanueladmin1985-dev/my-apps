# fscan.py k n : 영상마다 손을 내린 때와 수어하는 때의 얼굴을 견줌(입꼬리, 입 너비, 이마, 눈), 얼굴 그림도 남김
import sys,os,json,numpy as np,cv2,mediapipe as mp
from mediapipe.tasks.python import vision as V, BaseOptions as B
M=os.environ.get('MDL','mdl').rstrip('/')+'/';fc=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=B(model_asset_path=M+'face_landmarker.task'),num_faces=1,output_face_blendshapes=True))
k,n=int(sys.argv[1]),int(sys.argv[2]);os.makedirs('fc',exist_ok=True)
I=sorted(f[:-5] for f in os.listdir('s30') if f.endswith('.json'))[k::n]
def feat(P):
    d=lambda a,b:np.hypot(*(P[a]-P[b]));eye=(P[33]+P[263])/2;u=np.hypot(*(P[33]-P[263]));ax=(P[263]-P[33])/u;up=np.array([ax[1],-ax[0]])
    y=lambda j:float(np.dot(P[j]-eye,up)/u)
    lip=(y(13)+y(14))/2;cor=(y(61)+y(291))/2
    return dict(w=d(61,291)/u,cor=cor,lift=cor-lip,top=cor-y(0),open=d(13,14)/u,brow=(y(105)+y(334))/2,inn=(y(107)+y(336))/2,gap=d(107,336)/u,eye=(d(159,145)+d(386,374))/2/u,cheek=(y(205)+y(425))/2,yaw=float((d(1,33)-d(1,263))/u))
for i in I:
    o='fc/'+i+'.json'
    if os.path.exists(o):continue
    r=json.load(open(f's30/{i}.json'));F=r['frames'];fps=r['fps'];H=[q for q,x in enumerate(F) if any(h['l'][0][1]<.95 for h in x['h'])]
    if len(H)<5:continue
    a,b=H[0],H[-1];rest=[max(0,a-8),max(0,a-4)];act=[int(a+(b-a)*t) for t in(.22,.36,.5,.64,.78)]
    c=cv2.VideoCapture(f'v/{i}.mp4');R=[];G=[]
    for q in rest+act:
        c.set(cv2.CAP_PROP_POS_MSEC,q/fps*1000);ok,im=c.read()
        if not ok:R.append(None);G.append(np.zeros((96,96,3),np.uint8));continue
        h,w=im.shape[:2];p=F[q].get('p');cx=p[0][0]*w if p else w/2;cy=p[0][1]*h if p else h*.25;s=h*.17
        x0,y0=int(max(0,cx-s)),int(max(0,cy-s*1.05));cr=im[y0:int(y0+2*s),x0:int(x0+2*s)];cr=cv2.resize(cr,(384,384),interpolation=cv2.INTER_AREA if cr.shape[0]>384 else cv2.INTER_CUBIC)
        z=fc.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(cr,cv2.COLOR_BGR2RGB)))
        G.append(cv2.resize(cr,(96,96),interpolation=cv2.INTER_AREA))
        if not z.face_landmarks:R.append(None);continue
        P=np.array([[l.x,l.y] for l in z.face_landmarks[0]]);f=feat(P*384);f['bs']={x.category_name:round(x.score,2) for x in z.face_blendshapes[0] if x.score>.05};R.append(f)
    c.release();cv2.imwrite('fc/'+i+'.jpg',np.hstack(G));json.dump(R,open(o,'w'))
