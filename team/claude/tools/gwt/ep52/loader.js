// Episode 5.2 loading-screen check: boot scene, open-file scene (disk), open-link scene (net), no skip link, errors
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness'); const fs = require('fs');
(async () => {
  const [app, out, sb3] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 760 } }); const msgs = []; p.on('pageerror', e => msgs.push('PAGEERROR ' + e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error') msgs.push('error ' + m.text().slice(0, 200)); }); p.on('requestfailed', r => msgs.push('FAILED ' + r.url().slice(-100)));
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} window.__gwlSeen = []; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { const s = n.classList.contains('gwl') ? n : n.querySelector && n.querySelector('.gwl'); if (s) window.__gwlSeen.push(s.className + ' @' + Math.round(performance.now())); } }))).observe(document, { childList: true, subtree: true }); });
  await p.goto('file://' + app); await p.waitForTimeout(500);
  const info = async () => p.evaluate(() => { const s = document.querySelector('.gwl'); return s ? { mode: s.className, anims: document.getAnimations().filter(a => a.playState === 'running').length, text: (s.parentElement.querySelector('b') || {}).textContent, skip: !!document.querySelector('.gw-busy-skip') } : null; });
  console.log('boot', JSON.stringify(await info())); await p.screenshot({ path: out + '/boot.png' });
  await p.waitForFunction(() => !document.getElementById('gwStartLoad'), null, { timeout: 30000 }); console.log('boot screen gone');
  await p.waitForTimeout(1500);
  if (sb3) { await p.setInputFiles('#sb3ImportFile', sb3); await p.waitForTimeout(150); console.log('open file', JSON.stringify(await info()), await p.evaluate(() => window.__gwlSeen.slice(-2))); await p.screenshot({ path: out + '/file.png' });
    await p.waitForFunction(() => !document.querySelector('.gwl'), null, { timeout: 60000 }); console.log('file scene gone'); }
  const t0 = Date.now(); const pr = p.evaluate(() => window.GW_WEB.load('https://example.invalid/project.sb3'));
  await p.waitForTimeout(120); console.log('open link', JSON.stringify(await info())); await p.screenshot({ path: out + '/web.png' });
  await pr; await p.waitForTimeout(400); console.log('link scene gone', await p.evaluate(() => !document.querySelector('.gwl')), (Date.now() - t0) + ' ms');
  console.log('errors: ' + msgs.length); [...new Set(msgs)].slice(0, 20).forEach(m => console.log('  ' + m));
  await b.close();
})();
