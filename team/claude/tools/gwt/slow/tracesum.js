// node tracesum.js trace.json [top=40] -> main-thread (renderer) time by trace event name, self time (children subtracted)
const fs = require('fs'); const T = JSON.parse(fs.readFileSync(process.argv[2])); const ev = T.traceEvents || T; const top = +process.argv[3] || 40;
const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') names[e.pid + ':' + e.tid] = e.args.name;
const threads = {}; for (const e of ev) if (e.ph === 'X' && e.dur) (threads[e.pid + ':' + e.tid] = threads[e.pid + ':' + e.tid] || []).push(e);
for (const [k, list] of Object.entries(threads)) {
  const nm = names[k] || k; if (!/CrRendererMain|CrGpuMain|VizCompositor|Compositor$|CompositorTileWorker/.test(nm)) continue;
  list.sort((a, b) => a.ts - b.ts || b.dur - a.dur); const self = {}, stack = []; let tot = 0;
  for (const e of list) { while (stack.length && stack[stack.length - 1].ts + stack[stack.length - 1].dur <= e.ts) stack.pop();
    if (stack.length) { const p = stack[stack.length - 1]; self[p.name] = (self[p.name] || 0) - Math.min(e.dur, p.ts + p.dur - e.ts); } else tot += e.dur;
    self[e.name] = (self[e.name] || 0) + e.dur; stack.push(e); }
  console.log(`=== ${nm} (${k}) top-level busy ${(tot / 1000).toFixed(0)} ms`);
  Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, top).forEach(([n, t]) => console.log(`${(t / 1000).toFixed(1).padStart(9)} ms  ${n}`));
}
