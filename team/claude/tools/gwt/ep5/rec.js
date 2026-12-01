const H=require('/tmp/ep2/h.js');(async()=>{H.APP=process.argv[2];const t=await H.start(process.argv[3]);const p=t.p;const toasts=[];
await p.evaluate(()=>{window.__tl=[];const o=GW.toast;GW.toast=function(m){window.__tl.push(String(m).slice(0,120));return o.apply(this,arguments)}});
await p.mouse.click(700,500);await t.openProject('/tmp/ep5/ep5rec.sb3');await p.waitForTimeout(1500);
const V=k=>p.evaluate(k=>String(Engine.variables[k]),k);const mem=()=>p.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1048576));
const flag=async()=>{await p.evaluate(()=>{Engine.variables.zz_done='';document.getElementById('greenFlagBtn').click()});for(let i=0;i<600;i++){await p.waitForTimeout(100);if(await V('zz_done')==='yes')break;}};
const key=async k=>{await p.keyboard.press('Escape');await p.mouse.click(1250,320);await p.waitForTimeout(200);await p.keyboard.press(k);};
const R={};const t0=Date.now();await flag();R.flagSec=(Date.now()-t0)/1000;R.R3_ms=await V('R3_ms');R.R3_q=await V('R3_q');R.R4_u=await V('R4_u');R.memAfterDeep=await mem();
for(const k of ['w','s']){await key(k);await p.waitForTimeout(4000);const v=await V(k);const fpsBusy=await t.fps();await p.evaluate(()=>document.getElementById('stopBtn').click());await p.waitForTimeout(800);
 R[k]={count:v,fpsWhileRunning:fpsBusy,threadsAfterStop:await p.evaluate(()=>Engine.threads.length),fpsAfterStop:await t.fps(),memMB:await mem(),errors:t.log.filter(x=>x.kind==='ERROR').length};
 await t.shot('inf-'+k);await flag();}
R.toasts=[...new Set(await p.evaluate(()=>window.__tl))].filter(x=>/call|limit|recurs/i.test(x));console.log(JSON.stringify(R));await t.end();})();
