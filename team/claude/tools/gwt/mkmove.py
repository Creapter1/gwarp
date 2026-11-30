from sbgen import *
import json,sys
files={};a=Sprite();c=Sprite()
TIMER=R('sensing_timer');RESET=R('sensing_resettimer');NOW=lambda:M('multiply',R('sensing_dayssince2000'),86400)
def TIME(name,call):return [SET('t0',NOW()),call,T(name,M('subtract',NOW(),VAR('t0')))]
def mut(code,warp):return {"tagName":"mutation","children":[],"proccode":code,"argumentids":"[]","warp":"true" if warp else "false"}
CALL=lambda code,warp=True:R('procedures_call',{},{},mut(code,warp))
def define(sp,code,body,y,warp=True):
    d=sp.nid();p=sp.nid();B=sp.B
    B[p]={"opcode":"procedures_prototype","next":None,"parent":d,"inputs":{},"fields":{},"shadow":True,"topLevel":False,"mutation":dict(mut(code,warp),argumentnames="[]",argumentdefaults="[]")}
    B[d]={"opcode":"procedures_definition","next":None,"parent":None,"inputs":{"custom_block":[1,p]},"fields":{},"shadow":False,"topLevel":True,"x":700,"y":y}
    B[d]['next']=sp.chain(body,d)
LADD=lambda l,v:R('data_addtolist',{'ITEM':v},{'LIST':lst(l)});LI=lambda l,i:R('data_itemoflist',{'INDEX':i},{'LIST':lst(l)})
LREP=lambda l,i,v:R('data_replaceitemoflist',{'INDEX':i,'ITEM':v},{'LIST':lst(l)});LLEN=lambda l:R('data_lengthoflist',{},{'LIST':lst(l)})
GO=lambda x,y:R('motion_gotoxy',{'X':x,'Y':y})
N=int(sys.argv[1]) if len(sys.argv)>1 else 1

J=lambda a,b:R('operator_join',{'STRING1':a,'STRING2':b})
XP=R('motion_xposition');YP=R('motion_yposition')
REC=lambda:LADD('out',J(XP,J(',',YP)))
SX=lambda v:R('motion_setx',{'X':v});SY=lambda v:R('motion_sety',{'Y':v});CX=lambda v:R('motion_changexby',{'DX':v});CY=lambda v:R('motion_changeyby',{'DY':v})
DIR=lambda d:R('motion_pointindirection',{'DIRECTION':d});SIZE=lambda n:R('looks_setsizeto',{'SIZE':n});RS=lambda v:R('motion_setrotationstyle',{},{'STYLE':v})
PTS=[(0,0),(300,0),(-300,50),(239,179),(241,181),(1000,-1000),('250.5','-190.25'),('abc','5'),('Infinity','-Infinity'),('NaN',3),('1e308','1e400'),(' 12 ','0x10'),('',''),('-0','1e-7'),(-240,-180),(-262,-202)]
def moves():
    o=[]
    for sz,d,rs in [(100,90,'all around'),(10,90,'all around'),(350,45,'all around'),(100,-90,'left-right'),(60,17,"don't rotate")]:
        o+=[SIZE(sz),RS(rs),DIR(d)]
        for x,y in PTS: o+=[GO(x,y),REC()]
        o+=[GO(0,0),SX(500),REC(),SY(-500),REC(),CX(-1000),REC(),CY(1000),REC(),CX('abc'),REC(),SX('7'),CY('2.5'),REC(),
            GO(M('add',VAR('i'),300),M('multiply',VAR('i'),-7)),REC(),GO(C('gt',5,3),C('gt',3,5)),REC(),SX(J('1','2')),REC(),CX(VAR('i')),REC()]
    o+=[SIZE(100),RS('all around'),DIR(90),SET('i',0),REP(60,[CHG('i',1),GO(M('subtract',M('mod',M('multiply',VAR('i'),37),700),350),M('subtract',M('mod',M('multiply',VAR('i'),53),500),250)),LADD('out',XP),CX(M('multiply',VAR('i'),3)),LADD('out',YP)])]
    return o
PC=lambda c:R('pen_setPenColorToColor',{'COLOR':c});PS=lambda n:R('pen_setPenSizeTo',{'SIZE':n});PD=R('pen_penDown');PU=R('pen_penUp')
PP=lambda p,v:R('pen_setPenColorParamTo',{'COLOR_PARAM':R('pen_menu_colorParam',{},{'colorParam':p}),'VALUE':v})
def zig(n,k):return [SET('i',0),REP(n,[CHG('i',1),GO(M('subtract',M('mod',M('multiply',VAR('i'),37*k),440),220),M('subtract',M('mod',M('multiply',VAR('i'),53),320),160))])]
pen=[R('pen_clear'),PU,GO(-200,150),PC('#ff0000'),PS(1),PD,*zig(40,1),PU,GO(0,0),PC('#00aa00'),PS(2),PD,*zig(30,2),PU,
     GO(-100,-100),PS(10),PC('#0000ff'),PD,PU,GO(-80,-100),PD,PU,GO(-60,-100),PS(3),PD,GO(100,-100),R('pen_stamp'),GO(120,60),PU,
     PP('transparency',50),PS(8),GO(-150,0),PD,GO(150,0),GO(150,100),PU,PP('transparency',0),PC('#aa00aa'),PS(4),GO(-220,-160),PD,*zig(25,3),PU,
     R('pen_clear'),PC('#ff8800'),PS(1),GO(-230,170),PD,*zig(80,1),PU,PS(5),PC('#008888'),GO(200,-150),PD,*zig(20,5),PU,GO(0,0)]
main=[FLAG,R('looks_show'),R('data_deletealloflist',{},{'LIST':lst('out')}),SET('i',3),*moves(),CALL('w_moves'),CALL('w_pen'),R('control_wait',{'DURATION':0.3}),*pen,T('zz_done','yes')]
a.chain(main,None,0)
define(a,'w_moves',[SET('i',5),*moves()],600)
define(a,'w_pen',pen,1200)
for v in ['frames','f0']:var(v)
SMALL='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#8b5cf6"/></svg>'
save('bench.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1),target('C',c.B,[costume(files,'a',SMALL,10,10)],order=2,visible=False)],files,ext=['pen'],broadcasts=['clones'])
