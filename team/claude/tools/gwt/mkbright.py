# Episode 5.3 (Claude): picture test for the brightness effect: sprites with a detailed costume at different sizes and brightness values.
# python3 mkbright.py -> bright.sb3 ; then node /home/claude/ref/pic.js bright.sb3 1500 <app> <out> and compare with Scratch's picture.
from sbgen import *
files={}
SVG='''<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90" viewBox="0 0 120 90"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3b30"/><stop offset=".5" stop-color="#ffd60a"/><stop offset="1" stop-color="#0a84ff"/></linearGradient></defs><rect x="2" y="2" width="116" height="86" rx="14" fill="url(#g)" stroke="#202020" stroke-width="3"/><circle cx="35" cy="40" r="14" fill="#fff"/><circle cx="85" cy="40" r="14" fill="#1c1c1e"/><path d="M20 70 Q60 95 100 70" stroke="#34c759" stroke-width="6" fill="none"/></svg>'''
sp=[]
for i,(x,y,size,br) in enumerate([(-150,90,100,-60),(0,90,100,-20),(150,90,100,40),(-150,-60,50,-60),(0,-60,180,-30),(150,-60,70,75)]):
    s=Sprite(); s.chain([FLAG,R('looks_seteffectto',{'VALUE':br},{'EFFECT':'BRIGHTNESS'})],None,0)
    sp.append(target('S%d'%i,s.B,[costume(files,'c',SVG,60,45)],order=i+1,x=x,y=y,size=size))
save('bright.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True)]+sp,files,ext=[],broadcasts=[])
print('wrote bright.sb3')
