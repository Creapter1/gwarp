# My Blocks written in place outside hot loops (leafCall): inputs worked out once before the inside, nested blocks with the same input name,
# ifs, lists, moves, missing inputs, a stop inside (stays a real call), a block that calls itself (stays a real call)
import sys; import os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
exec(open(os.path.join(HERE,'mkep5.py')).read().split('# A: edit-while-fast')[0].replace('N=int(sys.argv[1]) if len(sys.argv)>1 else 1',''))
IFE=lambda c,a_,b_:R('control_if_else',{'CONDITION':c,'SUBSTACK':a_,'SUBSTACK2':b_})
STOP=lambda w:R('control_stop',{},{'STOP_OPTION':[w,None]},{"tagName":"mutation","children":[],"hasnext":"false"})
a=Sprite()
defineA(a,'sw %s %s',['a','b'],[SET('t',ARG('b')),SET('u',ARG('a'))],300)
defineA(a,'outer %s',['p'],[CALLA('inner %s',[A(ARG('p'),1)]),CHG('n',ARG('p'))],600)
defineA(a,'inner %s',['p'],[CHG('n',M('multiply',ARG('p'),10))],900)
defineA(a,'pick %s',['c'],[IFE(C('gt',ARG('c'),5),[SET('r',J('big',ARG('c')))],[SET('r',J('small',ARG('c')))])],1200)
defineA(a,'push %s',['v'],[LADD('L',ARG('v')),LREP('L',1,J(ARG('v'),'!'))],1500)
defineA(a,'mv %s %s',['x','y'],[GO(ARG('x'),ARG('y')),CHG('moves',1)],1800)
defineA(a,'st %s',['k'],[SET('w',ARG('k')),STOP('this script'),SET('w',99)],2100)
defineA(a,'rec %s',['d'],[IF(C('gt',ARG('d'),0),[CHG('q',1),CALLA('rec %s',[M('subtract',ARG('d'),1)])])],2400)
defineA(a,'nowarp %s',['z'],[SET('nw',J(ARG('z'),ARG('z')))],2700,warp=False)
defineA(a,'twice %s',['z'],[CALLA('nowarp %s',[ARG('z')]),CALLA('pick %s',[ARG('z')])],3000)
main=[FLAG,R('looks_hide'),SET('t',1),SET('u',2),SET('n',0),SET('q',0),SET('moves',0),DELALL('L'),
      CALLA('sw %s %s',[VAR('t'),VAR('u')]),T('r_sw',J(VAR('t'),VAR('u'))),
      CALLA('sw %s %s',[None,'5']),T('r_sw2',J(VAR('t'),J('|',VAR('u')))),
      CALLA('outer %s',[3]),T('r_out',VAR('n')),
      CALLA('pick %s',[7]),T('r_p1',VAR('r')),CALLA('pick %s',['2']),T('r_p2',VAR('r')),CALLA('pick %s',['05']),T('r_p3',VAR('r')),
      CALLA('push %s',['a']),CALLA('push %s',[J('b','c')]),T('r_L',ALL('L')),T('r_Ln',LLEN('L')),
      CALLA('mv %s %s',[10,'-20']),T('r_mv',J(R('motion_xposition'),J(',',R('motion_yposition')))),
      CALLA('st %s',[4]),T('r_st',VAR('w')),
      CALLA('rec %s',[5]),T('r_rec',VAR('q')),
      CALLA('twice %s',['6']),T('r_tw',J(VAR('nw'),VAR('r'))),
      SET('k',0),REP(4,[CALLA('sw %s %s',[VAR('u'),VAR('t')]),CHG('k',1)]),T('r_loop',J(VAR('t'),J(VAR('u'),VAR('k')))),
      SET('ready',1),T('zz_done','yes')]
a.chain(main,None,0)
save('leaf.sb3',[target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True),target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1)],files,ext=[],broadcasts=[])
