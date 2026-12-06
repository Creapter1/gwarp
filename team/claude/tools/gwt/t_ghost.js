// node t_ghost.js [html] -> drag preview like Scratch: gray ghost + gap; an empty C block wraps with its MOUTH (below / wrap / wrap all),
// sits above a script with its bottom (no wrap), and a shown spot holds until another is clearly closer (no flicker)
// env: SHOTS=<dir> screenshots, OFFX/OFFY = hand offset in px
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html', SHOTS = process.env.SHOTS, OX = +process.env.OFFX || 0, OY = +process.env.OFFY || 0;
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 950 } }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('dialog', d => d.dismiss());
  await p.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await p.addInitScript(() => { try { localStorage.setItem('gw-grab-tip', '9'); } catch (e) {} });
  await p.goto('file://' + FILE); await p.waitForTimeout(2500); await p.setInputFiles('#sb3ImportFile', '/home/claude/at/team/claude/tools/gwt/mini.sb3');
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 120000 }); await p.waitForTimeout(2000);
  // when flag / forever { move }, two free scripts (move, move) and three lone empty "if" blocks to drag
  await p.evaluate(() => { const ws = document.getElementById('workspaceCanvas'), pal = t => document.querySelector('#paletteContainer .scratch-block[data-type="' + t + '"]');
    ws.querySelectorAll(':scope > .block-stack').forEach(s => { s.style.left = '1500px'; });
    const mk = (id, x, y, els) => { const st = document.createElement('div'); st.className = 'block-stack'; st.dataset.owner = String(Engine.activeSpriteIndex || 0); st.id = id; st.style.left = x + 'px'; st.style.top = y + 'px'; els.forEach(e => st.appendChild(e)); ws.appendChild(st); return st; };
    const cl = t => { const c = pal(t).cloneNode(true); c.querySelectorAll('.block-c-body').forEach(x => x.innerHTML = ''); return c; };
    const hat = cl('when_flag'), fe = cl('forever'), mv = cl('move'); fe.querySelector(':scope > .block-c-body').appendChild(mv); mv.id = 'gwT_move'; fe.id = 'gwT_forever';
    mk('gwT_main', 420, 160, [hat, fe]); mk('gwT_if', 300, 520, [cl('if')]);
    const f1 = cl('move'), f2 = cl('move'); f1.id = 'gwT_f1'; mk('gwT_free', 900, 260, [f1, f2]); mk('gwT_if2', 820, 560, [cl('if')]);
    const g1 = cl('move'), g2 = cl('move'); g1.id = 'gwT_g1'; mk('gwT_free2', 560, 430, [g1, g2]); mk('gwT_if3', 700, 720, [cl('if')]); });
  await p.waitForTimeout(500);
  const blk = id => p.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return { l: r.left, t: r.top, b: r.bottom, w: r.width, h: r.height }; }, id);
  const grab = id => p.evaluate(id => { const c = document.querySelector('#' + id + ' > .scratch-block'), r = c.getBoundingClientRect(), body = c.querySelector(':scope > .block-c-body'), br = body.getBoundingClientRect();
    for (let dx = 4; dx < 40; dx += 3) { const el = document.elementFromPoint(r.left + dx, r.top + 10); if (el && el.closest('.scratch-block') === c && !el.closest('input,select')) return { x: r.left + dx, y: r.top + 10, dx, mdx: br.left - r.left + (parseFloat(getComputedStyle(body).paddingLeft) || 0), mdy: br.top - r.top, h: r.height }; } return null; }, id);
  const state = () => p.evaluate(() => { const g = document.querySelector('#gwGhostLayer .gw-ghost-block'), mv = document.getElementById('gwT_move'), r = g && g.getBoundingClientRect();
    return { ghost: !!g, gtype: g ? g.dataset.type : null, mvTop: mv.getBoundingClientRect().top, mvMl: mv.style.marginLeft || '', inCanvas: !!document.querySelector('#workspaceCanvas [data-gw-ghost]'), g: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.height)] : null }; });
  let G = null; // the block being dragged
  const holdAt = async (tx, ty, shot) => { await p.mouse.move(tx + G.dx + OX, ty + 10 + OY, { steps: 6 }); await p.waitForTimeout(250); const s = await state(); if (SHOTS && shot) await p.screenshot({ path: SHOTS + '/' + shot + '.png', clip: { x: 260, y: 100, width: 760, height: 560 } }); return s; };
  const pick = async id => { G = await grab(id); await p.mouse.move(G.x, G.y); await p.mouse.down(); await p.mouse.move(G.x + 30, G.y - 20, { steps: 4 }); };
  const kind = s => !s.ghost ? 'none' : parseFloat(s.mvMl) > 4 ? 'wrap' : 'below';
  const mv0 = await blk('gwT_move'), fe0 = await blk('gwT_forever');
  // ---- drag 1: the if near forever { move }
  await pick('gwT_if');
  let s = await holdAt(mv0.l, mv0.b, 'ghost_below');                       // its top under the move
  ok('top under the move: a gray ghost shows there, the move stays', kind(s) === 'below' && s.gtype === 'if' && Math.abs(s.mvTop - mv0.t) < 2, JSON.stringify(s));
  ok('the ghost is never inside the code area (its watchers never see it)', !s.inCanvas);
  s = await holdAt(mv0.l - G.mdx, mv0.t - G.mdy, 'ghost_wrap');            // its mouth around the move
  ok('mouth on the move: the move slides inside the ghost (wrap)', kind(s) === 'wrap' && s.mvTop > mv0.t + 4, JSON.stringify(s));
  s = await holdAt(fe0.l - G.mdx, fe0.t - G.mdy, 'ghost_wrapall'); const feNow = await blk('gwT_forever'); // its mouth around the forever
  ok('mouth on the forever: the whole forever slides inside the ghost', s.ghost && feNow.t > fe0.t + 4, JSON.stringify({ s, fe: [fe0.t, feNow.t] }));
  s = await holdAt(fe0.l + 520, fe0.t + 330, 'ghost_none'); const mvBack = await blk('gwT_move'), feBack = await blk('gwT_forever');
  ok('away from scripts: no ghost and every block back in place', !s.ghost && Math.abs(mvBack.t - mv0.t) < 1 && Math.abs(feBack.t - fe0.t) < 1, JSON.stringify({ s, mv: [mv0.t, mvBack.t] }));
  // no flicker: between "wrap the move" and "under the move" the shown spot holds until the other is clearly closer
  const xm = mv0.l - G.mdx / 2, ym = (mv0.t - G.mdy + mv0.b) / 2, seq = [];
  for (const dy of [-10, 4, 22, -4]) seq.push(kind(await holdAt(xm, ym + dy)));
  ok('a shown spot holds (no flicker), like Scratch', seq.join(',') === 'wrap,wrap,below,below', seq.join(','));
  await holdAt(mv0.l - G.mdx, mv0.t - G.mdy); await p.mouse.up(); await p.waitForTimeout(700);
  const d1 = await p.evaluate(() => { const fe = document.getElementById('gwT_forever'), body = fe.querySelector(':scope > .block-c-body'), first = body.querySelector(':scope > .scratch-block'); const inner = first && first.querySelector(':scope > .block-c-body > .scratch-block');
    return { first: first && first.dataset.type, inner: inner && inner.id, ghosts: document.querySelectorAll('#gwGhostLayer .gw-ghost-block').length, margins: [...document.querySelectorAll('#gwT_main .scratch-block')].filter(b => b.style.marginTop || b.style.marginLeft || b.style.marginBottom).length }; });
  ok('drop: the if wraps the move inside the forever; ghost gone; no gap left behind', d1.first === 'if' && d1.inner === 'gwT_move' && d1.ghosts === 0 && d1.margins === 0, JSON.stringify(d1));
  // ---- drag 2: mouth on the top of a free script = wrap it all; the script does not move
  const f0 = await blk("gwT_f1");
  await pick('gwT_if2'); s = await holdAt(f0.l - G.mdx, f0.t - G.mdy, 'ghost_wrapfree'); const fNow = await blk('gwT_f1');
  ok('mouth on a free script: ghost opens around it, the script stays put', s.ghost && Math.abs(fNow.t - f0.t) < 1 && Math.abs(fNow.l - f0.l) < 1, JSON.stringify({ g: s.g, f: [f0.t, fNow.t] }));
  await p.mouse.up(); await p.waitForTimeout(700);
  const d2 = await p.evaluate(() => { const f1 = document.getElementById('gwT_f1'), r = f1.getBoundingClientRect(), c = f1.parentElement.closest('.scratch-block'); return { inIf: !!c && c.dataset.type === 'if', n: c ? c.querySelectorAll(':scope > .block-c-body > .scratch-block').length : 0, l: r.left, t: r.top }; });
  ok('drop: the if wraps the whole free script, which stays where it was', d2.inIf && d2.n === 2 && Math.abs(d2.t - f0.t) < 3 && Math.abs(d2.l - f0.l) < 3, JSON.stringify({ d2, f0: [f0.l, f0.t] }));
  // ---- drag 3: the if's BOTTOM on the top of a free script = it sits above it, nothing wrapped
  const g0 = await blk('gwT_g1');
  await pick('gwT_if3'); s = await holdAt(g0.l, g0.t - G.h, 'ghost_above'); const gNow = await blk('gwT_g1');
  ok('bottom on a free script: ghost above it, nothing slides inside', s.ghost && !(await p.evaluate(() => document.getElementById('gwT_g1').style.marginLeft)) && Math.abs(gNow.t - g0.t) < 1, JSON.stringify({ g: s.g, gt: [g0.t, gNow.t] }));
  await p.mouse.up(); await p.waitForTimeout(700);
  const d3 = await p.evaluate(() => { const g1 = document.getElementById('gwT_g1'), st = g1.parentElement, k = [...st.children].filter(x => x.classList.contains('scratch-block')); return { stack: st.classList.contains('block-stack'), order: k.map(x => x.dataset.type).join(','), ifEmpty: k[0] && k[0].dataset.type === 'if' && !k[0].querySelector('.block-c-body .scratch-block') }; });
  ok('drop: the if goes on top and the script continues under it (not inside)', d3.stack && d3.order === 'if,move,move' && d3.ifEmpty, JSON.stringify(d3));
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
