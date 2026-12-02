// node fxprobe.js <project.sb3> -> while the game runs: canvases made per second, getImageData calls + pixels per second, and which sprites have effects
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [sb3, pageArg] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8000'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (pageArg || '/home/claude/rel/app.html')); await p.waitForTimeout(3000);
  await p.setInputFiles('#sb3ImportFile', sb3);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting, null, { timeout: 900000, polling: 500 });
  await p.addStyleTag({ content: '*{animation-play-state:paused!important}' });
  await p.evaluate(() => document.getElementById('greenFlagBtn').click());
  for (let s = 0; s < 4; s++) {
    await p.waitForTimeout(s ? 2000 : 5000);
    const r = await p.evaluate(() => new Promise(res => {
      let cv = 0, gid = 0, gpx = 0, put = 0; const ce = document.createElement, gi = CanvasRenderingContext2D.prototype.getImageData, pi = CanvasRenderingContext2D.prototype.putImageData;
      document.createElement = function (t) { if (String(t).toLowerCase() === 'canvas') cv++; return ce.apply(this, arguments); };
      CanvasRenderingContext2D.prototype.getImageData = function (x, y, w, h) { gid++; gpx += w * h; return gi.apply(this, arguments); };
      CanvasRenderingContext2D.prototype.putImageData = function () { put++; return pi.apply(this, arguments); };
      setTimeout(() => { document.createElement = ce; CanvasRenderingContext2D.prototype.getImageData = gi; CanvasRenderingContext2D.prototype.putImageData = pi;
        const fx = []; for (const s of Engine.sprites) if (s.visible && s.effects) { const e = Object.entries(s.effects).filter(([k, v]) => v && k !== 'ghost'); if (e.length) fx.push(s.name + (s.isClone ? '(clone)' : '') + ' ' + e.map(([k, v]) => k + '=' + Math.round(v)).join(',') + ' cos' + s.activeCostume + ' ' + (s.costumes[s.activeCostume]?.canvas?.width) + 'x' + (s.costumes[s.activeCostume]?.canvas?.height)); }
        res({ canvasesPerSec: cv, getImageDataPerSec: gid, megapixelsReadPerSec: +(gpx / 1e6).toFixed(1), putPerSec: put, visibleSprites: Engine.sprites.filter(s => s.visible).length, sprites: Engine.sprites.length, withEffects: fx.length, fx: fx.slice(0, 12) }); }, 1000);
    }));
    console.log(JSON.stringify(r));
  }
  await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
