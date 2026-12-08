// website: the random Scratch projects strip (stubbed Scratch answers: numbers divisible by 3 are "shared")
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const page=async(b,opt={},offline=false)=>{const c=await b.newContext({viewport:opt.vp||{width:1440,height:900},reducedMotion:opt.rm||'no-preference'});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message.slice(0,160)));
 let n=0;await p.route(/trampoline\.turbowarp\.(org|xyz)\/api\/projects\/(\d+)/,async r=>{if(opt.delay)await new Promise(w=>setTimeout(w,opt.delay));if(offline===true||n++<offline)return r.abort();const id=+r.request().url().match(/projects\/(\d+)/)[1];
   if(id%3)return r.fulfill({status:404,contentType:'application/json',body:'{"code":"NotFound"}'});r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({id,title:'Test game '+id,author:{username:'maker'+(id%97)}})})});
 await p.route(/cdn2\.scratch\.mit\.edu/,r=>r.fulfill({status:200,contentType:'image/png',body:PNG}));await p.route(/api\.github\.com/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
 await p.goto('file://'+(process.env.SITE||'/home/claude/site/index.html'));if(!opt.noScroll)await p.evaluate(()=>document.getElementById('projBar').scrollIntoView({block:'center'}));return p;};
const X=p=>p.evaluate(()=>{const m=/translateX\((-?[\d.]+)px\)/.exec(document.getElementById('projTrack').style.transform||'');return m?+m[1]:0});
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const R={};
 let p=await page(b);await p.waitForTimeout(3500);
 R.cards=await p.evaluate(()=>[...document.querySelectorAll('#projTrack .proj')].map(d=>({open:d.querySelector('.open').getAttribute('href'),by:d.querySelector('.by').textContent,byHref:d.querySelector('.by').href,img:d.querySelector('img').src,title:d.querySelector('b').textContent})));
 R.nCards=R.cards.length;R.allValid=R.cards.every(c=>{const id=+c.open.match(/#scratch=(\d{10})$/)?.[1];return id&&id%3===0&&c.title==='Test game '+id&&c.by==='by maker'+(id%97)&&c.byHref==='https://scratch.mit.edu/users/maker'+(id%97)&&c.img.includes(id+'_480x360')});
 R.msgGone=await p.evaluate(()=>!document.getElementById('projMsg'));
 const x0=await X(p);await p.waitForTimeout(1000);const x1=await X(p);R.movedPerSec=Math.round(x0-x1);
 const first0=R.cards[0]?.open;await p.waitForTimeout(11000);R.firstAfter=await p.evaluate(()=>document.querySelector('#projTrack .proj .open')?.getAttribute('href'));R.firstLeft=R.firstAfter!==first0;
 R.nAfter=await p.evaluate(()=>document.querySelectorAll('#projTrack .proj').length);
 const bb=await p.locator('#projBar').boundingBox();await p.mouse.move(bb.x+300,bb.y+80);await p.waitForTimeout(300);const h0=await X(p);await p.waitForTimeout(1000);const h1=await X(p);R.stopsOnHover=Math.abs(h0-h1)<1;
 await p.mouse.move(5,5);await p.waitForTimeout(1000);R.goesAgain=(await X(p))<h1-10;
 await p.screenshot({path:'/tmp/site_proj.png',clip:{x:0,y:Math.max(0,bb.y-140),width:1440,height:420}});R.errs=p.errs;
 p=await page(b,{rm:'reduce'});await p.waitForTimeout(2500);R.reduced={cards:await p.evaluate(()=>document.querySelectorAll('#projTrack .proj').length),x:await X(p)};
 p=await page(b,{noScroll:true});await p.waitForTimeout(3000);R.prefill={cards:await p.evaluate(()=>document.querySelectorAll('#projTrack .proj').length),x:await X(p),inView:await p.evaluate(()=>document.getElementById('projBar').getBoundingClientRect().top<innerHeight)};   // fills before you scroll down, slides only when seen
 p=await page(b,{delay:400});await p.waitForTimeout(2000);R.slowStart={cards:await p.evaluate(()=>document.querySelectorAll('#projTrack .proj').length),x:await X(p)};await p.waitForTimeout(10000);R.slowStart.xLater=await X(p);   // fills first, then slides
 p=await page(b,{vp:{width:390,height:844}});await p.waitForTimeout(3000);const mb=await p.locator('#projects').boundingBox();await p.screenshot({path:'/tmp/site_proj_phone.png',clip:{x:0,y:Math.max(0,mb.y),width:390,height:520}});
 R.phoneOverflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
 p=await page(b,{},6);await p.waitForTimeout(23000);R.offlineMsg=await p.evaluate(()=>document.getElementById('projMsg')?.textContent);   // 3 failed tries (6 requests)...
 await p.waitForTimeout(11000);R.backAfterOutage=await p.evaluate(()=>({cards:document.querySelectorAll('#projTrack .proj').length,msg:!!document.getElementById('projMsg')}));   // ...then Scratch answers again
 const ok=R.prefill.cards>=4&&R.prefill.x===0&&!R.prefill.inView&&R.slowStart.cards>=1&&R.slowStart.x===0&&R.slowStart.xLater<0&&R.backAfterOutage.cards>=1&&!R.backAfterOutage.msg&&R.nCards>=4&&R.allValid&&R.msgGone&&R.movedPerSec>=25&&R.movedPerSec<=45&&R.firstLeft&&R.stopsOnHover&&R.goesAgain&&R.reduced.cards>=4&&R.reduced.x===0&&!R.phoneOverflow&&/didn’t answer/.test(R.offlineMsg||'')&&!R.errs.length;
 delete R.cards;console.log(ok?'PASS':'FAIL',JSON.stringify(R));await b.close()})();
