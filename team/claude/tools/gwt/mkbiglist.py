# Episode 5.3 (Claude): a project with a 60,000-item list (bigger than the undo limit of 50,000) for ep53/bigundo.js
from sbgen import *
files={};a=Sprite()
a.chain([FLAG,SET('n',0)],None,0)
st=target('Stage',{},[costume(files,'b1',BG('#ffffff'),240,180)],stage=True)
save('biglist.sb3',[st,target('A',a.B,[costume(files,'a',CIRC,30,30)],order=1)],files,ext=[],broadcasts=[])
import zipfile,json
z=zipfile.ZipFile('biglist.sb3');pj=json.loads(z.read('project.json'));names=z.namelist();data={n:z.read(n) for n in names};z.close()
pj['targets'][0]['lists']['big']=['big',[str(i) for i in range(60000)]];pj['targets'][0]['lists']['small']=['small',['a','b','c']]
data['project.json']=json.dumps(pj).encode()
z=zipfile.ZipFile('biglist.sb3','w');[z.writestr(n,d) for n,d in data.items()];z.close();print('wrote biglist.sb3')
