// Episode 5.2: open the Animation editor on the default G-Spark (Rig mode + Animate mode) and take pictures
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness'); const fs = require('fs');
(async () => {
  const [app, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const msgs = []; p.on('pageerror', e => msgs.push('PAGEERROR ' + e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' && !/samples\.js|ERR_FILE_NOT_FOUND/.test(m.text())) msgs.push('error ' + m.text().slice(0, 200)); });
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} }); await p.goto('file://' + app); await p.waitForTimeout(4500);
  await p.evaluate(() => switchMainTabV15('costumes')); await p.waitForTimeout(1200);
  const opened = await p.evaluate(() => { const b = document.getElementById('gw18AnimBtn'); if (b) { b.click(); return 'btn'; } try { GW_ANIM.open(); return 'api'; } catch (e) { return 'fail ' + e.message; } });
  await p.waitForTimeout(1500); console.log('open', opened, await p.evaluate(() => JSON.stringify({ mode: GW_ANIM.state.mode, bones: (GW_ANIM.state.s && GW_ANIM.state.s.bones || []).map(b => b.name).join(',') })));
  await p.screenshot({ path: out + '/rig.png' });
  await p.evaluate(() => [...document.querySelectorAll('#gw18Anim [data-mode="animate"]')][0]?.click()); await p.waitForTimeout(1200); await p.screenshot({ path: out + '/animate.png' });
  console.log('errors: ' + msgs.length); [...new Set(msgs)].forEach(m => console.log('  ' + m));
  await b.close();
})();
