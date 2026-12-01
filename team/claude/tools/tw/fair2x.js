// node fair2x.js project.sb3 [runs=3] [appNew] [appOld] -> TurboWarp vs two G-Warp builds, taking turns in the same run -> the owner's fair test: per engine ONE page, a warm-up run, then N measured runs, middle value.
// TurboWarp = its own packager's output (closed box, compiler on, 30 FPS, Turbo off). Engines alternate per run: TW, G-Warp, TW, ... Both engines get their green flag from page code (TurboWarp: greenFlag(), G-Warp: the button's own click) - no mouse on either side.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');const fs=require('fs');const {execSync}=require('child_process');
const sb3=process.argv[2],runs=+process.argv[3]||3,app=process.argv[4]||'/home/claude/rel/app.html',app2=process.argv[5]||'/home/claude/pm/app.html',limit=60000;
const pick=v=>Object.fromEntries(Object.entries(v).filter(([k])=>/^[TC]\d_/.test(k)));
(async()=>{const html='/home/claude/tw/pk/out_'+require('path').basename(sb3)+'.html';if(!fs.existsSync(html))execSync('node /home/claude/tw/pk/pack.js '+JSON.stringify(sb3)+' '+JSON.stringify(html),{stdio:'inherit'});
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader']});
 const wait=async(p,f)=>{const t0=Date.now();while(Date.now()-t0<limit){await p.waitForTimeout(250);if(await p.evaluate(f).catch(()=>false))break}};
 // TurboWarp page
 const tp=await b.newPage({viewport:{width:1000,height:800}});await tp.goto('file://'+html);await tp.waitForFunction(()=>window.vm&&window.vm.runtime&&window.vm.runtime.targets.length>0,null,{timeout:60000});await tp.waitForTimeout(1500);
 await tp.evaluate(()=>{try{window.scaffolding.start()}catch(e){}});
 const twVars=()=>{const o={};for(const t of window.vm.runtime.targets)if(t.isStage)for(const id in t.variables){const v=t.variables[id];if(v.type==='')o[v.name]=v.value}return o};
 const twDone=()=>{for(const t of window.vm.runtime.targets)if(t.isStage)for(const id in t.variables)if(t.variables[id].name==='zz_done'&&t.variables[id].value==='yes')return true;return false};
 const twRun=async()=>{await tp.evaluate(()=>{for(const t of window.vm.runtime.targets)if(t.isStage)for(const id in t.variables)if(t.variables[id].name==='zz_done')t.variables[id].value='no';try{window.scaffolding.greenFlag()}catch(e){window.vm.greenFlag()}});await wait(tp,twDone);const o=pick(await tp.evaluate(twVars));await tp.evaluate(()=>{try{window.vm.stopAll()}catch(e){}});await tp.waitForTimeout(400);return o};
 // G-Warp page
 const g=await b.newPage({viewport:{width:1440,height:900}});g.on('dialog',d=>d.dismiss());await g.goto('file://'+app);await g.waitForTimeout(3500);await g.setInputFiles('#sb3ImportFile',sb3);await g.waitForTimeout(3000);
 const gwRun=async()=>{await g.evaluate(()=>{window.Engine.variables.zz_done='no'});await g.evaluate(()=>document.getElementById('greenFlagBtn').click());await wait(g,()=>window.Engine.variables.zz_done==='yes');const o=pick(await g.evaluate(()=>({...window.Engine.variables})));await g.click('#stopBtn').catch(()=>{});await g.waitForTimeout(400);return o};
 // G-Warp page
 const g2=await b.newPage({viewport:{width:1440,height:900}});g2.on('dialog',d=>d.dismiss());await g2.goto('file://'+app2);await g2.waitForTimeout(3500);await g2.setInputFiles('#sb3ImportFile',sb3);await g2.waitForTimeout(3000);
 const gwRun2=async()=>{await g2.evaluate(()=>{window.Engine.variables.zz_done='no'});await g2.evaluate(()=>document.getElementById('greenFlagBtn').click());await wait(g2,()=>window.Engine.variables.zz_done==='yes');const o=pick(await g2.evaluate(()=>({...window.Engine.variables})));await g2.click('#stopBtn').catch(()=>{});await g2.waitForTimeout(400);return o};
 await twRun();await gwRun();await gwRun2();console.log('warm-up done');
 const R={tw:[],gw:[],g2:[]};for(let i=0;i<runs;i++){const o=[['tw',twRun],['gw',gwRun],['g2',gwRun2]];if(i%2)o.reverse();for(const [k,fn] of o)R[k].push(await fn());console.log('run',i+1,'done')}
 const med=a=>{const s=a.filter(x=>typeof x==='number').sort((x,y)=>x-y);return s.length?s[(s.length-1)>>1]:NaN};const f=v=>typeof v!=='number'?String(v):v<50?v.toFixed(3):String(Math.round(v));
 console.log('row'.padEnd(24),'TW mid'.padStart(8),'new mid'.padStart(8),'old mid'.padStart(8),'  new vs TW','  old vs TW');
 for(const k of Object.keys(R.tw[0])){const ma=med(R.tw.map(r=>r[k])),mn=med(R.gw.map(r=>r[k])),mo=med(R.g2.map(r=>r[k]));const hi=/^C/.test(k);const w=x=>x===ma?'same':(hi?x>ma:x<ma)?'G-Warp':'TurboWarp';
  console.log(k.padEnd(24),f(ma).padStart(8),f(mn).padStart(8),f(mo).padStart(8),'  '+w(mn).padEnd(10),'  '+w(mo))}
 await b.close()})();
