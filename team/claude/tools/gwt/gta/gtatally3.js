// G-Warp on a big project: which blocks go through the slow paths (rt.run, rt.call, rt.fv) during 3 s of running
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (process.env.APP || '/home/claude/rel/app.html')); await p.waitForTimeout(3500); await p.setInputFiles('#sb3ImportFile', process.argv[2]);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 180000 }); await p.waitForTimeout(5000);
  await p.click('#greenFlagBtn'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const FR = window.GW_FAST_RT; window.__tally = {}; const T = window.__tally; for (const k of ['run', 'call', 'callA', 'fv', 'fl', 'count', 'setV', 'la', 'lr', 'pen', 'cond']) { const o = FR[k]; if (typeof o !== 'function') continue; FR[k] = function (th, b) { let t = (b && b.dataset && (b.dataset.type + (b.dataset.proc ? ':' + b.dataset.proc.slice(0, 30) : '') + (b.dataset.opcode ? ':' + b.dataset.opcode : ''))) || '?'; if (k === 'cond') { const sl = GW.ownParts(b).bool; t += ' dc=' + String(b.getAttribute('data-condition')).slice(0,80) + ' expr=' + (sl ? String(sl.getAttribute('data-expr')).slice(0, 300) : 'none'); } if (k === 'fv') { const sl = b.querySelector('.gw-input-slot'); const sel = b.querySelector('.block-select'); const raw = b.querySelector('input.block-input'); t += ' raw=' + (raw ? JSON.stringify(raw.value).slice(0,40) : 'none'); t += ' var=' + (sel && sel.value) + ' slotExpr=' + (sl ? String(sl.getAttribute('data-expr')).slice(0, 900) : 'none') + ' menuExpr=' + (b.dataset.gw9MenuExpr ? 1 : 0); } const key = k + ' ' + t; T[key] = (T[key] || 0) + 1; return o.apply(this, arguments); }; } });
  await p.waitForTimeout(3000);
  const t = await p.evaluate(() => Object.entries(window.__tally).sort((a, b) => b[1] - a[1]).slice(0, 30));
  for (const [k, v] of t) console.log(String(v).padStart(7), k.slice(0, 110));
  await b.close();
})();
