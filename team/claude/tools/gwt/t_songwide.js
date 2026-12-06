// node t_songwide.js [html] -> Song maker modern mix is stereo (width), classic stays mono, clean audio, live preview works
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + FILE); await page.waitForTimeout(3500);
  await page.evaluate(() => window.switchMainTabV15?.('sounds')); await page.waitForTimeout(800);
  const stat = sound => page.evaluate(async sound => {
    const A = window.GW_SONG_ARRANGER, S = A.state; S.sound = sound; A.setStyle({ genre: 'trap', mood: 'dark' }); S.parts = 2; S.seed = 777; A.generate(false);
    const buf = await A.renderOffline(44100, 2), L = buf.getChannelData(0), R = buf.getChannelData(1); let m2 = 0, s2 = 0, pk = 0, nan = 0;
    for (let i = 0; i < L.length; i++) { const m = (L[i] + R[i]) / 2, s = (L[i] - R[i]) / 2; m2 += m * m; s2 += s * s; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); if (!Number.isFinite(L[i] + R[i])) nan++; }
    return { width: +Math.sqrt(s2 / m2).toFixed(3), peak: +pk.toFixed(3), rms: +(10 * Math.log10(m2 / L.length)).toFixed(1), nan };
  }, sound);
  const mo = await stat('modern'), cl = await stat('classic');
  ok('modern sound is stereo (width > 0.15)', mo.width > 0.15, JSON.stringify(mo));
  ok('playful (classic) sound stays as before (mono, width < 0.06)', cl.width < 0.06, JSON.stringify(cl));
  ok('clean audio: no broken samples, no clipping, not silent', !mo.nan && !cl.nan && mo.peak <= 1 && mo.peak > 0.1 && cl.peak > 0.1, JSON.stringify([mo.peak, cl.peak]));
  // live playback builds the same buses on the real AudioContext
  const live = await page.evaluate(async () => { const A = window.GW_SONG_ARRANGER, S = A.state; S.sound = 'modern'; const p = document.getElementById('gwArrPlay'); if (!p) return 'no play button';
    p.click(); await new Promise(r => setTimeout(r, 1500)); const on = p.getAttribute('aria-pressed'); document.getElementById('stopBtn')?.click(); await new Promise(r => setTimeout(r, 300)); return on + '/' + p.getAttribute('aria-pressed'); });
  ok('live play starts and stops without errors', live === 'true/false' && !errs.length, live + ' ' + errs.join(' | '));
  console.log(res.join('\n')); console.log(res.filter(r => r.startsWith('PASS')).length + '/' + res.length + ' passed');
  await b.close();
})();
