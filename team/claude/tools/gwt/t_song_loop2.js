// Song maker: melody loop markers (red = melody start, purple = melody end, Melody loop row with the two halves) and the
// "Spark Studio" button in the layer picker (opens that layer's exact notes in Spark Studio, Back to Song maker puts the edit in).
// Run: node t_song_loop.js [wip app.html] [orig app.html]   - prints PASS / FAIL per check, screenshots in this folder.
// Copy for the 8 Dec fit / Simple-link / tune work (Claude): repeatable. The drum checks use a FIXED song (Acoustic Rock, seed 424242,
// Pop Kit: no swing, no hi-hat rolls - the two things Spark Studio cannot show exactly), plus one separate check that a SWING kit
// (Jazz, Lo-fi Kit) comes back unchanged when nothing was changed. The layer now opens in the Spark Studio view in use, so these
// Advanced checks pick Advanced first; Back with a change now sets Tune "Mix (old + new + mine)" (12c).
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const WIP = process.argv[2] || '/home/claude/song-wip/app.html', ORIG = process.argv[3] || '/home/claude/song-orig/app.html';
const OUT = __dirname, res = [];
const check = (name, ok, info) => { res.push({ name, ok: !!ok }); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (info === undefined ? '' : '  ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 600))); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function boot(file, vw = 1440, vh = 900) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: vw, height: vh } }); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  p.on('dialog', d => d.dismiss());
  await p.goto('file://' + file); await p.waitForTimeout(3500);
  await p.evaluate(() => document.getElementById('gwMainTabSounds').click()); await p.waitForTimeout(600);
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await p.waitForTimeout(1500);
  return { b, p, errs };
}
// the same plain actions on both builds, so the original build gives the baseline of console messages
async function plainActions(p) {
  await p.evaluate(() => document.getElementById('gwArrPlay').click()); await sleep(1500);
  await p.evaluate(() => document.getElementById('gwArrStop').click()); await sleep(300);
  for (let i = 0; i < 3; i++) { await p.evaluate(() => document.getElementById('gwArrSurprise').click()); await sleep(400); }
  await p.click('.gwarr-layerbtn[data-stem="drums"]'); await sleep(300);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#gwArrLayerPop input[type=checkbox]')].find(x => !x.checked && !x.disabled); b && b.click(); }); await sleep(300);
  await p.keyboard.press('Escape'); await sleep(200);
  await p.evaluate(() => document.getElementById('gwSndTab-instruments').click()); await sleep(800);
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(800);
}

// page-side helpers: what the markers SHOULD be, worked out from the song state (not from the new code)
const HELPERS = () => {
  const A = GW_SONG_ARRANGER, S = A.state;
  const gi = p => { const m = S.partMeta && S.partMeta[p]; return m && Number.isInteger(m.g) ? m.g : p; };
  const expK = () => S.tune === 'mine' && Array.isArray(S.myMelody) && S.myMelody.length ? Math.max(1, Math.min(8, ((S.my && S.my.len && S.my.len.melody) | 0) || 1)) : 4;
  const NEAR = { shaker: 'hat', cowbell: 'hat', ride: 'ohat', crash: 'ohat', rim: 'clap', timp: 'kick', tom1: 'snare', tom2: 'snare', tom3: 'snare' }, DR = ['kick', 'snare', 'clap', 'hat', 'ohat'];
  const near = k => Math.max(0, DR.indexOf(NEAR[k] || k));
  const srt = a => a.sort((x, y) => x[0] - y[0] || x[1] - y[1] || (x[2] || 0) - (y[2] || 0));
  window.__T = {
    gi, expK, near,
    snap() {
      const g = document.getElementById('gwArrGrid'), cols = [...g.querySelectorAll('.gwarr-time')], mel = [...g.querySelectorAll('.gwarr-mel')];
      const box = document.getElementById('gwArrMelLines'), lines = [...(box ? box.querySelectorAll('i') : [])].map(i => ({ c: i.className, x: parseFloat(i.style.left) }));
      const K = expK(), pos = cols.map((_, p) => ((gi(p) % K) + K) % K), half = k => 2 * k + 1 === K ? 's' : 2 * k < K ? 'b' : 'e';
      const expS = [], expE = []; pos.forEach((k, p) => { const c = cols[p]; if (k === 0) expS.push(c.offsetLeft - 3); if (k === K - 1) expE.push(c.offsetLeft + c.offsetWidth + (p === cols.length - 1 ? -2 : 1)); });
      const gotS = lines.filter(l => l.c === 's').map(l => l.x), gotE = lines.filter(l => l.c === 'e').map(l => l.x), same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.6);
      const problems = [];
      if (A.melodyLoop().parts !== K) problems.push('api K ' + A.melodyLoop().parts + ' != ' + K);
      if (mel.length !== S.parts) problems.push('band cells ' + mel.length + ' != parts ' + S.parts);
      mel.forEach((e, p) => { if (+e.dataset.mpos !== pos[p]) problems.push('band pos ' + p); if (e.dataset.half !== half(pos[p])) problems.push('half ' + p); });
      const st = mel.filter(e => e.querySelector('.gwarr-mtag.s')).length, en = mel.filter(e => e.querySelector('.gwarr-mtag.e')).length;
      if (st !== pos.filter(k => k === 0).length) problems.push('start tags ' + st); if (en !== pos.filter(k => k === K - 1).length) problems.push('end tags ' + en);
      if (!same(gotS, expS)) problems.push('red lines ' + JSON.stringify(gotS) + ' want ' + JSON.stringify(expS));
      if (!same(gotE, expE)) problems.push('purple lines ' + JSON.stringify(gotE) + ' want ' + JSON.stringify(expE));
      if (g.offsetHeight && box && (Math.abs(box.offsetTop - g.offsetTop) > 1 || Math.abs(box.offsetHeight - g.offsetHeight) > 1)) problems.push('line height');
      const leg = document.querySelector('.gwarr-legend')?.textContent || ''; if (!/Melody start/.test(leg) || !/Melody end/.test(leg)) problems.push('legend');
      return { ok: !problems.length, problems, K, parts: S.parts, pos: pos.join(''), bpm: S.bpm, loopSec: A.melodyLoop().seconds, reds: gotS.length, purples: gotE.length };
    },
    // exact notes of one Spark Studio track / of layerNotes, in the same shape
    spark(id) { const s = GW_SPARK3.state, drum = id === 'drums' || id === 'fills'; return JSON.stringify(srt(s.T[id].notes.filter(x => x.s < s.bars * 16).map(x => drum ? [x.s, x.k] : [x.s, x.l, x.n]))); },
    layer(id, L) { L = L || A.layerNotes(id); const drum = id === 'drums' || id === 'fills'; return JSON.stringify(srt(L.notes.map(x => drum ? [x.step, near(x.kind)] : [x.step, x.len, x.n]))); },
    exact(id) { const L = A.layerNotes(id), drum = id === 'drums' || id === 'fills'; return JSON.stringify(L.notes.map(x => drum ? [x.step, x.kind] : [x.step, x.len, x.n]).sort((a, b) => a[0] - b[0] || String(a[1]).localeCompare(String(b[1])) || (a[2] || 0) - (b[2] || 0))); }
  };
  return true;
};
const snap = p => p.evaluate(() => __T.snap());
async function openSpark(p, stem) {
  await p.evaluate(() => window.GW_SPARK_TAB?.setMode?.('advanced')); // 8 Dec: the layer opens in the view in use - these checks are for Advanced
  await p.evaluate(() => document.getElementById('gwArrGridWrap').scrollIntoView({ block: 'center' }));
  await p.click(`.gwarr-layerbtn[data-stem="${stem}"]`); await sleep(300);
  await p.click('#gwArrToSpark');
  for (let i = 0; i < 50; i++) { if (await p.evaluate(s => window.GW_SPARK3?.link?.().id === s && !!document.getElementById('gwSpark3')?.offsetParent, stem)) return true; await sleep(100); }
  return false;
}
const songVisible = p => p.evaluate(() => !!document.getElementById('gwArrGrid')?.offsetParent);

(async () => {
  // ---------- baseline: the original build, same plain actions ----------
  let base = [];
  { const { b, p, errs } = await boot(ORIG); await plainActions(p); base = errs.slice(); await b.close(); }
  console.log('baseline messages (original build):', JSON.stringify([...new Set(base)]));

  const { b, p, errs } = await boot(WIP, 1920, 1000);
  await p.evaluate(HELPERS);
  await p.evaluate(() => document.querySelector('[data-gw154-stage-view="compact"]')?.click()); await sleep(500); // small stage = a wider Song maker
  await p.evaluate(() => { const A = GW_SONG_ARRANGER; A.generate(true); A.refresh(true); }); await sleep(300);

  const diag = await p.evaluate(() => { const d = window.GW_RUN_V1570_SONG_MAKER_TEST?.(); return d && { pass: d.pass, cells: d.cells, parts: d.parts }; });
  check('0 the Song maker own self-test still passes (cells, energy, layer buttons, needle)', diag && diag.pass, diag);
  // 1. default song (Song maker's own tune): 4-part loop
  let s0 = await snap(p);
  check('1 markers: default song (own tune) = 4-part loop, red/purple lines and Melody loop row in place', s0.ok && s0.K === 4, s0);
  check('1b loop length follows the speed (4 parts x 8 beats / BPM)', Math.abs(s0.loopSec - 4 * 8 * 60 / s0.bpm) < 1e-6, { loopSec: s0.loopSec, bpm: s0.bpm });
  const real = await p.evaluate(() => { const A = GW_SONG_ARRANGER, S = A.state, keep = S.energy.slice(); S.energy = S.energy.map(() => 'intense');
    try { const r = [...Array(S.parts).keys()].map(q => A.melodyNotes(q).map(n => n[0]).join(',')); const n = S.parts, rep = [...Array(Math.max(0, n - 4)).keys()].every(q => r[q] === r[q + 4]);
      return { rep, halvesDiffer: r[0] !== r[2] || r[1] !== r[3], rhythm: r.slice(0, 4) }; } finally { S.energy = keep; } });
  check('1c the tune really repeats every 4 parts (rhythm of part p = part p+4) and its 2nd half differs from the 1st', real.rep && real.halvesDiffer, real);
  // owner-like song for the screenshot: 6 parts
  await p.evaluate(() => { const A = GW_SONG_ARRANGER; A.state.sel = new Set(); while (A.state.parts > 6) A.removeParts(); }); await sleep(300);
  await p.evaluate(() => document.getElementById('gwArrGridWrap').scrollIntoView({ block: 'center' })); await sleep(300);
  s0 = await snap(p); check('1d 6-part song (like the owner\'s): start at part 1 and 5, end after part 4', s0.ok && s0.pos === '012301' && s0.reds === 2 && s0.purples === 1, s0);
  await p.screenshot({ path: OUT + '/shot1_markers_own_tune.png' });

  // 2. tempo change
  await p.evaluate(() => { const e = document.getElementById('gwArrBpm'); e.value = e.value === 'fast' ? 'slow' : 'fast'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(400);
  let s1 = await snap(p); check('2 speed change: same parts, lines moved with the grid, loop seconds follow the new BPM', s1.ok && s1.bpm !== s0.bpm && Math.abs(s1.loopSec - 4 * 8 * 60 / s1.bpm) < 1e-6
    && (await p.evaluate(K => document.querySelector('.gwarr-melhead').title.includes(K), (s => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; })(4 * 8 * 60 / s1.bpm))), s1);

  // 3. duplicate only the first phrase (= the beginning): the melody starts again with no ending in between
  const beforeDup = await snap(p);
  await p.click('[data-phdup="0"]'); await sleep(400);
  let s2 = await snap(p); check('3 duplicate first phrase: parts 1-2 copied, melody restarts at part 3 (red, no purple before it)', s2.ok && s2.pos.startsWith('0101') && s2.parts === beforeDup.parts + 2, s2);
  await p.screenshot({ path: OUT + '/shot2_beginning_repeated.png' });
  // 4. move and remove
  await p.evaluate(() => GW_SONG_ARRANGER.movePart(0, 6)); await sleep(300);
  let s3 = await snap(p); check('4 move a phrase: markers follow the moved parts', s3.ok && s3.pos !== s2.pos, s3);
  await p.evaluate(() => document.getElementById('gwArrRemovePart').click()); await sleep(300);
  let s4 = await snap(p); check('4b remove a phrase: markers still right', s4.ok && s4.parts === s3.parts - 2, s4);
  // 5. undo / redo
  for (let i = 0; i < 3; i++) { await p.evaluate(() => document.getElementById('gwArrUndo').click()); await sleep(250); }
  let s5 = await snap(p); check('5 undo x3: back to the song before Duplicate, markers too', s5.ok && s5.pos === beforeDup.pos && s5.parts === beforeDup.parts, s5);
  await p.evaluate(() => document.getElementById('gwArrRedo').click()); await sleep(250);
  let s6 = await snap(p); check('5b redo: markers of the duplicated song again', s6.ok && s6.pos === s2.pos, s6);

  // 6. other loop lengths: library melodies (2 parts and 1 part) and an own 3-part melody
  const lib = await p.evaluate(() => { const L = GW_SONG_ARRANGER.melodyLib(); return { two: L.find(m => m.parts === 2)?.id, one: L.find(m => m.parts === 1)?.id }; });
  await p.evaluate(id => { const e = document.getElementById('gwArrLib'); e.value = id; e.dispatchEvent(new Event('change', { bubbles: true })); }, lib.two); await sleep(500);
  let s7 = await snap(p); check('6 library melody of 2 parts: loop = 2 parts (start every 2 parts, half = 1 part)', s7.ok && s7.K === 2, s7);
  await p.evaluate(() => document.getElementById('gwArrGridWrap').scrollIntoView({ block: 'center' })); await sleep(200);
  await p.screenshot({ path: OUT + '/shot3_markers_2part_melody.png' });
  await p.evaluate(id => { const e = document.getElementById('gwArrLib'); e.value = id; e.dispatchEvent(new Event('change', { bubbles: true })); }, lib.one); await sleep(500);
  let s8 = await snap(p); check('6b library melody of 1 part: every part starts and ends a melody (halves = its 2 bars)', s8.ok && s8.K === 1 && s8.reds === s8.parts && s8.purples === s8.parts, s8);
  await p.evaluate(() => { const A = GW_SONG_ARRANGER; A.setMyMelody([{ step: 0, len: 8, deg: 0 }, { step: 40, len: 8, deg: 2 }, { step: 70, len: 8, deg: 4 }]); A.setMyLen('melody', 3); A.refresh(); }); await sleep(300);
  let s9 = await snap(p); check('6c own 3-part melody: loop = 3 parts, the middle part is split (beginning | ending)', s9.ok && s9.K === 3 && (await p.evaluate(() => document.querySelector('.gwarr-mel[data-mpos="1"]')?.dataset.half)) === 's', s9);

  // 7. save / load through the .sb3 song comment (GW_SONG_RECIPE carrier) + loadRecipe
  const rt = await p.evaluate(() => { const A = GW_SONG_ARRANGER, R = GW_SONG_RECIPE, before = __T.snap();
    const back = R.parseComment(R.commentFor(R.makeRecipe(A.state, null, { name: 'loop test' }), 0).text);
    A.setMyMelody(null); A.state.tune = 'mix'; A.generate(true); A.refresh(true); const mid = __T.snap(); A.loadRecipe(back); const after = __T.snap();
    return { before, mid: mid.K, after }; });
  check('7 save/load (.sb3 comment carrier -> loadRecipe): same loop and markers as before saving', rt.after.ok && rt.after.K === rt.before.K && rt.after.pos === rt.before.pos && rt.mid === 4 && rt.before.K === 3, { before: rt.before.pos + ' K' + rt.before.K, after: rt.after.pos + ' K' + rt.after.K });

  // 8. while playing + Surprise
  await p.evaluate(() => { const A = GW_SONG_ARRANGER; A.setMyMelody(null); A.state.tune = 'mix'; A.state.libMel = ''; A.generate(true); A.refresh(true); }); await sleep(300);
  await p.evaluate(() => document.getElementById('gwArrPlay').click()); await sleep(1500);
  const playing = await p.evaluate(() => document.getElementById('gwArrPlay').getAttribute('aria-pressed') === 'true' || !!document.querySelector('.gwarr-time.now'));
  await p.evaluate(() => document.querySelector('.gwarr-cell[data-cell="bass:2"]').click()); await sleep(400);
  let s10 = await snap(p); check('8 while playing (and after a square change during play): markers right', playing && s10.ok, { playing, s10 });
  await p.evaluate(() => document.getElementById('gwArrStop').click()); await sleep(300);
  let surpriseOk = true, seenK = new Set();
  for (let i = 0; i < 8; i++) { await p.evaluate(() => document.getElementById('gwArrSurprise').click()); await sleep(350); const s = await snap(p); seenK.add(s.K); if (!s.ok) { surpriseOk = false; console.log('   surprise', i, JSON.stringify(s)); } }
  check('8b Surprise x8: markers always match the new tune', surpriseOk, { loopLengthsSeen: [...seenK] });

  // 9. layer picker: the button is next to the layer name on every row; layer changes still work
  await p.evaluate(() => { const A = GW_SONG_ARRANGER; A.setMyMelody(null); A.state.tune = 'mix'; A.state.libMel = ''; A.generate(true); A.refresh(true); }); await sleep(300);
  await p.evaluate(() => document.getElementById('gwArrGridWrap').scrollIntoView({ block: 'center' })); await sleep(200);
  const pops = [];
  for (const stem of ['melody', 'backing', 'bass', 'drums', 'fills']) {
    await p.click(`.gwarr-layerbtn[data-stem="${stem}"]`); await sleep(250);
    pops.push(await p.evaluate(stem => { const pop = document.getElementById('gwArrLayerPop'), btn = document.getElementById('gwArrToSpark'), title = pop.querySelector('.gwarr-pop-title b');
      const r = btn?.getBoundingClientRect(), pr = pop.getBoundingClientRect();
      return { stem, shown: !pop.hidden, text: btn?.textContent.trim(), icon: !!btn?.querySelector('i.fa-solid.fa-bolt'), tip: (btn?.title || '').length > 40, nextToName: btn?.parentElement === title?.parentElement && title?.textContent.endsWith('layers'), inside: !!r && r.right <= pr.right + 0.5 && r.left >= pr.left, emoji: /[\u{1F300}-\u{1FAFF}☀-➿]/u.test(pop.textContent) }; }, stem));
    if (stem === 'drums') await p.screenshot({ path: OUT + '/shot4_layer_popup_button.png' });
    await p.keyboard.press('Escape'); await sleep(150);
  }
  check('9 "Spark Studio" button with icon + tooltip right next to the layer name, on all 5 layer rows, no emoji', pops.every(x => x.shown && x.text === 'Spark Studio' && x.icon && x.tip && x.nextToName && x.inside && !x.emoji), pops);
  await p.click('.gwarr-layerbtn[data-stem="backing"]'); await sleep(250);
  const lay = await p.evaluate(() => { const before = GW_SONG_ARRANGER.state.inst.backing.slice(); const box = [...document.querySelectorAll('#gwArrLayerPop input[type=checkbox]')].find(x => !x.checked && !x.disabled); box.click();
    return { before, after: GW_SONG_ARRANGER.state.inst.backing.slice(), stillButton: !!document.getElementById('gwArrToSpark') }; });
  check('9b layer change still works (and the popup keeps the button)', lay.after.length === lay.before.length + 1 && lay.stillButton, lay);
  await p.evaluate(() => document.getElementById('gwArrUndo').click()); await sleep(200); await p.keyboard.press('Escape');

  // 10. drums -> Spark Studio: the same notes (a plain 8-part timeline again: part n plays melody piece n)
  // a FIXED song for the drum checks (repeatable): Acoustic Rock, seed 424242, Pop Kit - no swing, no hi-hat rolls
  const FIXED = () => { const A = GW_SONG_ARRANGER; A.state.partMeta = []; A.state.sel = new Set(); while (A.state.parts > 8) A.removeParts(); while (A.state.parts < 8) A.addPart(); const S = A.state; S.genres = []; S.moods = []; S.themes = []; S.styleSections = []; S.sound = 'modern'; S.space = 'stereo'; S.libMel = ''; A.setMyMelody(null); S.tune = 'mix'; S.my = {}; S.seed = 424242; A.setStyle({ genre: 'rock', mood: 'happy', theme: 'gaming' }); A.generate(false); A.refresh(true); };
  await p.evaluate(FIXED); await sleep(300);
  const fx = await p.evaluate(() => ({ genre: GW_SONG_ARRANGER.state.genre, drums: JSON.stringify(GW_SONG_ARRANGER.state.inst.drums), swing: GW_SONG_ARRANGER.genres.find(g => g.id === GW_SONG_ARRANGER.state.genre).swing }));
  check('10.0 fixed song for the drum checks: Acoustic Rock, Pop Kit, no swing', fx.genre === 'rock' && fx.drums === '["Pop Kit"]' && fx.swing === 0, fx);
  const d0 = await p.evaluate(() => ({ my: JSON.stringify(GW_SONG_ARRANGER.state.my?.drums || null), exact: __T.exact('drums'), spark: __T.layer('drums'), L: GW_SONG_ARRANGER.layerNotes('drums'), K: __T.expK() }));
  const opened = await openSpark(p, 'drums'); await sleep(400);
  const sp = await p.evaluate(() => ({ adv: document.body.classList.contains('gwsp-adv'), vis: !!document.getElementById('gwSpark3')?.offsetParent, sel: GW_SPARK3.state.sel, bars: GW_SPARK3.state.bars, kit: GW_SPARK3.state.kit, notes: __T.spark('drums'),
    bar: !document.getElementById('sp3Link')?.hidden && document.getElementById('sp3Link')?.textContent || '' }));
  check('10 drums: Spark Studio opens (Advanced, Drums picked) with exactly the notes the Song maker plays, one whole melody long', opened && sp.adv && sp.vis && sp.sel === 'drums' && sp.bars === 2 * d0.L.parts && d0.L.parts === d0.K && sp.notes === d0.spark && sp.kit === d0.L.kit && /Back to Song maker/.test(sp.bar),
    { opened, adv: sp.adv, sel: sp.sel, bars: sp.bars, loopParts: d0.L.parts, notes: d0.L.notes.length, same: sp.notes === d0.spark, kit: sp.kit });
  await p.evaluate(() => document.getElementById('gwSpark3').scrollIntoView({ block: 'start' })); await sleep(300);
  await p.screenshot({ path: OUT + '/shot5_spark_drums_from_song.png' });
  // 10b. nothing changed -> Back changes nothing
  await p.click('#sp3LinkBack'); await sleep(600);
  const d1 = await p.evaluate(() => ({ my: JSON.stringify(GW_SONG_ARRANGER.state.my?.drums || null), exact: __T.exact('drums'), status: document.getElementById('gwArrStatus')?.textContent || '' }));
  check('10b Back without a change: Song maker back, drums untouched', (await songVisible(p)) && d1.my === d0.my && d1.exact === d0.exact && /Nothing changed/.test(d1.status), d1.status);
  // 10c. the loaded notes really are what plays: put them in unchanged with the normal arrow, the Song maker plays the same hits
  await openSpark(p, 'drums'); await sleep(300);
  await p.evaluate(() => { GW_SONG_ARRANGER.pushUndo(); GW_SPARK3.useTrack('drums', true); });
  const d2 = await p.evaluate(() => ({ exact: __T.exact('drums'), link: GW_SPARK3.link().id }));
  check('10c sending the loaded drums unchanged makes the Song maker play the very same hits and kinds (rim/shaker/crash kept)', d2.exact === d0.exact && d2.link === null, { same: d2.exact === d0.exact });
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(500);
  await p.evaluate(() => document.getElementById('gwArrUndo').click()); await sleep(300);
  check('10d Undo puts the made-up drums back', (await p.evaluate(() => JSON.stringify(GW_SONG_ARRANGER.state.my?.drums || null))) === d0.my && (await p.evaluate(() => __T.exact('drums'))) === d0.exact);
  // 10e. a SWING kit (Jazz: swing 0.33, Lo-fi Kit) - Spark Studio cannot show swing exactly, but Back WITHOUT a change keeps the made-up drums exactly
  await p.evaluate(() => { const A = GW_SONG_ARRANGER; A.setStyle({ genre: 'jazz' }); A.generate(false); A.refresh(true); }); await sleep(300);
  const j0 = await p.evaluate(() => ({ my: JSON.stringify(GW_SONG_ARRANGER.state.my?.drums || null), exact: __T.exact('drums'), swing: GW_SONG_ARRANGER.genres.find(g => g.id === GW_SONG_ARRANGER.state.genre).swing, kit: JSON.stringify(GW_SONG_ARRANGER.state.inst.drums), tune: GW_SONG_ARRANGER.state.tune }));
  const jOpen = await openSpark(p, 'drums'); await sleep(400);
  await p.click('#sp3LinkBack'); await sleep(600);
  const j1 = await p.evaluate(() => ({ my: JSON.stringify(GW_SONG_ARRANGER.state.my?.drums || null), exact: __T.exact('drums'), tune: GW_SONG_ARRANGER.state.tune, status: document.getElementById('gwArrStatus')?.textContent || '' }));
  check('10e swing kit (Jazz, Lo-fi Kit, swing 0.33): Back to Song maker without a change keeps the made-up drums exactly (and the tune)', jOpen && j0.swing > 0 && (await songVisible(p)) && j1.my === j0.my && j1.exact === j0.exact && j1.tune === j0.tune && /Nothing changed/.test(j1.status), { swing: j0.swing, kit: j0.kit, same: j1.exact === j0.exact, status: j1.status });
  await p.evaluate(FIXED); await sleep(300);

  // 11. edit one drum hit with the mouse in the piano roll, Back -> the Song maker plays it; Undo / Redo
  await openSpark(p, 'drums'); await sleep(300);
  const add = await p.evaluate(() => { const st = GW_SPARK3.state, N = st.T.drums.notes, s = [1, 3, 5, 7, 9, 11, 13, 15, 2, 6, 10, 14].find(x => !N.some(n => n.s === x && n.k === 0)); const ed = document.getElementById('sp3Ed'); ed.scrollIntoView({ block: 'center' });
    return { s, n: N.length }; });
  const pt = await p.evaluate(s => { const st = GW_SPARK3.state, ed = document.getElementById('sp3Ed'), r = ed.getBoundingClientRect(), cw = Math.round(18 * st.zoom); return { x: r.left + s * cw - st.x + cw / 2, y: r.top + 15 }; }, add.s);
  await p.mouse.click(pt.x, pt.y); await sleep(300);
  const ed1 = await p.evaluate(s => ({ n: GW_SPARK3.state.T.drums.notes.length, has: GW_SPARK3.state.T.drums.notes.some(x => x.s === s && x.k === 0), spark: __T.spark('drums') }), add.s);
  check('11 a mouse click in the drum roll adds a kick', ed1.has && ed1.n === add.n + 1, { step: add.s, before: add.n, after: ed1.n });
  await p.screenshot({ path: OUT + '/shot6_spark_drums_edited.png' });
  await p.click('#sp3LinkBack'); await sleep(600);
  const ed2 = await p.evaluate(s => { const A = GW_SONG_ARRANGER, my = A.state.my?.drums || []; const L = A.layerNotes('drums');
    return { visible: !!document.getElementById('gwArrGrid')?.offsetParent, inMy: my.some(x => x.step === s && x.kind === 'kick'), plays: L.notes.some(x => x.step === s && x.kind === 'kick'), sameAsSpark: __T.layer('drums', L) === __T.spark('drums'), len: A.state.my?.len?.drums, undo: !document.getElementById('gwArrUndo').disabled, status: document.getElementById('gwArrStatus')?.textContent || '' }; }, add.s);
  check('11b Back to Song maker: the Song maker now plays the edited drums (new kick in what it schedules)', ed2.visible && ed2.inMy && ed2.plays && ed2.sameAsSpark && ed2.len === d0.L.parts && ed2.undo && /from Spark Studio/.test(ed2.status), ed2);
  await p.evaluate(() => document.getElementById('gwArrPlay').click()); await sleep(1500); await p.evaluate(() => document.getElementById('gwArrStop').click()); await sleep(200);
  await p.evaluate(() => document.getElementById('gwArrUndo').click()); await sleep(300);
  const ed3 = await p.evaluate(() => ({ my: JSON.stringify(GW_SONG_ARRANGER.state.my?.drums || null), exact: __T.exact('drums') }));
  check('11c Song maker Undo: the made-up drums are back (exactly)', ed3.my === d0.my && ed3.exact === d0.exact);
  await p.evaluate(() => document.getElementById('gwArrRedo').click()); await sleep(300);
  check('11d Redo: the edited drums again', await p.evaluate(s => GW_SONG_ARRANGER.layerNotes('drums').notes.some(x => x.step === s && x.kind === 'kick'), add.s));
  await p.evaluate(() => document.getElementById('gwArrUndo').click()); await sleep(200);

  // 12. melody: whole 4-part melody (= melodyNotes of parts 1-4), right-click removes a note, Back keeps the Song maker's instruments
  const m0 = await p.evaluate(() => { const A = GW_SONG_ARRANGER, S = A.state, K = __T.expK(), out = [];
    for (let k = 0; k < K; k++) { const ps = [...Array(S.parts).keys()].filter(q => __T.gi(q) % K === k), q = ps.find(x => S.grid.melody[x]) ?? ps[0];
      A.melodyNotes(q).forEach(([st, len, n]) => out.push([k * 32 + Math.round(st), Math.max(1, Math.round(len / 0.92)), n])); }
    out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]); return { K, ref: JSON.stringify(out), inst: JSON.stringify(S.inst.melody), tune: S.tune, exact: __T.exact('melody') }; });
  await openSpark(p, 'melody'); await sleep(300);
  const m1 = await p.evaluate(() => ({ bars: GW_SPARK3.state.bars, notes: __T.spark('melody'), first: GW_SPARK3.state.T.melody.notes.slice().sort((a, b) => a.s - b.s)[0] }));
  check('12 melody: Spark Studio gets the whole melody (4 parts = 8 bars), note for note the same as the Song maker\'s melodyNotes', m1.bars === 2 * m0.K && m1.notes === m0.ref, { bars: m1.bars, same: m1.notes === m0.ref });
  const rc = await p.evaluate(x => { const st = GW_SPARK3.state, wrap = document.getElementById('sp3EdWrap'), ed = document.getElementById('sp3Ed'); ed.scrollIntoView({ block: 'center' }); wrap.scrollTop = Math.max(0, (84 - x.n) * 15 - 60);
    const r = ed.getBoundingClientRect(), cw = Math.round(18 * st.zoom); return { x: r.left + x.s * cw - st.x + cw / 2, y: r.top + (84 - x.n) * 15 + 7 }; }, m1.first);
  await sleep(200); await p.mouse.click(rc.x, rc.y, { button: 'right' }); await sleep(300);
  const m2 = await p.evaluate(x => !GW_SPARK3.state.T.melody.notes.some(n => n.s === x.s && n.n === x.n), m1.first);
  check('12b right-click in the piano roll removes that melody note', m2, m1.first);
  await p.click('#sp3LinkBack'); await sleep(600);
  const m3 = await p.evaluate(x => { const A = GW_SONG_ARRANGER, S = A.state; return { tune: S.tune, len: S.my?.len?.melody, inst: JSON.stringify(S.inst.melody), gone: !A.layerNotes('melody').notes.some(n => n.step === x.s && n.n === x.n), spark: __T.spark('melody'), song: __T.layer('melody'), marks: __T.snap() }; }, m1.first);
  check('12c Back: Song maker plays the edited melody (note gone), still a 4-part loop, same instruments as before, Tune "Mix (old + new + mine)"', m3.tune === 'mixmine' && m3.len === m0.K && m3.gone && m3.spark === m3.song && m3.inst === m0.inst && m3.marks.ok && m3.marks.K === m0.K, { tune: m3.tune, len: m3.len, inst: m3.inst, marks: m3.marks.ok });
  await p.evaluate(() => document.getElementById('gwArrUndo').click()); await sleep(300);
  check('12d Undo: the Song maker\'s own tune is back', await p.evaluate(x => GW_SONG_ARRANGER.state.tune === x.tune && __T.exact('melody') === x.exact, m0));

  // 13. backing: +1 semitone in Spark Studio, go back with the Song maker TAB (not the button)
  const b0 = await p.evaluate(() => ({ L: GW_SONG_ARRANGER.layerNotes('backing'), my: JSON.stringify(GW_SONG_ARRANGER.state.my?.backing || null) }));
  await openSpark(p, 'backing'); await sleep(300);
  const b1 = await p.evaluate(() => __T.spark('backing'));
  await p.click('#sp3SemiUp'); await sleep(200);
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(600);
  const b2 = await p.evaluate(b0 => { const A = GW_SONG_ARRANGER, L = A.layerNotes('backing'); return { up: L.notes.length === b0.L.notes.length && L.notes.every((x, i) => x.n === b0.L.notes[i].n + 1 && x.step === b0.L.notes[i].step), link: GW_SPARK3.link().id }; }, b0);
  check('13 backing: Spark gets the same chords; +1 then the Song maker tab -> the Song maker plays them a semitone up', b1 === (await p.evaluate(L => __T.layer('backing', L), b0.L)) && b2.up && b2.link === null, b2);
  await p.evaluate(() => document.getElementById('gwArrUndo').click()); await sleep(300);
  check('13b Undo: backing made-up again', (await p.evaluate(() => JSON.stringify(GW_SONG_ARRANGER.state.my?.backing || null))) === b0.my);

  // 14. bass and fills open too; close (x) keeps the Song maker as it was; a song changed meanwhile is not overwritten; Spark undo of the load
  const f0 = await p.evaluate(() => ({ bass: __T.exact('bass'), fills: __T.exact('fills') }));
  await openSpark(p, 'fills'); await sleep(200);
  const f1 = await p.evaluate(() => ({ same: __T.spark('fills') === __T.layer('fills'), bars: GW_SPARK3.state.bars }));
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(400);
  check('14 fills: opens with the same hits; going back unchanged changes nothing', f1.same && (await p.evaluate(() => __T.exact('fills'))) === f0.fills, f1);
  await openSpark(p, 'bass'); await sleep(200);
  const bs = await p.evaluate(() => __T.spark('bass') === __T.layer('bass'));
  await p.click('#sp3OctUp'); await sleep(150); await p.click('#sp3LinkClose'); await sleep(150);
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(400);
  check('14b bass: same notes in Spark; edit then Close (x) -> the Song maker keeps its own bass', bs && (await p.evaluate(() => __T.exact('bass'))) === f0.bass);
  await openSpark(p, 'bass'); await sleep(200);
  await p.click('#sp3SemiDn'); await sleep(150);
  await p.evaluate(() => { const A = GW_SONG_ARRANGER; A.generate(true); A.refresh(true); }); // the song changes while Spark Studio is open
  const g1 = await p.evaluate(() => __T.exact('bass'));
  await p.click('#sp3LinkBack'); await sleep(500);
  check('14c the Song maker song changed meanwhile -> Back does not overwrite it, and says why', (await p.evaluate(() => __T.exact('bass'))) === g1 && /changed since/.test(await p.evaluate(() => document.getElementById('gwArrStatus')?.textContent || '')));
  await openSpark(p, 'bass'); await sleep(200);
  const g2 = await p.evaluate(() => __T.exact('bass'));
  await p.click('#sp3SemiUp'); await sleep(100); await p.click('#sp3Undo'); await sleep(100); await p.click('#sp3Undo'); await sleep(100);
  await p.click('#sp3LinkBack'); await sleep(500);
  check('14d Spark Undo back past the load -> Back changes nothing', (await p.evaluate(() => __T.exact('bass'))) === g2);
  await openSpark(p, 'drums'); await sleep(200);
  await p.evaluate(() => document.getElementById('sp3Play').click()); await sleep(1200); await p.evaluate(() => document.getElementById('sp3Stop').click()); await sleep(200);
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(400);
  check('14e Spark Studio plays the loaded part (no errors), Song maker tab back', await songVisible(p));

  // 15. small window
  await p.setViewportSize({ width: 1000, height: 760 }); await sleep(600);
  await p.evaluate(() => document.querySelector('[data-gw154-stage-view="regular"]')?.click()); await sleep(400);
  await p.evaluate(() => document.getElementById('gwArrGridWrap').scrollIntoView({ block: 'center' })); await sleep(300);
  let s11 = await snap(p);
  await p.click('.gwarr-layerbtn[data-stem="bass"]'); await sleep(250);
  const small = await p.evaluate(() => { const pop = document.getElementById('gwArrLayerPop'), btn = document.getElementById('gwArrToSpark'), r = btn.getBoundingClientRect(), pr = pop.getBoundingClientRect(), t = pop.querySelector('.gwarr-pop-title b').getBoundingClientRect();
    return { inside: r.right <= pr.right + 0.5 && r.left >= pr.left, sameRow: Math.abs((r.top + r.bottom) / 2 - (t.top + t.bottom) / 2) < 6, tags: [...document.querySelectorAll('.gwarr-mtag')].every(e => e.offsetWidth > 0) }; });
  await p.screenshot({ path: OUT + '/shot7_small_window.png' });
  await p.keyboard.press('Escape');
  check('15 small window: markers right, button fits next to the name, Start/End tags visible', s11.ok && small.inside && small.sameRow && small.tags, { s11: s11.ok, small });

  // ---------- errors ----------
  const fresh = [...new Set(errs)].filter(e => !base.includes(e));
  check('no new page errors or console errors (compared with the original build)', !fresh.length, fresh.length ? fresh : 'messages seen: ' + JSON.stringify([...new Set(errs)]));
  await b.close();
  const bad = res.filter(r => !r.ok);
  console.log('\n' + (bad.length ? 'FAIL' : 'PASS') + ': ' + (res.length - bad.length) + ' / ' + res.length + ' checks passed' + (bad.length ? ' - failed: ' + bad.map(r => r.name.split(' ')[0]).join(', ') : ''));
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
