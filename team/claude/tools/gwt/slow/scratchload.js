// node scratchload.js <project.sb3> -> can real Scratch (vanilla scratch-vm, /home/claude/ref/ref.html) open this project at all?
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await p.goto('file:///home/claude/ref/ref.html');
  const r = await p.evaluate(async d => { try { await window.boot(new Uint8Array(d).buffer); return { ok: true, targets: vm.runtime.targets.length }; } catch (e) { return { ok: false, error: String(e && e.message || e).slice(0, 300) }; } }, [...fs.readFileSync(process.argv[2])]);
  console.log(JSON.stringify(r), errs.slice(0, 4)); await b.close();
})();
