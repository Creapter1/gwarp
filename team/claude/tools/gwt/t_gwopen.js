// a project saved by G-Warp and opened again (File > Open, double-click) shows only the selected sprite's scripts; a .gb3 saves as .gb3
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[2]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);
await p.setInputFiles('#sb3ImportFile','/home/claude/gwt/big.sb3');
const idle=async()=>{for(let k=0,t0=Date.now();k<6&&Date.now()-t0<90000;){await p.waitForTimeout(250);k=(await p.evaluate(()=>!document.getElementById('gw8ImportBusy')&&!document.querySelector('.gwl-out')))?k+1:0;}};await idle();
await p.evaluate(async()=>{const r=await GW_FILES.buildSb3();window.__blob=r.blob;});
await p.evaluate(()=>{Engine.activeSpriteIndex=0;GW.showSpriteScripts(0)});await p.waitForTimeout(300);
await p.evaluate(async()=>{window.__ok=await GW_OPEN_FILE(new File([window.__blob],'saved again.gb3'))});await idle();await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const st=[...document.querySelectorAll('#workspaceCanvas > .block-stack')],vis=st.filter(x=>getComputedStyle(x).display!=='none');const a=String(Engine.activeSpriteIndex);
 return{ok:window.__ok,total:st.length,visible:vis.length,wrongOwner:vis.filter(x=>x.dataset.owner!==a).length,owners:new Set(st.map(x=>x.dataset.owner)).size,save:document.getElementById('gwcSaveSb3')?.textContent.trim()}});
const ok=r.ok&&r.total>100&&r.owners>5&&r.wrongOwner===0&&r.visible<r.total&&/\.gb3$/.test(r.save||'');
console.log(ok?'PASS':'FAIL',JSON.stringify(r),errs.slice(0,3));await b.close()})();
