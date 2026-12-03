// Episode 6 (Claude): the real Save and Open, like a person: open a .sb3, Ctrl+S, open the saved file with Ctrl+O, and everything must be
// the same (sprites, places, costumes and their SVG, sounds, backdrops, variables, lists, scripts). Also: time and size of the save.
// node t_saveopen.js a.sb3 b.sb3 ...   [APP=/home/claude/rel/app.html]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const APP = process.env.APP || '/home/claude/rel/app.html';
const sigOf = p => p.evaluate(() => {
  const h = s => { s = String(s); let x = 0; for (let i = 0; i < s.length; i += Math.max(1, s.length >> 12)) x = (x * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + x; };
  const px = cv => { try { const g = cv.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, cv.width, cv.height).data; let x = 0; for (let i = 3; i < d.length; i += 4 * 97) x = (x * 31 + d[i] + d[i - 1]) | 0; return x; } catch (e) { return 'x'; } };
  const sp = Engine.sprites.filter(x => !x.isClone);
  return { sprites: sp.map(s => [s.name, Math.round(s.x), Math.round(s.y), Math.round(s.size), Math.round(s.direction), s.visible !== false, s.activeCostume | 0, s.stageProxy ? '' : (s.rotationStyle || 'all around'),
      (s.costumes || []).map(c => [c.name, c.canvas && c.canvas.width, c.canvas && c.canvas.height, c.svg ? h(c.svg) : '', c.rc ? [Math.round(c.rc.x), Math.round(c.rc.y)] : null, c.canvas && c.canvas.width * c.canvas.height < 4e6 ? px(c.canvas) : 'big']),
      (s.sounds || []).map(a => [a.name, h(a.dataUrl || '')]), JSON.stringify(s.localVars || {}).length]),
    backdrops: (Engine.backdrops || []).map(d => [d.name, h(d.image || ''), h(d.svg || '')]), vars: h(JSON.stringify(Engine.variables)),
    lists: Object.entries(Engine.lists || {}).map(([k, v]) => [k, v.length, h(v.length > 100000 ? v.slice(0, 2000).join('|') + v.slice(-2000).join('|') : JSON.stringify(v))]),
    blocks: [...document.querySelectorAll('#workspaceCanvas .scratch-block')].map(b => b.dataset.type).join(',').length, nblocks: document.querySelectorAll('#workspaceCanvas .scratch-block').length };
});
const ready = async p => { for (let i = 0; i < 2400; i++) { const r = await p.evaluate(() => !document.getElementById('gw8ImportBusy') && !window.__gwImporting && !(window.GW_LAZY_COSTUMES && !GW_LAZY_COSTUMES.ready) && Engine.sprites.length > 0).catch(() => false); if (r && i > 8) return; await p.waitForTimeout(250); } };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8000'] });
  let bad = 0; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'saveopen-'));
  for (const f of process.argv.slice(2)) {
    const mk = async () => { const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }); await ctx.addInitScript(() => { window.showOpenFilePicker = undefined; window.showSaveFilePicker = undefined; }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 120))); p.on('dialog', d => d.dismiss().catch(() => {})); await p.goto('file://' + APP); await p.waitForTimeout(3500); return { ctx, p, errs }; };
    const A = await mk(); await A.p.setInputFiles('#sb3ImportFile', f); await ready(A.p);
    for (let i = 0; i < 12; i++) { const ok = await A.p.evaluate(() => { const d = document.getElementById('gw8Confirm'); const x = d && [...d.querySelectorAll('button')].find(y => /^(allow|load it)$/i.test(y.textContent.trim())); if (x) { x.click(); return true; } return false; }); if (ok) await A.p.waitForTimeout(2000); else await A.p.waitForTimeout(150); }
    const s1 = await sigOf(A.p); const t0 = Date.now(); const dl = A.p.waitForEvent('download', { timeout: 300000 }); await A.p.mouse.click(700, 500); await A.p.keyboard.press('Control+s'); const d = await dl; const out = path.join(tmp, path.basename(f));
    await d.saveAs(out); const saveS = (Date.now() - t0) / 1000; await A.ctx.close();
    const B = await mk(); let ch = null; for (let k = 0; k < 4 && !ch; k++) { await B.p.keyboard.press('Escape'); await B.p.mouse.click(700, 500); const fc = B.p.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null); await B.p.keyboard.press('Control+o'); ch = await fc; } if (!ch) throw new Error('no file window after Ctrl+O'); const t1 = Date.now(); await ch.setFiles(out); await B.p.waitForTimeout(1500); await ready(B.p);
    for (let i = 0; i < 12; i++) { const ok = await B.p.evaluate(() => { const d = document.getElementById('gw8Confirm'); const x = d && [...d.querySelectorAll('button')].find(y => /^(allow|load it)$/i.test(y.textContent.trim())); if (x) { x.click(); return true; } return false; }); if (ok) await B.p.waitForTimeout(2000); else await B.p.waitForTimeout(150); }
    const openS = (Date.now() - t1) / 1000, s2 = await sigOf(B.p), kind = await B.p.evaluate(() => [...(window.GW_V1580_SB3 ? [] : [])].length);
    const diffs = []; for (const k of ['backdrops', 'vars', 'lists', 'blocks', 'nblocks']) if (JSON.stringify(s1[k]) !== JSON.stringify(s2[k])) diffs.push(k);
    if (s1.sprites.length !== s2.sprites.length) diffs.push('sprite count ' + s1.sprites.length + ' / ' + s2.sprites.length);
    else s1.sprites.forEach((x, i) => { const y = s2.sprites[i]; if (JSON.stringify(x) !== JSON.stringify(y)) { const j = x.findIndex((u, k) => JSON.stringify(u) !== JSON.stringify(y[k])); diffs.push(`${x[0]} field ${j}: ${JSON.stringify(x[j]).slice(0, 140)} | ${JSON.stringify(y[j]).slice(0, 140)}`); } });
    const zipped = fs.statSync(out).size, orig = fs.statSync(f).size; const ok = !diffs.length && !A.errs.length && !B.errs.length; if (!ok) bad++;
    console.log(`${ok ? 'OK  ' : 'BAD '} ${path.basename(f).padEnd(22)} save ${saveS.toFixed(1)} s, ${(zipped / 1e6).toFixed(2)} MB (file was ${(orig / 1e6).toFixed(2)} MB), open ${openS.toFixed(1)} s, ${s2.sprites.length} sprites ${s2.nblocks} blocks` + (diffs.length ? '\n     ' + diffs.slice(0, 4).join('\n     ') : '') + (A.errs.length + B.errs.length ? '\n     errors ' + JSON.stringify([...A.errs, ...B.errs].slice(0, 3)) : ''));
    await B.ctx.close(); fs.rmSync(out, { force: true });
  }
  fs.rmSync(tmp, { recursive: true, force: true }); console.log(bad ? `SAVE-OPEN: ${bad} BAD` : 'SAVE-OPEN: ALL OK'); await b.close();
})();
