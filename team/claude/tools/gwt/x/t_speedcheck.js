// node t_speedcheck.js [app.html] : the desktop speed check saves one report ~20 s after the green flag (desktop bridge stubbed)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const app = process.argv[2] || '/home/claude/rel/app.html';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 150))); p.on('dialog', d => d.dismiss());
  await p.addInitScript(() => { window.__reps = []; window.gwApp = { saveBugReport: async (n, t) => { window.__reps.push({ n, t }); return { ok: true }; },
    hardware: async () => ({ cpu: { model: 'test CPU', threads: 2 }, ramGB: 7, freeRamGB: 3, gpus: [{ name: 'Test GPU', vramMB: 12288, freeMB: 9000 }] }), desktop: async () => ({ hardwareAcceleration: true }) }; });
  await p.goto('file://' + app); await p.waitForTimeout(3000);
  await p.setInputFiles('#sb3ImportFile', '/home/claude/priv/userproj/zombie.sb3');
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !document.getElementById('gw8ImportBusy') && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready), null, { timeout: 300000, polling: 250 });
  for (let i = 0; i < 12; i++) { const ok = await p.evaluate(() => { const d = document.getElementById('gw8Confirm'); const x = d && [...d.querySelectorAll('button')].find(y => /^(allow|load it)$/i.test(y.textContent.trim())); if (x) { x.click(); return true; } return false; }); await p.waitForTimeout(ok ? 2500 : 200); }
  await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('greenFlagBtn').click());
  await p.waitForTimeout(26000);
  const r = await p.evaluate(() => window.__reps); console.log('reports:', r.length); if (r[0]) console.log(r[0].n + '\n' + r[0].t);
  await p.evaluate(() => document.getElementById('stopBtn')?.click()); await p.waitForTimeout(1500);
  await p.evaluate(() => document.getElementById('greenFlagBtn').click()); await p.waitForTimeout(8000);
  console.log('second run within a minute -> reports still', await p.evaluate(() => window.__reps.length), '| page errors', errs.length, errs.slice(0, 2));
  await b.close(); process.exit(r.length === 1 ? 0 : 1);
})();
