// G-Warp on GTA ONLINE: 4 s DevTools timeline trace, main-thread time by event name (Layout, style, paint, GC, scripts)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (process.env.APP || '/home/claude/rel/app.html')); await p.waitForTimeout(3500); await p.setInputFiles('#sb3ImportFile', process.argv[2]);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 180000 }); await p.waitForTimeout(5000);
  await p.click('#greenFlagBtn'); await p.waitForTimeout(4000);
  await b.startTracing(p, { categories: ['devtools.timeline', 'v8', 'disabled-by-default-devtools.timeline', 'blink.user_timing'] });
  await p.waitForTimeout(4000); const buf = await b.stopTracing(); const ev = JSON.parse(buf.toString()).traceEvents;
  const main = ev.find(e => e.name === 'thread_name' && e.args && e.args.name === 'CrRendererMain'); const tid = main && main.tid, pid = main && main.pid;
  const sum = {}, cnt = {}; for (const e of ev) { if (e.tid !== tid || e.pid !== pid || e.ph !== 'X' || !e.dur) continue; sum[e.name] = (sum[e.name] || 0) + e.dur; cnt[e.name] = (cnt[e.name] || 0) + 1; }
  for (const [k, v] of Object.entries(sum).sort((a, c) => c[1] - a[1]).slice(0, 28)) console.log((v / 1000).toFixed(0).padStart(6) + ' ms', String(cnt[k]).padStart(5) + 'x', k);
  await b.close();
})();
