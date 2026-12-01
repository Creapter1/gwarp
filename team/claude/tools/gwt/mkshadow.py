# My Block inputs named like a variable (GTA ONLINE "Set P1 x1 y1 z1" sets variable x1 to input x1): Scratch sets the variable
import sys; import os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
exec(open(os.path.join(HERE,'mkep5.py')).read().split('# A: edit-while-fast')[0].replace('N=int(sys.argv[1]) if len(sys.argv)>1 else 1',''))
a=Sprite()
defineA(a,'setp %s',['x1'],[SET('x1',ARG('x1'))],300)
defineA(a,'getp %s',['x1'],[SET('y',VAR('x1'))],600)
defineA(a,'chgp %s',['x1'],[CHG('x1',ARG('x1'))],900)
defineA(a,'slow %s',['x1'],[SET('x1',ARG('x1')),WAIT(0)],1200,warp=False)
main=[FLAG,R('looks_hide'),SET('x1',0),CALLA('setp %s',[5]),T('r1',VAR('x1')),
      REP(3,[CALLA('setp %s',[7])]),T('r2',VAR('x1')),
      CALLA('getp %s',[99]),T('r3',VAR('y')),
      CALLA('chgp %s',[2]),T('r4',VAR('x1')),
      REP(2,[CALLA('chgp %s',[1])]),T('r5',VAR('x1')),
      CALLA('slow %s',[11]),T('r6',VAR('x1')),
      SET('ready',1),T('zz_done','yes')]
a.chain(main,None,0)
save('shadow.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1)],files,ext=[],broadcasts=[])
