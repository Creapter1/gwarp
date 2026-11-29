// run t1only.sb3 several times in one page and report T1 each time + where the My Block call spends time
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader']});const g=await b.newPage({viewport:{width:1440,height:900}});g.on('dialog',d=>d.dismiss());
await g.goto('file://'+(process.argv[3]||'/home/claude/dev/app.html'));await g.waitForTimeout(3500);await g.setInputFiles('#sb3ImportFile',process.argv[2]);await g.waitForTimeout(3000);
await g.evaluate(()=>{const rt=window.GW_FAST_RT;const T={};const wrap=(o,k)=>{const f=o[k];o[k]=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{T[k]=(T[k]||0)+performance.now()-t}}};['call','count','fv','run','chk','w','pass','tick'].forEach(k=>wrap(rt,k));window.__T=T;});
for(let r=0;r<4;r++){await g.evaluate(()=>{window.Engine.variables.zz_done='no';for(const k in window.__T)delete window.__T[k]});await g.click('#greenFlagBtn');const t0=Date.now();while(Date.now()-t0<20000){await g.waitForTimeout(200);if(await g.evaluate(()=>window.Engine.variables.zz_done==='yes'))break}
 console.log('run',r+1,'T1',(await g.evaluate(()=>window.Engine.variables.T1_count_loop)).toFixed(4),JSON.stringify(await g.evaluate(()=>Object.fromEntries(Object.entries(window.__T).map(([k,v])=>[k,+v.toFixed(3)])))));await g.click('#stopBtn').catch(()=>{});await g.waitForTimeout(400);}
await b.close()})();
