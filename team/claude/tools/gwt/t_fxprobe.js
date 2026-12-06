// node t_fxprobe.js [html] -> quality numbers for every Effect maker kind (12 tries): harsh top, start click, DC, length, peak
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const page = await b.newPage(); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + FILE); await page.waitForTimeout(3500);
  const r = await page.evaluate(() => { const M = window.GW_EFFECT_MAKER, out = [];
    const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } };
    for (const k of M.kinds()) { let hi = 0, click = 0, dc = 0, len = 0, pk = 0; const T = 12;
      for (let t = 0; t < T; t++) { const d = M.render(M.make(k)); len += d.length / 44100; let s = 0, m = 0; for (const v of d) { s += v; m = Math.max(m, Math.abs(v)); } pk = Math.max(pk, m); dc += Math.abs(s / d.length) / (m || 1);
        click += Math.abs(d[0]) / (m || 1);
        const N = 8192, re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < Math.min(N, d.length); i++) re[i] = d[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / Math.min(N, d.length))); fft(re, im); let e1 = 0, e2 = 0; for (let i = 1; i < N / 2; i++) { const e = re[i] * re[i] + im[i] * im[i]; e1 += e; if (i * 44100 / N > 8000) e2 += e; } hi += e2 / (e1 || 1); }
      out.push([k, 'top>8k ' + (100 * hi / T).toFixed(1) + '%', 'startclick ' + (click / T).toFixed(2), 'dc ' + (dc / T).toFixed(3), 'len ' + (len / T).toFixed(2) + 's', 'peak ' + pk.toFixed(2)].join('  ')); }
    return out; });
  console.log(r.join('\n')); await b.close();
})();
