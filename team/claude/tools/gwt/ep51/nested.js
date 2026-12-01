// Episode 5.1: reporters and booleans inside inputs and conditions, My Block define + call, at 2x for a close look
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} }); await p.goto('file://' + process.argv[2]); await p.waitForTimeout(4500);
  const r = await p.evaluate(() => {
    const A = GW_V1571, G = GW9, ws = document.getElementById('workspaceCanvas'), i = Engine.activeSpriteIndex;
    const L = v => ({ type: 'literal', value: String(v) });
    const put = (b, k, node) => { const sl = [...b.querySelectorAll('.gw-input-slot')].filter(x => x.closest('.scratch-block') === b)[k]; if (sl) G.setSlotNode(sl, node); return b; };
    const say = put(A.blk('say', ['', '2']), 0, { type: 'op_join', args: [{ type: 'x_position' }, { type: 'costume_name' }] });
    const iff = A.cblk('if', [put(A.blk('move'), 0, { type: 'op_random', args: [L(1), L(10)] })], [], { type: 'op_and', args: [{ type: 'mouse_down' }, { type: 'op_gt', args: [{ type: 'timer' }, L(5)] }] });
    const ru = A.cblk('repeat_until', [put(A.blk('turn_cw'), 0, { type: 'direction' })], [], { type: 'op_not', args: [{ type: 'key_pressed', key: 'space' }] });
    const sv = put(A.blk('set_var', ['']), 0, { type: 'op_round', args: [{ type: 'mouse_x' }] });
    const st = document.createElement('div'); st.className = 'block-stack'; st.dataset.owner = String(i); st.style.left = '60px'; st.style.top = '60px';
    [A.blk('when_flag'), say, iff, ru, sv].forEach(x => st.appendChild(x)); ws.appendChild(st);
    try { GW8.decorate(); } catch (e) {}
    return [...st.querySelectorAll('.gw-input-slot')].map(s => s.getAttribute('data-expr') ? 'expr' : 'empty').join(',');
  });
  console.log('slots', r); console.log(await p.evaluate(() => [...document.querySelectorAll('#workspaceCanvas select')].map(x => x.className + ' | parent ' + x.parentElement.className.slice(0, 60) + ' | w=' + Math.round(x.getBoundingClientRect().width) + ' fs=' + getComputedStyle(x).fieldSizing).join('\n')));
  await p.waitForTimeout(1200);
  await p.screenshot({ path: process.argv[3], clip: { x: 140, y: 130, width: 520, height: 330 } });
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
