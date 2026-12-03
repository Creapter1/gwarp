// node vwatch.js <project.sb3> <label> <tw.html | app.html> <out-dir> "<steps>"
// Plays a game with a fixed script (same steps as slow/play.js) on TurboWarp or ANY G-Warp version (old ones too: their
// CDN scripts are served locally), answers "Load an extension?" with Load it, and at every "shot NAME" saves the stage
// picture <out>/<label>_<NAME>.png plus the sprite states <out>/<label>_<NAME>.json, so versions can be compared side by side.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const [sb3, label, page, out, steps] = process.argv.slice(2);
const tw = /tw_|\.tw\./.test(page) || /turbowarp/i.test(page);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8000'] });
  const p = await b.newPage({ viewport: tw ? { width: 480, height: 360 } : { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160))); p.on('dialog', d => d.dismiss());
  await p.route(/cdn\.tailwindcss\.com|fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await p.route(/jszip@3\.10\.1/, r => r.fulfill({ path: '/home/claude/rel/lib/jszip.min.js', contentType: 'text/javascript' }));
  const t0 = Date.now();
  if (tw) {
    await p.goto('file://' + page, { timeout: 600000 });
    await p.waitForFunction(() => window.vm && vm.runtime && vm.runtime.targets.length > 0, null, { timeout: 600000 });
    await p.waitForTimeout(1500);
  } else {
    await p.goto('file://' + page); await p.waitForTimeout(3000);
    await p.setInputFiles('#sb3ImportFile', sb3);
    await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready) && !document.getElementById('gw8ImportBusy'), null, { timeout: 900000, polling: 250 });
    for (let i = 0, seen = 0; i < 25; i++) {
      const ok = await p.evaluate(() => { const d = document.getElementById('gw8Confirm'); if (!d) return false; const x = [...d.querySelectorAll('button')].find(y => /^(allow|load it)$/i.test(y.textContent.trim())); if (!x) return false; x.click(); return true; });
      if (ok) { seen++; await p.waitForTimeout(2500); } else if (i > 8 && !seen) break; else await p.waitForTimeout(200);
    }
  }
  const load_s = ((Date.now() - t0) / 1000).toFixed(1);
  if (!tw) await p.evaluate(() => {
    const C = window.__blk = { run: {}, ev: {}, on: false };
    const R = GW.__runner; const ro = R.runOne;
    R.runOne = function (th, b) { if (!C.on) return ro.apply(this, arguments); const t0 = performance.now(); try { return ro.apply(this, arguments); } finally { const k = (b && b.dataset && (b.dataset.type + (b.dataset.opcode ? ':' + b.dataset.opcode : ''))) || '?'; const e = C.run[k] || (C.run[k] = [0, 0]); e[0]++; e[1] += performance.now() - t0; } };
    const g = window.GW9, ev = g.evalNode;
    g.evalNode = function (th, nd) { if (!C.on) return ev.apply(this, arguments); const t0 = performance.now(); try { return ev.apply(this, arguments); } finally { const k = (nd && (nd.type + (nd.opcode ? ':' + nd.opcode : ''))) || '?'; const e = C.ev[k] || (C.ev[k] = [0, 0]); e[0]++; e[1] += performance.now() - t0; if (nd && (nd.type === 'op_add' || nd.type === 'distance_to' || nd.type === 'touching_sprite') && (C.smp = C.smp || {}, (C.smp[nd.type] = C.smp[nd.type] || new Set()).size < 3)) C.smp[nd.type].add(JSON.stringify(nd).slice(0, 160) + ' <- ' + (new Error().stack.split('\n')[3] || '').trim().slice(0, 80)); } };
  });
  await p.evaluate(isTw => {
    try { document.activeElement && document.activeElement.blur(); } catch (e) {}
    window.__ticks = 0; if (isTw) { const r = vm.runtime, s = r._step.bind(r); r._step = function () { __ticks++; return s(); }; try { scaffolding.start(); } catch (e) {} scaffolding.greenFlag(); return; }
    const g = GW.frameGate; GW.frameGate = function () { const ok = g.apply(this, arguments); if (ok) __ticks++; return ok; }; document.getElementById('greenFlagBtn').click();
  }, tw);
  // the packager's "Click to start" screen and G-Warp's cloud question would dim the pictures: close them the way a player would
  if (tw) await p.evaluate(() => document.getElementById('launch')?.setAttribute('hidden', ''));
  else for (let i = 0; i < 10; i++) { const ok = await p.evaluate(() => { const d = document.getElementById('gw15CloudAsk'); const x = d && [...d.querySelectorAll('button')].find(y => /keep them on this computer/i.test(y.textContent)); if (x) x.click(); return !!x; }); if (ok) break; await p.waitForTimeout(200); }
  const box = await p.locator(tw ? 'canvas' : '#stageCanvas').first().boundingBox();
  const at = (x, y) => [box.x + x * box.width / 480, box.y + y * box.height / 360];
  const KEY = k => ({ space: ' ', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', shift: 'Shift', enter: 'Enter' }[k] || k);
  const state = () => p.evaluate(isTw => {
    const R = v => Math.round(+v * 10) / 10, by = {};
    if (isTw) {
      for (const t of vm.runtime.targets) { if (t.isStage) continue; (by[t.getName()] = by[t.getName()] || []).push(t); }
      const st = vm.runtime.getTargetForStage(), vars = {};
      for (const v of Object.values(st.variables)) vars[v.name] = v.type === 'list' ? 'list:' + v.value.length : String(v.value).slice(0, 40);
      return { ticks: __ticks, bd: st.getCostumes()[st.currentCostume].name, n: Object.fromEntries(Object.entries(by).map(([k, a]) => [k, a.length])),
        o: Object.fromEntries(Object.entries(by).map(([k, a]) => [k, [R(a[0].x), R(a[0].y), R(a[0].direction), a[0].getCostumes()[a[0].currentCostume]?.name, a[0].visible ? 1 : 0, R(a[0].size)]])), vars };
    }
    const E = window.Engine, vars = {};
    for (const s of E.sprites) (by[s.name] = by[s.name] || []).push(s);
    for (const [k, v] of Object.entries(E.variables || {})) vars[k] = String(v && typeof v === 'object' && 'value' in v ? v.value : v).slice(0, 40);
    for (const [k, v] of Object.entries(E.lists || {})) vars[k] = 'list:' + ((v && v.length) ?? (v && v.items && v.items.length) ?? '?');
    return { ticks: __ticks, bd: E.backdrops?.[E.activeBackdrop]?.name, n: Object.fromEntries(Object.entries(by).map(([k, a]) => [k, a.length])),
      o: Object.fromEntries(Object.entries(by).map(([k, a]) => [k, [R(a[0].x), R(a[0].y), R(a[0].direction), a[0].costumes?.[a[0].activeCostume]?.name, a[0].visible ? 1 : 0, R(a[0].size)]])), vars };
  }, tw);
  const tl = []; let tPrev = Date.now(), kPrev = await p.evaluate(() => window.__ticks || 0); // ticks before the steps (the cloud question wait) do not count
  for (const raw of steps.split(/\s;\s/).map(s => s.trim()).filter(Boolean)) {
    const [cmd, a, c] = raw.split(/\s+/);
    if (cmd === 'wait') await p.waitForTimeout(+a);
    else if (cmd === 'click') { const [x, y] = at(+a, +c); await p.mouse.move(x, y); await p.waitForTimeout(60); await p.mouse.down(); await p.waitForTimeout(250); await p.mouse.up(); }
    else if (cmd === 'move') { const [x, y] = at(+a, +c); await p.mouse.move(x, y); }
    else if (cmd === 'mdown') await p.mouse.down(); else if (cmd === 'mup') await p.mouse.up();
    else if (cmd === 'down') await p.keyboard.down(KEY(a)); else if (cmd === 'up') await p.keyboard.up(KEY(a));
    else if (cmd === 'press') { await p.keyboard.down(KEY(a)); await p.waitForTimeout(90); await p.keyboard.up(KEY(a)); }
    else if (cmd === 'blk') {
      await p.evaluate(() => { window.__blk.on = true; }); await p.waitForTimeout(+c || 3000);
      console.log('SMP', await p.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(window.__blk.smp || {}).map(([k, v]) => [k, [...v]])), null, 1)));
      console.log('BLK', a, await p.evaluate(() => { const C = window.__blk; C.on = false; const f = o => Object.entries(o).sort((x, y) => y[1][1] - x[1][1]).slice(0, 22).map(([k, v]) => `${v[0]}x ${v[1].toFixed(0)}ms ${k}`).join('\n  '); return 'runOne:\n  ' + f(C.run) + '\nevalNode:\n  ' + f(C.ev); }));
    }
    else if (cmd === 'shot') {
      await p.screenshot({ path: `${out}/${label}_${a}.png`, clip: tw ? undefined : { x: box.x, y: box.y, width: box.width, height: box.height } });
      const s = await state(), now = Date.now(); s.tps = +((s.ticks - kPrev) / ((now - tPrev) / 1000)).toFixed(1); tPrev = now; kPrev = s.ticks;
      fs.writeFileSync(`${out}/${label}_${a}.json`, JSON.stringify(s)); tl.push(a + ' tps ' + s.tps);
    } else console.log('unknown step', raw);
  }
  console.log(label, 'load', load_s, 's |', tl.join(' | '), errs.length ? '| page errors: ' + JSON.stringify(errs.slice(0, 3)) : '');
  await b.close();
})().catch(e => { console.error(label, 'FAILED', e.message); process.exit(1); });
