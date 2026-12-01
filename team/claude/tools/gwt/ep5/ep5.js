// Episode 5: attack the stage 2.8 speed tricks through the app. node ep5.js <app.html> <outdir>
const H = require('/tmp/ep2/h.js');
(async () => {
  H.APP = process.argv[2]; const t = await H.start(process.argv[3]); const p = t.p; const R = {};
  const peek = () => p.evaluate(() => ({ v: Object.fromEntries(Object.entries(Engine.variables).filter(([k]) => /^[A-Dnq]|_/.test(k)).map(([k, v]) => [k, String(v).slice(0, 80)])),
    big: (Engine.lists.big || []).length, holes: (Engine.lists.big || []).some(x => x === undefined), Z: (Engine.lists.Z || []).map(String) }));
  const flag = () => p.evaluate(() => document.getElementById('greenFlagBtn').click());
  const stop = () => p.evaluate(() => document.getElementById('stopBtn').click());
  const waitVar = async (k, ms) => { for (let i = 0; i < ms / 100; i++) { await p.waitForTimeout(100); if (await p.evaluate(k => Engine.variables[k] !== undefined && Engine.variables[k] !== '', k)) return true; } return false; };
  const key = async k => { await p.keyboard.press('Escape'); await p.mouse.click(1250, 320); await p.waitForTimeout(200); await p.keyboard.press(k); };
  await p.mouse.click(700, 500); await t.openProject('/tmp/ep5/ep5.sb3'); await p.waitForTimeout(1500);
  // A: run, then edit the inside of the My Block that got written in place, run again
  t.step('A1'); await flag(); await waitVar('zz_done', 15000); R.A1 = (await peek()).v.A_n; await t.shot('A-first-run');
  t.step('A2'); const typed = await p.evaluate(() => { const c = [...document.querySelectorAll('#workspaceCanvas .block-c-body [data-type="change_var"]')].filter(b => { const sl = b.querySelector('select'); return sl && sl.value === 'n'; }).map(b => b.querySelector('input.block-input'))[0]; if (!c) return null; c.id = 'ep5slot'; c.scrollIntoView({ block: 'center', inline: 'center' }); return 'ep5slot'; });
  R.A_slot = typed;
  if (typed) { await p.click('#' + typed, { clickCount: 3 }).catch(() => {}); await p.keyboard.type('5'); await p.keyboard.press('Enter'); R.A_slotNow = await p.evaluate(() => document.getElementById('ep5slot').value); }
  await p.evaluate(() => { Engine.variables.zz_done = ''; Engine.variables.A_n = ''; }); await flag(); await waitVar('zz_done', 15000); R.A2 = (await peek()).v.A_n; await t.shot('A-after-edit');
  // B: 10 billion list adds (not warp), stop after 1.5 s
  t.step('B'); await key('b'); await p.waitForTimeout(1500); await stop(); await p.waitForTimeout(500); const b = await peek(); R.B = { len: b.big, holes: b.holes }; await t.shot('B-stopped'); await p.keyboard.press('Escape'); await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(b => b.offsetParent && /close/i.test((b.getAttribute('aria-label') || '') + b.title) && b.closest('[class*=troph],[class*=Troph]')); x && x.click(); });
  t.step('B2'); await key('b'); await p.waitForTimeout(800); await stop(); await p.waitForTimeout(400); const b2 = await peek(); R.B2 = { len: b2.big, holes: b2.holes };
  // C: weird numbers in a list, then save and reopen
  t.step('C'); await key('c'); await p.waitForTimeout(1500); R.C = (await peek()).Z; await t.shot('C-weird-numbers');
  const sv='/tmp/ep5/' + require('path').basename(process.argv[3]) + '-saved.sb3'; await p.mouse.click(900, 600); try { await t.saveProject(sv); R.C_save='ctrl+s'; } catch (e) { R.C_save='ctrl+s did not save; '; const dl = p.waitForEvent('download', { timeout: 15000 }); await t.gmenu(); await p.getByText(/save to (your )?computer|download/i).first().click(); await (await dl).saveAs(sv); R.C_save+='menu saved'; } try { await p.mouse.click(700, 500); await t.openProject(sv); R.C_open='ok'; } catch (e) { R.C_open = 'ctrl+o did nothing after saving -> reloaded the page'; await p.reload(); await p.waitForTimeout(6000); await p.mouse.click(700, 500); await t.openProject(sv); } await p.waitForTimeout(1500); R.C_reopen = (await peek()).Z;
  // D: My Block calls itself 20,000 deep
  t.step('D'); await key('d'); await p.waitForTimeout(6000); R.D = (await peek()).v.D_q; await t.shot('D-recursion');
  R.Bsave = await p.evaluate(() => (Engine.lists.big || []).length); R.errors = t.log.filter(x => x.kind === 'ERROR').map(x => x.step + ': ' + x.msg).slice(0, 6);
  console.log(JSON.stringify(R)); await t.end();
})();
