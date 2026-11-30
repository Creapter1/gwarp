// node fair.js project.sb3 [runs=3] [app]  -> TurboWarp (packaged, closed box) and G-Warp, one after the other, N times each, alternating;
// prints every run and the middle value per row. Same machine, fresh page per run. (lane A, 29 Nov 2026)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');const fs=require('fs');const {execSync}=require('child_process');
const sb3=process.argv[2],runs=+process.argv[3]||3,app=process.argv[4]||process.env.APP||'/home/claude/rel/app.html',limit=60000;
const pick=v=>Object.fromEntries(Object.entries(v).filter(([k])=>/^[TC]\d_/.test(k)));
(async()=>{const html='/home/claude/tw/pk/out_'+require('path').basename(sb3)+'.html';if(!fs.existsSync(html))execSync('node /home/claude/tw/pk/pack.js '+JSON.stringify(sb3)+' '+JSON.stringify(html),{stdio:'inherit'});
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader']});
 const wait=async(p,f)=>{const t0=Date.now();while(Date.now()-t0<limit){await p.waitForTimeout(300);if(await p.evaluate(f).catch(()=>false))break}};
 const tw=async()=>{const p=await b.newPage({viewport:{width:1000,height:800}});await p.goto('file://'+html);await p.waitForFunction(()=>window.vm&&window.vm.runtime&&window.vm.runtime.targets.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
   await p.evaluate(()=>{try{window.scaffolding.start()}catch(e){}try{window.scaffolding.greenFlag()}catch(e){window.vm.greenFlag()}});
   const vars=()=>{const o={};for(const t of window.vm.runtime.targets)if(t.isStage)for(const id in t.variables){const v=t.variables[id];if(v.type==='')o[v.name]=v.value}return o};
   await wait(p,()=>{for(const t of window.vm.runtime.targets)if(t.isStage)for(const id in t.variables)if(t.variables[id].name==='zz_done'&&t.variables[id].value==='yes')return true;return false});const o=pick(await p.evaluate(vars));await p.close();return o};
 const gw=async()=>{const g=await b.newPage({viewport:{width:1440,height:900}});g.on('dialog',d=>d.dismiss());await g.goto('file://'+app);await g.waitForTimeout(3500);await g.setInputFiles('#sb3ImportFile',sb3);await g.waitForTimeout(3000);await g.evaluate(()=>document.getElementById('greenFlagBtn').click());await wait(g,()=>window.Engine.variables.zz_done==='yes');const o=pick(await g.evaluate(()=>({...window.Engine.variables})));await g.close();return o};
 const R={tw:[],gw:[]};for(let i=0;i<runs;i++){R.tw.push(await tw());R.gw.push(await gw());console.log('run',i+1,'done')}
 const med=a=>{const s=a.filter(x=>typeof x==='number').sort((x,y)=>x-y);return s.length?s[(s.length-1)>>1]:NaN};const f=v=>typeof v!=='number'?String(v):v<50?v.toFixed(3):String(Math.round(v));
 console.log('row'.padEnd(24),'TurboWarp runs'.padEnd(28),'G-Warp runs'.padEnd(28),'TW mid'.padStart(10),'GW mid'.padStart(10),' better');
 for(const k of Object.keys(R.tw[0])){const a=R.tw.map(r=>r[k]),g=R.gw.map(r=>r[k]),ma=med(a),mg=med(g);const hi=/^C/.test(k);const win=ma===mg?'same':(hi?mg>ma:mg<ma)?'G-Warp':'TurboWarp';
  console.log(k.padEnd(24),a.map(f).join(' ').padEnd(28),g.map(f).join(' ').padEnd(28),f(ma).padStart(10),f(mg).padStart(10),' '+win)}
 await b.close()})();
