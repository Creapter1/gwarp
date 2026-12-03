// node gamebench3.js <project.sb3> [runs=3] [ms=15000] [app.html] -> the owner's fair test with gamebench.js: TurboWarp and G-Warp take
// turns (TW GW, GW TW, TW GW ...), a fresh page each run, the same player, then the middle value (median) of every number.
const { execFileSync } = require('child_process');
const [sb3, runsArg, msArg, app] = process.argv.slice(2); const runs = +runsArg || 3, ms = String(+msArg || 15000);
const one = eng => { const out = execFileSync('node', [__dirname + '/gamebench.js', sb3, eng, ms].concat(eng === 'gw' && app ? [app] : []), { encoding: 'utf8', timeout: 1200000, maxBuffer: 1 << 24 });
  const line = out.trim().split('\n').reverse().find(l => l.startsWith('{')); return JSON.parse(line); };
const res = { tw: [], gw: [] };
for (let i = 0; i < runs; i++) for (const e of i % 2 ? ['gw', 'tw'] : ['tw', 'gw']) { const r = one(e); res[e].push(r); console.log(`run ${i + 1} ${e}: ticks/s ${r.ticks_s} cpu ${r.cpu_pct}% load ${r.load_s}s heap ${r.heap_mb}MB long ${r.long_tasks} worst ${r.worst_ms}ms errors ${r.errors.length}`); }
const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
console.log('\nmedian         TurboWarp   G-Warp');
for (const k of ['ticks_s', 'raf_s', 'cpu_pct', 'load_s', 'heap_mb', 'long_tasks', 'worst_ms']) console.log(k.padEnd(14), String(med(res.tw.map(r => r[k]))).padStart(9), String(med(res.gw.map(r => r[k]))).padStart(8));
console.log('G-Warp speed vs TurboWarp:', Math.round(med(res.gw.map(r => r.ticks_s)) / med(res.tw.map(r => r.ticks_s)) * 100) + '%');
