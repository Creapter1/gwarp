// node warpstat.js project.sb3 -> what the "run without screen refresh" compiler did while the project ran (APP env = app.html)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('dialog', d => d.dismiss());
  if (process.env.OFF) await p.addInitScript(() => { window.GW_WARP_ON = false; });
  await p.goto('file://' + (process.env.APP || '/home/claude/rel/app.html')); await p.waitForTimeout(3500);
  await p.setInputFiles('#sb3ImportFile', process.argv[2]); await p.waitForTimeout(3000); await p.click('#greenFlagBtn');
  await p.waitForFunction(() => String(Engine.variables.ready) === '1', null, { timeout: 60000 }).catch(() => {});
  console.log(await p.evaluate(() => JSON.stringify({ ready: Engine.variables.ready, stats: GW_WARP.stats, sample: ['ws_txt', 'lq', 'mtx', 'cr6', 'hz_s', 'nn2', 'dtxt', 'pt_r'].map(k => k + '=' + Engine.variables[k]) })));
  console.log('errs', JSON.stringify(errs)); await b.close(); })();
