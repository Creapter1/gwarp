# Deep and endless My Block calls (200,000 deep warp, 300 deep not-warp, keys w / s = endless warp / not-warp). Real Scratch: R3_q 200000, R4_u 300.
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



IF=lambda c,a_:R('control_if',{'CONDITION':c,'SUBSTACK':a_})
defineA(a,'rec %s',['d'],[IF(C('gt',ARG('d'),0),[CHG('q',1),CALLA('rec %s',[M('subtract',ARG('d'),1)])])],300)
defineA(a,'inf %s',['d'],[CHG('w',1),CALLA('inf %s',[A(ARG('d'),1)])],600)
defineA(a,'infs %s',['d'],[CHG('s',1),CALLA('infs %s',[A(ARG('d'),1)],False)],900,False)
defineA(a,'recs %s',['d'],[IF(C('gt',ARG('d'),0),[CHG('u',1),CALLA('recs %s',[M('subtract',ARG('d'),1)],False)])],1200,False)
KEYH=lambda k:R('event_whenkeypressed',{},{'KEY_OPTION':[k,None]})
a.chain([FLAG,SET('q',0),SET('u',0),SET('t0',R('sensing_dayssince2000')),CALLA('rec %s',[200000]),T('R3_ms',R('operator_round',{'NUM':M('multiply',M('subtract',R('sensing_dayssince2000'),VAR('t0')),86400000)})),T('R3_q',VAR('q')),CALLA('recs %s',[300]),T('R4_u',VAR('u')),T('zz_done','yes')],None,0)
a.chain([KEYH('w'),SET('w',0),CALLA('inf %s',[0])],None,1500)
a.chain([KEYH('s'),SET('s',0),CALLA('infs %s',[0])],None,1800)
save('ep5rec.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1)],files,ext=[],broadcasts=[])
