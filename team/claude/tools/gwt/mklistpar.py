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
DELALL=lambda l:R('data_deletealloflist',{},{'LIST':lst(l)});ALL=lambda l:R('data_listcontents',{},{'LIST':lst(l)})
NUMOF=lambda l,v:R('data_itemnumoflist',{'ITEM':v},{'LIST':lst(l)});HAS=lambda l,v:R('data_listcontainsitem',{'ITEM':v},{'LIST':lst(l)})
LDEL=lambda l,i:R('data_deleteoflist',{'INDEX':i},{'LIST':lst(l)});LINS=lambda l,v,i:R('data_insertatlist',{'ITEM':v,'INDEX':i},{'LIST':lst(l)})
IF=lambda c,b:R('control_if',{'CONDITION':c,'SUBSTACK':b})
OUT=lambda v:LADD('out',v)
def dump(l):return [OUT(J(l+': ',ALL(l))),OUT(LLEN(l)),OUT(LI(l,1)),OUT(LI(l,'last')),OUT(LI(l,0)),OUT(LI(l,'2.7')),OUT(NUMOF(l,5)),OUT(NUMOF(l,'0')),OUT(HAS(l,0)),OUT(HAS(l,'1')),OUT(M('divide',1,LI(l,1))),OUT(A(LI(l,2),LI(l,3))),OUT(J(LI(l,2),LI(l,3))),OUT(C('equals',LI(l,1),0)),OUT(C('gt',LI(l,2),LI(l,3)))]
def tests():
    o=[]
    # 1 plain number adds (whole, fractions, big), then read+replace past the end and with fraction positions
    o+=[DELALL('L'),DELALL('L2'),SET('i',0),REP(60,[CHG('i',1),LADD('L',M('mod',M('multiply',VAR('i'),7919),1000)),LADD('L2',M('divide',VAR('i'),7))])]
    o+=[SET('s',0),SET('i',0),REP(70,[CHG('i',1),CHG('s',LI('L',VAR('i'))),LREP('L',VAR('i'),A(LI('L',VAR('i')),1)),LREP('L2',M('divide',VAR('i'),2),M('multiply',LI('L2',M('divide',VAR('i'),2)),2))]),OUT(VAR('s')),*dump('L'),*dump('L2')]
    # 2 special numbers: -0, Infinity, -Infinity, NaN, huge, tiny
    o+=[DELALL('Z'),SET('k',0),REP(8,[CHG('k',1),LADD('Z',M('multiply',M('subtract',VAR('k'),4),0)),LADD('Z',M('divide',1,M('subtract',VAR('k'),4))),LADD('Z',M('divide',0,M('subtract',VAR('k'),4))),LADD('Z',M('multiply',VAR('k'),'1e307')),LADD('Z',M('divide',VAR('k'),'1e300'))]),*dump('Z')]
    o+=[SET('s',0),SET('k',0),REP(42,[CHG('k',1),CHG('s',LI('Z',VAR('k'))),LREP('Z',VAR('k'),M('multiply',LI('Z',VAR('k')),-1))]),OUT(VAR('s')),*dump('Z')]
    # 3 a list of text read as numbers and bumped
    o+=[DELALL('M')]+[LADD('M',t) for t in ['abc','12',' 7 ','','0x10','1e3','Infinity','-0','true','-Infinity','NaN','.5']]
    o+=[SET('s',0),SET('i',0),REP(14,[CHG('i',1),CHG('s',LI('M',VAR('i'))),LREP('M',VAR('i'),A(LI('M',VAR('i')),1))]),OUT(VAR('s')),*dump('M')]
    # 4 adding to a list that already has items; adding while reading the same list; adding inside an if; two adds per pass
    o+=[SET('i',0),REP(40,[CHG('i',1),LADD('L',M('subtract',VAR('i'),20))]),*dump('L')]
    o+=[DELALL('P'),LADD('P',1),SET('i',0),REP(30,[CHG('i',1),LADD('P',A(LI('P',VAR('i')),LLEN('P')))]),*dump('P')]
    o+=[DELALL('Q'),SET('i',0),REP(30,[CHG('i',1),IF(C('gt',M('mod',VAR('i'),3),0),[LADD('Q',M('multiply',VAR('i'),VAR('i')))])]),*dump('Q')]
    o+=[DELALL('Q2'),SET('i',0),REP(30,[CHG('i',1),LADD('Q2',VAR('i')),LADD('Q2',M('multiply',VAR('i'),'0.5'))]),*dump('Q2')]
    # 5 text, booleans and joins added in a loop; delete and insert in a loop
    o+=[DELALL('S'),SET('i',0),REP(12,[CHG('i',1),LADD('S',J(VAR('i'),'x')),LADD('S',C('gt',VAR('i'),6)),LADD('S',J('',VAR('i'))),LADD('S','007')]),*dump('S')]
    o+=[SET('i',0),REP(10,[CHG('i',1),LDEL('S',VAR('i')),LINS('S',M('multiply',VAR('i'),'1.5'),VAR('i'))]),*dump('S')]
    # 6 zero and one passes, a fraction count
    o+=[DELALL('E'),REP(0,[LADD('E',1)]),REP(1,[LADD('E',2)]),REP('2.5',[LADD('E',3)]),REP(-3,[LADD('E',4)]),*dump('E')]
    return o
def snap(tag):return [T(tag+'_out',ALL('out')),T(tag+'_n',LLEN('out'))]+[T(tag+'_'+l,ALL(l)) for l in ['L','L2','Z','M','P','Q','Q2','S','E']]
main=[FLAG,R('looks_hide'),DELALL('out'),*tests(),*snap('a'),DELALL('out'),CALL('w_lists'),*snap('w'),T('zz_done','yes')]
a.chain(main,None,0)
define(a,'w_lists',tests(),900)
SMALL='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#8b5cf6"/></svg>'
save('listpar.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1)],files,ext=[],broadcasts=[])
