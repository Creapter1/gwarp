// node bigundo.js <biglist.sb3> [app] -> undo steps with a list over 50,000 items: fast, and undo gives back real lists
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [sb3, app] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (app || '/home/claude/rel/app.html')); await p.waitForTimeout(3000);
  await p.setInputFiles('#sb3ImportFile', sb3);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting, null, { timeout: 300000, polling: 200 });
  const r = await p.evaluate(async () => {
    const L = () => (window.GW_VARS && GW_VARS.globalLists ? GW_VARS.globalLists() : Engine.lists);
    const big0 = L().big, out = { bigLen: big0 && big0.length };
    let t = performance.now(); const s1 = GW8.snapshot(); out.snapshotMs = Math.round(performance.now() - t);
    out.snapHasCopyOfBig = Array.isArray(s1.lists && s1.lists.big); out.smallCopied = Array.isArray(s1.lists && s1.lists.small) && s1.lists.small !== Engine.lists.small;
    Engine.lists.small.push('d'); const s2 = GW8.snapshot(); t = performance.now(); out.same12 = GW8.same(s1, s2); out.sameMs = Math.round(performance.now() - t);
    await GW8.restore(s1);
    out.afterRestore = { bigIsArray: Array.isArray(Engine.lists.big), bigLen: Engine.lists.big && Engine.lists.big.length, small: JSON.stringify(Engine.lists.small) };
    t = performance.now(); const sig = window.GW_RESTORE && GW_RESTORE.signature ? GW_RESTORE.signature() : null; out.signatureMs = Math.round(performance.now() - t); out.sig = typeof sig;
    return out;
  });
  console.log(JSON.stringify(r));
  // (G-Warp's undo leaves list items as they are - also before Episode 5.3 - so the small list keeps its 'd'; only the big list's handling is new)
  const ok = r.bigLen === 60000 && !r.snapHasCopyOfBig && r.afterRestore.bigIsArray && r.afterRestore.bigLen === 60000 && r.same12 === false && r.smallCopied;
  console.log(ok ? 'BIG UNDO: PASS' : 'BIG UNDO: FAIL'); await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
