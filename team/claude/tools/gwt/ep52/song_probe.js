// Episode 5.2: Song Maker click-through - does every control do something visible and connected?
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness');
(async () => {
  const [app] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const msgs = []; p.on('pageerror', e => msgs.push('PAGEERROR ' + e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' && !/samples\.js|ERR_FILE_NOT_FOUND|unpkg/.test(m.text())) msgs.push('error ' + m.text().slice(0, 200)); });
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} }); await p.goto('file://' + app); await p.waitForTimeout(4500);
  await p.evaluate(() => window.switchMainTabV15 && switchMainTabV15('sounds')); await p.waitForTimeout(1000);
  await p.evaluate(() => document.getElementById('gwSndTab-song')?.click()); await p.waitForTimeout(1200);
  const st = () => p.evaluate(() => { const q = s => [...document.querySelectorAll(s)];
    return { meta: q('#gwArrMeta span').map(e => e.textContent).join('/'), inst: q('.gwarr-layerbtn').map(e => e.textContent.trim()).join(','),
      grid: q('.gwarr-cell').map(e => e.classList.contains('on') ? 1 : 0).join(''), cellCls: (document.querySelector('.gwarr-cell') || {}).className,
      energy: q('.gwarr-energy').slice(0, 3).map(e => e.title.split(':')[1].split(',')[0].trim()).join(','), twist: q('.gwarr-dyn').slice(0, 2).map(e => e.textContent + '~' + e.title.slice(0, 40)).join(' ; '),
      chords: q('.gwarr-chord, [class*=chord]').slice(0, 3).map(e => e.tagName + ':' + e.textContent.trim()).join(','), parts: q('.gwarr-time').length,
      status: (document.getElementById('gwArrStatus') || {}).textContent, undo: !(document.getElementById('gwArrUndo') || {}).disabled }; });
  const log = async (t) => console.log(t.padEnd(14), JSON.stringify(await st()));
  await log('start');
  await p.selectOption('#gwArrGenre', { index: 5 }); await p.waitForTimeout(300); await log('genre->5');
  await p.click('#gwArrGenerate'); await p.waitForTimeout(400); await log('generate');
  await p.click('.gwarr-energy >> nth=0'); await p.waitForTimeout(200); await log('energy1');
  await p.click('.gwarr-dyn >> nth=0'); await p.waitForTimeout(200); await log('twist1');
  await p.click('.gwarr-cell >> nth=0'); await p.waitForTimeout(200); await log('cell1');
  await p.click('#gwArrClear'); await p.waitForTimeout(300); await log('clear');
  await p.click('#gwArrGenerate'); await p.waitForTimeout(400); await log('generate2');
  await p.click('#gwArrAddPart').catch(() => {}); await p.waitForTimeout(300); await log('addphrase');
  await p.click('#gwArrRemovePart').catch(() => {}); await p.waitForTimeout(300); await log('remove');
  await p.click('#gwArrPlay'); await p.waitForTimeout(900); await log('play');
  await p.click('#gwArrStop'); await p.waitForTimeout(300); await log('stop');
  console.log('chord row html:', await p.evaluate(() => { const l = [...document.querySelectorAll('#gwArrGrid *')].find(e => e.textContent.trim() === 'Chords'); return l ? l.parentElement.outerHTML.slice(0, 500) : 'none'; }));
  console.log('errors: ' + msgs.length); [...new Set(msgs)].forEach(m => console.log('  ' + m));
  await b.close();
})();
