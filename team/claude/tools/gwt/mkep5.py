# Episode 5 attack project (owner chat, 30 Nov): edit an in-place My Block, 10 billion list adds, weird numbers in a list, 20,000-deep calls. Keys b / c / d start attacks B / C / D.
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


J=lambda a_,b_:R('operator_join',{'STRING1':a_,'STRING2':b_})
IF=lambda c,a_:R('control_if',{'CONDITION':c,'SUBSTACK':a_})
ALL=lambda l:R('data_listcontents',{},{'LIST':lst(l)});DELALL=lambda l:R('data_deletealloflist',{},{'LIST':lst(l)})
KEY=lambda k,body:None
# A: edit-while-fast
mainA=[FLAG,R('looks_hide'),SET('n',0),CALL('bA'),T('A_n',VAR('n')),T('zz_done','yes')]
a.chain(mainA,None,0)
define(a,'bA',[REP(100000,[CALL('tick')])],300)
define(a,'tick',[CHG('n',1)],600)
# B: stop mid huge add (not warp so stop works), list Z weird numbers
define(a,'bB',[DELALL('big'),REP('10000000000',[LADD('big',M('mod',VAR('n'),7))])],900)
define(a,'bC',[DELALL('Z'),LADD('Z',M('multiply',-1,0)),LADD('Z',M('divide',1,0)),LADD('Z',M('divide',0,0)),LADD('Z',M('multiply','1e308',10)),LADD('Z',M('divide',-1,0)),SET('i',0),REP(5,[CHG('i',1),LREP('Z',VAR('i'),M('multiply',LI('Z',VAR('i')),1))]),T('C_Z',ALL('Z'))],1200)
defineA(a,'rec %s',['d'],[IF(C('gt',ARG('d'),0),[CHG('q',1),CALLA('rec %s',[M('subtract',ARG('d'),1)])])],1500)
define(a,'bD',[SET('q',0),CALLA('rec %s',[20000]),T('D_q',VAR('q'))],1800)
KEYH=lambda k:R('event_whenkeypressed',{},{'KEY_OPTION':[k,None]})
a.chain([KEYH('b'),CALL('bB')],None,2100)
a.chain([KEYH('c'),CALL('bC')],None,2400)
a.chain([KEYH('d'),CALL('bD')],None,2700)
save('ep5.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1)],files,ext=[],broadcasts=[])
