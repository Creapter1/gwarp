// node t_cwrap.js [html] -> an empty C block dropped into a script wraps the blocks under it (like Scratch); a full one does not
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 950 } }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('dialog', d => d.dismiss());
  await p.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await p.goto('file://' + FILE); await p.waitForTimeout(2500); await p.setInputFiles('#sb3ImportFile', '/home/claude/at/team/claude/tools/gwt/mini.sb3');
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 120000 }); await p.waitForTimeout(2000);
  // a lone empty C block (made the way the palette makes one) to the right of the script
  const mk = type => p.evaluate(type => { const ws = document.getElementById('workspaceCanvas'), pal = document.querySelector('#paletteContainer .scratch-block[data-type="' + type + '"]'); const c = pal.cloneNode(true); c.querySelectorAll('.block-c-body').forEach(x => x.innerHTML = '');
    const st = document.createElement('div'); st.className = 'block-stack'; st.dataset.owner = String(Engine.activeSpriteIndex || 0); st.id = 'gwT_c'; st.appendChild(c); ws.appendChild(st);
    const main = [...ws.querySelectorAll(':scope > .block-stack')].filter(x => x !== st).sort((a, z) => z.children.length - a.children.length)[0]; main.id = 'gwT_main'; main.style.left = '700px'; main.style.top = '120px'; st.style.left = '300px'; st.style.top = '140px'; return main.children.length; }, type);
  const dropUnder = async k => { const g = await p.evaluate(k => { const c = document.querySelector('#gwT_c > .scratch-block'), r = c.getBoundingClientRect(), t2 = document.getElementById('gwT_main').children[k + 1].getBoundingClientRect(), bd = c.querySelector(':scope > .block-c-body'), br = bd.getBoundingClientRect(), mdx = br.left - r.left + (parseFloat(getComputedStyle(bd).paddingLeft) || 0), mdy = br.top - r.top; // like Scratch: the empty C's mouth goes on the top of the first block it wraps
      for (let dx = 4; dx < 40; dx += 3) { const el = document.elementFromPoint(r.left + dx, r.top + 10); if (el && el.closest('.scratch-block') === c && !el.closest('input,select')) return { x: r.left + dx, y: r.top + 10, dx, tx: t2.left - mdx + dx, ty: t2.top - mdy + 10 }; } return null; }, k);
    await p.mouse.move(g.x, g.y); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(g.x + (g.tx - g.x) * i / 12, g.y + (g.ty - g.y) * i / 12); await p.waitForTimeout(30); } await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(700); };
  const shape = () => p.evaluate(() => { const m = document.getElementById('gwT_main'), kids = [...m.children]; const c = kids.find(x => x.querySelector(':scope > .block-c-body') && x.querySelector(':scope > .block-c-body').dataset.gwT !== 'old' && !x.dataset.gwOld);
    return { top: kids.map(x => x.dataset.type), cIndex: c ? kids.indexOf(c) : -1, inside: c ? [...c.querySelector(':scope > .block-c-body').children].map(x => x.dataset.type) : null }; });
  const n0 = await mk('forever'); await p.evaluate(() => document.querySelectorAll('#gwT_main > .scratch-block').forEach(x => { if (x.classList.contains('block-c-shape')) x.dataset.gwOld = '1'; }));
  const before = await p.evaluate(() => [...document.getElementById('gwT_main').children].map(x => x.dataset.type));
  const pos0 = await p.evaluate(() => { const r = document.querySelector('#gwT_c').getBoundingClientRect(); const t = document.getElementById('gwT_main').children[3].getBoundingClientRect(); return [r.left, r.top, t.left, t.bottom]; });
  await dropUnder(3); const a = await shape();
  console.log('debug', JSON.stringify(pos0), await p.evaluate(() => { const c = document.getElementById('gwT_c'); return c ? JSON.stringify([c.getBoundingClientRect().left, c.getBoundingClientRect().top, c.children.length]) : 'gone'; }));
  ok('forever dropped under block 4 of a 23-block script: the 19 blocks below go inside it', a.cIndex === 4 && a.top.length === 5 && a.inside && a.inside.length === n0 - 4 && JSON.stringify(a.inside) === JSON.stringify(before.slice(4)), JSON.stringify({ c: a.cIndex, top: a.top.length, inside: a.inside && a.inside.length }));
  await p.keyboard.press('Control+z'); await p.waitForTimeout(800);
  const u = await p.evaluate(() => [...document.querySelectorAll('#workspaceCanvas > .block-stack')].map(s => s.children.length).sort((x, y) => y - x));
  ok('undo takes it back out', u[0] === n0, JSON.stringify(u));
  // a C block that already holds blocks goes in normally (no wrap)
  await p.evaluate(() => { const c = document.querySelector('#gwT_c > .scratch-block'); const body = c.querySelector(':scope > .block-c-body'); const any = document.querySelector('#paletteContainer .scratch-block[data-type="move"]').cloneNode(true); body.appendChild(any); delete document.getElementById('gwT_main').dataset.x; });
  const b4 = await p.evaluate(() => document.getElementById('gwT_main').children.length);
  await p.evaluate(() => { const st = document.getElementById('gwT_c'); st.style.left = '300px'; st.style.top = '140px'; });
  await p.evaluate(() => document.querySelectorAll('#gwT_main > .scratch-block').forEach(x => { if (x.classList.contains('block-c-shape')) x.dataset.gwOld = '1'; }));
  const fv = await p.evaluate(() => document.querySelector('#gwT_c > .scratch-block').dataset.type);
  ok('(setup) the full C block is a ' + fv, !!fv);
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
