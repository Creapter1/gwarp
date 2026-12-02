// node fxsame.js <project.sb3> [app] -> the new effect pipeline (canvas pool) draws exactly the same pixels as the old one (GW_FX_POOL=false)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [sb3, app] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (app || '/home/claude/rel/app.html')); await p.waitForTimeout(3000);
  await p.setInputFiles('#sb3ImportFile', sb3);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready), null, { timeout: 900000, polling: 500 });
  const cases = ['color:25', 'brightness:40', 'brightness:-60', 'color:150;brightness:20', 'whirl:90', 'fisheye:50', 'pixelate:30', 'mosaic:25', 'color:60;whirl:45;pixelate:12', 'brightness:30;mosaic:40;fisheye:-30'];
  const r = await p.evaluate(async cases => {
    const cv = document.getElementById('stageCanvas'), x = cv.getContext('2d');
    const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const vis = Engine.sprites.filter(s => !s.isStage && s.costumes && s.costumes.length).slice(0, 4);
    Engine.sprites.forEach(s => { s.__v = s.visible; s.visible = false; });
    const out = []; let bad = 0, n = 0;
    for (const s of vis) for (let ci = 0; ci < Math.min(3, s.costumes.length); ci++) for (const k of cases) {
      s.visible = true; s.activeCostume = ci; s.x = 0; s.y = 0; s.size = 100; s.direction = 90; s.ghost = 0; s.effects = {}; k.split(';').forEach(q => { const [a, v] = q.split(':'); s.effects[a] = +v; });
      const shot = async pool => { window.GW_FX_POOL = pool; document.getElementById('stopBtn')?.click(); await frame(); await frame(); return x.getImageData(0, 0, cv.width, cv.height).data; };
      const A = await shot(false), B = await shot(true), C = await shot(true); n++;
      let d = 0; for (let i = 0; i < A.length; i++) if (A[i] !== B[i] || B[i] !== C[i]) d++;
      let ink = 0; for (let i = 3; i < A.length; i += 4) if (A[i]) ink++;
      out.ink = (out.ink || 0) + (ink ? 1 : 0);
      if (d) { bad++; out.push(s.name + ' c' + ci + ' ' + k + ' diff=' + d); }
      s.visible = false; s.effects = {};
    }
    Engine.sprites.forEach(s => { s.visible = s.__v; }); window.GW_FX_POOL = true;
    return { tested: n, bad, drewSomething: out.ink || 0, out: out.slice(0, 10) };
  }, cases);
  console.log(JSON.stringify(r)); console.log(r.bad ? 'FX SAME: FAIL' : 'FX SAME: PASS'); await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
