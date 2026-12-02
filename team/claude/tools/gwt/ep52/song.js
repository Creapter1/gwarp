// Episode 5.2: Song Maker tour - screenshot + list every control (label, title) so each one can be checked for sense
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness'); const fs = require('fs');
(async () => {
  const [app, out, mode] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const msgs = []; p.on('pageerror', e => msgs.push('PAGEERROR ' + e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' && !/samples\.js|ERR_FILE_NOT_FOUND|unpkg/.test(m.text())) msgs.push('error ' + m.text().slice(0, 200)); });
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} }); await p.goto('file://' + app); await p.waitForTimeout(4500);
  await p.evaluate(() => window.switchMainTabV15 && switchMainTabV15('sounds')); await p.waitForTimeout(1200);
  await p.evaluate(t => document.getElementById(t)?.click(), process.env.TAB || 'gwSndTab-song'); await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '/song0.png' });
  await p.evaluate(() => { const g = document.querySelector('.gwarr-cell'); g && g.scrollIntoView({ block: 'start' }); }); await p.waitForTimeout(400); await p.screenshot({ path: out + '/song1.png' });
  console.log('bar:', await p.evaluate(() => { const t = document.querySelector('.gwarr-time'); const row = t && t.parentElement && t.parentElement.previousElementSibling; return row ? (row.className + ' | ' + row.outerHTML.slice(0, 300)) : 'none'; }));
  if (mode === 'list') {
    const ctl = await p.evaluate(() => { const root = document.getElementById('gwArr') || document.querySelector('[id*=Song],[id*=song]'); if (!root) return 'no root';
      return [...root.querySelectorAll('button,select,input,[role=button],label')].filter(e => e.offsetParent).map(e => (e.tagName + '#' + (e.id || '') + '.' + String(e.className).split(' ')[0] + ' | ' + (e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 40) + ' | ' + (e.title || e.getAttribute('aria-label') || '')).slice(0, 170)); });
    console.log(Array.isArray(ctl) ? ctl.join('\n') : ctl); }
  console.log('errors: ' + msgs.length); [...new Set(msgs)].slice(0, 20).forEach(m => console.log('  ' + m));
  await b.close();
})();
