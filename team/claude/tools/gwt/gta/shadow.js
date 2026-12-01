// GTA: do the My Block inputs named like variables (Set P1 x1 y1 z1 sets variable x1 to input x1) reach the variables?
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (process.env.APP || '/home/claude/rel/app.html')); await p.waitForTimeout(3500); await p.setInputFiles('#sb3ImportFile', process.argv[2]);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 180000 }); await p.waitForTimeout(5000);
  await p.click('#greenFlagBtn'); await p.waitForTimeout(3000);
  console.log(JSON.stringify(await p.evaluate(() => {
    const G8 = window.GW8, d = G8.customDefs && G8.customDefs['Set P1 %s %s %s'];
    const E = window.Engine, r = E.sprites.find(s => s.name === 'render');
    const call = document.querySelector('#workspaceCanvas .scratch-block[data-type="call_custom"][data-proc="Set P1 %s %s %s"]');
    return { params: d && d.params, defKeys: d && Object.keys(d), local: r && r.localVars && ['x1', 'y1', 'z1'].map(k => [k, r.localVars[k]]), global: ['x1', 'y1', 'z1'].map(k => [k, E.variables[k]]),
      body: d && d.definition && [...d.definition.querySelectorAll(':scope > .block-c-body > .scratch-block')].map(x => x.dataset.type + ' ' + (x.querySelector('select') || {}).value + ' ' + ((x.querySelector('.gw-input-slot') || {}).getAttribute ? x.querySelector('.gw-input-slot').getAttribute('data-expr') : '')).slice(0, 4) };
  }), null, 1));
  await b.close();
})();
