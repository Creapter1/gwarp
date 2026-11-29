// node werr.js app.html proj1.sb3 proj2.sb3 ... -> for each project: made-code errors (could not make code) after 3 s of running
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const app=process.argv[2];const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader']});
for(const f of process.argv.slice(3)){const p=await b.newPage({viewport:{width:1440,height:900}});const warns=[];p.on('dialog',d=>d.dismiss());p.on('console',m=>{const t=m.text();if(/could not make code/.test(t))warns.push(t.slice(0,160))});
 await p.goto('file://'+app);await p.waitForTimeout(3000);await p.setInputFiles('#sb3ImportFile',f);await p.waitForTimeout(2500);await p.click('#greenFlagBtn');await p.waitForTimeout(3000);
 const s=await p.evaluate(()=>window.GW_FAST&&GW_FAST.stats);console.log(f.split('/').pop().padEnd(14),'compiled',s.compiled,'fellBack',s.fellBack,'err',s.lastError||'-',warns.length?('warnings '+warns.length):'');await p.close()}
await b.close()})();
