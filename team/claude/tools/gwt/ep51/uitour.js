// Episode 5.1 UI tour: tabs, categories, More menu, sprite pick, green flag / stop; collects console errors and warnings and takes small pictures
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness'); const fs = require('fs');
(async () => {
  const [app, out, sb3] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const msgs = []; p.on('pageerror', e => msgs.push('PAGEERROR ' + e.message.slice(0, 160)));
  p.on('requestfailed', r => { if (!/^https?:/.test(r.url())) msgs.push('FAILED ' + r.url().slice(-90)); }); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') msgs.push(m.type() + ' ' + m.text().slice(0, 160)); }); p.on('dialog', d => d.dismiss());
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} }); await p.goto('file://' + app); await p.waitForTimeout(4500);
  const shot = async n => p.screenshot({ path: out + '/' + n + '.png' });
  const clickText = async (sel, txt) => { const h = await p.evaluateHandle(([s, t]) => [...document.querySelectorAll(s)].find(x => x.offsetParent && (x.innerText || x.textContent || '').trim().startsWith(t)) || null, [sel, txt]); const el = h.asElement(); if (el) { await el.click(); return true; } return false; };
  const steps = [];
  if (sb3) { await p.setInputFiles('#sb3ImportFile', sb3); await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 120000 }); await p.waitForTimeout(2500); steps.push('opened ' + sb3.split('/').pop()); }
  await shot('1-code');
  for (const c of ['Events', 'Operators', 'Motion', 'Variables']) { steps.push('cat ' + c + ' ' + await clickText('#gwCategoryRail .cat-btn', c)); await p.waitForTimeout(700); }
  await shot('2-palette');
  for (const t of ['Costumes', 'Sounds', 'Code']) { steps.push('tab ' + t + ' ' + await clickText('button, [role=tab]', t)); await p.waitForTimeout(1200); await shot('3-tab-' + t); }
  await p.click('#greenFlagBtn'); await p.waitForTimeout(2500); await shot('4-running'); await p.click('#stopBtn'); await p.waitForTimeout(800);
  steps.push('more ' + (await p.click('#extra-menu-trigger').then(() => true).catch(() => false))); await p.waitForTimeout(800); await shot('5-more'); await p.keyboard.press('Escape');
  console.log(steps.join(' | ')); console.log('console errors/warnings: ' + msgs.length); [...new Set(msgs)].slice(0, 25).forEach(m => console.log('  ' + m));
  await b.close();
})();
