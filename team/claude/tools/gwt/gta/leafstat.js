// how many My Block calls were written in place (leafCall) after loading a project and pressing the green flag
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss()); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('file://' + (process.env.APP || '/home/claude/rel/app.html')); await p.waitForTimeout(3500); await p.setInputFiles('#sb3ImportFile', process.argv[2]);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 180000 }); await p.waitForTimeout(3000);
  await p.click('#greenFlagBtn'); await p.waitForTimeout(+(process.argv[3] || 3000));
  console.log(JSON.stringify(await p.evaluate(() => { const s = window.GW_FAST && GW_FAST.stats; return s && { leafCalls: s.leafCalls, compiled: s.compiled, lastError: s.lastError, wentStale: s.wentStale }; })), errs);
  await b.close();
})();
