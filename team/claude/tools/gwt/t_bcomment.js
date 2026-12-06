// node t_bcomment.js [html] -> right-click a block > Add Comment (Scratch): the note sits beside the block, joined by a line, and
// follows it (also during a drag); dragging the note gives it a new place; Delete Comment removes it; copies do not take it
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
    const st = document.createElement('div'); st.className = 'block-stack'; st.dataset.owner = String(Engine.activeSpriteIndex || 0); st.id = 'C_main'; st.style.left = '200px'; st.style.top = '120px';
    const cl = (t, id) => { const c = pal(t).cloneNode(true); if (id) c.id = id; return c; };
    [cl('when_flag', 'C_hat'), cl('move', 'C_mv'), cl('turn_cw'), cl('say')].forEach(x => st.appendChild(x)); ws.appendChild(st); });
  await p.waitForTimeout(500);
  const R = sel => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, sel);
  const note = () => p.evaluate(() => { const st = document.querySelector('#workspaceCanvas > .gw38-stack:has(> [data-gw-for])'); if (!st) return null; const r = st.getBoundingClientRect(); return { x: r.left, y: r.top, line: document.querySelectorAll('#gwNoteLines .gwbc-line').length === 1 }; });
  const rel = async () => { const n = await note(), m = await R('#C_mv'); return n && m ? [Math.round(n.x - m.x), Math.round(n.y - m.y)] : null; };
  const menuItem = async (sel, label) => { const m = await R(sel); await p.mouse.click(m.x + 5, m.y + 8, { button: 'right' }); await p.waitForTimeout(250);
    const t = await p.evaluate(() => { const it = document.getElementById('ctxAddComment'); return it && it.offsetParent ? it.innerText.trim() : null; }); if (label === null) return t;
    const r = await R('#ctxAddComment'); await p.mouse.click(r.x + 20, r.y + r.h / 2); await p.waitForTimeout(400); return t; };
  const drag = async (sel, dx, dy, mid) => { const m = await R(sel); const x = m.x + 6, y = m.y + 8; await p.mouse.move(x, y); await p.mouse.down();
    for (let i = 1; i <= 10; i++) { await p.mouse.move(x + dx * i / 10, y + dy * i / 10); await p.waitForTimeout(25); if (i === 6 && mid) await mid(); } await p.waitForTimeout(120); await p.mouse.up(); await p.waitForTimeout(500); };
  // 1) Add Comment
  const t1 = await menuItem('#C_mv'); await p.keyboard.press('Escape');
  const n1 = await note(), sc = await R('#C_main'), mv = await R('#C_mv');
  ok('Add Comment: a note beside the block (right of the script, at the block), with a line', t1 === 'Add Comment' && n1 && n1.x > sc.r && Math.abs(n1.y - mv.y) < 4 && n1.line, JSON.stringify({ t1, n1, sc: sc && sc.r, mv: mv && mv.y }));
  // 1b) a folded note shows the start of its text (Scratch)
  await p.evaluate(() => { const ta = document.querySelector('#workspaceCanvas > .gw38-stack:has(> [data-gw-for]) textarea'); ta.value = 'Moves the player\nsecond line'; ta.dispatchEvent(new Event('input', { bubbles: true })); });
  const fold = async () => { const r = await R('#workspaceCanvas > .gw38-stack:has(> [data-gw-for]) .gw38-fold'); await p.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await p.waitForTimeout(200); return p.evaluate(() => document.querySelector('#workspaceCanvas > .gw38-stack:has(> [data-gw-for]) .gw38-bar span').textContent); };
  const f1 = await fold(), f2 = await fold();
  ok('a folded note shows its first words; open again it says Comment', f1 === 'Moves the player' && f2 === 'Comment', JSON.stringify([f1, f2]));
  const r0 = await rel();
  // 2) drag the whole script by its start block: the note moves along, also during the drag
  let midRel = null; await drag('#C_hat', 170, 110, async () => { midRel = await rel(); });
  const r2 = await rel();
  ok('the note follows the script, also while it is dragged', midRel && Math.abs(midRel[0] - r0[0]) < 6 && Math.abs(midRel[1] - r0[1]) < 6 && Math.abs(r2[0] - r0[0]) < 3 && Math.abs(r2[1] - r0[1]) < 3, JSON.stringify({ r0, midRel, r2 }));
  // 3) pull the block (and those under it) out of the script: the note goes with it
  await drag('#C_mv', 60, 200); const r3 = await rel(), out = await p.evaluate(() => document.getElementById('C_mv').closest('.block-stack').id !== 'C_main');
  ok('the block pulled out of its script takes the note', out && Math.abs(r3[0] - r0[0]) < 3 && Math.abs(r3[1] - r0[1]) < 3, JSON.stringify({ out, r3 }));
  // 4) drag the note itself: new place, kept when the block moves again
  const nb = await p.evaluate(() => { const r = document.querySelector('#workspaceCanvas > .gw38-stack:has(> [data-gw-for]) .gw38-bar span').getBoundingClientRect(); return { x: r.left + 10, y: r.top + r.height / 2 }; });
  await p.mouse.move(nb.x, nb.y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(nb.x + 50 * i / 8, nb.y + 70 * i / 8); await p.waitForTimeout(20); } await p.mouse.up(); await p.waitForTimeout(500);
  const r4 = await rel(); await drag('#C_mv', 120, -30); const r4b = await rel();
  ok('a note dragged to a new place keeps that place next to its block', Math.abs(r4[0] - r0[0] - 50) < 4 && Math.abs(r4[1] - r0[1] - 70) < 4 && Math.abs(r4b[0] - r4[0]) < 3 && Math.abs(r4b[1] - r4[1]) < 3, JSON.stringify({ r0, r4, r4b }));
  // 5) Duplicate the commented block: the copy has no note link, the note stays with the original
  const m5 = await R('#C_mv'); await p.mouse.click(m5.x + 5, m5.y + 8, { button: 'right' }); await p.waitForTimeout(200); const d = await R('#ctxDuplicate'); await p.mouse.click(d.x + 20, d.y + d.h / 2); await p.waitForTimeout(150);
  await p.mouse.move(m5.x + 300, m5.y + 260, { steps: 6 }); await p.mouse.click(m5.x + 300, m5.y + 260); await p.waitForTimeout(500);
  const c5 = await p.evaluate(() => ({ cids: document.querySelectorAll('#workspaceCanvas [data-gw-cid]').length })); const r5 = await rel();
  ok('Duplicate: the copy does not take the note', c5.cids === 1 && Math.abs(r5[0] - r4b[0]) < 3 && Math.abs(r5[1] - r4b[1]) < 3, JSON.stringify({ c5, r5 }));
  // 6) Delete Comment
  const t6 = await menuItem('#C_mv'); const n6 = await p.evaluate(() => document.querySelectorAll('#workspaceCanvas > .gw38-stack').length);
  ok('the menu then says Delete Comment, and it removes the note', t6 === 'Delete Comment' && n6 === 0, JSON.stringify({ t6, n6 }));
  // 7) switching a commented block keeps its note; deleting it (menu / Delete key) deletes the note too (Scratch); Undo brings both back
  await menuItem('#C_mv'); await p.keyboard.press('Escape'); await p.mouse.click(1000, 880); await p.waitForTimeout(300);
  const t7 = await p.evaluate(() => { const m = document.getElementById('C_mv'); const t = m.nextElementSibling; t.id = 'C_turn'; return t.dataset.type; });
  await menuItem('#C_turn'); await p.keyboard.press('Escape'); await p.mouse.click(1000, 880); await p.waitForTimeout(300);
  const tb = await R('#C_turn'); await p.mouse.click(tb.x + 5, tb.y + 8, { button: 'right' }); await p.waitForTimeout(250);
  const sw = await p.evaluate(() => { const x = document.querySelector('#blockContextMenu button.gw-switch'); if (!x) return null; const r = x.getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2, x.dataset.switchTo]; });
  if (sw) { await p.mouse.click(sw[0], sw[1]); await p.waitForTimeout(700); }
  const s7 = await p.evaluate(() => ({ notes: document.querySelectorAll('#workspaceCanvas > .gw38-stack').length, lines: document.querySelectorAll('#gwNoteLines .gwbc-line').length, cids: document.querySelectorAll('#workspaceCanvas [data-gw-cid]').length }));
  ok('switching a block (turn ↻ -> ↺) keeps its note joined', t7 === 'turn_cw' && sw && s7.notes === 2 && s7.lines === 2 && s7.cids === 2, JSON.stringify({ t7, sw, s7 }));
  const cid7 = await p.evaluate(() => { const m = [...document.querySelectorAll('[id="C_mv"]')].find(x => x.dataset.gwCid); m.id = 'C_mvc'; return m.dataset.gwCid; }); // (the copy from step 5 has the same id)
  const mvb = await R('#C_mvc'); await p.mouse.click(mvb.x + 5, mvb.y + 8); await p.waitForTimeout(200); await p.keyboard.press('Delete'); await p.waitForTimeout(700);
  const s7b = await p.evaluate(c => ({ mv: !!document.querySelector('[data-gw-cid="' + c + '"]'), notes: document.querySelectorAll('#workspaceCanvas > .gw38-stack').length }), cid7);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(1000);
  const s7c = await p.evaluate(c => ({ mv: !!document.querySelector('[data-gw-cid="' + c + '"]'), notes: document.querySelectorAll('#workspaceCanvas > .gw38-stack').length, linked: document.querySelectorAll('#workspaceCanvas > .gw38-stack > [data-gw-for]').length }), cid7);
  ok('Delete key on a commented block deletes its note too; Undo brings both back', !s7b.mv && s7b.notes === 1 && s7c.mv && s7c.notes === 2 && s7c.linked === 2, JSON.stringify({ s7b, s7c }));
  // 8) a Scratch project with a note on a block: it comes in joined to that block, follows it, and is saved back as a block comment
  await p.setInputFiles('#sb3ImportFile', '/home/claude/at/team/claude/tools/gwt/bcm.sb3');
  await p.waitForFunction(() => document.querySelectorAll('#workspaceCanvas > .gw38-stack').length >= 2, null, { timeout: 120000 }); await p.waitForTimeout(1500);
  const i8 = await p.evaluate(() => { const st = document.querySelector('#workspaceCanvas > .gw38-stack:has(> [data-gw-for])'); const b = st && document.querySelector('#workspaceCanvas [data-gw-cid="' + st.firstElementChild.dataset.gwFor + '"]');
    if (b) b.id = 'C_imp'; const hat = b && b.closest('.block-stack').querySelector(':scope > .scratch-block'); if (hat) hat.id = 'C_imphat'; return { linked: !!st, type: b && b.dataset.type, notes: document.querySelectorAll('#workspaceCanvas > .gw38-stack').length }; });
  const nb8 = await p.evaluate(() => { const st = document.querySelector('#workspaceCanvas > .gw38-stack:has(> [data-gw-for])'), b = document.getElementById('C_imp'); const r = st.getBoundingClientRect(), q = b.getBoundingClientRect(); return [Math.round(r.left - q.left), Math.round(r.top - q.top)]; });
  await drag('#C_imphat', 90, 60);
  const na8 = await p.evaluate(() => { const st = document.querySelector('#workspaceCanvas > .gw38-stack:has(> [data-gw-for])'), b = document.getElementById('C_imp'); const r = st.getBoundingClientRect(), q = b.getBoundingClientRect(); return [Math.round(r.left - q.left), Math.round(r.top - q.top)]; });
  ok('a note on a block in a Scratch project comes in joined to it and follows it', i8.linked && i8.type === 'move' && i8.notes === 2 && Math.abs(na8[0] - nb8[0]) < 3 && Math.abs(na8[1] - nb8[1]) < 3, JSON.stringify({ i8, nb8, na8 }));
  const ex = await p.evaluate(async () => { const r = await GW_FILES.buildSb3(); const z = await JSZip.loadAsync(await r.blob.arrayBuffer()); const pj = JSON.parse(await z.file('project.json').async('string'));
    const t = pj.targets.find(x => !x.isStage && Object.keys(x.comments || {}).length); if (!t) return null; const ks = Object.keys(t.comments), cs = Object.values(t.comments); const on = ks.find(k => t.comments[k].blockId); return { n: cs.length, op: on ? t.blocks[t.comments[on].blockId]?.opcode : null, named: on ? t.blocks[t.comments[on].blockId]?.comment === on : false, free: cs.filter(c => !c.blockId).length }; });
  ok('saved as .sb3: the note is a Scratch block comment on that move block (the free note stays free)', ex && ex.n === 2 && ex.op === 'motion_movesteps' && ex.named && ex.free === 1, JSON.stringify(ex));
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
