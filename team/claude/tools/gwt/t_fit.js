// Song maker + Spark Studio (Simple, Advanced) fit on the screen: no scroll for the whole section, every main control visible and
// clickable (elementFromPoint at its centre), at 1920x1000, 1600x900, 1440x900 and 1366x768. Also: layer popups inside the panel,
// the "Back to Song maker" bar, the stage at Small / Normal / Large, the other Sounds tabs unchanged.
// Run: node t_fit.js <wip app.html> [orig app.html]      (one Chrome at a time)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const WIP = process.argv[2] || '/home/claude/song-wip2/app.html', ORIG = process.argv[3] || '';
const OUT = __dirname, SIZES = [[1920, 1000], [1600, 900], [1440, 900], [1366, 768]];
let pass = 0, fail = 0;
const check = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (info === undefined ? '' : '  ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 700))); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SONG = ['#gwGrapher', '#gwArrGenerate', '#gwArrPlay', '#gwArrStop', '#gwArrClear', '#gwArrUndo', '#gwArrRedo', '#gwArrGenre', '#gwArrMood', '#gwArrTheme',
  '#gwArrTags-genres .gwarr-addtag', '#gwArrTags-moods .gwarr-addtag', '#gwArrTags-themes .gwarr-addtag', '#gwArrSound', '#gwArrSpace', '#gwArrTune', '#gwArrLib',
  '#gwArrRoot', '#gwArrMode', '#gwArrBpm', '#gwArrVol', '#gwArrSecBtn', '#gwArrOverview', '.gwarr-time:first', '.gwarr-time:last', '.gwarr-mel:first', '.gwarr-mel:last',
  '.gwarr-energy:first', '.gwarr-energy:last', '.gwarr-dyn:first', '.gwarr-dyn:last',
  ...['melody', 'backing', 'bass', 'drums', 'fills'].flatMap(k => [`.gwarr-layerbtn[data-stem="${k}"]`, `[data-cell^="${k}:"]:first`, `[data-cell^="${k}:"]:last`]),
  '.gwarr-chord:first', '.gwarr-chord:last', '.gwarr-phbtn:first', '.gwarr-phbtn:last', '.gwarr-legend span:first', '.gwarr-legend span:last',
  '#gwArrAddPart', '#gwArrDupPart', '#gwArrRemovePart', '#gwArrStatus', '#gwArrDownload', '#gwArrSave'];
const HOST = ['#gwSparkHost .gwsh-mode button[data-m="simple"]', '#gwSparkHost .gwsh-mode button[data-m="advanced"]'];
const PARTS = { melody: '#gwCreateMelody', backing: '#gwsp-backing', bass: '#gwsp-bass', drums: '#gwsp-drums', fills: '#gwsp-fills', voice: '#gwspVoice' };
const simpleCtl = k => { const B = PARTS[k];
  const common = [...HOST, ...Object.keys(PARTS).map(x => `#gwSparkHost .gwsh-parts button[data-part="${x}"]`), '#gwspAll [data-x="all"]', '#gwspAll [data-x="stop"]', '#gwspAll [data-x="use"]'];
  if (k === 'voice') return [...common, `${B} [data-v="rec"]`, `${B} [data-v="play"]`, `${B} [data-v="save"]`, `${B} [data-v="clear"]`, '#gwspS-voice'];
  if (k === 'melody') return [...common, '#gwcmIdea', `${B} .gwsp-inst select`, '#gwcmGrid .gwcm-cell:first', '#gwcmGrid .gwcm-cell:last', '#gwcmPlay', '#gwcmStop', '#gwcmHold', '#gwcmLoop', '#gwcmBpm', '#gwcmClear', '#gwcmSave', '#gwcmStatus'];
  return [...common, ...(k === 'drums' || k === 'fills' ? [] : [`${B} .gwsp-inst select`]), `${B} .gwcm-cell:first`, `${B} .gwcm-cell:last`, `${B} [data-a="play"]`, `${B} [data-a="stop"]`,
    ...(k === 'drums' ? [`${B} [data-a="beat"]`] : k === 'fills' ? [] : [`${B} [data-a="idea"]`]), `${B} [data-a="clear"]`, `#gwspS-${k}`]; };
const ADV = [...HOST, '#sp3From', '#sp3Bounce', '#sp3UseAll', '#sp3Play', '#sp3Stop', '#sp3Loop', '#sp3Metro', '#sp3Bars', '#sp3Bpm', '#sp3Swing', ...['select', 'draw', 'paint', 'erase'].map(t => `[data-tool="${t}"]`),
  '#sp3Len', '#sp3Scale', '#sp3OctDn', '#sp3SemiDn', '#sp3SemiUp', '#sp3OctUp', '#sp3Fill', '#sp3Undo', '#sp3Redo', '#sp3ZoomOut', '#sp3ZoomIn', '#sp3Ruler',
  ...['melody', 'backing', 'bass', 'drums', 'fills'].flatMap(t => [`.sp3-head[data-sel="${t}"] b`, `[data-m="${t}"]`, `[data-s="${t}"]`, `.sp3-head[data-sel="${t}"] select`, `[data-v="${t}"]`, `[data-use="${t}"]`, `#sp3Lane-${t}`]),
  '#sp3VM', '#sp3VS', '#sp3Rec', '#sp3VSave', '#sp3VVol', '#sp3VLane', '#sp3Kb', '#sp3Ed', '.sp3-keys .who b', '[data-pan]', '[data-echo]', '.sp3-keys .who select', '[data-clear]', '#sp3Hs', '#sp3Status'];

// page side: is the section scrolling? which boxes overflow? is every control visible + clickable?
const MEASURE = sels => {
  const pane = document.querySelector('.gw7-pane.active'), pr = pane.getBoundingClientRect();
  const boxes = [...pane.querySelectorAll('#gwArrGridWrap,#gwSpark3,.gwsh-on .gwcm-gridwrap,#gwspLink .gwcm-gridwrap')].filter(b => b.offsetParent).map(b => ({ id: b.id || b.className, sh: b.scrollHeight, ch: b.clientHeight }));
  const q = s => { const m = s.match(/^(.*):(first|last)$/); if (m) { const L = [...document.querySelectorAll(m[1])].filter(e => e.offsetParent || e.getClientRects().length); return m[2] === 'first' ? L[0] : L[L.length - 1]; } return [...document.querySelectorAll(s)].find(e => e.offsetParent || e.getClientRects().length); };
  const bad = [], small = [];
  for (const s of sels) {
    const e = q(s); if (!e) { bad.push(s + ' (missing)'); continue; }
    let r = e.getBoundingClientRect(); if (!r.width || !r.height) { bad.push(s + ' (no size)'); continue; }
    const sc = e.closest('.sp3-edwrap'); if (sc && (e.id === 'sp3Ed' || e.id === 'sp3Kb')) { const c = sc.getBoundingClientRect(); r = { left: r.left, right: r.right, width: r.width, top: c.top, bottom: c.bottom, height: c.height }; } // the piano roll is long by nature: it scrolls in its own box
    const top = Math.max(r.top, pr.top), bot = Math.min(r.bottom, pr.bottom, innerHeight);
    if (r.top < pr.top - 1 || r.bottom > pr.bottom + 1 || r.left < pr.left - 1 || r.right > pr.right + 1) { bad.push(s + ' (outside ' + [r.left, r.top, r.right, r.bottom].map(Math.round) + ')'); continue; }
    const cx = r.left + Math.min(r.width / 2, 40), cy = (top + bot) / 2, hitEl = document.elementFromPoint(r.left + r.width / 2, cy), hit2 = document.elementFromPoint(cx, cy);
    const ok = h => h && (h === e || e.contains(h) || h.contains(e) && !/^(BODY|HTML)$/.test(h.tagName) && h.closest('.gw7-pane') === pane && h.getBoundingClientRect().height < r.height * 3);
    if (!ok(hitEl) && !ok(hit2)) { bad.push(s + ' (covered by ' + (hitEl ? hitEl.tagName + '#' + hitEl.id + '.' + String(hitEl.className).slice(0, 30) : 'nothing') + ')'); continue; }
    if (r.height < 12 && !/Hs|legend|Status|S-/.test(s)) small.push(s + ' ' + Math.round(r.height) + 'px');
  }
  return { sh: pane.scrollHeight, ch: pane.clientHeight, w: pane.clientWidth, lv: pane.classList.contains('gwfit-t') ? 't' : pane.classList.contains('gwfit-c') ? 'c' : '0', boxes, over: boxes.filter(b => b.sh > b.ch + 1).map(b => b.id), bad, small };
};

async function boot(file, W, H) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: W, height: H } }); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
  p.on('dialog', d => d.dismiss());
  await p.goto('file://' + file); await p.waitForTimeout(3500);
  await p.evaluate(() => document.getElementById('gwMainTabSounds').click()); await p.waitForTimeout(500);
  return { b, p, errs };
}
const view = async (p, v, part) => {
  await p.evaluate(v => document.getElementById(v === 'song' ? 'gwSndTab-song' : 'gwSndTab-instruments').click(), v); await sleep(500);
  if (v !== 'song') { await p.evaluate(v => document.querySelector(`#gwSparkHost .gwsh-mode button[data-m="${v === 'simple' ? 'simple' : 'advanced'}"]`).click(), v); await sleep(400); }
  if (part) { await p.evaluate(k => document.querySelector(`#gwSparkHost .gwsh-parts button[data-part="${k}"]`).click(), part); await sleep(300); }
  await sleep(1300); // the fit script re-checks every second
};
const ctlFor = (v, part) => v === 'song' ? SONG : v === 'adv' ? ADV : simpleCtl(part);

async function run(file, label, full) {
  const res = {};
  const { b, p, errs } = await boot(file, 1920, 1000);
  for (const [W, H] of SIZES) {
    await p.setViewportSize({ width: W, height: H }); await sleep(900);
    for (const [v, part] of [['song'], ['simple', 'melody'], ['simple', 'backing'], ['simple', 'bass'], ['simple', 'drums'], ['simple', 'fills'], ['simple', 'voice'], ['adv']]) {
      await view(p, v, part);
      const m = await p.evaluate(MEASURE, ctlFor(v, part)); const key = `${W}x${H} ${v}${part ? ':' + part : ''}`; res[key] = m;
      if (full) {
        check(`${label} ${key}: no scroll for the whole section (scrollHeight ${m.sh} <= visible ${m.ch}), fit level ${m.lv}`, m.sh <= m.ch + 1);
        check(`${label} ${key}: no box cut off inside (${m.boxes.map(x => x.id + ' ' + x.sh + '/' + x.ch).join(', ')})`, !m.over.length, m.over);
        check(`${label} ${key}: all ${ctlFor(v, part).length} main controls inside the panel and clickable`, !m.bad.length, m.bad);
        if (m.small.length) console.log('      note: small items ' + m.small.join(', '));
      }
      if (full && (W === 1920 || W === 1366) && (!part || part === 'melody')) await p.screenshot({ path: `${OUT}/after_${v}_${W}x${H}.png` });
      if (!full && (W === 1920 || W === 1366) && (!part || part === 'melody')) await p.screenshot({ path: `${OUT}/before_${v}_${W}x${H}.png` });
    }
  }
  if (full) {
    // layer popups: open each of the 5, it must stay inside the panel, its "Spark Studio" button must be clickable
    for (const [W, H] of [[1920, 1000], [1366, 768]]) {
      await p.setViewportSize({ width: W, height: H }); await view(p, 'song');
      for (const k of ['melody', 'backing', 'bass', 'drums', 'fills']) {
        await p.click(`.gwarr-layerbtn[data-stem="${k}"]`); await sleep(250);
        const r = await p.evaluate(() => { const pop = document.getElementById('gwArrLayerPop'), pane = document.querySelector('.gw7-pane.active'), a = pop.getBoundingClientRect(), b = pane.getBoundingClientRect(), sp = document.getElementById('gwArrToSpark').getBoundingClientRect();
          const h = document.elementFromPoint(sp.left + sp.width / 2, sp.top + sp.height / 2); const rows = [...pop.querySelectorAll('.gwarr-pop-row')];
          const last = rows[rows.length - 1]?.getBoundingClientRect(); const lh = last ? document.elementFromPoint(last.left + 20, last.top + last.height / 2) : null;
          return { inside: a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.left >= b.left - 1 && a.right <= b.right + 1, scroll: pane.scrollHeight <= pane.clientHeight + 1, spark: !!h && (h.id === 'gwArrToSpark' || !!h.closest('#gwArrToSpark')), lastRow: !!lh && !!lh.closest('#gwArrLayerPop'), ownScroll: pop.scrollHeight > pop.clientHeight + 1, rect: [a.top, a.bottom, b.top, b.bottom].map(Math.round) }; });
        check(`${W}x${H} ${k} layer popup inside the panel, section still not scrolling, "Spark Studio" and its last instrument clickable${r.ownScroll ? ' (list scrolls in its own box)' : ''}`, r.inside && r.scroll && r.spark && (r.lastRow || r.ownScroll), r);
        if (W === 1366 && k === 'fills') await p.screenshot({ path: `${OUT}/after_popup_fills_1366x768.png` });
        await p.keyboard.press('Escape'); await sleep(150);
      }
    }
    // the "Back to Song maker" bar (a layer opened from the Song maker), in Advanced and in Simple (8 Dec: it opens in the view in use)
    const LINKED = ['#sp3LinkBack', '#sp3LinkClose', '#gwspLink [data-sl="play"]', '#gwspLink [data-sl="stop"]', '#gwspLink [data-sl="undo"]', '#gwspLink [data-sl="redo"]', '#gwspLink .gwcm-cell:first', '#gwspLink .gwcm-cell:last', '#gwspLink [data-slpage]:first', '#gwspLink [data-slpage]:last', '#gwspAll [data-x="all"]', '#gwspAll [data-x="use"]'];
    for (const [W, H] of [[1920, 1000], [1366, 768]]) for (const md of ['advanced', 'simple']) {
      await p.setViewportSize({ width: W, height: H }); await view(p, 'song');
      await p.evaluate(md => { window.GW_SPARK_TAB?.setMode?.(md); }, md);
      await p.click('.gwarr-layerbtn[data-stem="bass"]'); await sleep(250); await p.click('#gwArrToSpark'); await sleep(2200);
      const m = await p.evaluate(MEASURE, md === 'advanced' ? [...ADV, '#sp3LinkBack', '#sp3LinkClose'] : [...HOST, ...LINKED]);
      check(`${W}x${H} ${md} with the "Back to Song maker" bar: no scroll (${m.sh}/${m.ch}), nothing cut off, all controls + Back / Close clickable (level ${m.lv})`, m.sh <= m.ch + 1 && !m.over.length && !m.bad.length, { over: m.over, bad: m.bad });
      await p.screenshot({ path: `${OUT}/after_${md === 'advanced' ? 'adv' : 'simple'}_linkbar_${W}x${H}.png` });
      await p.click('#sp3LinkClose'); await sleep(300);
    }
    await p.evaluate(() => window.GW_SPARK_TAB?.setMode?.('simple'));
    // a recorded voice adds the Song maker's Voice row under the timeline: it must still fit
    await p.evaluate(() => { const sr = 8000, n = sr, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      document.getElementById('gwspVoiceAudio').src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })); });
    for (const [W, H] of SIZES) {
      await p.setViewportSize({ width: W, height: H }); await view(p, 'song'); await sleep(1200);
      const m = await p.evaluate(MEASURE, [...SONG, '#gwcVoiceRow .lab select', '#gwcVoiceRow .lab input[type=range]', '#gwcVoiceRow .cells']);
      check(`${W}x${H} song with the Voice row (a recorded voice): no scroll (${m.sh}/${m.ch}), nothing cut off, all controls + the Voice row clickable (level ${m.lv})`, m.sh <= m.ch + 1 && !m.over.length && !m.bad.length, { over: m.over, bad: m.bad });
      if (W === 1366) await p.screenshot({ path: `${OUT}/after_song_voicerow_${W}x${H}.png` });
    }
    await p.evaluate(() => { const a = document.getElementById('gwspVoiceAudio'); a.removeAttribute('src'); a.load(); }); await sleep(1500);
    // stage Small / Normal / Large next to the panel (1920x1000 and 1366x768): report the fit
    for (const [W, H] of [[1920, 1000], [1366, 768]]) {
      await p.setViewportSize({ width: W, height: H });
      for (const sv of ['compact', 'large', 'regular']) {
        await p.evaluate(sv => document.querySelector(`[data-gw154-stage-view="${sv}"]`).click(), sv); await sleep(700);
        for (const v of ['song', 'simple', 'adv']) {
          await view(p, v, v === 'simple' ? 'melody' : null); const m = await p.evaluate(MEASURE, ctlFor(v, 'melody'));
          const name = { compact: 'Small', large: 'Large', regular: 'Normal' }[sv], fits = m.sh <= m.ch + 1 && !m.over.length && !m.bad.length;
          if (sv === 'large' && W === 1366) console.log(`INFO  ${W}x${H} stage ${name} ${v}: panel ${m.w}px wide, ${fits ? 'fits' : 'last-resort scroll ' + m.sh + '/' + m.ch + ' boxes ' + m.over.join(',')} (level ${m.lv})`);
          else check(`${W}x${H} stage ${name} ${v}: fits (${m.sh}/${m.ch}, level ${m.lv}, ${m.w}px wide)`, fits, { over: m.over, bad: m.bad.slice(0, 6) });
          if (sv === 'large' && v === 'song') await p.screenshot({ path: `${OUT}/after_song_stage_large_${W}x${H}.png` });
        }
      }
    }
    // the other Sounds tabs look the same as before: no fit classes, their panel keeps its old layout
    const other = await p.evaluate(async () => { const out = {}; for (const id of ['edit', 'loop', 'sfx', 'tone']) { document.getElementById('gwSndTab-' + id)?.click(); await new Promise(r => setTimeout(r, 400)); const pn = document.getElementById('gwSndPane-' + id); const cs = getComputedStyle(pn);
      out[id] = { cls: pn.className, display: cs.display, pad: cs.padding, gutter: cs.scrollbarGutter, oy: cs.overflowY }; } return out; });
    check('the other Sounds tabs keep their old panel layout (block, own scroll, same padding)', Object.values(other).every(o => o.display === 'block' && o.oy === 'auto' && o.pad === '0px 6px 16px 0px' && !/gwfit/.test(o.cls)), other);
    check('no page errors / console errors', !errs.length, errs);
  }
  await b.close();
  return res;
}

(async () => {
  let before = null;
  if (ORIG) { console.log('--- before (original copy, measured the same way) ---'); before = await run(ORIG, 'before', false); }
  console.log('--- after ---');
  const after = await run(WIP, 'after', true);
  console.log('\n--- section height: scrollHeight / visible height (before -> after), inner boxes cut off, controls not reachable ---');
  for (const k of Object.keys(after)) { const a = after[k], b = before && before[k];
    console.log(`${k.padEnd(26)} ${b ? (b.sh + '/' + b.ch).padEnd(10) + ' bad ' + String(b.bad.length).padEnd(3) + ' -> ' : ''}${(a.sh + '/' + a.ch).padEnd(10)} level ${a.lv} cut ${a.over.length} bad ${a.bad.length}`); }
  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})();
