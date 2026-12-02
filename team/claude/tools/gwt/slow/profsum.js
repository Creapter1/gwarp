// node profsum.js file.cpuprofile [top=30] -> self time and total time per function (name file:line), from a Chrome CPU profile
const fs = require('fs'); const P = JSON.parse(fs.readFileSync(process.argv[2])); const top = +process.argv[3] || 30;
const byId = new Map(P.nodes.map(n => [n.id, n])); const parent = new Map();
for (const n of P.nodes) for (const c of n.children || []) parent.set(c, n.id);
const self = new Map(); const dt = P.timeDeltas; let total = 0;
for (let i = 0; i < P.samples.length; i++) { const d = dt[i] || 0; total += d; self.set(P.samples[i], (self.get(P.samples[i]) || 0) + d); }
const key = n => { const f = n.callFrame; return `${f.functionName || '(anon)'} ${(f.url || '').split('/').pop()}:${f.lineNumber + 1}`; };
const S = new Map(), T = new Map();
for (const [id, t] of self) {
  const n = byId.get(id); const k = key(n); S.set(k, (S.get(k) || 0) + t);
  const seen = new Set(); let cur = id; while (cur != null) { const kk = key(byId.get(cur)); if (!seen.has(kk)) { seen.add(kk); T.set(kk, (T.get(kk) || 0) + t); } cur = parent.get(cur); }
}
const pr = (m, title) => { console.log(`--- ${title} (of ${(total / 1000).toFixed(0)} ms)`); [...m].sort((a, b) => b[1] - a[1]).slice(0, top).forEach(([k, t]) => console.log(`${(t / 1000).toFixed(0).padStart(7)} ms ${(t / total * 100).toFixed(1).padStart(5)}%  ${k}`)); };
pr(S, 'self'); pr(T, 'total');
