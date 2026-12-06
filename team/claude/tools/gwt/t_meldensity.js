// node t_meldensity.js [html] -> notes per beat of the Song maker's own melodies (modern + playful), per genre
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const page = await b.newPage(); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + FILE); await page.waitForTimeout(3500); await page.evaluate(() => window.switchMainTabV15?.('sounds')); await page.waitForTimeout(500);
  const r = await page.evaluate(() => { const A = window.GW_SONG_ARRANGER, S = A.state, out = {};
    for (const sound of ['modern', 'classic']) { const rows = [];
      for (const g of A.genres.map(x => x.id)) { let notes = 0, beats = 0, onb = 0, lens = [];
        for (const mood of ['dark', 'happy', 'chill', 'epic']) for (const seed of [11, 22]) {
          S.sound = sound; S.tune = 'mix'; S.myMelody = null; S.libMel = ''; A.setStyle({ genre: g, mood, theme: 'gaming' }); S.parts = 8; S.seed = seed; A.generate(false);
          for (let p = 0; p < 7; p++) { const nn = A.melodyNotes ? A.melodyNotes(p) : null; if (!nn) continue; notes += nn.length; beats += 8; nn.forEach(([s, l]) => { if (s % 4 === 0) onb++; lens.push(l); }); } }
        lens.sort((a, c) => a - c); rows.push([g, +(notes / beats).toFixed(2), +(onb / Math.max(1, notes)).toFixed(2), lens[Math.floor(lens.length / 2)]]); }
      out[sound] = rows; }
    return out; });
  for (const k of Object.keys(r)) { console.log('== ' + k + '  (genre: notes per beat, share on the beat, median length in 16ths)'); console.log(r[k].map(x => x.join(' ')).join(' | ')); const avg = r[k].reduce((s, x) => s + x[1], 0) / r[k].length; console.log('average notes per beat', avg.toFixed(2)); }
  await b.close();
})();
