// Episode 6 (Claude): Jimmy uses the app's own buttons and keys on a big game while it runs.
// node jimmy_ui.js <project.sb3> [app.html] [outdir]  -> one line per attack: worst freeze (ms), errors, frames/s after, notes
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const [sb3r, app = '/home/claude/rel/app.html', out = '/tmp/ep6ui'] = process.argv.slice(2); const sb3 = path.resolve(sb3r);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-precise-memory-info', '--js-flags=--max-old-space-size=8000 --expose-gc'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await ctx.addInitScript(() => { try { window.showOpenFilePicker = undefined; window.showSaveFilePicker = undefined; } catch (e) {} });
  const p = await ctx.newPage(); const errs = []; let crashed = false;
  p.on('pageerror', e => errs.push(e.message.slice(0, 160))); p.on('crash', () => { crashed = true; }); p.on('dialog', d => d.accept().catch(() => {}));
  const ev = (f, a, ms = 15000) => Promise.race([p.evaluate(f, a), new Promise(r => setTimeout(() => r('NO_ANSWER'), ms))]).catch(e => 'DEAD ' + e.message.slice(0, 50));
  await p.goto('file://' + app); await p.waitForTimeout(3000); await p.setInputFiles('#sb3ImportFile', sb3);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready) && !document.getElementById('gw8ImportBusy'), null, { timeout: 900000, polling: 250 });
  for (let i = 0, seen = 0; i < 25; i++) { const ok = await p.evaluate(() => { const d = document.getElementById('gw8Confirm'); if (!d) return false; const x = [...d.querySelectorAll('button')].find(y => /^(allow|load it)$/i.test(y.textContent.trim())); if (!x) return false; x.click(); return true; }).catch(() => false); if (ok) { seen++; await p.waitForTimeout(2500); } else if (i > 8 && !seen) break; else await p.waitForTimeout(200); }
  await p.evaluate(() => { window.__long = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) __long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask' }); } catch (e) {}
    window.__raf = 0; const k = () => { __raf++; requestAnimationFrame(k); }; requestAnimationFrame(k); });
  const C = async sel => { const bx = await p.locator(sel).first().boundingBox().catch(() => null); if (!bx) return false; await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2); return true; };
  const rows = [];
  const step = async (name, fn) => {
    const t0 = await ev(() => performance.now()), e0 = errs.length; let note = '';
    try { note = (await fn()) || ''; } catch (e) { note = 'STEP FAILED ' + e.message.slice(0, 90); }
    await p.waitForTimeout(800);
    const r = await ev(t0 => { const L = __long.filter(x => x[0] >= t0); const r0 = __raf; return new Promise(res => setTimeout(() => res({ worst: Math.max(0, ...L.map(x => x[1])), longN: L.length, fps: (__raf - r0) / 1.5, mem: Math.round(performance.memory.usedJSHeapSize / 1048576), threads: (Engine.threads || []).filter(t => !t.finished).length, running: !!Engine.isRunning, clones: Engine.sprites.filter(s => s.isClone).length, sprites: Engine.sprites.filter(s => !s.isClone).length, history: (window.GW8 && GW8.history || []).length }), 1500)); }, t0, 30000);
    const row = Object.assign({ step: name, note: String(note).slice(0, 120), newErrors: errs.slice(e0).slice(0, 2) }, typeof r === 'object' ? r : { state: r }, crashed ? { CRASHED: true } : {});
    rows.push(row); console.log(JSON.stringify(row));
  };
  const flagXY = await p.locator('#greenFlagBtn').boundingBox(), stopXY = await p.locator('#stopBtn').boundingBox();
  const flag = () => p.mouse.click(flagXY.x + flagXY.width / 2, flagXY.y + flagXY.height / 2), stop = () => p.mouse.click(stopXY.x + stopXY.width / 2, stopXY.y + stopXY.height / 2);
  // 1. plain clicks in the editor while the game is stopped (each one should feel instant)
  await step('clicks while stopped (5 categories)', async () => { for (const c of ['Motion', 'Looks', 'Sound', 'Events', 'Control']) { await C(`#gwCategoryRail button:has-text("${c}")`); await p.waitForTimeout(400); } });
  await step('click 4 sprite tiles', async () => { const n = await p.locator('#spritesGrid > *').count(); for (let i = 0; i < Math.min(4, n); i++) { await C(`#spritesGrid > *:nth-child(${i + 1})`); await p.waitForTimeout(500); } return n + ' tiles'; });
  // 2. green flag spam, stop spam
  await step('green flag x20 fast', async () => { for (let i = 0; i < 20; i++) { await flag(); await p.waitForTimeout(60); } await p.waitForTimeout(3000); });
  await step('stop x10 fast', async () => { for (let i = 0; i < 10; i++) { await stop(); await p.waitForTimeout(40); } });
  await step('flag, play 4 s', async () => { await flag(); await p.waitForTimeout(4000); });
  // 3. editing while it runs
  await step('tabs x5 while running', async () => { for (let i = 0; i < 5; i++) for (const t of ['Costumes', 'Sounds', 'Code']) { await ev(nm => { [...document.querySelectorAll('button,[role=tab]')].find(x => x.offsetParent && x.textContent.trim() === nm)?.click(); }, t); await p.waitForTimeout(250); } });
  await step('Ctrl+Z x15 then Ctrl+Y x15 while running', async () => { await C('#workspaceCanvas'); for (let i = 0; i < 15; i++) { await p.keyboard.press('Control+z'); await p.waitForTimeout(80); } for (let i = 0; i < 15; i++) { await p.keyboard.press('Control+y'); await p.waitForTimeout(80); } return ev(() => document.querySelectorAll('#workspaceCanvas .scratch-block').length + ' blocks'); });
  await step('save (Ctrl+S) while running', async () => { const dl = p.waitForEvent('download', { timeout: 120000 }); const t = Date.now(); await p.keyboard.press('Control+s'); const d = await dl; const f = path.join(out, 'saved.sb3'); await d.saveAs(f); return `saved in ${((Date.now() - t) / 1000).toFixed(1)} s, ${(fs.statSync(f).size / 1e6).toFixed(1)} MB`; });
  await step('duplicate a sprite x3 while running', async () => { let n = 0; for (let i = 0; i < 3; i++) { const t = p.locator('#spritesGrid > *').nth(1); const bx = await t.boundingBox(); if (!bx) break; await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2, { button: 'right' }); await p.waitForTimeout(300); const ok = await ev(() => { const x = [...document.querySelectorAll('button,div,li,a')].find(e => e.offsetParent && /^duplicate$/i.test(e.textContent.trim())); if (x) { x.click(); return true; } return false; }); if (ok) n++; await p.keyboard.press('Escape'); await p.waitForTimeout(500); } return n + ' duplicated'; });
  await step('delete a running sprite', async () => { const t = p.locator('#spritesGrid > *').nth(1); const bx = await t.boundingBox(); if (!bx) return 'no tile'; await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2, { button: 'right' }); await p.waitForTimeout(300); const ok = await ev(() => { const x = [...document.querySelectorAll('button,div,li,a')].find(e => e.offsetParent && /^delete$/i.test(e.textContent.trim())); if (x) { x.click(); return true; } return false; }); await p.waitForTimeout(800); await ev(() => { const x = [...document.querySelectorAll('#gw8Confirm button, .gw8-dlg-ov button')].find(e => /delete|yes|ok/i.test(e.textContent.trim())); if (x) x.click(); }); return ok ? 'deleted' : 'no Delete item'; });
  await step('stop, then flag again, play 4 s', async () => { await stop(); await p.waitForTimeout(500); await flag(); await p.waitForTimeout(4000); });
  await step('stop', async () => { await stop(); });
  await p.screenshot({ path: path.join(out, 'end.png') }).catch(() => {});
  console.log('ERRORS', JSON.stringify(errs.slice(0, 8)));
  await b.close();
})();
