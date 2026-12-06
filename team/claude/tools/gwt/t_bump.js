// node t_bump.js [html] -> Alt+drag drags a copy (TurboWarp / Scratch Addons); after a drop, a script that only LOOKS joined is
// bumped away (Scratch): a script that grew into the one under it, and a script ending in "forever" dropped mid-script
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 950 } }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('dialog', d => d.dismiss());
  await p.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await p.addInitScript(() => { try { localStorage.setItem('gw-grab-tip', '9'); } catch (e) {} });
  await p.goto('file://' + FILE); await p.waitForTimeout(2500); await p.setInputFiles('#sb3ImportFile', '/home/claude/at/team/claude/tools/gwt/mini.sb3');
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 120000 }); await p.waitForTimeout(2000);
  await p.evaluate(() => { const ws = document.getElementById('workspaceCanvas'), pal = t => document.querySelector('#paletteContainer .scratch-block[data-type="' + t + '"]');
    ws.querySelectorAll(':scope > .block-stack').forEach(s => { s.style.left = '1500px'; });
    const mk = (id, x, y, els) => { const st = document.createElement('div'); st.className = 'block-stack'; st.dataset.owner = String(Engine.activeSpriteIndex || 0); st.id = id; st.style.left = x + 'px'; st.style.top = y + 'px'; els.forEach(e => st.appendChild(e)); ws.appendChild(st); return st; };
    const cl = (t, id) => { const c = pal(t).cloneNode(true); c.querySelectorAll('.block-c-body').forEach(x => x.innerHTML = ''); if (id) c.id = id; return c; };
    mk('B_a', 300, 140, [cl('when_flag'), cl('move', 'B_a1'), cl('turn_cw', 'B_a2')]);
    mk('B_lone', 640, 140, [cl('say', 'B_say')]);                    // a lone block to add onto B_a
    mk('B_cap', 640, 420, [cl('move', 'B_c1'), cl('forever')]);      // a script that ends in forever
    mk('B_hat', 860, 520, [cl('when_flag', 'B_h')]); mk('B_c', 760, 160, [cl('when_flag'), cl('move', 'B_cm')]); });
  await p.waitForTimeout(400);
  // B_under: a script whose top sits 12 px below the point where B_a's bottom will be after one more block (not touching yet)
  const geo = await p.evaluate(() => { const a2 = document.getElementById('B_a2').getBoundingClientRect(), say = document.getElementById('B_say').getBoundingClientRect(), cv = document.getElementById('workspaceCanvas').getBoundingClientRect();
    const st = document.createElement('div'); st.className = 'block-stack'; st.dataset.owner = String(Engine.activeSpriteIndex || 0); st.id = 'B_under';
    const m = document.querySelector('#paletteContainer .scratch-block[data-type="move"]').cloneNode(true); m.id = 'B_u1'; st.appendChild(m);
    st.style.left = (a2.left - cv.left) + 'px'; st.style.top = (a2.bottom - cv.top + say.height + 12) + 'px'; document.getElementById('workspaceCanvas').appendChild(st);
    return { a2b: a2.bottom, sayH: say.height }; });
  await p.waitForTimeout(300);
  const box = id => p.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom }; }, id);
  const grip = id => p.evaluate(id => { const c = document.getElementById(id), r = c.getBoundingClientRect(); for (let dx = 4; dx < 40; dx += 3) { const el = document.elementFromPoint(r.left + dx, r.top + 8); if (el && el.closest('.scratch-block') === c && !el.closest('input,select')) return { x: r.left + dx, y: r.top + 8, dx }; } return null; }, id);
  const drag = async (id, tx, ty, mods = []) => { const g = await grip(id); for (const k of mods) await p.keyboard.down(k); await p.mouse.move(g.x, g.y); await p.mouse.down();
    for (let i = 1; i <= 10; i++) { await p.mouse.move(g.x + (tx + g.dx - g.x) * i / 10, g.y + (ty + 8 - g.y) * i / 10); await p.waitForTimeout(25); } await p.waitForTimeout(150); await p.mouse.up(); for (const k of mods) await p.keyboard.up(k); await p.waitForTimeout(600); };
  const kids = id => p.evaluate(id => [...document.getElementById(id).children].map(x => x.dataset.type).join(','), id);
  // 1) Alt+drag the move of B_a: a copy (move, turn) goes to the right; B_a keeps all 3 blocks
  const n0 = await p.evaluate(() => document.querySelectorAll('#workspaceCanvas > .block-stack').length), a1 = await box('B_a1');
  await drag('B_a1', a1.x + 560, a1.y + 560, ['Alt']);
  const c1 = await p.evaluate(() => { const all = [...document.querySelectorAll('#workspaceCanvas > .block-stack')]; const st = all[all.length - 1]; return { n: all.length, kids: [...st.children].map(x => x.dataset.type).join(',') }; });
  ok('Alt+drag drags a copy (the block and those under it); the original stays', c1.n === n0 + 1 && c1.kids === 'move,turn_cw' && (await kids('B_a')) === 'when_flag,move,turn_cw', JSON.stringify({ c1, a: await kids('B_a') }));
  // 2) Ctrl+Alt+drag copies just one block
  const a1b = await box('B_a1'); await drag('B_a1', a1b.x + 150, a1b.y + 520, ['Control', 'Alt']);
  const c2 = await p.evaluate(() => { const all = [...document.querySelectorAll('#workspaceCanvas > .block-stack')]; const st = all[all.length - 1]; return { n: all.length, kids: [...st.children].map(x => x.dataset.type).join(',') }; });
  ok('Ctrl+Alt+drag copies only that block', c2.n === n0 + 2 && c2.kids === 'move' && (await kids('B_a')) === 'when_flag,move,turn_cw', JSON.stringify(c2));
  // 3) B_a grows by one block (say added at its end): its new bottom is now 12 px above B_under's top -> B_under is bumped away
  const u0 = await box('B_under'), a2 = await box('B_a2');
  await drag('B_say', a2.x, a2.b);
  const u1 = await box('B_under');
  ok('a script grew into the one under it: that one is bumped away (still separate)', (await kids('B_a')) === 'when_flag,move,turn_cw,say' && u1.x > u0.x + 20 && u1.y > u0.y + 20 && (await kids('B_under')) === 'move', JSON.stringify({ a: await kids('B_a'), u0: [u0.x, u0.y], u1: [u1.x, u1.y] }));
  // 4) a script ending in forever dropped on a joint in the middle of B_a: it cannot go in, so it is bumped (not left overlapping)
  const j = await box('B_a1'); await drag('B_c1', j.x, j.b);
  const cap = await box('B_c1'), j2 = await box('B_a1');
  ok('a "forever" script dropped mid-script: not joined, and bumped off the joint', (await kids('B_a')) === 'when_flag,move,turn_cw,say' && Math.hypot(cap.x - j2.x, cap.y - j2.b) > 40, JSON.stringify({ cap: [cap.x, cap.y], joint: [j2.x, j2.b] }));
  // 5) a start block (no top joint) dropped right under a script is left where it is (Scratch does not bump it either)
  const say = await box('B_cm'); await drag('B_h', say.x, say.b + 4); const h1 = await box('B_h');
  ok('a start block put under a script stays where it was dropped', Math.abs(h1.x - say.x) < 6 && Math.abs(h1.y - say.b - 4) < 6, JSON.stringify({ h: [h1.x, h1.y], want: [say.x, say.b + 4] }));
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
