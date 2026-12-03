// node touchsame.js <project.sb3> [app.html] [tests=6000] -> the new touching loop (GW_TOUCH_LOOP) gives the same answer as the old one
// Puts pairs of the project's sprites at random places, turns, sizes, costumes and rotation styles close to each other and asks
// GW.spritesTouch both ways. PASS = every answer the same.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [sb3, page = '/home/claude/rel/app.html', n = '6000'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8000'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + page); await p.waitForTimeout(3000);
  await p.setInputFiles('#sb3ImportFile', sb3);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting && (!window.GW_LAZY_COSTUMES || GW_LAZY_COSTUMES.ready) && !document.getElementById('gw8ImportBusy'), null, { timeout: 900000, polling: 250 });
  const r = await p.evaluate(N => {
    let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const S = Engine.sprites.filter(s => !s.stageProxy && s.costumes && s.costumes.length);
    const keep = S.map(s => [s, s.x, s.y, s.direction, s.size, s.activeCostume, s.rotationStyle]);
    const styles = ['all around', 'left-right', "don't rotate"]; let same = 0, diff = 0, hits = 0; const bad = [];
    for (let k = 0; k < N; k++) {
      const a = S[Math.floor(rnd() * S.length)], c = S[Math.floor(rnd() * S.length)]; if (!a || !c || a === c) continue;
      for (const s of [a, c]) { s.activeCostume = Math.floor(rnd() * s.costumes.length); s.direction = Math.round(rnd() * 360 - 179); s.size = 20 + Math.round(rnd() * 180); s.rotationStyle = styles[Math.floor(rnd() * 3)]; }
      a.x = Math.round(rnd() * 400 - 200); a.y = Math.round(rnd() * 300 - 150); const o = k & 1 ? 60 : 20; c.x = a.x + Math.round(rnd() * 2 * o - o); c.y = a.y + Math.round(rnd() * 2 * o - o);
      window.GW_TOUCH_LOOP = false; const r0 = GW.spritesTouch(a, c);
      window.GW_TOUCH_LOOP = true; const r1 = GW.spritesTouch(a, c);
      if (r0 === r1) same++; else { diff++; if (bad.length < 5) bad.push({ a: a.name, c: c.name, r0, r1 }); } if (r0) hits++;
    }
    for (const [s, x, y, d, z, ac, st] of keep) { s.x = x; s.y = y; s.direction = d; s.size = z; s.activeCostume = ac; s.rotationStyle = st; }
    return { sprites: S.length, same, diff, hits, bad };
  }, +n);
  console.log(JSON.stringify(r)); console.log(r.diff === 0 && r.same > 0 ? 'PASS' : 'FAIL');
  await b.close();
})();
