// node fxbright.js <project.sb3> [app] -> brightness drawn by the browser filter (GW_FX_GPU) vs the pixel-by-pixel path: max colour
// difference on fully solid pixels (edges are mixed after the effect in Scratch's shader too, so they may differ), max channel
// difference and share of differing pixels (they may differ by rounding only: 1-2 levels). Costumes over 600x600 are skipped: the pixel path
// draws those from a smaller copy (that blur is what the filter fixes), so they are meant to differ.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [sb3, app] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (app || '/home/claude/rel/app.html')); await p.waitForTimeout(3000);
  await p.setInputFiles('#sb3ImportFile', sb3);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready), null, { timeout: 900000, polling: 500 });
  const r = await p.evaluate(async () => {
    const cv = document.getElementById('stageCanvas'), x = cv.getContext('2d');
    const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const vis = Engine.sprites.filter(s => !s.isStage && !s.stageProxy && s.costumes && s.costumes.length).slice(0, 4);
    Engine.sprites.forEach(s => { s.__v = s.visible; s.visible = false; });
    let worst = 0, n = 0, px = 0, diffPx = 0, gpuUsed = 0, bigN = 0, edgeA = 0; const out = [];
    for (const s of vis) for (let ci = 0; ci < Math.min(3, s.costumes.length); ci++) for (const v of [-100, -60, -20, -15, -1, 1, 7, 20, 33, 60, 100]) {
      s.visible = true; s.activeCostume = ci; s.x = 0; s.y = 0; s.size = 100; s.direction = 90; s.ghost = 0; s.effects = { brightness: v };
      const shot = async gpu => { window.GW_FX_GPU = gpu; document.getElementById('stopBtn')?.click(); await frame(); await frame(); return x.getImageData(0, 0, cv.width, cv.height).data; };
      const A = await shot(false), B = await shot('all'); n++;
      let w = 0, d = 0; for (let i = 0; i < A.length; i += 4) { if (A[i + 3] !== 255 || B[i + 3] !== 255) { const ea = Math.abs(A[i + 3] - B[i + 3]); if (ea > edgeA) edgeA = ea; continue; } for (let k = 0; k < 3; k++) { const e = Math.abs(A[i + k] - B[i + k]); if (e > w) w = e; } } for (let i = 0; i < A.length; i += 4) if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2] || A[i + 3] !== B[i + 3]) d++;
      const big = s.costumes[ci].canvas.width * s.costumes[ci].canvas.height > 360000; if (big) { bigN = (bigN || 0) + 1; } else { px += A.length / 4; diffPx += d; if (w > worst) worst = w; if (w > 2) out.push(s.name + ' c' + ci + ' b' + v + ' max ' + w); }
      s.visible = false; s.effects = {};
    }
    gpuUsed = document.querySelectorAll('filter[id^="gwBr"]').length;
    Engine.sprites.forEach(s => { s.visible = s.__v; }); window.GW_FX_GPU = true;
    return { tested: n, bigCostumesSkipped: bigN, edgeAlphaMaxDiff: edgeA, worstChannelDiff: worst, differingPixelShare: +(diffPx / px * 100).toFixed(3), filtersMade: gpuUsed, over2: out.slice(0, 8) };
  });
  console.log(JSON.stringify(r)); console.log(r.filtersMade > 0 ? 'FX BRIGHT: filter path used (differences are expected: Scratch applies brightness after sampling, like the filter; check against Scratch with mkbright.py + ref/pic.js)' : 'FX BRIGHT: filter path NOT used'); await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
