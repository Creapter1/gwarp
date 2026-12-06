// node t_dup.js [html] -> right-click > Duplicate works like Scratch: copies the clicked block and the blocks under it (not the
// whole script), the copy sticks to the mouse until a click puts it down (it snaps, and the click does not run the script);
// "Delete Block" shows how many blocks go with it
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
  // when flag / move / turn / repeat { move, move } and a second script (when flag / say) to snap onto
  await p.evaluate(() => { const ws = document.getElementById('workspaceCanvas'), pal = t => document.querySelector('#paletteContainer .scratch-block[data-type="' + t + '"]');
    ws.querySelectorAll(':scope > .block-stack').forEach(s => { s.style.left = '1500px'; });
    const mk = (id, x, y, els) => { const st = document.createElement('div'); st.className = 'block-stack'; st.dataset.owner = String(Engine.activeSpriteIndex || 0); st.id = id; st.style.left = x + 'px'; st.style.top = y + 'px'; els.forEach(e => st.appendChild(e)); ws.appendChild(st); return st; };
    const cl = (t, id) => { const c = pal(t).cloneNode(true); c.querySelectorAll('.block-c-body').forEach(x => x.innerHTML = ''); if (id) c.id = id; return c; };
    const rp = cl('repeat', 'D_rep'), body = rp.querySelector(':scope > .block-c-body'); body.appendChild(cl('move', 'D_in1')); body.appendChild(cl('turn_cw', 'D_in2'));
    mk('D_main', 300, 160, [cl('when_flag'), cl('move', 'D_mv'), cl('turn_cw'), rp]);
    mk('D_other', 760, 520, [cl('when_flag'), cl('say', 'D_say')]); });
  await p.waitForTimeout(500);
  const count = id => p.evaluate(id => document.getElementById(id).querySelectorAll('.scratch-block').length, id);
  const stacks = () => p.evaluate(() => document.querySelectorAll('#workspaceCanvas > .block-stack').length);
  const box = sel => p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
  const menuLabel = () => p.evaluate(() => document.getElementById('ctxDeleteBlock').innerText.trim());
  const rclick = async sel => { const r = await box(sel); await p.mouse.click(r.x + 6, r.y + 9, { button: 'right' }); await p.waitForTimeout(200); return r; };
  const dup = async () => { const d = await box('#ctxDuplicate'); await p.mouse.click(d.x + 20, d.y + d.h / 2); await p.waitForTimeout(150); };
  // Delete Block shows the count
  await rclick('#D_mv'); const l1 = await menuLabel(); await p.keyboard.press('Escape'); await p.mouse.click(1000, 860); await p.waitForTimeout(150);
  await rclick('#D_rep'); const l2 = await menuLabel(); await p.keyboard.press('Escape'); await p.mouse.click(1000, 860); await p.waitForTimeout(150);
  ok('"Delete Block" on one block, "Delete 3 Blocks" on a repeat holding 2', l1 === 'Delete Block' && l2 === 'Delete 3 Blocks', JSON.stringify([l1, l2]));
  // 1) duplicate the move: copy = move, turn, repeat{2} (6 blocks... 1+1+3 = 5), no hat; it follows the mouse
  const main0 = await count('D_main'), n0 = await stacks();
  const mv = await rclick('#D_mv'); await dup();
  const s1 = await p.evaluate(() => { const st = document.querySelector('#workspaceCanvas > .block-stack[data-dragging="true"]'); return st ? { kids: [...st.children].map(x => x.dataset.type).join(','), n: st.querySelectorAll('.scratch-block').length } : null; });
  ok('Duplicate copies the clicked block and the blocks under it (not the start block)', s1 && s1.kids === 'move,turn_cw,repeat' && s1.n === 5, JSON.stringify(s1));
  const c0 = await p.evaluate(() => { const r = document.querySelector('#workspaceCanvas > .block-stack[data-dragging="true"]').getBoundingClientRect(); return [r.left, r.top]; });
  await p.mouse.move(mv.x + 6 + 120, mv.y + 9 + 330, { steps: 8 }); await p.waitForTimeout(200);
  const c1 = await p.evaluate(() => { const st = document.querySelector('#workspaceCanvas > .block-stack[data-dragging="true"]'); if (!st) return null; const r = st.getBoundingClientRect(); return [r.left, r.top]; });
  ok('the copy sticks to the mouse (no button held)', c1 && Math.abs(c1[0] - c0[0] - 120) < 30 && Math.abs(c1[1] - c0[1] - 330) < 30, JSON.stringify({ c0, c1 }));
  const thr0 = await p.evaluate(() => (window.Engine?.threads || []).length);
  await p.mouse.click(mv.x + 6 + 120, mv.y + 9 + 330); await p.waitForTimeout(500);
  const s2 = await p.evaluate(() => ({ dragging: !!document.querySelector('[data-dragging="true"]'), runs: document.querySelectorAll('.gw4950-run').length, threads: (window.Engine?.threads || []).filter(t => !t.finished).length }));
  ok('a click puts it down, and that click does not run the script', !s2.dragging && s2.runs === 0 && s2.threads <= thr0 && (await stacks()) === n0 + 1, JSON.stringify(s2));
  ok('the original script is unchanged', (await count('D_main')) === main0);
  // 2) duplicate a block inside the repeat's mouth, carry it under "say" and click: it snaps there (ghost shown on the way)
  const say = await box('#D_say'); const in1 = await rclick('#D_in1'); await dup();
  const s3 = await p.evaluate(() => { const st = document.querySelector('#workspaceCanvas > .block-stack[data-dragging="true"]'); return st ? [...st.children].map(x => x.dataset.type).join(',') : null; });
  ok('inside a C block: copies from that block to the end of the mouth', s3 === 'move,turn_cw', s3);
  await p.mouse.move(say.x + 6 + 10, say.y + say.h + 9 + 6, { steps: 10 }); await p.waitForTimeout(250);
  const ghost = await p.evaluate(() => !!document.querySelector('#gwGhostLayer .gw-ghost-block'));
  await p.mouse.click(say.x + 6 + 10, say.y + say.h + 9 + 6); await p.waitForTimeout(500);
  const s4 = await p.evaluate(() => [...document.getElementById('D_other').children].map(x => x.dataset.type).join(','));
  ok('carried near a script it shows the ghost and snaps on the click', ghost && s4 === 'when_flag,say,move,turn_cw', JSON.stringify({ ghost, s4 }));
  // 3) undo removes the snapped copy
  await p.keyboard.press('Control+z'); await p.waitForTimeout(700);
  const s5 = await p.evaluate(() => [...document.getElementById('D_other')?.children || []].map(x => x.dataset.type).join(','));
  ok('Undo takes the dropped copy back out', s5 === 'when_flag,say', s5);
  // 1b) the same, but clicked right away on the spot (no move): still only puts it down, never runs the script
  const mvb = await rclick('#D_mv'); await dup(); await p.mouse.click(mvb.x + 6, mvb.y + 9); await p.waitForTimeout(500);
  const s2b = await p.evaluate(() => ({ dragging: !!document.querySelector('[data-dragging="true"]'), runs: document.querySelectorAll('.gw4950-run').length, threads: (window.Engine?.threads || []).filter(t => !t.finished).length }));
  ok('clicked on the spot: put down, not run', !s2b.dragging && s2b.runs === 0 && s2b.threads === 0, JSON.stringify(s2b));
  // 4) a duplicate carried onto another sprite's tile: that sprite gets the copy, this sprite gets nothing extra
  await p.setInputFiles('#sb3ImportFile', '/home/claude/at/team/claude/tools/gwt/probe.sb3');
  await p.waitForFunction(() => document.querySelectorAll('#spritesGrid > *').length >= 3, null, { timeout: 120000 }); await p.waitForTimeout(2500);
  const pre = await p.evaluate(() => { const own = String(Engine.activeSpriteIndex || 0); const mine = [...document.querySelectorAll('#workspaceCanvas > .block-stack')].filter(s => s.dataset.owner === own && s.offsetParent);
    const b = mine.map(s => s.querySelector(':scope > .scratch-block')).find(x => x); b.id = 'D_src'; b.scrollIntoView({ block: 'center' });
    const tiles = [...document.querySelectorAll('#spritesGrid > *')]; const ti = tiles.findIndex((t, i) => String(i) !== own && Engine.sprites[i] && !Engine.sprites[i].isClone); const tr = tiles[ti].getBoundingClientRect();
    const count = i => [...document.querySelectorAll('#workspaceCanvas > .block-stack')].filter(s => s.dataset.owner === String(i)).length;
    return { own, ti, tile: { x: tr.left + tr.width / 2, y: tr.top + tr.height / 2 }, mineN: count(own), otherN: count(ti) }; });
  await p.waitForTimeout(300); await rclick('#D_src'); await dup();
  await p.mouse.move(pre.tile.x, pre.tile.y, { steps: 12 }); await p.waitForTimeout(250); await p.mouse.click(pre.tile.x, pre.tile.y); await p.waitForTimeout(800);
  const post = await p.evaluate(pre => { const count = i => [...document.querySelectorAll('#workspaceCanvas > .block-stack')].filter(s => s.dataset.owner === String(i)).length; return { mineN: count(pre.own), otherN: count(pre.ti), dragging: !!document.querySelector('[data-dragging="true"]') }; }, pre);
  ok('a duplicate clicked onto another sprite: copied there, nothing extra here', post.otherN === pre.otherN + 1 && post.mineN === pre.mineN && !post.dragging, JSON.stringify({ pre, post }));
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
