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

ARGB=lambda n:R('argument_reporter_boolean',{},{'VALUE':n})
IFE=lambda c,a_,b_:R('control_if_else',{'CONDITION':c,'SUBSTACK':a_,'SUBSTACK2':b_});IF=lambda c,a_:R('control_if',{'CONDITION':c,'SUBSTACK':a_})
J=lambda a_,b_:R('operator_join',{'STRING1':a_,'STRING2':b_});OUT=lambda v:LADD('out',v)
XP=R('motion_xposition');CX=lambda v:R('motion_changexby',{'DX':v})
def tests(tag):
    o=[SET('r',''),SET('n',0),SET('m',0),SET('q',0),SET('i',0),R('motion_gotoxy',{'X':0,'Y':0}),R('data_deletealloflist',{},{'LIST':lst('L')})]
    calls=[CALL('tick'),CALLA('addn %s %s',[VAR('i'),2]),CALLA('say %s %s',['007',VAR('i')]),CALLA('say %s %s',['',J(VAR('i'),'x')]),CALLA('say %s %s',[M('divide',VAR('i'),0),' 5 ']),
        CALLA('bump %s',[VAR('n')]),CALLA('outer %s %s',[VAR('i'),M('multiply',VAR('i'),10)]),CALLA('shadow %s',[VAR('i')]),CALLA('lost %s',[VAR('i')]),
        CALLA('flag %b %s',[C('gt',VAR('i'),3),VAR('i')]),CALLA('flag %b %s',[None,'z']),CALLA('rec %s',[VAR('i')]),CALLA('slow %s',[VAR('i')],False),CALLA('mv %s',[VAR('i')]),CALLA('lst %s',[M('multiply',VAR('i'),'1.5')]),CALLA('twice %s',[VAR('i')])]
    for c in calls: o+=[SET('i',0),REP(7,[CHG('i',1),c]),SET('r',J(VAR('r'),'/'))]
    o+=[SET('i',0),REP(5,[CHG('i',1),calls[0],calls[1],calls[2],calls[5],calls[6],calls[7],calls[9]])]
    o+=[REP(0,[CALL('tick')]),REP(1,[CALL('tick')]),SET('i',0),REP(3,[CHG('i',1),IF(C('gt',VAR('i'),1),[CALLA('addn %s %s',[VAR('i'),VAR('i')])]),CALLA('twice %s',[VAR('i')])])]
    return o+[T(tag+'_r',VAR('r')),T(tag+'_n',VAR('n')),T(tag+'_m',VAR('m')),T(tag+'_q',VAR('q')),T(tag+'_x',XP),T(tag+'_L',R('data_listcontents',{},{'LIST':lst('L')}))]
main=[FLAG,R('looks_hide'),*tests('a'),CALL('w_all'),T('zz_done','yes')]
a.chain(main,None,0)
define(a,'w_all',tests('w'),300)
define(a,'tick',[CHG('n',1)],600)
defineA(a,'addn %s %s',['a','b'],[CHG('m',A(ARG('a'),ARG('b')))],900)
defineA(a,'say %s %s',['a','b'],[SET('r',J(VAR('r'),J(ARG('a'),J('|',J(ARG('b'),J(';',R('operator_length',{'STRING':ARG('a')})))))))],1200)
defineA(a,'bump %s',['v'],[CHG('n',1),SET('r',J(VAR('r'),J('b',ARG('v'))))],1500)
defineA(a,'outer %s %s',['a','b'],[CALLA('addn %s %s',[ARG('b'),ARG('a')]),CALLA('say %s %s',[ARG('a'),A(ARG('b'),1)]),CALL('tick')],1800)
defineA(a,'shadow %s',['a'],[CALLA('say %s %s',[J('s',ARG('a')),ARG('a')])],2100)
defineA(a,'lost %s',['k'],[SET('r',J(VAR('r'),J('L',J(ARG('nope'),ARG('k')))))],2400)
B=a.B
def defineAB(sp,code,names,kinds,body,y,warp=True):
    ids=['arg%d_%s'%(i,code.split(' ')[0]) for i in range(len(names))]
    d=sp.nid();p=sp.nid();ins={}
    for i,n in enumerate(names):
        r=sp.nid();sp.B[r]={"opcode":"argument_reporter_boolean" if kinds[i]=='b' else "argument_reporter_string_number","next":None,"parent":p,"inputs":{},"fields":{"VALUE":[n,None]},"shadow":True,"topLevel":False};ins[ids[i]]=[1,r]
    sp.B[p]={"opcode":"procedures_prototype","next":None,"parent":d,"inputs":ins,"fields":{},"shadow":True,"topLevel":False,"mutation":dict(mutA(code,ids,warp),argumentnames=_j.dumps(names),argumentdefaults=_j.dumps(['false' if k=='b' else '' for k in kinds]))}
    sp.B[d]={"opcode":"procedures_definition","next":None,"parent":None,"inputs":{"custom_block":[1,p]},"fields":{},"shadow":False,"topLevel":True,"x":700,"y":y}
    sp.B[d]['next']=sp.chain(body,d)
defineAB(a,'flag %b %s',['f','t'],['b','s'],[IFE(ARGB('f'),[SET('r',J(VAR('r'),J('T',ARG('t'))))],[SET('r',J(VAR('r'),J('F',J(ARGB('f'),ARG('t')))))])],2700)
defineA(a,'rec %s',['d'],[IF(C('gt',ARG('d'),0),[CHG('q',ARG('d')),CALLA('rec %s',[M('subtract',ARG('d'),1)])])],3000)
defineA(a,'slow %s',['k'],[CHG('q',M('multiply',ARG('k'),100))],3300,False)
defineA(a,'mv %s',['k'],[CX(ARG('k')),SET('r',J(VAR('r'),J('x',XP)))],3600)
defineA(a,'lst %s',['k'],[LADD('L',ARG('k')),LADD('L',J(ARG('k'),'!')),LREP('L',1,A(LI('L',1),ARG('k')))],3900)
defineA(a,'twice %s',['k'],[REP(2,[CALLA('addn %s %s',[ARG('k'),1])])],4200)
save('callpar.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1)],files,ext=[],broadcasts=[])
