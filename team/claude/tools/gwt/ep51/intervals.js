// list every setInterval G-Warp makes (period + where), to find animation drivers that the run throttle slows to once per 5 s
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await prep(p); await p.addInitScript(() => { const si = window.setInterval; window.__IV = []; window.setInterval = function (fn, ms) { try { const st = String(new Error().stack).split('\n').slice(2).find(l => !/gw-run-throttle|__IV/.test(l)) || ''; window.__IV.push([ms, (st.match(/app\.html:(\d+)/) || st.match(/([\w-]+\.js:\d+)/) || [, st.trim().slice(0, 50)])[1], !!(fn && fn.gwRunCritical)]); } catch (e) {} return si.apply(this, arguments); }; });
  await p.goto('file://' + process.argv[2]); await p.waitForTimeout(6000);
  const iv = await p.evaluate(() => window.__IV);
  const fast = iv.filter(x => (x[0] || 0) < 300).sort((a, c) => a[0] - c[0]);
  console.log('all', iv.length, 'under 300 ms', fast.length); console.log(fast.map(x => x[0] + '@' + x[1] + (x[2] ? '!' : '')).join('  '));
  await b.close();
})();
