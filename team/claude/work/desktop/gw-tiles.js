/* G-Warp Desktop - TILE SPRITES (beta). Written by Claude, 5 Dec 2026, for the owner ("make sure tile map is able to read the files
   from Tiled ... edit in the original app, hit save, G-Warp swaps automatically ... viewer mode first").

   A tile sprite shows a map made in Tiled (.tmx + its .tsx tilesets + pictures) instead of a costume:
   - the map is stored ONCE in the project (Engine.tileMaps, saved in .gb3 files) and read again from the disk whenever it changes;
   - each tile sprite picks which layers it shows and which of them are solid (touching), so one map can feed several sprites
     (floor, walls, details, doors) - the owner's "tile combiner";
   - it moves, turns, grows, hides and follows the camera exactly like a costume, so the game's camera scripts keep working;
   - only what is on screen is drawn (in 16 x 16 tile pieces), plus "ready past the edge" pieces made while there is time;
   - a picture that is missing on the disk is drawn as a broken power line in every tile it should fill, at any tile size;
   - not read (on purpose, owner): tile animations, object layers, properties ("code tiles").
   Loaded only by the desktop app (preload.js adds this file); the file access goes through window.gwTiles (preload -> main). */
(() => {
  'use strict';
  if (window.GW_TILES) return;
  const B = window.gwTiles || null;                       // desktop file bridge (null in a plain browser)
  const by = id => document.getElementById(id);
  const E = () => window.Engine;
  const G = () => window.GW;
  const toast = m => { try { G()?.toast?.(m); } catch {} };
  const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const DEG = Math.PI / 180, CH = 16;                     // CH: tiles per side of one drawn piece
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp' };
  const extOf = p => ((/\.([a-z0-9]+)$/i.exec(p) || [])[1] || '').toLowerCase();
  const baseName = p => String(p || '').split(/[\\/]/).pop();
  const isAbs = p => /^([a-z]:)?[\\/]/i.test(p);
  const norm = p => { const o = []; for (const x of String(p).replace(/\\/g, '/').split('/')) { if (x === '..') { if (o.length && o[o.length - 1] !== '..') o.pop(); else o.push('..'); } else if (x && x !== '.') o.push(x); } return o.join('/'); };
  const join = (dir, p) => isAbs(p) ? String(p).replace(/\\/g, '/') : norm((dir ? dir + '/' : '') + p);
  const dirOf = p => { const i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); };
  const samePath = (a, b) => !!a && !!b && String(a).replace(/\\/g, '/').toLowerCase() === String(b).replace(/\\/g, '/').toLowerCase();
  const toDataUrl = (bytes, mime) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(new Blob([bytes], { type: mime })); });
  let lastSet = null, quietLan = false;   // the Engine.tileMaps object last seen by sync() (a new one = another project)
  const maps = () => { const e = E(); if (!e) return {}; if (!e.tileMaps || typeof e.tileMaps !== 'object') { e.tileMaps = {}; if (!lastSet) lastSet = e.tileMaps; } return e.tileMaps; };
  const tileOf = s => (s && s.gwTileSprite) || null;
  const spr = () => { const e = E(); return e?.sprites?.[e.activeSpriteIndex] || null; };

  /* ================= 1. reading Tiled files ================= */
  const FH = 0x80000000, FV = 0x40000000, FD = 0x20000000, GID = 0x0fffffff;
  function xmlDoc(text, what) {
    const d = new DOMParser().parseFromString(String(text || ''), 'application/xml');
    if (d.querySelector('parsererror')) throw new Error(`${what} could not be read (not a Tiled file?)`);
    return d.documentElement;
  }
  const A = (el, k, d = '') => { const v = el.getAttribute(k); return v == null || v === '' ? d : v; };
  const N = (el, k, d = 0) => { const v = el.getAttribute(k), n = Number(v); return v == null || v === '' || !Number.isFinite(n) ? d : n; };
  const kids = (el, tag) => [...el.children].filter(c => c.tagName === tag);
  async function decodeData(el, count) {
    const enc = A(el, 'encoding'), comp = A(el, 'compression'), out = new Uint32Array(count);
    if (!enc) { kids(el, 'tile').forEach((t, i) => { if (i < count) out[i] = Number(A(t, 'gid', '0')) >>> 0; }); return out; }
    const text = el.textContent || '';
    if (enc === 'csv') { let i = 0; for (const v of text.split(',')) { if (i >= count) break; out[i++] = Number(v.trim()) >>> 0; } return out; }
    if (enc !== 'base64') throw new Error(`layer data in “${enc}” is not supported`);
    let bytes = Uint8Array.from(atob(text.replace(/\s+/g, '')), c => c.charCodeAt(0));
    if (comp === 'zlib' || comp === 'gzip') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream(comp === 'zlib' ? 'deflate' : 'gzip'))).arrayBuffer());
    else if (comp) throw new Error(`layer data packed with ${comp} is not supported yet (in Tiled: Map > Map Properties > Tile Layer Format: CSV)`);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let i = 0; i < count && i * 4 + 3 < bytes.length; i++) out[i] = dv.getUint32(i * 4, true);
    return out;
  }
  async function parseMap(rec) {
    const root = xmlDoc(rec.tmx, `“${rec.name || 'map'}”`);
    if (root.tagName !== 'map') throw new Error(`“${rec.name || 'map'}” is not a Tiled map (.tmx)`);
    const warn = [], tw = Math.max(1, N(root, 'tilewidth', 32)), th = Math.max(1, N(root, 'tileheight', 32));
    const orient = A(root, 'orientation', 'orthogonal'); if (orient !== 'orthogonal') warn.push(`${orient} maps are drawn as plain squares for now`);
    let W = Math.max(1, N(root, 'width', 1)), H = Math.max(1, N(root, 'height', 1)), X0 = 0, Y0 = 0;
    const infinite = A(root, 'infinite', '0') === '1';
    if (infinite) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; root.querySelectorAll('layer > data > chunk').forEach(k => { const x = N(k, 'x'), y = N(k, 'y'); a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x + N(k, 'width')); d = Math.max(d, y + N(k, 'height')); }); if (a < Infinity) { X0 = a; Y0 = b; W = c - a; H = d - b; } }
    // tilesets (embedded or .tsx files next to the map)
    const tilesets = [];
    for (const el of kids(root, 'tileset')) {
      const firstgid = N(el, 'firstgid', 1), src = A(el, 'source'); let ts = el, base = '', key = '';
      const dead = name => tilesets.push({ firstgid, name, missing: key, tw, th, columns: 1, count: 1, spacing: 0, margin: 0, ox: 0, oy: 0, image: '', tiles: new Map() });
      if (src) {
        key = join('', src); const f = rec.files?.[key];
        if (!f || f.k !== 't' || typeof f.d !== 'string') { dead(baseName(src).replace(/\.tsx$/i, '')); continue; }
        try { ts = xmlDoc(f.d, `“${baseName(src)}”`); } catch (e) { warn.push(e.message); dead(baseName(src)); continue; }
        base = dirOf(key);
      }
      const t = { firstgid, name: A(ts, 'name', baseName(src)), tw: N(ts, 'tilewidth', tw), th: N(ts, 'tileheight', th), spacing: N(ts, 'spacing'), margin: N(ts, 'margin'), columns: N(ts, 'columns', 0), count: N(ts, 'tilecount', 0), ox: 0, oy: 0, image: '', trans: '', iw: 0, ih: 0, tiles: new Map(), src: key };
      const off = kids(ts, 'tileoffset')[0]; if (off) { t.ox = N(off, 'x'); t.oy = N(off, 'y'); }
      const im = kids(ts, 'image')[0];
      if (im) { t.image = join(base, A(im, 'source')); t.trans = A(im, 'trans'); t.iw = N(im, 'width'); t.ih = N(im, 'height'); if (!t.columns) t.columns = Math.max(1, Math.floor(((t.iw || t.tw) - 2 * t.margin + t.spacing) / (t.tw + t.spacing))); }
      for (const tl of kids(ts, 'tile')) { const m2 = kids(tl, 'image')[0]; if (m2) t.tiles.set(N(tl, 'id'), { image: join(base, A(m2, 'source')), w: N(m2, 'width'), h: N(m2, 'height'), trans: A(m2, 'trans') }); }
      if (!t.columns) t.columns = 1;
      if (!t.count) t.count = t.image ? t.columns * Math.max(1, Math.floor(((t.ih || t.th) - 2 * t.margin + t.spacing) / (t.th + t.spacing))) : (t.tiles.size ? Math.max(...t.tiles.keys()) + 1 : 1);
      tilesets.push(t);
    }
    tilesets.sort((a, b) => a.firstgid - b.firstgid);
    const maxGid = Math.min(GID, tilesets.reduce((m, t) => Math.max(m, t.firstgid + t.count), 1));
    const tsIndex = new Int16Array(maxGid + 1).fill(-1);
    tilesets.forEach((t, i) => { for (let g = t.firstgid, e = Math.min(maxGid, t.firstgid + t.count - 1); g <= e; g++) tsIndex[g] = i; });
    let maxTw = tw, maxTh = th, maxOff = 0;
    tilesets.forEach(t => { maxTw = Math.max(maxTw, t.tw); maxTh = Math.max(maxTh, t.th); maxOff = Math.max(maxOff, Math.abs(t.ox), Math.abs(t.oy)); t.tiles.forEach(x => { maxTw = Math.max(maxTw, x.w); maxTh = Math.max(maxTh, x.h); }); });
    // layers: tile layers and groups (in the file's order = drawing order); objects and pictures are not read
    const layers = [], tree = []; let skipped = 0;
    const readData = async (el) => {
      if (!infinite) return decodeData(el, W * H);
      const out = new Uint32Array(W * H);
      for (const k of kids(el, 'chunk')) { const cw = N(k, 'width'), chh = N(k, 'height'), cx = N(k, 'x') - X0, cy = N(k, 'y') - Y0, d = await decodeData(k, cw * chh); for (let r = 0; r < chh; r++) for (let c = 0; c < cw; c++) { const x = cx + c, y = cy + r; if (x >= 0 && y >= 0 && x < W && y < H) out[y * W + x] = d[r * cw + c]; } }
      return out;
    };
    const walk = async (el, depth, vis, op, ox, oy, into, path) => {
      for (const c of el.children) {
        const tag = c.tagName; if (tag !== 'layer' && tag !== 'group') { if (tag === 'objectgroup' || tag === 'imagelayer') skipped++; continue; }
        const name = A(c, 'name', tag === 'group' ? 'group' : 'layer'), id = A(c, 'id');
        const L = { key: id ? 'id' + id : 'n' + path + '/' + name, id, name, depth, kind: tag === 'group' ? 'group' : 'tile', visible: vis && A(c, 'visible', '1') !== '0', opacity: op * Number(A(c, 'opacity', '1')), ox: ox + N(c, 'offsetx'), oy: oy + N(c, 'offsety'), data: null };
        maxOff = Math.max(maxOff, Math.abs(L.ox), Math.abs(L.oy));
        const node = { L, kids: [] }; into.push(node); layers.push(L);
        if (tag === 'layer') { const d = kids(c, 'data')[0]; try { L.data = d ? await readData(d) : new Uint32Array(W * H); } catch (e) { warn.push(`layer “${name}”: ${e.message}`); } }
        else await walk(c, depth + 1, L.visible, L.opacity, L.ox, L.oy, node.kids, path + '/' + name);
      }
    };
    await walk(root, 0, true, 1, 0, 0, tree, '');
    const pad = (a, b) => Math.ceil((a + maxOff) / b);
    return { w: W, h: H, tw, th, pxW: W * tw, pxH: H * th, orient, tilesets, tsIndex, layers, tree, skipped, warn, padC: pad(maxTw, tw), padR: pad(maxTh, th), tileLayers: layers.filter(l => l.kind === 'tile') };
  }

  /* ================= 2. pictures + the broken power line ================= */
  async function decodeImage(dataUrl, trans) {
    const blob = await (await fetch(dataUrl)).blob();
    let src = await createImageBitmap(blob);
    if (trans && /^#?[0-9a-f]{6}$/i.test(trans)) {   // Tiled's "transparent colour"
      const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height), v = parseInt(trans.replace('#', ''), 16), R = v >> 16 & 255, Gc = v >> 8 & 255, Bc = v & 255;
      for (let i = 0; i < d.data.length; i += 4) if (d.data[i] === R && d.data[i + 1] === Gc && d.data[i + 2] === Bc) d.data[i + 3] = 0;
      g.putImageData(d, 0, 0); src = c;
    }
    return { img: src, w: src.width, h: src.height, alpha: null };
  }
  function alphaOf(p) {
    if (p.alpha) return p.alpha;
    try { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(p.img, 0, 0); p.alpha = g.getImageData(0, 0, p.w, p.h).data; } catch { p.alpha = new Uint8ClampedArray(0); }
    return p.alpha;
  }
  /* Owner: "the default custom is a power line grid with a broken axle, no electricity, just broken or falling down, filled across every
     single one of those boxes". Drawn on a 32 x 32 plan and scaled, so it fits a 16, 32 or 64 px tile (or any other size). */
  const PH = new Map();
  function placeholder(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const k = w + 'x' + h; let c = PH.get(k); if (c) return c;
    c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), s = Math.min(w, h) / 32;
    g.fillStyle = '#191c29'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#30354b'; const lw = Math.max(1, Math.round(s)); g.lineWidth = lw; g.strokeRect(lw / 2, lw / 2, w - lw, h - lw);
    g.save(); g.translate((w - 32 * s) / 2, (h - 32 * s) / 2); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (pts, col, wd) => { g.strokeStyle = col; g.lineWidth = Math.max(wd, 1 / s); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
    line([3, 28.5, 29, 28.5], '#3b4057', 1.2);                                  // ground
    line([1.5, 7.5, 6, 9.6], '#6f778c', 1); line([6, 9.6, 7.4, 9.1], '#6f778c', 0.8); line([6, 9.6, 6.9, 11], '#6f778c', 0.8);   // cut wire, frayed
    line([10.5, 28.5, 18.5, 6.5], '#80613f', 2.6);                             // the pole, falling over
    line([12.4, 9.4, 18.9, 11.9], '#80613f', 1.7);                             // cross arm: the half still on the pole...
    line([19.8, 12.6, 22.6, 19.4], '#6e5236', 1.7);                            // ...and the snapped half hanging down
    g.fillStyle = '#9aa2b4'; [[12.6, 8.6], [17.8, 10.6]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 1.05, 0, 7); g.fill(); });   // insulators
    g.strokeStyle = '#737c91'; g.lineWidth = Math.max(0.9, 1 / s);
    g.beginPath(); g.moveTo(12.6, 9.4); g.quadraticCurveTo(22, 21, 31, 13); g.stroke();                   // dead wire, sagging
    g.beginPath(); g.moveTo(17.8, 11.4); g.quadraticCurveTo(23.5, 15, 24.2, 25.5); g.stroke();            // snapped wire, dangling
    line([24.2, 25.5, 25.4, 26.6], '#737c91', 0.8);
    g.restore(); PH.set(k, c); return c;
  }

  /* ================= 3. a map in memory (built from Engine.tileMaps, rebuilt when it changes) ================= */
  const RT = new Map();   // map id -> { v, model, imgs, prev, cache, px, link, err, missing }
  const rtOf = id => { let r = RT.get(id); if (!r) RT.set(id, r = { v: null, model: null, imgs: new Map(), prev: {}, cache: new Map(), px: 0, mini: null, link: '', err: '', missing: [] }); return r; };
  function clearChunks(rt) { rt.cache.clear(); rt.px = 0; rt.mini = null; }
  function build(id) {
    const rec = maps()[id], rt = rtOf(id); if (!rec || !rec.tmx) return Promise.resolve(rt);
    const want = rec.v || 0; if (rt.v === want && rt.model) return Promise.resolve(rt);
    if (rt.building) { rt.again = true; return rt.building; }
    rt.building = (async () => {
      try {
        const model = await parseMap(rec), need = new Map();
        model.tilesets.forEach(t => { if (t.image) need.set(t.image, t.trans); t.tiles.forEach(x => need.set(x.image, x.trans)); });
        const imgs = new Map();
        await Promise.all([...need].map(async ([key, trans]) => {
          const f = rec.files?.[key];
          if (!f || f.k !== 'i' || typeof f.d !== 'string') { imgs.set(key, null); return; }
          const old = rt.imgs.get(key); if (old && rt.prev[key] === f.d) { imgs.set(key, old); return; }
          try { imgs.set(key, await decodeImage(f.d, trans)); } catch { imgs.set(key, null); }
        }));
        rt.imgs = imgs; rt.prev = {}; need.forEach((_, k) => { rt.prev[k] = rec.files?.[k]?.d; });
        rt.model = model; rt.err = '';
        rt.missing = [...need.keys()].filter(k => !imgs.get(k)).concat(model.tilesets.filter(t => t.missing).map(t => t.missing));
        clearChunks(rt);
      } catch (e) { rt.err = String(e?.message || e); console.warn('[tile sprites]', e); }
      rt.v = want; rt.building = null;
      if (rt.again || (maps()[id]?.v || 0) !== want) { rt.again = false; build(id); }
      redraw(); return rt;
    })();
    return rt.building;
  }
  const ready = id => { const rt = RT.get(id); if (!rt || !rt.model) { if (maps()[id]) build(id); return null; } if ((maps()[id]?.v || 0) !== rt.v && !rt.building) build(id); return rt; };

  /* ================= 4. drawing ================= */
  function tileSrc(rt, gid) {
    const m = rt.model, i = gid < m.tsIndex.length ? m.tsIndex[gid] : -1; if (i < 0) return null;
    const t = m.tilesets[i], local = gid - t.firstgid;
    if (t.image) { const p = rt.imgs.get(t.image), col = local % t.columns, row = Math.floor(local / t.columns);
      return { p, t, sx: t.margin + col * (t.tw + t.spacing), sy: t.margin + row * (t.th + t.spacing), w: t.tw, h: t.th }; }
    const one = t.tiles.get(local); if (!one) return t.missing !== undefined ? { p: null, t, sx: 0, sy: 0, w: t.tw, h: t.th } : null;
    const p = rt.imgs.get(one.image); return { p, t, sx: 0, sy: 0, w: p ? p.w : (one.w || t.tw), h: p ? p.h : (one.h || t.th) };
  }
  // one tile, its bottom-left on the cell's bottom-left (Tiled's rule for orthogonal maps); flips from the top bits of the number
  function drawTile(g, rt, raw, x, y) {
    const gid = raw & GID, src = tileSrc(rt, gid); if (!src) return;
    const m = rt.model, dx = x + src.t.ox, dy = y + m.th - src.h + src.t.oy, w = src.w, h = src.h;
    const pic = src.p ? src.p.img : placeholder(w, h), sx = src.p ? src.sx : 0, sy = src.p ? src.sy : 0;
    if (!(raw & (FH | FV | FD))) { g.drawImage(pic, sx, sy, w, h, dx, dy, w, h); return; }
    g.save(); g.translate(dx + w / 2, dy + h / 2);
    if (raw & FV) g.scale(1, -1); if (raw & FH) g.scale(-1, 1); if (raw & FD) g.transform(0, 1, 1, 0, 0, 0);
    g.drawImage(pic, sx, sy, w, h, -w / 2, -h / 2, w, h); g.restore();
  }
  const shownLayers = (s, rt) => { const T = tileOf(s), on = T.layers || {}; return rt.model.tileLayers.filter(L => L.data && (on[L.key]?.show ?? L.visible)); };
  const cfgOf = list => list.map(l => l.key).join('|');
  let BUDGET = 40e6;   // pixels kept in ready pieces (about 160 MB)
  function piece(rt, list, cfg, k, cx, cy, deadline) {
    const key = cfg + '|' + k + '|' + cx + '|' + cy, c0 = rt.cache.get(key);
    if (c0) { rt.cache.delete(key); rt.cache.set(key, c0); return c0; }
    if (deadline && performance.now() > deadline) return null;
    const m = rt.model, lod = 1 / (1 << k), pw = CH * m.tw, ph = CH * m.th;
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(pw * lod)); c.height = Math.max(1, Math.ceil(ph * lod));
    const g = c.getContext('2d'); g.imageSmoothingEnabled = k > 0; g.scale(c.width / pw, c.height / ph); g.translate(-cx * pw, -cy * ph);
    g.beginPath(); g.rect(cx * pw, cy * ph, pw, ph); g.clip();
    const c0x = Math.max(0, cx * CH - m.padC), c1x = Math.min(m.w, (cx + 1) * CH + m.padC), r0 = Math.max(0, cy * CH - m.padR), r1 = Math.min(m.h, (cy + 1) * CH + m.padR);
    for (const L of list) { g.globalAlpha = Math.max(0, Math.min(1, L.opacity)); const d = L.data;
      for (let r = r0; r < r1; r++) { const row = r * m.w; for (let q = c0x; q < c1x; q++) { const raw = d[row + q]; if (raw) drawTile(g, rt, raw, q * m.tw + L.ox, r * m.th + L.oy); } } }
    rt.cache.set(key, c); rt.px += c.width * c.height;
    for (const [kk, cc] of rt.cache) { if (rt.px <= BUDGET) break; rt.cache.delete(kk); rt.px -= cc.width * cc.height; }
    return c;
  }
  // a small picture with one pixel per tile, for a far-away view (made from each tile's average colour)
  function mini(rt, list, cfg) {
    if (rt.mini && rt.mini.cfg === cfg) return rt.mini.c;
    const m = rt.model;
    if (!m.avg) { m.avg = new Uint32Array(m.tsIndex.length);
      m.tilesets.forEach(t => {
        const put = (gid, r, g2, b, a) => { if (gid < m.avg.length) m.avg[gid] = ((a & 255) << 24 | (b & 255) << 16 | (g2 & 255) << 8 | (r & 255)) >>> 0; };
        const p = t.image ? rt.imgs.get(t.image) : null;
        if (t.image && p) { const rows = Math.max(1, Math.ceil(t.count / t.columns)), cv = document.createElement('canvas'); cv.width = t.columns; cv.height = rows; const g = cv.getContext('2d', { willReadFrequently: true });
          g.drawImage(p.img, t.margin, t.margin, t.columns * (t.tw + t.spacing), rows * (t.th + t.spacing), 0, 0, t.columns, rows); const d = g.getImageData(0, 0, t.columns, rows).data;
          for (let i = 0; i < t.count; i++) put(t.firstgid + i, d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3]); }
        else if (!t.image && t.tiles.size) t.tiles.forEach((x, id) => { const q = rt.imgs.get(x.image); if (!q) return put(t.firstgid + id, 70, 64, 58, 255); const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(q.img, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; put(t.firstgid + id, d[0], d[1], d[2], d[3]); });
        else for (let i = 0; i < t.count; i++) put(t.firstgid + i, 60, 52, 44, 255);   // missing picture: the placeholder's brown-grey
      }); }
    const step = Math.max(1, Math.ceil(Math.sqrt(m.w * m.h / 4e6))), W = Math.ceil(m.w / step), H = Math.ceil(m.h / step);
    const img = new ImageData(W, H), d = img.data;
    for (const L of list) { const a0 = Math.max(0, Math.min(1, L.opacity));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const raw = L.data[(y * step) * m.w + x * step]; if (!raw) continue; const v = m.avg[raw & GID] || 0; const a = ((v >>> 24) / 255) * a0; if (!a) continue;
        const i = (y * W + x) * 4; d[i] = d[i] + ((v & 255) - d[i]) * a; d[i + 1] = d[i + 1] + ((v >> 8 & 255) - d[i + 1]) * a; d[i + 2] = d[i + 2] + ((v >> 16 & 255) - d[i + 2]) * a; d[i + 3] = Math.max(d[i + 3], a * 255); } }
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(img, 0, 0); rt.mini = { cfg, c }; return c;
  }
  const AREA = { stage: [480, 360], '720p': [1280, 720], '1080p': [1920, 1080], '1440p': [2560, 1440], '4k': [3840, 2160] };
  // draw the map in map pixels (0,0 = its top-left) with whatever transform the canvas has; only the pieces on screen
  function drawMap(g, rt, s, opt) {
    const m = rt.model, list = shownLayers(s, rt), cfg = cfgOf(list); if (!list.length) return false;
    const tf = g.getTransform(), sc = Math.sqrt(Math.abs(tf.a * tf.d - tf.b * tf.c)) || 1, inv = tf.inverse(), cw = g.canvas.width, chh = g.canvas.height;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [px, py] of [[0, 0], [cw, 0], [0, chh], [cw, chh]]) { const p = inv.transformPoint({ x: px, y: py }); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    g.save();
    if (sc < 0.125 / Math.max(1, 32 / m.tw)) {   // far away: one pixel per tile
      g.imageSmoothingEnabled = sc * m.tw < 2; g.drawImage(mini(rt, list, cfg), 0, 0, m.pxW, m.pxH); g.restore(); return false;
    }
    const k = Math.max(0, Math.min(3, Math.floor(-Math.log2(Math.min(1, sc * 1.33))))), pw = CH * m.tw, ph = CH * m.th, nX = Math.ceil(m.w / CH), nY = Math.ceil(m.h / CH);
    g.imageSmoothingEnabled = !(k === 0 && sc >= 1); const eps = 1 / sc;
    const cx0 = Math.max(0, Math.floor(x0 / pw)), cx1 = Math.min(nX - 1, Math.floor(x1 / pw)), cy0 = Math.max(0, Math.floor(y0 / ph)), cy1 = Math.min(nY - 1, Math.floor(y1 / ph));
    let waiting = false;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { const c = piece(rt, list, cfg, k, cx, cy, opt.deadline); if (c) g.drawImage(c, cx * pw, cy * ph, pw + eps, ph + eps); else waiting = true; }
    g.restore();
    // "ready past the edge": make one more piece around the view each frame (the render area and the extra tiles from the settings)
    if (!waiting && opt.warm) { const T = tileOf(s), v = T.view || {}, ar = AREA[v.area || '1080p'] || AREA['1080p'], ah = Math.max(0, Number(v.ahead ?? 2)) * Math.max(m.tw, m.th);
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, hw = Math.max(x1 - x0, ar[0] / sc) / 2 + ah, hh = Math.max(y1 - y0, ar[1] / sc) / 2 + ah;
      const a0 = Math.max(0, Math.floor((mx - hw) / pw)), a1 = Math.min(nX - 1, Math.floor((mx + hw) / pw)), b0 = Math.max(0, Math.floor((my - hh) / ph)), b1 = Math.min(nY - 1, Math.floor((my + hh) / ph));
      let made = 0; const t0 = performance.now();
      for (let cy = b0; cy <= b1 && made < 1; cy++) for (let cx = a0; cx <= a1 && made < 1; cx++) { if (rt.cache.has(cfg + '|' + k + '|' + cx + '|' + cy)) continue; if (performance.now() - t0 > 3) break; piece(rt, list, cfg, k, cx, cy, 0); made++; } }
    return waiting;
  }
  // which map pixel sits on the sprite's position: the costume's centre when it was turned into a tile sprite (so a map that
  // replaces a picture of the same map lines up), the map's middle, its top-left corner, or numbers typed in
  const anchorOf = (s, m) => { const T = tileOf(s); if (T.anchor === 'topleft') return { x: 0, y: 0 }; if (T.anchor === 'custom') return { x: Number(T.rc?.x) || 0, y: Number(T.rc?.y) || 0 }; return { x: m.pxW / 2, y: m.pxH / 2 }; };
  function drawOnStage(ctx, s) {
    const T = tileOf(s); if (!T || !T.map || !maps()[T.map]) return false;
    const rt = ready(T.map); if (!rt) return false;   // still reading: the costume shows meanwhile
    const a = anchorOf(s, rt.model); ctx.translate(-a.x, -a.y); drawMap(ctx, rt, s, { warm: true }); return true;
  }

  /* ================= 5. touching, size and edges (like a costume as big as the map) ================= */
  const angleOf = s => (s.rotationStyle || 'all around') === 'all around' ? (s.direction - 90) * DEG : 0;
  const flipped = s => s.rotationStyle === 'left-right' && ((((s.direction % 360) + 360) % 360) > 180);
  function toMap(s, rt, x, y) {   // stage point (y up) -> map pixel
    const sc = Math.max(0.0001, (s.size || 100) / 100), a = angleOf(s); let dx = (x - s.x) / sc, dy = (s.y - y) / sc;
    if (a) { const c = Math.cos(-a), n = Math.sin(-a); [dx, dy] = [dx * c - dy * n, dx * n + dy * c]; }
    if (flipped(s)) dx = -dx; const o = anchorOf(s, rt.model); return { x: dx + o.x, y: dy + o.y };
  }
  function toStage(s, rt, px, py) {
    const sc = (s.size || 100) / 100, a = angleOf(s), o = anchorOf(s, rt.model); let u = (px - o.x) * (flipped(s) ? -1 : 1) * sc, v = (py - o.y) * sc;
    const c = Math.cos(a), n = Math.sin(a); return { x: s.x + u * c - v * n, y: s.y - (u * n + v * c) };
  }
  // is there a drawn (not see-through) tile pixel at this map pixel, in these layers?
  function hit(rt, list, px, py) {
    const m = rt.model;
    for (let li = list.length - 1; li >= 0; li--) { const L = list[li], c0 = Math.floor((px - L.ox) / m.tw), r0 = Math.floor((py - L.oy) / m.th);
      for (let r = r0; r <= r0 + m.padR; r++) for (let c = c0 - m.padC; c <= c0; c++) {
        if (c < 0 || r < 0 || c >= m.w || r >= m.h) continue; const raw = L.data[r * m.w + c]; if (!raw) continue;
        const src = tileSrc(rt, raw & GID); if (!src) continue;
        const dx = c * m.tw + L.ox + src.t.ox, dy = r * m.th + L.oy + m.th - src.h + src.t.oy; let u = px - dx, v = py - dy;
        if (u < 0 || v < 0 || u >= src.w || v >= src.h) continue;
        if (!src.p) return true;   // the broken power line fills its box
        if (raw & FD) { if (raw & FV) u = src.w - 1 - u; if (raw & FH) v = src.h - 1 - v; [u, v] = [v, u]; } else { if (raw & FH) u = src.w - 1 - u; if (raw & FV) v = src.h - 1 - v; }
        const al = alphaOf(src.p), X = Math.floor(src.sx + u), Y = Math.floor(src.sy + v); if (!al.length) return true;
        if (X >= 0 && Y >= 0 && X < src.p.w && Y < src.p.h && al[(Y * src.p.w + X) * 4 + 3] > 8) return true;
      } }
    return false;
  }
  const solidLayers = (s, rt) => { const on = tileOf(s).layers || {}; return shownLayers(s, rt).filter(L => on[L.key]?.solid !== false); };
  const live = s => { const T = tileOf(s); if (!T || !T.map || !maps()[T.map]) return null; return ready(T.map); };
  function wrapGeometry() {
    const g = G(); if (!g || !g.spriteHasPoint || !g.spriteBounds || g.__gwTilesGeo) return !!g?.__gwTilesGeo;
    g.__gwTilesGeo = true;
    const has = g.spriteHasPoint, bounds = g.spriteBounds, tight = g.tightBounds, onScreen = g.onScreen;
    g.spriteHasPoint = (s, x, y) => { const rt = live(s); if (!rt) return has(s, x, y); if (!s.visible) return false; const p = toMap(s, rt, x, y); return hit(rt, solidLayers(s, rt), p.x, p.y); };
    g.spriteBounds = s => { const rt = live(s); if (!rt) return bounds(s); const m = rt.model; let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
      for (const [px, py] of [[0, 0], [m.pxW, 0], [0, m.pxH], [m.pxW, m.pxH]]) { const p = toStage(s, rt, px, py); l = Math.min(l, p.x); r = Math.max(r, p.x); b = Math.min(b, p.y); t = Math.max(t, p.y); }
      return { left: l, right: r, bottom: b, top: t }; };
    if (tight) g.tightBounds = s => live(s) ? g.spriteBounds(s) : tight(s);
    if (onScreen) g.onScreen = s => live(s) ? true : onScreen(s);
    // G-Warp's fast "touching" reads costumes directly: with a tile sprite on either side, sample the overlap with the two
    // questions above instead (costume pixel and drawn tile pixel)
    const both = (a, b) => { if (!a || !b || a === b || !a.visible || !b.visible) return false; const A2 = g.spriteBounds(a), B2 = g.spriteBounds(b);
      const l = Math.max(A2.left, B2.left), r = Math.min(A2.right, B2.right), bo = Math.max(A2.bottom, B2.bottom), t = Math.min(A2.top, B2.top); if (l > r || bo > t) return false;
      const [p, q] = live(a) && !live(b) ? [b, a] : [a, b], step = Math.max(1, Math.sqrt(((r - l) * (t - bo)) / 900));
      for (let y = bo + step / 2; y <= t; y += step) for (let x = l + step / 2; x <= r; x += step) if (g.spriteHasPoint(p, x, y) && g.spriteHasPoint(q, x, y)) return true;
      return false; };
    for (const k of ['spritesTouch', 'hitTest']) { const base = g[k]; if (typeof base === 'function') g[k] = (a, b) => (live(a) || live(b)) ? both(a, b) : base(a, b); }
    g.drawTileSprite = drawOnStage;
    return true;
  }

  /* ================= 6. the link to the files on this PC (live) ================= */
  const watching = new Set();
  async function readDisk(id, quiet) {
    const rec = maps()[id], rt = rtOf(id); if (!B || !rec?.path) return false;
    rt.link = 'reading'; paneSoon();
    const r = await B.load(rec.path).catch(e => ({ ok: false, error: String(e?.message || e) }));
    if (maps()[id] !== rec) return false;   // the project changed meanwhile
    if (!r?.ok) { rt.link = r?.code === 'denied' ? 'denied' : r?.code === 'missing' ? 'gone' : 'error'; rt.err2 = r?.error || ''; paneSoon(); return false; }
    const files = {};
    for (const [k, f] of Object.entries(r.files || {})) files[k] = f.k === 'i' ? { k: 'i', d: typeof f.d === 'string' ? f.d : await toDataUrl(f.d, MIME[extOf(k)] || 'application/octet-stream') } : { k: 't', d: String(f.d) };
    const changed = rec.tmx !== r.tmx || JSON.stringify(Object.keys(files).sort()) !== JSON.stringify(Object.keys(rec.files || {}).sort()) || Object.keys(files).some(k => rec.files?.[k]?.d !== files[k].d);
    rec.name = r.name || rec.name; rt.link = 'live'; rt.err2 = '';
    if (changed) { rec.tmx = r.tmx; rec.files = files; rec.v = Date.now(); await build(id); if (!quiet) toast(`“${rec.name}” updated from Tiled`); }
    paneSoon(); return true;
  }
  async function watch(id) { const p = maps()[id]?.path; if (!B || !p || watching.has(p)) return; watching.add(p); try { await B.watch(p); } catch { watching.delete(p); } }
  if (B && B.onChange) B.onChange(p => { for (const id of Object.keys(maps())) if (samePath(maps()[id].path, p)) readDisk(id); });
  async function linkFile(s, path) {
    const M = maps(); let id = Object.keys(M).find(k => samePath(M[k].path, path)), fresh = false;
    if (!id) { id = 'map' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); M[id] = { id, name: baseName(path), path, tmx: '', files: {}, v: 0 }; fresh = true; }
    const T = tileOf(s) || make(s, true); T.map = id; T.layers = T.layers || {}; T.view = T.view || {}; T.view.z = 0;
    paneSoon(true);
    const ok = await readDisk(id, true);
    if (!ok && fresh) { delete M[id]; T.map = null; toast(`The map could not be read: ${rtOf(id).err2 || 'unknown error'}`); paneSoon(true); return; }
    watch(id); afterChange(s); paneSoon(true);
    const rt = RT.get(id); if (rt?.err) toast(`The map has a problem: ${rt.err}`);
  }
  async function pickFile(s) {
    if (!B) { toast('Linking a Tiled map needs G-Warp Desktop.'); return; }
    const r = await B.pick().catch(e => ({ ok: false, error: String(e?.message || e) })); if (!r?.ok) { if (r?.error) toast(r.error); return; }
    await linkFile(s, r.path);
  }
  // project opened / restored / joined: draw the saved copy at once, then read the files again (live)
  function sync() {
    const e = E(); if (!e) return; const M = e.tileMaps || null;
    if (M !== lastSet) { lastSet = M;
      for (const k of [...RT.keys()]) if (!M || !M[k]) RT.delete(k);
      for (const id of Object.keys(M || {})) { RT.delete(id); build(id); if (!quietLan) readDisk(id, true).then(ok => { if (ok) watch(id); }); }
      quietLan = false; redraw(); paneSoon(true); return; }
    for (const id of Object.keys(M || {})) { const rt = RT.get(id); if (!rt || (rt.v !== (M[id].v || 0) && !rt.building)) build(id); }
  }

  /* ================= 7. turning a sprite into a tile sprite and back ================= */
  function make(s, quiet) {
    if (!s) return null;
    if (!s.gwTileSprite) s.gwTileSprite = { on: true, made: new Date().toISOString() };
    const T = s.gwTileSprite; T.on = true; T.layers = T.layers || {}; T.view = T.view || {};
    if (!T.anchor) { const c = s.costumes?.[s.activeCostume]; let blank = true; try { blank = window.GW_COSTABS?.isBlankCostume ? GW_COSTABS.isBlankCostume(c) : !c; } catch {}
      if (!blank && c?.rc) { T.anchor = 'custom'; T.rc = { x: Math.round(Number(c.rc.x) || 0), y: Math.round(Number(c.rc.y) || 0) }; } else T.anchor = 'center'; }
    if (!quiet) { afterChange(s); toast(`“${s.name}” is now a tile sprite. Link a map from Tiled in the Tiles tab.`); }
    return T;
  }
  function unmake(s) { if (!s?.gwTileSprite) return; delete s.gwTileSprite; afterChange(s); toast(`“${s.name}” is a normal sprite again: its costume is back.`); }
  function afterChange() { try { window.renderStage?.(); } catch {} redraw(); paneSoon(true); markBody(); }
  function menuItems(idx, item) {
    const s = E()?.sprites?.[idx]; if (!s || s.isClone || s.stageProxy) return;
    const open = () => { E().activeSpriteIndex = idx; try { window.renderSpritesGrid?.(); window.updatePropertyInputs?.(); window.switchMainTabV15?.('costumes'); } catch {} };
    if (tileOf(s)) item('tile sprite: show the map', () => { open(); window.GW_COSTABS?.choose?.('tiles'); });
    if (tileOf(s)) item('turn into a normal sprite', () => { open(); window.GW_COSTABS?.unTile?.(s); });
    else item('turn into a tile sprite', () => { open(); window.GW_COSTABS?.makeTile?.(s); });
  }

  /* ================= 8. the Tiles tab: map viewer + layers + settings ================= */
  const V = { tp: null, root: null, cv: null, g: null, s: null, raf: 0, sig: '', drag: null, hover: null, ro: null, pos: '' };
  function css() {
    if (by('gwTilesCss')) return; const st = document.createElement('style'); st.id = 'gwTilesCss';
    st.textContent = `
#gwTilesPane.gwt-on{padding:0;align-items:stretch;border:0;background:none;min-height:0;height:calc(100% - 50px);box-sizing:border-box}
.gwt-wrap{display:grid;grid-template-columns:minmax(0,1fr) 272px;grid-template-rows:minmax(0,1fr);gap:10px;width:100%;height:100%;min-height:0}
.gwt-view{position:relative;min-height:0;border:1px solid var(--gw7-line,#262a45);border-radius:14px;overflow:hidden;background:#0a0c16}
.gwt-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;touch-action:none}
.gwt-view canvas.drag{cursor:grabbing}
.gwt-hud{position:absolute;left:10px;bottom:10px;padding:5px 9px;border-radius:8px;background:rgba(10,12,22,.82);color:#cbd5e1;font:600 11px system-ui;pointer-events:none;white-space:nowrap}
.gwt-hud:empty{display:none}
.gwt-zoom{position:absolute;right:10px;bottom:10px;display:flex;gap:4px;align-items:center;padding:4px;border-radius:10px;background:rgba(10,12,22,.82)}
.gwt-zoom button{height:26px;min-width:26px;padding:0 8px;border:1px solid #2b2f55;border-radius:7px;background:#14162a;color:#e2e8f0;font:700 12px system-ui;cursor:pointer}
.gwt-zoom button:hover{background:#1d2040}.gwt-zoom b{min-width:46px;text-align:center;color:#cbd5e1;font:700 11px system-ui}
.gwt-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px}
.gwt-empty[hidden],.gwt-zoom[hidden]{display:none!important}
.gwt-empty .gwt-card{max-width:420px}
.gwt-side{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.gwt-card{padding:12px;border:1px solid #262a45;border-radius:12px;background:#11132a}
.gwt-card h4{margin:0 0 8px;font:800 12px system-ui;color:#e2e8f0;display:flex;align-items:center;gap:7px}
.gwt-card h4 small{margin-left:auto;font-weight:600;color:#64748b}
.gwt-card p{margin:4px 0;color:#94a3b8;font:500 11.5px/1.45 system-ui}
.gwt-file{display:flex;gap:9px;align-items:flex-start}
.gwt-file i{color:#86efac;margin-top:2px}.gwt-file b{display:block;color:#f1f5f9;font:800 12.5px system-ui;word-break:break-word}
.gwt-file small{display:block;color:#64748b;font:500 10.5px system-ui;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:200px}
.gwt-status{display:flex;gap:7px;align-items:flex-start;margin:9px 0 4px;color:#cbd5e1;font:600 11.5px/1.4 system-ui}
.gwt-status .dot{flex:0 0 8px;height:8px;margin-top:4px;border-radius:50%;background:#64748b}
.gwt-status.live .dot{background:#4ade80}.gwt-status.copy .dot,.gwt-status.denied .dot{background:#fbbf24}.gwt-status.error .dot{background:#f87171}.gwt-status.reading .dot{background:#a78bfa}
.gwt-meta{color:#94a3b8;font:600 11px system-ui}
.gwt-miss{margin-top:6px;padding:7px 8px;border-radius:8px;background:#1d1a14;color:#fde68a;font:600 11px/1.45 system-ui}
.gwt-miss span{display:block;color:#cbb98a;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gwt-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.gwt-btn{height:30px;padding:0 11px;border:1px solid #2f3358;border-radius:8px;background:#181b35;color:#e2e8f0;font:700 11.5px system-ui;cursor:pointer}
.gwt-btn:hover:not(:disabled){background:#21254a}.gwt-btn.primary{background:#6d4bd3;border-color:#8b5cf6;color:#fff}.gwt-btn:disabled{opacity:.45;cursor:not-allowed}
.gwt-layers{display:flex;flex-direction:column;gap:2px}
.gwt-layer,.gwt-group{display:flex;align-items:center;gap:6px;min-height:28px;padding:2px 4px 2px calc(4px + var(--d,0) * 14px);border-radius:7px}
.gwt-layer:hover{background:#171a33}
.gwt-layer label{display:flex;align-items:center;gap:7px;flex:1;min-width:0;color:#e2e8f0;font:600 11.5px system-ui;cursor:pointer}
.gwt-layer label span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gwt-layer.off label{color:#7c8499}
.gwt-group{color:#a5b4fc;font:700 11px system-ui}.gwt-group small{color:#64748b;font-weight:500}
.gwt-role{flex:0 0 auto;height:22px;padding:0 8px;border:1px solid #2f3358;border-radius:99px;background:transparent;color:#94a3b8;font:700 10px system-ui;cursor:pointer}
.gwt-role.on{border-color:#3f6f55;background:#15291f;color:#86efac}
.gwt-set{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:7px 0;color:#cbd5e1;font:600 11.5px system-ui}
.gwt-set select{max-width:150px;height:28px;padding:0 6px;border:1px solid #2f3358;border-radius:7px;background:#0d0f1f;color:#e2e8f0;font:600 11.5px system-ui}
.gwt-num{width:64px;height:26px;padding:0 6px;border:1px solid #2f3358;border-radius:7px;background:#0d0f1f;color:#e2e8f0;font:600 11.5px system-ui}
.gwt-chk{display:flex;align-items:center;gap:7px;margin:6px 0;color:#cbd5e1;font:600 11.5px system-ui;cursor:pointer}
.gwt-card input[type=checkbox]{accent-color:#8b5cf6;width:14px;height:14px}
.gwt-note,#gwTilesPane .gwt-note{margin:6px 0 0;color:#64748b;font:500 11px/1.45 system-ui}
#gwTilesPane .gwt-card p:not(.gwt-note){margin:4px 0;color:#94a3b8;font:500 11.5px/1.45 system-ui}
.gwt-make{max-width:520px;margin:0 auto;padding:22px;border:1px solid #2b2f55;border-radius:14px;background:#11132a}
.gwt-make h3{margin:0 0 8px;color:#fff;font:900 16px system-ui;display:flex;gap:9px;align-items:center}.gwt-make h3 i{color:#86efac}
.gwt-make p{margin:6px 0;color:#cbd5e1;font:500 13px/1.5 system-ui}
.gwt-make svg{display:block;width:100%;height:auto;margin:14px 0;border-radius:10px}
.gwt-blocks-h{color:#93c5fd}
body:not(.gwt-has-tiles) #gwtBlocks{display:none}
#spritesGrid > div.gwt-card{position:relative}
#spritesGrid > div.gwt-card::after{content:"";position:absolute;top:5px;left:5px;width:13px;height:13px;border-radius:4px;background:#13261c url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9'%3E%3Cpath d='M.5 3h8M.5 6h8M3 .5v8M6 .5v8' stroke='%2386efac' stroke-width='1'/%3E%3C/svg%3E") center/9px no-repeat;box-shadow:0 0 0 1px #2f6b49}
.gwt-btn:focus-visible,.gwt-role:focus-visible,.gwt-zoom button:focus-visible,.gwt-card select:focus-visible,.gwt-num:focus-visible{outline:2px solid #a78bfa;outline-offset:2px}
@media (max-width:1100px){.gwt-wrap{grid-template-columns:1fr;grid-template-rows:minmax(300px,1fr) auto;overflow:auto}.gwt-side{overflow:visible}}`;
    document.head.appendChild(st);
  }
  function render(tp, s) {
    css(); V.tp = tp;
    if (!tileOf(s)) { tp.classList.remove('gwt-on'); V.s = null; V.sig = 'make:' + s?.name;
      tp.innerHTML = `<div class="gwt-make"><h3><i class="fa-solid fa-border-all" aria-hidden="true"></i>Tile sprite</h3>
        <p>A tile sprite shows a map made in <b>Tiled</b> (.tmx). It stays linked to the file: save the map in Tiled and it changes here at once.</p>
        ${makeArt()}
        <p>Pick which layers this sprite shows. The map moves, turns and grows like a costume, so your camera scripts keep working.</p>
        <div class="gwt-btns"><button type="button" class="gwt-btn primary" data-act="make">Turn “${esc(s?.name || 'sprite')}” into a tile sprite</button></div>
        <p class="gwt-note">Its costumes stay. A project with tile sprites is saved as a .gb3 file, which only G-Warp opens.</p></div>`;
      tp.onclick = e => { if (e.target.closest('[data-act="make"]')) window.GW_COSTABS?.makeTile?.(s); };
      return; }
    tp.classList.add('gwt-on');
    if (V.s !== s || !V.root || !tp.contains(V.root)) {
      V.s = s; tp.onclick = null;
      tp.innerHTML = `<div class="gwt-wrap"><div class="gwt-view"><canvas aria-label="Map viewer: scroll to move, Ctrl + scroll to zoom, drag with the middle button to move"></canvas><div class="gwt-hud"></div><div class="gwt-zoom" hidden><button type="button" data-act="zout" title="Zoom out (Ctrl + scroll)">−</button><b>100%</b><button type="button" data-act="zin" title="Zoom in (Ctrl + scroll)">+</button><button type="button" data-act="fit" title="Show the whole map">Fit</button><button type="button" data-act="one" title="One map pixel = one screen pixel">1:1</button></div><div class="gwt-empty" hidden></div></div><div class="gwt-side"></div></div>`;
      V.root = tp.firstElementChild; V.cv = V.root.querySelector('canvas'); V.g = V.cv.getContext('2d'); V.sig = '';
      wireViewer();
      if (V.ro) V.ro.disconnect(); V.ro = new ResizeObserver(() => paint(true)); V.ro.observe(V.cv);
    }
    side(true); paint(true);
  }
  function makeArt() {   // a small picture of the idea: a map in tiles with a linked file
    const cells = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 14; x++) { const wall = y === 0 || y === 5 || x === 0 || x === 13 || (x === 6 && y !== 3); cells.push(`<rect x="${8 + x * 24}" y="${8 + y * 24}" width="22" height="22" rx="3" fill="${wall ? '#4b4f72' : (x + y) % 2 ? '#1f2a3a' : '#22303f'}"/>`); }
    return `<svg viewBox="0 0 360 160" role="img" aria-label="A map made of tiles"><rect width="360" height="160" fill="#0d0f1f"/>${cells.join('')}<rect x="258" y="104" width="94" height="44" rx="8" fill="#151936" stroke="#3a3f6a"/><text x="270" y="122" fill="#e2e8f0" font-size="11" font-weight="700" font-family="system-ui">map.tmx</text><circle cx="274" cy="136" r="3.5" fill="#4ade80"/><text x="282" y="140" fill="#94a3b8" font-size="10" font-family="system-ui">live</text></svg>`;
  }
  const shortDir = p => { const sep = String(p).includes('\\') ? '\\' : '/', parts = String(p).split(/[\\/]/).filter(Boolean); parts.pop(); return parts.length > 2 ? '…' + sep + parts.slice(-2).join(sep) : parts.join(sep); };
  /* 7 Dec (owner's error report 01:02: "Show the costume again" left the viewer on a sprite that is no longer a tile sprite, and this threw 5 times a second) */
  const viewOf = s => { const T = tileOf(s); if (!T) return { grid: false, frame: false, area: '1080p', ahead: 2, z: 1, x: 0, y: 0 }; T.view = T.view || {}; const v = T.view; if (v.grid === undefined) v.grid = true; if (v.frame === undefined) v.frame = true; if (!v.area) v.area = '1080p'; if (v.ahead === undefined) v.ahead = 2; return v; };
  function statusOf(s) {
    const T = tileOf(s), rec = T?.map && maps()[T.map], rt = rec && RT.get(T.map);
    if (!rec) return null;
    if (rt?.link === 'reading' && !rt?.model) return ['reading', 'Reading the map…'];
    if (rt?.err && !rt?.model) return ['error', rt.err];
    if (!B) return ['copy', 'Saved copy (open the project in G-Warp Desktop to keep it live)'];
    if (rt?.link === 'live' || rt?.link === 'reading') return ['live', 'Live: save the map in Tiled and it changes here'];
    if (rt?.link === 'gone') return ['copy', 'The map file is not there any more. Showing the copy saved in the project.'];
    if (rt?.link === 'denied') return ['denied', 'Showing the copy saved in the project. Choose the map again to make it live on this PC.'];
    if (rt?.link === 'error') return ['error', rt.err2 || 'The map could not be read.'];
    return ['reading', 'Reading the map…'];
  }
  function layerRows(s, rt) {
    const on = tileOf(s).layers || {}, out = [];
    const walk = (nodes, d) => { for (let i = nodes.length - 1; i >= 0; i--) { const { L, kids: k } = nodes[i];
      if (L.kind === 'group') { out.push(`<div class="gwt-group" style="--d:${d}"><i class="fa-solid fa-folder" aria-hidden="true"></i>${esc(L.name)}${k.length ? '' : ' <small>(empty)</small>'}</div>`); walk(k, d + 1); continue; }
      const sh = on[L.key]?.show ?? L.visible, so = on[L.key]?.solid !== false;
      out.push(`<div class="gwt-layer${sh ? '' : ' off'}" style="--d:${d}" data-k="${esc(L.key)}"><label title="Show this layer in “${esc(s.name)}”"><input type="checkbox" data-act="show" ${sh ? 'checked' : ''}><span>${esc(L.name.trim() || 'layer')}</span></label>
        <button type="button" class="gwt-role${so ? ' on' : ''}" data-act="solid" title="${so ? 'Solid: other sprites touch it. Click: picture only' : 'Picture only: nothing touches it. Click: solid'}">${so ? 'Solid' : 'Picture'}</button></div>`); } };
    walk(rt.model.tree, 0); return out.join('');
  }
  function side(force) {
    const s = V.s, box = V.root?.querySelector('.gwt-side'); if (!s || !box) return;
    const T = tileOf(s), rec = T.map && maps()[T.map], rt = rec && RT.get(T.map), st = statusOf(s), v = viewOf(s);
    const sig = [T.map, rec?.v, rt?.v, rt?.link, rt?.err, rt?.missing?.length, JSON.stringify(T.layers || {}), v.area, v.ahead, v.grid, v.frame, T.anchor, T.rc?.x, T.rc?.y, Object.keys(maps()).length].join('~');
    if (!force && sig === V.sig) return; V.sig = sig;
    const m = rt?.model, others = Object.values(maps()).filter(x => x.id !== T.map && x.tmx);
    const file = rec ? `<div class="gwt-file"><i class="fa-solid fa-map" aria-hidden="true"></i><div><b title="${esc(rec.path || rec.name)}">${esc(rec.name)}</b>${rec.path ? `<small title="${esc(rec.path)}">${esc(shortDir(rec.path))}</small>` : ''}</div></div>
        <div class="gwt-status ${st[0]}" role="status"><span class="dot" aria-hidden="true"></span><span>${esc(st[1])}</span></div>
        ${m ? `<div class="gwt-meta">${m.w} × ${m.h} tiles · ${m.tw} × ${m.th} px · ${m.tilesets.length} tileset${m.tilesets.length === 1 ? '' : 's'}</div>` : ''}
        ${rt?.missing?.length ? `<div class="gwt-miss">${rt.missing.length} file${rt.missing.length === 1 ? ' is' : 's are'} missing: shown as broken power lines.${rt.missing.slice(0, 4).map(k => `<span title="${esc(k)}">${esc(k)}</span>`).join('')}${rt.missing.length > 4 ? `<span>and ${rt.missing.length - 4} more</span>` : ''}</div>` : ''}
        ${rt?.err && m ? `<div class="gwt-miss">The newest save could not be read: ${esc(rt.err)}. Showing the last good one.</div>` : ''}
        ${m?.warn?.length ? `<p class="gwt-note">${m.warn.map(esc).join('<br>')}</p>` : ''}`
      : `<p>No map linked yet.</p>`;
    const pickOther = others.length ? `<label class="gwt-set"><span>Or use</span><select data-act="use"><option value="">a map in this project…</option>${others.map(o => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('')}</select></label>` : '';
    box.innerHTML = `<section class="gwt-card" aria-label="Linked map"><h4><i class="fa-solid fa-link" aria-hidden="true"></i>Map file<small>beta</small></h4>${file}
        <div class="gwt-btns">${rec ? `<button type="button" class="gwt-btn" data-act="link" ${B ? '' : 'disabled title="Needs G-Warp Desktop"'}>Change map…</button>` : ''}${rec?.path && B ? '<button type="button" class="gwt-btn" data-act="reload">Read again</button>' : ''}<button type="button" class="gwt-btn" data-act="unmake" title="Show the costume again (the map stays in the project while other sprites use it)">Normal sprite</button></div>${pickOther}</section>
      ${m ? `<section class="gwt-card" aria-label="Layers"><h4><i class="fa-solid fa-layer-group" aria-hidden="true"></i>Layers<small>${m.tileLayers.length}</small></h4>
        <div class="gwt-layers">${layerRows(s, rt)}</div>
        <p class="gwt-note">Ticked layers are drawn by this sprite. Solid layers count for “touching”.${m.skipped ? ` ${m.skipped} object or picture layer${m.skipped === 1 ? ' is' : 's are'} not read yet.` : ''}</p></section>` : ''}
      ${m ? `<section class="gwt-card" aria-label="View settings"><h4><i class="fa-solid fa-sliders" aria-hidden="true"></i>View</h4>
        <label class="gwt-set"><span>Render area</span><select data-act="area">${[['stage', 'Stage (480 × 360)'], ['720p', '720p'], ['1080p', '1080p'], ['1440p', '1440p'], ['4k', '4K']].map(([k, t]) => `<option value="${k}" ${v.area === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="gwt-set"><span>Ready past the edge</span><select data-act="ahead">${[0, 1, 2, 4, 8, 16].map(n => `<option value="${n}" ${Number(v.ahead) === n ? 'selected' : ''}>${n} tile${n === 1 ? '' : 's'}</option>`).join('')}</select></label>
        <label class="gwt-set"><span>Sprite position is</span><select data-act="anchor"><option value="center" ${!T.anchor || T.anchor === 'center' ? 'selected' : ''}>map middle</option><option value="topleft" ${T.anchor === 'topleft' ? 'selected' : ''}>top-left corner</option><option value="custom" ${T.anchor === 'custom' ? 'selected' : ''}>map pixel…</option></select></label>
        ${T.anchor === 'custom' ? `<div class="gwt-set"><span>Map pixel x / y</span><span><input type="number" data-act="rcx" value="${Number(T.rc?.x) || 0}" aria-label="Map pixel x" class="gwt-num"> <input type="number" data-act="rcy" value="${Number(T.rc?.y) || 0}" aria-label="Map pixel y" class="gwt-num"></span></div>` : ''}
        <label class="gwt-chk"><input type="checkbox" data-act="grid" ${v.grid ? 'checked' : ''}>Grid</label>
        <label class="gwt-chk"><input type="checkbox" data-act="frame" ${v.frame ? 'checked' : ''}>Show what the stage sees</label>
        <p class="gwt-note">Scroll to move, Ctrl + scroll to zoom, drag with the middle button (or left) to pan.</p></section>` : ''}`;
  }
  function wireViewer() {
    const root = V.root, cv = V.cv;
    root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return; act(b.dataset.act, b); });
    root.addEventListener('change', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act, b); });
    cv.addEventListener('wheel', e => { e.preventDefault(); const s = V.s, rt = s && live(s); if (!rt) return; const v = viewOf(s), k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? cv.clientHeight : 1;
      if (e.ctrlKey || e.metaKey) zoomAt(e.offsetX, e.offsetY, v.z * Math.exp(-e.deltaY * k * 0.0018));
      else { v.cx += (e.shiftKey ? e.deltaY : e.deltaX) * k / v.z; v.cy += (e.shiftKey ? 0 : e.deltaY) * k / v.z; clampView(); paint(); } }, { passive: false });
    cv.addEventListener('pointerdown', e => { if (e.button !== 0 && e.button !== 1) return; e.preventDefault(); const v = V.s && viewOf(V.s); if (!v) return; V.drag = { x: e.clientX, y: e.clientY, cx: v.cx, cy: v.cy, id: e.pointerId }; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); });
    cv.addEventListener('pointermove', e => { const v = V.s && viewOf(V.s); if (!v) return;
      if (V.drag && V.drag.id === e.pointerId) { v.cx = V.drag.cx - (e.clientX - V.drag.x) / v.z; v.cy = V.drag.cy - (e.clientY - V.drag.y) / v.z; clampView(); }
      V.hover = { x: e.offsetX, y: e.offsetY }; paint(); });
    const end = e => { if (V.drag && V.drag.id === e.pointerId) { V.drag = null; cv.classList.remove('drag'); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', () => { V.hover = null; paint(); });
    cv.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });   // no auto-scroll arrows
    cv.addEventListener('auxclick', e => e.preventDefault());
  }
  function act(a, el) {
    const s = V.s; if (!s) return; const T = tileOf(s), v = viewOf(s);
    if (a === 'link') pickFile(s);
    else if (a === 'reload' && T.map) readDisk(T.map).then(ok => { if (ok) toast('Map read again.'); });
    else if (a === 'unmake') window.GW_COSTABS?.unTile?.(s);
    else if (a === 'use' && el.value) { T.map = el.value; v.z = 0; afterChange(s); }
    else if (a === 'show' || a === 'solid') { const k = el.closest('[data-k]')?.dataset.k; if (!k) return; const L = live(s)?.model.tileLayers.find(x => x.key === k); T.layers = T.layers || {}; const cur = T.layers[k] || {};
      if (a === 'show') cur.show = el.checked; else cur.solid = cur.solid === false; if (L && cur.show === L.visible) delete cur.show; if (cur.solid !== false) delete cur.solid;
      if (Object.keys(cur).length) T.layers[k] = cur; else delete T.layers[k]; afterChange(s); }
    else if (a === 'area') { v.area = el.value; side(true); }
    else if (a === 'ahead') { v.ahead = Number(el.value) || 0; side(true); }
    else if (a === 'anchor') { T.anchor = ['topleft', 'custom'].includes(el.value) ? el.value : 'center'; if (T.anchor === 'custom' && !T.rc) { const m = live(s)?.model; T.rc = { x: m ? m.pxW / 2 : 0, y: m ? m.pxH / 2 : 0 }; } afterChange(s); }
    else if (a === 'rcx' || a === 'rcy') { T.rc = T.rc || { x: 0, y: 0 }; T.rc[a === 'rcx' ? 'x' : 'y'] = Number(el.value) || 0; afterChange(s); }
    else if (a === 'grid' || a === 'frame') { v[a] = el.checked; paint(); side(true); }
    else if (a === 'zin' || a === 'zout') { const r = V.cv.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, v.z * (a === 'zin' ? 1.5 : 1 / 1.5)); }
    else if (a === 'fit') { v.z = 0; paint(); }
    else if (a === 'one') { const r = V.cv.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1); }
  }
  function limits(s, rt) { const m = rt.model, W = V.cv.clientWidth || 400, H = V.cv.clientHeight || 300, fit = Math.min(W / m.pxW, H / m.pxH) * 0.94; return { fit, min: Math.min(fit * 0.5, 0.02), max: Math.max(fit, Math.min(W, H) / Math.max(m.tw, m.th)) }; }
  function zoomAt(px, py, z) { const s = V.s, rt = s && live(s); if (!rt) return; const v = viewOf(s), L = limits(s, rt), W = V.cv.clientWidth, H = V.cv.clientHeight;
    z = Math.max(L.min, Math.min(L.max, z)); const mx = v.cx + (px - W / 2) / v.z, my = v.cy + (py - H / 2) / v.z; v.z = z; v.cx = mx - (px - W / 2) / z; v.cy = my - (py - H / 2) / z; clampView(); paint(); }
  function clampView() { const s = V.s, rt = s && live(s); if (!rt) return; const v = viewOf(s), m = rt.model, W = V.cv.clientWidth / v.z / 2, H = V.cv.clientHeight / v.z / 2;
    v.cx = Math.max(Math.min(0, m.pxW - W) , Math.min(Math.max(m.pxW, W), v.cx)); v.cy = Math.max(Math.min(0, m.pxH - H), Math.min(Math.max(m.pxH, H), v.cy)); }
  function paint(now) { if (now === true) { cancelAnimationFrame(V.raf); V.raf = 0; draw(); return; } if (!V.raf) V.raf = requestAnimationFrame(() => { V.raf = 0; draw(); }); }
  function draw() {
    const s = V.s, cv = V.cv; if (!s || !cv || !cv.isConnected || !tileOf(s)) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = V.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a0c16'; g.fillRect(0, 0, cv.width, cv.height);
    const T = tileOf(s), rt = T.map && maps()[T.map] ? ready(T.map) : null, hud = V.root.querySelector('.gwt-hud'), zb = V.root.querySelector('.gwt-zoom'), empty = V.root.querySelector('.gwt-empty');
    side(false);
    if (!rt) { zb.hidden = true; hud.textContent = ''; empty.hidden = false;
      const rd = T.map && maps()[T.map] && (RT.get(T.map)?.building || RT.get(T.map)?.link === 'reading');
      const html = rd ? '<div class="gwt-card"><p>Reading the map…</p></div>' : `<div class="gwt-card"><h4><i class="fa-solid fa-map" aria-hidden="true"></i>Link a map from Tiled</h4><p>Choose a .tmx file. Its tilesets (.tsx) and pictures are read with it, and it stays live: save in Tiled and it changes here.</p><div class="gwt-btns"><button type="button" class="gwt-btn primary" data-act="link" ${B ? '' : 'disabled'}>Choose a .tmx map…</button></div>${B ? '' : '<p class="gwt-note">Linking needs G-Warp Desktop.</p>'}</div>`;
      if (empty.dataset.k !== html) { empty.dataset.k = html; empty.innerHTML = html; } return; }
    empty.hidden = true; zb.hidden = false;
    const m = rt.model, v = viewOf(s), L = limits(s, rt);
    if (!(v.z > 0)) { v.z = L.fit; v.cx = m.pxW / 2; v.cy = m.pxH / 2; }
    g.setTransform(dpr * v.z, 0, 0, dpr * v.z, dpr * (W / 2 - v.cx * v.z), dpr * (H / 2 - v.cy * v.z));
    g.fillStyle = '#11142a'; g.fillRect(0, 0, m.pxW, m.pxH);
    const waiting = drawMap(g, rt, s, { deadline: performance.now() + 14 });
    const px = 1 / (dpr * v.z);
    if (v.grid && v.z * Math.min(m.tw, m.th) >= 6) {   // grid lines for the tiles on screen
      const x0 = Math.max(0, Math.floor((v.cx - W / 2 / v.z) / m.tw)), x1 = Math.min(m.w, Math.ceil((v.cx + W / 2 / v.z) / m.tw)), y0 = Math.max(0, Math.floor((v.cy - H / 2 / v.z) / m.th)), y1 = Math.min(m.h, Math.ceil((v.cy + H / 2 / v.z) / m.th));
      g.beginPath(); for (let x = x0; x <= x1; x++) { g.moveTo(x * m.tw, y0 * m.th); g.lineTo(x * m.tw, y1 * m.th); } for (let y = y0; y <= y1; y++) { g.moveTo(x0 * m.tw, y * m.th); g.lineTo(x1 * m.tw, y * m.th); }
      g.lineWidth = px; g.strokeStyle = 'rgba(148,163,184,.16)'; g.stroke(); }
    g.lineWidth = px * 1.5; g.strokeStyle = '#3a3f6a'; g.strokeRect(0, 0, m.pxW, m.pxH);
    if (v.frame) {   // what the stage sees now (sprite position, size, turn and the camera)
      const cam = G()?.camera || { x: 0, y: 0, zoom: 100, dir: 90 }, z = (Number(cam.zoom) || 100) / 100;
      const M = new DOMMatrix().translate(240, 180).scale(z, z).rotate(90 - (Number(cam.dir) || 90)).translate(-240 - (Number(cam.x) || 0), -180 + (Number(cam.y) || 0)).inverse();
      const pts = [[0, 0], [480, 0], [480, 360], [0, 360]].map(([a, b]) => { const p = M.transformPoint({ x: a, y: b }); return toMap(s, rt, p.x - 240, 180 - p.y); });
      g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.lineWidth = px * 2; g.strokeStyle = 'rgba(74,222,128,.85)'; g.stroke();
      g.setTransform(1, 0, 0, 1, 0, 0);
      const lab = pts.reduce((a, p) => (p.y < a.y || (p.y === a.y && p.x < a.x)) ? p : a, pts[0]); const sx = dpr * (W / 2 + (lab.x - v.cx) * v.z), sy = dpr * (H / 2 + (lab.y - v.cy) * v.z);
      g.font = `700 ${10 * dpr}px system-ui`; const tw = g.measureText('Stage').width, tx = Math.max(2 * dpr, Math.min(cv.width - tw - 12 * dpr, sx)), ty = Math.max(16 * dpr, sy);
      g.fillStyle = 'rgba(10,12,22,.82)'; g.beginPath(); g.roundRect(tx, ty - 15 * dpr, tw + 10 * dpr, 14 * dpr, 4 * dpr); g.fill(); g.fillStyle = '#86efac'; g.fillText('Stage', tx + 5 * dpr, ty - 4.5 * dpr);
      g.setTransform(dpr * v.z, 0, 0, dpr * v.z, dpr * (W / 2 - v.cx * v.z), dpr * (H / 2 - v.cy * v.z)); }
    let info = '';
    if (V.hover) { const mx = v.cx + (V.hover.x - W / 2) / v.z, my = v.cy + (V.hover.y - H / 2) / v.z, c = Math.floor(mx / m.tw), r = Math.floor(my / m.th);
      if (c >= 0 && r >= 0 && c < m.w && r < m.h) { g.lineWidth = px * 2; g.strokeStyle = '#c4b5fd'; g.strokeRect(c * m.tw, r * m.th, m.tw, m.th);
        const list = shownLayers(s, rt); let top = null; for (let i = list.length - 1; i >= 0 && !top; i--) { const raw = list[i].data[r * m.w + c]; if (raw) top = [list[i], raw & GID]; }
        const ts = top && m.tilesets[m.tsIndex[top[1]]];
        info = `x ${c}, y ${r}` + (top ? ` · ${top[0].name.trim()} · tile ${top[1]}${ts ? ` (${ts.name} #${top[1] - ts.firstgid})` : ''}${ts && (ts.missing !== undefined || (ts.image && !rt.imgs.get(ts.image))) ? ' · missing picture' : ''}` : ' · empty'); } }
    hud.textContent = info;
    zb.querySelector('b').textContent = Math.round(v.z * 100) + '%';
    if (waiting) paint();
  }
  let paneT = 0;
  function paneSoon(force) { clearTimeout(paneT); paneT = setTimeout(() => { if (force) V.sig = ''; const tp = by('gwTilesPane'), s = spr(); if (tp && !tp.hidden && s && window.GW_COSTABS?.tab === 'tiles') render(tp, s); }, 30); }
  function redraw() { try { window.renderStage?.(); } catch {} if (V.s) paint(); try { decorateCards(); } catch {} }
  setInterval(() => { const s = V.s; if (!s || !V.cv?.isConnected || !viewOf(s).frame) return; const k = [s.x, s.y, s.size, s.direction, G()?.camera?.x, G()?.camera?.y, G()?.camera?.zoom].join(); if (k !== V.pos) { V.pos = k; paint(); } }, 200);

  /* ================= 8b. the sprite list: a tile sprite shows a small picture of its map and a grid badge ================= */
  const thumbs = new Map();
  function thumbOf(s) {
    const T = tileOf(s); if (!T?.map || !maps()[T.map]) return ''; const rt = RT.get(T.map); if (!rt?.model || rt.building) return '';
    const list = shownLayers(s, rt), key = T.map + '|' + rt.v + '|' + cfgOf(list); if (thumbs.has(key)) return thumbs.get(key);
    if (!list.length) return '';
    const m = rt.model, src = mini(rt, list, cfgOf(list)), c = document.createElement('canvas'); c.width = c.height = 80; const g = c.getContext('2d');
    const k = Math.min(80 / m.w, 80 / m.h), w = m.w * k, h = m.h * k; g.imageSmoothingEnabled = k < 1; g.drawImage(src, (80 - w) / 2, (80 - h) / 2, w, h);
    const url = c.toDataURL(); if (thumbs.size > 40) thumbs.clear(); thumbs.set(key, url); return url;
  }
  function decorateCards() {
    const grid = by('spritesGrid'); if (!grid) return; const cards = [...grid.children].filter(x => !x.classList.contains('gwc-folder')), list = (E()?.sprites || []).filter(s => !s.isClone);
    if (cards.length !== list.length) return;
    cards.forEach((card, i) => { const s = list[i], T = tileOf(s); card.classList.toggle('gwt-card', !!T); if (!T) return; const url = thumbOf(s), img = card.querySelector('img'); if (url && img && img.getAttribute('src') !== url) img.setAttribute('src', url); });
  }
  let cardMo = null;
  function watchCards() { const grid = by('spritesGrid'); if (!grid || cardMo) return; cardMo = new MutationObserver(decorateCards); cardMo.observe(grid, { childList: true }); decorateCards(); }

  /* ================= 9. blocks: touching a layer, tile at a point, show / hide a layer ================= */
  const tileSprites = () => (E()?.sprites || []).filter(s => !s.isClone && tileOf(s));
  const spriteNamed = n => tileSprites().find(s => s.name === n) || null;
  function fillMenus(root) {
    const names = tileSprites().map(s => s.name);
    root.querySelectorAll('select[data-gwt="sprite"]').forEach(sel => { const cur = sel.value; if ([...sel.options].map(o => o.value).join('\n') !== names.join('\n')) { sel.innerHTML = names.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join(''); if (names.includes(cur)) sel.value = cur; } });
    root.querySelectorAll('select[data-gwt="layer"]').forEach(sel => { const blk = sel.closest('.scratch-block'), sp = blk?.querySelector(':scope > select[data-gwt="sprite"]'), s = sp && spriteNamed(sp.value), rt = s && live(s);
      const names2 = rt ? rt.model.tileLayers.map(L => L.name) : []; const cur = sel.value;
      if (names2.length && [...sel.options].map(o => o.value).join('\n') !== names2.join('\n')) { sel.innerHTML = names2.map(n => `<option value="${esc(n)}">${esc(n.trim() || 'layer')}</option>`).join(''); if (names2.includes(cur)) sel.value = cur; } });
  }
  function palette() {
    const sec = by('sec-sensing'); if (!sec) return;
    let box = by('gwtBlocks');
    if (!box) { box = document.createElement('div'); box.id = 'gwtBlocks'; box.className = 'flex flex-col items-start gap-1.5 mt-2';
      const L = '<select class="block-select" data-gwt="layer"></select>', S = '<select class="block-select" data-gwt="sprite"></select>';
      box.innerHTML = `<div class="text-xs font-extrabold mb-1 gwt-blocks-h">Tile sprites</div>
        <div class="scratch-block bg-sensing" data-type="gwt_touching" data-block-type="boolean" title="Is this sprite touching a drawn tile of that layer? (works for hidden layers too)">touching tile layer ${L} of ${S}?</div>
        <div class="scratch-block bg-sensing" data-type="gwt_tile_at" data-block-type="reporter" title="The tile number (as in Tiled) at that stage point, 0 = empty">tile at x: <input type="text" value="0" class="block-input"> y: <input type="text" value="0" class="block-input"> in ${L} of ${S}</div>
        <div class="scratch-block bg-sensing" data-type="gwt_layer_show"><select class="block-select" data-gwt="vis"><option value="show">show</option><option value="hide">hide</option></select> tile layer ${L} of ${S}</div>`;
      sec.appendChild(box); }
    fillMenus(box);
  }
  function markBody() { document.body.classList.toggle('gwt-has-tiles', tileSprites().length > 0); }
  function layerNamed(s, rt, name) { name = String(name); return rt.model.tileLayers.find(L => L.name === name) || rt.model.tileLayers.find(L => L.name.trim().toLowerCase() === name.trim().toLowerCase()) || null; }
  function blockArgs(block) { const sel = [...block.querySelectorAll(':scope > select')]; const get = k => sel.find(x => x.dataset.gwt === k)?.value ?? ''; const s = spriteNamed(get('sprite')), rt = s && live(s); return { s, rt, L: rt ? layerNamed(s, rt, get('layer')) : null, vis: get('vis') }; }
  function touchingLayer(me, s, rt, L) {
    if (!me || !L || me === s || !me.visible || !s.visible) return false; const g = G();
    const A2 = g.spriteBounds(me), B2 = g.spriteBounds(s), l = Math.max(A2.left, B2.left), r = Math.min(A2.right, B2.right), bo = Math.max(A2.bottom, B2.bottom), t = Math.min(A2.top, B2.top);
    if (l > r || bo > t) return false; const step = Math.max(1, Math.sqrt(((r - l) * (t - bo)) / 900));
    for (let y = bo + step / 2; y <= t; y += step) for (let x = l + step / 2; x <= r; x += step) if (g.spriteHasPoint(me, x, y)) { const p = toMap(s, rt, x, y); if (hit(rt, [L], p.x, p.y)) return true; }
    return false;
  }
  function wireBlocks() {
    if (typeof ScriptThread === 'undefined' || ScriptThread.prototype.__gwTiles) return typeof ScriptThread !== 'undefined';
    ScriptThread.prototype.__gwTiles = true;
    const prev = ScriptThread.prototype.executeBlock;
    ScriptThread.prototype.executeBlock = function (block) {
      const type = block?.dataset?.type || '';
      if (type === 'gwt_touching') { const { s, rt, L } = blockArgs(block); return !!(rt && L && touchingLayer(this.sprite, s, rt, L)); }
      if (type === 'gwt_tile_at') { const { s, rt, L } = blockArgs(block); if (!rt || !L) return 0;
        const val = i => { try { return window.GW8?.resolveInput ? GW8.resolveInput(this, block, i, 0) : [...block.querySelectorAll(':scope > .block-input')][i]?.value; } catch { return 0; } };
        const p = toMap(s, rt, Number(val(0)) || 0, Number(val(1)) || 0), m = rt.model, c = Math.floor((p.x - L.ox) / m.tw), r = Math.floor((p.y - L.oy) / m.th);
        return c < 0 || r < 0 || c >= m.w || r >= m.h ? 0 : (L.data[r * m.w + c] & GID); }
      if (type === 'gwt_layer_show') { const { s, rt, L, vis } = blockArgs(block); if (!rt || !L) return; const T = tileOf(s); T.layers = T.layers || {}; const cur = T.layers[L.key] || {}; cur.show = vis !== 'hide'; T.layers[L.key] = cur; return; }
      return prev.call(this, block);
    };
    return true;
  }
  document.addEventListener('change', e => { const sel = e.target.closest?.('select[data-gwt="sprite"]'); if (sel) fillMenus(sel.closest('.scratch-block')); }, true);

  /* ================= 10. LAN live: the maps travel with the other parts of the project ================= */
  const liveSig = () => Object.keys(E()?.tileMaps || {}).sort().map(k => k + ':' + (E().tileMaps[k].v || 0)).join(',');
  const liveData = () => E()?.tileMaps || null;
  function liveApply(v) { const e = E(); if (!e) return; quietLan = true; e.tileMaps = v && typeof v === 'object' ? v : null; sync(); }

  /* ================= start ================= */
  window.GW_TILES = { make, unmake, render, menuItems, sync, liveSig, liveData, liveApply, placeholder, parseMap, used: () => tileSprites().some(s => tileOf(s).map && maps()[tileOf(s).map]), get budget() { return BUDGET; }, set budget(v) { BUDGET = Math.max(4e6, Number(v) || BUDGET); }, _rt: RT };
  (function boot(n = 0) {
    const ok = wrapGeometry(); const ok2 = wireBlocks();
    if ((!ok || !ok2) && n < 240) return setTimeout(() => boot(n + 1), 250);
    sync(); markBody(); try { window.GW_COSTABS?.refresh?.(); } catch {}
  })();
  window.addEventListener('gwarp-project-loaded', () => setTimeout(() => { sync(); markBody(); }, 50));
  setInterval(() => { sync(); markBody(); watchCards(); if (document.body.classList.contains('gwt-has-tiles')) { palette(); decorateCards(); } }, 1000);
})();
