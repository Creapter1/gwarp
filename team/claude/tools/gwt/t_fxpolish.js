// node t_fxpolish.js [html] -> Effect maker polish: no broken samples, no start click, no DC, polish sliders, new kinds, old recipes still open
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const page = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + FILE); await page.waitForTimeout(3500);
  const q = await page.evaluate(() => { const M = window.GW_EFFECT_MAKER, bad = []; let n = 0;
    for (const k of M.kinds()) for (let t = 0; t < 25; t++) { const d = M.render(M.make(k)); n++; let pk = 0, s = 0, nan = 0; for (const v of d) { if (!Number.isFinite(v)) nan++; pk = Math.max(pk, Math.abs(v)); s += v; }
      const click = Math.abs(d[0]) / (pk || 1), dc = Math.abs(s / d.length) / (pk || 1); if (nan || pk > 0.96 || pk < 0.05 || click > 0.02 || dc > 0.02) bad.push({ k, nan, pk: +pk.toFixed(2), click: +click.toFixed(3), dc: +dc.toFixed(3) }); }
    return { n, bad: bad.slice(0, 6), kinds: M.kinds() }; });
  ok('every kind, 25 tries each: no broken samples, no start click, no DC, not silent, no clipping', !q.bad.length, q.n + ' sounds; ' + JSON.stringify(q.bad));
  ok('9 new refined kinds are there (gem, magic, punch, land, click, error, swing, heal, bubble)', ['gem', 'magic', 'punch', 'land', 'click', 'error', 'swing', 'heal', 'bubble'].every(k => q.kinds.includes(k)) && q.kinds[q.kinds.length - 1] === 'random', q.kinds.join(','));
  const hi = await page.evaluate(() => { const M = window.GW_EFFECT_MAKER, d = M.render({ wave: 'square', freq: 1500, duty: 0.5, sustain: 0.3, decay: 0.1, vol: 0.6 }); let hf = 0; for (let i = 1; i < d.length; i++) hf += (d[i] - d[i - 1]) ** 2; let e = 0; for (const v of d) e += v * v; return hf / e; });
  ok('square wave is band-limited (less hiss on top than a raw square)', hi < 0.9, hi.toFixed(3));
  const old = await page.evaluate(() => { const d = window.GW_EFFECT_MAKER.render({ wave: 'saw', freq: 300, slide: -1, sustain: 0.1, decay: 0.2, lp: 0.97, res: 0.9, vol: 0.6, kind: 'custom', v: 1 }); let nan = 0, pk = 0; for (const v of d) { if (!Number.isFinite(v)) nan++; pk = Math.max(pk, Math.abs(v)); } return { nan, pk: +pk.toFixed(2), len: d.length }; });
  ok('an old saved recipe (no polish fields, muffle set very high with ring) still renders, stable', !old.nan && old.pk > 0.1, JSON.stringify(old));
  await page.evaluate(() => window.switchMainTabV15?.('sounds')); await page.waitForTimeout(600); await page.click('#gwSndTab-sfx'); await page.waitForTimeout(500);
  const ui = await page.evaluate(() => ({ polish: [...document.querySelectorAll('#gwfx .gwfx-groups h4')].map(x => x.textContent), sl: ['room', 'body', 'snap'].every(k => !!document.getElementById('gwfx-' + k)), btns: document.querySelectorAll('#gwfx .gwfx-kind').length }));
  ok('Polish card with Room, Body, Snap sliders', ui.polish.includes('Polish') && ui.sl, JSON.stringify(ui));
  await page.click('[data-kind="punch"]'); await page.waitForTimeout(300);
  const slv = await page.evaluate(() => ({ body: +document.getElementById('gwfx-body').value, snap: +document.getElementById('gwfx-snap').value }));
  ok('choosing Punch sets its body and snap sliders', slv.body >= 0.5 && slv.snap >= 0.6, JSON.stringify(slv));
  await page.locator('#gwfx').screenshot({ path: '/home/claude/vr3/fx_pane.png' });
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
