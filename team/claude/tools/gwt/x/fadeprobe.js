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
  const T0 = Date.now(), rows = [];
  for (let k = 0; k < 24; k++) {
    await p.waitForTimeout(500);
    rows.push(((Date.now() - T0) / 1000).toFixed(1) + 's ' + await p.evaluate(isTw => {
      let st, gc, cl;
      if (isTw) { const S = vm.runtime.getTargetForStage(); st = JSON.stringify(Object.fromEntries(Object.entries(S.effects).filter(([k, v]) => v))); gc = Object.values(S.variables).find(v => v.name === 'game_changes')?.value;
        cl = vm.runtime.targets.filter(t => !t.isStage && t.visible && (t.effects.brightness || t.effects.ghost)).map(t => t.getName() + ':' + Math.round(t.effects.brightness) + '/' + Math.round(t.effects.ghost)).filter(x => !/intro efects/.test(x)).join(','); }
      else { const S = Engine.sprites.find(s => s.stageProxy); st = JSON.stringify(Object.fromEntries(Object.entries({ ...(S?.effects || {}), ghost: S?.ghost }).filter(([k, v]) => v))); const v = Engine.variables.game_changes; gc = v && typeof v === 'object' ? v.value : v;
        cl = Engine.sprites.filter(s => s.visible !== false && !s.stageProxy && ((s.effects || {}).brightness || s.ghost)).map(s => s.name + ':' + Math.round((s.effects || {}).brightness || 0) + '/' + Math.round(s.ghost || 0)).filter(x => !/intro efects/.test(x)).join(','); }
      return 'stage ' + st + ' gc ' + gc + ' | ' + cl;
    }, tw));
  }
  console.log(rows.join('\n'));
  await b.close();
})();
