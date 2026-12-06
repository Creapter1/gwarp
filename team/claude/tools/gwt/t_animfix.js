// node t_animfix.js -> G-Spark animation fix checks (shapes on the right bones, waddle walk, repair of saved animations)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const res = []; const ok = (n, v, x = '') => res.push((v ? 'PASS ' : 'FAIL ') + n + (x ? ' - ' + x : ''));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const page = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('dialog', d => d.dismiss());
  await page.route(/fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare|kit\.fontawesome|cdn\.tailwindcss/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto('file://' + (process.argv[2] || '/home/claude/rel/app.html')); await page.waitForTimeout(3500);
  const ev = (f, a) => page.evaluate(f, a);
  ok('mascot parts follow the group ids', await ev(() => JSON.stringify(GW_MASCOT.partsFor(GW_MASCOT.svg))) === '{"2":"legL","3":"legR","4":"body","5":"armL","6":"armR"}');
  await ev(() => window.switchMainTabV15?.('costumes')); await page.waitForTimeout(500);
  await ev(() => GW_ANIM.open()); await page.waitForTimeout(1000);
  const match = () => ev(() => { const st = GW_ANIM.state, a = st.anim; return Object.entries(a.parts).map(([p, bid]) => { let n = st.view; for (const i of p.split('/').map(Number)) n = n.children[i]; return n.id === bid; }); });
  let m = await match(); ok('new project: every G-Spark shape is on its own bone', m.length === 5 && m.every(Boolean), JSON.stringify(m));
  const rows = await ev(() => [...document.querySelectorAll('#gw18ShapeList .gw18-shape-row')].map(r => r.title));
  ok('shape list: armR moves with "right arm", legL with "left leg"', /right arm/.test(rows[0]) && /left leg/.test(rows[4]), rows.join(' | '));
  const w = await ev(() => GW_ANIM.state.anim.frames.map(f => [f.angles.legL, f.angles.legR, f.angles.armL, f.angles.armR, f.roots.body.x]));
  ok('walk is a waddle: legs step out in turn, arms swing in turn', w[2][0] > -165.96 + 15 && Math.abs(w[2][1] - (165.96 - 4)) < 0.1 && w[6][1] < 165.96 - 15 && Math.abs(w[6][0] - (-165.96 + 4)) < 0.1 && w[2][2] < -125.22 - 15 && w[2][3] < 125.22 - 15 && w[2][4] > 60 && w[6][4] < 60, JSON.stringify(w[2]) + ' ' + JSON.stringify(w[6]));
  // a project saved while the shapes were one place off, with the old walk: opening it puts every shape back and swaps in the waddle
  await ev(() => GW_ANIM.close()); await page.waitForTimeout(300);
  const fix = await ev(async () => { const s = Engine.sprites[0], M = GW_MASCOT, rest = Object.fromEntries(M.bones().map(b => [b.id, b.angle])), r2 = v => Math.round(v * 100) / 100;
    const old = Array.from({ length: 8 }, (_, i) => { const s = Math.sin(i / 8 * Math.PI * 2); return { roots: { body: { x: 60, y: r2(80 - 2.5 * Math.abs(s)) } }, angles: { body: r2(-90 + 3 * s), legL: r2(rest.legL + 22 * s), legR: r2(rest.legR - 22 * s), armL: r2(rest.armL - 25 * s), armR: r2(rest.armR + 25 * s) } }; });
    const mine = JSON.parse(JSON.stringify(old)); mine[3].angles.armR = 40; // a walk the owner changed: keep his frames
    s.gwAnimations = [{ id: 'aold1', name: 'walk', costume: 'costume1', svg: M.svg, rc: { x: 60, y: 60 }, bones: M.bones(), parts: { 1: 'legL', 2: 'legR', 3: 'body', 4: 'armL', 5: 'armR' }, frames: old, fps: 8, rev: 3 },
                      { id: 'aold2', name: 'walk 2', costume: 'costume1', svg: M.svg, rc: { x: 60, y: 60 }, bones: M.bones(), parts: { 1: 'legL', 2: 'legR', 3: 'body', 4: 'armL', 5: 'armR' }, frames: mine, fps: 8, rev: 1 }];
    GW_ANIM.open(); await new Promise(r => setTimeout(r, 600)); const a1 = GW_ANIM.state.anim;
    const o1 = { parts: JSON.stringify(a1.parts), rev: a1.rev, waddle: a1.frames[2].roots.body.x > 60 };
    document.getElementById('gw18AnimSel').value = 'aold2'; document.getElementById('gw18AnimSel').dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 500));
    const a2 = GW_ANIM.state.anim; return { o1, o2: { parts: JSON.stringify(a2.parts), kept: a2.frames[3].angles.armR === 40 } }; });
  ok('saved animation with shapes one place off is repaired', fix.o1.parts === '{"2":"legL","3":"legR","4":"body","5":"armL","6":"armR"}' && fix.o1.rev > 3, JSON.stringify(fix.o1));
  ok('untouched old walk becomes the waddle', fix.o1.waddle);
  ok('a walk the owner changed keeps his frames (only the shapes are fixed)', fix.o2.kept && fix.o2.parts === fix.o1.parts, JSON.stringify(fix.o2));
  m = await match(); ok('repaired animation: shapes on their own bones', m.length === 5 && m.every(Boolean));
  // a hand-made rig (bone ids are not shape ids) is never touched
  const own = await ev(async () => { GW_ANIM.close(); await new Promise(r => setTimeout(r, 200)); const s = Engine.sprites[0], M = GW_MASCOT;
    s.gwAnimations = [{ id: 'aown', name: 'mine', costume: 'costume1', svg: M.svg, rc: { x: 60, y: 60 }, bones: [{ id: 'b1', name: 'body', parent: null, x: 60, y: 80, len: 60, angle: -90 }], parts: { 4: 'b1', 5: 'b1' }, frames: [{ roots: {}, angles: {} }], fps: 8 }];
    GW_ANIM.open(); await new Promise(r => setTimeout(r, 500)); return JSON.stringify(GW_ANIM.state.anim.parts); });
  ok('a hand-made rig is never changed', own === '{"4":"b1","5":"b1"}', own);
  // ready-made walk: waddle for G-Spark (front view), scissor step for a side-view stick figure
  const rm = await ev(async () => { GW_ANIM.close(); await new Promise(r => setTimeout(r, 200)); const s = Engine.sprites[0]; s.gwAnimations = []; GW_ANIM.open(); await new Promise(r => setTimeout(r, 600));
    GW_MOVES.make('walk'); await new Promise(r => setTimeout(r, 400)); const a = GW_ANIM.state.anim, f = a.frames[2];
    const front = { name: a.name, dx: f.roots.body.x - a.frames[0].roots.body.x, legR: f.angles.legR - a.frames[0].angles.legR, legL: f.angles.legL - a.frames[0].angles.legL };
    const side = JSON.parse(JSON.stringify(a)); side.bones.forEach(b => { if (/leg/.test(b.id)) b.angle = 180; }); side.frames = [{ roots: {}, angles: { legL: 180, legR: 180 } }]; side.id = 'aside'; side.name = 'side'; s.gwAnimations.push(side);
    const sel = document.getElementById('gw18AnimSel'); const o = document.createElement('option'); o.value = 'aside'; sel.appendChild(o); sel.value = 'aside'; sel.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 400));
    GW_MOVES.make('walk'); await new Promise(r => setTimeout(r, 400)); const b2 = GW_ANIM.state.anim.frames[2].angles; return { front, side: [b2.legL, b2.legR] }; });
  ok('ready-made walk on G-Spark: a waddle (one leg steps out, the other stays)', rm.front.name.startsWith('walk') && rm.front.dx > 1 && Math.abs(rm.front.legR + 4) < 0.1 && rm.front.legL > 15, JSON.stringify(rm.front));
  ok('ready-made walk on a side-view figure: legs scissor', Math.abs(rm.side[0] - 202) < 0.1 && Math.abs(rm.side[1] - 158) < 0.1, JSON.stringify(rm.side));
  const made = await ev(async () => { const s = Engine.sprites[0], a = s.gwAnimations[0]; const r = await GW_ANIM.makeCostumes(s, a); return r === null ? null : s.costumes.filter(c => c.gwAnimFrame?.anim === a.id).length; });
  ok('Make costumes works for the walk (8 costumes)', made === 8, String(made));
  // a short window: the shape list keeps its rows visible (the side panel scrolls instead of squeezing the list to nothing)
  await page.setViewportSize({ width: 1867, height: 650 }); await page.waitForTimeout(400);
  const lh = await ev(async () => { GW_ANIM.close(); await new Promise(r => setTimeout(r, 200)); GW_ANIM.open(); await new Promise(r => setTimeout(r, 600)); const l = document.getElementById('gw18ShapeList'); return { h: l.clientHeight, rows: l.children.length }; });
  ok('short window: the shape list is not squeezed to nothing', lh.h > 100 && lh.rows >= 1, JSON.stringify(lh));
  ok('no page errors', !errs.length, errs.join(' || '));
  console.log(res.join('\n')); console.log(res.filter(r => r.startsWith('PASS')).length + '/' + res.length + ' passed');
  await b.close();
})();
