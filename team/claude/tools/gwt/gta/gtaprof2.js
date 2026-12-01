// G-Warp on a big project: 4 s CPU profile after the green flag, top self time and top "total" by function
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (process.env.APP || '/home/claude/rel/app.html')); await p.waitForTimeout(3500); await p.setInputFiles('#sb3ImportFile', process.argv[2]);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 180000 }); await p.waitForTimeout(5000);
  await p.click('#greenFlagBtn'); await p.waitForTimeout(4000);
  const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 });
  await c.send('Profiler.start'); await p.waitForTimeout(4000); const { profile } = await c.send('Profiler.stop');
  const byId = {}; for (const n of profile.nodes) byId[n.id] = n; const self = {}; let tot = 0; const nm = n => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop().slice(0, 20)}:${n.callFrame.lineNumber + 1}`;
  profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] || 0; self[nm(byId[id])] = (self[nm(byId[id])] || 0) + d; tot += d; });
  const parent = {}; for (const n of profile.nodes) for (const k of n.children || []) parent[k] = n.id; const incl = {};
  profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] || 0; const seen = new Set(); let x = id; while (x !== undefined) { const k = nm(byId[x]); if (!seen.has(k)) { incl[k] = (incl[k] || 0) + d; seen.add(k); } x = parent[x]; } });
  console.log('total ms', (tot / 1000).toFixed(0)); console.log('-- self'); for (const [k, v] of Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log((v / tot * 100).toFixed(1).padStart(5) + '%', k.slice(0, 100));
  console.log('-- total (incl. children)'); for (const [k, v] of Object.entries(incl).sort((a, b) => b[1] - a[1]).slice(0, 22)) console.log((v / tot * 100).toFixed(1).padStart(5) + '%', k.slice(0, 100));
  const want = (process.env.WHO || 'querySelectorAll,querySelector,getAttribute,(program),drawImage').split(',');
  for (const w of want) { const by = {}; let all = 0; profile.samples.forEach((id, i) => { const n = byId[id]; if ((n.callFrame.functionName || '(anon)') !== w) return; const d = profile.timeDeltas[i] || 0; all += d; let x = parent[id], ch = []; for (let k = 0; k < 3 && x !== undefined; k++) { ch.push(nm(byId[x]).slice(0, 40)); x = parent[x]; } const key = ch.join(' < '); by[key] = (by[key] || 0) + d; });
    console.log('== callers of', w, (all / tot * 100).toFixed(1) + '%'); for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log((v / tot * 100).toFixed(1).padStart(5) + '%', k); }
  await b.close();
})();
