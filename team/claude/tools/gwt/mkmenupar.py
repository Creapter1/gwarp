# Episode 5.3 (Claude): parity test for menus that hold a reporter (made code works them out: gw-fast rt.pm).
# python3 mkmenupar.py -> menupar.sb3 ; run: node /home/claude/ref/diff.js menupar.sb3 5000
from sbgen import *
files={};a=Sprite();b=Sprite();c=Sprite();st=Sprite()
CN=R('looks_costumenumbername',{},{'NUMBER_NAME':'number'});BN=R('looks_backdropnumbername',{},{'NUMBER_NAME':'number'})
SW=lambda v:R('looks_switchcostumeto',{'COSTUME':v});BD=lambda v:R('looks_switchbackdropto',{'BACKDROP':v})
LET=lambda i,w:R('operator_letter_of',{'LETTER':i,'STRING':w});MOD=lambda x,y:M('mod',x,y)
XP=R('motion_xposition');YP=R('motion_yposition');DIR=R('motion_direction')
main=[FLAG,R('motion_gotoxy',{'X':0,'Y':0}),R('motion_pointindirection',{'DIRECTION':90}),SW('c1'),BD('b1'),SET('i',0),SET('log',''),SET('cl',0),
 SW(J('walk','2')),T('m1',CN),SW(J('c',1)),T('m2',CN),SW(A(1,2)),T('m3',CN),SW(A(CN,1)),T('m4',CN),SW(J('1','0')),T('m5',CN),SW(A(5,5)),T('m6',CN),
 SW(J('next ','costume')),T('m7',CN),SW(J('previous ','costume')),T('m8',CN),SW(J('','')),T('m9',CN),SW(LET(1,'zzz')),T('m10',CN),
 SW(M('subtract',0,1)),T('m11',CN),SW(M('multiply',2.6,1)),T('m12',CN),SW(J('walk',VAR('i'))),T('m13',CN),
 REP(7,[CHG('i',1),SW(J('walk',A(MOD(VAR('i'),2),1))),SET('log',J(VAR('log'),CN))]),T('m14',VAR('log')),SET('log',''),
 REP(6,[SW(A(MOD(VAR('i'),5),1)),CHG('i',1),SET('log',J(VAR('log'),CN))]),T('m15',VAR('log')),
 BD(J('b',2)),T('b1',BN),BD(J('next ','backdrop')),T('b2',BN),BD(A(0,1)),T('b3',BN),
 R('motion_goto',{'TO':J('B','')}),T('g1',XP),T('g2',YP),R('motion_pointtowards',{'TOWARDS':J('C','')}),T('g3',DIR),
 R('motion_gotoxy',{'X':0,'Y':0}),R('motion_glideto',{'SECS':M('multiply',0,1),'TO':J('C','')}),T('g4',XP),T('g5',YP),
 R('control_create_clone_of',{'CLONE_OPTION':J('_my','self_')}),R('control_create_clone_of',{'CLONE_OPTION':J('_my','self_')}),
 R('control_wait',{'DURATION':0.3}),T('c1',VAR('cl')),R('motion_gotoxy',{'X':0,'Y':0}),SW('c1'),T('zz_done','yes')]
a.chain(main,None,0)
a.chain([R('control_start_as_clone'),CHG('cl',1),R('control_delete_this_clone')],None,700)
cos=[costume(files,n,CIRC.replace('#8b5cf6',col),30,30) for n,col in [('c1','#111111'),('c2','#222222'),('walk1','#333333'),('walk2','#444444'),('10','#555555')]]
save('menupar.sb3',[target('Stage',st.B,[costume(files,n,BG(col),240,180) for n,col in [('b1','#ffffff'),('b2','#eeeeee'),('b3','#dddddd')]],stage=True),
  target('A',a.B,cos,order=1),target('B',b.B,[costume(files,'b',CIRC,30,30)],order=2,x=30,y=40),target('C',c.B,[costume(files,'c',CIRC,30,30)],order=3,x=-110,y=20)],files,ext=[],broadcasts=[])
print('wrote menupar.sb3')
