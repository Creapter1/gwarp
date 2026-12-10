// G-Warp bug robot. Runs on GitHub's own computers every hour (.github/workflows/bug-robot.yml), free on public repositories.
// It opens random shared Scratch projects in G-Warp (this repository's own app.html), runs each for a few seconds, and files
// ONE GitHub issue per new kind of problem (label "bug-robot"). The same problem again only updates that issue's count.
// Only public Scratch projects are used; nothing private is ever opened or posted.
//
// Run by hand:  COUNT=3 DRY=1 node tools/bug-robot/hunt.mjs      (DRY=1: print the issues instead of filing them)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd(), COUNT = +process.env.COUNT || 8, REPO = process.env.REPO || 'Creapter1/zapwarp', TOKEN = process.env.GITHUB_TOKEN || '';
const DRY = process.env.DRY === '1' || !TOKEN, IDS = (process.env.IDS || '').split(',').map(Number).filter(Boolean);
const MAX_NEW = 5, LOAD_MS = 90000, RUN_MS = 12000, LO = 1000000000, HI = 1200000000, LIVE = 'https://creapter1.github.io/zapwarp/app.html';
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---- the checkout as a small web server (G-Warp needs http, not file://)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

// ---- random shared projects (Scratch answers 404 for numbers that are not shared)
async function pick() {
  const out = []; if (IDS.length) return IDS.map(id => ({ id, title: '', author: '' }));
  for (let i = 0; i < 600 && out.length < COUNT; i++) {
    const id = LO + Math.floor(Math.random() * (HI - LO)); const r = await fetch('https://api.scratch.mit.edu/projects/' + id).catch(() => null);
    if (!r || r.status !== 200) { if (r && r.status === 429) await wait(5000); continue; }
    const m = await r.json().catch(() => null); if (m && m.id) out.push({ id, title: String(m.title || 'Untitled'), author: String(m.author?.username || '') });
  }
  return out;
}

// ---- one project: open, green flag, a key, a click, watch for problems
const NET = /Failed to load resource|net::ERR_|ERR_INTERNET|status of 40\d|status of 50\d|favicon|AudioContext/i;
const JSERR = /TypeError|ReferenceError|RangeError|SyntaxError|is not a function|Cannot read|Cannot set|is not defined|undefined is not|Maximum call stack|\[G-Warp/i;
async function runOne(browser, p) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } }), page = await ctx.newPage();
  if (process.env.STUB_SB3) {            // testing without the internet: every Scratch project is this local .sb3
    await ctx.route(/trampoline\.turbowarp\.(org|xyz)\/api\/projects\/\d+/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ id: p.id, title: 'stub', author: { username: 'stub' }, project_token: 'tok' }) }));
    await ctx.route(/projects\.scratch\.mit\.edu\/\d+/, r => r.fulfill({ status: 200, contentType: 'application/octet-stream', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(process.env.STUB_SB3) })); }
  const res = { ...p, loaded: false, ms: 0, version: '', problems: [] }, seen = new Set();
  const add = (type, msg, detail = '') => { const k = type + msg; if (seen.has(k)) return; seen.add(k); res.problems.push({ type, msg: String(msg).slice(0, 300), detail: String(detail).slice(0, 1500) }); };
  page.on('pageerror', e => add('Error', e.message, (e.stack || '').split('\n').slice(0, 8).join('\n')));
  // 9 Dec 2026 (A1): G-Warp's own engines report a script that died as a warning ("[G-Warp fast] script stopped by an error ...");
  // the robot only read errors, so it missed the "itemNum is not a function" bug that stopped a 3D game's drawing scripts
  page.on('console', m => { const t = m.text(); if ((m.type() === 'error' || (m.type() === 'warning' && /script stopped by an error|\[G-Warp warp\] (unit|could not)/.test(t))) && !NET.test(t) && JSERR.test(t)) add('Console error', t); });
  page.on('dialog', d => d.dismiss().catch(() => {}));
  const t0 = Date.now();
  try {
    await page.goto(`${BASE}/app.html#scratch=${p.id}`, { referer: `${BASE}/index.html`, timeout: 60000 });
    while (Date.now() - t0 < LOAD_MS) {
      await wait(500);
      const st = await page.evaluate(() => ({ ok: !!(window.GW && GW.__sb3Project === true && window.Engine && Engine.sprites && Engine.sprites.length), v: window.GW_BUILD?.version || '' })).catch(() => ({ ok: false }));
      if (st.v) res.version = st.v; if (st.ok) { res.loaded = true; break; }
      const yes = page.getByRole('button', { name: /^Load project$/ }); if (await yes.count().catch(() => 0)) await yes.first().click().catch(() => {});
    }
    res.ms = Date.now() - t0;
    if (!res.loaded) add('Did not open', 'The project did not open within 90 seconds');
    else {
      await wait(1500); await page.click('#greenFlagBtn', { timeout: 5000 }).catch(() => {});
      await wait(3000); await page.keyboard.press('Space').catch(() => {});
      const box = await page.locator('#stageCanvas').boundingBox().catch(() => null);
      await wait(3000); if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
      await wait(RUN_MS - 6000);
      const alive = await Promise.race([page.evaluate(() => 1).catch(() => 0), wait(10000).then(() => 0)]);
      if (!alive) add('Freeze', 'The page stopped answering while the project ran');
      else {
        const info = await page.evaluate(() => { const d = window.GW_HEALTH && GW_HEALTH.data; return { ev: (d && d.events || []).filter(e => /error|crash|fail/i.test(e.kind || '')).map(e => [e.kind, String(e.text || '')]), un: (d && d.import && d.import.unsupported) || [] }; }).catch(() => ({ ev: [], un: [] }));
        for (const [k, t] of info.ev) add('G-Warp ' + k, t);
        for (const u of info.un) add('Unsupported block', typeof u === 'string' ? u : (u.opcode || u.type || JSON.stringify(u)));
      }
    }
  } catch (e) { add('Robot could not run it', e.message); }
  await ctx.close().catch(() => {}); return res;
}

// ---- GitHub issues: one per kind of problem
const norm = s => String(s).replace(/https?:\/\/\S+/g, 'URL').replace(/\b\d{3,}\b/g, '#').replace(/(["'`]).{1,40}?\1/g, '"…"').replace(/\s+/g, ' ').trim();
const sigOf = pr => crypto.createHash('sha1').update(pr.type + '|' + norm(pr.msg) + '|' + (pr.detail.split('\n')[1] || '').replace(/:\d+:\d+/g, '').replace(/https?:\/\/[^/]+/g, '')).digest('hex').slice(0, 12);
async function gh(method, url, body) {
  const r = await fetch('https://api.github.com' + url, { method, headers: { Authorization: 'Bearer ' + TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'gwarp-bug-robot' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok && r.status !== 422) throw new Error(`GitHub ${method} ${url}: ${r.status} ${(await r.text()).slice(0, 200)}`); return r.status === 204 ? null : r.json().catch(() => null);
}
// 9 Dec (privacy): public issues show only the project number and links - no titles or Scratch usernames (many makers are children);
// quiet() keeps an "@name" or "#12" in an error message from pinging a GitHub user or linking an issue
const link = p => `[project ${p.id}](https://scratch.mit.edu/projects/${p.id}) - open it in G-Warp: ${LIVE}#scratch=${p.id}`;
const quiet = s => String(s).replace(/@/g, '@\u200b').replace(/#(?=\d)/g, '#\u200b');

const projects = await pick(); console.log(`testing ${projects.length} projects:`, projects.map(p => p.id).join(', '));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {}); const results = [];
for (const p of projects) { const r = await runOne(browser, p); results.push(r); console.log(p.id, r.loaded ? `opened in ${(r.ms / 1000).toFixed(1)} s` : 'NOT opened', r.problems.length + ' problem(s)', r.problems.map(x => x.type + ': ' + x.msg.slice(0, 90)).join(' | ')); }
await browser.close(); server.close();

const found = new Map();
for (const r of results) for (const pr of r.problems) { const s = sigOf(pr); if (!found.has(s)) found.set(s, { pr, sig: s, projects: [] }); found.get(s).projects.push(r); }
let made = 0, updated = 0;
if (DRY) for (const f of found.values()) console.log(`\nWOULD FILE [robot] ${f.pr.type}: ${norm(f.pr.msg).slice(0, 90)}  (sig ${f.sig}, ${f.projects.length} project(s))`);
else {
  await gh('POST', `/repos/${REPO}/labels`, { name: 'bug-robot', color: 'd73a4a', description: 'Found by the G-Warp bug robot (random Scratch projects)' }).catch(() => {});
  const known = new Map();
  for (let page = 1; page <= 5; page++) { const list = await gh('GET', `/repos/${REPO}/issues?labels=bug-robot&state=all&per_page=100&page=${page}`) || [];
    for (const is of list) { const m = /bug-robot sig:([0-9a-f]{12})/.exec(is.body || ''); if (m && !known.has(m[1])) known.set(m[1], is); } if (list.length < 100) break; }
  for (const f of found.values()) {
    const is = known.get(f.sig), now = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC', v = f.projects[0].version;
    if (!is) { if (made >= MAX_NEW) continue; made++;
      const body = `**What happened:** ${f.pr.type}: ${quiet(f.pr.msg)}\n\n**Seen in:** ${link(f.projects[0])}\n\n**G-Warp version:** ${v || 'unknown'}  -  first seen ${now}\n\n` +
        (f.pr.detail ? '**Details:**\n```\n' + f.pr.detail + '\n```\n\n' : '') + `**Seen 1 time** in ${f.projects.length} project(s) this run.\n\n` +
        '**How to check a fix:** open the G-Warp link above, press the green flag, and watch the browser console (F12).\n\n' +
        '_Filed by the bug robot. Fixers: read AGENTS.md first (backup before editing, smallest fix, test, write down what you did)._\n\n' + `<!-- bug-robot sig:${f.sig} -->\n<!-- seen:1 -->`;
      await gh('POST', `/repos/${REPO}/issues`, { title: `[robot] ${f.pr.type}: ${quiet(norm(f.pr.msg).slice(0, 90))}`, body, labels: ['bug-robot'] });
    } else { updated++;
      const n = (+(/<!-- seen:(\d+) -->/.exec(is.body || '') || [0, 1])[1]) + 1;
      let body = (is.body || '').replace(/<!-- seen:\d+ -->/, `<!-- seen:${n} -->`).replace(/\*\*Seen \d+ times?\*\*/, `**Seen ${n} times**`);
      if (!body.includes(`/projects/${f.projects[0].id})`)) body = body.replace(/\n\n\*\*How to check a fix/, `\n- also: ${link(f.projects[0])} (${now}, v${v})\n\n**How to check a fix`);
      await gh('PATCH', `/repos/${REPO}/issues/${is.number}`, { body, ...(is.state === 'closed' ? { state: 'open' } : {}) });
      if (is.state === 'closed') await gh('POST', `/repos/${REPO}/issues/${is.number}/comments`, { body: `Happened again after it was closed (G-Warp v${v}, ${now}): ${link(f.projects[0])}` });
    }
  }
}
const sum = [`## G-Warp bug robot`, `${results.length} random Scratch projects, ${found.size} kind(s) of problem, ${made} new issue(s), ${updated} updated.`, '', '| Project | Opened | Problems |', '|---|---|---|',
  ...results.map(r => `| [project ${r.id}](https://scratch.mit.edu/projects/${r.id}) | ${r.loaded ? (r.ms / 1000).toFixed(1) + ' s' : 'no'} | ${r.problems.map(x => x.type).join(', ') || 'none'} |`)].join('\n');
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, sum + '\n'); console.log('\n' + sum);
