// node callers.js file.cpuprofile "<function name regex>" [depth=3] -> which callers spend time in that function (self time, grouped by caller chain)
const fs = require('fs'); const P = JSON.parse(fs.readFileSync(process.argv[2])); const re = new RegExp(process.argv[3]); const depth = +process.argv[4] || 3;
const byId = new Map(P.nodes.map(n => [n.id, n])); const parent = new Map(); for (const n of P.nodes) for (const c of n.children || []) parent.set(c, n.id);
const self = new Map(); for (let i = 0; i < P.samples.length; i++) self.set(P.samples[i], (self.get(P.samples[i]) || 0) + (P.timeDeltas[i] || 0));
const key = n => { const f = n.callFrame; return `${f.functionName || '(anon)'}:${f.lineNumber + 1}`; };
const agg = new Map(); let tot = 0;
for (const [id, t] of self) { const n = byId.get(id); if (!re.test(n.callFrame.functionName)) continue; tot += t; const chain = []; let cur = parent.get(id); while (cur != null && chain.length < depth) { chain.push(key(byId.get(cur))); cur = parent.get(cur); } const k = chain.join(' < '); agg.set(k, (agg.get(k) || 0) + t); }
console.log('total', (tot / 1000).toFixed(0), 'ms'); [...agg].sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, t]) => console.log((t / 1000).toFixed(0).padStart(6), 'ms ', k));
