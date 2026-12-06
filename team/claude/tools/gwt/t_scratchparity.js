// node t_scratchparity.js [html] -> small Scratch / TurboWarp details: number arrows, Shift+click flag = Turbo, right-click menus
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 950 } }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('dialog', d => d.dismiss());
  await p.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await p.goto('file://' + FILE); await p.waitForTimeout(2500); await p.setInputFiles('#sb3ImportFile', '/home/claude/at/team/claude/tools/gwt/mini.sb3');
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 120000 }); await p.waitForTimeout(2000);
  // number arrows
  const id = await p.evaluate(() => { const i = [...document.querySelectorAll('#workspaceCanvas .scratch-block input.block-input')].find(x => /^-?\d+$/.test(x.value.trim()) && x.offsetParent); if (!i) return null; i.id = 'gwT_num'; i.value = '5'; return i.id; });
  ok('a number box to test', !!id);
  await p.focus('#gwT_num'); await p.keyboard.press('ArrowUp'); let v = await p.inputValue('#gwT_num'); const v1 = v;
  await p.keyboard.press('Shift+ArrowUp'); v = await p.inputValue('#gwT_num'); const v2 = v;
  await p.keyboard.press('Alt+ArrowDown'); v = await p.inputValue('#gwT_num'); const v3 = v;
  ok('Up adds 1, Shift+Up adds 10, Alt+Down takes 0.1', v1 === '6' && v2 === '16' && v3 === '15.9', [v1, v2, v3].join(' '));
  const txt = await p.evaluate(() => { const i = document.getElementById('gwT_num'); i.value = 'hello'; i.focus(); return true; }); await p.keyboard.press('ArrowUp');
  ok('a word stays a word', (await p.inputValue('#gwT_num')) === 'hello');
  await p.evaluate(() => { document.getElementById('gwT_num').value = '5'; document.activeElement.blur(); });
  // Shift+click the flag = Turbo, does not start the project
  const t0 = await p.evaluate(() => !!Engine.isTurbo);
  await p.click('#greenFlagBtn', { modifiers: ['Shift'] }); await p.waitForTimeout(300);
  const t1 = await p.evaluate(() => ({ turbo: !!Engine.isTurbo, sign: !!document.getElementById('gwTurboSign') && !document.getElementById('gwTurboSign').hidden, threads: (Engine.threads || []).length }));
  ok('Shift+click the green flag turns Turbo Mode on and shows the sign', !t0 && t1.turbo && t1.sign, JSON.stringify(t1));
  ok('... without starting the project', t1.threads === 0, 'threads ' + t1.threads);
  await p.click('#greenFlagBtn', { modifiers: ['Shift'] }); await p.waitForTimeout(300);
  const t2 = await p.evaluate(() => ({ turbo: !!Engine.isTurbo, sign: !document.getElementById('gwTurboSign').hidden }));
  ok('Shift+click again turns it off and hides the sign', !t2.turbo && !t2.sign, JSON.stringify(t2));
  // right-click menus (code area and a block)
  const ws = await p.evaluate(() => { const r = document.getElementById('workspace').getBoundingClientRect(); for (let x = r.right - 40; x > r.left + 40; x -= 30) for (let y = r.bottom - 40; y > r.top + 40; y -= 30) { const e = document.elementFromPoint(x, y); if (e && (e.id === 'workspaceCanvas' || e.id === 'workspace')) return { x, y }; } return null; });
  await p.mouse.click(ws.x, ws.y, { button: 'right' }); await p.waitForTimeout(400);
  const m1 = await p.evaluate(() => [...document.querySelectorAll('[role=menu] [role=menuitem], [role=menu] button, .gw-ctx-menu button, .context-menu button, .gwcm button')].filter(x => x.offsetParent).map(x => x.textContent.trim().replace(/\s+/g, ' ')).slice(0, 14));
  ok('code area right-click menu: undo, redo, clean up, add comment', ['undo', 'redo', 'clean', 'comment'].every(w => m1.some(t => t.toLowerCase().includes(w))), JSON.stringify(m1));
  await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await p.waitForTimeout(200);
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
