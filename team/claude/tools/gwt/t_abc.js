// A) a Song maker layer opens in the Spark Studio view in use (Simple or Advanced), same bar, same send-back path, the notes stay
//    when switching views; B) Advanced note editor: brush / brush-with-X cursors, left drag paints, right drag erases (one Undo step);
// C) Tune "Mix (old + new + mine)": set after Back to Song maker, kept edits, warning before Mix / Classic / Fresh, Undo, save/load.
// Run: node t_abc.js [app.html]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = process.argv[2] || '/home/claude/song-wip2/app.html', OUT = __dirname;
let pass = 0, fail = 0;
const check = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (info === undefined ? '' : '  ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 600))); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
  await p.goto('file://' + FILE); await p.waitForTimeout(3500);
  await p.evaluate(() => document.getElementById('gwMainTabSounds').click()); await sleep(400);
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(900);
  // a fixed song: Acoustic Rock (no swing, Pop Kit), 8 parts, Mix tunes
  const FIXED = () => { const A = GW_SONG_ARRANGER, S = A.state; S.genres = []; S.moods = []; S.themes = []; S.styleSections = []; S.sound = 'modern'; S.space = 'stereo'; S.libMel = ''; A.setMyMelody(null); S.tune = 'mix'; S.my = {};
    S.partMeta = []; S.sel = new Set(); while (S.parts > 8) A.removeParts(); while (S.parts < 8) A.addPart(); S.seed = 424242; A.setStyle({ genre: 'rock', mood: 'happy', theme: 'gaming' }); A.generate(false); A.refresh(true); };
  await p.evaluate(FIXED); await sleep(300);
  const exact = id => p.evaluate(id => JSON.stringify(GW_SONG_ARRANGER.layerNotes(id).notes.map(x => [x.step, x.len, x.n, x.kind]).sort()), id);
  const mode = () => p.evaluate(() => document.body.classList.contains('gwsp-adv') ? 'advanced' : 'simple');
  async function open(stem) { await p.click(`.gwarr-layerbtn[data-stem="${stem}"]`); await sleep(250); await p.click('#gwArrToSpark');
    for (let i = 0; i < 40; i++) { if (await p.evaluate(s => window.GW_SPARK3?.link?.().id === s, stem)) return true; await sleep(100); } return false; }

  // ---------------- A: Simple ----------------
  check('A0 Spark Studio starts in Simple (the view in use)', (await mode()) === 'simple');
  const bass0 = await exact('bass');
  const opened = await open('bass'); await sleep(600);
  const a1 = await p.evaluate(() => { const L = document.getElementById('gwspLink'), bar = document.getElementById('sp3Link'), st = GW_SPARK3.state;
    const sel = document.querySelector('#gwSparkHost .gwsh-parts button[aria-selected="true"]')?.dataset.part;
    const on = [...L.querySelectorAll('.gwcm-cell.on')].map(c => c.dataset.col + ':' + c.dataset.row).sort();
    return { adv: document.body.classList.contains('gwsp-adv'), sel, box: !!L.offsetParent, own: !!document.getElementById('gwsp-bass')?.offsetParent, bar: !!bar.offsetParent && /Back to Song maker/.test(bar.textContent),
      pages: L.querySelectorAll('[data-slpage]').length, bars: st.bars, rows: L.querySelectorAll('.gwcm-lab').length, on, n: st.T.bass.notes.length,
      page0: st.T.bass.notes.filter(x => x.s < 32).length, title: L.querySelector('.gwcm-title').textContent.trim() }; });
  check('A1 the layer popup "Spark Studio" opens Bass in SIMPLE (the view in use): Bass part picked, its squares shown, the same "Back to Song maker" bar', opened && !a1.adv && a1.sel === 'bass' && a1.box && !a1.own && a1.bar && a1.rows === 8 && a1.title === 'Bass', a1);
  check('A1b Simple shows the loaded notes: one page per 2 bars, squares on where the notes start', a1.pages === (a1.bars > 2 ? a1.bars / 2 : 0) && a1.on.length > 0 && a1.on.length <= a1.page0, { pages: a1.pages, bars: a1.bars, on: a1.on.length, notesOnPage: a1.page0 });
  await p.screenshot({ path: OUT + '/abc_A_simple_bass_linked.png' });
  // add a square in Simple (an empty cell on page 1)
  // an empty square whose time no bass note covers (the bass plays one note at a time)
  const add = await p.evaluate(() => { const L = document.getElementById('gwspLink'), N = GW_SPARK3.state.T.bass.notes, free = c => !N.some(y => y.s <= c * 2 && y.s + y.l > c * 2);
    const c = [...L.querySelectorAll('.gwcm-cell:not(.on)')].find(x => free(+x.dataset.col)) || [...L.querySelectorAll('.gwcm-cell:not(.on)')][5]; return { col: +c.dataset.col, row: +c.dataset.row, n: N.length, free: free(+c.dataset.col) }; });
  await p.click(`#gwspLink .gwcm-cell[data-col="${add.col}"][data-row="${add.row}"]`); await sleep(250);
  const a2 = await p.evaluate(a => { const st = GW_SPARK3.state, N = st.T.bass.notes, x = N.find(y => y.s === a.col * 2); const k = GW_SONG_ARRANGER.keyInfo(); return { n: N.length, x, inScale: x ? k.scale.includes((((x.n - k.root) % 12) + 12) % 12) : false, on: !!document.querySelector(`#gwspLink .gwcm-cell[data-col="${a.col}"][data-row="${a.row}"]`)?.classList.contains('on') }; }, add);
  check('A2 tapping a square in Simple adds an 8th note of the song\'s scale to the same Spark Studio data', a2.n >= add.n && a2.x && a2.x.l === 2 && a2.inScale && a2.on, a2);
  // switch to Advanced and back: the notes stay
  await p.click('#gwSparkHost .gwsh-mode button[data-m="advanced"]'); await sleep(700);
  const a3 = await p.evaluate(a => ({ adv: document.body.classList.contains('gwsp-adv'), vis: !!document.getElementById('gwSpark3')?.offsetParent, sel: GW_SPARK3.state.sel, has: GW_SPARK3.state.T.bass.notes.some(y => y.s === a.col * 2), bar: !!document.getElementById('sp3Link')?.offsetParent, link: GW_SPARK3.link().id }), add);
  check('A3 switching to Advanced keeps the loaded notes (+ the new one), Bass picked, the same bar, still linked', a3.adv && a3.vis && a3.sel === 'bass' && a3.has && a3.bar && a3.link === 'bass', a3);
  await p.screenshot({ path: OUT + '/abc_A_advanced_same_notes.png' });
  await p.click('#gwSparkHost .gwsh-mode button[data-m="simple"]'); await sleep(700);
  const a4 = await p.evaluate(a => ({ box: !!document.getElementById('gwspLink')?.offsetParent, on: !!document.querySelector(`#gwspLink .gwcm-cell[data-col="${a.col}"][data-row="${a.row}"]`)?.classList.contains('on'), sel: document.querySelector('#gwSparkHost .gwsh-parts button[aria-selected="true"]')?.dataset.part }), add);
  check('A4 back to Simple: the linked Bass squares again, with the new note', a4.box && a4.on && a4.sel === 'bass', a4);
  // other Simple parts still show their own studio; back to Bass shows the link again
  await p.click('#gwSparkHost .gwsh-parts button[data-part="melody"]'); await sleep(500);
  const a5 = await p.evaluate(() => ({ mel: !!document.getElementById('gwCreateMelody')?.offsetParent, box: !!document.getElementById('gwspLink')?.offsetParent }));
  await p.click('#gwSparkHost .gwsh-parts button[data-part="bass"]'); await sleep(500);
  const a5b = await p.evaluate(() => !!document.getElementById('gwspLink')?.offsetParent);
  check('A5 the other Simple parts keep their own studio; the Bass tab shows the opened layer again', a5.mel && !a5.box && a5b, { a5, a5b });
  // page 2
  if (a1.pages > 1) { await p.click('#gwspLink [data-slpage="1"]'); await sleep(250);
    const a6 = await p.evaluate(() => { const st = GW_SPARK3.state, on = [...document.querySelectorAll('#gwspLink .gwcm-cell.on')].length, n2 = st.T.bass.notes.filter(x => x.s >= 32 && x.s < 64).length; return { on, n2, pressed: document.querySelector('#gwspLink [data-slpage="1"]').getAttribute('aria-pressed') }; });
    check('A6 page "Bars 3-4" shows the notes of bars 3-4', a6.pressed === 'true' && a6.on > 0 && a6.on <= a6.n2, a6);
    await p.click('#gwspLink [data-slpage="0"]'); await sleep(200); }
  // Back to Song maker from Simple
  const tuneBefore = await p.evaluate(() => GW_SONG_ARRANGER.state.tune);
  await p.click('#sp3LinkBack'); await sleep(700);
  const a7 = await p.evaluate(a => { const A = GW_SONG_ARRANGER, L = A.layerNotes('bass'); return { song: !!document.getElementById('gwArrGrid')?.offsetParent, plays: L.notes.some(x => x.step === a.col * 2), tune: A.state.tune, sel: document.getElementById('gwArrTune').value, status: document.getElementById('gwArrStatus').textContent, link: GW_SPARK3.link().id }; }, add);
  check('A7 Back to Song maker from Simple: the Song maker plays the edited Bass (the same send-back path)', a7.song && a7.plays && a7.link === null && /from Spark Studio/.test(a7.status), a7);
  check('C1 after Back to Song maker with a change, Tune = "Mix (old + new + mine)"', tuneBefore === 'mix' && a7.tune === 'mixmine' && a7.sel === 'mixmine', { tuneBefore, after: a7.tune, select: a7.sel });
  // untouched notes keep their exact place / pitch: the edited bass = the old one + the added note
  const kept = await p.evaluate(b0 => { const old = JSON.parse(b0), now = GW_SONG_ARRANGER.layerNotes('bass').notes.map(x => JSON.stringify([x.step, x.len, x.n, x.kind]));
    return { missing: old.filter(o => !now.includes(JSON.stringify(o))).length, old: old.length, now: now.length }; }, bass0);
  check('A8 notes not touched in Simple keep their exact place, length and pitch', add.free ? kept.missing === 0 && kept.now === kept.old + 1 : kept.missing <= 1, { ...kept, freeSquare: add.free });

  // Simple on the one-note-at-a-time bass: a square in the middle of a held note shortens it (it does not vanish)
  await p.evaluate(() => document.getElementById('gwArrUndo').click()); await sleep(300);
  await open('bass'); await sleep(500);
  const mono = await p.evaluate(() => { const N = GW_SPARK3.state.T.bass.notes, y = N.find(x => x.s < 32 && x.l >= 4); if (!y) return null; const col = Math.floor((y.s + 2) / 2); return { s: y.s, l: y.l, n: y.n, col, cnt: N.length }; });
  if (mono) { const row = await p.evaluate(m => { const c = [...document.querySelectorAll(`#gwspLink .gwcm-cell[data-col="${m.col}"]:not(.on)`)][0]; return +c.dataset.row; }, mono);
    await p.click(`#gwspLink .gwcm-cell[data-col="${mono.col}"][data-row="${row}"]`); await sleep(200);
    const m2 = await p.evaluate(m => { const N = GW_SPARK3.state.T.bass.notes, y = N.find(x => x.s === m.s && x.n === m.n); return { kept: !!y, l: y && y.l, cnt: N.length }; }, mono);
    check('A8b bass (one note at a time): a square in the middle of a held note ends that note there - it does not vanish', m2.kept && m2.l === mono.col * 2 - mono.s && m2.cnt === mono.cnt + 1, { before: mono, after: m2 }); }
  await p.click('#sp3LinkClose'); await sleep(200); await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(400);
  await p.evaluate(() => document.getElementById('gwArrRedo').click()); await sleep(300);
  // ---------------- C: the tune warning ----------------
  const optText = await p.evaluate(() => [...document.getElementById('gwArrTune').options].map(o => o.value + '=' + o.textContent).join(' | '));
  check('C0 Tune list has "Mix (old + new + mine)"', /mixmine=Mix \(old \+ new \+ mine\)/.test(optText), optText);
  const undoLen = async () => p.evaluate(() => document.getElementById('gwArrUndo').disabled);
  await p.selectOption('#gwArrTune', 'classic'); await sleep(400);
  const c2 = await p.evaluate(() => { const d = document.getElementById('gw8Confirm'); return { dlg: !!d, text: d?.textContent || '', native: false, sel: document.getElementById('gwArrTune').value }; });
  check('C2 Mix + mine -> Classic with Spark Studio changes: G-Warp\'s own warning "Changing the tune will remove your Spark Studio changes."', c2.dlg && /Changing the tune will remove your Spark Studio changes\./.test(c2.text), c2);
  await p.screenshot({ path: OUT + '/abc_C_tune_warning.png' });
  const snapBefore = await p.evaluate(() => JSON.stringify([GW_SONG_ARRANGER.state.tune, GW_SONG_ARRANGER.state.my?.bass]));
  await p.click('#gw8Confirm .gw8-dlg-foot button:first-child'); await sleep(300);
  const c3 = await p.evaluate(s0 => ({ same: JSON.stringify([GW_SONG_ARRANGER.state.tune, GW_SONG_ARRANGER.state.my?.bass]) === s0, sel: document.getElementById('gwArrTune').value, dlg: !!document.getElementById('gw8Confirm') }), snapBefore);
  check('C3 Cancel: the select goes back to "Mix (old + new + mine)", the Spark Studio bass stays', c3.same && c3.sel === 'mixmine' && !c3.dlg, c3);
  await p.selectOption('#gwArrTune', 'fresh'); await sleep(400);
  await p.click('#gw8Confirm .gw8-dlg-foot button:last-child'); await sleep(500);
  const c4 = await p.evaluate(b0 => { const A = GW_SONG_ARRANGER; return { tune: A.state.tune, sel: document.getElementById('gwArrTune').value, myBass: A.state.my?.bass || null, status: document.getElementById('gwArrStatus').textContent }; }, bass0);
  check('C4 go ahead: Tune Fresh, Spark Studio changes removed, status "New music made. Your Spark Studio changes were removed."', c4.tune === 'fresh' && c4.sel === 'fresh' && !c4.myBass && /New music made\. Your Spark Studio changes were removed\./.test(c4.status), c4);
  await p.click('#gwArrUndo'); await sleep(400);
  const c5 = await p.evaluate(() => ({ tune: GW_SONG_ARRANGER.state.tune, myBass: (GW_SONG_ARRANGER.state.my?.bass || []).length, sel: document.getElementById('gwArrTune').value }));
  check('C5 Undo brings the Spark Studio changes back (and Mix + mine)', c5.tune === 'mixmine' && c5.myBass > 0 && c5.sel === 'mixmine', c5);
  await p.selectOption('#gwArrTune', 'mine'); await sleep(300);
  const c6 = await p.evaluate(() => ({ dlg: !!document.getElementById('gw8Confirm'), tune: GW_SONG_ARRANGER.state.tune, myBass: (GW_SONG_ARRANGER.state.my?.bass || []).length }));
  check('C6 Mix + mine -> My melody: no warning, the edits stay', !c6.dlg && c6.tune === 'mine' && c6.myBass > 0, c6);
  await p.selectOption('#gwArrTune', 'mixmine'); await sleep(300);
  // save / load: the .sb3 song recipe keeps "mixmine" and your parts; melody loop markers + Surprise keep working
  const c7 = await p.evaluate(() => { const A = GW_SONG_ARRANGER, R = GW_SONG_RECIPE; const bassBefore = JSON.stringify(A.state.my?.bass);
    const back = R.parseComment(R.commentFor(R.makeRecipe(A.state, null, { name: 'mix mine test' }), 0).text);
    A.state.tune = 'classic'; A.state.my = {}; A.refresh(true); A.loadRecipe(back);
    return { tune: A.state.tune, sel: document.getElementById('gwArrTune').value, bassSame: JSON.stringify(A.state.my?.bass) === bassBefore, loop: A.melodyLoop().parts }; });
  check('C7 the .sb3 song recipe saves and loads Tune "Mix (old + new + mine)" with your Spark Studio bass', c7.tune === 'mixmine' && c7.sel === 'mixmine' && c7.bassSame && c7.loop === 4, c7);
  // own melody with Mix + mine: it plays, the melody loop follows its length, Surprise keeps it
  const c8 = await p.evaluate(() => { const A = GW_SONG_ARRANGER; A.setMyMelody([{ step: 0, len: 8, deg: 0 }, { step: 40, len: 8, deg: 2 }, { step: 70, len: 8, deg: 4 }]); A.setMyLen('melody', 3); A.state.tune = 'mixmine'; A.refresh(true);
    const loop = A.melodyLoop().parts, notes = A.melodyNotes(0).length; const before = JSON.stringify(A.state.myMelody); for (let i = 0; i < 6; i++) A.surprise();
    return { loop, notes, kept: JSON.stringify(A.state.myMelody) === before, tune: A.state.tune }; });
  check('C8 Mix + mine with your own melody: it plays, the Melody loop row follows it (3 parts), Surprise keeps it', c8.loop === 3 && c8.notes > 0 && c8.kept && c8.tune === 'mixmine', c8);
  const c9 = await p.evaluate(() => { const A = GW_SONG_ARRANGER; let meta = null; const ST = window.GW_V1570_STUDIO, old = ST?.addSound; if (ST) ST.addSound = (n, buf, m) => { meta = m; return null; };
    return Promise.resolve(A.saveToSprite()).then(() => { if (ST) ST.addSound = old; return { tune: meta?.tune, mel: Array.isArray(meta?.myMelody) && meta.myMelody.length }; }).catch(e => ({ err: String(e) })); });
  check('C9 Save song to sprite keeps Tune "mixmine" and your own melody in the sound\'s song data', c9.tune === 'mixmine' && c9.mel, c9);
  await p.evaluate(FIXED); await sleep(300);

  // Simple's "Use all in Song maker" while a layer is open: the opened layer goes back first (like Back to Song maker)
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(500);
  await open('backing'); await sleep(500);
  const ua = await p.evaluate(() => { const L = document.getElementById('gwspLink'), c = L.querySelector('.gwcm-cell:not(.on)'); return { col: +c.dataset.col, row: +c.dataset.row }; });
  await p.click(`#gwspLink .gwcm-cell[data-col="${ua.col}"][data-row="${ua.row}"]`); await sleep(200);
  await p.click('#gwspAll [data-x="use"]'); await sleep(600);
  const ua2 = await p.evaluate(u => ({ link: GW_SPARK3.link().id, plays: GW_SONG_ARRANGER.layerNotes('backing').notes.some(x => x.step === u.col * 2), box: !!document.getElementById('gwspLink')?.offsetParent, own: !!document.getElementById('gwsp-backing')?.offsetParent }), ua);
  check('A12 Simple "Use all in Song maker" while a layer is open: the opened layer goes in first (link closed, its own Simple studio back)', ua2.link === null && ua2.plays && !ua2.box && ua2.own, ua2);
  await p.evaluate(FIXED); await sleep(300);
  // ---------------- A: Advanced still opens in Advanced ----------------
  await p.evaluate(() => GW_SPARK_TAB.setMode('advanced')); await sleep(200);
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await sleep(500);
  const drums0 = await exact('drums');
  await open('drums'); await sleep(600);
  const a9 = await p.evaluate(() => ({ adv: document.body.classList.contains('gwsp-adv'), vis: !!document.getElementById('gwSpark3')?.offsetParent, sel: GW_SPARK3.state.sel, box: !!document.getElementById('gwspLink')?.offsetParent }));
  check('A9 in Advanced the layer opens in Advanced (piano roll), not in Simple', a9.adv && a9.vis && a9.sel === 'drums' && !a9.box, a9);
  // Simple shows drums on Spark Studio's 5 drum rows
  await p.click('#gwSparkHost .gwsh-mode button[data-m="simple"]'); await sleep(700);
  const a10 = await p.evaluate(() => { const L = document.getElementById('gwspLink'); return { box: !!L.offsetParent, rows: [...L.querySelectorAll('.gwcm-lab')].map(x => x.textContent).join(','), on: L.querySelectorAll('.gwcm-cell.on').length }; });
  check('A10 drums in Simple: Spark Studio\'s 5 drum rows, hits shown', a10.box && a10.rows === 'Open hat,Hi-hat,Clap,Snare,Kick' && a10.on > 0, a10);
  await p.screenshot({ path: OUT + '/abc_A_simple_drums_linked.png' });
  await p.click('#sp3LinkBack'); await sleep(600);
  check('A11 Back without a change (opened in Advanced, back from Simple): drums untouched, Tune stays Mix', (await exact('drums')) === drums0 && (await p.evaluate(() => GW_SONG_ARRANGER.state.tune)) === 'mix');

  // ---------------- B: brush cursors and strokes (Advanced) ----------------
  await p.evaluate(() => { GW_SPARK_TAB.setMode('advanced'); document.getElementById('gwSndTab-instruments').click(); }); await sleep(800);
  await p.evaluate(() => { const S = GW_SPARK3; S.state.T.melody.notes = []; S.state.bars = 2; S.select('melody'); S.state.tool = 'draw'; document.querySelector('[data-tool="draw"]').click(); S.draw(); }); await sleep(300);
  const geo = await p.evaluate(() => { const st = GW_SPARK3.state, ed = document.getElementById('sp3Ed'), wrap = document.getElementById('sp3EdWrap'), r = ed.getBoundingClientRect(), w = wrap.getBoundingClientRect(); return { left: r.left, top: Math.max(r.top, w.top), cw: Math.round(18 * st.zoom), x0: st.x, rh: 15, wtop: w.top, edtop: r.top }; });
  const y = geo.top + 40, X = s => geo.left + s * geo.cw - geo.x0 + geo.cw / 2;
  const cur = () => p.evaluate(() => document.getElementById('sp3Ed').style.cursor);
  await p.mouse.move(X(3), y); await sleep(100);
  const c1 = await cur();
  check('B1 Draw tool over an empty square: the mouse is a little brush (SVG cursor, no X)', /data:image\/svg\+xml/.test(c1) && /crosshair/.test(c1) && !/not-allowed/.test(c1), c1.slice(0, 60));
  const undo0 = await p.evaluate(() => GW_SPARK3.state.undo.length);
  await p.mouse.down(); await p.mouse.move(X(17), y, { steps: 2 }); await p.mouse.up(); await sleep(150);
  const b2 = await p.evaluate(() => { const N = GW_SPARK3.state.T.melody.notes; return { n: N.length, starts: N.map(x => x.s).sort((a, b) => a - b), rows: [...new Set(N.map(x => x.n))], undo: GW_SPARK3.state.undo.length }; });
  check('B2 click + drag the brush: a note on every square passed (8th notes from step 3 to 17), one Undo step', b2.n === 8 && b2.starts.join() === '3,5,7,9,11,13,15,17' && b2.rows.length === 1 && b2.undo === undo0 + 1, b2);
  await p.mouse.move(X(5), y); await sleep(80);
  const c3b = await cur();
  check('B3 over a note with Draw: the move hand (dragging a note still moves it)', c3b === 'grab' || c3b === 'ew-resize', c3b);
  const n5 = await p.evaluate(() => GW_SPARK3.state.T.melody.notes.find(x => x.s === 5).n);
  await p.mouse.down(); await p.mouse.move(X(5), y + 30, { steps: 3 }); await p.mouse.up(); await sleep(150);
  const b4 = await p.evaluate(n5 => { const N = GW_SPARK3.state.T.melody.notes; return { moved: N.some(x => x.s === 5 && x.n !== n5), n: N.length }; }, n5);
  check('B4 dragging a note still moves it (no extra notes)', b4.moved && b4.n === 8, b4);
  await p.evaluate(() => GW_SPARK3.undo()); await sleep(100);
  // right button: the X brush, drag erases everything passed, one Undo step
  const undo1 = await p.evaluate(() => GW_SPARK3.state.undo.length);
  await p.mouse.move(X(2), y); await p.mouse.down({ button: 'right' }); await sleep(60);
  const cx = await cur();
  await p.mouse.move(X(12), y, { steps: 1 }); await p.mouse.up({ button: 'right' }); await sleep(150);
  const b5 = await p.evaluate(() => ({ starts: GW_SPARK3.state.T.melody.notes.map(x => x.s).sort((a, b) => a - b), undo: GW_SPARK3.state.undo.length, menu: false }));
  check('B5 right button down = brush with an X; dragging it removes every note passed (one fast move, no gaps), one Undo step', /not-allowed/.test(cx) && /data:image\/svg\+xml/.test(cx) && b5.starts.join() === '13,15,17' && b5.undo === undo1 + 1, { cursor: cx.slice(-14), ...b5 });
  await p.evaluate(() => GW_SPARK3.undo()); await sleep(100);
  check('B6 one Undo brings all the erased notes back', (await p.evaluate(() => GW_SPARK3.state.T.melody.notes.length)) === 8);
  await p.evaluate(() => document.querySelector('[data-tool="erase"]').click()); await p.mouse.move(X(30), y); await sleep(80);
  check('B7 Erase tool: the brush with the X', /not-allowed/.test(await cur()));
  // drums: a hit = X (a click removes it), empty = brush; a fast drag paints every square passed
  await p.evaluate(() => { const S = GW_SPARK3; S.state.T.drums.notes = [{ s: 0, k: 0 }]; S.select('drums'); document.querySelector('[data-tool="draw"]').click(); S.draw(); }); await sleep(250);
  const dg = await p.evaluate(() => { const ed = document.getElementById('sp3Ed'), r = ed.getBoundingClientRect(), st = GW_SPARK3.state; return { left: r.left, top: r.top, cw: Math.round(18 * st.zoom), x0: st.x }; });
  const DX = s => dg.left + s * dg.cw - dg.x0 + dg.cw / 2, DY = k => dg.top + k * 30 + 15;
  await p.mouse.move(DX(0), DY(0)); await sleep(60); const cHit = await cur();
  await p.mouse.move(DX(4), DY(0)); await sleep(60); const cEmpty = await cur();
  check('B8 drum grid: over a hit = brush with X (a click removes it), over an empty square = brush', /not-allowed/.test(cHit) && /crosshair/.test(cEmpty), { cHit: cHit.slice(-12), cEmpty: cEmpty.slice(-12) });
  const du = await p.evaluate(() => GW_SPARK3.state.undo.length);
  await p.mouse.move(DX(2), DY(3)); await p.mouse.down(); await p.mouse.move(DX(9), DY(3), { steps: 1 }); await p.mouse.up(); await sleep(150);
  const b9 = await p.evaluate(() => ({ hats: GW_SPARK3.state.T.drums.notes.filter(x => x.k === 3).map(x => x.s).sort((a, b) => a - b).join(), undo: GW_SPARK3.state.undo.length }));
  check('B9 drums: one fast drag paints a hit on every square passed (steps 2-9), one Undo step', b9.hats === '2,3,4,5,6,7,8,9' && b9.undo === du + 1, b9);
  await p.mouse.move(DX(3), DY(3)); await p.mouse.down({ button: 'right' }); await p.mouse.move(DX(8), DY(3), { steps: 1 }); await p.mouse.up({ button: 'right' }); await sleep(150);
  check('B10 drums: right-drag removes every hit passed', (await p.evaluate(() => GW_SPARK3.state.T.drums.notes.filter(x => x.k === 3).map(x => x.s).sort((a, b) => a - b).join())) === '2,9');
  await p.screenshot({ path: OUT + '/abc_B_brush.png' });
  check('no page errors / console errors', !errs.length, errs);
  await b.close();
  console.log(`\n${pass} PASS, ${fail} FAIL`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
