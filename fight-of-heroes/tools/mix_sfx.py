#!/usr/bin/env python3
"""CC0 녹음 소리(Kenney, OpenGameArt, Freesound)를 겹쳐 assets/sounds/sfx/ 의 효과음을 만든다.

사용: git clone https://github.com/ChrisWu132/game-sfx <폴더>   (만들 때 쓴 커밋 ca369f6)
      python3 tools/mix_sfx.py <폴더>
ffmpeg 와 numpy 가 필요하다.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
SR=44100; S=sys.argv[1].rstrip("/")+"/public/sounds/"; O=str(Path(__file__).resolve().parent.parent/"assets/sounds/sfx")+"/"; C={}
def rd(f):
    if f not in C: C[f]=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",S+f+".mp3","-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32).astype(float)
    return C[f]
def filt(x,hp=0,lp=0):
    n=1<<int(np.ceil(np.log2(len(x)+4096))); X=np.fft.rfft(x,n); f=np.fft.rfftfreq(n,1/SR)
    if hp: X*=1/np.sqrt(1+(hp/np.maximum(f,1))**6)
    if lp: X*=1/np.sqrt(1+(f/lp)**6)
    return np.fft.irfft(X,n)[:len(x)]
# t0·d: 잘라 쓸 곳(초), g: 크기, sp: 빠르기(높낮이), fi·fo: 앞뒤 줄이기, at: 시작 시각, rev: 거꾸로, up: 점점 커지는 정도
def L(f,t0=0,d=None,g=1,sp=1,hp=0,lp=0,fi=.002,fo=.05,at=0,rev=False,up=0):
    x=rd(f)[int(t0*SR):]; x=x[:int(d*SR)] if d else x
    if sp!=1: x=np.interp(np.arange(0,len(x)-1,sp),np.arange(len(x)),x)
    x=filt(x,hp,lp)
    if rev: x=x[::-1].copy()
    if up: x=x*np.linspace(0,1,len(x))**up
    x=x/(np.abs(x).max()+1e-9)*g
    a,b=int(fi*SR),min(int(fo*SR),len(x)); x[:a]*=np.linspace(0,1,a); x[len(x)-b:]*=np.linspace(1,0,b)**1.5
    return np.concatenate([np.zeros(int(at*SR)),x])
def loud(y):  # 가장 큰 0.2초의 크기(dB). 낮은 소리는 폰에서 작게 들리므로 덜 친다.
    z=filt(y,hp=200)**2; k=min(int(.2*SR),len(z)); return 10*np.log10(np.convolve(z,np.ones(k)/int(.2*SR),"valid").max()+1e-12)
# timed: 예고 시간에 맞춘 소리라 앞의 조용한 곳을 자르지 않음, g: 가장 큰 곳의 크기, lv: 들리는 크기를 맞추는 목표(기준 -14dB 에서 더하고 뺌)
def mix(n,*ls,drive=1.4,g=0.8,lv=None,timed=False):
    y=np.zeros(max(map(len,ls)))
    for l in ls: y[:len(l)]+=l
    y=filt(y,hp=45); y=np.tanh(y/np.abs(y).max()*drive); y=y/np.abs(y).max()*g
    if lv is not None: y=.9*np.tanh(y*10**((-14+lv-loud(y))/20)/.9); y[:60]*=np.linspace(0,1,60)
    k=np.nonzero(np.abs(y)>.005*g)[0]; y=y[0 if timed else max(0,k[0]-40):k[-1]+1]; z=min(int(.01*SR),len(y)//2); y[-z:]*=np.linspace(1,0,z)
    subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-c:a","pcm_s16le",O+n+".wav"],input=y.astype(np.float32).tobytes(),check=True)
og="opengameart/";rp="rpg-audio/";im="impact-sounds/";sf="sci-fi-sounds/"
mix("swing", L(og+"whoosh-4",.05,.4,.8,sp=1.1,hp=300,lp=7000,fi=.02,fo=.15), L(og+"whoosh-3",1.15,.34,.75,sp=1.35,hp=250,fi=.03,fo=.14), L(rp+"knifeSlice",.08,.3,.35,at=.04,fo=.15))
mix("bow", L(im+"impactWood_light_000",0,.1,.35,sp=1.3,hp=250,fo=.04), L(og+"spring-4",0,.12,.3,sp=.8,hp=300,fo=.08), L(og+"arrow-1",1.02,.42,1,sp=1.2,hp=350,fi=.01,fo=.22,at=.01), L(og+"whoosh-4",.08,.3,.35,sp=1.2,fi=.02,fo=.18,at=.03),drive=2.2)
mix("gun", L(og+"gunshot-4",1.6,.28,1,hp=90,fi=.001,fo=.2), L(og+"gunshot-3",.705,.5,.75,hp=200,fi=.001,fo=.4), L(im+"impactPunch_heavy_001",0,.2,.3),drive=2)
mix("magic", L(og+"portal-3",0,None,.9,fo=.15), L(og+"magic-3",.08,.45,.5,sp=1.2,fi=.01,fo=.25))
mix("hit", L(im+"impactPunch_medium_002",0,.3,.9,fo=.15), L(rp+"chop",0,.15,.6,sp=.9), L(og+"ground_slam-3",0,.18,.4,hp=300,fo=.1),drive=1.8,g=.68)
mix("fire", L("freesound/matchstick-1",.02,.9,.8,sp=.8,fi=.005,fo=.5), L(sf+"thrusterFire_002",.4,.8,.5,hp=150,lp=5000,fi=.04,fo=.6), L(og+"campfire-2",2.5,.7,.35,hp=900,fo=.4,at=.15), L(og+"whoosh-3",1.1,.6,.5,sp=1.3,hp=200,fi=.05,fo=.35),drive=1.6)
mix("ice", L(og+"ice-4",.15,None,1,hp=80,fi=.005,fo=.3), L(im+"impactGlass_medium_001",0,None,.45,hp=700,at=.04), L(im+"impactGlass_light_002",0,None,.4,hp=900,at=.1), L(og+"ice-2",.42,1.0,.5,hp=500,fo=.7,at=.04))
mix("explosion", L(sf+"explosionCrunch_002",0,None,1,fo=1.0), L(og+"gunshot-2",0,.55,.6,sp=.75,fi=.001,fo=.6), L(og+"ground_slam-2",0,None,.5,sp=.8,fo=.2), L(im+"impactSoft_heavy_000",0,None,.6), L(og+"campfire-2",2.5,.9,.12,hp=1200,at=.25,fo=.6),drive=1.8,g=.68)
mix("slash", L(rp+"drawKnife2",.04,None,.8,fo=.15), L(og+"whoosh-3",1.15,.34,.7,sp=1.3,hp=250,fi=.01,fo=.14), L(og+"whoosh-4",.08,.35,.4,sp=1.1,lp=8000,fi=.01,fo=.2), L(im+"impactMetal_light_003",0,None,.35,hp=1500,at=.06,fo=.3))
mix("heal", L(og+"magic-5",.1,1.25,.8,fi=.03,fo=.9), L(og+"chime-1",0,None,.5,fo=.8,at=.08), L(og+"magic-1",.3,1.0,.4,fi=.05,fo=.8))
mix("click", L("interface-sounds/toggle_001",0,None,1,fo=.04),drive=1,g=.6)

# ---- 나머지 소리 (1.22.3). 예고가 있는 스킬은 예고가 끝나는 시각(SkillData 의 delay)에 맞춰 터지게 한다. ----
ig="impact-sounds/impact"; mj="music-jingles/jingles_"; fs="freesound/"
def many(f,ats,gs=None,sps=None,**k): return [L(f,at=a,g=(gs or [1])[i%len(gs or [1])],sp=(sps or [1])[i%len(sps or [1])],**k) for i,a in enumerate(ats)]
def boom(t,g=1,big=1):  # 땅을 때리는 큰 소리
    return [L(ig+"Soft_heavy_003",0,None,.9*g,at=t), L(og+"ground_slam-1",0,None,.8*g,sp=.85/big**.3,at=t,fo=.2), L(ig+"Mining_004",0,.7,.7*g,at=t,fo=.3), L(sf+"explosionCrunch_003",0,.9*big,.45*g,hp=60,at=t,fo=.6)]
def blast(t,g=1,d=.9):  # 터지는 소리
    return [L(sf+"explosionCrunch_002",0,d,.9*g,fo=d*.7,at=t), L(og+"gunshot-2",0,.55,.6*g,sp=.8,fi=.001,fo=.55,at=t), L(ig+"Soft_heavy_000",0,None,.6*g,at=t)]
def rise(t,f=og+"wind-3",g=.5,a=.0,d=.62,**k):  # t 초까지 점점 커지는 소리
    return [L(f,a,d,g,sp=d/t,fo=.03,up=1.5,**k)]

# 공통
mix("crit", L(im+"impactPunch_heavy_000",0,.3,.8,fo=.15), L(rp+"knifeSlice2",0,.3,.6,fo=.2), L(im+"impactMetal_light_001",0,None,.45,hp=900,fo=.2), L(og+"ground_slam-5",0,.25,.6,fo=.12),drive=2,lv=1)
mix("hurt", L(im+"impactPunch_medium_000",0,.25,1,fo=.12), L(rp+"cloth4",.05,.2,.35,fo=.1),drive=1.6,lv=-5)
mix("death", L(im+"impactSoft_heavy_001",0,None,.7), L(rp+"dropLeather",.05,None,.6,at=.05), L(og+"portal-4",0,None,.6,sp=.6,lp=2500,fo=.5,at=.05), L(im+"impactBell_heavy_001",0,1.2,.5,sp=.7,fo=.8),drive=1.6,lv=-1)
mix("level_up", *many(og+"bell-3",[0,.1,.2,.32],[.6,.65,.7,.9],[1,1.26,1.5,2],fo=.4), L(og+"chime-1",.1,None,.5,at=.3,fo=.7), L(og+"magic-5",.1,1,.35,at=.15,fo=.7),lv=0)
mix("buy", L(rp+"handleCoins",.08,.3,.9,fo=.1), L(rp+"handleCoins2",0,None,.6,at=.12), L(og+"ding-1",0,.4,.3,sp=1.3,at=.1,fo=.3),lv=-3)
mix("skill", L("interface-sounds/confirmation_001",0,None,1,fo=.1),drive=1,lv=-4)
mix("respawn", L(og+"magic-1",0,1.4,.7,fi=.1,fo=.9), *many(og+"chime-4",[.25,.4,.55],[.5,.55,.7],[1,1.26,1.5],fo=.5),lv=-1)
mix("minion_up", *many(og+"drum-3",[0,.2,.4],[.7,.7,1],[1.1,1.1,1],fo=.2), L(fs+"trumpet-3",.05,1.0,.35,sp=.8,lp=3500,at=.4,fo=.5),lv=-3)
mix("boss", *many(og+"drum-4",[0,.28,.56],[.7,.8,1],fo=.3), L(og+"sting-2",.05,2.2,.8,at=.56,fo=1.4), L(og+"roar-2",.0,1.6,.6,sp=.8,at=.6,fo=.8), L(im+"impactBell_heavy_000",0,None,.5,sp=.6,at=.56),drive=1.8,lv=2)
mix("victory", L(fs+"trumpet-1",0,None,.9,fo=.3), L(og+"applause-1",1,3.2,.3,fi=.6,fo=1.6,at=.4), *many(og+"bell-3",[0,.15,.3],[.3],[1,1.26,1.5],fo=.5),drive=1.2,lv=0)
mix("defeat", L(mj+"STEEL07",0,None,.9,sp=.72,fo=.5), L(og+"drum-3",0,None,.6,sp=.8), L(im+"impactBell_heavy_001",0,None,.5,sp=.55,at=1.25,fo=1.2), L(og+"wind-2",1.6,2.6,.25,fi=.5,fo=1.5),lv=-2)

# 움직임
mix("dash", L(og+"whoosh-4",.02,.5,.9,sp=1.05,hp=200,fi=.02,fo=.25), L(og+"whoosh-3",.15,.4,.6,sp=1.1,fi=.04,fo=.2), L(rp+"cloth2",0,.3,.4), L(im+"footstep_grass_001",0,None,.35),lv=-2)
mix("roll", L(rp+"cloth1",0,None,.8), L(im+"footstep_concrete_001",0,None,.5,at=.12), L(og+"whoosh-4",.05,.4,.5,fi=.03,fo=.2), L(og+"reload-4",.12,.3,.8,at=.3,fo=.1), L(rp+"metalLatch",0,None,.5,at=.5),lv=-2)
mix("shield_charge", L(og+"whoosh-3",.1,.5,.9,sp=.95,fi=.05,fo=.2), *many(im+"footstep_concrete_000",[0,.13,.26],[.5]), L(ig+"Plate_heavy_001",0,None,.9,at=.34), L(ig+"Punch_heavy_001",0,None,.7,at=.34), L(og+"bell-1",0,.8,.3,at=.36,fo=.6),drive=1.7,lv=-1)
mix("charge", L(og+"roar-5",0,None,.8,sp=.9), *many(im+"footstep_wood_000",[.3,.5,.68,.82],[.5,.6,.7,.8],[.7]), *rise(.95,og+"whoosh-3",.7,.85,.5,lp=3000), *boom(.95,.9),drive=1.8,lv=1,timed=True)
mix("charge_dragon", L(og+"roar-1",0,1.1,.9,sp=.9,fo=.4), *many(og+"ground_slam-4",[.35,.6,.8],[.4,.5,.6],[.8]), *rise(.95,og+"whoosh-3",.6,.85,.5,lp=3000), *boom(.95,.9),drive=1.8,lv=1,timed=True)
mix("leap", L(og+"whoosh-3",.1,.6,.7,sp=.8,fi=.04,fo=.3), L(rp+"cloth1",0,.3,.4), *boom(.6),drive=1.8,lv=1,timed=True)
mix("soar", *many(og+"wing_flap-2",[0,.22],[.9,1],[.75,.8]), L(og+"whoosh-3",.1,.6,.6,sp=.8,fi=.08,fo=.2), L(og+"roar-5",.1,.5,.35,at=.15,fo=.2), *boom(.5,.9),drive=1.8,lv=1,timed=True)
mix("teleport", L(og+"portal-1",0,None,.8,fo=.3), L(fs+"matchstick-1",.02,.5,.6,sp=.9,fo=.4,at=.03), L(og+"whoosh-4",.05,.4,.6,sp=1.2,fo=.2), L(sf+"thrusterFire_002",.4,.5,.35,hp=150,fi=.05,fo=.4,at=.08),lv=-1)
mix("smoke", L(og+"pop-3",0,.15,.8,sp=.8), L(og+"hiss-1",0,.5,.7,sp=.75,fo=.35,at=.02), L(og+"whoosh-4",.05,.4,.5,sp=1.3,fo=.2,at=.05), L(og+"portal-3",0,None,.35,sp=.8,at=.06),lv=-2)
mix("smoke_log", L(og+"pop-3",0,.15,.8,sp=.8), L(og+"hiss-2",0,.45,.6,sp=.8,fo=.35,at=.02), L(ig+"Wood_heavy_003",0,None,.9,at=.16), L(ig+"Wood_medium_001",0,None,.6,at=.3,sp=.9), L(og+"whoosh-4",.05,.35,.5,sp=1.3,fo=.2),lv=-2)
mix("stealth", L(og+"breath-2",0,None,.5,rev=True), L(og+"whoosh-1",.1,1.0,.7,sp=.8,lp=3500,fi=.15,fo=.7), L(og+"portal-4",0,None,.4,sp=.75,lp=1500,fo=.5,rev=True),lv=-5)
mix("wraith", L(og+"wind-3",.25,1.1,.8,sp=1.1,fi=.1,fo=.6), L(og+"zombie-4",0,None,.5,sp=.7,lp=2500,fi=.1,fo=.5), L(og+"breath-1",0,None,.3,sp=.7,at=.1),lv=-3)

# 활, 총, 던지기
mix("arrow", L(og+"spring-4",0,.15,.4,sp=.75,hp=250,fo=.1), L(im+"impactWood_light_000",0,.1,.3,sp=1.2,hp=250), L(og+"arrow-1",1.0,.5,1,sp=1.05,hp=250,fi=.01,fo=.25,at=.01), L(og+"wind-3",.35,.5,.45,hp=150,fi=.03,fo=.35,at=.03), L(og+"whoosh-4",.05,.45,.5,sp=.95,fi=.02,fo=.25,at=.02),drive=2,lv=-1)
mix("trap", L(og+"leaves-1",.05,.45,.7,fo=.2), L(og+"lever-1",0,.5,.6,at=.1,fo=.2), L(rp+"metalLatch",0,None,.9,at=.32), L(og+"twig_snap-1",.1,.2,.4,at=.05),lv=-4)
mix("arrow_rain", *many(og+"spring-4",[0,.05,.1],[.35],[.75,.85,.7],hp=250,d=.15), *many(og+"arrow-1",[.05+.13*i+.05*(i*7%5)/5 for i in range(18)],[.6,.9,.7,1,.55],[1.1,.95,1.25,1.02,1.35],t0=1.0,d=.5,hp=250,fi=.01,fo=.25), *many(ig+"Wood_medium_002",[.45+.21*i for i in range(11)],[.3,.45,.25],[1.2,1,1.4]), L(og+"whoosh-1",0,2.5,.25,fi=.3,fo=1),lv=-1,timed=True)
mix("thorn_rain", L(og+"leaves-5",0,1.3,.6,fi=.2,fo=.1), *rise(1.15,og+"whoosh-1",.6,0,1.0), *[x for i,t in enumerate([1.2,1.24,1.31,1.37,1.45,1.52]) for x in (L(ig+"Wood_heavy_00%d"%(i%5),0,None,.9-.08*i,sp=.9+.07*i,at=t), L(og+"wood_chop-2",0,None,.5,sp=.8+.1*i,at=t))], L(og+"ground_slam-1",0,None,.7,at=1.2),drive=1.8,lv=1,timed=True)
mix("snipe", L(og+"reload-4",.12,.2,.35,fo=.05), L(rp+"metalClick",.2,.15,.3,at=.2), L(og+"gunshot-2",0,.56,.9,sp=.9,fi=.001,fo=.5,at=.4), L(og+"gunshot-4",1.6,.28,1,hp=70,sp=.85,fi=.001,fo=.2,at=.4), L(ig+"Punch_heavy_000",0,None,.5,at=.4), L(og+"arrow-1",1.02,.5,.3,sp=1.3,at=.43,fo=.3),drive=2.2,lv=2,timed=True)
mix("reload", L(og+"reload-1",.1,None,.8), L(og+"reload-4",0,None,.9,at=.18), L(fs+"casing-1",.8,.5,.25,at=.1,fo=.3),lv=-3)
mix("flash", L(rp+"metalClick",.2,.15,.5), *many(ig+"Tin_medium_002",[.18,.33],[.35,.25],[1.3,1.5]), *blast(.5,1,.6), L(og+"bell-1",0,.9,.35,sp=1.4,hp=2500,at=.52,fo=.7),drive=2,lv=1,timed=True)
mix("shuriken", *many(og+"whoosh-4",[0,.07,.14],[.7,.8,.6],[1.5,1.65,1.4],t0=.05,d=.4,hp=500,fo=.2), *many(rp+"knifeSlice",[.02,.09,.16],[.5,.6,.4],[1.3,1.45,1.2],t0=.08,d=.3,fo=.15), L(og+"clang-4",0,.2,.2,sp=1.5,hp=2500),lv=-2)
mix("throw_knife", L(og+"whoosh-4",.05,.4,.8,sp=1.4,hp=400,fo=.2), L(rp+"knifeSlice",.08,.3,.7,sp=1.15,fo=.15), L(rp+"drawKnife1",.05,.2,.4,fo=.1),lv=-2)
mix("poison", L(og+"whoosh-4",.05,.35,.6,sp=1.4,hp=400,fo=.2), L(rp+"knifeSlice",.08,.3,.6,sp=1.1,fo=.15), L(og+"hiss-4",0,.6,.5,fo=.45,at=.1), L(og+"bubbles-3",0,None,.6,at=.14,sp=1.2), L(og+"squish-3",0,None,.4,at=.12),lv=-2)

# 검, 창, 낫, 방패
mix("spin", L(og+"whoosh-3",1.15,.38,.9,sp=1.05,hp=200,fi=.02,fo=.15), L(og+"whoosh-3",.15,.42,.9,sp=1.15,hp=200,fi=.05,fo=.2,at=.18), L(rp+"knifeSlice",.05,.35,.5,at=.05,fo=.15), L(rp+"drawKnife2",.04,None,.35,at=.2,fo=.2),lv=-1)
mix("parry", L(rp+"drawKnife1",.03,None,.8,fo=.1), L(og+"clang-4",0,None,.7,at=.17), L(og+"bell-1",0,.7,.3,sp=1.15,at=.17,fo=.5), L(im+"impactMetal_light_000",0,None,.4,at=.17,hp=800),lv=-2)
mix("shadow_slash", L(og+"portal-3",0,None,.5,sp=.7), *many(rp+"drawKnife2",[.05,.15,.25],[.7,.8,.9],[1.3,1.15,1],t0=.04,fo=.15), *many(og+"whoosh-3",[.04,.14,.24],[.6,.6,.8],[1.6,1.5,1.25],t0=1.15,d=.34,hp=250,fi=.01,fo=.14), L(im+"impactMetal_light_003",0,None,.35,hp=1500,at=.3,fo=.3), L(ig+"Punch_heavy_002",0,None,.6,at=.3),drive=1.7,lv=1)
mix("stab", L(og+"whoosh-4",.08,.3,.8,sp=1.3,fi=.01,fo=.15), L(rp+"knifeSlice2",0,.35,.7,sp=.9,at=.03,fo=.15), L(ig+"Punch_medium_001",0,.3,.7,at=.1,fo=.15), L(im+"impactMetal_medium_000",0,None,.35,at=.1,hp=500),drive=1.7,lv=-1)
mix("execute", L(og+"portal-3",0,None,.6,sp=.8), L(og+"whoosh-4",.08,.3,.7,sp=1.5,at=.06,fo=.15), L(rp+"knifeSlice2",0,.35,.9,sp=.85,at=.14,fo=.15), L(og+"squish-2",0,.35,.6,at=.17,fo=.2), L(ig+"Punch_heavy_001",0,None,.9,at=.15), L(og+"ground_slam-5",0,.25,.5,at=.15,fo=.15),drive=1.9,lv=1)
mix("tail", L(og+"whoosh-3",.05,.55,.9,sp=.75,fi=.05,fo=.15), L(og+"whip-1",.02,.4,.6,sp=.75,at=.25,fo=.2), *boom(.32,.6,.6),drive=1.7,lv=0)
mix("scythe", L(og+"whoosh-3",.1,.55,1,sp=.85,fi=.05,fo=.25), L(rp+"knifeSlice",.05,.4,.7,sp=.8,at=.12,fo=.2), L(rp+"drawKnife2",.04,None,.5,sp=.8,at=.15,fo=.25), L(og+"wind-3",.4,.5,.3,fi=.1,fo=.3,at=.05),lv=0)
mix("scythe_storm", *[x for i in range(6) for x in (L(og+"whoosh-3",[.1,1.15][i%2],.5,.9 if i<5 else .7,sp=[.9,1][i%2],fi=.05,fo=.25,at=.5*i+.02), L(rp+"knifeSlice",.05,.35,.5,sp=.85+.05*(i%3),at=.5*i+.1,fo=.2))], L(og+"wind-1",1.4,3.2,.5,fi=.3,fo=.8), L(og+"zombie-2",0,None,.2,sp=.55,lp=1500,at=.2,fo=.8),lv=0,timed=True)
mix("shield", L(sf+"forceField_002",0,None,.6,sp=1.3,fo=.2), L(og+"chime-4",0,.9,.6,sp=1.3,fo=.6,at=.03), L(og+"magic-2",.1,.8,.5,sp=1.1,fi=.03,fo=.5), L(im+"impactGlass_light_001",0,None,.25,hp=1200,at=.05),lv=-2)
mix("scales", *many(im+"impactMetal_light_002",[0,.05,.1,.15,.2],[.4,.5,.5,.6,.6],[.8,.9,.85,1,.95],hp=400,fo=.1), L(ig+"Plate_heavy_003",0,None,.9,at=.22), L(og+"roar-4",0,.5,.35,at=.05,fo=.3), L(sf+"forceField_000",0,None,.4,sp=1.2,at=.1),lv=-2)
mix("stone", *many(ig+"Mining_001",[0,.09,.17,.27],[.6,.7,.8,1],[1.2,1.05,1.1,.85],d=.4,fo=.2), *many(og+"ground_slam-3",[.02,.12,.28],[.4,.5,.7],[1.1,.9,.8]), L(og+"ground_slam-2",0,None,.4,sp=.7,at=.27),drive=1.7,lv=-1)
mix("taunt", L(ig+"Plate_heavy_000",0,None,.9), L(og+"clang-1",0,1.2,.8,sp=1.1,fo=.8), L(ig+"Punch_heavy_003",0,None,.7), L(og+"ground_slam-4",0,None,.5,at=.02), L(og+"bell-1",0,.8,.2,at=.02,fo=.6),drive=1.8,lv=0)

# 주먹과 기
mix("punch", L(og+"whoosh-4",.1,.18,.5,sp=1.7,fi=.01,fo=.08), L(ig+"Punch_heavy_002",0,None,1,at=.05), L(og+"slap-1",0,.2,.4,sp=.85,at=.05,fo=.12), L(og+"ground_slam-3",0,.15,.4,at=.05,fo=.1),drive=2,lv=0)
mix("punch_heavy", L(og+"whoosh-3",.2,.3,.7,sp=1.3,fi=.02,fo=.1), L(ig+"Punch_heavy_000",0,None,1,sp=.85,at=.14), L(og+"ground_slam-1",0,None,.7,at=.14,fo=.2), L(rp+"cloth4",0,None,.3), L(og+"slap-1",0,.25,.35,sp=.7,at=.14),drive=2,lv=1)
mix("palm", L(sf+"forceField_001",.1,.5,.7,sp=1.5,fo=.3), L(ig+"Punch_heavy_001",0,None,.9,at=.06), L(og+"slap-1",0,.25,.6,at=.06), L(og+"whoosh-4",.08,.5,.6,sp=.8,at=.08,fo=.3), L(sf+"lowFrequency_explosion_001",.05,.4,.5,at=.06,fo=.25),drive=1.9,lv=1)
mix("flurry", *[x for i in range(5) for x in (L(og+"whoosh-4",.1,.18,.45,sp=1.5+.1*(i%3),at=.3*i,fo=.08), L(ig+"Punch_medium_00%d"%i if i<4 else ig+"Punch_heavy_002",0,.3,.8+.05*i,sp=[1,1.12,.95,1.08,.9][i],at=.3*i+.04,fo=.12), L(og+"slap-1",0,.15,.3,sp=1+.08*i,at=.3*i+.04,fo=.08))],drive=1.9,lv=0,timed=True)
mix("slam", L(og+"whoosh-3",.2,.3,.5,sp=1.2,fi=.02,fo=.1), *boom(.12),drive=1.9,lv=2)
mix("boss_slam", *rise(1.1,og+"wind-3",.5,0,.62), L(og+"roar-4",0,None,.6,sp=.75), *boom(1.13,1,1.3),drive=1.9,lv=3,timed=True)
mix("golem_slam", *rise(.78,og+"wind-3",.35,0,.62), *many(ig+"Mining_002",[0,.25,.5],[.3,.35,.4],[1.2,1.1,1],d=.3,fo=.15), *boom(.8,1),drive=1.9,lv=2,timed=True)
mix("quake", L(og+"ground_slam-1",0,None,.5), L(sf+"lowFrequency_explosion_000",.1,1.2,.5,fo=.8), *many(ig+"Mining_003",[.05,.15,.25,.34],[.4,.5,.6,.7],[1.1,1.2,1,.9],d=.35,fo=.15), *boom(.42,.9), *many(og+"ground_slam-5",[.6,.75,.95],[.3,.2,.15],[.8,1,.9]),drive=1.8,lv=1,timed=True)
mix("ki_wave", L(og+"portal-4",0,None,.7,sp=1.2,fo=.3), L(sf+"laserLarge_002",0,.6,.45,sp=.8,lp=3000,fo=.4), L(og+"whoosh-3",.15,.5,.7,sp=.95,fi=.02,fo=.3), L(sf+"forceField_003",.08,.5,.5,fo=.3),drive=1.6,lv=-1)
mix("ki_charge", L(sf+"forceField_003",0,None,.6,sp=.8,rev=True), L(og+"magic-4",0,1.2,.7,sp=.9,fi=.1,fo=.4), L(og+"wind-3",0,1.1,.6,fi=.1,fo=.4), L(og+"chime-4",0,.8,.4,at=.75,fo=.6), L(og+"portal-4",0,None,.5,at=.72,fo=.4),lv=-2)
mix("ki_blast", L(og+"magic-4",0,.75,.5,sp=.85,up=1.5,fo=.03), L(sf+"forceField_001",0,.9,.5,sp=1,rev=True,up=1), *blast(.9,1,1.1), L(sf+"laserLarge_001",0,None,.7,sp=.5,at=.9,fo=.6), L(og+"portal-4",0,None,.7,sp=.7,at=.9,fo=.5), L(og+"whoosh-3",.1,.8,.6,sp=.6,at=.9,fi=.02,fo=.7),drive=1.8,lv=3,timed=True)

# 불, 폭발
fire1=lambda t,g=1,d=.8:[L(sf+"thrusterFire_002",.4,d,.6*g,hp=150,lp=5000,fi=.04,fo=d*.6,at=t), L(fs+"matchstick-1",.02,.7,.6*g,sp=.75,fi=.005,fo=.5,at=t), L(og+"campfire-2",2.5,d,.3*g,hp=900,fo=d*.5,at=t+.1)]
mix("breath", L(og+"roar-4",0,None,.7,sp=.85), *fire1(.1,1,1.3), L(og+"whoosh-3",1.1,.9,.6,sp=.8,hp=150,fi=.1,fo=.6,at=.1), L(sf+"thrusterFire_001",.5,1.4,.5,hp=100,lp=2500,fi=.1,fo=.8,at=.1),drive=1.7,lv=1)
mix("pillar", *rise(.55,og+"wind-3",.5,0,.62), L(fs+"matchstick-1",.02,.4,.3,fo=.2), *fire1(.58,1,1.4), L(og+"ground_slam-1",0,None,.7,at=.6), L(og+"whoosh-3",.1,.9,.8,sp=.7,at=.58,fi=.03,fo=.6),drive=1.7,lv=1,timed=True)
mix("meteor", L(og+"whoosh-3",.0,.45,.6,sp=.42,up=1.6,fo=.03), L(sf+"thrusterFire_002",.4,1.1,.5,hp=120,up=1.4,fo=.03), *blast(1.1,1.0,1.2), *boom(1.1,.8,1.3), *fire1(1.15,.5,1),drive=1.9,lv=4,timed=True)
mix("fire_rain", L(og+"roar-4",0,None,.4,sp=.8), L(og+"whoosh-3",.0,.48,.6,sp=.41,up=1.6,fo=.03), L(sf+"thrusterFire_002",.4,1.18,.45,hp=120,up=1.4,fo=.03), *[x for i,t in enumerate([1.2,1.25,1.32,1.38]) for x in (L(sf+"explosionCrunch_00%d"%[2,0,2,3][i],0,.9,.8-.12*i,sp=[1,1.15,.9,1][i],at=t,fo=.6), L(ig+"Soft_heavy_00%d"%i,0,None,.5,at=t))], *fire1(1.25,.5,1),drive=1.9,lv=3,timed=True)
mix("burst", *many(og+"drum-1",[0,.33,.66],[.35,.4,.45],[1.2]), *rise(1.0,og+"portal-4",.45,0,.5,lp=2500), *blast(1.0,1,1.0),drive=1.8,lv=2,timed=True)
mix("rocket", L(og+"pop-3",0,.15,.6,sp=.7), L(fs+"firework-4",.0,.5,.5,fo=.2), L(sf+"thrusterFire_004",.4,.8,.8,hp=180,fi=.02,fo=.6,at=.03), L(og+"whoosh-3",.1,.6,.8,sp=.9,fi=.03,fo=.35,at=.03), L(ig+"Plate_medium_003",0,None,.35),drive=1.7,lv=0)
mix("bombard", *many(sf+"computerNoise_000",[0],[.25],[1],d=.3,fo=.1), L(og+"whoosh-3",.0,.45,.5,sp=.47,up=1.6,fo=.03), L(og+"steam_whistle-1",.3,1.0,.25,sp=1.6,lp=4000,up=1,fo=.05,at=.3), *blast(1.0,1,1), *blast(1.14,.8,.9), *blast(1.3,.85,1.1),drive=1.8,lv=3,timed=True)

# 얼음
glass=lambda t,g=1:[L(ig+"Glass_medium_001",0,None,.6*g,hp=500,at=t), L(ig+"Glass_light_002",0,None,.5*g,hp=900,at=t+.05), L(ig+"Glass_medium_003",0,None,.4*g,hp=700,at=t+.11,sp=1.1), L(og+"ice-4",.15,None,.9*g,hp=80,fi=.005,fo=.3,at=t)]
mix("freeze", L(og+"ice-1",.1,.7,.5,sp=.9,hp=120,up=1,fo=.05), *rise(.8,og+"wind-3",.5,0,.62), *glass(.8), L(og+"ground_slam-1",0,None,.6,at=.8), L(og+"ice-2",.42,1.1,.6,sp=.8,at=.82,fo=.8),drive=1.6,lv=2,timed=True)
mix("ice_wall", *many(og+"ice-4",[0,.1,.2],[.7,.8,1],[1.1,1,.85],t0=.15,hp=80,fo=.3), *many(ig+"Mining_000",[0,.1,.22],[.5,.6,.8],[1.1,1,.8],d=.4,fo=.2), L(ig+"Glass_medium_000",0,None,.5,hp=600,at=.22),drive=1.6,lv=0)
mix("frost", L(og+"wind-3",.25,1.2,.7,hp=150,fi=.1,fo=.7), L(og+"ice-2",.3,1.2,.8,hp=300,fo=.7,at=.15), *many(ig+"Glass_light_000",[.2,.38,.52,.75],[.3,.35,.25,.2],[1.2,1.4,1.1,1.5],hp=1200),lv=-2)
mix("ice_shards", *many(ig+"Glass_light_003",[.1,.35,.6,.85,1.1,1.35],[.3,.35,.4,.45,.5,.5],[1,1.1,1.2,1.3,1.4,1.5],hp=900), *rise(1.58,og+"wind-3",.45,0,.62,hp=150), L(og+"magic-5",.1,1.2,.3,sp=.8,fi=.2,fo=.3), *glass(1.6), L(ig+"Mining_000",0,.5,.7,at=1.6),drive=1.6,lv=2,timed=True)
mix("ice_prison", L(og+"ice-3",0,None,.5,sp=.75,up=1), *rise(1.28,og+"wind-3",.5,0,.62,hp=100), *glass(1.3), L(ig+"Metal_heavy_001",0,None,.4,at=1.3), L(og+"ground_slam-1",0,None,.5,at=1.3),drive=1.6,lv=2,timed=True)
mix("blizzard", L(og+"wind-2",.0,2.6,.9,hp=120,up=.8,fo=.1), L(og+"wind-4",2,2.6,.5,hp=300,up=.7,fo=.1), *many(ig+"Glass_light_001",[.5,1.0,1.5,1.9,2.2],[.2,.25,.3,.35,.4],[1.1,1.3,1.2,1.4,1.5],hp=1200), *glass(2.6,1.1), *boom(2.6,.6), L(og+"wind-3",.45,1,.7,at=2.6,fo=.8),drive=1.6,lv=3,timed=True)
mix("ice_beam", *rise(1.58,og+"magic-4",.5,0,.9), L(og+"ice-1",0,.9,.4,sp=.6,up=1), *glass(1.6,.7), L(sf+"engineCircular_003",.2,3.9,.45,hp=250,lp=5000,fi=.08,fo=.5,at=1.6), L(og+"electric-1",.2,3.8,.35,hp=500,fi=.05,fo=.5,at=1.6), L(og+"wind-4",3,3.8,.5,hp=300,fi=.1,fo=.6,at=1.6),drive=1.4,lv=-1,timed=True)

# 빛, 치유, 시간
mix("holy", L(og+"bell-5",.2,None,.35,sp=.8,fo=.4), *many(og+"chime-4",[0,.08,.16,.26],[.6,.6,.6,.8],[.75,.94,1.12,1.5],fo=.6), L(og+"magic-1",.2,1.5,.6,fi=.08,fo=.9), L(im+"impactBell_heavy_000",0,None,.3,sp=1.5),lv=0)
mix("holy_bolt", L(og+"chime-4",0,.7,.7,sp=1.5,fo=.5), L(og+"magic-2",.2,.6,.6,sp=1.3,fi=.01,fo=.35), L(og+"whoosh-4",.05,.4,.5,sp=1.2,fo=.2),lv=-2)
mix("revive", L(og+"magic-1",0,None,.7,sp=.85,fi=.15,fo=.9), *many(og+"bell-3",[.1,.28,.46,.64,.9],[.4,.45,.5,.55,.7],[.75,.94,1.12,1.5,1.89],fo=.5), *many(og+"chime-1",[.64,.95],[.4,.6],[1,1.26],fo=.8), L(im+"impactBell_heavy_000",0,None,.5,sp=.9,at=.9),lv=1)
mix("time_bolt", L(og+"clock_tick-3",0,None,.9,sp=.9), L(og+"clock_tick-4",0,None,.9,at=.16), L(og+"portal-4",0,None,.6,sp=1.1,at=.03,fo=.3), L(og+"magic-3",.08,.6,.4,sp=.8,at=.05,fo=.4),lv=-2)
mix("time_field", *many(og+"clock_tick-3",[0,.22,.5,.84,1.24],[1,.9,.8,.7,.6],[1.1,1,.9,.8,.7]), L(og+"magic-4",.2,1.4,.5,sp=.7,fi=.1,fo=.9), L(sf+"forceField_002",0,None,.5,sp=.6,fo=.6),lv=-2)
mix("rewind", *many(og+"clock_tick-4",[0,.13,.24,.33,.4,.46,.51],[.4,.5,.6,.6,.7,.7,.7],[1,1.05,1.1,1.2,1.3,1.4,1.5]), L(og+"magic-5",0,1.1,.7,sp=1.3,rev=True,up=.5,fo=.03), L(og+"chime-1",0,.9,.5,rev=True,sp=1.2,fo=.03), L(og+"portal-1",0,None,.6,at=.72,fo=.3),lv=-1)
mix("time_reverse", *many(og+"clock_tick-3",[0,.25,.5,.75],[.9],[.9]), L(im+"impactBell_heavy_001",0,None,.6,sp=1.1), L(og+"magic-1",0,None,.6,sp=.9,rev=True,fi=.1,fo=.2), *many(og+"chime-4",[.8,.95,1.1],[.5,.5,.6],[.75,.94,1.12],fo=.6),lv=0)

# 노래와 별
pz=mj+"PIZZI16"; st=mj+"STEEL16"
mix("note", L(pz,0,.135,.9,sp=1.5,fo=.06), L(st,0,.13,.6,sp=1.5,fo=.06), L(og+"ding-1",0,.5,.5,sp=1.5,at=.02,fo=.35), L(og+"whoosh-4",.05,.35,.25,sp=1.3,fo=.2),drive=1.1,lv=-2)
mix("song", *many(pz,[0,.13,.26,.42],[.8],[1,1.26,1.5,2],d=.135,fo=.05), *many(st,[0,.13,.26,.42],[.5,.5,.5,.7],[1,1.26,1.5,2],d=.13,fo=.05), L(og+"chime-4",0,.9,.35,at=.42,fo=.6),drive=1.1,lv=-2)
mix("discord", *many(pz,[0,.0,.02,.1,.1],[.8],[1,1.06,1.42,.94,1.5],d=.135,fo=.05), *many(mj+"SAX16",[.0,.01],[.5,.5],[.9,.96],d=.3,fo=.1), L(og+"sting-3",.55,.8,.7,sp=1.1,fi=.02,fo=.5,at=.05), L(og+"clang-4",0,None,.3,sp=.8),drive=2,lv=0)
mix("encore", *many(st,[0,0,0,.18,.18,.18],[.6],[1,1.26,1.5,1.33,1.68,2],d=.13,fo=.05), *many(mj+"STEEL16",[.36,.36,.36],[.6,.55,.6],[1.5,1.89,2.25],t0=0,d=.13,fo=.05), *many(og+"chime-4",[.36,.36,.36],[.5,.45,.45],[.75,.94,1.12],fo=.6), L(og+"drum-1",0,None,.5), L(og+"drum-2",0,None,.5,at=.18), L(og+"drum-4",0,None,.7,at=.36), L(og+"crowd-1",2,1.8,.3,fi=.2,fo=1,at=.36), L(fs+"tambourine-1",0,None,.4,at=.36),drive=1.3,lv=1)
mix("star", *many(og+"chime-4",[0,.07],[.6,.7],[1.5,1.89],fo=.4,d=.6), L(og+"whoosh-4",.05,.45,.6,sp=1.1,fo=.25), L(fs+"tambourine-2",0,None,.25),lv=-2)
mix("star_rain", *many(og+"chime-4",[0,.14,.28,.42,.56],[.3,.35,.4,.45,.5],[2.25,2,1.68,1.5,1.26],d=.5,fo=.3), *rise(.78,og+"whoosh-1",.5,0,.9), *[x for i in range(5) for x in (L(og+"bell-5",.2,.6,.5,sp=1+.1*i,at=.8+.07*i,fo=.4), L(ig+"Soft_heavy_00%d"%i,0,None,.8-.08*i,at=.8+.07*i), L(ig+"Glass_light_00%d"%i,0,None,.5,hp=800,at=.8+.07*i))], L(sf+"explosionCrunch_002",0,.7,.5,at=.8,fo=.5), L(og+"chime-1",0,None,.5,at=.85,fo=.8),drive=1.6,lv=2,timed=True)
mix("ribbon", L(og+"whip-1",.02,.35,.8,sp=1.25,fo=.2), L(rp+"cloth3",.05,None,.6,sp=1.3), L(og+"chime-4",0,.6,.5,sp=1.68,at=.12,fo=.4), L(rp+"beltHandle2",.15,None,.3,at=.15),lv=-1)
mix("ribbon_link", L(rp+"cloth3",.05,None,.5,sp=1.4), L(og+"whoosh-4",.05,.4,.45,sp=1.2,fo=.2), *many(og+"chime-4",[.08,.2,.32],[.6,.6,.7],[1.12,1.5,1.89],d=.8,fo=.5),lv=-3)

# 어둠, 소환, 공허
mix("dark", L(og+"portal-4",0,None,.8,sp=.6,fo=.5), L(og+"zombie-4",0,None,.5,sp=.65,lp=2500,fi=.05,fo=.5), L(og+"magic-4",.2,1.1,.5,sp=.6,lp=3000,fi=.1,fo=.8), L(im+"impactBell_heavy_001",0,.9,.3,sp=.6,fo=.6),drive=1.6,lv=-1)
mix("soul_chain", L(og+"chain-2",0,None,.8,sp=.9), L(og+"chain-3",0,None,.7,sp=.9,at=.2), L(og+"portal-4",0,None,.6,sp=.65,fo=.4), L(og+"zombie-3",0,.6,.35,sp=.7,lp=2000,at=.1,fo=.4),drive=1.5,lv=-1)
mix("summon", L(og+"portal-4",0,None,.6,sp=.55,fo=.5), *many(ig+"Mining_003",[.15,.3,.42,.55],[.5,.6,.7,.9],[1.2,1.1,1,.8],d=.4,fo=.2), *many(og+"wood_chop-2",[.18,.27,.36,.46,.56],[.5],[.9,1.1,.8,1,.7]), *boom(.6,.7), L(og+"roar-4",0,None,.5,sp=.7,at=.55),drive=1.7,lv=0)
mix("bones", *many(og+"wood_chop-2",[.05,.12,.17,.25,.3,.38,.47],[.6,.5,.7,.5,.7,.6,.8],[1.3,1.1,1.5,1.2,1.4,1,1.15]), *many(ig+"Wood_light_002",[.08,.2,.33,.42],[.5],[1.2,1.5,1.1,1.3]), L(og+"portal-4",0,None,.6,sp=.7,fo=.4), L(og+"zombie-2",.1,.8,.4,sp=.85,at=.2,fo=.4),lv=-1)
mix("bone_cage", *rise(.68,og+"portal-4",.5,0,.5,lp=2500), *many(og+"wood_chop-2",[.1,.3,.5],[.3],[1.2,1.3,1.4]), *many(ig+"Wood_heavy_001",[.7,.75,.81,.87],[.9,.8,.7,.7],[1,1.1,1.2,.9]), *many(og+"wood_chop-4",[.7,.76,.83],[.6],[.9,1.1,1]), L(og+"ground_slam-1",0,None,.7,at=.7),drive=1.8,lv=0,timed=True)
mix("roar", L(og+"roar-1",0,None,1,sp=.85,fo=.6), L(og+"roar-3",.1,2.0,.8,sp=.9,fo=.9), L(og+"thunder-1",.55,1.8,.3,fi=.1,fo=1.2),drive=2,lv=2)
mix("gaze", L(og+"heartbeat-2",0,.6,.5,sp=1,hp=60), L(og+"sting-4",0,1.55,.6,sp=.95,up=.8,fo=.05), L(og+"magic-4",0,1.2,.4,sp=.75,up=1,fo=.03), L(og+"sting-3",.5,1.2,.7,at=1.58,fi=.005,fo=.9), L(og+"portal-4",0,None,.6,sp=.6,at=1.6,fo=.5), *blast(1.6,.4,.6),drive=1.7,lv=2,timed=True)
mix("mirror", L(og+"portal-1",0,None,.6,sp=.6,fo=.4), *glass(.05,.9), L(og+"portal-1",0,None,.5,sp=.5,rev=True,at=.3,fo=.03), L(og+"zombie-4",0,None,.4,sp=.5,lp=1800,at=.1,fo=.6), L(og+"portal-4",0,None,.8,sp=.6,at=1.4,fo=.4), L(og+"ground_slam-1",0,None,.6,at=1.4),drive=1.6,lv=1,timed=True)
def beam(t):
    return [*rise(t-.02,sf+"forceField_002",.6,0,.4), L(og+"electric-1",.2,t,.35,hp=500,up=1.3,fo=.03), L(sf+"laserLarge_001",0,None,.9,sp=.5,at=t,fo=.6), L(sf+"laserLarge_003",0,None,.7,sp=.7,at=t,fo=.4), L(og+"electric-1",1.2,.9,.5,hp=300,at=t,fo=.7), *blast(t,.6,.9)]
mix("laser",*beam(1.1),drive=1.8,lv=3,timed=True)
mix("mirror_laser",*beam(1.2),L(ig+"Glass_medium_002",0,None,.5,hp=600,at=1.2),drive=1.8,lv=2,timed=True)
mix("void_pull", L(og+"wind-2",.9,1.5,.8,up=1.2,fo=.05), L(og+"portal-4",0,None,.7,sp=.4,rev=True,up=.6,fo=.05), L(og+"whoosh-3",.1,.6,.8,sp=.7,rev=True,at=1.0), L(og+"portal-4",0,None,.7,sp=.6,at=1.5,fo=.5), L(sf+"forceField_001",0,None,.5,sp=.9,rev=True,at=1.4,fo=.03), *blast(2.4,1,1.1), L(og+"portal-4",0,None,.6,sp=.5,at=2.4,fo=.6),drive=1.8,lv=2,timed=True)
mix("void_rain", L(og+"portal-4",0,None,.5,sp=.55,fo=.3), L(og+"whoosh-3",.0,.45,.6,sp=.42,lp=3500,up=1.6,fo=.03), *[x for i,t in enumerate([1.1,1.16,1.24]) for x in (L(og+"portal-4",0,None,.8-.1*i,sp=.6+.08*i,at=t,fo=.4), L(ig+"Soft_heavy_00%d"%i,0,None,.8,at=t), L(og+"squish-3",0,None,.35,sp=.6,at=t))], L(sf+"explosionCrunch_003",0,1,.5,at=1.1,fo=.7),drive=1.8,lv=2,timed=True)

# 작살과 기계
mix("harpoon", L(og+"spring-4",0,.15,.4,sp=.6), L(og+"arrow-1",1.02,.45,.9,sp=.8,hp=150,at=.02,fo=.2), L(og+"chain-3",0,None,.9,at=.06), L(og+"chain-4",0,None,.6,at=.28,sp=.9), L(og+"whoosh-3",.2,.4,.6,sp=1,fo=.2),drive=1.5,lv=0)
mix("harpoon_big", L(og+"whoosh-3",.05,.6,1,sp=.7,fi=.04,fo=.3), L(ig+"Plate_heavy_004",0,None,.7), L(og+"chain-3",0,None,.9,sp=.75,at=.05), L(og+"chain-2",0,None,.8,sp=.7,at=.4), L(og+"splash-1",.05,.6,.4,sp=.7,fo=.4), L(og+"ground_slam-4",0,None,.6,sp=.8),drive=1.7,lv=1)
mix("anchor", L(og+"chain-4",0,None,.7), L(ig+"Plate_heavy_001",0,None,1,sp=.75,at=.12), L(og+"clang-3",0,1.1,.6,sp=.9,at=.12,fo=.8), *boom(.12,.8), L(og+"chain-2",0,None,.6,at=.25),drive=1.8,lv=1)
mix("chain_spin", L(og+"whoosh-3",1.15,.4,.9,sp=.9,hp=150,fi=.04,fo=.15), L(og+"whoosh-3",.15,.45,.9,sp=1,hp=150,fi=.05,fo=.2,at=.28), L(og+"chain-2",0,None,.8,sp=1.05), L(og+"chain-2",0,None,.8,sp=1.2,at=.26), L(og+"chain-4",0,None,.5,at=.5),lv=0)
mix("turret", *many(og+"hammer-3",[0,.11,.22],[.6],[1,1.1,.95]), L(og+"wrench-2",1.0,.4,.5,at=.25,fo=.1), L(rp+"metalLatch",0,None,.9,at=.5), L(sf+"doorClose_001",0,.5,.5,at=.2,fo=.2), L("digital-audio/powerUp9",0,None,.25,at=.6,sp=.8,lp=5000),lv=-2)
mix("drone", L(og+"wrench-2",1.0,.35,.6,fo=.1), L(og+"clang-4",0,None,.4,sp=1.2,at=.2), L(sf+"engineCircular_003",.2,1,.45,sp=1.4,fi=.1,fo=.5,at=.1), L("digital-audio/powerUp4",0,None,.3,at=.25,sp=.9,lp=5000), L(sf+"forceField_002",0,None,.35,sp=1.4,at=.35),lv=-3)
