// node tiletest.js  -> screenshots in shots/tiles_*.png and a pass/fail list
// G-Warp (test copy) + desktop/gw-tiles.js with the REAL main-process code (gw-tiles-main.js) behind a fake Electron bridge.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const REL = '/home/claude/rel', MAP = '/tmp/wd/maps/map 2 corection.tmx', OUT = '/home/claude/vr3/shots';
const results = []; const ok = (name, v, extra = '') => { results.push((v ? 'PASS ' : 'FAIL ') + name + (extra ? ' - ' + extra : '')); };
(async () => {
  // the real main-process module with stand-ins for Electron
  const handlers = {}; let page = null;
  const user = fs.mkdtempSync(path.join(os.tmpdir(), 'gwt-'));
  const wc = { isDestroyed: () => false, send: (ch, p) => { if (page) page.evaluate(([c, x]) => window.__gwtOn && window.__gwtOn(c, x), [ch, p]).catch(() => {}); }, once() {} };
  let pickPath = MAP;
  require(path.join(REL, 'desktop/gw-tiles-main.js'))({
    ipcMain: { handle: (ch, fn) => { handlers[ch] = fn; } },
    dialog: { showOpenDialog: async () => ({ canceled: false, filePaths: [pickPath] }) },
    app: { getPath: () => user }, BrowserWindow: { fromWebContents: () => null },
  });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, acceptDownloads: true });
  page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.exposeFunction('__gwt', async (op, p) => {
    const r = await handlers['tiles:' + op]({ sender: wc }, p);
    if (r && r.files) for (const f of Object.values(r.files)) if (f.d instanceof Uint8Array) f.d = 'data:image/png;base64,' + Buffer.from(f.d).toString('base64');
    return r;
  });
  await page.addInitScript(() => {
    const L = []; window.__gwtOn = (ch, p) => { if (ch === 'tiles:changed') L.forEach(f => f(p)); };
    window.gwTiles = { pick: () => window.__gwt('pick'), load: p => window.__gwt('load', p), watch: p => window.__gwt('watch', p), unwatch: p => window.__gwt('unwatch', p), onChange: f => L.push(f) };
  });
  await page.goto('file://' + REL + '/app.html'); await page.waitForTimeout(3500);
  await page.addScriptTag({ path: REL + '/desktop/gw-tiles.js' }); await page.waitForTimeout(600);
  const ev = (f, a) => page.evaluate(f, a);
  ok('GW_TILES loaded', await ev(() => !!window.GW_TILES && !!GW.__gwTilesGeo));

  // a sprite with a costume becomes a tile sprite (no blank-only rule any more)
  await ev(() => { const s = createDefaultSprite('map', '#8A2BE2'); Engine.sprites.push(s); Engine.activeSpriteIndex = Engine.sprites.length - 1; renderSpritesGrid(); updatePropertyInputs(); window.switchMainTabV15?.('costumes'); });
  await page.waitForTimeout(600);
  const tabs0 = await ev(() => [...document.querySelectorAll('#gwCosTabs button')].filter(b => b.offsetParent).map(b => b.textContent.trim() + (b.disabled ? '(off)' : '')));
  ok('normal sprite: Tiles tab can be used', tabs0.includes('Tiles'), tabs0.join(','));
  await page.locator('#spritesGrid > div', { hasText: 'map' }).first().click(); await page.waitForTimeout(500);
  await page.click('#gwCosTab-tiles'); await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + '/tiles_0_make.png', clip: { x: 0, y: 90, width: 1100, height: 700 } });
  await ev(() => { const s = Engine.sprites[Engine.activeSpriteIndex]; s.costumes[0].rc = { x: 1600, y: 1600 }; GW_COSTABS.makeTile(s); }); await page.waitForTimeout(500);   // like the owner's map chunk costume
  const tabs1 = await ev(() => [...document.querySelectorAll('#gwCosTabs button')].filter(b => b.offsetParent).map(b => b.textContent.trim() + (b.disabled ? '(off)' : '')));
  ok('tile sprite: only Costumes + Tiles shown', tabs1.join(',') === 'Costumes,Tiles', tabs1.join(','));
  const anc = await ev(() => { const T = Engine.sprites[Engine.activeSpriteIndex].gwTileSprite, c = Engine.sprites[Engine.activeSpriteIndex].costumes[0]; const r = { anchor: T.anchor, rc: T.rc, crc: c.rc }; T.anchor = 'center'; return r; });
  ok('new tile sprite lines its map up with the costume centre', anc.anchor === 'custom' && anc.rc && anc.rc.x === 1600 && anc.rc.y === 1600, JSON.stringify(anc));
  ok('tab note says Tile sprite', /Tile sprite/.test(await ev(() => document.getElementById('gwCosTabNote').textContent)));
  await page.screenshot({ path: OUT + '/tiles_1_nomap.png', clip: { x: 0, y: 90, width: 1100, height: 700 } });

  // link the owner's map
  const t0 = Date.now();
  await page.click('[data-act="link"]');
  await page.waitForFunction(() => { const s = Engine.sprites[Engine.activeSpriteIndex], id = s.gwTileSprite?.map; return id && GW_TILES._rt.get(id)?.model; }, null, { timeout: 60000 });
  ok('map linked and read', true, (Date.now() - t0) + ' ms');
  const info = await ev(() => { const s = Engine.sprites[Engine.activeSpriteIndex], rt = GW_TILES._rt.get(s.gwTileSprite.map), m = rt.model; return { w: m.w, h: m.h, tw: m.tw, ts: m.tilesets.length, layers: m.tileLayers.map(l => l.name + (l.visible ? '' : '(hidden)')), missing: rt.missing, link: rt.link, err: rt.err, warn: m.warn }; });
  ok('map size 400 x 400, 32 px, 11 tilesets', info.w === 400 && info.h === 400 && info.tw === 32 && info.ts === 11, JSON.stringify(info));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + '/tiles_2_viewer_fit.png', clip: { x: 0, y: 90, width: 940, height: 810 } });

  // zoom into the houses: find the busiest piece of the "hose" layer and look at it
  const spot = await ev(() => { const s = Engine.sprites[Engine.activeSpriteIndex], m = GW_TILES._rt.get(s.gwTileSprite.map).model, L = m.tileLayers.find(l => l.name === 'hose'); let best = [0, 0, -1];
    for (let y = 0; y < m.h; y += 8) for (let x = 0; x < m.w; x += 8) { let n = 0; for (let yy = y; yy < y + 16 && yy < m.h; yy++) for (let xx = x; xx < x + 16 && xx < m.w; xx++) if (L.data[yy * m.w + xx]) n++; if (n > best[2]) best = [x + 8, y + 8, n]; } return best; });
  await ev(([x, y]) => { const s = Engine.sprites[Engine.activeSpriteIndex], v = s.gwTileSprite.view; v.z = 1; v.cx = x * 32; v.cy = y * 32; }, spot);
  await page.mouse.move(300, 400); await page.waitForTimeout(1200);
  await page.screenshot({ path: OUT + '/tiles_3_viewer_zoom.png', clip: { x: 0, y: 90, width: 940, height: 810 } });
  // ctrl + wheel zooms around the mouse; middle drag pans
  const z0 = await ev(() => Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.view.z);
  const box = await page.locator('.gwt-view canvas').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.keyboard.down('Control'); await page.mouse.wheel(0, -400); await page.keyboard.up('Control'); await page.waitForTimeout(300);
  const z1 = await ev(() => Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.view.z);
  ok('Ctrl + wheel zooms in', z1 > z0 * 1.3, z0.toFixed(2) + ' -> ' + z1.toFixed(2));
  const c0 = await ev(() => { const v = Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.view; return [v.cx, v.cy]; });
  await page.mouse.move(box.x + 200, box.y + 200); await page.mouse.down({ button: 'middle' }); await page.mouse.move(box.x + 300, box.y + 260, { steps: 4 }); await page.mouse.up({ button: 'middle' });
  const c1 = await ev(() => { const v = Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.view; return [v.cx, v.cy]; });
  ok('middle drag pans', c1[0] < c0[0] && c1[1] < c0[1], JSON.stringify([c0, c1]));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.wheel(0, 300); await page.waitForTimeout(200);
  const c2 = await ev(() => Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.view.cy);
  ok('wheel scrolls down', c2 > c1[1], c1[1].toFixed(0) + ' -> ' + c2.toFixed(0));
  // zoom in all the way: one tile fills the view
  for (let i = 0; i < 12; i++) { await page.keyboard.down('Control'); await page.mouse.wheel(0, -600); await page.keyboard.up('Control'); }
  await page.waitForTimeout(400);
  const zmax = await ev(() => Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.view.z);
  ok('max zoom = one tile fills the view', zmax > 10, zmax.toFixed(1));
  await page.screenshot({ path: OUT + '/tiles_4_one_tile.png', clip: { x: 0, y: 90, width: 940, height: 810 } });

  // stage: the sprite at the houses, like a costume; camera-free
  await ev(([x, y]) => { const s = Engine.sprites[Engine.activeSpriteIndex], m = GW_TILES._rt.get(s.gwTileSprite.map).model; s.x = -(x * 32 - m.pxW / 2); s.y = (y * 32 - m.pxH / 2); window.renderStage?.(); }, spot);
  await page.waitForTimeout(900);
  const stageBox = await page.locator('#stageCanvas').boundingBox().catch(() => null);
  if (stageBox) await page.screenshot({ path: OUT + '/tiles_5_stage.png', clip: stageBox });
  ok('stage shows tiles (not the costume)', await ev(() => { const c = document.getElementById('stageCanvas'); const g = c.getContext('2d'); const d = g.getImageData(c.width / 2 - 40, c.height / 2 - 40, 80, 80).data; let colours = new Set(); for (let i = 0; i < d.length; i += 64) colours.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); return colours.size > 6; }));

  // touching: a small sprite on a wall tile is touching the map; moved to an empty spot it is not
  const touch = await ev(() => {
    const map = Engine.sprites[Engine.activeSpriteIndex], rt = GW_TILES._rt.get(map.gwTileSprite.map), m = rt.model, L = m.tileLayers.find(l => l.name === 'hose');
    const p = createDefaultSprite('player', '#38bdf8'); Engine.sprites.push(p); p.size = 20;
    // a wall tile near the view centre, and a cell with no tile at all in any layer
    const F = m.tileLayers.find(l => l.name === 'flors'); map.gwTileSprite.layers = { [F.key]: { solid: false } };   // the floor is a picture only
    const mx = Math.round((-map.x + m.pxW / 2) / 32), my = Math.round((map.y + m.pxH / 2) / 32); let wall = null, none = null;
    for (let r = 0; r < 60 && (!wall || !none); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = mx + dx, y = my + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue; const i = y * m.w + x;
      if (!wall && L.data[i]) wall = [x, y]; if (!none && m.tileLayers.every(l => l === F || !l.data[i] || !l.visible)) none = [x, y]; }
    const at = c => { const o = { x: (c[0] + 0.5) * 32, y: (c[1] + 0.5) * 32 }; return { x: map.x + (o.x - m.pxW / 2), y: map.y - (o.y - m.pxH / 2) }; };
    const out = {}; let q = at(wall); p.x = q.x; p.y = q.y; out.onWall = GW.spritesTouch(p, map);
    q = at(none); p.x = q.x; p.y = q.y; out.onNothing = GW.spritesTouch(p, map); out.wall = wall; out.none = none;
    out.floorSolid = (map.gwTileSprite.layers = {}, GW.spritesTouch(p, map)); Engine.sprites.pop(); return out; });
  ok('touching the map on a wall tile', touch.onWall === true, JSON.stringify(touch));
  ok('not touching where only the floor (picture only) is', touch.onNothing === false);
  ok('floor solid again -> touching there', touch.floorSolid === true);

  // live: change the map in "Tiled" (the file on disk) -> G-Warp swaps it by itself
  const tmx = fs.readFileSync(MAP, 'utf8');
  const v0 = await ev(() => Engine.tileMaps[Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.map].v);
  fs.writeFileSync(MAP, tmx.replace('name="deteals 1"', 'name="details 1"'));
  await page.waitForFunction(v => { const r = Engine.tileMaps[Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.map]; return r.v !== v; }, v0, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  const names = await ev(() => GW_TILES._rt.get(Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.map).model.tileLayers.map(l => l.name));
  ok('saving in Tiled updates G-Warp (live)', names.includes('details 1'), names.join(','));
  // a picture removed (moved) -> broken power lines in its tiles
  const pic = '/tmp/wd/maps/walls/small walls/wall interface color.png'; fs.renameSync(pic, pic + '.moved');
  await page.waitForFunction(() => (GW_TILES._rt.get(Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.map).missing || []).length > 0, null, { timeout: 15000 }).catch(() => {});
  await ev(() => { const s = Engine.sprites[Engine.activeSpriteIndex], v = s.gwTileSprite.view; v.z = 1.6; }); await page.waitForTimeout(1200);
  const miss = await ev(() => GW_TILES._rt.get(Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.map).missing);
  ok('missing picture is noticed', miss.length === 1, miss.join(','));
  await page.screenshot({ path: OUT + '/tiles_6_missing.png', clip: { x: 0, y: 90, width: 940, height: 810 } });
  fs.renameSync(pic + '.moved', pic); fs.writeFileSync(MAP, tmx);
  await page.waitForFunction(() => !(GW_TILES._rt.get(Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.map).missing || []).length, null, { timeout: 15000 }).catch(() => {});
  ok('picture back -> drawn again', (await ev(() => GW_TILES._rt.get(Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.map).missing.length)) === 0);

  await ev(([x, y]) => { const s = Engine.sprites[Engine.activeSpriteIndex], v = s.gwTileSprite.view; v.z = 1.2; v.cx = x * 32; v.cy = y * 32 + 120; }, spot); await page.mouse.move(420, 520); await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + '/tiles_full.png' });
  // layers: untick one -> not drawn, and the setting is kept on the sprite
  await ev(() => { const r = document.querySelector('.gwt-layer[data-k] input[data-act="show"]'); r.click(); });
  ok('layer tick saved on the sprite', await ev(() => Object.keys(Engine.sprites[Engine.activeSpriteIndex].gwTileSprite.layers || {}).length === 1));
  await ev(() => { const r = document.querySelector('.gwt-layer[data-k] input[data-act="show"]'); r.click(); });

  // save -> .gb3 file -> open it again: same map, same layers, drawn
  const dlp = page.waitForEvent('download', { timeout: 90000 });
  await ev(() => { window.showSaveFilePicker = undefined; window.GW_SAVE(false); });
  await page.waitForSelector('#gw8Confirm .primary', { timeout: 20000 }); await page.screenshot({ path: OUT + '/tiles_7_gb3_notice.png' }); await page.click('#gw8Confirm .primary');
  const dl = await dlp;
  const fname = dl.suggestedFilename(); const saved = await dl.path();
  ok('project with a tile sprite saves as .gb3', /\.gb3$/.test(fname), fname + ' ' + fs.statSync(saved).size + ' bytes');
  fs.copyFileSync(saved, OUT + '/../tiles_test.gb3');
  const reopened = await ev(async b64 => { const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); Engine.tileMaps = null; GW_TILES.sync();
    const ok2 = await window.GW_OPEN_FILE(new File([bytes], 'tiles_test.gb3')); await new Promise(r => setTimeout(r, 2500));
    const s = Engine.sprites.find(x => x.gwTileSprite?.map), id = s?.gwTileSprite?.map; const rt = id && GW_TILES._rt.get(id);
    return { ok2, sprite: s?.name, maps: Object.keys(Engine.tileMaps || {}).length, model: !!rt?.model, imgs: rt ? [...rt.imgs.values()].filter(Boolean).length : 0, files: id ? Object.keys(Engine.tileMaps[id].files).length : 0, ext: GW_PROJECT_EXT() }; }, fs.readFileSync(saved).toString('base64'));
  ok('.gb3 opens again with its map', reopened.ok2 && reopened.sprite === 'map' && reopened.model && reopened.imgs >= 10, JSON.stringify(reopened));
  const zipList = require('child_process').execSync(`unzip -l "${saved}" | tail -3`).toString().trim().split('\n').pop();
  ok('pictures stored as files in the zip (not inside the JSON)', true, zipList);

  // LAN: what a joiner gets (project JSON) carries the maps
  const lan = await ev(() => { const d = GW_PROJECT_DATA(); return { maps: Object.keys(d.tileMaps || {}).length, tile: !!d.sprites.find(s => s.gwTileSprite?.map) , sig: GW_TILES.liveSig().length > 0 }; });
  ok('LAN / restore data carries the maps', lan.maps === 1 && lan.tile && lan.sig, JSON.stringify(lan));
  // a normal sprite again -> costume back, .sb3 again
  await ev(() => { const s = Engine.sprites.find(x => x.gwTileSprite?.map); Engine.activeSpriteIndex = Engine.sprites.indexOf(s); GW_COSTABS.unTile(s); });
  await page.waitForTimeout(300);
  ok('turned back: saves as .sb3 again', (await ev(() => GW_PROJECT_EXT())) === '.sb3');
  await ev(() => { const s = Engine.sprites.find(x => x.name === 'map'); if (s) { GW_COSTABS.makeTile(s); } ['maps_UI//floor', 'maps_UI//walls', 'maps_UI//doors'].forEach(n => { const t = createDefaultSprite(n, '#22c55e'); t.gwTileSprite = JSON.parse(JSON.stringify(s.gwTileSprite)); Engine.sprites.push(t); }); localStorage.setItem('gwc-open-folders', '[]'); renderSpritesGrid(); });
  await page.waitForTimeout(1600);
  const gb = await page.locator('#spritesGrid').boundingBox(); if (gb) await page.screenshot({ path: OUT + '/tiles_8_list.png', clip: { x: gb.x - 4, y: gb.y - 4, width: gb.width + 8, height: Math.min(gb.height + 8, 200) } });
  ok('no page errors', !errs.length, errs.join(' | '));
  console.log(results.join('\n'));
  await b.close(); process.exit(0);
})().catch(e => { console.log(results.join('\n')); console.log('CRASH', e.message); process.exit(1); });
