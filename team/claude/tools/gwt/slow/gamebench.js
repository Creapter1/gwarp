// node gamebench.js <project.sb3> <engine: tw|gw> [ms=12000] [tw.html | app.html] [--profile out.cpuprofile]
// Plays a real game the same way on one engine and measures it with Chrome's own counters (fair for both):
//   load_s      time until the project is ready (green flag possible)
//   ticks_s     engine frames (Scratch "ticks") per second   - TW: runtime._step, G-Warp: GW.frameGate passes
//   raf_s       browser frames per second (drops when the main thread is overloaded)
//   cpu_pct     main-thread busy % (CDP TaskDuration delta / wall time) - same meter on both engines
//   script_pct  JavaScript share of that (CDP ScriptDuration)
//   long_tasks  tasks > 50 ms during the window, worst_ms the longest
//   heap_mb     JS heap at the end
// Player: green flag, after 1.5 s tap space, hold d+w+right arrow, move the mouse in circles, click every 2 s.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const [sb3, engine, msArg, pageArg] = process.argv.slice(2);
const ms = +msArg || 12000;
const prof = process.argv.includes('--profile') ? process.argv[process.argv.indexOf('--profile') + 1] : null;
const trace = process.argv.includes('--trace') ? process.argv[process.argv.indexOf('--trace') + 1] : null;
const VW = +process.env.VW || 480, VH = +process.env.VH || 360; // TW viewport = stage size (G-Warp's editor stage is 480x360)
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8000'] });
  const p = await b.newPage({ viewport: engine === 'tw' ? { width: VW, height: VH } : { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160))); p.on('dialog', d => d.dismiss());
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
  const t0 = Date.now();
  if (engine === 'tw') {
    await p.goto('file://' + (pageArg || sb3.replace(/[^/]+$/, 'tw_' + require('path').basename(sb3, '.sb3') + '.html')), { timeout: 600000 });
    await p.waitForFunction(() => window.vm && vm.runtime && vm.runtime.targets.length > 0, null, { timeout: 600000 });
    await p.evaluate(() => new Promise(r => { const c = () => (document.querySelector('.loading-screen, .sc-loading') && getComputedStyle(document.querySelector('.loading-screen, .sc-loading')).display !== 'none') ? setTimeout(c, 100) : r(); c(); }));
  } else {
    await p.goto('file://' + (pageArg || '/home/claude/rel/app.html')); await p.waitForTimeout(3000);
    await p.setInputFiles('#sb3ImportFile', sb3);
    await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready) && !document.getElementById('gw8ImportBusy'), null, { timeout: 900000, polling: 250 }); // like a person: the loading screen stays until every costume is ready
  }
  const load_s = (Date.now() - t0) / 1000;
  if (engine === 'gw') {
  /* 2 Dec (Episode 6): answer G-Warp's "Load an extension?" question like a person opening their own game (Allow), so the
     project's own extension code runs, as it does in TurboWarp's packaged page */
  for (let i = 0, seen = 0; i < 25; i++) { const ok = await p.evaluate(() => { const d = document.getElementById('gw8Confirm'); if (!d) return false; const x = [...d.querySelectorAll('button')].find(y => /^(allow|load it)$/i.test(y.textContent.trim())); if (!x) return false; x.click(); return true; }).catch(() => false);
    if (ok) { seen++; await p.waitForTimeout(2500); } else if (i > 8 && !seen) break; else await p.waitForTimeout(200); }
  }
  if (engine === 'gw' && process.env.VIEW) { await p.click('#' + process.env.VIEW).catch(e => console.log('view click failed', e.message)); await p.waitForTimeout(800); }
  await p.waitForTimeout(1500);
  const info = await p.evaluate(eng => {
    window.__ticks = 0; window.__raf = 0; window.__long = []; window.__on = false;
    new PerformanceObserver(l => { if (__on) for (const e of l.getEntries()) __long.push(e.duration); }).observe({ entryTypes: ['longtask'] });
    const f = () => { if (__on) __raf++; requestAnimationFrame(f); }; requestAnimationFrame(f);
    if (eng === 'tw') { const r = vm.runtime, s = r._step.bind(r); r._step = function () { if (__on) __ticks++; return s(); }; try { scaffolding.start(); } catch (e) {} scaffolding.greenFlag ? scaffolding.greenFlag() : vm.greenFlag();
      return { fps: r.frameLoop && r.frameLoop.framerate, interp: r.interpolationEnabled, canvas: (document.querySelector('canvas') || {}).width + 'x' + (document.querySelector('canvas') || {}).height }; }
    const g = GW.frameGate; GW.frameGate = function () { const ok = g.apply(this, arguments); if (ok && __on) __ticks++; return ok; };
    document.getElementById('greenFlagBtn').click();
    const c = document.getElementById('stageCanvas'); return { fps: window.GW_SETTINGS?.get?.()?.fps, canvas: c.width + 'x' + c.height + ' css ' + Math.round(c.getBoundingClientRect().width) };
  }, engine);
  const box = await p.locator(engine === 'tw' ? 'canvas' : '#stageCanvas').first().boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await p.waitForTimeout(1500); await p.keyboard.press(' ');
  await p.waitForTimeout(1500 + (+process.env.WARM || 0) * 1000); // warm-up
  const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  if (prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  if (trace) await b.startTracing(p, { path: trace, categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'cc', 'gpu', 'v8', 'disabled-by-default-v8.gc', 'toplevel', 'blink.image_decoding', 'disabled-by-default-devtools.timeline.picture'] });
  await p.evaluate(() => { window.__on = true; });
  const w0 = Date.now();
  await p.keyboard.down('d'); await p.keyboard.down('w'); await p.keyboard.down('ArrowRight');
  let k = 0; while (Date.now() - w0 < ms) { const a = k / 6; await p.mouse.move(cx + Math.cos(a) * box.width * .3, cy + Math.sin(a) * box.height * .3); if (k % 20 === 0) { await p.mouse.down(); await p.mouse.up(); } k++; await p.waitForTimeout(100); }
  await p.evaluate(() => { window.__on = false; });
  const wall = (Date.now() - w0) / 1000;
  if (trace) await b.stopTracing();
  if (prof) { const { profile } = await cdp.send('Profiler.stop'); fs.writeFileSync(prof, JSON.stringify(profile)); }
  const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const c = await p.evaluate(() => ({ ticks: __ticks, raf: __raf, long: __long }));
  await p.keyboard.up('d'); await p.keyboard.up('w'); await p.keyboard.up('ArrowRight');
  await p.screenshot({ path: `/tmp/gamebench_${engine}.png` });
  const r = { engine, load_s: +load_s.toFixed(1), ticks_s: +(c.ticks / wall).toFixed(1), raf_s: +(c.raf / wall).toFixed(1),
    cpu_pct: Math.round((m1.TaskDuration - m0.TaskDuration) / wall * 100), script_pct: Math.round((m1.ScriptDuration - m0.ScriptDuration) / wall * 100),
    style_layout_pct: Math.round(((m1.RecalcStyleDuration - m0.RecalcStyleDuration) + (m1.LayoutDuration - m0.LayoutDuration)) / wall * 100),
    long_tasks: c.long.length, worst_ms: Math.round(Math.max(0, ...c.long)), heap_mb: Math.round(m1.JSHeapUsedSize / 1e6), info, errors: errs.slice(0, 3) };
  console.log(JSON.stringify(r));
  await b.close();
})().catch(e => { console.error('BENCH FAILED', e.message); process.exit(1); });
