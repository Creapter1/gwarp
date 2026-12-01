const H=require('/tmp/ep2/h.js');(async()=>{H.APP=process.argv[2];const t=await H.start(process.argv[3]);const p=t.p;
await p.evaluate(()=>{window.__ev=[];addEventListener('keydown',e=>{if(e.ctrlKey)window.__ev.push('kd:'+e.key+(e.defaultPrevented?'(prev)':'')+' on '+(e.target.tagName+'#'+e.target.id).slice(0,40))},true);const oc=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type==='file')window.__ev.push('fileclick '+this.id+' act='+navigator.userActivation?.isActive);return oc.apply(this,arguments)}});
const res=[];
for(let i=0;i<8;i++){const r={i};
 try{await p.mouse.click(700,500);const fc=p.waitForEvent('filechooser',{timeout:6000});await p.keyboard.press('Control+o');const c=await fc;await c.setFiles('/tmp/ep5/ep5.sb3');r.open='ok';}catch(e){r.open='NO WINDOW';}
 await p.waitForTimeout(2500);
 try{const dl=p.waitForEvent('download',{timeout:8000});await p.keyboard.press('Control+s');await (await dl).saveAs('/tmp/ep5/ctrlo-'+i+'.sb3');r.save='ok';}catch(e){r.save='NO DOWNLOAD';}
 await p.waitForTimeout(800);
 r.ev=await p.evaluate(()=>{const x=window.__ev;window.__ev=[];return x.join(' | ').slice(0,300)});r.active=await p.evaluate(()=>{const a=document.activeElement;return a.tagName+'#'+a.id+'.'+String(a.className).slice(0,30)});res.push(r);}
for(const r of res)console.log(JSON.stringify(r));await t.end();})();
