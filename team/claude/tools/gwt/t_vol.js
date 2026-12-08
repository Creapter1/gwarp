// stage bar speaker: hover shows a 0-100 slider for the whole game; click mutes; sounds go through it
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[2]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);
await p.setInputFiles('#sb3ImportFile','/home/claude/gwt/cln.sb3');await p.waitForTimeout(3000);
await p.hover('#gwVolBtn');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/vol_hover.png',clip:{x:940,y:96,width:500,height:120}});
const vis=await p.evaluate(()=>getComputedStyle(document.querySelector('.gw-vol-pop')).display);
await p.hover('#gwVolRange');const bb=await p.locator('#gwVolRange').boundingBox();await p.mouse.down();await p.mouse.move(bb.x+bb.width*0.8,bb.y+bb.height/2);await p.mouse.up();await p.waitForTimeout(200);const vis2=await p.evaluate(()=>getComputedStyle(document.querySelector('.gw-vol-pop')).display);
await p.evaluate(()=>{const r=document.getElementById('gwVolRange');r.value='30';r.dispatchEvent(new Event('input',{bubbles:true}))});
await p.click('#greenFlagBtn');await p.waitForTimeout(500);
const a=await p.evaluate(()=>{const recs=[...GW_V1590_COMPAT.playing];const g=recs[0]?.gain;let master=null;try{const ctx=g.context;master=null;}catch{}return{vol:GW_VOLUME.get(),level:GW_VOLUME.level(),num:document.getElementById('gwVolNum').textContent,icon:document.querySelector('#gwVolBtn i').className,recs:recs.length}});
await p.click('#gwVolBtn');await p.waitForTimeout(200);const m=await p.evaluate(()=>({muted:GW_VOLUME.isMuted(),level:GW_VOLUME.level(),icon:document.querySelector('#gwVolBtn i').className,title:document.getElementById('gwVolBtn').title}));
await p.mouse.move(200,400);await p.waitForTimeout(200);const vis3=await p.evaluate(()=>getComputedStyle(document.querySelector('.gw-vol-pop')).display);
await p.click('#gwVolBtn');const u=await p.evaluate(()=>({muted:GW_VOLUME.isMuted(),level:GW_VOLUME.level()}));
const ok=vis==='flex'&&vis2==='flex'&&vis3==='none'&&a.vol===30&&a.level===0.3&&a.num==='30'&&/volume-low/.test(a.icon)&&m.muted&&m.level===0&&/xmark/.test(m.icon)&&!u.muted&&u.level===0.3;
console.log(ok?'PASS':'FAIL',JSON.stringify({vis,vis2,vis3,a,m,u}),errs.slice(0,3));await b.close()})();
