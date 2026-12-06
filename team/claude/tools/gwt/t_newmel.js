// node t_newmel.js [html] -> the 10 sparse melodies load and play in the Song maker (offline render, clean audio)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/rel/app.html';
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const page = await b.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + FILE); await page.waitForTimeout(3500); await page.evaluate(() => window.switchMainTabV15?.('sounds')); await page.waitForTimeout(600);
  const ids = ['smoke-signal', 'cold-glass', 'midnight-pluck', 'hollow-crown', 'low-orbit', 'iron-rain', 'afterglow', 'ghost-lights', 'velvet-smoke', 'skyline-at-3am'];
  const lib = await page.evaluate(() => window.GW_SONG_ARRANGER.melodyLib().map(m => m.id));
  ok('library has 84 melodies including the 10 new ones', lib.length === 84 && ids.every(i => lib.includes(i)), lib.length);
  const r = await page.evaluate(async ids => { const A = window.GW_SONG_ARRANGER, S = A.state, out = [];
    for (const id of ids) { try { A.useLibMelody(id); S.parts = 2; const buf = await A.renderOffline(22050, 2); const d = buf.getChannelData(0); let pk = 0, nan = 0; for (const v of d) { pk = Math.max(pk, Math.abs(v)); if (!Number.isFinite(v)) nan++; } out.push({ id, ok: S.tune === 'mine' && pk > 0.05 && pk <= 1 && !nan, pk: +pk.toFixed(2) }); } catch (e) { out.push({ id, ok: false, err: e.message }); } }
    return out; }, ids);
  ok('each new melody opens in the Song maker and renders clean audio', r.every(x => x.ok), JSON.stringify(r.filter(x => !x.ok)));
  const self = await page.evaluate(async () => (await window.GW_RUN_V1570_SONG_MAKER_TEST()).pass);
  ok('Song maker self-test passes', self === true);
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(x => x.startsWith('PASS')).length + '/' + res.length + ' passed'); await b.close();
})();
