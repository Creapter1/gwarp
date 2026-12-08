# python3 mkheavy.py N -> heavy.sb3: N sprites, 3 noisy 480x360 PNG costumes each (big project like the owner's 88 MB game)
from sbgen import *
import sys,io,hashlib,numpy as np
from PIL import Image
N=int(sys.argv[1]) if len(sys.argv)>1 else 40
files={};T=[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True)]
rng=np.random.default_rng(1)
def png(seed):
    a=rng.integers(0,255,(360,480,4),dtype=np.uint8);a[...,3]=255;b=io.BytesIO();Image.fromarray(a,'RGBA').save(b,'PNG',compress_level=1);d=b.getvalue();h=hashlib.md5(d).hexdigest();files[h+'.png']=d
    return {"name":"c%d"%seed,"assetId":h,"md5ext":h+".png","dataFormat":"png","bitmapResolution":2,"rotationCenterX":240,"rotationCenterY":180}
for i in range(N):
    a=Sprite();a.chain([FLAG,R('motion_turnright',{'DEGREES':15})])
    T.append(target('S%d'%i,a.B,[png(i*3+k) for k in range(3)],order=i+1))
save('heavy.sb3',T,files);import os;print(os.path.getsize('heavy.sb3')/1e6,'MB')
