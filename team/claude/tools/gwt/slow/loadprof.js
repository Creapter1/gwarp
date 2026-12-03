// node loadprof.js <project.sb3> [out.cpuprofile] [app] -> how long G-Warp takes to open a project, with a CPU profile of the opening
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const fs = require('fs');
const [sb3, out, app] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8000'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (app || '/home/claude/rel/app.html')); await p.waitForTimeout(3500);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
  if (process.env.PAUSEANIM) await p.addStyleTag({ content: '*{animation-play-state:paused!important}' });
  const t0 = Date.now(); await p.setInputFiles('#sb3ImportFile', sb3);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting, null, { timeout: 900000, polling: 100 });
  const t1 = Date.now();
  await p.waitForFunction(() => !window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready, null, { timeout: 900000, polling: 200 }).catch(() => {});
  const t2 = Date.now();
  const { profile } = await cdp.send('Profiler.stop'); if (out) fs.writeFileSync(out, JSON.stringify(profile));
  console.log(JSON.stringify({ open_s: (t1 - t0) / 1000, costumes_ready_s: (t2 - t0) / 1000, report: await p.evaluate(() => window.GW_LAST_SB3_IMPORT && { seconds: GW_LAST_SB3_IMPORT.seconds, blocks: GW_LAST_SB3_IMPORT.blocks, scripts: GW_LAST_SB3_IMPORT.scripts }) }));
  await b.close();
})();
