#!/usr/bin/env python3
"""여러 칸으로 된 그림 한 장을 칸마다 오려 webp로 저장합니다.
쓰는 법: cut.py <그림> <가로 칸> <세로 칸> <저장 폴더> <너비> <이름,이름,...>
칸 사이의 어두운 띠를 찾아 자르므로 칸 크기가 조금 달라도 됩니다."""
import sys
from PIL import Image
import numpy as np
src,cols,rows,out,width,names=sys.argv[1:7]
cols,rows,width=int(cols),int(rows),int(width);names=names.split(',')
im=Image.open(src).convert('RGB');a=np.asarray(im).astype(int)
# 칸 사이 띠: 모퉁이 색과 거의 같은 점이 대부분인 줄
bg=np.median(a[:6].reshape(-1,3),axis=0);same=(np.abs(a-bg).max(2)<26)
def spans(frac,n):
    solid=frac<.93;s=[];st=None
    for i,v in enumerate(list(solid)+[False]):
        if v and st is None:st=i
        if not v and st is not None:
            if i-st>len(solid)/n*.5:s.append((st,i))
            st=None
    if len(s)!=n:sys.exit(f'칸을 {n}개 찾아야 하는데 {len(s)}개를 찾았습니다: {s}')
    return s
ys=spans(same.mean(1),rows);xs=spans(same.mean(0),cols);k=0
for y0,y1 in ys:
    for x0,x1 in xs:
        c=im.crop((x0+3,y0+3,x1-3,y1-3));c=c.resize((width,round(c.height*width/c.width)),Image.LANCZOS)
        if k<len(names) and names[k]:c.save(f'{out}/{names[k]}.webp',quality=84,method=6);print(names[k],(x0,y0,x1,y1),c.size)
        k+=1
