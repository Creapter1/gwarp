const H=require('/tmp/ep2/h.js');(async()=>{H.APP=process.argv[2];const t=await H.start(process.argv[3]);const p=t.p;await p.mouse.click(700,500);await t.openProject('/tmp/ep5/ep5.sb3');await p.waitForTimeout(1500);
const press=async k=>{await p.keyboard.press('Escape');await p.mouse.click(1250,320);await p.waitForTimeout(200);await p.keyboard.press(k);await p.waitForTimeout(1200);return p.evaluate(()=>(Engine.lists.Z||[]).length)};
const r={};r.fresh=await press('c');await p.evaluate(()=>{Engine.lists.Z=[]});
await p.evaluate(()=>document.getElementById('greenFlagBtn').click());await p.waitForTimeout(2500);r.afterFlag=await press('c');await p.evaluate(()=>{Engine.lists.Z=[]});
await p.evaluate(()=>document.getElementById('stopBtn').click());await p.waitForTimeout(500);r.afterStop=await press('c');await t.shot('keys-after-stop');console.log(JSON.stringify(r));await t.end();})();
