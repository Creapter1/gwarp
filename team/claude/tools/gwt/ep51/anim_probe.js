// Episode 5.1 probe: do the code-area animations (C-block electricity, power lines, running dots) play while a project runs?
// node anim_probe.js <app.html> <project.sb3|builtin> <out-prefix>
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness');
(async () => {
  const [app, proj, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: +(process.env.DSF || 1) }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 140))); p.on('dialog', d => d.dismiss());
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} });
  await p.goto('file://' + app); await p.waitForTimeout(4000);
  if (proj === 'builtin') {
    await p.evaluate(() => { const A = GW_V1571, i = Engine.activeSpriteIndex, ws = document.getElementById('workspaceCanvas'); const st = document.createElement('div'); st.className = 'block-stack'; st.dataset.owner = String(i); st.style.left = '80px'; st.style.top = '80px';
      st.append(A.blk('when_flag'), A.cblk('forever', [A.blk('turn_cw', ['5']), A.cblk('repeat', [A.blk('change_x', ['1']), A.blk('wait', ['0.15'])], ['3']), A.cblk('if', [A.blk('wait', ['0.2'])], [], { type: 'mouse_down' }), A.blk('wait', ['0.2'])])); ws.appendChild(st); try { GW8.decorate(); } catch {} });
  } else {
    await p.setInputFiles('#sb3ImportFile', proj);
    await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 120000 }); await p.waitForTimeout(3000);
  }
  await p.click('#greenFlagBtn'); await p.waitForTimeout(1000);
  await p.evaluate(() => { window.__raf = 0; const f = () => { window.__raf++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const samples = [];
  for (let k = 0; k < 20; k++) {
    samples.push(await p.evaluate(() => { const live = [...document.querySelectorAll('#workspaceCanvas .gw8-live')]; const c = live[0];
      const cs = c ? getComputedStyle(c.querySelector(':scope > .block-c-body'), '::before') : null;
      const an = {}; for (const a of document.getAnimations()) { const n = a.animationName || a.constructor.name; an[n + ':' + a.playState] = (an[n + ':' + a.playState] || 0) + 1; }
      const dots = [...document.querySelectorAll('.gw1553-dot.on')].map(d => d.style.top);
      const PLs = window.GW_POWER_LINES && GW_POWER_LINES.stats; return { fires: PLs ? PLs.fires : -1, hatFires: PLs ? PLs.hatFires : -1, sparks: window.GW_POWER_LINES ? GW_POWER_LINES.sparks.length : -1, hot: document.querySelectorAll('.gw-pl-w.hot').length, running: document.body.classList.contains('gw8-running'), calm: document.body.classList.contains('gw-calm'), cb: document.body.classList.contains('gw32-cblocks'), live: live.length, flow: cs ? cs.animationName + ' ' + cs.backgroundPosition + ' ' + cs.display : '-', pl: document.querySelectorAll('.gw-pl-w').length, an, dots, raf: window.__raf }; }));
    if (k === 5) await p.screenshot({ path: out + '_a.png', clip: { x: 0, y: 60, width: 1000, height: 560 } });
    if (k === 6) await p.screenshot({ path: out + '_b.png', clip: { x: 0, y: 60, width: 1000, height: 560 } });
    await p.waitForTimeout(100);
  }
  const s0 = samples[0], s1 = samples[samples.length - 1];
  console.log(JSON.stringify({ fires: s1.fires - s0.fires, hatFires: s1.hatFires - s0.hatFires, sparksSeen: samples.map(s => s.sparks).join(','), hotWires: samples.map(s => s.hot).join(','), running: s0.running, calm: s0.calm, cblocksClass: s0.cb, live: samples.map(s => s.live).join(','), flow: [...new Set(samples.map(s => s.flow))].slice(0, 6), powerLines: s0.pl, anims: s1.an, dotTops: [...new Set(samples.flatMap(s => s.dots))].slice(0, 12), framesPerSec: ((s1.raf - s0.raf) / ((samples.length - 1) * 0.1 + samples.length * 0.03)).toFixed(0), errs }, null, 0));
  await b.close();
})();
