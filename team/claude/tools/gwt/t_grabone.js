// node t_grabone.js [html] -> hover shows what a drag picks up; Ctrl+drag takes one block; the rest joins up and stays put
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 950 } }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('dialog', d => d.dismiss());
  await p.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await p.addInitScript(() => { try { localStorage.setItem('gw-grab-tip', '0'); } catch (e) {} });
  await p.goto('file://' + FILE); await p.waitForTimeout(2500); await p.setInputFiles('#sb3ImportFile', '/home/claude/at/team/claude/tools/gwt/mini.sb3');
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 120000 }); await p.waitForTimeout(2500);
  // the longest visible stack; a grab point on block k = left edge, middle of its first row, checked with elementFromPoint
  const pick = k => p.evaluate(k => { const st = [...document.querySelectorAll('#workspaceCanvas > .block-stack')].filter(s => s.offsetParent).sort((a, c) => c.children.length - a.children.length)[0];
    const kids = [...st.children].filter(x => x.classList.contains('scratch-block')); st.id = st.id || 'gwT_stack'; const blk = kids[k]; const r = blk.getBoundingClientRect();
    for (let dx = 6; dx < 60; dx += 3) for (const dy of [10, 14, 8, 18]) { const x = r.left + dx, y = r.top + dy, el = document.elementFromPoint(x, y); if (el && el.closest('.scratch-block') === blk && !el.closest('input,select,button,textarea,.gw7-chip')) return { x, y, n: kids.length, types: kids.map(z => z.dataset.type), id: st.id, top1: kids[1] ? kids[1].getBoundingClientRect().top : 0 }; }
    return null; }, k);
  const stackTypes = id => p.evaluate(id => { const st = document.getElementById(id); return st ? [...st.children].filter(x => x.classList.contains('scratch-block')).map(z => z.dataset.type) : null; }, id);
  const stacks = () => p.evaluate(() => [...document.querySelectorAll('#workspaceCanvas > .block-stack')].map(s => [...s.children].filter(x => x.classList.contains('scratch-block')).map(z => z.dataset.type)));
  let g = await pick(1); ok('test script found (4+ blocks in one stack)', g && g.n >= 4, JSON.stringify(g && g.types));
  await p.mouse.move(g.x, g.y); await p.waitForTimeout(400);
  let cls = await p.evaluate(id => [...document.getElementById(id).children].map(x => x.classList.contains('gw-grab-hint') ? 'H' : x.classList.contains('gw-grab-one') ? 'O' : '-').join(''), g.id);
  ok('hover shows the block and everything under it', cls === '-' + 'H'.repeat(g.n - 1), cls);
  const tip = await p.evaluate(() => { const t = document.getElementById('gwGrabTip'); return t && t.classList.contains('on') ? t.textContent : ''; });
  ok('a short tip explains it (the first few times)', /Hold Ctrl/.test(tip), tip);
  await p.keyboard.down('Control'); await p.waitForTimeout(150);
  cls = await p.evaluate(id => [...document.getElementById(id).children].map(x => x.classList.contains('gw-grab-hint') ? 'H' : x.classList.contains('gw-grab-one') ? 'O' : '-').join(''), g.id);
  ok('holding Ctrl shows only that one block', cls === '-O' + '-'.repeat(g.n - 2), cls);
  // Ctrl+drag block 1 out
  const before = await stacks();
  await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(g.x + 30 * i, g.y + 25 * i); await p.waitForTimeout(25); } await p.mouse.up(); await p.keyboard.up('Control'); await p.waitForTimeout(700);
  let after = await stacks(); const lone = after.find(s => s.length === 1 && s[0] === g.types[1]), orig = await stackTypes(g.id);
  ok('Ctrl+drag takes just that block', !!lone && after.length === before.length + 1, JSON.stringify(after.map(s => s.length)));
  ok('the blocks under it join up (same order, one less)', JSON.stringify(orig) === JSON.stringify(g.types.filter((_, i) => i !== 1)), JSON.stringify(orig));
  ok('no grab glow left after the drag', await p.evaluate(() => !document.querySelector('.gw-grab-hint,.gw-grab-one')));
  // undo brings it back
  await p.keyboard.press('Control+z'); await p.waitForTimeout(800);
  const und = await stacks(); ok('undo puts it back', und.length === before.length && JSON.stringify(und.map(s => s.length).sort()) === JSON.stringify(before.map(s => s.length).sort()), JSON.stringify(und.map(s => s.length)));
  // Ctrl+drag the TOP block: the rest stays exactly where it was
  g = await pick(0);
  await p.mouse.move(g.x, g.y); await p.waitForTimeout(250); await p.keyboard.down('Control');
  await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(g.x - 20 * i, g.y + 30 * i); await p.waitForTimeout(25); } await p.mouse.up(); await p.keyboard.up('Control'); await p.waitForTimeout(700);
  const top1 = await p.evaluate(id => { const st = document.getElementById(id); const k = [...st.children].filter(x => x.classList.contains('scratch-block')); return k[0] ? k[0].getBoundingClientRect().top : null; }, g.id);
  ok('Ctrl+drag of the top block: the rest of the script stays where it was', top1 != null && Math.abs(top1 - g.top1) < 3, 'moved ' + (top1 - g.top1).toFixed(1) + ' px');
  // a plain drag still takes the block and everything under it
  await p.keyboard.press('Control+z'); await p.waitForTimeout(800); g = await pick(1);
  const b2 = await stacks(); await p.mouse.move(g.x, g.y); await p.waitForTimeout(200); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(g.x + 30 * i, g.y + 25 * i); await p.waitForTimeout(25); } await p.mouse.up(); await p.waitForTimeout(700);
  const a2 = await stacks(); ok('a plain drag still takes the block and everything under it', a2.some(s => s.length === g.n - 1 && s[0] === g.types[1]), JSON.stringify(a2.map(s => s.length)));
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
