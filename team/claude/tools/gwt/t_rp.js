// big project: how long does G-Warp's own automatic restore point freeze the page? (Bug Hunter "Ice Age" while idle)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[2]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);
let t0=Date.now();await p.setInputFiles('#sb3ImportFile',process.argv[3]||'/home/claude/gwt/heavy.sb3');
await p.waitForFunction(()=>Engine.sprites.length>5,null,{timeout:120000});await p.waitForTimeout(8000);console.log('open s',(Date.now()-t0)/1000);
const r=await p.evaluate(async()=>{const L=[];const o=new PerformanceObserver(l=>{for(const e of l.getEntries())L.push(Math.round(e.duration))});o.observe({entryTypes:['longtask']});
 document.querySelector('#workspaceCanvas')?.dispatchEvent(new Event('input'));const t=performance.now();await GW_RESTORE.point('test',true);const d=performance.now()-t;await new Promise(r=>setTimeout(r,500));o.disconnect();
 return{ms:Math.round(d),long:L,max:Math.max(0,...L)}});
console.log(JSON.stringify(r),errs.slice(0,3));await b.close()})();
