#!/usr/bin/env python3
"""구역 주인 그림에서 얼굴만 정사각형으로 오려 img/bface 에 저장합니다. 값은 얼굴 가운데 x, y 와 한 변(가로 300 기준)."""
import os
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img')
F=dict(umbrella=(150,190,260),ice=(150,205,210),pawn=(150,215,240),landlord=(150,205,210),twins=(150,160,290),chair=(150,165,190),mist=(153,186,170),scale=(147,168,170),mirror=(150,162,170),junk=(150,166,170),clock=(149,273,170),lamp=(185,238,190))
os.makedirs(D+'/bface',exist_ok=True)
for n,(x,y,s) in F.items():
    im=Image.open(f'{D}/boss/{n}.webp').convert('RGB');l=min(max(0,x-s//2),300-s);t=max(0,y-s//2)
    im.crop((l,t,l+s,t+s)).resize((160,160),Image.LANCZOS).save(f'{D}/bface/{n}.webp',quality=84,method=6)
