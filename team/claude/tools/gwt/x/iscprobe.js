// node fxprobe2.js <tw.html|app.html> <sb3> [secs=12] : visible sprites with their effects (ghost, brightness...) after the flag + the same player as vwatch
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const [page, sb3, secs] = process.argv.slice(2), tw = /tw_/.test(page);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=6000'] });
  const p = await b.newPage({ viewport: tw ? { width: 480, height: 360 } : { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.route(/fonts\.googleapis|fonts\.gstatic/, r => r.fulfill({ status: 200, body: '' }));
  if (tw) { await p.goto('file://' + page, { timeout: 600000 }); await p.waitForFunction(() => window.vm && vm.runtime.targets.length > 0, null, { timeout: 600000 }); await p.waitForTimeout(1500); await p.evaluate(() => { try { scaffolding.start(); } catch (e) {} scaffolding.greenFlag(); }); }
  else { await p.goto('file://' + page); await p.waitForTimeout(3000); await p.setInputFiles('#sb3ImportFile', sb3);
    await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !document.getElementById('gw8ImportBusy') && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready), null, { timeout: 900000, polling: 250 });
    for (let i = 0; i < 12; i++) { const ok = await p.evaluate(() => { const d = document.getElementById('gw8Confirm'); const x = d && [...d.querySelectorAll('button')].find(y => /^(allow|load it)$/i.test(y.textContent.trim())); if (x) { x.click(); return true; } return false; }); await p.waitForTimeout(ok ? 2500 : 200); }
    await p.evaluate(() => document.getElementById('greenFlagBtn').click()); }
  await p.waitForTimeout(1500);
  console.log(await p.evaluate(() => {
    const b = document.querySelector('#workspaceCanvas .scratch-block[data-type="if_else"]');
    if (!b) return 'no if_else: ' + [...document.querySelectorAll('#workspaceCanvas .scratch-block')].map(x => x.dataset.type).join(',');
    const sl = b.querySelector('.gw-input-slot'); const n = sl && window.GW9.slotNode(sl);
    let ev; try { ev = window.GW9.evalNode({ callStack: [], sprite: Engine.sprites[0] }, n, 'boolean', b); } catch (e) { ev = 'ERR ' + e.message; }
    return JSON.stringify({ node: n, expr: sl && sl.getAttribute('data-expr'), slotKind: sl && sl.dataset.slotKind, ev, html: b.outerHTML.slice(0, 300) });
  }));
  await b.close();
})();
