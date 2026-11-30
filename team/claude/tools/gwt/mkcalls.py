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


import json as _j
def mutA(code,ids,warp):return {"tagName":"mutation","children":[],"proccode":code,"argumentids":_j.dumps(ids),"warp":"true" if warp else "false"}
def CALLA(code,vals,warp=True):
    ids=['arg%d_%s'%(i,code.split(' ')[0]) for i in range(len(vals))]
    return R('procedures_call',{ids[i]:vals[i] for i in range(len(vals)) if vals[i] is not None},{},mutA(code,ids,warp))
ARG=lambda n:R('argument_reporter_string_number',{},{'VALUE':n})
def defineA(sp,code,names,body,y,warp=True):
    ids=['arg%d_%s'%(i,code.split(' ')[0]) for i in range(len(names))]
    d=sp.nid();p=sp.nid();B=sp.B;ins={}
    for i,n in enumerate(names):
        r=sp.nid();B[r]={"opcode":"argument_reporter_string_number","next":None,"parent":p,"inputs":{},"fields":{"VALUE":[n,None]},"shadow":True,"topLevel":False};ins[ids[i]]=[1,r]
    B[p]={"opcode":"procedures_prototype","next":None,"parent":d,"inputs":ins,"fields":{},"shadow":True,"topLevel":False,"mutation":dict(mutA(code,ids,warp),argumentnames=_j.dumps(names),argumentdefaults=_j.dumps(['']*len(names)))}
    B[d]={"opcode":"procedures_definition","next":None,"parent":None,"inputs":{"custom_block":[1,p]},"fields":{},"shadow":False,"topLevel":True,"x":700,"y":y}
    B[d]['next']=sp.chain(body,d)
main=[FLAG,R('looks_hide'),*TIME('T7_calls',CALL('b_calls')),*TIME('T8_calls_inputs',CALL('b_args')),*TIME('T9_calls_plain',CALL('b_plain')),T('zz_done','yes')]
a.chain(main,None,0)
define(a,'b_calls',[SET('n',0),REP(20000*N,[CALL('tick')])],300)
define(a,'tick',[CHG('n',1)],600)
define(a,'b_args',[SET('m',0),SET('i',0),REP(20000*N,[CHG('i',1),CALLA('addn %s %s',[VAR('i'),2])])],900)
defineA(a,'addn %s %s',['a','b'],[CHG('m',A(ARG('a'),ARG('b')))],1200)
define(a,'b_plain',[SET('q',0),SET('i',0),CALLA('step %s',[5]),REP(2000*N,[CHG('i',1)]),REP(2000*N,[CALLA('step %s',[VAR('i')]),CALL('tick')])],1500)
defineA(a,'step %s',['k'],[SET('q',A(VAR('q'),ARG('k'))),R('control_if',{'CONDITION':C('gt',VAR('q'),1000000),'SUBSTACK':[SET('q',0)]})],1800)
save('calls.sb3' if N==1 else 'calls%d.sb3'%N,[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1)],files,ext=[],broadcasts=[])
