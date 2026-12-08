// clone sounds: every clone's copy plays (overlap), a clone's volume changes only its own sounds, live
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[2]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);
await p.setInputFiles('#sb3ImportFile','/home/claude/gwt/cln.sb3');await p.waitForTimeout(3000);
await p.click('#greenFlagBtn');await p.waitForTimeout(700);
const r=await p.evaluate(()=>{const recs=[...GW_V1590_COMPAT.playing].filter(x=>x.name==='beep');return{n:recs.length,clones:recs.filter(x=>x.sprite.isClone).length,gains:recs.map(x=>x.gain&&+x.gain.gain.value.toFixed(2)),rootvol:Engine.variables.rootvol,clonevol:Engine.variables.clonevol,root:Engine.sprites.find(s=>s.name==='A'&&!s.isClone).volume,master:window.GW_VOLUME?.get()}});
const ok=r.n===4&&r.clones===3&&r.gains.filter(g=>g===0.2).length===3&&r.gains.filter(g=>g===1).length===1&&String(r.rootvol)==='100'&&String(r.clonevol)==='20';
console.log(ok?'PASS':'FAIL',JSON.stringify(r),errs.slice(0,3));await b.close()})();
