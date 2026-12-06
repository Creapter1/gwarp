// node t_songstem.js html genre:mood sound -> renders the song with each stem muted in turn (to find what makes it choppy)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const [FILE, GM, SOUND] = [process.argv[2], process.argv[3] || 'house:happy', process.argv[4] || 'modern'];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const page = await b.newPage(); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + FILE); await page.waitForTimeout(3500); await page.evaluate(() => window.switchMainTabV15?.('sounds')); await page.waitForTimeout(600);
  for (const mute of ['none', 'drums', 'backing', 'melody', 'bass']) {
    const r = await page.evaluate(async ([gm, sound, mute]) => { const [genre, mood] = gm.split(':'), A = window.GW_SONG_ARRANGER, S = A.state; S.sound = sound; A.setStyle({ genre, mood }); S.parts = 4; S.seed = 12345; S.bpm = A.genres.find(g => g.id === genre)?.bpm || S.bpm; A.generate(false);
      if (mute !== 'none') S.grid[mute] = S.grid[mute].map(() => 0); const buf = await A.renderOffline(44100, 2); return window.GW_V1570_STUDIO.wavUrl(buf); }, [GM, SOUND, mute]);
    fs.writeFileSync(`/home/claude/vr3/song/stem_${mute}.wav`, Buffer.from(r.split(',')[1], 'base64'));
  }
  await b.close();
})();
