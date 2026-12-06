/* G-Warp Desktop - tile sprites: reading maps made in Tiled from the disk (main process). Written by Claude, 5 Dec 2026.
   The page asks through preload.js (window.gwTiles). Rules:
   - a .tmx is read only from a folder the owner chose in the "Link a Tiled map" dialog on this PC (remembered in tile-folders.json);
   - with it come only the files that map names: its .tsx tilesets and their pictures (.png .jpg .gif .bmp .webp), 64 MB each at most;
   - the folders of those files are watched; a change is told to the page (once, 0.35 s after the last write), so saving in Tiled
     shows in G-Warp at once. Moving or deleting a picture is a change too (the page then draws the broken power line). */
const fs = require('fs');
const path = require('path');

const OK_EXT = /\.(tmx|tsx|png|jpe?g|gif|bmp|webp)$/i;
const MAX_FILE = 64 * 1024 * 1024, MAX_ALL = 400 * 1024 * 1024;
const isAbs = p => /^([a-z]:)?[\\/]/i.test(p);
const norm = p => { const o = []; for (const x of String(p).replace(/\\/g, '/').split('/')) { if (x === '..') { if (o.length && o[o.length - 1] !== '..') o.pop(); else o.push('..'); } else if (x && x !== '.') o.push(x); } return o.join('/'); };
const join = (dir, p) => isAbs(p) ? String(p).replace(/\\/g, '/') : norm((dir ? dir + '/' : '') + p);   // same keys as the page (gw-tiles.js)
const dirOf = p => { const i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); };
const unxml = s => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
const refs = (xml, tag) => { const out = [], re = new RegExp('<' + tag + '\\b[^>]*?\\bsource\\s*=\\s*"([^"]*)"', 'g'); let m; while ((m = re.exec(xml))) out.push(unxml(m[1])); return out; };
const same = (a, b) => process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;

module.exports = function setupTiles({ ipcMain, dialog, app, BrowserWindow }) {
  const ROOTS = path.join(app.getPath('userData'), 'tile-folders.json');
  let roots = []; try { roots = JSON.parse(fs.readFileSync(ROOTS, 'utf8')).filter(x => typeof x === 'string'); } catch (e) {}
  const saveRoots = () => { try { fs.writeFileSync(ROOTS, JSON.stringify(roots.slice(-200), null, 1)); } catch (e) {} };
  const inside = (root, p) => { const r = path.relative(root, p); return !!r && !r.startsWith('..') && !path.isAbsolute(r); };
  const allowed = p => roots.some(r => inside(r, p));
  const absOf = (mapDir, key) => isAbs(key) ? path.resolve(key) : path.join(mapDir, ...key.split('/'));

  // the .tmx, the .tsx files it names and every picture they name (keys are paths from the map's folder, with "/")
  async function readBundle(tmxPath, textOnly) {
    tmxPath = path.resolve(String(tmxPath || ''));
    if (!/\.tmx$/i.test(tmxPath)) return { ok: false, error: 'Only Tiled maps (.tmx) can be linked.' };
    if (!allowed(tmxPath)) return { ok: false, code: 'denied', error: 'This map is not in a folder you linked on this PC. Choose it again to make it live.' };
    let st; try { st = await fs.promises.stat(tmxPath); } catch (e) { return { ok: false, code: 'missing', error: 'The map file is not there any more: ' + tmxPath }; }
    if (!st.isFile() || st.size > MAX_FILE) return { ok: false, error: 'The map file is too big (64 MB at most).' };
    const dir = path.dirname(tmxPath), files = {}, missing = [], seen = new Set(); let total = st.size;
    const tmx = await fs.promises.readFile(tmxPath, 'utf8');
    const read = async (key, kind) => {
      if (!key || seen.has(key)) return; seen.add(key);
      const abs = absOf(dir, key);
      if (!OK_EXT.test(abs)) { missing.push(key); return; }
      try {
        const s2 = await fs.promises.stat(abs);
        if (!s2.isFile() || s2.size > MAX_FILE || total + s2.size > MAX_ALL) { missing.push(key); return; }
        total += s2.size;
        if (kind === 't') { const text = await fs.promises.readFile(abs, 'utf8'); files[key] = { k: 't', d: text, t: s2.mtimeMs }; for (const src of refs(text, 'image')) await read(join(dirOf(key), src), 'i'); }
        else if (textOnly) files[key] = { k: 'i', d: null, t: s2.mtimeMs };
        else files[key] = { k: 'i', d: new Uint8Array(await fs.promises.readFile(abs)), t: s2.mtimeMs };
      } catch (e) { missing.push(key); }
    };
    for (const src of refs(tmx, 'tileset')) await read(join('', src), 't');
    for (const src of refs(tmx, 'image')) await read(join('', src), 'i');
    return { ok: true, path: tmxPath, name: path.basename(tmxPath), tmx, files, missing, t: st.mtimeMs };
  }

  // watching: the folders of every file the map uses (Tiled saves by writing a new file, so the folder is watched, not the file)
  const watchers = new Map();
  async function rewatch(tmxPath, w) {
    const b = await readBundle(tmxPath, true).catch(() => null), dir = path.dirname(tmxPath);
    const names = [tmxPath]; if (b && b.ok) for (const k of Object.keys(b.files).concat(b.missing)) names.push(absOf(dir, k));
    w.names = names;
    const dirs = new Set(names.map(p => path.dirname(p)));
    for (const [d, fw] of w.dirs) if (!dirs.has(d)) { try { fw.close(); } catch (e) {} w.dirs.delete(d); }
    for (const d of dirs) {
      if (w.dirs.has(d) || !fs.existsSync(d)) continue;
      try {
        const fw = fs.watch(d, { persistent: false }, (ev, name) => { if (!name) return poke(tmxPath); const full = path.join(d, String(name)); if (w.names.some(n => same(n, full))) poke(tmxPath); });
        fw.on('error', () => {}); w.dirs.set(d, fw);
      } catch (e) {}
    }
  }
  function poke(tmxPath) {
    const w = watchers.get(tmxPath); if (!w) return;
    clearTimeout(w.timer);
    w.timer = setTimeout(async () => { try { await rewatch(tmxPath, w); } catch (e) {} for (const wc of w.wcs) if (!wc.isDestroyed()) wc.send('tiles:changed', tmxPath); }, 350);
  }
  function stop(tmxPath) { const w = watchers.get(tmxPath); if (!w) return; clearTimeout(w.timer); for (const fw of w.dirs.values()) { try { fw.close(); } catch (e) {} } watchers.delete(tmxPath); }
  async function watch(wc, tmxPath) {
    tmxPath = path.resolve(String(tmxPath || ''));
    if (!/\.tmx$/i.test(tmxPath) || !allowed(tmxPath)) return { ok: false, code: 'denied' };
    let w = watchers.get(tmxPath);
    if (!w) { w = { dirs: new Map(), names: [], wcs: new Set(), timer: null }; watchers.set(tmxPath, w); }
    if (!w.wcs.has(wc)) { w.wcs.add(wc); wc.once('destroyed', () => { w.wcs.delete(wc); if (!w.wcs.size) stop(tmxPath); }); }
    await rewatch(tmxPath, w);
    return { ok: true };
  }

  ipcMain.handle('tiles:pick', async e => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const r = await dialog.showOpenDialog(win, { title: 'Link a map made in Tiled', properties: ['openFile'], filters: [{ name: 'Tiled map', extensions: ['tmx'] }] });
    if (!r || r.canceled || !r.filePaths || !r.filePaths[0]) return { ok: false, canceled: true };
    const p = path.resolve(r.filePaths[0]);
    if (!allowed(p)) { roots.push(path.dirname(p)); saveRoots(); }
    return { ok: true, path: p };
  });
  ipcMain.handle('tiles:load', (e, p) => readBundle(p).catch(err => ({ ok: false, error: String(err && err.message || err) })));
  ipcMain.handle('tiles:watch', (e, p) => watch(e.sender, p).catch(err => ({ ok: false, error: String(err && err.message || err) })));
  ipcMain.handle('tiles:unwatch', (e, p) => { const k = path.resolve(String(p || '')), w = watchers.get(k); if (w) { w.wcs.delete(e.sender); if (!w.wcs.size) stop(k); } return true; });
  return { readBundle, allowed, roots: () => roots.slice() };
};
