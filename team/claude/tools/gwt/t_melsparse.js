// node t_melsparse.js [html] -> modern Song maker tunes are sparse and ring longer; Playful tunes unchanged
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + FILE); await page.waitForTimeout(3500); await page.evaluate(() => window.switchMainTabV15?.('sounds')); await page.waitForTimeout(500);
  const m = await page.evaluate(() => { const A = window.GW_SONG_ARRANGER, S = A.state, res = {};
    for (const sound of ['modern', 'classic']) { let notes = 0, beats = 0, lens = [], onb = 0, over = 0;
      for (const g of ['trap', 'drill', 'electro', 'house', 'dnb', 'lofi', 'rock', 'orchestra']) for (const seed of [3, 4, 5]) {
        S.sound = sound; S.tune = 'mix'; S.myMelody = null; S.libMel = ''; A.setStyle({ genre: g, mood: 'dark', theme: 'gaming' }); S.parts = 8; S.seed = seed; A.generate(false);
        for (let p = 0; p < 7; p++) { const nn = A.melodyNotes(p); notes += nn.length; beats += 8; nn.forEach(([s, l], i) => { lens.push(l); if (s % 4 === 0) onb++; if (i + 1 < nn.length && s + l > nn[i + 1][0] + 0.01) over++; if (s + l > 32.01) over++; }); } }
      lens.sort((a, c) => a - c); res[sound] = { npb: +(notes / beats).toFixed(2), med: lens[Math.floor(lens.length / 2)], on: +(onb / notes).toFixed(2), over }; }
    return res; });
  ok('modern tunes: under 0.85 notes a beat (was about 1.0)', m.modern.npb < 0.85, JSON.stringify(m.modern));
  ok('modern tunes: notes ring about a beat or longer (median >= 3.5 sixteenths)', m.modern.med >= 3.5, m.modern.med);
  ok('modern: notes never overlap or run past the part (Playful keeps its old timing)', m.modern.over === 0, m.modern.over + ' (playful ' + m.classic.over + ')');
  ok('Playful tunes keep their bounce (busier than modern)', m.classic.npb > m.modern.npb + 0.2, JSON.stringify(m.classic));
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
