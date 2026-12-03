const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const app = process.argv[2];
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.route(/cdn\.tailwindcss\.com|fonts\.googleapis|cdnjs\.cloudflare/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await p.route(/jszip@3\.10\.1/, r => r.fulfill({ path: '/home/claude/rel/lib/jszip.min.js', contentType: 'text/javascript' }));
  await p.goto('file://' + app); await p.waitForTimeout(3000);
  await p.setInputFiles('#sb3ImportFile', process.argv[3]);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !document.getElementById('gw8ImportBusy'), null, { timeout: 300000, polling: 250 });
  console.log(await p.evaluate(() => { const s = Engine.sprites[1] || Engine.sprites[0]; return JSON.stringify(Object.keys(s).slice(0, 80)) + '\nstage? ' + Object.keys(Engine).slice(0, 60).join(','); }));
  await b.close();
})();
