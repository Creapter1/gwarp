// node gw2.js project.sb3 [app] [runs] -> G-Warp only: run the bench project several times in one page (made code and JIT warm after run 1)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const sb3=process.argv[2],app=process.argv[3]||'/home/claude/rel/app.html',runs=+process.argv[4]||2;
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader']});const g=await b.newPage({viewport:{width:1440,height:900}});g.on('dialog',d=>d.dismiss());g.on('pageerror',e=>console.log('pageerror',e.message.slice(0,200)));
await g.goto('file://'+app);await g.waitForTimeout(3500);await g.setInputFiles('#sb3ImportFile',sb3);await g.waitForTimeout(3000);
for(let r=0;r<runs;r++){await g.evaluate(()=>{window.Engine.variables.zz_done='no'});await g.click('#greenFlagBtn');const t0=Date.now();while(Date.now()-t0<60000){await g.waitForTimeout(300);if(await g.evaluate(()=>window.Engine.variables.zz_done==='yes'))break}
 const v=await g.evaluate(()=>({...window.Engine.variables}));console.log('run',r+1,Object.entries(v).filter(([k])=>/^[TC]\d_/.test(k)).map(([k,x])=>k.split('_')[0]+'='+(typeof x==='number'&&x<50?x.toFixed(3):x)).join(' '));
 await g.click('#stopBtn').catch(()=>{});await g.waitForTimeout(500);}
console.log(JSON.stringify(await g.evaluate(()=>window.GW_FAST&&GW_FAST.stats)));await b.close()})();
