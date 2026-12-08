// Song maker: Surprise uses the whole melody library (all 90, the 6 new ones too, none repeated before all came up),
// the other surprises make a new tune (a library melody does not stick), a melody the user made stays; the Melody list has them all
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[2]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);
await p.click('#gwMainTabSounds');await p.waitForTimeout(500);await p.click('#gwSndTab-song');await p.waitForTimeout(1500);
const NEW=['worst-day-echo','hose-runner','no-chose-dash','banding-line','menu-sparkle','super-fun-jump'];
const r=await p.evaluate(async NEW=>{const A=GW_SONG_ARRANGER,S=A.state,lib=A.melodyLib().map(m=>m.id);
 const opts=[...document.querySelectorAll('#gwArrLib option')].map(o=>o.value).filter(Boolean);
 const seen=[],tunes=new Set();let libN=0,stuck=0,prev=null;
 // through the DJ deck, like the owner (it clicks the hidden Surprise button)
 for(let i=0;i<420;i++){document.getElementById('gwArrSurprise').click();const id=S.libMel||'';if(id){libN++;seen.push(id);}
   const sig=JSON.stringify(A.melodyNotes?A.melodyNotes():S.myMelody)+'|'+S.genre+'|'+S.seed;if(sig===prev)stuck++;prev=sig;}
 const firstLap=seen.slice(0,lib.length),uniqFirst=new Set(firstLap).size;
 // Undo after a surprise brings the song back, for both kinds of surprise
 let undoOk=0;for(let i=0;i<12;i++){const before=JSON.stringify([S.libMel,S.tune,S.genre,S.seed,S.myMelody]);document.getElementById('gwArrSurprise').click();document.getElementById('gwArrUndo').click();if(JSON.stringify([S.libMel,S.tune,S.genre,S.seed,S.myMelody])===before)undoOk++;}
 // a melody the user made himself stays through Surprise
 A.setMyMelody([{step:0,len:4,deg:0},{step:4,len:4,deg:2},{step:8,len:8,deg:4}]);const mine=JSON.stringify(S.myMelody);
 for(let i=0;i<20;i++)document.getElementById('gwArrSurprise').click();const kept=JSON.stringify(S.myMelody)===mine&&S.tune==='mine'&&!S.libMel;
 return{library:lib.length,listed:opts.length,listedNew:NEW.filter(x=>opts.includes(x)).length,surprises:420,withLibMelody:libN,distinct:new Set(seen).size,
   newSeen:NEW.filter(x=>seen.includes(x)),firstLapUnique:uniqFirst,firstLapLen:firstLap.length,sameAsBefore:stuck,userMelodyKept:kept,undoOk,status:document.getElementById('gwArrStatus')?.textContent||''}},NEW);
const ok=r.library===90&&r.listed===90&&r.listedNew===6&&r.withLibMelody>150&&r.withLibMelody<270&&r.distinct===90&&r.newSeen.length===6&&r.firstLapUnique===r.firstLapLen&&r.sameAsBefore===0&&r.userMelodyKept&&r.undoOk===12&&!errs.length;
console.log(ok?'PASS':'FAIL',JSON.stringify(r),errs.slice(0,3));await b.close()})();
