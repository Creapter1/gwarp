// every palette block: its shape class vs what its words say (a "?" means boolean, "when" means hat) - flags mismatches
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await prep(p); await p.goto('file://' + process.argv[2]); await p.waitForTimeout(4500);
  console.log(await p.evaluate(() => { const out = []; let n = 0;
    document.querySelectorAll('#paletteContainer .scratch-block').forEach(x => { if (x.parentElement.closest('.scratch-block')) return; n++;
      const t = x.dataset.type, c = x.className, txt = (x.innerText || '').replace(/\s+/g, ' ').trim(), shape = /block-c-shape/.test(c) ? 'C' : /gw-hat-block/.test(c) ? 'H' : /gw-boolean-block/.test(c) ? 'B' : /gw-reporter-block/.test(c) ? 'R' : /gw-cap-block/.test(c) ? 'cap' : /gw-stack-block/.test(c) ? 'S' : '?';
      const want = /^when\b/i.test(txt) || /^when_/.test(t || '') ? 'H' : /\?\s*$/.test(txt) ? 'B' : null;
      if ((want && want !== shape && !(want === 'H' && shape === 'C')) || shape === '?') out.push(t + ' [' + shape + ' but looks ' + (want || '?') + '] "' + txt.slice(0, 40) + '"'); });
    return n + ' blocks; mismatches:\n' + out.join('\n'); }));
  await b.close();
})();
