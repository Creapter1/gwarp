// Song maker: a saved song keeps its tune ideas (motifs) and plays the same melody after it is opened again; songs saved before
// the 8 Dec fix (motifs: []) get their tunes back from their own seed. node t_song_motifs.js [app.html]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const APP = process.argv[2] || '/home/claude/rel/app.html';
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('dialog', d => d.dismiss());
  await p.goto('file://' + APP); await p.waitForTimeout(3500);
  await p.evaluate(() => document.getElementById('gwMainTabSounds').click()); await p.waitForTimeout(600);
  await p.evaluate(() => document.getElementById('gwSndTab-song').click()); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const A = window.GW_SONG_ARRANGER, R = window.GW_SONG_RECIPE, out = {};
    const mel = () => JSON.stringify(A.layerNotes('melody').notes.map(x => [x.step, x.len, x.n]));
    A.generate(true); A.refresh(true); const before = mel(); out.notes = A.layerNotes('melody').notes.length;
    const rec = R.makeRecipe(A.state, null, { name: 'motif test' }); out.savedObject = !!(rec.motifs && !Array.isArray(rec.motifs) && rec.motifs.A);
    const back = R.parseComment(R.commentFor(rec, 0).text); A.generate(true); A.refresh(true); out.otherSong = mel() !== before;
    A.loadRecipe(back); out.sameAfterLoad = mel() === before;
    const old = JSON.parse(JSON.stringify(back)); old.motifs = []; A.generate(true); A.refresh(true); A.loadRecipe(old); out.oldSongPlays = mel() === before;
    return out; });
  const ok = r.notes > 0 && r.savedObject && r.otherSong && r.sameAfterLoad && r.oldSongPlays && !errs.length;
  console.log((ok ? 'PASS ' : 'FAIL ') + JSON.stringify(r), errs); await b.close(); process.exit(ok ? 0 : 1); })();
