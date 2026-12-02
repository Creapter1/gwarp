// Episode 5.2: Graffy draws a circle inside the costume canvas (2 tentacles on the power line, pencil on the drawing point)
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness'); const fs = require('fs');
(async () => {
  const [app, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const msgs = []; p.on('pageerror', e => msgs.push('PAGEERROR ' + e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' && !/samples\.js|ERR_FILE_NOT_FOUND/.test(m.text())) msgs.push('error ' + m.text().slice(0, 200)); });
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} }); await p.goto('file://' + app); await p.waitForTimeout(4500);
  await p.evaluate(() => window.switchMainTabV15 && switchMainTabV15('costumes')); await p.waitForTimeout(1500);
  const st = () => p.evaluate(() => { const b = document.getElementById('gwcGraffyBot'), r = document.getElementById('gwcGraffyReach'), S = window.GSPARK_DRAW && GSPARK_DRAW.session;
    const pen = S && S.cursorEl ? S.cursorEl.getBoundingClientRect() : null, hands = r ? [...r.querySelectorAll('.hand')].map(h => [+h.getAttribute('cx'), +h.getAttribute('cy')]) : [];
    const tip = r ? (() => { const t = r.querySelector('g .tool'); return t ? t.getBoundingClientRect() : null; })() : null;
    return { bot: b && b.className, reach: r && r.classList.contains('on'), pen: pen && [Math.round(pen.left + pen.width / 2), Math.round(pen.top + pen.height / 2)], hands: hands.map(h => h.map(Math.round)), tracing: S && S.tracing }; });
  console.log('before', JSON.stringify(await st()));
  p.evaluate(() => window.GW_GRAFFY_ACT(true, true)); await p.waitForTimeout(4200); console.log('at line', JSON.stringify(await st())); await p.screenshot({ path: out + '/g0-line.png' });
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="#facc15" stroke="#a16207" stroke-width="4"/><circle cx="36" cy="42" r="6" fill="#1f2937"/><circle cx="64" cy="42" r="6" fill="#1f2937"/><path d="M32 62q18 16 36 0" fill="none" stroke="#1f2937" stroke-width="5" stroke-linecap="round"/></svg>';
  const done = p.evaluate(s => window.GSPARK_DRAW.draw(s, 'smiley'), svg);
  for (let i = 1; i <= 7; i++) { await p.waitForTimeout(650); const s = await st(); console.log('draw' + i, JSON.stringify(s)); await p.screenshot({ path: out + '/g' + i + '.png' }); }
  const res = await done; console.log('result', JSON.stringify(res).slice(0, 200));
  await p.evaluate(() => window.GW_GRAFFY_ACT(false)); await p.waitForTimeout(600); console.log('after', JSON.stringify(await st()));
  console.log('errors: ' + msgs.length); [...new Set(msgs)].slice(0, 20).forEach(m => console.log('  ' + m));
  await b.close();
})();
