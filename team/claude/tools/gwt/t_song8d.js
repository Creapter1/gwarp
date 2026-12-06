// node t_song8d.js [html] -> Song maker Space: 3D and 8D (HRTF) - the melody really circles, no jumps between parts, clean audio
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
  const opts = await page.evaluate(() => [...(document.getElementById('gwArrSpace')?.options || [])].map(o => o.value).join(','));
  ok('Space choice: Stereo, 3D, 8D', opts === 'stereo,3d,8d', opts);
  // melody only, 4 parts (32 beats): left/right balance per quarter beat
  const run = (space, only) => page.evaluate(async ([space, only]) => {
    const A = window.GW_SONG_ARRANGER, S = A.state; S.space = space; S.sound = 'modern'; A.setStyle({ genre: 'electro', mood: 'dark' }); S.parts = 4; S.seed = 99; S.bpm = 120; A.generate(false);
    if (only) Object.keys(S.grid).forEach(k => { if (k !== only) S.grid[k] = S.grid[k].map(() => 0); else S.grid[k] = S.grid[k].map(() => 2); });
    const buf = await A.renderOffline(44100, 2), L = buf.getChannelData(0), R = buf.getChannelData(1), sr = 44100, beat = 0.5, q = Math.round(sr * beat / 4), lead = Math.round(0.05 * sr);
    const bal = []; let m2 = 0, s2 = 0, pk = 0, nan = 0;
    for (let i = 0; i < L.length; i++) { const m = (L[i] + R[i]) / 2, d = (L[i] - R[i]) / 2; m2 += m * m; s2 += d * d; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); if (!Number.isFinite(m + d)) nan++; }
    for (let k = 0; lead + (k + 1) * q <= lead + 32 * 4 * q; k++) { let l = 0, r = 0; for (let i = lead + k * q; i < lead + (k + 1) * q; i++) { l += L[i] * L[i]; r += R[i] * R[i]; } bal.push(l + r > 1e-6 ? (r - l) / (r + l) : null); }
    return { width: Math.sqrt(s2 / m2), peak: pk, nan, bal };
  }, [space, only]);
  const m8 = await run('8d', 'melody'), corr = (bal, per) => { let sxy = 0, sxx = 0, syy = 0; bal.forEach((v, k) => { if (v == null) return; const t = k / 4, e = Math.sin(2 * Math.PI * t / per); sxy += v * e; sxx += v * v; syy += e * e; }); return sxy / Math.sqrt(sxx * syy); };
  const c8 = corr(m8.bal, 16);
  ok('8D: the melody circles your head every 4 bars (left/right follows the circle)', c8 > 0.6, 'correlation ' + c8.toFixed(2));
  // no jump where one part meets the next (beats 8, 16, 24): compare the balance just before / after with its neighbours
  const jumps = [32, 64, 96].map(k => { const a = m8.bal[k - 1], b2 = m8.bal[k], c = m8.bal[k - 2]; return a == null || b2 == null || c == null ? 0 : Math.abs(b2 - a) - Math.abs(a - c); });
  ok('8D: no jump between parts', jumps.every(j => j < 0.35), JSON.stringify(jumps.map(j => +j.toFixed(2))));
  const m3 = await run('3d', 'melody'), mean = a => { const v = a.filter(x => x != null); return v.reduce((s, x) => s + x, 0) / v.length; };
  ok('3D: the melody sits a little to the left, in front', mean(m3.bal) < -0.03 && Math.abs(corr(m3.bal, 16)) < 0.3, 'mean ' + mean(m3.bal).toFixed(3));
  const full8 = await run('8d', null), full3 = await run('3d', null), st = await run('stereo', null);
  ok('full songs in 8D / 3D / stereo: clean (no broken samples, no clipping, not silent)', [full8, full3, st].every(x => !x.nan && x.peak <= 1 && x.peak > 0.1), JSON.stringify([full8, full3, st].map(x => [x.peak.toFixed(2), x.width.toFixed(2)])));
  ok('3D and 8D are wider than stereo', full8.width > st.width && full3.width > st.width, JSON.stringify([full8.width, full3.width, st.width].map(v => v.toFixed(2))));
  // live: play in 8D, stop; the circles stop with it
  const live = await page.evaluate(async () => { const S = window.GW_SONG_ARRANGER.state; S.space = '8d'; S.parts = 4; const p = document.getElementById('gwArrPlay'); p.click(); await new Promise(r => setTimeout(r, 1500)); const on = p.getAttribute('aria-pressed'); document.getElementById('stopBtn').click(); await new Promise(r => setTimeout(r, 400)); return on + '/' + p.getAttribute('aria-pressed'); });
  ok('live play in 8D starts and stops', live === 'true/false', live);
  const sel = await page.evaluate(() => { const s = document.getElementById('gwArrSpace'); s.value = '3d'; s.dispatchEvent(new Event('change', { bubbles: true })); return window.GW_SONG_ARRANGER.state.space; });
  ok('choosing 3D in the menu sets the song to 3D', sel === '3d', sel);
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(r => r.startsWith('PASS')).length + '/' + res.length + ' passed');
  await b.close();
})();
