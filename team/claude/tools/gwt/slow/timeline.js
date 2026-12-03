// node timeline.js <project.sb3> <tw|gw> [seconds=40] [page] -> one line per second after the green flag: engine ticks, browser frames,
// main-thread busy %, and (G-Warp) how many vector costumes are still waiting to be drawn. Shows whether a game gets faster after loading.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [sb3, engine, secArg, pageArg] = process.argv.slice(2); const secs = +secArg || 40;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8000'] });
  const p = await b.newPage({ viewport: engine === 'tw' ? { width: 480, height: 360 } : { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160))); p.on('dialog', d => d.dismiss());
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
  const t0 = Date.now();
  if (engine === 'tw') {
    await p.goto('file://' + (pageArg || sb3.replace(/[^/]+$/, 'tw_' + require('path').basename(sb3, '.sb3') + '.html')), { timeout: 600000 });
    await p.waitForFunction(() => window.vm && vm.runtime && vm.runtime.targets.length > 0, null, { timeout: 600000 });
  } else {
    await p.goto('file://' + (pageArg || '/home/claude/rel/app.html')); await p.waitForTimeout(3000);
    await p.setInputFiles('#sb3ImportFile', sb3);
    await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready) && !document.getElementById('gw8ImportBusy'), null, { timeout: 900000, polling: 250 }); // like a person: the loading screen stays until every costume is ready
  }
  console.log('loaded in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  if (engine === 'gw' && process.env.PAUSEANIM) { await p.addStyleTag({ content: '*{animation-play-state:paused!important}' }); console.log('all CSS animations paused'); }
  if (engine === 'gw' && process.env.VIEW) { await p.click('#' + process.env.VIEW).catch(e => console.log('view click failed', e.message)); await p.waitForTimeout(800); console.log('view:', process.env.VIEW); }
  await p.evaluate(eng => {
    window.__ticks = 0; window.__raf = 0; const f = () => { __raf++; requestAnimationFrame(f); }; requestAnimationFrame(f);
    if (eng === 'tw') { const r = vm.runtime, s = r._step.bind(r); r._step = function () { __ticks++; return s(); }; try { scaffolding.start(); } catch (e) {} scaffolding.greenFlag(); return; }
    const g = GW.frameGate; GW.frameGate = function () { const ok = g.apply(this, arguments); if (ok) __ticks++; return ok; }; document.getElementById('greenFlagBtn').click();
  }, engine);
  let last = { t: Date.now(), ticks: 0, raf: 0, task: (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value };
  for (let s = 1; s <= secs; s++) {
    await p.waitForTimeout(1000 - ((Date.now() - last.t) - 1000));
    const now = Date.now(), c = await p.evaluate(() => ({ ticks: __ticks, raf: __raf, lazy: window.GW_LAZY_COSTUMES ? GW_LAZY_COSTUMES.done + '/' + GW_LAZY_COSTUMES.total : '-' }));
    const task = (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value, dt = (now - last.t) / 1000;
    console.log(`t=${String(s).padStart(3)}s ticks/s ${((c.ticks - last.ticks) / dt).toFixed(0).padStart(3)}  frames/s ${((c.raf - last.raf) / dt).toFixed(0).padStart(3)}  busy ${Math.round((task - last.task) / dt * 100).toString().padStart(3)}%  lazy ${c.lazy}`);
    last = { t: now, ticks: c.ticks, raf: c.raf, task };
  }
  if (errs.length) console.log('errors', errs.slice(0, 3));
  await p.screenshot({ path: `/tmp/timeline_${engine}.png` }); await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
