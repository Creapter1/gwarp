// node dumpsrc.js project.sb3 [app] [ms] -> full source of every made script (with its hot-loop functions)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader']});const p=await b.newPage({viewport:{width:1440,height:900}});p.on('dialog',d=>d.dismiss());p.on('pageerror',e=>console.log('pageerror',e.message.slice(0,200)));
 await p.addInitScript(()=>{const F=window.Function;window.__made=[];window.Function=new Proxy(F,{construct(t,a){const s=a[a.length-1];if(/function\*\(th,rt\)/.test(s))window.__made.push(s);return Reflect.construct(t,a)}});});
 await p.goto('file://'+(process.argv[3]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);await p.setInputFiles('#sb3ImportFile',process.argv[2]);await p.waitForTimeout(3000);await p.click('#greenFlagBtn');await p.waitForTimeout(+process.argv[4]||3000);
 const m=await p.evaluate(()=>window.__made);for(const s of m){console.log('=====');console.log(s)}await b.close()})();
