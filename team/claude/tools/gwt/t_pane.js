// sprite pane: top rows stay; only the sprite list and backdrop list scroll; no big pane scroll bar; the add-backdrop button stays on the Stage card
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const vp={width:+(process.env.W||1440),height:+(process.env.H||900)};const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:vp});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[2]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);
await p.setInputFiles('#sb3ImportFile','/home/claude/gwt/big.sb3');for(let k=0,t0=Date.now();k<6&&Date.now()-t0<90000;){await p.waitForTimeout(250);k=(await p.evaluate(()=>!document.getElementById('gw8ImportBusy')&&!document.querySelector('.gwl-out')))?k+1:0;}
await p.evaluate(()=>document.querySelectorAll('button').forEach(b=>b.textContent.trim()==='OK'&&b.click()));await p.waitForTimeout(300);
const m=()=>p.evaluate(()=>{const g=document.getElementById('spritesGrid'),w=document.getElementById('panelSprites').parentElement,i=document.getElementById('propName'),f=document.getElementById('gwFabStage'),c=document.getElementById('gw154BackdropCard');
 return{stage:Math.round(document.getElementById('gw154StageFrame').getBoundingClientRect().height),dock:document.getElementById('gwStageDock').clientHeight,kids:[...document.getElementById('gwStageDock').children].map(x=>(x.id||x.className.slice(0,20))+':'+x.offsetHeight).join(','),grid:[g.clientHeight,g.scrollHeight,g.scrollTop],wrap:[w.clientHeight,w.scrollHeight],info:Math.round(i.getBoundingClientRect().top),fab:Math.round(f.getBoundingClientRect().top-c.getBoundingClientRect().top),fabVis:f.style.visibility}});
const a=await m();const gb=await p.locator('#spritesGrid').boundingBox();await p.mouse.move(gb.x+60,gb.y+60);await p.mouse.wheel(0,400);await p.waitForTimeout(400);const c2=await m();
await p.screenshot({path:'/tmp/pane5.png'});
await p.click('[data-gw154-stage-view="large"]');await p.waitForTimeout(500);const d=await m();
const ok=a.grid[1]>a.grid[0]&&a.wrap[1]<=a.wrap[0]+1&&c2.grid[2]>0&&c2.info===a.info&&c2.fab===a.fab&&d.fab===a.fab&&d.wrap[1]<=d.wrap[0]+1;
console.log(ok?'PASS':'FAIL',JSON.stringify({a,c2,d}),errs.slice(0,3));await b.close()})();
