// Episode 6 (Claude): play one "Jimmy" game on one engine and watch what survives.
// node jimmy.js <project.sb3> <gw|tw> [seconds=12] [app.html]   (TurboWarp: the project is packed once with TurboWarp's own packager)
// Prints one JSON line: frames while running, worst freeze, memory, clones, Stop time, frames after Stop, crash, errors, Jimmy's counters.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [sb3r, eng, secArg, app = '/home/claude/rel/app.html'] = process.argv.slice(2); const sb3 = path.resolve(sb3r); const SEC = +secArg || 12;
const VARS = ['jimmy_n', 'jimmy_b', 'jimmy_k', 'jimmy_d'], LISTS = ['jimmy_L'];
(async () => {
  let page = null;
  if (eng === 'tw') { page = sb3.replace(/\.sb3$/, '') + '.tw.html'; if (!fs.existsSync(page)) execFileSync('node', ['/home/claude/tw/pk/packx.js', sb3, page], { stdio: 'ignore', timeout: 900000 }); }
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info', '--js-flags=--max-old-space-size=8000 --expose-gc'] });
  const p = await b.newPage({ viewport: eng === 'tw' ? { width: 480, height: 360 } : { width: 1440, height: 900 } });
  const R = { engine: eng, project: path.basename(sb3), crashed: false, errors: [] };
  p.on('crash', () => { R.crashed = true; }); p.on('pageerror', e => { if (R.errors.length < 6) R.errors.push(e.message.slice(0, 140)); }); p.on('dialog', d => d.dismiss().catch(() => {}));
  const ev = (f, a, ms = 8000) => Promise.race([p.evaluate(f, a), new Promise(r => setTimeout(() => r('NO_ANSWER'), ms))]).catch(e => 'DEAD: ' + e.message.slice(0, 60));
  const t0 = Date.now();
  try {
    if (eng === 'tw') { await p.goto('file://' + page, { timeout: 600000 }); await p.waitForFunction(() => window.vm && vm.runtime && vm.runtime.targets.length > 0, null, { timeout: 600000 }); }
    else { await p.goto('file://' + app); await p.waitForTimeout(3000); await p.setInputFiles('#sb3ImportFile', sb3);
      await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready) && !document.getElementById('gw8ImportBusy'), null, { timeout: 900000, polling: 250 }); }
    R.load_s = +((Date.now() - t0) / 1000).toFixed(1);
    if (eng === 'gw') {
    /* 2 Dec (Episode 6): answer G-Warp's "Load an extension?" question like a person opening their own game (Allow), so the
       project's own extension code runs, as it does in TurboWarp's packaged page */
    for (let i = 0, seen = 0; i < 25; i++) { const ok = await p.evaluate(() => { const d = document.getElementById('gw8Confirm'); if (!d) return false; const x = [...d.querySelectorAll('button')].find(y => /^(allow|load it)$/i.test(y.textContent.trim())); if (!x) return false; x.click(); return true; }).catch(() => false);
      if (ok) { seen++; await p.waitForTimeout(2500); } else if (i > 8 && !seen) break; else await p.waitForTimeout(200); }
    }
    await p.evaluate(eng => {
      window.__ticks = 0; window.__raf = 0; window.__long = []; const k = () => { __raf++; requestAnimationFrame(k); }; requestAnimationFrame(k);
      try { new PerformanceObserver(l => { for (const e of l.getEntries()) __long.push(e.duration); }).observe({ type: 'longtask' }); } catch (e) {}
      if (eng === 'tw') { const r = vm.runtime, s = r._step.bind(r); r._step = function () { __ticks++; return s(); }; try { scaffolding.start(); } catch (e) {} vm.greenFlag(); return; }
      const g = GW.frameGate; GW.frameGate = function () { const ok = g.apply(this, arguments); if (ok) __ticks++; return ok; }; document.getElementById('greenFlagBtn').click();
    }, eng);
    const box = await p.locator(eng === 'tw' ? 'canvas' : '#stageCanvas').first().boundingBox();
    // Stop like a person: the mouse goes to the button and clicks (no waiting for the page to look still, as a test robot would)
    const sb = eng === 'gw' ? await p.locator('#stopBtn').boundingBox() : null;
    const stopClick = async () => { await p.mouse.click(sb.x + sb.width / 2, sb.y + sb.height / 2).catch(e => { R.stop_click = 'FAILED ' + e.message.slice(0, 200); }); };
    const probe = () => ev(eng => {
      const mem = Math.round(performance.memory.usedJSHeapSize / 1048576);
      if (eng === 'tw') { const r = vm.runtime; return { mem, clones: r._cloneCounter, threads: r.threads.length }; }
      return { mem, clones: Engine.sprites.filter(s => s.isClone).length, threads: (Engine.threads || []).filter(t => !t.finished).length };
    }, eng);
    const w0 = Date.now(); let maxMem = 0, maxClones = 0, k = 0, stuck = 0;
    while (Date.now() - w0 < SEC * 1000 && !R.crashed) {
      const a = k++ / 4; await p.mouse.move(box.x + box.width / 2 + Math.cos(a) * box.width * .3, box.y + box.height / 2 + Math.sin(a) * box.height * .3).catch(() => {});
      const s = await probe(); if (typeof s === 'object' && s) { maxMem = Math.max(maxMem, s.mem); maxClones = Math.max(maxClones, s.clones); } else stuck++;
      await p.waitForTimeout(700);
    }
    const run_s = (Date.now() - w0) / 1000;
    const c = await ev(() => ({ ticks: __ticks, raf: __raf, long: __long }));
    if (typeof c === 'object') Object.assign(R, { ticks_s: +(c.ticks / run_s).toFixed(1), raf_s: +(c.raf / run_s).toFixed(1), long_tasks: c.long.length, worst_ms: Math.round(Math.max(0, ...c.long)) });
    Object.assign(R, { max_mem_mb: maxMem, max_clones: maxClones, no_answer_probes: stuck });
    R.jimmy = await ev((a) => { const [VARS, LISTS, eng] = a; const o = {};
      if (eng === 'tw') { const st = vm.runtime.getTargetForStage(); for (const n of VARS) { const v = st.lookupVariableByNameAndType(n, ''); if (v) o[n] = String(v.value).slice(0, 30); } for (const n of LISTS) { const v = st.lookupVariableByNameAndType(n, 'list'); if (v) o[n] = v.value.length; }
        const t = st.lookupVariableByNameAndType('jimmy_t', ''); if (t) o.jimmy_t_len = String(t.value).length; return o; }
      for (const n of VARS) if (Engine.variables[n] !== undefined) o[n] = String(Engine.variables[n]).slice(0, 30); for (const n of LISTS) if (Engine.lists[n]) o[n] = Engine.lists[n].length;
      if (Engine.variables.jimmy_t !== undefined) o.jimmy_t_len = String(Engine.variables.jimmy_t).length; return o; }, [VARS, LISTS, eng]);
    // Stop like a person, then: how long until nothing runs, and does the page breathe again?
    const s0 = Date.now();
    if (eng === 'tw') await ev(() => vm.stopAll()); else await stopClick();
    let idle = false; for (let i = 0; i < 100 && !idle; i++) { const s = await probe(); idle = typeof s === 'object' && s && s.threads === 0 && s.clones === 0; if (!idle) await p.waitForTimeout(100); }
    R.stop_ms = idle ? Date.now() - s0 : 'NOT IDLE after 10 s';
    const r0 = await ev(() => __raf); await p.waitForTimeout(2000); const r1 = await ev(() => __raf); R.raf_after_stop = typeof r0 === 'number' && typeof r1 === 'number' ? (r1 - r0) / 2 : r1;
    R.mem_after_stop_mb = await ev(() => { try { gc(); } catch (e) {} return Math.round(performance.memory.usedJSHeapSize / 1048576); });
    // CYCLES=n: green flag -> play -> Stop again n times (a kid restarting the game); memory after each Stop (after a garbage collection)
    const CY = +process.env.CYCLES || 0; if (CY) { R.mem_cycles = []; R.stop_cycles = [];
      for (let i = 0; i < CY && !R.crashed; i++) {
        await ev(eng => { if (eng === 'tw') vm.greenFlag(); else document.getElementById('greenFlagBtn').click(); }, eng); await p.waitForTimeout((+process.env.SEC2 || 5) * 1000);
        const c0 = Date.now(); if (eng === 'tw') await ev(() => vm.stopAll()); else await stopClick();
        let idle = false; for (let j = 0; j < 100 && !idle; j++) { const s = await probe(); idle = typeof s === 'object' && s && s.threads === 0 && s.clones === 0; if (!idle) await p.waitForTimeout(100); }
        R.stop_cycles.push(idle ? Date.now() - c0 : -1); await p.waitForTimeout(500);
        R.mem_cycles.push(await ev(() => { try { gc(); } catch (e) {} return Math.round(performance.memory.usedJSHeapSize / 1048576); }));
      } }
  } catch (e) { R.harness = e.message.slice(0, 160); }
  console.log(JSON.stringify(R)); await b.close().catch(() => {});
})();
