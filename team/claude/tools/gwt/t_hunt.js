// Bug Hunter: a freeze while nobody uses G-Warp gives no trophy; the same freeze right after a click does
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[2]||'/home/claude/rel/app.html'));await p.waitForTimeout(17000);
const got=()=>p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('gwarp-bughunter')||'{}')));
await p.evaluate(()=>setTimeout(()=>{const t=performance.now();while(performance.now()-t<1300){}},0));await p.waitForTimeout(1400);await p.waitForTimeout(800);const idle=await got();
await p.mouse.click(700,500);await p.waitForTimeout(100);await p.evaluate(()=>setTimeout(()=>{const t=performance.now();while(performance.now()-t<1300){}},0));await p.waitForTimeout(1400);await p.waitForTimeout(800);const busy=await got();
const ok=!idle.includes('freeze')&&busy.includes('freeze');console.log(ok?'PASS':'FAIL',JSON.stringify({idle,busy}),errs.slice(0,3));await b.close()})();
