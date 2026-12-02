// node probe.js <project.sb3> [page] -> load in G-Warp, green flag, then report what the editor is doing while the game runs:
// running CSS/Web animations, DOM size, how many elements change per second (MutationObserver), canvases on the page.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [sb3, pageArg] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=8000'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + (pageArg || '/home/claude/rel/app.html')); await p.waitForTimeout(3000);
  await p.setInputFiles('#sb3ImportFile', sb3);
  await p.waitForFunction(() => window.GW && GW.__sb3Project === true && !window.__gwImporting, null, { timeout: 900000, polling: 500 });
  await p.evaluate(() => document.getElementById('greenFlagBtn').click()); await p.waitForTimeout(4000);
  const r = await p.evaluate(() => new Promise(res => {
    const anims = document.getAnimations().filter(a => a.playState === 'running');
    const byTarget = {}; for (const a of anims) { const t = a.effect && a.effect.target; const k = t ? (t.tagName + (t.id ? '#' + t.id : '') + '.' + String(t.className && t.className.baseVal !== undefined ? t.className.baseVal : t.className).split(' ').slice(0, 2).join('.')) + ' ' + (a.animationName || a.constructor.name) : '?'; byTarget[k] = (byTarget[k] || 0) + 1; }
    const mut = {}; let n = 0; const mo = new MutationObserver(l => { for (const m of l) { n++; const t = m.target.nodeType === 1 ? m.target : m.target.parentElement; const k = m.type + ' ' + (t ? t.tagName + (t.id ? '#' + t.id : '') + '.' + String(t.className && t.className.baseVal !== undefined ? t.className.baseVal : t.className).split(' ').slice(0, 2).join('.') : '?') + (m.attributeName ? ' @' + m.attributeName : ''); mut[k] = (mut[k] || 0) + 1; } });
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    setTimeout(() => { mo.disconnect(); res({ elements: document.getElementsByTagName('*').length, blocks: document.querySelectorAll('.scratch-block').length, canvases: [...document.querySelectorAll('canvas')].filter(c => c.offsetParent).map(c => (c.id || c.className || 'canvas') + ' ' + c.width + 'x' + c.height), runningAnimations: anims.length, animTargets: Object.entries(byTarget).sort((a, b) => b[1] - a[1]).slice(0, 15), mutationsPerSec: Math.round(n / 3), topMutations: Object.entries(mut).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => [k, Math.round(v / 3)]) }); }, 3000);
  }));
  console.log(JSON.stringify(r, null, 1)); await b.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
