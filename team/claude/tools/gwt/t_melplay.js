// each of the 6 new melodies really plays as the lead: its notes are in the song (right rhythm, in range) and the song renders with sound
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('file://'+(process.argv[2]||'/home/claude/rel/app.html'));await p.waitForTimeout(3500);
await p.click('#gwMainTabSounds');await p.waitForTimeout(500);await p.click('#gwSndTab-song');await p.waitForTimeout(1500);
const NEW=['worst-day-echo','hose-runner','no-chose-dash','banding-line','menu-sparkle','super-fun-jump'];
const r=await p.evaluate(async NEW=>{const A=GW_SONG_ARRANGER,S=A.state,out={};
 const src=JSON.parse((document.documentElement.outerHTML.match(/const MEL_LIB = (\[.*?\]);\n/)||[])[1]||'[]');
 for(const id of NEW){A.useLibMelody(id);const m=src.find(x=>x.id===id),want=m.n.split(' ').map(t=>+t.split(',')[0]);
  const halves=[want.filter(s=>s<32),want.filter(s=>s>=32).map(s=>s-32)].map(a=>a.join());let match=0,range=[999,0];
  for(let q=0;q<S.parts;q++){const ns=A.melodyNotes(q);if(!ns.length)continue;const st=ns.map(n=>Math.round(n[0]*4)/4);ns.forEach(n=>{range[0]=Math.min(range[0],n[2]);range[1]=Math.max(range[1],n[2])});
   if(halves.some(h=>h&&h===st.map(x=>x*1).join()))match++;}
  const buf=await A.renderOffline(22050,1);const d=buf.getChannelData(0);let pk=0,ss=0;for(let i=0;i<d.length;i+=7){const v=Math.abs(d[i]);if(v>pk)pk=v;ss+=v*v;}
  out[id]={tune:S.tune,libMel:S.libMel,key:A.keyInfo().name,partsWithItsNotes:match,range,seconds:Math.round(buf.duration),peak:+pk.toFixed(2),rmsDb:Math.round(10*Math.log10(ss/(d.length/7)))};}
 return out},NEW);
let ok=!errs.length;for(const [id,v] of Object.entries(r)){if(!(v.tune==='mine'&&v.libMel===id&&v.partsWithItsNotes>0&&v.range[0]>=40&&v.range[1]<=100&&v.peak>0.05&&v.peak<=1&&v.rmsDb>-45))ok=false;}
console.log(ok?'PASS':'FAIL',JSON.stringify(r),errs.slice(0,3));await b.close()})();
