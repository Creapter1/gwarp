// node profrun.js project.sb3 [app] [ms] [top] -> self-time profile while the project runs (from green flag)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader']});const p=await b.newPage({viewport:{width:1440,height:900}});p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[3]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);await p.setInputFiles('#sb3ImportFile',process.argv[2]);await p.waitForTimeout(3000);
const c=await p.context().newCDPSession(p);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:200});await c.send('Profiler.start');
await p.click('#greenFlagBtn');await p.waitForTimeout(+process.argv[4]||5000);
const {profile}=await c.send('Profiler.stop');const self={};let tot=0;const dt=profile.timeDeltas;const byId={};profile.nodes.forEach(n=>byId[n.id]=n);
const cnt={};profile.samples.forEach((s,i)=>{cnt[s]=(cnt[s]||0)+(dt[i]||0)});
for(const id in cnt){const n=byId[id],f=n.callFrame;const k=(f.functionName||'(anon)')+' '+(f.url.split('/').pop()||'')+':'+f.lineNumber;self[k]=(self[k]||0)+cnt[id];tot+=cnt[id];}
const top=Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,+process.argv[5]||30);for(const [k,v] of top)console.log((v/1000).toFixed(0).padStart(6)+' ms '+(100*v/tot).toFixed(1).padStart(5)+'% '+k.slice(0,150));
console.log('total',(tot/1000).toFixed(0),'ms');await b.close()})();
