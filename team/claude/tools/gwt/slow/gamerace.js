// node gamerace.js <project.sb3> "<play steps>" [runs=3] [app.html] -> the owner's fair test for a real game: TurboWarp and G-Warp take
// turns (TW, GW, GW, TW, ...), each run is a fresh page with the same scripted player (play.js), and every timed step reports the
// middle value (median) of its engine ticks/s and main-thread busy %. Same machine, same viewport stage size, project's own FPS setting.
const { execFileSync } = require('child_process');
const [sb3, steps, runsArg, app] = process.argv.slice(2); const runs = +runsArg || 3;
const one = eng => { const out = execFileSync('node', [__dirname + '/play.js', sb3, eng, steps].concat(eng === 'gw' && app ? [app] : []), { encoding: 'utf8', timeout: 900000, maxBuffer: 1 << 24 });
  const rows = []; for (const l of out.split('\n')) { const m = /^\s+(wait \d+)\s+ticks\/s\s+([\d.]+)\s+busy (\d+)%/.exec(l); if (m) rows.push([m[1], +m[2], +m[3]]); }
  const ld = /loaded in ([\d.]+) s/.exec(out); return { rows, load: ld ? +ld[1] : NaN }; };
const R = { tw: [], gw: [] };
for (let i = 0; i < runs; i++) { const order = i % 2 ? ['gw', 'tw'] : ['tw', 'gw']; for (const e of order) { R[e].push(one(e)); process.stderr.write(`run ${i + 1} ${e} done\n`); } }
const med = a => { const s = a.filter(x => x === x).sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : NaN; };
console.log('step'.padEnd(12), 'TW ticks/s'.padStart(11), 'GW ticks/s'.padStart(11), 'TW busy'.padStart(8), 'GW busy'.padStart(8), '  GW/TW');
const n = Math.min(...R.tw.map(r => r.rows.length), ...R.gw.map(r => r.rows.length));
let st = 0, sg = 0;
for (let k = 0; k < n; k++) { const t = med(R.tw.map(r => r.rows[k][1])), g = med(R.gw.map(r => r.rows[k][1])); st += t; sg += g;
  console.log(`${k + 1}. ${R.tw[0].rows[k][0]}`.padEnd(12), t.toFixed(1).padStart(11), g.toFixed(1).padStart(11), (med(R.tw.map(r => r.rows[k][2])) + '%').padStart(8), (med(R.gw.map(r => r.rows[k][2])) + '%').padStart(8), '  ' + Math.round(g / t * 100) + '%'); }
console.log('all steps'.padEnd(12), (st / n).toFixed(1).padStart(11), (sg / n).toFixed(1).padStart(11), ''.padStart(17), '  ' + Math.round(sg / st * 100) + '%');
console.log('load s'.padEnd(12), med(R.tw.map(r => r.load)).toFixed(1).padStart(11), med(R.gw.map(r => r.load)).toFixed(1).padStart(11));
