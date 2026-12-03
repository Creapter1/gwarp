# Episode 6 (Claude): a My Block that calls itself pauses first (non-warp), like Scratch: the log shows the scripts taking turns.
# python3 mkrecpar.py -> recpar.sb3 ; run: node /home/claude/ref/diff.js recpar.sb3 5000
from sbgen import *
import json as _j
files={};a=Sprite()
def mut(code,ids,warp):return {"tagName":"mutation","children":[],"proccode":code,"argumentids":_j.dumps(ids),"warp":"true" if warp else "false"}
def CALLA(code,ids,vals,warp=False):return R('procedures_call',{ids[i]:vals[i] for i in range(len(vals))},{},mut(code,ids,warp))
ARG=lambda n:R('argument_reporter_string_number',{},{'VALUE':n})
def defineA(sp,code,ids,names,body,y,warp=False):
    d=sp.nid();p=sp.nid();B=sp.B;ins={}
    for i,n in enumerate(names):
        r=sp.nid();B[r]={"opcode":"argument_reporter_string_number","next":None,"parent":p,"inputs":{},"fields":{"VALUE":[n,None]},"shadow":True,"topLevel":False};ins[ids[i]]=[1,r]
    B[p]={"opcode":"procedures_prototype","next":None,"parent":d,"inputs":ins,"fields":{},"shadow":True,"topLevel":False,"mutation":dict(mut(code,ids,warp),argumentnames=_j.dumps(names),argumentdefaults=_j.dumps(['']*len(names)))}
    B[d]={"opcode":"procedures_definition","next":None,"parent":None,"inputs":{"custom_block":[1,p]},"fields":{},"shadow":False,"topLevel":True,"x":700,"y":y}
    B[d]['next']=sp.chain(body,d)
IF=lambda c,body:R('control_if',{'CONDITION':c,'SUBSTACK':body})
BC=lambda m:R('event_broadcast',{'BROADCAST_INPUT':R('event_broadcast_menu',{},{'BROADCAST_OPTION':[m,'b_'+m]})})
GOT=lambda m:R('event_whenbroadcastreceived',{},{'BROADCAST_OPTION':[m,'b_'+m]})
LOG=lambda s:SET('log',J(VAR('log'),s))
a.chain([FLAG,SET('log',''),SET('wlog',''),SET('mlog',''),BC('go'),R('control_wait',{'DURATION':1}),T('r1',VAR('log')),T('r2',VAR('wlog')),T('r3',VAR('mlog')),T('zz_done','yes')],None,0)
# plain recursion vs a loop: they take turns
defineA(a,'rec %s',['ra'],['n'],[IF(C('gt',ARG('n'),0),[LOG('A'),CALLA('rec %s',['ra'],[M('subtract',ARG('n'),1)])])],400)
a.chain([GOT('go'),CALLA('rec %s',['ra'],[6])],None,800)
a.chain([GOT('go'),REP(6,[LOG('B')])],None,1000)
# run without screen refresh: no turns inside
defineA(a,'wrec %s',['wa'],['n'],[IF(C('gt',ARG('n'),0),[SET('wlog',J(VAR('wlog'),'W')),CALLA('wrec %s',['wa'],[M('subtract',ARG('n'),1)],True)])],1200,True)
a.chain([GOT('go'),CALLA('wrec %s',['wa'],[6],True)],None,1600)
a.chain([GOT('go'),REP(6,[SET('wlog',J(VAR('wlog'),'b'))])],None,1800)
# a My Block that calls another My Block (not itself): no extra turn
defineA(a,'outer %s',['oa'],['n'],[IF(C('gt',ARG('n'),0),[SET('mlog',J(VAR('mlog'),'O')),CALLA('inner %s',['ia'],[ARG('n')])])],2000)
defineA(a,'inner %s',['ia'],['n'],[SET('mlog',J(VAR('mlog'),'I')),CALLA('outer %s',['oa'],[M('subtract',ARG('n'),1)])],2400)
a.chain([GOT('go'),CALLA('outer %s',['oa'],[4])],None,2800)
a.chain([GOT('go'),REP(4,[SET('mlog',J(VAR('mlog'),'m'))])],None,3000)
save('recpar.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1)],files,ext=[],broadcasts=['go'])
print('wrote recpar.sb3')
