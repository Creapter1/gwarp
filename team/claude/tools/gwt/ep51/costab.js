// open a project, go to Costumes: does the paint canvas show the sprite's costume (not the start-up G-Spark)?
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness');
(async () => {
  const [app, sb3, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} }); await p.goto('file://' + app); await p.waitForTimeout(4000);
  await p.setInputFiles('#sb3ImportFile', sb3); await p.waitForFunction(() => window.GW && GW.__sb3Project === true && document.querySelectorAll('#workspaceCanvas .scratch-block').length > 0, null, { timeout: 120000 }); await p.waitForTimeout(2000);
  await p.evaluate(() => { const t = [...document.querySelectorAll('button,[role=tab]')].find(x => x.offsetParent && (x.innerText || '').trim().startsWith('Costumes')); t && t.click(); });
  for (const w of [800, 2500]) { await p.waitForTimeout(w); console.log(w + ' ms:', await p.evaluate(() => { const s = Engine.sprites[Engine.activeSpriteIndex]; const c = s && s.costumes && s.costumes[s.currentCostumeIndex || 0]; const cv = document.querySelector('#gwCostumeCanvasWrapV15 svg, #gwCostumeCanvasWrapV15 canvas, #costumeCanvas'); return JSON.stringify({ sprite: s && s.name, costume: c && c.name, canvasEl: cv ? cv.tagName + '#' + (cv.id || '') : null, svgText: cv && cv.tagName === 'svg' ? cv.outerHTML.length : null, hasG: !!document.querySelector('#gwCostumeCanvasWrapV15 svg [d*="G"], #gwCostumeCanvasWrapV15 text') }); })); }
  const r = await p.evaluate(() => { const e = document.querySelector('#gwVectorCanvasV15') || document.querySelector('#gwCostumeCanvasWrapV15'); const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, width: Math.min(q.width, 600), height: Math.min(q.height, 400) }; });
  await p.screenshot({ path: out, clip: r }); console.log('canvas box', JSON.stringify(r));
  await b.close();
})();
