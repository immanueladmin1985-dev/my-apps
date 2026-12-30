# fsh.py kind out a b : 후보 얼굴 모음(낱말마다 쉬는 얼굴 1 + 수어 얼굴 2)
import json,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
R=json.load(open('r/fan.json'));S={'smile':lambda o:o['sm']*1.2+3*o['dww']+6*o['dlift']+5*o['lift'],'frown':lambda o:-8*o['dinn']-9*o['dgap']-5*o['lift']-4*o['dlift']+2*o['bd']-2*o['deye']-.8*o['jw']*0,'wow':lambda o:7*o['deye']+8*o['dinn']+4*o['dgap']+.4*o['jw']+3*o['wd']-o['dww']}[sys.argv[1]]
L=sorted(R,key=lambda o:-S(o));json.dump([[o['w'],o['id'],round(S(o),2)] for o in L],open('r/rk_'+sys.argv[1]+'.json','w'),ensure_ascii=False)
a,b=int(sys.argv[3]),int(sys.argv[4]);L=L[a:b];C=7;w=92;import glob
ft=ImageFont.truetype(next(iter(glob.glob('/home/user/**/Pretendard*.ttf',recursive=True)+glob.glob('/usr/share/fonts/**/*CJK*',recursive=True)+glob.glob('/usr/share/fonts/**/Nanum*.ttf',recursive=True)+glob.glob('/home/user/**/*.ttf',recursive=True))),13)
o=Image.new('RGB',(C*(w*3+6),-(-len(L)//C)*(w+17)),'white');d=ImageDraw.Draw(o)
for k,x in enumerate(L):
    X,Y=k%C*(w*3+6),k//C*(w+17);im=Image.open('fc/'+x['id']+'.jpg')
    for j,q in enumerate((0,3,5)):o.paste(im.crop((q*96,0,q*96+96,96)).resize((w,w)),(X+j*w,Y+16))
    d.text((X+2,Y),f"{a+k} {x['w']} {S(x):.2f}",fill='black',font=ft)
o.save(sys.argv[2])
