// node t_songprobe.js [file.html] -> renders Song maker songs for several genres/moods to /home/claude/vr3/song/*.wav
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const FILE = process.argv[2] || '/home/claude/rel/app.html', TAG = process.argv[3] || 'before';
const LIST = (process.argv[4] || 'trap:dark,phonk:dark,electro:hype,orchestra:epic,lofi:chill,drill:dark,dnb:hype,house:happy').split(',');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + FILE); await page.waitForTimeout(3500);
  await page.evaluate(() => window.switchMainTabV15?.('sounds')); await page.waitForTimeout(800);
  for (const item of LIST) {
    const [genre, mood] = item.split(':');
    const url = await page.evaluate(async ([genre, mood, SOUND, SPACE, PARTS]) => {
      const A = window.GW_SONG_ARRANGER, S = A.state; S.sound = SOUND; S.space = SPACE; A.setStyle({ genre, mood }); S.parts = PARTS; S.seed = 12345; S.bpm = (A.genres || []).find?.(g => g.id === genre)?.bpm || S.bpm; A.generate(false);
      const buf = await A.renderOffline(44100, 2); return { url: window.GW_V1570_STUDIO.wavUrl(buf), sec: buf.duration, bpm: S.bpm, inst: JSON.stringify(S.inst), sound: S.sound };
    }, [genre, mood, process.env.SOUND || 'modern', process.env.SPACE || 'stereo', +(process.env.PARTS || 4)]);
    fs.writeFileSync(`/home/claude/vr3/song/${TAG}_${genre}_${mood}.wav`, Buffer.from(url.url.split(',')[1], 'base64'));
    console.log(TAG, genre, mood, url.sec.toFixed(1) + 's', url.bpm + 'bpm', 'sound=' + url.sound, url.inst.slice(0, 160));
  }
  console.log('errors:', errs.join(' || ') || 'none');
  await b.close();
})();
