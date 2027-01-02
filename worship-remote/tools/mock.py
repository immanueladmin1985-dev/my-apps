# 앱의 배치와 크기(css/look.css)를 그대로 옮겨 그린 견본. 실제 앱을 돌려 찍은 화면은 아님
from PIL import Image, ImageDraw, ImageFont
R='/home/claude/my-apps/worship-remote/';F=R+'../recstudio/app/src/main/assets/web/font/LINESeedKR-'
OUT='/mnt/project-files/worship-remote/새모양견본/';import os;os.makedirs(OUT,exist_ok=True)
Z=3;W,H=412,800;ICN='tv yt rocket mix up phone disc bell gear redo prev next moon loop loopsong nocap back grid lamp power cam air ok warn talk play pause stop list look keyup keydn metro pad book pray cross hymn ff mic head desk guitar bass drum piano choir spk mute layers'.split()
IM={n:Image.open(R+'img/'+n+'.webp').convert('RGBA') for n in 'icons key key-on key-red key-green key-amber glass'.split()}
BG,TX,DIM,INK,LINE,BAR='#171614','#f3efe6','#a8a296','#2a2722','#2b2824','#121110'
fc={}
def fnt(s,b): return fc.setdefault((s,b),ImageFont.truetype(F+('Bd' if b else 'Rg')+'.woff2',round(s*Z)))
warn=[]
class P:
    def __init__(s): s.im=Image.new('RGB',(W*Z,H*Z),BG); s.d=ImageDraw.Draw(s.im)
    def rect(s,x,y,w,h,c,r=0): s.d.rounded_rectangle((x*Z,y*Z,(x+w)*Z-1,(y+h)*Z-1),r*Z,fill=c)
    def nine(s,n,x,y,w,h,sl=52,bw=13):
        a=IM[n];X,Y,w,h=round(x*Z),round(y*Z),round(w*Z),round(h*Z);b=min(round(bw*Z),w//2,h//2);iw,ih=a.size;o=Image.new('RGBA',(w,h))
        for sx,sw,dx,dw in ((0,sl,0,b),(sl,iw-2*sl,b,w-2*b),(iw-sl,sl,w-b,b)):
            for sy,sh,dy,dh in ((0,sl,0,b),(sl,ih-2*sl,b,h-2*b),(ih-sl,sl,h-b,b)):
                if dw>0 and dh>0:o.paste(a.resize((dw,dh),Image.BICUBIC,(sx,sy,sx+sw,sy+sh)),(dx,dy))
        s.im.paste(o,(X,Y),o)
    def ic(s,n,cx,cy,z,c=TX):
        k=ICN.index(n);a=IM['icons'].getchannel('A').crop((k%10*96,k//10*96,k%10*96+96,k//10*96+96)).resize((round(z*Z),)*2,Image.LANCZOS);s.im.paste(Image.new('RGB',a.size,c),(round((cx-z/2)*Z),round((cy-z/2)*Z)),a)
    def t(s,x,cy,t,z,c=TX,b=0,an='l',mx=None):
        f=fnt(z,b);w=f.getlength(t)/Z
        if mx and w>mx: warn.append((t,round(w),round(mx)))
        s.d.text((x*Z,cy*Z),t,font=f,fill=c,anchor={'l':'lm','m':'mm','r':'rm'}[an]);return w
    def col(s,n,x,y,w,h,icon,iz,L,c=TX,bw=13,gap=3,body=None):
        s.nine(n,x,y,w,h,bw=bw);hs=[iz]+[z*1.3 for _,z,_,_ in L];tot=sum(hs)+gap*len(L);yy=y+(h-tot)/2;s.ic(icon,x+w/2,yy+iz/2,iz,c);yy+=iz+gap
        for tx,z,b,cc in L: s.t(x+w/2,yy+z*.65,tx,z,cc or c,b,'m',w-bw*1.2);yy+=z*1.3+gap
    def row(s,n,x,y,w,h,icon,iz,tx,z,c=TX,bw=13,b=1):
        s.nine(n,x,y,w,h,bw=bw);tw=fnt(z,b).getlength(tx)/Z;tot=tw+(iz+7 if icon else 0);x0=x+(w-tot)/2
        if tot>w-bw*1.4: warn.append((tx,round(tot),w))
        if icon:s.ic(icon,x0+iz/2,y+h/2,iz,c);x0+=iz+7
        s.t(x0,y+h/2,tx,z,c,b)
    def frame(s,title,on,extra=()):
        s.rect(0,0,W,48,BAR);s.rect(0,47,W,1,LINE);s.t(14,24,title,17,TX,1);s.ic('gear',W-28,24,23);x=W-58
        for tx in extra: 
            x-=s.t(x,24,tx,14,DIM,0,'r');s.d.ellipse(((x-15)*Z,19.5*Z,(x-6)*Z,28.5*Z),fill='#4fae6d');x-=28
        y=H-69;s.rect(0,y,W,69,BAR);s.rect(0,y,W,1,LINE);w=(W-12-12)/4
        for i,(n,l) in enumerate((('tv','화면'),('mix','소리'),('disc','미가엘'),('grid','더 보기'))): s.col('key-on' if i==on else 'key',6+i*(w+4),y+6,w,58,n,22,[(l,12,1,None)],INK if i==on else TX)
    def save(s,n): s.im.save(OUT+n+'.png',optimize=True)
X0,IW,TOP,BOT=10,W-20,56,H-76
def slide(p,x,y,w,h,pad,t1,z):
    p.nine('glass',x,y,w,h,24,8 if pad>3 else 5);X,Y,w2,h2=x+pad,y+pad,w-2*pad,h-2*pad
    s=min(w2/16,h2/9);a,b=s*16,s*9;p.rect(X+(w2-a)/2,Y+(h2-b)/2,a,b,'#1f3446');p.t(x+w/2,y+h/2,t1,z,'#ffffff',1,'m')
# 1 화면
p=P();p.frame('예배 리모컨',0,['PC 켜짐']);y=TOP;th=IW*9/16
slide(p,X0,y,IW,th,5,'경배와 찬양',30);y+=th+8
p.t(14,y+14,'경배와 찬양',20,TX,1);p.t(W-14,y+15,'12 / 121',14,DIM,0,'r');p.t(14,y+37,'주일 낮 예배',14,DIM);y+=47+8
slide(p,X0,y,104,58.5,3,'대표기도',13);p.t(126,y+19,'다음',13,DIM);p.t(126,y+40,'대표기도',16,TX,1);y+=58.5+8
k=(IW-12)/3
for i,(n,l,on) in enumerate((('moon','검은 화면',0),('loop','곡 반복',1),('loopsong','후렴 반복',0),('nocap','자막 숨김',0),('ff','다음 장',0),('layers','모든 장',0))):
    p.col('key-on' if on else 'key',X0+i%3*(k+6),y+i//3*68,k,62,n,22,[(l,13,1,None)],INK if on else TX)
y+=130+8;h=min(200,BOT-y);a=(IW-6)/2.6
p.col('key',X0,y,a,h,'prev',34,[('이전',20,1,None)],bw=18,gap=6);p.col('key-on',X0+a+6,y,a*1.6,h,'next',34,[('다음',20,1,None)],INK,18,6);print('화면 남은',h);p.save('1_화면')
# 소리
def cats(p,on):
    L=['묶음','전체','마이크','악기','PC'];ws=[max(58,fnt(14,1).getlength(t)/Z+28) for t in L];e=(IW-16-sum(ws))/5;x=X0
    for t,w in zip(L,ws): p.row('key-on' if t==on else 'key',x,TOP,w+e,44,None,0,t,14,INK if t==on else TX);x+=w+e+4
p=P();p.frame('소리',1,['PC 켜짐']);cats(p,'묶음');y=TOP+52;fh=48;gh=BOT-fh-8-y;rh=(gh-12)/3;k=(IW-6)/2
for i,(n,l,s,st) in enumerate((('head','설교 마이크','켜짐','key-green'),('choir','찬양팀','켜짐','key-green'),('bass','기타·베이스','꺼짐','key'),('piano','신디','꺼짐','key'),('disc','미가엘','켜짐','key-green'),('mic','무선 마이크','2개 중 1개 켜짐','key-amber'))):
    c={'key-green':'#0f2417','key':TX,'key-amber':INK}[st];p.col(st,X0+i%2*(k+6),y+i//2*(rh+6),k,rh,n,28,[(l,17,1,None),(s,13,0,DIM if st=='key' else None)],c,16)
p.row('key',X0,BOT-fh,k,fh,'list',22,'묶음 만들기',15);p.row('key',X0+k+6,BOT-fh,k,fh,'gear',22,'묶음 고치기',15);p.save('2_소리_묶음')
p=P();p.frame('소리',1,['PC 켜짐']);cats(p,'전체');y=TOP+52;per=max(3,int((H-TOP-196)//62));rr=min(68,(BOT-48-8-y-(per-1)*4)/per);print('한 쪽 줄',per,rr)
for n,nm,on,v,f in [('desk','강대상',1,'-5 dB',.85),('head','설교 헤드셋',1,'-3 dB',.87),('mic','무선 1',0,'-8 dB',.82),('mic','무선 2',1,'-8 dB',.82),('choir','찬양팀 1',1,'-6 dB',.84),('choir','찬양팀 2',1,'-6 dB',.84),('guitar','기타',0,'-12 dB',.78),('bass','베이스',0,'-10 dB',.8),('drum','드럼',1,'-9 dB',.81)][:per]:
    p.col('key-green' if on else 'key',X0,y,76,rr,n,22,[('켜짐' if on else '꺼짐',12,1,None)],'#0f2417' if on else '#c9c2b4',gap=1);x=X0+88;w=IW-88
    p.t(x,y+19,nm,15,TX,1);p.t(X0+IW,y+19,v,13,DIM,0,'r');p.rect(x,y+rr*.7,w,8,'#0c0b0a',4);p.nine('key',x+(w-40)*f,y+rr*.7-9,40,26,52,9);y+=rr+4
k=(IW-64-12)/2;p.row('key',X0,BOT-48,k,48,'prev',22,'',15,'#7d776c');p.t(W/2,BOT-24,'1 / 2',16,DIM,0,'m');p.row('key',X0+k+76,BOT-48,k,48,'next',22,'',15);p.save('3_소리_채널')
# 미가엘
p=P();p.frame('미가엘',2,['반주기','PC 켜짐']);y=TOP;se=BOT-TOP
p.rect(X0,y,IW-56,46,LINE,8);p.rect(X0+1,y+1,IW-58,44,BAR,7);p.ic('look',X0+22,y+23,20,DIM);p.t(X0+42,y+23,'제목, 번호, 첫 글자로 곡 찾기',16,'#8d877b');p.nine('key',X0+IW-48,y,48,46);p.ic('pad',X0+IW-24,y+23,22);y+=56
pic=max(100,min(230,se-517));nh=8+pic+10+24+20+12;p.nine('glass',X0,y,IW,nh,24,8);p.rect(X0+8,y+8,IW-16,pic,'#000000');s=pic*16/9;p.rect(W/2-s/2,y+8,s,pic,'#1f3446');p.t(W/2,y+8+pic/2,'반주기 화면',16,'#ffffff',1,'m')
q=y+pic+18;p.t(X0+16,q+12,'나 같은 죄인 살리신',18,TX,1);p.t(X0+16,q+33,'새찬송가 305장',13,DIM);p.t(X0+112,q+33,'보낸 것  시작',13,'#8fd3a5');y+=nh+10
u=(IW-16)/3.5
for n,ic_,l,x,w,c,z in (('key-on','play','시작',0,u*1.3,INK,20),('key','pause','일시정지',u*1.3+8,u*1.2,TX,16),('key-red','stop','정지',u*2.5+16,u,'#ffffff',16)): p.row(n,X0+x,y,w,60,ic_,20,l,z,c)
y+=70;k=(IW-8)/2
for i,(a,b,l,v) in enumerate((('keydn','keyup','음정','+1'),('−','+','템포','원래'))):
    x=X0+i*(k+8);p.nine('key',x,y,52,58);p.nine('key',x+k-52,y,52,58)
    for g,cx in ((a,x+26),(b,x+k-26)):
        if len(g)>1:p.ic(g,cx,y+29,26)
        else:p.t(cx,y+28,g,24,TX,1,'m')
    p.t(x+k/2,y+18,l,12,DIM,0,'m');p.t(x+k/2,y+38,v,18,TX,1,'m')
y+=68;left=BOT-y-(22+44)*2-76;g=max(0,left/4);y+=g
for h3,L,on in (('반복',['반복 없음','절','후렴','한 곡'],0),('전주와 간주',['모두 연주','전주 짧게','간주 짧게','둘 다'],0)):
    p.t(X0+3,y+8,h3,13,DIM);y+=22;k=(IW-9)/4
    for i,l in enumerate(L): p.row('key-on' if i==on else 'key',X0+i*(k+3),y,k,44,None,0,l,14,INK if i==on else TX,11)
    y+=44+g
p.t(X0+3,y+8,'예배',13,DIM);y+=22;k=(IW-12)/5
for i,(n,l) in enumerate((('hymn','예배찬송'),('choir','인도 1'),('choir','인도 2'),('pray','주기도문'),('cross','사도신경'))): p.col('key',X0+i*(k+3),y,k,54,n,20,[(l,12,1,None)],bw=11,gap=2)
print('미가엘 끝',y+54,'한계',BOT,'여유',left);p.save('4_미가엘')
# 더 보기
p=P();p.frame('더 보기',3,['PC 켜짐']);y=TOP;gh=BOT-y;rh=(gh-18)/4;k=(IW-6)/2
p.col('key',X0,y,IW,rh,'rocket',30,[('예배 세팅',16,1,None),('다음 기도회 오후 7:40',13,0,DIM)],bw=16,gap=4);y+=rh+6
for i,(n,l,s) in enumerate((('yt','유튜브','저절로 시작 켜짐'),('up','영상 올리기','올리는 것 없음'),('phone','쇼츠 만들기','이 폰의 영상으로'),('bell','문제 알림','이 폰으로 옴'),('cam','Zoom','회의 열기, 권한 끄기'),('power','컴퓨터 전원','끄기, 시각 예약'))): p.col('key',X0+i%2*(k+6),y+i//2*(rh+6),k,rh,n,30,[(l,16,1,None),(s,13,0,DIM)],bw=16,gap=4)
p.save('5_더보기')
i=Image.open(R+'icon-512.png').convert('RGB');m=Image.new('L',(512,512),0);ImageDraw.Draw(m).rounded_rectangle((0,0,511,511),115,fill=255);o=Image.new('RGB',(900,620),'#d9d3c6');o.paste(i,(60,54),m)
s=i.resize((150,150),Image.LANCZOS);o.paste(s,(660,160),m.resize((150,150)));s=i.resize((84,84),Image.LANCZOS);o.paste(s,(693,360),m.resize((84,84)));o.save(OUT+'6_앱아이콘.png',optimize=True)
print('넘침',warn)
v=Image.new('RGB',(W*5+80,H),'#555')
for j,n in enumerate(['1_화면','2_소리_묶음','3_소리_채널','4_미가엘','5_더보기']): v.paste(Image.open(OUT+n+'.png').resize((W,H),Image.LANCZOS),(j*(W+20),0))
v.save('/home/claude/w/all.png')
