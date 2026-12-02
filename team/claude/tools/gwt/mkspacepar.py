# Episode 5.3 (Claude): My Blocks whose names end (or start) with a space, like the owner's "value = read from encoded ".
# python3 mkspacepar.py -> spacepar.sb3 ; run: node /home/claude/ref/diff.js spacepar.sb3 4000
from sbgen import *
import json as _j
files={};a=Sprite();b=Sprite()
def mut(code,ids,warp):return {"tagName":"mutation","children":[],"proccode":code,"argumentids":_j.dumps(ids),"warp":"true" if warp else "false"}
def CALLA(code,vals,warp=False):
    ids=['a%d_%d'%(i,abs(hash(code))%9999) for i in range(len(vals))]
    return R('procedures_call',{ids[i]:vals[i] for i in range(len(vals))},{},mut(code,ids,warp))
ARG=lambda n:R('argument_reporter_string_number',{},{'VALUE':n})
def defineA(sp,code,names,body,y,warp=False):
    ids=['a%d_%d'%(i,abs(hash(code))%9999) for i in range(len(names))]
    d=sp.nid();p=sp.nid();B=sp.B;ins={}
    for i,n in enumerate(names):
        r=sp.nid();B[r]={"opcode":"argument_reporter_string_number","next":None,"parent":p,"inputs":{},"fields":{"VALUE":[n,None]},"shadow":True,"topLevel":False};ins[ids[i]]=[1,r]
    B[p]={"opcode":"procedures_prototype","next":None,"parent":d,"inputs":ins,"fields":{},"shadow":True,"topLevel":False,"mutation":dict(mut(code,ids,warp),argumentnames=_j.dumps(names),argumentdefaults=_j.dumps(['']*len(names)))}
    B[d]={"opcode":"procedures_definition","next":None,"parent":None,"inputs":{"custom_block":[1,p]},"fields":{},"shadow":False,"topLevel":True,"x":700,"y":y}
    B[d]['next']=sp.chain(body,d)
main=[FLAG,SET('n',0),SET('r',''),CALLA('value = read from encoded ',[]),CALLA('value = read from encoded ',[]),CALLA(' lead space',[]),CALLA('two  spaces %s',['x']),CALLA('warp end ',[],True),T('r_done',VAR('r')),T('zz_done','yes')]
a.chain(main,None,0)
defineA(a,'value = read from encoded ',[],[CHG('n',1),SET('r',J(VAR('r'),'E'))],300)
defineA(a,' lead space',[],[CHG('n',10),SET('r',J(VAR('r'),'L'))],600)
defineA(a,'two  spaces %s',['v'],[CHG('n',100),SET('r',J(VAR('r'),ARG('v')))],900)
defineA(a,'warp end ',[],[REP(5,[CHG('n',1000)])],1200,True)
# a second sprite with the same names (both kinds of lookup: one definition per sprite)
b.chain([FLAG,SET('m',0),CALLA('value = read from encoded ',[]),T('m_done',VAR('m'))],None,0)
defineA(b,'value = read from encoded ',[],[CHG('m',7)],300)
save('spacepar.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1),target('B',b.B,[costume(files,'b',CIRC,30,30)],order=2,x=100)],files,ext=[],broadcasts=[])
print('wrote spacepar.sb3')
