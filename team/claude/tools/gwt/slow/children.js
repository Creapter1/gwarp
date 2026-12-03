// node children.js file.cpuprofile "<function name regex>" "<line>" -> what a function spends its time in (total time of direct children)
const fs = require('fs'); const P = JSON.parse(fs.readFileSync(process.argv[2])); const re = new RegExp(process.argv[3]); const line = +process.argv[4] || 0;
const byId = new Map(P.nodes.map(n => [n.id, n])); const self = new Map(); for (let i = 0; i < P.samples.length; i++) self.set(P.samples[i], (self.get(P.samples[i]) || 0) + (P.timeDeltas[i] || 0));
const tot = n => (self.get(n.id) || 0) + (n.children || []).reduce((a, c) => a + tot(byId.get(c)), 0);
const agg = new Map(); let all = 0;
for (const n of P.nodes) { const f = n.callFrame; if (!re.test(f.functionName) || (line && f.lineNumber + 1 !== line)) continue; all += tot(n); agg.set('(self)', (agg.get('(self)') || 0) + (self.get(n.id) || 0));
  for (const c of n.children || []) { const cn = byId.get(c), k = `${cn.callFrame.functionName || '(anon)'}:${cn.callFrame.lineNumber + 1}`; agg.set(k, (agg.get(k) || 0) + tot(cn)); } }
console.log('total', (all / 1000).toFixed(0), 'ms'); [...agg].sort((a, b) => b[1] - a[1]).slice(0, 20).forEach(([k, t]) => console.log((t / 1000).toFixed(0).padStart(6), 'ms ', k));
