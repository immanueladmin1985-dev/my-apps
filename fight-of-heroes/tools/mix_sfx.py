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
def L(f,t0=0,d=None,g=1,sp=1,hp=0,lp=0,fi=.002,fo=.05,at=0):
    x=rd(f)[int(t0*SR):]; x=x[:int(d*SR)] if d else x
    if sp!=1: x=np.interp(np.arange(0,len(x)-1,sp),np.arange(len(x)),x)
    x=filt(x,hp,lp); x=x/(np.abs(x).max()+1e-9)*g
    a,b=int(fi*SR),min(int(fo*SR),len(x)); x[:a]*=np.linspace(0,1,a); x[len(x)-b:]*=np.linspace(1,0,b)**1.5
    return np.concatenate([np.zeros(int(at*SR)),x])
def mix(n,*ls,drive=1.4,g=0.8):
    y=np.zeros(max(map(len,ls)))
    for l in ls: y[:len(l)]+=l
    y=filt(y,hp=45); y=np.tanh(y/np.abs(y).max()*drive); y=y/np.abs(y).max()*g
    k=np.nonzero(np.abs(y)>.005*g)[0]; y=y[max(0,k[0]-40):k[-1]+1]; z=min(int(.01*SR),len(y)//2); y[-z:]*=np.linspace(1,0,z)
    subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-c:a","pcm_s16le",O+n+".wav"],input=y.astype(np.float32).tobytes(),check=True)
og="opengameart/";rp="rpg-audio/";im="impact-sounds/";sf="sci-fi-sounds/"
mix("swing", L(og+"whoosh-4",.05,.4,.8,sp=1.1,hp=300,lp=7000,fi=.02,fo=.15), L(og+"whoosh-3",1.15,.34,.75,sp=1.35,hp=250,fi=.03,fo=.14), L(rp+"knifeSlice",.08,.3,.35,at=.04,fo=.15))
mix("bow", L(im+"impactWood_light_000",0,.1,.35,sp=1.3,hp=250,fo=.04), L(og+"spring-4",0,.12,.3,sp=.8,hp=300,fo=.08), L(og+"arrow-1",1.02,.42,1,sp=1.2,hp=350,fi=.01,fo=.22,at=.01), L(og+"whoosh-4",.08,.3,.35,sp=1.2,fi=.02,fo=.18,at=.03),drive=2.2)
mix("gun", L(og+"gunshot-4",1.6,.28,1,hp=90,fi=.001,fo=.2), L(og+"gunshot-3",.705,.5,.75,hp=200,fi=.001,fo=.4), L(im+"impactPunch_heavy_001",0,.2,.3),drive=2)
mix("magic", L(og+"portal-3",0,None,.9,fo=.15), L(og+"magic-3",.08,.45,.5,sp=1.2,fi=.01,fo=.25))
mix("hit", L(im+"impactPunch_medium_002",0,.3,.9,fo=.15), L(rp+"chop",0,.15,.6,sp=.9), L(og+"ground_slam-3",0,.18,.4,hp=300,fo=.1),drive=1.8,g=.68)
mix("fire", L("freesound/matchstick-1",.02,.9,.8,sp=.8,fi=.005,fo=.5), L(sf+"thrusterFire_002",.4,.8,.5,hp=150,lp=5000,fi=.04,fo=.6), L(og+"campfire-2",2.5,.7,.35,hp=900,fo=.4,at=.15), L(og+"whoosh-3",1.1,.6,.5,sp=1.3,hp=200,fi=.05,fo=.35),drive=1.6)
mix("ice", L(og+"ice-4",.15,None,1,hp=80,fi=.005,fo=.3), L(im+"impactGlass_medium_001",0,None,.45,hp=700,at=.04), L(im+"impactGlass_light_002",0,None,.4,hp=900,at=.1), L(og+"ice-2",.42,1.0,.5,hp=500,fo=.7,at=.04))
mix("explosion", L(sf+"explosionCrunch_002",0,None,1,fo=1.0), L(og+"gunshot-2",0,.9,.6,sp=.75,fi=.001,fo=.9), L(og+"ground_slam-2",0,None,.5,sp=.8,fo=.2), L(im+"impactSoft_heavy_000",0,None,.6), L(og+"campfire-2",2.5,.9,.12,hp=1200,at=.25,fo=.6),drive=1.8,g=.68)
mix("slash", L(rp+"drawKnife2",.04,None,.8,fo=.15), L(og+"whoosh-3",1.15,.34,.7,sp=1.3,hp=250,fi=.01,fo=.14), L(og+"whoosh-4",.08,.35,.4,sp=1.1,lp=8000,fi=.01,fo=.2), L(im+"impactMetal_light_003",0,None,.35,hp=1500,at=.06,fo=.3))
mix("heal", L(og+"magic-5",.1,1.25,.8,fi=.03,fo=.9), L(og+"chime-1",0,None,.5,fo=.8,at=.08), L(og+"magic-1",.3,1.0,.4,fi=.05,fo=.8))
mix("click", L("interface-sounds/toggle_001",0,None,1,fo=.04),drive=1,g=.6)
