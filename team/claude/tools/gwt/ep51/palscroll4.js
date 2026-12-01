// Episode 5.1: click Events, then Operators in the block palette: does the list go straight to Operators, or up and down first?
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} }); await p.goto('file://' + process.argv[2]); await p.waitForTimeout(4500);
  const info = await p.evaluate(() => { const r = document.getElementById('gwCategoryRail'); return r ? [...r.querySelectorAll('button,[role=button],.category-item,div[data-category]')].slice(0, 14).map(x => (x.dataset.category || x.dataset.cat || '') + ':' + (x.textContent || '').trim().slice(0, 12)) : 'no rail'; });
  console.log('rail', JSON.stringify(info));
  const clickCat = async name => { const ok = await p.evaluate(n => { const r = document.getElementById('gwCategoryRail'); const el = [...r.querySelectorAll('*')].find(x => x.children.length <= 3 && (x.textContent || '').trim() === n && x.offsetParent); if (!el) return false; const bb = el.getBoundingClientRect(); window.__clk = [bb.left + bb.width / 2, bb.top + bb.height / 2]; return true; }, name); if (!ok) return false; const [x, y] = await p.evaluate(() => window.__clk); await p.mouse.click(x, y); return true; };
  for (const [from, to] of (process.argv[3] || 'Events>Operators,Operators>Motion,Motion>Variables').split(',').map(s => s.split('>'))) {
    console.log('click', from, await clickCat(from)); await p.waitForTimeout(1500);
    await p.evaluate(() => { const pc = document.getElementById('paletteContainer'), pb = document.getElementById('paletteBlocks'); window.__sc = []; const t0 = performance.now(); const f = () => { const el = [pc, pb].find(e => e && e.scrollHeight > e.clientHeight + 2) || pc; const r = document.getElementById('gwCategoryRail'); const act = r ? [...r.querySelectorAll('.cat-btn.gwc-pal-on')].map(x => x.dataset.cat).join('+') : '?'; const sec = document.getElementById('sec-' + (window.__tgt || '')); const rel = sec && el ? Math.round(sec.getBoundingClientRect().top - el.getBoundingClientRect().top) : -1; window.__sc.push([Math.round(performance.now() - t0), 'v' + rel + '/o' + (sec ? sec.offsetTop : -1) + ':' + (el ? Math.round(el.scrollTop) : '-')]); if (performance.now() - t0 < 1600) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await p.evaluate(n => { window.__tgt = n.toLowerCase(); }, to); console.log('click', to, await clickCat(to)); await p.waitForTimeout(1700);
    const sc = await p.evaluate(() => window.__sc); const vals = sc.map(x => x[1]); const tops = vals.map(v => +String(v).split(':')[1]); const acts = []; for (const v of vals) { const a = String(v).split(':')[0]; if (acts[acts.length - 1] !== a) acts.push(a); } console.log('JSON ' + JSON.stringify(sc.map(x => [x[0], +String(x[1]).split('/')[0].slice(1)])));
    let dirChanges = 0, last = 0; for (let i = 1; i < tops.length; i++) { const d = Math.sign(tops[i] - tops[i - 1]); if (d && last && d !== last) dirChanges++; if (d) last = d; }
    const uniq = []; for (const v of vals) if (uniq[uniq.length - 1] !== v) uniq.push(v);
    console.log(from, '->', to, 'direction changes', dirChanges, 'path', uniq.map(v => v.split(':')[1]).join(' '));
  }
  await b.close();
})();
