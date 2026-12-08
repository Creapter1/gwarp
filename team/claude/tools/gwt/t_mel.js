// the 6 new melodies (owner's songs, 70% new) are in the melody library, load, set their key and play the lead
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[2]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);
const ids=['worst-day-echo','hose-runner','no-chose-dash','banding-line','menu-sparkle','super-fun-jump'];
const r=await p.evaluate(async ids=>{const A=window.GW_SONG_ARRANGER;const lib=A.melodyLib();const out={total:lib.length,found:ids.filter(i=>lib.some(m=>m.id===i)),keys:{}};
 for(const id of ids){try{A.useLibMelody(id);await new Promise(r=>setTimeout(r,120));const k=A.keyInfo();out.keys[id]=[k.root,k.name,k.bpm]}catch(e){out.keys[id]='ERR '+e.message}}return out},ids);
const want={'worst-day-echo':3,'hose-runner':2,'no-chose-dash':0,'banding-line':9,'menu-sparkle':1,'super-fun-jump':1};
const ok=r.total===90&&r.found.length===6&&Object.entries(want).every(([i,k])=>Array.isArray(r.keys[i])&&r.keys[i][0]===k)&&!errs.length;
console.log(ok?'PASS':'FAIL',JSON.stringify(r),errs.slice(0,3));await b.close()})();
