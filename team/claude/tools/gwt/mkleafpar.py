# Episode 5.3 (Claude): parity test for made values that ask one everyday reporter the old way (gw-fast LEAF) + item # of + pick random.
# python3 mkleafpar.py -> leafpar.sb3 ; run: node /home/claude/ref/diff.js leafpar.sb3 6000
from sbgen import *
files={};a=Sprite();b=Sprite();c=Sprite()
TOUCH=lambda n:R('sensing_touchingobject',{'TOUCHINGOBJECTMENU':R('sensing_touchingobjectmenu',{},{'TOUCHINGOBJECTMENU':n})})
DIST=lambda n:R('sensing_distanceto',{'DISTANCETOMENU':R('sensing_distancetomenu',{},{'DISTANCETOMENU':n})})
INUM=lambda l,v:R('data_itemnumoflist',{'ITEM':v},{'LIST':lst(l)});HAS=lambda l,v:R('data_listcontainsitem',{'ITEM':v},{'LIST':lst(l)})
LADD=lambda l,v:R('data_addtolist',{'ITEM':v},{'LIST':lst(l)})
KEY=lambda k:R('sensing_keypressed',{'KEY_OPTION':R('sensing_keyoptions',{},{'KEY_OPTION':k})});MDOWN=R('sensing_mousedown')
RND=lambda x,y:R('operator_random',{'FROM':x,'TO':y});AND=lambda x,y:R('operator_and',{'OPERAND1':x,'OPERAND2':y});OR=lambda x,y:R('operator_or',{'OPERAND1':x,'OPERAND2':y});NOT=lambda x:R('operator_not',{'OPERAND':x})
OF=lambda p,o:R('sensing_of',{'OBJECT':R('sensing_of_object_menu',{},{'OBJECT':o})},{'PROPERTY':p})
IF=lambda cnd,body:R('control_if',{'CONDITION':cnd,'SUBSTACK':body});RND_ROUND=lambda x:R('operator_round',{'NUM':x})
CLONE=R('control_create_clone_of',{'CLONE_OPTION':R('control_create_clone_of_menu',{},{'CLONE_OPTION':'_myself_'})})
main=[FLAG,R('motion_gotoxy',{'X':0,'Y':0}),R('data_deletealloflist',{},{'LIST':lst('L')})]+[LADD('L',v) for v in ['a','b','3','B ','','10']]+[
 T('i1',INUM('L','b')),T('i2',INUM('L','B')),T('i3',INUM('L',3)),T('i4',INUM('L','10.0')),T('i5',INUM('L','')),T('i6',INUM('L','zz')),T('i7',INUM('L','B ')),
 T('i8',C('equals',INUM('L',J('a','')),1)),T('i9',A(INUM('L','b'),INUM('L','3'))),
 T('t1',TOUCH('B')),T('t2',TOUCH('C')),T('t3',AND(TOUCH('B'),NOT(TOUCH('C')))),T('t4',OR(TOUCH('C'),C('lt',DIST('C'),100))),
 T('t5',RND_ROUND(DIST('B'))),T('t6',C('equals',TOUCH('B'),'true')),T('t7',J(TOUCH('B'),INUM('L','a'))),T('t8',C('gt',DIST('C'),DIST('B'))),
 T('k1',KEY('space')),T('k2',OR(MDOWN,C('gt',INUM('L','b'),1))),T('h1',HAS('L','B')),T('h2',AND(HAS('L','b '),TOUCH('B'))),
 T('r1',RND(1,1)),T('r2',RND(2.5,2.5)),T('r3',RND('7',7)),T('r4',C('lt',RND(1,10),11)),T('r5',C('lt',RND(0.5,0.6),1)),T('r6',RND_ROUND(RND(3,'3.0'))),T('r7',C('gt',RND(1,10),0)),
 T('o1',OF('x position','B')),T('o2',C('equals',OF('x position','B'),30)),
 CLONE,SET('n',0),SET('m',0),SET('p',0),R('motion_setx',{'X':0}),
 REP(20,[R('motion_changexby',{'DX':10}),IF(TOUCH('C'),[CHG('n',1)]),IF(AND(TOUCH('C'),C('equals',INUM('L','b'),2)),[CHG('m',1)]),IF(OR(C('lt',DIST('C'),30),NOT(TOUCH('C'))),[CHG('p',1)])]),
 T('zz_done','yes')]
a.chain(main,None,0)
a.chain([R('control_start_as_clone'),T('cl1',TOUCH('B')),T('cl2',AND(TOUCH('B'),C('equals',INUM('L','3'),3))),R('control_delete_this_clone')],None,600)
save('leafpar.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),
  target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1),target('B',b.B,[costume(files,'b',CIRC,30,30)],order=2,x=30,y=0),target('C',c.B,[costume(files,'c',CIRC,30,30)],order=3,x=110,y=0)],files,ext=[],broadcasts=[])
print('wrote leafpar.sb3')
