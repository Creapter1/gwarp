// node fxtest.js -> Effect maker checks + screenshots + a few wav files to listen to
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const OUT = '/home/claude/vr3/shots', FX = '/home/claude/vr3/fx';
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
function wav(f32, sr, file) { const n = f32.length, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, f32[i])) * 32767), 44 + i * 2); fs.writeFileSync(file, b); }
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + (process.argv[2] || '/home/claude/rel/app.html')); await page.waitForTimeout(3500);
  const ev = (f, a) => page.evaluate(f, a);
  await ev(() => window.switchMainTabV15?.('sounds')); await page.waitForTimeout(800);
  const tabs = await ev(() => [...document.querySelectorAll('#gwSndTabs [role=tab]')].map(t => t.textContent.trim()));
  ok('Effect maker tab is there, after Song maker', tabs.join('|').includes('Song maker|Effect maker'), tabs.join(' | '));
  await page.click('#gwSndTab-sfx'); await page.waitForTimeout(500);
  ok('Effect maker pane shows', await ev(() => document.getElementById('gwSndPane-sfx').classList.contains('active') && !!document.getElementById('gwfx')));
  // every kind makes a real, clean sound
  const stats = await ev(() => GW_EFFECT_MAKER.kinds().map(k => { let worst = null; for (let r = 0; r < 12; r++) { const d = GW_EFFECT_MAKER.render(GW_EFFECT_MAKER.make(k)); let pk = 0, s2 = 0, nan = 0; for (const v of d) { if (!Number.isFinite(v)) nan++; pk = Math.max(pk, Math.abs(v)); s2 += v * v; } const o = { k, len: +(d.length / 44100).toFixed(2), peak: +pk.toFixed(2), rms: +Math.sqrt(s2 / d.length).toFixed(3), nan }; if (!worst || o.rms < worst.rms) worst = o; } return worst; }));
  ok('every kind makes sound (12 tries each, none silent, no broken samples)', stats.every(s => s.rms > 0.01 && s.peak <= 0.96 && !s.nan && s.len > 0.03 && s.len <= 8), JSON.stringify(stats.filter(s => !(s.rms > 0.01 && s.peak <= 0.96 && !s.nan))));
  console.log(stats.map(s => `${s.k}:${s.len}s rms ${s.rms}`).join('  '));
  // clicking a kind, saving to the sprite
  await page.click('[data-kind="zombie"]'); await page.waitForTimeout(400);
  const before = await ev(() => Engine.sprites[Engine.activeSpriteIndex].sounds.length);
  await page.fill('#gwfxName', 'zombie groan'); await page.click('#gwfx .gwfx-save .gw7-btn.sound'); await page.waitForTimeout(500);
  const saved = await ev(() => { const s = Engine.sprites[Engine.activeSpriteIndex], x = s.sounds[s.sounds.length - 1]; return { n: s.sounds.length, name: x.name, kind: x.gwSfx?.kind, fmt: x.dataFormat, len: x.dataUrl.length, dur: x.duration }; });
  ok('Save to sprite adds the sound with its recipe', saved.n === before + 1 && saved.name === 'zombie groan' && saved.kind === 'zombie' && saved.fmt === 'wav' && saved.len > 1000, JSON.stringify(saved));
  ok('the sound list shows an Effect maker button on it', await ev(() => !!document.querySelector('.gw7-snd-item .gw-sfx-edit')));
  await page.screenshot({ path: OUT + '/fx_pane.png' });
  // open it again, change it, update it (same sound, new data)
  await ev(() => GW_COSTABS); await page.click('#gwSndTab-edit'); await page.waitForTimeout(300);
  await page.locator('.gw7-snd-item .gw-sfx-edit').last().click(); await page.waitForTimeout(400);
  const reopened = await ev(() => ({ pane: document.getElementById('gwSndPane-sfx').classList.contains('active'), upd: !document.getElementById('gwfxUpdate').hidden, label: document.getElementById('gwfxUpdate').textContent }));
  ok('editing a saved effect opens it with an Update button', reopened.pane && reopened.upd && /zombie groan/.test(reopened.label), JSON.stringify(reopened));
  const d0 = await ev(() => { const s = Engine.sprites[Engine.activeSpriteIndex]; return s.sounds[s.sounds.length - 1].dataUrl.length; });
  await page.locator('#gwfx-decay').fill('2.5'); await page.locator('#gwfx-decay').dispatchEvent('input'); await page.waitForTimeout(300);
  await page.click('#gwfxUpdate'); await page.waitForTimeout(400);
  const upd = await ev(() => { const s = Engine.sprites[Engine.activeSpriteIndex], x = s.sounds[s.sounds.length - 1]; return { n: s.sounds.length, len: x.dataUrl.length, decay: x.gwSfx.decay }; });
  ok('Update changes that sound (no new one)', upd.n === saved.n && upd.len > d0 && upd.decay === 2.5, JSON.stringify(upd) + ' was ' + d0);
  // the recipe travels with the project (save / LAN / restore)
  ok('recipe is in the project data', await ev(() => { const d = GW_PROJECT_DATA(); const s = d.sprites[Engine.activeSpriteIndex]; return !!(s && s.sounds.some(x => x.gwSfx && x.gwSfx.kind === 'zombie')); }));
  // a few files to listen to
  for (const k of ['coin', 'jump', 'laser', 'shot', 'boom', 'zombie', 'door', 'step', 'power', 'alarm']) {
    const arr = await ev(k => Array.from(GW_EFFECT_MAKER.render(GW_EFFECT_MAKER.make(k))), k); wav(Float32Array.from(arr), 44100, `${FX}/${k}.wav`);
  }
  await page.click('[data-kind="boom"]'); await page.waitForTimeout(500);
  const pane = await page.locator('#gwSndPane-sfx').boundingBox(); if (pane) await page.screenshot({ path: OUT + '/fx_pane2.png', clip: { x: pane.x, y: pane.y, width: pane.width, height: Math.min(pane.height, 900 - pane.y) } });
  ok('no page errors', !errs.length, errs.join(' | '));
  console.log(res.join('\n')); await b.close();
})().catch(e => { console.log(res.join('\n')); console.log('CRASH', e.message); process.exit(1); });
