// Episode 5.1 sweep: every palette block placed and connected (per category one stack, C-blocks with a block inside, hats, reporters),
// then measure the joins (gap / left edge between connected blocks) and take close-up pictures.  node sweep.js <app.html> <outdir> [cats]
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const { prep } = require('../../../tests/regress/harness'); const fs = require('fs');
(async () => {
  const [app, out, catArg] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1900, height: 3000 }, deviceScaleFactor: +(process.env.DSF || 2) }); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await prep(p); await p.addInitScript(() => { try { localStorage.clear(); } catch {} }); await p.goto('file://' + app); await p.waitForTimeout(4500);
  const cats = (catArg || 'motion,looks,sound,events,control,sensing,operators,variables,lists,stage').split(',');
  for (const one of cats) {
  const res = await p.evaluate(cats => { document.querySelectorAll('#workspaceCanvas > .block-stack').forEach(st => st.remove());
    const A = GW_V1571, ws = document.getElementById('workspaceCanvas'), i = Engine.activeSpriteIndex; const made = []; let x = 40, row = 0; const fails = [];
    const stack = (blocks, left, top) => { const st = document.createElement('div'); st.className = 'block-stack'; st.dataset.owner = String(i); st.style.left = left + 'px'; st.style.top = top + 'px'; blocks.forEach(bb => st.appendChild(bb)); ws.appendChild(st); return st; };
    const kind = t => { const tpl = document.querySelector('#paletteContainer .scratch-block[data-type="' + t + '"]'); if (!tpl) return null; const c = tpl.className; return /block-c-shape/.test(c) ? 'C' : /hat/.test(c) || /^when_|^define_/.test(t) ? 'H' : /gw-stack-block/.test(c) ? 'S' : 'R'; };
    const cols = {};
    for (const cat of cats) {
      const sec = document.getElementById('sec-' + cat); if (!sec) continue;
      const types = [...new Set([...sec.querySelectorAll('.scratch-block')].filter(z => !z.parentElement.closest('.scratch-block')).map(z => z.dataset.type))].filter(t => t && t !== 'undefined');
      const S = [], C = [], H = [], R = []; types.forEach(t => { const k = kind(t); if (k === 'S') S.push(t); else if (k === 'C') C.push(t); else if (k === 'H') H.push(t); else if (k === 'R') R.push(t); });
      const caps = S.filter(t => /^(stop|delete_clone)$/.test(t)); const S2 = S.filter(t => !caps.includes(t));
      const body = []; S2.forEach(t => { try { body.push(A.blk(t)); } catch (e) { fails.push(t); } });
      C.filter(t => t !== 'forever' && t !== 'define_custom').forEach(t => { try { const cb = A.cblk(t, [A.blk('move')]); if (t === 'if_else') { const el = cb.querySelector('.block-c-else'); if (el) el.appendChild(A.blk('turn_cw')); } body.push(cb); } catch (e) {} });
      if (C.includes('forever')) try { body.push(A.cblk('forever', [A.blk('move'), A.blk('turn_cw')])); } catch (e) {}
      else caps.forEach(t => { try { body.push(A.blk(t)); } catch (e) {} });
      let y = 40 + row * 1500; const st = stack([A.blk('when_flag'), ...body], x, y); cols[cat] = [st, S.length + 'S ' + C.length + 'C ' + H.length + 'H ' + R.length + 'R, in stack ' + body.length];
      let y2 = 40 + row * 1500; const x2 = x + 380;
      H.filter(t => t !== 'when_flag').forEach(t => { try { const s2 = stack([A.blk(t), A.blk('move')], x2, y2); cols[cat].push(s2); y2 += 120; } catch (e) {} });
      R.forEach(t => { try { const s3 = stack([A.blk(t)], x2, y2); cols[cat].push(s3); y2 += 56; } catch (e) {} });
      if (C.includes('forever')) caps.forEach(t => { try { const s4 = stack([A.blk('when_flag'), A.blk('move'), A.blk(t)], x2, y2); cols[cat].push(s4); y2 += 140; } catch (e) {} });
      x += 820;
    }
    try { GW8.decorate(); } catch (e) {}
    window.__cols = Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, v[1] + ', stacks ' + (v.length - 1)]));
    return window.__cols;
  }, [one]);
  console.log(JSON.stringify(res));
  await p.waitForTimeout(1500);
  // measure every join
  const m = await p.evaluate(() => {
    const rows = []; const pair = (a, c, where) => { const ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect(); rows.push({ where, a: a.dataset.type, b: c.dataset.type, gap: Math.round((rc.top - ra.bottom) * 10) / 10, left: Math.round((rc.left - ra.left) * 10) / 10 }); };
    document.querySelectorAll('#workspaceCanvas .block-stack').forEach(st => { const k = [...st.children].filter(z => z.classList.contains('scratch-block')); for (let j = 1; j < k.length; j++) pair(k[j - 1], k[j], 'stack'); });
    document.querySelectorAll('#workspaceCanvas .block-c-body, #workspaceCanvas .block-c-else').forEach(cb => { const k = [...cb.children].filter(z => z.classList.contains('scratch-block')); for (let j = 1; j < k.length; j++) pair(k[j - 1], k[j], 'inside');
      const owner = cb.closest('.scratch-block'), h = owner.querySelector(':scope > .block-c-header'); if (k[0] && h) { const rh = h.getBoundingClientRect(), r0 = k[0].getBoundingClientRect(); rows.push({ where: 'C-top', a: owner.dataset.type, b: k[0].dataset.type, gap: Math.round((r0.top - rh.bottom) * 10) / 10, left: Math.round((r0.left - rh.left) * 10) / 10 }); } });
    return rows;
  });
  const by = {}; for (const r of m) { const k = r.where + ' gap=' + r.gap + ' left=' + r.left; (by[k] = by[k] || []).push(r.a + '>' + r.b); }
  for (const [k, v] of Object.entries(by).sort((a, c) => c[1].length - a[1].length)) console.log(String(v.length).padStart(4), k, v.length < 6 ? v.join(' ') : v.slice(0, 4).join(' ') + ' ...');
  // pictures: each category's main stack, then its side column
  const boxes = await p.evaluate(() => [...document.querySelectorAll('#workspaceCanvas .block-stack')].map(st => { const r = st.getBoundingClientRect(); return [st.firstElementChild?.dataset.type, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }));
  fs.writeFileSync(out + '/boxes.json', JSON.stringify(boxes));
  const hgt = await p.evaluate(() => { let m = 0; document.querySelectorAll('#workspaceCanvas > .block-stack').forEach(st => { const r = st.getBoundingClientRect(); m = Math.max(m, r.bottom); }); return Math.min(2900, Math.round(m) + 20); });
  await p.screenshot({ path: out + '/' + one + '.png', clip: { x: 100, y: 130, width: 1100, height: Math.max(200, hgt - 130) } });
  }
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
