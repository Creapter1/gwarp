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
  await p.waitForTimeout((+secs || 12) * 1000);
  console.log(await p.evaluate(isTw => { const R = v => Math.round(v * 10) / 10; let L;
    if (isTw) L = vm.runtime.targets.filter(t => !t.isStage && t.visible).map(t => ({ n: t.getName(), c: t.getCostumes()[t.currentCostume].name, l: t.getLayerOrder ? t.getLayerOrder() : 0, fx: Object.fromEntries(Object.entries(t.effects).filter(([k, v]) => v)), x: R(t.x), y: R(t.y), s: R(t.size) }));
    else L = Engine.sprites.filter(s => s.visible !== false && s.name !== 'Stage').map(s => ({ n: s.name, c: s.costumes?.[s.activeCostume]?.name, l: s.layer, fx: Object.fromEntries(Object.entries({ ...(s.effects || {}), ghost: s.ghost }).filter(([k, v]) => v)), x: R(s.x), y: R(s.y), s: R(s.size) }));
    const byN = {}; for (const e of L) { const k = e.n + ' / ' + e.c + ' / ' + JSON.stringify(e.fx); byN[k] = (byN[k] || 0) + 1; }
    const st = isTw ? (t => ({ c: t.getCostumes()[t.currentCostume].name, fx: Object.fromEntries(Object.entries(t.effects).filter(([k, v]) => v)) }))(vm.runtime.getTargetForStage())
      : (s => s && ({ c: Engine.backdrops?.[Engine.activeBackdrop]?.name, fx: Object.fromEntries(Object.entries({ ...(s.effects || {}), ghost: s.ghost }).filter(([k, v]) => v)) }))(Engine.sprites.find(s => s.stageProxy || s.name === 'Stage'));
    byN['STAGE / ' + JSON.stringify(st)] = 1;
    return Object.entries(byN).sort().map(([k, v]) => v + 'x ' + k).join('\n'); }, tw));
  await b.close();
})();
