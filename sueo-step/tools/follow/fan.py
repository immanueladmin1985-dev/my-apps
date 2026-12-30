import json,os,numpy as np
nm={l.rsplit('/',1)[-1].strip():l.split('=')[0] for l in open('allids') if '=' in l}
K=['ww','cor','lift','top','open','brow','inn','gap','eye','cheek'];R=[]
for f in os.listdir('fc'):
    if not f.endswith('.json'):continue
    r=json.load(open('fc/'+f));a=[x for x in r[:2] if x];b=[x for x in r[2:] if x]
    if not a or len(b)<2:continue
    med=lambda q,k:float(np.median([x[k] for x in q]))
    bs=lambda q,*k:float(np.median([np.mean([x['bs'].get(z,0) for z in k]) for x in q]))
    o={'id':f[:-5],'w':nm.get(f[:-5],'?')}
    for r2 in a+b:r2['ww']=r2['w']
    for k in K:o[k]=med(b,k);o['d'+k]=med(b,k)-med(a,k)
    o['sm']=bs(b,'mouthSmileLeft','mouthSmileRight');o['bd']=bs(b,'browDownLeft','browDownRight');o['bu']=bs(b,'browInnerUp');o['bo']=bs(b,'browOuterUpLeft','browOuterUpRight');o['sq']=bs(b,'eyeSquintLeft','eyeSquintRight');o['bl']=bs(b,'eyeBlinkLeft','eyeBlinkRight');o['fr']=bs(b,'mouthFrownLeft','mouthFrownRight');o['jw']=bs(b,'jawOpen');o['up']=bs(b,'mouthUpperUpLeft','mouthUpperUpRight');o['wd']=bs(b,'eyeWideLeft','eyeWideRight')
    o['dsm']=o['sm']-bs(a,'mouthSmileLeft','mouthSmileRight');o['dbd']=o['bd']-bs(a,'browDownLeft','browDownRight');o['dsq']=o['sq']-bs(a,'eyeSquintLeft','eyeSquintRight')
    R.append(o)
json.dump(R,open('r/fan.json','w'),ensure_ascii=False)
if __name__=='__main__':
    print(len(R))
    for w in ['어린이','자랑','이해','웃다','기쁘다','반갑다','슬프다','화나다','아프다','짜증','놀라다','사랑','감사합니다','행복']:
        for o in R:
            if o['w']==w:print(w,{k:round(o[k],2) for k in ['sm','dsm','ww','dww','lift','dlift','bd','dgap','dinn','deye','jw','eye']})
