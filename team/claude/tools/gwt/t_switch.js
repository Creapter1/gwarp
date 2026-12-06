// node t_switch.js [html] -> TurboWarp-style block switching (right-click a block -> a related block) keeps values, slot
// blocks and the blocks inside; Shift+click a My Block jumps to its definition (no drag, no run)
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
    const cl = t => { const c = pal(t).cloneNode(true); c.querySelectorAll('.block-c-body').forEach(x => x.innerHTML = ''); return c; };
    const turn = cl('turn_cw'), sv = cl('set_var'), iff = cl('if'); iff.querySelector(':scope > .block-c-body').append(cl('move'), cl('show'));
    mk('S_main', 300, 140, [cl('when_flag'), turn, sv, iff, cl('hide')]); });
  await p.waitForTimeout(600);
  // values: turn 33, set var to 5, a "mouse down?" in the if's slot
  await p.evaluate(() => { const k = [...document.getElementById('S_main').children]; const turn = k[1], sv = k[2], iff = k[3];
    const ti = turn.querySelector('input.block-input'); ti.value = '33'; ti.dispatchEvent(new Event('input', { bubbles: true }));
    const vi = [...sv.querySelectorAll('input.block-input')].pop(); vi.value = '5'; vi.dispatchEvent(new Event('input', { bubbles: true }));
    const sl = iff.querySelector('.gw-input-slot'); window.GW9.setSlotNode(sl, { type: 'mouse_down' }); });
  await p.waitForTimeout(300);
  const kid = i => p.evaluate(i => { const b = [...document.getElementById('S_main').children][i]; const r = b.getBoundingClientRect(); return { type: b.dataset.type, x: r.left, y: r.top, inputs: [...b.querySelectorAll('input.block-input')].filter(x => x.closest('.scratch-block') === b).map(x => x.value), sel: [...b.querySelectorAll('select.block-select')].filter(x => x.closest('.scratch-block') === b).map(x => x.value) }; }, i);
  const openMenu = async i => { const k = await kid(i); await p.mouse.click(k.x + 5, k.y + 8, { button: 'right' }); await p.waitForTimeout(250); return p.evaluate(() => [...document.querySelectorAll('#blockContextMenu button.gw-switch')].filter(x => x.offsetParent).map(x => x.dataset.switchTo + '=' + x.innerText.trim())); };
  const pick = async t => { const r = await p.evaluate(t => { const x = document.querySelector('#blockContextMenu button.gw-switch[data-switch-to="' + t + '"]').getBoundingClientRect(); return [x.left + 20, x.top + x.height / 2]; }, t); await p.mouse.click(r[0], r[1]); await p.waitForTimeout(500); };
  // 1) turn right 33 -> turn left 33
  const m1 = await openMenu(1);
  ok('the menu offers the related block, with your value in it', m1.length === 1 && /^turn_ccw=turn ↺ 33 degrees$/.test(m1[0]), JSON.stringify(m1));
  await pick('turn_ccw'); const k1 = await kid(1);
  ok('turn ↻ 33 becomes turn ↺ 33, in the same place', k1.type === 'turn_ccw' && k1.inputs[0] === '33', JSON.stringify(k1));
  // 1b) a sprite's start block: "when this sprite clicked" is offered, "when stage clicked" is not
  const m0 = await openMenu(0); await p.keyboard.press('Escape'); await p.mouse.click(1000, 860); await p.waitForTimeout(150);
  ok('a sprite\'s "when flag clicked" offers "when this sprite clicked" (not the Stage one)', m0.length === 1 && m0[0].startsWith('when_clicked='), JSON.stringify(m0));
  // 2) set var to 5 -> change var by 5 (same variable)
  const before = await kid(2); await openMenu(2); await pick('change_var'); const k2 = await kid(2);
  ok('set [var] to 5 becomes change [var] by 5 (same variable)', k2.type === 'change_var' && k2.inputs.includes('5') && k2.sel[0] === before.sel[0], JSON.stringify({ before, k2 }));
  // 3) if -> if else: the blocks stay in the first mouth, the condition stays
  await openMenu(3); await pick('if_else');
  const k3 = await p.evaluate(() => { const b = [...document.getElementById('S_main').children][3]; return { type: b.dataset.type, body: [...b.querySelector(':scope > .block-c-body').children].map(x => x.dataset.type).join(','), cond: JSON.stringify(window.GW9.slotNode(b.querySelector('.gw-input-slot'))), after: [...document.getElementById('S_main').children].map(x => x.dataset.type).join(',') }; });
  ok('if becomes if-else: its blocks and its condition stay; the script is whole', k3.type === 'if_else' && k3.body === 'move,show' && /mouse_down/.test(k3.cond) && k3.after === 'when_flag,turn_ccw,change_var,if_else,hide', JSON.stringify(k3));
  // 4) if-else with a block in "else": "if" is not offered (it would lose that block)
  await p.evaluate(() => { const b = [...document.getElementById('S_main').children][3], e = b.querySelector(':scope > .block-c-else'); e.appendChild(document.querySelector('#paletteContainer .scratch-block[data-type="next_costume"]').cloneNode(true)); });
  await p.waitForTimeout(300); const m4 = await openMenu(3); await p.keyboard.press('Escape'); await p.mouse.click(1000, 860); await p.waitForTimeout(150);
  ok('with a block in "else", switching back to "if" is not offered', !m4.some(x => x.startsWith('if=')), JSON.stringify(m4));
  // 5) undo brings the last switch back (if-else -> if)
  await p.evaluate(() => { const b = [...document.getElementById('S_main').children][3]; b.querySelector(':scope > .block-c-else > .scratch-block')?.remove(); }); await p.waitForTimeout(700);
  await openMenu(3); await pick('if'); const k5a = (await kid(3)).type; await p.keyboard.press('Control+z'); await p.waitForTimeout(900);
  const k5 = await p.evaluate(() => [...document.querySelectorAll('#workspaceCanvas > .block-stack')].map(s => [...s.children].map(x => x.dataset.type).join(',')).find(x => x.startsWith('when_flag,turn_ccw')));
  ok('Undo takes a switch back', k5a === 'if' && k5 === 'when_flag,turn_ccw,change_var,if_else,hide', JSON.stringify({ k5a, k5 }));
  // 6) Shift+click a My Block = go to definition (a project with My Blocks)
  await p.setInputFiles('#sb3ImportFile', '/home/claude/at/team/claude/tools/gwt/spacepar.sb3');
  await p.waitForFunction(() => document.querySelectorAll('#workspaceCanvas .scratch-block[data-type="call_custom"]').length > 0, null, { timeout: 120000 }); await p.waitForTimeout(2500);
  const call = await p.evaluate(() => { const c = [...document.querySelectorAll('#workspaceCanvas .scratch-block[data-type="call_custom"]')].find(x => x.offsetParent); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return { x: r.left + 6, y: r.top + 8, n: document.querySelectorAll('#workspaceCanvas > .block-stack').length }; });
  await p.waitForTimeout(400);
  await p.evaluate(() => { window.__hit = 0; new MutationObserver(m => m.forEach(r => { if (r.target.classList?.contains('gw10-find-hit')) window.__hit++; })).observe(document.getElementById('workspaceCanvas'), { attributes: true, subtree: true, attributeFilter: ['class'] }); });
  await p.keyboard.down('Shift'); await p.mouse.click(call.x, call.y); await p.keyboard.up('Shift'); await p.waitForTimeout(900);
  const s6 = await p.evaluate(() => ({ hit: window.__hit, n: document.querySelectorAll('#workspaceCanvas > .block-stack').length, drag: !!document.querySelector('[data-dragging="true"]'), runs: document.querySelectorAll('.gw4950-run').length }));
  ok('Shift+click a My Block shows its definition (no drag, no run)', s6.hit > 0 && s6.n === call.n && !s6.drag && s6.runs === 0, JSON.stringify(s6));
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
