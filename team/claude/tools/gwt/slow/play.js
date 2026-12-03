// node play.js <project.sb3> <tw|gw> "<steps>" [page] -> plays a game with a fixed script on one engine and prints engine ticks/s
// and main-thread busy % for every step that takes time. Steps (separated by ;):
//   wait MS | click X Y (stage pixels 0..480 x 0..360) | move X Y | down KEY | up KEY | press KEY | shot NAME | mark NAME
// Example: "wait 6000; shot menu; click 390 182; wait 4000; shot after; down d; wait 5000; up d"
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [sb3, engine, steps, pageArg] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8000', ...(process.env.CHROME_FLAGS ? process.env.CHROME_FLAGS.split(' ') : [])] });
  const p = await b.newPage({ viewport: engine === 'tw' ? { width: 480, height: 360 } : { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160))); p.on('dialog', d => d.dismiss()); const cons = []; p.on('console', m => { if (/error|warn/i.test(m.type()) && cons.length < 400) cons.push(m.type() + ': ' + m.text().slice(0, 200)); });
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
  console.log(engine, 'loaded in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await p.evaluate(eng => {
    window.__ticks = 0; if (eng === 'tw') { const r = vm.runtime, s = r._step.bind(r); r._step = function () { __ticks++; return s(); }; try { scaffolding.start(); } catch (e) {} scaffolding.greenFlag(); return; }
    const g = GW.frameGate; GW.frameGate = function () { const ok = g.apply(this, arguments); if (ok) __ticks++; return ok; }; document.getElementById('greenFlagBtn').click();
  }, engine);
  const box = await p.locator(engine === 'tw' ? 'canvas' : '#stageCanvas').first().boundingBox();
  const at = (x, y) => [box.x + x * box.width / 480, box.y + y * box.height / 360];
  const KEY = k => ({ space: ' ', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', shift: 'Shift' }[k] || k);
  const metric = async () => ({ t: Date.now(), ticks: await p.evaluate(() => __ticks), task: (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value });
  for (const raw of steps.split(/\s;\s/).map(s => s.trim()).filter(Boolean)) {
    const [cmd, a, c] = raw.split(/\s+/);
    if (cmd === 'wait') { const m0 = await metric(); let left = +a; while (left > 0) { const w = Math.min(left, 1000); await p.waitForTimeout(w); left -= w; }
      const m1 = await metric(), dt = (m1.t - m0.t) / 1000; console.log(`  ${raw.padEnd(16)} ticks/s ${((m1.ticks - m0.ticks) / dt).toFixed(1).padStart(5)}  busy ${Math.round((m1.task - m0.task) / dt * 100)}%`); }
    else if (cmd === 'click') { const [x, y] = at(+a, +c); await p.mouse.move(x, y); await p.waitForTimeout(60); await p.mouse.down(); await p.waitForTimeout(250); await p.mouse.up(); }
    else if (cmd === 'eval') { console.log('  eval', JSON.stringify(await p.evaluate(raw.slice(5)))); }
    else if (cmd === 'move') { const [x, y] = at(+a, +c); await p.mouse.move(x, y); }
    else if (cmd === 'prof') { if (a === 'start') { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); } else { const { profile } = await cdp.send('Profiler.stop'); require('fs').writeFileSync(c || '/tmp/play.cpuprofile', JSON.stringify(profile)); console.log('  profile saved', c || '/tmp/play.cpuprofile'); } }
    else if (cmd === 'trace') { if (a === 'start') await b.startTracing(p, { path: c || '/tmp/play.trace.json', categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'cc', 'v8', 'toplevel', 'blink.image_decoding', 'disabled-by-default-devtools.timeline.frame', 'renderer.scheduler', 'blink.user_timing', 'gpu', 'skia'] }); else { await b.stopTracing(); console.log('  trace saved'); } }
    else if (cmd === 'dom') { await p.evaluate(id => document.getElementById(id)?.click(), a); }
    else if (cmd === 'type') { await p.keyboard.type(a, { delay: 40 }); }
    else if (cmd === 'mdown') await p.mouse.down(); else if (cmd === 'mup') await p.mouse.up();
    else if (cmd === 'down') await p.keyboard.down(KEY(a)); else if (cmd === 'up') await p.keyboard.up(KEY(a));
    else if (cmd === 'press') { await p.keyboard.down(KEY(a)); await p.waitForTimeout(90); await p.keyboard.up(KEY(a)); }
    else if (cmd === 'shot') { await p.screenshot({ path: `/tmp/play_${engine}_${a}.png`, clip: engine === 'tw' ? undefined : { x: box.x, y: box.y, width: box.width, height: box.height } }); }
    else console.log('unknown step', raw);
  }
  if (errs.length) console.log('page errors', errs.slice(0, 3));
  if (process.env.CONSOLE) { const c = {}; for (const x of cons) c[x] = (c[x] || 0) + 1; console.log('console', JSON.stringify(Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 12), null, 1)); }
  await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
