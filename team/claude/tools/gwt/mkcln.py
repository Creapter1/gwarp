from sbgen import *
import hashlib
files={};a=Sprite()
d=open('pcm.wav','rb').read();h=hashlib.md5(d).hexdigest();files[h+'.wav']=d
import wave;w=wave.open('pcm.wav');snd={"name":"beep","assetId":h,"md5ext":h+".wav","dataFormat":"wav","rate":w.getframerate(),"sampleCount":w.getnframes()}
CLONE=R('control_create_clone_of',{'CLONE_OPTION':R('control_create_clone_of_menu',{},{'CLONE_OPTION':'_myself_'})})
PLAY=R('sound_play',{'SOUND_MENU':R('sound_sounds_menu',{},{'SOUND_MENU':'beep'})})
a.chain([FLAG,R('sound_setvolumeto',{'VOLUME':100}),PLAY,REP(3,[CLONE]),WAIT(0.4),T('rootvol',R('sound_volume'))])
a.chain([R('control_start_as_clone'),PLAY,WAIT(0.1),R('sound_setvolumeto',{'VOLUME':20}),T('clonevol',R('sound_volume'))],y=300)
save('cln.sb3',[target('Stage',{},[costume(files,'b1',BG('#fff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1,sounds=[snd])],files)
