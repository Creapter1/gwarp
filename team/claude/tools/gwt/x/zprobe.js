// node zprobe.js <tw|app.html> : zombie after 8 s - Z2 clones' size/costume/spread and their own lists, TW vs G-Warp
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const page = process.argv[2], tw = /tw_/.test(page);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: tw ? { width: 480, height: 360 } : { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  if (tw) { await p.goto('file://' + page); await p.waitForFunction(() => window.vm && vm.runtime.targets.length > 0); await p.waitForTimeout(1500); await p.evaluate(() => { try { scaffolding.start(); } catch (e) {} scaffolding.greenFlag(); }); }
  else { await p.goto('file://' + page); await p.waitForTimeout(3000); await p.setInputFiles('#sb3ImportFile', '/home/claude/priv/userproj/zombie.sb3');
    await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !document.getElementById('gw8ImportBusy') && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready), null, { timeout: 300000, polling: 250 });
    for (let i = 0; i < 12; i++) { const ok = await p.evaluate(() => { const d = document.getElementById('gw8Confirm'); const x = d && [...d.querySelectorAll('button')].find(y => /^(allow|load it)$/i.test(y.textContent.trim())); if (x) { x.click(); return true; } return false; }); if (ok) await p.waitForTimeout(2500); else await p.waitForTimeout(200); }
    await p.evaluate(() => document.getElementById('greenFlagBtn').click()); }
  await p.waitForTimeout(8000);
  console.log(await p.evaluate(isTw => {
    const R = Math.round; let cl;
    if (isTw) cl = vm.runtime.targets.filter(t => t.getName() === 'Z2' && !t.isOriginal).map(t => ({ x: t.x, y: t.y, s: t.size, c: t.getCostumes()[t.currentCostume].name, v: t.visible, L: Object.values(t.variables).filter(v => v.type === 'list').map(v => v.name + ':' + v.value.length).join(' '), d: t.direction, g: t.effects.ghost }));
    else cl = Engine.sprites.filter(s => s.name === 'Z2').slice(1).map(s => ({ x: s.x, y: s.y, s: s.size, c: s.costumes?.[s.activeCostume]?.name, v: s.visible, L: Object.entries(s.localLists || {}).map(([k, v]) => k + ':' + (v.length ?? v.items?.length ?? (v.value && v.value.length))).join(' '), d: s.direction, g: s.effects?.ghost }));
    const xs = cl.map(c => c.x), ys = cl.map(c => c.y), cc = {}; cl.forEach(c => cc[c.c] = (cc[c.c] || 0) + 1);
    return JSON.stringify({ n: cl.length, x: [R(Math.min(...xs)), R(Math.max(...xs))], y: [R(Math.min(...ys)), R(Math.max(...ys))], size: [...new Set(cl.map(c => R(c.s)))].slice(0, 5), vis: cl.filter(c => c.v).length, costumes: cc, lists: [...new Set(cl.map(c => c.L))].slice(0, 4), dir: [...new Set(cl.map(c => R(c.d)))].slice(0, 8), sample: cl.slice(0, 3) });
  }, tw));
  await b.close();
})();
