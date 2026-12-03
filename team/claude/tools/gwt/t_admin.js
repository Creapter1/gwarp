// 2 Dec 2026 (owner): Developer mode only in the admin app (his private desktop build = window.gwApp); everyone else
// (website, downloaded file) is a regular user: no switch, no ?dev=1. The admin app has no "Update G-Warp…".
// usage: node t_admin.js [app.html]
const { chromium } = require('playwright');
(async () => {
  const app = process.argv[2] || '/home/claude/rel/app.html';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  let ok = 0, bad = 0; const T = (n, c, x) => { if (c) ok++; else { bad++; console.log('FAIL', n, JSON.stringify(x)); } };
  const state = p => p.evaluate(() => ({ on: window.GW_DEV_MODE.isOn(), dev: document.body.classList.contains('gw8-dev-mode'), user: document.body.classList.contains('gw8-user-mode'),
    toggle: document.getElementById('gw8DevToggle')?.getAttribute('aria-checked') ?? null, update: !!document.getElementById('gw8UpdateBtn'), about: !!document.getElementById('gw8AboutBtn'),
    realAi: getComputedStyle(document.getElementById('gw8AiConnect') || document.body).display }));
  const open = async (admin, query, stored) => {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.errs = []; p.on('pageerror', e => p.errs.push(e.message.slice(0, 150))); p.on('dialog', d => d.dismiss());
    if (admin) await p.addInitScript(() => { window.gwApp = {}; });
    if (stored) await p.addInitScript(v => { try { localStorage.setItem('gwarp-dev-mode', v); } catch (e) {} }, stored);
    await p.goto('file://' + app + (query || '')); await p.waitForTimeout(4000); return p;
  };
  let p = await open(false); let s = await state(p);
  T('website: off, no switch, Update G-Warp kept', !s.on && s.user && !s.dev && s.toggle === null && s.update && s.about, s);
  await p.evaluate(() => window.GW_DEV_MODE.set(true)); s = await state(p);
  T('website: set(true) cannot turn it on', !s.on && s.user, s); T('website: no page errors', !p.errs.length, p.errs); await p.close();
  p = await open(false, '?dev=1', 'on'); s = await state(p);
  T('website: ?dev=1 + stored on = still off', !s.on && s.user && s.toggle === null, s); await p.close();
  p = await open(true); s = await state(p);
  T('admin: on by default, switch shown, no Update G-Warp', s.on && s.dev && s.toggle === 'true' && !s.update && s.about, s);
  await p.evaluate(() => document.getElementById('gw8DevToggle').click()); await p.waitForTimeout(300); s = await state(p);
  T('admin: switch turns it off', !s.on && s.user && s.toggle === 'false', s);
  await p.evaluate(() => document.getElementById('gw8DevToggle').click()); await p.waitForTimeout(300); s = await state(p);
  T('admin: switch turns it back on', s.on && s.dev && s.toggle === 'true', s); T('admin: no page errors', !p.errs.length, p.errs); await p.close();
  p = await open(true, '', 'off'); s = await state(p);
  T('admin: remembers off', !s.on && s.user && s.toggle === 'false' && !s.update, s); await p.close();
  console.log(`t_admin ${app}: ${ok} ok, ${bad} failed`); await b.close(); process.exit(bad ? 1 : 0);
})();
