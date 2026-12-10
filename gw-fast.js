/* gw-fast.js - SCRIPTS AS FAST CODE (Claude Fable, 26 Nov 2026). Step 2 of team/claude/TURBO-STYLE-PLAN.md. ON since v15.70.17.
   Turn off:  window.GW_FAST_ON = false  (before a project starts) = the old block-by-block way.

   What it does: when a script starts, G-Warp writes one JavaScript function for it (a function that can pause and go on later),
   once, and runs that function instead of walking the blocks one by one. G-Warp's own design, written from the plan; no code from
   TurboWarp or Scratch.

   Stage 2.0: the SHAPE of a script is real code: forever / repeat / repeat until / if / if else / My Block calls.
   Every other block is run through the block code G-Warp already has (the go-between, R.runOne), so every block keeps working.
   The pause rules are the old runner's own rules, line by line (app.html, "v15.8.0 runner", ScriptThread.prototype.step):
     - end of a loop pass: pause, unless inside a "run without screen refresh" My Block (then only after 500 ms)
     - after a wait block: always pause          - after a block that made the script wait (glide, ask, broadcast and wait): pause
     - every block counts: after 5000 blocks, or 10 ms, pause (not inside "run without screen refresh")
   Stage 2.1-2.2: values, variables and lists as real code. Stage 2.3 (28 Nov, lane A night run): leaner made code, see "stage 2.3" below.
   Stage 2.4 (29 Nov, lane A mission "beat TurboWarp"): HOT LOOPS (see the writer) - a repeat / repeat until whose inside is only made
   set / change / list / if blocks runs as a plain JavaScript loop on its own locals, inside run without screen refresh and, outside it,
   while no other script runs and no redraw was asked (Scratch's own rule for going on inside one frame); from its 2nd pass on, variables
   known to hold numbers are used as numbers. Also: mod by a plain positive number without a division, the length of a join without
   making the text, the length of a number's text without making it, typed letter / maths / compares, days since 2000 as made code,
   My Block code written when the run starts. app.html: the timer moves once per frame like Scratch's (Engine.clockNow).
   Off switches: GW_FAST_HOT, GW_FAST_KINDS, GW_FAST_MODP, GW_FAST_JOINLEN, GW_FAST_NLEN, GW_FAST_NCMP, GW_FAST_PRE_MAKE, GW_TIMER_FRAME = false */
(() => {
  'use strict';
  const GW = window.GW; if (!GW) return;
  let R = null;                                    // the old runner's own helpers (GW.__runner)
  const rt = { ops: 0, nx: 50, start: 0, RETRY: {}, mv: 0, ml: 0, solo: 0 };
  const on = () => window.GW_FAST_ON !== false; // ON since v15.70.17 (owner: speed first). Off: window.GW_FAST_ON = false
  const stats = { compiled: 0, started: 0, fellBack: 0, lastError: null, madeValues: 0, madeBlocks: 0, wentStale: 0, notPure: {} };
  const hasOwn = Object.prototype.hasOwnProperty;

  /* ---------- stage 2.3 (Claude, 28 Nov night run): leaner made code, same answers ----------
     - The checks "is this made piece still right?" (code area changed, something typed) and "is this script inside a run without screen
       refresh block?" are worked out once after each pause (and after each go-between block), not before every block. They can only
       change while the script is paused: the code area is watched by a MutationObserver, whose news only arrives between frames.
     - Where each variable, list and My Block input lives is looked up once when the made function starts, and again only when the
       code area or the running sprite changed (it was looked up again after every pause and after every My Block call).
     - The block counter checks the clock only at the blocks where the old runner checked it (every 8th block, after 5000 blocks, every
       256th block inside run without screen refresh), instead of calling a helper on every block.
     - Monitors are told once per turn of the script that something changed (it was once per set / change block).
     - Values know their kind (number, text, true/false): typed numbers become constants, "x > 5" with a number compares numbers directly.
     Scratch rules fixed on the way (found by lane C's referee runs, lanes/tests/BUGS.md), each with an off switch:
     - bugs 13 + 15: a script only keeps looping by itself inside one frame when NO other script is running (it also did it when the
       others were waiting, so "wait until" scripts and the first pass of a frame lost their turn). Off: window.GW_FAST_ALONE = false
     - bug 14: "repeat until" checks its condition after the pause at the end of a pass, like Scratch. Off: window.GW_UNTIL_AFTER_YIELD = false
     - bug 12: "repeat (-1)" no longer stops the script (-1 was also the "not ready yet" mark).
     - bug 23: "change [v] by" reads "Infinity" and "1e400" as Infinity, like Scratch (it read them as 0). Off: window.GW_CHANGE_INF = false
     - bug 21: a text value in a true/false slot counts like Scratch ("false", "0" and "" are false). Off: window.GW_BOOL_CAST = false */

  /* ---------- helpers the made code calls ---------- */
  // run one block the old way. 1 = done, 0 = its answer is not ready yet (run it again after a pause)
  rt.xy = (th, k) => { const s = th.sprite; if (!s) return k === 2 ? 90 : 0; const r = k === 0 ? s.x : k === 1 ? s.y : s.direction; if (r === undefined || r === null) return k === 2 ? 90 : 0; if (k === 2 || typeof r !== 'number') return r; const q = Math.round(r); return Math.abs(r - q) < 1e-9 ? q : r; };
  /* 8 Dec 2026 (Claude, found with the Cycles Raytracer): a pen block asks for a redraw like in the step-by-step runner (VIS_ALWAYS,
     Scratch's pen blocks call requestRedraw); the made code skipped it, so a hidden sprite drawing in a loop ran many passes in one
     frame and the timer did not move between them. */
  rt.pen = (th, op, a) => { GW.__redraw = true; try { GW.__penFast(op, th.sprite, a); } catch (e) { console.warn('[G-Warp fast] pen', op, e); try { window.GW_HEALTH?.blockError?.(th, th.__gwLast, e); } catch (x) {} } };
  rt.run = (th, b) => { try { R.runOne(th, b); } catch (e) { if (e && e === R.RETRY()) { th.__gwPMb = null; return 0; } console.warn('[G-Warp fast]', b.dataset.type, e); try { window.GW_HEALTH?.blockError?.(th, b, e); } catch (x) {} } th.__gwPMb = null; return 1; };
  rt.rc = th => { const cs = th.callStack, f = cs[cs.length - 1]; return !!f && f.type === 'custom' && !f.warp && R.recCall(th); };   // a call just pushed its frame: recursive? (Episode 6)
  rt.pm = (th, b, vals) => { th.__gwPM = vals; th.__gwPMb = b; };   // 2 Dec: a menu's worked-out values, used once by the block's next run (app.html applyMenuExpr)
  rt.waiting = th => R.waiting(th, performance.now());
  rt.w = th => R.warpOn(th);
  /* the block counter: called only when rt.ops passes rt.nx. true = pause now. Same pause points as the old runner (__gwLoop):
     not warp: after 5000 blocks, or every 8th block after the 50th when 10 ms are used; warp: every 256th block after 5000, 500 ms. */
  rt.tick = (th, W) => {
    const o = rt.ops;
    if (W) { if (o > R.LIMIT_OPS && (o & 255) === 0 && performance.now() - rt.start > R.WARP_MS) { R.heavy(th, rt.start); return true; }
      rt.nx = Math.max(((R.LIMIT_OPS >> 8) + 1) << 8, ((o >> 8) + 1) << 8) - 1; return false; }
    if (o > R.LIMIT_OPS) return true;
    if (o > 50 && (o & 7) === 0 && performance.now() - rt.start > R.FRAME_MS) return true;
    rt.nx = Math.min(o < 50 ? 56 : ((o >> 3) + 1) << 3, R.LIMIT_OPS + 1) - 1; return false;
  };
  // no other script is running (or waiting): then a loop may go on inside this frame without the trip through the frame loop
  const alone = th => {
    if (!swAlone) { const G = window.GW; return !(G.__act > 1 || G.__actPrev > 1); }
    const T = window.Engine.threads, n = T.length; if (n === 1) return T[0] === th; if (n > 64) return false;
    for (let i = 0; i < n; i++) { const t = T[i]; if (t !== th && t && !t.finished) return false; } return true;
  };
  /* end of a loop pass: true = pause now.
     26 Nov (Claude, speed): when this is the only script and nothing asked for a redraw, the frame loop would just start this same script
     again (Scratch's rule: keep running scripts until a redraw is asked or the frame time is used). So go on here, without the trip
     through the frame loop. Checks the clock every 64 passes. Off: window.GW_FAST_SOLO = false */
  /* 10 Dec (Claude, speed): the two off switches are read once per frame. Reading a window property nobody set is slow (the browser also
     looks for a page element of that name) and they were read on every pass of every looping script. More than 64 scripts: not alone. */
  let swAt = -1, swSolo = true, swAlone = true;
  const sw = () => { const t = window.GW.__frameAt; if (t !== swAt) { swAt = t; swSolo = window.GW_FAST_SOLO !== false; swAlone = window.GW_FAST_ALONE !== false; } };
  rt.pass = (th, W) => {
    if (!W) { sw(); if (swAlone && window.Engine.threads.length > 64) return true; const G = window.GW; if (G.__redraw || !swSolo || !G.__frameAt || !alone(th)) return true; if ((++rt.solo & 63) === 0 && performance.now() - G.__frameAt > (G.__work || 12)) return true; return false; }
    if ((++rt.solo & 63) === 0 && performance.now() - rt.start > R.WARP_MS) { R.heavy(th, rt.start); return true; } return false;
  };
  /* 7 Dec 2026 (Claude, owner: "forever turn 15 degrees, add another turn block - it should spin faster right away, like TurboWarp"):
     LIVE EDITS. Made code is written once, so a running loop kept the inside it had when it started. Now a forever loop looks, after
     every change of the code area (one number compared per pass otherwise), whether the blocks inside it changed; if so it goes on
     with its NEW inside, made again, pass after pass. A forever never ends, so nothing after it is lost. Deleting the loop stops it,
     like Scratch. (Typed numbers already worked live.) Off: window.GW_LIVE_EDIT = false */
  rt.shape = c => c ? Array.from(c.querySelectorAll('.scratch-block')) : [];
  rt.moved = (c, was) => { const now = rt.shape(c); if (now.length !== was.length) return true; for (let i = 0; i < now.length; i++) if (now[i] !== was[i]) return true; return false; };
  rt.live = function* (th, b) {
    stats.live = (stats.live || 0) + 1;
    for (;;) {
      if (!b.isConnected) { th.finished = true; return; }
      const c = R.thenBody(b), kids = c ? R.kids(c) : [], fn = kids.length ? fnFor(kids, c) : null;
      if (fn) { yield* fn(th, rt); if (th.finished) return; }
      if (th.finished) return;
      if (rt.pass(th, rt.w(th))) yield;
    }
  };
  // hot loops (29 Nov): true = this frame's warp time is used up (the normal loop then takes over and pauses like before)
  // 8 Dec 2026 (Claude): when a "run without screen refresh" block has used its 500 ms, the time is noted (GW.__warpLongAt) so the
  // Bug Hunter does not call that long frame a freeze (it ran long because the project asked for it, like in Scratch/TurboWarp)
  // ahead (ms, optional): stop now when one more piece of work that long would not fit any more (gw-warp.js passes the last pass's time)
  // GW.__warpMark(t): note it (the last 64 times are kept: the Bug Hunter reads them a little later, after newer frames)
  GW.__warpMark = GW.__warpMark || (t => { const a = GW.__warpLong || (GW.__warpLong = []); a.push(t); if (a.length > 64) a.shift(); GW.__warpLongAt = t; });
  rt.hot = (ahead) => { const t = performance.now(); if (t + (ahead > 0 ? ahead : 0) - rt.start > R.WARP_MS) { GW.__warpMark(t); return true; } return false; };
  // not warp: may a loop go on inside this frame without a pause? (the same rules as rt.pass: no redraw asked, no other script running)
  rt.solo1 = th => { sw(); if (swAlone && window.Engine.threads.length > 64) return false; const G = window.GW; return swSolo && !!G.__frameAt && !G.__redraw && alone(th); };
  // not warp: this frame's script time (or this turn's 10 ms) is used up
  rt.soloUp = () => { const t = performance.now(), G = window.GW; return t - G.__frameAt > (G.__work || 12) || t - rt.start > R.FRAME_MS; };
  // a hot loop stopped for time: pause now (warp: the same note as the block counter gives)
  rt.pause = (th, W) => { if (W) R.heavy(th, rt.start); return true; };
  // a condition: 1 true, 0 false, 2 not ready yet
  rt.cond = (th, b) => { b.__thread = th; try { return R.cond(th, b) ? 1 : 0; } catch (e) { if (e && e === R.RETRY()) return 2; return 0; } };
  // how often a repeat block runs; null = not ready yet (28 Nov: was -1, the same as "repeat (-1)", which then never went on: bug 12)
  rt.count = (th, b) => { b.__thread = th; try { const x = Number(window.GW8.resolveInput(th, b, 0, '0')); return Math.round(x === x ? x : 0); } /* 9 Dec (agent L): like Scratch, Infinity stays Infinity (repeat (1/0) loops forever) */ catch (e) { if (e && e === R.RETRY()) return null; console.warn('[G-Warp fast] repeat', e); return 0; } };
  // a My Block call: 0 = not ready yet, 1 = nothing to run, else the made function of its definition (its frame is on th.callStack)
  /* 30 Nov (Claude, speed): a My Block call that is not written in place. The first call of a call block goes the old way (R.callCustom:
     finds the definition and its inside through the page); what it found is kept on the call block until the code area changes, so the
     next calls only work out the inputs and push the same frame. Only when there is one definition of that name. Off: window.GW_FAST_CALL = false */
  /* 1 Dec (Claude, speed, GTA ONLINE: 130,000 calls of "Set P1 x y z" every 3 s worked out their inputs through the block evaluator):
     made code works the inputs out itself and hands them over; the rest is the same kept call as rt.call. Off: window.GW_FAST_CALLARGS = false */
  rt.cok = (th, b, k) => { const fc = b.__gwFC; return fc !== undefined && fc.ep === GW.__wsEpoch && fc.te === GW.__typeEp && th.callStack.length < 120 && fc.params.length === k && window.GW_FAST_CALL !== false; };
  rt.callA = function (th, b) { const fc = b.__gwFC, ps = fc.params, locals = {}; b.__thread = th;   // only after rt.cok said yes, so the inputs are worked out once
    for (let i = 0; i < ps.length; i++) { const v = arguments[2 + i]; locals[ps[i]] = v ?? ''; }
    th.callStack.push({ type: 'custom', name: fc.name, c: fc.c, cur: null, i: 0, owner: b, locals, warp: fc.def.getAttribute('data-warp') === 'true', live: true, started: performance.now() });
    return fc.fn || 2; };
  rt.call = (th, b) => { const cs = th.callStack, n = cs.length; b.__thread = th;
    const fc = b.__gwFC;
    if (fc !== undefined && fc.ep === GW.__wsEpoch && fc.te === GW.__typeEp && n < 120 && window.GW_FAST_CALL !== false) {
      const locals = {}; if (fc.params.length) { let args; try { args = window.GW_V1580_MYBLOCKS.callInfo(th, b).args; } catch (e) { if (e && e === R.RETRY()) return 0; throw e; } const ps = fc.params; for (let i = 0; i < ps.length; i++) locals[ps[i]] = args[i] ?? ''; }
      cs.push({ type: 'custom', name: fc.name, c: fc.c, cur: null, i: 0, owner: b, locals, warp: fc.def.getAttribute('data-warp') === 'true', live: true, started: performance.now() });   // taking a definition out changes the code area, so a kept one is still on the page
      return fc.fn || 2; }
    try { R.callCustom(th, b); } catch (e) { if (e && e === R.RETRY()) return 0; console.warn('[G-Warp fast] call', e); return 1; } th.__gwRecY = false; if (cs.length <= n) return 1; const f = cs[cs.length - 1]; if (f.type !== 'custom' || !f.c) return 2; if (n >= 120) return 2;   /* Episode 5: deeper than 120, the step-by-step runner takes over (made code would nest in JavaScript and run out of stack) */ const fn = fnFor(R.kids(f.c), f.c);
    try { const G8 = window.GW8, nm = b.dataset.proc, all = nm && G8 && G8.customDefsAll && G8.customDefsAll[nm];
      let d = all && all.length === 1 && G8.customDefs && G8.customDefs[nm] === all[0] ? all[0] : null;
      /* Episode 5.3 (owner's zombie game: Z1 and Z2 both have "data", "move to player..." - every call went the slow way, finding its
         definition through the page): when several sprites have a My Block with this name, the one the old way just picked for this call
         (the definition whose inside it put on the stack) is kept on the call block. A call block only ever runs in its own sprite and its
         clones, which always pick the same definition. Off: window.GW_FAST_CALLMANY = false */
      if (!d && all && all.length > 1 && window.GW_FAST_CALLMANY !== false) d = all.find(x => x && x.definition && x.definition.querySelector(':scope > .block-c-body') === f.c) || null;
      if (d && d.name === f.name && d.definition && d.definition.querySelector(':scope > .block-c-body') === f.c && window.GW_V1580_MYBLOCKS && window.GW_V1580_MYBLOCKS.callInfo && f.live) b.__gwFC = { ep: GW.__wsEpoch, te: GW.__typeEp, name: f.name, c: f.c, def: d.definition, params: d.params.slice(), fn };
    } catch (e) {}
    return fn || 2; };
  // frames the old way put on the stack (loop blocks of extensions, ...) are run the old way until they are gone. true = pause now
  rt.drain = (th, floor) => th.__gwLoop(rt.start, performance.now(), floor) !== 0;

  /* ---------- values and variable blocks as real code ----------
     A round block in a slot is kept as a small tree (the slot's data note). When every piece of the tree is one of the plain kinds
     below, the tree becomes one JavaScript expression that uses the very same helpers as the old evaluator (GW9.fastK), so the
     answers are the same. Anything else (an extension's reporter, a sensing block, ...) stays with the old evaluator.
     A made piece is only used while the slot still holds the same tree (checked once after every change of the code area). */
  rt.chk = K => { if (K.dead) return false; for (const [el, raw, b] of K.checks) if (!b.isConnected || el.getAttribute('data-expr') !== raw) { K.dead = true; stats.wentStale++; return false; } K.ep = GW.__wsEpoch; return true; };
  rt.nm = sel => (window.GW_MENU_CACHE === false ? sel.value : GW.__menuValue(sel)) || 'my variable';
  /* Typing in the code area (input / change events) moves GW.__typeEp; made code with typed values then goes back to the normal path
     (which reads the typed box) until it is made again. */
  if (!window.__gwTypeEpOn) { window.__gwTypeEpOn = 1; window.GW.__typeEp = 0; ['input', 'change'].forEach(ev => addEventListener(ev, e => { if (e.target && e.target.closest && e.target.closest('#workspaceCanvas')) window.GW.__typeEp++; }, true)); }
  window.GW_FAST_RT = rt;
  /* where a variable lives: the sprite's own or the shared ones (never a My Block input: G9.varHome), remembered per sprite while the
     code-area epoch and the variable stores stay the same. 1 Dec (Claude, speed): it was remembered per thread and top frame, so every
     My Block call threw it away and made a new one (130,000 calls every 3 s in GTA ONLINE). */
  const VHC = new WeakMap();
  rt.vh = (th, nm) => { const G9 = window.GW9; if (!G9.varHome) return null;
    const sp = window.GW.__ctxSprite; if (!sp || typeof sp !== 'object') return G9.varHome(th, nm);
    const ep = window.GW.__wsEpoch, vs = window.Engine.variables; let m = VHC.get(sp);
    if (m === undefined || m.ep !== ep || m.vs !== vs || m.lv !== sp.localVars) { m = { ep, vs, lv: sp.localVars, o: Object.create(null) }; VHC.set(sp, m); }
    let o = m.o[nm]; if (o === undefined) { o = G9.varHome(th, nm); if (!o || !(nm in o)) return o; m.o[nm] = o; } return o; };
  // where a list lives: the running sprite's own lists when it has one with this name, else the shared ones (the same order as Engine.lists)
  rt.lh = (th, nm) => { const VS = window.GW_VARS; if (!VS || !VS.globalLists) return null; const E = window.Engine, sp = window.GW.__ctxSprite || E.sprites?.[E.activeSpriteIndex] || null, l = sp ? sp.localLists : null; return l && hasOwn.call(l, nm) ? l : VS.globalLists(); };
  // where a My Block input lives: the nearest My Block frame that has it (the same search as the old "parameter" reporter), or null
  rt.ph = (th, nm) => { const cs = th && th.callStack; if (cs) for (let i = cs.length - 1; i >= 0; i--) { const f = cs[i]; if (f && f.type === 'custom') return f.locals && hasOwn.call(f.locals, nm) ? f.locals : null; } return null; };   // only the innermost My Block's inputs, like Scratch
  const LG = (h, nm) => (h !== null ? (h[nm] || (h[nm] = [])) : GW.list(nm));
  // set / change when the holder was not found (variables are not the plain store): the old way
  rt.setV = (th, b, nm, x) => { th.__gwLast = b; const o = rt.vh(th, nm); if (o) o[nm] = x; else window.GW9.setScopedValue(th, nm, x, true); rt.mv = 1; };
  rt.chgV = (th, b, nm, add) => { th.__gwLast = b; const G9 = window.GW9, N = rt.cn, o = rt.vh(th, nm); if (o) o[nm] = N(o[nm]) + add; else G9.setScopedValue(th, nm, N(G9.scopedValue(th, nm, true)) + add, true); rt.mv = 1; };
  // the number in a variable for "change by": Scratch's rule (text "Infinity" is Infinity, other text and NaN are 0)
  rt.cn = x => { if (typeof x === 'number') return x === x ? x : 0; if (window.GW_CHANGE_INF === false) return window.GW8.coerceNumber(x === undefined ? '' : x); const n = Number(x === undefined ? '' : x); return n === n ? n : 0; };
  // Scratch's true / false of a value: "", "0" and "false" (any case) are false, other text is true; 0 and NaN are false
  rt.bool = v => (typeof v === 'boolean' ? v : typeof v === 'string' ? !(v === '' || v === '0' || v.toLowerCase() === 'false') : !!v);
  // list blocks; the values are already text
  // list blocks get the list itself; the item is already text. A number position is used as it is (GW.toListIndex would turn it into text first)
  const LX = (v, len, all) => { if (typeof v === 'number') { const k = Math.floor(v); return k >= 1 && k <= len ? k : 0; } return GW.toListIndex(String(v ?? ''), len, all); };
  rt.LG = LG;
  /* Episode 5.3: Scratch's 200,000-item limit for adds, unless the project's TurboWarp setting (or yours) turns the limits off */
  const LMAX = () => (window.GW && (window.GW.listCapOff ? window.GW.listCapOff() : window.GW.miscLimitsOff && window.GW.miscLimitsOff()) ? Infinity : 200000);   // 3 Dec: no limit for TurboWarp projects, like TurboWarp
  rt.lmax = LMAX;
  rt.la = (th, b, a, x) => { th.__gwLast = b; if (a.length < LMAX()) a.push(x); rt.ml = 1; };   // Episode 5: Scratch's limit, an add to a full list does nothing
  rt.lr = (th, b, a, i, x) => { th.__gwLast = b; const k = LX(i, a.length, false); if (k) a[k - 1] = x; rt.ml = 1; };
  rt.ld = (th, b, a, i) => { th.__gwLast = b; const k = LX(i, a.length, true); if (k === 'ALL') a.length = 0; else if (k) a.splice(k - 1, 1); rt.ml = 1; };
  rt.li = (th, b, a, x, i) => { th.__gwLast = b; const k = LX(i, a.length + 1, false); if (k && k <= LMAX()) a.splice(k - 1, 0, x); rt.ml = 1; };
  // list positions for "item (i) of": a number is used as it is; only the exact words last / random / any are special (bug 19: "LAST" is not)
  rt.idx = (v, len) => { if (typeof v === 'number') { const i = Math.floor(v); return i >= 1 && i <= len ? i : 0; } return window.GW9.fastK.listIndex(v, len); };
  /* step 2: the inputs of a block run by the go-between, worked out by the made code instead of syncProxies (same writes, same "literal" marks) */
  /* the hidden helper box of a FILLED slot keeps its worked-out answer in JavaScript, not in the page (writing an input's text is slow).
     Only while its slot holds a reporter; an empty slot's box acts exactly as before. Off: window.GW_FAST_SHADOW = false */
  const IV = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const shadow = p => { if (p.__gwSh || window.GW_FAST_SHADOW === false) return; p.__gwSh = 1; const live = el => { const pa = el.parentNode; return !!pa && pa.nodeType === 1 && pa.hasAttribute('data-expr') && el.hasAttribute('data-slot-proxy'); };
    Object.defineProperty(p, 'value', { configurable: true, get() { return live(this) && this.__gwv !== undefined ? this.__gwv : IV.get.call(this); }, set(v) { if (live(this)) this.__gwv = String(v); else { this.__gwv = undefined; IV.set.call(this, v); } } }); };
  rt.pre = (th, b, vals) => { const parts = GW.ownParts(b).cmd, lit = new Set(); for (let k = 0; k < parts.length; k++) { const p = parts[k][1]; if (!p || vals[k] === undefined) continue; const sv = String(vals[k] ?? ''); lit.add(sv); if (!p.__gwSh) shadow(p); if (p.__gwSh) p.__gwv = sv; else if (p.__gwv !== sv || p.value !== sv) { p.__gwv = sv; p.value = sv; } } th.__gwSynced = b; th.__gwLit = lit; };
  let gxM = null, gxP = null; // GW.__fastMove and GW.__penFollow, looked up once
  Object.defineProperty(rt, 'c2', { get: () => GW.__fastCmd });
  rt.gx = (th, k, a, b) => { const s = th.sprite; if (!s) return; if (s.visible !== false) GW.__redraw = true; if (gxM === null) { gxM = GW.__fastMove; gxP = GW.__penFollow; } gxM(s, k, a, b); if (s.__pen) gxP(s); };
  rt.fv = (th, b, t) => { b.__thread = th; try { return GW.__fastVar(th, b, t) ? 1 : 2; } catch (e) { if (e && e === R.RETRY()) return 0; console.warn('[G-Warp fast]', t, e); return 1; } };
  rt.fl = (th, b, t) => { b.__thread = th; try { return GW.__fastList(th, b, t) ? 1 : 2; } catch (e) { if (e && e === R.RETRY()) return 0; console.warn('[G-Warp fast]', t, e); return 1; } };
  const PURE = { literal: 1, get_var: 1, op_add: 1, op_sub: 1, op_mul: 1, op_div: 1, op_mod: 1, op_gt: 1, op_lt: 1, op_eq: 1, op_and: 1, op_or: 1, op_not: 1, op_join: 1, op_contains: 1, op_round: 1, list_item: 1, list_length: 1, list_itemnum: 1, op_random: 1, op_mathop: 1, parameter: 1, op_length: 1, op_letter: 1, timer: 1, days_since_2000: 1, x_position: 1, y_position: 1, direction: 1 };
  const S = v => JSON.stringify(v);
  // a number as JavaScript text (negative numbers in brackets, so "a - -1" stays right)
  const NL = n => (Object.is(n, -0) ? '(-0)' : n === Infinity ? 'Infinity' : n === -Infinity ? '(-Infinity)' : n !== n ? 'NaN' : n < 0 ? '(' + String(n) + ')' : String(n));
  const numOf = v => { const x = Number(v); return x !== x ? 0 : x; };          // the same rule as GW9.fastK.num
  /* the made code's names for where variables, lists and My Block inputs live (set while a script is being written) */
  let REF = null;
  /* Episode 5.3 (Claude, 2 Dec, owner's zombie game: 246 conditions like "item (item # of [action] in Z-data + 1) of Z-data = attaking" and
     "not <touching map? or ...>" were worked out block by block through 4-5 layers, 3x slower than TurboWarp while the zombies attack).
     Now a value whose pieces are made code EXCEPT a few everyday reporters (touching, distance, clone, keys, mouse, ...) is still made:
     only that one reporter is asked the old way (the very same evaluator, so the same answer), everything around it is plain JavaScript.
     Only in plain made code (not inside hot loops or My Blocks written in place). Off: window.GW_FAST_LEAF = false */
  let LEAF = null;
  const LEAFT = { touching_sprite: 1, distance_to: 1, is_clone: 1, clone_count: 1, key_pressed: 1, mouse_button: 1, mouse_down: 1, mouse_x: 1, mouse_y: 1, touch_clone_var: 1, costume_number: 1, size_reporter: 1, list_contains: 1, op_abs: 1, last_key: 1, layer_number: 1, effect_value: 1, str_letters: 1, str_indexof: 1, cam_x: 1, cam_y: 1, cam_zoom: 1, cam_dir: 1, sound_playing: 1, sprite_prop: 1 };
  const IPM = [];                                  // inputs of the My Blocks being written in place outside hot loops (leafCall)
  let HOT = null;                                  // while a hot loop is being written (see 'HOT LOOPS' in the writer)
  /* a value: { c: JavaScript text, t: kind, k: the value when it is a typed constant }. Kinds: 'n' a number that is never NaN,
     'N' a number that may be NaN, 's' text, 'b' true / false, 'a' anything. null = this tree cannot be made into code. */
  const V = (c, t, k) => ({ c, t, k });
  /* 30 Nov (Claude, speed): inside a hot loop the small helpers are written out in place (nz, num, modp, lv, item) with one spare
     variable _t, so a loop that has not been tuned by the browser yet does not pay for 3 to 8 calls per pass. The same sums as the helpers:
     each written-out piece finishes with _t before the next one uses it. Off: window.GW_FAST_INL = false */
  const INL = () => HOT !== null && window.GW_FAST_INL !== false;
  const FIN = (e, nz) => { if (window.GW_FAST_FIN === false) return false; if (e.k === undefined) return !nz && !!e.b1; const k = numOf(e.k); return k - k === 0 && (!nz || k !== 0); };   // b1: sin / cos, -1..1 once NaN is made 0
  const N_ = e => (e.k !== undefined ? NL(numOf(e.k)) : e.nc !== undefined ? e.nc : e.t === 'n' ? e.c : e.t === 'N' ? (INL() ? `((_t=${e.c})===_t?_t:0)` : `nz(${e.c})`) : e.t === 'b' ? `(+${e.c})` : INL() ? `(typeof(_t=${e.c})==="number"?(_t===_t?_t:0):num(_t))` : `num(${e.c})`);
  const S_ = e => (e.k !== undefined ? S(String(e.k)) : e.t === 's' ? e.c : `String(${e.c})`);
  const B_ = e => (e.t === 'b' ? e.c : window.GW_BOOL_CAST === false ? `(!!${e.c})` : e.k !== undefined ? String(rt.bool(e.k)) : `bool(${e.c})`);
  // a typed number for a compare: the number, or undefined when the text is not a plain number (then the full Scratch compare is used)
  const KN = e => { if (e.k === undefined) return undefined; const s = String(e.k); if (s.trim() === '') return undefined; const x = Number(s); return x !== x ? undefined : x; };
  function ex(nd, bx) {
    if (!nd) return V('""', 's', '');
    const G9 = window.GW9, t = nd.type; if (!PURE[t] || !G9.fastFN0 || G9.fastFN[t] !== G9.fastFN0[t]) {
      if (LEAF !== null && LEAF.b && LEAFT[t] === 1 && HOT === null && !IPM.length && window.GW_FAST_LEAF !== false) { stats.leaves = (stats.leaves || 0) + 1; return V(`(FL(),EVN(th,${LEAF.ref(nd)},${bx === 'boolean' ? '"boolean"' : '"value"'},${LEAF.ref(LEAF.b)}))`, 'a'); }
      stats.notPure[t] = (stats.notPure[t] || 0) + 1; return null; }
    const a = i => ex(nd.args && nd.args[i]), ab = i => ex(nd.args && nd.args[i], 'boolean');
    const two = f => { const x = a(0), y = a(1); return x === null || y === null ? null : f(x, y); }, one = f => { const x = a(0); return x === null ? null : f(x); };
    const cmp = (x, y, op) => { // op: '>' '<' '==='
      if (x.t === 'n' && y.t === 'n') return V(`(${x.c}${op}${y.c})`, 'b');
      const kx = KN(x), ky = KN(y);
      /* 29 Nov: a number that may be NaN against a plain number: NaN is compared as the text "NaN" in Scratch, so its answer is worked out
         now (G9.fastK.cmp, the same compare) and the check becomes one line with no call */
      if (ky !== undefined && kx === undefined && x.t === 'N' && window.GW_FAST_NCMP !== false) { const r = window.GW9.fastK.cmp(NaN, ky), nan = op === '>' ? r > 0 : op === '<' ? r < 0 : r === 0; return V(INL() ? `((_t=${x.c})===_t?_t${op === '>' ? '>' : op === '<' ? '<' : '==='}${NL(ky)}:${nan})` : `${op === '>' ? 'gtN' : op === '<' ? 'ltN' : 'eqN'}(${x.c},${NL(ky)},${nan})`, 'b'); }
      if (ky !== undefined && kx === undefined) return x.t === 'n' ? V(`(${x.c}${op}${NL(ky)})`, 'b') : V(`${op === '>' ? 'gtc' : op === '<' ? 'ltc' : 'eqc'}(${x.c},${NL(ky)})`, 'b');
      if (kx !== undefined && ky === undefined) return y.t === 'n' ? V(`(${NL(kx)}${op}${y.c})`, 'b') : V(`${op === '>' ? 'ltc' : op === '<' ? 'gtc' : 'eqc'}(${y.c},${NL(kx)})`, 'b');
      return V(`(cmp(${x.c},${y.c})${op === '===' ? '===' : op}0)`, 'b');
    };
    switch (t) {
      case 'literal': { const v = nd.value ?? ''; return typeof v === 'number' ? V(NL(v), v === v ? 'n' : 'N', v) : V(S(v), 's', v); }
      case 'get_var': { const n = nd.name || 'my variable'; return V(REF ? REF.rd(n) : `vg(th,${S(n)})`, (HOT && HOT.ty && HOT.ty.get(n)) || 'a'); }
      /* 1 Dec (Claude, speed, GTA ONLINE: thousands of "set o1x to ((x position - cx) / z)" a frame took the slow path): x position and
         y position with Scratch's float-noise rule (1.00000000001 -> 1, as G.evalNode does), direction as it is */
      case 'x_position': return V('rt.xy(th,0)', 'N');
      case 'y_position': return V('rt.xy(th,1)', 'N');
      case 'direction': return V('rt.xy(th,2)', 'N');
      case 'parameter': { const n = nd.name || 'arg1'; if (nd.kind === 'boolean' && /^is (compiled|turbowarp)\?$/i.test(String(n))) return null;   // 3 Dec: TurboWarp's "is compiled?" input, answered by the evaluator
        if (HOT && HOT.pm && HOT.pm.length) { const x = HOT.pm[HOT.pm.length - 1].get(n); return x === undefined ? null : x; }
        if (!HOT && IPM.length) { const x = IPM[IPM.length - 1].get(n); return x === undefined ? null : x; } return V(REF ? `pr(${REF.p(n)},${S(n)})` : `F.parameter(th,${S({ name: n })})`, 'a'); }
      /* with one side a plain finite number the answer can never be "not a number" (only inf-inf and 0*inf are), so no check is needed later */
      case 'op_add': return two((x, y) => V(`(${N_(x)}+${N_(y)})`, FIN(x) || FIN(y) ? 'n' : 'N'));
      case 'op_sub': return two((x, y) => V(`(${N_(x)}-${N_(y)})`, FIN(x) || FIN(y) ? 'n' : 'N'));
      case 'op_mul': return two((x, y) => V(`(${N_(x)}*${N_(y)})`, FIN(x, 1) || FIN(y, 1) ? 'n' : 'N'));
      case 'op_div': return two((x, y) => V(`(${N_(x)}/${N_(y)})`, 'N'));
      // 29 Nov: by a plain positive number (the usual case: mod 3, mod 360) Scratch's rule "result / divisor < 0" is the same as "result < 0":
      // no division needed
      case 'op_mod': return two((x, y) => { const ky = KN(y); return ky !== undefined && ky > 0 && ky !== Infinity && window.GW_FAST_MODP !== false ? V(INL() ? `((_t=${N_(x)}%${NL(ky)})<0?_t+${NL(ky)}:_t)` : `modp(${N_(x)},${NL(ky)})`, 'N') : V(`mod(${N_(x)},${N_(y)})`, 'N'); });
      case 'op_gt': return two((x, y) => cmp(x, y, '>'));
      case 'op_lt': return two((x, y) => cmp(x, y, '<'));
      case 'op_eq': return two((x, y) => cmp(x, y, '==='));
      case 'op_and': { const x = ab(0), y = x === null ? null : ab(1); return y === null ? null : V(`(${B_(x)}&&${B_(y)})`, 'b'); }
      case 'op_or': { const x = ab(0), y = x === null ? null : ab(1); return y === null ? null : V(`(${B_(x)}||${B_(y)})`, 'b'); }
      case 'op_not': { const x = ab(0); return x === null ? null : V(`(!${B_(x)})`, 'b'); }
      /* Episode 5.3: "item # of (thing) in [list]" and "pick random" as made code, with the evaluator's own helpers / rule (G9.itemNum, rnd = FN.op_random) */
      case 'list_itemnum': { const v = a(0); if (v === null) return null; return V(`G9.itemNum(${REF ? REF.la(nd.name) : `LA(null,${S(nd.name)})`},${v.c})`, 'n'); }
      case 'op_random': return two((x, y) => V(`rnd(${x.c},${y.c})`, 'a'));
      case 'op_join': return two((x, y) => V(`(${S_(x)}+${S_(y)})`, 's'));
      case 'op_contains': return two((x, y) => V(`(${S_(x)}).toLowerCase().includes((${S_(y)}).toLowerCase())`, 'b'));   // 1 Dec: the same test as G9.evalNode
      case 'op_round': return one(x => V(`Math.round(${N_(x)})`, 'n'));
      case 'op_mathop': return one(x => { const F1 = { sin: ['R10(Math.sin(Math.PI*N0(X)/180))', 'N'], cos: ['R10(Math.cos(Math.PI*N0(X)/180))', 'N'], abs: ['Math.abs(N0(X))', 'n'], floor: ['Math.floor(N0(X))', 'n'], ceiling: ['Math.ceil(N0(X))', 'n'], sqrt: ['Math.sqrt(N0(X))', 'N'] }[nd.op]; const R1 = c => (INL() && c.startsWith('R10(') ? `(Math.round(${c.slice(4, -1)}*1e10)/1e10)` : c);   // in a hot loop the rounding is written in place; sin / cos are -1..1 or NaN, so no "is it finite" check is needed (NaN stays NaN)
        if (F1 && window.GW_FAST_MATHOP !== false && (nd.op === 'sin' || nd.op === 'cos')) { const v = V(R1(x.t === 'n' ? F1[0].replace('N0(X)', () => x.c) : x.t === 'N' ? F1[0].replace('N0(X)', () => `(${x.c}||0)`) : F1[0].replace('X', () => x.c)), F1[1]); v.b1 = true; return v; }
        return F1 && window.GW_FAST_MATHOP !== false ? V(R1(x.t === 'n' ? F1[0].replace('N0(X)', () => x.c) : x.t === 'N' ? F1[0].replace('N0(X)', () => `(${x.c}||0)`) : F1[0].replace('X', () => x.c)), F1[1])   /* a sure number ('n') is used as it is */ : V(`mathop(${x.c},${S(nd.op)})`, 'a'); });
      /* 29 Nov: the length of a join is the sum of the two lengths (a word in the block has a known length): no new text is made */
      case 'op_length': { const j = nd.args && nd.args[0]; if (j && j.type === 'op_join' && window.GW9.fastFN0 && window.GW9.fastFN.op_join === window.GW9.fastFN0.op_join && window.GW_FAST_JOINLEN !== false) { const p = ex(j.args && j.args[0]), q = ex(j.args && j.args[1]); if (p !== null && q !== null) { const L = e => (e.k !== undefined ? String(String(e.k).length) : (e.t === 'n' || e.t === 'N') && window.GW_FAST_NLEN !== false ? `nlen(${e.c})` : `${S_(e)}.length`); return V(`(${L(p)}+${L(q)})`, 'n'); } } return one(x => V((x.t === 'n' || x.t === 'N') && x.k === undefined && window.GW_FAST_NLEN !== false ? `nlen(${x.c})` : `${S_(x)}.length`, 'n')); }
      // a position known to be a number: no text-to-number step (nz: NaN is 0, like the old nf); the same letter as before
      case 'op_letter': return two((x, y) => x.t === 'n' || x.t === 'N' ? V(`lt(${N_(x)}-1,${S_(y)})`, 's') : V(`letter(${x.c},${y.c})`, 's'));
      case 'list_length': return V(`${REF ? REF.la(nd.name) : `LA(null,${S(nd.name)})`}.length`, 'n');
      case 'list_item': { const i = ex(nd.index); if (i === null) return null; const A = REF ? REF.la(nd.name) : `LA(null,${S(nd.name)})`; if (!(INL() && /^HA\d+$/.test(A) && (i.t === 'n' || i.t === 'N') && i.k === undefined)) return V(`item(${A},${i.c})`, 'a');
        /* .nc = the same item already as a number, for when a number is wanted: a number in the list stays a plain number all the way
           (no detour through "number or text"). Off: window.GW_LIST_NC = false */
        const v = V(`((_t=Math.floor(${i.c}))>=1&&_t<=${A}.length?(${A}[_t-1]??""):"")`, 'a');
        if (window.GW_LIST_NC !== false) { v.nc = `((_t=Math.floor(${i.c}))>=1&&_t<=${A}.length?((_t=+(${A}[_t-1]??""))===_t?_t:0):0)`;   // +x is Number(x) for the numbers and text a list holds
          /* a position that is a plain local: one check says "a whole number, 0 or more, inside the list" (k>>>0===k), then the item is read
             straight; anything else (a fraction, NaN, past the end) takes the full rule above. Off: window.GW_LIST_POS = false */
          if (window.GW_LIST_POS !== false && /^(H|IP)\d+$/.test(i.c)) { v.ncSlow = v.nc; v.nc = `(((_k=${i.c}-1)>>>0)===_k?(_k<${A}.length?((_t=+(${A}[_k]??""))===_t?_t:0):0):${v.ncSlow})`;   /* a whole number past the end: 0 at once */ } }
        return v; }
      case 'timer': return V('tmr()', 'n');
      // 29 Nov: the same sum as the old evaluator (app.html, case 'days_since_2000'); 946684800000 = Date.UTC(2000, 0, 1)
      case 'days_since_2000': return V('((Date.now()-946684800000)/86400000)', 'n');
    }
    return null;
  }
  // the old interface (tests and older callers): JavaScript text of a value, or null
  function expr(nd, bool) { if (!nd) return bool ? 'false' : '""'; const e = ex(nd); return e === null ? null : bool ? B_(e) : e.c; }
  const PRE = 'const G=window.GW,G9=window.GW9,ENG=window.Engine,F=G9.fastFN0,{num,cmp,mathop,nf}=G9.fastK,FR=window.GW_FAST_RT,cn=FR.cn,vh=FR.vh,lh=FR.lh,ph=FR.ph,bool=FR.bool,idx=FR.idx,EMPTY=[];' +
    'let _t;const LMAX=FR.lmax(),EVN=(th,n,x,o)=>{o.__thread=th;return G9.evalNode(th,n,x,o);},isI=v=>typeof v==="number"?(v!==v||(Number.isInteger(v)&&Math.abs(v)<1e21)):typeof v==="boolean"?true:!String(v).includes("."),rnd=(f,t)=>{const a=num(f),b=num(t),lo=Math.min(a,b),hi=Math.max(a,b);if(lo===hi)return lo;if(isI(f)&&isI(t))return lo+Math.floor(Math.random()*(hi+1-lo));return Math.random()*(hi-lo)+lo;};const lv=v=>typeof v==="number"&&v-v===0&&(v!==0||1/v>0)?v:String(v);const mod=(a,b)=>{let r=a%b;if(r/b<0)r+=b;return r;},modp=(a,b)=>{const r=a%b;return r<0?r+b:r;},gtN=(x,c,n)=>x===x?x>c:n,ltN=(x,c,n)=>x===x?x<c:n,eqN=(x,c,n)=>x===x?x===c:n,item=(a,v)=>{const i=idx(v,a.length);return i?(a[i-1]??""):"";},nz=x=>x===x?x:0,' +
    'LA=(h,n)=>(h!==null?h[n]:ENG.lists?.[n])||EMPTY,LG=FR.LG,pr=(h,n)=>h!==null?h[n]:0,tmr=()=>{const n=ENG.clockNow?ENG.clockNow():performance.now();return (n-(ENG.timerStarted||n))/1000;},' +
    'gtc=(x,c)=>typeof x==="number"&&x===x?x>c:cmp(x,c)>0,ltc=(x,c)=>typeof x==="number"&&x===x?x<c:cmp(x,c)<0,eqc=(x,c)=>typeof x==="number"&&x===x?x===c:cmp(x,c)===0,' +
    'DG=Math.PI/180,R10=r=>Number.isFinite(r)?Math.round(r*1e10)/1e10:r,N0=x=>Number(x)||0,rd=(o,th,n)=>{if(o){const v=o[n];if(v!==undefined)return v;}return vg(th,n);},vg=(th,n)=>{const o=vh(th,n);if(!o)return G9.scopedValue(th,n,true);const v=o[n];return v===undefined?G9.scopedValue(th,n,true):v;},' +
    'letter=(x,y)=>{const i=(nf(x)||0)-1,st=String(y);return i<0||i>=st.length?"":st.charAt(i);},lt=(i,st)=>i<0||i>=st.length?"":st.charAt(i),' +
    'nlen=x=>{if(x===Math.floor(x)&&x>-1e15&&x<1e15){const a=x<0?-x:x;return (x<0?1:0)+(a<10?1:a<100?2:a<1e3?3:a<1e4?4:a<1e5?5:a<1e6?6:a<1e7?7:a<1e8?8:a<1e9?9:a<1e10?10:a<1e11?11:a<1e12?12:a<1e13?13:a<1e14?14:15);}return String(x).length;};';

  /* ---------- the writer: blocks -> JavaScript text ---------- */
  /* 28 Nov (stage 2.3, speed): variables are kept in the made function's own JavaScript locals between "sync points" and written back
     to their real place before anything else can look at them: before every pause, My Block call, go-between block, old-way value,
     and at the end. Other scripts, the monitors, the editor and the old block code only run at those points, so they always see the
     right values. A variable that is also the name of a My Block input in the same place is not kept (both reach the same box).
     At most 30 per place. Off: window.GW_FAST_CACHE = false */
  function write(blocks) {
    const E = [], K = { ep: GW.__wsEpoch, dead: false, checks: [] }; const ref = b => { E.push(b); return 'E[' + (E.length - 1) + ']'; };
    const leafPrev = LEAF; LEAF = { ref, b: null };   // Episode 5.3: everyday reporters inside made values (see LEAF)
    const TE = window.GW.__typeEp, SB3 = window.GW.__sb3Project === true;
    /* 2 Dec (Claude, Episode 6, checked against TurboWarp: a My Block calling itself went 1,000,000 deep in 12 s, TurboWarp 706): a My Block
       call whose My Block is already running just above it on this script's stack (Scratch's own rule, see app.html recCall) pauses
       first, like the end of a loop pass, when not inside "run without screen refresh". Recursion that draws shows step by step, as in
       Scratch. Off: window.GW_REC_YIELD = false */
    const REC = window.GW_REC_YIELD !== false && !!(GW.__runner && GW.__runner.recCall);
    /* 1 Dec (Claude): a typed repeat count ("repeat 100000") is worked out once here, with the same rule as rt.count (round of the
       number), and used while typed values are unchanged (okT); before, every repeat asked the page for its count (0.1 - 0.3 ms the
       first time). Off: window.GW_FAST_REPK = false */
    const repK = b => { if (window.GW_FAST_REPK === false || !window.GW8 || !window.GW8.coerceNumber) return null;
      try { const h = b.querySelector(':scope > .block-c-header'); if (!h || h.querySelector('[data-expr], .scratch-block')) return null;   // a block dropped in the count: not typed
        const ins = h.querySelectorAll(':scope > input.block-input'); if (ins.length !== 1) return null; const k0 = Number(String(ins[0].value ?? '')), k = Math.round(k0 === k0 ? k0 : 0);
        return Number.isFinite(k) ? k : null; } catch (e) { return null; } };
    const slotEx = (b, slot, bx) => { if (!slot || window.GW_FAST_VALUES === false) return null; const raw = slot.getAttribute('data-expr'); if (!raw) return null; let x = null; const lb = LEAF.b; LEAF.b = b; try { x = ex(window.GW9.slotNode(slot), bx); } catch (e) { x = null; } finally { LEAF.b = lb; } if (x === null) return null; K.checks.push([slot, raw, b]); stats.madeValues++; return x; };
    const FLc = 'FL();';
    const Y = '{FL();yield;RS();}';                                        // write back, pause, then look again at what may have changed
    const RET = '{FL();return;}';
    let TICK = `if(++rt.ops>rt.nx&&rt.tick(th,W))${Y}`;   // '' while a My Block's inside is written in place (leafCall)
    const PASS = `if(th.finished)${RET}if(rt.pass(th,W))${Y}`;
    const condSrc = b => { const sl = GW.ownParts(b).bool, e = ref(b); const x = sl && !b.getAttribute('data-condition') ? slotEx(b, sl, 'boolean') : null; return x === null ? `(FL(),rt.cond(th,${e}))` : `(ok?(${B_(x)}?1:0):(FL(),rt.cond(th,${e})))`; };
    const COND = (v, src) => `for(;;){${v}=${src};if(${v}!==2)break;${Y}}`;
    let uid = 0;
    const VN = new Map(), LN = new Map(), PN = new Map();
    let CA = null;                                                         // name -> bit of the variables kept in locals (null: none)
    /* 3 Dec (Claude, Glitch Hunt RTX + 3D Dark House: their drawing My Blocks use 40-60 variables, only the first 30 were kept in locals and a
       loop that used one more could not be made fast). Up to 60 now: bits 0-29 in cm/dm, 30-59 in cn/dn (a bit below 0 means the second pair). */
    const MW = B => (B > 0 ? ['cm', 'dm', B] : ['cn', 'dn', -B]);
    const name = (m, p) => n => { if (!m.has(n)) m.set(n, p + m.size); return m.get(n); };
    const vN = name(VN, 'V'), lN = name(LN, 'L'), lbit = k => { const i = +k.slice(1); return window.GW_FAST_CACHE === false || i >= 30 ? 0 : 1 << i; };
    const pN = name(PN, 'P');
    REF = window.GW_FAST_VREF === false ? null : { v: vN, l: lN, p: n => { const k = pN(n); if (HOT) HOT.x.add(k); return k; },
      rd: n => { const k = vN(n), q = S(n), B = CA && CA.get(n); if (!B) { if (HOT) HOT.x.add(k); return `rd(${k},th,${q})`; } if (HOT) return HOT.uv(n, k, B, false); const x = 'X' + k.slice(1), [c_, , b_] = MW(B); return `(${c_}&${b_}?${x}:(${x}=rd(${k},th,${q}),${c_}|=${k}!==null?${b_}:0,${x}))`; },
      // a list read (may be the shared empty list) and a list to change (made when missing); both kept in a local until the next sync point
      la: n => { const k = lN(n), q = S(n), B = lbit(k); if (HOT) { if (B) return HOT.ul(n, k, B, false); HOT.x.add(k); } return B ? `(lm&${B}?A${k.slice(1)}:(A${k.slice(1)}=LA(${k},${q}),lm|=${B},A${k.slice(1)}))` : `LA(${k},${q})`; },
      lw: n => { const k = lN(n), q = S(n), B = lbit(k); if (HOT) { if (B) return HOT.ul(n, k, B, true); HOT.x.add(k); } return B ? `(lm&${B}&&A${k.slice(1)}!==EMPTY?A${k.slice(1)}:(A${k.slice(1)}=LG(${k},${q}),lm|=${B},A${k.slice(1)}))` : `LG(${k},${q})`; } };
    const seq = list => list.map(stmt).join('\n');
    const body = c => seq(c ? R.kids(c) : []);
    // the worked-out values of a set / change / list block: { vals, nm }, or null when they cannot be made into code
    function madeVals(b, t, isVar) {
      if (window.GW_FAST_ARGS === false || b.dataset.gw9MenuExpr || !(isVar ? GW.__fastVar && GW.__menuValue : GW.__fastList)) return null;
      const sel = b.querySelector('.block-select'), parts = GW.ownParts ? GW.ownParts(b).cmd : null;
      const n = t === 'list_replace' || t === 'list_insert' ? 2 : 1;
      let vals = null;
      if (sel && parts && parts.length === n) {
        vals = parts.map(([slot, inp]) => { if (slot && slot.getAttribute('data-expr')) return slotEx(b, slot); const el = inp || (slot && slot.querySelector('.block-input')); if (!el) return null; const st = String(el.value ?? ''); return isVar ? null : V(S(st), 's', st); });
        if (!vals.every(x => x !== null)) vals = null;
      }
      /* 3 Dec (Claude, speed, owner's zombie game: 18 "replace item (item # of [speed] in Z-data + 1) of Z-data with [3]" blocks went the slow
         way on every run because their typed value is a plain box, not a slot): a list block whose inputs are slots and typed boxes mixed
         is made too. The inputs in the block's own order; a typed box is text, as before. */
      if (!vals && !isVar && sel && parts && parts.length < n && window.GW_FAST_MIXED !== false) {
        const seq = [...b.querySelectorAll('.gw-input-slot[data-cmd="1"], .block-input')].filter(x => x.closest('.scratch-block') === b && !(x.classList.contains('block-input') && (x.dataset.slotProxy === '1' || x.closest('.gw-input-slot'))));
        if (seq.length === n) { vals = seq.map(x => { if (x.classList.contains('gw-input-slot')) { if (x.getAttribute('data-expr')) return slotEx(b, x); const el = x.querySelector('.block-input'); if (!el) return null; const st = String(el.value ?? ''); return V(S(st), 's', st); } const st = String(x.value ?? ''); return V(S(st), 's', st); });
          if (!vals.every(x => x !== null)) vals = null; else stats.madeMixed = (stats.madeMixed || 0) + 1; }
      }
      // a typed value in set / change: the same rules as the old fast path (GW.__fastVar), worked out once
      if (!vals && isVar && sel && window.GW_FAST_TYPED !== false) {
        const slot = [...b.querySelectorAll('.gw-input-slot[data-slot-index="0"]')].find(el => el.closest('.scratch-block') === b) || null;
        const inp = slot ? (!slot.getAttribute('data-expr') ? slot.querySelector('.block-input') : null) : ([...b.querySelectorAll('.block-input')].find(el => el.closest('.scratch-block') === b) || null);
        if (inp && slot === b.querySelector('.gw-input-slot[data-slot-index="0"]')) {
          const st = String(inp.value ?? '').trim(), x = Number(st), GV = window.Engine && window.Engine.variables;
          if (st !== '' && Number.isFinite(x) && !(GV && hasOwn.call(GV, st))) vals = [t === 'set_var' ? V(S(st), 's', st) : V(NL(x), 'n', x)];
          else if (SB3 && t === 'change_var' && window.GW_CHANGE_INF !== false) vals = [V(NL(numOf(st)), 'n', numOf(st))];
          else if (SB3 && t === 'set_var') { const raw = String(inp.value ?? ''), u = st !== '' && Number.isFinite(x) ? st : raw; vals = [V(S(u), 's', u)]; }   // 1 Dec: typed text, stored as typed (a .sb3 never reads typed text as a variable name)
        }
      }
      if (!vals) return null;
      const sel2 = b.querySelector('.block-select');
      return { vals, nm: isVar ? rt.nm(sel2) : ((window.GW_MENU_CACHE === false || !GW.__menuValue) ? sel2.value : GW.__menuValue(sel2)) || '' };
    }
    /* 29 Nov (lane A mission, speed): HOT LOOPS. A "repeat" inside "run without screen refresh" whose inside is only made set / change /
       list / if / if else blocks runs as a plain JavaScript loop on its own locals. Inside such a loop nothing else can run or look at the
       variables (warp: no pause at the end of a pass, and none of these blocks can pause), so the checks the normal loop makes before every
       block (code area changed, typing, run without screen refresh, the block counter) are made once before the loop. The clock is still
       checked every 4096 passes: after 500 ms the normal loop takes over and pauses exactly like before. Same answers as the normal loop.
       Off: window.GW_FAST_HOT = false */
    HOT = null;
    const hotNew = () => ({ v: new Map(), l: new Map(), x: new Set(), wt: new Map(), ty: null,
      w2(n, t) { const o = this.wt.get(n); this.wt.set(n, o === undefined ? t : o === t ? t : (o === 'n' || o === 'N') && (t === 'n' || t === 'N') ? 'N' : 'x'); },
      uv(n, k, B, w) { const o = this.v.get(n); if (o) o.w = o.w || w; else this.v.set(n, { k, B, w }); return 'H' + k.slice(1); },
      ul(n, k, B, w) { const o = this.l.get(n); if (o) o.w = o.w || w; else this.l.set(n, { k, B, w }); return 'HA' + k.slice(1); } });
    // the worked-out numbers of a go to x y / set x / set y / change x / change y block, or null when they cannot be made into code
    const MOVES = { goto_xy: 0, set_x: 1, set_y: 2, change_x: 3, change_y: 4 };
    const C2 = { move: 1, turn_cw: 1, turn_ccw: 1, point_direction: 1, set_rotation_style: 2, switch_costume: 2 };
    // the one input of a block, in its own box or slot (a typed value stays text: the go-between reads it the same way)
    const oneVal = b => { const seq = [...b.querySelectorAll('.gw-input-slot[data-cmd="1"], .block-input')].filter(x => x.closest('.scratch-block') === b && !(x.classList.contains('block-input') && (x.dataset.slotProxy === '1' || x.closest('.gw-input-slot'))));
      if (seq.length !== 1) return null; const x = seq[0];
      if (x.classList.contains('gw-input-slot')) { if (x.getAttribute('data-expr')) return slotEx(b, x); const el = x.querySelector('.block-input'); if (!el) return null; const st = String(el.value ?? ''); return V(S(st), 's', st); }
      const st = String(x.value ?? ''); return V(S(st), 's', st); };
    // a My Block call's inputs as made code ("count,code0,code1,..."), or null (then the call works them out itself, as before)
    const callArgs = b => { if (window.GW_FAST_CALLARGS === false) return null; const name = b.dataset.proc, G8 = window.GW8; if (!name || !G8 || !G8.customDefsAll) return null;
      const all = G8.customDefsAll[name]; let d = G8.customDefs && G8.customDefs[name]; if (!all || !all.length) return null;
      /* 3 Dec (Claude, owner's zombie game: Z1 and Z2 both have "move to player and calculate", so its inputs were worked out the slow way on
         every call): when several sprites have a My Block with this name, the inputs follow the one this call's own sprite runs (the first
         of its sprite in the file, like Scratch and GW's pickDef). The kept call (b.__gwFC) is still checked before every use. */
      if (all.length !== 1 || all[0] !== d) { if (window.GW_FAST_CALLMANY === false) return null; const st = b.closest('.block-stack'), ow = st && st.dataset.owner;
        d = ow == null ? null : all.find(x => x && x.definition && x.definition.parentElement && x.definition.parentElement.dataset.owner === ow) || null; }
      if (!d || !d.params) return null; const k = d.params.length; if (k > 16) return null;
      const slots = [...b.querySelectorAll('.gw-input-slot[data-arg-index]')].filter(x => x.closest('.scratch-block') === b).sort((x, y) => x.dataset.argIndex - y.dataset.argIndex), xs = [];
      for (let i = 0; i < k; i++) { const sl = slots[i]; let x;
        if (!sl) x = V('""', 's', '');
        else { const nd = window.GW9.slotNode(sl), kind = sl.dataset.slotKind;
          if (!nd) x = kind === 'boolean' ? V('false', 'b') : V('""', 's', '');
          else { const lb = LEAF.b; LEAF.b = b; try { x = ex(nd); } catch (e) { x = null; } finally { LEAF.b = lb; } if (x === null || (kind === 'boolean' && x.t !== 'b')) return null; } // 3 Dec: touching / x position of ... as one asked reporter, like menus
          K.checks.push([sl, sl.getAttribute('data-expr'), b]); }
        xs.push(x.c); }
      return [k, xs.map(c => ',' + c).join('')]; };
    const PEN_OPS = new Set(['penDown', 'penUp', 'setPenColorToColor', 'setPenSizeTo', 'changePenSizeBy', 'setPenColorParamTo', 'changePenColorParamBy', 'stamp', 'clear', 'setPenShadeToNumber', 'changePenShadeBy', 'setPenHueToNumber', 'changePenHueBy']);
    // a pen block's inputs as made code ("NAME:code,..."), or null when one of them cannot be made (then the block keeps the go-between)
    const penArgs = b => { const out = []; let f = {}; try { f = JSON.parse(b.dataset.extFields || '{}'); } catch (e) { return null; }
      for (const k in f) out.push(`${JSON.stringify(k)}:${JSON.stringify(f[k])}`);
      const own = sel => [...b.querySelectorAll(sel)].filter(x => x.closest('.scratch-block') === b);
      for (const el of [...own('[data-ext-arg]'), ...own('.gw-input-slot[data-ext-arg-name]')]) { const name = el.dataset.extArg || el.dataset.extArgName; if (!name) continue; let code;
        if (el.classList.contains('gw-input-slot')) { const nd = window.GW9.slotNode(el); if (!nd) code = '""'; else { let x = null; try { x = ex(nd); } catch (e) { x = null; } if (x === null) return null; K.checks.push([el, el.getAttribute('data-expr'), b]); code = x.c; } }
        else code = S(String(el.value ?? ''));
        out.push(`${JSON.stringify(name)}:${code}`); }
      return out.join(','); };
    function moveVals(b, MV) {
      if (window.GW_FAST_MOVE === false || !GW.__fastMove || !GW.__penFollow || !GW.ownParts || b.dataset.gw9MenuExpr) return null;
      const parts = GW.ownParts(b).cmd, GV = window.Engine && window.Engine.variables; if (parts.length !== (MV === 0 ? 2 : 1)) return null;
      const vals = parts.map(([slot, inp]) => { if (slot && slot.getAttribute('data-expr')) return slotEx(b, slot); const el = inp || (slot && slot.querySelector('.block-input')); if (!el) return null; const st = String(el.value ?? '').trim(), x = Number(st); return st !== '' && x === x && !(GV && hasOwn.call(GV, st)) ? V(NL(x), 'n', x) : null; });
      return vals.every(x => x !== null) ? vals : null;
    }
    function hbody(c) { const ks = c ? R.kids(c) : []; let s = ''; for (const k of ks) { const x = hstmt(k); if (x === null) { if (window.GW_FAST_DEBUG) console.log('[hot] stmt no', k.dataset.type); return null; } s += x; } return s; }
    /* 30 Nov (Claude, speed): a call of a My Block without inputs inside a hot loop is written out in place (the block's own inside, as hot
       code) when there is exactly one definition of that name and all of its inside can be hot code. No call, no frame, no generator:
       the old call cost about 1.5 millionths of a second (page lookups for every call). Not for a block that calls itself (4 levels at most).
       Off: window.GW_FAST_INLINE_CALL = false */
    // the one definition of a call's My Block, with its inside, when the call may be written in place (not one that calls itself, 4 levels at most)
    function inlDef(b) {
      if (window.GW_FAST_INLINE_CALL === false) return null;
      const name = b.dataset.proc, G8 = window.GW8; if (!name || !G8) return null;
      if (!G8.customDefsAll) { try { G8.indexCustomProcedures(); } catch (e) {} }
      const all = G8.customDefsAll && G8.customDefsAll[name], d = G8.customDefs && G8.customDefs[name];
      if (!all || all.length !== 1 || all[0] !== d || !d.definition || !d.definition.isConnected) return null;
      const c = d.definition.querySelector(':scope > .block-c-body'), st = HOT.inl || (HOT.inl = []); if (!c || st.length >= 4 || st.includes(d.definition)) return null;
      return { d, c };
    }
    function hcall(b) {
      const f = inlDef(b); if (!f) return null; const { d, c } = f, st = HOT.inl, pm = HOT.pm || (HOT.pm = []);
      /* inputs: worked out once, in order, before the inside runs (as a real call does); a typed value is used as it is, anything else is
         kept in its own local. Inside, an input block reads that local; an input name the block does not have: no in-place call. */
      const slots = [...b.querySelectorAll('.gw-input-slot[data-arg-index]')].filter(x => x.closest('.scratch-block') === b).sort((x, y) => x.dataset.argIndex - y.dataset.argIndex);
      const bind = new Map(); let pre = '';
      for (let i = 0; i < d.params.length; i++) { const sl = slots[i]; let x;
        if (!sl) x = V('""', 's', '');
        else { const nd = window.GW9.slotNode(sl), kind = sl.dataset.slotKind; K.checks.push([sl, sl.getAttribute('data-expr'), b]);   // a value typed into the slot later makes this code out of date
          if (!nd) x = kind === 'boolean' ? V('false', 'b') : V('""', 's', '');
          else { try { x = ex(nd); } catch (e) { x = null; } if (x === null || x === undefined || (kind === 'boolean' && x.t !== 'b')) return null; } }
        if (x.k === undefined && !/^(false|IP\d+)$/.test(x.c)) { const v = 'IP' + (HOT.pc = (HOT.pc || 0) + 1); pre += `const ${v}=${x.c};`; x = V(v, x.t); }
        bind.set(d.params[i], x); }
      st.push(d.definition); pm.push(bind); let body = null; try { body = hbody(c); } finally { st.pop(); pm.pop(); }
      // 1 Dec (Episode 5.1): the call's power line lights up again (once a frame), as when it was a real call
      return body === null ? null : `{if(${ref(b)}.__gwPLf!==G.__frameAt)${ref(b)}.__thread=th;${pre}${body}}`;
    }
    /* 1 Dec (Claude, speed, GTA ONLINE: "Set P1 x y z" is three sets and ran 70,000 times every 3 s as a real call): outside hot loops, a call
       of a My Block whose inside only sets, changes, moves, draws with the pen, changes lists, asks "if" and calls other such My Blocks (no loop,
       pause, stop or any other block) is written in place. Its inputs are worked out once, in order, before the inside runs, like a real call.
       Used while nobody typed and the code area is the one it was made from (else the real call). Off: window.GW_FAST_LEAF = false */
    const LEAFT = { set_var: 1, change_var: 1, list_add: 1, list_replace: 1, list_delete: 1, list_insert: 1 }, LST = [];
    function leafStmt(k) { const t = k.dataset.type || '';
      if (t === 'if' || t === 'if_else') { const c = condSrc(k); if (!c.startsWith('(ok?')) return null; const a = leafSeq(R.thenBody(k)); if (a === null) return null;
        if (t === 'if') return `if(${c}){${a}}`; const e2 = leafSeq(R.elseBody(k)); return e2 === null ? null : `if(${c}){${a}}else{${e2}}`; }
      if (t === 'call_custom') return leafCall(k);
      if (!LEAFT[t] && MOVES[t] === undefined && !(t === 'ext_cmd' && k.dataset.extId === 'pen' && PEN_OPS.has(k.dataset.opcode))) return null;
      const c = stmt(k); return c.startsWith('if(okT){') ? c : null; }
    function leafSeq(c) { let out = ''; for (const k of (c ? R.kids(c) : [])) { const x = leafStmt(k); if (x === null) return null; out += x + '\n'; } return out; }
    function leafCall(b) {
      if (window.GW_FAST_LEAF === false || HOT || !REF) return null;
      const name = b.dataset.proc, G8 = window.GW8; if (!name || !G8) return null;
      const all = G8.customDefsAll && G8.customDefsAll[name], d = G8.customDefs && G8.customDefs[name];
      if (!all || all.length !== 1 || all[0] !== d || !d.params || !d.definition || !d.definition.isConnected || LST.length >= 4 || LST.includes(d.definition)) return null;
      const c = d.definition.querySelector(':scope > .block-c-body'); if (!c) return null;
      const slots = [...b.querySelectorAll('.gw-input-slot[data-arg-index]')].filter(x => x.closest('.scratch-block') === b).sort((x, y) => x.dataset.argIndex - y.dataset.argIndex);
      const bind = new Map(); let pre = '';
      for (let i = 0; i < d.params.length; i++) { const sl = slots[i]; let x;
        if (!sl) x = V('""', 's', '');
        else { const nd = window.GW9.slotNode(sl), kind = sl.dataset.slotKind; K.checks.push([sl, sl.getAttribute('data-expr'), b]);
          if (!nd) x = kind === 'boolean' ? V('false', 'b') : V('""', 's', '');
          else { try { x = ex(nd); } catch (e) { x = null; } if (x === null || x === undefined || (kind === 'boolean' && x.t !== 'b')) return null; } }
        if (x.k === undefined && !/^(false|true|IQ\d+)$/.test(x.c)) { const v = 'IQ' + (uid++); pre += `const ${v}=${x.c};`; x = V(v, x.t); }
        bind.set(d.params[i], x); }
      const T0 = TICK; TICK = ''; LST.push(d.definition); IPM.push(bind); let body = null;
      try { body = leafSeq(c); } finally { TICK = T0; LST.pop(); IPM.pop(); }
      if (body === null) return null; stats.leafCalls = (stats.leafCalls || 0) + 1;
      // 1 Dec (Episode 5.1): the call's power line lights up as for a real call, and afterwards the script is "on" the call block again
      // (the running dot and the C-block electricity follow th.__gwLast; the inside never pauses, so nobody sees it in between)
      return `{${ref(b)}.__thread=th;${pre}${body}th.__gwLast=${ref(b)};}`;
    }
    function hstmt(b) {
      const t = b.dataset.type || '';
      if (t === 'call_custom') return hcall(b);
      if (t === 'if' || t === 'if_else') {
        if (b.getAttribute('data-condition')) return null;
        const sl = GW.ownParts(b).bool, x = sl ? slotEx(b, sl, 'boolean') : null; if (x === null) return null;
        const a = hbody(R.thenBody(b)); if (a === null) return null;
        if (t === 'if') return `if(${B_(x)}){${a}}`;
        const c = hbody(R.elseBody(b)); return c === null ? null : `if(${B_(x)}){${a}}else{${c}}`;
      }
      const isVar = t === 'set_var' || t === 'change_var', isList = t === 'list_add' || t === 'list_replace' || t === 'list_delete' || t === 'list_insert';
      /* 30 Nov: a move block may sit in a hot loop, but only inside run without screen refresh (outside it a move asks for a redraw and the loop has to pause after that pass) */
      if (MOVES[t] !== undefined) { const vals = moveVals(b, MOVES[t]); if (!vals) return null; HOT.mv = true; return `rt.gx(th,${MOVES[t]},${N_(vals[0])},${vals[1] ? N_(vals[1]) : '0'});`; }
      if (!isVar && !isList) return null;
      let m; try { m = madeVals(b, t, isVar); } catch (e) { if (window.GW_FAST_DEBUG) console.log('[hot] madeVals threw', String(e && e.stack || e).slice(0, 300)); throw e; } if (!m) { if (window.GW_FAST_DEBUG) console.log('[hot] madeVals null'); return null; } const { vals, nm } = m;
      if (isVar) { const k = REF.v(nm), B = CA.get(nm); if (!B) { if (window.GW_FAST_DEBUG) console.log('[hot] no bit', nm, [...CA.keys()].join('|')); return null; } const h = HOT.uv(nm, k, B, true), x = vals[0];
        if (t === 'set_var') { HOT.w2(nm, x.t === 'n' || x.t === 'N' ? x.t : 'x'); return `${h}=${x.c};`; }
        const c = x.k !== undefined && x.t === 'n' && !Object.is(numOf(x.k), -0) && Number.isFinite(numOf(x.k)), ty = HOT.ty && HOT.ty.get(nm);
        HOT.w2(nm, c ? 'n' : 'N');
        // change by: Scratch's number of the variable (text "Infinity" is Infinity, other text and NaN are 0). (+v||0) is the same number
        // when the amount is a plain number other than -0; a variable known to hold a number is used as it is (NaN still counts as 0)
        return ty === 'n' ? `${h}=${h}+${N_(x)};` : ty === 'N' ? `${h}=(${h}===${h}?${h}:0)+${N_(x)};` : c && window.GW_CHANGE_INF !== false ? `${h}=(+${h}||0)+${N_(x)};` : `${h}=cn(${h})+${N_(x)};`; }
      const a = REF.lw(nm); if (!/^HA\d+$/.test(a)) return null; const e = ref(b), ix = x => (x.k !== undefined ? S_(x) : x.c);
      /* 30 Nov (Claude, speed): a worked-out number goes into the list as a number, like Scratch (was: always as text). Typed values and text stay text;
         Infinity, NaN and -0 stay text too, so saving and undo (JSON) keep them. Off: window.GW_LIST_NUM = false */
      const LV_ = x => (x.k !== undefined || x.t === 's' || window.GW_LIST_NUM === false ? S_(x) : INL() ? (x.t === 'n' || x.t === 'N' ? `((_t=${x.c})-_t===0&&(_t!==0||1/_t>0)?_t:String(_t))` : `(typeof(_t=${x.c})==="number"&&_t-_t===0&&(_t!==0||1/_t>0)?_t:String(_t))`) : `lv(${x.c})`);
      if (t === 'list_replace' && vals[0].k === undefined && (vals[0].t === 'n' || vals[0].t === 'N')) { const v = vals[1], st = INL() && v.k === undefined && (v.t === 'n' || v.t === 'N') && window.GW_LIST_NUM !== false;   // a number: two plain stores, not one "number or text" value
        /* replace item i with (something made of item i of the same list): inside the range check the position is already known, so the
           item is read straight (i is a plain local, nothing in between can change it). Off: window.GW_LIST_SAMEPOS = false */
        const ic = vals[0].c, simple = /^(H|IP)\d+$/.test(ic);
        if (st && simple && window.GW_LIST_POS !== false && window.GW_LIST_NC !== false) {
          const slowNc = `((_t=Math.floor(${ic}))>=1&&_t<=${a}.length?((_t=+(${a}[_t-1]??""))===_t?_t:0):0)`, fastNc = `(((_k=${ic}-1)>>>0)===_k?(_k<${a}.length?((_t=+(${a}[_k]??""))===_t?_t:0):0):${slowNc})`;
          const vc = window.GW_LIST_SAMEPOS !== false ? v.c.split(fastNc).join(`((_t=+(${a}[k]??""))===_t?_t:0)`) : v.c;   // the same item, inside the range check: read straight
          return `{const k=${ic}-1;if((k>>>0)===k){if(k<${a}.length){const kv=${vc};if(kv-kv===0&&(kv!==0||1/kv>0))${a}[k]=kv;else ${a}[k]=String(kv);}}else rt.lr(th,${e},${a},${ic},${LV_(v)});}`; }   /* a whole number past the end: nothing to do, no call */
        return st ? `{const k=Math.floor(${ic});if(k>=1&&k<=${a}.length){const kv=${v.c};if(kv-kv===0&&(kv!==0||1/kv>0))${a}[k-1]=kv;else ${a}[k-1]=String(kv);}}` : `{const k=Math.floor(${ic});if(k>=1&&k<=${a}.length)${a}[k-1]=${LV_(vals[1])};}`; }
      return t === 'list_add' ? `if(${a}.length<LMAX)${a}.push(${LV_(vals[0])});` : t === 'list_replace' ? `rt.lr(th,${e},${a},${ix(vals[0])},${LV_(vals[1])});`
        : t === 'list_delete' ? `rt.ld(th,${e},${a},${ix(vals[0])});` : `rt.li(th,${e},${a},${LV_(vals[0])},${ix(vals[1])});`;
    }
    // the variables a list of blocks surely sets or changes on every way through it (if else: both sides; if: none)
    function defW(c) { const out = new Set(); for (const k of (c ? R.kids(c) : [])) { const t = k.dataset.type || '';
      if (t === 'set_var' || t === 'change_var') { const m = madeVals(k, t, true); if (m) out.add(m.nm); }
      else if (t === 'if_else') { const a = defW(R.thenBody(k)), b = defW(R.elseBody(k)); for (const n of a) if (b.has(n)) out.add(n); }
      else if (t === 'call_custom' && HOT) { const f = inlDef(k); if (f) { const pm = HOT.pm || (HOT.pm = []); HOT.inl.push(f.d.definition); pm.push(new Map(f.d.params.map(p => [p, V('0', 'a')])));   // 1 Dec: a My Block written in place counts with its inside
          try { for (const n of defW(f.c)) out.add(n); } finally { HOT.inl.pop(); pm.pop(); } } } } return out; }
    /* { cond, code } of the hot version of a loop, or null. kind 'r' = repeat (v counts the passes left), 'u' = repeat until (afterwards
       v is 1 when the condition came true, 2 when the loop stopped for time). The loop itself is a plain function next to the made script
       (not inside the script's pausing function), because the browser only turns long-running loops in plain functions into its fastest
       machine code; its values go in and out through one small object. It runs in chunks of 4096 passes and checks the clock between them:
       inside "run without screen refresh" the 500 ms rule, else this frame's script time (and only while no other script runs and no
       redraw was asked, the same rule as the normal loop's end of a pass). */
    let HF = [];
    function hotLoop(b, kind, v) {
      if (window.GW_FAST_HOT === false || !REF) return null;
      if (!CA) {   // pass 1 (names only): a My Block call inside the loop may be written in place in pass 2, so the names its inside uses are found now
        const tb = R.thenBody(b);
        if (tb && window.GW_FAST_CACHE !== false && window.GW_FAST_INLINE_CALL !== false && tb.querySelector('[data-type="call_custom"]')) {
          CA = { get: () => 1, keys: () => [] }; HOT = hotNew(); try { hbody(tb); } catch (e) {} finally { HOT = null; CA = null; } }
        return null; }
      const kids = R.kids(R.thenBody(b)); if (!kids.length) return null;
      HOT = hotNew(); let hb = null, hc = null, H = null;
      let hb2 = null, hc2 = null;
      const hcond = () => { const sl = GW.ownParts(b).bool, x = sl && !b.getAttribute('data-condition') ? slotEx(b, sl, 'boolean') : null; return x === null ? null : B_(x); };
      try { hb = hbody(R.thenBody(b));
        if (hb !== null && kind === 'u') { hc = hcond(); if (hc === null) hb = null; }
        /* from the 2nd pass on, a variable that every way through the inside sets or changes to a number holds a number: the fast passes
           use it as one (pass 1 runs the plain version, so the starting value can be anything). Off: window.GW_FAST_KINDS = false */
        if (hb !== null && window.GW_FAST_KINDS !== false) { const ty = new Map(); for (const n of defW(R.thenBody(b))) { const t = HOT.wt.get(n); if (t === 'n' || t === 'N') ty.set(n, t); }
          if (ty.size) { HOT.ty = ty; hb2 = hbody(R.thenBody(b)); if (kind === 'u' && hb2 !== null) hc2 = hcond(); HOT.ty = null; if (hb2 === null || (kind === 'u' && hc2 === null)) { hb2 = null; hc2 = null; } } }
      } finally { H = HOT; HOT = null; }
      if (hb === null) { if (window.GW_FAST_DEBUG) console.log('[hot] no', kind, R.kids(R.thenBody(b)).map(k => k.dataset.type).join(',')); return null; }
      if (hb2 === null) { hb2 = hb; hc2 = hc; }
      const i = HF.length, pre = [], cond = [], st = [], ld = [], cs = [], put = [], get = [], sv = []; let wb = 0, wb2 = 0, lw = false;
      for (const [n, o] of H.v) { const k = o.k.slice(1), x = 'X' + k; cond.push(`${o.k}!==null`); const [c_, , b_] = MW(o.B); pre.push(`if(!(${c_}&${b_})){${x}=rd(${o.k},th,${S(n)});${c_}|=${b_};}`);
        st.push(`h${k}:0`); ld.push(`H${k}=o.h${k}`); put.push(`o.h${k}=${x};`); if (o.w) { sv.push(`o.h${k}=H${k};`); get.push(`${x}=o.h${k};`); if (o.B > 0) wb |= o.B; else wb2 |= -o.B; } }
      for (const [n, o] of H.l) { const k = o.k.slice(1), a = 'A' + k; pre.push(o.w ? `if(!(lm&${o.B})||${a}===EMPTY){${a}=LG(${o.k},${S(n)});lm|=${o.B};}` : `if(!(lm&${o.B})){${a}=LA(${o.k},${S(n)});lm|=${o.B};}`);
        st.push(`a${k}:null`); cs.push(`HA${k}=o.a${k}`); put.push(`o.a${k}=${a};`); if (o.w) lw = true; }
      for (const m of H.x) { st.push(`${m}:null`); cs.push(`${m}=o.${m}`); put.push(`o.${m}=${m};`); }
      if (H.mv) cond.push('W');
      const UP = 'if(o.w?rt.hot():rt.soloUp())break;';
      /* a counted loop that adds to a list once per pass, and touches that list nowhere else, makes room for all the passes first and
         writes by position (one big block instead of many growing ones); the length is put right on every way out. Off: window.GW_LIST_PRESIZE = false */
      let pz0 = '', pz1 = '';
      if (kind === 'r' && window.GW_LIST_PRESIZE !== false && !/\brt\.(?!lr\()/.test(hb2)) for (const [, o] of H.l) { const a = 'HA' + o.k.slice(1), cap = `if(${a}.length<LMAX)${a}.push(`, at = hb2.indexOf(cap);
        if (at < 0 || hb2.split(new RegExp(a + '(?!\\d)')).length !== 3) continue; let d = 0; for (let q = 0; q < at; q++) { const ch = hb2[q]; if (ch === '{' || ch === '(') d++; else if (ch === '}' || ch === ')') d--; } if (d !== 0) continue;
        const L = 'P' + a; hb2 = hb2.slice(0, at) + `${a}[${L}<LMAX?${L}++:${L}]=(` + hb2.slice(at + cap.length); /* past 200,000 the same spare slot is written again, cut off at the end */ pz0 += `let ${L}=${a}.length;if(n<=8388608)${a}.length=Math.min(${L}+n,LMAX);`; pz1 += `${a}.length=${L};`; }
      const loop = kind === 'r' ? (pz0 ? `${hb}if(--n<=0)r=0;else{${pz0}try{for(;;){let c=n<4096?n:4096;n-=c;for(;c>0;c--){${hb2}}if(n<=0){r=0;break;}${UP}}}finally{${pz1}}}` : `${hb}if(--n<=0)r=0;else for(;;){let c=n<4096?n:4096;n-=c;for(;c>0;c--){${hb2}}if(n<=0){r=0;break;}${UP}}`)
        : `${hb}if(${hc})r=1;else L:for(;;){for(let c=4096;c>0;c--){${hb2}if(${hc2}){r=1;break L;}}${UP}}`;
      HF.push(`const HO${i}={n:0,r:0,w:false${st.length ? ',' + st.join(',') : ''}};const HF${i}=(function HF${i}(th,rt,o){let n=o.n,r=2,_t,_k${ld.length ? ',' + ld.join(',') : ''};${cs.length ? 'const ' + cs.join(',') + ';' : ''}` +
        `${loop}o.n=n;o.r=r;${sv.join('')}});`);
      return { cond: cond.length ? cond.join('&&') : 'true',
        code: `{th.__gwLast=${ref(kids[0])};${pre.join('')}const o=HO${i};o.n=${kind === 'r' ? v : 0};o.w=W;${put.join('')}HF${i}(th,rt,o);${v}=${kind === 'r' ? 'o.n' : 'o.r'};${get.join('')}${wb ? `dm|=${wb};` : ''}${wb2 ? `dn|=${wb2};` : ''}${lw ? 'rt.ml=1;' : ''}}` };
    }
    function stmt(b) {
      const t = b.dataset.type || '', v = 'v' + (uid++);
      switch (t) {
        case 'define_custom': return TICK;
        case 'forever': { const c = R.thenBody(b);   // 7 Dec: LIVE EDITS (see rt.live) - the inside changed while it runs: go on with the new inside
          const live = window.GW_LIVE_EDIT === false ? '' : `if(G.__wsEpoch!==${v}e){${v}e=G.__wsEpoch;if(rt.moved(${ref(c)},${ref(rt.shape(c))})){FL();yield*rt.live(th,${ref(b)});${RET}}}`;
          return `let ${v}e=${K.ep};${TICK}for(;;){${live}${body(c)}\n${PASS}}`; }
        case 'repeat': { const k = repK(b), get = `for(;;){${v}=(FL(),rt.count(th,${ref(b)}));if(${v}!==null)break;${Y}}`;
          const hd = (k === null ? `let ${v};${get}` : `let ${v}=okT?${k}:null;if(${v}===null)${get}`) + TICK, hr = hotLoop(b, 'r', v);
          const LAST = `if(window.GW_REPEAT_LAST_YIELD!==false){${PASS}}`;
          const hot = hr ? `if(okT&&${hr.cond}&&(W||rt.solo1(th))){${hr.code}if(${v}<=0){${LAST}break;}if(th.finished)${RET}if(rt.pause(th,W))${Y}continue;}` : '';
          return `${hd}if(${v}>0)for(;;){${hot}${body(R.thenBody(b))}\nif(--${v}<=0){${LAST}break;}${PASS}}`; }
        case 'repeat_until': { const c = condSrc(b); return window.GW_UNTIL_AFTER_YIELD === false ? `let ${v};${COND(v, c)}${TICK}if(!${v})for(;;){${body(R.thenBody(b))}\n${COND(v, c)}if(${v})break;${PASS}}`
          : (() => { const hr = hotLoop(b, 'u', v), hot = hr ? `if(okT&&${hr.cond}&&(W||rt.solo1(th))){${hr.code}if(${v}===1)break;if(th.finished)${RET}if(rt.pause(th,W))${Y}${COND(v, c)}if(${v})break;continue;}` : '';
            return `let ${v};${COND(v, c)}${TICK}if(!${v})for(;;){${hot}${body(R.thenBody(b))}\n${PASS}${COND(v, c)}if(${v})break;}`; })(); }
        case 'if': return `let ${v};${COND(v, condSrc(b))}${TICK}if(${v}){${body(R.thenBody(b))}}`;
        case 'if_else': return `let ${v};${COND(v, condSrc(b))}${TICK}if(${v}){${body(R.thenBody(b))}}else{${body(R.elseBody(b))}}`;
        case 'call_custom': { const lf = leafCall(b), ca = callArgs(b), cl = ca === null ? `rt.call(th,${ref(b)})` : `(okT&&rt.cok(th,${ref(b)},${ca[0]})?rt.callA(th,${ref(b)}${ca[1]}):rt.call(th,${ref(b)}))`; const real = `let ${v},${v}d=th.callStack.length;${FLc}for(;;){${v}=${cl};if(${v}!==0)break;${Y}}${TICK}` + (REC ? `if(${v}!==1&&!W&&rt.rc(th)&&rt.pass(th,W))${Y}` : '') +
          `if(${v}===2){while(rt.drain(th,${v}d))${Y}if(th.finished)${RET}RS();}else if(${v}!==1){yield*${v}(th,rt);if(th.finished)${RET}if(th.callStack.length>${v}d)th.callStack.length=${v}d;else if(th.callStack.length<${v}d)${RET}RS();}`;
          return lf === null ? real : `if(okT&&G.__wsEpoch===${K.ep}){${lf}${TICK}}else{${real}}`; } // RS after the My Block's frame is gone (it decides 'run without screen refresh')
      }
      // every other block: the go-between
      const e = ref(b);
      let preSrc = '';
      if (window.GW_FAST_PRE !== false && GW.ownParts) { const mxr = b.dataset.gw9MenuExpr; let pin = '', bad = false;
        const parts = GW.ownParts(b).cmd; if (parts.length && parts.some(([sl, p]) => p && sl && sl.getAttribute('data-expr'))) { const xs = parts.map(([sl, p]) => { if (!p) return 'undefined'; if (!(sl && sl.getAttribute('data-expr'))) return 'undefined'; const x = slotEx(b, sl); return x === null ? null : x.c; }); if (xs.every(x => x !== null)) pin = `rt.pre(th,${e},[${xs.join(',')}]);`; else bad = true; }
        if (!mxr) { if (pin) preSrc = `if(ok)${pin}`; }
        /* 2 Dec (Claude, speed, owner's zombie game): a menu holding a reporter ("switch costume to (join "walk" (frame))") is worked out by the
           made code too, after the inputs like before; the old path asked the slow evaluator every time. Not for extension, physics or stop
           blocks (they read their menus their own way). Off: window.GW_FAST_MENU = false */
        else if (!bad && window.GW_FAST_MENU !== false && !b.dataset.extId && t !== 'stop' && !/^phys_|^cam_set_col$|^angle_costume$/.test(t)) {
          let L = null; try { L = JSON.parse(mxr); } catch (x) { L = null; }
          const ms = Array.isArray(L) && L.length ? L.map(m => { if (!m || !m.node) return null; let x = null; const lb = LEAF.b; LEAF.b = b; try { x = ex(m.node); } catch (y) { x = null; } finally { LEAF.b = lb; } return x ? x.c : null; }) : null;
          if (ms && ms.every(x => x !== null)) { stats.madeMenus = (stats.madeMenus || 0) + 1; preSrc = `if(ok){${pin}rt.pm(th,${e},[${ms.join(',')}]);}`; }
        } }
      const old = `{const d=th.callStack.length;${preSrc}${FLc}while(!rt.run(th,${e}))${Y}okT=okT&&G.__typeEp===${TE};if(th.finished)${RET}` +
        `if(th.callStack.length>d){while(rt.drain(th,d))${Y}if(th.finished)${RET}RS();}else if(th.callStack.length<d)${RET}` +
        (t === 'wait' ? `${Y}}` : `if((th.waitUntil||th.waitCondition||th.waitBroadcast||th.motionTween)&&rt.waiting(th))${Y}${TICK}}`);
      /* 30 Nov (Claude, speed): go to x y / set x / set y / change x / change y as made code: the worked-out numbers go straight to the
         sprite (same fence, pen line and redraw rule as the go-between). Typed numbers are kept while nobody types (okT). Off: window.GW_FAST_MOVE = false */
      { const MV = MOVES[t], vals = MV === undefined ? null : moveVals(b, MV);
        if (vals) { stats.madeBlocks++; return `if(okT){th.__gwLast=${e};rt.gx(th,${MV},${N_(vals[0])},${vals[1] ? N_(vals[1]) : '0'});${TICK}}else${old}`; } }
      /* 3 Dec (Claude, speed, owner's zombie game): move / turn / point in direction / set rotation style / switch costume as made code: the
         worked-out input goes straight to GW.__fastCmd (the same rules as the go-between: redraw when the sprite is shown, a move is fenced
         and draws the pen line through rt.gx). Typed values and menus are kept while nobody types (okT). Off: window.GW_FAST_CMD2 = false */
      if (C2[t] && GW.__fastCmd && window.GW_FAST_CMD2 !== false && !b.dataset.gw9MenuExpr) {
        let code = null;
        if (C2[t] === 1) { const v = oneVal(b); if (v !== null) code = t === 'move' ? `{const s=th.sprite;if(s){const p=rt.c2.move(s,${v.c});rt.gx(th,0,p[0],p[1]);}}`
          : `{const s=th.sprite;if(s){if(s.visible!==false)G.__redraw=true;rt.c2.${t === 'point_direction' ? 'point' : 'turn'}(s,${v.c}${t === 'turn_ccw' ? ',-1' : t === 'turn_cw' ? ',1' : ''});}}`; }
        else { const sl = [...b.querySelectorAll('.block-select')].filter(x => x.closest('.scratch-block') === b); if (sl.length === 1) code = `{const s=th.sprite;if(s){if(s.visible!==false)G.__redraw=true;rt.c2.${t === 'switch_costume' ? 'costume' : 'rot'}(s,${S(String(sl[0].value ?? ''))});}}`; }
        if (code !== null) { stats.madeBlocks++; stats.madeCmd2 = (stats.madeCmd2 || 0) + 1; return `if(okT){th.__gwLast=${e};${code}${TICK}}else${old}`; }
      }
      /* 1 Dec (Claude, speed, GTA ONLINE): pen blocks as made code: their worked-out inputs go straight to the same pen code (no search of the
         block and no helper object per block). Typed values and menus are kept while nobody types (okT). Off: window.GW_FAST_PEN = false */
      if (t === 'ext_cmd' && b.dataset.extId === 'pen' && PEN_OPS.has(b.dataset.opcode) && GW.__penFast && window.GW_FAST_PEN !== false) { const a = penArgs(b); if (a !== null) { stats.madeBlocks++; return `if(okT){th.__gwLast=${e};rt.pen(th,${S(b.dataset.opcode)},{${a}});${TICK}}else${old}`; } }
      const isVar = t === 'set_var' || t === 'change_var', isList = t === 'list_add' || t === 'list_replace' || t === 'list_delete' || t === 'list_insert';
      const slow = isVar && GW.__fastVar ? `{let r;${FLc}while((r=rt.fv(th,${e},${S(t)}))===0)${Y}if(r===1){${TICK}}else${old}}`
        : isList && GW.__fastList ? `{let r;${FLc}while((r=rt.fl(th,${e},${S(t)}))===0)${Y}if(r===1){${TICK}}else${old}}` : old;
      const mvx = isVar || isList ? madeVals(b, t, isVar) : null;
        if (mvx) {
          const { vals, nm } = mvx; stats.madeBlocks++; const q = S(nm);
          let call;
          if (isVar && REF) {
            const k = REF.v(nm), B = CA && CA.get(nm), x = 'X' + k.slice(1);
            const val = t === 'set_var' ? vals[0].c : `rt.cn(${REF.rd(nm)})+${N_(vals[0])}`;
            call = B ? `th.__gwLast=${e};if(${k}!==null){${x}=${val};${MW(B)[0]}|=${MW(B)[2]};${MW(B)[1]}|=${MW(B)[2]};}else ` : `th.__gwLast=${e};if(${k}!==null){${k}[${q}]=${val};rt.mv=1;}else `;
            call += t === 'set_var' ? `rt.setV(th,${e},${q},${vals[0].c});` : `rt.chgV(th,${e},${q},${N_(vals[0])});`;
          } else if (isVar) call = t === 'set_var' ? `rt.setV(th,${e},${q},${vals[0].c});` : `rt.chgV(th,${e},${q},${N_(vals[0])});`;
          else { const a = REF ? REF.lw(nm) : `LG(null,${q})`, ix = x => (x.k !== undefined ? S_(x) : x.c);
            call = t === 'list_add' ? `rt.la(th,${e},${a},${S_(vals[0])});` : t === 'list_replace' ? `rt.lr(th,${e},${a},${ix(vals[0])},${S_(vals[1])});`
              : t === 'list_delete' ? `rt.ld(th,${e},${a},${ix(vals[0])});` : `rt.li(th,${e},${a},${S_(vals[0])},${ix(vals[1])});`; }
          return `if(okT){${call}${TICK}}else${slow}`;
        }
      return slow;
    }
    // pass 1 finds the names; pass 2 writes the code with the variables that may be kept in locals
    const st0 = { ...stats, notPure: { ...stats.notPure } };
    let code = seq(blocks);
    if (REF && VN.size && window.GW_FAST_CACHE !== false) {
      CA = new Map(); for (const n of VN.keys()) if (!PN.has(n) && CA.size < (window.GW_FAST_VARS60 === false ? 30 : 60)) CA.set(n, CA.size < 30 ? 1 << CA.size : -(1 << (CA.size - 30)));
      if (CA.size) { E.length = 0; K.checks.length = 0; uid = 0; VN.clear(); LN.clear(); PN.clear(); HF = []; Object.assign(stats, st0); code = seq(blocks); } else CA = null;
    }
    const refs = REF; REF = null; LEAF = leafPrev;
    const vs = [...VN.keys()], ls = [...LN.keys()], ps = [...PN.keys()], cv = CA ? [...CA.keys()] : [];
    const decl = ['ok=false', 'okT=false', 'W=false', 'e0=-1', 's0=null', 'cm=0', 'dm=0', 'cn=0', 'dn=0', 'lm=0', ...ls.map(n => 'A' + LN.get(n).slice(1) + '=null'), ...vs.map(n => VN.get(n) + '=null'), ...cv.map(n => 'X' + VN.get(n).slice(1) + '=0'), ...ls.map(n => LN.get(n) + '=null'), ...ps.map(n => PN.get(n) + '=null')].join(',');
    const look = [...vs.map(n => `${VN.get(n)}=vh(th,${S(n)})`), ...ls.map(n => `${LN.get(n)}=lh(th,${S(n)})`), ...ps.map(n => `${PN.get(n)}=ph(th,${S(n)})`)].join(';');
    const flush = cv.map(n => `if(${MW(CA.get(n))[1]}&${MW(CA.get(n))[2]})${VN.get(n)}[${S(n)}]=X${VN.get(n).slice(1)};`).join('');
    const head = `let ${decl};const FL=()=>{${flush ? `if(dm!==0||dn!==0){rt.mv=1;${flush}dm=0;dn=0;}` : ''}cm=0;cn=0;lm=0;};const RS=()=>{const ep=G.__wsEpoch;ok=K.ep===ep||rt.chk(K);okT=ok&&G.__typeEp===${TE};W=rt.w(th);rt.nx=rt.ops;` +
      (refs && look ? `if(e0!==ep||s0!==G.__ctxSprite){e0=ep;s0=G.__ctxSprite;${look};}` : '') + '};RS();\n';
    const src = '"use strict";' + PRE + HF.join('\n') + '\nreturn (function*(th,rt){\n' + head + code + '\nFL();});';   // in brackets: the browser gets it ready when the code is made, not at the first run
    return new Function('E', 'K', src)(E, K);
  }
  // one made function per place (a script's blocks, or the inside of a My Block definition), made again after the code area changed
  const made = new WeakMap();
  function fnFor(blocks, key) {
    if (!blocks.length) return null; const ep = GW.__wsEpoch, k = key || blocks[0]; const m = made.get(k);
    if (m && m.ep === ep && m.n === blocks.length && m.first === blocks[0] && m.te === GW.__typeEp) return m.fn;
    let fn = null; const w0 = performance.now(); try { fn = write(blocks); stats.compiled++; stats.writeMs = (stats.writeMs || 0) + (performance.now() - w0); } catch (e) { stats.lastError = String(e && e.message || e); console.warn('[G-Warp fast] could not make code, the old way is used', e); }
    /* 8 Dec 2026 (Claude, speed mission "beat TurboWarp"): the inside of a "run without screen refresh" My Block is run by its plain
       JavaScript (gw-warp.js) when that file could write it; the made code stays as the fallback. Off: window.GW_WARP_ON = false */
    if (fn && key && window.GW_WARP) { try { const w = window.GW_WARP.fnFor(key, fn); if (w) fn = w; } catch (e) { console.warn('[G-Warp fast] warp', e); } }
    made.set(k, { ep, te: GW.__typeEp, n: blocks.length, first: blocks[0], fn }); return fn;
  }

  /* ---------- start and run ---------- */
  function start(th) {
    if (!on()) return false; R = R || GW.__runner; if (!R) return false;
    const bl = Array.from(th.blocks || []); if (!bl.length) return false;
    const c = bl[0].parentElement; if (!c || !bl.every(b => b.parentElement === c)) { stats.fellBack++; return false; }
    if (premakeDue) { premakeDue = false; try { premake(); } catch (e) {} }
    const fn = fnFor(bl); if (!fn) { stats.fellBack++; return false; }
    th.callStack = []; th.__gen = fn(th, rt); stats.started++; return true;
  }
  /* Claude (10 Dec, speed): no function made and no clock read per step: the step's start time is the one the runner just read
     (start), and the long-step note below is only looked at when the script is (or was) inside a My Block */
  const wf = f => f.type === 'custom' && f.warp;
  function drive(th, start) {
    const o = rt.ops, nx = rt.nx, s = rt.start; rt.ops = 0; rt.nx = 50; rt.start = start; let r;
    const w0 = !!(th.callStack && th.callStack.length && th.callStack.some(wf)), t0 = start;
    try { r = th.__gen.next(); } catch (e) { console.warn('[G-Warp fast] script stopped by an error', e); stats.lastError = String(e && e.message || e); th.finished = true; r = null; }
    rt.ops = o; rt.nx = nx; rt.start = s;
    // 8 Dec 2026 (Claude): a long step inside a "run without screen refresh" block is long because the project asked for it (see rt.hot)
    if (w0 || (th.callStack && th.callStack.length)) { const t = performance.now(); if (t - t0 > 50 && (w0 || th.callStack.some(wf))) GW.__warpMark(t); }
    if (rt.mv) { rt.mv = 0; GW.refreshVariableMonitors?.(); } if (rt.ml) { rt.ml = 0; GW.refreshListMonitors?.(); }
    if (r && r.done) th.finished = true;
  }
  /* 29 Nov (lane A mission, speed): the made code of every My Block is written when the green flag is clicked, before any script starts
     (it was written at the block's first call, in the middle of the running project; TurboWarp writes its code when the project loads).
     Stops after 60 ms; the rest is written at first call like before. Off: window.GW_FAST_PRE_MAKE = false */
  function premake() {
    if (!on() || window.GW_FAST_PRE_MAKE === false) return; R = R || GW.__runner; if (!R) return;
    const t0 = performance.now(); let n = 0;
    try { if (window.GW8 && !window.GW8.customDefsAll && window.GW8.indexCustomProcedures) window.GW8.indexCustomProcedures(); } catch (e) {}   // the My Block list the first call would build
    for (const d of document.querySelectorAll('#workspaceCanvas .scratch-block[data-type="define_custom"]')) {
      const c = d.querySelector(':scope > .block-c-body'); if (!c) continue; const k = R.kids(c); if (!k.length) continue;
      fnFor(k, c); n++; if (performance.now() - t0 > 60) break;
    }
    /* 30 Nov: every My Block call on the page gets its kept call (definition, inside, made code) now, so the first call of a run does not
       have to find them through the page in the middle of the project (that first call took 2 - 6 ms) */
    if (window.GW_FAST_CALL !== false) try { const G8 = window.GW8, MB = window.GW_V1580_MYBLOCKS, ep = GW.__wsEpoch, te = GW.__typeEp;
      if (G8 && G8.customDefsAll && G8.customDefs && MB && MB.callInfo) for (const b of document.querySelectorAll('#workspaceCanvas .scratch-block[data-type="call_custom"][data-proc]')) {
        if (performance.now() - t0 > 80) break; const nm = b.dataset.proc, all = G8.customDefsAll[nm], d = all && all.length === 1 && G8.customDefs[nm] === all[0] ? all[0] : null; if (!d || !d.definition || !d.definition.isConnected) continue;
        const c = d.definition.querySelector(':scope > .block-c-body'); if (!c || !c.isConnected) continue; const k = R.kids(c);
        b.__gwFC = { ep, te, name: d.name, c, def: d.definition, params: d.params.slice(), fn: k.length ? fnFor(k, c) : null }; }
    } catch (e) {}
    stats.premade = n; stats.premakeMs = performance.now() - t0;
  }
  // written when the first script of the run starts (the click itself changes the code area once, which would make code written
  // during the click out of date)
  let premakeDue = false;
  addEventListener('click', e => { try { if (e.target && e.target.closest && e.target.closest('#greenFlagBtn')) premakeDue = true; } catch (x) {} }, true);
  window.GW_FAST = { version: '3.1', start, drive, stats, on, expr, premake };
  /* 9 Dec 2026 (A3, freezes in GTA_ONLINE / Glitch Hunt / Factory 3D: the made code of a script or My Block was written at its first run,
     in the middle of the game). While the editor sleeps (project stopped, no input for 1.5 s, see GW_IDLE in gw-run-throttle.js) the code of
     every My Block and every script is written ahead, about 40 ms at a time in idle time, so a game starts with its code ready. Same blocks,
     same code; only the moment differs. A change in the code area starts it again at the next sleep. Off: window.GW_FAST_IDLE_MAKE = false */
  let idleBusy = false, idleDone = '', idleDefs = '';
  const idleQueue = () => { if (idleBusy) return; idleBusy = true; (window.requestIdleCallback || (f => setTimeout(f, 100)))(idleMake, { timeout: 2000 }); };
  function idleMake(dl) {
    idleBusy = false; if (window.GW_FAST_IDLE_MAKE === false || !on()) return; const E = window.Engine;
    if (!E || E.isRunning || (E.threads && E.threads.length) || !(window.GW_IDLE && window.GW_IDLE.asleep)) return;
    R = R || GW.__runner; if (!R) return; const ep = GW.__wsEpoch, te = GW.__typeEp, key = ep + ':' + te, t0 = performance.now();
    const room = () => (dl && typeof dl.timeRemaining === 'function' && !dl.didTimeout ? dl.timeRemaining() > 3 : performance.now() - t0 < 40);
    if (idleDefs !== key) {   // first the My Blocks (G-Warp's own green-flag pass, which writes for up to 60 ms each time)
      const c0 = stats.compiled, pm = stats.premade, pms = stats.premakeMs; try { premake(); } catch (e) {} stats.premade = pm; stats.premakeMs = pms;
      if (stats.compiled === c0) idleDefs = key; if (GW.__wsEpoch === ep && GW.__typeEp === te) idleQueue(); return; }
    const ws = document.getElementById('workspaceCanvas'); let all = true, wrote = false;
    if (ws) for (const st of ws.children) { if (!st.classList || !st.classList.contains('block-stack')) continue;   // then every script under a hat
      const h = st.firstElementChild, t = (h && h.dataset && h.dataset.type) || ''; if (!h || t === 'define_custom' || !(/^when/.test(t) || h.classList.contains('gw-hat-block'))) continue;
      const bl = [...st.children].slice(1); if (!bl.length || !bl.every(b => b.classList && b.classList.contains('scratch-block'))) continue;
      const m = made.get(bl[0]); if (m && m.ep === ep && m.te === te && m.n === bl.length && m.first === bl[0]) continue;
      if (wrote && !room()) { all = false; break; } fnFor(bl); wrote = true; }
    if (GW.__wsEpoch !== ep || GW.__typeEp !== te) return;   // the code changed meanwhile: the next sleep starts again
    if (all) idleDone = key; else idleQueue();
  }
  if (window.GW_IDLE && window.GW_IDLE.on) window.GW_IDLE.on(sleeping => { if (sleeping && idleDone !== GW.__wsEpoch + ':' + GW.__typeEp) idleQueue(); });
})();
