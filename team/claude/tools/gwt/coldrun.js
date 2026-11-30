// node dump9.js project.sb3 [flags=5] -> per green flag: how many scripts were re-made, and the time of each hot loop
const H = require('/tmp/ep2/h.js');
(async () => {
  H.APP = process.env.APP || '/home/claude/rel/app.html';
  const t = await H.start('/tmp/ep4/run/dump'); const p = t.p;
  await p.evaluate(() => {
    const F = window.Function; window.__nc = 0; window.__hl = [];
    window.Function = new Proxy(F, {
      construct(T, a) {
        if (a[0] === 'E' && a[1] === 'K') {
          window.__nc++;
          a[2] = a[2].replace(/function (HF\d+)\(th,rt,o\)\{/g, (m, nm) => m + 'const __t0=performance.now(),__nm="' + nm + '";')
            .replace(/o\.n=n;o\.r=r;/g, 'window.__hl.push(__nm+":"+(performance.now()-__t0).toFixed(1));o.n=n;o.r=r;');
        }
        return new T(...a);
      }, apply(T, th, a) { return T(...a); }
    });
  });
  await p.waitForTimeout(1500);
  await p.evaluate(()=>{const FR=window.GW_FAST_RT;window.__ct=[];if(FR){for(const k of ['call','count','tick','w','chk','vh','lh','pass']){const o=FR[k];if(typeof o!=='function')continue;FR[k]=function(){const t=performance.now();try{return o.apply(this,arguments)}finally{const d=performance.now()-t;if(d>=0.15)window.__ct.push(k+':'+d.toFixed(2))}}}}});
  if (process.env.OFF) await p.evaluate(k => { for (const x of k.split(',')) window[x] = false; }, process.env.OFF);
  await p.mouse.click(700, 500); await t.openProject(process.argv[2]);await p.waitForTimeout(2500);
  const n = +process.argv[3] || 5;
  for (let i = 0; i < n; i++) {
    await p.evaluate(() => { window.__hl = []; Engine.variables.zz_done = 'no'; });
    await p.evaluate(()=>document.getElementById('greenFlagBtn').click());
    for (let k = 0; k < 4; k++) { await p.waitForTimeout(250); if (await p.evaluate(() => Engine.variables.zz_done === 'yes')) break; }
    const o = await p.evaluate(() => ({ nc: window.__nc, hl: window.__hl.filter(x => parseFloat(x.split(':')[1]) >= 0).slice(0,8).join(' '),
      T: Object.entries(Engine.variables).filter(([k]) => /^T\d_/.test(k)).map(([k, v]) => k.slice(0,5)+'='+(+v).toFixed(3)).join(' ') }));
    console.log('flag', i + 1, 'made:', o.nc, '|', o.hl, '|', o.T, '| slow rt:', await p.evaluate(()=>{const c=window.__ct;window.__ct=[];return c.slice(0,30).join(' ')}));
  }
  await t.end();
})();
